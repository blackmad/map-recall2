import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {bracket, brickHead, coping, course, dormer, drawCells, flat, frontGable, ledge, mansard, pui, rowPlan, sash, sweep, type Cell, type Door, type Pui} from './shop-row-kit';

/**
 * Kinkerstraat 65-87 (10 BAG panden), from the Bilderdijkstraat corner westward.
 *
 * Read off Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto each wall, from straight before it: recording_2025-06-30_05-16-46_00464
 * (65-69), _00461 (69-73), _00458 (75-81), recording_2025-07-31_08-46-40_01723 (81-87), _01600 (Bilderdijkstraat side),
 * recording_2025-07-31_10-53-44_00485 (its cut corner), recording_2025-06-30_05-16-46_00450 and _00452 (the other side street). Heights are above the pavement.
 *  - 65, 67, 69: brick gables with segment-arched windows under white keystones, four storeys and an attic; 65 turns the corner with a
 *    stepped gable on the cut corner and a gable on the side street (its second side gable stands behind a tree: repeated).
 *  - 71-73: six axes with black sashes, tiled lunettes between white diamond stones, a deep cream cornice on carved brackets.
 *  - 75-87: seven three-window houses over tall white shop fronts, mosaic lunettes, a tiled frieze between brackets, slate mansard with
 *    white hoist dormers; the last house has a brick dormer through the cornice and painted-shut windows on its side street.
 * Outline: BAG. Roof shapes and heights: 3DBAG. The court has no public view: plain windows, inferred.
 */
const C = {
  brick: 'brick', grey: 'ochre', plum: 'greyBrick', warm: 'pink', stone: 'stone', cream: 'sandstone', frame: 'frame', black: 'dark', ink: 'bronze', white: 'blue',
  yellow: 'red', teal: 'green', tile: 'copper', lead: 'gold', slate: 'slate', deck: 'concrete', step: 'gold',
} as const satisfies Record<string, Col>;
const plan = rowPlan([27.59, -22.22], [-24.76, 2.22]);
/** Row plan point: s along the street from the Bilderdijkstraat, o out of the front wall. */
const P = (s: number, o = 0) => plan(s, o - 0.19 + 0.0015 * s);
const N1 = plan(-0.57, -12.24), W1 = plan(-1.09, -1.62), W2 = P(0.28), END = P(59.0), S2 = plan(59.39, -11.83), S3 = plan(59.45, -13.57), K1 = P(58.0), K2 = plan(59.03, -1.07);
const TOP = 13.95, SLOPE = 13.2, DECK = 16.7, RUN = 1.25, SHOP = 5.4;

export function buildKinkerstraat65_87(_w: number, _d: number, b: BuildingTools) {
  roofs(b); gables(b); wide(b); terrace(b); side(b);
}

