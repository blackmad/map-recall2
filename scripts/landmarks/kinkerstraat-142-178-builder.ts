import type {BuildingTools} from './cultural-builders';
import {beamBoard, drawArcade} from './arcade-kit';
import {faceRetailBay} from './hand-block-kit';
import {CANOPY, FASCIA_Y} from './kinkerstraat-canopy-kit';
import {Front, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {balcony as slabBalcony, flushFaces, opening, type FR} from './modern-front-kit';
import {bracket, brickHead, course, dormer, drawCells, fan, flat, frontGable, mansard, pui, rowPlan, sash, sweep, type Cell, type Door} from './shop-row-kit';

/**
 * Kinkerstraat 142-178 (even side, 11 BAG panden, 92 m), from 178 eastward.
 *
 * Read off Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto the front, from straight before it: recording_2025-06-30_05-16-46_00404
 * and _00406 (168-178), _00408 and _00411 (160-166), _00411 and _00413 (156-158), _00413 to _00418 (144-154), _00420 (142), and the
 * leafless b_20241211_0838_Track43_Sphere_00051 to _00060 behind the trees. Heights are above the pavement.
 *  - 168-178: the 1989 block over a deep canopy with a glass-block terrace (kinkerstraat-canopy-kit.ts, one design with 180-184): tall windows
 *    with a grey panel at the foot, balcony stacks, a low top storey under a flat parapet with four hoist beams.
 *  - 160-166: brown brick with yellow bands, orange heads with yellow blocks, a toothed frieze, slate slope with flat-headed hoist dormers.
 *  - 156-158: dark brick infill with a stepped-up gable, wide windows each storey different, a stack of loggias in the middle.
 *  - 144-154: four red-brown houses, three axes to a stair, white panelled cornices, pedimented hoist dormers on a tiled slope.
 *  - 142: dark brick with white bands and keystones, tiled lunettes, a stepped gable.
 * Outline: BAG. Roof heights: 3DBAG. The court has no public view: plain windows, inferred.
 */
const C = {
  brick: 'brick', block: 'greyBrick', infill: 'ochre', band: 'pink', dark: 'bronze', yellow: 'blue', orange: 'copper', stone: 'stone', frame: 'frame', black: 'paintBlack',
  conc: 'concrete', roof: 'slate', wood: 'red', grey: 'green', blocks: 'canopyGlass', step: 'gold',
} as const satisfies Record<string, Col>;
const P = rowPlan([-35.24, 24.16], [49.4, -11.94]), W0 = 24.0, W1 = 40.55, W2 = 52.0, W3 = 57.75, W4 = 63.65, W5 = 87.6, END = 92.0;

export function buildKinkerstraat142_178(_w: number, _d: number, b: BuildingTools) {
  const F = new Front(b, P(0), P(END)); roofs(b); canopyBlock(b, F); yellowRow(b, F); infill(b, F); redRow(b, F); stepped(b, F); shops(F);
}

// ---- roofs, court ---------------------------------------------------------------------------------------------------------------------------------
const box = (a: number, e: number, o0: number, o1: number): P2[] => [P(a, o0), P(e, o0), P(e, o1), P(a, o1)];
/** A slope over a rectangle of the row from height y0 at o0 to y1 at o1. */
function slope(a: number, e: number, o0: number, o1: number, y0: number, y1: number, wall: Col): Cell {
  const p = P(a, o0), q = P(a, o1), L2 = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
  return {ring: box(a, e, o0, o1), h: v => y0 + (y1 - y0) * ((v[0] - p[0]) * (q[0] - p[0]) + (v[1] - p[1]) * (q[1] - p[1])) / L2, roof: C.roof, wall};
}
function roofs(b: BuildingTools) {
  const c: Cell[] = [], deck = (a: number, e: number, o0: number, o1: number, y: number, w: Col, plain = false) => c.push(flat(box(a, e, o0, o1), y, C.conc, w, plain));
  const steep = (a: number, e: number, back: number, eave: number, y: number, run: number, w: Col) => c.push(...mansard([P(a), P(e)], [P(e, back), P(a, back)], eave, y, run, {tile: C.roof, deck: C.conc, wall: w}));
  deck(0, 14.9, 0, -10.1, 15.3, C.block); deck(14.9, W0, 0, -12.6, 15.3, C.block); deck(0, 14.9, -10.1, -11.7, 12.5, C.block); deck(0, 14.9, -11.7, -16.2, 4.2, C.block); deck(0.4, 6.2, -16.2, -20.4, 4.2, C.block); deck(14.9, W0, -12.6, -16.2, 4.1, C.block);
  steep(W0, W1, -10.3, 13.4, 15.7, 1.15, C.band); deck(W0, W1, -10.3, -12.1, 13.05, C.band); deck(27.8, W1, -12.1, -16.2, 3.2, C.band);
  deck(W1, W2, 0, -10.8, 13.45, C.infill); deck(W1, W2, -10.8, -14.5, 4.35, C.infill); deck(W1, W2, -14.5, -16.2, 6.8, C.infill);
  for (const [a, e, y, o, back, foot] of [[W2, W3, 15.05, -8.1, -10.8, 12.7], [W3, W4, 15.0, -6.9, -10.6, 12.7], [W4, W5, 15.9, -7.9, -10.5, 12.75]]) { steep(a, e, o, foot, y, 2.3, C.brick); c.push(slope(a, e, o, back, y, 12.5, C.brick)); }
  deck(W2, W3, -10.8, -16.2, 3.3, C.brick); deck(W3, W4, -10.6, -15.7, 3.4, C.brick); deck(69.4, 81.4, -10.5, -15.7, 3.4, C.brick); deck(85.4, W5, -10.5, -15.7, 3.4, C.brick);
  steep(W5, END, -15.1, 12.4, 15.5, 1.2, C.dark);
  drawCells(b, c, [[P(0), P(END)], [P(0, -20.4), P(0)], [P(END), P(END, -15.1)]], {rows: [[1.0, 2.8], [5.0, 6.8], [7.8, 9.6], [10.4, 12.0]], frame: C.frame});
  // party walls: 180 on the left, open where the walk under the canopy runs on; 140 on the right
  const W = new Front(b, P(0, -16.2), P(0)), E = new Front(b, P(END), P(END, -15.1)), s = W.len - CANOPY.setbackM;
  W.wall([[0, 0], [s, 0], [s, CANOPY.soffitM], [W.len, CANOPY.soffitM], [W.len, 15.3], [6.1, 15.3], [6.1, 12.5], [4.5, 12.5], [4.5, 4.2], [0, 4.2]], [], C.block); E.wall([[0, 0], [E.len, 0], [E.len, 15.5], [1.2, 15.5], [0, 12.4]], [], C.dark);
}

// ---- small parts ------------------------------------------------------------------------------------------------------------------------------------
const irons = (F: Front, ts: number[], ys: number[]) => { for (const t of ts) for (const y of ys) { F.box(t - 0.045, t + 0.045, y - 0.22, y + 0.22, 0, 0.07, C.black); F.box(t - 0.09, t + 0.09, y - 0.04, y + 0.08, 0.015, 0.085, C.black); } };
const bar = (F: Front, h: Hole, y = 0.3) => F.box(h.t - h.w / 2 + 0.02, h.t + h.w / 2 - 0.02, h.y0 + y, h.y0 + y + 0.045, 0.01, 0.055, C.black);
const sillAt = (F: Front, h: Hole, c: Col, th = 0.1) => F.box(h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, h.y0 - th, h.y0, 0, 0.1, c);
const beam = (F: Front, t: number, y: number, c: Col, out = 1.0) => F.prism(rect(t - 0.08, t + 0.08, y - 0.11, y + 0.11), 0, out, c);
/** A frame with free lights: glass behind, `lights` cut out of it. */
function pane(F: Front, h: Hole, lights: P2[][], glass: Col = 'glass', o = 0) { F.face(outline(h), [], o - 0.135, glass); F.face(outline(h), lights, o - 0.07, C.frame); }
/** A recess behind the front with a glazed wall at its back. */
function recess(F: Front, h: Hole, depth: number, wall: Col, doors: Hole[]) {
  F.rim(outline(h), -depth, -0.18, wall, true); F.wall(outline(h), doors, wall, -depth, 0.14); for (const d of doors) sash(F, d, {o: -depth, split: 0.74});
}
const railing = (F: Front, a: number, e: number, y: number, o: number, h = 0.9) => { F.box(a, e, y + h - 0.05, y + h, o - 0.05, o, C.black); F.box(a, e, y + 0.06, y + 0.1, o - 0.05, o, C.black); const n = Math.round((e - a) / 0.14); for (let k = 0; k <= n; k++) { const t = a + 0.015 + (e - a - 0.03) * k / n; F.box(t - 0.012, t + 0.012, y, y + h - 0.05, o - 0.04, o - 0.015, C.black); } };

// ---- 168-178 ----------------------------------------------------------------------------------------------------------------------------------------
const TALL = [3.1, 4.83, 6.55, 8.77, 10.5, 12.28, 19.24, 20.95, 22.66], TOPS = [1.4, 3.1, 4.83, 6.55, 8.77, 10.5, 12.28, 13.97, 15.75, 17.55, 19.24, 20.95, 22.66], STACK: P2[] = [[0.02, 2.05], [13.36, 18.1]];
const TIERS: P2[] = [[4.3, 6.7], [7.0, 9.38], [9.7, 12.08]], PIERS: P2[] = [[5.68, 6.12], [10.08, 10.42], [14.42, 14.86], [18.95, 19.3]];
function canopyBlock(b: BuildingTools, F: Front) {
  const {soffitM, setbackM, outM} = CANOPY, o0 = P(0), o1 = P(1), R: FR = {f: {origin: o0, tangent: [o1[0] - o0[0], o1[1] - o0[1]], n: [-(o1[1] - o0[1]), o1[0] - o0[0]]}, len: W0};
  const tall = TIERS.flatMap(([y0, y1]) => TALL.map((t): Hole => ({t, w: 1.16, y0, y1}))), top = TOPS.map((t): Hole => ({t, w: t === 15.75 ? 1.3 : 1.16, y0: 13.1, y1: 14.55})), nook = TIERS.flatMap(([y0, y1]) => STACK.map(([a, e]): Hole => ({t: (a + e) / 2, w: e - a, y0, y1: y1 + 0.1})));
  F.wall([[0, soffitM], [23.5, soffitM], [23.5, 0], [W0, 0], [W0, 15.3], [0, 15.3]], [...tall, ...top, ...nook], C.block, 0, 0.18);
  for (const h of tall) {
    // a grey panel at the foot, the window over it, a light on top
    const a = h.t - h.w / 2 + 0.09, e = h.t + h.w / 2 - 0.09, y = h.y0 + 0.62; pane(F, h, [rect(a, e, h.y0 + 0.08, y - 0.04), rect(a, e, y + 0.05, h.y1 - 0.66), rect(a, e, h.y1 - 0.57, h.y1 - 0.08)]); F.patch(a, e, h.y0 + 0.08, y - 0.04, -0.1, C.conc);
    F.box(h.t - h.w / 2 - 0.03, h.t + h.w / 2 + 0.03, h.y0 - 0.17, h.y0, 0, 0.05, C.conc); bar(F, h, 0.86);
  }
  for (const h of top) { pane(F, h, [rect(h.t - h.w / 2 + 0.09, h.t + h.w / 2 - 0.09, h.y0 + 0.09, h.y1 - 0.09)]); bar(F, h, 0.26); F.box(h.t - h.w / 2, h.t + h.w / 2, h.y0 - 0.06, h.y0, 0, 0.05, C.conc); }
  for (const [y0, y1] of TIERS) course(F, 0, W0, {y0: y1 - 0.65, y1: y1 - 0.59, c: C.stone, out: 0.035}, [...tall, ...nook]);
  // the balcony stacks, cut into the block: glazed doors behind, slabs with iron railings before them
  nook.forEach((h, i) => { const [a, e] = STACK[i % 2], y0 = h.y0 + 0.1, y1 = h.y1 - 0.12, D = (t: number, w: number, y = y0): Hole => ({t, w, y0: y, y1}); recess(F, h, 0.95, C.conc, i % 2 ? [D(a + 0.7, 0.9, y0 + 0.8), D(a + 1.62, 0.8), D(e - 1.62, 0.8), D(e - 0.7, 0.9, y0 + 0.8)] : [D(1.35, 0.8), D(0.5, 0.75, y0 + 0.8)]); if (i % 2) F.box((a + e) / 2 - 0.06, (a + e) / 2 + 0.06, h.y0, h.y1, -0.95, 0.02, C.conc); });
  for (const [y0] of TIERS.slice(1)) for (const [a, e] of [[0.02, 2.15], [13.07, 15.6], [15.86, 18.35]]) slabBalcony(b, R, a, e - a, 1.15, y0 + 0.08, {r: 0.05, slabT: 0.24, railH: 0.95, rail: C.black, slab: C.conc});
  F.box(-0.02, W0 + 0.02, 15.24, 15.38, -0.3, 0.06, C.stone); for (const t of [7.65, 23.72]) F.box(t - 0.05, t + 0.05, 5.2, 15.24, 0, 0.09, C.stone); for (const t of [4.85, 10.4, 15.7, 21.2]) beam(F, t, 15.0, C.black);
  // the canopy, its glass-block terrace and the walk under it with the shops
  terrace(F);
  const front = drawArcade(b, R, {s: [0, 23.5], y: [0.06, soffitM], setbackM, piers: PIERS, pierDepthM: 0.45, columns: [], columnR: 0, columnInM: 0, closed: [false, true], colours: {back: C.block, pier: C.conc, soffit: C.conc, floor: C.conc, column: C.conc}});
  for (const [p, q] of [[0.15, 5.75], [6.05, 14.5]]) faceRetailBay(b, front, p, q, [0.11, 3.12], {front: 'w01-157', setbackM, canopySoffitM: soffitM, signs: beamBoard(...FASCIA_Y, outM + 0.01, setbackM)});
  // 168-174 are homes: two entrances, a white door between glazed lights each
  for (const [p, q] of [[15.2, 18.7], [19.5, 22.7]]) for (let k = 0, w = (q - p) / 4; k < 4; k++) opening(b, front, p + (k + 0.5) * w, k === 2 ? 0.1 : 0.45, w - 0.16, k === 2 ? 2.95 : 2.6, {depth: 0.2, edge: 0.08, bar: 0.07, frame: k === 2 ? C.frame : C.black, cols: 1, bars: k === 2 ? [0.9, 2.1] : [1.75]});
  flushFaces(b);
}

/** The canopy and its glass-block parapet, to the measures of the canopy kit (the row runs on in kinkerstraat-182-184), its joints standing clear of the blocks. */
function terrace(F: Front) {
  const {outM: o, soffitM, fasciaM, slabM, parapetM} = CANOPY, y0 = slabM + 0.08, y1 = parapetM - 0.07, n = 7, step = W0 / n, m = 14;
  F.box(0, W0, soffitM, slabM - 0.14, 0, o - 0.06, C.conc); F.box(0, W0, soffitM - 0.01, fasciaM, 0, o, C.conc); F.box(0, W0, slabM - 0.14, slabM, 0, o + 0.1, C.conc);
  F.box(0, W0, y0, y1, o - 0.1, o - 0.04, C.blocks); F.box(0, W0, slabM - 0.01, y0, o - 0.13, o + 0.03, C.conc); F.box(0, W0, y1, parapetM, o - 0.13, o + 0.03, C.conc); F.box(0, W0, parapetM + 0.09, parapetM + 0.13, o - 0.07, o - 0.03, C.black);
  for (let k = 0; k <= n; k++) { const t = Math.min(W0 - 0.05, Math.max(0.05, k * step)); F.box(t - 0.05, t + 0.05, y0 - 0.02, parapetM + 0.09, o - 0.125, o + 0.02, C.conc); }
  for (const y of [1, 2].map(k => y0 + (y1 - y0) * k / 3)) F.box(0, W0, y - 0.018, y + 0.018, o - 0.05, o + 0.005, C.conc);
  for (let k = 0; k < n; k++) for (let j = 1; j < m; j++) { const t = (k + j / m) * step; F.box(t - 0.018, t + 0.018, y0, y1, o - 0.05, o + 0.008, C.conc); }
}

// ---- 160-166 ----------------------------------------------------------------------------------------------------------------------------------------
function yellowRow(b: BuildingTools, F: Front) {
  const at = [25.42, 27.29, 29.45, 31.29, 33.45, 35.3, 37.5, 39.35], w = 1.26, holes = [[5.35, 7.15, 0], [8.15, 9.97, 0.16], [10.75, 12.55, 0]].flatMap(([y0, y1, r]) => at.map((t): Hole => ({t, w, y0, y1: y1 + r, rise: r, seg: 6})));
  F.wall(rect(W0, W1, 3.95, 13.5), holes, C.band, 0, 0.18);
  for (const y of [5.18, 6.32, 7.98, 9.12, 10.55, 11.72]) course(F, W0, W1, {y0: y, y1: y + 0.14, c: C.yellow, out: 0.035}, holes, 0.02);
  holes.forEach((h, i) => { sash(F, {...h, y1: h.y1 - (h.rise ?? 0), rise: 0}, {split: 0.64, bars: [1, 0]}); if (h.rise) F.face(outline({...h, y0: h.y1 - h.rise - 0.02}), [], -0.06, C.frame); sillAt(F, h, C.stone, 0.07); bar(F, h, 0.28); brickHead(F, h, C.orange, i < 16 ? 0.3 : 0.22, 0.045); if (i < 16) fan(F, h, C.yellow, {y: h.rise ? 0.02 : 0.02, th: 0.33, lean: 0.1, w: 0.16, key: 0.2, out: 0.075}); else for (const k of [-1, 0, 1]) F.box(h.t + k * 0.56 - 0.1, h.t + k * 0.56 + 0.1, h.y1, h.y1 + 0.22, 0, 0.075, C.yellow); });
  F.box(W0, W1, 12.82, 12.9, 0, 0.07, C.band); F.dentils(W0 + 0.05, W1 - 0.05, 12.9, 13.04, 0.24, 0.5, 0.1, C.orange); F.box(W0, W1, 13.04, 13.12, 0, 0.13, C.band);
  sweep(b, [P(W0), P(W1)], [[0, 13.12], [0.15, 13.14], [0.3, 13.48], [0, 13.52]], C.conc); sweep(b, [P(W0), P(W1)], [[0, 13.5], [0.42, 13.5], [0.5, 13.6], [0.52, 14.02], [0.44, 14.08], [-0.3, 14.08], [-0.3, 13.95]], C.stone);
  sweep(b, [P(W0, -1.15), P(W1, -1.15)], [[0.1, 15.5], [0.1, 15.62], [0.22, 15.66], [0.22, 15.78], [-0.15, 15.78], [-0.15, 15.69]], C.stone);
  for (const t of [26.35, 30.35, 34.4, 38.45]) dormer(F, t, 14.05, {w: 1.12, h: 1.2, glass: [0.84, 0.92], crown: 'flat', depth: 1.3, o: -0.1, cap: C.conc});
  for (const t of [24.18, 40.42]) F.box(t - 0.05, t + 0.05, 4.8, 13.4, 0, 0.1, C.stone);
  F.run([[0, 4.12], [0.05, 4.12], [0.4, 4.2], [0.42, 4.3], [0.05, 4.78], [0, 4.8]], W0 + 0.02, W1 - 0.02, C.grey); // the sloped lead canopy over the shops
}

// ---- 156-158 ----------------------------------------------------------------------------------------------------------------------------------------
function infill(b: BuildingTools, F: Front) {
  const g = (a: number, e: number, y0: number, y1: number): Hole => ({t: (a + e) / 2, w: e - a, y0, y1}), wide = [g(41.93, 44.53, 4.68, 6.55), g(41.93, 44.53, 10.75, 12.6)], tall = g(41.4, 43.2, 7.38, 9.95), two = [g(49.9, 51.25, 5.05, 6.72), g(49.9, 51.25, 8.25, 9.92), g(49.9, 51.25, 11.17, 12.82)], tiny = [5.66, 8.67, 11.6].map(y => g(48.67, 49.2, y, y + 0.55));
  const nook = [g(45.73, 47.6, 4.5, 6.72), g(45.42, 47.9, 7.8, 9.55), g(45.73, 47.6, 10.52, 12.88)];
  F.wall(rect(W1, W2, 4.1, 13.2), [...wide, tall, ...two, ...tiny, ...nook], C.infill, 0, 0.18);
  for (const h of wide) { const a = h.t - h.w / 2, e = h.t + h.w / 2, m = h.y0 + 0.46; pane(F, h, [rect(a + 0.09, a + 0.45, m, h.y1 - 0.09), rect(a + 0.09, a + 0.45, h.y0 + 0.09, m - 0.08), rect(a + 0.55, a + 1.47, m, h.y1 - 0.09), rect(a + 0.55, a + 1.47, h.y0 + 0.09, m - 0.08), rect(a + 1.59, e - 0.09, m, h.y1 - 0.09), rect(a + 1.59, e - 0.09, h.y0 + 0.09, m - 0.08)]); }
  pane(F, tall, [0, 1].flatMap(k => { const a = tall.t - 0.8 + k * 0.84; return [rect(a, a + 0.76, 7.48, 8.36), rect(a, a + 0.76, 8.46, 9.85)]; }));
  for (const h of two) pane(F, h, [rect(h.t - 0.58, h.t - 0.07, h.y0 + 0.1, h.y1 - 0.1), rect(h.t + 0.07, h.t + 0.58, h.y0 + 0.1, h.y1 - 0.1)]); for (const h of tiny) pane(F, h, [rect(h.t - 0.16, h.t + 0.16, h.y0 + 0.1, h.y1 - 0.1)]);
  for (const h of [...wide, tall, ...two, ...tiny]) { F.box(h.t - h.w / 2 - 0.02, h.t + h.w / 2 + 0.02, h.y0 - 0.06, h.y0, 0, 0.05, C.conc); if (h.w > 1) brickHead(F, h, C.infill, 0.2, 0.045); }
  for (const h of nook) { recess(F, h, 1.5, C.infill, [{t: h.t - h.w / 4, w: h.w / 2 - 0.2, y0: h.y0 + 0.08, y1: h.y1 - 0.15}, {t: h.t + h.w / 4, w: h.w / 2 - 0.2, y0: h.y0 + 0.7, y1: h.y1 - 0.15}]); railing(F, h.t - h.w / 2, h.t + h.w / 2, h.y0, -0.05, 0.85); brickHead(F, h, C.infill, 0.2, 0.045); }
  // the crown: a low parapet on the left, the gable's slanted shoulders
  const top: P2[] = [[W1, 13.2], [W2, 13.2], [W2, 13.85], [49.85, 13.85], [48.95, 14.8], [46.1, 14.8], [44.9, 13.7], [W1, 13.7]]; frontGable(F, top, [], C.infill, 0.35);
  F.box(W1, 44.85, 13.28, 13.86, 0, 0.09, C.stone); for (const [p, q] of [[[44.9, 13.72], [46.1, 14.82]], [[46.1, 14.82], [48.95, 14.82]], [[48.95, 14.82], [49.85, 13.87]], [[49.85, 13.87], [W2, 13.87]]] as [P2, P2][]) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n: P2 = [-(q[1] - p[1]) / L * 0.09, (q[0] - p[0]) / L * 0.09]; F.prism([p, q, [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]], -0.4, 0.05, C.conc); }
  beam(F, 46.75, 14.3, C.yellow, 1.1); F.box(W1 + 0.02, W2 - 0.02, 4.02, 4.14, 0, 0.16, C.conc);
}

