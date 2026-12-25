/**
 * How a brick surface looks: colour, how mixed its bricks are, and the bond (lane street-realism, 2026-12-22; David: "the
 * clinkers have different colors/textures at each point"). Pure: no IO, no three.js.
 *
 * The material comes from the city's paving register (`objectenopenbareruimte/verhardingen`); its colour field is a
 * default, so the base colours are read by eye from the Van Houweningenstraat photos, and each surface moves off its
 * base by at most NUDGE_MAX towards what the aerial photo shows in the sun. No reading: the base itself.
 */
import type { RoadClass } from '../ownGround/roadCells.js';
import { USUAL_TONE } from './groundTone.js';

export const PAVING_EXTRACT = 'paving-v1';
export type RGB = readonly [number, number, number];
/**
 * How the pieces lie: herringbone, running bond (both bricks), 30 x 30 cm concrete tiles in half bond, stone setts, slabs of 2 x 2 m, five-sided tiles (look/pentagonScan.ts). Asphalt and gravel have no
 * pieces: a footpath of asphalt, or of gravel, loam or shells, which the road cells call tiles. The extract holds the index: add at the end.
 */
export const BONDS = ['herringbone', 'running', 'tile', 'asphalt', 'gravel', 'sett', 'slab', 'pentagon'] as const;
export type Bond = (typeof BONDS)[number];
/** `mix` 0..1: how far the bricks differ from each other. `turn`: the pattern's own x axis, degrees in [0, 180) from east. */
export interface SurfaceLook { rgb: RGB; mix: number; bond: Bond; turn: number }
/** A ground cell's looks: the surface (surfaceKey), r, g, b, mix (byte), bond (BONDS index), turn (degrees). */
export interface PavingCell { version: 2; key: string; looks: number[][] }
export interface PavingManifest { version: 2; cells: string[]; attribution: string }

export type Brick = 'baked' | 'concrete' | 'tile';
/** The register's `typePlus`; null for stone, asphalt, gravel and the unknown, which keep today's look. */
export function brickOf(typePlus: string | null | undefined): Brick | null {
  const t = (typePlus ?? '').toLowerCase();
  return t.startsWith('straatbaksteen') ? 'baked' : t.startsWith('betonstraatste') ? 'concrete' : t.startsWith('tegels') ? 'tile' : null;
}
export type Cover = 'asphalt' | 'gravel';
/** The register's `typePlus` of a surface without pieces: asphalt, or half paved (`Samenhangend`: loam and gravel decks, `Los`: grit, shells). */
export function coverOf(typePlus: string | null | undefined): Cover | null {
  const t = (typePlus ?? '').toLowerCase();
  return /^(dichte deklagen|oppervlakbehandeling asfalt|zoab)/.test(t) ? 'asphalt' : t === 'samenhangend' || t === 'los' ? 'gravel' : null;
}
/** The same from the national survey's `fysiek voorkomen` and its `plus`, which know every path the city's register leaves out. */
export function surveyOf(fysiek: string, plus: string): Brick | Cover | null {
  if (fysiek === 'gesloten verharding') return plus === 'cementbeton' ? null : 'asphalt';
  if (fysiek === 'half verhard') return plus === 'grasklinkers' ? null : 'gravel';
  if (fysiek === 'onverhard') return plus === 'boomschors' ? null : 'gravel';
  return plus === 'tegels' ? 'tile' : plus === 'betonstraatstenen' ? 'concrete' : plus === 'gebakken klinkers' ? 'baked' : null;
}
export const coverLook = (c: Cover): SurfaceLook => ({ rgb: [0, 0, 0], mix: 0, bond: c, turn: 0 });
export type Use = 'road' | 'bay' | 'pavement';
export const useOf = (c: RoadClass): Use | null => (c === 'carriage' || c === 'cycle' ? 'road' : c === 'parking' ? 'bay' : c === 'foot' || c === 'pedestrian' || c === 'square' || c === 'driveway' ? 'pavement' : null);

