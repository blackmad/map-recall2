/**
 * Marnixstraat, its loose houses of 1871 to 1930 between the blocks of the 1980s and 1990s: nos. 78-82, 107-119, 150, 182-188, 218-242, 283-317,
 * 346-356, 372-403. One line per house in the words of amsterdam-1910-row.ts and amsterdam-1870-row.ts. Nos. 297-303 are one front four times,
 * nos. 117-119 twice, nos. 352-356 three times, and the school at no. 317 is two windowed bays set down five times.
 *
 * Sizes were read off rectified panoramas of 2019-01 to 2025-07 (Gemeente Amsterdam, CC BY 4.0). A tram hid no. 188 below its top floor: its lower
 * floors follow no. 184. No. 354 could not be seen head on: it follows nos. 352 and 356 at both sides.
 */
import type {BuildingTools} from './cultural-builders';
import {archRing, blockBody, type Look, type Slope} from './amsterdam-1900/pieces';
import {BAND, BRICK, doors, GREY, PAINT, shop, STONE, TERRA, TRIM, win, WOOD, type Bay, type Head} from './amsterdam-1910-row';
import {all, at, balustrade, basement, cornice, course, glassAttic, juliet, loose, moulds, piers, portal, quoins, shells, storeys, stripes, surrounds, type Line, type Piece} from './amsterdam-1870-row';

const STREET = 'Marnixstraat', BROWN: Look = {...BRICK, arch: 'sandstone'}, BLACK: Look = {...BRICK, wall: BAND, arch: BAND}, RED: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, WHITE: Look = {...BRICK, wall: TRIM, arch: TRIM};
/** The two leaves of a stable or store door in the ground storey: no shop stands behind it. */
const stable = (t0: number, t1: number, h: number) => [[t0, (t0 + t1) / 2 - 0.03], [(t0 + t1) / 2 + 0.03, t1]].map(([a, z]) => ({t0: a, t1: z, leaf: 'dark' as const, flat: true, h}));
const BLOCKS: Head[] = ['blocks', 'blocks', 'blocks'], roof = (e: number, up = 1.5, lean = 0.9): Slope => ({eaves: e, roof: e + up, lean});

