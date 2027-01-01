/**
 * Weteringschans, the loose houses between the 1980s blocks: nos. 10-14, 34-40, 71-77, 84-128, 91-99, 151-181 (1864-1905). One line per house in
 * the words of amsterdam-1910-row.ts and amsterdam-1870-row.ts. Nos. 34-40 are one front four times, nos. 95 and 97 a mirrored pair of 1879
 * under white timber gables, nos. 122-124 and 126-128 mirrored pairs of town houses.
 *
 * Sizes were read off rectified panoramas of 2019-01 to 2025-09 (Gemeente Amsterdam, CC BY 4.0). The ground floor of no. 77 is an awning on all of them.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, type Look, type Slope} from './amsterdam-1900/pieces';
import {BAND, BRICK, doors, GREY, PAINT, shop, STONE, TERRA, TRIM, win, WOOD, type Bay, type Head} from './amsterdam-1910-row';
import {all, at, balustrade, basement, cornice, course, glassAttic, juliet, lids, loose, moulds, piers, portal, quoins, storeys, stripes, surrounds, whiteBalcony, type Line, type Piece} from './amsterdam-1870-row';

const STREET = 'Weteringschans', BROWN: Look = {...BRICK, arch: 'sandstone'}, BLACK: Look = {...BRICK, wall: BAND, arch: BAND}, RED: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, REDFRAME: Look = {...RED, frame: TERRA, sash: TERRA};
const WHITE: Look = {...BRICK, wall: TRIM, arch: TRIM, roof: TERRA};
const FLAT: Head[] = ['flat', 'flat', 'flat'], BLOCKS: Head[] = ['blocks', 'blocks', 'blocks'];
const roof = (e: number, up = 1.6, lean = 0.9): Slope => ({eaves: e, roof: e + up, lean});

/* Nos. 10-14: two narrow wings and a gabled house between them. */
const WING = storeys([6.1, 10.1, 13.45], [8.7, 12.4, 16.1]), pairs = (ts: number[], f: number): Bay[] => ts.map(t => ({t, pair: 0.36, w: 0.46, floors: [f], head: 'white'}));
const wing: Omit<Line, 'g'> = {S: WING, e: 17.8, slope: roof(17.8, 1.9), foot: 5.6, heads: ['arch', 'arch', 'white'], bays: [...at([1.45, 3.4], 1.1).map(v => ({...v, floors: [0, 1]})), ...pairs([1.4, 3.35], 2)], lucarnes: [{t: 2.4, w: 1.35}],
  more: all(cornice(17.8, 1.0, 0.3), course([5.5, 9.6, 13.1], TRIM, 0.18, 0.12), stripes([1.45, 3.4], [6.3, 7.6, 8.9, 10.3, 11.5, 12.5], 1.4), juliet([1.45, 3.4], 6.15), stripes([1.4, 3.35], [14.2, 15.4, 16.3], 1.5), basement([1.45, 3.4], 1.0)), g: {windows: [win(1.45, 1.1, 2.1, 4.8), win(3.4, 1.1, 2.1, 4.8)]}};
export function buildWeteringschans10Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[8.85, 3.03], [4.91, -0.02]], [[6.14, -1.61], [0.58, -5.91]], [[-0.65, -4.32], [-4.77, -7.51]]], [
    wing,
    {S: storeys([6.55, 10.0, 13.9], [8.7, 12.1, 16.2]), e: 17.6, slope: roof(17.6, 1.9), foot: 5.6, heads: ['white', 'blocks', 'white'], bays: [...at([1.6, 3.65, 5.65]).map(v => ({...v, floors: [0, 1]})), ...pairs([1.6, 3.65, 5.65], 2)],
      tops: [{m: 3.5, half: [[2.6, 18.2], [2.6, 20.2], [1.35, 20.4], [1.05, 21.3], [0.6, 22.2]], w: 1.05, y: [17.9, 19.6], coping: TRIM, hoist: false}],
      more: all(cornice(17.6, 0.5, 0.35), cornice(14.0, 0.8, 0.45), course([9.6], TRIM, 0.3, 0.14), stripes([1.6, 3.65, 5.65], [2.6, 3.8, 5.0], 1.35), stripes([1.6, 3.65, 5.65], [7.5, 11.0, 12.3], 1.35), stripes([1.6, 3.65, 5.65], [14.9, 16.4], 1.5), basement([3.65, 5.65], 1.0), p => balcony(p, {...BROWN, sill: TRIM}, {t: 3.5, w: 6.7, top: 6.4, corbel: 'bracket', gap: 0.22})),
      g: {windows: [win(3.65, 1.15, 2.1, 4.9), win(5.65, 1.15, 2.1, 4.9)], doors: doors(1.2, 1, WOOD, 0.85)}},
    wing,
  ]);
}

