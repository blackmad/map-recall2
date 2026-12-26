/**
 * Beethovenstraat, its houses of 1928 to 1939: one line per house in the words of amsterdam-1910-row.ts, amsterdam-1870-row.ts and
 * amsterdam-1930-row.ts. Nos. 81-105 are one front of 1930 ten times, turned round by turns, with balconies set back between every two;
 * nos. 112-156 one front of 1931 ten times, two and two about a stone portico; nos. 62-80 one of 1930 five times.
 *
 * Sizes were read off rectified panoramas of 2019-12 to 2025-07 (Gemeente Amsterdam, CC BY 4.0). Trees hide much of the bays between nos. 112
 * and 156, which follow the ones that show, and scaffolding hid no. 119: the windows of its
 * tall gable are guessed.
 */
import type {BuildingTools} from './cultural-builders';
import {rect, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {BAND, BRICK, doors, GREY, PAINT, shop, STONE, TERRA, TRIM, win, WOOD, type Bay, type Front} from './amsterdam-1910-row';
import {all, at, course, loose, piers, storeys, stripes, type Line, type Piece} from './amsterdam-1870-row';
import {attic, bay, boxDormer, canted, checks, cornerBody, doorArch, ears, french, gutter, hipped, loggias, overhang, panel, pointed, portico, rounds, stairBars, triangles, type Light} from './amsterdam-1930-row';

const STREET = 'Beethovenstraat', FLAT: Front['heads'] = ['flat', 'flat', 'flat', 'flat', 'flat', 'flat', 'flat', 'flat'];
const BROWN: Look = {...BRICK, arch: 'brick'}, WHITE: Look = {...BRICK, wall: 'sandstone', arch: 'sandstone'}; // white plaster: a wall of its own, not the paint of the trim
const on = (floors: number[], bays: Bay[]): Bay[] => bays.map(c => ({...c, floors}));
const tiles = (e: number, roof: number, lean: number): Slope => ({eaves: e, roof, lean});

/* Nos. 81-105 (1930): a window in two and a broad one in three on every floor, a white foot, a dark tile roof with box dormers. */
const A = storeys([5.0, 8.2, 11.4, 14.85], [6.85, 10.05, 13.25, 15.5]), EA = 16.25, RA = 18.4, LA = 2.3;
const front1930 = (W: number, two: number, three: number, shops: boolean, o: Partial<Line> = {}): Line => ({k: BROWN, S: A, e: EA, slope: tiles(EA, RA, LA), foot: 3.95, doorTop: 2.9, heads: FLAT, deep: 13.2,
  bays: [...on([0, 1, 2], [{t: two - 0.47, w: 0.92}, {t: two + 0.47, w: 0.92}, {t: three, w: 2.95}]), ...on([3], [{t: two, w: 1.15}, {t: three - 0.95, w: 1.05}, {t: three + 0.8, w: 1.05}])],
  more: all(gutter(EA), course([14.6], BAND, 0.16, 0.05), boxDormer(EA, RA, LA, Math.max(1.85, Math.min(W - 1.85, three)), 3.0, 3, 16.95, 18.15), course([3.6], GREY, 0.28, 0.16), p => { for (const s of [two, three]) p.box(s - 0.5, s + 0.5, 0.35, 0.8, 0, 0.35, 'green'); }),
  g: {paint: [[0, W]], col: PAINT, ...(shops ? {piers: true, shops: [shop(two - 0.9, two + 0.9, 'dark', 0.95, 2.85, 0.2), shop(three - 1.45, three + 1.45, 'dark', 0.95, 2.85, 0.2)]} : {windows: [win(two, 1.8, 1.05, 2.8), win(three - 0.97, 0.9, 1.05, 2.8), win(three, 0.96, 1.05, 2.8), win(three + 0.97, 0.9, 1.05, 2.8)]})}, ...o});
const EB = 13.95, recess: Line = {k: WHITE, S: storeys([5.2, 8.5, 11.8], [6.5, 9.75, 13.1]), e: EB, slope: tiles(EB, 16.9, 2.6), foot: 3.95, doorTop: 2.85, heads: FLAT, deep: 11.5, bays: [1.7, 5.3].flatMap((t): Bay[] => [{t: t - 0.36, w: 0.7}, {t: t + 0.36, w: 0.7}]),
  more: all((p, W) => p.quad([0, 0, -0.5], [W, 0, -0.5], [W, EB, -0.5], [0, EB, -0.5], 'brick'), gutter(EB), loggias(BROWN, [[4.1, 5.25], [7.35, 8.5], [10.65, 11.85]], 0.95, 3.6), boxDormer(EB, 16.9, 2.6, 1.6, 0.95, 1, 14.9, 16.0), boxDormer(EB, 16.9, 2.6, 5.4, 0.95, 1, 14.9, 16.0)),
  g: {paint: [[0, 3.55], [3.55, 6.9]], col: PAINT, doors: [...doors(0.5, 1, WOOD, 0.95), ...doors(3.1, 1, WOOD, 0.95), ...doors(5.6, 1, WOOD, 0.95)], windows: [win(2.2, 0.4, 1.4, 2.7), win(4.8, 0.4, 1.4, 2.7)]}};
export function buildBeethoven81Row(_w: number, _d: number, b: BuildingTools) {
  const F81 = storeys([5.0, 8.4, 11.8], [6.95, 10.35, 13.7]), T4 = [7.6, 9.85, 12.1, 14.3], tall = storeys([5.2, 8.6, 12.2], [7.2, 10.7, 14.1]), E81 = 14.6;
  const S81 = [...F81, ...tall, {sill: 14.7, head: 15.6, floor: 14.6}];
  cornerBody(b, [[8.63, -8.90], [-3.20, -8.30], [-3.80, -7.70], [-3.50, -3.70], [-4.30, -3.40], [-5.72, 11.62]], 9, tiles(E81, 17.8, 2.6), BROWN);
  loose(b, STREET, [[[8.63, -8.90], [-3.20, -8.30]], [[-3.80, -7.70], [-3.50, -3.70]], [[-3.50, -3.70], [-5.72, 11.62]], [[-5.72, 11.62], [-6.59, 20.18]], [[-5.44, 20.29], [-6.20, 27.30]], [[-7.30, 27.20], [-8.10, 35.40]], [[-8.10, 35.40], [-9.00, 43.60]], [[-7.80, 43.70], [-8.54, 50.65]], [[-9.70, 50.53], [-10.57, 59.06]]], [
    {k: BROWN, S: S81.slice(0, 3), e: E81, slope: tiles(E81, 17.8, 2.6), foot: 3.9, heads: FLAT, bare: true, bays: [...on([0], [{t: 2.7, w: 0.95}, {t: 1.7, w: 0.95}, {t: 3.7, w: 0.95}, {t: 9.0, w: 1.25}, {t: 10.7, w: 1.25}]), ...on([1, 2], [{t: 1.05, w: 0.5}, {t: 2.7, w: 1.4}, {t: 4.3, w: 0.5}, {t: 9.0, w: 1.25}, {t: 10.7, w: 1.25}])],
      tops: [{m: 2.75, half: [[2.4, 14.7], [2.4, 17.5], [1.9, 17.5], [0.4, 20.6], [0.4, 20.9]], w: 0.95, y: [15.4, 16.6], hoist: false}], more: gutter(E81, [[-0.05, 0.35], [5.15, 11.9]]), ends: [0, 2.6], g: {street: 'Stadionweg', paint: [[0.3, 11.5]], col: STONE, shops: [shop(1.2, 2.8, GREY, 0.8, 2.9, 0.4), shop(3.4, 5.0, GREY, 0.8, 2.9, 0.4), shop(8.2, 9.6, GREY, 0.8, 2.9, 0.4), shop(10.0, 11.4, GREY, 0.8, 2.9, 0.4)], doors: doors(5.9, 1, 'dark', 1.2)}},
    {k: BROWN, S: F81, e: E81, slope: tiles(E81, 17.8, 2.6), foot: 3.9, heads: FLAT, bare: true, bays: [{t: 1.2, w: 1.3}, {t: 3.0, w: 0.4, raise: 1.5}], more: gutter(E81), g: {paint: [[0, 4]], col: STONE, shops: [shop(0.6, 3.6, GREY, 0.8, 2.9, 0.4)]}},
    {k: BROWN, S: S81, e: E81, slope: tiles(E81, 17.8, 2.6), foot: 3.9, heads: FLAT, bare: true, bays: [...on([0, 1, 2], at(T4, 1.25)), ...on([3, 4, 5], [{t: 2.75, w: 1.45, grid: true}]), ...on([1, 2], [{t: 5.45, w: 0.42}])], tops: [{m: 2.6, half: [[2.25, 14.7], [2.25, 17.5], [1.8, 17.5], [0.4, 20.6], [0.4, 20.9]], w: 1.1, n: 2, y: [15.9, 17.0], round: true, hoist: false}],
      more: all(gutter(E81, [[-0.05, 0.35], [4.85, 15.5]]), boxDormer(E81, 17.8, 2.6, 9.85, 1.3, 1, 15.2, 16.6), boxDormer(E81, 17.8, 2.6, 14.0, 1.5, 1, 15.2, 16.6), bay(b, BROWN, pointed(5.45, 1.3, 0.55), [[4.95, 6.2]], 4.6, 6.5, {lid: 0.12})),
      g: {paint: [[0, 15.4]], col: PAINT, shops: [shop(2.9, 6.4, GREY, 0.7, 2.9, 0.35), shop(9.2, 10.9, GREY, 0.7, 2.9, 0.35)], doors: [...doors(0.9, 1, 'dark', 1.5), ...doors(7.1, 1, 'dark', 1.4), ...doors(11.5, 1, 'dark', 1.2)], windows: [win(14.0, 1.4, 1.0, 2.9)]}},
    {k: BROWN, S: F81, e: E81, slope: tiles(E81, 17.8, 2.6), foot: 3.9, heads: FLAT, deep: 13.2, bays: at([1.3, 3.55], 1.25), more: all(gutter(E81), boxDormer(E81, 17.8, 2.6, 3.55, 1.2, 1, 15.2, 16.5), ...F81.map(f => bay(b, WHITE, pointed(6.3, 1.7), [[f.sill, f.head - 0.02]], f.sill - 0.25, f.head + 0.25, {lid: 0.14}))),
      g: {paint: [[0, 8.6]], col: PAINT, windows: [win(1.3, 1.3, 0.9, 3.0), win(3.55, 1.3, 0.9, 3.0), win(6.3, 1.5, 0.9, 3.0)]}},
    recess, front1930(8.24, 2.9, 6.45, true), front1930(8.25, 6.1, 2.55, true), recess, front1930(8.57, 3.2, 6.95, true),
  ]);
}
export function buildBeethoven93Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[-7.14, -12.84], [-7.97, -4.30]], [[-6.87, -4.20], [-7.57, 2.70]], [[-8.72, 2.62], [-9.60, 11.25]], [[-9.60, 11.25], [-10.48, 19.89]], [[-9.33, 20.01], [-10.07, 27.10]], [[-11.17, 27.00], [-12.07, 35.50]], [[-12.07, 35.50], [-12.97, 43.90]], [[-11.77, 44.00], [-12.47, 50.80]], [[-13.63, 50.63], [-14.49, 59.07]]], [
    front1930(8.58, 6.25, 2.6, false), recess, front1930(8.67, 3.2, 7.0, false), front1930(8.68, 5.8, 2.6, false), recess, front1930(8.55, 2.85, 6.45, false), front1930(8.45, 5.6, 2.1, true), recess, front1930(8.48, 3.1, 6.75, true),
  ]);
}

