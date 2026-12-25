/**
 * Sarphatistraat. Nos. 167-213 (1909-1910) are one design set down two dozen times, mirrored house by house: a pair of tall windows with
 * balconies, a narrow stair bay that rises as a tower over a round-arched pair of doors; twice a broader pair with a brick gable between
 * them. Nos. 25-41, 38-40 and 56-68 are town houses of 1870-1935 on high basements, one line each.
 *
 * Sizes were read off rectified panoramas of 2021-12 to 2025-06 (Gemeente Amsterdam, CC BY 4.0). No. 58 stands behind a tree on all of
 * them from the first floor up: its top storey and cornice follow no. 56. A tram stop hides the ground floor of nos. 62-68.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {archRing, balcony, railing, type Col, type Look, type Pen, type Pt, type Slope} from './amsterdam-1900/pieces';
import type {Floor} from './clercq-84-builder';
import {BAND, BRICK, doors, front as anyFront, PAINT, shop, STONE, TERRA, TILE, TRIM, win, WOOD, type Bay, type Front, type Head, type Top} from './amsterdam-1910-row';
import {all, basement, cornice, course, juliet, lids, moulds, piers, surrounds, whiteBalcony, type Piece} from './amsterdam-1870-row';

const roof = (e: number, up = 0.35, lean = 1.3): Slope => ({eaves: e, roof: e + up, lean});
const S3 = (s: number[], h: number[], drop = 0.1): Floor[] => h.map((head, i) => ({sill: s[i], head, floor: s[i] - drop}));

/* 1909-1910. */
const ROW: Look = {...BRICK, arch: 'sandstone', roof: TERRA}, DARKROW: Look = {...ROW, wall: 'greyBrick'}, W0 = 6.46;
const TALL = S3([4.75, 8.05, 11.45], [7.05, 10.4, 13.7], 0.45), BLOCKS: Head[] = ['blocks', 'blocks', 'blocks'], YELLOW = [3.05, 4.95, 6.6, 7.25, 9.6, 10.6, 11.4, 13.1, 13.95];
/** The white eaves of a tower, on brackets, with the iron hoist beam under it. */
const crown = (a: number, z: number, y: number, hook?: number): Piece => p => {
  p.run([[0, y - 0.1], [0.45, y - 0.05], [0.5, y + 0.12], [0, y + 0.16]], a, z, TRIM);
  const n = Math.max(2, Math.round((z - a) / 0.55)); for (let i = 0; i < n; i++) { const t = a + (z - a) * (i + 0.5) / n; p.box(t - 0.05, t + 0.05, y - 0.32, y - 0.06, 0, 0.36, TRIM); }
  if (hook) p.box(hook - 0.05, hook + 0.05, y - 0.62, y - 0.48, 0, 0.95, 'green');
};
/** The stone foot of the ground storey under the windows. */
const foot = (a: number, z: number): Piece => p => p.box(a, z, 0, 1.2, 0, 0.05, STONE);
/** One house: windows left and stair right, or the other way round. */
interface House {flip?: boolean; k?: Look; grid?: boolean; pipe?: boolean; dormer?: boolean}
function house(b: BuildingTools, a: P2, z: P2, h: House) {
  const t = (x: number) => h.flip ? W0 - x : x, span = (x: number, y: number): Pt => h.flip ? [W0 - y, W0 - x] : [x, y], [x0, x1] = span(3.5, W0), [f0, f1] = span(0, 3.75), g = h.grid;
  anyFront(b, a, z, {k: h.k ?? ROW, S: TALL, slope: {eaves: 15.0, roof: 16.0, lean: 1.2}, heads: BLOCKS, band: TILE, bandYs: YELLOW, gutter: 'blocks',
    bays: [{t: t(1.1), w: 1.22, grid: g}, {t: t(2.62), w: 1.22, door: 0, floors: [0, 1], wide: 1.95}, {t: t(2.62), w: 1.22, floors: [2], grid: g}, {t: t(5.0), w: 1.2, low: 0.62, raise: 0.08}],
    tops: [{m: t(5), half: [], line: [[x0, 17.45], [x1, 17.45]], w: 1.2, y: [14.9, 16.4], n: 2, at: t(5.0), hoist: false, coping: TRIM}], lucarnes: h.dormer === false ? [] : [{t: t(1.95), w: 0.65, flat: true, h: 0.75}], arches: [t(5.0)], pipe: h.pipe === false ? undefined : t(0.12),
    more: all(crown(x0, x1, 17.45, t(5.0)), foot(f0, f1)),
    g: {street: 'Sarphatistraat', windows: [win(t(1.1), 1.22, 1.35, 3.65), win(t(2.62), 1.22, 1.35, 3.65)], doors: doors(t(5.0) - 0.76, 2, WOOD, 0.72)}});
}
/** The pair under one gable: tall windows to both sides, between them the two stairs in a block that stands forward. `P` the wall's foot at both ends of the windows, of the block, and of the other windows. */
function pair(b: BuildingTools, P: [P2, P2, P2, P2, P2, P2], k: Look = ROW) {
  const side = (a: P2, z: P2, W: number, flip: boolean) => { const t = (x: number) => flip ? W - x : x, line: Pt[] = [[0, 15.5], [1.2, 15.5], [2.15, 17.35], [W, 17.35]];
    anyFront(b, a, z, {k, S: TALL, slope: roof(15.2, 0.9, 1.2), heads: BLOCKS, band: TILE, bandYs: YELLOW, gutter: 'coping', bays: [{t: t(1.1), w: 1.22}, {t: t(2.65), w: 1.22, door: 0, floors: [0, 1], wide: 1.95}, {t: t(2.65), w: 1.22, floors: [2]}],
      tops: [{m: t(2.65), half: [], line: flip ? line.map(([x, y]): Pt => [W - x, y]).reverse() : line, w: 1.2, n: 2, y: [14.6, 16.1], at: t(2.65), hoist: false}], pipe: t(0.12), more: all(foot(0, W), p => p.box(t(2.65) - 0.05, t(2.65) + 0.05, 16.75, 16.9, 0, 0.95, 'green')),
      g: {street: 'Sarphatistraat', windows: [win(t(1.1), 1.22, 1.35, 3.65), win(t(2.65), 1.22, 1.35, 3.65)]}}); };
  side(P[0], P[1], 3.92, false); side(P[4], P[5], 3.7, true);
  const L = Math.hypot(P[3][0] - P[2][0], P[3][1] - P[2][1]), ts = [1.3, L - 1.3];
  anyFront(b, P[2], P[3], {k, S: S3([4.95, 8.35, 11.9], [6.65, 10.1, 13.6]), slope: roof(15.3, 0.1, 0.3), heads: BLOCKS, band: TILE, bandYs: YELLOW, gutter: 'coping', bays: ts.map(t => ({t, w: 1.3})), arches: ts,
    more: all(crown(0, L, 15.3), p => p.box(-0.4, L + 0.4, 15.2, 17.35, -1.2, -0.76, k.wall)), g: {street: 'Sarphatistraat', doors: ts.flatMap(t => doors(t - 0.76, 2, WOOD, 0.72))}});
}
const run = (b: BuildingTools, P: P2[], list: House[]) => list.forEach((h, i) => house(b, P[i], P[i + 1], h));

