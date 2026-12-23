/**
 * Rows of house fronts that belong to one large building behind them: five old fronts on the Martelaarsgracht that are one hotel, five on the
 * Vijzelstraat over one floor of shops, and the flats of 1978 on the Wijttenbachstraat with white window strips, half-round balconies and brick
 * stair towers.
 *
 * Metres read off grids over the panoramas of 2019 to 2022, CC BY 4.0, scaled on AHN roof heights and the BAG outlines.
 * Guessed: the alley and yard sides of all three, and the Dapperstraat side of the flats above the shops.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type Col, type P2} from './modern-front-kit';
import {extrude, pitched, span, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {arc, streetLine, yard} from './antoniesbreestraat-builder';

const dark = {frame: 'greyBrick', edge: 0.08} as const, pale = {frame: 'stone', edge: 0.09} as const, sash = {frame: 'stone', edge: 0.11, sill: 'stone'} as const;
type Line = ReturnType<typeof streetLine>;
const lineAt = (b: BuildingTools, O: P2) => { const w = (p: number, q: number): P2 => [p - O[0], q - O[1]]; return (a: P2, c: P2) => streetLine(b, w(...a), w(...c)); };
const each = <T>(n: number, f: (i: number) => T): T[] => Array.from({length: n}, (_, i) => f(i));
/** Sash windows centred on `ts` on every row [foot, height]. */
const sashes = (ts: number[], w: number, rows: P2[]): Light[] => ts.flatMap(t => rows.map(([y, h]) => span(t - w / 2, t + w / 2, y, h, {...sash, bars: [h * 0.55]})));
/** A bell gable with a white edge, a small double window and a hoisting beam; `y` is the top of the wall below it. */
function bell(b: BuildingTools, s: Line, c: number, half: number, y: number, top: number, col: Col) {
  const h = top - y, pts: P2[] = [[half, 0], [half, 0.12 * h], [half * 0.62, 0.22 * h], [half * 0.48, 0.42 * h], [half * 0.42, 0.72 * h]];
  for (let i = 0; i + 1 < pts.length; i++) { const [[p, y0], [q, y1]] = [pts[i], pts[i + 1]]; extrude(b, s.P, [[c - p, y + y0], [c + p, y + y0], [c + q, y + y1], [c - q, y + y1]], 'v', 0, 0.35, col); for (const k of [-1, 1]) if (p !== q) extrude(b, s.P, [[c + k * (p + 0.1), y + y0 + 0.02], [c + k * (p - 0.16), y + y0 + 0.02], [c + k * (q - 0.16), y + y1 + 0.02], [c + k * (q + 0.1), y + y1 + 0.02]], 'v', -0.08, 0.36, 'stone'); }
  extrude(b, s.P, [[c - half * 0.55, y + 0.72 * h + 0.03], [c + half * 0.55, y + 0.72 * h + 0.03], ...arc(c, y + 0.74 * h, half * 0.45, 0, 180, 6, 0.26 * h)], 'v', -0.1, 0.4, 'stone');
  slab(b, s.F.f, c, y + 0.6 * h, 0.16, 0.24, 1.2, 'greyBrick', -0.2);
}
/** A cornice of three white layers across t0..t1 with its top at `y`. */
const cornice = (b: BuildingTools, s: Line, t0: number, t1: number, y: number, h = 0.9) => { const c = (t0 + t1) / 2, w = t1 - t0; slab(b, s.F.f, c, y - h, w - 0.04, h * 0.6, 0.12, 'stone', -0.05); slab(b, s.F.f, c, y - h * 0.4, w - 0.02, h * 0.22, 0.3, 'stone', -0.05); slab(b, s.F.f, c, y - h * 0.18, w, h * 0.2, 0.46, 'stone', -0.05); };
const shop = (t0: number, t1: number, y: number, h: number, cols = 3): Light => span(t0, t1, y, h, {...dark, cols, bars: [h * 0.76], shop: true});