// ---- 144-154 ----------------------------------------------------------------------------------------------------------------------------------------
const HOUSES: {t0: number; t1: number; at: number[]; up: number; dorm: number[]; black?: boolean}[] = [
  {t0: W2, t1: W3, at: [53.22, 54.95, 56.9], up: 0, dorm: [55.0], black: true}, {t0: W3, t1: W4, at: [58.98, 60.96, 62.66], up: 0, dorm: [60.83]},
  {t0: W4, t1: 75.55, at: [64.75, 66.55, 68.55, 70.95, 72.95, 74.66], up: 0.18, dorm: [66.6, 72.6]}, {t0: 75.55, t1: W5, at: [76.76, 78.55, 80.55, 82.8, 84.8, 86.58], up: 0.05, dorm: [78.6, 84.57]},
];
function redRow(b: BuildingTools, F: Front) {
  for (const {t0, t1, at, up, dorm, black} of HOUSES) {
    const w = 1.15, holes = [[3.72, 5.75], [6.62, 8.75], [9.65, 11.72]].flatMap(([y0, y1]) => at.map((t): Hole => ({t, w, y0, y1})));
    F.wall(rect(t0, t1, 3.45, 13.0 + up), holes, C.brick, 0, 0.18);
    for (const h of holes) {
      if (black) { F.face(outline(h), [outline({...h, w: w - 0.14, y0: h.y0 + 0.05, y1: h.y1 - 0.07})], -0.03, C.stone); sash(F, {...h, w: w - 0.1, y1: h.y1 - 0.04}, {split: 0.63, frame: C.black, edge: 0.07, o: -0.02}); } else sash(F, h, {split: 0.63, bars: [1, 0]});
      sillAt(F, h, C.stone); if (h.y0 > 4) bar(F, h, 0.26); brickHead(F, h, C.orange, 0.26, 0.045);
    }
    const gap = at.slice(1).map((t, k) => (t + at[k]) / 2); irons(F, [t0 + 0.28, ...gap, t1 - 0.28], [6.18, 9.1]);
    const y = 12.12 + up, m = (o: number, v: number): P2 => [o, y + v]; sweep(b, [P(t0 + 0.01), P(t1 - 0.01)], [m(0, 0), m(0.09, 0), m(0.09, 0.1), m(0.05, 0.14), m(0.05, 0.76), m(0.14, 0.8), m(0.28, 0.9), m(0.42, 0.96), m(0.46, 1.16), m(-0.3, 1.16), m(-0.3, 1.02)], C.stone);
    const q = [t0 + 0.2, ...gap, t1 - 0.2]; for (let k = 1; k < q.length; k++) { const a = q[k - 1] + 0.22, e = q[k] - 0.22; F.rim(rect(a, e, y + 0.24, y + 0.64), 0.05, 0.085, C.stone); F.face(rect(a, e, y + 0.24, y + 0.64), [rect(a + 0.06, e - 0.06, y + 0.3, y + 0.58)], 0.085, C.stone); }
    for (const t of [t0 + 0.16, t1 - 0.16]) bracket(F, t, y + 0.18, y + 0.92, C.stone, 0.17, 0.32);
    for (const t of dorm) dormer(F, t, 13.2 + up, {w: 1.3, h: 1.08, glass: [0.9, 0.8], crown: black ? 'flat' : 'pediment', depth: 2.2, o: -0.25, cap: C.conc});
  }
  for (const t of [W3, 75.5]) F.box(t - 0.04, t + 0.04, 3.5, 12.1, 0, 0.08, C.conc);
}

