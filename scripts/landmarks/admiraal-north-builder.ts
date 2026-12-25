/**
 * Admiraal de Ruijterweg 99-189 and 98-178 (1910-1912): seventy-odd houses, one line each, in about ten designs that two or three builders repeated.
 * The pieces and the words are those of amsterdam-1910-row.ts.
 *
 * Sizes were read off rectified panoramas of 2025-06 to 2025-09, nos. 108-132, 140-146 and 151 of 2022-12 and no. 171 of 2017-04 (Gemeente Amsterdam,
 * CC BY 4.0). Behind trees or a tram, and set out after their twins: the right half of nos. 113, 121, 125 and 137, the gable of no. 143, the pavement
 * storeys of nos. 130 and 132. No. 174 stood in scaffolding and is no. 176 the other way round.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {blockBody, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {length, type Ground} from './clercq-95-builder';
import type {Floor} from './clercq-84-builder';
import {BRICK, doors, front as anyFront, GREY, PAINT, shop, STONE, TRIM, win, WOOD, type Front, type Head, type Top} from './amsterdam-1910-row';

const at = (...f: [number, number, number][]): Floor[] => f.map(([sill, head, floor]) => ({sill, head, floor}));
const DARK: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, YELLOW: Look = {...BRICK, wall: 'sandstone', arch: 'greyBrick'};
const paint = (W: number, o: Ground): Ground => ({paint: [[0, W]], ...o});
const front = (b: BuildingTools, a: P2, z: P2, o: Front) => anyFront(b, a, z, {...o, g: {street: 'Admiraal de Ruijterweg', ...o.g}});
type Line = Omit<Front, 'S' | 'slope'> & {S?: Floor[]; slope?: Slope};
const row = (b: BuildingTools, P: P2[], S: Floor[], slope: Slope, list: Line[]) => list.forEach((o, i) => front(b, P[i], P[i + 1], {S, slope, ...o}));
const column = (m: number, h: number, top: number, y: [number, number], o: Partial<Top> = {}): Top => ({m, half: [[h, top]], w: 0.95, y, ...o});

/* ---- nos. 99 to 109 ---- */
const S99 = at([4.35, 6.45, 4.04], [7.45, 9.55, 7.05], [10.6, 12.7, 10.3]), R99: Slope = {eaves: 13.8, roof: 14.95, lean: 0.9};
export function buildAdmiraal99Row(_w: number, _d: number, b: BuildingTools) {
  const wave = (m: number): Top => ({m, half: [[1.95, 14.45], [1.45, 15.35], [0.58, 16.2]], w: 1.0, y: [13.75, 14.95]}), sage = (W: number, o: Ground): Ground => ({paint: [[0, W]], col: 'blue', ...o});
  row(b, [[12.61, 8.22], [9.71, -7.65], [8.21, -15.91], [6.61, -24.65], [5.15, -32.66], [3.67, -40.8]], S99, R99, [
    {k: DARK, band: STONE, gutter: 'blocks', bays: [{t: 1.6, top: 'field'}, {t: 3.8}, {t: 5.85, door: 0}, {t: 7.6}, {t: 9.9}, {t: 11.7, door: 1, top: 'field'}, {t: 13.95}], tops: [column(1.65, 0.85, 16.75, [14.0, 15.3]), column(11.75, 0.95, 16.55, [14.0, 15.2])], dormers: [5.85], pipe: 8.95,
      g: {paint: [[3.4, 8.9]], shops: [shop(3.75, 8.4, PAINT, 0.7, 2.9, 0.4), shop(10.3, 13.4, WOOD, 0.6, 2.6, 0.9)], doors: [...doors(0.75, 1), ...doors(2.1, 1), ...doors(9.4, 1), ...doors(13.9, 1)]}},
    {k: YELLOW, band: 'red', gutter: 'blocks', bays: [{t: 1.15}, {t: 2.8, door: 1}, {t: 5.75, w: 1.05, door: 1, side: 1.1}], tops: [wave(5.75)], dormers: [2.95], pipe: 0.2, g: paint(8.3, {col: WOOD, shops: [shop(1.8, 6.5, WOOD, 0.8, 2.9, 0.6)], doors: [...doors(0.85, 1), ...doors(6.8, 1)]})},
    {k: YELLOW, band: 'red', gutter: 'blocks', bays: [{t: 1.95, w: 1.05, door: 0, side: 1.1}, {t: 4.95, door: 0}, {t: 6.75}], tops: [wave(1.95)], dormers: [5.0], pipe: 8.3, arches: [0.95], g: {windows: [win(3.1, 0.9), win(4.95), win(6.75)], doors: doors(0.2)}},
    {k: DARK, band: STONE, gutter: 'blocks', heads: ['blocks', 'blocks', 'blocks'], bays: [{t: 1.7, w: 2.1, floors: [0], arched: true}, {t: 1.7, floors: [1, 2], grid: true}, {t: 4.45, door: 1, grid: true, top: 'field'}, {t: 6.45, grid: true}], tops: [column(4.45, 1.12, 15.35, [13.4, 14.6])], pipe: 7.7, g: sage(8.1, {shops: [shop(0.6, 3.3, 'blue', 0.7, 2.6, 0.6), shop(4.0, 6.4, 'blue', 0.7, 2.6, 0.6)], doors: doors(6.9, 1, 'dark')})},
    {k: DARK, band: STONE, gutter: 'blocks', heads: ['blocks', 'blocks', 'blocks'], bays: [{t: 1.0, grid: true}, {t: 3.1, door: 1, grid: true, top: 'field'}, {t: 5.95, w: 2.3, arched: true}], tops: [{m: 3.05, half: [[1.2, 15.95]], w: 1.0, y: [13.95, 15.3], n: 2}], dormers: [5.95], pipe: 0.1, g: paint(8.2, {col: 'dark', shops: [shop(3.6, 7.4, 'dark', 0.4, 2.8, 0.5)], doors: [...doors(0.7, 1, PAINT), ...doors(1.8, 1, GREY, 1.0)]})},
  ]);
}

