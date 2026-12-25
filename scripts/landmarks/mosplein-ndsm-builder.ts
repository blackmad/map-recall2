/**
 * Four corners of the city: the brick church on the Mosplein (1953, now the Coptic Orthodox church) with its bell gable, its columned porch and
 * the presbytery beside it; the red brick offices at Johannes Vermeerstraat 7 under a wide roof; the school of wood and furniture on the
 * Danzigerkade with its slotted top floor; and the old smithy of the NDSM yard, brick panels in a white steel frame.
 *
 * Metres read off grids over the panoramas of 2019 to 2022, CC BY 4.0, heights counted from the street in front, scaled on the AHN roofs and
 * the BAG outlines. Guessed: the courts of the school, and the walls that trees hide.
 */
import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type P2} from './modern-front-kit';
import {archHead, disc, extrude, paint, pitched, span, type Light} from './plain-front-kit';
import {solid} from './timber-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {streetLine, yard} from './antoniesbreestraat-builder';

const dark = {frame: 'greyBrick', edge: 0.08} as const, pale = {frame: 'stone', edge: 0.08} as const;
type Line = ReturnType<typeof streetLine>;
const lineAt = (b: BuildingTools, O: P2) => { const w = (p: number, q: number): P2 => [p - O[0], q - O[1]]; return (a: P2, c: P2) => streetLine(b, w(...a), w(...c)); };
const each = <T>(n: number, f: (i: number) => T): T[] => Array.from({length: n}, (_, i) => f(i));
const side = (b: BuildingTools, s: Line, p: P2, q: P2): Line => streetLine(b, s.at(...p), s.at(...q));

