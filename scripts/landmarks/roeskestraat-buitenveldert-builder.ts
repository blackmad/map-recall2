/**
 * Five modern buildings that riders pass often: Roeskestraat 115 with its glass box on a brown foot, the office of 1972 on the
 * Buitenveldertselaan, the brown corner of 1993 on the Bilderdijkstraat, the white block of 1985 on the Dapperstraat and the office on the
 * Kamerlingh Onneslaan.
 *
 * Metres read off grids over the panoramas of 2016 to 2025, CC BY 4.0, scaled on the 3DBAG roofs and the BAG outlines. Guessed: courts and
 * rear walls no panorama shows, and the foot of the Bilderdijkstraat front where a tram stood before it.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type P2} from './modern-front-kit';
import {disc, extrude, span, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {type streetLine, yard} from './antoniesbreestraat-builder';
import {each, lineAt, side} from './amsteldijk-stirumstraat-builder';

const dark = {frame: 'greyBrick', edge: 0.08} as const, pale = {frame: 'stone', edge: 0.1} as const;
const arc = (x: number, y: number, r: number, from: number, to: number, n: number): P2[] => each(n + 1, i => { const a = (from + (to - from) * i / n) * Math.PI / 180; return [x + r * Math.cos(a), y + r * Math.sin(a)] as P2; });
type Line = ReturnType<typeof streetLine>;

export function buildModernRoeskestraat115(tools: BuildingTools) {
  const b = up(tools, 0.1, 0), s = lineAt(b, [-5006.629, -2825.264])([-5033.66, -2809.98], [-5049.03, -2810.94]), TOP = 12.0;
  const R: P2[] = [[-75.45, 0], [15.4, 0], [15.6, 43.95], [0.39, 44.05], [0.31, 38.6], [-75.3, 39.2]];
  // two floors of tall windows between flat brown piers, on a glass ground floor that stands back
  const bays = (L: number): Light[] => { const n = Math.floor((L - 0.8) / 1.78), o = (L - n * 1.78) / 2; return each(n, i => o + i * 1.78 + 0.26).flatMap(t => [4.85, 8.2].map(y => span(t, t + 1.26, y, 2.4, dark))); };
  const len = R.map((p, i) => Math.hypot(R[(i + 1) % 6][0] - p[0], R[(i + 1) % 6][1] - p[1]));
  s.body(R, 3.75, TOP, 'bronze', Object.fromEntries(len.map((l, i) => [i, bays(l)])));
  const F: P2[] = [[-74.3, 1.3], [14.2, 1.3], [14.4, 42.7], [1.6, 42.8], [1.5, 37.4], [-74.1, 38.0]];
  s.body(F, -9, 3.77, 'greyBrick', Object.fromEntries(F.map((p, i) => { const q = F[(i + 1) % 6], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 5.3); return [i, each(n, k => span(k * l / n + 0.2, (k + 1) * l / n - 0.2, 0.15, 3.35, {...dark, cols: 3, bars: [2.5]}))]; })));
  for (const [i, p] of R.entries()) {
    const l = side(b, s, p, R[(i + 1) % 6]), n = Math.round(l.L / 7.1);
    for (const y of [4.55, 7.85, 11.8]) slab(b, l.F.f, l.L / 2, y, l.L - 0.1, 0.12, 0.09, 'greyBrick', -0.03);
    for (let k = 0; k <= n; k++) l.body(l.box(...[0.35, 0.7].map(x => x + k * (l.L - 1.05) / n) as [number, number], 0.25, 0.6), -9, 3.77, 'stone');
  }
  // the glass box on top: broad panes from floor to floor
  const X: P2[] = [[-44.6, 1.1], [14.6, 1.1], [14.9, 38.1], [-44.4, 38.6]];
  s.body(X, TOP - 0.02, 19.9, 'blue', Object.fromEntries(X.map((p, i) => { const q = X[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 1.78); return [i, [12.25, 16.0].map(y => span(0.35, l - 0.35, y, 3.55, {frame: 'greyBrick', edge: 0.06, bar: 0.05, cols: n, depth: 0.12}))]; })));
  const g = side(b, s, X[1], X[2]); extrude(b, g.P, disc(4.2, 18.0, 1.1, 20), 'v', -0.12, -0.02, 'greyBrick'); extrude(b, g.P, disc(4.2, 18.0, 0.72, 20), 'v', -0.18, -0.12, 'blue');
}

export function buildModernBuitenveldertselaan5(tools: BuildingTools) {
  const b = up(tools, -0.89, 0), s = lineAt(b, [-4283.139, -3577.624])([-4303.16, -3500.73], [-4301.75, -3617.98]), TOP = 20.0, rows = [6.2, 9.0, 11.75, 14.5, 17.25];
  /** Long strips of glass between bands of concrete, broken by dark posts. */
  const strips = (p: number, q: number, ys = rows, n = Math.max(1, Math.round((q - p) / 14.5))): Light[] => ys.flatMap(y => each(n, i => span(p + i * (q - p) / n + 0.06, p + (i + 1) * (q - p) / n - 0.06, y, 1.2, {...dark, cols: Math.max(2, Math.round((q - p) / n / 1.45))})));
  const R: P2[] = [[-2.7, 2.3], [117.26, 0], [117.5, 15.5], [-2.67, 17.5]], U = 4.6, UP = [59.2, 64.4] as const;
  s.body(R, U, TOP, 'concrete', {0: [...strips(1.0, UP[0] - 0.15, rows.slice(1)), ...strips(UP[1] + 0.15, 118.0), span(48.2, UP[0] - 0.4, 4.75, 3.5, {...dark, cols: 7, bars: [1.8], depth: 0.5}), span(UP[0], UP[1], 5.0, 14.0, {...dark, cols: 4, depth: 0.3})], 1: [...strips(1.6, 6.8), ...strips(9.2, 13.2)], 2: strips(23, 118.5), 3: strips(2.5, 13.5)});
  const W: P2[] = [[95.8, 15.4], [115.9, 15.4], [115.5, 37.5], [96.1, 37.7]];
  s.body(W, U, TOP - 0.05, 'concrete', {1: strips(1.5, 20.8), 2: strips(1.2, 18.2), 3: strips(1.2, 20.0)});
  // over the entrance the bands climb one floor from left to right, before one tall window
  const front = side(b, s, R[0], R[1]), step = rows[1] - rows[0];
  for (let i = -1; i < 5; i++) {
    const lo = 6.2 + i * step - step + 1.2, clip = (t: number, y: number): P2 => [t, Math.min(19.05, Math.max(4.95, y))], [p, q] = UP, w = q - p, at = (y: number) => p + Math.min(1, Math.max(0, (y - lo) / step)) * w, th = step - 1.2;
    const top = lo + th, pts: P2[] = [clip(p, lo)];
    if (lo < 4.95 && lo + step > 4.95) pts.push([at(4.95), 4.95]);
    if (lo + step > 19.05 && lo < 19.05) pts.push([at(19.05), 19.05]); pts.push(clip(q, lo + step)); if (top + step > 4.95) pts.push(clip(q, top + step)); if (top + step > 19.05 && top < 19.05) pts.push([at(19.05 - th), 19.05]); pts.push(clip(p, top));
    const ring = pts.filter((c, j) => { const d = pts[(j + 1) % pts.length]; return Math.hypot(c[0] - d[0], c[1] - d[1]) > 0.02; }); if (ring.length > 2) extrude(b, front.P, ring, 'v', -0.03, 0.12, 'concrete');
  }
  // the first floor over the terrace stands out before the rest
  s.body([[0, -0.75], [43.93, -0.75], [43.93, 1.35], [0, 2.2]], 5.0, 8.55, 'concrete', {0: strips(0.4, 43.5, [6.15])});
  // a dark glass ground floor set back behind round posts, on a dark brick foot
  const foot = (r: P2[], open: number[]) => s.body(r, -9, U + 0.02, 'greyBrick', Object.fromEntries(r.map((p, i) => { const q = r[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 5.8); return [i, open.includes(i) ? each(n, k => span(k * l / n + 0.25, (k + 1) * l / n - 0.25, 1.3, 3.0, {...dark, cols: 4, bars: [2.3]})) : []]; })));
  foot([[-1.4, 4.0], [116.0, 1.9], [116.2, 15.3], [-1.4, 16.2]], [0, 1, 2, 3]); foot([[97.0, 15.2], [114.7, 15.2], [114.3, 36.3], [97.3, 36.5]], [1, 2, 3]);
  for (let i = 0; i <= 20; i++) s.body(s.box(-0.7 + i * 5.82, -0.25 + i * 5.82, 2.7 - i * 0.111, 3.15 - i * 0.111), -9, U + 0.02, 'greyBrick');
  s.body(s.box(-2.6, 113.4, -0.6, 4.1), -9, 1.12, 'greyBrick', {}, 'stone');
  for (const [p, q] of [[45.2, 52.4]]) for (const [i, y] of [0.3, 0.6, 0.9].entries()) s.body(s.box(p, q, -1.95 + i * 0.45, -0.58), -9, y, 'stone', {}, 'stone');
  // the plant rooms: a green vault and two plain boxes
  const vault = (t: number, t1: number, y1: number, r: number): P2[] => [[t, TOP - 0.02], [t1, TOP - 0.02], ...arc(t1 - r, y1 - r, r, 0, 90, 6), ...arc(t + r, y1 - r, r, 90, 180, 6)];
  extrude(b, s.P, vault(43.6, 71.3, 26.2, 3.4), 'v', 3.6, 14.4, 'green');
  s.body(s.box(-0.7, 4.1, 4.8, 14.8), TOP - 0.02, 22.9, 'concrete'); s.body(s.box(113.3, 116.0, 4.8, 10.4), TOP - 0.02, 23.0, 'concrete');
}

