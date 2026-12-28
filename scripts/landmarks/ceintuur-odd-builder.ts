/**
 * The odd side of the Ceintuurbaan, from the Ruysdaelkade to the Amstel side of the Van Woustraat: rows of 1880 to 1899 with three windows
 * a floor, the narrow houses with deep porches of 1899, and a tall block of the 1920s. Every front is one line. Sizes were read off
 * rectified panoramas of 2019 to 2025 (Gemeente Amsterdam, CC BY 4.0).
 */
import type {P2} from './hand-block-kit';
import {rect} from './amsterdam-1900/pieces';
import {doors, GREY, PAINT, TRIM, win} from './amsterdam-1910-row';
import {all, basement, cornice, course, quoins, whiteBalcony, type Line, type Piece} from './amsterdam-1870-row';
import {awnings, cornerBody} from './amsterdam-1930-row';
import {crow, lid, steps, type House} from './java-builder';
import {arch, B, b3, BARE, type Build, F, fl, flat, footing, founded, type O, only, R, rows, S, same, tall, tiled, top, twins, white} from './amsterdam-1890-row';
import {A, H, HOIST, home, hood, office, row, sg} from './ceintuur-kit';

const run = rows('Ceintuurbaan');
const FLAT = same('flat'), WHITE = same('white'), DARK = 'dark' as const;
type G = Parameters<typeof H>[2]; type P = Parameters<typeof H>[3];
const lidded = (e: number, h = 0.95): O => ({more: cornice(e, h), gutter: 'coping'}), STRIPED: O = {band: true, heads: WHITE, k: R};

/* 1896: plain brown brick under wooden dormers. */
const S5 = fl([[4.7, 6.8], [8.0, 10.1], [11.2, 13.3]]), plain = (g: G, q: P = {}): House => H(S5, 14.6, g, {heads: FLAT, top: tall(2.7), dd: true, up: 1.7, bal: [0, 1, 2], ...q});
const S1 = fl([[5.4, 7.5], [8.7, 10.8], [12.0, 14.0]]);
const cei1: Build = (_w, _d, b) => {
  const s: P2 = [-6.8, -2.5], n: P2 = [-7.0, 3.4], c: P2 = [-5.4, 4.73], z: P2 = [8.37, 1.69], o: O = {...BARE, heads: FLAT, ...lidded(15.4, 0.7), up: 1.6};
  run(b, founded([
    [[s, n], F(S1, 15.4, b3([1.5, 3.2, 4.85], 1.15, 9), {paint: [[0.05, 5.8]], col: GREY, shops: [S(1.9, 5.5, GREY)], doors: doors(0.5, 1, DARK, 0.95)}, {...o, r: [[tall(2.0), 3.1]]})],
    [[n, c], F(S1, 15.4, [{t: 1.05, w: 1.0, door: 0, wide: 1.4}], {paint: [[0.05, 2.0]], col: GREY, doors: doors(0.55, 1, DARK, 1.0)}, o)],
    [[c, z], F(S1, 15.4, b3([6.2, 9.4, 11.1, 12.8], 1.15, 9), {paint: [[0.05, 8.2]], col: GREY, shops: [S(0.5, 3.9, GREY), S(4.4, 7.9, GREY)], windows: [9.6, 11.4].map(t => win(t, 1.1, 2.9, 4.5)), doors: doors(12.5, 1, DARK, 1.0)}, {...o, r: [[tall(2.4), 11.1]], dormers: [9.4]})],
    ...row(z, [26.09, -2.08], [[6.01, plain(sg('N', DARK), {bal: [1]})], [5.92, plain(sg('R', DARK))], [6.14, plain(sg('N', GREY), {k: {...B, wall: 'sandstone'}, more: cornice(14.6, 0.5)})]]),
  ]));
  cornerBody(b, [s, n, c, z], 6, tiled(15.4, 1.6), B); footing(b, [s, n, c, z], 6);
};
/* 1895 to 1899: red-brown brick with white blocks at the windows. */
const S11 = fl([[4.9, 6.9], [7.9, 9.9], [11.0, 13.0]]), blocks = (g: G, q: P = {}): House => H(S11, 14.0, g, {...STRIPED, ...lidded(14.0, 0.7), top: tall(2.1), dd: true, up: 1.5, ...q});
const cei11: Build = (_w, _d, b) => run(b, founded(row([0.92, 11.87], [32.71, 5.15], [
  [5.52, blocks(sg('N', DARK), {heads: ['white', 'white', 'field'], bal: [1, 2], top: hood(2.6, 0.85), dd: false})], [5.36, blocks(sg('R', PAINT), {bal: [1, 2]})], [5.36, blocks(sg('L', DARK))], [5.45, blocks(sg('L', DARK), {top: tall(1.4, 3.2), dd: false})],
  [5.43, blocks(sg('L', PAINT), {heads: ['white', 'arch', 'arch'], top: hood(3.0), at: 4.2, dd: false})], [5.39, blocks(home('L'), {heads: ['white', 'arch', 'arch'], top: hood(3.0), at: 1.2, dd: false})],
])));
/* 1899: two windows wide and four floors high, with a deep porch beside the shop. */
const S31 = fl([[4.1, 5.8], [7.0, 8.9], [9.9, 11.8], [12.9, 14.8]]);
/** The stair porch: a dark opening two storeys high between white posts, with white scrollwork under its beam. */
const porch = (t: number, w = 1.5): Piece => p => {
  p.face(rect(t - w / 2, t + w / 2, 0.25, 6.2), [], 0.012, 'green');
  for (const s of [-1, 1]) { p.box(t + s * (w / 2 + 0.06) - 0.07, t + s * (w / 2 + 0.06) + 0.07, 0.2, 6.3, 0, 0.1, TRIM); p.box(t + s * w * 0.32 - w * 0.16, t + s * w * 0.32 + w * 0.16, 4.75, 5.0, 0, 0.09, TRIM); }
  p.box(t - w / 2 - 0.1, t + w / 2 + 0.1, 6.2, 6.4, 0, 0.14, TRIM);
};
const deep = (side: 'L' | 'R', shopped: boolean, r = tall(2.0), c: 'white' | 'dark' | 'bronze' = 'white', q: O = {}): House => W => { const f = (t: number) => side === 'R' ? t : W - t, a = f(W * 0.27), z = f(W * 0.73), l = [f(0.15), f(W * 0.5)].sort((x, y) => x - y);
  return F(S31, 15.9, [{t: a, w: 1.1}, {t: z, w: 1.1, floors: [1, 2, 3]}], shopped ? {paint: [[l[0], l[1]]], col: c, shops: [S(l[0] + 0.12, l[1] - 0.12, c)]} : {windows: [win(a, 1.3, 0.9, 3.0)]}, {...STRIPED, ...q, gutter: 'coping', foot: 3.7, up: 1.6, more: all(cornice(15.9, 0.8), porch(z)), r: [[r, W / 2]]}); };
