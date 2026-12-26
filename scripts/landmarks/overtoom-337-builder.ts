/**
 * Overtoom 337 to 387, the odd side west of the Vondelpark (17th century to 1978): one line per house in the words of amsterdam-1910-row.ts.
 * Nos. 337 and 339 repeat one front three times. No. 389 (1984) and the houses set back at nos. 349-353 are not in here.
 *
 * Sizes were read off rectified panoramas of 2019-01 to 2023-01 (Gemeente Amsterdam, CC BY 4.0).
 */
import type {BuildingTools} from './cultural-builders';
import {rect, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {BRICK, doors, shop, STONE, TRIM, win, WOOD, type Bay, type Head} from './amsterdam-1910-row';
import {all, at, cornice, course, loose, portal, storeys, type Line, type Piece} from './amsterdam-1870-row';
import {bay} from './amsterdam-1930-row';
import {hoist, stoop} from './overtoom-200-builder';
import {keys} from './overtoom-5-builder';

const STREET = 'Overtoom', BROWN: Look = {...BRICK, arch: 'brick'}, ORANGE: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, OCHRE: Look = {...BRICK, wall: 'sandstone', arch: 'sandstone'}, BLACK: Look = {...BRICK, wall: 'blue', arch: 'blue'};
const FLAT: Head[] = ['flat', 'flat', 'flat', 'flat'], ARCH: Head[] = ['arch', 'arch', 'arch', 'arch'];
const roof = (e: number, up = 1.6, lean = 1.2): Slope => ({eaves: e, roof: e + up, lean});
const on = (i: number[], bays: Bay[]): Bay[] => bays.map(c => ({...c, floors: i}));
const dk = (t0: number, n = 1, w = 0.85) => doors(t0, n, 'dark', w);
const base = (W: number, col: typeof TRIM, g: Line['g']): Line['g'] => ({paint: [[0, W]], col, ...g});

/* Nos. 337 and 339 (1886): three windows wide, balcony doors in the middle, a white frieze and a pointed hoist dormer. */
function plain(W: number, houses: number[], g: Line['g']): Line {
  const e = 14.4, side = houses.flatMap(m => [m - 1.48, m + 1.45]);
  return {k: BROWN, S: storeys([4.6, 7.65, 10.85], [6.7, 9.8, 12.9]), e, slope: roof(e, 1.0, 0.8), foot: 4.05, heads: FLAT,
    bays: [...at(side, 1.0), ...on([0, 1], houses.map(t => ({t, w: 1.0, door: 0, wide: 1.25}))), ...on([2], at(houses, 1.0))],
    more: all(cornice(e, 1.15, 1.3), ...houses.map(m => hoist(m, e, 1.6, 1.15)), keys([...side, ...houses], [6.7, 9.8, 12.9], 1.0)), g};
}

export function buildOve337Row(_w: number, _d: number, b: BuildingTools) {
  const eO = 15.2, bayS: Pt[] = [[4.7, 6.95], [7.95, 10.1], [11.2, 13.5]];
  loose(b, STREET, [[[-1.10, -9.52], [-5.78, -7.96]], [[-5.78, -7.96], [-15.13, -4.57]], [[-15.13, -4.57], [-21.10, -2.40]], [[-21.05, -2.26], [-28.97, 0.42]], [[-28.97, 0.42], [-39.49, 4.52]], [[-47.21, 7.64], [-54.89, 10.69]], [[-54.89, 10.69], [-63.12, 13.95]], [[-63.12, 13.95], [-68.84, 16.21]], [[-39.50, 4.55], [-47.21, 7.64]], [[-68.84, 16.21], [-75.20, 18.66]]], [
    plain(4.93, [2.5], base(4.93, 'green', {shops: [shop(0.6, 3.9, 'green', 0.6, 3.0, 0.7)], doors: dk(4.0, 1, 0.75)})),
    plain(9.95, [2.5, 7.45], base(9.95, TRIM, {shops: [shop(1.35, 4.8, TRIM, 0.4, 2.9, 0.8), shop(5.15, 8.6, TRIM, 0.4, 2.9, 0.8)], doors: [...dk(0.35, 1, 0.8), ...dk(8.8, 1, 0.8)]})),
    // no. 343 (17th century): a brown bell gable, white cross windows over a high basement
    {k: BROWN, S: storeys([6.05], [8.45]), e: 9.9, slope: roof(9.9, 1.3, 1.6), foot: 5.4, heads: FLAT, gutter: 'coping', bays: at([1.1, 3.1, 5.1], 1.25), tops: [{m: 3.1, half: [[2.9, 10.0], [2.5, 10.2], [1.75, 11.0], [1.35, 12.2], [1.2, 12.9], [0.02, 13.5]], w: 1.05, y: [10.0, 11.6], hoist: false, coping: TRIM}], more: all(course([5.35], 'dark', 0.12, 0.05), portal(1.1, 1.05, 4.75, TRIM)), g: {windows: [win(3.1, 1.25, 2.6, 4.85), win(5.1, 1.25, 2.6, 4.85)], doors: doors(0.6, 1, 'dark', 1.0)}, doorTop: 4.6},
    // no. 345 (1934)
    {k: BROWN, S: storeys([5.5, 8.65, 11.8], [7.6, 10.8, 13.95]), e: 15.4, slope: roof(15.4, 2.3, 1.7), foot: 4.7, heads: FLAT, bays: at([1.25, 3.2, 5.2, 7.1], 1.35), more: all(cornice(15.4, 0.35, 0), course([5.35, 8.5, 11.65], STONE, 0.12, 0.06), ...[1.25, 3.2, 5.2, 7.1].map(t => hoistless(t, 15.75, 0.9))), g: base(8.36, 'dark', {shops: [shop(2.4, 7.9, 'dark', 0.7, 3.4, 0.8)], doors: doors(0.7, 1, WOOD, 0.95)})},
    // no. 347 (1905): ochre brick, a canted white bay under a pointed gable, a dormer beside it
    {k: OCHRE, S: storeys([4.7, 7.95, 11.2], [6.95, 10.1, 13.5]), e: eO, slope: roof(eO, 0.9, 1.0), foot: 4.1, heads: FLAT, gutter: 'coping', bays: [{t: 1.35, w: 1.1}, {t: 3.75, w: 2.35}], tops: [{m: 8.35, half: [[2.85, 15.3], [2.85, 15.9], [2.1, 16.4], [0.4, 18.0]], w: 1.5, y: [14.6, 16.0], n: 2, hoist: false, coping: 'dark'}],
      more: all(p => { p.box(0, 5.45, 14.55, 15.2, 0, 0.35, TRIM); p.box(0, 5.45, 15.2, 15.3, 0, 0.5, TRIM); }, hoist(3.1, 15.2, 1.4, 1.15), course([4.25, 7.6, 10.75], STONE, 0.14, 0.05, [0, 6.6]), bay(b, {...BRICK, wall: TRIM, arch: TRIM}, [[7.0, 0], [7.45, 0.6], [9.25, 0.6], [9.7, 0]], bayS.map(([y0, y1]) => [y0, y1]), 4.2, 14.1, {lid: 0.3})), g: base(11.29, 'dark', {shops: [shop(2.6, 5.9, 'dark', 0.6, 3.3, 0.7), shop(7.4, 10.8, 'dark', 0.6, 3.3, 0.7)], doors: [...doors(0.5, 2, WOOD, 0.85), ...doors(6.2, 1, 'dark', 0.9)]})},
    // no. 355 (1906): orange brick, balconies under a steep gable
    {k: ORANGE, S: storeys([5.2, 8.65, 12.1], [7.5, 11.0, 14.4]), e: 15.9, slope: roof(15.9, 1.7, 1.3), foot: 4.8, heads: FLAT, gutter: 'coping', bays: [{t: 2.05, w: 2.15, door: 0, wide: 2.7}, ...at([4.75, 6.95], 1.2)], tops: [{m: 2.05, half: [[1.95, 16.0], [1.95, 17.0], [0.45, 19.6]], w: 0.8, y: [15.7, 16.9], also: [[1.2, 0.35], [2.9, 0.35]], hoist: false, coping: STONE}],
      more: all(p => { p.box(4.05, 8.26, 15.35, 15.9, 0, 0.3, TRIM); p.box(4.05, 8.26, 15.9, 16.0, 0, 0.5, TRIM); p.box(1.65, 2.45, 19.5, 20.3, -0.3, 0.05, STONE); }, hoistless(6.0, 16.35, 1.6, 3), course([4.65], STONE, 0.16, 0.06)), g: {windows: [win(4.75, 1.2, 2.15, 4.4), win(6.95, 1.2, 2.15, 4.4)], doors: doors(1.1, 2, WOOD, 0.9)}, doorTop: 4.0},
    // no. 357 (1904): the same brick, white glazed doors across the first floor
    {k: ORANGE, S: storeys([5.4, 9.75, 13.1], [8.4, 12.0, 15.2]), e: 17.0, slope: roof(17.0, 0.4, 1.2), foot: 4.7, heads: FLAT, bays: [...on([0], [{t: 2.75, w: 3.7}, {t: 6.85, w: 2.45}]), ...on([1, 2], at([1.6, 3.8], 1.15)), {t: 6.85, w: 2.1, door: 0, wide: 2.8, floors: [1, 2]}], more: all(cornice(17, 0.7, 1.0), p => { p.box(5.45, 8.6, 17.0, 19.0, -2.2, -0.12, ORANGE.wall); p.box(5.35, 8.7, 19.0, 19.15, -2.3, 0, STONE); p.slab(rect(6.1, 7.95, 17.35, 18.5), -0.11, -0.04, TRIM, [rect(6.2, 6.97, 17.45, 18.4), rect(7.08, 7.85, 17.45, 18.4)]); p.face(rect(6.15, 7.9, 17.4, 18.45), [], -0.09, 'glass'); }, p => { for (const t of [1.55, 2.75, 3.95]) p.box(t - 0.07, t + 0.07, 5.0, 8.5, 0, 0.09, TRIM); p.box(0.85, 8.1, 5.0, 5.35, 0, 0.1, TRIM); }, course([4.5, 8.75, 12.6], STONE, 0.16, 0.07)), g: {paint: [[0, 8.85]], col: STONE, windows: [win(1.5, 1.2, 2.0, 4.0), win(3.75, 1.2, 2.0, 4.0)], doors: doors(5.85, 2, WOOD, 0.95)}, doorTop: 4.0},
    // its wing of 1978: brown brick over an open passage
    {k: BROWN, S: storeys([5.2, 8.5, 12.2], [7.0, 9.9, 13.5]), e: 15.1, slope: roof(15.1, 0.2, 0.4), foot: 4.9, heads: FLAT, bays: [...on([1], at([1.1, 2.95, 5.05], 1.45)), ...on([0], at([5.05], 1.45)), ...on([2], at([0.95, 2.4, 3.85, 5.3], 1.4))], more: p => { p.slab(rect(0.15, 4.0, 5.1, 7.95), 0, 0.1, 'copper'); p.box(0, 6.13, 14.95, 15.1, 0, 0.05, STONE); }, g: {paint: [[0, 6.13]], col: 'dark', windows: [win(5.0, 1.6, 0.9, 3.4)]}},
    // no. 353 (17th century): a low black house with a white passage to the yard, a tiled roof with one hoist dormer
    {k: BLACK, S: storeys([3.6], [5.3]), e: 6.3, slope: roof(6.3, 2.9, 2.6), foot: 3.3, heads: FLAT, bays: at([0.8, 2.2, 3.95, 5.8, 7.4], 1.1), more: all(cornice(6.3, 0.45, 0), hoist(3.95, 6.3, 1.5, 1.2), p => { p.face(rect(0.35, 2.6, 0.05, 2.65), [], 0.03, 'slate'); for (const [t0, t1, y0, y1] of [[0.1, 0.35, 0, 2.9], [2.6, 2.95, 0, 2.9], [0.35, 2.6, 2.65, 2.9]]) p.box(t0, t1, y0, y1, 0, 0.1, TRIM); }, portal(3.95, 1.0, 2.9)), g: {windows: [win(5.8, 1.15, 0.7, 2.85), win(7.4, 1.15, 0.7, 2.85)], doors: dk(3.5, 1, 0.9)}, doorTop: 2.75},
    // nos. 363 and 365: the wing again, its three windows over the ground floor
    {k: BROWN, S: storeys([5.2, 8.5, 12.2], [7.0, 9.9, 13.5]), e: 15.1, slope: roof(15.1, 0.2, 0.4), foot: 4.9, heads: FLAT, bays: [...on([0, 1], at([1.05, 3.3, 5.2], 1.45)), ...on([2], at([0.95, 2.4, 3.85, 5.3], 1.4))], more: course([4.05], STONE, 0.14, 0.05, [2.4, 6.1]), g: {windows: [win(1.35, 0.75, 1.0, 3.2), win(3.3, 1.45, 0.9, 3.2), win(5.2, 1.45, 0.9, 3.2)]}},
  ]);
}
/** A low window box on the roof slope, `n` panes wide. */
function hoistless(t: number, y: number, w: number, n = 1): Piece {
  return p => { const g = w / n; p.box(t - w / 2 - 0.08, t + w / 2 + 0.08, y, y + 1.05, -1.6, -0.25, TRIM); for (let i = 0; i < n; i++) p.face(rect(t - w / 2 + i * g + 0.05, t - w / 2 + (i + 1) * g - 0.05, y + 0.14, y + 0.92), [], -0.235, 'glass'); };
}

export function buildOve367Row(_w: number, _d: number, b: BuildingTools) {
  const T = [1.2, 3.05, 4.9], Q = [1.05, 2.85, 4.75, 6.6];
  loose(b, STREET, [[[-1.13, -7.55], [-5.01, -6.05]], [[-5.01, -6.05], [-9.56, -4.29]], [[-46.96, 10.25], [-52.38, 12.36]], [[-52.38, 12.36], [-59.84, 15.27]], [[-59.84, 15.27], [-63.78, 16.80]]], [
    // nos. 367 (black) and 369: small houses with one window under the cornice
    {k: BLACK, S: storeys([4.15, 6.6], [5.9, 7.95]), e: 8.7, slope: roof(8.7, 0.5, 1.2), foot: 3.6, heads: FLAT, bays: [...on([0], at([1.35, 2.95], 1.25)), ...on([1], at([2.15], 1.05))], more: cornice(8.7, 0.35, 0), g: {windows: [win(1.2, 0.95, 1.0, 3.1)], doors: doors(2.65, 1, 'dark', 0.95)}},
    {k: BROWN, S: storeys([4.65, 7.0], [6.4, 8.4]), e: 9.3, slope: roof(9.3, 0.6, 1.2), foot: 4.0, heads: FLAT, bays: [...on([0], at([1.4, 3.4], 1.25)), ...on([1], at([2.4], 0.95))], more: all(cornice(9.3, 0.6, 0), stoop(1.3, 1.3, 0.8, 3.7, TRIM)), g: {windows: [win(3.4, 1.3, 1.5, 3.7)]}},
    // no. 383 (1888): a dark arched entrance beside two windows
    {k: BROWN, S: storeys([5.5, 8.5], [7.5, 10.4]), e: 11.9, slope: roof(11.9, 1.1, 1.0), foot: 4.9, heads: ARCH, bays: at(T, 1.1), more: all(cornice(11.9, 0.85, 1.4), hoist(2.95, 11.9, 1.6, 1.1), course([5.0], STONE, 0.12, 0.05), stoop(1.25, 1.7, 1.2, 4.4)), g: {windows: [win(T[1], 1.1, 2.3, 4.45), win(T[2], 1.1, 2.3, 4.45)]}},
    // no. 385 (1883): four windows wide, a broad pediment over the middle
    {k: BROWN, S: storeys([5.55, 8.5], [7.5, 10.4]), e: 12.3, slope: roof(12.3, 1.2, 1.4), foot: 5.0, heads: ARCH, bays: at(Q, 1.0), more: all(cornice(12.3, 0.85, 1.2), hoist(4.0, 12.3, 1.3, 2.4)), g: base(8.0, TRIM, {windows: [win(1.6, 1.9, 1.9, 4.0), win(5.55, 1.9, 1.9, 4.0)], doors: [...dk(2.95, 1, 0.95), ...dk(6.85, 1, 0.85)]}), doorTop: 3.9},
    // no. 387 (1886)
    {k: BROWN, S: storeys([4.8, 7.8], [6.65, 9.65]), e: 11.6, slope: roof(11.6, 1.3, 1.0), foot: 4.1, heads: ARCH, bays: at([1.25, 3.0], 1.1), more: all(cornice(11.6, 0.85, 1.2), hoist(1.3, 11.6, 1.6, 1.15), course([4.1], STONE, 0.12, 0.05)), g: {windows: [win(1.25, 1.1, 1.35, 3.3)], doors: dk(2.3, 2, 0.75)}, doorTop: 3.3},
  ]);
}

export const OVERTOOM_337: Record<string, (w: number, d: number, b: BuildingTools) => void> = {'ove-337-355': buildOve337Row, 'ove-367-387': buildOve367Row};
