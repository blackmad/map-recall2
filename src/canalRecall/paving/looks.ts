/**
 * How a brick surface looks: colour, how mixed its bricks are, and the bond (lane street-realism, 2026-12-22; David: "the
 * clinkers have different colors/textures at each point"). Pure: no IO, no three.js.
 *
 * The material comes from the city's paving register (`objectenopenbareruimte/verhardingen`); its colour field is a
 * default, so the base colours are read by eye from the Van Houweningenstraat photos, and each surface moves off its
 * base by at most NUDGE_MAX towards what the aerial photo shows in the sun. No reading: the base itself.
 */
import type { RoadClass } from '../ownGround/roadCells.js';

export const PAVING_EXTRACT = 'paving-v1';
export type RGB = readonly [number, number, number];
/** How the pieces lie: herringbone, running bond (both bricks) or 30 x 30 cm concrete tiles in half bond. */
export const BONDS = ['herringbone', 'running', 'tile'] as const;
export type Bond = (typeof BONDS)[number];
/** `mix` 0..1: how far the bricks differ from each other. `turn`: the pattern's own x axis, degrees in [0, 180) from east. */
export interface SurfaceLook { rgb: RGB; mix: number; bond: Bond; turn: number }
/** A ground cell's looks: surface index in the road cell, r, g, b, mix (byte), bond (BONDS index), turn (degrees). `surfaces` guards the index. */
export interface PavingCell { version: 2; key: string; surfaces: number; looks: number[][] }
export interface PavingManifest { version: 2; cells: string[]; attribution: string }

export type Brick = 'baked' | 'concrete' | 'tile';
/** The register's `typePlus`; null for stone, asphalt, gravel and the unknown, which keep today's look. */
export function brickOf(typePlus: string | null | undefined): Brick | null {
  const t = (typePlus ?? '').toLowerCase();
  return t.startsWith('straatbaksteen') ? 'baked' : t.startsWith('betonstraatste') ? 'concrete' : t.startsWith('tegels') ? 'tile' : null;
}
export type Use = 'road' | 'bay' | 'pavement';
export const useOf = (c: RoadClass): Use | null => (c === 'carriage' || c === 'cycle' ? 'road' : c === 'parking' ? 'bay' : c === 'foot' || c === 'pedestrian' || c === 'square' || c === 'driveway' ? 'pavement' : null);

type Base = Pick<SurfaceLook, 'rgb' | 'mix' | 'bond'>;
const LOOKS: Readonly<Record<Brick, Readonly<Record<Use, Base>>>> = {
  baked: { road: { rgb: [140, 126, 115], mix: 0.6, bond: 'herringbone' }, bay: { rgb: [142, 116, 112], mix: 1, bond: 'herringbone' }, pavement: { rgb: [158, 141, 122], mix: 0.5, bond: 'running' } },
  concrete: { road: { rgb: [140, 137, 131], mix: 0.25, bond: 'herringbone' }, bay: { rgb: [140, 137, 131], mix: 0.25, bond: 'herringbone' }, pavement: { rgb: [160, 156, 148], mix: 0.25, bond: 'running' } },
  tile: { road: { rgb: [160, 158, 152], mix: 0.5, bond: 'tile' }, bay: { rgb: [160, 158, 152], mix: 0.5, bond: 'tile' }, pavement: { rgb: [166, 163, 156], mix: 0.5, bond: 'tile' } },
};

/**
 * The way a surface runs, degrees in [0, 180): the axis its long edges share, its longer extent deciding between that
 * axis and the one square to it. Paving is laid to the street, never to the map.
 */
export function runOf(ring: readonly (readonly [number, number])[]): number {
  let c = 0, s = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), t = 4 * Math.atan2(dy, dx);
    c += l * l * Math.cos(t); s += l * l * Math.sin(t);
  }
  const t = Math.atan2(s, c) / 4, across = (u: number, v: number) => { let lo = Infinity, hi = -Infinity; for (const p of ring) { const d = p[0] * u + p[1] * v; if (d < lo) lo = d; if (d > hi) hi = d; } return hi - lo; };
  const axis = across(Math.cos(t), Math.sin(t)) >= across(-Math.sin(t), Math.cos(t)) ? t : t + Math.PI / 2;
  return ((axis * 180 / Math.PI) % 180 + 180) % 180;
}
/** The herringbone's rows of points lie across the traffic (its bricks at 45 degrees); a pavement's courses run across it, from kerb to wall. */
const TURN: Readonly<Record<Bond, number>> = { herringbone: 90, running: 90, tile: 90 };

export const NUDGE_MAX = 0.12;

/** `seen`: the surface's colour on the photo; `usual`: the median of its kind there, so the photo's own light cancels. */
export function lookOf(brick: Brick, use: Use, run = 0, seen: RGB | null = null, usual: RGB | null = null): SurfaceLook {
  const base = LOOKS[brick][use], turn = (run + TURN[base.bond]) % 180;
  if (!seen || !usual) return { ...base, turn };
  const rgb = base.rgb.map((v, i) => Math.round(v * Math.max(1 - NUDGE_MAX, Math.min(1 + NUDGE_MAX, seen[i] / Math.max(1, usual[i]))))) as unknown as RGB;
  return { ...base, rgb, turn };
}
/** Whether a photo pixel is paving in the sun: bright enough, warm, not a white line. */
export const sunlitPaving = (c: RGB): boolean => { const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return l > 112 && l < 196 && c[0] - c[2] > 6 && c[0] - c[2] < 60; };

/** The looks by surface index; empty when the file was made for another build of the road cell. */
export function decodePaving(cell: PavingCell, surfaces: number): Map<number, SurfaceLook> {
  const out = new Map<number, SurfaceLook>();
  if (cell.version !== 2 || cell.surfaces !== surfaces) return out;
  for (const [i, r, g, b, m, bond, turn] of cell.looks) out.set(i, { rgb: [r, g, b], mix: m / 255, bond: BONDS[bond] ?? 'herringbone', turn });
  return out;
}
export const encodeLook = (i: number, l: SurfaceLook): number[] => [i, ...l.rgb, Math.max(1, Math.round(l.mix * 255)), BONDS.indexOf(l.bond), Math.round(l.turn) % 180];

/** The vertex attribute `surfaceLook`: r, g, b, then six bits of turn (180 degrees) and two of mix. All zero: no look. */
export const TURN_STEPS = 64, MIX_STEPS = 4;
export function lookBytes(l: SurfaceLook): [number, number, number, number] {
  const turn = Math.round(l.turn / 180 * TURN_STEPS) % TURN_STEPS, mix = Math.max(0, Math.min(MIX_STEPS - 1, Math.round(l.mix * MIX_STEPS) - 1));
  return [l.rgb[0], l.rgb[1], l.rgb[2], turn * MIX_STEPS + mix];
}
