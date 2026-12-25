/**
 * Three large blocks of homes in the east. The Panamalaan tower of 2024 climbs in three steps beside the railway (18, 30 and 58 m) in one grid of
 * pale bands and posts over grey-brown brick; the Roomtuintjes flats of 1974 have deep cream eaves under dark hipped roofs; the block of 1983 on
 * the Eerste Oosterparkstraat and the Wibautstraat hangs half-round balconies on posts over a row of shops.
 *
 * Metres read off grids over the panoramas of June 2025 (Panamalaan), 2018 to 2021 (Roomtuintjes) and 2017 to 2021 (Oosterparkstraat), CC BY 4.0,
 * scaled on the AHN roofs and the BAG outlines. Guessed: the railway side and the court of the tower, and the yard sides of the other two.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type P2} from './modern-front-kit';
import {extrude, pitched, span, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {streetLine, yard} from './antoniesbreestraat-builder';

const dark = {frame: 'greyBrick', edge: 0.08} as const, pale = {frame: 'concrete', edge: 0.08} as const;
const white = {frame: 'stone', edge: 0.1} as const;
const lineAt = (b: BuildingTools, O: P2) => { const w = (p: number, q: number): P2 => [p - O[0], q - O[1]]; return (a: P2, c: P2) => streetLine(b, w(...a), w(...c)); };
const each = <T>(n: number, f: (i: number) => T): T[] => Array.from({length: n}, (_, i) => f(i));

/** Window feet of the tower: four floors over the high ground floor, then the floors above the terrace line. */
const LOW = each(4, k => 6.45 + 2.87 * k), HIGH = (n: number) => each(n, k => 18.65 + 2.87 * k);

