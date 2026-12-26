/**
 * The even side of the Ceintuurbaan, from the Boerenwetering to the Amstel side of the Van Woustraat: rows of 1888 to 1900 with three
 * windows a floor, balcony doors in the middle and a hoisting dormer, and the blocks of 1994 to 2002 between them. Every front is one line.
 * Sizes were read off rectified panoramas of 2019 to 2025 (Gemeente Amsterdam, CC BY 4.0).
 */
import type {P2} from './hand-block-kit';
import {doors, GREY, PAINT, TRIM, win, type Bay} from './amsterdam-1910-row';
import {all, basement, cornice, course, whiteBalcony, type Line} from './amsterdam-1870-row';
import {awnings, cornerBody, panel} from './amsterdam-1930-row';
import {crow, notch, none, point, steps, type House} from './java-builder';
import {arch, B, b3, BARE, BLACK, type Build, F, fl, flat, footing, founded, type O, only, R, rows, S, same, tall, tiled, top, white} from './amsterdam-1890-row';
import {canopy, rear} from './baerle-builder';
import {barn, H, HOIST, home, LOW, office, peak, row, sg, turret} from './ceintuur-kit';

const run = rows('Ceintuurbaan');
const FLAT = same('flat'), WHITE = same('white'), DARK = 'dark' as const;
const lidded = (e: number, h = 0.95): O => ({more: cornice(e, h), gutter: 'coping'});
const YELLOW: O = {band: 'sandstone'}, STRIPED: O = {band: true, heads: WHITE};

