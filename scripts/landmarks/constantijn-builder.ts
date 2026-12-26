/**
 * The Eerste Constantijn Huygensstraat between the Overtoom side and the Vondelpark side: the brick shop houses of 1895 to 1911 and the lower
 * town houses of 1869 to 1878. Every front is one line: its storeys, its windows, its gable and its ground storey.
 * Sizes were read off rectified panoramas of 2018-12 to 2025 (Gemeente Amsterdam, CC BY 4.0).
 */
import type {P2} from './hand-block-kit';
import {BRICK, doors, GREY, PAINT, shop, STONE, TRIM, win, WOOD, type Bay} from './amsterdam-1910-row';
import {all, cornice, quoins, whiteBalcony, type Line, type Piece} from './amsterdam-1870-row';
import {awnings, cornerBody} from './amsterdam-1930-row';
import {flatDormer} from './clercq-even-builder';
import {hoist} from './overtoom-200-builder';
import {bell, box, chalet, lid, none, point, steps} from './java-builder';

import {rows, B, BARE, BLACK, type Build, CREAM, F, type O, R, REDS, S, WB, WR, arch, b3, blind, block, fl, flat, founded, hm, low, old, only, plaster, same, sh, stones, tall, tiled, top, twins, white} from './amsterdam-1890-row';

const run = rows('Eerste Constantijn Huygensstraat');

/* ---- the even side, from the Vondelpark side back to the Overtoom ---- */
const S68 = fl([[4.6, 6.9], [8.4, 10.8]]), C68 = fl([[6.2, 8.2], [9.3, 11.2]]), S72 = fl([[5.1, 7.2], [8.3, 10.4]]), S76 = fl([[6.4, 8.6], [9.7, 11.9]]), S80 = fl([[3.5, 5.3], [6.4, 8.1], [9.2, 11.0]], 0.3);
const con68: Build = (_w, _d, b) => {
  const a: P2 = [22.42, 21.66], c: P2 = [24.45, 26.35], d: P2 = [23.65, 28.2], z: P2 = [12.2, 32.7], x: P2 = [9.13, -10.27], y: P2 = [7.6, -10.8], s: P2 = [-3.3, -5.75], e80 = 12.2, e68 = 13.2;
  const tower = (t: number): O => ({r: [[tall(2.6, 1.4), t]], oriels: [white(t, 3.0, [0], 0.45)]}), late = {k: B, band: true as const};
  run(b, [
    [[z, d], F(S80, e80, [...b3([0.8, 2.3, 3.8, 6.1], 0.95, 9)], hm([[0.25, 1]], [2.3, 3.8, 6.1], {w: 1.1, y: [0.6, 2.4]}), {...BARE, band: true, foot: 2.9, r: [[tall(2.3), 6.1]], more: blind([8.4, 10.5], S80.slice(1), 1.0)})],
    [[d, c], F(S80, e80, [{t: 1.0, w: 0.75}], {foot: 2.9, paint: [[0.05, 1.95]], col: PAINT, doors: doors(0.5, 1, 'dark', 0.95)}, {...BARE, k: WB, foot: 2.9})],
    [[c, a], W => F(S80, e80, b3([0.9, 2.65, 4.3], 0.95, 9), sh(W, 'N'), {...BARE, band: true, foot: 3.25, r: [[tall(2.5), 1.75]]})],
    [[a, [20.2, 16.25]], W => F(S76, 12.9, b3([0.85, 2.9, 4.95], 0.95), {...sh(W, 'B'), windows: [win(1.5, 1.5, 3.9, 5.2), win(3.0, 1.2, 3.9, 5.2), win(4.4, 1.3, 3.9, 5.2)]}, {band: true, heads: ['round', 'arch', 'arch', 'arch'], r: [[top([[1.35, 0.2], [1.35, 1.9], [0.95, 2.1], [0.9, 2.8], [0.05, 3.7]], [0.4, 2.1]), 2.9]], up: 1.8})],
    [[[20.2, 16.25], [17.97, 10.99]], W => F(S76, 12.9, b3([0.75, 2.4, 4.6], 1.0, 2), {...sh(W, 'B', PAINT, WOOD), windows: [win(1.2, 1.4, 3.9, 5.2), win(2.9, 1.5, 3.9, 5.2), win(4.6, 1.3, 3.9, 5.2)]}, {band: true, r: [[tall(2.4), 3.4]], up: 1.8})],
    [[[17.97, 10.99], [15.7, 5.5]], W => F(S72, 11.2, b3([1.2, 3.0, 4.75]), sh(W, 'R', STONE, WOOD), {k: B, r: [[lid(2.9, 1.2), 3.0]], up: 2.4})],
    [[[15.7, 5.5], [13.4, 0.0]], W => F(S72, 11.2, b3([1.2, 3.0, 4.75]), sh(W, 'L', STONE, WOOD), {k: B, r: [[lid(2.9, 1.2), 3.0]], up: 2.4})],
    [[[13.4, 0.0], [11.2, -5.3]], W => F(S68, 11.9, [...b3([1.05, 2.05, 3.05], 0.8, 9), {t: 4.8, w: 0.9}], hm([[4.2, 1]], [1.05, 2.05, 3.05], {w: 0.85, y: [0.6, 3.2]}), {k: B, r: [[tall(2.6, 1.2), 2.05]], band: true, dormers: [4.8]})],
    [[[11.2, -5.3], x], W => F(C68, e68, b3([1.1, 2.9, 3.85, 4.75].slice(0, 4), 0.8, 9), {paint: [], shops: [S(1.9, 5.0, PAINT, 3.3)], doors: doors(0.5, 1, 'dark', 0.95)}, {...BARE, band: true})],
    [[x, y], F(C68, e68, [{t: 0.8, w: 0.9}], {doors: []}, BARE)],
    [[y, s], F(C68, e68, only([6.0, 8.9, 10.8], 0.95, [0, 1]), {shops: [S(1.0, 4.6, PAINT, 3.3)], windows: [win(6.0, 1.0, 1.0, 3.2), win(8.9, 1.0, 1.0, 3.2), win(10.6, 1.0, 1.0, 3.2)]}, {...BARE, band: true, r: [[lid(1.5, 1.1), 6.0], [lid(2.2, 1.3), 10.4]]})],
    // the four houses of the side street
    [[s, [-6.45, -4.2]], F(S68, 11.9, b3([0.75, 1.75, 2.75], 0.8, 9), {paint: [[0.05, 3.4]], col: 'green', shops: [S(0.3, 3.2, 'green')]}, {...late, ...tower(1.75)})],
    [[[-6.45, -4.2], [-8.4, -3.2]], F(S68, 11.9, [{t: 1.1, w: 0.9}], hm([[0.25, 2]], []), {...late, dormers: [1.1]})],
    [[[-8.4, -3.2], [-13.7, -0.7]], F(fl([[4.6, 6.6], [8.0, 10.0]]), 11.6, b3([1.3, 3.2, 4.8], 1.0), hm([[0.9, 1]], [3.0, 4.6]), {k: B, r: [[box(2.7), 3.2]], up: 2.0})],
    [[[-13.7, -0.7], [-19.1, 1.8]], F(fl([[4.6, 6.6], [8.0, 10.0]]), 12.2, b3([1.1, 3.0, 4.8], 1.0), hm([[4.3, 1]], [1.2, 2.9]), {...late, r: [[point(), 3.0]]})],
  ]);
  cornerBody(b, [z, d, c, a], 5, tiled(e80, 1.6), B); cornerBody(b, [[11.2, -5.3], x, y, s], 6, tiled(e68, 1.2), B);
};

