/**
 * Spaarndammerstraat, its houses of 1882 to 1942: one line per house in the words of amsterdam-1910-row.ts and amsterdam-1870-row.ts. Nos. 632-760
 * are one front of 1913 seven times under two tops, nos. 794-846 one of 1914 with a white plastered top floor, nos. 34-50 one of 1912 five times,
 * and nos. 99-111 one bay of 1932 eight times.
 *
 * Sizes were read off rectified panoramas of 2019-01 to 2022-12 (Gemeente Amsterdam, CC BY 4.0). A truck hid the ground floor of no. 660: it follows
 * no. 676. Trees hide most of nos. 23-25 and the left of nos. 99-111, which follow the bays that show.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {archRing, rect, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {BAND, BRICK, doors, GREY, PAINT, shop, STONE, TERRA, TRIM, win, WOOD, type Bay, type Head, type Top} from './amsterdam-1910-row';
import {all, at, balustrade, basement, cornice, course, juliet, loose, piers, portal, storeys, stripes, surrounds, type Line, type Piece} from './amsterdam-1870-row';
import type {Floor} from './clercq-84-builder';

const STREET = 'Spaarndammerstraat', BROWN: Look = {...BRICK, arch: 'brick'}, BLACK: Look = {...BRICK, wall: BAND, arch: BAND}, RED: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, MAROON: Look = {...BRICK, wall: 'sandstone', arch: 'sandstone'};
const tiled = (k: Look): Look => ({...k, roof: TERRA}), FLAT: Head[] = ['flat', 'flat', 'flat'], BLOCKS: Head[] = ['blocks', 'blocks', 'blocks'], ARCH: Head[] = ['arch', 'arch', 'flat'];
const roof = (e: number, up = 1.3, lean = 1.4): Slope => ({eaves: e, roof: e + up, lean});
const floors = (...f: [number, number, number][]): Floor[] => f.map(([sill, head, floor]) => ({sill, head, floor}));
/** Two windows side by side as one broad one. */
const duo = (t: number, w: number, o: Partial<Bay> = {}): Bay[] => [-1, 1].map(s => ({t: t + s * w / 4, w: w / 2 - 0.03, ...o}));

/* Nos. 632-760 (1911-1913): narrow stair windows in the middle, a balcony at either end. */
const L1 = floors([4.35, 6.35, 3.75], [7.35, 9.35, 6.75], [10.4, 12.35, 9.8]), MID = 4.6, LIGHT: Partial<Look> = {iron: TRIM};
const tower = (m: number): Partial<Line> => ({tops: [{m, half: [[1.55, 14.2], [1.55, 15.5], [0.2, 16.2], [0.2, 16.4]], w: 0.62, at: m - 0.6, also: [[m + 0.6, 0.62]], y: [13.55, 15.05], coping: STONE, hoist: false}]});
const homes: Line['g'] = {windows: [win(0.95, 0.95, 0.75, 2.9), win(2.35, 0.9, 0.75, 2.9), win(6.9, 0.95, 0.75, 2.9), win(8.3, 0.95, 0.75, 2.9)], doors: doors(3.5, 2, 'dark', 1.06)};
const flat632 = (k: Look, o: Partial<Line> = {}, head: Head = 'blocks'): Line => ({k: tiled(k), S: L1, e: 13.7, slope: roof(13.7), foot: 3.5, doorTop: 2.9, heads: [head, head, head], gutter: 'coping', more: all(cornice(13.7, 0.34, 0), p => archRing(p, {t: MID, w: 2.3, sill: 2, spring: 2.95, crown: 3.35}, k.arch, {th: 0.22})),
  bays: [{t: 0.9, w: 0.95, door: 0}, {t: 2.35, w: 0.95}, {t: MID, pair: 0.6, w: 0.6, head}, {t: 6.85, w: 0.95}, {t: 8.3, w: 0.95, door: 0}], g: homes, ...o});
const lucarne: Partial<Line> = {lucarnes: [{t: MID, w: 1.4}]};
export function buildSpaarndammer760Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[-9.14, -1.54], [-3.31, 10.52]], [[-3.31, 10.52], [0.68, 18.78]], [[0.68, 18.78], [4.68, 27.08]], [[4.68, 27.08], [8.70, 35.40]], [[8.70, 35.40], [12.75, 43.78]], [[12.75, 43.78], [16.79, 52.14]], [[16.79, 52.14], [20.79, 60.43]], [[20.79, 60.43], [24.81, 68.74]], [[24.81, 68.74], [29.38, 78.22]]], [
    flat632(BROWN, {...tower(6.75), lucarnes: [{t: 2.6, w: 1.25}, {t: 11.0, w: 1.25}], heads: FLAT, gutter: 'arcade', more: cornice(13.7, 0.34, 0), bays: [{t: 1.0, w: 1.1}, {t: 2.6, w: 1.1, door: 0}, {t: 4.2, w: 1.1}, {t: 6.75, pair: 0.65, w: 0.66}, {t: 9.2, w: 1.1}, {t: 11.0, w: 1.1, door: 0}, {t: 12.5, w: 1.1}],
      g: {paint: [[0, 4.9]], col: PAINT, piers: true, shops: [shop(0.5, 4.7, TRIM, 0.4, 2.9, 0.5), shop(8.5, 13.0, TRIM, 0.4, 2.9, 0.5)], doors: doors(5.5, 2, 'dark', 1.2)}}),
    flat632({...BROWN, ...LIGHT}, {...tower(MID), gutter: 'arcade'}, 'lintel'), flat632({...BROWN, ...LIGHT}, lucarne),
    flat632({...BROWN, ...LIGHT}, {...tower(MID), g: {paint: [[0, 9.25]], col: PAINT, shops: [shop(0.35, 2.9, PAINT, 0.4, 2.8, 0.4), shop(6.3, 8.9, PAINT, 0.4, 2.8, 0.4)], doors: doors(3.5, 2, 'dark', 1.06)}}),
    flat632(BROWN, lucarne), flat632(MAROON, tower(MID)), flat632(MAROON, lucarne), flat632({...MAROON, ...LIGHT}, tower(MID)),
    {k: RED, S: floors([5.2, 7.1, 4.5], [8.3, 10.2, 7.8], [11.3, 13.2, 11.2]), e: 14.2, slope: roof(14.2), foot: 4.1, heads: ['lintel', 'lintel', 'lintel'], bays: [{t: 1.05, w: 1.2}, {t: 9.45, w: 1.2}, {t: 4.0, w: 1.6, floors: [2], door: 2, wide: 2.3}, {t: 6.6, w: 1.6, floors: [2], door: 2, wide: 2.3}], oriels: [{t: 5.3, w: 5.3, on: [0, 1], depth: 0.8, white: true, up: 11.1}],
      tops: [{m: 5.3, half: [[2.5, 14.3], [2.5, 16.4], [2.45, 16.5]], w: 1.0, at: 4.4, also: [[6.2, 1.0]], y: [14.4, 15.6], coping: STONE, hoist: false}], more: cornice(14.2, 0.4, 0),
      g: {shops: [shop(1.4, 4.6, PAINT, 0.5, 3.1, 0.6), shop(5.2, 7.8, PAINT, 0.7, 3.1, 0.6)], doors: [...doors(8.1, 1, 'dark', 0.8), ...doors(9.3, 1, 'dark', 0.8)]}, doorTop: 3.1},
  ]);
}