/* Nos. 105-119 (1931): the top floor white with tile fields, three-cornered roof windows, pointed bays at the corners. */
export function buildBeethoven105Row(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([4.95, 8.0, 11.15], [6.6, 9.65, 12.7]), E = 13.75, slope = tiles(E, 16.95, 2.9), T: Light = [11.15, 12.7];
  const top = (W: number, lights: [number, number][], red: number[]): Piece => all(panel(0, W, 10.95, 13.4, TRIM, lights, T), p => { for (const t of red) p.face(rect(t - 0.42, t + 0.42, 11.1, 12.7), [], 0.07, TERRA); });
  const corner = (t: number): Piece[] => S.map((f, i) => bay(b, WHITE, pointed(t, 1.9, 0.85), [[f.sill, f.head]], f.sill - 0.2, i > 1 ? E - 0.1 : f.head + 0.2, {lid: 0.14}));
  const h = (W: number, wide: number[], lights: [number, number][], red: number[], tri: number[], g: Line['g'], more: Piece[] = [], o: Partial<Line> = {}): Line => ({k: BROWN, S, e: E, slope, foot: 3.9, doorTop: 2.9, heads: FLAT, deep: 11.8, bays: [...on([0, 1], wide.map(t => ({t, w: 2.1}))), ...lights.flatMap(([t, w]): Bay[] => w > 1.3 ? [-1, 0, 1].map((j): Bay => ({t: t + j * w / 3, w: w / 3 - 0.03, floors: [2]})) : [-0.5, 0.5].map((j): Bay => ({t: t + j * w / 2, w: w / 2 - 0.03, floors: [2]})))],
    more: all(gutter(E), top(W, lights, red), course([4.35], BAND, 0.5, 0.05), course([3.6], STONE, 0.26, 0.3), triangles(E, tri), ...more), g, ...o});
  const home = (ts: number[], ds: number[]): Line['g'] => ({windows: ts.flatMap(t => [win(t - 0.68, 0.62, 1.1, 3.0), win(t, 0.62, 1.1, 3.0), win(t + 0.68, 0.62, 1.1, 3.0)]), doors: ds.flatMap(t => doors(t, 1, WOOD, 0.95))});
  cornerBody(b, [[-12.60, 38.45], [-13.22, 46.78], [1.00, 46.00]], 7, tiles(12.3, 15.1, 2.6), BROWN);
  loose(b, STREET, [[[-7.30, -13.50], [-8.20, -5.00]], [[-7.00, -4.90], [-7.72, 2.00]], [[-8.87, 1.88], [-9.74, 10.35]], [[-9.74, 10.35], [-10.89, 21.58]], [[-10.89, 21.58], [-12.00, 32.45]], [[-11.80, 32.50], [-12.60, 38.45]], [[-12.60, 38.45], [-13.22, 46.78]], [[-13.22, 46.78], [1.00, 46.00]]], [
    front1930(8.55, 6.0, 2.5, true), recess,
    h(8.5, [6.7], [[6.7, 2.2]], [4.6], [3.0, 5.5, 7.9], {piers: true, shops: [shop(2.1, 4.4, GREY, 0.6, 3.0, 0.45), shop(5.0, 8.0, GREY, 0.6, 3.0, 0.45)], doors: doors(0.5, 1, 'dark', 1.0)}, corner(2.95)),
    h(11.29, [2.2, 5.8, 9.5], [[2.0, 2.0], [4.0, 0.85], [6.0, 2.0], [7.75, 0.85], [9.7, 2.0]], [0.55], [0.4, 5.5, 7.4, 9.2], home([4.6, 8.6], [1.4, 6.3])),
    h(10.95, [2.0, 5.7], [[2.0, 2.0], [4.0, 0.85], [6.0, 2.0]], [0.45, 7.7], [2.4, 4.3, 6.2], home([2.2, 6.3], [4.3, 9.1]), corner(9.7), {deep: 6.2}),
    {k: BROWN, S: storeys([5.0, 8.0, 11.1], [6.5, 9.5, 12.6]), e: 14.0, slope: tiles(14, 16.6, 2.6), foot: 3.8, doorTop: 2.8, heads: FLAT, deep: 6, bays: at([1.6, 4.4], 1.3), tops: [{m: 3.0, half: [[2.95, 14.1], [2.95, 14.8], [0.15, 22.6]], w: 1.1, y: [15.4, 16.8], coping: TRIM}], more: all(course([3.55], STONE, 0.24, 0.3), course([4.3], BAND, 0.45, 0.05)), g: {windows: [1.5, 2.6, 3.7, 4.8].map(t => win(t, 0.8, 1.1, 2.8))}},
    {k: BROWN, S: storeys([5.0, 7.75, 10.3], [6.2, 8.95, 11.6]), e: 12.3, slope: tiles(12.3, 15.1, 2.6), ends: [0, 2.6], foot: 3.8, doorTop: 2.8, heads: FLAT, bays: [{t: 1.6, w: 0.9}, ...[2.9, 3.8, 4.7].map((t): Bay => ({t, w: 0.85}))], bare: true, more: all(gutter(12.3), triangles(12.3, [2.7, 4.3, 5.9], 1.15, 0.95), course([3.55], STONE, 0.24, 0.3), course([4.3], BAND, 0.45, 0.05), p => { for (const y of [4.0, 6.75, 9.3]) { p.box(2.1, 6.9, y, y + 0.95, 0, 0.7, 'brick'); p.box(2.1, 6.9, y + 0.95, y + 1.0, 0.55, 0.74, STONE); } }),
      g: {shops: [shop(1.6, 4.4, PAINT, 0.9, 2.8, 0.2)], doors: doors(5.9, 1, PAINT, 0.95), windows: [win(7.4, 0.7, 0.9, 2.8)]}},
    {k: BROWN, S: storeys([4.9, 8.0, 11.4], [6.5, 9.7, 13.2]), e: 12.3, slope: tiles(12.3, 15.1, 2.6), ends: [2.6, 0], foot: 3.8, doorTop: 2.8, heads: FLAT, bare: true, bays: [...on([0, 1], [{t: 5.0, w: 1.35}, {t: 6.7, w: 0.95}]), ...on([0, 1], [-1, 0, 1].map((j): Bay => ({t: 12.0 + j * 0.7, w: 0.66})))], tops: [{m: 5.7, half: [[3.1, 12.5], [3.1, 13.6], [0.15, 18.9]], w: 1.35, at: 5.0, also: [[6.7, 0.95]], y: [11.4, 13.1]}],
      more: all(gutter(12.3, [[-0.05, 2.6], [8.8, 14.3]]), course([3.55], STONE, 0.24, 0.3), course([4.3], BAND, 0.45, 0.05), piers([5.95], 4, 13.9, 0.3, 0.25, BAND)), g: {street: 'Beethovenstraat', shops: [shop(4.4, 7.6, PAINT, 0.8, 2.8, 0.2)], doors: [...doors(1.5, 1, PAINT, 1.0), ...doors(12.4, 1, WOOD, 1.0)], windows: [win(9.6, 0.62, 1.0, 2.8), win(10.3, 0.62, 1.0, 2.8), win(11.0, 0.62, 1.0, 2.8)]}},
  ]);
}