export function buildSarphatistraat167Row(_w: number, _d: number, b: BuildingTools) {
  run(b, [[-0.95, 7.45], [5.19, 5.42], [11.33, 3.4], [17.46, 1.37], [23.6, -0.65], [29.74, -2.68], [35.88, -4.7], [42.01, -6.73], [48.15, -8.75]],
    [{grid: true}, {flip: true}, {}, {flip: true}, {}, {flip: true}, {k: DARKROW}, {k: DARKROW, flip: true, grid: true}]);
}
export function buildSarphatistraat183Row(_w: number, _d: number, b: BuildingTools) {
  pair(b, [[-2.56, 4.68], [1.17, 3.45], [1.42, 4.19], [6.45, 2.53], [6.2, 1.79], [9.72, 0.63]]);
  // no. 187, in the middle: a restaurant under a shallow arch
  anyFront(b, [9.72, 0.63], [15.86, -1.4], {k: ROW, S: [...S3([4.75, 8.05, 11.45], [7.05, 10.4, 13.7], 0.45), {sill: 14.75, head: 16.4, floor: 14.7}], slope: {eaves: 17.6, roof: 19.6, lean: 2.4}, heads: [...BLOCKS, 'blocks'], band: TILE, bandYs: YELLOW, gutter: 'coping', pipe: 0.12,
    bays: [{t: 1.1, w: 1.22, grid: true}, {t: 2.62, w: 1.22, floors: [0, 3], grid: true}, {t: 2.62, w: 1.22, door: 1, floors: [1, 2], wide: 1.95}, {t: 5.0, w: 1.2, low: 0.4}], more: all(crown(0, W0, 17.6, 5.1), p => archRing(p, {t: 3.2, w: 3.0, sill: 1, spring: 2.95, crown: 3.5}, STONE, {th: 0.22})),
    g: {street: 'Sarphatistraat', shops: [shop(1.75, 4.65, 'dark', 0.5, 2.9, 0.05)], doors: [...doors(0.25, 1, 'dark', 0.95), ...doors(5.1, 1, 'dark', 0.95)]}});
  pair(b, [[15.86, -1.4], [19.64, -2.65], [19.89, -1.9], [24.92, -3.55], [24.67, -4.3], [28.13, -5.45]], DARKROW);
  run(b, [[28.13, -5.45], [34.27, -7.47], [40.41, -9.5], [46.54, -11.52]], [{}, {flip: true}, {}]);
}
export function buildSarphatistraat199Row(_w: number, _d: number, b: BuildingTools) {
  run(b, [[-0.95, 7.45], [5.19, 5.42], [11.33, 3.4], [17.47, 1.37], [23.6, -0.66]], [{flip: true}, {k: DARKROW}, {k: DARKROW, flip: true}, {}]);
  run(b, [[23.6, -0.66], [29.73, -2.68]], [{flip: true}]);
  pair(b, [[29.73, -2.68], [33.4, -3.89], [33.65, -3.11], [38.69, -4.77], [38.43, -5.55], [42.01, -6.72]], DARKROW);
  // no. 213, the taller house on the corner
  anyFront(b, [42.01, -6.72], [48.9, -8.98], {k: ROW, S: [...S3([4.75, 8.05, 11.45], [7.05, 10.5, 14.0], 0.45), {sill: 14.95, head: 16.5, floor: 14.9}], slope: roof(18.2, 0.5, 1.2), heads: [...BLOCKS, 'blocks'], band: TILE, bandYs: YELLOW, gutter: 'coping', pipe: 0.3, arches: [1.1],
    bays: [{t: 1.1, w: 1.2, low: 0.55}, {t: 3.8, w: 1.22, grid: true}, {t: 5.35, w: 1.22, grid: true}], more: all(crown(0, 7.25, 18.2, 1.0), foot(2.5, 7.25), p => { for (const y of [4.35, 8.0]) balcony(p, {...BRICK, sill: STONE}, {t: 4.6, w: 3.5, top: y, corbel: 'bracket', gap: 0.2}); }),
    g: {street: 'Sarphatistraat', windows: [win(3.8, 1.22, 1.35, 3.65), win(5.35, 1.22, 1.35, 3.65)], doors: doors(0.34, 2, WOOD, 0.72)}});
}