export function buildFrontsMartelaarsgracht(tools: BuildingTools) {
  const b = up(tools, 0.73, 0), s = lineAt(b, [-2412.531, 1317.096])([-2418.7, 1307.85], [-2396.59, 1315.93]), F = s.F, L = F.len, R3: P2[] = [[8.15, 1.8], [10.95, 1.9], [13.75, 1.65]];
  const front = (t0: number, t1: number, y1: number, c: Col, lights: Light[]) => s.body(s.box(t0, t1, 0, 4), -9, y1, c, {0: lights.map(l => ({...l, t: l.t - t0}))}, 'slate');
  const mansard = (t0: number, t1: number, y: number, dorm: number[]) => { pitched(b, s.P, [t0 + 0.05, t1 - 0.05, 0.05, 3.9], y, {kind: 'pitched', ridge: 18.12, c: 'slate', over: 0.02, run: 0.75, hipL: 0.3, hipR: 0.3}, 'brick'); for (const d of dorm) { s.body(s.box(d - 0.62, d + 0.62, -0.25, 1.4), y + 0.02, 18.2, 'stone', {0: [span(0.2, 1.04, y + 0.16, 0.72, pale)]}); } };
  // the front with a cream first floor, then two bell gables
  front(-0.02, 4.85, 16.2, 'red', [...sashes([0.8, 2.35, 3.85], 1.1, R3), ...[0.7, 2.35, 4.0].map(t => span(t - 0.55, t + 0.55, 5.1, 1.75, {...dark, cols: 2})), shop(0.35, 4.5, 1.0, 2.7, 4)]);
  slab(b, F.f, 2.4, 4.78, 4.8, 0.26, 0.12, 'stone', -0.05); slab(b, F.f, 2.4, 6.92, 4.8, 0.3, 0.2, 'stone', -0.05); for (const t of [0.12, 1.52, 3.17, 4.67]) slab(b, F.f, t, 5.04, 0.24, 1.88, 0.1, 'stone', -0.05); cornice(b, s, 0, 4.85, 17.1); mansard(0, 4.85, 17.0, [2.4]); slab(b, F.f, 2.4, 18.1, 0.16, 0.22, 1.3, 'greyBrick', -0.3);
  const g = (t0: number, t1: number, ts: number[], w: number) => { front(t0, t1, 13.6, 'brick', [...sashes(ts, w, [[5.4, 1.7], [8.05, 1.75], [10.7, 1.6]]), shop(t0 + 0.3, t1 - 0.3, 1.0, 2.7, 3)]); const c = (t0 + t1) / 2; bell(b, s, c, (t1 - t0) / 2 - 0.1, 13.58, 17.05, 'brick'); s.body(s.box(c - 0.55, c + 0.55, -0.2, 0.2), 13.75, 15.15, 'stone', {0: [span(0.12, 0.98, 13.88, 1.15, {...dark, cols: 2})]}); pitched(b, s.P, [t0 + 0.05, t1 - 0.05, 0.5, 3.95], 13.62, {kind: 'pitched', ridge: 16.6, c: 'slate', across: true, over: 0.02}, 'brick'); };
  g(4.87, 9.18, [5.95, 7.95], 1.12); g(9.2, 12.68, [10.1, 11.75], 1.0);
  // the two tall fronts on the right
  front(12.7, 18.25, 16.2, 'red', [...sashes([13.95, 15.5, 17.05], 1.06, [[5.2, 1.85], ...R3]), shop(13.0, 17.95, 1.0, 2.7, 4)]); cornice(b, s, 12.7, 18.25, 17.1); mansard(12.7, 18.25, 17.0, [14.2, 15.5, 16.8].slice(1, 2));
  front(18.27, L, 16.2, 'red', [...sashes([19.2, 20.75, 22.35], 1.1, [[7.95, 1.85], [10.7, 1.95], [13.5, 1.5]]), ...[19.3, 20.85, 22.4].map(t => span(t - 0.58, t + 0.58, 5.05, 1.75, {...dark, cols: 2, bars: [0.8]})), shop(18.6, 23.1, 1.0, 2.7, 4)]);
  { const c = (18.27 + L) / 2, w = L - 18.3; slab(b, F.f, c, 6.85, w, 0.42, 0.24, 'stone', -0.05); slab(b, F.f, c, 4.7, w, 0.3, 0.12, 'stone', -0.05); for (const t of [18.48, 20.08, 21.62, 23.25]) slab(b, F.f, t, 5.0, 0.3, 1.86, 0.1, 'stone', -0.05); } cornice(b, s, 18.27, L, 17.1); mansard(18.27, L, 17.0, [20.9]); slab(b, F.f, 20.9, 18.1, 0.16, 0.22, 1.3, 'greyBrick', -0.3);
  // dark awnings over the cafes, and the plain house behind the five fronts
  for (const [p, q] of [[0.1, 4.75], [9.4, 12.5], [12.9, 18.1], [18.5, 23.3]]) extrude(b, s.P, [[0.02, 4.3], [-1.5, 3.65], [-1.5, 3.45], [0.02, 4.1]], 'u', p, q, 'greyBrick'); slab(b, F.f, 7.0, 4.15, 4.1, 0.14, 1.2, 'green', -0.05);
  const v: Light[] = [6, 8.8, 11.6, 14.4].flatMap(y => [2, 5, 8, 11, 13.6].map(t => span(t - 0.5, t + 0.5, y, 1.6, {...sash})));
  s.body([[0, 3.95], [L - 0.9, 3.95], [20.1, 14.9], [-4.55, 19.65], [-0.95, 4.0]], -9, 18.1, 'brick', {1: v.filter(l => l.t < 10.5), 2: yard(25, [5.6, 8.4, 11.2, 14.2]), 3: v}, 'slate');
}

