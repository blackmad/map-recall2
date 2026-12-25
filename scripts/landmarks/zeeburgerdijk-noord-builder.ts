/**
 * Eight plain buildings on the Zeeburgerdijk between the Panamalaan and the workshops, each one table in plain-front-kit.ts:
 *  - woningen: the brick homes of 1978-1982 on the south side (panden 0363100012092612, 0363100012105367, 0363100012100172);
 *  - blauwehuis: the workshop in blue-white sheets lettered VERANDERS with Het Blauwe Huis (0363100012163486) and the contractor's
 *    workshop beside it (0363100012093719);
 *  - topgevel: the brick workshop of 1915 with its gabled head house (0363100012098110, 0363100012149325);
 *  - dakwoningen: the homes of 1972 under one steep tiled roof (0363100012096397).
 *
 * Plan and roof heights: BAG and 3DBAG. Fronts laid flat with front-photo.ts on city panoramas (CC BY 4.0) of December 2018, December
 * 2019 and February 2021. Heights in the tables are the photo grid's; `sunk` takes off the step from the survey's ground to the pavement.
 * Sides against a neighbour are plain; back walls get plain windows, since no street sees them.
 */
import type {BuildingTools} from './cultural-builders';
import {wallLetters} from './houthavens-shell';
import {face, flushFaces, opening, resetFaces, slab, type P2} from './modern-front-kit';
import {solid} from './timber-front-kit';
import {each, frontFrame, pitched, plain, row, sunk, type Light} from './plain-front-kit';

const at = (dx: number, dz: number) => ([x, z]: P2): P2 => [x + dx, z + dz];

