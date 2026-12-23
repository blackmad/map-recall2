/**
 * Five modern corners round the old town: the wedge of flats on the Westerdoksdijk with its stacked glass balconies, the office at De
 * Ruijterkade 6 with its hanging glass rooms, the block of 1973 and the two old fronts it swallowed at the Van der Hoopstraat, the brick
 * shops and flats at Wibautstraat 87, and the cream corner house at Plantage Middenlaan 4.
 *
 * Metres read off grids over the panoramas of 2019 to 2024, CC BY 4.0, heights counted from the street in front, scaled on the AHN roofs and
 * the BAG outlines. Guessed: courts and rear walls, and the parts of Wibautstraat 87 that stood behind scaffolding.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type P2} from './modern-front-kit';
import {archHead, disc, extrude, span, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {streetLine, yard} from './antoniesbreestraat-builder';

const dark = {frame: 'greyBrick', edge: 0.08} as const, pale = {frame: 'stone', edge: 0.09} as const;
type Line = ReturnType<typeof streetLine>;
const lineAt = (b: BuildingTools, O: P2) => { const w = (p: number, q: number): P2 => [p - O[0], q - O[1]]; return (a: P2, c: P2) => streetLine(b, w(...a), w(...c)); };
const each = <T>(n: number, f: (i: number) => T): T[] => Array.from({length: n}, (_, i) => f(i));
const side = (b: BuildingTools, s: Line, p: P2, q: P2): Line => streetLine(b, s.at(...p), s.at(...q));

export function buildModernWesterdok(tools: BuildingTools) {
  const b = up(tools, -0.49, 0), s = lineAt(b, [-2703.781, 2349.948])([-2691.46, 2319.22], [-2710.22, 2390.85]), TOP = 37.1, row = (k: number) => 6.85 + 2.93 * k, BAND = 46.6, CUT: P2 = [60.1, 5.78];
  const win = (t: number, k: number): Light => span(t, t + 1.78, row(k), 1.85, {...pale, frame: 'concrete', cols: 2, bars: [0.55]}), rows = each(10, k => k), skip = (t: number) => (k: number) => k !== 5 || t > BAND;
  const cols = each(23, i => 1.3 + i * 2.73), west = side(b, s, CUT, [8.31, 23.9]), WL = west.L, wc = each(19, i => 2.2 + i * 2.73);
  s.body([[0, 0], [63.7, 0], CUT, [8.31, 23.9]], -9, TOP, 'brick', {
    0: [...cols.flatMap(t => rows.filter(skip(t)).map(k => win(t, k))), ...each(11, i => span(1.2 + i * 5.46, 5.5 + i * 5.46, 0.9, 4.6, {...dark, cols: 3, bars: [3.2], shop: true}))],
    2: [...wc.flatMap(t => rows.filter(k => k !== 5 || t < 38).map(k => win(t, k))), ...each(9, i => span(1.6 + i * 5.46, 6.0 + i * 5.46, 0.9, 4.4, {...dark, cols: 3, bars: [3.1], shop: true}))], 1: rows.map(k => span(0.6, 2.4, row(k), 1.85, {...pale, cols: 2}))});
  // the white glazed storey that runs through the brick, half way up
  const storey = (l: Line, t0: number, t1: number) => { const n = Math.round((t1 - t0) / 2.73), w = (t1 - t0) / n; l.body(l.box(t0, t1, -0.36, 1), row(5) - 0.55, row(5) + 2.45, 'stone', {0: each(n, i => span(i * w + 0.22, (i + 1) * w - 0.12, row(5) - 0.2, 2.2, {...dark, cols: 3}))}); };
  storey(s, 0.02, BAND); storey(west, 38.4, WL - 0.05);
  const cornice = (l: Line, t0: number, t1: number) => slab(b, l.F.f, (t0 + t1) / 2, TOP - 0.55, t1 - t0, 0.62, 0.5, 'stone', -0.1); cornice(s, 0, 63.7); cornice(west, 0, WL);
  // the glass-railed walkway over the shops
  const deck = (l: Line, t0: number, t1: number) => { l.body(l.box(t0, t1, -1.3, 0.05), 5.85, 6.25, 'stone'); slab(b, l.F.f, (t0 + t1) / 2, 6.35, t1 - t0 - 0.1, 0.95, 0.06, 'blue', 1.2); for (let t = t0 + 0.1; t < t1; t += 2.7) slab(b, l.F.f, t, 6.2, 0.07, 1.15, 0.08, 'greyBrick', 1.12); }; deck(s, 18.2, 63.6); deck(west, 0.1, 40.8);
  // two stacks of deep balconies on the water side, left and right in turn
  const step = (t0: number, t1: number, k: number) => { const y = row(k) - 0.3, w = t1 - t0; west.body(west.box(t0, t1, -2.3, 0.05), y - 0.5, y, 'bronze'); slab(b, west.F.f, t0 + w / 2, y - 0.02, w - 0.04, 1.0, 0.06, 'blue', 2.22); for (const t of [t0, t1 - 0.06]) west.body(west.box(t, t + 0.06, -2.24, 0.02), y - 0.02, y + 0.98, 'blue'); };
  for (let k = 1; k < 9; k++) { if (k % 2) { step(17.0, 22.4, k); step(30.2, 34.7, k); } else { step(20.6, 24.8, k); step(33.2, 39.8, k); } } step(43.8, 50.2, 7); step(46.6, 53.2, 2);
  // the sharp end: a glass room set back behind floors that run to the point
  const tip: P2[] = [[63.6, -0.12], [74.05, -0.12], [74.05, 0.95], [60.05, 5.9], [60.0, 4.9]], G: P2[] = [[62.0, 1.1], [70.4, 1.1], [70.4, 1.55], [60.4, 5.0]], floors = [6.0, 12.25, 18.5, 24.75, 31.0], lv = [0.8, ...floors.map(y => y + 0.25)];
  s.body(G, -9, TOP - 0.2, 'greyBrick', {0: lv.flatMap(y => each(3, i => span(1.85 + i * 2.15, 3.85 + i * 2.15, y, 4.9, {...pale, cols: 1, bars: [2.7]}))), 2: lv.flatMap(y => each(4, i => span(0.4 + i * 2.45, 2.65 + i * 2.45, y, 4.9, {...pale, cols: 1, bars: [2.7]})))});
  for (const y of [...floors, TOP - 0.55]) s.body(tip, y - 0.35, y + 0.1, 'stone', {}, 'stone'); for (const y of floors) for (const [p, q] of [[tip[0], tip[1]], [tip[1], tip[2]], [tip[2], tip[3]]] as [P2, P2][]) { const l = side(b, s, p, q); slab(b, l.F.f, l.L / 2, y + 0.08, l.L - 0.2, 1.0, 0.06, 'blue', -0.14); }
  s.body(s.box(69.2, 69.7, 0.35, 0.8), -9, TOP - 0.6, 'stone'); s.body(s.box(16, 21, 6, 12), TOP - 0.05, 39.4, 'greyBrick');
}

export function buildModernRuijterkade6(tools: BuildingTools) {
  const b = up(tools, 0.04, 0), s = lineAt(b, [-2503.777, 1731.718])([-2482.6, 1739.21], [-2509.5, 1770.88]), TOP = 23.6, y = (k: number) => 3.95 + 3.08 * k;
  const R: P2[] = [[0, 0], [41.5, 0], [41.5, 13.4], [12.47, 13.4], [11.35, 16.2], [8.66, 16.1], [3.98, 29.96], [-1.44, 28.13], [-3.95, 30.7], [-5.14, 28.58], [-4.6, 27.05], [-8.73, 25.62]];
  /** Glass between the bands of the wall from `t0` to `t1`; the ground floor on its plinth. */
  const glass = (t0: number, t1: number, from = 0): Light[] => { const n = Math.max(1, Math.round((t1 - t0) / 3.4)), w = (t1 - t0) / n; return each(7 - from, k => k + from).flatMap(k => each(n, i => span(t0 + i * w + 0.1, t0 + (i + 1) * w - 0.1, k ? y(k) - 1.63 : 2.1, k ? 1.65 : 1.87, {...dark, cols: 3}))); };
  const H = 27.13; s.body(R, -9, TOP, 'greyBrick', {0: [...glass(8.7, 41.3), ...glass(0.2, 8.6, 2), ...each(3, i => span(0.3 + i * 2.8, 2.95 + i * 2.8, 1.0, 4.7, {...dark, cols: 2, bars: [2.6]}))], 2: glass(0.3, 28.7), 5: glass(0.3, 14.3), 6: glass(0.4, 5.3), 11: [...glass(0.4, 18.6), ...glass(18.7, H - 0.2, 2), ...each(3, i => span(18.8 + i * 2.75, 21.4 + i * 2.75, 1.0, 4.7, {...dark, cols: 2, bars: [2.6]}))]});
  const bands = (p: P2, q: P2, t0 = 0, foot = 0) => { const l = side(b, s, p, q); for (let k = 0; k < 7; k++) { const a = k < 1 ? t0 : 0, e = k < 1 && foot ? foot : l.L; slab(b, l.F.f, (a + e) / 2, y(k) + 0.02, e - a + 0.2, k === 6 ? 1.3 : 1.35, 0.35, 'sandstone', -0.05); for (let j = 1, n = Math.round((e - a) / 5.2); j < n; j++) slab(b, l.F.f, a + (j + (k % 2) * 0.25) * (e - a) / n, y(k) + 0.06, 0.07, 1.2, 0.07, 'stone', 0.29); } };
  bands([0, 0], [41.5, 0], 8.7); bands(R[11], R[0], 0, 18.6); bands(R[2], R[3]); bands(R[5], R[6]); bands(R[6], R[7]);
  const w = side(b, s, R[11], R[0]); slab(b, s.F.f, 25.1, -0.5, 33.0, 2.5, 0.2, 'concrete', -0.05); slab(b, w.F.f, 9.3, -0.5, 18.8, 2.5, 0.2, 'concrete', -0.05);
  // the open corner at the entrance: tall glass, one pale post and a thin roof
  s.body(s.box(5.0, 5.4, -1.0, -0.6), -9, 6.3, 'stone'); s.body([[8.7, -1.3], [8.7, 0.05], [0.1, 0.05], [-2.9, 8.6], [-4.2, 8.2], [-0.95, -1.3]].reverse() as P2[], 6.25, 6.75, 'concrete');
  // glass rooms that hang out over the quay
  const room = (l: Line, t0: number, t1: number, y0: number, y1: number, d = 1.7) => { const L = t1 - t0, n = Math.max(3, Math.round(L / 2)), p = (L - 0.3) / n, h = y1 - y0 - 1.5; l.body(l.box(t0, t1, -d, 0.05), y0, y1, 'sandstone', {0: each(n, i => span(0.2 + i * p, 0.1 + (i + 1) * p, y0 + 1.15, h, {...dark, cols: 1})), 1: [span(0.35, d * 0.75, y0 + 1.15, h, dark)], 3: [span(d * 0.25 + 0.05, d - 0.3, y0 + 1.15, h, dark)]}, 'sandstone'); };
  room(s, 6.8, 12.9, 16.6, 21.5); room(s, 26.8, 34.4, 13.4, 18.0); room(s, 19.3, 27.4, 7.1, 11.3); room(w, 6.3, 12.7, 10.0, 13.6);
  // the dark stair at the east end and the pale plant room on the roof
  s.body([[41.45, 1.2], [44.4, 1.2], [44.4, 12.2], [41.45, 12.2]], -9, 25.9, 'greyBrick', {1: each(7, k => span(4.4, 6.4, 2.6 + k * 3.08, 1.5, dark)), 0: each(7, k => span(0.9, 2.0, 2.6 + k * 3.08, 1.5, dark))}, 'slate');
  s.body([[2.1, 2.3], [15.6, 2.3], [16, 10.75], [12.4, 13.2], [8.7, 15.9], [-1.8, 12.4]], TOP - 0.05, 27.3, 'concrete');
}