const S82 = fl([[5.6, 7.2], [8.4, 10.2], [11.4, 13.4]]), S84 = fl([[5.3, 7.5], [8.4, 10.5], [11.5, 13.5]]), S90 = fl([[5.6, 7.6], [8.6, 10.6], [11.7, 13.5]]);
const con82: Build = (_w, _d, b) => {
  const g: P2 = [3.7, 2.1], c: P2 = [1.75, -2.65], d: P2 = [-0.1, -3.45], z: P2 = [-8.43, -0.11], y: P2 = [20.37, 41.66], x: P2 = [17.95, 35.99], ground = (W: number): Line['g'] => ({paint: [[0.05, W - 0.05]], col: 'dark', shops: [S(0.3, W - 0.3, 'dark', 3.3)]});
  run(b, [
    [[y, x], W => F(S90, 14.8, b3([1.0, 2.7, 4.8], 1.05), {...sh(W, 'R'), }, {k: R, band: true, r: [[bell(2.7), 2.7]]})],
    [[x, [15.57, 30.3]], W => F(S90, 14.6, b3([1.5, 3.4, 5.1], 1.0, 0, 2), sh(W, 'R', 'dark'), {k: R, band: true, oriels: [white(1.5, 1.5, [0, 1])], r: [[top([[1.5, 0.2], [1.45, 1.5], [1.1, 2.1], [0.55, 2.4], [0.05, 2.5]], [0.3, 1.7], {round: true}), 1.5]], dormers: [4.4]})],
    [[[15.57, 30.3], [13.07, 24.26]], W => F(S90, 14.5, b3([1.4, 3.2, 5.0], 1.15), sh(W, 'L', 'dark'), {k: R, band: true, r: [[block(3.2, 1.1), 3.2]]})],
    [[[13.07, 24.26], [10.89, 19.14]], W => F(S90, 14.6, b3([0.95, 2.75, 4.5], 1.05, 1, 2), sh(W, 'N'), {k: R, oriels: [white(2.75, 1.5, [0, 1])], r: [[top([[2.05, 0.3], [2.05, 2.2], [1.05, 2.2], [1.05, 2.75]], [0.2, 1.8], {also: [[-1.5, 0.45], [1.5, 0.45]]}), 2.75]]})],
    [[[10.89, 19.14], [8.6, 13.67]], W => F(S84, 14.4, b3([0.95, 2.85, 4.7], 1.05), sh(W, 'B'), {k: R, r: [[top([[1.9, 0.3], [1.75, 1.0], [1.15, 1.35], [1.1, 2.5]], [0.2, 1.9]), 2.85]]})],
    [[[8.6, 13.67], [6.25, 7.99]], W => F(S84, 14.2, b3([1.1, 3.1, 5.2], 1.0, 1, 2), sh(W, 'L', 'dark'), {k: R, oriels: [white(3.1, 1.5, [0, 1])], r: [[top([[1.9, 0.3], [1.75, 1.0], [1.1, 1.3], [1.1, 2.2]], [0.3, 1.8], {w: 0.6, also: [[-0.75, 0.35], [0.75, 0.35]]}), 3.1]]})],
    [[g, c], W => F(S82, 14.6, b3([0.9, 2.6, 4.25], 0.95, 9), ground(W), {...BARE, k: R, band: true, heads: same('lintel'), foot: 4.8, r: [[box(2.3, 0.95), 2.6]]})],
    [[c, d], W => F(S82, 14.6, [{t: W / 2, w: 0.95}], ground(W), {...BARE, k: WR, heads: same('lintel'), foot: 4.8})],
    [[d, z], W => F(S82, 14.6, b3([4.75, 6.3, 7.85], 1.0, 9), ground(W), {...BARE, k: R, heads: ['lintel', 'lintel', 'round', 'arch'], foot: 4.8, r: [[tall(2.6, 1.1), 6.3]], more: stones([[1.9, 5.7, 1.1, 1.2], [1.9, 6.9, 0.7, 0.8], [1.4, 8.7, 0.55, 0.55], [2.4, 8.7, 0.55, 0.55], [1.9, 11.7, 0.6, 0.6]])})],
  ]);
  cornerBody(b, [g, c, d, z], 5, tiled(14.6, 1.0), R);
};

