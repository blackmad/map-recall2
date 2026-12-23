/**
 * Weteringschans 113-147 (1865-1879), one line per house in the words of amsterdam-1910-row.ts and amsterdam-1870-row.ts: brown brick,
 * two or three tall windows a floor, a white cornice, one hoist dormer. No. 117 has a front of about 1900 with a stone bay, no. 133-137 is
 * one front of 1879 in three parts.
 *
 * Sizes were read off rectified panoramas of 2024-12 and 2025-07 (Gemeente Amsterdam, CC BY 4.0). The ground floor of no. 143 stood behind
 * a tram on every one of them; it follows no. 147.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import type {Look, Slope} from './amsterdam-1900/pieces';
import type {Floor} from './clercq-84-builder';
import {BAND, BRICK, doors, front as anyFront, GREY, PAINT, shop, STONE, TERRA, TRIM, win, WOOD, type Bay, type Front, type Head} from './amsterdam-1910-row';
import {all, cornice, course, juliet, moulds, piers, whiteBalcony, type Piece} from './amsterdam-1870-row';

type Line = Omit<Front, 'S' | 'slope'> & {S: Floor[]; e: number; slope?: Slope};
const BROWN: Look = {...BRICK, arch: 'sandstone'}, BLACK: Look = {...BRICK, wall: BAND, arch: BAND}, RED: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, REDFRAME: Look = {...BROWN, frame: TERRA, sash: TERRA};
const ARCH: Head[] = ['arch', 'arch', 'arch'], FLAT: Head[] = ['flat', 'flat', 'flat'];
const roof = (e: number): Slope => ({eaves: e, roof: e + 0.35, lean: 1.3}), tiles = (e: number): Slope => ({eaves: e, roof: e + 0.75, lean: 1.6});
const row = (b: BuildingTools, P: P2[], list: Line[]) => list.forEach(({e, ...o}, i) => anyFront(b, P[i], P[i + 1], {k: BROWN, band: null, heads: ARCH, gutter: 'coping', slope: roof(e), ...o, g: {street: 'Weteringschans', ...o.g}}));
const S3 = (s: [number, number, number], h: [number, number, number]): Floor[] => h.map((head, i) => ({sill: s[i], head, floor: s[i] - 0.1}));
const two = (a: number, z: number, w = 1.15): Bay[] => [{t: a, w}, {t: z, w}];
const flat = (t: number, h = 1.35, w = 1.4) => ({t, w, h, flat: true});
/** Two stone courses that part the top floor from the rest, on nos. 121 and 123. */
const parted: Piece = all(course([11.45], STONE, 0.2, 0.1), course([12.1], STONE, 0.24, 0.16));