export function buildModernPanamalaan(tools: BuildingTools) {
  const b = up(tools, -0.9, 0), L = lineAt(b, [84.086, 159.874]), s = L([72.02, 170.02], [77.87, 132.24]);
  const A: P2 = [38.2, 0], B: P2 = [26.3, 29.8], C: P2 = [-9.8, 34.1], D: P2 = [-40.7, 34.2], E: P2 = [-43, 26.2], BASE = 18.2, MID = 30.2, TOP = 58.2;
  const win = (t0: number, t1: number, y: number, h = 1.65): Light => span(t0, t1, y, h, {...pale, cols: t1 - t0 > 2.4 ? 3 : t1 - t0 > 1.4 ? 2 : 1});
  /** Pale posts at `posts` and a pale band at every floor of the wall p..q; the wide bands start above the terrace line. */
  const grid = (p: P2, q: P2, posts: number[], y0: number, y1: number) => {
    const G = s.fr(p, q), w = G.len;
    for (const t of posts) slab(b, G.f, t, y0, 0.42, y1 - y0 - 0.1, 0.14, 'stone', -0.05);
    for (const y of LOW) if (y > y0 && y < y1) { slab(b, G.f, w / 2, y - 0.42, w, 0.24, 0.2, 'stone', -0.05); if (y - 0.95 > y0) slab(b, G.f, w / 2, y - 0.92, w, 0.18, 0.2, 'stone', -0.05); }
    for (const y of [...HIGH(14), 58.0]) if (y > y0 && y - 0.4 < y1) slab(b, G.f, w / 2, y - 0.8, w, 0.62, 0.2, 'stone', -0.05);
  };
  const rail = (p: P2, q: P2, y: number) => { const G = s.fr(p, q), n = Math.max(2, Math.round(G.len / 2.6)); slab(b, G.f, G.len / 2, y + 2.05, G.len - 0.2, 0.09, 0.08, 'concrete', -0.3); for (let i = 0; i <= n; i++) slab(b, G.f, 0.15 + i * (G.len - 0.3) / n, y - 0.05, 0.09, 2.12, 0.08, 'concrete', -0.3); };

  // the low block on the square: two pale floors with tall bronze portals under three floors of homes
  const inner: P2[] = [[17.2, 0], A, B, [14.7, 21.6], [24.6, 13.2], [28.4, 4.5], [17.2, 8.9]], w1 = [[0.9, 6.9], [8.3, 9.9], [10.6, 12.1], [13.0, 14.7], [16.2, 20.0], [21.4, 25.3], [26.7, 31.3]] as const;
  const lift = (r: P2[], d: number): P2[] => r.map(([t, v], i) => i === 2 ? [t - d * 0.6, v - d] : i === 1 ? [t - d, v + 0.02] : i === 0 ? [t, v + 0.02] : [t, v]);
  s.body(lift(inner, 0.02), 8.2, BASE, 'brick', {1: LOW.slice(1).flatMap(y => w1.map(([p, q]) => win(p, q, y + 0.2))), 0: LOW.slice(1).flatMap(y => [[1.0, 4.6], [6.2, 9.8], [11.4, 15.0]].map(([p, q]) => win(p, q, y))), 4: LOW.slice(0).filter(y => y > 9).flatMap(y => [win(0.8, 4.2, y), win(5.6, 9.0, y)])});
  s.body(inner, -9, 8.2, 'sandstone', {1: [span(2.1, 6.3, 1.0, 4.4, {...dark, cols: 3, bars: [2.3], shop: true}), span(2.1, 6.3, 6.6, 1.5, {...dark, cols: 3}), span(8.3, 9.5, 1.0, 4.3, {...dark, bars: [2.3]}), span(8.3, 9.5, 6.6, 1.5, dark), span(11.0, 12.1, 0.2, 4.7, {...dark, bars: [2.8]}), span(13.4, 14.6, 0.2, 4.7, {...dark, bars: [2.8]}), span(11.0, 12.1, 6.3, 1.6, dark), span(13.4, 14.6, 6.3, 1.6, dark),
    ...[[16.0, 19.8], [21.2, 24.9], [26.4, 30.3]].map(([p, q]) => span(p, q, 0.1, 7.6, {frame: 'bronze', edge: 0.12, depth: 1.1, cols: 4, bars: [2.9, 5.2]}))], 0: [[1.5, 5.0], [6.6, 10.1], [12.0, 15.5]].map(([p, q]) => span(p, q, 1.4, 3.2, {...dark, cols: 3})), 4: []});
  grid(A, B, [7.55, 15.35, 20.7, 25.95, 31.95], 8.3, BASE); { const G = s.fr(A, B); slab(b, G.f, G.len / 2, BASE - 0.62, G.len, 0.72, 0.2, 'stone', -0.05); } rail([37.6, 0.6], [26.2, 28.9], BASE);

  // the middle wing on the Panamalaan, thirty metres high
  const w2 = [[2.4, 4.6], [6.2, 9.8], [11.4, 15.0], [16.6, 20.2], [21.9, 25.4], [27.0, 30.5], [32.4, 35.6]] as const, rows2 = [...LOW, ...HIGH(4)], tall = (t: readonly (readonly [number, number])[]): Light[] => t.map(([p, q]) => win(p, q, 2.75, 2.4));
  s.body([[14.2, 21.1], [26.32, 29.77], [-9.75, 34.08], [-9.75, 24.5]], -9, MID, 'brick', {1: [...tall(w2), ...rows2.flatMap(y => w2.map(([p, q]) => win(p, q, y)))], 0: HIGH(4).flatMap(y => [win(0.8, 4.4, y), win(5.6, 9.2, y), win(10.4, 13.9, y)]), 3: rows2.flatMap(y => [win(1.5, 5.1, y), win(7.5, 11.1, y), win(13.5, 17.1, y), win(19.2, 22.8, y)])});
  grid(B, C, [0.25, 5.4, 10.6, 15.8, 21.05, 26.2, 31.45], 1.9, MID); { const G = s.fr(B, C); slab(b, G.f, G.len / 2, 2.05, G.len, 0.24, 0.2, 'stone', -0.05); } grid([14.2, 21.1], B, [0.3, 5.0, 9.8], BASE, MID); rail([25.6, 29.2], [-9.5, 33.4], MID);

  // the tower at the west end
  const w3 = [[2.1, 5.6], [7.1, 10.5], [12.4, 15.8], [17.4, 20.8], [22.7, 25.9], [27.5, 28.6], [29.2, 30.3]] as const, w4 = [[0.75, 1.95], [2.75, 3.95], [4.6, 5.8], [6.55, 7.75]] as const, rows3 = [...LOW, ...HIGH(14)], K: P2 = [-29.4, 17.9], M: P2 = [-9.8, 23.4];
  s.body([C, D, E, K, M], -9, TOP, 'brick', {0: [...tall(w3), ...rows3.flatMap(y => w3.map(([p, q]) => win(p, q, y)))], 1: [...tall(w4), ...rows3.flatMap(y => w4.map(([p, q]) => win(p, q, y)))], 2: rows3.flatMap(y => [win(1.0, 4.6, y), win(6.2, 9.8, y), win(11.2, 14.8, y)]), 3: HIGH(14).slice(4).flatMap(y => [win(1.2, 4.8, y), win(7.4, 11.0, y), win(14.0, 17.6, y)]), 4: HIGH(14).slice(4).flatMap(y => [win(1.0, 4.6, y), win(6.0, 9.6, y)])});
  grid(C, D, [1.2, 6.35, 11.5, 16.6, 21.8, 26.7], 1.9, TOP); grid(D, E, [], 1.9, TOP); grid(E, K, [0.4, 5.4, 10.5, 15.5], 5, TOP); grid(K, M, [], MID, TOP); grid(M, C, [], MID, TOP);
  for (const [p, q] of [[C, D], [D, E]] as const) { const G = s.fr(p, q); slab(b, G.f, G.len / 2, 2.05, G.len, 0.24, 0.2, 'stone', -0.05); } s.body([[-20, 25], [-20, 31], [-31, 31], [-33, 24], [-28, 22]], TOP - 0.1, TOP + 2.2, 'greyBrick');

  // the wing along the railway, stepping down to the corner, and the green court between them
  s.body([K, [-4.6, 2.8], [2.0, 10.0], [-15.6, 21.8], [-19, 20.7]], -9, MID - 0.05, 'brick', {0: [...LOW, ...HIGH(4)].flatMap(y => [win(1.6, 5.2, y), win(8, 11.6, y), win(14.4, 18, y), win(21, 24.6, y)]), 1: HIGH(4).flatMap(y => [win(1.0, 4.2, y), win(5.4, 8.6, y)]), 2: LOW.concat(HIGH(4)).flatMap(y => [win(1.4, 5, y), win(8, 11.6, y), win(15, 18.6, y)])});
  grid(K, [-4.6, 2.8], [0.4, 6.6, 13.0, 19.5, 26.0], 5, MID); grid([-4.6, 2.8], [2.0, 10.0], [0.3, 4.8, 9.4], BASE, MID);
  s.body([[-4.55, 2.77], [0, 0.03], [17.25, 0.03], [17.25, 8.85], [1.95, 9.95]], -9, BASE - 0.05, 'brick', {1: LOW.flatMap(y => [win(1.0, 4.6, y), win(6.2, 9.8, y), win(11.6, 15.2, y)]), 3: LOW.flatMap(y => [win(1.4, 5, y), win(8, 11.6, y)])}); grid([0, 0.03], [17.25, 0.03], [0.3, 5.4, 10.7, 16.0], 5, BASE); rail([0.4, 0.5], [16.8, 0.5], BASE);
  s.body([[2.1, 10.0], [17.2, 8.95], [24.5, 13.3], [14.1, 21.0], [-9.7, 23.3], [-15.4, 21.9]], -9, 2.8, 'greyBrick');
}