/* Nos. 34-40 (1905 in the register, a front of about 1880): two windows a floor under hood moulds, white corner stones, a stone ground floor. */
const four = (a: number, ground: Line['g'], pipe?: number): Line => ({S: storeys([5.1, 8.05, 11.1], [7.05, 10.0, 13.05]), e: 14.95, pipe, foot: 4.7, bays: at([a, a + 2.0], 1.22), lucarnes: [{t: a + 1.0, w: 1.3}],
  more: all(cornice(14.95, 1.35, 0), moulds([a, a + 2], 1.22, 7.05), moulds([a, a + 2], 1.22, 10.0), moulds([a, a + 2], 1.22, 13.05), quoins([0.3, 4.55], 4.95, 13.4), course([4.65], TRIM, 0.2, 0.18), course([7.75, 10.8], TRIM, 0.12, 0.08, [a - 0.75, a + 2.75])), g: {paint: [[0, 4.88]], col: STONE, ...ground}});
export function buildWeteringschans34Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[5.73, -8.17], [1.25, -10.02]], [[1.25, -10.02], [-3.15, -11.79]], [[-3.15, -11.79], [-7.68, -13.62]], [[-7.68, -13.62], [-12.24, -15.45]]], [
    four(1.5, {shops: [shop(1.75, 3.35, 'dark', 0.6, 3.5, 0)], doors: [...doors(0.6, 1, 'dark', 0.85), ...doors(3.75, 1, 'dark', 0.85)]}),
    four(1.45, {windows: [win(2.75, 0.75, 1.9, 4.1), win(3.95, 0.75, 1.9, 4.1)], doors: doors(0.5, 2, WOOD, 0.66)}),
    four(1.55, {windows: [win(2.95, 0.75, 1.9, 4.1), win(4.05, 0.75, 1.9, 4.1)], doors: doors(0.65, 2, WOOD, 0.66)}),
    four(1.55, {windows: [win(1.2, 0.75, 1.9, 4.1), win(2.4, 0.75, 1.9, 4.1)], doors: doors(3.2, 2, WOOD, 0.66)}),
  ]);
}

/* Nos. 71, 73 and 77. */
export function buildWeteringschans71Row(_w: number, _d: number, b: BuildingTools) {
  const T = [1.5, 3.5, 5.45];
  loose(b, STREET, [[[-7.17, 4.57], [-2.59, 8.15]], [[-2.59, 8.15], [2.95, 12.47]], [[7.73, 16.34], [13.44, 20.64]]], [
    {S: storeys([5.5, 8.4, 11.45], [7.6, 10.7, 13.65]), e: 15.0, slope: roof(15.0, 0.6, 1.6), foot: 4.6, bays: [{t: 1.1}, {t: 2.9, door: 0, floors: [0, 1], w: 1.1}, {t: 2.9, floors: [2], w: 1.1}, {t: 4.7}], tops: [{m: 2.91, half: [[2.85, 15.2], [2.3, 15.4], [1.75, 15.85], [1.45, 16.4], [1.35, 17.05], [0.95, 17.1], [0.9, 17.45], [0.55, 17.85], [0.15, 18.0]], w: 1.1, y: [14.5, 16.2], coping: STONE, hoist: false}],
      more: all(juliet([1.1, 4.7], 5.55), juliet([2.9], 11.5), basement([2.9, 4.7])), g: {windows: [win(2.9, 1.15, 2.4, 4.4), win(4.7, 1.15, 2.4, 4.4)], doors: doors(0.5, 2, 'dark', 0.68)}},
    {S: storeys([6.45, 10.2, 13.9], [8.85, 12.55, 15.8]), e: 18.4, slope: roof(18.4), foot: 5.7, heads: ['arch', 'arch', 'field'], bays: [{t: T[0], w: 1.25}, {t: T[1], w: 1.2, door: 0, wide: 2.1, floors: [0, 1]}, {t: T[1], w: 1.25, floors: [2]}, {t: T[2], w: 1.25}], lucarnes: [{t: 3.5, w: 1.6}],
      more: all(cornice(18.4, 0.7, 0), piers([0.35, 6.67], 5.7, 17.4, 0.66), course([5.6, 9.45], TRIM, 0.14, 0.1), stripes(T, [6.7, 7.8, 10.6, 11.7, 14.1, 15.1, 15.9], 1.4), balustrade(0.85, 2.15, 5.85, 0.55), balustrade(4.8, 6.1, 5.85, 0.55), balustrade(0.85, 2.15, 9.75, 0.55), balustrade(4.8, 6.1, 9.75, 0.55), basement([3.5, 5.4])),
      g: {windows: [win(3.5, 1.25, 2.5, 4.9), win(5.4, 1.25, 2.5, 4.9)], doors: doors(0.92, 2, WOOD, 0.84)}},
    {k: RED, S: storeys([5.4, 9.7], [8.2, 12.1]), e: 14.0, slope: roof(14.0, 1.9), foot: 4.5, bays: [{t: 1.7, w: 1.25}, {t: 3.85, w: 1.25, door: 0, wide: 2.4, floors: [0]}, {t: 3.85, w: 1.25, floors: [1]}, {t: 5.95, w: 1.25}], lucarnes: [{t: 3.85, w: 1.7}],
      more: all(cornice(14.0, 0.95, 0.4), quoins([0.3, 6.85], 4.6, 13.0), moulds([1.7, 3.85, 5.95], 1.25, 12.1), course([9.15], TRIM, 0.24, 0.14), course([5.0], TRIM, 0.3, 0.1)), g: {shops: [shop(0.5, 6.6, 'dark', 0.5, 3.4, 0.7)]}},
  ]);
}