/* Nos. 794-846 (1914): the top floor plastered white, round windows under steep white-edged gables. */
const L2 = floors([3.85, 5.8, 3.4], [6.9, 8.85, 6.55], [10.0, 11.95, 9.7]);
const disc = (t: number, y: number, r: number): Pt[] => Array.from({length: 14}, (_, i): Pt => [t + r * Math.cos(i * Math.PI / 7), y + r * Math.sin(i * Math.PI / 7)]);
const plaster = (line: Pt[], bays: Bay[], eyes: number[]): Piece => (p, W) => {
  p.face([[0, 9.75], [W, 9.75], [W, 13.2], ...[...line].reverse(), [0, 13.2]], bays.map(c => { const w = (c.w ?? 1.15) / 2 + 0.02, y = c.door === undefined ? 10.0 : 9.72; return rect(c.t - w, c.t + w, Math.max(9.77, y - 0.02), 11.97); }), 0.03, TRIM);
  for (const c of bays) p.box(c.t - (c.w ?? 1.15) / 2 - 0.12, c.t + (c.w ?? 1.15) / 2 + 0.12, 12.0, 12.32, 0, 0.06, BAND);
  for (const t of eyes) { p.face(disc(t, 13.55, 0.66), [], 0.045, BAND); p.face(disc(t, 13.55, 0.54), [], 0.06, STONE); p.face(disc(t, 13.55, 0.46), [], 0.075, 'green'); }
};
const peak = (m: number): Pt[] => [[m - 2.35, 13.25], [m, 17.0], [m + 2.35, 13.25]];
const white1914 = (W: number, bays: Bay[], line: Pt[], eyes: number[], g: Line['g']): Line => ({k: tiled(BROWN), S: L2, e: 13.2, slope: roof(13.2, 1.1, 1.6), foot: 3.3, doorTop: 2.9, heads: FLAT, bays, tops: [{m: W / 2, half: [], line, y: [14, 15], n: 0, coping: TRIM, hoist: false}], more: all(course([12.86], TRIM, 0.32, 0.4, [0, line[0][0]]), course([12.86], TRIM, 0.32, 0.4, [line[line.length - 1][0], W]), plaster(line, bays, eyes)), g});
const M3: Bay[] = [{t: 1.6, w: 1.6, door: 0, wide: 2.5}, {t: 4.5, w: 1.3}, {t: 7.45, w: 1.6, door: 0, wide: 2.5}], mid1914 = white1914(9.04, M3, peak(4.5), [4.5], {windows: [win(1.6, 1.6, 0.6, 2.7), win(7.45, 1.6, 0.6, 2.7)], doors: doors(3.3, 2, 'dark', 1.16)});
export function buildSpaarndammer846Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[-7.00, -7.46], [-4.46, 7.43]], [[-4.46, 7.43], [-2.96, 16.28]], [[-2.96, 16.28], [-1.40, 25.40]], [[-1.40, 25.40], [0.08, 34.13]], [[0.08, 34.13], [1.47, 42.28]]], [
    {deep: 7.4, ...white1914(15.14, [{t: 1.4, w: 1.05}, {t: 4.5, w: 1.6, door: 0, wide: 2.6}, {t: 7.6, w: 1.25}, {t: 10.75, w: 1.6, door: 0, wide: 2.6}, {t: 13.85, w: 1.05}], [[2.4, 13.25], [4.55, 17.1], [5.75, 15.1], [9.5, 15.1], [10.7, 17.1], [12.8, 13.25]], [4.55, 7.6, 10.75],
      {windows: [win(1.4, 1.05, 0.8, 2.75), win(4.5, 1.6, 0.6, 2.75), win(10.75, 1.6, 0.6, 2.75), win(13.85, 1.05, 0.8, 2.75)], doors: doors(6.45, 2, 'dark', 1.12)})},
    mid1914, mid1914, mid1914,
    white1914(8.25, [{t: 1.5, w: 1.1}, {t: 4.0, w: 1.7}, {t: 6.75, w: 1.1}], peak(4.0), [4.0], {piers: true, shops: [shop(0.9, 2.2, 'dark', 0.6, 2.8, 0.3), shop(3.0, 5.0, 'dark', 0.6, 2.8, 0.3), shop(5.7, 7.7, 'dark', 0.4, 2.8, 0.3)]}),
  ]);
  // round the corner: the same front with one gable, a restaurant under it
  loose(b, STREET, [[[1.47, 42.28], [15.3, 45.95]]], [{...white1914(14.31, [{t: 2.7, w: 1.6, door: 0, wide: 2.5}, {t: 6.0, w: 1.05}, {t: 8.6, w: 1.1}, {t: 11.8, w: 1.6, door: 0, wide: 2.5}], [[3.2, 13.25], [6.0, 17.0], [8.8, 13.25]], [6.0], {windows: [win(2.2, 1.3, 0.7, 2.7), win(8.5, 1.1, 0.9, 2.7)], shops: [shop(9.9, 13.6, 'dark', 0.5, 2.75, 0.3)], doors: doors(5.0, 2, 'dark', 0.95)}), deep: 7.4, lucarnes: [{t: 11.8, w: 1.1}]}]);
}

