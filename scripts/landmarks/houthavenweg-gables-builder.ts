/**
 * HOUTHAVENWEG, the gabled block round a raised court (BAG pand 0363100012247551, 2018, 72 homes): dark brown spout gables with hung
 * glass balconies on the two long water sides, white stair slots, a red block with a high screen wall and a brown block under a low
 * ridge at the south-west, a wing with orange shutters on the street, and a garage wall under the court. Read from Gemeente Amsterdam
 * panoramas (2021-2025, CC BY 4.0); heights 3DBAG less the street (its ground is 2.3 m lower). The court walls are inferred.
 */
import type {BuildingTools} from './cultural-builders';
import type {Col, P2} from './modern-front-kit';
import {beginParts, box, buildMass, buildRow, endParts, front, grid, placer, prow, rail, storeys, type Design, type House, type Item} from './newbuild-kit';
import source from './houthavenweg-gables-footprints.json';

/** a from the street front to the south-west, b from the south-east front to the north-west */
const q = (a: number, b: number): P2 => [-497.2 - 0.7625 * a - 0.647 * b, -44.9 - 0.647 * a + 0.7625 * b];
type Y2 = [number, number];
type Box = [number, number, number, number, number, Col];
const D = (wall: Col, items: Item[], boxes: Box[] = [], more: Partial<Design> = {}): Design => ({wall, floors: [0, 4], cols: [], frame: 'frame', railC: 'bronze', slab: 'bronze', door: 'bronze', gate: 'bronze', edge: 0.08, items, boxes, ...more} as Design);
const w = (ts: number[], ww: number, ys: Y2[], more: Partial<Item> = {}): Item[] => grid(ts.map(t => [t, ww]), ys, more);
const log = (t: number, ww: number, ys: Y2[], c: Col, deep = 1.4): Item[] => ys.map(y => ({t, w: ww, y, kind: 'loggia', deep, c, rail: 'none'}));
/** window and loggia storeys, ground first */
const WY: Y2[] = [[0.35, 2.85], ...storeys(4.35, 6, 3.05, 3)], LY: Y2[] = [[0.25, 2.9], ...storeys(3.55, 5.95, 3.05, 3)], UP = WY.slice(1), LUP = LY.slice(1);

// the large gable: loggia between tall lights with pale panels, the gable window over it
const GABLE = (W: number): Design => { const m = W / 2; return D('greyBrick', [...log(m, 2.2, LY, 'greyBrick'), ...w([m - 1.95, m + 1.95], 0.78, LUP.map(([a, z]): Y2 => [a + 0.35, z - 0.15])), ...w([m - 2.55, m + 2.55], 0.8, [WY[0]])],
  [...LUP.flatMap(([a, z]) => [-1, 1].map((k): Box => [m + k * 1.33 - 0.17, m + k * 1.33 + 0.17, a + 0.3, z, 0.07, 'concrete'])), [m - 1.55, m + 1.55, 12.12, 12.4, 0.1, 'stone']]); };
// the small gable: square lights, white blocks on the jambs, a downpipe
const SMALL = (W: number): Design => { const m = W / 2; return D('brick', [...log(m, 2, LY, 'brick'), ...w([m - 2.3, m + 2.3], 0.95, UP.map(([a]): Y2 => [a + 0.4, a + 1.6])), ...w([m - 2.3, m + 2.3], 0.95, [WY[0]])],
  [...LUP.flatMap(([, z]) => [-1, 1].map((k): Box => [m + k * 1.17 - 0.14, m + k * 1.17 + 0.14, z - 1.5, z - 1.15, 0.07, 'stone'])), [m - 1.15, m + 1.15, 12.12, 12.4, 0.1, 'stone']]); };
