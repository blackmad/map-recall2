/**
 * NARVA-EILAND, the two north-eastern rows (BAG pand 0363100012252366, 2021, 105 homes): David, 2026-12-23, standing in the inner
 * street, "why no windows?". One pand, two rows 107 m long: the north-west row is 15 m deep, the south-east row 13.2 m, an inner
 * street of 16.8 m between them. Sixteen house designs a row, set in the order of the photos; both rows end over the open water
 * in five storeys of glass behind slabs that wrap the corner, and on the Narva-eiland road in a plain brick gable end.
 * Fronts read off straightened Gemeente Amsterdam panoramas (2024-2025, CC BY 4.0): the quay front, both faces of the inner
 * street, both gable ends, the water ends from 2021. The south-east quay front has only its first 15 m on a photo; the rest takes
 * the order of the inner street, as the houses run through. Set-backs and lengths 3DBAG and the aerial photo.
 */
import type {BuildingTools} from './cultural-builders';
import type {Col, P2} from './modern-front-kit';
import {planFrame} from './modern-front-kit';
import {beginParts, buildMass, buildRow, box, endParts, grid, mirror, placer, rail, type Design, type House, type Item} from './newbuild-kit';
import {arched, dots, LOW, pent, portal, stack, UP, whiteBands, wide, windows, type Kind, type Plot} from './narva-types';
import source from './narva-252366-footprints.json';

const U: P2 = [-0.761884, -0.647713], V: P2 = [0.647713, -0.761884], O: P2 = [-150.56, 15.06];
type Row0 = {off: number; D: number; f: number; r: number; quayFront: boolean};
const NW: Row0 = {off: 0, D: 15, f: 4, r: 2.3, quayFront: true}, SE: Row0 = {off: 31.8, D: 13.2, f: 1.25, r: 4, quayFront: false};
const loc = (r: Row0, t: number, d: number): P2 => [O[0] + U[0] * t + V[0] * (d + r.off), O[1] + U[1] * t + V[1] * (d + r.off)];
const BAR: Item['guard'] = ['bars', 'bronze', 0.95], PAN: Item['guard'] = ['solid', 'bronze', 0.95];
const slabSide = (k: Kind, w: number, cols: [number, number][]): Design => ({...stack(k, 'greyBrick', w, [], [], {}), items: [...[[0.12, 2.5] as [number, number], ...UP].flatMap(y => cols.map(([t, ww]): Item => ({t, w: ww, y, cols: 4, bars: [0.3]}))), ...(k === 'street' ? [] : grid(cols, [[-1.45, -0.55]], {cols: 3}))]});

/** The north-west row, from the open water: t as on the quay. */
const NW_PLOTS: Plot[] = [
  {w: 10.1, wall: 'greyBrick', face: k => slabSide(k, 10.1, [[3.05, 3.9], [7.55, 3.5]])},
  {w: 5.7, top: 13.3, wall: 'pink', pentWall: 'stone', face: k => portal(k, 'pink', 5.7)},
  {w: 3.8, wall: 'ochre', face: k => windows(k, 'ochre', 3.8, [[1.05, 1.15], [2.75, 1.15]], {rows: LOW, piers: false})},
  {w: 3.9, wall: 'greyBrick', face: k => windows(k, 'greyBrick', 3.9, [[1.1, 1.05], [2.8, 1.05]], {guard: BAR})},
  {w: 4, wall: 'pink', face: k => windows(k, 'pink', 4, [[1.15, 1.2], [2.8, 1.2]], {guard: ['glass', 'bronze', 0.9]})},
  {w: 8.3, top: 13, wall: 'brick', face: k => whiteBands(k, 'brick', 8.3, [[1.25, 1.2], [3.2, 1.2], [5.1, 1.2], [7.05, 1.2]], 13)},
  {w: 3.9, top: 13.3, wall: 'greyBrick', pentWall: 'stone', face: k => portal(k, 'greyBrick', 3.9)},
  {w: 4, wall: 'greyBrick', face: k => wide(k, 'greyBrick', 4, 3)},
  {w: 15.2, top: 12.8, wall: 'brick', face: k => stack(k, 'brick', 15.2, [[1.1, 1.05], [2.8, 1.05], [4.55, 1.05], [10.75, 1.05], [12.45, 1.05], [14.15, 1.05]], [[7.65, 3.8]], {guard: BAR, piers: true})},
  {w: 3.7, wall: 'brick', face: k => windows(k, 'brick', 3.7, [[1.1, 0.95], [2.6, 0.95]], {rows: LOW, panes: 2})},
  {w: 3.9, top: 13.2, wall: 'greyBrick', pentWall: 'greyBrick', face: k => arched(k, 3.9, 13.2)},
  {w: 3.8, top: 13, wall: 'red', face: k => whiteBands(k, 'red', 3.8, [[1.15, 1.1], [2.65, 1.1]], 13)},
  {w: 7.7, wall: 'greyBrick', face: k => windows(k, 'greyBrick', 7.7, [[1.1, 1.3], [2.93, 1.3], [4.77, 1.3], [6.6, 1.3]], {guard: k === 'street' ? PAN : BAR})},
  {w: 4.3, wall: 'brick', face: k => windows(k, 'brick', 4.3, [[1.35, 0.95], [2.95, 0.95]], {guard: BAR, piers: true})},
  {w: 3.2, top: 13.3, wall: 'red', pentWall: 'stone', face: k => portal(k, 'red', 3.2)},
];
const P0 = 9.7, P1 = 5.5, WIDE = {whiteFrame: true, rows: LOW, bars: [0.28]};
NW_PLOTS.push({w: P0, wall: 'pink', face: k => k === 'quay' ? stack(k, 'pink', P0, [[1.55, 1.7], [4.15, 1.7]], [[7.45, 3.2]], WIDE) : mirror(stack('street', 'pink', P0, [[1.3, 1.7], [8.2, 1.7], [6, 1]], [[3.3, 3.3]], WIDE), P0)});

