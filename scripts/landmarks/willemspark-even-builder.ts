/**
 * The even side of the Willemsparkweg, from the Van Baerlestraat to the Koninginneweg: houses of 1885 to 1897, most of them with a door up
 * a few steps, three windows a floor and a gable or a hoisting dormer. Every house is one line. Sizes were read off rectified panoramas
 * of 2019 to 2023 (Gemeente Amsterdam, CC BY 4.0).
 */
import type {P2} from './hand-block-kit';
import type {Look} from './amsterdam-1900/pieces';
import {doors, GREY, PAINT, TRIM, win} from './amsterdam-1910-row';
import {all, balustrade, basement, cornice, quoins, type Line, type Piece} from './amsterdam-1870-row';
import {awnings, cornerBody} from './amsterdam-1930-row';
import {crow, lid, type House, type Roof} from './java-builder';
import {arch, B, b3, BARE, BLACK, type Build, F, fl, flat, footing, founded, type O, only, R, rows, S, same, tall, tiled, top, white} from './amsterdam-1890-row';
import {barn, row} from './ceintuur-kit';
import {hips, longCorner, curls, flight, front, high, N as house, sold, spire, up, wedge, type Ground, type N as Q} from './willemspark-kit';

const run = rows('Willemsparkweg');
/** The photos of this side start a quarter of a metre in from the edge of the house. */
const N = (floors: Line['S'], e: number, ts: number[], low: Ground, q: Q = {}): House => house(floors, e, ts.map(t => t + 0.25), low, q);
const WHITE = same('white'), FLAT = same('flat'), FIELD = same('field'), DARK = 'dark' as const;
const RB: Q = {k: R, band: true, heads: FIELD}, HOIST = tall(2.6);

