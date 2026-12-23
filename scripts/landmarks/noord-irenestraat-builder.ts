/**
 * Buildings of the last forty years, most of them in Noord: the college at Rode Kruisstraat 14 (three brick gables beside a dark gym), the
 * tower and the low block at the Bosrankstraat, the flats at Papaverweg 45-121, the butcher's corner in the Kleine Wittenburgerstraat, and the
 * charity lotteries' office in the Prinses Irenestraat under its roof of metal leaves.
 *
 * Metres read off grids over the panoramas of 2019 to 2022, CC BY 4.0, heights counted from the street in front, scaled on the AHN roofs and
 * the BAG outlines. Guessed: rear walls that trees hide, and the number of leaves on the roof.
 */
import type {BuildingTools} from './cultural-builders';
import {slab, type P2} from './modern-front-kit';
import {extrude, pitched, span, type Light} from './plain-front-kit';
import {solid} from './timber-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {streetLine, yard} from './antoniesbreestraat-builder';

const dark = {frame: 'greyBrick', edge: 0.08} as const, pale = {frame: 'stone', edge: 0.09} as const;
type Line = ReturnType<typeof streetLine>;
const lineAt = (b: BuildingTools, O: P2) => { const w = (p: number, q: number): P2 => [p - O[0], q - O[1]]; return (a: P2, c: P2) => streetLine(b, w(...a), w(...c)); };
const each = <T>(n: number, f: (i: number) => T): T[] => Array.from({length: n}, (_, i) => f(i));
const side = (b: BuildingTools, s: Line, p: P2, q: P2): Line => streetLine(b, s.at(...p), s.at(...q));

export function buildModernRodeKruisstraat(tools: BuildingTools) {
  const b = up(tools, -0.15, 0), s = lineAt(b, [-67.063, 3212.686])([-23.74, 3210.87], [-90.67, 3252.37]), EAVE = 12.35, TIP = 15.15;
  /** Upper windows (two floors) and the wide glass below, as [from, to] pairs. */
  const wins = (hi: P2[], lo: P2[]): [Light[], Light[]] => [hi.flatMap(([p, q]) => [4.6, 8.25].map(y => span(p, q, y, 3.0, {...dark, cols: q - p > 1.4 ? 2 : 1}))), lo.map(([p, q]) => span(p, q, 0.55, 3.05, {...dark, cols: Math.max(2, Math.round((q - p) / 1.6)), bars: [2.3]}))];
  const gable = wins([[1.2, 1.75], [2.7, 3.2], [5.4, 7.3], [11.3, 13.3], [15.4, 15.95], [16.9, 17.45]], [[1.1, 7.3], [11.3, 17.5]]), long = wins([[1.2, 3.2], [4.0, 4.6], [5.5, 7.5], [15.6, 17.6]], [[1.9, 8.3], [14.4, 19.4]]), end = wins([[2.4, 4.4], [8.0, 8.6]], [[1.6, 4.9], [6.3, 8.6]]), plainSide = wins([[2.0, 4.0], [8.0, 8.6], [12.0, 14.0]], [[2.0, 7.0], [10.0, 15.0]]);
  /** One brick house under a gabled roof: pale brick below, dark brick above. */
  const house = (box: [number, number, number, number], across: boolean, w: Partial<Record<number, [Light[], Light[]]>>) => {
    const ring = s.box(...box), low: Record<number, Light[]> = {}, hi: Record<number, Light[]> = {}; for (const [k, v] of Object.entries(w)) { hi[+k] = v![0]; low[+k] = v![1]; }
    s.body(ring, -9, 4.35, 'sandstone', low); s.body(ring, 4.35, EAVE, 'brick', hi); pitched(b, s.P, box, EAVE - 0.01, {kind: 'pitched', ridge: TIP, c: 'slate', across, over: 0.04}, 'brick');
  };
  house([35.8, 54.8, 0, 37.8], true, {0: gable, 2: gable}); house([57.0, 78.8, 0, 10.8], false, {0: long, 1: end, 2: wins([[14, 16], [18, 18.6]], [])}); house([60.0, 78.8, 19.0, 37.8], false, {1: gable, 2: plainSide, 3: wins([[3, 5], [12, 14]], [[3, 7]])}); house([3.0, 27.75, 28.0, 38.7], false, {1: end, 2: long, 3: end});
  // the gym: dark ribbed metal with two long strips of glass
  s.body(s.box(0, 27.8, 0, 18.8), -9, 13.1, 'greyBrick', {0: [4.35, 10.8].flatMap(y => each(5, i => span(2.6 + i * 4.4, 6.9 + i * 4.4, y, 0.75, {frame: 'bronze', edge: 0.05, cols: 3}))), 2: [4.35, 10.8].flatMap(y => each(5, i => span(2.6 + i * 4.4, 6.9 + i * 4.4, y, 0.75, {frame: 'bronze', edge: 0.05, cols: 3}))), 3: [span(3, 9, 10.8, 0.75, {frame: 'bronze', edge: 0.05, cols: 3}), span(10, 16, 10.8, 0.75, {frame: 'bronze', edge: 0.05, cols: 3})]});
  for (let i = 0; i < 28; i++) slab(b, s.F.f, 0.45 + i, -9, 0.12, 13.25, 0.075, 'bronze', -0.02);
  // the glass halls between them, each with a flat gable of its own
  const hall = (box: [number, number, number, number], across: boolean, k: Record<number, number>) => { const w: Record<number, Light[]> = {}; for (const [e, L] of Object.entries(k)) { const n = Math.max(2, Math.round(L / 4)), p = (L - 0.5) / n; w[+e] = each(n, i => [[0.5, 3.6], [4.5, 3.5], [8.15, 3.55]].map(([y, h]) => span(0.3 + i * p, 0.2 + (i + 1) * p, y, h, {frame: 'concrete', edge: 0.07, cols: 3, bars: []}))).flat(); } s.body(s.box(...box), -9, 11.9, 'concrete', w); pitched(b, s.P, box, 11.89, {kind: 'pitched', ridge: 12.6, c: 'concrete', across, over: 0.02}, 'concrete'); };
  hall([27.75, 35.85, 1.0, 36.8], true, {0: 8.1, 2: 8.1}); hall([54.75, 60.05, 0.95, 36.85], true, {2: 5.3}); hall([60.0, 75.4, 10.75, 19.05], false, {1: 8.3}); hall([3.8, 27.8, 18.75, 28.05], false, {3: 9.3});
}

