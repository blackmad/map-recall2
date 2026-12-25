/**
 * Schellingwouderdijk, the eastern half: 50 houses in nine models, schellingwouderdijk-9 to -17.
 *  - 9 and 10: two brown-tiled pairs of 1988, two pairs of 1960 with white balconies, a pair with bays under one hipped roof.
 *  - 11 and 12: single houses (a white gable, two villas, 091816, the brick house 161044 with white bands), two red-tiled pairs, a black barn.
 *  - 13 and 14: a white villa behind its terrace wall, the flat-topped terrace of 1927, low brick houses, a white gable with fretted boards.
 *  - 15 to 17: the white-brick row of 1957, the two pointed-arch houses of 2018, the pair with a raised brick middle, and the low row at the end.
 *
 * Heights count from the road, 1 to 1.5 m in the game. Fronts: metre grid over panoramas of 28 June 2021, 11 December 2019, 9 May 2016 and
 * 1 October 2025 (CC BY 4.0). Where the camera stood on the lower road across the grass (114727 to 141238), 1.87 m is taken off; the twin
 * houses 141238 and 095588, seen from both roads, give that number. Ridges: 3DBAG, checked against the photos. Backs are plain.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type Col, type P2} from './modern-front-kit';
import {archHead, box as rect, each, extrude, gableMiddle, paint, pitched, tier, type Light} from './plain-front-kit';
import {body, boards, casing, chimney, steep, v0} from './nieuwendammerdijk-builder';
import {B, cornice, pediment, S, steps} from './nieuwendammerdijk-oost-builder';
import {side, up} from './nieuwendammerdijk-dorp-builder';
import {deep} from './nieuwendammerdijk-begin-builder';
import {banded, dorm, door, part, row, shot, site} from './schellingwouderdijk-kit';

const F: Record<string, [number, number, number, number]> = {
  '085397': [1945.42, 2061.72, 1950.58, 2057.91], '075900': [1950.58, 2057.91, 1955.74, 2054.1], '092762': [1960.14, 2050.86, 1965.29, 2047.06],
  '061618': [1965.29, 2047.07, 1970.44, 2043.27], '114727': [1973.18, 2041.22, 1978.28, 2037.74], '113915': [1978.28, 2037.74, 1983.3, 2034.31],
  '127164': [1986.8, 2032.48, 1991.89, 2029.05], '073572': [1991.89, 2029.05, 1996.96, 2025.63], '141238': [1999.81, 2023.63, 2005.6, 2019.72],
  '095588': [2005.59, 2019.71, 2011.41, 2015.72], '062078': [2019.22, 2014.37, 2027.45, 2008.74], '125207': [2034.34, 2000.72, 2040.18, 1996.73],
  '077759': [2044.78, 1992.9, 2050.79, 1988.8], '091289': [2053.13, 1987.96, 2063.41, 1981.34], '091816': [2076.71, 1976.49, 2081.87, 1973.56],
  '161044': [2080.33, 1969.48, 2088.21, 1965.1], '103862': [2112.84, 1954.33, 2117.87, 1950.87], '096981': [2117.87, 1950.87, 2122.81, 1947.48],
  '086149': [2126.31, 1944.77, 2131.11, 1941.02], '106558': [2131.11, 1941.02, 2135.82, 1937.34], '161617': [2138.74, 1939.12, 2142.92, 1935.3],
  '065694': [2145.87, 1927.66, 2152.64, 1920.65], '156207': [2153.62, 1919.6, 2157.03, 1916.01], '158101': [2157.03, 1916.01, 2160.12, 1912.75],
  '166048': [2160.11, 1912.75, 2163.23, 1909.46], '160229': [2163.23, 1909.46, 2166.32, 1906.2], '165468': [2166.0, 1903.67, 2169.46, 1899.98],
  '157990': [2169.46, 1899.98, 2172.92, 1896.29], '073871': [2174.6, 1894.7, 2179.3, 1890.67], '099143': [2179.29, 1890.66, 2183.99, 1886.63],
  '153408': [2184.84, 1882.9, 2188.97, 1878.88], '124607': [2190.64, 1878.45, 2197.8, 1871.41], '155768': [2197.92, 1870.65, 2205.38, 1863.68],
  '165252': [2220.91, 1847.66, 2224.96, 1843.17], '100827': [2229.49, 1842.48, 2233.42, 1837.67], '113949': [2233.42, 1837.67, 2237.27, 1832.95],
  '129518': [2237.27, 1832.95, 2241.25, 1828.07], '166408': [2248.3, 1826.11, 2251.58, 1820.97], '152389': [2246.66, 1813.72, 2249.44, 1809.54],
  '166284': [2249.44, 1809.54, 2252.22, 1805.35], '246476': [2263.79, 1793.04, 2265.98, 1789.07], '246477': [2265.98, 1789.07, 2268.16, 1785.11],
  '155355': [2271.49, 1778.65, 2275.07, 1773.08], '163483': [2276.57, 1770.99, 2279.6, 1766.37], '161019': [2279.61, 1766.38, 2282.64, 1761.76],
  '158856': [2282.77, 1759.62, 2287.61, 1752.88], '153473': [2286.99, 1753.74, 2291.44, 1747.53], '138246': [2302.38, 1742.8, 2311.35, 1737.0],
  '098614': [2311.35, 1737.0, 2316.58, 1733.61], '107843': [2316.58, 1733.61, 2321.83, 1730.22],
};
const two = {...S, cols: 2} as const, dark = {...B, bars: [1.0]} as const;

export function buildSchellingwouderdijk9(tools: BuildingTools) {
  const b = up(tools, -1.43, 0.9), at = site(F, 1949.721, 2066.102), w = {...S, cols: 3} as const, gable = each([2.5, 6], [1.0, 4.2], {w: 0.9, h: 1.3, ...S});
  for (const [ids, ridge, eave, front, d0, d1, dy, panes] of [
    [['085397', '075900'], 10.0, 3.7, [[1.1, 2.05, 0], [3.6, 6.15, 0], [0.75, 3.4, 1], [4.9, 5.8, 1]], 3.7, 10.0, 4.75, [[3.8, 4.4], [4.5, 6.3], [7.4, 9.1], [9.2, 9.85]]],
    [['092762', '061618'], 9.3, 3.6, [[1.4, 2.4, 0], [3.65, 6.4, 0], [1.0, 3.5, 1], [5.0, 5.9, 1]], 2.9, 9.5, 4.65, [[3.05, 3.7], [3.8, 5.5], [6.9, 8.6], [8.7, 9.3]]],
  ] as [[string, string], number, number, [number, number, 0 | 1][], number, number, number, [number, number][]][]) {
    const p = [shot(), shot(6.4)], v = row(b, at(...ids), 13, {wall: 'brick', y0: eave - 0.3, y1: eave, lid: 'bronze', roof: 'copper', ridge, rd: 10, rear: eave + 0.05, left: gable.slice(0, 2), right: gable.slice(0, 2), front: front.map(([q, r, i]) => p[i].l(q, r, 1.6, 3.3, r - q > 1.5 ? w : S))});
    tier(b, v.G, [[d0, 0.75], [d1, 0.75], [d1, 3], [d0, 3]], dy, dy + 1.75, 'stone', {0: panes.map(([q, r]) => ({t: (q + r) / 2 - d0, y: dy + 0.38, w: r - q, h: 1.15, ...B, sill: false}))}); const m = (panes[1][1] + panes[2][0]) / 2; slab(b, v.F.f, m, dy + 0.38, panes[2][0] - panes[1][1] - 0.1, 1.15, 0.04, 'greyBrick', -0.75); slab(b, v.F.f, (d0 + d1) / 2, dy + 1.76, d1 - d0 + 0.3, 0.15, 0.25, 'stone', -0.79);
    chimney(b, v.G, ids[0] === '085397' ? 5.2 : 0.5, 4.7, ridge - 0.5, 1.3); if (ids[0] !== '085397') chimney(b, v.G, v.L - 0.5, 4.7, ridge - 0.5, 1.3);
  }
}

export function buildSchellingwouderdijk10(tools: BuildingTools) {
  const b = up(tools, -1.6, 0.98), at = site(F, 1979.734, 2045.386);
  for (const [n, ids] of ([['114727', '113915'], ['127164', '073572']] as const).entries()) { // the pairs of 1960 with white balconies
    const [a, c] = at(...ids), L = v0(a, c), p = [shot(), shot(6.12)], v = body(b, a, c, 8.2, 5.65, 'brick', p.flatMap((q, i) => [q.l(1.45, 3.4, 3.4, 5.4, {...S, cols: 3, sill: false}), q.l(4.5, 5.5, 4.25, 5.25, S), q.l(1.1, 3.75, 1.1, 3.0, {...S, at: [1.7]}), q.l(4.55, 5.4, 0.35, 2.65, door(n ? (i ? 'bronze' : 'ochre') : 'bronze', {bars: [1.8]}))]), {left: each([2.5, 5.5], [1.2, 4], {w: 0.9, h: 1.2, ...S}), right: each([2.5, 5.5], [1.2, 4], {w: 0.9, h: 1.2, ...S}), back: each([1.6, 4.6, 7.6, 10.6], [0.8, 3.6], {w: 1.5, h: 1.4, ...two})});
    for (const q of p) { balcony(b, v.F, q.t(1.35), 2.15, 0.75, 3.4, {rail: 'stone', slab: 'stone', slabT: 0.16, railH: 0.95}); for (const s of [4.42, 5.53]) slab(b, v.F.f, q.t(s), 0.02, 0.18, 2.72, 0.12, 'greyBrick'); slab(b, v.F.f, q.t(4.98), 2.75, 1.45, 0.2, 0.3, 'greyBrick'); }
    slab(b, v.F.f, L / 2, 5.52, L + 0.2, 0.26, 0.35, 'stone', -0.04); pitched(b, v.G, [0, L, 0, 8.2], 5.79, {kind: 'pitched', ridge: 8.95, c: 'slate', over: 0.02, hipL: 0.02, hipR: 0.02}, 'brick'); tier(b, v.G, [[0, 0.02], [L, 0.02], [L, 8.2], [0, 8.2]], 5.66, 5.78, 'brick'); for (const t of [0.55, L / 2, L - 0.55]) chimney(b, v.G, t, 3.8, 8.3, 1.4);
  }
  { // the pair with bays under one hipped roof
    const [a, c] = at('141238', '095588', 0.9), L = v0(a, c), p = shot(), q = shot(6.98), u = {...S, bars: [1.0]} as const, v = body(b, a, c, 11, 6.3, 'brick', [p.l(1.85, 2.8, 4.65, 6.0, S), p.l(4.75, 6.4, 4.0, 6.0, {...S, cols: 3, sill: false}), p.l(1.85, 2.8, 1.6, 3.0, u), q.l(1.65, 3.4, 4.0, 6.0, {...S, cols: 3, sill: false}), q.l(5.3, 6.25, 4.65, 6.0, S), q.l(5.3, 6.25, 1.6, 3.0, u)], {left: [span(3, 4, 0.4, 2.7), ...each([7.5], [1.2, 4.2], {w: 1, h: 1.3, ...S})], right: [span(7, 8, 0.4, 2.7), ...each([3.5], [1.2, 4.2], {w: 1, h: 1.3, ...S})], back: each([2, 5, 9, 12], [0.8, 3.9], {w: 1.5, h: 1.5, ...two})});
    for (const m of [p.t(5.55), q.t(2.55)]) { const R: P2[] = [[m - 1.45, -0.01], [m - 0.95, -0.8], [m + 0.95, -0.8], [m + 1.45, -0.01]], o = {...S, sill: false, bars: [1.4]} as const; tier(b, v.G, R, 0, 1.25, 'stone', {}, 'stone'); tier(b, v.G, R, 1.26, 3.6, 'stone', {0: [{t: 0.47, y: 1.4, w: 0.68, h: 2.0, ...o}], 1: [{t: 0.95, y: 1.4, w: 1.72, h: 2.0, ...o}], 2: [{t: 0.47, y: 1.4, w: 0.68, h: 2.0, ...o}]}); balcony(b, v.F, m - 1.0, 2.0, 0.32, 4.0, {rail: 'bronze', slab: 'bronze', slabT: 0.1, railH: 0.85}); }
    for (const [s, e] of [[-0.25, L / 2 - 0.01], [L / 2 + 0.01, L + 0.25]]) slab(b, v.F.f, (s + e) / 2, 6.2, e - s, 0.24, 0.55, 'stone', -0.04); pitched(b, v.G, [0, L, 0, 11], 6.31, {kind: 'pitched', ridge: 9.5, c: 'slate', over: 0.45, hipL: 4, hipR: 4}, 'brick'); tier(b, v.G, [[q.t(2.3), 0.7], [q.t(4.95), 0.7], [q.t(4.95), 3.4], [q.t(2.3), 3.4]], 6.85, 8.35, 'stone', {0: [{t: 0.5, y: 7.2, w: 0.65, h: 0.95, ...S, sill: false}, {t: 1.55, y: 7.2, w: 1.25, h: 0.95, ...two, sill: false}]}); chimney(b, v.G, L / 2, 4.6, 8.9, 1.3, 1); chimney(b, v.G, q.t(1.4), 2.2, 7.4, 1.2);
  }
}
/** A door in a side wall, white frame. */
const span = (q: number, r: number, y: number, top: number): Light => ({t: (q + r) / 2, w: r - q, y, h: top - y, ...S, back: 'bronze', sill: false});

