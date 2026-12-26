/**
 * A houseboat's own windows, where the photo from the water shows them (thread houseboats, 2026-12-25).
 *
 * scripts/houseboat-kinds/windows/read.py has a model read every opening's place across the photo; `placeOpenings` turns
 * that into metres along the wall it is in, and houseboatVolumes.ts draws them there. Read: where a window is, how wide,
 * whether it is a door or round, and which floor it belongs to. Not read: its height and its sill, which stay the boat's
 * style. The side the photo does not show keeps the generated windows.
 */
import type { BoatVolume } from './houseboatShape.js';

export type ReadKind = 'window' | 'door' | 'porthole';
/** As read: `left` and `right` in hundredths of the photo's width. */
export interface ReadOpening { left: number; right: number; kind: ReadKind; row: 'lower' | 'upper' }
/** The long wall at b1 (1) or at b0 (-1). */
export type BoatSide = 1 | -1;
export interface BoatOpening { a0: number; a1: number; kind: ReadKind; upper: boolean }
/** `from` to `to`: the stretch of the wall the photo reaches; past it nothing is known. */
export interface BoatWindows { side: BoatSide; from: number; to: number; openings: BoatOpening[] }
/** As stored: [heading of +a, side, from, to, a0, a1, kind, …] in degrees and decimetres; `kind` has 3 added for an upper floor. */
export type PackedWindows = readonly number[];

const KINDS: readonly ReadKind[] = ['window', 'door', 'porthole'];
const dm = (v: number) => Math.round(v * 10);
export const packWindows = (heading: number, w: BoatWindows): number[] => [Math.round(heading), w.side, dm(w.from), dm(w.to), ...w.openings.flatMap(o => [dm(o.a0), dm(o.a1), KINDS.indexOf(o.kind) + (o.upper ? 3 : 0)])];
/** The windows in a frame whose +a points along (ux, uy), east and north. */
export function windowsIn(p: PackedWindows | undefined, ux: number, uy: number): BoatWindows | null {
  if (!p || p.length < 4 || (p.length - 4) % 3) return null;
  const t = p[0] * Math.PI / 180, turned = Math.sin(t) * ux + Math.cos(t) * uy < 0, openings: BoatOpening[] = [];
  for (let i = 4; i < p.length; i += 3) {
    const a0 = p[i] / 10, a1 = p[i + 1] / 10;
    openings.push({ a0: turned ? -a1 : a0, a1: turned ? -a0 : a1, kind: KINDS[p[i + 2] % 3], upper: p[i + 2] >= 3 });
  }
  return { side: (turned ? -p[1] : p[1]) as BoatSide, from: turned ? -p[3] / 10 : p[2] / 10, to: turned ? -p[2] / 10 : p[3] / 10, openings: openings.sort((x, y) => x.a0 - y.a0) };
}

export interface BoatView {
  /** The camera along and across the boat, m from its middle. */
  a: number; b: number;
  /** Which way it looks in that frame, as a unit vector. */
  da: number; db: number;
  /** Width of the photo, degrees. */
  fov: number;
}
/** Wider than this is a glass front or a misreading; it is drawn, but not wider. */
const WIDEST_M = 6, NARROWEST_M = 0.25;
/** The outline and the photo's place are each some decimetres off: the row may slide this far to fit its wall. */
const SLIDE_M = 1.2;

/**
 * The openings on the long wall the photo shows. `cabins` are the volumes as they are drawn. An opening in the boat's end, or
 * beside every cabin, has no place here and comes back in `left`.
 */
