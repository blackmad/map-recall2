import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';
import {brickHead, drawCells, frontGable, ledge, mansard, pui, rowPlan, sash, sweep} from './shop-row-kit';

/**
 * Kinkerstraat 112-116 (2 BAG panden, 1908): the barber's house 116 and the corner house 112-114 with its coffee shop.
 *
 * Read off Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto each wall: recording_2025-06-30_05-16-46_00441 and
 * TMX7316010203-002921_pano_0011_000134 (Kinkerstraat), recording_2025-06-30_05-16-46_00442 and _00443 (the moulded-brick bay),
 * TMX7316010203-001631_pano_0000_000329 and b_20241129_0829_Track35_Sphere_00050 (Bilderdijkkade), _00445 and
 * TMX7316010203-002553_pano_0000_000559 (the corner). Heights are above the pavement.
 *  - Kinkerstraat: seven window axes, three storeys under round brick arches with a diaper-laid field, a twin attic house through the
 *    cornice, an arched porch, then a closed bay of moulded brick: corbelled piers with slit niches, an arcade frieze, a chimney stack.
 *  - Bilderdijkkade: three axes under a stepped gable.
 *  - The brick corner is square; the shop under it is cut off, with the door in the cut.
 * Outline: BAG. Deck height: 3DBAG. The court has no public view: plain windows, inferred.
 */
const C = {
  brick: 'brick', head: 'pink', shade: 'ochre', stone: 'stone', frame: 'frame', black: 'paintBlack', ink: 'bronze', green: 'green', gilt: 'copper', slate: 'slate', deck: 'concrete',
  step: 'gold', red: 'red', blue: 'blue', field: 'greyBrick', sky: 'canopyGlass',
} as const satisfies Record<string, Col>;
const A: P2 = [-5.693, 5.258], P = rowPlan(A, [9.154, -1.079]), CR = P(16.92), K1 = P(16.14), K2: P2 = [9.572, -2.088], NE: P2 = [7.519, -6.997], WB: P2 = [-8.153, -0.318];
const EAVE = 14.1, FOOT = 13.5, DECK = 16.2, RUN = 0.98, SHOP = 4.65;

export function buildKinkerstraat112_116(_w: number, _d: number, b: BuildingTools) {
  const F = new Front(b, A, CR), S = new Front(b, CR, NE);
  drawCells(b, mansard([A, CR, NE], [[-3.499, -2.301], WB], FOOT, DECK, RUN, {tile: C.slate, deck: C.deck, wall: C.brick}), [[A, CR], [CR, NE], [WB, A]], {rows: [[1.0, 2.8], [5.0, 7.0], [8.0, 10.0], [11.0, 13.0]], frame: C.frame});
  // party wall with 118, up to the slope
  const W = new Front(b, WB, A); W.wall([[0, 0], [W.len, 0], [W.len, FOOT], [W.len - RUN, DECK], [0, DECK]], [], C.brick);
  ledge(b, [A, CR, NE], FOOT, DECK, RUN, C.ink);
  street(b, F); relief(F); quay(b, S); shops(b, F, S);
}

// ---- windows ------------------------------------------------------------------------------------------------------------------------------------
/** The diaper-laid brick field in the arch over a window. */
function arched(F: Front, t: number, w: number, y: number, up: number) {
  const h: Hole = {t, w, y0: y, y1: up, rise: up - y - 0.02, seg: 10}, r = up - y; F.face(outline(h), [], -0.05, C.field);
  for (const k of [-1, 1]) for (const d of [-0.28, 0, 0.28]) { const a = t + d - k * 0.13, e = t + d + k * 0.13, q = r * (d ? 0.62 : 0.78), l: P2[] = [[a - 0.022, y + 0.06], [a + 0.022, y + 0.06], [e + 0.022, y + q], [e - 0.022, y + q]]; F.face(l, [], -0.02, C.head); }
  brickHead(F, h, C.head, 0.2, 0.045);
}
const lintel = (F: Front, h: Hole) => brickHead(F, h, C.head, 0.32, 0.035);
/** White T-window with a hard-stone sill and the slim guard bar across it. */
function pane(F: Front, h: Hole, bar = true) {
  sash(F, h, {split: 0.74, edge: 0.12}); F.box(h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y0 - 0.08, h.y0, 0, 0.1, C.step);
  if (bar) F.box(h.t - h.w / 2 - 0.02, h.t + h.w / 2 + 0.02, h.y0 + 0.48, h.y0 + 0.54, 0.01, 0.07, C.ink);
}
/** Iron wall anchor. */
const iron = (F: Front, t: number, y: number, o = 0) => { F.box(t - 0.04, t + 0.04, y - 0.22, y + 0.22, o, o + 0.05, C.ink); for (const k of [-0.2, 0.2]) F.box(t - 0.09, t + 0.09, y + k - 0.03, y + k + 0.03, o + 0.012, o + 0.062, C.ink); };

