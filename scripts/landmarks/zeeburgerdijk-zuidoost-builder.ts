/**
 * The east half of the Zeeburgerdijk's south side, and two buildings opposite, one builder per block:
 *  - zeeburgerdijk-1926: the grey-brown block of 1926 with a round corner, a white band over brown shop fronts and three white triangles
 *    (0363100012081365, 081366, 107948), and the school of 1914 with its new green top storey (236071).
 *  - zeeburgerdijk-1977-west/-oost: seven blocks of flats of 1977-1979, one design in two mirrored forms (102359, 095234, 106412, 120831 |
 *    147131, 103629, 125128).
 *  - zeeburgerdijk-2000: the flats of 2000 in grey concrete and dark brick, with a tower and a leaning brim pierced by round holes
 *    (103210, 121852, 138859, 142097).
 *  - zeeburgerdijk-106205: the cream block of 1926 with pointed stair windows and the wooden hall beside it (106205, 154823).
 *
 * Fronts: metre grid over city panoramas (CC BY 4.0) of 2021 and 2025, counted from 0.5 m under the pavement. Plan and roofs: BAG and
 * 3DBAG. Backs are plain. Graffiti and firms' names are left off.
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, slab, type Col, type P2} from './modern-front-kit';
import {box as rect, each, extrude, frontFrame, lidDormer, paint, pitched, plain, span, sunk, tier, type Light, type Plain} from './plain-front-kit';
import {piece, type Line} from './zeeburgerdijk-zuid-builder';

type Strip = NonNullable<Plain['slabs']>[number];
type Rail = Parameters<typeof paint>[1];

// ---- the block of 1926 and the school ----
export function buildZeeburgerdijk1926(tools: BuildingTools) {
  const b = sunk(tools, 0.55), low14 = sunk(tools, 0.98, -0.45), {G} = frontFrame([3.83, -1.98], [-52.27, -1.63]), sash = {w: 1.25, h: 1.65, cols: 3, bars: [0.95], edge: 0.1, sill: 'stone' as Col}, Y = [5.65, 8.7, 11.75], slits = {w: 0.5, h: 1.68, bars: [0.33, 0.66, 0.99, 1.32], edge: 0.08};
  // the round corner in three short sides, and the wall round it
  const D = 10.6, C: P2[] = [[2.2, 0], [2.2, D], [0.02, D], [0.02, 2.2], [0.3, 1.18], [1.18, 0.3]], side = each([2.2, 5.2], Y, sash), corner = Y.map((y): Light => ({t: 0.62, y: y - 0.3, w: 0.85, h: 1.45, cols: 2, bars: [0.8], edge: 0.08, sill: 'stone'}));
  const low: Record<number, Light[]> = {2: [{t: 3.4, y: 1.4, w: 2.4, h: 1.4, frame: 'bronze'}, {t: 6.6, y: 1.4, w: 2.0, h: 1.4, frame: 'bronze'}], 4: [{t: 0.62, y: 0.6, w: 0.95, h: 2.1, back: 'bronze', frame: 'bronze', depth: 0.4}]};
  tier(b, G, C, 0, 2.88, 'ochre', low); const cb = tier(b, G, C, 2.88, 4.02, 'stone'); tier(b, G, C, 4.02, 15.1, 'brick', {2: side, 4: corner});
  for (const [i, w] of [[2, 8.3], [3, 1.0], [4, 1.2], [5, 1.0]] as const) for (const y of [3.12, 3.34, 3.56]) slab(b, cb[i].f, w / 2, y, w * 0.86, 0.1, 0.05, 'greyBrick');
  const bays: [number, number, number, Light[]][] = [[2.21, 15.55, 15.45, each([4.1, 6.05, 8.0, 9.95, 11.9, 13.85], Y, sash)], [15.56, 20.2, 16.1, each([17.4, 18.45], Y, slits)], [20.21, 30.95, 15.7, each([21.0, 23.05, 25.0, 27.0], Y, sash)]];
  const shop: Partial<Light> = {frame: 'bronze', edge: 0.08}, door: Partial<Light> = {back: 'bronze', frame: 'ochre', depth: 0.25};
  const ground: Light[] = [span(4.0, 6.75, 1.42, 1.3, {...shop, cols: 2}), span(7.6, 10.3, 1.42, 1.3, {...shop, cols: 2}), span(10.9, 13.75, 1.42, 1.3, {...shop, cols: 2}), span(14.6, 15.4, 0.6, 2.15, door), span(17.0, 18.7, 0.6, 2.15, {...door, cols: 2}), span(20.95, 23.5, 1.42, 1.3, {...shop, cols: 2}), span(24.35, 27.0, 1.42, 1.3, {...shop, cols: 2}), span(27.7, 28.6, 0.6, 2.15, door), span(29.2, 30.1, 0.6, 2.15, door)];
  for (const [p, q, top, ls] of bays) {
    const w = q - p, on = (l: Light) => ({...l, t: l.t - p}), R: P2[] = [[p, 0], [q, 0], [q, D], [p, D]], back = each(Array.from({length: Math.floor(w / 2.6)}, (_, i) => 1.4 + i * 2.6), Y, {w: 1.3, h: 1.6, cols: 2}), hall = p > 15 && p < 16;
    tier(b, G, R, 0, 2.88, 'ochre', {0: ground.filter(l => l.t > p && l.t < q).map(on)});
    const m = tier(b, G, R, 2.88, 4.02, hall ? 'brick' : 'stone'); tier(b, G, R, 4.02, top, 'brick', {0: ls.map(on), 2: back});
    if (hall) slab(b, m[0].f, 2.35, 2.95, 2.1, 0.3, 0.25, 'stone'); else for (const l of ground) if (l.t > p && l.t < q) for (const y of [3.12, 3.34, 3.56]) slab(b, m[0].f, l.t - p, y, l.w, 0.1, 0.05, 'greyBrick');
    if (p > 20) for (const y of [6.35, 9.4, 12.45]) for (const [u0, v0, u1, v1] of [[8.65, 0, 9.55, 0.42], [8.65, 0, 9.55, -0.42], [9.5, -0.42, 9.5, 0.42], [9.15, -0.24, 9.15, 0.24]]) bar(b, m[0].f, u0, y + v0, u1, y + v1);
  }
  // the school: pilasters, two rows of tall windows, a green top storey set back
  const cols = [32.95, 34.8, 36.65, 38.45, 40.25, 42.1, 45.0, 46.9, 48.75, 50.6, 52.45, 54.3], tall = {w: 1.28, cols: 2, edge: 0.1, sill: 'stone' as Col};
  const hi = cols.map((t): Light => ({...tall, t, y: 5.75, h: 3.0, bars: [1.5]})), lo = cols.map((t): Light => (t === 32.95 ? {t, y: 0.6, w: 1.2, h: 3.3, bars: [2.3], back: 'stone'} : t === 46.9 ? {t, y: 0.6, w: 1.3, h: 3.4, back: 'bronze', frame: 'bronze'} : {...tall, t, y: 1.5, h: 2.4, bars: [1.55]}));
  piece(low14, G, 0, {p: 31.0, q: 56.05, depth: 13.6, top: 10.0, front: [...hi, ...lo], left: [], right: each([2.5, 5.5, 8.5, 11.5], [1.5, 5.75], {w: 1.3, h: 2.5, cols: 2}), strips: [[43.5, 9.3, 24.9, 0.6, 0.06, 'brick'], ...[34.8, 40.25, 47.8, 52.45].flatMap((t): Strip[] => [[t, 4.62, 1.8, 0.2, 0.09, 'sandstone'], [t - 0.8, 4.3, 0.2, 0.34, 0.07, 'sandstone'], [t + 0.8, 4.3, 0.2, 0.34, 0.07, 'sandstone']]), ...[...cols.slice(1), 55.7].map((t, i): Strip => [i === 5 ? 43.5 : t - 0.92, 0.55, 0.3, 8.7, 0.1, 'brick'])]});
  tier(low14, G, [[31.05, 0.7], [56.0, 0.7], [56.0, 13.55], [31.05, 13.55]], 10.02, 12.95, 'green', {0: ([[32.0, 34.4], [36.2, 38.0], [38.9, 41.7], [44.0, 46.0], [47.4, 49.6], [50.9, 54.8]] as P2[]).map(([p, q]) => span(p - 31.05, q - 31.05, 10.35, 1.75, {cols: 2, frame: 'greyBrick'})), 1: each([3, 7], [10.35], {w: 1.8, h: 1.7, cols: 2}), 2: each([3, 7, 11], [10.35], {w: 1.8, h: 1.7, cols: 2})});
  const wing: P2[] = [[41.05, 13.7], [56.0, 13.7], [56.0, 36.6], [41.05, 36.6]]; tier(low14, G, wing, 0, 12.4, 'brick', {1: each([3, 7, 11, 15, 19], [1.5, 5.75, 9.4], {w: 1.6, h: 2.2, cols: 2}), 2: each([3, 7.5, 12], [1.5, 5.75, 9.4], {w: 1.6, h: 2.2, cols: 2}), 3: each([4, 8, 12, 16, 20], [1.5, 5.75, 9.4], {w: 1.6, h: 2.2, cols: 2})});
}
/** A thin white strip laid on a wall between two points. */
function bar(b: BuildingTools, f: Rail['f'], t0: number, y0: number, t1: number, y1: number) {
  const L = Math.hypot(t1 - t0, y1 - y0), n = [-(y1 - y0) / L * 0.07, (t1 - t0) / L * 0.07], p: P2[] = [[t0 - n[0], y0 - n[1]], [t1 - n[0], y1 - n[1]], [t1 + n[0], y1 + n[1]], [t0 + n[0], y0 + n[1]]]; addPolys(b, f, [{pts: p.map(([t, y]) => [t, y, 0.05])}], 'stone');
}

