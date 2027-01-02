import type {BuildingTools} from './cultural-builders';
import {Front, openShop, outline, rect, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';
import {balcony, bracket, brickHead, cornice, course, dormer, doorHole, drawCells, fan, flat, ledge, mansard, pui, rowPlan, sash, sill, stairDoor, sweep, type Cell, type Dormer, type Pui, type SashOpts} from './shop-row-kit';

/**
 * Kinkerstraat 2-30 (16 BAG panden, 1888-1894), from the Da Costastraat to the Bilderdijkkade.
 *
 * Read off Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto the street line, each taken from straight before its stretch:
 * recording_2025-06-30_05-16-46_00512 (30-24), _00515 (24-20), _00517 (20-12), _00520 (12-8), _00523 (8-6), _00525 (4-2), _00507 (west
 * corner), _00530 (east corner); recording_2025-07-03_10-58-37_00905 (Da Costastraat side), _00391 (Bilderdijkkade side); shop fronts of
 * 26-30: b_20241129_0829_Track01_Sphere_00541. Heights below are photo heights; the pavement stands at 0.55 in them (`y`).
 *  - 30: brown brick, flat brick heads, a corner cut off with three balconies and a slate spire; white shop front round the corner.
 *  - 28: brick painted black, white keystones. 26: brown brick, arched windows on scalloped sills, a dwelling on the ground.
 *  - 24-22: a taller pair under one cornice "ANNO 1888", four rows of windows, two stair porches under a pointed brick arch.
 *  - 20-6: eleven houses of one design, two windows each, white courses, sills and lintel fans (14 and 16 in bare stone), a mansard with a
 *    white dormer per house; 12-8 share a carved timber shop front.
 *  - 4: a brick gable with one attic window. 2: painted white on the ground, two blind window columns, round the corner to the canal.
 * Outline: BAG. Deck heights: 3DBAG. The court has no public view: plain windows, inferred.
 */
const C = {
  brick: 'brick', warm: 'ochre', black: 'greyBrick', head: 'pink', stone: 'stone', bare: 'sandstone', frame: 'frame', tile: 'slate', deck: 'concrete',
  ink: 'bronze', wood: 'copper', wine: 'red', door: 'green', white: 'blue', step: 'gold',
} as const satisfies Record<string, Col>;

const G = 0.55, y = (v: number) => v - G;
const P = rowPlan([-34.52, 24.09], [42.41, -7.99]), W = 83.35;
/** The street line from the Da Costastraat side round to the canal side. */
const WEST: P2[] = [P(-1.62, -13.3), P(-1.55, -1.54), P(0)], EAST: P2[] = [P(W), P(84.44, -1.72), P(81.06, -9.93)];

interface House {
  t0: number; t1: number; wall: Col; /** foot of the brick, foot and top of the cornice */ foot: number; frieze: number; top: number;
  w: number; at: number[]; rows: [number, number][]; rise?: number; kind: 'fan' | 'brick' | 'key'; trim?: Col; dormers?: [number, Dormer][]; sash?: SashOpts;
}
const ROWS: [number, number][] = [[5.52, 7.33], [8.38, 10.13], [11.22, 12.95]];
const row = (t0: number, t1: number, a: number, e: number, crown: Dormer['crown'], more: Partial<House> = {}): House =>
  ({t0, t1, wall: C.brick, foot: 5.1, frieze: 13.7, top: 15.1, w: 1.16, at: [a, e], rows: ROWS, kind: 'fan', trim: C.stone, dormers: [[(t0 + t1) / 2, {crown}]], ...more});
const HOUSES: House[] = [
  {t0: 0, t1: 5.12, wall: C.warm, foot: 4.35, frieze: 13.3, top: 14.55, w: 1.28, at: [2.0, 3.98], rows: [[4.8, 6.85], [7.75, 9.8], [10.75, 12.78]], kind: 'brick'},
  {t0: 5.12, t1: 11.2, wall: C.black, foot: 4.35, frieze: 13.25, top: 14.5, w: 1.28, at: [6.25, 8.1, 9.93], rows: [[4.8, 6.85], [7.75, 9.8], [10.75, 12.78]], kind: 'key', dormers: [[8.05, {w: 1.55, h: 1.35, crown: 'pediment'}]]},
  {t0: 11.2, t1: 15.32, wall: C.brick, foot: 4.35, frieze: 13.45, top: 14.6, w: 1.28, at: [12.33, 14.1], rows: [[4.95, 7.0], [7.95, 9.98], [10.9, 12.88]], rise: 0.14, kind: 'key', dormers: [[13.35, {w: 1.3, h: 1.1, crown: 'pediment'}]]},
  {t0: 15.32, t1: 21.25, wall: C.brick, foot: 3.66, frieze: 14.85, top: 16.3, w: 1.12, at: [16.6, 18.32, 20.02], rows: [[3.8, 5.92], [6.62, 8.7], [9.42, 11.5], [12.22, 14.28]], rise: 0.12, kind: 'brick', dormers: [[18.35, {w: 1.6, h: 1.25, crown: 'arch', depth: 2.4}]]},
  {t0: 21.25, t1: 27.0, wall: C.brick, foot: 3.66, frieze: 14.85, top: 16.3, w: 1.16, at: [22.4, 24.08, 25.77], rows: [[3.7, 5.88], [6.62, 8.68], [9.42, 11.5], [12.22, 14.25]], rise: 0.1, kind: 'brick', dormers: [[24.12, {w: 1.6, h: 1.25, crown: 'arch', depth: 2.4}]]},
  row(27.0, 30.95, 28.27, 29.98, 'crest', {wall: C.warm}),
  row(30.95, 34.85, 32.05, 33.77, 'crest', {wall: C.warm, rise: 0.15}),
  row(34.85, 38.65, 35.9, 37.62, 'crest', {wall: C.warm, rise: 0.15, trim: C.bare}),
  row(38.65, 42.7, 39.77, 41.5, 'crest', {wall: C.warm, trim: C.bare}),
  row(42.7, 46.65, 43.85, 45.55, 'pediment', {rise: 0.1}),
  row(46.65, 50.35, 47.68, 49.4, 'pediment', {rise: 0.1}),
  row(50.35, 54.4, 51.55, 53.25, 'pediment', {rise: 0.1}),
  row(54.4, 58.25, 55.4, 57.12, 'crest'),
  row(58.25, 62.2, 59.42, 61.1, 'crest', {rise: 0.15}),
  row(62.2, 66.2, 63.28, 65.0, 'crest', {rise: 0.15}),
  row(66.2, 70.05, 67.12, 68.83, 'crest'),
  {t0: 70.05, t1: 74.98, wall: C.brick, foot: 5.15, frieze: 13.98, top: 14.12, w: 1.18, at: [70.88, 72.53, 74.17], rows: [[5.5, 7.55], [8.42, 10.45], [11.35, 13.4]], kind: 'fan', trim: C.stone},
  {t0: 74.98, t1: W, wall: C.brick, foot: 5.42, frieze: 14.0, top: 15.1, w: 1.18, at: [76.02, 77.68], rows: [[5.55, 7.62], [8.45, 10.5], [11.38, 13.4]], kind: 'fan', trim: C.stone},
];
const holesOf = (h: House): Hole[] => h.rows.flatMap(([a, e]) => h.at.map((t): Hole => ({t, w: h.w, y0: y(a), y1: y(e), rise: h.rise, seg: 6})));

/** Lintels, sills and stone courses round a house's openings. */
function dress(F: Front, h: Pick<House, 'kind' | 'trim' | 'rows' | 'wall'>, t0: number, t1: number, holes: Hole[]) {
  for (const q of holes) {
    if (h.kind === 'fan') { fan(F, q, h.trim!); sill(F, q, h.trim!, {over: 0.12, th: 0.1, teeth: 2}); }
    else if (h.kind === 'brick') { brickHead(F, q, C.head, 0.32); sill(F, q, C.frame); }
    else {
      brickHead(F, q, h.wall === C.black ? C.black : C.head, 0.32);
      F.box(q.t - 0.1, q.t + 0.1, q.y1 + 0.02, q.y1 + 0.42, 0, 0.14, C.stone); if (h.wall === C.black) F.box(q.t - 0.14, q.t + 0.14, q.y1 + 0.28, q.y1 + 0.44, 0, 0.18, C.stone);
      sill(F, q, C.stone, h.wall === C.black ? {} : {over: 0.1, th: 0.14, teeth: 5});
    }
  }
  if (h.kind !== 'fan') return;
  for (const [a, e] of h.rows) {
    const s = y(a), top = y(e), mid = top - 0.56;
    course(F, t0, t1, {y0: s - 0.17, y1: s - 0.01, c: h.trim!}, holes); course(F, t0, t1, {y0: mid - 0.07, y1: mid + 0.07, c: h.trim!}, holes, 0.02);
    course(F, t0, t1, {y0: top + 0.08, y1: top + 0.23, c: h.trim!}, holes.map(q => ({...q, y1: q.y1 + 0.5})), 0.16);
  }
}

export function buildKinkerstraat2_30(_w: number, _d: number, b: BuildingTools) {
  shell(b);
  const F = new Front(b, P(0), P(W));
  for (const [i, h] of HOUSES.entries()) house(F, h, i);
  porches(F);
  gable(F);
  shops(F);
  cafe(F);
  westCorner(b);
  eastCorner(b);
  // the three cornices that turn a corner or run on over a pair of houses
  cornice(b, [...WEST, P(5.12)], y(13.3), y(14.55), C.stone); cornice(b, [P(5.12), P(11.2)], y(13.25), y(14.5), C.stone); cornice(b, [P(11.2), P(15.32)], y(13.45), y(14.6), C.stone);
  cornice(b, [P(15.3), P(27.0)], y(14.85), y(16.3), C.stone, 0.5); cornice(b, [P(27.0), P(70.05)], y(13.7), y(15.1), C.stone, 0.5); cornice(b, [P(74.98), ...EAST], y(14.0), y(15.1), C.stone, 0.5);
}

// ---- roofs, court ------------------------------------------------------------------------------------------------------------------------
function shell(b: BuildingTools) {
  const col = {tile: C.tile, deck: C.deck, wall: C.brick}, run = 1.55, cells: Cell[] = [];
  const add = (street: P2[], rest: [number, number][], eave: number, deck: number, r = run) => { cells.push(...mansard(street, rest.map(p => P(...p)), eave, deck, r, col)); ledge(b, street, eave, deck, r, C.stone); };
  add([...WEST, P(5.12)], [[5.37, -13.24]], y(14.5), 15.8);
  add([P(5.12), P(11.2)], [[11.56, -11.02], [11.6, -13.1], [5.37, -13.24]], y(14.45), 15.8);
  add([P(11.2), P(15.32)], [[15.95, -14.63], [13.94, -14.66], [13.73, -10.94], [11.56, -11.02]], y(14.55), 15.3);
  cells.push(flat([P(15.32), P(21.25), P(21.79, -14.73), P(15.95, -14.63)], y(16.25), C.deck, C.brick), flat([P(21.25), P(27.0), P(27.36, -12.01), P(27.22, -14.64), P(21.79, -14.73)], y(16.25), C.deck, C.brick));
  const B: [number, [number, number][]][] = [
    [30.95, [[31.25, -14.42], [29.05, -14.44], [28.98, -11.96], [27.36, -12.01]]], [34.85, [[35.01, -13.18], [33.11, -13.28], [33.12, -14.41], [31.25, -14.42]]],
    [38.65, [[38.58, -14.29], [35.01, -13.18]]], [42.7, [[42.69, -11.83], [38.58, -14.29]]], [46.65, [[46.8, -14.22], [44.61, -14.24], [44.55, -11.73], [42.69, -11.83]]],
    [50.35, [[50.51, -11.71], [48.78, -11.77], [48.82, -14.2], [46.8, -14.22]]], [54.4, [[54.37, -14.02], [50.51, -11.71]]], [58.25, [[58.34, -13.94], [54.37, -14.02]]], [62.2, [[62.41, -13.86], [58.34, -13.94]]],
    [70.05, [[70.1, -11.23], [66.02, -11.42], [64.05, -11.41], [62.41, -13.86]]]];
  let s = 27.0; for (const [e, rest] of B) { cells.push(...mansard([P(s), P(e)], rest.map(p => P(...p)), y(15.05), 17.0, run, col)); s = e; }
  ledge(b, [P(27.0), P(70.05)], y(15.05), 17.0, run, C.stone);
  // the saddle behind the gable of no. 4
  const R = 72.52, u = [P(1)[0] - P(0)[0], P(1)[1] - P(0)[1]], o = P(R), h = (p: P2) => y(17.35) - 1.03 * Math.abs((p[0] - o[0]) * u[0] + (p[1] - o[1]) * u[1]);
  cells.push({ring: [P(70.05), P(R), P(R, -7.7), P(72.23, -7.72), P(72.28, -11.14), P(70.1, -11.23)], h, roof: C.tile, wall: C.brick}, {ring: [P(R), P(74.98), P(75.03, -7.55), P(R, -7.7)], h, roof: C.tile, wall: C.brick});
  add([P(74.98), ...EAST], [[79.29, -9.09], [75.02, -9.19], [75.03, -7.55]], y(15.05), 16.8);
  // low rooms in the court
  for (const [ring, top] of [[[[16.0, -14.64], [20.6, -14.72], [20.62, -19.99], [16.1, -20.02]], 3.2], [[[35.02, -13.2], [38.58, -14.29], [38.65, -17.46], [37.77, -18.36], [35.06, -18.39]], 3.2], [[[38.58, -14.29], [42.69, -11.83], [42.87, -19.85], [38.7, -19.88]], 2.8], [[[50.51, -11.71], [54.37, -14.02], [54.42, -17.52], [50.57, -17.59]], 2.6]] as [[number, number][], number][])
    cells.push(flat(ring.map(p => P(...p)), top, C.deck, C.brick, true));
  const line = [...WEST, ...EAST]; drawCells(b, cells, line.slice(1).map((q, i) => [line[i], q]), {rows: [[1.0, 2.8], [4.4, 6.3], [7.3, 9.2], [10.2, 12.0]], frame: C.frame});
}

// ---- a house over its shop -----------------------------------------------------------------------------------------------------------------
function house(F: Front, h: House, i: number) {
  const holes = holesOf(h).filter(q => !((i === 3 || i === 4) && q.y0 < 4 && q.t === h.at[2])), extra: Hole[] = i === 3 || i === 4 ? LANCETS(h.at[2]) : i === 17 ? BLIND : [];
  F.wall(rect(h.t0, h.t1, y(h.foot), y(h.top) - 0.05), [...holes, ...extra], h.wall, 0, 0.2);
  const bars = (q: number): [number, number] => i < 3 ? [1, i === 2 ? 0 : 1] : i === 4 && q < 6 ? [1, 0] : [0, 0];
  holes.forEach((q, k) => sash(F, q, {split: i < 5 ? 0.68 : 0.62, bars: i === 0 && k % 2 ? [0, 0] : bars(k)}));
  if (i === 17) for (const q of BLIND) { F.patch(q.t - q.w / 2, q.t + q.w / 2, q.y0, q.y1, -0.06, C.white); }
  dress(F, h, h.t0, h.t1, [...holes, ...(i === 17 ? BLIND : [])]);
  for (const [t, d] of h.dormers ?? []) dormer(F, t, y(h.top) - 0.02, {cap: C.deck, ...d});
  // brackets on the frieze at the party walls, white downpipes, wall anchors
  if (i >= 5 && i <= 15) { const m = (h.t0 + h.t1) / 2; for (const t of i >= 9 && i <= 11 ? [h.t0 + 0.32, h.t1 - 0.32] : [h.t0 + 0.2, m, h.t1 - 0.2]) bracket(F, t, y(13.85), y(14.72), C.stone, 0.2, 0.3); }
  if (i === 3 || i === 4) for (const [, e] of h.rows) for (const t of [h.t0 + 0.32, (h.at[0] + h.at[1]) / 2, (h.at[1] + h.at[2]) / 2, h.t1 - 0.35]) F.box(t - 0.04, t + 0.04, y(e) + 0.12, y(e) + 0.5, 0, 0.06, C.ink);
  if (i >= 5 && i <= 17 && i !== 16) for (const [, e] of h.rows) for (const t of [h.t0 + 0.28, h.t1 - 0.28]) F.box(t - 0.035, t + 0.035, y(e) + 0.38, y(e) + 0.68, 0, 0.09, C.ink);
  if ([1, 3, 4, 7, 11].includes(i)) { const t = i === 1 ? h.t0 : h.t1 - 0.06; F.box(t - 0.05, t + 0.05, y(h.foot), y(h.frieze), 0.02, 0.12, i === 1 ? C.ink : C.frame); }
 
}
const BLIND: Hole[] = ([[5.55, 7.62], [8.45, 10.5], [11.38, 13.4]] as [number, number][]).flatMap(([a, e]) => [79.85, 82.3].map((t): Hole => ({t, w: 1.14, y0: y(a), y1: y(e)})));

/** Three slits under a pointed arch over each stair porch of 22 and 24. */
function LANCETS(t: number): Hole[] { return [-0.33, 0, 0.33].map((k): Hole => ({t: t + k, w: 0.2, y0: y(4.15), y1: y(k ? 5.0 : 5.12), rise: 0.1, seg: 4})); }
function porches(F: Front) {
  for (const t of [20.02, 25.72]) {
    for (const h of LANCETS(t)) F.face(outline(h), [], -0.17, 'dark');
    for (const k of [-1, 1]) { const p: P2[] = [[t + k * 0.62, y(5.0)], [t + k * 0.84, y(4.88)], [t, y(5.8)], [t, y(5.52)]]; F.slab(k > 0 ? p : p.reverse(), 0, 0.06, C.head); }
    F.box(t - 0.78, t + 0.78, y(3.93), y(4.08), 0, 0.16, C.frame); for (const k of [-1, 1]) F.run([[0, y(3.62)], [0.05, y(3.62)], [0.13, y(3.93)], [0, y(3.93)]], t + k * 0.72 - 0.06, t + k * 0.72 + 0.06, C.frame);
  }
  strokeLetters(F, 'ANNO', 18.2, y(15.27), 0.12, 0.3, C.ink, 0.95); strokeLetters(F, '1888', 24.05, y(15.27), 0.12, 0.3, C.ink, 0.95);
  // garlands between the two inscriptions
  for (const t of [16.5, 19.95, 22.35, 25.8]) { F.box(t - 0.5, t + 0.5, y(15.14), y(15.4), 0.05, 0.1, C.stone); F.box(t - 0.3, t + 0.3, y(15.08), y(15.32), 0.05, 0.14, C.stone); }
  for (const t of [15.6, 17.4, 19.0, 20.9, 21.5, 23.2, 24.95, 26.7]) F.box(t - 0.13, t + 0.13, y(15.05), y(15.5), 0.05, 0.13, C.stone);
}

/** The brick gable of no. 4 with its attic window. */
function gable(F: Front) {
  const win: Hole = {t: 72.53, w: 1.12, y0: y(14.2), y1: y(15.65)}, c = 72.52;
  const ring: P2[] = [[70.05, y(14.07)], [74.98, y(14.07)], [74.98, y(15.05)], [74.5, y(15.05)], [73.95, y(15.55)], [73.75, y(16.1)], [73.55, y(16.12)], [c + 0.42, y(17.25)], [c + 0.3, y(17.52)], [c - 0.3, y(17.52)], [c - 0.42, y(17.25)], [71.5, y(16.12)], [71.3, y(16.1)], [71.1, y(15.55)], [70.55, y(15.05)], [70.05, y(15.05)]];
  F.slab(ring, -0.3, 0, C.brick, [outline(win)]);
  sash(F, win, {split: 0, bars: [1, 0]}); fan(F, win, C.stone, {th: 0.24, lean: 0.06, out: 0.08}); F.box(win.t - 0.62, win.t + 0.62, win.y0 - 0.08, win.y0, 0, 0.14, C.stone);
  // stone caps on the shoulders and the top, brick coping between
  const cope = (p: P2, q: P2, col: Col) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n: P2 = [-(q[1] - p[1]) / L * 0.1, (q[0] - p[0]) / L * 0.1]; const r: P2[] = [p, q, [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]]; F.prism(r, -0.36, 0.08, col); };
  for (const k of [-1, 1]) { const at = (d: number, v: number): P2 => [c + k * d, y(v)], put = (p: P2, q: P2, col: Col) => k < 0 ? cope(p, q, col) : cope(q, p, col); put(at(1.95, 15.05), at(1.42, 15.55), C.head); put(at(1.42, 15.55), at(1.24, 16.1), C.head); put(at(1.02, 16.12), at(0.42, 17.25), C.head); }
  F.box(c - 1.42, c - 1.0, y(16.08), y(16.2), -0.36, 0.1, C.bare); F.box(c + 1.0, c + 1.42, y(16.08), y(16.2), -0.36, 0.1, C.bare); F.box(c - 0.36, c + 0.36, y(17.5), y(17.64), -0.36, 0.1, C.bare); F.box(70.05, 70.6, y(15.02), y(15.14), -0.36, 0.08, C.bare); F.box(74.45, 74.98, y(15.02), y(15.14), -0.36, 0.08, C.bare);
  F.box(c - 0.06, c + 0.06, y(16.75), y(16.95), 0, 0.75, C.ink);
}