export function buildModernWitten1973(tools: BuildingTools) {
  const b = up(tools, 0.26, 0), s = lineAt(b, [-3770.73, 1910.301])([-3769.65, 1916.09], [-3783.43, 1929.85]), TOP = 15.6, rows = [13.0, 10.45, 7.95, 5.45], back = [12.6, 9.85, 7.05];
  const w = (p: number, q: number, y: number, h = 1.65): Light => span(p, q, y, h, {...pale, cols: q - p > 1.5 ? 3 : 1, bars: q - p > 1.5 ? [] : [0.4], sill: 'stone'});
  // the brown block of 1973 over its arcade
  const N: P2[] = [[0, 0], [19.47, 0], [19.47, 7.59], [19.78, 7.59], [19.78, 9.97], [19.55, 9.97], [19.58, 33.57], [8.65, 33.47], [8.6, 8.4], [0, 8.4]], low: P2[] = [[2.0, 3.4], [9.9, 11.4]];
  s.body(N, 4.35, TOP, 'brick', {0: rows.flatMap(y => [w(1.2, 3.3, y), w(6.0, 6.9, y), w(9.3, 10.2, y), w(12.5, 13.4, y), w(16.2, 18.2, y)]), 1: rows.flatMap(y => [w(0.5, 2.5, y), w(4.4, 5.3, y)]), 5: back.flatMap(y => [w(0.8, 3.0, y), w(4.2, 5.1, y), w(7.4, 8.4, y), w(9.5, 11.5, y), w(17.6, 19.7, y), w(20.8, 21.7, y)]), 6: yard(10.9, back), 7: yard(25, rows), 8: yard(8.6, rows)});
  s.body([[19.55, 10.0], [19.56, 33.55], [8.7, 33.45], [8.65, 10.0]], -9, 4.37, 'sandstone', {0: [w(0.8, 3.0, 1.2, 3.0), w(4.2, 5.1, 1.2, 3.0), w(7.4, 8.4, 2.4), w(9.5, 11.5, 1.2, 3.0), span(13.6, 15.9, 0.3, 2.9, {...dark, cols: 3, bars: [2.2]}), w(17.6, 19.7, 1.2, 3.0), w(20.8, 21.7, 2.4)]});
  { const l = side(b, s, [19.55, 9.97], [19.58, 33.57]); l.body(l.box(13.4, 16.1, -0.36, 2), 4.3, 17.0, 'stone', {0: [4.9, 7.65, 10.4, 13.1].map(y => span(1.0, 1.65, y, 1.35, pale))}); }
  s.body(s.box(0.1, 16.6, 2.7, 8.3), -9, 4.37, 'greyBrick', {0: each(5, i => span(0.4 + i * 3.2, 3.2 + i * 3.2, 0.5, 2.5, {...pale, cols: 3, shop: true})), 1: [span(0.8, 4.6, 0.6, 2.4, {...pale, cols: 3, shop: true})]}); s.body([[0.1, 2.55], [16.75, 2.55], [16.75, 8.3], [0.1, 8.3]], 3.25, 4.37, 'red');
  s.body(s.box(-0.02, 19.55, -0.06, 0.6), 3.95, 4.45, 'greyBrick'); s.body(s.box(18.95, 19.55, 0.55, 9.9), 3.95, 4.45, 'greyBrick'); for (const t of [0.2, 4.6, 9.4, 14.2, 19.0]) s.body(s.box(t, t + 0.4, 0.05, 0.45), -9, 3.97, 'greyBrick'); for (const v of [4.7, 9.4]) s.body(s.box(19.0, 19.4, v, v + 0.4), -9, 3.97, 'greyBrick');
  slab(b, s.F.f, 9.73, TOP - 0.1, 19.6, 0.18, 0.12, 'greyBrick', -0.04); s.body(s.box(-6.5, 8.7, 5.9, 22.9), -9, 4.6, 'sandstone', {}, 'slate');

  // the two fronts of about 1880 and their corner on the Van der Hoopstraat, cream cornices over arched windows
  const EA = 13.1, ot = (t: number, y: number): Light => span(t - 0.54, t + 0.54, y, 2.0, {...pale, bars: [1.0], sill: 'stone'});
  const O: P2[] = [[-20.31, 21.9], [-19.56, 0], [-0.02, 0], [-0.02, 5.95], [-6.6, 5.95], [-6.6, 21.9]], e = side(b, s, O[0], O[1]), two = [6.95, 9.75], c0 = [1.15, 2.85, 4.55, 6.7, 8.4, 10.1], c1 = [12.05, 13.75, 15.45, 17.6, 19.3, 20.9], cs = each(11, i => 1.1 + i * 1.73);
  s.body(O, -9, EA, 'ochre', {0: [...c0.flatMap(t => [4.3, ...two].map(y => ot(t, y))), ...c1.flatMap(t => two.map(y => ot(t, y))), span(0.4, 3.3, 0.8, 2.3, {...pale, cols: 3, shop: true}), span(3.7, 4.7, 0.2, 2.9, {frame: 'greyBrick', bars: [2.2]}), span(6.4, 7.5, 0.2, 2.9, {frame: 'greyBrick', bars: [2.2]}), span(7.9, 10.4, 0.8, 2.3, {...pale, cols: 3, shop: true}), ...[[11.5, 14.4], [14.8, 17.6], [18.3, 21.3]].flatMap(([p, q]) => [span(p, q, 0.6, 2.7, {...pale, cols: 2, shop: true}), span(p, q, 4.15, 1.85, {...pale, cols: 4})])],
    1: [...cs.flatMap(t => two.map(y => ot(t, y))), ...each(5, i => [span(0.55 + i * 3.8, 3.7 + i * 3.8, 0.6, 2.7, {...pale, cols: 2, shop: true}), span(0.55 + i * 3.8, 3.7 + i * 3.8, 4.15, 1.85, {...pale, cols: 4})]).flat()], 2: [], 3: yard(6.5, [7, 9.8]), 4: yard(15.9, [7, 9.8]), 5: []});
  for (const [l, ts, all] of [[e, [...c0, ...c1], c0], [side(b, s, [-19.56, 0], [-0.02, 0]), cs, []]] as [Line, number[], number[]][]) {
    for (const t of ts) for (const y of two) archHead(b, l.F, t, 1.08, y + 2.0, 0.16, 'ochre'); for (const t of all) archHead(b, l.F, t, 1.08, 6.3, 0.16, 'ochre');
    slab(b, l.F.f, l.L / 2, EA - 0.75, l.L, 0.75, 0.12, 'stone', -0.04); slab(b, l.F.f, l.L / 2, EA - 0.02, l.L + 0.3, 0.5, 0.55, 'stone', -0.1); for (let t = 0.3; t < l.L; t += 1.72) slab(b, l.F.f, t, EA - 0.7, 0.26, 0.7, 0.32, 'stone', 0.04);
    for (let t = l === e ? 2.7 : 4.8; t < l.L - 1; t += 5.65) { l.body(l.box(t - 0.8, t + 0.8, 0.3, 3.4), EA - 0.06, 14.6, 'stone', {0: [span(0.35, 1.25, EA + 0.6, 0.8, dark)]}); l.body(l.box(t - 0.95, t + 0.95, 0.15, 3.5), 14.55, 14.8, 'stone'); }
    const a = l === e ? 11.2 : 0; slab(b, l.F.f, (a + l.L) / 2, 6.25, l.L - a, 0.35, 0.4, 'stone', -0.04); slab(b, l.F.f, (a + l.L) / 2, 3.5, l.L - a, 0.45, 0.2, 'stone', -0.04); if (l === e) slab(b, l.F.f, 5.5, 3.35, 10.9, 0.55, 0.3, 'stone', -0.04);
  }
  for (const v of [2.0, 7.65]) { const l = side(b, s, O[0], O[1]); extrude(b, l.P, [[0.6, 14.6], [0.85, 14.6], [-0.4, 16.6], [-0.65, 16.5]], 'u', v + 0.6, v + 0.75, 'greyBrick'); }
}

