/**
 * The court south of the Libau-eiland bridge (BAG pand 0363100100091337, 2025, 63 homes): a horseshoe of four storeys round a yard. Red brick with
 * cream chequered belts on the outside: a front of waves on the south-east, each bay swelling into a round window and stepping
 * back, round corners, round balconies at the east point; on the road a straight grey brick front with a high open passage to the
 * yard. Fronts read off Gemeente Amsterdam panoramas of 2025-06-17 (road) and 2025-09-29 / 10-02 (south-east, south-west), CC BY
 * 4.0. The BAG outline is unfinished at the west head: that end follows the aerial photo (PDOK, CC BY 4.0). The ground at the
 * back lies almost two metres lower and shows half a storey more; the model stands on the road's level.
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, planFrame, wall, type FR, type P2} from './modern-front-kit';
import {beginParts, box, buildMass, endParts, grid, placer, rail, type Design, type Item, type MassWall} from './newbuild-kit';
import source from './karlskrona-hof-footprints.json';

type C = [number, number];
type Boxes = NonNullable<Design['boxes']>;
const O: P2 = [-139.7, -240.7], U: P2 = [0.7617, 0.648], V: P2 = [0.648, -0.7617];
/** t along the two legs from the open end of the yard, v across the court from the north-west side */
const T = (t: number, v: number): P2 => [O[0] + U[0] * t + V[0] * v, O[1] + U[1] * t + V[1] * v];
const TOP = 13.7, R: C[] = [[1.35, 3.4], [4.35, 6.4], [7.35, 9.45], [10.35, 12.55]], BELT = [0.8, 3.85, 6.9];
const BASE = {floors: [0, 3], cols: [], thin: true, copingBack: true, frame: 'concrete', edge: 0.09, railC: 'green', railStep: 0.26, slab: 'stone', coping: [0.1, 0.07, 'bronze']} satisfies Partial<Design>;
type Q = {pts: [number, number, number][]};
const quad = (a: number, z: number, y0: number, y1: number, o: number): Q => ({pts: [[a, y0, o], [z, y0, o], [z, y1, o], [a, y1, o]]});
/** the cream belts: a line over and under, and two staggered rows of blocks */
const belts: NonNullable<Design['extra']> = (b, F) => { const q: Q[] = [];
  for (const y of BELT) { q.push(quad(0, F.len, y - 0.33, y - 0.24, 0.045), quad(0, F.len, y + 0.24, y + 0.33, 0.045));
    for (const [r, dy] of [[0, 0.08], [1, -0.08]]) for (let t = 0.12 + r * 0.24; t + 0.24 < F.len; t += 0.48) q.push(quad(t, t + 0.24, y + dy - 0.06, y + dy + 0.06, 0.045)); }
  addPolys(b, F.f, q, 'gold'); };
const ribs = (ts: number[]): Boxes => ts.map(t => [t - 0.07, t + 0.07, 7.25, 13.1, 0.05, 'brick']);
const red = (items: Item[], rib: number[] = []): Design => ({...BASE, wall: 'brick', items, boxes: ribs(rib), extra: belts});
const BIG = {bars: [0.3, 0.76], cols: 1};
const facet = (len: number): Design => red(grid([[len / 2, len - 0.14]], R, BIG));
const len = (a: P2, c: P2) => Math.hypot(c[0] - a[0], c[1] - a[1]);
type Wall = {p: C; d: MassWall | 'facet'};
/** one bay of the wave, 7.6 m: straight wall with two windows, the round window, the step back; `s` = 1 along t, -1 against it */
const bay = (t: number, v: number, s: 1 | -1, last = false): Wall[] => { const o = s, X = (d: number) => t + s * d;
  return [{p: [X(0), v], d: red(grid([[0.72, 0.95], [3.45, 1]], R, {bars: [0.32], cols: 1}), [1.55, 2.05, 2.55])}, {p: [X(4.35), v], d: red([])}, {p: [X(4.75), v + o * 0.2], d: 'facet'}, {p: [X(5.55), v + o * 0.48], d: 'facet'}, {p: [X(6.4), v + o * 0.56], d: 'facet'}, {p: [X(7.25), v + o * 0.42], d: red([])}, ...(last ? [] : [{p: [X(7.55), v + o * 0.3] as C, d: red([])}])]; };
/** a round corner from the direction of `a` to that of `z` about centre c */
const arc = (c: C, r: number, a0: number, a1: number, n = 4): Wall[] => Array.from({length: n}, (_, k) => { const w = (a0 + (a1 - a0) * k / n) * Math.PI / 180; return {p: [c[0] + r * Math.cos(w), c[1] + r * Math.sin(w)] as C, d: 'facet' as const}; });
/** the short end of a leg between its round corners, 9.4 m */
const HEAD = (L: number): Design => { const k = L / 9.4, n = grid([[0.95 * k, 0.95], [6.3 * k, 0.95], [8.4 * k, 0.95]], R, {bars: [0.32], cols: 1});
  return red([...n, ...grid([[3.65 * k, 3]], R.slice(0, 2).map(([y]) => [y - 0.1, y + 2.15] as C), {kind: 'loggia', deep: 1.5, c: 'brick', cols: 3}), ...grid([[2.6 * k, 0.95], [4.75 * k, 0.95]], R.slice(2), {bars: [0.32], cols: 1}), ...grid([[3.68 * k, 0.85]], R.slice(2), {kind: 'panel', c: 'pink'})], [5.4 * k, 7.35 * k]); };
