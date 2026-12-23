/**
 * Five modern blocks on busy corners: the brick slab of 2014 on the Wibautstraat with its white attic under one long roof, the brick towers of
 * 2004 on the Geuzenkade, the pink homes of 1988 on the Nassauplein with a stack of round white balconies, the former bank of 1973 on the
 * Haarlemmerplein with three pointed brick bays, and the shops of 1977 between the Singel and the Kalverstraat with concrete fins and hoods.
 *
 * Metres read off grids over the panoramas of 2019 to 2023, CC BY 4.0, moved to the height of the street in front of each wall and scaled on the
 * AHN roofs and the BAG outlines. Guessed: every yard side, and the party wall of the Singel block.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type P2} from './modern-front-kit';
import {extrude, span, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {streetLine, yard} from './antoniesbreestraat-builder';

const dark = {frame: 'greyBrick', edge: 0.08} as const, pale = {frame: 'stone', edge: 0.09} as const;
type Line = ReturnType<typeof streetLine>;
const lineAt = (b: BuildingTools, O: P2) => { const w = (p: number, q: number): P2 => [p - O[0], q - O[1]]; return (a: P2, c: P2) => streetLine(b, w(...a), w(...c)); };
const each = <T>(n: number, f: (i: number) => T): T[] => Array.from({length: n}, (_, i) => f(i));
/** A line along one side of a body drawn on `s`, to hang boxes and balconies on it. */
const side = (b: BuildingTools, s: Line, p: P2, q: P2): Line => streetLine(b, s.at(...p), s.at(...q));

