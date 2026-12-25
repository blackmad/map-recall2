/**
 * What stands on a houseboat's deck, drawn from its measured shape (houseboatShape.ts): cabins of their own height and
 * width with flat, pitched, tiled or sloping roofs, a smaller upper floor, a barge's hold and its wheelhouse, and the
 * way such a boat is finished (thread houseboats, 2026-12-24).
 *
 * Measured per boat: every volume's place, size, height and roof form. Read off photos where there is one: the wall
 * colour, the roof colour and, on the side the photo shows, the windows (houseboatWindows.ts). Not known, and chosen by a hash of the id in the shares 64 photographed boats have:
 * what the wall is made of, the kind of windows and where they sit, railings, plants.
 */
import earcut from 'earcut';
import type { Boarding } from './look/boards.js';
import type { HouseboatDress } from './houseboatLook.js';
import { luma, paneTone } from './houseboatLook.js';
import type { BoatVolume } from './houseboatShape.js';
import { openingsOn, type BoatWindows, type ReadKind } from './houseboatWindows.js';
import type { Pt2 } from './houseboatKit.js';
import { box, camberedRoof, clipPlan, prism, railing, sedum, solarPanels, strut, PART_COLOURS, type BoatXY, type Tier, type TriSink, type V3 } from './houseboatParts.js';

