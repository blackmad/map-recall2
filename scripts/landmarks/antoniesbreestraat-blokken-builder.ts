/**
 * Three blocks of 1982 and 1988 on the Sint Antoniesbreestraat: the white one whose upper floors step out over the street under roofs that fold
 * upwards, the brown brick one opposite with cream half-round balconies and a blue attic, and the pink one over an arcade, with loggias and a
 * glass top floor under wide metal roofs.
 *
 * Metres read off grids over the panoramas of 18 March 2021, 14 January 2019, 5 January 2025 and 20 March 2017, CC BY 4.0, scaled on AHN roof
 * heights. Guessed: the yard sides of the brown and the pink block.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type Col, type P2} from './modern-front-kit';
import {archHead, disc, extrude, span, type Light} from './plain-front-kit';
import {solid} from './timber-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {streetLine, yard} from './antoniesbreestraat-builder';

type Line = ReturnType<typeof streetLine>;
const dark = {frame: 'greyBrick', edge: 0.08} as const, pale = {frame: 'stone', edge: 0.09, sill: 'stone'} as const;
/** A roof that folds up and outwards from the head of the wall. */
const fold = (b: BuildingTools, s: Line, t0: number, t1: number, y: number, o: {v?: number; out?: number; up?: number; back?: number; c?: Col} = {}) => {
  const v = o.v ?? 0, out = o.out ?? 1.2, rise = o.up ?? 1.2, k = o.back ?? 0.9; extrude(b, s.P, [[v + k, y], [v, y], [v - out, y + rise], [v - out, y + rise + 0.2], [v + k, y + 0.22]], 'u', t0, t1, o.c ?? 'concrete');
};

