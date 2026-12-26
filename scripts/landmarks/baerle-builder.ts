/**
 * The Van Baerlestraat from the Vondelpark to the Roelof Hartplein: the plastered and brick shop houses of 1876 to 1896, the tall gabled
 * houses of 1901 to 1912 and the brick blocks with rounded balconies of 1923. Every front is one line: its storeys, its windows,
 * its gable and its ground storey. Sizes were read off rectified panoramas of 2019 to 2025 (Gemeente Amsterdam, CC BY 4.0).
 */
import type {P2} from './hand-block-kit';
import {rect, type Col, type Look} from './amsterdam-1900/pieces';
import {BRICK, doors, GREY, PAINT, TRIM, win, WOOD, type Bay} from './amsterdam-1910-row';
import {all, basement, cornice, juliet, quoins, whiteBalcony, type Line, type Piece} from './amsterdam-1870-row';
import {awnings, checks, cornerBody, doorArch, overhang, panel} from './amsterdam-1930-row';
import {crow, lid, none, point, steps, type House, type Roof} from './java-builder';
import {B, b3, BARE, BLACK, blind, block, type Build, F, fl, flat, footing, founded, type O, only, R, rows, S, same, type Seg, sh, tall, tiled, top, WB, white} from './amsterdam-1890-row';

const run = rows('Van Baerlestraat');
/** The point `d` metres along the line from `a` to `z`. */
export const along = (a: P2, z: P2, d: number): P2 => { const l = Math.hypot(z[0] - a[0], z[1] - a[1]); return [a[0] + (z[0] - a[0]) * d / l, a[1] + (z[1] - a[1]) * d / l]; };
const FLAT = same('flat'), LINTEL = same('lintel'), GREYED: Look = {...BRICK, wall: 'concrete', arch: 'concrete'};
/** Tall French windows in deep white frames, each with a railing. */
export const frames = (ts: number[], list: Line['S'], w = 1.55): Piece => all(p => { for (const t of ts) for (const f of list) p.slab(rect(t - w / 2, t + w / 2, f.sill - 0.15, f.head + 0.2), 0, 0.14, TRIM, [rect(t - w / 2 + 0.2, t + w / 2 - 0.2, f.sill, f.head)]); }, ...list.map(f => juliet(ts, f.sill, w - 0.35)));
/** Brick parapets that run round a corner on white slabs, from one place along the wall to another. */
export const decks = (t0: number, t1: number, ys: number[], out = 0.75, h = 1.2): Piece => p => { for (const y of ys) { p.box(t0, t1, y, y + h, 0, out, 'brick'); p.box(t0, t1, y - 0.22, y, 0, out + 0.08, TRIM); p.box(t0, t1, y + h, y + h + 0.06, 0, out + 0.03, 'stone'); } };
/** A row of lights over the shop front: floor 0 of the wall, in the colour of the shop, with the floors above it one up. */
export const lit = (W: number, ts: number[], w: number, y: [number, number], c: Col, up: number, bays: Bay[], n: number): {bays: Bay[]; more: Piece} => ({
  bays: [...ts.map((t): Bay => ({t, w, floors: [0]})), ...bays.map((v): Bay => ({...v, floors: (v.floors ?? Array.from({length: n}, (_, i) => i)).map(f => f + 1), ...(v.door === undefined ? {} : {door: v.door + 1})}))],
  more: panel(0.05, W - 0.05, FOOT - 0.4, up, c, ts.map((t): [number, number] => [t, w + 0.02]), [y[0] - 0.01, y[1] + 0.01], 0.07),
});
const FOOT = 3.65;
/** A back wall that shows from a side street, a hand's breadth out of the body behind it: rows of windows, with white balconies where the photos have them. */
export const rear = (l: P2, q: P2, S: Line['S'], e: number, ts: number[], balconies: number[] = [], k: Look = B, low = ts): [Seg, House] => {
  const w = Math.hypot(q[0] - l[0], q[1] - l[1]), out = (v: P2): P2 => [v[0] - (q[1] - l[1]) / w * 0.3, v[1] + (q[0] - l[0]) / w * 0.3], open = S.map((_, i) => i);
  return [[out(l), out(q)], W => F(S, e, ts.map((t): Bay => balconies.includes(t) ? {t, w: 1.2, floors: []} : {t, w: 1.15, floors: open}).filter(v => v.floors!.length).concat(balconies.map((t): Bay => ({t, w: 1.9, floors: open}))), {windows: low.map(t => win(t, 1.1, 1.0, 2.9))}, {
    ...BARE, k, heads: FLAT, gutter: 'coping', slope: flat(e), foot: Math.min(4, S[0].sill - 0.3),
    more: all(p => { for (const t of [0, W - 0.12]) p.box(t, t + 0.12, 0, e, -0.32, -0.005, k.wall); }, ...S.map((f): Piece => p => { for (const t of balconies) whiteBalcony(t, 3.0, f.sill - 0.12)(p, W); }))})];
};
/** A low building in the yard behind a corner, up to `e` metres: brick, or white with a board along its top. */
const shed = (a: P2, z: P2, e: number, deep: number, g: (W: number) => Line['g'] = () => ({}), k: Look = B, board = false): [Seg, House] => [[a, z], W => F(fl([[e - 0.4, e - 0.25]], 0.02), e, [], g(W), {
  k, gutter: 'coping', slope: flat(e), foot: e - 0.5, doorTop: Math.min(2.6, e - 0.8), deep, ...(board ? {more: (p, L) => p.box(-0.1, L + 0.1, e - 0.55, e + 0.02, 0, 0.25, TRIM)} : {}),
})];
/** The part of a house that runs on behind its row at full height. */
const wing = (a: P2, z: P2, S: Line['S'], e: number, deep: number): [Seg, House] => [[a, z], W => F(S, e, only([W / 2], 1.15, S.map((_, i) => i)), {windows: [win(W / 2, 1.1, 1.0, 2.9)]}, {heads: FLAT, gutter: 'coping', slope: flat(e), foot: Math.min(4, S[0].sill - 0.3), deep})];
/** The white canopy over the shops of the 1923 blocks. */
export const canopy = (y = 3.98): Piece => (p, W) => p.box(0, W, y, y + 0.18, 0, 0.55, TRIM);