const con108: Build = (_w, _d, b) => {
  run(b, founded([
    [[[11.74, 18.71], [9.35, 12.78]], low([1.0, 2.7, 4.6], 1, 4.6, 9.8)], [[[14.36, 25.22], [11.74, 18.71]], low([1.0, 2.9, 4.8, 6.2], 1, 1.0, 9.8)],
    [[[17.0, 31.78], [14.36, 25.22]], () => F(fl([[6.5, 8.6], [9.7, 11.6]], 0.3), 12.6, b3([1.4, 3.6, 5.7], 1.2), {paint: [], shops: [S(0.4, 4.7, 'green', 2.6)], windows: [win(1.4, 1.2, 3.5, 5.0), win(3.6, 1.2, 3.5, 5.0)], doors: doors(5.2, 1, WOOD, 1.1)}, {doorTop: 4.6, gutter: 'coping', r: [[top([[3.3, 0.1], [2.55, 2.7]], [0.3, 2.0], {w: 1.7, n: 2}), 3.55]]})],
    [[[19.43, 37.82], [17.0, 31.78]], low([1.0, 2.75, 4.7], 1, 4.7, 9.8)], [[[21.9, 43.95], [19.43, 37.82]], low([1.4, 3.2, 5.1], 1, 1.4, 9.8, 'red')],
    [[[25.93, 53.47], [21.9, 43.95]], W => F(fl([[3.6, 5.6], [6.9, 9.0], [10.0, 11.8]]), 13.1, b3([1.1, 4.4, 7.5], 1.2, 1, 1), {doors: [...doors(3.9, 1, 'dark', 1.0), ...doors(7.0, 1, 'dark', 1.0)], windows: [win(0.8, 0.8, 0.8, 2.1), win(1.8, 0.8, 0.8, 2.1)]}, {foot: 2.9, gutter: 'coping', more: all(cornice(13.1, 0.5), p => p.slab([[W / 2 - 2.6, 13.1], [W / 2 + 2.6, 13.1], [W / 2, 14.6]], -0.1, 0.3, TRIM)), up: 1.0})],
  ]));
};