// ---- the flats of 1977 and 1979 ----
/** One block, 15 m: two flat bays, and a lower stair strip between them with the front door. Places are for the slits on the left. */
function flats(b: BuildingTools, G: Line, s0: number, W: number, flip: boolean, end: 'left' | 'right' | '' = '') {
  const m = (t: number, w = W) => (flip ? w - t : t), two: Omit<Light, 't' | 'y'> = {w: 1.28, h: 1.58, cols: 2, edge: 0.09, sill: 'greyBrick'}, Y = [3.95, 6.72, 9.5], slit = {w: 0.42, h: 1.6, frame: 'bronze' as Col}, D = 12.3;
  const block = (p: number, q: number, front: Light[], ends: Partial<Plain>) => { const [x0, x1] = flip ? [W - q, W - p] : [p, q], w = x1 - x0; return plain(b, {a: G.A(s0 + x0, 0), c: G.A(s0 + x1, 0), depth: D, top: 11.75, wall: 'brick', roofing: 'slate', front: front.map(l => ({...l, t: m(l.t) - x0})), back: each([w * 0.28, w * 0.72], [1.2, ...Y], {w: 1.4, h: 1.6, cols: 2}), slabs: [[w / 2, 11.62, w + 0.02, 0.32, 0.2, 'stone']], ...ends}); };
  // an end wall in the open has one window a floor and a slit by the ground
  const side = (e: 'left' | 'right') => (e === end ? {[e]: [...each([e === 'left' ? 5 : 7.5], Y, two), {...slit, t: e === 'left' ? 5.6 : 6.9, y: 1.2}]} : {});
  block(0.01, 5.0, [...each([1.9, 3.65], Y, two), ...each([1.9, 3.62], [1.2], slit)], side(flip ? 'right' : 'left')); block(10.6, W - 0.01, [...each([11.95, 13.75], [1.22, ...Y], two)], side(flip ? 'left' : 'right'));
  const [x0, x1] = flip ? [W - 10.59, W - 5.01] : [5.01, 10.59], w = x1 - x0, on = (t: number) => m(t) - x0;
  const v = plain(b, {a: G.A(s0 + x0, -0.3), c: G.A(s0 + x1, -0.3), depth: D + 0.3, top: 10.35, wall: 'brick', roofing: 'slate', front: [{...two, t: on(6.85), y: Y[0]}, {...two, t: on(6.85), y: Y[1]}, ...[2.6, 5.35, 8.1].map((y): Light => ({t: on(9.05), y, w: 0.66, h: 1.65, frame: 'bronze'})), {t: on(5.9), y: 0.55, w: 1.0, h: 2.05, bars: [0.62, 1.55], back: 'stone'}, {t: on(6.98), y: 0.55, w: 0.98, h: 2.05, frame: 'greyBrick', depth: 0.2}, {t: on(9.05), y: 0.75, w: 0.62, h: 0.5, frame: 'bronze'}],
    back: each([1.5, 4], [1.2, 3.95, 6.72], {w: 1.3, h: 1.5, cols: 2}), slabs: [[w / 2, 10.12, w, 0.28, 0.16, 'stone'], [on(6.47), 2.66, 2.85, 0.28, 0.45, 'stone'], ...[5.12, 7.82].map((t): Strip => [Math.min(w - 0.12, Math.max(0.12, on(t))), 2.3, 0.2, 0.36, 0.45, 'stone'])], pipes: [[on(flip ? 10.45 : 5.12), 'greyBrick'], [on(flip ? 5.12 : 10.45), 'greyBrick']]});
  extrude(b, v.G, [[0.06, 10.36], [1.2, 11.7], [D + 0.2, 11.7], [D + 0.2, 10.36]], 'u', 0.01, w - 0.01, 'copper');
  lidDormer(b, v.G, {t: on(6.85), y: 9.86 + 0.52, w: 1.62, h: 1.5, v: 0.1, back: 1.0}); 
}
const run = (tools: BuildingTools, G: Line, list: [number, number, number, boolean][]) => { list.forEach(([s, w, d, flip], i) => flats(sunk(tools, d), G, s, w, flip, i === 0 ? 'left' : i === list.length - 1 ? 'right' : '')); };
export const buildZeeburgerdijk1977West = (b: BuildingTools) => run(b, frontFrame([8.21, -4.07], [-52.09, -5.77]).G, [[0, 14.9, 0.55, false], [14.95, 15.2, 0.2, false], [30.2, 14.95, 0.25, true], [45.2, 15.05, 0.25, false]]);
export const buildZeeburgerdijk1977Oost = (b: BuildingTools) => run(b, frontFrame([6.68, -5.23], [-38.52, -5.13]).G, [[0, 15.1, 0.5, false], [15.15, 14.95, 0.5, true], [30.15, 15.0, 0.5, false]]);