export function buildMarnixstraat78Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[4.01, 11.75], [8.47, 0.33]]], [
    {S: storeys([3.75, 6.4, 9.15], [5.5, 8.2, 10.9]), e: 12.7, slope: roof(12.7, 1.0, 1.6), foot: 3.45, gutter: 'arcade', bays: [1.55, 3.3, 5.0, 7.2, 9.0, 10.7].map((t, i): Bay => i % 3 === 1 ? {t, w: 1.1, door: 0} : {t, w: 1.15}), tops: [3.3, 9.0].map(m => ({m, half: [[0.98, 13.7], [0.55, 13.75], [0.55, 14.15]], w: 1.1, y: [11.85, 13.3]})),
      g: {shops: [shop(2.1, 5.3, PAINT, 0.6, 2.7, 0.35), shop(8.2, 11.6, PAINT, 0.6, 2.7, 0.35)], doors: [...doors(0.7, 1, 'dark', 0.95), ...doors(6.2, 1, PAINT, 0.95)]}, doorTop: 2.7},
  ]);
  // the end of the same front: one more shop, its house door and a third gable
  loose(b, STREET, [[[8.47, 0.33], [10.69, -5.35]]], [
    {S: storeys([3.75, 6.4, 9.15], [5.5, 8.2, 10.9]), e: 12.7, slope: roof(12.7, 1.0, 1.6), foot: 3.45, gutter: 'arcade', bays: [{t: 1.3, w: 1.15}, {t: 3.05, w: 1.1, door: 0}, {t: 4.8, w: 1.15}], tops: [{m: 3.05, half: [[0.98, 13.7], [0.55, 13.75], [0.55, 14.15]], w: 1.1, y: [11.85, 13.3]}],
      g: {shops: [shop(0.4, 3.5, PAINT, 0.6, 2.7, 0.35)], doors: doors(4.1, 1, 'dark', 0.95)}, doorTop: 2.7},
  ]);
}
/** Nos. 117 and 119. */
const plainThree: Line = {k: RED, S: storeys([3.8, 6.6, 9.4], [5.6, 8.4, 11.2]), e: 13.4, slope: roof(13.4, 0.9, 1.3), foot: 3.5, bays: at([1.5, 3.1, 4.75], 1.12), lucarnes: [{t: 3.1, w: 1.35}], more: all(cornice(13.4, 0.85, 0), piers([0.2, 5.75], 0.3, 12.5, 0.36, 0.08), course([0.3], STONE, 0.75, 0.05, [0.4, 4.1])), g: {windows: [win(1.5, 1.12, 1.15, 2.95), win(3.1, 1.12, 1.15, 2.95)], doors: doors(4.2, 1, 'dark', 1.1)}, doorTop: 2.95};
export function buildMarnixstraat107Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[-4.98, -5.21], [-7.18, 0.39]], [[-16.01, 22.83], [-18.20, 28.35]], [[-18.20, 28.35], [-20.40, 33.88]]], [
    {S: storeys([5.2, 8.1, 11.1], [7.15, 10.1, 13.2]), e: 15.3, slope: roof(15.3, 0.9), foot: 4.7, bays: at([1.45, 3.2, 4.95], 1.2), pipe: 0.3, more: all(cornice(15.3, 1.1, 0.4), glassAttic(3.3, 3.5, 4, 15.45, 16.85)), g: {windows: [win(3.2, 1.2, 2.3, 4.2), win(4.95, 1.2, 2.3, 4.2)], doors: doors(0.85, 2, 'dark', 0.66)}, doorTop: 4.2},
    plainThree, plainThree,
  ]);
}
/** No. 150, the white Gothic house: round-headed windows, a pointed one in the gable, a row of small arches under the gutter. */
export function buildMarnixstraat150Row(_w: number, _d: number, b: BuildingTools) {
  const R = [2.95, 7.6, 10.7, 13.75, 18.45];
  loose(b, STREET, [[[2.78, 11.12], [6.79, -9.93]]], [
    {k: WHITE, S: storeys([4.3], [7.05]), e: 9.2, slope: {eaves: 9.2, roof: 10.0, lean: 2.6}, foot: 4.0, gutter: 'coping', heads: ['round'], bays: at(R, 1.35), lucarnes: [{t: 2.95, w: 1.35}, {t: 18.3, w: 1.35}], tops: [{m: 10.7, half: [[1.55, 10.55], [1.15, 10.55], [0.15, 11.6]], w: 0.85, y: [9.35, 10.45], round: true, coping: TRIM, hoist: false}],
      more: all(cornice(9.2, 0.55, 0.45), course([8.5], STONE, 0.14, 0.1), moulds(R, 1.35, 6.6, STONE, 0.62), course([3.55], TRIM, 0.2, 0.14), piers([0.35, 5.2, 16.2, 21.05], 0.3, 8.6, 0.6, 0.14, TRIM), p => { for (const t of [2.95, 7.6, 13.75, 18.45]) p.box(t - 0.62, t + 0.62, 2.95, 3.3, 0, 0.08, STONE); }), chimneys: [[20.2, 12.4]],
      g: {windows: [2.95, 7.6, 13.75, 18.45].map(t => win(t, 1.35, 0.6, 2.7)), doors: doors(10.05, 1, 'dark', 1.3)}, doorTop: 2.7},
  ]);
}
const T184 = [1.3, 3.0, 4.7];
export function buildMarnixstraat182Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[8.33, -0.16], [6.05, -5.50]], [[6.05, -5.50], [3.55, -11.38]], [[3.55, -11.38], [1.28, -16.73]], [[1.28, -16.73], [-1.18, -22.50]]], [
    {S: storeys([5.3, 8.9, 12.4], [7.5, 11.0, 13.95]), e: 15.3, slope: roof(15.3), foot: 4.6, bays: at([1.5, 3.2, 4.9]), lucarnes: [{t: 3.2, w: 1.5, flat: true, h: 1.6}], more: cornice(15.3, 0.5, 0), g: {shops: [shop(1.7, 4.2, GREY, 0.6, 3.4, 0.6)], doors: [...doors(0.5, 1, 'dark', 0.9), ...doors(4.5, 1, 'dark', 0.9)]}},
    {k: RED, S: storeys([5.2, 8.9, 12.2], [7.6, 11.05, 14.1]), e: 14.8, slope: roof(14.8), foot: 4.65, heads: ['field', 'field', 'field'], bays: [{t: 2.05, w: 3.0}, {t: 5.35, w: 1.0, head: 'arch'}], tops: [{m: 2.05, half: [[2.0, 15.4], [1.7, 16.0], [1.15, 17.6], [1.15, 18.5]], w: 1.35, n: 2, y: [15.6, 17.0], coping: STONE}],
      more: all(course([11.6], STONE, 0.14, 0.12, [0.2, 3.9]), course([4.65], STONE, 0.3, 0.2, [0.2, 3.9]), cornice(14.8, 0.3, 0)), g: {paint: [[0, 6.4]], col: PAINT, doors: [...doors(0.95, 3, WOOD, 0.72), ...doors(4.35, 2, 'dark', 0.72)]}, doorTop: 3.1},
    {S: storeys([4.85, 8.45, 11.55], [7.05, 10.5, 13.5]), e: 14.7, slope: roof(14.7), foot: 4.55, bays: at(T184, 1.18), lucarnes: [{t: 3.0, w: 1.6, flat: true, h: 1.9}], more: all(cornice(14.7, 0.55, 0), piers([0.15, 5.65], 0.2, 4.4, 0.3, 0.1, 'dark')), g: {paint: [[0, 5.82]], col: 'dark', shops: [shop(1.8, 4.2, 'dark', 0.6, 3.3, 0.6)], doors: [...doors(0.75, 1, PAINT, 0.85), ...doors(4.5, 1, 'dark', 0.85)]}},
    {k: RED, S: storeys([4.9, 8.2, 11.4], [7.0, 10.35, 13.05]), e: 14.6, slope: roof(14.6), foot: 4.5, heads: BLOCKS, bays: [{t: 1.0, w: 1.1}, {t: 2.8, w: 1.1, door: 0, floors: [0, 1]}, {t: 2.8, w: 1.1, floors: [2]}, {t: 4.6, w: 1.1}], lucarnes: [{t: 2.95, w: 1.5, flat: true, h: 1.4}],
      more: all(cornice(14.6, 1.05, 1.4), stripes([1.0, 2.8, 4.6], [5.1, 6.0, 7.05, 8.4, 9.4, 11.6, 12.5], 1.35), course([11.0], TRIM, 0.14, 0.1), stripes([1.0, 2.8, 4.6], [1.6, 2.4, 3.3], 1.3)), g: {windows: [win(2.8, 1.15, 1.8, 3.8), win(4.6, 1.15, 1.8, 3.8)], doors: doors(0.35, 2, 'dark', 0.65)}, doorTop: 3.5},
  ]);
}

