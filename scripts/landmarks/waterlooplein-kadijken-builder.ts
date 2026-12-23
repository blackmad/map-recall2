/**
 * Seven modern blocks between the Westerpark and the Dappermarkt, each drawn from its own street photos: the stepped flats of 1985 at the
 * Westerpark with round-ended balconies, the brown towers of 1985 on the Waterlooplein with white window stacks, the office of 1995 in the
 * Weesperstraat with its round window, three blocks of 1977, 1990 and 2017 on the Kadijken and the red corner of 1997 at the Dappermarkt.
 *
 * Metres read off grids over the panoramas of 2018 to 2022, CC BY 4.0, scaled on AHN roof heights and the BAG outlines.
 * Guessed: the yard sides, and the two middle fronts of the Dappermarkt corner behind trees.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type P2} from './modern-front-kit';
import {disc, extrude, span, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {streetLine, yard} from './antoniesbreestraat-builder';

const dark = {frame: 'greyBrick', edge: 0.08} as const, pale = {frame: 'stone', edge: 0.09} as const;
type Line = ReturnType<typeof streetLine>;
/** A street line between two points of the map, the model's anchor at `O`. */
const lineAt = (b: BuildingTools, O: P2) => { const w = (p: number, q: number): P2 => [p - O[0], q - O[1]]; return (a: P2, c: P2) => streetLine(b, w(...a), w(...c)); };
const each = <T>(n: number, f: (i: number) => T): T[] => Array.from({length: n}, (_, i) => f(i));
/** A light box standing out of the wall over several floors: windows with closed white panels under them. */
const stack = (s: Line, t0: number, t1: number, y0: number, y1: number, ys: number[], h: number, split = 0) =>
  s.body(s.box(t0, t1, -0.16, 0.3), y0, y1, 'stone', {0: ys.flatMap(y => split ? [span(0.1, split - 0.05, y, h, dark), span(split + 0.05, t1 - t0 - 0.1, y - 0.1, h + 0.1, dark)] : [span(0.12, t1 - t0 - 0.12, y, h, dark)])});
/** Pale lintels over the lights of one wall. */
const lintels = (b: BuildingTools, s: Line, p: P2, q: P2, ls: Light[], h = 0.16) => { const F = s.fr(p, q).f; for (const l of ls) slab(b, F, l.t, l.y + l.h + 0.02, l.w + 0.24, h, 0.12, 'stone', -0.05); };

