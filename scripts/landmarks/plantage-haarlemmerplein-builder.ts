/**
 * Five modern buildings along the ride through the east and west of the centre: the Amsterdam Business School (1967, rebuilt in brick and glass) and
 * the office with the raised brick box (1962) on the Plantage Muidergracht, the brick block with its scattered white window frames on the
 * Haarlemmerplein (2012), the rebuilt brick house at Nieuwe Herengracht 20 (1988) and the two-coloured office at Prins Hendrikkade 182 (2002).
 *
 * Metres read off grids over the panoramas of 11 to 19 March 2021, CC BY 4.0, scaled on AHN roof heights and the BAG outlines. Guessed: yard sides.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type P2} from './modern-front-kit';
import {extrude, pitched, span, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {streetLine, yard} from './antoniesbreestraat-builder';

const dark = {frame: 'greyBrick', edge: 0.08} as const, pale = {frame: 'stone', edge: 0.1} as const;
type FR = ReturnType<ReturnType<typeof streetLine>['fr']>;

export function buildPleinUva(tools: BuildingTools) {
  const b = up(tools, -0.89, 0), O: P2 = [-1380.543, -139.699], w0 = (p: number, q: number): P2 => [p - O[0], q - O[1]], s = streetLine(b, w0(-1345.3, -148.6), w0(-1418.8, -106.8)), F = s.F, L = s.L, T = 42.0, H = 48.2;
  const steel = {frame: 'concrete', edge: 0.09, depth: 0.3} as const, pairs = Array.from({length: 8}, (_, i) => 3.6 + i * 5.12), rows: [number, number][] = [[0.55, 2.45], [4.0, 2.45], [7.45, 2.5]];
  const wins = (from = 0): Light[] => pairs.flatMap((t, i) => rows.flatMap(([y, h], r) => [t, t + 2.2].filter((_, k) => r > 0 || i > 0 || k > from).map(q => span(q - 0.85, q + 0.85, y, h, {...steel, bars: [0.8]}))));
  // brick offices under a tall glass roof
  s.body(s.box(0, T, 0, 20.1), -9, 11.1, 'brick', {0: wins(), 2: wins().map(l => ({...l, t: T - l.t})), 3: [2.5, 5.5, 13, 16].flatMap(t => rows.map(([y, h]) => span(t, t + 1.7, y, h, {...steel, bars: [0.8]})))});
  extrude(b, s.P, [[0.25, 11.08], [2.1, 18.6], [18.0, 18.6], [19.85, 11.08]], 'u', 0.25, T + 0.2, 'pink'); slab(b, F.f, T / 2, 11.0, T - 0.02, 0.16, 0.08, 'concrete', -0.3);
  for (let t = 0.9; t < T; t += 1.71) extrude(b, s.P, [[0.17, 11.14], [2.02, 18.66], [2.3, 18.66], [0.5, 11.14]], 'u', t - 0.05, t + 0.05, 'concrete');
  // open brickwork between the pairs of windows
  for (const t of [1.2, ...pairs.slice(0, 7).map(p => p + 3.66)]) for (const [y, h] of rows) for (let j = 0; j < 6; j++) slab(b, F.f, t, y + 0.12 + j * (h / 6), 1.05, 0.12, 0.05, 'sandstone', -0.01);
  // the brick tower with the entrance, and the glass hall that hangs from it
  s.body([[T, -0.02], [52.9, -0.02], [52.9, 8.2], [T, 8.2]], -9, 18.8, 'brick', {0: [span(1.6, 3.4, -0.75, 3.9, {...dark, cols: 2, bars: [2.6]}), span(3.6, 5.4, -0.75, 3.9, {...dark, cols: 2, bars: [2.6]})]});
  for (let y = 5.2; y < 17.6; y += 0.62) if (y < 3.6 || y > 4.2) slab(b, F.f, T + 3.1, y, 4.6, 0.12, 0.08, 'sandstone', -0.01); s.body(s.box(T - 1, T + 4.2, 8, 12.6), 11, 21.2, 'greyBrick', {}, 'slate');
  s.body(s.box(T + 0.01, H + 3, 8.1, 20.08), -9, 18.5, 'brick', {2: rows.flatMap(([y, h]) => [4.6].map(t => span(t, t + 3, y, h, {...steel, cols: 2})))});
  s.body([[53.2, 0.7], [81.6, 0.7], [81.6, 22.3], [H, 22.3], [H, 8.1], [52.9, 8.1]], -9, 4.3, 'greyBrick', {0: [0.35, 5.95, 11.55, 17.15, 22.75].map(t => span(t, t + 5.3, -0.7, 4.55, {...dark, cols: 4, shop: true})), 1: [span(0.4, 5.5, -0.6, 4.4, {...dark, cols: 3}), span(6.2, 10.2, -0.6, 4.4, {...dark, cols: 3}), span(10.6, 14.6, -0.6, 4.4, {...dark, cols: 3}), span(15.4, 21.0, -0.6, 4.4, {...dark, cols: 3})], 2: [0.5, 7.1, 13.7, 20.3, 26.9].map(t => span(t, t + 6.0, -0.7, 4.55, {...dark, cols: 4}))});
  const n = 13, cell = (71.8 - H) / n, hall = (flip: boolean): Light[] => Array.from({length: n}, (_, i) => span(i * cell + 0.09, (i + 1) * cell - 0.09, 4.62, 3.25, {frame: 'greyBrick', edge: 0.05})).map(l => flip ? {...l, t: 71.8 - H - l.t} : l);
  s.body([[H, -0.25], [71.8, -0.25], [71.8, 23.0], [H, 23.0]], 4.3, 11.45, 'pink', {0: hall(false), 2: hall(true)});
  extrude(b, s.P, [[71.78, 4.3], [84.4, 8.0], [84.4, 11.45], [71.78, 11.45]], 'v', -0.25, 23.0, 'pink');
  for (const V of [-0.25, 23.0]) { const G = V < 0 ? s.fr([H, V], [84.4, V]) : s.fr([84.4, V], [H, V]), at = (t: number) => V < 0 ? t - H : 84.4 - t; for (let i = 0; i <= 19; i++) { const t = H + 0.05 + i * cell, foot = t < 71.8 ? 4.3 : 4.3 + (t - 71.8) * 0.293; if (t < 84.3) slab(b, G.f, at(t), foot, 0.1, 11.45 - foot, 0.09, 'greyBrick', -0.01); } slab(b, G.f, 18.1, 11.3, 36.2, 0.26, 0.2, 'concrete', -0.1); slab(b, G.f, V < 0 ? 11.8 : 24.4, 4.2, 23.6, 0.26, 0.2, 'concrete', -0.1); extrude(b, s.P, [[71.7, 4.2], [84.5, 7.95], [84.5, 8.2], [71.7, 4.46]], 'v', V < 0 ? -0.45 : 22.95, V < 0 ? -0.2 : 23.2, 'concrete'); }
  { const G = s.fr([84.4, -0.25], [84.4, 23]); for (let i = 0; i <= 10; i++) slab(b, G.f, 0.1 + i * 2.3, 8.05, 0.1, 3.35, 0.09, 'greyBrick', -0.01); slab(b, G.f, 11.6, 11.3, 23.2, 0.26, 0.2, 'concrete', -0.1); }
  s.body(s.box(H + 0.3, 76.8, 0.5, 22.4), 11.4, 15.15, 'pink', {0: Array.from({length: 12}, (_, i) => span(i * 2.3 + 0.25, i * 2.3 + 2.25, 11.75, 2.8, {frame: 'greyBrick', edge: 0.05})), 2: Array.from({length: 12}, (_, i) => span(i * 2.3 + 0.35, i * 2.3 + 2.35, 11.75, 2.8, {frame: 'greyBrick', edge: 0.05})), 1: [span(0.6, 10.5, 11.75, 2.8, {...dark, cols: 5}), span(11.2, 21.2, 11.75, 2.8, {...dark, cols: 5})]}); s.body(s.box(H + 0.1, 80.2, 0.1, 22.8), 15.1, 15.35, 'concrete', {}, 'slate');
  for (const v of [0.4, 22.5]) s.body(s.box(79.7, 79.9, v - 0.1, v + 0.1), 11.4, 15.12, 'greyBrick'); balcony(b, s.fr([84.4, 0], [84.4, 23]), 0.1, 22.8, 7.2, 11.47, {o0: -7.3, slab: 'concrete', slabT: 0.05, railH: 1.0, rail: 'greyBrick'});
}

export function buildPleinEuro(tools: BuildingTools) {
  const b = up(tools, -0.73, 0), O: P2 = [-1182.633, -250.212], w0 = (p: number, q: number): P2 => [p - O[0], q - O[1]], s = streetLine(b, w0(-1153.0, -258.7), w0(-1180.0, -243.2)), P = 56.5 / 21, F = s.fr([0, 0], [56.5, 0]);
  const glass: [number, number][] = [[0.55, 1.75], [4.42, 1.62], [8.02, 1.8]], cell = (i: number, y: number, h: number): Light[] => [span(i * P + 0.24, i * P + 0.98, y, h, {frame: 'stone', edge: 0.05}), span(i * P + 1.0, i * P + 1.7, y, h, {frame: 'ochre', edge: 0.07}), span(i * P + 1.72, i * P + 2.46, y, h, {frame: 'stone', edge: 0.05})];
  const fr = Array.from({length: 21}, (_, i) => glass.flatMap(([y, h], r) => r === 0 && (i === 2 || i === 3) ? [] : r === 2 && i > 11 && i < 19 ? [] : cell(i, y, h))).flat();
  s.body(s.box(0, 56.5, 0, 7.4), -9, 10.95, 'stone', {0: [...fr, span(2 * P + 0.25, 3 * P + 0.6, -0.5, 2.95, {...dark, cols: 4, bars: [2.3], depth: 1.2}), span(3 * P + 0.8, 4 * P - 0.25, -0.5, 2.95, {...dark, cols: 2, bars: [2.3], depth: 1.2})]});
  s.body(s.box(-0.1, 56.6, -0.12, 7.4), 10.9, 11.75, 'concrete', {}, 'slate');
  // posts between the bays, and the thin ribs in the panels
  for (let i = 0; i <= 21; i++) slab(b, F.f, Math.min(56.4, Math.max(0.1, i * P)), 0.45, 0.2, 10.4, 0.14, 'concrete', -0.01);
  for (let i = 0; i < 21; i++) for (const [y, h] of [[2.45, 1.8], [6.25, 1.6], [9.98, 0.85]] as P2[]) for (const q of [0.99, 1.71]) slab(b, F.f, i * P + q, y, 0.07, h, 0.06, 'concrete', -0.01);
  for (const y of [2.36, 4.27, 6.1, 7.9, 9.87]) slab(b, F.f, 28.25, y, 56.4, 0.09, 0.09, 'concrete', -0.01); slab(b, F.f, 2 * P / 2, -0.75, 2 * P - 0.1, 1.2, 0.1, 'sandstone', -0.01); slab(b, F.f, (4 * P + 56.5) / 2, -0.75, 56.5 - 4 * P - 0.1, 1.2, 0.1, 'sandstone', -0.01);
  // the raised brick box on its fins
  s.body(s.box(31.4, 50.9, -1.1, 7.5), 6.55, 7.3, 'stone'); s.body(s.box(31.4, 50.9, -1.1, 7.5), 7.3, 13.8, 'brick', {}); s.body(s.box(31.35, 50.95, -1.16, 7.5), 13.8, 14.6, 'stone', {}, 'slate');
  for (let i = 12; i < 19; i++) extrude(b, s.P, [[0.05, 5.7], [0.05, 6.6], [-1.05, 6.6], [-1.05, 6.45]], 'u', Math.max(31.45, i * P - 0.15), Math.max(31.45, i * P - 0.15) + 0.3, 'stone');
  // the high middle strip with a stair at both ends, and the back
  const stair = (w: number): Light[] => Array.from({length: 9}, (_, i) => span(0.55, w - 0.55, 1.2 + i * 1.85, 1.1, {...dark, cols: 3}));
  s.body(s.box(-2.75, 59.4, 7.35, 12.1), -9, 18.35, 'brick', {1: stair(4.75), 3: stair(4.75)}); s.body(s.box(-2.8, 59.45, 7.3, 12.15), 17.65, 18.45, 'stone', {}, 'slate');
  s.body(s.box(0.05, 56.45, 12, 19.4), -9, 15.7, 'brick', {2: Array.from({length: 10}, (_, i) => [0.6, 4.4, 8.0, 11.6].map(y => span(0.8 + i * 5.6, 5.2 + i * 5.6, y, 1.8, {...pale, cols: 4}))).flat()});
  // white bands round the brick end walls
  for (const G of [s.fr([56.5, 0], [56.5, 7.35]), s.fr([0, 7.35], [0, 0])]) { for (const [y, h] of [[2.7, 3.0], [6.4, 3.4]] as P2[]) slab(b, G.f, 3.7, y, 5.9, h, 0.05, 'brick', -0.01); slab(b, G.f, 3.6, 0.9, 5.2, 1.4, 0.05, 'concrete', -0.01); }
  for (const G of [s.fr([56.45, 12.1], [56.45, 19.4]), s.fr([0.05, 19.4], [0.05, 12.1])]) for (const y of [2.6, 6.4, 10.0, 14.9]) slab(b, G.f, 3.65, y, 7.2, 0.6, 0.06, 'stone', -0.01);
}

/** Windows of the block on the Haarlemmerplein: [storey, from, to, side of a white panel beside it: 1 right, -1 left, 2 round]. */
type Win = [number, number, number, number?];
export function buildPleinWillemspoort(tools: BuildingTools) {
  const b = up(tools, 0.37, 0), O: P2 = [-3252.126, 2100.759], w0 = (p: number, q: number): P2 => [p - O[0], q - O[1]], s = streetLine(b, w0(-3205.1, 2071.0), w0(-3243.9, 2106.9)), Y = [6.55, 9.4, 12.2, 15.1, 17.95], H = 2.12;
  const face = (F: FR, ws: Win[], h = H): Light[] => ws.map(([r, p, q, side]) => {
    const w = q - p; if (side) { const a = side === 1 ? p - 0.22 : p - (side === 2 ? 0.25 : 0.95), z = side === 1 ? q + 0.95 : q + (side === 2 ? 0.25 : 0.22); for (const [x0, x1, y0, y1] of [[a, z, Y[r] - 0.26, Y[r] - 0.02], [a, z, Y[r] + h + 0.02, Y[r] + h + 0.24], [a, p - 0.02, Y[r] - 0.02, Y[r] + h + 0.02], [q + 0.02, z, Y[r] - 0.02, Y[r] + h + 0.02]]) slab(b, F.f, (x0 + x1) / 2, y0, x1 - x0, y1 - y0, 0.07, 'stone', -0.01); }
    return span(p, q, Y[r], h, {...pale, cols: w > 2.6 ? 3 : w > 1.4 ? 2 : 1, depth: 0.22, ...(w > 1.4 ? {bars: [0.75]} : {})}); });
  const shops = (ts: P2[], y = 0.9, h = 3.9): Light[] => ts.map(([p, q]) => span(p, q, y, h, {frame: 'greyBrick', edge: 0.08, cols: Math.max(1, Math.round((q - p) / 1.2)), bars: [2.6], shop: true}));
  // the street floor under everything
  const curve: P2[] = [[52.9, 0], [55.8, 0.3], [61.6, 3.2], [63.3, 5.3], [66.6, 12.2]], ring: P2[] = [[0, 0], ...curve, [65.9, 17.5], [60.8, 31.9], [0, 31.9]], LQ = 60.8;
  s.body(ring, -9, 5.45, 'brick', {0: [span(1.2, 5.6, 1.2, 3.2, {...dark, cols: 4}), span(6.8, 9.4, 0.9, 3.4, {...dark, back: 'greyBrick'}), span(16, 18, 0.9, 2.3, dark), span(19.4, 25.6, 0.9, 3.0, {...dark, back: 'greyBrick', cols: 4}), span(27, 29, 0.9, 2.4, dark), span(36, 38.2, 2.6, 1.5, {...dark, cols: 2}), span(42.2, 44, 0.9, 3.7, dark), span(47.5, 52, 1.4, 2.4, {...dark, cols: 4})],
    2: shops([[0.7, 5.7]], 1.4, 3.2), 4: shops([[1.0, 6.8]], 1.4, 3.2), 6: shops([[1.0, 4.4], [5.0, 8.6], [9.4, 14.2]]), 7: shops([[0.8, 4.6], [5.4, 7.6], [8.2, 13.2], [14.2, 18.4], [19.2, 24.2], [25.0, 30.4], [32.0, 38.8], [40.8, 44.6], [47.4, 50.0], [50.6, 54.4], [55.2, 60.2]]), 8: shops([[0.6, 2.6]]).concat([span(5.2, 9.2, 0.7, 3.8, {...dark, back: 'greyBrick', cols: 4}), span(14.6, 17.2, 0.7, 3.8, {...dark, back: 'greyBrick'}), span(18.6, 23, 0.7, 3.2, {...dark, cols: 3}), span(26.6, 30.2, 1.6, 3.1, {...pale, cols: 1})])});
  // Haarlemmer Houttuinen: a low piece at the corner and the long high front
  const N = s.fr([0, 0], [52.9, 0]);
  s.body(s.box(0, 11.35, 0, 7.7), 5.4, 15.35, 'brick', {0: face(N, [[0, 4.3, 5.2, 1], [0, 9.4, 10.3, -1]])}); s.body(s.box(0.02, 11.3, 7.6, 14.6), 5.4, 6.7, 'brick');
  const high: Win[] = [[4, 13.9, 16.8, 2], [4, 18.8, 21.7], [4, 24.2, 27.3], [4, 30.0, 32.9, -1], [4, 35.7, 38.6], [4, 44.3, 45.3], [3, 12.6, 15.2], [3, 18.8, 21.6, 1], [3, 24.2, 27.3], [3, 29.8, 32.7], [3, 35.7, 38.6], [3, 44.3, 45.3, 1], [2, 13.9, 16.8], [2, 18.8, 21.7], [2, 24.2, 27.3, 1], [2, 29.8, 32.7], [2, 35.7, 38.6], [2, 44.3, 45.3], [1, 12.4, 13.4], [1, 14.2, 16.9], [1, 18.1, 19.1], [1, 19.9, 22.4], [1, 23.3, 24.3], [1, 25.2, 27.4], [1, 29.0, 29.9], [1, 30.6, 33.4], [1, 35.1, 36.0, -1], [1, 36.8, 39.0], [1, 41.7, 42.6], [0, 12.4, 13.4], [0, 14.2, 16.8, 2], [0, 18.1, 19.1], [0, 19.9, 22.4], [0, 23.3, 24.2, 2], [0, 25.2, 27.4], [0, 29.0, 29.9], [0, 30.6, 33.5, 2], [0, 35.0, 35.9], [0, 36.8, 39.0, 2], [0, 41.7, 42.7, -1]];
  const E3 = s.fr(curve[1], curve[2]), E5 = s.fr(curve[3], curve[4]), P2F = s.fr([65.9, 17.5], [60.8, 31.9]), all = (ws: P2[]): Win[] => [0, 1, 2, 3, 4].flatMap(r => ws.map(([p, q]): Win => [r, p, q]));
  const west: Win[] = [[4, 1.5, 4.6, 1], [4, 6.0, 7.0], [4, 7.7, 9.7], [4, 13.0, 14.2], [3, 1.5, 4.6], [3, 6.0, 7.0, 2], [3, 7.7, 9.8], [3, 13.0, 14.2, 2], [2, 1.5, 4.6, 1], [2, 6.0, 7.0], [2, 7.7, 9.8, 1], [2, 13.0, 14.2], [1, 1.5, 4.6], [1, 6.0, 7.0], [1, 7.7, 9.8], [1, 11.5, 12.5, 2], [1, 13.4, 14.4], [0, 1.5, 4.6], [0, 6.0, 7.0, 2], [0, 7.7, 9.8], [0, 11.5, 12.5], [0, 13.4, 14.4]];
  const bend: Win[] = [[4, 0.8, 2.6], [4, 5.7, 7.1], [3, 1.4, 3.3], [3, 5.7, 7.1], [2, 1.4, 3.3], [2, 5.4, 6.3], [1, 0.25, 1.0], [1, 1.7, 4.2, 1], [1, 5.5, 6.4], [0, 0.25, 1.0], [0, 1.7, 4.2], [0, 5.5, 6.4, 2]], square: Win[] = [[4, 2.8, 3.7], [4, 4.6, 6.7], [4, 8.2, 9.1, 2], [4, 9.8, 11.8], [3, 2.8, 3.7], [3, 4.6, 6.7, 2], [3, 8.2, 9.1], [3, 9.8, 11.8, 2], [2, 2.8, 3.7], [2, 4.6, 6.7], [2, 8.2, 9.1, 2], [2, 9.8, 11.8], [1, 0.4, 1.3, 2], [1, 2.8, 3.7], [1, 4.6, 6.7, 2], [1, 8.2, 9.1], [1, 9.8, 11.8], [1, 12.3, 13.1], [0, 0.4, 1.3], [0, 2.8, 3.7, 2], [0, 4.6, 6.7], [0, 8.2, 9.1, 2], [0, 9.8, 11.8], [0, 12.3, 13.1]];
  const at11 = (l: Light) => ({...l, t: l.t - 11.3}), Q = s.fr([LQ, 31.9], [0, 31.9]);
  s.body([[11.3, 0], [41.5, 0], [41.5, 14], [38, 22], [21, 22], [11.3, 14]], 5.4, 21.4, 'brick', {0: face(N, high.filter(w => w[1] < 40)).map(at11), 3: yard(17, Y)});
  s.body([[41.45, 0], ...curve, [65.9, 17.5], [LQ, 31.9], [47.1, 31.9], [47.1, 16], [52, 11], [41.45, 7]], 5.4, 21.45, 'brick', {0: face(N, high.filter(w => w[1] > 40)).map(l => ({...l, t: l.t - 41.45})), 2: face(E3, all([[0.8, 2.6], [3.8, 5.6]])), 4: face(E5, bend), 6: face(P2F, west), 7: face(Q, square), 8: yard(15.9, Y)});
  // Haarlemmerplein: the lower middle, the gap of the court, and the eastern head
  const low: Win[] = ([0, 1, 2] as const).flatMap((r): Win[] => [[r, 14.5, 17.2, r !== 1 ? 2 : undefined], [r, 18.0, 19.5, r === 1 ? 2 : undefined], [r, 20.1, 21.0], [r, 21.7, 23.7, r === 0 ? 2 : undefined], [r, 24.4, 25.3], [r, 26.1, 28.3, r === 2 ? 2 : undefined], [r, 29.0, 30.4]]);
  s.body([[47.15, 31.88], [29.9, 31.88], [29.9, 21.9], [47.15, 21.9]].reverse() as P2[], 5.4, 15.45, 'brick', {2: face(Q, low).map(l => ({...l, t: l.t - (LQ - 47.15)}))});
  const YH = 1.9, east: Win[] = [[3, 42.8, 44.4], [2, 42.8, 44.4], [1, 42.0, 43.0, 2], [1, 44.0, 45.4], [0, 43.0, 44.6], [3, 45.6, 46.6], [3, 47.9, 48.9], [3, 49.4, 50.3], [3, 51.1, 53.2, 2], [3, 54.6, 56.6], [3, 57.6, 59.5], [2, 47.9, 48.9], [2, 49.4, 50.3], [2, 51.1, 53.2], [2, 54.6, 56.6, 2], [2, 57.6, 59.5], [1, 47.9, 48.9, 2], [1, 49.4, 50.3], [1, 51.1, 53.2], [1, 54.6, 56.6], [1, 57.6, 59.5], [0, 47.9, 48.9], [0, 49.4, 50.3], [0, 51.1, 53.2, 2], [0, 54.6, 56.6], [0, 57.6, 59.5, 2]];
  const S = s.fr([0, 31.9], [0, 0]), side: Win[] = [[3, 0.4, 1.3], [3, 4.4, 5.3], [3, 9.5, 10.4], [3, 12.4, 13.3], [2, 0.4, 1.3], [2, 4.8, 5.7], [2, 8.3, 9.2], [2, 11.5, 12.4], [1, 1.9, 2.8], [1, 4.4, 5.3], [1, 9.5, 10.4], [1, 12.4, 13.3], [0, 2.0, 2.9], [0, 4.8, 5.7], [0, 8.2, 9.1], [0, 12.5, 13.4]];
  s.body([[0, 14.6], [21, 14.6], [21, 31.9], [0, 31.9]], 5.4, 18.35, 'brick', {2: face(Q, east, YH).map(l => ({...l, t: l.t - (LQ - 21)})), 3: face(S, side)});
  s.body([[0, 0.03], [0.4, 0.03], [0.4, 7.6], [0, 7.6]], 6, 15.3, 'brick'); { const G = s.fr([-0.01, 7.7], [-0.01, 0]); for (const [r, p] of [[2, 4.3], [2, 6.3], [1, 1.5], [1, 3.3], [1, 6.0], [0, 2.4], [0, 6.1]]) { slab(b, G.f, p + 0.45, Y[r], 0.9, H, 0.05, 'stone', -0.01); slab(b, G.f, p + 0.45, Y[r] + 0.1, 0.7, H - 0.2, 0.09, 'blue', -0.01); } }
  // the pale panelled sides in the two gaps, copper pipes, roof edges
  for (const [p, q, y] of [[[21.03, 22], [21.03, 31.85], 18.2], [[29.87, 31.85], [29.87, 22], 15.3]] as [P2, P2, number][]) { const G = s.fr(p, q), l = 9.85; for (let y0 = 5.6; y0 < y - 1.4; y0 += 1.56) slab(b, G.f, l / 2, y0, l - 0.1, 1.5, 0.05, 'stone', -0.02); }
  { const G = s.fr([0, 14.57], [21, 14.57]); for (let y0 = 6.9; y0 < 17; y0 += 1.56) slab(b, G.f, 5.7, y0, 11.2, 1.5, 0.05, 'stone', -0.02); }
  for (const t of [18.0, 23.4, 28.7, 34.2, 41.45]) slab(b, N.f, t, 5.5, 0.14, 15.9, 0.12, 'sandstone', -0.01); for (const [F, l, y] of [[N, 11.3, 15.3], [Q, 60.8, 0]] as const) if (y) slab(b, F.f, l / 2, y - 0.02, l, 0.12, 0.08, 'sandstone', -0.2);
  slab(b, N.f, 32.1, 21.36, 41.5, 0.14, 0.08, 'sandstone', -0.2); slab(b, Q.f, 6.9, 21.4, 13.6, 0.14, 0.08, 'sandstone', -0.2); slab(b, Q.f, 22.3, 15.4, 17.1, 0.14, 0.08, 'sandstone', -0.2); slab(b, Q.f, 50.3, 18.3, 20.9, 0.14, 0.08, 'sandstone', -0.2);
}