export function buildModernBosrankstraat(tools: BuildingTools) {
  const b = up(tools, -0.52, 0), s = lineAt(b, [-1740.91, 3455.841])([-1717.8, 3463.2], [-1745.3, 3480.8]), T0 = 1.6, T1 = 30.9, W = T1 - T0, D = 14.9, TOP = 30.4;
  const A: P2[] = [[1.9, 2.35], [3.5, 4.0], [5.1, 7.2], [8.3, 8.8], [10.1, 11.1], [12.5, 13.4], [15.2, 17.4], [18.2, 18.7], [20.7, 21.2], [22.4, 23.3], [24.8, 25.9], [26.9, 27.4]], B: P2[] = [[1.8, 2.7], [4.0, 4.5], [5.9, 7.0], [8.1, 8.6], [10.2, 10.7], [12.0, 14.2], [14.95, 16.0], [17.0, 17.5], [19.4, 20.3], [21.9, 22.4], [23.7, 24.2], [25.3, 27.5]], flip = (q: P2[]): P2[] => q.map(([p, r]) => [W - r, W - p]), P = [A, B, flip(A), flip(B)];
  const front = each(8, k => P[k % 4].map(([p, q]) => span(p, q, 5.1 + k * 3.05, 2.2, {...dark, cols: q - p > 1.6 ? 2 : 1}))).flat(), ends = each(8, k => [span(0.6, 6.9, 5.1 + k * 3.05, 2.25, {...dark, cols: 4}), span(8.0, 14.3, 5.1 + k * 3.05, 2.25, {...dark, cols: 4})]).flat();
  s.body(s.box(T0, T1, 0, D), -9, TOP, 'brick', {0: [...front, span(1.8, 4.2, 1.0, 3.0, {...dark}), span(5.6, 10.5, 0.4, 3.1, {...dark, back: 'greyBrick', cols: 6}), span(11.9, 14.2, 1.3, 2.8, {...dark}), span(15.3, 17.4, 0.5, 3.6, {...dark, cols: 2, bars: [2.6]}), span(18.3, 20.7, 1.3, 2.8, {...dark}), span(22.0, 24.3, 1.3, 2.8, {...dark}), span(25.2, 27.5, 1.3, 2.8, {...dark})], 1: [...ends, span(0.7, 3.3, 1.3, 2.7, dark), span(4.0, 6.4, 0.4, 3.5, {...dark, cols: 3, bars: [2.6]}), span(7.2, 9.6, 1.3, 2.7, dark), span(10.6, 13.0, 1.3, 2.7, dark)], 2: front.filter(l => l.y > 8), 3: ends});
  // deep balconies over both short ends, one brick post between the two flats
  for (const [t0, t1, far] of [[0, T0, 0], [T1, 32.6, 32.6]]) {
    for (let k = 0; k < 8; k++) { const y = 8.0 + k * 3.05; s.body(s.box(t0 + (far ? -0.05 : 0), t1 + (far ? 0 : 0.05), 0.02, D - 0.02), k === 7 ? TOP - 0.95 : y - 0.5, k === 7 ? TOP - 0.3 : y, 'brick'); }
    const [l, w] = far ? [side(b, s, [32.6, 0], [32.6, D]), D] : [side(b, s, [0, D], [0, 0]), D]; for (let k = 0; k < 7; k++) { const y = 8.0 + k * 3.05; for (const h of [0.95, 0.5]) slab(b, l.F.f, w / 2, y + h, w - 0.1, 0.06, 0.06, 'greyBrick', -0.12); for (let i = 0; i <= 10; i++) slab(b, l.F.f, 0.1 + i * (w - 0.2) / 10, y - 0.05, 0.06, 1.0, 0.05, 'greyBrick', -0.16); }
    slab(b, l.F.f, w / 2, 7.6, 0.5, TOP - 8.2, 0.4, 'brick', -0.4);
  }
  // the low block round a raised court
  const row = (n: number, w: number): Light[] => each(n, i => { const o = i * w; return [span(o + 1.1, o + 3.6, 5.9, 2.4, {...dark, cols: 2}), span(o + 4.5, o + 5.5, 5.9, 2.4, dark), span(o + 6.5, o + 7.4, 5.9, 2.4, dark), span(o + 8.5, o + 10.4, 5.9, 2.4, {...dark, cols: 2}), span(o + 11.5, o + 12.4, 5.9, 2.4, dark), span(o + 1.2, o + 3.7, 1.3, 2.9, dark), span(o + 4.7, o + 7.2, 0.4, 3.8, {...dark, cols: 3, bars: [2.8]}), span(o + 8.5, o + 11, 1.3, 2.9, dark)]; }).flat();
  const south = [[0.5, 3.0], [3.9, 5.0], [5.8, 6.7], [7.8, 10.5], [11.3, 12.2], [13.0, 14.0], [14.9, 17.6], [18.6, 19.2], [20.2, 21.3], [22.5, 23.3], [24.3, 25.3], [26.2, 28.7]].map(([p, q]) => span(p, q, 6.0, 2.6, {...dark, cols: q - p > 2 ? 2 : 1})).concat([[0.5, 3.0], [4.2, 6.7], [11.5, 14.0], [15.2, 17.7], [22.4, 25.0], [26.2, 28.7]].map(([p, q]) => span(p, q, 1.7, 3.0, dark)), [[7.8, 10.5], [18.7, 21.4]].map(([p, q]) => span(p, q, 0.7, 4.0, {...dark, cols: 3, bars: [2.8], depth: 0.2})));
  s.body([[T0, 65], [18, 65], [18, D - 0.05], [T1, D - 0.05], [T1, 79.7], [T0, 79.7]], -9, 9.1, 'brick', {0: yard(16.4, [5.9]), 1: yard(50, [5.9]), 3: row(4, 14.6).concat(span(59.6, 62.4, 5.9, 2.4, {...dark, cols: 2}), span(59.6, 62.4, 1.3, 2.9, dark)), 4: south, 5: [span(8, 10.4, 5.9, 2.4, {...dark, cols: 2}), span(3.5, 6, 1.3, 2.9, dark), span(9, 11.5, 1.3, 2.9, dark)]});
  s.body(s.box(T0, 18.05, D - 0.05, 65.05), -9, 5.5, 'brick', {3: each(10, i => span(2 + i * 4.8, 5 + i * 4.8, 3.2, 1.2, {...dark, cols: 3}))});
}