export function buildModernWaterlooplein(tools: BuildingTools) {
  const b = up(tools, -0.38, 0), L = lineAt(b, [-1996.24, 90.952]), s = L([-1987.97, 124.58], [-2000.84, 107.88]), F = s.F, f = (k: number) => 3.2 + 2.7 * k, D = 1.3;
  const shop = (t0: number, t1: number, n: number): Light => span(t0, t1, 0.1, 2.5, {...dark, cols: n, shop: true}), out = (w: number, n: number): Light[] => each(n, k => span(0.3, w - 0.5, f(k) + 0.06, 2.0, {...pale, cols: 2}));
  s.body(s.box(0, 4.15, 0, 11), -9, 17.05, 'brick', {0: [shop(0.5, 3.7, 3)], 3: [0, 1, 2, 3].map(k => span(5.1, 6.3, f(k) + 1.5, 1.0, {...pale})).concat([span(1.5, 9.5, 0.4, 2.2, {...dark, cols: 6})]), 2: yard(4.1, [8, 11, 14])});
  s.body(s.box(4.1, 6.02, D, 8.45), -9, 16.5, 'brick', {0: out(1.92, 5)});
  const main: P2[] = [[6, 0], [10, 0], [10, D], [12.1, D], [12.1, 0], [16.4, 0], [16.4, D], [18.2, D], [18.2, 0], [21.1, 0], [22.8, 1.75], [22.8, 3], [36.7, 3], [36.7, 2.2], [47.9, 2.5], [48.4, 3.5], [48.3, 4.4], [46, 7.5], [45.5, 13.2], [45.2, 19.4], [37.9, 21.6], [36.7, 21.7], [38.4, 13.4], [38.9, 13.3], [39.1, 9.2], [35.2, 9.4], [35.3, 8.4], [6, 8.4]];
  const rows = [1, 2, 3, 4, 5];
  s.body(main, -9, 19.8, 'brick', {0: [shop(0.3, 3.8, 3)], 2: out(2.1, 6), 4: [shop(0.5, 4.1, 4)], 6: out(1.8, 6), 8: [shop(0.2, 2.6, 2)], 9: rows.map(k => span(0.8, 1.8, f(k) + 0.9, 1.2, pale)), 11: yard(13.9, rows.slice(1).map(k => f(k) + 0.8)), 26: yard(29, [8.8, 11.5, 14.2, 16.9]), 18: yard(6.2, rows.slice(1).map(k => f(k) + 0.8)), 20: []});
  for (const [t, n0, n1] of [[1.1, 0, 4], [7.0, 0, 5], [13.25, 1, 5]] as const) stack(s, t, t + 2.3, f(n0) + 0.05, n1 === 4 ? 16.9 : 19.55, each(n1 - n0 + 1, k => f(n0 + k) + 1.15), 1.3, 0.72);
  stack(s, 18.65, 20.75, f(1) + 0.05, 19.55, rows.map(k => f(k) + 1.15), 1.3, 0.62);
  for (const [t, w, n0, n1] of [[4.2, 1.75, 0, 4], [10.05, 1.95, 0, 5], [16.45, 1.7, 1, 5]] as const) for (let k = n0; k <= n1; k++) balcony(b, F, t - 0.08, w + 0.16, 1.55, f(k), {o0: -1.32, slab: 'concrete', slabT: 0.2, railH: 1.0, rail: 'concrete'});
  // shop signs: a cream one with red letters' colour, and the row of white panels over the supermarket
  slab(b, F.f, 5.0, 2.68, 9.9, 0.36, 0.14, 'stone', -0.05); slab(b, F.f, 4.9, 2.76, 5.6, 0.2, 0.06, 'red', 0.07);
  for (const [i, t] of [12.75, 14.35, 15.85, 17.4, 18.95].entries()) slab(b, F.f, t + 0.7, 2.75, 1.42, 1.95, 0.12, i % 2 ? 'sandstone' : 'stone', -0.05); s.body(s.box(12.1, 21, 0.03, 1.5), 2.62, 4.85, 'greyBrick'); s.body(s.box(4.15, 6, 0.5, 1.5), -9, 3.0, 'brick', {0: [shop(0.2, 1.6, 2)]});
  s.body(s.box(35.25, 39, 9.45, 13.25), 5.9, 23.15, 'greyBrick'); s.body([[6.55, 8.45], [12.4, 8.55], [12.4, 12], [10, 12.9], [6.6, 12]], 5, 16.5, 'brick', {}, 'slate');
  // the ends on the quiet side
  s.body([[36.75, 0], [37.5, 0], [37.5, -1.3], [46.2, -1.2], [46.2, 2.45], [36.75, 2.25]], -9, 16.0, 'brick', {2: [1, 2, 3, 4].flatMap(k => [span(0.8, 2.3, f(k) + 0.3, 1.5, pale), span(3.6, 5.1, f(k) + 0.3, 1.5, pale), span(6.3, 7.8, f(k) + 0.3, 1.5, pale)])});
  s.body([[46.25, 0.7], [49.3, 0.7], [49.3, 0], [51.7, 0], [51.5, 7.6], [46.05, 7.5], [48.3, 4.4], [47.9, 2.55]], -9, 17.05, 'brick', {3: [1, 2, 3, 4].map(k => span(3.2, 4.4, f(k) + 0.6, 1.2, pale))});
  s.body([[45.4, 13.25], [48.5, 13.2], [48.5, 18.4], [45.25, 19.35]], -9, 11.5, 'brick', {2: [[0.3, 2.2], [4.0, 1.3], [6.5, 1.3], [9.3, 1.3]].map(([y, h]) => span(1.1, 2.4, y, h, {...pale, cols: 2}))});
  { const q = streetLine(b, s.at(48.5, 18.45), s.at(37.9, 21.6)), ys = each(6, k => f(k) + 1.0); q.body(q.box(4.5, 7.35, -0.16, 0.3), f(0), 21.4, 'stone', {0: ys.concat([20.0]).flatMap(y => [span(0.12, 0.72, y, 1.05, dark), span(0.85, 2.7, y, 1.3, {...dark, cols: 2})])}); slab(b, q.F.f, 5.9, 0.7, 2.4, 1.6, 0.08, 'greyBrick', -0.04); }
  s.body([[1.5, 30.05], [1.3, 25.8], [3.2, 23.6], [4.4, 23.7], [4.55, 29.2]], -9, 11.5, 'brick', {4: []}); s.body([[31.9, 15.25], [34.9, 14.3], [38.3, 13.45], [36.65, 21.65], [33.85, 22.6]], -9, 11.1, 'brick');
  s.body([[0.4, 10.95], [6.5, 10.95], [35.1, 10], [34.8, 14.3], [4.3, 23.7], [2.4, 23.9], [0.9, 19.4]], -9, 5.95, 'greyBrick', {5: [span(1.0, 4.0, 0.3, 2.4, {...dark, cols: 3})]});
  // the garden side: white window boxes and balconies in turn, some higher than the roof
  const e = L([-1986.82, 86.76], [-1966.15, 101.98]), E = e.F, m = each(4, k => 6.42 * k + 0.1);
  e.body([[-4.75, 0.1], [0, 0], [25.7, 0], [24, 7.5], [-4.75, 7.6]], -9, 14.25, 'brick', {0: [span(0.6, 2.2, 7.2, 1.5, pale), span(0.6, 2.2, 10.2, 1.5, pale)], 1: m.flatMap(t => [[1.1, 1.9], [4.1, 1.35], [9.35, 1.2]].flatMap(([y, h]) => [span(t + 1.0, t + 2.3, y, h, {...pale, cols: 2}), span(t + 3.2, t + 4.5, y, h, {...pale, cols: 2})]).concat([span(t + 5.0, t + 5.5, 6.9, 1.4, pale), span(t + 1.0, t + 2.4, 6.4, 2.1, {...pale, cols: 2}), span(t + 1.0, t + 2.4, 12.0, 1.9, {...pale, cols: 2})]))});
  for (const t of m) { for (const [y0, y1, w] of [[6.05, 8.9, 6.95], [11.7, 14.95, 13.0]]) e.body(e.box(t + 2.95, t + 4.8, -0.95, 0.2), y0, y1, 'stone', {0: [span(0.15, 1.7, w, 1.6, {...dark, cols: 2, bars: [0.35]})]}); for (const y of [6.25, 11.9]) balcony(b, E, t + 0.2, 2.5, 1.35, y, {slab: 'concrete', slabT: 0.35, railH: 1.05, rail: 'greyBrick'}); }
}