/* ---- nos. 111 to 125 and 143 to 157: one design, the doors and gable on the left or on the right ---- */
const S111 = at([4.35, 6.55, 4.04], [7.4, 9.65, 7.15], [10.5, 12.8, 10.3]), R111: Slope = {eaves: 14.05, roof: 15.25, lean: 0.9}, BLOCKS: Head[] = ['blocks', 'blocks', 'blocks'];
/** `d` the balcony doors, `w` the two single windows, `m` the gable, `h` half its width and `top` its height; `at` the front doors. */
const villa = (d: number, w: [number, number], o: {m?: number; h?: number; top?: number; at?: number; white?: boolean; pipe?: number; g?: Ground; from?: number; k?: Look}): Line => {
  const m = o.m ?? d, h = o.h ?? 1.8, top = o.top ?? 17.0, mid = (w[0] + w[1]) / 2, near = o.at !== undefined && Math.abs(w[0] - o.at - 0.7) < Math.abs(w[1] - o.at - 0.7) ? w[1] : w[0];
  return {k: o.k, band: null, gutter: 'blocks', heads: BLOCKS, bays: [{t: d, w: 1.1, door: o.from ?? 0, side: 1.08, wide: 1.65, grid: true}, {t: w[0], grid: true}, {t: w[1], grid: true}], broad: [mid], pipe: o.pipe, attic: o.white ? 13.4 : undefined,
    tops: [{m, half: [[h, 15.25], [0.02, top]], w: 1.5, n: 3, y: [14.0, 15.05], barge: true, hoist: true}], g: o.g ?? {windows: [win(d, 1.1), win(d - 1.08, 0.5, 1.35, 3.15), win(d + 1.08, 0.5, 1.35, 3.15), win(near)], doors: doors(o.at!)}};
};
export function buildAdmiraal111Row(_w: number, _d: number, b: BuildingTools) {
  row(b, [[8.79, 2.51], [7.31, -5.63], [5.82, -13.78], [4.34, -21.93], [2.85, -30.07], [1.37, -38.22], [-0.12, -46.36], [-1.6, -54.51], [-3.09, -62.66]], S111, R111, [
    villa(1.95, [4.65, 6.75], {white: true, h: 1.9, from: 1, pipe: 0.1, g: paint(8.0, {col: WOOD, shops: [shop(0.7, 2.6, WOOD, 0.7, 2.7, 0.7), shop(4.0, 6.0, WOOD, 0.7, 2.7, 0.7)], doors: [...doors(2.95, 1), ...doors(6.3, 1)]})}),
    villa(6.2, [1.2, 3.35], {white: true, h: 1.9, at: 0.45, pipe: 0.1}),
    villa(2.3, [5.1, 7.15], {white: true, h: 1.85, at: 6.4, pipe: 8.2, k: DARK}),
    villa(5.6, [0.7, 2.75], {white: true, h: 1.9, top: 17.3, pipe: 7.55, k: DARK, g: {paint: [[3.8, 7.1]], col: WOOD, shops: [shop(4.75, 6.95, WOOD, 0.7, 2.6, 0.8)], windows: [win(2.75)], doors: [...doors(0.2, 1, WOOD, 0.95), ...doors(3.9, 1)]}}),
    villa(1.65, [4.3, 6.35], {h: 1.65, at: 5.65, pipe: 7.5}),
    villa(5.8, [0.95, 3.0], {h: 1.9, top: 17.3, at: 0.35, pipe: 7.8}),
    villa(1.75, [4.45, 6.55], {h: 1.72, at: 5.95, pipe: 7.6, k: DARK}),
    villa(5.95, [1.1, 3.15], {h: 1.9, top: 17.2, at: 0.35, pipe: 0.1}),
  ]);
}

