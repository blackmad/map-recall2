/**
 * Overtoom 471 to 519, the odd side up to the Amstelveenseweg (1903 to 1933): one line per house in the words of amsterdam-1910-row.ts.
 * Nos. 471 to 489 (1933) are one housing block front five times, turned round every other time; nos. 491 to 497 (1916) one design to the corner
 * of the Zocherstraat; nos. 501 and 503 mirror one front.
 *
 * Sizes were read off rectified panoramas of 2019-01 to 2025-07 (Gemeente Amsterdam, CC BY 4.0).
 */
import type {BuildingTools} from './cultural-builders';
import {rect, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {BRICK, doors, shop, STONE, TERRA, TRIM, win, WOOD, type Bay, type Head} from './amsterdam-1910-row';
import {all, at, cornice, course, loose, portal, storeys, type Line, type Piece} from './amsterdam-1870-row';
import {bay, cornerBody, french} from './amsterdam-1930-row';
import {hoist, roundHoist} from './overtoom-200-builder';
import {rails} from './overtoom-391-builder';
import {keys} from './overtoom-5-builder';

const STREET = 'Overtoom', BROWN: Look = {...BRICK, arch: 'brick'}, RED: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, WHITE: Look = {...BRICK, wall: TRIM, arch: TRIM, trim: TRIM, sill: TRIM}, DARK: Look = {...BRICK, wall: 'sandstone', arch: 'sandstone'};
const FLAT: Head[] = ['flat', 'flat', 'flat', 'flat'], ARCH: Head[] = ['arch', 'arch', 'arch', 'arch'];
const roof = (e: number, up = 1.6, lean = 1.2): Slope => ({eaves: e, roof: e + up, lean});
const on = (i: number[], bays: Bay[]): Bay[] => bays.map(c => ({...c, floors: i}));
const dk = (t0: number, n = 1, w = 0.85) => doors(t0, n, 'dark', w);
const base = (W: number, col: typeof TRIM, g: Line['g']): Line['g'] => ({paint: [[0, W]], col, ...g});

/* Nos. 471 to 489 (1933): white canted bays, pairs of windows, a dark stair porch in stone shared with the neighbour, a tiled roof. */
function estate(W: number, left: boolean, g: Line['g'], o: {tower?: boolean; gable?: boolean; up?: number} = {}): Line {
  const m = (t: number) => left ? t : W - t, u = o.up ?? 0, e = 13.5 + u, S = storeys([4.95 + u, 7.95 + u, 11.0 + u], [6.8 + u, 9.95 + u, 12.95 + u]), c = m(2.4), door = m(W - 0.62);
  const lights = S.map(s => [s.sill, s.head] as [number, number]);
  return {k: BROWN, S, e, slope: roof(e, 1.9, 1.7), foot: 4.2, heads: FLAT, gutter: 'coping', bays: o.gable ? [{t: m(5.0), w: 1.3, floors: [0]}, {t: m(5.7), w: 2.4, floors: [1, 2]}] : [{t: m(5.65), w: 1.3}, {t: m(7.55), w: 1.25, floors: [1, 2]}],
    ...(o.gable ? {tops: [{m: m(5.75), half: [[2.1, e + 0.1], [2.1, e + 1.9], [0.02, e + 3.7]] as Pt[], w: 2.4, n: 3, y: [e + 1.0, e + 2.0] as Pt, hoist: false, coping: 'dark'}]} : {}),
    more: all(p => { p.box(-0.02, W + 0.02, e - 0.22, e, 0, 0.45, TRIM); }, ...lights.map(([y0, y1]) => bay(b0!, WHITE, [[c - 1.45, 0], [c - 0.95, 0.65], [c + 0.95, 0.65], [c + 1.45, 0]], [[y0, y1]], y0 - 0.15, y1 + 0.15)), ...[lights[0][0] - 0.6, ...lights.map(l => l[1])].map((y, i) => bay(b0!, BROWN, [[c - 1.42, 0], [c - 0.94, 0.62], [c + 0.94, 0.62], [c + 1.42, 0]], [], y + (i ? 0.15 : 0), i < 3 ? lights[i][0] - 0.15 : o.tower ? e + 1.95 : e - 0.05, i === 3 && o.tower ? {lid: 0.25} : {})),
      o.tower ? p => { p.box(c - 0.7, c + 0.7, e + 0.65, e + 1.55, 0.6, 0.66, TRIM); for (const s of [-1, 1]) p.box(c + s * 0.33 - 0.27, c + s * 0.33 + 0.27, e + 0.73, e + 1.47, 0.66, 0.68, 'glass'); } : hoist(c, e, 1.15, 1.35), ...(o.gable ? [] : [hoist(m(6.3), e, 1.15, 1.35)]),
      p => { p.box(door - 0.62, door + 0.62, 5.2 + u, 6.65 + u, 0, 0.03, 'dark'); p.box(...(left ? [W - 1.6, W] : [0, 1.6]) as Pt, 4.75, 5.05, 0, 0.45, STONE); }, portal(door, 1.15, 4.35, STONE)),
    g: {...g, doors: [...dk(door - 0.55, 1, 1.1), ...(g?.doors ?? [])]}, doorTop: 4.2};
}
let b0: BuildingTools | undefined;

export function buildOve471Row(_w: number, _d: number, b: BuildingTools) {
  b0 = b;
  loose(b, STREET, [[[0.40, -9.84], [-7.41, -6.64]], [[-7.41, -6.64], [-15.05, -3.51]], [[-15.05, -3.51], [-22.72, -0.33]], [[-22.72, -0.33], [-30.39, 2.85]], [[-30.39, 2.85], [-38.00, 6.00]]], [
    estate(8.44, true, {shops: [shop(0.6, 3.9, STONE, 0.8, 2.8, 0.4), shop(4.2, 6.9, STONE, 0.8, 2.8, 0.4)]}, {tower: true}),
    estate(8.25, false, {shops: [shop(1.6, 4.4, 'dark', 0.9, 3.3, 0.5), shop(4.75, 7.9, 'dark', 0.9, 3.3, 0.5)]}, {up: 0.2}),
    estate(8.3, true, {shops: [shop(0.6, 3.9, STONE, 0.8, 2.8, 0.4), shop(4.2, 6.8, STONE, 0.8, 2.8, 0.4)]}),
    estate(8.3, false, {shops: [shop(1.6, 4.4, STONE, 0.8, 2.8, 0.4), shop(4.75, 7.9, STONE, 0.8, 2.8, 0.4)]}),
    estate(8.24, true, {shops: [shop(0.5, 5.9, STONE, 0.8, 3.4, 0.7)]}, {gable: true, up: 0.4}),
  ]);
}

/* Nos. 491 to 497 (1916): purple brown brick, a canted brick bay running up into a small pointed gable. */
const eZ = 14.65, SZ = storeys([5.1, 8.3, 11.6], [7.1, 10.4, 13.6]);
function pointed(W: number, m: number, two: number, g: Line['g']): Line {
  const e = eZ, H: [number, number][] = SZ.map(s => [s.sill, s.head]);
  return {k: BROWN, S: SZ, e, slope: roof(e, 1.4, 1.1), foot: 4.4, heads: FLAT, gutter: 'coping', bays: [{t: two, w: 1.7}], tops: [{m, half: [[1.45, e + 0.1], [1.45, e + 1.3], [0.02, e + 2.7]], w: 1.0, y: [e + 0.65, e + 1.55], hoist: false, coping: 'brick'}],
    more: all(cornice(e, 0.4, 0.45), hoist(two, e, 1.35, 1.25), bay(b0!, BROWN, [[m - 1.85, 0], [m - 0.85, 0.7], [m + 0.85, 0.7], [m + 1.85, 0]], H, 4.35, e + 0.05, {lid: 0.12}), p => { p.box(m - 1.95, m + 1.95, 4.05, 4.35, 0, 0.75, TRIM); p.box(0, W, 3.65, 3.85, 0, 0.12, TRIM); }), g, doorTop: 3.2};
}

export function buildOve491Row(_w: number, _d: number, b: BuildingTools) {
  b0 = b;
  const Z = 'Zocherstraat', s = roof(eZ, 1.4, 1.1), P: Pt[] = [[-20.91, -2.37], [-24.93, -0.70], [-26.80, 0.66], [-27.71, 2.74], [-27.43, 4.99], [-23.94, 13.49]], c = 0.3, H: [number, number][] = SZ.map(q => [q.sill, q.head]);
  const e99 = 14.05, s99 = roof(e99, 2.4, 1.1), S99 = storeys([5.05, 8.35, 11.45], [7.15, 10.4, 13.3]), white = (W: number): Piece => p => { p.box(0, W, 3.0, 3.7, 0, 0.1, TRIM); for (const y of [3.12, 3.32, 3.52]) p.box(0, W, y, y + 0.07, 0.1, 0.13, 'dark'); p.box(-0.05, W + 0.05, 4.1, 4.35, 0, 0.35, TRIM); };
  const G = (t: number): [number, number] => [t, 0.55];
  cornerBody(b, P, 6, s, BROWN); cornerBody(b, [[-37.39, 20.0], [-42.41, 7.71], [-44.45, 7.38], [-48.90, 9.27]], 6, s99, RED);
  loose(b, STREET, [[[-1.57, -10.40], [-6.98, -8.16]], [[-6.98, -8.16], [-14.17, -5.17]], [[-14.17, -5.17], [-20.91, -2.37]], [[-20.91, -2.37], [-24.93, -0.70]], [[-24.93, -0.70], [-26.80, 0.66]], [[-26.80, 0.66], [-27.71, 2.74]], [[-27.71, 2.74], [-27.43, 4.99]], [[-27.43, 4.99], [-23.94, 13.49]], [[-37.39, 20.0], [-42.41, 7.71]], [[-42.41, 7.71], [-44.45, 7.38]], [[-44.45, 7.38], [-48.90, 9.27]], [[-31.85, 33.96], [-37.39, 20.00]]], [
    // no. 491: French windows between narrow lights, a stair tower at its left
    {k: BROWN, S: storeys([5.55, 8.75, 12.05], [7.15, 10.4, 13.6]), e: eZ, slope: roof(eZ, 1.4, 1.1), foot: 4.3, heads: FLAT, gutter: 'coping', bays: at([0.9], 0.6), more: all(cornice(eZ, 0.35, 0.45), french([3.85], [[5.0, 7.1], [8.2, 10.4], [11.5, 13.6]], 1.25), p => { for (const [y0, y1] of [[5.0, 7.1], [8.2, 10.4], [11.5, 13.6]]) for (const t of [2.75, 4.95]) { p.box(t - 0.27, t + 0.27, y0, y1, 0, 0.05, TRIM); p.box(t - 0.18, t + 0.18, y0 + 0.1, y1 - 0.1, 0.05, 0.06, 'glass'); } p.box(3.27, 4.43, 5.0, 7.1, 0, 0.03, 'glass'); p.box(3.27, 4.43, 8.2, 10.4, 0, 0.03, 'glass'); p.box(3.27, 4.43, 11.5, 13.6, 0, 0.03, 'glass'); for (const [y0, y1] of [[5.0, 7.1], [8.2, 10.4], [11.5, 13.6]]) p.box(3.81, 3.89, y0, y1, 0.03, 0.06, TRIM);
      p.box(0.2, 1.6, eZ - 0.2, 17.0, -1.4, 0.02, 'brick'); p.box(0.1, 1.7, 17.0, 17.15, -1.5, 0.12, 'dark'); p.box(0.63, 1.17, 15.2, 16.4, 0.02, 0.05, TRIM); p.box(0.71, 1.09, 15.28, 16.32, 0.05, 0.06, 'glass'); p.box(0, 5.86, 3.65, 3.9, 0, 0.12, TRIM); }, hoist(3.85, eZ, 1.45, 2.2)), g: {shops: [shop(1.95, 4.6, TRIM, 1.0, 3.0, 0.5)], doors: [...dk(0.5, 1, 0.85), ...dk(4.8, 1, 0.8)]}},
    pointed(7.79, 3.3, 6.75, {shops: [shop(0.5, 5.5, 'dark', 0.8, 3.0, 0.5)], doors: dk(5.95, 2, 0.8)}),
    pointed(7.3, 5.0, 1.5, {shops: [shop(3.0, 6.9, 'dark', 0.6, 3.0, 0.5)], doors: dk(0.7, 2, 0.8)}),
    // no. 497: the café round the corner, its brick turning in three faces
    {k: BROWN, S: SZ, e: eZ, slope: s, ends: [0, c], bare: true, foot: 4.3, heads: FLAT, bays: [{t: 2.1, w: 1.85}], more: all(cornice(eZ, 0.35, 0.45), awn(0.2, 4.35)), g: base(4.35, 'dark', {shops: [shop(0.4, 4.1, 'dark', 0.6, 2.9, 0.5)]})},
    {k: BROWN, S: SZ, e: eZ, slope: s, ends: [c, c], bare: true, foot: 4.3, heads: FLAT, bays: at([G(1.15)[0]], 0.55), more: all(cornice(eZ, 0.35, 0.45), awn(0, 2.31)), g: base(2.31, 'dark', {street: Z, shops: [shop(0.3, 2.0, 'dark', 0.6, 2.9, 0.5)]})},
    {k: BROWN, S: SZ, e: eZ, slope: s, ends: [c, c], bare: true, foot: 4.3, heads: FLAT, gutter: 'coping', bays: at([1.13], 1.25), tops: [{m: 1.13, half: [[1.1, eZ + 0.1], [1.1, eZ + 1.5], [0.02, eZ + 2.9]], w: 0.8, y: [eZ + 0.9, eZ + 1.8], hoist: false, coping: 'brick'}], more: all(cornice(eZ, 0.35, 0.45), awn(0, 2.27)), g: base(2.27, 'dark', {street: Z, doors: dk(0.35, 2, 0.75)})},
    {k: BROWN, S: SZ, e: eZ, slope: s, ends: [c, c], bare: true, foot: 4.3, heads: FLAT, bays: at([1.15], 0.55), more: all(cornice(eZ, 0.35, 0.45), awn(0, 2.27)), g: base(2.27, 'dark', {street: Z, shops: [shop(0.3, 2.0, 'dark', 0.6, 2.9, 0.5)]})},
    {k: BROWN, S: SZ, e: eZ, slope: s, ends: [c, 0], bare: true, foot: 4.3, heads: FLAT, bays: [...at([1.9, 4.1], 0.95), {t: 7.3, w: 1.45}], more: all(cornice(eZ, 0.35, 0.45), hoist(1.9, eZ, 0.8, 1.05), hoist(4.1, eZ, 0.8, 1.05), hoist(7.0, eZ, 0.8, 1.05), awn(0.2, 5.4)), g: base(9.19, 'dark', {street: Z, shops: [shop(0.5, 5.4, 'dark', 0.6, 2.9, 0.5)], doors: dk(7.0, 1, 0.95)}), doorTop: 3.1},
    // no. 499 (1916): a broad curved gable over a brick bay on the side street
    {k: RED, S: S99, e: e99, slope: s99, ends: [0, 0.5], bare: true, foot: 4.2, heads: FLAT, bays: at([9.0, 11.0], 1.1), tops: [{m: 3.2, half: [[3.15, e99 + 0.1], [3.0, 14.9], [2.6, 16.5], [1.2, 17.9], [0.02, 18.6]], w: 1.9, n: 3, y: [14.8, 16.3], hoist: false, coping: TRIM}], more: all(p => { p.box(6.4, 13.28, e99 - 0.25, e99, 0, 0.5, TRIM); }, hoist(9.6, e99, 1.0, 1.6), white(13.28), bay(b, RED, [[0.35, 0], [0.9, 0.7], [5.6, 0.7], [6.15, 0]], [], 4.3, 11.75), p => { for (const [y0, y1] of [[5.05, 7.15], [8.35, 10.4]]) for (const t of [1.9, 4.45]) { p.box(t - 0.8, t + 0.8, y0, y1, 0.7, 0.75, TRIM); for (const q of [-0.37, 0.37]) { p.box(t + q - 0.32, t + q + 0.32, y0 + 0.1, y1 - 0.65, 0.75, 0.76, 'glass'); p.box(t + q - 0.32, t + q + 0.32, y1 - 0.55, y1 - 0.1, 0.75, 0.76, 'glass'); } } p.box(0.85, 5.65, 12.1, 12.35, 0.55, 0.7, TRIM); for (let i = 0; i < 16; i++) p.box(1.0 + i * 0.29, 1.08 + i * 0.29, 11.75, 12.1, 0.6, 0.68, TRIM); for (const t of [1.9, 4.45]) { p.box(t - 0.75, t + 0.75, 11.9, 13.1, 0, 0.05, TRIM); for (const q of [-0.35, 0.35]) p.box(t + q - 0.3, t + q + 0.3, 12.0, 13.0, 0.05, 0.06, 'glass'); } }), g: base(13.28, TRIM, {street: Z, shops: [shop(0.6, 4.6, TRIM, 0.7, 2.7, 0.3), shop(7.2, 12.6, TRIM, 0.7, 2.7, 0.3)], doors: doors(5.1, 2, TRIM, 0.85)}), doorTop: 2.6},
    {k: RED, S: S99, e: e99, slope: s99, ends: [0.5, 0.4], bare: true, foot: 4.2, heads: FLAT, bays: at([1.03], 1.15), more: all(p => { p.box(-0.1, 2.17, e99 - 0.25, e99, 0, 0.5, TRIM); p.box(0.3, 1.8, 11.25, 11.4, 0, 0.6, STONE); }, rails(0.3, 1.8, 11.4, 0.53), white(2.07)), g: base(2.07, TRIM, {street: Z, doors: doors(0.5, 1, TRIM, 1.05)}), doorTop: 2.7},
    {k: RED, S: S99, e: e99, slope: s99, ends: [0.4, 0], bare: true, foot: 4.2, heads: FLAT, bays: at([1.15, 3.4], 1.1), more: all(p => { p.box(0, 4.88, e99 - 0.25, e99, 0, 0.5, TRIM); for (let i = 0; i < 7; i++) p.box(0.3 + i * 0.7, 0.42 + i * 0.7, e99 - 0.45, e99 - 0.25, 0, 0.35, TRIM); }, hoist(1.15, e99, 1.25, 1.15), hoist(3.4, e99, 1.25, 1.15), white(4.83)), g: base(4.83, TRIM, {shops: [shop(0.5, 3.0, TRIM, 0.7, 2.7, 0.3)], doors: doors(3.45, 1, TERRA, 0.95)})},
    // its wing on the side street, above the vet: a broad canted bay from the first floor up
    {k: RED, S: S99, e: e99, slope: s99, foot: 4.2, heads: FLAT, bays: at([2.4, 11.2, 12.75], 1.2), more: all(p => p.box(0, 15.02, e99 - 0.25, e99, 0, 0.5, TRIM), bay(b, RED, [[4.4, 0], [5.3, 0.8], [7.7, 0.8], [8.6, 0]], S99.map(q => [q.sill, q.head] as [number, number]), 4.4, 13.6, {lid: 0.2})), g: {street: Z, windows: [win(2.4, 1.3, 0.8, 3.1), win(4.1, 1.3, 0.8, 3.1), win(7.1, 1.4, 0.8, 3.1), win(8.75, 1.4, 0.8, 3.1), win(11.3, 1.1, 0.8, 3.1)], doors: [...doors(5.05, 1, WOOD, 1.0), ...doors(12.9, 1, TRIM, 1.1)]}, doorTop: 3.1},
  ]);
}
/** The café's dark cloth awning. */
function awn(t0: number, t1: number): Piece { return p => { p.quad([t0, 3.98, 0.9], [t1, 3.98, 0.9], [t1, 4.65, 0.03], [t0, 4.65, 0.03], 'dark'); p.quad([t1, 3.98, 0.9], [t0, 3.98, 0.9], [t0, 4.65, 0.02], [t1, 4.65, 0.02], 'dark'); p.box(t0, t1, 3.8, 3.98, 0.86, 0.9, 'dark'); }; }

/* Nos. 501 and 503 (1903): one broad and one narrow window under a clipped gable, white blocks at the heads. */
function clipped(W: number, wide: number, narrow: number, nw: number, g: Line['g']): Line {
  const e = 12.0, m = W / 2, blocks: Piece = p => { for (const y of [7.6, 10.85]) for (const [t, w] of [[wide, 2.2], [narrow, nw]]) for (const s of [-1, 1]) p.box(Math.max(0, t + s * (w / 2 + 0.05) - 0.14), Math.min(W, t + s * (w / 2 + 0.05) + 0.14), y + 0.02, y + 0.24, 0, 0.05, TRIM); };
  return {k: RED, S: storeys([5.5, 8.6], [7.55, 10.8]), e, slope: roof(e, 2.6, 2.0), foot: 4.9, heads: ARCH, gutter: 'coping', bays: [{t: wide, w: 1.72}, {t: narrow, w: nw}].flatMap(c => c.w === 1.72 ? at([wide - 0.56, wide + 0.56], 1.08) : [c]), tops: [{m, half: [[W / 2 - 0.05, e + 0.1], [W / 2 - 0.25, e + 0.4], [1.75, 14.1], [0.85, 15.2]], w: 1.15, n: 2, y: [12.1, 13.55], hoist: false, coping: TRIM}],
    more: all(blocks, keys([wide, narrow], [7.75, 11.0], 0.9), course([4.85], TRIM, 0.16, 0.12)), g: base(W, 'dark', g), doorTop: 3.7};
}

export function buildOve501Row(_w: number, _d: number, b: BuildingTools) {
  const S7 = storeys([5.05, 8.1, 11.3, 14.6], [6.75, 9.9, 13.1, 16.4]), n = 3.72;
  const flat = (W: number): Piece => p => { for (const [m, w] of [[2.6, 3.85], [7.95, 3.85], [12.25, 2.1]]) for (const [y0, y1] of [[4.6, 5.05], [6.85, 8.35], [9.95, 11.6], [13.15, 14.85], [16.35, 18.0], [19.55, 21.5]]) p.box(m - w / 2, m + w / 2, y0, y1, y1 > 21 ? -0.4 : 0, 0.14, 'brick'); p.box(-0.02, W + 0.02, 20.75, 20.9, -0.3, 0.08, STONE); p.box(0.3, 10.35, 0.5, 0.75, 0, 0.25, TRIM); p.box(0.3, 10.35, 2.75, 2.95, 0, 0.25, TRIM); for (const t of [0.4, 10.25]) p.box(t - 0.1, t + 0.1, 0.5, 2.95, 0, 0.25, TRIM); };
  loose(b, STREET, [[[-0.52, -8.14], [-5.65, -5.94]], [[-5.65, -5.94], [-10.01, -4.08]], [[-12.35, -3.11], [-17.70, -0.86]], [[-17.70, -0.86], [-23.55, 1.55]], [[-24.99, 2.16], [-28.78, 3.74]], [[-28.78, 3.74], [-32.50, 5.41]], [[-32.57, 5.46], [-37.30, 7.47]], [[-42.39, 9.58], [-55.41, 15.06]]], [
    clipped(5.58, 2.15, 4.6, 0.9, {shops: [shop(0.5, 3.7, TRIM, 0.9, 3.4, 0.5)], doors: dk(3.95, 2, 0.72)}),
    clipped(4.74, 2.95, 0.72, 0.8, {shops: [shop(1.95, 4.4, TRIM, 0.9, 3.4, 0.5)], doors: dk(0.2, 2, 0.72)}),
    // no. 507 (1911): tall and narrow, a white bay over three floors, a stepped gable with the year in it
    {k: DARK, S: storeys([4.6, 7.75, 11.05, 14.35], [6.7, 9.8, 12.95, 16.2]), e: 17.0, slope: roof(17.0, 0.9, 0.9), foot: 4.1, heads: FLAT, gutter: 'rail', bays: [{t: 1.25, w: 1.25}, {t: 3.95, w: 1.5, door: 3, wide: 1.6, floors: [3]}], tops: [{m: 3.9, half: [[1.85, 17.1], [1.85, 18.3], [1.5, 18.05], [0.8, 18.5], [0.75, 18.9], [0.4, 19.0], [0.4, 19.7]], n: 0, y: [17, 18], hoist: false, coping: STONE}],
      more: all(bay(b, WHITE, [[2.65, 0], [2.95, 0.55], [4.85, 0.55], [5.15, 0]], [[4.85, 7.0], [8.2, 10.5], [11.7, 13.9]], 3.95, 14.3, {lid: 0.2}), keys([1.25], [6.7, 9.8, 12.95, 16.2], 1.25), p => { p.box(3.55, 4.3, 17.55, 18.15, 0, 0.05, TRIM); p.box(3.05, 4.85, 16.4, 16.65, 0, 0.12, STONE); }, portal(1.15, 1.6, 3.75, STONE)), g: {doors: doors(0.4, 2, WOOD, 0.72), windows: [win(3.9, 2.6, 1.3, 3.6)]}, doorTop: 3.6},
    // no. 509 (1919): white blocks round the windows, a glazed attic behind the cornice, a grey stone front
    {k: RED, S: storeys([4.8, 8.05], [6.8, 10.1]), e: 11.9, slope: roof(11.9, 0.3, 1.0), foot: 4.3, heads: FLAT, bays: at([1.3, 3.15, 5.0], 1.1), more: all(cornice(11.9, 0.95, 0.45), keys([1.3, 3.15, 5.0], [6.8, 10.1], 1.1), (p => { for (const t of [1.3, 3.15, 5.0]) for (const y of [5.55, 8.8]) for (const s of [-0.66, 0.66]) p.box(t + s - 0.1, t + s + 0.1, y, y + 0.22, 0, 0.07, TRIM); }), course([4.35, 7.7], TRIM, 0.18, 0.1), p => { p.box(0.1, 6.2, 11.9, 13.85, -3, -0.1, TRIM); for (let i = 0; i < 6; i++) p.box(0.35 + i * 0.96, 1.15 + i * 0.96, 12.15, 13.5, -0.1, -0.07, 'glass'); p.box(0, 6.33, 13.75, 13.95, -3, 0.15, TRIM); }), g: base(6.33, STONE, {shops: [shop(2.35, 4.15, STONE, 1.1, 3.5, 0.3)], doors: [...doors(0.85, 1, WOOD, 0.95), ...doors(4.65, 1, WOOD, 0.95)]}), doorTop: 3.4},
    // nos. 511 and 513: single storeys under a gable, the first pointed, the second a neck with a round cap
    {k: BROWN, S: [], e: 3.9, slope: roof(3.9, 2.8, 1.95), foot: 3.1, heads: FLAT, bays: [], tops: [{m: 2.05, half: [[2.0, 3.95], [2.0, 4.6], [1.6, 4.9], [0.45, 7.0], [0.45, 7.25], [0.02, 7.3]], w: 1.1, y: [4.2, 5.0], hoist: false, coping: 'brick'}], g: base(4.11, TRIM, {shops: [shop(0.35, 3.75, TRIM, 0.5, 2.6, 0.4)]})},
    {k: BROWN, S: [], e: 3.55, slope: roof(3.55, 2.85, 1.95), foot: 2.85, heads: FLAT, bays: [], tops: [{m: 2.05, half: [[2.0, 3.6], [2.0, 4.5], [1.35, 5.2], [0.95, 6.1], [0.8, 6.55], [0.4, 6.95], [0.02, 7.05]], w: 0.85, y: [3.65, 4.8], hoist: false, coping: TRIM}], g: base(4.08, TRIM, {windows: [win(1.65, 2.3, 0.9, 2.5)], doors: dk(3.0, 1, 0.8)}), doorTop: 2.5},
    // no. 515 (1919)
    {k: BROWN, S: storeys([n], [5.75]), e: 7.0, slope: roof(7.0, 1.75, 0.9), foot: 3.2, heads: ARCH, bays: at([1.15, 2.75, 4.3], 1.05), more: all(cornice(7.0, 0.45, 0), roundHoist(2.75, 7.0, 1.6, 1.2), keys([1.15, 2.75, 4.3], [5.75], 0.6), p => { p.box(0.1, 5.05, 3.15, 3.25, 0, 0.2, TRIM); }), g: base(5.14, 'concrete', {shops: [shop(0.5, 2.8, 'concrete', 0.9, 2.5, 0.4)], doors: doors(3.1, 2, 'concrete', 0.8)}), doorTop: 2.7},
    // no. 519: the hotel, seven storeys of brown brick with raised bays
    {k: BROWN, S: storeys([5.05, 8.35, 11.6, 14.85, 18.0], [6.85, 9.95, 13.15, 16.35, 19.55]), e: 20.9, slope: roof(20.9, 0.15, 0.3), deep: 34, foot: 4.4, heads: FLAT, bays: [{t: 2.6, w: 3.7}, {t: 7.95, w: 3.7}, {t: 12.25, w: 2.0}], more: all(flat(14.13), p => { for (const y1 of [6.85, 9.95, 13.15, 16.35, 19.55]) for (const [m, w] of [[2.6, 3.7], [7.95, 3.7], [12.25, 2.0]]) p.box(m - w / 2, m + w / 2, y1 + 0.05, y1 + 0.2, 0, 0.24, STONE); }), g: {shops: [shop(0.85, 9.95, TRIM, 0.8, 2.7, 0.1)], doors: doors(11.4, 2, 'dark', 0.95)}, doorTop: 2.8},
  ]);
  // the hotel's back on the Zocherstraat: the same brown brick, broad windows between ribs, the garage door
  loose(b, STREET, [[[-40.15, 71.75], [-21.73, 64.37]]], [
    {k: BROWN, S: storeys([5.05, 8.35, 11.6, 14.85], [6.85, 9.95, 13.15, 16.35]), e: 17.9, slope: roof(17.9, 0.15, 0.3), deep: 14, foot: 4.4, heads: FLAT, gutter: 'coping', bays: at([1.75, 7.05, 12.8, 18.1], 1).map((c, i) => ({...c, w: i % 3 ? 4.2 : 2.6})),
      more: (p, W) => { for (const t of [0.2, 4.1, 9.95, 15.65, W - 0.2]) p.box(t - 0.3, t + 0.3, 0.1, 17.9, 0, 0.22, 'brick'); for (const y of [4.1, 4.3]) p.box(0, W, y, y + 0.1, 0, 0.12, 'greyBrick'); p.box(10.4, 15.2, 2.75, 2.9, 0, 0.06, 'greyBrick'); p.box(10.5, 15.1, 0.1, 2.75, 0, 0.04, 'green'); for (let y = 0.65; y < 2.6; y += 0.5) p.box(10.5, 15.1, y, y + 0.04, 0.04, 0.06, 'dark'); },
      g: {street: 'Zocherstraat', windows: [win(2.0, 1.6, 1.2, 3.0)], doors: doors(6.4, 1, 'dark', 1.1)}, doorTop: 2.7},
  ]);
}

export const OVERTOOM_471: Record<string, (w: number, d: number, b: BuildingTools) => void> = {'ove-471-489': buildOve471Row, 'ove-491-499': buildOve491Row, 'ove-501-519': buildOve501Row};
