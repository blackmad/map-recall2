/**
 * The odd side of the Willemsparkweg, from the Van Baerlestraat to the Koninginneweg: brick houses of 1884 to 1897 with pointed, stepped and
 * round gables, wooden dormers on brackets, white bays, and the shops round the Cornelis Schuytstraat and the Jacob Obrechtstraat.
 * Every house is one line. Sizes were read off rectified panoramas of 2019 to 2023 (Gemeente Amsterdam, CC BY 4.0).
 */
import type {P2} from './hand-block-kit';
import {railing, type Look, type Pt} from './amsterdam-1900/pieces';
import {BRICK, doors, GREY, PAINT, TRIM, win} from './amsterdam-1910-row';
import {all, balustrade, basement, cornice, type Line, type Piece} from './amsterdam-1870-row';
import {awnings, cornerBody} from './amsterdam-1930-row';
import {lid, type House, type Roof} from './java-builder';
import {arch, B, b3, BARE, BLACK, type Build, F, fl, flat, footing, founded, type O, only, R, rows, S, same, type Seg, tall, tiled, top, WB, white} from './amsterdam-1890-row';
import {barn, row} from './ceintuur-kit';
import {hips, longCorner, flight, front, high, N as house, sold, spire, stair, whole, up, type Ground, type N as Q} from './willemspark-kit';

const run = rows('Willemsparkweg');
/** The photos of this side start a quarter of a metre before the edge of the house. */
const N = (floors: Line['S'], e: number, ts: number[], low: Ground, q: Q = {}): House => house(floors, e, ts.map(t => t - 0.25), low, q);
const WHITE = same('white'), FLAT = same('flat'), FIELD = same('field'), DARK = 'dark' as const, HOIST = tall(2.6), GREYED: Look = {...BRICK, wall: 'concrete', arch: 'concrete'};
const RB: Q = {k: R, band: true, heads: FIELD}, BB: Q = {k: B, band: true, heads: FIELD};
type Corner = [P2[], number, number, Look, number?];
/** The bodies and feet behind fronts that turn a corner: chain, depth, eaves, colour, height of the roof. */
const bodies = (b: Parameters<Build>[2], list: Corner[]) => { for (const [chain, deep, e, k, high = 1.8] of list) { cornerBody(b, chain, deep, high ? tiled(e, high) : flat(e), k); footing(b, chain, deep); } };
/** A plain side wall with rows of windows. */
const side = (S: Line['S'], e: number, ts: number[], low: [number, number], o: O): Line => F(S, e, b3(ts, 1.1, 99), {windows: ts.map(t => win(t, 1.1, ...low))}, {...BARE, gutter: 'coping', ...o});