// ---- ground floor -----------------------------------------------------------------------------------------------------------------------------
function shops(F: Front) {
  const T = y(5.1), S: Pui[] = [
    {t0: 0, t1: 5.12, top: y(4.35), c: C.white, head: 3.1, bays: [[0.2, 3.65]], doors: [{t: 4.42, w: 0.92, y: 2.2, top: 2.65, c: C.door}], piers: [0.1, 3.82, 5.02], pierW: 0.2, board: C.black},
    {t0: 5.12, t1: 11.2, top: y(4.35), c: C.white, head: 3.0, bays: [[6.62, 9.6]], doors: [{t: 5.85, w: 0.9, y: 2.2, top: 2.85, c: C.ink}, {t: 10.3, w: 0.85, y: 2.2, top: 2.85, c: C.frame, glass: true}], piers: [5.24, 6.46, 9.74, 11.05], pierW: 0.24},
    {t0: 11.2, t1: 15.32, top: y(4.35), c: C.white, lights: [{t: 12.68, w: 2.2, y0: 0.75, y1: 3.2}], doors: [{t: 14.42, w: 0.95, y: 2.2, top: 3.1, c: C.frame, glass: true}], head: 3.2, piers: [11.32, 15.2], board: C.black},
    {t0: 15.32, t1: 21.25, top: y(3.66), c: C.ink, bays: [[15.62, 18.95]], head: 2.85, doors: [{t: 20.02, w: 1.42, y: 2.3, top: 3.0, c: C.ink, frame: C.ink, depth: 0.6}], trim: false, board: false},
    {t0: 21.25, t1: 27.0, top: y(3.66), c: C.ink, bays: [[21.5, 24.75]], head: 2.85, doors: [{t: 25.72, w: 1.42, y: 2.3, top: 3.0, c: C.ink, frame: C.ink, depth: 0.6}], trim: false, board: false},
    {t0: 27.0, t1: 30.95, top: T, c: C.ink, bays: [[27.25, 29.8]], doors: [{t: 30.4, w: 0.9, y: 2.2, top: 3.2, c: C.ink, frame: C.ink}], piers: [27.12], board: C.black},
    {t0: 30.95, t1: 34.85, top: T, c: C.ink, bays: [[32.3, 34.6]], doors: [{t: 31.65, w: 0.88, y: 2.2, top: 3.2, c: C.wood, frame: C.wood, glass: true}], piers: [31.05, 34.72], board: C.black},
    {t0: 34.85, t1: 38.65, top: T, c: C.ink, bays: [[36.1, 38.4]], doors: [{t: 35.48, w: 0.88, y: 2.2, top: 3.2, c: C.ink, frame: C.ink}], piers: [34.97, 38.52]},
    {t0: 38.65, t1: 42.7, top: T, c: C.ink, bays: [[40.15, 42.45]], doors: [{t: 39.5, w: 0.9, y: 2.2, top: 3.2, c: C.ink}], piers: [38.77, 42.57]},
    {t0: 42.7, t1: 46.65, top: T, c: C.wood, bays: [[43.15, 45.42]], doors: [{t: 45.92, w: 0.72, y: 2.35, top: 3.45, c: C.wood, frame: C.wood}], piers: [42.88], pierW: 0.36, plinth: C.black},
    {t0: 46.65, t1: 50.35, top: T, c: C.wood, bays: [[47.8, 50.05]], doors: [{t: 47.27, w: 0.72, y: 2.35, top: 3.45, c: C.wood, frame: C.wood}], piers: [], plinth: C.black},
    {t0: 50.35, t1: 54.4, top: T, c: C.wood, bays: [[50.8, 53.12]], doors: [{t: 53.68, w: 0.78, y: 2.35, top: 3.45, c: C.wood, frame: C.wood}], piers: [54.22], pierW: 0.32, plinth: C.black},
    {t0: 54.4, t1: 58.25, top: T, c: C.ink, bays: [[54.85, 56.72]], doors: [{t: 57.5, w: 0.95, y: 2.2, top: 3.2, c: C.ink, frame: C.ink}], piers: [54.65, 56.88, 58.13]},
    {t0: 58.25, t1: 62.2, top: T, c: C.ink, bays: [[58.45, 61.42]], doors: [{t: 61.85, w: 0.64, y: 2.3, top: 3.3, c: C.ink, frame: C.ink}], piers: [58.35], pierW: 0.2},
    {t0: 62.2, t1: 66.2, top: T, c: C.ink, bays: [[62.55, 65.95]], piers: [62.38, 66.08], pierW: 0.24},
    {t0: 66.2, t1: 70.05, top: T, c: C.wine, bays: [[67.75, 69.8]], doors: [{t: 67.0, w: 0.95, y: 2.2, top: 3.3, c: C.ink, frame: C.wine}], piers: [66.32, 67.6, 69.93], pierW: 0.22},
    {t0: 70.05, t1: 74.98, top: y(5.15), c: C.white, bays: [[71.55, 74.6]], doors: [{t: 70.88, w: 0.9, y: 2.3, top: 3.4, c: C.ink}], piers: [70.22, 74.8], pierW: 0.3},
  ];
  S.forEach(g => pui(F, {nameOnBoard: true, ...g, frame: C.frame}));
  for (const [a, e] of [[43.15, 45.42], [47.8, 50.05], [50.8, 53.12]]) for (const t of [a - 0.05, e + 0.05]) F.column(t, 0.09, 0.5, y(4.25), 0.07, C.wood, 6);
  // the big fluted pilasters of the timber fronts stand across the party walls, with their carved consoles
  for (const t of [46.65, 50.35]) { F.box(t - 0.27, t + 0.27, 0, 0.6, 0, 0.24, C.black); F.box(t - 0.23, t + 0.23, 0.6, y(4.2), 0, 0.16, C.wood); for (const k of [-0.13, 0, 0.13]) F.box(t + k - 0.03, t + k + 0.03, 0.75, y(4.05), 0.16, 0.21, C.wood); F.box(t - 0.3, t + 0.3, y(4.2), y(4.38), 0, 0.26, C.wood); F.box(t - 0.27, t + 0.27, y(1.98), y(2.12), 0, 0.22, C.wood); F.run([[0, y(4.38)], [0.12, y(4.38)], [0.16, y(4.6)], [0.3, y(4.82)], [0, y(4.82)]], t - 0.2, t + 0.2, C.wood); }
  F.dentils(42.75, 54.35, y(4.62), y(4.74), 0.28, 0.5, 0.12, C.wood);
  // small arched lights over the shop window of 20, awning cloths over 18 and 20 belong to the tenants
  F.slab(rect(27.4, 30.0, y(3.98), y(4.42)), 0, 0.11, C.wood, Array.from({length: 6}, (_, k) => outline({t: 27.65 + k * 0.42, w: 0.3, y0: y(4.04), y1: y(4.36), rise: 0.15, seg: 4}))); for (let k = 0; k < 6; k++) F.patch(27.5 + k * 0.42, 27.8 + k * 0.42, y(4.03), y(4.37), 0.092, C.ink);
}
/** The white-painted café of no. 2 on the Kinkerstraat. */
function cafe(F: Front) {
  const top = y(5.42), big: Hole = {t: 76.6, w: 2.05, y0: y(2.7), y1: y(4.75), rise: 0.14, seg: 6}, low: Hole = {t: 76.6, w: 1.9, y0: y(0.7), y1: y(1.7), rise: 0.1, seg: 4}, bay = [79.25, 82.55] as const;
  F.face(rect(74.98, W, 0, top), [outline(big), outline(low), rect(bay[0], bay[1], 0.1, 2.75)], 0, C.white); for (const h of [big, low]) { F.rim(outline(h), -0.2, 0, C.white, true); sash(F, h, {split: h === big ? 0.42 : 0, bars: [1, 1]}); }
  openShop(F, bay[0], bay[1], [0.1, 2.75], C.white, 3.2, {signs: {main: {y0: y(3.68), y1: y(4.75), outM: 0.07, mount: 'letters'}}}); // the name on the bare board over the window
  F.box(79.3, 82.35, y(3.68), y(4.75), 0, 0.07, C.bare); sill(F, big, C.white);
}