export function buildModernPapaverweg(tools: BuildingTools) {
  const b = up(tools, 0.35, 0), s = lineAt(b, [-1784.485, 3365.441])([-1766.14, 3363.81], [-1802.9, 3387.25]), L = 43.6, D = 12.8, TOP = 30.1, y = (k: number) => 5.9 + 3.02 * k;
  const LOG: P2 = [11, 33.7], rows = each(8, y), rooms = (from: number): Light[] => rows.flatMap((h, k) => (k % 2 ? [[1.0, 3.2], [4.3, 5.7], [6.5, 8.9], [9.4, 10.4]] : [[1.0, 3.3], [3.9, 5.6], [6.5, 9.0], [9.4, 10.4]]).map(([p, q]) => span(from + p, from + q, h, 2.3, {...pale, cols: q - p > 1.6 ? 2 : 1})));
  const mirror = (l: Light[]): Light[] => l.map(q => ({...q, t: 9.9 - q.t})), deep = rows.flatMap(h => each(5, i => span(0.5 + i * 4.45, 4.4 + i * 4.45, h, 2.25, {...pale, cols: 4})));
  s.body([[0, 0], [LOG[0], 0], [LOG[0], 1.7], [LOG[1], 1.7], [LOG[1], 0], [L, 0], [L, D], [0, D]], 5.0, TOP, 'brick', {0: rooms(0), 2: deep, 4: mirror(rooms(0)), 5: rows.flatMap(h => [span(0.8, 5.8, h, 2.25, {...pale, cols: 4}), span(6.8, 12.0, h, 2.25, {...pale, cols: 4})]), 6: yard(L, rows), 7: rows.flatMap(h => [span(0.8, 5.8, h, 2.25, {...pale, cols: 4}), span(6.8, 12.0, h, 2.25, {...pale, cols: 4})])});
  // floors and posts before the loggias; the posts jump from storey to storey
  for (let k = 0; k <= 8; k++) s.body(s.box(LOG[0] - 0.1, LOG[1] + 0.1, 0.01, 1.698), y(k) - 0.55, y(k) - 0.05, 'sandstone');
  for (let k = 0; k < 8; k++) { for (const t of k % 2 ? [14.2, 19.3, 24.4, 29.6] : [16.8, 22.0, 27.2, 32.3]) s.body(s.box(t - 0.33, t + 0.33, 0.03, 0.7), y(k) - 0.1, y(k + 1) - 0.5, 'brick'); slab(b, s.F.f, 22.35, y(k) + 0.0, 22.6, 0.95, 0.04, 'concrete', -0.2); }
  for (const [p, q] of [[0, LOG[0]], [LOG[1], L]]) for (let k = 0; k <= 8; k++) slab(b, s.F.f, (p + q) / 2, y(k) - 0.55, q - p - 0.02, 0.45, 0.45, 'sandstone', -0.4);
  // the short ends stand out over the pavement: deep balconies in a frame of brick
  for (const [t0, t1] of [[-1.8, -0.002], [L + 0.002, L + 1.8]]) { for (let k = 0; k <= 8; k++) s.body(s.box(t0, t1, 0, D), y(k) - 0.55, y(k) - 0.07, 'sandstone'); const [x0, x1] = t0 < 0 ? [t0 + 0.03, t0 + 0.55] : [t1 - 0.55, t1 - 0.03], g = t0 < 0 ? side(b, s, [t0, D], [t0, 0]) : side(b, s, [t1, 0], [t1, D]);
    for (let k = 0; k < 8; k++) { for (const v of [0.35, k % 2 ? 4.3 : 7.2, D - 0.35]) s.body(s.box(x0, x1, v - 0.33, v + 0.33), y(k) - 0.12, y(k + 1) - 0.5, 'brick'); slab(b, g.F.f, D / 2, y(k), D - 0.7, 0.95, 0.04, 'concrete', -0.25); } }
  slab(b, s.F.f, L / 2, TOP - 0.05, L + 0.05, 0.12, 0.3, 'concrete', -0.25); s.body(s.box(12.6, 17.4, 4, 9), TOP - 0.05, 32.2, 'concrete'); s.body(s.box(34.2, 43.4, 1.9, 10.8), TOP - 0.05, 30.8, 'concrete');
  // shops and doors in pale render below, the low back with its two terraces
  const shops = (n: number, w: number): Light[] => each(n, i => span(0.6 + i * w, w - 0.6 + i * w, 0.75, 2.95, {frame: 'concrete', edge: 0.09, cols: 3, bars: [2.3]}));
  s.body([[0, 0.05], [L, 0.05], [L, 22.5], [0, 22.5]], -9, 5.0, 'ochre', {0: shops(9, 4.84), 1: shops(4, 5.6), 3: shops(4, 5.6), 2: each(8, i => span(1.2 + i * 5.3, 4.6 + i * 5.3, 0.9, 2.5, {frame: 'concrete', edge: 0.09, cols: 2}))});
  for (const [t0, t1] of [[0, 9.8], [33.6, L]]) { s.body(s.box(t0 + (t0 ? 0 : 1.6), t1 - (t0 ? 1.6 : 0), D - 0.05, 21), 5.0, 8.0, 'brick', {1: [span(0.6, 7.6, 5.5, 2.2, {...pale, cols: 4})], 2: [span(0.8, 7.4, 5.5, 2.2, {...pale, cols: 4})], 3: [span(0.6, 7.6, 5.5, 2.2, {...pale, cols: 4})]}); s.body(s.box(t0, t1, D - 0.02, 22.48), 8.0, 8.6, 'sandstone'); const e = t0 ? [t1 - 0.5, t1 - 0.02] : [0.02, 0.5]; for (const v of [16.2, 22.1]) s.body(s.box(e[0], e[1], v - 0.3, v + 0.3), 4.98, 8.0, 'brick'); s.body(s.box(t0 ? t0 + 0.02 : t1 - 0.52, t0 ? t0 + 0.52 : t1 - 0.02, 21.8, 22.4), 4.98, 8.0, 'brick'); }
}

