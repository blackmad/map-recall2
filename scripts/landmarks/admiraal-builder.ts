/**
 * Admiraal de Ruijterweg 29-77 and 62-82 (1910-1911): blocks of upstairs flats by a few builders, each repeating its front with another gable.
 * One line per house for amsterdam-1910-row.ts.
 *
 * Sizes were read off rectified panoramas of 2025-07, nos. 64-72 and 76-82 of 2022-05 and 2022-12 (Gemeente Amsterdam, CC BY 4.0). A tree hides most of
 * nos. 33, 41 and 61 and the right half of no. 47: they repeat their neighbours there. No. 74 stood in scaffolding: its pavement storey is that of no. 78.
 * The shop storeys of nos. 65-71 and 77 were behind a tram or a truck and are set out after the shops beside them.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {ADMIRAAL_NORTH} from './admiraal-north-builder';
import {ADMIRAAL_WEST} from './admiraal-west-builder';
import * as T from 'three';
import {blockBody, Pen, rect, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {length, type Ground} from './clercq-95-builder';
import type {Floor} from './clercq-84-builder';
import {BRICK, doors, front as anyFront, GREY, PAINT, shop, STONE, TRIM, win, WOOD, type Front, type Top} from './amsterdam-1910-row';

const at = (...f: [number, number, number][]): Floor[] => f.map(([sill, head, floor]) => ({sill, head, floor}));
const DARK: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, CORNER: Partial<Look> = {iron: 'green', sill: 'green'};
const paint = (W: number, o: Ground): Ground => ({paint: [[0, W]], ...o});
const front = (b: BuildingTools, a: P2, z: P2, o: Front) => anyFront(b, a, z, {...o, g: {street: 'Admiraal de Ruijterweg', ...o.g}});
type Line = Omit<Front, 'S' | 'slope'> & {S?: Floor[]; slope?: Slope};
/** Houses side by side along `P`, viewer's left to right. */
const row = (b: BuildingTools, P: P2[], S: Floor[], slope: Slope, list: Line[]) => list.forEach((o, i) => front(b, P[i], P[i + 1], {S, slope, ...o}));
/** A gable between two horns. */
const horns = (m: number, h: number, y: number, light: Partial<Top> & {y: [number, number]}): Top => ({m, half: [[h, y], [h - 0.3, y], [h - 0.3, y - 0.35]], ...light});