/* The town houses. */
type Line = Omit<Front, 'S' | 'slope'> & {S: Floor[]; e: number; slope?: Slope};
const ORANGE: Look = {...BRICK, wall: 'sandstone', arch: 'sandstone'}, BROWN: Look = {...BRICK, arch: 'brick'}, DARK: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, BLACK: Look = {...BRICK, wall: BAND, arch: BAND}, PAINTED: Look = {...BRICK, wall: PAINT, arch: PAINT, frame: TERRA, sash: TERRA, sill: TRIM};
const row = (b: BuildingTools, P: P2[], list: Line[]) => list.forEach(({e, ...o}, i) => anyFront(b, P[i], P[i + 1], {k: BROWN, band: null, heads: ['flat', 'flat', 'flat'], gutter: 'coping', slope: roof(e), ...o, g: {street: 'Sarphatistraat', ...o.g}}));
const at = (ts: number[], w: number, floors?: number[]): Bay[] => ts.map(t => ({t, w, ...(floors ? {floors} : {})}));
const flat = (t: number, h = 1.35, w = 1.4) => ({t, w, h, flat: true});
/** The stone or painted base, open where the doors stand (their left and right edge). */
const plinth = (y: number, c: Col, ...gaps: number[]): Piece => (p, W) => { const e = [0, ...gaps, W]; for (let i = 0; i < e.length; i += 2) if (e[i + 1] - e[i] > 0.05) p.box(e[i], e[i + 1], 0, y, 0, 0.04, c); };
/** Nos. 39 and 41, twins between white quoins: white window surrounds with a lid, a white balcony, a deep cornice. */
const twin = (door: number, wins: number[], ts: number[]): Omit<Line, 'g'> & {g: Front['g']} => ({e: 14.3, S: S3([5.45, 9.75], [8.05, 11.5]), foot: 4.7, doorTop: 3.6, bays: at(ts, 1.12), broad: [2.8],
  more: all(cornice(14.3, 1.5, 2.2), piers([0.3], 1.4, 13.0, 0.5, 0.14, TRIM), course([4.45, 8.95], TRIM, 0.2, 0.14), surrounds(ts, {sill: 5.45, head: 8.05}, 1.12), lids(ts, 8.1, 1.12), whiteBalcony(ts[1], 2.2, 5.15), plinth(1.4, STONE, door - 0.6, door + 0.6), basement(wins, 1.0, 0.35, 1.05)),
  g: {windows: wins.map(t => win(t, 1.05, 1.8, 3.75)), doors: doors(door - 0.55, 1, 'dark', 1.1)}});