// ---- 142 ---------------------------------------------------------------------------------------------------------------------------------------------
function stepped(b: BuildingTools, F: Front) {
  const at = [88.42, 89.66, 90.91], w = 0.92, m = 89.68, holes = [[4.25, 6.35, 0.15], [7.15, 9.12, 0.15], [9.95, 11.88, 0.46]].flatMap(([y0, y1, r]) => at.map((t): Hole => ({t, w, y0, y1: y1 + r, rise: r, seg: r > 0.2 ? 10 : 6})));
  F.wall(rect(W5, END, 3.9, 13.0), holes, C.dark, 0, 0.18);
  for (const y of [5.66, 6.24, 8.44, 9.02, 11.3, 11.88]) course(F, W5, END, {y0: y, y1: y + 0.12, c: C.stone, out: 0.045}, holes, 0.02); F.box(W5, END, 13.0, 13.1, 0, 0.08, C.stone);
  const key = (t: number, y: number) => F.slab([[t - 0.07, y], [t + 0.07, y], [t + 0.12, y + 0.3], [t - 0.12, y + 0.3]], 0, 0.1, C.stone);
  holes.forEach((h, i) => { const r = h.rise!, y = h.y1 - r; sash(F, {...h, y1: y, rise: 0}, {split: 0.68}); F.face(outline({...h, y0: y}), [], -0.05, i < 6 ? C.frame : C.yellow); if (i > 5) for (let k = 0; k < 4; k++) F.box(h.t - 0.3 + k * 0.17, h.t - 0.21 + k * 0.17, y + 0.08, y + 0.2, -0.05, -0.015, C.orange); brickHead(F, h, C.dark, 0.24, 0.05); key(h.t, h.y1 + 0.06); sillAt(F, h, C.stone, 0.07); bar(F, h, 0.26); });
  const q: Hole = {t: m, w: 0.92, y0: 13.12, y1: 14.75, rise: 0.44, seg: 10}, half: P2[] = [[2.0, 13.1], [2.0, 13.75], [1.66, 13.85], [1.66, 14.4], [1.3, 14.4], [1.3, 15.05], [0.8, 15.05], [0.8, 15.8]];
  frontGable(F, [...half.map(([h, y]): P2 => [m + h, y]), ...[...half].reverse().map(([h, y]): P2 => [m - h, y])], [q], C.dark, 0.4); sash(F, {...q, y1: 14.31, rise: 0}, {split: 0, bars: [1, 0]}); F.face(outline({...q, y0: 14.31}), [], -0.05, C.yellow); brickHead(F, q, C.dark, 0.2, 0.05); key(m, 14.8);
  for (const [a, e, y] of [[1.62, 2.06, 13.75], [1.26, 1.72, 14.4], [0.76, 1.36, 15.05]]) for (const k of [-1, 1]) F.box(Math.min(m + k * a, m + k * e), Math.max(m + k * a, m + k * e), y, y + 0.12, -0.44, 0.08, C.stone); F.box(m - 0.86, m + 0.86, 15.8, 15.9, -0.44, 0.08, C.conc);
  for (const k of [-1, 1]) F.box(m + k * 1.06 - 0.6, m + k * 1.06 + 0.6, 14.18, 14.28, 0, 0.05, C.stone); beam(F, m + 0.02, 15.3, C.black); F.box(91.86, 91.96, 3.9, 13.0, 0, 0.09, C.conc); void b;
}