export function buildModernWittenburgSlager(tools: BuildingTools) {
  const b = up(tools, 0.05, 0), s = lineAt(b, [-850.018, 379.989])([-858.43, 377.74], [-848.07, 371.72]), rows = [5.25, 8.05, 10.75], TOP = 13.35, FOOT = 3.85, W = 11.95;
  const win = (p: number, q: number, ys = rows): Light[] => ys.map(y => span(p, q, y, 1.55, {...pale, cols: 2, sill: 'sandstone'}));
  const R: P2[] = [[0, 0], [4.5, 0], [4.5, 1.35], [7.6, 1.35], [7.6, 0], [W, 0], [12.0, 13.8], [4.0, 15.8], [2.1, 8.2], [2.9, 8.0], [2.1, 5.1], [1.3, 5.3]], shop = (p: number, q: number, n: number): Light => span(p, q, 0.95, 1.95, {frame: 'greyBrick', cols: n, shop: true});
  s.body(R, FOOT, TOP, 'brick', {0: win(1.85, 3.3), 2: rows.map(y => span(0.25, 2.85, y - 0.95, 2.35, {...pale, cols: 4})), 4: win(1.0, 3.05), 6: rows.flatMap(y => [span(0.75, 2.15, y, 1.55, {...pale, cols: 2}), span(2.6, 4.0, y, 1.55, {...pale, cols: 2}), span(5.7, 7.1, y, 1.55, {...pale, cols: 2})]), 11: win(3.0, 5.0, [5.35, 8.2, 11.3])});
  for (const y of rows) { const f = y - 1.1; slab(b, s.F.f, 6.05, f - 0.15, 3.35, 0.18, 1.5, 'concrete', -1.4); slab(b, s.F.f, 6.05, f + 0.05, 3.0, 0.9, 0.06, 'concrete', 0.0); slab(b, s.F.f, 6.05, f + 0.98, 3.1, 0.07, 0.08, 'greyBrick', 0.0); }
  slab(b, s.F.f, 6.05, 3.8, 0.12, 10.4, 0.12, 'concrete', 0.1); slab(b, s.F.f, 6.05, 11.7, 1.5, 0.12, 0.12, 'concrete', 0.1);
  // the shop under its dark awning, homes' doors at the back
  s.body([[0.02, 0.08], [W - 0.02, 0.08], [11.98, 13.75], [4.0, 15.72], [2.15, 8.25], [2.95, 7.95], [2.15, 5.05], [1.33, 5.22]], -9, FOOT + 0.02, 'sandstone', {0: [shop(0.5, 3.4, 2), span(3.7, 5.0, 0.3, 2.6, {frame: 'greyBrick'}), shop(5.3, 8.1, 2), shop(8.5, 11.3, 2)], 3: [span(0.65, 3.8, 0.75, 3.0, {...pale, cols: 3, bars: [2.1]}), span(5.7, 7.1, 0.75, 3.0, {...pale, cols: 2, bars: [2.1]})], 7: [shop(1.6, 4.9, 2)]});
  extrude(b, s.P, [[0.1, 3.0], [0.1, 3.9], [-0.9, 3.35], [-0.9, 2.95]], 'u', 0.1, W - 0.1, 'greyBrick'); { const w = side(b, s, [1.3, 5.3], [0, 0]); extrude(b, w.P, [[0.1, 3.0], [0.1, 3.9], [-0.6, 3.4], [-0.6, 2.95]], 'u', 0.1, 5.35, 'greyBrick'); }
  for (const [p, q] of [[0, 4.5], [7.6, W]]) slab(b, s.F.f, (p + q) / 2, TOP - 0.12, q - p + 0.06, 0.2, 0.1, 'greyBrick', -0.03); for (const [p, q] of [[R[7], R[8]], [R[11], R[0]]]) { const l = side(b, s, p, q); slab(b, l.F.f, l.L / 2, TOP - 0.12, l.L - 0.02, 0.2, 0.1, 'greyBrick', -0.03); }
  s.body([[1.6, 1.36], [W - 0.4, 1.36], [11.8, 13.2], [4.6, 15.0], [2.9, 8.4]], TOP - 0.05, 14.75, 'concrete', {0: [span(0.4, 2.9, 13.6, 0.95, {...pale, cols: 3}), span(6.2, 9.6, 13.6, 0.95, {...pale, cols: 4})]});
}