export function buildZeeburgerdijkWoningen(tools: BuildingTools) {
  const b = sunk(tools, 0.7), two: Omit<Light, 't' | 'y'> = {w: 1.28, h: 1.55, at: [0.8], sill: 'stone'}, FLOORS = [4.18, 6.95, 9.75];
  const stairs = (t: number): Light[] => [2.65, 5.5, 8.35].map(y => ({t, y, w: 0.58, h: 1.55, bars: [1.05]}));
  const entry = (t: number, w: number): Light => ({t, y: 0.72, w, h: 2.2, cols: 2, frame: 'bronze', depth: 0.7, back: 'dark'});
  const roof = {kind: 'flat', edge: 'sandstone', edgeH: 0.26} as const, base = {depth: 12.3, top: 12.1, wall: 'brick', roofing: 'slate', roof} as const;
  // the stair strips stand 0.3 m proud, end lower and lean back under a short tiled slope
  const strip = (a: P2, c: P2, t0: number, t1: number, x: number) => {
    const {G} = frontFrame(a, c);
    resetFaces();
    const q: P2[] = [[t0, -0.3], [t1, -0.3], [t1, 0.02], [t0, 0.02]], f = q.map((p, i) => face(G.fr(p, q[(i + 1) % 4]), 0, 10.4, 'brick'))[0];
    for (const l of stairs(x)) opening(b, f, x - t0, l.y, l.w, l.h, {depth: 0.13, frame: 'frame', edge: 0.08, bars: l.bars, bar: 0.07});
    flushFaces(b); G.capUp(b, q, 10.4, 'slate'); G.capDown(b, q, 0, 'brick');
    slab(b, f.f, (t1 - t0) / 2, 10.36, t1 - t0 + 0.1, 0.38, 0.12, 'sandstone', -0.02);
  };
  const A: P2 = [13.45, -3.78], C: P2 = [-9.06, -3.73];
  plain(b, {...base, a: A, c: C, front: [...each([1.85, 3.58, 8.5, 11.8, 13.55, 16.55, 18.3], FLOORS, two), ...each([1.85, 3.58], [1.4], two), entry(8.65, 2.2), entry(16.35, 2.3), entry(18.6, 1.3),
    ...each([11.8, 13.5], [1.5], {w: 0.4, h: 1.4})], back: [...row(2, 3.1, 7, [1.4, ...FLOORS], two)],
  slabs: [[8.75, 2.95, 2.9, 0.3, 0.25, 'stone'], [17.4, 2.95, 4.7, 0.3, 0.25, 'stone'], ...[7.45, 10.05, 15.1, 19.55].map(t => [t, 2.5, 0.28, 0.46, 0.25, 'stone'] as [number, number, number, number, number, 'stone'])], pipes: [[4.55, 'concrete'], [15.0, 'concrete']]});
  strip(A, C, 4.7, 7.4, 6.3); strip(A, C, 19.6, 22.45, 21.0);
  const P = at(68.254, 2.897), A2 = P([5.42, -8.88]), C2 = P([-9.66, -8.84]);
  plain(b, {...base, depth: 19.4, a: A2, c: C2, front: [...each([1.85, 3.6, 6.85, 11.85, 13.6], FLOORS, two), ...each([11.85, 13.6], [1.4], two), entry(6.65, 2.2), ...each([1.95, 3.7], [1.5], {w: 0.4, h: 1.4})], back: row(2.5, 3.2, 4, [1.4, ...FLOORS], two),
    left: each([4, 9, 14], FLOORS, two),
    slabs: [[6.5, 2.92, 3.0, 0.3, 0.25, 'stone'], [5.2, 2.46, 0.28, 0.46, 0.25, 'stone'], [7.85, 2.46, 0.28, 0.46, 0.25, 'stone']], pipes: [[10.6, 'concrete']]});
  strip(A2, C2, 8.1, 10.3, 9.1);
  // the house of 1982 with paired balconies
  const Q = at(99.158, -1.148), big = {w: 2.4, h: 1.62, sill: 'stone'} as const;
  plain(b, {a: Q([6.85, -5.51]), c: Q([-8.5, -5.46]), depth: 11.2, top: 11.9, wall: 'greyBrick', roofing: 'slate', roof: {kind: 'flat', edge: 'stone', edgeH: 0.16},
    front: [...each([2.95], [4.15, 6.85, 9.6], {...big, at: [1.65]}), ...each([10.9], [4.1, 6.8, 9.55], {...big, at: [0.68]}),
      ...each([5.65, 8.2], [3.4, 6.25, 9.1], {w: 2.0, h: 2.1, cols: 3, depth: 0.5, frame: 'frame'}),
      {t: 3.8, y: 0.72, w: 0.95, h: 2.3, frame: 'frame', back: 'dark'}, {t: 5.55, y: 0.72, w: 1.9, h: 2.25, cols: 2, frame: 'frame'}, {t: 8.1, y: 1.45, w: 1.8, h: 1.3, cols: 5, frame: 'frame'}, {t: 11.0, y: 1.3, w: 2.4, h: 1.65, at: [0.6]}, {t: 1.9, y: 2.5, w: 0.5, h: 0.5}],
    back: row(2.4, 3.3, 4, [1.4, 4.15, 6.95, 9.7], big),
    slabs: [[2.95, 11.28, 2.75, 0.56, 0.08, 'sandstone'], [10.9, 11.28, 2.75, 0.56, 0.08, 'sandstone'], [6.95, 3.1, 0.24, 8.1, 0.95, 'greyBrick'], [7, 8.55, 13.6, 0.1, 0.05, 'sandstone']],
    balconies: [[4.55, 0], [7.1, 0]].flatMap(([t0]) => [3.35, 6.2, 9.05].map(y => ({t0, w: 2.25, d: 0.98, y, slab: 'concrete', rail: 'red'})))});
}

