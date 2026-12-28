/**
 * Admiraal de Ruijterweg's shorter rows (1909-1912): 85-91, 154-160, 221-227, 251-271, 275-281, 262-268 and 385-389. Lower ground storeys
 * than the long rows, and a top floor that is half roof and half brick front. The words are those of amsterdam-1910-row.ts.
 *
 * Sizes were read off rectified panoramas of 2025-06 to 2025-09, nos. 91 and 156-160 of 2022-12, nos. 259, 265 and 271 of 2022-06 (Gemeente
 * Amsterdam, CC BY 4.0). No. 156 stood in scaffolding and follows no. 160.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {archRing, blockBody, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import type {Ground} from './clercq-95-builder';
import type {Floor} from './clercq-84-builder';
import {BRICK, doors, front as anyFront, GREY, PAINT, shop, STONE, TRIM, win, WOOD, type Front, type Head, type Top} from './amsterdam-1910-row';

const at = (...f: [number, number, number][]): Floor[] => f.map(([sill, head, floor]) => ({sill, head, floor}));
const DARK: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, RUST: Look = {...BRICK, wall: 'sandstone', arch: 'brick'}, PALE: Look = {...BRICK, arch: 'stone'};
const paint = (W: number, o: Ground): Ground => ({paint: [[0, W]], ...o});
const front = (b: BuildingTools, a: P2, z: P2, o: Front) => anyFront(b, a, z, {...o, g: {street: 'Admiraal de Ruijterweg', ...o.g}});
type Line = Omit<Front, 'S' | 'slope'> & {S?: Floor[]; slope?: Slope};
const row = (b: BuildingTools, P: P2[], S: Floor[], slope: Slope, list: Line[]) => list.forEach((o, i) => front(b, P[i], P[i + 1], {S, slope, ...o}));
/** The brick half of a top floor, flat along the top: middle, half its width, its height; windows as [place, width]. */
const block = (m: number, h: number, top: number, y: [number, number], w: Pt[], o: Partial<Top> = {}): Top => ({m, half: [[h, top]], at: w[0][0], w: w[0][1], also: w.slice(1), y, hoist: false, ...o});
const UP = [0, 1];

