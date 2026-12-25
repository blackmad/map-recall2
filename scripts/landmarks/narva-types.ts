/**
 * The house designs of Narva-eiland (Houthavens, 2017-2022), shared by its models. The island is a set of rows in which about
 * fifteen brick houses are repeated in a changing order; each is one function here, read once off a straightened Gemeente
 * Amsterdam panorama (2024-2025, CC BY 4.0). Heights are over the street; storeys are 2.98 m, floors at 0.1, 3.2, 6.2, 9.2 and
 * 12.2 m. A house has a street face (door and high windows on the ground floor) and a quay face (a deck over the water with a
 * basement of low windows under it).
 */
import {addPolys, type Col, type FR} from './modern-front-kit';
import {box, rail, type Design, type Glaze, type House, type Item, type Penthouse, type RailKind} from './newbuild-kit';
import type {BuildingTools} from './cultural-builders';

export type Rows = [number, number][];
export const UP: Rows = [[3.4, 5.75], [6.38, 8.73], [9.36, 11.7]], LOW: Rows = [[3.5, 5.4], [6.5, 8.4], [9.48, 11.4]];
export type Kind = 'street' | 'quay' | 'quayflat';
type Cols = [number, number][];
type Extra = NonNullable<Design['extra']>;
export const all = (...e: (Extra | undefined)[]): Extra => (b, F) => { for (const f of e) f?.(b, F); };

/** A white band with a row of dark square holes, along the top of a wall. */
export const dots = (y: number, h = 0.62, step = 0.62, a = 0, z?: number): Extra => (b, F) => {
  const e = z ?? F.len, n = Math.max(2, Math.round((e - a) / step));
  box(b, F, a, e, y - h, y, 0, 0.05, 'stone');
  addPolys(b, F.f, Array.from({length: n}, (_, k) => { const t = a + (e - a) * (k + 0.5) / n, m = y - h / 2; return {pts: [[t - 0.1, m - 0.1, 0.085], [t + 0.1, m - 0.1, 0.085], [t + 0.1, m + 0.1, 0.085], [t - 0.1, m + 0.1, 0.085]] as [number, number, number][]}; }), 'bronze');
};
/** The deck before a quay house: a slab over the water with a rail. */
export const deck = (a: number, z: number, out = 1.15, kind: RailKind = 'glass'): Extra => (b, F) => { box(b, F, a, Math.min(z, F.len - 0.02), -0.22, 0.02, 0, out, 'bronze'); rail(b, F, a + 0.04, Math.min(z, F.len - 0.02) - 0.04, 0.02, out - 0.06, kind, 'bronze', true, 0.95); };
/** A white segmental arch over an opening: its two cheeks and the band that follows the curve. */
export const arch = (t: number, w: number, spring: number, rise: number, band = 0.22, out = 0.07): Extra => (b, F) => {
  const n = 6, at = (k: number, r: number): [number, number, number] => { const u = k / n * 2 - 1; return [t + u * (w / 2), spring + rise * (1 - u * u) + r, out]; };
  addPolys(b, F.f, Array.from({length: n}, (_, k) => ({pts: [at(k, 0), at(k + 1, 0), at(k + 1, band), at(k, band)]})), 'stone');
  const top = spring + rise + 0.02;
  addPolys(b, F.f, Array.from({length: n}, (_, k) => { const p = at(k, band - 0.02), q = at(k + 1, band - 0.02); return {pts: [[p[0], p[1], 0.05], [q[0], q[1], 0.05], [q[0], top + band, 0.05], [p[0], top + band, 0.05]] as [number, number, number][]}; }), 'greyBrick');
};
const BASEMENT: [number, number] = [-1.45, -0.55];
/** Ground floor of a house: high windows and a door on the street, wide glass on the deck and low windows under it on the quay. */
export function ground(k: Kind, W: number, cols: Cols, g: Glaze & {door?: number; wide?: boolean; doorC?: Col} = {}): Item[] {
  const {door = 0, wide = true, doorC, ...own} = g;
  if (k === 'street') return cols.map(([t, w], i) => i === door ? {t, w: Math.max(w, 1), y: [0.08, 2.6], kind: 'door', c: doorC ?? 'bronze', ...own} : {t, w, y: [0.12, 2.6], bars: [0.3], ...own});
  const a = Math.min(...cols.map(c => c[0] - c[1] / 2)), z = Math.max(...cols.map(c => c[0] + c[1] / 2)), n = Math.max(1, Math.round((z - a) / 4));
  const glass: Item[] = wide ? Array.from({length: n}, (_, i) => ({t: a + (z - a) * (i + 0.5) / n, w: (z - a) / n - (n > 1 ? 0.35 : 0), y: [0.12, 2.5], cols: 3, ...own})) : cols.map(([t, w]) => ({t, w, y: [0.12, 2.5], ...own}));
  const m = Math.max(1, Math.round(W / 2.3));
  return [...glass, ...Array.from({length: m}, (_, i): Item => ({t: W * (i + 0.5) / m, w: 1.55, y: BASEMENT, frame: 'white', cols: 2, edge: 0.09}))];
}
const base = (k: Kind, W: number): Extra | undefined => k === 'quay' ? deck(0.12, W - 0.12) : undefined;
export type Opt = {rows?: Rows; frame?: Col; top?: number};