/** Nos. 218 to 242: low ground floors with a garage, and the door bay reaching up into the first floor. */
const LOW = storeys([2.95, 6.1, 9.35], [5.0, 8.25, 11.5]), UP = [1, 2];
export function buildMarnixstraat218Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[8.48, -1.39], [6.44, -6.09]], [[3.38, -13.28], [1.15, -18.53]], [[1.15, -18.53], [-1.07, -23.74]]], [
    {S: storeys([3.1, 5.8, 8.6], [4.75, 7.6, 10.4]), e: 11.8, slope: roof(11.8, 0.9), foot: 2.8, bays: [{t: 1.05, w: 1.8, floors: [0]}, {t: 0.85, w: 1.0, floors: UP}, {t: 2.25, w: 1.0, floors: UP}, {t: 3.75, w: 1.0, floors: UP}], lucarnes: [{t: 2.25, w: 1.1}], more: all(cornice(11.8, 0.35, 0), course([2.5], STONE, 0.4, 0.08, [0.1, 2.0]), p => { for (const t of [3.25, 4.0]) archRing(p, {t, w: 0.6, sill: 3.2, spring: 3.9, crown: 4.2}, STONE, {th: 0.1}); }),
      g: {piers: true, doors: [...doors(2.65, 2, 'dark', 0.76), ...stable(0.25, 1.9, 2.3)]}, doorTop: 2.7},
    {S: LOW, e: 13.4, slope: roof(13.4, 1.3), foot: 2.75, heads: ['arch', 'flat', 'flat'], bays: [{t: 1.2, w: 1.15, floors: UP}, {t: 2.95, w: 1.1}, {t: 4.55, w: 1.15}], lucarnes: [{t: 2.95, w: 1.4}], more: all(cornice(13.4, 0.85, 0), juliet([2.95], 6.15), juliet([2.95], 9.4), portal(1.2, 1.5, 3.0, STONE), course([4.0], STONE, 0.45, 0.06, [0.4, 2.0]), stripes([1.2, 2.95, 4.55], [11.65], 1.3, 'sandstone')),
      g: {piers: true, doors: [...doors(0.45, 2, 'dark', 0.72), ...stable(3.0, 4.6, 2.15)]}, doorTop: 2.5},
    {S: LOW, e: 12.9, slope: roof(12.9, 1.4), foot: 2.75, heads: BLOCKS, bays: [{t: 1.2, w: 1.15}, {t: 2.85, w: 1.1}, {t: 4.5, w: 1.15, floors: UP}], tops: [{m: 2.85, half: [[1.95, 13.2], [0.55, 15.9], [0.55, 16.7]], w: 1.1, y: [12.3, 14.3], round: true, coping: STONE, hoist: false}],
      more: all(cornice(12.9, 0.25, 0), juliet([2.85], 6.15), juliet([2.85], 9.4), portal(4.6, 1.5, 3.0, STONE), course([4.0], STONE, 0.45, 0.06, [3.75, 5.4]), course([13.55], STONE, 0.2, 0.04, [0.9, 2.2]), course([13.55], STONE, 0.2, 0.04, [3.5, 4.8])), g: {piers: true, doors: [...doors(3.85, 2, 'dark', 0.72), ...stable(1.2, 2.9, 2.15)], paint: [[0.2, 3.6]], col: STONE}, doorTop: 2.5},
  ]);
}
export function buildMarnixstraat236Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[7.93, -0.61], [5.94, -5.24]], [[1.99, -14.42], [-0.01, -19.07]]], [
    {S: storeys([3.1, 6.3, 9.45], [5.15, 8.3, 11.4]), e: 13.4, slope: roof(13.4), foot: 2.95, heads: BLOCKS, bays: [{t: 0.95, w: 1.1}, {t: 2.35, w: 1.1}, {t: 3.85, w: 1.1, floors: UP}], lucarnes: [{t: 2.35, w: 1.3, flat: true, h: 1.8}], more: all(cornice(13.4, 1.1, 1.4), juliet([2.35], 6.35), juliet([2.35], 9.5), course([2.7], STONE, 0.24, 0.12, [0, 3.0]), portal(3.85, 1.05, 3.3, STONE, true)), g: {paint: [[0, 3.1]], col: STONE, piers: true, doors: [...doors(3.35, 1, 'dark', 1.0), ...stable(0.7, 2.55, 1.95)]}, doorTop: 2.8},
    {S: storeys([4.0, 6.85, 9.7], [5.95, 8.75, 11.55]), e: 13.2, slope: roof(13.2, 1.0), foot: 3.6, bays: at([0.75, 2.15, 3.6], 1.05), lucarnes: [{t: 2.15, w: 1.3}], more: cornice(13.2, 1.05, 0.9), g: {piers: true, doors: [...doors(2.7, 2, 'dark', 0.68), ...stable(0.2, 1.9, 2.75)]}, doorTop: 2.75},
  ]);
}

