/**
 * Overtoom 219 to 325, the odd side along the entrance of the Vondelpark (1878 to 1939): one line per house in the words of amsterdam-1910-row.ts.
 * Nos. 249 and 253, 307-311, 313-315, 319-321 and 323-325 each repeat or mirror one front. The gate lodge of the park (nos. 243-245) is not in here.
 *
 * Sizes were read off rectified panoramas of 2019-01 to 2025-07 (Gemeente Amsterdam, CC BY 4.0). Trees hide the upper floors of nos. 257-259 in
 * summer; those were read in the winter of 2019 and 2023.
 */
import type {BuildingTools} from './cultural-builders';
import {archRing, rect, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {BRICK, doors, shop, STONE, TERRA, TRIM, win, WOOD, type Bay, type Head} from './amsterdam-1910-row';
import {all, at, balustrade, basement, cornice, course, loose, portal, storeys, stripes, surrounds, type Line, type Piece} from './amsterdam-1870-row';
import {bay, cornerBody} from './amsterdam-1930-row';
import {hoist, roundHoist, stoop} from './overtoom-200-builder';
import {keys} from './overtoom-5-builder';

const STREET = 'Overtoom', BROWN: Look = {...BRICK, arch: 'brick'}, RED: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, DARK: Look = {...BRICK, wall: 'sandstone', arch: 'sandstone'}, WHITE: Look = {...BRICK, wall: TRIM, arch: TRIM, trim: TRIM, sill: TRIM}, BLACK: Look = {...BRICK, wall: 'blue', arch: 'blue'};
const FLAT: Head[] = ['flat', 'flat', 'flat', 'flat'], ARCH: Head[] = ['arch', 'arch', 'arch', 'arch'];
const roof = (e: number, up = 1.6, lean = 1.2): Slope => ({eaves: e, roof: e + up, lean});
const on = (i: number[], bays: Bay[]): Bay[] => bays.map(c => ({...c, floors: i}));
const dk = (t0: number, n = 1, w = 0.85) => doors(t0, n, 'dark', w);
const base = (W: number, col: typeof TRIM, g: Line['g']): Line['g'] => ({paint: [[0, W]], col, ...g});

export function buildOve219Row(_w: number, _d: number, b: BuildingTools) {
  const e = 10.4, slope = roof(e, 1.2, 0.8), T3 = [1.45, 3.57, 5.65];
  cornerBody(b, [[2.26, -0.99], [-0.27, -7.62], [-5.22, -5.5]], 6, slope, WHITE);
  loose(b, STREET, [[[2.26, -0.99], [-0.27, -7.62]], [[-0.27, -7.62], [-5.22, -5.5]], [[-5.22, -5.5], [-9.47, -3.67]], [[-9.47, -3.67], [-16.00, -0.67]], [[-16.00, -0.67], [-19.90, 0.94]], [[-19.90, 0.94], [-23.82, 2.52]]], [
    // no. 219 (1939): white plaster, its side wall painted over blue
    {k: {...WHITE, wall: 'copper'}, S: storeys([4.0, 6.8], [5.7, 8.5]), e, slope, ends: [0, 0.6], bare: true, foot: 3.4, heads: FLAT, bays: at([0.95], 1.05), more: cornice(e, 0.35, 0), g: {street: 'Anna van den Vondelstraat'}},
    {k: WHITE, S: storeys([3.95, 6.85], [5.95, 8.9]), e, slope, ends: [0.6, 0], bare: true, foot: 3.5, heads: FLAT, bays: at([1.55, 3.8], 1.15), more: all(cornice(e, 0.35, 0), hoist(2.7, e, 1.6, 0.95)), g: base(5.39, STONE, {shops: [shop(1.3, 4.0, STONE, 0.6, 2.7, 0.3)], doors: [...dk(0.35, 1, 0.8), ...dk(4.3, 1, 0.8)]})},
    {k: BROWN, S: storeys([4.95, 8.0], [7.0, 10.05]), e: 11.7, slope: roof(11.7, 1.1, 0.7), foot: 4.4, heads: ARCH, bays: at([0.92, 2.35, 3.78], 0.98), more: all(cornice(11.7, 0.95, 0), hoist(2.35, 11.7, 1.5, 0.95), p => { for (const y of [7.0, 10.05]) for (const t of [0.92, 2.35, 3.78]) p.box(t - 0.1, t + 0.1, y + 0.16, y + 0.42, 0, 0.06, TRIM); }), g: base(4.63, STONE, {windows: [win(0.92, 1.05, 1.0, 3.4), win(2.45, 1.05, 1.0, 3.4)], doors: dk(3.4, 1, 0.9)})},
    // no. 223: a scrolled white hoist dormer over three wide windows
    {k: BROWN, S: storeys([5.05, 8.2], [7.3, 10.5]), e: 12.1, slope: roof(12.1, 0.9, 1.4), foot: 4.6, heads: ARCH, bays: at(T3, 1.3), more: all(cornice(12.1, 1.2, 0), hoist(3.57, 12.1, 1.9, 1.2), p => { for (const s of [-1, 1]) p.slab([[3.57 + s * 0.6, 12.15], [3.57 + s * 1.7, 12.15], [3.57 + s * 1.15, 12.6], [3.57 + s * 0.6, 13.6]], 0, 0.14, TRIM); for (const y of [7.3, 10.5]) for (const t of T3) p.box(t - 0.1, t + 0.1, y + 0.16, y + 0.45, 0, 0.06, TRIM); }, course([4.7], STONE, 0.14, 0.05)), g: {windows: [win(T3[0], 1.3, 1.5, 3.9), win(T3[1], 1.3, 1.5, 3.9)], doors: dk(4.9, 2, 0.85)}, doorTop: 3.7},
    // nos. 225 and 227: one front twice, the second painted black
    {k: BROWN, S: storeys([5.8, 8.8], [8.0, 11.1]), e: 12.9, slope: roof(12.9, 0.35, 1.2), foot: 5.2, heads: ARCH, bays: at([1.13, 2.97], 1.3), more: all(cornice(12.9, 1.3, 1.1), keys([1.13, 2.97], [8.0, 11.1], 1.3), stoop(0.75, 0.85, 1.2, 4.5)), g: base(4.22, TRIM, {windows: [win(2.7, 1.3, 2.3, 4.6)]})},
    {k: BLACK, S: storeys([5.8, 8.8], [8.0, 11.1]), e: 12.9, slope: roof(12.9, 0.35, 1.2), foot: 5.2, heads: ARCH, bays: at([1.13, 2.97], 1.3), more: all(cornice(12.9, 1.3, 1.1), keys([1.13, 2.97], [8.0, 11.1], 1.3), course([5.15], TRIM, 0.16, 0.1)), g: {shops: [shop(0.4, 2.6, TRIM, 0.7, 3.6, 0.6)], doors: dk(3.0, 1, 0.9)}, doorTop: 3.6},
  ]);
  // behind it on the side street: a wall painted all over, and a brick gate house with a carved gable
  loose(b, STREET, [[[4.10, 3.55], [2.26, -0.99]], [[5.45, 6.60], [4.10, 3.55]]], [
    {k: {...WHITE, wall: 'copper'}, S: [], e: 5.2, slope: roof(5.2, 0.05, 0.4), foot: 4.8, gutter: 'coping', bays: [], deep: 4.5, more: p => { for (const [t0, t1, y0, y1, c] of [[0.3, 2.3, 0.7, 2.3, TRIM], [2.6, 4.4, 0.9, 2.0, TERRA], [1.2, 3.2, 2.9, 3.9, TRIM]] as const) p.slab([[t0, y0 + 0.2], [t0 + 0.3, y0], [t1, y0 + 0.1], [t1 - 0.1, y1], [t0 + 0.2, y1 - 0.1]], 0, 0.015, c); }, g: {street: 'Anna van den Vondelstraat'}},
    {k: RED, S: [], e: 4.2, slope: roof(4.2, 1.3, 1.6), foot: 3.6, gutter: 'coping', bays: [], deep: 3.5, tops: [{m: 1.67, half: [[1.62, 4.3], [0.05, 5.7]], w: 0.5, n: 0, y: [4.4, 5], hoist: false, coping: 'green'}], more: portal(1.67, 2.1, 3.0, 'green', true), g: {street: 'Anna van den Vondelstraat', doors: doors(0.67, 2, 'dark', 0.96)}, doorTop: 2.9},
  ]);
}

/* Nos. 249-253 (1885): red brown brick banded in white all over, stone door cases, a gable at each end of the three. */
const bands = (T: number[], w: number): Piece => all(stripes(T, [2.5, 3.4, 4.3, 7.0, 8.0, 10.7, 11.6], w), course([5.75, 9.45, 12.7], TRIM, 0.24, 0.12), course([9.15, 13.05], TRIM, 0.12, 0.06));
function gabled(W: number, extra: Partial<Line> = {}): Line {
  const m = W / 2, T = [m - 2.15, m, m + 2.15];
  return {k: RED, S: storeys([6.35, 10.0], [8.35, 12.0]), e: 13.2, slope: roof(13.2, 2.4, 1.8), foot: 5.4, heads: ARCH, gutter: 'coping', bays: [{t: T[0], w: 1.1}, {t: m, w: 1.9}, {t: T[2], w: 1.1}], tops: [{m, half: [[W / 2, 13.3], [W / 2, 13.7], [0.45, 17.2], [0.45, 17.9]], w: 1.0, y: [13.1, 15.0], hoist: false, coping: TRIM}],
    more: all(bands(T, 1.35), keys([T[0], T[2]], [8.35, 12.0], 1.1), stripes([m], [13.9, 14.7], 1.2), p => { p.box(m - 0.14, m + 0.14, 15.8, 16.9, 0, 0.2, STONE); }, portal(T[0] - 0.15, 1.0, 4.45, TRIM, true), portal(T[2] + 0.15, 1.0, 4.45, TRIM, true)), g: {windows: [win(m, 1.9, 2.0, 4.6)], doors: [...dk(T[0] - 0.6, 1, 0.9), ...dk(T[2] - 0.3, 1, 0.9)]}, doorTop: 4.3, ...extra};
}

export function buildOve237Row(_w: number, _d: number, b: BuildingTools) {
  const white = {...WHITE, arch: 'white' as const}, eC = 13.5, sC = roof(eC, 0.35, 1.2), SC = storeys([5.1, 8.0, 10.9], [7.0, 10.0, 12.7]), T9 = [0.95, 2.48, 4.0];
  cornerBody(b, [[-59.3, 26.6], [-63.8, 14.2], [-67.8, 15.8]], 6, sC, WHITE); cornerBody(b, [[-48.88, 8.63], [-54.55, 10.66], [-49.8, 23.8]], 7, roof(13.2, 2.4, 1.8), RED);
  loose(b, STREET, [[[-1.35, -10.69], [-5.76, -8.86]], [[-5.76, -8.86], [-10.17, -7.02]], [[-31.12, 2.0], [-37.54, 4.19]], [[-37.54, 4.19], [-43.84, 6.72]], [[-43.84, 6.72], [-48.88, 8.63]], [[-48.88, 8.63], [-54.55, 10.66]], [[-54.55, 10.66], [-49.8, 23.8]], [[-59.3, 26.6], [-63.8, 14.2]], [[-63.8, 14.2], [-67.8, 15.8]], [[-67.8, 15.72], [-72.70, 17.54]], [[-72.74, 17.58], [-77.36, 19.33]], [[-77.36, 19.33], [-81.24, 20.71]], [[-55.79, 36.90], [-59.30, 26.61]]], [
    // nos. 237 and 239 (1878)
    {k: WHITE, S: storeys([4.6, 7.3], [6.4, 9.2]), e: 9.9, slope: roof(9.9, 1.2, 1.3), foot: 4.0, heads: FLAT, bays: [...on([0], at([0.9, 2.38, 3.85], 1.05)), ...on([1], at([1.6, 3.15], 1.1))], more: all(cornice(9.9, 0.25, 0), hoist(2.38, 9.9, 1.2, 0.9)), g: base(4.77, TRIM, {windows: [win(3.5, 1.8, 0.75, 3.6)], doors: dk(0.5, 2, 0.8)}), doorTop: 3.5},
    {k: BROWN, S: storeys([4.6], [6.4]), e: 7.9, slope: roof(7.9, 1.1, 1.1), foot: 4.1, heads: FLAT, bays: at([0.95, 2.38, 3.8], 1.05), more: all(cornice(7.9, 0.9, 0.8), hoist(2.38, 7.9, 1.3, 0.95)), g: base(4.78, TRIM, {shops: [shop(0.35, 3.5, TRIM, 0.5, 3.1, 0.6)], doors: dk(3.75, 1, 0.8)})},
    // no. 247 (1901)
    {k: BROWN, S: storeys([3.95], [6.3]), e: 7.7, slope: roof(7.7, 1.6, 1.2), foot: 3.6, heads: FLAT, bays: at([1.3, 3.35, 5.4], 1.4), more: all(cornice(7.7, 0.75, 0), hoist(3.35, 7.7, 1.6, 1.25), portal(5.4, 1.1, 3.2)), g: {windows: [win(1.3, 1.4, 0.9, 3.2), win(3.35, 1.4, 0.9, 3.2)], doors: dk(4.9, 1, 1.0)}, doorTop: 3.0},
    gabled(6.79),
    {k: RED, S: storeys([7.15, 10.8], [9.1, 12.75]), e: 14.0, slope: roof(14, 1.6, 1.0), foot: 5.4, heads: ARCH, bays: at([0.8, 2.5, 4.2], 1.15), more: all(cornice(14, 0.5, 0.45), hoist(2.5, 14, 1.9, 1.15), bands([0.8, 2.5, 4.2], 1.3), portal(4.3, 0.95, 4.5, TRIM, true)), g: {windows: [win(0.85, 1.1, 2.9, 5.2), win(2.45, 1.1, 2.9, 5.2)], doors: dk(3.85, 1, 0.9)}, doorTop: 4.35},
    gabled(6.02, {ends: [0, 1.8], bare: true}),
    {k: RED, S: storeys([6.35, 10.0], [8.35, 12.0]), e: 13.2, slope: roof(13.2, 2.4, 1.8), ends: [1.8, 0], bare: true, foot: 5.4, heads: ARCH, gutter: 'coping', bays: [{t: 8.4, w: 1.3}, {t: 12.2, w: 1.9}], more: all(bands([8.4, 12.2], 1.6), keys([8.4], [8.35, 12.0], 1.3)), g: {street: 'Gerard Brandtstraat', windows: [win(8.4, 1.3, 2.0, 4.8), win(12.2, 1.9, 2.0, 4.8)]}},
    // no. 255 (1882): white plaster, square bays round the corner
    {k: white, S: SC, e: eC, slope: sC, ends: [0, 0.6], bare: true, foot: 4.6, heads: FLAT, bays: [{t: 6.6, w: 1.1}, {t: 8.0, w: 0.55}], more: all(cornice(eC, 0.4, 0), course([7.6, 10.5], TERRA, 0.14, 0.05), bay(b, WHITE, [[10.9, 0], [10.9, 0.5], [13.19, 0.5], [13.19, 0]], SC.map(s => [s.sill, s.head]), 4.6, 13.0, {lid: 0.2})), g: {street: 'Gerard Brandtstraat', paint: [[0, 13.19]], col: 'dark', shops: [shop(9.4, 12.9, 'dark', 0.8, 3.3, 0.5)], windows: [win(2.2, 1.6, 1.8, 4.2)], doors: dk(7.0, 1, 0.9)}},
    {k: white, S: SC, e: eC, slope: sC, ends: [0.6, 0], bare: true, foot: 4.6, heads: FLAT, bays: at([3.0], 1.5), more: all(cornice(eC, 0.4, 0), bay(b, WHITE, [[0, 0], [0, 0.5], [1.5, 0.5], [1.9, 0]], SC.map(s => [s.sill, s.head]), 4.6, 13.0, {lid: 0.2})), g: base(4.31, TRIM, {shops: [shop(0.5, 3.9, TRIM, 0.6, 3.3, 0.6)]})},
    // nos. 257 to 261
    {k: BROWN, S: storeys([4.95], [6.75]), e: 7.6, slope: roof(7.6, 1.4, 1.3), foot: 4.3, heads: ARCH, bays: at([1.45, 3.5], 1.25), more: all(cornice(7.6, 0.6, 0), balustrade(0.1, 5.1, 7.65, 0.7), roundHoist(2.6, 7.7, 1.8, 1.1)), g: base(5.22, 'dark', {shops: [shop(0.4, 3.8, 'dark', 0.6, 3.1, 0.6)], doors: dk(4.1, 1, 0.85)})},
    {k: BROWN, S: storeys([5.0, 8.1], [7.0, 10.0]), e: 11.75, slope: roof(11.75, 1.1, 1.1), foot: 4.4, heads: FLAT, bays: at(T9, 1.1), more: all(cornice(11.75, 1.15, 0), hoist(2.48, 11.75, 1.7, 1.05)), g: base(4.94, 'dark', {shops: [shop(1.25, 3.75, TRIM, 0.9, 3.4, 0.5)], doors: [...dk(0.25, 1, 0.8), ...dk(3.95, 1, 0.8)]})},
    {k: DARK, S: storeys([5.6, 8.65, 11.75, 14.8], [7.4, 10.5, 13.55, 16.1]), e: 16.6, slope: roof(16.6, 1.9, 1.9), foot: 4.7, heads: FLAT, gutter: 'coping', bays: [{t: 2.06, w: 1.85, floors: [3]}], tops: [{m: 2.06, half: [[2.0, 16.7], [2.0, 16.9], [0.12, 19.0]], n: 0, y: [17, 18], hoist: false, coping: 'dark'}], more: all(...[5.6, 8.65, 11.75].map(y => bay(b, WHITE, [[0.75, 0], [1.2, 0.6], [2.9, 0.6], [3.37, 0]], [[y, y + 1.75]], y - 0.35, y + 2.15)), course([4.45], TRIM, 0.14, 0.4)), g: base(4.12, 'dark', {shops: [shop(0.4, 2.4, 'dark', 0.5, 3.0, 0.6)], doors: doors(2.8, 1, 'red', 0.95)})},
    // the low black shed behind no. 255
    {k: BLACK, S: [], e: 3.0, slope: roof(3.0, 0.15, 0.4), foot: 2.8, gutter: 'coping', bays: [], deep: 6, more: p => p.box(0, 10.87, 2.75, 3.0, 0, 0.08, TRIM), g: {street: 'Gerard Brandtstraat', windows: [win(2.3, 1.4, 0.9, 2.2)], doors: dk(7.4, 1, 0.9)}},
  ]);
}

/* Nos. 307-311 (1890): three brown fronts in one line under a deep white cornice. */
function trio(W: number, T: number[], door: number): Line {
  const e = 12.8, g = T.filter((_, i) => i !== door);
  return {k: BROWN, S: storeys([5.5, 8.75], [7.7, 10.9]), e, slope: roof(e, 1.3, 0.8), foot: 4.8, heads: ARCH, bays: at(T, 1.15), more: all(cornice(e, 1.3, 1.4), hoist(T[1], e, 1.75, 1.15), course([4.95], STONE, 0.12, 0.05)), g: {windows: g.map(t => win(t, 1.1, 1.8, 4.15)), doors: dk(T[door] - 0.5, 1, 1.0)}, doorTop: 3.9};
}
/* Nos. 313 and 315 (1890): a raised ground floor over a white shop in the basement. */
function raised(W: number, T: number[], door: number): Line {
  const e = 9.95, g = T.filter((_, i) => i !== door), a = Math.min(...g) - 0.75, z = Math.max(...g) + 0.75;
  return {k: {...BROWN, roof: TERRA}, S: storeys([6.4], [8.65]), e, slope: roof(e, 1.4, 1.2), foot: 5.9, heads: ARCH, bays: at(T, 1.05), more: all(cornice(e, 0.75, 0), roundHoist(W / 2, e, 1.5, 0.95), stoop(T[door], 1.05, 2.0, 5.3), p => { p.box(a, z, 2.75, 2.95, 0, 0.35, TRIM); p.slab(rect(a, z, 0.3, 2.75), 0, 0.05, TRIM, [rect(a + 0.3, z - 0.3, 0.3, 2.7)]); }), g: {windows: g.map(t => win(t, 1.05, 3.2, 5.4)), shops: [shop(a + 0.35, z - 0.35, TRIM, 0.35, 2.6, 0.1)]}};
}
/* Nos. 319 and 321 (1887): black brick over a wooden front with garage doors. */
function sheds(W: number, T: number[]): Line {
  const e = 7.35;
  return {k: {...BLACK, roof: TERRA}, S: storeys([3.85], [5.8]), e, slope: roof(e, 1.7, 2.0), foot: 3.6, heads: FLAT, gutter: 'arcade', bays: at(T, 1.3), g: base(W, WOOD, {shops: [shop(1.5, W - 0.4, WOOD, 0.5, 2.6, 0.5)], doors: doors(0.35, 1, WOOD, 0.95)})};
}
/* Nos. 323 and 325 (1882): red brick between white bands, a tall white front door over the basement. */
function banded(W: number, left: boolean): Line {
  const m = W / 2, T = [m - 1.8, m, m + 1.8], d = left ? T[0] : T[2], g = left ? [T[1], T[2]] : [T[0], T[1]], e = 13.6;
  return {k: RED, S: storeys([6.4, 9.95], [8.75, 11.9]), e, slope: roof(e, 1.4, 1.1), foot: 5.6, heads: ARCH, bays: [{t: T[0], w: 1.2}, {t: m, w: 1.25, door: 0, wide: 1.9, floors: [0]}, {t: m, w: 1.25, floors: [1]}, {t: T[2], w: 1.2}], more: all(cornice(e, 1.0, 0.9), roundHoist(m, e, 1.9, 1.25), stripes(T, [2.9, 4.0, 7.0, 8.1, 10.4, 11.4], 1.4), course([5.55, 9.35], TRIM, 0.2, 0.1), keys(T, [11.9], 1.2), surrounds([d], {sill: 0.4, head: 4.8}, 1.0), basement(g, 1.1, 0.8, 1.7)), g: {windows: g.map(t => win(t, 1.25, 2.7, 5.0)), doors: doors(d - 0.5, 1, TRIM, 1.0)}, doorTop: 4.7};
}

export function buildOve305Row(_w: number, _d: number, b: BuildingTools) {
  const e = 13.6;
  cornerBody(b, [[-47.34, 5.63], [-53.0, 7.56], [-49.0, 19.5]], 7, roof(e, 1.4, 1.1), WHITE);
  loose(b, STREET, [[[-0.55, -10.23], [-5.41, -8.55]], [[-5.41, -8.55], [-10.91, -6.68]], [[-10.91, -6.68], [-16.41, -4.80]], [[-16.41, -4.80], [-21.72, -2.99]], [[-21.72, -2.99], [-25.99, -1.56]], [[-25.99, -1.56], [-30.48, -0.04]], [[-30.48, -0.04], [-33.58, 1.00]], [[-33.58, 1.00], [-37.83, 2.42]], [[-37.83, 2.42], [-41.85, 3.75]], [[-41.85, 3.75], [-47.34, 5.63]], [[-47.34, 5.63], [-53.0, 7.56]], [[-53.0, 7.56], [-49.0, 19.5]]], [
    {k: BROWN, S: storeys([5.4, 8.6], [7.4, 10.6]), e: 13.1, slope: roof(13.1, 0.35, 1.2), foot: 4.4, heads: ARCH, bays: at([1.2, 2.7, 4.2], 1.1), more: all(cornice(13.1, 0.9, 1.2), p => { p.box(0.4, 4.9, 3.1, 3.3, 0, 0.5, TRIM); }), g: base(5.14, STONE, {shops: [shop(0.7, 2.9, STONE, 0.4, 2.8, 0.1)], doors: dk(3.2, 2, 0.8)})},
    trio(5.81, [1.28, 2.95, 4.65], 2), trio(5.81, [1.28, 3.1, 4.75], 0), trio(5.61, [1.28, 2.9, 4.5], 2), raised(4.5, [0.8, 2.15, 3.55], 2), raised(4.74, [0.95, 2.45, 3.85], 0),
    // no. 317 (1890): the narrowest, with red window frames
    {k: BROWN, S: storeys([3.95], [5.75]), e: 7.2, slope: roof(7.2, 1.1, 0.9), foot: 3.4, heads: FLAT, bays: at([0.85, 2.35], 1.05), more: all(cornice(7.2, 0.25, 0), hoist(1.6, 7.2, 1.2, 0.85), p => { for (const t of [0.85, 2.35]) { p.box(t - 0.62, t + 0.62, 5.75, 5.85, 0, 0.05, TERRA); for (const s of [-1, 1]) p.box(t + s * 0.6 - 0.05, t + s * 0.6 + 0.05, 3.9, 5.85, 0, 0.05, TERRA); } }), g: {windows: [win(0.95, 1.1, 1.0, 2.7)], doors: doors(1.95, 1, 'red', 0.95)}},
    sheds(4.48, [1.4, 3.3]), sheds(4.24, [0.85, 2.8]), banded(5.8, true), banded(5.98, false),
    // the blind plastered side of no. 325
    {k: WHITE, S: [], e, slope: roof(e, 1.4, 1.1), ends: [1.1, 0], bare: true, foot: 3.6, heads: FLAT, bays: [], more: cornice(e, 0.4, 0), g: {}},
  ]);
}

export const OVERTOOM_219: Record<string, (w: number, d: number, b: BuildingTools) => void> = {'ove-219-227': buildOve219Row, 'ove-237-261': buildOve237Row, 'ove-305-325': buildOve305Row};
