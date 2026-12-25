/**
 * De Rede, Haparandaweg 708-744 (BAG pand 0363100012243292, 2015): a white house with a shallow gable, its glazing shifted floor by
 * floor behind black louvres and four deep framed boxes; on the Houthavenkade two narrow gabled houses with timber louvres. Read
 * off straightened Gemeente Amsterdam panoramas (2021-2025, CC BY 4.0); heights 3DBAG.
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, type Col, type FR} from './modern-front-kit';
import {put} from './nearbar-kit';
import {beginParts, box, buildMass, dress, endParts, frontOf, gableWall, grid, placer, plot, rail, saddle, slab, type Design, type Item} from './newbuild-kit';
import {raisedLettering} from './ornament-kit';
import source from './de-rede-footprints.json';

const L = 12.87, SH = 28.7, TIP = 30.8, H = 9.5, EAVE = 16, RIDGE = 17.7, DECK = 4.3;
const W = (t0: number, t1: number, y0: number, y1: number, cols: number, more: Partial<Item> = {}): Item => ({t: (t0 + t1) / 2, w: t1 - t0, y: [y0, y1], cols, ...more});
type Boxes = NonNullable<Design['boxes']>;
/** a deep frame round a window */
const ring = (t0: number, t1: number, y0: number, y1: number, out: number, c: Col, e = 0.26): Boxes => [[t0, t0 + e, y0, y1, out, c], [t1 - e, t1, y0, y1, out, c], [t0 + e, t1 - e, y1 - e, y1, out, c], [t0 + e, t1 - e, y0, y0 + e, out, c]];
type Lou = [t0: number, t1: number, y0: number, y1: number];
const base = (k: number) => 3.65 + 3 * (k - 1);
/** glass and louvres of the street wall, storey by storey: from, to, panes (0 = a black louvre) */
const FLOORS: [number, number, number][][] = [
  [[0.5, 2.1, 2], [2.16, 2.8, 0], [4.1, 6.4, 3], [7.7, 11.1, 4], [11.16, 11.75, 0], [11.81, 12.2, 1]],
  [[0.5, 0.75, 1], [0.81, 1.3, 0], [1.36, 3, 2], [3.3, 6.9, 5], [8, 9.05, 1]],
  [[4, 6.9, 4], [7.75, 10.75, 4], [10.81, 12.2, 0]],
  [[0.5, 0.75, 1], [0.81, 1.35, 0], [1.41, 3.1, 2], [4, 7, 4], [8, 9.7, 2], [9.76, 10.3, 0], [10.36, 12.2, 2]],
  [[0.5, 2.2, 2], [2.26, 2.8, 0], [2.86, 6.5, 5], [7.75, 9.05, 1]],
  [[0.5, 3.5, 4], [8.2, 12.2, 4]],
  [[0.5, 3.9, 4], [4.8, 5.4, 0], [5.46, 7, 2], [8.2, 12.2, 4]],
];
const LOU: Lou[] = [], items: Item[] = [];
FLOORS.forEach((f, i) => { const y = base(i + 1); for (const [a, z, n] of f) { if (n) items.push(W(a, z, y + 0.25, y + 2.75, n)); else { LOU.push([a, z, y + 0.25, y + 2.75]); items.push(W(a, z, y + 0.25, y + 2.75, 1, {kind: 'panel', c: 'dark'})); } } });
/** the four boxes: from, to, storey, colour */
const BOXES: [number, number, number, Col][] = [[9.2, 12.7, 2, 'green'], [0.1, 3.4, 3, 'concrete'], [9.2, 12.7, 5, 'green'], [4.2, 7.4, 6, 'green']];
for (const [a, z, k] of BOXES) { const y = base(k); items.push(W(a + 0.32, z - 0.32, y + 0.25, y + 2.8, 3)); }
/** a floor band, left out where a box hangs before it */
const band = (k: number): Boxes => { const cut = BOXES.filter(x => x[2] === k || x[2] === k - 1).sort((p, q) => p[0] - q[0]), e = [0, ...cut.flatMap(x => [x[0], x[1]]), L]; return e.flatMap((a, i): Boxes => i % 2 || e[i + 1] - a < 0.3 ? [] : [[a, e[i + 1], base(k) - 0.12, base(k) + 0.1, 0.07, 'white']]); };
const STREET: Design = {wall: 'white', floors: [0], cols: [], frame: 'white', items: [...items,
  W(0.5, 3.1, 0.1, 3.25, 3, {bars: [0.72]}), W(4.1, 5.05, 0.04, 2.6, 1, {kind: 'door', c: 'glass'}), W(4.1, 5.05, 2.68, 3.25, 1), W(5.15, 6.85, 0.95, 3.25, 1, {bars: [0.4]}),
  W(7.8, 8.3, 0.6, 3.25, 1), W(8.4, 9.3, 0.04, 2.45, 1, {kind: 'door', c: 'concrete'}), W(8.4, 9.3, 2.55, 3.25, 1), W(9.6, 12.1, 0.05, 2.95, 1, {kind: 'gate'}),
  W(0.5, 3.6, 24.9, 27.9, 4, {bars: [0.3]}), W(4.7, 6.2, 24.9, 27.9, 2, {bars: [0.3]}), W(6.26, 7, 24.9, 27.9, 1, {kind: 'panel', c: 'dark'}), W(7.06, 12.2, 24.9, 27.9, 5, {bars: [0.3]})],
  boxes: [...[1, 2, 3, 4, 5, 6, 7, 8].flatMap(band), ...BOXES.flatMap(([a, z, k, c]) => ring(a, z, base(k) - 0.08, base(k) + 3.12, 0.6, c))]};