/** Nos. 297 to 303, one front four times, and the painted house at nos. 283 to 287. */
const slim = (dark: number, w = 1.45): Line => ({S: storeys([3.7, 6.65, 9.7], [5.7, 8.6, 11.65]), e: 13.8, slope: roof(13.8, 1.0), foot: 3.35, bays: at([1.65, 3.45], 1.15), lucarnes: [{t: 2.55, w: 1.1}], more: all(cornice(13.8, 1.05, 0), course([3.15], STONE, 0.16, 0.08), piers([0.35], 3.4, 12.8, 0.55, 0.08), course([0.1], STONE, 0.6, 0.05, [0, dark - 0.1])), g: {windows: [win(3.35, w, 0.75, 2.8)], doors: doors(dark, 2, 'dark', 0.62)}, doorTop: 2.7});
export function buildMarnixstraat283Row(_w: number, _d: number, b: BuildingTools) {
  const F = [1.35, 4.2, 6.55, 9.6, 12.65, 15.0, 17.15];
  loose(b, STREET, [[[-1.82, -12.75], [-8.10, 4.10]], [[-14.91, 20.98], [-16.57, 25.20]], [[-16.57, 25.20], [-18.21, 29.33]], [[-18.21, 29.33], [-19.84, 33.47]], [[-19.90, 33.60], [-20.77, 37.77]]], [
    {S: storeys([5.55, 9.85], [8.3, 12.05]), e: 13.9, slope: roof(13.9, 1.3), foot: 5.1, bays: [...at([5.4, 13.8], 3.4).map(v => ({...v, floors: [0], grid: true})), ...at([1.35, 17.15], 0.95).map(v => ({...v, floors: [0]})), {t: 9.6, w: 1.6, floors: [0]}, ...at(F, 1.2).map(v => ({...v, floors: [1]}))],
      tops: [{m: 9.6, half: [[1.5, 16.6], [0.1, 17.3]], w: 1.3, y: [13.8, 15.9], coping: TRIM, hoist: false}], more: all(cornice(13.9, 1.1, 0), glassAttic(5.4, 3.6, 4, 14.05, 15.3), glassAttic(13.8, 3.6, 4, 14.05, 15.3), course([9.35, 5.05], TRIM, 0.18, 0.12), piers([0.33, 2.25, 8.35, 10.85, 16.1, 17.85], 5.2, 12.9, 0.26, 0.1, TRIM), portal(9.6, 1.6, 3.7, TRIM, true)),
      g: {paint: [[0, 18.0]], col: GREY, windows: [win(4.3, 1.1, 0.95, 3.5), win(5.45, 1.1, 0.95, 3.5), win(6.6, 1.1, 0.95, 3.5), win(12.7, 1.1, 0.95, 3.5), win(13.85, 1.1, 0.95, 3.5), win(15.0, 1.1, 0.95, 3.5)], doors: [...doors(0.95, 1, 'dark', 0.85), ...doors(8.85, 1, 'dark', 1.5), ...doors(16.75, 1, 'dark', 0.85)]}, doorTop: 3.4},
    slim(0.85), slim(0.75), slim(0.75), slim(0.45, 1.6),
  ]);
}