export function buildModernMosplein(tools: BuildingTools) {
  const b = up(tools, 0.2, 0), s = lineAt(b, [-1265.05, 2974.264])([-1276.8, 2960.0], [-1263.4, 2959.2]), W = 13.35, D = 29.45, EAVE = 10.0, TIP = 14.1;
  const tall = (ts: P2[]): Light[] => ts.map(([p, q]) => span(p, q, 4.95, 4.1, {...pale, cols: 3, bars: [0.85, 1.7, 2.55, 3.35], bar: 0.05, sill: 'stone'})), low = (ts: number[]): Light[] => ts.flatMap(t => [span(t, t + 0.7, 1.2, 1.55, {...pale}), span(t + 0.95, t + 1.65, 1.2, 1.55, {...pale})]);
  const right: P2[] = [[6.6, 8.2], [9.5, 11.1], [13.0, 14.6], [16.0, 17.7], [19.6, 21.2]], left: P2[] = [[6.4, 7.9], [9.2, 10.7], [12.0, 13.5], [14.8, 16.3], [17.6, 19.1], [20.4, 21.9]], lowR = [6.6, 9.5, 13.0, 16.0, 19.6], lowL = [6.4, 9.2, 12.0, 14.8, 17.6, 20.4];
  s.body(s.box(0, W, 0, D), -9, EAVE, 'brick', {0: [4.75, 6.6, 8.45].map(t => span(t - 0.42, t + 0.42, 8.75, 1.05, {...pale, cols: 3, bars: [0.35, 0.7], bar: 0.04})).concat(span(9.85, 11.5, 4.2, 2.8, {...pale, cols: 3, bars: [0.7, 1.4, 2.1], bar: 0.05, sill: 'stone'})), 1: [...tall(right), ...low(lowR), span(0.7, 2.0, 0.35, 2.4, {frame: 'ochre', back: 'ochre'})], 2: [span(2.6, 3.2, 9.0, 0.9, pale), span(9.6, 10.2, 9.0, 0.9, pale), span(2.2, 3.0, 4.4, 2.0, {...dark, back: 'greyBrick'}), span(7.6, 8.7, 2.0, 0.6, pale)], 3: [...tall(left.map(([p, q]): P2 => [D - q, D - p])), ...low(lowL.map(t => D - t - 1.65)), span(D - 2.6, D - 1.3, 0.35, 2.4, {frame: 'ochre', back: 'ochre'})]});
  pitched(b, s.P, [0, W, 0, D], EAVE - 0.01, {kind: 'pitched', ridge: TIP, c: 'slate', across: true, over: 0.22}, 'brick');
  const R = side(b, s, [W, 0], [W, D]), L = side(b, s, [0, D], [0, 0]);
  for (const [l, ts, lw] of [[R, right, lowR], [L, left.map(([p, q]): P2 => [D - q, D - p]), lowL.map(t => D - t - 1.65)]] as [Line, P2[], number[]][]) { for (const [p, q] of ts) archHead(b, l.F, (p + q) / 2, q - p, 9.05, 0.3, 'brick'); for (const t of lw) for (const u of [t + 0.35, t + 1.3]) archHead(b, l.F, u, 0.7, 2.75, 0.2, 'brick'); }
  const round = (F: Line['F'], t: number, y: number, r: number) => { paint(b, F, disc(t, y, r + 0.12, 16), 'stone', 0.05); paint(b, F, disc(t, y, r, 16), 'glass', 0.095); for (const [w, h] of [[2 * r, 0.05], [0.05, 2 * r]]) slab(b, F.f, t, y - h / 2, w, h, 0.05, 'stone', 0.09); };
  round(R.F, 1.5, 9.2, 0.5); round(R.F, 4.1, 9.2, 0.5); round(L.F, D - 1.5, 9.2, 0.5); round(L.F, D - 4.1, 9.2, 0.5); round(s.F, 6.6, 12.35, 0.42);
  // the bell gable, the chimney, the painted scene and the church's name
  s.body(s.box(5.45, 7.75, -0.12, 0.55), 13.3, 14.7, 'brick'); slab(b, s.F.f, 6.6, 14.68, 2.5, 0.14, 0.8, 'stone', -0.66); for (const t of [5.95, 7.25]) s.body(s.box(t - 0.22, t + 0.22, -0.1, 0.5), 14.78, 16.5, 'brick'); s.body(s.box(5.7, 7.5, -0.12, 0.52), 16.48, 16.75, 'stone'); extrude(b, s.P, [[5.75, 16.74], [7.45, 16.74], [6.6, 17.5]], 'v', -0.1, 0.5, 'brick'); s.body(s.box(6.28, 6.92, 0.0, 0.4), 15.35, 16.0, 'copper'); s.body(s.box(6.5, 6.7, 0.1, 0.3), 15.95, 16.5, 'copper');
  s.body(s.box(W - 1.6, W - 0.9, 0.6, 1.3), 10.2, 12.6, 'brick'); s.body(s.box(W - 1.66, W - 0.84, 0.54, 1.36), 12.58, 12.72, 'stone');
  slab(b, s.F.f, 7.65, 4.1, 4.0, 2.85, 0.07, 'stone', -0.02); slab(b, s.F.f, 7.65, 4.24, 3.72, 1.0, 0.05, 'green', 0.045); slab(b, s.F.f, 7.65, 5.24, 3.72, 1.55, 0.05, 'blue', 0.045); for (const [t, h] of [[6.6, 1.3], [7.5, 1.7], [8.5, 1.4]]) { slab(b, s.F.f, t, 4.4, 0.4, h, 0.05, 'ochre', 0.09); paint(b, s.F, disc(t, 4.4 + h + 0.18, 0.2, 10), 'ochre', 0.15); }
  slab(b, s.F.f, 7.6, 3.1, 5.2, 0.85, 0.07, 'stone', -0.02); for (const [y, w] of [[3.62, 4.6], [3.28, 4.4]]) slab(b, s.F.f, 7.6, y, w, 0.13, 0.05, 'blue', 0.045);
  // the porch: white columns and a pediment on a brick terrace, steps beside it
  s.body(s.box(0.02, 4.65, -4.0, 0.05), -9, 3.15, 'brick'); slab(b, side(b, s, [0, -4], [4.65, -4]).F.f, 2.33, 3.05, 4.75, 0.16, 0.12, 'stone', -0.05); { const f = side(b, s, [0.02, -4], [4.65, -4]).F; for (const t of [0.8, 1.6, 2.4, 3.2, 4.0]) slab(b, f.f, t, 2.35, 0.28, 0.4, 0.05, 'greyBrick', -0.005); }
  for (const t of [0.3, 0.75, 3.9, 4.35]) for (const v of t > 0.5 && t < 4 ? [-3.75] : [-3.75, -2.1, -0.4]) s.body(s.box(t - 0.13, t + 0.13, v - 0.13, v + 0.13), 3.1, 5.4, 'stone'); s.body(s.box(-0.15, 4.8, -4.15, 0.02), 5.38, 5.75, 'stone'); pitched(b, s.P, [-0.1, 4.75, -4.1, 0], 5.74, {kind: 'pitched', ridge: 7.7, c: 'red', across: true, over: 0.12}, 'stone'); { const f = side(b, s, [-0.1, -4.1], [4.75, -4.1]).F; paint(b, f, disc(2.42, 6.42, 0.42, 12), 'blue', 0.05); }
  s.body(s.box(1.2, 3.5, -0.25, 0.05), 3.1, 5.0, 'ochre'); for (let i = 0; i < 9; i++) s.body(s.box(4.6 + i * 0.42, 5.04 + i * 0.42, -1.75, -0.02), -9, 2.95 - i * 0.33, 'sandstone'); s.body(s.box(4.62, 8.6, -1.95, -1.73), -9, 1.6, 'brick');
  // the lean-to on the left, and the presbytery with its broad dormers
  s.body(s.box(-2.0, 0.05, 24.6, 29.4), -9, 6.3, 'brick', {0: [span(0.4, 1.5, 0.4, 2.2, {frame: 'ochre', back: 'ochre'})], 3: [span(1.0, 1.8, 4.3, 1.1, pale), span(3.0, 3.8, 4.3, 1.1, pale), span(2.0, 2.9, 1.4, 1.3, pale)]}); extrude(b, s.P, [[-2.25, 6.15], [0.02, 7.0], [0.02, 7.2], [-2.25, 6.35]], 'v', 24.45, 29.55, 'slate'); extrude(b, s.P, [[-2.0, 6.28], [0.02, 6.28], [0.02, 7.02]], 'v', 24.62, 29.38, 'brick');
  const p: P2[] = [[W - 0.05, 23.15], [26.2, 23.4], [26.2, 29.65], [W - 0.05, 29.4]], up2 = [[0.5, 1.5], [2.7, 3.7], [5.9, 6.9], [8.5, 9.7], [10.9, 12.0]].map(([x, y]) => span(x, y, 4.3, 1.3, {...pale, cols: 2, sill: 'stone'}));
  s.body(p, -9, 6.35, 'brick', {0: [...up2, span(0.9, 3.4, 1.0, 1.9, {...pale, cols: 3}), span(5.6, 6.7, 0.3, 2.6, {...pale, cols: 1}), span(8.5, 11.9, 1.0, 1.9, {...pale, cols: 4})], 1: [span(0.8, 1.8, 4.2, 1.3, {...pale, cols: 2}), span(4.4, 5.4, 4.2, 1.3, {...pale, cols: 2}), span(4.2, 5.6, 1.1, 1.5, {...pale, cols: 2})], 2: [span(2.5, 3.7, 4.4, 1.2, {...pale, cols: 2}), span(5.8, 6.3, 4.4, 1.2, pale), span(5.6, 6.1, 2.2, 0.5, pale), span(9.0, 10.1, 0.4, 2.3, {frame: 'greyBrick', back: 'greyBrick'})]});
  pitched(b, s.P, [W - 0.02, 26.2, 23.3, 29.5], 6.34, {kind: 'pitched', ridge: 8.5, c: 'slate', over: 0.2}, 'brick'); s.body(s.box(15.3, 24.9, 23.9, 28.9), 6.9, 8.35, 'stone', {0: each(5, i => span(0.25 + i * 1.85, 1.9 + i * 1.85, 7.15, 0.95, {...pale, cols: 2})), 2: each(5, i => span(0.25 + i * 1.85, 1.9 + i * 1.85, 7.15, 0.95, {...pale, cols: 2}))}); extrude(b, s.P, [[23.6, 8.33], [29.2, 8.33], [26.4, 9.2]], 'u', 15.1, 25.1, 'slate');
  s.body(s.box(26.15, 27.55, 23.95, 27.0), -9, 5.9, 'brick', {1: [span(0.9, 1.9, 0.4, 2.3, {frame: 'greyBrick', back: 'greyBrick'})]});
}

