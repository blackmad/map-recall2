/**
 * Da Costakade 53-95 (1902-1903), one line per house in the words of amsterdam-1910-row.ts: three storeys of windows under shallow brick
 * arches, a brick attic front in the middle of the roof edge (square, stepped, pointed or bell-shaped), and beside the ground floor either an
 * open stair behind an arch or a pair of house doors. The house on the De Clercqstraat corner (no. 51) and nos. 89 are left as they are.
 *
 * Sizes were read off rectified panoramas of 2025-07 (Gemeente Amsterdam, CC BY 4.0). Nos. 55 and 79 are visible only from across the
 * water, on panoramas of 2021-01; the attic of no. 55 and the shop storey of no. 79 follow their neighbours.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import type {Look, Pen, Pt, Slope} from './amsterdam-1900/pieces';
import type {Floor} from './clercq-84-builder';
import {cornerBody} from './amsterdam-1930-row';
import {BRICK, doors, front as anyFront, GREY, PAINT, shop, STONE, TRIM, win, WOOD, type Bay, type Front, type Head, type Top} from './amsterdam-1910-row';

type Line = Omit<Front, 'S' | 'slope'> & {S: Floor[]; e: number};
const RED: Look = {...BRICK, arch: 'sandstone'}, DARK: Look = {...BRICK, wall: 'greyBrick', arch: 'sandstone'}, ARCH: Head[] = ['arch', 'arch', 'arch'];
const roof = (e: number): Slope => ({eaves: e, roof: e + 0.35, lean: 1.3});
const row = (b: BuildingTools, P: P2[], list: Line[]) => list.forEach(({e, ...o}, i) => anyFront(b, P[i], P[i + 1], {k: RED, band: null, heads: ARCH, gutter: 'blocks', slope: roof(e), ...o, g: {street: 'Da Costakade', ...o.g}}));
/** Three storeys: the heads from the first floor up, and the sills; a balcony stands half a metre under the sill. */
const storeys = (h: [number, number, number], s: [number, number, number]): Floor[] => h.map((head, i) => ({sill: s[i], head, floor: s[i] - 0.4}));
/** A narrow window over the stair on the first floor, full ones above it. */
const overStair = (t: number): Bay[] => [{t, floors: [1, 2]}, {t, w: 1.0, floors: [0], raise: 0.7}];
const three = (a: number, m: number, z: number): Bay[] => [{t: a}, {t: m}, ...overStair(z)], broad = (m: number, z: number): Bay[] => [{t: m, w: 3.0}, ...overStair(z)];
const low = (...t: number[]) => t.map(x => win(x, 1.15, 1.15, 3.3));
/** The attic front: a plain square, or a wider head on shoulders with one step, both round an arched window. */
const square = (m: number, top: number, y: [number, number]): Top => ({m, half: [[1.27, top]], w: 1.2, y, round: true});
const stepped = (m: number, e: number, top: number, y: [number, number]): Top => ({m, half: [[1.2, e + 0.7], [1.4, e + 1.1], [1.4, top - 0.55], [1.2, top - 0.55], [1.2, top]], w: 1.3, y, round: true});