export function buildModernHoogteKadijk(tools: BuildingTools) {
  const b = up(tools, 0.56, 0), L = lineAt(b, [-673.857, 300.127]), s = L([-684.77, 278.44], [-650.31, 312.71]), F = s.F, deep = (t0: number, t1: number, y: number, h: number): Light => span(t0, t1, y, h, {...dark, depth: 0.45, cols: 2}), log = (t0: number, t1: number, y: number, h: number): Light => span(t0, t1, y, h, {frame: 'greyBrick', edge: 0, depth: 1.5, back: 'red', reveal: 'red'});
  const up5: P2[] = [[4.5, 2.15], [7.4, 2.1], [10.35, 2.0], [13.35, 2.0], [16.35, 2.35]], tw = each(8, k => 0.4 + 1.86 * k), shop = (t0: number, t1: number): Light => span(t0, t1, 0.65, 2.9, {...dark, depth: 0.35, bars: [2.2], shop: true});
  s.body([[0, 0], [15.5, 0], [15.5, 7.4], [13.4, 8.1], [-1, 4.15], [-0.9, 3.9]], -9, 19.8, 'brick', {0: [...up5.flatMap(([y, h], r) => tw.map((t, k) => r < 3 && (k === 4 || k === 5) ? log(t, t + 1.42, y, h) : deep(t, t + 1.42, y, h))), ...tw.map(t => shop(t, t + 1.42))], 3: yard(14.7, [7.5, 10.5, 13.5]), 5: [...up5.flatMap(([y, h]) => [deep(0.55, 1.8, y, h), deep(2.35, 3.6, y, h)])], 1: [span(2, 3.2, 16.4, 1.6, dark)]});
  slab(b, F.f, 7.75, 19.0, 15.5, 0.72, 0.1, 'stone', -0.04); { const E = s.fr([-0.9, 3.9], [0, 0]).f; slab(b, E, 2.0, 19.0, 4.0, 0.72, 0.1, 'stone', -0.04); }
  const mw = each(6, k => 1.1 + 2.38 * k);
  s.body(s.box(15.5, 30.65, 0, 7.6), -9, 13.6, 'brick', {0: [...up5.slice(0, 3).flatMap(([y, h]) => mw.map(t => deep(t, t + 1.4, y + 0.1, h - 0.3))), ...mw.map(t => shop(t - 0.02, t + 1.42))], 2: yard(15, [5.5, 8.4, 11.2])});
  const rw = each(8, k => 1.35 + 2.03 * k), last = F.len - 30.65;
  s.body(s.box(30.65, F.len, 0, 18), -9, 16.45, 'brick', {0: [...up5.slice(0, 4).flatMap(([y, h], r) => rw.map((t, k) => r < 3 && (k === 2 || k === 3) ? log(t, t + 1.1, y, h) : span(t, t + 1.0, y, h, {...dark, depth: 0.45}))), ...rw.slice(0, 5).map(t => shop(t - 0.05, t + 1.15)), span(11.6, 16.6, 0.4, 3.1, {...dark, depth: 0.8, cols: 4, bars: [2.3]})], 2: yard(18, [4.9, 7.8, 10.7, 13.4]), 3: [4.9, 7.8, 10.7].flatMap(y => [span(2, 3.4, y, 1.6, dark), span(6, 7.4, y, 1.6, dark)])});
  slab(b, F.f, 30.65 + last / 2, 15.45, last, 0.95, 0.1, 'stone', -0.04); slab(b, F.f, 23.1, 13.3, 15.1, 0.26, 0.1, 'stone', -0.04);
  for (const [t0, t1, ys] of [[0, 15.5, [3.75, 6.75, 9.6, 12.45, 15.45]], [15.5, 30.65, [3.75, 6.75, 9.6]], [30.65, F.len, [3.75, 6.75, 9.6, 12.45]]] as const) for (const y of ys) slab(b, F.f, (t0 + t1) / 2, y, t1 - t0 - 0.02, 0.5, 0.1, 'sandstone', -0.045);
  for (const [t, w, n] of [[tw[4], 1.42, 2], [30.65 + rw[2], 1.1, 2]] as const) for (const [y] of up5.slice(0, 3)) for (let k = 0; k < n; k++) { const c = t + k * (n && w > 1.2 ? 1.86 : 2.03) + w / 2; slab(b, F.f, c, y + 0.02, w - 0.02, 0.85, 0.06, 'concrete', -0.22); slab(b, F.f, c, y + 0.88, w - 0.02, 0.06, 0.08, 'greyBrick', -0.23); }
  s.body([[13.4, 8.15], [15.5, 7.45], [30.6, 7.65], [30.6, 17.95], [20, 17.95], [18.9, 16.4], [11.2, 16.4]], -9, 4.3, 'greyBrick'); s.body(s.box(16.5, 30.6, 7.65, 9.9), 4.2, 14.65, 'sandstone', {2: yard(14, [5.5, 8.4, 11.2])});
}

export function buildModernWeesperstraat105(tools: BuildingTools) {
  const b = up(tools, -0.13, 0), s = lineAt(b, [-1707.089, -269.815])([-1723.47, -284.65], [-1686.12, -273.36]), F = s.F, w = (i: number, y: number): Light => span(1.05 + 1.78 * i, 2.15 + 1.78 * i, y, 1.6, {...dark, depth: 0.3});
  s.body([[0, 0], [39, 0], [39.25, 13.3], [36.6, 13.35], [36.6, 14.65], [14.6, 14.65], [14.4, 7.9], [0.1, 7.9]], -9, 17.2, 'brick', {0: [...each(18, i => w(i + 1, 13.9)), ...[10.6, 7.3, 4.1].flatMap(y => each(15, i => w(i + 4, y))), ...each(5, i => span(6.9 + i * 5.45, 11.9 + i * 5.45, 0.1, 2.3, {...dark, back: 'greyBrick', cols: 4, depth: 0.35}))], 2: yard(2.6, [7]), 4: []});
  slab(b, F.f, 20.5, 2.55, 27.4, 0.5, 0.1, 'greyBrick', -0.045); for (let i = 0; i < 11; i++) slab(b, F.f, 1.0 + i * 3.5, 16.35, 0.3, 0.3, 0.06, 'stone', -0.02);
  // the round window over three floors
  extrude(b, s.P, disc(2.75, 9.6, 2.45, 28), 'v', -0.05, 0.1, 'greyBrick'); extrude(b, s.P, disc(2.75, 9.6, 2.28, 28), 'v', -0.09, 0.1, 'blue');
  for (const y of [8.35, 9.45, 10.75]) slab(b, F.f, 2.75, y, 2 * Math.sqrt(2.28 ** 2 - (y + 0.05 - 9.6) ** 2) - 0.08, 0.1, 0.06, 'stone', 0.075); for (const t of [2.0, 3.5]) slab(b, F.f, t, 7.5, 0.1, 4.2, 0.05, 'stone', 0.075);
  // two glass floors set back on the roof, between blue-grey metal bands
  const glass = (l: number): Light[] => { const n = Math.max(1, Math.round(l / 5.3)), p = (l - 0.3) / n; return each(n, i => [span(0.25 + i * p, (i + 1) * p + 0.05, 17.5, 0.95, {...dark, cols: 4}), span(0.25 + i * p, (i + 1) * p + 0.05, 20.05, 1.45, {...dark, cols: 4})]).flat(); };
  s.body([[0.05, 1.4], [32.6, 1.4], [32.6, 5.3], [39.0, 5.8], [39.2, 13.25], [36.55, 13.3], [36.55, 14.6], [15.4, 14.6], [15.2, 8.05], [0.15, 7.8]], 17.18, 23.05, 'concrete', {0: glass(32.55), 1: glass(3.9), 2: [span(1, 5, 18.6, 1.6, {...dark, cols: 3})], 3: glass(7.4), 6: yard(21, [18.4, 21])});
  for (const [y, h, o] of [[18.55, 0.14, 0.2], [19.1, 0.2, 0.26], [19.78, 0.14, 0.2], [21.68, 0.16, 0.24], [22.45, 0.5, 0.3]]) { slab(b, s.fr([0.05, 1.4], [32.6, 1.4]).f, 16.25, y, 32.6, h, o, 'sandstone', -0.06); slab(b, s.fr([32.6, 1.4], [32.6, 5.3]).f, 1.95, y, 3.9, h, o, 'sandstone', -0.06); }
  s.body(s.box(32.65, 36.2, 1.6, 4.8), 17.18, 20.9, 'stone', {0: [span(0.5, 2.4, 18.5, 1.4, dark)]});
  // the metal end with the entrance on the Weesperstraat
  s.body([[-2.9, 0.85], [0.03, 0.85], [0.03, 6.55], [-2.9, 6.55]], 5.0, 23.0, 'concrete', {3: [[6.45, 2.6, 4], [10.1, 1.4, 4], [13.3, 1.7, 4], [16.9, 1.3, 4], [20.05, 1.45, 4]].map(([y, h, n]) => span(0.25, 5.45, y, h, {...dark, cols: n})), 0: [10.1, 13.3, 20.05].map(y => span(0.4, 2.5, y, 1.4, {...dark, cols: 2}))});
  { const E = s.fr([-2.9, 6.55], [-2.9, 0.85]).f; for (const y of [9.45, 12.2, 15.6, 18.9, 21.75]) for (const d of [0, 0.35]) slab(b, E, 2.85, y + d, 5.68, 0.12, 0.2, 'sandstone', -0.06); slab(b, E, 2.85, 5.05, 5.8, 1.0, 0.3, 'greyBrick', -0.1); }
  s.body(s.box(-1.5, 0.05, 0.9, 6.5), -9, 5.05, 'greyBrick', {3: [span(0.3, 5.3, 0.05, 4.2, {...dark, cols: 5, bars: [2.5]})]}); for (const v of [1.0, 6.1]) s.body(s.box(-2.8, -2.45, v, v + 0.35), -9, 5.05, 'stone');
  // the brown tower behind it, and the grey wing on the yard
  s.body([[-1.1, 8.0], [15.2, 7.95], [15.4, 14.7], [15.4, 16.35], [-1.3, 15.9]], -9, 27.25, 'red', {4: [3.9, 7.1, 10.4, 13.7, 17.0, 20.3, 23.6].flatMap(y => each(4, i => span(1.0 + i * 1.8, 1.5 + i * 1.8, y, 1.45, dark))), 3: yard(16.7, [18.5, 21.5, 24]), 0: [span(1.5, 13.5, 24.3, 1.6, {...dark, cols: 8})]});
  s.body([[15.45, 14.7], [36.65, 14.7], [36.65, 20.2], [39.1, 20.2], [39.15, 27.6], [14.4, 27.6], [14.5, 16.4], [15.45, 16.4]], -9, 16.5, 'stone', {4: [7.2, 10.2, 13.1].flatMap(y => each(4, i => span(0.6 + i * 6, 5.9 + i * 6, y, 2.15, {...dark, cols: 4, bars: [1.45]}))).concat(each(8, i => span(1.2 + i * 2.9, 2.3 + i * 2.9, 3.7, 1.5, dark))), 3: yard(7.4, [7.2, 10.2, 13.1]), 1: yard(5.5, [7.2, 10.2])}); s.body(s.box(15, 26.7, 23.7, 26.9), 16.4, 17.9, 'stone');
}