export function buildModernWibautstraat198(tools: BuildingTools) {
  const b = up(tools, -1.57, 0), s = lineAt(b, [-1323.354, -1588.081])([-1297.1, -1608.2], [-1320.4, -1543.8]), F = s.F, rows = [6.6, 9.3, 12.05, 14.75, 17.45, 20.2];
  const pairs = [[1.1, 3.4], [6.5, 8.75], [12.1, 14.4], [18.0, 20.3], [23.5, 25.8], [29.4, 31.8], [34.9, 37.2], [40.5, 42.8], [46.1, 48.4], [51.6, 54.0], [57.4, 59.8], [62.9, 65.3]] as const, all = pairs.flat();
  const tall = (t: number, y: number, w = 1.45): Light => span(t, t + w, y, 2.05, {...dark, cols: 2, bars: [0.78]}), slabRing: P2[] = [[0, 0], [68.5, 0], [68.5, 3.5], [69.8, 3.7], [68.6, 10.8], [56.4, 8.6], [49.3, 8.4], [47.6, 11.6], [3.4, 12.2], [-1.1, 6.0], [0, 6.0]];
  s.body(slabRing, 5.97, 23.4, 'brick', {0: rows.flatMap(y => all.map(t => tall(t, y))), 1: rows.map(y => tall(1.0, y)), 3: rows.flatMap(y => [tall(1.3, y), tall(4.4, y)]), 7: yard(44, [8, 10.8, 13.6, 16.4, 19.2]), 10: rows.flatMap(y => [tall(0.7, y), tall(3.4, y)])});
  // the pale shop floor: openings between broad piers
  s.body(slabRing, -9, 5.97, 'stone', {0: pairs.map(([p]) => span(p - 0.5, p + 4.25, -0.2, 4.95, {...dark, cols: 4, bars: [3.4], shop: true})), 1: [span(0.5, 3.0, -0.2, 4.6, {...dark, cols: 2, bars: [3.4]})], 3: [span(0.8, 3.3, -0.2, 4.6, {...dark, cols: 2, bars: [3.4]}), span(4.1, 6.6, -0.2, 4.6, {...dark, cols: 2, bars: [3.4]})], 10: [span(0.8, 5.2, -0.2, 4.7, {...dark, cols: 3, bars: [3.4], shop: true})]});
  slab(b, F.f, 34.25, 5.7, 68.4, 0.5, 0.12, 'stone', -0.05); slab(b, F.f, 6.2, 3.35, 12, 0.22, 1.3, 'greyBrick', -0.04);
  // the white attic of two low rows under the long roof
  s.body([[0.1, 0.25], [68.22, 0.25], [68.22, 3.8], [69.5, 3.95], [68.3, 10.5], [56.4, 8.3], [49.1, 8.1], [47.4, 11.3], [3.5, 11.9], [-0.7, 6.1], [0.1, 6.1]], 23.3, 28.2, 'stone', {0: all.flatMap(t => [span(t - 0.1, t + 1.35, 24.1, 0.95, {...dark, cols: 2}), span(t - 0.1, t + 1.35, 25.9, 1.75, {...dark, cols: 2})]), 1: [span(0.9, 2.4, 25.9, 1.75, {...dark, cols: 2})], 3: [span(1.2, 2.7, 25.9, 1.75, {...dark, cols: 2}), span(4.2, 5.7, 25.9, 1.75, {...dark, cols: 2})], 7: yard(44, [25.8]), 10: [span(0.7, 2.1, 25.9, 1.75, {...dark, cols: 2}), span(3.3, 4.7, 25.9, 1.75, {...dark, cols: 2})]});
  const lip = (p: P2, q: P2, more = 0) => { const G = s.fr(p, q).f, w = Math.hypot(q[0] - p[0], q[1] - p[1]); slab(b, G, w / 2, more ? 23.05 : 23.13, w + more, 0.42, 0.42, 'stone', -0.3); slab(b, G, w / 2, 25.3, w - 0.2, 0.3, 0.12, 'stone', -0.32); };
  lip([0, 0], [68.5, 0], 0.4); lip([0, 6.0], [0, 0]); lip([68.5, 0], [68.5, 3.5]); lip([69.8, 3.7], [68.6, 10.8]);
  s.body([[-0.95, -0.95], [69.4, -0.95], [69.4, 2.8], [70.7, 3.0], [69.3, 11.7], [56.4, 9.4], [48.4, 9.3], [48.4, 12.5], [2.8, 13.0], [-1.9, 6.9], [-0.95, 6.5]], 28.15, 29.0, 'sandstone', {}, 'slate'); for (const [p, q] of [[11, 15], [42, 50]] as const) s.body(s.box(p, q, 3, 8), 28.95, 30.4, 'greyBrick');
  for (const t of [4.95, 10.4, 16.2, 21.9, 27.7, 33.3, 38.9, 44.5, 50.0, 55.7, 61.4]) slab(b, F.f, t, 5.95, 0.12, 17.1, 0.1, 'greyBrick', 0.0);

  // the lower brick houses on the Marcusstraat, with square dormers, over garage doors
  const P: P2 = [-7.7, 40.3], Q: P2 = [-1.1, 6.05], G = s.fr(P, Q), m = side(b, s, P, Q), R = [4.35, 7.65, 10.9], big = (t: number, y: number): Light => span(t, t + 1.75, y, 2.5, {...dark, cols: 2, bars: [0.85]}), col = [0.35, 2.4, 6.45, 9.2, 11.6, 13.9, 17.8, 20.8, 23.4, 25.4, 29.0, 31.7];
  s.body([P, Q, [3.3, 12.3], [14.4, 24.9], [10.8, 43.9]], -9, 14.4, 'brick', {0: [...R.flatMap(y => col.map(t => big(t, y))), ...[0.5, 6.2, 11.9, 17.6, 23.3, 29.0].map((t, i) => span(t, t + 4.7, -0.85, 3.6, {...dark, back: i % 2 ? 'greyBrick' : undefined, cols: 5, bars: [2.6]}))], 2: yard(16.5, [1.2, 4.6, 7.8, 11]), 3: yard(19, [1.2, 4.6, 7.8, 11])});
  m.body(m.box(0.08, 23.0, 0.08, 9.5), 14.35, 15.9, 'brick'); for (const t of [0.7, 6.6, 12.0, 18.4]) m.body(m.box(t, t + 3.5, -0.25, 4), 14.95, 18.45, 'brick', {0: [span(0.65, 2.85, 15.6, 2.2, {...dark, cols: 2, bars: [0.8]})]});
  slab(b, G.f, 17.4, 2.95, 34.6, 0.9, 0.14, 'stone', -0.05); for (const y of [15.75]) slab(b, G.f, 11.5, y, 22.9, 0.22, 0.18, 'stone', -0.1);
  s.body([[3.5, 12.25], [47.5, 11.65], [49.25, 8.6], [46, 24.8], [14.5, 24.8]], -9, 2.95, 'greyBrick');
}