export function buildAdmiraal85Row(_w: number, _d: number, b: BuildingTools) {
  const S = at([4.05, 6.25, 3.62], [7.15, 9.3, 6.7]), R: Slope = {eaves: 10.15, roof: 12.4, lean: 0.8}, F = {S, slope: R, band: null, gutter: 'blocks', foot: 3.6} as const, y: [number, number] = [10.15, 12.35];
  const back: P2 = [-5.5, 3.89], c0: P2 = [5.94, 1.82], c1: P2 = [7.11, 0.29], e: P2 = [6.13, -4.62], mint = (W: number, a: number, o: Ground): Ground => ({paint: [[a, W]], col: 'blue', ...o});
  front(b, back, c0, {...F, bare: true, bays: [{t: 3.3, w: 0.8, floors: [0], grid: true}, {t: 5.25, grid: true}], tops: [block(6.2, 5.4, 13.35, y, [[5.25, 1.1]])], g: mint(11.6, 4.1, {street: 'Jan Evertsenstraat', piers: true, shops: [shop(4.6, 7.7, 'blue', 0.9, 2.75, 0.4), shop(8.5, 10.9, 'blue', 0.9, 2.75, 0.4)], windows: [win(1.2, 1.1, 1.0, 3.0)]}),
    // blind arches in the brick where a window would be
    more: p => { for (const [t, y0, y1] of [[2.65, 7.4, 11.9], [8.6, 5.6, 9.6], [10.2, 5.6, 9.6]]) { for (const s of [-1, 1]) p.box(t + s * 0.72 - 0.05, t + s * 0.72 + 0.05, y0, y1, 0, 0.05, 'greyBrick'); archRing(p, {t, w: 1.34, sill: y0, spring: y1, crown: y1 + 0.67}, 'greyBrick', {th: 0.1}); } }});
  front(b, c0, c1, {...F, bare: true, bays: [{t: 0.96, w: 1.0, grid: true}], tops: [block(0.96, 0.95, 13.35, y, [[0.96, 1.0]])], g: mint(1.92, 0, {doors: doors(0.5, 1, 'dark', 0.9)})});
  front(b, c1, e, {...F, bare: true, bays: [{t: 0.95, w: 1.7, grid: true}, {t: 3.1, grid: true}], tops: [block(1.05, 1.03, 13.4, y, [[0.95, 1.7]], {n: 2})], dormers: [2.95], g: mint(3.0, 0, {shops: [shop(0.35, 2.4, 'blue', 0.75, 3.0, 0.3)], doors: doors(3.15, 1, 'dark', 0.95)})});
  blockBody(b, [back, c0, c1, e, [-7.54, -2.11]], [0, 1, 2], R, 'brick', 'copper');
  row(b, [[6.12, -4.57], [5.03, -10.53], [3.94, -16.49], [2.84, -22.45]], S, R, [
    {...F, bays: [{t: 0.85}, {t: 2.65, door: 0}, {t: 4.35}], tops: [block(3.87, 2.17, 13.3, y, [[2.65, 1.1], [4.35, 1.1]])], dormers: [0.85], g: paint(6, {col: GREY, shops: [shop(1.2, 4.8, GREY, 0.35, 2.55, 0.5)], doors: doors(0.1, 1, 'dark', 0.8)})},
    {...F, bays: [{t: 0.6}, {t: 2.35, door: 0}, {t: 4.1}], tops: [block(1.58, 1.57, 13.25, y, [[0.6, 1.1], [2.35, 1.1]])], dormers: [3.95], pipe: 5.5, g: paint(6, {col: 'dark', shops: [shop(0.25, 2.9, 'dark', 0.8, 2.85, 0.4), shop(3.6, 4.7, 'dark', 0.35, 2.85, 0.4)], doors: doors(5.0, 1, 'dark')})},
    {...F, bays: [{t: 1.25}, {t: 3.0, door: 0}, {t: 4.75}], tops: [block(4.08, 1.96, 13.55, y, [[3.0, 1.1], [4.75, 1.1]])], dormers: [1.1], pipe: 0.25, g: paint(6, {col: 'dark', shops: [shop(1.3, 3.0, 'dark', 0.8, 2.85, 0.4), shop(3.4, 5.5, 'dark', 0.8, 2.85, 0.4)], doors: doors(0.45, 1, 'dark')})},
  ]);
  // the single storey beside it, a terrace behind a low wall on its roof
  front(b, [-11.87, 5.0], back, {S: [], slope: {eaves: 4.0, roof: 4.05, lean: 0.4}, band: null, gutter: 'coping', foot: 3.8, deep: 5.9, bays: [], g: {street: 'Jan Evertsenstraat', windows: [win(1.5, 1.15, 0.95, 3.1), win(3.75, 1.45, 0.95, 3.1)]},
    more: (p, W) => { for (const t of [0.2, 3.1, W - 0.2]) p.box(t - 0.2, t + 0.2, 4.0, 4.9, -0.3, 0.02, 'brick'); p.box(0.4, W - 0.4, 4.7, 4.78, -0.18, -0.12, 'green'); for (let t = 0.55; t < W - 0.4; t += 0.24) if (Math.abs(t - 3.1) > 0.25) p.box(t - 0.02, t + 0.02, 4.05, 4.7, -0.17, -0.13, 'green'); }});
}

