/**
 * Ferdinand Bolstraat, its houses of 1873 to 1926: one line per house in the words of amsterdam-1910-row.ts and amsterdam-1870-row.ts. Nos. 2-6 are
 * one black and white front three times, nos. 7-19 one with white end posts and a hoist dormer in the cornice, nos. 46-48 one in two colours.
 *
 * Sizes were read off rectified panoramas of 2019-01 to 2023-01 (Gemeente Amsterdam, CC BY 4.0); street corners off those of 2025. A tram hid the
 * first floor of no. 18: it follows its second. Trees hide the left of the Gerard Doustraat side of no. 19, which follows the part that shows.
 */
import type {BuildingTools} from './cultural-builders';
import {archRing, rect, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {BAND, BRICK, doors, GREY, PAINT, shop, STONE, TERRA, TILE, TRIM, win, WOOD, type Bay, type Head} from './amsterdam-1910-row';
import {all, at, cornice, course, juliet, loose, piers, storeys, stripes, surrounds, type Line, type Piece} from './amsterdam-1870-row';
import {awnings, cornerBody, doorArch, hipped, overhang, panel, rounds, stairBars} from './amsterdam-1930-row';
import type {Floor} from './clercq-84-builder';

const STREET = 'Ferdinand Bolstraat', BROWN: Look = {...BRICK, arch: 'brick'}, BLACK: Look = {...BRICK, wall: BAND, arch: BAND}, RED: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, THIRD: Look = {...BRICK, wall: 'sandstone', arch: 'sandstone'};
const FLAT: Head[] = ['flat', 'flat', 'flat'], ARCH: Head[] = ['arch', 'arch', 'arch'], BLOCKS: Head[] = ['blocks', 'blocks', 'blocks'];
const roof = (e: number, up = 1.0, lean = 1.0): Slope => ({eaves: e, roof: e + up, lean});
const floors = (...f: [number, number, number][]): Floor[] => f.map(([sill, head, floor]) => ({sill, head, floor}));
const on = (i: number[], bays: Bay[]): Bay[] => bays.map(c => ({...c, floors: i}));

/* Nos. 2-6 (1879): black brick between white posts, the middle bay white up to its dormer. No. 8 (1879): round windows under a small castle top. */
const front1879 = (g: Line['g']): Line => { const S = storeys([4.8, 8.1], [6.9, 10.2]); return {k: BLACK, S, e: 12.0, slope: roof(12, 1.1, 0.5), foot: 4.2, heads: FLAT, deep: 9.5, bays: at([0.98, 3.0, 5.02], 1.15), lucarnes: [{t: 3.0, w: 1.45, flat: true, h: 1.75}],
  more: all(cornice(12.0, 0.8, 0), panel(2.02, 3.98, 4.3, 11.3, TRIM, [[3.0, 1.15]], [[4.8, 6.9], [8.1, 10.2]]), piers([0.16, 5.84], 4.3, 11.9, 0.32, 0.14, TRIM), course([7.35, 10.75], TRIM, 0.4, 0.09), course([4.25], TRIM, 0.3, 0.14)), g}; };
export function buildBol2Row(_w: number, _d: number, b: BuildingTools) {
  const T8 = [1.4, 3.6, 5.85], S8 = storeys([5.2, 8.7], [7.1, 10.6]);
  loose(b, STREET, [[[5.22, 23.09], [5.96, 15.83]], [[5.96, 15.83], [6.65, 9.87]], [[6.65, 9.87], [7.25, 3.90]], [[7.25, 3.90], [7.86, -2.07]]], [
    {k: RED, S: S8, e: 11.9, slope: roof(11.9, 0.4, 1.2), foot: 4.6, heads: ['round', 'round'], deep: 12, bays: at(T8, 1.2), tops: [{m: 3.63, half: [[3.2, 12.2], [1.75, 13.8], [1.75, 15.2]], y: [13, 14], n: 0, coping: STONE, hoist: false}],
      more: all(course([4.75, 8.0, 8.45, 11.4], STONE, 0.16, 0.12), stripes(T8, [6.45, 9.95], 1.5, STONE), rounds([3.63], [12.75], 0.4), p => {
        for (const [t, y0, y1] of [[1.95, 11.6, 15.5], [5.3, 11.6, 15.5], [0.2, 8.2, 12.5], [7.06, 8.2, 12.5]]) { p.box(t - 0.22, t + 0.22, y0, y1, -0.1, 0.34, STONE); p.box(t - 0.3, t + 0.3, y1, y1 + 0.18, -0.16, 0.42, STONE); p.box(t - 0.12, t + 0.12, y0 - 0.35, y0, 0, 0.2, STONE); }
        for (const t of [2.55, 3.27, 3.99, 4.71]) p.box(t - 0.2, t + 0.2, 15.2, 15.6, -0.25, 0.05, 'greyBrick');
        archRing(p, {t: 3.6, w: 2.9, sill: 1, spring: 2.75, crown: 3.75}, 'greyBrick', {th: 0.3});
      }), g: {piers: true, shops: [shop(2.39, 4.55, 'dark', 0.4, 2.6, 0.25), shop(5.2, 6.16, 'dark', 0.4, 2.6, 0.25)], doors: doors(0.75, 1, 'dark', 1.05)}},
    front1879({paint: [[0, 5.98]], col: PAINT, shops: [shop(0.5, 4.6, PAINT, 0.7, 2.9, 0.5)], doors: doors(4.9, 1, PAINT, 0.7)}), front1879({shops: [shop(0.3, 5.7, 'dark', 0.8, 3.0, 0.6)]}), front1879({shops: [shop(0.3, 3.9, 'dark', 0.8, 3.1, 0.7)], doors: doors(4.5, 1, TERRA, 0.9)}),
  ]);
}

/* Nos. 18 (1900) and 16 (1875). */
export function buildBol16Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[18.45, 14.98], [19.13, 8.22]], [[19.13, 8.22], [19.92, 0.46]]], [
    {k: BROWN, S: storeys([4.8, 7.8], [6.7, 9.8]), e: 11.8, slope: roof(11.8), foot: 4.3, heads: FLAT, bays: at([1.25, 3.3, 5.35], 1.25), lucarnes: [{t: 3.3, w: 1.5}], more: cornice(11.8, 1.15, 0), g: {piers: true, shops: [shop(1.83, 6.45, 'dark', 0.6, 3.1, 0.6)], doors: doors(0.66, 1, 'dark', 0.85)}},
    {k: BLACK, S: storeys([4.8, 8.3], [7.1, 10.9]), e: 12.8, slope: roof(12.8, 0.9, 1.2), foot: 4.5, heads: FLAT, bays: at([1.65, 3.87, 6.1], 1.35), lucarnes: [{t: 3.87, w: 1.8}], more: cornice(12.8, 1.4, 0), g: {piers: true, shops: [shop(0.66, 6.28, GREY, 0.9, 3.1, 0.7)], doors: doors(6.75, 1, 'dark', 0.95)}},
  ]);
}