export function buildModernGeuzenkade(tools: BuildingTools) {
  const b = up(tools, -0.13, 0), s = lineAt(b, [-4623.911, 998.363])([-4618.5, 1011.6], [-4632.0, 1008.6]), F = s.F, R = each(8, k => 6.95 + 2.63 * k), row = (p: number, q: number, y: number, n = 4): Light => span(p, q, y, 1.35, {...pale, cols: n, bars: [0.4]}), loggia = (t: number, y: number, w = 1.75): Light => span(t, t + w, y - 0.65, 2.0, {...dark, depth: 1.1, cols: 2});
  const rail = (l: Line, t: number, y: number, w = 1.7) => slab(b, l.F.f, t + w / 2, y - 0.6, w - 0.06, 0.85, 0.07, 'concrete', -0.12);
  // the tall block on the canal
  s.body([[0, 0], [13.9, 0], [13.9, 22], [-0.1, 22]], 5.55, 30.9, 'brick', {
    0: [...R.slice(0, 7).flatMap((y, k) => [...(k < 4 ? [row(4.0, 6.9, y), row(8.0, 10.9, y)] : [row(3.9, 7.35, y), row(7.45, 10.85, y)]), loggia(1.5, y), loggia(11.5, y)]), span(4.7, 7.3, 25.2, 3.9, {...pale, cols: 4, bars: [1.2, 2.6]}), span(7.42, 10.0, 25.2, 3.9, {...pale, cols: 4, bars: [1.2, 2.6]}), span(0.2, 3.2, 27.8, 1.25, {...pale, cols: 3}), span(11.5, 13.7, 27.8, 1.25, {...pale, cols: 3})],
    1: R.slice(5, 8).flatMap(y => [row(2, 5, y), row(8, 11, y)]), 2: R.slice(6, 8).flatMap(y => [row(1.5, 4.5, y), row(8, 11, y)]),
    3: [...R.slice(1).flatMap((y, k) => k < 7 && y < 25 ? [[2.0, 3.2], [4.2, 6.9], [7.8, 10.5], [11.4, 12.6]].map(([p, q]) => row(p, q, y, q - p > 2 ? 3 : 1)) : []), ...R.slice(0, 8).flatMap(y => [span(16.6, 17.6, y, 1.35, pale), span(18.2, 20.0, y - 0.2, 1.75, {...pale, cols: 2}), loggia(20.15, y, 1.0)])]});
  const w = side(b, s, [-0.1, 22], [0, 0]); for (const y of R.slice(1, 7)) for (const t of [3.35, 7.05, 10.65]) slab(b, w.F.f, t + 0.35, y - 0.05, 0.62, 1.45, 0.09, 'stone', -0.03);
  for (const t of [0.6, 4.3, 7.9, 11.5]) { w.body(w.box(t, t + 2.65, -0.75, 0.3), 26.4, 31.2, 'stone', {0: [span(0.14, 2.51, 26.6, 4.4, {...pale, cols: 2, bars: [1.5, 3.0]})]}); }
  for (const y of R.slice(0, 7)) { rail(s, 1.5, y); rail(s, 11.5, y); }
  s.body([[0.4, 1.6], [13.6, 1.6], [13.6, 21.8], [1.8, 21.8]], -9, 5.6, 'brick', {0: [span(3.4, 6.8, 1.5, 2.9, {...dark, cols: 3, shop: true}), span(7.9, 11.0, 1.5, 2.9, {...dark, cols: 3, shop: true})], 3: [0.7, 4.3, 7.9, 11.5, 15.1].map(t => span(t, t + 2.75, 1.6, 3.3, {frame: 'greyBrick', back: 'greyBrick', depth: 0.7, cols: 1}))}); for (const t of [0.05, 3.0, 13.2]) s.body(s.box(t, t + 0.6, 0.05, 0.65), -9, 5.6, 'brick'); for (const v of [4.5, 8.2, 11.9, 15.6, 19.3]) s.body(s.box(0.0, 0.6, v, v + 0.8), -9, 5.6, 'brick');
  slab(b, F.f, 7.5, 5.75, 3.2, 0.42, 0.08, 'concrete', -0.02);
  // the block beside it along the street
  s.body([[13.92, 2.8], [24.5, 2.8], [24.5, 16], [16.62, 16], [16.62, 15.6], [13.92, 15.6]], -9, 20.2, 'brick', {0: [...R.slice(0, 4).flatMap(y => [row(0.35, 4.2, y + 0.1, 6), row(5.15, 9.9, y + 0.1, 7)]), row(0.35, 4.2, R[4] + 0.1, 6), row(5.15, 7.0, R[4] + 0.1, 3), row(8.0, 9.8, R[4] + 0.1, 3), span(0.3, 5.0, 2.2, 3.0, {...dark, cols: 4, bars: [2.2], shop: true}), span(5.2, 10.1, 2.2, 3.0, {...dark, cols: 4, bars: [2.2], shop: true})], 1: yard(13, R.slice(0, 5)), 2: R.slice(0, 5).map(y => span(0.5, 4.1, y - 0.7, 1.95, {...dark, depth: 1.2, cols: 3}))});
  { const e = side(b, s, [24.5, 16], [20.1, 16]); for (const y of R.slice(0, 5)) rail(e, 0.5, y, 3.6); }
  // the lower tower at the back and the white hall round it
  s.body([[13.88, 21.95], [13.88, 15.55], [16.6, 15.62], [16.6, 28.2], [6.2, 29.15], [3.7, 29.15], [3.7, 21.95]], -9, 22.7, 'brick', {2: R.slice(1, 6).flatMap(y => [row(1.2, 4.4, y), row(5.6, 7.2, y, 2), loggia(8.6, y, 1.2)]), 3: R.slice(1, 6).flatMap(y => [row(0.6, 3.4, y), loggia(7.2, y)]), 5: R.slice(1, 6).flatMap(y => [row(1.7, 5.8, y, 4)])});
  s.body([[16.63, 16.05], [20.1, 16.05], [20.1, 31.9], [6.1, 31.9], [6.2, 29.2], [16.63, 28.25]], 1.9, 6.5, 'stone', {1: each(8, i => span(2.6 + i * 1.5, 2.95 + i * 1.5, 3.5, 1.7, dark)), 2: each(8, i => span(2.4 + i * 1.15, 2.75 + i * 1.15, 3.5, 1.7, dark))}); s.body([[16.63, 16.1], [20.02, 16.1], [20.02, 31.82], [6.2, 31.82], [6.28, 29.2], [16.63, 28.25]], -9, 1.95, 'sandstone', {1: [span(3.2, 5.8, -0.8, 2.3, {...pale, back: 'stone', cols: 3}), ...each(5, i => span(7.4 + i * 1.5, 7.8 + i * 1.5, 0.4, 0.8, dark))], 2: each(8, i => span(2.4 + i * 1.15, 2.8 + i * 1.15, 0.4, 0.8, dark))});
  s.body(s.box(4.5, 8.5, 8, 15), 30.8, 33.2, 'greyBrick');
}