/* ---- the even side, from the Vondelpark ---- */
const S2 = fl([[4.25, 6.3], [7.05, 9.1], [9.85, 11.9], [12.6, 14.6]], 0.02), D2 = {t: 0, w: 1.15};
const baerle2: Build = (_w, _d, b) => {
  const a: P2 = [16.9, 1.2], c: P2 = [10.86, -12.65], z: P2 = [-2.33, -6.87], m = along(a, c, 7.6), glass = (l: [number, number][]): Line['g'] => ({paint: [[0.05, 7.4]], col: GREY, shops: l.map(([t0, t1]) => S(t0, t1, GREY, 3.2))});
  const wall = (ts: number[], n: number, e: number, g: Line['g']): Line => F(S2.slice(0, n), e, ts.map(t => ({...D2, t})), g, {k: BLACK, heads: FLAT, gutter: 'coping', slope: flat(e), foot: 3.9, more: frames(ts, S2.slice(0, n))});
  run(b, founded([
    [[a, m], wall([1.9, 4.05, 6.2], 3, 13.3, glass([[1.2, 7.0]]))],
    [[m, c], {...wall([1.5, 3.65, 5.8], 4, 15.9, glass([[0.7, 6.7]])), bare: true}],
    [[c, z], {...wall([1.95, 4.1, 6.2, 8.4, 10.5, 12.65], 4, 15.9, {paint: [[0.05, 14.3]], col: GREY, shops: [S(1.4, 4.7, GREY, 3.2), S(5.4, 9.0, GREY, 3.2), S(9.8, 13.2, GREY, 3.2)]}), bare: true}],
    [[[19.9, 7.85], [16.98, 1.17]], W => F(fl([[4.7, 7.3], [8.4, 10.9]]), 13.2, b3([1.3, 3.4, 5.6], 1.2, 9), sh(W, 'L', 'dark'), {k: R, heads: same('white'), gutter: 'coping', more: all(cornice(13.2, 1.7), whiteBalcony(3.4, 2.6, 4.2)), r: [[tall(2.5), 3.4]]})],
    [[[22.85, 14.59], [19.9, 7.85]], W => F(fl([[4.7, 7.2], [8.4, 10.8], [11.9, 14.0]]), 15.0, b3([1.6, 3.8, 5.8], 1.2, 9), sh(W, 'R', 'dark'), {k: R, heads: same('white'), gutter: 'coping', more: all(cornice(15.0, 0.9), whiteBalcony(3.8, 2.0, 4.2), whiteBalcony(3.8, 2.0, 7.9), whiteBalcony(3.8, 2.0, 11.4)), r: [[tall(1.5), 3.8]]})],
    [[[25.62, 21.36], [22.7, 14.65]], W => F(fl([[4.8, 7.3], [8.6, 10.8], [12.0, 13.8]]), 15.0, b3([1.6, 3.7, 5.8], 1.2, 1, 0, 2.0).map(q => q.door === undefined ? q : {...q, floors: [0]}).concat(only([3.7], 1.2, [1, 2])), sh(W, 'L', 'dark'), {k: R, gutter: 'coping', more: all(cornice(15.0, 0.9), quoins([0.35, W - 0.35], 4.2, 14.0, TRIM), panel(2.75, 4.65, 4.1, 11.3, TRIM, [[3.7, 1.22]], [[4.4, 7.32], [8.58, 10.82]])), r: [[tall(1.5), 3.7]]})],
    [[[28.71, 28.14], [25.62, 21.36]], () => F(fl([[5.0, 7.5], [8.7, 10.9]]), 12.9, b3([1.5, 3.7, 6.0], 1.2, 9), {paint: [[0.05, 7.4]], col: 'stone', shops: [S(0.9, 4.5, 'stone')], doors: doors(5.3, 1, 'dark', 1.0)}, {k: R, heads: same('white'), gutter: 'coping', more: all(cornice(12.9, 0.9), whiteBalcony(3.7, 2.4, 4.5)), r: [[tall(2.6), 3.7]]})],
    rear([-2.4, -6.9], [0.4, -0.7], S2, 15.9, [1.7, 5.0], [1.7], BLACK, [1.7]),
    // The glass showroom on the Vossiusstraat, one storey high.
    shed([-0.9, -3.48], [-11.39, 1.25], 4.0, 10.6, () => ({paint: [[0.05, 11.7]], col: 'dark', shops: [S(0.7, 4.2, GREY, 2.9), S(4.8, 9.6, GREY, 2.9)], doors: doors(10.0, 1, GREY, 1.0)}), BLACK, true),
  ]));;
  cornerBody(b, [m, c, z], 7, flat(15.9), BLACK); footing(b, [m, c, z], 7);
};
/** Windows that were bricked up: a shallow field with a sill. */
export const panelBlind = (ts: number[], list: Line['S']): Piece => p => { for (const t of ts) for (const f of list) { p.box(t - 0.65, t + 0.65, f.head, f.head + 0.18, 0, 0.05, 'stone'); p.box(t - 0.65, t + 0.65, f.sill - 0.12, f.sill, 0, 0.08, 'stone'); } };
const S20 = fl([[4.4, 6.8], [8.0, 10.5], [11.7, 13.9]]);
const baerle20: Build = (_w, _d, b) => {
  const a: P2 = [8.8, 5.3], c: P2 = [1.05, -14.42], d: P2 = [-0.15, -14.93], e: P2 = [-5.92, -12.41], z: P2 = [-12.33, -9.6], o: O = {...BARE, k: GREYED, gutter: 'coping', more: cornice(15.8, 1.1), foot: 4.0};
  run(b, founded([
    [[a, c], F(S20, 15.8, [...b3([2.1, 6.1, 8.8, 10.8, 13.0, 15.2], 1.25, 9), ...only([4.1], 1.25, [0, 2]), {t: 4.1, w: 1.25, door: 1, wide: 2.4, floors: [1]}], {paint: [[0.05, 21.0]], col: PAINT, shops: [S(1.1, 5.0, PAINT), S(8.4, 11.8, PAINT), S(12.5, 15.7, PAINT), S(16.2, 19.8, PAINT)], doors: doors(5.8, 2, 'dark', 0.75)}, {...o, more: all(cornice(15.8, 1.1), panelBlind([17.8, 20.2], S20))})],
    [[c, d], F(S20, 15.8, [], {paint: [[0.05, 1.2]], col: PAINT}, o)],
    [[d, e], F(S20, 15.8, [...b3([1.1, 5.1], 1.25, 9), {t: 3.1, w: 1.25, floors: [0, 2]}, {t: 3.1, w: 1.25, door: 1, wide: 2.4, floors: [1]}], {paint: [[0.05, 6.2]], col: GREY, shops: [S(1.2, 3.4, GREY)], doors: [...doors(0.2, 1, 'dark', 0.85), ...doors(4.2, 1, 'dark', 1.0)]}, o)],
    [[e, z], F(S20, 15.8, [...b3([1.5, 5.6], 1.25, 9), {t: 3.5, w: 1.25, floors: [0, 2]}, {t: 3.5, w: 1.25, door: 1, wide: 2.4, floors: [1]}], {paint: [[0.05, 6.9]], col: GREY, shops: [S(3.3, 6.5, GREY)], doors: doors(1.0, 1, 'dark', 1.2)}, {...o, bare: false, r: [[tall(1.6), 3.5]]})],
  ]));;
  cornerBody(b, [a, c, d, e], 7, tiled(15.8, 1.4), GREYED); footing(b, [a, c, d, e], 7);
};
const S52 = fl([[5.8, 7.8], [8.9, 10.7], [11.9, 13.6]]);
const baerle52: Build = (_w, _d, b) => {
  const n: P2 = [3.5, -8.8], c: P2 = [2.0, -12.3], d: P2 = [-0.4, -13.2], z: P2 = [-4.9, -11.2], o: O = {...BARE, heads: same('white'), band: true, foot: 5.0, up: 1.9}, red = (W: number): Line['g'] => ({paint: [[0.05, W - 0.05]], col: 'red', shops: [S(0.4, W - 0.4, 'red')]});
  run(b, [
  [[[9.55, 5.32], [6.47, -1.84]], W => F(S52, 14.5, b3([1.7, 3.9, 6.1], 1.15, 9), sh(W, 'R', PAINT), {heads: same('white'), band: true, gutter: 'coping', foot: 5.0, more: cornice(14.5, 0.7), r: [[tall(2.6), 3.9]], up: 1.9, dormers: [1.7, 6.0]})],
  [[[8.4, -2.7], [5.4, -9.6]], W => F(S52, 14.5, [{t: 0.9, w: 1.05}, {t: 2.7, w: 1.1}, {t: 5.7, w: 1.9}], sh(W, 'L', 'red'), {heads: same('white'), band: true, gutter: 'coping', foot: 5.0, more: all(cornice(14.5, 0.7), awnings([3.9], 6.6, 2.7, 'red', 0.5, 0.9)), r: [[tall(2.4), 5.7]], up: 1.9, dormers: [2.6]})],
    [[n, c], W => F(S52, 14.5, [{t: 1.9, w: 1.15}], red(W), {...o, more: awnings([W / 2], 3.2, 2.7, 'red', 0.5, 0.9)})],
    [[c, d], W => F(S52, 14.5, [{t: W / 2, w: 1.1, door: 0, wide: 1.7}], {paint: [[0.05, W - 0.05]], col: 'red', doors: doors(W / 2 - 0.5, 1, 'dark', 1.0)}, {...o, heads: LINTEL})],
    [[d, z], W => F(S52, 14.5, [{t: 1.6, w: 1.9}, {t: 3.9, w: 1.15}], red(W), {...o, more: awnings([W / 2], 4.3, 2.7, 'red', 0.5, 0.9)})],
  ]);
  cornerBody(b, [n, c, d, z], 4, tiled(14.5, 1.9), B);
};
const baerle90: Build = (_w, _d, b) => run(b, [[[[9.89, -1.78], [7.99, -6.16]], W => F(fl([[4.7, 6.9], [8.0, 10.1]]), 11.5, [{t: 2.35, w: 3.2, floors: [0]}, ...only([1.2, 3.1], 1.15, [1])], sh(W, 'N', 'dark'), {k: BLACK, heads: FLAT, gutter: 'coping', more: cornice(11.5, 0.9), r: [[tall(3.0, 1.3), 2.3]], up: 1.8, dormers: [0.8, 3.9]})]]);

/* 1894: red brick over a high glass storey, with shouldered gables. */
const S102 = fl([[3.95, 5.0], [6.8, 8.9], [10.1, 12.0]]), HEADS: Line['heads'] = ['flat', 'white', 'white'];
export const shoulder = (up = 4.6): Roof => top([[2.75, 0.25], [2.6, 1.25], [2.0, 1.55], [0.75, up - 0.9], [0.7, up], [0.05, up]], [0.35, 2.3], {w: 1.15, hoist: true});
const glassy = (W: number, c: Col = 'dark', ds: number[] = []): Line['g'] => ({paint: [[0.05, W - 0.05]], col: c, shops: [S(0.4, W - (ds.length ? 1.5 : 0.4), c, 3.0)], doors: ds.flatMap(t => doors(t, 1, 'dark', 0.95))});
const baerle102: Build = (_w, _d, b) => {
  const x: P2 = [11.62, 3.57], y: P2 = [9.14, -1.93], w: P2 = [7.11, -6.93], c: P2 = [4.75, -12.54], z: P2 = [-13.9, -4.6], m = along(c, z, 17), o: O = {k: R, heads: HEADS, band: true, foot: FOOT};
  const bay = (t: number): O => ({oriels: [white(t, 1.8, [1])], gutter: 'blocks', r: [[tall(2.5), t]]}), high = (W: number, c: Col, bays: Bay[], g: Line['g'], q: O): Line => { const l = lit(W, [W / 6 + 0.1, W / 2, W * 5 / 6 - 0.1], W / 3 - 0.45, [3.95, 5.0], c, 5.6, bays, 2); return F(S102, 13.2, l.bays, g, {...o, ...q, more: q.more ? all(l.more, q.more) : l.more}); };
  run(b, [
    [[[16.09, 14.31], [13.64, 8.56]], W => high(W, PAINT, b3([1.2, 3.0, 4.9], 1.15, 1, 0, 1.9), glassy(W, PAINT, [W - 1.3]), {r: [[shoulder(4.8), 3.0]]})],
    [[[13.64, 8.56], [11.54, 3.6]], W => high(W, PAINT, b3([0.95, 2.7, 4.45], 1.1, 1, 1), glassy(W, PAINT, [W - 1.2]), {...bay(2.7), more: awnings([2.7], 4.6, 3.2, 'red', 0.3, 0.3)})],
    [[x, y], W => high(W, 'dark', b3([1.45, 3.2, 4.95], 1.15, 1, 0, 1.9), glassy(W), {r: [[shoulder(4.4), 3.2]]})],
    [[y, w], W => high(W, 'dark', b3([0.95, 2.7, 4.45], 1.1, 1, 1), glassy(W), {...bay(2.7), up: 1.9})],
    [[w, c], W => high(W, 'dark', b3([1.4, 3.4, 5.2], 1.15, 1, 0, 1.9), glassy(W), {...BARE, r: [[shoulder(4.9), 3.1]]})],
    [[c, m], F(S102.slice(1), 13.2, b3([6.6, 9.9, 12.6], 1.1, 9), {paint: [[0.05, 16.95]], col: 'dark', windows: [win(2.7, 2.2, 1.3, 4.7), ...[6.6, 9.9, 12.6, 15.2].map(t => win(t, 1.15, 1.3, 4.7))]}, {...o, ...BARE, heads: same('white'), foot: 5.6, more: blind([2.2, 15.2], S102.slice(1), 1.2), r: [[top([[2.9, 0.2], [2.7, 0.9], [2.0, 1.2], [1.25, 2.6], [1.2, 3.3], [0.05, 3.3]], [0.1, 2.0], {w: 1.15, also: []}), 11.2]]})],
    [[m, z], F(fl([[3.4, 4.9]]), 5.9, [{t: 1.7, w: 2.4}], {paint: [[0.05, 3.2]], col: 'dark'}, {k: R, heads: FLAT, gutter: 'coping', slope: flat(5.9), foot: 2.9, deep: 5})],
    rear([-1.5, 2.85], [5.5, 18.95], S102.slice(1), 13.2, [1.6, 4.0, 7.2, 9.8, 13.0, 15.8], [4.0, 9.8], R),
  ]);
  cornerBody(b, [w, c, m], 6, tiled(13.2, 2.2), R);
};
const S112 = fl([[5.3, 7.5], [8.5, 10.7], [11.7, 13.9]]);
const baerle112: Build = (_w, _d, b) => {
  const a: P2 = [-0.1, 23.1], c: P2 = [17.4, 16.4], d: P2 = [18.14, 14.79], e: P2 = [15.99, 9.75], o: O = {k: B, heads: FLAT, foot: 4.7, up: 1.7};
  run(b, [
    [[a, c], F(S112, 15.3, [...b3([2.0, 4.3], 1.15, 9), {t: 10.0, w: 1.9}, {t: 16.3, w: 2.2}], {paint: [[9.2, 18.6]], col: GREY, shops: [S(10.3, 14.2, GREY), S(15.0, 18.3, GREY)], doors: doors(0.6, 1, 'dark', 1.4), windows: [win(4.2, 2.0, 1.0, 3.0)]}, {...o, ...BARE, more: awnings([16.7], 3.0, 2.75, 'red', 0.4, 0.7)})],
    [[c, d], F(S112, 15.3, [{t: 0.88, w: 0.95, floors: [0, 2]}, {t: 0.88, w: 0.95, door: 1, wide: 1.4, floors: [1]}], {paint: [[0.05, 1.7]], col: GREY, doors: doors(0.4, 1, 'dark', 0.95)}, {...o, ...BARE, heads: LINTEL})],
    [[d, e], W => F(S112, 15.4, b3([1.6, 3.7], 1.2, 9), sh(W, 'R', GREY, WOOD), {...o, ...BARE, dormers: [1.5, 3.8]})],
    [[e, [13.55, 3.94]], W => F(S112, 15.4, b3([1.0, 2.8, 4.7], 1.15, 9), sh(W, 'L', 'dark'), {...o, oriels: [white(2.8, 1.8, [0, 1])], r: [[point(3.1), 2.8]], dormers: [0.9, 4.9]})],
    [[[13.55, 3.94], [11.1, -1.81]], W => F(S112, 15.4, b3([1.0, 2.9, 4.75], 1.15, 1, 0, 1.8).map(q => q.door === undefined ? q : {...q, floors: [0, 1]}).concat(only([2.9], 1.15, [2])), sh(W, 'N', 'red'), {...o, r: [[tall(2.9), 2.9]], dormers: [0.9, 4.9]})],
    [[[11.1, -1.81], [8.61, -7.67]], F(S112, 15.2, b3([1.3, 3.1, 5.0], 1.15, 9), {doors: doors(0.5, 2, 'red', 0.8), windows: [win(3.7, 1.9, 1.3, 3.8), win(5.4, 0.9, 1.3, 3.8)]}, {...o, oriels: [white(3.1, 1.9, [0])], more: whiteBalcony(3.1, 1.7, 8.2), r: [[point(3.2), 3.1]], dormers: [1.2]})],
  ]);
  cornerBody(b, [a, c, d, e], 6, tiled(15.3, 1.7), B);
};