/* Nos. 28-38 (1875-1876): plain brown fronts in threes under a white cornice; nos. 34 and 38 are one building round no. 36. */
export function buildBol28Row(_w: number, _d: number, b: BuildingTools) {
  const S38 = storeys([3.9, 7.0, 10.0], [5.7, 8.8, 11.8]), e = 13.6, slope = roof(e, 0.4, 1.4), S28 = storeys([5.2, 8.3], [7.2, 10.4]), white38 = (ts: number[], w: number, a: number, z: number): Piece => all(panel(a, z, 3.3, 6.7, TRIM, ts.map((t): Pt => [t, w]), [3.9, 5.85]), course([6.6], TRIM, 0.22, 0.2, [a, z]));
  const brown = (o: Partial<Line>, g: Line['g']): Line => ({k: BROWN, S: S28, e: 12.4, slope: roof(12.4), foot: 4.6, heads: ['arch', 'arch'], bays: [], more: cornice(12.4, 1.3, 0), g, ...o});
  cornerBody(b, [[-13.92, 30.52], [2.81, 32.17], [4.24, 31.00], [4.79, 25.53]], 6, slope, BROWN);
  loose(b, STREET, [[[-13.92, 30.52], [2.81, 32.17]], [[2.81, 32.17], [4.24, 31.00]], [[4.24, 31.00], [4.79, 25.53]], [[4.79, 25.53], [5.39, 19.62]], [[5.39, 19.62], [5.90, 14.35]], [[5.90, 14.35], [6.62, 7.53]], [[6.62, 7.53], [8.07, -6.11]]], [
    {k: BROWN, S: S38, e, slope, foot: 3.4, heads: ARCH, bare: true, ends: [0, 0.6], bays: [...at([1.2, 2.75, 4.3], 1.15), ...on([1, 2], at([6.9, 8.8, 10.7, 12.7], 1.15)), ...on([0], [7.6, 11.5, 15.1].map((t): Bay => ({t, w: 2.7, head: 'round'})))], lucarnes: [{t: 3.0, w: 1.5, flat: true, h: 1.5}, {t: 11.0, w: 1.4, flat: true, h: 1.5}],
      more: all(cornice(e, 1.2, 0), white38([7.6, 11.5, 15.1], 2.7, 5.7, 16.75)), g: {street: 'Daniël Stalpertstraat', paint: [[0, 16.8]], col: STONE, shops: [shop(2.4, 5.2, STONE, 0.8, 2.7, 0.3), shop(9.6, 12.9, STONE, 0.8, 2.8, 0.3), shop(13.7, 16.4, STONE, 0.8, 2.8, 0.3)], doors: [...doors(0.4, 2, 'dark', 0.8), ...doors(7.3, 1, PAINT, 0.9)]}},
    {k: BROWN, S: S38, e, slope, foot: 3.4, heads: ARCH, bare: true, ends: [0.6, 0.55], bays: at([0.92], 1.0), more: all(cornice(e, 1.2, 0), white38([0.92], 1.0, 0, 1.84)), g: {paint: [[0, 1.84]], col: STONE, doors: doors(0.45, 1, 'dark', 0.95)}},
    {k: BROWN, S: S38, e, slope, foot: 3.4, heads: ARCH, bare: true, ends: [0.55, 0], bays: [...on([1, 2], at([1.75, 3.6], 1.15)), ...on([0], [{t: 2.4, w: 3.3, head: 'round'}])], more: all(cornice(e, 1.2, 0), white38([2.4], 3.3, 0, 4.9)), g: {paint: [[0, 5.5]], col: STONE, piers: true, shops: [shop(0.57, 4.68, STONE, 0.8, 2.9, 0.3)]}},
    {k: RED, S: floors([4.0, 5.8, 3.9], [7.1, 8.9, 7.0], [10.0, 11.9, 9.9]), e: 13.8, slope: roof(13.8), foot: 3.6, heads: ARCH, bays: [...on([0], [1.1, 2.9, 4.7].map((t): Bay => ({t, w: 1.15, door: 0, wide: 1.4, head: 'flat'}))), ...on([1, 2], at([1.1, 2.9, 4.7], 1.15))], lucarnes: [{t: 2.9, w: 1.3, flat: true, h: 1.5}],
      more: all(cornice(13.8, 1.3, 0), panel(0, 5.94, 3.3, 6.6, PAINT, [[1.1, 1.15], [2.9, 1.15], [4.7, 1.15]], [3.96, 5.8]), course([6.5], PAINT, 0.2, 0.2)), g: {paint: [[0, 5.94]], col: PAINT, shops: [shop(1.5, 5.2, 'dark', 0.7, 2.7, 0.4)], doors: doors(0.3, 1, 'dark', 0.9)}},
    brown({S: storeys([4.3, 7.1, 10.0], [6.1, 8.9, 11.9]), e: 13.3, slope: roof(13.3), foot: 3.8, heads: ARCH, bays: at([0.95, 2.65, 4.35], 1.15), more: cornice(13.3, 1.1, 0)}, {piers: true, shops: [shop(0.12, 4.9, 'dark', 0.7, 2.8, 0.5)]}),
    brown({bays: at([1.5, 3.42, 5.35], 1.2), lucarnes: [{t: 3.42, w: 1.5}]}, {paint: [[0, 6.86]], col: STONE, shops: [shop(0.5, 5.3, STONE, 0.7, 3.4, 0.6)], doors: doors(5.7, 1, 'dark', 0.85)}),
    brown({bays: at([1.55, 3.45, 5.35, 8.35, 10.25, 12.15], 1.2), lucarnes: [{t: 3.45, w: 1.5}, {t: 10.25, w: 1.5}]}, {shops: [shop(0.4, 4.6, 'dark', 0.7, 3.2, 0.8), shop(7.4, 11.6, 'dark', 0.7, 3.2, 0.8)], doors: [...doors(5.3, 1, 'dark', 0.95), ...doors(12.2, 1, 'dark', 0.95)]}),
  ]);
}