export function buildModernNassauplein(tools: BuildingTools) {
  const b = up(tools, 0.58, 0), s = lineAt(b, [-3488.067, 2077.942])([-3466.4, 2065.8], [-3494.1, 2093.7]), R = each(7, k => 5.25 + 2.76 * k), win = (p: number, q: number, y: number): Light => span(p, q, y, 1.4, {...pale, cols: q - p > 1.2 ? 2 : 1}), TOP = 25.6;
  // the bent pink wall
  const front: P2[] = [[0, 0], [5, -2.2], [10.9, -3.8], [15.6, -4.3], [15.8, -2.4], [20, -2.8], [23.5, -2.5], [23.7, -4.2], [28.7, -3.8], [34.3, -2.2], [39.3, 0], [39.4, 7.6], [22.5, 7.4], [22.5, 8.8], [16, 8.8], [16, 7.3], [0, 7.6]];
  s.body(front, 4.75, TOP, 'brick', {0: R.flatMap(y => [win(0.4, 1.7, y), win(2.6, 3.9, y)]), 1: R.slice(1).flatMap(y => [win(1.0, 2.5, y), win(3.7, 5.2, y)]), 2: R.map(y => span(0.3, 4.3, y - 0.65, 2.2, {...dark, cols: 4})), 4: R.map(y => span(0.3, 3.9, y - 0.65, 2.2, {...dark, cols: 4})), 5: R.map(y => win(0.9, 2.3, y)), 7: R.flatMap(y => [win(1.0, 2.0, y), win(2.7, 3.8, y)]), 8: R.flatMap(y => [win(0.9, 2.3, y), win(3.6, 5.0, y)]), 9: R.flatMap(y => [win(0.9, 2.1, y), win(3.2, 4.5, y)]),
    10: [...R.slice(2, 7).map(y => span(4.2, 7.3, y - 0.65, 2.15, {frame: 'red', edge: 0.08, depth: 1.0, cols: 3})), ...R.slice(0, 2).map(y => win(2.2, 3.6, y))], 11: yard(16.8, R), 13: yard(6.4, R), 15: yard(16, R), 16: [...R.slice(2, 7).map(y => span(0.4, 3.6, y - 0.65, 2.15, {frame: 'red', edge: 0.08, depth: 1.0, cols: 3})), win(4.6, 6.2, R[6])]});
  // the round white balconies in the fold of the front
  const q = side(b, s, [10.9, -3.8], [20.0, -2.8]); for (const y of [...R]) balcony(b, q.F, 0.3, 8.5, 2.1, y - 0.7, {o0: -1.0, slab: 'stone', slabT: 0.25, railH: 0.95, parapet: 'stone', rLeft: 1.7, rRight: 1.7, steps: 5}); for (const t of [2.4, 6.7]) q.body(q.box(t, t + 0.3, -0.75, -0.45), -9, R[0] - 0.9, 'stone');
  s.body([[14, -3], [18, -2], [18, 3], [14, 3]], TOP - 0.05, 28.9, 'greyBrick');
  // rails over the end balconies
  for (const [p, r, t, w] of [[[39.3, 0], [39.4, 7.6], 4.2, 3.1], [[0, 7.6], [0, 0], 0.4, 3.2]] as const) { const e = side(b, s, [...p] as P2, [...r] as P2); for (const y of R.slice(2, 7)) balcony(b, e.F, t + 0.05, w - 0.1, 1.1, y - 0.6, {o0: -0.4, slab: 'concrete', slabT: 0.2, railH: 0.95, rail: 'greyBrick'}); }
  // the shop floor below: blue glazed brick, green panels and red window bars, set back under the pink wall
  const foot: P2[] = [[0.9, 1.3], [5.4, -0.9], [11, -2.5], [15.8, -2.0], [23.4, -1.6], [28.5, -2.5], [33.8, -1.0], [38.4, 1.0], [38.5, 7.5], [0.9, 7.5]], bay = (w: number, n: number): Light[] => each(n, i => span(0.25 + i * (w - 0.3) / n, 0.05 + (i + 1) * (w - 0.3) / n, 2.0, 2.35, {frame: i % 3 === 1 ? 'green' : 'red', edge: 0.12, cols: 2, bars: [1.3], ...(i % 3 === 1 ? {back: 'green' as const} : {})}));
  s.body(foot, 1.7, 4.8, 'green', {0: bay(5, 2), 1: bay(5.8, 3), 2: [span(0.9, 2.3, 1.95, 2.4, {...dark, cols: 1}), span(2.5, 3.9, 1.95, 2.4, {...dark, cols: 1})], 3: bay(7.6, 3), 4: bay(5.2, 2), 5: bay(5.5, 3), 6: bay(5, 2), 7: bay(6.5, 3), 9: bay(6.2, 3)}); s.body(foot.map(([t, v], i): P2 => [t + (i === 0 || i === 9 ? -0.06 : i === 7 || i === 8 ? 0.06 : 0), v + -0.06]), -9, 1.75, 'blue');
  for (const [t, v] of [[0.35, 0.3], [5.0, -1.8], [28.7, -3.3], [38.7, 0.4]] as P2[]) s.body(s.box(t - 0.2, t + 0.2, v, v + 0.4), -9, 4.8, 'brick');
  // the two lower wings behind it
  const low = [2.1, 4.85, 7.55, 10.2];
  s.body([[31, 7.62], [41.4, 7.62], [41.4, 17.8], [31, 17.8]], -9, 12.4, 'brick', {1: low.flatMap(y => [span(0.9, 1.35, y + 0.6, 0.6, pale), win(6.6, 8.8, y), span(2.8, 5.3, y - 0.7, 2.35, {frame: 'red', edge: 0.08, depth: 1.1, cols: 2})]), 0: low.flatMap(y => [win(8.9, 10, y)]), 3: yard(10, low)});
  s.body([[-2, 7.62], [7.5, 7.62], [7.5, 18.8], [-2, 18.8]], -9, 12.4, 'brick', {3: low.flatMap(y => [span(1.4, 4.5, y - 0.7, 2.35, {frame: 'red', edge: 0.08, depth: 1.1, cols: 3}), win(6.4, 8.2, y)]), 1: yard(11, low)});
  { const e = side(b, s, [41.4, 7.62], [41.4, 17.8]), h = side(b, s, [-2, 18.8], [-2, 7.62]); for (const y of low.slice(1)) { balcony(b, e.F, 2.9, 2.3, 1.1, y - 0.64, {o0: -0.4, slab: 'concrete', slabT: 0.2, railH: 0.95, rail: 'greyBrick', rLeft: 0.8, rRight: 0.8, steps: 4}); balcony(b, h.F, 1.5, 2.9, 1.1, y - 0.64, {o0: -0.4, slab: 'concrete', slabT: 0.2, railH: 0.95, rail: 'greyBrick'}); } slab(b, e.F.f, 1.4, -0.4, 2.6, 2.3, 0.08, 'blue', -0.02); slab(b, e.F.f, 7.75, -0.4, 4.7, 2.3, 0.08, 'blue', -0.02); }
}