// ---- Kinkerstraat -------------------------------------------------------------------------------------------------------------------------------
const AX = [0.93, 2.48, 4.22, 6.4, 8.15, 9.9, 11.65], WIN = 1.18;
function street(b: BuildingTools, F: Front) {
  const row = (ts: number[], y0: number, y1: number, up?: number) => ts.map(t => ({t, y0, y1, up}));
  const all = [...row(AX.slice(4), 2.16, 4.18, 4.66), ...row(AX, 5.05, 7.18, 7.66), ...row(AX, 8.12, 10.17, 10.65), ...row(AX, 11.0, 13.12)];
  const porch: Hole = {t: 6.4, w: 1.36, y0: 2.85, y1: 4.66, rise: 0.66, seg: 10};
  const holes = all.map(({t, y0, y1, up}): Hole => ({t, w: WIN, y0, y1: up ?? y1, rise: up ? up - y1 - 0.02 : 0, seg: 10}));
  F.wall([[0, 4.45], [5.25, 4.45], [5.25, 0], [7.3, 0], [7.3, 2.05], [12.5, 2.05], [12.5, SHOP], [16.92, SHOP], [16.92, EAVE], [0, EAVE]], [...holes, porch, {t: 6.4, w: 1.26, y0: 0.05, y1: 2.72}], C.brick, 0, 0.2);
  all.forEach(({t, y0, y1, up}, i) => { pane(F, {t, w: WIN, y0, y1}, i > 2); if (up) arched(F, t, WIN, y1, up); else lintel(F, holes[i]); });
  // ornate low guards before the three top windows of 116
  for (const t of AX.slice(0, 3)) { F.box(t - 0.62, t + 0.62, 11.18, 11.23, 0.03, 0.09, C.ink); for (let k = 0; k < 9; k++) F.box(t - 0.6 + k * 0.15 - 0.014, t - 0.6 + k * 0.15 + 0.014, 11.18, 11.66, 0.04, 0.07, C.ink); }
  // corbelled brick cornice with its white gutter, broken by the attic house
  for (const [a, e] of [[0, 3.42], [7.05, 12.5], [12.5, 14.19], [15.25, 16.92]]) {
    F.run([[0, 13.5], [0.05, 13.5], [0.05, 13.64], [0.1, 13.64], [0.1, 13.78], [0.16, 13.78], [0.16, 13.95], [0, 13.95]], a, e, C.brick);
    F.run([[0, 13.95], [0.22, 13.95], [0.3, 14.02], [0.32, 14.18], [-0.05, 14.18]], a, e, C.stone); F.box(a, e, 14.02, 14.12, -0.3, 0, C.stone);
  }
  for (const t of [3.42, 7.05]) F.box(t - 0.1, t + 0.1, 13.4, 14.2, 0, 0.12, C.brick);
  // the attic house of both homes: shoulders, two windows, notched panels, hoist beams
  const lights = [4.16, 6.42].map((t): Hole => ({t, w: 0.9, y0: 14.13, y1: 15.67})), top: P2[] = [[2.62, EAVE], [7.94, EAVE], [7.94, 14.75], [7.74, 15.1], [7.53, 15.25], [7.53, 16.75], [3.0, 16.75], [3.0, 15.25], [2.8, 15.1], [2.62, 14.75]];
  frontGable(F, top, lights, C.brick, 0.3); F.prism(top, -1.0, -0.34, C.brick); F.box(2.94, 7.59, 16.72, 16.84, -1.05, 0.06, C.step);
  for (const h of lights) {
    pane(F, h, false); brickHead(F, h, C.head, 0.24, 0.035);
    F.slab([[h.t - 0.75, 16.72], [h.t - 0.75, 16.28], [h.t - 0.5, 16.02], [h.t - 0.5, 16.45], [h.t + 0.5, 16.45], [h.t + 0.5, 16.02], [h.t + 0.75, 16.28], [h.t + 0.75, 16.72]], 0, 0.07, C.brick);
    F.box(h.t - 0.07, h.t + 0.07, 16.32, 16.52, 0, 1.05, C.ink);
  }
  for (const t of [2.81, 7.74]) { F.box(t - 0.16, t + 0.16, 14.25, 14.31, 0, 0.06, C.step); F.face(outline({t, w: 0.2, y0: 14.36, y1: 14.85, rise: 0.1, seg: 6}), [], 0.05, C.shade); }
  // roof lights in the slope
  const tilt = (t: number, w: number) => { const at = (y: number, o: number): [number, number, number][] => [t - w / 2, t + w / 2].map(x => [x, y, -(y - FOOT) / (DECK - FOOT) * RUN + o]), quad = (y0: number, y1: number, o: number, c: Col, i = 0) => { const [p, q] = at(y0, o), [s, r] = at(y1, o); for (const v of [p, s]) v[0] += i; for (const v of [q, r]) v[0] -= i; F.quad(p, q, r, s, c); }; quad(14.5, 15.45, 0.06, C.ink); quad(14.58, 15.37, 0.12, C.sky, 0.08); };
  tilt(1.6, 1.1); tilt(8.9, 1.05); tilt(11.6, 1.05);
  // porch: a double door under three small arched lights in a round brick arch
  brickHead(F, porch, C.head, 0.24, 0.05); F.slab(outline(porch), -0.13, -0.09, C.brick, [-0.42, 0, 0.42].map(k => outline({t: 6.4 + k, w: 0.28, y0: 3.05, y1: 4.02, rise: 0.14, seg: 6}))); for (const k of [-0.42, 0, 0.42]) F.face(outline({t: 6.4 + k, w: 0.3, y0: 3.04, y1: 4.03, rise: 0.14, seg: 6}), [], -0.13, 'glass');
  for (const k of [-0.21, 0.21]) F.box(6.4 + k - 0.05, 6.4 + k + 0.05, 3.05, 3.85, -0.09, -0.02, C.head); F.surround({t: 6.4, w: 0.24, y0: 4.12, y1: 4.36, rise: 0.12, seg: 6}, C.head, 0.07, 0.05, -0.09); F.box(5.7, 7.1, 2.78, 2.9, 0, 0.09, C.step);
  F.patch(5.77, 7.03, 0.05, 2.72, -0.19, C.black); for (const k of [-1, 1]) { const m = 6.4 + k * 0.32; F.box(m - 0.24, m + 0.24, 0.2, 1.05, -0.19, -0.14, C.ink); F.box(m - 0.24, m + 0.24, 1.2, 2.1, -0.19, -0.14, C.ink); F.patch(m - 0.24, m + 0.24, 2.24, 2.6, -0.14, 'glass'); } F.box(6.36, 6.44, 0.05, 2.72, -0.19, -0.1, C.frame);
  F.box(5.77, 7.03, 0, 0.12, -0.19, 0.12, C.step); for (const [a, e] of [[5.25, 5.75], [7.05, 7.3]]) F.box(a, e, 0, 2.1, 0, 0.05, C.black);
  // dark dado with cellar windows under the high ground floor
  const low = AX.slice(4).map((t): Hole => ({t, w: 1.1, y0: 0.28, y1: 1.42})); F.wall(rect(7.3, 12.5, 0, 2.05), low, C.black, 0.05, 0.22);
  F.box(7.3, 12.5, 2.05, 2.1, 0, 0.05, C.black); for (const h of low) sash(F, h, {frame: C.ink, split: 0, edge: 0.07});
}