/* Nos. 112-156 (1931): two and two about a stone portico under one hipped roof; lower links with canted bays between them. */
const C = storeys([4.45, 7.65, 10.85], [6.4, 9.6, 12.8]), EC = 16.35, LINK = 14.7, LIGHTS: Light[] = [[1.15, 3.0], [4.45, 6.35], [7.65, 9.6], [10.85, 12.75]];
const home1931 = (W: number, s: 1 | -1, o: Partial<Line> = {}): Line => { const f = (t: number) => s > 0 ? t : W - t, T = [1.85, 4.05, 6.2].map(f);
  return hipped({k: BROWN, S: C, e: EC, slope: tiles(EC, 18.6, 2.4), foot: 3.75, doorTop: 2.45, heads: FLAT, deep: 14, bays: [...on([0], at(T.slice(0, 2), 1.3)), ...on([1, 2], at(T, 1.3))],
    more: all(gutter(EC), attic(14.85, 15.95, [4.1, 6.25].map(f)), ears(T.slice(0, 2), [4.45], 1.3), ears(T, [7.65, 10.85], 1.3), portico(s > 0 ? W : 0, s > 0 ? -1 : 1), doorArch(f(1.45), 0.95, 2.45, 'sandstone'), course([0.05], GREY, 0.75, 0.05, s > 0 ? [2.1, 4.4] : [W - 4.4, W - 2.1])),
    g: {windows: [win(f(3.7), 1.25, 1.25, 3.05), win(f(5.0), 1.25, 1.25, 3.05)], doors: doors(f(1.45) - 0.47, 1, WOOD, 0.95)}, ...o}, s > 0, s < 0); };