/** Nos. 307 to 317: the corner house of 1886 with white shells over its windows, and the school of 1884 beside it. */
const SHELL = storeys([4.9, 8.65], [7.3, 10.95]), SCHOOL = storeys([6.3, 11.3], [9.0, 13.8]);
const corner = (ts: number[], ground: Line['g'], more: Piece, rest: Partial<Line>): Line => ({k: RED, S: SHELL, e: 13.35, slope: roof(13.35), foot: 4.35, heads: ['flat', 'flat'], bays: at(ts, 1.35), more: all(cornice(13.35, 1.25, 1.7), shells(ts, 7.3, 1.35), shells(ts, 10.95, 1.35), stripes(ts, [5.5, 6.5, 7.5, 9.35, 10.3, 11.2], 1.5), course([4.35], TRIM, 0.4, 0.12), course([8.25], TRIM, 0.2, 0.14), more), ...rest, g: ground});
/** One bay of the school: three windows a floor between white posts under blind arches; `deep` the bays that stand forward. */
const school = (ts: number[], deep: boolean, rest: Partial<Line> & {g?: Line['g']} = {}): Line => ({k: {...RED, arch: TRIM}, S: SCHOOL, e: 17.1, slope: roof(17.1, 1.3), foot: 5.2, heads: ['flat', 'flat'], bays: at(ts, 1.32).map(v => ({...v, grid: true})),
  more: all(cornice(17.1, 0.75, 0.32), p => { for (const t of ts) { archRing(p, {t, w: 1.5, sill: 12, spring: 14.5, crown: 15.35}, TRIM, {th: 0.24}); p.face([[t - 0.6, 14.5], [t + 0.6, 14.5], [t + 0.4, 15.05], [t, 15.25], [t - 0.4, 15.05]], [], 0.03, TERRA); } }, course([5.2, 9.9, 10.5], TRIM, 0.3, 0.16), course([14.2], TRIM, 0.24, 0.1),
    deep ? all(surrounds(ts, SCHOOL[0], 1.5), surrounds(ts, SCHOOL[1], 1.5), balustrade(ts[0] - 0.75, ts[2] + 0.75, 5.55, 0.65)) : stripes(ts, [6.6, 7.5, 8.4, 11.6, 12.5, 13.4], 1.5)),
  ...rest, g: rest.g ?? {windows: ts.map(t => win(t, 1.32, 1.55, 4.5))}});
export function buildMarnixstraat307Row(_w: number, _d: number, b: BuildingTools) {
  const ST = [2.6, 6.0, 8.35, 11.75], N = [3.9, 6.35, 8.9, 13.05, 15.5, 18.0];
  const S5: Line = corner(N, {windows: [win(8.9, 1.3, 1.1, 3.4), win(13.05, 1.3, 1.1, 3.4), win(15.5, 1.3, 1.1, 3.4), win(18.0, 1.3, 1.1, 3.4), win(3.9, 1.3, 1.1, 3.4), win(6.35, 1.3, 1.1, 3.4)]}, stripes(N, [1.6, 2.6], 1.5), {lucarnes: [{t: 6.35, w: 1.5}, {t: 15.5, w: 1.5}], bare: true});
  loose(b, STREET, [[[-8.59, -10.56], [-11.21, 3.42]], [[13.07, -6.51], [-8.59, -10.56]], [[-11.57, 5.37], [-13.11, 13.46]], [[-12.56, 13.56], [-13.97, 20.98]], [[-14.30, 20.91], [-15.14, 25.30]], [[-14.81, 25.37], [-16.23, 32.80]], [[-16.78, 32.70], [-18.32, 40.78]]], [
    corner(ST, {windows: [win(6.0, 1.35, 1.7, 3.55), win(8.35, 1.35, 1.7, 3.55)], doors: [...doors(2.15, 1, WOOD, 0.9), ...doors(11.35, 1, WOOD, 0.9)]}, all(portal(2.6, 1.2, 3.1), portal(11.8, 1.2, 3.1), quoins([0.3, 13.95], 0.4, 12), stripes(ST, [1.6, 3.0], 1.9)), {lucarnes: [{t: 2.6, w: 0.95}, {t: 11.7, w: 0.95}], tops: [{m: 7.2, half: [[1.6, 13.7], [1.5, 15.8], [0.95, 15.9], [0.9, 16.8], [0.5, 17.3], [0.1, 17.45]], w: 1.1, n: 2, y: [13.45, 14.6], coping: TRIM, hoist: false}], doorTop: 2.6, bare: true}),
    S5,
    school([2.35, 4.35, 6.3], true, {tops: [{m: 4.3, half: [[1.6, 17.3], [1.0, 18.6], [1.0, 19.0], [1.6, 19.1], [1.6, 20.2]], w: 1.3, n: 2, y: [17.2, 18.6], coping: TRIM, hoist: false}]}),
    school([1.65, 3.75, 5.95], false),
    school([1.4, 3.1], false, {tops: [{m: 2.23, half: [[1.85, 17.3], [1.5, 18.4], [1.5, 20.4], [0.1, 21.4]], w: 1.4, n: 2, y: [17.4, 19.1], coping: TRIM, hoist: false}], g: {doors: doors(1.45, 2, 'dark', 0.76)}, doorTop: 3.6}),
    school([1.5, 3.65, 5.9], false),
    school([1.9, 3.85, 5.85], true, {lucarnes: [{t: 3.85, w: 1.6}]}),
  ]);
  blockBody(b, [[-8.59, -10.56], [-11.21, 3.42], [10.45, 7.47], [13.07, -6.51]], [0, 3], roof(13.35), RED.wall, 'copper');
}

