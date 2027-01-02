import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {balcony, bracket, brickHead, cornice, course, dormer, drawCells, flat, frontGable, ledge, mansard, pui, rowPlan, sash, sill, sweep, type Cell, type Door, type Dormer, type Pui} from './shop-row-kit';

/**
 * Kinkerstraat 31-49 (10 BAG panden, 1885-1890), from the Da Costastraat corner westward.
 *
 * Read off Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto each wall: recording_2025-07-03_10-58-37_00910 (31-33), _00913 (35-37),
 * _00915 (39-41), _00917 (43-45), _00920 (47-49), recording_2025-06-30_05-16-46_00511 and _00509 (31, side street and cut corner), _00489 and
 * _00491 (49, side street), _00494 and _00500 (shop fronts). Heights are above the pavement, which lies 0.55 m over the panoramas' zero.
 *  - 31: black-painted brick, segment-arched windows under white keystones, white shutters on the side, a balcony on the cut corner.
 *  - 33-47: eight three-window houses in graded brown brick under deep white cornices, each with its own white hoist dormer and shop front.
 *  - 49: brown brick with yellow courses, striped relieving arches, a brick hoist dormer, and a yellow cross-stitch pattern on its side wall.
 * Outline: BAG. Roof shapes and heights: 3DBAG. The court has no public view: plain windows, inferred.
 */
const C = {
  brick: 'brick', warm: 'ochre', grey: 'greyBrick', wine: 'pink', black: 'bronze', ink: 'paintBlack', stone: 'stone', frame: 'frame', white: 'blue',
  green: 'green', shade: 'red', yellow: 'copper', slate: 'slate', deck: 'concrete', step: 'gold',
} as const satisfies Record<string, Col>;
const plan = rowPlan([24.033, -17.002], [-28.978, 5.138]);
/** Row plan point: s along the street from the Da Costastraat, o out of the front wall. */
const P = (s: number, o = 0) => plan(s, o - 0.05);
const E1 = plan(-1.45, -10.47), E2 = plan(-1.48, -1.52), END = P(58.63), S2 = plan(58.5, -11.91);