const link = (b: BuildingTools, s: 1 | -1): Line => { const f = (l: Pt[]): Pt[] => s > 0 ? l : l.map(([t, o]): Pt => [3.28 - t, o]).reverse();
  return {k: BROWN, S: C, e: LINK, slope: tiles(LINK, 16.7, 2.0), foot: 3.75, heads: FLAT, deep: 14, bays: [], more: all(gutter(LINK), bay(b, BROWN, f([[0.02, 0], [0.8, 0.7], [2.3, 0.74], [2.95, 0.1], [3.27, 0.1]]), LIGHTS, 0, LINK - 0.36, {base: 0.95}), p => { const [a, z] = s > 0 ? [0.4, 3.26] : [0.02, 2.88]; p.box(a, z, 3.35, 3.55, 0, 0.86, STONE); }), g: {}}; };
export function buildBeethoven148Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[5.41, 5.50], [5.74, 2.25]], [[5.74, 2.25], [6.50, -5.42]], [[6.50, -5.42], [7.27, -13.12]], [[7.27, -13.12], [7.60, -16.38]], [[7.60, -16.38], [7.93, -19.64]], [[7.93, -19.64], [8.73, -27.35]], [[8.73, -27.35], [9.53, -35.07]], [[9.53, -35.07], [9.92, -38.45]], [[9.92, -38.45], [10.32, -41.82]], [[10.32, -41.82], [11.08, -49.50]]], [
    link(b, -1), home1931(7.71, 1), home1931(7.74, -1), link(b, 1), link(b, -1), home1931(7.75, 1), home1931(7.76, -1), link(b, 1), link(b, -1), home1931(7.72, 1)]);
}
export function buildBeethoven128Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[4.36, 5.66], [5.13, -2.03]], [[5.13, -2.03], [5.46, -5.29]], [[5.46, -5.29], [5.79, -8.55]], [[5.79, -8.55], [6.56, -16.24]], [[6.56, -16.24], [7.33, -23.94]], [[7.33, -23.94], [7.56, -27.25]], [[7.56, -27.25], [7.80, -30.57]], [[7.80, -30.57], [8.61, -38.17]], [[8.61, -38.17], [9.41, -45.77]], [[9.41, -45.77], [9.75, -49.20]]], [
    home1931(7.73, -1), link(b, 1), link(b, -1), home1931(7.73, 1), home1931(7.74, -1), link(b, 1), link(b, -1), home1931(7.64, 1), home1931(7.64, -1), link(b, 1)]);
}

/* Nos. 160-168 (1931): brick bays with white lights, box dormers; and nos. 152-156 of the street's other design. */
export function buildBeethoven168Row(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([4.6, 7.75, 11.05], [6.4, 9.65, 12.95]), E = 14.5, slope = tiles(E, 16.9, 2.4), ALL: Light[] = [[1.25, 3.0], [4.6, 6.4], [7.75, 9.65], [11.05, 13.0]], bays = (ts: number[], w = 2.95): Piece => all(...ts.map(t => bay(b, BROWN, canted(t, w, 0.55, 0.48), ALL, 0, 13.5, {lid: 0.22, base: 0.9})), p => { for (const t of ts) p.box(t - w / 2 + 0.2, t + w / 2 - 0.2, 3.25, 3.42, 0, 0.72, STONE); });
  const lines = (ts: number[]): Piece => stripes(ts, [1.2, 1.75, 2.3], 1.7, STONE);
  const h = (ts: number[], ds: number[], o: Partial<Line> = {}): Line => ({k: BROWN, S, e: E, slope, foot: 3.8, doorTop: 2.5, heads: FLAT, deep: 11.8, bays: [], more: all(gutter(E), lines([...ts, ...ts.map(t => t - 0.9), ...ts.map(t => t + 0.9), ...ds].sort((x, y) => x - y)), bays(ts), ...ts.map(t => boxDormer(E, 16.9, 2.4, t, 2.0, 3, 14.95, 16.1)), ...ds.map(t => doorArch(t, 0.95, 2.5)), p => { for (const t of ds) for (const s of [-0.35, 0.35]) p.face(rect(t + s - 0.13, t + s + 0.13, 4.6, 6.4), [], 0.02, 'green'); }), g: {doors: ds.flatMap(t => doors(t - 0.47, 1, 'dark', 0.95))}, ...o});
  cornerBody(b, [[-2.10, 9.10], [6.35, 8.61], [7.54, -3.39]], 8.5, slope, BROWN);
  loose(b, STREET, [[[-2.10, 9.10], [6.35, 8.61]], [[6.35, 8.61], [7.54, -3.39]], [[7.54, -3.39], [8.62, -14.30]], [[8.62, -14.30], [9.70, -25.30]], [[8.56, -25.41], [8.89, -28.66]], [[8.89, -28.66], [9.62, -36.02]], [[9.62, -36.02], [10.35, -43.37]], [[10.35, -43.37], [10.70, -46.65]]], [
    {k: BROWN, S, e: E, slope, ends: [0, 2.4], foot: 3.8, heads: FLAT, bare: true, bays: on([0], [{t: 6.7, w: 1.4}]), tops: [{m: 2.4, half: [[2.3, 14.6], [2.3, 15.2], [0.2, 19.5]], w: 0.5, y: [16.4, 17.0], hoist: false, coping: TRIM}], more: all(gutter(E, [[-0.05, 0.1], [4.7, 8.5]]), lines([1.6, 3.0, 6.4]), bay(b, BROWN, canted(2.4, 2.9, 0.7, 0.55), ALL, 0, 16.1, {base: 0.9}), checks(5.35, 5.96, 4.95, 4), checks(7.45, 8.26, 4.95, 4), course([4.2, 4.5], STONE, 0.12, 0.06, [5.4, 8.4])), g: {windows: [win(6.4, 1.5, 1.2, 3.0)]}},
    h([2.2], [], {bare: true, ends: [2.4, 0], S: storeys([4.45, 7.7, 10.95], [6.3, 9.55, 12.8]), bays: at([6.3, 8.2, 10.0], 1.2), more: all(gutter(E), lines([1.4, 2.9, 5.5, 7.4, 9.3, 10.8]), bays([2.2], 3.0), boxDormer(E, 16.9, 2.4, 3.6, 2.0, 3, 14.95, 16.1), boxDormer(E, 16.9, 2.4, 8.3, 2.0, 3, 14.95, 16.1), ears([6.3, 8.2, 10.0], [4.45, 7.7, 10.95], 1.2)), g: {windows: [win(7.4, 1.25, 1.3, 3.0), win(9.3, 1.0, 1.3, 3.0)], doors: [...doors(5.1, 1, 'dark', 0.85), ...doors(10.4, 1, PAINT, 0.85)]}}),
    h([2.35, 7.75], [5.2, 10.2]), h([2.3, 7.75], [5.1, 10.15]),
    link(b, -1), home1931(7.4, 1), home1931(7.39, -1), link(b, 1),
  ]);
}

