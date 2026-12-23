/**
 * The pale office on the corner of the Vijzelgracht, the block of 1986 at Wibautstraat 31, the Nassaukade corner over the supermarket, and
 * Herengracht 205: a grey steel front on the canal joined to a stepped gable of about 1890 on the Spuistraat.
 *
 * Metres read off grids over the panoramas of 2019 to 2023, CC BY 4.0, heights counted from the street in front, scaled on the AHN roofs and
 * the BAG outlines. Guessed: courts and rear walls, the south side of Wibautstraat 31, and the Nassaukade side that stood wrapped in 2021.
 */
import type {BuildingTools} from './cultural-builders';
import {slab, type P2} from './modern-front-kit';
import {archHead, extrude, span, sunk, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {streetLine, yard} from './antoniesbreestraat-builder';

const dark = {frame: 'greyBrick', edge: 0.08} as const, pale = {frame: 'stone', edge: 0.09} as const;
type Line = ReturnType<typeof streetLine>;
const lineAt = (b: BuildingTools, O: P2) => { const w = (p: number, q: number): P2 => [p - O[0], q - O[1]]; return (a: P2, c: P2) => streetLine(b, w(...a), w(...c)); };
const each = <T>(n: number, f: (i: number) => T): T[] => Array.from({length: n}, (_, i) => f(i));
const side = (b: BuildingTools, s: Line, p: P2, q: P2): Line => streetLine(b, s.at(...p), s.at(...q));

export function buildModernVijzelgracht51(tools: BuildingTools) {
  const b = up(tools, -0.22, 0), s = lineAt(b, [-2773.661, -652.055])([-2778.85, -644.46], [-2782.72, -661.64]), TOP = 18.4, rows = [7.35, 10.3, 13.25, 16.2], n = 14, p = 17.5 / n;
  const win = (t: number, y: number): Light => span(t, t + 0.86, y, 1.45, {...dark, edge: 0.05, depth: 0.32}), R: P2[] = [[0, 0], [17.61, 0], [16.75, 13.14], [5.6, 11.87], [5.74, 9.76], [-1.18, 9.33], [-0.52, 0.51]], e = side(b, s, R[5], R[6]), et = [1.75, 3.05, 4.25, 5.55, 6.75, 7.9];
  s.body(R, 5.95, TOP, 'sandstone', {0: rows.flatMap(y => each(n, i => win(0.25 + i * p, y))), 5: rows.flatMap(y => et.map(t => win(t - 0.05, y))), 1: yard(13, rows), 2: yard(11, rows), 4: []}, 'slate');
  // joints between the slabs, and the shadow line under them
  for (const [l, ts] of [[s, each(n, i => 0.1 + i * p)], [e, [...et.map(t => t - 0.2), 0.5, 8.72]]] as [Line, number[]][]) for (const t of ts) slab(b, l.F.f, t, 6.0, 0.07, TOP - 6.2, 0.07, 'stone', -0.01);
  for (const l of [s, e]) for (const y of rows) slab(b, l.F.f, l.L / 2, y - 0.16, l.L - 0.04, 0.09, 0.08, 'stone', -0.03);
  // tall dark shop floor between steel posts
  s.body([[0.25, 0.3], [17.4, 0.3], [16.6, 13.0], [5.7, 11.8], [5.8, 9.7], [-0.85, 9.25], [-0.25, 0.75]], -9, 5.97, 'greyBrick', {0: each(8, i => span(0.15 + i * 2.13, 2.12 + i * 2.13, 0.35, 5.2, {frame: 'greyBrick', edge: 0.06, cols: 1, bars: [3.0], ...(i === 0 || i === 1 ? {frame: 'red' as const} : {}), shop: true})), 5: each(4, i => span(0.3 + i * 2.05, 2.15 + i * 2.05, 0.35, 5.2, {...dark, cols: 2, bars: [3.0]}))});
  for (const t of [0.05, 2.9, 5.85, 8.75, 11.7, 14.6, 17.25]) s.body(s.box(t, t + 0.28, 0.02, 0.35), -9, 5.97, 'greyBrick'); for (const t of [9.3, 12.1, 14.95]) extrude(b, s.P, [[0.3, 2.95], [0.3, 3.1], [-0.75, 2.75], [-0.75, 2.6]], 'u', t, t + 2.3, 'red'); slab(b, s.F.f, 3.0, 3.15, 4.4, 0.5, 0.1, 'red', -0.25);
  s.body([[1.8, 5.4], [9.7, 5.9], [9.3, 9.6], [1.7, 9.0]], TOP - 0.05, 21.4, 'sandstone', {}, 'slate');
}

export function buildModernWibautstraat31(tools: BuildingTools) {
  const b = sunk(tools, 1.41, -1.55), s = lineAt(b, [-1445.199, -1001.998])([-1467.88, -986.01], [-1452.53, -1024.19]), TOP = 15.4, rows = [13.2, 10.6, 7.8, 5.35];
  /** A wall read as a table: one string per floor from the top, `W` a window, `L` a balcony let in, `T` a window that rises higher, `.` brick. */
  const face = (t0: number, bays: string[], pitch = 2.25): Light[] => bays.flatMap((r, k) => [...r].flatMap((c, i) => { const t = t0 + i * pitch; return c === 'W' ? [span(t, t + 1.66, rows[k], 1.5, {...pale, cols: 2, sill: 'stone'})] : c === 'T' ? [span(t, t + 1.66, rows[k] - 0.5, 2.3, {...pale, cols: 1})] : c === 'L' ? [span(t, t + 1.66, rows[k] - 0.02, 1.62, {frame: 'greyBrick', edge: 0.05, depth: 1.3, cols: 2})] : []; }));
  const A = ['LWWWLT', 'LWWWWW', 'LWWWWW', 'LWWWLL'], M = (q: string[]) => q.map(r => [...r].reverse().join('')), B = ['WLWWLW', 'WWWWWW', 'LLLLLL', 'LLWWLL'], C = ['WLLT', 'WWWW', 'WLLW', 'WWWW'], gate = ['WL', 'WW', 'WW', 'LL'];
  const shops = (ps: P2[]): Light[] => ps.map(([p, q]) => span(p, q, 0.45, 3.3, {...pale, depth: 0.9, cols: 3, bars: [1.9], shop: true})), low = (t0: number, n: number): Light[] => each(n, i => span(t0 + i * 2.25, t0 + i * 2.25 + 1.66, 2.65, 1.45, {...pale, cols: 2, sill: 'stone'}));
  const three: P2[] = [[0.9, 4.6], [5.2, 8.9], [9.6, 13.2]], R: P2[] = [[0, 0], [14.04, 0], [14.05, 0.45], [27.1, 0.45], [27.11, 0], [41.15, 0], [41.15, 2.06], [42.87, 2.07], [43.3, 4.23], [45.36, 4.23], [45.37, 18.25], [44.88, 18.25], [44.88, 22.22], [45.38, 22.23], [45.37, 31.74], [33.73, 31.6], [33.73, 13.36], [31.91, 11.64], [9.2, 11.64], [7.37, 13.35], [7.39, 31.6], [-4.24, 31.74], [-4.22, 4.23], [-2.18, 4.23], [-2.18, 2.06], [0, 2.06]];
  const g: Light = span(0.35, 3.65, 0.2, 3.6, {frame: 'greyBrick', back: 'greyBrick', cols: 4, depth: 0.5});
  s.body(R, -9, TOP, 'brick', {0: [...face(0.65, A), ...shops(three)], 2: [...face(0.25, B, 2.15), ...low(0.3, 6)], 4: [...face(0.5, M(A)), ...shops([[0.8, 4.5], [5.1, 8.8], [9.4, 13.1]])], 9: [...face(0.5, A), span(0.6, 2.6, 0.3, 2.6, {...pale, cols: 2}), span(3.2, 4.4, 0.3, 2.5, {frame: 'stone', back: 'stone'}), ...shops([[5.1, 8.8], [9.5, 13.2]])],
    11: [...face(0.25, gate, 1.9), g], 13: [...face(0.3, C), ...low(0.35, 4)], 14: yard(11.5, [5.35, 7.8, 10.6]), 15: yard(18, rows), 17: yard(22, rows), 19: yard(18, rows), 20: yard(11.5, [5.35, 7.8, 10.6]), 21: [...face(0.5, M(C)), ...low(0.55, 4), ...face(9.75, gate, 1.9), {...g, t: g.t + 9.55}, ...face(13.7, M(A)), ...shops([[14.2, 17.9], [18.5, 22.2], [22.8, 26.5]])]});
  // stone lintels over the balconies and the shops
  for (const [l, p, q] of [[s, 0.4, 13.7], [side(b, s, R[4], R[5]), 0.3, 13.6], [side(b, s, R[9], R[10]), 0.3, 13.6], [side(b, s, R[21], R[22]), 13.8, 27.2]] as [Line, number, number][]) { slab(b, l.F.f, (p + q) / 2, 4.2, q - p, 0.3, 0.12, 'stone', -0.04); slab(b, l.F.f, (p + q) / 2, 9.62, q - p, 0.22, 0.12, 'stone', -0.04); }
  { const l = side(b, s, R[2], R[3]); for (const [p, q] of [[0.15, 4.25], [4.45, 8.55], [8.75, 12.85]]) slab(b, l.F.f, (p + q) / 2, 9.55, q - p, 0.26, 0.12, 'stone', -0.04); }
  for (const [p, q] of [[0.3, 5.0], [36.6, 41.0]]) s.body(s.box(p, q, 4.4, 9.4), TOP - 0.05, 18.0, 'greyBrick'); for (const [p, q] of [[29.2, 37.0], [4.1, 11.9]]) s.body(s.box(p, q, 31.55, 34.6), -9, 12.6, 'brick', {1: yard(3, [5.35, 7.8]), 2: yard(7.8, [5.35, 7.8, 10.4]), 3: yard(3, [5.35, 7.8])});
}

export function buildModernNassaukade(tools: BuildingTools) {
  const b = up(tools, -0.09, 0), s = lineAt(b, [-3673.604, 1810.203])([-3649.02, 1798.69], [-3672.72, 1821.86]), TOP = 14.9, rows = [5.4, 8.1, 10.75], FOOT = 4.4;
  const w = (p: number, q = p + 1.55): Light[] => rows.map(y => span(p, q, y, 1.75, {...pale, cols: 2, sill: 'stone'})), log = (p: number, q: number): Light[] => rows.map(y => span(p, q, y - 0.15, 2.05, {...dark, depth: 1.2, cols: 2})), stair = (t: number): Light => span(t, t + 1.8, 5.1, 6.9, {frame: 'greyBrick', edge: 0.13, back: 'ochre', bars: [1.3, 2.6, 3.9, 5.4]});
  const R: P2[] = [[0, 0], [33.14, 0], [33.82, -0.69], [35.45, -0.7], [36.18, 0.02], [42.08, 0.05], [42.07, 5.95], [42.79, 6.65], [42.78, 8.26], [42.07, 8.98], [42.02, 22.85], [31.3, 22.8], [31.3, 11.7], [0, 12.4]];
  const long = [1.3, 3.45, 8.0, 10.1, 13.0, 15.1, 19.6, 21.8, 24.5, 26.6, 31.2], stairs = [5.65, 17.05];
  s.body(R, FOOT, 13.25, 'brick', {0: [...long.flatMap(t => w(t)), ...stairs.map(stair), ...rows.map(y => span(28.5, 30.1, y - 0.2, 2.2, {...dark, cols: 2, depth: 0.8}))], 2: rows.map(y => span(0.25, 1.4, y, 1.75, {...dark, cols: 2})), 4: [...w(0.8), ...w(3.5)], 5: [...log(0.6, 2.2), ...w(2.8, 4.4)], 7: rows.map(y => span(0.25, 1.35, y, 1.75, {...dark, cols: 2})), 9: [0.7, 2.9, 5.6, 7.8, 10.5].flatMap(t => w(t)).concat(rows.map(y => span(12.4, 13.4, y, 1.75, pale))), 10: yard(10.5, rows), 11: yard(11, rows), 12: yard(31, rows)});
  for (const t of stairs) archHead(b, s.F, t + 0.9, 1.8, 12.0, 0.9, 'brick');
  // the white attic with its small windows under a dark edge that stands out
  const inset: P2[] = [[0.12, 0.12], [33.2, 0.12], [33.9, -0.55], [35.4, -0.55], [36.1, 0.14], [41.95, 0.17], [41.95, 6.0], [42.6, 6.7], [42.6, 8.2], [41.9, 8.9], [41.9, 22.7], [31.4, 22.7], [31.4, 11.6], [0.12, 12.3]];
  s.body(inset, 13.2, TOP, 'stone', {0: [3.4, 6.55, 9.9, 14.7, 18.0, 21.4, 25.6, 28.4, 31.0].map(t => span(t - 0.55, t + 0.55, 13.6, 1.05, {...pale, cols: 1})), 4: [1.6, 4.3].map(t => span(t - 0.55, t + 0.55, 13.6, 1.05, pale)), 5: [1.4, 3.6].map(t => span(t - 0.55, t + 0.55, 13.6, 1.05, pale)), 9: each(4, i => span(1.2 + i * 3.4, 2.3 + i * 3.4, 13.6, 1.05, pale))}, 'slate');
  s.body([[-0.02, -0.55], [32.9, -0.55], [33.6, -1.25], [35.7, -1.25], [36.4, -0.55], [42.65, -0.5], [42.65, 5.7], [43.35, 6.4], [43.35, 8.5], [42.65, 9.2], [42.65, 22.85], [31.3, 22.85], [31.3, 11.8], [-0.02, 12.45]], TOP - 0.05, 15.75, 'greyBrick', {}, 'slate');
  // pointed blue balconies
  for (const y of rows) { const v = (d: number): P2[] => [[28.35 - d, 0.05], [29.3, -1.0 - d], [30.25 + d, 0.05]]; s.body(v(0.04), y - 0.62, y - 0.3, 'stone'); s.body(v(-0.05), y - 0.32, y + 0.55, 'blue', {}, 'greyBrick'); }
  // the supermarket under a dark edge, set back behind round-the-corner posts
  s.body(R.slice(0, 11).concat([[31.3, 22.8], [31.3, 11.7], [0, 12.4]]), 3.4, FOOT, 'greyBrick'); const back: P2[] = [[0.05, 1.6], [40.4, 1.6], [40.4, 22.7], [31.4, 22.7], [31.4, 11.6], [0.05, 12.3]];
  s.body(back, -9, 3.42, 'greyBrick', {0: each(9, i => span(0.4 + i * 4.4, 4.4 + i * 4.4, 0.4, 2.6, {frame: i % 3 ? 'greyBrick' : 'red', cols: 3, bars: [2.0], shop: true})), 1: each(4, i => span(0.8 + i * 5, 5 + i * 5, 0.4, 2.6, {...dark, cols: 3, bars: [2.0], shop: true}))});
  for (const t of each(8, i => 0.2 + i * 5.4)) s.body(s.box(t, t + 0.4, 0.1, 0.5), -9, 3.42, 'greyBrick'); for (const v of [5.5, 10.5, 16, 22]) s.body(s.box(41.4, 41.8, v, v + 0.4), -9, 3.42, 'greyBrick');
  s.body(s.box(18.0, 24.4, -0.2, 0.3), 3.05, 3.95, 'red'); slab(b, s.F.f, 21.2, 3.25, 5.4, 0.45, 0.05, 'stone', 0.19); slab(b, side(b, s, R[5], R[6]).F.f, 3.0, 3.1, 4.8, 0.8, 0.15, 'red', -0.02);
  for (const t of [1.0, 12.55, 23.8, 32.95]) slab(b, s.F.f, t, FOOT, 0.1, 9.0, 0.12, 'greyBrick', -0.02); s.body([[0.05, 12.25], [31.55, 11.6], [31.55, 22.6], [0.05, 22.9]], -9, 4.3, 'brick', {}, 'slate');
}

export function buildModernHerengracht205(tools: BuildingTools) {
  const b = up(tools, 0.34, 0), O: P2 = [-2972.907, 820.236], L = lineAt(b, O), s = L([-3024.08, 841.51], [-3025.48, 824.35]), TOP = 19.8, n = 8, p = 17.2 / n;
  // the canal front: grey steel posts and floors with glass set back between them
  const fl: [number, number, number, number][] = [[4.0, 4.75, 2.95, 8.25], [8.25, 9.45, 1.95, 12.1], [12.1, 13.15, 1.75, 15.95], [15.95, 16.65, 1.75, 19.4]], bays = (n2: number, p2: number): Light[] => fl.flatMap(([, y, h]) => each(n2, i => span(i * p2 + 0.24, (i + 1) * p2 - 0.24, y, h, {...pale, frame: 'greyBrick', cols: 2, ...(h > 2.5 ? {bars: [2.2]} : {})})));
  s.body([[0, 0], [17.2, 0], [18.7, 17.4], [1.95, 20.2]], -9, TOP, 'greyBrick', {0: [...bays(n, p), span(1.9, 6.6, 0.45, 2.55, {...dark, cols: 4, bars: [2.0], shop: true}), span(8.6, 12.8, 0.45, 2.55, {...dark, cols: 4, bars: [2.0]}), span(14.4, 16.4, 0.45, 2.4, dark)], 2: yard(16, [5, 9, 13, 16.5])});
  for (let i = 0; i <= n; i++) slab(b, s.F.f, Math.min(17.0, Math.max(0.2, i * p)), 3.95, 0.24, TOP - 4.0, 0.26, 'concrete', -0.05); for (const [y0] of fl) slab(b, s.F.f, 8.6, y0 - 0.12, 17.18, 0.28, 0.18, 'concrete', -0.05); slab(b, s.F.f, 8.6, TOP - 0.32, 17.3, 0.38, 0.34, 'concrete', -0.05); slab(b, s.F.f, 5.0, 3.35, 6.4, 0.22, 0.9, 'greyBrick', -0.05);
  s.body([[3.6, 2.3], [15.8, 2.5], [17.4, 13.9], [5.8, 14.8]], TOP - 0.05, 22.6, 'sandstone', {0: each(4, i => span(0.4 + i * 2.95, 3.1 + i * 2.95, 20.3, 1.7, {...dark, cols: 3}))}); s.body([[7.0, 8.2], [13.4, 8.2], [13.6, 12.2], [8.6, 12.2]], 22.55, 24.0, 'greyBrick');
  // the long middle of the building between the two streets
  s.body([[4.5, 19.5], [9.2, 18.8], [12.0, 36], [6.2, 36.5]], -9, 20.4, 'sandstone', {1: yard(15.8, [5, 9, 13, 16.5]), 3: yard(15.8, [5, 9, 13, 16.5])});
  s.body([[6.0, 35.6], [20.1, 33.2], [21.5, 49.8], [27.4, 49.3], [28.4, 61.6], [5.4, 64.7], [3.5, 46.2]], -9, 19.7, 'sandstone', {0: yard(14, [5, 9, 13, 16.5]), 1: yard(16.6, [5, 9, 13, 16.5]), 3: yard(12, [15.5]), 5: yard(18, [9, 13, 16.5])});

  // the red front of about 1890 on the Spuistraat, cream bands and arches under a stepped gable
  const r = L([-2959.4, 807.96], [-2954.6, 829.73]), F = r.F, W = 20.9, WALL = 13.9, z = {...pale, frame: 'stone' as const}, two = (q0: number, q1: number, c = 1): Light[] => [span(q0, q1, 4.25, 2.15, {...z, cols: c, bars: [1.5]}), span(q0, q1, 8.05, 2.75, {...z, cols: c, bars: [2.0]})], att = (q0: number, q1: number): Light => span(q0, q1, 12.15, 1.15, {...z, cols: 1});
  const wide: P2[] = [[2.35, 4.3], [10.05, 11.7], [12.7, 14.6], [16.75, 18.75]], thin: P2[] = [[0.9, 1.65], [5.25, 6.2], [6.75, 7.75], [8.3, 9.25], [15.1, 16.0], [19.3, 20.2]];
  r.body([[0, 0], [W, 0], [W, 3.4], [0, 3.4]], -9, WALL, 'red', {0: [...wide.flatMap(([a, c]) => two(a, c, 3)), ...thin.flatMap(([a, c]) => two(a, c)), ...[...wide, thin[0], thin[4], thin[5]].map(([a, c]) => span(a, c, 1.55, 1.75, {...z, cols: c - a > 1 ? 3 : 1, bars: [1.2]})), span(5.2, 6.1, 0.3, 2.9, {frame: 'stone', back: 'greyBrick', bars: [2.2]}), span(6.6, 8.0, 0.3, 2.9, {...dark, cols: 2, bars: [2.2]}), span(8.5, 9.4, 0.3, 2.9, {frame: 'stone', back: 'greyBrick', bars: [2.2]}), ...[0.75, 1.8, 2.85, 3.9, 10.2, 11.25, 12.6, 13.65, 14.7, 16.6, 17.65, 18.7].map(t => att(t, t + 0.72)), att(5.3, 6.2), att(6.8, 7.7), att(8.3, 9.2)]}, 'slate');
  for (const [a, c] of [...wide, ...thin]) { const m = (a + c) / 2, w = c - a; for (const [y, h] of [[6.4, 0.28], [10.8, 0.4]] as P2[]) { archHead(b, F, m, w, y, Math.min(h, w / 2.4), 'red'); slab(b, F.f, m, y + 0.07, w + 0.2, 0.16, 0.07, 'ochre', -0.02); } }
  for (const [y, h, d] of [[1.0, 0.35, 0.1], [3.5, 0.55, 0.16], [7.25, 0.5, 0.15], [11.55, 0.3, 0.14]] as const) slab(b, F.f, W / 2, y, W - 0.02, h, d, 'sandstone', -0.03); for (const [a, c] of [[0, 4.85], [9.75, W]] as P2[]) slab(b, F.f, (a + c) / 2, WALL - 0.42, c - a, 0.36, 0.42, 'stone', -0.05);
  for (const t of [0.05, 4.7, 9.6, 16.1, 20.4]) { slab(b, F.f, t + 0.23, 0, 0.46, WALL + 0.35, 0.24, 'red', -0.05); for (let y = 1.7; y < WALL; y += 1.15) slab(b, F.f, t + 0.23, y, 0.5, 0.2, 0.29, 'sandstone', -0.05); slab(b, F.f, t + 0.23, WALL + 0.3, 0.6, 0.3, 0.4, 'sandstone', -0.09); }
  for (const [a, y0, y1] of [[5.05, WALL, 15.1], [5.6, 15.05, 16.0], [6.2, 15.95, 16.85], [6.75, 16.8, 17.8]]) { const c = 14.6 - a - 0.1; r.body(r.box(a, c, -0.02, 0.6), y0, y1, 'red'); r.body(r.box(a - 0.08, c + 0.08, -0.14, 0.66), y1 - 0.02, y1 + 0.14, 'sandstone'); } extrude(b, r.P, Array.from({length: 14}, (_, i): P2 => [7.25 + 0.42 * Math.cos(i * Math.PI / 7), 14.9 + 0.42 * Math.sin(i * Math.PI / 7)]), 'v', -0.09, 0.2, 'sandstone');
  extrude(b, r.P, [[0.55, WALL - 0.02], [3.4, WALL - 0.02], [3.4, 19.6]], 'u', 0.08, W - 0.08, 'slate'); r.body(r.box(W, 22.3, 0.05, 3.3), -9, 12.5, 'red'); r.body(r.box(0.12, 21.8, 3.35, 6.6), -9, 19.6, 'sandstone', {1: [], 3: []});
}
