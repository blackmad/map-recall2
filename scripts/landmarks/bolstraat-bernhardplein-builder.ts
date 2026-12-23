/**
 * The two corners of 1993 that share one design on the Ferdinand Bolstraat, the corner of 2005 over the supermarket on the Spaarndammerstraat,
 * the cream corner of 1993 on the Bloemstraat, Herengracht 537 and the flats of 1965 on the Prins Bernhardplein.
 *
 * Metres read off grids over the panoramas of 2016 to 2025, CC BY 4.0, heights counted from the street in front, scaled on the AHN roofs and
 * the BAG outlines. Guessed: courts and rear walls, the middle third of Herengracht 537 that no panorama shows square on, and the long wall of
 * the Bernhardplein flats along the low road.
 */
import type {BuildingTools} from './cultural-builders';
import {slab, type P2} from './modern-front-kit';
import {archHead, disc, extrude, span, sunk, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {type streetLine, yard} from './antoniesbreestraat-builder';
import {each, lineAt, side} from './amsteldijk-stirumstraat-builder';

const dark = {frame: 'greyBrick', edge: 0.08} as const, pale = {frame: 'stone', edge: 0.09} as const;
type Line = ReturnType<typeof streetLine>;

/** The Ferdinand Bolstraat design of 1993. One letter per bay with its left end: W a wide window between green panels, N a narrow one, F a French window with a rail, P a stone strip with a pipe. */
const FLOORS = [5.15, 7.65, 10.2], ROOF = 14.55;
type Bay = ['W' | 'N' | 'F', number];
const WIDTH = {W: 2.75, N: 1.3, F: 2.0} as const;
const bolLights = (bays: Bay[]): Light[] => bays.flatMap(([k, t]) => [...FLOORS.map(y => k === 'F' ? span(t, t + 2.0, y - 0.35, 2.05, {...pale, cols: 2}) : k === 'N' ? span(t, t + 1.3, y, 1.5, {...pale, cols: 1, sill: 'stone' as const}) : span(t + 0.62, t + 2.13, y, 1.5, {...pale, cols: 2, sill: 'stone' as const})), span(t + (WIDTH[k] - 1.3) / 2, t + (WIDTH[k] + 1.3) / 2, 13.05, 1.25, {...pale, cols: 2})]);
function bolTrim(b: BuildingTools, l: Line, bays: Bay[], posts: number[], shops: [number, number, 'sandstone' | 'green' | 'red' | 'blue'][], p = 0.05, q = l.L - 0.05) {
  for (const [k, t] of bays) for (const y of FLOORS) { if (k === 'W') for (const d of [0.28, 2.47]) slab(b, l.F.f, t + d, y, 0.52, 1.5, 0.08, 'green', -0.03); if (k === 'F') { for (const h of [0.15, 0.65]) slab(b, l.F.f, t + 1.0, y - 0.35 + h, 2.1, 0.06, 0.12, 'stone', 0.02); for (let i = 0; i < 6; i++) slab(b, l.F.f, t + 0.1 + i * 0.36, y - 0.2, 0.05, 0.52, 0.11, 'stone', 0.02); } }
  for (const t of posts) slab(b, l.F.f, t, 5.0, 0.55, 7.35, 0.13, 'concrete', -0.03);
  const m = (p + q) / 2, w = q - p; slab(b, l.F.f, m, 12.3, w, 0.62, 0.15, 'concrete', -0.03);
  // the metal roof that curls out over the street, and the lower one over the shops on dark arms
  extrude(b, l.P, [[0.05, 14.3], [-0.1, 14.42], [-0.55, 14.95], [-0.8, 15.6], [0.5, 15.6], [0.5, 14.3]], 'u', p, q, 'concrete');
  if (!shops.length) { slab(b, l.F.f, m, 3.2, w, 0.42, 0.44, 'sandstone', -0.38); for (let i = 0; i < Math.floor(w / 0.62); i++) slab(b, l.F.f, p + 0.32 + i * 0.62, 3.25, 0.3, 0.32, 0.14, 'red', -0.03); return; }
  extrude(b, l.P, [[0.08, 4.2], [0.08, 4.95], [-0.35, 4.85], [-1.25, 4.3], [-1.25, 4.2]], 'u', p, q, 'concrete');
  for (const [a, c, col] of shops) extrude(b, l.P, [[a, 3.32], [c, 3.32], [c, 3.7], [(a * 2 + c) / 3, 3.92], [(a + c * 2) / 3, 3.92], [a, 3.7]], 'v', -0.16, 0.36, col);
}

export function buildModernBolstraat146(tools: BuildingTools) {
  const b = up(tools, 0.16, 0), s = lineAt(b, [-2803.689, -1564.239])([-2792.53, -1565.45], [-2799.45, -1534.58]);
  const A: Bay[] = [['W', 0.5], ['N', 4.1], ['N', 8.0], ['W', 10.1], ['W', 14.95], ['N', 18.45], ['N', 25.1], ['W', 27.2]], S4: Bay[] = [['F', 0.25], ['W', 2.85], ['N', 7.4]], S6: Bay[] = [['F', 2.0]];
  const R: P2[] = [[0, 0], [31.64, 0], [31.99, 15.69], [10.43, 15.86], [10.44, 17.54], [-1.63, 17.63], [-1.64, 8.59], [-1.36, 8.6], [-1.37, 1.66], [-0.05, 0.27]];
  s.body(R, 4.1, ROOF, 'brick', {0: [...bolLights(A), span(21.55, 23.4, 4.5, 9.8, {...pale, cols: 2, bars: [1.2, 2.45, 3.7, 4.9, 6.1, 7.35, 8.6]})], 1: [], 2: yard(21, [5.1, 7.7, 10.3]), 4: yard(12, [5.1, 7.7, 10.3]), 5: bolLights(S4), 7: bolLights(S6)});
  bolTrim(b, side(b, s, R[0], R[1]), A, [6.75, 13.95, 23.95, 30.95], [[0.4, 6.2, 'sandstone'], [7.2, 13.5, 'green'], [14.5, 20.8, 'red'], [24.4, 30.5, 'red']]);
  bolTrim(b, side(b, s, R[5], R[6]), S4, [6.75], []); bolTrim(b, side(b, s, R[7], R[8]), S6, [], []);
  s.body([[0.05, 0.3], [31.5, 0.3], [31.85, 15.6], [10.4, 15.75], [10.4, 17.45], [-1.5, 17.5], [-1.5, 8.7], [-1.25, 8.5], [-1.25, 1.75]], -9, 4.12, 'greyBrick', {0: [[0.3, 3.2], [3.4, 6.2], [7.1, 10.1], [10.4, 13.4], [14.4, 17.4], [17.7, 20.7], [24.3, 27.2], [27.5, 30.4]].map(([p, q]): Light => span(p, q, 0.4, 2.8, {...dark, cols: 3, shop: true})).concat(span(21.5, 23.3, 0.2, 3.6, {...pale, cols: 2, bars: [2.4]})), 5: [span(2.3, 5.0, 0.2, 2.5, {frame: 'red', cols: 3}), span(5.7, 8.3, 0.2, 2.5, {...dark, cols: 3})], 7: [span(0.4, 3.0, 0.4, 2.5, {...dark, cols: 2, shop: true}), span(3.3, 6.2, 0.4, 2.5, {...dark, cols: 2, shop: true})]});
}

export function buildModernBolstraat131(tools: BuildingTools) {
  const b = up(tools, 0.07, 0), s = lineAt(b, [-2759.015, -1588.21])([-2771.08, -1579.55], [-2772.03, -1603.86]);
  const A: Bay[] = [['N', 0.7], ['F', 2.85], ['F', 6.4], ['W', 9.15], ['W', 13.65], ['N', 17.4]], O: Bay[] = [['W', 0.9], ['N', 4.1], ['N', 6.5], ['N', 8.4], ['N', 11.2], ['N', 14.7], ['N', 16.6]];
  const R: P2[] = [[0, 0], [19.35, 0], [19.35, 10.2], [4.6, 12.8], [4.4, 17.2], [5.4, 21.1], [4.5, 22.05], [-6.09, 19.19], [-1.52, 1.16]];
  s.body(R, 4.1, ROOF, 'brick', {0: bolLights(A), 2: yard(14, FLOORS), 3: yard(4, FLOORS), 7: bolLights(O)});
  bolTrim(b, side(b, s, R[0], R[1]), A, [5.6, 12.87], [[0.4, 5.3, 'sandstone'], [5.9, 11.8, 'red'], [12.1, 18.9, 'blue']]); bolTrim(b, side(b, s, R[7], R[8]), O, [5.95, 13.4], []);
  s.body([[0.05, 0.3], [19.2, 0.3], [19.2, 10.1], [4.5, 12.7], [4.3, 17.2], [5.3, 21.0], [4.45, 21.9], [-5.9, 19.1], [-1.4, 1.3]], -9, 4.12, 'greyBrick', {0: [[0.3, 2.7], [3.0, 5.5], [5.9, 8.8], [9.1, 12.0], [12.3, 15.4], [15.7, 18.9]].map(([p, q]): Light => span(p, q, 0.4, 2.8, {...dark, cols: 3, shop: true})), 7: each(5, i => span(0.6 + i * 3.5, 3.1 + i * 3.5, 0.3, 2.4, {...dark, back: 'greyBrick', cols: 2}))});
  // the cream stair tower with its round windows
  s.body([[19.35, 0.35], [23.9, 0.35], [21.9, 8.9], [19.35, 9.6]], -9, 15.7, 'sandstone', {0: [span(0.35, 2.6, 0.3, 5.1, {...pale, cols: 3, bars: [1.4, 2.6, 3.8]})]}); for (const y of [7.4, 9.95, 12.5]) for (const [r, d, c] of [[0.52, 0.07, 'stone'], [0.4, 0.12, 'glass']] as const) extrude(b, s.P, disc(21.3, y, r, 14), 'v', 0.35 - d, 0.5, c);
  s.body([[4.7, 12.95], [19.3, 10.4], [21.0, 13.1], [17.7, 25.7], [6.5, 22.6], [4.6, 17.2]], -9, 3.9, 'brick', {}, 'slate');
}

export function buildModernSpaarndammerstraat(tools: BuildingTools) {
  const b = up(tools, -1.3, 0), s = lineAt(b, [-3675.363, 2832.407])([-3667.04, 2824.12], [-3674.3, 2845.07]), fl = [5.0, 7.75, 10.5];
  /** Slots from floor to floor between brick piers: `open` ones are balconies set behind, the others windows. */
  const slots = (win: P2[], open: P2[]): Light[] => [...win.flatMap(([p, q]) => [...fl, 13.75].map(y => span(p, q, y, 2.35, {frame: 'greyBrick', edge: 0.06, cols: 1, bars: [0.7]}))), ...open.flatMap(([p, q]) => [...fl, 13.75].map(y => span(p, q, y, 2.35, {frame: 'greyBrick', edge: 0.05, depth: 1.3, cols: 1, bars: [0.95]})))];
  const R: P2[] = [[0, 0], [22.17, 0], [24.53, -1.13], [36.84, 3.1], [32.05, 15.98], [19.56, 15.97], [19.5, 17.6], [-2.67, 17.4], [0, 1.5]];
  s.body(R, 4.6, 16.2, 'brick', {0: slots([[1.5, 2.5], [3.6, 4.5]], [[5.5, 6.5], [7.5, 8.4], [9.5, 10.4], [11.15, 11.9], [12.8, 13.6], [14.4, 15.05], [15.9, 16.5], [17.3, 17.95], [18.8, 19.4], [19.9, 20.45], [21.0, 21.5]]), 2: slots([[6.9, 7.8], [8.6, 9.5], [10.6, 11.6]], [[0.75, 1.2], [1.8, 2.3], [2.8, 3.4], [4.0, 4.7], [5.4, 6.1]]), 3: yard(13, [...fl, 13.8]), 4: yard(12, [...fl, 13.8]), 6: yard(17, [...fl, 13.8])});
  // cream lines: over the shops, under the top floor and as a lid
  for (const [y0, y1, d] of [[3.75, 4.62, 0.25], [13.2, 13.5, 0.12], [16.15, 16.7, 0.2]]) s.body([[0.02, -d], [22.13, -d], [24.5, -1.13 - d], [37.0, 3.1 - d * 0.6], [36.9, 3.5], [24.5, 0.6], [22.2, 1.4], [0.02, 1.4]], y0, y1, 'sandstone');
  // the shop floor of white ribbed walls with round corners
  const foot: P2[] = [[0.05, 0.35], [22.1, 0.35], [24.5, -0.75], [36.3, 3.3], [31.9, 15.85], [19.5, 15.9], [19.45, 17.5], [-2.55, 17.3], [0.05, 1.6]];
  s.body(foot, -9, 3.77, 'stone', {0: [[1.0, 3.9], [5.0, 6.0], [8.0, 11.0], [11.4, 14.4], [14.8, 17.6]].map(([p, q]) => span(p, q, 0.25, 2.95, {...dark, cols: q - p > 1.5 ? 3 : 1, bars: [2.3], shop: true})), 2: [span(1.6, 4.4, 0.6, 2.4, {...dark, cols: 3, shop: true}), span(5.4, 6.6, 0.1, 2.7, {...dark, back: 'greyBrick'}), span(7.4, 10.4, 0.6, 2.4, {...dark, cols: 3})]});
  { const l = side(b, s, foot[0], foot[1]), k = side(b, s, foot[2], foot[3]); for (const [f, ps] of [[l, [0.2, 0.45, 0.7, 4.2, 4.5, 4.75, 6.3, 6.6, 6.9, 7.2, 7.5, 18.0, 18.35, 18.7, 19.05, 19.4, 19.75, 20.1, 20.45, 20.8, 21.15, 21.5]], [k, [0.4, 0.75, 1.1, 4.75, 5.05, 6.95, 11.0, 11.4, 11.8]]] as [Line, number[]][]) for (const t of ps) slab(b, f.F.f, t, 0.1, 0.12, 3.6, 0.07, 'concrete', -0.02); }
  slab(b, s.F.f, 11.2, 3.8, 6.6, 0.72, 0.09, 'blue', 0.24);
  // the older house that belongs to it, in two colours of brick under a mansard with a dormer
  const H: P2[] = [[-7.02, 0.92], [-0.02, -0.13], [-0.02, 1.4], [-2.6, 12.9], [-8.2, 12.7]], h = side(b, s, H[0], H[1]), four: P2[] = [[0.6, 1.5], [2.25, 3.15], [3.85, 4.75], [5.4, 6.3]];
  s.body(H, -9, 12.75, 'red', {0: [...[4.2, 7.0, 9.8].flatMap((y, i) => four.map(([p, q], j) => span(p, q, y - (j === 2 && i < 2 ? 0.45 : 0), 1.8 + (j === 2 && i < 2 ? 0.45 : 0), {...pale, edge: 0.11, cols: 1, bars: [1.2], ...(j === 2 && i < 2 ? {} : {sill: 'stone' as const})}))), span(0.5, 1.5, 0.3, 2.7, {...pale, cols: 1, bars: [2.0]}), span(2.1, 5.0, 0.3, 2.7, {...pale, cols: 3, shop: true}), span(5.5, 6.5, 0.2, 2.8, {...pale, cols: 1, bars: [2.1]})], 3: yard(5, [4.2, 7, 9.8])});
  for (const [p, q] of four) for (const y of [6.0, 8.8, 11.6]) archHead(b, h.F, (p + q) / 2, q - p, y, 0.2, 'ochre'); for (const y of [4.0, 6.65, 9.45]) slab(b, h.F.f, 3.54, y, 7.0, 0.14, 0.07, 'ochre', -0.03);
  slab(b, h.F.f, 3.54, 3.15, 7.0, 0.4, 0.28, 'stone', -0.08); slab(b, h.F.f, 3.54, 12.4, 7.04, 0.42, 0.36, 'stone', -0.08);
  extrude(b, h.P, [[0.05, 12.73], [9.5, 12.73], [9.0, 14.75], [1.0, 14.75]], 'u', 0.05, 6.9, 'slate'); h.body(h.box(2.75, 4.35, -0.18, 1.6), 12.7, 14.75, 'stone', {0: [span(0.35, 1.25, 12.95, 1.6, {...pale, cols: 1})]}); extrude(b, h.P, [[2.6, 14.73], [4.5, 14.73], [3.55, 15.3]], 'v', -0.3, 1.7, 'stone');
  s.body([[-12.6, 17.55], [19.5, 17.75], [19.55, 24.81], [-14.6, 33.6]], -9, 4.85, 'brick', {}, 'slate');
}

export function buildModernBloemstraat3(tools: BuildingTools) {
  const b = up(tools, 0.07, 0), s = lineAt(b, [-3363.053, 906.548])([-3350.67, 900.25], [-3349.51, 916.5]), fl = [5.3, 7.85, 10.35], TOP = 17.5;
  const w = (ps: P2[], ys = fl): Light[] => ps.flatMap(([p, q]) => ys.map(y => span(p, q, y, 1.5, {...dark, cols: 2, sill: 'stone'})));
  // the left part and the tower on the corner, with a glass gallery let in between them
  s.body([[0, 0], [4.8, 0], [4.8, 9.6], [-0.7, 9.4]], -9, 16.3, 'brick', {0: [...w([[0.45, 1.6], [2.6, 3.9]]), ...w([[0.45, 1.6], [2.6, 3.9]], [12.9]), span(0.4, 1.6, 2.4, 1.7, {...dark, cols: 2}), span(2.9, 4.2, 2.4, 1.7, {...dark, cols: 2}), span(0.45, 1.6, 14.95, 0.9, dark), span(2.6, 3.9, 14.95, 0.9, dark)]});
  s.body([[4.7, 1.6], [8.7, 1.6], [8.7, 9.6], [4.7, 9.6]], -9, 16.0, 'greyBrick', {0: [0.4, 2.75, 5.3, 7.85, 10.35, 12.9].map((y, i) => span(0.2, 3.8, y, i ? 2.0 : 1.9, {...dark, cols: 3}))}); for (const y of [2.55, 5.1, 7.6, 10.15, 12.65]) { s.body(s.box(4.75, 8.65, 0.25, 1.7), y - 0.15, y + 0.03, 'concrete'); s.body(s.box(4.75, 8.65, 0.28, 0.33), y + 0.95, y + 1.01, 'greyBrick'); s.body(s.box(4.75, 8.65, 0.29, 0.32), y + 0.5, y + 0.54, 'greyBrick'); }
  s.body(s.box(6.6, 6.78, 0.3, 0.48), -9, 12.6, 'greyBrick'); for (const t of [5.5, 6.5, 7.5]) s.body(s.box(t, t + 0.12, 0.4, 1.7), 15.3, 15.42, 'greyBrick');
  const T: P2[] = [[8.6, 0], [16.29, 0], [13.45, 6.31], [8.6, 6.31]], e = side(b, s, T[1], [10.52, 12.8]);
  s.body(T, -9, 12.25, 'brick', {0: [...w([[1.1, 2.9], [4.1, 5.8]]), span(1.1, 2.9, 2.4, 1.7, {...dark, cols: 2}), span(4.1, 5.8, 2.4, 1.7, {...dark, cols: 2})], 1: [...w([[1.0, 2.3]]), span(1.0, 2.3, 2.4, 1.7, {...dark, cols: 2}), span(3.6, 4.9, 2.4, 1.7, {...dark, cols: 2})]});
  // the open room on top: brick posts and a beam round a roof terrace
  s.body([[9.2, 2.4], [14.4, 2.4], [12.6, 6.2], [9.2, 6.2]], 12.2, 16.6, 'brick', {0: [span(0.4, 2.4, 12.6, 1.3, {...dark, cols: 2}), span(2.8, 4.8, 12.6, 1.3, {...dark, cols: 2}), span(0.4, 2.4, 14.4, 1.8, {...dark, cols: 2}), span(2.8, 4.8, 14.4, 1.8, {...dark, cols: 2})]});
  const lid = (y0: number, y1: number) => { s.body([[8.6, 0], [16.29, 0], [16.1, 0.42], [8.6, 0.42]], y0, y1, 'brick'); e.body([[0.02, 0.0], [6.9, 0.0], [6.9, 0.42], [0.25, 0.42]], y0, y1, 'brick'); s.body(s.box(8.6, 9.05, 0.42, 6.3), y0, y1, 'brick'); };
  lid(12.25, 12.95); lid(16.75, TOP); for (const [t0, t1] of [[8.6, 9.6], [15.05, 16.1]]) s.body(s.box(t0, t1, 0.03, 0.4), 12.9, 16.8, 'brick'); e.body(e.box(5.75, 6.85, 0.03, 0.4), 12.9, 16.8, 'brick'); s.body(s.box(12.0, 12.16, 0.1, 0.26), 12.9, 16.8, 'greyBrick'); for (const y of [13.9, 14.4]) { s.body(s.box(9.5, 15.2, 0.14, 0.2), y, y + 0.06, 'greyBrick'); e.body(e.box(0.9, 5.9, 0.14, 0.2), y, y + 0.06, 'greyBrick'); }
  // the wall along the side street with the ribbed zinc half drums
  s.body([[8.65, 6.33], [13.44, 6.33], [10.52, 12.8], [9.2, 15.5], [5.0, 14.6], [4.9, 9.65], [8.65, 9.65]], -9, 12.2, 'brick', {1: [...w([[0.9, 2.2]]), span(0.6, 2.2, 2.4, 1.7, {...dark, cols: 2}), span(3.2, 4.5, 2.4, 1.7, {...dark, cols: 2})]}); e.body([[7.2, 0.5], [12.4, 0.5], [12.4, 4.5], [7.2, 4.5]], 12.15, 15.1, 'greyBrick', {0: [span(1.3, 2.4, 12.85, 1.2, {...dark, cols: 1})]});
  const drum = (l: Line, t: number, r: number, y0: number, y1: number) => { l.body(each(7, i => { const a = Math.PI * i / 6; return [t - r * Math.cos(a), 0.1 - r * Math.sin(a)] as P2; }), y0, y1, 'concrete', {}, 'slate'); for (let i = 1; i < 6; i++) { const a = Math.PI * i / 6, p = t - r * Math.cos(a), q = 0.1 - r * Math.sin(a); l.body(l.box(p - 0.06, p + 0.06, q - 0.06, q + 0.06), y0 + 0.05, y1 - 0.05, 'greyBrick'); } };
  drum(e, 12.7, 0.95, 7.3, 13.2);
  // the lower house at the back, down the side street
  const B: P2[] = [[-1.05, 16.4], [-0.75, 9.5], [4.85, 9.7], [4.95, 14.65], [9.15, 15.55], [7.93, 18.05], [8.11, 18.13], [4.79, 25.5], [-4.99, 21.19], [-2.62, 15.92]], k = side(b, s, B[6], B[7]);
  s.body(B, -9, 9.7, 'brick', {6: [...[3.4, 5.4, 7.4].flatMap(y => [span(1.6, 2.6, y, 1.15, {...dark, cols: 1}), span(4.2, 5.9, y, 1.15, {...dark, cols: 2})]), span(1.4, 2.6, 0.2, 2.4, {...dark, back: 'greyBrick'}), span(4.0, 6.0, 0.7, 1.8, {...dark, cols: 2})]}, 'slate'); drum(k, 0.6, 0.85, 6.3, 11.0); slab(b, k.F.f, k.L / 2 + 0.7, 9.35, k.L - 1.6, 0.3, 0.12, 'stone', -0.04);
  for (const l of [side(b, s, [0, 0], [4.8, 0]), side(b, s, T[0], T[1]), side(b, s, T[1], T[2])]) slab(b, l.F.f, l.L / 2, 1.2, l.L - 0.06, 3.15, 0.0401, 'stone', 0.0);
}

export function buildModernHerengracht537(tools: BuildingTools) {
  const b = up(tools, 0.05, 0), s = lineAt(b, [-2595.218, -102.245])([-2614.52, -109.81], [-2578.35, -118.07]), W = 37.1, E = 15.2, z = {...pale, edge: 0.2, cols: 1} as const;
  const threes = [1.4, 13.2], groups = [8.05, 32.0], C0 = 19.7, C1 = 30.6, bay = (p: number, q: number): Light[] => [span(p, q, 4.4, 2.6, {...z, bars: [1.4]}), span(p, q, 8.1, 2.7, {...z, bars: [1.5]}), span(p, q, 12.2, 2.0, {...z, bars: [1.1]})];
  s.body([[0, 0], [W, 0], [37.05, 28.68], [-0.04, 28.67]], 3.35, E, 'brick', {0: [...threes.flatMap(t => [0, 2.05, 4.1].flatMap(d => bay(t + d, t + d + 1.15))), ...groups.flatMap(t => [[0, 0.85], [1.25, 2.4], [2.8, 3.65]].flatMap(([p, q], i) => [span(t + p, t + q, 3.7, 3.4, {...z, bars: [2.0]}), span(t + p, t + q, 8.1, 2.8, {...z, bars: [1.5]}), ...(i === 1 ? [span(t + p, t + q, 12.2, 2.0, {...z, bars: [1.1]})] : [])])), ...[20.6, 28.35].flatMap(t => bay(t, t + 1.35)), ...[22.75, 26.2].map(t => span(t, t + 1.3, 12.2, 2.2, {...z, bars: [1.1]})), ...[22.75, 24.5, 26.2].map(t => span(t, t + 1.3, 8.4, 2.6, {...z, bars: [1.5]}))], 2: yard(36, [3.9, 7.6, 11.4]), 1: [], 3: []});
  // pale stone round the windows, the stone middle with its arched door, and the stone foot
  for (const t of [...threes.flatMap(q => [q - 0.35, q + 1.6, q + 3.65, q + 5.6]), ...groups.flatMap(q => [q - 0.35, q + 4.0])]) { slab(b, s.F.f, t, 3.4, 0.34, 7.9, 0.038, 'stone', 0.002); for (let y = 3.9; y < 14.2; y += 0.85) slab(b, s.F.f, t, y, 0.56, 0.36, 0.098, 'stone', 0.002); }
  for (const [t0, w] of [[0.95, 6.1], [12.75, 6.1], [7.6, 4.55], [31.55, 4.55]]) for (const [y, h] of [[7.25, 0.4], [11.05, 0.4]]) slab(b, s.F.f, t0 + w / 2, y, w, h, 0.128, 'stone', 0.002);
  for (const [p, q] of [[C0, 20.45], [22.1, 22.6], [24.15, 24.4], [25.95, 26.1], [27.65, 28.2], [29.85, C1]]) slab(b, s.F.f, (p + q) / 2, 3.3, q - p, E - 3.4, 0.098, 'stone', 0.002); for (const [y, h] of [[7.2, 0.8], [11.2, 0.85]]) slab(b, s.F.f, (C0 + C1) / 2, y, C1 - C0 - 0.05, h, 0.048, 'stone', 0.002);
  s.body([[0.02, -0.12], [W - 0.02, -0.12], [W - 0.1, 28.5], [0.05, 28.5]], -9, 3.37, 'sandstone', {0: [span(1.6, 4.0, 0.15, 2.6, {frame: 'ochre', back: 'ochre', cols: 2}), span(4.8, 6.9, 0.15, 2.4, dark), ...[8.2, 10.6, 13.4, 15.6, 17.6, 20.8, 28.6, 32.2, 34.6].map(t => span(t, t + 1.4, 1.0, 1.2, {...dark, cols: 4})), span(23.7, 26.5, 0.4, 2.8, {frame: 'ochre', back: 'ochre', cols: 2, edge: 0.2})], 2: yard(35, [0.8])});
  extrude(b, s.P, [[22.6, 3.4], [23.6, 3.4], [23.6, 6.0], [22.6, 6.0]], 'v', -0.7, 0.02, 'stone'); extrude(b, s.P, [[26.6, 3.4], [27.6, 3.4], [27.6, 6.0], [26.6, 6.0]], 'v', -0.7, 0.02, 'stone'); extrude(b, s.P, [[22.4, 5.98], [27.8, 5.98], [27.2, 6.5], [25.8, 7.1], [24.4, 7.1], [23.0, 6.5]], 'v', -0.95, 0.02, 'stone'); s.body(s.box(22.7, 23.5, -0.68, -0.05), -9, 3.42, 'stone'); s.body(s.box(26.7, 27.5, -0.68, -0.05), -9, 3.42, 'stone'); s.body(s.box(23.55, 26.65, -0.08, 0.1), 3.3, 5.99, 'greyBrick', {0: [span(0.3, 2.8, 3.6, 2.1, {frame: 'ochre', edge: 0.12, cols: 4, bars: [1.0]})]});
  // a deep cornice on brackets, a slate mansard and a round glass dome over the hall
  slab(b, s.F.f, W / 2, E - 0.9, W + 0.1, 0.5, 0.168, 'stone', 0.002); slab(b, s.F.f, W / 2, E - 0.3, W + 0.16, 0.55, 0.568, 'stone', 0.002); for (let i = 0; i < 25; i++) slab(b, s.F.f, 0.45 + i * 1.508, E - 0.75, 0.24, 0.5, 0.448, 'stone', 0.002);
  extrude(b, s.P, [[0.05, E - 0.02], [28.4, E - 0.02], [25.4, 17.6], [22.6, 20.0], [3.4, 20.0], [1.6, 17.6]], 'u', 0.05, W - 0.1, 'slate'); for (const t of [5.0, 10.0, 15.7, 34.0]) s.body(s.box(t - 0.75, t + 0.75, 1.0, 4.0), E + 0.6, 18.0, 'stone', {0: [span(0.2, 1.3, 16.2, 1.4, {...pale, cols: 2})]});
  s.body(s.box(18.9, 31.4, 1.0, 5.5), E + 0.2, 20.6, 'slate'); const ring = (r: number) => each(10, i => { const a = i * Math.PI / 5; return [26.2 + r * Math.cos(a), 14.6 + r * Math.sin(a)] as P2; }); s.body(ring(3.6), 19.9, 21.6, 'greyBrick', Object.fromEntries(each(10, i => [i, [span(0.25, 1.95, 20.35, 1.0, {...dark, cols: 2})]]))); s.body(ring(2.7), 21.55, 22.5, 'blue', {}, 'slate'); s.body(ring(1.5), 22.45, 23.0, 'blue', {}, 'slate');
}

export function buildModernBernhardplein(tools: BuildingTools) {
  // heights count from the low road; the square on the other side lies 4.1 m higher
  const b = sunk(tools, 1.45, -1.6), s = lineAt(b, [-910.224, -1939.222])([-905.24, -1927.14], [-905.57, -1926.54]), TOP = 22.95, UP = 4.1, low = each(7, i => 3.8 + i * 2.87), high = each(6, i => UP + 2.35 + i * 2.87);
  const w = (ts: number[], ys: number[], wide = 0.95): Light[] => ts.flatMap(t => ys.map(y => span(t, t + wide, y, 1.55, {...pale, cols: wide > 1.5 ? 2 : 1, sill: 'stone'}))), log = (ts: number[], ys: number[], wide = 3.55): Light[] => ts.flatMap(t => ys.map(y => span(t, t + wide, y - 0.75, 2.4, {...dark, depth: 1.25, cols: 3})));
  const street = (n: number): Light[] => [...w([0.6, 2.4, 20.4, 22.1, 32.3, 33.9], low), ...w([4.6, 8.4, 12.4, 16.9, 24.2, 28.7, 36.0].slice(0, n), low, 2.35), ...each(8, i => span(4.6 + i * 4.2, 8.2 + i * 4.2, 0.1, 2.5, {frame: 'greyBrick', back: 'concrete', cols: 4}))];
  const A: P2[] = [[-41.25, -10.98], [0.7, 0], [0.74, 4.32], [0.18, 4.32], [-0.58, 7.41], [-6.45, 6.24], [-7.77, 15.64], [-45.95, 5.56], [-46.47, 0.81], [-45.94, 0.76], [-43.83, -6.97], [-44.28, -7.28], [-41.93, -11.36]], B: P2[] = [[3.97, 8.33], [43.44, 16.29], [40.29, 33.17], [-3.02, 24.92], [-3.95, 20.55], [-2.95, 17.4], [1.5, 18.15], [2.3, 16.2]];
  const la = [4.2, 8.4, 20.8, 25.0, 32.6], lb = [0.4, 8.5, 12.55, 20.2, 24.35, 32.2, 36.15];
  s.body(A, -9, TOP, 'brick', {0: street(7), 6: [...w([0.5, 2.2, 13.4, 16.6, 18.4, 29.6, 31.0, 37.4], high), ...log(la, high)], 9: w([1.5, 5.0], low, 1.9), 2: [], 1: w([1.2], low, 1.9)});
  s.body(B, -9, TOP, 'brick', {0: street(7), 1: [...w([5.6], low), ...w([11.0, 14.0], low)], 2: [...w([4.95, 6.7, 16.95, 18.7, 28.75, 30.5], high), ...log(lb, high), span(40.6, 43.0, UP + 1.3, 2.2, {...pale, cols: 1})], 4: w([1.0], high)});
  // pale floor lines, railings before the balconies and the edge of the roof
  for (const [l, ys] of [[side(b, s, A[0], A[1]), low], [side(b, s, B[0], B[1]), low], [side(b, s, B[1], B[2]), low]] as [Line, number[]][]) { for (const y of ys.slice(1)) slab(b, l.F.f, l.L / 2, y - 1.15, l.L - 0.04, 0.17, 0.08, 'stone', -0.03); slab(b, l.F.f, l.L / 2, TOP - 0.3, l.L + 0.05, 0.36, 0.18, 'stone', -0.05); }
  for (const [l, ts] of [[side(b, s, A[6], A[7]), la], [side(b, s, B[2], B[3]), lb]] as [Line, number[]][]) { for (const y of high.slice(1)) slab(b, l.F.f, l.L / 2, y - 0.95, l.L - 0.04, 0.17, 0.08, 'stone', -0.03); slab(b, l.F.f, l.L / 2, TOP - 0.3, l.L + 0.05, 0.36, 0.18, 'stone', -0.05); for (const t of ts) for (const y of high) slab(b, l.F.f, t + 1.77, y - 0.72, 3.75, 0.88, 0.14, 'concrete', -0.02); }
  for (const l of [side(b, s, A[0], A[1]), side(b, s, B[0], B[1])]) { l.body(l.box(4.3, l.L - 1.4, -0.85, 0.06), 2.72, 2.9, 'stone'); for (const h of [0.45, 0.9]) l.body(l.box(4.35, l.L - 1.45, -0.82, -0.76), 2.88 + h, 2.94 + h, 'greyBrick'); for (let t = 4.4; t < l.L - 1.5; t += 2.4) l.body(l.box(t, t + 0.06, -0.82, -0.76), 2.88, 3.85, 'greyBrick'); }
  // the stair tower between the two wings: cream panes over a dark hall
  const C: P2[] = [[-6.4, 6.26], [-0.55, 7.44], [3.9, 8.33], [2.25, 17.7], [-7.7, 15.6]], t = side(b, s, C[1], C[2]); s.body(C, -9, 25.8, 'sandstone', {1: [...each(8, i => span(0.5, 4.0, 3.3 + i * 2.75, 2.45, {...pale, back: 'glass', cols: 2})), span(0.6, 3.9, 0.15, 2.6, {...dark, cols: 3})], 3: each(6, i => span(3.0, 7.0, UP + 3.2 + i * 2.75, 2.3, {...pale, cols: 3})).concat(span(3.0, 7.0, UP + 0.2, 2.6, {...dark, cols: 3}))}); s.body([[-6.75, 7.8], [-1.3, 9.0], [-2.5, 15.2], [-7.5, 14.1]], 25.75, 28.0, 'sandstone'); slab(b, t.F.f, 2.28, 2.85, 4.4, 0.22, 0.9, 'stone', -0.05);
}
