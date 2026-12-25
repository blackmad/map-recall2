/**
 * Two large buildings at the north edge of the old town that are drawn as rows of houses: the hotel of 1986 between the Nieuwezijds Voorburgwal and
 * the Nieuwendijk, a cluster of brown brick fronts that step back floor by floor, and the homes at the Haarlemmer Houttuinen with their white
 * hoisting cornices, balconies between the houses and white bay windows on the Droogbak side.
 *
 * Metres read off grids over the panoramas of March 2021 and January 2020, CC BY 4.0, scaled on AHN roof heights and the BAG outlines.
 * Guessed: the fronts of the hotel on the Nieuwendijk and the alley, which no panorama shows, and every yard side.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type P2} from './modern-front-kit';
import {extrude, span, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {streetLine, yard} from './antoniesbreestraat-builder';

const dark = {frame: 'greyBrick', edge: 0.08} as const, pale = {frame: 'stone', edge: 0.09} as const;

export function buildHotelNieuwezijds(tools: BuildingTools) {
  const b = up(tools, -0.23, 0), O: P2 = [-2464.598, 1228.307], w0 = (p: number, q: number): P2 => [p - O[0], q - O[1]], at = streetLine(b, [0, 0], [1, 0]), R = (...p: P2[]) => p.map(q => w0(...q));
  const N = [7.7, 10.4, 13.2, 15.95], W = [9.0, 11.55, 14.1, 16.6], win = (t0: number, t1: number, y: number, h = 1.35): Light => span(t0, t1, y, h, {...pale, sill: 'greyBrick', ...(t1 - t0 > 1 ? {at: [(t1 - t0) * 0.62]} : {})});
  const pairs = (L: number, rows: number[], step = 3.9): Light[] => { const n = Math.max(1, Math.floor((L - 1) / step)), p = L / n; return rows.flatMap(y => Array.from({length: n}, (_, i) => win((i + 0.5) * p - 0.7, (i + 0.5) * p + 0.7, y))); };
  const shop = (t0: number, t1: number, y0: number, y1: number, cols: number): Light => span(t0, t1, y0, y1 - y0, {...dark, cols, bars: [(y1 - y0) * 0.78], shop: true});
  // north end, on the Nieuwendijk and the Martelaarsgracht
  const n = R([-2425.64, 1240.83], [-2445.66, 1272.22], [-2451.96, 1269.16], [-2459.35, 1263.54], [-2459.35, 1257.6], [-2461.2, 1255.5], [-2460.4, 1248.8], [-2447, 1249.8], [-2446, 1239.1]);
  at.body(n, -9, 17.95, 'brick', {
    0: [...pairs(37.2, N, 4.1), ...pairs(37.2, [4.3]), ...[0.6, 8.0, 15.4, 22.8, 30.2].map(t => shop(t, t + 6.4, 1.1, 3.3, 5))],
    1: [...N.flatMap((y, i) => [win(2.4, 3.3, y), ...(i === 1 ? [span(1.5, 2.05, y, 4.15, {...pale, bars: [1.35, 2.7]})] : i === 2 ? [] : [win(1.5, 2.05, y)])]), win(1.5, 3.3, 4.2, 2.1), shop(0.4, 4.9, 1.0, 3.2, 4), shop(5.2, 6.7, 1.0, 3.2, 2)],
    2: [...N.flatMap((y, i) => [win(1.4, 2.25, y), win(6.2, 7.1, y), ...(i === 1 ? [2.65, 5.25].map(t => span(t, t + 0.55, y, 4.15, {...pale, bars: [1.35, 2.7]})) : i === 2 ? [] : [win(2.65, 3.2, y), win(5.25, 5.8, y)])]), win(1.4, 3.2, 4.1, 2.15), win(5.25, 7.1, 4.1, 2.15), span(1.4, 3.4, 0.9, 2.2, {...pale, back: 'stone', cols: 2}), span(4.6, 7.4, 0.9, 2.2, {...pale, back: 'stone', cols: 2})],
    3: [win(3.0, 4.4, 16.75, 0.9)], 7: yard(10.7, N.slice(1)), 6: yard(13, N.slice(1))});
  const E3 = at.fr(n[0], n[1]), E4 = at.fr(n[1], n[2]), E5 = at.fr(n[2], n[3]); for (const [F, l] of [[E3, 37.2], [E4, 7.0], [E5, 9.3]] as const) { slab(b, F.f, l / 2, 3.35, l - 0.05, 0.62, 0.08, 'greyBrick', -0.01); slab(b, F.f, l / 2, 17.8, l, 0.3, 0.16, 'concrete', -0.08); }
  // the glass strip over the corner of the Nieuwendijk
  for (const y of [4.1, 6.85, 9.6, 12.35, 15.1]) { slab(b, E4.f, 5.85, y, 1.25, 0.32, 0.28, 'concrete', -0.02); slab(b, E4.f, 5.85, y + 0.32, 1.15, 2.43, 0.2, 'frame', -0.02); slab(b, E4.f, 5.85, y + 1.5, 1.2, 0.09, 0.24, 'concrete', -0.02); }
  const c1 = R([-2459.3, 1263.0], [-2463.1, 1260.15], [-2461.3, 1257.2], [-2459.3, 1257.7]);
  at.body(c1, -9, 16.6, 'brick', {0: [...[6.2, 8.9, 11.6, 14.3].map(y => win(0.45, 1.3, y, 1.45)), win(0.45, 1.3, 3.7, 1.5), span(0.5, 1.6, 0.8, 2.3, {...dark, back: 'greyBrick'})], 1: [6.2, 8.9, 11.6, 14.3].map(y => win(1.1, 2.0, y))});
  const c2 = R([-2461.35, 1257.1], [-2464.12, 1251.74], [-2463.55, 1246.15], [-2460.3, 1246.15], [-2461.1, 1255.4]); at.body(c2, -9, 12.65, 'brick', {0: [...[4.2, 7.0, 9.8].flatMap(y => [win(1.0, 1.9, y), win(3.6, 4.5, y)]), span(0.9, 2.0, 0.6, 2.4, {...dark, back: 'greyBrick'})]});
  at.body(R([-2447.6, 1256.9], [-2460.7, 1255.2], [-2460.2, 1249.1], [-2447.4, 1250.1]), 17.9, 21.95, 'brick', {0: yard(13.2, [18.9]), 2: yard(12.8, [18.9])}); at.body(R([-2447, 1249.9], [-2460.3, 1248.9], [-2459.9, 1246.2], [-2458.6, 1246.2], [-2458.6, 1237.6], [-2446.1, 1238.9]), -9, 4.6, 'greyBrick');
  // middle, on the Nieuwezijds Voorburgwal: a front of three windows, then the glazed bays
  const m1 = R([-2476.16, 1236.27], [-2478.95, 1231.71], [-2477.7, 1231.0], [-2474.8, 1236.2]);
  at.body(m1, -9, 18.95, 'brick', {0: [...W.flatMap(y => [win(1.35, 2.5, y), win(3.1, 4.25, y)]), win(1.35, 2.5, 5.5, 2.15), win(3.1, 4.25, 5.5, 2.15), shop(1.35, 2.5, 1.2, 4.5, 2), shop(3.1, 4.25, 1.2, 4.5, 2)]});
  const m = R([-2458.7, 1237.35], [-2475.0, 1236.3], [-2477.9, 1231.45], [-2478.2, 1231.26], [-2482.15, 1224.7], [-2481.95, 1220.8], [-2471, 1222.7], [-2462, 1227.3], [-2460.7, 1229.9]), M = at.fr(m[3], m[4]);
  at.body(m, -9, 20.55, 'brick', {3: [...[...W, 19.05].flatMap(y => [win(4.05, 5.25, y), win(6.0, 7.2, y)]), win(4.05, 5.25, 5.5, 2.15), win(6.0, 7.2, 5.5, 2.15), ...[...W.map(y => y - 0.25), 5.4].flatMap(y => [span(0.35, 1.2, y, 1.95, {...pale, bars: [0.6]}), span(2.2, 3.05, y, 1.95, {...pale, bars: [0.6]})]), shop(0.4, 3.2, 1.0, 4.4, 3), shop(3.7, 7.3, 1.0, 4.4, 4)], 4: W.map(y => win(1.5, 2.6, y)).concat([shop(0.7, 3.2, 0.6, 3.6, 3)]), 1: [win(2.6, 3.8, 19.15, 0.9)]});
  for (const y of [...W.map(v => v - 0.62), 18.3]) slab(b, M.f, 1.7, y, 2.9, 0.24, 0.12, 'stone', -0.01); slab(b, M.f, 3.85, 4.65, 7.5, 0.62, 0.08, 'greyBrick', -0.01); slab(b, at.fr(m1[0], m1[1]).f, 2.67, 4.65, 5.25, 0.62, 0.08, 'greyBrick', -0.01); slab(b, at.fr(m1[0], m1[1]).f, 2.67, 18.75, 5.3, 0.3, 0.16, 'concrete', -0.08);
  at.body(R([-2456.4, 1237.2], [-2470.1, 1236.4], [-2469.8, 1229.2], [-2460.8, 1230.1], [-2456.3, 1230.5]), -9, 23.4, 'brick', {0: yard(13.7, [21.4])}); at.body(R([-2450.25, 1231.2], [-2460.55, 1230.3], [-2460.55, 1220.1], [-2457.4, 1214.3], [-2446.4, 1214.95], [-2446.5, 1217], [-2449.1, 1216.9]), -9, 24.7, 'brick', {1: yard(10, [21.2]), 3: yard(11, [21.6])});
  at.body(R([-2460.6, 1229.0], [-2471, 1222.9], [-2471, 1222.4], [-2460.4, 1219.9]), -9, 4.6, 'greyBrick');
  // south part: a front of 18.9 m, a slot with balconies and a blank brick end
  const e = streetLine(b, w0(-2488.82, 1215.72), w0(-2496.73, 1202.87)), hi = [9.0, 11.7, 14.4, 17.0];
  e.body(e.box(0, 8.7, 0, 3.8), -9, 18.9, 'brick', {0: [...hi.flatMap((y, i) => [win(4.6, 5.75, y), ...(i === 1 ? [span(3.8, 4.35, y, 4.0, {...pale, bars: [1.3, 2.7]})] : i === 2 ? [] : [win(3.8, 4.35, y)])]), win(3.8, 5.75, 5.7, 2.15), shop(3.8, 5.75, 0.7, 4.6, 2), span(1.8, 2.8, 0.2, 2.3, {...dark, back: 'greyBrick'})]});
  e.body(e.box(8.65, 9.95, 2.2, 4.2), -9, 20.45, 'brick', {0: [...hi, 5.7].map(y => span(0.25, 1.05, y - 0.3, 2.0, dark))}); for (const y of [5.3, ...hi.map(v => v - 0.4)]) { e.body(e.box(8.66, 9.94, 0.5, 2.3), y - 0.2, y, 'concrete'); e.body(e.box(8.66, 9.94, 0.5, 0.56), y, y + 1.0, 'greyBrick'); }
  at.body([...R([-2494.01, 1207.29], [-2496.73, 1202.87], [-2495.66, 1197.34], [-2488.5, 1198.75], [-2489.35, 1202.5], [-2490.85, 1205.3])], -9, 20.6, 'brick', {1: [...hi.flatMap(y => [win(1.0, 2.0, y), win(3.6, 4.6, y)])], 2: [...hi.flatMap(y => [win(1.2, 2.3, y), win(4.4, 5.5, y)]), shop(1.0, 6.2, 0.6, 3.6, 4)]});
  at.body(R([-2488.45, 1198.85], [-2484.12, 1199.75], [-2484.5, 1203.0], [-2489.2, 1202.35]), -9, 14.8, 'brick', {0: [...[7.0, 9.6, 12.2].map(y => win(1.4, 2.9, y)), shop(0.6, 3.8, 0.6, 3.6, 3)]});
  const s = R([-2445.7, 1209.0], [-2446.2, 1214.9], [-2457.5, 1214.25], [-2460.6, 1220.1], [-2471, 1222.75], [-2481.9, 1220.9], [-2481.58, 1216.84], [-2488.7, 1215.74], [-2485.65, 1213.8], [-2490.8, 1205.35], [-2489.3, 1202.55], [-2484.6, 1203.0]);
  at.body(s, -9, 20.55, 'brick', {5: W.map(y => win(1.2, 2.4, y)).concat([shop(0.6, 3.4, 0.6, 3.6, 3)]), 6: hi.flatMap(y => [win(1.6, 2.7, y), win(4.6, 5.7, y)]).concat([shop(1.0, 6.0, 0.6, 3.6, 4)]), 11: yard(39, [18.75]), 3: yard(10, [8, 11, 14])});
  const a = R([-2484.12, 1200.13], [-2445.29, 1206.08], [-2445.75, 1209.1], [-2484.55, 1203.15]); at.body(a, -9, 18.0, 'brick', {0: [...pairs(39.3, hi.slice(0, 3)), ...pairs(39.3, [5.7]), ...[1.0, 11, 21, 31].map(t => span(t, t + 2.2, 0.0, 2.4, {...dark, back: 'greyBrick', cols: 2}))]});
  for (const [F, l] of [[e.fr([0, 0], [8.7, 0]), 8.7], [at.fr(w0(-2494.01, 1207.29), w0(-2496.73, 1202.87)), 5.19]] as const) slab(b, F.f, l / 2, 4.75, l - 0.04, 0.62, 0.08, 'greyBrick', -0.01); slab(b, e.F.f, 4.35, 18.72, 8.7, 0.3, 0.16, 'concrete', -0.08);
}