const STAIR = (W: number): Design => D('sandstone', [...log(W / 2 + 0.2, 2.2, LY.slice(0, 2), 'bronze', 1), ...w([W / 2 + 0.2], 2.2, UP.slice(1), {cols: 2})], [[0.12, 0.26, 0, 13.4, 0.1, 'bronze']]);
const court = (L: number, wall: Col, from = 0, to = L): Design => { const n = Math.max(1, Math.round((to - from) / 3.8)), s = (to - from) / n; return D(wall, Array.from({length: n}, (_, k) => from + s * (k + 0.5)).flatMap((m): Item[] => UP.flatMap(([a, z]): Item[] => [{t: m - s / 4, w: 1, y: [a - 0.25, z], kind: 'door', c: 'bronze'}, {t: m + s / 5, w: 1.5, y: [a + 0.4, z], cols: 2}]))); };

type Part = [number, (W: number) => Design, Partial<House>];
const big = (h: number, hi = 15.3): Partial<House> => ({top: 12.8, gable: {h, tip: 1.3, coping: 'greyBrick', win: [{t: 3.78, w: 1.4, y: [13.35, hi] as Y2, cols: 2}]}}), small: Partial<House> = {top: 12.8, gable: {h: 4.2, tip: 1.6, coping: 'brick'}};
const WHITE: Partial<House> = {top: 13.5};
const SE: Part[] = [[3.6, STAIR, WHITE], [7.55, GABLE, big(6.3)], [7.55, GABLE, big(6.3)], [7.55, GABLE, big(6.3)], [7.55, SMALL, small]];
const NW: Part[] = [[7.3, SMALL, small], [7.6, GABLE, big(6.3)], [7.7, GABLE, big(6.3)], [3.7, STAIR, WHITE]];

// the wing on the street, orange shutters on its two ends
const shut = (t: number, half: number, ww: number, ys: Y2[]): Box[] => ys.flatMap(([a, z]) => [-1, 1].map((k): Box => [t + k * (half + ww / 2 + 0.04) - ww / 2, t + k * (half + ww / 2 + 0.04) + ww / 2, a, z, 0.08, 'ochre']));
const WING_SE = D('pink', [...log(5.6, 2, LY, 'pink'), ...w([0.95, 2.6, 9.1, 10.75], 0.85, UP.map(([a]): Y2 => [a + 0.3, a + 1.6])), ...w([1, 2.6, 9.1, 10.75], 1, [WY[0]])], shut(5.6, 1, 0.62, LY));
const TALL: Y2[] = [[3.75, 5.5], [6.15, 8.55], [9.2, 11.6]];
const WING_NW = D('pink', [...w([3.75, 8.55], 1.3, TALL, {cols: 2, bars: [0.4]}), ...w([1.4, 6.2, 10.95], 0.95, [[4.05, 5.45], [7.05, 8.45], [10.1, 11.5]], {sill: [0.08, 0.06, 'concrete']}), {t: 3.6, w: 2.1, y: [0.05, 3.3], kind: 'door', c: 'glass', cols: 2, bars: [0.72]}, {t: 1.35, w: 1, y: [0.9, 2.3], kind: 'panel', c: 'bronze'}, {t: 6.3, w: 1, y: [0.9, 2.3], kind: 'panel', c: 'bronze'}],
  [...shut(3.75, 0.65, 0.5, TALL), ...shut(8.55, 0.65, 0.5, TALL), [2.35, 2.53, 0, 3.4, 0.1, 'concrete'], [4.67, 4.85, 0, 3.4, 0.1, 'concrete'], [2.35, 4.95, 3.42, 3.6, 0.12, 'concrete'], [7.4, 9.7, 3.52, 3.7, 0.1, 'concrete'], ...[3.75, 8.55].flatMap(t => [[t - 0.63, t + 0.63, 5.6, 6.05, 0.05, 'concrete'], [t - 0.63, t + 0.63, 8.65, 9.1, 0.05, 'concrete']] as Box[])]);