// ---- roofs, court ------------------------------------------------------------------------------------------------------------------------------
/** A roof plane through its first three corners, given with their heights. */
function slope(pts: [P2, number][], roof: Col, wall: Col): Cell {
  const [[a, p], [c, q], [d, r]] = pts, ux = c[0] - a[0], uz = c[1] - a[1], vx = d[0] - a[0], vz = d[1] - a[1], D = ux * vz - uz * vx;
  return {ring: pts.map(x => x[0]), h: v => { const x = v[0] - a[0], z = v[1] - a[1], k = (x * vz - z * vx) / D, m = (ux * z - uz * x) / D; return p + k * (q - p) + m * (r - p); }, roof, wall};
}
function roofs(b: BuildingTools) {
  const R = plan, T = C.slate, cells: Cell[] = [];
  { // 65: a ridge along the row behind the front gable, a second over the back part, a valley between
    const h = 17.0, e = 13.4, f = P(3.35), j = R(3.35, -3.85), rw = R(-0.98, -3.85), re = R(6.53, -3.85), vw = R(-0.87, -6.2), ve = R(6.64, -6.2), qw = R(-0.73, -9.2), qe = R(6.77, -9.2), east = P(6.38);
    cells.push(slope([[W2, e], [f, h], [j, h]], T, C.brick), slope([[W1, e], [W2, e], [j, h]], T, C.brick), slope([[W1, e], [j, h], [rw, h]], T, C.brick), slope([[f, h], [east, e], [j, h]], T, C.brick), slope([[east, e], [re, h], [j, h]], T, C.brick),
      slope([[rw, h], [re, h], [ve, e], [vw, e]], T, C.brick), slope([[vw, e], [ve, e], [qe, h], [qw, h]], T, C.brick), slope([[qw, h], [qe, h], [R(6.89, -12.04), e], [N1, e]], T, C.brick));
  }
  const saddle = (s0: P2[], ridge: [P2, P2], s1: P2[], lo: number, hi: number, wall: Col) => cells.push(slope([[s0[0], lo], [ridge[0], hi], [ridge[1], hi], ...s0.slice(1).reverse().map((p): [P2, number] => [p, lo])], T, wall), slope([[ridge[0], hi], [s1[0], lo], [ridge[1], hi]], T, wall));
  // 67 and 69 run straight back from their gables
  cells.push(slope([[P(6.38), 14.9], [P(9.38), 18.2], [R(9.75, -13.68), 18.2], [R(6.97, -13.76), 14.9]], T, C.grey), slope([[P(9.38), 18.2], [P(12.39), 14.9], [R(9.75, -13.68), 18.2]], T, C.grey));
  cells[cells.length - 1].ring = [P(9.38), P(12.39), R(12.91, -13.62), R(9.75, -13.68)];
  saddle([P(12.39), R(12.91, -13.62)], [P(15.25), R(15.6, -13.56)], [P(18.1)], 15.4, 19.2, C.grey); cells[cells.length - 1].ring = [P(15.25), P(18.1), R(18.5, -13.6), R(15.6, -13.56)];
  // 71-73: two roofs running back, hipped behind the wide cornice
  for (const [a, m, e, a2, m2, e2] of [[18.1, 21.0, 23.93, 18.5, 21.4, 24.3], [23.93, 26.85, 29.8, 24.3, 27.2, 30.27]]) {
    const lo = 14.9, hi = 18.9, k = R(m + 0.07, -2.6), [ba, bm, be] = [R(a2, -13.6), R(m2, -13.7), R(e2, -13.79)];
    cells.push(slope([[P(a), lo], [P(e), lo], [k, hi]], T, C.plum), slope([[P(a), lo], [k, hi], [bm, hi], [ba, lo]], T, C.plum), slope([[k, hi], [P(e), lo], [be, lo], [bm, hi]], T, C.plum));
  }
  const back: P2[] = [R(55.2, -11.35), R(46.4, -11.15), R(42.44, -11.25), R(38.27, -11.5), R(33.99, -11.5), R(30.19, -11.5)], street = [P(29.8), END, S2], cols = {tile: C.slate, deck: C.deck, wall: C.brick};
  cells.push(...mansard(street, back, SLOPE, DECK, RUN, cols)); ledge(b, street, SLOPE, DECK, RUN, C.stone);
  cells.push(flat([...back].reverse().concat([S2, S3, R(55.26, -13.71), R(50.83, -13.85), R(46.51, -13.99), R(38.35, -13.54), R(30.27, -13.79)]), 13.9, C.deck, C.brick));
  cells.push(flat([R(18.5, -13.6), R(21.4, -13.7), R(24.3, -13.6), R(27.2, -13.7), R(30.27, -13.79), R(30.34, -16.42), R(30.55, -22.48), R(19.08, -22.86), R(18.86, -18.34)], 3.3, C.deck, C.plum, true));
  drawCells(b, cells, [[P(0), END], [N1, W1], [W1, W2], [END, S3]], {rows: [[1.0, 2.8], [5.0, 6.8], [7.8, 9.6], [10.7, 12.4]], frame: C.frame, above: true});
}