/* 1889: five storeys, brown brick with white blocks, over tall dark shops. */
const S3 = fl([[6.0, 8.3], [9.4, 11.5], [12.7, 14.5]]);
const wpw3: Build = (_w, _d, b) => {
  const c: P2 = [-21.24, 2.9], m: P2 = [-15.75, 0.54], h: P2 = [-16.65, 13.7], z: P2 = [-10.91, 27.12], shopped = (g: Ground, q: Q = {}): House => N(S3, 16.1, [1.6, 3.3, 5.0], g, {k: B, band: true, heads: WHITE, bal: [0, 1], roof: HOIST, more: cornice(16.1, 0.9), foot: 5.2, ...q});
  const o: O = {...BARE, k: WB, heads: FLAT, slope: flat(17.6), gutter: 'coping'};
  run(b, founded([
    ...row([0.39, -6.5], m, [[5.8, shopped(sold('N', 'red'))], [6.0, shopped(sold('R', DARK))], [5.8, shopped(sold('R', DARK))]]),
    [[m, c], W => F(S3, 17.5, b3([1.2, 3.0, 4.8], 1.15, 0), {paint: [[0.05, W - 0.05]], col: GREY, shops: [S(0.4, W - 0.4, GREY)]}, {...o, foot: 5.0})],
    [[c, h], W => F(S3, 17.5, only([1.1], 1.0, [0, 1, 2]), {paint: [[0.05, W]], col: GREY, shops: [S(0.4, 5.3, GREY), S(5.9, W - 0.3, GREY)]}, {...o, foot: 5.0})],
    // The white back over the low showroom has windows too.
    [[[-16.33, 13.85], [-11.78, 11.85]], F(fl([[6.2, 8.3], [9.4, 11.4], [12.5, 14.5], [15.4, 16.9]]), 17.5, only([0.95, 2.65, 4.3], 1.0, [0, 1, 2, 3]), {}, {...BARE, k: WB, heads: FLAT, slope: flat(17.6), gutter: 'coping', deep: 0.2, foot: 5.0})],
    [[h, z], W => F(fl([[4.35, 4.6]]), 4.95, [], {paint: [[0.05, W - 0.05]], col: GREY, shops: [S(0.4, 5.8, GREY), S(6.4, 11.4, GREY)], doors: doors(W - 2.2, 1, 'bronze', 1.0)}, {k: GREYED, slope: flat(4.95), gutter: 'coping', foot: 4.2, deep: 5.8})],
  ]));
  bodies(b, [[[m, c, h], 5.4, 17.5, WB, 0]]);
};
/* 1886: the corner house in dark brick with white bands. */
const S11 = fl([[5.2, 7.5], [8.4, 10.5]]);
const wpw11: Build = (_w, _d, b) => {
  const y: P2 = [5.9, 12.0], a: P2 = [5.1, 8.0], p: P2 = [2.65, 0.32], c: P2 = [-3.14, -13.73], d: P2 = [-4.8, -14.4], z: P2 = [-8.4, -13.0], o: O = {...BARE, k: B, band: true, heads: WHITE, gutter: 'coping', foot: 4.4, more: cornice(12.6, 1.3)};
  run(b, founded(hips([
    [[p, c], F(S11, 12.6, b3([1.7, 3.6, 5.6, 7.6, 11.0, 13.4], 1.1, 9), {paint: [[0.05, 15.0]], col: GREY, shops: [S(11.6, 14.8, 'red')], windows: [3.6, 5.6, 7.6].map(t => win(t, 1.1, 1.9, 4.0)), doors: doors(1.0, 2, 'red', 0.72)}, {...o, r: [[HOIST, 7.6]], lucarnes: [3.8, 11.3].map(t => ({t, w: 0.9}))})],
    [[c, d], F(S11, 12.6, only([0.9], 0.95, [0, 1]), {paint: [[0.05, 1.7]], col: GREY, windows: [win(0.9, 1.0, 0.9, 3.0)]}, o)],
    [[d, z], W => F(S11, 12.6, b3([1.0, 2.9], 1.05, 9), {paint: [[0.05, W - 0.05]], col: GREY, shops: [S(0.4, W - 0.4, 'red')]}, o)],
    [[a, p], side(S11.slice(0, 1), 8.4, [1.5, 4.0, 6.4], [1.4, 3.6], {bare: false, deep: 4, k: B, slope: flat(8.4)})],
    [[y, a], side(S11.slice(0, 1), 8.4, [2.0], [1.4, 3.6], {bare: false, deep: 3.4, k: B, slope: flat(8.4)})],
  ], 2.0)));
  bodies(b, [[[p, c, d, z], 5, 12.6, B, 2.0]]);
};
/* 1884 to 1886: no two alike. */
const wpw13: Build = (_w, _d, b) => {
  const s15 = fl([[7.0, 9.3]]), twin = (flip: boolean, g: Ground): House => W => { const f = (t: number) => flip ? W - t : t; return house(s15, 11.3, [f(2.05), f(4.9)], g, {k: B, band: true, heads: FIELD, big: {0: 2.4}, mid: 0, bal: [0], wide: 1.6, roof: top([[1.95, 0.25], [1.75, 1.2], [1.05, 2.2], [0.95, 3.2], [0.7, 3.4], [0.7, 4.3], [0.05, 4.3]], [0.3, 1.9], {w: 1.0, coping: TRIM, hoist: false}), lucarnes: [{t: f(4.9), w: 0.8}]})(W); };
  const s17 = fl([[7.0, 9.4]]), s23 = fl([[5.8, 7.9], [9.1, 10.8]]), s25 = fl([[6.3, 8.8]]);
  /** The white timber tower over two floors, with its slate spire. */
  const tower: Piece = p => { const t = 3.05; p.slab([[t - 1.45, 13.7], [t + 1.45, 13.7], [t + 1.0, 14.8], [t + 0.75, 15.8], [t - 0.75, 15.8], [t - 1.0, 14.8]], -0.2, 0.7, 'slate'); p.box(t - 1.1, t + 1.1, 9.4, 13.7, 0, 0.5, TRIM); p.box(t - 0.55, t + 0.55, 11.2, 12.8, 0.5, 0.53, 'green'); for (const s of [-1, 1]) p.box(t + s * 1.02 - 0.09, t + s * 1.02 + 0.09, 9.6, 13.7, 0.5, 0.58, TRIM); };
  run(b, founded(row([-0.33, -17.24], [-48.53, 3.88], [
    [6.0, twin(false, high('green'))], [6.0, twin(true, high(PAINT))],
    [7.2, N(s17, 11.4, [2.6, 6.1], up(1, [3.0, 5.7], 1, {only: [1.75, 3.0]}), {k: R, band: 'sandstone' as O['band'], heads: FIELD, big: {0: 2.6, 1: 1.05}, mid: 1, bal: [0], wide: 1.6, roof: top([[2.25, 0.1], [2.25, 1.8], [1.9, 1.8], [1.9, 2.5], [1.4, 2.5], [1.4, 3.2], [0.9, 3.2], [0.9, 3.9], [0.4, 3.9], [0.4, 4.6], [0.05, 4.6]], [0.1, 1.6], {w: 2.0, n: 3, hoist: false}), at: 2.35, dormers: [6.0]})],
    [6.35, N(fl([[6.2, 8.4]]), 10.0, [1.3, 3.3, 5.5], up(0, [2.7, 5.0]), {k: GREYED, heads: ['round'], bal: [0], wide: 1.3, roof: flight(1.6, 3.8, 5, [0.2, 1.6], {coping: 'gold'}), more: balustrade(0.4, 6.0, 5.55, 0.45, 'gold')})],
    [6.7, () => F(fl([[5.8, 8.2]]), 10.0, [{t: 1.45, w: 1.5, door: 0, wide: 1.9}, {t: 4.7, w: 1.9}], {doors: doors(0.9, 1, 'bronze', 1.05), windows: [4.2, 5.2].map(t => win(t, 0.95, 2.4, 4.7))}, {k: R, heads: FIELD, foot: 5.2, doorTop: 4.4, gutter: 'coping', more: basement([4.7], 1.4, 0.35, 1.3), up: 1.7, r: [[top([[1.2, 0.05], [0.4, 2.6], [0.4, 2.9], [0.05, 2.9]], [0.1, 1.3], {w: 0.9, hoist: false}), 1.45], [top([[0.9, 0.05], [0.9, 1.7], [0.05, 2.3]], [0.1, 1.2], {w: 1.0, hoist: false}), 4.7]], lucarnes: [{t: 3.0, w: 0.7, flat: true, h: 1.1}]})],
    [7.1, N(s23, 12.2, [2.2, 4.0, 6.1], up(2, [2.2, 4.5]), {k: WB, heads: FLAT, slope: flat(12.2), mid: 2, wb: [0], wide: 1.9, more: all(...[5.0, 8.3, 11.0].map((y): Piece => (p, W) => p.box(0, W, y, y + 0.5, 0, 0.03, TRIM)))})],
    [6.6, N(s25, 10.9, [1.3, 3.3, 5.4], up(2, [2.6, 5.0]), {k: B, heads: FIELD, bay: [0], bw: 1.9, more: tower, lucarnes: [1.1, 5.2].map(t => ({t, w: 0.8}))})],
    [6.65, N(fl([[6.3, 9.0]]), 10.6, [1.0, 4.5], up(0, [2.4, 4.7], 1, {only: [3.95, 5.05]}), {k: B, heads: FIELD, skip: {1: [0]}, oriels: [{t: 4.25, w: 2.3, on: [0], white: true}], roof: top([[1.8, 0.1], [0.5, 4.0], [0.45, 5.3], [0.05, 5.3]], [0.2, 1.6], {w: 1.1, hoist: false}), at: 4.25, dormers: [1.0]})],
  ])));
};
/* 1885: tall red-brown houses, a wide window with long balconies beside a narrow one. */
const S29 = fl([[5.9, 8.6], [10.2, 12.7]]);
const pairHouse = (wide: 'L' | 'R', roof: Roof | null, q: O = {}): House => W => { const f = (t: number) => wide === 'L' ? t : W - t, a = f(2.1), z = f(5.45);
  return F(S29, 14.7, [{t: a, w: 2.3, door: 0, wide: 3.1}, {t: z, w: 1.15}], {doors: doors(z - 0.55, 1, 'bronze', 1.1), windows: [-0.62, 0.62].map(d => win(a + d, 1.1, 2.4, 4.6))}, {k: R, band: 'sandstone' as O['band'], heads: FIELD, foot: 5.3, doorTop: 4.4, gutter: 'blocks', up: 1.5, r: roof ? [[roof, a]] : [], more: basement([a], 1.4, 0.35, 1.3), ...q}); };