/* Nos. 48 and 46 (1876): brick courses over every storey, stone posts at both ends. */
export function buildBol46Row(_w: number, _d: number, b: BuildingTools) {
  const h = (k: Look, up: number, g: Line['g']): Line => ({k, S: storeys([3.8 + up, 6.4 + up, 9.0 + up], [5.4 + up, 8.0 + up, 10.65 + up]), e: 12.35 + up, slope: roof(12.35 + up), foot: 3.6 + up, heads: ARCH, bays: at([1.42, 2.95, 4.48], 1.05), lucarnes: [{t: 2.95, w: 1.3}],
    more: all(cornice(12.35 + up, 0.95, 0), course([5.85 + up, 8.45 + up, 11.1 + up], k.wall as typeof TRIM, 0.16, 0.09, [0.45, 5.4]), piers([0.2, 5.7], 3.6 + up, 11.6 + up, 0.4, 0.14, STONE)), g});
  loose(b, STREET, [[[13.05, 10.69], [13.66, 4.76]], [[13.66, 4.76], [14.28, -1.07]]], [
    h(RED, 0.85, {paint: [[0, 5.95]], col: PAINT, piers: true, shops: [shop(1.52, 5.35, PAINT, 0.7, 3.2, 0.6)], doors: doors(0.38, 1, 'dark', 0.85)}), h({...BRICK, wall: BAND, arch: BAND}, 0, {shops: [shop(0.45, 4.9, GREY, 0.6, 2.7, 0.45)]}),
  ]);
}

/* Nos. 58-60 (1876): cream painted round the corner of the Saenredamstraat, a red awning over the shop. */
export function buildBol58(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([4.2, 6.9, 9.6], [5.6, 8.5, 11.2]), e = 13.2, slope = roof(e, 0.4, 1.2), T = [0.95, 2.8, 4.65, 6.5, 8.35, 10.2], base: Partial<Line> = {k: RED, S, e, slope, foot: 3.9, heads: ARCH, bare: true};
  cornerBody(b, [[7.26, 4.26], [8.44, -7.15], [-3.21, -8.29]], 6, slope, RED);
  loose(b, STREET, [[[0.41, 6.45], [7.26, 4.26]], [[7.26, 4.26], [8.44, -7.15]], [[8.44, -7.15], [-3.21, -8.29]]], [
    {...base, S, e, bare: false, deep: 4, heads: ARCH, bays: at([1.9, 5.2], 1.05), more: cornice(e, 1.0, 0), g: {paint: [[0, 7.2]], col: PAINT, windows: [win(1.9, 1.1, 1.0, 2.9), win(5.2, 1.1, 1.0, 2.9)]}},
    {...base, S, e, bays: at(T, 1.05), ends: [0, 1.2], more: all(cornice(e, 1.0, 0), course([3.95], TRIM, 0.16, 0.12)), g: {paint: [[0, 11.5]], col: PAINT, piers: true, shops: [shop(6.4, 10.4, 'dark', 0.75, 2.65, 0.4)], windows: [win(1.7, 1.2, 0.8, 2.6), win(3.0, 1.2, 0.8, 2.6)], doors: doors(4.5, 1, 'dark', 0.95)}},
    {...base, S, e, bays: [...at([1.7, 4.8], 1.05), ...at([7.3, 8.75, 10.2], 0.9)], ends: [1.2, 0], lucarnes: [{t: 8.75, w: 1.4, flat: true, h: 1.6}], more: all(cornice(e, 1.0, 0), course([3.95], TRIM, 0.16, 0.12), awnings([2.95], 5.4, 2.2, TERRA, 1.3, 1.3), awnings([8.2], 4.4, 2.2, TERRA, 1.3, 1.3)), g: {street: 'Saenredamstraat', paint: [[0, 11.7]], col: PAINT, shops: [shop(0.8, 5.5, 'dark', 0.75, 2.65, 0.2), shop(6.2, 9.8, 'dark', 0.75, 2.65, 0.2)], doors: doors(10.3, 1, PAINT, 0.8)}},
  ]);
}