/** Garden side: a stack of framed balconies, white-framed glazing beside it. */
const K = [2, 3, 4, 5, 6, 7].map(base);
const REAR: Design = {wall: 'white', floors: [0], cols: [], frame: 'white', railC: 'bronze', slab: 'concrete', items: K.flatMap((y, k): Item[] => [
  W(0.7, 3.5, y + 0.12, y + 2.6, 3, {kind: 'balcony', bw: 3.6, deep: 1.9}), W(4.6, 6.6, y + 0.4, y + 2.6, 2), W(7.3, 8.3, y + 0.4, y + 2.6, 1),
  W(9.2, 12, y + 0.12, y + 2.6, 3, k % 2 ? {} : {kind: 'balcony', bw: 3.3, deep: 1.3})])};
const ATTIC: Design = {wall: 'white', floors: [0], cols: [], frame: 'white', items: [W(0.7, 5.6, 25.5, 28.1, 5), W(7.2, 12.1, 25.5, 28.1, 5)]};
/** The quay: louvres (0) and glass, both houses; a rail before some of the French windows. */
const QF: [number, number, [number, number, number][]][] = [
  [0.25, 3.55, [[0.65, 1.45, 1], [1.51, 2.35, 0], [2.41, 2.95, 1], [6.9, 7.45, 1], [7.51, 8.35, 0], [8.41, 9.05, 1]]],
  [4.2, 6.85, [[0.65, 2.2, 2], [2.26, 3.05, 0], [3.11, 3.9, 1], [6, 6.75, 1], [6.81, 8.35, 2], [8.41, 9.15, 0]]],
  [7.3, 9.8, [[0.65, 2.2, 2], [2.26, 3.05, 0], [3.11, 4.4, 2], [5.2, 6.7, 2], [6.76, 7.5, 0], [7.56, 9.1, 2]]],
  [10.25, 12.65, [[0.65, 1.35, 1], [1.41, 2.2, 0], [3.1, 4.4, 2], [6, 6.7, 1], [6.76, 7.5, 0], [7.56, 9.1, 2]]],
  [13.15, 15.6, [[0.65, 3.6, 4], [3.66, 4.4, 0], [5.2, 5.95, 0], [6.01, 9.1, 4]]]];
const QL: Lou[] = [], qi: Item[] = QF.flatMap(([y0, y1, f]) => f.map(([a, z, n]) => { if (!n) QL.push([a, z, y0, y1]); return n ? W(a, z, y0, y1, n) : W(a, z, y0, y1, 1, {kind: 'panel', c: 'copper'}); }));
const RAILS: [number, number, number][] = [[3.11, 3.9, 4.2], [6, 6.75, 4.2], [0.65, 2.2, 7.3], [7.56, 9.1, 7.3], [0.65, 1.35, 10.25], [3.75, 4.4, 10.25], [6, 6.7, 10.25], [8.3, 9.1, 10.25], [1.4, 2.85, 13.15], [6.8, 8.35, 13.15]];
const door = (a: number): Item[] => [W(a, a + 1, 0.04, 2.35, 1, {kind: 'door', c: 'white'}), W(a, a + 1, 2.42, 3.55, 1)];
const QUAY: Design = {wall: 'white', floors: [0], cols: [], frame: 'white', items: [...qi, ...door(3.35), ...door(5.15)],
  boxes: [...[3.85, 7.05, 9.98, 12.9].map((y): Boxes[number] => [0, H, y - 0.12, y + 0.12, 0.1, 'white']), [0, 0.3, 0.75, 16, 0.1, 'white'], [4.55, 4.95, 0.75, 16, 0.1, 'white'], [H - 0.3, H, 0.75, 16, 0.1, 'white'], ...[[0, 0.3], [4.55, 4.95], [H - 0.3, H]].map(([a, z]): Boxes[number] => [a, z, 0, 0.72, 0.07, 'bronze'])]};