export function buildDaCostakade53Row(_w: number, _d: number, b: BuildingTools) {
  row(b, [[-7.72, -4.88], [-9.96, 1.31], [-11.69, 7.1], [-13.26, 12.35], [-14.92, 18.53], [-16.41, 24.34], [-17.64, 30.12], [-18.68, 36.1]], [
    {S: storeys([6.1, 9.3, 12.4], [4.15, 7.2, 10.4]), e: 14.0, bays: three(1.9, 3.8, 5.6), tops: [square(3.8, 16.6, [13.75, 15.4])], porch: [5.6, 1.3], pipe: 0.2, g: {paint: [[0.5, 6.5]], col: PAINT, windows: [win(1.7, 1.45, 0.35, 2.9), win(3.2, 1.45, 0.35, 2.9)]}},
    {S: storeys([6.3, 9.4, 12.5], [4.25, 7.35, 10.5]), e: 14.1, bays: three(1.05, 2.95, 4.85), tops: [square(2.95, 16.7, [13.85, 15.5])], porch: [4.85, 1.3], g: {windows: low(1.05, 2.95)}},
    {S: storeys([6.5, 9.5, 12.55], [4.35, 7.5, 10.6]), e: 14.15, bays: three(0.98, 2.8, 4.62), tops: [square(2.75, 16.9, [13.9, 15.7])], porch: [4.65, 1.3], pipe: 0.1, g: {windows: low(0.98, 2.8)}},
    {S: storeys([6.55, 9.9, 13.1], [4.3, 7.7, 11.1]), e: 14.7, bays: broad(2.65, 5.5), tops: [square(2.6, 17.6, [14.45, 16.35])], porch: [5.5, 1.3], g: {windows: [win(2.65, 3.0, 1.15, 3.3)]}},
    {S: storeys([6.5, 9.6, 12.65], [4.3, 7.5, 10.6]), e: 14.2, bays: three(1.2, 3.05, 4.85), heads: ['arch', 'arch', 'field'], tops: [{m: 3.0, half: [[2.8, 14.5], [2.35, 14.55], [2.35, 15.1], [1.7, 15.15], [1.25, 15.95], [1.05, 16.7], [1.05, 17.4]], w: 1.2, y: [14.1, 15.4], at: 3.05}], porch: [4.85, 1.3], pipe: 0.1, g: {windows: low(1.2, 3.05)}},
    {S: storeys([6.75, 10.0, 13.3], [4.5, 7.9, 11.2]), e: 14.75, bays: broad(2.15, 5.0), tops: [square(2.15, 17.7, [14.6, 16.45])], porch: [5.0, 1.3], pipe: 0.1, g: {windows: low(1.2, 3.15)}},
    {k: DARK, S: storeys([6.7, 10.1, 13.5], [4.4, 7.9, 11.3]), e: 15.0, bays: three(1.05, 3.05, 5.05), tops: [{m: 3.05, half: [[1.3, 16.5], [1.45, 17.0], [1.3, 17.8], [0.95, 18.0], [0.68, 18.4], [0.65, 18.95]], w: 1.35, y: [15.0, 16.75], round: true}], porch: [5.0, 1.45], g: {windows: low(1.05, 3.05)}},
  ]);
}

