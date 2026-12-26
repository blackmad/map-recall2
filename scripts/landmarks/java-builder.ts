/**
 * Javastraat (1900 to 1925): one line per house in the words of amsterdam-1910-row.ts. Three fronts fill the street west of the Molukkenstraat:
 * three windows with balcony doors in the middle, one window beside wide balcony doors, and (from 1912) a window, a door and a pair of narrow
 * lights. What changes from house to house is the brick, the gable or dormer on the roof and the shop.
 *
 * Sizes were read off rectified panoramas of 2018-12 to 2023-01 (Gemeente Amsterdam, CC BY 4.0).
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import type {Col, Look, Pt, Slope} from './amsterdam-1900/pieces';
import {BRICK, doors, GREY, PAINT, shop, STONE, TERRA, TILE, TRIM, win, type Bay, type Head, type Top} from './amsterdam-1910-row';
import {all, loose, storeys, stripes, type Line, type Piece} from './amsterdam-1870-row';
import {hoist} from './overtoom-200-builder';
import {flatDormer} from './clercq-even-builder';

export const STREET = 'Javastraat', BROWN: Look = {...BRICK, arch: 'brick'}, RED: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, OCHRE: Look = {...BRICK, wall: 'sandstone', arch: 'sandstone'}, RINGS: Look = {...BRICK, arch: 'sandstone'};
const ARCH: Head[] = ['arch', 'arch', 'arch', 'arch'], FLAT: Head[] = ['flat', 'flat', 'flat', 'flat'];
export const roof = (e: number, up = 1.35, lean = 1.1): Slope => ({eaves: e, roof: e + up, lean});
export type Ends = [P2, P2][];
export const wide = (q: [P2, P2]) => Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]);
/** One house: given its width, its line. */
export type House = (W: number) => Line;
const lay = (b: BuildingTools, id: string, list: House[]) => loose(b, STREET, ENDS[id], list.map((h, i) => h(wide(ENDS[id][i]))));