/** Nos. 346 to 356: three dark fronts with white courses, a wooden bay and a round arch in the gable, and one red front with a stepped gable. */
const STRIPED = [1.15, 3.4, 5.55], tall = (k: Look): Line => ({k, S: storeys([5.85, 9.1, 12.5], [7.8, 11.0, 14.3]), e: 16.0, slope: roof(16.0), foot: 5.0, heads: ['blocks', 'blocks', 'blocks'], bays: [{t: 1.15, w: 1.15}, {t: 3.4, w: 1.15, floors: [2]}, {t: 5.55, w: 1.15}], oriels: [{t: 3.4, w: 2.3, on: [0, 1], depth: 0.6}],
  tops: [{m: 3.45, half: [[3.42, 17.0], [2.95, 17.05], [0.3, 20.5], [0.05, 20.7]], w: 0.98, at: 2.35, also: [[4.35, 0.98]], y: [16.0, 17.65], coping: k.wall === BAND ? BAND : STONE, hoist: false}],
  more: all(stripes(STRIPED, [6.2, 7.0, 7.8, 9.4, 10.2, 11.0, 12.8, 13.6, 14.35], 1.35), stripes([2.35, 4.35], [16.4, 17.0], 1.2), course([15.85], TRIM, 0.22, 0.14), stripes([1.15, 3.3], [2.7, 3.5, 4.3], 1.35), p => { archRing(p, {t: 3.45, w: 5.2, sill: 15, spring: 16.3, crown: 18.9}, 'sandstone', {th: 0.2}); p.face(Array.from({length: 12}, (_, i): [number, number] => [3.45 + 0.4 * Math.cos(i * Math.PI / 6), 18.6 + 0.4 * Math.sin(i * Math.PI / 6)]), [], 0.03, TRIM); }, portal(5.45, 1.05, 3.4, TRIM), basement([1.15, 3.3])),
  g: {windows: [win(1.15, 1.2, 2.5, 4.55), win(3.3, 1.2, 2.5, 4.55)], doors: doors(4.95, 1, TERRA, 1.0)}, doorTop: 3.2});
export function buildMarnixstraat346Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[9.17, 0.60], [7.45, -6.12]], [[7.45, -6.12], [5.58, -12.78]], [[5.58, -12.78], [3.47, -19.37]], [[3.47, -19.37], [1.05, -25.65]]], [
    tall(BLACK), tall(BROWN), tall(BROWN),
    {k: RED, S: storeys([5.75, 9.2, 12.65], [7.9, 11.3, 14.75]), e: 15.6, slope: roof(15.6, 1.2), foot: 5.1, bays: [{t: 1.2, w: 1.15}, {t: 3.2, w: 1.15, floors: [2]}, {t: 5.2, w: 1.15}], oriels: [{t: 3.2, w: 2.5, on: [0, 1], depth: 0.75, white: true}],
      tops: [{m: 3.25, half: [[2.9, 17.3], [2.15, 17.3], [2.15, 18.3], [1.45, 18.3], [1.45, 19.3], [0.62, 19.3], [0.62, 20.3]], w: 1.95, n: 3, y: [16.3, 17.9], coping: STONE, hoist: false}], more: all(course([12.2], STONE, 0.14, 0.12), stripes([1.2, 3.2, 5.2], [6.4, 7.3, 9.8, 10.8, 13.3, 14.3], 1.3, 'sandstone'), basement([1.2, 3.2])), g: {windows: [win(1.2, 1.2, 2.2, 4.4), win(3.2, 1.4, 2.2, 4.4)], doors: doors(4.55, 2, TERRA, 0.6)}, doorTop: 3.2},
  ]);
}