interface House {
  t0: number; t1: number; at: number[]; rows: P2[]; wall: Col; /** cornice foot and top */ eave: P2; ridge: number; keys?: number[]; bars?: [number, number]; dorm?: Dormer & {t: number}; rise?: number;
  shop: Omit<Pui, 't0' | 't1'>;
}
const door = (t: number, w = 0.8, y = 2.3, top = 3.0, c: Col = C.ink, frame: Col = C.white): Door => ({t, w, y, top, c, frame}), pane = (a: number, e: number, y0: number, y1: number): Hole => ({t: (a + e) / 2, w: e - a, y0, y1});
const LOW: P2[] = [[4.1, 6.15], [7.07, 9.1], [10.0, 12.02]], MID: P2[] = [[4.47, 6.5], [7.4, 9.42], [10.28, 12.3]];
const HOUSES: House[] = [
  {t0: 0, t1: 5.13, at: [1.45, 3.25], rows: LOW, wall: C.black, eave: [12.55, 13.8], ridge: 15.9, keys: [0, 1], rise: 0.13,
    shop: {top: 3.5, c: C.white, bays: [[0.5, 3.0]], head: 2.95, doors: [door(3.92)], piers: [0.18, 3.28, 4.65], pierW: 0.24}},
  {t0: 5.13, t1: 10.62, at: [5.92, 7.62, 9.32], rows: LOW, wall: C.grey, eave: [12.55, 13.8], ridge: 16.1, keys: [1], dorm: {t: 7.58, w: 1.36, h: 1.25, glass: [0.84, 0.9], crown: 'flat', beam: false},
    shop: {top: 3.5, c: C.white, bays: [[6.25, 8.98]], head: 3.0, doors: [door(5.58, 0.72), {...door(9.92, 0.84, 2.4, 3.05), glass: true}], piers: [6.08, 9.24, 10.46], pierW: 0.26}},
  {t0: 10.62, t1: 16.67, at: [12.0, 13.7, 15.38], rows: [[4.2, 6.25], [7.17, 9.22], [10.1, 12.12]], wall: C.wine, eave: [12.68, 13.95], ridge: 16.1, keys: [1], bars: [1, 0], dorm: {t: 13.72, crown: 'flat'},
    shop: {top: 3.8, c: C.white, bays: [[12.3, 15.0]], head: 2.5, doors: [door(11.45, 0.86, 2.4), door(16.0, 0.82, 2.55, 3.2)], piers: [10.82, 12.08, 15.25, 16.54], pierW: 0.22}},
  {t0: 16.67, t1: 22.76, at: [17.93, 19.65, 21.33], rows: [[4.17, 6.2], [7.13, 9.17], [10.07, 12.08]], wall: C.brick, eave: [12.63, 13.92], ridge: 16.1, keys: [0, 1, 2], bars: [1, 0], dorm: {t: 19.65, crown: 'pediment'},
    shop: {top: 3.78, c: C.shade, bays: [[18.25, 21.0]], head: 3.15, doors: [door(17.4, 0.88, 2.5, 3.2, C.shade, C.shade), door(21.95, 0.88, 2.5, 3.2, C.ink, C.shade)], piers: [16.84, 18.04, 21.26, 22.6], pierW: 0.24, trim: false}},
  {t0: 22.76, t1: 28.72, at: [23.97, 25.67, 27.37], rows: [[4.05, 6.15], [7.03, 9.1], [9.95, 12.0]], wall: C.brick, eave: [12.52, 13.85], ridge: 16.0, keys: [1], bars: [1, 0], dorm: {t: 25.7, crown: 'flat'},
    shop: {top: 3.75, c: C.ink, bays: [[24.3, 27.12]], head: 3.1, doors: [{...door(23.52, 0.84, 2.45, 3.05, C.white), glass: true}, door(28.05, 0.84, 2.5, 3.15, C.ink, C.ink)], piers: [24.13, 27.32], pierW: 0.16, trim: false}},
  {t0: 28.72, t1: 34.7, at: [29.87, 31.67, 33.45], rows: [[4.65, 6.72], [7.6, 9.65], [10.5, 12.5]], wall: C.brick, eave: [13.05, 14.38], ridge: 17.1, keys: [0, 1, 2], bars: [1, 0], dorm: {t: 31.65, w: 1.5, crown: 'flat'},
    shop: {top: 4.0, c: C.green, bays: [[30.05, 32.95]], head: 2.72, doors: [door(29.48, 0.76, 2.2, 2.7, C.green, C.green), {...door(33.64, 0.92, 2.15, 2.7, C.green, C.green), glass: true}], piers: [28.9, 34.42], pierW: 0.26, trim: C.green, plinth: C.green}},
  {t0: 34.7, t1: 40.33, at: [35.87, 37.67, 39.47], rows: MID, wall: C.brick, eave: [12.88, 14.15], ridge: 17.0, dorm: {t: 37.7, crown: 'pediment'},
    shop: {top: 4.25, c: C.ink, bays: [[36.25, 39.0]], head: 2.98, doors: [{...door(35.55, 0.92, 2.3, 3.4), glass: true}, door(39.85, 0.84, 2.45, 3.45, C.ink, C.ink)], piers: [36.13, 39.12], pierW: 0.14, trim: false}},
  {t0: 40.33, t1: 46.54, at: [41.8, 43.6, 45.4], rows: MID, wall: C.brick, eave: [12.88, 14.15], ridge: 16.8, dorm: {t: 43.62, crown: 'pediment'},
    shop: {top: 4.2, c: C.white, bays: [[42.12, 44.92]], head: 2.62, doors: [door(41.38, 0.84, 2.45, 3.55, C.ink), door(45.75, 0.8, 2.6, 3.2)], piers: [40.6, 45.14], pierW: 0.2, trim: false, board: false}},
  {t0: 46.54, t1: 52.76, at: [47.87, 49.65, 51.43], rows: LOW, wall: C.brick, eave: [12.55, 13.82], ridge: 16.6, keys: [0, 1, 2], dorm: {t: 49.68, crown: 'flat'},
    shop: {top: 3.55, c: C.white, head: 3.0, doors: [door(47.42, 0.8, 2.25), door(51.95, 0.8, 2.3)], lights: [pane(48.15, 49.62, 0.65, 3.0), pane(49.7, 51.2, 0.65, 3.0)], piers: [46.76, 47.98, 51.38, 52.55], pierW: 0.22}},
];

