import type {BuildingTools} from './cultural-builders';
import {addPolys, band, face, flushFaces, ledgeStrip, opening, pipe, planFrame, resetFaces, slab, wall, type Face, type FR, type P2} from './modern-front-kit';
import {faceRetailBay} from './hand-block-kit';
import {storeSign, type Decal} from './store-sign-kit';

/**
 * Haarlemmerstraat 165, on the corner of the Korte Prinsengracht: BAG pand 0363100012169278, bouwjaar 1956. Flats over the
 * Ekoplaza. On the shopping street four brick houses in a row, each with a white three-storey corner window turned towards
 * the street; on the canal gable fronts with white cornices and hoist beams, white balconies between them, two of them drawn
 * as an old bell gable and a neck gable, over a white-columned arcade.
 *
 * y = 0 is the Haarlemmerstraat (2.55 m NAP, AHN), an old sea dike: the Korte Prinsengracht falls 1.6 m from the corner to the south
 * end, so that side reaches below 0 (belowGroundMetres in the spec; the lift is in ownGround/modelBases.json).
 * Plan frames on scripts/landmarks/haarlemmerstraat-165-footprints.json (native x east, z south): K along the canal from the
 * street corner, H along the Haarlemmerstraat from the south-east end. Measured on Gemeente Amsterdam panoramas (CC BY 4.0) of
 * 16 June 2025: w01-44, w02-300, w04-300, w06-296 and w07-30, the arcade also on b_20241121_1354_Track01_Sphere_00508 and _00510,
 * the entrance on b_20241211_1256_Track12_Sphere_00676. Roof heights: 3DBAG LoD2.2 (CC BY 4.0); the courtyard's galleries, stair
 * heads and roof terraces from the PDOK orthophoto (CC BY 4.0). INFERRED: the windows of the courtyard walls, the depth of the
 * arcade and of the drive.
 */
const K = planFrame([-3.615, -26.539], [-0.497, 0.8678], [0.8678, 0.497]), H = planFrame([29.31, -0.79], [-0.7336, -0.6796], [-0.6796, 0.7336]);
const N = planFrame([0, 0], [1, 0], [0, 1]);
const FOOT = -1.9, LINTEL = 4.05, FIRST = 4.65, TOP = 17.35, TERRACE = 14.25, LK = 48.55;

// ---- the canal side ------------------------------------------------------------------------------------------------
const GABLES: P2[] = [[0, 4.42], [7.78, 12.46], [15.82, 20.5], [23.85, 28.53], [31.95, 36.63]];
const LOGGIAS: P2[] = [[4.42, 7.78], [12.46, 15.82], [20.5, 23.85], [28.53, 31.95], [36.63, 39.95]];
const ARCADE_U = 23.85, ARCADE_V = 2.6, LOGGIA_V = 1.9, PIT_V = 4.8;
/** Sill and head of the three storeys on the canal, and the balconies' floors. */
const ROWS: P2[] = [[5.5, 7.35], [8.46, 10.25], [11.44, 13.25]], FLOORS = [4.8, 7.75, 10.6];