export function buildAdmiraal154Row(_w: number, _d: number, b: BuildingTools) {
  const S = at([4.2, 6.4, 3.75], [7.3, 9.55, 6.95], [10.55, 12.8, 10.2]), R: Slope = {eaves: 13.8, roof: 15.15, lean: 0.9}, F = {gutter: 'blocks', band: null, foot: 3.8} as const;
  row(b, [[-11.9, -27.67], [-10.44, -19.64], [-8.97, -11.62], [-7.51, -3.59], [-6.05, 4.44]], S, R, [
    {...F, k: DARK, bays: [{t: 0.95}, {t: 3.15}, {t: 6.0, w: 2.4, door: 0}], lucarnes: [{t: 6.0, w: 2.4, flat: true}], dormers: [2.3], pipe: 7.8, g: paint(7.6, {windows: [win(3.2, 1.1, 1.0, 3.0), win(6.0, 2.3, 1.0, 3.0)], doors: doors(0.45, 1, 'red', 1.0)})},
    {...F, k: {...BRICK, wall: 'blue', arch: 'blue'}, heads: ['blocks', 'blocks', 'blocks'], bays: [{t: 0.85}, {t: 3.1}, {t: 4.95, door: 0}, {t: 6.8}], lucarnes: [{t: 4.95}], dormers: [2.1], g: {windows: [win(3.1, 1.15, 1.0, 3.1), win(4.95, 1.15, 1.0, 3.1), win(6.75, 1.15, 1.0, 3.1)], doors: doors(0.2, 2, 'red', 0.8)}},
    {...F, k: DARK, bays: [{t: 1.3}, {t: 3.4}, {t: 6.05, w: 2.4, door: 0}], lucarnes: [{t: 6.05, w: 2.4, flat: true}], g: {windows: [win(3.4, 1.1, 1.0, 3.0), win(6.05, 2.3, 1.0, 3.0)], doors: doors(0.45, 2, 'red', 0.8)}},
    {...F, k: {...DARK, arch: 'gold'}, S: at([4.4, 6.75, 3.9], [7.95, 10.35, 7.6], [11.5, 13.9, 11.05]), slope: {eaves: 15.05, roof: 15.9, lean: 0.7}, bays: [{t: 1.7}, {t: 4.05}, {t: 6.05, door: 1}, {t: 7.45, w: 1.0}], lucarnes: [{t: 4.1}], g: paint(8.0, {piers: true, shops: [shop(2.4, 6.3, PAINT, 0.4, 2.5, 0.8)], doors: [...doors(1.05, 1, PAINT, 0.9), ...doors(7.1, 1, PAINT)]})},
  ]);
}

export function buildAdmiraal221Row(_w: number, _d: number, b: BuildingTools) {
  const S = at([3.6, 5.75, 3.12], [6.8, 8.9, 6.3], [9.95, 12.1, 9.55]), R: Slope = {eaves: 13.4, roof: 14.45, lean: 0.9}, F = {k: PALE, band: STONE, bandYs: [4.95, 8.25, 11.45], gutter: 'blocks', foot: 3.1} as const, c: P2 = [4.89, 3.66], side: P2 = [-3.25, 5.14], G: [number, number] = [0.65, 2.55];
  front(b, side, c, {...F, S, slope: R, bare: true, bays: [{t: 2.0}], chimneys: [[5.65, 16.6]], pipe: 0.7, ends: [0, R.lean], g: {street: 'De Rijpstraat', piers: true, shops: [shop(4.4, 7.0, GREY, 0.45, 2.45, 0.2)], windows: [win(2.0, 1.15, ...G)]}});
  front(b, c, [3.21, -5.17], {...F, S, slope: R, bare: true, bays: [{t: 3.4, w: 2.6, door: 0}, {t: 7.15}], tops: [{m: 3.25, half: [[2.2, 13.6], [0.4, 15.9], [0.32, 16.35]], w: 1.15, n: 2, y: [13.25, 14.65]}], ends: [R.lean, 0], g: {paint: [[0.3, 5.1]], shops: [shop(2.35, 4.75, GREY, 0.55, 2.45, 0.2)], doors: [...doors(0.8, 1, WOOD, 1.0), ...doors(6.2, 2, WOOD, 0.95)]}});
  blockBody(b, [side, c, [3.21, -5.17], [-4.85, -3.64]], [0, 1], R, 'brick', 'copper');
  row(b, [[3.21, -5.17], [1.53, -14.0], [-0.14, -22.83], [-1.82, -31.66]], S, R, [
    {...F, k: BRICK, band: TRIM, heads: ['lintel', 'lintel', 'lintel'], bays: [{t: 1.0}, {t: 3.1}, {t: 5.8, w: 2.5, door: 0}, {t: 8.35}], lucarnes: [{t: 3.05, w: 1.5, flat: true}], pipe: 7.45, g: {windows: [win(3.15, 1.1, ...G), win(5.85, 2.4, ...G)], doors: [...doors(0.2, 2, WOOD, 0.9), ...doors(7.9, 1, WOOD, 0.95)]}},
    {...F, bays: [{t: 1.9}, {t: 4.65, w: 2.5, door: 0}, {t: 7.65}], lucarnes: [{t: 1.85, w: 1.5, flat: true}], pipe: 6.45, g: {windows: [win(1.95, 1.1, ...G), win(4.6, 2.4, ...G)], doors: [...doors(0.1, 1, WOOD, 0.95), ...doors(6.8, 2, WOOD, 0.95)]}},
    {...F, bays: [{t: 0.9}, {t: 3.75, w: 2.5, door: 0}, {t: 7.3, w: 1.3}], lucarnes: [{t: 0.95, w: 1.5, flat: true}], pipe: 5.7, g: {windows: [win(0.9, 1.1, ...G), win(3.75, 2.5, ...G)], doors: doors(6.75, 1, 'dark', 1.1)}},
  ]);
}