export function buildWeteringschans113Row(_w: number, _d: number, b: BuildingTools) {
  row(b, [[-15.37, 7.95], [-5.68, 15.63], [-0.32, 19.92], [5.0, 24.17], [10.38, 28.47], [16.07, 32.53], [21.17, 36.7], [25.77, 40.76], [30.79, 44.72]], [
    {k: BLACK, S: S3([4.85, 8.4, 11.75], [7.15, 10.45, 13.7]), e: 16.2, bays: [{t: 1.4, floors: [1, 2]}, {t: 3.3}, ...[5.25, 7.2].flatMap((t): Bay[] => [{t, w: 1.2, floors: [0, 1], head: 'white'}, {t, w: 1.2, floors: [2]}]), {t: 9.15}, {t: 11.1}], oriels: [{t: 0.8, w: 1.4, on: [0], depth: 0.6, white: true}],
      tops: [{m: 6.25, half: [[1.95, 19.1], [0, 20.1]], w: 2.7, n: 2, y: [16.6, 18.0], coping: TRIM, hoist: false}], pipe: 12.2,
      more: all(cornice(16.2, 1.45, 0), course([4.05]), course([18.6], TRIM, 0.3, 0.3, [4.15, 8.35]), course([19.05], TRIM, 0.16, 0.35, [4.0, 8.5]), juliet([5.25, 7.2], 4.3, 1.45), p => p.box(4.4, 8.1, 14.95, 15.85, 0.05, 0.13, PAINT)),
      g: {shops: [shop(0.8, 3.9, BAND, 0.6, 3.25, 0.1), shop(4.75, 7.85, BAND, 0.6, 3.25, 0.1), shop(8.65, 11.8, BAND, 0.6, 3.25, 0.1)]}},
    {k: RED, S: S3([4.95, 8.45, 11.85], [7.4, 11.0, 14.1]), e: 15.7, heads: ['lintel', 'lintel', 'lintel'], bays: [{t: 5.6, w: 1.3}, {t: 1.5, w: 1.25, floors: [2]}, {t: 3.25, w: 1.25, floors: [2]}], oriels: [{t: 2.35, w: 3.6, on: [0, 1], depth: 0.8, white: true}],
      tops: [{m: 2.4, half: [[2.2, 15.9], [0, 18.7]], w: 1.1, y: [15.1, 16.75], round: true, barge: true}], pipe: 6.75, more: course([15.35], TRIM, 0.2, 0.35, [4.7, 6.87]),
      g: {windows: [win(1.5, 1.25, 1.25, 3.55), win(3.25, 1.25, 1.25, 3.55)], doors: doors(4.75, 2, WOOD, 0.8)}},
    {S: S3([5.2, 7.95, 11.5], [7.35, 10.6, 14.05]), e: 15.2, bays: two(2.4, 4.7), lucarnes: [{t: 3.5, w: 1.45}], more: all(cornice(15.2, 0.6, 0), course([4.35]), juliet([2.4, 4.7], 7.95), juliet([2.4, 4.7], 11.5)), g: {windows: [win(3.65, 1.25, 1.4, 3.5), win(5.7, 1.25, 1.4, 3.5)], doors: doors(0.55, 2, 'dark', 0.8)}},
    {S: S3([5.2, 8.0, 12.45], [7.15, 10.55, 14.1]), e: 15.2, bays: two(2.35, 4.65), lucarnes: [flat(1.65, 0.75)], pipe: 6.75, more: all(cornice(15.2, 0.5, 0), course([4.35]), parted, juliet([2.35, 4.65], 8.0)), g: {windows: [win(3.35, 2.75, 1.45, 3.9)], doors: [...doors(0.6, 1, 'dark', 0.95), ...doors(5.2, 1, 'dark', 0.95)]}},
    {S: S3([5.2, 8.0, 12.3], [7.15, 10.5, 14.05]), e: 15.3, bays: two(2.3, 4.55), lucarnes: [{t: 3.4, w: 1.2}], more: all(cornice(15.3, 0.55, 0), course([4.4]), parted, juliet([2.3, 4.55], 8.0)), g: {paint: [[0.2, 6.8]], col: PAINT, shops: [shop(1.6, 5.2, PAINT, 0.55, 2.75, 1.1)], doors: [...doors(0.55, 1, 'dark', 0.9), ...doors(5.4, 1, 'dark', 0.9)]}},
    {S: S3([5.2, 8.0, 11.5], [7.2, 10.5, 14.0]), e: 15.25, bays: two(2.2, 4.4), lucarnes: [flat(3.3, 1.05, 1.5)], more: all(cornice(15.25, 0.55, 0), course([4.4]), juliet([2.2, 4.4], 8.0), juliet([2.2, 4.4], 11.6)), g: {windows: [win(3.2, 1.6, 1.2, 3.3)], doors: [...doors(0.5, 1, GREY, 1.0), ...doors(4.9, 1, GREY, 1.0)]}},
    {S: S3([5.15, 8.55, 11.95], [7.4, 10.65, 13.85]), e: 16.6, bays: [{t: 1.4}, {t: 3.3}, {t: 5.2, floors: [0, 1], head: 'white'}, {t: 5.2, floors: [2]}], tops: [{m: 6.12, half: [], line: [[4.25, 19.0], [6.12, 20.1]], w: 0.95, y: [16.75, 17.85], at: 5.4, coping: TRIM, hoist: false}],
      more: all(cornice(16.6, 1.5, 0.42), course([14.0], STONE, 0.14, 0.03), course([10.75], STONE, 0.14, 0.03), p => p.box(4.1, 6.12, 18.45, 18.75, 0, 0.25, TRIM)), g: {shops: [shop(0.5, 5.6, TERRA, 0.7, 3.8, 0.6)], paint: [[0, 6.1]], col: 'dark'}},
    {S: S3([5.15, 8.55, 11.95], [7.4, 10.65, 13.85]), e: 16.6, bays: [{t: 1.65, floors: [0, 1], head: 'white'}, {t: 1.65, floors: [2]}, {t: 3.6}, {t: 5.5}], tops: [{m: 0, half: [], line: [[0, 20.1], [2.25, 19.0]], w: 0.95, y: [16.75, 17.85], at: 1.4, coping: TRIM}],
      more: all(cornice(16.6, 1.5, 0.42), course([14.0], STONE, 0.14, 0.03), course([10.75], STONE, 0.14, 0.03), p => p.box(0, 2.4, 18.45, 18.75, 0, 0.25, TRIM)), g: {paint: [[0.2, 6.3]], col: STONE, piers: true, shops: [shop(1.2, 5.4, STONE, 0.6, 3.6, 0.5)]}},
  ]);
}

