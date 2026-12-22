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
/** `mix` 0..1: how far the bricks differ from each other. `run`: running bond, else herringbone. */
export interface SurfaceLook { rgb: RGB; mix: number; run: boolean }
/** A ground cell's looks: surface index in the road cell, r, g, b, mix (bytes), bond (1 running). `surfaces` guards the index. */
export interface PavingCell { version: 1; key: string; surfaces: number; looks: number[][] }

export type Brick = 'baked' | 'concrete';
/** The register's `typePlus`; null for tiles, stone, asphalt and the unknown, which keep today's look. */
export function brickOf(typePlus: string | null | undefined): Brick | null {
  const t = (typePlus ?? '').toLowerCase();
  return t.startsWith('straatbaksteen') ? 'baked' : t.startsWith('betonstraatste') ? 'concrete' : null;
}
export type Use = 'road' | 'bay' | 'pavement';
export const useOf = (c: RoadClass): Use | null => (c === 'carriage' || c === 'cycle' ? 'road' : c === 'parking' ? 'bay' : c === 'foot' || c === 'pedestrian' || c === 'square' || c === 'driveway' ? 'pavement' : null);

const LOOKS: Readonly<Record<Brick, Readonly<Record<Use, SurfaceLook>>>> = {
  baked: { road: { rgb: [140, 126, 115], mix: 0.6, run: false }, bay: { rgb: [142, 116, 112], mix: 1, run: false }, pavement: { rgb: [158, 141, 122], mix: 0.5, run: true } },
  concrete: { road: { rgb: [140, 137, 131], mix: 0.25, run: false }, bay: { rgb: [140, 137, 131], mix: 0.25, run: false }, pavement: { rgb: [160, 156, 148], mix: 0.2, run: true } },
};
export const NUDGE_MAX = 0.12;

/** `seen`: the surface's colour on the photo; `usual`: the median of its kind there, so the photo's own light cancels. */
export function lookOf(brick: Brick, use: Use, seen: RGB | null = null, usual: RGB | null = null): SurfaceLook {
  const base = LOOKS[brick][use];
  if (!seen || !usual) return base;
  const rgb = base.rgb.map((v, i) => Math.round(v * Math.max(1 - NUDGE_MAX, Math.min(1 + NUDGE_MAX, seen[i] / Math.max(1, usual[i]))))) as unknown as RGB;
  return { ...base, rgb };
}
/** Whether a photo pixel is paving in the sun: bright enough, warm, not a white line. */
export const sunlitPaving = (c: RGB): boolean => { const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return l > 112 && l < 196 && c[0] - c[2] > 6 && c[0] - c[2] < 60; };

/** The looks by surface index; empty when the file was made for another build of the road cell. */
export function decodePaving(cell: PavingCell, surfaces: number): Map<number, SurfaceLook> {
  const out = new Map<number, SurfaceLook>();
  if (cell.version !== 1 || cell.surfaces !== surfaces) return out;
  for (const [i, r, g, b, m, run] of cell.looks) out.set(i, { rgb: [r, g, b], mix: m / 255, run: run === 1 });
  return out;
}
export const encodeLook = (i: number, l: SurfaceLook): number[] => [i, ...l.rgb, Math.max(1, Math.round(l.mix * 255)), l.run ? 1 : 0];