/* Nos. 84 and 94-102 (1873-1879). */
export function buildWeteringschans84Row(_w: number, _d: number, b: BuildingTools) {
  const A = [1.1, 3.2, 5.45, 7.15], C = [1.7, 4.6, 6.5], D = [1.2, 3.5, 5.75, 8.5, 10.75, 13.0], YELLOW: Look = {...RED, arch: 'sandstone'}, GREYED: Look = {...REDFRAME, arch: STONE};
  loose(b, STREET, [[[7.55, -4.42], [-6.85, -5.87]], [[-13.85, -6.58], [-22.55, -7.44]], [[-22.55, -7.44], [-30.49, -8.23]], [[-63.70, -11.66], [-69.91, -12.13]]], [
    {k: RED, S: storeys([5.8, 9.4, 12.9], [8.3, 11.6, 15.1]), e: 17.3, slope: roof(17.3, 1.7), foot: 4.9, heads: ['arch', 'blocks', 'blocks'], bays: [...at([D[0], D[2], D[3], D[5]], 1.4), ...at([D[1], D[4]], 1.4).map(v => ({...v, floors: [1, 2]}))], oriels: [D[1], D[4]].map(t => ({t, w: 2.1, on: [0], depth: 0.75, white: true})), lucarnes: [{t: D[1], w: 1.6}, {t: D[4], w: 1.6}],
      more: all(cornice(17.3, 1.45, 1.4), stripes(D, [6.2, 7.3, 9.6, 10.7, 11.8, 13.2, 14.3, 15.2], 1.55), course([5.0], TRIM, 0.16, 0.1), basement([D[1], D[4]], 1.3)),
      g: {windows: [win(D[0], 1.3, 2.2, 4.3), win(D[1], 1.4, 2.2, 4.3), win(D[4], 1.4, 2.2, 4.3), win(D[5], 1.3, 2.2, 4.3)], doors: [...doors(5.35, 2, 'dark', 0.74), ...doors(7.75, 2, 'dark', 0.74)]}, doorTop: 3.6},
    {k: YELLOW, S: storeys([6.6, 10.2], [9.0, 12.3]), e: 14.2, slope: roof(14.2, 1.3), foot: 5.8, bays: at(A, 1.12), tops: [{m: 3.2, half: [[1.5, 14.6], [1.3, 15.5], [0.8, 16.8], [0.8, 17.3], [0.95, 17.5], [0.95, 18.0], [0, 18.8]], w: 0.95, y: [14.1, 16.0], coping: TRIM, hoist: false}], lucarnes: [{t: 6.2, w: 1.15}],
      more: all(cornice(14.2, 0.4, 0), course([6.3, 10.0], TERRA, 0.14, 0.12), stripes(A, [2.9, 4.1, 5.1], 1.25, STONE), stripes(A, [6.9, 7.9, 9.1, 10.5, 11.4, 12.4, 13.2], 1.25, STONE), p => p.box(2.0, 4.3, 5.6, 6.2, 0, 0.12, STONE), basement([5.45, 7.15])),
      g: {windows: [win(1.1, 1.12, 2.8, 5.1), win(5.45, 1.12, 2.8, 5.1), win(7.15, 1.12, 2.8, 5.1)], doors: doors(2.7, 1, 'dark', 1.0)}},
    {k: GREYED, S: storeys([6.7, 10.6], [9.2, 13.1]), e: 14.95, slope: roof(14.95, 1.2), foot: 5.9, heads: FLAT, bays: at(C, 1.3), tops: [{m: 1.7, half: [[1.5, 15.1], [1.5, 16.2], [0.2, 17.4]], w: 0.95, y: [15.2, 16.15], round: true, coping: STONE, hoist: false}],
      more: all(cornice(14.95, 0.75, 0.9), surrounds(C, {sill: 6.7, head: 9.2, floor: 6}, 1.3, STONE), surrounds(C, {sill: 10.6, head: 13.1, floor: 10}, 1.3, STONE), course([5.7, 9.75, 13.6], STONE, 0.24, 0.12), stripes(C, [7.1, 8.3, 11.0, 12.2, 13.0, 3.0, 4.2], 1.7, STONE), piers([0.4, 3.05, 7.75], 0.4, 14.2, 0.36, 0.1, STONE), balustrade(3.4, 7.8, 15.0, 0.9, STONE), portal(1.75, 1.45, 4.6, STONE, true), basement([4.6, 6.5])),
      g: {windows: [win(4.6, 1.3, 2.4, 5.2), win(6.5, 1.3, 2.4, 5.2)], doors: doors(1.05, 1, WOOD, 1.4)}, doorTop: 4.2},
    {k: {...RED, arch: 'sandstone'}, S: storeys([4.7, 8.2], [7.0, 10.4]), e: 11.3, slope: roof(11.3, 2.6, 1.4), foot: 3.9, bays: [{t: 2.0, w: 2.5, floors: [0], head: 'flat'}, {t: 5.2, w: 0.95}, {t: 1.25, w: 1.15, floors: [1]}, {t: 2.95, w: 1.15, floors: [1]}],
      tops: [{m: 2.1, half: [[2.0, 11.45], [1.05, 13.4], [1.05, 14.6]], w: 1.15, y: [11.7, 13.5], hoist: false}], lucarnes: [{t: 5.1, w: 1.0}], more: all(cornice(11.3, 0.35, 0), course([7.7], TRIM, 0.2, 0.12), course([3.95], TRIM, 0.5, 0.2, [0.6, 3.4]), stripes([2.0, 5.2], [5.2, 6.3], 2.7), stripes([1.25, 2.95, 5.2], [8.6, 9.6, 10.5], 1.25)),
      g: {windows: [win(1.35, 1.2, 1.2, 3.1), win(2.7, 1.2, 1.2, 3.1)], doors: doors(4.7, 1, WOOD, 0.95)}},
  ]);
}