export function buildModernVermeerstraat(tools: BuildingTools) {
  const b = up(tools, 0.1, 0), s = lineAt(b, [-3217.196, -876.681])([-3222.8, -867.5], [-3226.4, -883.7]), W = 16.6, D = 25.5, TOP = 13.6;
  const rows: P2[] = [[1.55, 1.5], [4.25, 2.2], [7.95, 1.85], [11.1, 1.75]], lights = (ps: P2[]): Light[] => rows.flatMap(([y, h]) => ps.map(([p, q]) => span(p, q, y, h, {...pale, cols: q - p > 1 ? 2 : 1, bars: [h - 0.4], sill: 'sandstone'})));
  const flip = (L: number, ps: P2[]) => ps.map(([p, q]): P2 => [L - q, L - p]), f: P2[] = [[0.7, 2.1], [3.3, 4.0], [4.5, 5.2]], long: P2[] = [[1.5, 2.3], [2.9, 4.2], [4.8, 5.6], [7.5, 8.3], [8.8, 10.3], [10.8, 11.6]], LS = [...long, ...flip(D, long)];
  const ring: P2[] = [[0, 0], [6.7, 0], [6.7, 1.4], [9.9, 1.4], [9.9, 0], [W, 0], [W, D], [0, D]];
  s.body(ring, -9, TOP, 'brick', {0: lights(flip(6.7, f)), 2: [span(0.5, 2.7, 0.3, 3.0, {...pale, cols: 2, bars: [2.3]}), ...rows.slice(1).map(([y, h]) => span(0.6, 2.6, y, h, {...pale, cols: 2, bars: [h - 0.4]}))], 4: lights(f), 5: lights(LS), 6: yard(W, [1.55, 4.7, 8.0, 11.1]), 7: lights(LS)});
  const lines: [Line, number, P2[]][] = [[side(b, s, [0, 0], [6.7, 0]), 6.7, flip(6.7, f)], [side(b, s, [9.9, 0], [W, 0]), 6.7, f], [side(b, s, [W, 0], [W, D]), D, LS], [side(b, s, [0, D], [0, 0]), D, LS], [side(b, s, [W, D], [0, D]), W, []]];
  for (const [l, w, ps] of lines) {
    // pale courses between the lower windows, thin lines higher up, small rails before the first-floor doors
    for (const y of [0.85, 3.12]) slab(b, l.F.f, w / 2, y, w - 0.02, 0.26, 0.05, 'sandstone', -0.01); const cuts = [...ps].sort((p, q) => p[0] - q[0]); if (ps.length) for (const y of [1.62, 2.35]) { let t = 0; for (const [p, q] of [...cuts, [w, w] as P2]) { if (p - t > 0.35) slab(b, l.F.f, (t + p) / 2, y, p - t - 0.16, 0.26, 0.05, 'sandstone', -0.01); t = q; } }
    for (const y of [7.05, 10.35]) slab(b, l.F.f, w / 2, y, w - 0.02, 0.14, 0.09, 'stone', -0.02); for (const [p, q] of ps) { slab(b, l.F.f, (p + q) / 2, 4.95, q - p + 0.12, 0.06, 0.06, 'greyBrick', 0.05); slab(b, l.F.f, (p + q) / 2, 4.3, q - p - 0.05, 0.6, 0.05, 'stone', -0.06); }
  }
  // the grey cornice stepping out, a low glazed attic behind it, and the wide roof
  s.body(ring.map(([t, v]): P2 => [t, v]), TOP, 13.8, 'stone'); s.body([[-0.25, -0.25], [6.9, -0.25], [6.9, 1.2], [9.7, 1.2], [9.7, -0.25], [W + 0.25, -0.25], [W + 0.25, D + 0.25], [-0.25, D + 0.25]], 13.8, 14.3, 'sandstone'); s.body([[-0.55, -0.55], [W + 0.55, -0.55], [W + 0.55, D + 0.55], [-0.55, D + 0.55]], 14.3, 14.85, 'sandstone', {}, 'slate');
  s.body(s.box(1.3, W - 1.3, 1.3, D - 1.3), 14.8, 16.2, 'stone', {0: each(5, i => span(0.4 + i * 2.7, 2.7 + i * 2.7, 15.05, 0.85, {...pale, cols: 2})), 1: each(8, i => span(0.4 + i * 2.8, 2.8 + i * 2.8, 15.05, 0.85, {...pale, cols: 2})), 2: each(5, i => span(0.4 + i * 2.7, 2.7 + i * 2.7, 15.05, 0.85, {...pale, cols: 2})), 3: each(8, i => span(0.4 + i * 2.8, 2.8 + i * 2.8, 15.05, 0.85, {...pale, cols: 2}))});
  s.body(s.box(-0.5, W + 0.5, -0.5, D + 0.5), 16.15, 16.45, 'stone'); { const q = (t: number, v: number, y: number): [number, number, number] => { const k = s.P.A(t, v); return [k[0], y, k[1]]; }; solid(b, [q(-0.6, -0.6, 16.44), q(W + 0.6, -0.6, 16.44), q(W + 0.6, D + 0.6, 16.44), q(-0.6, D + 0.6, 16.44)], [q(8.2, 6.7, 19.6), q(8.4, 6.7, 19.6), q(8.4, 19, 19.6), q(8.2, 19, 19.6)], 'slate'); }
}