export function buildModernIrenestraat(tools: BuildingTools) {
  const b = up(tools, 0.2, 0), s = lineAt(b, [-3853.492, -2750.675])([-3820.2, -2728.5], [-3900.2, -2732.8]), Y = 12.6, EDGE = 15.9, TOP = 17.45, IN = 2.2;
  /** A curtain wall of `L` metres: glass bays with small panels between them, three storeys. */
  const glass = (L: number, from = 0.4, to = L - 0.4): Light[] => { const n = Math.max(1, Math.round((to - from) / 4.3)), p = (to - from) / n; return each(n, i => [[1.6, 3.2], [5.35, 3.0], [8.9, 3.2]].map(([y, h]) => span(from + i * p + 0.12, from + (i + 1) * p - 0.12, y, h, {frame: 'concrete', edge: 0.06, at: [p * 0.36, p * 0.62], bars: [h * 0.5]}))).flat(); };
  const G: P2[] = [[IN, IN], [44, IN], [44, 5], [61, 5], [61, IN], [78, IN], [77.9, 46.8], [23, 46.7], [23, 31], [18.7, 28.6], [18.7, 20.6], [23, 20.6], [23, 12.8], [IN, 12.8]];
  s.body(G, -9, Y + 0.4, 'concrete', {0: glass(41.8, 0.4, 25), 2: glass(17), 4: glass(17), 5: glass(44.6), 6: glass(54.9), 7: glass(15.7), 9: glass(8), 11: glass(7.8), 12: glass(20.8), 13: glass(10.6)});
  { const l = s.fr([27, IN], [44, IN]); s.body(s.box(27.4, 43.9, IN - 0.5, IN + 0.1), -9, 5.4, 'greyBrick', {0: [span(9.6, 12.4, 1.1, 2.4, {frame: 'greyBrick', cols: 2}), span(12.9, 15.7, 1.1, 2.4, {frame: 'greyBrick', cols: 2})]}); for (let i = 0; i < 4; i++) slab(b, l.f, 2.4 + i * 4.1, 5.9, 3.7, 6.2, 0.05, 'blue', -0.01); }
  // the hall that sticks out over the entrance: brown slats and one pale screen
  s.body(s.box(44.2, 60.9, -0.45, 6), 7.75, 15.2, 'bronze', {}, 'bronze'); { const l = side(b, s, [44.2, -0.45], [60.9, -0.45]); for (let i = 0; i < 28; i++) slab(b, l.F.f, 0.3 + i * 0.596, 7.8, 0.1, 7.3, 0.06, 'sandstone', -0.01); slab(b, l.F.f, 9.24, 9.2, 9.3, 2.85, 0.12, 'stone', -0.01); slab(b, l.F.f, 2.0, 12.2, 1.4, 1.45, 0.1, 'greyBrick', -0.01); }
  // the roof: a thin deck, its underside sloping back to the glass, covered in metal leaves
  const O: P2[] = [[0, 0], [43.1, 0], [43.1, -0.5], [61.8, -0.5], [61.8, 0], [80.2, 0], [80.1, 49], [20.8, 48.9], [20.8, 33], [16.5, 30.6], [16.5, 18.4], [20.8, 18.4], [20.8, 15], [0, 15]];
  s.body(O, EDGE, TOP, 'bronze', {}, 'copper'); s.body(s.box(24, 74, 8, 40), TOP - 0.05, 18.1, 'concrete');
  const eave = (p: P2, q: P2, hang = true) => {
    const l = side(b, s, p, q), W = l.L, at = (t: number, v: number, y: number): [number, number, number] => { const k = l.P.A(t, v); return [k[0], y, k[1]]; };
    if (hang) extrude(b, l.P, [[0.05, EDGE + 0.02], [IN + 0.2, Y], [IN + 0.2, EDGE + 0.02]], 'u', 0.1, W - 0.1, 'bronze');
    // one leaf: a bent triangle hanging from its top edge
    const leaf = (t: number, w: number, y0: number, v0: number, y1: number, v1: number, c: 'concrete' | 'copper' | 'ochre') => solid(b, [at(t - w / 2, v0 + 0.05, y0), at(t + w / 2, v0 + 0.05, y0), at(t, v1 + 0.05, y1)], [at(t - w / 2, v0 - 0.1, y0), at(t + w / 2, v0 - 0.1, y0), at(t, v1 - 0.28, y1 + 0.05)], c);
    const n = Math.max(1, Math.floor(W / 1.5)), w = W / n; for (let i = 0; i < n; i++) { const t = (i + 0.5) * w; leaf(t, w * 0.92, TOP - 0.06, 0, TOP - 0.85, 0, 'concrete'); leaf(t, w * 0.92, TOP - 0.9, 0, EDGE - 0.05, 0, 'copper'); if (!hang || t < 2.1 || t > W - 2.1) continue; const sl = (y: number) => (EDGE - y) / (EDGE - Y) * IN; for (const [k, y0] of [[0, EDGE - 0.1], [1, EDGE - 1.15], [2, EDGE - 2.2]]) leaf(t + (k % 2 ? w / 2 : 0), w * 0.92, y0, sl(y0), y0 - 1.0, sl(y0 - 1.0), (i * 7 + k * 3) % 5 < 2 ? 'concrete' : 'copper'); }
  };
  eave([0, 0], [43.1, 0]); eave([43.1, -0.5], [61.8, -0.5], false); eave([61.8, 0], [80.2, 0]); eave([80.2, 0], [80.1, 49]); eave([80.1, 49], [20.8, 48.9]); eave([20.8, 48.9], [20.8, 33]); eave([20.8, 15], [0, 15]); eave([0, 15], [0, 0]);
  s.body([[0.3, 0.3], [79.8, 0.3], [79.8, 48.6], [21.2, 48.5], [21.2, 14.7], [0.3, 14.7]], -9, 0.9, 'stone');
}