export function buildSarphatistraat25Row(_w: number, _d: number, b: BuildingTools) {
  const three = [1.05, 3.2, 5.35];
  const orange = {e: 15.3, S: S3([6.45, 10.65], [9.2, 12.9]), foot: 5.55, doorTop: 4.75, bays: at(three, 1.35)};
  row(b, [[-0.67, 8.28], [6.09, 6.03], [12.84, 3.81], [19.47, 1.49], [26.09, -0.8], [39.43, -5.07], [46.55, -7.5], [52.69, -9.61], [59.33, -11.82]], [
    {k: DARK, e: 15.9, S: S3([6.6, 10.45, 13.75], [9.2, 12.5, 14.45]), foot: 6.0, doorTop: 4.9, heads: ['blocks', 'blocks', 'flat'], bays: [...at([1.1, 3.35, 5.55], 1.3, [0, 1]), ...at([1.0, 5.7], 1.2, [2])], tops: [{m: 3.4, half: [[2.0, 16.1], [1.4, 16.35], [1.05, 17.1], [0.5, 17.45]], w: 1.2, y: [14.0, 15.65], round: true}],
      more: all(course([5.95, 13.35], 'greyBrick', 0.18, 0.12), whiteBalcony(3.35, 2.5, 6.35), plinth(2.35, PAINT, 4.63, 6.29), basement([1.15, 3.35]), p => archRing(p, {t: 5.45, w: 1.7, sill: 3, spring: 4.5, crown: 5.3}, 'greyBrick', {th: 0.24})), g: {windows: [win(1.1, 1.3, 2.5, 5.1), win(3.35, 1.3, 2.5, 5.1)], doors: doors(4.68, 2, WOOD, 0.74)}},
    {k: ORANGE, e: 14.1, S: S3([6.0, 9.5], [8.3, 11.85]), foot: 5.2, doorTop: 4.6, slope: roof(14.1, 0.9, 1.4), bays: at([1.35, 3.65, 5.55], 1.15), lucarnes: [flat(3.6, 1.4)], more: all(cornice(14.1, 0.9, 0), piers([0.35, 6.7], 5.4, 13.0, 0.55, 0.06, TRIM), course([5.3, 12.6], TRIM, 0.24, 0.12), lids([3.65], 8.35, 1.15), juliet([3.65], 5.75), basement([3.6, 5.5])),
      g: {paint: [[0, 7.1]], col: STONE, windows: [win(3.65, 1.1, 2.4, 4.5), win(5.55, 1.1, 2.4, 4.5)], doors: doors(0.8, 1, 'dark', 1.4)}},
    {k: ORANGE, ...orange, bays: [...at([1.05, 5.35], 1.35), {t: 3.2, w: 1.35, door: 0, floors: [0], wide: 2.45}, {t: 3.2, w: 1.35, floors: [1]}], S: [{sill: 6.45, head: 9.2, floor: 5.85}, {sill: 10.65, head: 12.9, floor: 10.5}], lucarnes: [flat(3.15, 1.3, 1.5)], more: all(cornice(15.3, 1.6, 0.3), course([5.45, 9.9], TRIM, 0.14, 0.1), plinth(2.1, STONE, 0.25, 1.83), basement([3.2, 5.35])), g: {windows: [win(3.2, 1.35, 2.2, 4.9), win(5.35, 1.35, 2.2, 4.9)], doors: doors(0.3, 2, 'dark', 0.7)}},
    {k: ORANGE, ...orange, oriels: [{t: 3.25, w: 2.8, on: [0], depth: 0.8, white: true}], bays: [...at([1.05, 5.35], 1.35), ...at([3.2], 1.35, [1])], pipe: 6.85, lucarnes: [flat(3.15, 1.3, 1.5)], more: all(cornice(15.3, 1.6, 0.3), course([5.45, 9.9], TRIM, 0.14, 0.1), plinth(2.1, STONE, 0.40, 1.75), basement([3.2, 5.35])), g: {windows: [win(3.2, 1.35, 2.2, 4.9), win(5.35, 1.35, 2.2, 4.9)], doors: doors(0.45, 1, 'dark', 1.25)}},
    {e: 16.0, k: {...BROWN, roof: 'sandstone'}, S: S3([6.85, 10.95, 14.85], [9.2, 13.25, 15.65]), foot: 5.0, doorTop: 3.75, slope: roof(16.0, 2.0, 2.3), bays: [...at([1.2, 3.45, 5.65, 7.9, 10.1, 12.3], 1.35, [0, 1]), ...at([0, 1, 2, 3, 4, 5, 6, 7].map(i => 2.95 + i * 1.13), 0.95, [2])],
      more: all(course([15.95], TRIM, 0.3, 0.7), p => { p.box(0.1, 13.9, 5.6, 6.1, 0, 0.9, TRIM); railing(p, BRICK, 0.15, 13.85, 6.1, 0.95, 0.86, 0.25); p.box(2.3, 11.6, 14.6, 14.78, 0, 0.12, TRIM); p.box(1.6, 12.3, 16.3, 16.7, -0.6, 0.35, TRIM); }, basement([4.9, 6.2, 7.6], 0.7, 0.4, 0.95)),
      g: {paint: [[0, 14]], col: TRIM, windows: [2.8, 4.4, 6.0, 7.6, 9.2].map(t => win(t, 1.1, 2.6, 4.45)), doors: doors(10.8, 1, WOOD, 1.8)}},
    {e: 13.7, S: S3([6.0, 9.5], [8.4, 11.6]), foot: 5.0, doorTop: 4.65, bays: [{t: 5.65, w: 1.3}, ...at([2.35], 1.3, [1]), ...at([0.95, 3.8], 0.65, [1])], oriels: [{t: 2.35, w: 3.3, on: [0], depth: 0.85, white: true}], lucarnes: [{t: 3.5, w: 1.35}], pipe: 7.3, more: all(cornice(13.7, 0.5, 0.35), plinth(1.9, STONE, 4.95, 6.83), basement([1.3, 3.5])), g: {windows: [win(1.3, 1.3, 2.15, 4.4), win(3.5, 1.3, 2.15, 4.4)], doors: doors(5.0, 2, 'dark', 0.85)}},
    twin(1.35, [3.35, 5.3], [1.35, 3.35, 5.3]), twin(5.5, [1.35, 3.35], [1.35, 3.35, 5.35]),
  ]);
}