const wpw29: Build = (_w, _d, b) => {
  /** The great gable that nos. 31 and 33 share, each its half. */
  const half = (left: boolean): House => W => { const l: Pt[] = [[0.05, 20.0], [0.45, 19.8], [0.5, 18.3], [1.5, 16.9], [2.6, 15.0]], line = l.map(([t, y]): Pt => [left ? t : W - t, y]); return {...pairHouse(left ? 'R' : 'L', null)(W), tops: [{m: left ? 1.05 : W - 1.05, half: [[1.2, 15.0]], line: left ? line : line.reverse(), w: 0.85, y: [14.95, 16.2], hoist: false}]}; };
  const S37 = fl([[6.7, 9.2]]), hang = (h: number, up: number): Roof => top([[h, 0.4], [h * 0.7, up * 0.35], [h * 0.4, up * 0.66], [0.05, up]], [0.2, 1.9], {barge: true, coping: TRIM, hoist: false});
  run(b, founded(row([-1.27, -10.5], [-45.46, 8.68], [
    [7.15, pairHouse('L', top([[1.95, 0.1], [1.75, 1.8], [0.9, 2.1], [0.35, 3.3], [0.35, 3.8], [0.05, 3.8]], [0.1, 1.6], {w: 1.1, hoist: false}), {lucarnes: [{t: 5.6, w: 1.0}]})],
    [6.67, half(false)], [6.92, half(true)],
    [7.28, pairHouse('R', top([[2.0, 0.1], [1.35, 1.7], [1.4, 2.1], [0.4, 3.4], [0.4, 3.9], [0.05, 3.9]], [0.1, 1.6], {w: 1.1, coping: TRIM, hoist: false}), {band: true, heads: WHITE, lucarnes: [{t: 1.5, w: 1.0}]})],
    [7.1, N(S37, 11.0, [1.6, 4.7], high('bronze'), {...RB, big: {1: 2.4}, bal: [0], wide: 3.3, roof: top([[1.9, 0.1], [1.0, 2.6], [1.0, 3.4], [0.7, 3.5], [0.65, 4.7], [0.3, 5.0], [0.05, 6.2]], [0.2, 1.7], {w: 1.1, coping: TRIM, hoist: false}), lucarnes: [{t: 1.3, w: 0.9}]})],
    [6.6, N(S37, 11.2, [1.5, 3.4, 5.4], high(DARK), {...BB, roof: hang(3.0, 5.4), at: 3.25})],
    [6.44, N(S37, 11.2, [2.4, 5.4], high(DARK), {...BB, big: {0: 2.4}, mid: 0, roof: barn(1.5, 4.2), at: 2.2, dormers: [5.3], more: cornice(11.2, 0.4)})],
  ])));
};
const S47 = fl([[4.5, 6.8], [8.0, 10.2]]), HALL: Q = {k: B, heads: WHITE, wb: [0, 1], wide: 2.0, more: cornice(12.0, 1.0), roof: lid(1.9, 1.2), dormers: [1.0]};
const patterned = (ts: number[], g: Ground, q: Q = {}): House => N(fl([[5.0, 7.2], [8.3, 10.5]]), 12.2, ts, g, {k: B, heads: WHITE, wb: [0, 1], wide: 2.3, roof: HOIST, dormers: [1.0], more: (p, W) => { p.box(0, W, 11.3, 11.42, 0, 0.08, TRIM); p.box(0, W, 11.95, 12.2, 0, 0.35, TRIM); for (let t = 0.3; t < W - 0.6; t += 1.0) p.box(t, t + 0.6, 11.55, 11.8, 0, 0.03, 'sandstone'); }, ...q});
const wpw43: Build = (_w, _d, b) => {
  const s43 = fl([[6.6, 9.0]]), S53 = fl([[6.9, 9.1], [10.3, 12.2]]);
  run(b, founded(row([-1.69, -10.53], [-51.57, 11.43], [
    [6.4, N(s43, 11.2, [1.4, 4.4], up(0, [2.7, 5.0], 1, {only: [3.6, 4.7]}), {...RB, big: {1: 2.4}, mid: 1, wb: [0], wide: 3.1, roof: barn(1.6, 4.3), more: cornice(11.2, 0.4), dormers: [1.3]})],
    [6.6, N(s43, 11.0, [1.8, 3.6, 5.6], up(0, [2.6, 4.9]), {...RB, wb: [0], wide: 2.3, roof: top([[3.0, 0.4], [2.1, 2.0], [1.2, 3.8], [0.05, 5.8]], [0.1, 1.7], {barge: true, coping: TRIM, hoist: false})})],
    [6.6, N(S47, 12.0, [1.4, 3.7, 5.6], up(0, [1.3, 3.6], 2), {...HALL, wb: [], bal: [0, 1]})], [6.6, N(S47, 12.0, [1.3, 3.4, 5.6], up(2, [1.4, 3.6], 1, {leaf: 'bronze'}), HALL)],
    [6.5, N(S47, 12.2, [1.5, 3.5, 5.5], up(0, [1.4, 3.6], 2), {...HALL, band: true, wide: 2.1, roof: arch(2.3), more: cornice(12.2, 1.0)})],
    [8.4, N(S53, 13.8, [2.3, 4.3, 6.6], up(0, [3.3, 5.6], 1, {leaf: 'bronze', hood: true}), {k: B, band: true, heads: ['lintel', 'white'], wb: [0], wide: 2.2, more: all(balustrade(0.3, 8.0, 6.0, 0.6), (p, W) => { for (const y of [4.0, 4.7, 5.4, 10.0, 12.9]) for (const [a, z] of [[0.05, 0.9], [W - 0.9, W - 0.05]]) p.box(a, z, y, y + 0.24, 0, 0.05, TRIM); }), roof: top([[3.6, 0.2], [3.6, 0.8], [2.6, 1.2], [2.2, 2.0], [1.3, 2.2], [1.1, 3.6], [0.7, 4.0], [0.6, 5.2], [0.05, 5.4]], [0.5, 2.3], {coping: TRIM, hoist: false})})],
    [6.8, patterned([1.4, 3.5, 5.5], up(2, [1.6, 3.9]))], [6.65, patterned([1.4, 3.4, 5.5], front('R', PAINT), {wb: [1], bal: [0]})],
  ])));
};
const wpw59: Build = (_w, _d, b) => {
  const s59 = fl([[4.9, 7.1], [8.2, 10.3]]), S63 = fl([[6.1, 8.5]]), anno = (ts: number[], k: Look, g: Ground): House => N(S63, 10.1, ts, g, {k, band: true, heads: WHITE, roof: top([[3.0, 0.3], [1.55, 2.9], [1.65, 3.2], [1.0, 3.5], [0.9, 4.8], [0.65, 5.0], [0.05, 5.4]], [0.4, 1.9], {w: 1.6, n: 2, coping: TRIM, hoist: false})});
  run(b, founded(row([0.27, -7.45], [-41.76, 10.84], [
    [6.5, N(s59, 12.3, [1.3, 3.2, 5.2], up(0, [1.5, 3.8], 2), {k: B, heads: WHITE, wb: [0, 1], wide: 2.2, more: cornice(12.3, 1.0), roof: lid(2.0, 1.3), dormers: [0.9]})],
    [6.27, N(s59, 12.3, [1.1, 3.2, 5.3], up(2, [1.5, 3.8], 2), {k: BLACK, heads: WHITE, bay: [0], bw: 2.4, wb: [1], wide: 2.5, more: cornice(12.3, 1.0), roof: tall(1.9), dormers: [0.9]})],
    [6.86, anno([1.9, 3.8, 5.8], BLACK, up(0, [2.6, 4.9], 1, {hood: true}))], [6.33, anno([1.5, 3.4, 5.3], B, up(2, [2.6, 4.9], 1, {hood: true}))],
    [6.56, W => { const s = fl([[5.2, 7.7], [8.8, 11.0]]); return F(s, 12.6, [{t: 1.35, w: 1.5}, ...only([3.75, 5.45], 1.05, [0, 1])], {doors: doors(0.65, 2, DARK, 0.72), paint: [[2.9, W - 0.2]], col: PAINT, shops: [S(3.2, W - 0.5, PAINT)]}, {k: B, heads: WHITE, band: true, gutter: 'coping', foot: 4.6, up: 1.5, r: [[tall(1.9), 4.6]], more: p => { for (const t of [0.3, 2.4]) p.box(t - 0.12, t + 0.12, 4.6, 13.4, 0, 0.14, 'brick'); p.box(0.1, 2.6, 12.9, 13.4, -0.2, 0.16, 'brick'); p.box(0.05, 2.65, 13.4, 13.52, -0.22, 0.2, TRIM); }}); }],
    [7.09, N(fl([[6.8, 9.2]]), 10.5, [1.7, 3.8, 6.0], up(0, [2.8, 5.1], 1, {leaf: 'red', hood: true}), {...BB, roof: top([[2.75, 0.4], [2.7, 1.1], [2.2, 1.6], [2.0, 2.9], [1.5, 3.2], [1.4, 4.4], [1.1, 4.7], [1.05, 6.2], [0.05, 6.2]], [0.4, 2.2], {hoist: false})})],
    [6.22, N(fl([[6.2, 8.8]]), 10.3, [1.9, 3.8, 5.8], sold('L', PAINT, 'white'), {k: B, heads: same('arch'), bal: [0], wide: 1.6, roof: top([[2.85, 0.2], [2.85, 1.4], [2.4, 1.4], [2.2, 0.9], [1.8, 1.2], [1.7, 2.6], [1.2, 3.6], [0.65, 3.9], [0.65, 4.4], [0.05, 4.4]], [0.2, 2.0], {hoist: false}), foot: 5.0, up: 0.8})],
  ])));
};
/* Round the corner with the Cornelis Schuytstraat: cafe corners, whitewashed corner houses and a tall house with a bay. */
const S73 = fl([[5.1, 6.7], [7.7, 9.3]]);
const KIOSK: P2[] = [[-20.88, 3.26], [-17.49, 1.69], [-19.08, -1.73], [-22.54, -0.15]];
const wpw73: Build = (_w, _d, b) => {
  const a: P2 = [1.8, -13.1], c: P2 = [-3.95, -12.3], d: P2 = [-4.71, -11.62], z: P2 = [-5.78, -5.54], m: P2 = [-3.94, -3.3], y: P2 = [-5.3, 4.45], r: P2 = [4.4, 0.3], s75 = fl([[5.7, 7.8], [8.9, 10.9]]), o: O = {...BARE, k: B, band: true, heads: WHITE, more: cornice(10.8, 0.9), gutter: 'coping', foot: 4.3};
  run(b, founded([...hips([
    [[a, c], W => F(S73, 10.8, b3([1.2, 3.0, 4.8], 1.1, 9), {paint: [[0.05, W - 0.05]], col: PAINT, shops: [S(0.5, W - 0.5, PAINT)]}, {...o, r: [[tall(1.5), 3.0]]})],
    [[c, d], F(S73, 10.8, only([0.5], 0.7, [0, 1]), {paint: [[0.05, 0.97]], col: PAINT}, o)],
    [[d, z], W => F(S73, 10.8, b3([0.9, 2.55, 4.2, 5.6], 1.0, 9), {paint: [[0.05, W - 0.05]], col: PAINT, shops: [S(0.4, W - 0.4, PAINT)]}, {...o, r: [[tall(1.5), 2.6]], more: all(cornice(10.8, 0.9), awnings([W / 2], W - 1, 4.05, 'bronze', 0.3, 0.9))})],
    [[m, y], W => F(s75, 12.4, b3([1.7, 3.9, 6.0], 1.15, 9), {paint: [[0.05, W - 0.05]], col: GREY, shops: [S(0.4, 5.0, GREY)], doors: doors(6.0, 1, DARK, 1.0)}, {...o, foot: 4.4, more: all(cornice(12.4, 0.9), awnings([2.7], 4.8, 4.05, 'gold', 0.3, 1.0)), r: [[tall(1.7), 1.7]], dormers: [5.6]})],
    [[y, r], side(s75, 12.4, [2.0, 5.0, 8.0], [1.2, 3.4], {k: B, foot: 4.4, more: cornice(12.4, 0.9)})],
  ], 1.8),
    // The little transformer house on the corner, with its posters and its wide slate eaves.
    ...KIOSK.map((q, i): [Seg, House] => [[q, KIOSK[(i + 1) % 4]], W => F(fl([[3.6, 3.7]], 0.02), 4.2, [], i ? {} : {doors: doors(0.75, 2, 'green', 0.8)}, {...BARE, k: B, foot: 3.4, gutter: 'coping', slope: flat(4.2), more: p => {
      p.box(-0.45, W + 0.45, 4.2, 4.34, -0.2, 0.45, 'slate');
      p.tris([[-0.45, 4.34, 0.45], [W + 0.45, 4.34, 0.45], [W / 2, 5.1, -W / 2]], 'slate');
      if (!i) { p.box(W / 2 - 0.55, W / 2 + 0.55, 4.85, 5.4, -W / 2 - 0.4, -W / 2 + 0.4, 'stone'); p.box(W / 2 - 0.65, W / 2 + 0.65, 5.4, 5.5, -W / 2 - 0.5, -W / 2 + 0.5, 'slate'); }
      for (const [n, s] of (i ? [0.7, 1.87, 3.04] : [3.1]).entries()) { p.box(s - 0.45, s + 0.45, 1.1, 2.8, 0, 0.05, 'stone'); p.box(s - 0.38, s + 0.38, 1.18, 2.72, 0.05, 0.06, (['ochre', 'pink', 'blue'] as const)[n]); }
    }})]),
  ]));
  bodies(b, [[[a, c, d, z], 6, 10.8, B, 1.8], [[m, y, r], 5, 12.4, B, 1.8]]);
  whole(b, KIOSK, flat(4.1), B, 4);
};
const S77 = fl([[4.2, 6.1], [7.7, 9.6]]);
const wpw77: Build = (_w, _d, b) => {
  const l: P2 = [4.6, 0.4], a: P2 = [3.57, -1.88], c: P2 = [-0.95, -4.41], z: P2 = [-4.6, 2.4], o: O = {...BARE, k: WB, heads: FLAT, gutter: 'coping', foot: 3.8, more: cornice(10.0, 0.35)};
  run(b, founded(hips([
    [[a, c], W => F(S77, 10.0, b3([1.1, 2.8, 4.4], 1.05, 9), {paint: [[0.05, W - 0.05]], col: PAINT, shops: [S(0.5, 3.4, PAINT)], doors: doors(3.95, 1, PAINT, 0.9)}, {...o, r: [[tall(1.7, 1.0), 2.8]]})],
    [[l, a], side(S77, 10.0, [1.25], [0.9, 3.0], o)],
    [[c, z], W => F(S77, 10.0, b3([1.5, 3.9, 6.2], 1.05, 9), {paint: [[0.05, W - 0.05]], col: PAINT, shops: [S(0.5, 3.6, PAINT)], windows: [win(6.0, 1.1, 0.9, 3.0)]}, o)],
  ], 1.7)));
  whole(b, [l, a, c, [-4.6, 2.4], [-2.6, 3.5]], tiled(10.0, 1.7), WB, 3);
};
const wpw81: Build = (_w, _d, b) => {
  const y: P2 = [3.5, 7.4], a: P2 = [7.21, 0.54], c: P2 = [-2.35, -4.75], z: P2 = [-4.8, -3.5], o: O = {...BARE, k: WB, heads: FLAT, gutter: 'coping', foot: 3.8, more: cornice(10.0, 0.35)};
  run(b, founded(hips([
    [[a, c], W => F(S77, 10.0, b3([1.5, 3.3, 5.5, 7.7, 9.5], 1.1, 9), {paint: [[0.05, W - 0.05]], col: PAINT, shops: [S(0.8, 4.6, PAINT), S(6.9, 10.2, PAINT)], doors: doors(5.2, 1, DARK, 1.0)}, {...o, r: [[tall(2.3, 1.0), 5.5]]})],
    [[y, a], side(S77, 10.0, [1.6, 3.9, 6.2], [0.9, 3.0], o)], [[c, z], side(S77, 10.0, [1.4], [0.9, 3.0], o)],
  ], 1.9)));
  longCorner(b, [y, a, c, z], 4.6, tiled(10.0, 1.9), WB);
};
const wpw87: Build = (_w, _d, b) => {
  const s87 = fl([[5.1, 7.4], [8.1, 10.3]]), S89 = fl([[6.2, 8.6]]), stepped = (flip: boolean, g: Ground): House => W => { const f = (t: number) => flip ? W - t : t; return house(S89, 11.1, [f(1.25), f(3.65), f(4.95)], g, {k: B, heads: WHITE, band: true, roof: flight(2.75, 4.7, 5, [-0.7, 1.2]), at: f(3.35)})(W); };
  const broken = (ts: number[], e: number, g: Ground, y: [number, number]): House => N(fl([y]), e, ts, g, {...BB, bal: [0], wide: 2.3, roof: top([[2.95, 0.3], [1.85, 3.2], [1.0, 3.3], [0.8, 3.8], [0.8, 4.8], [0.05, 4.8]], [0.25, 1.9], {w: 1.9, n: 2, hoist: false})});
  run(b, founded(row([-0.87, -9.26], [-49.78, 12.16], [
    [6.67, () => F(s87, 12.3, [{t: 1.45, w: 1.15}, {t: 4.75, w: 1.6}], sold('N', PAINT)([], 6.67).g, {k: B, heads: WHITE, gutter: 'coping', foot: 4.25, up: 1.5, oriels: [white(4.75, 2.5, [0, 1])], lucarnes: [{t: 1.5, w: 1.1, flat: true, h: 1.4}], r: [[top([[1.6, 0.1], [1.3, 1.0], [0.9, 2.0], [0.7, 2.9], [0.45, 3.0], [0.4, 3.6], [0.05, 3.8]], [0.05, 1.6], {coping: TRIM, hoist: false}), 4.75]], more: (p, W) => { p.box(0, W / 2, 11.5, 12.3, 0, 0.06, TRIM); }})],
    [6.73, stepped(false, sold('L', PAINT))], [6.5, stepped(true, up(0, [2.5, 4.9], 1, {hood: true}))],
    [6.46, N(fl([[7.6, 9.8]]), 11.6, [1.3, 3.3, 5.3], up(2, [3.6, 5.9]), {...RB, heads: WHITE, wb: [0], wide: 2.3, more: cornice(11.6, 0.6), roof: spire(1.3, 4.0, [0.1, 1.7], TRIM), dormers: [0.7]})],
    [7.03, N(fl([[4.7, 6.9], [8.8, 10.9]]), 12.0, [1.9, 3.9, 6.0], sold('L', GREY), {k: B, heads: FIELD, roof: top([[3.25, 0.2], [3.2, 0.9], [2.4, 1.6], [2.2, 2.1], [1.6, 2.4], [1.4, 3.2], [1.0, 3.4], [0.9, 4.2], [0.5, 4.4], [0.05, 5.2]], [0.3, 1.8], {hoist: false}), foot: 4.1})],
    [6.69, broken([1.7, 3.6, 5.5], 10.8, up(2, [3.3, 5.4]), [7.2, 9.5])], [6.56, broken([1.8, 3.7, 5.6], 11.6, up(0, [4.0, 6.1]), [8.0, 10.1])],
    [6.73, drum(false)],
  ])));
};
const drum = (flip: boolean): House => W => { const f = (t: number) => flip ? W - t : t, a = f(2.9), z = f(5.95), t2 = [-0.85, 0.85].map(d => a + d);
  return F(fl([[4.95, 7.2], [8.7, 10.8]]), 12.4, [...t2.map(t => ({t, w: 1.1})), {t: z, w: 1.05}], {doors: doors(z - 0.55, 1, 'bronze', 1.1), windows: t2.map(t => win(t, 1.1, 1.6, 3.7))}, {k: R, band: 'sandstone' as O['band'], heads: FIELD, gutter: 'blocks', foot: 4.2, doorTop: 3.3,
    more: p => { const [t0, t1] = [a - 1.95, a + 1.95]; p.box(t0, t1, 4.3, 4.45, 0, 0.75, 'dark'); railing(p, BLACK, t0, t1, 4.45, 0.9, 0.72, 0.2); },
    r: [[top([[1.9, 0.2], [1.75, 1.1], [1.75, 2.2], [1.6, 3.0], [1.1, 3.8], [0.5, 4.2], [0.05, 4.3]], [0.2, 1.8], {round: true, hoist: true}), a]]}); };