/* No. 612 (1911), the police station: tall round-headed windows, a frieze of small arches, a stair gable. */
export function buildSpaarndammer612(_w: number, _d: number, b: BuildingTools) {
  const Y: Look = {...BROWN, arch: 'sandstone', frame: 'gold', sash: 'gold'};
  loose(b, STREET, [[[-10.51, -3.23], [-6.54, 4.94]]], [
    {k: Y, S: storeys([6.0], [9.0]), e: 11.5, slope: roof(11.5, 1.9, 0.9), foot: 5.2, heads: ['round'], bays: [{t: 1.1, w: 1.6, grid: true}, {t: 3.75, w: 1.6, grid: true}, {t: 7.2, w: 1.6, grid: true}], lucarnes: [{t: 1.3, w: 1.6, flat: true, h: 1.9}, {t: 3.9, w: 1.6, flat: true, h: 1.9}],
      tops: [{m: 7.2, half: [[1.75, 13.0], [0.85, 13.2], [0.85, 14.6], [0.4, 14.9], [0.4, 15.4]], w: 0.95, y: [11.0, 12.9], round: true, coping: STONE, hoist: false}], gutter: 'arcade', more: all(course([5.25], STONE, 0.3, 0.16), course([10.95], STONE, 0.2, 0.12, [0, 5.4]), piers([5.4, 8.95], 0.3, 11.4, 0.3, 0.14)),
      g: {windows: [win(3.75, 1.6, 1.5, 4.2), win(7.2, 1.6, 0.8, 4.2)], doors: [...doors(0.4, 1, 'dark', 1.6)]}, doorTop: 4.3},
  ]);
  // its last two windows, up to the next house
  loose(b, STREET, [[[-6.54, 4.94], [-3.88, 10.32]]], [
    {k: Y, S: storeys([6.0], [9.0]), e: 11.5, slope: roof(11.5, 1.9, 0.9), foot: 5.2, heads: ['round'], bays: [{t: 1.75, w: 1.6, grid: true}, {t: 4.35, w: 1.6, grid: true}], lucarnes: [{t: 1.75, w: 1.6, flat: true, h: 1.9}, {t: 4.35, w: 1.6, flat: true, h: 1.9}], gutter: 'arcade', more: all(course([5.25], STONE, 0.3, 0.16), course([10.95], STONE, 0.2, 0.12), piers([0.2, 5.8], 0.3, 11.4, 0.3, 0.14)),
      g: {windows: [win(1.75, 1.6, 0.9, 4.2), win(4.35, 1.6, 0.9, 4.2)]}},
  ]);
}

/* No. 460 (1902), one storey over a stone ground floor: three white windows in the Italian manner, balustrades on the roof edge. */
export function buildSpaarndammer460(_w: number, _d: number, b: BuildingTools) {
  const T3 = [3.05, 9.1, 15.1], GABLE: Pt[] = [[6.2, 8.7], [6.2, 10.9], [5.8, 10.95], [9.1, 16.1], [12.4, 10.95], [12.0, 10.9], [12.0, 8.7]];
  loose(b, STREET, [[[-16.26, -6.44], [-8.32, 10.01]]], [
    {k: {...MAROON, frame: TERRA, sash: TERRA}, S: storeys([4.35], [7.2]), tops: [{m: 9.1, half: [], line: GABLE.slice(1, 6), w: 2.9, n: 3, y: [9.0, 10.6], coping: TERRA, hoist: false}], e: 8.6, slope: roof(8.6, 0.4, 1.2), foot: 4.0, heads: ['round'], bays: T3.flatMap((t): Bay[] => [{t, w: 1.4}]), more: all(course([4.0], STONE, 0.28, 0.18), p => {
      for (const t of T3) {
        for (const s of [-1, 1]) { const x = t + s * 1.62; p.face(rect(x - 0.4, x + 0.4, 4.45, 6.3), [], 0.03, 'green'); for (const q of [t + s * 0.98, t + s * 2.28]) p.box(q - 0.16, q + 0.16, 4.3, 6.45, 0, 0.2, TRIM); p.box(Math.min(x - 0.6, x + 0.6), Math.max(x - 0.6, x + 0.6), 6.4, 6.62, 0, 0.24, TRIM); p.box(x - 0.6, x + 0.6, 6.62, 7.75, 0, 0.1, TRIM); }
        p.box(t - 2.45, t + 2.45, 7.75, 8.0, 0, 0.2, TRIM); p.box(t - 2.6, t + 2.6, 8.0, 8.2, 0, 0.34, TRIM); p.box(t - 0.18, t + 0.18, 7.35, 8.0, 0, 0.26, TRIM); archRing(p, {t, w: 1.42, sill: 4.4, spring: 6.6, crown: 7.3}, TRIM, {th: 0.3});
      }
      p.face([...GABLE].reverse(), [rect(7.6, 10.6, 8.95, 10.65)], 0.03, TRIM); p.box(5.9, 12.3, 10.95, 11.15, 0, 0.12, TERRA); p.box(6.6, 11.6, 12.3, 12.45, 0, 0.1, TERRA); p.box(6.2, 6.4, 8.7, 10.9, 0, 0.1, TERRA); p.box(11.8, 12.0, 8.7, 10.9, 0, 0.1, TERRA);
      p.face(disc(9.1, 13.3, 0.6), [], 0.05, TERRA); p.face(disc(9.1, 13.3, 0.48), [], 0.065, 'green');
    }, balustrade(0.8, 5.3, 8.6, 1.0), balustrade(12.8, 17.4, 8.6, 1.0)),
      g: {paint: [[0, 18.2]], col: STONE, windows: [win(1.55, 0.6, 0.8, 3.0), win(4.8, 0.6, 0.8, 3.0), win(7.35, 0.6, 0.8, 3.0), win(10.7, 0.6, 0.8, 3.0), win(13.45, 0.6, 0.8, 3.0), win(16.6, 0.6, 0.8, 3.0)], piers: true, shops: [shop(2.5, 4.1, TERRA, 0.3, 2.9, 0.2), shop(8.1, 10.0, TERRA, 0.3, 2.9, 0.2), shop(14.1, 15.9, TERRA, 0.3, 2.9, 0.2)]}},
  ]);
}