/** Nos. 29 to 43. */
export function buildAdmiraal29Row(_w: number, _d: number, b: BuildingTools) {
  const S = at([4.3, 6.5, 4.04], [7.45, 9.65, 7.1], [10.6, 12.8, 10.3]), slope: Slope = {eaves: 14.4, roof: 15.4, lean: 0.9}, high: Slope = {eaves: 14.75, roof: 15.75, lean: 0.9};
  const neck = (m: number): Top => ({m, half: [[1.85, 15.05], [1.5, 15.45], [1.36, 16.0], [1.36, 17.0]], w: 0.95, y: [14.55, 15.85], round: true}), pair: Front['heads'] = ['round', 'flat', 'flat'];
  // no. 29, its gable bay standing 0.6 m forward
  front(b, [5.93, -3.18], [1.24, -4.71], {S, slope: high, heads: pair, k: {...BRICK, arch: 'red'}, bays: [{t: 1.75}, {t: 3.65}], dormers: [1.8, 3.6], g: {doors: doors(1.15, 1, WOOD, 1.0), windows: [win(3.6, 1.4)]}, bare: true});
  front(b, [1.43, -5.34], [-2.45, -6.84], {S, slope: high, heads: ['flat', 'flat', 'field'], bays: [{t: 2.05, w: 2.05, door: 0}], tops: [{...neck(2.05), half: [[1.85, 15.05], [1.5, 15.45], [1.36, 16.0], [1.36, 17.0]]}], g: {windows: [win(2.05, 1.95, 1.3, 3.4)]}, bare: true});
  blockBody(b, [[5.93, -3.18], [1.24, -4.71], [1.43, -5.34], [-2.45, -6.84], [-5.82, 3.62], [5.57, 4.96]], [0, 2], {eaves: high.eaves, roof: high.roof, lean: high.lean}, 'brick', 'copper');
  const blue = 'blue' as const, F: P2[] = [[-2.45, -6.84], [-9.95, -9.26], [-15.75, -11.13], [-21.46, -12.98], [-27.17, -14.82], [-32.88, -16.66], [-38.59, -18.5], [-44.3, -20.34]], heads: Front['heads'] = ['lintel', 'lintel', 'lintel'];
  const bell = (m: number): Top => ({m, half: [[1.55, 14.5], [1.25, 14.95], [0.85, 15.45], [0.6, 16.0], [0.55, 16.5]], w: 0.8, y: [14.15, 15.25], coping: TRIM}), slim = (m: number): Top => ({m, half: [[1.1, 14.4], [0.85, 15.0], [0.58, 15.6], [0.58, 16.05]], w: 0.75, y: [14.0, 15.0]});
  row(b, F, S, slope, [
    {slope: high, k: {...BRICK, arch: 'red'}, heads: ['round', 'flat', 'field'], bays: [{t: 2.35, w: 2.1, door: 0}, {t: 5.5}, {t: 7.25}], tops: [neck(2.35)], dormers: [5.4, 7.15], pipe: 4.15, g: {windows: [win(2.35, 2.0, 1.3, 3.4), win(5.05)], doors: doors(6.35, 2, WOOD, 0.65)}},
    {heads, bays: [{t: 1.3, w: 1.0}, {t: 4.65, w: 1.65, door: 0, grid: true}], tops: [bell(4.6)], g: {windows: [win(4.65, 1.65, 1.3, 3.4)], doors: doors(0.85, 2)}},
    {heads, bays: [{t: 2.2, w: 1.65, door: 0, grid: true}, {t: 5.0, grid: true}], tops: [{m: 2.2, half: [[0.82, 15.7], [0.35, 16.0], [0.3, 16.5]], w: 0.6, y: [14.3, 15.5]}], dormers: [4.95], pipe: 5.85, g: {windows: [win(2.25, 1.6, 1.4, 3.4)], doors: doors(4.1, 2, blue, 0.8)}},
    {heads, bays: [{t: 2.85, w: 1.65, door: 0}, {t: 5.4}], tops: [{...bell(2.85), coping: undefined}], pipe: 0.95, g: paint(6, {col: GREY, shops: [shop(2.35, 5.0, GREY, 0.8, 3.0)], doors: [...doors(1.3, 1, GREY), ...doors(5.15, 1, GREY)]})},
    {heads, bays: [{t: 1.8, w: 1.05}, {t: 4.55, w: 1.65, door: 0}], tops: [{...bell(4.4)}], dormers: [1.8], g: paint(6, {shops: [shop(3.2, 5.7, PAINT, 0.8, 3.2, 0.3)], doors: doors(0.95, 2, 'dark')})},
    {heads, bays: [{t: 1.45, w: 1.0}, {t: 4.15, w: 1.62, door: 0}], tops: [slim(4.2)], g: paint(6, {shops: [shop(1.6, 4.7, PAINT, 0.7, 2.7, 0.7)], doors: [...doors(0.6, 1, PAINT), ...doors(4.95, 1, PAINT)]})},
    {heads, bays: [{t: 1.75, w: 1.62, door: 1}, {t: 4.45, w: 1.05}], tops: [slim(1.75)], dormers: [4.4], pipe: 5.6, g: paint(6, {shops: [shop(0.4, 4.4, PAINT, 0.7, 2.7, 0.7)], doors: doors(4.7, 1, PAINT)})},
  ]);
}