// ---- brick with arched windows --------------------------------------------------------------------------------------------------------------------
type Win = [t: number, w: number, y0: number, y1: number, tile?: number];
interface Look {wall: Col; bars?: [number, number]; frame?: Col; arch?: Col}
/** Wall with windows under header arches and white keystones; `tile` gives the crown of a tiled lunette over the window. */
function wall(F: Front, ring: P2[], wins: Win[], g: Look, extra: Hole[] = []) {
  const holes = wins.map(([t, w, y0, y1, up]): Hole => ({t, w, y0, y1: up ?? y1, rise: up ? Math.min(w * 0.45, up - y1 + 0.1) : 0.12, seg: up ? 8 : 4}));
  F.wall(ring, [...holes, ...extra], g.wall, 0, 0.18);
  holes.forEach((h, i) => {
    const up = wins[i][4], v = wins[i][3], q: Hole = up ? {...h, y1: v, rise: 0} : h; sash(F, q, {split: 0.63, bars: g.bars ?? [1, 0], frame: g.frame ?? C.frame});
    if (up) { F.face(outline({...h, y0: v}), [], -0.035, C.tile); zigzag(F, h, v); }
    brickHead(F, h, g.arch ?? C.warm, 0.26, 0.045); key(F, h.t, h.y1 + 0.02); F.box(h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, h.y0 - 0.08, h.y0, 0, 0.09, C.stone);
  });
}
const key = (F: Front, t: number, y: number, h = 0.32) => F.slab([[t - 0.08, y], [t + 0.08, y], [t + 0.12, y + h], [t - 0.12, y + h]], 0, 0.1, C.stone);
/** The laid pattern in a tiled lunette. */
function zigzag(F: Front, h: Hole, y0: number) {
  const n = 4, w = h.w * 0.7 / n, y = y0 + 0.07, d = Math.min(0.12, (h.y1 - y0) * 0.4);
  for (let k = 0; k < n; k++) { const a = h.t - h.w * 0.35 + k * w, m = a + w / 2, e = a + w; F.face([[a, y], [m, y + d], [e, y], [e, y + 0.06], [m, y + d + 0.06], [a, y + 0.06]], [], -0.002, C.cream); }
}
/** Iron wall anchors. */
const irons = (F: Front, ts: number[], ys: number[]) => { for (const t of ts) for (const y of ys) { F.box(t - 0.03, t + 0.03, y - 0.2, y + 0.2, 0, 0.05, C.ink); F.box(t - 0.1, t + 0.1, y - 0.02, y + 0.06, 0.012, 0.062, C.ink); } };
/** A brick gable from half-width/height pairs going up, with its attic window under a tiled arch and a slanting hoist beam. */
function gable(F: Front, c: number, half: P2[], g: Look, attic: Win, beam = true) {
  const ring: P2[] = [...half.map(([h, y]): P2 => [c + h, y]), ...[...half].reverse().map(([h, y]): P2 => [c - h, y])], [t, w, y0, y1, up] = attic, hole: Hole = {t, w, y0, y1: up ?? y1, rise: up ? w * 0.46 : 0.12, seg: 8}, q: Hole = up ? {...hole, y1, rise: 0} : hole;
  frontGable(F, ring, [hole], g.wall); sash(F, q, {split: 0.6, bars: [1, 0]}); F.box(t - w / 2 - 0.06, t + w / 2 + 0.06, y0 - 0.09, y0, 0, 0.1, C.stone);
  if (up) { F.face(outline({...hole, y0: y1}), [], -0.035, C.tile); brickHead(F, hole, C.warm, 0.3, 0.05); }
  const line = half.map(([h, y]): P2 => [c - h, y]).concat([...half].reverse().map(([h, y]): P2 => [c + h, y])).filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 0.02);
  for (let i = 1; i < line.length; i++) if (Math.abs(line[i][0] - line[i - 1][0]) > 0.02) coping(F, [line[i - 1], line[i]], C.lead, 0.07, 0.07);
  if (beam) F.prism([[t - 0.09, half[half.length - 1][1] - 0.95], [t + 0.09, half[half.length - 1][1] - 0.95], [t + 0.09, half[half.length - 1][1] - 0.7], [t - 0.09, half[half.length - 1][1] - 0.7]], 0, 1.15, C.stone);
}
/** White or dark rib in the brick beside a gable's foot. */
const band = (F: Front, a: number, e: number, y: number, holes: Hole[] = []) => course(F, a, e, {y0: y, y1: y + 0.12, c: C.warm, out: 0.05}, holes);