export function buildSchellingwouderdijk11(tools: BuildingTools) {
  const b = up(tools, -1.28, 1.02), at = site(F, 2026.535, 2016.23);
  { // the broad white gable with a long balcony
    const [a, c] = at('062078'), p = shot(), d = 11.2, L = v0(a, c), m = p.t(5.15), e0 = 4.9, e1 = 3.55, ya = 8.45, S0 = [p.l(2.75, 3.6, 4.5, 5.8, B), p.l(3.75, 5.45, 3.75, 5.8, {...B, cols: 2, sill: false}), p.l(5.6, 6.6, 4.5, 5.8, B)], hi = (t: number) => t < m ? e0 + (ya - e0) * t / m : e1 + (ya - e1) * (L - t) / (L - m), q0 = p.t(2.55), q1 = p.t(6.75), k = (q1 - q0) / 2, mm = (q0 + q1) / 2, yt = 5.98;
    const v = body(b, a, c, d, 3.5, 'stone', [p.l(1.5, 2.65, 1.3, 3.0, S), p.l(4.95, 5.95, 0.7, 2.95, door('green')), p.l(7.6, 9.7, 1.8, 2.95, two)], {left: side([3, 7]), right: side([3, 7])}); gableMiddle(b, v.G, {m: mm, k, y0: 3.51, y1: yt, wall: 'stone', lights: S0});
    extrude(b, v.G, [[0, 3.51], [q0 - 0.005, 3.51], [q0 - 0.005, hi(q0)], [0, e0]], 'v', 0, 0.35, 'stone'); extrude(b, v.G, [[q1 + 0.005, 3.51], [L, 3.51], [L, e1], [q1 + 0.005, hi(q1)]], 'v', 0, 0.35, 'stone'); extrude(b, v.G, [[q0, yt + 0.01], [q1, yt + 0.01], [q1, hi(q1)], [m, ya], [q0, hi(q0)]], 'v', 0, 0.35, 'stone'); extrude(b, v.G, [[0, 3.51], [L, 3.51], [L, e1], [m, ya], [0, e0]], 'v', 0.36, d, 'stone');
    for (const [t, y, s] of [[0, e0, -1], [L, e1, 1]] as const) { const g = (ya - y) / Math.abs(m - t), E = t + s * 0.45, yE = y - 0.45 * g; extrude(b, v.G, [[m, ya + 0.02], [m, ya + 0.2], [E, yE + 0.2], [E, yE + 0.02]], 'v', -0.5, d + 0.1, 'slate'); extrude(b, v.G, [[m, ya - 0.16], [m, ya + 0.22], [E, yE + 0.22], [E, yE - 0.16]], 'v', -0.6, -0.505, 'stone'); }
    balcony(b, v.F, 0, p.t(7.2), 1.0, 3.65, {rail: 'green', slab: 'stone', slabT: 0.35, railH: 0.95});
  }
  { // the tan house with a wide dark eave
    const [a, c] = at('125207', '125207', 0.8), L = v0(a, c), p = shot(0.1, 0.97), v = body(b, a, c, 8.6, 6.05, 'ochre', [p.l(1.4, 3.75, 4.15, 5.85, {...S, at: [0.6, 1.5], sill: false}), p.l(4.8, 5.65, 5.15, 5.9, S), p.l(4.8, 5.65, 0.7, 3.2, door('pink', {bars: [2.0]}))], {left: side([3, 6]), right: side([3, 6])});
    tier(b, v.G, [[p.t(0.85), -0.7], [p.t(3.9), -0.7], [p.t(3.9), -0.01], [p.t(0.85), -0.01]], 0, 3.85, 'ochre', {0: [{t: 1.48, y: 1.7, w: 2.8, h: 1.95, ...S, at: [0.6, 2.1]}]}, 'slate'); slab(b, v.F.f, p.t(2.4), 3.86, 3.3, 0.14, 0.95, 'bronze', -0.01); balcony(b, v.F, p.t(0.95), 2.85, 0.75, 4.01, {rail: 'bronze', slab: 'bronze', slabT: 0.05, railH: 1.0});
    slab(b, v.F.f, L / 2, 6.06, L + 1.1, 0.24, 0.65, 'bronze', -0.04); pitched(b, v.G, [0, L, 0, 8.6], 6.06, {kind: 'pitched', ridge: 8.6, c: 'slate', over: 0.5, hipL: 3, hipR: 3}, 'ochre'); chimney(b, v.G, 1.2, 2.6, 7.3, 1.3);
  }
  { // the brick villa with a large shop-wide window
    const [a, c] = at('077759', '077759', 0.6), L = v0(a, c), p = shot(0, 0.98), v = body(b, a, c, 9, 6.35, 'brick', [p.l(1.95, 4.3, 4.65, 6.0, {...two}), p.l(5.6, 6.95, 4.5, 5.7, two), p.l(5.75, 6.7, 1.05, 3.2, door('sandstone'))], {left: side([3, 6]), right: side([3, 6])}); tier(b, v.G, [[p.t(1.45), -0.5], [p.t(4.65), -0.5], [p.t(4.65), -0.01], [p.t(1.45), -0.01]], 0, 3.75, 'brick', {0: [{t: 1.57, y: 1.4, w: 2.9, h: 2.1, ...S, at: [1.45]}]}, 'slate'); slab(b, v.F.f, p.t(3.12), 4.08, 2.3, 0.45, 0.05, 'greyBrick'); steps(b, v.G, p.t(5.5), p.t(6.95), 1.0, 3);
    slab(b, v.F.f, L / 2, 6.36, L + 1.0, 0.3, 0.65, 'bronze', -0.04); pitched(b, v.G, [0, L, 0, 9], 6.36, {kind: 'pitched', ridge: 9.3, c: 'slate', over: 0.5, hipL: 3.2, hipR: 3.2}, 'brick'); for (const t of [1.7, 5.9]) chimney(b, v.G, t, 3.2, 8.2, 1.4);
  }
  { // the wide brick house under a white eave
    const [a, c] = part(at('091289', '091289', 1), 0, 10.7), L = v0(a, c), p = shot(0, 0.98), v = body(b, a, c, 8.2, 6.7, 'brick', [p.l(1.5, 3.8, 4.05, 6.0, {...S, cols: 4, sill: false}), p.l(5.0, 6.55, 4.55, 6.1, {...S, cols: 3}), p.l(7.85, 9.4, 4.55, 6.1, {...S, cols: 3}), p.l(5.0, 5.9, 0.4, 2.7, {...S, back: 'bronze', cols: 2, sill: false}), p.l(6.05, 6.95, 0.5, 2.7, {...S, at: [0.45], bars: [1.5]}), p.l(7.1, 7.95, 0.4, 2.7, {...S, back: 'bronze', cols: 2, sill: false}), p.l(8.9, 10.35, 1.1, 2.75, S)], {left: each([3, 6], [1.2, 4.4], {w: 1, h: 1.3, ...S}), right: each([3, 6], [1.2, 4.4], {w: 1, h: 1.3, ...S})});
    tier(b, v.G, [[0, -1.0], [4.3, -1.0], [4.3, -0.01], [0, -0.01]], 0, 3.9, 'brick', {0: [p.l(0.9, 3.45, 0.95, 3.0, S)]}); balcony(b, v.F, 0.02, 4.26, 1.02, 4.0, {rail: 'stone', slab: 'stone', slabT: 0.09, railH: 1.0}); slab(b, v.F.f, p.t(6.5), 2.85, 3.5, 0.18, 0.12, 'stone'); slab(b, v.F.f, L / 2, 6.71, L + 2.0, 0.3, 1.2, 'stone', -0.04); for (const t of [[-1.0, -0.02], [L + 0.02, L + 1.0]]) v.G.prism(b, [[t[0], 0.05], [t[1], 0.05], [t[1], 8.6], [t[0], 8.6]], 6.71, 7.01, 'stone', 'slate'); pitched(b, v.G, [0, L, 0, 8.2], 6.71, {kind: 'pitched', ridge: 9.9, c: 'slate', over: 0.85, hipL: 4, hipR: 4}, 'brick'); chimney(b, v.G, 4.8, 3.4, 9.4, 1.4);
  }
  { // the narrow brick gable with an eight-sided window
    const [a, c] = at('091816'), p = shot(0, 0.97), v = steep(b, a, c, 9.5, {split: 6.3, eave: 6.4, apex: 8.9, wall: 'brick', roof: 'slate', low: [p.l(1.1, 2.2, 4.55, 5.85, two), p.l(2.6, 3.75, 4.55, 5.85, two), p.l(4.8, 5.65, 5.1, 5.75, S), p.l(1.0, 3.8, 1.4, 3.2, {...S, at: [0.6, 1.9]}), p.l(4.7, 5.6, 0.5, 2.8, door('bronze'))], high: [p.l(3.15, 3.7, 7.1, 7.85, S)], left: side([3, 7]), right: side([3, 7])}); const eight = (k: number, z0: number, z1: number, c: Col) => extrude(b, v.G, Array.from({length: 8}, (_, i): P2 => [p.t(3.42) + 0.45 * k * Math.cos((i + 0.5) * Math.PI / 4), 7.38 + 0.58 * k * Math.sin((i + 0.5) * Math.PI / 4)]), 'v', z0, z1, c); eight(1, -0.05, -0.005, 'stone'); eight(0.72, -0.1, -0.055, 'glass');
  }
  { // the low brick house with white bands and a gabled dormer
    const p = shot(0, 0.96), w = {...S, bars: [1.45]} as const, f = [...[[0.7, 1.85], [2.5, 3.65], [6.1, 7.3], [7.9, 9.0]].map(([q, r]) => p.l(q, r, 1.3, 3.45, w)), p.l(4.4, 5.45, 0.6, 3.45, door('bronze', {bars: [2.2]}))], v = row(b, at('161044'), 8.2, {wall: 'brick', arch: true, y0: 4.15, y1: 4.8, ridge: 7.5, hipL: 3, hipR: 3, front: f}); banded(b, v, f, [1.15, 2.75]); pediment(b, v.G, p.t(4.85), 1.7, 4.85, 6.15, 6.85, [{t: 0.5, y: 5.05, w: 0.66, h: 1.0, ...B, sill: false}, {t: 1.2, y: 5.05, w: 0.66, h: 1.0, ...B, sill: false}]); steps(b, v.G, p.t(4.2), p.t(5.6), 0.5, 2);
  }
}