export function buildModernHaarlemmerpleinBank(tools: BuildingTools) {
  const b = up(tools, 0.75, 0), s = lineAt(b, [-3226.315, 2018.886])([-3236.0, 2016.4], [-3225.1, 2006.4]), F = s.F, H = 12.35, W = side(b, s, [-3.1, 12], [-3.1, 0.35]);
  // glass and grey below, a brick band, then two rows of windows between concrete edges
  s.body([[-3.1, 0.35], [11.55, 0.02], [11.55, 11.95], [-3.1, 12]], 5.0, H, 'brick', {0: [span(0.35, 2.95, 7.0, 1.85, {...pale, cols: 2}), span(3.2, 6.3, 7.0, 1.85, {...pale, cols: 2}), span(6.6, 9.7, 7.0, 1.85, {...pale, cols: 2}), span(10.75, 14.4, 7.0, 1.85, {...pale, cols: 3}), span(0.35, 2.75, 10.0, 1.7, {...pale, cols: 2}), span(3.2, 5.3, 10.0, 1.7, {...pale, cols: 2}), span(12.75, 14.4, 10.0, 1.7, {...pale, cols: 1})], 3: [span(0.35, 1.7, 6.6, 1.9, pale), span(2.5, 5.4, 6.6, 1.9, {...pale, cols: 2}), span(0.35, 1.7, 10.0, 1.7, pale), span(2.5, 5.4, 10.0, 1.7, {...pale, cols: 2})]});
  s.body([[-2.9, 0.9], [11.55, 0.6], [11.55, 11.8], [-2.9, 11.8]], -9, 5.02, 'greyBrick', {0: [span(0.4, 3.0, 1.3, 3.4, {...dark, cols: 2, shop: true}), span(3.2, 6.2, 1.3, 3.4, {...dark, cols: 2, shop: true}), span(6.4, 9.4, 1.3, 3.4, {...dark, cols: 2, shop: true})], 3: [span(1.9, 5.3, 1.5, 3.1, {...dark, cols: 2, shop: true}), span(5.5, 9.0, 1.5, 3.1, {...dark, cols: 2, shop: true})]});
  s.body(s.box(6.75, 7.45, -0.06, 0.8), -9, 9.0, 'concrete'); s.body(s.box(-3.05, -2.4, 0.4, 1.1), -9, 5.02, 'concrete'); s.body(s.box(7.4, 11.5, 0.12, 0.8), -9, 5.02, 'sandstone'); for (const t of [8.75, 9.75, 10.7]) { slab(b, F.f, t, 1.75, 0.62, 0.95, 0.07, 'stone', -0.14); slab(b, F.f, t, 2.0, 0.36, 0.3, 0.05, 'blue', -0.07); }
  const edge = (l: Line, t0: number, t1: number, y: number, h: number, d: number) => slab(b, l.F.f, (t0 + t1) / 2, y, t1 - t0, h, d, 'concrete', -0.36);
  for (const [y, h, d] of [[5.95, 0.9, 0.44], [8.92, 0.34, 0.6], [11.85, 0.62, 0.6]] as const) { edge(s, -3.0, y > 11 ? 2.4 : 11.5, y, h, d); if (y > 11) edge(s, 10.1, 11.5, y, h, d); edge(W, 0.05, 5.6, y, h, d); }
  // three pointed brick bays, each with one glazed side and white boards along its edges
  for (const [p, c, q] of [[2.5, 3.85, 5.05], [5.1, 6.2, 7.25], [7.85, 8.95, 10.0]] as const) {
    s.body([[p, 0.15], [c, -1.2], [q, 0.15]], 8.95, 12.2, 'brick', {1: [span(0.3, 1.45, 9.5, 2.3, pale)]});
    for (const y of [8.85, 12.15]) s.body([[p - 0.1, 0.2], [c, -1.32], [q + 0.1, 0.2]], y, y + 0.24, 'stone', {}, 'stone');
  }
  // the brick stack at the right and the curved wall at the left end
  s.body(s.box(11.58, 13.7, -0.25, 6), -9, 13.75, 'brick'); s.body([[13.72, 0.3], [14.8, 0.3], [14.9, 11.85], [11.6, 11.9], [11.6, 6.05], [13.72, 6.05]], -9, 12.3, 'brick', {1: yard(11, [6.8, 9.8])});
  W.body(W.box(5.65, 9.2, -0.2, 1.2), 4.95, 13.4, 'brick'); W.body(W.box(9.25, 11.6, -0.2, 0.28), 4.95, H - 0.05, 'brick'); W.body(W.box(9.25, 11.6, -0.2, 2.2), H - 0.07, 14.2, 'brick'); s.body(s.box(11.05, 14.88, 11.92, 17.3), -9, 5.7, 'greyBrick', {1: yard(5.2, [2.2])});
}