/* ---- nos. 127 to 137, white lintels ---- */
const S127 = at([4.5, 6.6, 4.1], [7.6, 9.7, 7.2], [10.75, 12.85, 10.4]), R127: Slope = {eaves: 14.2, roof: 15.3, lean: 0.9}, HIGH: Slope = {eaves: 15.35, roof: 15.4, lean: 0.4}, WHITE: Head[] = ['white', 'white', 'white'];
export function buildAdmiraal127Row(_w: number, _d: number, b: BuildingTools) {
  const four = (t: [number, number, number, number], d: number): Front['bays'] => t.map((v, i) => ({t: v, ...(i === d ? {door: 0, wide: 2.0} : {})})), base = {k: DARK, heads: WHITE, band: null}, top = (m: number, y: number): Top => ({m, half: [[2.65, 15.55], [1.4, y]], w: 1.1, y: [14.2, 15.75], n: 2});
  row(b, [[8.38, 2.88], [6.86, -5.49], [5.34, -13.85], [3.81, -22.21], [2.29, -30.57], [0.7, -39.28], [-0.82, -47.64]], S127, R127, [
    {band: null, bays: four([1.4, 3.45, 5.4, 7.35], 1), lucarnes: [{t: 3.45, flat: true}], dormers: [6.4], pipe: 8.3, g: {windows: [win(1.4), win(3.45), win(5.4)], doors: doors(6.55)}},
    {...base, slope: HIGH, gutter: 'coping', bays: four([0.75, 2.75, 4.65, 6.7], 2), tops: [top(4.65, 17.3)], g: paint(8.4, {shops: [shop(0.7, 3.25, PAINT, 0.7, 2.7, 0.8), shop(5.2, 7.9, PAINT, 0.7, 2.7, 0.8)], doors: doors(3.75, 1, GREY, 1.0)})},
    {...base, bays: four([1.15, 3.1, 5.1, 7.1], 1), lucarnes: [{t: 3.1, flat: true}], pipe: 8.2, g: {paint: [[0, 5.95]], shops: [shop(0.6, 3.1, PAINT, 0.75, 2.65, 0.7), shop(4.5, 5.75, PAINT, 0.75, 2.65, 0.7)], doors: [...doors(3.35, 1, PAINT), ...doors(6.35, 2, 'dark')]}},
    {...base, bays: four([0.7, 2.6, 4.5, 6.55], 2), lucarnes: [{t: 4.5, flat: true}], dormers: [1.55], g: paint(8.4, {col: WOOD, shops: [shop(1.9, 3.3, WOOD, 0.7, 2.6, 0.8), shop(4.9, 7.6, WOOD, 0.7, 2.6, 0.8)], doors: [...doors(0.2, 1), ...doors(3.7, 1)]})},
    {...base, slope: HIGH, gutter: 'coping', bays: four([1.2, 3.15, 5.05, 7.0], 1), tops: [top(3.1, 16.8)], pipe: 8.2, g: paint(8.8, {shops: [shop(0.6, 3.0, PAINT, 0.7, 2.6, 0.5), shop(4.7, 6.8, PAINT, 0.7, 2.6, 0.5)], doors: [...doors(3.45, 1, 'dark'), ...doors(7.1, 1, 'dark')]})},
    {...base, bays: four([0.75, 2.65, 4.6, 6.5], 2), lucarnes: [{t: 4.55, flat: true}], dormers: [1.3], g: paint(8.4, {shops: [shop(0.9, 2.9, PAINT, 0.7, 2.6, 0.7), shop(4.6, 7.0, PAINT, 0.7, 2.6, 0.7)], doors: [...doors(0.1, 1, 'dark'), ...doors(3.4, 1, 'dark')]})},
  ]);
}

/** Nos. 139 to 149: a pair with canted brick bays, then the design of nos. 111 to 125 again. */
export function buildAdmiraal139Row(_w: number, _d: number, b: BuildingTools) {
  const R: Slope = {eaves: 14.2, roof: 15.35, lean: 0.9}, S = at([4.65, 6.7, 4.2], [7.95, 10.1, 7.4], [11.2, 13.2, 10.6]), over = (t: number): Partial<Line> => ({oriels: [{t, w: 3.4, on: [0, 1, 2], up: 14.2}], tops: [{m: t, half: [[1.72, 16.2], [0.02, 17.4]], w: 2.4, y: [14.55, 15.75], n: 3, barge: true, hoist: false}]});
  row(b, [[10.56, 1.27], [9.03, -7.09], [7.51, -15.45]], S, R, [
    {k: DARK, band: null, gutter: 'blocks', heads: BLOCKS, bays: [{t: 4.7, grid: true}, {t: 6.35, grid: true}], ...over(1.75), lucarnes: [{t: 5.5, flat: true}], pipe: 8.0, g: paint(8.4, {shops: [shop(0.4, 3.0, PAINT, 0.8, 2.68, 0.5)], windows: [win(4.9, 1.1, 1.1, 2.9)], doors: [...doors(3.35, 1), ...doors(6.2, 1, WOOD, 0.95), ...doors(7.55, 1)]})},
    {k: DARK, band: null, gutter: 'blocks', heads: BLOCKS, bays: [{t: 1.5, grid: true}, {t: 3.05, grid: true}], ...over(6.5), lucarnes: [{t: 2.3, flat: true}], pipe: 0.1, g: {paint: [[4.6, 7.9]], col: GREY, shops: [shop(4.8, 7.6, PAINT, 0.7, 2.9, 0.4)], windows: [win(2.25)], doors: [...doors(0.35, 1), ...doors(3.45, 1, 'dark')]}},
  ]);
  row(b, [[7.51, -15.45], [5.92, -24.16], [4.42, -32.37], [2.79, -41.32], [1.23, -49.92]], S111, R111, [
    villa(1.75, [4.4, 6.5], {h: 1.75, at: 5.75, pipe: 8.2}), villa(6.2, [1.1, 3.2], {at: 0.3, top: 17.3, pipe: 0.1}),
    villa(1.75, [4.65, 6.8], {h: 1.75, top: 17.3, at: 6.15, pipe: 8.2}), villa(5.6, [0.75, 2.7], {h: 1.9, at: 0.15, pipe: 8.0}),
  ]);
}