/* 1901: brown brick with bands of yellow, wooden gables and iron balconies. */
const S120 = fl([[5.2, 7.5], [8.5, 10.7], [11.8, 14.0]]), S124 = fl([[5.3, 7.9], [9.0, 11.3], [12.3, 14.7]]), S130 = fl([[6.2, 8.4], [9.5, 11.5], [12.8, 14.8]]);
/** A wooden gable on brackets under a steep roof with white edges. */
export const timbered = (up = 3.7, h = 1.9, edge: Col = 'dark'): Roof => (m, e) => ({top: {m, half: [[h, e + 0.3], [0.05, e + up]], w: 1.1, y: [e + 0.2, e + 1.7], barge: true, hoist: false, coping: edge}});
const raised = (W: number, side: 'L' | 'R', leaf: Col = 'dark', n = 1): Line['g'] => ({doors: doors(side === 'L' ? 0.45 : W - 0.45 - n * 0.95, n, leaf, 0.87), windows: (n > 1 ? [W - 1.5, W - 3.2] : [W - 1.3, W - 3.4]).map(t => win(side === 'L' ? t : W - t, 1.15, 1.6, 4.1))}); 
const baerle120: Build = (_w, _d, b) => {
  const c: P2 = [6.58, -5.47], z = along(c, [-12.1, 1.7], 14.8), a: P2 = [4.7, 48.5], k: P2 = [25.95, 40.84], j: P2 = [23.9, 35.42], S134 = fl([[6.0, 8.4], [9.8, 12.0]]);
  const club = (W: number, leaf: Col): Line => F(S124, 16.0, b3([W / 2 - 1.95, W / 2, W / 2 + 1.95], 1.15, 1, 0, 1.8), raised(W, 'R', leaf), {foot: 4.9, band: 'sandstone', up: 2.2, r: [[timbered(4.0), W / 2]], more: basement([1.3, 3.4], 1.0, 0.4, 1.0), dormers: [0.6, W - 0.6]});
  run(b, [
    [[a, k], F(S134, 13.9, b3([2.4, 5.6, 9.6, 12.6, 14.4], 1.15, 2), {paint: [[15.3, 22.4]], col: 'dark', shops: [S(15.7, 20.0, 'dark')], windows: [3.1, 5.7, 7.9, 9.6, 12.6, 14.4].map(t => win(t, 1.15, 2.5, 4.9)), doors: doors(0.5, 1, 'dark', 1.0)}, {...BARE, foot: 5.4, heads: same('arch'), more: all(cornice(13.9, 0.5), awnings([18.0], 4.6, 2.25, 'red', 0.65, 1.0), basement([3.1, 5.7, 7.9, 9.6, 12.6, 14.4], 1.1, 0.4, 1.6), p => { for (const y of [6.2, 8.0, 9.7, 11.6]) p.box(15.4, 22.4, y, y + 0.16, 0, 0.05, TRIM); }), up: 1.8, r: [[tall(2.4), 12.6]]})],
    [[k, j], W => F(S134, 13.9, b3([1.1, 2.9, 4.6], 1.1, 9), sh(W, 'N', 'dark'), {...BARE, foot: 5.4, more: all(cornice(13.9, 0.5), awnings([W / 2], 5.0, 2.75, 'red', 0.5, 1.0)), r: [[tall(2.4), 2.9]], up: 1.8})],
    [[j, [21.51, 29.63]], W => F(S130, 16.1, [...b3([1.2, 4.9], 1.2, 9), ...only([3.0], 1.2, [0, 2]), ...only([3.0], 1.2, [1], {door: 1, wide: 1.8})], sh(W, 'N', 'dark'), {foot: 5.6, gutter: 'coping', slope: flat(16.1)})],
    [[[21.51, 29.63], [19.21, 24.17]], W => F(S130, 16.1, [{t: 1.4, w: 1.15}, {t: 4.0, w: 2.1, floors: [0, 2]}, {t: 4.0, w: 2.1, door: 1, wide: 3.0, floors: [1]}], sh(W, 'N', 'dark'), {k: R, foot: 5.6, heads: same('white'), band: true, gutter: 'coping', r: [[point(2.6), 3.2]], up: 1.5, dormers: [0.9, 5.2]})],
    [[[20.93, 22.63], [18.7, 17.21]], W => F(S130, 15.6, [...b3([1.2, 4.6], 1.15, 9), ...only([2.9], 1.15, [0, 2]), ...only([2.9], 1.15, [1], {door: 1, wide: 1.8})], sh(W, 'N', 'dark'), {foot: 5.6, r: [[point(2.6), 2.9]], up: 1.5, dormers: [0.9, 5.0]})],
    [[[16.61, 18.56], [14.23, 12.86]], W => ({...club(W, 'dark'), g: sh(W, 'N', 'dark'), more: () => {}})],
    [[[14.23, 12.86], [11.57, 6.47]], W => club(W, 'dark')],
    [[[11.57, 6.47], [9.26, 0.92]], W => F(S120, 15.0, b3([1.3, 3.05, 4.8], 1.2, 1, 0, 1.8), sh(W, 'N', PAINT), {foot: 4.7, heads: FLAT, more: awnings([W / 2], 5.2, 2.6, 'dark', 0.55, 1.0), r: [[tall(2.9), 3.05]], up: 1.9, dormers: [1.0]})],
    [[[9.26, 0.92], c], W => F(S120, 15.0, b3([1.5, 3.4, 5.3], 1.2, 1, 0, 1.8), sh(W, 'N', PAINT), {...BARE, foot: 4.7, heads: FLAT, more: awnings([W / 2], 6.3, 2.6, 'dark', 0.55, 1.0), r: [[tall(2.9), 3.4]], up: 1.9, dormers: [1.4]})],
    [[c, z], F(S120, 15.0, [{t: 3.5, w: 2.1}, {t: 8.7, w: 2.1}, {t: 12.7, w: 1.2}], {paint: [[0.05, 14.7]], col: PAINT, shops: [S(0.5, 6.9, PAINT), S(7.5, 14.2, PAINT)]}, {...BARE, foot: 4.7, heads: FLAT, more: awnings([7.4], 14.2, 2.6, 'dark', 0.55, 1.2), up: 1.9, dormers: [4, 7.4, 11]})],
    rear([-7.3, -0.1], [-4.85, 5.95], S120, 15.0, [1.4, 4.7], [4.0], B, []),
    shed([-6.96, -0.26], [-11.84, 1.65], 4.2, 7.0, () => ({doors: doors(1.0, 1, PAINT, 0.95), windows: [win(3.5, 1.2, 1.0, 3.2)]})),
  ]);
  cornerBody(b, [a, k, j], 6, tiled(13.9, 1.8), B); cornerBody(b, [[9.26, 0.92], c, z], 6.5, tiled(15.0, 1.9), B);
};
const S136 = fl([[5.7, 8.0], [9.2, 11.4], [12.6, 14.8]]);
const baerle136: Build = (_w, _d, b) => {
  const c: P2 = [8.95, -7.33], z = along(c, [-10.1, -0.4], 13), a: P2 = [-2.0, 39.3], k: P2 = [24.58, 29.78], m = along(a, k, 8), j: P2 = [22.07, 23.3];
  const o: O = {foot: 5.0, band: 'sandstone', up: 2.3}, mid = (W: number, edge: Col = 'dark', leaf: Col = 'dark'): Line => { const t = W / 2; return F(S136, 16.1, b3([t - 2, t, t + 2], 1.15, 1, 1, 1.9), raised(W, 'R', leaf), {...o, oriels: [white(t, 1.8, [0])], r: [[timbered(4.0, 1.9, edge), t]], more: basement([1.3, 3.4], 1.0, 0.4, 1.0), dormers: [0.8, W - 0.8]}); };
  run(b, [
    [[a, m], F(fl([[5.7, 7.6], [9.2, 11.1]]), 12.3, b3([0.8, 2.3, 3.8, 5.3, 6.9], 0.95, 9), {windows: [0.8, 2.3, 3.8, 5.3, 6.9].map(t => win(t, 1.0, 2.1, 4.3))}, {k: R, foot: 5.0, heads: FLAT, gutter: 'coping', slope: flat(12.3), more: p => { for (const t of [0.05, 1.55, 3.05, 4.55, 6.1, 7.65]) p.box(t - 0.05, t + 0.25, 1.8, 11.3, 0, 0.16, TRIM); }, deep: 8})],
    [[m, k], F(S136, 16.1, [...only([3.2, 7.7, 13.2, 18.5], 1.15, [0]), ...only([18.5], 1.1, [1, 2])], {doors: doors(4.7, 1, 'dark', 1.2), windows: [3.2, 7.7, 11.3, 15.0, 18.5].map(t => win(t, 1.15, 2.1, 4.3))}, {...BARE, foot: 5.0, heads: FLAT, up: 2.3})],
    [[k, j], F(S136, 16.1, [{t: 2.05, w: 2.0, floors: [0, 2]}, {t: 2.05, w: 2.0, door: 1, wide: 3.4, floors: [1]}, {t: 5.2, w: 1.25}], {windows: [win(1.4, 1.1, 2.0, 4.2), win(2.7, 1.1, 2.0, 4.2)], doors: doors(4.7, 1, 'dark', 1.1)}, {...o, ...BARE, r: [[timbered(4.4, 2.2, TRIM), 2.2]], more: basement([1.4, 2.7], 1.0, 0.5, 1.2)})],
    [[[21.87, 23.37], [19.44, 17.17]], W => ({...mid(W, TRIM, WOOD), g: raised(W, 'L', WOOD)})],
    [[[19.24, 17.24], [16.63, 11.12]], W => mid(W)],
    [[[16.63, 11.12], [13.99, 4.98]], W => mid(W)],
    [[[13.99, 4.98], [11.39, -1.15]], W => mid(W)],
    [[[11.58, -1.19], c], W => F(S136, 16.1, [{t: 1.2, w: 1.15}, {t: 4.1, w: 2.1, door: 0, wide: 2.8}], raised(W, 'L'), {...o, ...BARE, r: [[timbered(4.2, 2.1), 4.1]]})],
    [[c, z], F(S136, 16.1, [...only([1.2], 1.05, [0, 1]), ...only([6.4], 1.15, [0])], {windows: [win(1.2, 1.1, 1.9, 4.2), win(7.2, 1.7, 2.0, 2.7), win(10.9, 1.2, 1.8, 4.4)]}, {...BARE, foot: 5.0, heads: FLAT, up: 2.3})],
    rear([3.6, 9.5], [10.1, 25.6], S136, 16.1, [1.6, 4.4, 7.4, 10.0, 13.2, 15.8], [4.4, 10.0, 15.0]),
    rear([-3.1, -2.0], [-0.75, 3.8], S136, 16.1, [1.2], [3.8], B, []),
    shed([-3.41, -2.94], [-9.92, -0.46], 3.4, 7.0, () => ({doors: doors(4.0, 2, GREY, 0.9), windows: [win(1.9, 1.1, 1.0, 2.4)]}), B, true),
  ]);
  cornerBody(b, [m, k, j], 7, tiled(16.1, 2.3), B); cornerBody(b, [[11.58, -1.19], c, z], 7, tiled(16.1, 2.3), B);
};
const S148 = fl([[5.9, 8.2], [9.3, 11.7]]), S150 = fl([[6.1, 8.3], [9.4, 11.6], [12.8, 14.9]]), S156 = fl([[5.3, 7.7], [9.0, 11.3], [12.5, 14.8]]), S162 = fl([[5.3, 7.9], [8.8, 11.2], [12.3, 14.7]]);
const baerle148: Build = (_w, _d, b) => {
  const p0: P2 = [9.5, -0.68], c: P2 = [7.78, -5.39], d: P2 = [6.3, -6.1], z: P2 = [-12.0, 0.5], a = along([7.8, 49.4], [26.8, 43.3], 4.3), e: P2 = [26.8, 43.3], f: P2 = [27.53, 41.65], g: P2 = [25.18, 36.2];
  const three = (W: number, side: 'L' | 'R', col: Col): Line => F(S156, 16.2, b3([W / 2 - 2.1, W / 2, W / 2 + 2.1], 1.2, 1, 0, 1.9), {paint: [[side === 'L' ? 2.3 : 0.3, side === 'L' ? W - 0.3 : W - 2.3]], col, shops: [S(side === 'L' ? 2.6 : 0.6, side === 'L' ? W - 0.6 : W - 2.6, col)], doors: doors(side === 'L' ? 0.7 : W - 1.7, 1, 'dark', 1.0)}, {foot: 4.7, band: 'sandstone', up: 1.8, r: [[point(3.6, 1.5), W / 2]], more: doorArch(side === 'L' ? 1.2 : W - 1.2, 1.3, 3.0, 'stone'), dormers: [1.0, W - 1.0]});
  run(b, [
    [[a, e], F(S162, 16.2, [{t: 5.1, w: 2.4}, ...only([9.2], 1.2, [0, 2]), {t: 13.2, w: 2.3}], {paint: [[7.6, 15.6]], col: 'green', shops: [S(8.1, 15.2, 'green')], windows: [win(5.0, 2.2, 1.3, 3.0)]}, {...BARE, foot: 4.7, band: 'sandstone', up: 1.6, more: awnings([5.0, 11.6], 3.8, 2.7, WOOD, 0.55, 0.9), r: [[none, 3], [tall(2.0), 9.2]]})],
    [[e, f], F(S162, 16.2, [], {paint: [[0.05, 1.75]], col: 'green', doors: doors(0.4, 1, WOOD, 0.95)}, {...BARE, foot: 4.7, up: 1.6, oriels: [{...white(0.9, 1.6, [0, 1, 2], 0.5), up: 15.6}]})],
    [[f, g], W => F(S162, 16.2, [{t: 1.9, w: 2.1}, {t: 4.6, w: 1.15}], sh(W, 'N', 'green'), {...BARE, foot: 4.7, band: 'sandstone', up: 1.6, more: awnings([W / 2], 5.2, 2.7, WOOD, 0.55, 0.9), r: [[lid(1.8), 4.2]]})],
    [[g, [22.37, 29.7]], W => three(W, 'L', PAINT)], [[[22.37, 29.7], [19.46, 22.98]], W => three(W, 'R', 'dark')], // A practice behind two raised windows, no shop.
    [[[19.46, 22.98], [16.58, 16.31]], W => ({...three(W, 'L', 'dark'), g: {paint: [[2.3, W - 0.3]], col: 'dark', windows: [win(3.5, 1.3, 1.5, 3.7), win(5.6, 1.3, 1.5, 3.7)], doors: doors(0.7, 1, WOOD, 1.0)}})],
    [[[16.89, 16.19], [14.43, 10.41]], W => F(S150, 16.9, [...b3([1.2, 5.0], 1.2, 9), ...only([3.1], 1.2, [0, 2]), ...only([3.1], 1.2, [1], {door: 1, wide: 1.9})], sh(W, 'L', 'dark'), {foot: 5.4, gutter: 'coping', slope: flat(16.9), r: [[tall(1.3), 3.3]]})],
    [[[14.43, 10.41], [12.11, 4.84]], F(S150, 16.8, [{t: 1.7, w: 2.1, floors: [2]}, {t: 1.7, w: 2.1, door: 0, wide: 3.0, floors: [0, 1]}, {t: 4.9, w: 1.15}], {windows: [win(1.7, 2.1, 1.9, 4.6)], doors: doors(4.4, 1, 'dark', 1.0)}, {heads: same('white'), band: true, foot: 5.4, gutter: 'coping', slope: flat(16.8), more: basement([1.7], 1.8, 0.4, 1.2)})],
    [[[11.83, 4.93], p0], W => F(S150, 16.8, [...b3([1.05, 4.9], 1.2, 9), ...only([2.95], 1.2, [0, 2]), ...only([2.95], 1.2, [1], {door: 1, wide: 1.9})], sh(W, 'L', 'dark'), {foot: 5.2, gutter: 'coping', slope: flat(16.8)})],
    [[p0, c], W => F(S148, 13.6, b3([1.3, 3.4], 1.15, 9), {paint: [[1.5, W - 0.05]], col: 'dark', shops: [S(1.7, W - 0.4, 'dark')], doors: doors(0.4, 1, 'dark', 0.85)}, {...BARE, foot: 5.0, r: [[lid(2.2, 1.6), 2.4]], up: 2.2})],
    [[c, d], F(S148, 13.6, [], {paint: [[0.05, 1.6]], col: 'dark', doors: doors(0.35, 1, 'dark', 0.95)}, {...BARE, foot: 5.0, oriels: [{...white(0.82, 1.5, [0, 1], 0.5), up: 13.0}], up: 2.2})],
    [[d, z], F(S148, 13.6, [...b3([8.4, 11.2, 14.9], 1.15, 9), {t: 13.0, w: 1.15, door: 0, wide: 2.6}, {t: 17.6, w: 1.9}], {paint: [[0.9, 5.3]], col: 'dark', shops: [S(1.3, 5.0, 'dark')], windows: [8.4, 11.2, 13.0, 14.9, 17.4].map(t => win(t, 1.15, 2.3, 4.5))}, {...BARE, foot: 5.0, r: [[tall(2.4), 17.6]], more: basement([8.4, 11.2, 13.0, 14.9, 17.4], 1.1, 0.4, 1.3), up: 2.2})],
    rear([9.9, 42.65], [12.2, 48.15], S162, 16.2, [1.2], [3.8], B, [1.2]),
    // Behind the row, along the building site on the Ruysdaelstraat.
    rear([10.36, 30.76], [14.26, 39.96], S156, 16.2, [2.6, 5.0, 8.2], [5.0], B, []),
    shed([7.63, 45.63], [8.6, 48.71], 4.0, 3.2), shed([7.88, 34.12], [9.2, 37.87], 4.4, 4.6), shed([6.84, 31.26], [7.88, 34.12], 4.4, 4.0), wing([3.83, 28.18], [5.08, 31.82], S156, 16.2, 7.2),
  ]);
  cornerBody(b, [a, e, f, g], 6, tiled(16.2, 1.6), B); cornerBody(b, [p0, c, d, z], 4.5, tiled(13.6, 2.2), B);
};