/* Nos. 106-110 (1930) and Stadionweg 41-43: broad windows in three on stone ears, a chequered band. */
export function buildBeethoven110Row(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([4.75, 7.85, 10.95, 14.6], [6.45, 9.55, 12.75, 15.15]), E = 15.85, slope = tiles(E, 18.2, 2.6), three = (t: number, w = 3.0): Bay[] => on([0, 1, 2], [{t, w}]), all3: Light[] = [[4.75, 6.45], [7.85, 9.55], [10.95, 12.75]];
  const strip = (a: number, z: number): Bay[] => on([3], Array.from({length: Math.floor((z - a) / 1.75)}, (_, i): Bay => ({t: a + 1.75 * i + 0.8, w: 1.2})));
  cornerBody(b, [[8.00, -10.58], [8.88, -20.12], [6.50, -22.70], [-6.80, -21.90]], 8, slope, BROWN);
  loose(b, STREET, [[[5.98, 11.31], [8.00, -10.58]], [[8.00, -10.58], [8.88, -20.12]], [[8.88, -20.12], [6.50, -22.70]], [[6.50, -22.70], [-6.80, -21.90]]], [
    hipped({k: BROWN, S, e: E, slope, foot: 3.8, doorTop: 2.7, heads: FLAT, deep: 11.8, bays: [...three(13.9), ...three(19.1), ...strip(5.2, 21.5)], more: all(gutter(E), course([14.35], STONE, 0.14, 0.06), bay(b, BROWN, [[0.05, 0.3], [2.5, 0.4], [3.05, 0]], all3, 4.2, 13.2, {}), bay(b, BROWN, canted(6.9, 3.4, 0.6, 0.6), all3, 3.9, 13.2, {}), ears([13.9, 19.1], [4.75, 7.85, 10.95], 3.0), piers([16.5, 21.6], 4.6, 13, 0.3, 0.12, BAND), doorArch(10.4, 1.4, 2.6)),
      g: {paint: [[0, 9.4], [11.6, 21.9]], col: GREY, piers: true, shops: [shop(0.5, 3.0, GREY, 0.6, 3.1, 0.4), shop(5.2, 8.6, GREY, 0.6, 3.1, 0.4), shop(12.2, 15.6, GREY, 0.5, 2.8, 0.5), shop(17.2, 20.6, GREY, 0.5, 2.8, 0.5)], doors: doors(9.75, 1, 'dark', 1.3)}}, true, false),
    {k: BROWN, S, e: E, slope, foot: 3.8, heads: FLAT, bare: true, ends: [0, 1.1], bays: [...three(2.3), ...on([0, 1, 2, 3], [{t: 6.5, w: 0.9}]), ...on([3], [{t: 1.2, w: 1.2}, {t: 3.1, w: 1.2}])], more: all(gutter(E), course([14.35], STONE, 0.14, 0.06), ears([2.3], [4.75, 7.85, 10.95], 3.0), checks(4.2, 6.0, 4.8, 4), checks(7.0, 9.0, 4.8, 4)), g: {paint: [[0, 9.28]], col: GREY, shops: [shop(0.4, 4.2, GREY, 0.5, 2.8, 0.5), shop(5.4, 8.2, GREY, 0.5, 2.8, 0.5)]}},
    {k: BROWN, S, e: E, slope: tiles(E, 18.2, 2.6), foot: 3.8, heads: FLAT, bare: true, bays: [], more: all(gutter(E), bay(b, BROWN, [[0.25, 0], [0.45, 0.35], [3.05, 0.35], [3.25, 0]], all3, 4.2, 13.2, {})), ends: [1.1, 1.1], g: {street: 'Stadionweg', shops: [shop(0.9, 2.6, 'dark', 0.4, 2.8, 0.4)]}},
    {k: BROWN, S, e: E, slope, foot: 3.8, heads: FLAT, bare: true, ends: [1.1, 0], bays: [...on([0, 1, 2, 3], [{t: 2.8, w: 0.85}]), ...three(7.0), ...three(11.7, 2.9), ...strip(5.4, 13)], more: all(gutter(E), course([14.35], STONE, 0.14, 0.06), ears([7.0, 11.7], [4.75, 7.85, 10.95], 2.9), piers([9.3], 4.6, 13, 0.3, 0.12, BAND), checks(0.3, 2.3, 4.8, 4), checks(3.3, 5.3, 4.8, 4)), g: {street: 'Stadionweg', paint: [[0, 13.3]], col: GREY, shops: [shop(1.0, 3.4, GREY, 0.5, 2.8, 0.5), shop(4.4, 7.4, GREY, 0.5, 2.8, 0.5), shop(8.0, 10.2, GREY, 0.5, 2.8, 0.5)], doors: doors(11.4, 1, 'dark', 1.4)}},
  ]);
}