export function buildSchellingwouderdijk12(tools: BuildingTools) {
  const b = up(tools, -0.88, 0.98), at = site(F, 2117.459, 1955.717);
  for (const ids of [['103862', '096981'], ['086149', '106558']] as const) { // the red-tiled pairs
    const [a, c] = at(...ids), L = v0(a, c), p = shot(), q = shot(6.05), fr = {...two, sill: false} as const, v = body(b, a, c, 7.5, 6.0, 'brick', [p.l(1.6, 3.35, 4.05, 5.9, fr), p.l(4.45, 5.55, 4.4, 5.7, S), p.l(1.4, 3.5, 1.35, 3.0, S), p.l(4.7, 5.55, 0.6, 2.85, door('ochre')), q.l(3.6, 5.2, 4.05, 5.9, fr), q.l(1.35, 2.45, 4.4, 5.7, S), q.l(3.4, 5.5, 1.35, 3.0, S), q.l(1.35, 2.2, 0.6, 2.85, door('ochre'))], {left: each([2.5, 5], [1.2, 4], {w: 0.9, h: 1.2, ...S}), right: each([2.5, 5], [1.2, 4], {w: 0.9, h: 1.2, ...S}), back: each([1.6, 4.4, 7.7, 10.5], [0.8, 3.8], {w: 1.5, h: 1.4, ...two})});
    for (const [m, w] of [[p.t(2.45), 2.35], [q.t(4.45), 2.35]]) slab(b, v.F.f, m, 3.06, w, 0.12, 0.22, 'stone'); for (const m of [p.t(5.12), q.t(1.78)]) { for (const s of [-0.55, 0.55]) slab(b, v.F.f, m + s, 0.02, 0.16, 2.95, 0.08, 'stone'); slab(b, v.F.f, m, 2.98, 1.3, 0.14, 0.16, 'stone'); } for (const m of [p.t(2.48), q.t(4.4)]) balcony(b, v.F, m - 0.8, 1.6, 0.16, 4.05, {rail: 'bronze', slab: 'bronze', slabT: 0.06, railH: 0.8});
    slab(b, v.F.f, L / 2, 5.9, L + 0.3, 0.24, 0.35, 'stone', -0.04); pitched(b, v.G, [0, L, 0, 7.5], 6.01, {kind: 'pitched', ridge: 9.6, c: 'copper', over: 0.25, hipL: 1.8, hipR: 1.8}, 'brick'); for (const [q0, q1] of [[p.t(2.2), p.t(4.95)], [q.t(2.05), q.t(4.8)]]) { const w = q1 - q0, f = tier(b, v.G, [[q0, 0.75], [q1, 0.75], [q1, 3.2], [q0, 3.2]], 6.75, 8.35, 'stone', {0: [{t: 0.75, y: 7.15, w: 1.05, h: 1.05, ...S, sill: false}, {t: 2.0, y: 7.15, w: 1.15, h: 1.05, ...S, sill: false}]})[0]; slab(b, f.f, w / 2, 8.36, w + 0.25, 0.14, 0.25, 'stone', -0.08); } for (const t of [p.t(1.5), q.t(5.0)]) chimney(b, v.G, t, 3.2, 8.2, 1.7);
  }
  { // the low black barn beside the dyke
    const [a, c] = at('161617'), p = shot(), hi = p.l(3.1, 3.95, 1.35, 2.35, S), v = steep(b, a, c, 11, {split: 0.3, eave: 0.4, apex: 3.65, wall: 'green', roof: 'copper', boards: 'stone', low: [], high: [hi], back: []}); casing(b, v.F, [hi]); boards(b, v.F, 0, v.L, 0.45, t => 0.4 + 3.25 * (1 - Math.abs(t - v.L / 2) / (v.L / 2)), [hi], 'greyBrick', 0.3);
  }
}