/** a gallery rail in lengths of some eight metres between posts */
const gal = (b: BuildingTools, F: FR, a: number, z: number, y: number) => { const n = Math.ceil((z - a) / 8), s = (z - a) / n; for (let i = 0; i < n; i++) rail(b, F, a + s * i, a + s * (i + 1) - (i + 1 < n ? 0.06 : 0), y, 1.4, 'bars', 'green', false, 1.05, 0.26); };
/** the yard side: grey brick below, red above, galleries before it with pale green doors */
const YARD = (L: number, hole?: [number, number]): Design => { const n = Math.max(2, Math.round(L / 2.1)), ts = Array.from({length: n}, (_, k) => L * (k + 0.5) / n), free = (t: number) => !hole || t < hole[0] - 0.9 || t > hole[1] + 0.9;
  const it = ts.flatMap((t, k): Item[] => [0.1, 4.05, 7.1, 10.15].flatMap((y, i): Item[] => i < 2 && !free(t) ? [] : k % 3 === 1 ? [{t, w: 1, y: [y, y + 2.3], kind: 'door', c: 'green'}] : [{t, w: 1, y: [y + (i ? 0.9 : 1), y + 2.3], cols: 1}]));
  return {...BASE, wall: 'greyBrick', zones: [[6.95, 20, 'brick']], items: it, extra: (b, F) => { for (const y of [7.1, 10.15]) { box(b, F, 0.02, F.len - 0.02, y - 0.3, y, 0, 1.45, 'stone'); gal(b, F, 0.05, F.len - 0.05, y); }
    for (const [a, z] of hole ? [[0.02, hole[0] - 0.3], [hole[1] + 0.3, F.len - 0.02]] : [[0.02, F.len - 0.02]]) if (z - a > 1) { box(b, F, a, z, 3.75, 4.05, 0, 1.45, 'stone'); gal(b, F, a + 0.03, z - 0.03, 4.05); } }}; };
/** the road front, read left to right from the east point */
const ROAD: Design = (() => { const up = R.slice(2), G = {frame: 'bronze', cols: 1, bars: [0.28]} as Partial<Item>, B = {frame: 'bronze', cols: 2, bars: [0.28]} as Partial<Item>, W = {frame: 'stone', cols: 3, bars: [0.36, 0.7]} as Partial<Item>;
  const portal = (t: number, w: number): Boxes => [[t - w / 2, t - w / 2 + 0.9, 0, 3.35, 0.06, 'bronze'], [t + w / 2 - 0.9, t + w / 2, 0, 3.35, 0.06, 'bronze'], [t - w / 2 + 0.9, t + w / 2 - 0.9, 2.75, 3.35, 0.06, 'bronze']];
  return {...BASE, wall: 'greyBrick', items: [...grid([[2.8, 1], [5.8, 0.85], [9.2, 1], [33.2, 1], [36, 1]], [R[1], ...up], G), ...grid([[18.2, 1], [24.1, 0.95]], up, G), ...grid([[21, 2.35], [26.9, 2.35], [30.4, 2.35]], up, B), {t: 18.3, w: 2.3, y: R[1], ...B}, ...grid([[38.8, 2.35]], [R[1], ...up], B),
    ...grid([[14.2, 2.55], [42.6, 2.5]], [[4.95, 6.45], [7.95, 9.45], [11, 12.5]], W), {t: 3.2, w: 1.6, y: [0.75, 2.4], ...B}, {t: 7.35, w: 1.05, y: [0.05, 2.4], kind: 'door', c: 'bronze'}, {t: 9.2, w: 0.95, y: [0.75, 2.4], ...G}, {t: 18.2, w: 1, y: [0.75, 2.4], ...G}, {t: 33.2, w: 1, y: [0.7, 2.35], ...G}, {t: 37, w: 1.5, y: [0.7, 2.35], ...B},
    {t: 14.2, w: 1.6, y: [0.05, 2.7], kind: 'door', c: 'glass', frame: 'stone'}, {t: 42.6, w: 1.4, y: [0.05, 2.7], kind: 'door', c: 'glass', frame: 'stone'}],
    boxes: [...portal(14.2, 3.7), ...portal(42.6, 3.3), ...[14.2, 42.6].flatMap(t => [4.75, 7.75, 10.8].map(y => [t - 1.9, t + 1.9, y - 0.12, y + 0.1, 0.12, 'stone'] as Boxes[number])), [0, 20.6, 3.6, 4.15, 0.04, 'concrete'], [29.9, 45, 3.6, 4.15, 0.04, 'concrete'], [0, 45, 6.65, 7.15, 0.04, 'concrete'], ...[1.2, 4.3, 7.4, 11, 16.6, 34.6, 40.7].flatMap(t => [t - 0.2, t + 0.2].map(x => [x - 0.05, x + 0.05, 7.3, 13.1, 0.05, 'concrete'] as Boxes[number]))]}; })();