const SY: Y2[] = [[4.1, 5.7], [7.1, 8.75], [10.1, 11.75]];
const WING_NE = D('pink', [...w([1.75, 8.6, 16.1], 0.85, SY), ...w([3.65, 6.7, 11.5], 1.7, SY, {cols: 2}), ...log(14, 2.2, SY, 'pink'), {t: 3.2, w: 2.9, y: [0.7, 2.8], cols: 3}, {t: 7.1, w: 1, y: [0.05, 2.8], kind: 'door', c: 'bronze'}, {t: 10.7, w: 4.6, y: [0.05, 2.7], kind: 'gate', c: 'bronze'}, {t: 15.4, w: 2.8, y: [0.7, 2.8], cols: 2, bars: [0.55]}],
  [[1.35, 1.7, 2.45, 2.85, 0.06, 'stone'], [4.7, 5.05, 2.45, 2.85, 0.06, 'stone'], [6.1, 6.45, 2.45, 2.85, 0.06, 'stone'], [0, 18.5, 12.55, 12.85, 0.12, 'concrete'], [17.55, 17.67, 0, 12.5, 0.1, 'bronze']]);

// the north end house: gable to the street, long side to the water
const NORTH = D('brick', [...w([5.45], 1.3, UP.map(([a, z]): Y2 => [a - 0.55, z]), {cols: 2, bars: [0.35]}), ...w([1.6, 3.7, 7.3, 9.4], 0.8, UP), ...w([1.7, 3.8], 1.05, [[0.05, 2.6]], {kind: 'door', c: 'bronze'}), ...w([5.45, 7.3, 9.4], 0.85, [[1, 2.5]])],
  UP.flatMap(([a, z]) => [[4.55, 4.78, z - 0.55, z + 0.3, 0.07, 'stone'], [6.12, 6.35, z - 0.55, z + 0.3, 0.07, 'stone'], [4.78, 6.12, z + 0.05, z + 0.3, 0.07, 'stone'], [4.55, 4.78, a - 0.6, a - 0.1, 0.07, 'stone'], [6.12, 6.35, a - 0.6, a - 0.1, 0.07, 'stone']] as Box[]));
const NORTH_NW = D('brick', [...log(2.1, 2.1, LY, 'brick'), ...w([4.8, 6.7], 0.85, WY)], [[8.5, 8.62, 0, 12.4, 0.1, 'bronze'], [0, 8.7, 12.55, 12.85, 0.12, 'concrete']]);

// the south-west side: red with a high screen, brown under a low ridge
const RL: Y2[] = [...LY, [12.7, 15.1]], R5: Y2[] = [...WY, [13.5, 15.1]];
const RED = D('red', [3.9, 12.1].flatMap((t): Item[] => [...log(t, 2.1, RL, 'bronze'), ...w([t - 1.95, t + 1.95], 0.85, RL.map(([a, z]): Y2 => [a + 0.25, z - 0.1]), {bars: [0.3]}), ...w([t - 3.45, t + 3.45], 0.6, RL.slice(1).map(([a]): Y2 => [a + 0.9, a + 2]))]),
  [3.9, 12.1].flatMap((t): Box[] => [...RL.slice(1).flatMap(([a, z]) => [-1, 1].map((k): Box => [t + k * 1.28 - 0.18, t + k * 1.28 + 0.18, a + 0.2, z, 0.07, 'concrete'])), [t - 1.2, t + 1.2, 15.2, 15.5, 0.12, 'stone']]));
const BROWN = D('brick', [...w([1.7, 3.35, 7.8, 9.4, 15.3, 16.95, 21.4, 23], 0.78, R5), ...[5.55, 12.35, 19.15].flatMap(t => [...log(t, 2, LY, 'concrete'), ...w([t], 1.85, [R5[4]], {cols: 3})])],
  [[0, 25.4, 13, 13.15, 0.05, 'concrete'], ...[5.55, 12.35, 19.15].flatMap(t => [[t - 1.22, t - 1.02, 0.2, 12.05, 0.07, 'stone'], [t + 1.02, t + 1.22, 0.2, 12.05, 0.07, 'stone'], [t - 1.22, t + 1.22, 12.1, 12.35, 0.07, 'stone']] as Box[]), ...[0.35, 10.6, 14.1, 24.9].map((t): Box => [t, t + 0.12, 0, 12.95, 0.1, 'bronze']), [0, 12.7, 15.62, 15.95, 0.25, 'concrete'], [12.7, 25.4, 15.62, 15.95, 0.25, 'concrete']]);
