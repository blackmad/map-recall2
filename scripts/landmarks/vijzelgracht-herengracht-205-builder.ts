/**
 * The pale office on the corner of the Vijzelgracht, the block of 1986 at Wibautstraat 31 and the Nassaukade corner over the supermarket.
 *
 * Metres read off grids over the panoramas of 2019 to 2023, CC BY 4.0, heights counted from the street in front, scaled on the AHN roofs and
 * the BAG outlines. Guessed: courts and rear walls, the south side of Wibautstraat 31, and the Nassaukade side that stood wrapped in 2021.
 */
import type {BuildingTools} from './cultural-builders';
import {slab, type P2} from './modern-front-kit';
import {extrude, span, sunk, type Light} from './plain-front-kit';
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