export function buildAntoniesWit(tools: BuildingTools) {
  const b = up(tools, 0.59, 0.67), O: P2 = [-2151.301, 448.02], w0 = (p: number, q: number): P2 => [p - O[0], q - O[1]], s = streetLine(b, w0(-2141.0, 426.3), w0(-2143.6, 465.4)), D = 11.6, V = 0.85, F1 = s.fr([0, V], [s.L, V]);
  const boxes: P2[] = [[0, 3.3], [6.45, 9.1], [15.1, 18.1], [21.3, 24.0], [30.0, 33.2], [36.3, 39.15]], gaps: P2[] = [[3.3, 6.45], [18.1, 21.3], [33.2, 36.3]], halls: P2[] = [[9.1, 15.1], [24.0, 30.0]], cols = [0.35, 3.4, 6.45, 12.1, 15.1, 18.1, 21.3, 27.0, 30.0, 33.2, 36.3, 38.85];
  const shop = cols.slice(1).map((c, i) => span(cols[i] + 0.22, c - 0.22, 0.5, 3.1, {frame: 'stone', cols: Math.max(3, Math.round((c - cols[i]) / 0.85)), bars: [2.0, 2.6], edge: 0.07, bar: 0.06, shop: true}));
  const first = [...boxes.map(([p, q]) => span(p + 0.35, q - 0.35, 4.95, 1.65, {...dark, cols: 4})), ...gaps.map(([p, q]) => span(p + 0.25, q - 0.25, 4.95, 1.65, {...dark, cols: 4})), ...halls.flatMap(([p, q]) => [span(p + 0.3, p + 2.7, 4.35, 2.3, {...dark, cols: 3}), span(q - 2.7, q - 0.3, 4.35, 2.3, {...dark, cols: 3})])];
  s.body(s.box(0, 39.2, V, D), -9, 0.42, 'greyBrick'); s.body(s.box(0, 39.2, V, D), 0.42, 7.12, 'brick', {0: [...shop, ...first], 3: [span(2, 3.2, 4.9, 1.4, {...dark, cols: 2}), span(6.5, 7.5, 4.9, 1.4, {...dark, cols: 2})], 2: yard(39.2, [1.6, 4.6])});
  slab(b, F1.f, 19.6, 3.75, 39.1, 0.42, 0.34, 'concrete', -0.01);
  for (const t of cols) { slab(b, F1.f, t, 0, 0.26, 3.8, 0.3, 'concrete', -0.01); extrude(b, s.P, [[V, 5.7], [V, 6.25], [0.06, 7.1], [-0.02, 7.1], [-0.02, 6.95]], 'u', t - 0.11, t + 0.11, 'concrete'); }
  const rows = [8.35, 11.2];
  for (const [p, q] of boxes) { s.body(s.box(p, q, 0, D - 0.03), 7.1, 14.5, 'brick', {0: rows.map(y => span(0.35, q - p - 0.35, y, 1.4, {...dark, cols: 4})), ...(p < 1 ? {3: [8.35, 12.6].flatMap(y => [span(2, 3.6, y, 1.3, {...dark, cols: 3}), span(6.8, 8.2, y, 1.3, {...dark, cols: 3})])} : {}), 2: yard(q - p, [7.7, 10.6])}); fold(b, s, p - 0.12, q + 0.12, 14.52); }
  for (const [p, q] of gaps) {
    s.body(s.box(p, q, 2.5, D - 0.05), 7.05, 14.3, 'brick', {0: [7.55, 10.35].map(y => span(0.3, q - p - 0.3, y, 2.1, {...dark, cols: 4})).concat([span(0.5, q - p - 0.5, 13.0, 1.0, {...dark, cols: 3})]), 2: yard(q - p, [7.7, 10.6])});
    for (const y of [7.4, 10.2]) balcony(b, s.fr([p, 2.5], [q, 2.5]), -0.08, q - p + 0.16, 2.35, y, {slab: 'concrete', slabT: 0.24, railH: 0.95, rail: 'greyBrick'}); extrude(b, s.P, [[2.5, 13.2], [2.5, 13.45], [0.3, 11.95], [0.3, 11.7]], 'u', q - 0.3, q - 0.06, 'brick');
  }
  s.body(s.box(0.05, 39.1, 3.35, D - 0.08), 13.0, 15.9, 'brick', {2: yard(39, [14.78]).filter(l => l.t > 2.2).map(l => ({...l, h: 0.85}))});
  for (const [p, q] of halls) {
    const H = s.fr([p, 0.7], [q, 0.7]), w = q - p, a: P2[] = [[0.35, 2.05], [w - 2.05, w - 0.35]];
    s.body(s.box(p, q, 0.7, D - 0.05), 7.1, 13.1, 'brick', {0: [7.4, 10.25].flatMap(y => [...a.map(([m, n]) => span(m, n, y, 2.45, {...dark, cols: 2, bars: [1.95]})), span(2.2, w / 2 - 0.12, y + 0.85, 1.6, dark), span(w / 2 + 0.12, w - 2.2, y + 0.85, 1.6, dark)]), 2: yard(w, [7.7, 10.6])});
    for (const [m, n] of a) {
      for (const y of [7.42, 10.27]) balcony(b, H, m, n - m, 0.32, y, {slab: 'concrete', slabT: 0.1, railH: 0.95, rail: 'greyBrick'});
      s.body(s.box(p + m, p + n, 1.6, 7), 13.05, 17.0, 'brick', {0: [span(0.12, 1.58, 13.2, 2.4, {...dark, cols: 2}), span(0.12, 1.58, 15.85, 0.9, dark)], 1: [span(0.4, 2.2, 15.95, 0.75, dark)], 3: [span(3.2, 5.0, 15.95, 0.75, dark)]}); balcony(b, H, m, n - m, 0.32, 13.12, {slab: 'concrete', slabT: 0.1, railH: 0.95, rail: 'greyBrick', o0: 0});
      extrude(b, s.P, [[4.4, 17.02], [1.2, 17.02], [-1.0, 18.2], [-1.0, 18.42], [4.4, 17.3]], 'u', p + m - 0.12, p + n + 0.12, 'concrete');
    }
    s.body(s.box(p + 0.05, q - 0.05, 2.9, 3.6), 13.05, 15.2, 'brick', {0: [span(2.2, w - 2.3, 13.2, 1.6, {...dark, cols: 2})]});
  }
  // the north corner, with a glass bay under its own roof
  const ring: P2[] = [[38.9, 0.9], [40.7, 0.9], [43.4, 5.4], [46.3, 9.8], [37.9, 13.0]], n1 = s.fr(ring[1], ring[2]), n2 = s.fr(ring[2], ring[3]);
  s.body(ring, -9, 0.42, 'greyBrick'); s.body(ring, 0.42, 14.6, 'brick', {1: [span(0.4, 4.9, 0.5, 3.1, {frame: 'stone', cols: 5, bars: [2.0, 2.6], shop: true}), ...[4.95, 8.0, 11.0].map(y => span(3.2, 5.0, y, 1.5, {...dark, cols: 3}))], 2: [span(0.4, 4.9, 0.5, 3.1, {frame: 'stone', cols: 5, bars: [2.0, 2.6], shop: true}), ...[4.95, 8.0].flatMap(y => [span(0.5, 2.3, y, 1.5, {...dark, cols: 3}), span(2.9, 4.7, y, 1.5, {...dark, cols: 3})]), span(0.5, 2.3, 11.0, 1.5, {...dark, cols: 3})], 3: yard(8.9, [4.6, 7.7, 10.6])});
  for (const E of [n1, n2]) slab(b, E.f, E.len / 2, 3.75, E.len - 0.04, 0.42, 0.3, 'concrete', -0.01);
  s.body([[38.6, 2.9], [42.2, 2.9], [43.6, 5.2], [46.6, 9.7], [37.8, 13.0]], 14.62, 14.95, 'concrete', {}, 'slate');
  const bay: P2[] = [[39.3, 0.2], [40.7, 0.2], [42.1, 2.5], [41.2, 3.1], [39.3, 1.4]];
  s.body(bay, 4.2, 16.6, 'brick', {0: [4.7, 7.5, 10.35, 13.2].map(y => span(0.12, 1.28, y, 2.3, {...dark, bars: [0.8]})), 1: [4.7, 7.5, 10.35, 13.2].map(y => span(0.12, 2.56, y, 2.3, {...dark, cols: 3, bars: [0.8]}))}); s.body([[39.0, -0.5], [41.0, -0.5], [43.1, 2.6], [41.2, 3.6], [39.0, 1.6]], 16.65, 16.95, 'concrete', {}, 'slate');
}

