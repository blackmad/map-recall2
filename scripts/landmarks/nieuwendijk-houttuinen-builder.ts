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

export function buildHouttuinenGevelrij(tools: BuildingTools) {
  const b = up(tools, -0.96, 0), O: P2 = [-2884.156, 1644.801], w0 = (p: number, q: number): P2 => [p - O[0], q - O[1]], s = streetLine(b, w0(-2887.77, 1671.34), w0(-2911.9, 1629.21)), at = streetLine(b, [0, 0], [1, 0]), F = s.F, D = 10.8, R = [7.1, 9.8, 12.7];
  const sash = {frame: 'stone', edge: 0.12, sill: 'stone'} as const, tall = (t0: number, t1: number, y: number, h = 1.9): Light => span(t0, t1, y, h, {...sash, bars: [h * 0.8]});
  const houses = [0, 8, 16.05, 24, 32], gaps: P2[] = [[4.85, 8], [12.85, 16.05], [20.8, 24], [28.85, 32], [36.75, 40.15]], W = 4.8, TOP = 18.65;
  // five brick houses with a white cornice and a hoisting beam
  houses.forEach((h, i) => {
    const open = i < 3;
    s.body(s.box(h, h + W, 0, D), open ? 5.7 : -9, TOP, 'brick', {0: [...R.flatMap(y => [tall(0.75, 2.3, y), tall(2.95, 4.5, y)]).map(l => ({...l, t: l.t - 0.2})), span(1.85, 2.95, 16.05, 1.05, {...pale}), ...(i === 3 ? [span(1.4, 2.4, 0.9, 1.3, {...pale}), span(2.8, 3.8, 0.9, 1.3, {...pale})] : i === 4 ? [span(0.5, 4.3, 0.1, 2.9, {...dark, depth: 1.6, back: 'greyBrick'})] : [])], 2: yard(W, R),
      ...(i ? {} : {3: [...R, 16.0].flatMap(y => [tall(6.9, 8.0, y, y > 15 ? 1.25 : 1.9), tall(8.9, 10.0, y, y > 15 ? 1.25 : 1.9)])})});
    slab(b, F.f, h + W / 2, 17.35, W + 0.02, 0.75, 0.12, 'stone', -0.01); slab(b, F.f, h + W / 2, 18.05, W + 0.24, 0.62, 0.42, 'stone', -0.02); for (let k = 0; k < 12; k++) slab(b, F.f, h + 0.25 + k * 0.39, 17.6, 0.16, 0.46, 0.28, 'stone', 0.08);
    s.body(s.box(h + 2.3, h + 2.5, -1.35, 0.6), 18.72, 18.98, 'sandstone'); slab(b, F.f, h + 2.4, 17.1, 1.5, 0.24, 0.2, 'stone', -0.01);
  });
  // between them balconies, closed at the top by a white openwork panel
  gaps.forEach(([p, q], i) => {
    const w = q - p; s.body(s.box(p - 0.1, q + 0.1, 1.5, D - 0.05), i < 3 ? 5.7 : -9, 15.6, 'brick', {0: [6.2, 9.05, 11.85].flatMap(y => [span(0.35, 1.25, y, 2.15, {...pale, bars: [1.5]}), span(1.4, w - 0.3, y + 0.6, 1.55, {...pale, cols: 2})]), 2: yard(w, R)});
    s.body(s.box(p - 0.1, q + 0.1, 0.03, 0.26), 14.55, 15.75, 'stone'); slab(b, F.f, (p + q) / 2, 15.6, w + 0.06, 0.24, 0.16, 'stone', -0.02); for (let k = 0; k < 5; k++) for (const y of [14.8, 15.2]) slab(b, F.f, p + (k + 0.5) * w / 5, y, 0.14, 0.14, 0.05, 'sandstone', -0.04);
    for (const y of [6.15, 9.0, 11.8]) balcony(b, F, p - 0.12, w + 0.24, 1.66, y, {o0: -1.6, slab: 'stone', slabT: 0.2, railH: 0.95, rail: 'stone'});
    if (i > 2) s.body(s.box(p - 0.1, q + 0.1, 0.12, 1.6), -9, 5.8, 'stone', {0: [span(0.35, w - 0.3, 3.3, 2.1, {...pale, cols: 2, bars: [1.5]}), span(0.35, w - 0.3, i === 3 ? 0.9 : 0.1, i === 3 ? 1.3 : 2.7, {...dark, cols: 2})]});
  });
  // the first three stand on white piers over a set-back glass floor
  s.body(s.box(0.05, 24, 2.2, D), -9, 5.72, 'greyBrick', {0: [0.6, 8.3, 16.2].flatMap(t => [span(t, t + 4.4, 0.6, 3.9, {...dark, cols: 3, bars: [2.8], shop: true}), span(t + 4.8, t + 7.3, 0.6, 3.9, {...dark, cols: 2, bars: [2.8], shop: true})]), 3: [span(0.6, 7.6, 1.0, 3.4, {...dark, cols: 5, bars: [2.4], shop: true})]});
  s.body(s.box(-0.04, 24, -0.04, 2.3), 5.25, 5.72, 'stone'); for (const t of [0, 4.6, 8.0, 12.5, 16.05, 20.45, 23.6]) s.body(s.box(t, t + 0.36, 0, 0.4), -9, 5.27, 'stone');
  // white bay windows on the first floor of the fourth and fifth house
  for (const h of [24, 32]) { s.body([[h + 0.5, 0.1], [h + 0.95, -0.7], [h + 3.75, -0.7], [h + 4.2, 0.1]], 3.55, 6.1, 'stone', {1: [span(0.15, 2.65, 4.2, 1.6, {...pale})]}); slab(b, F.f, h + W / 2, 5.9, W, 0.35, 0.12, 'stone', -0.01); slab(b, F.f, h + 0.25, -0.6, 0.4, 6.5, 0.1, 'stone', -0.01); slab(b, F.f, h + W - 0.25, -0.6, 0.4, 6.5, 0.1, 'stone', -0.01); }
  // two narrow houses that keep their old gables
  const six = {frame: 'stone', edge: 0.1, sill: 'stone'} as const, old = [7.45, 10.1, 12.9];
  s.body(s.box(40.15, 44.4, 0.02, D + 2), -9, 16.95, 'brick', {0: [...old.flatMap(y => [span(0.55, 1.85, y, 1.55, {...six, cols: 2, bars: [0.8]}), span(2.35, 3.65, y, 1.55, {...six, cols: 2, bars: [0.8]})]), span(1.25, 2.95, 15.5, 1.05, {...six, cols: 2}), span(0.5, 3.75, 3.5, 2.0, {...pale, cols: 4, bars: [1.0]}), span(0.5, 1.2, 0.1, 2.9, {...pale, bars: [2.0]}), span(1.5, 2.7, 0.1, 2.9, {...dark, cols: 2, bars: [2.2]}), span(3.0, 3.75, 0.1, 2.9, {...pale, bars: [2.0]})], 2: yard(4.2, old)});
  for (const g of [[[41.15, 16.955], [43.45, 16.955], [43.45, 18.0], [43.3, 18.9], [43.0, 19.4], [42.3, 19.7], [41.6, 19.4], [41.3, 18.9], [41.15, 18.0]], [[40.2, 16.955], [41.14, 16.955], [41.14, 17.95], [40.25, 17.5]], [[43.46, 16.955], [44.35, 16.955], [44.3, 17.5], [43.46, 17.95]]] as P2[][]) extrude(b, s.P, g, 'v', 0.02, 0.42, 'brick'); slab(b, F.f, 42.3, 5.75, 4.2, 0.4, 0.14, 'stone', -0.01); s.body(s.box(42.2, 42.4, -1.3, 0.5), 18.1, 18.35, 'sandstone');
  for (const [p, q, y] of [[40.2, 40.85, 17.6], [43.75, 44.35, 17.6], [41.55, 43.05, 19.55]] as const) slab(b, F.f, (p + q) / 2, y, q - p, 0.14, 0.08, 'greyBrick', -0.06);
  s.body(s.box(44.4, 48.5, 0.06, D + 2), -9, 16.0, 'brick', {0: [...old.flatMap(y => [[0.35, 0.95], [1.4, 2.75], [3.15, 3.75]].map(([p, q]) => span(p, q, y, 1.55, {...six, bars: [0.8]}))), span(0.45, 3.65, 3.5, 2.0, {...pale, cols: 4, bars: [1.0]}), span(0.45, 3.65, 0.5, 2.6, {...pale, cols: 4, bars: [0.9, 1.75]})], 2: yard(4, old), 1: yard(12, [7.4, 10.1])});
  for (const g of [[[45.1, 16.005], [47.8, 16.005], [47.8, 17.3], [47.35, 17.75], [45.55, 17.75], [45.1, 17.3]], [[45.55, 17.76], [47.35, 17.76], [47.35, 18.2], [46.45, 18.5], [45.55, 18.2]], [[44.45, 16.005], [45.09, 16.005], [45.09, 16.4], [44.45, 16.4]], [[47.81, 16.005], [48.45, 16.005], [48.45, 16.4], [47.81, 16.4]]] as P2[][]) extrude(b, s.P, g, 'v', 0.06, 0.42, 'brick'); slab(b, F.f, 46.45, 16.2, 1.5, 1.1, 0.06, 'stone', -0.04); slab(b, F.f, 46.45, 16.32, 1.2, 0.86, 0.1, 'frame', -0.04); slab(b, F.f, 46.45, 5.75, 4.05, 0.4, 0.14, 'stone', -0.01); slab(b, F.f, 46.45, 3.05, 3.9, 0.36, 0.12, 'stone', -0.01); s.body(s.box(46.35, 46.55, -1.2, 0.5), 17.5, 17.72, 'sandstone');
  // stair tower at the corner, the block on the Droogbak and the low yard between them
  at.body([w0(-2876.2, 1661.9), w0(-2878.9, 1663.5), w0(-2881.2, 1661.4), w0(-2880, 1657.6), w0(-2877.8, 1658.6)], -9, 20.6, 'brick', {0: [6.2, 9.0, 11.8, 14.6].map(y => span(0.9, 2.2, y, 1.7, {...pale, cols: 2})).concat([span(0.8, 2.3, 1.1, 2.5, {...dark, cols: 2})])});
  const e = streetLine(b, w0(-2855.05, 1645.95), w0(-2874.84, 1664.3)), E = e.F, L = e.L, K = 6.72, x0 = L - 26.9, bays = [1.45, 8.15, 14.8, 21.45].map(t => t + x0), wins = [4.7, 11.35, 18.0, 24.7].map(t => t + x0);
  e.body(e.box(0, L, 0, 9.6), 4.35, 17.5, 'brick', {0: wins.flatMap(t => [[5.9, 1.9], [8.9, 1.9], [12, 1.85]].flatMap(([y, h]) => [span(t - 0.98, t - 0.06, y, h, {...sash, bars: [h * 0.48]}), span(t + 0.06, t + 0.98, y, h, {...sash, bars: [h * 0.48]})]).concat([-1.2, 0, 1.2].map(q => span(t + q - 0.38, t + q + 0.38, 15.45, 0.45, {...pale, cols: 2})))), 2: yard(L, [6.5, 9.5, 12.5, 15]), 3: [span(3.5, 4.6, 6.0, 1.8, {...pale}), span(3.5, 4.6, 9.0, 1.8, {...pale})]});
  slab(b, E.f, L / 2, 17.3, L + 0.1, 0.24, 0.16, 'stone', -0.08); slab(b, E.f, L / 2, 4.2, L, 0.6, 0.14, 'stone', -0.01);
  for (const t of bays) { const foot: P2[] = [[t - 1.3, 0.05], [t - 0.95, -0.75], [t + 0.95, -0.75], [t + 1.3, 0.05]]; e.body(foot, 4.95, 14.7, 'stone', {1: [[5.55, 2.1], [8.6, 2.15], [11.75, 2.3]].map(([y, h]) => span(0.1, 1.8, y, h, {...pale, bars: [h * 0.75]}))}); e.body([[t - 1.38, 0.05], [t - 1.0, -0.83], [t + 1.0, -0.83], [t + 1.38, 0.05]], 14.7, 14.95, 'stone', {}, 'slate'); }
  e.body(e.box(0.08, L - 0.08, 0.75, 9.5), -9, 4.4, 'greyBrick', {0: [0, 1, 2, 3].flatMap(i => [span(x0 + 0.35 + i * K, x0 + 3.05 + i * K, 1.35, 2.75, {...dark, cols: 3, bars: [2.2], shop: i > 0}), span(x0 + 3.55 + i * K, x0 + 6.4 + i * K, 1.35, 2.75, {...dark, cols: 3, bars: [2.2], shop: true})]).filter(l => l.t - l.w / 2 > 0.15 && l.t + l.w / 2 < L - 0.2)});
  for (let i = 0; i <= 8; i++) { const t = Math.min(L - 0.3, Math.max(0.05, x0 + 0.1 + i * K / 2)); e.body(e.box(t, t + 0.3, 0.02, 0.8), -9, 4.3, 'stone'); }
  for (const t of [3.9, 9.8, 16.6, 22.5]) e.body(e.box(t, t + 0.7, 1.5, 2.6), 17.45, 18.9, 'brick', {}, 'slate');
  at.body([w0(-2893.4, 1639.4), w0(-2875.71, 1623.32), w0(-2861.4, 1638.7), w0(-2880.2, 1656.2), w0(-2884.8, 1655.2)], -9, 5.9, 'greyBrick', {0: yard(23.9, [2.2])}); at.body([w0(-2900.9, 1622.95), w0(-2894.22, 1619.0), w0(-2887.23, 1626.05), w0(-2896.0, 1634.3)], -9, 6.4, 'greyBrick', {1: yard(9.9, [1.5])});
}