export function buildSchellingwouderdijk13(tools: BuildingTools) {
  const b = up(tools, -1.87, 1.12), at = site(F, 2160.79, 1935.31);
  { // the white villa behind its terrace
    const [a, c] = at('065694'), p = shot(0, 0.95), L = v0(a, c), v = body(b, a, c, 3.4, 5.6, 'stone', [p.l(1.75, 3.6, 1.05, 4.0, {...B, back: 'bronze', cols: 2, bars: [2.5], sill: false}), p.l(4.6, 6.9, 1.2, 3.9, {...B, cols: 3}), p.l(7.5, 9.6, 1.2, 3.9, {...B, cols: 3})], {back: [], left: [], right: [], strips: [[p.t(1.2) / 2, 0, p.t(1.2) - 0.02, 1.05, 0.06, 'greyBrick'], [(L + p.t(4.2)) / 2, 0, L - p.t(4.2) - 0.02, 1.05, 0.06, 'greyBrick']]});
    slab(b, v.F.f, p.t(2.65), 4.25, 2.9, 0.35, 0.8, 'stone', -0.04); slab(b, v.F.f, p.t(2.65), 4.61, 3.1, 0.12, 0.95, 'stone', -0.04); steps(b, v.G, p.t(1.2), p.t(4.2), 1.05, 5); for (const s of [0.9, 4.15]) slab(b, v.F.f, p.t(s), 3.3, 0.22, 0.55, 0.22, 'bronze', 0.02); slab(b, v.F.f, L / 2, 5.61, L + 0.08, 0.1, 0.12, 'greyBrick', -0.06);
    const u: P2[] = [[0.6, 3.41], [L - 0.6, 3.41], [L - 0.6, 14], [0.6, 14]]; tier(b, v.G, u, -9, 8.4, 'stone', {0: each([1.6, 4.25, 6.9], [6.3], {w: 1.5, h: 1.55, ...two}), 1: each([3, 7], [1.2, 4.3], {w: 1.2, h: 1.7, ...S}), 3: each([3, 7], [1.2, 4.3], {w: 1.2, h: 1.7, ...S})}); tier(b, v.G, [[2, 6], [L - 2, 6], [L - 2, 11], [2, 11]], 8.1, 8.62, 'stone'); v.G.prism(b, [[0.2, 3.0], [L - 0.2, 3.0], [L - 0.2, 14.4], [0.2, 14.4]], 8.41, 8.65, 'stone', 'slate'); pitched(b, v.G, [0.3, L - 0.3, 3.1, 14.3], 8.66, {kind: 'pitched', ridge: 11.4, c: 'copper', over: 0, hipL: 2.4, hipR: 2.4, run: 2.4}, 'stone');
    const m = L / 2 - 0.15, f = tier(b, v.G, [[m - 0.85, 3.2], [m + 0.85, 3.2], [m + 0.85, 6.2], [m - 0.85, 6.2]], 8.75, 11.3, 'stone', {0: [{t: 0.85, y: 9.1, w: 1.0, h: 1.9, ...two, sill: false}]})[0]; slab(b, f.f, 0.85, 11.31, 2.3, 0.2, 0.35, 'stone', -0.1); tier(b, v.G, [[0.05, 14.01], [L - 0.05, 14.01], [L - 0.05, 23], [0.05, 23]], -9, 5.4, 'stone', {2: each([2, 5, 7.7], [0.8], {w: 1.8, h: 2.1, ...two})});
  }
  { // the flat-topped terrace of 1927
    type Q = ReturnType<typeof shot>; const r = {...S, frame: 'pink', bars: [1.25]} as const, k = {...B, bars: [1.25]} as const, w = {...S, bars: [1.25]} as const, H = [['156207', (p: Q) => [p.l(1.2, 2.1, 4.2, 6.1, r), p.l(2.6, 3.7, 4.2, 6.1, r), p.l(4.2, 5.1, 4.2, 6.1, r), p.l(1.25, 2.3, 0.45, 2.7, door('pink', {bars: [1.2]})), p.l(2.7, 4.95, 1.0, 2.9, B)]], ['158101', (p: Q) => [p.l(0.95, 1.8, 4.3, 6.1, k), p.l(2.2, 3.4, 4.3, 6.1, k), p.l(3.75, 4.65, 4.3, 6.1, k), p.l(1.15, 2.05, 1.2, 3.05, k), p.l(2.55, 3.5, 1.2, 3.05, k), p.l(3.75, 4.65, 0.4, 3.05, {...B, back: 'pink', bars: [2.0], sill: false})]],
      ['166048', (p: Q) => [p.l(0.75, 1.6, 4.3, 6.1, w), p.l(2.0, 3.2, 4.3, 6.1, w), p.l(3.65, 4.6, 4.3, 6.1, w), p.l(0.75, 1.55, 0.4, 3.05, door('blue', {bars: [2.0]})), p.l(2.0, 3.0, 0.95, 3.05, w), p.l(3.45, 4.45, 0.95, 3.05, w)]], ['160229', (p: Q) => [p.l(0.8, 1.7, 4.3, 6.1, w), p.l(2.1, 3.25, 4.3, 6.1, {...w, cols: 2}), p.l(3.65, 4.5, 4.3, 6.1, w), p.l(0.85, 3.3, 1.1, 3.1, {...S, cols: 3, bars: [1.5]}), p.l(3.7, 4.6, 0.4, 3.1, door('bronze', {bars: [2.1]}))]]] as const;
    H.forEach(([id, front], i) => { const [a, c] = at(id), L = v0(a, c), v = body(b, a, c, 9.2, 7.0, 'brick', front(shot()), {left: i ? [] : each([3, 6.5], [1.2, 4.3], {w: 0.9, h: 1.4, ...S}), right: i < 3 ? [] : each([3, 6.5], [1.2, 4.3], {w: 0.9, h: 1.4, ...S}), back: each([1.2, 3.3], [0.8, 4.1], {w: 1.2, h: 1.6, ...S})}); slab(b, v.F.f, L / 2, 6.86, L - 0.02, 0.2, 0.1, 'stone', -0.04); for (const t of [0.35, L - 0.35]) extrude(b, v.G, rect(t - 0.33, t + 0.33, 6.75, 7.25), 'v', -0.12, 0.3, i > 1 ? 'stone' : 'brick'); });
  }
  { // the low pair with one dormer over both
    const p = shot(), q = shot(5.06), dr = door('bronze', {bars: [2.1]}), w = {...B, bars: [0.75]} as const; row(b, at('165468', '157990'), 9.5, {wall: 'brick', y0: 3.7, y1: 4.2, ridge: 7.9, rd: 8, rear: 4.4, hipL: 3, hipR: 3, front: [p.l(1.3, 2.4, 1.1, 3.1, w), p.l(3.0, 4.1, 1.1, 3.1, w), p.l(4.7, 5.55, 0.4, 3.1, dr), q.l(0.6, 1.45, 0.4, 3.1, dr), q.l(2.1, 3.2, 1.1, 3.1, w), q.l(3.8, 4.95, 1.1, 3.1, w)], dormers: [{q: 3.6, r: 6.8, y0: 4.3, y1: 6.2, lights: [0, 1, 2, 3].map(i => ({t: 4.05 + i * 0.77, y: 4.6, w: 0.68, h: 1.4, ...B, sill: false}))}]});
  }
}