export function buildModernBilderdijkstraat1993(tools: BuildingTools) {
  const b = up(tools, 0.08, 0), s = lineAt(b, [-4223.644, 488.482])([-4213.44, 514.03], [-4246.31, 502.37]), rows = [5.75, 8.45, 11.15, 13.9], EAVE = 15.7;
  const R: P2[] = [[-0.36, 6.63], [-1.9, 3.0], [0, 0], [34.88, 0], [34.34, 46.92], [14.82, 46.8], [11.27, 35.97], [8.22, 27.54]];
  const at = (t0: number, step: number, n: number): Light[] => each(n, i => t0 + i * step).flatMap(t => rows.map(y => span(t, t + 1.55, y, 1.6, {frame: 'stone', edge: 0.2, bars: [0.42], sill: 'stone', depth: 0.16})));
  const win: Record<number, Light[]> = {0: at(1.2, 9, 1), 1: at(1.0, 9, 1), 2: at(2.75, 2.66, 12), 4: at(1.4, 2.71, 7), 5: at(3.55, 2.72, 3), 6: at(0.75, 2.8, 3), 7: at(0.6, 2.86, 8)};
  s.body(R, 4.75, EAVE, 'brick', {...win, 3: yard(46, rows)});
  // each window has a small pale lintel; the zinc eave leans out over the street
  for (const [e, ls] of Object.entries(win)) {
    const i = Number(e), l = side(b, s, R[i], R[(i + 1) % R.length]);
    for (const w of ls) slab(b, l.F.f, w.t, w.y + 1.6, 1.75, 0.16, 0.14, 'stone', -0.03);
    slab(b, l.F.f, l.L / 2, 4.62, l.L, 0.2, 0.1, 'stone', -0.04);
    extrude(b, l.P, [[0.3, EAVE - 0.02], [-0.28, EAVE - 0.02], [-0.32, EAVE + 0.2], [-0.62, 16.8], [0.3, 16.8]], 'u', 0.02, l.L - 0.02, 'concrete');
  }
  s.body(R.map(([t, v], i): P2 => i === 3 || i === 4 ? [t - 0.3, v + (i === 3 ? 0.3 : -0.3)] : [t + (i > 4 || i < 2 ? 0.3 : 0.1), v + (i === 5 || i === 6 ? -0.3 : 0.3)]), EAVE - 0.02, 16.7, 'concrete');
  // the pale shop floor, with glass between round columns
  const shop = (p: number, q: number): Light => span(p, q, 0.75, 3.05, {...dark, cols: Math.max(2, Math.round((q - p) / 1.25)), bars: [2.35], shop: true}), deep = (p: number, q: number, door = true): Light => span(p, q, 0.1, 3.75, {frame: 'greyBrick', depth: 1.3, cols: 2, bars: [2.4], ...(door ? {} : {back: 'sandstone' as const})}), door = (p: number, q: number): Light => span(p, q, 0.1, 2.4, {...dark, back: 'greyBrick'});
  const low: Record<number, Light[]> = {2: [shop(2.6, 7.1), shop(7.8, 12.2), shop(13.6, 17.4), shop(18.1, 22.2), shop(24.0, 28.2), shop(28.9, 32.0), door(33.2, 34.1)], 4: [door(1.1, 2.0), door(3.6, 5.1), shop(6.8, 11.2), shop(11.9, 16.9)], 5: [shop(3.3, 5.4), shop(6.1, 7.9), span(8.05, 9.15, 0.1, 3.1, {frame: 'red', back: 'glass', bars: [2.35]}), shop(9.3, 10.7)], 6: [shop(0.6, 2.1), shop(2.4, 5.5)], 7: [deep(0.9, 2.5), deep(3.2, 4.9), deep(5.7, 8.0), shop(13.5, 17.1), shop(17.8, 22.0)], 3: []};
  s.body(R, -9, 4.77, 'sandstone', low);
  for (const [i, ts] of [[2, [7.45, 17.75, 28.55]], [4, [11.55]], [5, [5.75]], [7, [2.85, 5.3, 17.45]]] as [number, number[]][]) { const l = side(b, s, R[i], R[(i + 1) % R.length]); for (const t of ts) l.body(disc(t, 0.06, 0.27, 12), -9, 4.5, 'sandstone'); }
}