const S251 = at([3.75, 5.95, 3.42], [6.95, 9.1, 6.6], [10.1, 12.3, 9.9]), R251: Slope = {eaves: 13.5, roof: 14.85, lean: 0.9};
/** Nos. 259 and 265: ochre brick, a balustrade between two posts over a broad attic window. */
const rust = (m: number): Partial<Line> => ({k: RUST, band: null, foot: 4.25, S: at([4.95, 7.3, 4.4], [8.4, 10.8, 7.95], [11.85, 13.0, 11.6]), slope: {eaves: 13.35, roof: 14.3, lean: 1.1}, gutter: 'blocks',
  tops: [{m, half: [[2.02, 16.15], [1.68, 16.15], [1.68, 15.55]], w: 2.4, n: 3, y: [11.9, 14.05], hoist: false}]});
export function buildAdmiraal251Row(_w: number, _d: number, b: BuildingTools) {
  const W3: Head[] = ['lintel', 'lintel', 'lintel'], F = {k: DARK, band: 'gold', gutter: 'blocks', foot: 3.55} as const, tent = (m: number): Top => ({m, half: [[1.8, 14.1], [0.15, 16.15]], w: 2.05, n: 3, y: [13.35, 14.4]}), G: [number, number] = [0.7, 2.75];
  const lights = (t: number) => [win(t, 1.15, ...G), win(t - 1.25, 0.6, ...G), win(t + 1.25, 0.6, ...G)];
  row(b, [[5.1, 1.29], [2.82, -4.89], [0.32, -11.45], [-1.9, -17.05], [-4.36, -23.09], [-7.08, -28.99], [-9.81, -34.89]], S251, R251, [
    {...F, heads: W3, bays: [{t: 1.8, door: 0, side: 1.22}, {t: 4.85, w: 1.2}], tops: [tent(1.82)], dormers: [4.85], pipe: 6.1, arches: [4.85], g: {windows: lights(1.8), doors: doors(4.09, 2, WOOD)}},
    {...F, bays: [{t: 1.35}, {t: 3.4, door: 0}, {t: 5.1}], lucarnes: [{t: 3.4}], dormers: [1.3, 4.95], pipe: 0.1, arches: [1.32], g: {windows: [win(3.4, 1.15, ...G), win(5.1, 1.15, ...G)], doors: doors(0.56, 2, 'red')}},
    {...F, bays: [{t: 1.0}, {t: 2.85, door: 0}, {t: 4.9}], lucarnes: [{t: 2.8}], dormers: [1.15, 4.85], pipe: 5.9, arches: [4.9], g: {windows: [win(1.05, 1.15, ...G), win(2.85, 1.15, ...G)], doors: doors(4.14, 2, WOOD)}},
    {...F, heads: W3, bays: [{t: 1.3, w: 1.2}, {t: 4.3, door: 0, side: 1.22}], tops: [tent(4.45)], dormers: [1.4], pipe: 0.1, arches: [1.3], g: {windows: lights(4.3), doors: doors(0.54, 2, WOOD)}},
    {...rust(2.04), bays: [{t: 0.8, floors: UP}, {t: 2.65, door: 0, floors: UP}, {t: 4.85, floors: UP, arched: true}, {t: 4.85, w: 1.0, floors: [2]}], pipe: 6.3, arches: [4.8], g: {windows: [win(0.8, 1.2, 1.4, 3.75), win(2.65, 1.2, 1.4, 3.75)], doors: doors(4.04, 2, 'red')}},
    {k: DARK, band: 'gold', gutter: 'blocks', foot: 3.65, S: at([4.2, 6.5, 3.7], [7.5, 9.75, 7.1], [11.0, 12.2, 10.7]), slope: {eaves: 12.7, roof: 13.6, lean: 0.9}, bays: [{t: 1.35, floors: UP}, {t: 3.45, door: 0, floors: UP}, {t: 5.2, floors: UP}, {t: 0.9, w: 0.5, floors: [2]}, {t: 1.8, w: 0.5, floors: [2]}],
      tops: [{m: 4.42, half: [[2.02, 14.2]], at: 3.45, w: 1.2, also: [[5.25, 1.2]], y: [10.9, 13.0]}], pipe: 0.15, g: paint(6.4, {shops: [shop(3.3, 5.9, PAINT, 0.6, 2.5, 0.6)], doors: [...doors(0.6, 1, 'red'), ...doors(1.55, 2, 'red')]})},
  ]);
}
/** Nos. 263 to 271; the big corner house at no. 273 stays as it is. */
export function buildAdmiraal263Row(_w: number, _d: number, b: BuildingTools) {
  const F = {k: DARK, gutter: 'blocks'} as const, G: [number, number] = [0.75, 2.85], low: Slope = {eaves: 10.45, roof: 12.2, lean: 0.8}, peak = (m: number, h: number, t: number): Top => ({m, half: [[h, 13.75], [h - 0.35, 13.75], [h - 0.35, 13.55], [0.3, 14.15]], at: t, w: 1.95, n: 2, y: [10.35, 12.35]});
  row(b, [[8.6, -0.39], [5.87, -6.29], [3.15, -12.19], [0.43, -18.09], [-2.29, -24.0], [-5.02, -29.9]], at([3.95, 6.15, 3.45], [7.2, 9.4, 6.8]), low, [
    {...F, band: STONE, foot: 3.7, S: at([4.3, 6.6, 3.72], [7.6, 9.95, 7.2], [11.1, 12.35, 10.8]), slope: {eaves: 12.8, roof: 13.7, lean: 0.9}, bays: [{t: 0.85, floors: UP}, {t: 2.7, door: 0, floors: UP}, {t: 4.9, floors: UP}, {t: 4.4, w: 0.45, floors: [2]}, {t: 5.35, w: 0.45, floors: [2]}],
      tops: [{m: 1.88, half: [[1.87, 14.35]], at: 2.7, w: 1.15, also: [[0.85, 1.15]], y: [11.1, 13.2]}], pipe: 6.15, g: {windows: [win(0.85, 1.15, 0.8, 3.05), win(2.7, 1.15, 0.8, 3.05)], doors: doors(3.95, 2, WOOD, 0.8)}},
    {...rust(3.95), bays: [{t: 0.8, floors: UP, arched: true}, {t: 3.0, door: 1, floors: [1]}, {t: 4.95, floors: UP}, {t: 0.8, w: 1.0, floors: [2]}], oriels: [{t: 3.0, w: 2.1, on: [0], white: 'blue', depth: 0.6, cant: 0.2}], arches: [0.92], g: {windows: [win(3.0, 1.2, 1.4, 3.75), win(4.95, 1.2, 1.4, 3.75)], doors: doors(0.16, 2, PAINT)}},
    {...F, band: 'gold', foot: 3.45, bays: [{t: 1.2}, {t: 2.95, door: 0}, {t: 5.0}], tops: [peak(2.05, 2.03, 2.05)], dormers: [5.0], pipe: 6.3, arches: [4.95], g: {windows: [win(1.2, 1.15, ...G), win(2.95, 1.15, ...G)], doors: doors(4.19, 2, 'dark')}},
    {...F, band: 'gold', foot: 3.45, bays: [{t: 1.0}, {t: 3.05, door: 0}, {t: 4.8}], tops: [peak(4.22, 2.25, 3.95)], dormers: [1.0], pipe: 0.1, arches: [0.92], g: {windows: [win(3.05, 1.15, ...G), win(4.8, 1.15, ...G)], doors: doors(0.16, 2, WOOD)}},
    {...F, band: 'gold', foot: 4.0, S: at([4.7, 6.95, 4.15], [8.0, 10.25, 7.55]), slope: {eaves: 11.2, roof: 13.1, lean: 0.8}, bays: [{t: 0.75}, {t: 2.5, door: 0}, {t: 4.6, arched: true}], tops: [{m: 1.85, half: [[1.83, 14.6], [1.45, 14.6], [1.45, 14.35]], at: 1.65, w: 1.8, y: [11.1, 12.9], round: true}], dormers: [4.6], arches: [4.55], g: {windows: [win(0.75, 1.15, 1.2, 3.45), win(2.5, 1.15, 1.2, 3.45)], doors: doors(3.79, 2, 'red')}},
  ]);
}