export function buildModernWibautstraat87(tools: BuildingTools) {
  const b = up(tools, -0.05, 0), s = lineAt(b, [-1404.864, -1115.924])([-1386.89, -1089.83], [-1404.67, -1097.0]), TOP = 15.3, A = 11.7, B = 8.8, C = 5.95;
  const w = (p: number, q: number, y: number, h = 1.45): Light => span(p, q, y, h, {...pale, cols: q - p > 2 ? 3 : q - p > 1 ? 2 : 1, sill: 'sandstone'}), log = (p: number, q: number, y: number): Light => span(p, q, y - 0.75, 2.3, {...pale, depth: 1.4, cols: Math.max(2, Math.round((q - p) / 1.3))});
  /** What stands before a loggia: a pale lintel, a brick parapet and a yellow rail. */
  const front = (l: Line, p: number, q: number, y: number) => { slab(b, l.F.f, (p + q) / 2, y + 1.52, q - p + 0.3, 0.26, 0.2, 'sandstone', -0.05); slab(b, l.F.f, (p + q) / 2, y - 0.75, q - p - 0.06, 0.6, 0.08, 'greyBrick', -0.2); slab(b, l.F.f, (p + q) / 2, y + 0.2, q - p - 0.04, 0.08, 0.08, 'ochre', 0.06); for (const t of [p + 0.1, q - 0.1]) slab(b, l.F.f, t, y - 0.3, 0.06, 0.55, 0.2, 'ochre', -0.08); };
  const shop = (p: number, q: number): Light => span(p, q, 0.5, 2.7, {frame: 'blue', cols: Math.max(2, Math.round((q - p) / 1.5)), shop: true});
  // the wide front with the medical shop
  s.body([[0, 0], [19.17, 0], [19.17, 12.5], [0, 12.5]], -9, TOP, 'brick', {0: [w(0.7, 3.4, A), w(5.0, 6.4, A - 0.1), w(8.0, 9.2, A - 0.1), w(5.0, 6.4, 13.5, 1.2), w(8.0, 9.2, 13.5, 1.2), w(11.7, 14.5, A), w(15.1, 17.8, A), ...[B, C].flatMap(y => [w(1.9, 4.6, y), log(4.8, 9.9, y), w(10.3, 13.1, y), w(16.2, 18.7, y)]), shop(0.8, 4.5), shop(5.0, 9.6), shop(10.1, 14.0), shop(14.6, 18.6)], 2: yard(19, [12, 9, 6]), 3: []});
  for (const y of [B, C]) front(s, 4.8, 9.9, y); slab(b, s.F.f, 9.7, 3.4, 18.4, 0.5, 0.14, 'blue', -0.04); slab(b, s.F.f, 7.3, 3.44, 6.4, 0.5, 0.5, 'blue', 0.12); slab(b, s.F.f, 7.3, 3.55, 3.4, 0.28, 0.05, 'stone', 0.63);
  // the notch beside it, and the tall end on the square
  s.body([[19.2, 1.15], [22.9, 1.15], [22.9, 12], [19.2, 12]], -9, 16.3, 'brick', {0: [w(0.8, 2.3, 13.9, 1.3), w(0.8, 2.3, A), log(0.4, 3.3, B), log(0.4, 3.3, C), shop(0.9, 2.7)]}); s.body([[22.92, 1.15], [24.6, 1.15], [24.6, 12], [22.92, 12]], -9, 13.7, 'brick', {0: [w(0.2, 1.45, 11.4), w(0.2, 1.45, B), w(0.2, 1.45, C), span(0.25, 1.4, 0.3, 2.4, dark)]}); { const l = side(b, s, [19.2, 1.15], [22.9, 1.15]); for (const y of [B, C]) front(l, 0.4, 3.3, y); }
  s.body([[24.62, -0.02], [34.66, -0.34], [35.18, 18.2], [24.62, 18.4]], -9, 13.6, 'brick', {0: [...[11.0, 8.4, 5.7].flatMap(y => [w(0.5, 1.95, y), w(5.0, 5.9, y)]), span(3.4, 9.2, 0.6, 2.4, {frame: 'greyBrick', cols: 4, shop: true}), span(0.2, 1.4, 0.2, 2.3, dark)], 1: [...[A, B, C].flatMap(y => [log(0.7, 8.6, y), log(9.9, 17.9, y)]), span(0.8, 8.2, 0.4, 2.7, {...dark, cols: 5, shop: true}), span(10.2, 17.6, 0.4, 2.7, {...dark, cols: 5})], 2: yard(10, [11, 8.4]), 3: []});
  s.body([[26.65, -0.09], [34.7, -0.36], [35.22, 18.25], [26.65, 18.35]], 13.55, 16.1, 'brick', {0: [w(6.0, 6.9, 13.9, 1.4)], 1: [w(1.7, 4.4, 14.0), w(5.0, 7.8, 14.0), w(10.5, 13.2, 14.0), w(13.9, 16.6, 14.0)]}); slab(b, side(b, s, [24.62, -0.02], [34.66, -0.34]).F.f, 6.3, 3.15, 6.2, 0.4, 0.1, 'blue', -0.04);
  { const l = side(b, s, [34.66, -0.34], [35.18, 18.2]); for (const y of [A, B, C]) { front(l, 0.7, 8.6, y); front(l, 9.9, 17.9, y); } slab(b, l.F.f, 9.3, 3.35, 18.4, 0.4, 0.3, 'sandstone', -0.05); }
  // the blocks behind on the square: flat brick bays with balconies let in between them
  const R: P2[] = [[22.01, 18.45], [35.18, 18.25], [36.72, 18.15], [36.9, 24.66], [35.37, 24.71], [35.58, 32.57], [37.13, 32.52], [37.33, 39.06], [35.77, 39.11], [35.8, 43.34], [22.65, 43.67]], bay = [13.9, 11.3, 8.6, 5.95].flatMap(y => [w(0.2, 1.65, y), w(4.8, 6.25, y)]), l4 = side(b, s, R[4], R[5]), l8 = side(b, s, R[8], R[9]);
  s.body(R, -9, 16.2, 'brick', {2: [...bay, span(0.5, 6.0, 0.4, 2.7, {...dark, cols: 4, shop: true})], 4: [w(0.6, 3.4, 13.9), w(4.6, 7.4, 13.9), ...[A - 0.4, B, C].flatMap(y => [log(0.3, 3.8, y), log(4.1, 7.6, y)]), span(0.4, 7.4, 0.4, 2.8, {...dark, cols: 5, shop: true})], 6: [...bay, span(1.0, 5.6, 0.5, 2.6, {...dark, cols: 3})], 8: [w(0.7, 3.4, 13.9), ...[A - 0.4, B, C].map(y => log(0.4, 3.9, y)), span(0.8, 3.6, 0.2, 2.6, {frame: 'red', back: 'red', cols: 3})], 9: [11.3, 8.6, 5.95].flatMap(y => [w(1.6, 4.2, y), w(8.6, 11.2, y)]), 10: yard(25, [13.9, 11.3, 8.6, 5.95])});
  for (const y of [A - 0.4, B, C]) { front(l4, 0.3, 3.8, y); front(l4, 4.1, 7.6, y); front(l8, 0.4, 3.9, y); } slab(b, l4.F.f, 3.9, 3.6, 7.8, 0.35, 0.3, 'sandstone', -0.05); s.body([[19.3, 12.45], [24.5, 12.45], [24.5, 18.4], [0.1, 18.7], [0.1, 12.45]], -9, 2.9, 'brick', {}, 'slate');
}