/* Nos. 7-19 (1875): white posts at the seams, a hoist dormer standing in the cornice. */
const hoist = (e: number, ts: number[]): Piece => all(cornice(e, 1.2, 0), p => { for (const t of ts) p.box(t - 0.85, t + 0.85, e - 1.4, e + 0.1, 0, 0.6, TRIM); }), posts = (W: number, e: number): Piece => piers([0.2, W - 0.2], 4.2, e - 1.2, 0.4, 0.12, TRIM);
const front1875 = (k: Look, W: number, ts: number[], e: number, g: Line['g'], S = storeys([4.7, 8.2], [7.0, 10.5])): Line => ({k, S, e, slope: roof(e, 0.8, 1.2), foot: 4.2, heads: ['arch', 'arch'], bays: at(ts, 1.35), lucarnes: [{t: ts[1], w: 1.5, flat: true, h: 1.25}], more: all(hoist(e, [ts[1]]), posts(W, e)), g});
export function buildBol7Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[-7.76, -3.88], [-8.40, 2.17]], [[-8.40, 2.17], [-9.06, 8.44]]], [
    front1875(BROWN, 6.08, [1.1, 3.04, 4.98], 12.3, {paint: [[0, 6.08]], col: PAINT, shops: [shop(1.3, 5.7, PAINT, 0.7, 2.9, 0.6)], doors: doors(0.3, 1, PAINT, 0.85)}), front1875(BROWN, 6.3, [1.15, 3.15, 5.15], 12.3, {paint: [[0, 6.3]], col: PAINT, piers: true, shops: [shop(0.5, 5.3, PAINT, 0.7, 2.9, 0.6)], doors: doors(5.42, 1, PAINT, 0.7)}),
  ]);
}
export function buildBol13Row(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([4.7, 8.0], [6.9, 10.2]), e = 12.7, slope = roof(e, 0.8, 1.2), PUB: Partial<Line> = {k: BROWN, S, e, slope, foot: 4.2, heads: ['arch', 'arch'], bare: true};
  cornerBody(b, [[-14.86, 9.62], [-16.42, 23.17], [-3.89, 24.34]], 7, slope, BROWN);
  loose(b, STREET, [[[-13.51, -3.15], [-14.14, 2.81]], [[-14.14, 2.81], [-14.86, 9.62]], [[-14.86, 9.62], [-16.42, 23.17]], [[-16.42, 23.17], [-3.89, 24.34]]], [
    front1875(RED, 6.0, [1.05, 3.0, 4.95], 12.9, {paint: [[0, 6]], col: PAINT, piers: true, shops: [shop(0.69, 5.3, PAINT, 0.7, 2.9, 0.6)], doors: doors(5.38, 1, 'dark', 0.52)}), {...front1875(BROWN, 6.85, [1.25, 3.42, 5.6], 13.0, {shops: [shop(1.6, 5.2, 'dark', 0.8, 3.3, 0.6)], doors: [...doors(0.5, 1, 'dark', 0.9), ...doors(5.5, 1, 'dark', 0.9)]}), deep: 9},
    {...PUB, S, e, ends: [0, 1.2], bays: at([1.2, 3.4, 5.6, 8.25, 10.4, 12.55], 1.35), lucarnes: [{t: 3.4, w: 1.6}, {t: 10.4, w: 1.6}], more: all(cornice(e, 1.3, 0), awnings([3.3, 11.45], 3.7, 2.7, WOOD, 0.9, 1.0)), g: {paint: [[0, 13.64]], col: PAINT, shops: [shop(1.6, 5.0, 'dark', 0.8, 3.1, 0.2), shop(10.1, 12.8, 'dark', 0.8, 3.1, 0.2)], doors: [...doors(5.6, 1, WOOD, 0.95), ...doors(7.5, 1, WOOD, 0.95)]}},
    {...PUB, S, e, ends: [1.2, 0], bays: at([1.7, 4.4, 7.1, 10.2], 1.3), lucarnes: [{t: 9.6, w: 1.6}], more: all(cornice(e, 1.3, 0), course([3.25], 'green', 0.2, 0.25)), g: {street: 'Gerard Doustraat', paint: [[0, 12.58]], col: PAINT, shops: [shop(1.6, 4.4, 'dark', 0.8, 3.0, 0.2), shop(5.1, 7.9, 'dark', 0.8, 3.0, 0.2)], doors: doors(8.5, 1, 'dark', 1.0), windows: [win(10.8, 1.3, 0.9, 3.0)]}},
  ]);
}

/* Nos. 23-29 (1873-1875). */
export function buildBol23Row(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([4.7, 7.8, 11.0], [6.8, 9.9, 13.2]);
  loose(b, STREET, [[[-5.26, -3.52], [-5.88, 2.30]], [[-5.88, 2.30], [-6.49, 7.72]], [[-6.49, 7.72], [-7.28, 15.56]]], [
    {k: BROWN, S, e: 15.1, slope: roof(15.1), foot: 4.3, heads: ARCH, bays: at([1.2, 2.92, 4.65], 1.12), lucarnes: [{t: 2.92, w: 1.3, flat: true, h: 1.3}], more: cornice(15.1, 1.2, 0), g: {piers: true, shops: [shop(1.38, 5.6, TERRA, 0.9, 2.9, 0.4)], doors: doors(0.4, 1, PAINT, 0.85)}},
    {k: RED, S, e: 14.9, slope: roof(14.9), foot: 4.3, heads: ARCH, bays: at([0.95, 2.73, 4.5], 1.15), lucarnes: [{t: 2.73, w: 1.2, flat: true, h: 1.3}], more: cornice(14.9, 1.1, 0.34), g: {paint: [[0, 5.45]], col: PAINT, shops: [shop(1.6, 5.1, WOOD, 0.4, 2.9, 0.7)], doors: doors(0.4, 1, 'dark', 0.95)}},
    {k: BLACK, S: storeys([5.3, 8.5, 11.6], [7.2, 10.4, 13.5]), e: 15.7, slope: roof(15.7), foot: 4.9, heads: ARCH, deep: 10, bays: at([1.25, 3.05, 4.85, 6.65], 1.12), lucarnes: [{t: 4.8, w: 1.4, flat: true, h: 1.5}], more: cornice(15.7, 1.2, 0), g: {shops: [shop(2.1, 7.4, 'dark', 0.6, 3.3, 0.8)], doors: doors(0.6, 1, 'dark', 1.0)}},
  ]);
}