export function buildModernDanzigerkade(tools: BuildingTools) {
  const b = up(tools, 0.1, 0), s = lineAt(b, [-3624.73, 2946.888])([-3629.2, 2983.2], [-3653.3, 2963.0]), W = 31.4, D = 59, TOP = 17.75;
  const walls: Record<number, Light[]> = {}; for (const [k, L] of [[0, W], [1, D], [2, W], [3, D]] as [number, number][]) {
    const n = Math.round(L / 7.8), p = L / n, m = Math.floor((L - 0.8) / 1.35), o = (L - m * 1.35) / 2, g = Math.round(L / 3.92), q = L / g;
    walls[k] = [...each(n, i => [6.2, 9.95].map(y => span(i * p + 1.3, (i + 1) * p - 1.2, y, 2.1, {...dark, cols: 4, bars: [1.5]}))).flat(), ...each(m, i => span(o + i * 1.35 + 0.3, o + i * 1.35 + 1.05, 13.9, 3.45, {...dark, bars: [1.3, 2.7], edge: 0.06, reveal: 'sandstone'})), ...each(g, i => i % 3 === 1 ? [span(i * q + 0.95, i * q + 2.95, 0.4, 3.75, {frame: 'greyBrick', cols: 2, bars: [2.8]})] : [span(i * q + 0.95, i * q + 2.95, 0.5, 2.6, {frame: 'greyBrick', cols: 2}), span(i * q + 1.6, i * q + 2.3, 3.85, 0.65, {frame: 'greyBrick'})]).flat()];
  }
  s.body(s.box(0, W, 0, D), -9, TOP, 'brick', walls);
  for (const [l, L] of [[side(b, s, [0, 0], [W, 0]), W], [side(b, s, [W, 0], [W, D]), D], [side(b, s, [W, D], [0, D]), W], [side(b, s, [0, D], [0, 0]), D]] as [Line, number][]) {
    const m = Math.floor((L - 0.8) / 1.35), o = (L - m * 1.35) / 2, n = Math.round(L / 7.8), p = L / n; for (let i = 0; i <= m; i++) { const [x0, x1] = [i ? o + i * 1.35 - 0.28 : 0, i < m ? o + i * 1.35 + 0.28 : L]; slab(b, l.F.f, (x0 + x1) / 2, 15.2, x1 - x0, TOP - 15.2, 0.06, 'sandstone', -0.01); } slab(b, l.F.f, L / 2, 17.4, L, 0.42, 0.07, 'sandstone', -0.005);
    for (let i = 0; i < n; i++) for (const y of [8.32, 12.07]) slab(b, l.F.f, i * p + p / 2 + 0.05, y, p - 2.4, 0.2, 0.14, 'bronze', -0.02);
  }
  s.body(s.box(-1.7, 0.05, 14.8, 44.3), -9, 9.0, 'brick', {3: each(4, i => [span(1.0 + i * 7.3, 6.0 + i * 7.3, 5.9, 2.0, {...dark, cols: 4}), span(1.4 + i * 7.3, 3.6 + i * 7.3, 0.5, 3.4, {...dark, cols: 2, bars: [2.5]}), span(4.4 + i * 7.3, 5.8 + i * 7.3, 0.9, 2.2, dark)]).flat()}); for (const bx of [[13.5, 22.7, 47.2, 50.7], [13.3, 22.6, 7.8, 12.0]] as [number, number, number, number][]) s.body(s.box(...bx), TOP - 0.05, 20.2, 'sandstone');
}