export function buildSchellingwouderdijk14(tools: BuildingTools) {
  const b = up(tools, -0.71, 1.27), at = site(F, 2180.577, 1897.845);
  { // the large brick pair with four square windows
    const [a, c] = at('073871', '099143'), L = v0(a, c), p = shot(), q = shot(6.19), v = body(b, a, c, 11, 6.2, 'brick', [p.l(1.55, 3.2, 3.5, 5.5, S), p.l(4.0, 5.65, 3.5, 5.5, S), q.l(1.6, 3.25, 3.5, 5.5, S), q.l(4.1, 5.7, 3.5, 5.5, S), p.l(1.1, 2.3, 0.4, 2.65, door('concrete')), p.l(3.2, 5.6, 1.1, 2.65, {...S, cols: 2, bars: [1.15]}), q.l(1.15, 4.0, 1.1, 2.65, {...S, cols: 3, bars: [1.15]}), q.l(4.85, 6.05, 0.4, 2.65, door('concrete'))], {left: each([3, 7], [1.2, 4], {w: 1, h: 1.4, ...S}), right: each([3, 7], [1.2, 4], {w: 1, h: 1.4, ...S}), back: each([2, 5, 8, 11], [0.8, 3.8], {w: 1.7, h: 1.5, ...two})});
    slab(b, v.F.f, L / 2, 6.15, L + 0.3, 0.45, 0.4, 'stone', -0.04); tier(b, v.G, [[0, 0.02], [L, 0.02], [L, 11], [0, 11]], 6.21, 6.55, 'brick'); pitched(b, v.G, [0, L, 0, 11], 6.56, {kind: 'pitched', ridge: 11, c: 'copper', over: 0.1, hipL: 3.6, hipR: 3.6}, 'brick');
  }
  { // the white gable with fretted boards
    const [a, c] = at('153408'), p = shot(0, 0.95), k = {...B, cols: 1, bars: [1.35]} as const, v = steep(b, a, c, 8.1, {split: 2.85, eave: 3.0, apex: 7.3, wall: 'stone', roof: 'slate', low: [p.l(0.9, 1.7, 0.3, 2.6, {...B, back: 'bronze', bars: [1.1], sill: false}), p.l(2.05, 3.05, 0.6, 2.6, k), p.l(3.65, 4.75, 0.6, 2.6, k)], high: [p.l(2.75, 3.85, 3.85, 5.35, B)], left: side([2.5, 5.5]), right: side([2.5, 5.5])}), m = v.L / 2, g = 4.3 / m; deep(b, v.G, m, m, 3.0, 7.3, {out: 0.3, over: 0.25, finial: 1.0}); for (const s of [-1, 1]) for (let i = 1; i < 14; i++) { const t = m + s * i * m / 14, h = 7.3 - Math.abs(t - m) * g; extrude(b, v.G, [[t - 0.07, h - 0.24], [t + 0.07, h - 0.24], [t + 0.07, h - 0.02], [t - 0.07, h - 0.02]], 'v', -0.4, -0.33, 'stone'); }
  }
  const flare = (v: ReturnType<typeof row>, q: number, r: number, y: number) => { v.G.prism(b, [[q - 0.1, -0.25], [r + 0.1, -0.25], [r + 0.1, 2.4], [q - 0.1, 2.4]], y, y + 0.14, 'bronze', 'slate'); v.G.prism(b, [[q - 0.35, -0.5], [r + 0.35, -0.5], [r + 0.35, 2.4], [q - 0.35, 2.4]], y + 0.15, y + 0.32, 'bronze', 'slate'); };
  { // the brick house under a black cornice
    const p = shot(0, 0.97), w = {...S, bars: [1.4]} as const, f = [...[[1.15, 2.35], [2.8, 4.0], [7.0, 8.15], [8.6, 9.75]].map(([q, r]) => p.l(q, r, 1.3, 3.35, w)), p.l(4.95, 5.95, 0.45, 3.3, door('ochre', {bars: [2.2]}))], v = row(b, at('124607'), 8.5, {wall: 'brick', arch: true, y0: 4.05, y1: 4.5, lid: 'bronze', ridge: 8.6, hipL: 3, hipR: 3, front: f, dormers: [{q: p.t(3.5), r: p.t(7.5), y0: 4.55, y1: 6.05, back: 2.4, lights: [[3.62, 4.4], [4.5, 5.4], [5.6, 6.45], [6.55, 7.4]].map(([q, r]) => p.l(q, r, 4.75, 6.0, {...B, sill: false}))}]}); for (const y of [1.15, 2.6]) for (const [q, r] of [[0.05, 0.4], [1.85, 2.0], [3.45, 4.05], [5.35, 6.0], [7.5, 7.6], [9.0, v.L - 0.05]]) if (r - q > 0.2) paint(b, v.F, rect(q, r, y, y + 0.12), 'greyBrick', 0.045); flare(v, p.t(3.5), p.t(7.5), 6.23);
  }
  { // the low house under orange tiles with a wide dormer
    const p = shot(0, 0.98), w = {...S, bars: [1.0]} as const, v = row(b, at('155768'), 7.1, {wall: 'brick', y0: 3.1, y1: 3.4, lid: 'bronze', roof: 'copper', ridge: 6.8, hipL: 3, hipR: 3, front: [p.l(0.85, 1.95, 0.5, 2.8, door('greyBrick', {cols: 2})), ...[[2.6, 3.8], [4.55, 5.75], [6.45, 7.65], [8.6, 9.85]].map(([q, r]) => p.l(q, r, 0.9, 2.75, w))], dormers: [{q: p.t(3.4), r: p.t(7.95), y0: 3.5, y1: 5.45, back: 2.6, lights: [[3.55, 4.55], [4.65, 5.7], [5.8, 6.75], [6.85, 7.8]].map(([q, r]) => p.l(q, r, 4.0, 5.35, {...S, sill: false}))}]}); flare(v, p.t(3.4), p.t(7.95), 5.63);
  }
}