export function buildDaCostakade67Row(_w: number, _d: number, b: BuildingTools) {
  row(b, [[-6.23, -4.1], [-7.21, 1.83], [-7.92, 7.79], [-8.64, 13.82], [-9.03, 19.79], [-9.44, 25.84], [-9.57, 32.81], [-9.62, 39.7], [-9.33, 46.66]], [
    {S: storeys([6.85, 10.3, 13.6], [4.5, 8.0, 11.5]), e: 15.3, bays: three(1.05, 3.05, 5.05), tops: [{m: 3.0, half: [[2.95, 15.6], [2.35, 15.65], [2.35, 16.3], [1.8, 16.35], [1.3, 17.3], [1.05, 18.2], [1.05, 18.75], [0.3, 18.8], [0.3, 19.05]], w: 1.3, y: [15.05, 16.7], at: 3.05}], porch: [5.0, 1.3], g: {windows: low(1.05, 3.05)}},
    {S: storeys([6.8, 10.1, 13.5], [4.5, 7.9, 11.3]), e: 14.95, bays: three(1.05, 3.05, 5.05), tops: [stepped(3.1, 14.95, 18.4, [14.85, 16.7])], porch: [5.0, 1.3], pipe: 0.1, g: {windows: low(1.05, 3.05)}},
    {S: storeys([6.6, 9.85, 13.0], [4.4, 7.7, 10.9]), e: 14.7, bays: broad(2.4, 5.25), tops: [stepped(2.45, 14.7, 18.05, [14.6, 16.4])], porch: [5.3, 1.2], pipe: 4.2, g: {windows: low(1.55, 3.5)}},
    {k: DARK, S: storeys([6.9, 10.5, 13.8], [4.6, 8.1, 11.6]), e: 15.5, bays: three(0.95, 3.0, 5.05), heads: ['arch', 'arch', 'field'], tops: [{m: 3.0, half: [[2.96, 17.0], [2.35, 17.0], [2.35, 17.8], [1.72, 17.8], [1.72, 18.7], [1.05, 18.7], [1.05, 19.4]], w: 1.3, y: [15.45, 17.0]}], porch: [5.0, 1.35], g: {windows: low(0.95, 3.0)}},
    {k: DARK, S: storeys([6.6, 9.8, 13.0], [4.4, 7.7, 10.9]), e: 14.6, bays: [{t: 2.35, w: 3.0}, {t: 5.2}], tops: [stepped(2.35, 14.6, 18.0, [14.45, 16.2])], pipe: 6.0, g: {windows: low(1.35, 3.3), doors: doors(4.3, 2, WOOD, 0.75)}},
    {k: DARK, S: storeys([6.65, 9.95, 13.2], [4.4, 7.8, 11.1]), e: 14.8, bays: [{t: 1.35}, {t: 3.5, door: 0, floors: [0, 1]}, {t: 3.5, floors: [2], top: 'field'}, {t: 5.65}], tops: [stepped(3.5, 14.8, 18.3, [14.7, 16.5])], pipe: 6.85, g: {windows: low(1.35, 3.5), doors: doors(4.9, 2, 'dark', 0.75)}},
    {S: storeys([7.4, 10.7, 13.9], [5.2, 8.4, 11.6]), e: 15.1, bays: [{t: 1.4}, {t: 3.45, door: 0, floors: [0, 1]}, {t: 3.45, floors: [2], top: 'field'}, {t: 5.5}], tops: [stepped(3.45, 15.1, 18.45, [15.0, 16.8])], g: {windows: [win(1.4, 1.15, 1.2, 3.6), win(3.45, 1.15, 1.2, 3.6)], doors: doors(4.8, 2, 'dark', 0.75)}},
    {bare: true, k: DARK, S: storeys([7.4, 10.7, 14.0], [5.1, 8.6, 11.8]), e: 15.35, bays: [{t: 2.85, w: 3.1}, {t: 6.0}], tops: [stepped(2.85, 15.35, 18.8, [15.5, 17.3])], pipe: 0.1, g: {shops: [shop(3.7, 6.6, GREY, 0.95, 2.95, 0.75)], windows: [win(2.4, 1.15, 1.2, 3.3)], doors: doors(0.5, 1, 'dark', 0.95)}},
  ]);
  // No. 81 turns the corner of the Allard Piersonstraat: a narrow front with balconies, then the plain side wall with three rows of windows (panoramas 2025-07-03).
  const turn: P2[] = [[-9.62, 39.7], [-9.33, 46.66], [-7.2, 48.12], [2.82, 44.12]];
  row(b, turn.slice(1), [
    {bare: true, k: DARK, S: storeys([6.7, 9.9, 13.1], [4.5, 7.8, 11.0]), e: 15.35, heads: ['arch', 'arch', 'field'], bays: [{t: 1.29, w: 1.0, door: 0}], tops: [{m: 1.29, half: [[1.25, 17.2]], w: 0.95, y: [14.2, 16.0], round: true, hoist: false}], g: {doors: doors(0.8, 1, PAINT, 1.0)}},
    {bare: true, k: DARK, S: storeys([7.0, 10.0, 13.2], [4.7, 8.0, 11.2]), e: 15.35, bays: [5.85, 7.25, 9.35].map(t => ({t, w: 1.05})), tops: [{m: 6.5, half: [[1.3, 16.4], [1.0, 16.4], [1.0, 17.3]], w: 1.1, y: [14.5, 16.1]}], g: {shops: [shop(0.7, 3.8, PAINT, 0.6, 3.3, 0.5)], windows: [win(6.2, 1.1, 1.0, 3.2), win(9.3, 1.1, 1.0, 3.2)]}},
  ]);
  cornerBody(b, turn, 9, roof(15.35), DARK);
}

/* 1903: round-headed windows in threes under one arch, or balconies on brackets; pointed attic fronts, white cornices, hoods over the hoist. */
const point = (m: number, h: number, sh: number, top: number, y: [number, number], w = 0.95): Top => ({m, half: [[h, sh], [0.06, top]], w, y});
/** The boarded hood that leans out over the hoist, on two white brackets. */
const hood = (l: number, r: number, y: number, top: number) => (p: Pen) => {
  const o = 1.25;
  p.quad([l, y, 0.02], [r, y, 0.02], [r, top, o], [l, top, o], TRIM); p.quad([r, y + 0.12, 0], [l, y + 0.12, 0], [l, top + 0.12, o], [r, top + 0.12, o], 'slate');
  for (const t of [l, r]) { p.quad([t, y, 0], [t, y + 0.12, 0], [t, top + 0.12, o], [t, top, o], TRIM); p.quad([t, y + 0.12, 0], [t, y, 0], [t, top, o], [t, top + 0.12, o], TRIM); }
  p.box(l, r, top, top + 0.13, o - 0.02, o + 0.05, TRIM); p.box((l + r) / 2 - 0.07, (l + r) / 2 + 0.07, top - 0.75, top - 0.6, 0, 1.0, 'green');
};
/** The deep white cornice of nos. 83 and 87 on its row of blocks. */
const cornice = (e: number) => (p: Pen, W: number) => { p.run([[0, e - 0.75], [0.12, e - 0.75], [0.55, e - 0.2], [0.6, e], [0, e]], 0, W, TRIM); const n = 14; for (let i = 0; i < n; i++) { const t = W * (i + 0.5) / n; p.box(t - 0.06, t + 0.06, e - 0.85, e - 0.45, 0, 0.32, STONE); } };
const arcs = (m: number, z: number): Bay[] => [{t: m, w: 2.75}, {t: z}], ROUND: Head[] = ['round', 'round', 'round'];
const balconies = (a: number, m: number, z: number): Bay[] => [{t: a}, {t: m, door: 0, wide: 2.3}, {t: z}];
const tall = (...t: number[]) => t.map(x => win(x, 1.15, 1.2, 3.65));

