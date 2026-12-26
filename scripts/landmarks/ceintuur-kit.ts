/**
 * What the houses of the Ceintuurbaan share: three windows a floor with balcony doors in the middle, a shop or a home below and a hoisting
 * dormer above. A house is one line, and a row is a straight building line cut into house widths.
 */
import type {P2} from './hand-block-kit';
import {doors, PAINT, TRIM, win, type Bay} from './amsterdam-1910-row';
import type {Line} from './amsterdam-1870-row';
import type {Col} from './amsterdam-1900/pieces';
import {none, type House, type Roof, type Side} from './java-builder';
import {F, fl, sh, tall, top, type Floors, type O, type Seg} from './amsterdam-1890-row';

export type Below = (W: number) => Line['g'];
export interface Q extends O {/** middles of the windows */ ts?: number[]; w?: number; /** floors with a balcony at the middle window */ bal?: number[]; wide?: number; /** which window has the balconies */ mid?: number; top?: Roof; /** where the roof piece stands */ at?: number; /** small dormers beside it */ dd?: boolean}
export const T = (W: number): number[] => [W * 0.2, W * 0.5, W * 0.8];
/** A house: floors, eaves, what is below, and what it has of its own. */
export const H = (floors: Floors, e: number, g: Below, q: Q = {}): House => W => {
  const {ts = T(W), w = 1.12, bal = floors.map((_, i) => i), wide = 1.8, mid = 1, top: r = none, at = ts[mid] ?? W / 2, dd, ...o} = q, rest = floors.map((_, i) => i).filter(i => !bal.includes(i));
  const bays = ts.flatMap((t, i): Bay[] => i !== mid || !bal.length ? [{t, w}] : [...(rest.length ? [{t, w, floors: rest}] : []), {t, w, door: bal[0], wide, floors: bal}]);
  return F(floors, e, bays, g(W), {up: 1.9, r: [[r, at]], ...(dd ? {dormers: [W * 0.17, W * 0.83]} : {}), ...o});
};
/** A shop with its house door left, right, on both sides or not to be seen. */
export const sg = (side: Side, col: Col = PAINT, leaf: Col = 'dark'): Below => W => sh(W, side, col, leaf);
/** A painted front that is no shop: a wide window and a door. */
export const office = (side: 'L' | 'R', col: Col): Below => W => ({paint: [[0.05, W - 0.05]], col, doors: doors(side === 'L' ? 0.4 : W - 1.35, 1, 'dark', 0.95), windows: [win(side === 'L' ? W * 0.6 : W * 0.4, W * 0.42, 0.9, 2.9)]});
/** A home: two house doors at one side, two windows beside them. */
export const home = (side: 'L' | 'R', y: [number, number] = [1.0, 3.2], leaf: Col = 'dark'): Below => W => ({doors: doors(side === 'L' ? 0.45 : W - 1.95, 2, leaf, 0.72), windows: (side === 'L' ? [W * 0.55, W * 0.82] : [W * 0.18, W * 0.45]).map(t => win(t, 1.05, ...y))});
/** Houses of these widths side by side from `a` to `z`; the widths are stretched to fill the line. */
export const row = (a: P2, z: P2, list: [number, House][]): [Seg, House][] => {
  const sum = list.reduce((n, q) => n + q[0], 0); let t = 0;
  const at = (u: number): P2 => [a[0] + (z[0] - a[0]) * u / sum, a[1] + (z[1] - a[1]) * u / sum];
  return list.map(([w, h]) => [[at(t), at(t += w)], h]);
};
/** A wide wooden gable on brackets, its edges broken half way. */
export const barn = (h = 2.55, up = 3.2, edge: Col = TRIM): Roof => (m, e) => ({top: {m, half: [[h, e + 0.7], [h * 0.52, e + up - 0.45], [0.05, e + up]], w: 1.7, y: [e + 0.2, e + 1.7], n: 3, barge: true, hoist: false, coping: edge}});
/** The brick turret over an arch with a round window and a tall chimney-like top. */
export const turret = (up = 3.6): Roof => top([[1.75, 0.15], [1.55, 0.75], [0.95, 1.05], [0.85, up - 1.3], [0.55, up - 1.15], [0.55, up - 0.55], [0.24, up - 0.5], [0.24, up]], [0.35, 1.6], {round: true, w: 0.9, hoist: false});
/** A brick block over the eaves with sloping shoulders. */
export const hood = (up = 2.8, h = 1.3): Roof => top([[h + 0.35, 0.2], [h, 1.2], [h - 0.15, up - 0.6], [h - 0.45, up], [0.05, up]], [0.3, 1.7], {hoist: true});
/** Three upper floors of the kinds that come back along the street. */
export const A = fl([[4.9, 6.9], [8.0, 10.0], [11.2, 13.2]]), LOW = fl([[5.1, 7.2], [8.3, 10.4]]);
export const HOIST = tall(2.5);
/** A narrow brick peak with white timber along its edges and one small window. */
export const peak = (up = 3.2, h = 1.2): Roof => (m, e) => ({top: {m, half: [[h, e + 0.3], [0.05, e + up]], w: 0.75, y: [e + 0.2, e + 1.4], barge: true, hoist: false, coping: TRIM}});