/* Nos. 91-99 (1879-1893): five town houses, no two alike but for the timbered pair. */
const chalet = (m: number, w: number, d: number, bow: boolean): Line => ({S: storeys([6.4, 9.9], [8.6, 12.5]), e: 14.5, slope: roof(14.5, 1.5, 1.6), foot: 5.7, k: bow ? BROWN : {...BROWN, roof: TERRA}, bays: [{t: w, w: 1.1, grid: true}, {t: m, w: 1.3, side: 1.05, door: 0, wide: bow ? 1.8 : 3.5, floors: [0]}], oriels: [{t: m, w: 3.0, on: [1], depth: 0.95, white: true, up: 14.15}],
  tops: [{m, half: [[2.05, 14.6], [0.02, 18.6]], w: 1.15, y: [14.85, 16.2], barge: true, hoist: false}], attic: 14.75, more: all(cornice(14.5, 0.3, 0), course([5.95], STONE, 0.14, 0.08)),
  g: {windows: [win(m - 0.85, 1.15, 2.7, 5.0), win(m + 0.85, 1.15, 2.7, 5.0)], doors: doors(d, 2, WOOD, 0.62)}, doorTop: 4.4});
export function buildWeteringschans91Row(_w: number, _d: number, b: BuildingTools) {
  const Q = [0.85, 1.75, 3.25, 4.15, 5.25, 6.15], ROMAN: Look = {...WHITE, roof: 'slate'}, N = [1.1, 3.0];
  loose(b, STREET, [[[-8.04, 3.28], [-2.37, 7.69]], [[-2.30, 7.82], [2.76, 11.88]], [[2.76, 11.88], [7.95, 16.00]], [[7.95, 16.00], [13.09, 20.14]], [[13.09, 20.14], [18.43, 24.43]]], [
    {k: ROMAN, S: storeys([7.35, 11.3], [9.85, 12.45]), e: 14.5, slope: roof(14.5, 2.0), foot: 6.4, heads: ['flat', 'round'], bays: [{t: 3.75, w: 1.5, floors: [0]}, {t: 5.75, w: 1.5, floors: [0]}, ...Q.map((t): Bay => ({t, w: 0.6, floors: [1]}))], oriels: [{t: 1.3, w: 2.1, on: [0], depth: 0.75, white: true}], lucarnes: [{t: 1.3, w: 1.2}],
      more: all(cornice(14.5, 1.0, 0.45), course([10.4, 10.85, 6.3], TRIM, 0.28, 0.14), balustrade(2.75, 6.8, 6.75, 0.55), surrounds([3.75, 5.75], {sill: 7.35, head: 9.85, floor: 7}, 1.5), stripes(Q, [11.45, 11.95, 12.9], 0.8, 'greyBrick'), stripes([1.3, 3.75, 5.75], [7.6, 8.3, 9.0, 9.7], 1.9, 'greyBrick'), stripes([1.45, 3.6, 5.65], [1.6, 2.4, 3.6, 4.4, 5.2], 1.75, 'greyBrick'), portal(1.45, 1.15, 4.2), course([2.4], TRIM, 0.9, 0.06, [2.8, 6.7])),
      g: {windows: [win(3.6, 1.45, 3.5, 5.5), win(5.65, 1.45, 3.5, 5.5)], doors: doors(0.9, 1, 'dark', 1.1)}, doorTop: 3.9},
    {S: storeys([6.4, 10.2], [8.55, 12.1]), e: 13.7, slope: roof(13.7, 2.0), foot: 5.6, heads: ['white', 'white'], bays: [...N.flatMap((t): Bay[] => [{t, w: 1.2, grid: true}]), {t: 5.25, w: 1.3, floors: [1], grid: true}], oriels: [{t: 5.25, w: 1.7, on: [0], depth: 0.35, white: true}], lucarnes: [{t: 1.1, w: 0.9}],
      tops: [{m: 4.4, half: [], line: [[2.2, 16.0], [3.85, 16.05], [3.9, 18.2], [6.45, 18.2]], w: 1.4, n: 2, at: 5.2, also: [[3.0, 0.8]], y: [13.95, 15.4], coping: TRIM, hoist: false}],
      more: all(course([5.65, 9.9], TRIM, 0.24, 0.12), course([13.2], TRIM, 0.3, 0.14), stripes([1.1, 3.0, 5.25], [6.7, 7.6, 10.6, 11.4, 12.5], 1.35), stripes([1.1, 3.0, 5.25], [3.4, 4.2, 5.0], 1.3), p => { p.box(3.75, 6.6, 18.15, 18.75, -0.1, 0.25, TRIM); for (const t of [4.3, 4.9, 5.5, 6.1]) p.box(t - 0.17, t + 0.17, 16.55, 17.45, 0, 0.02, 'green'); }, balustrade(4.6, 5.9, 9.95, 0.5)),
      g: {windows: [win(1.1, 1.2, 2.9, 4.75), win(3.0, 1.2, 2.9, 4.75)], doors: doors(4.7, 1, 'dark', 1.15)}, doorTop: 3.8},
    chalet(4.4, 1.2, 0.6, true), chalet(2.1, 5.3, 4.65, false),
    {S: storeys([6.4, 9.8, 13.5], [8.7, 12.2, 15.7]), e: 16.2, foot: 5.7, heads: ['flat', 'arch', 'flat'], bays: [{t: 1.15, w: 1.35}, {t: 3.25, w: 1.3, floors: [1, 2]}, {t: 5.4, w: 1.35}], oriels: [{t: 3.25, w: 2.2, on: [0], depth: 0.65}],
      tops: [{m: 3.42, half: [[3.38, 16.8], [2.95, 16.85], [2.95, 17.25], [2.5, 17.3], [2.5, 17.7], [2.0, 17.75], [0.55, 20.0], [0.55, 20.4]], w: 1.05, y: [16.95, 18.75], round: true, coping: STONE, hoist: false}],
      more: all(course([13.15], STONE, 0.2, 0.12), stripes([1.15, 3.25, 5.4], [5.9, 7.2, 8.0, 10.2, 11.3], 1.5, 'sandstone'), whiteBalcony(3.25, 2.2, 9.8), course([2.0], STONE, 0.2, 0.12, [0, 4.4]), basement([1.1, 3.25])), g: {windows: [win(1.1, 1.35, 2.6, 5.0), win(3.25, 1.35, 2.6, 5.0)], doors: doors(4.75, 2, WOOD, 0.72)}, doorTop: 4.3},
  ]);
}

