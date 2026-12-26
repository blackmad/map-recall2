/**
 * Overtoom 391 to 427, the odd side round the Schoolstraat (1727 to 1930): one line per house in the words of amsterdam-1910-row.ts.
 * Nos. 391/393 and 401/403 mirror one front; nos. 411 to 421 are what is left of the village row, small houses under a pointed gable.
 *
 * Sizes were read off rectified panoramas of 2019-01 to 2025-07 (Gemeente Amsterdam, CC BY 4.0).
 */
import type {BuildingTools} from './cultural-builders';
import {rect, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {BRICK, doors, shop, STONE, TERRA, TRIM, win, WOOD, type Bay, type Head} from './amsterdam-1910-row';
import {all, at, basement, cornice, course, juliet, loose, storeys, stripes, type Line, type Piece} from './amsterdam-1870-row';
import {bay, cornerBody} from './amsterdam-1930-row';
import {hoist, roundHoist, stoop} from './overtoom-200-builder';
import {keys} from './overtoom-5-builder';

const STREET = 'Overtoom', BROWN: Look = {...BRICK, arch: 'brick'}, RED: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, WHITE: Look = {...BRICK, wall: TRIM, arch: TRIM, trim: TRIM, sill: TRIM};
const FLAT: Head[] = ['flat', 'flat', 'flat', 'flat'], ARCH: Head[] = ['arch', 'arch', 'arch', 'arch'];
const roof = (e: number, up = 1.6, lean = 1.2): Slope => ({eaves: e, roof: e + up, lean});
const on = (i: number[], bays: Bay[]): Bay[] => bays.map(c => ({...c, floors: i}));
const dk = (t0: number, n = 1, w = 0.85) => doors(t0, n, 'dark', w);
const base = (W: number, col: typeof TRIM, g: Line['g']): Line['g'] => ({paint: [[0, W]], col, ...g});

/* Nos. 391 and 393 (1886): red brick between white bands, two front doors up a stoop beside two windows. */
function banded(W: number, left: boolean): Line {
  const m = (t: number) => left ? t : W - t, T = [1.25, 2.75, 4.3].map(m).sort((a, z) => a - z), G = [1.25, 2.75].map(m), e = 12.9;
  return {k: RED, S: storeys([6.05, 9.05], [8.1, 11.25]), e, slope: roof(e, 1.0, 0.7), foot: 5.3, heads: FLAT, bays: at(T, 1.1),
    more: all(cornice(e, 0.95, 0.9), hoist(m(2.7), e, 1.0, 1.1), keys(T, [8.1, 11.25], 1.1), keys(G, [5.0], 1.1), stripes(T, [2.3, 3.2, 4.1, 6.4, 7.3, 9.4, 10.3], 1.35), course([5.45, 8.75, 11.75], TRIM, 0.16, 0.08), basement(G, 1.0, 0.75, 1.5), stoop(m(4.3), 1.55, 1.9, 5.0)), g: {windows: G.map(t => win(t, 1.1, 2.9, 5.0))}};
}
/* Nos. 401 and 403 (1902): dark brown, four storeys and a mansard, balcony doors in the middle under a hoist with a pointed cap. */
function tall(W: number, left: boolean): Line {
  const m = (t: number) => left ? t : W - t, T = [0.98, 2.65, 4.3].map(m), e = 16.1;
  return {k: BROWN, S: storeys([6.6, 9.55, 12.5], [8.6, 11.5, 14.5]), e, slope: roof(e, 1.9, 0.6), foot: 5.7, heads: ARCH, bays: [{t: T[0], w: 1.1}, {t: T[1], w: 1.1, door: 0, wide: 1.9}, {t: T[2], w: 1.1}],
    more: all(cornice(e, 1.3, 1.45), hoist(T[1], e, 2.5, 1.2), p => { p.slab([[T[1] - 0.3, e + 2.9], [T[1] + 0.3, e + 2.9], [T[1], e + 3.5]], -0.1, 0.3, 'dark'); for (let i = 0; i < 7; i++) p.box(0.25 + i * (W - 0.8) / 6, 0.55 + i * (W - 0.8) / 6, 5.55, 5.85, 0, 0.12, STONE); }, course([5.85], STONE, 0.14, 0.16)),
    g: {shops: [left ? shop(0.95, 4.2, TRIM, 1.6, 4.9, 0.4) : shop(1.2, 5.0, 'dark', 0.9, 3.5, 0.8)], doors: left ? [...dk(0.1, 1, 0.7), ...dk(4.55, 1, 0.9)] : dk(0.2, 1, 0.8)}, doorTop: 4.0};
}

export function buildOve391Row(_w: number, _d: number, b: BuildingTools) {
  const eB = 13.6;
  loose(b, STREET, [[[-0.88, -9.89], [-5.78, -7.93]], [[-5.78, -7.93], [-10.75, -5.95]], [[-10.75, -5.95], [-14.89, -4.30]]], [
    banded(5.28, true), banded(5.35, false),
    // no. 395 (1901): a pale wooden bay over two floors, a low pointed top
    {k: BROWN, S: storeys([11.5], [13.0]), e: eB, slope: roof(eB, 0.35, 1.0), foot: 4.0, heads: FLAT, bays: [{t: 2.15, w: 1.7}], tops: [{m: 2.23, half: [[2.2, 13.7], [2.2, 13.8], [0.02, 14.55]], n: 0, y: [13, 14], hoist: false, coping: TRIM}],
      more: all(bay(b, WHITE, [[0.9, 0], [1.3, 0.6], [3.05, 0.6], [3.45, 0]], [[4.95, 7.0], [8.35, 10.1]], 3.9, 10.3, {lid: 0.2}), p => { p.box(0.3, 4.2, 3.65, 3.8, 0, 0.4, TRIM); }), g: {windows: [win(1.75, 2.3, 1.35, 3.5)], doors: dk(3.35, 1, 0.8)}, doorTop: 3.0},
  ]);
}

/* The village houses: brown brick, a pointed gable with a small cap, everything under one loft. */
const cap = (m: number, half: number, foot: number, top: number, w: number, y: Pt): NonNullable<Line['tops']>[number] => ({m, half: [[half, foot], [half * 0.82, foot + 0.35], [half * 0.5, foot + (top - foot) * 0.5], [0.52, top - 0.75], [0.52, top - 0.45], [0.3, top - 0.1], [0.02, top]], w, y, hoist: false, coping: TRIM});
const shutters = (m: number, w: number, y0: number, y1: number): Piece => p => { for (const s of [-1, 1]) { const x = m + s * (w / 2 + 0.24); p.box(x - 0.18, x + 0.18, y0, y1, 0, 0.05, TRIM); p.face([[x - 0.17, y0 + 0.05], [x + 0.17, y0 + 0.05], [x, (y0 + y1) / 2]], [], 0.06, TERRA); p.face([[x - 0.17, y1 - 0.05], [x, (y0 + y1) / 2], [x + 0.17, y1 - 0.05]], [], 0.06, TERRA); } };

export function buildOve401Row(_w: number, _d: number, b: BuildingTools) {
  const e9 = 12.5, s9 = roof(e9, 0.35, 1.0), S9 = storeys([4.9, 8.1], [6.8, 9.95]), e11 = 6.4, s11 = roof(e11, 2.5, 1.95), k9 = 'Schoolstraat';
  const bands = (T: number[], w: number) => all(stripes(T, [4.5, 5.4, 6.3, 8.6, 9.5], w), course([7.35, 10.75], TRIM, 0.22, 0.12), course([7.75], TRIM, 0.12, 0.06), cornice(e9, 0.9, 0));
  cornerBody(b, [[-20.13, 1.41], [-24.25, 3.13], [-24.93, 4.64], [-19.89, 15.14]], 6, s9, RED);
  cornerBody(b, [[-30.25, 17.74], [-34.42, 7.30], [-38.12, 8.89]], 4, s11, {...BROWN, wall: 'brick'});
  loose(b, STREET, [[[0.38, -7.14], [-4.98, -4.91]], [[-4.98, -4.91], [-10.33, -2.68]], [[-10.33, -2.68], [-15.36, -0.58]], [[-15.36, -0.58], [-20.13, 1.41]], [[-20.13, 1.41], [-24.25, 3.13]], [[-24.25, 3.13], [-24.93, 4.64]], [[-24.93, 4.64], [-19.89, 15.14]], [[-30.25, 17.74], [-34.42, 7.30]], [[-34.42, 7.30], [-38.12, 8.89]]], [
    tall(5.81, true), tall(5.8, false),
    // no. 405 (1930): broad windows in many lights
    {k: {...BROWN, roof: TERRA}, S: storeys([4.9, 8.0], [6.55, 9.65]), e: 10.95, slope: roof(10.95, 2.2, 1.8), foot: 4.1, heads: FLAT, bays: [{t: 2.7, w: 2.9}], more: all(p => { p.box(0, 5.45, 10.6, 10.95, 0, 0.3, TRIM); for (const y of [6.1, 9.2]) p.box(1.25, 4.15, y, y + 0.05, -0.12, -0.02, TRIM); }, juliet([2.7], 4.1, 1.3), hoist(3.0, 10.95, 1.15, 1.7)), g: {shops: [shop(0.7, 5.0, TRIM, 1.1, 3.1, 0.5)]}},
    // no. 407 (1893): white bands and two front doors
    {k: RED, S: storeys([4.75, 8.0], [6.75, 9.95]), e: 11.6, slope: roof(11.6, 1.6, 0.6), foot: 4.0, heads: ARCH, bays: [{t: 1.1, w: 1.15}, {t: 2.65, w: 1.15, door: 0, wide: 1.4, floors: [0]}, {t: 2.65, w: 1.15, floors: [1]}, {t: 4.3, w: 1.15}],
      more: all(cornice(11.6, 0.5, 0), roundHoist(2.65, 11.6, 1.35, 0.9), keys([1.1, 2.65, 4.3], [6.75, 9.95], 1.1), keys([1.1, 2.65, 4.3], [3.5], 1.1), stripes([1.1, 2.65, 4.3], [5.2, 6.1, 8.5, 9.4], 1.3), p => { for (const y of [1.4, 2.4]) p.box(3.32, 3.62, y, y + 0.16, 0, 0.05, TRIM); }, course([4.05, 7.45], TRIM, 0.2, 0.1)), g: {windows: [win(2.65, 1.1, 1.3, 3.5), win(4.3, 1.1, 1.3, 3.5)], doors: dk(0.4, 2, 0.7)}, doorTop: 3.5},
    // no. 409 (1893): the same bands round the corner
    {k: RED, S: S9, e: e9, slope: s9, ends: [0, 0.4], bare: true, foot: 4.2, heads: ARCH, bays: at([1.4, 3.2], 1.15), more: all(bands([1.4, 3.2], 1.35), keys([1.4, 3.2], [6.8, 9.95], 1.15)), g: {shops: [shop(1.9, 3.9, TRIM, 0.8, 3.2, 0.5)], doors: dk(0.75, 1, 0.85)}, doorTop: 3.2},
    {k: RED, S: S9, e: e9, slope: s9, ends: [0.4, 0.4], bare: true, foot: 4.2, heads: ARCH, bays: [], more: bands([], 1), g: {street: k9, doors: doors(0.35, 1, 'dark', 0.9)}, doorTop: 3.2},
    {k: RED, S: S9, e: e9, slope: s9, ends: [0.4, 0], bare: true, foot: 4.2, heads: ARCH, bays: [{t: 4.25, w: 0.35, low: 1.1, raise: 0.1}, {t: 6.4, w: 1.15}, {t: 8.7, w: 0.35, low: 1.1, raise: 0.1}, {t: 10.4, w: 1.15}], more: all(bands([4.25, 6.4, 8.7, 10.4], 1.3), p => { for (const y of [1.2, 2.3]) for (const [t0, t1] of [[5.05, 5.75], [7.05, 9.75], [11.05, 11.6]]) p.box(t0, t1, y, y + 0.16, 0, 0.05, TRIM); }, keys([6.4, 10.4], [6.8, 9.95], 1.15), keys([4.4, 6.4, 10.4], [3.5], 1.1)), g: {street: k9, shops: [shop(0.7, 2.7, TRIM, 0.8, 3.2, 0.4)], windows: [win(4.4, 1.1, 1.2, 3.5), win(6.4, 1.1, 1.2, 3.5), win(10.4, 1.1, 1.2, 3.5)]}},
    // no. 411 (1727): a plastered side over black boards, the café under the gable
    {k: {...BROWN, wall: 'concrete'}, S: [], e: e11, slope: s11, ends: [0, 1.95], bare: true, foot: 4.0, heads: FLAT, bays: [], more: p => { p.box(0, 11.24, e11 - 0.15, e11, 0, 0.15, TRIM); for (const t of [6.6, 8.2]) { p.box(t - 0.17, t + 0.17, 5.0, 5.6, 0, 0.03, 'green'); } }, g: {street: k9, paint: [[0, 11.24]], col: 'dark'}},
    {k: BROWN, S: storeys([3.8], [5.6]), e: e11, slope: s11, ends: [1.95, 0], bare: true, foot: 3.6, heads: FLAT, bays: at([1.1, 2.95], 1.15), tops: [cap(2.02, 1.98, 6.45, 9.45, 0.8, [6.75, 7.75])], more: shutters(2.02, 0.8, 6.8, 7.7), g: base(4.03, 'dark', {shops: [shop(0.4, 3.7, 'dark', 0.9, 2.8, 0.5)]})},
  ]);
}

export function buildOve415Row(_w: number, _d: number, b: BuildingTools) {
  const v = roof(5.95, 2.4, 1.85), e = 10.5, sE = roof(e, 1.2, 1.0), S = storeys([4.05, 6.95], [5.95, 8.95]), lid: Piece = (p, W) => { p.box(-0.02, W + 0.02, e - 0.85, e - 0.1, 0, 0.14, TRIM); p.box(-0.05, W + 0.05, e - 0.1, e, 0, 0.3, TRIM); }, side = 'Saxenburgerstraat';
  cornerBody(b, [[-27.07, 4.70], [-30.95, 6.35], [-31.57, 7.98], [-27.38, 18.51]], 5, sE, BROWN);
  loose(b, STREET, [[[-0.80, -6.64], [-4.30, -5.13]], [[-4.30, -5.13], [-9.51, -2.89]], [[-9.51, -2.89], [-13.06, -1.36]], [[-13.06, -1.36], [-16.94, 0.30]], [[-16.94, 0.30], [-27.07, 4.70]], [[-27.07, 4.70], [-30.95, 6.35]], [[-30.95, 6.35], [-31.57, 7.98]], [[-31.57, 7.98], [-27.38, 18.51]]], [
    {k: BROWN, S: storeys([3.75], [5.6]), e: 5.95, slope: v, foot: 3.6, heads: FLAT, bays: at([0.95, 2.8], 1.15), tops: [cap(1.9, 1.85, 6.0, 9.35, 0.8, [6.65, 7.65])], more: shutters(1.9, 0.8, 6.7, 7.6), g: base(3.81, 'dark', {shops: [shop(0.35, 3.5, 'dark', 0.7, 2.7, 0.7)]})},
    {k: BROWN, S: storeys([3.5], [5.2]), e: 5.95, slope: v, foot: 3.2, heads: FLAT, bays: at([0.8, 2.75, 4.7], 1.05), tops: [cap(3.1, 2.1, 6.0, 9.0, 0.85, [6.2, 7.15])], more: all(shutters(3.1, 0.85, 6.15, 7.05), p => { p.box(0.7, 5.3, 2.75, 3.0, 0, 0.12, TRIM); }), g: {shops: [shop(1.75, 5.3, TRIM, 0.5, 2.6, 0.4)], doors: dk(0.45, 1, 0.85)}, doorTop: 2.6},
    // no. 419
    {k: BROWN, S: storeys([3.4], [5.2]), e: 5.95, slope: v, foot: 3.0, heads: FLAT, bays: at([1.1, 2.95], 1.1), tops: [cap(1.95, 1.88, 6.0, 9.0, 0.85, [6.25, 7.2])], g: {windows: [win(1.15, 1.1, 0.6, 2.4)], doors: doors(2.45, 1, 'dark', 0.95)}, doorTop: 2.5},
    {k: BROWN, S: storeys([3.5], [5.4]), e: 5.95, slope: v, foot: 3.0, heads: FLAT, bays: at([1.2, 3.1], 1.1), tops: [cap(2.1, 2.05, 6.0, 9.2, 0.9, [6.55, 7.55])], g: {windows: [win(2.85, 2.1, 1.0, 2.35)], doors: doors(0.5, 1, 'dark', 0.9)}, doorTop: 2.4},
    // nos. 423 and 425 (1880): one shop under two houses
    {k: BROWN, S: storeys([4.95, 8.05], [6.95, 10.1]), e: 11.5, slope: roof(11.5, 0.9, 1.1), foot: 4.4, heads: FLAT, bays: at([1.3, 2.9, 4.55, 6.25, 7.9, 9.55], 1.1), party: [5.45], more: all(cornice(11.5, 0.55, 0), hoist(2.9, 11.5, 1.05, 1.1), hoist(7.95, 11.5, 1.05, 1.1), p => { for (const t of [5.0, 5.9]) p.box(t - 0.16, t + 0.16, 11.5, 13.3, -1.4, -1.0, 'brick'); }), g: base(11.04, STONE, {shops: [shop(0.7, 3.5, STONE, 0.7, 3.4, 0.7), shop(3.9, 6.9, STONE, 0.7, 3.4, 0.7), shop(7.3, 10.3, STONE, 0.7, 3.4, 0.7)]})},
    // no. 427 (1880): painted white under the gutter, a cut corner, a side wall with few windows
    {k: BROWN, S, e, slope: sE, ends: [0, 0.4], bare: true, foot: 3.6, heads: ARCH, bays: at([1.2, 2.95], 1.1), more: all(lid, roundHoist(1.95, e, 1.2, 0.95), course([3.6], STONE, 0.12, 0.06)), g: {shops: [shop(1.4, 4.1, 'dark', 0.7, 2.6, 0.6)], doors: dk(0.35, 1, 0.75)}, doorTop: 2.9},
    {k: BROWN, S, e, slope: sE, ends: [0.4, 0.4], bare: true, foot: 3.6, heads: ARCH, bays: at([0.87], 0.95), more: all(lid, course([3.6], STONE, 0.12, 0.06)), g: {street: side, shops: [shop(0.25, 1.5, 'dark', 0.7, 2.6, 0.6)]}},
    {k: BROWN, S, e, slope: sE, ends: [0.4, 0], bare: true, foot: 3.6, heads: ARCH, bays: at([5.45, 9.35], 1.0), more: all(lid, p => { for (const [t, y] of [[2.6, 1.3], [7, 1.0]]) p.box(t - 0.3, t + 0.3, e, e + y, -0.6, -0.1, 'brick'); }), g: {street: side, shops: [shop(0.45, 3.2, 'dark', 0.9, 2.6, 0.6)], windows: [win(5.45, 1.0, 0.7, 2.9), win(9.35, 1.0, 0.7, 2.9)]}},
  ]);
}

/** A light iron railing before the wall: along, height and how far out. */
export const rails = (t0: number, t1: number, y: number, out: number, h = 0.8): Piece => p => { for (const q of [y + 0.08, y + h]) p.box(t0, t1, q, q + 0.05, out, out + 0.05, 'dark'); const n = Math.round((t1 - t0) / 0.22); for (let i = 0; i <= n; i++) { const t = t0 + 0.02 + i * (t1 - t0 - 0.04) / n; p.box(t - 0.015, t + 0.015, y, y + h, out + 0.01, out + 0.04, 'dark'); } };

export const OVERTOOM_391: Record<string, (w: number, d: number, b: BuildingTools) => void> = {'ove-391-395': buildOve391Row, 'ove-401-411': buildOve401Row, 'ove-415-427': buildOve415Row};
