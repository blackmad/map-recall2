/**
 * The school on Revaleiland (BAG pand 0363100012246062, 2014): a square block in dark basket-weave brick with wide deep windows, a top
 * storey of tall narrow windows cut between brick piers and grey metal ones, a brick box hung over the entrances on the street and, on
 * the play yard, a two-storey terrace in a metal frame with a glass-railed deck. Read off straightened Gemeente Amsterdam panoramas
 * (2021-2025, CC BY 4.0), heights 3DBAG (CC BY 4.0).
 */
import type {BuildingTools} from './cultural-builders';
import {strut, type P2} from './modern-front-kit';
import {beginParts, box, buildMass, endParts, front, grid, placer, prow, type Design, type Item} from './newbuild-kit';
import source from './revaleiland-school-footprints.json';

const TOP = 17.6, METAL = 15.1, WY: [number, number][] = [[6, 8.25], [9.95, 12.1]];
const E: P2 = [-405.79, -155.97], N: P2 = [-443.88, -110.96], W: P2 = [-467.79, -131.32], S: P2 = [-429.69, -176.31];
const len = (a: P2, z: P2) => Math.hypot(z[0] - a[0], z[1] - a[1]);
const wide = (ts: [number, number][], ys = WY): Item[] => grid(ts, ys, {cols: 4, bars: [0.72], depth: 0.45});
const tall = (L: number): Item[] => { const n = Math.round((L - 0.6) / 1.38), step = (L - 0.6) / n; return Array.from({length: n}, (_, k) => ({t: 0.3 + step * (k + 0.5), w: 0.72, y: [13.6, 17.05] as [number, number], depth: 0.4, edge: 0.07})); };
/** ground openings: `T` tall window, `w` window, `d` door, `s` slats */
const ground = (list: [number, 'T' | 'w' | 'd' | 's', number?][]): Item[] => list.map(([t, k, w = 2]): Item => k === 'T' ? {t, w, y: [0.8, 4.1], cols: 1, depth: 0.35} : k === 'w' ? {t, w, y: [0.8, 3], cols: 2, depth: 0.35} : k === 's' ? {t, w, y: [0.05, 3], kind: 'gate'} : {t, w, y: [0.05, 3.9], kind: 'door', c: 'glass', depth: 0.35});
const peep = (ts: number[]): Item[] => ts.map(t => ({t, w: 0.7, y: [3.65, 4.35] as [number, number], depth: 0.35, edge: 0.06}));
const D = (L: number, items: Item[], tiles: number[]): Design => ({wall: 'brick', floors: [0, 4], cols: [], frame: 'frame', edge: 0.09, gate: 'bronze', railC: 'bronze', zones: [[METAL, TOP, 'concrete']], items: [...tall(L), ...items],
  boxes: tiles.flatMap(t => [1.05, 2.1, 3.2].map(y => [t - 0.12, t + 0.12, y, y + 0.3, 0.04, 'stone'] as [number, number, number, number, number, 'stone']))} as Design);

const NE = D(len(E, N), [...wide([[3.55, 4.8], [10.9, 4.9], [47.8, 4.9], [55, 4.7]]), ...wide([[18.1, 4.9], [25.7, 4.7], [33, 4.9], [40.6, 5]], [[10.35, 12.1]]),
  ...ground([[1.9, 'T'], [5.4, 'w'], [9.2, 'T'], [13, 'w', 1.7], [16.4, 'd', 1.9], [20.6, 'w'], [25.2, 'd'], [29.4, 'w', 1.9], [34, 'd'], [38.9, 'w'], [42.9, 'd', 1.9], [46, 's', 2.2], [49.7, 'd'], [53.6, 'w', 1.8], [57.2, 'T']]), ...peep([5.4, 13, 20.6, 29.4, 38.9, 53.6])], [0.35, 3.55, 7.3, 11.2, 47.8, 51.7, 55.4]);
