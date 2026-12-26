import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type P2, type Win} from './hand-block-kit';
import {front, line, windowKinds} from './canal-monument-row-kit';
import {at, ironRail, quayRow, type RowSource} from './quay-row-kit';
import {chimney, hipBoxes, joinShells, raiseBoxes, sides, type HipBox} from './hip-block-kit';
import {founded} from './plain-front-kit';
import source from './joh-m-coenenstraat-32-64-footprints.json';

/**
 * Joh. M. Coenenstraat 32-64 (P.B.M. Hendrix, 1926), the brown brick flats on the bend: broad white windows in pairs, iron French balconies,
 * a cream eaves that reaches far out on beams, and white dormers in a slate mansard. Fronts are measured on straightened municipal
 * panoramas of 2017 to 2023; roofs come from the national height scan. The garden side is mostly behind trees.
 */
const C = {brick: 'brick', band: 'greyBrick', white: 'white', cream: 'stone', foot: 'sandstone', slate: 'slate', frame: 'frame', dark: 'dark', iron: 'bronze', box: 'ochre', lit: 'blue'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark);
type V2 = [number, number];
const EAVES = 15.6, KNEE = 17.8, TOP = 20.6;
const FLOORS: V2[] = [[2.3, 5.15], [6.65, 9.5], [10.95, 13.8]];

/** Two white casements side by side with a broad post between, `gap` m of wall or post apart. */
const pairOf = (s: number, y: V2, w = 0.94, gap = 0.12): Win[] => [-1, 1].map(g => at(s + g * (w + gap) / 2, w, y, {...SASH(2, 4), sill: false}));
function trim(t: BuildingTools, F: FR, s: number, y: V2, post = true, w = 2.0) {
  if (post) slab(t, F.f, s, y[0], 0.13, y[1] - y[0], 0.05, C.white, 0); slab(t, F.f, s, y[1], w + 0.16, 0.12, 0.1, C.white, 0); slab(t, F.f, s, y[0] - 0.15, w + 0.24, 0.15, 0.14, C.foot, 0);
  for (const g of [-1, 1]) slab(t, F.f, s + g * (w / 2 + 0.36), y[1] - 0.08, 0.2, 0.12, 0.04, C.iron, 0);
}
/** The French balcony: the window runs down to the floor behind a low iron rail. */
const low = (y: V2): V2 => [y[0] - 0.75, y[1]];
/** The far-reaching eaves: a cream board, beams and a white gutter edge. */
function reach(t: BuildingTools, F: FR, o: [boolean, boolean] = [true, true]) {
  const R = 1.2, t0 = o[0] ? -R : 0, t1 = F.len + (o[1] ? R : 0), n = Math.round(F.len / 0.72);
  longBand(t, F, 0, F.len, 13.98, 14.16, 0.05, C.band); for (let k = 0; k < Math.round(F.len / 0.4); k++) slab(t, F.f, 0.2 + k * 0.4, 13.86, 0.18, 0.12, 0.05, C.band, 0);
  longBand(t, F, 0, F.len, 14.55, 15.3, 0.09, C.cream); longBand(t, F, t0, t1, 15.28, 15.42, R, C.cream); longBand(t, F, t0, t1, 15.42, 15.78, R + 0.08, C.white);
  for (let k = 0; k <= n; k++) slab(t, F.f, 0.1 + k * (F.len - 0.2) / n, 15.02, 0.13, 0.27, R - 0.12, C.cream, 0);
}
/** A flat white dormer on the steep part of the mansard, its lights between white posts. */
function roofLight(t: BuildingTools, F: FR, s: number, w: number) {
  const n = Math.max(2, Math.round(w / 0.85)), p = (w - 0.2) / n; slab(t, F.f, s, 15.8, w, 1.75, 1.3, C.box, -1.55); slab(t, F.f, s, 17.55, w + 0.24, 0.16, 1.5, C.box, -1.6);
  for (let k = 0; k < n; k++) { const x = s + (k - (n - 1) / 2) * p; slab(t, F.f, x, 15.98, p - 0.14, 1.45, 0.03, C.lit, -0.25); slab(t, F.f, x, 16.9, p - 0.14, 0.05, 0.03, C.box, -0.22); }
}
const foot = (t: BuildingTools, F: FR) => longBand(t, F, 0, F.len, 0, 0.75, 0.05, C.foot);