const S45 = at([4.55, 6.65, 4.1], [7.6, 9.7, 7.2], [10.65, 12.75, 10.25]), R45: Slope = {eaves: 14.5, roof: 15.35, lean: 0.9};
/** Nos. 45 to 55. */
export function buildAdmiraal45Row(_w: number, _d: number, b: BuildingTools) {
  const crest = (m: number): Top => ({m, half: [[1.45, 17.25], [1.16, 17.25], [1.16, 16.65], [0.9, 16.9], [0.45, 17.08]], w: 0.95, y: [14.1, 15.35]}), slanted = (m: number): Top => ({m, half: [[1.35, 15.1], [1.0, 15.7], [0.78, 16.3]], w: 1.0, y: [14.2, 15.5], n: 2}), P: P2[] = [[6.05, -5.56], [-1.69, -8.06], [-9.41, -10.55], [-17.14, -13.04], [-24.87, -15.54], [-32.6, -18.03], [-40.23, -20.49]];
  row(b, P, S45, R45, [
    {bays: [{t: 2.75, w: 2.4, door: 0}, {t: 5.4}, {t: 7.25}], tops: [slanted(2.65)], dormers: [6.5], g: {windows: [win(2.05, 1.05), win(3.4, 1.0), win(5.4)], doors: doors(6.35)}},
    {bays: [{t: 1.75}, {t: 3.7}, {t: 6.4, w: 2.35, door: 0}], tops: [crest(6.4)], dormers: [2.5], pipe: 0.5, g: {windows: [win(3.7), win(5.65), win(7.05)], doors: doors(0.95)}},
    {bays: [{t: 1.85, w: 2.35, door: 0}, {t: 4.5}, {t: 6.4}], tops: [crest(1.8)], dormers: [5.6], pipe: 7.6, g: paint(7.5, {col: GREY, shops: [shop(1.65, 5.85, GREY, 0.6, 2.9, 0.8)], doors: [...doors(0.6, 1, 'dark'), ...doors(6.4, 1, PAINT)]})},
    {bays: [{t: 1.75}, {t: 3.7}, {t: 6.4, w: 2.4, door: 0}], tops: [slanted(6.55)], dormers: [2.5], pipe: 0.4, g: paint(8.1, {col: 'dark', shops: [shop(2.35, 6.4, 'dark', 0.8, 2.9, 0.4)], doors: [...doors(1.2, 1, 'dark'), ...doors(6.75, 1, 'dark')]})},
    {k: DARK, heads: ['flat', 'flat', 'field'], bays: [{t: 1.05}, {t: 2.8, w: 1.05, door: 0}, {t: 4.6}, {t: 6.7}], tops: [horns(2.8, 1.1, 16.5, {w: 1.0, y: [14.05, 15.35], n: 2})], dormers: [5.3, 6.75], pipe: 7.95, g: {windows: [win(1.05), win(2.8), win(4.6)], doors: doors(6.05, 2, WOOD, 0.65)}},
    {k: DARK, heads: ['flat', 'flat', 'field'], bays: [{t: 1.15}, {t: 3.3}, {t: 5.2, door: 0}, {t: 7.0}], tops: [{m: 5.25, half: [[1.12, 14.9], [0.66, 16.55], [0.42, 16.55], [0.42, 17.0], [0.24, 17.0], [0.24, 17.4]], w: 1.1, y: [14.4, 15.75], n: 2}], dormers: [2.4], pipe: 7.95, g: {windows: [win(3.3), win(5.2), win(7.0)], doors: doors(0.45, 2, 'red')}},
  ]);
}