/* 1923: brown brick, white frames, brick balconies that sweep round the corners. */
const S164 = fl([[5.2, 6.9], [8.7, 10.3], [11.8, 13.4], [14.6, 15.7]]), E164 = 16.9, ys = [7.55, 10.75], O164: O = {heads: FLAT, foot: 4.4, gutter: 'coping', slope: flat(E164)};
const pair = (t: number, on = [0, 1, 2, 3]): Bay => ({t, w: 1.8, floors: on}), small = (t: number, on = [0, 1, 2]): Bay => ({t, w: 0.55, floors: on}), mids = (t: number, on = [0, 1, 2, 3]): Bay => ({t, w: 1.3, floors: on});
const plainBlock = (ts: [number, number, number], g: Line['g'], porch: number): Line => F(S164, E164, [pair(ts[0], [0, 1, 2]), mids(ts[1]), pair(ts[2], [0, 1, 2]), mids(ts[2], [3])], g, {...O164, more: all(canopy(), doorArch(porch, 1.6, 3.0, 'brick'))});
const cornerSide = (W: number, flip: boolean, g: Line['g']): Line => { const f = (t: number) => flip ? W - t : t, q = [f(0), f(11.3)].sort((x, y) => x - y); return F(S164, E164, [pair(f(2.1)), {t: f(5.6), w: 0.95}, {t: f(7.1), w: 0.95, floors: [0, 1, 2]}, {t: f(8.6), w: 0.95}, pair(f(13.0))], g, {...O164, ...BARE, more: all(canopy(), decks(q[0], q[1], ys))}); };
const baerle164: Build = (_w, _d, b) => {
  const s: P2 = [8.47, -1.35], c: P2 = [7.04, -4.74], d: P2 = [5.4, -5.5], z: P2 = [-9.8, -0.5], a: P2 = [7.0, 36.8], e: P2 = [20.8, 31.2], f: P2 = [21.5, 29.5], g: P2 = [19.55, 24.91], h: P2 = [16.05, 16.59], i: P2 = [12.24, 7.58];
  const turn = (W: number): Line => F(S164, E164, [{t: W / 2, w: 1.0}], {paint: [[0.05, W - 0.05]], col: PAINT, doors: doors(W / 2 - 0.5, 1, 'dark', 1.0)}, {...O164, ...BARE, more: all(canopy(), decks(0, W, ys))});
  run(b, [
    [[a, e], W => cornerSide(W, true, {paint: [[3.6, W - 0.05]], col: PAINT, shops: [S(4.2, 8.6, PAINT), S(9.6, W - 0.7, PAINT)], windows: [win(1.8, 1.6, 1.2, 2.9)]})], [[e, f], turn],
    [[f, g], W => F(S164, E164, [pair(1.6), small(4.1)], sh(W, 'N', PAINT), {...O164, ...BARE, more: all(canopy(), decks(0, 2.9, ys), awnings([W / 2], 4.2, 2.65, 'red', 0.5, 0.8))})],
    [[g, h], plainBlock([1.5, 4.2, 6.9], {paint: [[2.6, 8.8]], col: PAINT, shops: [S(3.0, 5.4, PAINT), S(5.8, 8.4, PAINT)], doors: doors(0.75, 1, WOOD, 1.1)}, 1.3)],
    [[h, i], plainBlock([2.2, 5.0, 7.9], {doors: doors(1.6, 1, WOOD, 1.1), windows: [win(5.0, 1.9, 1.3, 3.0), win(8.0, 1.9, 1.3, 3.0)]}, 2.15)],
    [[i, s], F(S164, E164, [pair(1.9, [0, 1, 2]), mids(1.9, [3]), mids(4.6), pair(7.2, [0, 1, 2]), small(9.0)], {paint: [[0.4, 7.2]], col: PAINT, shops: [S(0.8, 3.6, PAINT), S(4.0, 6.9, PAINT)], doors: doors(7.7, 1, WOOD, 1.1)}, {...O164, more: canopy()})],
    [[s, c], W => F(S164, E164, [small(0.5), pair(2.3)], sh(W, 'N', PAINT), {...O164, ...BARE, more: all(canopy(), decks(1.0, W, ys))})], [[c, d], turn],
    [[d, z], W => cornerSide(W, false, {paint: [[0.05, 9.3]], col: PAINT, shops: [S(0.9, 4.6, PAINT), S(5.0, 8.9, PAINT)], doors: doors(10.1, 1, WOOD, 1.0), windows: [win(13.0, 1.8, 1.2, 2.9)]})],
  ]);
  cornerBody(b, [a, e, f, g], 7, flat(E164), B); cornerBody(b, [s, c, d, z], 7, flat(E164), B);
};