/* Nos. 34-50 (1912): paired windows under long white lintels, outlookers under a deep gutter, arched openings below. */
const L3 = floors([3.9, 5.75, 3.45], [6.9, 8.7, 6.35], [9.85, 11.7, 9.25]), PAIRS: Pt[] = [[0.45, 2.6], [6.0, 8.05]];
const lintels: Piece = p => { for (const f of L3) for (const [a, z] of [...PAIRS, [3.6, 5.0]]) { p.box(a - 0.14, z + 0.14, f.head + 0.03, f.head + 0.25, 0, 0.06, TRIM); for (const x of [a - 0.14, z - 0.02]) p.box(x, x + 0.16, f.head - 0.12, f.head + 0.03, 0, 0.06, TRIM); } };
const stones: Piece = p => { for (const t of [0.6, 2.6, 3.2, 5.4, 6.0, 8.2]) p.box(t - 0.14, t + 0.14, 2.35, 2.7, 0, 0.06, TRIM); p.box(4.18, 4.42, 3.05, 3.4, 0, 0.08, TRIM); };
const home1912 = (top: boolean, right: Line['g'], k: Look = BROWN): Line => ({k: tiled(k), S: L3, e: 12.95, slope: roof(12.95), foot: 3.4, heads: FLAT, gutter: 'blocks', arches: [4.3], pipe: 0.12, more: all(lintels, stones, course([0.1], STONE, 0.35, 0.05, [0.2, 3.1])),
  bays: [{t: 0.95, w: 0.88, floors: [1, 2]}, {t: 0.95, w: 0.88, floors: [0], door: 0, wide: 1.0}, {t: 2.1, w: 0.88, door: 0, wide: 1.1}, {t: 3.9, w: 0.55}, {t: 4.7, w: 0.55}, {t: 6.45, w: 0.88, door: 0, wide: 1.1}, {t: 7.6, w: 0.88, floors: [1, 2]}, {t: 7.6, w: 0.88, floors: [0], door: 0, wide: 1.0}],
  ...(top ? {tops: [{m: 4.3, half: [[1.32, 13.2], [1.32, 15.0], [1.3, 15.1]], w: 0.55, at: 3.9, also: [[4.7, 0.55]], y: [12.85, 14.55], coping: STONE, hoist: false}]} : {lucarnes: [{t: 4.3, w: 1.4}]}),
  g: {...right, windows: [win(1.2, 0.8, 0.8, 2.5), win(2.05, 0.8, 0.8, 2.5), ...(right.windows ?? [])], doors: [...doors(3.5, 2, 'dark', 0.76), ...(right.doors ?? [])]}});
export function buildSpaarndammer50Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[-10.93, 0.40], [-7.09, 8.37]], [[-7.09, 8.37], [-3.15, 16.53]], [[-3.15, 16.53], [0.76, 24.63]], [[0.76, 24.63], [4.67, 32.74]], [[4.67, 32.74], [8.56, 40.80]]], [
    home1912(true, {windows: [win(6.35, 0.95, 0.8, 2.5), win(7.65, 0.95, 0.8, 2.5)]}), home1912(false, {doors: doors(6.05, 1, TERRA, 0.8), windows: [win(7.75, 1.4, 0.7, 2.5)]}), home1912(true, {doors: doors(5.95, 1, 'dark', 0.8), shops: [shop(6.95, 8.6, PAINT, 0.5, 2.6, 0.2)]}),
    home1912(false, {doors: doors(6.05, 1, 'dark', 0.8), shops: [shop(7.05, 8.75, PAINT, 0.5, 2.6, 0.2)]}), home1912(true, {doors: doors(5.95, 1, PAINT, 0.8), shops: [shop(6.95, 8.6, PAINT, 0.5, 2.6, 0.2)]}),
  ]);
}

/* Nos. 18-30 (1909): broad windows in two lights, stepped and curled tops. */
const L4 = storeys([4.05, 7.15, 10.25], [6.0, 9.05, 12.1]), BIG = (t: number, w = 1.8) => duo(t, w);
const steps = (m: number, w = 1.1): Partial<Line> => ({tops: [{m, half: [[1.2, 13.3], [1.2, 14.7], [0.82, 14.7], [0.82, 15.4], [0.48, 15.4], [0.48, 16.1]], w, n: 2, y: [13.0, 14.6], coping: STONE}]});
const home1909 = (bays: Bay[], ground: Line['g'], o: Partial<Line>): Line => ({k: BROWN, S: L4, e: 13.2, slope: roof(13.2, 1.1), foot: 3.4, doorTop: 2.85, heads: FLAT, bays, gutter: 'coping', more: cornice(13.2, 0.36, 1.1), g: ground, ...o});
export function buildSpaarndammer30Row(_w: number, _d: number, b: BuildingTools) {
  const two = (a: number, z: number, w = 1.7) => [win(a - w / 4, w / 2 - 0.03, 0.75, 2.85), win(a + w / 4, w / 2 - 0.03, 0.75, 2.85), win(z - w / 4, w / 2 - 0.03, 0.75, 2.85), win(z + w / 4, w / 2 - 0.03, 0.75, 2.85)];
  loose(b, STREET, [[[-8.92, -0.32], [-5.23, 7.33]], [[-5.23, 7.33], [-1.93, 14.14]], [[-1.32, 14.80], [6.42, 23.06]], [[6.42, 23.06], [12.58, 29.63]], [[12.58, 29.63], [18.73, 36.19]], [[24.14, 41.95], [27.52, 43.85]]], [
    home1909([...BIG(1.35), {t: 4.1, w: 1.35}, ...BIG(6.9)], {windows: two(1.35, 6.9), doors: doors(3.15, 2, 'dark', 0.9)}, {tops: [{m: 4.1, half: [[1.6, 13.4], [1.6, 14.7], [1.25, 15.25], [0.68, 15.6], [0.68, 16.3], [0.4, 16.6]], w: 0.95, y: [13.2, 14.8], round: true, coping: STONE}]}),
    home1909([...BIG(1.7, 1.75), {t: 4.45, w: 1.35}, {t: 6.75, w: 1.15}], {windows: [win(1.28, 0.84, 0.75, 2.85), win(2.13, 0.84, 0.75, 2.85), win(6.75, 1.1, 0.75, 2.85)], doors: doors(3.5, 2, 'dark', 0.86)}, {lucarnes: [{t: 4.45, w: 1.8, flat: true}]}),
    home1909([{t: 1.45, w: 0.95}, ...BIG(4.15, 1.75), {t: 7.05, w: 1.3}, ...BIG(9.65, 1.75)], {shops: [shop(2.5, 5.3, 'dark', 0.6, 2.7, 0.5), shop(8.5, 10.8, 'dark', 0.6, 2.7, 0.5)], windows: [win(1.45, 0.95, 0.75, 2.85)], doors: doors(6.2, 2, 'dark', 0.8)}, {...steps(1.5, 0.95), lucarnes: [{t: 7.05, w: 1.7, flat: true}]}),
    home1909([...BIG(1.75), {t: 4.5, w: 1.3}, ...BIG(7.15)], {windows: two(1.75, 7.15), doors: doors(3.65, 2, 'dark', 0.84)}, steps(4.5)),
    home1909([...BIG(1.65), {t: 4.35, w: 1.3}, ...BIG(6.95)], {windows: two(1.65, 6.95), doors: doors(3.45, 2, 'dark', 0.9)}, steps(4.35)),
    home1909([{t: 1.75, w: 1.35}], {windows: [win(1.75, 1.3, 0.75, 2.85)]}, {...steps(1.75)}),
  ]);
  // no. 18, in the bend of the block
  loose(b, STREET, [[[18.73, 36.19], [24.14, 41.95]]], [home1909([...BIG(1.4), {t: 4.1, w: 1.3}, ...BIG(6.7)], {windows: two(1.4, 6.7), doors: doors(3.22, 2, 'dark', 0.84)}, {lucarnes: [{t: 4.1, w: 1.8, flat: true}]})]);
}