/** Nos. 57 to 63, a balustrade over the first two. */
export function buildAdmiraal57Row(_w: number, _d: number, b: BuildingTools) {
  const k = DARK, heads: Front['heads'] = ['flat', 'flat', 'field'], high: Slope = {eaves: 14.75, roof: 14.9, lean: 0.5}, side: P2 = [-24.08, -6.91], c0: P2 = [-25.16, -16.27];
  row(b, [[6.76, -6.02], [-1.09, -8.55], [-8.95, -11.07], [-16.8, -13.59]], S45, R45, [
    {k, heads, slope: high, gutter: 'rail', bays: [{t: 1.85, w: 2.3, door: 1}, {t: 4.6}, {t: 6.7}], tops: [{m: 1.85, half: [[1.84, 15.7], [1.35, 15.8], [0.6, 17.25]], w: 1.1, y: [14.2, 15.5], n: 2}], g: paint(8.2, {shops: [shop(1.6, 5.9, PAINT, 0.7, 2.9, 0.75)], doors: [...doors(0.6), ...doors(6.65)].filter((_, i) => i !== 1 && i !== 3)})},
    {k, heads, slope: high, gutter: 'rail', bays: [{t: 1.85}, {t: 4.0}, {t: 6.8, w: 2.3, door: 1}], tops: [{m: 6.75, half: [[1.48, 15.8], [1.2, 15.9], [0.62, 16.95]], w: 1.1, y: [14.35, 15.6], n: 2}], g: paint(8.2, {col: 'dark', shops: [shop(1.85, 6.1, 'dark', 0.7, 2.8, 0.8)], doors: [...doors(0.95, 1, 'dark'), ...doors(6.6, 1, 'dark')]})},
    {k, heads, bays: [{t: 1.7}, {t: 3.5, w: 1.1, door: 1}, {t: 5.35}, {t: 7.4}], tops: [horns(3.5, 1.1, 16.15, {w: 1.05, y: [14.0, 15.3], n: 2})], dormers: [6.2], pipe: 0.7, g: paint(8.2, {col: 'dark', shops: [shop(2.45, 6.7, 'dark', 0.7, 2.7, 0.8)], doors: [...doors(1.4, 1, 'dark'), ...doors(7.1, 1, 'red')]})},
  ]);
  const p0: P2 = [-16.8, -13.59], f = {S: S45, slope: R45, k, heads, bare: true};
  front(b, p0, c0, {...f, bays: [{t: 1.55}, {t: 3.2}, {t: 5.25, w: 1.1, door: 0}, {t: 7.25}], tops: [horns(5.28, 1.1, 16.15, {w: 1.05, y: [14.0, 15.3], n: 2})], dormers: [1.4, 2.8], ends: [0, R45.lean], g: paint(8.75, {shops: [shop(2.95, 7.9, PAINT, 0.6, 2.7, 0.9)], doors: doors(1.35, 1, 'dark')})});
  front(b, c0, side, {...f, bays: [{t: 1.7, w: 1.05}, {t: 4.15, w: 1.05}, {t: 6.6, w: 1.05}, {t: 8.75, w: 1.05}], ends: [R45.lean, 0], pipe: 7.75, g: {street: 'Chasséstraat', paint: [[0, 5.5]], col: WOOD, shops: [shop(1.05, 4.5, WOOD, 0.6, 2.6, 0.9)], windows: [win(6.55, 1.05, 1.0, 3.35)], doors: doors(8.35, 1, 'dark', 0.8)}});
  blockBody(b, [p0, c0, side, [-19.43, -5.42]], [0, 1], {eaves: R45.eaves, roof: R45.roof, lean: R45.lean}, k.wall, 'copper');
}