/* 1897: white fields over the windows, a dark stepped gable. */
const S188 = fl([[4.5, 6.4], [7.6, 9.5], [10.5, 12.5]]), S196 = fl([[4.2, 6.3], [7.2, 9.4], [10.2, 12.4]]), F188: Line['heads'] = ['field', 'field', 'flat'];
const cei186: Build = (_w, _d, b) => {
  const a: P2 = [2.4, -7.4], c: P2 = [-2.09, -6.46], d: P2 = [-3.1, -5.23], z: P2 = [-3.45, 5.9], S186 = fl([[4.7, 6.7], [7.6, 9.7], [10.6, 12.5]]), o: O = {...BARE, ...lidded(14.0), foot: 4.1, up: 1.7};
  run(b, founded([
    [[a, c], F(S186, 14.0, b3([1.45, 3.35], 1.1, 9), {paint: [[0.05, 4.5]], col: PAINT, shops: [S(1.7, 4.2, PAINT)], doors: doors(0.4, 1, DARK, 0.9)}, {...o, r: [[tall(2.3), 2.4]]})],
    [[c, d], F(S186, 14.0, b3([0.8], 1.0, 9), {paint: [[0.05, 1.5]], col: PAINT, doors: doors(0.35, 1, DARK, 0.9)}, o)],
    [[d, z], F(S186, 14.0, b3([4.9, 6.9, 8.6, 10.4], 1.15, 9), {paint: [[0.05, 11.0]], col: GREY, windows: [1.6, 4.3, 7.2, 9.4].map(t => win(t, 1.7, 1.3, 2.9))}, o)],
    ...row([7.8, -8.52], [2.4, -7.41], [[5.52, H(S188, 13.9, sg('R', PAINT), {heads: F188, top: HOIST, up: 1.7})]]),
    ...row([35.31, -14.29], [7.8, -8.52], [
      [5.79, H(S196, 13.9, home('L'), {...YELLOW, top: tall(2.4), dd: true})], [5.65, H(S196, 13.9, sg('N', DARK), {...YELLOW, top: tall(2.4), dd: true})],
      [5.58, H(S196, 13.8, sg('L', GREY), {...YELLOW, top: HOIST, up: 1.6})], [5.58, H(S188, 14.4, sg('R', GREY), {heads: F188, bal: [0, 1, 2], top: tall(2.2), dd: true})],
      [5.5, H(S188, 13.9, sg('L', PAINT), {heads: F188, top: top([[2.65, 0.3], [2.5, 0.9], [1.75, 2.6], [1.5, 2.6], [0.95, 3.95], [0.05, 3.95]], [0.15, 1.8], {w: 1.0, at: -0.62, also: [[0.62, 1.0]], hoist: false})})],
    ]),
    // The narrow front of the same building on the side street.
    [[[-3.33, 15.92], [-3.43, 20.67]], H(fl([[4.0, 6.2], [7.1, 9.3], [10.3, 12.5]]), 14.0, W => ({paint: [[0.05, W - 0.05]], col: GREY, doors: doors(0.4, 1, GREY, 0.9), windows: [win(3.1, 2.3, 0.6, 2.9)]}), {ts: [0.95, 2.4, 3.85], w: 1.0, bal: [], heads: same('arch'), ...lidded(14.0), top: HOIST})],
    rear([8.65, 20.75], [7.75, 16.6], fl([[4.0, 6.2], [7.1, 9.3], [10.3, 12.5]]), 14.0, [1.2, 3.1]),
  ]));
  cornerBody(b, [a, c, d, z], 6, tiled(14.0, 1.7), B); footing(b, [a, c, d, z], 6);
};
/* 1900: pale stone between arched windows, brick dormers under broken wooden edges. */
const S204 = fl([[4.95, 7.0], [8.1, 10.2], [11.3, 13.3]]), S218 = fl([[4.8, 6.8], [7.8, 9.8], [11.0, 13.1]]);
const pale = (g: Parameters<typeof H>[2], up = 3.2, h = 1.2): House => H(S204, 14.9, g, {...YELLOW, foot: 4.4, top: peak(up, h)});
const corniced = (g: Parameters<typeof H>[2], r = HOIST): House => H(S218, 14.9, g, {heads: FLAT, ...lidded(14.9, 0.9), top: r, dd: true, up: 1.7});
const cei200: Build = (_w, _d, b) => run(b, row([29.37, -13.52], [-4.29, -6.4], [
  [5.36, H(S204, 14.9, sg('L', PAINT), {...YELLOW, foot: 4.4, top: barn(2.55)})], [5.79, pale(home('L'))], [5.52, pale(sg('N', PAINT), 3.4, 1.8)], [5.79, pale(home('L'))],
  [6.14, H(S204, 14.8, home('L'), {foot: 4.4, ...lidded(14.8, 0.7), top: tall(2.2), dd: true})], [5.79, H(S196, 13.9, sg('R', DARK), {...YELLOW, top: tall(2.4), dd: true})],
]));
const cei212: Build = (_w, _d, b) => run(b, row([40.02, -15.82], [-4.43, -6.38], [
  [5.36, corniced(sg('L', PAINT), arch(2.6))], [5.88, corniced(sg('B', PAINT), tall(2.9))], [5.72, corniced(sg('B', PAINT), tall(2.3))],
  [5.57, corniced(sg('L', 'red'), tall(2.8))], [5.57, pale(sg('R', 'red'))], [5.72, H(S204, 14.9, sg('L', PAINT), {...YELLOW, foot: 4.4, top: barn(1.9, 3.3)})], [5.65, pale(sg('N', 'red'))],
  [6.01, H(S204, 14.9, sg('R', PAINT), {...YELLOW, foot: 4.4, top: barn(2.6)})],
]));
/* 1894: red-brown brick with white blocks. */
const S228 = fl([[4.5, 6.4], [7.7, 9.6], [10.8, 12.6]]);
const cei228: Build = (_w, _d, b) => {
  const s: P2 = [33.0, -3.1], n: P2 = [30.1, -16.6], c: P2 = [28.5, -17.9], q: P2 = [23.9, -16.94], S238 = fl([[4.9, 6.7], [7.8, 9.6], [10.8, 12.4]]), o: O = {...BARE, k: B, heads: FLAT, ...lidded(13.9, 1.0), up: 1.8};
  run(b, founded([
    [[s, n], F(S238, 13.9, b3([4.5, 6.5, 8.5], 1.2, 9), {paint: [[9.9, 13.75]], col: DARK, shops: [S(10.2, 13.4, DARK)], doors: [...doors(0.7, 1, DARK, 0.95), ...doors(4.0, 1, DARK, 0.95)]}, {...o, r: [[tall(2.0), 4.6], [tall(2.0), 8.6], [tall(2.0), 11.4]]})],
    [[n, c], F(S238, 13.9, b3([1.03], 1.05, 9), {paint: [[0.05, 2.0]], col: DARK, doors: doors(0.5, 1, DARK, 1.0)}, {...o, slope: tiled(13.9, 1.6)})],
    [[c, q], F(S238, 13.9, b3([1.3, 3.3], 1.15, 9), {paint: [[0.05, 4.6]], col: DARK, windows: [win(1.5, 1.8, 0.9, 2.9), win(3.5, 1.4, 0.9, 2.9)]}, o)],
    ...row(q, [-5.41, -10.68], [
      [5.99, H(fl([[4.4, 6.5], [7.6, 9.8]]), 11.0, sg('L', DARK), {heads: FLAT, ...lidded(11.0, 0.8), top: tall(2.1), dd: true, up: 1.6})],
      [5.99, H(S238, 14.0, sg('N', PAINT), {heads: FLAT, ...lidded(14.0, 0.9), bal: [1], top: HOIST, up: 2.0})],
      [5.88, H(S228, 14.0, sg('L', PAINT), {k: R, ...STRIPED, ...lidded(14.0, 0.6), top: tall(2.2), dd: true, up: 1.5})],
      [5.99, H(S228, 13.7, sg('N', DARK), {k: R, ...STRIPED, top: top([[2.75, 0.2], [2.7, 1.2], [2.35, 1.35], [1.35, 1.7], [1.25, 2.5], [0.9, 2.95], [0.05, 2.95]], [0.35, 2.1], {w: 1.05, hoist: false}), up: 1.6})],
      [6.14, H(S228, 14.0, sg('N', 'red'), {k: R, ...STRIPED, ...lidded(14.0, 0.7), bal: [1, 2], top: tall(1.9, 1.5), dd: true, up: 1.7})],
    ]),
  ]));
  cornerBody(b, [s, n, c, q], 6, tiled(13.9, 1.8), B); footing(b, [s, n, c, q], 6);
};
/* 2002: a pale purple block of flats over a hardware shop. */
const S240 = fl([[4.9, 6.7], [7.9, 9.6], [10.7, 12.4], [13.6, 15.2]], 0.02);
/* 1896: arches of red brick with white blocks, turrets and white dormers with a round light. */
const S246 = fl([[5.0, 7.2], [8.4, 10.5], [11.7, 13.9]]), ARCHED: O = {k: R, band: true};
const arched = (g: Parameters<typeof H>[2], q: Parameters<typeof H>[3] = {}): House => H(S246, 15.0, g, {...ARCHED, heads: ['arch', 'arch', 'white'], foot: 4.4, bal: [], ...lidded(15.0, 0.55), top: tall(2.5), up: 2.1, ...q});
const towered = (g: Parameters<typeof H>[2], at: (W: number) => number): House => W => { const l = arched(g, {top: turret(4.0), at: at(W), bal: [1, 2], oriels: [white(W / 2, 1.75, [0])]})(W); return {...l, dormers: [at(W) > W / 2 ? W * 0.17 : W * 0.83]}; };
const cei240: Build = (_w, _d, b) => {
  const a: P2 = [3.93, -15.68], c: P2 = [-13.75, -11.93], m: P2 = [-11.0, 0.95], z: P2 = [-9.5, 7.7], o: O = {...BARE, k: BLACK, heads: FLAT, gutter: 'coping', slope: flat(17.0), foot: 4.4};
  const frames = (ts: number[]): Bay[] => ts.map(t => ({t, w: 1.15}));
  run(b, [
    [[a, c], F(S240, 17.0, frames([1.3, 3.05, 4.8, 7.15, 8.9, 10.65, 13.0, 14.8, 16.6]), {paint: [[0.05, 18.0]], col: GREY, shops: [S(0.7, 5.6, GREY), S(6.6, 11.3, GREY), S(12.4, 17.3, GREY)]}, {...o, more: course([4.15], GREY, 0.25, 0.12)})],
    [[c, m], F(S240, 17.0, frames([1.3, 3.1, 4.9, 6.75, 8.6, 10.4]), {paint: [[0.05, 11.2]], col: GREY, shops: [S(1.5, 5.6, GREY), S(6.3, 10.9, GREY)]}, {...o, more: course([4.15], GREY, 0.25, 0.12)})],
    [[m, z], F(S240.slice(0, 3), 14.0, frames([1.2, 3.0, 4.8, 6.2]), {windows: [win(5.4, 2.0, 1.3, 3.0)], doors: [...doors(0.7, 1, GREY, 1.0), ...doors(2.5, 1, GREY, 1.0)]}, {...o, bare: false, slope: flat(14.0)})],
    ...row([34.52, -22.13], a, [
      [6.28, towered(sg('L', DARK), W => W * 0.64)], [6.24, arched(sg('R', PAINT))], [6.24, arched(sg('L', PAINT))],
      [6.28, arched(sg('R', PAINT), {more: all(cornice(15.0, 0.55), whiteBalcony(3.14, 1.8, 4.6))})], [6.21, towered(sg('L', DARK), W => W * 0.66)],
    ]),
  ]);
  cornerBody(b, [a, c, m], 9, flat(17.0), BLACK);
};
const cei256: Build = (_w, _d, b) => run(b, row([14.44, -21.25], [-10.02, -16.03], [
  [6.28, towered(sg('N', PAINT), W => W * 0.33)], [6.21, arched(sg('L', DARK))], [6.24, arched(office('R', 'red'), {bal: [0]})], [6.24, arched(office('L', 'red'), {bal: [0]})],
]));
const S272 = fl([[5.1, 7.1], [8.3, 10.2], [11.3, 13.2]]), S274 = fl([[4.9, 6.8], [7.9, 9.8], [10.9, 12.7]]);
const cei264: Build = (_w, _d, b) => run(b, founded(row([33.76, -18.0], [-5.37, -9.62], [
  [4.05, H(S274, 14.0, sg('N', PAINT), {ts: [1.35, 2.95], w: 1.0, bal: [], heads: ['white', 'flat', 'flat'], top: tall(2.1), at: 2.2})],
  [4.87, H(S274, 14.0, sg('B', PAINT), {ts: [0.95, 2.45, 3.95], w: 0.92, bal: [], heads: ['white', 'flat', 'flat'], top: tall(2.1)})],
  [6.08, H(S272, 14.6, sg('L', DARK), {...STRIPED, ...lidded(14.6, 0.6), top: tall(2.1), dd: true})], [6.28, towered(sg('R', PAINT), W => W * 0.33)], [6.21, arched(sg('N', DARK))],
  [6.3, arched(sg('R', PAINT), {oriels: [white(3.15, 1.8, [0])]})], [6.28, arched(sg('L', GREY), {more: all(cornice(15.0, 0.55), whiteBalcony(3.14, 1.8, 4.6))})],
])));
const cei280: Build = (_w, _d, b) => run(b, row([0.83, -7.83], [-5.36, -6.7], [[6.25, H(fl([[5.2, 7.3], [8.3, 10.6]]), 12.4, sg('L', DARK), {heads: FLAT, ...lidded(12.4, 0.9), bal: [1], top: tall(2.2), dd: true, up: 1.7, deep: 18.6})]]));
const S292 = fl([[4.9, 7.0], [8.3, 10.3], [11.6, 13.7]]), brown = (g: Parameters<typeof H>[2], q: Parameters<typeof H>[3] = {}): House => H(S292, 15.0, g, {k: {...B, arch: 'sandstone'}, gutter: 'coping', slope: flat(15.0), ...q});
const oriel2 = (g: Parameters<typeof H>[2]): House => W => ({...brown(g, {bal: [2]})(W), oriels: [white(W / 2, 1.9, [0, 1])]});
const cei286: Build = (_w, _d, b) => run(b, founded(row([23.63, -21.59], [-7.22, -15.18], [
  [5.79, oriel2(sg('L', GREY))], [6.21, brown(sg('R', PAINT), {bal: [0, 1]})],
  [11.84, W => F(S292, 15.3, [...only([0.9, 4.2, 6.6, 10.3], 1.2, [0, 1, 2]), {t: 2.45, w: 1.2, floors: [0, 2]}, {t: 2.45, w: 1.2, door: 1, wide: 2.1, floors: [1]}, ...only([8.4], 1.2, [0, 1]), {t: 8.4, w: 1.2, door: 2, wide: 2.1, floors: [2]}],
    {paint: [[0.05, W - 0.05]], col: GREY, shops: [S(1.7, 5.7, GREY), S(6.3, 9.7, GREY)], doors: [...doors(0.5, 1, DARK, 0.95), ...doors(W - 1.45, 1, DARK, 0.95)]}, {k: {...B, arch: 'sandstone'}, ...lidded(15.3, 0.5), slope: flat(15.3)})],
  [7.74, H(S292, 15.2, sg('L', PAINT, PAINT), {ts: [1.65, 4.0, 6.3], w: 1.3, bal: [1], wide: 2.6, ...lidded(15.2, 0.7), up: 2.2, dormers: [1.7, 6.0]})],
])));
const cei296: Build = (_w, _d, b) => run(b, founded(row([30.0, -15.88], [-4.84, -8.56], [
  [5.99, H(S292, 15.2, sg('L', PAINT), {w: 1.2, top: tall(2.4), dd: true, up: 2.2})], [5.94, brown(sg('L', DARK), {bal: [0, 1]})], [5.85, oriel2(sg('R', PAINT))], [5.99, brown(sg('L', PAINT), {bal: [1, 2]})],
  [5.72, H(fl([[4.9, 7.1], [8.1, 10.2], [11.4, 13.5]]), 14.9, sg('L', PAINT, 'bronze'), {heads: same('round'), top: (m, e) => ({top: {m, half: [[m - 0.15, e + 0.15], [0.05, e + 3.5]], w: 1.15, y: [e + 0.15, e + 1.8], round: true, barge: true, hoist: false, coping: TRIM}})})],
  [6.14, brown(sg('L', GREY), {bal: [0, 1, 2]})],
])));
/* 1893: two floors over the shops, white scrolled dormers. */
const low = (g: Parameters<typeof H>[2], q: Parameters<typeof H>[3] = {}): House => H(LOW, 12.0, g, {heads: FLAT, top: tall(2.3), dd: true, up: 1.7, ...q});
const cei308: Build = (_w, _d, b) => run(b, founded(row([36.24, -17.37], [-4.81, -8.72], [
  [6.14, low(home('R', [2.0, 4.2], 'red'), {bal: [0], foot: 4.6, up: 2.3, more: basement([1.1, 2.8], 1.1, 0.4, 1.1)})], [6.01, low(sg('N', DARK), {bal: [], oriels: [white(3.0, 1.9, [0, 1])]})],
  [5.85, low(sg('R', DARK), {bal: [0]})], [6.21, low(sg('L', 'green'), {bal: [0]})], [5.72, low(sg('L', DARK))], [5.99, low(sg('L', 'red', PAINT))], [6.08, low(office('L', PAINT), {bal: [1], ...lidded(12.0, 0.6), up: 2.0})],
])));
const cei324: Build = (_w, _d, b) => run(b, founded(row([14.46, -12.65], [-4.67, -8.58], [
  ...['R', 'L'].map((s): [number, House] => [6.27, H(LOW, 12.3, sg(s as 'L' | 'R', GREY, 'red'), {k: {...B, sash: 'red'}, heads: WHITE, ...lidded(12.3, 1.1), top: tall(2.6), dd: true, up: 1.7})]),
  [6.96, W => ({...H(fl([[4.8, 7.0], [7.9, 10.1], [11.1, 13.1]]), 14.3, home('R', [1.4, 3.6], 'red'), {...STRIPED, ...lidded(14.3, 0.5), ts: [1.6, 3.6, 5.5], bal: [], slope: flat(14.3)})(W), more: all(cornice(14.3, 0.5), whiteBalcony(3.6, 2.0, 4.45), whiteBalcony(3.6, 2.0, 7.7), H(LOW, 14, home('R'), {...STRIPED})(W).more ?? (() => {}))})],
])));
const cei330: Build = (_w, _d, b) => {
  const S330 = fl([[5.7, 7.1], [8.2, 9.8], [10.9, 12.4], [13.7, 15.0]], 0.02);
  run(b, [[[[10.06, -14.17], [-12.53, -9.35]], W => F(S330, 16.0, [...[3.1, 10.1, 19.9].map(t => ({t, w: 2.6})), ...[5.8, 12.9, 16.9].map(t => ({t, w: 1.25}))], {paint: [[0.05, W - 0.05]], col: DARK, shops: [S(1.2, 7.4, DARK), S(8.6, 14.4, DARK), S(15.6, 21.6, DARK)]},
    {k: BLACK, heads: FLAT, gutter: 'coping', slope: flat(16.0), foot: 5.2, more: all(canopy(4.95), course([13.15], TRIM, 0.3, 0.06), p => { for (const t of [0.9, 7.8, 14.9, 22.1]) p.box(t - 0.35, t + 0.35, 5.6, 12.9, 0, 0.06, GREY); })})]]);
};
/* 1891: white voussoirs, two floors under a tall dormer. */
const S342 = fl([[5.1, 7.2], [8.1, 10.2]]), small = (g: Parameters<typeof H>[2], q: Parameters<typeof H>[3] = {}): House => H(S342, 11.4, g, {k: {...B, arch: 'white'}, heads: ['white', 'blocks'], top: tall(2.4), dd: true, up: 1.8, ...q});
const cei342: Build = (_w, _d, b) => {
  const s: P2 = [37.8, 1.5], n: P2 = [30.2, -17.2], c: P2 = [28.7, -17.9], q: P2 = [25.14, -17.05], S354 = fl([[5.1, 7.3], [8.4, 10.6]]), o: O = {...BARE, k: {...B, arch: 'white'}, heads: ['white', 'blocks'], foot: 4.3, up: 1.3};
  run(b, founded([
    [[s, n], F(S354, 12.2, [{t: 1.3, w: 2.0}, ...b3([4.0, 6.7, 9.3, 14.3], 1.1, 9), {t: 12.0, w: 1.1, door: 0, wide: 1.2}], {paint: [[2.6, 20.1]], col: DARK, shops: [S(3.0, 4.9, DARK), S(5.8, 9.0, DARK), S(9.5, 12.6, DARK), S(13.1, 16.2, DARK), S(16.7, 19.7, DARK)], doors: doors(0.6, 1, PAINT, 0.95)},
      {...o, more: panel(0.1, 2.5, 4.4, 12.0, 'white', [[1.3, 2.02]], S354.map((f): [number, number] => [f.sill, f.head]), 0.06), r: [[crow(3.2), 4.0], [tall(2.4), 12.0]]})],
    [[n, c], F(S354, 12.2, [], {paint: [[0.05, 1.6]], col: DARK, doors: doors(0.35, 1, DARK, 0.95)}, o)],
    [[c, q], F(S354, 12.2, b3([0.95, 2.65], 1.05, 9), {paint: [[0.05, 3.6]], col: DARK, shops: [S(0.4, 3.3, DARK)]}, {...o, r: [[steps(3.4, 0.3), 1.85]]})],
    ...row(q, [-5.22, -10.78], [[5.05, small(sg('R', DARK))], [5.05, small(sg('L', PAINT))], [5.16, small(sg('L', PAINT))], [5.3, small(sg('R', DARK))], [5.43, small(sg('N', DARK))], [5.03, small(sg('R', DARK))]]),
  ]));
  cornerBody(b, [s, n, c, q], 5, tiled(12.2, 1.3), B); footing(b, [s, n, c, q], 5);
};
/* 1888: white blocks beside tall windows, homes on the ground floor. */
const S358 = fl([[4.9, 6.8], [7.9, 9.9], [11.0, 13.1]]), blocks = (g: Parameters<typeof H>[2], q: Parameters<typeof H>[3] = {}): House => H(S358, 14.6, g, {k: R, ...STRIPED, ...lidded(14.6, 0.8), top: tall(2.4), up: 1.8, ...q});
const cei356: Build = (_w, _d, b) => {
  const c: P2 = [-3.4, -4.2], q: P2 = [0.4, -5.95], z: P2 = [1.0, 6.6], o: O = {...BARE, k: R, ...STRIPED, ...lidded(14.6, 0.8), up: 1.7};
  run(b, founded([
    [[q, c], F(S358, 14.6, b3([1.0, 3.0], 1.15, 9), {paint: [[0.05, 4.1]], col: PAINT, shops: [S(1.5, 3.9, PAINT)], doors: doors(0.4, 1, DARK, 0.85)}, {...o, r: [[tall(2.3), 2.0]]})],
    [[c, z], F(S358, 14.6, b3([6.0, 8.6, 10.5], 1.15, 9), {paint: [[0.05, 11.6]], col: PAINT, shops: [S(1.9, 5.1, PAINT), S(7.9, 11.1, PAINT)], doors: doors(5.8, 1, PAINT, 0.95)}, {...o, r: [[tall(2.6), 8.7]]})],
    ...row([48.5, -29.9], q, [
      [5.83, H(fl([[5.8, 8.0], [9.0, 11.1]]), 12.7, home('L', [2.4, 4.6], 'bronze'), {k: {...B, wall: 'sandstone'}, ...STRIPED, ...lidded(12.7, 0.8), foot: 5.2, top: tall(2.0), dd: true, more: basement([3.2, 4.8], 1.05, 0.5, 1.3)})],
      [5.78, blocks(home('L', [1.7, 3.8], 'bronze'), {bal: [0], more: all(cornice(14.6, 0.8), basement([3.2, 4.7], 1.05, 0.4, 1.0))})], [5.83, blocks(home('R'))], [5.83, blocks(home('L'))], [5.83, blocks(home('R'), {bal: [0, 1]})], [5.78, blocks(home('L'), {bal: [0, 1]})],
      [5.83, blocks(home('R', [1.8, 3.8]), {bal: [1, 2], more: all(cornice(14.6, 0.8), basement([1.05, 2.6], 1.05, 0.4, 1.0))})], [5.89, blocks(home('L'), {bal: [0, 1]})], [5.2, blocks(office('R', PAINT), {bal: [2], oriels: [white(2.6, 1.6, [0, 1])]})],
    ]),
  ]));
  cornerBody(b, [q, c, z], 5, tiled(14.6, 1.7), R); footing(b, [q, c, z], 5);
};
/* 1994: grey brick with fields of red, and dark glass between them. */
const modern = (S0: Line['S'], e: number, pairs: [number, number, boolean][], g: Line['g'], q: O = {}): Line => F(S0, e, pairs.flatMap(([m, d, glass]): Bay[] => [{t: m - d, w: glass ? 2.2 : 1.7}, {t: m + d, w: glass ? 2.2 : 1.7}]), g, {k: {...BLACK}, heads: FLAT, gutter: 'coping', slope: flat(e), foot: 4.9,
  more: all(...pairs.map(([m, d, glass]) => panel(m - d - (glass ? 1.25 : 1.5), m + d + (glass ? 1.25 : 1.5), 5.1, glass ? S0[3].head + 0.3 : S0[2].head + 0.7, glass ? DARK : 'sandstone', [[m - d, glass ? 2.24 : 1.74], [m + d, glass ? 2.24 : 1.74]], (glass ? S0 : S0.slice(0, 3)).map((f): [number, number] => [f.sill - 0.02, f.head + 0.02]), 0.04))), ...q});