/* Nos. 33-43 (1876): a dark front with a white glass bay under a steep gable, then windows by threes in white frames. */
export function buildBol33Row(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([5.1, 8.1, 11.1], [7.2, 10.5, 13.5]), e = 15.6, slope = roof(e, 0.4, 1.4), T = [1.4, 3.0, 4.6, 6.9, 8.5, 10.1, 12.4, 14.0, 15.6], lintels = (ts: number[]): Piece => p => { for (const f of S) for (const t of ts) p.box(t - 0.72, t + 0.72, f.head + 0.05, f.head + 0.32, 0, 0.12, TRIM); };
  const base: Partial<Line> = {k: BROWN, S, e, slope, foot: 4.6, heads: ARCH, bare: true};
  cornerBody(b, [[-6.69, -11.95], [-8.44, 4.31], [-8.93, 8.99], [-7.29, 10.34], [4.63, 6.50]], 8.5, slope, BROWN);
  loose(b, STREET, [[[-5.45, -23.45], [-6.69, -11.95]], [[-6.69, -11.95], [-8.44, 4.31]], [[-8.44, 4.31], [-8.93, 8.99]], [[-8.93, 8.99], [-7.29, 10.34]], [[-7.29, 10.34], [4.63, 6.50]]], [
    {k: THIRD, S: storeys([5.8, 9.4], [8.3, 12.1]), e: 13.9, slope: roof(13.9, 1.6, 2.0), foot: 4.8, heads: ['arch', 'arch'], bays: [...at([1.6, 3.55], 0.98), ...at([9.2, 10.6], 0.98), {t: 6.1, w: 1.7, floors: [1]}], oriels: [{t: 6.1, w: 3.6, on: [0], depth: 0.95, white: true}], lucarnes: [{t: 3.6, w: 1.0}, {t: 10.3, w: 1.0}],
      tops: [{m: 6.5, half: [[1.75, 14.1], [1.75, 16.4], [0.15, 18.0]], w: 0.8, at: 6.0, also: [[7.05, 0.8]], y: [14.0, 15.9], coping: TRIM, barge: true, hoist: false}], more: all(cornice(13.9, 0.36, 0), course([13.0], 'green', 0.14, 0.08, [0.3, 4.6]), course([13.0], 'green', 0.14, 0.08, [8.3, 11.3])),
      g: {paint: [[0, 11.55]], col: PAINT, shops: [shop(1.8, 5.2, TERRA, 0.6, 3.1, 0.4), shop(5.5, 11.2, TERRA, 0.6, 3.1, 0.4)], doors: doors(0.5, 1, PAINT, 0.95)}},
    {...base, S, e, heads: FLAT, bays: at(T, 1.12), lucarnes: [{t: 8.1, w: 1.7, flat: true, h: 1.5}, {t: 13.3, w: 1.5, flat: true, h: 1.5}], more: all(cornice(e, 1.7, 0), ...S.map(f => surrounds(T, f, 1.12)), lintels(T)), g: {paint: [[0, 16.35]], col: PAINT, shops: [shop(0.5, 5.4, 'green', 0.5, 3.1, 1.2), shop(6.0, 9.5, TERRA, 0.6, 3.1, 0.3), shop(9.9, 11.9, TERRA, 0.6, 3.1, 0.3), shop(13.2, 15.9, PAINT, 0.6, 3.1, 0.3)], doors: doors(12.2, 1, 'dark', 0.8)}},
    {...base, S, e, ends: [0, 0.7], bays: at([1.05, 2.7, 4.1], 1.05), lucarnes: [{t: 2.5, w: 1.4, flat: true, h: 1.5}], more: cornice(e, 1.7, 0), g: {paint: [[0, 4.7]], col: PAINT, shops: [shop(0.5, 4.3, 'dark', 0.5, 3.1, 0.3)]}},
    {...base, S, e, ends: [0.7, 0.7], bays: [], more: cornice(e, 1.7, 0), g: {paint: [[0, 2.1]], col: PAINT, doors: doors(0.5, 1, 'dark', 1.1)}},
    {...base, S, e, ends: [0.7, 0], bays: at([3.9, 5.6, 8.4, 10.0, 11.6], 1.1), more: cornice(e, 1.7, 0), g: {street: 'Albert Cuypstraat', paint: [[0, 12.5]], col: PAINT, shops: [shop(0.6, 5.6, 'dark', 0.6, 3.0, 0.3), shop(6.4, 8.8, TERRA, 0.6, 3.0, 0.3), shop(9.4, 11.9, TERRA, 0.6, 3.0, 0.3)]}},
  ]);
}

/* Nos. 47 and 49 (1885): white bands, arched white fields, a broad white-dressed gable. */
export function buildBol47Row(_w: number, _d: number, b: BuildingTools) {
  const T = [1.55, 3.25, 4.95], S = floors([5.3, 7.7, 5.1], [8.8, 11.3, 8.7]), R: Bay[] = [{t: 1.2, w: 1.25}, {t: 3.85, w: 1.7, floors: [0]}, {t: 3.85, w: 1.7, floors: [1], door: 1, wide: 2.9}, {t: 6.5, w: 1.25}], TR = [1.2, 3.85, 6.5];
  loose(b, STREET, [[[-6.04, -7.09], [-6.75, -0.25]], [[-6.75, -0.25], [-7.60, 7.48]]], [
    {k: BROWN, S, e: 13.3, slope: roof(13.3, 1.0, 1.4), foot: 4.8, heads: ['arch', 'arch'], bays: [{t: T[0], w: 1.1}, {t: T[1], w: 1.1, door: 1, wide: 2.0}, {t: T[2], w: 1.1}], lucarnes: [{t: 3.25, w: 1.4}], more: all(cornice(13.3, 1.0, 0), stripes(T, [5.9, 7.1, 9.4, 10.7], 1.35), course([4.85, 8.35], TRIM, 0.2, 0.08), juliet([T[1]], 5.3, 1.2)),
      g: {paint: [[0, 6.9]], col: PAINT, shops: [shop(1.0, 5.3, PAINT, 0.6, 2.9, 0.8)], doors: doors(5.6, 1, 'dark', 0.8)}},
    {k: BROWN, S: floors([5.3, 7.9, 5.1], [8.9, 11.7, 8.8]), e: 13.4, slope: roof(13.4, 1.2, 1.4), foot: 4.8, heads: ['field', 'flat'], bays: R, tops: [{m: 3.85, half: [[3.2, 13.8], [2.75, 14.2], [2.65, 16.2], [1.75, 16.4], [1.3, 17.0], [1.2, 18.4]], w: 1.5, n: 2, y: [13.7, 15.9], coping: TRIM, hoist: false}],
      more: all(cornice(13.4, 0.5, 1.3), stripes(TR, [5.9, 7.1, 9.6, 10.9], 1.85), course([4.85, 8.6, 12.2], TRIM, 0.2, 0.08), p => {
        for (const t of [1.2, 2.8, 4.9, 6.5]) p.box(t - 0.16, t + 0.16, 13.5, 16.2, 0, 0.12, TRIM); p.box(1.0, 6.7, 16.2, 16.45, 0, 0.3, TRIM); p.face(rect(3.05, 4.65, 16.55, 18.1), [], 0.05, TRIM); p.face(rect(3.35, 4.35, 16.8, 17.9), [], 0.07, STONE); p.box(2.5, 5.2, 18.3, 18.5, -0.3, 0.2, TRIM);
        for (const t of [0.6, 7.1]) p.face(Array.from({length: 12}, (_, i): Pt => [t + 0.42 * Math.cos(i * Math.PI / 6), 14.0 + 0.42 * Math.sin(i * Math.PI / 6)]), [], 0.1, TRIM);
      }), g: {paint: [[0, 7.77]], col: PAINT, shops: [shop(0.7, 6.0, PAINT, 0.6, 2.9, 0.8)], doors: doors(6.4, 1, 'dark', 0.9)}},
  ]);
}

