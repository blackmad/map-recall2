import type {BuildingTools} from './cultural-builders';
import {awning, letters, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Front, type P2, type Win} from './hand-block-kit';
import {front, line, windowKinds, type Line} from './canal-monument-row-kit';
import {at} from './quay-row-kit';
import {chimney, hipBoxes, joinShells, prisms, raiseBoxes, saddle, type HipBox} from './hip-block-kit';
import {founded} from './plain-front-kit';
import source from './rode-kruisstraat-2-footprints.json';

/**
 * Care home Philarood (2019), Rode Kruisstraat 2: two brick wings of two storeys under pitched roofs, a taller entrance block with two high
 * glazed bays, a glass-fronted hall between the wings and a garden on top of the parking floor, fenced all round. The outline comes from the
 * register, roof lines and floor levels from the national height scan; the street side and the garden ends are read from municipal panoramas
 * of 2019 to 2025. The long east side is seen from a distance: the kinds of window are right, the place of each one is evened out.
 */
const C = {brick: 'brick', slate: 'slate', frame: 'frame', dark: 'dark', deck: 'concrete', lawn: 'green', name: 'red', cloth: 'white', rail: 'bronze'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark);
type V2 = [number, number];
const EAVES = 6.1, RIDGE = 8.2, FLAT = 6.05, DECK = 0.1, PARKING = 2.6;
const [X, Y] = source.anchorRD, rd = (x: number, y: number): P2 => [124000 + x - X, Y - 486600 - y];

const french = (s: number, y0: number, w = 1.75): Win => at(s, w, [y0, y0 + 2.2], SASH(2, 1, {edge: 0.09, bar: 0.09, sill: false})), small = (s: number, w = 0.95, y0 = 3.6): Win => at(s, w, [y0, y0 + 1.5], SASH(1, 1, {edge: 0.08}));
/** An open rail of thin bars before a window or along the garden. */
function rail(t: BuildingTools, F: FR, s0: number, s1: number, y: number, h: number, out: number, step = 0.32) {
  const m = (s0 + s1) / 2, n = Math.max(2, Math.round((s1 - s0) / step));
  for (const v of [y + 0.08, y + h - 0.05]) slab(t, F.f, m, v, s1 - s0, 0.05, 0.05, C.rail, out);
  for (let k = 0; k <= n; k++) slab(t, F.f, s0 + 0.02 + k * (s1 - s0 - 0.04) / n, y, 0.035, h, 0.035, C.rail, out);
}
/** Brick wall with a gutter; `up` upper french windows get a rail. */
const wall = (tag: string, G: Line, low: number[], up: number[], slim: number[], more: (t: BuildingTools, F: FR) => void = () => {}, gutter = true): Front =>
  front(tag, G, [[99, C.brick]], [...low.map(s => french(s, 0.15)), ...up.map(s => french(s, 3.0)), ...slim.map(s => small(s))], (t, F) => {
    if (gutter) longBand(t, F, 0, F.len, EAVES - 0.16, EAVES + 0.02, 0.16, C.dark);
    for (const s of up) rail(t, F, s - 0.95, s + 0.95, 3.0, 0.95, 0.06);
    for (const s of low) slab(t, F.f, s, 2.35, 1.95, 0.12, 0.1, C.frame, 0); for (const s of up) slab(t, F.f, s, 5.2, 1.95, 0.12, 0.1, C.frame, 0); for (const s of slim) slab(t, F.f, s, 5.1, 1.15, 0.12, 0.1, C.frame, 0);
    more(t, F);
  });