/* Gables and dormers over the middle `m` of the door. */
export type Roof = (m: number, e: number) => {top?: Top; more?: Piece};
export const gable = (h: (e: number) => Pt[], o: Partial<Top> = {}): Roof => (m, e) => ({top: {m, half: h(e), w: 0.95, y: [e + 0.15, e + 1.4], ...o}});
export const box = (up = 2.6, h = 1.15): Roof => gable(e => [[h - 0.14, e + 1.35], [h, e + 1.55], [h, e + up]]);
export const point = (up = 3.1, h = 1.1): Roof => gable(e => [[h - 0.14, e + 1.35], [h, e + 1.55], [h, e + up - 1.0], [0.05, e + up]]);
export const notch = (up = 2.7, h = 1.25): Roof => gable(e => [[h - 0.16, e + 1.3], [h, e + 1.5], [h, e + up], [h - 0.45, e + up], [h - 0.45, e + up - 0.4], [0.05, e + up - 0.4]]);
export const bell = (up = 2.9): Roof => gable(e => [[1.1, e + 1.6], [1.0, e + up - 0.7], [0.65, e + up - 0.2], [0.3, e + up]]);
export const steep = (up = 3.9, h = 2.6): Roof => gable(e => [[h, e + 0.2], [0.42, e + up - 0.9], [0.42, e + up - 0.4], [0.05, e + up]]);
export const neck = (up = 3.3): Roof => gable(e => [[2.6, e + 0.2], [1.95, e + 0.75], [1.3, e + 1.85], [0.36, e + up - 0.4], [0.32, e + up]]);
export const slope = (up = 2.2): Roof => gable(e => [[2.6, e + 0.2], [2.0, e + 0.55], [1.1, e + 1.95], [0.95, e + up]]);
export const steps = (up = 3.7, d = 0.42): Roof => gable(e => [[2.3, e + 0.55], [2.3 - d, e + 0.55], [2.3 - d, e + 1.15], [2.3 - 2 * d, e + 1.15], [2.3 - 2 * d, e + 1.75], [2.3 - 3 * d, e + 1.75], [2.3 - 3 * d, e + 2.35], [2.3 - 4 * d, e + 2.35], [2.3 - 4 * d, e + up]]);
const bulb = (up = 4.0): Roof => gable(e => [[2.3, e + 0.55], [1.85, e + 0.55], [1.85, e + 1.2], [1.35, e + 1.2], [1.3, e + 1.75], [1.1, e + 1.8], [1.05, e + 2.3], [0.75, e + 2.8], [0.3, e + 3.05], [0.25, e + up]]);
export const chalet = (up = 4.0): Roof => (m, e) => ({top: {m, half: [[m - 0.12, e + 0.2], [0.05, e + up]], w: 1.05, y: [e + 0.15, e + 1.5], barge: true, hoist: false, coping: TRIM}});
/** The stepped brick gable of 1912. */
export const crow = (up = 3.4): Roof => gable(e => [[0.95, e + 0.95], [0.95, e + 2.05], [0.72, e + 2.05], [0.72, e + 2.5], [0.46, e + 2.5], [0.46, e + 2.95], [0.22, e + 2.95], [0.22, e + up]], {w: 0.9});
export const wood = (h = 2.0, w = 1.25): Roof => (m, e) => ({more: hoist(m, e, h - 0.4, w)});
export const lid = (h = 1.85, w = 1.0): Roof => (m, e) => ({more: p => { flatDormer(p, BRICK, m, w, 2, e + 0.12, e + h); p.box(m - w / 2 - 0.3, m + w / 2 + 0.3, e + h, e + h + 0.24, -0.1, 0.5, TRIM); }});
const tent = (h = 1.35, w = 1.15): Roof => (m, e) => ({more: p => { hoist(m, e, h, w)(p, 0); const y = e + h; for (const s of [-1, 1]) { const q: Pt[] = [[m + s * (w / 2 + 0.4), y - 0.1], [m, y + 0.62], [m, y + 0.78], [m + s * (w / 2 + 0.4), y + 0.08]]; p.slab(s < 0 ? q : q.reverse(), -0.1, 0.62, TRIM); } }});
export const none: Roof = () => ({});

/* The pavement storey: a shop and its house doors at the viewer's left (L), right (R), both sides (B) or not to be seen (N). */
export type Side = 'L' | 'R' | 'B' | 'N';
export const shopfront = (W: number, s: Side, col: Col, leaf: Col = 'dark'): Line['g'] => ({paint: [[0.05, W - 0.05]], col, shops: [shop(s === 'L' || s === 'B' ? 1.55 : 0.4, W - (s === 'R' || s === 'B' ? 1.55 : 0.4), col, 0.55, 2.95, 0.6)], doors: [...(s === 'L' || s === 'B' ? doors(0.35, 1, leaf, 0.85) : []), ...(s === 'R' || s === 'B' ? doors(W - 1.2, 1, leaf, 0.85) : [])]});
/** Ground-floor homes: two doors under one arch, and windows. */
export const homes = (dt: number, ws: number[], leaf: Col = 'dark', w = 1.05): Line['g'] => ({doors: doors(dt, 2, leaf, 0.72), windows: ws.map(t => win(t, w, 1.0, 2.9))});