// ---- the flats of 2000 ----
export function buildZeeburgerdijk2000(tools: BuildingTools) {
  const b = sunk(tools, 0.5), {G} = frontFrame([7.33, -3.04], [-51.07, -3.04]), F = G.fr([0, 0], [58.4, 0]) as unknown as Rail, grid = (y: number, h: number): Omit<Light, 't'> => ({y, w: 1.2, h, bars: [h * 0.44, h * 0.56], edge: 0.12, bar: 0.05}), at = (ts: number[], ys: number[]) => ts.flatMap(t => ys.map((y): Light => ({t, ...grid(y, 2.2)})));
  const T: P2[] = [[0, 0], [27, 0], [27, 9.4], [2.1, 9.4]], bay = (p: number, q: number, out = 0): P2[] => [[p, -out], [q, -out], [q, 9.3], [Math.max(p, 2.1), 9.3]], on = (p: number, ls: Light[]) => ls.map(l => ({...l, t: l.t - p}));
  const f0 = tier(b, G, [[0.02, 0.02], [2.88, 0.02], [2.88, 9.3], [2.12, 9.3]], 0, 5.42, 'brick'); void f0;
  // ground: red-brown boards, the dark passage with its glass stair, a brick foot
  const small = (t: number, y: number, w = 1.0): Light => ({t, y, w, h: 1.4, cols: 2, edge: 0.08});
  tier(b, G, bay(2.9, 14.85), 0, 5.42, 'red', {0: on(2.9, [small(4.1, 3.7), small(7.75, 3.7), small(11.4, 3.7), small(13.0, 3.7, 0.9), small(4.1, 1.3), small(7.75, 1.3), small(11.6, 1.3, 0.9), small(12.9, 1.3, 0.9), {t: 9.9, y: 0.55, w: 1.0, h: 2.2, back: 'ochre'}, {t: 14.2, y: 0.55, w: 0.95, h: 2.2, back: 'ochre'}])});
  tier(b, G, bay(14.87, 19.6), 0, 5.42, 'greyBrick', {0: [{t: 1.2, y: 0.6, w: 1.95, h: 4.5, cols: 2, bars: [2.2], frame: 'greyBrick'}, {t: 3.55, y: 0.6, w: 2.1, h: 1.75, cols: 3, bars: [0.6, 1.15], back: 'stone'}, {t: 3.55, y: 2.7, w: 2.1, h: 2.4, back: 'bronze', frame: 'bronze', depth: 1.2}]});
  tier(b, G, bay(19.62, 27), 0, 2.72, 'brick'); tier(b, G, bay(19.62, 27), 2.72, 5.42, 'concrete', {0: on(19.62, at([21.65, 25.2], [2.95]))});
  // the grey middle with three deep balconies cut in, the brick end and the brick top with its overhang
  const mid = [5.92, 8.65, 11.38], log = [5.72, 8.42, 11.12];
  tier(b, G, [[0, 0], [2.88, 0], [2.88, 9.35], [2.1, 9.35]], 5.42, 13.9, 'brick');
  const M = tier(b, G, [[2.9, 0], [27, 0], [27, 9.38], [2.92, 9.38]], 5.42, 13.9, 'concrete', {0: on(2.9, [...at([3.55, 7.1, 10.7, 21.65, 25.2], mid), ...log.map((y): Light => ({t: 16.25, y, w: 6.5, h: 2.25, back: 'bronze', frame: 'bronze', edge: 0.05, depth: 1.3, cols: 3}))])});
  for (const y of log) slab(b, M[0].f, 13.35, y + 0.02, 6.5, 0.98, 0.05, 'greyBrick'); for (const y of [8.35, 11.05, 13.8]) for (const [p, q] of [[2.9, 12.9], [19.6, 27]]) slab(b, M[0].f, (p + q) / 2 - 2.9, y, q - p - 0.02, 0.07, 0.045, 'greyBrick');
  tier(b, G, T, 13.9, 22.5, 'brick', {0: at([3.55, 7.1, 10.7, 14.45, 18.1, 21.65, 25.2], [14.05, 16.72, 19.4]), 1: at([3, 6.5], [16.72, 19.4]), 2: at([4, 8, 12, 16, 20], [14.05, 16.72, 19.4]), 3: at([3, 6.8], [14.05, 16.72, 19.4])});
  extrude(b, G, [[0.02, 21.95], [0.02, 22.75], [-1.0, 22.75], [-1.0, 22.6]], 'u', -0.2, 27.2, 'bronze');
  tier(b, G, [[2.14, 9.42], [26.98, 9.42], [26.98, 14], [15.9, 14.1], [3.7, 16.8]], 0, 16.4, 'brick', {2: each([2, 5.5, 9], [3, 5.92, 8.65, 11.38], {w: 1.4, h: 1.8}), 3: each([2, 5.5, 9], [3, 5.92, 8.65, 11.38], {w: 1.4, h: 1.8}), 4: each([2.5, 5], [3, 5.92, 8.65, 11.38], {w: 1.4, h: 1.8})});
  // the long low part: brick foot with a strip of windows, five grey storeys, the leaning brim
  const X = [28.7, 32.3, 35.9, 39.5, 43.1, 46.7, 50.0, 53.1, 56.4], L0 = 27.02, R = (y0 = 0): P2[] => [[L0, y0], [58.38, y0], [58.38, 13.9], [L0, 13.9]], strip = ([p, q]: P2): Light => span(p, q, 1.3, 1.42, {cols: Math.max(1, Math.round((q - p) / 0.95)), edge: 0.1}), entry = ([p, q]: P2): Light => span(p, q, 0.55, 2.15, {cols: 2, back: 'ochre'});
  tier(b, G, R(), 0, 2.9, 'brick', {0: on(L0, [...([[27.4, 29.75], [30.2, 32.9], [35.2, 38.0], [40.2, 41.5], [41.75, 43.4], [43.7, 45.3], [45.7, 48.2], [51.2, 53.2], [54.0, 57.0]] as P2[]).map(strip), ...([[33.2, 34.9], [38.6, 39.9], [49.0, 50.8]] as P2[]).map(entry)]), 2: each([3, 7, 11, 15, 19, 23, 27], [1.2], {w: 1.4, h: 1.5})});
  const N = tier(b, G, R(), 2.9, 14.0, 'concrete', {0: on(L0, at(X, [3.1, ...mid])), 1: each([4, 9.5], [3.3, 6.1, 8.8, 11.5], {w: 1.2, h: 1.9}), 2: each([3, 7, 11, 15, 19, 23, 27], [3.3, 6.1, 8.8, 11.5], {w: 1.6, h: 1.9})});
  for (const y of [5.6, 8.35, 11.05]) slab(b, N[0].f, 15.6, y, 31.2, 0.07, 0.045, 'greyBrick'); tier(b, G, R(2.2), 14.0, 15.95, 'brick');
  brim(b, F, 27.05, 52.0, [28.9, 32.3, 35.9, 39.5, 43.1, 46.7, 50.1]);
}
/** The brim: a slab leaning out and up from the wall's head, with a round hole over each window. */
function brim(b: BuildingTools, F: Rail, t0: number, t1: number, hs: number[]) {
  const y0 = 14.35, dy = 1.5, out = 1.45, S = Math.hypot(dy, out), r = 0.72, th = 0.16, P = (t: number, q: number, up: number): [number, number, number] => [t, y0 + dy * q + up * th, out * q + 0.02], poly = (pts: [number, number, number][], c: Col = 'bronze') => addPolys(b, F.f, [{pts}], c);
  hs.forEach((h, i) => {
    const a = i ? (hs[i - 1] + h) / 2 : t0, z = i < hs.length - 1 ? (h + hs[i + 1]) / 2 : t1, ang = [...Array.from({length: 16}, (_, k) => k * Math.PI / 8), ...([[z, 1], [a, 1], [a, 0], [z, 0]] as P2[]).map(([t, q]) => (Math.atan2((q - 0.5) * S, t - h) + 2 * Math.PI) % (2 * Math.PI))].sort((p, q) => p - q);
    const edge = (g: number): P2 => { const c = Math.cos(g), s = Math.sin(g), k = Math.min(c > 1e-9 ? (z - h) / c : c < -1e-9 ? (a - h) / c : 1e9, Math.abs(s) > 1e-9 ? S / 2 / Math.abs(s) : 1e9); return [h + k * c, 0.5 + k * s / S]; }, hole = (g: number): P2 => [h + r * Math.cos(g), 0.5 + r * Math.sin(g) / S];
    ang.forEach((g, k) => { const n = ang[(k + 1) % ang.length], A = hole(g), B = edge(g), C = edge(n), D = hole(n); poly([P(...A, 0), P(...B, 0), P(...C, 0), P(...D, 0)]); poly([P(...D, 1), P(...C, 1), P(...B, 1), P(...A, 1)]); poly([P(...A, 1), P(...A, 0), P(...D, 0), P(...D, 1)]);
      // the slab's own edge, cut at the same points so the shell closes
      if ([0, 1].some(q => Math.abs(B[1] - q) + Math.abs(C[1] - q) < 1e-6) || [t0, t1].some(t => Math.abs(B[0] - t) + Math.abs(C[0] - t) < 1e-6)) poly([P(...B, 0), P(...B, 1), P(...C, 1), P(...C, 0)]); });
  });
}