export function buildAntoniesBalkons(tools: BuildingTools) {
  const b = up(tools, 0.55, 0.62), O: P2 = [-2120.203, 451.408], w0 = (p: number, q: number): P2 => [p - O[0], q - O[1]], s = streetLine(b, w0(-2130.3, 464.5), w0(-2127.2, 430.4)), D = 11.7, F = s.F, FL = [4.05, 7.0, 9.95];
  const two = (t0: number, t1: number, r: number, c: Col = 'stone'): Light => span(t0, t1, FL[r] + 0.55, 1.85, {frame: c, at: [(t1 - t0) * (t0 % 2 < 1 ? 0.55 : 0.45)], edge: 0.09, sill: c === 'stone' ? 'stone' : false});
  // ground floor and first floor, with three deep balconies cut into the first
  const shop = [[3.2, 5.2], [6.1, 10.1], [10.9, 14.6], [15.7, 21.3], [22.1, 24.4], [25.4, 29.4]].map(([p, q]) => span(p, q, 0.3, 3.0, {...dark, cols: Math.round((q - p) / 1.1), bars: [2.1], shop: true})), walls = s.box(2.9, 34.2, 0, D);
  const cut: P2[] = [[8.3, 12.5], [18.1, 22.7], [27.2, 30.9]], poly = (depth: number): P2[] => [[2.9, 0], ...cut.flatMap(([p, q]): P2[] => [[p, 0], [p, depth], [q, depth], [q, 0]]), [34.2, 0], [34.2, D], [2.9, D]];
  s.body(walls, -9, FL[0], 'brick', {0: [...shop.map(l => ({...l, t: l.t - 2.9})), span(27.0, 28.0, 0.1, 2.3, {frame: 'greyBrick', back: 'greyBrick'}), span(29.2, 30.8, 2.1, 0.8, {...dark, cols: 2})], 2: yard(31.3, [1.2])});
  const pieces: P2[] = [[2.9, 8.3], [12.5, 18.1], [22.7, 27.2], [30.9, 34.2]], w1: Record<number, Light[]> = {}, wins1 = [[[3.1, 5.1], [6.1, 8.05]], [[12.75, 14.8], [15.8, 17.85]], [[22.95, 24.4], [25.3, 27.0]], [[31.1, 32.1], [32.5, 34.0]]];
  pieces.forEach(([p], i) => { w1[i * 4] = wins1[i].map(([x, y]) => { const l = two(x, y, 0); return {...l, t: l.t - p}; }); }); cut.forEach(([p, q], i) => { w1[i * 4 + 2] = [span(0.2, q - p - 0.2, FL[0] + 0.12, 2.25, {frame: 'stone', cols: 4, edge: 0.08})]; });
  s.body(poly(1.3), FL[0], 6.75, 'brick', w1);
  // second floor: blue frames; third: balconies again; the gap at the south end runs up to its roof
  const upper = (ws: P2[], r: number, c: (i: number) => Col) => ws.map(([p, q], i) => two(p, q, r, c(i)));
  const S2: P2[] = [[3.1, 5.0], [5.95, 7.8], [8.3, 10.2], [11.0, 12.7], [13.2, 15.0], [15.6, 17.4], [18.1, 20.0], [20.8, 22.5], [23.1, 24.6], [25.4, 27.0]], S3: P2[] = [[3.1, 4.9], [6.15, 7.65], [8.3, 10.2], [11.0, 12.7], [13.4, 15.0], [15.6, 17.2], [18.1, 20.0], [20.8, 22.6], [23.5, 25.2], [25.5, 27.05]];
  const gap: P2[] = [[2.9, 0], [27.2, 0], [27.2, 1.3], [30.9, 1.3], [30.9, 0], [34.2, 0], [34.2, D], [2.9, D]], at0 = (l: Light) => ({...l, t: l.t - 2.9});
  s.body(gap, 6.75, 12.6, 'brick', {0: [...upper(S2, 1, i => i > 0 && i < 8 ? 'blue' : 'stone'), ...upper(S3, 2, () => 'stone')].map(at0), 2: [7.12, 10.07].map(y => span(0.2, 3.5, y, 2.25, {frame: 'stone', cols: 4, edge: 0.08})), 4: [[0.2, 1.2], [1.6, 3.1]].flatMap(([p, q]) => [7.55, 10.5].map(y => span(p, q, y, 1.85, {...pale, cols: 2}))), 6: yard(31.3, [7.4, 10.3])});
  const round = (t0: number, t1: number, r: number, d = 1.25, back = 0) => balcony(b, F, t0, t1 - t0, d + back, FL[r] + 0.02, {slab: 'stone', slabT: 0.42, railH: 1.0, steps: 5, rLeft: Math.min(1.2, (t1 - t0) / 2 - 0.05), rRight: Math.min(1.2, (t1 - t0) / 2 - 0.05), rail: 'pink', ...(back ? {o0: -back} : {})});
  for (const [p, q] of cut) round(p + 0.02, q - 0.02, 0, 0.95, 1.25); round(27.22, 30.88, 1, 0.8, 1.25); round(27.22, 30.88, 2, 0.4, 1.25); round(5.8, 8.05, 2, 1.1); round(12.9, 17.7, 2, 1.0); round(23.1, 25.7, 2, 1.1);
  for (const t of [10.4, 20.4]) slab(b, F.f, t, FL[0], 0.32, 2.72, 0.3, 'stone', -0.32); for (const t of [10.5, 21.7]) slab(b, F.f, t, 0, 0.36, 3.65, 0.35, 'stone', -0.01);
  // cream lines
  for (const [p, q] of [[2.95, 5.4], [5.9, 14.9], [15.6, 24.7], [25.2, 34.1]] as P2[]) slab(b, F.f, (p + q) / 2, 3.42, q - p, 0.3, 0.42, 'stone', -0.01);
  for (const [p, q] of [[2.95, 27.1], [30.95, 34.15]] as P2[]) slab(b, F.f, (p + q) / 2, 6.72, q - p, 0.2, 0.09, 'stone', -0.01);
  for (const [p, q] of [[2.95, 5.2], [25.3, 27.1], [30.95, 34.15]] as P2[]) slab(b, F.f, (p + q) / 2, 9.6, q - p, 0.2, 0.09, 'stone', -0.01);
  for (const [p, q] of [[2.95, 5.0], [5.7, 10.4], [10.9, 19.9], [20.6, 24.9], [25.3, 27.1], [32.2, 34.1]] as P2[]) slab(b, F.f, (p + q) / 2, 12.42, q - p, 0.2, 0.09, 'stone', -0.01);
  s.body(s.box(2.85, 34.25, -0.06, D), 12.62, 12.82, 'greyBrick', {}, 'slate');
  // blue attic with red windows, and the hoisting beams
  const pair = Array.from({length: 8}, (_, i) => i * 2.42 + 0.2).flatMap(t => [span(t, t + 0.95, 13.25, 1.3, {frame: 'red', edge: 0.09}), span(t + 1.12, t + 2.2, 13.25, 1.3, {frame: 'stone', edge: 0.07})]);
  s.body(s.box(5.4, 24.9, 0.35, D - 0.1), 12.8, 14.95, 'blue', {0: pair, 2: yard(19.5, [13.2]).map(l => ({...l, h: 1.3}))}); s.body(s.box(5.25, 25.05, 0.12, D), 14.97, 15.22, 'blue', {}, 'slate');
  for (const [t, y] of [[6.95, 14.1], [15.2, 14.1], [10.95, 7.6], [20.95, 7.6]]) { extrude(b, s.P, [[0.4, y - 0.9], [0.4, y - 0.6], [-1.75, y + 1.5], [-1.9, y + 1.25]], 'u', t - 0.08, t + 0.08, 'greyBrick'); }
  // the north corner with a balcony on every floor, and the side towards the pink block
  const n = streetLine(b, w0(-2115.9, 465.9), w0(-2130.3, 464.5)), nw = (t: number, w: number, r: number) => span(t - w / 2, t + w / 2, FL[r] + 0.55, 1.85, {...pale, cols: w > 1.2 ? 2 : 1});
  s.body([[2.95, 14.4], [0.0, 14.5], [0.0, 2.4], [2.95, 2.4]], -9, 12.6, 'brick', {1: [1.6, 3.9, 6.9, 9.6].flatMap(t => [0, 1, 2].map(r => nw(t, r === 2 ? 1.1 : 1.6, r))).concat([span(0.8, 2.6, 0.5, 2.4, {...dark, cols: 2}), span(8.0, 11.3, 0.4, 2.8, {...dark, cols: 3, shop: true})]), 2: [0, 1, 2].map(r => span(0.3, 2.6, FL[r] + 0.12, 2.25, {frame: 'stone', cols: 3, edge: 0.08})).concat([span(0.3, 2.6, 0.3, 3.0, {...dark, cols: 2, bars: [2.1], shop: true})]), 0: []});
  for (const y of [3.42, 6.72, 9.6, 12.42]) slab(b, n.F.f, 6, y, 11.9, 0.2, 0.09, 'stone', -0.01); for (const r of [0, 1, 2]) balcony(b, s.fr([0.05, 2.4], [2.88, 2.4]), 0, 2.83, 2.5, FL[r] + 0.02, {slab: 'stone', slabT: 0.42, railH: 1.0, steps: 5, rLeft: 1.4, rRight: 0.2, rail: 'pink'}); slab(b, s.fr([0, 0.5], [3, 0.5]).f, 0.75, 0, 0.34, 9.6, 0.34, 'stone', 0);
  s.body([[-0.05, 2.35], [2.9, 2.35], [2.9, 14.45], [-0.05, 14.55]], 12.62, 12.82, 'greyBrick', {}, 'slate');
}

