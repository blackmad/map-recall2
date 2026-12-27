import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR, OpenOpts} from './modern-front-kit';
import {longBand, retailBay, type Win} from './hand-block-kit';
import {cells} from './canal-monument-row-kit';
import {ribbon} from './quay-row-kit';

/**
 * Old houses at a street corner and in the row beside it (2026-12-27): stacked eaves that close round a corner, gables drawn from half an
 * outline, wooden shop floors with live bays, and window rows with their painted cases.
 */
type V2 = [number, number];

/** Eaves in steps [foot, top, how far out], run past each end by `turn` times the step's reach: the tangent of half the corner's angle there. */
export function steppedEaves(b: BuildingTools, F: FR, steps: [number, number, number][], cols: Col | Col[], turn: V2 = [0, 0], t0 = 0, t1 = F.len) {
  steps.forEach(([y0, y1, d], k) => longBand(b, F, t0 - turn[0] * d, t1 + turn[1] * d, y0, y1, d, Array.isArray(cols) ? cols[k] : cols));
}
/** A gable from its right half, [distance from the axis, height over the foot] going up; `rim` lays a moulding along the outline from point `from` on. */
export function halfGable(b: BuildingTools, F: FR, axis: number, foot: number, half: V2[], wall: Col, rim?: {c: Col; w: number; from?: number}, depth = 0.4) {
  const left = half.map(([x, y]): V2 => [-x, y]).reverse().filter(([x]) => x < -1e-6);
  poly(b, F.f, axis, foot, [...half, ...left], depth, wall, 0.05 - depth);
  if (!rim) return;
  // the moulding stands 3 cm outside the brick, so their edges never lie in one plane
  const run = half.slice(rim.from ?? 0).map(([x, y]): V2 => [x + 0.03, y + 0.03]);
  ribbon(b, F, run.map(([x, y]): V2 => [axis + x, foot + y]), rim.w, depth + 0.08, rim.c, 0.03 - depth);
  ribbon(b, F, run.map(([x, y]): V2 => [axis - x, foot + y]).reverse(), rim.w, depth + 0.08, rim.c, 0.03 - depth);
}
/** The right half of a neck gable: shoulders `h0` high that swing up into a neck `neck` half wide, straight to `top`, closed by a round head `rise` high. */
export function neckHalf(half: number, h0: number, neck: number, bend: number, top: number, rise: number): V2[] {
  const swing = Array.from({length: 6}, (_, k): V2 => { const a = (k / 5) * Math.PI / 2; return [half - (half - neck) * Math.sin(a), h0 + (bend - h0) * (1 - Math.cos(a))]; });
  const head = Array.from({length: 6}, (_, k): V2 => { const a = (k / 5) * Math.PI / 2; return [neck * Math.cos(a), top + rise * Math.sin(a)]; });
  return [[half, 0], ...swing, ...head];
}
/** The right half of a stepped gable: `n` steps from `half` in to `tip`, from height 0 up to `top`. */
export const stepHalf = (half: number, tip: number, top: number, n: number): V2[] => Array.from({length: n}, (_, k): V2[] => { const x = half + (tip - half) * k / (n - 1); return [[x, top * k / n], [x, top * (k + 1) / n]]; }).flat();
/** A row of equal windows, with a painted case round each (`case`), or only its sill. */
export type Row = {s: number[]; w: number; y: V2; o: OpenOpts; head?: number; trim?: 'case' | 'sill'};
export const openRows = (rows: Row[]): Win[] => rows.flatMap(r => cells(r.s, r.w, [r.y], {...r.o}, r.head));
export function trimRows(b: BuildingTools, F: FR, rows: Row[], col: Col, w = 0.13) {
  for (const r of rows) for (const s of r.trim ? r.s : []) {
    slab(b, F.f, s, r.y[0] - 0.13, r.w + 2 * w + 0.08, 0.13, 0.11, col, 0);
    if (r.trim !== 'case') continue;
    for (const g of [-1, 1]) slab(b, F.f, s + g * (r.w + w) / 2, r.y[0], w, r.y[1] - r.y[0], 0.05, col, 0);
    if (!r.head) slab(b, F.f, s, r.y[1], r.w + 2 * w, w, 0.05, col, 0);
  }
}
/** A wooden shop floor: a foot, posts between the live bays, and over them a fascia with its cornice. Returns the bays; draw the wood with `shopWood`. */
export type ShopFloor = {bays: V2[]; y?: V2; top: number; c: Col; foot?: Col; proj?: number; t?: V2; /** how deep the bays reach, where another wall stands close behind */ deep?: number};
export const shopBays = (S: ShopFloor): Win[] => S.bays.map(([a, z]) => retailBay((a + z) / 2, z - a, S.y ?? [0.12, 3.3], S.deep ? {depth: S.deep} : {}));
export function shopWood(b: BuildingTools, F: FR, S: ShopFloor, solid: V2[] = []) {
  const [t0, t1] = S.t ?? [0, F.len], y1 = (S.y ?? [0.12, 3.3])[1], proj = S.proj ?? 0.12, gaps = [...S.bays, ...solid].sort((p, q) => p[0] - q[0]);
  let at = t0;
  for (const [a, z] of [...gaps, [t1, t1] as V2]) { if (a - at > 0.06) { slab(b, F.f, (a + at) / 2, 0.3, a - at, y1 - 0.3, proj * 0.6, S.c, 0); slab(b, F.f, (a + at) / 2, 0, a - at, 0.3, proj * 0.8, S.foot ?? S.c, 0); } at = Math.max(at, z); }
  longBand(b, F, t0, t1, y1 + 0.02, S.top - 0.2, proj * 0.7, S.c); longBand(b, F, t0, t1, S.top - 0.2, S.top, proj + 0.16, S.c);
}
/** A loading beam under its small roof, standing out over the street. */
export function hoist(b: BuildingTools, F: FR, s: number, y: number, col: Col, out = 1.1) { slab(b, F.f, s, y, 0.18, 0.24, out + 0.4, col, -0.4); }