const SHORT: Head[] = ['flat', 'arch', 'flat'], small = (a: number, z: number): Bay[] => two(a, z, 1.2);
/** Nos. 143-147, three of a kind: a white balcony on the second floor under arched windows with hoods, a round-topped dormer. */
const triplet = (a: number, z: number): Omit<Line, 'g'> => ({S: S3([3.8, 7.0, 10.75], [6.05, 9.4, 12.2]), e: 13.2, slope: tiles(13.2), foot: 3.5, heads: SHORT, bays: small(a, z), lucarnes: [{t: (a + z) / 2, w: 1.35}], more: all(cornice(13.2, 0.4, 0), course([10.4], TRIM, 0.22, 0.14), moulds([a, z], 1.2, 9.4), whiteBalcony((a + z) / 2, 4.3, 6.95), course([3.5], STONE))});

export function buildWeteringschans131Row(_w: number, _d: number, b: BuildingTools) {
  row(b, [[-8.73, 6.62], [-4.55, 9.93], [7.91, 19.64], [13.35, 23.48], [17.78, 27.23], [22.47, 31.24], [27.15, 34.95], [32.03, 38.85]], [
    {S: S3([5.4, 9.3, 12.4], [8.1, 11.2, 14.25]), e: 16.2, foot: 4.6, heads: FLAT, bays: [1.1, 2.7, 4.25].map(t => ({t, w: 1.12})), lucarnes: [flat(2.75)], more: all(cornice(16.2, 1.2, 1.2), course([4.75], STONE), juliet([2.7], 5.2), juliet([2.7], 9.0), juliet([2.7], 12.1)), g: {windows: [win(2.45, 1.2, 1.3, 3.9), win(4.15, 1.2, 1.3, 3.9)], doors: doors(0.4, 1, 'dark', 1.0)}},
    {k: REDFRAME, S: S3([4.85, 8.6, 12.3], [7.4, 11.1, 14.45]), e: 16.0, slope: {eaves: 16.0, roof: 17.3, lean: 0.9}, heads: ARCH, bays: [{t: 1.5, w: 1.4, floors: [0]}, {t: 4.0, w: 1.4, floors: [0]}, {t: 6.7, w: 1.35, floors: [0], head: 'round'}, {t: 9.1, w: 1.35, floors: [0], head: 'round'}, {t: 11.7, w: 1.4, floors: [0]}, {t: 14.2, w: 1.4, floors: [0]},
        ...[1.25, 4.4, 6.35, 9.5, 11.45, 14.65].map((t): Bay => ({t, w: 0.98, floors: [1, 2]})), ...[2.85, 7.9, 13.1].map((t): Bay => ({t, w: 1.3, floors: [2]}))],
      oriels: [2.85, 7.9, 13.1].map(t => ({t, w: 2.0, on: [1], depth: 0.75, white: true})), lucarnes: [{t: 2.85, w: 1.35}, {t: 13.1, w: 1.35}],
      tops: [{m: 7.9, half: [[2.2, 16.2], [1.05, 18.3], [1.2, 18.35], [1.2, 18.85], [0.45, 18.9], [0.4, 19.5], [0.1, 19.75]], w: 1.6, y: [15.75, 17.65], hoist: false}],
      more: all(piers([0.25, 5.35, 10.45, 15.55], 4.6, 17.0, 0.45, 0.16), cornice(16.0, 0.25, 0, 0), course([4.55, 7.95], STONE, 0.16, 0.08)), band: STONE, bandYs: [8.2, 11.8],
      g: {paint: [[0, 15.8]], col: STONE, piers: true, shops: [shop(0.85, 3.4, TERRA, 0.5, 3.4, 0.05), shop(7.15, 8.8, TERRA, 0.5, 3.4, 0.05), shop(10.95, 13.5, TERRA, 0.5, 3.4, 0.05)], windows: [win(9.45, 0.9, 1.0, 3.2)], doors: [...doors(4.0, 1, TERRA, 0.9), ...doors(5.85, 1, TERRA, 0.9), ...doors(14.15, 1, TERRA, 0.9)]}},
    {S: S3([4.2, 8.1, 11.5], [6.5, 10.35, 13.05]), e: 15.7, heads: ['arch', 'flat', 'flat'], bays: [1.3, 3.25, 5.2].map(t => ({t, w: 1.12})), lucarnes: [{t: 3.35, w: 1.35}], pipe: 6.5, more: all(cornice(15.7, 1.95, 0.5), moulds([1.3, 3.25, 5.2], 1.12, 6.5), whiteBalcony(3.25, 1.75, 7.9), p => { for (const t of [1.3, 3.25, 5.2]) p.box(t - 0.68, t + 0.68, 3.35, 4.15, 0, 0.25, TRIM); }), foot: 3.3, g: {shops: [shop(2.8, 5.85, WOOD, 0.4, 2.7, 0.1)], doors: doors(0.65, 1, WOOD, 1.1)}},
    {k: BLACK, S: S3([4.2, 7.2, 11.15], [6.4, 9.95, 12.55]), e: 13.5, slope: tiles(13.5), foot: 3.9, heads: SHORT, bays: small(1.65, 4.05), lucarnes: [{t: 2.85, w: 1.35}], more: all(cornice(13.5, 0.4, 0), course([10.75], TRIM, 0.24, 0.14), moulds([1.65, 4.05], 1.2, 9.95), whiteBalcony(2.85, 4.6, 7.15), course([3.9], STONE)), g: {piers: true, shops: [shop(0.75, 3.2, PAINT, 0.9, 2.8, 0.05)], doors: doors(3.6, 1, PAINT, 1.05)}},
    {...triplet(2.15, 4.4), g: {paint: [[0, 6.1]], col: 'dark', shops: [shop(0.6, 5.6, 'dark', 0.6, 2.7, 0.5)]}},
    {...triplet(1.95, 4.2), pipe: 5.95, g: {shops: [shop(0.35, 2.85, 'dark', 0.8, 2.75, 0.3)], doors: doors(3.55, 2, WOOD, 0.95)}},
    {...triplet(2.45, 4.7), g: {shops: [shop(1.05, 6.0, WOOD, 0.6, 2.7, 0.5)]}},
  ]);
}

export const WETERINGSCHANS: Record<string, (w: number, d: number, b: BuildingTools) => void> = {
  'wet-113-129': buildWeteringschans113Row, 'wet-131-147': buildWeteringschans131Row,
};