const S65 = at([4.65, 6.75, 4.2], [7.75, 9.85, 7.4], [10.9, 13.0, 10.55]), R65: Slope = {eaves: 14.55, roof: 15.6, lean: 0.9};
const swan = (m: number, y = 16.9): Top => ({m, half: [[1.55, 14.75], [1.14, 15.2], [1.14, y - 0.85], [0.95, y - 0.65], [0.5, y]], w: 1.05, y: [14.35, y - 1.15], n: 2});
/** Nos. 65 to 71 with the corner on the side street. */
export function buildAdmiraal65Row(_w: number, _d: number, b: BuildingTools) {
  const k = DARK, east: P2 = [4.89, 5.25], c0: P2 = [3.36, -8.23], c1: P2 = [0.26, -9.23], F = {S: S65, slope: R65, k, bare: true}, LIGHT: Partial<Front> = {k: BRICK, band: STONE, gutter: 'rail', slope: {eaves: 14.55, roof: 14.9, lean: 0.6}}, wood = (W: number, o: Ground): Ground => ({paint: [[0, W]], col: WOOD, ...o}), sh = (a: number, z: number) => shop(a, z, WOOD, 0.75, 2.7, 0.9);
  front(b, east, c0, {...F, bays: [{t: 1.6}, {t: 4.0}, {t: 6.6, w: 2.0}, {t: 10.05}, {t: 12.2}], dormers: [2.9, 11.2], pipe: 5.15, ends: [0, R65.lean], g: wood(13.5, {street: 'Chasséstraat', shops: [sh(2.6, 5.55), sh(6.15, 9.15), sh(9.8, 12.8)], doors: doors(1.05, 1, WOOD, 0.95)})});
  front(b, c0, c1, {...F, bays: [{t: 1.62, w: 2.3, door: 0}], tops: [{m: 1.62, half: [[1.18, 17.25], [0.88, 17.25], [0.88, 16.95]], w: 1.1, y: [14.75, 16.1], n: 2}], ends: [R65.lean * 0.4, 0], g: wood(3.25, {shops: [sh(0.45, 2.75)]})});
  blockBody(b, [east, c0, c1, [-3.17, 1.47], [-3.99, 3.7], [1.91, 5.59]], [0, 1], {eaves: R65.eaves, roof: R65.roof, lean: R65.lean}, k.wall, 'copper');
  row(b, [c1, [-7.6, -11.75], [-15.47, -14.28], [-23.33, -16.8], [-31.2, -19.32]], S65, R65, [
    {k, bays: [{t: 1.45}, {t: 3.3, w: 1.1, door: 1}, {t: 5.2}, {t: 7.3}], tops: [swan(3.3)], dormers: [6.15], pipe: 0.5, g: wood(8.2, {shops: [sh(1.0, 4.0), sh(5.6, 7.7)], doors: doors(4.45, 1, PAINT)})},
    {k, bays: [{t: 1.55}, {t: 3.65}, {t: 5.5, w: 1.1, door: 1}, {t: 7.25}], tops: [swan(5.5, 16.75)], dormers: [2.65], pipe: 0.3, g: paint(8.2, {col: GREY, shops: [shop(0.6, 3.6), shop(5.4, 7.7)], doors: doors(4.2, 1, 'dark')})},
    {...LIGHT, bays: [{t: 1.5}, {t: 3.1, w: 1.05, door: 1}, {t: 4.8}, {t: 6.7}], tops: [{m: 3.1, half: [[1.62, 16.05], [1.05, 16.2], [0.62, 16.95]], w: 1.05, y: [14.5, 15.8], n: 2}], pipe: 0.5, g: {shops: [shop(1.45, 4.7, 'dark', 0.6, 2.75, 0.5)], doors: doors(6.0, 2, 'red', 0.8)}},
    {...LIGHT, bays: [{t: 1.2}, {t: 3.3}, {t: 5.15, w: 1.1, door: 1}, {t: 7.0}], tops: [{m: 5.2, half: [[1.75, 16.05], [1.1, 16.2], [0.66, 17.0]], w: 1.05, y: [14.5, 15.85], n: 2}], pipe: 7.95, g: {shops: [shop(1.0, 4.2, 'dark', 0.6, 2.75, 0.5)], doors: [...doors(4.8, 2, 'red'), ...doors(6.7, 1, 'dark')]}},
  ]);
}