type Rnd = (salt: string) => number;
/** The boats' own hash hardly stirs its last letters, and a row of windows drew the same blind: stir its number once more. */
const stirred = (rnd: Rnd): Rnd => salt => { let h = Math.floor(rnd(salt) * 4294967296) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export type WindowStyle = 'sets' | 'bars' | 'modern' | 'slits' | 'square';
export interface BoatFinish {
  /** The wall's make (look/boards.ts), 0 for smooth paint. */
  walls: Boarding | 0;
  windows: WindowStyle;
  /** The board round a flat roof: its height and how far it stands out over the wall, m. */
  edge: number; out: number;
  /** An upper floor in a make and colour of its own. */
  upper: { walls: Boarding | 0; hex: string } | null;
  tiles: string;
  /** Painted shutters beside the smaller windows. */
  shutters: string | null;
}

const pickShare = <T>(shares: readonly (readonly [T, number])[], r: number): T => {
  let at = r * shares.reduce((n, [, k]) => n + k, 0);
  for (const [v, n] of shares) if ((at -= n) < 0) return v;
  return shares[shares.length - 1][0];
};
/** Of the 32 photographed arks: 18 lying boards, 6 smooth, 4 standing boards, 2 brick, 1 metal sheet, 1 large panels. */
const ARK_WALLS: readonly (readonly [Boarding | 0, number])[] = [[1, 18], [0, 5], [2, 5], [4, 2], [3, 1], [6, 2]];
const HULLBOX_WALLS: readonly (readonly [Boarding | 0, number])[] = [[1, 7], [0, 5], [2, 3], [3, 1]];
const WINDOWS: readonly (readonly [WindowStyle, number])[] = [['sets', 13], ['bars', 6], ['modern', 6], ['slits', 3], ['square', 5]];
const TILES = ['#4a4644', '#3f4246', '#5a4a42', '#8a4d3a', '#7a5548', '#585f56'] as const;
const UPPER = ['#e9e6dc', '#4a4d50', '#8d6a48', '#6d7a70', '#7f4a3c', '#a9a79c', '#54677a'] as const;
const SHUTTERS = ['#8e2f2a', '#2f5f52', '#2f4f72', '#3b3a38'] as const;
const SKYLIGHT = '#b9c7cf', UNDER = '#4a4640', TRIM = '#c3c6c4', CURTAIN = '#ddd6c6', TEAK = ['#6e4a30', '#7f5838', '#5c3d29'] as const;
const of = <T>(list: readonly T[], r: number): T => list[Math.min(list.length - 1, Math.floor(r * list.length))];

export function boatFinish(kind: 'ark' | 'barge' | 'hullbox', dress: HouseboatDress, rnd0: Rnd): BoatFinish {
  const rnd = stirred(rnd0);
  const walls = pickShare(kind === 'ark' ? ARK_WALLS : HULLBOX_WALLS, rnd('walls'));
  const windows = pickShare(WINDOWS, rnd('windows'));
  return {
    // Brick is never white-blue or black here, and standing seams are bare zinc or dark: keep each to a colour it comes in.
    walls: walls === 4 && (luma(dress.wall) > 0.75 || luma(dress.wall) < 0.18) ? 1 : walls, windows,
    edge: 0.16 + 0.26 * rnd('edge'), out: windows === 'modern' ? 0.06 + 0.2 * rnd('out') : 0.14 + 0.36 * rnd('out'),
    upper: rnd('upper') < 0.4 ? { walls: of([1, 2, 6, 3] as const, rnd('upper-walls')), hex: of(UPPER, rnd('upper-hex')) } : null,
    tiles: of(TILES, rnd('tiles')), shutters: windows !== 'modern' && windows !== 'slits' && rnd('shutters') < 0.14 ? of(SHUTTERS, rnd('shutter-hex')) : null,
  };
}

/** A wall as seen from outside: `p(t, out, z)` lies t along it and `out` in front of it. */
export interface Wall { p(t: number, out: number, z: number): V3; n: V3; along: V3; len: number }
export const sideWall = (f: BoatXY, a0: number, a1: number, b: number, sg: 1 | -1): Wall => ({ p: (t, o, z) => f.at(a0 + t, b + sg * o, z), n: f.dir(0, sg, 0), along: f.dir(1, 0, 0), len: a1 - a0 });
export const endWall = (f: BoatXY, a: number, b0: number, b1: number, e: 1 | -1): Wall => ({ p: (t, o, z) => f.at(a + e * o, b0 + t, z), n: f.dir(e, 0, 0), along: f.dir(0, 1, 0), len: b1 - b0 });

export interface Glazing { /** A round light. */ round?: boolean; t: number; w: number; z0: number; z1: number; /** Panes side by side. */ lights: number; /** Rows a glazing bar cuts them in. */ rows: number; door?: string; shutters?: string }

/** The openings of one storey's wall, a few unlike ones with the blank stretches between them that real boats have. */
export function planGlazing(len: number, floor: number, head: number, style: WindowStyle, side: 'water' | 'quay' | 'end', rnd: Rnd, shutters: string | null = null): Glazing[] {
  const out: Glazing[] = [], top = Math.min(floor + 2.08, head - 0.16), room = top - floor, sill = (z: number) => Math.min(top - 0.35, floor + z * Math.min(1, room / 2.08)), rows = style === 'bars' ? 3 : 1;
  if (room < 0.55 || len < 1.1) return out;
  let at = 0;
  // A ship's low cabin: a row of wide, low lights along it, as high as the wall lets them.
  if (room < 1.45 && side !== 'end') {
    const w = 0.85 + 0.55 * rnd('low-w'), every = w + 0.7 + 0.9 * rnd('low-gap'), n = Math.min(12, Math.max(1, Math.floor((len - 0.8) / every))), z0 = floor + 0.24 * room;
    for (let k = 0; k < n; k++) if (rnd(`low${k}`) > 0.12) out.push({ t: len * (k + 0.5) / n, w, z0, z1: top, lights: w > 1.15 ? 2 : 1, rows: 1 });
    return out;
  }
  for (let k = 0; k < 24; k++) {
    const r = rnd(`g${k}`), v = rnd(`v${k}`);
    let g: { w: number; z: number; lights: number; rows: number; tall?: boolean; n?: number };
    if (room > 1.75 && k === 0 && side === 'water' && len > 5) g = style === 'modern' ? { w: 2.4 + v, z: 0.06, lights: 2, rows: 1 } : { w: 1.5 + 0.3 * v, z: 0.06, lights: 2, rows };
    else if (style === 'slits' && r < 0.5) g = { w: 0.42, z: 0.35, lights: 1, rows: 1, n: 2 + Math.round(v * 1.4) };
    else if (style === 'modern' || style === 'slits') g = r < 0.45 ? { w: 2.2 + 1.1 * v, z: side === 'quay' ? 0.9 : 0.35, lights: 2, rows: 1 } : r < 0.7 ? { w: 0.75, z: 0.1, lights: 1, rows: 1 } : { w: 1.3 + 0.5 * v, z: 0.95, lights: 1, rows: 1 };
    else if (style === 'square') g = { w: 0.85 + 0.25 * v, z: 0.95, lights: 1, rows: 1 };
    else g = r < (side === 'quay' ? 0.2 : 0.45) ? { w: 2.0 + 0.7 * v, z: 0.72, lights: 3, rows } : r < 0.75 ? { w: 1.2 + 0.4 * v, z: 0.8, lights: 2, rows } : { w: 0.6 + 0.2 * v, z: 1.35, lights: 1, rows: 1 };
    const n = g.n ?? 1, w = n * g.w + (n - 1) * 0.3, gap = k ? (side === 'quay' && rnd(`blank${k}`) < 0.3 ? 2.2 : 0.55) + (style === 'square' ? 0.5 : 1.15) * rnd(`gap${k}`) : 0;
    if (at + gap + w > len - 0.9) { if (at + gap + 0.8 < len - 0.9 && !out.length) out.push({ t: at + gap + 0.4, w: 0.8, z0: sill(0.95), z1: top, lights: 1, rows: 1 }); break; }
    at += gap;
    for (let i = 0; i < n; i++) out.push({ t: at + g.w / 2 + i * (g.w + 0.3), w: g.w, z0: sill(g.z), z1: top, lights: g.lights, rows: g.rows, ...(shutters && g.lights < 3 && g.z > 0.6 ? { shutters } : {}) });
    at += w;
  }
  // What is left over goes to both ends, more to one than the other.
  const spare = len - at, from = Math.max(0.4, spare * (0.3 + 0.4 * rnd('shift')));
  for (const g of out) g.t += from;
  return side === 'end' ? out.slice(0, 2) : out;
}

/** Openings read off a photo, at their own place and width; how high they sit and how they are divided is the boat's style. */
export function readGlazing(read: readonly { t: number; w: number; kind: ReadKind }[], floor: number, head: number, style: WindowStyle): Glazing[] {
  const top = Math.min(floor + 2.08, head - 0.16), room = top - floor, wide = style === 'modern' ? 2.2 : 1.15;
  if (room < 0.3) return [];
  return read.map(({ t, w, kind }) => {
    if (kind === 'porthole') { const r = Math.min(0.24, w / 2, room * 0.4), z = floor + room * 0.62; return { t, w: 2 * r, z0: z - r, z1: z + r, lights: 1, rows: 1, round: true }; }
    const door = kind === 'door', low = room < 1.45, sill = door ? 0.06 : low ? 0.24 * room : (style === 'modern' && w > 1.6) || (style === 'slits' && w < 0.7) ? 0.35 : w > 2 ? 0.72 : w < 0.7 ? 1.0 : 0.82;
    return { t, w, z0: Math.min(top - 0.35, floor + sill * (low ? 1 : Math.min(1, room / 2.08))), z1: top, lights: w > 2 * wide ? 3 : w > wide ? 2 : 1, rows: style === 'bars' && !low ? 3 : 1 };
  });
}

/** Far: a frame, a pane and its uprights. Near: a frame that stands off the wall with the panes back in it, sill, bars, blinds and curtains. */
export function drawGlazing(s: TriSink, w: Wall, g: Glazing, tier: Tier, frame: string, rnd: Rnd) {
  if (g.round) { porthole(s, w, g.t, (g.z0 + g.z1) / 2, g.w / 2, tier === 'near'); return; }
  const near = tier === 'near', { p, n } = w, t0 = g.t - g.w / 2, t1 = g.t + g.w / 2, fr = g.lights > 1 ? 0.08 : 0.07, minus = (v: V3): V3 => [-v[0], -v[1], -v[2]];
  const plate = (a: number, b: number, z0: number, z1: number, o: number, hex: string) => s.quad(p(a, o, z0), p(b, o, z0), p(b, o, z1), p(a, o, z1), hex, n);
  plate(t0 - fr, t1 + fr, g.z0 - fr, g.z1 + fr, 0.025, frame);
  if (g.door) {
    plate(t0, t1, g.z0, g.z1, 0.045, g.door);
    plate(t0 + g.w * 0.22, t1 - g.w * 0.22, g.z0 + (g.z1 - g.z0) * 0.55, g.z1 - 0.18, 0.06, PART_COLOURS.glass);
    return;
  }
  const lw = g.w / g.lights;
  if (near) for (let k = 0; k < g.lights; k++) {
    const a = t0 + k * lw, b = a + lw;
    plate(a, b, g.z0, g.z1, 0.04, paneTone(rnd(`pane${k}`)));
    if (!k && rnd('curtain') < 0.45) plate(a, a + lw * 0.3, g.z0, g.z1, 0.045, CURTAIN);
  } else plate(t0, t1, g.z0, g.z1, 0.045, paneTone(rnd('pane0')));
  const deep = near ? 0.075 : 0.055;
  for (let k = 1; k < g.lights; k++) { const m = t0 + k * lw; plate(m - 0.035, m + 0.035, g.z0, g.z1, deep, frame); }
  if (g.shutters) for (const m of [t0 - fr - 0.24, t1 + fr + 0.24]) plate(m - 0.21, m + 0.21, g.z0 - fr, g.z1 + fr, 0.04, g.shutters);
  if (!near) return;
  for (let r = 1; r < g.rows; r++) { const z = g.z0 + (g.z1 - g.z0) * r / g.rows; plate(t0, t1, z - 0.017, z + 0.017, 0.07, frame); }
  // The frame's own depth: head and jambs, with the faces they show towards the pane.
  const o = 0.12;
  plate(t0 - fr, t1 + fr, g.z1, g.z1 + fr, o, frame);
  s.quad(p(t0, 0.04, g.z1), p(t1, 0.04, g.z1), p(t1, o, g.z1), p(t0, o, g.z1), frame, [0, 0, -1]);
  plate(t0 - fr, t0, g.z0 - fr, g.z1, o, frame); plate(t1, t1 + fr, g.z0 - fr, g.z1, o, frame);
  s.quad(p(t0, 0.04, g.z0), p(t0, o, g.z0), p(t0, o, g.z1), p(t0, 0.04, g.z1), frame, w.along);
  s.quad(p(t1, 0.04, g.z0), p(t1, o, g.z0), p(t1, o, g.z1), p(t1, 0.04, g.z1), frame, minus(w.along));
  // The sill, with its top.
  plate(t0 - fr - 0.04, t1 + fr + 0.04, g.z0 - fr - 0.05, g.z0, o + 0.05, frame);
  s.quad(p(t0 - fr - 0.04, 0.02, g.z0), p(t1 + fr + 0.04, 0.02, g.z0), p(t1 + fr + 0.04, o + 0.05, g.z0), p(t0 - fr - 0.04, o + 0.05, g.z0), frame, [0, 0, 1]);
}

/** A bush's leaves, and the tops of one without flowers: freePlants/housePlants.ts finds the bushes of a chunk by them. */
export const BUSH_LEAF = '#4f8a3c', BUSH_PLAIN = '#6a9f4c';
/** A shrub in its pot. */
export function shrub(s: TriSink, f: BoatXY, a: number, b: number, z: number, r: number, h: number, pot: string, bloom: string) {
  box(s, f, a - r, a + r, b - r, b + r, z, z + 0.33, null, pot);
  bush(s, f, a, b, z + 0.33, r, h, bloom);
}
/** A six-sided bush that swells and closes at the top, not a cube. */
function bush(s: TriSink, f: BoatXY, a: number, b: number, z: number, r: number, h: number, bloom: string) {
  const leaf = BUSH_LEAF;
  const ring = (q: number, zq: number, turn: number) => Array.from({ length: 6 }, (_, k) => { const t = (k + turn) * Math.PI / 3; return f.at(a + Math.cos(t) * q, b + Math.sin(t) * q, zq); });
  const low = ring(r * 0.95, z, 0), mid = ring(r * 1.55, z + h * 0.5, 0.5), top = f.at(a, b, z + h);
  for (let k = 0; k < 6; k++) {
    const n = (k + 1) % 6, t = (k + 0.5) * Math.PI / 3, t2 = (k + 1) * Math.PI / 3;
    s.tri(low[k], low[n], mid[k], leaf, f.dir(Math.cos(t), Math.sin(t), -0.3)); s.tri(mid[k], mid[n], low[n], leaf, f.dir(Math.cos(t2), Math.sin(t2), 0.1));
    s.tri(mid[k], mid[n], top, k % 2 ? bloom : leaf, f.dir(Math.cos(t2), Math.sin(t2), 0.9));
  }
}

/** Floors a wall of `height` holds: one, one over a low basement in the pontoon, or two. */
export function storeysOf(height: number, two = height >= 4.35): { /** Above the deck. */ floors: number[]; /** The wall under the first floor has small windows of its own. */ low: boolean } {
  if (two && height >= 2.6) return { floors: [0, height / 2], low: false };
  const lift = Math.max(0, height - 2.7);
  return { floors: [lift], low: lift >= 0.85 };
}

export interface VolumeBoat {
  f: BoatXY; tier: Tier; kind: 'ark' | 'barge' | 'hullbox'; L: number; W: number; hullTop: number;
  /** The hull's outline in the boat's frame. */
  plan: readonly Pt2[];
  waterSide: 1 | -1;
  dress: HouseboatDress; finish: BoatFinish;
  /** The roof's colour on the aerial photo. */
  roofHex: string | undefined; doorHex: string;
  cover: 'solar' | 'sedum' | null;
  /** The openings read off the photo, on the side it shows (houseboatWindows.ts). */
  windows?: BoatWindows | null;
  rnd: Rnd;
  plant(a: number, b: number, z: number, salt: string): void;
  pipe(a: number, b: number, z: number): void;
}
/** A volume as it is drawn, and the volume beside it at each end. */
interface Placed extends Omit<BoatVolume, 'role'> { plan: Pt2[]; role: 'cabin' | 'hold' | 'wheelhouse'; /** Two floors, as the photo shows. */ two: boolean; i: number; before: BoatVolume | null; after: BoatVolume | null }

const widthOf = (plan: readonly Pt2[], a: number): [number, number] | null => {
  let lo = Infinity, hi = -Infinity;
  plan.forEach((p, i) => { const q = plan[(i + 1) % plan.length]; if ((p[0] <= a && q[0] > a) || (q[0] <= a && p[0] > a)) { const b = p[1] + (q[1] - p[1]) * (a - p[0]) / (q[0] - p[0]); lo = Math.min(lo, b); hi = Math.max(hi, b); } });
  return hi > lo ? [lo, hi] : null;
};

/** The volumes fitted on the hull: walls by the hull's edge follow it, others keep the deck beside them. */
export function placeVolumes(boat: Pick<VolumeBoat, 'kind' | 'L' | 'W' | 'hullTop' | 'plan'>, volumes: readonly BoatVolume[]): Placed[] {
  const { kind, L, W, hullTop } = boat, ark = kind === 'ark', edge = ark ? 0.22 : 0.34, k = Math.max(0.5, 1 - 2 * edge / W);
  const inset = ark ? null : boat.plan.map(([a, b]) => [a, b * k] as Pt2), lim = W / 2 - edge, end = L / 2 - (ark ? 0.25 : 0.5), snap = (b: number) => Math.abs(b) > lim - 0.45 ? Math.sign(b) * lim : b;
  const fitted = volumes.map(v => {
    let b0 = snap(v.b0), b1 = snap(v.b1);
    // The height model's half-metre cells lose a wall that is not whole: a cabin nearly as wide as the hull is that wide.
    if (b1 - b0 < 1.6) { const c = Math.max(-lim + 0.8, Math.min(lim - 0.8, (b0 + b1) / 2)); b0 = c - 0.8; b1 = c + 0.8; }
    return { ...v, b0, b1, a0: Math.max(-end, v.a0), a1: Math.min(end, v.a1) };
  }).filter(v => v.a1 - v.a0 >= 1.2 && v.ridge > hullTop + 0.45);
  const single = kind !== 'ark';
  return fitted.map((v, i) => {
    const wheel = single && v.role === 'wheelhouse', tall = v.eaves - hullTop, role = wheel ? 'wheelhouse' as const : tall < (kind === 'barge' ? 1.45 : single ? 0.8 : 0) ? 'hold' as const : 'cabin' as const;
    let plan: Pt2[] = inset ? clipPlan(clipPlan(clipPlan(clipPlan(inset, 0, v.a0, true), 0, v.a1, false), 1, v.b0, true), 1, v.b1, false) : [[v.a0, v.b0], [v.a1, v.b0], [v.a1, v.b1], [v.a0, v.b1]];
    if (wheel || (single && v.role === 'upper')) { const at = [v.a0 + 0.05, (v.a0 + v.a1) / 2, v.a1 - 0.05].map(a => widthOf(plan, a)); const lo = Math.max(...at.map(x => x?.[0] ?? -0.8)), hi = Math.min(...at.map(x => x?.[1] ?? 0.8)); if (hi - lo > 1) { const c = (lo + hi) / 2, h = Math.max(0.8, (hi - lo) * (wheel ? 0.39 : 0.5)); plan = [[v.a0, c - h], [v.a1, c - h], [v.a1, c + h], [v.a0, c + h]]; v = { ...v, b0: c - h, b1: c + h }; } }
    const beside = (o: BoatVolume | undefined, d: number) => o && o.role !== 'wheelhouse' && d < 0.6 ? o : null;
    return { ...v, plan, role, two: v.role === 'upper' || (!v.role && v.eaves - hullTop >= 4.35), i, before: beside(fitted[i - 1], v.a0 - (fitted[i - 1]?.a1 ?? -1e9)), after: beside(fitted[i + 1], (fitted[i + 1]?.a0 ?? 1e9) - v.a1) };
  }).filter(v => v.plan.length >= 3);
}

/** The upright walls round a plan, boarded; `topAt` gives the wall's height at a point across. */
function walls(s: TriSink, f: BoatXY, plan: readonly Pt2[], z0: number, topAt: (b: number) => number, hex: string, make: Boarding | 0, run: number) {
  const area = plan.reduce((t, p, i) => { const q = plan[(i + 1) % plan.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0), high = Math.max(...plan.map(p => topAt(p[1])));
  plan.forEach((p, i) => {
    const q = plan[(i + 1) % plan.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), zp = topAt(p[1]), zq = topAt(q[1]), n = area > 0 ? f.dir(q[1] - p[1], p[0] - q[0], 0) : f.dir(p[1] - q[1], q[0] - p[0], 0);
    const a = f.at(p[0], p[1], z0), b = f.at(q[0], q[1], z0), c = f.at(q[0], q[1], zq), d = f.at(p[0], p[1], zp), u0 = run, u1 = run + l;
    if (make) { s.tri(a, b, c, hex, n, [[u0, high - z0], [u1, high - z0], [u1, high - zq]], make); s.tri(a, c, d, hex, n, [[u0, high - z0], [u1, high - zq], [u0, high - zp]], make); } else s.quad(a, b, c, d, hex, n);
    run = u1;
  });
}
const lidOf = (s: TriSink, f: BoatXY, plan: readonly Pt2[], z: (b: number) => number, hex: string, up: 1 | -1) => { const ix = earcut(plan.flat()); for (let i = 0; i < ix.length; i += 3) s.tri(...ix.slice(i, i + 3).map(k => f.at(plan[k][0], plan[k][1], z(plan[k][1]))) as [V3, V3, V3], hex, [0, 0, up]); };

/** What the photo shows of one floor of a cabin, or null where it has nothing to say: the other side, or an upper floor nobody read a window on. */
function seen(boat: VolumeBoat, sg: 1 | -1, a0: number, a1: number, level: number, floors: number) {
  if (boat.windows?.side !== sg || Math.min(a1, boat.windows.to) - Math.max(a0, boat.windows.from) < 0.5) return null;
  const here = boat.windows.openings.filter(o => o.a0 + o.a1 > 2 * a0 && o.a0 + o.a1 < 2 * a1), row = here.filter(o => o.upper === level > 0);
  if (row.length) return row;
  // A cabin of one floor whose windows were read as the upper row, over a hold beside it.
  if (floors === 1) return here;
  return level ? null : row;
}

/** Whether the photo stops short of a wall, and whether an opening lies past where it stops. */
const unseen = ({ windows: w }: VolumeBoat, w0: number, w1: number) => !!w && (w.from > w0 + 1 || w.to < w1 - 1);
const beyond = ({ windows: w }: VolumeBoat, w0: number, o: Glazing) => !!w && (w0 + o.t + o.w / 2 < w.from - 0.3 || w0 + o.t - o.w / 2 > w.to + 0.3);

export function drawVolumes(s: TriSink, given: VolumeBoat, volumes: readonly BoatVolume[]): Placed[] {
  const boat = { ...given, rnd: stirred(given.rnd) };
  const { f, tier, hullTop, dress, finish, rnd, waterSide } = boat, near = tier === 'near', placed = placeVolumes(boat, volumes), ark = boat.kind === 'ark';
  if (!placed.length) return placed;
  const main = placed.reduce((m, v) => (v.a1 - v.a0) > (m.a1 - m.a0) ? v : m), lowest = Math.min(...placed.map(v => v.ridge));
  let doored = false;
  for (const v of placed) {
    const salt = `v${v.i}`, sub: Rnd = k => rnd(`${salt}:${k}`), c = (v.b0 + v.b1) / 2, half = (v.b1 - v.b0) / 2, len = v.a1 - v.a0;
    if (v.role === 'wheelhouse') { wheelhouse(s, boat, v, sub); continue; }
    if (v.role === 'hold') { hold(s, boat, v, sub, v === main); continue; }
    const own = finish.upper && v.two && placed.length > 1 && v.ridge > lowest + 1.2 ? finish.upper : null, hex = own?.hex ?? dress.wall, make = own ? own.walls : finish.walls;
    const flat = v.roof === 'flat', lean = v.roof === 'lean', lowWall = v.ridge - hullTop < 1.7;
    // A low cabin has a thin roof: a deep board would hide its windows.
    const edge = lowWall ? 0.11 + 0.2 * (finish.edge - 0.16) : finish.edge, brim = lowWall ? Math.min(0.16, finish.out) : finish.out, up = flat ? Math.min(0.24, edge * 0.6) : 0;
    const wallTop = (b: number) => flat ? v.ridge - up : lean ? v.eaves + (v.ridge - v.eaves) * (b - v.b0) / Math.max(0.5, v.b1 - v.b0) - 0.12 : v.eaves;
    walls(s, f, v.plan, hullTop, wallTop, hex, make, sub('run') * 3);
    // Windows and doors, storey by storey, where the side runs straight.
    const low = Math.min(wallTop(v.b0), wallTop(v.b1)), { floors, low: basement } = storeysOf(low - hullTop, v.two);
    let w0 = v.a0 + 0.12, w1 = v.a1 - 0.12;
    if (!ark) { const full = v.b1 - v.b0, ok = (a: number) => { const w = widthOf(v.plan, a); return !!w && w[1] - w[0] > full * 0.93; }; while (w0 < w1 && !ok(w0)) w0 += 0.25; while (w1 > w0 && !ok(w1)) w1 -= 0.25; }
    for (const sg of [1, -1] as const) {
      const b = sg > 0 ? v.b1 : v.b0, wall = sideWall(f, w0, w1, b, sg), water = sg === waterSide, head = Math.min(wallTop(b), low + 0.6);
      if (w1 - w0 < 1) continue;
      floors.forEach((fl, level) => {
        const next = floors[level + 1], z = hullTop + fl, top = next ? hullTop + next : Math.min(head, z + 2.9), read = seen(boat, sg, v.a0, v.a1, level, floors.length);
        const g = read ? readGlazing(openingsOn(read, w0, w1), z, top, finish.windows) : [];
        const plan = !read || unseen(boat, w0, w1) ? planGlazing(wall.len, z, top, finish.windows, water ? 'water' : 'quay', k => sub(`${sg}${level}${k}`), read ? null : finish.shutters) : [];
        g.push(...(read ? plan.filter(o => beyond(boat, w0, o)) : plan));
        // The front door is on the quay side of the longest cabin; a photographed side has the doors the photo shows.
        if (!doored && !read && !water && !level && v === main && fl < 0.5 && top - z > 1.9) {
          doored = true;
          const at = g.findIndex(o => o.w < 1.7); const t = at >= 0 ? g.splice(at, 1)[0].t : 0.8;
          if (g.every(o => Math.abs(o.t - t) > o.w / 2 + 0.6)) g.push({ t, w: 0.9, z0: z + 0.06, z1: z + 2.0, lights: 1, rows: 1, door: boat.doorHex });
        }
        g.forEach((o, i) => drawGlazing(s, wall, o, tier, dress.frame, k => sub(`${i}${k}${sg}${level}`)));
      });
      // A basement in the pontoon has small windows just over the water.
      if (basement) for (let k = 0, m = Math.max(1, Math.round(wall.len / 5)); k < m; k++) drawGlazing(s, wall, { t: wall.len * (k + 0.5) / m, w: 0.9, z0: hullTop + 0.18, z1: hullTop + 0.55, lights: 1, rows: 1 }, tier, dress.frame, k2 => sub(`low${k}${k2}`));
    }
    for (const e of [1, -1] as const) {
      // An end is seen where nothing stands against it, or over the roof that does.
      const next = e > 0 ? v.after : v.before, a = e > 0 ? v.a1 : v.a0, span = widthOf(v.plan, a - e * 0.06), clear = next ? next.ridge : 0;
      if (!span || span[1] - span[0] < 1.8 || (next && next.ridge >= low - 1.2)) continue;
      const wall = endWall(f, a, span[0], span[1], e);
      floors.forEach((fl, level) => {
        const z = Math.max(hullTop + fl, clear + 0.12), top = Math.min(floors[level + 1] ? hullTop + floors[level + 1] : low, z + 2.6);
        if (top - z < 1.2) return;
        // Out onto the deck, or onto the lower roof: glazed doors; else a window or two.
        const free = next ? next.a1 - next.a0 : e > 0 ? boat.L / 2 - v.a1 : v.a0 + boat.L / 2, out = !level && free > 1.1 || (next && top - z > 1.85);
        const g = out && top - z > 1.8 ? [{ t: wall.len / 2, w: Math.min(1.5, wall.len - 0.8), z0: z + 0.05, z1: z + 2.0, lights: 2, rows: finish.windows === 'bars' ? 3 : 1 }] : planGlazing(wall.len, z, top, finish.windows, 'end', k => sub(`e${e}${level}${k}`));
        g.forEach((o, i) => drawGlazing(s, wall, o, tier, dress.frame, k => sub(`e${i}${k}${e}${level}`)));
      });
      // Life on the lower roof beside an upper floor.
      if (next && next.roof === 'flat' && next.a1 - next.a0 > 2.4 && sub(`terrace${e}`) < 0.6) terrace(s, boat, next, a, e, sub);
    }
    if (near && ark) for (const [a, b] of v.plan) box(s, f, a - 0.06, a + 0.06, b - 0.06, b + 0.06, hullTop, wallTop(b), null, dress.frame);
    if (flat) {
      const over = (a: number, n: BoatVolume | null) => n && n.ridge > v.ridge ? 0 : brim, o0 = over(v.a0, v.before), o1 = over(v.a1, v.after);
      const kb = 1 + brim / half, plan = v.plan.map(([a, b]) => [a <= v.a0 + 0.02 ? a - o0 : a >= v.a1 - 0.02 ? a + o1 : a, c + (b - c) * kb] as Pt2), z = v.ridge;
      prism(s, f, plan, z - edge, z, boat.cover === 'solar' ? '#55595d' : boat.roofHex ?? '#8a8e91', own ? dress.frame : dress.fascia);
      if (brim > 0.12) lidOf(s, f, plan, () => z - edge, UNDER, -1);
      if (near) plan.forEach((p, i) => { const q = plan[(i + 1) % plan.length]; strut(s, f.at(p[0], p[1], z), f.at(q[0], q[1], z), 0.06, TRIM); });
      roofLife(s, boat, v, w0, w1, sub, v === main);
    } else if (lean) {
      const o = finish.out, zAt = (b: number) => v.eaves + (v.ridge - v.eaves) * (b - v.b0) / Math.max(0.5, v.b1 - v.b0), plan = v.plan.map(([a, b]) => [a <= v.a0 + 0.02 ? a - o : a >= v.a1 - 0.02 ? a + o : a, c + (b - c) * (1 + o / half)] as Pt2);
      plan.forEach((p, i) => { const q = plan[(i + 1) % plan.length], zp = zAt(p[1]), zq = zAt(q[1]), m: Pt2 = [(p[0] + q[0]) / 2 - (v.a0 + v.a1) / 2, (p[1] + q[1]) / 2 - c]; const end = Math.abs(p[0] - q[0]) < 0.01; s.quad(f.at(p[0], p[1], zp - 0.22), f.at(q[0], q[1], zq - 0.22), f.at(q[0], q[1], zq), f.at(p[0], p[1], zp), dress.fascia, f.dir(end ? m[0] : 0, end ? 0 : m[1], 0)); });
      lidOf(s, f, plan, zAt, boat.cover === 'solar' ? '#55595d' : boat.roofHex ?? '#8a8e91', 1); lidOf(s, f, plan, b => zAt(b) - 0.22, UNDER, -1);
    } else pitched(s, boat, v, hex, make, sub);
  }
  // A stove pipe on the longest cabin, away from its middle.
  if (main.role !== 'wheelhouse') {
    const helm = placed.find(v => v.role === 'wheelhouse'), ends = rnd('pipe') < 0.5 ? [0.14, 0.86] : [0.86, 0.14], spots = ends.map(k => main.a0 + (main.a1 - main.a0) * k), a = spots.find(q => !helm || q < helm.a0 - 0.4 || q > helm.a1 + 0.4) ?? spots[0], w = widthOf(main.plan, a), b = w ? (w[0] + w[1]) / 2 + (w[1] - w[0]) * 0.2 * waterSide : 0, c = (main.b0 + main.b1) / 2, half = (main.b1 - main.b0) / 2;
    if (w && w[1] - w[0] > 1) boat.pipe(a, b, main.roof === 'gable' ? main.ridge - (main.ridge - main.eaves) * Math.abs(b - c) / half - 0.1 : main.roof === 'lean' ? Math.min(main.eaves, main.ridge) : main.ridge - 0.02);
  }
  return placed;
}

/** A pitched roof along the boat, tiled or in sheet, with the gable's boards, a dormer or two when there is a floor under it. */
function pitched(s: TriSink, boat: VolumeBoat, v: Placed, hex: string, make: Boarding | 0, rnd: Rnd) {
  const { f, tier, dress, finish } = boat, near = tier === 'near', c = (v.b0 + v.b1) / 2, half = (v.b1 - v.b0) / 2, rise = v.ridge - v.eaves, o = 0.18 + 0.22 * rnd('eaves'), drop = o * rise / half;
  const o0 = v.before && v.before.ridge > v.eaves ? 0 : 0.2, o1 = v.after && v.after.ridge > v.eaves ? 0 : 0.2, a0 = v.a0 - o0, a1 = v.a1 + o1, slope = Math.hypot(half + o, rise + drop);
  // A photographed roof that is red, brown or dark is tile of that colour; a pale one is sheet or bitumen.
  const photo = boat.roofHex, tiled = !photo || luma(photo) < 0.6 || rnd('sheet') < 0.5, roof = tiled ? photo === '#a35d45' ? photo : finish.tiles : photo;
  for (const sg of [1, -1] as const) {
    const eb = c + sg * (half + o), ez = v.eaves - drop, A = f.at(a0, eb, ez), B = f.at(a1, eb, ez), C = f.at(a1, c, v.ridge), D = f.at(a0, c, v.ridge), n = f.dir(0, sg * rise, half), l = a1 - a0;
    s.tri(A, B, C, roof, n, [[0, slope], [l, slope], [l, 0]], tiled ? 5 : 3); s.tri(A, C, D, roof, n, [[0, slope], [l, 0], [0, 0]], tiled ? 5 : 3);
    // The gutter board.
    s.quad(f.at(a0, eb, ez - 0.14), f.at(a1, eb, ez - 0.14), B, A, dress.fascia, f.dir(0, sg, 0));
    if (near) s.quad(f.at(a0, eb, ez - 0.14), f.at(a1, eb, ez - 0.14), f.at(a1, c + sg * half, ez - 0.14), f.at(a0, c + sg * half, ez - 0.14), UNDER, [0, 0, -1]);
  }
  for (const e of [1, -1] as const) {
    const a = e > 0 ? v.a1 : v.a0, ae = e > 0 ? a1 : a0, n = f.dir(e, 0, 0), run = v.b1 - v.b0;
    s.tri(f.at(a, v.b0, v.eaves), f.at(a, v.b1, v.eaves), f.at(a, c, v.ridge), hex, n, make ? [[0, rise + 0.5], [run, rise + 0.5], [run / 2, 0.5]] : undefined, make || 1);
    // Bargeboards down both slopes.
    for (const sg of [1, -1]) { const eb = c + sg * (half + o), ez = v.eaves - drop; s.quad(f.at(ae, eb, ez - 0.16), f.at(ae, c, v.ridge - 0.16), f.at(ae, c, v.ridge + 0.02), f.at(ae, eb, ez + 0.02), dress.frame, n); }
    if (rise > 1.3 && half > 1.4) drawGlazing(s, endWall(f, a, c - 1, c + 1, e), { t: 1, w: 0.7, z0: v.eaves + 0.1, z1: v.eaves + Math.min(0.85, rise * 0.5), lights: 1, rows: 1 }, tier, dress.frame, k => rnd(`gable${e}${k}`));
  }
  if (near) strut(s, f.at(a0, c, v.ridge + 0.02), f.at(a1, c, v.ridge + 0.02), 0.14, roof);
  const len = v.a1 - v.a0;
  // Skylights in a low roof, dormers in a high one.
  const m = Math.min(3, Math.floor(len / (rise > 1.7 ? 5 : 6)));
  if (rise > 1.7 && half > 1.6) for (let k = 0; k < m; k++) for (const sg of [1, -1] as const) {
    if (rnd(`dormer${k}${sg}`) > 0.6) continue;
    const a = v.a0 + len * (k + 0.5) / m, w = 0.8 + 0.6 * rnd(`dw${k}`), z0 = v.eaves + 0.25, z1 = v.eaves + Math.min(1.5, rise * 0.72), at = (z: number) => half * (1 - (z - v.eaves) / rise), bf = c + sg * at(z0);
    // Cheeks and a flat lid run back into the slope.
    const back = c + sg * at(z1);
    s.quad(f.at(a - w, bf, z1), f.at(a + w, bf, z1), f.at(a + w, back, z1), f.at(a - w, back, z1), '#8a8e91', [0, 0, 1]);
    for (const e of [1, -1]) s.tri(f.at(a + e * w, bf, z0), f.at(a + e * w, bf, z1), f.at(a + e * w, back, z1), hex, f.dir(e, 0, 0));
    const wall = sideWall(f, a - w, a + w, bf, sg);
    s.quad(wall.p(0, 0, z0), wall.p(2 * w, 0, z0), wall.p(2 * w, 0, z1), wall.p(0, 0, z1), hex, wall.n);
    drawGlazing(s, wall, { t: w, w: 2 * w - 0.35, z0: z0 + 0.2, z1: z1 - 0.18, lights: w > 1 ? 2 : 1, rows: 1 }, tier, dress.frame, x => rnd(`d${k}${sg}${x}`));
  } else if (boat.cover !== 'solar') for (let k = 0; k < m; k++) {
    if (rnd(`light${k}`) > 0.5) continue;
    const a = v.a0 + len * (k + 0.5) / m, sg = rnd(`ls${k}`) < 0.5 ? 1 : -1, z = (t: number) => v.ridge - rise * t + 0.05;
    s.quad(f.at(a - 0.4, c + sg * half * 0.35, z(0.35)), f.at(a + 0.4, c + sg * half * 0.35, z(0.35)), f.at(a + 0.4, c + sg * half * 0.7, z(0.7)), f.at(a - 0.4, c + sg * half * 0.7, z(0.7)), SKYLIGHT, f.dir(0, sg * rise, half));
  }
}

/** Panels, plants or roof lights on a flat roof, and flower boxes along its edge. */
function roofLife(s: TriSink, boat: VolumeBoat, v: Placed, w0: number, w1: number, rnd: Rnd, main: boolean) {
  const { f, tier } = boat, len = w1 - w0, z = v.ridge, c = (v.b0 + v.b1) / 2, half = (v.b1 - v.b0) / 2;
  if (len < 2) return;
  if (boat.cover === 'solar') { if (main) solarPanels(s, f, w0 + 1.2, w1 - 0.2, v.b0, v.b1, z, tier); return; }
  if (boat.cover === 'sedum') { sedum(s, f, w0 + 0.3, w1 - 0.3, v.b0 + 0.2, v.b1 - 0.2, z, tier, rnd); return; }
  const lights = rnd('lights') < 0.65 ? Math.min(3, Math.max(1, Math.floor(len / 5))) : 0, long = 0.35 + 0.5 * rnd('long');
  for (let k = 0; k < lights; k++) { const m = w0 + len * (k + 0.3 + 0.4 * rnd(`at${k}`)) / lights, b = c + half * (rnd(`side${k}`) - 0.5) * 0.7; box(s, f, m - long, m + long, b - 0.38, b + 0.38, z, z + 0.18, SKYLIGHT, TRIM); }
  if (main && rnd('boxes') < 0.05) {
    // A row of flower boxes along the water side: 85 of 1,927 photographed boats have plants on the roof.
    const n = Math.min(tier === 'near' ? 9 : 3, Math.floor(len / 1.5)), b = boat.waterSide * (half - 0.35) + c;
    for (let k = 0; k < n; k++) {
      const m = w0 + len * (k + 0.5) / n; box(s, f, m - 0.42, m + 0.42, b - 0.13, b + 0.13, z, z + 0.2, null, '#7a5a40');
      const top = z + 0.42 + 0.25 * rnd(`grow${k}`), bloom = k % 3 ? BUSH_PLAIN : of(['#e0475a', '#f08a3c', '#f4d54a', BUSH_PLAIN], rnd(`bloom${k}`));
      if (tier === 'near') for (const e of [-0.22, 0.22]) bush(s, f, m + e, b, z + 0.16, 0.16, top - z - 0.16, bloom);
      else box(s, f, m - 0.45, m + 0.45, b - 0.2, b + 0.2, z + 0.2, top, k % 3 ? BUSH_LEAF : bloom, BUSH_LEAF);
    }
  }
}

/** A railed terrace on the lower roof `v`, against the upper floor's end wall at `a`. */
function terrace(s: TriSink, boat: VolumeBoat, v: BoatVolume, a: number, e: 1 | -1, rnd: Rnd) {
  const { f } = boat, len = Math.min(v.a1 - v.a0 - 0.2, 4.5), far = a + e * len, z = v.ridge, b0 = v.b0 + 0.05, b1 = v.b1 - 0.05, deck = z + 0.05;
  s.quad(f.at(a, b0, deck), f.at(far, b0, deck), f.at(far, b1, deck), f.at(a, b1, deck), '#a58358', [0, 0, 1]);
  if (boat.tier === 'near') { railing(s, f, far, b0, far, b1, deck, boat.dress.frame); for (const b of [b0, b1]) railing(s, f, a, b, far, b, deck, boat.dress.frame); }
  boat.plant(far - e * 0.5, b0 + 0.5, deck, 'terrace1');
  if (rnd('table') < 0.6 && b1 - b0 > 2) { const m = a + e * len * 0.5, b = (b0 + b1) / 2; box(s, f, m - 0.45, m + 0.45, b - 0.35, b + 0.35, deck + 0.66, deck + 0.72, '#8a6a43', '#8a6a43'); if (boat.tier === 'near') { box(s, f, m - 0.05, m + 0.05, b - 0.05, b + 0.05, deck, deck + 0.66, null, '#5a5148'); for (const q of [-1, 1]) { box(s, f, m + q * 0.8 - 0.2, m + q * 0.8 + 0.2, b - 0.2, b + 0.2, deck + 0.4, deck + 0.46, '#c9b48a', '#c9b48a'); box(s, f, m + q * 0.98 - 0.03, m + q * 0.98 + 0.03, b - 0.2, b + 0.2, deck, deck + 0.9, '#c9b48a', '#c9b48a'); } } }
}

/** A barge's hold under its low roof: coamings with portholes or small windows, hatches or skylights on the crown. */
function hold(s: TriSink, boat: VolumeBoat, v: Placed, rnd: Rnd, main: boolean) {
  const { f, tier, hullTop, dress, finish } = boat, near = tier === 'near', c = (v.b0 + v.b1) / 2, half = (v.b1 - v.b0) / 2, rise = Math.min(0.5, Math.max(0.16, v.ridge - v.eaves)), zE = Math.max(hullTop + 0.3, v.ridge - rise), len = v.a1 - v.a0, hatched = boat.cover !== 'solar' && rnd('hatched') < 0.35;
  const plan = v.plan.map(([a, b]) => [a, b - c] as Pt2), g: BoatXY = { at: (a, b, z) => f.at(a, b + c, z), dir: f.dir }, top = boat.cover === 'solar' ? '#55595d' : hatched ? of(['#5a4a3c', '#6d6a63', '#4c5a50'], rnd('hatch')) : boat.roofHex ?? '#8a8e91';
  prism(s, g, plan, hullTop, zE, null, dress.wall);
  const roofAt = camberedRoof(s, g, plan, half, zE, rise, top, near ? 4 : 2);
  let w0 = v.a0 + 0.3, w1 = v.a1 - 0.3; const ok = (a: number) => { const w = widthOf(v.plan, a); return !!w && w[1] - w[0] > 2 * half * 0.95; };
  while (w0 < w1 && !ok(w0)) w0 += 0.25; while (w1 > w0 && !ok(w1)) w1 -= 0.25;
  const h = zE - hullTop, round = rnd('round') < 0.5, pitch = round ? 1.7 + 0.8 * rnd('pitch') : 2.2 + 1.2 * rnd('pitch'), n = Math.min(16, Math.floor((w1 - w0) / pitch));
  if (h > 0.45) for (const sg of [1, -1] as const) for (let k = 0; k < n; k++) {
    if (rnd(`skip${sg}${k}`) < 0.15 || (seen(boat, sg, v.a0, v.a1, 0, 1) && !beyond(boat, w0, { t: (w1 - w0) * (k + 0.5) / n, w: 0.85, z0: 0, z1: 0, lights: 1, rows: 1 }))) continue;
    const wall = sideWall(f, w0, w1, sg > 0 ? v.b1 : v.b0, sg), t = (w1 - w0) * (k + 0.5) / n, z = hullTop + h * 0.56, r = Math.min(0.2, h * 0.3);
    if (!round) { drawGlazing(s, wall, { t, w: 0.85, z0: z - Math.min(0.24, h * 0.3), z1: z + Math.min(0.24, h * 0.3), lights: 1, rows: 1 }, tier, dress.frame, x => rnd(`p${k}${sg}${x}`)); continue; }
    porthole(s, wall, t, z, r, near);
  }
  if (h > 0.45 && w1 - w0 > 0.6) for (const sg of [1, -1] as const) {
    const read = seen(boat, sg, v.a0, v.a1, 0, 1), wall = sideWall(f, w0, w1, sg > 0 ? v.b1 : v.b0, sg);
    if (read) readGlazing(openingsOn(read, w0, w1), hullTop, zE + 0.08, finish.windows).forEach((o, k) => drawGlazing(s, wall, o, tier, dress.frame, x => rnd(`p${k}${sg}${x}`)));
  }
  if (boat.cover === 'solar') solarPanels(s, g, w0 + 1.2, w1, -half * 0.75, half * 0.75, roofAt(0) - 0.05, tier);
  else if (boat.cover === 'sedum') sedum(s, g, w0, w1, -half * 0.5, half * 0.5, roofAt(0) - 0.04, tier, rnd);
  else if (hatched && near) for (let a = v.a0 + 0.5; a < v.a1 - 0.2; a += Math.max(0.9, len / 20)) {
    // The battens between the hatch boards, bent over the crown with them.
    const w = widthOf(plan, a);
    if (!w) continue;
    const at = Array.from({ length: 5 }, (_, k) => w[0] + (w[1] - w[0]) * k / 4);
    for (let k = 0; k < 4; k++) { const [p, q] = [at[k], at[k + 1]]; strut(s, g.at(a, p, roofAt(p) + 0.01), g.at(a, q, roofAt(q) + 0.01), 0.07, '#3d352c'); }
  }
  const m = Math.floor(len / 5);
  for (let k = 0; k < m; k++) {
    const a = v.a0 + len * (k + 0.5) / m, w = widthOf(plan, a), z = roofAt(0), r = rnd(`top${k}`);
    if (!w || w[1] - w[0] < 1.8 || boat.cover === 'solar') continue;
    if (r < 0.45) box(s, g, a - 0.5, a + 0.5, -0.42, 0.42, z - 0.05, z + 0.2, SKYLIGHT, dress.wall);
    else if (r < 0.75 && main) boat.plant(a, c + half * 0.45 * (k % 2 ? 1 : -1), roofAt(half * 0.45) - 0.05, `hold${k}`);
  }
}

/** A round light: six sides and a brass rim near, a square far off. */
export function porthole(s: TriSink, w: Wall, t: number, z: number, r: number, near: boolean) {
  if (!near) { s.quad(w.p(t - r, 0.03, z - r), w.p(t + r, 0.03, z - r), w.p(t + r, 0.03, z + r), w.p(t - r, 0.03, z + r), PART_COLOURS.glass, w.n); return; }
  const ring = (q: number, o: number) => Array.from({ length: 8 }, (_, k) => w.p(t + Math.cos((k + 0.5) * Math.PI / 4) * q, o, z + Math.sin((k + 0.5) * Math.PI / 4) * q)), glass = ring(r, 0.04), rim = ring(r * 1.32, 0.06), inner = ring(r, 0.06);
  for (let k = 1; k < 7; k++) s.tri(glass[0], glass[k], glass[k + 1], PART_COLOURS.glass, w.n);
  for (let k = 0; k < 8; k++) s.quad(inner[k], rim[k], rim[(k + 1) % 8], inner[(k + 1) % 8], PART_COLOURS.brass, w.n);
}

/** The wheelhouse, standing through the roof of the cabin or hold it serves: a painted or varnished foot, glass all round between posts, and a roof that stands out over it. */
function wheelhouse(s: TriSink, boat: VolumeBoat, v: Placed, rnd: Rnd) {
  const { f, tier, hullTop, dress } = boat, near = tier === 'near', top = v.ridge, teak = rnd('teak') < 0.55, post = teak ? of(TEAK, rnd('wood')) : dress.frame, foot = teak && rnd('foot') < 0.6 ? post : rnd('white') < 0.5 ? '#e9e6dc' : dress.wall;
  const sill = Math.max(hullTop + 0.6, top - 1.05), head = top - 0.22, out = 0.12 + 0.2 * rnd('brim');
  prism(s, f, v.plan, hullTop, head + 0.06, null, foot);
  if (head - sill > 0.35) for (const w of [sideWall(f, v.a0, v.a1, v.b1, 1), sideWall(f, v.a0, v.a1, v.b0, -1), endWall(f, v.a0, v.b0, v.b1, -1), endWall(f, v.a1, v.b0, v.b1, 1)]) {
    const n = Math.max(2, Math.min(near ? 6 : 3, Math.round(w.len / 0.85))), step = (w.len - 0.16) / n;
    s.quad(w.p(0.04, 0.02, sill - 0.07), w.p(w.len - 0.04, 0.02, sill - 0.07), w.p(w.len - 0.04, 0.02, head + 0.05), w.p(0.04, 0.02, head + 0.05), post, w.n);
    for (let k = 0; k < n; k++) { const a = 0.08 + step * k + 0.05, b = 0.08 + step * (k + 1) - 0.05; s.quad(w.p(a, 0.04, sill), w.p(b, 0.04, sill), w.p(b, 0.04, head), w.p(a, 0.04, head), paneTone(0.15 + 0.85 * rnd(`w${k}${w.len.toFixed(1)}`)), w.n); }
  }
  // The door, on the quay side.
  if (v.a1 - v.a0 > 1.8 && top - hullTop > 1.9) { const w = sideWall(f, v.a0, v.a1, boat.waterSide > 0 ? v.b0 : v.b1, boat.waterSide > 0 ? -1 : 1); s.quad(w.p(0.2, 0.05, hullTop + 0.1), w.p(0.85, 0.05, hullTop + 0.1), w.p(0.85, 0.05, sill), w.p(0.2, 0.05, sill), of(TEAK, rnd('door')), w.n); }
  const c = (v.b0 + v.b1) / 2, half = (v.b1 - v.b0) / 2, plan: Pt2[] = [[v.a0 - out, v.b0 - out], [v.a1 + out, v.b0 - out], [v.a1 + out, v.b1 + out], [v.a0 - out, v.b1 + out]];
  prism(s, f, plan, head + 0.04, head + 0.12, null, post);
  camberedRoof(s, { at: (a, b, z) => f.at(a, b + c, z), dir: f.dir }, plan.map(([a, b]) => [a, b - c] as Pt2), half + out, head + 0.12, 0.14, boat.roofHex && luma(boat.roofHex) > 0.6 ? boat.roofHex : '#d9d6cb', near ? 4 : 2);
  lidOf(s, f, plan, () => head + 0.04, UNDER, -1);
  if (near) strut(s, f.at((v.a0 + v.a1) / 2, c, top), f.at((v.a0 + v.a1) / 2, c, top + 1.1), 0.05, PART_COLOURS.rail);
}