// ---- the moulded-brick bay ------------------------------------------------------------------------------------------------------------------------
function relief(F: Front) {
  const L = 12.5, R = 16.92, slit = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1, rise: w / 2, seg: 6}), o = 0.14, d = 0.26;
  /** Brick standing out of the wall, its corbelled edges in the shaded tone so that the steps read from the street. */
  const proud = (ring: P2[], out: number, holes: Hole[]) => { F.face(ring, holes.map(h => outline(h)), out, C.brick); F.rim(ring, 0, out, C.shade); for (const h of holes) F.rim(outline(h), 0, out, C.shade, true); };
  // wall face standing proud over the hanging piers, its lower edge stepping up between them; round-headed slits stand in the gaps
  const arch = (t: number, y: number, w = 0.34): P2[] => Array.from({length: 7}, (_, k): P2 => { const g = Math.PI * k / 6; return [t - w / 2 * Math.cos(g), y + w / 2 * Math.sin(g)]; });
  const pier = (c: number): P2[] => [[c - 0.55, 8.5], [c - 0.39, 8.5], [c - 0.39, 7.6], [c - 0.17, 7.6], [c - 0.17, 6.85], [c - 0.09, 6.7], [c + 0.09, 6.7], [c + 0.17, 6.85], [c + 0.17, 7.6], [c + 0.39, 7.6], [c + 0.39, 8.5], [c + 0.55, 8.5]];
  const gap = (t: number): P2[] => [[t - 0.17, 8.5], ...arch(t, 9.22), [t + 0.17, 8.5]], ring: P2[] = [[L, 9.2], [12.78, 9.2], ...pier(13.34), ...gap(14.06), [14.23, 8.3], [15.23, 8.3], ...gap(15.4), ...pier(16.13), [16.7, 9.2], [R, 9.2], [R, 10.3], [L, 10.3]];
  const slits = [slit(13.34, 0.34, 8.28, 9.38), slit(16.13, 0.34, 8.28, 9.38)]; proud(ring.filter((p, i) => i === 0 || Math.hypot(p[0] - ring[i - 1][0], p[1] - ring[i - 1][1]) > 0.02), o, slits);
  for (const h of slits) { F.face(outline(h), [], 0.05, C.stone); F.hood(h, C.head, 0.14, 0.04, 0, o); }
  for (const t of [14.06, 15.4]) F.face(outline(slit(t, 0.34, 8.32, 9.39)), [], 0.05, C.shade);
  for (const t of [14.06, 15.4]) F.hood({...slit(t, 0.34, 8.5, 9.39)}, C.head, 0.12, 0.04, 0, o);
  // chimney shaft on its own corbels
  const foot: P2[] = [[14.19, 6.62], [14.38, 6.62], [14.38, 5.72], [14.53, 5.72], [14.53, 5.25], [14.62, 5.05], [14.84, 5.05], [14.93, 5.25], [14.93, 5.72], [15.07, 5.72], [15.07, 6.62], [15.25, 6.62], [15.25, 13.3], [14.19, 13.3]], eye = slit(14.73, 0.24, 5.78, 6.5);
  proud(foot, d, [eye]); F.face(outline(eye), [], 0.1, C.stone); F.hood(eye, C.head, 0.12, 0.04, 0, d);
  F.prism(rect(14.19, 15.25, 13.3, 16.5), -0.85, d + 0.04, C.brick); F.box(14.15, 15.29, 16.42, 16.56, -0.89, d + 0.1, C.step);
  F.run([[d, 13.0], [d + 0.06, 13.0], [d + 0.06, 13.14], [d + 0.13, 13.14], [d + 0.13, 13.28], [d + 0.2, 13.28], [d + 0.2, 13.42], [d, 13.52]], 14.1, 15.34, C.head);
  for (const y of [9.52, 8.22]) F.run([[d, y], [d + 0.09, y + 0.04], [d + 0.09, y + 0.12], [d, y + 0.2]], 14.12, 15.32, C.head);
  for (let k = 0; k < 3; k++) { const t = 14.42 + k * 0.3; F.slab([[t - 0.12, 7.3], [t, 7.14], [t + 0.12, 7.3]], d, d + 0.05, C.head); }
  // arcade frieze between two ledges, a row of small merlons on top; it steps out round the shaft
  const part = (a: number, e: number, z: number, ts: number[]) => {
    const w = 0.33, n = ts.map((t): P2[] => [[t - w / 2, 10.36], [t + w / 2, 10.36], [t + w / 2, 10.9], [t + 0.09, 10.9], [t + 0.09, 11.05], [t - 0.09, 11.05], [t - 0.09, 10.9], [t - w / 2, 10.9]]);
    F.slab(rect(a, e, 10.3, 11.4), 0, z + 0.12, C.brick, n); for (const r of n) F.face(r, [], z + (z ? 0.115 : 0.045), C.shade);
    F.run([[0, 10.12], [z + 0.12, 10.14], [z + 0.2, 10.24], [z + 0.2, 10.32], [0, 10.36]], a, e, C.head); F.run([[0, 11.36], [z + 0.14, 11.38], [z + 0.2, 11.46], [z + 0.2, 11.53], [0, 11.56]], a, e, C.head); F.box(a, e, 11.53, 11.86, 0, z + 0.05, C.brick);
    const m = Math.round((e - a) / 0.42), q = (e - a) / m; for (let k = 0; k < m; k++) F.box(a + (k + 0.5) * q - 0.14, a + (k + 0.5) * q + 0.14, 11.58, 11.76, z + 0.05, z + 0.19, C.head); F.run([[0, 11.76], [z + 0.2, 11.76], [z + 0.2, 11.82], [0, 11.9]], a, e, C.head);
  };
  part(L, 14.19, 0, [12.93, 13.37, 13.83]); part(14.15, 15.29, 0.18, [14.49, 14.95]); part(15.25, R, 0, [15.61, 16.07, 16.53]);
  for (const t of [13.36, 16.06]) iron(F, t, 13.35); for (const t of [13.36, 16.1]) iron(F, t, 7.8, o);
  // plaque of J. Kinker and the street name
  F.box(15.78, 16.7, 4.98, 6.22, 0, 0.08, C.black); F.disc(16.24, 5.78, 0.36, 0.125, C.red, 18); F.disc(16.24, 5.86, 0.15, 0.165, C.stone, 14); F.face([[15.98, 5.5], [16.5, 5.5], [16.42, 5.7], [16.3, 5.76], [16.18, 5.76], [16.06, 5.7]], [], 0.165, C.stone); for (let k = 0; k < 4; k++) F.patch(15.95 + (k % 2) * 0.04, 16.53 - (k % 2) * 0.04, 5.3 - k * 0.07, 5.325 - k * 0.07, 0.125, C.stone); F.box(16.08, 16.72, 4.76, 4.92, 0, 0.04, C.blue);
}