/* Nos. 12 and 14 (1912): French windows behind low railings. */
export function buildSpaarndammer14Row(_w: number, _d: number, b: BuildingTools) {
  const S = floors([4.0, 5.95, 3.55], [7.0, 9.0, 6.55], [10.1, 12.05, 9.65]);
  const h = (a: number, o: Partial<Line>): Line => ({k: BROWN, S, e: 13.1, slope: roof(13.1, 1.1), foot: 3.4, doorTop: 2.9, heads: FLAT, bays: [a, a + 5.4].map((t): Bay => ({t, w: 1.7, door: 0, wide: 1.75})).concat({t: a + 2.7, w: 1.3}), more: cornice(13.1, 0.36, 1.0), g: {windows: [win(a, 1.7, 0.75, 2.85), win(a + 5.4, 1.7, 0.75, 2.85)], doors: doors(a + 1.75, 2, 'dark', 0.92)}, ...o});
  loose(b, STREET, [[[-7.31, 4.00], [0.54, 8.40]], [[0.54, 8.40], [8.40, 12.79]]], [h(1.85, {lucarnes: [{t: 4.55, w: 1.8, flat: true}]}), h(1.75, {tops: [{m: 4.45, half: [[1.55, 13.2], [1.55, 14.7], [1.1, 15.3], [0.7, 15.4], [0.7, 16.1]], w: 1.1, y: [13.1, 14.7], round: true, coping: STONE}]})]);
}

/* Nos. 69-83 (1908-1911). */
export function buildSpaarndammer69Row(_w: number, _d: number, b: BuildingTools) {
  const left69 = (k: Look, ts: number[], s: Pt, door: number): Line => ({k, S: storeys([4.45, 7.25, 10.1], [6.2, 9.1, 11.85]), e: 13.6, slope: roof(13.6, 0.9), foot: 4.1, heads: FLAT, bays: at(ts, 1.2), lucarnes: [{t: 2.85, w: 1.5}], more: cornice(13.6, 1.05, 0), g: {paint: [[0, 5.7]], col: PAINT, shops: [shop(s[0], s[1], PAINT, 0.5, 3.1, 0.6)], doors: doors(door, 1, PAINT, 0.95)}});
  const B = [1.6, 3.6, 5.9, 7.95, 10.5, 12.5, 14.9, 17.1], ARCHES: Pt[] = [[2.5, 6.4], [7.7, 10.1], [11.4, 15.4]];
  const S77 = floors([4.2, 5.9, 3.9], [7.1, 9.2, 6.7], [10.0, 12.0, 9.7]);
  loose(b, STREET, [[[19.71, 2.58], [17.23, -2.55]], [[17.23, -2.55], [14.75, -7.68]], [[14.75, -7.68], [6.70, -24.31]], [[6.70, -24.31], [3.21, -31.51]], [[3.21, -31.51], [-0.06, -38.26]]], [
    left69(BROWN, [1.15, 2.85, 4.55], [0.4, 3.6], 4.3), left69(RED, [1.15, 2.85, 4.6], [2.1, 5.3], 0.2),
    {k: MAROON, S: storeys([5.7, 8.6, 11.5], [7.7, 10.5, 13.4]), e: 14.7, slope: roof(14.7, 0.9), foot: 5.3, heads: ['arch', 'arch', 'arch'], bays: at(B, 1.08),
      tops: [{m: 1.4, half: [], line: [[0.1, 17.8], [2.75, 17.8], [2.75, 16.9], [4.3, 14.85]], w: 0.95, at: 1.6, y: [14.4, 15.8], coping: STONE}, {m: 9.2, half: [[2.4, 14.9], [0.75, 16.8], [0.45, 16.8], [0.45, 17.3]], w: 1.5, y: [14.9, 16.4], round: true, coping: STONE, hoist: false}, {m: 17, half: [], line: [[14.1, 14.85], [15.6, 16.9], [15.6, 17.6], [18.4, 17.6]], w: 0.95, at: 17.0, y: [14.4, 15.8], coping: STONE}],
      more: all(course([4.55], PAINT, 0.7, 0.1), p => { for (const [a, z] of ARCHES) archRing(p, {t: (a + z) / 2, w: z - a + 0.1, sill: 0.5, spring: 3.3, crown: 4.15}, 'gold', {th: 0.3}); }, piers([2.2, 6.9, 10.75, 15.75], 0.2, 4.5, 0.4, 0.08, 'gold')),
      g: {paint: [[0, 18.45]], col: STONE, piers: true, shops: ARCHES.map(([a, z]) => shop(a, z, STONE, 0.5, 3.4, 0.6)), doors: [...doors(0.6, 1, 'dark', 0.95), ...doors(16.7, 1, 'dark', 0.95)]}, doorTop: 3.2},
    {k: BLACK, S: S77, e: 13.0, slope: roof(13.0, 0.9), foot: 3.7, heads: ['arch', 'blocks', 'blocks'], bays: [...[0.75, 3.2, 4.75, 7.2].map((t): Bay => ({t, w: 0.78, floors: [1, 2]})), ...[2.0, 5.95].map((t): Bay => ({t, w: 1.0, door: 1, floors: [1, 2], wide: 1.05})), ...duo(2.45, 2.2, {floors: [0]}), ...duo(5.4, 2.2, {floors: [0]}), {t: 0.6, w: 0.5, floors: [0]}, {t: 7.35, w: 0.5, floors: [0]}],
      tops: [{m: 5.9, half: [[1.7, 13.1], [0.42, 15.4], [0.42, 15.7]], w: 1.5, y: [13.1, 14.2], round: true, coping: 'dark', hoist: false}], lucarnes: [{t: 2.0, w: 1.2, flat: true, h: 1.5}], more: cornice(13.0, 0.36, 0, 0), g: {shops: [shop(1.25, 3.85, PAINT, 0.5, 2.5, 0.65), shop(4.15, 6.75, PAINT, 0.5, 2.5, 0.65)], doors: [...doors(0.2, 1, TERRA, 0.85), ...doors(7.0, 1, 'dark', 0.85)]}, doorTop: 2.9},
    {k: RED, S: floors([4.0, 5.8, 3.5], [6.8, 8.7, 6.3], [9.6, 11.55, 9.2], [12.3, 13.7, 12.2]), e: 14.4, slope: roof(14.4, 0.2, 1.0), foot: 3.3, heads: ['arch', 'arch', 'arch', 'flat'], bays: [...[1.1, 6.35].map((t): Bay => ({t, w: 1.05, floors: [0, 1, 2]})), ...[1.1, 6.35].map((t): Bay => ({t, w: 0.85, floors: [3], head: 'round'})), ...[2.85, 4.75].map((t): Bay => ({t, w: 1.08, door: 0, floors: [0, 1, 2], wide: 1.3})), ...[2.85, 4.75].map((t): Bay => ({t, w: 1.05, floors: [3]}))],
      g: {paint: [[0, 7.43]], col: PAINT, shops: [shop(0.5, 3.3, PAINT, 0.4, 2.6, 0.2), shop(3.6, 5.8, PAINT, 0.4, 2.6, 0.2)], doors: doors(6.2, 1, 'dark', 0.8)}},
  ]);
}