/** A white room that hangs out over the street under the roof edge, with a cut front and a rounded underside. */
function hangingBay(b: BuildingTools, s: Line, t: number, y0: number, y1: number, col: 'stone' | 'sandstone') {
  const n = Math.max(1, Math.round((y1 - y0) / 3.6)), plan: P2[] = [[t - 1.02, 0.02], [t - 1.02, -0.3], [t - 0.55, -0.85], [t + 0.55, -0.85], [t + 1.02, -0.3], [t + 1.02, 0.02]], h = (y1 - y0) / n;
  const l = (w: number): Light[] => each(n, i => span(w > 1 ? 0.2 : 0.14, w - (w > 1 ? 0.2 : 0.14), y0 + i * h + 1.05, h - 1.35, {...pale, edge: 0.05, cols: 1, sill: false}));
  s.body(plan, y0, y1, col, {1: l(Math.hypot(0.47, 0.55)), 2: l(1.1), 3: l(Math.hypot(0.47, 0.55))}, 'greyBrick');
  for (const [k, y] of [[0.86, 0.22], [0.6, 0.45], [0.3, 0.62]] as const) s.body(plan.map(([p, v]): P2 => [t + (p - t) * k, v < 0 ? v * k : v]), y0 - y, y0 - y + (k > 0.8 ? 0.22 : k > 0.5 ? 0.23 : 0.17), col);
}