export function buildAdmiraal275Row(_w: number, _d: number, b: BuildingTools) {
  const S = at([4.15, 6.45, 3.65], [7.55, 9.85, 7.2], [11.0, 12.3, 10.7]), R: Slope = {eaves: 12.75, roof: 13.4, lean: 1.0}, F = {k: DARK, band: 'gold', gutter: 'blocks', foot: 3.6, S, slope: R} as const, y: [number, number] = [11.0, 13.2], G: [number, number] = [0.7, 3.0];
  const c: P2[] = [[-8.26, 7.24], [5.44, 0.02], [6.06, -0.3], [6.4, -1.33], [6.03, -1.93], [3.34, -6.35]], tower = {...F, bare: true, slope: {eaves: 13.6, roof: 13.7, lean: 0.1}, foot: 3.6, band: null, gutter: 'coping'} as const;
  front(b, c[0], c[1], {...F, bare: true, bays: [...[0.95, 2.85, 5.5, 13.2].flatMap(t => [{t, floors: UP}, {t, w: 0.95, floors: [2]}]), {t: 8.25, door: 0, floors: UP}, {t: 10.1, door: 0, floors: UP}], tops: [block(9.15, 2.2, 14.45, y, [[9.15, 1.95]], {n: 2, hoist: true})], pipe: 3.9, ends: [0, 0],
    g: {street: 'Reinaert de Vosstraat', piers: true, shops: [shop(12.3, 14.4, GREY, 0.7, 2.8, 0.2)], windows: [win(3.0, 1.15, ...G), win(5.5, 1.15, ...G), win(8.25, 1.15, ...G), win(10.1, 1.15, ...G)], doors: doors(0.1, 2, 'red', 0.8)}});
  front(b, c[1], c[2], {...tower, bays: [{t: 0.35, w: 0.38, floors: UP}], g: {}});
  front(b, c[2], c[3], {...tower, S: at([4.15, 6.45, 3.65], [7.55, 9.85, 7.2], [11.0, 13.1, 10.6]), bays: [{t: 0.54, w: 0.7}], tops: [{m: 0.54, half: [[0.53, 14.0], [0.05, 14.5]], n: 0, y: [13.7, 13.8], hoist: false}], g: {doors: doors(0.12, 1, 'dark', 0.85)}});
  front(b, c[3], c[4], {...tower, bays: [{t: 0.35, w: 0.38, floors: UP}], g: {}});
  front(b, c[4], c[5], {...F, bare: true, bays: [{t: 1.5, floors: UP}, {t: 3.4, floors: UP}, {t: 1.5, w: 0.95, floors: [2]}, {t: 3.4, w: 0.95, floors: [2]}], pipe: 5.0, g: {piers: true, shops: [shop(0.6, 3.05, GREY, 0.7, 2.85, 0.2)], doors: doors(3.75, 1, 'red', 0.85)}});
  blockBody(b, [...c, [-8.18, 0.62]], [0, 1, 2, 3, 4], {eaves: R.eaves, roof: R.roof, lean: 0.5}, 'greyBrick', 'copper');
  row(b, [[3.34, -6.35], [-0.04, -11.9], [-3.42, -17.45], [-6.8, -23.0]], S, R, [
    {...F, bays: [{t: 0.95, floors: UP}, {t: 3.2, door: 0, floors: UP}, {t: 5.15, floors: UP}, {t: 0.95, w: 1.0, floors: [2]}], tops: [block(4.2, 2.28, 14.7, y, [[4.1, 1.95]], {n: 2, hoist: true})], arches: [1.0], g: {windows: [win(3.2, 1.15, ...G), win(5.15, 1.15, ...G)], doors: doors(0.24, 2, 'red')}},
    {...F, bays: [{t: 0.75, floors: UP}, {t: 2.55, door: 0, floors: UP}, {t: 4.75, floors: UP}, {t: 4.75, w: 1.0, floors: [2]}], tops: [block(1.8, 1.78, 14.45, y, [[1.65, 1.95]], {n: 2, hoist: true})], pipe: 6.1, arches: [4.65], g: {windows: [win(0.75, 1.15, ...G), win(2.55, 1.15, ...G)], doors: doors(3.89, 2, WOOD)}},
    {...F, k: RUST, band: null, S: at([4.05, 6.35, 3.65], [7.35, 9.6, 6.95], [10.7, 11.95, 10.4]), slope: {eaves: 12.3, roof: 13.0, lean: 1.0}, bays: [{t: 0.8, floors: UP, arched: true}, {t: 3.75, door: 1, floors: [1], side: 1.05}, {t: 0.8, w: 1.0, floors: [2]}], oriels: [{t: 3.75, w: 2.9, on: [0], depth: 0.6, cant: 0.55}],
      tops: [{m: 3.75, half: [[2.0, 13.6], [0.95, 13.6], [0.95, 14.2]], w: 2.5, n: 3, y: [10.7, 12.7]}], arches: [0.95], g: {windows: [win(2.95, 1.2, 0.8, 3.0), win(4.75, 1.2, 0.8, 3.0)], doors: doors(0.19, 2, WOOD)}},
  ]);
}