/* Nos. 85-93 (1909-1911) and 99-111 (1932). */
export function buildSpaarndammer85Row(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([4.15, 7.05, 9.95], [6.1, 9.0, 11.85]), TOP93 = [1.45, 3.4, 5.45, 7.5, 9.5], SL = (t: number): Bay => ({t, w: 0.45, floors: [0, 1], head: 'flat'});
  const pair85 = (g: Line['g'], e: number): Line => ({k: RED, S, e, slope: roof(e, 0.2, 1.0), foot: 3.6, heads: ARCH, bays: [...duo(1.6, 2.0), {t: 4.15, w: 1.0}, ...duo(6.75, 2.0)], more: all(...[4.4, 7.3, 10.1].map(y => stripes([1.6, 4.15, 6.75], [y + 1.35], 2.1, STONE)), piers([2.9, 5.5], e - 1.5, e - 0.1, 0.16, 0.12, 'greyBrick')), g: {paint: [[0, 8.4]], col: PAINT, ...g}});
  const HALF = [0.95, 2.45, 3.95], G99 = storeys([4.6, 7.35, 9.95], [6.4, 9.1, 11.7]);
  const bay99 = (o: Partial<Line>, g: Line['g']): Line => ({k: BROWN, S: G99, e: 13.1, slope: roof(13.1, 1.1, 1.2), foot: 4.3, heads: FLAT, bays: at(HALF, 1.0), more: cornice(13.1, 0.55, 0), g: {paint: [[0, 5]], col: PAINT, ...g}, ...o});
  const dorm: Partial<Line> = {lucarnes: [{t: 2.45, w: 1.3}]}, shops: Line['g'] = {shops: [shop(0.35, 4.65, PAINT, 0.5, 3.4, 0.7)]};
  const point: Partial<Line> = {gutter: 'coping', more: () => {}, tops: [{m: 2.5, half: [[2.3, 13.5], [0.35, 15.9], [0.35, 16.1]], w: 0.9, at: 1.85, also: [[3.15, 0.9]], y: [12.65, 14.0], coping: STONE}]};
  loose(b, STREET, [[[9.40, 1.52], [5.73, -6.07]], [[5.73, -6.07], [2.10, -13.58]], [[2.10, -13.58], [-2.64, -23.49]], [[-7.05, -32.71], [-9.21, -37.22]], [[-9.21, -37.22], [-11.36, -41.73]], [[-11.36, -41.73], [-13.52, -46.24]], [[-13.52, -46.24], [-15.67, -50.76]], [[-15.67, -50.76], [-17.83, -55.27]], [[-17.83, -55.27], [-19.98, -59.78]], [[-19.98, -59.78], [-22.14, -64.29]], [[-22.14, -64.29], [-24.32, -68.86]]], [
    pair85({shops: [shop(5.6, 7.8, TERRA, 0.4, 2.4, 0.7)], doors: [...doors(1.0, 2, 'dark', 0.95), ...doors(3.65, 1, 'dark', 1.0)]}, 13.0), pair85({shops: [shop(0.7, 2.6, TERRA, 0.4, 2.4, 0.7), shop(5.6, 7.7, 'dark', 0.4, 2.8, 0.4)], doors: doors(3.65, 1, 'dark', 1.0)}, 12.7),
    {k: RED, S: storeys([4.4, 7.2, 10.1], [6.1, 8.9, 11.7]), e: 12.9, slope: roof(12.9, 1.0, 1.6), foot: 3.7, heads: FLAT, bays: [...TOP93.map((t): Bay => ({t, w: 1.12, floors: [2]})), {t: 2.55, w: 2.5, floors: [0, 1]}, {t: 8.4, w: 2.5, floors: [0, 1]}, SL(5.45)], more: cornice(12.9, 0.36, 0),
      g: {paint: [[0, 11]], col: PAINT, shops: [shop(1.0, 4.0, PAINT, 0.4, 2.5, 0.6), shop(7.9, 10.1, PAINT, 0.4, 2.5, 0.6)], doors: [...doors(4.8, 1, TERRA, 0.95), ...doors(6.8, 1, TERRA, 0.85)]}},
    bay99(dorm, shops), bay99(dorm, shops), bay99(dorm, shops), bay99(dorm, shops), bay99(dorm, shops), bay99(point, shops), bay99(point, {paint: [[0, 5]], col: GREY, shops: [shop(2.6, 4.7, GREY, 0.5, 3.2, 0.5)], doors: doors(0.8, 1, 'dark', 1.3)}),
    bay99({deep: 8.1, gutter: 'coping', more: () => {}, tops: [{m: 2.5, half: [[2.0, 13.5], [2.0, 14.0], [1.4, 14.0], [1.4, 14.6], [0.85, 14.6], [0.85, 15.2], [0.45, 15.2], [0.45, 15.8]], w: 0.9, at: 1.85, also: [[3.15, 0.9]], y: [12.65, 14.0], coping: STONE}]}, {shops: [shop(0.35, 4.65, GREY, 0.5, 3.2, 0.7)], col: GREY}),
  ]);
}