/** The south-east row, from the open water: t as on the inner street. */
const SE_PLOTS: Plot[] = [
  {w: 9.9, wall: 'greyBrick', face: k => slabSide(k, 9.9, [[2.9, 3.6], [7.2, 3.6]])},
  {w: 6.4, wall: 'pink', pentWall: 'pink', face: k => ({...wide(k, 'pink', 6.4, 3), items: wide(k, 'pink', 6.4, 3).items?.map(i => i.y[0] > 3 ? {...i, t: 4.5, sill: [0.2, 0.08, 'stone'] as [number, number, Col]} : i)})},
  {w: 4.9, top: 13.3, wall: 'greyBrick', pentWall: 'stone', face: k => portal(k, 'greyBrick', 4.9, {flip: true})},
  {w: 8.2, wall: 'pink', face: k => windows(k, 'pink', 8.2, [[1.2, 1.1], [3.15, 1.1], [5.1, 1.1], [7.05, 1.1]], {guard: BAR})},
  {w: 3.8, top: 13, wall: 'brick', face: k => whiteBands(k, 'brick', 3.8, [[1.15, 1.1], [2.65, 1.1]], 13)},
  {w: 4.6, top: 13.2, wall: 'greyBrick', pentWall: 'greyBrick', face: k => arched(k, 4.6, 13.2)},
  {w: 19.1, top: 12.8, wall: 'red', face: k => stack(k, 'red', 19.1, [[2.9, 1.8], [5.7, 1.8], [13.2, 1.8], [16, 1.8]], [[9.45, 4.1]], {guard: ['solid', 'bronze', 1], back: 'red', rail: 'solid'})},
  {w: 3.2, top: 13, wall: 'brick', face: k => whiteBands(k, 'brick', 3.2, [[0.95, 0.95], [2.25, 0.95]], 13)},
  {w: 4.1, top: 13.3, wall: 'ochre', pentWall: 'ochre', face: k => portal(k, 'ochre', 4.1, {flip: true})},
  {w: 8.6, wall: 'blue', face: k => ({...stack(k, 'blue', 8.6, [], [[2.3, 2.9], [6.3, 2.9]], {back: 'blue', railC: 'stone'}), ...(k === 'street' ? {items: [...UP.flatMap(y => [2.3, 6.3].map((t): Item => ({t, w: 2.9, y, kind: 'loggia', deep: 0.7, c: 'blue', rail: 'glass', railC: 'stone', railH: 0.95}))), {t: 1.6, w: 1.3, y: [0.12, 2.6]}, {t: 3.2, w: 1.05, y: [0.08, 2.6], kind: 'door'}, {t: 5.6, w: 1.3, y: [0.12, 2.6]}, {t: 7.2, w: 1.05, y: [0.08, 2.6], kind: 'door'}] as Item[]} : {})})},
  {w: 4, wall: 'red', face: k => windows(k, 'red', 4, [[1.15, 0.95], [2.85, 0.95]], {guard: BAR, piers: true})},
  {w: 4.1, wall: 'brick', face: k => windows(k, 'brick', 4.1, [[1.15, 1.2], [2.9, 1.2]], {guard: PAN})},
  {w: 2.8, wall: 'greyBrick', face: k => windows(k, 'greyBrick', 2.8, [[0.8, 0.9], [2.05, 0.9]], {rows: LOW, panes: 2})},
];
const Q0 = 11.4, Q1 = 5.5;
const QC: [number, number][] = [[1.3, 1.2], [2.95, 1.2], [4.6, 1.2]];
SE_PLOTS.push({w: Q0, top: 13.3, wall: 'brick', face: k => { const d = stack(k, 'brick', Q0, QC, [[8.25, 4.4]], {white: 13.3, back: 'stone', rows: UP}); return {...d, zones: [[2.52, 3.28, 'bronze']], extra: d.extra}; }});