/** Nos. 372 (two painted houses, one hotel), 382 (a white warehouse), 384, 386, 383 and 401-403. */
export function buildMarnixstraat372Row(_w: number, _d: number, b: BuildingTools) {
  const MAROON: Look = {...BRICK, wall: TERRA, arch: TERRA}, H = [1.4, 3.3, 5.2];
  const hotel = (up: number, ground: Line['g']): Line => ({k: MAROON, S: storeys([4.7 + up, 7.75 + up, 10.75 + up], [6.75 + up, 9.9 + up, 13.0 + up]), e: 14.5, slope: roof(14.5, 1.2), foot: 4.3, heads: BLOCKS, bays: [{t: H[0], w: 1.05}, {t: H[1], w: 1.05, door: 0, floors: [0, 1]}, {t: H[1], w: 1.05, floors: [2]}, {t: H[2], w: 1.05}], lucarnes: [{t: H[1], w: 1.45}], more: all(cornice(14.5, 0.4, 1.2), course([3.75], TERRA, 0.2, 0.1)), g: ground});
  loose(b, STREET, [[[9.97, 0.03], [7.95, -6.95]], [[3.77, -25.59], [2.52, -31.87]], [[2.52, -31.87], [1.24, -38.18]]], [
    {k: WHITE, S: storeys([3.4, 6.0, 8.7, 11.4], [4.95, 7.7, 10.3, 13.0]), e: 13.6, slope: roof(13.6, 2.6, 2.2), foot: 3.3, bays: [{t: 1.0, w: 0.8}, {t: 3.3, w: 1.5}, {t: 5.6, w: 0.8}], tops: [{m: 3.6, half: [], line: [[0, 18.0], [1.1, 18.75], [1.9, 18.6], [2.3, 17.7], [4.9, 17.7], [5.3, 18.6], [6.1, 18.75], [7.2, 18.0]], w: 1.5, n: 2, at: 3.3, y: [14.1, 15.7], coping: TRIM, hoist: false}],
      more: all(course([13.7], TRIM, 0.24, 0.12, [0.1, 2.2]), course([13.7], TRIM, 0.24, 0.12, [4.6, 7.1])), g: {piers: true, shops: [shop(0.75, 4.62, 'dark', 0.3, 2.3, 0), shop(5.72, 6.68, 'dark', 0.3, 2.3, 0)]}},
    hotel(0, {shops: [shop(2.35, 5.65, TERRA, 0.95, 3.4, 0.2)], doors: doors(0.6, 1, 'dark', 1.0)}), hotel(-0.15, {shops: [shop(0.4, 1.77, TERRA, 0.95, 3.4, 0.2), shop(2.34, 3.7, TERRA, 0.95, 3.4, 0.2), shop(4.13, 6.2, TERRA, 0.3, 2.7, 0.6)]}),
  ]);
}
const SIX = [1.35, 3.2, 5.05], EIGHT = [1.2, 2.9, 5.3, 7.05];
export function buildMarnixstraat384Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[9.93, -0.18], [6.87, -5.92]], [[6.87, -5.92], [1.39, -17.04]]], [
    {k: BLACK, S: storeys([4.75, 7.95, 11.35], [6.65, 10.0, 13.3]), e: 14.4, slope: roof(14.4, 1.7), foot: 4.2, heads: BLOCKS, bays: [{t: SIX[0], w: 1.15}, {t: SIX[1], w: 1.1, door: 0, floors: [0, 1]}, {t: SIX[1], w: 1.1, floors: [2]}, {t: SIX[2], w: 1.15}], lucarnes: [{t: 3.2, w: 1.4}],
      more: all(cornice(14.4, 0.8, 0.5), stripes(SIX, [5.0, 6.0, 8.3, 9.3, 11.7, 12.7], 1.4), course([10.9], TRIM, 0.16, 0.1), quoins([0.2, 6.3], 4.4, 13.4)), g: {windows: [win(1.35, 1.2, 1.5, 3.5), win(3.2, 1.2, 1.5, 3.5)], doors: doors(4.5, 1, 'dark', 1.2)}},
    {k: RED, deep: 6.2, S: storeys([4.9, 8.0, 11.3], [6.7, 9.85, 13.05]), e: 14.65, slope: roof(14.65, 1.5), foot: 4.1, heads: ['blocks', 'blocks', 'flat'], bays: at(EIGHT, 1.12), lucarnes: [{t: 6.2, w: 1.5}, {t: 2.4, w: 0.75, flat: true, h: 0.9}, {t: 10.2, w: 0.75, flat: true, h: 0.9}],
      more: all(cornice(14.65, 1.2, 0.35), course([4.05], TRIM, 0.16, 0.14), course([7.4], TRIM, 0.14, 0.1), stripes([...EIGHT, 10.4], [5.2, 6.1, 8.3, 9.3, 11.5, 12.6, 1.7, 2.7], 1.35), piers([4.1, 8.25], 0.3, 13.5, 0.5, 0.07, 'greyBrick'), balustrade(4.7, 7.65, 7.55, 0.42),
        p => { for (const [y0, y1] of [[4.95, 6.6], [7.7, 9.6], [2.2, 3.4], [11.6, 12.7]]) { p.box(9.85, 10.95, y0, y0 + 0.18, 0, 0.08, TRIM); p.box(9.85, 10.95, y1 - 0.18, y1, 0, 0.08, TRIM); for (const x of [9.85, 10.77]) p.box(x, x + 0.18, y0, y1, 0, 0.07, TRIM); } }, basement(EIGHT.slice(1))),
      g: {windows: [win(2.9, 1.12, 1.6, 3.5), win(5.3, 1.12, 1.6, 3.5), win(7.05, 1.12, 1.6, 3.5)], doors: doors(0.6, 1, WOOD, 0.95)}},
  ]);
}
export function buildMarnixstraat383(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[-10.84, 2.26], [-9.46, 8.98]]], [
    {k: BLACK, S: storeys([5.3, 8.4, 11.45], [7.2, 10.3, 13.25]), e: 15.3, slope: roof(15.3, 1.2), foot: 4.7, bays: at([0.95, 6.0], 1.15), oriels: [{t: 3.55, w: 2.4, on: [0, 1, 2], depth: 0.6, up: 14.9, white: true}], lucarnes: [{t: 3.55, w: 1.4}], more: all(cornice(15.3, 0.4, 0), course([0.4], TRIM, 1.3, 0.06, [2.4, 6.8]), basement([3.7, 5.8])),
      g: {windows: [win(3.7, 1.1, 2.3, 4.1), win(5.8, 1.1, 2.3, 4.1)], doors: doors(0.5, 2, 'dark', 0.78)}, doorTop: 3.9},
  ]);
}
const pub = (ts: number[], door: number, a: number, z: number): Line => ({k: BLACK, S: storeys([4.8, 8.35, 11.75], [7.05, 10.45, 13.7]), e: 15.95, slope: roof(15.95, 0.7), foot: 4.3, heads: BLOCKS, bays: [{t: ts[0], w: 1.12}, {t: ts[1], w: 1.1, door: 0, floors: [0, 1]}, {t: ts[1], w: 1.1, floors: [2]}, {t: ts[2], w: 1.12}], lucarnes: [{t: ts[1], w: 1.5, flat: true, h: 1.9}], more: cornice(15.95, 0.85, 0), g: {shops: [shop(a, z, 'dark', 0.5, 3.0, 0.5)], doors: doors(door, 1, TERRA, 0.95)}});
export function buildMarnixstraat401(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[-6.53, -0.90], [-3.79, 3.90]], [[-3.79, 3.90], [-1.09, 8.46]]], [pub([1.4, 3.05, 4.65], 0.6, 1.9, 5.2), pub([1.0, 2.7, 4.35], 4.1, 0.4, 3.7)]);
}

export const MARNIXSTRAAT_2: Record<string, (w: number, d: number, b: BuildingTools) => void> = {
  'mar-78-82': buildMarnixstraat78Row, 'mar-107-119': buildMarnixstraat107Row, 'mar-150': buildMarnixstraat150Row, 'mar-182-188': buildMarnixstraat182Row, 'mar-218-222': buildMarnixstraat218Row, 'mar-236-242': buildMarnixstraat236Row,
  'mar-283-303': buildMarnixstraat283Row, 'mar-307-317': buildMarnixstraat307Row, 'mar-346-356': buildMarnixstraat346Row, 'mar-372-382': buildMarnixstraat372Row, 'mar-384-386': buildMarnixstraat384Row, 'mar-383': buildMarnixstraat383, 'mar-401-403': buildMarnixstraat401,
};