// ---- 65, 67, 69 -----------------------------------------------------------------------------------------------------------------------------------
const NECK: P2[] = [[2.62, 13.7], [2.2, 14.55], [1.75, 15.25], [1.3, 15.85], [1.22, 16.55], [0.58, 16.68], [0.5, 17.45]];
function gables(b: BuildingTools) {
  const F = new Front(b, P(0), END), foot = 5.0, G: Look = {wall: C.brick}, D: Look = {wall: C.grey};
  { // 65 with its cut corner and side street
    const rows: P2[] = [[5.3, 7.12], [8.0, 9.9], [10.75, 12.62]];
    wall(F, rect(0.28, 6.38, foot, 13.65), rows.flatMap(([a, e]) => [2.12, 4.68].map((t): Win => [t, 1.15, a, e])), G); gable(F, 3.35, [[2.62, 13.65], ...NECK], G, [3.42, 1.12, 13.75, 15.4, 15.95]); irons(F, [1.15, 3.42, 5.6], [7.5, 10.3, 13.0]); band(F, 1.6, 2.8, 13.25); band(F, 4.05, 5.2, 13.25);
    const S = new Front(b, N1, W1), K = new Front(b, W1, W2), m = K.len / 2;
    wall(S, rect(0, S.len, foot, 13.65), rows.flatMap(([a, e]) => [0.95, 2.8, 4.55, 7.35].map((t): Win => [t, 1.12, a, e])), G);
    for (const c of [3.0, 8.2]) { gable(S, c, [[2.55, 13.65], ...NECK.map(([h, y]): P2 => [h * 0.96, y])], G, [c + 0.05, 1.12, 13.75, 15.4, 15.95]); band(S, c - 1.5, c + 1.5, 13.3); }
    for (const [a, e] of rows) { const h: Hole = {t: 9.3, w: 1.2, y0: a, y1: e, rise: 0.12, seg: 4}; brickHead(S, h, C.warm, 0.26, 0.045); key(S, 9.3, e + 0.02); S.box(8.7, 9.9, a - 0.07, a, 0, 0.05, C.warm); for (const k of [8.67, 9.93]) S.box(k - 0.04, k + 0.04, a, e - 0.12, 0, 0.04, C.warm); } // walled-up windows, as photographed
    irons(S, [1.9, 3.7, 6.5, 8.35, 10.2], [7.5, 10.3, 13.0]); S.box(5.72, 5.82, foot, 13.6, 0, 0.1, C.frame);
    wall(K, rect(0, K.len, foot, 13.65), [[m, 1.12, 5.3, 7.15], [m, 1.12, 8.0, 9.95], [m, 1.12, 10.75, 12.65, 13.3]], G);
    const round: Hole = {t: m, w: 0.42, y0: 14.0, y1: 14.42, rise: 0.21, seg: 8}, st: P2[] = [[m, 13.65], [m, 14.75], [0.62, 14.75], [0.62, 15.6], [0.38, 15.6], [0.38, 16.55], [0.27, 16.55], [0.27, 17.15]];
    frontGable(K, [...st.map(([h, y]): P2 => [m + h, y]), ...[...st].reverse().map(([h, y]): P2 => [m - h, y])], [round], C.brick, 0.4); K.face(outline(round), [], -0.1, 'glass'); K.surround(round, C.warm, 0.12, 0.05);
    for (const [h, y] of [[m, 14.75], [0.62, 15.6], [0.38, 16.55], [0.27, 17.15]]) K.box(m - h - 0.03, m + h + 0.03, y, y + 0.08, -0.43, 0.06, C.lead);
    // the yellow timber shop front, glazed round the corner
    const yel = {top: foot, c: C.yellow, head: 3.75, trim: false, board: false, plinth: 'gold', frame: C.yellow, pierW: 0.4} as const, glass = (ts: P2[]) => ts.map(([a, e]): Hole => ({t: (a + e) / 2, w: e - a, y0: 0.9, y1: 3.75, rise: 0.14, seg: 5}));
    pui(F, {...yel, t0: 0.28, t1: 6.38, bays: [[1.18, 2.72], [3.16, 4.72]], doors: [{t: 5.62, w: 0.85, y: 2.45, top: 3.6, c: C.ink, frame: C.yellow}], piers: [0.72, 2.94, 4.95]});
    pui(S, {...yel, t0: 0, t1: S.len, lights: glass([[0.5, 1.9], [2.3, 3.7], [4.1, 5.4], [6.4, 7.8], [8.2, 9.7]]), piers: [0.25, 2.1, 3.9, 5.9, 8.0, 10.2]});
    pui(K, {...yel, t0: 0, t1: K.len, doors: [{t: m, w: 1.15, y: 2.35, top: 3.7, c: C.yellow, frame: C.yellow, glass: true}], piers: [0.2, K.len - 0.2]});
    sweep(b, [N1, W1, W2, P(5.85)], [[0, 3.98], [0.1, 4.02], [0.22, 4.12], [0.24, 4.86], [0.16, 4.98], [0, 5.02]], C.yellow);
  }
  { // 67: an arched porch beside the shop, three axes above
    const rows: P2[] = [[6.0, 7.95], [8.7, 10.6], [11.5, 13.35]], ts = [7.62, 9.38, 11.2], f = 3.25, void0: Hole = {t: 7.66, w: 1.35, y0: 3.75, y1: 5.32, rise: 0.67, seg: 10};
    wall(F, rect(6.38, 12.39, f, 14.9), [...rows.flatMap(([a, e]) => ts.map((t): Win => [t, 1.16, a, e])), [9.45, 1.1, 3.35, 5.2], [11.2, 1.16, 3.35, 5.2]], D, [void0]);
    F.face(outline(void0), [], -0.6, C.ink); F.rim(outline(void0), -0.6, -0.18, C.warm, true); brickHead(F, void0, C.warm, 0.3, 0.05); F.box(6.95, 8.37, 3.65, 3.78, 0, 0.1, C.stone);
    gable(F, 9.38, [[3.0, 14.9], [2.95, 14.98], [2.6, 15.05], [1.72, 16.5], [1.68, 17.55], [0.78, 17.72], [0.7, 18.65]], D, [9.32, 1.2, 14.4 + 0.5, 16.2, 16.82]); irons(F, [6.72, 8.5, 10.28, 12.05], [5.55, 8.3, 11.05]); irons(F, [8.5, 10.28], [13.85]);
    pui(F, {t0: 6.38, t1: 12.39, top: f, c: C.ink, bays: [[7.85, 12.15]], head: 2.62, doors: [{t: 7.15, w: 0.95, y: 2.2, top: 3.05, c: C.ink, frame: C.ink}], trim: false, plinth: 'gold', piers: [7.74, 12.27], pierW: 0.2});
  }
  { // 69: the tall pointed gable
    const rows: P2[] = [[3.65, 5.5], [6.4, 8.25], [9.25, 11.0], [12.0, 13.85]], f = 3.45;
    wall(F, rect(12.39, 18.1, f, 14.95), rows.flatMap(([a, e]) => [13.42, 15.13, 17.02].map((t): Win => [t, 1.15, a, e])), D);
    gable(F, 15.25, [[2.85, 14.95], [2.8, 15.72], [2.45, 15.86], [0.75, 19.1], [0.7, 19.6]], D, [15.2, 1.15, 14.75 + 0.3, 16.6, 17.2]); irons(F, [12.68, 14.28, 16.1, 17.8], [5.95, 8.7, 11.5, 14.2]);
    F.box(14.6, 15.8, 15.72, 15.78, 0.02, 0.12, C.frame); F.box(14.6, 15.8, 15.05, 15.1, 0.02, 0.12, C.frame); for (let k = 0; k < 7; k++) F.box(14.62 + k * 0.187, 14.65 + k * 0.187, 15.1, 15.72, 0.06, 0.09, C.frame);
    pui(F, {t0: 12.39, t1: 18.1, top: f, c: C.ink, bays: [[13.55, 16.9]], head: 2.62, doors: [{t: 13.0, w: 0.75, y: 2.2, top: 2.62, c: C.ink, frame: C.ink}, {t: 17.45, w: 0.75, y: 2.2, top: 2.62, c: C.ink, frame: C.ink}], plinth: false, piers: [13.47, 16.98], pierW: 0.14});
  }
}