/** Nos. 151 to 161, the last pair under one curved gable at the corner. */
export function buildAdmiraal151Row(_w: number, _d: number, b: BuildingTools) {
  row(b, [[8.47, 3.36], [6.91, -5.24], [5.34, -13.83], [3.75, -22.54], [2.21, -31.0]], S111, R111, [
    villa(2.15, [5.35, 7.5], {h: 1.95, top: 17.4, at: 6.85, pipe: 0.3}), villa(5.75, [0.8, 2.85], {h: 1.85, at: 0.2, pipe: 7.75}),
    villa(1.65, [4.35, 6.45], {h: 1.65, at: 5.6, pipe: 7.6}), villa(5.8, [0.75, 2.75], {h: 1.9, top: 17.3, at: 0.1, pipe: 7.8}),
  ]);
  const S = at([4.8, 6.85, 4.3], [7.95, 9.95, 7.5], [11.2, 13.25, 10.85]), R: Slope = {eaves: 14.9, roof: 16.1, lean: 0.9}, m: P2 = [2.21, -31.0], c: P2 = [0.79, -38.77], z: P2 = [-1.27, -50.1], back: P2 = [-11.01, -48.41], F = {k: DARK, band: null, S, slope: R, gutter: 'blocks'} as const;
  const twice = (t: number) => [{t, w: 1.35, door: 0, wide: 2.5, grid: true, floors: [0, 2]}, {t, w: 1.35, grid: true, floors: [1]}];
  front(b, m, c, {...F, bays: [{t: 0.65, grid: true}, {t: 2.25, grid: true}, {t: 4.15, grid: true}, ...twice(6.4)], tops: [{m: 6.42, half: [[1.42, 16.75], [0.9, 17.0], [0.3, 17.1]], w: 1.45, y: [14.75, 15.95], n: 2}], lucarnes: [{t: 1.5, w: 1.9, flat: true}], g: {windows: [win(0.65), win(2.25), win(4.15)], doors: doors(5.5, 2, WOOD, 0.85)}});
  front(b, c, z, {...F, bare: true, bays: [...twice(1.25), {t: 3.2, grid: true}, {t: 5.0, grid: true}, {t: 7.05, w: 0.9, grid: true}, {t: 8.4, w: 1.35, grid: true}, {t: 9.85, w: 0.9, grid: true}], tops: [{m: 1.2, half: [[1.18, 16.8], [0.7, 17.05], [0.2, 17.1]], w: 1.45, y: [14.75, 15.95], n: 2}], lucarnes: [{t: 6.0, w: 1.7, flat: true}], ends: [0, R.lean],
    g: {piers: true, shops: [shop(7.4, 10.3, PAINT, 0.9, 3.0, 0.5)], windows: [win(3.2), win(5.0)], doors: [...doors(0.35, 2, WOOD, 0.85), ...doors(6.45, 1, PAINT)]}});
  front(b, z, back, {...F, bare: true, bays: [{t: 6.2, grid: true}, {t: 8.25, grid: true}], lucarnes: [{t: 7.3, w: 1.8, flat: true}], ends: [R.lean, 0], pipe: 1.2, g: {street: 'Jan van Galenstraat', piers: true, shops: [shop(2.2, 4.5, PAINT, 0.9, 3.0, 0.5)], windows: [win(6.2, 1.15, 1.1, 3.6), win(8.3, 1.2, 1.1, 3.6)]}});
  blockBody(b, [c, z, back, [-9.44, -39.73], [-6.93, -40.19], [-6.43, -37.45]], [0, 1], {eaves: R.eaves, roof: R.roof, lean: R.lean}, 'greyBrick', 'copper');
}