export function buildKinkerstraat31_49(_w: number, _d: number, b: BuildingTools) {
  roofs(b); const F = new Front(b, P(0), END); HOUSES.forEach(h => house(b, F, h)); corner31(b); corner49(b, F);
}

// ---- roofs, court ------------------------------------------------------------------------------------------------------------------------------
/** A roof plane through its first three corners, given with their heights. */
function slope(pts: [P2, number][], wall: Col): Cell {
  const [[a, p], [c, q], [d, r]] = pts, ux = c[0] - a[0], uz = c[1] - a[1], vx = d[0] - a[0], vz = d[1] - a[1], D = ux * vz - uz * vx;
  return {ring: pts.map(x => x[0]), h: v => { const x = v[0] - a[0], z = v[1] - a[1], k = (x * vz - z * vx) / D, m = (ux * z - uz * x) / D; return p + k * (q - p) + m * (r - p); }, roof: C.slate, wall};
}
function roofs(b: BuildingTools) {
  const cells: Cell[] = [], back = -12.24, rear = [5.22, 10.7, 16.77, 22.93, 28.66, 34.68, 40.39, 46.82, 53.21], side = (g: House) => (g.wall === C.black ? C.black : C.brick);
  { // 31: hipped over the cut corner, its ridge along the side street
    const {eave: [, y], ridge: r} = HOUSES[0], lo = y - 0.05, W = P(0), Q = P(5.13), k = plan(1.9, -2.6), m = plan(1.9, -7.9), S = plan(rear[0], -10.69);
    for (const c of [[[E2, lo], [W, lo], [k, r]], [[W, lo], [Q, lo], [k, r]], [[E1, lo], [E2, lo], [k, r], [m, r]], [[S, lo], [E1, lo], [m, r]], [[Q, lo], [S, lo], [m, r], [k, r]]] as [P2, number][][]) cells.push(slope(c, C.black));
  }
  // 33-47: a ridge running back from each front, hipped behind the cornice
  HOUSES.slice(1).forEach((g, i) => {
    const lo = g.eave[1] - 0.05, z = i ? back : -11.36, m = (g.t0 + g.t1) / 2, k = P(m, -2.0), A = P(g.t0), B = P(g.t1), A2 = plan(rear[i], z), B2 = plan(rear[i + 1], z), M2 = plan(m + 0.1, z), w = side(g);
    cells.push(slope([[A, lo], [B, lo], [k, g.ridge]], w), slope([[A, lo], [k, g.ridge], [M2, g.ridge], [A2, lo]], w), slope([[B, lo], [B2, lo], [M2, g.ridge], [k, g.ridge]], w));
  });
  cells.push(flat([plan(28.66, back), plan(30.3, back), plan(30.3, -16.9), plan(28.59, -16.81)], 4.8, C.deck, C.brick), flat([plan(30.3, back), plan(34.68, back), plan(34.61, -17.1), plan(30.3, -16.9)], 13.4, C.deck, C.brick));
  const street = [P(52.76), END, S2]; cells.push(...mansard(street, [plan(rear[8], back)], 13.35, 15.95, 0.95, {tile: C.slate, deck: C.deck, wall: C.warm})); ledge(b, street, 13.35, 15.95, 0.95, C.stone);
  drawCells(b, cells, [[P(0), END], [E1, E2], [E2, P(0)], [END, S2]], {rows: [[1.0, 2.8], [4.3, 6.1], [7.2, 9.0], [10.1, 11.9]], frame: C.frame});
}