export function buildModernRoomtuintjes(tools: BuildingTools) {
  const b = up(tools, -0.06, 0), L = lineAt(b, [-144.079, -81.503]), s = L([-117.07, -106.75], [-104.09, -107.73]), rows = [4.15, 6.65, 9.15, 11.65], low = [1.6, 4.3, 7.1, 9.8];
  const win = (p: number, q: number, y: number, h = 1.65): Light => span(p, q, y, h, {...white, cols: q - p > 1.9 ? 3 : q - p > 1.3 ? 2 : 1}), french = (t: number, y: number): Light => span(t, t + 1.1, y - 0.75, 2.4, {...white, cols: 2, bars: [0.95]});
  /** Deep cream eaves: a closed board that stands out over the wall. */
  const eaves = (t0: number, t1: number, v0: number, v1: number, y: number) => s.body(s.box(t0, t1, v0, v1), y, y + 0.48, 'stone', {}, 'slate');

  // the low wing at the south, four floors over a passage
  s.body([[0, 0], [13, 0], [13, 15.5], [6.38, 15.5], [6.38, 18.05], [0, 18.05]], -9, 11.8, 'brick', {0: [], 1: [...low.flatMap((y, r) => [[0.4, 1.5], [2.0, 2.8], [5.7, 7.0], [7.8, 8.9], [11.7, 14.0]].filter(([p]) => r > 0 || p < 6).map(([p, q]) => win(p, q, y, 1.55))), ...low.slice(1).flatMap(y => [french(3.7, y), french(9.8, y)]), span(8.0, 12.2, 0.2, 2.6, {...dark, back: 'greyBrick', depth: 1.2, cols: 3})], 5: low.slice(1).flatMap(y => [win(2, 4.2, y, 1.55), win(6.4, 8.6, y, 1.55), win(10.8, 13, y, 1.55), win(14.6, 16.4, y, 1.55)])});
  { const G = s.fr([13, 0], [13, 15.5]); for (const y of low.slice(1)) for (const t of [3.7, 9.8]) for (let i = 0; i < 6; i++) slab(b, G.f, t + 0.06 + i * 0.2, y - 0.72, 0.04, 0.95, 0.05, 'stone', 0.03); for (const y of low.slice(1)) for (const t of [3.7, 9.8]) slab(b, G.f, t + 0.55, y + 0.2, 1.16, 0.06, 0.06, 'stone', 0.03); }
  eaves(-0.75, 13.8, -0.6, 16.3, 11.75); pitched(b, s.P, [-0.7, 13.75, -0.55, 16.25], 12.2, {kind: 'pitched', ridge: 16.0, c: 'slate', across: true, over: 0.02, hipL: 5, hipR: 5}, 'brick');

  // the long bar: broad windows and recessed balconies with pale fronts in turn, over a dark ground floor
  const zones = [13.0, 28.6, 44.3, 60.2], pairs = [[1, 3.4], [5.4, 7.8], [9, 11.4], [21.5, 23.8], [24.8, 27.2], [37.1, 39.4], [40.3, 42.7], [53, 55.3], [56, 58.4]] as const;
  s.body([[-69.1, 18.1], [6.4, 18.1], [6.4, 31.1], [2.8, 31.1], [2.9, 26.6], [-61.5, 26.7], [-61.5, 31.9], [-69.1, 31.9]], 3.3, 13.7, 'brick', {
    0: [...rows.flatMap(y => pairs.map(([p, q]) => win(p, q, y))), ...rows.flatMap(y => zones.flatMap(t => [span(t + 0.1, t + 3.55, y - 0.6, 2.35, {...white, depth: 1.2, cols: 3}), span(t + 3.8, t + 7.25, y - 0.6, 2.35, {...white, depth: 1.2, cols: 3})]))],
    1: rows.flatMap(y => [win(2.7, 4.1, y), win(4.9, 6.2, y), span(7.7, 9.9, y - 0.6, 2.35, {...white, depth: 1.1, cols: 2}), win(10.8, 12.2, y)]), 4: rows.flatMap(y => yard(64, [y])), 6: rows.flatMap(y => [win(1.0, 3.2, y), french(4.1, y), win(5.8, 7.0, y)]), 7: rows.flatMap(y => [win(3, 4.8, y), win(8, 9.8, y)])});
  for (const y of rows) { for (const t of zones) slab(b, s.fr([-69.1, 18.1], [6.4, 18.1]).f, t + 3.67, y - 0.85, 7.4, 1.05, 0.14, 'sandstone', -0.05); slab(b, s.fr([6.4, 18.1], [6.4, 31.1]).f, 8.8, y - 0.85, 2.5, 1.05, 0.14, 'sandstone', -0.05); }
  s.body([[-68.9, 18.6], [5.9, 18.6], [5.9, 30.6], [3.1, 30.6], [3.1, 26.2], [-61.8, 26.2], [-61.8, 31.4], [-68.9, 31.4]], -9, 3.35, 'greyBrick', {0: each(9, i => span(3 + i * 8, 6.4 + i * 8, 0.25, 2.5, {...pale, cols: 4}))}); { slab(b, s.fr([-69.1, 18.1], [6.4, 18.1]).f, 37.8, 3.2, 75.4, 0.3, 0.12, 'stone', -0.07); slab(b, s.fr([6.4, 18.1], [6.4, 31.1]).f, 6.5, 3.2, 13, 0.3, 0.12, 'stone', -0.07); }
  { const N = s.fr([-61.5, 31.9], [-69.1, 31.9]); balcony(b, s.fr([-61.5, 31.9], [-69.1, 31.9]), 0.1, 7.4, 1.3, 8.4, {slab: 'stone', slabT: 0.3, railH: 1.0, rail: 'sandstone', parapet: 'sandstone'}); slab(b, N.f, 3.8, 3.2, 7.6, 0.3, 0.12, 'stone', -0.07); }
  eaves(-69.9, 7.2, 17.25, 27.5, 13.6); eaves(-69.88, -60.7, 27.3, 32.7, 13.58); eaves(2.1, 7.18, 27.3, 31.9, 13.58);
  extrude(b, s.P, [[17.3, 14.06], [27.45, 14.06], [24.5, 18.7]], 'u', -69.85, 7.15, 'slate'); extrude(b, s.P, [[-69.8, 14.04], [-60.75, 14.04], [-65.3, 17.4]], 'v', 25.5, 32.6, 'slate'); extrude(b, s.P, [[2.15, 14.04], [7.1, 14.04], [4.7, 16.4]], 'v', 25.5, 31.8, 'slate');
  for (const t of [-55, -40, -25, -9]) s.body(s.box(t, t + 1.2, 23.6, 24.8), 18.0, 19.7, 'greyBrick');

  // the end that turns away at the west
  const q = streetLine(b, s.at(-82.8, 27.5), s.at(-80.9, 23.1));
  s.body([[-70.4, 17.95], [-69.15, 18.15], [-69.15, 31.7], [-75.1, 29.4], [-75.7, 30.6], [-82.8, 27.5], [-80.9, 23.1], [-73.8, 26.2]], -9, 13.65, 'brick', {4: rows.flatMap(y => [win(0.8, 3.0, y), win(4.6, 6.8, y)]), 5: rows.flatMap(y => [win(1.6, 3.2, y)]), 6: rows.flatMap(y => [win(1.0, 3.2, y), win(4.6, 6.8, y)]), 7: rows.flatMap(y => [win(1.2, 3.4, y), win(5.2, 7.4, y)])});
  q.body(q.box(-0.6, 5.4, -0.6, 8.6), 13.58, 14.06, 'stone', {}, 'slate'); pitched(b, q.P, [-0.55, 5.35, -0.55, 8.6], 14.04, {kind: 'pitched', ridge: 17.2, c: 'slate', across: true, over: 0.02, hipL: 2.5}, 'brick');
}

