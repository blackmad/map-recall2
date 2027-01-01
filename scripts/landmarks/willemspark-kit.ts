/**
 * What the houses of the Willemsparkweg share: a front door up a few steps beside two tall windows, three windows on every floor above,
 * and a gable or a hoisting dormer over the middle one. Where a window stands is read off the photo; the rest follows from it.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {blockBody, type Col, type Look, type Slope} from './amsterdam-1900/pieces';
import {doors, PAINT, TRIM, win, type Bay} from './amsterdam-1910-row';
import {all, basement, portal, whiteBalcony, type Line, type Piece} from './amsterdam-1870-row';
import {none, type House, type Roof, type Side} from './java-builder';
import {lit} from './baerle-builder';
import {F, fl, S, sh, top, white, type Floors, type O} from './amsterdam-1890-row';

export interface Low {g: Line['g']; /** its windows */ y?: [number, number]; /** where they stand */ rest?: number[]; more?: Piece; /** the paint round a second row of shop windows */ high?: Col}
export type Ground = (ts: number[], W: number) => Low;
const door = (t: number, W: number, n: number) => { const span = n === 1 ? 1.05 : n * 0.8 - 0.08; return [Math.max(0.2, Math.min(W - 0.2 - span, t - span / 2)), n === 1 ? 1.05 : 0.72]; };
/** A home: `n` doors under window `d`, windows from `y[0]` to `y[1]` under the others. `hood` gives the door a white stone frame. */
export const up = (d: number, y: [number, number] = [3.0, 5.1], n = 1, {leaf = 'dark', hood = false, only}: {leaf?: Col; hood?: boolean; only?: number[]} = {}): Ground => (ts, W) => {
  const [t0, w] = door(ts[d], W, n), rest = only ?? ts.filter((_, i) => i !== d);
  return {g: {doors: doors(t0, n, leaf, w), windows: rest.map(t => win(t, 1.1, ...y))}, y, rest, ...(hood ? {more: portal(t0 + (n * (w + 0.08) - 0.08) / 2, n * (w + 0.08), y[1] - 0.1, TRIM, true)} : {})};
};
/** A shop over the whole front, with the house door at a side. */
export const sold = (side: Side, c: Col = PAINT, leaf: Col = 'dark'): Ground => (_ts, W) => ({g: sh(W, side, c, leaf)});
/** A painted front that is no shop: one wide window and a door. */
export const front = (side: 'L' | 'R', c: Col): Ground => (_ts, W) => ({g: {paint: [[0.05, W - 0.05]], col: c, doors: doors(side === 'L' ? 0.4 : W - 1.35, 1, 'dark', 0.95), windows: [win(side === 'L' ? W * 0.6 : W * 0.4, W * 0.42, 0.9, 2.9)]}});
/** The same two storeys high, with a row of windows over the first: a shop when `open`. */
export const high = (c: Col, open = true): Ground => (_ts, W) => ({high: c, g: {paint: [[0.05, W - 0.05]], col: c, ...(open ? {shops: [S(0.4, W - 0.4, c, 3.0)]} : {windows: [win(W * 0.38, W * 0.5, 0.8, 3.1)], doors: doors(W - 1.4, 1, 'dark', 0.95)})}});

export interface N extends O {/** which window has the balconies */ mid?: number; /** floors with an iron balcony, and with a white one */ bal?: number[]; wb?: number[]; wide?: number; w?: number; roof?: Roof; at?: number; /** a white wooden bay at the middle window on these floors */ bay?: number[]; bw?: number; /** wider windows by their place in the list */ big?: Record<number, number>; /** windows that are missing on some floors */ skip?: Record<number, number[]>}
/** A house by its floors, eaves, window middles and ground storey. */
export const N = (floors: Floors, e: number, ts: number[], low: Ground, q: N = {}): House => W => {
  const {mid = 1, bal = [], wb = [], wide = 1.8, w = 1.12, roof = none, at = ts[mid], bay = [], bw = 1.9, big = {}, skip = {}, ...o} = q, l = low(ts, W), n = floors.map((_, i) => i);
  let bays = ts.flatMap((t, i): Bay[] => { const v = big[i] ?? w, on = n.filter(f => !skip[i]?.includes(f)); return i !== mid || !bal.length ? [{t, w: v, floors: on}] : [...on.filter(f => !bal.includes(f)).map((f): Bay => ({t, w: v, floors: [f]})), {t, w: v, door: Math.min(...bal), wide, floors: bal}]; });
  let list = floors, heads = o.heads ?? ['arch', 'arch', 'arch', 'arch'], extra: Piece[] = [], foot = floors[0].sill - (l.y ? 0.5 : 0.75), oriels = bay.length ? [white(ts[mid], bw, bay)] : [];
  if (l.high) { const r = lit(W, [W / 6 + 0.1, W / 2, W * 5 / 6 - 0.1], W / 3 - 0.45, [4.1, 5.15], l.high, floors[0].sill - 0.65, bays, floors.length); bays = r.bays; extra = [r.more]; list = [...fl([[4.1, 5.15]], 0.02), ...floors]; heads = ['flat', ...heads]; foot = 3.65; oriels = oriels.map(v => ({...v, on: v.on.map(f => f + 1)})); }
  if (l.y && l.y[0] > 2.1) extra.push(basement(l.rest!, 1.0, 0.35, Math.min(1.5, l.y[0] - 0.95)));
  if (l.more) extra.push(l.more);
  if (o.more) extra.push(o.more);
  return F(list, e, bays, l.g, {up: 1.7, foot, gutter: 'coping', ...(l.y ? {doorTop: l.y[1] - 0.15} : {}), ...o, heads, ...(oriels.length || o.oriels ? {oriels: [...oriels, ...(o.oriels ?? [])]} : {}), r: [[roof, at], ...(o.r ?? [])], more: all(...extra, ...wb.map(f => whiteBalcony(ts[mid], wide, floors[f].sill - 0.45)))});
};
/* Gables that come back along the street, by their half outline over the eaves. */
/** Steps and curls with white edges, half the width of the house. */
export const curls = (h = 2.75, u = 4.8): Roof => top([[h, 0.3], [h - 0.05, 0.75], [h - 0.5, 1.1], [h - 0.6, 2.0], [h - 1.15, 2.3], [h - 1.2, 3.1], [0.85, 3.6], [0.8, u - 0.8], [0.4, u - 0.7], [0.4, u], [0.05, u]], [0.45, 2.3], {coping: TRIM, hoist: false});
/** Two straight slopes up to a square head. */
export const wedge = (h = 2.8, u = 4.2, o: Parameters<typeof top>[2] = {}, k = 0.6): Roof => top([[h, 0.25], [k, u - 1.0], [k + 0.05, u], [0.05, u]], [0.4, 2.1], {coping: TRIM, ...o});
/** A brick block on the eaves with stepped sides. */
export const stair = (h = 1.2, u = 3.0): Roof => top([[h, 0.2], [h, u * 0.55], [h * 0.75, u * 0.55], [h * 0.75, u * 0.76], [h * 0.48, u * 0.76], [h * 0.48, u], [0.05, u]], [0.3, 1.8], {w: 0.95, hoist: false});
/** Steps over the whole front. */
export const flight = (h = 3.1, u = 4.8, n = 5, y: [number, number] = [0.4, 2.1], o: Parameters<typeof top>[2] = {}): Roof => top([...Array.from({length: n}, (_, i): [number, number][] => { const d = h - (h - 0.4) * i / (n - 1), a = 0.3 + (u - 0.8) * i / n, z = 0.3 + (u - 0.8) * (i + 1) / n; return [[d, a], [d, z]]; }).flat(), [0.4, u], [0.05, u]], y, {hoist: false, ...o});
/** A pointed gable over the middle. */
export const spire = (h = 1.2, u = 3.8, y: [number, number] = [0.3, 1.8], c: Col = 'brick', w = 0.95): Roof => top([[h, 0.2], [h, u * 0.5], [0.3, u - 0.35], [0.28, u], [0.05, u]], y, {w, coping: c, hoist: false});