/** A gable front: two wide windows a storey, a tapering window under the hoist beam, a white cornice with slots. */
function gable(b: BuildingTools, [a, c]: P2, foot: number) {
  const S = K.fr([a, 0], [c, 0]), w = c - a, F = face(S, foot, TOP, 'brick'), s = a === 0 ? -0.27 : 0;
  for (const [y0, y1] of ROWS) for (const [t0, t1] of [[0.43, 2.05], [2.62, 4.26]]) {
    opening(b, F, (t0 + t1) / 2 + s, y0, t1 - t0, y1 - y0, {depth: 0.14, edge: 0.13});
    // the slightly arched head
    const x0 = t0 + s, x1 = t1 + s, m = (x0 + x1) / 2;
    addPolys(b, S.f, [{pts: [[x0, y1, 0], [x0, y1 - 0.09, 0], [m, y1, 0]]}, {pts: [[m, y1, 0], [x1, y1 - 0.09, 0], [x1, y1, 0]]}], 'brick');
  }
  const m = 2.34 + s, y: P2 = [14.75, 16.2];
  opening(b, F, m, y[0], 1.5, y[1] - y[0], {depth: 0.14, edge: 0.12});
  addPolys(b, S.f, [{pts: [[m - 0.75, y[0], 0], [m - 0.57, y[0], 0], [m - 0.75, y[1], 0]]}, {pts: [[m + 0.57, y[0], 0], [m + 0.75, y[0], 0], [m + 0.75, y[1], 0]]}], 'brick');
  slab(b, S.f, m, 16.22, 2.05, 0.34, 0.1, 'stone');
  slab(b, S.f, m, 16.34, 0.18, 0.24, 1.75, 'stone', 0.08);
  slab(b, S.f, w / 2, 16.68, w + 0.1, 0.72, 0.14, 'stone'); slab(b, S.f, w / 2, 17.4, w + 0.36, 0.2, 0.3, 'stone');
  for (let k = 0, n = 14; k < n; k++) ledgeStrip(b, S.f, w * (k + 0.5) / n, 16.92, 0.13, 0.34, 0.03, 'sandstone', 0.14);
  return F;
}
/** Three balconies between two gables: green doors behind white slats, a pierced white parapet round the roof terrace. */
function loggia(b: BuildingTools, [a, c]: P2) {
  const w = c - a, S = K.fr([a, 0], [c, 0]), back = face(K.fr([a, LOGGIA_V], [c, LOGGIA_V]), FIRST, TERRACE - 0.7, 'concrete');
  for (const y of FLOORS) {
    opening(b, back, w * 0.36, y + 0.55, w * 0.62, 1.65, {depth: 0.12, cols: 2, edge: 0.09});
    slab(b, back.f, w * 0.83, y + 0.03, 0.86, 2.2, 0.05, 'gold');
    slab(b, S.f, w / 2, y - 0.17, w, 0.2, LOGGIA_V, 'stone', -LOGGIA_V + 0.03);
    slab(b, S.f, w / 2, y + 0.76, w, 0.07, 0.12, 'gold', -0.04); slab(b, S.f, w / 2, y + 0.06, w, 0.07, 0.06, 'stone', 0);
    for (let k = 0, n = 17; k < n; k++) ledgeStrip(b, S.f, w * (k + 0.5) / n, y + 0.1, 0.12, 0.67, 0.05, 'stone', 0);
  }
  slab(b, S.f, w / 2, TERRACE - 0.72, w, 0.66, LOGGIA_V, 'stone', -LOGGIA_V + 0.02);
  // the parapet leans out and is pierced in three rows
  const y0 = TERRACE - 0.5, y1 = 14.95, o0 = 0.03, o1 = 0.28;
  addPolys(b, S.f, [{pts: [[0, y0, o0], [w, y0, o0], [w, y1, o1], [0, y1, o1]]}, {pts: [[0, y1, o1], [w, y1, o1], [w, y1, o1 - 0.2], [0, y1, o1 - 0.2]]}, {pts: [[w, y0, o0 - 0.2], [0, y0, o0 - 0.2], [0, y1, o1 - 0.2], [w, y1, o1 - 0.2]]},
    {pts: [[0, y0, o0 - 0.2], [0, y0, o0], [0, y1, o1], [0, y1, o1 - 0.2]]}, {pts: [[w, y0, o0], [w, y0, o0 - 0.2], [w, y1, o1 - 0.2], [w, y1, o1]]}], 'stone');
  for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) {
    const y = y0 + 0.34 + r * 0.26, t = 0.5 + (w - 1) * (k + (r % 2 ? 0.5 : 0)) / 7.5, o = (v: number) => o0 + (o1 - o0) * (v - y0) / (y1 - y0) + 0.031;
    addPolys(b, S.f, [{pts: [[t - 0.05, y, o(y)], [t + 0.05, y, o(y)], [t + 0.05, y + 0.1, o(y + 0.1)], [t - 0.05, y + 0.1, o(y + 0.1)]]}], 'sandstone');
  }
  // the terrace behind it, and the gables' flanks beside balconies and terrace
  K.capUp(b, [[a, 0], [c, 0], [c, PIT_V], [a, PIT_V]], TERRACE, 'slate');
  const rear = face(K.fr([a, PIT_V], [c, PIT_V]), TERRACE, TOP, 'brick'); opening(b, rear, w / 2, TERRACE + 0.1, 2.2, 2.1, {depth: 0.12, cols: 2, edge: 0.08});
  for (const flank of [K.fr([a, PIT_V], [a, 0]), K.fr([c, 0], [c, PIT_V])]) wall(b, flank, TERRACE, TOP, 'brick');
  wall(b, K.fr([a, LOGGIA_V], [a, 0]), FIRST, TERRACE, 'brick'); wall(b, K.fr([c, 0], [c, LOGGIA_V]), FIRST, TERRACE, 'brick');
  pipe(b, S, w - 0.12, FIRST, 17.2, 'concrete');
}
/** A white box window standing out over the pavement, glazed in front and on its south side. */
function boxWindow(b: BuildingTools, a: number, c: number) {
  const o = 0.55, y0 = 1.05, y1 = 3.95, F = face(K.fr([a, -o], [c, -o]), y0, y1, 'stone'), S = face(K.fr([c, -o], [c, 0]), y0, y1, 'stone');
  opening(b, F, (c - a) / 2, 1.95, c - a - 0.35, 1.8, {depth: 0.1, edge: 0.1}); opening(b, S, o / 2, 1.95, o - 0.14, 1.8, {depth: 0.08, edge: 0.05});
  wall(b, K.fr([a, 0], [a, -o]), y0, y1, 'stone');
  K.capUp(b, [[a, -o], [c, -o], [c, 0], [a, 0]], y1, 'slate'); K.capDown(b, [[a, -o], [c, -o], [c, 0], [a, 0]], y0, 'concrete');
  for (let t = 0.3; t < c - a - 0.1; t += 0.3) ledgeStrip(b, F.f, t, y0 + 0.06, 0.03, 0.7, 0.03, 'concrete');
}
/** The last two fronts are drawn as old canal houses: a bell gable and a neck gable, paned sashes under them. */
function oldFronts(b: BuildingTools) {
  const [p, q, r] = [39.95, 44.42, LK], rows: P2[] = [[5.4, 7.35], [8.35, 10.25], [11.35, 13.28]];
  const A = face(K.fr([p, 0], [q, 0]), FIRST, 16.6, 'brick'), B = face(K.fr([q, 0], [r, 0]), FIRST, 14.7, 'brick');
  for (const [y0, y1] of rows) {
    for (const t of [1.38, 3.3]) opening(b, A, t, y0, 1.42, y1 - y0, {depth: 0.13, cols: 2, rows: 2, edge: 0.1, bar: 0.05});
    for (const [t, w] of [[0.6, 0.66], [2.05, 1.42], [3.5, 0.66]]) opening(b, B, t, y0, w, y1 - y0, {depth: 0.13, cols: w > 1 ? 2 : 1, rows: 2, edge: 0.1, bar: 0.05});
  }
  opening(b, A, 2.4, 14.5, 1.95, 1.15, {depth: 0.13, cols: 2, edge: 0.1});
  // outlines in the wall plane, closed 0.3 m behind it
  const crest = (S: FR, pts: P2[], stone: 'brick' | 'gold') => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [u, v] = [pts[i], pts[i + 1]], y0 = pts[0][1];
      if (Math.abs(u[0] - v[0]) > 1e-6) addPolys(b, S.f, [{pts: [[u[0], y0, 0], [v[0], y0, 0], [v[0], v[1], 0], [u[0], u[1], 0]]}, {pts: [[v[0], y0, -0.3], [u[0], y0, -0.3], [u[0], u[1], -0.3], [v[0], v[1], -0.3]]}], stone);
      addPolys(b, S.f, [{pts: [[u[0], u[1], 0.09], [v[0], v[1], 0.09], [v[0], v[1], -0.3], [u[0], u[1], -0.3]]}, {pts: [[u[0], u[1] - 0.13, 0.09], [v[0], v[1] - 0.13, 0.09], [v[0], v[1], 0.09], [u[0], u[1], 0.09]]}], 'sandstone');
    }
  };
  const arc = (c: number, y: number, rr: number, n = 8): P2[] => Array.from({length: n + 1}, (_, i) => [c - rr * Math.cos(Math.PI * i / n), y + rr * Math.sin(Math.PI * i / n)] as P2);
  const half: P2[] = [[0, 16.6], [0.3, 16.95], [0.75, 17.1], [1.15, 17.45], [1.42, 18.05], [1.55, 18.45]], W = q - p;
  crest(A, [...half, ...arc(W / 2, 18.45, W / 2 - 1.55), ...half.map(([t, y]) => [W - t, y] as P2).reverse()], 'brick');
  slab(b, A.f, 2.3, 16.85, 0.5, 0.35, 0.05, 'stone'); slab(b, A.f, 2.3, 17.75, 0.18, 0.24, 1.7, 'stone', 0.05);
  const n0 = 0.98, n1 = 3.24, c = (n0 + n1) / 2;
  const neck = face(K.fr([q + n0, 0], [q + n1, 0]), 14.7, 17.6, 'brick'); opening(b, neck, c - n0, 14.75, 1.0, 1.1, {depth: 0.13, edge: 0.1});
  for (const t of [n0, n1]) { const S = t === n0 ? K.fr([q + t, 1.4], [q + t, 0]) : K.fr([q + t, 0], [q + t, 1.4]); wall(b, S, 14.7, 17.6, 'brick'); }
  slab(b, neck.f, c - n0, 17.5, n1 - n0 + 0.3, 0.16, 0.16, 'concrete');
  crest(sub0(neck), [[0.1, 17.6], ...arc(c - n0, 17.62, (n1 - n0) / 2 - 0.12)], 'brick');
  slab(b, neck.f, c - n0, 16.75, 0.18, 0.24, 1.7, 'stone', 0.05);
  // claw pieces beside the neck
  for (const s of [-1, 1]) { const x = s < 0 ? n0 : n1, e = s < 0 ? 0.12 : W - 0.25; for (const [t0, h] of [[0, 1.55], [0.33, 0.85], [0.62, 0.42]]) slab(b, B.f, x + s * (t0 * Math.abs(e - x) + 0.13), 14.68, 0.28, h, 0.14, 'concrete', -0.08); }
  // the ground storeys, white, with the gym's door and the practice's paned windows
  const GA = face(K.fr([p, 0], [q, 0]), FOOT, FIRST, 'stone'), GB = face(K.fr([q, 0], [r, 0]), FOOT, FIRST, 'stone');
  opening(b, GA, 2.35, 1.6, 3.15, 2.15, {depth: 0.15, cols: 4, rows: 2, edge: 0.1}); opening(b, GA, 1.12, -1.4, 0.6, 2.35, {depth: 0.13, edge: 0.08, bars: [1.2]});
  opening(b, GA, 2.25, -1.55, 1.38, 2.5, {depth: 0.18, cols: 2, bars: [1.0], frame: 'sandstone', edge: 0.13, bar: 0.13}); opening(b, GA, 3.42, -0.1, 0.55, 1.05, {depth: 0.13, edge: 0.08});
  opening(b, GB, 2.0, 1.6, 3.4, 2.15, {depth: 0.15, cols: 5, rows: 2, edge: 0.1}); opening(b, GB, 2.0, -0.95, 3.4, 1.85, {depth: 0.15, cols: 5, rows: 2, edge: 0.1});
  slab(b, GB.f, 2.0, 1.02, 3.6, 0.5, 0.05, 'stone');
  pipe(b, K.fr([q, 0], [r, 0]), 0, FOOT, 14.6, 'concrete');
}
const sub0 = (F: Face): FR => ({f: F.f, len: F.len});