export function buildJohMCoenenstraat3264(tools: BuildingTools) {
  // the ground falls away round the building: walls run on under the street line
  const b = founded(tools, 1.1);
  const raw = source as unknown as RowSource & {corners: Record<'a' | 'c', P2>}, {P} = quayRow({...raw, nativeRings: []}, raw.corners.a, raw.corners.c);
  const mansard = (a: V2, r: V2, b2: V2, l: V2, top = TOP): HipBox['levels'] => [{y: EAVES, in: [0, 0, 0, 0]}, {y: KNEE, in: [a[0], r[0], b2[0], l[0]]}, {y: top, in: [a[1], r[1], b2[1], l[1]]}], M: V2 = [0.8, 3.6], O: V2 = [0.01, 0.01];
  const street: HipBox = {s: [0, 25], d: [0, -9.5], levels: mansard(M, O, M, O, TOP - 0.06)}, head: HipBox = {s: [21.48, 32.93], d: [3.17, -9.81], levels: mansard(M, M, [0.8, 2], M)}, bay: HipBox = {s: [6.35, 16.28], d: [-9.52, -14.1], levels: [{y: 17.3, in: [0, 0, 0, 0]}]};
  // the wing round the bend has its own line, 10.2 m along the side street
  const w0 = P(31.62, -12.8), w1 = P(38.04, -20.72), G = line(w0, w1), Q = (s: number, d: number): P2 => [w0[0] + G.U[0] * s + G.N[0] * d, w0[1] + G.U[1] * s + G.N[1] * d];
  const wing: HipBox = {s: [-5.6, 10.25], d: [0, -9.04], levels: mansard(M, [0.8, 3], M, [0.8, 3], TOP - 0.12)}, end: HipBox = {s: [10.27, 12.5], d: [-2.56, -6.9], levels: mansard([0.6, 1.5], [0.6, 1.4], [0.6, 1.5], O, 18.9)}, shed: HipBox = {s: [10.27, 15.1], d: [0.72, -2.54], levels: [{y: 3, in: [0, 0, 0, 0]}]};
  const S = sides(P, street)[0], [H, R] = sides(P, head), N = sides(P, head)[3], W = sides(Q, wing)[0], E = sides(Q, end)[1];
  const colsS = [2.3, 5.8, 9.35, 12.5, 16.1, 19.5], french = (s: number, f: number) => s > 3 && s < 18 && f > 0;
  const colsH = [2.7, 5.9, 9.1], FH: V2[] = [[1.9, 4.05], [6.3, 9.15], [10.6, 13.5]], colsR = [2.5, 6.6, 10.5];
  raiseBoxes(b, raw, joinShells(hipBoxes(P, [street, head, bay]), hipBoxes(Q, [wing, end, shed])), [
    front('jch', H, [[99, C.brick]], colsH.flatMap(s => FH.flatMap(y => pairOf(s, y))), (t, F) => {
      foot(t, F); reach(t, F); longBand(t, F, 0, F.len, 1.45, 1.62, 0.04, C.foot); for (const s of colsH) { FH.forEach(y => trim(t, F, s, y)); slab(t, F.f, s, 9.5, 1.9, 0.85, 0.03, C.band, 0); }
      slab(t, F.f, 5.9, 4.15, 2.7, 0.3, 0.12, C.foot, 0); for (const g of [-1, 1]) slab(t, F.f, 5.9 + g * 1.22, 3.75, 0.26, 0.4, 0.12, C.foot, 0); for (const [s, w] of [[1.95, 1.6], [5.75, 3.1], [9.6, 1.5]]) roofLight(t, F, s, w);
    }),
    front('jcs', S, [[99, C.brick]], colsS.flatMap(s => FLOORS.flatMap((y, f) => pairOf(s, french(s, f) ? low(y) : y))), (t, F0) => {
      const F = {...F0, len: 21.47}; foot(t, F); reach(t, F, [false, false]); for (const s of colsS) FLOORS.forEach((y, f) => { const v = french(s, f) ? low(y) : y; trim(t, F, s, v); if (french(s, f)) ironRail(t, F, s, 2.1, v[0], 1.05, C.iron, 0.12); });
      for (const s of [4.3, 11, 17.4]) roofLight(t, F, s, 3.4); for (const s of [0.6, 7.6, 14.3]) chimney(t, F, s, 4.4, [19.8, 21.6], 0.9, 0.7, {brick: C.brick, cap: C.foot});
    }),
    front('jcr', R, [[99, C.brick]], colsR.flatMap(s => FLOORS.flatMap((y, f) => pairOf(s, s === 6.6 && f ? low(y) : y))), (t, F) => {
      foot(t, F); reach(t, F, [true, false]); for (const s of colsR) FLOORS.forEach((y, f) => { const v = s === 6.6 && f ? low(y) : y; trim(t, F, s, v); if (v !== y) ironRail(t, F, s, 2.1, v[0], 1.05, C.iron, 0.12); }); roofLight(t, F, 6.6, 2.1);
    }),
    front('jcn', N, [[99, C.brick]], [], (t, F0) => { const F = {f: {...F0.f, origin: [F0.f.origin[0] + F0.f.tangent[0] * 9.81, F0.f.origin[1] + F0.f.tangent[1] * 9.81] as P2}, len: 3.17}; foot(t, F); reach(t, F, [false, true]); }),
    front('jcw', W, [[99, C.brick]], [2.35, 7.5].flatMap(s => [...pairOf(s + 5.6, FLOORS[0]), ...FLOORS.slice(1).flatMap(([a, z]) => pairOf(s + 5.6, [a - 0.3, z - 0.3], 0.96, 0.46))]), (t, F0) => {
      const F = {f: {...F0.f, origin: w0}, len: 10.25}; foot(t, F); reach(t, F, [false, true]); for (const s of [2.35, 7.5]) { trim(t, F, s, FLOORS[0]); for (const [a, z] of FLOORS.slice(1)) trim(t, F, s, [a - 0.3, z - 0.3], false, 2.4); slab(t, F.f, s, 6.05, 0.34, 7.5, 0.05, C.band, 0); roofLight(t, F, s + 0.1, 2.2); }
    }),
    front('jce', E, [[99, C.brick]], [...pairOf(2.17, [10.6, 13.5], 1.45), ...pairOf(2.17, [6.1, 9.2], 0.9), ...pairOf(2.17, [2.3, 4.6], 0.9)], (t, F) => {
      foot(t, F); reach(t, F, [false, false]); trim(t, F, 2.17, [10.6, 13.5], true, 3.0); trim(t, F, 2.17, [6.1, 9.2]); trim(t, F, 2.17, [2.3, 4.6]); for (const [y, w] of [[10.45, 3.7], [5.95, 3.4]]) { slab(t, F.f, 2.17, y - 0.12, w, 0.16, 0.95, C.foot, 0); ironRail(t, F, 2.17, w - 0.1, y + 0.04, 0.95, C.iron, 0.88); } roofLight(t, F, 2.17, 1.3);
    }),
  ], {wall: C.brick, roof: C.slate, ledge: C.box, frame: C.frame}, w => w.len < 4 || w.n[0] * N.N[0] + w.n[1] * N.N[1] > 0.97);
}