// ---- the cream block and the wooden hall ----
export function buildZeeburgerdijk106205(tools: BuildingTools) {
  const b = sunk(tools, 0.5), {G} = frontFrame([-21.59, 7.18], [7.61, 8.93]), win = {w: 1.35, h: 1.75, cols: 2, edge: 0.1, sill: 'greyBrick' as Col}, Y = [6.3, 9.55, 12.95];
  const R: P2[] = [[16.4, 0], [25.9, 0], [25.9, 8.1], [15.1, 8.1], [15.1, 1.3], [15.45, 0.45]], side = each([1.6, 4.2], Y, {w: 1.3, h: 1.75, cols: 2});
  const v = tier(b, G, R, 0, 19.1, 'stone', {0: [...each([18.65, 20.3, 21.95, 23.6, 25.05].map(t => t - 16.4), Y, win), ...each([3.8, 7.3], [16.35], {w: 1.25, h: 0.62, cols: 2, sill: 'greyBrick'}), {t: 5.4, y: 0.95, w: 4.25, h: 3.05, cols: 5, bars: [0.75, 1.5, 2.25], frame: 'greyBrick', edge: 0.08}], 2: each([2, 4.6, 7.2], [...Y, 16.2], {w: 1.3, h: 1.6, cols: 2}), 3: side});
  slab(b, v[0].f, 5.4, 4.02, 4.9, 0.5, 0.22, 'greyBrick'); slab(b, v[0].f, 4.75, 18.72, 9.5, 0.3, 0.12, 'copper');
  for (const y of [7.85, 11.1, 14.6]) for (let k = 0; k < 4; k++) paint(b, {f: v[0].f} as Rail, rect(0.3, 0.52, y + k * 0.2, y + k * 0.2 + 0.13), 'greyBrick', 0.045);
  const s = tier(b, G, [[25.92, -0.06], [29.18, -0.06], [29.18, 8.1], [25.92, 8.1]], 0, 19.9, 'stone', {0: [{t: 1.63, y: 0.6, w: 1.1, h: 2.75, back: 'ochre', frame: 'bronze', depth: 0.35}], 2: each([1.6], Y, win)});
  // pointed stair windows in a white surround
  for (const y of Y.map(q => q + 0.15)) for (const [k, c, out] of [[0.56, 'frame', 0.05], [0.4, 'glass', 0.09]] as [number, Col, number][]) paint(b, {f: s[0].f} as Rail, [[1.63 - k, y + 0.56 - k], [1.63 + k, y + 0.56 - k], [1.63 + k * 0.92, y + 0.75], [1.63 + k * 0.55, y + 0.84 + k * 0.6], [1.63, y + 0.8 + k * 1.05], [1.63 - k * 0.55, y + 0.84 + k * 0.6], [1.63 - k * 0.92, y + 0.75]], c, out);
  slab(b, s[0].f, 1.63, 3.42, 1.7, 0.16, 0.12, 'greyBrick'); for (const y of Y) slab(b, s[0].f, 1.63, y + 0.04, 1.2, 0.12, 0.13, 'stone');
  tier(b, G, [[15.1, 8.12], [29.18, 8.12], [29.18, 11.2], [15.1, 11.2]], 0, 16.0, 'stone', {2: each([2, 5, 8, 11.5], Y, win), 3: each([1.5], Y, win), 1: each([1.5], Y, win)});
  tier(b, G, [[18.7, 11.22], [29.18, 11.22], [29.18, 16.3], [18.7, 16.3]], 0, 6.6, 'stone', {2: each([2, 5, 8], [1.2, 4.0], {w: 1.6, h: 1.4, cols: 2})});
  tier(b, G, [[12.35, 0.2], [15.08, 0.2], [15.08, 16.2], [12.35, 16.2]], 0, 4.2, 'stone', {0: [{t: 1.3, y: 0.6, w: 2.3, h: 2.15, back: 'greyBrick', frame: 'greyBrick'}], 2: [{t: 1.3, y: 1.2, w: 1.4, h: 1.4}]});
  // the wooden hall: a boarded gable to the street and a tiled wing
  const u = sunk(tools, 0.02), h = plain(u, {a: G.A(0.1, 0.1), c: G.A(5.95, 0.1), depth: 11.6, top: 3.35, wall: 'sandstone', roofing: 'slate', foot: {h: 1.35, c: 'red'}, front: [span(0.9, 4.75, 1.5, 1.6, {cols: 5, frame: 'bronze', edge: 0.08})], left: each([2.5, 6, 9.5], [1.5], {w: 1.6, h: 1.4, cols: 2}), back: each([1.6, 4.2], [1.5], {w: 1.3, h: 1.4}), roof: {kind: 'pitched', ridge: 5.45, c: 'copper', across: true, over: 0.35}});
  for (let t = 0.5; t < 5.6; t += 0.42) { const top = 3.4 + (1 - Math.abs(t - 2.92) / 2.92) * 1.95; if (top > 3.75) paint(u, h.F, rect(t - 0.025, t + 0.025, 3.42, top - 0.1), 'greyBrick', 0.045); }
  const w = plain(u, {a: G.A(5.97, 1.9), c: G.A(12.3, 1.9), depth: 9.8, top: 3.15, wall: 'sandstone', roofing: 'slate', foot: {h: 1.35, c: 'red'}, front: [{t: 0.95, y: 0.6, w: 1.4, h: 2.2, cols: 2, frame: 'bronze'}, span(2.5, 5.2, 1.5, 1.4, {cols: 3, frame: 'bronze'})], back: each([1.6, 4.4], [1.5], {w: 1.4, h: 1.4})});
  pitched(u, w.G, [0, 6.33, 0, 9.8], 3.16, {kind: 'pitched', ridge: 5.0, c: 'copper', run: 3.4, over: 0.1}, 'sandstone');
}