export function buildFrontsVijzelstraat(tools: BuildingTools) {
  const b = up(tools, 0.07, 0), s = lineAt(b, [-2721.841, -412.292])([-2723.18, -393.17], [-2728.7, -417.37]), F = s.F, L = F.len;
  const front = (t0: number, t1: number, y1: number, c: Col, lights: Light[]) => s.body(s.box(t0, t1, 0, 5), -9, y1, c, {0: lights.map(l => ({...l, t: l.t - t0}))}, 'slate');
  const sign = (t0: number, t1: number, y: number, h: number, c: Col) => slab(b, F.f, (t0 + t1) / 2, y, t1 - t0 - 0.06, h, 0.14, c, -0.05);
  // yellow brick with arched windows and a corbel table
  front(0, 4.35, 15.85, 'ochre', [...[0.95, 3.0].flatMap(t => [[5.3, 2.2], [8.35, 2.2], [11.45, 2.35]].map(([y, h]) => span(t - 0.72, t + 0.72, y, h, {...dark, cols: 2, bars: [h * 0.7]}))), shop(0.35, 4.0, 0.5, 3.7, 3)]);
  for (const y of [7.55, 10.65, 13.85]) for (const t of [0.95, 3.0]) slab(b, F.f, t, y, 1.75, 0.22, 0.1, 'red', -0.04); for (let i = 0; i < 9; i++) slab(b, F.f, 0.3 + i * 0.47, 14.45, 0.2, 0.75, 0.12, 'ochre', -0.04); slab(b, F.f, 2.17, 15.2, 4.3, 0.3, 0.24, 'ochre', -0.05); slab(b, F.f, 2.17, 15.7, 4.32, 0.2, 0.34, 'greyBrick', -0.05); sign(0, 4.35, 4.3, 0.55, 'greyBrick');
  // dark red brick up to a gable with shoulders
  front(4.37, 9.25, 14.2, 'red', [...[5.85, 7.85].flatMap(t => [[5.25, 2.3], [8.25, 2.25], [11.25, 2.3]].map(([y, h]) => span(t - 0.72, t + 0.72, y, h, {...dark, cols: 2, bars: [h * 0.72]}))), shop(4.75, 8.9, 0.5, 3.6, 4)]);
  extrude(b, s.P, [[4.4, 14.18], [9.22, 14.18], [9.22, 16.75], [4.4, 16.75]], 'v', 0, 0.35, 'red'); extrude(b, s.P, [[4.4, 16.74], [9.22, 16.74], [7.2, 17.9], [6.42, 17.9]], 'v', 0, 0.35, 'red'); for (const t of [4.62, 6.81, 9.0]) slab(b, F.f, t, t === 6.81 ? 17.6 : 16.2, t === 6.81 ? 0.86 : 0.5, t === 6.81 ? 0.75 : 1.15, 0.5, 'red', -0.42); slab(b, F.f, 6.81, 13.9, 1.55, 2.3, 0.06, 'stone', -0.02); slab(b, F.f, 6.81, 14.02, 1.3, 2.05, 0.05, 'blue', 0.03); slab(b, F.f, 6.81, 14.02, 0.09, 2.05, 0.04, 'stone', 0.075);
  for (const [p, q] of [[4.38, 6.4], [9.24, 7.22]]) extrude(b, s.P, [[p, 16.76], [q, 17.92], [q, 18.08], [p, 16.92]].map(v => v as P2).sort(() => 0), 'v', -0.06, 0.38, 'stone'); pitched(b, s.P, [4.45, 9.2, 0.36, 4.95], 14.22, {kind: 'pitched', ridge: 17.4, c: 'slate', across: true, over: 0.02}, 'red'); sign(4.37, 9.25, 4.25, 0.75, 'greyBrick');
  // narrow windows under a mansard with white dormers
  const n: P2[] = [[5.3, 2.35], [8.6, 2.3], [11.8, 1.45]];
  front(9.27, 14.95, 14.05, 'brick', [...sashes([10.3, 12.1, 13.9], 1.3, n), shop(9.6, 14.6, 0.5, 3.6, 4)]); cornice(b, s, 9.27, 14.95, 14.5, 0.75); pitched(b, s.P, [9.32, 14.9, 0.05, 4.9], 14.45, {kind: 'pitched', ridge: 16.75, c: 'slate', over: 0.02, run: 0.9, hipL: 0.05, hipR: 0.05}, 'brick'); for (const t of [10.9, 13.3]) { s.body(s.box(t - 0.65, t + 0.65, -0.2, 2), 14.53, 16.2, 'stone', {0: [span(0.2, 1.1, 14.8, 1.1, {...dark})]}); extrude(b, s.P, [[t - 0.75, 16.22], [t + 0.75, 16.22], [t, 16.65]], 'v', -0.28, 1.6, 'stone'); } sign(9.27, 14.95, 4.25, 0.62, 'greyBrick');
  // white arched lights in three rows, a cornice and one dormer with a hoisting beam
  front(14.97, 20.0, 14.35, 'brick', [...sashes([16.0, 17.45, 18.9], 1.12, [[5.3, 2.1], [8.35, 2.25], [11.45, 1.95]]), shop(15.3, 19.7, 0.5, 3.6, 4)]); for (const y of [7.45, 10.65, 13.45]) for (const t of [16.0, 17.45, 18.9]) extrude(b, s.P, [[t - 0.62, y], [t + 0.62, y], ...arc(t, y + 0.02, 0.62, 0, 180, 6, 0.26)], 'v', -0.07, 0.05, 'stone');
  cornice(b, s, 14.97, 20.0, 15.6, 1.35); pitched(b, s.P, [15.02, 19.95, 0.05, 4.9], 15.55, {kind: 'pitched', ridge: 16.6, c: 'slate', over: 0.02, run: 0.9, hipL: 0.4, hipR: 0.4}, 'brick'); s.body(s.box(16.6, 18.3, -0.25, 2.2), 15.62, 16.95, 'stone', {0: [span(0.4, 1.3, 15.75, 0.95, {...dark, cols: 2})]}); extrude(b, s.P, [[16.45, 16.97], [18.45, 16.97], [17.45, 17.45]], 'v', -0.35, 2, 'stone'); slab(b, F.f, 17.45, 17.0, 0.16, 0.24, 1.1, 'greyBrick', -0.2); sign(14.97, 20.0, 4.25, 0.62, 'greyBrick');
  // the broad white-framed front at the corner
  const c5 = sashes([21.5, 23.8], 1.75, [[5.4, 2.25], [8.35, 2.25], [11.35, 2.15]]).map(l => ({...l, cols: 2}));
  s.body([[20.02, 0], [L, 0], [25.4, -0.55], [26.8, -0.55], [27.4, 0], [28.15, 0.05], [28.15, 14], [20.02, 14]], -9, 16.75, 'red', {0: [...c5.map(l => ({...l, t: l.t - 20.02})), span(1.0, 2.35, 14.35, 1.55, {...pale, cols: 2}), span(2.45, 3.8, 14.35, 1.55, {...pale, cols: 2}), shop(0.35, 4.45, 0.5, 3.6, 4)], 2: [[5.4, 2.2], [8.35, 2.2], [11.35, 2.1]].map(([y, h]) => span(0.12, 1.28, y, h, {...sash, bars: [h * 0.5]})).concat([span(0.15, 1.25, 0.3, 2.6, {...dark})]), 5: [[5.4, 2.2], [8.35, 2.2], [11.35, 2.1]].flatMap(([y, h]) => [2.0, 5.0, 8.0, 11.0].map(t => span(t - 0.65, t + 0.65, y, h, {...sash, bars: [h * 0.55]}))).concat([shop(0.8, 5.5, 0.5, 3.4, 4), shop(6.5, 12.5, 0.5, 3.4, 5)])});
  sign(20.02, L, 4.25, 0.75, 'stone'); { const E = s.fr([28.15, 0.05], [28.15, 14]).f; slab(b, E, 7.0, 16.0, 13.9, 0.7, 0.3, 'stone', -0.06); slab(b, F.f, (20.02 + L) / 2, 16.0, L - 20.05, 0.7, 0.3, 'stone', -0.06); slab(b, s.fr([25.4, -0.55], [26.8, -0.55]).f, 0.7, 16.0, 1.4, 0.7, 0.2, 'stone', -0.06); }
  // one building behind the fronts
  s.body(s.box(0.06, 20.0, 4.95, 14.7), -9, 16.55, 'brick', {3: [6.5, 9.5, 12.8].flatMap(y => [span(3, 4.4, y, 1.6, dark), span(7, 8.4, y, 1.6, dark)])}, 'slate'); s.body(s.box(0.06, 28.07, 14.05, 17), -9, 13.9, 'brick', {2: yard(28, [6.6, 9.5]), 1: []}); s.body(s.box(0.02, 28.13, 16.95, 20.35), -9, 5.0, 'greyBrick', {1: [], 2: yard(28, [1.4])});
}

