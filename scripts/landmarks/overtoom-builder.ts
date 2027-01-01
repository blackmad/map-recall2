/**
 * Overtoom 390 to 576, the even side beyond the Jan Pieter Heijestraat (1903 to 1914): one line per house in the words of amsterdam-1910-row.ts.
 * Long runs repeat one front and its mirror image with the hoist gable over another bay: nos. 464-474, 502-538, 540-554 and 558-576.
 *
 * Sizes were read off rectified panoramas of 2019-01 to 2023-01 (Gemeente Amsterdam, CC BY 4.0); street corners off those of 2025. A tram hides
 * the lower floors of nos. 484 and 500, which follow the rest of their fronts. The far end of no. 428 on the Staringstraat was read off an older
 * picture, because it stood in scaffolding in 2025.
 */
import type {BuildingTools} from './cultural-builders';
import {archRing, rect, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {BAND, BRICK, doors, GREY, PAINT, shop, STONE, TERRA, TILE, TRIM, win, WOOD, type Bay, type Head, type Top} from './amsterdam-1910-row';
import {all, at, cornice, course, juliet, loose, piers, storeys, stripes, type Line, type Piece} from './amsterdam-1870-row';
import {awnings, bay, cornerBody, pointed} from './amsterdam-1930-row';
import type {Floor} from './clercq-84-builder';

const STREET = 'Overtoom', BROWN: Look = {...BRICK, arch: 'brick'}, RED: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, THIRD: Look = {...BRICK, wall: 'sandstone', arch: 'sandstone'}, BLACK: Look = {...BRICK, wall: BAND, arch: BAND};
const FLAT: Head[] = ['flat', 'flat', 'flat'], ARCH: Head[] = ['arch', 'arch', 'arch'];
const roof = (e: number, up = 1.6, lean = 1.2): Slope => ({eaves: e, roof: e + up, lean});
const up = (S: Floor[], d: number): Floor[] => S.map(f => ({sill: f.sill + d, head: f.head + d, floor: f.floor + d}));
const on = (i: number[], bays: Bay[]): Bay[] => bays.map(c => ({...c, floors: i}));
const dk = (t0: number, n = 1, w = 0.9) => doors(t0, n, 'dark', w);
/** Slats before an open stair, one storey high. */
export const slats = (t: number, w: number, y0: number, y1: number): Piece => p => { p.face(rect(t - w / 2, t + w / 2, y0, y1), [], 0.012, 'green'); for (let y = y0 + 0.2; y < y1 - 0.1; y += 0.34) p.box(t - w / 2 - 0.05, t + w / 2 + 0.05, y, y + 0.13, 0, 0.09, 'greyBrick'); };
/** Two tall slits over a stair porch. */
const slits = (t: number, y0: number, y1: number, w = 0.46): Piece => p => { for (const s of [-1, 1]) { const m = t + s * (w / 2 + 0.17); p.face([[m - w / 2, y0], [m + w / 2, y0], [m + w / 2, y1 - 0.15], [m, y1], [m - w / 2, y1 - 0.15]], [], 0.014, 'green'); p.box(m - w / 2 - 0.05, m + w / 2 + 0.05, y0 - 0.12, y0, 0, 0.1, STONE); } };
/** A small window filled with a white lattice. */
const lattice = (t: number, y0: number, y1: number, w = 0.62): Piece => p => { p.slab(rect(t - w / 2, t + w / 2, y0, y1), 0, 0.05, TRIM, [rect(t - w / 2 + 0.07, t + w / 2 - 0.07, y0 + 0.07, y1 - 0.07)]); p.face(rect(t - w / 2 + 0.05, t + w / 2 - 0.05, y0 + 0.05, y1 - 0.05), [], 0.015, 'green'); for (let y = y0 + 0.3; y < y1 - 0.15; y += 0.3) p.box(t - w / 2, t + w / 2, y - 0.025, y + 0.025, 0.015, 0.045, TRIM); p.box(t - 0.025, t + 0.025, y0, y1, 0.015, 0.045, TRIM); };

/* Nos. 390-398: brown brick, white gutters on blocks, two gables each shared by two houses, balconies in one bay. */
export function buildOve390Row(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([4.6, 7.8, 11.2], [6.95, 10.2, 13.5]), e = 14.4, slope = roof(e, 1.9, 1.3), base: Partial<Line> = {k: BROWN, slope, foot: 4.2, heads: FLAT, gutter: 'blocks'};
  const half = (m: number, W: number, s: 1 | -1, w: number): Top => ({m, half: [], line: s > 0 ? [[0, 17.5], [2.1, 16.6], [2.1, 16.1]] : [[W - 2.1, 16.1], [W - 2.1, 16.6], [W, 17.5]], w, at: m, y: [14.6, 16.2], coping: STONE, hoist: false}), cap = (m: number, half: number): Top => ({m, half: [[half, 14.7], [half - 0.3, 15.5], [half - 0.3, 16.9], [half - 0.05, 17.1], [half - 0.05, 17.4]], w: 0.95, at: m - 0.72, also: [[m + 0.72, 0.95]], y: [14.9, 16.5], coping: STONE});
  const belt = course([4.25], TRIM, 0.35, 0.14);
  cornerBody(b, [[-3.08, 6.74], [4.10, 4.20], [5.07, 1.94], [1.22, -8.00]], 7, slope, BROWN);
  loose(b, STREET, [[[-28.60, 15.88], [-23.00, 13.88]], [[-23.00, 13.88], [-16.60, 11.59]], [[-16.60, 11.59], [-9.86, 9.17]], [[-9.86, 9.17], [-3.08, 6.74]], [[-3.08, 6.74], [4.10, 4.20]], [[4.10, 4.20], [5.07, 1.94]], [[5.07, 1.94], [1.22, -8.00]]], [
    {...base, S, e, bays: [{t: 0.35, w: 0.4, floors: [0]}, {t: 1.7}, {t: 3.45, door: 2, wide: 1.9}, {t: 5.2}], tops: [half(5.2, 5.95, -1, 0.95)], g: {piers: true, shops: [shop(1.85, 5.85, 'dark', 0.8, 3.2, 0.4)], doors: dk(0.9)}},
    {...base, S, e, bays: [{t: 1.35}, {t: 2.95, door: 0, wide: 2.0}, {t: 4.75}, {t: 6.1, w: 1.05}], tops: [half(1.15, 6.8, 1, 1.0)], lucarnes: [{t: 5.3, w: 1.4, flat: true}], more: awnings([3.95], 3.6, 3.15, TERRA, 0.35, 0.5), g: {piers: true, shops: [shop(0.8, 6.02, 'dark', 0.8, 3.1, 0.3)], doors: dk(6.12, 1, 0.62)}},
    {...base, S, e, bays: [{t: 1.4}, {t: 2.85}, {t: 4.7, door: 0, wide: 2.0}, {t: 6.35}], tops: [half(6.35, 7.16, -1, 1.0)], lucarnes: [{t: 2.15, w: 1.5, flat: true}], more: belt, g: {paint: [[0, 7.16]], col: PAINT, shops: [shop(1.9, 5.6, PAINT, 0.8, 3.1, 0.5)], doors: [...doors(0.5, 1, TERRA, 0.95), ...dk(6.1, 1, 0.75)]}},
    {...base, S, e, bays: [{t: 1.0}, {t: 2.75, door: 0, wide: 2.0}, {t: 4.55}, {t: 6.15}], tops: [half(1.0, 7.2, 1, 1.0)], lucarnes: [{t: 5.5, w: 1.5, flat: true}], more: belt, g: {paint: [[0, 7.2]], col: PAINT, shops: [shop(0.4, 1.6, PAINT, 0.8, 3.1, 0.5), shop(2.1, 5.5, PAINT, 0.8, 3.1, 0.5)], doors: doors(6.0, 1, TERRA, 0.9)}},
    {...base, S, e, bare: true, ends: [0, 0.6], bays: at([1.5, 3.65, 5.05]), tops: [cap(4.35, 1.75)], more: belt, g: {paint: [[0, 7.62]], col: STONE, shops: [shop(2.0, 6.6, 'dark', 0.7, 3.4, 0.2)], doors: dk(0.6, 1, 1.0)}},
    {...base, S, e, bare: true, ends: [0.6, 0.6], bays: on([1, 2], at([1.23], 1.2)), tops: [{m: 1.23, half: [[1.23, 16.0], [1.23, 16.25], [0, 17.0]], y: [15, 16], n: 0, coping: STONE, hoist: false}], more: all(belt, bay(b, BROWN, pointed(1.23, 1.6, 0.8), [[4.9, 6.7]], 4.6, 7.4, {lid: 0.2})), g: {paint: [[0, 2.46]], col: STONE, doors: dk(0.7, 1, 1.05)}},
    {...base, S, e, bare: true, ends: [0.6, 0], bays: at([2.5, 3.95, 5.8, 7.0, 9.4], 1.1), tops: [cap(3.22, 1.95)], chimneys: [[8.15, 17.4]], more: belt, g: {street: 'Jan Pieter Heijestraat', paint: [[0, 10.66]], col: STONE, shops: [shop(0.8, 4.1, 'dark', 0.8, 3.4, 0.2), shop(5.8, 9.4, 'dark', 0.8, 3.4, 0.2)], doors: dk(4.4, 1, 0.95)}},
  ]);
}

/* Nos. 400-412: red brick with a square hoist gable over the middle bay, then brown fronts with balconies under wide arches. */
export function buildOve400Row(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([4.6, 7.7, 11.0], [6.75, 10.05, 13.25]), e = 14.2, sq = (m: number): Top => ({m, half: [[1.3, 15.0], [1.2, 15.1], [1.2, 17.4]], w: 1.05, y: [14.7, 16.4], round: true});
  const red = (ts: number[], more: Piece | undefined, g: Line['g'], bays?: Bay[]): Line => ({k: RED, S, e, slope: roof(e, 2.1, 1.2), foot: 4.0, heads: ARCH, gutter: 'blocks', bays: bays ?? [{t: ts[0]}, {t: ts[1], door: 0, wide: 2.1}, {t: ts[2]}], tops: [sq(ts[1])], more, g});
  const N = storeys([4.5, 7.7, 11.0], [6.8, 10.05, 13.35]), f = 14.5, W3 = {w: 1.95, door: 0, wide: 2.55} as const, brown = (o: Partial<Line>, g: Line['g']): Line => ({k: BROWN, S: N, e: f, slope: roof(f, 2.1, 1.2), foot: 4.0, heads: ARCH, bays: [], ...o, g: {paint: [[0, 7.02]], col: GREY, ...g}});
  const T = [1.15, 3.12, 5.1];
  loose(b, STREET, [[[-35.30, 25.16], [-28.70, 22.79]], [[-28.70, 22.79], [-22.10, 20.42]], [[-22.10, 20.42], [-15.51, 18.05]], [[-15.51, 18.05], [-9.83, 16.01]], [[-9.83, 16.01], [-4.15, 13.98]], [[-4.15, 13.98], [1.52, 11.95]], [[1.52, 11.95], [6.91, 10.02]]], [
    brown({bays: [{t: 1.4}, {t: 3.6}, {t: 5.75, ...W3}], tops: [{m: 1.35, half: [[1.35, 15.4], [0.25, 18.0], [0.25, 18.2]], w: 1.1, y: [14.7, 16.4]}], gutter: 'arcade', lucarnes: [{t: 5.1, w: 1.3, flat: true, h: 1.6}]}, {shops: [shop(2.6, 6.8, 'dark', 0.6, 3.0, 0.7)], doors: dk(0.6, 2, 0.8)}),
    brown({bays: [{t: 1.3, ...W3}, {t: 3.6}, {t: 5.6}], tops: [{m: 3.1, half: [[2.45, 14.9], [0.45, 18.2], [0.45, 18.4]], w: 1.1, also: [[2.15, 0.6], [4.05, 0.6]], at: 3.1, y: [14.9, 16.5]}]}, {shops: [shop(0.5, 3.4, 'dark', 0.6, 3.0, 0.7), shop(3.9, 6.4, 'dark', 0.6, 3.0, 0.7)]}),
    brown({bays: [{t: 1.9}, {t: 3.95, w: 1.05}, {t: 5.75, ...W3}], tops: [{m: 5.75, half: [[1.23, 15.3], [0.2, 17.9], [0.2, 18.1]], w: 1.15, n: 2, y: [14.7, 15.9]}], gutter: 'blocks', lucarnes: [{t: 2.7, w: 1.3, flat: true, h: 1.7}]}, {piers: true, shops: [shop(1.52, 6.6, 'dark', 0.8, 3.0, 0.6)], doors: dk(0.55, 1, 0.85)}),
    red(T, awnings([3.0], 5.0, 2.8, STONE, 0.8, 0.9), {shops: [shop(0.5, 5.5, 'dark', 0.8, 3.1, 0.6)]}),
    red(T, stripes(T, [5.0, 6.3, 8.1, 9.6, 11.4, 12.8], 1.5, STONE), {paint: [[0, 6.03]], col: PAINT, shops: [shop(1.6, 4.6, PAINT, 0.7, 3.2, 0.3)], doors: [...doors(0.4, 1, PAINT, 0.85), ...doors(4.9, 1, PAINT, 0.85)]}),
    red(T, undefined, {shops: [shop(0.4, 5.6, 'dark', 0.7, 3.0, 0.9)]}),
    red([1.0, 2.5, 4.1], undefined, {shops: [shop(0.4, 4.4, 'dark', 0.7, 3.1, 0.7)], doors: dk(4.7, 1, 0.75)}, [{t: 1.0}, {t: 2.5, w: 1.05, door: 0, wide: 1.8}, {t: 4.1}, {t: 5.3, w: 0.4, floors: [0]}]),
  ]);
}

/* Nos. 414-426 (1910-1912): long balconies on iron brackets under pointed gables, red tiles, the painted RVS advertisement at the corner. */
const poster = (a: number, z: number, y0: number, y1: number): Piece => p => {
  p.box(a - 0.15, z + 0.15, y0 - 0.15, y1 + 0.15, 0, 0.03, TILE); p.face(rect(a, z, y0, y1), [], 0.04, PAINT); p.face(rect(a + 0.1, z - 0.1, y1 - 1.7, y1 - 0.15), [], 0.045, 'green');
  for (const y of [y1 - 0.55, y1 - 1.2]) p.face(rect(a + 0.4, z - 0.4, y - 0.18, y + 0.18), [], 0.05, PAINT);
  const m = (a + z) / 2, y = y0 + 1.7; for (const s of [-1, 1]) { const t = m + s * 0.62, w = s < 0 ? 0.6 : 0.42; p.face([[t - w, y], [t + w, y], [t + 0.24, y + 1.5], [t + 0.34, y + 2.1], [t - 0.34, y + 2.1], [t - 0.24, y + 1.5]], [], 0.045, 'green'); p.face(rect(t - 0.17, t + 0.17, y + 2.15, y + 2.5), [], 0.045, 'green'); }
  p.face([[m - 1.35, y + 2.75], [m + 0.05, y + 2.75], [m - 0.25, y + 3.2], [m - 1.05, y + 3.2]], [], 0.045, 'green');
  for (const h of [0.35, 0.75, 1.15]) p.face(rect(a + 0.25, z - 0.25, y0 + h, y0 + h + 0.2), [], 0.045, 'green');
};
export function buildOve414Row(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([4.4, 7.5, 10.6], [6.7, 9.75, 12.85]), e = 14.1, k: Look = {...BROWN, roof: TERRA}, trio = (t: number, wide = 3.8): Bay => ({t, w: 1.3, door: 0, side: 1.4, wide}), point = (m: number, half: number, y: number, top: number): Top => ({m, half: [[half, y], [0.28, top], [0.28, top + 0.1]], w: 0.95, also: [[m - 0.85, 0.42], [m + 0.85, 0.42]], at: m, y: [14.2, 15.25]});
  const base: Partial<Line> = {k, foot: 3.9, heads: ARCH, gutter: 'blocks', band: TILE, bandYs: [5.9, 9.0, 12.1]}, SE = up(S, 0.3), E = e + 0.35, slope = roof(E, 1.5, 1.2);
  cornerBody(b, [[-34.90, 12.00], [-30.24, 24.40], [-21.80, 21.20]], 8, slope, k);
  loose(b, STREET, [[[-34.90, 12.00], [-30.24, 24.40]], [[-30.24, 24.40], [-21.80, 21.20]], [[-21.86, 21.01], [-13.54, 17.89]], [[-13.54, 17.89], [-5.00, 14.95]], [[-5.00, 14.95], [0.94, 12.78]], [[0.94, 12.78], [6.84, 10.63]]], [
    {...base, S: SE, e: E, slope, bare: true, ends: [0, 1.2], bays: [{t: 0.95}, trio(5.1, 4.1)], lucarnes: [{t: 1.2, w: 1.4, flat: true, h: 1.4}, {t: 5.1, w: 1.5, flat: true, h: 1.9}], tops: [{m: 12.2, half: [], line: [[11.0, 15.5], [13.26, 17.95]], w: 0.8, at: 12.55, y: [14.8, 16.4], hoist: false}], more: all(poster(7.9, 11.1, 4.6, 12.3), course([12.7], TILE, 0.6, 0.05, [8.9, 10.2])), g: {street: 'Staringstraat', paint: [[2.1, 13.25]], col: 'green', shops: [shop(2.5, 6.3, 'green', 0.7, 3.2, 0.3), shop(6.9, 9.6, 'green', 0.7, 3.2, 0.3), shop(10.0, 12.6, 'green', 0.7, 3.2, 0.3)], doors: doors(0.3, 2, WOOD, 0.8)}},
    {...base, S: SE, e: E, slope, bare: true, ends: [1.2, 0], bays: [trio(1.95, 3.85), {t: 5.45, w: 1.2}, {t: 7.3, w: 1.2}], tops: [{m: 0.9, half: [], line: [[0, 17.95], [3.0, 15.5]], w: 0.75, at: 0.65, y: [14.8, 16.4], hoist: false}], lucarnes: [{t: 6.2, w: 1.3, flat: true, h: 1.4}], g: {paint: [[0, 9.03]], col: 'green', shops: [shop(0.5, 4.1, 'green', 0.6, 3.2, 0.3), shop(4.7, 8.4, 'green', 0.6, 3.2, 0.3)]}},
    {...base, S, e, slope: roof(e), bays: [trio(1.9), {t: 4.75, w: 1.2}, {t: 7.05, w: 1.2}], tops: [point(1.9, 1.85, 14.7, 16.4)], lucarnes: [{t: 5.6, w: 1.3, flat: true, h: 1.3}], g: {piers: true, shops: [shop(0.5, 4.05, TERRA, 0.7, 3.0, 0.3), shop(4.8, 6.15, TERRA, 0.7, 3.0, 0.3)], doors: doors(6.95, 2, WOOD, 0.85)}},
    {...base, S, e, slope: roof(e), bays: [{t: 1.3, w: 1.2}, {t: 3.7, w: 1.2}, trio(6.95)], tops: [point(6.95, 2.0, 14.7, 16.9)], lucarnes: [{t: 3.3, w: 1.3, flat: true, h: 1.3}], g: {piers: true, shops: [shop(2.99, 4.35, 'dark', 0.5, 3.1, 0.4), shop(5.0, 8.85, 'dark', 0.5, 3.1, 0.4)], doors: doors(0.45, 2, WOOD, 0.85)}},
    {k: BROWN, S: storeys([4.8, 8.0, 11.2], [7.1, 10.1, 13.3]), e: 15.0, slope: roof(15, 0.15, 0.5), foot: 3.9, heads: FLAT, bays: [{t: 1.55, w: 1.5, side: 1.3, floors: [0, 2]}, {t: 1.55, w: 1.5, side: 1.3, door: 1, wide: 2.3, floors: [1]}, {t: 4.6}], more: p => { p.box(0.55, 2.75, 4.15, 4.35, 0, 0.3, TRIM); p.box(0, 6.3, 14.75, 15.02, -0.2, 0.12, 'green'); }, g: {windows: [win(0.45, 0.6, 1.0, 3.3), win(1.65, 1.4, 1.0, 3.3), win(2.9, 0.6, 1.0, 3.3)], doors: dk(3.95, 2, 0.75)}},
    {k: {...RED, iron: TRIM, sill: TRIM}, S: [{sill: 5.5, head: 7.05, floor: 4.7}, {sill: 8.45, head: 10.0, floor: 7.8}, {sill: 11.6, head: 13.2, floor: 10.8}], e: 14.6, slope: roof(14.6, 1.7, 1.0), foot: 4.2, heads: ['white', 'white', 'white'], gutter: 'blocks', bays: [{t: 1.65, w: 1.05, grid: true}, {t: 4.65, w: 1.1, door: 0, side: 1.15, wide: 1.9}],
      tops: [{m: 4.65, half: [[1.1, 16.4], [1.0, 16.5], [0.6, 16.8]], w: 0.95, y: [14.9, 15.9], coping: TRIM}], lucarnes: [{t: 1.6, w: 1.2, flat: true, h: 1.2}], more: all(course([14.1], TRIM, 0.16, 0.1), p => { archRing(p, {t: 4.4, w: 2.9, sill: 1, spring: 2.5, crown: 3.9}, STONE, {th: 0.24}); for (const s of [-1, 1]) p.box(4.4 + s * 1.65 - 0.22, 4.4 + s * 1.65 + 0.22, 2.2, 2.75, 0, 0.16, TRIM); p.box(1.0, 2.6, 3.15, 3.4, 0, 0.14, TRIM); }), g: {piers: true, shops: [shop(3.1, 5.7, PAINT, 0.7, 2.6, 0.1)], doors: dk(1.0, 2, 0.75)}},
  ]);
}

/* Nos. 428-442 and the Staringstraat side: brick arches under the gutter, a gable over the balcony bay, open stairs behind brick arches. */
export function buildOve428Row(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([4.2, 7.2, 10.3], [6.4, 9.5, 12.7]), e = 14.5, H = up(S, 0.25), h = 14.8, k: Look = {...BROWN, roof: TERRA}, slope = roof(h, 1.3, 1.3), K = BROWN;
  const gable = (m: number, half: number, top: number, w: number, o: Partial<Top> = {}): Top => ({m, half: [[half, 15.6], [0.2, top], [0.2, top + 0.1]], w, y: [14.4, 15.9], ...o}), step: Partial<Top> = {half: [[1.2, 16.6], [0.85, 16.6], [0.85, 17.4]]};
  const plain = (T: number[], porch: Pt | undefined, o: Partial<Line>, g: Line['g'], more?: Piece): Line => ({k: K, S, e, slope: roof(e), foot: 3.7, heads: ARCH, gutter: 'arcade', bays: [{t: T[0], floors: porch && porch[0] < 3 ? [1, 2] : undefined}, {t: T[1], w: 1.1, door: 1, wide: 2.0}, {t: T[2], floors: porch && porch[0] < 3 ? undefined : [1, 2]}], ...(porch ? {porch} : {}), more, g, ...o});
  cornerBody(b, [[3.26, 12.03], [8.20, 10.10], [8.50, 8.00], [-0.40, -15.70]], 7, slope, k);
  loose(b, STREET, [[[-44.23, 30.46], [-38.53, 28.25]], [[-38.53, 28.25], [-32.33, 25.84]], [[-32.33, 25.84], [-26.63, 23.62]], [[-26.63, 23.62], [-20.84, 21.37]], [[-20.84, 21.37], [-14.36, 18.85]], [[-14.36, 18.85], [-5.69, 15.49]], [[-5.69, 15.49], [3.26, 12.03]], [[3.26, 12.03], [8.20, 10.10]], [[8.20, 10.10], [8.50, 8.00]], [[8.50, 8.00], [4.30, -3.50]], [[4.30, -3.50], [-0.40, -15.70]]], [
    plain([1.55, 3.4, 5.25], [1.0, 1.5], {tops: [gable(2.6, 1.9, 16.8, 1.15, {coping: TRIM})], lucarnes: [{t: 5.3, w: 1.0, flat: true, h: 1.0}]}, {piers: true, shops: [shop(2.73, 6.0, 'green', 0.7, 3.0, 0.6)]}, slits(1.2, 4.3, 5.9)),
    plain([1.5, 3.4, 5.35], [5.95, 1.2], {tops: [{m: 3.4, half: [[1.0, 15.9], [1.2, 16.0], [0.12, 17.4]], w: 1.05, y: [14.3, 16.0], round: true, coping: TRIM}]}, {piers: true, shops: [shop(1.3, 5.26, 'green', 0.7, 3.0, 0.6)]}, all(slits(5.95, 4.3, 5.9), lattice(4.75, 4.3, 5.8))),
    plain([1.4, 3.4, 5.3], undefined, {bays: [{t: 1.4, floors: [1, 2]}, {t: 3.4, w: 1.1, door: 1, wide: 2.0}, {t: 5.3}], tops: [gable(3.4, 1.2, 17.0, 1.05, step)]}, {paint: [[1.0, 6.12]], col: GREY, piers: true, shops: [shop(1.72, 6.0, GREY, 0.8, 2.9, 0.4)], doors: dk(0.35, 1, 0.95)}, lattice(1.95, 4.3, 5.8)),
    plain([1.5, 3.35, 5.4], undefined, {bays: [{t: 1.5}, {t: 3.35, w: 1.1, door: 1, wide: 2.0}, {t: 5.4, floors: [1, 2]}], tops: [gable(3.35, 1.1, 17.0, 1.1, {half: [[1.0, 16.3], [1.25, 16.35], [1.25, 17.0], [0.75, 17.0], [0.75, 17.5]]})]}, {paint: [[0.5, 5.5]], col: GREY, piers: true, shops: [shop(1.16, 5.38, GREY, 0.8, 2.9, 0.4)], doors: doors(5.54, 1, WOOD, 0.6)}, lattice(4.75, 4.3, 5.9)),
    plain([2.05, 4.35, 5.95], [0.9, 1.4], {tops: [gable(4.6, 1.7, 16.6, 1.05)]}, {paint: [[2.0, 6.95]], col: PAINT, piers: true, shops: [shop(2.0, 6.4, PAINT, 0.7, 2.8, 0.6)]}, all(slits(0.8, 4.3, 5.9), lattice(2.6, 4.3, 5.8))),
    {k, S: H, e: h, slope, foot: 3.9, heads: ARCH, gutter: 'arcade', bays: [{t: 1.5, w: 1.1}, {t: 3.95, w: 2.35}, {t: 6.85, w: 1.05, door: 0, wide: 0.1}, {t: 8.35, w: 1.05, door: 0, wide: 0.1}], tops: [gable(7.6, 1.9, 17.3, 1.0)], lucarnes: [{t: 1.5, w: 1.2, flat: true, h: 1.3}], more: long(7.6, 3.4, H), g: {paint: [[0, 9.3]], col: 'green', shops: [shop(1.6, 4.3, 'green', 0.7, 3.0, 0.4), shop(5.8, 8.6, 'green', 0.7, 3.0, 0.4)], doors: [...dk(0.5), ...dk(4.6)]}},
    {k, S: H, e: h, slope, foot: 3.9, heads: ARCH, gutter: 'arcade', bays: [{t: 1.45, w: 1.05, door: 0, wide: 0.1}, {t: 2.95, w: 1.05, door: 0, wide: 0.1}, {t: 5.9, w: 2.35}, {t: 8.4, w: 1.1}], tops: [gable(2.2, 1.9, 17.3, 1.0)], lucarnes: [{t: 8.0, w: 1.2, flat: true, h: 1.3}], more: long(2.2, 3.4, H), g: {paint: [[0, 9.6]], col: 'green', shops: [shop(1.0, 3.8, 'green', 0.7, 3.0, 0.4), shop(5.2, 8.0, 'green', 0.7, 3.0, 0.4)], doors: [...dk(4.0), ...dk(8.3)]}},
    {k, S: H, e: h, slope, bare: true, ends: [0, 0.6], foot: 3.9, heads: ARCH, gutter: 'arcade', bays: [{t: 1.25, w: 1.1}, {t: 3.7, w: 2.3}], tops: [gable(3.7, 1.55, 17.3, 1.05)], g: {paint: [[0, 5.3]], col: 'dark', shops: [shop(1.4, 4.8, 'dark', 0.7, 2.7, 0.8)], doors: dk(0.4)}},
    {k, S: H, e: h, slope, bare: true, ends: [0.6, 0.6], foot: 3.9, heads: FLAT, gutter: 'arcade', bays: [{t: 1.06, w: 1.1, door: 0, wide: 1.8}], g: {paint: [[0, 2.12]], col: 'dark', doors: dk(0.55, 1, 1.0)}},
    {k, S: H, e: h, slope, bare: true, ends: [0.6, 0], foot: 3.9, heads: ARCH, gutter: 'arcade', bays: at([4.55, 5.5, 8.6, 10.45], 0.95), tops: [gable(9.5, 2.3, 17.2, 1.0, {also: [[8.45, 0.45], [10.55, 0.45]], at: 9.5})], pipe: 7.2, more: awnings([3.6, 9.6], 5.6, 2.5, 'green', 1.0, 1.1), g: {street: 'Staringstraat', paint: [[0, 12.24]], col: 'dark', shops: [shop(0.8, 6.4, 'dark', 0.6, 2.8, 0.2), shop(7.0, 11.6, 'dark', 0.6, 2.8, 0.2)]}},
    {k: K, S, e: h, slope, bare: true, foot: 3.7, heads: ARCH, gutter: 'arcade', bays: [{t: 0.75}, {t: 2.5, w: 1.1, door: 1, wide: 2.0}, {t: 4.4, floors: [1, 2]}, {t: 6.8, floors: [1, 2]}, {t: 8.7, w: 1.1, door: 1, wide: 2.0}, {t: 10.6}], tops: [2.6, 8.8].map(m => gable(m, 1.05, 16.9, 1.05, {half: [[0.95, 15.9], [0.3, 16.8], [0.3, 17.0]]})), porch: [5.6, 1.7],
      more: all(slits(5.6, 4.2, 5.8), lattice(4.0, 4.2, 5.7), lattice(7.3, 4.2, 5.7)), g: {street: 'Staringstraat', paint: [[0, 4.6]], col: 'dark', shops: [shop(0.5, 4.2, 'dark', 0.8, 2.9, 0.3), shop(8.2, 11.9, STONE, 0.8, 2.9, 0.3)], doors: dk(7.0)}},
  ]);
}
/** One iron balcony along two pairs of doors, on every floor. */
function long(t: number, w: number, S: Floor[]): Piece { return p => { for (const f of S) { const y = f.floor; p.box(t - w / 2, t + w / 2, y - 0.14, y, 0, 0.85, STONE); for (const s of [-1, 1]) p.box(t + s * (w / 2 - 0.25) - 0.08, t + s * (w / 2 - 0.25) + 0.08, y - 0.5, y - 0.14, 0, 0.5, STONE); p.box(t - w / 2, t + w / 2, y + 0.9, y + 0.95, 0.78, 0.83, 'green'); for (let i = 0; i <= 16; i++) { const x = t - w / 2 + 0.03 + (w - 0.06) * i / 16; p.box(x - 0.014, x + 0.014, y, y + 0.9, 0.79, 0.82, 'green'); } for (const s of [-1, 1]) p.box(t + s * w / 2 - 0.02, t + s * w / 2 + 0.02, y + 0.88, y + 0.95, 0, 0.82, 'green'); } }; }

/* Nos. 444-458: stairs behind keyhole arches, and the long block of 1909 at the corner of the Pieter Langendijkstraat. */
export function buildOve444Row(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([4.2, 7.3, 10.5], [6.45, 9.5, 12.8]), e = 14.2, slope = roof(e, 1.4, 1.3), H = up(S, 0.45), E = 14.7, hi = roof(E, 0.9, 1.3), k = BROWN, step = (m: number, d: number, top: number): Top => ({m, half: [[d, 16.5], [0.65, 16.5], [0.65, top]], w: 1.05, y: [14.3, 15.9], round: true}), keyhole = (t: number, y: number): Piece => p => archRing(p, {t, w: 1.7, sill: 1, spring: y - 0.75, crown: y}, STONE, {th: 0.26});
  const base: Partial<Line> = {k, foot: 3.6, heads: ['blocks', 'blocks', 'blocks'], gutter: 'arcade', slope}, broad = (m: number, d: number, top: number): Top => ({m, half: [[d, 15.3], [0.3, top], [0.3, top + 0.1]], w: 1.5, n: 3, y: [14.5, 15.8]}), W3 = {w: 1.95, door: 0, wide: 2.75, head: 'arch' as Head};
  cornerBody(b, [[-50.50, 17.30], [-45.90, 29.10], [-44.05, 29.94], [-39.26, 28.06]], 7, hi, k);
  loose(b, STREET, [[[-50.50, 17.30], [-45.90, 29.10]], [[-45.90, 29.10], [-44.05, 29.94]], [[-44.05, 29.94], [-39.26, 28.06]], [[-39.26, 28.06], [-15.53, 18.77]], [[-15.53, 18.77], [-9.85, 16.57]], [[-9.85, 16.57], [-4.16, 14.37]], [[-4.16, 14.37], [1.53, 12.17]], [[1.53, 12.17], [7.25, 9.96]]], [
    {...base, S: H, e: E, slope: hi, heads: ARCH, bare: true, ends: [0, 0.6], bays: [{t: 1.35, w: 1.2}, {t: 3.85, w: 1.2}, {t: 6.65, w: 1.0}, {t: 7.7, w: 1.0}], tops: [{m: 11.4, half: [], line: [[10.0, 16.4], [10.8, 17.6], [12.66, 17.7]], w: 0.8, at: 10.9, y: [14.9, 16.4], hoist: false}], g: {street: 'Pieter Langendijkstraat', paint: [[0, 12.66]], col: STONE, shops: [shop(5.3, 8.3, 'dark', 0.8, 2.7, 0.7), shop(9.0, 12.0, 'dark', 0.8, 2.7, 0.7)], doors: doors(0.5, 3, STONE, 0.95)}},
    {...base, S: H, e: E, slope: hi, heads: ARCH, bare: true, ends: [0.6, 0.6], bays: [{t: 1.02, w: 1.1, door: 0, wide: 1.8}], tops: [{m: 1.02, half: [[1.02, 17.6], [1.0, 17.75]], w: 0.8, y: [14.95, 16.6], hoist: false}], g: {paint: [[0, 2.03]], col: STONE, doors: dk(0.45, 1, 1.1)}},
    {...base, S: H, e: E, slope: hi, heads: ARCH, bare: true, ends: [0.6, 0], bays: [{t: 1.4, w: 0.95}, {t: 2.4, w: 0.95}, {t: 4.25, w: 1.15}], tops: [{m: 1.6, half: [], line: [[0, 17.7], [2.1, 17.6], [3.4, 15.4]], w: 0.75, at: 1.1, also: [[2.1, 0.75]], y: [14.8, 16.2], hoist: false}], g: {paint: [[0, 5.15]], col: STONE, shops: [shop(0.7, 4.4, 'dark', 0.7, 2.9, 0.6)]}},
    {...base, S, e, heads: ARCH, bays: [{t: 1.5}, {t: 3.45}, {t: 5.35}, {t: 7.85, ...W3}, {t: 11.2, ...W3}, {t: 13.65}, {t: 15.6}, {t: 17.5}, {t: 19.8}, {t: 21.85, w: 1.1, door: 0, wide: 2.0}, {t: 23.9, floors: [1, 2]}], porch: [23.95, 1.4], more: all(slits(23.95, 4.6, 6.3), keyhole(23.95, 3.6)),
      tops: [broad(7.85, 1.6, 16.5), broad(11.2, 1.6, 16.5), {m: 21.85, half: [[2.2, 14.8], [0.3, 16.5], [0.3, 16.6]], w: 1.35, n: 2, y: [13.9, 15.3]}], lucarnes: [{t: 3.45, w: 1.3}, {t: 15.6, w: 1.3}], g: {paint: [[0, 22.9]], col: GREY, shops: [shop(1.2, 3.8, STONE, 0.7, 2.6, 0.8), shop(4.3, 6.1, STONE, 0.7, 2.6, 0.8), shop(9.8, 12.2, 'dark', 0.7, 2.6, 0.8), shop(12.6, 14.2, 'dark', 0.7, 2.6, 0.8), shop(14.6, 17.0, 'dark', 0.7, 2.6, 0.8), shop(18.7, 22.3, 'dark', 0.7, 2.6, 0.8)], doors: [...doors(6.6, 2, GREY, 1.15), ...doors(17.5, 1, STONE, 0.8)]}},
    {...base, S, e, bays: [{t: 0.95, floors: [1, 2]}, {t: 3.0, w: 1.1, door: 0, wide: 2.0}, {t: 4.8}], porch: [0.95, 1.4], more: all(slits(0.95, 4.6, 6.4), keyhole(0.95, 3.6)), tops: [broad(3.0, 2.8, 17.0)], g: {paint: [[2.0, 6.09]], col: GREY, shops: [shop(2.2, 5.9, 'dark', 0.6, 2.7, 0.7)]}},
    {...base, S, e, bays: [{t: 0.85}, {t: 2.5, w: 1.1, door: 0, wide: 2.0}, {t: 4.45, floors: [1, 2]}, {t: 3.85, w: 0.4, floors: [0]}], porch: [5.15, 1.5], more: all(slits(5.2, 5.4, 6.5), keyhole(5.15, 3.6)), tops: [step(4.45, 1.45, 17.2)], g: {paint: [[0, 4.4]], col: GREY, piers: true, shops: [shop(0.26, 4.3, 'dark', 0.6, 2.7, 0.7)]}},
    {...base, S, e, bays: [{t: 1.0, floors: [1, 2]}, {t: 1.5, w: 0.4, floors: [0]}, {t: 2.95, w: 1.1, door: 0, wide: 2.0}, {t: 4.7}], tops: [step(1.05, 1.0, 17.2)], g: {shops: [shop(1.3, 5.7, 'dark', 0.6, 2.7, 0.5)]}},
    {...base, S, e, bays: [{t: 0.95}, {t: 2.65, w: 1.1, door: 0, wide: 2.0}, {t: 4.75, floors: [1, 2]}], porch: [4.95, 1.4], more: all(slits(4.95, 4.6, 6.4), keyhole(4.95, 3.6)), tops: [broad(2.7, 2.6, 17.1)], g: {shops: [shop(0.4, 3.9, TERRA, 0.7, 2.9, 0.6)]}},
  ]);
}

/* Nos. 460-474: one front and its mirror image, a raised brick wall with a stepped gable over two bays and a white gutter over the third. */
export function buildOve460Row(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([4.0, 7.5, 10.7], [6.4, 9.75, 13.0]), e = 14.1, k = BROWN;
  const twin = (W: number, left: boolean, col: 'dark' | typeof PAINT, more: Piece[] = [], pointy = true): Line => {
    const m = (t: number) => left ? t : W - t, half: Pt[] = [[0, 16.0], [1.05, 16.0], [1.05, 16.8], [1.6, 16.8], [1.6, 17.8], [2.95, 17.8], [2.95, 16.8], [3.5, 16.8], [3.5, 14.6]], line = left ? half : half.map(([t, y]): Pt => [W - t, y]).reverse(), c = m(2.25);
    const arcs: Piece = p => { for (let i = 0; i < 3; i++) for (const s of [0.18, 3.0]) { const t = m(s + i * 0.3); if (i < 3 && (s < 1 || i < 2)) archRing(p, {t, w: 0.2, sill: 14, spring: 15.35, crown: 15.5}, 'greyBrick', {th: 0.08}); } p.box(Math.min(m(0), m(3.5)), Math.max(m(0), m(3.5)), 13.55, 13.67, 0, 0.05, 'greyBrick'); };
    return {k, S, e, slope: roof(e, 1.8, 1.2), foot: 3.6, heads: ARCH, gutter: 'blocks', bays: [{t: m(1.25), floors: [1, 2]}, {t: m(1.25), w: 1.05, floors: [0], raise: -0.25}, {t: m(3.2), w: 1.05, floors: [0], raise: -0.25}, {t: m(3.2), w: 1.1, door: 1, wide: 1.95, floors: [1, 2]}, {t: m(5.1), floors: [1, 2]}],
      tops: [{m: c, half: [], line, w: 2.0, round: true, at: c, y: [14.0, 15.75], coping: 'greyBrick'}], lucarnes: [{t: m(5.1), w: pointy ? 1.05 : 1.2, flat: !pointy, h: 1.3}], more: all(slats(m(5.1), 1.45, 4.0, 6.5), juliet([m(1.25), m(3.2)], 3.95, 1.2), arcs, p => p.box(0.3, W - 0.3, 2.85, 3.05, 0, 0.2, TRIM), ...more), g: {paint: [[0, W]], col: GREY, shops: [shop(Math.min(m(0.6), m(4.3)), Math.max(m(0.6), m(4.3)), col, 0.6, 2.6, 0.6)], doors: dk(m(5.2) - 0.45)}};
  };
  const C = storeys([4.8, 7.8, 10.9], [6.8, 9.85, 12.9]), ce = 13.6, slope = roof(ce, 1.7, 1.2), corner: Partial<Line> = {k: {...BROWN, trim: TRIM}, S: C, e: ce, slope, foot: 4.2, heads: ['blocks', 'blocks', 'blocks'], gutter: 'blocks', bare: true}, lines = (ts: number[], w: number): Piece => all(course([4.55, 7.55, 10.65], TRIM, 0.13, 0.07), stripes(ts, [6.3, 9.3, 12.4], w));
  cornerBody(b, [[-3.33, 6.59], [3.85, 3.56], [4.60, 1.80], [1.50, -6.10]], 6.5, slope, BROWN);
  loose(b, STREET, [[[-44.72, 23.82], [-39.01, 21.39]], [[-39.01, 21.39], [-33.06, 18.92]], [[-33.06, 18.92], [-27.11, 16.45]], [[-27.11, 16.45], [-21.16, 13.98]], [[-21.16, 13.98], [-15.21, 11.52]], [[-15.21, 11.52], [-9.27, 9.05]], [[-9.27, 9.05], [-3.33, 6.59]], [[-3.33, 6.59], [3.85, 3.56]], [[3.85, 3.56], [4.60, 1.80]], [[4.60, 1.80], [1.50, -6.10]]], [
    three([1.1, 2.95, 4.8], {more: awnings([3.05], 5.4, 2.4, TERRA, 1.1, 1.2)}, {shops: [shop(0.6, 5.5, 'dark', 0.6, 3.0, 0.8)]}),
    {...twin(6.44, true, PAINT, [], false), g: {paint: [[0, 6.44]], col: GREY, piers: true, shops: [shop(0.72, 5.3, PAINT, 0.6, 2.6, 0.6)], doors: dk(5.36, 1, 0.85)}}, twin(6.42, false, 'dark', [awnings([4.0], 4.2, 2.6, TILE, 0.8, 1.0)]), twin(6.44, true, 'dark'), twin(6.44, false, PAINT), twin(6.42, true, 'dark', [awnings([2.4], 3.8, 2.3, 'green', 0.5, 0.7)], false), twin(6.43, false, 'dark'),
    {...corner, S: C, e: ce, ends: [0, 0.6], bays: [{t: 0.75, pair: 0.36, w: 0.48}, {t: 2.85}, {t: 6.05, w: 1.05}], lucarnes: [{t: 2.85, w: 1.35}], more: all(lines([0.75, 2.85, 6.05], 1.45), awnings([3.9], 6.6, 2.6, 'green', 0.5, 0.9)), g: {paint: [[0, 7.79]], col: WOOD, shops: [shop(1.6, 4.0, TILE, 0.7, 3.2, 0.7), shop(4.3, 7.2, TILE, 0.7, 3.2, 0.7)], doors: doors(0.4, 1, PAINT, 0.85)}},
    {...corner, k: {...BRICK, wall: TRIM, arch: TRIM}, S: C, e: ce, ends: [0.6, 0.6], heads: FLAT, bays: at([0.6, 1.33], 0.62), tops: [{m: 0.96, half: [[0.96, 14.9], [0.1, 16.0]], w: 1.0, y: [13.9, 14.9], coping: TRIM, hoist: false}], g: {paint: [[0, 1.91]], col: WOOD, doors: doors(0.45, 1, TERRA, 1.0)}},
    {...corner, S: C, e: ce, ends: [0.6, 0], bays: [{t: 1.0, pair: 0.5, w: 0.75}, {t: 5.15}, {t: 6.95}], lucarnes: [{t: 3.1, w: 1.3}, {t: 6.1, w: 1.3}], more: lines([1.0, 5.15, 6.95], 1.7), g: {street: 'Pieter Langendijkstraat', paint: [[0, 8.49]], col: WOOD, shops: [shop(0.5, 4.2, TILE, 0.7, 2.7, 0.9), shop(4.7, 7.9, TILE, 0.7, 2.7, 0.9)]}},
  ]);
}

/* Nos. 474-484: three bays, brick arches under a white gutter, a white hoist dormer. */
function three(T: number[], o: Partial<Line>, g: Line['g']): Line {
  const S = storeys([4.5, 7.5, 10.7], [6.6, 9.8, 13.0]), e = 14.4;
  return {k: BROWN, S, e, slope: roof(e, 1.7, 1.2), foot: 4.0, heads: FLAT, gutter: 'arcade', bays: [{t: T[0]}, {t: T[1], w: 1.15, door: 0, wide: 1.9}, {t: T[2]}], lucarnes: [{t: T[1], w: 1.75, flat: true, h: 2.6}], g, ...o};
}
const big = (T: number[]): Piece => p => { const t = T[1], e = 14.4; p.slab([[t - 1.05, e + 2.65], [t + 1.05, e + 2.65], [t, e + 3.0]], 0, 0.45, TRIM); };
export function buildOve476Row(_w: number, _d: number, b: BuildingTools) {
  const T = [1.1, 2.98, 4.85];
  loose(b, STREET, [[[-26.66, 20.46], [-22.70, 18.80]], [[-22.70, 18.80], [-16.84, 16.34]], [[-16.84, 16.34], [-11.09, 13.91]], [[-11.09, 13.91], [-5.33, 11.51]], [[-5.33, 11.51], [0.41, 9.09]], [[0.41, 9.09], [6.20, 6.69]]], [
    {k: THIRD, S: storeys([4.15, 7.35, 10.65], [6.3, 9.6, 12.55]), e: 13.4, slope: roof(13.4, 0.15, 0.5), foot: 3.6, heads: ['arch', 'arch', 'flat'], deep: 15, bays: at([0.95, 2.7]), more: cornice(13.4, 0.75, 0), g: {paint: [[0, 4.29]], col: GREY, piers: true, shops: [shop(0.22, 4.15, GREY, 0.7, 2.8, 0.5)]}},
    three(T, {more: big(T)}, {shops: [shop(0.7, 4.3, 'dark', 0.6, 3.1, 0.6)], doors: dk(4.8, 1, 0.95)}), three(T, {more: big(T)}, {paint: [[0, 6.24]], col: PAINT, piers: true, shops: [shop(1.58, 6.05, PAINT, 0.8, 2.9, 0.6)], doors: doors(0.55, 1, PAINT, 0.9)}),
    three(T, {more: big(T)}, {windows: [win(1.1, 1.15, 0.9, 3.1), win(2.98, 1.15, 0.9, 3.1)], doors: dk(4.1, 2, 0.85)}), three(T, {more: all(big(T), course([4.05], TRIM, 0.4, 0.14))}, {shops: [shop(0.4, 5.8, 'dark', 0.5, 3.0, 0.7)]}),
    three(T, {more: all(big(T), course([4.05], TRIM, 0.4, 0.14))}, {shops: [shop(0.4, 3.0, 'dark', 0.5, 3.0, 0.7), shop(3.3, 5.8, 'dark', 0.5, 3.0, 0.7)]}),
  ]);
  // no. 476, the left half of the first front, its shop set back under the grey board
  loose(b, STREET, [[[-31.36, 22.43], [-26.66, 20.46]]], [
    {k: THIRD, S: storeys([4.15, 7.35, 10.65], [6.3, 9.6, 12.55]), e: 13.4, slope: roof(13.4, 0.15, 0.5), foot: 3.6, heads: ['arch', 'arch', 'flat'], deep: 15, bays: [{t: 0.75, w: 1.15}, {t: 2.55, w: 1.15}, {t: 4.3, w: 1.0, door: 0, wide: 1.4, floors: [0]}, {t: 4.3, w: 1.0, floors: [1, 2]}], more: cornice(13.4, 0.75, 0), g: {paint: [[0, 5.1]], col: GREY, shops: [shop(0.4, 4.7, GREY, 0.4, 2.8, 0.5)]}},
  ]);
}

/* Nos. 488-494: a black-painted corner house of about 1908 and a low grey front with a white middle strip. */
export function buildOve488Row(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([4.8, 8.0, 11.1], [6.8, 10.1, 13.2]), e = 14.5, slope = roof(e, 1.5, 1.2), base: Partial<Line> = {k: BLACK, slope, foot: 4.1, heads: FLAT, gutter: 'blocks', bare: true}, GR = (W: number, g: Line['g']): Line['g'] => ({paint: [[0, W]], col: 'dark', ...g});
  const L = [{sill: 3.65, head: 5.05, floor: 3.5}, {sill: 5.9, head: 7.6, floor: 5.8}, {sill: 8.4, head: 10.15, floor: 8.3}], T = [1.45, 3.0, 4.55, 6.4, 7.85, 9.35], strip: Piece = p => p.slab(rect(2.15, 3.85, 3.4, 10.4), 0, 0.1, TRIM, L.map(f => rect(2.5, 3.5, f.sill, f.head)));
  cornerBody(b, [[-9.70, 4.40], [-6.60, 12.40], [-4.41, 14.21], [3.43, 10.92]], 7, slope, BLACK);
  loose(b, STREET, [[[-9.70, 4.40], [-6.60, 12.40]], [[-6.60, 12.40], [-4.41, 14.21]], [[-4.41, 14.21], [3.43, 10.92]], [[3.38, 10.80], [13.85, 6.48]]], [
    {...base, S, e, ends: [0, 0.6], bays: [{t: 2.7, w: 1.2, door: 1, side: 1.2, wide: 2.1}, {t: 7.75, w: 0.95}], tops: [{m: 2.5, half: [[1.75, 16.0], [0.1, 17.5]], w: 0.8, also: [[1.75, 0.42], [3.45, 0.42]], at: 2.6, y: [14.6, 15.8], barge: true, hoist: false, coping: TRIM}], lucarnes: [{t: 6.8, w: 1.1}], g: GR(8.58, {street: 'Rhijnvis Feithstraat', shops: [shop(0.5, 2.9, 'dark', 0.7, 2.8, 0.8), shop(3.5, 6.0, 'dark', 0.7, 2.8, 0.8), shop(6.6, 8.3, 'dark', 0.7, 2.8, 0.8)]})},
    {...base, S, e, ends: [0.6, 0.6], bays: [{t: 1.42, w: 1.1, door: 2, wide: 2.3, floors: [2]}], oriels: [{t: 1.42, w: 2.4, on: [0, 1], depth: 0.6, white: true, up: 10.9}], tops: [{m: 1.42, half: [[1.42, 16.3], [1.42, 16.4], [0.1, 17.1]], w: 0.85, y: [14.6, 16.0], barge: true, hoist: false, coping: TRIM}], g: GR(2.84, {shops: [shop(0.5, 2.3, 'dark', 0.7, 2.8, 0.8)]})},
    {...base, S, e, ends: [0.6, 0], bays: at([0.85, 4.5, 6.8], 1.12), tops: [{m: 6.85, half: [[1.45, 15.9], [0.1, 17.1]], w: 0.8, y: [14.4, 15.7], barge: true, hoist: false, coping: TRIM}], lucarnes: [{t: 3.1, w: 1.05}], g: GR(8.5, {shops: [shop(0.4, 3.3, 'dark', 0.7, 2.8, 0.8), shop(3.6, 6.4, 'dark', 0.7, 2.8, 0.8)], doors: dk(6.9, 1, 1.0)})},
    {k: THIRD, S: L, e: 10.95, slope: roof(10.95, 1.4, 1.0), foot: 3.3, heads: ['flat', 'arch', 'flat'], deep: 8, bays: at(T, 0.98), more: all(cornice(10.95, 0.55, 0), strip, piers([0.35, 5.5, 10.9], 3.4, 10.3, 0.28, 0.1, TRIM), p => { p.box(3.75, 7.05, 11.05, 12.5, -0.9, -0.07, TRIM); p.slab(rect(3.75, 7.05, 11.05, 12.5), -0.07, 0.05, TRIM, [4.2, 5.0, 5.8, 6.6].map(t => rect(t - 0.33, t + 0.33, 11.25, 12.15))); for (const t of [4.2, 5.0, 5.8, 6.6]) p.face(rect(t - 0.36, t + 0.36, 11.22, 12.18), [], -0.02, 'glass'); }), g: {paint: [[0, 11.3]], col: PAINT, piers: true, shops: [shop(0.8, 5.0, 'dark', 0.5, 2.6, 0.6), shop(7.0, 10.7, 'dark', 0.5, 2.6, 0.6)], doors: dk(5.6, 1, 0.8)}},
  ]);
}

/* Nos. 496-498: brown brick over a white-plastered shop storey, on the corner of the Rhijnvis Feithstraat. */
export function buildOve496Row(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([4.7, 7.8, 10.8], [6.7, 9.8, 12.9]), e = 14.3, slope = roof(e, 1.3, 1.2), base: Partial<Line> = {k: BROWN, slope, foot: 4.4, heads: FLAT, bare: true}, eave = cornice(e, 0.45, 1.0);
  cornerBody(b, [[-3.86, 7.88], [3.34, 4.88], [4.24, 3.03], [0.50, -6.26]], 6.5, slope, BROWN);
  loose(b, STREET, [[[-3.86, 7.88], [3.34, 4.88]], [[3.34, 4.88], [4.24, 3.03]], [[4.24, 3.03], [0.50, -6.26]]], [
    {...base, S, e, ends: [0, 0.6], bays: at([1.0, 2.9, 6.45]), lucarnes: [{t: 2.9, w: 1.4}], more: eave, g: {paint: [[0, 7.8]], col: PAINT, shops: [shop(4.2, 7.1, PAINT, 0.9, 3.4, 0.4)], doors: dk(0.2, 2, 0.8), windows: [win(2.85, 1.0, 1.1, 3.4)]}},
    {...base, k: {...BRICK, wall: TRIM, arch: TRIM}, S, e, ends: [0.6, 0.6], heads: FLAT, bays: at([0.6, 1.45], 0.68), tops: [{m: 1.03, half: [[1.03, 16.0], [0.45, 16.7]], w: 0.9, y: [14.6, 15.9], coping: TRIM, hoist: false}], g: {paint: [[0, 2.06]], col: PAINT, doors: dk(0.55, 1, 0.95)}},
    {...base, S, e, ends: [0.6, 0], bays: at([1.2, 6.15, 7.9]), lucarnes: [{t: 2.2, w: 1.0}, {t: 7.0, w: 1.4}], more: all(eave, awnings([2.0], 3.1, 3.5, 'green', 0.45, 0.6)), g: {street: 'Rhijnvis Feithstraat', paint: [[0, 10]], col: PAINT, shops: [shop(0.6, 3.4, PAINT, 0.9, 3.4, 0.4)], doors: doors(5.7, 1, PAINT, 0.95), windows: [win(7.9, 1.05, 1.0, 3.3)]}},
  ]);
}

/* Nos. 500-538 (1911-1914): one front and its mirror image. The third bay of A and the second of B has the balconies; the raised attic with its deep
   white eaves stands over the balcony bay or over the two other windows. */
const SA = storeys([4.35, 7.35, 10.3], [6.45, 9.45, 12.35]), EA = 13.7, TA = [1.12, 2.62, 4.45, 6.25];
interface Pick {/** the attic over the door bay, over the two windows, or over all four */ over: 'door' | 'pair' | 'all'; arch?: boolean; dorm?: number; rail?: boolean; k?: Look; more?: Piece; g: Line['g']; W?: number}
const lidded = (m: number, d: number, top: number, w: number, n: number, y: Pt, o: Partial<Top> = {}): Top => ({m, half: [[d, top - 0.05], [d, top]], w, n, y, coping: TRIM, ...o});
const eave = (m: number, d: number, top: number): Piece => p => { p.box(m - d - 0.28, m + d + 0.28, top - 0.1, top + 0.12, -0.5, 0.42, TRIM); for (let i = 0, n = Math.round(d * 2 / 0.45); i <= n; i++) { const t = m - d + 0.08 + (d * 2 - 0.16) * i / n; p.box(t - 0.05, t + 0.05, top - 0.36, top - 0.1, 0, 0.3, TRIM); } };
const topRail = (a: number, z: number, y: number): Piece => p => { p.box(a, z, y + 0.5, y + 0.58, -1.3, -1.22, TRIM); for (let t = a + 0.1; t < z; t += 0.24) p.box(t - 0.03, t + 0.03, y, y + 0.5, -1.29, -1.23, TRIM); };
const twinA = (B: boolean, o: Pick): Line => {
  const W = o.W ?? 7.48, m = (t: number) => B ? W - t : t, T = TA.map(m), d = o.over === 'door' ? 1.15 : o.over === 'pair' ? 1.9 : W / 2 - 0.05, c = o.over === 'door' ? T[2] : o.over === 'pair' ? (T[0] + T[1]) / 2 : W / 2, y: Pt = [13.75, 15.15], other = o.over === 'door' ? (T[0] + T[1]) / 2 : m(5.6);
  return {k: o.k ?? BROWN, S: SA, e: EA, slope: roof(EA, 1.35, 1.2), foot: 3.6, heads: o.arch ? ARCH : FLAT, gutter: 'blocks', band: TILE, bandYs: [6.2, 6.85, 9.2, 12.1, 12.75], bays: T.map((t, i): Bay => i === 2 ? {t, w: 1.15, door: 0, wide: 2.0} : {t, w: 1.12, grid: !o.arch}),
    tops: [o.over === 'door' ? lidded(c, d, 16.0, 1.05, 1, y) : o.over === 'pair' ? lidded(c, d, 16.0, 1.08, 1, y, {at: T[0], also: [[T[1], 1.08]]}) : lidded(c, d, 16.0, 1.08, 1, y, {at: T[0], also: T.slice(1).map((t): Pt => [t, 1.08])})],
    ...(o.over === 'all' || o.dorm === 0 ? {} : {lucarnes: [{t: other, w: 1.05, flat: true, h: 1.15}]}), more: all(eave(c, d, 16.0), ...(o.rail ? [topRail(o.over === 'pair' && !B || o.over === 'door' && B ? 3.6 : 0.4, o.over === 'pair' && B ? W - 3.9 : W - 0.4, EA + 1.35)] : []), ...(o.more ? [o.more] : [])), g: o.g};
};
/** Homes on the ground floor: two windows and two or three front doors. */
const home = (B: boolean, W = 7.48, n = 3): Line['g'] => { const m = (t: number, w = 0) => B ? W - t - w : t; return {windows: [win(m(4.45), 1.15, 1.0, 3.05), win(m(6.25), 1.15, 1.0, 3.05)], doors: n === 3 ? [...dk(m(0.55, 1.68), 2, 0.8), ...dk(m(2.5, 0.8), 1, 0.8)] : dk(m(0.6, 1.88), 2, 0.9)}; };
export function buildOve500Row(_w: number, _d: number, b: BuildingTools) {
  const A = (o: Pick) => twinA(false, o), B = (o: Pick) => twinA(true, o), S5 = storeys([4.8, 7.9, 11.1], [6.95, 10.2, 13.35]), T8 = [0.95, 2.75, 4.6, 5.7];
  loose(b, STREET, [[[-77.00, 40.88], [-70.07, 37.98]], [[-70.07, 37.98], [-63.32, 35.15]], [[-63.32, 35.15], [-57.08, 32.55]], [[-57.08, 32.55], [-50.26, 29.70]], [[-50.26, 29.70], [-43.44, 26.84]], [[-43.44, 26.84], [-36.55, 23.98]], [[-36.55, 23.98], [-29.65, 21.09]], [[-29.65, 21.09], [-22.75, 18.20]], [[-22.75, 18.20], [-15.86, 15.30]], [[-15.86, 15.30], [-8.96, 12.41]], [[-8.96, 12.41], [-2.03, 9.51]], [[-2.03, 9.51], [6.12, 6.10]]], [
    B({over: 'door', arch: true, g: {piers: true, shops: [shop(0.6, 6.2, 'dark', 0.6, 2.9, 0.6)], doors: dk(6.3, 1, 0.85)}}), A({W: 7.32, over: 'door', arch: true, more: awnings([1.86, 4.45, 6.25], 1.6, 8.9, 'green', 0.7, 0.7), g: {paint: [[2.0, 7.3]], col: PAINT, shops: [shop(3.7, 6.9, PAINT, 0.8, 3.0, 0.4)], doors: [...doors(0.4, 1, BAND, 0.75), ...doors(1.25, 1, PAINT, 0.6), ...dk(2.3, 1, 0.85)]}}),
    {k: BROWN, S: SA, e: EA, slope: roof(EA, 0.4, 0.8), foot: 3.6, heads: FLAT, gutter: 'blocks', band: TILE, bandYs: [6.2, 9.2, 12.1], bays: [{t: T8[0], w: 1.15, grid: true}, {t: T8[1], w: 1.15, door: 0, wide: 2.0}, {t: T8[2], w: 0.72}, {t: T8[3], w: 0.72}], arches: [5.15], tops: [lidded(1.95, 1.95, 16.0, 1.15, 1, [13.8, 15.15], {at: 0.95, also: [[2.75, 1.15]]}), {m: 5.35, half: [[1.35, 15.9], [1.3, 16.0]], w: 1.7, n: 2, y: [14.3, 15.3], coping: STONE, hoist: false}],
      more: all(eave(1.95, 1.9, 16.0), p => { p.box(4.0, 6.7, 13.5, 13.75, 0, 0.35, TRIM); p.box(4.05, 6.65, 16.5, 16.65, -0.25, 0.12, STONE); for (const t of [4.35, 4.85, 5.35, 5.85, 6.35]) p.box(t - 0.13, t + 0.13, 16.0, 16.5, -0.2, 0.05, STONE); }), g: {windows: [win(0.95, 1.2, 1.0, 3.0), win(2.75, 1.2, 1.0, 3.0)], doors: dk(4.37, 2, 0.74)}},
    B({W: 7.4, over: 'door', arch: true, g: {shops: [shop(0.6, 4.7, WOOD, 0.7, 2.9, 0.5)], doors: dk(5.3, 2, 0.8)}}), A({W: 7.4, over: 'all', arch: true, k: RED, g: home(false, 7.4)}), B({over: 'pair', k: {...BROWN, iron: TRIM}, g: {paint: [[0.3, 6.2]], col: TERRA, shops: [shop(0.7, 5.7, 'dark', 0.8, 3.0, 0.5)], doors: dk(6.4, 1, 0.8)}}), A({over: 'pair', g: home(false)}), B({over: 'pair', g: home(true)}), A({over: 'pair', g: home(false)}), B({over: 'door', arch: true, g: home(true)}), A({over: 'door', arch: true, g: home(false)}),
    {k: BROWN, S: S5, e: 14.5, slope: roof(14.5, 1.7, 1.2), foot: 4.0, heads: FLAT, gutter: 'blocks', bays: at([4.95, 7.25]), oriels: [{t: 1.6, w: 3.1, on: [0, 1, 2], depth: 0.85}], tops: [{m: 1.7, half: [[1.68, 16.3], [0.95, 17.3]], w: 1.1, y: [14.7, 16.1], barge: true, hoist: false, coping: TRIM}], lucarnes: [{t: 7.25, w: 1.45}], more: course([4.05], TRIM, 0.3, 0.3, [0.1, 3.3]), g: {piers: true, shops: [shop(0.76, 3.4, GREY, 0.9, 3.2, 0.4), shop(4.13, 6.45, GREY, 0.9, 3.2, 0.4)], doors: dk(6.75, 2, 0.85)}},
  ]);
}
export function buildOve524Row(_w: number, _d: number, b: BuildingTools) {
  const A = (o: Pick) => twinA(false, o), B = (o: Pick) => twinA(true, o), trio = (t: number): Bay => ({t, w: 1.25, door: 0, side: 1.35, wide: 2.0}), late = (W: number, t: number, ts: number[], g: Line['g'], floors?: number[], o: Partial<Line> = {}): Line => ({k: BROWN, S: SA, e: EA, slope: roof(EA, 1.35, 1.2), foot: 3.6, heads: FLAT, gutter: 'blocks', band: TILE, bandYs: [6.2, 9.2, 12.1], bays: [{...trio(t), floors}, ...at(ts, 1.1)], tops: [lidded(t, 1.15, 16.0, 1.1, 1, [13.75, 15.15])], g, ...o, more: all(eave(t, 1.15, 16.0), ...(o.more ? [o.more] : []))});
  loose(b, STREET, [[[-77.61, 40.43], [-70.73, 37.55]], [[-70.73, 37.55], [-63.85, 34.68]], [[-63.85, 34.68], [-56.92, 31.78]], [[-56.92, 31.78], [-49.90, 28.83]], [[-49.90, 28.83], [-42.51, 25.73]], [[-42.51, 25.73], [-35.23, 22.68]], [[-35.23, 22.68], [-28.32, 19.78]], [[-28.32, 19.78], [-21.43, 16.90]], [[-21.43, 16.90], [-14.55, 14.00]], [[-14.55, 14.00], [-7.50, 11.06]], [[-7.50, 11.06], [-0.76, 8.25]], [[-0.76, 8.25], [6.09, 5.38]]], [
    last(true, {round: true, g: homes(true)}), last(false, {round: true, g: homes(false)}), last(true, {one: true, g: homes(true)}), last(false, {W: 7.6, g: homes(false)}),
    late(8.0, 2.05, [5.05, 6.75], {paint: [[0, 4.2]], col: PAINT, windows: [win(0.75, 0.8, 1.0, 3.0), win(2.05, 1.2, 1.0, 3.0), win(3.35, 0.8, 1.0, 3.0)], doors: [...doors(4.7, 1, STONE, 0.8), ...dk(6.0, 2, 0.8)]}, [1, 2], {oriels: [{t: 2.05, w: 3.9, on: [0], depth: 0.8, white: true, up: 6.95}], lucarnes: [{t: 5.6, w: 2.0, flat: true, h: 1.2}]}),
    late(7.9, 5.8, [1.3, 3.0], {windows: [win(4.6, 0.8, 1.0, 3.0), win(5.8, 1.2, 1.0, 3.0), win(7.0, 0.8, 1.0, 3.0)], doors: [...dk(0.5, 2, 0.8), ...dk(2.6, 1, 0.9)]}, undefined, {lucarnes: [{t: 2.2, w: 1.2, flat: true, h: 1.2}]}),
    B({over: 'door', arch: true, rail: true, g: {paint: [[0, 7.48]], col: PAINT, shops: [shop(0.5, 4.6, 'dark', 0.6, 2.9, 0.4)], doors: dk(5.5, 2, 0.75)}}), A({over: 'door', arch: true, g: {paint: [[0, 7.48]], col: PAINT, shops: [shop(2.3, 6.8, TERRA, 0.6, 2.9, 0.4)], doors: dk(0.9)}}), B({over: 'pair', g: {paint: [[0, 7.48]], col: PAINT, shops: [shop(0.5, 4.7, STONE, 0.6, 2.9, 0.4)], doors: dk(5.3, 2, 0.85)}}),
    A({W: 7.62, over: 'pair', g: {paint: [[0, 7.6]], col: PAINT, shops: [shop(3.3, 6.6, PAINT, 0.7, 2.8, 0.5)], doors: doors(0.9, 2, 'dark', 1.0)}}), B({W: 7.32, over: 'pair', rail: true, g: home(true, 7.32)}), A({W: 7.42, over: 'pair', rail: true, g: {shops: [shop(3.2, 6.9, 'dark', 0.6, 2.8, 0.5)], doors: dk(0.6, 2, 0.9)}}),
  ]);
}

/* Nos. 540-556 (1913-1914): the same plan again without the yellow bands, with round attic windows and a broad white dormer. */
const SL = storeys([4.35, 7.2, 10.15], [6.25, 9.25, 12.2]), EL = 13.2;
const last = (B: boolean, o: {round?: boolean; one?: boolean; W?: number; shut?: boolean; g: Line['g']}): Line => {
  const W = o.W ?? 7.48, m = (t: number) => B ? W - t : t, T = [1.1, 2.45, 4.45, 6.35].map(m), c = (T[0] + T[1]) / 2, y: Pt = [13.4, 14.8];
  return {k: THIRD, S: SL, e: EL, slope: roof(EL, 1.6, 1.2), foot: 3.4, heads: FLAT, gutter: 'blocks', bays: T.map((t, i): Bay => i === 2 ? {t, w: 1.15, door: 0, wide: 2.0} : {t, w: i === 3 ? 1.12 : 0.98}), tops: [{m: c, half: [[1.85, 15.5], [1.85, 15.55]], w: o.one ? 1.7 : 0.92, n: o.one ? 3 : 1, y, at: o.one ? c : T[0], also: o.one ? [] : [[T[1], 0.92]], round: o.round, coping: 'sandstone'}], more: p => { p.box(c - 1.95, c + 1.95, 15.5, 15.7, -0.4, 0.2, o.round ? TRIM : 'sandstone'); },
    broad: [], lucarnes: [{t: m(5.3), w: 2.5, flat: true, h: 1.25}], g: o.g};
};
const homes = (B: boolean, W = 7.48): Line['g'] => { const m = (t: number, w = 0) => B ? W - t - w : t; return {windows: [win(m(4.45), 1.15, 0.9, 2.95), win(m(6.35), 1.15, 0.9, 2.95)], doors: [...dk(m(0.5, 1.68), 2, 0.8), ...dk(m(2.4, 0.8), 1, 0.8)]}; };
export function buildOve548Row(_w: number, _d: number, b: BuildingTools) {
  const slope = roof(EL + 0.2, 0.9, 1.0), e = EL + 0.2, k = THIRD, base: Partial<Line> = {k, slope, foot: 3.4, heads: FLAT, bare: true, gutter: 'blocks'}, S = SL;
  cornerBody(b, [[-34.70, 6.20], [-30.20, 16.90], [-27.45, 19.42], [-21.43, 16.97]], 6.5, slope, k);
  loose(b, STREET, [[[-34.70, 6.20], [-30.20, 16.90]], [[-30.20, 16.90], [-27.45, 19.42]], [[-27.45, 19.42], [-21.43, 16.97]], [[-21.43, 16.97], [-14.60, 14.12]], [[-14.60, 14.12], [-7.54, 11.17]], [[-7.54, 11.17], [-0.72, 8.32]], [[-0.72, 8.32], [6.24, 5.42]]], [
    {...base, S, e, ends: [0, 0.6], bays: [{t: 1.0, w: 0.9}, {t: 2.25, w: 0.9}, {t: 3.8, w: 1.2}, {t: 6.1, w: 1.15}, {t: 7.85, w: 1.15}], lucarnes: [{t: 1.75, w: 2.0, flat: true, h: 0.95}, {t: 6.9, w: 2.8, flat: true, h: 0.95}], pipe: 5.0, more: p => { p.box(9.8, 11.5, 2.4, 4.9, 0, 0.12, TRIM); p.face(rect(9.92, 11.38, 2.95, 4.78), [], 0.13, BAND); p.face(rect(9.92, 11.38, 2.5, 2.95), [], 0.13, TERRA); }, g: {street: 'Busken Huetstraat', windows: [win(1.0, 0.95, 1.0, 3.2), win(2.25, 0.95, 1.0, 3.2), win(3.8, 1.2, 1.0, 3.2), win(6.1, 1.15, 1.0, 3.2), win(7.85, 1.15, 1.0, 3.2)]}},
    {...base, S, e, ends: [0.6, 0.6], bays: [{t: 2.75, w: 1.1, door: 0, wide: 1.8}], tops: [{m: 1.86, half: [[1.86, 15.4], [1.8, 15.5], [0, 16.0]], w: 0.75, at: 0.85, also: [[2.8, 0.75]], y: [13.5, 14.8], hoist: false, coping: 'sandstone'}], g: {windows: [win(2.75, 1.0, 1.0, 3.2)], doors: dk(0.6, 1, 1.0)}},
    {...base, S, e, ends: [0.6, 0], bays: [{t: 1.35, w: 0.95}, {t: 2.6, w: 0.95}, {t: 4.7, w: 1.0}, {t: 5.7, w: 0.95}], tops: [{m: 1.95, half: [[1.8, 15.3], [0, 15.8]], w: 0.92, at: 1.35, also: [[2.6, 0.92]], y: [13.5, 14.8], coping: TRIM}], lucarnes: [{t: 5.0, w: 2.0, flat: true, h: 1.1}], g: {paint: [[0.3, 4.65]], col: GREY, piers: true, shops: [shop(0.8, 2.85, GREY, 0.8, 2.8, 0.5), shop(3.5, 4.6, GREY, 0.8, 2.8, 0.5)], doors: dk(4.7, 2, 0.72)}},
    last(true, {round: true, W: 7.4, g: {paint: [[0, 7.4]], col: GREY, shops: [shop(0.6, 4.9, 'dark', 0.6, 2.7, 0.6)], doors: doors(6.0, 1, WOOD, 0.9)}}), last(false, {round: true, W: 7.65, g: homes(false, 7.65)}), last(true, {W: 7.4, g: {paint: [[0, 7.4]], col: TERRA, shops: [shop(1.0, 4.4, 'dark', 0.7, 2.8, 0.5)], doors: dk(5.6, 1, 0.9)}}), last(false, {g: {paint: [[0, 7.5]], col: GREY, shops: [shop(2.4, 6.7, 'dark', 0.6, 2.7, 0.5)], doors: doors(0.8, 1, WOOD, 0.95)}}),
  ]);
}

/* Nos. 558-576 (1912): white lintels right across a French window with two narrow lights; a swept gable or a white hoist dormer over it by turns. */
const S2 = storeys([4.45, 7.4, 10.3], [5.95, 8.95, 11.9]), E2 = 12.9;
const beam = (spans: Pt[], ys: number[]): Piece => p => { for (const [a, z] of spans) for (const y of ys) p.box(a, z, y + 0.1, y + 0.42, 0, 0.05, TRIM); };
const swept = (m: number, coping: Top['coping'] = TRIM): Top => ({m, half: [[1.75, 13.35], [1.45, 13.5], [0.85, 14.45], [0.85, 15.2]], w: 1.0, y: [12.75, 14.2], coping});
const lintel = (Q: boolean, gable: boolean, g: 'home' | Line['g'], coping?: Top['coping'], W = 6.7, k: Look = BROWN): Line => {
  const m = (t: number) => Q ? t : W - t, c = m(2.2), o = m(5.35), ys = [5.95, 8.95, 11.9], base: Line['g'] = {windows: [win(c - 1.2, 0.85, 1.0, 2.85), win(c, 1.25, 1.0, 2.85), win(c + 1.2, 0.85, 1.0, 2.85)], doors: dk(o - 0.82, 2, 0.78)};
  return {k: {...k, roof: TERRA}, S: S2, e: E2, slope: roof(E2, 1.05, 1.1), foot: 3.3, heads: FLAT, bays: [{t: c - 1.2, w: 0.85, raise: -0.3}, {t: c, w: 1.25, raise: -0.62}, {t: c + 1.2, w: 0.85, raise: -0.3}, {t: o, w: 1.12}], ...(gable ? {tops: [swept(c, coping)]} : {lucarnes: [{t: c, w: 1.5, flat: true, h: 1.75}]}), gutter: 'blocks',
    more: all(beam([[c - 1.85, c + 1.85], [o - 0.8, o + 0.8]], ys), beam([[c - 1.85, c + 1.85], [o - 0.9, o + 0.9]], g === 'home' ? [2.85] : []), juliet([c], 3.88, 1.4), juliet([c], 6.83, 1.4), juliet([c], 9.73, 1.4), ...(gable ? [] : [((p) => p.box(c - 0.9, c + 0.9, E2 + 1.85, E2 + 2.0, -0.4, 0.2, TRIM)) as Piece])), g: g === 'home' ? base : g};
};
export function buildOve558Row(_w: number, _d: number, b: BuildingTools) {
  const side = [7.75, 11.35, 13.6], first = lintel(false, true, {paint: [[0, 6.7]], col: PAINT, shops: [shop(2.1, 6.0, PAINT, 0.7, 2.7, 0.4)], doors: dk(0.4, 2, 0.75)}, TRIM), slope = first.slope!;
  cornerBody(b, [[-0.18, 8.19], [5.98, 5.61], [-0.30, -9.30]], 7, slope, first.k!);
  loose(b, STREET, [[[-55.50, 31.28], [-49.52, 28.90]], [[-49.52, 28.90], [-43.30, 26.29]], [[-43.30, 26.29], [-37.14, 23.70]], [[-37.14, 23.70], [-30.93, 21.10]], [[-30.93, 21.10], [-24.82, 18.53]], [[-24.82, 18.53], [-18.66, 15.95]], [[-18.66, 15.95], [-12.50, 13.36]], [[-12.50, 13.36], [-6.34, 10.78]], [[-6.34, 10.78], [-0.18, 8.19]], [[-0.18, 8.19], [5.98, 5.61]], [[5.98, 5.61], [-0.30, -9.30]]], [
    lintel(true, true, 'home', TRIM, 6.45), lintel(false, true, 'home', STONE), lintel(true, false, {paint: [[0.4, 6.5]], col: STONE, piers: true, shops: [shop(0.66, 5.55, STONE, 0.6, 2.6, 0.4)], doors: doors(5.68, 1, TERRA, 0.86)}), lintel(false, false, {paint: [[0, 6.7]], col: PAINT, windows: [win(3.3, 0.85, 1.0, 2.8), win(5.7, 0.85, 1.0, 2.8)], doors: [...dk(0.5, 2, 0.8), ...doors(4.0, 1, PAINT, 1.0)]}),
    lintel(true, true, {paint: [[0, 6.6]], col: GREY, shops: [shop(0.5, 4.0, GREY, 0.7, 2.7, 0.4)], doors: dk(4.7, 2, 0.8)}, STONE, 6.63), lintel(false, true, {paint: [[1.2, 6.7]], col: GREY, piers: true, shops: [shop(1.33, 6.3, 'dark', 0.6, 2.6, 0.4)], doors: dk(0.36, 1, 0.86)}, 'brick'), lintel(true, false, 'home'), lintel(false, false, 'home'), lintel(true, true, 'home'),
    {...first, bare: true, ends: [0, 1.1]},
    {...first, bare: true, ends: [1.1, 0], heads: FLAT, tops: [{m: 2.6, half: [], line: [[0.4, 13.2], [0.4, 13.6], [2.0, 14.3], [2.0, 15.0], [3.2, 15.0], [3.2, 14.3], [4.9, 13.4], [4.95, 13.2]], y: [13, 14], n: 0, coping: TRIM, hoist: false}], bays: [{t: side[0] - 0.78, w: 0.5}, {t: side[0], w: 0.98}, {t: side[0] + 0.78, w: 0.5}, {t: side[1], w: 1.1}, {t: side[2], w: 1.1}], pipe: 10.2,
      more: all(beam([[side[0] - 1.25, side[0] + 1.25], [side[1] - 0.8, side[1] + 0.8], [side[2] - 0.8, side[2] + 0.8]], [2.95, 5.95, 8.95, 11.9]), p => { p.box(2.2, 3.05, 0.4, 14.9, 0, 0.1, 'brick'); }), g: {street: 'Busken Huetstraat', windows: [win(side[0], 1.9, 1.0, 2.95), win(side[1], 1.1, 1.0, 2.95), win(side[2], 1.1, 1.0, 2.95)]}},
  ]);
}

export const OVERTOOM: Record<string, (w: number, d: number, b: BuildingTools) => void> = {
  'ove-390-398': buildOve390Row, 'ove-400-412': buildOve400Row, 'ove-414-426': buildOve414Row, 'ove-428-442': buildOve428Row, 'ove-444-458': buildOve444Row, 'ove-460-474': buildOve460Row, 'ove-476-486': buildOve476Row,
  'ove-488-494': buildOve488Row, 'ove-496-498': buildOve496Row, 'ove-500-522': buildOve500Row, 'ove-524-546': buildOve524Row, 'ove-548-556': buildOve548Row, 'ove-558-576': buildOve558Row,
};