/* Nos. 112-128 (1872-1900). */
const villa = (ts: number[], door: number, left: boolean, k: Look): Line => { const m = ts[1]; return {k, S: storeys([7.0, 11.45], [9.6, 13.4]), e: 15.7, slope: roof(15.7, 1.3), foot: 6.2, heads: ['flat', 'white'], bays: at(ts, 1.15), tops: [{m: 0, half: [], line: left ? [[0, 18.7], [1.4, 18.7], [2.2, 17.4], [2.75, 15.9]] : [[4.65, 15.9], [5.2, 17.4], [6.0, 18.7], [7.36, 18.7]], w: 1.15, y: [15.8, 17.3], at: ts[left ? 0 : 2], coping: TRIM, hoist: false}],
  more: all(cornice(15.7, 1.6, 0.62), surrounds(ts, {sill: 7, head: 9.6, floor: 7}, 1.15), surrounds(ts, {sill: 11.45, head: 13.4, floor: 11}, 1.15), lids([ts[0], ts[2]], 10.0, 1.15), moulds([m], 1.2, 9.95), stripes(ts, [7.2, 11.6, 13.7], 1.5), course([10.9], TRIM, 0.16, 0.1), course([6.2], STONE, 0.2, 0.16), balustrade(0.1, 7.3, 6.4, 0.5, STONE), whiteBalcony(m, 2.3, 6.25), portal(door, 1.0, 3.5), basement(ts.filter(t => Math.abs(t - door) > 1), 1.0)),
  g: {paint: [[0, 7.36]], col: STONE, windows: ts.filter(t => Math.abs(t - door) > 1).map(t => win(t, 1.2, 2.7, 5.3)), doors: doors(door - 0.5, 1, WOOD, 1.0)}}; };