const BROWN_SE = D('brick', [...w([2.4, 4.6, 6.9], 0.8, R5), ...log(9.7, 2, RL.slice(1), 'brick'), ...w([10], 0.8, [WY[0]])]);
const RED_NW = D('red', [...log(2.6, 2.1, RL, 'red'), ...w([5.2, 7.5, 9.7], 0.85, R5)]);

export function buildHouthavenwegGables(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), DECK = 3.6;
  const row = (parts: Part[]): House[] => parts.map(([W, d, h]) => ({w: W, top: 12.8, front: d(W), rear: court(W, d(W).wall), ...h} as House));
  buildRow(b, at, {front: [q(45.9, 0), q(12.1, 0)], rear: [q(45.9, 13), q(12.1, 13)], left: 'none', right: 'none', houses: row(SE)});
  buildRow(b, at, {front: [q(19.6, 43), q(45.9, 43)], rear: [q(19.6, 32.5), q(45.9, 32.5)], left: 'none', right: 'none', houses: row(NW)});
  buildRow(b, at, {front: [q(12.1, 0), q(0, 0)], rear: [q(12.1, 18.7), q(0, 18.7)], left: court(18.7, 'pink', 0.3, 5.5), right: WING_NE, houses: [{w: 12.1, top: 12.8, front: WING_SE, rear: WING_NW, gable: {h: 4.1, tip: 6.8, coping: 'pink', rear: false, win: [{t: 5.6, w: 1.2, y: [13.1, 15.2], cols: 2}, {t: 3.15, w: 0.8, y: [13.4, 14.9]}, {t: 8.05, w: 0.8, y: [13.4, 14.9]}]}}]});
  buildRow(b, at, {front: [q(10.9, 32.1), q(10.9, 43)], rear: [q(19.6, 32.1), q(19.6, 43)], left: court(8.7, 'brick'), right: NORTH_NW, houses: [{w: 10.9, top: 12.8, front: NORTH, rear: D('brick', []), gable: {h: 4.1, tip: 5.3, coping: 'concrete', win: [{t: 5.45, w: 1.3, y: [13, 14.9], cols: 2, bars: [0.35]}, {t: 3.7, w: 0.8, y: [13.4, 14.9]}, {t: 7.3, w: 0.8, y: [13.4, 14.9]}]}}]});
  buildRow(b, at, {front: [q(57.9, 0), q(45.9, 0)], rear: [q(57.9, 25.4), q(45.9, 25.4)], left: BROWN, right: court(25.4, 'brick', 13.2, 25.2), houses: [{w: 12, top: 15.9, front: BROWN_SE, rear: D('brick', []), gable: {h: 1.6, tip: 0.4, coping: 'concrete'}}]});
  beginParts();
  // the wing's screen gable to the street corner, a dormer on its long side
  buildMass(b, at, {ring: [q(11.2, 17.6), q(0.9, 17.6), q(0.9, 18.72), q(11.2, 18.72)], y0: 12.79, top: 16.95, c: 'pink', walls: ['plain', 'plain', D('pink', [...w([2.85, 7.65], 1.3, [[13.15, 14.75]], {cols: 2}), ...w([5.3], 0.9, [[13.4, 14.7]])], [...shut(2.85, 0.65, 0.5, [[13.15, 14.75]]), ...shut(7.65, 0.65, 0.5, [[13.15, 14.75]])]), 'plain']});
  buildMass(b, at, {ring: [q(3, 2.5), q(0.35, 2.5), q(0.35, 4.8), q(3, 4.8)], y0: 12.79, top: 14.2, c: 'concrete', walls: ['plain', D('concrete', w([1.15], 1.7, [[13, 13.9]], {cols: 2})), 'plain', 'plain']});
  // the red block and its high screen wall
  buildMass(b, at, {ring: [q(57.9, 43), q(57.9, 25.4), q(45.9, 25.4), q(45.9, 43)], top: 16.4, c: 'red', walls: [RED, {d: 'plain', from: 15.9}, court(17.6, 'red', 0.3, 7), RED_NW]});
  buildMass(b, at, {ring: [q(57.9, 43), q(57.9, 25.4), q(56.7, 25.4), q(56.7, 43)], y0: 16.39, top: 19.1, c: 'red', walls: [D('red', [], [[0.3, 7.5, 16.85, 17.2, 0.1, 'stone'], [8.4, 16, 16.85, 17.2, 0.1, 'stone']]), 'plain', 'plain', 'plain']});
  // the hung balconies
  const hang = (A: P2, B: P2, ts: number[], half: number, ys: Y2[], c: Col = 'concrete', kind: 'glass' | 'bars' = 'glass') => { const F = front(at, A, B); for (const t of ts) for (const [y] of ys) prow(b, F, [[t - half, 0], [t - half, 1.05], [t + half, 1.05], [t + half, 0]], y - 0.24, y - 0.02, c, {rail: kind, railC: 'bronze'}); };
  hang(q(45.9, 0), q(12.1, 0), [7.38, 14.93, 22.48], 1.5, LUP); hang(q(45.9, 0), q(12.1, 0), [30.03], 1.15, LUP);
  hang(q(12.1, 0), q(0, 0), [5.6], 1.1, LUP, 'concrete');
  hang(q(19.6, 43), q(45.9, 43), [11.1, 18.75], 1.5, LUP); hang(q(19.6, 43), q(45.9, 43), [3.65], 1.15, LUP, 'concrete', 'bars');
  hang(q(57.9, 43), q(57.9, 25.4), [3.9, 12.1], 1.35, RL.slice(1)); hang(q(57.9, 25.4), q(57.9, 0), [5.55, 12.35, 19.15], 1.3, LUP);
  // the raised court with its garage wall and beds, the stair up to it along the wing
  buildMass(b, at, {ring: [q(45.9, 13), q(12.4, 13), q(12.4, 32.5), q(45.9, 32.5)], top: DECK, c: 'brick', roof: 'concrete', walls: ['none', D('brick', w([11.2, 16], 2.4, [[0.05, 2.7]], {kind: 'gate', c: 'bronze'}), [...[9.7, 12.7, 14.5, 17.5].map((t): Box => [t - 0.2, t + 0.2, 2.35, 2.75, 0.06, 'stone'])]), 'none', 'none']});
  rail(b, front(at, q(12.4, 21), q(12.4, 32)), 0, 11, DECK, -0.1, 'bars', 'bronze', false);
  for (const v of [20.5, 25.5]) buildMass(b, at, {ring: [q(37, v - 1.1), q(24, v - 1.1), q(24, v + 1.1), q(37, v + 1.1)], y0: DECK - 0.01, top: DECK + 0.6, c: 'green', roof: 'green', walls: ['plain', 'plain', 'plain', 'plain']});
  const S = front(at, q(0, 18.7), q(12.38, 18.7)); for (let k = 0; k < 9; k++) box(b, S, 7.6 + k * 0.52, 12.36, 0.4 * k, 0.4 * (k + 1), 0, 1.9, 'stone');
  // galleries along the court
  for (const [A, B, L] of [[q(12.4, 13), q(45.6, 13), 33.2], [q(45.6, 32.5), q(12.4, 32.5), 33.2], [q(45.9, 14.6), q(45.9, 30.9), 16.3]] as [P2, P2, number][]) { const F = front(at, A, B), n = Math.ceil(L / 11.5); for (const y of [6.95, 10]) for (let k = 0; k < n; k++) prow(b, F, [[L * k / n + 0.02, 0], [L * k / n + 0.02, 1.5], [L * (k + 1) / n - 0.02, 1.5], [L * (k + 1) / n - 0.02, 0]], y - 0.22, y, 'concrete', {rail: 'bars', railC: 'bronze'}); }
  endParts(b);
}