export function buildSchellingwouderdijk15(tools: BuildingTools) {
  const b = up(tools, -0.67, 1.42), at = site(F, 2225.446, 1847.622);
  { // the little brick shop house under a pyramid roof
    const [a, c] = at('165252'), L = v0(a, c), p = shot(0, 0.96), d = 10, v = body(b, a, c, d, 3.55, 'brick', [p.l(1.6, 4.3, 1.1, 3.0, {...B, frame: 'stone', at: [0.65, 1.95], bars: [0.6]}), p.l(5.4, 6.3, 0.45, 2.95, door('bronze', {bars: [2.0]}))], {left: side([3, 6.5]), right: side([3, 6.5])}); for (const [q, r] of [[0.05, 0.9], [3.7, 4.5]]) paint(b, v.F, rect(q, r, 2.35, 2.75), 'greyBrick', 0.045); cornice(b, v.G, L, 3.5, 4.05, 0.42); tier(b, v.G, [[0, 0.02], [L, 0.02], [L, d], [0, d]], 3.56, 3.98, 'brick'); pitched(b, v.G, [0, L, 0, d], 4.0, {kind: 'pitched', ridge: 7.3, c: 'slate', over: 0.03, across: true, hipL: 3.6, hipR: 3.6}, 'brick');
  }
  for (const [i, id] of ['100827', '113949', '129518'].entries()) { // the white-brick row between brown piers
    const [a, c] = at(id), L = v0(a, c), p = shot(0, 0.99), v = body(b, a, c, 8, 6.4, 'stone', [p.l(1.7, 2.45, 4.5, 5.5, B), p.l(3.7, 6.35, 3.75, 5.5, {...B, at: [0.6, 2.05], sill: false}), p.l(1.75, 2.65, 0.5, 2.8, {...B, back: i === 2 ? 'ochre' : 'blue', sill: false}), p.l(3.7, 5.95, 1.1, 2.75, B)], {left: i ? [] : side([2.5, 5.5]), right: i < 2 ? [] : side([2.5, 5.5])}); extrude(b, v.G, rect(0.01, 0.35, 0, 6.38), 'v', -0.55, -0.005, 'brick'); if (i === 2) extrude(b, v.G, rect(L - 0.35, L - 0.01, 0, 6.38), 'v', -0.55, -0.005, 'brick'); slab(b, v.F.f, p.t(3.38), 0.02, 0.1, 6.3, 0.12, 'greyBrick'); balcony(b, v.F, p.t(3.45), L - p.t(3.45) - (i === 2 ? 0.4 : 0.02), 0.52, 3.72, {rail: 'greyBrick', slab: 'greyBrick', slabT: 0.12, railH: 0.95});
    slab(b, v.F.f, L / 2, 6.41, L - 0.01, 0.32, 0.72, 'stone', -0.04); tier(b, v.G, [[0, 0.02], [L, 0.02], [L, 8], [0, 8]], 6.41, 6.72, 'brick'); pitched(b, v.G, [0, L, 0, 8], 6.73, {kind: 'pitched', ridge: 9.7, c: 'slate', over: 0.02, hipL: 0.02, hipR: 0.02}, 'brick'); if (i < 2) { const q = p.t(3.95), f = tier(b, v.G, [[q, 0.55], [q + 2.2, 0.55], [q + 2.2, 3], [q, 3]], 7.0, 8.55, 'stone', {0: [{t: 0.6, y: 7.35, w: 0.85, h: 1.0, ...B, sill: false}, {t: 1.55, y: 7.35, w: 0.85, h: 1.0, ...B, sill: false}]})[0]; slab(b, f.f, 1.1, 8.56, 2.35, 0.1, 0.15, 'stone', -0.05); }
  }
  { // the black timber gable below the dyke
    const [a, c] = at('166408'), p = shot(0, 0.95), hi = p.l(3.05, 4.1, 2.25, 3.4, S), v = steep(b, a, c, 9.5, {split: 1.35, eave: 1.45, apex: 5.0, wall: 'green', roof: 'copper', boards: 'stone', low: [], high: [hi], back: []}), m = v.L / 2; slab(b, v.F.f, m, 0.0, v.L, 1.3, 0.05, 'stone'); casing(b, v.F, [hi]); extrude(b, v.G, [[m - 0.42, 4.25], [m + 0.42, 4.25], [m + 0.42, 5.15], [m + 0.5, 5.2], [m + 0.5, 5.35], [m - 0.5, 5.35], [m - 0.5, 5.2], [m - 0.42, 5.15]], 'v', -0.32, 0.25, 'stone');
  }
  { // the brick pair under a tall cornice
    const p = shot(), q = shot(5.02), w = {...S, bars: [1.4]} as const; row(b, at('152389', '166284'), 8, {wall: 'brick', y0: 3.95, y1: 4.6, ridge: 8.0, hipL: 3, hipR: 3, front: [p.l(0.8, 1.7, 0.35, 3.15, door('ochre', {bars: [2.1]})), p.l(2.3, 3.35, 1.1, 3.1, w), p.l(3.85, 4.9, 1.1, 3.1, w), q.l(1.4, 2.5, 1.1, 3.1, w), q.l(3.05, 4.2, 1.1, 3.1, w), q.l(4.55, 5.5, 0.35, 3.15, door('bronze', {bars: [2.1]}))], dormers: [dorm(p, 3.3, 4.7, 4.65, 5.95, [[3.55, 4.45]], {}), dorm(q, 1.6, 3.0, 4.65, 5.95, [[1.9, 2.75]], {})]});
  }
}