export function placeOpenings(view: BoatView, cabins: readonly Pick<BoatVolume, 'a0' | 'a1' | 'b0' | 'b1'>[], read: readonly ReadOpening[]): { windows: BoatWindows; left: number } | null {
  if (!cabins.length) return null;
  const side: BoatSide = view.b > 0 ? 1 : -1, half = Math.tan(view.fov * Math.PI / 360);
  // The photo's right is a quarter turn clockwise from where it looks; the boat's frame has b to the left of a.
  const ray = (x: number): [number, number] => { const t = (x / 50 - 1) * half; return [view.da + t * view.db, view.db - t * view.da]; };
  const wallOf = (v: (typeof cabins)[number]) => side > 0 ? v.b1 : v.b0;
  const onWall = (x: number, b: number) => { const [ra, rb] = ray(x), k = (b - view.b) / rb; return k > 0 ? view.a + ra * k : null; };
  const near = (a: number, v: (typeof cabins)[number]) => Math.max(v.a0 - a, a - v.a1, 0);
  const found: BoatOpening[] = [];
  let left = 0;
  for (const o of read) {
    let best: { a0: number; a1: number; off: number } | null = null;
    for (const v of cabins) {
      // From in front of an end wall the long side is not in sight.
      if ((wallOf(v) - view.b) * side >= 0) continue;
      const p = onWall(o.left, wallOf(v)), q = onWall(o.right, wallOf(v));
      if (p === null || q === null) continue;
      const a0 = Math.min(p, q), a1 = Math.max(p, q), off = near((a0 + a1) / 2, v);
      if (!best || off < best.off) best = { a0, a1, off };
    }
    if (!best || best.off > SLIDE_M || best.a1 - best.a0 > 2 * WIDEST_M) { left++; continue; }
    const c = (best.a0 + best.a1) / 2, w = Math.min(WIDEST_M, Math.max(NARROWEST_M, best.a1 - best.a0));
    found.push({ a0: c - w / 2, a1: c + w / 2, kind: o.kind, upper: o.row === 'upper' });
  }
  // A row longer than the cabins it is on: outline and photo differ in length, and the row is pressed onto them.
  const lo = Math.min(...cabins.map(v => v.a0)) + 0.15, hi = Math.max(...cabins.map(v => v.a1)) - 0.15, r0 = Math.min(...found.map(o => o.a0)), r1 = Math.max(...found.map(o => o.a1));
  if (found.length > 1 && r1 - r0 > hi - lo) { const k = (hi - lo) / (r1 - r0); for (const o of found) { o.a0 = lo + (o.a0 - r0) * k; o.a1 = lo + (o.a1 - r0) * k; } }
  // Slide the row as a whole, as little as gets the most of it on its walls.
  const over = (d: number) => found.reduce((s, o) => s + Math.min(...cabins.map(v => Math.max(0, v.a0 + 0.15 - o.a0 - d) + Math.max(0, o.a1 + d - v.a1 + 0.15))), 0);
  let slide = 0, least = over(0);
  for (let d = 0.1; d <= SLIDE_M + 1e-9; d += 0.1) for (const e of [d, -d]) { const m = over(e); if (m < least - 0.05) { least = m; slide = e; } }
  const slid = found.map(o => ({ ...o, a0: o.a0 + slide, a1: o.a1 + slide })).sort((x, y) => x.a0 - y.a0);
  const openings = slid.filter(o => cabins.some(v => o.a0 + o.a1 > 2 * v.a0 && o.a0 + o.a1 < 2 * v.a1));
  left += slid.length - openings.length;
  // Where the photo's own edges fall on the wall.
  const wall = side > 0 ? Math.max(...cabins.map(v => v.b1)) : Math.min(...cabins.map(v => v.b0)), ends = [0, 100].map(x => onWall(x, wall)), along = ray(100)[0] - ray(0)[0] > 0 ? 1 : -1;
  const at = (k: 0 | 1) => ends[k] ?? (k ? 1 : -1) * along * 999, from = Math.max(lo - 1, Math.min(at(0), at(1))), to = Math.min(hi + 1, Math.max(at(0), at(1)));
  return { windows: { side, from: Math.min(from, ...openings.map(o => o.a0)), to: Math.max(to, ...openings.map(o => o.a1)), openings }, left };
}

/** The read openings of one floor on the wall from `w0` to `w1`, cut to it and kept apart, as places along it. */
export function openingsOn(openings: readonly BoatOpening[], w0: number, w1: number): { t: number; w: number; kind: ReadKind }[] {
  const out: { a0: number; a1: number; kind: ReadKind }[] = [];
  for (const o of openings) {
    const c = (o.a0 + o.a1) / 2, last = out[out.length - 1];
    if (c < w0 || c > w1) continue;
    const a0 = Math.max(o.a0, w0 + 0.1, last ? last.a1 + 0.28 : -Infinity), a1 = Math.min(o.a1, w1 - 0.1);
    if (a1 - a0 >= NARROWEST_M) out.push({ a0, a1, kind: o.kind });
  }
  return out.map(o => ({ t: (o.a0 + o.a1) / 2 - w0, w: o.a1 - o.a0, kind: o.kind }));
}

let cached: boolean | undefined;
/** Default on; `?boatWindows=0` (HOUSEBOAT_WINDOWS=0, or the global `__canalRecallBoatWindows` false) generates every window again. */
export function houseboatWindowsOn(): boolean {
  const g = globalThis as { __canalRecallBoatWindows?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallBoatWindows === 'boolean') return g.__canalRecallBoatWindows;
  return (cached ??= !/[?&]boatWindows=0\b/.test(g.location?.search ?? '') && g.process?.env?.HOUSEBOAT_WINDOWS !== '0');
}