export function buildDaCostakade83Row(_w: number, _d: number, b: BuildingTools) {
  row(b, [[-9.65, 1.14], [-8.72, 6.89], [-7.74, 12.63], [-6.6, 18.4], [-5.49, 24.05], [-4.11, 29.73], [-2.73, 35.41], [-1.09, 40.94]], [
    {S: storeys([7.25, 10.6, 14.05], [4.95, 8.5, 12.1]), e: 17.1, gutter: 'coping', bays: balconies(1.0, 2.9, 4.75), lucarnes: [{t: 2.85}], more: cornice(17.1), g: {windows: tall(1.0, 2.9), doors: doors(3.95, 2, WOOD, 0.8)}},
    {S: storeys([7.4, 10.7, 14.2], [4.95, 8.5, 12.0]), e: 15.7, heads: ROUND, bays: arcs(2.2, 5.1), tops: [point(2.2, 1.1, 17.55, 19.1, [15.75, 17.25])], pipe: 4.1, g: {windows: [win(2.2, 2.7, 1.3, 3.6)], doors: doors(4.3, 2, WOOD, 0.7)}},
    {S: storeys([7.1, 10.6, 14.05], [4.9, 8.4, 12.0]), e: 15.6, bays: balconies(1.15, 3.0, 4.85), tops: [{m: 2.98, half: [[1.15, 17.35]], w: 1.15, n: 2, y: [15.5, 16.8], hoist: false}], more: hood(1.85, 4.1, 17.3, 19.0), pipe: 5.75, g: {windows: tall(1.2, 3.05), doors: doors(4.1, 2, WOOD, 0.75)}},
    {S: storeys([7.1, 10.6, 14.05], [4.9, 8.4, 12.0]), e: 15.6, bays: balconies(1.15, 3.0, 4.8), tops: [{m: 3.0, half: [[1.15, 17.35]], w: 1.15, n: 2, y: [15.5, 16.8], hoist: false}], more: hood(1.87, 4.12, 17.3, 19.0), g: {windows: tall(1.15, 3.0), doors: doors(4.05, 2, WOOD, 0.75)}},
    {S: storeys([7.0, 10.2, 13.6], [4.7, 8.1, 11.6]), e: 15.05, heads: ROUND, bays: arcs(1.8, 4.6), tops: [point(1.85, 1.1, 17.1, 18.5, [15.05, 16.35])], pipe: 3.7, g: {windows: [win(1.8, 2.7, 1.2, 3.6)], doors: doors(3.9, 2, WOOD, 0.75)}},
    {S: storeys([7.2, 10.8, 14.25], [4.9, 8.5, 12.2]), e: 17.55, gutter: 'coping', heads: ['arch', 'arch', 'field'], bays: balconies(1.0, 2.95, 4.85), lucarnes: [{t: 2.85, w: 1.4}], more: cornice(17.55), g: {windows: tall(1.0, 2.95), doors: doors(4.05, 2, WOOD, 0.8)}},
    {S: storeys([7.1, 10.5, 14.0], [4.8, 8.2, 11.8]), e: 15.25, heads: ROUND, bays: arcs(4.3, 1.45), tops: [point(4.4, 1.1, 17.3, 18.7, [15.25, 16.6])], pipe: 2.5, g: {windows: [win(4.3, 2.7, 1.2, 3.6)], doors: doors(0.7, 2, WOOD, 0.75)}},
  ]);
  // the low link to the next block, on the side street
  anyFront(b, [5.17, -5.15], [1.35, -3.63],
    {S: [{sill: 4.8, head: 6.9, floor: 4.5}], slope: {eaves: 8.4, roof: 8.5, lean: 0.4}, band: null, foot: 4.2, gutter: 'coping', deep: 5, heads: ['flat'], bays: [{t: 1.45, w: 1.1}, {t: 3.0, w: 1.1}], g: {street: 'Allard Piersonstraat', windows: [win(0.95, 0.95, 1.1, 3.3), win(2.3, 0.95, 1.1, 3.3)], doors: doors(3.2, 1, 'dark', 0.75)}});
}