// ---- 71-73 ------------------------------------------------------------------------------------------------------------------------------------------
function wide(b: BuildingTools) {
  const F = new Front(b, P(0), END), f = 3.15, ts = [19.39, 21.04, 22.79, 25.03, 26.71, 28.44], w = 1.08, rows: [number, number, number?][] = [[3.6, 5.42, 5.88], [6.42, 8.12, 8.6], [9.15, 10.85, 11.35], [11.95, 13.68]];
  const holes = rows.flatMap(([a, e, up]) => ts.map((t): Hole => ({t, w, y0: a, y1: up ?? e, rise: up ? 0.34 : 0, seg: 8})));
  F.wall(rect(18.1, 29.8, f, 14.5), holes, C.plum, 0, 0.2);
  holes.forEach((h, i) => {
    const [, e, up] = rows[Math.floor(i / ts.length)], q: Hole = {...h, y1: e, rise: 0}; F.face(outline(q), [outline({...q, w: w - 0.16, y0: h.y0 + 0.06, y1: e - 0.08})], -0.03, C.stone); sash(F, {...q, w: w - 0.12, y1: e - 0.04}, {split: 0.66, bars: [1, 0], frame: C.black, edge: 0.07, o: -0.02});
    F.box(h.t - w / 2 - 0.06, h.t + w / 2 + 0.06, h.y0 - 0.09, h.y0, 0, 0.1, C.stone);
    if (up) {
      F.face(outline({...h, y0: e}), [], -0.035, C.tile); zigzag(F, h, e); brickHead(F, h, C.warm, 0.24, 0.045); key(F, h.t, h.y1 + 0.02, 0.3);
      for (const k of [-1, 1]) { const x = h.t + k * (w / 2 + 0.12), y = up - 0.22; F.slab([[x, y - 0.18], [x + 0.18, y], [x, y + 0.18], [x - 0.18, y]], 0, 0.07, C.stone); }
    } else { brickHead(F, h, C.warm, 0.36, 0.045); key(F, h.t, e + 0.06, 0.36); for (const k of [-1, 1]) { const x = h.t + k * (w / 2 - 0.02); F.slab(k > 0 ? [[x - 0.09, e + 0.04], [x + 0.09, e + 0.04], [x + 0.2, e + 0.34], [x + 0.02, e + 0.34]] : [[x - 0.09, e + 0.04], [x + 0.09, e + 0.04], [x - 0.02, e + 0.34], [x - 0.2, e + 0.34]], 0, 0.08, C.stone); } }
    F.box(h.t - w / 2 + 0.02, h.t + w / 2 - 0.02, h.y0 + 0.3, h.y0 + 0.34, 0.01, 0.05, C.ink);
  });
  // the deep cream cornice on carved brackets
  F.wall(rect(18.1, 29.8, 14.5, 15.3), [], C.cream);
  sweep(b, [P(18.1), P(29.8)], [[0, 14.4], [0.1, 14.44], [0.1, 14.56], [0.05, 14.6], [0.05, 14.98], [0.5, 15.06], [0.62, 15.12], [0.68, 15.3], [0.8, 15.36], [0.82, 15.52], [-0.05, 15.52], [-0.05, 15.4]], C.cream);
  for (const t of [18.28, 20.2, 21.95, 23.72, 24.18, 26.0, 27.75, 29.62]) bracket(F, t, 14.2, 15.04, C.cream, 0.22, 0.5);
  for (const t of [21.0, 26.72]) dormer(F, t, 15.45, {w: 1.4, h: 1.35, glass: [0.8, 0.9], crown: 'pediment', depth: 2.6, c: C.cream, o: -0.1});
  F.box(23.89, 23.96, f, 14.4, 0, 0.08, C.lead);
  pui(F, {t0: 18.1, t1: 23.93, top: f, c: C.teal, bays: [[19.3, 23.4]], head: 2.62, doors: [{t: 18.72, w: 0.85, y: 2.2, top: 2.62, c: C.ink, frame: C.teal}], trim: false, piers: [19.22, 23.5], pierW: 0.14});
  pui(F, {t0: 23.93, t1: 29.8, top: f, c: C.white, bays: [[25.2, 29.25]], head: 2.62, doors: [{t: 24.58, w: 0.85, y: 2.2, top: 2.62, c: C.ink}], trim: false, plinth: C.ink, piers: [25.12, 29.35], pierW: 0.14});
}