/** Low storey south of the arcade: brick with box windows, the drive to the yard, the flats' brown entrance. */
function southFoot(b: BuildingTools) {
  // gables 3 and 4 reach the pavement (faces from gable()); here what stands before and beside them
  boxWindow(b, 24.2, 27.9); boxWindow(b, 32.3, 36.0);
  const [p, q] = LOGGIAS[3], M = face(K.fr([p, 0], [q, 0]), 1.05, FIRST, 'stone'), G = face(K.fr([p, 0], [q, 0]), FOOT, 1.05, 'brick');
  for (const t of [0.88, 2.55]) opening(b, M, t, 1.25, 1.42, 2.4, {depth: 0.13, cols: 2, bars: [0.55], edge: 0.08});
  for (const t of [1.05, 2.4]) opening(b, G, t, -0.92, 0.95, 1.28, {depth: 0.13, edge: 0.1});
  const [r, s] = LOGGIAS[4], E = face(K.fr([r, 0], [s, 0]), FOOT, FIRST, 'stone');
  for (const t of [0.85, 2.5]) opening(b, E, t, 1.3, 1.42, 2.55, {depth: 0.13, cols: 2, bars: [0.5, 2.2], edge: 0.08, frame: 'sandstone'});
  E.holes.push({t0: 0.12, t1: 3.2, y0: -1.6, y1: 1.02, depth: 0.25, back: 'copper'});
  for (const t of [0.52, 2.8]) { slab(b, E.f, t, -0.35, 0.7, 1.25, 0.06, 'concrete', -0.25); for (let k = 0; k < 4; k++) slab(b, E.f, t, -1.4 + k * 0.24, 0.62, 0.07, 0.05, 'stone', -0.25); }
  slab(b, E.f, 1.66, 0.45, 1.15, 0.5, 0.06, 'concrete', -0.25); for (let k = 0; k < 5; k++) slab(b, E.f, 1.26 + k * 0.2, -1.4, 0.1, 1.65, 0.05, 'concrete', -0.25);
  for (const t of [LOGGIAS[3][0], LOGGIAS[4][0]]) K.capUp(b, [[t, 0], [t + 3.4, 0], [t + 3.4, LOGGIA_V], [t, LOGGIA_V]], FIRST, 'slate');
}
/** The arcade: a white beam on slim square posts under each gable, the balconies' higher underside between them, on a brick step. */
const POST = 0.44, POST_D = 0.46, POST_IN = 0.1, UNDER = 4.58;
function arcade(b: BuildingTools, decal: Decal) {
  const U = ARCADE_U, V = ARCADE_V, S = K.fr([0, 0], [U, 0]), NS = K.fr([0, 11], [0, 0]), gables = GABLES.slice(0, 3), loggias = LOGGIAS.slice(0, 3);
  K.capDown(b, [[0, 0], [4.42, 0], [4.42, V], [0.7, V], [0.7, 7.47], [0, 7.47]], LINTEL, 'concrete');
  for (const [a, c] of gables.slice(1)) K.capDown(b, [[a, 0], [c, 0], [c, V], [a, V]], LINTEL, 'concrete');
  for (const [a, c] of loggias) {
    K.capDown(b, [[a, 0], [c, 0], [c, V], [a, V]], UNDER, 'concrete');
    wall(b, K.fr([a, V], [a, 0]), LINTEL, UNDER, 'stone'); wall(b, K.fr([c, 0], [c, V]), LINTEL, UNDER, 'stone'); wall(b, K.fr([a, V], [c, V]), LINTEL, UNDER, 'sandstone');
    wall(b, K.fr([a, 0], [c, 0]), UNDER, FIRST, 'stone');
  }
  K.capUp(b, [[0, 0], [U, 0], [U, V], [0.7, V], [0.7, 7.47], [0, 7.47]], 0.02, 'concrete');
  wall(b, S, FOOT, 0.02, 'brick'); wall(b, K.fr([0, 7.47], [0, 0]), FOOT, 0.02, 'concrete');
  for (const [a, c] of gables) {
    band(b, S, a, c, LINTEL - 0.02, FIRST, 0.05, 'stone');
    for (const t of [a + POST_IN + POST / 2, c - POST_IN - POST / 2]) slab(b, S.f, t, 0, POST, LINTEL, POST_D, 'stone', -POST_D - 0.02);
  }
  band(b, NS, 0, NS.len, LINTEL - 0.02, FIRST, 0.05, 'stone');
  slab(b, NS.f, 3.53 + 2.02, 0, 0.4, LINTEL, 0.4, 'stone', -0.42);
  // low wall between the first two posts, downpipes on the posts, the railing on the step
  slab(b, S.f, 2.21, 0.02, 3.3, 0.72, 0.2, 'concrete', -0.34);
  for (const [, c] of loggias.slice(0, 2)) pipe(b, S, c - 0.12, FOOT, FIRST, 'concrete');
  for (const [a, c] of [[8.4, 11.85], [12.4, 15.85], [16.45, 19.9]]) { slab(b, S.f, (a + c) / 2, 0.92, c - a, 0.05, 0.05, 'sandstone', -0.22); for (const t of [a + 0.6, (a + c) / 2, c - 0.6]) slab(b, S.f, t, 0, 0.05, 0.92, 0.05, 'sandstone', -0.22); }
  // the yoga studio's upright sign, square to the last post, lettered on both sides (w02-300)
  const u = gables[2][1] - POST_IN - POST / 2, X = K.fr([u - 0.05, 0.02], [u - 0.05, -0.62]), Y = K.fr([u + 0.05, -0.62], [u + 0.05, 0.02]);
  slab(b, X.f, 0.31, 1.55, 0.6, 2.45, 0.1, 'sandstone', -0.1);
  for (const [f, t] of [[X.f, 0.31], [Y.f, 0.33]] as const) { storeSign(decal, 'become', '#e2a53c', f, t, 2.65, 0.18, 0.005, 0.02); storeSign(decal, 'yoga', '#f1efe8', f, t, 1.63, 0.18, 0.005, 0.02); }
  // back wall: the snack bar's side, a painted wall, Ekoplaza's two windows, the yoga studio's red front
  const B = face(K.fr([0.7, V], [U, V]), 0.02, LINTEL, 'sandstone'), at = (u: number) => u - 0.7;
  slab(b, B.f, at(2.65), 2.85, 3.85, 1.15, 0.06, 'blue'); slab(b, B.f, at(2.65), 0.05, 3.7, 2.7, 0.05, 'stone');
  for (let k = 0; k < 9; k++) ledgeStrip(b, B.f, at(3.4), 0.2 + k * 0.24, 1.9, 0.05, 0.04, 'concrete', 0.05);
  slab(b, B.f, at(5.75), 0.05, 2.25, 3.95, 0.05, 'stone');
  faceRetailBay(b, B, at(7.95), at(11.9), [0.1, 3.25], {front: 'canal', setbackM: V, paint: '#2d2b2b', door: false, signs: {}}); // no way in, no lettering
  faceRetailBay(b, B, at(12.95), at(16.45), [0.1, 3.25], {front: 'canal', setbackM: V, paint: '#2d2b2b', door: false, signs: {}}); // no way in, no lettering
  faceRetailBay(b, B, at(16.95), at(19.4), [0.1, 3.25], {front: 'canal', setbackM: V, paint: '#6d2a22', signs: {}});
  faceRetailBay(b, B, at(19.75), at(23.3), [0.1, 3.25], {front: 'canal', setbackM: V, paint: '#6d2a22', door: false, signs: {}});
  // the snack bar on the street: a door behind the post, then its window over a tiled counter, white and blue panels above
  const C = face(K.fr([0.7, 7.47], [0.7, V]), 0.02, LINTEL, 'blue');
  opening(b, C, 1.0, 0.05, 1.7, 2.2, {depth: 0.12, cols: 2, edge: 0.06, back: 'sandstone', frame: 'concrete'});
  faceRetailBay(b, C, 2.35, 4.75, [0.1, 2.28], {front: 'corner', setbackM: 0.7, paint: '#eeeae0', door: false, signs: {}});
  storeSign(decal, 'snack-corner', '#2b3a4a', C.f, 3.55, 2.47, 1.75, 0.055, 0.04);
  slab(b, C.f, 2.43, 2.3, 4.82, 0.6, 0.05, 'stone'); slab(b, C.f, 3.55, 0.03, 2.4, 0.92, 0.07, 'stone');
  addPolys(b, C.f, [{pts: [[2.95, 0.05, 0.105], [3.3, 0.05, 0.105], [4.3, 0.93, 0.105], [3.95, 0.93, 0.105]]}, {pts: [[3.75, 0.05, 0.105], [4.73, 0.05, 0.105], [4.73, 0.9, 0.105]]}], 'green');
  wall(b, K.fr([U, V], [U, 0]), 0.02, LINTEL, 'brick'); wall(b, K.fr([0, 7.47], [0.7, 7.47]), 0.02, LINTEL, 'stone');
}