/* ---- the even side; its numbers fall from left to right ---- */
const S98 = at([4.45, 6.65, 4.1], [7.65, 9.85, 7.25], [10.9, 13.1, 10.5]), R98: Slope = {eaves: 14.45, roof: 15.55, lean: 0.9};
/** Nos. 98 to 116. */
export function buildAdmiraal98Row(_w: number, _d: number, b: BuildingTools) {
  const k = DARK, plain = {k, band: null} as const, spike = (m: number, top: number): Top => ({m, half: [[1.85, 15.35], [1.5, 15.45], [0.16, top]], w: 0.95, y: [14.2, 15.75], round: true}), D = (t: number) => ({t, door: 0, wide: 2.15, w: 1.2, top: 'field' as Head});
  row(b, [[-19.94, -57.65], [-18.78, -51.3], [-17.62, -44.96], [-16.47, -38.61], [-15.31, -32.27], [-14.15, -25.92], [-13.0, -19.58], [-11.93, -13.72], [-10.86, -7.87], [-9.55, -0.69]], S98, R98, [
    {...plain, bays: [{t: 0.75, w: 1.2}, {t: 2.65, door: 0, wide: 2.15, w: 1.2}, {t: 4.85, w: 1.2}], lucarnes: [{t: 2.65}], pipe: 6.2, g: {windows: [win(0.75, 1.2), win(2.65, 1.2)], doors: doors(4.05, 2, WOOD, 0.8)}},
    {...plain, bays: [{t: 0.85, w: 1.2}, D(2.95), {t: 4.85, w: 1.2}], tops: [spike(2.95, 18.0)], arches: [1.05], g: {windows: [win(2.95, 1.2), win(4.85, 1.2)], doors: doors(0.3)}},
    {...plain, bays: [{t: 1.6, w: 1.2}, {t: 3.5, door: 0, wide: 2.15, w: 1.2}, {t: 5.55, w: 1.2}], lucarnes: [{t: 3.55}], pipe: 6.35, g: {windows: [win(1.6, 1.25), win(3.5, 1.25)], doors: doors(4.75, 2, 'dark')}},
    {...plain, bays: [{t: 0.75, w: 1.2}, {t: 2.65, door: 0, wide: 2.15, w: 1.2}, {t: 4.65, w: 1.2}], lucarnes: [{t: 2.65}], g: {windows: [win(2.75, 1.2), win(4.65, 1.2)], doors: doors(0.15, 2, WOOD, 0.8)}},
    {...plain, bays: [{t: 0.8, w: 1.2}, D(2.6), {t: 4.85, w: 1.2}], tops: [spike(2.6, 18.6)], arches: [4.95], pipe: 6.2, g: {windows: [win(0.8, 1.2), win(2.6, 1.2)], doors: doors(4.2)}},
    {...plain, bays: [{t: 1.6, w: 1.2}, {t: 3.9, door: 1, wide: 2.4, w: 1.25}, {t: 5.75, w: 1.2}], lucarnes: [{t: 3.95}], pipe: 0.2, g: {shops: [shop(3.3, 6.1, WOOD, 0.4, 2.7, 0.6)], doors: doors(0.75, 2, WOOD, 0.8)}},
    {...plain, bays: [{t: 2.35, w: 2.2, door: 0, wide: 3.4, grid: true}, {t: 4.85, w: 0.95, grid: true}], lucarnes: [{t: 2.7}], g: {windows: [win(2.2, 2.2, 1.0, 3.3)], doors: doors(4.5, 1, GREY, 0.95)}},
    {...plain, bays: [{t: 1.55, w: 0.95, side: 0.85, floors: [2], grid: true}, {t: 0.95, w: 0.95, floors: [0]}, {t: 4.65, w: 2.1, door: 0, floors: [0], grid: true}, {t: 4.65, w: 2.1, floors: [1, 2], grid: true}], oriels: [{t: 1.6, w: 2.95, on: [1]}], lucarnes: [{t: 4.7}], g: {windows: [win(4.7, 1.9, 0.9, 3.2)], doors: [...doors(0.2, 1, GREY, 1.2), ...doors(2.0, 1)]}},
    {...plain, bays: [{t: 1.85, w: 0.95, side: 0.85, floors: [2], grid: true}, {t: 5.35, w: 1.9, door: 0, floors: [0], grid: true}, {t: 5.35, w: 1.9, floors: [1, 2], grid: true}], oriels: [{t: 1.85, w: 2.8, on: [0, 1]}], pipe: 3.5, dormers: [4.9], g: {windows: [win(5.3, 2.1, 0.9, 3.0)], doors: [...doors(0.6, 1, 'dark', 0.9), ...doors(1.9, 1)]}},
  ]);
  const a: P2 = [-9.55, -0.69], c: P2 = [-8.68, 4.13], e: P2 = [4.66, 4.34], F = {k: BRICK, band: null, S: S98, slope: R98, bare: true};
  front(b, a, c, {...F, bays: [{t: 1.15}, {t: 3.35}], tops: [{m: 2.25, half: [[1.95, 15.0], [0.55, 16.95]], w: 0.95, y: [14.1, 15.55], hoist: true}], g: paint(4.85, {windows: [win(1.15, 1.1, 0.9, 3.0), win(3.35, 1.8, 0.9, 3.0)]})});
  front(b, c, e, {...F, bays: [{t: 5.8}, {t: 1.25, w: 1.3, side: 0, floors: [2]}, {t: 8.1, w: 1.1, side: 0.95, floors: [2]}, {t: 10.55, door: 1}, {t: 12.45, w: 1.05, door: 0}], oriels: [{t: 1.35, w: 2.5, on: [0, 1]}, {t: 8.1, w: 2.6, on: [0, 1]}], dormers: [5.8, 10.7], pipe: 2.8, g: paint(9.8, {street: 'Jan Evertsenstraat', windows: [win(1.1, 1.8, 0.9, 2.9), win(3.4, 0.9, 0.9, 2.9), win(5.75, 0.8, 0.9, 2.9), win(8.0, 1.8, 0.9, 2.9), win(10.4, 0.9, 1.3, 2.9)], doors: [...doors(4.2, 1, PAINT, 0.85), ...doors(12.0, 1, 'dark', 1.0)]})});
  blockBody(b, [a, c, e, [4.71, 1.16], [2.91, -0.47], [2.23, -4.21], [-2.02, -3.43], [-1.78, -2.1]], [0, 1], {eaves: R98.eaves, roof: R98.roof, lean: R98.lean}, 'brick', 'copper');
}

