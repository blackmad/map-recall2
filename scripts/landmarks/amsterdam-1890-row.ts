/**
 * Whole fronts of about 1870 to 1910 in a line of text each: storeys, windows, ground storey and gable, over the row kits of
 * amsterdam-1870-row.ts, amsterdam-1910-row.ts and java-builder.ts. Used by the Eerste Constantijn Huygensstraat and the Van Baerlestraat.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {rect, type Col, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {BRICK, doors, PAINT, shop, TRIM, win, type Bay, type Head, type Oriel, type Top} from './amsterdam-1910-row';
import {all, basement, cornice, loose, stripes, whiteBalcony, type Line, type Piece} from './amsterdam-1870-row';
import {hoist, roundHoist} from './overtoom-200-builder';
import {shopfront, type House, type Roof, type Side} from './java-builder';

export const B: Look = {...BRICK, arch: 'brick'}, R: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, BLACK: Look = {...BRICK, wall: 'blue', arch: 'blue'}, CREAM: Look = {...BRICK, wall: 'sandstone', arch: 'sandstone'}, WB: Look = {...B, wall: 'white'}, WR: Look = {...R, wall: 'white'}, REDS: Look = {...B, frame: 'red', sash: 'red'};
export type Floors = Line['S'];
/** Storeys: sill and head of the windows; the floor behind a balcony lies `d` under the sill. */
export const fl = (l: [number, number][], d = 0.45): Floors => l.map(([sill, head]) => ({sill, head, floor: sill - d}));
export const flat = (e: number): Slope => ({eaves: e, roof: e + 0.12, lean: 0.35}), tiled = (e: number, up = 1.4, lean = 1.1): Slope => ({eaves: e, roof: e + up, lean});
export const same = (h: Head): Head[] => [h, h, h, h];
export interface O extends Partial<Line> {r?: [Roof, number][]; /** white bands beside these windows */ band?: boolean | Col; up?: number}
/** A front: storeys, eaves, windows, ground storey; roofs `r` stand over a middle. */
export const F = (S: Floors, e: number, all3: Bay[], g: Line['g'], {r = [], band, up = 1.4, more, ...o}: O = {}): Line => {
  const bays = all3.map(b => { const v = o.oriels?.find(q => Math.abs(q.t - b.t) < q.w / 2); return v ? {...b, floors: (b.floors ?? S.map((_, i) => i)).filter(i => !v.on.includes(i))} : b; });
  const parts = r.map(([f, m]) => f(m, e)), ts = bays.map(b => b.t).sort((x, y) => x - y), w = Math.max(...bays.map(b => b.w ?? 1.1)) + 0.3;
  const extra = [...(band ? [stripes(ts, S.flatMap(s => [s.sill + 0.5, s.head - 0.45]), w, band === true ? TRIM : band)] : []), ...parts.flatMap(p => p.more ? [p.more] : []), ...(more ? [more] : [])];
  return {k: B, S, e, slope: tiled(e, up), foot: S[0].sill - 0.75, heads: same('arch'), gutter: 'blocks', bays, tops: parts.flatMap(p => p.top ? [p.top] : []), g, ...(extra.length ? {more: all(...extra)} : {}), ...o};
};
/** Windows at `ts`; the one at `door` has balcony doors from floor `from` up. */
export const b3 = (ts: number[], w = 1.0, door = 1, from = 0, wide = 1.7): Bay[] => ts.map((t, i) => ({t, w, ...(i === door ? {door: from, wide} : {})}));
export const only = (ts: number[], w: number, floors: number[], o: Partial<Bay> = {}): Bay[] => ts.map(t => ({t, w, floors, ...o}));
export const white = (t: number, w: number, on: number[], depth = 0.7): Oriel => ({t, w, on, depth, white: true});
/** A brick gable by its half outline over the eaves, with its window. */
export const top = (half: Pt[], y: [number, number], o: Partial<Top> = {}): Roof => (m, e) => ({top: {m, half: half.map(([t, h]): Pt => [t, e + h]), w: 1.0, y: [e + y[0], e + y[1]], ...o, ...(o.at !== undefined ? {at: m + o.at} : {}), ...(o.also ? {also: o.also.map(([t, w]): Pt => [m + t, w])} : {})}});
/** The curved gable with two round windows that comes back all along the street. */
export const twins = (up = 3.3, h = 1.7): Roof => top([[h + 0.75, 0.25], [h + 0.3, 0.5], [h + 0.02, 1.1], [h, up - 0.35], [h - 0.25, up - 0.35], [h - 0.25, up], [0.05, up]], [0.45, 2.35], {w: 0.8, n: 1, also: [[0.58, 0.8]], at: -0.58, round: true, hoist: false});
/** A square brick block with a round window. */
export const block = (up = 3.1, h = 1.25): Roof => top([[h + 0.5, 0.2], [h + 0.4, 0.7], [h, 0.95], [h, up - 0.3], [h + 0.12, up - 0.3], [h + 0.12, up]], [0.4, 1.95], {round: true});
export const tall = (up: number, w = 1.2): Roof => (m, e) => ({more: hoist(m, e, up - 0.5, w)}), arch = (up: number, w = 1.2): Roof => (m, e) => ({more: roundHoist(m, e, up - 0.5, w)});
export const S = (a: number, z: number, c: Col, h = 2.95) => shop(a, z, c, 0.55, h, 0.6);
/** A whole front as shop, its house door at a side. */
export const sh = (W: number, s: Side = 'N', c: Col = PAINT, leaf: Col = 'dark') => shopfront(W, s, c, leaf);
/** Ground-floor homes: doors `[from, how many]` and windows. */
export const hm = (ds: [number, number][], ts: number[], o: {w?: number; y?: [number, number]; leaf?: Col} = {}): Line['g'] => ({doors: ds.flatMap(([t, n]) => doors(t, n, o.leaf ?? 'dark', 0.85)), windows: ts.map(t => win(t, o.w ?? 1.05, ...(o.y ?? [1.0, 2.9]) as [number, number]))});