/* ---- the odd side, from the Vondelpark ---- */
const S1 = fl([[5.0, 6.7], [8.1, 9.8], [11.2, 12.9], [14.2, 15.7]], 0.1), con: Look = {...B, wall: 'brick'};
const baerle1: Build = (_w, _d, b) => {
  const y: P2 = [9.9, -5.4], a: P2 = [-2.4, -1.8], c: P2 = [-15.14, 3.42], z: P2 = [-12.3, 10.0], w = {w: 1.5}, o: O = {...BARE, k: con, heads: FLAT, foot: 4.1, gutter: 'coping', slope: flat(16.8), more: overhang(16.8, 1.2)};
  run(b, [
    [[y, a], F(fl([[3.5, 3.9]]), 4.5, [], {paint: [[0.4, 11.6]], col: 'dark', piers: true, shops: [S(0.6, 5.7, 'dark', 2.8), S(6.3, 11.3, 'dark', 2.8)]}, {k: con, heads: FLAT, foot: 3.2, gutter: 'coping', slope: flat(4.5), deep: 5})],
    [[a, c], F(S1, 16.8, [{t: 2.2, ...w, floors: [0, 1, 3]}, {t: 2.2, ...w, door: 2, wide: 3.6, floors: [2]}, {t: 11.4, ...w, floors: [0, 1, 3]}, {t: 11.4, ...w, door: 2, wide: 3.6, floors: [2]}, {t: 5.3, ...w, floors: [2, 3]}, {t: 8.4, ...w, floors: [2, 3]}, {t: 6.8, ...w, door: 0, wide: 3.6, floors: [0, 1]}], {paint: [[0.05, 13.7]], col: GREY, shops: [S(0.5, 3.9, GREY), S(6.6, 8.6, GREY), S(9.2, 13.2, GREY)], doors: doors(4.7, 1, 'dark', 1.0)}, o)],
    [[c, z], W => F(S1, 16.8, [1.55, 3.85, 6.05].map(t => ({t, ...w})), sh(W, 'R', GREY), o)],
    rear([1.0, 6.5], [-2.35, -1.6], S1, 16.8, [1.6, 4.2, 6.9], [], B, [1.6, 4.2]),
  ]);
  cornerBody(b, [a, c, z], 9, flat(16.8), con);
};
/** The tall white cornice with its pointed middle. */
const crown = (e: number, m: number): Piece => all(cornice(e, 0.9), p => p.slab([[m - 1.6, e], [m + 1.6, e], [m, e + 0.75]], -0.1, 0.3, TRIM));
const baerle3: Build = (_w, _d, b) => {
  const a: P2 = [-5.09, 21.55], z: P2 = [3.52, 42.05], m = along(a, z, 7.4), n = along(a, z, 14.6), S9 = fl([[5.0, 7.3], [9.0, 11.1]]), S13 = fl([[5.1, 7.3], [8.9, 11.0], [12.7, 14.5]]), S5 = fl([[4.8, 7.4], [8.7, 11.1]]), q: P2 = [16.5, 36.6];
  const stone = (W: number, g: Line['g']): Line => F(S5, 13.5, b3([W / 2 - 2.2, W / 2, W / 2 + 2.2], 1.25, 1, 0, 2.4).map(v => v.door === undefined ? v : {...v, floors: [0]}).concat(only([W / 2], 1.25, [1])), g, {k: BLACK, heads: same('white'), gutter: 'coping', foot: 4.0, more: all(cornice(13.5, 1.3), panel(W / 2 - 1.1, W / 2 + 1.1, 4.1, 12.1, TRIM, [[W / 2, 1.27]], [[4.4, 7.42], [8.68, 11.12]]), quoins([0.35, W - 0.35], 4.2, 12.1, TRIM)), r: [[tall(2.4), W / 2]], up: 1.2});
  const eleven: O = {k: R, heads: FLAT, gutter: 'coping', foot: 4.5, up: 1.4};
  run(b, [
    [[[-13.79, 0.79], [-10.76, 7.92]], F(fl([[4.5, 7.4], [8.6, 10.8], [12.4, 13.9]]), 15.0, b3([1.6, 3.85, 6.1], 1.35, 1, 0, 1.6).map(v => v.door === undefined ? v : {...v, floors: [0]}).concat(only([3.85], 1.35, [1, 2])), {paint: [[2.0, 5.8]], col: 'green', shops: [S(2.3, 5.5, 'green')]}, {k: BLACK, heads: FLAT, gutter: 'coping', foot: 3.9, more: crown(15.0, 3.85)})],
    [[[-10.76, 7.92], [-7.99, 14.79]], W => stone(W, sh(W, 'R', PAINT))],
    [[[-7.99, 14.79], a], W => { const l = stone(W, sh(W, 'L', PAINT)); return {...l, more: all(l.more!, awnings([W / 2], 6.0, 2.7, 'dark', 0.5, 0.9))}; }],
    [[a, m], W => F(S9, 13.4, b3([1.8, 3.8, 5.9], 1.25, 9), sh(W, 'N', 'dark'), {...eleven, more: cornice(13.4, 1.4), dormers: [1.8, 3.8, 5.9]})],
    [[m, n], W => F(S9, 13.4, b3([1.3, 3.5, 5.7], 1.25, 9), sh(W, 'R', 'dark'), {...eleven, more: all(cornice(13.4, 1.4), quoins([0.3, 2.4, 4.6, W - 0.35], 4.6, 12.0, TRIM)), dormers: [1.3, 3.5, 5.7]})],
    [[n, z], W => F(S13, 16.0, b3([1.5, 3.9, 6.2], 1.25, 9), sh(W, 'L', 'dark'), {...eleven, ...BARE, more: cornice(16.0, 1.3), r: [[lid(1.8, 1.6), 3.9]]})],
    [[z, q], F(S13, 16.0, b3([2.6, 5.4, 8.6, 11.4], 1.25, 9), {paint: [[0.05, 14.0]], col: 'stone', shops: [S(0.6, 5.6, 'stone'), S(8.4, 13.4, 'stone')], doors: doors(6.5, 1, 'dark', 1.0)}, {...eleven, ...BARE, more: cornice(16.0, 1.3)})],
  ]);
  cornerBody(b, [n, z, q], 7, tiled(16.0, 1.4), R);
};
const baerle15: Build = (_w, _d, b) => run(b, [[[[-9.43, 0.07], [-6.47, 7.09]], W => { const l = lit(W, [1.6, 3.8, 6.0], 2.0, [4.6, 7.2], 'dark', 7.8, b3([1.3, 3.8, 6.3], 1.3, 9), 2); return F(fl([[4.6, 7.2], [8.9, 11.2], [12.9, 14.7]]), 17.0, l.bays, {paint: [[0.05, W - 0.05]], col: 'dark', shops: [S(0.5, W - 1.7, 'dark', 3.0)], doors: doors(W - 1.4, 1, 'dark', 1.0)}, {heads: FLAT, foot: FOOT, gutter: 'coping', more: all(l.more, cornice(17.0, 1.5), juliet([1.3, 3.8, 6.3], 8.9, 1.5)), r: [[lid(1.6, 1.5), 3.8]]}); }]]);
const S19 = fl([[4.8, 7.0], [8.4, 10.5], [11.9, 13.8]]);
const baerle19: Build = (_w, _d, b) => {
  const a: P2 = [-6.43, -1.66], c: P2 = [-3.69, 4.88], z: P2 = [1.46, 2.7], o: O = {...BARE, heads: FLAT, gutter: 'coping', foot: 4.0};
  run(b, [
    [[a, c], W => F(S19, 15.0, [...b3([1.3, 5.7], 1.3, 9), ...only([3.5], 1.3, [0, 2]), ...only([3.5], 1.3, [1], {door: 1, wide: 2.3})], sh(W, 'N', PAINT), {...o, more: cornice(15.0, 0.9), r: [[tall(2.4), 3.5]]})],
    [[c, z], F(S19, 15.0, b3([2.2, 4.6], 1.1, 9), {paint: [[0.05, 3.6]], col: PAINT, shops: [S(0.4, 3.2, PAINT)], doors: doors(4.2, 1, 'dark', 0.95)}, {...o, more: cornice(15.0, 0.9)})],
  ]);
  cornerBody(b, [a, c, z], 8, tiled(15.0, 1.3), B);
};
/* 1890: one high storey over tall white shop fronts with chequered tiles. */
const S35 = fl([[4.15, 5.2], [7.3, 9.4]]), TILES: Piece = (p, W) => checks(1.0, W - 1.0, 5.75, 4, 'gold', TRIM)(p, W);
const chequered = (W: number, s: 'L' | 'R', leaf: Col = 'dark'): Line['g'] => ({paint: [[0.05, W - 0.05]], col: PAINT, shops: [S(s === 'L' ? 1.5 : 0.4, s === 'L' ? W - 0.4 : W - 1.5, PAINT, 3.2)], doors: doors(s === 'L' ? 0.3 : W - 1.2, 1, leaf, 0.9)});
const lights = (W: number, bays: Bay[]) => { const l = lit(W, [1, 2, 3, 4].map(i => W * i / 5), 0.95, [4.15, 5.2], PAINT, 5.7, bays, 1); return {bays: l.bays, more: all(l.more, TILES)}; };
const oriole = (m: number, s: 'L' | 'R'): House => W => F(S35, 11.0, lights(W, b3([m - 1.75, m, m + 1.8], 1.1, 9)).bays, chequered(W, s), {k: R, band: true, foot: FOOT, heads: HEADS, oriels: [white(m, 2.0, [1])], more: lights(W, []).more, r: [[tall(2.8), m]], up: 2.0, dormers: [m - 1.9, m + 1.9]});
const balconied = (m: number, t: number, s: 'L' | 'R'): House => W => F(S35, 11.0, lights(W, [{t: m, w: 2.1, door: 0, wide: 2.8}, {t, w: 1.15}]).bays, chequered(W, s), {k: R, band: true, foot: FOOT, heads: HEADS, more: lights(W, []).more, r: [[crow(3.6), m]], up: 2.0, dormers: [t]});
const baerle35: Build = (_w, _d, b) => {
  const s: P2 = [1.7, -7.8], c: P2 = [-13.66, -1.48], z: P2 = [-8.82, 10.13], S37 = fl([[6.0, 8.4]]), high = [1.4, 3.0, 4.6, 7.9, 9.5, 11.1];
  run(b, [
    [[s, c], F(fl([[4.2, 7.7]]), 8.9, [], {doors: doors(9.5, 2, 'dark', 1.0), windows: [win(5.0, 1.4, 0.9, 2.7)]}, {...BARE, k: GREYED, foot: 3.4, gutter: 'coping', slope: {eaves: 8.9, roof: 11.3, lean: 1.9}, more: p => { p.box(7.4, 13.8, 4.1, 8.0, 0, 0.3, TRIM); p.box(7.8, 13.4, 4.5, 7.6, 0, 0.33, 'blue'); }})],
    [[c, z], F(S37, 10.2, b3(high, 1.1, 9), {paint: [[5.1, 7.5]], col: 'dark', piers: true, shops: [S(5.25, 7.35, 'dark')], doors: doors(0.8, 1, 'dark', 0.9), windows: [win(3.2, 0.8, 1.3, 3.2), win(9.4, 0.8, 1.3, 3.2), win(11.3, 0.8, 1.3, 3.2)]}, {...BARE, foot: 5.2, gutter: 'coping', slope: {eaves: 10.2, roof: 11.3, lean: 1.9}, more: doorArch(6.3, 2.3, 3.0, 'stone'), r: [[steps(2.95, 0.42), 3.05], [steps(2.95, 0.42), 9.5]]})],
    [[[-8.61, 10.04], [-6.15, 15.86]], oriole(3.1, 'R')], [[[-6.36, 15.95], [-3.79, 21.5]], balconied(2.4, 5.0, 'R')], [[[-3.79, 21.5], [-1.29, 27.37]], balconied(4.1, 1.4, 'L')],
    [[[-1.29, 27.37], [0.99, 32.74]], oriole(3.0, 'R')], [[[0.99, 32.74], [3.05, 38.28]], balconied(2.4, 4.9, 'R')],
    rear([6.5, 3.7], [1.8, -7.6], S37, 9.6, [2.2, 4.8, 7.4, 10.0]),
  ]);
  cornerBody(b, [s, c, z], 12.4, {eaves: 8.9, roof: 11.3, lean: 1.9}, B);
};
const S53 = fl([[5.0, 7.0], [8.3, 10.2], [11.4, 13.3]]);
const baerle49: Build = (_w, _d, b) => {
  const s: P2 = [24.8, 38.0], c: P2 = [15.31, 42.06], d: P2 = [17.79, 48.22];
  run(b, [
    [[[-8.42, -0.82], [-5.86, 5.33]], W => { const l = oriole(3.3, 'R')(W); return l; }],
    [[[-5.86, 5.33], [-3.53, 10.96]], F(fl([[5.2, 7.4], [8.9, 11.2]]), 12.4, [{t: 0.95, w: 1.15}, {t: 3.9, w: 2.2, door: 0, wide: 3.0, floors: [0]}, {t: 3.9, w: 2.0, floors: [1]}], {paint: [[1.9, 6.0]], col: WOOD, shops: [S(2.2, 5.7, WOOD)], doors: doors(0.5, 1, 'red', 0.95)}, {...BARE, foot: 4.5, gutter: 'coping', more: doorArch(0.98, 1.2, 3.0, 'stone'), r: [[top([[2.85, 0.2], [2.7, 1.6], [2.0, 2.3], [0.4, 4.3], [0.35, 4.9], [0.05, 4.9]], [0.4, 2.2], {w: 1.7, n: 2, hoist: false}), 3.15]]})],
    [[s, c], F(S53, 14.4, [{t: 1.2, w: 1.0}, {t: 3.8, w: 1.3}, {t: 7.9, w: 2.2}], {paint: [[0.05, 10.3]], col: 'blue', shops: [S(6.4, 9.4, 'blue')], doors: doors(2.2, 1, WOOD, 0.95), windows: [win(0.95, 0.9, 1.3, 2.9), win(4.4, 1.2, 1.1, 2.9)]}, {...BARE, k: R, foot: 4.4, heads: same('white'), gutter: 'coping', slope: flat(14.4)})],
    [[c, d], W => F(S53, 14.4, [{t: 1.05, w: 1.2}, {t: 3.3, w: 1.9, door: 0, wide: 3.4, floors: [0, 1]}, {t: 3.3, w: 1.9, floors: [2]}, {t: 5.6, w: 1.2}], sh(W, 'R', 'blue'), {...BARE, k: R, foot: 4.4, heads: same('white'), gutter: 'coping', slope: flat(14.4), r: [[none, 3]]})],
    [[d, [22.32, 59.49]], F(fl([[5.3, 7.5], [8.8, 10.9], [11.9, 14.0]]), 15.9, [{t: 1.1, w: 1.0}, {t: 3.7, w: 0.95}, {t: 5.3, w: 0.95}, {t: 7.6, w: 1.1}, {t: 10.4, w: 2.2, door: 0, wide: 3.4}], {paint: [[1.3, 6.1]], col: PAINT, shops: [S(1.7, 5.7, PAINT)], doors: doors(7.1, 1, 'dark', 1.0), windows: [win(10.4, 2.3, 1.2, 3.4)]}, {foot: 4.5, heads: same('blocks'), gutter: 'coping', slope: flat(15.9), more: doorArch(7.6, 1.3, 3.1, TRIM), r: [[block(2.6, 1.5), 4.5]]})],
    [[[22.71, 59.34], [25.09, 65.08]], F(fl([[5.5, 7.7], [9.4, 11.4], [12.7, 14.4]]), 15.9, [{t: 0.75, w: 0.85}, {t: 2.95, w: 2.1, door: 1, wide: 3.0}, {t: 5.2, w: 1.0}], {doors: doors(4.7, 1, 'dark', 1.0), windows: [win(1.3, 1.4, 1.2, 3.4), win(3.2, 1.4, 1.2, 3.4)]}, {foot: 4.5, heads: same('blocks'), gutter: 'coping', slope: flat(15.9)})],
    rear([27.8, 43.5], [25.3, 37.5], S53, 14.4, [1.3, 3.4, 5.3], [], R),
    rear([36.1, 60.4], [29.25, 43.85], fl([[5.3, 7.5], [8.8, 10.9], [11.9, 14.0]]), 15.9, [1.5, 4.0, 6.8, 9.8, 12.6, 16.0], [4.0, 9.8, 15.2]),
    // The doctors' practice in the yard on the Moreelsestraat.
    shed([43.76, 45.92], [31.29, 42.36], 3.7, 4.9, () => ({doors: [...doors(4.0, 2, 'dark', 0.72), ...doors(10.0, 1, 'dark', 0.9)], windows: [win(2.6, 1.9, 0.4, 2.6), win(8.9, 1.6, 0.5, 2.6)]}), WB, true),
    [[[-3.53, 10.96], [7.2, 6.4]], F(fl([[5.2, 7.4], [8.9, 11.2]]), 12.4, [{t: 1.6, w: 1.9, door: 0, wide: 2.9, floors: [0]}, {t: 1.6, w: 1.9, floors: [1]}, {t: 4.1, w: 1.15}, {t: 6.2, w: 1.1}, {t: 8.3, w: 1.15, door: 1, floors: [1]}, {t: 10.7, w: 1.1}], {paint: [[0.05, 11.55]], col: 'green', shops: [S(0.4, 4.6, 'green'), S(6.6, 11.2, 'green')], doors: doors(5.1, 1, 'red', 1.0)}, {...BARE, foot: 4.5, heads: same('arch'), gutter: 'coping', oriels: [white(8.3, 1.8, [0])]})],
  ]);
  cornerBody(b, [s, c, d], 6.5, flat(14.4), R); cornerBody(b, [[-5.86, 5.33], [-3.53, 10.96], [7.2, 6.4]], 6.05, tiled(12.4, 1.4), B);
};
const S61 = fl([[5.5, 7.7], [8.8, 10.9], [12.2, 14.3]]);
const baerle61: Build = (_w, _d, b) => {
  const e: P2 = [-1.33, 17.48], f: P2 = [0.24, 21.98], g: P2 = [2.2, 22.9], z: P2 = [14.0, 18.6];
  const one = (W: number, k: Look, c: Col): Line => F(S61, 15.9, b3([W / 2 - 1.95, W / 2, W / 2 + 1.95], 1.2, 1, 0, 1.8), sh(W, 'N', c), {k, foot: 4.9, heads: same('arch'), up: 1.8, r: [[crow(3.2), W / 2]], dormers: [0.9, W - 0.9]});
  run(b, [
    [[[-8.63, 0.29], [-6.13, 6.09]], W => { const l = one(W, R, 'dark'); return {...l, more: awnings([W / 2], 5.4, 2.65, 'red', 0.5, 0.8)}; }], [[[-6.13, 6.09], [-3.75, 11.79]], W => one(W, B, 'dark')], [[[-3.75, 11.79], e], W => one(W, R, 'dark')],
    [[e, f], W => F(S61, 15.9, b3([1.2, 3.3], 1.2, 9), sh(W, 'N', GREY), {...BARE, k: R, foot: 4.9, up: 1.8, more: cornice(15.9, 0.5)})],
    [[f, g], F(S61, 15.9, [{t: 1.08, w: 1.0, door: 0, wide: 1.6}], {paint: [[0.05, 2.1]], col: GREY, doors: doors(0.6, 1, 'dark', 1.0)}, {...BARE, k: R, foot: 4.9, up: 1.8})],
    [[g, z], F(S61, 15.9, b3([6.9, 9.3, 11.3], 1.2, 9), {paint: [[0.05, 3.6]], col: GREY, shops: [S(0.4, 3.3, GREY)], windows: [4.9, 6.9, 9.2].map(t => win(t, 1.2, 1.1, 3.8)), doors: doors(10.7, 1, 'dark', 1.1)}, {...BARE, k: R, foot: 4.9, up: 1.8, more: all(cornice(15.9, 0.5), awnings([1.85], 3.0, 2.65, 'stone', 0.5, 0.9)), r: [[tall(1.8), 9.3]]})],
    rear([4.4, 1.5], [2.0, -4.3], S61, 15.9, [1.3], [4.0], R),
    rear([9.3, 12.9], [4.65, 1.5], S61, 15.9, [1.4, 4.0, 7.2, 10.4], [4.0, 9.6], R),
  ]);
  cornerBody(b, [e, f, g, z], 6, tiled(15.9, 1.8), R);
};
const S69 = fl([[5.2, 7.6], [8.9, 11.2], [12.4, 14.7]]);
const baerle69: Build = (_w, _d, b) => {
  const c: P2 = [-10.71, 0.8], y: P2 = [2.27, 31.7], d: P2 = [4.87, 37.87], s = along(c, [3.7, -4.3], 12.9), z = along(d, [18.9, 32.8], 12.5), o: O = {foot: 4.8, up: 2.3};
  const wide = (W: number, from: number, side: 'L' | 'R'): Line => F(S69, 16.0, b3([W / 2 - 2.1, W / 2, W / 2 + 2.1], 1.3, 1, from, 1.9), raised(W, side, 'dark', 2), {...o, ...BARE, r: [[(m, e) => ({top: {m, half: [[m - 0.12, e + 0.2], [0.05, e + 4.3]], w: 1.05, y: [e + 0.4, e + 2.0], barge: true, hoist: false, coping: TRIM}}), W / 2]]});
  const mid = (side: 'L' | 'R'): House => W => F(S69, 16.0, b3([W / 2 - 2.1, W / 2, W / 2 + 2.1], 1.25, 9), raised(W, side, 'dark', 2), {...o, oriels: [white(W / 2, 2.1, [0])], more: whiteBalcony(W / 2, 1.9, 8.35), r: [[timbered(3.9, 1.8, TRIM), W / 2]], dormers: [0.9, W - 0.9]});
  run(b, [
    [[s, c], F(S69, 16.0, [...only([7.1], 1.1, [0]), ...only([11.4], 1.1, [1])], {windows: [win(11.4, 1.1, 1.8, 4.0)]}, {...o, ...BARE, more: cornice(16.0, 0.5)})],
    [[c, [-8.12, 6.96]], W => wide(W, 0, 'R')], [[[-8.12, 6.96], [-5.52, 13.14]], mid('L')], [[[-5.52, 13.14], [-2.92, 19.32]], mid('R')], [[[-2.92, 19.32], [-0.33, 25.51]], mid('L')], [[[-0.33, 25.51], y], mid('R')],
    [[y, d], W => wide(W, 0, 'L')],
    [[d, z], F(S69, 16.0, [...only([0.95], 1.1, [1]), ...only([5.5], 1.1, [0])], {windows: [win(1.0, 1.1, 1.8, 4.0)]}, {...o, ...BARE, more: cornice(16.0, 0.5)})],
    rear([17.1, 33.3], [14.6, 27.3], S69, 16.0, [1.4], [4.2]),
    // The back over the gardens, seen from both side streets.
    rear([3.77, 2.4], [1.3, -3.4], S69, 16.0, [2.4], [2.4]), rear([11.6, 23.9], [4.3, 6.8], S69, 16.0, [1.6, 4.6, 7.4, 10.8, 13.8, 16.8], [4.6, 13.8]),
    wing([16.87, 26.06], [15.56, 23.09], S69, 16.0, 3.6), wing([7.61, 4.46], [6.36, 1.48], S69, 16.0, 4.6),
  ]);
  cornerBody(b, [s, c, [-8.12, 6.96]], 6.6, tiled(16.0, 2.3), B); cornerBody(b, [y, d, z], 6.6, tiled(16.0, 2.3), B);
};
const S81 = fl([[4.6, 6.9], [8.4, 10.4], [11.9, 13.2]]), S83 = fl([[5.1, 7.6], [9.0, 11.3]]), S89 = fl([[5.4, 7.6], [8.7, 10.8], [12.0, 14.1]]);
/** 1912: a round-topped gable over a wide window, and a door between narrow lights beside it. */
const round: Roof = top([[1.75, 0.2], [1.7, 1.6], [1.3, 2.3], [0.7, 2.65], [0.05, 2.75]], [0.5, 2.0], {w: 1.2, hoist: false, coping: TRIM});
const baerle81: Build = (_w, _d, b) => {
  const s: P2 = [7.6, -5.4], c: P2 = [-12.06, 1.69], d: P2 = [-10.06, 6.71], m = along(s, c, 8), n = along(s, c, 12.2), g: P2 = [6.94, 46.81], h: P2 = [9.39, 52.59], i: P2 = [10.6, 54.1], z: P2 = [21.1, 50.8], low = fl([[4.2, 6.8]]);
  const stepped = (left: boolean, col: Col): House => W => { const f = (t: number) => left ? t : W - t; return F(S83, 13.3, [{t: f(1.5), w: 1.15}, {t: f(3.3), w: 1.15}, {t: f(5.8), w: 1.2, door: 1}], sh(W, left ? 'R' : 'L', col), {k: R, foot: 4.6, gutter: 'coping', r: [[top([[1.6, 0.1], [1.6, 2.1], [1.2, 2.1], [1.2, 2.5], [0.05, 2.5]], [0.3, 1.9], {w: 1.2, hoist: false}), f(left ? 2.5 : 1.9)]], up: 1.6, dormers: [f(left ? 5.7 : 4.9)]}); };
  const nine = (col: Col, leaf: Col = 'dark'): House => W => F(S89, 15.9, [{t: 1.6, w: 1.7}, {t: 5.2, w: 1.15, side: 1.35, floors: [0]}, {t: 5.2, w: 1.15, side: 1.35, door: 1, wide: 1.9, floors: [1, 2]}], sh(W, 'R', col, leaf), {foot: 4.8, heads: FLAT, more: cornice(15.9, 0.5), r: [[round, 1.8]], up: 1.2, dormers: [5.2]});
  run(b, [
    [[s, m], F(low, 8.1, b3([2.6, 4.4, 6.1], 1.1, 9), {doors: doors(0.6, 1, WOOD, 0.95), windows: [2.6, 4.4, 6.1].map(t => win(t, 1.1, 1.1, 3.1))}, {foot: 3.7, gutter: 'coping', slope: flat(8.1), deep: 6})],
    [[m, n], F(fl([[4.2, 6.8], [8.3, 10.4]]), 12.2, [{t: 0.9, w: 1.3}, ...only([3.2], 1.0, [0])], {windows: [win(0.8, 1.1, 1.1, 3.1), win(2.4, 1.0, 1.1, 3.1)]}, {foot: 3.7, gutter: 'coping', deep: 6})],
    [[n, c], F(S81, 14.1, [...only([2.0], 1.7, [1]), ...only([2.0], 0.8, [2]), ...only([6.4], 1.6, [0]), ...only([6.4], 0.8, [2])], {paint: [[0.2, 8.6]], col: WOOD, shops: [S(0.5, 8.2, WOOD)]}, {...BARE, foot: 4.0, gutter: 'coping', slope: flat(14.1), r: [[none, 1]]})],
    [[c, d], W => F(S81, 14.1, [{t: 0.95, w: 1.05, floors: [0, 2]}, {t: 0.95, w: 1.05, door: 1, floors: [1]}, ...b3([2.7, 4.4], 1.15, 9)], sh(W, 'N', WOOD), {...BARE, foot: 4.0, gutter: 'coping', slope: flat(14.1)})],
    [[d, [-7.34, 13.13]], stepped(true, PAINT)], [[[-7.34, 13.13], [-4.76, 19.22]], stepped(false, 'dark')], [[[-4.76, 19.22], [-2.06, 25.59]], stepped(false, GREY)],
    [[[-2.06, 25.59], [0.93, 32.64]], nine('red')], [[[0.93, 32.64], [3.9, 39.63]], nine('dark', 'red')], [[[3.9, 39.63], g], nine('dark')],
    [[g, h], F(S89, 15.9, [{t: 1.55, w: 1.7}, {t: 4.7, w: 1.2}], {paint: [[3.0, 6.2]], col: GREY, shops: [S(3.3, 5.9, GREY)], doors: doors(0.75, 2, WOOD, 0.85)}, {...BARE, foot: 4.8, heads: FLAT, more: all(cornice(15.9, 0.5), doorArch(1.6, 2.0, 2.9, 'stone')), r: [[round, 1.8]], up: 1.2, dormers: [4.7]})],
    [[h, i], F(S89, 15.9, only([0.97], 1.0, [2], {door: 2, wide: 1.5}), {paint: [[0.05, 1.85]], col: PAINT, doors: doors(0.5, 1, 'dark', 0.95)}, {...BARE, foot: 4.8, heads: FLAT, up: 1.2, oriels: [white(0.97, 1.7, [0, 1], 0.5)]})],
    [[i, z], F(S89, 15.9, b3([6.6, 9.0], 1.2, 9), {paint: [[0.3, 4.9]], col: PAINT, shops: [S(0.7, 4.5, PAINT)], windows: [win(6.7, 1.2, 1.2, 3.3), win(9.1, 1.2, 1.2, 3.3)]}, {...BARE, foot: 4.8, heads: FLAT, more: all(cornice(15.9, 0.5), awnings([2.6], 4.2, 2.6, 'dark', 0.55, 0.9)), up: 1.2, r: [[none, 2]]})],
  ]);
  cornerBody(b, [n, c, d], 5, flat(14.1), B); cornerBody(b, [g, h, i, z], 5, tiled(15.9, 1.2), B);
};
const baerle97: Build = (_w, _d, b) => {
  const s: P2 = [9.63, -6.83], c: P2 = [-5.89, -1.93], d: P2 = [-4.13, 5.16], e: P2 = [-0.61, 13.5], f: P2 = [2.85, 21.71], g: P2 = [5.04, 27.36], h: P2 = [6.7, 28.0], i: P2 = [16.8, 26.5], z: P2 = [26.8, 37.4];
  const cafe = (ts: number[], up: number[]): House => W => F(S164, E164, [...ts.map((t): Bay => ({t, w: 1.05, floors: [0, 1, 2]})), ...up.map(t => mids(t, [3]))], {paint: [[0.05, W - 0.05]], col: PAINT, shops: [S(0.4, W / 2 - 0.25, PAINT, 3.0), S(W / 2 + 0.25, W - 0.4, PAINT, 3.0)]}, {...O164, more: canopy(), deep: 5});
  run(b, [
    [[s, c], W => F(S164, E164, [pair(2.4), ...[7.2, 8.7, 10.1, 13.3, 15.0].map((t): Bay => ({t, w: 1.0}))], {paint: [[6.4, W - 0.05]], col: PAINT, shops: [S(6.9, 11.2, PAINT), S(11.7, W - 0.7, PAINT)], windows: [win(2.6, 1.9, 1.0, 3.0)], doors: doors(5.0, 1, WOOD, 0.95)}, {...O164, ...BARE, more: all(canopy(), decks(6.6, W, ys))})],
    [[c, d], W => F(S164, E164, [1.6, 3.2, 4.9].map((t): Bay => ({t, w: 1.05})), {paint: [[0.05, 5.7]], col: PAINT, shops: [S(2.4, 5.4, PAINT)], doors: doors(1.0, 1, 'red', 1.0)}, {...O164, ...BARE, more: all(canopy(), decks(0, Math.min(W, 5.8), ys))})],
    [[d, e], plainBlock([1.6, 4.4, 7.4], {doors: doors(0.95, 1, WOOD, 1.1), windows: [win(4.4, 1.9, 1.3, 3.0), win(7.4, 1.9, 1.3, 3.0)]}, 1.5)],
    [[e, f], plainBlock([1.6, 4.6, 7.6], {paint: [[0.3, 6.5]], col: PAINT, shops: [S(0.7, 3.2, PAINT), S(3.7, 6.2, PAINT)], doors: doors(7.2, 1, WOOD, 1.1)}, 7.75)],
    [[f, g], W => F(S164, E164, [small(1.6), pair(4.0)], sh(W, 'L', PAINT), {...O164, ...BARE, more: all(canopy(), decks(2.7, W, ys))})],
    [[g, h], W => F(S164, E164, [{t: W / 2, w: 1.0}], {paint: [[0.05, W - 0.05]], col: PAINT, doors: doors(W / 2 - 0.5, 1, 'dark', 1.0)}, {...O164, ...BARE, more: all(canopy(), decks(0, W, ys))})],
    [[h, i], cafe([1.2, 2.8, 5.3, 6.9, 9.0], [2.0, 6.2])], [[i, z], cafe([1.1, 2.8, 4.3, 6.4, 7.9, 10.7, 12.3, 13.9], [1.6, 5.2, 9.0, 12.5])],
    [[[27.3, 37.55], [31.35, 33.75]], F(S164, E164, [pair(1.5), small(4.0)], {paint: [[0.05, 2.9]], col: PAINT, shops: [S(0.4, 2.6, PAINT)], doors: doors(3.3, 1, WOOD, 0.95)}, {...O164, ...BARE, more: all(canopy(), decks(0, 2.4, ys))})],
  ]);
  cornerBody(b, [s, c, d], 7, flat(E164), B); cornerBody(b, [f, g, h], 4, flat(E164), B);
};
export const BAERLE: Record<string, Build> = {'vba-2-12': baerle2, 'vba-20': baerle20, 'vba-52-54': baerle52, 'vba-90': baerle90, 'vba-102-110': baerle102, 'vba-112-118': baerle112, 'vba-120-134': baerle120, 'vba-136-146': baerle136, 'vba-148-162': baerle148, 'vba-164-172': baerle164, 'vba-1': baerle1, 'vba-3-13': baerle3, 'vba-15': baerle15, 'vba-19': baerle19, 'vba-35-47': baerle35, 'vba-49-59': baerle49, 'vba-61-67': baerle61, 'vba-69-79': baerle69, 'vba-81-95': baerle81, 'vba-97-103': baerle97};