/** Low rows of tall windows joined two storeys high on the gable end and the corner of the white-banded house. */
const T4: [number, number] = [12.55, 14.95];
const joined = (cols: [number, number][], four: boolean): Item[] => [...grid(cols, [...UP.slice(1), ...(four ? [T4] : [])], {cols: 1, bars: [0.3], surround: [0.13, 0.05, 'stone']}),
  ...cols.flatMap(([t, w]): Item[] => [{t, w, y: [0.35, 2.75], cols: 1, bars: [0.3]}, {t, w, y: [2.77, 3.36], kind: 'panel', c: 'bronze'}, {t, w, y: [3.38, 5.75], cols: 1, bars: [0.3]}])];
const joinedBand = (cols: [number, number][]): NonNullable<Design['boxes']> => cols.flatMap(([t, w]) => [[t - w / 2 - 0.13, t - w / 2, 0.22, 5.88, 0.05, 'stone'], [t + w / 2, t + w / 2 + 0.13, 0.22, 5.88, 0.05, 'stone'], [t - w / 2, t + w / 2, 5.75, 5.88, 0.05, 'stone'], [t - w / 2, t + w / 2, 0.22, 0.35, 0.05, 'stone']] as NonNullable<Design['boxes']>);

/** How far the street walls run on under the floor: the inner street lies lower than the road. */
const SINK = 0.7;
const G = planFrame([0, 0], [1, 0], [0, 1]);
export function buildNarva252366(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor);
  for (const [R, plots] of [[NW, NW_PLOTS], [SE, SE_PLOTS]] as [Row0, Plot[]][]) {
    const L0 = 6.5, W = plots.reduce((m, p) => m + p.w, 0), end = L0 + W, T = 107.2;
    buildRow(b, at, {front: [loc(R, L0, 0), loc(R, end, 0)], rear: [loc(R, L0, R.D), loc(R, end, R.D)], left: 'plain', right: 'none', foot: 0, sink: SINK, ...(R.quayFront ? {frontFoot: -2.1} : {rearFoot: -2.1}),
      houses: plots.map((p, i): House => { const top = p.top ?? 12.6; return {w: p.w, top, front: p.face(R.quayFront ? 'quay' : 'street'), rear: mirror(p.face(R.quayFront ? 'street' : 'quay'), p.w), pent: pent(R.f, R.r, top, p.pentWall ?? p.wall, i === 0 ? {glazed: 0.85} : {})}; })});
    // the end on the road, five storeys to the quay and four along the inner street
    beginParts();
    const w = T - end, i0 = R.quayFront ? 0 : 1.25, i1 = R.quayFront ? 12.1 : R.D, wall: Col = R.quayFront ? 'pink' : 'brick', low = R.quayFront ? 13.4 : 13.35, bas = grid([[1.5, 1.55], [4, 1.55]], [[-1.45, -0.55]], {frame: 'white', cols: 2});
    const rows4: [number, number][] = [[0.12, 2.5], ...LOW, [12.45, 14.4]], tri: [number, number][] = [[0.95, 1.2], [2.6, 1.2], [4.25, 1.2]], duo: [number, number][] = [[1.4, 1.7], [4, 1.7]];
    const pinkD = (cols: [number, number][], four: boolean, more: Item[] = []): Design => ({wall, floors: [0], cols: [], frame: 'white', coping: [0.24, 0.08, 'bronze'], items: [...grid(cols, four ? rows4 : rows4.slice(0, 4), {bars: [0.32], cols: cols[0][1] > 1.2 ? 2 : 1}), ...more]});
    const bandD = (cols: [number, number][], four: boolean, more: Item[] = []): Design => ({wall, floors: [0], cols: [], frame: 'frame', items: [...joined(cols, four), ...more], boxes: joinedBand(cols), extra: dots(four ? 16.05 : low)});
    if (R.quayFront) {
      buildMass(b, at, {ring: [loc(R, end, i0), loc(R, T, i0), loc(R, T, i1), loc(R, end, i1)], y0: -2.1, top: 16.05, c: wall, walls: [pinkD(duo, true, bas), {d: pinkD([[2.1, 0.95], [4.6, 0.95], [7.3, 0.95], [10.2, 0.95]], true), from: 0}, {d: 'plain', from: low - 0.02}, {d: 'plain', from: 12.55}]});
      buildMass(b, at, {ring: [loc(R, end, i1), loc(R, T, i1), loc(R, T, R.D), loc(R, end, R.D)], top: low, sink: SINK, c: wall, walls: ['none', pinkD([[0.55, 0.95]], false), pinkD(duo.map(([t, ww]) => [w - t, ww]), false), {d: 'plain', from: 12.55}]});
    } else {
      buildMass(b, at, {ring: [loc(R, end, i0), loc(R, T, i0), loc(R, T, i1), loc(R, end, i1)], y0: -2.1, top: 16.05, c: wall, walls: [{d: 'plain', from: low - 0.02}, {d: bandD([[0.95, 0.9], [4, 0.9], [5.4, 0.9], [8.6, 0.9], [10, 0.9]], true), from: 0}, bandD(tri.map(([t, ww]) => [w - t, ww]), true, bas), {d: 'plain', from: 12.55}]});
      buildMass(b, at, {ring: [loc(R, end, 0), loc(R, T, 0), loc(R, T, i0), loc(R, end, i0)], top: low, sink: SINK, c: wall, walls: [bandD(tri, false), bandD([[0.62, 0.9]], false), 'none', {d: 'plain', from: 12.55}]});
    }
    // the end over the water: a glass core behind slabs with glass rails
    const D = R.D, floors = [0.1, 3.1, 6.1, 9.1, 12.1], ring = (t0: number, c: number, t1: number, e: number, q = e): P2[] => [loc(R, t0 + c, e), loc(R, t1, e), loc(R, t1, D - q), loc(R, t0 + c, D - q), loc(R, t0, D - q - c), loc(R, t0, e + c)];
    buildMass(b, at, {ring: [loc(R, 0.05, 0.05), loc(R, 6.5, 0.05), loc(R, 6.5, D - 0.05), loc(R, 0.05, D - 0.05)], y0: -2.1, top: 0.1, c: 'greyBrick', walls: ['plain', 'none', 'plain', 'plain'], roof: 'concrete'});
    const glass = (l: number, top: number, y0: number, w0 = 1.45): Design => { const n = Math.max(1, Math.round(l / w0)); return {wall: 'bronze', floors: [0], cols: [], frame: 'frame', edge: 0.06, items: Array.from({length: n}, (_, k) => ({t: l * (k + 0.5) / n, w: l / n - 0.1, y: [y0 + 0.06, top - 0.1] as [number, number], cols: 1}))}; };
    floors.forEach((y, k) => {
      const last = k === 4, y1 = last ? 15.55 : floors[k + 1] - 0.48, r = ring(1.9, 2, 6.5, last ? 2.2 : 1.7, last ? 2.2 : R.quayFront ? 1.7 : 2.1), len = (i: number) => Math.hypot(r[(i + 1) % 6][0] - r[i][0], r[(i + 1) % 6][1] - r[i][1]);
      buildMass(b, at, {ring: r, y0: y, top: y1, c: 'greyBrick', walls: r.map((_, i) => i === 1 ? (last ? 'plain' : 'none') : glass(len(i), y1, y))});
      const slab = (t0: number, t1: number, e: number, a: number, z: number) => buildMass(b, at, {ring: [loc(R, t0, e), loc(R, t1, e), loc(R, t1, D - e), loc(R, t0, D - e)], y0: a, top: z, c: 'greyBrick', walls: ['plain', 'plain', 'plain', 'plain'], roof: 'concrete', soffit: 'concrete'});
      if (k) slab(-0.25, 6.48, -0.12, y - 0.48, y);
      if (last) slab(0.3, 9, 0.6, 15.55, 16.1);
      const c = [loc(R, 0, 0), loc(R, 6.4, 0), loc(R, 6.4, D), loc(R, 0, D)].map(at) as P2[];
      if (k) for (const [p, q] of [[0, 1], [2, 3], [3, 0]]) { const F = G.fr(c[p], c[q]); rail(b, F, 0, F.len, y - 0.1, -0.02, 'glass', 'bronze', false, 1.1); }
      if (!last) for (const d of [0.5, D - 0.5]) box(b, G.fr(at(loc(R, 2.1, d - 0.12)), at(loc(R, 2.35, d - 0.12))), 0, 0.25, y, y1, -0.25, 0, 'bronze');
    });
    endParts(b);
  }
}
