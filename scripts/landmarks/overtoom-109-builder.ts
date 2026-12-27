/**
 * Overtoom 109 to 217, the odd side round the Tweede Constantijn Huygensstraat (1882 to 1914): one line per house in the words of
 * amsterdam-1910-row.ts. Nos. 125-131 repeat one low front, nos. 135-137 and 207-213 each fold one front over its middle.
 *
 * Sizes were read off rectified panoramas of 2019-01 to 2025-07 (Gemeente Amsterdam, CC BY 4.0). No. 141 stood behind scaffolding in 2025 and
 * follows the picture of 2019.
 */
import type {BuildingTools} from './cultural-builders';
import {archRing, balcony, rect, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {BRICK, doors, PAINT, shop, STONE, TERRA, TILE, TRIM, win, WOOD, type Bay, type Head} from './amsterdam-1910-row';
import {all, at, balustrade, basement, cornice, course, loose, quoins, storeys, stripes, type Line, type Piece} from './amsterdam-1870-row';
import {awnings, bay, cornerBody} from './amsterdam-1930-row';
import {fan, hoist, roundHoist} from './overtoom-200-builder';
import {keys} from './overtoom-5-builder';

const STREET = 'Overtoom', BROWN: Look = {...BRICK, arch: 'brick'}, RED: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, DARK: Look = {...BRICK, wall: 'sandstone', arch: 'sandstone'}, YELLOW: Look = {...BRICK, wall: TILE, arch: TILE}, WHITE: Look = {...BRICK, wall: TRIM, arch: TRIM, trim: TRIM, sill: TRIM}, BLACK: Look = {...BRICK, wall: 'blue', arch: 'blue'}, GREY: Look = {...BRICK, wall: 'copper', arch: 'copper'};
const FLAT: Head[] = ['flat', 'flat', 'flat', 'flat'], ARCH: Head[] = ['arch', 'arch', 'arch', 'arch'];
const roof = (e: number, up = 1.6, lean = 1.2): Slope => ({eaves: e, roof: e + up, lean});
const on = (i: number[], bays: Bay[]): Bay[] => bays.map(c => ({...c, floors: i}));
const dk = (t0: number, n = 1, w = 0.85) => doors(t0, n, 'dark', w);
/** The pavement storey painted one colour over the whole front. */
const base = (W: number, col: typeof TRIM, g: Line['g']): Line['g'] => ({paint: [[0, W]], col, ...g});

/* Nos. 111-131: two storeys, a tiled roof, one white hoist dormer. */
function low(k: Look, W: number, T: number[], S: Line['S'], e: number, up: number, dormers: number[], g: Line['g'], more: Piece[] = []): Line {
  return {k, S, e, slope: roof(e, up, up * 0.75), foot: 3.75, heads: ARCH, bays: at(T, 1.2), more: all(cornice(e, 0.3, 0), ...dormers.map(t => hoist(t, e, 1.45, 0.95)), ...more), g};
}

export function buildOve109Row(_w: number, _d: number, b: BuildingTools) {
  const e = 17.5, S = storeys([6.6, 10.1, 13.5], [9.2, 12.5, 15.9]), slope = roof(e, 1.8, 1.9), SIDE = 'Tweede Constantijn Huygensstraat', wide = storeys([4.25], [6.25]);
  cornerBody(b, [[-29.2, -1.64], [-34.12, 0.38], [-34.5, 1.95], [-29.6, 14.8]], 7, slope, DARK);
  loose(b, STREET, [[[-2.50, -12.48], [-8.61, -9.98]], [[-8.66, -10.06], [-12.90, -8.32]], [[-12.90, -8.32], [-17.02, -6.62]], [[-17.02, -6.62], [-25.14, -3.29]], [[-25.14, -3.29], [-29.2, -1.64]], [[-29.2, -1.64], [-34.12, 0.38]], [[-34.12, 0.38], [-34.5, 1.95]], [[-34.5, 1.95], [-29.6, 14.8]]], [
    // no. 109: a white front under a deep cornice
    {k: WHITE, S: storeys([5.15, 8.7], [7.35, 10.65]), e: 12.4, slope: roof(12.4, 1.0, 1.4), foot: 4.8, heads: ARCH, bays: at([1.4, 3.25, 5.1], 1.1), more: all(cornice(12.4, 1.1, 1.3), roundHoist(3.25, 12.4, 1.7, 1.2), p => { for (const y of [7.35, 10.65]) for (const t of [1.4, 3.25, 5.1]) p.box(t - 0.09, t + 0.09, y + 0.1, y + 0.5, 0, 0.06, 'dark'); }), g: base(6.6, 'dark', {shops: [shop(0.5, 4.2, 'dark', 0.6, 3.6, 0.7)], doors: doors(4.9, 1, WOOD, 0.95)})},
    low(GREY, 4.57, [1.3, 3.5], wide, 7.75, 1.8, [1.3], base(4.57, TERRA, {shops: [shop(1.4, 4.35, TERRA, 0.4, 2.8, 0.3)], doors: doors(0.3, 1, TERRA, 0.9)})),
    {k: BROWN, S: storeys([4.25, 7.2], [6.25, 9.15]), e: 10.1, slope: roof(10.1, 0.35, 1.2), foot: 3.75, heads: FLAT, gutter: 'coping', bays: at([1.15, 3.35], 1.3), g: base(4.46, TRIM, {shops: [shop(0.25, 3.2, 'dark', 0.5, 3.0, 0.4)], doors: doors(3.45, 1, PAINT, 0.8)})},
    // nos. 115-117: two houses under one roof, a dormer at each end
    low(BROWN, 8.78, [1.1, 3.3, 5.5, 7.7], storeys([4.3], [6.3]), 7.8, 2.0, [1.05, 7.7], base(8.78, TRIM, {shops: [shop(1.2, 4.3, TRIM, 0.5, 2.9, 0.4), shop(4.5, 7.6, TRIM, 0.5, 2.9, 0.4)], doors: [...doors(0.2, 1, PAINT, 0.85), ...doors(7.75, 1, PAINT, 0.85)]}), [awnings([2.75, 6.05], 2.9, 3.45, 'blue', 0.5)]),
    {k: WHITE, S: storeys([4.6, 7.5], [6.45, 9.4]), e: 10.45, slope: roof(10.45, 0.3, 1.2), foot: 3.9, heads: FLAT, gutter: 'coping', bays: at([1.25, 3.15], 1.4), more: p => { for (const t of [1.25, 3.15]) for (const s of [{sill: 4.6, head: 6.45}, {sill: 7.5, head: 9.4}]) { for (const q of [-1, 1]) p.box(t + q * 0.76 - 0.05, t + q * 0.76 + 0.05, s.sill, s.head + 0.1, 0, 0.05, TERRA); p.box(t - 0.8, t + 0.8, s.head, s.head + 0.1, 0, 0.05, TERRA); } }, g: base(4.38, TRIM, {shops: [shop(1.4, 4.15, TERRA, 0.4, 3.0, 0.7)], doors: doors(0.3, 1, TERRA, 0.95)})},
    // no. 121 (1899): a dark corner house, its gable turned round the cut-off corner
    {k: DARK, S, e, slope, ends: [0, 0.6], bare: true, foot: 5.9, heads: ['arch', 'arch', 'round'], bays: [{t: 1.3, w: 1.2}, {t: 3.55, w: 1.3, floors: [0]}, {t: 3.55, w: 1.3, door: 1, wide: 2.0, floors: [1, 2]}], tops: [{m: 3.95, half: [], line: [[2.1, 17.6], [3.9, 20.9], [5.32, 20.9], [5.32, 17.6]], w: 1.05, at: 3.95, y: [17.9, 19.7], hoist: false, coping: TRIM}], more: all(cornice(e, 0.8, 0.5), stripes([1.3, 3.55], [7.5, 8.7, 11.0, 14.4, 15.6], 1.4), p => { for (const t of [2.65, 4.45]) p.box(t - 0.1, t + 0.1, 9.4, 13.0, 0, 0.3, TRIM); }), g: base(5.32, 'dark', {shops: [shop(1.5, 4.8, 'dark', 0.8, 3.9, 0.9)], doors: dk(0.35, 1, 0.9)}), doorTop: 3.4},
    {k: DARK, S, e, slope, ends: [0.6, 0.6], bare: true, foot: 5.9, heads: ARCH, bays: [{t: 0.8, w: 0.75}], tops: [{m: 0.8, half: [], line: [[0, 17.6], [0, 20.9], [1.61, 20.9], [1.61, 17.6]], n: 0, y: [18, 19], hoist: false, coping: TRIM}], g: base(1.61, 'dark', {})},
    {k: DARK, S, e, slope, ends: [0.6, 0], bare: true, foot: 5.9, heads: ARCH, bays: at([7.95, 9.65, 12.3], 1.25), tops: [{m: 2.4, half: [], line: [[0, 17.6], [0, 20.9], [1.5, 20.9], [5.0, 17.6]], n: 0, y: [18, 19], hoist: false, coping: TRIM}], more: all(cornice(e, 0.8, 0.5), roundHoist(9.7, e, 1.8, 1.1), stripes([7.95, 9.65, 12.3], [4.3, 5.9, 7.5, 8.9, 11.0, 12.1, 14.4], 1.4), p => { p.box(2.6, 3.5, 4.6, 19.6, 0, 0.35, 'sandstone'); for (const t of [1.4, 4.6]) for (const y of [8.9, 12.2]) archRing(p, {t, w: 1.2, sill: y - 2, spring: y, crown: y + 0.35}, 'greyBrick', {th: 0.2}); }), g: {street: SIDE, paint: [[0, 4.6]], col: 'dark', shops: [shop(0.7, 4.1, 'dark', 0.8, 3.9, 0.9)], windows: [win(7.95, 1.2, 3.2, 5.3), win(9.65, 1.2, 3.2, 5.3), win(12.4, 0.9, 3.4, 5.0)], doors: dk(11.6, 2, 0.95)}},
  ]);
}

export function buildOve123Row(_w: number, _d: number, b: BuildingTools) {
  const e = 13.65, S = storeys([6.95, 10.15], [9.05, 12.3]), slope = roof(e, 1.9, 1.0), SIDE = 'Tweede Constantijn Huygensstraat', rest: Partial<Line> = {k: RED, S, e, slope, foot: 6.3, heads: FLAT, bare: true};
  const crown = (m: number, r = 1.45): NonNullable<Line['tops']>[number] => ({m, half: [[r + 0.55, 13.75], [r + 0.5, 14.3], [r + 0.05, 14.8], [r, 15.6], [r, 16.3]], w: 0.9, at: m - 0.55, also: [[m + 0.55, 0.9]], round: true, y: [13.75, 15.6], hoist: false, coping: TRIM});
  cornerBody(b, [[3.8, 4.5], [0.73, -3.19], [-0.43, -3.83], [-7.25, -1.23]], 6, slope, RED);
  const tiled = {...BROWN, roof: TERRA}, s1 = storeys([4.2], [6.1]);
  loose(b, STREET, [[[3.8, 4.5], [0.73, -3.19]], [[0.73, -3.19], [-0.43, -3.83]], [[-0.43, -3.83], [-7.25, -1.23]], [[-7.25, -1.23], [-12.22, 0.82]], [[-12.22, 0.82], [-17.14, 2.88]], [[-17.14, 2.88], [-22.00, 4.90]], [[-22.00, 4.90], [-27.11, 7.03]], [[-27.07, 7.14], [-29.91, 8.35]], [[7.21, 12.63], [3.82, 4.47]]], [
    // no. 123 (1898), round the cut-off corner: white bands in red brick, scrolled gables
    {...rest, S, e, ends: [0, 0.6], bays: [{t: 0.95, w: 0.8}, {t: 2.75, w: 1.2}, {t: 4.45, w: 1.2}], tops: [crown(3.55)], more: all(cornice(e, 0.6, 0.5), stripes([0.95, 2.75, 4.45], [7.3, 8.6, 10.5, 11.9], 1.35), p => { p.slab([[6.9, 6.9], [7.25, 7.9], [7.2, 9.4], [7.5, 10.4], [7.2, 11.4], [6.9, 11.9], [6.6, 11.4], [6.3, 10.4], [6.6, 9.4], [6.55, 7.9]], 0, 0.1, TRIM); }, fan(6.8, 1.8, 3.3, 4.0, 5.1)), g: {street: SIDE, paint: [[5.4, 8.28]], col: TRIM, shops: [shop(5.8, 7.9, TRIM, 0.5, 3.2, 0.1)], windows: [win(2.75, 1.2, 3.4, 5.4), win(4.45, 1.2, 3.4, 5.4)], doors: dk(0.5, 1, 0.9)}} as Line,
    {...rest, k: WHITE, S, e, ends: [0.6, 0.6], bays: [{t: 0.66, w: 0.8}], more: cornice(e, 0.6, 0.5), g: base(1.32, TRIM, {})} as Line,
    {...rest, S, e, ends: [0.6, 0], bays: [{t: 1.35, w: 1.2}, {t: 3.3, w: 1.2, door: 0, wide: 2.0}, {t: 5.3, w: 1.2}], tops: [crown(3.3)], more: all(cornice(e, 0.6, 0.5), stripes([1.35, 3.3, 5.3], [7.3, 8.6, 10.5, 11.9], 1.35), fan(1.4, 1.9, 4.2, 4.4, 5.6), fan(5.4, 1.9, 4.2, 4.4, 5.6), p => p.box(0.1, 6.9, 3.6, 4.0, 0, 0.12, WOOD)), g: base(7.3, TRIM, {shops: [shop(0.5, 2.7, TRIM, 0.4, 3.3, 0.1), shop(4.1, 6.7, TRIM, 0.4, 3.3, 0.1)], doors: dk(2.95, 1, 0.9)})} as Line,
    low(BROWN, 5.38, [0.85, 2.6, 4.35], storeys([4.75], [6.75]), 8.1, 2.1, [2.6], base(5.38, 'green', {shops: [shop(1.0, 3.7, 'green', 0.5, 3.0, 0.4)], doors: [...dk(0.15, 1, 0.75), ...dk(4.3, 1, 0.8)]}), [p => { for (let t = 0.2; t < 5.3; t += 0.25) p.box(t - 0.05, t + 0.05, 7.35, 7.6, 0, 0.06, 'greyBrick'); }]),
    low({...BLACK, roof: TERRA}, 5.33, [0.95, 2.65, 4.4], s1, 7.5, 2.1, [2.65], base(5.33, STONE, {shops: [shop(0.7, 3.75, STONE, 0.5, 2.9, 0.6)], doors: dk(4.15, 1, 0.8)})),
    low(tiled, 5.26, [0.9, 2.65, 4.4], s1, 7.5, 2.1, [2.65], base(5.26, TRIM, {shops: [shop(1.3, 4.8, TRIM, 0.5, 2.9, 0.6)], doors: dk(0.25, 1, 0.85)})),
    low(tiled, 5.54, [1.1, 2.8, 4.55], s1, 7.5, 2.1, [2.8], base(5.54, TRIM, {shops: [shop(0.5, 4.1, TRIM, 0.5, 2.9, 0.6)], doors: dk(4.35, 1, 0.85)})),
    {k: tiled, S: storeys([5.2], [7.1]), e: 8.0, slope: roof(8, 2.0, 1.4), foot: 4.5, heads: FLAT, bays: at([0.9, 2.2], 0.95), more: all(cornice(8.0, 0.3, 0), roundHoist(1.55, 8.0, 1.3, 0.8)), g: base(3.08, 'dark', {shops: [shop(0.35, 2.7, 'dark', 0.5, 2.9, 0.9)]})},
    // the rest of the block on the side street: three arches over a restaurant, a white bay above them, the stair door at the right
    {k: RED, S, e, slope, foot: 3.2, heads: FLAT, bays: at([1.35, 5.5, 7.65], 1.25), more: all(cornice(e, 0.6, 0.5), stripes([1.35, 5.5, 7.65], [7.3, 8.6, 10.5, 11.9], 1.35), course([6.3], TRIM, 0.3, 0.2), bay(b, WHITE, [[2.25, 0], [2.7, 0.65], [4.2, 0.65], [4.65, 0]], S.map(q => [q.sill, q.head] as [number, number]), 6.5, 12.7, {lid: 0.2}), fan(1.35, 1.5, 3.6, 4.7, 5.6), fan(3.45, 1.5, 3.6, 4.7, 5.6), fan(5.5, 1.5, 3.6, 4.7, 5.6)), g: {street: SIDE, paint: [[0, 6.6]], col: TRIM, windows: [win(1.35, 1.3, 0.8, 2.6), win(3.45, 1.3, 0.8, 2.6), win(5.5, 1.3, 0.8, 2.6)], doors: dk(7.2, 1, 0.95)}} as Line,
  ]);
}

export function buildOve135Row(_w: number, _d: number, b: BuildingTools) {
  const T = [1.35, 3.2, 5.05, 7.5, 9.35, 11.2], T7 = [1.45, 3.75, 6.0];
  loose(b, STREET, [[[2.18, -11.93], [-9.46, -7.10]], [[-9.46, -7.10], [-13.90, -5.21]], [[-13.88, -5.16], [-24.94, -0.58]], [[-25.07, -0.80], [-32.09, 2.02]], [[-32.09, 2.02], [-35.73, 3.51]]], [
    // nos. 135-137 (1914): one front folded over its middle, two great arches for the shops
    {k: BROWN, S: storeys([7.15, 10.45], [9.15, 12.5]), e: 13.9, slope: roof(13.9, 1.7, 1.0), foot: 6.6, heads: FLAT, bays: [{t: T[0], w: 1.15}, ...at(T.slice(1, 5), 1.3), {t: T[5], w: 1.15}], tops: [{m: 6.3, half: [[2.1, 14.0], [2.1, 16.0], [1.2, 16.4]], w: 0.95, at: 5.2, also: [[7.4, 0.95]], y: [14.2, 15.3], hoist: false, coping: STONE}], lucarnes: [{t: 1.5, w: 1.6, flat: true, h: 1.1}, {t: 11.1, w: 1.6, flat: true, h: 1.1}],
      more: all(cornice(13.9, 0.45, 0.4), course([5.35, 6.3], STONE, 0.14, 0.05), fan(4.1, 2.9, 2.9, 3.1, 4.65), fan(8.5, 2.9, 2.9, 3.1, 4.65), p => { for (const t of [4.1, 8.5]) p.box(t - 1.5, t + 1.5, 5.6, 6.15, 0, 0.05, TRIM); for (const t of [1.35, 11.25]) p.face(rect(t - 0.5, t + 0.5, 4.3, 5.0), [], 0.03, 'green'); }), g: {shops: [shop(2.75, 5.45, 'dark', 0.4, 2.85, 0.1), shop(7.15, 9.85, 'dark', 0.4, 2.85, 0.1)], piers: true, doors: [...doors(0.9, 1, TERRA, 0.95), ...doors(10.75, 1, TERRA, 0.95)]}},
    // no. 139: black paint and white key stones over a wooden shop front
    {k: BLACK, S: storeys([5.05, 7.9], [7.25, 10.05]), e: 11.75, slope: roof(11.75, 1.1, 1.0), foot: 4.7, heads: ARCH, bays: at([1.4, 3.4], 1.35), more: all(cornice(11.75, 1.1, 1.2), keys([1.4, 3.4], [7.25, 10.05], 1.35), roundHoist(2.4, 11.75, 1.3, 1.05)), g: base(4.83, WOOD, {shops: [shop(1.5, 4.5, WOOD, 0.6, 3.0, 1.2)], doors: doors(0.35, 1, WOOD, 0.95)})},
    // no. 141: a flat front of concrete frames
    {k: BLACK, S: storeys([7.2], [9.05]), e: 9.7, slope: roof(9.7, 0.3, 1.2), foot: 5.5, heads: FLAT, gutter: 'coping', bays: at([2.0, 4.65, 7.3, 9.95], 2.35), more: p => { for (const y of [5.15, 6.45, 9.2]) p.box(0.5, 11.45, y, y + 0.3, 0, 0.16, TRIM); for (const t of [0.6, 3.32, 5.97, 8.62, 11.35]) p.box(t - 0.13, t + 0.13, 6.45, 9.4, 0, 0.14, TRIM); for (const t of [0.6, 11.35]) p.box(t - 0.13, t + 0.13, 0.3, 5.3, 0, 0.14, TRIM); }, g: base(11.97, 'dark', {shops: [shop(0.9, 7.9, 'dark', 0.4, 4.0, 0.8)], doors: dk(9.0, 2, 1.0)})},
    // nos. 147 and 149 (1882), one grey shop front under both
    {k: BROWN, S: storeys([5.45, 8.85], [7.75, 10.9]), e: 12.4, slope: roof(12.4, 1.3, 1.9), foot: 5.2, heads: ARCH, bays: at(T7, 1.3), more: all(cornice(12.4, 0.6, 0), hoist(3.75, 12.4, 1.7, 1.3)), g: base(7.57, STONE, {shops: [shop(1.35, 7.2, STONE, 0.4, 3.6, 1.3)], doors: doors(0.25, 1, 'blue', 0.95)})},
    {k: RED, S: storeys([5.55, 8.25], [7.25, 10.2]), e: 11.85, slope: roof(11.85, 1.0, 0.7), foot: 5.2, heads: ARCH, bays: at([1.2, 2.75], 1.15), more: all(cornice(11.85, 0.35, 0), keys([1.2, 2.75], [7.25, 10.2], 1.15), quoins([0.2, 3.73], 5.4, 11.3), course([7.85], TRIM, 0.15, 0.06), roundHoist(1.97, 11.85, 1.6, 0.95)), g: base(3.93, STONE, {shops: [shop(0.3, 2.6, STONE, 0.4, 3.6, 1.3)], doors: doors(2.85, 1, 'blue', 0.85)})},
  ]);
}

export function buildOve207Row(_w: number, _d: number, b: BuildingTools) {
  const G = [2.45, 10.05], T1 = [0.75, 2.45, 4.25, 8.2, 10.05, 11.85], S1 = storeys([4.0, 7.6, 11.0], [6.0, 9.9, 13.1]), O = [4.35, 9.2];
  const e = 13.1, slope = roof(e, 1.5, 1.4), S = storeys([5.75, 9.0], [7.9, 11.15]), SIDE = 'Anna van den Vondelstraat';
  cornerBody(b, [[-25.95, 2.82], [-31.76, 5.28], [-32.5, 7.0], [-27.4, 20.7]], 7, slope, BROWN);
  const blind = (t0: number, t1: number): Piece => p => { p.slab(rect(t0, t1, 5.1, 11.8), 0, 0.09, TRIM); for (const t of [t0, t1]) for (let y = 5.2; y < 11.5; y += 0.42) p.box(Math.max(0.02, t - 0.25), t + 0.25, y, y + 0.36, 0, 0.13, TRIM); };
  loose(b, STREET, [[[2.84, -9.36], [-8.90, -4.34]], [[-8.90, -4.34], [-21.42, 0.92]], [[-21.42, 0.92], [-25.95, 2.82]], [[-25.95, 2.82], [-31.76, 5.28]], [[-31.76, 5.28], [-32.5, 7.0]], [[-32.5, 7.0], [-27.4, 20.7]]], [
    // nos. 207-211 (1886): two pointed gables with white boards, a white bay and the gate between them
    {k: RED, S: S1, e: 14.2, slope: roof(14.2, 0.5, 2.2), foot: 3.6, heads: ARCH, bays: [...at([0.75, 4.25, 8.2, 11.85], 1.05), ...G.map((t): Bay => ({t, w: 1.7, door: 0, wide: 1.9}))], tops: G.map(m => ({m, half: [[2.4, 14.3], [2.4, 14.5], [0.12, 18.1]] as Pt[], w: 1.05, y: [14.3, 15.8] as Pt, hoist: false, coping: TRIM})),
      more: all(bay(b, WHITE, [[5.15, 0], [5.15, 0.6], [7.35, 0.6], [7.35, 0]], [[7.7, 9.8], [11.1, 13.2]], 6.9, 14.0, {lid: 0.35}), stripes(T1, [4.9, 6.2, 8.5, 10.0, 11.9, 13.2], 1.25), keys([0.75, 4.25, 8.2, 11.85], [9.9, 13.1], 1.05), p => { for (const m of G) for (const s of [-1, 1]) p.slab([[m + s * 2.65, 14.1], [m + s * 2.65, 14.55], [m, 18.75], [m, 18.2]], 0, 0.35, TRIM); p.face(rect(5.3, 7.2, 0.3, 5.8), [], 0.02, 'dark'); archRing(p, {t: 6.25, w: 1.9, sill: 3, spring: 5.4, crown: 6.0}, TRIM, {th: 0.2}); }), g: {windows: [win(1.95, 1.3, 1.2, 2.8), win(4.25, 0.9, 1.6, 2.8), win(8.2, 0.9, 1.6, 2.8), win(10.0, 1.2, 1.2, 2.8)], doors: [...dk(0.25, 1, 0.85), ...dk(11.55, 1, 0.85)]}, doorTop: 2.9},
    // no. 213 (1885, front of about 1915): dark brown brick, two canted bays under balconies, two tall round-shouldered gables
    {k: DARK, S: storeys([6.15, 9.55, 13.0], [8.5, 12.0, 15.5]), e: 16.6, slope: roof(16.6, 1.5, 1.0), foot: 5.2, heads: FLAT, gutter: 'blocks', oriels: O.map(t => ({t, w: 3.1, on: [0, 1], depth: 0.8})), bays: [...at([1.35, 12.2], 1.25), ...O.map((t): Bay => ({t, w: 1.3, side: 1.15, floors: [2]}))], tops: O.map(m => ({m, half: [[1.5, 16.7], [1.45, 18.2], [0.95, 19.1], [0.15, 19.5]] as Pt[], w: 1.05, round: true, y: [16.9, 18.4] as Pt, hoist: false, coping: STONE})), lucarnes: [{t: 1.4, w: 0.95, flat: true, h: 0.9}, {t: 12.15, w: 0.95, flat: true, h: 0.9}],
      more: all(...O.map(t => balustrade(t - 1.5, t + 1.5, 12.7, 0.75, STONE, 0.75)), course([5.0], STONE, 0.15, 0.1), p => { for (const y of [8.5, 12.0, 15.5]) for (const t of [1.35, 12.2]) for (const s of [-1, 1]) p.box(t + s * 0.8 - 0.12, t + s * 0.8 + 0.12, y - 0.2, y + 0.15, 0, 0.05, STONE); }), g: {windows: [...[1.25, 12.1].flatMap(t => [-0.69, -0.23, 0.23, 0.69].map(d => win(t + d, 0.32, 3.42, 4.42))), ...O.flatMap(t => [win(t - 1.15, 0.65, 1.7, 4.4), win(t, 1.35, 1.7, 4.4), win(t + 1.15, 0.65, 1.7, 4.4)])], doors: [...doors(0.35, 2, WOOD, 0.95), ...doors(11.2, 2, WOOD, 0.95)]}, doorTop: 3.0},
    // no. 215 (1913): yellow brick, a canted bay under the balcony, a tall pointed gable
    {k: YELLOW, S: storeys([5.4, 8.6, 11.8], [7.2, 10.6, 13.5]), e: 14.2, slope: roof(14.2, 1.6, 1.1), foot: 4.8, heads: FLAT, gutter: 'coping', oriels: [{t: 2.45, w: 3.2, on: [0, 1], depth: 0.75}], bays: [{t: 2.45, w: 1.1, door: 2, side: 1.15, floors: [2]}], tops: [{m: 2.45, half: [[2.0, 14.3], [0.4, 17.4], [0.35, 18.0]], w: 1.0, y: [14.6, 16.1], hoist: false, coping: STONE}], more: all(course([5.0, 8.0, 11.2], 'green', 0.07, 0.02), course([7.6], 'green', 0.07, 0.02)), g: base(4.91, 'dark', {shops: [shop(1.0, 3.6, 'dark', 0.6, 3.0, 1.1)], doors: [...dk(0.1, 1, 0.8), ...dk(3.85, 1, 0.85)]})},
    // no. 217 (1882), round the cut-off corner of the Anna van den Vondelstraat
    {k: BROWN, S, e, slope, ends: [0, 0.6], bare: true, foot: 5.1, heads: ARCH, bays: at([1.5, 3.35, 5.1], 1.2), more: all(cornice(e, 1.3, 1.2), hoist(3.35, e, 1.8, 1.2), quoins([0.3, 6.05], 5.2, 11.6)), g: base(6.31, TRIM, {windows: [win(4.9, 1.7, 1.0, 3.7)], doors: dk(1.0, 2, 0.9)}), doorTop: 3.4},
    {k: WHITE, S, e, slope, ends: [0.6, 0.6], bare: true, foot: 5.1, heads: FLAT, bays: [{t: 0.94, w: 0.95}], more: all(cornice(e, 1.3, 0), p => { for (const y of [5.15, 8.6]) balcony(p, BRICK, {t: 0.94, w: 1.5, top: y, corbel: 'bracket', gap: 0.2}); }), g: base(1.87, TRIM, {windows: [win(0.94, 1.1, 1.0, 3.7)]})},
    {k: BROWN, S, e, slope, ends: [0.6, 0], bare: true, foot: 5.1, heads: ARCH, bays: at([6.5, 8.6, 10.7, 12.5], 1.2), more: all(cornice(e, 1.3, 1.6), blind(0.35, 3.7), hoist(8.7, e, 1.7, 1.15), course([4.95], TRIM, 0.18, 0.1), p => { for (const t of [5.05]) for (const s of S) p.face(rect(t - 0.6, t + 0.6, s.sill, s.head), [], 0.02, 'brick'); }, basement([6.5, 8.6, 10.7, 12.5], 1.1, 0.5, 1.4)), g: {street: SIDE, paint: [[0, 3.9]], col: TRIM, windows: [win(2.0, 2.2, 1.0, 3.7), ...[6.5, 8.6, 10.7, 12.5].map(t => win(t, 1.2, 2.4, 4.4))]}},
  ]);
}

export const OVERTOOM_109: Record<string, (w: number, d: number, b: BuildingTools) => void> = {'ove-109-121': buildOve109Row, 'ove-123-133': buildOve123Row, 'ove-135-149': buildOve135Row, 'ove-207-217': buildOve207Row};
