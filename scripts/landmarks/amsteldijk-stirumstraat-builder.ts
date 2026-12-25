/**
 * Five blocks of 1965 to 1994 read from the street: the corner of the Van Limburg Stirumstraat and Van Hogendorpstraat, the white office at
 * Wibautstraat 12, the shop block on the Jodenbreestraat, Amsteldijk 35 with its round corner, and the cafe corner on the Kattenburgerplein.
 *
 * Metres read off grids over the panoramas of 2019 to 2025, CC BY 4.0, heights counted from the street in front, scaled on the AHN roofs and
 * the BAG outlines. Guessed: courts and rear walls, and the back of Amsteldijk 35 beyond its first fifteen metres.
 */
import type {BuildingTools} from './cultural-builders';
import {slab, type P2} from './modern-front-kit';
import {extrude, span, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {streetLine, yard} from './antoniesbreestraat-builder';

const dark = {frame: 'greyBrick', edge: 0.08} as const, pale = {frame: 'stone', edge: 0.09} as const;
type Line = ReturnType<typeof streetLine>;
export const lineAt = (b: BuildingTools, O: P2) => { const w = (p: number, q: number): P2 => [p - O[0], q - O[1]]; return (a: P2, c: P2) => streetLine(b, w(...a), w(...c)); };
export const each = <T>(n: number, f: (i: number) => T): T[] => Array.from({length: n}, (_, i) => f(i));
/** The wall between two points of the outline as a street line of its own. */
export const side = (b: BuildingTools, s: Line, p: P2, q: P2): Line => streetLine(b, s.at(...p), s.at(...q));

export function buildModernHogendorp(tools: BuildingTools) {
  const b = up(tools, 0.17, 0), s = lineAt(b, [-3858.749, 1985.539])([-3833.75, 1978.98], [-3855.92, 2000.76]), TOP = 15.7, rows = [5.1, 7.7, 10.25], T = 13.05;
  const win = (t: number, w = 1.05, ys = rows, h = 1.6): Light[] => ys.map(y => span(t, t + w, y, h, {...pale, cols: 1, sill: 'stone'})), high = (t: number): Light => span(t, t + 1.05, T, 1.45, {...pale, cols: 1, sill: 'stone'}), wide = (t: number, w = 2.2): Light => span(t, t + w, rows[0], 6.75, {...pale, cols: 2, bars: [1.75, 2.5, 4.3, 5.05], back: 'glass'});
  const main: P2[] = [[0, 0], [31.08, 0], [40.04, 13.32], [40.04, 18.49], [28.4, 18.49], [28.4, 11.3], [0.03, 11.9]];
  s.body(main, 4.0, TOP, 'brick', {0: [...[1.2, 7.7, 9.9, 12.4, 22.9, 24.8, 26.9, 29.0].flatMap(t => win(t)), wide(4.1), wide(14.9), wide(18.6), ...[1.2, 3.3, 5.5, 7.7, 9.9, 12.4, 14.5, 16.4, 18.4, 20.4, 22.5, 24.7, 26.8, 29.0].map(high)],
    1: [1.2, 3.2, 5.3, 10.1, 12.0, 13.9].flatMap(t => [...win(t, 1.1), high(t)]), 2: [wide(1.5, 2.2), high(1.3), high(3.0)], 3: yard(11, [5.3, 7.9, 10.4]), 5: yard(27, [5.3, 7.9, 10.4]),
    6: [...[1.5, 9.6].flatMap(t => [...rows, T].map(y => span(t, t + 2.1, y - 0.1, 1.7, {...pale, cols: 2, sill: 'stone'}))), ...[...rows, T].map(y => span(5.0, 7.9, y - 0.25, 2.1, {...dark, depth: 1.2, cols: 3}))]});
  // bands of pale brick over the shops and under the top floor, on every street wall
  for (const l of [side(b, s, main[0], main[1]), side(b, s, main[1], main[2]), side(b, s, main[2], main[3]), side(b, s, main[6], main[0])]) {
    slab(b, l.F.f, l.L / 2, 12.3, l.L - 0.1, 0.55, 0.1, 'ochre', -0.03); slab(b, l.F.f, l.L / 2, 4.15, l.L - 0.1, 0.7, 0.1, 'ochre', -0.03); slab(b, l.F.f, l.L / 2, TOP - 0.3, l.L + 0.1, 0.36, 0.2, 'stone', -0.05);
  }
  for (const y of rows) { slab(b, side(b, s, main[6], main[0]).F.f, 6.45, y - 0.5, 3.05, 0.95, 0.3, 'stone', -0.1); for (const t of [4.1, 14.9, 18.6]) slab(b, s.F.f, t + 1.1, y + 0.12, 2.3, 0.05, 0.12, 'greyBrick', 0.02); }
  // the round glass bay in the middle of the slanting wall
  const k = side(b, s, main[1], main[2]), arc = (r: number): P2[] => each(7, i => { const a = Math.PI * (i / 6); return [8.35 - r * Math.cos(a), 0.05 - r * 0.85 * Math.sin(a)] as P2; });
  k.body(arc(1.3), 4.0, 16.6, 'stone', Object.fromEntries(each(6, i => [i, [4.5, 7.15, 9.75, 12.5].map(y => span(0.07, 0.6, y + 0.9, 1.45, {...dark, edge: 0.05, cols: 1}))])), 'slate'); for (const y of [6.95, 9.55, 12.2, 15.0]) k.body(arc(1.37), y - 0.12, y + 0.08, 'greyBrick');
  // the shop floor: dark glass between brick piers under a dark edge
  s.body([[0.1, 0.35], [30.9, 0.35], [39.75, 13.4], [39.75, 18.4], [28.5, 18.4], [28.5, 11.4], [0.35, 11.8]], -9, 4.0, 'brick', {0: [...each(9, i => span(0.45 + i * 3.4, 3.4 + i * 3.4, 0.35, 3.1, {...dark, cols: 2, bars: [2.4], shop: true}))], 1: [[0.5, 2.6], [3.2, 6.3], [9.2, 11.8], [12.3, 14.9]].map(([p, q]) => span(p, q, 0.4, 2.9, {...dark, cols: 2, shop: true})).concat(span(6.9, 8.2, 0.2, 3.0, {frame: 'red', back: 'red'})), 2: [span(1.6, 3.2, 0.2, 2.6, {...dark, back: 'greyBrick'})], 6: [span(1.4, 2.6, 0.2, 2.9, {...dark, back: 'greyBrick', bars: [2.2]}), span(4.7, 8.3, 0.7, 2.5, {...dark, cols: 2, shop: true})]});
  for (const [p, q] of [[0, 1], [1, 2], [2, 3], [6, 0]]) { const l = side(b, s, main[p], main[q]); slab(b, l.F.f, l.L / 2, 3.45, l.L - 0.04, 0.52, 0.42, 'greyBrick', -0.38); }
  // the lower wing along the side street with its let-in balconies
  s.body([[0.06, 11.95], [11.4, 11.6], [11.06, 25.77], [0.06, 25.78]], -9, 14.0, 'brick', {1: yard(13, [1.0, 3.95, 6.95, 9.95]), 3: [...[0.2, 2.35, 11.4].flatMap(t => win(t + 0.1, 1.25, [1.0, 3.95, 6.95, 9.95], 2.0)), ...[3.95, 6.95, 9.95].flatMap(y => [span(4.9, 6.8, y - 0.2, 2.3, {...dark, depth: 1.1, cols: 2}), span(7.75, 10.1, y - 0.2, 2.3, {...dark, depth: 1.1, cols: 2})]), span(4.9, 6.8, 0.2, 2.7, {...dark, cols: 2}), span(7.75, 10.1, 0.2, 2.7, {...dark, cols: 3})]}, 'slate');
  { const l = side(b, s, [0.06, 25.78], [0.06, 11.95]); for (const y of [3.95, 6.95, 9.95]) for (const [p, q] of [[4.9, 6.8], [7.75, 10.1]]) slab(b, l.F.f, (p + q) / 2, y - 0.75, q - p + 0.2, 0.75, 0.3, 'stone', -0.12); slab(b, l.F.f, l.L / 2, 12.9, l.L - 0.2, 0.22, 0.12, 'stone', -0.04); }
  s.body([[11.5, 11.7], [28.3, 11.5], [28.3, 18.4], [11.4, 18.5]], -9, 3.4, 'brick', {}, 'slate');
}

export function buildModernWibautstraat12(tools: BuildingTools) {
  const b = up(tools, -0.08, 0), s = lineAt(b, [-1565.718, -899.635])([-1555.91, -921.83], [-1572.26, -876.71]), TOP = 17.9, rows = [5.7, 8.9, 12.05, 15.05], n = 9, p = 47.99 / n;
  const four = (L: number, k: number, ys = rows): Light[] => ys.flatMap(y => each(k, i => span(i * L / k + 0.28, (i + 1) * L / k - 0.28, y, 1.75, {frame: 'stone', edge: 0.07, cols: 4})));
  s.body([[0, 0], [47.99, 0], [47.96, 14.01], [0, 13.98]], 4.15, TOP, 'stone', {0: four(47.99, n), 1: [...rows.flatMap(y => [span(0.4, 5.1, y, 1.8, {...pale, cols: 4}), span(5.9, 7.9, y, 1.8, {...pale, cols: 2})]), span(11.9, 13.2, 4.5, 12.6, {...pale, cols: 1, bars: [1.8, 3.4, 5.0, 6.6, 8.2, 9.8, 11.4]})],
    2: yard(47, rows), 3: [...rows.flatMap(y => [span(5.7, 7.7, y, 1.8, {...pale, cols: 2}), ...(y === 8.9 ? [] : [span(8.4, 13.4, y, 1.8, {...pale, cols: 4})])]), span(0.5, 1.9, 4.5, 12.6, {...pale, cols: 1, bars: [1.8, 3.4, 5.0, 6.6, 8.2, 9.8, 11.4]})]});
  // blue-grey panels between the strips of windows
  for (let i = 0; i <= n; i++) for (const y of rows) slab(b, s.F.f, Math.min(47.8, Math.max(0.2, i * p)), y, 0.36, 1.75, 0.08, 'blue', -0.03);
  // the glazed box on the second floor that runs round the corner
  s.body([[-0.55, -0.6], [15.6, -0.6], [15.6, 0.1], [0.1, 0.1], [0.1, 5.8], [-0.55, 5.8]], 8.45, 11.3, 'greyBrick', {0: each(5, i => span(0.35 + i * 3.15, 3.1 + i * 3.15, 8.95, 1.95, {frame: 'greyBrick', edge: 0.07, cols: 3, bars: [1.3]})), 5: each(2, i => span(0.35 + i * 3.0, 3.0 + i * 3.0, 8.95, 1.95, {frame: 'greyBrick', edge: 0.07, cols: 3, bars: [1.3]}))});
  // white posts and glass along the ground floor, under a dark steel walk that hangs before the first floor
  s.body([[0.4, 1.1], [47.6, 1.1], [47.6, 13.9], [0.4, 13.9]], -9, 4.17, 'greyBrick', {0: each(12, i => span(0.35 + i * 3.93, 3.75 + i * 3.93, 0.4, 3.2, {...pale, cols: 3, bars: [1.9], ...(i === 6 || i === 8 ? {back: 'ochre' as const} : {})})), 1: [span(1.0, 4.4, 0.5, 2.8, {...dark, cols: 3}), span(5, 7, 0.5, 2.8, {...dark, cols: 2}), span(9, 10.1, 0.2, 2.6, {...dark, back: 'greyBrick'})], 3: [span(6, 11.6, 0.7, 2.6, {...dark, cols: 4}), span(2.4, 3.4, 0.2, 2.6, {...dark, back: 'greyBrick'})]});
  for (let i = 0; i <= n; i++) { const t = Math.min(47.55, Math.max(0.05, i * p - 0.2)); s.body(s.box(t, t + 0.4, 0.15, 0.55), -9, 4.17, 'stone'); }
  s.body(s.box(16.4, 48.2, -2.4, 0.05), 7.85, 8.2, 'greyBrick'); for (const t of [16.6, 21.9, 27.2, 32.5, 37.8, 43.1, 47.9]) s.body(s.box(t - 0.1, t + 0.1, -2.3, -2.1), -9, 7.87, 'greyBrick');
  s.body(s.box(16.4, 48.0, -1.4, 0.05), 5.05, 5.25, 'greyBrick'); for (const t of [16.6, 27.2, 37.8, 47.9]) s.body(s.box(t - 0.07, t + 0.07, -1.35, -1.21), -9, 5.07, 'greyBrick');
  s.body([[4.9, 4.25], [42.3, 4.25], [42.2, 10.5], [4.9, 10.2]], TOP - 0.05, 20.7, 'greyBrick', {0: each(9, i => span(0.5 + i * 4.1, 4.0 + i * 4.1, 18.6, 1.3, {frame: 'greyBrick', cols: 4}))});
  s.body(s.box(14.6, 15.2, 0.4, 1.0), TOP - 0.05, 20.0, 'red'); slab(b, s.F.f, 24, TOP - 0.2, 48.1, 0.28, 0.16, 'greyBrick', -0.05);
}

export function buildModernJodenbreestraat(tools: BuildingTools) {
  const b = up(tools, 0.09, 0), s = lineAt(b, [-1991.567, 268.757])([-1981.4, 266.81], [-1993.23, 274.84]), TOP = 18.75, W = 14.3, pairs = [0.75, 5.35, 8.0, 12.4], doors = [2.95, 10.4];
  s.body([[0, 0], [W, 0], [14.28, 12.26], [0.03, 12.4]], 6.4, TOP, 'brick', {0: [...[7.0, 10.05, 13.1].flatMap(y => [...pairs.map(t => span(t, t + 1.6, y + 0.35, 1.6, {...pale, cols: 2, sill: 'stone' as const})), ...doors.map(t => span(t, t + 1.65, y - 0.2, 2.15, {...pale, cols: 1}))]), ...[0.85, 2.0, 3.45, 4.75, 6.0, 8.1, 9.45, 10.85, 12.35].map(t => span(t, t + 0.85, 16.3, 1.55, {...pale, cols: 1, sill: 'stone'}))], 2: yard(13, [7.2, 10.2, 13.2, 16.2])});
  for (const y of [7.0, 10.05, 13.1]) for (const t of doors) for (const h of [0.35, 0.7]) slab(b, s.F.f, t + 0.82, y - 0.2 + h, 1.75, 0.05, 0.1, 'greyBrick', 0.02);
  // the grey foot of two floors with the awnings between them
  s.body([[0.02, 0.06], [14.28, 0.06], [14.25, 12.2], [0.05, 12.35]], -9, 6.4, 'greyBrick', {0: [...[[0.7, 2.35], [2.95, 4.55], [5.3, 7.0], [8.0, 9.7], [10.4, 12.0], [12.4, 13.7]].flatMap(([p, q], i) => [span(p, q, 3.75, 2.2, {...pale, cols: 2}), i === 0 || i === 5 ? span(p, q - 0.1, 0.25, 3.0, {...pale, cols: 2, bars: [2.2]}) : span(p, q, 1.15, 2.15, {...pale, cols: 2, shop: true})])], 2: yard(13, [3.8, 0.9])});
  slab(b, s.F.f, W / 2, 6.25, W - 0.02, 0.45, 0.32, 'stone', -0.1); for (const [p, q] of [[2.7, 7.3], [7.8, 12.2]]) extrude(b, s.P, [[0.1, 3.38], [0.1, 3.62], [-0.8, 3.36], [-0.8, 3.12]], 'u', p, q, 'blue');
  slab(b, s.F.f, W / 2, TOP - 0.38, W + 0.1, 0.42, 0.4, 'greyBrick', -0.1); slab(b, s.F.f, 7.55, 6.8, 0.1, 11.5, 0.12, 'greyBrick', -0.02);
  // the top floor set back, with two tall dormers in line with the front
  s.body([[0.08, 1.95], [14.2, 1.95], [14.2, 12.2], [0.08, 12.3]], TOP - 0.05, 20.35, 'slate', {}, 'slate'); for (const t of [2.35, 9.85]) s.body(s.box(t, t + 2.1, 0.12, 2.1), TOP - 0.05, 21.1, 'greyBrick', {0: [span(0.25, 1.85, 19.0, 1.8, {...pale, cols: 2})]});
}

export function buildModernAmsteldijk35(tools: BuildingTools) {
  const b = up(tools, 0.1, 0), s = lineAt(b, [-1852.723, -1190.674])([-1856.48, -1166.86], [-1872.75, -1173.92]), rows = each(7, i => 5.3 + i * 2.7), low = (k: number) => rows.slice(0, k);
  const w = (ys: number[], ...ps: P2[]): Light[] => ps.flatMap(([p, q]) => ys.map(y => span(p, q, y, 1.4, {...pale, cols: q - p > 1.4 ? 3 : 1, sill: 'stone'}))), shop = (p: number, q: number): Light => span(p, q, 1.35, 2.75, {...pale, cols: 4, bars: [1.9]});
  // the wing along the Ceintuurbaan side
  s.body([[0.05, 0], [17.74, 0], [17.69, 5.85], [15.43, 5.84], [15.42, 13.75], [8.56, 13.74], [5.2, 13.6], [0.05, 5.5]], -9, 23.4, 'brick', {0: [...w(rows, [0.95, 2.75], [3.7, 4.7], [6.7, 8.4], [10.1, 11.0], [13.1, 14.1], [14.9, 16.7]), shop(0.9, 5.2), shop(6.3, 9.0), shop(9.3, 12.1), shop(12.8, 16.8)], 1: w(rows, [3.0, 3.95]), 2: [], 3: w(low(7), [2.4, 4.9]), 4: w(rows, [0.7, 1.9], [2.8, 4.5])});
  // the round corner, a floor higher
  const ring: P2[] = [[-7.67, 7.6], [-6.75, 5.9], [-6.34, 4.19], [-5.55, 2.85], [-4.44, 1.88], [-3.05, 1.12], [-1.54, 0.87], [-0.03, 0.6], [-0.03, 5.6], [-5.8, 9.4]];
  s.body(ring, -9, 25.6, 'brick', Object.fromEntries([1, 2, 3, 4, 5].map(i => [i, [...rows.map(y => span(0.12, 1.42, y, 1.4, {...pale, cols: 1, sill: 'stone' as const})), span(0.12, 1.42, 0.9, 1.9, {...pale, cols: 1})]])));
  s.body([[-4.0, 8.2], [-1.9, 5.7], [5.0, 5.7], [5.0, 10.6], [4.3, 16.6], [-4.0, 16.8]], 20, 27.0, 'brick');
  // the red stairs between the two blocks, with the white entrance roof
  s.body([[15.45, 5.95], [17.6, 5.95], [20.05, 8.7], [18.69, 10.47], [15.45, 10.46]], -9, 24.4, 'red', {1: [span(0.5, 3.2, 0.15, 3.2, {...pale, cols: 3, bars: [2.3]}), ...w(rows, [0.7, 3.0])]}); s.body([[17.75, 2.0], [19.9, 2.0], [21.6, 6.6], [20.2, 8.5], [17.75, 6.1]], 4.2, 4.55, 'stone'); s.body(s.box(19.4, 19.6, 2.3, 2.5), -9, 4.22, 'stone');
  // the tall block behind it: brown brick, then a red front of French windows with rails
  const back: P2[] = [[-7.7, 7.85], [-5.8, 9.45], [5.2, 13.7], [5.23, 34.0], [5.4, 39.78], [-7.89, 39.55]], F0 = 0.35, french = (n: number, from: number, pitch: number, top: number): Light[] => each(n, i => each(top, k => span(from + i * pitch, from + i * pitch + 2.0, 5.0 + k * 2.7, 2.3, {...pale, cols: 2, edge: 0.12}))).flat();
  s.body(back, -9, 25.2, 'red', {2: [...french(6, 1.0, 3.3, 7), ...each(6, i => span(1.0 + i * 3.3, 3.0 + i * 3.3, F0, 2.9, {...pale, cols: 2, edge: 0.12}))], 3: [], 5: [...each(4, i => w(rows, [1.0 + i * 7.6, 2.9 + i * 7.6], [4.4 + i * 7.6, 5.4 + i * 7.6])).flat(), ...each(7, i => span(1.2 + i * 4.3, 4.6 + i * 4.3, 2.6, 1.4, {...pale, cols: 4, bars: [0.7]}))]});
  { const l = side(b, s, back[2], back[3]); for (const y of each(7, k => 5.0 + k * 2.7)) for (let i = 0; i < 6; i++) for (const h of [0.25, 0.6, 0.95]) slab(b, l.F.f, 2.0 + i * 3.3, y + h, 2.1, 0.06, 0.12, 'greyBrick', 0.02); }
  s.body([[5.15, 16.3], [6.53, 16.24], [6.53, 33.95], [5.15, 33.95]], -9, 3.6, 'brick', {1: each(5, i => span(0.6 + i * 3.4, 3.5 + i * 3.4, 0.35, 2.7, {...dark, cols: 3}))}, 'slate');
  // it steps down in two terraces towards the round stairs
  const stp = (v0: number, v1: number, y: number, k: number, dd: P2[]) => s.body([[-7.9, v0], [5.38, v0 + 0.2], [5.36, v1 + 0.2], [-7.93, v1]], -9, y, 'brick', {1: [...w(low(k), ...dd), span(1.0, v1 - v0 - 0.6, 3.0, 1.4, {...pale, cols: 4, bars: [0.7]})], 2: w(low(k), [0.8, 1.7], [4.0, 5.8], [8.0, 9.8]), 3: [...w(low(k), [0.6, 1.7], [2.5, 4.3]), span(0.6, 4.5, 2.9, 1.4, {...pale, cols: 5, bars: [0.7]}), span(0.7, 4.3, 1.5, 0.45, {...pale, cols: 4})]});
  stp(39.7, 45.3, 18.0, 5, [[1.2, 3.0], [3.8, 4.8]]); stp(45.35, 50.9, 12.75, 3, [[1.0, 1.9], [2.8, 4.7]]);
  for (const [v, y] of [[39.75, 18.0], [45.4, 12.75]] as P2[]) { for (const yy of [y + 0.45, y + 0.95]) for (const q of [s.box(-7.8, 5.2, v + 5.2, v + 5.26), s.box(-7.8, -7.74, v + 0.2, v + 5.26), s.box(5.14, 5.2, v + 0.3, v + 5.26)]) s.body(q, yy, yy + 0.06, 'greyBrick', {}, 'greyBrick'); for (const t of [-7.77, -3.4, 0.9, 5.17]) s.body(s.box(t - 0.05, t + 0.05, v + 5.18, v + 5.28), y - 0.05, y + 1.03, 'greyBrick', {}, 'greyBrick'); }
  s.body(each(8, i => { const a = i * Math.PI / 4 + 0.39; return [-1.2 + 1.9 * Math.cos(a), 52.4 + 1.9 * Math.sin(a)] as P2; }), -9, 14.3, 'greyBrick', Object.fromEntries([0, 1, 2, 3, 7].map(i => [i, [4.4, 7.1, 9.8, 12.2].map(y => span(0.2, 1.25, y, 1.7, {frame: 'greyBrick', edge: 0.06, cols: 2}))])), 'slate');
}

export function buildModernKattenburgerplein(tools: BuildingTools) {
  const b = up(tools, -0.03, 0), s = lineAt(b, [-1065.56, 512.45])([-1072.78, 512.8], [-1067.63, 502.83]), A = 13.5, B = 14.85;
  const w = (ps: P2[], ys: number[], h = 1.4): Light[] => ps.flatMap(([p, q]) => ys.map(y => span(p, q, y, h, {...pale, cols: 2, sill: 'stone'}))), blue = (p: number, q: number, ys: number[]): Light[] => ys.map(y => span(p, q, y - 0.55, 2.1, {frame: 'blue', edge: 0.12, cols: 2}));
  // the darker half on posts, open below
  s.body([[0.04, 0], [5.35, 0], [5.33, 11.41], [0.04, 11.5]], 4.35, A, 'brick', {0: [...w([[0.3, 1.3], [3.6, 4.7]], [5.85, 8.6, 11.3]), ...blue(1.75, 3.15, [5.9, 8.65, 11.35])], 2: yard(5, [5.5, 8.3, 11])});
  for (const t of [0.3, 1.9, 4.1]) s.body(s.box(t, t + 0.4, 0.1, 0.5), -9, 4.37, 'stone'); s.body(s.box(0.1, 5.3, 3.2, 11.3), -9, 4.37, 'brick', {0: [span(0.7, 2.6, 0.3, 2.8, {...dark, cols: 2}), span(3.1, 4.5, 0.2, 2.9, {...pale, cols: 1, bars: [2.2]})]}); slab(b, s.F.f, 2.68, 4.3, 5.2, 0.35, 0.12, 'stone', -0.04);
  // the redder half over the cafe
  s.body([[5.4, 0], [11.22, 0], [11.19, 12.88], [5.4, 12.86]], -9, B, 'red', {0: [...w([[0.25, 1.75], [3.75, 5.2]], [4.55, 7.2, 9.9, 12.55]), ...blue(2.15, 3.4, [4.75, 7.4, 10.1, 12.75]), span(0.25, 2.5, 0.35, 2.3, {...dark, cols: 2, shop: true}), span(3.2, 5.4, 0.35, 2.3, {...dark, cols: 2, shop: true})], 1: yard(12, [4.6, 7.3, 10, 12.6]), 2: yard(5, [4.6, 7.3, 10])});
  for (const [t, ys] of [[2.45, [5.35, 8.1, 10.8]], [8.2, [4.2, 6.85, 9.55, 12.2]]] as [number, number[]][]) for (const y of ys) { s.body(s.box(t - 0.85, t + 0.85, -0.55, 0.08), y - 0.14, y, 'stone'); for (const h of [0.35, 0.65, 0.95]) s.body(s.box(t - 0.82, t + 0.82, -0.52, -0.47), y + h, y + h + 0.05, 'blue'); for (const d of [-0.8, 0.8]) { s.body(s.box(t + d - 0.03, t + d + 0.03, -0.53, -0.46), y - 0.02, y + 1.0, 'blue'); s.body(s.box(t + d - 0.03, t + d + 0.03, -0.48, 0.04), y + 0.95, y + 1.0, 'blue'); } }
  extrude(b, s.P, [[0.1, 3.05], [0.1, 3.35], [-1.3, 2.6], [-1.3, 2.35]], 'u', 5.6, 11.0, 'greyBrick'); slab(b, s.F.f, 8.3, 3.42, 3.0, 0.34, 0.1, 'red', -0.02);
  // the old house beside it, with a neck over the cornice
  const old = (ps: P2[], y: number, h: number, c = 2): Light[] => ps.map(([p, q]) => span(p, q, y, h, {...pale, edge: 0.12, cols: c, bars: [h / 2]})), three: P2[] = [[0.3, 1.0], [1.65, 3.0], [3.65, 4.4]];
  s.body([[-4.94, -0.1], [-0.02, -0.1], [-0.02, 10.03], [-4.94, 10.06]], -9, 12.2, 'ochre', {0: [...old(three, 4.6, 1.45), ...old(three, 7.05, 1.5), ...old(three, 9.45, 1.4), span(0.3, 1.85, 0.5, 3.0, {...pale, cols: 2, bars: [2.1]}), span(2.5, 4.5, 0.2, 3.3, {...pale, cols: 3, bars: [2.3]})], 2: yard(4.9, [4.6, 7.1]), 3: []});
  slab(b, side(b, s, [-4.94, -0.1], [-0.02, -0.1]).F.f, 2.46, 12.0, 4.88, 0.32, 0.3, 'stone', -0.08);
  extrude(b, s.P, [[0.12, 12.2], [9.9, 12.2], [5.0, 15.1]], 'u', -4.88, -0.08, 'slate'); s.body(s.box(-3.4, -1.7, -0.12, 2.6), 12.33, 14.3, 'ochre', {0: [span(0.4, 1.3, 12.6, 1.35, {...pale, cols: 1})]}); extrude(b, s.P, [[-3.55, 14.28], [-1.55, 14.28], [-2.0, 14.75], [-2.55, 15.05], [-3.1, 14.75]], 'v', -0.18, 0.4, 'stone');
}