export function buildRodeKruisstraat2(tools: BuildingTools) {
  // every height below is over the garden, which lies on the car park: its walls run on down to the car park's floor
  const lifted: BuildingTools = {...tools, add: (g, c, x, y, z, angle) => tools.add(g, c, x, (y ?? 0) + PARKING, z, angle), box: (x, y, z, w, h, d, c, angle) => tools.box(x, y + PARKING, z, w, h, d, c, angle)};
  const b = founded(lifted, PARKING, 0.08);
  const Lw = line(rd(166.21, 3058.77), rd(171.86, 3021.2)), Le = line(rd(199.4, 3016.4), rd(190.02, 3059.06));
  const on = (L: Line) => (s: number, d: number): P2 => [L.A[0] + L.U[0] * s + L.N[0] * d, L.A[1] + L.U[1] * s + L.N[1] * d], W = on(Lw), E = on(Le);
  const S1 = 24.33, S2 = 32.25, SE = Lw.L, D = -7.4;
  const west: HipBox[] = [{s: [0, S1], d: [0, D], levels: saddle(EAVES, RIDGE, 3.7)}, {s: [S1, S2], d: [0.57, -8.6], levels: saddle(6.45, 8.7, 4.55)}, {s: [S2, SE], d: [0, D], levels: saddle(EAVES, RIDGE, 3.7)},
    {s: [-1.4, 9.3], d: [D, -16], levels: saddle(EAVES, 8.1, 4.3)}, {s: [20, 29.7], d: [-8.62, -17.4], levels: saddle(EAVES, 8.5, 4.39)}];
  const east: HipBox[] = [{s: [0, 11.3], d: [0, -7.9], levels: saddle(EAVES, RIDGE, 3.95)}, {s: [11.3, Le.L], d: [0, -7.9], levels: saddle(EAVES, RIDGE, 3.95)}];
  const flat = [rd(176, 3050.6), rd(183.9, 3051.9), rd(186.3, 3041.5), rd(177.9, 3039.5)], ext = [rd(192.6, 3010.8), rd(199.4, 3012.1), rd(198.5, 3016.2), rd(191.8, 3014.8)];
  const deck = [rd(174.51, 3003.23), rd(210.52, 3010.27), rd(199.67, 3059.06), rd(190.02, 3059.06), rd(171.86, 3021.2)];
  const main = line(W(0, 0), W(S1, 0)), entrance = line(W(S1, 0.57), W(S2, 0.57)), wing = line(W(S2, 0), W(SE, 0)), gable = line(W(SE, 0), W(SE, D)), hall = line(W(29.7, -8.62), W(29.7, -17.4)), extS = line(ext[0], ext[1]), extE = line(ext[1], ext[2]);
  const eastEnd = line(E(0, -7.9), E(0, 0)), north = line(W(-1.4, -16), W(-1.4, D)), end = line(W(0, D), W(0, 0)), eastN = line(E(Le.L, 0), E(Le.L, -7.9));
  const fronts: Front[] = [
    front('rke', entrance, [[99, C.brick]], [at(3.95, 2.2, [0.1, 2.5], SASH(2, 1, {edge: 0.1, bar: 0.1, sill: false})), at(6.45, 2.0, [0.1, 2.5], SASH(2, 1, {edge: 0.14, bar: 0.14, sill: false})), at(3.95, 2.2, [2.95, 5.75], SASH(2, 1, {edge: 0.1, bar: 0.1, sill: false})), at(6.45, 2.0, [2.95, 5.75], SASH(2, 1, {edge: 0.1, bar: 0.1, sill: false}))], (t, F) => {
      longBand(t, F, 0, F.len, 6.28, 6.47, 0.16, C.dark); slab(t, F.f, 3.95, 2.56, 2.4, 0.32, 0.14, C.frame, 0); slab(t, F.f, 6.45, 2.56, 2.3, 0.32, 0.55, C.frame, 0);
      chimney(t, F, 6.9, 4.2, [8.2, 9.6], 0.8, 0.8, {brick: C.brick, cap: C.deck});
    }),
    wall('rkw', main, [2.2, 5.1, 8.3, 11.2, 14.6, 17.4, 20.2, 23.0], [3.6, 8.2, 13.7, 20.2], [1.2, 6.1, 10.8, 16.2, 17.8, 22.8]),
    wall('rks', wing, [4.0], [], [4.4], (t, F) => letters(t, F.f, 'PHILAROOD', 1.85, 4.35, 0.03, 0.055, 0.05, C.name)),
    front('rkg', gable, [[99, C.brick]], [2.1, 5.2].flatMap(s => [at(s, 1.5, [0.75, 2.3], SASH(2, 1)), at(s, 1.5, [3.6, 5.1], SASH(2, 1))]), (t, F) => { for (const s of [2.1, 5.2]) for (const y of [2.35, 5.15]) awning(t, F.f, s, y, 1.7, 0.55, 0.75, C.cloth); }),
    // the hall ends in glass: tall posts, two floors of panes and brick only along the roof's edge
    front('rkh', hall, [[99, C.brick]], [...[1.55, 3.45, 5.33, 7.23].flatMap(s => [at(s, 1.82, [0.1, 2.75], SASH(1, 1, {edge: 0.06, sill: false})), at(s, 1.82, [2.95, 5.85], SASH(1, 2, {edge: 0.06, sill: false}))])], (t, F) => { longBand(t, F, 0.5, F.len - 0.5, 2.72, 2.98, 0.08, C.frame); }),
    front('rkx', extS, [[99, C.brick]], [french(1.9, 0.15, 2.1), french(5.0, 0.15, 2.1)], (t, F) => { longBand(t, F, 0, F.len, 2.86, 3.04, 0.1, C.frame); rail(t, F, 0.15, F.len - 0.15, 3.0, 1.0, -0.12); for (const s of [1.9, 5.0]) awning(t, F.f, s, 2.4, 2.5, 0.5, 1.3, C.cloth); }),
    front('rky', extE, [[99, C.brick]], [], (t, F) => { longBand(t, F, 0, F.len, 2.86, 3.04, 0.1, C.frame); rail(t, F, 0.15, F.len - 0.15, 3.0, 1.0, -0.12); }),
    // the east wing's garden side, over the hall
    front('rkq', line(E(11.3, -7.9), E(0, -7.9)), [[99, C.brick]], [french(5.1, 3.1, 1.9), french(1.6, 3.1, 1.9), french(5.1, 0.15), french(1.6, 0.15)], () => {}),
    front('rkz', eastEnd, [[99, C.brick]], [french(2.4, 3.1, 1.9), french(5.4, 3.1, 1.9)], (t, F) => { for (const s of [2.4, 5.4]) awning(t, F.f, s, 5.3, 2.2, 0.45, 0.9, C.cloth); }),
    wall('rkl', line(E(0, 0), E(Le.L, 0)), Array.from({length: 13}, (_, k) => 2.3 + 3.25 * k), Array.from({length: 7}, (_, k) => 3.4 + 6.1 * k), Array.from({length: 12}, (_, k) => 1.2 + 6.1 * Math.floor(k / 2) + (k % 2 ? 4.4 : 0)).filter(s => s > 1.3)),
    wall('rkn', north, [2.2, 6.2], [], [2.2, 6.2]), front('rkm', end, [[99, C.brick]], [small(5.1)], () => {}), front('rko', eastN, [[99, C.brick]], [small(2.6), small(5.4), french(4, 0.15)], () => {}),
  ];
  const plain = prisms([{ring: flat, y: FLAT}, {ring: ext, y: 3.0}, {ring: deck, y: DECK}]);
  raiseBoxes(b, source, joinShells(hipBoxes(W, west), hipBoxes(E, east), plain), fronts, {wall: C.brick, roof: C.slate, ledge: C.deck, frame: C.frame, roofs: [C.slate, C.slate, C.slate, C.slate, C.slate, C.slate, C.slate, C.deck, C.deck, C.lawn]}, () => true);
  // the parking floor under the garden, seen where the ground falls away, with the fence on its edge
  for (const [p, q] of [[rd(174.51, 3003.23), rd(210.52, 3010.27)], [rd(210.52, 3010.27), rd(199.67, 3059.06)], [rd(199.67, 3059.06), rd(190.02, 3059.06)], [rd(171.86, 3021.2), rd(174.51, 3003.23)]] as [P2, P2][]) {
    const G = line(p, q), F = {f: {origin: G.A, tangent: G.U, n: G.N}, len: G.L} as unknown as FR; longBand(b, F, 0, G.L, 0, DECK + 0.06, 0.12, C.brick); rail(b, F, 0.1, G.L - 0.1, DECK + 0.06, 1.0, -0.1, 0.6);
  }
  // the roof ends stand up as brick gables
  const gables: [Line, number, number, number][] = [[gable, 3.7, EAVES, RIDGE], [end, 3.7, EAVES, RIDGE], [hall, 4.39, EAVES, 8.5], [north, 4.3, EAVES, 8.1], [eastEnd, 3.95, EAVES, RIDGE], [eastN, 3.95, EAVES, RIDGE], [line(W(S1, -8.6), W(S1, 0.57)), 4.585, 6.45, 8.7], [line(W(S2, 0.57), W(S2, -8.6)), 4.585, 6.45, 8.7]];
  for (const [G, m, y0, y1] of gables) poly(b, {origin: G.A, tangent: G.U, n: G.N}, m, y0, [[-m, 0], [G.L - m, 0], [0, y1 - y0]], 0.06, C.brick, -0.02);
}