export function buildAdmiraal262Row(_w: number, _d: number, b: BuildingTools) {
  const S = at([3.9, 6.15, 3.42], [7.1, 9.35, 6.7]), R: Slope = {eaves: 10.4, roof: 12.2, lean: 0.8}, F = {band: 'gold', gutter: 'blocks', foot: 3.4, S, slope: R} as const, y: [number, number] = [10.55, 12.1], G: [number, number] = [0.7, 2.75], c: P2[] = [[-5.18, -25.2], [-17.36, -18.74], [-17.97, -16.59], [-14.68, -10.07]];
  const blue = (W: number, o: Ground): Ground => ({paint: [[0, W]], col: 'blue', ...o});
  front(b, c[0], c[1], {...F, bare: true, bays: [{t: 1.5}, {t: 3.9, door: 0}, {t: 5.6}, {t: 7.65}, {t: 9.35}, {t: 12.0, w: 2.3}], tops: [block(11.15, 2.6, 13.15, y, [[9.6, 0.8], [11.35, 0.8], [12.9, 0.8]])], lucarnes: [{t: 3.9}], dormers: [7.7], pipe: 6.65,
    g: blue(13.7, {street: 'Karel Doormanstraat', piers: true, shops: [shop(10.8, 13.0, 'blue', 0.65, 2.55, 0.2)], windows: [win(3.95, 1.15, ...G), win(5.65, 1.15, ...G), win(9.35, 1.15, ...G)], doors: [...doors(0.95, 1, PAINT, 1.1), ...doors(7.05, 1, PAINT, 1.1)]})});
  front(b, c[1], c[2], {...F, bare: true, bays: [{t: 1.12, w: 1.1, door: 0, wide: 1.7}], tops: [block(1.12, 1.1, 13.25, y, [[1.12, 0.9]])], g: blue(2.2, {doors: doors(0.65, 1, PAINT, 0.95)})});
  front(b, c[2], c[3], {...F, bare: true, bays: [{t: 1.2, w: 1.2}, {t: 3.35, w: 1.2}, {t: 5.9}], tops: [block(2.32, 2.3, 13.3, y, [[1.0, 0.8], [2.3, 0.8], [3.55, 0.8]])], dormers: [5.8], pipe: 7.1, g: blue(4.5, {piers: true, shops: [shop(0.8, 3.95, 'blue', 0.5, 2.5, 0.2)], doors: doors(5.05, 2, GREY, 0.8)})});
  blockBody(b, [...c, [-2.65, -15.97]], [0, 1, 2], R, 'brick', 'copper');
  row(b, [[-14.68, -10.07], [-12.0, -4.61], [-9.32, 0.86], [-6.64, 6.33]], S, R, [
    {...F, bays: [{t: 1.05}, {t: 3.1, door: 0}, {t: 4.9}], lucarnes: [{t: 3.15}], dormers: [1.05], pipe: 0.1, g: {windows: [win(3.15, 1.15, ...G), win(4.9, 1.15, ...G)], doors: doors(0.25, 2, WOOD, 0.8)}},
    {...F, bays: [{t: 1.5}, {t: 3.25, door: 0}, {t: 5.35}], lucarnes: [{t: 3.25}], dormers: [5.25], g: {windows: [win(1.5, 1.15, ...G), win(3.25, 1.15, ...G)], doors: doors(4.35, 2, WOOD, 0.8)}},
    {...F, bays: [{t: 0.75}, {t: 2.85, door: 0}, {t: 4.75}], tops: [block(3.04, 3.02, 13.7, [10.95, 12.3], [[0.8, 0.75], [2.05, 0.75], [3.6, 0.75], [4.85, 0.75]])], g: {windows: [win(2.9, 1.15, ...G), win(4.75, 1.15, ...G)], doors: doors(0.15, 2, 'red', 0.8)}},
  ]);
}