export function buildAntoniesRoze(tools: BuildingTools) {
  const b = up(tools, 0.39, 0.68), O: P2 = [-2123.823, 498.896], w0 = (p: number, q: number): P2 => [p - O[0], q - O[1]], R = [4.45, 7.3, 10.15, 13.0, 15.85];
  const win = (t: number, y: number): Light => span(t - 0.5, t + 0.5, y, 1.7, {frame: 'stone', edge: 0.09, sill: 'greyBrick', bars: [1.2], depth: 0.24});
  /** An arch of the arcade: dark shop glass behind it, the corners of the opening filled. */
  type Arch = [number, number, number];
  const arches = (as: Arch[], t0: number): Light[] => as.map(([p, q, h]) => span(p - t0, q - t0, 0.03, h, {frame: 'greyBrick', cols: Math.max(2, Math.round((q - p) / 1.0)), bars: [0.6, 2.35], depth: 0.85, shop: true, edge: 0.07}));
  const heads = (s: Line, v: number, as: Arch[]) => { const F = s.fr([0, v], [s.L, v]); for (const [p, q, h] of as) archHead(b, F, (p + q) / 2, q - p, 0.03 + h, Math.min(h * 0.48, (q - p) / 2), 'brick', 0.006); };
  /** A piece of front with windows, a glass floor on top and its folding roof. */
  const block = (s: Line, t0: number, t1: number, v: number, floors: number, ts: number[], as: Arch[], depth = 5, side?: {line: Line; ts: number[]; as: Arch[]}, open = true) => {
    const top = R[floors - 1] + 2.62, w = t1 - t0, F = s.fr([t0, v], [t1, v]);
    s.body(s.box(t0, t1, v, v + depth), -9, top, 'brick', {0: [...arches(as, t0), ...ts.flatMap(t => R.slice(0, floors).map(y => win(t - t0, y)))], ...(side ? {1: [...arches(side.as, 0), ...side.ts.flatMap(t => R.slice(0, floors).map(y => win(t, y)))]} : {})}); heads(s, v, as);
    s.body(s.box(t0 + 0.04, t1 - (side ? 0 : 0.04), v, v + depth), top, top + 1.75, 'stone', {0: [span(0.18, w - 0.26, top + 0.14, 1.42, {frame: 'stone', cols: Math.round(w / 1.05), bars: [0.55], edge: 0.07})], 1: open ? [span(side ? 0.2 : 0.3, side ? depth - 0.2 : 1.3, top + 0.14, 1.42, {frame: 'stone', cols: side ? 6 : 1, ...(side ? {bars: [0.55]} : {})})] : [], 3: [span(depth - 1.05, depth - 0.3, top + 0.14, 1.42, {frame: 'stone'})]});
    if (side) { heads(side.line, 0, side.as); fold(b, side.line, -0.35, depth + 0.02, top + 1.71, {out: 1.35, up: 1.3}); slab(b, side.line.F.f, depth / 2, top - 0.1, depth - 0.02, 0.12, 0.07, 'greyBrick', -0.01); }
    fold(b, s, t0 - 0.35, t1 + 0.35, top + 1.76, {v, out: 1.35, up: 1.3}); slab(b, F.f, w / 2, top - 0.1, w - 0.02, 0.12, 0.07, 'greyBrick', -0.01);
  };
  /** Loggias over all floors between the blocks, a railed slab on every floor. */
  const loggias = (s: Line, t0: number, t1: number, v: number, floors: number, ls: P2[], as: Arch[], depth = 5) => {
    const top = R[floors - 1] + 5.0, F = s.fr([0, v], [s.L, v]), foot = R[0] - 0.35;
    s.body(s.box(t0, t1, v, v + depth), -9, top, 'brick', {0: [...arches(as, t0), ...ls.map(([p, q]) => span(p - t0, q - t0, foot, top - foot - 0.45, {frame: 'greyBrick', cols: Math.max(2, Math.round((q - p) / 1.2)), bars: R.slice(1, floors + 1).flatMap(y => [y - 0.42 - foot, y - 0.8 - foot]).filter(y => y < top - foot - 0.7), depth: 1.5, edge: 0.07}))]}); heads(s, v, as);
    for (const [p, q] of ls) for (const [i, y] of R.slice(0, floors + 1).entries()) { if (y > top - 1.6) continue; balcony(b, F, p - 0.06, q - p + 0.12, 1.42, y - 0.3, {o0: -1.44, slab: 'concrete', slabT: i ? 0.26 : 0.06, railH: 1.0, rail: 'greyBrick'}); }
    fold(b, s, t0 - 0.02, t1 + 0.02, top + 0.02, {v, out: 0.45, up: 0.2});
  };
  // street side
  const s = streetLine(b, w0(-2136.7, 530.5), w0(-2133.0, 492.3));
  loggias(s, 0, 3.75, 0, 3, [[1.2, 3.5]], [[1.3, 3.45, 3.1]]); block(s, 3.75, 13.4, 0, 3, [5.6, 7.25, 10.5, 12.2], [[4.6, 8.5, 3.5], [9.1, 13.0, 3.5]]);
  loggias(s, 13.4, 19.1, 0, 3, [[13.55, 15.95], [16.55, 18.95]], [[13.6, 15.9, 3.4], [16.6, 18.9, 3.4]]); block(s, 19.1, 24.25, 0, 3, [20.9, 22.4], [[19.6, 23.8, 3.75]]);
  block(s, 24.25, 27.6, 0, 4, [25.4, 26.7], [[24.6, 27.2, 3.5]]); loggias(s, 27.6, 33.9, 0, 4, [[28.1, 30.6], [31.3, 33.8]], [[28.1, 30.5, 3.4], [31.3, 33.7, 3.4]]); block(s, 33.9, 38.4, 0, 4, [35.6, 37.2], [[34.3, 38.0, 3.75]]);
  // the north end, set back, with a stack of balconies
  s.body(s.box(-7.5, 0.05, 2.0, 16.2), -9, 15.5, 'brick', {0: [...R.slice(0, 4), 1.4].flatMap(y => [win(1.6, y), win(6.0, y), span(2.7, 4.9, y - 0.35, 2.1, {...dark, cols: 2})]), 2: yard(7.5, R.slice(0, 4)), 3: yard(14.2, R.slice(0, 4))}); s.body(s.box(-7.55, 0.05, 1.75, 16.2), 15.52, 15.8, 'greyBrick', {}, 'slate');
  for (const y of [1.0, ...R.slice(0, 4).map(v => v - 0.4)]) balcony(b, s.fr([-7.5, 2], [0, 2]), 2.45, 2.7, 1.2, y, {slab: 'concrete', slabT: 0.2, railH: 1.0, rail: 'greyBrick'});
  // the taller middle behind, with a ribbon of glass under its flat roof
  s.body([[0.1, 3.6], [38.3, 3.6], [38.3, 23.3], [26.6, 23.3], [24.9, 22.6], [24.9, 16.2], [0.1, 16.2]], -9, 19.85, 'brick', {0: Array.from({length: 9}, (_, i) => span(0.5 + i * 4.2, 4.2 + i * 4.2, 18.2, 1.25, {frame: 'stone', cols: 4})), 2: yard(12, R), 4: yard(7.4, R), 5: yard(24.8, R)}); s.body([[-0.1, 3.2], [38.5, 3.2], [38.5, 23.45], [26.5, 23.45], [24.7, 22.7], [24.7, 16.4], [-0.1, 16.4]], 19.87, 20.15, 'greyBrick', {}, 'slate');
  // the court between the two street fronts
  s.body(s.box(38.3, 44.3, 6.7, 22), -9, 17.3, 'brick', {0: R.slice(0, 4).flatMap(y => [span(0.6, 2.6, y - 0.3, 2.1, {...dark, cols: 2}), span(3.3, 5.3, y - 0.3, 2.1, {...dark, cols: 2})]).concat([span(0.6, 5.3, 0.1, 3.1, {...dark, cols: 4, bars: [2.3], shop: true})])});
  // the south-west corner: street, square and the taller east end
  const w2 = streetLine(b, w0(-2132.5, 486.5), w0(-2131.2, 473.0)), z = streetLine(b, w0(-2131.2, 473.0), w0(-2105.6, 475.4)), e = streetLine(b, w0(-2104.4, 477.1), w0(-2109.3, 506.8));
  block(w2, 0, 6.3, 0, 4, [2.6, 5.3], [[1.0, 4.3, 3.2]]); loggias(w2, 6.3, 9.0, 0, 4, [[6.5, 8.8]], [[5.9, 9.4, 3.6]].map(() => [6.45, 8.85, 3.4])); block(w2, 9.0, 13.55, 0, 4, [10.3, 12.4], [[9.8, 13.0, 3.3]], 6.7, {line: z, ts: [2.6, 4.3], as: [[0.5, 6.3, 3.95]]});
  block(z, 6.7, 10.2, 0, 4, [8.4], [[7.1, 9.5, 3.5]]); loggias(z, 10.2, 16.4, 0, 4, [[10.4, 16.2]], [[10.4, 13.1, 3.7], [13.5, 16.2, 3.7]]); block(z, 16.4, 19.7, 0, 4, [18.3], [[17.2, 19.3, 3.4]]); block(z, 19.7, 25.7, 0, 5, [21.9, 23.6], [[20.3, 25.2, 3.95]], 1.9);
  block(e, 0, 2.6, 0, 5, [1.5], [[0.4, 2.3, 3.0]]); loggias(e, 2.6, 5.0, 0, 5, [[2.75, 4.85]], [[2.8, 4.8, 3.2]]); block(e, 5.0, 11.4, 0, 5, [5.9, 8.4, 9.9], [[5.4, 7.6, 3.1], [8.1, 10.7, 3.1]]);
  e.body(e.box(11.4, 18.4, 0, 6), -9, 19.9, 'stone', {0: [...R, 18.2].flatMap((y, i) => i === 5 ? [span(0.2, 6.8, y, 1.3, {frame: 'stone', cols: 6})] : [span(0.2, 2.2, y - 0.1, 1.9, {frame: 'stone', cols: 2, bars: [0.6]}), span(2.5, 4.5, y - 0.4, 2.2, {...dark, cols: 2}), span(4.8, 6.8, y - 0.1, 1.9, {frame: 'stone', cols: 2, bars: [0.6]})]).concat(arches([[0.6, 6.4, 3.9]], 0))}); { const G = e.fr([11.4, 0], [18.4, 0]); archHead(b, G, 3.5, 5.8, 3.93, 1.88, 'stone', 0.006); for (const y of R.slice(0, 5)) balcony(b, G, 2.45, 2.1, 0.3, y - 0.42, {slab: 'concrete', slabT: 0.12, railH: 1.0, rail: 'greyBrick'}); }
  block(e, 18.4, 30.0, 0, 5, [19.8, 21.3, 23.9, 25.4, 28.2], [[19.0, 21.6, 3.2], [22.4, 25.2, 3.4], [26, 29.2, 3.4]], 5, undefined, false);
  // the body behind those fronts
  s.body([[44.4, 4.5], [56, 4.5], [56, 13], [44.4, 13]], -9, 17.2, 'brick'); s.body([[44.3, 12], [55.8, 12], [55.8, 22.2], [33.6, 20.8], [33.6, 12]], -9, 20.0, 'brick', {4: [span(1, 7.5, 18.0, 1.4, {frame: 'stone', cols: 5})]}); s.body(s.box(26, 34, 19, 23.2), -9, 19.7, 'brick', {3: yard(4.8, R)});
}