/* Nos. 86-96 (1939): French windows in white frames, round windows by the stairs, a flat roof on a broad overhang. */
export function buildBeethoven96Row(_w: number, _d: number, b: BuildingTools) {
  const w3 = [4.85, 7.95, 11.05], S = [...storeys(w3, w3.map(y => y + 1.85)), {sill: 14.2, head: 15.4, floor: 14.1}, ...storeys(w3.map(y => y - 0.4), w3.map(y => y + 1.85))], E = 17.5, FR: Light[] = w3.map(y => [y - 0.4, y + 1.85]);
  const wide = (t: number, w = 2.3): Bay[] => [-1, 0, 1].map((j): Bay => ({t: t + j * w / 3, w: w / 3 - 0.02}));
  const h = (big: Bay[], doorsAt: number[], small: Bay[], eyes: number[], g: Line['g']): Line => ({k: BROWN, S, e: E, slope: tiles(E, E + 0.1, 0.4), foot: 4.1, doorTop: 3.2, heads: FLAT, bare: true, bays: [...on([0, 1, 2], big), ...on([4, 5, 6], doorsAt.flatMap(t => wide(t))), ...on([3], small)], more: all(overhang(E, 1.1), french(doorsAt, FR, 2.3), rounds(eyes, [5.8, 8.9, 12.0]), course([3.95], STONE, 0.2, 0.12), p => { for (const t of eyes) { p.slab([[t, 14.2], [t + 0.6, 14.8], [t, 15.4], [t - 0.6, 14.8]], 0, 0.05, TRIM); p.face([[t, 14.36], [t + 0.44, 14.8], [t, 15.24], [t - 0.44, 14.8]], [], 0.06, 'green'); } }), g});
    cornerBody(b, [[-9.90, 6.60], [6.10, 5.70], [7.19, 4.66], [8.32, -6.49]], 9.5, tiles(E, E + 0.1, 0.4), BROWN);
  cornerBody(b, [[8.32, -6.49], [10.86, -31.67], [4.00, -32.40]], 6.8, tiles(E, E + 0.1, 0.4), BROWN);
  loose(b, STREET, [[[-9.90, 6.60], [6.10, 5.70]], [[6.10, 5.70], [7.19, 4.66]], [[7.19, 4.66], [8.32, -6.49]], [[8.32, -6.49], [10.86, -31.67]], [[10.86, -31.67], [4.00, -32.40]]], [
    h( [...wide(1.6), ...wide(9.6), ...wide(13.6)], [5.5], [1.6, 5.5, 9.6, 13.6].map(t => ({t, w: 1.5})), [], {col: STONE, paint: [[0, 15.9]], street: 'Stadionweg', piers: true, shops: [1.7, 3.4, 5.1, 6.8, 8.5, 10.2].map(t => shop(t, t + 1.2, STONE, 1.3, 3.5, 0.2)), doors: doors(12.6, 1, 'dark', 2.2)}),
    {...h([], [], [], [], {paint: [[0, 1.4]], col: STONE}), more: all(overhang(E, 0.9), course([3.95], STONE, 0.2, 0.12))},
    h([...wide(1.8), ...wide(9.2, 1.8)], [5.7], [{t: 2.0, w: 1.5}, {t: 5.8, w: 1.5}, {t: 9.3, w: 1.0}], [], {col: STONE, paint: [[0, 11.1]], piers: true, shops: [shop(0.6, 3.0, STONE, 0.7, 3.3, 0.3), shop(7.4, 8.8, STONE, 1.3, 3.3, 0.2)], doors: doors(9.7, 1, PAINT, 0.9)}),
    h([5.25, 19.2].flatMap(t => wide(t, 1.7)), [2.0, 10.1, 14.3, 22.5], [2.0, 10.1, 14.3, 22.5].map(t => ({t, w: 1.5})).concat([5.25, 19.2].map(t => ({t, w: 1.0}))), [7.45, 17.0], {col: STONE, paint: [[0, 25.2]], shops: [shop(0.6, 3.0, STONE, 0.5, 3.0, 0.7), shop(3.3, 5.6, STONE, 0.5, 3.0, 0.7), shop(6.6, 10.8, STONE, 0.5, 3.0, 0.7), shop(13.4, 17.8, STONE, 0.5, 3.0, 0.7), shop(19.0, 21.6, STONE, 0.5, 3.0, 0.7), shop(21.9, 24.4, STONE, 0.5, 3.0, 0.7)], doors: doors(11.4, 2, WOOD, 0.8)}),
    h([{t: 1.5, w: 1.0}], [5.2], [{t: 1.5, w: 1.0}, {t: 5.2, w: 1.5}], [], {col: STONE, paint: [[0, 6.8]], shops: [shop(0.5, 3.0, STONE, 0.5, 3.0, 0.7), shop(3.8, 6.3, STONE, 0.5, 3.0, 0.7)]}),
  ]);
}

/* Nos. 62-80 (1930): a yellow-striped top floor, tall glazed stairs shared by two houses. */
export function buildBeethoven80Row(_w: number, _d: number, b: BuildingTools) {
  const S = [...storeys([4.65, 7.75, 10.85], [6.4, 9.5, 12.55]), {sill: 5.55, head: 11.0, floor: 5.5}, {sill: 4.6, head: 5.35, floor: 4.5}], E = 13.25, R = 16.4, L = 2.9;
  const h = (W: number, wide: number, two: number[], stairs: number[], shops: Pt[], o: Partial<Line> = {}, small?: number, big?: number): Line => ({k: BROWN, S, e: E, slope: tiles(E, R, L), foot: 4.0, doorTop: 2.8, heads: FLAT, deep: 11.2, bays: [...on([0, 1, 2], [...at(two, 1.75), {t: wide, w: 3.15}]), ...on([3, 4], at(stairs, 0.8))],
    more: all(gutter(E), (p, V) => { const clear = [...two.map((t): Pt => [t, 1.95]), [wide, 3.35] as Pt].sort((a, c) => a[0] - c[0]); for (const y of [11.1, 11.55, 12.0, 12.45]) { let a = 0.03; for (const [t, w] of [...clear, [V + 1, 2] as Pt]) { const z = Math.min(V - 0.03, t - w / 2); if (z - a > 0.1) p.box(a, z, y, y + 0.22, 0, 0.04, 'gold'); a = t + w / 2; } } }, course([10.65], STONE, 0.12, 0.06, !stairs.length ? [0, W] : stairs[0] < 3 ? [stairs[stairs.length - 1] + 0.5, W] : [0, stairs[0] - 0.5]), stairBars(stairs, 5.55, 11.0, 0.8), course([3.75], STONE, 0.2, 0.18),
      ...(small ? [boxDormer(E, R, L, small, 0.75, 1, 14.1, 15.1)] : []), ...(big ? [boxDormer(E, R, L, big, 2.4, 2, 14.1, 15.5)] : [])),
    g: {paint: [[0, W]], col: GREY, shops: shops.map(([a, z]) => shop(a, z, 'dark', 0.5, 2.8, 0.75)), doors: stairs.map(t => doors(t - 0.4, 1, 'dark', 0.78)[0])}, ...o});
  cornerBody(b, [[-2.30, 8.00], [8.88, 9.13], [10.12, -3.24]], 8, tiles(E, R, L), BROWN); cornerBody(b, [[13.71, -38.82], [14.90, -50.68], [3.50, -51.80]], 8, tiles(E, R, L), BROWN);
  loose(b, STREET, [[[-2.30, 8.00], [8.88, 9.13]], [[8.88, 9.13], [10.12, -3.24]], [[10.12, -3.24], [11.32, -15.10]], [[11.32, -15.10], [12.52, -26.96]], [[12.52, -26.96], [13.71, -38.82]], [[13.71, -38.82], [14.90, -50.68]], [[14.90, -50.68], [3.50, -51.80]]], [
    h(11.2, 4.6, [1.4, 9.6], [], [[0.8, 5.4], [6.2, 10.4]], {ends: [0, L], bare: true}),
    h(12.43, 4.2, [7.75, 10.6], [0.55, 1.5], [[2.6, 5.8], [6.4, 11.6]], {ends: [L, 0], bare: true}),
    h(11.92, 7.15, [0.9, 3.7], [10.45, 11.35], [[0.5, 4.4], [4.9, 9.4]], {}, 7.0, 10.6),
    h(11.92, 3.9, [7.2, 10.05], [0.55, 1.45], [[2.3, 6.0], [6.5, 11.4]], {}, 3.7),
    h(11.92, 7.95, [1.65, 4.45], [11.05], [[1.4, 5.2], [5.6, 10.0]], {}, 7.8),
    h(11.92, 4.15, [7.65, 10.45], [0.5, 1.35], [[2.3, 6.0], [6.5, 11.4]], {ends: [0, L], bare: true}, 4.1),
    h(11.45, 8.6, [1.9, 5.2], [], [[0.8, 4.6], [5.4, 10.4]], {ends: [L, 0], bare: true}),
  ]);
}

