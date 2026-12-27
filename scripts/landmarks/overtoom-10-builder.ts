/**
 * Overtoom 10 to 198, the even side from the Stadhouderskade to the Vondelpark (1879 to 1931): one line per house in the words of amsterdam-1910-row.ts.
 * Nos. 10-14, 32-34, 68-74, 130-132, 148-160, 164-170 and 172-176 each repeat one front.
 *
 * Sizes were read off rectified panoramas of 2019-01 to 2025-07 (Gemeente Amsterdam, CC BY 4.0). A tree hides the upper floors of no. 10, ivy the
 * front of no. 140 and a tram stop the lower floors of nos. 128 and 130; those follow the houses beside them.
 */
import type {BuildingTools} from './cultural-builders';
import {archRing, rect, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {BRICK, doors, PAINT, shop, STONE, TERRA, TILE, TRIM, win, WOOD, type Bay, type Head} from './amsterdam-1910-row';
import {all, at, basement, cornice, course, loose, quoins, storeys, stripes, surrounds, type Line, type Piece} from './amsterdam-1870-row';
import {awnings, bay, cornerBody, doorArch} from './amsterdam-1930-row';
import {flatDormer} from './clercq-even-builder';
import {fan, hoist, roundHoist, stoop} from './overtoom-200-builder';
import {slats} from './overtoom-builder';
import {founded} from './plain-front-kit';

const STREET = 'Overtoom', BROWN: Look = {...BRICK, arch: 'brick'}, RED: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, DARK: Look = {...BRICK, wall: 'sandstone', arch: 'sandstone'}, WHITE: Look = {...BRICK, wall: TRIM, arch: TRIM, trim: TRIM, sill: TRIM}, BLACK: Look = {...BRICK, wall: 'blue', arch: 'blue'};
const FLAT: Head[] = ['flat', 'flat', 'flat', 'flat'], ARCH: Head[] = ['arch', 'arch', 'arch', 'arch'], BLOCKS: Head[] = ['blocks', 'blocks', 'blocks', 'blocks'], LINTEL: Head[] = ['lintel', 'lintel', 'lintel', 'lintel'];
const roof = (e: number, up = 1.6, lean = 1.2): Slope => ({eaves: e, roof: e + up, lean});
const on = (i: number[], bays: Bay[]): Bay[] => bays.map(c => ({...c, floors: i}));
const dk = (t0: number, n = 1, w = 0.85) => doors(t0, n, 'dark', w);
type Light = [number, number];
/** A white wooden bay with square corners. */
const box = (b: BuildingTools, t: number, w: number, lights: Light[], y0: number, y1: number, d = 0.44): Piece => bay(b, WHITE, [[t - w / 2, 0], [t - w / 2, d], [t + w / 2, d], [t + w / 2, 0]], lights, y0, y1, {lid: 0.14});

/* Nos. 10-14 (1883): dark brick banded in white, a deep white cornice, pointed lids over the first floor. */
function banded(W: number, left: boolean, store: boolean): Line {
  const e = 15.0, m = W / 2, T = [m - 1.85, m, m + 1.85], d = left ? T[0] : T[2], g = left ? [T[1], T[2]] : [T[0], T[1]];
  return {k: BROWN, S: storeys([4.75, 8.15, 11.55], [7.05, 10.35, 13.35]), e, slope: roof(e, 1.5, 0.9), foot: 3.9, heads: FLAT, bays: [{t: T[0], w: 1.2}, {t: m, w: 1.2, door: 0, wide: 1.8, floors: [0, 1]}, {t: m, w: 1.2, floors: [2]}, {t: T[2], w: 1.2}],
    more: all(cornice(e, 1.1, 0.8), course([3.95], TRIM, 0.3, 0.12), course([7.7, 11.1], TRIM, 0.2, 0.12), stripes(T, [5.3, 6.1, 6.85, 8.7, 9.45, 10.15, 12.1, 12.9], 1.5), stripes(T, store ? [] : [1.2, 2.0, 2.9], 1.5), hoist(m, e, 1.6, 1.3), p => { for (const t of [T[0], T[2]]) p.slab([[t - 0.75, 7.25], [t + 0.75, 7.25], [t, 7.75]], 0, 0.16, TRIM); }),
    g: store ? {shops: [shop(2.3, 5.4, TRIM, 0.6, 3.2, 0.3)], doors: doors(d - 0.62, 2, WOOD, 0.58)} : {windows: g.map(t => win(t, 1.2, 1.1, 3.3)), doors: doors(d - 0.62, 2, WOOD, 0.58)}, doorTop: 3.2};
}
/* Nos. 32 and 34 (1879): brick painted black, white frames, white pilasters at both ends, a raised ground floor. */
function black(W: number, T: number[], o: {S: Line['S']; e: number; windows: [number, number][]; door: number}): Line {
  const e = o.e;
  return {k: BLACK, S: o.S, e, slope: roof(e, 1.5, 0.7), foot: 5.0, heads: ARCH, bays: [{t: T[0], w: 1.15}, {t: T[1], w: 1.1, door: 0, wide: 1.5}, {t: T[2], w: 1.15}], more: all(cornice(e, 0.8, 0.9), hoist(T[1], e, 2.1, 1.3), course([5.0], TRIM, 0.25, 0.14), course([3.1], TRIM, 0.18, 0.06),
    ...o.S.map(s => surrounds(T, s, 1.15)), p => { for (const t of [0.18, W - 0.18]) p.box(t - 0.16, t + 0.16, 5.3, e - 0.6, 0, 0.1, TRIM); for (const s of o.S) for (const t of T) p.box(t - 0.75, t + 0.75, s.head + 0.06, s.head + 0.24, 0, 0.09, TRIM); }, stoop(o.door, 1.0, 1.3, 4.1, WOOD), basement(o.windows.map(w => w[0]), 0.9, 0.3, 1.0)),
    g: {windows: o.windows.map(([t, w]) => win(t, w, 2.4, 4.2))}};
}

export function buildOve10Row(_w: number, _d: number, b: BuildingTools) {
  const PINK: Look = {...WHITE, arch: TERRA}, tower = (t: number) => ({m: t, half: [], line: [[t - 1.0, 16.6], [t + 1.0, 16.6]] as Pt[], w: 0.9, at: t, y: [14.4, 15.7] as Pt, hoist: false, coping: STONE});
  const S28 = storeys([3.75, 6.6, 9.6], [5.5, 8.6, 11.6]), wide = [1.5, 8.75], mid = [3.95, 6.3], e16 = 15.4;
  loose(b, STREET, [[[-89.17, 52.70], [-86.01, 51.23]], [[-86.01, 51.23], [-81.06, 49.00]], [[-81.06, 49.00], [-72.43, 44.88]], [[-72.35, 44.84], [-65.81, 41.51]], [[-65.81, 41.51], [-60.34, 38.62]], [[-60.33, 38.57], [-51.16, 33.94]], [[-34.98, 25.71], [-11.28, 13.69]], [[-11.20, 13.64], [-5.49, 10.83]], [[-5.45, 10.94], [0.04, 8.05]], [[0.04, 8.05], [5.48, 5.25]]], [
    // no. 36, three fronts of 1905: a narrow gable, a red roof with a white bay, and two brick towers over the garage
    {k: BROWN, S: storeys([4.2, 7.7, 11.2], [6.4, 9.4, 13.4]), e: 14.0, slope: roof(14, 1.4, 1.2), foot: 3.7, heads: ['round', 'white', 'white'], gutter: 'coping', bays: [{t: 1.6, w: 1.9, door: 0, wide: 2.6, floors: [0]}, {t: 1.55, w: 2.2, floors: [1]}, {t: 1.4, w: 1.6, floors: [2]}], tops: [{m: 1.74, half: [], line: [[0.1, 16.2], [3.4, 16.2]], w: 0.9, y: [14.2, 15.5], hoist: false, coping: STONE}], g: {paint: [[0, 3.49]], col: TRIM, doors: [...doors(0.5, 1, WOOD, 0.9), ...doors(2.1, 1, WOOD, 0.9)]}},
    {k: {...BROWN, roof: TERRA}, S: storeys([7.8], [9.6]), e: 10.9, slope: roof(10.9, 2.9, 1.5), foot: 3.4, heads: ['round'], gutter: 'blocks', bays: [{t: 2.6, w: 1.9, door: 0, wide: 2.6}], more: all(box(b, 2.6, 2.7, [[4.4, 5.8], [6.15, 6.75]], 3.6, 7.1), p => flatDormer(p, BRICK, 2.7, 1.8, 3, 11.5, 13.4)), g: {paint: [[0, 5.43]], col: 'dark', shops: [shop(0.5, 4.9, 'dark', 0.5, 2.6, 0.5)]}},
    {k: PINK, S: storeys([4.4, 7.7, 10.8], [5.6, 9.7, 13.4]), e: 14.0, slope: roof(14, 2.0, 1.2), foot: 4.1, heads: ['white', 'flat', 'arch'], gutter: 'blocks', bays: [...on([0], at([1.0, 2.55, 3.95, 5.65, 7.1, 8.55], 1.0)), ...on([1, 2], [{t: 1.0, w: 0.95}, {t: 3.25, w: 2.3}, {t: 6.35, w: 2.3}, {t: 8.55, w: 0.95}])], tops: [tower(1.05), tower(8.5)], lucarnes: [{t: 3.3, w: 1.6, flat: true, h: 1.3}, {t: 6.3, w: 1.6, flat: true, h: 1.3}],
      more: all(p => { p.box(0.2, 9.36, 7.2, 7.4, 0, 0.9, STONE); for (let t = 1.95; t < 7.7; t += 0.16) p.box(t - 0.014, t + 0.014, 7.4, 8.25, 0.8, 0.83, 'green'); p.box(1.9, 7.65, 8.22, 8.28, 0.78, 0.86, 'green'); }, stripes([1.0, 3.25, 6.35, 8.55], [9.9, 13.6], 1.1, TERRA)), g: {paint: [[0, 9.56]], col: 'dark', shops: [shop(0.5, 4.4, 'dark', 0.4, 2.6, 0.9), shop(5.0, 9.1, 'dark', 0.4, 2.6, 0.9)]}},
    black(7.34, [1.95, 3.85, 5.65], {S: storeys([5.7, 8.8], [7.6, 10.8]), e: 12.1, windows: [[1.45, 1.5], [3.35, 1.0], [4.6, 1.0]], door: 6.35}),
    black(6.19, [1.3, 3.05, 4.75], {S: storeys([5.6, 8.7], [7.7, 10.7]), e: 11.9, windows: [[1.25, 1.1], [2.9, 1.1]], door: 4.75}),
    // no. 28 (1899): two houses in mirror image, a brick tower at each end
    {k: RED, S: S28, e: 13.0, slope: roof(13, 1.9, 0.7), foot: 3.4, heads: ['white', 'round', 'round'], gutter: 'blocks', bays: [...on([0], [{t: 1.1, w: 0.95}, {t: 2.3, w: 0.95}, {t: 7.95, w: 0.95}, {t: 9.15, w: 0.95}]), ...on([1, 2], [...wide.map((t): Bay => ({t, w: 1.7, door: 1, wide: 2.7})), ...at(mid, 1.25)])], tops: wide.map(t => ({m: t, half: [], line: [[t - 1.2, 15.7], [t + 1.2, 15.7]] as Pt[], w: 1.1, at: t, y: [13.1, 14.7] as Pt, hoist: false, coping: STONE})), lucarnes: [{t: 3.95, w: 0.8, flat: true, h: 1.1}, {t: 6.3, w: 0.8, flat: true, h: 1.1}],
      more: all(slats(4.0, 1.4, 3.7, 5.6), slats(6.25, 1.4, 3.7, 5.6), stripes([...wide, ...mid], [8.0, 11.0], 1.9)), g: {paint: [[0, 10.27]], col: TRIM, shops: [shop(0.4, 3.1, TRIM, 0.4, 2.8, 0.4), shop(7.2, 9.9, TRIM, 0.4, 2.8, 0.4)], doors: [...dk(3.6, 1, 1.0), ...dk(5.7, 1, 1.0)]}},
    // no. 16 (1892): a school of three tall floors with a stepped gable at each end
    {k: RED, S: storeys([6.5, 11.3], [9.1, 13.8]), e: e16, slope: roof(e16, 2.0, 1.0), foot: 5.3, heads: LINTEL, gutter: 'arcade', deep: 9, bays: [...at([2.2, 3.6, 5.1], 1.1), ...at([9.0, 11.2, 13.4, 15.9, 18.3, 20.6], 1.5), {t: 24.2, w: 1.5}], tops: [{m: 3.6, half: [[3.3, 15.8], [3.3, 16.2], [1.2, 17.8], [1.2, 18.5], [0.4, 19.0]], w: 1.0, y: [15.9, 17.5], coping: STONE, hoist: false}, {m: 24.2, half: [[2.1, 15.8], [2.1, 16.2], [0.9, 17.5], [0.9, 18.2], [0.4, 18.6]], w: 0.9, y: [15.7, 17.0], coping: STONE, hoist: false}], lucarnes: [9.3, 13.2, 17.4, 20.0].map(t => ({t, w: 1.3, flat: true, h: 1.3})),
      more: all(course([5.5, 10.4], STONE, 0.22, 0.12), stripes([], [6.3, 11.1, 14.2], 1, STONE), quoins([0.3, 7.1, 21.7, 26.3], 5.8, 15.0, STONE), p => { p.slab([[15.0, 17.2], [15.9, 17.2], [15.45, 18.5]], -1.4, -0.5, 'slate'); p.box(23.2, 25.2, 3.3, 3.8, 0, 0.2, STONE); }), g: {windows: [2.2, 3.6, 5.1, 9.0, 11.2, 13.4, 15.9, 18.3, 20.6].map(t => win(t, t < 6 ? 1.1 : 1.5, 2.0, 4.2)), doors: doors(23.6, 1, PAINT, 1.2)}},
    banded(6.36, false, false), banded(6.2, true, true), banded(6.12, false, false),
  ]);
}

/* Nos. 68-74 (1882): one narrow front four times, two floors under a plain pointed gable. */
function pointedFront(k: Look, W: number, g: Line['g'], more?: Piece): Line {
  const m = W / 2, e = 10.3;
  return {k, S: storeys([3.85, 6.95], [6.05, 9.05]), e, slope: roof(e, 0.9, 0.6), foot: 3.5, heads: FLAT, gutter: 'coping', bays: at([m - 1.8, m, m + 1.8], 1.25), tops: [{m, half: [[m - 0.12, 10.9], [0.35, 13.2], [0.35, 13.7]], w: 1.05, y: [9.95, 11.25], hoist: false, coping: STONE}],
    more: all(p => { for (const y of [6.12, 9.12]) for (const t of [-1.8, 0, 1.8]) p.box(m + t - 0.12, m + t + 0.12, y, y + 0.32, 0, 0.08, TRIM); }, ...(more ? [more] : [])), g};
}
/** A stepped neck gable, left half; the smaller one stands on narrower shoulders. */
const NECK: Pt[] = [[2.75, 14.9], [2.6, 15.7], [2.0, 16.3], [1.65, 16.4], [1.65, 17.3], [1.05, 17.4], [0.85, 18.3], [0.3, 18.8]], NECK2: Pt[] = [[2.1, 14.9], [1.95, 15.6], [1.35, 16.3], [1.1, 16.4], [1.1, 17.1], [0.45, 17.2], [0.4, 18.0]];

export function buildOve50Row(_w: number, _d: number, b: BuildingTools) {
  const E = 14.2, slope = roof(E, 2.6, 1.6), S = storeys([4.5, 7.8, 11.3], [6.5, 10.2, 13.3]), body: Partial<Line> = {k: BROWN, S, e: E, slope, foot: 4.2, heads: BLOCKS, gutter: 'blocks', bare: true};
  cornerBody(b, [[-76.12, 37.81], [-73.84, 43.37], [-58.97, 37.20]], 9, slope, BROWN);
  loose(b, STREET, [[[-80.78, 26.51], [-76.12, 37.81]], [[-76.12, 37.81], [-73.84, 43.37]], [[-73.84, 43.37], [-58.97, 37.20]], [[-58.97, 37.20], [-54.01, 35.14]], [[-48.60, 32.70], [-43.29, 30.24]], [[-43.29, 30.24], [-37.97, 27.78]], [[-37.97, 27.78], [-32.66, 25.25]], [[-32.66, 25.25], [-27.39, 22.74]], [[-27.39, 22.74], [-22.02, 20.22]], [[-22.02, 20.22], [-16.68, 17.65]], [[-1.33, 10.14], [5.44, 7.12]], [[5.44, 7.12], [12.36, 3.73]], [[-54.01, 35.14], [-48.60, 32.70]]], [
    // no. 76 (1903), on the Eerste Constantijn Huygensstraat
    {k: BROWN, S: storeys([5.5, 9.0], [7.8, 11.1]), e: 12.4, slope: roof(12.4, 2.4, 0.9), foot: 4.8, heads: ['flat', 'flat'], bays: [{t: 1.15, w: 1.35}, {t: 4.2, w: 1.6, door: 0, wide: 2.8, side: 1.15}, {t: 8.0, w: 1.6, door: 0, wide: 2.8, side: 1.15}, {t: 10.85, w: 1.35}], tops: [{m: 1.2, half: [[1.15, 14.6], [0.75, 15.5], [0.55, 16.5]], w: 1.0, y: [12.6, 14.5], round: true, hoist: false, coping: STONE}, {m: 10.85, half: [], line: [[9.55, 15.8], [12.15, 15.8]], w: 1.2, y: [12.7, 14.4], hoist: false, coping: STONE}], lucarnes: [{t: 4.2, w: 1.9, flat: true, h: 1.9}, {t: 8.0, w: 1.9, flat: true, h: 1.9}],
      g: {street: 'Eerste Constantijn Huygensstraat', paint: [[0, 12.22]], col: 'dark', shops: [shop(1.5, 5.2, 'dark', 0.6, 3.1, 0.9), shop(7.2, 10.5, 'dark', 0.6, 3.1, 0.9)], doors: [...dk(0.35, 1, 0.8), ...dk(11.05, 1, 0.8)]}},
    {...body, k: BROWN, S, e: E, ends: [0, 0.8], bays: [{t: 1.9, w: 1.9, floors: [0, 1]}, {t: 4.75, w: 1.05, floors: [0]}, ...on([2], at([1.0, 2.95, 4.75], 1.1))], tops: [{m: 3.0, half: NECK, w: 1.05, y: [15.2, 16.4], coping: STONE}], more: box(b, 4.85, 1.7, [[8.3, 10.3]], 7.6, 10.75), g: {street: 'Eerste Constantijn Huygensstraat', paint: [[0, 6.01]], col: STONE, shops: [shop(2.4, 4.2, STONE, 0.6, 3.2, 0.4)], doors: dk(0.4, 1, 0.9)}},
    {...body, k: BROWN, S, e: E, ends: [0.8, 0], bays: [{t: 3.1, w: 1.25}, {t: 7.6, w: 1.25, door: 1, wide: 1.8}, {t: 10.2, w: 1.25, door: 1, wide: 1.8}, {t: 13.75, w: 1.8}], tops: [{m: 3.0, half: NECK, w: 1.05, y: [15.2, 16.4], coping: STONE}, {m: 13.7, half: NECK2, w: 0.95, y: [15.2, 16.4], coping: STONE, hoist: false}], lucarnes: [{t: 7.6, w: 1.3, flat: true, h: 1.4}, {t: 10.2, w: 1.3, flat: true, h: 1.4}], more: box(b, 1.0, 1.5, [[8.3, 10.3]], 7.6, 10.75),
      g: {paint: [[0, 16.1]], col: STONE, shops: [shop(1.0, 5.3, STONE, 0.6, 3.2, 0.5), shop(6.0, 10.8, STONE, 0.6, 3.2, 0.5), shop(11.8, 15.6, 'dark', 0.6, 3.2, 0.7)]}},
    {k: BROWN, S: [], e: 4.7, slope: roof(4.7, 0.3, 0.6), foot: 4.4, gutter: 'coping', bays: [], deep: 9, g: {paint: [[0, 5.37]], col: 'dark', shops: [shop(0.5, 4.8, 'dark', 0.6, 3.2, 0.7)]}},
    pointedFront(RED, 5.85, {paint: [[0, 5.85]], col: 'dark', shops: [shop(2.2, 5.4, 'dark', 0.4, 2.7, 0.5)], doors: dk(0.6, 1, 0.9)}), pointedFront(RED, 5.86, {paint: [[0, 5.86]], col: 'dark', shops: [shop(0.4, 3.6, 'dark', 0.4, 2.7, 0.5)], doors: dk(4.4, 1, 0.9)}),
    pointedFront(BROWN, 5.88, {paint: [[0, 5.88]], col: STONE, shops: [shop(1.6, 5.4, STONE, 0.6, 2.7, 0.5)], doors: dk(0.5, 1, 0.85)}), pointedFront(RED, 5.84, {paint: [[0, 5.84]], col: TILE, shops: [shop(0.5, 5.3, TILE, 0.5, 2.5, 0.7)]}),
    {k: DARK, S: storeys([3.85, 7.5], [6.35, 9.75]), e: 11.0, slope: roof(11, 0.9, 0.8), foot: 3.6, heads: FLAT, bays: at([1.15, 2.97, 4.78], 1.25), more: all(cornice(11, 0.5, 0.6), p => p.slab([[1.6, 11.05], [4.3, 11.05], [2.95, 12.1]], -0.2, 0.3, TRIM)), g: {paint: [[0, 5.93]], col: TERRA, shops: [shop(2.0, 5.4, TERRA, 0.5, 2.5, 0.5)], doors: doors(0.6, 1, TERRA, 0.95)}},
    {k: {...WHITE, roof: TERRA}, S: storeys([3.45], [5.7]), e: 7.1, slope: roof(7.1, 1.1, 1.2), foot: 3.1, heads: FLAT, bays: at([1.2, 2.97, 4.75], 1.25), more: all(cornice(7.1, 0.9, 0.9), hoist(2.97, 7.1, 1.7, 1.2)), g: {shops: [shop(2.5, 5.4, 'dark', 0.6, 2.4, 0.2)], doors: doors(0.95, 1, PAINT, 0.9)}},
    // no. 50 (1912): a white bay beside a small gable, and a wide plain front under a steep roof
    {k: BROWN, S: storeys([4.1, 7.3, 10.7], [6.2, 9.1, 12.8]), e: 14.1, slope: roof(14.1, 1.4, 1.2), foot: 3.8, heads: FLAT, gutter: 'coping', bays: [...on([1, 2], at([1.35, 2.75], 1.1)), {t: 2.95, w: 1.0, floors: [0]}, {t: 5.5, w: 1.7, door: 2, wide: 2.8, floors: [2]}], oriels: [{t: 5.5, w: 2.7, on: [0, 1], white: true}], tops: [{m: 1.75, half: [[1.5, 14.6], [1.3, 15.2], [0.35, 16.6], [0.35, 17.0]], w: 1.1, y: [14.0, 15.3], coping: STONE}], lucarnes: [{t: 5.5, w: 1.4, flat: true, h: 1.0}],
      more: slats(1.2, 1.2, 4.0, 6.3), g: {paint: [[0, 7.41]], col: TERRA, shops: [shop(3.0, 6.9, TERRA, 0.5, 3.0, 0.4)], doors: dk(0.7, 1, 1.1)}},
    {k: BROWN, S: storeys([4.9, 8.2, 11.3], [7.0, 10.4, 13.4]), e: 14.3, slope: roof(14.3, 2.9, 1.3), foot: 4.2, heads: FLAT, bays: at([1.85, 3.85, 5.85], 1.35), more: all(cornice(14.3, 0.35, 0.3), p => flatDormer(p, BRICK, 3.85, 2.9, 3, 14.9, 16.2)), g: {paint: [[0, 7.71]], col: WOOD, shops: [shop(1.6, 6.2, WOOD, 0.5, 3.0, 0.6)], doors: [...dk(0.4, 1, 0.85), ...dk(6.5, 1, 0.85)]}},
    // no. 72: the same pointed front as nos. 62 to 68
    pointedFront(BROWN, 5.93, {paint: [[0, 5.93]], col: 'dark', shops: [shop(0.5, 4.8, 'dark', 0.4, 2.7, 0.5)], doors: dk(4.95, 1, 0.8)}),
  ]);
}

/* Nos. 130 and 132 (1893): red brick banded in yellow, a white round gable from wall to wall. */
function roundGable(W: number, left: boolean): Line {
  const e = 12.2, m = W / 2, T = [m - 1.85, m, m + 1.85], d = left ? T[0] : T[2], g = left ? [T[1], T[2]] : [T[0], T[1]];
  return {k: RED, S: storeys([5.8, 9.1], [8.0, 11.4]), e, slope: roof(e, 1.4, 1.2), foot: 5.2, heads: ARCH, gutter: 'coping', band: TILE, bandYs: [7.2, 8.7, 10.6, 11.9], bays: [{t: T[0], w: 1.15}, {t: m, w: 1.15, door: 0, wide: 1.8}, {t: T[2], w: 1.15}], tops: [{m, half: [[m - 0.1, 12.4], [2.5, 13.8], [1.6, 15.1], [0.1, 16.1]], w: 0.95, at: m - 0.75, also: [[m + 0.75, 0.95]], y: [12.5, 13.9], hoist: false, coping: TRIM}],
    more: all(p => { archRing(p, {t: m, w: 4.4, sill: 12.3, spring: 12.5, crown: 14.6}, TRIM, {th: 0.42}); }, stripes(T, [3.4, 4.4], 1.5, TILE), stoop(d, 1.0, 1.5, 3.6), p => { for (const t of [-0.45, 0, 0.45]) p.face(rect(d + t - 0.16, d + t + 0.16, 4.0, 4.75), [], 0.015, 'green'); }, basement(g, 1.0, 0.5, 1.6)), g: {windows: g.map(t => win(t, 1.15, 2.6, 4.7))}};
}
/* Nos. 134-138 (1892): three windows, balconies up the middle, a stair door under a small arch. */
function three(W: number, left: boolean, S: Line['S'], o: Partial<Line> & {e: number}, store = false): Line {
  const m = W / 2, T = [m - 2.0, m, m + 2.0], d = left ? T[0] : T[2], g = left ? [T[1], T[2]] : [T[0], T[1]];
  return {k: BROWN, S, slope: roof(o.e, 1.7, 0.9), foot: 5.4, heads: ARCH, gutter: 'arcade', bays: [{t: T[0], w: 1.25}, {t: m, w: 1.25, door: 0, wide: 2.0}, {t: T[2], w: 1.25}], ...o,
    more: all(stoop(d, 1.05, 1.3, 3.5), p => { for (const s of [-0.3, 0.3]) p.face(rect(d + s - 0.2, d + s + 0.2, 3.9, 5.0), [], 0.015, 'green'); archRing(p, {t: d, w: 1.1, sill: 3.8, spring: 5.0, crown: 5.35}, STONE, {th: 0.14}); }, ...(store ? [] : [basement(g, 1.15, 1.0, 2.2)]), ...(o.more ? [o.more] : [])), g: store ? {windows: g.map(t => win(t, 1.25, 2.8, 4.9)), shops: [shop(g[0] - 0.7, g[1] + 0.7, TRIM, 0.5, 2.4, 0.2)]} : {windows: g.map(t => win(t, 1.25, 2.8, 4.9))}};
}

export function buildOve112Row(_w: number, _d: number, b: BuildingTools) {
  const e = 14.0, slope = roof(e, 1.7, 1.2), S = storeys([5.05, 8.15, 11.1], [6.9, 10.1, 13.2]), base: Partial<Line> = {k: RED, slope, foot: 4.5, heads: BLOCKS, gutter: 'blocks', bare: true};
  const e6 = 11.6, slope6 = roof(e6, 1.6, 1.0), S6 = storeys([4.5, 7.7], [6.7, 9.8]), base6: Partial<Line> = {k: BROWN, slope: slope6, foot: 4.1, heads: LINTEL, bare: true, more: cornice(e6, 1.2, 0.9)};
  cornerBody(b, [[-3.19, 6.49], [4.95, 3.25], [5.71, 1.49], [1.33, -8.74]], 7, slope, RED); cornerBody(b, [[-108.71, 48.69], [-101.40, 45.52], [-100.25, 43.50], [-104.50, 33.05]], 7, slope6, BROWN);
  loose(b, STREET, [[[-108.71, 48.69], [-101.40, 45.52]], [[-101.40, 45.52], [-100.25, 43.50]], [[-100.25, 43.50], [-104.50, 33.05]], [[-80.54, 36.37], [-75.55, 34.45]], [[-75.55, 34.45], [-69.36, 32.18]], [[-69.36, 32.18], [-63.19, 29.79]], [[-63.19, 29.79], [-57.01, 27.39]], [[-57.01, 27.39], [-51.46, 25.34]], [[-51.46, 25.34], [-45.84, 23.21]], [[-45.84, 23.21], [-40.17, 20.94]], [[-7.54, 8.27], [-3.19, 6.49]], [[-3.19, 6.49], [4.95, 3.25]], [[4.95, 3.25], [5.71, 1.49]], [[5.71, 1.49], [1.33, -8.74]]], [
    {...base6, S: S6, e: e6, ends: [0, 0.33], bays: at([1.9, 5.7], 1.6), more: all(cornice(e6, 1.2, 0.9), hoist(5.6, e6, 2.0, 1.2)), g: {shops: [shop(3.9, 7.0, 'dark', 0.6, 3.2, 0.6)], doors: [...doors(0.25, 1, PAINT, 0.85), ...doors(1.45, 1, PAINT, 0.85), ...doors(2.7, 1, 'dark', 0.85)]}},
    {...base6, S: S6, e: e6, ends: [0.33, 0.49], bays: at([1.16], 1.0), g: {doors: dk(0.7, 1, 0.95)}},
    {...base6, S: S6, e: e6, ends: [0.49, 0], bays: at([4.6, 7.0, 9.4], 1.3), more: all(cornice(e6, 1.2, 0.9), hoist(4.4, e6, 1.8, 1.1), p => { for (const y of [4.6, 7.7]) p.face(rect(1.35, 2.65, y, y + 2.1), [], 0.012, STONE); }), g: {street: 'Eerste Constantijn Huygensstraat', shops: [shop(0.5, 3.3, 'dark', 0.8, 3.0, 0.6)], windows: [win(5.3, 1.2, 1.7, 3.4), win(9.4, 1.2, 1.7, 3.4)], doors: dk(7.0, 1, 0.9)}},
    {k: BROWN, S: storeys([6.7, 9.5], [8.4, 11.2]), e: 12.7, slope: roof(12.7, 1.6, 0.9), foot: 5.6, heads: ARCH, gutter: 'arcade', bays: at([1.8, 3.5], 1.2), lucarnes: [{t: 1.7, w: 1.0, flat: true, h: 0.9}, {t: 3.6, w: 1.0, flat: true, h: 0.9}], more: p => { for (const t of [1.8, 3.5]) p.face(rect(t - 0.6, t + 0.6, 3.9, 5.0), [], 0.015, 'green'); }, g: {paint: [[0, 5.35]], col: STONE, shops: [shop(0.5, 3.6, STONE, 0.6, 2.7, 0.4)], doors: dk(4.1, 1, 0.85)}},
    three(6.59, true, storeys([6.2, 9.3], [8.3, 11.6]), {e: 13.1, tops: [{m: 3.3, half: [[0.95, 13.3], [0.95, 14.6], [0.25, 16.0], [0.25, 16.3]], w: 0.95, y: [13.2, 14.4], hoist: false, coping: STONE}], lucarnes: [{t: 1.2, w: 1.0, flat: true, h: 0.6}, {t: 5.4, w: 1.0, flat: true, h: 0.6}]}),
    three(6.62, false, storeys([6.1, 9.3], [8.3, 11.6]), {e: 14.0, k: DARK, gutter: 'coping', slope: roof(14, 0.9, 1.0), tops: [{m: 3.31, half: [[2.3, 14.6], [2.3, 15.4], [1.75, 15.4], [1.75, 16.3], [1.0, 16.3], [1.0, 17.0]], w: 1.05, y: [12.7, 14.4], coping: STONE}], more: p => { for (const t of [1.31, 5.31]) archRing(p, {t, w: 1.3, sill: 12, spring: 12.2, crown: 12.8}, STONE, {th: 0.1}); }}, true),
    three(6.63, true, storeys([5.9, 9.2], [8.1, 11.5]), {k: RED, e: 12.9, tops: [{m: 3.3, half: [], line: [[2.35, 15.6], [4.25, 15.6]], w: 1.05, y: [13.0, 14.6], coping: STONE}], lucarnes: [{t: 1.2, w: 1.2, flat: true, h: 0.7}, {t: 5.4, w: 1.2, flat: true, h: 0.7}]}, true),
    roundGable(5.92, false), roundGable(6.01, true),
    {k: BROWN, S: storeys([3.2, 6.2, 9.2], [5.2, 8.1, 11.2]), e: 12.7, slope: roof(12.7, 1.7, 0.9), foot: 2.9, heads: LINTEL, bays: [{t: 1.2, w: 1.2}, {t: 3.05, w: 1.2, door: 1, wide: 2.0}, {t: 4.9, w: 1.2}], more: all(cornice(12.7, 1.0, 0.9), roundHoist(3.05, 12.7, 1.7, 1.0), stripes([1.2, 3.05, 4.9], [3.9, 4.7, 7.0, 7.7, 10.0, 10.7], 1.5), course([5.8, 8.8], TRIM, 0.16, 0.1)), g: {windows: [win(1.2, 1.2, 0.9, 2.5), win(3.05, 1.2, 0.9, 2.5)], doors: dk(4.45, 1, 0.95)}},
    {k: BROWN, S: storeys([5.8, 8.8, 11.7], [7.3, 10.7, 13.3]), e: 14.2, slope: roof(14.2, 1.6, 1.0), foot: 4.7, heads: ['flat', 'flat', 'white'], gutter: 'coping', bays: [{t: 0.75, w: 0.65, floors: [0, 1, 2]}, {t: 3.05, w: 1.9, floors: [2]}], tops: [{m: 2.7, half: [[1.75, 14.7], [1.5, 15.3], [0.65, 16.6], [0.5, 17.3], [0.4, 18.2]], w: 1.05, y: [14.4, 15.8], coping: STONE, hoist: false}], more: box(b, 3.05, 2.2, [[6.0, 7.4], [8.8, 10.5]], 5.2, 11.1), g: {paint: [[0, 4.7]], col: STONE, shops: [shop(1.5, 3.2, STONE, 0.7, 3.2, 0.5)], doors: [...dk(0.35, 1, 0.8), ...dk(3.6, 1, 0.75)]}},
    // no. 112 (1889), round the corner of the Eerste Constantijn Huygensstraat
    {...base, S, e, ends: [0, 0.6], bays: at([0.85, 2.45, 4.0], 1.15), tops: [{m: 2.45, half: [[1.75, 14.3], [1.75, 15.7], [1.1, 15.7], [1.1, 17.0]], w: 1.05, y: [14.2, 16.0], coping: STONE}], more: all(quoins([5.0, 8.4], 5.0, 13.4), course([4.55], TRIM, 0.3, 0.14), p => { p.box(5.9, 7.4, 5.0, 5.5, 0, 0.12, TRIM); p.face(rect(6.05, 7.25, 5.5, 6.7), [], 0.05, TRIM); p.slab([[5.95, 6.7], [7.35, 6.7], [6.65, 7.6]], 0, 0.1, TRIM); }), g: {paint: [[0, 8.76]], col: TRIM, shops: [shop(1.4, 4.2, TRIM, 1.0, 2.8, 1.2), shop(5.1, 8.1, TRIM, 1.0, 2.8, 1.2)], doors: dk(0.3, 1, 0.85)}},
    {...base, S, e, ends: [0.6, 0.6], bays: [{t: 0.96, w: 1.0}], g: {paint: [[0, 1.92]], col: TRIM, doors: dk(0.5, 1, 0.95)}},
    {...base, S, e, ends: [0.6, 0], bays: [...at([0.9, 2.5, 4.2, 6.1], 1.15), {t: 8.0, w: 1.15, door: 1, wide: 1.9}, {t: 9.95, w: 1.15}], tops: [{m: 8.0, half: [], line: [[7.0, 16.6], [9.0, 16.6]], w: 1.05, y: [14.2, 15.9], coping: STONE}], lucarnes: [{t: 2.5, w: 1.0, flat: true, h: 1.3}], more: course([4.55], TRIM, 0.3, 0.14), g: {street: 'Eerste Constantijn Huygensstraat', paint: [[0, 11.13]], col: TRIM, shops: [shop(0.5, 5.0, TRIM, 1.0, 3.3, 0.7), shop(5.9, 9.0, TRIM, 1.0, 3.3, 0.7)], doors: dk(9.6, 1, 0.85)}},
  ]);
  // the rest of that side street: red brick with white blocks, a gate to the yard under a white arch, two stair doors and a shop
  const eR = 14.9, SR = storeys([5.8, 9.0, 12.0], [8.0, 11.1, 13.9]), TR = [1.35, 3.0, 4.75, 6.7, 8.45, 10.6];
  loose(b, STREET, [[[-104.5, 33.05], [-108.85, 22.05]]], [
    {k: RED, S: SR, e: eR, slope: roof(eR, 1.9, 1.3), foot: 5.0, heads: BLOCKS, gutter: 'blocks', bays: TR.map((t, i): Bay => i === 1 || i === 4 ? {t, w: 1.2, door: 0, wide: 1.9} : {t, w: 1.2}), lucarnes: [{t: 3.0, w: 1.3}, {t: 8.45, w: 1.3}], doorTop: 3.3,
      more: all(course([4.75], TRIM, 0.3, 0.14), p => { const arc = Array.from({length: 11}, (_, i): Pt => [2.4 + 1.35 * Math.cos(i * Math.PI / 10), 2.7 + 1.3 * Math.sin(i * Math.PI / 10)]);
        p.slab(rect(0.35, 4.45, 0.05, 4.75), 0, 0.12, TRIM, [[[3.75, 0.05], ...arc, [1.05, 0.05]]]); p.face([[1.05, 0.05], [3.75, 0.05], ...arc], [], 0.02, 'green'); for (let t = 1.2; t < 3.7; t += 0.28) p.box(t - 0.02, t + 0.02, 0.1, 2.9, 0.05, 0.08, 'dark'); p.box(1.05, 3.75, 2.75, 2.85, 0.04, 0.09, 'dark'); }),
      g: {street: 'Eerste Constantijn Huygensstraat', shops: [shop(7.2, 10.1, TRIM, 0.6, 3.3, 0.7)], doors: [...dk(4.75, 1, 0.9), ...dk(6.1, 1, 0.9), ...dk(10.55, 1, 0.9)]}},
  ]);
}

/* Nos. 148-160 (1883): brown brick, three windows on two floors, a white hoist dormer. */
function plain(W: number, g: Line['g'], more?: Piece): Line {
  const m = W / 2, e = 10.6;
  return {k: BROWN, S: storeys([4.3, 7.2], [6.3, 9.2]), e, slope: roof(e, 1.4, 1.0), foot: 3.6, heads: FLAT, bays: at([m - 1.85, m, m + 1.85], 1.25), more: all(cornice(e, 0.9, 0.7), hoist(m, e, 1.75, 1.15), ...(more ? [more] : [])), g};
}
/* Nos. 164-170 (1885): red brick banded in yellow, a white door frame over the balcony, a round-topped dormer. */
function trimmed(W: number, left: boolean): Line {
  const m = W / 2, e = 13.1, T = [m - 1.72, m, m + 1.72], d = left ? T[0] : T[2], g = left ? [T[1], T[2]] : [T[0], T[1]];
  return {k: RED, S: storeys([3.95, 6.85, 9.6], [5.9, 8.8, 11.7]), e, slope: roof(e, 1.5, 0.8), foot: 3.3, heads: ARCH, bays: [{t: T[0], w: 1.05}, {t: m, w: 1.05, door: 0, wide: 1.9, floors: [0]}, {t: m, w: 1.05, floors: [1, 2]}, {t: T[2], w: 1.05}],
    more: all(cornice(e, 0.9, 0.8), roundHoist(m, e, 1.4, 1.0), course([6.6, 9.4], TILE, 0.14, 0.05), stripes(T, [5.4, 8.3, 11.2], 1.3, TILE), p => { for (const s of [-1, 1]) p.box(m + s * 0.72 - 0.13, m + s * 0.72 + 0.13, 3.7, 6.1, 0, 0.1, TRIM); p.box(m - 0.95, m + 0.95, 6.1, 6.4, 0, 0.2, TRIM); }), g: {paint: [[0, W]], col: STONE, windows: g.map(t => win(t, 1.05, 0.9, 2.8)), doors: dk(d - 0.48, 1, 0.95)}, doorTop: 2.85};
}
/* Nos. 172-176 (1907): five storeys of dark brick, the middle window standing forward between two piers. */
function five(W: number, store: boolean): Line {
  const m = W / 2, e = 17.4, T = [m - 1.72, m, m + 1.72];
  return {k: DARK, S: storeys([4.7, 7.8, 11.0, 14.3], [6.7, 9.9, 13.2, 15.8]), e, slope: roof(e, 0.4, 0.6), foot: 4.1, heads: ['flat', 'flat', 'flat', 'round'], gutter: 'coping', bays: [...on([0, 1, 2], at([T[0], T[2]], 1.15)), ...on([3], at([T[0], T[2]], 0.85)), {t: m, w: 1.15}],
    more: all(p => { for (const [y0, y1] of [[4.5, 7.15], [7.43, 13.9]]) for (const s of [-1, 1]) p.box(m + s * 0.85 - 0.16, m + s * 0.85 + 0.16, y0, y1, 0, y0 < 5 ? 0.3 : 0.18, 'sandstone'); for (const y of [7.15, 13.9]) p.box(m - 1.05, m + 1.05, y, y + 0.28, 0, 0.42, STONE); p.box(m - 1.05, m + 1.05, 16.9, 17.8, -0.3, 0.16, 'sandstone'); p.box(m - 1.1, m + 1.1, 17.75, 17.9, -0.35, 0.22, STONE); }, ...(store ? [awnings([2.35], 4.5, 3.75, TRIM, 0.45)] : [fan(m, 2.9, 2.7, 2.75, 3.85), p => { for (const t of [T[0] - 0.4, T[2] + 0.4]) p.face(rect(t - 0.2, t + 0.2, 2.7, 3.7), [], 0.015, 'green'); }])),
    g: store ? {shops: [shop(0.4, 4.4, STONE, 0.4, 2.7, 0.4)], doors: dk(4.75, 1, 0.75)} : {shops: [shop(m - 1.35, m + 1.35, 'dark', 0.5, 2.5, 0.1)], piers: true, doors: [...dk(0.3, 1, 0.75), ...dk(W - 1.05, 1, 0.75)]}};
}
export function buildOve148Row(_w: number, _d: number, tools: BuildingTools) {
  const b = founded(tools, 1.2); // the yards lie 1 m under the street
  const cafe = (left: boolean): Line['g'] => ({paint: [[0, 5.9]], col: WOOD, shops: [left ? shop(1.6, 5.4, WOOD, 0.7, 2.6, 0.6) : shop(0.5, 4.3, WOOD, 0.7, 2.6, 0.6)], doors: doors(left ? 0.5 : 4.6, 1, WOOD, 0.85)});
  loose(b, STREET, [[[-58.05, 34.14], [-52.90, 31.90]], [[-52.90, 31.90], [-47.75, 29.66]], [[-47.75, 29.66], [-42.60, 27.41]], [[-42.60, 27.41], [-37.45, 25.19]], [[-37.45, 25.19], [-32.44, 23.02]], [[-32.44, 23.02], [-27.24, 20.77]], [[-27.24, 20.77], [-21.98, 18.51]], [[-21.98, 18.51], [-16.56, 16.17]], [[-16.56, 16.17], [-11.14, 13.82]], [[-11.14, 13.82], [-5.18, 11.27]], [[-5.18, 11.27], [0.50, 8.83]], [[0.50, 8.83], [5.78, 6.56]]], [
    five(5.62, true), five(5.62, false), five(5.62, false), trimmed(5.59, false), trimmed(5.46, true), trimmed(5.67, false), trimmed(5.72, true),
    plain(5.9, cafe(true), awnings([2.95], 5.4, 3.3, 'green', 0.5)), plain(5.91, cafe(false), awnings([2.95], 5.4, 3.3, 'green', 0.5)),
    plain(6.48, {paint: [[0, 6.48]], col: 'dark', shops: [shop(0.4, 4.1, 'dark', 0.6, 2.8, 0.6)], doors: dk(4.5, 2, 0.75)}), plain(6.18, {shops: [shop(0.5, 4.7, 'dark', 0.4, 3.0, 0.2)], doors: dk(5.1, 1, 0.8)}),
    plain(5.75, {windows: [win(2.9, 1.25, 1.2, 3.1), win(4.7, 1.25, 1.2, 3.1)], doors: dk(0.4, 2, 0.75)}, course([3.65], STONE, 0.2, 0.1)),
  ]);
}

export function buildOve182Row(_w: number, _d: number, b: BuildingTools) {
  const T = [1.05, 2.72, 4.4, 6.05], S = [4.6, 7.7, 10.7], H = [6.3, 9.3, 12.2];
  loose(b, STREET, [[[-33.09, 22.37], [-26.53, 19.65]], [[-25.65, 19.32], [-18.08, 16.04]], [[-18.08, 16.04], [-15.24, 14.81]], [[-15.24, 14.81], [1.20, 7.69]], [[1.23, 7.75], [5.23, 6.07]]], [
    {k: RED, S: storeys([4.3], [6.4]), e: 7.8, slope: roof(7.8, 1.4, 0.9), foot: 3.8, heads: ['flat'], bays: at(T, 1.15), more: all(cornice(7.8, 0.8, 0.8), roundHoist(3.55, 7.8, 1.6, 1.1), p => { for (const y of [3.15, 6.5]) for (const t of T) p.box(t - 0.13, t + 0.13, y, y + 0.34, 0, 0.1, TRIM); }), g: {windows: [T[0], T[1], T[3]].map(t => win(t, 1.15, 0.8, 3.0)), doors: dk(T[2] - 0.45, 1, 0.9)}},
    // no. 184 (1931): a pale front, a narrow brick one, and a long brick one with a canted bay and a stair tower
    {k: {...BRICK, wall: TILE, arch: TILE, roof: TERRA}, S: storeys(S, H), e: 14.6, slope: roof(14.6, 1.7, 1.2), foot: 3.7, heads: FLAT, gutter: 'coping', bays: [{t: 2.0, w: 1.4, door: 0, wide: 2.8, floors: [0]}, ...on([1, 2], [{t: 2.0, w: 1.9}]), {t: 6.0, w: 1.9}], more: p => { p.box(3.6, 8.2, 14.6, 14.85, 0, 0.5, TRIM); flatDormer(p, BRICK, 6.1, 1.6, 2, 15.0, 16.0); }, g: {shops: [shop(0.7, 5.0, WOOD, 0.8, 2.8, 0.2)], doors: doors(5.7, 1, WOOD, 1.1)}},
    {k: RED, S: storeys([4.8, 7.8, 10.7], [6.4, 9.3, 12.2]), e: 13.3, slope: roof(13.3, 2.0, 1.0), foot: 4.0, heads: FLAT, bays: [{t: 1.55, w: 1.5}], more: all(cornice(13.3, 0.4, 0.2), p => flatDormer(p, BRICK, 1.5, 0.95, 1, 13.5, 14.8)), g: {paint: [[0, 3.09]], col: 'dark', doors: dk(0.8, 1, 1.0)}},
    {k: RED, S: storeys([...S, 13.8], [...H, 14.6]), e: 15.2, slope: roof(15.2, 2.3, 1.8), foot: 4.1, heads: FLAT, bays: [{t: 2.2, w: 1.9, floors: [0]}, ...on([0, 1, 2], at([5.75, 9.3, 12.9], 2.3)), ...on([3], at([4.9, 6.7, 8.5, 10.3, 12.1, 13.9], 0.8)), {t: 16.75, w: 1.2, door: 0, wide: 2.2, floors: [0, 1, 2]}], oriels: [{t: 2.2, w: 2.9, on: [1, 2], depth: 0.8}], tops: [{m: 16.75, half: [], line: [[15.75, 18.2], [17.8, 18.2]], w: 0.9, y: [15.0, 16.4], hoist: false, coping: STONE}],
      more: p => { p.box(0, 15.5, 14.95, 15.25, 0, 0.55, TRIM); p.box(0, 17.7, 4.0, 4.22, 0, 1.0, 'green'); for (let t = 0.05; t < 15.4; t += 0.2) p.box(t - 0.012, t + 0.012, 4.22, 5.1, 0.94, 0.965, 'green'); p.box(0, 15.5, 5.07, 5.13, 0.92, 0.985, 'green'); }, g: {paint: [[0, 17.91]], col: 'dark', shops: [shop(0.5, 4.6, 'dark', 0.3, 3.2, 0.2), shop(5.2, 9.6, 'dark', 0.3, 3.2, 0.2), shop(10.2, 14.8, 'dark', 0.3, 3.2, 0.2)], doors: dk(16.2, 1, 1.0)}},
    {k: BLACK, S: storeys([3.8], [5.7]), e: 6.9, slope: roof(6.9, 1.4, 0.7), foot: 3.4, heads: ['arch'], bays: at([1.2, 3.1], 1.25), more: all(cornice(6.9, 0.7, 0.5), hoist(2.17, 6.9, 1.6, 1.05), p => { for (const t of [1.2, 3.1]) p.box(t - 0.8, t + 0.8, 5.72, 5.95, 0, 0.07, TRIM); }), g: {paint: [[0, 4.34]], col: WOOD, shops: [shop(1.4, 4.0, WOOD, 0.6, 2.3, 0.6)], doors: doors(0.35, 1, WOOD, 0.85)}},
  ]);
}

export const OVERTOOM_10: Record<string, (w: number, d: number, b: BuildingTools) => void> = {'ove-10-36': buildOve10Row, 'ove-50-80': buildOve50Row, 'ove-112-146': buildOve112Row, 'ove-148-176': buildOve148Row, 'ove-182-198': buildOve182Row};