const twin = (k: Look, point: boolean): Line => ({k, S: storeys([6.3, 10.3], [8.9, 12.5]), e: 14.65, slope: roof(14.65, 1.6), foot: 5.75, heads: BLOCKS, bays: at([1.7, 3.9, 6.2], 1.3),
  more: all(cornice(14.65, 1.1, 0), glassAttic(3.85, 5.3, 5, 14.75, 16.8), course([5.85, 9.95], TRIM, 0.18, 0.12), course([13.0], TRIM, 0.16, 0.1), stripes([1.7, 3.9, 6.2], [6.6, 7.6, 8.5, 10.7, 11.8], 1.45), stripes([1.7, 3.9, 6.2], [2.0, 3.2, 4.2], 1.45), whiteBalcony(3.9, 2.1, 6.35), ...(point ? [lids([3.9], 9.05, 1.35, true)] : [moulds([3.9], 1.35, 9.05)]), portal(6.2, 1.1, 4.0, TRIM, point), quoins([0.25, 7.25], 5.9, 13.6), basement([1.7, 3.9])),
  g: {windows: [win(1.7, 1.3, 2.6, 5.1), win(3.9, 1.3, 2.6, 5.1)], doors: doors(5.7, 1, WOOD, 1.0)}, doorTop: 3.7});