const side = (front: number, back: number): Design => ({wall: 'white', floors: [0], cols: [], frame: 'white', items: [...grid([[front, 1]], [[4.4, 6.8], [7.4, 9.8], [10.4, 12.8], [13.3, 15.4]].filter((_, k) => k % 2 === 1) as [number, number][], {bars: [0.4]}), ...grid([[back, 1]], [[7.4, 9.8], [13.3, 15.4]], {bars: [0.4]})]});
const BACK: Design = {wall: 'white', floors: [0], cols: [], frame: 'white', items: grid([[2.4, 2.8], [7.1, 2.8]], [[4.5, 6.8], [7.4, 9.8], [10.3, 12.6]], {cols: 3})};
const TOPB: Design = {wall: 'white', floors: [0], cols: [], frame: 'white', items: grid([[2.4, 2.8], [7.1, 2.8]], [[13.55, 15.6]], {cols: 3})};

/** Slats over a recessed louvre panel. */
function slats(b: BuildingTools, F: FR, list: Lou[], c: Col, step: number) {
  addPolys(b, F.f, list.flatMap(([a, z, y0, y1]) => { const n = Math.round((y1 - y0) / step), d = (y1 - y0) / n; return Array.from({length: n}, (_, k) => ({pts: [[a + 0.05, y0 + d * k + 0.05, -0.02], [z - 0.05, y0 + d * k + 0.05, -0.02], [z - 0.05, y0 + d * k + d * 0.6, -0.02], [a + 0.05, y0 + d * k + d * 0.6, -0.02]] as [number, number, number][]})); }), c);
}