export function buildModernDapperstraat1985(tools: BuildingTools) {
  const b = up(tools, 0.13, 0), s = lineAt(b, [-289.606, -551.137])([-269.48, -564.27], [-283.6, -528.93]), TOP = 15.45, W = 11.5;
  const w = (t: number, y: number, wd = 1.45, h = 1.6, cols = 2): Light => span(t, t + wd, y, h, {...pale, cols, sill: 'stone'});
  // the white front of the market street
  const A: Light[] = [w(2.3, 5.2, 2.1, 1.75, 3), w(5.7, 5.5, 0.6, 1.25, 1), w(9.4, 5.2, 1.3), w(13.3, 5.2, 0.65, 1.65, 1), w(15.5, 5.2, 0.65, 1.65, 1), w(17.6, 5.2, 1.2), w(20.9, 6.05, 0.65, 0.75, 1), w(22.8, 5.2, 0.7, 1.65, 1), w(25.0, 5.2, 0.6, 1.65, 1), w(34.2, 5.2, 2.0, 1.7, 3),
    w(2.1, 7.95, 2.0, 1.65, 3), w(6.55, 8.3, 0.75, 1.0, 1), w(10.1, 7.95, 1.2), w(13.4, 7.95, 0.65, 1.65, 1), w(15.0, 7.95, 0.7, 1.65, 1), w(18.2, 7.95, 1.3), w(20.8, 7.95, 0.65, 1.65, 1), w(22.3, 8.9, 0.7, 0.75, 1), w(24.8, 7.95, 0.65, 1.65, 1), w(30.9, 8.3, 1.2, 1.3, 1), w(34.2, 7.95, 2.0, 1.65, 3),
    w(2.8, 10.6, 1.4, 1.3), w(6.1, 11.0, 1.1, 1.0, 1), w(10.2, 10.6, 1.3, 1.3), w(12.9, 10.9, 0.6, 1.5, 1), w(14.7, 10.6, 1.2, 1.3), w(18.6, 10.6, 1.3, 1.3), w(22.6, 10.6, 1.3, 1.3), w(24.9, 10.9, 0.65, 1.5, 1), w(30.9, 11.0, 1.2, 1.0, 1), w(34.9, 10.6, 1.3, 1.3), span(7.45, 8.05, 4.55, 2.0, {...pale, cols: 1}), span(7.45, 8.05, 7.45, 1.6, {...pale, cols: 1}), span(30.3, 32.5, 4.6, 2.3, {frame: 'greyBrick', depth: 0.85, cols: 2})];
  const R: P2[] = [[0, 1.0], [38.08, 1.0], [38.26, 11.0], [38.6, 13.4], [0.02, 13.4]], brickRows = [5.1, 7.7, 10.3];
  s.body([[0, 0], [38.06, 0], [38.08, 1.0], [0, 1.0]], 3.3, TOP, 'sandstone', {0: A});
  // brown brick from one pace behind the white corners
  s.body(R, 3.3, TOP, 'brick', {1: brickRows.map(y => span(6.1, 9.8, y + 0.2, 1.6, {...pale, cols: 3})), 3: each(4, i => span(13.2 + i * 3.0, 14.8 + i * 3.0, 13.55, 1.3, {...pale, cols: 2})).filter(l => l.t < 24), 4: brickRows.flatMap(y => [span(0.55, 2.2, y + 0.2, 1.6, {...pale, cols: 2}), span(2.7, 4.2, y + 0.2, 1.6, {...pale, cols: 2}), span(10.3, 11.0, y + 0.2, 1.6, {...pale, cols: 1})])});
  for (const t of [3.0, 7.05, 11.15, 15.35, 19.4, 23.4, 32.0, 36.1]) hangingBay(b, s, t, 13.1, 16.4, 'sandstone'); hangingBay(b, s, 27.9, 7.1, 16.4, 'sandstone');
  for (const y of [4.35, 7.2, 9.95]) balcony(b, s.F, y > 9 ? 6.6 : 7.3, 0.9, 0.5, y, {slab: 'stone', slabT: 0.18, railH: 1.0, steps: 4, rLeft: 0.44, rRight: 0.44, rail: 'greyBrick'});
  balcony(b, s.F, 30.2, 2.4, 0.75, 4.55, {slab: 'stone', slabT: 0.3, railH: 0.95, steps: 3, rLeft: 0.6, rRight: 0.6, parapet: 'sandstone'});
  s.body([[-0.02, -0.1], [38.08, -0.1], [38.1, 0.3], [-0.04, 0.3]], TOP - 0.02, TOP + 0.13, 'stone');
  // the shops under a slanting canopy
  s.body([[0.1, 0.5], [37.95, 0.5], [38.3, 13.3], [0.1, 13.3]], -9, 3.32, 'greyBrick', {0: each(9, i => span(0.3 + i * 4.17, 4.2 + i * 4.17, 0.4, 2.55, {...dark, cols: 3, bars: [2.0], shop: true})), 1: [span(0.4, 3.6, 0.4, 2.4, {...dark, cols: 3, shop: true}), span(6.2, 8.6, 0.05, 2.5, {frame: 'greyBrick', back: 'green', cols: 2})], 3: [span(1.0, 3.6, 0.05, 2.5, {frame: 'greyBrick', back: 'greyBrick', cols: 2}), span(9.0, 12.4, 0.4, 2.4, {...dark, cols: 3, shop: true})]});
  extrude(b, s.P, [[0.52, 3.1], [0.52, 3.3], [0.03, 3.9], [-0.95, 3.25], [-0.95, 3.1]], 'u', 0.05, 38.0, 'stone');
  // the lower brick houses behind on both streets, with white bays
  const N: P2[] = [[0.0, 13.35], [38.4, 13.35], [38.45, 25.6], [26.02, 25.6], [25.9, 19.6], [13.44, 18.5], [13.45, 23.18], [0.0, 23.18]], broad = (t: number, q: number): Light[] => brickRows.map(y => span(t, q, y + 0.2, 1.6, {...pale, cols: 3, sill: 'stone'}));
  s.body(N, -9, 13.2, 'brick', {1: [...[1.7, 5.4].flatMap(t => [4.0, 6.75, 9.45].map(y => w(t, y - 0.9 + (y > 4 ? 0.9 : 0), 0.85, 1.4, 1))), span(3.4, 4.2, 0.1, 12.3, {frame: 'blue', cols: 1, bars: [2.3, 4.6, 6.9, 9.2]})], 3: yard(6, brickRows), 6: yard(13, brickRows), 7: [...broad(6.6, 8.8), span(0.8, 2.4, 0.05, 2.5, {frame: 'greyBrick', back: 'greyBrick'}), span(3.0, 5.6, 0.05, 2.5, {frame: 'greyBrick', back: 'greyBrick', cols: 2}), span(6.6, 8.8, 0.6, 2.0, {...pale, cols: 2})]});
  // glazed white bays over the street: balconies on the west side, rooms on the east
  const w2 = side(b, s, [0, 23.18], [0, 0]), e2 = side(b, s, [38.06, 0], [38.45, 25.6]);
  const boxBay = (l: Line, p: number, q: number, y0: number, y1: number, open: boolean) => l.body([[p, 0.03], [p + 0.3, -0.72], [q - 0.3, -0.72], [q, 0.03]], y0, y1, open ? 'stone' : 'brick', {1: each(Math.round((y1 - y0) / 2.7), i => span(0.12, q - p - 0.72, y0 + (y1 - y0) / Math.round((y1 - y0) / 2.7) * i + 0.95, 1.6, {...pale, cols: open ? 4 : 3, depth: open ? 0.5 : 0.12}))}, 'greyBrick');
  boxBay(w2, 14.4, 20.0, 4.5, 12.6, true); boxBay(w2, 0.1, 4.9, 4.5, 12.6, true); boxBay(e2, 2.95, 7.0, 4.5, 12.6, true); boxBay(e2, 10.9, 14.9, 4.3, 13.0, false); boxBay(e2, 21.5, 25.5, 4.3, 12.4, false);
  // the glazed attic, set back, with its red roof line
  s.body([[24.5, 13.9], [37.0, 13.9], [36.8, 20.6], [35.4, 22.2], [26.2, 22.2]], 13.18, 15.2, 'stone', {0: [], 1: [span(0.2, 6.4, 13.55, 1.35, {...pale, cols: 6})], 2: [span(0.15, 1.95, 13.55, 1.35, {...pale, cols: 2})]});
  s.body([[24.3, 13.7], [37.3, 13.7], [37.1, 20.8], [35.5, 22.5], [26.0, 22.5]], 15.18, 15.36, 'red');
}