/** A plain brick house of tall windows, with or without a rail over their foot. */
export function windows(k: Kind, wall: Col, W: number, cols: Cols, o: Opt & {guard?: Item['guard']; cope?: Col; sill?: Glaze['sill']; piers?: boolean; panes?: number; bars?: number[]} = {}): Design {
  const rows = o.rows ?? UP, mids = cols.slice(1).map((c, i) => (cols[i][0] + cols[i][1] / 2 + c[0] - c[1] / 2) / 2);
  return {wall, floors: [0], cols: [], frame: o.frame ?? 'frame', sill: o.sill, coping: [0.2, 0.06, o.cope ?? 'bronze'],
    items: [...rows.flatMap(y => cols.map(([t, w]): Item => ({t, w, y, cols: o.panes ?? (w > 1.05 ? 2 : 1), bars: o.bars ?? [0.34], guard: o.guard}))), ...ground(k, W, cols, {frame: o.frame})],
    boxes: o.piers ? [0.28, ...mids, W - 0.28].map(t => [t - 0.2, t + 0.2, 2.9, 12.1, 0.14, wall]) : undefined, extra: base(k, W)};
}
/** White brick bands round every window and a white band with square holes along the top. */
export function whiteBands(k: Kind, wall: Col, W: number, cols: Cols, top: number, o: Opt = {}): Design {
  return {wall, floors: [0], cols: [], frame: 'frame', items: [...(o.rows ?? UP).flatMap(y => cols.map(([t, w]): Item => ({t, w, y, cols: 1, bars: [0.34], surround: [0.13, 0.05, 'stone']}))), ...ground(k, W, cols, {wide: true})],
    extra: all(base(k, W), dots(top))};
}
/** The portal house: a tall white frame standing out round three storeys of glass, beside a strip of narrow windows. */
export function portal(k: Kind, wall: Col, W: number, o: {flip?: boolean; strip?: boolean; top?: number} = {}): Design {
  const pw = Math.min(2.5, W * 0.52), sw = Math.min(0.95, W * 0.2), slack = o.strip === false ? W - pw : W - pw - sw, p = o.strip === false ? W / 2 : W - slack * 0.3 - pw / 2 - 0.1, s = slack * 0.34 + sw / 2, f = (t: number) => o.flip ? W - t : t;
  const lo = 2.95, hi = 12.15, a = f(p) - pw / 2, z = a + pw, R: Rows = [[3.35, 5.75], [6.35, 8.75], [9.35, 11.75]];
  const items: Item[] = R.flatMap((y, n): Item[] => [{t: f(p), w: pw - 0.62, y, cols: 2, bars: [0.34]}, ...(n ? [{t: f(p), w: pw - 0.62, y: [R[n - 1][1] + 0.03, y[0] - 0.03] as [number, number], kind: 'panel' as const, c: 'bronze' as const}] : []),
    ...(o.strip === false ? [] : [{t: f(s), w: sw, y, bars: [0.34], frame: 'white' as const}, ...(n ? [{t: f(s), w: sw, y: [R[n - 1][1] + 0.03, y[0] - 0.03] as [number, number], kind: 'panel' as const, c: 'stone' as const}] : [])])]);
  return {wall, floors: [0], cols: [], frame: 'frame', coping: [0.2, 0.06, 'stone'],
    items: [...items, ...ground(k, W, [[f(W * 0.27), Math.min(1.1, W * 0.3)], [f(W * 0.7), Math.min(1.7, W * 0.4)]], {frame: 'white'})],
    boxes: [[a, a + 0.26, lo, hi, 0.34, 'stone'], [z - 0.26, z, lo, hi, 0.34, 'stone'], [a + 0.26, z - 0.26, hi - 0.26, hi, 0.34, 'stone'], [a + 0.26, z - 0.26, lo, lo + 0.26, 0.34, 'stone']], extra: base(k, W)};
}
/** One wide window a storey. */
export function wide(k: Kind, wall: Col, W: number, w: number, o: Opt & {guard?: Item['guard']; panes?: number} = {}): Design {
  return {wall, floors: [0], cols: [], frame: o.frame ?? 'frame', coping: [0.2, 0.06, 'bronze'], items: [...(o.rows ?? UP).map((y): Item => ({t: W / 2, w, y, cols: o.panes ?? 3, guard: o.guard ?? ['glass', 'bronze', 0.9]})), ...ground(k, W, k === 'street' ? [[W / 2 - w * 0.3, 1.05], [W / 2 + w * 0.2, w * 0.55]] : [[W / 2, w]])], extra: base(k, W)};
}
/** The arched house: white piers and two white segmental arches, the upper one over two storeys of glass. */
export function arched(k: Kind, W: number, top: number): Design {
  const w = W - 1.1, g: Glaze = {cols: 3, bars: [0.4]};
  return {wall: 'greyBrick', floors: [0], cols: [], frame: 'frame', items: [{t: W / 2, w, y: [3.3, 5.85], ...g}, {t: W / 2, w, y: [7.35, 11.75], cols: 3, bars: [0.27, 0.5]}, ...ground(k, W, k === 'street' ? [[W * 0.32, 1], [W * 0.66, 1.3]] : [[W / 2, w]])],
    boxes: [[0.03, 0.42, k === 'street' ? 0 : 0.05, top, 0.13, 'stone'], [W - 0.42, W - 0.03, k === 'street' ? 0 : 0.05, top, 0.13, 'stone'], [0.42, W - 0.42, top - 0.25, top, 0.13, 'stone'], [0.5, W - 0.5, 7, 7.3, 0.08, 'stone']],
    extra: all(base(k, W), arch(W / 2, w + 0.1, 5.4, 0.5), arch(W / 2, w + 0.1, 11.25, 0.55))};
}
/** Windows either side of a stack of loggias. */
export function stack(k: Kind, wall: Col, W: number, cols: Cols, logs: Cols, o: Opt & {guard?: Item['guard']; piers?: boolean; white?: number; back?: Col; rail?: RailKind; railC?: Col; whiteFrame?: boolean; cope?: Col; bars?: number[]} = {}): Design {
  const rows = o.rows ?? UP, g: Glaze = o.white ? {surround: [0.13, 0.05, 'stone']} : {}, fr = o.whiteFrame ? 'white' as const : 'frame' as const;
  const edges = [...cols, ...logs].sort((p, q) => p[0] - q[0]), piers = o.piers ? [0.25, ...edges.slice(1).map((c, i) => (edges[i][0] + edges[i][1] / 2 + c[0] - c[1] / 2) / 2), W - 0.25] : [];
  return {wall, floors: [0], cols: [], frame: fr, ...(o.white ? {} : {coping: [0.2, 0.06, o.cope ?? 'bronze'] as [number, number, Col]}),
    items: [...rows.flatMap(y => [...cols.map(([t, w]): Item => ({t, w, y, cols: w > 1.3 ? 2 : 1, bars: o.bars ?? [0.3], guard: o.guard, ...g})), ...logs.map(([t, w]): Item => ({t, w, y: [y[0] - 0.12, y[1] + 0.12], kind: 'loggia', deep: 1.5, c: o.back ?? 'stone', rail: o.rail ?? 'glass', railC: o.railC ?? 'bronze', railH: 0.95}))]),
      ...cols.map(([t, w], i): Item => ({t, w, y: [0.12, 2.5], cols: w > 1.3 ? 2 : 1, bars: [0.3], ...(k === 'street' && i === 1 && !o.white ? {kind: 'door' as const, c: 'bronze' as const} : {}), ...g})),
      ...logs.map(([t, w]): Item => ({t, w: w - 0.1, y: [0.12, 2.6], cols: 4, bars: [0.7]})),
      ...(k === 'street' ? [] : Array.from({length: Math.round(W / 2.4)}, (_, i, n = Math.round(W / 2.4)): Item => ({t: W * (i + 0.5) / n, w: 1.55, y: BASEMENT, frame: 'white', cols: 2, edge: 0.09})))],
    boxes: piers.map(t => [t - 0.2, t + 0.2, 0.1, 12.1, 0.16, wall]),
    extra: all(k === 'quay' ? all(...logs.map(([t, w]) => deck(t - w / 2 - 0.4, t + w / 2 + 0.4))) : undefined, o.white ? dots(o.white) : undefined)};
}
/** A set-back top storey: its distance from the front and the rear wall and its wall. */
export const pent = (front: number, rear: number, top: number, wall: Col, o: Partial<Penthouse> = {}): Penthouse => ({front, rear, h: 16.05 - top, wall, glazed: 0.6, pane: 1, frame: 'frame', rail: 'glass', railC: 'bronze', ...o});
export type Plot = {w: number; top?: number; wall: Col; face: (k: Kind) => Design; pentWall?: Col; mirror?: boolean};
export type {House, FR, BuildingTools};