export function buildModernKadijksplein(tools: BuildingTools) {
  const b = up(tools, 0.9, 0), L = lineAt(b, [-434.324, -5.607]), s = L([-410.08, -10.41], [-419.89, -0.6]), F = s.F, TOP = 15.05, twin = (l: number): Light[] => [span(l / 2 - 0.65, l / 2 - 0.08, 12.3, 1.15, dark), span(l / 2 + 0.08, l / 2 + 0.65, 12.3, 1.15, dark)];
  const four = (l: number, y: number, h = 1.65): Light[] => [[0.5, 0.95], [1.15, 2.35], [l - 2.35, l - 1.15], [l - 0.95, l - 0.5]].map(([p, q]) => span(p, q, y, h, dark));
  /** One tower: loggias behind a brick breast, broad windows above and a pair of small ones under a white panel. */
  const tower = (q: Line, t0: number, w: number, depth: number, top = TOP) => {
    q.body(q.box(t0, t0 + w, 0, depth), 3.1, top, 'brick', {0: [span(0.15, w / 2 - 0.1, 4.45, 1.45, {...dark, depth: 0.8, cols: 2}), span(w / 2 + 0.1, w - 0.15, 4.45, 1.45, {...dark, depth: 0.8, cols: 2}), ...four(w, 6.65), ...four(w, 9.35), ...twin(w)]});
    const G = q.F.f, c = t0 + w / 2; slab(b, G, c, 3.05, w, 0.18, 0.1, 'stone', -0.04); slab(b, G, c, 5.98, w, 0.16, 0.1, 'stone', -0.04); slab(b, G, c, 8.5, w, 0.14, 0.09, 'stone', -0.04); slab(b, G, c, 13.5, 1.4, top - 13.55, 0.06, 'stone', -0.02); for (const t of [t0 + 0.15, c, t0 + w - 0.15]) q.body(q.box(t - 0.12, t + 0.12, 0.1, 0.36), -9, 3.12, 'stone');
  };
  /** The lower part that steps forward between two towers, under a sloping roof with a white dormer. */
  const step = (q: Line, t0: number, w: number, dorm = true) => {
    q.body(q.box(t0, t0 + w, -1.3, 2.95), 3.1, 7.35, 'brick', {0: [span(0.2, w / 2 - 0.06, 4.3, 1.35, {...dark, cols: 2}), span(w / 2 + 0.06, w - 0.2, 4.3, 1.35, {...dark, cols: 2})]}); q.body(q.box(t0, t0 + w, 0.1, 2.95), 7.3, 11.1, 'brick', {0: [span(0.4, w - 0.4, 7.5, 0.55, {...dark, cols: 3}), span(0.25, 0.8, 8.35, 1.6, dark), span(1.0, 1.75, 8.35, 1.6, dark), ...(w > 3.6 ? [span(w - 1.75, w - 1.0, 8.35, 1.6, dark), span(w - 0.8, w - 0.25, 8.35, 1.6, dark)] : [])]});
    extrude(b, q.P, [[0.1, 11.1], [2.95, 11.1], [2.95, 15.2]], 'u', t0, t0 + w, 'slate'); const G = q.F.f; slab(b, G, t0 + w / 2, 3.05, w + 0.04, 0.18, 1.4, 'stone', -0.05); slab(b, G, t0 + w / 2, 7.3, w + 0.04, 0.16, 0.2, 'stone', 1.18); slab(b, G, t0 + w / 2, 10.98, w, 0.18, 0.14, 'stone', -0.12); if (dorm) q.body(q.box(t0 + w / 2 - 0.85, t0 + w / 2 + 0.85, 0.55, 2.9), 11.3, 13.25, 'stone', {0: [span(0.2, 1.5, 12.0, 0.95, {...dark, cols: 2})]});
  };
  for (const t of [16.5, 26.75, 36.95, 47.15]) tower(s, t, 5.45, 2.98); for (const [t, w] of [[13.95, 2.55], [21.97, 4.76], [32.22, 4.71], [42.42, 4.71], [52.62, 2.75]]) step(s, t, w, w > 3);
  s.body(s.box(13.9, 55.37, 2.95, 14.45), -9, 13.05, 'brick', {0: [2.8, 8, 13.3, 18.2, 23.4, 28.4, 33.6, 38.4].map((t, i) => span(t, t + 2.0, 0.55, 2.2, {frame: i % 3 ? 'greyBrick' : 'blue', edge: 0.1, back: i % 2 ? 'blue' : undefined, cols: 2})), 2: yard(41, [1.4, 4.2, 7.0, 9.8]), 1: yard(11, [4.2, 7, 9.8])});
  s.body(s.box(13.95, 45.6, 3.05, 12.95), 13.0, 15.9, 'brick', {2: yard(31, [13.6])}); s.body(s.box(3.4, 44.9, 3.1, 9.1), 14.9, 17.85, 'brick', {}, 'slate'); s.body(s.box(44.95, 55.3, 3.05, 8.9), 13.0, 15.0, 'brick');
  // the corner with the shops
  s.body([[1.9, 0], [13.9, 0], [13.9, 14.4], [15.65, 14.4], [15.65, 23.3], [1.3, 23.3], [1.3, 2.5], [1.9, 2.5]], 3.0, TOP, 'brick', {0: [...[4.0, 6.7, 9.35, 12.2].flatMap(y => [span(5.6, 6.8, y, 1.55, {...dark, cols: 2}), span(7.3, 8.5, y, 1.55, {...dark, cols: 2})]), ...[4.0, 6.7, 9.35].map(y => span(10.1, 11.6, y, 1.4, {...dark, depth: 0.9, cols: 2})), span(2.7, 3.15, 4.0, 1.55, dark)], 5: [...[6.65, 9.35].flatMap(y => [[2.6, 3.7], [4.2, 5.4], [13.0, 13.5], [13.8, 14.8], [15.3, 16.3], [16.7, 17.2], [18.0, 19.0]].map(([p, q]) => span(p, q, y, 1.6, dark))), ...[4.4, 14.9].flatMap(t => [span(t - 0.65, t - 0.08, 12.3, 1.15, dark), span(t + 0.08, t + 0.65, 12.3, 1.15, dark)]), span(2.7, 7.7, 4.1, 1.4, {...dark, depth: 0.8, cols: 4}), span(13, 19.5, 4.1, 1.4, {...dark, depth: 0.8, cols: 5})], 3: yard(8.9, [4.2, 7, 9.8]), 4: []});
  s.body(s.box(0.02, 1.95, 0.02, 2.48), 3.0, 7.0, 'brick', {}, 'slate'); s.body(s.box(1.35, 14.3, 9.2, 23.2), 14.95, 15.9, 'brick'); s.body(s.box(3.4, 10.2, 9.05, 18), 15.8, 17.85, 'brick', {}, 'slate');
  for (const [p, q] of [[12.62, 15.18], [20.82, 23.28]]) { s.body(s.box(0.02, 1.35, p, q), 3.0, 12.3, 'brick', {3: [span(0.3, q - p - 0.3, 4.3, 1.35, {...dark, cols: 2}), span(0.5, q - p - 0.5, 7.4, 1.3, {...dark, cols: 2}), span(0.7, q - p - 0.7, 9.7, 1.4, dark)]}); slab(b, s.fr([0.02, q], [0.02, p]).f, (q - p) / 2, 7.0, q - p, 0.16, 0.12, 'stone', -0.04); }
  { const W = s.fr([1.3, 23.3], [1.3, 2.5]).f; for (const [t, l] of [[5.3, 5.6], [15.75, 10.1]]) { for (const y of [3.05, 5.75, 8.5]) slab(b, W, t, y, l - 0.05, 0.16, 0.1, 'stone', -0.04); } for (const t of [4.4, 14.9]) slab(b, W, t, 13.5, 1.4, 1.45, 0.06, 'stone', -0.02); }
  s.body([[1.3, 0.35], [13.9, 0.35], [13.9, 14.3], [15.6, 14.3], [15.6, 23.2], [2.4, 23.2], [2.4, 2.6], [1.3, 2.6]], -9, 3.05, 'greyBrick', {0: [span(0.6, 2.3, 0.4, 2.1, {...dark, cols: 2, shop: true}), span(2.7, 5.0, 0.4, 2.1, {frame: 'blue', edge: 0.1, cols: 3, shop: true}), span(6.3, 8.6, 0.4, 2.1, {frame: 'red', edge: 0.1, cols: 3, shop: true}), span(9.0, 12.2, 0.4, 2.1, {...dark, cols: 4, shop: true})], 5: [2, 6, 10.5, 15].map(t => span(t, t + 2.8, 0.7, 1.9, {...dark, cols: 3}))});
  for (const t of [0.05, 2.55, 6.35, 13.5]) s.body(s.box(t, t + (t === 6.35 ? 1.1 : 0.35), 0, 0.4), -9, 3.05, 'stone'); slab(b, F.f, 6.95, 3.02, 13.8, 0.16, 0.1, 'stone', -0.04); slab(b, F.f, 6.8, 3.28, 4.6, 0.48, 0.1, 'stone', -0.02); slab(b, F.f, 7.9, 8.5, 11.9, 0.14, 0.1, 'stone', -0.04); for (const v of [5.4, 8.9, 17.9]) s.body(s.box(1.35, 1.6, v, v + 0.25), -9, 3.05, 'stone');
  // the low wing behind it with its terrace on the first floor
  s.body([[1.35, 23.35], [6, 23.35], [6.5, 27.6], [16.15, 26.7], [16.7, 32], [19.3, 31.7], [20.3, 40.2], [6.1, 41.8], [4.3, 25.6], [1.35, 25.6]], -9, 9.3, 'brick', {7: [...each(6, i => span(0.8 + i * 2.55, 1.75 + i * 2.55, 7.1, 1.35, pale)), ...each(6, i => span(0.7 + i * 2.55, 2.0 + i * 2.55, 4.5, 1.2, {...pale, cols: 2})), ...each(5, i => span(0.7 + i * 3.1, 2.2 + i * 3.1, 1.2, 1.9, {...pale, cols: 2}))], 4: yard(2.6, [5]), 2: yard(9.6, [4.4, 7]), 5: yard(8.5, [4.4, 7])}); slab(b, s.fr([6.1, 41.8], [4.3, 25.6]).f, 8.1, 4.05, 16.2, 0.2, 0.5, 'stone', -0.06);
}