export function buildPleinHerengracht(tools: BuildingTools) {
  const b = up(tools, -0.64, 0), O: P2 = [-1892.499, -26.273], w0 = (p: number, q: number): P2 => [p - O[0], q - O[1]], s = streetLine(b, w0(-1888.2, -16.2), w0(-1901.7, -20.3)), L = s.L, D = 18.5, F = s.F, R: P2[] = [[0.35, 2.05], [3.4, 2.75], [7.45, 2.3]];
  const sash = (t: number, [y, h]: P2): Light => span(t - 0.68, t + 0.68, y, h, {frame: 'stone', edge: 0.11, sill: 'stone', cols: 3, bars: [h * 0.27, h * 0.52, h * 0.77]}), mids = [2.05, 4.55, 7.1, 9.65, 12.15];
  s.body(s.box(0, L, 0, D), -9, 10.6, 'brick', {0: mids.flatMap((t, i) => R.filter((_, r) => r || i !== 2).map(r => sash(t, r))).concat([span(6.45, 7.75, -0.6, 2.85, {frame: 'stone', back: 'greyBrick', cols: 2, bars: [2.15], edge: 0.1})]), 1: [4.1, 7.0, 10.0, 13.0].flatMap(t => R.map(r => sash(t, r))), 2: mids.flatMap(t => R.map(r => sash(t, r))), 3: [5.6, 8.6, 11.6, 14.5].flatMap(t => R.map(r => sash(t, r)))});
  slab(b, F.f, 7.1, 6.45, 1.5, 0.85, 0.05, 'stone', -0.01); for (const t of [6.15, 8.05]) slab(b, F.f, t, -0.6, 0.34, 2.95, 0.16, 'stone', -0.01); slab(b, F.f, 7.1, 2.35, 2.5, 0.45, 0.3, 'stone', -0.01); slab(b, F.f, L / 2, -0.7, L - 0.02, 0.5, 0.05, 'sandstone', -0.01);
  // the deep white cornice and the hipped roof with four chimneys
  for (const [o, y0, y1] of [[0.12, 10.58, 10.95], [0.2, 10.95, 11.75], [0.45, 11.75, 12.05], [0.75, 12.05, 12.3]]) s.body(s.box(-o, L + o, -o, D + o), y0, y1, 'stone', {}, 'slate');
  pitched(b, s.P, [-0.4, L + 0.4, -0.4, D + 0.4], 12.3, {kind: 'pitched', across: true, ridge: 16.6, c: 'slate', hipL: 6, hipR: 6}, 'slate');
  for (const [t, v] of [[4.4, 5.2], [L - 4.4, 5.2], [4.4, 13], [L - 4.4, 13]]) { s.body(s.box(t - 0.55, t + 0.55, v - 0.75, v + 0.75), 14, 17.4, 'brick'); s.body(s.box(t - 0.65, t + 0.65, v - 0.85, v + 0.85), 17.4, 17.65, 'sandstone', {}, 'slate'); }
  const dormer = (ring: P2[], cap: P2[], w: number, side: number) => { s.body(ring, 12.3, 14.0, 'stone', {[side]: [span(0.3, w - 0.3, 13.0, 0.85, {frame: 'stone', cols: 4, bars: [0.42]})]}); s.body(cap, 14.0, 14.28, 'stone', {}, 'slate'); };
  dormer(s.box(6.2, 8.0, 0.15, 3.0), s.box(5.95, 8.25, -0.1, 3.0), 1.8, 0); extrude(b, s.P, [[0.1, 14.2], [0.25, 14.2], [-1.15, 17.0], [-1.3, 17.0]], 'u', 7.04, 7.16, 'stone');
  dormer(s.box(0.15, 2.9, D - 9.05, D - 7.25), s.box(-0.1, 2.9, D - 9.3, D - 7.0), 1.8, 3);
}