// ---- walls ------------------------------------------------------------------------------------------------------------------------------------
/** White keystone with its cap. */
const key = (F: Front, t: number, y: number) => { F.slab([[t - 0.09, y], [t + 0.09, y], [t + 0.12, y + 0.3], [t - 0.12, y + 0.3]], 0, 0.09, C.stone); F.box(t - 0.15, t + 0.15, y + 0.3, y + 0.37, 0, 0.12, C.stone); };
/** Round wall anchors. */
const roses = (F: Front, ts: number[], ys: number[]) => { for (const t of ts) for (const y of ys) F.box(t - 0.08, t + 0.08, y - 0.08, y + 0.08, 0, 0.05, C.ink); };
function windows(F: Front, ring: P2[], ts: number[], rows: P2[], g: {w?: number; wall: Col; keys?: number[]; bars?: [number, number]; rise?: number; head?: boolean}, extra: Hole[] = []) {
  const {w = 1.2, keys = [], bars = [0, 0], rise = 0} = g, holes = rows.flatMap(([y0, y1]) => ts.map((t): Hole => ({t, w, y0, y1, rise, seg: 5})));
  F.wall(ring, [...holes, ...extra], g.wall, 0, 0.17);
  holes.forEach((h, i) => { sash(F, h, {split: 0.63, bars, edge: 0.11}); sill(F, h, C.stone, {over: 0.09, th: 0.1}); if (g.head !== false) brickHead(F, h, g.wall === C.black ? C.black : C.warm, 0.3, 0.035); if (keys.includes(i % ts.length)) key(F, h.t, h.y1 + (rise ? 0.02 : 0.06)); });
}
function house(b: BuildingTools, F: Front, h: House) {
  const {t0, t1, at, rows, wall, eave: [c0, c1], dorm, shop, keys = []} = h;
  windows(F, rect(t0, t1, shop.top, c1 - 0.05), at, rows, {wall, keys, bars: h.bars, rise: h.rise}); pui(F, {nameOnBoard: true, ...shop, t0, t1});
  if (wall !== C.black) { cornice(b, [P(t0), P(t1)], c0, c1, C.stone, 0.4); for (const t of [t0 + 0.16, t1 - 0.16]) bracket(F, t, c0 - 0.06, c1 - 0.3, C.stone, 0.28, 0.2); }
  if (h.bars) roses(F, [t0 + 0.42, t1 - 0.42], rows.map(r => r[1] - 0.2)); else if (wall !== C.black) roses(F, [(at[0] + at[1]) / 2, (at[1] + at[2]) / 2], rows.map(r => r[1] - 0.2));
  if (h.bars) for (const [y] of rows) for (const t of at) F.box(t - 0.5, t + 0.5, y + 0.3, y + 0.33, -0.05, 0.02, C.ink); // window rails
  if (dorm) dormer(F, dorm.t, c1 - 0.06, {w: 1.35, h: 1.2, glass: [0.84, 0.82], depth: 2.1, o: -0.05, cap: C.slate, ...dorm});
  if (t0 > 20 && t0 < 41 && t0 !== 28.72) for (const t of [t0 - 0.35, t0 + 0.4]) { F.box(t - 0.24, t + 0.24, c1 - 0.2, c1 + 1.0, -1.7, -1.1, C.wine); F.box(t - 0.09, t + 0.09, c1 + 1.0, c1 + 1.25, -1.5, -1.3, C.ink); }
}