const NW = D(len(N, W), [...wide([[4, 5.2], [11.8, 5.2], [19.6, 5.2], [27.4, 5.2]]), ...ground([[1.9, 'T'], [6, 'w'], [10, 'w'], [13.9, 'T'], [17.8, 'T'], [21.9, 'w'], [25.8, 'd'], [29.6, 'T']]), ...peep([6, 10, 21.9])], [0.4, 3.95, 8, 11.95, 15.85, 19.8, 23.85, 27.7, 31]);
const SE = D(len(S, E), [...wide([[4.4, 5.1], [12.1, 5.1], [19.8, 5.1], [27.4, 5.1]]), ...ground([[1.9, 'T'], [6, 'd'], [10, 'w'], [13.9, 'T'], [17.8, 'T'], [21.8, 'w'], [25.8, 'w'], [29.6, 'T']]), ...peep([10, 21.8, 25.8])], [0.4, 3.95, 8, 11.95, 15.85, 19.8, 23.8, 27.7, 31]);
const SW = D(len(W, S), [...wide([[3.6, 4.9], [10.8, 4.8], [47.9, 4.8], [55.2, 4.8]]), {t: 29, w: 28.6, y: [5.3, 12.25], kind: 'loggia', deep: 3, c: 'bronze', rail: 'none', cols: 16, bars: [0.52]},
  ...ground([[1.9, 'T'], [5.5, 'w'], [9.3, 'T'], [13.2, 'w'], [17, 'd', 1.8], [21, 'w', 1.8], [25, 'd', 1.8], [28.8, 'w', 1.8], [32.6, 'd', 1.8], [36.4, 'w', 1.8], [40.4, 'd', 1.8], [44.4, 'w', 1.8], [48.4, 'w', 1.8], [52.6, 'd', 1.8], [57, 'T']]), ...peep([5.5, 13.2, 21, 28.8, 36.4, 44.4, 48.4])], [0.35, 3.7, 7.4, 11.2, 15.1, 19, 23, 26.9, 30.7, 34.5, 38.4, 42.4, 46.4, 50.5, 54.8]);

export function buildRevaleilandSchool(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor);
  beginParts();
  buildMass(b, at, {ring: [E, N, W, S], top: TOP, c: 'brick', walls: [NE, NW, SW, SE]});
  // the brick box over the entrances, four wide panes and a metal edge along its top
  const F = front(at, E, N), Y = front(at, W, S);
  prow(b, F, [[14.4, 0], [14.4, 1.6], [44.4, 1.6], [44.4, 0]], 4.65, 10.1, 'brick', {top: 'slate'});
  const u = (t: number, o: number): P2 => { const L = len(E, N), k: P2 = [(N[0] - E[0]) / L, (N[1] - E[1]) / L]; return [E[0] + k[0] * t + k[1] * o, E[1] + k[1] * t - k[0] * o]; };
  buildMass(b, at, {ring: [u(14.8, 1.6), u(44, 1.6), u(44, 1.9), u(14.8, 1.9)].reverse() as P2[], y0: 5.1, top: 9.8, c: 'brick', roof: 'bronze', soffit: 'brick', walls: ['plain', 'plain', 'plain', 'plain'].map((_, i) => i === 0 ? {wall: 'brick', floors: [0, 4], cols: [], frame: 'frame', items: [[4.1, 6.1], [10.6, 3.9], [18.6, 3.9], [25, 6.1]].map(([t, w]) => ({t: 29.2 - t, w, y: [5.8, 9] as [number, number], cols: Math.round(w / 1.5), depth: 0.12}))} as Design : 'plain')});
  // the terrace on the yard: metal frame, columns, deck with a glass rail
  for (const [t0, t1, y0, y1] of [[14, 14.72, 5.3, 12.25], [43.28, 44, 5.3, 12.25], [14, 44, 12.25, 12.95]]) box(b, Y, t0, t1, y0, y1, 0, 0.18, 'concrete');
  const p = (t: number, o: number) => [Y.f.origin[0] + Y.f.tangent[0] * t + Y.f.n[0] * o, Y.f.origin[1] + Y.f.tangent[1] * t + Y.f.n[1] * o];
  for (const t of [21.9, 29.4, 36.9]) { const [x, z] = p(t, -0.4); strut(b, [x, 5.3, z], [x, 12.25, z], 0.14, 'concrete', 8); }
  prow(b, Y, [[14.1, 0], [14.1, 1.8], [43.9, 1.8], [43.9, 0]], 4.85, 5.3, 'concrete', {rail: 'glass', railC: 'bronze'});
  // white plant rooms and the ridge between them, seen from the bridges
  const house = (c: P2, w: number, d: number, h: number) => { const k: P2 = [0.761, 0.649], n: P2 = [-0.649, 0.761], q = (a: number, o: number): P2 => [c[0] + k[0] * a + n[0] * o, c[1] + k[1] * a + n[1] * o]; buildMass(b, at, {ring: [q(-w / 2, -d / 2), q(w / 2, -d / 2), q(w / 2, d / 2), q(-w / 2, d / 2)], y0: TOP - 0.01, top: h, c: 'sandstone', roof: 'sandstone', walls: ['plain', 'plain', 'plain', 'plain']}); };
  house([-449.5, -132.5], 10, 5, 20.2); house([-425.5, -160], 10, 5, 20.2); house([-436.5, -144], 10, 4.5, 18.6);
  endParts(b);
}