const S376 = fl([[5.7, 7.2], [8.4, 9.9], [11.1, 12.6], [14.0, 15.0]], 0.02), S394 = fl([[5.4, 6.9], [8.0, 9.5], [10.7, 12.2], [13.4, 14.6]], 0.02);
const blocks388 = (g: Parameters<typeof H>[2], q: Parameters<typeof H>[3] = {}): House => H(fl([[4.8, 6.6], [7.7, 9.7], [10.9, 12.8]]), 14.5, g, {k: R, ...STRIPED, ...lidded(14.5, 0.8), bal: [1], top: tall(2.2), dd: true, up: 1.4, ...q});
const cei376: Build = (_w, _d, b) => run(b, row([30.12, -21.26], [-21.91, 5.14], [
  [5.83, blocks388(sg('N', 'red'), {bal: []})], [5.83, blocks388(sg('L', 'red'))], [5.82, blocks388(sg('R', 'red'))], [5.94, blocks388(sg('N', 'red'), {bal: [], top: arch(2.4), more: all(cornice(14.5, 0.8), whiteBalcony(2.97, 1.9, 7.3))})],
  [34.17, () => modern(S376, 16.2, [[2.95, 1.1, false], [8.6, 1.25, true], [13.9, 1.2, false], [19.8, 1.15, false], [25.4, 1.25, true], [30.9, 1.1, false]],
    {paint: [[0.4, 16.7]], col: DARK, shops: [S(0.9, 5.4, DARK), S(6.1, 10.9, DARK), S(11.6, 16.2, DARK)], windows: [18.65, 20.95, 29.8, 32.0].map(t => win(t, 1.7, 2.4, 4.6)), doors: doors(24.3, 2, DARK, 1.1)})],
]));
const cei394: Build = (_w, _d, b) => {
  const s: P2 = [14.8, -0.2], n: P2 = [10.25, -10.0], c: P2 = [8.0, -10.5], q: P2 = [3.44, -8.02], S400 = fl([[4.5, 6.3], [7.6, 9.4], [10.6, 12.5]]), o: O = {...BARE, k: R, ...STRIPED, ...lidded(13.8, 0.7), up: 1.6};
  run(b, [
    [[s, n], F(S400, 13.8, b3([1.2, 3.3, 5.3], 1.15, 9), {paint: [[6.6, 10.7]], col: 'red', shops: [S(7.2, 10.4, 'red')], windows: [1.2, 3.3, 5.3].map(t => win(t, 1.1, 1.8, 3.7))}, {...o, r: [[tall(2.1), 5.2]]})],
    [[n, c], F(S400, 13.8, b3([1.15], 1.05, 9), {paint: [[0.05, 2.2]], col: 'red', doors: doors(0.65, 1, 'red', 1.0)}, {...o, slope: tiled(13.8, 1.5), r: [[(m, e) => ({top: {m, half: [[1.0, e + 0.3], [0.7, e + 2.6], [0.05, e + 2.6]], w: 0.8, y: [e + 0.5, e + 1.6], hoist: false}}), 1.15]]})],
    [[c, q], F(S400, 13.8, b3([1.5, 3.5], 1.15, 9), {paint: [[0.05, 5.1]], col: 'green', shops: [S(0.4, 3.0, 'green')], doors: doors(3.6, 1, DARK, 0.95)}, o)],
    [[q, [-12.15, -0.1]], () => modern(S394, 15.9, [[3.6, 1.12, false], [8.85, 1.2, true], [14.2, 1.1, false]], {paint: [[0.4, 17.0]], col: GREY, shops: [S(0.8, 6.2, GREY), S(11.6, 16.6, GREY)], doors: doors(7.6, 3, DARK, 0.9)})],
    [[[27.14, 26.08], [17.6, 6.0]], () => modern(S394, 15.7, [[2.4, 1.2, false], [8.0, 1.2, true], [13.2, 1.15, false], [18.7, 1.1, false]], {paint: [[0.4, 22.0]], col: DARK, shops: [S(1.0, 6.8, DARK), S(8.0, 13.2, DARK), S(15.2, 21.4, DARK)]})],
  ]);
  cornerBody(b, [s, n, c, q], 5, tiled(13.8, 1.6), R);
};
const S402 = fl([[4.9, 6.9], [7.8, 9.9], [10.9, 12.9]]), S406 = fl([[5.0, 7.0], [8.1, 10.0], [11.2, 13.2]]), iron = (g: Parameters<typeof H>[2], q: Parameters<typeof H>[3] = {}): House => H(S406, 14.6, g, {k: R, band: true, heads: ['arch', 'arch', 'white'], top: tall(2.4), dd: true, up: 1.5, ...q});
const cei402: Build = (_w, _d, b) => {
  const a: P2 = [4.85, -8.62], c: P2 = [-6.05, -3.35], z: P2 = [0.9, 11.4], o: O = {...BARE, heads: FLAT, ...lidded(14.3, 0.6), up: 1.7, foot: 4.2}, green = (l: [number, number][]) => l.map(([t0, t1]) => S(t0, t1, 'stone', 3.2));
  run(b, [
    ...row([29.09, -20.66], [19.27, -15.76], [[5.65, iron(home('R'))], [5.25, iron(home('L'))]]),
    [[[19.27, -15.76], a], W => F(S406, 14.6, [...only([1.7, 5.3, 7.2, 10.6, 12.4, 15.5], 1.12, [0, 1, 2]), ...[3.35, 8.9, 14.0].map(t => ({t, w: 1.12, door: 0, wide: 1.75}))], {paint: [[0.05, W - 0.05]], col: PAINT, shops: [S(6.7, 11.3, PAINT)], windows: [win(2.8, 3.8, 0.8, 3.0), win(14.3, 2.8, 0.8, 3.0)], doors: [...doors(5.2, 1, DARK, 0.95), ...doors(11.8, 1, DARK, 0.95)]},
      {k: R, band: true, heads: ['arch', 'arch', 'white'], up: 1.5, r: [[tall(2.0), 3.35], [point(2.9), 5.3], [tall(2.4), 8.9], [tall(2.4), 14.0]], dormers: [1.2, 7.0, 10.8, 12.3], more: awnings([2.8, 14.3], 3.4, 3.0, 'green', 0.7, 0.9)})],
    [[a, c], F(S402, 14.3, b3([1.6, 3.4, 5.1, 7.4, 9.3, 11.1], 1.2, 9), {shops: green([[1.8, 4.6], [8.2, 11.0]]), doors: [...doors(0.4, 1, DARK, 0.9), ...doors(5.2, 1, DARK, 0.9), ...doors(6.6, 1, DARK, 0.9)]}, {...o, r: [[tall(2.4), 3.3], [tall(2.4), 9.2]]})],
    [[c, z], F(S402, 14.3, b3([1.3, 6.1, 9.6, 12.9, 14.9], 1.15, 9), {shops: green([[1.5, 4.0]]), windows: [6.1, 9.6, 12.8, 14.5].map(t => win(t, 1.2, 1.1, 3.4)), doors: doors(15.3, 1, DARK, 0.9)}, {...o, r: [[tall(2.4), 13.1]], more: all(cornice(14.3, 0.6), awnings([6.1, 9.6, 12.8, 14.5], 1.4, 2.6, 'green', 0.9, 0.7))})],
  ]);
  cornerBody(b, [a, c, z], 6, tiled(14.3, 1.7), B);
};
const S426 = fl([[5.2, 7.1], [8.1, 10.0], [11.0, 12.9]]), late = (g: Parameters<typeof H>[2], q: Parameters<typeof H>[3] = {}): House => H(S426, 13.8, g, {k: R, band: true, heads: ['arch', 'arch', 'white'], w: 1.0, wide: 1.5, top: peak(3.1, 1.15), up: 1.9, ...q}), wide = (g: Parameters<typeof H>[2]): House => late(g, {top: barn(2.35, 3.4), dd: false});
const decked = (g: Parameters<typeof H>[2], s: 1 | -1): House => W => { const f = (t: number) => s > 0 ? t : W - t, ts = [f(1.45), f(3.25), f(5.0)]; return {...iron(g, {ts, bal: [0, 1, 2], top: none, dd: false})(W), e: 14.2, more: all(...S406.map(q => whiteBalcony(ts[1], 1.75, q.sill - 0.25))), bays: ts.map(t => ({t, w: 1.05})), tops: [notch(2.6).call(null, ts[2], 14.2).top!], dormers: [f(2.0)]}; };
const cei416: Build = (_w, _d, b) => run(b, founded(row([33.07, -24.17], [-5.56, -4.71], [
  [4.96, late(office('R', 'red'))], [5.01, wide(office('R', 'red'))], [4.96, late(sg('N', 'red'))], [5.65, decked(office('L', PAINT), -1)], [5.71, decked(office('R', PAINT), 1)],
  [5.65, H(fl([[5.0, 7.0], [8.0, 10.0], [11.0, 13.0], [14.1, 15.8]]), 16.4, sg('L', PAINT), {k: R, band: true, gutter: 'coping', slope: flat(16.4), bal: [0, 3]})], [5.64, iron(sg('B', PAINT), {bal: [0, 1]})], [5.65, iron(sg('N', DARK), {bal: [1, 2]})],
])));
/* 1896: four floors high, heavy white blocks, stepped gables, a glass storey over the shops. */
const S438 = fl([[6.5, 8.7], [9.7, 11.8], [12.8, 14.9]]), rich = (r: Parameters<typeof tall>[0] | ReturnType<typeof steps>, c: 'dark' | 'white', q: Parameters<typeof H>[3] = {}): House => W => H(S438, 15.9, () => ({paint: [[0.05, W - 0.05]], col: c, doors: doors(0.45, 1, DARK, 0.9), windows: [win(W * 0.62, W * 0.55, 0.9, 3.3), win(W * 0.62, W * 0.55, 3.8, 5.1), win(0.9, 0.8, 3.8, 5.1)]}), {k: R, band: true, foot: 5.8, up: 2.0, w: 1.05, wide: 1.6, top: r as ReturnType<typeof steps>, more: all(course([5.45], TRIM, 0.35, 0.25), course(S438.flatMap(f => [f.sill - 0.2, f.head + 0.35]), TRIM, 0.12, 0.05, [0.02, 0.45])), ...q})(W);
const cei432: Build = (_w, _d, b) => {
  const s: P2 = [36.0, -8.9], n: P2 = [30.3, -22.6], c: P2 = [28.3, -23.3], q: P2 = [24.83, -21.0], o: O = {...BARE, k: R, band: true, foot: 5.8, up: 1.8};
  run(b, [
    [[s, n], F(S438, 15.9, [...b3([4.6, 6.3, 9.8], 1.1, 9), {t: 8.05, w: 1.1, door: 0, wide: 1.9}], {doors: doors(4.0, 1, DARK, 0.9), windows: [win(1.7, 2.6, 1.2, 4.2), ...[6.4, 8.6, 10.7, 12.9].map(t => win(t, 1.7, 0.9, 4.3))]}, {...o, oriels: [{...white(1.75, 3.2, [0, 1, 2], 0.9), up: 15.8}], r: [[steps(3.6, 0.36), 8.05], [crow(3.2), 12.2]], more: all(course([5.45], TRIM, 0.3, 0.2), p => { for (const [y, z] of [[6.4, 8.8], [9.7, 11.9], [12.8, 14.9]]) p.box(11.6, 12.8, y, z, 0, 0.05, TRIM); })})],
    [[n, c], F(S438, 15.9, [], {paint: [[0.05, 2.0]], col: PAINT, doors: doors(0.55, 1, DARK, 1.0)}, {...o, oriels: [{...white(1.06, 1.8, [0, 1, 2], 0.6), up: 15.8}]})],
    [[c, q], F(S438, 15.9, b3([1.4, 3.1], 1.0, 9), {paint: [[0.05, 4.1]], col: PAINT, shops: [S(0.5, 3.6, PAINT)]}, {...o, r: [[steps(3.3, 0.33), 2.0]], more: course([5.45], TRIM, 0.35, 0.25)})],
    ...row(q, [-5.62, -5.54], [
      [4.96, rich(steps(3.6, 0.4), 'white')], [5.01, rich(top([[2.0, 0.15], [1.65, 0.6], [1.6, 2.9], [0.05, 2.9]], [0.5, 2.3], {w: 0.85, at: -0.6, also: [[0.6, 0.85]], hoist: true}), 'white', {heads: ['round', 'round', 'round']})], [4.96, rich(steps(3.9, 0.42), 'dark')], [4.25, rich(crow(3.8), 'dark', {ts: [1.2, 3.0], mid: 0, bal: []})],
      [4.96, late(sg('R', DARK))], [5.01, wide(sg('L', DARK))], [5.07, late(sg('N', 'sandstone'))],
    ]),
  ]);
  cornerBody(b, [s, n, c, q], 5, tiled(15.9, 1.8), R);
};
export const CEINTUUR_EVEN: Record<string, Build> = {'cei-186-198': cei186, 'cei-200-210': cei200, 'cei-212-226': cei212, 'cei-228-238': cei228, 'cei-240-254': cei240, 'cei-256-262': cei256, 'cei-264-276': cei264, 'cei-280': cei280, 'cei-286-294': cei286, 'cei-296-306': cei296, 'cei-308-322': cei308, 'cei-324-328': cei324, 'cei-330-334': cei330, 'cei-342-354': cei342, 'cei-356-374': cei356, 'cei-376-392': cei376, 'cei-394-400': cei394, 'cei-402-414': cei402, 'cei-416-430': cei416, 'cei-432-446': cei432};