function canalSide(b: BuildingTools, decal: Decal) {
  const G = GABLES.map((g, i) => gable(b, g, i < 3 ? LINTEL : FOOT));
  // under the box windows: two brick-set windows, and the drive to the yard
  for (const t of [1.8, 3.08]) opening(b, G[3], t, -0.92, 0.93, 1.28, {depth: 0.13, edge: 0.1});
  G[4].holes.push({t0: 0.45, t1: 4.25, y0: FOOT, y1: 1.0, depth: 5, back: 'sandstone'});
  LOGGIAS.forEach(l => loggia(b, l));
  arcade(b, decal); southFoot(b); oldFronts(b);
}

// ---- the Haarlemmerstraat ------------------------------------------------------------------------------------------
const LH = 27.3, HTOP = 16.35, HBAND: P2 = [3.72, 4.3];
/** Party walls between the four houses, their windows, attic lights and white corner windows (metres from the south-east end). */
const HOUSES = [0, 3.8, 10.6, 17.45, 24.0, LH], PAIRS: P2[][] = [[[4.4, 5.5], [5.66, 6.7]], [[11.26, 12.34], [12.5, 13.54]], [[17.86, 18.86], [19.06, 20.04]], [[24.34, 25.14], [25.36, 26.3]]];
const ATTIC: P2[] = [[4.4, 5.3], [5.76, 6.66], [7.1, 8.0], [11.3, 12.2], [12.62, 13.52], [13.9, 14.8], [17.9, 18.76], [19.2, 20.04], [20.44, 21.3], [24.26, 25.06], [25.5, 26.3]];
const CORNERS: P2[] = [[0.95, 3.65], [7.65, 10.55], [14.55, 17.4], [21.05, 24.3]], HROWS: P2[] = [[5.0, 7.05], [8.05, 10.0], [11.1, 13.1]];
const EKO: P2[] = [[7.25, 10.1], [10.7, 13.4], [13.9, 16.7], [17.1, 19.7], [20.35, 22.65], [23.5, 26.0]];