export function buildAntonies1954(tools: BuildingTools) {
  const b = up(tools, -0.21, 0), O: P2 = [-2161.415, 579.182], w0 = (p: number, q: number): P2 => [p - O[0], q - O[1]];
  const P: P2[] = [w0(-2158.1, 570.7), w0(-2155.0, 580.5), w0(-2152.4, 580.7), w0(-2153.8, 599.8), w0(-2165.9, 604.1), w0(-2168.8, 576.5)], EAVE = 15.45, RIDGE = 18.95;
  const s = streetLine(b, P[2], P[3]), q = streetLine(b, P[0], P[1]), sq = {frame: 'stone', edge: 0.09, sill: 'stone'} as const;
  const at = streetLine(b, [0, 0], [1, 0]), row = Array.from({length: 10}, (_, i) => 1.0 + i * 1.83);
  // both fronts: small windows over tall ones, large panes to the street, gates to the little square
  at.body(P.map(([x, y]): P2 => [x, y]), -9, EAVE, 'brick', {
    0: [0.95, 3.05, 5.4, 7.7].flatMap(t => [span(t - 0.68, t + 0.68, 12.3, 1.55, {...sq, cols: 2, bars: [0.75]}), span(t - 0.68, t + 0.68, 6.75, 3.85, {...sq, cols: 2, bars: [2.4]})]).concat([span(2.2, 5.8, 0.75, 4.75, {frame: 'greyBrick', cols: 3, bars: [2.85], depth: 0.4}), span(0.4, 1.25, 0.75, 2.35, {frame: 'greyBrick', back: 'greyBrick'})]),
    2: row.flatMap(t => [span(t - 0.64, t + 0.64, 12.05, 1.65, {...sq, cols: 2, bars: [0.85]}), span(t - 0.64, t + 0.64, 7.45, 3.05, {...sq, cols: 2, bars: [1.5]})]).concat([[3.2, 6.5], [8.3, 11.6], [13.2, 16.5]].map(([a, z]) => span(a, z, 2.5, 3.6, {frame: 'stone', cols: 3, bars: [0.9, 1.8, 2.7], edge: 0.12, bar: 0.09, sill: 'stone'})), [span(0.45, 1.5, 0.75, 2.6, {frame: 'red', back: 'red'}), span(0.6, 1.6, 4.95, 1.05, sq)]),
    4: yard(27.6, [1.9, 4.9, 7.9, 12.0])});
  for (const [F, l] of [[s.F, 19.1], [q.F, 10.2]] as const) { slab(b, F.f, l / 2, 14.4, l - 0.04, 0.14, 0.09, 'brick', -0.01); slab(b, F.f, l / 2, 14.18, l - 0.04, 0.1, 0.05, 'sandstone', -0.01); slab(b, F.f, l / 2, EAVE - 0.12, l + 0.1, 0.2, 0.3, 'greyBrick', -0.1); }
  for (const t of [0.95, 3.05, 5.4, 7.7]) balcony(b, q.F, t - 0.8, 1.6, 0.35, 6.75, {slab: 'greyBrick', slabT: 0.22, railH: 0.95, rail: 'stone'});
  for (const [t, y] of [[0.8, 4.95], [7.7, 4.95]]) { extrude(b, q.P, disc(t, y, 0.56, 12), 'v', -0.06, 0.05, 'stone'); extrude(b, q.P, disc(t, y, 0.44, 12), 'v', -0.11, 0.05, 'blue'); }
  extrude(b, q.P, [[2.3, 0.75], [5.7, 0.75], [5.7, 3.4], [2.3, 3.4]], 'v', 0.12, 0.34, 'greyBrick'); for (const t of [0.24, 1.71]) slab(b, s.F.f, t, 0.7, 0.36, 3.0, 0.09, 'sandstone', -0.01); slab(b, s.F.f, 0.98, 3.38, 1.85, 0.4, 0.09, 'sandstone', -0.01);
  // two hipped roofs that run into each other
  const hip = (foot: P2[], top: P2[]) => solid(b, foot.map(([x, y]): [number, number, number] => [x, EAVE - 0.02, -y]), top.map(([x, y]): [number, number, number] => [x, RIDGE, -y]), 'slate');
  hip([P[2], P[3], P[4], w0(-2168.4, 580.6)], [w0(-2159.5, 586.4), w0(-2160.0, 602.0), w0(-2160.9, 602.3), w0(-2161.3, 586.4)]);
  hip([P[0], P[1], w0(-2154.6, 586), w0(-2167.8, 586), P[5]], [w0(-2160.6, 577.6), w0(-2159.9, 582), w0(-2159.6, 586), w0(-2161.2, 586), w0(-2161.9, 578.2)]);
  const dormer = (g: Line, t: number, v: number) => { g.body(g.box(t - 0.5, t + 0.5, v, v + 2.2), EAVE, 17.15, 'stone', {0: [span(0.17, 0.83, 16.05, 0.92, {frame: 'stone', cols: 2, edge: 0.06})]}); extrude(b, g.P, [[t - 0.7, 17.1], [t + 0.7, 17.1], [t, 17.65]], 'v', v - 0.15, v + 2.6, 'stone'); };
  for (const t of [2.5, 5.5, 8.5, 11.5, 14.5]) dormer(s, t, 1.0); for (const t of [2.1, 4.5]) dormer(q, t, 1.2); q.body(q.box(0.6, 1.4, 1.6, 2.6), EAVE, 18.2, 'brick', {}, 'slate');
}