const swell = (m: number): Top => ({m, half: [[2.35, 14.95], [2.1, 15.55], [1.62, 15.95], [1.62, 17.5]], w: 1.15, y: [14.35, 15.85], n: 2});
/** A house of four bays: the balcony doors under a tall dormer or a gable, and a pair of front doors in a round arch. */
const four = (t: [number, number, number, number], d: number, o: Partial<Line> & {at: number; gable?: Top}): Line => { const {at: x, gable, ...rest} = o, free = t.filter(v => Math.abs(v - x - 0.75) > 0.8 || v === t[d]);
  return {k: DARK, band: null, bays: t.map((v, i) => ({t: v, ...(i === d ? {w: 1.15, door: 0, wide: 2.1, ...(gable ? {top: 'field' as Head} : {})} : {})})), ...(gable ? {tops: [gable]} : {lucarnes: [{t: t[d]}]}), arches: [x + 0.76], g: {windows: free.map(v => win(v)), doors: doors(x, 2, 'red')}, ...rest}; };
const S118 = at([4.55, 6.7, 4.1], [7.75, 9.9, 7.35], [10.95, 13.1, 10.55]), R118: Slope = {eaves: 14.45, roof: 15.5, lean: 0.9};
/** Nos. 118 to 132. */
export function buildAdmiraal118Row(_w: number, _d: number, b: BuildingTools) {
  const pale: Look = {...BRICK, wall: 'sandstone', arch: 'red'}, ruled: Partial<Line> = {k: {...BRICK, wall: 'red', arch: 'gold'}, band: 'gold', arches: []};
  row(b, [[-18.41, -60.97], [-16.92, -52.78], [-15.42, -44.58], [-13.93, -36.39], [-12.43, -28.19], [-10.94, -20.0], [-9.45, -11.8], [-7.95, -3.61], [-6.46, 4.59]], S118, R118, [
    {k: pale, band: 'red', bays: [{t: 1.0}, {t: 2.8, door: 1, wide: 2.1}, {t: 4.8}, {t: 6.75}], tops: [{m: 4.05, half: [[3.6, 15.0], [3.3, 15.15], [1.25, 17.6]], w: 3.4, y: [14.15, 15.5], n: 3, hoist: false}], g: {windows: [win(1.0), win(2.85), win(4.8)], doors: doors(6.1)}},
    four([1.05, 3.05, 5.1, 7.1], 2, {...ruled, at: 0.35, lucarnes: [{t: 5.1, flat: true}], dormers: [2.2]}),
    four([1.35, 3.15, 5.15, 7.15], 1, {at: 6.4, dormers: [6.3], pipe: 8.2}),
    four([0.8, 2.7, 4.65, 6.45], 2, {at: 0.1, gable: swell(4.65)}),
    four([1.05, 2.9, 4.95, 7.1], 1, {at: 6.45, dormers: [6.2], pipe: 8.2}),
    four([0.8, 2.9, 4.9, 6.7], 2, {at: 0.1, gable: swell(4.9), dormers: [0.75]}),
    four([1.05, 2.8, 4.75, 6.8], 1, {at: 6.15, dormers: [6.0], pipe: 8.1}),
    four([0.95, 3.1, 5.05, 6.9], 2, {at: 0.2, gable: swell(5.05), dormers: [0.8]}),
  ]);
}
/** Nos. 134 to 146. */
export function buildAdmiraal134Row(_w: number, _d: number, b: BuildingTools) {
  const S = at([4.5, 6.6, 4.05], [7.6, 9.75, 7.2], [10.85, 13.0, 10.4]), big = (m: number): Top => ({m, half: [[2.75, 15.75], [2.25, 15.8], [0.7, 18.1]], w: 1.0, y: [14.05, 15.6]}), F: Partial<Line> = {k: BRICK};
  row(b, [[-15.24, -52.26], [-13.75, -44.06], [-12.25, -35.87], [-10.76, -27.67], [-9.27, -19.48], [-7.77, -11.28], [-6.28, -3.09], [-4.78, 5.11]], S, R118, [
    four([0.7, 2.45, 4.3, 6.45], 1, {...F, at: 5.65, dormers: [5.4], pipe: 7.6}),
    four([0.85, 2.95, 4.75, 6.5], 2, {...F, at: 0.2, gable: big(4.75)}),
    four([0.7, 2.4, 4.25, 6.4], 1, {...F, at: 5.6, dormers: [5.4], pipe: 7.6}),
    four([0.95, 3.1, 4.95, 6.7], 2, {...F, at: 0.35, gable: big(4.95)}),
    four([1.2, 3.1, 5.1, 7.4], 1, {...F, at: 6.6, pipe: 8.2}),
    four([0.75, 2.9, 4.8, 6.65], 2, {...F, at: 0.1, gable: big(4.8)}),
    four([0.75, 2.8, 5.0, 7.15], 1, {k: {...BRICK, wall: 'red', arch: 'gold'}, band: 'gold', arches: [], at: 6.4, lucarnes: [{t: 2.8, flat: true}], dormers: [5.8], pipe: 8.2}),
  ]);
}
/** Nos. 168 to 178, white gutters on blocks. */
export function buildAdmiraal168Row(_w: number, _d: number, b: BuildingTools) {
  const S = at([4.15, 6.25, 4.03], [7.2, 9.35, 6.8], [10.3, 12.5, 9.95]), R: Slope = {eaves: 14.0, roof: 15.3, lean: 0.9}, F: Partial<Line> = {deep: 9.1, k: {...BRICK, arch: 'red'}, gutter: 'blocks', band: 'gold', arches: []}, tent = (m: number): Top => ({m, half: [[1.95, 14.15], [0.2, 16.6]], w: 0.95, y: [13.6, 14.85], n: 2});
  row(b, [[-13.68, -44.28], [-12.17, -36.05], [-10.66, -27.81], [-9.16, -19.58], [-7.65, -11.35], [-6.15, -3.11], [-4.59, 5.07]], S, R, [
    four([1.65, 3.75, 5.75, 7.65], 2, {...F, at: 0.95, dormers: [2.75], lucarnes: [{t: 5.8, w: 1.4}], pipe: 0.4}),
    four([1.7, 3.55, 5.6, 7.55], 1, {...F, at: 6.8, gable: {...tent(3.55)}, dormers: [7.5], pipe: 0.5}),
    four([0.95, 2.85, 4.85, 6.7], 2, {...F, at: 0.2, gable: tent(4.85), dormers: [0.9], pipe: 7.9}),
    four([2.0, 3.85, 5.75, 7.6], 1, {...F, at: 6.75, lucarnes: [{t: 3.9, w: 1.4}], pipe: 0.7}),
    {...F, k: BRICK, bays: [{t: 1.9, w: 2.5, door: 0}, {t: 4.9}, {t: 6.75}], lucarnes: [{t: 4.95, w: 1.4}], dormers: [1.65], g: {windows: [win(1.9, 2.4, 1.0, 3.1), win(5.9)], doors: [...doors(3.9, 1), ...doors(7.1, 1, 'red', 0.95)]}},
    {...F, k: BRICK, band: null, bays: [{t: 0.95, w: 1.2}, {t: 2.75, w: 1.2, door: 0, wide: 1.95}, {t: 5.05, w: 1.2}, {t: 6.95, w: 1.2}], lucarnes: [{t: 2.75, w: 1.4}], dormers: [5.9], pipe: 8.2, g: {windows: [win(0.95), win(2.75, 1.2), win(6.1, 1.2)], doors: [...doors(3.9, 1, PAINT, 0.8), ...doors(7.2, 1, 'dark', 0.95)]}},
  ]);
}