export function buildKarlskronaHof(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), g = planFrame([0, 0], [1, 0], [0, 1]), fr = (p: P2, q: P2): FR => g.fr(at(p), at(q));
  beginParts();
  const mass = (ws: Wall[]) => { const ring = ws.map(w => T(...w.p)); buildMass(b, at, {ring, top: TOP, c: 'brick', roof: 'concrete', walls: ws.map((w, i) => w.d === 'facet' ? facet(len(ring[i], ring[(i + 1) % ring.length])) : w.d as MassWall)}); };
  const N0: C = [48.9, 41], N1: C = [23.8, 3.6], Y0: C = [34, 35.2], Y1: C = [16.5, 9.1];
  // the south leg: waves, the east point, the yard, the round head
  const r = 2.6, e = -0.9;
  mass([{p: [e + 1, 44.4], d: red(grid([[2.4, 1], [6.3, 1]], R, {bars: [0.32], cols: 1}), [3.6, 4.2, 4.8])}, ...[9.1, 16.7, 24.25, 31.8].flatMap(t => bay(t, 44.4, 1)), {p: [39.4, 44.4], d: red(grid([[0.72, 0.95], [3, 1], [5.6, 1]], R, {bars: [0.32], cols: 1}), [1.6, 2.1, 4.1, 4.6])},
    {p: [46.9, 44.4], d: red(grid([[1.2, 2]], R, {cols: 2}))}, {p: [48.9, 43], d: red(grid([[1, 1.6]], R, {cols: 2}))}, {p: N0, d: 'none'}, {p: Y0, d: YARD(27)}, {p: [7, 35.2], d: red(grid([[1.5, 1]], R, {cols: 1}))}, ...arc([7 - r, 29.4 + r], r, 0, -90), ...arc([e + r, 29.4 + r], r, -90, -180), {p: [e, 29.4 + r], d: HEAD(11.4)}, {p: [e, 43.4], d: red([])}]);
  // the north-west leg: the round tower beside the grey front, waves, the round head
  mass([{p: N1, d: 'facet'}, {p: [23.5, 2.1], d: 'facet'}, {p: [22.6, 0.85], d: 'facet'}, {p: [21.2, 0.05], d: 'facet'}, {p: [19.6, -0.3], d: 'facet'}, {p: [18, -0.25], d: red(grid([[1.4, 1]], R, {bars: [0.32], cols: 1}))}, ...bay(15.2, 0, -1), {p: [7.6, 0], d: red(grid([[0.75, 0.95], [3.4, 1], [6, 1]], R, {bars: [0.32], cols: 1}), [1.6, 2.1, 4.4])},
    ...arc([0.1, r], r, 270, 180), {p: [-2.5, r], d: HEAD(8.1)}, ...arc([0.1, 13.3 - r], r, 180, 90), {p: [0.1, 13.3], d: red(grid([[2.4, 1]], R, {cols: 1}))}, ...arc([7.5 - r, 13.3 - r], r, 90, 0), {p: [7.5, 13.3 - r], d: red([])}, {p: [7.5, 9.1], d: YARD(9)}, {p: Y1, d: 'none'}]);
  // the road wing and its passage, wide at the road and narrower at the yard
  const n0 = T(...N0), n1 = T(...N1), y0 = T(...Y0), y1 = T(...Y1), yl = len(y1, y0), s: C = [9.6, 16.4];
  buildMass(b, at, {ring: [n0, n1, y1, y0], top: TOP, c: 'greyBrick', roof: 'concrete', walls: [ROAD, 'none', YARD(yl, s), 'none'],
    passage: {i: 0, t: [21, 29.5], j: 2, s, h: 5.85, side: 'greyBrick', ceiling: 'concrete'}});
  // the round balconies at the east point
  const c: C = [47.3, 42.6], ang = [143, 100, 60, 25, -10, -45, -76].map(d => d * Math.PI / 180), pts = ang.map(w => T(c[0] + 3 * Math.cos(w), c[1] + 3 * Math.sin(w)));
  for (const [y, h] of [[4.0, 1.25], [7.05, 1.25], [10.1, 1.25], [13.0, 0.72]] as C[]) {
    const ring = [...pts, T(...c)], roof = y > 12;
    buildMass(b, at, {ring, y0: y - 0.3, top: roof ? y + h : y, c: 'brick', roof: roof ? 'concrete' : 'stone', soffit: 'stone', walls: ring.map((_, i) => i < pts.length - 1 ? 'plain' : 'none')});
    if (!roof) for (let i = 0; i + 1 < pts.length; i++) { const F = fr(pts[i], pts[i + 1]); wall(b, F, y, y + h - 0.15, 'brick'); box(b, F, 0, F.len, y - 0.3, y - 0.1, 0, 0.05, 'gold'); box(b, F, 0, F.len, y + h - 0.15, y + h, -0.14, 0.04, 'gold'); }
  }
  endParts(b);
}