/** Nos. 73 to 77, the corner turret included. */
export function buildAdmiraal73Row(_w: number, _d: number, b: BuildingTools) {
  const k = DARK, c0: P2 = [-18.01, -15.34], c1: P2 = [-19.34, -14.06], end: P2 = [-18.25, -3.52], p0: P2 = [-10.65, -12.98], blue = (W: number, o: Ground): Ground => ({paint: [[0, W]], col: 'blue', ...o});
  row(b, [[5.08, -7.93], [-2.79, -10.45], p0], S65, R65, [
    {k, bays: [{t: 1.3}, {t: 3.45}, {t: 5.4, w: 1.1, door: 1}, {t: 7.25}], tops: [{m: 5.45, half: [[1.5, 14.85], [1.12, 15.25], [1.12, 16.35], [1.36, 16.5], [1.36, 17.15]], w: 1.1, y: [14.45, 15.9], n: 2}], dormers: [2.4], g: blue(8.2, {shops: [shop(1.45, 7.7, PAINT, 0.6, 2.9, 0.5)], doors: doors(0.6, 1, 'red')})},
    {k, bays: [{t: 1.75}, {t: 3.55, w: 1.1, door: 0}, {t: 5.4}, {t: 7.45}], tops: [{m: 3.6, half: [[1.5, 14.75], [1.05, 15.15], [1.05, 16.45]], w: 1.1, y: [14.3, 15.6]}], dormers: [6.3], pipe: 0.55, g: blue(8.2, {shops: [shop(1.3, 3.6, 'dark', 0.6, 2.7, 0.8), shop(4.6, 7.0, 'dark', 0.6, 2.7, 0.8)], doors: doors(7.2, 1, 'red')})},
  ]);
  const F = {S: S65, slope: R65, k, bare: true};
  front(b, p0, c0, {...F, bays: [{t: 2.35, w: 2.35}, {t: 4.75}, {t: 6.6}], tops: [horns(2.25, 1.15, 16.9, {w: 1.1, y: [14.45, 15.85], n: 2})], dormers: [5.5], pipe: 0.4, ends: [0, 0.5], g: paint(7.7, {col: 'dark', piers: true, shops: [shop(0.7, 3.6, 'dark', 0.6, 2.7, 0.8), shop(4.3, 7.2, 'dark', 0.6, 2.7, 0.8)]})});
  const W = length({a: c0, b: c1});
  front(b, c0, c1, {...F, k: {...k, ...CORNER}, bays: [{t: W / 2, w: 1.0, door: 0, wide: W - 0.1}], tops: [{m: W / 2, half: [[W / 2, 18.6]], w: 0.95, y: [15.4, 17.0], hoist: false}], g: paint(W, {col: 'dark', doors: doors(W / 2 - 0.5, 1, 'dark', 1.0)})});
  turret(new Pen(b, {a: c0, b: c1}), W, k);
  front(b, c1, end, {...F, bays: [{t: 5.35, w: 1.1}, {t: 6.85, w: 1.1}, {t: 9.6, w: 1.1}], dormers: [7.4, 9.7], ends: [0.5, 0], pipe: 10.45, g: {street: 'Van Speijkstraat', paint: [[0, 8.0]], col: 'dark', shops: [shop(0.45, 3.6, 'dark', 0.6, 2.7, 0.8), shop(4.1, 7.5, 'dark', 0.6, 2.7, 0.8)], doors: doors(9.2, 1, 'dark', 0.8)},
    // the wall by the corner has no windows, only arches and panels in the brick
    more: p => { for (const t of [1.2, 2.95]) for (const s of S65) { p.face(rect(t - 0.55, t + 0.55, s.sill, s.head - 0.1), [], 0.016, 'brick'); p.face(rect(t - 0.47, t + 0.47, s.sill + 0.08, s.head - 0.18), [], 0.02, k.wall); } }});
  blockBody(b, [p0, c0, c1, end, [-14.11, -2.19]], [0, 1, 2], {eaves: R65.eaves, roof: R65.roof, lean: R65.lean}, k.wall, 'copper');
}
/** The square turret over a cut-off corner: brick cheeks, overhanging eaves, a slate spire. */
function turret(p: Pen, W: number, k: Look) {
  const y = 18.6, d = 2.6;
  p.quad([0, 14.4, -d], [0, 14.4, 0], [0, y, 0], [0, y, -d], k.wall); p.quad([W, 14.4, 0], [W, 14.4, -d], [W, y, -d], [W, y, 0], k.wall); p.quad([W, 14.4, -d], [0, 14.4, -d], [0, y, -d], [W, y, -d], k.wall);
  p.box(-0.45, W + 0.45, y, y + 0.3, -d - 0.4, 0.5, TRIM);
  const g = new T.ConeGeometry(1, 2.4, 4, 1, true).rotateY(Math.PI / 4).scale((W + 0.9) / Math.SQRT2, 1, (d + 0.9) / Math.SQRT2).translate(W / 2, y + 1.5, -d / 2 + 0.05);
  p.put(g, k.roof);
  p.box(W / 2 - 0.04, W / 2 + 0.04, y + 2.6, y + 3.4, -d / 2, -d / 2 + 0.08, 'green');
}