/* ---- nos. 167 to 189 ---- */
const S167 = at([4.25, 6.3, 4.03], [7.35, 9.4, 6.85], [10.45, 12.5, 10.0]), R167: Slope = {eaves: 13.8, roof: 15.0, lean: 0.9};
export function buildAdmiraal167Row(_w: number, _d: number, b: BuildingTools) {
  const F: Partial<Line> = {gutter: 'coping', arches: []}, box = (m: number): Top => ({m, half: [[0.92, 16.25]], w: 0.95, y: [13.95, 15.4], n: 2}), pale: Partial<Line> = {...F, gutter: 'arcade'};
  row(b, [[8.45, 3.08], [7.0, -4.86], [5.52, -12.99], [4.04, -21.11], [2.55, -29.24]], S167, R167, [
    four([0.85, 2.6, 4.35, 6.35], 1, {...pale, k: DARK, at: 5.6, gable: box(2.6), pipe: 7.45}),
    four([1.1, 3.15, 5.0, 6.8], 2, {...pale, k: BRICK, band: 'gold', at: 0.4, gable: box(5.0), dormers: [2.0], pipe: 0.1}),
    four([1.0, 2.75, 4.55, 6.5], 1, {...pale, k: BRICK, band: 'gold', at: 5.75, gable: box(2.75), pipe: 7.75}),
    four([1.3, 3.35, 5.1, 6.95], 2, {...pale, k: BRICK, band: 'blue', at: 0.6, gable: box(5.1), pipe: 8.15}),
  ].map(v => ({...v, bays: v.bays.map(c => ({...c, top: undefined}))})));
  row(b, [[2.55, -29.24], [1.07, -37.36], [-0.42, -45.49]], S167, R167, [wide({t: 6.35, w: [1.7, 3.45], red: true, pipe: 7.95, dormer: 2.4, g: oak(8.2, [[2.1, 4.25], [5.05, 7.4]], [1.2, 4.3])}), wide({t: 2.45, w: [5.4, 7.1], red: true, pipe: 0.5, dormer: 5.8, horned: true, g: oak(8.2, [[1.0, 3.3], [4.6, 6.7]], [3.5, 7.0])})]);
}
const oak = (W: number, s: Pt[], d: number[], col: 'bronze' | 'white' = 'bronze'): Ground => paint(W, {col, shops: s.map(([a, z]) => shop(a, z, col, 0.55, 2.55, 0.9)), doors: d.flatMap(t => doors(t, 1, col === 'white' ? 'dark' : 'red'))});
/** Broad balcony doors with side lights under a shallow patterned arch on every floor, a square brick dormer over them. */
const wide = (o: {t: number; w: [number, number]; red?: boolean; pipe?: number; dormer: number; horned?: boolean; peak?: boolean; g: Ground}): Line => ({k: o.red ? {...BRICK, wall: 'red', arch: 'gold'} : BRICK, band: null, gutter: 'blocks',
  bays: [{t: o.t, w: 2.4, door: 0, wide: 3.4, top: 'field'}, {t: o.w[0]}, {t: o.w[1]}], heads: ['flat', 'flat', 'flat'], lucarnes: [{t: o.dormer, w: 1.05}], pipe: o.pipe, g: o.g,
  tops: [o.peak ? {m: o.t, half: [[1.35, 15.75], [0.5, 16.8]], w: 1.4, y: [14.0, 15.3], n: 1} : o.horned ? {m: o.t, half: [[1.12, 16.95], [0.82, 16.95], [0.82, 16.6]], w: 1.35, y: [13.95, 15.45]} : {m: o.t, half: [[1.14, 16.1]], w: 1.25, y: [13.95, 15.45], n: 2}]});