function shoppingStreet(b: BuildingTools) {
  const S = H.fr([0, 0], [LH, 0]), F = face(S, HBAND[1], HTOP, 'brick');
  for (const [y0, y1] of HROWS) for (const pair of PAIRS) for (const [t0, t1] of pair) opening(b, F, (t0 + t1) / 2, y0, t1 - t0, y1 - y0, {depth: 0.13, edge: 0.11, bars: [(y1 - y0) * 0.55], sill: 'sandstone'});
  for (const [t0, t1] of ATTIC) opening(b, F, (t0 + t1) / 2, 14.5, t1 - t0, 0.62, {depth: 0.13, edge: 0.1, sill: 'sandstone'});
  // the white corner windows: flush on one side, turned out on the other
  for (const [a, c] of CORNERS) {
    const i = 0.1, o = 0.78, y0 = 4.12, y1 = 13.55, front = H.fr([a, -i], [c, -o]), G = face(front, y0, y1, 'stone'), R = face(H.fr([c, -o], [c, 0]), y0, y1, 'stone');
    for (const y of [5.0, 8.03, 11.08]) { opening(b, G, front.len / 2, y, front.len - 0.3, 2.15, {depth: 0.1, edge: 0.07}); opening(b, R, o / 2, y, o - 0.24, 2.15, {depth: 0.08, edge: 0.05}); ledgeStrip(b, front.f, front.len / 2, y + 2.24, front.len - 0.1, 0.07, 0.05, 'concrete'); ledgeStrip(b, front.f, front.len / 2, y - 0.1, front.len - 0.1, 0.07, 0.05, 'concrete'); }
    wall(b, H.fr([a, 0], [a, -i]), y0, y1, 'stone');
    const ring: P2[] = [[a, -i], [c, -o], [c, 0], [a, 0]];
    H.capDown(b, ring, y0, 'concrete'); H.capUp(b, ring, y1, 'slate');
    slab(b, front.f, front.len / 2, y1 - 0.12, front.len + 0.1, 0.18, 0.08, 'concrete');
  }
  // chimneys on the party walls, hoist beams, roof edge, gutters
  for (const t of HOUSES.slice(1, 4)) { H.prism(b, [[t - 0.35, 0.5], [t + 0.35, 0.5], [t + 0.35, 1.9], [t - 0.35, 1.9]], HTOP, HTOP + 1.55, 'brick', 'concrete'); pipe(b, S, t, HBAND[1], HTOP, 'concrete'); }
  for (const t of [2.1, 9.1, 15.9, 22.6]) { slab(b, S.f, t, 15.55, 0.14, 0.2, 1.55, 'sandstone'); slab(b, S.f, t, 15.35, 0.06, 0.24, 0.06, 'gold', 1.4); }
  for (let i = 0; i + 1 < HOUSES.length; i++) band(b, S, HOUSES[i] + 0.06, HOUSES[i + 1] - 0.06, HTOP - 0.14, HTOP + 0.08, 0.1, 'concrete');
  // white ground floor: the flats' porch, the goods door, Ekoplaza's six windows
  const G = face(S, 0, HBAND[1], 'stone');
  band(b, S, 0, LH, HBAND[0], HBAND[1], 0.05, 'stone');
  G.holes.push({t0: 1.45, t1: 3.25, y0: 0.02, y1: 3.5, depth: 2.2, back: 'copper'}); G.holes.push({t0: 0.5, t1: 1.4, y0: 0.5, y1: 3.4, depth: 0.1, back: 'glass'});
  slab(b, S.f, 0.95, 1.9, 0.9, 0.08, 0.06, 'copper', -0.08); slab(b, S.f, 2.15, 0.05, 1.0, 2.15, 0.06, 'brick', -2.2); slab(b, S.f, 2.35, 2.45, 1.6, 0.85, 0.06, 'gold', -2.2);
  G.holes.push({t0: 4.4, t1: 6.65, y0: 0.05, y1: 3.45, depth: 0.22, back: 'concrete'});
  for (const t of [5.05, 6.0]) { slab(b, S.f, t, 0.08, 0.92, 3.3, 0.06, 'stone', -0.22); slab(b, S.f, t, 0.1, 0.9, 1.05, 0.03, 'concrete', -0.12); }
  for (const t of [4.5, 6.55]) slab(b, S.f, t, 0.3, 0.14, 3.0, 0.05, 'sandstone', -0.22);
  for (const [t0, t1] of EKO) faceRetailBay(b, G, t0, t1, [0.1, 3.5], {front: 'street', paint: '#e8e8e4', door: false, signs: {}});
  for (const [t0, t1] of [[0, 0.45], [3.3, 4.35], ...EKO.map((e, i) => [e[1] + 0.03, (EKO[i + 1]?.[0] ?? LH) - 0.03])] as P2[]) slab(b, S.f, (t0 + t1) / 2, 0, t1 - t0, 0.42, 0.06, 'sandstone');

  // round the corner: a side window, the entrance under the glazed stairs
  const R = H.fr([LH, 0], [27.37, 2.5]), P = face(R, 0, HBAND[1], 'stone'), J = N.fr([7.521, -17.548], [4.792, -19.141]), T = face(J, 0, 19.35, 'stone');
  wall(b, R, HBAND[1], HTOP, 'brick'); band(b, R, 0, R.len, HBAND[0], HBAND[1], 0.05, 'stone');
  opening(b, P, 1.35, 0.45, 1.75, 3.05, {depth: 0.14, frame: 'stone', edge: 0.06});
  faceRetailBay(b, T, 0.12, J.len - 0.12, [0.03, 2.62], {front: 'entrance', paint: '#e8e8e4', signs: {main: {y0: 2.7, y1: 3.35, outM: 0.05, mount: 'board'}}});
  for (let k = 0; k < 4; k++) opening(b, T, J.len / 2, 5.75 + 3.05 * k, J.len - 0.24, 2.5, {depth: 0.13, cols: 5, bars: [0.95, 1.95], edge: 0.08, bar: 0.07});
}