// ---- 31, corner and side street ---------------------------------------------------------------------------------------------------------------------
function corner31(b: BuildingTools) {
  const S = new Front(b, E1, E2), K = new Front(b, E2, P(0)), F = new Front(b, P(0), END), m = K.len / 2, L = S.len, foot = 3.5, top = 13.75, blind = LOW.flatMap(([y0, y1]) => [5.72, 7.48].map((t): Hole => ({t, w: 1.28, y0, y1, rise: 0.13, seg: 5})));
  windows(S, rect(0, L, foot, top), [1.5, 3.17], LOW, {wall: C.black}, blind);
  for (const h of blind) { S.face(outline(h), [], -0.06, C.stone); sill(S, h, C.stone, {over: 0.08, th: 0.1}); key(S, h.t, h.y1 + 0.02); for (let k = -2; k < 3; k++) S.box(h.t + k * 0.22 - 0.01, h.t + k * 0.22 + 0.01, h.y0, h.y1 - 0.12, -0.06, -0.035, C.stone); } // closed white shutters
  roses(S, [2.33, 4.4, 6.6], [5.9, 8.9, 11.8]);
  const french: Hole = {t: m, w: 1.24, y0: 3.75, y1: 6.15};
  windows(K, rect(0, K.len, foot, top), [m], LOW.slice(1), {wall: C.black, w: 1.24, keys: [0], rise: 0.13, bars: [1, 0]}, [french]); sash(K, french, {split: 0.74, bars: [1, 0]});
  balcony(K, m - 0.98, m + 0.98, 3.74, 0.85, C.white, C.white, 0.95); bracket(K, m, 6.35, 7.0, C.stone, 0.4, 0.2);
  // the scalloped white canopy over the balcony
  K.run([[0, 7.0], [0.62, 6.86], [0.62, 6.96], [0, 7.05]], m - 0.98, m + 0.98, C.stone); for (let i = 0; i < 9; i++) { const t = m - 0.98 + 1.96 * (i + 0.5) / 9; K.prism([[t - 0.09, 6.88], [t, 6.7], [t + 0.09, 6.88]], 0.55, 0.6, C.stone); }
  cornice(b, [E1, E2, P(0), P(5.13)], 12.55, 13.8, C.stone, 0.4);
  for (const [G, ts] of [[S, [0.16, 4.35, L - 0.18]], [K, [0.18, K.len - 0.18]], [F, [0.18, 4.95]]] as [Front, number[]][]) for (const t of ts) bracket(G, t, 12.49, 13.5, C.stone, 0.28, 0.2);
  dormer(K, m, 13.74, {w: 1.3, h: 1.15, glass: [0.8, 0.8], crown: 'pediment', depth: 1.9, o: -0.05});
  { // the little steep roof behind the dormer
    const [x, z] = [[m - 0.62, m + 0.62], [-1.7, -0.6]], c = (x[0] + x[1]) / 2, y: [number, number] = [14.9, 16.35], o = (z[0] + z[1]) / 2;
    K.tris([[x[0], y[0], z[1]], [x[1], y[0], z[1]], [c, y[1], o], [x[1], y[0], z[1]], [x[1], y[0], z[0]], [c, y[1], o], [x[1], y[0], z[0]], [x[0], y[0], z[0]], [c, y[1], o], [x[0], y[0], z[0]], [x[0], y[0], z[1]], [c, y[1], o]], C.slate);
  }
  pui(S, {t0: 0, t1: L, top: foot, c: C.white, head: 3.0, lights: [pane(0.9, 2.05, 0.6, 3.0), pane(2.95, 4.0, 0.6, 3.0), pane(5.95, 8.15, 0.65, 2.95)], piers: [5.72, 8.4, L - 0.14], pierW: 0.24, plinth: C.ink}); S.box(5.85, 8.25, 2.97, 3.2, 0, 0.1, C.green);
  pui(K, {t0: 0, t1: K.len, top: foot, c: C.white, head: 3.0, doors: [{t: m, w: 0.95, y: 2.15, top: 2.65, c: C.white, frame: C.white, glass: true}], piers: [0.2, K.len - 0.2], pierW: 0.26, plinth: C.ink}); F.box(0.42, 3.05, 2.97, 3.2, 0, 0.1, C.green);
}