export function buildWeteringschans112Row(_w: number, _d: number, b: BuildingTools) {
  const G = [1.5, 3.5, 5.6, 8.0, 10.1, 12.1];
  loose(b, STREET, [[[4.48, -8.81], [-2.85, -9.52]], [[-2.85, -9.52], [-10.21, -10.27]], [[-10.21, -10.27], [-17.72, -11.06]], [[-17.72, -11.06], [-25.15, -11.80]], [[-48.65, -14.12], [-54.49, -14.60]], [[-61.49, -15.29], [-74.88, -16.62]]], [
    villa([1.6, 3.9, 6.25], 6.25, false, RED), villa([1.35, 3.7, 6.0], 1.35, true, RED), twin(BROWN, true), twin(REDFRAME, true),
    {k: {...RED, wall: 'greyBrick'}, S: storeys([5.5, 8.6], [7.3, 10.7]), e: 12.7, slope: roof(12.7, 1.9), foot: 4.7, heads: BLOCKS, bays: at([1.3, 2.9, 4.5], 1.15), more: all(cornice(12.7, 1.15, 0), stripes([1.3, 2.9, 4.5], [5.7, 6.7, 9.0, 9.9], 1.3), course([8.3], STONE, 0.14, 0.1)), lucarnes: [{t: 2.9, w: 0.8, flat: true, h: 0.9}],
      g: {paint: [[0, 5.85]], col: PAINT, shops: [shop(0.75, 4.0, PAINT, 0.8, 3.7, 0.5)], doors: doors(4.6, 1, TERRA, 0.8)}},
    {S: storeys([5.4, 9.0, 12.6], [7.6, 11.2, 14.5]), e: 16.8, slope: roof(16.8, 1.3), foot: 4.5, heads: BLOCKS, bays: G.map((t, i) => i === 1 || i === 4 ? {t, w: 1.15, door: 0} : {t, w: 1.2}), lucarnes: [{t: 3.5, w: 1.6}, {t: 10.1, w: 1.6}],
      more: all(cornice(16.8, 0.4, 0.5), course([8.75, 12.3], STONE, 0.16, 0.1), course([15.5], STONE, 0.14, 0.08), p => { for (const [a, z] of [[0, 0.7], [4.1, 4.55], [12.8, 13.4]]) p.box(a, z, 0.1, 1.75, 0, 0.06, TRIM); }),
      g: {windows: [win(1.5, 1.2, 1.95, 3.95), win(3.5, 1.2, 1.95, 3.95), win(10.1, 1.2, 1.95, 3.95), win(12.1, 1.2, 1.95, 3.95), win(5.1, 0.85, 3.0, 4.0), win(8.5, 0.85, 3.0, 4.0)], doors: [...doors(4.65, 1, TERRA, 0.9), ...doors(6.15, 1, 'dark', 1.3), ...doors(8.05, 1, TERRA, 0.9)]}, doorTop: 2.6},
  ]);
}