export type Seg = [P2, P2];
/** The fronts of a street, each on its own piece of the building line. */
export const rows = (street: string) => (b: BuildingTools, list: [Seg, Line | House][]) => loose(b, street, list.map(q => q[0]), list.map(([[a, z], l]) => typeof l === 'function' ? l(Math.hypot(z[0] - a[0], z[1] - a[1])) : l));
export type Build = (w: number, d: number, b: BuildingTools) => void;
export const BARE = {bare: true};
/* 1869 to 1874: two storeys over a basement, a white cornice, a white balcony in the middle. */
export const old = (up: [number, number][], ts: number[], mid: number, door: number, e: number, low: [number, number], leaf: Col, o: O = {}, hide: number[] = []): Line => {
  const rest = ts.filter(t => Math.abs(t - door) > 0.8);
  return F(fl(up), e, ts.flatMap((t, i): Bay[] => i === mid ? up.map((_, n) => n === 0 ? {t, w: 1.1, door: 0, wide: 0.1, floors: [0]} : {t, w: 1.1, floors: [n]}) : [{t, w: 1.05, ...(hide.length ? {floors: up.map((_, n) => n).filter(n => !hide.includes(n))} : {})}]), {foot: 0.3, doors: doors(door - 0.55, 1, leaf, 1.1), windows: rest.map(t => win(t, 1.1, ...low))},
    {foot: up[0][0] - 0.75, doorTop: low[1] - 0.2, gutter: 'coping', ...o, more: all(whiteBalcony(ts[mid], 2.0, up[0][0] - 0.4), basement(rest, 1.0, 0.35, 1.0), ...(o.more ? [o.more] : []))});
};
export const low = (ts: number[], mid: number, door: number, e: number, leaf: Col = 'dark'): House => () => old([[6.0, 8.0]], ts, mid, door, e, [2.5, 4.6], leaf, {more: cornice(e, 1.0), r: [[tall(2.1), ts[mid]]]});
/** White plaster over a strip of the wall, up to its cornice, round the windows in it; and white blind windows. */
export const plaster = (a: number, z: number, y: number, top: number, S: Floors, holes: [number, number][]): Piece => p => p.slab(rect(a, z, y, top), 0, 0.03, TRIM, S.flatMap(f => holes.map(([t, w]) => rect(t - w / 2 - 0.02, t + w / 2 + 0.02, f.sill - 0.06, f.head + 0.02))));
export const blind = (ts: number[], S: Floors, w = 1.0): Piece => p => { for (const t of ts) for (const f of S) p.box(t - w / 2, t + w / 2, f.sill, f.head, 0, 0.04, TRIM); };
/** White carved stones set in a blank wall: middle, height, width, height. */
export const stones = (l: [number, number, number, number][]): Piece => p => { for (const [t, y, w, h] of l) p.box(t - w / 2, t + w / 2, y, y + h, 0, 0.1, TRIM); };
/** Foundations under houses whose yards lie lower than the street, so no daylight shows under their backs. */
export const founded = (list: [Seg, Line | House][]): [Seg, Line | House][] => list.map(([q, l]) => [q, (W: number): Line => {
  const v = typeof l === 'function' ? l(W) : l, base: Piece = p => p.box(0, W, -1.2, v.bare ? -0.04 : 0.01, -(v.deep ?? (v.bare ? 0.35 : 11.5)) - 0.02, v.bare ? 0.1 : 0, 'brick');
  return {...v, more: v.more ? all(v.more, base) : base};
}]);
/** The same foundation under a `cornerBody` with this chain and depth: a strip of wall that runs on under the street. */
export const footing = (b: BuildingTools, chain: P2[], deep: number) => {
  const n = chain.length, dir = (p: P2, q: P2): P2 => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }, back = (p: P2, u: P2): P2 => [p[0] + u[1] * deep, p[1] - u[0] * deep];
  const u = dir(chain[0], chain[1]), v = dir(chain[n - 2], chain[n - 1]), first = back(chain[0], u), last = back(chain[n - 1], v), s = ((last[0] - first[0]) * v[1] - (last[1] - first[1]) * v[0]) / (u[0] * v[1] - u[1] * v[0]);
  const l: P2[] = [chain[n - 1], last, [first[0] + u[0] * s, first[1] + u[1] * s], first, chain[0]], y0 = -1.2, y1 = 0.01;
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(l.slice(1).flatMap((r, i) => { const q = l[i]; return [q[0], y0, q[1], r[0], y0, r[1], r[0], y1, r[1], q[0], y0, q[1], r[0], y1, r[1], q[0], y1, q[1]]; }), 3)); g.computeVertexNormals(); b.add(g, 'brick');
  const floor = new T.ShapeGeometry(new T.Shape([...chain, ...l.slice(1, 4)].map(q => new T.Vector2(q[0], -q[1])))).rotateX(-Math.PI / 2).translate(0, y0, 0).toNonIndexed(); floor.deleteAttribute('uv'); b.add(floor, 'brick');
};