export interface Opts {k?: Look; dy?: number; e?: number; /** thin courses of pale brick or white stone between the windows */ belt?: Col; gutter?: Line['gutter']; lights?: boolean; heads?: Head[]; from?: number; more?: Piece; leaf?: Col; /** how far it runs back when it has a wing on the yard */ deep?: number}
const belts = (T: number[], S: Line['S'], c: Col, wide: boolean): Piece => stripes(T, S.flatMap(s => [s.sill + 0.55, s.head - 0.5, s.head + 0.12]), wide ? 2.42 : 1.35, c);
function house(bays: Bay[], m: number, T: number[], small: number[], r: Roof, s: Side, col: Col, o: Opts, W: number, S: Line['S'], e0: number, up?: number): Line {
  const e = o.e ?? e0, {top, more} = r(m, e);
  return {k: o.k ?? BROWN, S, e, ...(o.deep ? {deep: o.deep} : {}), slope: roof(e, up), foot: S[0].sill - 0.75, heads: o.heads ?? ARCH, gutter: o.gutter ?? 'blocks', bays, tops: top ? [top] : [], dormers: o.lights === false ? [] : small,
    more: all(...(o.belt ? [belts(T, S, o.belt, T.length === 2)] : []), ...(more ? [more] : []), ...(o.more ? [o.more] : [])), g: shopfront(W, s, col, o.leaf)};
}
export const S02 = (d = 0) => storeys([4.65 + d, 7.65 + d, 10.65 + d], [6.55 + d, 9.6 + d, 12.5 + d]);
/** Three windows, balcony doors in the middle one from floor `from` up. */
export const three = (r: Roof, s: Side, col: Col, o: Opts = {}): House => W => { const m = W / 2, T = [m - 1.6, m, m + 1.6], d = o.dy ?? 0; return house([{t: T[0], w: 1.05}, {t: m, w: 1.02, door: o.from ?? 0, wide: 1.7}, {t: T[2], w: 1.05}], m, T, [T[0], T[2]], r, s, col, o, W, S02(d), 13.75 + d); };
/** Wide balcony doors at one side, one window at the other. */
const broad = (door: 'L' | 'R', r: Roof, s: Side, col: Col, o: Opts = {}): House => W => { const a = door === 'L' ? 1.85 : W - 1.85, z = door === 'L' ? W - 1.3 : 1.3, d = o.dy ?? 0; return house([{t: a, w: 2.05, door: o.from ?? 0, wide: 2.75}, {t: z, w: 1.05}], a, [a, z], [z], r, s, col, o, W, S02(d), 13.75 + d); };
/** The fronts of 1912 and 1913: a window, balcony doors, two narrow lights; `pair` says at which side those lie. */
export const pairs = (pair: 'L' | 'R', r: Roof, s: Side, col: Col, o: Opts = {}): House => W => { const f = pair === 'R' ? (t: number) => t : (t: number) => W - t, u = W / 6.1, T = [1.1, 2.88, 4.43, 5.3].map(t => f(t * u)), d = o.dy ?? 0, S = storeys([4.3 + d, 7.2 + d, 10.15 + d], [6.05 + d, 9.05 + d, 11.95 + d]);
  return house([{t: T[0], w: 1.0}, {t: T[1], w: 1.0, door: o.from ?? 0, wide: 1.6}, {t: T[2], w: 0.6}, {t: T[3], w: 0.6}], T[1], T.slice().sort((x, y) => x - y), [T[0], (T[2] + T[3]) / 2], r, s, col, {k: RINGS, belt: TILE, gutter: 'coping', ...o}, W, S, 12.85 + d, 1.2); };
/** A long low window of four lights in place of a gable: on the roof, or in a raised brick wall. */
const glass: Roof = (m, e) => ({more: p => flatDormer(p, BRICK, m + 0.5, 3.9, 4, e + 0.3, e + 1.95)});
const loft = (up: number): Roof => (m, e) => ({top: {m, half: [[2.62, e + up]], w: 3.8, n: 4, y: [e + 0.45, e + up - 0.65], hoist: false}});
export const withHomes = (h: House, g: (W: number) => Line['g']): House => W => ({...h(W), g: g(W)});
/** No. 5: a gable at the left end over a window, balcony doors beside it. */
const broadLeft: House = W => { const l = three(none, 'L', 'pink', {k: RED, dy: 0.1, belt: TILE, lights: false})(W), e = l.e; return {...l, tops: [{m: 1.15, half: [[1.13, e + 2.8]], w: 0.95, round: true, y: [e + 0.35, e + 1.5]}], dormers: [W - 1.6]}; };