/* Nos. 98-102 (1884): brown brick under a deep cornice, a wooden shop front. */
export function buildBol98Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[11.31, 7.02], [10.21, 2.17]], [[10.21, 2.17], [7.12, -9.82]]], [
    {k: RED, S: storeys([5.2, 7.9, 10.6], [7.1, 9.8, 12.4]), e: 14.0, slope: roof(14), foot: 4.6, heads: ARCH, bays: at([0.95, 2.5, 4.05], 1.05), lucarnes: [{t: 2.5, w: 1.3}], more: all(cornice(14, 0.9, 0), course([7.55, 10.25], TRIM, 0.14, 0.06)), g: {paint: [[0, 4.97]], col: PAINT, shops: [shop(1.5, 4.6, PAINT, 0.5, 3.1, 0.6)], doors: doors(0.4, 1, 'dark', 0.85)}},
    {k: BROWN, S: storeys([5.4, 8.2, 11.0], [7.2, 10.0, 12.9]), e: 14.9, slope: roof(14.9), foot: 4.7, heads: ARCH, bays: at([1.6, 3.35, 5.1, 7.35, 9.1, 10.85], 1.18), lucarnes: [{t: 3.35, w: 1.7}, {t: 9.1, w: 1.7}], more: all(cornice(14.9, 1.2, 0), course([4.55], TRIM, 0.3, 0.14)), g: {shops: [shop(0.5, 5.4, WOOD, 0.6, 3.5, 0.6), shop(7.4, 11.8, WOOD, 0.6, 3.5, 0.6)], doors: doors(5.9, 1, WOOD, 1.1)}},
  ]);
}

/* Nos. 106-108 (1884): two stepped gables on one dark front. */
export function buildBol106(_w: number, _d: number, b: BuildingTools) {
  const T = [1.3, 2.95, 4.6, 7.05, 8.7, 10.35], step = (m: number) => ({m, half: [[2.0, 12.6], [2.0, 13.0], [1.45, 13.0], [1.45, 14.0], [0.9, 14.0], [0.9, 15.0]] as Pt[], w: 1.0, y: [11.3, 12.7] as Pt, coping: BAND});
  loose(b, STREET, [[[8.29, 5.49], [5.75, -6.22]]], [
    {k: BROWN, S: floors([5.0, 6.9, 4.8], [8.0, 9.9, 7.9]), e: 12.0, slope: roof(12, 1.0, 1.4), foot: 4.4, heads: ['arch', 'arch'], bays: at(T, 1.08), tops: [step(2.95), step(8.7)], more: juliet([2.95, 8.7], 4.95, 1.15), g: {shops: [shop(0.6, 5.2, 'dark', 0.4, 3.0, 0.8), shop(6.9, 11.3, 'dark', 0.4, 3.0, 0.8)], doors: doors(5.7, 1, 'dark', 0.8)}},
  ]);
}

/* Nos. 114-116 (1893). */
export function buildBol114(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[9.59, 0.99], [7.40, -8.68]]], [
    {k: BROWN, S: storeys([4.9, 8.0, 11.1], [6.8, 9.9, 12.9]), e: 14.7, slope: roof(14.7), foot: 4.4, heads: ARCH, bays: at([0.95, 2.5, 4.05, 6.0, 7.55, 9.1], 1.05), lucarnes: [{t: 2.4, w: 1.4}, {t: 7.5, w: 1.4}], more: all(cornice(14.7, 0.75, 0), p => { p.box(0.2, 9.7, 2.8, 4.2, 0, 0.16, WOOD); }), g: {paint: [[0, 9.9]], col: STONE, shops: [shop(1.0, 4.6, 'dark', 0.4, 2.4, 0.2), shop(5.4, 8.7, 'dark', 0.4, 2.4, 0.2)]}, doorTop: 2.4},
  ]);
}

/* Nos. 132 and 134 (1894). */
export function buildBol132Row(_w: number, _d: number, b: BuildingTools) {
  const U = [0.95, 2.4, 3.85];
  loose(b, STREET, [[[11.78, 3.23], [10.68, -1.70]], [[10.68, -1.70], [9.64, -6.32]]], [
    {k: BROWN, S: storeys([4.0, 6.8, 9.7], [5.8, 8.7, 11.7]), e: 13.0, slope: roof(13, 1.2, 0.8), foot: 3.6, heads: FLAT, bays: at([1.0, 2.55, 4.1], 1.08), lucarnes: [{t: 2.5, w: 1.4, flat: true, h: 1.8}], more: cornice(13, 0.42, 0), g: {paint: [[0, 5.05]], col: PAINT, piers: true, shops: [shop(0.48, 3.93, PAINT, 0.6, 2.7, 0.4)], doors: doors(4.05, 1, TERRA, 0.75)}},
    {k: BROWN, S: storeys([4.4, 7.4, 10.1], [6.4, 9.4, 12.0]), e: 13.7, slope: roof(13.7, 1.0, 0.8), foot: 3.9, heads: BLOCKS, bays: at(U, 1.0), lucarnes: [{t: 2.4, w: 1.3}], more: all(cornice(13.7, 1.0, 0.9), stripes(U, [4.6, 5.6, 7.6, 8.6, 10.3, 11.3], 1.2), piers([0.05, 4.7], 3.9, 12.7, 0.1, 0.06, TRIM)), g: {paint: [[0, 4.74]], col: PAINT, piers: true, shops: [shop(0.4, 3.38, PAINT, 0.6, 2.7, 0.7)], doors: doors(3.5, 1, TERRA, 0.8)}},
  ]);
}

