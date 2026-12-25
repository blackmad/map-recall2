/**
 * Four blocks between the Mr. Visserplein and the Weesperplein: flats over shops on the Muiderstraat with a tilted canopy on every roof terrace
 * (1961), the office next to them whose walls are hung with dark roof tiles in a chequered pattern (1991), the office on heavy piers over the pavement
 * of the Weesperstraat (1991), and the homes behind a concrete frame on the Nieuwe Prinsengracht with their tall brick slab on the Weesperstraat (1993).
 *
 * Metres read off grids over the panoramas of 15 and 18 March 2021 and 10 January 2020, CC BY 4.0, scaled on AHN roof heights and the BAG outlines.
 * Guessed: the sides towards the yards.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type P2} from './modern-front-kit';
import {extrude, span, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {streetLine, yard} from './antoniesbreestraat-builder';

const dark = {frame: 'greyBrick', edge: 0.08} as const;

export function buildPleinMuiderstraat(tools: BuildingTools) {
  const b = up(tools, 0.49, 0), O: P2 = [-1723.065, 151.426], w0 = (p: number, q: number): P2 => [p - O[0], q - O[1]], s = streetLine(b, w0(-1770.3, 176.9), w0(-1710.2, 142.9)), F = s.F, D = 9.4, FL = [4.35, 7.3, 10.2], TOP = 13.75;
  const pier = (i: number) => i * 7.95 - 0.02, low: Light[] = [], shops: Light[] = [], pale = {frame: 'stone', edge: 0.1} as const;
  for (let i = 0; i < 8; i++) {
    const t = pier(i);
    shops.push(span(t + 0.4, t + 4.0, 1.1, 1.85, {...pale, cols: 3, shop: true}), span(t + 4.15, t + 5.35, 0.8, 2.15, {...pale, back: 'greyBrick'}), span(t + 5.5, t + 7.65, 1.1, 1.85, {...pale, cols: 2, shop: true}));
    if (i > 3) low.push(span(t + 0.45, t + 3.6, 3.78, 0.34, {...pale, cols: 4, edge: 0.05}));
    for (const y of FL) low.push(span(t + 0.32, t + 3.6, y + 0.8, 1.95, {...pale, at: [1.85, 2.6], sill: 'stone'}), span(t + 3.78, t + 7.6, y + 0.02, 2.55, {...pale, cols: 4, bars: [2.0], depth: 1.4}));
  }
  s.body(s.box(0, 63.6, 0, 17.2), -9, 3.0, 'stone', {0: shops, 2: yard(63.6, [1.2])}); s.body(s.box(0.05, 63.55, D - 0.2, 17.15), 3.0, 4.74, 'stone');
  s.body(s.box(0, 63.6, 0, D), 3.0, TOP, 'brick', {0: low, 2: yard(63.6, [5.2, 8.1, 11.0])});
  slab(b, F.f, 3.9, 3.04, 7.5, 0.5, 0.16, 'stone', -0.01); slab(b, F.f, 23.75, 3.04, 31.7, 0.5, 0.16, 'blue', -0.01); slab(b, F.f, 51.7, 3.04, 23.7, 0.62, 0.16, 'stone', -0.01);
  for (let i = 0; i < 8; i++) {
    const t = pier(i), w = Math.min(7.9, 63.55 - t);
    if (i < 4) slab(b, F.f, t + 4.0, 3.6, 7.5, 0.55, 0.1, 'stone', -0.01); if (i) slab(b, F.f, t, 0, 0.42, TOP, 0.24, 'brick', -0.02);
    for (const y of FL) { slab(b, F.f, t + 1.95, y + 2.8, 3.4, 0.13, 0.12, 'stone', -0.01); slab(b, F.f, t + 6.75, y + 0.06, 1.7, 0.78, 0.08, 'brick', -0.16); slab(b, F.f, t + 6.75, y + 0.84, 1.75, 0.08, 0.12, 'stone', -0.18); slab(b, F.f, t + 5.7, y + 2.62, 3.8, 0.14, 0.1, 'stone', -0.02); }
    for (const y of [...FL, 13.05]) balcony(b, F, t + 3.72, 2.25, 1.15, y + 0.05, {slab: 'stone', slabT: 0.42, railH: 1.0, rail: 'greyBrick'});
    // the roof storey, stepping up and down, and the canopy that tilts over the terrace
    if (i) { s.body(s.box(t + 0.02, t + 4.98, 2.4, D - 0.03), TOP - 0.01, 17.5, 'stone', {0: [span(0.4, 4.6, 14.2, 2.2, {...pale, cols: 4})], 2: yard(4.9, [14.3])}); }
    s.body(s.box(t + 5.0, t + w, 2.45, D - 0.04), TOP - 0.01, 16.42, 'stone', {0: [span(0.2, w - 5.2, 13.85, 2.0, {...pale, cols: 2})], 2: yard(w - 5, [14.2])});
    extrude(b, s.P, [[-0.05, 15.66], [2.0, 14.0], [2.4, 14.0], [2.4, 16.5], [-0.05, 16.5]], 'u', t + 5.5, t + 7.75, 'stone'); extrude(b, s.P, [[0.02, 15.55], [1.9, 14.0], [1.9, 13.93], [-0.02, 15.48]], 'u', t + 5.56, t + 7.69, 'greyBrick');
  }
  slab(b, F.f, 31.8, TOP + 0.01, 63.5, 0.12, 0.27, 'stone', -0.3);
  // the corner on the Nieuwe Herengracht, one floor higher
  const ring: P2[] = [[63.62, 0], [69.0, 0], [71.0, 7.7], [72.7, 14.5], [64.5, 16.7], [63.62, 9.3]], E = s.fr(ring[1], ring[2]), E2 = s.fr(ring[2], ring[3]), FL5 = [...FL, 13.15], fronts = FL5.flatMap(y => [span(0.35, 3.85, y + 0.8, 1.95, {...pale, at: [1.9, 2.75], sill: 'stone'}), span(4.15, 5.1, y + 0.05, 2.5, {...pale, bars: [2.05]})]);
  s.body(ring, -9, 3.0, 'stone', {0: [span(0.4, 4.9, 1.1, 1.85, {...pale, cols: 4, shop: true})], 1: [span(0.4, 3.7, 1.1, 1.85, {...pale, cols: 3, shop: true}), span(4.3, 7.4, 1.1, 1.85, {...pale, cols: 3, shop: true})], 2: [span(0.6, 5.8, 1.1, 1.85, {...pale, cols: 5, shop: true})]});
  s.body(ring, 3.0, 16.0, 'brick', {0: [...fronts, span(0.4, 3.7, 3.78, 0.34, {...pale, cols: 4, edge: 0.05})], 1: FL5.flatMap(y => [span(2.4, 3.3, y + 0.75, 2.0, {...pale, sill: 'stone'}), span(4.0, 7.3, y + 0.02, 2.5, {...pale, cols: 3, bars: [2.0], depth: 1.2})]).concat([span(0.4, 3.7, 3.78, 0.34, {...pale, cols: 4, edge: 0.05})]), 2: FL5.flatMap(y => [span(0.8, 1.8, y + 0.75, 2.0, {...pale, sill: 'stone'}), span(3.6, 6.4, y + 0.8, 1.95, {...pale, cols: 3, sill: 'stone'})]), 3: yard(8.4, [5.2, 8.1, 11.0, 13.9])});
  s.body([[63.42, -0.12], [69.1, -0.12], [71.13, 7.65], [72.85, 14.55], [64.45, 16.85], [63.42, 9.4]], 15.95, 16.55, 'stone', {}, 'slate');
  const K = s.fr([63.62, 0], [69, 0]); for (const y of FL5) { balcony(b, K, 4.05, 1.28, 0.5, y + 0.05, {slab: 'stone', slabT: 0.42, railH: 1.0, rail: 'greyBrick'}); balcony(b, E, 4.0, 2.2, 1.0, y + 0.05, {slab: 'stone', slabT: 0.42, railH: 1.0, rail: 'greyBrick'}); slab(b, E.f, 6.75, y + 0.06, 1.05, 0.78, 0.08, 'brick', -0.16); slab(b, K.f, 2.1, y + 2.8, 3.6, 0.13, 0.12, 'stone', -0.01); }
  for (const [G, l] of [[K, 5.2], [E, 7.8], [E2, 6.9]] as const) slab(b, G.f, l / 2, 3.04, l, 0.62, 0.16, 'stone', -0.01);
}

export function buildPleinPannen(tools: BuildingTools) {
  const b = up(tools, 0.75, 0), O: P2 = [-1782.013, 193.704], w0 = (p: number, q: number): P2 => [p - O[0], q - O[1]], s = streetLine(b, w0(-1806.3, 197.1), w0(-1770.7, 176.9)), TOP = 19.0;
  // every storey is a chequer of white window strips and tile panels: the second and fourth show what the first and third hide
  const LIT = [1, 1, 0, 1, 0, 0, 1, 0], ROWS: [number, number, number, number][] = [[4.78, 5.9, 7.85, 7.95], [8.05, 9.1, 11.05, 11.2], [11.3, 12.3, 14.2, 14.35], [14.6, 15.65, 17.65, 18.75]];
  const panel = (L: number, n: number, k: number, c0: number) => { const p = L / n; return Array.from({length: n}, (_, i) => ({t: (i + 0.5) * p, w: p - 0.09, lit: !!LIT[(i + c0) % 8] === (k % 2 === 1) && i > 0 && i < n - 1})); };
  const lights = (L: number, n: number, c0: number): Light[] => ROWS.flatMap(([, g0, g1], k) => panel(L, n, k, c0).filter(q => q.lit).map(q => span(q.t - q.w / 2 + 0.03, q.t + q.w / 2 - 0.03, g0, g1 - g0, {frame: 'stone', edge: 0.06})));
  const hang = (F: ReturnType<typeof s.fr>, L: number, n: number, c0: number) => {
    ROWS.forEach(([y0, g0, g1, y1], k) => { for (const q of panel(L, n, k, c0)) if (q.lit) { slab(b, F.f, q.t, y0 + 0.02, q.w - 0.04, g0 - y0 - 0.06, 0.05, 'stone', -0.01); if (y1 - g1 > 0.4) slab(b, F.f, q.t, g1 + 0.04, q.w - 0.04, y1 - g1 - 0.08, 0.05, 'stone', -0.01); } else for (let j = 0, m = 5, h = (y1 - y0) / m; j < m; j++) slab(b, F.f, q.t, y0 + j * h + 0.02, q.w, h - 0.09, 0.13, 'red', -0.02); });
    for (const y of [4.62, 7.95, 11.2, 14.42]) slab(b, F.f, L / 2, y, L - 0.02, 0.12, 0.17, 'greyBrick', -0.01); slab(b, F.f, L / 2, TOP - 0.18, L, 0.3, 0.17, 'greyBrick', -0.1);
  };
  const A: P2 = [4.9, 9.3], G = s.fr([0, 0], [40.9, 0]), H = s.fr(A, [0, 0]), LH = 10.5, main: P2[] = [[0, 0], [40.9, 0], [40.9, 8], [18.8, 8], [16.4, 3.4], A];
  const glass = Array.from({length: 15}, (_, i) => i * 2.7).filter(t => ![13.5, 35.1, 37.8].includes(+t.toFixed(1))).map(t => span(t + 0.12, Math.min(t + 2.62, 40.6), 1.85, 2.72, {frame: 'stone', edge: 0.07, cols: 1}));
  s.body(main, -9, 1.75, 'greyBrick'); s.body(main, 1.75, TOP, 'red', {0: [...glass, span(13.65, 16.05, 1.8, 2.75, {frame: 'stone', cols: 2, edge: 0.08}), span(36.0, 37.9, 1.8, 2.75, {frame: 'stone', back: 'stone', cols: 2, edge: 0.06}), ...lights(40.9, 46, 0)], 5: [...[1, 3, 5, 8, 10].map(i => span(i * 0.875 + 0.06, i * 0.875 + 0.82, 1.9, 2.6, {frame: 'greyBrick', edge: 0.06})), ...lights(LH, 12, 2)]});
  hang(G, 40.9, 46, 0); hang(H, LH, 12, 2); slab(b, G.f, 14.85, 0, 2.6, 1.72, 0.12, 'stone', -0.01);
  s.body([[18.8, 7.95], [40.88, 7.95], [40.88, 13.5], [21.7, 13.5]], -9, 12.4, 'red', {2: yard(19, [2.2, 5.6, 9.0])}); s.body([[21.7, 13.4], [40.85, 13.4], [40.85, 17.4], [27, 24.3]], -9, 8.9, 'red', {2: yard(15, [2.2, 5.6])}); s.body(s.box(22, 34, 2.5, 6.5), TOP - 0.05, TOP + 1.2, 'greyBrick', {}, 'slate');
}

export function buildPleinWeesper(tools: BuildingTools) {
  const b = up(tools, 0.81, 0), O: P2 = [-1733.463, -374.352], w0 = (p: number, q: number): P2 => [p - O[0], q - O[1]], s = streetLine(b, w0(-1714.2, -411.3), w0(-1738.5, -342.6)), F = s.F, L = s.L, P = 7.2, TOP = 18.75, ROWS = [8.25, 11.75, 15.25], S = s.fr([0, 3.9], [L, 3.9]);
  const wide = (t0: number, t1: number, y: number): Light => span(t0, t1, y, 1.62, {frame: 'greyBrick', edge: 0.08, at: [(t1 - t0) * 0.42, (t1 - t0) * 0.58], sill: 'stone'}), bays = Array.from({length: 10}, (_, i) => i * P);
  // set-back shop floor of two storeys behind the piers, then three office floors over the pavement
  const under = bays.flatMap(t => [span(t + 1.05, t + 6.95, 0.95, 2.2, {...dark, cols: 5, shop: true}), span(t + 1.05, t + 6.95, 4.45, 1.75, {...dark, cols: 5})]);
  s.body([[0, 3.9], [L, 3.9], [L, 15.3], [33, 15.3], [32.7, 4.9], [0, 4.9]], -9, 6.86, 'brick', {0: under, 2: yard(L - 33, [1.3, 4.4])});
  s.body([[0, 0], [L, 0], [L, 15.3], [33, 15.3], [32.7, 4.35], [0, 4.35]], 6.8, TOP, 'brick', {0: ROWS.flatMap(y => bays.flatMap(t => [wide(t + 0.62, t + 3.25, y), wide(t + 4.25, t + 6.88, y)])).filter(l => l.t + l.w / 2 < L - 0.2), 2: yard(L - 33, ROWS)});
  for (const t of [...bays, 72.0]) { s.body(s.box(t, t + 0.9, 0, 0.95), -9, 6.8, 'brick'); s.body(s.box(t - 0.05, t + 0.95, -0.05, 1.0), -9, 1.15, 'greyBrick'); s.body(s.box(t + 0.05, t + 0.85, 3.5, 4.0), -9, 6.85, 'brick'); }
  slab(b, S.f, L / 2, 3.25, L - 0.1, 1.1, 0.1, 'blue', -0.01); slab(b, F.f, L / 2, TOP - 0.16, L, 0.26, 0.16, 'greyBrick', -0.1); slab(b, F.f, L / 2, 7.0, L - 0.05, 0.08, 0.05, 'greyBrick', -0.01);
  for (const y of ROWS) slab(b, F.f, L / 2, y + 1.78, L - 0.05, 0.07, 0.05, 'greyBrick', -0.01);
  // north end, pulled back from the street, over a blue-grey shop floor
  const ring: P2[] = [[L - 0.02, 3.9], [79.8, 3.9], [80.4, 15.5], [L - 0.02, 16.9]], E = s.fr(ring[0], ring[1]), N = s.fr(ring[1], ring[2]);
  s.body(ring, -9, 6.3, 'blue', {0: [span(0.5, 3.7, 0.9, 2.0, {...dark, cols: 3, shop: true}), span(0.4, 3.9, 4.5, 1.6, {...dark, cols: 4}), span(4.9, 6.6, 4.5, 1.6, {...dark, cols: 2}), span(4.9, 6.6, 0.9, 2.0, {...dark, cols: 2, shop: true})], 1: [[0.5, 3.6], [4.7, 7.5], [8.5, 11.2]].flatMap(([p, q]) => [span(p, q, 0.9, 2.0, {...dark, cols: 3, shop: true}), span(p, q, 4.5, 1.6, {...dark, cols: 4})]), 2: yard(7.4, [1.3])});
  s.body(ring, 6.3, TOP, 'brick', {0: ROWS.map(y => wide(1.1, 3.65, y)), 1: ROWS.flatMap(y => [[1.3, 3.8], [4.8, 7.3], [8.4, 10.9]].map(([p, q]) => wide(p, q, y))), 2: yard(7.4, ROWS)});
  for (const [G, l] of [[E, 6.85], [N, 11.6]] as const) { slab(b, G.f, l / 2, TOP - 0.16, l, 0.26, 0.16, 'greyBrick', -0.1); for (const y of [6.3, ...ROWS.flatMap(v => [v - 0.3, v + 1.78])]) slab(b, G.f, l / 2, y, l - 0.04, 0.08, 0.05, 'greyBrick', -0.01); slab(b, G.f, G === E ? 4.3 : 4.1, 0, 0.7, 6.3, 0.12, 'brick', -0.02); }
  s.body([[48, 9], [72.6, 9], [72.6, 16.6], [66, 16.6], [66, 15.1], [48, 15.1]], TOP - 0.05, 22.2, 'greyBrick', {0: [span(1, 23, 19.6, 1.3, {...dark, cols: 14})]});
}

export function buildPleinRaster(tools: BuildingTools) {
  const b = up(tools, 0.69, 0), O: P2 = [-1776.568, -279.761], w0 = (p: number, q: number): P2 => [p - O[0], q - O[1]], s = streetLine(b, w0(-1801.8, -307.4), w0(-1755.0, -293.6)), M = 4.07, W = 8 * M, V = 0.4, F = s.fr([0, V], [W, V]), BEAM = [5.82, 8.5, 11.15, 13.95];
  // homes in pairs of cells: flush glass in one pair, balconies set back in the next
  const cells: Light[] = []; const front = {frame: 'stone', edge: 0.1} as const;
  for (let i = 0; i < 8; i++) {
    const t = i * M, a = t + 0.2, c = t + M / 2 - 0.16, d = t + M / 2 + 0.16, e = t + M - 0.2;
    if (i % 2) { cells.push(span(a, e, 1.45, 1.45, {...front, cols: 2}), span(a, e, 4.15, 1.5, {...front, cols: 2}), ...([[a, c], [d, e]] as P2[]).flatMap(([p, q]) => [span(p, q, 6.2, 2.2, {...dark, cols: 2}), span(p, q, 8.9, 2.15, {...dark, cols: 2}), span(p, q, 11.55, 2.2, {...front, bars: [1.0]})])); }
    else cells.push(span(a, a + 0.95, 0.85, 2.1, {...dark, back: 'red'}), span(a + 1.2, c, 1.45, 1.4, dark), span(d, d + 0.9, 0.85, 2.1, {...dark, back: 'greyBrick'}), span(d + 1.05, e, 1.45, 1.4, dark), ...([[a, c], [d, e]] as P2[]).flatMap(([p, q]) => [3.35, 6.2, 8.9, 11.55].map(y => span(p, q, y, 2.2, {...dark, cols: 2, depth: 1.15}))));
  }
  s.body(s.box(0, W, V, 10.1), -9, 14.75, 'concrete', {0: cells, 3: []});
  for (let i = 0; i <= 16; i++) slab(b, F.f, Math.min(W - 0.16, Math.max(0.16, i * M / 2)), -9, 0.3, 23.2, V, 'concrete', -0.01);
  for (const y of BEAM) slab(b, F.f, W / 2, y, W, 0.3, V - 0.05, 'concrete', -0.02);
  for (let i = 0; i < 8; i++) { const t = i * M + M / 2; if (i % 2) { slab(b, F.f, t, 3.0, M - 0.35, 1.05, 0.07, 'greyBrick', -0.01); for (const q of [-1, 1]) slab(b, F.f, t + q * M / 4, 11.6, M / 2 - 0.45, 0.95, 0.09, 'stone', -0.06); } else for (const y of [3.35, 6.2, 8.9, 11.55]) for (const q of [-1, 1]) slab(b, F.f, t + q * M / 4, y + 0.02, M / 2 - 0.34, 0.92, 0.05, 'greyBrick', -0.06); }
  // roof storey behind a terrace, one tilted roof per home
  for (let i = 0; i < 8; i++) { const t = i * M, h = i < 3 ? 15.75 : 16.4; s.body(s.box(t, t + M, 2.6, 10), 14.7, h, 'concrete', {0: [span(0.2, M - 0.2, 14.85, h - 15.0, {...dark, cols: 3})], 2: yard(M, [14.85]).map(l => ({...l, h: 0.75}))}); extrude(b, s.P, [[t + 0.02, h + 0.01], [t + M - 0.04, h + 0.01], [t + M - 0.04, h + 0.55], [t + 0.02, h + 0.1]], 'v', 2.2, 10.2, 'greyBrick'); }
  s.body(s.box(0, 41.3, 10, 20.7), -9, 14.1, 'concrete', {2: yard(41, [1.4, 4.2, 6.9, 9.6]).filter(l => l.t > 6)});
  // stair court behind the free-standing end of the frame
  s.body(s.box(W, 41.3, 2.8, 10.1), -9, 14.1, 'greyBrick', {0: [3.35, 6.2, 8.9, 11.55].flatMap(y => [span(0.5, 2.3, y, 2.2, {...dark, cols: 2}), span(2.6, 4.2, y, 2.2, {...dark, cols: 2})]).concat([span(0.6, 2.2, 0.8, 2.1, {...dark, cols: 2})])}); s.body(s.box(37.4, 41.35, 2.5, 6.4), -9, 19.6, 'red'); const C = s.fr([W, 2.8], [41.3, 2.8]);
  for (const y of [3.3, 6.15, 8.85, 11.5]) balcony(b, C, 0.3, 4.2, 1.5, y, {slab: 'concrete', slabT: 0.2, railH: 1.0, rail: 'greyBrick'});
  for (const t of [34.7, 36.8, 38.9, 41.0]) s.body(s.box(t - 0.15, t + 0.15, 0, V), -9, 16.6, 'concrete'); for (const y of [...BEAM, 16.3]) s.body(s.box(W - 0.05, 41.1, 0.04, V - 0.04), y, y + 0.3, 'concrete'); s.body(s.box(W - 0.16, W + 0.14, 0.02, V + 0.02), 14.1, 16.6, 'concrete');
  // the brick slab along the Weesperstraat, standing on piers
  const e = streetLine(b, w0(-1755.0, -293.6), w0(-1767.4, -259.7)), T = 19.55, LE = 36.0, small = (t: number, y: number, w: number): Light => span(t - w / 2, t + w / 2, y, 0.78, {...dark, cols: w > 1 ? 2 : 1, depth: 0.3});
  const six = [9.6, 13.4, 17.2, 21, 24.7, 28.4], side = (i: number) => 7.5 + i * 2.4;
  e.body(e.box(0, LE, 0, 7.2), 7.05, T, 'red', {0: [...[9.2, 11.9, 14.45].flatMap(y => six.map(t => small(t, y, 1.35))), ...[6.4, 10.3, 14.1, 17.9, 25.1].map(t => small(t, 17.1, 0.7))], 1: [0, 1, 2, 3, 4].flatMap(i => [0.3, 2.6, 4.9].map(t => span(t, t + 2.0, side(i), 1.5, dark))), 2: yard(LE, [15.4]), 3: [0, 1, 2, 3, 4].flatMap(i => [span(0.35, 2.9, side(i) + 0.15, 1.35, {...front, cols: 2}), span(3.1, 5.7, side(i) + 0.15, 1.35, {...front, cols: 2})])});
  const bandW: P2[] = [[2.1, 6.4], [6.9, 11.2], [13.3, 18.4], [18.9, 23.6], [25.3, 29.6], [30.2, 34.2]];
  e.body(e.box(0.1, LE - 0.1, 0.45, 7.15), 5.0, 7.1, 'greyBrick', {0: bandW.map(([p, q]) => span(p - 0.1, q - 0.1, 6.1, 0.82, {...front, cols: 3}))}); e.body(e.box(0.15, LE - 0.15, 1.7, 7.1), -9, 5.05, 'stone', {0: bandW.filter((_, i) => i !== 3).map(([p, q]) => span(p + 0.3, q - 0.4, 0.95, 2.6, {...dark, cols: 4, bars: [2.0], shop: true})), 1: yard(5.4, [1.4])});
  for (const [p, q] of [[0, 1.95], [11.4, 13.1], [23.8, 25.1], [34.4, LE]] as P2[]) e.body(e.box(p, q, 0.01, 1.8), -9, 7.08, 'red'); for (const t of [6.65, 18.65, 29.9]) e.body(e.box(t - 0.17, t + 0.17, 0.15, 0.5), -9, 7.08, 'stone');
  for (let i = 0; i < 5; i++) slab(b, e.fr([0, 7.2], [0, 0]).f, 3.0, side(i) - 0.75, 5.6, 0.8, 0.07, 'stone', -0.01); e.body(e.box(14.5, 18.5, 2.5, 6), T - 0.05, 22.3, 'greyBrick', {}, 'slate');
}