export function buildModernWesterpark(tools: BuildingTools) {
  const b = up(tools, 0.04, 0), s = lineAt(b, [-4357.934, 1025.214])([-4387.43, 1020.49], [-4384.16, 1020.94]), f = (k: number) => 0.1 + 2.82 * k, H = 11.7, T = 14.4;
  const low: P2[] = [[0, 0], [3.3, 0], [3.3, -2], [16.5, -2], [16.5, -4.4], [29.7, -4.4], [29.7, -6.5], [43.4, -6.5], [43.4, -9.8], [48.4, -9.8], [48.4, -10.4], [60.3, -10.4], [60.2, 1.5], [53.6, 1.5], [50.4, 1.5], [43.45, 1.5], [43.4, 5.2], [39.4, 5.2], [36.3, 5.2], [30.3, 5.2], [30.2, 7.6], [27.3, 7.6], [23.1, 7.6], [17, 7.6], [17, 10.1], [13, 10.1], [9.9, 10.1], [0, 10]];
  /** The garden side: per pair of homes two round balconies, windows beside them. */
  const garden = (len: number, k0: number): Light[] => { const n = Math.max(1, Math.round(len / 6.2)), p = len / n; return [0, 1, 2, 3].filter(k => k >= k0).flatMap(k => each(n, i => { const c = (i + 0.5) * p; return [span(c - 2.35, c - 1.2, f(k) + 1.0, 1.2, {...dark, sill: 'stone', cols: 2}), span(c - 0.95, c + 0.15, f(k) + 0.15, 2.05, dark), span(c + 0.9, c + 1.6, f(k) + 1.0, 1.2, {...dark, sill: 'stone'})]; }).flat()); };
  const street = (len: number, from = 0): Light[] => [0, 1, 2, 3].filter(k => k >= from).flatMap(k => (len > 5.5 ? [[0.55, 1.95], [2.5, 3.2], [len - 2.6, len - 0.9]] : [[0.5, len - 1.0]]).map(([p, q]) => span(p, q, f(k) + 1.0, 1.25, {...dark, sill: 'stone', cols: q - p > 1 ? 2 : 1}))), stair = (len: number): Light => span(len - 1.75, len - 0.25, 3.2, 8.0, {...pale, cols: 2, bars: [1, 2, 3, 4, 5, 6, 7]});
  const walls: Record<number, Light[]> = {0: [1, 2, 3].map(k => span(1.0, 1.7, f(k) + 1.0, 1.2, {...dark, sill: 'stone'})), 2: garden(13.2, 0), 4: garden(13.2, 0), 6: garden(13.7, 1), 8: garden(5, 1), 10: garden(11.9, 0), 11: [1, 2, 3].map(k => span(5.6, 6.9, f(k) + 0.9, 1.4, {...dark, sill: 'stone'})), 12: street(6.6), 14: street(6.9), 16: street(4).concat([]), 18: street(6), 20: street(2.9, 1), 22: street(6.1), 24: street(4), 26: street(9.9), 27: [1, 2, 3].map(k => span(3.5, 4.8, f(k) + 0.9, 1.3, {...dark, sill: 'stone'}))};
  s.body(low, -9, H, 'brick', walls); for (const [e, ls] of Object.entries(walls)) { const i = +e; lintels(b, s, low[i], low[(i + 1) % low.length], ls.filter(l => l.h < 1.5)); }
  const topRow = (len: number): Light[] => each(Math.max(1, Math.floor(len / 3.4)), (i) => { const p = len / Math.max(1, Math.floor(len / 3.4)); return span((i + 0.5) * p - 0.75, (i + 0.5) * p + 0.75, 12.35, 1.2, {...dark, cols: 2, sill: 'stone'}); });
  const top: P2[] = [[3.35, 1.3], [16.6, 1.3], [16.6, -1.3], [29.9, -1.3], [29.9, -3.6], [44.8, -3.6], [44.8, -7.3], [60.2, -7.3], [60.2, 1.5], [43.45, 1.5], [43.4, 5.2], [30.3, 5.2], [30.2, 7.6], [17, 7.6], [17, 10.1], [3.35, 10.03]], tw: Record<number, Light[]> = {0: topRow(13.2), 2: topRow(13.3), 4: topRow(14.9), 6: topRow(15.4), 8: topRow(16.7), 10: topRow(13.1), 12: topRow(13.2), 14: topRow(13.6)};
  s.body(top, H, T, 'brick', tw); for (const [e, ls] of Object.entries(tw)) { const i = +e; lintels(b, s, top[i], top[(i + 1) % top.length], ls); }
  // stair towers on the street side, with glass beside them and a hoisting post on the roof
  for (const [t0, t1, v, u, h] of [[9.95, 12.95, 10.05, 11.3, T - 0.05], [23.15, 27.25, 7.55, 8.85, T - 0.05], [36.35, 39.35, 5.15, 6.4, T - 0.05], [50.45, 53.55, 1.45, 5.9, 8.4]]) { s.body(s.box(t0, t1, v - 0.4, u), -9, h, 'brick', {2: [stair(t1 - t0), span(0.3, 1.2, 0.1, 2.2, {...dark, bars: [1.7]})].map(l => h < 9 && l.h > 3 ? {...l, h: 4.6, bars: [1, 2, 3, 4]} : l)}); slab(b, s.fr([t1, u], [t0, u]).f, (t1 - t0) / 2, 2.75, t1 - t0, 0.22, 0.5, 'stone', -0.06); }
  for (const [t, v] of [[7, 8.4], [20, 6], [33.5, 3.8], [47, 0.2], [57, 0.2]]) { s.body(s.box(t, t + 0.36, v, v + 0.36), T - 0.1, T + 1.7, 'greyBrick'); s.body(s.box(t, t + 0.36, v + 0.3, v + 2.6), T + 0.9, T + 1.25, 'greyBrick'); }
  // round-ended balconies on one round post
  const pairs: [P2, P2, number][] = [[[3.3, -2], [16.5, -2], 1], [[16.5, -4.4], [29.7, -4.4], 1], [[29.7, -6.5], [43.4, -6.5], 2], [[48.4, -10.4], [60.3, -10.4], 1]];
  for (const [p, q, k0] of pairs) { const F = s.fr(p, q), n = Math.round(F.len / 6.2), st = F.len / n; for (let i = 0; i < n; i++) { const c = (i + 0.5) * st; for (let k = Math.max(2, k0); k < 4; k++) balcony(b, F, c - 1.25, 2.5, 1.6, f(k) + 0.05, {slab: 'stone', slabT: 0.32, railH: 0.95, rail: 'stone', rLeft: 0.75, rRight: 0.75, steps: 5}); const o = p[1] - 1.2, t = p[0] + c, y0 = k0 > 1 ? 3.2 : -9; s.body(each(8, j => [t + 0.17 * Math.cos(j * Math.PI / 4), o + 0.17 * Math.sin(j * Math.PI / 4)] as P2), y0, f(3) - 0.2, 'concrete'); } }
  s.body([[29.75, -10.5], [41.5, -10.5], [41.5, -12.05], [48.35, -12], [48.35, -9.85], [43.35, -9.85], [43.35, -6.55], [29.75, -6.55]], -9, 3.3, 'brick', {0: [[0.8, 2.6], [3.4, 5.2], [6.4, 8.2], [9.2, 11]].map(([p, q]) => span(p, q, 0.1, 2.3, {...dark, cols: 2})), 2: [span(1, 3, 0.9, 1.4, {...dark, cols: 2}), span(4, 6, 0.9, 1.4, {...dark, cols: 2})]}); slab(b, s.fr([29.75, -10.5], [41.5, -10.5]).f, 5.87, 3.05, 11.8, 0.2, 0.14, 'stone', -0.05);
}