export function buildAdmiraal385Row(_w: number, _d: number, b: BuildingTools) {
  const S = at([3.7, 5.7, 3.12], [6.8, 8.8, 6.25], [9.95, 11.85, 9.5]), R: Slope = {eaves: 12.95, roof: 14.4, lean: 0.9}, F = {foot: 3.1, gutter: 'blocks', band: STONE, bandYs: [5.1, 8.3, 11.3]} as const, G: [number, number] = [0.65, 2.45], c: P2[] = [[-3.65, -14.19], [-9.79, -19.54], [-14.6, -13.69]];
  row(b, [[8.6, -2.91], [2.47, -8.65], [-3.65, -14.19]], S, R, [
    {...F, bays: [{t: 1.85}, {t: 3.4, w: 1.05, door: 0, wide: 1.6}, {t: 5.45}, {t: 7.5}], lucarnes: [{t: 3.4}, {t: 7.45}], pipe: 8.25, g: {windows: [win(1.85, 1.1, ...G), win(3.4, 1.1, ...G), win(5.45, 1.1, ...G)], doors: doors(6.7, 2, 'dark', 0.8)}},
    {...F, bays: [{t: 0.9, door: 0, wide: 1.55}, {t: 2.48, door: 0, wide: 1.55}], oriels: [{t: 5.75, w: 4.0, on: [0, 1, 2], white: true, depth: 0.85, up: 12.95}], tops: [{m: 5.7, half: [[2.1, 16.05]], w: 1.95, n: 2, y: [13.3, 15.1]}], dormers: [2.1], g: {windows: [win(0.95, 1.1, ...G), win(2.5, 1.1, ...G), win(4.6, 1.1, ...G)], doors: doors(5.85, 2, 'red', 0.9)}},
  ]);
  const Q = {...F, S, slope: R, band: TRIM, bare: true} as const;
  front(b, c[0], c[1], {...Q, bays: [{t: 1.25}, {t: 3.3, w: 0.7}, {t: 4.8, w: 1.05, door: 0, wide: 1.6}, {t: 6.3, w: 0.7}], lucarnes: [{t: 4.75}], dormers: [1.0], pipe: 2.35, ends: [0, R.lean], g: {shops: [shop(3.5, 6.1, PAINT, 0.55, 2.4, 0.4)], doors: doors(0.15, 1, 'red', 0.9)}});
  front(b, c[1], c[2], {...Q, bays: [{t: 5.45, w: 0.7}, {t: 6.55, w: 0.7}], lucarnes: [{t: 3.9}], chimneys: [[2.15, 16.3]], pipe: 4.85, ends: [R.lean, 0], g: {street: 'Wiltzanghlaan', shops: [shop(2.0, 4.6, PAINT, 0.55, 2.4, 0.4)], windows: [win(5.45, 0.8, ...G), win(6.55, 0.8, ...G)], doors: doors(0.5, 1, 'dark', 0.95)}});
  blockBody(b, [...c, [-9.1, -8.51]], [0, 1], R, 'brick', 'copper');
}

export const ADMIRAAL_WEST: Record<string, (w: number, d: number, b: BuildingTools) => void> = {
  'adr-85-91': buildAdmiraal85Row, 'adr-154-160': buildAdmiraal154Row, 'adr-221-227': buildAdmiraal221Row, 'adr-251-261': buildAdmiraal251Row,
  'adr-263-271': buildAdmiraal263Row, 'adr-275-281': buildAdmiraal275Row, 'adr-262-268': buildAdmiraal262Row, 'adr-385-389': buildAdmiraal385Row,
};