const S62 = at([5.05, 7.15, 4.35], [8.3, 10.5, 7.75], [11.6, 13.9, 11.05]), R62: Slope = {eaves: 15.35, roof: 16.4, lean: 0.9};
const broad = (m: number, h = 1.7, n = 3): Top => ({m, half: [[h, 16.2], [0.82, 17.7]], w: n > 2 ? 1.75 : 1.0, y: [15.35, 16.75], n});
const curl = (m: number): Top => ({m, half: [[1.6, 15.55], [1.28, 15.95], [1.28, 16.75], [0.75, 17.2], [0.6, 17.85]], w: 0.95, y: [15.35, 16.6], n: 2});
/** Nos. 62 to 72; the numbers fall from left to right. */
export function buildAdmiraal62Row(_w: number, _d: number, b: BuildingTools) {
  const YELLOW: Look = {...BRICK, wall: 'sandstone', arch: 'brick'};
  row(b, [[-44.71, -2.87], [-37.09, -0.41], [-29.48, 2.06], [-21.88, 4.52], [-14.26, 6.99], [-6.65, 9.45], [-0.17, 11.56]], S62, R62, [
    {k: YELLOW, band: 'red', bays: [{t: 1.1}, {t: 3.2}, {t: 5.15, w: 1.1, door: 0}, {t: 7.1}], tops: [horns(5.15, 1.15, 18.5, {w: 1.15, y: [15.65, 16.95]})], dormers: [2.0], g: {windows: [win(3.2, 1.15, 1.35, 3.6), win(5.15, 1.15, 1.35, 3.6), win(7.1, 1.15, 1.35, 3.6)], doors: doors(0.6, 2, 'red')}},
    {band: 'red', bays: [{t: 1.45, w: 2.5, door: 0}, {t: 4.2}, {t: 6.3}], tops: [{m: 1.5, half: [[1.48, 16.6], [1.3, 16.75], [0.9, 17.7]], w: 1.75, y: [15.45, 16.65], n: 3}], pipe: 7.75, g: {windows: [win(0.8), win(2.2), win(4.2)], doors: doors(5.45, 2, 'red')}},
    {band: 'red', bays: [{t: 1.2}, {t: 3.35}, {t: 5.35, w: 1.1, door: 0}, {t: 7.25}], tops: [curl(5.4)], g: {windows: [win(3.35), win(5.35), win(7.25)], doors: doors(0.5, 2, 'red')}},
    {band: 'red', bays: [{t: 0.7}, {t: 2.55, w: 1.1, door: 0}, {t: 4.5}, {t: 6.6}], tops: [curl(2.5)], dormers: [5.6], pipe: 7.8, g: {windows: [win(0.7), win(2.55), win(4.5)], doors: doors(5.9, 2, 'red')}},
    {band: 'red', bays: [{t: 0.7}, {t: 2.75}, {t: 5.75, w: 2.55, door: 0}], tops: [{m: 5.75, half: [[1.85, 16.75], [1.55, 16.95], [1.2, 17.35], [1.05, 17.85]], w: 1.75, y: [15.5, 16.75], n: 3}], dormers: [1.0, 3.0], pipe: 7.85, g: {windows: [win(2.75), win(5.75, 2.4)], doors: doors(0.15)}},
    {band: 'red', bays: [{t: 0.7}, {t: 2.8, w: 1.1, door: 0}, {t: 4.95}], tops: [broad(2.8, 1.5, 2)], pipe: 6.7, g: {windows: [win(0.7), win(2.8)], doors: doors(4.3, 2, 'red')}},
  ]);
}
/** Nos. 74 to 82. */
export function buildAdmiraal74Row(_w: number, _d: number, b: BuildingTools) {
  const grey = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'} as Look;
  row(b, [[-36.81, -3.18], [-29.2, -0.71], [-21.59, 1.75], [-13.98, 4.21], [-6.37, 6.68], [1.24, 9.14]], S62, R62, [
    {k: grey, band: 'red', bays: [{t: 1.5, w: 2.55, door: 1}, {t: 4.35}, {t: 6.45}], tops: [{...broad(1.55, 1.52, 2), half: [[1.52, 16.0], [0.82, 17.9]]}], dormers: [5.5], pipe: 7.8, g: paint(7.7, {col: STONE, windows: [win(0.7, 1.05, 1.8, 3.4), win(2.25, 1.05, 1.8, 3.4), win(4.6, 1.05, 1.8, 3.4)], doors: doors(5.95, 1, WOOD, 1.0)})},
    {k: grey, band: 'red', bays: [{t: 0.7}, {t: 2.6}, {t: 5.5, w: 2.45, door: 0}], tops: [broad(5.5)], dormers: [1.6], g: {shops: [shop(4.1, 6.3, 'dark', 0.9, 3.0, 0.7)], windows: [win(2.6, 1.1, 1.5, 3.45)], doors: [...doors(0.15, 2, WOOD, 0.65), ...doors(6.55, 1, 'dark')]}},
    {k: grey, band: 'red', bays: [{t: 1.85, w: 2.55, door: 0}, {t: 4.8}, {t: 6.85}], tops: [broad(1.85)], dormers: [5.9], pipe: 7.9, g: {windows: [win(1.1, 1.05), win(2.7, 1.05), win(4.8)], doors: doors(6.2)}},
    {band: 'red', bays: [{t: 0.75}, {t: 2.75}, {t: 5.6, w: 2.55, door: 0}], tops: [broad(5.6, 1.7, 2)], dormers: [1.8], g: {windows: [win(2.75), win(5.6, 2.3)], doors: doors(0.2, 2, 'red')}},
    {band: 'red', bays: [{t: 2.0, w: 2.6, door: 0}, {t: 4.85}, {t: 6.95}], tops: [broad(1.95, 1.8)], pipe: 7.9, g: {windows: [win(1.2, 1.05), win(2.75, 1.05), win(4.85)], doors: doors(6.2)}},
  ]);
}

export const ADMIRAAL: Record<string, (w: number, d: number, b: BuildingTools) => void> = {
  'adr-29-43': buildAdmiraal29Row, 'adr-45-55': buildAdmiraal45Row, 'adr-57-63': buildAdmiraal57Row, 'adr-65-71': buildAdmiraal65Row,
  'adr-73-77': buildAdmiraal73Row, 'adr-62-72': buildAdmiraal62Row, 'adr-74-82': buildAdmiraal74Row,
  ...ADMIRAAL_NORTH, ...ADMIRAAL_WEST,
};