/** The two ends of every front, the viewer's left first. */
const ENDS: Record<string, Ends> = {
  'jav-4-24': [[[1.01, -6.49], [-4.20, -5.08]], [[6.41, -7.96], [1.01, -6.49]], [[11.88, -9.43], [6.42, -8.01]], [[17.10, -10.74], [11.86, -9.38]], [[22.88, -12.08], [17.10, -10.74]], [[28.24, -13.31], [22.88, -12.08]], [[33.63, -14.51], [28.25, -13.27]], [[38.99, -15.70], [33.63, -14.51]], [[44.41, -16.76], [39.00, -15.66]], [[49.80, -17.91], [44.41, -16.76]], [[60.56, -20.18], [55.18, -19.05]], [[55.18, -19.05], [49.80, -17.91]]],
  'jav-28-46': [[[1.57, -6.62], [-3.85, -5.74]], [[12.40, -8.48], [6.98, -7.58]], [[6.98, -7.58], [1.56, -6.67]], [[17.84, -9.42], [12.40, -8.52]], [[23.27, -10.35], [17.84, -9.42]], [[28.71, -11.12], [23.27, -10.35]], [[34.19, -11.97], [28.71, -11.12]], [[45.06, -13.35], [39.62, -12.66]], [[39.62, -12.66], [34.19, -11.97]], [[50.54, -14.02], [45.06, -13.35]]],
  'jav-48-66': [[[0.51, -13.77], [-5.01, -13.15]], [[5.94, -14.35], [0.51, -13.77]], [[11.44, -14.93], [5.94, -14.35]], [[16.99, -15.39], [11.44, -14.93]], [[22.54, -15.86], [16.99, -15.39]], [[27.99, -16.28], [22.54, -15.86]], [[33.38, -16.68], [27.99, -16.28]], [[38.78, -17.08], [33.38, -16.68]], [[44.16, -17.32], [38.78, -17.08]], [[49.59, -17.60], [44.16, -17.32]]],
  'jav-68-86': [[[1.71, -9.45], [-3.68, -9.23]], [[7.11, -9.62], [1.71, -9.45]], [[12.51, -9.77], [7.11, -9.62]], [[17.91, -9.92], [12.51, -9.77]], [[23.32, -9.96], [17.91, -9.92]], [[28.70, -10.02], [23.32, -9.96]], [[39.44, -10.18], [34.07, -10.10]], [[34.07, -10.10], [28.70, -10.02]], [[44.67, -10.31], [39.44, -10.18]], [[50.15, -10.38], [44.67, -10.31]]],
  'jav-94-96': [[[4.76, -16.20], [-0.59, -16.14]], [[10.05, -16.23], [4.76, -16.20]]],
  'jav-98-114': [[[3.35, -7.28], [-2.75, -7.21]], [[9.45, -7.34], [3.35, -7.28]], [[15.55, -7.40], [9.45, -7.34]], [[21.65, -7.47], [15.55, -7.40]], [[27.75, -7.54], [21.65, -7.47]], [[33.85, -7.61], [27.75, -7.54]], [[39.95, -7.68], [33.85, -7.61]], [[46.05, -7.75], [39.95, -7.68]], [[52.15, -7.82], [46.05, -7.75]]],
  'jav-3-9': [[[-2.34, 12.75], [3.24, 11.18]], [[3.24, 11.18], [8.78, 9.73]], [[8.78, 9.73], [14.27, 8.08]], [[14.27, 8.08], [19.85, 6.44]]],
  'jav-11-35': [[[-2.51, 9.33], [2.88, 8.06]], [[2.90, 8.16], [8.43, 6.84]], [[8.43, 6.84], [13.57, 5.63]], [[13.57, 5.63], [18.74, 4.41]], [[18.75, 4.45], [23.87, 3.29]], [[23.88, 3.25], [29.08, 2.15]], [[29.08, 2.15], [34.27, 1.04]], [[34.26, 1.08], [39.47, 0.04]], [[39.47, 0.04], [44.67, -1.00]], [[44.67, -1.00], [50.08, -1.95]], [[50.09, -1.91], [55.47, -2.95]], [[55.47, -2.95], [60.88, -3.85]], [[60.88, -3.85], [66.28, -4.75]]],
  'jav-37-55': [[[-0.94, 11.23], [4.47, 10.26]], [[4.47, 10.26], [9.81, 9.53]], [[9.81, 9.53], [15.21, 8.70]], [[15.21, 8.70], [20.52, 7.95]], [[20.52, 7.95], [25.89, 7.27]], [[25.89, 7.27], [31.25, 6.59]], [[31.25, 6.59], [36.61, 5.96]], [[36.61, 5.96], [41.98, 5.39]], [[41.97, 5.34], [47.35, 4.79]], [[47.35, 4.79], [52.73, 4.23]]],
  'jav-57-75': [[[-0.84, 7.59], [4.52, 7.08]], [[4.52, 7.08], [9.88, 6.66]], [[9.88, 6.66], [15.23, 6.25]], [[15.23, 6.25], [20.55, 5.91]], [[20.55, 5.91], [25.90, 5.52]], [[25.90, 5.52], [31.26, 5.14]], [[31.26, 5.14], [36.57, 4.84]], [[36.57, 4.84], [41.93, 4.61]], [[41.93, 4.61], [47.31, 4.40]], [[47.31, 4.40], [52.68, 4.19]]],
  'jav-77-89': [[[-4.41, 11.63], [0.96, 11.50]], [[0.96, 11.50], [6.32, 11.37]], [[6.32, 11.37], [11.71, 11.29]], [[11.71, 11.29], [17.11, 11.21]], [[17.11, 11.21], [22.50, 11.13]], [[22.50, 11.13], [27.90, 11.05]], [[27.90, 11.05], [33.32, 10.98]]],
  'jav-95': [[[-2.55, 5.97], [3.62, 5.91]]],
  'jav-111': [[[-2.34, 6.32], [3.67, 6.25]]],
  'jav-119-137': [[[-2.71, 6.48], [3.10, 6.42]], [[3.10, 6.42], [8.91, 6.36]], [[8.91, 6.36], [14.72, 6.30]], [[14.72, 6.30], [20.53, 6.24]], [[20.53, 6.24], [26.34, 6.18]], [[26.34, 6.18], [32.16, 6.11]], [[32.16, 6.11], [37.91, 6.05]], [[37.91, 6.05], [43.67, 5.99]], [[43.67, 5.99], [49.43, 5.93]], [[49.43, 5.93], [55.19, 5.87]]],
};
const ROWS: Record<string, House[]> = {
  'jav-4-24': [
    three(wood(), 'R', PAINT, {dy: -0.1, belt: TILE}), three(wood(), 'L', PAINT, {dy: -0.1, belt: TILE}),
    three(box(2.1), 'R', PAINT, {dy: 1.2, e: 15.1, from: 1}), three(wood(), 'B', GREY, {dy: -0.45, belt: TILE, from: 1}),
    three(point(), 'B', PAINT, {dy: 0.05}), broad('L', box(), 'N', 'green', {k: OCHRE}), three(point(), 'N', PAINT, {dy: 0.05}), broad('L', box(2.35), 'N', PAINT),
    three(point(2.9), 'N', PAINT), broad('R', box(2.35), 'L', PAINT), broad('R', box(), 'L', GREY, {k: OCHRE}), three(point(), 'N', TERRA),
  ],
  'jav-28-46': [
    three(box(2.4), 'L', PAINT, {dy: -0.1}), three(notch(2.6), 'L', PAINT), broad('L', notch(2.7), 'R', PAINT, {dy: 1.0, k: RED}), broad('R', box(2.4), 'L', PAINT, {dy: 0.9, k: RED}),
    three(box(2.3), 'B', GREY, {k: RED}), broad('L', notch(2.8), 'R', GREY), three(wood(), 'B', 'dark', {k: RED}), three(wood(), 'B', 'dark', {k: RED}), broad('R', box(2.8), 'R', 'dark'), broad('L', box(2.6), 'R', PAINT, {k: RED}),
  ],
  'jav-48-66': [
    three(box(2.6), 'L', GREY, {k: RED}), three(lid(), 'N', PAINT, {k: RED, dy: -0.15, deep: 21.5}), three(steep(4.1), 'N', PAINT, {lights: false, k: RED, dy: -0.15}), three(lid(), 'B', GREY, {k: RED, dy: -0.15}), three(box(3.0), 'N', GREY, {k: RED, dy: -0.15, deep: 21.5}),
    three(box(2.5), 'L', PAINT, {dy: -0.15, belt: TILE}), three(wood(), 'B', PAINT, {dy: -0.2, belt: TILE}), three(neck(3.6), 'B', PAINT, {lights: false, dy: -0.2, k: OCHRE}), three(lid(), 'L', PAINT, {dy: -0.3, belt: TILE}), three(slope(2.4), 'L', PAINT, {lights: false, dy: -0.3, k: RED, belt: TILE}),
  ],
  'jav-68-86': [
    three(slope(2.4), 'R', PAINT, {lights: false, dy: -0.4, k: RED, belt: TILE}), three(lid(), 'N', PAINT, {dy: -0.3, belt: TILE}), three(neck(3.7), 'L', 'dark', {lights: false, k: OCHRE}), three(wood(), 'L', 'green', {dy: -0.05, belt: TILE}), three(box(2.4), 'L', PAINT, {dy: -0.05, belt: TILE}),
    three(box(2.4), 'L', PAINT, {dy: -0.1, k: RED, belt: TILE}), three(loft(2.0), 'N', GREY, {k: RED, dy: -0.15, belt: TILE, lights: false}), three(slope(2.3), 'N', GREY, {lights: false, k: OCHRE, dy: -0.15}), three(box(3.0), 'L', PAINT, {k: OCHRE, dy: -0.15}), three(box(3.1), 'R', PAINT, {dy: -0.15, belt: TILE}),
  ],
  'jav-94-96': [
    three(lid(1.7), 'R', PAINT, {dy: -0.45, belt: TILE}), three(box(2.3), 'B', PAINT, {dy: -0.45, belt: TILE}),
  ],
  'jav-98-114': [
    pairs('R', lid(1.8), 'N', TERRA), pairs('L', lid(1.8), 'R', PAINT), pairs('R', lid(1.8), 'L', PAINT, {from: 1}), pairs('L', lid(1.8), 'B', PAINT, {from: 1}), withHomes(pairs('R', lid(1.8), 'N', PAINT), W => homes(W - 2.2, [1.1, 2.9])), pairs('L', lid(1.8), 'B', 'dark'),
    pairs('R', lid(1.8), 'R', PAINT), pairs('L', lid(1.8), 'L', PAINT), pairs('R', lid(1.8), 'R', PAINT),
  ],
  'jav-3-9': [
    three(wood(2.4, 1.0), 'N', TILE, {k: RED, dy: 1.05, e: 15.0, gutter: 'coping'}), broadLeft, three(lid(), 'N', 'dark', {k: RED, dy: 0.2, belt: TILE}), three(lid(), 'L', TERRA, {k: RED, dy: 0.15, belt: TILE}),
  ],
  'jav-11-35': [
    three(bell(2.8), 'N', PAINT, {belt: TRIM}), three(bell(2.9), 'L', PAINT, {k: RED, dy: 0.7, belt: TRIM}), broad('L', box(2.6), 'N', PAINT, {k: OCHRE}), three(point(), 'R', PAINT), broad('R', notch(3.0), 'L', 'dark'),
    three(point(3.4), 'N', PAINT), broad('L', notch(3.0), 'R', 'dark'), three(point(3.2), 'N', 'green'), broad('L', glass, 'N', 'green', {k: OCHRE, lights: false}), three(notch(2.5, 1.1), 'R', 'dark', {k: RED}), broad('R', notch(2.6), 'R', 'dark', {k: RED}),
    three(notch(2.5, 1.1), 'N', GREY, {k: RED}), broad('L', notch(2.5), 'R', GREY, {k: RED}),
  ],
  'jav-37-55': [
    three(box(2.4), 'L', GREY, {k: RED}), three(point(3.2), 'R', PAINT), broad('R', lid(1.9), 'L', PAINT, {k: OCHRE, belt: 'greyBrick'}), three(chalet(4.1), 'R', PAINT, {lights: false}), broad('R', lid(1.9), 'N', 'dark', {k: OCHRE, belt: 'greyBrick'}),
    three(point(3.0), 'N', TERRA, {belt: TILE}), three(box(2.8), 'R', TILE, {belt: TILE, dy: -0.1}), broad('R', lid(1.9), 'B', PAINT, {k: OCHRE, belt: 'greyBrick', dy: -0.2}), three(chalet(3.9), 'L', GREY, {lights: false, dy: -0.2}), broad('L', lid(1.9), 'B', 'dark', {k: OCHRE, belt: 'greyBrick', dy: -0.2}),
  ],
  'jav-57-75': [
    three(notch(2.6), 'L', STONE, {k: RED, dy: -0.25, belt: TILE}), three(bulb(4.1), 'N', PAINT, {k: RED, dy: -0.2, lights: false}), three(tent(), 'N', PAINT, {k: OCHRE, dy: -0.2}), three(steps(3.9), 'R', GREY, {k: RED, dy: -0.2, lights: false}), three(tent(), 'L', 'dark', {k: OCHRE, dy: -0.2}),
    three(notch(3.6, 1.1), 'N', 'dark', {k: RED, dy: -0.2, gutter: 'rail'}), three(box(2.9), 'B', PAINT, {k: RED, dy: -0.2, gutter: 'rail', belt: TRIM}), three(tent(), 'N', GREY, {k: OCHRE, dy: -0.2, belt: TRIM}), three(bulb(4.3), 'L', 'dark', {dy: 0, lights: false, belt: TRIM}), three(tent(), 'N', 'dark', {k: OCHRE, dy: -0.2, belt: TRIM}),
  ],
  'jav-77-89': [
    three(loft(2.6), 'N', GREY, {dy: -0.2, lights: false}), three(bell(3.3), 'R', GREY, {dy: -0.2, gutter: 'rail'}), three(notch(3.6), 'N', GREY, {dy: -0.2, gutter: 'rail'}), three(bell(3.2), 'R', PAINT, {dy: -0.2, gutter: 'rail'}), three(box(3.2), 'L', TERRA, {dy: -0.2, gutter: 'rail', heads: FLAT}), three(bell(3.2), 'R', TERRA, {dy: -0.2, gutter: 'rail', heads: FLAT}), three(notch(3.6), 'L', PAINT, {dy: -0.1, gutter: 'rail', heads: FLAT}),
  ],
  'jav-95': [
    pairs('R', tent(), 'R', TERRA, {dy: 0.25}),
  ],
  'jav-111': [
    pairs('R', tent(), 'R', GREY),
  ],
  'jav-119-137': [
    pairs('R', tent(), 'R', 'dark'), pairs('L', crow(3.4), 'L', TERRA), pairs('R', tent(), 'R', GREY), pairs('L', tent(), 'L', GREY), pairs('R', crow(3.4), 'R', 'dark', {leaf: TERRA}), pairs('L', tent(), 'L', 'dark', {leaf: TERRA}),
    pairs('R', crow(3.4), 'N', GREY), pairs('L', tent(), 'L', GREY), pairs('L', tent(), 'L', GREY, {dy: 0.2}), pairs('R', box(2.4), 'N', GREY, {dy: 0.2}),
  ],
};

export const JAVASTRAAT: Record<string, (w: number, d: number, b: BuildingTools) => void> = Object.fromEntries(Object.entries(ROWS).map(([id, list]) => [id, (_w: number, _d: number, b: BuildingTools) => { lay(b, id, list); }]));