type Base = Pick<SurfaceLook, 'rgb' | 'mix' | 'bond'>;
const LOOKS: Readonly<Record<Brick, Readonly<Record<Use, Base>>>> = {
  baked: { road: { rgb: [147, 131, 120], mix: 0.6, bond: 'herringbone' }, bay: { rgb: [141, 118, 110], mix: 1, bond: 'herringbone' }, pavement: { rgb: [148, 134, 123], mix: 0.5, bond: 'running' } },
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
const TURN: Readonly<Record<Bond, number>> = { herringbone: 90, running: 90, tile: 90, asphalt: 0, gravel: 0, sett: 90, slab: 0, pentagon: 0 };

/**
 * What the register calls stone, ornamental paving or concrete plates (`typePlus` Natuursteen, Sierbestrating, Betonelement) says
 * little about how it looks, so 190 streets were read by eye from the panoramas (scripts/street-life/stone-streets.json).
 */
export const STONE_KINDS = ['sett', 'tile', 'slab', 'greybrick', 'brownbrick', 'redbrick', 'sandbrick', 'mixbrick'] as const;
export type StoneKind = (typeof STONE_KINDS)[number];
const STONES: Readonly<Record<StoneKind, { rgb: RGB; mix: number; bond: Bond }>> = {
  sett: { rgb: [128, 130, 129], mix: 0.75, bond: 'sett' }, tile: { rgb: [150, 151, 149], mix: 0.75, bond: 'tile' }, slab: { rgb: [139, 141, 140], mix: 0.5, bond: 'slab' },
  greybrick: { rgb: [142, 140, 135], mix: 0.25, bond: 'running' }, brownbrick: { rgb: [140, 116, 105], mix: 0.5, bond: 'running' }, redbrick: { rgb: [158, 104, 87], mix: 0.5, bond: 'running' },
  sandbrick: { rgb: [172, 160, 136], mix: 0.25, bond: 'running' }, mixbrick: { rgb: [142, 128, 119], mix: 0.75, bond: 'running' },
};
/** The Funenpark's paths (look/pentagonScan.ts): one pattern over the whole park, its rows from west to east. */
export const PENTAGON_LOOK: SurfaceLook = { rgb: [143, 142, 138], mix: 1, bond: 'pentagon', turn: 0 };
/** What the register's name most often is where nobody looked: setts 44 of 50 streets; `Hardsteen` 28 of 47, its pavements tiles as often. */
export function stoneOf(typePlus2: string, use: Use): StoneKind | null {
  return typePlus2 === 'Natuursteenkei' || typePlus2 === 'Kei' ? 'sett' : typePlus2 === 'Hardsteen' ? (use === 'pavement' ? 'tile' : 'sett') : typePlus2 === 'Betonplaten' ? 'slab' : null;
}
/** The usual tone (groundTone.ts) of the bricks among them, the median of 130 surfaces on the panoramas. */
const STONE_TONES: Partial<Record<StoneKind, number>> = { greybrick: 0.01, brownbrick: 0.03, redbrick: 0.08, mixbrick: 0.04 };
/** `light`: how bright the surface is on the photo beside its kind (1: as usual); `tone`: its own brick on the panoramas. A road or bay of brick is laid in herringbone. */
export function stoneLook(kind: StoneKind, use: Use, run = 0, light = 1, tone: number | null = null): SurfaceLook {
  const usual = STONE_TONES[kind], s = usual === undefined ? STONES[kind] : brickTone(tone ?? usual, STONES[kind]), bond = s.bond === 'running' && use !== 'pavement' ? 'herringbone' : s.bond, k = Math.max(1 - NUDGE_MAX, Math.min(1 + NUDGE_MAX, light));
  return { rgb: s.rgb.map(v => Math.round(v * k)) as unknown as RGB, mix: s.mix, bond, turn: (run + TURN[bond]) % 180 };
}

export const NUDGE_MAX = 0.12;

/** How much redder than green a colour is for its brightness: red asphalt about 0.085 on the photo, grey 0.013. */
export const redness = (c: RGB): number => (c[0] - c[1]) / Math.max(1, 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]);
/**
 * Whether a cycle path of asphalt is grey: the road cells draw every cycle path red. The register's colour is a reading
 * here (of 1,606 it calls grey 83 % are below 0.05 on the photo, of 6,592 red ones 18 %), so grey takes both. Without a word
 * from the register the photo decides alone, and has to be plain: below 0.02 lie 61 % of the grey ones and 7 % of the red.
 */
export function greyCycle(kleur: string | null, seen: RGB | null): boolean {
  if (kleur === 'Grijs' || kleur === 'Zwart') return !seen || redness(seen) < 0.05;
  return kleur !== 'Rood' && kleur !== 'Geel' && !!seen && redness(seen) < 0.02;
}
const ROSE: RGB = [161, 136, 129];
/** A tiled cycle path: grey 30 cm tiles towards the city's rose ones, as far as the photo is redder than the grey pavements round it. */
export function cycleTile(look: SurfaceLook, seen: RGB | null, tile: RGB | null): SurfaceLook {
  const k = seen && tile ? Math.max(0, Math.min(1, (redness(seen) - redness(tile)) / 0.03)) : 0.6;
  return { ...look, rgb: look.rgb.map((v, i) => Math.round(v + (ROSE[i] - v) * k)) as unknown as RGB };
}