export function buildAdmiraal179Row(_w: number, _d: number, b: BuildingTools) {
  row(b, [[7.46, 2.28], [5.97, -5.84], [4.49, -13.97], [3.01, -22.09], [1.52, -30.22], [0.04, -38.34], [-1.44, -46.47]], S167, R167, [
    wide({t: 5.65, w: [1.0, 2.75], dormer: 2.3, pipe: 7.4, g: oak(8.2, [[1.15, 3.4], [4.6, 7.0]], [0.3, 3.65], 'white')}),
    wide({t: 1.85, w: [4.75, 6.55], dormer: 5.3, pipe: 0.1, g: oak(8.2, [[0.7, 2.9], [3.95, 6.3]], [3.05, 6.6])}),
    wide({t: 5.9, w: [1.5, 3.2], red: true, dormer: 2.75, pipe: 7.9, g: oak(8.2, [[1.75, 3.95], [5.05, 7.1]], [0.75, 4.15])}),
    wide({t: 2.15, w: [5.1, 6.9], red: true, dormer: 5.5, pipe: 0.1, g: oak(8.2, [[0.75, 2.95], [4.4, 6.5]], [3.35, 6.9])}),
    wide({t: 6.35, w: [1.85, 3.6], dormer: 2.8, pipe: 0.6, g: oak(8.2, [[3.3, 7.6]], [1.2, 2.3], 'white')}),
    wide({t: 2.35, w: [5.25, 7.05], dormer: 6.0, pipe: 8.2, peak: true, g: oak(8.2, [[0.9, 4.3], [5.2, 6.7]], [4.4, 6.9], 'white')}),
  ]);
}

export const ADMIRAAL_NORTH: Record<string, (w: number, d: number, b: BuildingTools) => void> = {
  'adr-99-109': buildAdmiraal99Row,
  'adr-111-125': buildAdmiraal111Row,
  'adr-127-137': buildAdmiraal127Row,
  'adr-139-149': buildAdmiraal139Row,
  'adr-151-161': buildAdmiraal151Row,
  'adr-98-116': buildAdmiraal98Row,
  'adr-118-132': buildAdmiraal118Row,
  'adr-134-146': buildAdmiraal134Row,
  'adr-168-178': buildAdmiraal168Row,
  'adr-167-177': buildAdmiraal167Row,
  'adr-179-189': buildAdmiraal179Row,
};