export function buildModernMiddenlaan4(tools: BuildingTools) {
  const b = up(tools, 0.02, 0), s = lineAt(b, [-1536.006, 80.752])([-1544.25, 87.62], [-1552.45, 73.2]), EAVE = 13.3, ys = [10.1, 7.5, 4.95], T = 1.85;
  const w = (p: number, q: number): Light[] => [...ys.map(y => span(p, q, y, 1.95, {...pale, cols: q - p > 1.4 ? 2 : 1, bars: [0.55], sill: 'stone'})), span(p, q, T, 2.15, {...dark, cols: 2})], log = (p: number, q: number): Light[] => [...ys.map(y => span(p, q, y - 0.05, 2.1, {frame: 'greyBrick', edge: 0.05, depth: 1.3, cols: 2})), span(p, q, T, 2.2, {frame: 'greyBrick', edge: 0.05, depth: 1.3, cols: 2})];
  const R: P2[] = [[0, 0], [16.59, 0], [16.59, 11.04], [17.29, 11.75], [17.29, 12.49], [13.04, 12.49], [13.05, 19.72], [0.04, 19.74], [0.01, 11.39], [-0.47, 8.64], [0, 8.45]], W = side(b, s, [0, 8.45], [0, 0]), N = side(b, s, [0.04, 19.74], [0.01, 11.39]);
  s.body(R, -9, EAVE, 'sandstone', {0: [...log(0.7, 2.75), ...w(4.5, 5.5), ...w(7.8, 9.2), ...w(11.1, 12.5), ...w(13.3, 14.9)], 1: [], 7: [...w(1.5, 3.1), ...w(3.9, 5.1), ...ys.map(y => span(7.1, 8.1, y, 1.95, {...pale, bars: [0.55], sill: 'stone'}))], 10: [...ys.map(y => span(1.0, 2.05, y, 1.95, {...pale, bars: [0.55], sill: 'stone'})), ...log(5.65, 7.65)], 6: yard(13, ys), 5: yard(7.2, ys)});
  // dark plinth, a band over the ground floor, the frames round the balconies and a deep cornice
  for (const [l, cut] of [[s, [0, 16.59]], [W, [0, 8.45]], [N, [0, 8.35]]] as [Line, P2][]) { const [p, q] = cut, m = (p + q) / 2, L = q - p; slab(b, l.F.f, m, -1, L, 2.8, 0.06, 'greyBrick', -0.01); slab(b, l.F.f, m, 4.3, L, 0.45, 0.12, 'stone', -0.04); slab(b, l.F.f, m, EAVE - 0.45, L + 0.2, 0.5, 0.4, 'stone', -0.06); }
  for (const [l, c] of [[s, 1.72], [W, 6.65]] as [Line, number][]) for (const y of ys) { for (const t of [c - 1.25, c + 1.25]) slab(b, l.F.f, t, y - 0.35, 0.22, 2.55, 0.08, 'stone', -0.02); slab(b, l.F.f, c, y + 0.55, 2.0, 0.07, 0.07, 'greyBrick', -0.08); slab(b, l.F.f, c, y + 0.1, 2.0, 0.05, 0.05, 'greyBrick', -0.08); for (let i = 0; i < 8; i++) slab(b, l.F.f, c - 0.9 + i * 0.257, y - 0.03, 0.04, 0.6, 0.04, 'greyBrick', -0.08); }
  for (const [l, t] of [[W, 1.5], [N, 7.6]] as [Line, number][]) { extrude(b, l.P, disc(t, 3.2, 0.62, 18), 'v', -0.05, 0.1, 'greyBrick'); extrude(b, l.P, disc(t, 3.2, 0.5, 18), 'v', -0.09, 0.1, 'glass'); }
  // little curved rails before the wide windows on the avenue
  for (const c of [8.5, 14.1]) for (const y of ys) balcony(b, s.F, c - 0.75, 1.5, 0.22, y - 0.02, {slab: 'stone', slabT: 0.08, railH: 0.75, rail: 'greyBrick', steps: 2});
  s.body([[0.6, 1.15], [16.5, 1.15], [16.5, 11.0], [12.9, 12.4], [12.9, 19.6], [0.7, 19.6]], EAVE - 0.05, 14.9, 'sandstone', {0: each(4, i => span(1.0 + i * 3.8, 3.4 + i * 3.8, 13.65, 0.95, {...dark, cols: 3}))}); s.body([[0.4, 0.75], [16.7, 0.75], [16.7, 11.1], [13.0, 12.6], [13.0, 19.72], [0.5, 19.72]], 14.85, 15.1, 'greyBrick', {}, 'slate');
}