/* ---- the odd side ---- */
const S1 = fl([[4.1, 6.2], [7.3, 9.4], [10.5, 12.6]], 0.35), S3 = fl([[4.5, 6.5], [7.7, 9.7], [10.8, 12.8]]), S9 = fl([[4.9, 6.9], [8.0, 9.9], [11.0, 12.9]]);
const con1: Build = (_w, _d, b) => {
  const s: P2 = [0.0, -7.1], c: P2 = [-4.7, -4.9], d: P2 = [-5.26, -3.38], e: P2 = [-1.31, 6.27];
  run(b, [
    [[s, c], F(S1, 13.4, b3([1.3, 3.6], 1.05, 9), hm([], [1.4, 3.4]), {...BARE, band: true})],
    [[c, d], F(S1, 13.4, [{t: 0.8, w: 0.7}], {doors: doors(0.42, 1, 'dark', 0.78)}, {...BARE, k: B, foot: 3.3, heads: same('flat'), more: plaster(0.04, 1.58, 3.4, 13.0, S1, [[0.8, 0.8]])})],
    [[d, e], F(S1, 13.4, [{t: 4.4, w: 1.05}, {t: 8.7, w: 1.05}, ...only([6.55], 1.05, [])], {paint: [[0.1, 3.1]], col: PAINT, shops: [S(0.3, 2.95, PAINT, 2.9)], windows: [win(4.5, 1.1, 0.9, 2.8), win(6.0, 1.1, 0.9, 2.8), win(7.4, 1.1, 0.9, 2.8)], doors: doors(8.4, 1, 'dark', 1.0)}, {...BARE, band: true, oriels: [white(6.55, 3.2, [0, 1, 2], 0.75)], r: [[block(2.8, 1.15), 6.55]], up: 1.8, more: stones([[1.0, 10.4, 0.7, 1.2], [1.8, 10.4, 0.7, 1.2], [1.6, 7.9, 1.3, 0.4], [1.6, 4.9, 0.6, 1.3]])})],
  ]);
  cornerBody(b, [s, c, d, e], 5, tiled(13.4, 1.8), B);
};
const con3: Build = (_w, _d, b) => {
  const e: P2 = [-1.31, 6.27], v: P2 = [38.4, 24.8], z: P2 = [33.4, 13.8];
  const porch = (t: number, W: number): Line['g'] => ({doors: doors(t - 0.5, 1, 'dark', 1.0), windows: [0.95, 2.8, 4.6].filter(x => x < W && Math.abs(x - t) > 0.9).map(x => win(x, 1.1, 1.0, 3.0))});
  run(b, [
    [[e, [1.21, 12.37]], W => F(S3, 13.6, b3([1.15, 2.9, 4.8], 1.1), porch(1.05, W), {band: true, r: [[twins(3.1, 1.75), 2.9]]})],
    [[[1.21, 12.37], [3.15, 17.07]], W => F(S3, 13.6, b3([0.8, 2.55, 4.3], 0.95, 9), {paint: [[0.05, W - 0.05]], col: GREY, windows: [win(2.0, 2.9, 0.8, 2.9)], doors: doors(W - 1.25, 1, PAINT, 0.9)}, {band: true, heads: ['arch', 'arch', 'round', 'arch'], oriels: [white(2.55, 1.5, [0, 1, 2], 0.6)], r: [[bell(2.6), 2.55]]})],
    [[[3.15, 17.07], [4.2, 19.55]], F(S9, 14.2, [{t: 1.75, w: 1.0}], {doors: doors(1.3, 1, 'dark', 0.95)}, {band: true, deep: 1.2})],
    [[[4.2, 19.55], [13.4, 21.95]], F(S9, 14.2, b3([1.9, 4.65, 7.3], 1.1), {paint: [[0.6, 8.0]], col: PAINT, shops: [S(1.0, 7.8, PAINT)], doors: doors(8.3, 1, 'dark', 0.9)}, {band: true, r: [[tall(2.3, 1.3), 4.65]], deep: 5, dormers: [1.7, 7.6], more: awnings([5.4], 4.6, 2.65, 'ochre', 0.6, 0.9)})],
    [[[13.4, 21.95], [18.92, 23.42]], W => F(S9, 14.0, b3([0.95, 2.8, 4.65], 1.1, 1, 2), porch(4.6, W), {band: true, heads: ['arch', 'arch', 'round', 'arch'], oriels: [white(2.8, 2.2, [1])], r: [[block(3.0, 1.7), 2.8]]})],
    [[[18.92, 23.42], [24.46, 24.84]], W => F(S9, 14.0, b3([0.95, 2.8, 4.65], 1.1, 1, 2), porch(0.95, W), {band: true, heads: ['arch', 'arch', 'round', 'arch'], oriels: [white(2.8, 2.2, [1])], r: [[block(3.2, 1.7), 2.8]]})],
    [[[24.46, 24.84], [33.2, 26.98]], W => F(S9, 14.5, [...b3([1.7, 4.3, 6.8], 1.0), {t: 8.4, w: 0.9}], {paint: [[0.05, 7.8]], col: 'red', windows: [win(0.8, 0.9, 1.0, 2.7), win(4.7, 2.3, 1.0, 2.7)], doors: [...doors(1.9, 1, 'dark', 0.9), ...doors(6.4, 1, 'dark', 0.9), ...doors(W - 0.95, 1, 'dark', 0.8)]}, {k: B, r: [[tall(2.4, 1.4), 4.3]], band: true, deep: 3.5})],
    [[[33.2, 26.98], v], W => F(S9, 14.2, b3([1.0, 2.8, 4.6], 1.0), porch(1.0, W), {...BARE, band: true, r: [[point(), 2.8]]})],
    [[v, z], F(S9, 14.2, [...b3([1.0, 2.6, 4.2], 1.0), {t: 9.6, w: 2.4}], {paint: [[0.6, 6.0], [6.4, 12.0]], col: PAINT, shops: [S(0.8, 5.8, PAINT)], doors: doors(7.4, 1, 'dark', 1.1), windows: [win(10.0, 1.6, 0.9, 2.9)]}, {...BARE, band: true, r: [[lid(), 9.6]]})],
  ]);
  cornerBody(b, [[33.2, 26.98], v, z], 6, tiled(14.2, 1.3), B);
};
const S15 = fl([[4.8, 6.8], [8.2, 10.2]]), S17 = fl([[5.4, 7.8], [9.3, 11.2]]), S21 = fl([[5.2, 7.1], [8.4, 10.1]]), S25 = fl([[7.2, 9.3], [10.2, 12.3]]);
const con15: Build = (_w, _d, b) => {
  const s: P2 = [5.7, 7.2], c: P2 = [-1.42, -8.44], d: P2 = [-2.93, -7.72], e: P2 = [-7.17, 0.8], rail = (t: number): Piece => whiteBalcony(t, 1.7, 8.9);
  const S29 = fl([[6.4, 8.4], [9.5, 11.6]]), h: P2 = [-8.76, 44.01], i: P2 = [-7.39, 44.47], j: P2 = [1.05, 40.52];
  const oriel = (m: number, ts: number[], g: Line['g']) => F(S17, 12.4, b3(ts, 1.1, ts.indexOf(m), 1, 0.1), g, {oriels: [white(m, 2.0, [0])], more: rail(m), r: [[lid(2.4, 1.8), m]], up: 1.6});
  run(b, [
    [[s, c], F(S15, 12.0, [{t: 2.6, w: 3.4}, {t: 10.2, w: 2.0}, ...only([13.6], 1.1, [1], {door: 1, wide: 1.6}), {t: 15.9, w: 1.0}], {paint: [[7.4, 17.1]], col: PAINT, windows: [win(2.6, 3.2, 1.0, 2.9), win(10.0, 2.0, 1.0, 2.9), win(13.3, 1.4, 1.0, 2.9), win(15.6, 1.2, 1.0, 2.9)]}, {...BARE, k: B, oriels: [white(13.6, 2.8, [0])], r: [[lid(), 10.2]]})],
    [[c, d], F(S15, 12.0, [{t: 0.84, w: 0.95}], {doors: doors(0.35, 1, 'red', 0.95)}, {...BARE, k: B})],
    [[d, e], F(S15, 12.0, [{t: 2.4, w: 1.05, floors: [0]}, {t: 2.4, w: 1.05, door: 1, wide: 1.8, floors: [1]}, {t: 4.4, w: 1.05, door: 0, wide: 1.8, floors: [0]}, {t: 4.4, w: 1.05, floors: [1]}, {t: 7.0, w: 1.05, door: 0, wide: 1.8, floors: [0]}, {t: 7.0, w: 1.05, floors: [1]}, {t: 8.55, w: 1.0, floors: [0]}, {t: 8.4, w: 1.0, floors: [1]}], {paint: [], shops: [S(0.9, 8.1, PAINT)], doors: doors(8.45, 1, 'red', 0.85)}, {...BARE, k: B, r: [[lid(2.0, 1.5), 3.4], [lid(2.0, 1.5), 7.6]], more: awnings([4.6], 7.0, 2.75, 'red', 0.5, 0.8)})],
    [[e, [-9.84, 6.17]], oriel(3.1, [1.15, 3.1, 4.95], hm([[0.35, 2]], [3.0, 4.9], {y: [1.6, 3.5], w: 1.2, leaf: 'red'}))],
    [[[-9.84, 6.17], [-12.5, 11.57]], oriel(3.7, [0.7, 2.0, 3.7, 5.3], {paint: [[1.5, 4.6]], col: STONE, doors: doors(4.9, 1, 'dark', 0.85), windows: [win(0.75, 0.95, 1.2, 3.0), win(3.1, 2.4, 0.7, 3.0)]})],
    [[[-12.5, 11.57], [-17.64, 22.07]], F(S21, 11.4, [{t: 1.1, w: 1.0}, {t: 3.3, w: 1.1}, {t: 5.2, w: 1.0, door: 0, wide: 2.0}, {t: 8.0, w: 1.1}, {t: 9.75, w: 1.0, door: 0, wide: 2.0}, {t: 11.0, w: 0.8}], {foot: 4.3, paint: [[1.7, 11.6]], col: PAINT, shops: [S(5.2, 8.2, PAINT, 2.7), S(8.5, 11.3, PAINT, 2.7)], doors: [...doors(0.4, 1, WOOD, 0.95), ...doors(2.2, 1, 'dark', 0.9)]}, {k: B, r: [[lid(2.3, 1.2), 4.0], [lid(2.3, 1.2), 9.7]], up: 2.0, deep: 3.5})],
    [[[-17.2, 23.36], [-14.93, 29.01]], W => F(S15, 11.6, b3([1.2, 3.05, 4.9], 1.1, 1, 1), {paint: [[0.05, W - 0.05]], col: 'dark', doors: doors(0.4, 2, 'dark', 0.8), windows: [win(3.15, 1.3, 0.7, 2.9), win(4.75, 1.3, 0.7, 2.9)]}, {k: BLACK, oriels: [white(3.05, 1.7, [0])], r: [[top([[2.6, 0.15], [0.95, 2.95], [0.75, 2.95], [0.7, 3.4], [0.05, 3.4]], [0.3, 1.9], {w: 0.8, round: true, at: -0.5, also: [[0.5, 0.8]], hoist: false}), 3.05]], up: 1.6})],
    [[[-14.93, 29.01], [-10.54, 39.68]], F(S25, 13.4, [{t: 1.1, w: 1.0}, {t: 2.7, w: 1.0, door: 0, wide: 1.9}, {t: 4.3, w: 1.0}, {t: 6.7, w: 1.0, door: 0, wide: 1.4}, {t: 8.4, w: 1.0, door: 0, wide: 1.4}, {t: 10.1, w: 1.0}], {paint: [[0.05, 11.45]], col: PAINT, shops: [S(1.25, 3.95, PAINT), S(7.3, 10.0, PAINT)], windows: [win(2.6, 2.3, 3.9, 5.3), win(8.6, 2.3, 3.9, 5.3), win(5.6, 1.0, 3.9, 5.3)], doors: [0.25, 4.2, 6.2, 10.4].flatMap(t => doors(t, 1, PAINT, 0.85))}, {k: R, band: true, r: [[tall(2.9, 1.2), 2.7], [box(2.8, 1.2), 7.55]], up: 1.9, dormers: [9.6]})],
    [[[-10.54, 39.68], [-8.76, 44.01]], W => F(fl([[6.7, 8.7], [9.8, 11.8]]), 13.0, b3([1.25, 3.3], 1.15, 9), sh(W, 'N', 'dark'), {...BARE, k: B, band: true, r: [[tall(2.6, 1.1), 1.7]], up: 1.8, gutter: 'coping', more: cornice(13.0, 0.8)})],
    [[h, i], W => F(S29, 13.0, [{t: W / 2, w: 0.85}], {paint: [[0.05, W - 0.05]], col: 'dark', doors: doors(W / 2 - 0.45, 1, 'dark', 0.9)}, {...BARE, k: WB, foot: 5.9, gutter: 'coping', more: cornice(13.0, 0.8)})],
    [[i, j], F(S29, 13.0, b3([4.25, 6.0, 7.95], 1.05, 9), {paint: [[0.05, 3.25]], col: 'dark', shops: [S(0.2, 3.1, 'dark', 2.9)], windows: [win(1.65, 2.3, 3.4, 4.8), ...[4.25, 6.0, 7.95].map(t => win(t, 1.05, 3.3, 5.2)), win(4.3, 1.05, 0.5, 2.3), win(6.0, 1.05, 0.5, 2.3)], doors: doors(7.6, 1, 'dark', 0.85)}, {...BARE, k: B, band: true, foot: 5.9, gutter: 'coping', more: all(cornice(13.0, 0.8), quoins([1.0, 1.9], 6.3, 12.2, TRIM)), r: [[box(1.6, 1.2), 5.8]]})],
  ]);
  cornerBody(b, [s, c, d, e], 5, tiled(12.0, 1.4), B); cornerBody(b, [[-10.54, 39.68], h, i, j], 4.5, tiled(13.0, 1.4), B);
};
const S31 = fl([[5.0, 7.0], [8.3, 10.4]]);
const con31: Build = (_w, _d, b) => {
  const s: P2 = [6.4, -9.6], c: P2 = [-7.24, -3.08], d: P2 = [-7.78, -1.67], e: P2 = [-5.96, 2.95], f: P2 = [4.9, 29.24], g: P2 = [8.53, 37.99], h: P2 = [10.2, 38.7], z: P2 = [22.9, 32.6];
  run(b, [
    [[s, c], F(S31, 11.5, [...b3([1.6, 4.6], 0.95, 0, 0), ...b3([7.0, 8.85, 10.6], 1.05, 9)], {paint: [[0.3, 4.9], [5.6, 15.0]], col: PAINT, doors: [...doors(0.7, 1, 'green', 0.95), ...doors(5.1, 1, 'dark', 0.4 + 0.45)], windows: [win(3.4, 1.5, 0.9, 2.9)], shops: [S(6.2, 11.2, PAINT), S(11.5, 14.8, PAINT)]}, {...BARE, k: R, band: true, r: [[lid(2.6, 1.6), 8.85]], up: 2.5})],
    [[c, d], F(S31, 11.5, [{t: 0.75, w: 0.8}], {paint: [[0.05, 1.45]], col: PAINT, doors: doors(0.3, 1, 'dark', 0.9)}, {...BARE, k: R})],
    [[d, e], F(S31, 11.5, b3([1.2, 2.5, 3.8], 1.0, 9), {paint: [[0.05, 4.9]], col: PAINT, shops: [S(0.3, 3.7, PAINT)], doors: doors(3.95, 1, 'green', 0.85)}, {...BARE, k: R, band: true, r: [[lid(2.7, 1.7), 2.5]], up: 2.5})],
    [[e, [-3.99, 7.72]], W => F(S31, 11.5, b3([0.95, 2.75, 4.4], 1.05), sh(W, 'R', PAINT), {k: R, band: true, r: [[top([[2.45, 0.3], [1.7, 2.9], [1.6, 3.6], [0.05, 3.6]], [0.5, 2.3], {w: 1.7, n: 2, hoist: false}), 2.7]]})],
    [[[-3.99, 7.72], [-1.65, 13.4]], W => F(S31, 11.4, b3([1.3, 3.2, 5.0], 1.1, 1, 1), sh(W, 'N', 'dark'), {k: R, band: true, heads: ['arch', 'round', 'arch', 'arch'], oriels: [white(3.2, 2.0, [0])], r: [[twins(3.6, 1.5), 3.2]]})],
    [[[-1.65, 13.4], [0.7, 19.08]], W => F(S31, 11.4, b3([0.95, 2.95, 4.95], 1.1), sh(W, 'N', 'dark'), {k: R, band: true, r: [[top([[2.6, 0.2], [1.75, 2.8], [1.65, 3.6], [0.05, 3.6]], [0.5, 2.1], {w: 1.7, n: 2, hoist: false}), 2.95]]})],
    [[[0.7, 19.08], [2.66, 23.82]], F(S31, 11.6, b3([0.85, 2.6, 4.35], 1.05), hm([[0.35, 1]], [2.55, 4.2], {w: 1.15}), {k: R, band: true, r: [[twins(3.4, 1.5), 2.6]], more: p => p.box(0.2, 1.7, 3.5, 4.0, 0, 0.1, TRIM)})],
    [[[2.66, 23.82], f], W => F(S31, 11.6, b3([0.9, 2.6, 4.5], 1.1), sh(W, 'R', 'dark'), {k: R, band: true, heads: ['arch', 'round', 'arch', 'arch'], r: [[steps(3.3, 0.35), 2.6]]})],
    [[f, g], F(S31, 11.8, [...b3([1.65, 3.4, 5.2], 1.05, 1, 1), {t: 7.9, w: 1.75}], {paint: [[2.6, 9.4]], col: PAINT, shops: [S(2.8, 5.7, PAINT), S(6.0, 9.1, PAINT)], doors: doors(1.4, 1, 'dark', 1.0)}, {...BARE, k: R, band: true, r: [[twins(3.2, 1.5), 3.4]], dormers: [7.9]})],
    [[g, h], F(S31, 11.8, [{t: 0.9, w: 0.7}], {doors: doors(0.45, 1, 'dark', 0.95)}, {...BARE, k: WR, heads: same('lintel')})],
    [[h, z], F(S31, 11.8, [{t: 5.0, w: 1.0}, {t: 7.7, w: 1.05}, {t: 10.4, w: 1.1, door: 1, wide: 1.8, floors: [1]}, {t: 12.5, w: 1.0}], {paint: [[0.4, 6.0], [6.4, 13.8]], col: PAINT, shops: [S(0.7, 3.8, PAINT), S(10.2, 13.5, PAINT)], doors: doors(6.6, 1, 'dark', 0.95)}, {...BARE, k: R, band: true, oriels: [white(10.4, 2.3, [0])], r: [[top([[2.1, 0.2], [2.0, 1.4], [1.3, 1.8], [1.25, 3.2]], [0.4, 2.0], {round: true}), 10.2]]})],
  ]);
  cornerBody(b, [s, c, d, e], 5, tiled(11.5, 2.5), R); cornerBody(b, [f, g, h, z], 5.5, tiled(11.8, 1.6), R);
};
const S45 = fl([[5.1, 7.0], [7.9, 9.9], [10.9, 12.8]]);
const con45: Build = (_w, _d, b) => {
  const s: P2 = [4.1, -8.5], c: P2 = [-9.7, -2.1], d: P2 = [-10.38, -0.28], e: P2 = [-8.4, 4.46], f: P2 = [3.3, 32.4], g: P2 = [5.24, 37.1], h: P2 = [7.2, 37.85], z: P2 = [16.2, 34.0], roast = (ts: number[]): Piece => awnings(ts, 4.4, 2.75, 'gold', 0.5, 0.8);
  run(b, [
    [[s, c], F(S45, 13.4, [{t: 1.6, w: 1.0}, {t: 3.1, w: 1.0, door: 0, wide: 1.8}, {t: 4.6, w: 1.0}, {t: 6.95, w: 1.15}, {t: 8.6, w: 1.15}, {t: 10.25, w: 1.15}], {paint: [[0.3, 14.9]], col: GREY, shops: [S(5.6, 14.6, GREY)], windows: [win(3.8, 1.6, 1.0, 2.8)], doors: [...doors(0.8, 1, 'dark', 0.95), ...doors(2.0, 1, 'dark', 0.85)]}, {...BARE, k: BLACK, band: true, r: [[lid(2.3, 1.6), 3.1], [steps(3.1, 0.42), 8.6]], more: all(blind([12.6, 14.2], S45), awnings([10.1], 8.8, 2.35, 'red', 0.9, 1.0))})],
    [[c, d], F(S45, 13.4, [{t: 0.95, w: 1.0}], {paint: [[0.05, 1.85]], col: GREY, doors: doors(0.5, 1, 'dark', 0.95)}, {...BARE, k: BLACK, band: true})],
    [[d, e], W => F(S45, 13.4, b3([0.95, 2.55, 4.15], 1.2, 9), sh(W, 'N'), {...BARE, k: BLACK, band: true, r: [[tall(2.9, 1.3), 2.55]], more: roast([2.55])})],
    [[e, [-6.12, 9.81]], W => F(S45, 13.5, b3([1.15, 2.95, 4.75], 1.1), sh(W, 'R'), {k: R, band: true, r: [[top([[2.6, 0.2], [1.55, 1.8], [1.3, 3.1], [0.05, 3.3]], [0.3, 2.1], {round: true}), 2.95]], more: roast([2.6])})],
    [[[-6.12, 9.81], [-3.85, 15.13]], W => F(S45, 13.4, b3([1.05, 2.9, 4.7], 1.1), sh(W, 'L'), {k: R, band: true, r: [[steps(3.2, 0.42), 2.9]]})],
    [[[-3.85, 15.13], [-1.1, 21.77]], W => F(S45, 13.4, [{t: 1.2, w: 1.1}, {t: 3.65, w: 1.5, door: 0, wide: 2.8}, {t: 6.1, w: 1.1}], sh(W, 'R'), {k: R, band: true, r: [[top([[1.9, 0.2], [1.85, 1.3], [1.35, 1.6], [1.3, 2.7], [0.7, 2.7], [0.6, 3.1], [0.05, 3.2]], [0.5, 1.9], {w: 1.1}), 3.65]], dormers: [0.8, 6.4]})],
    [[[-1.1, 21.77], [1.08, 27.16]], W => F(S45, 13.4, b3([1.0, 2.9, 4.75], 1.05), sh(W, 'B'), {k: R, band: true, r: [[top([[1.9, 0.3], [1.9, 3.2], [1.5, 3.2], [1.5, 2.8], [0.9, 2.8], [0.9, 3.2]], [0.4, 2.5], {w: 1.0, round: true, also: [[-1.35, 0.6], [1.35, 0.6]]}), 2.9]]})],
    [[[1.08, 27.16], f], W => F(S45, 13.4, b3([1.0, 2.85, 4.65], 1.1), sh(W, 'N'), {k: R, band: true, heads: ['arch', 'arch', 'round', 'arch'], r: [[chalet(3.4), 2.85]]})],
    [[f, g], W => F(fl([[4.9, 6.9], [7.7, 9.7], [10.8, 12.7]]), 13.9, b3([1.05, 2.5, 3.95], 1.05, 9), sh(W, 'N', 'green'), {...BARE, k: R, band: true, r: [[lid(2.1, 1.2), 2.5]], more: awnings([2.5], 4.2, 2.45, 'green', 0.8, 0.9)})],
    [[g, h], F(fl([[4.9, 6.9], [7.7, 9.7], [10.8, 12.7]]), 13.9, [{t: 1.05, w: 0.95}], {paint: [[0.05, 2.0]], col: 'green', doors: doors(0.55, 1, 'dark', 0.95)}, {...BARE, k: WR})],
    [[h, z], F(fl([[4.9, 6.9], [7.7, 9.7], [10.8, 12.7]]), 13.9, b3([4.9, 6.5, 8.1], 1.1, 9), {paint: [[4.2, 9.6]], col: 'dark', shops: [S(4.4, 9.4, 'dark')], windows: [win(2.0, 2.2, 0.9, 2.8)]}, {...BARE, k: R, band: true, more: blind([1.2, 2.9], fl([[7.7, 9.6], [10.8, 12.6]]), 0.8), r: [[top([[2.2, 0.2], [2.2, 2.6], [1.1, 2.6], [1.1, 3.2]], [0.4, 2.1], {w: 1.0, round: true, also: [[-1.6, 0.6], [1.6, 0.6]]}), 6.5]]})],
  ]);
  cornerBody(b, [s, c, d, e], 5, tiled(13.4, 1.6), BLACK); cornerBody(b, [f, g, h, z], 4.5, tiled(13.9, 1.4), R);
};
const S59 = fl([[5.4, 7.6], [8.7, 11.0], [12.1, 14.4]]), S65 = fl([[5.3, 7.3], [8.0, 10.2], [11.4, 13.6], [14.9, 17.0]]), S69 = fl([[6.0, 8.4], [9.6, 11.9], [13.0, 15.3], [16.6, 18.6]]);
const con59: Build = (_w, _d, b) => {
  const s: P2 = [6.6, -5.8], c: P2 = [-5.75, -0.65], d: P2 = [-6.45, 1.05], e: P2 = [-4.65, 5.27], x: P2 = [7.51, 34.59], F4 = same('flat');
  /** The white attic storey with its row of windows. */
  const attic = (t: number, w: number, n: number): Piece => all(p => flatDormer(p, BRICK, t, w, n, 15.55, 17.2), (p, W) => p.box(0, W, 17.45, 17.75, -0.2, 0.75, TRIM));
  const wide = (t: number, rest: number[]): Bay[] => [{t, w: 2.2, door: 0, wide: 1.3}, ...rest.map(r => ({t: r, w: 1.05}))];
  run(b, [
    [[s, c], F(S59, 15.2, [...b3([0.95, 2.65, 4.5], 1.1, 9), {t: 6.9, w: 0.9, door: 0, wide: 1.6}, ...b3([8.2, 11.0, 12.6], 1.05, 9)], {paint: [[9.8, 13.3]], col: 'dark', shops: [S(10.0, 13.1, 'dark')], doors: [...doors(3.4, 1, 'dark', 0.95), ...doors(6.4, 1, 'dark', 0.95)], windows: [win(1.2, 1.3, 1.0, 2.9), win(8.5, 1.3, 1.0, 2.9)]}, {...BARE, heads: F4, k: B, slope: tiled(15.2, 2.6, 0.9), more: all(attic(2.8, 4.6, 4), attic(10.4, 4.6, 4), awnings([11.5], 3.2, 2.65, 'red', 0.6, 0.9))})],
    [[c, d], F(S59, 15.2, [], {paint: [[0.05, 1.75]], col: 'dark', doors: doors(0.4, 1, 'dark', 0.95)}, {...BARE, k: B, slope: tiled(15.2, 2.6, 0.9)})],
    [[d, e], W => F(S59, 15.2, b3([1.2, 3.35], 1.15, 9), sh(W, 'N', 'dark'), {...BARE, heads: F4, k: B, slope: tiled(15.2, 2.6, 0.9), more: all(attic(W / 2, 3.6, 3), awnings([W / 2], 3.6, 2.65, 'red', 0.6, 0.8))})],
    [[e, [-2.29, 10.9]], W => F(S59, 15.2, b3([1.1, 3.1, 4.95], 1.1), sh(W, 'L', GREY), {heads: F4, k: B, slope: tiled(15.2, 2.6, 0.9), more: attic(W / 2, 4.8, 4)})],
    [[[-2.29, 10.9], [-0.14, 16.09]], W => F(S59, 15.2, [...b3([1.0, 2.55], 1.1, 9), {t: 4.4, w: 1.0, door: 2, wide: 1.8, floors: [2]}], sh(W, 'L', PAINT), {heads: F4, k: R, slope: tiled(15.2, 2.6, 0.9), oriels: [white(4.4, 1.9, [0, 1])], more: attic(W / 2, 4.6, 4)})],
    [[[0.42, 17.45], [2.93, 23.53]], W => F(S65, 17.8, wide(2.6, [4.6, 5.8]), sh(W, 'N', 'dark'), {gutter: 'coping', slope: flat(17.8), k: B, heads: ['arch', 'arch', 'arch', 'arch']})],
    [[[2.93, 23.53], [5.08, 28.72]], W => F(S65, 17.8, wide(2.1, [4.5]), sh(W, 'R', STONE), {gutter: 'coping', slope: flat(17.8), k: REDS, r: [[none, 2]]})],
    [[[5.08, 28.72], x], W => F(S69, 19.5, wide(2.4, [5.1]), sh(W, 'L', 'green'), {gutter: 'coping', slope: flat(19.5), k: REDS, heads: F4, foot: 5.2})],
  ]);
  cornerBody(b, [s, c, d, e], 4.5, tiled(15.2, 2.6, 0.9), B);
};
const con103: Build = (_w, _d, b) => run(b, [[[[-10.89, 0.72], [-8.28, 7.21]], F(fl([[4.6, 7.0], [8.0, 10.3], [11.5, 13.7]]), 15.2, b3([1.5, 3.6, 5.6], 1.25, 9), hm([[1.0, 1]], [3.6, 5.6], {w: 1.2, y: [1.2, 3.2]}), {k: BLACK, heads: same('white'), gutter: 'coping', more: cornice(15.2, 1.1), r: [[tall(2.6, 1.3), 3.6]], deep: 13})]]);
const con109: Build = (_w, _d, b) => run(b, founded([
  [[[-8.49, -0.16], [-5.98, 6.08]], old([[6.2, 8.5], [9.8, 11.7]], [1.6, 3.75, 5.85], 1, 5.85, 12.9, [2.7, 4.9], 'dark', {slope: {eaves: 12.9, roof: 15.0, lean: 2.4}, more: cornice(12.9, 0.9), r: [[tall(2.6), 3.75]]})],
  [[[-5.98, 6.08], [-3.52, 12.17]], old([[6.3, 8.6], [9.9, 11.4]], [1.15, 3.3, 5.5], 1, 1.1, 12.1, [2.6, 4.9], 'dark', {k: R, more: all(cornice(12.1, 0.5), blind([1.15, 5.5], fl([[9.9, 11.4]]), 1.15), p => p.slab([[1.7, 12.1], [4.9, 12.1], [3.3, 12.9]], -0.1, 0.3, TRIM)), up: 0.6}, [1])],
  [[[-3.52, 12.17], [-1.4, 17.5]], F(fl([[3.7, 5.9], [7.4, 9.6]]), 10.9, b3([1.1, 2.8, 4.45], 1.1, 9), {paint: [[0.05, 5.5]], col: PAINT, doors: doors(3.5, 1, 'dark', 1.05), windows: [win(0.95, 1.05, 0.9, 2.6), win(2.55, 1.05, 0.9, 2.6)]}, {k: B, gutter: 'coping', slope: {eaves: 10.9, roof: 13.0, lean: 2.4}, more: cornice(10.9, 0.7), r: [[tall(2.4, 1.1), 2.8]]})],
  [[[-1.4, 17.5], [1.92, 25.03]], F(fl([[4.8, 7.3]]), 8.6, [{t: 1.65, w: 1.05}, {t: 3.05, w: 1.05}, {t: 5.45, w: 1.05}, {t: 6.8, w: 1.05}], {paint: [[0.05, 8.1]], col: STONE, shops: [{...S(0.6, 6.2, STONE), /* the shop register has this restaurant next door, at 113 */ tenantPand: '0363100012159808'}], doors: doors(6.7, 1, 'dark', 0.95)}, {k: {...CREAM, wall: 'white', arch: 'white'}, foot: 4.2, heads: same('flat'), gutter: 'coping', more: all(cornice(8.6, 0.6), awnings([3.5], 5.2, 2.05, 'red', 0.5, 0.8)), r: [[tall(2.3, 1.2), 4.2]], dormers: [2.6, 5.8], up: 1.6})],
]));

export const CONSTANTIJN: Record<string, Build> = {'ech-68-80': con68, 'ech-82-96': con82, 'ech-108-118': con108, 'ech-1': con1, 'ech-3-13': con3, 'ech-15-29': con15, 'ech-31-43': con31, 'ech-45-57': con45, 'ech-59-69': con59, 'ech-103': con103, 'ech-109-115': con109};