export function buildModernKadijk1990(tools: BuildingTools) {
  const b = up(tools, 0.5, 0), s = lineAt(b, [-607.445, 239.863])([-619.15, 241.27], [-603.5, 232.1]), F = s.F, L = F.len, D = 2.0, W = 9.05, tri = (t0: number, t1: number, y: number): Light => span(t0, t1, y, 1.75, {...pale, at: [(t1 - t0) * 0.27, (t1 - t0) * 0.73]});
  // left: brick with a white panel between two rows of windows; middle: balconies in a deep slot; right: the shop block with a slanted shoulder
  s.body(s.box(0, 4.25, 0, 4.4), -9, 12.65, 'brick', {0: [span(0.35, 3.75, 0.7, 2.4, {...dark, cols: 4, bars: [1.9], shop: true}), tri(0.65, 3.6, 4.6), tri(0.65, 3.6, 7.3), span(0.3, 1.75, 10.0, 1.65, {...pale, cols: 2}), span(2.35, 3.75, 10.0, 1.65, {...pale, cols: 2})]});
  slab(b, F.f, 2.12, 6.37, 2.97, 0.92, 0.07, 'stone', -0.02); s.body(s.box(4.2, 10.15, D, 4.4), -9, 10.4, 'brick', {0: [[4.35], [7.45]].flatMap(([y]) => [span(0.4, 1.35, y, 2.1, {...pale}), span(1.8, 4.0, y + 0.5, 1.6, {...pale, cols: 3}), span(4.5, 5.45, y, 2.1, {...pale})])});
  s.body(s.box(4.2, 10.15, 0.75, 4.4), 10.35, 12.6, 'brick', {0: [span(0.35, 1.35, 11.05, 1.05, pale), span(3.1, 4.1, 11.05, 1.05, pale)]}); s.body(s.box(4.2, 10.15, 0.25, D + 0.1), -9, 4.1, 'brick', {0: [span(0.1, 0.95, 0.55, 2.15, {...pale, back: 'stone', bars: [1.6]}), span(1.5, 2.8, 1.1, 1.6, {...pale, cols: 2}), span(3.05, 4.0, 0.55, 2.15, {frame: 'red', edge: 0.1, back: 'red'}), span(4.4, 5.6, 0.55, 2.15, {...dark, back: 'greyBrick'})]});
  for (const y of [4.3, 7.4, 10.4]) balcony(b, F, 4.12, 6.12, y > 10 ? 0.8 : D, y, {o0: y > 10 ? -0.78 : -D + 0.02, slab: 'sandstone', slabT: 0.24, railH: 0.95, rail: 'red'});
  s.body([[10.1, 0], [L - 1.7, 0], [L - 0.1, 1.1], [L + 0.2, 2.0], [L + 3.0, 6.2], [L - 1, 7.0], [10.1, 4.4]], -9, 12.65, 'brick', {0: [...[4.6, 7.2, 10.0].map(y => span(0.55, 1.95, y, 1.75, {...pale, cols: 2})), span(4.3, 5.1, 10.0, 1.6, pale), span(0.5, 2.9, 0.7, 2.5, {...dark, cols: 2, shop: true}), span(3.2, 6.0, 0.7, 2.5, {...dark, cols: 3, shop: true})], 1: [span(0.2, 1.75, 0.7, 2.5, {frame: 'red', edge: 0.1, cols: 2, shop: true})], 3: [span(0.7, 2.6, 0.7, 2.5, {...dark, cols: 2, shop: true}), ...[4.6, 7.2, 10.0].map(y => span(2.6, 4.2, y, 1.7, {...pale, cols: 2}))]});
  s.body(s.box(10.12, 14.0, 0.02, 4.3), 12.6, 13.85, 'brick', {0: [span(0.9, 2.0, 12.85, 0.7, {...pale, cols: 2})]}); extrude(b, s.P, [[14.01, 12.66], [15.7, 12.66], [14.01, 13.84]], 'v', 0.02, 0.4, 'brick');
  // the white bay that turns the corner
  s.body([[L - 2.0, -0.15], [L - 1.62, -0.15], [L + 0.05, 1.0], [L + 0.4, 1.95], [L + 1.55, 3.7], [L - 0.5, 3.4], [L - 2.0, 1.5]], 4.05, 12.25, 'stone', {1: [4.75, 7.4, 10.1].map(y => span(0.12, 1.9, y, 1.85, {...dark, cols: 2})), 3: [4.75, 7.4, 10.1].map(y => span(0.12, 1.95, y, 1.85, {...dark, cols: 2}))});
  slab(b, F.f, 13.25, 3.35, 6.2, 0.72, 0.14, 'ochre', -0.04); slab(b, F.f, 13.25, 3.5, 4.6, 0.36, 0.06, 'red', 0.08); slab(b, F.f, 2.1, 3.25, 3.7, 0.42, 0.1, 'stone', -0.02); slab(b, F.f, 1.9, 1.75, 2.6, 0.32, 0.04, 'stone', -0.1);
  // the higher part behind, under a tiled slope, and the low rooms in the yard
  s.body(s.box(1.3, L - 4.2, 5.4, 12.9), -9, 15.4, 'brick', {2: yard(12.6, [4.6, 7.3, 10, 12.8]), 1: yard(7.5, [10, 12.8]), 3: yard(7.5, [10])}); extrude(b, s.P, [[4.4, 12.62], [5.42, 12.62], [5.42, 15.38], [5.3, 15.38]], 'u', 0.15, L - 1.3, 'slate'); s.body(s.box(0.02, L - 1.1, 4.35, 5.45), -9, 12.62, 'brick'); s.body(s.box(0.6, L - 4.3, 12.85, 15.9), -9, 3.5, 'greyBrick', {2: yard(13, [1.2])});
}