export function buildZeeburgerdijkBlauweHuis(tools: BuildingTools) {
  const b = sunk(tools, 0.75);
  const red: Omit<Light, 't' | 'y'> = {w: 4.6, h: 1.28, cols: 4, frame: 'red', edge: 0.12, bar: 0.1};
  const v = plain(b, {a: [-18.58, 13.12], c: [11.47, 13.06], depth: 20.2, top: 7.5, wall: 'ochre', roofing: 'slate', roof: {kind: 'flat', edge: 'concrete', edgeH: 0.18}, foot: {h: 3.85, c: 'bronze'},
    front: [{t: 1.3, y: 0.78, w: 2.0, h: 2.45, cols: 2, frame: 'red', back: 'red', edge: 0.08}, {...red, t: 7.35, y: 1.74}, {...red, t: 12.25, y: 1.74}, {...red, t: 17.15, y: 1.74},
      ...each([14.12, 15.45], [5.05], {w: 0.95, h: 1.5, edge: 0.12, sill: 'stone'}), {t: 27.25, y: 5.1, w: 4.75, h: 1.22, cols: 4, bar: 0.1, sill: 'stone'}, {t: 27.35, y: 0.78, w: 4.7, h: 2.4, cols: 5, depth: 0.9, frame: 'bronze', shop: true}],
    back: row(3, 4.7, 6, [2.2], {w: 3.2, h: 1.3, cols: 3}), slabs: [[27.45, 3.25, 5.0, 0.6, 0.28, 'sandstone']]});
  // the sheets' ribs, every 0.9 m between the openings, and the painted name
  for (let t = 0.9; t < 29.6; t += 0.95) if (!((t > 13.3 && t < 16.2) || (t > 24.6 && t < 29.8))) slab(b, v.F.f, t, 3.9, 0.07, 3.35, 0.045, 'ochre');
  wallLetters(b, v.F.f, 'VERANDERS', 1.25, 4.9, 1.02, 8.9, 'red', 0.05, 0.05, false);
  const P = at(25.64, 7.02);
  const w = plain(b, {a: P([-9.16, 6]), c: P([6.89, 5.96]), depth: 14, top: 7.8, wall: 'brick', roofing: 'slate', roof: {kind: 'flat', edge: 'stone', edgeH: 0.16},
    front: [{t: 5.9, y: 5.2, w: 10.25, h: 1.72, at: [0.55, 1.2, 1.75, 3.1, 3.7, 4.3, 4.85, 5.7, 6.9, 7.7, 8.3, 9.55], sill: 'stone'}, {t: 12.75, y: 5.2, w: 1.4, h: 1.72, sill: 'stone'},
      ...each([2.25, 5.5], [0.8], {shop: true, w: 2.9, h: 3.15, cols: 5, bars: [0.75, 1.35, 1.95, 2.55], frame: 'concrete'}), {t: 9.85, y: 1.4, w: 2.45, h: 2.0, sill: 'stone'}, {t: 12.6, y: 0.8, w: 1.4, h: 2.55, at: [0.95], bars: [2.0], frame: 'concrete'}],
    back: row(2, 3, 5, [1.6, 5.2], {w: 1.8, h: 1.5, cols: 2}), slabs: [[5.9, 6.98, 10.3, 0.72, 0.05, 'concrete'], [5.5, 4.25, 2.0, 0.62, 0.08, 'stone']]});
  wallLetters(b, w.F.f, 'baltus', 4.62, 4.4, 0.36, 1.75, 'red', 0.08, 0.04, false);
}