const wpw103: Build = (_w, _d, b) => {
  const s105 = fl([[5.7, 7.8], [9.0, 11.1]]), frieze = (ts: number[], g: Ground, q: Q = {}): House => N(s105, 13.0, ts, g, {k: B, heads: same('arch'), wb: [0, 1], wide: 2.2, more: cornice(13.0, 0.9), roof: tall(2.1), dormers: [0.8], ...q});
  const s117 = fl([[6.9, 8.8], [10.1, 12.0]]), tower = (g: Ground): House => W => house(s117, 13.6, [1.5, 3.4, W - 1.5], g, {k: R, band: true, heads: same('lintel'), mid: 2, bay: [0], bw: 1.6, bal: [1], wide: 1.7, roof: top([[1.4, 0.05], [1.4, 2.2], [1.1, 2.6], [0.85, 4.3], [0.05, 4.3]], [0.0, 1.5], {round: true, hoist: false}), lucarnes: [{t: 2.4, w: 1.2}], more: cornice(13.6, 0.8)})(W);
  run(b, founded(row([-0.27, -10.1], [-50.74, 11.88], [
    [6.92, drum(true)], [6.33, frieze([1.9, 3.9, 5.8], up(0, [2.4, 4.6], 2))], [6.33, frieze([1.3, 3.4, 5.4], up(2, [2.4, 4.6], 2), {wb: [], bal: [0, 1]})],
    [6.46, frieze([1.3, 3.3, 5.2], up(2, [1.8, 4.0], 2), {e: 12.0, slope: tiled(12.0, 1.7), S: fl([[5.0, 7.1], [8.2, 10.1]]), foot: 4.35, wb: [], bal: [0, 1], roof: tall(1.4), more: cornice(12.0, 0.4)} as Q)],
    [6.5, frieze([1.5, 3.5, 5.6], up(2, [2.5, 4.7], 2), {wb: [], bal: [0, 1], roof: HOIST, more: cornice(13.0, 0.4)})],
    [8.03, N(fl([[4.6, 7.2], [8.6, 10.8]]), 13.6, [1.8, 4.2, 6.5], up(2, [1.6, 3.4]), {k: R, band: 'gold' as O['band'], heads: FIELD, bal: [0], wide: 2.0, roof: barn(3.85, 3.6, DARK), at: 4.0})],
    [7.2, tower(up(2, [3.4, 5.5]))], [7.2, tower(ts => ({y: [3.4, 5.5], rest: [], g: {paint: [[0.05, 4.7]], col: 'red', shops: [S(0.3, 4.5, 'red')], doors: doors(ts[2] - 0.5, 1, DARK, 1.0)}}))],
  ])));
};
const S121 = fl([[7.2, 9.5]]);
const wpw119: Build = (_w, _d, b) => {
  const villa = (flip: boolean): House => W => { const f = (t: number) => flip ? W - t : t; return house(S121, 11.1, [f(1.2), f(3.0), f(5.2)], up(2, [3.7, 5.9], 1, {hood: true, leaf: flip ? 'red' : DARK}), {k: B, band: true, heads: WHITE, mid: 1, roof: top([[1.95, 0.1], [1.0, 1.9], [1.1, 2.6], [0.05, 2.6]], [0.1, 1.5], {coping: TRIM, hoist: false}), at: f(2.1), lucarnes: [{t: f(5.2), w: 0.9}]})(W); };
  const ridge = (ts: number[], k: Look, e: number, g: Ground, S: Line['S']): House => N(S, e, ts, g, {k, band: true, heads: WHITE, roof: top([[3.1, 0.3], [2.5, 1.9], [2.6, 2.3], [1.6, 2.7], [1.6, 3.2], [1.0, 3.5], [0.85, 5.2], [0.5, 5.8], [0.05, 6.0]], [0.0, 1.7], {w: 1.2, coping: TRIM, hoist: false})});
  run(b, founded(row([1.15, -11.6], [-48.15, 9.88], [
    [6.6, villa(true)], [6.6, villa(false)], [6.33, villa(true)],
    [6.69, N(fl([[6.3, 8.6], [9.7, 11.7]]), 13.1, [2.2, 4.2, 6.2].map(t => t - 0.35), up(0, [2.5, 5.0], 1, {hood: true}), {k: B, band: true, heads: ['white', 'lintel'], bal: [0], wide: 2.3, slope: flat(13.1), more: cornice(13.1, 1.2)})],
    [6.89, N(fl([[7.1, 9.5], [10.6, 12.2]]), 13.7, [1.7, 3.7, 5.7], up(0, [3.4, 5.9]), {k: B, band: true, heads: ['white', 'lintel'], bal: [0], wide: 2.3, slope: flat(13.7), more: cornice(13.7, 1.2)})],
    [6.86, gabled(4.0, 11.6)],
    [6.86, ridge([1.9, 3.9, 5.8], BLACK, 10.9, up(0, [2.7, 5.1], 1, {hood: true}), fl([[6.6, 9.1]]))], [6.86, ridge([1.9, 3.9, 5.9], B, 11.3, up(0, [3.5, 5.8], 1, {hood: true}), fl([[7.3, 9.6]]))],
  ])));
};
/** Red brick under one pointed gable, with a white bay. */
const gabled = (at: number, e: number): House => N(fl([[e - 4.4, e - 2.1]]), e, [at - 2.0, at, at + 1.8], up(0, [e - 8.4, e - 6.2]), {k: R, heads: FIELD, bay: [0], bw: 1.9, roof: top([[2.7, 0.2], [0.65, 3.2], [0.6, 4.6], [0.4, 4.9], [0.05, 5.0]], [0.0, 1.8], {w: 1.15, hoist: false})});
const wpw135: Build = (_w, _d, b) => {
  const dressed = (S: Line['S'], e: number, ts: number[], g: Ground, q: Q = {}): House => N(S, e, ts, g, {k: B, band: true, heads: WHITE, bal: [0], wide: 2.4, more: cornice(e, 0.95), roof: tall(2.0), dormers: [0.9], ...q});
  run(b, founded(row([-0.25, -7.15], [-51.56, 14.94], [
    [6.75, gabled(4.15, 11.0)],
    [7.09, N(fl([[6.1, 8.5]]), 10.0, [2.5, 4.3, 6.4], up(2, [2.6, 4.8], 1, {hood: true}), {k: B, heads: WHITE, mid: 0, roof: stair(1.7, 3.8), at: 3.3, more: all(p => { p.box(1.3, 5.3, 5.6, 5.75, 0, 0.8, TRIM); railing(p, BLACK, 1.35, 5.25, 5.75, 0.8, 0.72, 0.2); p.box(1.3, 5.3, 6.5, 6.56, 0.7, 0.8, TRIM); }, cornice(10.0, 0.4)), lucarnes: [{t: 6.1, w: 0.9}]})],
    [7.04, dressed(fl([[6.9, 9.2]]), 10.6, [1.9, 3.8, 5.7], up(2, [3.3, 5.6], 1, {leaf: 'red'}), {roof: top([[1.75, 0.1], [0.9, 2.0], [0.9, 2.6], [0.05, 2.6]], [0.1, 1.4], {coping: TRIM, hoist: false}), more: cornice(10.6, 0.4)})],
    [7.09, dressed(fl([[6.0, 8.3]]), 10.1, [1.9, 3.9, 5.9], up(2, [2.4, 4.6]))], [6.92, dressed(fl([[6.8, 9.1]]), 11.0, [1.8, 3.7, 5.7], up(0, [3.3, 5.6]))],
    [7.15, dressed(fl([[6.7, 9.0]]), 11.0, [1.5, 3.5, 5.6], up(0, [2.9, 5.2]), {roof: spire(1.15, 3.9, [0.1, 1.4]), more: cornice(11.0, 0.5)})],
    [6.86, dressed(fl([[6.1, 8.2], [9.6, 11.6]]), 13.7, [1.7, 3.7, 5.8], up(2, [2.8, 4.9], 1, {leaf: 'bronze'}), {k: R, bal: [], roof: tall(2.2), more: cornice(13.7, 1.0)})],
    [6.96, N(fl([[7.0, 9.6]]), 11.3, [1.9, 3.8, 5.7], up(2, [3.4, 5.8], 1, {leaf: 'bronze'}), {k: B, band: true, heads: WHITE, roof: flight(3.1, 5.3, 6, [0.1, 1.7], {coping: TRIM})})],
  ])));
};
/* 1893 and 1894: shops round the corner of the Jacob Obrechtstraat, under slate roofs with white dormers. */
const MEWS = fl([[5.0, 7.1]]), box = (t: number, w = 1.3, h = 1.9) => ({t, w, flat: true, h});
const wpw151: Build = (_w, _d, b) => {
  const m: P2 = [-18.06, -2.0], c: P2 = [-26.45, 1.65], d: P2 = [-26.9, 3.36], S151 = fl([[4.5, 6.4], [7.7, 9.7]]), twin = (g: Ground): House => N(S151, 11.4, [1.8, 3.7, 5.6], g, {k: B, band: 'sandstone' as O['band'], heads: same('arch'), bal: [1], wide: 1.5, roof: tall(2.1), dormers: [1.0], more: cornice(11.4, 0.4), foot: 4.0});
  run(b, founded(hips([
    ...row([-0.6, -9.51], m, [[6.5, twin(front('L', PAINT))], [6.5, twin(front('R', PAINT))],
      [6.04, N(fl([[5.0, 7.1], [8.4, 10.3]]), 11.9, [1.5, 3.4, 5.3], sold('N', DARK), {k: B, heads: WHITE, bal: [1], roof: tall(2.3), up: 1.9, foot: 4.3, more: all(cornice(11.9, 0.5), awnings([3.0], 5.4, 4.05, DARK, 0.3, 1.0))})]]),
    [[m, c], W => F(MEWS, 8.5, [...only([1.15, 2.65], 1.1, [0]), ...only([6.15, 7.95], 1.1, [0])], {paint: [[0.05, W - 0.05]], col: DARK, shops: [S(0.4, 3.6, DARK), S(5.3, W - 0.3, DARK)], doors: doors(4.0, 1, DARK, 0.95)}, {...BARE, k: R, band: true, heads: WHITE, gutter: 'coping', foot: 4.2, more: cornice(8.5, 0.7), lucarnes: [box(1.9), box(4.4), box(7.2)]})],
    [[c, d], F(MEWS, 8.5, only([0.88], 0.95, [0]), {paint: [[0.05, 1.72]], col: DARK, windows: [win(0.88, 1.0, 0.8, 3.0)]}, {...BARE, k: R, gutter: 'coping', foot: 4.2, more: cornice(8.5, 0.7)})],
    ...row([-26.87, 3.4], [-31.19, 20.43], [
      [5.85, N(fl([[5.3, 8.0]]), 9.5, [1.0, 2.8, 4.8].map(t => t + 0.25), sold('L', DARK, 'white'), {k: B, heads: WHITE, band: true, bal: [0], wide: 1.6, more: cornice(9.5, 0.8), roof: tall(2.6, 1.4), up: 1.8, dormers: [0.9, 4.9], foot: 4.5})],
      [5.98, W => F(fl([[4.7, 6.6], [7.9, 9.7]]), 10.1, [{t: 3.2, w: 2.5, floors: [0]}, ...only([1.75, 3.1, 4.5], 1.1, [1])], {paint: [[0.05, W - 0.05]], col: 'stone', windows: [win(W / 2, 2.0, 0.9, 2.9)], doors: [...doors(0.5, 1, 'bronze', 0.95), ...doors(W - 1.4, 1, DARK, 0.95)]}, {k: B, heads: FLAT, gutter: 'coping', foot: 4.0, r: [[top([[2.75, 0.2], [2.75, 2.3], [1.9, 2.9], [0.05, 4.6]], [1.3, 2.4], {w: 1.4, n: 2, hoist: false}), W / 2]]})],
      [5.73, N(fl([[4.9, 7.3]]), 8.7, [1.4, 3.3, 5.0], sold('N', 'green'), {k: B, heads: WHITE, more: all(cornice(8.7, 0.8), awnings([2.85], 5.0, 4.05, 'green', 0.3, 0.9)), roof: tall(2.2, 1.7), up: 1.8, dormers: [1.0], foot: 4.2})],
    ]),
  ], 1.8)));
  bodies(b, [[[m, c, d], 5, 8.5, R, 1.8]]);
};
const wpw165: Build = (_w, _d, b) => {
  const y: P2 = [-2.0, -2.0], a: P2 = [-2.48, -0.33], c: P2 = [-0.62, 3.78], z: P2 = [7.1, 0.6], s165 = fl([[4.8, 7.2]]), o: O = {...BARE, k: R, band: true, heads: WHITE, gutter: 'coping', foot: 4.0, more: cornice(8.6, 0.6)};
  run(b, founded(hips([
    [[a, c], F(s165, 8.6, b3([1.4, 3.3], 1.05, 9), {paint: [[0.05, 4.46]], col: PAINT, shops: [S(0.35, 2.9, PAINT)], doors: doors(3.35, 1, PAINT, 0.85)}, {...o, lucarnes: [box(2.2)]})],
    [[y, a], F(s165, 8.6, only([0.87], 0.95, [0]), {paint: [[0.05, 1.69]], col: PAINT, windows: [win(0.87, 1.0, 0.8, 3.0)]}, o)],
    [[c, z], side(s165, 8.6, [1.6, 4.2], [1.0, 3.0], o)],
  ], 1.6)));
  whole(b, [y, a, c, z], tiled(8.6, 1.6), R);
};
const wpw171: Build = (_w, _d, b) => {
  const a: P2 = [2.27, 2.14], c: P2 = [0.6, -1.98], d: P2 = [-0.9, -2.8], z: P2 = [-5.1, 5.1], s173 = fl([[5.4, 7.8]]), S177 = fl([[5.0, 7.4]]), o: O = {...BARE, k: R, gutter: 'coping', foot: 4.4, more: cornice(8.8, 0.6)};
  run(b, founded(hips([
    [[a, c], F(s173, 8.8, b3([1.25, 3.1], 1.05, 9), {paint: [[0.05, 4.4]], col: DARK, shops: [S(0.4, 3.1, DARK)], windows: [win(3.75, 0.8, 0.9, 3.0)]}, {...o, r: [[tall(2.0), 2.2]]})],
    [[c, d], F(s173, 8.8, only([0.85], 0.95, [0]), {paint: [[0.05, 1.65]], col: DARK, windows: [win(0.85, 1.0, 0.8, 3.0)]}, o)],
    [[d, z], W => F(s173, 8.8, b3([1.6, 4.0, 6.6], 1.05, 9), {paint: [[0.05, W - 0.05]], col: DARK, windows: [win(2.4, 3.2, 0.9, 3.0), win(6.6, 1.05, 1.0, 3.0)]}, o)],
    ...row([-5.98, -5.6], [-16.34, -11.32], [
      [6.11, N(fl([[4.5, 6.8], [7.8, 9.8]]), 10.9, [0.9, 2.8, 4.6].map(t => t + 0.4), sold('N', PAINT), {k: B, heads: WHITE, band: true, bay: [0], bw: 1.8, roof: top([[2.85, 0.2], [2.8, 0.8], [2.1, 1.3], [1.9, 2.0], [1.2, 2.4], [1.0, 3.0], [0.4, 3.4], [0.05, 3.7]], [0.2, 1.8], {coping: TRIM, hoist: true}), foot: 3.8})],
      [5.7, N(S177, 8.6, [0.9, 2.7, 4.8].map(t => t + 0.25), sold('R', DARK, 'white'), {k: B, heads: WHITE, band: true, bal: [0], wide: 1.4, more: cornice(8.6, 0.9), roof: tall(2.4), dormers: [0.9, 4.8], foot: 4.2, up: 1.6})],
    ]),
  ], 1.7)));
  whole(b, [a, c, d, z], tiled(8.8, 1.7), R);
};
const S183 = fl([[4.8, 7.1], [8.2, 10.3]]);
const wpw179: Build = (_w, _d, b) => {
  const y: P2 = [4.61, -5.54], a: P2 = [3.07, -6.36], m: P2 = [-6.7, -2.09], s179 = fl([[5.0, 7.2], [8.2, 10.2]]), wide = (k: Look, ts: number[], e: number, g: Ground): House => N(S183, e, ts, g, {k, band: true, heads: WHITE, bal: [0, 1], wide: 2.3, roof: tall(2.4, 2.1), more: cornice(e, 0.9), dormers: [0.9]}), o: O = {...BARE, k: B, band: true, heads: WHITE, gutter: 'coping', foot: 4.1, slope: flat(11.0)};
  run(b, founded([
    [[a, m], W => F(s179, 11.0, b3([1.2, 3.3, 6.8, 8.4].map(t => t + 0.4), 1.05, 9), {paint: [[0.05, W - 0.05]], col: DARK, shops: [S(0.6, 4.6, DARK), S(6.4, 9.9, DARK)], doors: doors(5.0, 1, DARK, 0.95)}, o)],
    [[y, a], F(s179, 11.0, only([0.87], 0.95, [0, 1]), {paint: [[0.05, 1.7]], col: DARK, windows: [win(0.87, 1.0, 0.8, 3.0)]}, o)],
    ...row(m, [-50.61, 16.92], [
      [6.33, N(fl([[4.4, 6.8], [8.0, 10.2]]), 11.7, [1.2, 3.2, 5.2], sold('R', PAINT), {k: B, band: true, heads: WHITE, bal: [1], wide: 1.8, more: cornice(11.7, 0.8), roof: tall(2.2), up: 1.9, foot: 3.8})],
      [6.86, wide(B, [1.4, 3.5, 5.6], 11.7, up(2, [1.2, 3.5], 2))], [6.79, wide(R, [1.2, 3.4, 5.6], 12.2, up(2, [1.4, 3.6], 2))], [6.69, wide(R, [1.2, 3.4, 5.6], 12.2, up(2, [1.4, 3.6], 2))],
      [6.92, N(fl([[5.0, 7.1], [8.8, 10.9]]), 12.2, [1.4, 3.4, 5.4], (_t, W) => ({g: {paint: [[0.05, W - 0.05]], col: 'stone', doors: doors(0.8, 1, 'bronze', 1.1), windows: [win(3.2, 1.1, 1.2, 3.4), win(5.2, 1.1, 1.2, 3.4)]}}), {k: B, band: true, heads: WHITE, bay: [0], bw: 2.3, wb: [1], wide: 1.8, more: cornice(12.2, 0.5), up: 2.0, roof: top([[1.1, 0.05], [1.1, 2.6], [1.0, 2.9], [0.05, 3.8]], [0.6, 2.1], {coping: TRIM, hoist: false})})],
      [7.62, N(fl([[7.2, 9.6]]), 11.6, [1.7, 3.9, 6.1], up(0, [3.2, 5.6], 1, {hood: true, leaf: 'bronze'}), {k: B, heads: WHITE, wb: [0], wide: 2.6, roof: top([[2.05, 0.15], [0.9, 2.2], [0.95, 2.5], [0.05, 2.5]], [0.1, 1.5], {coping: TRIM, hoist: false}), at: 5.05, r: [[tall(2.0), 1.5]], more: (p, W) => { p.box(0, W * 0.34, 10.7, 11.6, 0, 0.1, TRIM); }})],
      [6.63, N(fl([[6.8, 9.0], [10.2, 12.2]]), 13.5, [1.0, 3.0, 5.0], up(0, [2.9, 5.1]), {k: B, heads: same('arch'), slope: flat(13.5), bal: [0], wide: 2.2, more: cornice(13.5, 1.0)})],
    ]),
  ]));
  bodies(b, [[[y, a, m], 5, 11.0, B, 0]]);
};
const wpw195: Build = (_w, _d, b) => {
  const s = fl([[5.1, 7.3], [8.6, 10.8]]), S203 = fl([[6.0, 8.2], [9.4, 11.3]]), notched = (e: number, ts: number[], g: Ground, roof: Roof, q: Q = {}): House => N(s, e, ts, g, {k: B, heads: WHITE, bal: [0, 1], wide: 2.3, roof, more: cornice(e, 0.9), lucarnes: [ts[0], ts[2]].map(t => ({t: t - 0.25, w: 0.8})), ...q});
  const white3 = (k: Look, ts: number[]): House => N(S203, 12.8, ts, up(0, [2.5, 4.8], 1, {hood: true, leaf: 'bronze'}), {k, heads: same('lintel'), bal: [0], wide: 2.2, slope: flat(12.8), more: cornice(12.8, 1.2)});
  run(b, founded(row([-1.87, -10.48], [-52.64, 11.52], [
    [6.75, N(s, 11.8, [1.2, 3.4, 5.4], up(2, [1.5, 3.8], 2), {k: B, heads: WHITE, bal: [0, 1], wide: 2.3, more: cornice(11.8, 0.8), broad: [1.6, 3.4, 5.2]})],
    [6.86, notched(12.5, [1.5, 3.7, 5.9], up(2, [1.5, 3.8], 2), stair(1.2, 3.1))],
    [7.55, N(S183, 11.5, [1.4, 3.5, 5.6], up(0, [1.5, 3.7]), {k: R, band: true, heads: WHITE, bal: [1], wide: 2.2, more: cornice(11.5, 0.9), roof: tall(2.2, 2.1), dormers: [0.9]})],
    [6.75, N(s, 12.2, [1.3, 3.5, 5.7], (_t, W) => ({g: {paint: [[0.05, W - 0.05]], col: 'bronze', doors: doors(0.5, 2, 'red', 0.8), windows: [win(W * 0.65, 3.6, 1.0, 3.1)]}}), {k: R, band: true, heads: WHITE, bal: [1], wide: 2.3, more: cornice(12.2, 0.9), roof: tall(2.3, 2.1), dormers: [0.9]})],
    [6.63, white3(B, [1.4, 3.4, 5.4])], [6.73, white3(BLACK, [1.6, 3.7, 5.8])],
    [7.15, notched(12.7, [1.9, 4.0, 6.2], up(0, [1.5, 3.8], 2, {leaf: 'bronze'}), stair(1.1, 3.1), {bay: [0], bw: 2.6, bal: [], wb: [1], wide: 2.7})], [6.92, notched(12.0, [1.4, 3.4, 5.5], up(0, [1.4, 3.6], 2), stair(1.1, 2.9), {bay: [0], bw: 2.3, bal: [], wb: [1], wide: 2.4})],
  ])));
};
const wpw211: Build = (_w, _d, b) => {
  const s211 = fl([[4.4, 6.6], [7.7, 9.8], [10.9, 13.0]]), boards = (ts: number[], g: Ground): House => N(s211, 13.5, ts, g, {k: R, heads: ['white', 'white', 'lintel'], big: {1: 2.2}, roof: barn(2.75, 4.0), at: 3.0, foot: 3.7, up: 1.3});
  const ruby = (ts: number[], leaf: 'red' | 'white'): House => N(fl([[6.8, 9.2]]), 10.6, ts, up(2, [3.1, 5.5], 1, {leaf}), {k: R, band: 'gold' as O['band'], heads: ['round'], wb: [0], wide: 2.2, more: cornice(10.6, 0.5), roof: arch(2.4), dormers: [0.9, 5.0]});
  const m: P2 = [-36.05, 6.11], c: P2 = [-40.45, 7.9], d: P2 = [-43.2, 12.13], z: P2 = [-38.86, 21.46], s223 = fl([[6.7, 9.0]]), o: O = {...BARE, k: BLACK, heads: ['round'], gutter: 'coping', foot: 6.2, more: cornice(10.0, 0.5)};
  const cafe = (W: number): Line['g'] => ({paint: [[0.05, W - 0.05]], col: 'blue', shops: [S(0.4, W - 0.4, 'blue', 3.0)]});
  run(b, founded(hips([...row([-1.45, -9.01], m, [
    [5.74, boards([1.5, 4.5], front('L', PAINT))], [6.38, boards([1.7, 4.8], sold('L', DARK))],
    [6.8, N(fl([[4.2, 6.5], [7.8, 9.8], [11.0, 12.7]]), 13.7, [1.6, 3.6, 5.5], () => ({g: {windows: [win(3.35, 1.6, 0.6, 2.8), win(5.25, 1.2, 0.6, 2.8)], doors: doors(0.9, 1, DARK, 1.0)}}), {k: B, band: true, heads: WHITE, bay: [1], bw: 2.1, bal: [2], wide: 2.2, slope: flat(13.7), more: cornice(13.7, 0.5), foot: 3.6})],
    [6.8, W => { const S = fl([[2.9, 5.4], [6.6, 8.9], [10.0, 12.4], [13.4, 15.5]]); return F(S, 16.2, [...only([3.4, 5.2], 1.15, [0, 1, 2, 3]), {t: 1.1, w: 1.1, door: 1, wide: 1.9, floors: [1, 2]}], {doors: doors(0.55, 1, 'bronze', 1.1), windows: []}, {k: WB, heads: FLAT, gutter: 'rail', slope: flat(16.2), foot: 2.6, doorTop: 2.3, more: p => { p.box(W - 0.35, W, 16.2, 17.4, -0.4, 0.1, 'concrete'); p.box(2.0, 2.4, 13.6, 17.4, -0.4, 0.1, 'concrete'); }}); }],
    [6.04, ruby([1.4, 3.3, 5.2], 'red')], [5.97, ruby([1.4, 3.3, 5.2], 'white')],
  ]),
    [[m, c], W => F(s223, 10.0, b3([1.3, 3.4], 1.15, 9), cafe(W), o)], [[c, d], W => F(s223, 10.0, b3([1.4, 3.6], 1.15, 9), cafe(W), o)],
    [[d, z], W => F(s223, 10.0, b3([1.2, 4.5, 7.3, 9.4], 1.15, 9), cafe(W), {...o, more: all(cornice(10.0, 0.5), awnings([W / 2], W - 0.6, 4.05, DARK, 0.3, 1.1)), lucarnes: [box(1.2), box(4.4), box(9.2, 1.1)], r: [[top([[1.1, 0.05], [1.05, 2.4], [0.6, 2.6], [0.6, 3.4], [0.05, 3.4]], [0.2, 1.9], {round: true, hoist: false}), 7.3]]})],
  ], 2.4)));
  bodies(b, [[[m, c, d, z], 6, 10.0, BLACK, 2.4]]);
};
export const WILLEMSPARK_ODD: Record<string, Build> = {
  'wpw-3-9': wpw3, 'wpw-11': wpw11, 'wpw-13-27': wpw13, 'wpw-29-41': wpw29, 'wpw-43-57': wpw43, 'wpw-59-71': wpw59, 'wpw-73-75': wpw73, 'wpw-77': wpw77, 'wpw-81-85': wpw81, 'wpw-87-101': wpw87, 'wpw-103-117': wpw103, 'wpw-119-133': wpw119,
  'wpw-135-149': wpw135, 'wpw-151-163': wpw151, 'wpw-165': wpw165, 'wpw-171-177': wpw171, 'wpw-179-193': wpw179, 'wpw-195-209': wpw195, 'wpw-211-223': wpw211,
};