/* 1885 to 1889: gables, each its own. */
const wpw12: Build = (_w, _d, b) => {
  const S7 = fl([[6.9, 9.2]]), tooth: Q = {...RB, bal: [0], wide: 2.2}, dorm = tall(3.1, 1.3), S20 = fl([[6.4, 9.0]]);
  /** Half of the gable that nos. 20 and 22 share, over the doors with their white balcony. */
  const porch = (side: 'L' | 'R', W: number): Line => { const f = (t: number) => side === 'L' ? t : W - t, line = ([[0.05, 14.1], [1.0, 13.7], [2.0, 12.9]] as P2[]).map(([t, y]): P2 => [f(t), y]);
    return house(S20, 10.7, [f(1.0), f(2.95), f(4.75)], up(0, [2.9, 5.4]), {...RB, k: B, mid: 0, wb: [0], wide: 1.9, more: cornice(10.7, 0.5), tops: [{m: f(1.0), half: [[0.9, 12.9]], line: side === 'L' ? line : [...line].reverse(), w: 1.0, y: [10.95, 12.3], at: f(1.0), hoist: false}]})(W); };
  run(b, founded(row([-45.95, 30.63], [6.53, 7.84], [
    [5.65, N(S7.map(s => ({...s, head: 9.5})), 11.4, [0.5, 2.3, 4.1], up(2, [3.1, 5.4]), {...RB, k: B, bal: [0], wide: 1.5, more: cornice(11.4, 0.6), roof: dorm})],
    [5.95, N(S7.map(s => ({...s, head: 9.4})), 11.4, [0.9, 2.8, 4.7], high('bronze'), {...RB, k: B, bal: [0], wide: 1.5, more: cornice(11.4, 0.6), roof: dorm})],
    [5.9, N(S7.map(s => ({...s, head: 9.4})), 11.2, [1.0, 2.9, 4.7], high(GREY), {...RB, bal: [0], wide: 1.5, roof: wedge(2.8, 4.6)})],
    [6.94, W => porch('R', W)], [5.99, W => porch('L', W)],
    [7.07, N(S7, 10.4, [1.1, 3.1, 5.1], up(2, [3.2, 5.3], 1, {hood: true}), {...tooth, roof: flight(3.0, 4.9, 5, [0.5, 2.2], {coping: TRIM})})],
    [6.39, N(S7, 10.5, [0.6, 2.7, 4.7], up(0, [3.2, 5.3]), {...tooth, roof: top([[2.85, 0.35], [2.7, 0.9], [1.75, 3.0], [1.0, 3.3], [0.85, 4.8], [0.05, 4.8]], [0.4, 2.1], {w: 1.9, n: 2, coping: TRIM, hoist: false})})],
    [6.67, N(S7, 10.5, [1.0, 3.0, 4.9], up(2, [3.2, 5.3]), {...tooth, roof: top([[2.85, 0.35], [2.85, 0.8], [2.3, 1.2], [2.0, 2.4], [1.9, 3.3], [0.8, 3.6], [0.7, 4.6], [0.05, 4.6]], [0.4, 2.1], {w: 1.7, n: 2, coping: TRIM, hoist: false})})],
    [6.62, N(S7, 10.4, [0.7, 2.7, 4.7], up(0, [3.2, 5.3]), {...tooth, roof: curls(2.8, 4.8)})],
  ])));
};
const wpw30: Build = (_w, _d, b) => {
  const S3 = fl([[6.1, 8.3]]), deco: Q = {k: B, band: true, heads: WHITE, wb: [0], wide: 2.0, more: cornice(9.9, 1.0), dormers: [1.2]};
  const s44 = fl([[5.8, 8.0], [9.5, 10.9]]), twin = (at: number, side: 'L' | 'R', slim: number): House => W => { const ts = [at - 0.72, at + 0.72];
    return F(s44, 12.0, [...ts.map(t => ({t, w: 1.15})), {t: slim, w: 1.0}], {doors: doors(side === 'L' ? 0.3 : W - 1.4, 1, 'blue', 1.05), windows: ts.map(t => win(t, 1.15, 2.0, 4.3))}, {k: B, heads: same('lintel'), gutter: 'coping', slope: tiled(12.0, 1.6), more: all(cornice(12.0, 0.95), basement(ts, 1.0, 0.35, 1.0))}); };
  run(b, founded(row([-40.62, 30.44], [8.15, 9.12], [
    [6.47, twin(3.85, 'L', 0.8)],
    [6.18, N(S3, 10.1, [0.9, 2.75, 4.5], up(0, [2.6, 4.9]), {k: B, heads: WHITE, bal: [0], wide: 1.4, roof: arch(2.3), more: cornice(10.1, 0.6)})],
    [8.7, N(fl([[6.2, 8.6]]), 10.1, [0.6, 2.9, 5.4, 7.7], up(0, [2.5, 4.9]), {k: BLACK, band: true, heads: WHITE, more: (p, W) => { p.box(W * 0.16, W * 0.8, 5.72, 5.85, 0, 0.75, 'dark'); for (let t = W * 0.16; t < W * 0.8; t += 0.16) p.box(t, t + 0.03, 5.85, 6.7, 0.7, 0.73, 'dark'); p.box(W * 0.16, W * 0.8, 6.7, 6.75, 0.68, 0.75, 'dark'); }, roof: wedge(2.7, 3.7, {}, 0.45), at: 4.35})],
    [6.23, N(S3, 9.9, [0.9, 2.8, 4.6], sold('R', DARK), {k: B, band: true, heads: WHITE, bal: [0], wide: 1.4, roof: tall(2.0), dormers: [1.2], more: cornice(9.9, 0.5), foot: 5.2})],
    [6.23, N(S3, 9.9, [0.8, 2.8, 4.7], up(0, [2.4, 4.6]), {...deco, roof: tall(2.0)})],
    [6.34, N(S3, 9.9, [0.9, 2.9, 4.9], up(2, [2.4, 4.7], 1, {leaf: 'bronze', hood: true}), {...deco, roof: arch(2.4)})],
    [6.29, N(S3, 9.9, [0.9, 2.8, 4.7], up(2, [2.4, 4.7]), {...deco, roof: tall(2.0)})],
    [6.67, N(fl([[7.0, 9.6]]), 11.9, [1.1, 3.0, 4.9], high('red', true), {k: B, heads: WHITE, band: true, bal: [0], wide: 1.4, roof: wedge(2.9, 4.1)})],
  ])));
};
const S4 = fl([[5.4, 7.5], [8.8, 10.9]]), blocks = (g: Ground, ts: number[], q: Q = {}): House => N(S4, 12.9, ts, g, {k: BLACK, heads: WHITE, bal: [0, 1], roof: HOIST, more: cornice(12.9, 0.9), dormers: [1.0], ...q});
const wpw46: Build = (_w, _d, b) => {
  const s46 = fl([[5.8, 8.0], [9.5, 10.9]]), s50 = fl([[6.4, 8.9], [10.2, 12.4]]);
  run(b, founded(row([-38.69, 27.61], [6.99, 7.62], [
    [6.42, N(S4, 12.8, [1.0, 3.1, 5.1], front('R', DARK), {k: B, band: true, heads: WHITE, bal: [0, 1], roof: HOIST, more: cornice(12.8, 0.8), dormers: [1.0]})],
    [7.01, blocks(up(0, [2.0, 4.1], 2, {leaf: 'bronze'}), [1.1, 3.2, 5.3])],
    [6.91, blocks(up(2, [2.0, 4.1]), [1.1, 3.2, 5.3])],
    [9.1, N(fl([[6.2, 8.7]]), 10.2, [0.6, 2.9, 5.3, 7.5], (_t, W) => ({y: [2.5, 4.8], rest: [2.7, 5.9, 7.7], g: {doors: [...doors(0.3, 1, DARK, 0.9), ...doors(W * 0.44, 1, 'bronze', 1.0)], windows: [2.65, 5.95, 7.8].map(t => win(t, 1.1, 2.5, 4.8))}}), {k: BLACK, band: true, heads: WHITE, more: (p, W) => { p.box(1.4, W - 2.2, 5.62, 5.75, 0, 0.75, 'dark'); for (let t = 1.4; t < W - 2.2; t += 0.16) p.box(t, t + 0.03, 5.75, 6.6, 0.7, 0.73, 'dark'); p.box(1.4, W - 2.2, 6.6, 6.65, 0.68, 0.75, 'dark'); }, roof: flight(2.7, 4.6, 5, [0.3, 1.8], {w: 1.9, n: 2, coping: TRIM}), at: 4.4})],
    [6.99, W => F(s50, 14.6, [{t: 1.15, w: 1.1}, ...only([3.4, 5.35], 1.15, [0]), {t: 4.4, w: 3.1, floors: [1], door: 1, wide: 3.4}], {doors: doors(0.45, 2, DARK, 0.72), windows: [3.4, 5.35].map(t => win(t, 1.1, 2.7, 5.2))}, {k: R, heads: FIELD, foot: 5.9, doorTop: 5.0, gutter: 'coping', slope: flat(16.2), more: all(basement([3.4, 5.35], 1.0, 0.35, 1.3), p => {
      p.box(0, W, 13.2, 16.1, 0, 0.06, TRIM); for (const t of [1.15, 3.5, 5.3]) p.box(t - 0.6, t + 0.6, 13.6, 14.9, 0, 0.1, 'green'); for (let t = 0.1; t < W; t += 1.1) p.box(t, t + 0.12, 13.2, 15.4, 0, 0.13, 'bronze'); p.run([[0, 15.4], [0.95, 16.1], [0.95, 16.3], [-0.3, 16.3], [-0.3, 15.4]], 0, W, TRIM); })})],
    [7.0, N(fl([[4.6, 6.9], [8.5, 10.4]]), 13.0, [0.8, 2.9, 5.0], front('L', PAINT), {k: B, heads: same('lintel'), bay: [0], bw: 1.9, roof: lid(1.8), more: cornice(13.0, 1.1), foot: 3.7})],
    [6.4, W => { const ts = [1.75, 3.2]; return F(s46, 12.0, [...ts.map(t => ({t, w: 1.15})), {t: 5.5, w: 1.0}], {doors: doors(W - 1.45, 1, 'blue', 1.05), windows: ts.map(t => win(t, 1.15, 2.0, 4.3))}, {k: B, heads: same('lintel'), gutter: 'coping', slope: tiled(12.0, 1.6), more: cornice(12.0, 0.95)}); }],
  ])));
};
const wpw60: Build = (_w, _d, b) => {
  const s62 = fl([[5.1, 7.5], [8.8, 10.8]]), bays: Q = {k: R, heads: WHITE, band: true, bay: [0], bw: 2.4, wb: [1], wide: 2.6, roof: tall(3.0), more: cornice(13.1, 1.0), dormers: [1.0]};
  const y: P2 = [-47.55, 10.2], c: P2 = [-28.94, 20.27], z: P2 = [-26.27, 19.03], s72 = fl([[4.6, 6.8]]), o: O = {k: R, heads: FIELD, band: true, ...BARE, foot: 3.9, gutter: 'coping'};
  run(b, founded(hips([
    [[y, c], W => F(s72, 8.8, b3([1.75, 3.85, 6.05, 7.85, 9.7, 11.6, 13.9, 16.5, 18.9], 1.15, 99), {paint: [[0.05, W - 0.05]], col: GREY, shops: [S(0.6, 3.9, PAINT), S(9.4, 13.4, GREY), S(14.0, W - 0.5, GREY)], doors: doors(7.6, 1, DARK, 1.0)}, {...o, more: cornice(8.8, 0.6), r: [[tall(2.9), 3.85], [tall(2.9), 13.9]], lucarnes: [1.4, 6.6, 10.7, 17.6].map(t => ({t, w: 0.9}))})],
    [[[-49.1, 6.2], y], () => F(s72, 8.8, b3([1.2, 3.1], 1.1, 9), {paint: [[0.05, 4.2]], col: GREY, windows: [win(2.15, 2.6, 0.9, 3.0)]}, {...o, more: cornice(8.8, 0.6)})],
    [[c, z], () => F(s72, 8.8, b3([1.45], 1.1, 9), {paint: [[0.05, 2.85]], col: GREY, windows: [win(1.45, 1.6, 0.9, 3.0)]}, {...o, more: cornice(8.8, 0.6)})],
    ...row(z, [6.01, 4.79], [
      [7.85, N(fl([[4.6, 6.8]]), 8.9, [0.8, 2.6, 4.6, 6.4], sold('L', DARK), {k: B, band: true, heads: FIELD, roof: tall(3.0, 2.0), at: 3.85, dormers: [0.9, 6.6], more: cornice(8.9, 0.6), foot: 4.2})],
      [6.95, N(fl([[5.3, 7.7]]), 9.8, [1.0, 3.2, 5.4], sold('L', GREY), {k: B, heads: FLAT, bal: [0], roof: tall(2.5), more: cornice(9.8, 0.9), foot: 4.6, dormers: [1.2, 5.9]})],
      [6.75, N(s62, 13.1, [0.9, 3.0, 5.1], up(0, [1.5, 3.7], 2), bays)], [6.73, N(s62, 13.1, [0.9, 3.0, 5.1], up(0, [1.5, 3.7], 2, {leaf: 'red'}), bays)],
      [7.05, N(fl([[5.2, 7.5], [8.7, 10.8]]), 12.7, [0.9, 3.1, 5.3], up(2, [1.6, 4.0], 2, {leaf: 'red'}), {k: R, band: true, heads: WHITE, bal: [0, 1], wide: 2.8, roof: HOIST, more: cornice(12.7, 0.4), dormers: [1.0]})],
    ]),
  ], 2.3)));
  const chain: P2[] = [[-49.1, 6.2], y, c, z]; longCorner(b, chain, 6, tiled(8.8, 2.3), R);
};
/* 1890, on the Van Baerlestraat side of the crossing: orange brick with yellow bands and stepped dormers. */
const S78 = fl([[6.2, 8.6]]), YB: O = {k: R, band: 'sandstone' as O['band'], heads: same('arch'), more: cornice(9.8, 0.35)};
const block = top([[1.15, 0.05], [1.15, 1.9], [0.85, 2.1], [0.85, 2.7], [0.45, 2.8], [0.45, 3.4], [0.05, 3.4]], [-0.25, 1.5], {w: 1.1, hoist: false});
const wpw78: Build = (_w, _d, b) => {
  const l: P2 = [-2.5, 20.3], a: P2 = [0.01, 19.2], m: P2 = [2.94, 6.93], c: P2 = [4.91, -1.28], z: P2 = [3.0, -5.6], o: Q = {...YB, ...BARE};
  run(b, founded(hips([
    [[a, m], N(S78, 9.8, [1.3, 3.5, 5.7, 7.5, 9.4, 11.4], up(3, [2.4, 4.8], 1), {...o, mid: 3, skip: {3: [0]}, roof: block, lucarnes: [3.7, 10.6].map(t => ({t, w: 0.9}))})],
    [[m, c], N(S78, 9.8, [1.2, 3.2, 5.0, 6.9], up(2, [2.4, 4.8], 1, {leaf: 'white'}), {...o, mid: 2, skip: {2: [0]}, roof: block, lucarnes: [{t: 2.4, w: 0.9}]})],
    [[l, a], N(S78, 9.8, [1.1], (ts) => ({y: [2.4, 4.8], rest: ts, g: {windows: ts.map(t => win(t, 1.1, 2.4, 4.8))}}), {...o, mid: 0})],
    [[c, z], N(S78, 9.8, [1.0, 3.2], (ts) => ({y: [2.4, 4.8], rest: ts, g: {windows: ts.map(t => win(t, 1.1, 2.4, 4.8))}}), o)],
  ], 2.4)));
  longCorner(b, [l, a, c, z], 5.5, tiled(9.8, 2.4), R);
};
const S84 = fl([[5.2, 7.5], [8.8, 10.8]]), plain = (ts: number[], g: Ground, q: Q = {}): House => N(S84, 12.6, ts, g, {k: B, heads: WHITE, bal: [0, 1], roof: HOIST, more: cornice(12.6, 0.8), dormers: [1.0], ...q});
const BAYED: Q = {k: BLACK, heads: WHITE, band: true, bal: [], bay: [0], bw: 2.5, wb: [1], wide: 2.7, more: cornice(13.4, 1.0), roof: tall(2.6), dormers: [1.0]};
const wpw82: Build = (_w, _d, b) => run(b, founded(row([-41.3, 31.36], [7.6, 10.3], [
  [6.5, plain([1.3, 3.4, 5.5], up(0, [2.0, 4.2]), {k: R})], [6.55, N(S84, 13.4, [1.2, 3.2, 5.2], up(0, [1.8, 4.0], 2, {leaf: 'white'}), BAYED)], [6.8, N(S84, 13.4, [1.4, 3.6, 5.5], up(0, [1.8, 4.0], 2, {leaf: 'white'}), BAYED)],
  [6.45, N(S84, 13.4, [0.6, 2.8, 4.9], up(0, [1.8, 4.0], 2), {...BAYED, k: B})], [6.9, plain([1.4, 3.3, 5.4], up(2, [1.7, 3.9], 2))], [6.45, plain([1.3, 3.2, 5.1], up(0, [1.7, 3.9], 2, {leaf: 'bronze'}))],
  [6.97, N(S84, 13.0, [1.2, 3.2, 5.2], up(2, [1.9, 4.0], 2), {k: {...B, wall: 'sandstone'}, heads: WHITE, bal: [0, 1], more: all(cornice(13.0, 1.0), quoins([2.55, 4.35], 5.0, 11.6, 'sandstone')), roof: HOIST, dormers: [1.0]})],
  [6.8, N(S78, 10.2, [1.4, 3.5, 5.6], up(2, [2.6, 5.0], 1, {leaf: 'bronze'}), {...YB, more: undefined, roof: flight(2.6, 3.9, 4, [-0.4, 1.6], {w: 2.0, n: 2})})],
])));
const S98 = fl([[5.5, 7.8], [8.9, 11.1]]), S106 = fl([[6.0, 8.4], [9.5, 11.6]]), BUST = fl([[7.1, 9.2]]);
const wpw98: Build = (_w, _d, b) => {
  const villa = (ts: number[]): House => N(BUST, 11.0, ts, up(2, [3.2, 5.4], 1, {hood: true}), {k: R, band: true, heads: WHITE, wb: [0], wide: 2.3, more: cornice(11.0, 0.9), roof: top([[1.6, 0.15], [1.45, 0.7], [0.95, 1.1], [0.95, 2.0], [0.65, 2.2], [0.6, 2.8], [0.05, 3.3]], [0.2, 1.5], {coping: TRIM, hoist: false}), dormers: [0.8, 5.6]});
  run(b, founded(row([-42.43, 25.63], [5.55, 4.88], [
    [6.6, villa([1.0, 3.0, 5.0])], [6.42, villa([0.9, 2.8, 4.9])],
    [6.35, N(S106, 13.4, [0.9, 2.9, 4.9], up(2, [2.6, 4.8], 2), {k: BLACK, heads: same('lintel'), wb: [0], bal: [1], wide: 1.6, roof: lid(2.4, 1.3), more: cornice(13.4, 0.5), dormers: [1.0]})],
    [6.65, N(S106, 13.4, [1.1, 3.1, 5.1], up(0, [2.6, 4.8], 2), {k: B, heads: same('lintel'), bal: [0, 1], roof: lid(2.4, 1.3), more: cornice(13.4, 0.5), dormers: [1.0]})],
    [13.08, W => { const S = fl([[4.7, 6.7], [7.6, 9.6], [10.5, 12.5]], 0.1), bays = [{t: 2.75, w: 2.7}, {t: 5.6, w: 1.2}, {t: 7.8, w: 1.2}, {t: 10.7, w: 2.7}]; return F(S, 14.1, bays, {doors: doors(7.3, 1, DARK, 1.1), windows: [win(2.75, 2.6, 1.9, 3.8), win(5.6, 1.2, 1.9, 3.8), win(10.7, 2.6, 1.9, 3.8)]}, {k: {...B, wall: 'sandstone'}, heads: FLAT, gutter: 'coping', slope: tiled(14.1, 2.2, 1.6), more: cornice(14.1, 0.9), lucarnes: [3.6, W - 3.4].map(t => ({t, w: 1.5, flat: true, h: 1.7}))}); }],
    [6.75, N(S98, 13.0, [0.9, 3.0, 5.1], up(0, [2.0, 4.2]), {k: B, heads: FLAT, bal: [0, 1], roof: lid(2.7, 1.3), more: cornice(13.0, 0.9), dormers: [1.0]})],
    [6.35, N(S98, 13.0, [0.6, 2.7, 4.8], up(0, [2.0, 4.2]), {k: R, heads: WHITE, bal: [0, 1], roof: lid(2.7, 1.3), more: cornice(13.0, 0.9), dormers: [1.0]})],
  ])));
};
const wpw116: Build = (_w, _d, b) => {
  const s120 = fl([[5.6, 7.9], [9.1, 11.3], [12.6, 14.5]]), five = (ts: number[]): House => N(s120, 16.0, ts, up(0, [2.3, 4.6], 2), {k: B, band: true, heads: ['white', 'white', 'lintel'], bal: [0, 1], wide: 2.2, more: cornice(16.0, 1.2), slope: flat(16.0), foot: 4.95});
  run(b, founded(row([-42.06, 30.67], [7.66, 9.06], [
    [7.0, N(fl([[7.1, 9.9]]), 11.9, [0.45, 2.55, 4.7], up(0, [3.2, 6.0]), {...RB, heads: WHITE, bal: [0], wide: 2.8, roof: crow(3.0), more: cornice(11.9, 0.9), dormers: [0.9, 5.4]})],
    [6.65, N(fl([[6.6, 8.9]]), 10.7, [0.5, 2.5, 4.5], up(0, [2.7, 4.9], 2), {k: B, heads: FLAT, bal: [0], wide: 2.3, roof: tall(2.2), more: cornice(10.7, 0.9), dormers: [0.8, 5.0]})],
    [6.7, N(fl([[5.8, 8.0], [9.5, 11.7]]), 13.6, [0.6, 2.8, 4.9], up(0, [2.3, 4.7], 2), {k: B, band: true, heads: WHITE, bal: [0, 1], wide: 2.4, roof: tall(2.5), more: cornice(13.6, 1.0), dormers: [0.9, 5.5]})],
    [6.5, N(fl([[6.2, 8.5], [10.1, 12.6]]), 14.8, [0.4, 2.6, 4.8], up(0, [2.6, 5.0], 2), {k: R, band: true, heads: WHITE, bal: [0, 1], wide: 2.2, roof: HOIST, more: cornice(14.8, 0.8)})],
    [6.8, five([0.8, 2.9, 4.9])], [7.23, five([1.1, 3.1, 5.2])],
    [6.68, N(fl([[5.5, 7.9], [9.5, 11.8]]), 13.0, [0.7, 2.9, 5.0], up(0, [2.0, 4.1], 1, {hood: true}), {k: R, heads: ['white', 'field'], bay: [0], bw: 2.1, roof: top([[2.9, 0.1], [1.0, 2.5], [1.15, 2.9], [1.0, 3.2], [0.7, 3.5], [0.7, 4.2], [0.05, 4.2]], [0.3, 2.0], {w: 1.15, coping: TRIM, hoist: false})})],
    [6.7, N(fl([[6.8, 9.1]]), 10.4, [1.0, 3.1, 5.1], up(0, [3.1, 5.3]), {k: BLACK, heads: ['round'], bal: [0], roof: top([[3.0, 0.15], [2.7, 0.6], [0.35, 3.9], [0.35, 4.3], [0.05, 4.3]], [0.3, 1.9], {coping: 'blue', hoist: false}), wide: 1.7})],
  ])));
};
const wpw132: Build = (_w, _d, b) => {
  const S7 = fl([[6.9, 9.1]]), dutch = (ts: number[], k: Look, g: Ground): House => N(S7, 10.2, ts, g, {k, heads: WHITE, bal: [0], wide: 1.3, more: balustrade(0.2, 6.2, 6.15, 0.5), roof: top([[2.7, 0.3], [2.65, 0.9], [2.0, 2.5], [2.1, 2.9], [1.0, 3.2], [0.65, 3.6], [0.6, 4.6], [0.05, 4.9]], [0.3, 1.9], {coping: TRIM, hoist: false})});
  const dark = (ts: number[], g: Ground, roof: Roof): House => N(fl([[6.6, 8.9]]), 10.2, ts, g, {k: BLACK, band: true, heads: WHITE, bal: [0], wide: 2.6, more: cornice(10.2, 0.6), roof, dormers: [0.7]});
  run(b, founded(row([-49.34, 31.77], [7.13, 7.18], [
    [6.2, N(fl([[6.6, 8.9]]), 10.6, [0.7, 2.7, 4.6], up(2, [3.2, 5.6]), {k: R, heads: WHITE, bal: [0], wide: 2.3, roof: tall(2.3), more: cornice(10.6, 0.5), dormers: [1.0]})],
    [7.4, N(fl([[6.6, 8.9]]), 10.6, [1.0, 3.1, 5.2], up(2, [3.3, 5.6]), {...RB, heads: WHITE, bal: [0], wide: 2.4, roof: top([[1.4, 0.1], [1.4, 2.6], [0.05, 2.6]], [0.1, 1.8], {w: 1.2, coping: 'dark'}), more: cornice(10.6, 0.4), dormers: [0.9]})],
    [6.1, N(fl([[6.6, 8.9]]), 10.4, [0.7, 2.5, 4.5], up(2, [3.1, 5.4], 2), {k: B, heads: WHITE, bal: [0], wide: 2.3, roof: lid(2.4, 1.2), more: cornice(10.4, 0.5), dormers: [0.9]})],
    [7.4, dark([0.9, 3.1, 5.3], up(2, [2.8, 5.1], 1, {hood: true}), top([[1.9, 0.2], [1.9, 2.4], [1.0, 2.6], [1.0, 3.9], [0.05, 3.9]], [0.4, 2.1], {coping: 'blue', hoist: false}))],
    [7.1, dark([0.4, 2.5, 4.7], up(0, [2.6, 5.0], 1, {hood: true}), top([[1.9, 0.2], [1.9, 2.4], [1.0, 2.6], [1.0, 3.9], [0.05, 3.9]], [0.4, 2.1], {coping: 'blue', hoist: false}))],
    [6.5, dutch([0.4, 2.4, 4.4], BLACK, up(2, [3.1, 5.3], 1, {hood: true}))], [6.6, dutch([0.4, 2.4, 4.4], B, up(0, [3.1, 5.3], 1, {hood: true}))],
    [6.7, N(fl([[6.6, 9.0]]), 10.4, [0.5, 2.5, 4.5], sold('R', 'bronze'), {k: B, heads: FLAT, bal: [0], wide: 2.2, roof: tall(2.2), more: cornice(10.4, 0.5), dormers: [0.9, 5.4], foot: 5.2})],
    [7.3, N(fl([[6.6, 9.2]]), 10.7, [0.7, 2.8, 4.9], up(2, [3.0, 5.4]), {...RB, heads: WHITE, bal: [0], wide: 2.4, roof: crow(3.0), more: cornice(10.7, 0.9), dormers: [0.9, 5.6]})],
  ])));
};
const hooded = (ts: number[], g: Ground, q: Q = {}): House => N(fl([[4.9, 7.2], [8.4, 10.5]]), 12.0, ts, g, {k: R, band: true, heads: WHITE, ...q});
const wpw150: Build = (_w, _d, b) => {
  // The yards behind lie lower still: the foundation runs on.
  const under = (list: Parameters<typeof founded>[0]): typeof list => list.map(([q, l]) => [q, (W: number) => { const v = typeof l === 'function' ? l(W) : l, base: Piece = p => p.box(0, W, -1.7, -1.15, -(v.deep ?? (v.bare ? 0.35 : 11.5)) - 0.02, v.bare ? 0.1 : 0, 'brick'); return {...v, more: v.more ? all(v.more, base) : base}; }]);
  const y: P2 = [-24.58, 5.85], c: P2 = [-9.03, 14.38], d: P2 = [-7.72, 15.05], z: P2 = [1.47, 11.01], s154 = fl([[5.4, 7.4], [9.0, 11.0]]);
  run(b, founded(under(hips([
    ...row(y, [-14.24, 11.51], [
      [5.9, N(fl([[5.3, 7.6]]), 9.5, [0.9, 2.7, 4.5], sold('N', 'bronze'), {k: R, heads: FLAT, roof: tall(2.2), dormers: [0.9, 4.9], more: all(cornice(9.5, 0.9), awnings([3.0], 5.2, 4.05, 'red', 0.3, 1.0)), up: 1.9, foot: 4.5})],
      [5.9, hooded([0.6, 2.7, 4.6], sold('N', DARK), {bay: [0], bw: 1.7, roof: barn(2.85, 4.0), at: 2.95, foot: 4.0})],
    ]),
    [[[-14.24, 11.51], c], W => F(s154, 12.0, [{t: 1.6, w: 2.4, floors: [0]}, {t: 4.2, w: 1.15, floors: [0]}, {t: 1.55, w: 2.3, floors: [1]}], sold('N', DARK)([], W).g, {k: {...R, wall: 'sandstone'}, heads: FLAT, gutter: 'coping', slope: flat(12.0), foot: 4.7})],
    [[c, d], () => F(fl([[5.2, 7.4]]), 9.4, [{t: 0.73, w: 0.95}], {paint: [[0.05, 1.42]], col: GREY, windows: [win(0.73, 0.9, 1.0, 3.0)]}, {...BARE, k: R, gutter: 'coping', slope: flat(9.4)})],
    [[d, z], N(fl([[5.2, 7.4]]), 9.4, [1.2, 3.0, 5.1, 6.8, 8.2], (_t, W) => ({g: {paint: [[0.05, 4.4]], col: GREY, shops: [S(0.4, 4.0, GREY)], windows: [win(W - 2.75, 1.0, 1.4, 3.9), win(W - 1.35, 1.0, 1.4, 3.9)], doors: doors(4.8, 1, DARK, 0.95)}}), {...BARE, k: R, band: true, heads: WHITE, skip: {2: [0]}, more: cornice(9.4, 0.9), lucarnes: [2.3, 5.6, 8.0].map(t => ({t, w: 1.3, flat: true, h: 1.9}))})],
    [[z, [8.33, 8.02]], hooded([0.7, 2.6, 4.8], up(2, [1.4, 3.8], 2, {only: [1.0, 2.85]}), {wb: [0, 1], wide: 2.4, roof: barn(3.5, 4.0), at: 3.7})],
  ], 1.9))));
  cornerBody(b, [c, d, z], 5, tiled(9.4, 1.9), R); footing(b, [c, d, z], 5);
};
/* 1894 and 1895, round the corner of the Jacob Obrechtstraat. */
const MEWS = fl([[5.5, 7.6]]), SLATE = [{w: 1.3, flat: true, h: 1.9}];
const wpw160: Build = (_w, _d, b) => {
  const trio = (ts: number[]) => ts.map(t => ({...SLATE[0], t}));
  run(b, founded(hips([
    [[[-8.72, -4.28], [-5.95, 2.1]], N(fl([[6.9, 9.1]]), 11.0, [1.0, 3.2, 5.3], up(2, [2.9, 5.3]), {k: B, heads: FIELD, bal: [0], wide: 2.6, roof: top([[1.35, 0.1], [1.2, 1.6], [1.0, 2.8], [0.05, 2.9]], [0.2, 1.6], {hoist: false}), more: cornice(11.0, 0.7), lucarnes: trio([0.95]), dormers: [5.8]})],
    [[[-3.02, 8.82], [-1.4, 9.7]], F(MEWS, 10.0, only([0.9], 1.0, [0]), {windows: [win(0.9, 1.0, 1.2, 4.0)]}, {...BARE, k: R, gutter: 'coping', foot: 4.85, more: cornice(10.0, 0.95)})],
    [[[-21.46, 18.68], [-20.9, 16.54]], F(fl([[5.3, 7.4]]), 9.2, only([1.1], 1.1, [0]), {windows: [win(1.1, 1.1, 2.0, 4.2)]}, {...BARE, k: BLACK, gutter: 'coping', foot: 4.7, more: cornice(9.2, 0.9)})],
    [[[-5.95, 2.1], [-3.02, 8.82]], F(MEWS, 10.0, b3([1.35, 3.75, 5.0, 6.5], 1.1, 9), {windows: [win(1.35, 1.1, 2.2, 4.4), win(5.6, 2.3, 1.2, 4.0)], doors: doors(3.2, 1, DARK, 0.95)}, {...BARE, k: R, heads: WHITE, band: true, gutter: 'coping', foot: 4.85, more: all(cornice(10.0, 0.95), basement([1.35], 1.0, 0.35, 1.1)), lucarnes: trio([1.4, 3.8, 6.0])})],
    [[[-20.9, 16.54], [-23.81, 10.24]], N(fl([[5.3, 7.4]]), 9.2, [0.8, 2.3, 3.7, 5.6], (_t, W) => ({g: {windows: [win(1.75, 2.4, 1.2, 4.0), win(W - 1.1, 1.05, 2.0, 4.2)], doors: doors(3.45, 1, DARK, 0.95)}}), {...BARE, k: BLACK, band: true, heads: WHITE, more: cornice(9.2, 0.9), lucarnes: trio([1.3, 3.4, 5.5]), foot: 4.7})],
    ...row([-25.82, 35.37], [-21.46, 18.68], [
      [6.1, N(fl([[6.0, 8.4]]), 9.9, [0.9, 2.7, 4.5], sold('N', GREY), {k: R, heads: FLAT, roof: tall(2.3), dormers: [0.9, 5.0], more: all(cornice(9.9, 0.95), awnings([3.05], 5.4, 4.05, DARK, 0.3, 1.0)), foot: 4.9})],
      [5.8, N(fl([[5.3, 7.5], [8.8, 10.9]]), 11.8, [1.0, 2.8, 4.6], sold('L', GREY), {k: R, band: true, heads: WHITE, bay: [0], bw: 1.7, roof: barn(2.75, 3.6, 'red'), at: 2.9, foot: 4.2})],
      [5.3, N(MEWS.map(s => ({...s, sill: 5.2, head: 7.4})), 9.2, [0.5, 2.2, 4.1], up(2, [1.7, 4.0], 1, {leaf: 'red'}), {k: R, band: true, heads: WHITE, wb: [0], wide: 2.0, more: cornice(9.2, 0.95), lucarnes: [{t: 2.45, w: 2.5, flat: true, h: 1.9}]})],
    ]),
  ], 1.8)));
  for (const [chain, e, k] of [[[[-5.95, 2.1], [-3.02, 8.82], [-1.4, 9.7]], 10.0, R], [[[-21.46, 18.68], [-20.9, 16.54], [-23.81, 10.24]], 9.2, BLACK]] as [P2[], number, Look][]) { cornerBody(b, chain, 6, tiled(e, 1.8), k); footing(b, chain, 6); }
};
const wpw170: Build = (_w, _d, b) => {
  const s174 = fl([[6.2, 8.2]]), s182 = fl([[6.0, 8.4], [9.5, 12.0]]), key = (ts: number[]): House => N(s174, 9.4, ts, up(0, [2.1, 4.3]), {k: R, heads: same('lintel'), wb: [0], wide: 1.8, roof: wedge(2.45, 4.0, {}, 0.6)});
  const lob = (ts: number[], g: Ground): House => N(s174.map(s => ({...s, sill: 6.3, head: 8.5})), 9.9, ts, g, {k: R, heads: ['round'], bal: [0], wide: 1.9, roof: top([[1.9, 0.15], [1.5, 0.9], [1.05, 1.2], [1.05, 3.1], [0.5, 3.2], [0.4, 3.6], [0.05, 3.7]], [0.4, 2.0], {coping: TRIM, hoist: true}), more: cornice(9.9, 0.7), dormers: [0.6], foot: 5.1});
  const tower = (ts: number[]): House => N(s182, 14.3, ts, up(0, [2.4, 4.7], 2), {k: R, band: true, heads: ['field', 'white'], roof: curls(1.9, 3.7), more: (p, W) => { for (let t = 0.35; t < W - 0.3; t += 0.62) p.box(t, t + 0.36, 13.0, 13.5, 0, 0.05, 'sandstone'); p.box(0, W, 13.8, 14.2, 0, 0.12, 'sandstone'); }});
  const m: P2 = [-4.54, 5.02], c: P2 = [4.4, 1.08], z: P2 = [4.97, -0.59];
  run(b, founded(hips([...row([-42.8, 21.48], m, [
    [7.0, tower([1.0, 3.1, 5.1])], [6.85, tower([1.2, 3.2, 5.2])], [5.42, key([1.0, 2.6, 4.2])], [5.25, lob([0.8, 2.4, 4.0], sold('R', DARK))], [5.25, lob([0.7, 2.3, 3.9], front('L', DARK))], [5.28, key([1.1, 2.6, 4.2])],
    [6.6, N(fl([[5.2, 7.3], [8.5, 10.9]]), 12.0, [0.8, 2.8, 4.9], up(0, [1.8, 4.0], 2), {k: R, band: true, heads: WHITE, bal: [0, 1], roof: barn(3.0, 4.0), at: 3.3})],
  ]),
    [[c, z], F(fl([[5.1, 7.3]]), 9.3, only([0.88], 1.0, [0]), {windows: [win(0.88, 1.0, 1.2, 3.2)]}, {...BARE, k: R, gutter: 'coping', more: cornice(9.3, 0.9)})],
    [[m, c], N(fl([[5.1, 7.3]]), 9.3, [0.7, 2.3, 4.1, 6.2, 8.1], (_t, W) => ({g: {paint: [[2.0, W - 0.1]], col: DARK, shops: [S(3.3, 5.7, DARK), S(6.1, W - 0.4, DARK)], doors: [...doors(0.35, 1, DARK, 0.95), ...doors(2.2, 1, DARK, 0.85)]}}), {...BARE, k: R, band: true, heads: WHITE, skip: {2: [0]}, more: cornice(9.3, 0.9), lucarnes: [1.4, 4.4, 7.8].map(t => ({t, w: 1.3, flat: true, h: 1.9})), foot: 4.3})],
  ], 1.9)));
  cornerBody(b, [m, c, z], 5, tiled(9.3, 1.9), R); footing(b, [m, c, z], 5);
};
const S186 = fl([[6.0, 8.6], [9.6, 12.2]]);
const wpw186: Build = (_w, _d, b) => {
  const small = (ts: number[]): House => N(fl([[5.4, 7.8]]), 9.9, ts, up(2, [2.0, 4.4]), {k: B, band: true, heads: WHITE, bal: [0], wide: 1.4, roof: HOIST, more: cornice(9.9, 1.0), dormers: [0.9]});
  const high5 = (ts: number[], g: Ground): House => N(S186, 14.0, ts, g, {k: B, heads: FLAT, bal: [0, 1], wide: 2.4, roof: HOIST, more: cornice(14.0, 1.2), dormers: [0.9]});
  const sharp = (ts: number[], g: Ground): House => N(S186, 14.0, ts, g, {...RB, heads: WHITE, bal: [0], wide: 2.4, roof: spire(1.3, 4.3, [0.2, 1.9], 'greyBrick')});
  /** A tower with a window in its square top beside two bays under a cornice. */
  const turret = (side: 'L' | 'R'): House => W => { const f = (t: number) => side === 'L' ? t : W - t; return F(fl([[6.4, 8.8], [10.3, 12.5]]), 13.8, [{t: f(0.95), w: 1.1}, {t: f(3.3), w: 1.1, door: 0, wide: 1.4}, {t: f(5.2), w: 1.1}], {doors: doors(f(0.95) - 0.76, 2, DARK, 0.72), windows: [3.3, 5.2].map(t => win(f(t), 1.1, 2.6, 5.0))},
    {k: R, band: 'sandstone' as O['band'], heads: same('arch'), gutter: 'coping', foot: 5.6, doorTop: 4.6, up: 1.3, more: all(basement([f(3.3), f(5.2)], 1.0, 0.35, 1.4), cornice(13.8, 0.4)), r: [[top([[0.9, 0.05], [0.9, 2.9], [0.05, 2.9]], [0.2, 1.8], {w: 1.0}), f(0.95)]]}); };
  run(b, founded(row([-41.94, 29.4], [7.01, 8.04], [[5.9, small([0.7, 2.7, 4.5])], [6.2, small([1.0, 2.9, 4.8])], [6.85, turret('R')], [6.2, turret('L')], [6.6, high5([1.2, 3.4, 5.5], up(2, [2.4, 4.8], 2))], [6.6, high5([0.9, 3.0, 5.2], up(0, [2.4, 4.8], 2, {leaf: 'bronze'}))], [7.88, sharp([1.7, 3.8, 5.9], up(0, [2.7, 5.1], 2))], [7.2, sharp([1.2, 3.3, 5.3], up(0, [2.7, 5.0], 1))]])));
};
const wpw202: Build = (_w, _d, b) => {
  const s6 = fl([[6.3, 8.8]]), pair = fl([[5.7, 8.0], [9.1, 11.2]]), bellied = (roof: Roof, ts: number[]): House => N(s6, 10.4, ts, up(2, [3.2, 5.4], 1, {leaf: 'bronze'}), {...RB, heads: WHITE, bal: [0], wide: 2.4, roof}), low = (ts: number[], q: Q = {}): House => N(s6, 10.3, ts, up(2, [3.0, 5.2], 1, {hood: true}), {k: R, heads: WHITE, band: true, bal: [0], roof: tall(2.3), more: cornice(10.3, 0.4), dormers: [0.9], ...q});
  const arcs = (side: 'L' | 'R'): House => W => { const f = (t: number) => side === 'L' ? t : W - t; return F(pair, 12.4, [{t: f(1.45), w: 1.05}, {t: f(4.15), w: 2.3, door: 0, wide: 3.0, floors: [0]}, ...only([f(3.55), f(4.85)], 1.0, [1])], {doors: doors(f(1.45) - 0.76, 2, side === 'L' ? DARK : 'red', 0.72), windows: [3.6, 4.75].map(t => win(f(t), 1.0, 2.3, 4.5))}, {k: R, band: true, heads: WHITE, gutter: 'coping', foot: 5.0, doorTop: 4.2, up: 1.6, more: cornice(12.4, 0.7), dormers: [f(1.45)], r: [[tall(2.3), f(4.15)]]}); };
  const tail = fl([[5.0, 7.6], [8.6, 11.0]]);
  const y: P2 = [-43.8, 20.2], c: P2 = [-41.0, 29.75], d: P2 = [-39.33, 30.66], m: P2 = [-34.43, 28.45], ochre: Look = {...B, wall: 'sandstone'}, end: O = {...BARE, k: ochre, gutter: 'coping', slope: tiled(12.7, 1.7), foot: 4.5, more: cornice(12.7, 0.5)};
  run(b, founded(hips([
    [[y, c], F(tail, 12.7, b3([2.4, 5.0, 7.6], 1.1, 9), {windows: [2.4, 5.0].map(t => win(t, 1.1, 1.4, 3.6)), paint: [[8.2, 9.9]], col: PAINT}, end)],
    [[c, d], F(tail, 12.7, only([0.95], 1.0, [0, 1]), {paint: [[0.05, 1.85]], col: PAINT, windows: [win(0.95, 1.1, 0.9, 3.0)]}, end)],
    [[d, m], N(tail.map((s, i) => i ? s : {...s, sill: 5.2}), 12.7, [0.8, 2.7, 4.4], sold('R', PAINT), {...BARE, k: ochre, heads: ['arch', 'white'], roof: HOIST, dormers: [0.8], more: cornice(12.7, 0.5), foot: 4.5})],
    ...row(m, [19.34, 5.03], [
    [6.17, N(tail, 12.6, [1.4, 3.1, 4.9], sold('L', PAINT), {k: ochre, heads: ['arch', 'flat'], bal: [0, 1], roof: tall(2.6, 1.7), more: all(cornice(12.6, 0.5), awnings([3.8], 3.6, 4.05, 'gold', 0.3, 0.9)), foot: 4.2})],
    [5.65, N(tail, 12.6, [0.8, 2.6, 4.4], up(0, [1.8, 3.9]), {k: R, heads: FLAT, bay: [0], bw: 1.8, bal: [1], wide: 1.4, roof: spire(1.15, 3.6, [0.3, 1.9], 'greyBrick'), dormers: [0.6], more: cornice(12.6, 0.9)})],
    [5.93, arcs('R')], [5.85, arcs('L')],
    [6.33, () => F(fl([[6.6, 9.0], [10.1, 12.2]]), 14.0, [{t: 1.5, w: 1.1}, {t: 4.6, w: 2.4}], {doors: doors(0.75, 2, DARK, 0.72), windows: [win(4.0, 1.1, 2.6, 5.2), win(5.25, 1.1, 2.6, 5.2)]}, {k: BLACK, band: true, heads: WHITE, gutter: 'coping', foot: 5.8, doorTop: 4.4, up: 1.4, oriels: [white(4.55, 2.9, [0, 1])], more: all(basement([4.0, 5.25], 1.0, 0.35, 1.3), cornice(14.0, 0.5)), r: [[tall(1.7, 1.1), 1.5], [top([[1.35, 0.1], [1.3, 1.6], [0.95, 2.0], [0.9, 3.2], [0.5, 4.2], [0.05, 4.7]], [0.4, 2.0], {round: true, coping: TRIM, hoist: false}), 4.55]]})],
    [7.0, bellied(curls(2.9, 4.8), [1.2, 3.3, 5.4])], [7.2, bellied(top([[3.0, 0.2], [2.9, 1.0], [2.3, 1.7], [1.3, 2.2], [1.1, 3.4], [0.85, 3.7], [0.8, 4.8], [0.3, 5.0], [0.05, 5.0]], [0.2, 1.5], {coping: TRIM, hoist: false}), [1.2, 3.35, 5.4])],
    [7.2, low([1.3, 3.3, 5.6])], [7.4, low([1.0, 3.2, 5.5])],
  ])], 1.7)));
  cornerBody(b, [y, c, d, m], 4, tiled(12.7, 1.7), ochre); footing(b, [y, c, d, m], 4);
};
export const WILLEMSPARK_EVEN: Record<string, Build> = {
  'wpw-12-28': wpw12, 'wpw-30-44': wpw30, 'wpw-46-58': wpw46, 'wpw-60-74': wpw60, 'wpw-78-80': wpw78, 'wpw-82-96': wpw82, 'wpw-98-114': wpw98, 'wpw-116-130': wpw116, 'wpw-132-148': wpw132, 'wpw-150-158': wpw150, 'wpw-160-168': wpw160,
  'wpw-170-184': wpw170, 'wpw-186-200': wpw186, 'wpw-202-220': wpw202,
};