export function buildSarphatistraat38Row(_w: number, _d: number, b: BuildingTools) {
  const S = S3([5.3, 8.95], [7.75, 11.15]), shared = {k: PAINTED, e: 13.1, S, foot: 4.4, doorTop: 3.75, slope: roof(13.1, 0.4)};
  const base = (W: number, d: number): Piece => all(cornice(13.1, 0.75, 0), course([4.45, 8.3], TRIM, 0.18, 0.14), piers([0.25, W - 0.25], 4.6, 12.3, 0.4, 0.06, TRIM), plinth(0.85, 'concrete', d, d + 1.1));
  row(b, [[7.17, -7.02], [1.23, -5.02], [-4.66, -3.01]], [
    {...shared, bays: [...at([1.45, 5.4], 1.12), {t: 3.4, w: 1.12, door: 0, floors: [0], wide: 2.3}, {t: 3.4, w: 1.12, floors: [1]}], S: [{...S[0], floor: 4.65}, S[1]], more: base(6.27, 1.0), g: {col: PAINT, windows: [win(3.4, 1.1, 1.2, 3.75), win(5.4, 1.1, 1.2, 3.75)], doors: doors(1.05, 1, TERRA, 1.0)}},
    {...shared, bays: at([1.2, 3.2, 5.2], 1.12), lucarnes: [flat(1.2, 1.9, 1.6)], more: all(base(6.2, 0.7), p => balcony(p, {...BRICK, sill: STONE}, {t: 4.3, w: 3.6, top: 4.65, corbel: 'bracket', gap: 0.2})), g: {windows: [win(3.2, 1.1, 1.2, 3.75), win(5.2, 1.1, 1.2, 3.75)], doors: doors(0.75, 1, TERRA, 1.0)}},
  ]);
}

