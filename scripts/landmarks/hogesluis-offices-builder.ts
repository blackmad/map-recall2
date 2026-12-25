/**
 * Two offices by the Hogesluis over the Amstel. Amstel 344 (1973) stands on white posts with brick bands under a zigzag roof of six small gables;
 * Sarphatistraat 1 (1974), built for a bank, hangs a bronze grid in front of glass between pairs of dark columns.
 *
 * Metres read off grids over the panoramas of 2019 to 2023, CC BY 4.0, moved to the height of the street in front of each wall and scaled on the
 * AHN roofs and the BAG outlines. Guessed: the courts, and the depth of the roof storey behind the zigzag.
 */
import type {BuildingTools} from './cultural-builders';
import {slab, type P2} from './modern-front-kit';
import {extrude, span, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {streetLine} from './antoniesbreestraat-builder';

const dark = {frame: 'greyBrick', edge: 0.08} as const, pale = {frame: 'concrete', edge: 0.09} as const;
type Line = ReturnType<typeof streetLine>;
const lineAt = (b: BuildingTools, O: P2) => { const w = (p: number, q: number): P2 => [p - O[0], q - O[1]]; return (a: P2, c: P2) => streetLine(b, w(...a), w(...c)); };
const each = <T>(n: number, f: (i: number) => T): T[] => Array.from({length: n}, (_, i) => f(i));
/** A line along one side of a body drawn on `s`. */
const side = (b: BuildingTools, s: Line, p: P2, q: P2): Line => streetLine(b, s.at(...p), s.at(...q));

export function buildModernAmstel344(tools: BuildingTools) {
  const b = up(tools, -0.24, 0), s = lineAt(b, [-1998.612, -645.05])([-2012.9, -662.9], [-1989.6, -655.8]), R = [8.05, 11.0, 13.95, 16.9, 19.85], TOP = 23.0;
  /** One bay between two posts: three lights side by side on every floor. */
  const bays = (from: number, w: number, n: number, rows = R): Light[] => rows.flatMap(y => each(n, i => span(from + i * w + 0.32, from + (i + 1) * w - 0.28, y, 2.0, {...pale, cols: 3})));
  const bands = (l: Line, w: number, rows: number[], posts: number[], y0: number, y1: number) => { for (const y of rows) slab(b, l.F.f, w / 2, y + 2.08, w - 0.02, 0.24, 0.1, 'stone', -0.04); for (const t of posts) slab(b, l.F.f, t, y0, 0.3, y1 - y0, 0.18, 'stone', -0.04); };

  // the slender block along the river, on posts over an open terrace
  const E0: P2[] = [[28.6, -2.2], [32.7, -1.6], [36.7, -2.2], [36.8, 25.4], [32.7, 24.9], [28.5, 25.4]], east = side(b, s, [36.7, -2.2], [36.8, 25.4]), short: Light[] = R.flatMap(y => [span(0.35, 1.95, y, 2.0, {...pale, cols: 2}), span(2.15, 3.75, y, 2.0, {...pale, cols: 2})]);
  s.body(E0, 6.7, TOP, 'brick', {0: short, 1: short, 2: bays(0.1, 4.56, 6), 3: short, 4: short, 5: bays(0.1, 4.6, 6)});
  bands(east, 27.6, R, each(7, i => 0.15 + i * 4.55), 6.7, TOP); for (const [p, q] of [[E0[0], E0[1]], [E0[1], E0[2]], [E0[3], E0[4]], [E0[4], E0[5]]] as const) bands(side(b, s, p, q), 4.05, R, [0.12, 3.95], 6.7, TOP); { const w = side(b, s, [28.6, 0.0], [28.6, -2.2]); bands(w, 2.2, R, [], 6.7, TOP); }
  for (let i = 0; i < 6; i++) for (const v of [0.35, 7.2]) east.body(east.box(2.3 + i * 4.55, 2.75 + i * 4.55, v, v + 0.45), -9, 6.72, 'stone');
  east.body(east.box(3.2, 25.5, 2.6, 6.9), -9, 6.72, 'greyBrick', {0: each(5, i => span(0.4 + i * 4.4, 4.4 + i * 4.4, 2.7, 3.7, {...pale, cols: 3, bars: [2.6]}))}); s.body([[28.7, -1.9], [36.5, -1.9], [36.6, 25.2], [28.6, 25.2]], -9, 2.35, 'sandstone');
  { const G = east.F.f; slab(b, G, 13.8, 3.35, 27.2, 0.07, 0.06, 'greyBrick', -0.35); slab(b, G, 13.8, 2.85, 27.2, 0.05, 0.05, 'greyBrick', -0.35); for (let i = 0; i < 12; i++) slab(b, G, 0.4 + i * 2.43, 2.3, 0.06, 1.1, 0.05, 'greyBrick', -0.42); }
  // the roof storey: glass between white posts, set back under six gables with pale edges
  east.body(east.box(0.4, 27.2, 1.1, 7.2), TOP - 0.02, 25.4, 'greyBrick', {0: each(6, i => span(0.3 + i * 4.45, 4.2 + i * 4.45, 23.25, 1.95, {...pale, cols: 3}))}); slab(b, east.F.f, 13.8, TOP + 0.85, 27.3, 0.07, 0.06, 'stone', -0.3); for (let i = 0; i <= 12; i++) slab(b, east.F.f, 0.2 + i * 2.26, TOP - 0.05, 0.06, 0.95, 0.05, 'stone', -0.36);
  for (let i = 0; i < 6; i++) { const t = i * 4.6, w = 4.6, y = 25.35, h = 2.65; if (i) east.body(east.box(t - 0.13, t + 0.13, 0.2, 0.46), TOP - 0.02, y + 0.1, 'stone');
    extrude(b, east.P, [[t + 0.03, y], [t + w - 0.03, y], [t + w / 2, y + h]], 'v', 0.35, 7.9, 'sandstone');
    extrude(b, east.P, [[t, y - 0.02], [t + w / 2, y + h - 0.02], [t + w / 2, y + h + 0.3], [t, y + 0.28]], 'v', -1.0, 8.3, 'slate'); extrude(b, east.P, [[t + w / 2 + 0.01, y + h - 0.02], [t + w, y - 0.02], [t + w, y + 0.28], [t + w / 2 + 0.01, y + h + 0.3]], 'v', -1.0, 8.3, 'slate');
    extrude(b, east.P, [[t - 0.02, y - 0.12], [t + w / 2, y + h - 0.12], [t + w / 2, y + h + 0.36], [t - 0.02, y + 0.36]], 'v', -1.12, -0.95, 'stone'); extrude(b, east.P, [[t + w / 2 + 0.01, y + h - 0.12], [t + w + 0.02, y - 0.12], [t + w + 0.02, y + 0.36], [t + w / 2 + 0.01, y + h + 0.36]], 'v', -1.12, -0.95, 'stone'); }

  // the wing along the Sarphatistraat: tall curtained windows below, five floors of bands and posts
  s.body([[0, 0], [24.3, 0], [24.3, 1.6], [28.55, 1.6], [28.55, 14], [0.4, 14.6], [-0.4, 1.6], [0, 1.6]], 6.7, 23.3, 'brick', {0: bays(0.85, 4.46, 5), 2: bays(0.1, 4.0, 1), 4: [], 5: R.flatMap(y => [span(1.0, 4.6, y, 2.0, {...pale, cols: 3}), span(6.0, 9.6, y, 2.0, {...pale, cols: 3})])});
  bands(side(b, s, [0, 0], [24.3, 0]), 24.3, R, each(6, i => 0.8 + i * 4.46), 1.6, 23.3); s.body([[0.1, 0.75], [24.2, 0.75], [24.2, 1.7], [28.5, 1.7], [28.5, 13.9], [0.5, 14.4]], -9, 6.72, 'greyBrick', {0: each(5, i => span(0.95 + i * 4.46, 5.05 + i * 4.46, 2.6, 3.9, {...pale, cols: 3, bars: [2.7]}))}); s.body([[-0.3, -0.2], [24.4, -0.2], [24.4, 0.9], [-0.3, 0.9]], -9, 1.7, 'sandstone');
  { const G = s.F.f; slab(b, G, 12.15, 23.1, 24.3, 0.5, 0.3, 'stone', -0.05); } s.body([[5.2, 4.2], [19.6, 3.8], [19.4, 14.0], [6.2, 14.3]], 23.25, 26.6, 'concrete', {0: each(4, i => span(0.3 + i * 3.5, 3.5 + i * 3.5, 23.7, 2.3, {...pale, cols: 3}))});
  // the lower back over the water, and the glass stair between the wings
  s.body([[0.55, 14.5], [23.9, 14.0], [23.9, 23.2], [0.8, 23.1]], 7.2, 18.0, 'brick', {2: bays(0.5, 4.5, 5, [8.2, 11.4, 14.7]), 3: [8.2, 11.4, 14.7].flatMap(y => [span(0.8, 4.2, y, 2.0, {...pale, cols: 3}), span(4.6, 7.9, y, 2.0, {...pale, cols: 3})])}); { const n = side(b, s, [23.9, 23.2], [0.8, 23.1]); bands(n, 23.1, [8.2, 11.4, 14.7], each(6, i => 0.45 + i * 4.5), 2.5, 18.0); }
  s.body([[0.6, 14.6], [23.8, 14.1], [23.8, 22.75], [1.0, 22.65]], -9, 7.22, 'greyBrick', {2: each(5, i => span(0.5 + i * 4.5, 4.5 + i * 4.5, 3.1, 3.8, {...pale, cols: 3, bars: [1.9]}))}); s.body([[2, 14.4], [18.5, 14.3], [18.5, 20.6], [2, 20.7]], 17.95, 21.0, 'concrete');
  s.body([[23.95, 14.05], [28.45, 14.05], [28.45, 21.4], [23.95, 21.5]], -9, 24.2, 'concrete', {2: each(5, i => span(0.35, 4.15, 2.8 + i * 4.2, 3.9, {...pale, cols: 3, bars: [1.3, 2.6]}))});
}

export function buildModernSarphatistraat1(tools: BuildingTools) {
  const b = up(tools, -0.22, 0), s = lineAt(b, [-2074.728, -665.481])([-2101, -686.4], [-2047.8, -672.8]), rows = [9.85, 13.25, 16.65], TOP = 19.75;
  /** Glass between the columns at `cols` along line `l`, with the bronze grid hung in front of the three upper floors. */
  const lights = (from: number, to: number): Light[] => { const n = Math.max(1, Math.round((to - from) / 3.3)), p = (to - from) / n; return each(n, i => [[2.45, 2.7], [6.25, 2.6], ...rows.map((y): P2 => [y, 2.5])].map(([y, h]) => span(from + i * p + 0.12, from + (i + 1) * p - 0.12, y, h, {...dark, cols: 2}))).flat(); };
  const wall = (cols: number[]): Light[] => cols.slice(1).flatMap((c, i) => c - cols[i] > 1.6 ? lights(cols[i] + 0.4, c - 0.4) : []);
  const grid = (l: Line, w: number, cols: number[], posts = true) => {
    const G = l.F.f; for (const [y, h] of [[5.25, 0.9], [8.95, 0.78]] as P2[]) slab(b, G, w / 2, y, w + 0.44, h, 0.34, 'ochre', -0.05);
    if (posts) for (const c of cols) slab(b, G, c, -1.2, 0.56, TOP + 0.9, 0.22, 'greyBrick', -0.05);
    for (let i = 1; i < cols.length; i++) { const p = cols[i - 1] + 0.36, q = cols[i] - 0.36, n = Math.max(1, Math.round((q - p) / 1.62)); if (q - p < 1) continue; for (let k = 0; k <= n; k++) slab(b, G, p + 0.06 + k * (q - p - 0.12) / n, 9.6, 0.11, 10.6, 0.12, 'sandstone', 0.34); for (const y of [9.75, 12.55, 13.0, 15.95, 16.4, 19.3, 20.1]) slab(b, G, (p + q) / 2, y, q - p, 0.12, 0.1, 'sandstone', 0.34); for (const k of [p + 0.1, q - 0.1]) for (const y of [9.7, 13.0, 16.4]) slab(b, G, k, y, 0.08, 0.1, 0.45, 'sandstone', -0.05); }
  };
  const c1 = [0.45, 1.75, 8.95, 16.1, 23.2], c2 = [0.45, 3.25, 6.05], c3 = [1.0, 8.1, 15.2, 22.45, 23.75], L0 = side(b, s, [0.2, 15.5], [0, 0]), L1 = side(b, s, [0, 0], [24.2, 0]), L2 = side(b, s, [24.2, -0.9], [30.7, -0.9]), L3 = side(b, s, [30.7, 0], [54.9, 0]);
  s.body([[0, 0], [24.2, 0], [24.2, -0.9], [30.7, -0.9], [30.7, 0], [54.9, 0], [55.0, 12.1], [23.45, 12.2], [23.4, 15.6], [0.2, 15.5]], -9, TOP, 'greyBrick', {0: wall(c1), 2: wall(c2), 4: wall(c3), 5: lights(0.8, 11.4), 6: rows.flatMap(y => each(7, i => span(1 + i * 4.3, 4.6 + i * 4.3, y, 2.4, {...dark, cols: 2}))), 9: wall([0.45, 5.0, 14.4])});
  grid(L1, 24.2, c1); grid(L2, 6.5, c2); grid(L3, 24.2, c3); grid(L0, 15.5, [0.45, 5.0, 14.4, 15.05]); grid(side(b, s, [54.9, 0], [55.0, 12.1]), 12.1, [0.45, 11.65]);
  for (const [l, w] of [[L1, 24.2], [L2, 6.5], [L3, 24.2], [L0, 15.5]] as const) slab(b, l.F.f, w / 2, -1.2, w + 0.6, 3.6, 0.42, 'concrete', -0.05);
  s.body([[8, 1.9], [54.8, 1.9], [54.9, 12.0], [23.3, 12.1], [23.2, 15.4], [8.8, 15.4]], TOP - 0.05, 22.5, 'greyBrick', {0: each(14, i => span(0.3 + i * 3.3, 3.4 + i * 3.3, 20.2, 1.8, {...dark, cols: 2})), 4: each(4, i => span(0.4 + i * 3.4, 3.4 + i * 3.4, 20.2, 1.8, {...dark, cols: 2}))}); s.body(s.box(17, 22, 8.5, 14.5), 22.45, 24.0, 'concrete');
  // the lower steps at the back, over the Amstel side street
  s.body([[23.45, 12.25], [54.95, 12.15], [55.0, 19.0], [23.45, 18.85]], -9, 15.9, 'greyBrick', {1: [[2.45, 2.7], [6.25, 2.6], [9.85, 2.5], [13.0, 2.3]].flatMap(([y, h]) => [span(0.6, 3.3, y, h, {...dark, cols: 2}), span(3.6, 6.3, y, h, {...dark, cols: 2})]), 2: each(7, i => span(1.2 + i * 4.3, 4.6 + i * 4.3, 10.2, 2.4, {...dark, cols: 2})), 3: [span(2, 5, 6.25, 2.4, {...dark, cols: 2}), span(2, 5, 9.85, 2.4, {...dark, cols: 2})]});
  s.body([[23.45, 18.9], [55.0, 19.05], [55.1, 27.5], [23.5, 26.1]], -9, 9.0, 'greyBrick', {1: [2.9, 5.75].flatMap(y => [span(0.8, 4.0, y, 1.9, {...dark, cols: 2}), span(4.4, 7.6, y, 1.9, {...dark, cols: 2})]), 2: [2.9, 5.75].flatMap(y => each(9, i => span(0.55 + i * 3.45, 3.75 + i * 3.45, y, 1.9, {...dark, cols: 2}))), 3: [2.9, 5.75].map(y => span(1.5, 5.2, y, 1.9, {...dark, cols: 2}))});
  { const n = side(b, s, [55.1, 27.5], [23.5, 26.1]), G = n.F.f; for (let i = 0; i <= 18; i++) { slab(b, G, 0.4 + i * 1.72, 2.7, 0.1, 6.3, 0.12, 'sandstone', 0.2); if (i % 3 === 0) slab(b, G, 0.4 + i * 1.72, 5.45, 0.08, 0.1, 0.33, 'sandstone', -0.05); } for (const y of [2.7, 5.35, 8.0, 8.9]) slab(b, G, 15.8, y, 31.2, 0.12, 0.1, 'sandstone', 0.2); }
}
