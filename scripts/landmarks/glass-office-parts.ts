/**
 * Parts shared by the glass offices of 2008-2022 round the Minervahaven: long strips of glass cut into panes, broken where a loggia or a
 * solid piece stands, outlines with rounded corners, and floors of glass between slabs that run right round. Points are local metres as in
 * newbuild-kit.ts. No Node imports.
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, type Col, type FR, type P2} from './modern-front-kit';
import {box, buildMass, type Design, type Glaze, type Item, type MassWall} from './newbuild-kit';

export type Gap = [number, number];
/** A strip of glass from t0 to t1 and y0 to y1 with a mullion about every `pane` metres, left out over the gaps, in openings of at most `max` m2 (16). */
export function strip(t0: number, t1: number, y0: number, y1: number, pane: number, o: {gaps?: Gap[]; joint?: number; max?: number} & Glaze = {}): Item[] {
  const {gaps = [], joint = 0.12, max = 16, ...g} = o, runs: Gap[] = [], h = y1 - y0;
  let s = t0;
  for (const [a, z] of [...gaps].sort((p, q) => p[0] - q[0])) { if (a - s > 0.5) runs.push([s, Math.min(a, t1)]); s = Math.max(s, z); }
  if (t1 - s > 0.5) runs.push([s, t1]);
  return runs.flatMap(([a, z]) => {
    const n = Math.max(1, Math.ceil((z - a) / Math.min(8, max / h))), w = (z - a) / n;
    return Array.from({length: n}, (_, k): Item => ({t: a + w * (k + 0.5), w: w - joint, y: [y0, y1], cols: Math.max(1, Math.round(w / pane)), ...g}));
  });
}
/** The same strip on several storeys. */
export const strips = (t0: number, t1: number, ys: Gap[], pane: number, o: Parameters<typeof strip>[5] = {}): Item[] => ys.flatMap(([a, z]) => strip(t0, t1, a, z, pane, o));
/** A plain modern wall with openings. */
export const sheet = (wall: Col, items: Item[], more: Partial<Design> = {}): Design => ({wall, floors: [0], cols: [], frame: 'dark', edge: 0.07, depth: 0.14, items, ...more});
export const dist = (a: P2, c: P2): number => Math.hypot(c[0] - a[0], c[1] - a[1]);
/** Wall lengths of an outline. */
export const lengths = (r: P2[]): number[] => r.map((p, i) => dist(p, r[(i + 1) % r.length]));
/** The outline with some corners rounded: `radius[i]` for corner i (0 keeps it sharp), `n` chords an arc. */
export function rounded(ring: P2[], radius: number[], n = 4): P2[] {
  return ring.flatMap((p, i): P2[] => {
    const r = radius[i] ?? 0; if (!r) return [p];
    const a = ring[(i + ring.length - 1) % ring.length], c = ring[(i + 1) % ring.length], u = dist(p, a), v = dist(p, c);
    const A: P2 = [p[0] + (a[0] - p[0]) * r / u, p[1] + (a[1] - p[1]) * r / u], C: P2 = [p[0] + (c[0] - p[0]) * r / v, p[1] + (c[1] - p[1]) * r / v];
    return Array.from({length: n + 1}, (_, k): P2 => { const s = k / n, q = 1 - s; return [q * q * A[0] + 2 * q * s * p[0] + s * s * C[0], q * q * A[1] + 2 * q * s * p[1] + s * s * C[1]]; });
  });
}
/** One floor of glass on any outline: every wall a strip of panes, or the wall given for it. */
export function glassFloor(b: BuildingTools, at: (p: P2) => P2, ring: P2[], y0: number, y1: number, pane: number, c: Col, own: Record<number, MassWall> = {}, o: {sill?: number; head?: number; roof?: Col; soffit?: Col; g?: Glaze & {max?: number}} = {}) {
  const L = lengths(ring);
  buildMass(b, at, {ring, y0, top: y1, c, roof: o.roof, soffit: o.soffit, walls: ring.map((_, i): MassWall => own[i] ?? (L[i] < 0.7 ? 'plain' : sheet(c, strip(0.08, L[i] - 0.08, y0 + (o.sill ?? 0.12), y1 - (o.head ?? 0.12), pane, o.g))))});
}
/** Free-standing square posts on a wall frame: places along it, middle of the post out from the wall, width, foot and head. */
export function posts(b: BuildingTools, F: FR, ts: number[], out: number, w: number, y0: number, y1: number, c: Col) {
  for (const t of ts) box(b, F, t - w / 2, t + w / 2, y0, y1, out - w / 2, out + w / 2, c);
}
/** `n` places from a to z, ends included. */
export const spread = (a: number, z: number, n: number): number[] => Array.from({length: n}, (_, k) => a + (z - a) * k / Math.max(1, n - 1));
/** A strip of glass with a narrow opening window in a light frame every `step` metres. */
export function ventStrip(t0: number, t1: number, y0: number, y1: number, pane: number, step: number, vent: Col, o: Parameters<typeof strip>[5] = {}): Item[] {
  const n = Math.max(1, Math.round((t1 - t0) / step)), s = (t1 - t0) / n, at = Array.from({length: n}, (_, k) => t0 + s * (k + 0.5));
  return [...strip(t0, t1, y0, y1, pane, {...o, gaps: [...(o.gaps ?? []), ...at.map((t): Gap => [t - 0.5, t + 0.5])]}), ...at.map((t): Item => ({t: t, w: 0.86, y: [y0, y1], cols: 1, frame: vent, edge: 0.12}))];
}
/** A flat panel with any outline on a wall frame, given as [along, up] points in order, from `out` back over `deep`, closed at its edges. */
export function panel(b: BuildingTools, F: FR, pts: [number, number][], out: number, deep: number, c: Col) {
  const q: {pts: [number, number, number][]}[] = [{pts: pts.map(([t, y]) => [t, y, out])}, {pts: [...pts].reverse().map(([t, y]) => [t, y, out - deep])}];
  pts.forEach(([t, y], i) => { const [s, z] = pts[(i + 1) % pts.length]; q.push({pts: [[t, y, out], [t, y, out - deep], [s, z, out - deep], [s, z, out]]}); });
  addPolys(b, F.f, q, c);
}