export function buildModernDapper1997(tools: BuildingTools) {
  const b = up(tools, -0.17, 0), L = lineAt(b, [-367.824, -93.965]), s = L([-342.96, -100.37], [-371.02, -83.36]), F = s.F, l = F.len, cell = {...pale, frame: 'greyBrick', edge: 0.09, depth: 0.26} as const, R = [3.55, 6.2, 8.8, 11.4, 14.0], w = (t: number, y: number, h = 1.35): Light => span(t, t + 0.95, y, h, cell), T = 16.45, st = 2.05;
  const xs = (t0: number, n: number) => each(n, i => t0 + i * st);
  // the long side on the tram stop: a deep gallery with an outside stair under the top floor
  s.body([[0, 0], [l, 0], [l + 0.6, 1.2], [l - 0.7, 12.4], [0, 12.55]], -9, 7.4, 'brick', {0: [...xs(0.8, 10).map(t => w(t, 1.15, 1.25)).filter((_, i) => i !== 1 && i !== 2), ...R.slice(0, 1).flatMap(y => xs(0.8, 16).map(t => w(t, y))), ...xs(0.8, 16).map(t => w(t, 5.9)), span(2.75, 3.65, 0.1, 2.1, {...dark, back: 'greyBrick'}), span(4.0, 4.9, 0.1, 2.1, {...dark, back: 'greyBrick'})], 2: yard(11, [3.7, 5.8]), 3: yard(32, [3.7, 5.8])});
  s.body(s.box(0, 4.6, 0, 12.5), 7.4, 13.7, 'brick', {0: [w(0.8, 8.8), w(2.85, 8.8), w(0.8, 11.3), w(2.85, 11.3)], 3: yard(12.5, [8.8, 11.3])}); slab(b, F.f, 2.3, 13.1, 4.6, 0.58, 0.08, 'stone', -0.03);
  s.body(s.box(4.55, 22.4, 1.7, 12.45), 7.4, 13.32, 'green', {0: [8.0, 10.65].flatMap((y, r) => each(5, i => [span(0.9 + i * 3.4, 1.85 + i * 3.4, y, 2.1, {frame: i % 2 ? 'ochre' : 'pink', edge: 0.1, back: i % 2 ? 'ochre' : 'pink'}), span(2.3 + i * 3.4, 3.5 + i * 3.4, y + 0.7, 1.35, {...pale, cols: 2})]).flat().filter(() => r >= 0)), 2: yard(17.8, [8.8, 11.4])});
  s.body(s.box(8.4, 22.35, 0.25, 1.75), 10.35, 10.6, 'concrete'); for (const t of [11, 14.6, 18.2, 21.8]) s.body(s.box(t, t + 0.2, 0.3, 0.5), 7.38, 13.35, 'greyBrick');
  { const G = s.fr([0, 0], [l, 0]).f; for (let i = 0; i < 24; i++) slab(b, G, 8.7 + i * 0.58, 10.58, 0.05, 0.95, 0.05, 'greyBrick', -0.4); slab(b, G, 15.4, 11.5, 13.9, 0.07, 0.07, 'greyBrick', -0.42); }
  for (const p of [[[4.55, 7.4], [6.85, 7.4], [6.85, 9.7], [5.6, 9.7], [4.55, 10.65]], [[6.86, 7.4], [9.1, 7.4], [6.86, 9.65]]] as P2[][]) extrude(b, s.P, p, 'v', 0.0, 0.3, 'brick');
  for (const p of [[[4.35, 10.75], [5.6, 9.68], [5.6, 10.1], [4.5, 11.05]], [[5.6, 9.68], [6.9, 9.68], [6.95, 10.1], [5.6, 10.1]], [[6.9, 9.68], [9.2, 7.38], [9.4, 7.75], [6.95, 10.1]], [[9.2, 7.38], [10.6, 7.38], [10.7, 7.75], [9.4, 7.75]]] as P2[][]) extrude(b, s.P, p, 'v', -0.1, 0.32, 'stone');
  s.body(s.box(22.35, l, 0, 12.4), 7.4, 13.3, 'brick', {0: [8.55, 11.2].flatMap(y => xs(1.0, 5).map(t => w(t, y))), 1: yard(12, [8.6, 11.2]), 2: yard(10, [8.6, 11.2])});
  s.body([[7.8, 0], [l, 0], [l + 0.55, 1.2], [l - 0.7, 12.4], [7.8, 12.5]], 13.3, T, 'brick', {0: xs(1.2, 12).map(t => w(t, 13.95)), 4: [w(3, 14), w(8, 14)], 2: [w(2, 14), w(6, 14)]});
  s.body(s.box(20.5, l + 0.05, -0.14, 0.3), -9, 3.2, 'concrete', {0: [span(2.6, 8.0, 1.15, 1.1, {...dark, cols: 6})]});
  // the short side on the Dappermarkt: a white glass bay over four floors
  const e = L([-371.02, -83.36], [-382.82, -93.67]), E = e.F;
  e.body([[0, 0], [11.4, 0], [11.4, 11.9], [0.3, 11.9]], -9, T - 0.02, 'brick', {0: [...R.flatMap((y, r) => [1.2, 7.5, 9.55].map(t => w(t, y - (r < 4 ? 0.1 : 0)))), w(3.3, 13.95), w(5.4, 13.95), span(3.4, 6.3, 0.2, 1.9, {...dark, back: 'greyBrick', cols: 3})], 2: yard(11, R.slice(1))});
  e.body(e.box(3.3, 6.45, -0.3, 0.2), 2.4, 13.0, 'stone', {0: [2.75, 5.45, 8.1, 10.7].map(y => span(0.12, 3.03, y, 2.1, {frame: 'stone', edge: 0.08, cols: 3, bars: [0.7]})), 1: [], 3: []}); e.body(e.box(11.38, E.len, 0, 11.95), -9, 13.7, 'brick', {0: [...R.slice(1, 4).flatMap(y => [w(0.4, y - 0.1), w(2.5, y - 0.1)]), span(0.35, 3.4, 0.5, 4.3, {...pale, cols: 3, bars: [2.3], shop: true})], 2: yard(4.2, R.slice(1, 4))});
  // the quiet side
  const q = L([-368, -99.92], [-349.23, -111.3]); q.body(q.box(0, q.F.len, 0, 12), -9, 13.65, 'brick', {0: [...R.slice(0, 4).flatMap(y => xs(1.0, 10).map(t => w(t, y))), span(3.0, 6.2, 0.4, 2.6, {...pale, cols: 3, bars: [1.8]}), ...[9, 13, 17].map(t => span(t, t + 1.6, 0.4, 2.4, {...dark, cols: 2}))], 1: yard(12, R.slice(0, 4))}); q.body(q.box(0, 13.7, 0, 12), 13.6, T - 0.04, 'brick', {0: xs(1.0, 6).map(t => w(t, 14.0))});
}