export function buildDaCostakade91Row(_w: number, _d: number, b: BuildingTools) {
  row(b, [[-6.31, -0.06], [-4.07, 5.46], [-1.92, 10.76]], [
    {S: storeys([7.15, 10.7, 14.3], [4.7, 8.2, 12.0]), e: 15.75, heads: ROUND, bays: arcs(4.05, 0.95), tops: [point(4.05, 1.2, 17.6, 19.1, [15.8, 17.2], 1.0)], g: {windows: [win(4.2, 2.6, 1.0, 3.4)], doors: doors(0.2, 2, 'dark', 0.75)}},
    {S: storeys([6.95, 10.6, 14.1], [4.5, 8.2, 11.9]), e: 15.55, bays: balconies(0.85, 2.8, 4.75), tops: [{m: 3.6, half: [[2.08, 19.4]], w: 2.8, n: 3, y: [15.7, 17.45]}], g: {windows: [win(2.85, 1.1, 1.1, 3.4), win(4.7, 1.1, 1.1, 3.4)], doors: doors(0.15, 2, 'dark', 0.75)}},
  ]);
  row(b, [[-1.68, 11.1], [0.38, 15.93], [7.02, 32.21]], [
    {S: storeys([6.1, 9.05, 12.0], [4.15, 7.2, 10.2]), e: 14.0, heads: ['flat', 'flat', 'flat'], bays: [0.8, 2.5, 4.2].map(t => ({t, w: 1.05, grid: true})), tops: [{m: 2.45, half: [[1.15, 14.9], [1.3, 15.3], [1.3, 16.2], [0.9, 16.2], [0.9, 16.8], [0.3, 16.8], [0.3, 17.5]], w: 1.1, y: [13.15, 14.7], at: 2.5}], pipe: 0.1, g: {windows: [win(4.25, 1.0, 1.6, 3.1)], doors: [...doors(0.35, 1, 'dark', 0.85), ...doors(1.7, 2, 'dark', 0.78)]}},
    {deep: 6.1, S: storeys([7.1, 10.5, 13.95], [5.2, 8.4, 11.9]), e: 15.6, heads: ['flat', 'flat', 'flat'], bays: [0.9, 4.9, 7.1, 10.1, 12.2, 14.6, 16.9].map(t => ({t})), lucarnes: [{t: 4.2, w: 0.95}, {t: 15.0, w: 0.95}], tops: [{m: 10.1, half: [[1.25, 16.4], [1.45, 16.8], [1.45, 18.5], [0.92, 18.5], [0.92, 19.3], [0.35, 19.3], [0.35, 20.0]], w: 1.2, y: [15.0, 16.8]}], pipe: 8.95,
      more: p => { for (const [a, z] of [[0, 5.6], [11.6, 17.5]] as Pt[]) p.box(a, z, 3.9, 4.85, 0, 0.02, PAINT); },
      g: {piers: true, shops: [shop(15.4, 17.3, STONE, 1.2, 3.55, 0.2)], windows: [win(0.8, 1.15, 1.25, 3.6), win(2.5, 1.15, 1.25, 3.6), win(4.7, 1.15, 1.25, 3.6), win(8.1, 1.15, 1.25, 3.6), win(12.2, 1.15, 1.25, 3.6)], doors: [...doors(9.2, 2, 'dark', 0.85), ...doors(13.5, 1, 'dark', 1.2)]}},
  ]);
}

export const DA_COSTAKADE: Record<string, (w: number, d: number, b: BuildingTools) => void> = {
  'dac-53-65': buildDaCostakade53Row, 'dac-67-81': buildDaCostakade67Row, 'dac-83-87': buildDaCostakade83Row, 'dac-91-95': buildDaCostakade91Row,
};