/* Nos. 140-142 (1894), round the corner of the Ceintuurbaan: purple brick, white bands, a small dressed hoist gable on both fronts. */
export function buildBol140Row(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([4.9, 7.8, 10.7], [6.7, 9.6, 12.4]), e = 14.0, slope = roof(e, 1.4, 0.9), A = [1.4, 2.9, 4.4], B = [1.85, 4.05, 5.85, 8.65, 13.3], C = [0.95, 2.55, 4.15], YS = [5.6, 8.5, 11.4], base: Partial<Line> = {k: BROWN, S, e, slope, foot: 4.4, heads: BLOCKS, bare: true};
  const keys = (ts: number[]): Piece => p => { for (const f of S) for (const t of ts) p.box(t - 0.09, t + 0.09, f.head + 0.1, f.head + 0.42, 0, 0.1, TRIM); };
  const top = (m: number) => ({m, half: [[0.95, 14.0], [0.95, 16.0], [1.1, 16.0], [1.1, 16.25]] as Pt[], w: 0.85, y: [13.6, 15.1] as Pt, round: true, coping: TRIM});
  const dress = (m: number): Piece => p => { for (const s of [-1, 1]) for (let y = 13.7; y < 15.8; y += 0.42) p.box(m + s * 0.8 - 0.15, m + s * 0.8 + 0.15, y, y + 0.2, 0, 0.08, TRIM); p.box(m - 1.1, m + 1.1, 15.95, 16.25, 0, 0.2, TRIM); };
  const roofline = (m: number, W: number): Piece => p => { for (const [a, z] of [[0, m - 1.0], [m + 1.0, W]]) { p.box(a, z, e - 0.75, e - 0.6, 0, 0.12, TRIM); p.run([[0.05, e - 0.34], [0.4, e - 0.3], [0.52, e - 0.08], [0.55, e + 0.03], [0, e + 0.03]], a, z, TRIM); } };
  cornerBody(b, [[6.74, 1.24], [3.61, -12.76], [2.38, -13.56], [-2.58, -12.66]], 5.5, slope, BROWN);
  loose(b, STREET, [[[7.87, 6.26], [6.74, 1.24]], [[6.74, 1.24], [3.61, -12.76]], [[3.61, -12.76], [2.38, -13.56]], [[2.38, -13.56], [-2.58, -12.66]]], [
    {k: BROWN, S: storeys([4.8, 7.2, 10.1], [6.2, 8.8, 11.7]), e: 13.1, slope: roof(13.1), foot: 4.3, heads: ARCH, deep: 9, bays: at(A, 0.85), lucarnes: [{t: 2.9, w: 1.4}], more: all(cornice(13.1, 0.8, 0), stripes(A, [5.4, 7.9, 10.8], 1.1)), g: {paint: [[0, 5.14]], col: PAINT, doors: [...doors(0.4, 1, WOOD, 0.75), ...doors(1.6, 1, STONE, 1.9), ...doors(4.0, 1, STONE, 0.7)]}},
    {...base, S, e, ends: [0, 0.45], bays: at(B, 1.05), tops: [top(5.85)], gutter: 'coping', more: all(stripes(B, YS, 1.25), course([7.35, 10.25, 12.85], TRIM, 0.14, 0.05), keys(B), dress(5.85), roofline(5.85, 14.35)), g: {paint: [[0, 14.35]], col: PAINT, piers: true, shops: [shop(2.6, 4.3, PAINT, 0.7, 3.2, 0.3), shop(5.4, 9.2, TERRA, 0.5, 2.8, 0.8), shop(10.8, 13.2, PAINT, 0.7, 3.2, 0.3)], doors: doors(0.6, 1, WOOD, 0.85)}},
    {...base, S, e, ends: [0.45, 0.45], bays: [], more: all(cornice(e, 0.36, 0), course(YS, TRIM, 0.16, 0.05), course([7.35, 10.25, 12.85], TRIM, 0.14, 0.05)), g: {paint: [[0, 1.46]], col: PAINT}},
    {...base, S, e, ends: [0.45, 0], bays: at(C, 1.05), tops: [top(2.55)], more: all(stripes(C, YS, 1.25), course([7.35, 10.25, 12.85], TRIM, 0.14, 0.05), keys(C), dress(2.55), roofline(2.55, 5.04)), g: {street: 'Ceintuurbaan', paint: [[0, 5.04]], col: PAINT, piers: true, shops: [shop(0.5, 3.4, PAINT, 0.7, 3.2, 0.3)], doors: doors(3.9, 1, WOOD, 0.85)}},
  ]);
}

/* Nos. 166 and 168 (1904): pale brick with a tower over its balconies, beside red brick with white blocks. */
export function buildBol166Row(_w: number, _d: number, b: BuildingTools) {
  const U = [0.95, 2.4, 3.85], F = floors([4.4, 5.9, 3.7], [6.9, 8.8, 6.4], [9.8, 11.7, 9.4], [12.6, 14.4, 12.3]);
  loose(b, STREET, [[[14.73, 1.83], [14.95, -2.92]], [[14.95, -2.92], [15.12, -7.66]]], [
    {k: BROWN, S: F, e: 15.0, slope: roof(15, 0.9, 1.0), foot: 3.6, heads: ['arch', 'arch', 'arch', 'arch'], bays: [{t: 0.85, w: 0.8, floors: [0]}, {t: 0.9, w: 1.1, floors: [1, 2, 3]}, ...on([0], [{t: 2.55, w: 0.85}, {t: 3.45, w: 0.85}]), {t: 3.0, w: 1.6, floors: [1, 2, 3], door: 1, wide: 2.75}], tops: [{m: 3.1, half: [[1.45, 15.1], [1.45, 17.4]], w: 2.2, n: 4, y: [15.3, 17.0], coping: STONE, hoist: false}],
      more: all(cornice(15, 0.34, 0), p => { p.box(1.5, 4.7, 17.3, 17.55, -0.3, 0.35, TRIM); }), g: {paint: [[0, 4.75]], col: STONE, shops: [shop(2.1, 4.2, STONE, 0.4, 2.6, 0.5)], doors: doors(0.4, 1, 'dark', 1.1)}},
    {k: RED, S: storeys([4.2, 7.0, 9.7], [5.9, 8.9, 11.7]), e: 13.7, slope: roof(13.7), foot: 3.7, heads: BLOCKS, bays: at(U, 0.98), lucarnes: [{t: 2.4, w: 1.5, flat: true, h: 1.9}], more: all(cornice(13.7, 1.35, 0), stripes(U, [4.6, 7.5, 10.2], 1.2), juliet([2.4], 4.25, 1.0), juliet([2.4], 7.05, 1.0), p => { for (const y of [6.0, 9.0, 11.8]) for (const t of U) p.box(t - 0.3, t + 0.3, y + 0.05, y + 0.4, 0, 0.05, TILE); }), g: {paint: [[0, 4.74]], col: PAINT, shops: [shop(0.6, 3.2, PAINT, 0.6, 2.7, 0.5)], doors: doors(3.6, 1, 'dark', 0.8)}},
  ]);
}