const cei23: Build = (_w, _d, b) => run(b, founded(row([-1.25, 7.42], [32.5, 0.25], [
  [5.63, blocks(sg('R', PAINT), {top: tall(2.2)})], [5.25, blocks(sg('L', 'green'), {bal: [0, 1]})], [5.35, blocks(sg('R', GREY), {top: tall(2.1)})], [5.44, blocks(sg('L', GREY), {heads: ['white', 'white', 'field'], top: hood(2.9, 0.95), more: cornice(14.0, 0.5), dd: false})],
  [4.25, deep('R', false, twins(3.3, 1.3), 'white', {heads: ['white', 'white', 'white', 'field']})], [4.34, deep('L', true)], [4.25, deep('R', true)],
])));
const S53 = fl([[5.9, 7.9], [9.0, 11.0], [12.1, 14.0]]);
const cei37: Build = (_w, _d, b) => {
  const a: P2 = [34.4, 2.94], c: P2 = [44.74, 0.81], d: P2 = [45.85, -1.05], z: P2 = [45.0, -4.9], o: O = {...BARE, k: R, band: 'sandstone' as O['band'], ...lidded(15.3, 0.6), up: 1.7};
  run(b, founded([
    ...row([0, 10.08], [28.57, 4.16], [[4.05, deep('L', true)], [4.12, deep('R', true, tall(2.3), 'bronze')], [4.32, deep('L', false, tall(1.6), 'white')], [4.18, deep('R', false)], [4.25, deep('L', true)], [4.18, deep('R', true)], [4.09, deep('L', true, twins(3.3, 1.3), 'white', {heads: ['white', 'white', 'white', 'field']})]]),
    ...row([28.57, 4.16], a, [[5.94, W => ({...H(fl([[5.1, 7.0], [8.1, 10.0], [11.2, 13.1]]), 14.0, home('R', [2.0, 4.2]), {...STRIPED, bal: [1], up: 1.7, foot: 4.5, oriels: [white(W / 2, 1.7, [0])], top: top([[2.75, 0.2], [2.6, 0.75], [1.9, 0.95], [1.3, 1.6], [0.95, 1.7], [0.9, 2.5], [0.45, 2.6], [0.4, 3.4], [0.05, 3.4]], [0.2, 1.9], {hoist: false}), more: basement([1.05, 2.6], 1.0, 0.4, 1.1)})(W)})]]),
    [[a, c], F(S53, 15.3, [...b3([0.95, 4.4], 1.1, 9), {t: 2.65, w: 1.1, door: 0, wide: 1.7}, ...only([6.4], 0.6, [1, 2], {low: 0.9})], {paint: [[0.05, 10.4]], col: PAINT, shops: [S(1.6, 5.3, PAINT), S(6.0, 10.0, PAINT)], doors: doors(0.4, 1, DARK, 0.9)},
      {...o, r: [[tall(2.3), 2.65]], more: all(cornice(15.3, 0.6), p => { for (const f of S53) p.box(8.4, 9.5, f.sill, f.head, 0, 0.04, 'sandstone'); })})],
    [[c, d], F(S53, 15.3, [], {paint: [[0.05, 2.1]], col: PAINT, doors: doors(0.6, 1, DARK, 1.0)}, o)],
    [[d, z], F(S53, 15.3, b3([1.2, 2.9], 1.0, 9), {paint: [[0.05, 3.9]], col: PAINT, shops: [S(0.4, 3.5, PAINT)]}, o)],
  ]));
  cornerBody(b, [a, c, d, z], 5.5, tiled(15.3, 1.7), R); footing(b, [a, c, d, z], 5.5);
};
/* 1896 to 1899: brown brick, iron balconies and a white dormer on every house. */
const S57 = fl([[4.9, 7.0], [8.0, 10.1], [11.2, 13.3]]), S61 = fl([[4.7, 6.8], [7.8, 9.9], [10.8, 12.9]]), later = (g: G, q: P = {}): House => H(S61, 14.0, g, {heads: FLAT, top: tall(2.1), dd: true, up: 1.8, ...q});
const cei55: Build = (_w, _d, b) => {
  const s: P2 = [-3.5, -7.7], n: P2 = [-0.65, 6.05], c: P2 = [0.7, 7.05], z: P2 = [5.55, 5.91], o: O = {...BARE, heads: FLAT, ...lidded(14.7, 0.6), up: 1.7};
  run(b, founded([
    [[s, n], F(S57, 14.7, b3([1.3, 3.8, 6.4, 8.9, 11.6], 1.15, 9), {paint: [[2.6, 13.95]], col: 'red', shops: [S(3.0, 6.2, 'red'), S(6.8, 10.0, 'red'), S(10.5, 13.6, 'red')], doors: doors(0.6, 1, DARK, 0.95), windows: [win(2.05, 0.6, 1.6, 3.0)]}, {...o, r: [[tall(2.0), 3.8], [tall(2.0), 8.9]]})],
    [[n, c], F(S57, 14.7, b3([0.85], 1.0, 9), {paint: [[0.05, 1.6]], col: 'red', doors: doors(0.35, 1, DARK, 0.95)}, o)],
    [[c, z], F(S57, 14.7, b3([1.4, 3.4], 1.15, 9), {paint: [[0.05, 4.9]], col: 'red', shops: [S(0.4, 3.4, 'red')], doors: doors(3.8, 1, 'red', 0.9)}, {...o, r: [[lid(1.8, 1.2), 1.4]]})],
    ...row(z, [44.12, -2.23], [
      [5.85, H(S57, 14.6, sg('L', PAINT), {heads: ['field', 'flat', 'flat'], top: tall(2.2), dd: true, ...lidded(14.6, 0.35)})], [6.14, H(S57, 14.6, sg('L', PAINT), {heads: ['field', 'flat', 'flat'], top: tall(2.2), dd: true, ...lidded(14.6, 0.35)})],
      [5.45, later(sg('R', PAINT))], [5.5, later(sg('L', PAINT))], [5.52, later(sg('R', PAINT))], [5.43, later(sg('N', DARK))], [5.52, later(sg('L', PAINT))],
    ]),
  ]));
  cornerBody(b, [s, n, c, z], 5, tiled(14.7, 1.7), B); footing(b, [s, n, c, z], 5);
};
/* 1897: red houses in mirrored pairs, broad curved gables and white bays. */
const S77 = fl([[5.5, 7.7], [8.7, 10.9]]), broad = top([[2.7, 0.2], [2.6, 0.9], [2.45, 1.4], [1.7, 1.6], [1.65, 2.4], [1.75, 2.45], [1.75, 2.9], [0.05, 2.9]], [0.35, 1.85], {w: 0.9, at: -0.5, also: [[0.5, 0.9]], hoist: true}), sharp = top([[1.75, 0.2], [1.6, 0.9], [1.0, 1.3], [0.55, 2.4], [0.55, 2.95], [0.05, 2.95]], [0.1, 1.7], {w: 1.15, hoist: true});
const curved = (g: G): House => H(S77, 12.1, g, {...STRIPED, heads: ['field', 'field'], bal: [1], top: broad, up: 1.8}), bayed = (g: G): House => W => ({...H(S77, 12.1, g, {...STRIPED, heads: ['white', 'field'], bal: [1], top: sharp, up: 1.8})(W), oriels: [white(W / 2, 1.9, [0])], bays: [{t: W * 0.2, w: 1.12}, {t: W * 0.8, w: 1.12}, {t: W / 2, w: 1.12, door: 1, wide: 2.1, floors: [1]}]});
const bayfront = (e: number, S0: Line['S'], g: G, q: P = {}): House => W => ({...H(S0, e, g, {heads: WHITE, ...lidded(e, 0.8), top: HOIST, dd: true, up: 1.6, ...q})(W), oriels: [white(W / 2, 1.9, [0])], bays: [{t: W * 0.2, w: 1.15}, {t: W * 0.8, w: 1.15}, {t: W / 2, w: 1.15, floors: [2]}, {t: W / 2, w: 1.15, door: 1, wide: 1.9, floors: [1]}]});
const S91 = fl([[4.5, 6.5], [7.6, 9.6], [11.0, 12.5], [13.6, 15.1], [16.2, 17.7]]);
const cei71: Build = (_w, _d, b) => {
  const s: P2 = [88.9, -21.3], n: P2 = [89.9, -17.2], c: P2 = [91.38, -16.22], z: P2 = [102.29, -18.54], E91 = 14.7, towers: Piece = p => { for (const [a, q] of [[0.1, 3.0], [6.9, 9.9]]) { p.box(a, q, E91 - 0.1, 18.3, -2.6, 0, 'greyBrick'); p.box(a - 0.12, q + 0.12, 18.2, 18.8, -2.7, 0.18, TRIM); for (const [y0, y1] of [[13.5, 15.0], [16.2, 17.7]]) { p.box((a + q) / 2 - 0.95, (a + q) / 2 + 0.95, y0, y1, 0, 0.05, TRIM); p.face(rect((a + q) / 2 - 0.8, (a + q) / 2 - 0.05, y0 + 0.12, y1 - 0.12), [], 0.06, 'glass'); p.face(rect((a + q) / 2 + 0.05, (a + q) / 2 + 0.8, y0 + 0.12, y1 - 0.12), [], 0.06, 'glass'); } } };
  run(b, founded([
    ...row([-1.2, 5.78], [2.52, 4.99], [[3.83, H(fl([[4.9, 6.9], [7.9, 9.6], [10.3, 12.0]]), 13.0, sg('N', DARK), {k: R, ts: [0.68, 1.88, 3.08], w: 0.85, bal: [], heads: WHITE, ...lidded(13.0, 0.7), top: tall(1.8, 1.0), up: 1.6})]]),
    ...row([4.23, 2.13], [27.53, -2.79], [[6.14, bayfront(14.2, fl([[4.5, 6.6], [7.6, 9.7], [10.8, 12.8]]), sg('N', DARK))], [6.28, bayfront(14.7, fl([[5.4, 7.4], [8.7, 10.7], [11.8, 13.8]]), sg('N', PAINT), {k: R})], [5.68, curved(sg('N', PAINT))], [5.69, bayed(sg('R', PAINT))]]),
    ...row([38.8, -5.17], [50.2, -7.56], [[5.81, bayed(sg('R', DARK))], [5.81, curved(sg('R', PAINT))]]),
    [[s, n], F(S91.slice(0, 3), E91, b3([1.2, 3.0], 1.15, 9), {paint: [[0.05, 4.1]], col: DARK, windows: [win(2.1, 3.0, 0.9, 2.9)]}, {...BARE, k: R, heads: FLAT, gutter: 'coping', up: 2.0})],
    [[n, c], F(S91.slice(0, 3), E91, [], {paint: [[0.05, 1.7]], col: DARK, doors: doors(0.4, 1, DARK, 0.95)}, {...BARE, k: R, heads: FLAT, gutter: 'coping', up: 2.0})],
    [[c, z], F(S91.slice(0, 3), E91, [...b3([7.5, 9.4], 1.1, 9), ...only([0.9, 2.5], 1.1, [0])], {paint: [[0.05, 11.1]], col: DARK, shops: [S(0.5, 3.5, DARK), S(3.8, 6.4, DARK), S(6.8, 9.8, DARK)], doors: doors(10.05, 1, DARK, 0.95)}, {...BARE, k: R, heads: FLAT, gutter: 'coping', up: 2.4, oriels: [{...white(5.0, 3.1, [0, 1, 2]), up: 14.6}], more: towers})],
  ]));
  cornerBody(b, [s, n, c, z], 4, tiled(E91, 2.0), R); footing(b, [s, n, c, z], 4);
};
const cei103: Build = (_w, _d, b) => run(b, founded([...row([2.93, 28], [25.04, 23.29], [
  [5.81, W => ({...H(fl([[4.5, 6.4], [7.6, 9.7], [10.9, 12.9]]), 14.3, sg('N', 'stone'), {band: true, heads: WHITE, k: R, gutter: 'coping', slope: flat(14.3)})(W), oriels: [white(W / 2, 1.8, [0])], bays: [{t: W * 0.2, w: 1.12}, {t: W * 0.8, w: 1.12}, {t: W / 2, w: 1.12, floors: [2]}, {t: W / 2, w: 1.12, door: 1, wide: 1.8, floors: [1]}]})],
  [5.6, H(A, 14.3, sg('L', GREY), {k: R, heads: FLAT, gutter: 'coping', slope: flat(14.3), bal: [1]})], [5.6, blocks(sg('N', GREY), {e: 14.2, bal: [0, 1, 2], top: tall(2.1)})], [5.6, blocks(sg('N', GREY), {e: 14.2, bal: [0, 1, 2], top: tall(2.1)})],
]), // The same building's front on the Eerste Jan van der Heijdenstraat.
  [[[-2.32, -25.88], [-7.82, -24.63]], H(fl([[4.1, 5.95], [7.0, 8.85], [9.9, 11.5]]), 13.1, W => ({paint: [[0.05, W - 0.05]], col: PAINT, doors: doors(0.6, 1, 'bronze', 0.95), windows: [win(3.4, 2.4, 1.3, 2.8)]}), {ts: [1.2, 2.75, 4.3], bal: [], heads: FLAT, ...lidded(13.1, 0.9), top: HOIST})],
]));
const S141 = fl([[4.8, 6.9], [8.0, 10.1], [11.2, 13.4]]), S151 = fl([[5.0, 7.2], [8.2, 10.3]]);
const cei141: Build = (_w, _d, b) => {
  const a: P2 = [39.42, 1.64], c: P2 = [66.3, -5.25], z: P2 = [61.9, -15.8], m: P2 = [49.3, -0.45], q: P2 = [65.6, -3.9], SB = fl([[4.8, 5.8], [6.7, 8.8], [9.8, 11.8]]), SC = fl([[5.2, 6.2], [7.3, 9.3], [10.4, 12.4]]);
  const glass: Piece = (p, W) => p.box(0, W, 3.95, 4.1, 0, 1.1, GREY), store = (l: [number, number][]): Line['g'] => ({paint: [[0.05, l[l.length - 1][1] + 0.3]], col: 'red', shops: l.map(([t0, t1]) => S(t0, t1, 'red'))});
  run(b, founded([
    ...row([-1.02, 10.1], a, [
      [5.56, H(S141, 14.7, sg('R', PAINT), {heads: FLAT, top: HOIST, dd: true, up: 1.6})], [5.65, H(S141, 14.7, sg('N', DARK), {heads: FLAT, top: tall(2.3), dd: true, ...lidded(14.7, 0.5)})],
      [6.41, blocks(sg('L', PAINT), {bal: [0]})], [6.21, blocks(sg('N', DARK), {bal: [0]})], [5.92, H(fl([[5.6, 7.7], [8.8, 10.8], [11.9, 13.8]]), 15.3, sg('R', PAINT), {k: R, heads: FLAT, bal: [0, 1], gutter: 'coping', slope: flat(15.3)})],
      [5.85, H(S151, 12.3, sg('R', DARK), {heads: FLAT, ...lidded(12.3, 0.5), top: HOIST, dd: true})], [5.65, H(S151, 12.3, sg('L', PAINT), {k: R, heads: FLAT, ...lidded(12.3, 0.5), top: HOIST, up: 1.8})],
    ]),
    [[a, m], F(fl([[4.9, 6.9], [7.9, 9.9]]), 11.6, b3([1.4, 3.3, 5.1, 6.9, 8.8], 1.05, 9), store([[0.5, 4.6], [5.2, 9.7]]), {k: R, heads: FLAT, ...lidded(11.6, 0.5), foot: 4.3, more: all(cornice(11.6, 0.5), glass)})],
    [[m, q], F(SB, 13.6, b3([1.1, 3.6, 6.1, 8.6, 11.1], 1.1, 9), store([[0.5, 4.0], [4.6, 8.0], [8.6, 12.0], [12.6, 16.2]]), {...BARE, k: R, heads: FLAT, foot: 4.3, gutter: 'coping', more: all(cornice(13.6, 0.7), glass), up: 1.5, r: [[tall(2.0), 3.6], [tall(2.0), 11.1]]})],
    [[q, c], F(SC, 13.6, [], {paint: [[0.05, 1.45]], col: PAINT, doors: doors(0.3, 1, DARK, 0.9)}, {...BARE, k: R, heads: FLAT, foot: 4.4, gutter: 'coping', more: cornice(13.6, 0.7), up: 1.5, oriels: [{...white(0.76, 1.3, [1, 2], 0.5), up: 13.5}]})],
    [[c, z], F(SC, 13.6, [...b3([1.0, 2.9, 4.7], 1.1, 9), ...only([6.7, 10.7], 1.15, [1, 2])], {paint: [[0.05, 11.3]], col: PAINT, windows: [win(2.9, 2.2, 0.8, 2.9), win(8.7, 4.2, 0.8, 3.0)], doors: [...doors(0.5, 1, DARK, 0.9), ...doors(4.8, 1, DARK, 0.9)]}, {...BARE, k: R, heads: FLAT, foot: 4.4, gutter: 'coping', more: cornice(13.6, 0.7), up: 1.5, oriels: [{...white(8.8, 2.0, [1, 2]), up: 13.5}], r: [[crow(3.2), 2.9], [tall(2.0), 6.7]]})],
  ]));
  cornerBody(b, [m, q, c, z], 6, tiled(13.6, 1.5), R); footing(b, [m, q, c, z], 6);
};
/* 1888 to 1890: flat window heads under a deep white cornice, homes below. */
const S157 = fl([[4.6, 6.6], [7.7, 9.7], [10.8, 12.8]]), S163 = fl([[4.6, 6.8], [7.8, 9.9], [11.0, 13.2]]), S175 = fl([[4.6, 6.8], [7.9, 10.0], [11.2, 13.3]]);
const calm = (g: G, q: P = {}): House => H(S163, 14.7, g, {k: R, heads: FLAT, ...lidded(14.7, 0.85), top: tall(2.2), dd: true, up: 1.8, ...q});
const cei157: Build = (_w, _d, b) => {
  const s: P2 = [-8.25, -0.25], n: P2 = [-6.0, 4.9], c: P2 = [-4.5, 5.42], m: P2 = [7.45, -0.62], z: P2 = [10.77, -2.3], o: O = {...BARE, k: R, ...STRIPED, ...lidded(15.1, 1.1), up: 1.4};
  run(b, founded([
    [[s, n], F(S157, 15.1, [{t: 1.8, w: 1.15}, {t: 3.75, w: 1.15, floors: [0, 2]}, {t: 3.75, w: 1.15, door: 1, wide: 1.9, floors: [1]}], {paint: [[0.05, 5.55]], col: DARK, shops: [S(0.8, 5.1, DARK)]}, {...o, r: [[tall(2.4), 3.75]]})],
    [[n, c], F(S157, 15.1, [], {paint: [[0.05, 1.5]], col: DARK, doors: doors(0.35, 1, DARK, 0.9)}, o)],
    [[c, m], F(S157, 15.1, [{t: 5.4, w: 1.0, low: 0.6}, {t: 9.1, w: 0.45, floors: [1, 2], low: 1.4}], {paint: [[0.05, 11.7]], col: DARK, shops: [S(0.6, 5.4, DARK), S(6.2, 11.2, DARK)]}, {...BARE, k: R, ...lidded(15.1, 1.1), heads: WHITE, up: 1.4, more: cornice(15.1, 1.1)})],
    [[m, z], F(fl([[3.2, 3.5]]), 3.9, [], {doors: doors(1.2, 1, DARK, 1.0)}, {k: R, gutter: 'coping', slope: flat(3.9), foot: 3.1, deep: 4})],
    ...row(z, [16.27, -5.07], [[6.18, H(fl([[4.6, 6.8], [8.1, 10.0], [11.2, 13.2]]), 14.7, office('R', PAINT), {...STRIPED, ...lidded(14.7, 1.0), bal: [1], top: tall(2.6), up: 1.4})]]),
    ...row([21.66, -7.79], [48.62, -21.38], [[5.95, calm(home('R'), {bal: [0, 1, 2]})], [6.06, calm(home('R'), {bal: [1, 2]})], [6.06, calm(home('R'), {})], [6.06, calm(home('R'), {bal: [1, 2]})], [6.01, calm(home('R'), {bal: [1, 2]})]]),
  ]));
  cornerBody(b, [s, n, c, m], 5, tiled(15.1, 1.4), R); footing(b, [s, n, c, m], 5);
};
const slim = (ds: number): House => W => F(S175, 14.8, b3([1.15, W - 1.05], 1.1, 9), {doors: doors(ds, 1, DARK, 0.9), windows: [win(ds < 1.5 ? W - 1.05 : 1.15, 1.1, 1.3, 3.2)]}, {band: 'sandstone' as O['band'], heads: FLAT, ...lidded(14.8, 0.8), up: 1.6, dormers: [1.2, W - 1.1]});
const S179 = fl([[4.8, 7.1], [8.2, 10.4], [11.5, 13.8]]), stately = (g: G, q: P = {}): House => H(S179, 15.1, g, {band: 'sandstone' as O['band'], heads: FLAT, ...lidded(15.1, 1.0), top: tall(2.4), dd: true, up: 1.8, ...q});
const cei173: Build = (_w, _d, b) => run(b, founded([
  ...row([3.41, 6.47], [7.01, 4.66], [[4.08, W => ({...slim(0.6)(W), dormers: [], ...(({tops}) => ({tops}))(H(S175, 14.8, home('L'), {top: steps(3.4, 0.3), at: W / 2})(W))})]]), ...row([8.96, 3.68], [16.5, -0.12], [[4.25, slim(2.6)], [4.2, slim(0.7)]]),
  ...row([18.49, -1.16], [51.2, -17.66], [
    [6.12, stately(home('R'), {ts: [0.95, 2.75, 4.8], mid: 2, at: 4.8, dd: false, dormers: [1.0]})], [6.12, stately(sg('N', 'bronze'))], [6.52, stately(home('L'))],
    [5.71, H(S163, 14.8, sg('R', DARK), {heads: FLAT, ...lidded(14.8, 0.7), bal: [1, 2], top: tall(2.2), dd: true})], [6.12, H(S163, 14.8, sg('R', PAINT), {heads: FLAT, ...lidded(14.8, 0.7), bal: [1, 2], top: tall(2.5), dd: true})], [6.12, H(S163, 14.8, sg('N', DARK), {k: R, heads: FLAT, ...lidded(14.8, 0.7), top: tall(2.4), dd: true})],
  ]),
  ...row([51.3, -17.45], [57.65, -20.57], [
    [5.0, () => F(fl([[4.3, 6.6], [7.8, 10.0], [11.2, 13.3]]), 14.7, [{t: 1.6, w: 1.15, door: 0, wide: 1.8}, {t: 3.5, w: 1.15}], {paint: [[0.05, 4.95]], col: GREY, windows: [win(2.2, 3.2, 0.8, 2.8)], doors: doors(4.0, 1, DARK, 0.85)}, {band: true, heads: WHITE, ...lidded(14.7, 0.9), up: 1.6, r: [[arch(2.0), 2.5]]})],
    [2.05, W => F(fl([[5.2, 6.9]]), 8.6, [{t: W / 2, w: 0.9}], {paint: [[0.05, W - 0.05]], col: GREY, doors: doors(0.5, 1, DARK, 0.95)}, {heads: FLAT, gutter: 'coping', slope: flat(8.6), deep: 6})],
  ]),
]));
/* 1896: plain red-brown fronts, yellow brick with round heads, and wooden bays. */
const S195 = fl([[4.9, 6.9], [8.0, 10.0], [11.0, 13.1]]), row195 = (g: G, q: P = {}): House => H(S195, 14.2, g, {k: R, heads: FLAT, ...lidded(14.2, 0.5), top: HOIST, dd: true, bal: [1, 2], up: 1.8, ...q});
const S193 = fl([[3.8, 5.9], [7.0, 9.1], [10.1, 12.1]]);
const cei193: Build = (_w, _d, b) => {
  const s: P2 = [-4.45, -1.9], a: P2 = [1.16, 9.16], z: P2 = [7.96, 5.8], o: O = {...BARE, k: R, heads: FLAT, ...lidded(13.2, 0.7), up: 1.7};
  run(b, founded([
    [[s, a], F(S193, 13.2, b3([2.4, 6.0, 10.0], 1.15, 9), {windows: [win(9.4, 2.6, 0.9, 2.9)], doors: doors(3.0, 1, DARK, 0.95)}, {...o, foot: 3.4})],
    [[a, z], F(S193, 13.2, [{t: 0.7, w: 1.0}, {t: 4.0, w: 1.1}, {t: 5.75, w: 0.55}, {t: 6.95, w: 0.95}, {t: 2.15, w: 1.05, door: 2, wide: 1.9, floors: [2]}], {paint: [[0.05, 7.5]], col: DARK, shops: [S(0.4, 3.9, DARK), S(5.3, 7.2, DARK)], doors: doors(4.2, 1, PAINT, 0.9)}, {...o, foot: 3.4, oriels: [white(2.15, 1.9, [0, 1])], r: [[tall(2.2), 2.15]], dormers: [4.6]})],
    ...row(z, [18.21, 0.55], [[5.71, row195(sg('R', PAINT))], [5.78, row195(sg('B', PAINT))]]),
    ...row([23.39, -2.07], [38.94, -9.95], [[5.83, row195(sg('B', PAINT), {top: tall(2.0)})], [5.83, row195(office('R', GREY), {bal: [0, 1, 2], top: tall(2.0)})], [5.77, row195(sg('L', GREY), {bal: [0, 1, 2], top: tall(2.0)})]]),
  ]));
  cornerBody(b, [s, a, z], 5, tiled(13.2, 1.7), R); footing(b, [s, a, z], 5);
};
const S207 = fl([[5.1, 7.2], [8.3, 10.4], [11.5, 13.5]]), OCHRE = {...B, wall: 'sandstone' as const, arch: 'sandstone' as const};
const bow = (g: G, q: P = {}): House => W => ({...H(S207, 14.6, g, {k: OCHRE, heads: ['field', 'white', 'field'], ...lidded(14.6, 0.5), top: tall(2.1), dd: true, ...q})(W), oriels: [white(W / 2, 1.9, [0])], bays: [{t: W * 0.2, w: 1.12}, {t: W * 0.8, w: 1.12}, {t: W / 2, w: 1.12, floors: [2]}, {t: W / 2, w: 1.12, door: 1, wide: 1.9, floors: [1]}]});
const S215 = fl([[4.7, 6.8], [7.9, 9.9], [11.0, 13.0]]);
const cei207: Build = (_w, _d, b) => run(b, founded(row([-0.69, 5.59], [25.54, -7.61], [
  [5.83, H(S207, 14.6, sg('N', PAINT), {k: R, band: true, heads: ['field', 'white', 'arch'], bal: [1], top: hood(2.9)})], [5.83, bow(sg('N', 'bronze'))], [5.89, H(S207, 14.6, office('L', DARK), {k: R, band: true, heads: ['field', 'white', 'field'], bal: [0, 1], top: hood(2.6), at: 3.6})],
  [6.0, bow(office('R', DARK))], [5.78, H(S215, 14.4, W => ({paint: [[1.4, W - 0.4]], col: DARK, shops: [S(2.0, W - 0.6, DARK)], windows: [win(0.75, 0.9, 1.2, 2.7)]}), {k: R, band: true, heads: ['arch', 'white', 'white'], bal: [1], top: hood(2.6)})],
])));
const S219 = fl([[5.6, 7.7], [8.8, 10.8], [12.0, 14.0]]), S227 = fl([[5.0, 7.1], [8.1, 10.2], [11.2, 13.2]]), railed = (ts: number, l: number[]): Piece => all(...l.map(y => whiteBalcony(ts, 1.8, y)));
const last = (g: G, q: P = {}): House => H(S227, 14.0, g, {heads: ['arch', 'white', 'flat'], ...lidded(14.0, 0.35), top: tall(2.2), dd: true, up: 1.8, ...q});
const cei219: Build = (_w, _d, b) => {
  const crowned = (g: G): House => W => ({...H(S219, 15.5, g, {heads: FLAT, bal: [], top: lid(2.1, 1.3), dd: true, up: 1.7, gutter: 'coping'})(W), more: all(cornice(15.5, 0.9), railed(W / 2, S219.map(f => f.sill - 0.25)), lid(2.1, 1.3)(W / 2, 15.5).more!)});
  run(b, founded(row([2.26, 8.81], [44.15, -12.42], [
    [6.0, crowned(sg('R', PAINT))], [5.83, crowned(office('R', GREY))],
    [11.88, W => F(fl([[6.1, 8.2], [9.3, 11.5], [12.7, 14.6]]), 15.6, [...b3([1.2, 4.75, 7.0, 10.6], 1.15, 9), ...only([2.95, 8.8], 1.15, [2])], {paint: [[0.05, W - 0.05]], col: GREY, shops: [S(2.6, 5.7, GREY)], windows: [1.4, 8.4, 10.6].map(t => win(t, 1.7, 0.8, 4.4)), doors: doors(6.1, 1, DARK, 1.0)}, {heads: ['arch', 'arch', 'flat'], gutter: 'coping', slope: flat(15.6), foot: 5.3, more: cornice(15.6, 0.6), oriels: [white(2.95, 1.9, [0, 1]), white(8.8, 1.9, [0, 1])]})],
    [5.83, last(sg('R', PAINT))], [5.83, last(sg('N', PAINT))], [5.83, last(sg('L', GREY))], [5.94, last(sg('L', DARK), {more: all(cornice(14.0, 0.35), awnings([3.0], 4.4, 3.0, 'stone', 0.4, 0.6))})],
  ])));
};
/* 1886 and 1887: tall floors, white blocks and a heavy cornice. */
const S235 = fl([[5.7, 7.6], [8.8, 10.8], [12.1, 14.0]]), S243 = fl([[4.9, 6.8], [8.0, 9.9], [11.1, 12.9]]), heavy = (g: G, q: P = {}): House => H(S235, 15.7, g, {...STRIPED, heads: same('arch'), foot: 4.9, ...lidded(15.7, 1.0), top: arch(2.4), dd: true, up: 1.7, ...q});
const terrace = (g: G): House => W => H(S243, 14.6, g, {...STRIPED, heads: ['white', 'arch', 'white'], bal: [], ts: [W * 0.19, W * 0.47, W * 0.75], top: arch(2.5, 1.4), up: 1.3, more: all(cornice(14.6, 0.95), course([4.7, 7.6, 10.75], TRIM, 0.14, 0.08))})(W);
const arched = (t0: number): G => () => ({doors: doors(t0, 1, DARK, 1.1), windows: [1.3, 3.2].map(t => win(t, 1.1, 1.8, 3.7))});
const cei235: Build = (_w, _d, b) => {
  const s: P2 = [-7.7, -7.1], a: P2 = [-1.25, 9.85], c: P2 = [0.0, 10.25], z: P2 = [5.47, 7.51], o: O = {...BARE, ...STRIPED, heads: same('arch'), foot: 4.9, ...lidded(15.7, 1.0), up: 1.7};
  run(b, founded([
    [[s, a], F(S235, 15.7, [...b3([0.95, 4.8, 7.0, 9.2, 11.5, 13.3], 1.05, 9), {t: 2.65, w: 1.05, door: 0, wide: 1.5}], {paint: [[5.8, 18.0]], col: GREY, shops: [S(6.4, 10.3, GREY), S(10.9, 14.1, GREY), S(14.6, 17.6, GREY)], windows: [0.95, 4.7].map(t => win(t, 1.0, 2.2, 4.0)), doors: doors(2.2, 1, DARK, 0.95)}, {...o, r: [[tall(2.3), 2.65], [tall(2.3), 9.2]]})],
    [[a, c], F(S235, 15.7, [], {paint: [[0.05, 1.25]], col: GREY}, o)],
    [[c, z], F(S235, 15.7, b3([0.95, 2.9, 5.0], 1.05, 9), {paint: [[0.05, 6.05]], col: GREY, shops: [S(0.4, 3.6, GREY)], doors: doors(4.3, 1, DARK, 0.95)}, {...o, r: [[tall(2.4), 2.9]]})],
    ...row(z, [15.54, 2.28], [[5.7, heavy(sg('L', DARK))], [5.64, heavy(home('R', [2.7, 4.5]), {top: arch(2.8, 1.5), more: all(cornice(15.7, 1.0), p => p.box(0.05, 3.5, 0, 2.5, 0, 0.06, 'copper'))})]]),
    ...row([20.57, -0.33], [26.62, -3.48], [[6.76, terrace(arched(4.7))]]), ...row([32.67, -6.62], [44.77, -12.91], [[6.81, terrace(arched(4.7))], [6.82, terrace(office('R', GREY))]]),
  ]));
  cornerBody(b, [s, a, c, z], 5, tiled(15.7, 1.7), R); footing(b, [s, a, c, z], 5);
};
/* 1880: brick between white strips, and the corner house with its white ground storey. */
const S257 = fl([[5.0, 6.9], [7.9, 9.9], [11.0, 12.9]]), strip = (g: G): House => W => ({...H(S257, 14.0, g, {...STRIPED, bal: [], ts: [W * 0.3, W * 0.7], mid: 0, up: 1.2, r: undefined})(W), tops: [], more: all(cornice(14.0, 0.9), tall(1.6, 1.0)(W / 2, 14.0).more!, course([7.35, 10.35], TRIM, 0.14, 0.06), p => { for (const t of [0.05, W - 0.4]) p.box(t, t + 0.35, 4.7, 13.2, 0, 0.07, TRIM); })});
const S263 = fl([[5.8, 7.9], [9.2, 11.4], [12.8, 14.8]]);
const cei257: Build = (_w, _d, b) => {
  const a: P2 = [14.67, 0.47], c: P2 = [27.57, -6.14], z: P2 = [25.25, -13.9], o: O = {...BARE, k: B, heads: WHITE, gutter: 'coping', foot: 5.3, up: 1.4};
  run(b, founded([
    ...row([0.94, 7.5], a, [[5.13, strip(sg('N', GREY))], [5.13, strip(sg('N', DARK))], [5.18, strip(sg('L', DARK))]]),
    [[a, c], F(S263, 17.4, b3([2.1, 4.3, 6.5], 1.15, 9), {paint: [[0.05, 14.4]], col: PAINT, shops: [S(7.9, 10.9, PAINT), S(11.5, 14.0, PAINT)], windows: [2.1, 4.3, 6.3].map(t => win(t, 1.15, 2.3, 4.4))}, {...o, oriels: [white(12.6, 2.1, [0])], more: all(cornice(17.4, 1.5), course([5.2], TRIM, 0.4, 0.12), quoins([0.3, 14.2], 5.7, 15.9), p => { p.box(7.7, 13.3, 13.0, 14.7, 0, 0.05, 'stone'); p.box(7.9, 13.1, 13.15, 14.55, 0.05, 0.07, 'gold'); })})],
    [[c, z], F(S263, 17.4, [...b3([1.7, 6.35], 1.15, 9), {t: 4.0, w: 1.15, door: 0, wide: 2.3}], {paint: [[0.05, 8.0]], col: PAINT, shops: [S(0.8, 4.8, PAINT)], doors: doors(5.6, 2, DARK, 0.72)}, {...o, r: [[tall(1.9), 4.0]], more: all(cornice(17.4, 1.5), course([5.2], TRIM, 0.4, 0.12), quoins([0.3, 7.8], 5.7, 15.9))})],
  ]));
  cornerBody(b, [a, c, z], 6, tiled(17.4, 1.2), B); footing(b, [a, c, z], 6);
};
export const CEINTUUR_ODD: Record<string, Build> = {'cei-1-9': cei1, 'cei-11-21': cei11, 'cei-23-35': cei23, 'cei-37-53': cei37, 'cei-55-69': cei55, 'cei-71-91': cei71, 'cei-103-109': cei103, 'cei-141-155': cei141, 'cei-157-171': cei157, 'cei-173-191': cei173, 'cei-193-205': cei193, 'cei-207-215': cei207, 'cei-219-233': cei219, 'cei-235-249': cei235, 'cei-257-263': cei257};