export function buildModernOnneslaan97(tools: BuildingTools) {
  const b = up(tools, -2.4, 0), s = lineAt(b, [-775.639, -2029.628])([-762.0, -2011.88], [-837.43, -2039.34]), TOP = 17.5, rows = [3.9, 7.5, 11.05, 14.5];
  /** Six metres of glass in every bay of 7.15 m: wide and narrow panes in turn. */
  const bays = (ts: P2[]): Light[] => ts.flatMap(([p, q]) => [...rows.map(y => span(p, q, y, 1.25, {...dark, at: each(Math.max(2, Math.round((q - p) / 1.03)), i => (i + 0.5) * (q - p) / Math.max(2, Math.round((q - p) / 1.03))), edge: 0.09})), span(p, q, 0.1, 2.75, {...dark, cols: Math.max(2, Math.round((q - p) / 1.05)), bars: [0.55, 2.0]})]);
  const run = (L: number, o = 0.5): Light[] => bays(each(Math.max(1, Math.floor((L - 0.4) / 7.15)), i => { const n = Math.max(1, Math.floor((L - 0.4) / 7.15)), st = (L - 2 * o) / n; return [o + i * st + 0.35, o + (i + 1) * st - 0.35] as P2; }));
  const R: P2[] = [[19.02, 0], [80.27, 0], [86.64, 6.36], [79.79, 13.2], [36.92, 13.14], [36.92, 10.24], [21.32, 10.2], [21.3, 14.3], [11.88, 7.19]];
  s.body(R, -9, TOP, 'brick', {0: [...bays(each(8, i => [1.15 + i * 7.15, 7.35 + i * 7.15] as P2)).filter(l => l.t < 57), span(58.2, 60.9, 0.3, 16.6, {...dark, cols: 3, bars: each(9, i => 1.7 + i * 1.65)})], 1: run(9.0), 2: run(9.7), 3: run(42.8), 7: run(11.8), 8: run(10.1)});
  s.body([[21.9, 7.9], [36.3, 7.9], [36.3, 10.1], [21.9, 10.1]], TOP - 0.02, 21.5, 'brick');
  // joints of the stone panels: one line under every row of windows
  for (const [i, p] of R.entries()) { if ([4, 5, 6].includes(i)) continue; const l = side(b, s, p, R[(i + 1) % R.length]); for (const y of [3.2, 6.7, 10.3, 13.85, 16.6]) slab(b, l.F.f, i ? l.L / 2 : 28.9, y, i ? l.L - 0.1 : 57.6, 0.05, 0.07, 'sandstone', -0.015); }
  // the low wing over the garage at the west end
  const Q: P2[] = [[-23.9, 11.6], [15.2, 11.6], [21.1, 14.4], [21.1, 22.6], [-17.35, 22.6], [-23.9, 28.9]];
  s.body(Q, -9, 4.6, 'brick', {0: [2.7, 0.5].flatMap(y => each(5, i => span(1.0 + i * 7.6, 7.4 + i * 7.6, y, 1.3, {...dark, cols: 6}))), 3: [2.7, 0.5].flatMap(y => each(5, i => span(1.0 + i * 7.6, 7.4 + i * 7.6, y, 1.3, {...dark, cols: 6}))), 5: [2.7, 0.5].flatMap(y => [span(1.2, 7.4, y, 1.3, {...dark, cols: 6}), span(9.2, 15.4, y, 1.3, {...dark, cols: 6})])});
}