/* Nos. 29-33 (1901): one front three times over a stone foot. */
export function buildSpaarndammer29Row(_w: number, _d: number, b: BuildingTools) {
  const T = [1.2, 2.95, 4.65], h = (door: number, ws: number[]): Line => ({k: BROWN, S: floors([4.95, 6.75, 4.55], [7.55, 9.35, 7.4], [10.15, 11.95, 10.0]), e: 13.5, slope: roof(13.5, 1.1), foot: 4.3, doorTop: 3.7, heads: FLAT, bays: [{t: T[0], w: 1.1}, {t: T[1], w: 1.1, door: 0, floors: [0], wide: 1.9}, {t: T[1], w: 1.1, floors: [1, 2]}, {t: T[2], w: 1.1}], lucarnes: [{t: 2.95, w: 1.4, flat: true, h: 1.75}],
    more: all(cornice(13.5, 1.15, 1.5), p => { for (const y of [7.15, 9.7]) for (const t of [0.35, 2.05, 3.8, 5.55]) p.box(t - 0.09, t + 0.09, y - 0.12, y + 0.14, 0, 0.05, 'green'); }, p => { for (const t of ws) p.box(t - 0.55, t + 0.55, 0.45, 1.1, 0, 0.12, 'green'); }, course([0.05], STONE, 2.0, 0.06, door < 1 ? [door + 1.15, 5.9] : [0.05, door - 0.15])), g: {windows: ws.map(t => win(t, 1.05, 2.3, 4.05)), doors: doors(door, 1, 'dark', 1.0)}});
  loose(b, STREET, [[[7.21, -0.17], [4.61, -5.58]], [[4.61, -5.58], [2.01, -10.98]], [[2.01, -10.98], [-0.59, -16.39]]], [h(0.5, [2.95, 4.6]), h(4.6, [1.3, 2.95]), h(0.6, [2.95, 4.65])]);
}

/* Nos. 11-13 (1902): a school's red front with tall cross windows, a cross on its gable. */
export function buildSpaarndammer11(_w: number, _d: number, b: BuildingTools) {
  const T = [1.85, 5.65, 9.5], tall = T.flatMap(t => duo(t, 1.8, {floors: [0], head: 'arch'}));
  loose(b, STREET, [[[10.80, -3.17], [5.35, -14.22]]], [
    {k: RED, S: storeys([2.5, 7.3, 10.9], [5.8, 9.7, 12.2]), e: 13.2, slope: roof(13.2, 0.8, 1.0), foot: 2.1, heads: ['arch', 'blocks', 'flat'], bays: [...tall, ...duo(1.85, 2.0, {floors: [1, 2]}), ...duo(5.65, 2.0, {floors: [1, 2]}), ...duo(9.5, 1.8, {floors: [1]})],
      tops: [{m: 9.5, half: [[1.85, 13.4], [1.85, 14.0], [1.4, 14.0], [0.45, 15.7], [0.45, 16.0], [0.1, 16.9]], w: 1.8, n: 2, y: [10.9, 13.3], coping: STONE, hoist: false}], gutter: 'arcade', more: all(course([2.3, 6.75, 10.55], STONE, 0.16, 0.1), course([4.6, 8.7], STONE, 0.14, 0.05, [0, 0.8]), piers([7.7, 11.3], 2.2, 13.2, 0.3, 0.1, 'greyBrick'), basement([1.35, 2.35, 5.15, 6.15, 9.0, 10.0], 0.35, 0.4, 1.2)), g: {}},
  ]);
}

/* Nos. 23-25 (1882): broad windows left and right of a white gateway. */
export function buildSpaarndammer23(_w: number, _d: number, b: BuildingTools) {
  const T = [2.0, 5.7, 9.3];
  loose(b, STREET, [[[9.60, 1.71], [4.59, -8.60]]], [
    {k: RED, S: storeys([4.8, 7.8, 10.7], [6.9, 9.8, 12.5]), e: 13.9, slope: roof(13.9, 1.0), foot: 4.3, heads: ['flat', 'flat', 'flat'], bays: T.flatMap(t => duo(t, 2.1)), tops: [{m: 5.7, half: [[1.9, 14.0], [1.9, 16.2], [0.2, 17.2]], w: 1.7, n: 2, y: [13.9, 15.7], coping: STONE}], more: all(cornice(13.9, 0.5, 0), p => { p.box(3.8, 4.45, 0.1, 4.45, 0, 0.12, TRIM); p.box(6.95, 7.6, 0.1, 4.45, 0, 0.12, TRIM); p.box(3.7, 7.7, 4.2, 4.6, 0, 0.18, TRIM); archRing(p, {t: 5.7, w: 2.5, sill: 1, spring: 2.8, crown: 3.95}, TRIM, {th: 0.3}); }, basement([2.0, 9.3], 1.6, 0.2, 0.8)),
      g: {windows: [2.0, 9.3].flatMap(t => [win(t - 0.52, 1.02, 1.8, 3.95), win(t + 0.52, 1.02, 1.8, 3.95)]), doors: doors(4.5, 2, 'dark', 1.16)}, doorTop: 3.3},
  ]);
}