export function buildModernWibautstraatNoord(tools: BuildingTools) {
  const b = up(tools, 0.15, 0), L = lineAt(b, [-1405.578, -1060.443]), s = L([-1415.54, -1081.21], [-1330.75, -1047.14]), F = s.F, R = [4.95, 7.75, 10.6, 13.35], LOW = 12.75, TOP = 15.45;
  const win = (p: number, q: number, y: number): Light => span(p, q, y, 1.62, {...white, cols: q - p > 1.7 ? 3 : q - p > 0.9 ? 2 : 1, sill: 'stone'}), door = (c: number, y: number): Light => span(c - 1.0, c + 1.0, y - 0.62, 2.24, {...white, cols: 3});
  /** Half-round balconies one over the other on a pale post, the top one behind a solid screen. */
  const drum = (G: ReturnType<typeof s.fr>, q: ReturnType<typeof streetLine>, c: number, n: number) => { for (let r = 0; r < n; r++) balcony(b, G, c - 1.3, 2.6, 1.45, R[r] - 0.68, {slab: 'greyBrick', slabT: 0.45, railH: 1.0, rail: 'concrete', rLeft: 1.25, rRight: 1.25, steps: 5, ...(r === n - 1 ? {parapet: 'concrete' as const} : {})}); q.body(q.box(c - 0.16, c + 0.16, -1.1, -0.78), -9, R[n - 1] - 0.8, 'concrete'); };
  const shops = (from: number, to: number, w: number): Light[] => { const n = Math.floor((to - from) / w), p = (to - from) / n; return each(n, i => span(from + i * p + 0.22, from + (i + 1) * p - 0.22, 0.4, 2.45, {...dark, cols: 3, bars: [1.8], shop: true})); };
  // the long front on the Eerste Oosterparkstraat
  const wins = [[13.4, 14.4], [14.8, 15.5], [20.6, 22.9], [23.8, 26.0], [28.9, 29.6], [31.2, 31.9], [34.7, 36.9], [37.6, 38.6], [40.2, 42.3], [45.4, 46.1], [47.7, 48.4], [51.5, 53.2], [54.1, 55.3], [57.4, 59.4], [62.4, 63.1], [64.6, 65.4], [65.9, 67.5], [68.8, 70.5], [77.8, 78.8], [80, 82.2], [83.4, 85.3], [88.7, 89.4]] as const, drums = [19.0, 27.2, 33.2, 43.8, 50.0, 60.9, 72.1, 76.2, 87.2], T = 10.35;
  s.body(s.box(T, 91.4, 0.02, 13), 3.6, LOW, 'brick', {0: R.slice(0, 3).flatMap(y => [...wins.map(([p, q]) => win(p - T, q - T, y)), ...drums.map(c => door(c - T, y))]), 1: [], 2: yard(81, [4.6, 7.4, 10.2])});
  s.body(s.box(T, 91.35, 0.5, 15.65), -9, 3.62, 'greyBrick', {0: shops(0.4, 80.6, 3.9)}); s.body(s.box(72.6, 84.2, 15.6, 17.6), -9, 3.6, 'brick'); s.body(s.box(10.4, 32.8, 15.6, 17.6), -9, 3.6, 'brick');
  for (const c of drums) drum(F, s, c, 3);
  // the tall corner, one floor higher on the Wibautstraat and lower again beside it
  s.body([[0, 0], [T + 0.02, 0], [T + 0.02, 8.6], [-2.1, 8.6], [-2.1, 1.02], [0, 1.02]], 3.6, 13.95, 'brick', {0: R.slice(0, 3).flatMap(y => [win(0.35, 2.1, y), win(2.8, 5.1, y), door(6.55, y), win(8.1, 8.75, y)]), 1: []}); drum(F, s, 6.55, 3);
  s.body([[-16.3, 0], [-3, 0], [-3, 1.0], [-2.08, 1.0], [-2.08, 33], [-15.1, 33], [-15.1, 20.3], [-15.7, 20.3], [-15.7, 14.3], [-16.3, 14.3]], 3.6, TOP, 'brick', {0: R.flatMap(y => [win(2.7, 3.4, y), door(4.75, y), win(6.1, 7.4, y), win(8.5, 9.7, y), win(10.3, 11.5, y)]), 3: yard(31, [13.3]), 4: yard(13, R), 5: R.flatMap(y => [win(1.2, 2.8, y), door(4.2, y), door(9.4, y), win(10.7, 12.2, y)]), 7: R.flatMap(y => [win(0.8, 2.3, y), door(3.8, y)]), 9: R.flatMap(y => [win(1.0, 2.3, y), win(2.9, 4.1, y), win(5.5, 6.3, y), door(8.0, y), win(9.5, 10.7, y), win(11.8, 13.2, y)])});
  { const q0 = streetLine(b, s.at(-16.3, 0), s.at(-3, 0)), q5 = streetLine(b, s.at(-15.1, 33), s.at(-15.1, 20.3)), q7 = streetLine(b, s.at(-15.7, 20.3), s.at(-15.7, 14.3)), q9 = streetLine(b, s.at(-16.3, 14.3), s.at(-16.3, 0)); drum(q0.F, q0, 4.75, 4); drum(q5.F, q5, 4.2, 4); drum(q5.F, q5, 9.4, 4); drum(q7.F, q7, 3.8, 4); drum(q9.F, q9, 8.0, 4); }
  s.body([[-15.8, 0.5], [T, 0.5], [T, 16.05], [-1.5, 16.05], [-1.5, 32.5], [-14.7, 32.5], [-14.7, 14.4], [-15.8, 14.4]], -9, 3.62, 'greyBrick', {0: shops(0.4, 25.8, 3.6), 5: shops(0.4, 17.8, 3.4)}); s.body([[-15.75, 14.3], [-20, 14.3], [-20.5, 1.2], [-15.75, 1.2]].reverse() as P2[], -9, 3.75, 'greyBrick', {1: shops(0.3, 12.8, 3.1), 0: [span(0.6, 4.0, 0.4, 2.45, {...dark, cols: 3})], 2: [span(0.6, 4.0, 0.4, 2.45, {...dark, cols: 3})]});
  // white shop signs, a pale line over the shops, and the slanting flues on the roof
  for (const [t, w, c] of [[8.4, 1.6, 'red'], [16.4, 1.5, 'stone'], [24.6, 2.4, 'stone'], [36.6, 4.2, 'stone'], [41.0, 2.4, 'stone'], [52.6, 2.0, 'stone'], [59.0, 1.6, 'red']] as const) slab(b, F.f, t, 3.4, w, 0.5, 0.12, c, 0.0);
  slab(b, s.fr([-16.3, 0], [-3, 0]).f, 6.65, 3.62, 13.2, 0.2, 0.5, 'stone', -0.05);
  for (const t of [4.6, 21.0, 25.8, 34.6, 51.4, 55.6, 57.7, 66.2, 69.8, 77.6]) extrude(b, s.P, [[4.0, LOW - 0.1], [4.42, LOW - 0.1], [4.0, LOW + 1.9], [3.58, LOW + 1.9]], 'u', t - 0.2, t + 0.2, 'bronze');
}