/* Nos. 3-9 (1939): a brown field of broad windows between black bays, the top floor set back over them, a stair behind an opening. */
export function buildBeethoven3Row(_w: number, _d: number, b: BuildingTools) {
  const s4 = [4.7, 7.75, 10.8, 13.85], h4 = [6.6, 9.7, 12.75, 15.8], S = storeys(s4, h4), E = 17.3, lit: Light[] = s4.slice(0, 3).map((y, i): Light => [y, h4[i]]);
  const three = (t: number, w: number, n = 3): Bay[] => Array.from({length: n}, (_, j): Bay => ({t: t - w / 2 + w / n * (j + 0.5), w: w / n - 0.02}));
  const dark = (a: number, z: number, t: number, w: number): Piece => all(panel(a, z, 4.05, 13.55, BAND, [[t, w]], lit, 0.09), p => { p.box(a, z, 13.45, 13.6, 0, 0.14, STONE); for (let x = a + 0.1; x < z; x += 0.24) p.bar(x, 0.1, 13.6, 14.55, 0.03, 'green'); p.box(a, z, 14.5, 14.58, 0.06, 0.13, 'green'); p.slab(rect(a, z, 13.6, 16.9), 0, 0.02, 'gold', [rect(t - w / 2, t + w / 2, 13.7, 15.82)]); });
  const h = (W: number, field: number[], half: [number, number], stair: number, sides: [number, number, number, number][], g: Line['g'], bare = false): Line => ({k: {...BROWN, wall: 'sandstone', arch: 'sandstone'}, S, e: E, slope: tiles(E, E + 0.1, 0.4), foot: 4.0, heads: FLAT, deep: 12, bare, bays: [...on([1, 2, 3], field.flatMap(t => three(t, 2.55))), ...on([0], [field[0], field[3]].flatMap(t => three(t, 2.55))), ...on([0], half.flatMap(t => three(t, 1.7, 2))), ...on([0, 1, 2, 3], sides.flatMap(([, , t, w]) => three(t, w)))],
    more: all(overhang(E, 0.9), ...sides.map(q => dark(...q)), p => { p.face(rect(stair - 0.7, stair + 0.7, 4.05, 6.5), [], 0.015, 'green'); p.box(stair - 0.85, stair + 0.85, 6.5, 6.65, 0, 0.2, STONE); }), g});
  const shops = (l: Pt[], stair: number): Line['g'] => ({col: PAINT, shops: l.map(([a, z]) => shop(a, z, PAINT, 0.5, 3.1, 0.6)), doors: doors(stair - 0.6, 1, 'dark', 1.2)}), clip = (W: number, g: Line['g']): Line['g'] => ({...g, paint: [[0, W]]});
  const flat = tiles(E, E + 0.1, 0.4), wall: Look = {...BROWN, wall: 'sandstone', arch: 'sandstone'};
  cornerBody(b, [[3.20, -9.40], [-3.73, -14.19], [-16.10, 3.94]], 8, flat, wall); cornerBody(b, [[-28.48, 22.10], [-38.38, 36.61], [-39.80, 41.30], [-34.00, 45.20]], 7, flat, wall);
  loose(b, STREET, [[[3.20, -9.40], [-3.73, -14.19]], [[-3.73, -14.19], [-16.10, 3.94]], [[-16.10, 3.94], [-28.48, 22.10]], [[-28.48, 22.10], [-38.38, 36.61]], [[-38.38, 36.61], [-39.80, 41.30]], [[-39.80, 41.30], [-34.00, 45.20]]], [
    {k: wall, S, e: E, slope: flat, foot: 4.0, heads: FLAT, bare: true, bays: [...three(1.4, 2.5), ...three(4.8, 2.4)], more: overhang(E, 0.9), g: {paint: [[0, 8.4]], col: PAINT, shops: [shop(0.6, 3.6, PAINT, 0.5, 3.1, 0.6), shop(4.2, 7.6, PAINT, 0.5, 3.1, 0.6)]}},
    h(21.95, [6.35, 9.5, 12.6, 15.75], [9.1, 13.1], 11.1, [[0, 4.3, 2.0, 3.7], [17.7, 21.93, 19.9, 3.7]], clip(21.9, shops([[0.6, 4.2], [4.9, 10.0], [12.4, 16.6], [17.6, 21.2]], 11.1)), true),
    h(21.98, [6.35, 9.5, 12.6, 15.75], [9.1, 13.1], 11.1, [[0, 4.6, 2.3, 3.8], [17.9, 21.95, 20.0, 3.7]], clip(21.9, shops([[0.8, 4.4], [5.4, 9.7], [12.5, 17.2], [18.3, 21.4]], 11.1))),
    h(17.56, [6.3, 9.5, 12.65, 15.9], [9.1, 13.1], 11.15, [[0, 4.2, 2.0, 3.8]], clip(17.5, shops([[0.4, 3.9], [4.9, 9.8], [12.6, 17.0]], 11.15)), true),
    {k: wall, S, e: E, slope: flat, foot: 4.0, heads: FLAT, bare: true, bays: three(2.6, 3.9), more: all(overhang(E, 0.9), dark(0, 4.88, 2.6, 3.9)), g: {paint: [[0, 4.85]], col: PAINT, shops: [shop(0.6, 4.4, PAINT, 0.5, 3.1, 0.6)]}},
    {k: wall, S, e: E, slope: flat, foot: 4.0, heads: FLAT, bare: true, bays: three(2.1, 2.55), more: overhang(E, 0.9), g: {paint: [[0, 3.8]], col: PAINT, shops: [shop(0.5, 3.4, PAINT, 0.5, 3.1, 0.6)]}},
  ]);
}

/* Nos. 11-13 (1928): black-brown brick, white bays. */
export function buildBeethoven11(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([6.2, 9.25, 12.35, 15.3], [7.9, 10.95, 14.0, 16.3]), k: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, tri = (t: number): Bay[] => on([0, 1, 2], [-1, 0, 1].map((j): Bay => ({t: t + j * 0.76, w: 0.74})));
  const lit: Piece[] = [0, 1, 2].flatMap(i => [bay(b, WHITE, canted(6.0, 2.7, 0.55, 0.45), [[S[i].sill, S[i].head]], S[i].sill - 0.35, S[i].head + 0.38, {lid: 0.14})]), side: Piece[] = [0, 1, 2].map(i => bay(b, WHITE, canted(1.75, 2.3, 0.5, 0.4), [[S[i].sill, S[i].head]], S[i].sill - 0.35, S[i].head + 0.38, {lid: 0.14}));
  loose(b, STREET, [[[-2.37, -9.89], [-6.93, -3.32]], [[-6.93, -3.32], [-8.94, -0.42]]], [
    {k, S, e: 18.0, slope: tiles(18.0, 20.3, 2.2), foot: 4.2, heads: FLAT, deep: 9, bays: [...tri(2.2), ...on([3], [{t: 1.3, w: 0.6}, {t: 3.0, w: 0.6}, {t: 5.2, w: 0.5}, {t: 6.9, w: 0.5}])], more: all(...lit, piers([1.3, 1.75, 2.2, 2.65, 3.1], 4.5, 5.2, 0.18, 0.1, STONE), course([17.8], BAND, 0.2, 0.12)), g: {paint: [[0, 5]], col: STONE, shops: [shop(0.7, 4.2, 'dark', 0.6, 2.9, 0.6)], doors: doors(5.9, 1, 'dark', 1.2)}},
    {k, S, e: 15.6, slope: tiles(15.6, 17.6, 1.8), foot: 4.2, heads: FLAT, deep: 9, bays: [], more: all(...side, boxDormer(15.6, 17.6, 1.8, 2.2, 2.0, 3, 16.0, 17.1)), g: {shops: [shop(0.5, 3.0, 'dark', 0.6, 3.2, 0.4)]}},
  ]);
}