// ---- 75-87 ------------------------------------------------------------------------------------------------------------------------------------------
/** One house of the terrace: its axes, dormer, and the width of its windows. */
const ROWS: [number, number, number?][] = [[5.55, 7.3, 7.7], [8.27, 10.03, 10.45], [11.03, 12.75]];
const HOUSES: {t0: number; t1: number; at: number[]; w: number; dorm?: number}[] = [
  {t0: 29.8, t1: 33.46, at: [30.35, 31.62, 32.9], w: 0.87, dorm: 31.65}, {t0: 33.46, t1: 37.83, at: [34.45, 35.75, 37.0], w: 0.92, dorm: 35.75}, {t0: 37.83, t1: 41.98, at: [38.58, 39.82, 41.07], w: 0.92, dorm: 39.87},
  {t0: 41.98, t1: 45.96, at: [42.62, 43.87, 45.13], w: 0.9, dorm: 43.9}, {t0: 45.96, t1: 50.4, at: [46.97, 48.25, 49.5], w: 0.92, dorm: 48.25}, {t0: 50.4, t1: 54.7, at: [51.15, 52.45, 53.75], w: 0.92, dorm: 52.45},
  {t0: 54.7, t1: 59.0, at: [55.45, 56.93, 58.42], w: 1.12},
];
/** Brick storeys, tiled frieze panels and red lintel strip between t0 and t1; `cut` leaves room for the brick dormer. */
function storeys(F: Front, t0: number, t1: number, at: number[], w: number, foot: number, plain = false) {
  wall(F, rect(t0, t1, foot, 13.3), ROWS.slice(0, 2).flatMap(([a, e, up]) => at.map((t): Win => [t, w, a, e, up])), {wall: C.brick, bars: [0, 0]}, at.map((t): Hole => ({t, w, y0: ROWS[2][0], y1: ROWS[2][1]})));
  for (const t of at) { const h: Hole = {t, w, y0: ROWS[2][0], y1: ROWS[2][1]}; sash(F, h, {split: 0.66}); F.box(t - w / 2 - 0.05, t + w / 2 + 0.05, h.y0 - 0.08, h.y0, 0, 0.09, C.stone); F.box(t - w / 2 - 0.12, t + w / 2 + 0.12, 12.75, 13.05, 0, 0.045, C.warm); }
  for (const t of at) { F.box(t - w / 2, t + w / 2, 13.38, 13.76, 0.02, 0.07, plain ? C.stone : C.cream); if (!plain) F.box(t - w / 2 + 0.09, t + w / 2 - 0.09, 13.45, 13.69, 0.07, 0.11, C.tile); }
}
const cornice = (b: BuildingTools, line: P2[]) => sweep(b, line, [[0, 13.8], [0.07, 13.82], [0.12, 13.88], [0.48, 13.96], [0.52, 14.08], [0.62, 14.14], [0.64, 14.3], [-0.05, 14.3], [-0.05, 14.1]], C.cream);
const brackets = (F: Front, ts: number[]) => { for (const t of ts) { bracket(F, t, 13.08, 13.96, C.cream, 0.15, 0.4); irons(F, [t], [12.9]); } };
function terrace(b: BuildingTools) {
  const F = new Front(b, P(0), END), [a, e] = [56.0, 57.86], c = 56.93, g = 13.3;
  for (const {t0, t1, at, w, dorm} of HOUSES) {
    storeys(F, t0, t1, at, w, SHOP, t0 === 54.7); const p = (at[1] - at[0]) / 2, bs = [t0 + 0.14, at[0] + p, at[1] + p, t1 - 0.14];
    brackets(F, bs); irons(F, bs, [7.6, 10.35]);
    if (dorm) dormer(F, dorm, 14.25, {w: 1.16, h: 1.4, glass: [0.72, 0.98], crown: 'flat', depth: 1.5, o: -0.12, c: C.stone, cap: C.slate});
  }
  // frieze, broken by the brick dormer of the last house
  F.wall(rect(29.8, a, g, TOP), [], C.brick); F.wall(rect(e, F.len, g, TOP), [], C.brick); cornice(b, [P(29.8), P(a)]); cornice(b, [P(e), END, S3]);
  F.box(29.8, a, SLOPE + 0.3, TOP, -0.2, -0.08, C.brick);
  const win: Hole = {t: c, w: 1.12, y0: 13.62, y1: 15.3}; frontGable(F, rect(a, e, g, 16.25), [win], C.brick, 0.4); sash(F, win, {split: 0.7, bars: [1, 0]}); F.box(a - 0.1, e + 0.1, 16.2, 16.36, -1.7, 0.1, C.stone); for (const y of [13.95, 15.3]) course(F, a, e, {y0: y, y1: y + 0.17, c: C.stone, out: 0.05}, [win]);
  for (const x of [a, e - 0.12]) F.box(x, x + 0.12, g, 16.2, -1.7, -0.39, C.brick); F.box(c - 0.09, c + 0.09, 15.7, 15.95, 0, 1.1, C.stone);
  F.box(45.92, 45.99, SHOP, 13.8, 0, 0.08, C.lead);
  shops(b, F);
}
function shops(b: BuildingTools, F: Front) {
  const door = (t: number, w = 0.75, top = 2.62): Door => ({t, w, y: 2.2, top, c: C.ink}), light = (a: number, e: number, y0: number, y1: number, rise = 0): Hole => ({t: (a + e) / 2, w: e - a, y0, y1, rise, seg: 8}), base = {top: SHOP, c: C.white, head: 2.62, trim: false, board: false, plinth: 'gold'} as const;
  const units: (Omit<Pui, 'top' | 'c'> & {c?: Col})[] = [
    {t0: 29.8, t1: 33.46, bays: [[30.65, 33.15]], doors: [door(30.25, 0.62)], lights: [light(30.2, 30.6, 3.6, 4.5, 0.2), light(31.75, 32.95, 3.5, 4.6)], piers: [29.9, 33.36], pierW: 0.2, c: C.cream},
    {t0: 33.46, t1: 37.83, bays: [[33.85, 36.6]], doors: [door(37.22, 0.8, 4.4)], lights: [light(33.95, 35.2, 3.3, 4.45), light(35.28, 36.55, 3.3, 4.45)], piers: [33.65, 36.72], pierW: 0.18, c: C.cream},
    {t0: 37.83, t1: 41.98, bays: [[39.0, 41.75]], doors: [door(38.4, 0.7)], lights: [light(38.12, 38.62, 3.3, 4.32, 0.14), light(38.95, 39.45, 3.3, 4.32, 0.14), light(39.95, 41.4, 3.3, 4.35)], piers: [37.95, 38.85, 41.86], pierW: 0.18},
    {t0: 41.98, t1: 45.96, bays: [[42.2, 43.95]], doors: [{...door(44.55, 0.8), c: C.white, glass: true}, door(45.4, 0.75)], lights: [light(42.2, 43.75, 3.05, 4.5), light(44.25, 45.7, 3.5, 4.7, 0.5)], piers: [42.08, 44.06, 45.84], pierW: 0.16},
    {t0: 45.96, t1: 50.4, bays: [[47.72, 50.12]], doors: [door(46.95, 1.0)], piers: [47.58, 50.26], pierW: 0.18, c: C.ink},
    {t0: 50.4, t1: 54.7, bays: [[50.8, 54.15]], lights: [light(50.8, 52.4, 3.0, 3.75), light(52.5, 54.15, 3.0, 3.75)], piers: [50.58, 54.36], pierW: 0.26},
    {t0: 54.7, t1: 58.0, bays: [[55.85, 57.75]], doors: [door(55.2, 0.7, 3.4)], lights: [light(55.85, 57.75, 3.05, 3.8)], piers: [54.78, 55.7, 57.88], pierW: 0.2},
  ];
  for (const u of units) pui(F, {...base, ...u});
  F.box(33.5, 37.8, 4.6, SHOP - 0.02, 0, 0.14, C.cream); F.box(37.86, 41.9, 4.6, SHOP - 0.02, 0, 0.14, C.white); F.box(45.98, 50.38, 2.95, SHOP - 0.02, 0, 0.28, C.white); F.box(50.5, 54.6, 3.82, 4.02, 0, 0.05, C.warm); F.box(44.15, 45.75, 3.3, 3.42, 0, 0.14, C.white); for (const t of [44.72, 45.23]) F.box(t - 0.06, t + 0.06, 3.5, 4.6, -0.07, 0.04, C.white);
  const m: P2[] = [[0, 4.42], [0.08, 4.46], [0.1, 4.62], [0.05, 4.68], [0.05, 4.95], [0.16, 5.02], [0.2, 5.14], [0.36, 5.24], [0.38, 5.38], [0, 5.44]];
  sweep(b, [P(29.8), P(33.46)], m, C.cream); sweep(b, [P(54.7), END, new Front(b, END, S3).at(6.4)], m.map(([o, y]): P2 => [o, y - 0.42]), C.cream);
  // under the square upper corner the shop is cut off, with the café door in it
  const K = new Front(b, K1, K2); pui(K, {t0: 0, t1: K.len, top: 4.0, c: C.white, doors: [{t: K.len / 2, w: 0.9, y: 2.25, top: 3.3, c: C.ink, frame: C.ink}], trim: false, board: false, piers: [0.1, K.len - 0.1], pierW: 0.18});
  const S = new Front(b, END, S3); F.wall(rect(58.0, F.len, 4.0, SHOP), [], C.white); S.wall(rect(0, 0.97, 4.0, SHOP), [], C.white); F.tris([[58.0, 4.0, 0], [F.len, 4.0, -0.97], [F.len, 4.0, 0]], C.white);
}