// ---- Bilderdijkkade -------------------------------------------------------------------------------------------------------------------------------
function quay(b: BuildingTools, S: Front) {
  const w = 1.18, holes = [[4.93, 6.99], [7.8, 9.82], [10.83, 12.8]].flatMap(([y0, y1]) => [0.98, 2.8, 4.6].map((t): Hole => ({t, w, y0, y1})));
  S.wall(rect(0, S.len, SHOP, EAVE), holes, C.brick, 0, 0.2); for (const h of holes) { pane(S, h); lintel(S, h); }
  const top: P2[] = [[0.1, EAVE], [5.25, EAVE], [5.02, 14.45], [4.98, 15.25], [3.92, 15.25], [3.92, 16.4], [1.42, 16.4], [1.42, 15.25], [0.36, 15.25], [0.32, 14.45]], attic: Hole = {t: 2.67, w: 0.92, y0: 14.1, y1: 15.45};
  frontGable(S, top, [attic], C.brick, 0.3); S.prism(top, -0.95, -0.34, C.brick); sash(S, attic, {split: 0, bars: [1, 0], edge: 0.11}); brickHead(S, attic, C.head, 0.24, 0.035); S.box(2.13, 3.21, 14.0, 14.1, 0, 0.1, C.step);
  for (const [a, e, y] of [[0.3, 1.42, 15.25], [1.36, 3.98, 16.4], [3.92, 5.04, 15.25]]) S.box(a, e, y - 0.02, y + 0.08, -1.0, 0.06, C.step);
  S.box(2.59, 2.75, 15.95, 16.15, 0, 1.05, C.ink); S.box(5.45, 5.95, EAVE - 0.05, 16.0, -0.6, 0.06, C.brick); S.box(5.38, 6.02, 15.75, 16.1, -0.66, 0.13, C.head); S.run([[0, 13.95], [0.22, 13.95], [0.3, 14.02], [0.32, 14.18], [-0.05, 14.18]], 5.1, S.len, C.stone);
  sweep(b, [P(12.5), CR, NE], [[0, 4.12], [0.08, 4.14], [0.1, 4.3], [0.2, 4.38], [0.26, 4.5], [0, 4.52]], C.black); sweep(b, [P(12.5), CR, NE], [[0, 4.46], [0.3, 4.48], [0.3, 4.58], [0.08, 4.72], [0, 4.72]], C.step);
}