export function buildSchellingwouderdijk16(tools: BuildingTools) {
  const b = up(tools, -0.89, 1.35), at = site(F, 2271.299, 1795.116);
  for (const [i, id] of ['246476', '246477'].entries()) { // the two pointed arches of 2018
    const [a, c] = at(id), L = v0(a, c), d = 17.5, m = i ? L - 2.45 : 2.45, X = (t: number) => i ? L - t : t, fl = (P: P2[]): P2[] => i ? P.slice().reverse() : P, v = body(b, a, c, d, 2.95, 'sandstone', [{t: X(2.45), y: 0.4, w: 2.4, h: 2.35, ...B, cols: 3, sill: false}], {left: i ? [] : side([4, 9, 13]), right: i ? side([4, 9, 13]) : [], back: [{t: L / 2, y: 0.4, w: 2.6, h: 2.3, ...B, cols: 3, sill: false}]}); boards(b, v.F, 0, L, 0.1, () => 2.95, [{t: X(2.45), y: 0.3, w: 2.4, h: 2.45}], 'greyBrick', 0.3);
    // the arch: outer foot low, a steep curve to the point, and a shorter curve down to the valley between the two
    const outer: P2[] = [[0, 2.96], [0.25, 3.85], [0.7, 4.8], [1.3, 5.7], [1.9, 6.35], [2.45, 6.8]], inner: P2[] = [[3.0, 6.35], [3.55, 5.65], [4.05, 4.8], [L, 3.95]], k = 1.1, yt = 5.35, top = (t: number) => { const A = [...outer, ...inner]; for (let n = 1; n < A.length; n++) if (A[n][0] >= t - 1e-9) { const [p, q] = [A[n - 1], A[n]]; return p[1] + (q[1] - p[1]) * (t - p[0]) / (q[0] - p[0]); } return 3.95; }, q0 = 2.45 - k, q1 = 2.45 + k;
    gableMiddle(b, v.G, {m, k, y0: 2.96, y1: yt, wall: 'sandstone', lights: [{t: m, y: 4.05, w: 2.0, h: 1.2, ...B, cols: 3, sill: false}]}); const fw = (P: P2[], z0: number, z1: number, col: Col) => extrude(b, v.G, fl(P.map(([t, y]): P2 => [X(t), y])), 'v', z0, z1, col);
    fw([[0, 2.96], [q0 - 0.005, 2.96], [q0 - 0.005, top(q0)], ...outer.filter(([t]) => t < q0 - 0.05 && t > 0).reverse()], 0, 0.35, 'sandstone'); fw([[q1 + 0.005, 2.96], [L, 2.96], [L, 3.95], ...inner.filter(([t]) => t > q1 + 0.05 && t < L - 0.05).reverse(), [q1 + 0.005, top(q1)]], 0, 0.35, 'sandstone'); fw([[q0, yt + 0.01], [q1, yt + 0.01], [q1, top(q1)], ...inner.filter(([t]) => t < q1 - 0.05).reverse(), [2.45, 6.8], ...outer.filter(([t]) => t > q0 + 0.05 && t < 2.4).reverse(), [q0, top(q0)]], 0, 0.35, 'sandstone');
    fw([[0, 2.96], [L, 2.96], [L, 3.95], ...inner.slice(0, -1).reverse(), ...outer.slice(1).reverse()], 0.36, d, 'slate');
    const E: P2[] = [[-0.38, 2.0], ...outer.slice(1), ...inner]; for (let n = 1; n < E.length; n++) { const [p, q] = [E[n - 1], E[n]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l; fw([[p[0] - nx * 0.28, p[1] - ny * 0.28], [q[0] - nx * 0.28, q[1] - ny * 0.28], [q[0] + nx * 0.12, q[1] + ny * 0.12], [p[0] + nx * 0.12, p[1] + ny * 0.12]], -0.45, -0.05, 'stone'); } fw([[1.9, 5.45], [3.0, 5.45], [2.45, 6.1]], -0.05, -0.005, 'glass'); extrude(b, v.G, rect(m - 0.17, m + 0.17, 6.75, 7.2), 'v', -0.45, 0.2, 'stone');
  }
  { // the pale plastered gable
    const [a, c] = at('155355'), p = shot(-0.1, 0.93), g = {...B, frame: 'greyBrick', bars: [1.35]} as const, v = steep(b, a, c, 14, {split: 2.95, eave: 3.05, apex: 7.0, wall: 'stone', roof: 'slate', low: [p.l(1.45, 2.4, 0.8, 2.6, g), p.l(3.2, 4.2, 0.8, 2.6, g), p.l(5.2, 6.05, 0.3, 2.55, {...B, back: 'bronze', bars: [1.9], sill: false})], high: [p.l(3.3, 4.35, 3.7, 5.4, {...g, cols: 1})], left: side([3, 7]), right: side([3, 7])}); deep(b, v.G, v.L / 2, v.L / 2, 3.05, 7.05, {out: 0.25, over: 0.3});
  }
  { // the brick pair with a raised middle
    const p = shot(), q = shot(5.52), w = {...B, frame: 'stone', bars: [1.4]} as const, f = [p.l(1.2, 2.15, 0.4, 2.95, door('bronze', {bars: [2.0]})), p.l(2.95, 4.0, 0.95, 2.95, w), p.l(4.5, 5.6, 0.95, 2.95, w), q.l(1.4, 4.1, 0.95, 2.85, {...S, at: [1.85]}), q.l(4.8, 5.7, 0.4, 2.95, door('green', {bars: [2.0]}))], v = row(b, at('163483', '161019'), 7.8, {wall: 'red', y0: 3.55, y1: 4.0, roof: 'copper', ridge: 8.2, hipL: 2.6, hipR: 2.6, front: f}); banded(b, v, f.filter((_, i) => i !== 3), [0.8, 2.25]);
    const q0 = 3.65, q1 = 7.3, W = {...B, frame: 'stone', at: [0.5], bars: [1.15]} as const; tier(b, v.G, [[q0, -0.45], [q1, -0.45], [q1, 3.2], [q0, 3.2]], 3.5, 6.35, 'red', {0: [{t: 1.05, y: 4.05, w: 1.0, h: 1.7, ...W}, {t: 2.6, y: 4.05, w: 1.0, h: 1.7, ...W}]}); for (const y of [5.0, 5.75]) for (const [s, e] of [[q0 + 0.04, q0 + 0.48], [q0 + 1.6, q0 + 2.05], [q0 + 3.17, q1 - 0.04]]) extrude(b, v.G, rect(s, e, y, y + 0.14), 'v', -0.49, -0.455, 'stone'); extrude(b, v.G, rect(q0, q1, 6.45, 6.6), 'v', -0.5, -0.1, 'red'); for (let t = q0 + 0.4; t < q1 - 0.2; t += 0.33) extrude(b, v.G, rect(t - 0.08, t + 0.08, 6.355, 6.445), 'v', -0.45, -0.15, 'red'); for (const t of [q0 + 0.2, (q0 + q1) / 2, q1 - 0.2]) extrude(b, v.G, rect(t - 0.2, t + 0.2, 6.36, 7.05), 'v', -0.56, -0.05, 'red'); 
  }
  { // the long low house with timber dormers
    const p = shot(0, 0.95), q = shot(7.25, 0.95), w = {...S, bars: [1.1]} as const, k = {...B, bars: [1.1]} as const; row(b, at('158856', '153473'), 6.8, {wall: 'brick', y0: 2.6, y1: 2.95, ridge: 6.7, hipL: 2.8, hipR: 2.8, front: [p.l(0.85, 1.85, 0.3, 2.6, door('concrete')), p.l(2.8, 4.05, 0.85, 2.55, w), p.l(5.05, 6.3, 0.85, 2.55, w), p.l(7.05, 8.2, 0.85, 2.55, w), q.l(2.55, 3.85, 0.85, 2.55, k), q.l(4.6, 5.9, 0.85, 2.55, k)], dormers: [dorm(p, 3.35, 4.65, 3.75, 5.05, [[3.6, 4.4]], {v: 0.6, back: 1.7, c: 'ochre', lidC: 'stone'}), dorm(p, 6.1, 7.45, 3.75, 5.05, [[6.35, 7.2]], {v: 0.6, back: 1.7, c: 'ochre', lidC: 'stone', pane: {cols: 2}})]});
  }
}

export function buildSchellingwouderdijk17(tools: BuildingTools) {
  const b = up(tools, -1.64, 0.55), at = site(F, 2308.486, 1745.363);
  for (const [ids, front, ds, ridge, ch] of [
    [['138246'], (p: ReturnType<typeof shot>) => [p.l(0.75, 2.3, 0.9, 3.1, {...B, cols: 3, sill: false}), p.l(2.45, 4.75, 1.6, 3.1, {...S, at: [0.7]}), p.l(5.35, 6.2, 0.9, 3.1, S), p.l(6.3, 7.15, 0.9, 3.1, door('bronze')), p.l(7.4, 10.8, 1.6, 3.1, {...S, at: [2.6]})], [[1.85, 4.3], [7.2, 9.6]], 7.6, [5.0, 10.2]],
    [['098614', '107843'], (p: ReturnType<typeof shot>, q: ReturnType<typeof shot>) => [p.l(1.2, 2.1, 0.9, 3.2, S), p.l(2.15, 2.95, 0.9, 3.2, door('pink')), p.l(3.5, 6.5, 1.8, 3.2, {...S, at: [0.7, 2.3]}), q.l(0.8, 1.7, 1.2, 3.2, S), q.l(1.75, 2.6, 0.9, 3.2, door('concrete')), q.l(3.0, 6.55, 1.5, 3.2, {...S, at: [0.7, 1.9]})], [[9.3, 12.05]], 7.9, [1.4, 6.2, 11.4]],
  ] as [string[], (p: ReturnType<typeof shot>, q: ReturnType<typeof shot>) => Light[], [number, number][], number, number[]][]) {
    const f = front(shot(), shot(6.23)), v = row(b, at(ids[0], ids[ids.length - 1]), 8.6, {wall: 'brick', y0: 3.25, y1: 3.55, ridge, front: f, left: ids[0] === '138246' ? side([2.5, 5.5]) : [], right: ids[0] === '138246' ? [] : side([2.5, 5.5]), chimneys: ch.map(t => [t, ridge - 0.4, 1.3])}); for (const l of f) if (l.y > 1.4) slab(b, v.F.f, l.t, l.y - 0.62, l.w, 0.52, 0.04, 'stone');
    for (const [q, r] of ds) { const g = tier(b, v.G, [[q, 0.75], [r, 0.75], [r, 3], [q, 3]], 4.4, 6.25, 'stone', {0: [{t: (r - q) / 4 + 0.05, y: 4.75, w: (r - q) / 2 - 0.25, h: 1.35, ...S, sill: false}, {t: (r - q) * 0.75 - 0.05, y: 4.75, w: (r - q) / 2 - 0.25, h: 1.35, ...S, sill: false}]})[0]; slab(b, g.f, (r - q) / 2, 6.26, r - q + 0.25, 0.15, 0.25, 'stone', -0.08); }
  }
}
