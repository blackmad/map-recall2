/**
 * Schellingwouderdijk in Amsterdam-Noord, the western half: 59 low dyke houses in eight models, schellingwouderdijk-1 (west) to -8.
 *  - 1 and 2: a pair of 1933 with bays, six mirrored pairs with a white kinked gable, the white pair with a dormer over both, a brick pair.
 *  - 3 and 4: brick pairs under one cornice, the terrace of four with white bands, the high brick gable 109592.
 *  - 5 and 6: painted fronts (white, red), the terrace with scrolled dormers, a white timber gable, two low houses under red tiles.
 *  - 7 and 8: the two-storey terrace, the house with the green gabled dormer, white timber fronts, and 157320 with its stepped brick dormer.
 *
 * The road lies 0.9 to 1.1 m above NAP, the ground at each model's first house up to 1.7 m lower: `up` lifts the model and every house stands
 * on a cellar. Fronts: metre grid over panoramas of 1 October 2025, behind trees 28 June 2021 (CC BY 4.0). Ridges: 3DBAG. Backs are plain.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type Col} from './modern-front-kit';
import {archHead, each, extrude, pitched, tier, type Light} from './plain-front-kit';
import {body, chimney, steep, v0} from './nieuwendammerdijk-builder';
import {B, S, steps} from './nieuwendammerdijk-oost-builder';
import {side, up} from './nieuwendammerdijk-dorp-builder';
import {banded, dorm, door, kink, row, shot, site, verges, type Dormer} from './schellingwouderdijk-kit';

export const F: Record<string, [number, number, number, number]> = {
  '111503': [1515.41, 2219.06, 1520.49, 2219.02], '083833': [1520.48, 2218.52, 1526.49, 2218.46], '159680': [1527.43, 2217.01, 1532.95, 2216.87],
  '163442': [1532.95, 2216.87, 1538.48, 2216.73], '165863': [1540.44, 2216.63, 1545.99, 2216.35], '152820': [1545.99, 2216.34, 1551.54, 2216.06],
  '153005': [1553.47, 2215.97, 1559.0, 2215.76], '155987': [1559.0, 2215.76, 1564.56, 2215.55], '162360': [1566.42, 2215.54, 1571.5, 2215.25],
  '162356': [1571.51, 2215.29, 1576.5, 2215.01], '164870': [1578.44, 2214.46, 1583.42, 2214.15], '167380': [1583.42, 2214.15, 1588.53, 2213.83],
  '162563': [1590.46, 2213.71, 1595.53, 2213.14], '165266': [1595.53, 2213.14, 1600.49, 2212.58], '158198': [1602.3, 2212.42, 1608.95, 2211.53],
  '163059': [1608.95, 2211.53, 1615.4, 2210.67], '159655': [1620.6, 2209.97, 1627.09, 2208.98], '162523': [1628.9, 2208.51, 1635.34, 2207.61],
  '164415': [1635.34, 2207.61, 1641.2, 2206.79], '158818': [1642.96, 2206.61, 1648.85, 2205.79], '162491': [1648.85, 2205.79, 1654.89, 2204.95],
  '159435': [1657.14, 2204.64, 1662.63, 2203.9], '158165': [1662.63, 2203.9, 1668.14, 2203.15], '160207': [1669.86, 2202.94, 1675.39, 2201.95],
  '163675': [1675.39, 2201.95, 1680.71, 2201.0], '156457': [1680.71, 2201.0, 1686.06, 2200.04], '166146': [1686.06, 2200.04, 1691.63, 2199.04],
  '163939': [1702.49, 2196.33, 1713.49, 2192.33], '109592': [1716.49, 2194.61, 1722.42, 2192.07], '153382': [1724.63, 2187.73, 1729.32, 2185.69],
  '155886': [1729.32, 2185.69, 1734.04, 2183.63], '153616': [1736.03, 2182.53, 1743.15, 2179.07], '160314': [1744.21, 2178.69, 1754.71, 2173.46],
  '159665': [1756.74, 2172.49, 1762.46, 2169.68], '153653': [1762.46, 2169.68, 1768.18, 2166.87], '154238': [1769.29, 2166.42, 1773.97, 2164.13],
  '162207': [1773.97, 2164.13, 1778.27, 2162.03], '156692': [1778.27, 2162.03, 1782.92, 2159.75], '158111': [1783.9, 2159.24, 1788.89, 2156.66],
  '163601': [1788.89, 2156.66, 1793.84, 2154.09], '160558': [1795.03, 2153.68, 1799.87, 2151.23], '153558': [1801.04, 2150.69, 1807.55, 2147.27],
  '163908': [1808.92, 2146.54, 1814.48, 2143.36], '161933': [1814.48, 2143.36, 1821.31, 2139.45], '157965': [1822.29, 2138.92, 1833.15, 2132.65],
  '082762': [1836.03, 2132.44, 1841.28, 2129.24], '076953': [1841.28, 2129.24, 1846.34, 2126.15], '061227': [1846.34, 2126.15, 1851.52, 2122.99],
  '133978': [1851.52, 2122.99, 1856.78, 2119.78], '157778': [1857.28, 2118.12, 1867.73, 2111.24], '164052': [1871.65, 2108.48, 1880.5, 2102.54],
  '160575': [1881.63, 2101.82, 1888.6, 2097.28], '156984': [1890.0, 2097.67, 1898.73, 2092.04], '166657': [1899.0, 2090.58, 1903.66, 2087.33],
  '158965': [1904.83, 2086.56, 1910.04, 2082.98], '153703': [1915.79, 2082.22, 1921.14, 2078.48], '084040': [1922.84, 2077.31, 1927.81, 2073.95],
  '148019': [1927.81, 2073.95, 1932.74, 2070.62], '157320': [1933.87, 2069.95, 1942.12, 2064.14],
};
const two = {...S, cols: 2} as const, sash = {...S, bars: [1.0]} as const, dark = {...B, bars: [1.0]} as const;
type P = ReturnType<typeof shot>;
export function buildSchellingwouderdijk1(tools: BuildingTools) {
  const b = up(tools, -0.43, 0.84), at = site(F, 1517.313, 2220.693);
  { // the pair of 1933 with its bays
    const [a, c] = [at('111503', '111503', 0.05)[0], at('083833', '083833', -0.5)[1]], L = v0(a, c), p = shot(), q = shot(5.08);
    const v = body(b, a, c, 8.7, 6.15, 'brick', [p.l(1.5, 3.3, 3.95, 5.9, {...S, cols: 4, sill: false}), p.l(4.5, 5.5, 4.85, 5.9, S), q.l(1.45, 2.45, 4.8, 5.9, S), q.l(3.7, 5.3, 3.95, 5.9, {...S, cols: 4, sill: false}), p.l(4.6, 5.5, 0.4, 3.05, door('ochre', {bars: [2.1]})), p.l(5.65, 6.1, 1.0, 3.05, S), q.l(1.1, 1.4, 1.0, 3.05, S), q.l(1.5, 2.45, 0.4, 3.05, door('bronze', {bars: [2.1]}))], {left: each([2.5, 6], [1.2, 4.3], {w: 1, h: 1.3, ...S}), right: each([2.5, 6], [1.2, 4.3], {w: 1, h: 1.3, ...S})});
    for (const [m, w] of [[p.t(2.3), 2.5], [q.t(4.5), 2.4]]) { tier(b, v.G, [[m - w / 2, -0.5], [m + w / 2, -0.5], [m + w / 2, -0.01], [m - w / 2, -0.01]], 0, 1.6, 'brick', {}, 'stone'); tier(b, v.G, [[m - w / 2, -0.5], [m + w / 2, -0.5], [m + w / 2, -0.01], [m - w / 2, -0.01]], 1.61, 3.85, 'stone', {0: [{t: w / 2, y: 1.75, w: w - 0.2, h: 1.85, ...S, sill: false, cols: 3, bars: [1.35]}]}); balcony(b, v.F, m - w / 2 + 0.05, w - 0.1, 0.45, 3.95, {rail: 'bronze', slab: 'stone', slabT: 0.1, railH: 0.9}); }
    slab(b, v.F.f, (p.t(4.4) + q.t(2.6)) / 2, 3.12, q.t(2.6) - p.t(4.4), 0.12, 0.5, 'stone'); slab(b, v.F.f, L / 2, 6.0, L + 0.3, 0.24, 0.45, 'stone', -0.04); pitched(b, v.G, [0, L, 0, 8.7], 6.16, {kind: 'pitched', ridge: 10.0, c: 'copper', over: 0.35}, 'brick'); chimney(b, v.G, L - 1.2, 4, 9.0, 1.6);
  }
  { // the white pair between brick piers
    const l = at('159680'), r = at('163442'), p = shot(), low = {...S, frame: 'bronze', cols: 1} as const;
    const x = kink(b, l, 8.3, {party: 'right', wall: 'stone', split: 3.95, knee: 0.75, yk: 5.9, apex: 4.2, ya: 6.6, low: [p.l(1.65, 3.65, 1.15, 2.75, low), p.l(5.05, 5.65, 0.4, 2.7, door('green'))], high: [p.l(1.95, 3.3, 4.2, 5.4, two), p.l(5.15, 5.65, 4.2, 5.4, S)]}), y = kink(b, r, 8.3, {party: 'left', wall: 'stone', split: 3.95, knee: 4.8, yk: 5.9, apex: 1.0, ya: 6.6, low: [p.l(0.75, 1.2, 0.4, 2.7, door('green')), p.l(2.6, 4.75, 1.0, 2.75, low)], high: [p.l(0.75, 1.2, 4.15, 5.4, S), p.l(3.05, 4.45, 4.1, 5.4, two)]});
    for (const [v, m, h] of [[x, 0.17, 4.7], [x, 4.2, 6.95], [y, 1.0, 6.95], [y, 5.35, 4.75]] as const) { extrude(b, v.G, [[m - 0.27, -0.01], [m + 0.27, -0.01], [m + 0.27, h], [m - 0.27, h]], 'v', -0.42, -0.005, 'red'); extrude(b, v.G, [[m - 0.32, h + 0.01], [m + 0.32, h + 0.01], [m + 0.32, h + 0.13], [m - 0.32, h + 0.13]], 'v', -0.48, 0.05, 'stone'); }
    for (const [v, q, e] of [[x, 4.5, x.L], [y, 0, 0.7]] as const) { slab(b, v.F.f, (q + e) / 2, 6.36, e - q, 0.09, 0.12, 'stone', -0.02); for (let t = q + 0.1; t < e; t += 0.21) slab(b, v.F.f, t, 5.95, 0.09, 0.4, 0.1, 'stone'); }
  }
  { // the white pair with green frames
    const l = at('165863'), r = at('152820'), p = shot(), g = {frame: 'green', edge: 0.09, sill: 'green', bars: [1.25]} as const, hi = {frame: 'green', edge: 0.09, sill: 'green', at: [0.5, 1.45], bars: [1.15]} as const;
    const x = kink(b, l, 7.3, {party: 'right', wall: 'stone', arch: true, split: 3.35, knee: 1.0, yk: 5.85, apex: 3.1, ya: 6.55, low: [p.l(1.35, 2.35, 1.0, 2.75, g), p.l(3.1, 4.05, 1.0, 2.75, g), p.l(4.95, 5.9, 0.3, 2.75, {frame: 'green', back: 'green', bars: [2.0], sill: false})], high: [p.l(2.6, 4.55, 3.55, 5.2, hi)]});
    const y = kink(b, r, 7.3, {party: 'left', wall: 'stone', arch: true, split: 3.35, knee: 4.5, yk: 5.85, apex: 2.45, ya: 6.55, low: [p.l(0.7, 1.5, 0.3, 2.75, {frame: 'green', back: 'stone', bars: [2.0], sill: false}), p.l(2.45, 3.4, 1.0, 2.75, g), p.l(4.05, 5.1, 1.0, 2.75, g)], high: [p.l(2.05, 3.95, 3.5, 5.2, hi)]});
    for (const [v, q, e] of [[x, 2.6, 4.55], [y, 2.05, 3.95]] as const) archHead(b, v.F, (p.t(q) + p.t(e)) / 2, e - q, 5.2, 0.6, 'stone', 0.012);
  }
  { // the white pair with blue frames
    const l = at('153005'), r = at('155987'), p = shot(), g = {frame: 'blue', edge: 0.09, sill: 'blue', bars: [1.25]} as const, hi = {frame: 'blue', edge: 0.09, sill: 'blue', at: [0.5, 1.5], bars: [1.2]} as const, dr = {frame: 'blue', back: 'blue', bars: [2.05], sill: false} as const;
    kink(b, l, 7.3, {party: 'right', wall: 'stone', arch: true, board: 'greyBrick', split: 3.35, knee: 0.75, yk: 5.85, apex: 2.85, ya: 6.6, low: [p.l(1.5, 2.45, 1.0, 2.75, g), p.l(2.95, 3.9, 1.0, 2.75, g), p.l(4.95, 5.8, 0.3, 2.75, dr)], high: [p.l(2.4, 4.4, 3.55, 5.3, hi)]}); kink(b, r, 7.3, {party: 'left', wall: 'stone', arch: true, split: 3.35, knee: 4.85, yk: 5.85, apex: 2.3, ya: 6.6, low: [p.l(0.68, 1.45, 0.3, 2.75, dr), p.l(2.4, 3.4, 1.0, 2.75, g), p.l(4.0, 5.0, 1.0, 2.75, g)], high: [p.l(1.75, 3.9, 3.55, 5.3, hi)]});
  }
}

export function buildSchellingwouderdijk2(tools: BuildingTools) {
  const b = up(tools, -1.27, 0.88), at = site(F, 1569.162, 2218.757);
  { // the white pair under a dark round edge
    const l = at('162360'), r = at('162356'), p = shot(), hi = {...B, cols: 2, bars: [0.95]} as const;
    kink(b, l, 6.7, {party: 'right', wall: 'stone', arch: true, board: 'bronze', split: 3.2, knee: 1.05, yk: 5.5, apex: 3.1, ya: 6.25, low: [p.l(0.75, 1.65, 0.3, 2.7, {...B, back: 'green', sill: false, bars: [2.0]}), p.l(2.35, 3.2, 0.9, 2.65, dark), p.l(3.85, 4.8, 0.9, 2.65, dark)], high: [p.l(3.15, 4.1, 3.5, 5.2, hi)]});
    const v = kink(b, r, 7.5, {party: 'left', wall: 'stone', arch: true, board: 'bronze', split: 3.2, knee: 3.95, yk: 5.5, apex: 1.8, ya: 6.25, low: [p.l(0.95, 2.0, 0.8, 2.65, dark), p.l(2.6, 3.6, 0.8, 2.65, dark), p.l(4.2, 5.1, 0.3, 2.85, {...S, back: 'bronze', sill: false, bars: [2.05]})], high: [p.l(1.85, 2.85, 3.5, 5.2, hi)]}); tier(b, v.G, [[0.05, 7.51], [v.L - 0.05, 7.51], [v.L - 0.05, 11.5], [0.05, 11.5]], 0, 3.1, 'stone', {2: [{t: 2.4, y: 0.4, w: 2.4, h: 2.1, ...S, cols: 3}]});
  }
  { // the white pair with fretted black boards
    const l = at('164870'), r = at('167380'), p = shot(), hi = {...B, cols: 2, bars: [0.65]} as const, dr = {...B, back: 'blue', sill: false, bars: [2.0]} as const;
    const x = kink(b, l, 7.1, {party: 'right', wall: 'stone', arch: true, board: 'bronze', split: 2.98, knee: 0.75, yk: 5.3, apex: 3.0, ya: 6.75, low: [p.l(0.65, 1.55, 0.3, 2.65, dr), p.l(2.2, 3.25, 0.75, 2.65, dark), p.l(3.85, 4.85, 0.75, 2.65, dark)], high: [p.l(3.0, 4.2, 3.15, 4.95, hi)]}), y = kink(b, r, 7.1, {party: 'left', wall: 'stone', arch: true, board: 'bronze', split: 2.98, knee: 4.35, yk: 5.3, apex: 1.5, ya: 6.75, low: [p.l(1.0, 2.0, 0.75, 2.65, dark), p.l(2.8, 3.8, 0.75, 2.65, dark), p.l(4.2, 5.25, 0.3, 2.65, dr)], high: [p.l(1.85, 3.05, 3.15, 4.95, hi)]});
    for (const v of [x, y]) for (let t = 0.12; t < v.L - 0.1; t += 0.24) { const h = v.top(t); extrude(b, v.G, [[t - 0.06, h - 0.3], [t + 0.06, h - 0.3], [t + 0.06, h - 0.02], [t - 0.06, h - 0.02]], 'v', -0.26, -0.2, 'bronze'); } for (const [v, m] of [[x, 3.0], [y, 1.5]] as const) extrude(b, v.G, [[m - 0.05, 6.8], [m + 0.05, 6.8], [m + 0.02, 7.5], [m - 0.02, 7.5]], 'v', -0.26, -0.16, 'bronze');
  }
  { // the white pair with one wide dormer over both doors
    const p = shot(), q = shot(5.08), pane = {...B, bars: [0.5, 0.95]} as const, w = {...B, cols: 3, bars: [0.6, 1.2], bar: 0.04} as const, dr = {...B, back: 'green', sill: false, bars: [2.05]} as const;
    const v = row(b, at('162563', '165266'), 8.4, {wall: 'stone', y0: 3.35, y1: 3.95, lid: 'bronze', ridge: 8.2, hipL: 3.6, hipR: 3.6, front: [p.l(1.15, 2.15, 1.05, 2.9, w), p.l(2.75, 3.65, 1.05, 2.9, w), p.l(4.45, 5.3, 0.3, 2.65, dr), p.l(5.55, 6.35, 0.3, 2.65, dr), q.l(2.1, 3.15, 1.05, 2.9, dark), q.l(3.75, 4.75, 1.05, 2.9, dark)], arch: false,
      dormers: [{q: 2.2, r: 7.6, y0: 4.0, y1: 5.5, back: 3, lights: [...[[3.15, 3.8], [3.9, 4.5], [4.6, 5.2]].map(([s, e]) => p.l(s, e, 4.3, 5.35, {...pane, sill: false, cols: 2, bar: 0.04})), ...[[0.55, 1.2], [1.35, 2.0], [2.15, 2.85]].map(([s, e]) => q.l(s, e, 4.3, 5.35, {...B, sill: false}))]}]});
    slab(b, v.F.f, 5.0, 2.78, 2.7, 0.12, 0.7, 'bronze'); for (const t of [3.75, 6.25]) extrude(b, v.G, [[-0.55, 2.76], [-0.02, 2.76], [-0.02, 2.2], [-0.1, 2.25], [-0.3, 2.55]], 'u', t - 0.06, t + 0.06, 'red'); for (const t of [3.72, 4.83, 5.92]) slab(b, v.F.f, t, 0.02, 0.1, 2.72, 0.1, 'red');
  }
  { // the brown brick pair with steep dark tiles
    const p = shot(), q = shot(6.65), w = {...S, sill: 'bronze'} as const; row(b, at('158198', '163059'), 7, {wall: 'brick', y0: 3.45, y1: 3.85, ridge: 7.0, run: 2.2, hipL: 2.0, hipR: 2.0, front: [p.l(0.65, 1.55, 0.4, 2.95, door('blue', {bars: [2.05]})), p.l(2.7, 3.95, 1.0, 2.75, w), p.l(5.05, 6.35, 1.0, 2.75, w), q.l(1.0, 2.3, 1.0, 2.75, w), q.l(3.35, 4.55, 1.0, 2.75, w), q.l(5.6, 6.6, 0.4, 2.95, door('blue', {bars: [2.05]}))],
      dormers: [dorm(p, 2.8, 4.2, 3.9, 5.75, [[3.0, 4.05]], {back: 2, pane: {cols: 2, bars: [0.95]}}), dorm(p, 6.35, 8.35, 4.3, 5.2, [[6.6, 7.05], [7.7, 8.15]], {v: 0.35, back: 1.5, up: 0.15}), dorm(q, 3.3, 4.75, 3.9, 5.7, [[3.55, 4.45]], {back: 2, pane: {bars: [0.9]}})]});
  }
}

export function buildSchellingwouderdijk3(tools: BuildingTools) {
  const b = up(tools, -1.73, 0.88), at = site(F, 1625.081, 2215.211);
  { // the white gable with wine-red boards
    const [a, c] = at('159655'), p = shot(0, 0.97), w = {frame: 'pink', edge: 0.1, sill: 'pink'} as const, low = [p.l(1.6, 2.65, 1.1, 3.15, {...w, bars: [1.45]}), p.l(3.85, 5.4, 1.1, 3.15, {...w, bars: [1.45]}), p.l(5.85, 6.75, 0.3, 3.15, {...w, back: 'bronze', bars: [2.1], sill: false})];
    const v = steep(b, a, c, 9, {split: 4.0, eave: 4.6, apex: 8.6, wall: 'stone', roof: 'slate', low, high: [p.l(2.3, 3.3, 4.35, 5.75, {...w, cols: 2, bars: [1.0]}), p.l(4.0, 5.0, 4.35, 5.75, {...w, cols: 2, bars: [1.0]})], left: side([2.5, 6]), right: side([2.5, 6])}), m = v.L / 2; for (const l of low) archHead(b, v.F, l.t, l.w, l.y + l.h, 0.1, 'stone', 0.012);
    for (const z of [-1, 1]) { const E = m + z * (m + 0.45), s = 4.0 / m, e = 4.6 - 0.45 * s; extrude(b, v.G, [[E, e - 0.1], [m, 8.5], [m, 8.84], [E, e + 0.24]], 'v', -0.68, -0.56, 'pink'); extrude(b, v.G, [[E, e + 0.08], [m, 8.68], [m, 8.8], [E, e + 0.2]], 'v', -0.555, -0.205, 'slate'); for (const k of [0.25, 0.65]) extrude(b, v.G, [[E + (m - E) * k - 0.06, e + (8.5 - e) * k - 0.12], [E + (m - E) * k + 0.06, e + (8.5 - e) * k - 0.12], [E + (m - E) * k + 0.06, e + (8.5 - e) * k + 0.02], [E + (m - E) * k - 0.06, e + (8.5 - e) * k + 0.02]], 'v', -0.55, -0.01, 'pink'); }
  }
  { // two brick pairs under one cornice each
    const p = shot(), q = shot(6.5); row(b, at('162523', '164415'), 8.2, {wall: 'brick', y0: 3.0, y1: 3.5, ridge: 6.8, hipL: 3, hipR: 3, front: [p.l(1.7, 2.75, 0.75, 2.6, sash), p.l(3.5, 4.4, 0.75, 2.6, sash), p.l(5.7, 6.6, 0.2, 2.6, door('blue', {bars: [2.05]})), q.l(0.35, 1.2, 0.2, 2.6, door('bronze', {bars: [2.05]})), q.l(2.35, 3.25, 0.75, 2.6, sash), q.l(4.0, 4.95, 0.75, 2.6, sash)], dormers: [dorm(p, 3.2, 4.65, 3.85, 5.25, [[3.45, 4.4]], {v: 0.2}), dorm(q, 1.75, 3.25, 3.85, 5.25, [[2.0, 3.0]], {v: 0.2, pane: {frame: 'bronze'}})]});
    const r = shot(), s = shot(5.94), v = row(b, at('158818', '162491'), 8.2, {wall: 'brick', y0: 2.95, y1: 3.5, ridge: 6.8, hipL: 3, hipR: 3, brackets: 0.95, front: [r.l(1.4, 2.4, 0.8, 2.6, dark), r.l(3.2, 4.2, 0.8, 2.6, dark), r.l(5.3, 6.2, 0.2, 2.6, door('bronze', {bars: [2.05]})), s.l(0.68, 1.4, 0.2, 2.6, door('bronze', {bars: [2.05]})), s.l(2.5, 3.5, 0.8, 2.6, dark), s.l(4.35, 5.35, 0.8, 2.6, dark)], dormers: [dorm(r, 2.55, 4.95, 3.75, 5.2, [[2.7, 3.35], [3.45, 4.05], [4.15, 4.8]], {v: 0.15, pane: {frame: 'bronze'}}), dorm(s, 1.65, 4.1, 3.75, 5.2, [[1.8, 2.45], [2.55, 3.2], [3.3, 3.95]], {v: 0.15, pane: {frame: 'bronze'}})]}); slab(b, v.F.f, 5.92, 0.02, 0.24, 2.75, 0.12, 'stone');
  }
  { // the brick pair with round dormers and one white porch
    const p = shot(), q = shot(5.55), w = {...B, frame: 'stone', bars: [1.25]} as const, dr = {...S, back: 'green', sill: false, bars: [2.1]} as const, f = [p.l(1.1, 2.4, 0.8, 2.7, w), p.l(2.95, 4.25, 0.8, 2.7, w), q.l(1.85, 3.2, 0.8, 2.7, w), q.l(3.75, 4.95, 0.8, 2.7, w)];
    const v = row(b, at('159435', '158165'), 11.9, {wall: 'brick', y0: 3.5, y1: 4.05, ridge: 8.2, rd: 7.4, rear: 6.2, hipL: 3.2, hipR: 3.2, front: [...f, p.l(5.05, 5.75, 0.3, 2.65, dr), p.l(5.95, 6.6, 0.3, 2.65, dr)], dormers: [dorm(p, 2.9, 4.25, 4.1, 5.55, [[3.1, 4.05]], {lid: 'round', back: 2}), dorm(q, 1.8, 3.25, 4.1, 5.55, [[2.0, 3.05]], {lid: 'round', back: 2, pane: {cols: 2}})]}); for (const l of f) archHead(b, v.F, l.t, l.w, l.y + l.h, 0.14, 'brick', 0.012);
    const m = 5.3; slab(b, v.F.f, m, 2.75, 3.2, 0.32, 0.09, 'stone'); slab(b, v.F.f, m, 3.08, 3.4, 0.1, 0.2, 'stone', -0.04); for (const t of [m - 1.3, m, m + 1.3]) slab(b, v.F.f, t, 0.02, 0.16, 2.72, 0.09, 'stone');
  }
}

export function buildSchellingwouderdijk4(tools: BuildingTools) {
  const b = up(tools, -1.56, 0.96), at = site(F, 1673.706, 2208.42);
  { // the terrace of four with white bands
    const w = {...S, bars: [1.25]} as const, dr = (back: Col) => door(back, {bars: [2.1]});
    for (const [ids, p, q, front, dormers, hipL, hipR, d] of [
      [['160207', '163675'], shot(), shot(5.62), (p: P, q: P) => [p.l(0.7, 1.6, 0.3, 2.95, dr('bronze')), p.l(2.4, 3.35, 1.05, 2.95, w), p.l(3.95, 4.95, 1.05, 2.95, w), q.l(1.5, 2.45, 1.05, 2.95, w), q.l(3.1, 4.2, 1.05, 2.95, w), q.l(4.95, 5.65, 0.3, 2.95, dr('blue'))], (p: P, q: P) => [dorm(p, 1.6, 5.8, 4.05, 5.6, [[1.85, 2.45], [2.55, 3.65], [3.8, 4.35]], {pane: {frame: 'bronze'}}), dorm(q, 0.95, 5.0, 4.05, 5.6, [[1.15, 2.6], [2.85, 4.6]], {pane: {cols: 2}})], 2.6, 0.02, 7.6],
      [['156457', '166146'], shot(), shot(5.43), (p: P, q: P) => [p.l(0.7, 1.35, 0.3, 2.95, dr('bronze')), p.l(2.05, 3.0, 1.05, 2.95, w), p.l(3.7, 4.75, 1.05, 2.95, w), q.l(1.3, 2.4, 1.05, 2.95, w), q.l(3.0, 4.05, 1.05, 2.95, w), q.l(4.8, 5.75, 0.3, 2.95, dr('green'))], (p: P, q: P) => [dorm(p, 1.25, 5.95, 4.05, 5.6, [[1.75, 2.4], [2.5, 3.5], [3.65, 4.6], [4.7, 5.55]], {back: 2.2, pane: {cols: 2}}), dorm(q, 0.9, 5.2, 4.05, 5.6, [[1.25, 2.65], [3.6, 4.95]], {back: 2.2, pane: {cols: 2}})], 0.02, 2.6, 6.1],
    ] as [[string, string], P, P, (p: P, q: P) => Light[], (p: P, q: P) => Dormer[], number, number, number][]) { const f = front(p, q), v = row(b, at(...ids), d, {wall: 'brick', arch: true, y0: 3.45, y1: 4.0, ridge: 7.2, brackets: 1.1, hipL, hipR, front: f, dormers: dormers(p, q), left: hipL > 1 ? side([2.2, 5]) : [], right: hipR > 1 ? side([2.2, 5]) : []}); banded(b, v, f, [1.0, 2.3]); }
  }
  { // the long brick house with two wide dormers
    const p = shot(0, 0.97), g = {frame: 'stone', edge: 0.09, sill: 'bronze', bars: [1.15]} as const, dr = door('bronze', {bars: [2.0]}), d = 6; const v = row(b, at('163939'), d, {wall: 'brick', y0: 3.25, y1: 3.7, ridge: 7.7, brackets: 1.25, front: [...[[1.5, 2.55], [3.5, 4.4], [8.05, 9.1], [10.0, 10.95]].map(([q, r]) => p.l(q, r, 1.1, 2.95, g)), p.l(5.15, 6.05, 0.4, 2.95, dr), p.l(6.35, 7.25, 0.4, 2.95, dr)], strips: [[2.1, 0, 4.2, 0.42, 0.05, 'greyBrick'], [9.0, 0, 5.2, 0.42, 0.05, 'greyBrick']], dormers: [dorm(p, 2.85, 5.35, 4.0, 5.45, [[3.0, 3.5], [3.6, 4.05], [4.15, 4.6], [4.7, 5.2]], {v: 0.25, back: 1.8}), dorm(p, 7.45, 10.0, 4.0, 5.45, [[7.65, 8.15], [8.25, 8.7], [8.8, 9.25], [9.35, 9.85]], {v: 0.25, back: 1.8})], left: side([3]), right: side([3])}); verges(b, v.G, [0, v.L], d, 3.66, 7.7); for (const u of [0.1, v.L - 0.1]) extrude(b, v.G, [[u - 0.04, 7.9], [u + 0.04, 7.9], [u + 0.015, 8.8], [u - 0.015, 8.8]], 'v', d / 2 - 0.04, d / 2 + 0.04, 'stone');
  }
  { // the high brick gable with a bay
    const [a, c] = at('109592', '109592', 0.6), p = shot(0, 0.93), v = steep(b, a, c, 11, {split: 4.0, eave: 4.1, apex: 10.4, wall: 'brick', roof: 'copper', boards: 'stone', low: [p.l(5.0, 6.0, 0.6, 3.2, {frame: 'pink', back: 'pink', bars: [2.1], sill: false})], high: [p.l(2.75, 4.4, 4.5, 5.9, two)], left: side([3, 7]), right: side([3, 7])}), m = p.t(2.6); for (const [y0, y1, col] of [[0, 1.3, 'brick'], [1.31, 3.35, 'stone']] as const) tier(b, v.G, [[m - 1.25, -0.01], [m - 0.85, -0.55], [m + 0.85, -0.55], [m + 1.25, -0.01]], y0, y1, col, y0 ? {0: [{t: 0.34, y: 1.45, w: 0.5, h: 1.6, ...S, sill: false, bars: [1.2]}], 1: [{t: 0.85, y: 1.45, w: 1.55, h: 1.6, ...S, sill: false, bars: [1.2]}], 2: [{t: 0.34, y: 1.45, w: 0.5, h: 1.6, ...S, sill: false, bars: [1.2]}]} : {}, 'stone'); steps(b, v.G, p.t(4.8), p.t(6.2), 0.5, 2);
  }
  { // the light brick pair with one dormer over both
    const p = shot(), q = shot(5.13), dr = door('green', {bars: [2.0]}); row(b, at('153382', '155886'), 7.5, {wall: 'red', y0: 3.8, y1: 4.35, ridge: 8.3, hipL: 3, hipR: 3, front: [p.l(1.15, 2.25, 1.15, 3.0, dark), p.l(2.85, 3.9, 1.15, 3.0, dark), p.l(4.55, 5.4, 0.4, 3.0, dr), q.l(0.5, 1.3, 0.4, 3.0, dr), q.l(1.8, 2.95, 1.25, 3.0, dark), q.l(3.55, 4.65, 1.25, 3.0, dark)], strips: [[1.95, 0, 3.9, 0.35, 0.05, 'greyBrick'], [8.1, 0, 4.3, 0.35, 0.05, 'greyBrick']], dormers: [{q: 3.25, r: 6.95, y0: 4.4, y1: 6.05, back: 2.2, lights: [p.l(4.0, 5.4, 4.7, 5.9, {...S, cols: 2, sill: false}), q.l(0.75, 2.05, 4.7, 5.9, {...B, cols: 2, sill: false})]}]});
  }
}