// ---- ground floor -----------------------------------------------------------------------------------------------------------------------------------
function shops(b: BuildingTools, F: Front, S: Front) {
  const lead = (a: number, e: number, n: number): Hole[] => Array.from({length: n}, (_, k) => { const q = (e - a) / n; return {t: a + (k + 0.5) * q, w: q - 0.1, y0: 3.3, y1: 3.98}; });
  const base = {top: 4.5, c: C.black, trim: false, board: false, plinth: C.ink, frame: C.black} as const, k = 0.84;
  // 116: the barber under his gilt sign, with the stair door beside it
  pui(F, {...base, t0: 0, t1: 5.25, bays: [[0.25, 3.32]], head: 2.6, doors: [{t: 4.3, w: 1.15, y: 2.3, top: 2.6, c: C.ink, frame: C.black, glass: true}], piers: [0.12, 3.52, 5.1], pierW: 0.22});
  F.box(-0.02, 5.27, 2.82, 4.42, 0, 0.29, C.ink); F.box(-0.04, 5.29, 4.36, 4.52, 0, 0.38, C.ink); F.face(rect(0.14, 5.1, 2.94, 4.28), [rect(0.18, 5.06, 2.98, 4.24)], 0.32, C.gilt);
  strokeLetters(F, 'KAPSALON', 2.6, 3.8, 0.35, 0.62, C.gilt, 3.1, 0.1); strokeLetters(F, 'KNIP JE KNAP', 2.6, 3.24, 0.35, 0.2, C.gilt, 2.1, 0.1);
  for (const t of [0.6, 4.62]) { F.patch(t - 0.07, t + 0.07, 3.35, 3.9, 0.35, C.stone); for (let i = 0; i < 3; i++) F.face([[t - 0.07, 3.42 + i * 0.16], [t + 0.07, 3.48 + i * 0.16], [t + 0.07, 3.54 + i * 0.16], [t - 0.07, 3.48 + i * 0.16]], [], 0.39, C.red); F.disc(t, 3.98, 0.08, 0.35, C.gilt, 8); }
  // 112: black timber, leaded lights over the panes, the door in the cut corner
  pui(F, {...base, t0: 12.5, t1: 16.14, bays: [[13.05, 15.6]], head: 3.1, lights: lead(13.05, 15.6, 5), piers: [12.77, 15.87], pierW: 0.44});
  const K = new Front(b, K1, K2), m = K.len / 2; pui(K, {...base, t0: 0, t1: K.len, c: C.green, plinth: false, frame: C.green, doors: [{t: m, w: 0.86, y: 2.4, top: 2.55, c: C.green, frame: C.green, glass: true}], lights: [{t: m, w: 0.86, y0: 2.8, y1: 4.0}]});
  const win: Hole = {t: 2.83, w: 3.06, y0: 0.6, y1: 3.1}; pui(S, {...base, t0: k - 0.08, t1: S.len, head: 3.1, doors: [{t: 5.32, w: 0.86, y: 2.3, top: 3.85, c: C.ink, frame: C.black}], lights: [win, ...lead(1.3, 4.36, 5)], piers: [1.05, 4.62, 5.95], pierW: 0.36});
  for (const [T, a, e, n] of [[F, 13.05, 15.6, 5], [S, 1.3, 4.36, 5]] as const) for (const h of lead(a, e, n)) { T.box(h.t - 0.02, h.t + 0.02, h.y0, h.y1, -0.13, -0.06, C.gilt); T.box(h.t - 0.09, h.t + 0.09, h.y0 + 0.26, h.y0 + 0.42, -0.13, -0.08, C.gilt); }
  for (const x of [-0.14, 0.14]) K.box(m + x - 0.015, m + x + 0.015, 2.8, 4.0, -0.13, -0.08, C.frame); for (const y of [3.1, 3.4, 3.7]) K.box(m - 0.43, m + 0.43, y - 0.015, y + 0.015, -0.13, -0.09, C.frame);
  // the brick corner oversails the cut
  F.wall(rect(16.14, 16.92, 4.12, SHOP), [], C.black); S.wall(rect(0, k - 0.08, 4.12, SHOP), [], C.black); const [x, z] = [K1, K2].map(v => { const c = F.at(0), u = F.at(1); return [(v[0] - c[0]) * (u[0] - c[0]) + (v[1] - c[1]) * (u[1] - c[1]), (v[0] - c[0]) * -(u[1] - c[1]) + (v[1] - c[1]) * (u[0] - c[0])]; });
  F.tris([[x[0], 4.12, x[1]], [z[0], 4.12, z[1]], [F.len, 4.12, 0]], C.black);
}