// ---- 49 ----------------------------------------------------------------------------------------------------------------------------------------------
const ROWS: P2[] = [[4.6, 6.62], [7.47, 9.48], [10.37, 12.38]];
/** Yellow courses, striped relieving arches with a tiled field, wall anchors and the toothed frieze of 49. */
function dressed(F: Front, t0: number, t1: number, ts: number[], from = t0) {
  const w = 1.18, holes = ROWS.flatMap(([y0, y1]) => ts.map((t): Hole => ({t, w, y0, y1}))), arch = (h: Hole): Hole => ({t: h.t, w: h.w + 0.06, y0: h.y1, y1: h.y1 + 0.34, rise: 0.32, seg: 6});
  F.wall(rect(t0, t1, 4.2, 13.6), holes, C.brick, 0, 0.17);
  for (const h of holes) {
    const a = arch(h); sash(F, h, {split: 0.63, edge: 0.11}); sill(F, h, C.stone, {over: 0.08, th: 0.1});
    F.box(h.t - 0.6, h.t + 0.6, h.y1, h.y1 + 0.06, 0, 0.03, C.warm); F.hood(a, C.warm, 0.24, 0.05); F.voussoirs(a, C.yellow, 5, 0.01, 0.23, 0.075); for (const k of [-0.24, 0, 0.24]) F.box(h.t + k - 0.06, h.t + k + 0.06, h.y1 + 0.09, h.y1 + (k ? 0.17 : 0.24), 0, 0.035, C.yellow);
    F.box(h.t - 0.5, h.t + 0.5, h.y0 + 0.3, h.y0 + 0.33, -0.05, 0.02, C.ink);
  }
  const gaps = holes.map((h): Hole => ({...h, w: h.w + 0.62, y1: h.y1 + 0.6}));
  for (const [, y] of ROWS) for (const d of [0.05, 0.3]) course(F, from, t1, {y0: y + d, y1: y + d + 0.1, c: C.yellow, out: 0.035}, gaps);
  for (const [y] of ROWS) for (const d of [0.55, 1.1]) course(F, from, t1, {y0: y + d, y1: y + d + 0.08, c: C.yellow, out: 0.035}, holes, 0.06);
  const mids = ts.slice(1).map((t, i) => (t + ts[i]) / 2); for (const t of [ts[0] - 0.84, ...mids]) for (const [, y] of ROWS) { F.box(t - 0.035, t + 0.035, y + 0.12, y + 0.56, 0, 0.07, C.ink); F.box(t - 0.09, t + 0.09, y + 0.3, y + 0.38, 0, 0.055, C.ink); }
}
const frieze = (F: Front, a: number, e: number) => { F.dentils(a, e, 13.02, 13.14, 0.24, 0.5, 0.07, C.warm); F.box(a, e, 13.14, 13.24, 0, 0.09, C.yellow); F.dentils(a, e, 13.24, 13.38, 0.3, 0.55, 0.09, C.warm); F.box(a, e, 13.38, 13.56, 0, 0.1, C.brick); };
function corner49(b: BuildingTools, F: Front) {
  const t0 = 52.76, S = new Front(b, END, S2), L = S.len, foot = 4.2, [a, e] = [54.6, 56.62], gut: P2[] = [[0, 13.55], [0.3, 13.58], [0.34, 13.64], [0.34, 13.82], [-0.04, 13.82], [-0.04, 13.75]];
  dressed(F, t0, F.len, [53.85, 55.62, 57.37]); frieze(F, t0, a); frieze(F, e, F.len);
  sweep(b, [P(t0), P(a)], gut, C.stone); sweep(b, [P(e), END, S2], gut, C.stone);
  const win: Hole = {t: 55.61, w: 1.18, y0: 13.8, y1: 15.0}; frontGable(F, rect(a, e, 13.0, 15.85), [win], C.brick, 0.36); sash(F, win, {split: 0, bars: [1, 0]}); sill(F, win, C.stone); F.box(a - 0.1, e + 0.1, 15.8, 16.02, -1.6, 0.1, C.stone);
  for (const x of [a, e - 0.12]) F.box(x, x + 0.12, 13.4, 15.8, -1.5, -0.35, C.brick); F.box(55.52, 55.7, 15.4, 15.62, 0, 1.0, C.stone);
  // side street: a blind bay stitched with yellow brick, then four axes
  dressed(S, 0, L, [5.15, 6.95, 8.75, 10.6], 4.15); frieze(S, 0, L);
  const q = 0.13, px = (x: number, y: number, w = 1) => S.box(2.4 + (x - w / 2) * q, 2.4 + (x + w / 2) * q, y, y + q, 0, 0.035, C.yellow);
  for (let r = 0; r < 5; r++) {
    const y = 4.95 + r * 1.55; for (let k = -5; k <= 5; k++) { const j = 5 - Math.abs(k); if (j) { px(-j, y + (k + 0.5) * q); px(j, y + (k + 0.5) * q); } else px(0, y + (k + 0.5) * q); if (Math.abs(k) < 2) px(0, y + (k + 0.5) * q, k ? 1 : 3); }
    for (const s of [-1, 1]) { for (const [x, v] of [[8, -1], [8, 1], [9, 0], [10, 0], [7, 0], [12, 0], [13, 1], [13, -1]] as P2[]) px(s * x, y + (v + 0.5) * q); }
    if (r < 4) course(S, 0.1, 4.1, {y0: y + 0.74, y1: y + 0.82, c: C.yellow, out: 0.035}, [{t: 2.4, w: 1.2, y0: 0, y1: 20}]);
  }
  // black shop front, its corner cut off under the square fascia
  const fy = 3.35, k = 57.45, d = -1.14, G = [P(k), plan(58.62, d)] as const, K = new Front(b, ...G), w = K.len / 2, at = -(d + 0.05);
  const low = {top: fy, c: C.ink, head: 2.42, trim: false, board: false, plinth: false, frame: C.frame, divide: (h: Hole) => (h.y1 - h.y0 < 1 ? {split: 0, bars: [Math.round(h.w / 0.62) - 1, 0] as [number, number], edge: 0.08} : {split: 0, edge: 0.08})} as const;
  pui(F, {nameOnBoard: true, ...low, t0, t1: k, bays: [[54.48, 56.95]], doors: [door(53.52, 0.8, 2.2, 2.5, C.ink, C.ink)], lights: [pane(53.15, 53.92, 2.68, 3.28), pane(54.52, 56.9, 2.68, 3.28)]});
  pui(K, {...low, t0: 0, t1: K.len, doors: [{t: w, w: 0.98, y: 2.1, top: 2.42, c: C.ink, frame: C.white, glass: true}], lights: [pane(w - 0.45, w + 0.45, 2.68, 3.28)]});
  pui(S, {...low, t0: at, t1: L, doors: [door(10.8, 0.85, 2.15, 2.42, C.ink, C.ink)], lights: [pane(1.6, 3.85, 0.65, 2.4), pane(4.6, 6.9, 0.65, 2.4), pane(1.75, 3.7, 2.68, 3.28), pane(4.65, 6.75, 2.68, 3.28), pane(7.3, 9.35, 2.68, 3.28), pane(9.9, 10.55, 2.68, 3.28)]});
  F.wall(rect(t0, F.len, fy, foot), [], C.ink); S.wall(rect(0, L, fy, foot), [], C.ink); F.tris([[k, fy, 0], [F.len, fy, -at], [F.len, fy, 0]], C.ink);
  F.box(t0, k - 0.1, 2.5, 2.6, 0, 0.12, C.white); S.box(at + 0.1, 9.75, 2.5, 2.6, 0, 0.12, C.white); K.box(0.12, K.len - 0.12, 2.5, 2.6, 0, 0.12, C.white);
  sweep(b, [P(t0), END, S2], [[0, 4.12], [0.1, 4.14], [0.14, 4.24], [0, 4.28]], C.ink);
}