export function buildSarphatistraat56Row(_w: number, _d: number, b: BuildingTools) {
  const a = [1.85, 4.2, 6.6], five = [1.85, 4.05, 6.2, 8.35, 10.55], z = [1.65, 3.75, 5.85], curl = (line: Pt[], at: number, y: [number, number]): Top => ({m: at, half: [], line, w: 1.1, y, at, hoist: false, coping: TRIM});
  row(b, [[48.51, -21.96], [40.88, -19.41], [29.61, -15.63], [15.41, -10.81], [7.99, -8.43], [1.59, -6.32], [-5.0, -4.14]], [
    {k: DARK, e: 14.1, S: S3([5.15, 9.2], [7.8, 11.45]), foot: 4.4, bays: at(a, 1.3), lucarnes: [{t: 4.15, w: 1.6}], more: all(cornice(14.1, 1.4, 0.85), surrounds(a, {sill: 5.15, head: 7.8}, 1.3), surrounds(a, {sill: 9.2, head: 11.45}, 1.3), lids(a, 7.85, 1.3, true), lids(a, 11.5, 1.3), whiteBalcony(4.15, 2.3, 5.0), course([4.35, 8.95], TRIM, 0.16, 0.12)), g: {paint: [[0, 8]], col: STONE, windows: [win(1.75, 1.2, 1.2, 3.5), win(4.0, 1.2, 1.2, 3.5)], doors: doors(5.75, 1, TERRA, 1.3)}},
    {k: BLACK, e: 16.1, S: S3([6.95, 11.0], [9.55, 13.1]), foot: 6.6, heads: ['arch', 'arch'], bays: at(five, 1.22), lucarnes: [{t: 6.2, w: 1.7}], more: all(cornice(16.1, 1.9, 0.6), piers([0.45, 11.45], 6.7, 14.3, 0.65, 0.2, TRIM), surrounds(five, {sill: 6.95, head: 9.7}, 1.3), surrounds(five, {sill: 11.0, head: 13.25}, 1.3), moulds(five, 1.3, 9.6), moulds(five, 1.3, 13.15), lids([1.85, 4.05, 8.35, 10.55], 10.1, 1.1, true), course([6.65, 10.75], TRIM, 0.18, 0.16), whiteBalcony(6.2, 2.5, 6.8), juliet([6.2], 10.95, 2.3),
        p => p.slab([[4.7, 16.1], [7.7, 16.1], [6.2, 17.0]], 0, 0.6, TRIM), p => archRing(p, {t: 6.2, w: 1.7, sill: 3, spring: 4.6, crown: 5.45}, TRIM, {th: 0.22}), plinth(2.4, TRIM, 5.50, 6.90), basement([1.85, 4.05, 8.35], 1.2, 0.4, 1.8)), doorTop: 4.6, g: {paint: [[0, 11.9]], col: STONE, windows: [1.85, 4.05, 8.35, 10.55].map(t => ({t, w: 1.2, sill: 2.75, head: 5.1})), doors: doors(5.55, 1, WOOD, 1.3)}},
    {e: 13.2, S: S3([5.95, 9.55], [8.35, 11.75]), foot: 5.2, doorTop: 4.6, bays: [...at([1.9, 4.05, 6.25, 9.2, 11.35, 13.55], 1.32)], tops: [curl([[0.4, 14.3], [1.7, 14.9], [2.7, 15.9], [2.75, 17.0], [5.35, 17.0], [5.4, 15.9], [6.4, 14.9], [7.65, 14.3]], 4.05, [12.6, 14.1]), curl([[7.8, 14.4], [9.3, 14.9], [10.0, 16.2], [10.1, 16.9], [11.35, 17.25], [12.6, 16.9], [12.7, 16.2], [13.4, 14.9], [14.95, 14.4]], 11.35, [13.95, 15.5])], pipe: 7.72,
      more: all(p => { // the white plaster shoulders of both attic fronts
          for (const q of [[[0.45, 13.25], [2.7, 13.25], [2.7, 15.8], [1.7, 14.8], [0.45, 14.2]], [[5.4, 13.25], [7.6, 13.25], [7.6, 14.2], [6.4, 14.8], [5.4, 15.8]], [[7.85, 13.25], [10.0, 13.25], [10.0, 16.1], [9.3, 14.8], [7.85, 14.3]], [[12.7, 13.25], [14.9, 13.25], [14.9, 14.3], [13.4, 14.8], [12.7, 16.1]]] as Pt[][]) p.face(q, [], 0.03, TRIM);
          for (const t of [2.75, 5.35, 10.05, 12.65]) p.box(t - 0.16, t + 0.16, 13.2, 16.95, 0, 0.12, TRIM); p.box(7.8, 15.1, 12.3, 12.95, 0, 0.12, TRIM); }, course([13.0], TRIM, 0.22, 0.4, [0, 3.35]), course([13.0], TRIM, 0.22, 0.4, [4.75, 15]), course([5.3], STONE, 0.14, 0.08), course([9.0], 'greyBrick', 0.2, 0.06, [0, 7.7]), whiteBalcony(4.0, 2.7, 5.65), whiteBalcony(11.5, 2.7, 5.55), surrounds([11.35], {sill: 5.95, head: 8.4}, 1.32), moulds([11.35], 1.5, 8.5), plinth(2.3, 'concrete', 5.6, 6.9)),
      g: {windows: [1.9, 4.05, 9.2, 11.35, 13.55].map(t => win(t, 1.3, 2.4, 4.55)), doors: doors(5.65, 1, 'dark', 1.2)}},
    {k: BLACK, e: 16.4, S: S3([6.3, 10.0, 13.05], [8.85, 12.2, 15.0]), foot: 5.0, doorTop: 4.75, slope: roof(16.4, 1.5, 0.9), bays: [...at([1.65, 5.85], 1.45), {t: 3.75, w: 1.45, door: 0, floors: [0], wide: 2.0}, ...at([3.75], 1.45, [1, 2])], lucarnes: [flat(1.75, 1.0, 1.0), flat(5.8, 1.0, 1.0)], more: all(cornice(16.4, 0.75, 0), plinth(2.1, 'concrete', 5.10, 6.60)), g: {windows: [win(z[0], 1.45, 2.2, 4.75), win(z[1], 1.45, 2.2, 4.75)], doors: doors(5.15, 1, 'dark', 1.4)}},
    {k: BLACK, e: 14.6, S: S3([6.4, 10.0], [8.75, 12.25]), foot: 5.4, doorTop: 5.0, bays: [...at([1.3, 5.5], 1.3), {t: 3.4, w: 1.3, door: 0, floors: [0], wide: 1.9}, ...at([3.4], 1.3, [1])], lucarnes: [flat(3.4)], more: all(cornice(14.6, 0.9, 0), course([6.15], BAND, 0.14, 0.08), plinth(2.2, BAND, 4.85, 6.20), basement([1.3, 3.4], 1.2)), g: {windows: [win(1.3, 1.3, 2.5, 5.0), win(3.4, 1.3, 2.5, 5.0)], doors: doors(4.9, 1, 'dark', 1.25)}},
    {e: 14.1, S: S3([6.3, 10.0], [8.9, 12.2]), foot: 5.4, doorTop: 4.95, bays: at([1.3, 3.45, 5.65], 1.32), lucarnes: [flat(2.25, 1.05, 1.35), flat(5.75, 1.6, 1.5)], more: all(cornice(14.1, 0.95, 0), plinth(1.1, STONE, 5.00, 6.25), basement([1.35, 3.45], 1.2, 0.35, 1.25)), g: {windows: [win(1.3, 1.32, 2.4, 5.0), win(3.45, 1.32, 2.4, 5.0)], doors: doors(5.05, 1, 'dark', 1.15)}},
  ]);
}

export const SARPHATISTRAAT: Record<string, (w: number, d: number, b: BuildingTools) => void> = {
  'sar-25-41': buildSarphatistraat25Row, 'sar-38-40': buildSarphatistraat38Row, 'sar-56-68': buildSarphatistraat56Row,
  'sar-167-181': buildSarphatistraat167Row, 'sar-183-197': buildSarphatistraat183Row, 'sar-199-213': buildSarphatistraat199Row,
};
