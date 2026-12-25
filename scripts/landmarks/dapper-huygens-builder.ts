/**
 * Four blocks read from the street: the Dapperstraat corner with its portrait panels, the long block with slanting balconies on the Woltera
 * van Reesstraat, Herengracht 293 with the older front behind it on the Singel, and the brick towers on a shop floor in the Huygensstraat.
 *
 * Metres read off grids over the panoramas of 2016 to 2025, CC BY 4.0, heights counted from the street in front, scaled on the AHN roofs and
 * the BAG outlines. Guessed: courts and rear walls, the two thirds of the Herengracht front that no panorama shows square on (drawn as the
 * same grid), and the open decks between the Huygensstraat towers, which stood in scaffolding in 2025.
 */
import type {BuildingTools} from './cultural-builders';
import {slab, type P2} from './modern-front-kit';
import {disc, extrude, span, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {type streetLine, yard} from './antoniesbreestraat-builder';
import {each, lineAt, side} from './amsteldijk-stirumstraat-builder';

const dark = {frame: 'greyBrick', edge: 0.08} as const, pale = {frame: 'stone', edge: 0.09} as const;
type Line = ReturnType<typeof streetLine>;
const wins = (ps: P2[], ys: number[], h: number, o: Partial<Light> = {}): Light[] => ps.flatMap(([p, q]) => ys.map(y => span(p, q, y, h, {...pale, cols: q - p > 1.3 ? 2 : 1, sill: 'stone', ...o})));

export function buildModernDapperstraat271(tools: BuildingTools) {
  const b = up(tools, 0.2, 0), s = lineAt(b, [-232.529, -524.166])([-203.41, -500.16], [-243.96, -515.62]), P = 10.75, E = 7.5;
  /** A square panel with the dark profile of a head on it. */
  const head = (l: Line, t: number, y: number, c: 'blue' | 'pink') => { slab(b, l.F.f, t, y, 1.15, 1.15, 0.09, c, -0.03); extrude(b, l.P, disc(t, y + 0.68, 0.27, 10, 0.32), 'v', -0.14, -0.03, 'greyBrick'); extrude(b, l.P, [[t - 0.4, y + 0.06], [t + 0.4, y + 0.06], [t + 0.14, y + 0.42], [t - 0.14, y + 0.42]], 'v', -0.13, -0.03, 'greyBrick'); };
  /** A small balcony: slab, front rail and two sides in dark red. */
  const rail = (l: Line, p: number, q: number, y: number, d = 0.9) => { l.body(l.box(p, q, -d, 0.08), y - 0.18, y - 0.06, 'stone'); for (const h of [0.08, 0.92]) l.body(l.box(p + 0.03, q - 0.03, -d + 0.03, -d + 0.09), y + h, y + h + 0.06, 'pink'); for (let t = p + 0.05; t < q - 0.02; t += 0.3) l.body(l.box(t, t + 0.05, -d + 0.035, -d + 0.085), y - 0.02, y + 0.95, 'pink'); for (const t of [p + 0.03, q - 0.09]) l.body(l.box(t, t + 0.06, -d + 0.05, 0.05), y + 0.92, y + 0.98, 'pink'); };
  // the low row: four pairs of houses, each with a white box over the shared porch
  s.body([[0, 0], [43.35, 0], [43.35, 9.4], [32.86, 9.35], [32.85, 11.7], [1.52, 11.65], [1.5, 14.9], [-1.48, 14.9], [-1.47, 9.28], [0, 9.28]], -9, E, 'brick', {0: each(4, i => { const c = 5.4 + i * P, shops = i === 3; return [span(c - 4.0, c - 1.3, 5.45, 1.75, {...pale, cols: 3}), span(c + 1.2, c + 4.1, 5.45, 1.75, {...pale, cols: 3}), ...(shops ? [span(c - 4.0, c - 1.0, 0.4, 3.0, {...dark, back: 'greyBrick', cols: 3}), span(c + 0.4, c + 4.4, 0.6, 2.9, {...dark, cols: 3, shop: true})] : [span(c - 4.0, c - 1.3, 2.75, 1.9, {...pale, cols: 2}), span(c + 1.5, c + 4.1, 2.75, 1.9, {...pale, cols: 2}), span(c - 4.0, c - 1.4, 1.3, 0.6, {...pale, cols: 2}), span(c + 1.5, c + 4.1, 1.3, 0.6, {...pale, cols: 2}), span(c - 0.95, c + 0.95, 1.05, 3.3, {frame: 'greyBrick', back: 'greyBrick', depth: 1.4, cols: 2})])]; }).flat(), 4: yard(31, [1.2, 4.2]), 7: wins([[2.0, 3.2]], [3.0], 1.5), 9: wins([[2.0, 3.2], [5.6, 6.6]], [3.0], 1.5)}, 'slate');
  extrude(b, s.P, [[0.02, E], [9.25, E], [9.2, 10.2], [2.5, 10.2]], 'u', 0.05, 43.2, 'slate');
  for (let i = 0; i < 4; i++) { const c = 5.4 + i * P; s.body(s.box(c - 2.45, c + 2.45, 0.03, 3.4), E, 10.45, 'sandstone', {0: [span(0.5, 1.45, 8.3, 1.85, {...dark, cols: 1}), span(3.45, 4.4, 8.3, 1.85, {...dark, cols: 1}), span(1.62, 2.35, 9.2, 0.9, {...pale, cols: 1}), span(2.55, 3.28, 9.2, 0.9, {...pale, cols: 1})]}); s.body(s.box(c - 0.93, c + 0.93, -0.06, 0.4), E - 0.4, 9.05, 'brick'); head(s, c, 5.45, i % 2 ? 'pink' : 'blue'); for (const d of [-2.65, 2.65]) rail(s, c + d - 0.55, c + d + 0.55, 5.4, 0.6); }
  // the tall corner: balconies between pale strips, a gable where it looks out on the side street
  const T = 12.9, x0 = 51.7, front: P2[] = [[43.38, -1.36], [59.96, -1.0], [59.44, 35.65], [x0, 35.55], [x0, 9.0], [43.38, 9.4]], bal: P2[] = [[2.8, 5.7], [11.8, 14.4], [14.9, 17.2], [23.2, 28.0], [33.9, 36.4]], ys = [4.55, 7.45, 10.35];
  s.body(front, 4.2, T, 'brick', {0: [...wins([[1.9, 4.3], [13.4, 15.5]], ys.map(y => y + 0.65), 1.65), ...ys.map(y => span(7.0, 9.6, y, 2.4, {...dark, depth: 1.0, cols: 3})), ...wins([[0.3, 1.3]], ys.map(y => y + 0.65), 1.65, {sill: false})], 1: [...bal.flatMap(([p, q]) => ys.map(y => span(p, q, y, 2.4, {...dark, depth: 1.1, cols: 3}))), ...wins([[7.4, 8.5], [10.2, 11.4], [18.2, 19.4], [21.0, 22.2], [28.9, 30.1], [31.7, 33.0]], ys.map(y => y + 0.75), 1.45)],
    2: [...wins([[3.9, 5.1]], [5.0, 7.8, 10.6], 1.6), ...wins([[6.7, 7.4]], [5.9, 8.7], 0.7)], 3: yard(26, ys.map(y => y + 0.6))});
  const l7 = side(b, s, front[0], front[1]), l8 = side(b, s, front[1], front[2]);
  for (const y of ys) { rail(l7, 6.9, 9.7, y); for (const [p, q] of bal) rail(l8, p - 0.08, q + 0.08, y); head(l7, 11.9, y + 0.75, y > 7 && y < 8 ? 'pink' : 'blue'); }
  for (const t of [17.75, 22.7, 28.5, 33.45]) slab(b, l8.F.f, t, 4.25, 0.75, T - 4.7, 0.1, 'sandstone', -0.03);
  s.body([[43.5, -1.1], [59.7, -0.75], [59.2, 35.4], [x0 + 0.1, 35.3], [x0 + 0.1, 9.1], [43.5, 9.2]], -9, 4.22, 'greyBrick', {0: [[0.5, 5.3], [5.8, 9.4], [9.9, 12.4], [12.8, 15.9]].map(([p, q]) => span(p, q, 0.6, 2.9, {...dark, cols: 3, shop: true})), 1: each(9, i => span(0.5 + i * 4.0, 4.0 + i * 4.0, 0.55, 2.9, {...dark, cols: 3, bars: [2.3], shop: true})), 2: [span(0.5, 3.4, 0.6, 2.7, {...dark, cols: 2, shop: true}), span(4.2, 7.1, 0.6, 2.7, {...dark, cols: 3})]});
  for (const [p, q] of [[0, 1], [1, 2], [2, 3]]) { const l = side(b, s, front[p], front[q]); slab(b, l.F.f, l.L / 2, 3.75, l.L - 0.04, 0.5, 0.34, 'sandstone', -0.27); slab(b, l.F.f, l.L / 2, T - 0.3, l.L - (p === 2 ? 0.2 : -0.1), 0.35, 0.3, p === 2 ? 'sandstone' : 'blue', -0.05); }
  extrude(b, s.P, [[-0.95, T], [9.2, T], [6.8, 15.05], [1.3, 15.05]], 'u', 43.5, 57.0, 'slate'); extrude(b, s.P, [[45.95, 9.3], [x0 + 0.05, 9.3], [x0 + 0.05, 15.1]], 'v', 9.3, 35.2, 'slate'); extrude(b, s.P, [[x0, T - 0.05], [59.3, T - 0.05], [59.3, T + 0.05], [57.2, 15.1], [x0, 15.1]], 'v', 9.3, 35.2, 'slate');
  extrude(b, s.P, [[45.85, 9.4], [x0, 9.4], [x0, 15.3]], 'v', 35.16, 35.5, 'brick'); extrude(b, s.P, [[x0, T], [59.35, T], [57.1, 15.3], [x0, 15.3]], 'v', 35.16, 35.52, 'brick');
  s.body([[45.9, 9.2], [x0, 9.2], [x0, 35.55], [45.86, 35.5]], -9, 9.4, 'brick', {2: [...wins([[3.0, 4.2]], [5.0, 7.7], 1.5), span(0.6, 2.4, 0.4, 2.8, {...dark, cols: 2}), span(3.2, 5.0, 1.0, 2.0, {...pale, cols: 2})], 3: yard(26, [1.0, 4.0, 6.6])}, 'slate');
  // the lower houses further along the side street
  s.body([[32.3, 26.2], [45.88, 26.35], [45.86, 35.5], [32.21, 35.38]], -9, 11.7, 'brick', {0: yard(13, [1.2, 4.2, 7.2]), 2: [...wins([[9.5, 12.0], [3.6, 5.4]], [1.75, 4.45, 7.05, 9.65].slice(0, 4), 1.55), ...wins([[1.0, 2.6]], [4.45, 7.05, 9.65], 1.55), ...[4.3, 7.0, 9.6].map(y => span(6.5, 8.6, y, 2.0, {...dark, depth: 0.9, cols: 2})), span(6.7, 7.7, 0.2, 2.6, {frame: 'blue', back: 'blue'}), span(0.9, 2.7, 0.3, 2.7, {...dark, cols: 2})]}, 'slate');
  { const l = side(b, s, [45.86, 35.5], [32.21, 35.38]); for (const y of [4.3, 7.0, 9.6]) rail(l, 6.4, 8.7, y, 0.75); slab(b, l.F.f, l.L / 2, 11.45, l.L + 0.1, 0.33, 0.3, 'blue', -0.05); }
}

export function buildModernReesstraat(tools: BuildingTools) {
  const b = up(tools, 0.24, 0), s = lineAt(b, [-248.51, -759.566])([-264.42, -737.06], [-239.04, -802.01]), P = 13.95, TOP = 18.0, floors = [7.3, 10.05, 12.8, 15.55], A = -17.7, Z = 69.7;
  // the block behind the balconies: dark in the shade of the decks, white where the stairs are
  const bays = each(7, i => 3.3 + (i - 1) * P), L = Z - A, deep: P2[] = [[A, 2.2], [Z, 2.2], [69.4, 5.3], [67.2, 15.8], [4.3, 15.8], [4.27, 18.8], [-21.17, 18.85], [-22.45, 14.35], [-22.45, 6.8], [A, 6.8]];
  s.body(deep, 5.9, TOP, 'sandstone', {0: bays.flatMap((t, i) => [...(i < 6 ? floors.map(y => span(t - A + 0.2, t - A + 3.6, y + 0.55, 1.7, {...dark, cols: 3})) : []), ...floors.flatMap(y => i < 6 ? [span(Math.min(L - 4.6, t - A + 4.3), Math.min(L - 0.4, t - A + 8.3), y + 0.1, 2.2, {...dark, cols: 4}), span(Math.min(L - 0.5, t - A + 9), Math.min(L - 0.2, t - A + 13.2), y + 0.1, 2.2, {...dark, cols: 4})] : [])]).filter(l => l.t - l.w / 2 > 0.15 && l.t + l.w / 2 < L - 0.15 && l.w > 1), 3: yard(62, [7.5, 10.3, 13, 15.6]), 5: yard(25, [7.5, 10.3, 13]), 7: [[0.4, 2.2], [2.8, 4.6], [5.0, 7.0]].flatMap(([p, q]) => floors.map(y => span(p, q, y + 0.3, 1.5, {...dark, cols: 2})))}, 'slate');
  // slanting concrete balconies in pairs, with a kinked end by every stair
  for (let i = 0; i < 7; i++) { const t0 = Math.max(A, bays[i] - P + 4.3), t1 = Math.min(Z, bays[i] + (i === 6 ? -1 : -0.35)); if (t1 - t0 < 1.5) continue; for (const y of floors) { s.body([[t0 + 0.06, 0.08], [t1 - 1.0, 0.08], [t1 - 0.1, 2.25], [t0 + 0.06, 2.25]], y - 0.3, y - 0.08, 'greyBrick'); s.body([[t0, 0.02], [t1 - 0.9, 0.02], [t1 - 0.85, 0.2], [t0, 0.2]], y - 0.36, y + 0.95, 'concrete'); s.body([[t1 - 1.02, 0.08], [t1 - 0.88, 0.08], [t1, 2.24], [t1 - 0.14, 2.24]], y - 0.34, y + 0.9, 'concrete'); }
    for (const t of [t0 + 0.05, (t0 + t1) / 2]) s.body(s.box(t, t + 0.16, 0.3, 2.3), 5.9, TOP + 0.02, 'greyBrick'); }
  // the dark roof that hangs over the balconies, and the floor set back on it at the north end
  s.body([[A - 0.2, -0.25], [Z + 0.1, -0.25], [69.6, 5.4], [67.4, 16.0], [4.2, 16.0], [4.2, 19.0], [-21.3, 19.0], [-22.6, 14.4], [-22.6, 1.3], [A - 0.2, 1.3]], TOP - 0.05, TOP + 0.55, 'greyBrick', {}, 'slate');
  s.body([[-22.3, 2.0], [20.3, 1.3], [21.0, 12.9], [-16.6, 12.8], [-16.9, 14.3], [-22.3, 14.2]], TOP + 0.5, 21.3, 'brick', {0: each(10, i => span(1.0 + i * 4.1, 4.4 + i * 4.1, 18.9, 1.8, {...dark, cols: 4})), 2: yard(37, [19.0])}, 'slate');
  // the red brick pier that closes the north end
  s.body([[-22.6, 1.4], [A + 0.02, 1.4], [A + 0.02, 6.9], [-22.55, 6.9]], -9, TOP - 0.05, 'red', {0: [6.8, 9.5, 12.3, 15.0].map(y => span(1.6, 3.4, y, 1.3, dark))});
  // brick terrace over the ground floor, garages at the far end
  s.body([[A, 0.45], [Z, 0.0], [69.5, 5.4], [67.0, 15.7], [4.4, 15.7], [4.35, 18.7], [-21.1, 18.75], [-22.3, 14.2], [-22.3, 6.95], [A + 0.06, 6.95]], -9, 5.92, 'red', {0: each(20, i => span(0.5 + i * 4.35, 4.1 + i * 4.35, i > 17 ? 0.3 : 1.5, i > 17 ? 2.7 : 2.9, {...pale, cols: 4, ...(i > 17 ? {back: 'greyBrick' as const} : {})})), 3: yard(62, [2.6]), 5: yard(25, [2.4]), 7: [span(0.4, 6.8, 0.5, 3.4, {...dark, cols: 5, bars: [2.4]})]});
  { const l = side(b, s, [A, 0.45], [Z, 0]); slab(b, l.F.f, l.L / 2, 5.0, l.L - 0.1, 0.12, 0.1, 'stone', -0.03); }
}

export function buildModernHerengracht293(tools: BuildingTools) {
  const b = up(tools, -0.13, 0), O: P2 = [-3031.469, 485.609], s = lineAt(b, O)([-3049.52, 506.56], [-3051.88, 463.71]), n = 14, P = 42.91 / n, TOP = 18.7, m = (i: number) => (i + 0.5) * P, big = [1, 6, 11];
  s.body([[0, 0], [42.91, 0], [42.91, 11.83], [31.73, 11.83], [31.73, 16.6], [7.1, 17.0], [6.82, 12.68], [0.79, 12.09]], -9, TOP, 'brick', {0: each(n, i => { const w = (y: number, h: number, bars: number[] = []) => span(m(i) - 0.58, m(i) + 0.58, y, h, {...pale, cols: 1, bars, sill: 'stone'}); return [w(2.2, 1.35), w(5.75, 2.55, [1.7]), w(15.05, 1.3), ...(big.includes(i) ? [] : [i % 3 ? w(10.95, 1.3) : w(10.1, 2.4, [1.5])])]; }).flat(), 2: yard(11, [3, 6, 11]), 3: yard(4.7, [11, 15]), 4: yard(24, [15.1]), 6: yard(6, [6, 11, 15])});
  // the concrete frame over the brick: posts, three floors and a wavy cornice
  for (let i = 0; i <= n; i++) slab(b, s.F.f, Math.min(42.65, Math.max(0.26, i * P)), 0.02, 0.42, TOP - 0.1, 0.16, 'concrete', -0.04); for (const [y, h] of [[1.0, 0.25], [4.3, 0.4], [9.2, 0.4], [13.85, 0.4]] as P2[]) slab(b, s.F.f, 21.455, y, 42.85, h, 0.11, 'concrete', -0.04);
  for (let i = 0; i < n; i++) extrude(b, s.P, [[i * P + 0.24, 17.75], [m(i), 18.15], [m(i) + 0.01, 18.95], [i * P + 0.24, 18.62]], 'v', -0.24, 0.1, 'concrete'); for (let i = 0; i < n; i++) extrude(b, s.P, [[m(i) + 0.01, 18.15], [(i + 1) * P - 0.24, 17.75], [(i + 1) * P - 0.24, 18.62], [m(i) + 0.01, 18.95]], 'v', -0.24, 0.1, 'concrete');
  // tall glass bays over two floors
  for (const i of big) s.body(s.box(m(i) - 1.15, m(i) + 1.15, -0.5, 0.1), 10.0, 14.75, 'greyBrick', {0: [span(0.12, 2.18, 10.45, 3.95, {frame: 'greyBrick', edge: 0.06, cols: 3, bars: [1.3, 2.7]})]});
  extrude(b, s.P, [[0.25, TOP - 0.02], [11.6, TOP - 0.02], [9.6, 22.4], [4.6, 22.4]], 'u', 0.15, 42.75, 'slate');
  // the higher middle and the low roof beside it
  s.body([[13.0, 16.9], [26.7, 16.8], [26.4, 30.9], [13.4, 31.7]], -9, 20.7, 'sandstone', {3: yard(11, [4, 7, 10, 13, 16.5]).map(l => ({...l, t: l.t + 1.6})), 1: yard(14, [16])}); s.body([[26.6, 16.65], [32.3, 16.6], [32.5, 30.5], [26.3, 30.9]], -9, 13.9, 'sandstone', {1: yard(10, [4, 7, 10])});
  // the red front of the 1920s on the Singel: brick piers and rows of three over a rough stone foot
  const q: P2[] = [[38.97, 38.57], [8.78, 40.7], [8.3, 31.4], [38.4, 27.0]], ring: P2[] = [q[3], q[0], q[1], q[2]], r = side(b, s, q[0], q[1]), PP = 5.5, c0 = 1.35, E = 14.1, three = (i: number): number[] => [0.75, 2.12, 3.49].map(d => c0 + 0.5 + i * PP + d - 0.35);
  const lights = each(5, i => three(i).flatMap(t => [span(t, t + 1.05, 5.4, 1.85, {...pale, cols: 1, bars: [1.0]}), span(t, t + 1.05, 7.85, 0.95, {...pale, cols: 1}), span(t, t + 1.05, 10.1, 1.95, {...pale, cols: 1, bars: [1.2]})])).flat();
  s.body(ring, 4.9, E, 'red', {1: lights, 0: yard(11, [6, 9.5]), 3: yard(30, [6, 9.5]), 2: yard(9, [6, 9.5])}); s.body([[38.3, 27.1], [38.86, 38.5], [8.86, 40.6], [8.4, 31.5]], -9, 4.92, 'concrete', {1: each(5, i => [span(c0 + i * PP + 0.95, c0 + i * PP + 2.5, 1.9, 1.8, {...dark, cols: 4, bars: [0.6, 1.2]}), span(c0 + i * PP + 3.2, c0 + i * PP + 4.75, 1.9, 1.8, {...dark, cols: 4, bars: [0.6, 1.2]})]).flat()});
  for (let i = 0; i < 6; i++) { const t = c0 + i * PP; r.body(r.box(t - 0.55, t + 0.55, -0.32, 0.05), 5.2, 12.9, 'red'); r.body([[t - 0.4, -0.45], [t + 0.4, -0.45], [t + 0.55, 0.1], [t - 0.55, 0.1]], 4.3, 6.1, 'concrete'); extrude(b, r.P, [[0.06, 12.4], [0.06, 14.12], [-0.62, 14.12], [-0.45, 13.2]], 'u', t - 0.7, t + 0.7, 'concrete'); }
  slab(b, r.F.f, r.L / 2, 4.7, r.L - 0.1, 0.36, 0.2, 'concrete', -0.05);
  r.body([[-0.05, -0.62], [30.2, -0.62], [30.2, 9], [0, 11]], E, 18.0, 'red', {0: each(5, i => [span(c0 + 1.45 + i * PP, c0 + 2.05 + i * PP, 14.45, 1.3, {...pale, cols: 1}), span(c0 + 2.35 + i * PP, c0 + 3.45 + i * PP, 14.45, 1.3, {...pale, cols: 2}), span(c0 + 3.75 + i * PP, c0 + 4.35 + i * PP, 14.45, 1.3, {...pale, cols: 1})]).flat()}, 'slate');
  slab(b, r.fr([0, -0.62], [30.2, -0.62]).f, 15.1, 16.1, 30.1, 0.22, 0.14, 'concrete', -0.04);
}

export function buildModernHuygensstraat(tools: BuildingTools) {
  const b = up(tools, 0.21, 0), s = lineAt(b, [-3957.949, -247.367])([-3938.11, -254.74], [-3956.32, -211.28]), TOP = 21.4, H = 19.45, ys = [5.95, 8.0, 10.85, 13.7, 16.5];
  const win = (t: number, rows = ys): Light[] => rows.map((y, i) => span(t, t + 1.45, y, i ? 1.85 : 1.1, {...pale, cols: 2}));
  /** A brick tower over the shop floor: an open row of slots under its roof edge. */
  const tower = (ring: P2[], walls: Record<number, number[]>, more: Record<number, Light[]> = {}) => {
    s.body(ring, 5.55, H, 'brick', Object.fromEntries([...new Set([...Object.keys(walls), ...Object.keys(more)])].map(k => [k, [...(walls[+k] ?? []).flatMap(t => win(t)), ...(more[+k] ?? [])]])));
    for (const [k, ts] of Object.entries(walls)) { const l = side(b, s, ring[+k], ring[(+k + 1) % ring.length]); l.body(l.box(0.07, l.L - 0.07, 0.02, 0.32), H, 19.95, 'brick'); l.body(l.box(0.07, l.L - 0.07, 0.02, 0.32), 20.3, TOP, 'brick'); const e = [0.07, ...ts.flatMap(t => [t, t + 1.45]), l.L - 0.07]; for (let i = 0; i < e.length; i += 2) if (e[i + 1] - e[i] > 0.1) l.body(l.box(e[i], e[i + 1], 0.02, 0.32), 19.95, 20.3, 'brick'); for (const t of ts) for (const [i, y] of ys.entries()) if (i) slab(b, l.F.f, t + 0.72, y, 1.5, 0.75, 0.09, 'greyBrick', -0.01); }
  };
  tower([[0, 0], [15.75, 0], [15.75, 11.8], [6.0, 12.7], [0.02, 8.41]], {0: [1.9, 5.4, 8.95, 12.3], 4: [3.6]}, {1: yard(9, ys).map(l => ({...l, t: l.t + 2.4})), 2: yard(9, ys), 4: ys.map((y, i) => span(0.35, 2.4, y - (i ? 0.3 : 0), i ? 2.2 : 1.3, {...dark, depth: 1.0, cols: 2}))});
  s.body([[0.05, 8.5], [5.9, 12.75], [8.6, 13.75], [-0.48, 13.5], [-0.32, 8.45]], 5.55, 17.5, 'brick', {3: win(0.3, ys.slice(0, 4)).concat(win(2.7, ys.slice(0, 4)))});
  tower([[32.75, 0], [47.12, 0], [47.12, 17.0], [32.75, 17.0]], {0: [1.65, 4.4, 7.8, 12.0]}, {1: yard(17, ys), 3: yard(13.8, ys)});
  // the open decks between the towers, on slim posts
  for (const y of [8.35, 11.2, 14.05, 16.0]) { s.body(s.box(15.6, 32.9, 0.3, 1.9), y - 0.25, y, 'stone'); if (y < 16) for (const h of [0.5, 1.0]) s.body(s.box(15.7, 32.8, 0.34, 0.4), y + h, y + h + 0.06, 'greyBrick'); }
  for (let t = 17.2; t < 32; t += 2.9) for (const v of [0.42, 1.7]) s.body(s.box(t, t + 0.16, v, v + 0.16), 5.5, 15.8, 'greyBrick');
  // the deep block behind, higher at its far side
  s.body([[31.2, 17.05], [47.05, 17.05], [47.05, 41.95], [31.2, 41.95]], 5.55, H, 'brick', {1: yard(24.9, ys), 2: yard(16, ys), 3: yard(25, ys)}); s.body([[34.7, 3.6], [43.3, 3.6], [43.3, 33.5], [34.6, 33.5]], H - 0.05, 25.1, 'sandstone', {0: yard(8.6, [21.5]), 1: yard(30, [21.5]), 3: yard(30, [21.5])});
  // the shop floor under a pale patterned band
  const foot: P2[] = [[0.03, 0.05], [47.1, 0.05], [47.1, 42.0], [23.35, 42.0], [23.3, 14.05], [8.7, 14.0], [-0.45, 13.45], [-0.28, 8.45], [0.05, 8.4]], under: P2[] = foot.map(([t, v]) => [t < 1 ? t + 0.4 : t > 47 ? t - 0.05 : t, v < 1 ? 0.5 : v > 41 ? v - 0.3 : v]);
  s.body(foot, 3.77, 5.55, 'concrete', {}, 'slate'); s.body(under, -9, 3.77, 'greyBrick', {0: each(12, i => span(0.3 + i * 3.88, 3.7 + i * 3.88, 0.4, 2.9, {...dark, cols: 3, bars: [2.2], shop: true})), 2: yard(22, [1.0]), 6: [span(0.6, 4.3, 0.4, 2.9, {...dark, cols: 3})], 8: [span(0.8, 3.8, 0.4, 2.9, {...dark, cols: 3, shop: true}), span(4.4, 7.4, 0.4, 2.9, {...dark, cols: 3, shop: true})]});
  for (const y of [4.3, 4.95]) slab(b, s.F.f, 23.56, y, 47.0, 0.06, 0.05, 'greyBrick', -0.05); for (let t = 1.2; t < 46.8; t += 1.5) slab(b, s.F.f, t, 3.85, 0.06, 1.6, 0.05, 'greyBrick', -0.052);
}