/* Nos. 57 (1885), 59-61 (1942) and 63 (1937). */
export function buildSpaarndammer57Row(_w: number, _d: number, b: BuildingTools) {
  const T = [1.4, 3.05, 4.7], SIX = [1.25, 2.95, 4.65, 6.4, 8.1, 9.8];
  loose(b, STREET, [[[7.28, -0.11], [4.61, -5.63]], [[4.61, -5.63], [-0.40, -15.98]], [[-0.40, -15.98], [-3.73, -22.85]]], [
    {k: {...RED, arch: 'gold'}, S: storeys([3.4, 6.7, 9.6], [5.4, 8.6, 11.5]), e: 13.6, slope: roof(13.6, 0.9), foot: 2.9, heads: ['arch', 'arch', 'arch'], bays: at(T, 1.1), tops: [{m: 3.05, half: [[1.3, 14.2], [0.1, 16.0]], w: 1.0, n: 2, y: [13.75, 14.8], coping: TRIM, barge: true, hoist: false}], more: all(cornice(13.6, 1.0, 1.05), course([6.35, 5.95], 'gold', 0.12, 0.06)),
      g: {paint: [[0, 6.09]], col: STONE, windows: [win(1.4, 1.1, 0.7, 2.35), win(3.05, 1.1, 0.7, 2.35)], doors: doors(4.25, 1, TERRA, 0.85)}, doorTop: 2.4},
    {k: BROWN, S: storeys([4.35, 7.15, 10.05], [6.2, 8.95, 11.8]), e: 13.2, slope: roof(13.2, 0.3, 0.6), foot: 4.1, heads: FLAT, bays: at(SIX, 1.25), more: all(p => { p.box(0.1, 11.3, 13.2, 14.35, -1.2, -0.02, TRIM); for (const t of SIX) p.face(rect(t - 0.42, t + 0.42, 13.4, 14.2), [], 0.0, 'green'); p.run([[0, 14.3], [0.6, 15.4], [0.6, 15.6], [-1.2, 15.6], [-1.2, 14.3]], 0, 11.5, STONE); }),
      g: {paint: [[0, 11.5]], col: GREY, shops: [shop(1.9, 5.6, GREY, 0.4, 2.5, 0.5), shop(6.2, 9.0, GREY, 0.4, 2.5, 0.5)], doors: [...doors(0.7, 1, GREY, 0.95), ...doors(9.9, 1, GREY, 0.95)]}},
    {k: BROWN, S: storeys([4.75, 9.2], [7.5, 11.3]), e: 13.2, slope: roof(13.2, 0.1, 0.6), foot: 4.3, heads: FLAT, bays: at([1.75, 3.65, 5.5], 0.55), g: {shops: [shop(0.7, 6.9, 'dark', 0.4, 2.8, 1.0)]}},
  ]);
}

/* Nos. 139 (1915), 145-149 (1894). */
export function buildSpaarndammer139Row(_w: number, _d: number, b: BuildingTools) {
  const T = [1.1, 2.6, 4.1, 6.4, 7.9, 9.4], U = [1.3, 3.05, 4.75];
  loose(b, STREET, [[[10.95, -0.55], [9.66, -8.01]], [[7.93, -18.03], [6.11, -28.58]], [[6.11, -28.58], [5.11, -34.57]]], [
    {k: BROWN, S: floors([4.4, 6.2, 3.8], [7.4, 9.15, 6.8], [10.3, 12.05, 9.75], [13.4, 15.2, 13.3]), e: 16.3, slope: roof(16.3, 0.2, 0.6), foot: 3.5, heads: FLAT, bays: [{t: 1.95, w: 1.75, door: 0, floors: [0, 1, 2], wide: 2.8}, {t: 1.95, w: 1.15, floors: [3]}, {t: 4.7, w: 1.15}, {t: 6.6, w: 0.48, floors: [0, 1, 2]}], more: course([15.9], 'sandstone', 0.3, 0.12),
      g: {shops: [shop(0.7, 5.3, 'dark', 0.5, 2.7, 0.4)], doors: doors(6.1, 1, 'dark', 0.85)}},
    {k: BLACK, S: storeys([4.2, 6.95, 9.6], [5.95, 8.75, 11.35]), e: 13.0, slope: roof(13.0, 0.9, 0.8), foot: 3.75, heads: BLOCKS, bays: at(T, 1.0), lucarnes: [{t: 2.6, w: 1.3}, {t: 7.9, w: 1.3}], more: all(cornice(13.0, 1.05, 0), ...storeys([4.2, 6.95, 9.6], [5.95, 8.75, 11.35]).map(f => surrounds(T, f, 1.0)), stripes(T, [5.55, 8.35, 10.95], 1.4), juliet([2.6, 7.9], 4.25, 0.95), juliet([2.6, 7.9], 7.0, 0.95)),
      g: {paint: [[0, 10.7]], col: PAINT, shops: [shop(0.4, 4.7, PAINT, 0.5, 2.6, 0.6), shop(5.6, 10.0, PAINT, 0.4, 2.6, 0.6)]}},
    {k: {...BROWN, arch: 'gold'}, S: storeys([4.2, 6.9, 9.6], [6.0, 8.65, 11.4]), e: 13.2, slope: roof(13.2, 1.2, 0.5), foot: 3.75, heads: BLOCKS, bays: at(U, 1.08), lucarnes: [{t: 3.05, w: 1.5, flat: true, h: 2.0}], more: all(cornice(13.2, 1.2, 0), stripes(U, [4.6, 5.5, 7.3, 8.2, 10.0, 10.9], 1.4, 'gold')), g: {paint: [[0, 6.09]], col: PAINT, shops: [shop(0.35, 4.2, PAINT, 0.5, 2.6, 0.7)], doors: doors(4.7, 1, PAINT, 0.85)}},
  ]);
}

export const SPAARNDAMMERSTRAAT: Record<string, (w: number, d: number, b: BuildingTools) => void> = {
  'spa-760-632': buildSpaarndammer760Row, 'spa-846-792': buildSpaarndammer846Row, 'spa-612': buildSpaarndammer612, 'spa-460': buildSpaarndammer460, 'spa-50-34': buildSpaarndammer50Row, 'spa-30-18': buildSpaarndammer30Row, 'spa-14-12': buildSpaarndammer14Row, 'spa-69-83': buildSpaarndammer69Row,
  'spa-85-111': buildSpaarndammer85Row, 'spa-29-33': buildSpaarndammer29Row, 'spa-11-13': buildSpaarndammer11, 'spa-23-25': buildSpaarndammer23, 'spa-57-63': buildSpaarndammer57Row, 'spa-139-149': buildSpaarndammer139Row,
};