/* Nos. 151 and 157, 163-171, 179-181: older and lower. */
export function buildWeteringschans151Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[-6.22, 4.16], [-1.03, 8.31]], [[13.53, 12.80], [21.65, 13.71]]], [
    {k: BLACK, S: storeys([3.75, 8.2, 11.6], [6.6, 10.3, 13.0]), e: 15.6, slope: roof(15.6, 0.4, 1.6), foot: 3.5, heads: ['arch', 'flat', 'flat'], bays: at([1.25, 3.2, 5.2], 1.15), lucarnes: [{t: 3.2, w: 1.2}], more: all(cornice(15.6, 1.5, 0.5, 0.2), moulds([1.25, 3.2, 5.2], 1.15, 6.6), juliet([1.25, 3.2, 5.2], 3.85), course([3.35], TRIM, 0.2, 0.16), p => balcony(p, BLACK, {t: 3.2, w: 1.7, top: 7.9, corbel: 'bracket', gap: 0.2})),
      g: {paint: [[0, 6.6]], col: PAINT, windows: [win(3.2, 0.95, 1.0, 2.8), win(5.1, 0.95, 1.0, 2.8)], doors: doors(0.8, 1, WOOD, 0.95)}},
    {S: storeys([4.0, 7.2, 10.3], [6.1, 9.2, 12.1]), e: 14.0, slope: roof(14.0), foot: 3.6, bays: at([1.55, 3.95, 6.35], 1.6), lucarnes: [{t: 3.95, w: 1.7}], more: all(cornice(14.0, 1.4, 2.4), course([3.4], TRIM, 0.18, 0.14)), g: {paint: [[0, 8.15]], col: PAINT, shops: [shop(2.8, 7.7, PAINT, 0.7, 2.75, 0)], doors: doors(0.65, 2, 'dark', 0.8)}},
  ]);
}
const middle: Piece = all(piers([0.35, 3.3, 5.8, 8.85], 4.4, 12.2, 0.5, 0.14, TRIM), moulds([1.55, 7.6], 1.2, 6.9), moulds([1.55, 7.6], 1.2, 10.5), course([7.75], TRIM, 0.16, 0.1), cornice(13.0, 1.0, 0), whiteBalcony(4.55, 2.6, 8.15));
export function buildWeteringschans163Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[-1.62, 2.27], [7.55, 3.18]], [[58.96, 8.71], [64.69, 9.30]], [[64.69, 9.30], [74.44, 10.42]]], [
    {k: {...BROWN, frame: BAND, sash: BAND}, deep: 6.4, S: storeys([4.5, 8.1], [6.9, 10.5]), e: 13.0, slope: roof(13.0, 1.0, 1.5), foot: 4.3, bays: at([1.55, 4.55, 7.6], 1.2), lucarnes: [{t: 4.55, w: 1.6, flat: true, h: 1.8}], more: middle, g: {shops: [shop(0.4, 3.0, TERRA, 0.6, 2.8, 1.2), shop(3.3, 5.8, TERRA, 0.5, 2.8, 1.2), shop(6.1, 8.75, TERRA, 0.6, 2.8, 1.2)]}},
    {k: {...WHITE, roof: 'slate'}, S: storeys([4.95, 8.5], [6.9, 10.2]), e: 11.4, slope: roof(11.4, 2.0, 0.4), foot: 4.3, heads: FLAT, bays: [{t: 3.4, w: 2.1}], more: all(cornice(11.4, 0.4, 0), glassAttic(3.4, 2.4, 3, 11.55, 13.3)), g: {shops: [shop(0.15, 1.35, TERRA, 0.6, 3.1, 0.7), shop(2.03, 5.3, TERRA, 0.6, 3.1, 0.7)], paint: [[0, 5.7]], col: PAINT}},
    {k: WHITE, S: storeys([4.95], [6.85]), e: 8.7, slope: roof(8.7, 2.6, 1.8), foot: 4.4, heads: FLAT, bays: at([1.45, 3.2, 5.0, 6.85, 8.65], 0.95), more: all(cornice(8.7, 0.3, 0), glassAttic(5.0, 5.6, 6, 8.85, 10.6)), g: {shops: [shop(2.1, 9.2, 'dark', 0.5, 3.3, 0.6)], paint: [[0, 9.75]], col: PAINT, doors: doors(0.6, 1, WOOD, 0.8)}},
  ]);
}
export function buildWeteringschans179Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[-7.23, 11.96], [-2.15, 12.49]], [[-2.15, 12.49], [2.82, 13.01]]], [
    {S: storeys([4.8, 8.1], [6.65, 9.6]), e: 11.3, slope: {eaves: 11.3, roof: 12.5, lean: 1.8}, foot: 4.2, heads: FLAT, bays: at([1.0, 2.55, 4.2], 1.05), lucarnes: [{t: 2.6, w: 1.2, flat: true, h: 1.4}], more: all(cornice(11.3, 0.85, 0), surrounds([4.2], {sill: 4.8, head: 6.65, floor: 4}, 1.05), surrounds([4.2], {sill: 8.1, head: 9.6, floor: 8}, 1.05), course([4.05], TRIM, 0.14, 0.1)), g: {paint: [[0, 5.1]], col: PAINT, windows: [win(1.0, 0.95, 1.1, 3.2), win(2.6, 0.95, 1.1, 3.2)], doors: doors(3.75, 1, 'dark', 0.95)}},
    {S: storeys([3.9, 7.2, 10.4], [6.1, 9.3, 12.4]), e: 14.6, slope: {eaves: 14.6, roof: 15.4, lean: 1.8}, foot: 3.7, heads: ['blocks', 'blocks', 'blocks'], bays: at([1.5, 3.75], 1.6), lucarnes: [{t: 2.6, w: 1.4}], more: all(cornice(14.6, 1.3, 2.4), course([3.45], TRIM, 0.16, 0.12)), g: {paint: [[0, 5.0]], col: PAINT, windows: [win(3.65, 1.7, 0.95, 3.0)], doors: doors(0.5, 2, 'dark', 0.78)}},
  ]);
}

export const WETERINGSCHANS_2: Record<string, (w: number, d: number, b: BuildingTools) => void> = {
  'wet-10-14': buildWeteringschans10Row, 'wet-34-40': buildWeteringschans34Row, 'wet-71-77': buildWeteringschans71Row, 'wet-84-102': buildWeteringschans84Row, 'wet-91-99': buildWeteringschans91Row,
  'wet-112-128': buildWeteringschans112Row, 'wet-151-157': buildWeteringschans151Row, 'wet-163-171': buildWeteringschans163Row, 'wet-179-181': buildWeteringschans179Row,
};