export function buildFrontsWijttenbachstraat(tools: BuildingTools) {
  const b = up(tools, -0.25, 0), L = lineAt(b, [-213.995, -578.752]), s = L([-227.28, -600.79], [-155.77, -572.16]), F = s.F, rows = [5.05, 7.95, 10.75];
  /** A strip of windows over white panels from the first floor up. */
  const strip = (q: Line, t0: number, t1: number, n: number, cols: number, ys = rows) => { q.body(q.box(t0, t1, -0.27, 0.25), 3.95, ys[ys.length - 1] + 2.1, 'stone', {0: ys.map(y => span(0.1, t1 - t0 - 0.1, y, 1.9, {frame: 'stone', edge: 0.08, cols, bars: n ? [0.6] : []}))}); };
  const loggia = (t: number, w: number, ys = rows): Light[] => ys.map(y => span(t, t + w, y - 0.5, 2.5, {frame: 'stone', edge: 0.08, depth: 1.0, cols: 3}));
  const half = (q: Line, t: number, w: number, ys = rows) => { for (const y of ys) balcony(b, q.F, t, w, 1.05, y - 0.52, {slab: 'greyBrick', slabT: 0.22, railH: 0.98, rail: 'stone', rLeft: 0.95, rRight: 0.95, steps: 5}); };
  const shops = (from: number, to: number, w: number): Light[] => { const n = Math.floor((to - from) / w), p = (to - from) / n; return each(n, i => shop(from + i * p + 0.2, from + (i + 1) * p - 0.2, 0.35, 2.7, 3)); };
  // the tall corner: 13.2 m of brick with a white attic, shops below, and the same front along the Dapperstraat
  const d = L([-240.18, -568.7], [-227.6, -600.0]), D = d.F, DL = D.len;
  s.body([[0.0, 0.02], [12.2, 0.02], [12.3, 9.95], [16.9, 25.2], [16.9, 34.65], [-0.75, 34.55], [-0.75, 0.7]], -9, 13.1, 'brick', {0: [...loggia(2.9, 2.9), ...rows.flatMap(y => [span(8.6, 9.9, y, 1.9, {...pale, cols: 2, bars: [0.6]}), span(10.6, 11.95, y, 1.9, {...pale, cols: 2, bars: [0.6]})]), shop(1.4, 5.4, 0.35, 2.7, 6), shop(6.3, 9.2, 0.35, 2.7, 3), span(9.6, 10.7, 0.2, 2.4, {...pale, back: 'greyBrick'})], 1: [], 4: yard(17.6, [5, 7.9, 10.7]), 5: [...loggia(7.2, 2.7), ...loggia(15.2, 2.7), ...loggia(26.0, 2.7), ...shops(0.6, 33.2, 4.6)]});
  s.body([[0.75, 0.85], [11.6, 0.85], [11.7, 10], [16.2, 25.3], [16.2, 34], [0, 33.9], [0, 1.4]], 13.0, 14.25, 'stone', {0: [span(0.3, 5.2, 13.2, 0.9, {...pale, cols: 5}), span(5.6, 10.4, 13.2, 0.9, {...pale, cols: 5})], 5: each(6, i => span(0.5 + i * 5.4, 4.9 + i * 5.4, 13.2, 0.9, {...pale, cols: 5}))}, 'slate');
  strip(s, 1.25, 2.85, 1, 2); half(s, 2.75, 3.1); slab(b, F.f, 6.1, 12.86, 12.2, 0.2, 0.16, 'greyBrick', -0.06); slab(b, F.f, 6.0, 3.1, 11.8, 0.62, 0.12, 'red', -0.05);
  { const G = s.fr([-0.75, 34.55], [-0.75, 0.7]); for (const t of [7.05, 15.05, 25.85]) for (const y of rows) balcony(b, G, t, 3.0, 1.05, y - 0.52, {slab: 'greyBrick', slabT: 0.22, railH: 0.98, rail: 'stone', rLeft: 0.95, rRight: 0.95, steps: 5}); const q = streetLine(b, s.at(-0.75, 34.55), s.at(-0.75, 0.7)); for (const t of [1.6, 4.4, 11.5, 18.8, 21.6, 30.0]) strip(q, t, t + 2.0, 1, 2); slab(b, q.F.f, DL / 2, 12.86, DL, 0.2, 0.16, 'greyBrick', -0.06); slab(b, q.F.f, DL / 2, 3.15, DL - 0.6, 0.5, 0.12, 'greyBrick', -0.05); }
  s.body(s.box(16.95, 24.35, 24.95, 34.65), -9, 11.45, 'brick', {2: yard(7.4, [2, 5, 7.9]), 0: yard(7.4, [5, 7.9])}); s.body([[12.35, 10.0], [17.4, 9.9], [17.2, 24.9], [16.8, 24.9]], -9, 3.1, 'greyBrick');
  // the lower part with the gate: half-round balconies, white strips, a white attic
  s.body(s.box(12.22, 24.3, 0.04, 9.9), -9, 10.75, 'brick', {0: [...loggia(0.35, 2.4, rows), ...loggia(8.3, 2.5, rows.slice(0, 2)), shop(0.3, 3.7, 0.35, 2.8, 4), span(4.5, 7.6, 0.3, 2.9, {...pale, back: 'concrete', bars: [0.5, 1.0, 1.5, 2.0, 2.5]}), span(8.4, 10.8, 0.1, 3.0, {...dark, back: 'greyBrick', cols: 2})].map(l => l.y + l.h > 10.7 ? {...l, h: 10.55 - l.y} : l), 2: yard(12, [1.4, 5, 7.9])});
  s.body(s.box(12.24, 16.35, 0.06, 7), 10.73, 13.2, 'brick', {0: [span(0.3, 2.75, 10.9, 1.7, {...dark, cols: 3}), span(3.0, 3.95, 10.9, 1.7, {...pale})]}); half(s, 12.4, 2.7, [...rows]); strip(s, 15.2, 16.25, 1, 1); strip(s, 16.75, 18.1, 1, 1, rows.slice(0, 2)); strip(s, 18.7, 20.0, 1, 1, rows.slice(0, 2)); half(s, 20.45, 2.65, rows.slice(0, 2));
  s.body(s.box(16.4, 23.6, 0.6, 7.2), 10.73, 12.35, 'stone', {0: [span(0.4, 3.0, 10.9, 1.05, {...pale, cols: 3}), span(3.6, 6.6, 10.9, 1.05, {...pale, cols: 3})]}, 'slate');
  // dwellings with brick stair towers: the towers stand in front, deep white balconies between them
  const wing = (t0: number, t1: number, H: number, depth: number, lights: Light[]) => s.body(s.box(t0, t1, 0.02, depth), -9, H, 'brick', {0: lights.map(l => ({...l, t: l.t - t0})), 2: yard(t1 - t0, H > 10 ? [1.4, 4.4, 7.2] : [1.4, 4.4])});
  const tower = (t: number, H: number, side: number) => { s.body(s.box(t, t + 3.2, -0.16, 3), -9, H, 'brick'); extrude(b, s.P, side > 0 ? [[t + 3.21, H - 2.2], [t + 4.6, H - 2.2], [t + 4.6, H - 1.5], [t + 3.21, H]] : [[t - 1.4, H - 2.2], [t - 0.01, H - 2.2], [t - 0.01, H], [t - 1.4, H - 1.5]], 'v', 0.08, 0.5, 'brick'); for (const y of [3.6, 6.3, 9.0]) for (const k of [0, 1, 2]) slab(b, F.f, t + (side > 0 ? 2.75 : 0.45), y + k * 0.5, 0.62, 0.22, 0.06, 'greyBrick', 0.14); };
  const deep = (t: number, w: number, ys: number[]): Light[] => ys.map(y => span(t, t + w, y, 2.25, {...dark, depth: 1.4, cols: 4})), porch = (t: number): Light[] => [span(t, t + 0.5, 0.65, 2.3, {...pale}), span(t + 0.65, t + 3.35, 2.05, 0.9, {...pale, cols: 5}), span(t + 3.5, t + 4.0, 0.65, 2.3, {...pale})];
  wing(24.32, 32.6, 11.95, 9.5, [...deep(25.4, 3.1, [4.1, 6.8, 9.4]), span(25.4, 28.4, 3.35, 0.6, {...pale, cols: 5}), span(27.2, 28.7, 0.3, 2.3, {...pale, back: 'stone'})]); tower(28.95, 12.45, 1);
  wing(32.62, 52.05, 10.85, 11.2, [...deep(33.8, 3.0, [3.55, 6.2]), span(34.4, 35.9, 8.9, 1.6, {...pale, cols: 2}), ...[4.25, 6.95].flatMap(y => [span(37.9, 40.2, y, 1.25, {...pale, cols: 3}), span(40.6, 41.05, y - 0.45, 1.75, pale), span(45.0, 45.45, y - 0.45, 1.75, pale), span(45.8, 47.2, y, 1.25, {...pale, cols: 2})]), span(37.6, 40.2, 9.2, 1.1, {...pale, cols: 4}), span(45.6, 48, 9.2, 1.1, {...pale, cols: 4}), ...deep(48.4, 3.0, [3.55, 6.2]), span(48.9, 50.4, 8.9, 1.6, {...pale, cols: 2}), ...porch(33.4), ...porch(38.2), ...porch(43.4), ...porch(47.9)]);
  s.body(s.box(41.3, 44.75, -0.18, 3), -9, 11.9, 'brick'); for (const [p, q] of [[33.8, 36.8], [48.4, 51.4]]) for (const y of [3.55, 6.2]) balcony(b, F, p + 0.12, q - p - 0.24, 1.15, y + 0.06, {o0: -0.95, slab: 'stone', slabT: 0.32, railH: 0.95, rail: 'greyBrick'});
  for (const [p, q, y] of [[29, 52, 8.45], [33, 52, 5.75], [28.8, 52, 3.02]] as const) slab(b, F.f, (p + q) / 2, y, q - p, 0.14, 0.27, 'stone', -0.05); tower(52.1, 11.5, 1);
  wing(52.07, 65.2, 9.5, 9.85, [...[56.6, 60.9].flatMap(t => [span(t, t + 2.9, 3.55, 1.35, {...pale, cols: 5}), ...deep(t, 2.9, [5.05]), span(t + 0.4, t + 2.4, 7.85, 1.45, {...pale, cols: 2})]), span(55.9, 56.3, 2.7, 2.2, pale), span(60.2, 60.6, 2.7, 2.2, pale), span(56.0, 56.5, 1.15, 0.55, pale), span(59.8, 60.3, 1.15, 0.55, pale)]);
  for (const t of [56.6, 60.9]) for (const y of [5.05, 7.75]) balcony(b, F, t + 0.1, 2.7, y > 7 ? 1.0 : 1.35, y + 0.05, {o0: y > 7 ? -0.05 : -1.0, slab: 'stone', slabT: 0.35, railH: 0.95, rail: 'greyBrick'});
  wing(65.22, 76.95, 10.9, 11.45, [...deep(68.4, 3.2, [3.6, 6.3]), span(69.5, 71, 8.95, 1.7, {...pale, cols: 2}), span(72.7, 74.0, 4.6, 1.2, {...pale, cols: 2}), span(74.2, 74.6, 4.4, 1.5, pale), span(72.7, 74.0, 7.3, 1.2, {...pale, cols: 2}), span(74.2, 74.6, 7.1, 1.5, pale), span(71.4, 74.2, 9.35, 0.9, {...pale, cols: 5}), ...porch(68.6), ...porch(73.0).slice(1), span(66.1, 66.9, 1.6, 1.3, {...pale})]); for (const y of [3.6, 6.3]) balcony(b, F, 68.5, 3.0, 1.15, y + 0.06, {o0: -0.95, slab: 'stone', slabT: 0.32, railH: 0.95, rail: 'greyBrick'}); tower(65.3, 11.35, 1); slab(b, F.f, 71.1, 8.4, 11.6, 0.14, 0.27, 'stone', -0.05); slab(b, F.f, 72.4, 3.02, 9.0, 0.14, 0.27, 'stone', -0.05);
}