export function buildPleinHendrikkade(tools: BuildingTools) {
  const b = up(tools, 0.54, 0), O: P2 = [-1421.62, 538.984], w0 = (p: number, q: number): P2 => [p - O[0], q - O[1]], s = streetLine(b, w0(-1406.2, 551.0), w0(-1417.1, 557.0)), F = s.F, Y = [4.3, 7.0, 9.7, 12.4, 15.1], TOP = 17.7;
  s.body(s.box(0, 12.4, 0, 22.3), -9, 3.65, 'greyBrick', {0: [span(1.2, 5.2, 0.9, 1.95, {...dark, back: 'greyBrick', cols: 5}), span(6.4, 7.8, 0.9, 2.6, {...dark, cols: 2, bars: [2.0]})]}); s.body(s.box(1.3, 12.2, 22.2, 25.5), -9, 4.6, 'greyBrick');
  // brown offices, a glass stair, and the yellow brick wing that turns the corner
  s.body(s.box(0, 6.4, 0, 17), 3.65, TOP, 'brick', {0: Y.flatMap(y => [0.6, 2.55, 4.5].map(t => span(t, t + 1.3, y, 1.45, {...dark, cols: 2, at: [0.5]}))), 2: yard(6.4, Y)});
  s.body(s.box(6.35, 7.9, 0.35, 17), 3.65, TOP, 'greyBrick', {0: Y.map((y, i) => span(0.2, 1.4, y - 0.45, i < 4 ? 2.4 : 2.6, {...dark, bars: [1.2]}))});
  const slit = (t: number): Light[] => Y.map(y => span(t - 0.28, t + 0.28, y + 0.55, 0.85, {frame: 'greyBrick', edge: 0.05, depth: 0.22}));
  s.body(s.box(7.85, 12.4, 0, 17.2), 3.65, TOP + 0.05, 'ochre', {0: Y.map(y => span(0.85, 1.35, y - 0.2, 0.85, {...pale, edge: 0.06})), 1: [5.75, 9.8, 13.4].flatMap(slit), 2: yard(4.5, Y)});
  s.body(s.box(3.0, 8.0, 0.8, 15), TOP - 0.05, 20.9, 'concrete', {0: [span(0.5, 4.5, 18.3, 1.5, {...dark, cols: 4})]}); s.body(s.box(2.8, 8.2, 0.6, 15.2), 20.9, 21.1, 'stone', {}, 'slate'); slab(b, F.f, 3.2, TOP - 0.6, 6.3, 0.5, 0.05, 'stone', -0.01);
  // galleries round the back stair
  s.body(s.box(0, 8.0, 17, 22.2), 3.65, 14.7, 'brick', {1: Y.slice(0, 4).map(y => span(0.8, 4.2, y - 0.4, 2.2, {...dark, cols: 3})), 2: yard(8, Y.slice(0, 4))}); const G = s.fr([8.0, 17.25], [8.0, 22.2]);
  for (const y of Y.slice(0, 4)) { balcony(b, G, 0.05, 1.7, 4.2, y - 0.1, {slab: 'stone', slabT: 0.3, railH: 1.0, rail: 'concrete'}); balcony(b, G, 1.85, 2.9, 3.6, y - 0.75, {slab: 'stone', slabT: 0.3, railH: 1.0, rail: 'concrete'}); } s.body(s.box(11.8, 12.1, 21.6, 21.9), 3.6, 14.9, 'concrete');
}