/* Nos. 190-194 (1926): two low wide fronts of offices and a hotel under orange tiled hips; small attic windows under broad eaves. */
export function buildBol190Row(_w: number, _d: number, b: BuildingTools) {
  const TALL = [5.8, 12.5, 28.7, 35.4], MID = [19.0, 20.5, 22.0], LOW = [9.1, 15.6, 25.3, 32.0], k: Look = {...BROWN, roof: TERRA}, r: Look = {...RED, roof: TERRA}, white = (ts: number[], y0: number, y1: number): Piece => all(...ts.map(t => (p => { p.box(t - 0.75, t + 0.75, y1 + 0.02, y1 + 0.14, 0, 0.3, TRIM); }) as Piece), surrounds(ts, {sill: y0, head: y1 - 0.1}, 0.95));
  const S = floors([4.5, 7.0, 4.4], [5.7, 7.0, 5.6], [8.4, 9.7, 8.25], [10.0, 11.0, 9.9]), slope: Slope = {eaves: 11.5, roof: 13.9, lean: 3.4}, pair = (ts: number[], w = 0.78): Bay[] => ts.flatMap(t => [{t: t - 0.42, w}, {t: t + 0.42, w}]);
  const HS = floors([6.3, 8.1, 6.2], [10.7, 11.6, 10.6], [3.7, 9.0, 3.65]), hs: Slope = {eaves: 12.4, roof: 14.5, lean: 3.6}, E = [2.7, 5.35, 8.0, 10.65, 13.3, 15.95, 19.6], Q = [2.4, 5.1, 7.8, 14.2, 16.8], hotel: Partial<Line> = {k: r, S: HS, e: 12.4, slope: hs, foot: 5.6, heads: FLAT, bare: true};
  const cloth = (ts: number[], low: number[]): Piece => all(awnings(ts, 1.9, 8.0, WOOD, 0.8, 0.8), awnings(low, 1.9, 3.65, WOOD, 0.8, 0.8), overhang(12.4, 0.9), course([10.2], STONE, 0.22, 0.14));
  cornerBody(b, [[-11.10, 42.32], [7.78, 44.02], [9.71, 22.08]], 9, hs, r);
  loose(b, STREET, [[[-11.10, 42.32], [7.78, 44.02]], [[7.78, 44.02], [9.71, 22.08]], [[9.81, 22.08], [13.32, -17.14]]], [
    {...hotel, S: HS, e: 12.4, ends: [0, 3.6], bays: [...on([0], at(Q, 1.55)), ...on([1], pair([...Q.slice(0, 3), 11.1, ...Q.slice(3)])), {t: 11.1, w: 1.45, floors: [2]}], more: all(cloth(Q, Q), stairBars([11.1], 3.7, 9.0, 1.45), course([3.4], STONE, 0.2, 0.7, [9.9, 12.3])), foot: 3.4, g: {street: 'Cornelis Troostplein', windows: Q.map(t => win(t, 1.55, 1.7, 3.6)), doors: doors(10.3, 2, 'dark', 0.78)}},
    {...hotel, S: HS.slice(0, 2), e: 12.4, ends: [3.6, 0], bays: [...on([0], at(E, 1.55)), ...on([1], pair(E))], more: cloth(E, E.filter(t => t !== 15.95)), g: {windows: E.filter(t => t !== 15.95).map(t => win(t, 1.55, 1.7, 3.6)), doors: doors(15.4, 1, 'dark', 1.3)}},
    hipped({k, S, e: 11.5, slope, deep: 9.3, foot: 4.0, heads: ['flat', 'flat', 'flat', 'flat'], bays: [...on([0], at([...TALL, ...MID], 0.95)), ...on([1], at(LOW, 0.7)), ...on([2], at(TALL, 0.95)), {t: 20.5, w: 0.95, floors: [2], door: 2, wide: 2.2}, ...on([3], at(Array.from({length: 20}, (_, i) => 4.2 + i * 1.64), 0.85))],
      more: all(overhang(11.5, 0.8), white([...TALL, ...MID], 4.5, 7.0), stairBars([...TALL, ...MID], 4.5, 7.0, 0.95), course([9.78], 'greyBrick', 0.12, 0.06), doorArch(1.9, 1.7, 2.1, 'brick'), p => { for (const t of [3.6, 36.2]) { p.box(t - 1.0, t + 1.0, 12.0, 14.5, -3.6, -2.5, 'brick'); p.box(t - 1.15, t + 1.15, 14.5, 14.66, -3.75, -2.35, STONE); } }),
      g: {windows: [...TALL, 19.0, 22.0].map(t => win(t, 0.95, 1.1, 3.2)).concat(LOW.map(t => win(t, 0.7, 1.7, 3.1)), [17.4, 23.6, 37.6].map(t => win(t, 0.95, 1.1, 3.2))), doors: [...doors(1.05, 1, 'dark', 1.7), ...doors(20.0, 1, 'dark', 1.0)]}, doorTop: 2.1}, false, true),
  ]);
  // the plain brick tower at the end, its stone door arch at the street
  loose(b, STREET, [[[13.32, -17.14], [13.60, -20.24]]], [
    {k, S: storeys([7.1], [8.1]), e: 11.5, slope: {eaves: 11.5, roof: 11.8, lean: 0.5}, deep: 9.3, foot: 4.0, heads: ['flat'], gutter: 'coping', bays: [{t: 1.5, w: 0.7}], more: all(overhang(11.5, 0.8), doorArch(1.5, 1.7, 2.1, STONE)), g: {doors: doors(0.65, 1, 'dark', 1.7)}, doorTop: 2.1},
  ]);
}

export const FERDINAND_BOLSTRAAT: Record<string, (w: number, d: number, b: BuildingTools) => void> = {
  'bol-2-8': buildBol2Row, 'bol-16-18': buildBol16Row, 'bol-28-38': buildBol28Row, 'bol-46-48': buildBol46Row, 'bol-58-60': buildBol58, 'bol-7-9': buildBol7Row, 'bol-13-19': buildBol13Row, 'bol-23-29': buildBol23Row, 'bol-33-43': buildBol33Row,
  'bol-47-49': buildBol47Row, 'bol-98-102': buildBol98Row, 'bol-106-108': buildBol106, 'bol-114-116': buildBol114, 'bol-132-134': buildBol132Row, 'bol-140-142': buildBol140Row, 'bol-166-168': buildBol166Row, 'bol-190-194': buildBol190Row,
};