/** How warm a colour is for its brightness: brick about 0.15, grey tiles about 0.08 on the photo. */
export const warmth = (c: RGB): number => (c[0] - c[2]) / Math.max(1, 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]);
const luma = (c: RGB): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
/** Where the aerial's redness is the usual one, and a plain step from it. It knows little, so it moves a tone by TONE_BY_AIR at most. */
const REDNESS: Readonly<Record<Use, readonly [usual: number, step: number]>> = { road: [0.065, 0.045], bay: [0.057, 0.035], pavement: [0.057, 0.04] };
const TONE_BY_AIR = 0.025;
/** The tone (groundTone.ts: grey brick 0, usual 0.05, red 0.1) of brick no street panorama shows, from the aerial photo. */
export const toneFromAir = (red: number, use: Use): number => USUAL_TONE + TONE_BY_AIR * Math.max(-1, Math.min(1, (red - REDNESS[use][0]) / REDNESS[use][1]));
/**
 * `like` as brick of this tone, as bright as it was. Street brick runs from grey to red, baked and concrete alike, and the
 * register does not say which. Measured beside the asphalt of the same panoramas brick is as light as asphalt, its yellow
 * the same, and its red the tone. The game's light is brighter than the photos', which turns that red into pink, so it is
 * taken a third stronger, a little warmer and darker. A grey and a red street are more even than one of mixed brick.
 */
export function brickTone(tone: number, like: Base): Base {
  const t = Math.max(-0.01, Math.min(0.14, tone)), red = 0.025 + 1.3 * t, yellow = 0.05 + 0.4 * Math.max(0, t), c: RGB = [1 + red, 1, 1 - yellow], k = luma(like.rgb) / luma(c) * (1 - 1.2 * Math.max(0, t - USUAL_TONE)), even = Math.max(0, Math.min(1, Math.max((0.03 - t) / 0.03, (t - 0.06) / 0.04)));
  return { ...like, rgb: c.map(v => Math.round(v * k)) as unknown as RGB, mix: like.mix + (Math.min(like.mix, 0.25) - like.mix) * even };
}
/** `seen`: the surface's colour on the aerial photo; `usual`: the median of its kind there, which stands in where the photo shows it in shade; `tone`: its brick on the street panoramas. */
export function lookOf(brick: Brick, use: Use, run = 0, seen: RGB | null = null, usual: RGB | null = null, tone: number | null = null): SurfaceLook {
  const own = LOOKS[brick][use], photo = seen ?? usual, base = brick === 'tile' ? own : brickTone(tone ?? (photo ? toneFromAir(redness(photo), use) : USUAL_TONE), own), turn = (run + TURN[base.bond]) % 180;
  if (!seen || !usual) return { ...base, turn };
  // Brick has its hue already, so only its brightness follows the photo; a tile's channels each do.
  const nudge = (r: number) => Math.max(1 - NUDGE_MAX, Math.min(1 + NUDGE_MAX, r)), k = luma(seen) / Math.max(1, luma(usual));
  return { ...base, turn, rgb: base.rgb.map((v, i) => Math.round(v * nudge(brick === 'tile' ? seen[i] / Math.max(1, usual[i]) : k))) as unknown as RGB };
}
/** Whether a photo pixel is paving in the sun: bright enough, warm, not a white line. */
export const sunlitPaving = (c: RGB): boolean => { const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return l > 112 && l < 196 && c[0] - c[2] > 6 && c[0] - c[2] < 60; };

/**
 * A surface's name across rebuilds of the road cells: its bounding box to the metre, hashed (FNV-1a, 32 bits). Its index
 * would move with every polygon a rebuild adds; this way only a surface that changed loses its look.
 */
export function surfaceKey(ring: readonly (readonly [number, number])[]): number {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity, h = 0x811c9dc5;
  for (const [x, y] of ring) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; }
  for (const v of [a, b, c, d]) { const n = Math.round(v); for (let s = 0; s < 32; s += 8) h = Math.imul(h ^ ((n >> s) & 255), 0x01000193); }
  return h >>> 0;
}
/** The looks by index in `surfaces`. */
export function decodePaving(cell: PavingCell, surfaces: readonly { rings: readonly (readonly (readonly [number, number])[])[] }[]): Map<number, SurfaceLook> {
  const out = new Map<number, SurfaceLook>();
  if (cell.version !== 2) return out;
  const at = new Map(cell.looks.map(l => [l[0], l]));
  surfaces.forEach((s, i) => {
    const l = s.rings[0]?.length ? at.get(surfaceKey(s.rings[0])) : undefined;
    if (l) out.set(i, { rgb: [l[1], l[2], l[3]], mix: l[4] / 255, bond: BONDS[l[5]] ?? 'herringbone', turn: l[6] });
  });
  return out;
}
export const encodeLook = (key: number, l: SurfaceLook): number[] => [key, ...l.rgb, Math.max(1, Math.round(l.mix * 255)), BONDS.indexOf(l.bond), Math.round(l.turn) % 180];

/** The vertex attribute `surfaceLook`: r, g, b, then six bits of turn (180 degrees) and two of mix. All zero: no look. */
export const TURN_STEPS = 64, MIX_STEPS = 4;
export function lookBytes(l: SurfaceLook): [number, number, number, number] {
  const turn = Math.round(l.turn / 180 * TURN_STEPS) % TURN_STEPS, mix = Math.max(0, Math.min(MIX_STEPS - 1, Math.round(l.mix * MIX_STEPS) - 1));
  return [l.rgb[0], l.rgb[1], l.rgb[2], turn * MIX_STEPS + mix];
}