// ---- ground floors ------------------------------------------------------------------------------------------------------------------------------------
function shops(F: Front) {
  const door = (t: number, c: Col = C.grey, w = 0.88, top = 2.62): Door => ({t, w, y: 2.15, top, c, frame: c === C.stone ? C.stone : C.black}), base = {trim: false, board: false} as const;
  pui(F, {...base, t0: W0, t1: W1, top: 4.12, c: C.band, head: 2.95, bays: [[24.65, 28.05], [30.6, 34.3], [36.75, 40.2]], doors: [door(29.1, C.grey, 0.95, 2.95), door(35.5, C.grey, 0.95, 2.95)], plinth: C.step});
  F.box(24.6, 40.25, 3.0, 3.12, 0, 0.06, C.grey);
  // 156-158: grey stucco piers, a second pane and the stair door on the right
  pui(F, {...base, t0: W1, t1: W2, top: 4.1, c: C.conc, head: 3.1, bays: [[41.9, 48.2]], doors: [{t: 41.02, w: 0.62, y: 2.2, top: 3.1, c: C.grey, frame: C.grey}, door(50.4, C.conc, 1.08, 3.1)], lights: [{t: 49.15, w: 0.92, y0: 0.15, y1: 3.1}], plinth: C.grey});
  // 154: brown timber
  pui(F, {...base, t0: W2, t1: W3, top: 3.5, c: C.wood, head: 2.72, bays: [[52.55, 56.55]], doors: [door(57.15, C.wood, 0.78, 2.72)], piers: [52.24, 56.66, 57.65], pierW: 0.2, plinth: C.step}); F.run([[0, 3.05], [0.1, 3.08], [0.14, 3.3], [0.32, 3.4], [0.34, 3.5], [0, 3.58]], W2 + 0.05, W3 - 0.05, C.wood);
  // 152: black
  pui(F, {...base, t0: W3, t1: W4, top: 3.5, c: C.black, head: 2.72, bays: [[59.4, 63.35]], doors: [door(58.72, C.black)], piers: [57.9, 59.28, 63.5], pierW: 0.18, plinth: C.step}); F.box(W3 + 0.04, W4 - 0.04, 2.85, 3.44, 0, 0.14, C.black);
  // 148-150 and 144-146: white piers, a stair door beside every shop, black or white boards
  pui(F, {...base, t0: W4, t1: 75.55, top: 3.5, c: C.stone, head: 2.6, bays: [[64.05, 68.15], [71.27, 74.25]], doors: [door(68.85, C.conc), door(70.6, C.black), door(75.02, C.black, 0.85)], piers: [63.85, 68.28, 69.75, 71.12, 74.42], pierW: 0.2, plinth: C.step});
  pui(F, {...base, t0: 75.55, t1: W5, top: 3.5, c: C.stone, head: 2.6, bays: [[77.2, 80.12], [83.1, 87.2]], doors: [{...door(76.3, C.stone, 0.85), glass: true}, door(80.8, C.conc, 0.8), door(82.42, C.conc, 0.8)], piers: [75.72, 77.05, 80.26, 81.6, 82.95, 87.4], pierW: 0.2, plinth: C.step});
  for (const [a, e, c] of [[63.8, 69.7, C.stone], [69.8, 75.45, C.black], [75.65, 81.6, C.conc], [81.7, 87.5, C.black]] as const) F.box(a, e, 2.84, 3.4, 0, 0.13, c);
  F.box(W2, W5, 3.44, 3.56, 0, 0.17, C.conc);
  // 142: a high cream front
  pui(F, {...base, t0: W5, t1: END, top: 3.92, c: C.stone, head: 2.62, bays: [[87.95, 90.2]], doors: [door(90.85, C.conc, 0.85)], piers: [87.75, 90.32, 91.55], pierW: 0.18, plinth: C.step}); F.box(W5 + 0.05, END - 0.2, 2.8, 3.82, 0, 0.3, C.stone); F.box(W5, END, 3.86, 3.98, 0, 0.36, C.conc);
}