// ---- the side street -------------------------------------------------------------------------------------------------------------------------------
function side(b: BuildingTools) {
  const F = new Front(b, END, S3), k = 0.97, L = F.len, ts = [1.45, 3.5, 5.55, 7.65, 9.7, 11.8], w = 1.14, blind = ts.slice(0, 3);
  storeys(F, 6.6, L, ts.slice(3), w, 4.0, true); F.wall(rect(6.6, L, 13.3, TOP), [], C.brick);
  // the first three axes are painted shut, white boards flush in their arches
  const shut = blind.flatMap(t => ROWS.map(([y0, y1, up]): Hole => ({t, w, y0, y1: up ?? y1, rise: up ? 0.42 : 0, seg: 8}))); F.wall(rect(0, 6.6, SHOP, TOP), shut, C.brick, 0, 0.12);
  shut.forEach((h, i) => { F.face(outline(h), [], -0.06, C.stone); F.box(h.t - w / 2 - 0.05, h.t + w / 2 + 0.05, h.y0 - 0.08, h.y0, 0, 0.09, C.stone); if (h.rise) { brickHead(F, h, C.warm, 0.24, 0.045); key(F, h.t, h.y1 + 0.02); } else F.box(h.t - w / 2, h.t + w / 2, 13.38, 13.76, 0.02, 0.07, C.stone); if (i % 3 === 2) F.box(h.t - w / 2 - 0.12, h.t + w / 2 + 0.12, 12.75, 13.05, 0, 0.045, C.warm); });
  const mid = [0.42, 2.47, 4.52, 6.6, 8.68, 10.75]; brackets(F, mid); irons(F, mid, [7.6, 10.35]);
  F.box(0, 11.7, SLOPE + 0.3, TOP, -0.2, -0.08, C.brick);
  dormer(F, 2.0, 14.25, {w: 1.95, h: 1.25, glass: [1.5, 0.9], crown: 'flat', depth: 1.5, o: -0.12, beam: false, cap: C.slate}); dormer(F, 6.7, 14.25, {w: 1.0, h: 1.2, glass: [0.6, 0.85], crown: 'flat', depth: 1.5, o: -0.12, beam: false, cap: C.slate}); dormer(F, 9.75, 14.25, {w: 1.2, h: 1.4, glass: [0.72, 0.98], crown: 'flat', depth: 1.5, o: -0.12, cap: C.slate});
  F.box(3.5, 4.6, 14.0, 16.9, -1.2, -0.25, C.brick); for (const t of [3.8, 4.3]) F.box(t - 0.1, t + 0.1, 16.9, 17.25, -0.8, -0.6, C.ink);
  // café glass between white pilasters, then a plain brick ground floor with a white dado
  const g = (a: number, e: number, y0: number, y1: number): Hole => ({t: (a + e) / 2, w: e - a, y0, y1});
  pui(F, {t0: k, t1: 6.6, top: SHOP, c: C.white, head: 3.0, lights: [g(1.35, 3.45, 0.55, 3.0), g(3.85, 6.05, 0.55, 3.0), g(1.35, 3.45, 3.2, 3.7), g(3.85, 6.05, 3.2, 3.7)], trim: false, board: false, piers: [1.13, 3.65, 6.3], frame: C.ink});
  const low = [g(7.5, 8.4, 1.6, 2.9), g(9.3, 10.6, 1.6, 2.9), g(11.4, 12.2, 1.6, 3.6)];
  F.wall(rect(6.6, L, 0, 4.0), low, C.brick, 0, 0.18); low.forEach(h => { sash(F, h, {split: 0}); F.box(h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, h.y0 - 0.08, h.y0, 0, 0.09, C.stone); }); F.box(6.6, L, 0, 0.3, 0, 0.06, C.step); F.box(6.6, L, 0.3, 1.45, 0, 0.04, C.white); F.box(6.6, L, 4.0, 4.14, 0, 0.1, C.stone);
}