export function buildModernNdsmSmederij(tools: BuildingTools) {
  const b = up(tools, 0.1, 0), s = lineAt(b, [-2564.139, 3849.343])([-2564.3, 3821.0], [-2536.7, 3856.5]), W = 45, D = 36.5, EAVE = 10.35, TIP = 15.15, big = {frame: 'greyBrick', edge: 0.07} as const;
  const hi = (ps: P2[]): Light[] => ps.map(([p, q]) => span(p, q, 5.5, 3.75, {...big, cols: Math.max(1, Math.round((q - p) / 1.2)), bars: [1.9]})), lo = (ps: P2[]): Light[] => ps.map(([p, q]) => span(p, q, 0.5, 4.65, {...big, cols: Math.max(1, Math.round((q - p) / 1.2)), bars: [2.8]})), door = (p: number, q: number, c: Col, h = 2.8): Light => span(p, q, 0.4, h, {frame: c, back: c, cols: 2});
  const front = [...hi([[2.4, 4.45], [4.7, 6.75], [7.0, 9.0], [13.6, 15.8], [16.0, 18.0], [18.3, 20.3], [22.7, 24.7], [25.0, 27.0], [27.3, 29.3], [36.3, 38.3], [38.6, 40.6], [40.9, 42.7]]), ...lo([[7.0, 9.0], [9.3, 11.3], [11.6, 13.6], [14.0, 15.8], [16.0, 18.0], [18.3, 20.3], [31.7, 33.7], [34.0, 36.0], [36.3, 38.3], [38.6, 40.6]]), door(2.45, 4.45, 'red', 4.6), door(20.6, 22.4, 'green'), door(25.0, 27.0, 'greyBrick'), door(0.4, 1.4, 'stone', 2.2)];
  const back = [...hi([[4.8, 6.9], [7.1, 9.0], [9.3, 11.3], [11.5, 13.5], [18.4, 20.3], [20.6, 22.4], [27.3, 29.3], [29.6, 31.4], [31.7, 33.7], [34.0, 36.0], [38.6, 40.5]]), ...lo([[7.1, 9.0], [9.3, 11.3], [11.5, 13.5], [18.4, 20.3], [20.6, 22.4], [29.6, 31.4], [31.7, 33.7], [34.0, 36.0]])];
  const sides = each(6, i => [...hi(i % 3 === 1 ? [[i * 6.08 + 0.5, i * 6.08 + 2.0], [i * 6.08 + 4.2, i * 6.08 + 5.8]] : [[i * 6.08 + 2.4, i * 6.08 + 4.0], [i * 6.08 + 4.2, i * 6.08 + 5.8]]), ...lo(i % 2 ? [[i * 6.08 + 0.5, i * 6.08 + 2.0], [i * 6.08 + 2.4, i * 6.08 + 4.0]] : [[i * 6.08 + 2.4, i * 6.08 + 4.0]])]).flat();
  s.body(s.box(0, W, 0, D), -9, EAVE, 'brick', {0: front, 1: sides, 2: back, 3: sides}); pitched(b, s.P, [0, W, 0, D], EAVE - 0.01, {kind: 'pitched', ridge: TIP, c: 'concrete', across: true, over: 0.3}, 'bronze');
  // the white steel frame round the brick, and louvres in the gables
  for (const [l, L, step] of [[side(b, s, [0, 0], [W, 0]), W, 2.3], [side(b, s, [W, D], [0, D]), W, 2.3], [side(b, s, [W, 0], [W, D]), D, 2.03], [side(b, s, [0, D], [0, 0]), D, 2.03]] as [Line, number, number][]) {
    const n = Math.floor((L - 0.1) / step), main = Math.round(6.1 / step); for (const [y, h] of [[5.18, 0.18], [9.4, 0.32]]) slab(b, l.F.f, L / 2, y, L + 0.1, h, 0.1, 'stone', -0.02); for (let i = 0; i <= n; i++) slab(b, l.F.f, 0.12 + i * step, -9, i % main ? 0.13 : 0.32, 18.35, i % main ? 0.08 : 0.14, 'stone', -0.02);
    if (L < 40) continue; for (let k = 0; k < 9; k++) { const y = 10.75 + k * 0.45, r = (y + 0.35 - EAVE) / (TIP - EAVE) * W / 2 + 0.4; slab(b, l.F.f, W / 2, y, W - 2 * r, 0.12, 0.06, 'greyBrick', -0.01); } for (let i = 2; i <= n - 1; i++) { const t = 0.12 + i * step, h = EAVE + (1 - Math.abs(t - W / 2) / (W / 2)) * (TIP - EAVE) - 0.35; if (h > 10.8) slab(b, l.F.f, t, 9.7, 0.1, h - 9.7, 0.11, 'greyBrick', -0.01); }
  }
  // roof lights: low glass ridges down both slopes
  { const q = (t: number, v: number, y: number): [number, number, number] => { const k = s.P.A(t, v); return [k[0], y, k[1]]; }, y = (t: number) => EAVE + (1 - Math.abs(t - W / 2) / (W / 2)) * (TIP - EAVE) + 0.05; for (const v of [6.5, 12.4, 18.4, 24.4, 30.4]) for (const [t0, t1] of [[2, 22.2], [22.8, 43]]) { solid(b, [q(t0, v - 1.2, y(t0)), q(t0, v + 1.2, y(t0)), q(t0, v, y(t0) + 1.0)], [q(t1, v - 1.2, y(t1)), q(t1, v + 1.2, y(t1)), q(t1, v, y(t1) + 1.0)], 'blue'); } }
  // the white landing along the front, on slanting posts, with a flight down at its right
  s.body(s.box(11.2, 29.6, -2.3, 0.02), 5.55, 5.8, 'stone'); { const l = side(b, s, [11.2, -2.3], [29.6, -2.3]); slab(b, l.F.f, 9.2, 5.6, 18.4, 2.05, 0.12, 'stone', -0.12); slab(b, side(b, s, [11.2, 0], [11.2, -2.3]).F.f, 1.15, 5.6, 2.3, 2.05, 0.12, 'stone', -0.12); }
  for (const t of [13.6, 17.9, 22.2, 27.4]) extrude(b, s.P, [[t - 0.16, -0.5], [t + 0.16, -0.5], [t - 0.5, 5.6], [t - 0.85, 5.6]], 'v', -2.0, -1.7, 'stone'); extrude(b, s.P, [[29.55, 5.55], [35.2, 0.2], [35.2, 1.3], [29.55, 6.85]], 'v', -2.32, -2.2, 'stone'); extrude(b, s.P, [[29.55, 5.55], [35.2, 0.2], [35.2, 1.3], [29.55, 6.85]], 'v', -1.02, -0.9, 'stone'); for (let i = 0; i < 17; i++) s.body(s.box(29.55 + i * 0.33, 29.95 + i * 0.33, -2.2, -1.02), 5.35 - i * 0.32, 5.45 - i * 0.32, 'greyBrick');
}