export function buildZeeburgerdijkTopgevel(tools: BuildingTools) {
  const b = sunk(tools, 0.75), tall: Omit<Light, 't' | 'y'> = {w: 1.06, h: 2.36, bars: [0.72, 1.56], edge: 0.1, bar: 0.09, sill: 'stone'}, dormer = (t: number) => ({t, w: 1.05, h: 1.4, y: 7.6, back: 0.4, c: 'sandstone' as const});
  // workshop: one long roof over two panden, hipped at the east end; the head house's gable stands before it
  const roof = {kind: 'pitched', ridge: 10.4, c: 'slate', over: 0.3, run: 3.6, gutter: 'sandstone'} as const;
  plain(b, {a: [-2.0, 14.06], c: [9.97, 13.9], depth: 16.6, top: 7.0, wall: 'brick', roofing: 'slate', roof, front: each([2.02, 3.37, 4.67, 6.02, 7.32, 8.67, 10.02, 11.32], [3.5], tall), back: row(1.6, 2.4, 5, [3.5], tall), dormers: [3.42, 7.3].map(dormer)});
  const P = at(23.609, 2.778);
  plain(b, {a: P([-13.64, 11.12]), c: P([5.85, 10.86]), depth: 16.6, top: 7.0, wall: 'brick', roofing: 'slate', roof: {...roof, hipR: 3.6}, front: [...each([0.7, 4.25, 5.55, 6.9, 8.2, 9.5, 13.0, 14.3, 15.65, 17.0], [3.6], tall)], right: each([3, 5, 7, 11, 13], [3.6], tall), back: row(1.6, 2.4, 7, [3.6], tall),
    dormers: [0, 3.6, 7.4, 11.15, 14.9].map(dormer), pipes: [[11.6, 'sandstone']]});
  const head = plain(b, {a: [-9.48, 14.2], c: [-1.95, 14.1], depth: 16.9, top: 8.0, wall: 'brick', roofing: 'slate', roof: {kind: 'pitched', ridge: 10.95, c: 'slate', over: 0.3, across: true},
    front: [...each([1.62, 3.55, 5.5], [5.42], {w: 1.06, h: 1.98, bars: [1.35], edge: 0.1, sill: 'stone'}), ...each([1.62, 3.55, 5.5], [1.85], {w: 1.06, h: 2.1, bars: [1.45], edge: 0.1, sill: 'stone'})], left: each([3, 6, 9, 12, 15], [2, 5.4], {w: 1.06, h: 1.9, bars: [1.3], edge: 0.1}), back: each([2, 5.5], [2, 5.4], {w: 1.06, h: 1.9, bars: [1.3]}),
    slabs: [[3.75, 4.35, 7.4, 0.12, 0.05, 'stone']], pipes: [[7.35, 'sandstone']]});
  // attic light in the gable and its cream verge boards
  slab(b, head.F.f, 3.45, 8.72, 0.86, 1.1, 0.06, 'sandstone', 0.0); slab(b, head.F.f, 3.45, 8.82, 0.62, 0.9, 0.05, 'glass', 0.04);
  for (const s of [-1, 1]) {
    const at3 = (t: number, y: number, v: number): [number, number, number] => { const p = head.G.A(t, v); return [p[0], y, p[1]]; }, foot = 3.77 + s * 4.15, side = (v: number) => [at3(foot, 7.52, v), at3(3.77, 10.8, v), at3(3.77, 11.18, v), at3(foot, 7.9, v)];
    solid(b, side(-0.4), side(-0.06), 'sandstone');
  }
}