// ---- the two corners ---------------------------------------------------------------------------------------------------------------------------
function westCorner(b: BuildingTools) {
  const side = new Front(b, WEST[0], WEST[1]), cut = new Front(b, WEST[1], WEST[2]), top = y(14.5), rows: [number, number][] = [[4.62, 6.68], [7.62, 9.65], [10.55, 12.62]];
  const win = rows.flatMap(([a, e]) => [1.5, 3.52, 5.55, 7.6, 9.65].map((t): Hole => ({t, w: 1.24, y0: y(a), y1: y(e)})));
  side.wall(rect(0, side.len, y(4.05), top), win, C.warm, 0, 0.2); win.forEach(q => { sash(side, q, {split: 0.68, bars: [1, 0]}); brickHead(side, q, C.head, 0.32); sill(side, q, C.frame); });
  // the dwelling's ground floor painted black, the shop front beyond it
  const lights = [2.2, 4.3, 6.32].map((t): Hole => ({t, w: 1.24, y0: y(1.15), y1: y(3.5)})), d = {t: 0.52, w: 0.9, y: 2.2, top: 2.85, c: C.ink, frame: C.ink}, dh = doorHole(d);
  side.wall(rect(0, 7.8, 0, y(4.05)), [...lights, dh], C.black, 0, 0.2); lights.forEach(q => { sash(side, q, {split: 0.6, bars: [1, 0]}); sill(side, q, C.frame); }); stairDoor(side, d);
  pui(side, {t0: 7.8, t1: side.len, top: y(4.05), c: C.white, bays: [[8.05, side.len - 0.35]], head: 2.95, piers: [7.92, side.len - 0.14], pierW: 0.22, board: false, bayDepth: 1.5});
  side.box(6.55, 6.65, y(4.05), y(13.3), 0.02, 0.12, C.frame);
  dormer(side, 3.5, y(14.53), {w: 1.35, h: 1.1, glass: [0.8, 0.82], crown: 'flat', cap: C.deck});
  // the cut corner: glazed doors with balconies, the shop's double door
  const m = cut.len / 2, doors = [[4.42, 6.75], [7.42, 9.72], [10.55, 12.72]].map(([a, e]): Hole => ({t: m, w: 1.4, y0: y(a), y1: y(e)}));
  cut.wall(rect(0, cut.len, y(4.35), top), doors, C.warm, 0, 0.2); doors.forEach(q => { sash(cut, q, {split: 0.72, bars: [1, 0]}); brickHead(cut, q, C.head, 0.3); });
  const door = {t: m, w: 1.36, y: 2.45, top: 3.1, c: C.frame, glass: true}; cut.wall(rect(0, cut.len, 0, y(4.35)), [doorHole(door)], C.white, 0, 0.2); stairDoor(cut, door); cut.box(m - 0.03, m + 0.03, 0.2, 2.45, -0.2, -0.11, C.frame);
  for (const t of [0.2, cut.len - 0.2]) cut.run([[0, y(2.9)], [0.08, y(2.95)], [0.14, y(3.5)], [0.42, y(3.95)], [0.42, y(4.1)], [0, y(4.1)]], t - 0.12, t + 0.12, C.white);
  for (const v of [4.35, 7.35, 10.48]) balcony(cut, 0.12, cut.len - 0.12, y(v), v < 5 ? 0.45 : 0.75, C.stone, C.ink, v < 5 ? 0.75 : 0.95);
  // the dormer with its slate spire
  dormer(cut, m, y(14.53), {w: 1.5, h: 1.15, glass: [0.85, 0.88], crown: 'flat', depth: 1.7, cap: C.tile});
  const z = y(16.1), r = 0.62, apex = y(18.9), base = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([t, o]) => cut.at(m + t, -0.9 + o));
  for (let i = 0; i < 4; i++) { const f = new Front(b, base[(i + 1) % 4], base[i]); f.tris([[0, z, 0], [f.len, z, 0], [f.len / 2, apex, -r]], C.tile); }
  sweep(b, [WEST[1], WEST[2]], [[0, y(4.08)], [0.2, y(4.12)], [0.24, y(4.3)], [0, y(4.35)]], C.white);
}
function eastCorner(b: BuildingTools) {
  const cut = new Front(b, EAST[0], EAST[1]), side = new Front(b, EAST[1], EAST[2]), top = y(15.05), foot = y(5.3), kind = {kind: 'fan', trim: C.stone, wall: C.brick} as const;
  const rows: [number, number][] = [[5.42, 7.4], [8.3, 10.32], [11.2, 13.22]], win = rows.flatMap(([a, e]) => [1.4, 2.95, 4.72, 6.27, 7.95].map((t): Hole => ({t, w: 1.14, y0: y(a), y1: y(e)})));
  side.wall(rect(0, side.len, foot, top), win, C.brick, 0, 0.2); win.forEach(q => sash(side, q, {split: 0.64})); dress(side, {...kind, rows}, 0, side.len, win);
  const panes: Hole[] = [{t: 1.45, w: 1.45, y0: y(1.35), y1: y(3.0)}, {t: 3.1, w: 1.45, y0: y(1.35), y1: y(3.0)}, {t: 5.55, w: 0.95, y0: y(1.3), y1: y(4.5), rise: 0.08, seg: 4}], porch: Hole = {t: 8.05, w: 0.95, y0: 0.1, y1: y(4.35), rise: 0.42, seg: 8}, sideDoor = {t: 6.62, w: 0.95, y: 2.3, top: y(4.4), c: C.frame, frame: C.frame};
  side.wall(rect(0, 7.2, 0, foot), [...panes, doorHole(sideDoor)], C.white, 0, 0.2); panes.forEach((q, i) => sash(side, q, {split: i < 2 ? 0 : 0.5, bars: [i < 2 ? 1 : 0, 0]})); stairDoor(side, sideDoor); side.box(0.8, 3.85, y(3.4), y(4.55), 0, 0.07, C.bare);
  side.wall(rect(7.2, side.len, 0, foot), [porch], C.black, 0, 0.3); side.face(outline({...porch, rise: 0, y1: y(3.3)}), [], -0.3, C.ink); side.face(outline({...porch, y0: y(3.3)}), [], -0.29, 'glass'); side.box(porch.t - 0.47, porch.t + 0.47, y(3.26), y(3.36), -0.3, -0.2, C.ink); for (const k of [-0.22, 0.22]) side.box(porch.t + k - 0.16, porch.t + k + 0.16, 0.45, 2.45, -0.3, -0.25, C.ink);
  side.voussoirs(porch, C.stone, 3, 0.02, 0.3, 0.06); for (const [a, e] of [[1.6, 1.75], [2.55, 2.7], [3.45, 3.6]]) course(side, 7.2, side.len, {y0: y(a), y1: y(e), c: C.stone}, [porch]); side.box(porch.t - 0.6, porch.t + 0.6, 0, 0.24, -0.3, 0.2, C.step);
  dormer(side, 4.75, y(15.08), {crown: 'crest', cap: C.deck});
  const m = cut.len / 2, doors = [[5.0, 7.15], [7.95, 10.05], [10.85, 13.05]].map(([a, e]): Hole => ({t: m, w: 1.1, y0: y(a), y1: y(e)}));
  cut.wall(rect(0, cut.len, foot, top), doors.map(q => ({...q, y0: Math.max(foot + 0.001, q.y0)})), C.brick, 0, 0.2); doors.forEach(q => { sash(cut, q, {split: 0.72}); });
  dress(cut, {...kind, rows: rows}, 0, cut.len, doors);
  const door = {t: m, w: 1.1, y: 2.4, top: 3.0, c: C.frame, glass: true}; cut.wall(rect(0, cut.len, 0, foot), [doorHole(door)], C.white, 0, 0.2); stairDoor(cut, door);
  for (const v of [5.32, 7.85]) balcony(cut, 0.1, cut.len - 0.1, y(v), 0.85, C.stone, C.door, 1.0);
  dormer(cut, m, y(15.08), {w: 1.1, h: 0.95, glass: [0.6, 0.6], crown: 'flat', beam: false, cap: C.deck, depth: 1.4});
}