type Seg = [P2, P2];
const dir = ([p, q]: Seg): P2 => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
/** The bare fronts round a street corner: every roof `up` over its eaves, and cut short where it meets the roof of the next front. */
export const hips = (list: [Seg, Line | House][], up: number): [Seg, Line | House][] => {
  const near = (p: P2, q: P2) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3, line = (l: Line | House, W: number) => typeof l === 'function' ? l(W) : l;
  const bare = list.map(([[p, q], l]) => !!line(l, Math.hypot(p[0] - q[0], p[1] - q[1])).bare);
  return list.map(([seg, l], i) => [seg, (W: number): Line => {
    const v = line(l, W), at = (k: 0 | 1) => { const o = list.find((r, j) => j !== i && bare[j] && near(r[0][1 - k], seg[k])); if (!o) return 0;
      const [u, w] = k ? [dir(seg), dir(o[0])] : [dir(o[0]), dir(seg)], turn = -Math.asin(Math.max(-1, Math.min(1, u[0] * w[1] - u[1] * w[0]))), sharp = u[0] * w[0] + u[1] * w[1] < 0 ? Math.PI - turn : turn; return Math.tan(sharp / 2); };
    if (!v.bare) return v;
    const slope = v.slope && v.slope.lean > 1 ? {...v.slope, roof: v.slope.eaves + up} : v.slope, lean = slope?.lean ?? 0;
    return {...v, slope, ends: [Math.max(0, at(0) * lean), Math.max(0, at(1) * lean)]};
  }]);
};
const under = (b: BuildingTools, poly: P2[], open: P2[]) => {
  const y0 = -1.2, y1 = 0.01, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(open.slice(1).flatMap((r, i) => { const q = open[i]; return [q[0], y0, q[1], r[0], y0, r[1], r[0], y1, r[1], q[0], y0, q[1], r[0], y1, r[1], q[0], y1, q[1]]; }), 3)); g.computeVertexNormals(); b.add(g, 'brick');
  const floor = new T.ShapeGeometry(new T.Shape(poly.map(q => new T.Vector2(q[0], -q[1])))).rotateX(-Math.PI / 2).translate(0, y0, 0).toNonIndexed(); floor.deleteAttribute('uv'); b.add(floor, 'brick');
};
/** A small house that stands free, over its whole outline: `fronts` fronts follow the ring, plain walls close it. */
export const whole = (b: BuildingTools, ring: P2[], slope: Slope, k: Look, fronts = ring.length - 1) => { blockBody(b, ring, Array.from({length: fronts}, (_, i) => i), slope, k.wall, 'copper'); under(b, ring, [...ring.slice(fronts), ring[0]]); };
/** `cornerBody` and `footing` in one, for a long front between two short ones that both turn back: there the inner corner would fall outside the house. */
export const longCorner = (b: BuildingTools, chain: P2[], deep: number, slope: Slope, k: Look) => {
  const n = chain.length, back = (s: Seg, at: P2): P2 => { const u = dir(s); return [at[0] + u[1] * deep, at[1] - u[0] * deep]; }, last = back([chain[n - 2], chain[n - 1]], chain[n - 1]), first = back([chain[0], chain[1]], chain[0]), poly = [...chain, last, first];
  blockBody(b, poly, Array.from({length: n - 1}, (_, i) => i), slope, k.wall, 'copper'); under(b, poly, [chain[n - 1], last, first, chain[0]]);
};