export function buildZeeburgerdijkDakwoningen(tools: BuildingTools) {
  const b = sunk(tools, 0.75);
  // homes under the steep tiled roof: a storey of balconies and wide windows let into the slope
  const a: P2 = [-9.22, 12.18], c: P2 = [10.79, 12.12], small = {w: 0.82, h: 1.45, sill: 'stone'} as const;
  const h = plain(b, {a, c, depth: 9.1, top: 7.0, wall: 'greyBrick', roofing: 'slate',
    front: [...each([3.5, 4.72, 7.0, 8.25, 10.0, 11.2, 13.6, 14.85], [1.55], small), ...each([4.15, 7.5, 10.5, 14.1, 17.7], [4.52], {w: 0.78, h: 1.1, sill: 'stone'}), {t: 1.25, y: 0.78, w: 1.0, h: 2.25, frame: 'frame', back: 'blue'}, {t: 17.85, y: 0.78, w: 2.9, h: 2.1, cols: 4, frame: 'frame', depth: 0.3}],
    back: row(2, 3, 6, [4.5], small), left: each([2.5, 6], [1.55, 4.5], small),
    slabs: [[17.95, 3.0, 4.0, 0.42, 0.16, 'sandstone'], [16.15, 0.7, 0.5, 2.35, 0.16, 'sandstone'], [19.65, 0.7, 0.55, 2.35, 0.16, 'sandstone']], pipes: [[2.1, 'sandstone'], [12.05, 'sandstone']]});
  resetFaces();
  const q: P2[] = [[2.15, -0.06], [19.95, -0.06], [19.95, 4], [2.15, 4]], up = q.map((p, i) => face(h.G.fr(p, q[(i + 1) % 4]), 6.95, 9.6, 'sandstone'))[0], t = (x: number) => x - 2.15;
  for (const m of [4.0, 14.05]) opening(b, up, t(m), 7.1, 3.3, 2.1, {depth: 0.95, frame: 'frame', edge: 0.09, bar: 0.09, cols: 4});
  for (const [m, w2] of [[7.6, 3.3], [10.75, 2.4], [18.0, 3.6]]) opening(b, up, t(m), 7.25, w2, 1.75, {depth: 0.12, frame: 'frame', edge: 0.09, bar: 0.09, cols: w2 > 3 ? 3 : 2});
  flushFaces(b);
  h.G.capUp(b, q, 9.6, 'slate'); h.G.capDown(b, q, 6.95, 'sandstone');
  slab(b, up.f, 8.9, 9.5, 18.1, 0.3, 0.35, 'sandstone', -0.02);
  for (const [m, col] of [[4.0, 'concrete'], [14.05, 'green']] as const) { slab(b, up.f, t(m), 6.75, 3.75, 0.28, 0.95, 'concrete', -0.02); slab(b, up.f, t(m), 7.03, 3.65, 1.0, 0.06, col, 0.84); for (const s of [-1, 1]) slab(b, up.f, t(m) + s * 1.82, 7.03, 0.06, 1.0, 0.86, 'concrete', -0.02); }
  // the tiled roof: the slope beside the storey, the slope behind it, and the hipped top over both
  const pt = ([u, v]: P2, y: number): [number, number, number] => { const p = h.G.A(u, v); return [p[0], y, p[1]]; }, body = (lo: P2[], y0: number, hi: P2[], y1: number) => solid(b, lo.map(p => pt(p, y0)), hi.map(p => pt(p, y1)), 'copper');
  body([[-0.35, -0.35], [2.13, -0.35], [2.13, 9.45], [-0.35, 9.45]], 6.92, [[0.75, 1.25], [2.13, 1.25], [2.13, 7.9], [0.75, 7.9]], 9.55);
  body([[2.13, 4.02], [20, 4.02], [20, 9.45], [2.13, 9.45]], 6.92, [[2.13, 4.02], [20, 4.02], [20, 7.9], [2.13, 7.9]], 9.55);
  body([[0.75, 1.25], [20, 1.25], [20, 7.9], [0.75, 7.9]], 9.56, [[2.7, 4.55], [20, 4.55], [20, 4.6], [2.7, 4.6]], 16);
  for (const f of [h.F, h.left]) slab(b, f.f, f.len / 2, 6.78, f.len + 0.5, 0.2, 0.42, 'sandstone', -0.02);
  // solar panels on the slope are left out; low wing and the western wing behind
  h.G.prism(b, [[6.45, 9.15], [20, 9.15], [20, 19.5], [6.45, 19.5]], 0, 4.1, 'greyBrick', 'slate');
  const wing: [number, number, number, number] = [0.3, 6.4, 9.15, 19.9];
  h.G.prism(b, [[wing[0], wing[2]], [wing[1], wing[2]], [wing[1], wing[3]], [wing[0], wing[3]]], 0, 6.9, 'greyBrick', 'slate');
  pitched(b, h.G, wing, 6.9, {kind: 'pitched', ridge: 10.8, c: 'copper', over: 0.2, across: true}, 'greyBrick');
}