// ---- the rest ------------------------------------------------------------------------------------------------------
/** Courtyard side: galleries along the flats (orthophoto), their doors and windows inferred; `drop` sets one wing's galleries under the other's where they meet. */
function yardWall(b: BuildingTools, S: FR, y0: number, top: number, rows: P2[], drop = 0) {
  const F = face(S, y0, top, 'brick'), n = Math.max(1, Math.round(S.len / 3.5)), cell = S.len / n;
  for (const [a, h] of rows) {
    for (let k = 0; k < n; k++) opening(b, F, cell * (k + 0.5), a, Math.min(2.1, cell - 0.6), h, {depth: 0.13, cols: 2, edge: 0.09});
    if (S.len > 8) { slab(b, S.f, S.len / 2, a - 0.95 - drop, S.len - 0.1, 0.16, 1.1, 'concrete'); slab(b, S.f, S.len / 2, a - 0.75 - drop, S.len - 0.1, 0.85, 0.05, 'stone', 1.02); }
  }
}
function rest(b: BuildingTools) {
  const rows: P2[] = [[5.75, 1.5], [8.7, 1.5], [11.65, 1.5]];
  // canal wing
  wall(b, K.fr([0, 7.47], [0, 0]), LINTEL, TOP, 'brick', 0, 7.47);
  const E = face(K.fr([0, 11], [0, 7.47]), LINTEL, TOP, 'brick');
  wall(b, K.fr([0, 11], [0, 7.47]), FOOT, LINTEL, 'stone'); // white painted, with a mural that is not drawn
  for (const [y0, y1] of ROWS) opening(b, E, 2.4, y0, 1.35, y1 - y0, {depth: 0.13, edge: 0.11, bars: [1.0]});
  opening(b, E, 2.4, 14.6, 1.0, 0.7, {depth: 0.13, edge: 0.1});
  band(b, K.fr([0, 11], [0, 0]), 0, 11, TOP - 0.12, TOP + 0.05, 0.08, 'copper');
  wall(b, K.fr([2.25, 11], [0, 11]), FOOT, TOP, 'brick');
  wall(b, K.fr([LK, 0], [LK, 13.05]), FOOT, 14.7, 'brick'); wall(b, K.fr([LK, 1.4], [LK, 13.05]), 14.7, TOP, 'brick');
  yardWall(b, K.fr([LK, 13.05], [42.7, 14.6]), FOOT, TOP, rows); yardWall(b, K.fr([42.7, 14.6], [36.1, 11]), FOOT, TOP, [[8.7, 1.5], [11.65, 1.5]]);
  yardWall(b, K.fr([36.1, 11], [30.5, 11]), FOOT, TOP, rows); wall(b, K.fr([30.5, 11], [31.4, 14.9]), FOOT, TOP, 'brick');
  yardWall(b, K.fr([31.4, 14.9], [9.9, 14.9]), FIRST, TOP, [...rows, [14.7, 1.3]]);
  wall(b, K.fr([9.9, 14.9], [6.6, 12.6]), FOOT, TOP, 'brick'); wall(b, K.fr([6.6, 12.6], [2.25, 11]), FOOT, TOP, 'brick');
  const notches = [...LOGGIAS].flatMap(([a, c]) => [[a, 0], [a, PIT_V], [c, PIT_V], [c, 0]] as P2[]);
  const q = 44.42;
  K.capUp(b, [[0, 0], ...notches, [39.95, 0], [q, 0], [q, 1.4], [LK, 1.4], [LK, 13.05], [42.7, 14.6], [36.1, 11], [30.5, 11], [31.4, 14.9], [9.9, 14.9], [6.6, 12.6], [2.25, 11], [0, 11]].filter((p, i, l) => !i || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 0.01) as P2[], TOP, 'slate');
  // behind the neck gable's shoulders the roof starts further back; the bell house's front rises to it
  wall(b, K.fr([q, 1.4], [LK, 1.4]), 14.7, TOP, 'slate'); wall(b, K.fr([q, 0], [q, 1.4]), 14.7, TOP, 'brick'); K.capUp(b, [[q, 0], [LK, 0], [LK, 1.4], [q, 1.4]], 14.7, 'slate');
  wall(b, K.fr([39.95, 0.3], [q, 0.3]), 16.6, TOP, 'brick'); wall(b, K.fr([39.95, 0], [39.95, 0.3]), 16.6, TOP, 'brick');
  // street wing
  wall(b, H.fr([0, 9.3], [0, 0]), 0, HTOP, 'brick'); wall(b, H.fr([27.37, 2.5], [26, 9.3]), 0, HTOP, 'brick');
  yardWall(b, H.fr([26, 9.3], [0, 9.3]), FIRST, HTOP, rows, 0.06);
  H.capUp(b, [[0, 0], [LH, 0], [27.37, 2.5], [26, 9.3], [0, 9.3]], HTOP, 'slate');
  // stair heads
  const stair: P2[] = [[7.521, -17.548], [4.792, -19.141], [3.0, -16.5], [4.0, -14.4], [5.9, -13.7]];
  stair.slice(1).forEach((p, i) => wall(b, N.fr(p, stair[(i + 2) % 5]), FIRST, 19.35, 'brick')); N.capUp(b, stair, 19.35, 'slate');
  N.prism(b, [[-11.9, 10.7], [-14.2, 13.7], [-11.1, 16.5], [-8.6, 13.9]], 5, 20.2, 'brick', 'slate');
  // the shop's hall under the yard, and the low part behind the old fronts
  N.prism(b, [[23.1, 6], [5.0, -10.9], [-6.3, 8.1], [8.446, 21.481], [15.371, 14.053]], FOOT, 4.7, 'brick', 'slate');
  N.prism(b, [[-16.4, 22.1], [-10.066, 25.804], [-6.734, 22.443], [-4.0, 19.6], [-11.2, 15.8], [-12.1, 17.8]], FOOT, 5.1, 'brick', 'slate');
  for (const [x, z] of [[4, 2], [9, 8], [12, 13]]) N.prism(b, [[x + 1.2, z - 1.1], [x - 1.1, z - 1.1], [x - 1.1, z + 1.1], [x + 1.2, z + 1.1]], 4.7, 5.6, 'concrete', 'concrete');
}

export function buildHaarlemmerstraat165(b: BuildingTools, decal: Decal) {
  resetFaces();
  canalSide(b, decal); shoppingStreet(b); rest(b);
  flushFaces(b);
}