export function buildModernSingelMunt(tools: BuildingTools) {
  const b = up(tools, -0.45, 0), L = lineAt(b, [-2688.248, 107.943]), s = L([-2723.2, 98.0], [-2686.6, 96.8]), F = s.F, D = 9;
  const win = (t: number, y: number, h = 1.35, w = 1.75): Light => span(t, t + w, y, h, {...pale, cols: 2}), top = [[12.35, 1], [14.15, 1], [16.7, 0], [19.0, 0], [21.4, 1], [23.9, 1], [26.1, 0], [28.35, 0], [30.7, 1], [33.0, 1]] as const;
  // the Singel side: brick with three rows of windows, a strip of concrete fins over the shops
  s.body([[11.9, 0], [36.7, 0], [41.1, 2.7], [38.3, 6.8], [36, D], [11.9, D]], -9, 14.0, 'brick', {0: [...top.flatMap(([t, a]) => [win(t - 11.9, 11.95), a ? win(t - 11.9, 8.75) : span(t - 11.9, t - 10.15, 8.05, 2.05, {...pale, cols: 2, bars: [0.72]})]), span(0.5, 4.6, 0.2, 2.5, {...dark, cols: 3, shop: true}), span(5.0, 9.0, 0.2, 2.5, {...dark, cols: 3, shop: true}), span(9.6, 13.6, 0.2, 2.5, {...dark, cols: 3, shop: true}), span(14.1, 18.2, 0.2, 2.5, {...dark, cols: 3, shop: true}), span(18.7, 20.6, 0.2, 5.7, {...dark, cols: 1, bars: [2.6], shop: true}), span(21.0, 23.0, 0.2, 5.7, {...dark, cols: 1, bars: [2.6], shop: true})],
    1: [win(0.35, 11.0), win(2.75, 11.0), win(0.35, 8.1), span(2.75, 4.5, 7.45, 2.05, {...pale, cols: 2, bars: [0.72]}), span(0.35, 2.2, 0.1, 6.0, {...dark, bars: [2.7, 3.6], shop: true}), span(2.75, 4.7, 0.1, 6.0, {...dark, bars: [2.7, 3.6], shop: true})], 2: [win(1.4, 8.5), win(1.4, 11.5)]});
  for (const [t0, t1, n] of [[12.0, 16.2, 4], [16.7, 21.0, 4], [21.5, 25.6, 4], [26.1, 30.3, 4]] as const) { s.body(s.box(t0, t1, -0.3, 0.3), 3.4, 7.45, 'concrete', {0: each(n, i => span(0.2 + i * (t1 - t0 - 0.2) / n, (i + 1) * (t1 - t0 - 0.2) / n, 5.35, 1.4, {...dark}))}); for (let i = 0; i <= n; i++) slab(b, F.f, t0 + 0.13 + i * (t1 - t0 - 0.26) / n, 4.4, 0.16, 3.0, 0.22, 'concrete', 0.26); }
  // the concrete attic between brick piers, with tall hoods over the French windows
  for (const [t0, t1] of [[12.1, 16.3], [21.3, 25.6], [30.5, 34.9]] as const) s.body(s.box(t0, t1, -0.08, 3), 13.5, 14.95, 'concrete'); for (const t of [16.55, 18.95, 26.0, 28.3]) { s.body(s.box(t, t + 2.2, -0.85, 2.4), 13.45, 16.4, 'concrete'); extrude(b, s.P, [[-0.85, 13.46], [0.1, 13.46], [0.1, 12.5]], 'u', t + 0.02, t + 2.18, 'concrete'); }
  for (const t of [11.92, 16.2, 20.95, 25.71, 30.21, 34.98]) s.body(s.box(t, t + 0.33, -0.16, 0.5), -9, 15.25, 'brick');
  { const e = side(b, s, [36.7, 0], [41.1, 2.7]); e.body(e.box(0.4, 2.5, -0.08, 2), 13.5, 14.2, 'concrete'); e.body(e.box(2.65, 4.75, -0.5, 2), 13.5, 15.4, 'concrete'); for (const t of [0.0, 2.35, 4.86]) e.body(e.box(t, t + 0.27, -0.14, 0.4), -9, 14.5, 'brick'); }
  // the plain brick end with its concrete stair bays
  s.body([[0.05, 0.05], [11.88, 0.05], [11.88, 9.0]], -9, 13.4, 'brick', {0: [span(5.4, 9.0, 0.2, 2.5, {...dark, cols: 3, shop: true})]}); for (const y of [4.4, 7.0, 9.7]) { s.body([[6.0, 0.2], [6.5, -0.8], [8.3, -0.8], [8.8, 0.2]], y, y + 1.5, 'concrete', {}, 'concrete'); } s.body(s.box(9.4, 11.86, -0.04, 1.5), 3.2, 14.2, 'brick');
  // the body of the block behind both fronts
  s.body([[11.95, D + 0.02], [36, D + 0.02], [38.3, 6.85], [49.55, 15.28], [34.15, 25.98]], -9, 16.3, 'brick', {2: yard(10.5, [9, 12])});

  // the Kalverstraat side: piers, tall shop windows, a strip window, and a gallery of concrete fins
  const k = side(b, s, [50, 15.9], [34.6, 26.6]), KF = k.F, kl = KF.len, bays = [[1.05, 4.35], [5.05, 8.75], [10.45, 13.75], [14.4, 17.95]] as const;
  k.body(k.box(0, kl, 0.35, 2.5), -9, 13.3, 'sandstone', {0: [...bays.map(([p, q]) => span(p + 0.3, q - 0.35, 0.05, 6.05, {...dark, cols: 2, bars: [3.6], shop: true})), ...bays.map(([p, q]) => span(p + 0.05, q - 0.05, 8.65, 1.1, {...dark, cols: 2})), ...bays.flatMap(([p, q]) => each(4, i => span(p + 0.14 + i * (q - p) / 4, p - 0.12 + (i + 1) * (q - p) / 4, 11.25, 1.75, dark)))]});
  for (const [p, q] of bays) { k.body(k.box(p, q, -0.12, 0.5), 9.95, 11.1, 'sandstone'); k.body(k.box(p, q, -0.22, 0.5), 13.25, 14.1, 'concrete', {}, 'concrete'); for (let i = 1; i < 4; i++) slab(b, KF.f, p + i * (q - p) / 4, 11.05, 0.14, 4.1, 0.3, 'concrete', -0.42); }
  for (const t of [0.05, 4.4, 8.8, 9.75, 13.8, 18.0]) k.body(k.box(t, t + 0.6, -0.3, 0.6), -9, 15.6, 'sandstone');
}