export function buildDeRede(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), s = plot([-527.43, 87.45], [-537.24, 79.09]), q = plot([-508.19, 50.06], [-500.97, 56.2]), D = 15.8, D2 = 18.4;
  beginParts();
  // the street house under its shallow gable, the last bay at the garden a storey lower
  const F = frontOf(at, s(0, 0), s(L, 0)), R = frontOf(at, s(L, D), s(0, D)), R2 = frontOf(at, s(L, D2), s(0, D2));
  buildMass(b, at, {ring: slab(s, 0, L, 0, D), top: SH, c: 'white', walls: [STREET, 'plain', {d: ATTIC, from: 25.3}, 'plain']});
  buildMass(b, at, {ring: slab(s, 0, L, D, D2), top: 25.3, c: 'white', walls: ['none', 'plain', REAR, 'plain']});
  gableWall(b, F, 0, L, SH, SH, TIP, 'white'); gableWall(b, R, 0, L, SH, SH, TIP, 'white'); saddle(b, F, 0, L, D, SH, TIP, 'slate');
  slats(b, F, [...LOU, [6.26, 7, 24.9, 27.9]], 'bronze', 0.25);
  for (const [t0, t1, y] of [[5.4, 6.3, 3.9], [5.2, 6.1, 6.9]]) rail(b, F, t0, t1, y, 0.12, 'bars', 'bronze', false, 0.95);
  put(b, F.f, raisedLettering({text: 'de Rede', heightM: 0.34, maxWidthM: 1.4, depthM: 0.04}).geometry, 6, 2.45, -0.1, 'white');
  put(b, F.f, raisedLettering({text: '710-744', heightM: 0.3, maxWidthM: 1.4, depthM: 0.04}).geometry, 6, 2, -0.1, 'white');
  rail(b, R2, 0.1, L - 0.1, 25.3, -0.15, 'bars', 'bronze', false);
  // the quay houses: two gables with timber boarding behind white bars
  const Q = frontOf(at, q(0, 0), q(H, 0)), V = 10.4, V2 = 12.5, B = frontOf(at, q(H, V), q(0, V));
  buildMass(b, at, {ring: slab(q, 0, H, 0, V), top: EAVE, c: 'white', walls: ['none', side(1.9, 7.5), {d: TOPB, from: 13.2}, side(V - 1.9, V - 7.5)]});
  dress(b, Q, QUAY, 0, EAVE);
  buildMass(b, at, {ring: slab(q, 0, H, V, V2), top: 13.2, c: 'white', walls: ['none', 'plain', BACK, 'plain']});
  rail(b, frontOf(at, q(H, V2), q(0, V2)), 0.1, H - 0.1, 13.2, -0.12, 'bars', 'bronze', false);
  slats(b, Q, QL, 'bronze', 0.21);
  for (const [t0, t1, y] of RAILS) rail(b, Q, t0, t1, y, 0.06, 'bars', 'bronze', false, 0.95);
  for (const k of [0, 1]) {
    const t0 = k * H / 2, t1 = t0 + H / 2;
gableWall(b, Q, t0, t1, EAVE, EAVE + 0.05, RIDGE, 'white');
    // the boarding, white bars over it
    const m = (t0 + t1) / 2, a = t0 + 0.55, z = t1 - 0.55, y0 = EAVE + 0.08, up = (t: number) => EAVE - 0.2 + (RIDGE - EAVE) * (1 - Math.abs(t - m) / (H / 4));
    addPolys(b, Q.f, [{pts: [[a, y0, 0.04], [z, y0, 0.04], [z, up(z), 0.04], [m, up(m), 0.04], [a, up(a), 0.04]]}], 'copper');
    addPolys(b, Q.f, [1, 2, 3, 4].map(k => { const t = a + (z - a) * k / 5, e = 0.05; return {pts: [[t - e, y0, 0.08], [t + e, y0, 0.08], [t + e, up(t + e), 0.08], [t - e, up(t - e), 0.08]]}; }), 'white');
    gableWall(b, B, t0, t1, EAVE, EAVE + 0.05, RIDGE, 'white'); saddle(b, Q, t0, t1, V, EAVE + 0.05, RIDGE, 'slate');
  }
  // the raised garden over the garage, its stair in the alley
  buildMass(b, at, {ring: slab(q, -3.3, H, V2, 41 - D2), top: DECK, c: 'concrete', roof: 'ochre', walls: ['plain', 'plain', 'none', 'plain']});
  buildMass(b, at, {ring: slab(q, -3.3, -1.95, 4.5, V2), top: DECK, c: 'concrete', roof: 'concrete', walls: ['plain', 'plain', 'none', 'plain']});
  const N = 14, v0 = 1.2, dv = (V2 - 1.4 - v0) / N;
  for (let i = 0; i < N; i++) buildMass(b, at, {ring: slab(q, -1.9, -0.06, v0 + i * dv, v0 + (i + 1) * dv), top: DECK * (i + 1) / N, c: 'concrete', roof: 'concrete', walls: [{d: 'plain', from: DECK * i / N}, 'none', 'none', 'plain']});
  buildMass(b, at, {ring: slab(q, -1.9, -0.06, V2 - 1.4, V2), top: DECK, c: 'concrete', roof: 'concrete', walls: ['none', 'none', 'none', 'none']});
  rail(b, frontOf(at, q(-3.3, 4.5), q(-1.95, 4.5)), 0.05, 1.3, DECK, -0.1, 'bars', 'bronze', false);
  // its handrail, sloping with the steps
  const S = frontOf(at, q(-1.9, V2 - 1.4), q(-1.9, v0)), run = V2 - 1.4 - v0;
  addPolys(b, S.f, [{pts: [[0, DECK + 0.95, 0.03], [run, 1.05, 0.03], [run, 1.12, 0.03], [0, DECK + 1.02, 0.03]]}, ...Array.from({length: 24}, (_, k) => { const t = 0.05 + (run - 0.1) * k / 23, y = DECK * (1 - t / run); return {pts: [[t - 0.02, y + 0.05, 0.03], [t + 0.02, y + 0.05, 0.03], [t + 0.02, y + 1, 0.03], [t - 0.02, y + 1, 0.03]] as [number, number, number][]}; })], 'bronze');
  // the steel service stair beside the quay house: a ladder in a cage up to the roof
  const Y = frontOf(at, q(0, V), q(0, 0));
  for (const t of [0.5, 1.15]) box(b, Y, t, t + 0.07, DECK, EAVE + 1.2, 0.35, 0.42, 'bronze');
  for (let y = DECK + 0.6; y < EAVE + 1; y += 0.6) box(b, Y, 0.57, 1.15, y, y + 0.05, 0.36, 0.41, 'bronze');
  endParts(b);
}