/* Nos. 23-27 (1929), a street corner. */
export function buildBeethoven23(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([7.0, 10.0, 12.9], [8.4, 11.4, 14.3]), k: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, E = 15.6, slope = tiles(E, 17.8, 2.0), lit = (t: number): Piece => all(...S.map(f => bay(b, WHITE, canted(t, 2.2, 0.45, 0.25), [[f.sill, f.head]], f.sill - 0.35, f.head + 0.38, {lid: 0.14}))), two = (t: number): Bay[] => [{t: t - 0.42, w: 0.8}, {t: t + 0.42, w: 0.8}];
  cornerBody(b, [[-0.80, -8.90], [-4.20, -4.00], [-7.15, 0.85], [-2.62, 4.19]], 5.5, slope, k);
  loose(b, STREET, [[[-0.80, -8.90], [-4.20, -4.00]], [[-4.20, -4.00], [-7.15, 0.85]], [[-7.15, 0.85], [-2.62, 4.19]]], [
    {k, S, e: E, slope, foot: 5.2, heads: FLAT, bare: true, bays: [{t: 5.35, w: 0.8, grid: true}], more: lit(1.55), g: {shops: [shop(0.5, 4.3, 'dark', 1.0, 3.6, 0.8)]}},
    {k, S, e: E, slope, foot: 5.2, heads: FLAT, bare: true, ends: [0, 2.0], bays: [{t: 0.6, w: 0.8, grid: true}], more: lit(3.9), g: {shops: [shop(1.0, 3.0, 'dark', 0.8, 2.7, 0.8)], doors: doors(3.7, 1, 'dark', 1.0)}},
    {k, S, e: E, slope, foot: 5.2, heads: FLAT, bare: true, ends: [2.0, 0], bays: two(1.4), more: () => {}, g: {shops: [shop(0.5, 3.9, TERRA, 0.6, 2.7, 0.7)], windows: [win(0.9, 0.4, 4.0, 4.7), win(2.2, 0.4, 4.0, 4.7)]}},
  ]);
}

/* No. 40 (1928), a street corner: a brick bay with a rounded front. */
export function buildBeethoven40(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([4.6, 7.6, 10.6], [6.6, 9.6, 12.5]), E = 13.1, slope = tiles(E, 15.9, 2.2), k: Look = {...BROWN, wall: 'sandstone', arch: 'sandstone'}, RB: Pt[] = [[3.3, 0], [3.75, 0.5], [4.65, 0.8], [5.55, 0.8], [6.1, 0.35], [6.15, 0]];
  cornerBody(b, [[-6.30, 7.64], [5.32, 6.99], [9.64, 0.65], [-0.10, -6.00]], 6.5, slope, k);
  loose(b, STREET, [[[5.32, 6.99], [9.64, 0.65]], [[9.64, 0.65], [-0.10, -6.00]]], [
    {k, S, e: E, slope, foot: 4.2, heads: FLAT, bare: true, ends: [1.08, 2.2], bays: [...at([1.6], 1.15), ...on([2], [{t: 4.2, w: 1.15}])], more: all(gutter(E), bay(b, k, RB, [[4.6, 6.6], [7.6, 9.6]], 4.3, 10.4)), g: {shops: [shop(0.5, 6.8, 'dark', 0.5, 2.8, 0.9)]}},
    {k, S, e: E, slope, foot: 4.2, heads: FLAT, bare: true, ends: [2.2, 0], bays: [{t: 0.8, w: 0.95}, {t: 2.4, w: 1.15}, {t: 4.9, w: 1.75}, {t: 9.6, w: 1.1}, {t: 10.9, w: 1.1}], more: all(gutter(E), p => { for (const f of S) { p.box(8.9, 11.6, f.sill - 0.75, f.sill - 0.6, 0, 0.8, STONE); for (let x = 8.95; x < 11.6; x += 0.22) p.bar(x, 0.75, f.sill - 0.6, f.sill + 0.35, 0.03, 'green'); p.box(8.9, 11.6, f.sill + 0.33, f.sill + 0.38, 0.72, 0.79, 'green'); } }), g: {shops: [shop(4.4, 8.4, 'dark', 0.5, 2.8, 0.9), shop(9.0, 11.4, 'dark', 0.5, 2.8, 0.9)]}},
  ]);
  // the other street front of the same corner: the dry cleaner's black shop, a stone porch with the house door, one more shop
  loose(b, STREET, [[[-6.30, 7.64], [5.32, 6.99]]], [
    {k, S, e: E, slope, foot: 4.2, heads: FLAT, bare: true, ends: [0, 1.08], bays: at([1.05, 3.15, 5.35, 7.65, 9.9], 1.3), more: all(gutter(E), course([4.2], STONE, 0.12, 0.08), p => { p.slab(rect(4.35, 8.1, 0.05, 4.2), 0, 0.12, STONE, [rect(5.65, 6.8, 0.05, 2.9)]); for (const t of [5.15, 7.3]) for (const y of [0.9, 1.35, 1.8, 2.25]) p.box(t - 0.16, t + 0.16, y, y + 0.32, 0.1, 0.14, 'green'); for (let i = 0; i < 5; i++) p.box(5.05 + i * 0.5, 5.4 + i * 0.5, 3.05, 3.4, 0.1, 0.14, 'green'); }),
      g: {street: 'Beethovenstraat', shops: [shop(0.25, 4.1, 'dark', 0.4, 2.8, 0.9), shop(8.4, 11.3, 'dark', 0.5, 2.8, 0.9)], doors: doors(5.8, 1, 'dark', 0.85)}, doorTop: 2.8},
  ]);
}

export const BEETHOVENSTRAAT: Record<string, (w: number, d: number, b: BuildingTools) => void> = {
  'bee-81-91': buildBeethoven81Row, 'bee-93-103': buildBeethoven93Row, 'bee-105-119': buildBeethoven105Row, 'bee-148-132': buildBeethoven148Row, 'bee-128-112': buildBeethoven128Row, 'bee-168-152': buildBeethoven168Row, 'bee-110-106': buildBeethoven110Row,
  'bee-96-86': buildBeethoven96Row, 'bee-80-62': buildBeethoven80Row, 'bee-3-9': buildBeethoven3Row, 'bee-11-13': buildBeethoven11, 'bee-23-27': buildBeethoven23, 'bee-40': buildBeethoven40,
};
