/**
 * Libau-eiland along the park (BAG pand 0363100012251849, 2020, 70 homes): two blocks with an open passage between, sixteen houses
 * of one design in five bricks (dark grey, red, near black, sand, dark red): three tall French windows a storey with a light brick
 * edge along the head and one side, some with a small steel balcony, over a light stone foot with sunk terraces. The ends are
 * chequered with blind panels in yellow brick. On the water side the top storeys step back behind terraces. Read off Gemeente
 * Amsterdam panoramas of 2022-06-22 (park, west end) and 2025-09-29 (bridge end, water corner), CC BY 4.0; steps from 3DBAG.
 */
import type {BuildingTools} from './cultural-builders';
import {type Col, type P2} from './modern-front-kit';
import {beginParts, buildMass, endParts, grid, placer, rail, type Design, type Item, type MassWall} from './newbuild-kit';
import source from './libau-park-footprints.json';

type Boxes = NonNullable<Design['boxes']>;
type C = [number, number];
const A: P2 = [-170.74, -150.15], U: P2 = [-0.7617, -0.648], V: P2 = [-U[1], U[0]];
/** t along the park front from the bridge, v behind it */
const T = (t: number, v: number): P2 => [A[0] + U[0] * t + V[0] * v, A[1] + U[1] * t + V[1] * v];
const ROW = [4.3, 7.25, 10.2, 13.15], H = 2.3, L1 = 13.6, L2 = 10.55;
const BASE = {floors: [0, 3.9], cols: [], thin: true, copingBack: true, railStep: 0.36, frame: 'frame', railC: 'bronze', slab: 'bronze', rail: 'bars'} satisfies Partial<Design>;

/** f fixed pane, r French window with a rail, b with a small balcony, l sunk loggia, . nothing, p blind panel */
const cell = (k: string, t: number, y: number, w = 1.45, blind: Col = 'stone'): Item[] => k === '.' ? [] : k === 'p' ? [{t, w: w + 0.2, y: [y - 0.1, y + H + 0.15], kind: 'panel', c: blind}]
  : k === 'l' ? [{t, w, y: [y, y + H], kind: 'loggia', deep: 1.3}] : k === 'b' ? [{t, w, y: [y, y + H], kind: 'balcony', bw: w + 0.12, deep: 0.55, cols: 2}] : [{t, w, y: [y, y + H], cols: 2}];
const rails = (l: [string, number, number, number][]): Design['extra'] => (b, F) => { for (const [k, t, y, w] of l) if (k === 'r') rail(b, F, t - w / 2 + 0.02, t + w / 2 - 0.02, y + 0.02, 0.06, 'bars', 'bronze', false, 1.05, 0.36); };
type Edge = {side: 'l' | 'r'; head: boolean; low: boolean};
const ground = (kind: string, W: number): {items: Item[]; boxes: Boxes; r: [string, number, number, number][]} => {
  const m = (t: number) => kind === 'B' || kind === 'D' ? W - t : t, big = kind === 'A' || kind === 'B';
  const items: Item[] = big ? [{t: m(3.1), w: 3.6, y: [1.55, 3.6], kind: 'loggia', deep: 1.1, cols: 4, railH: 0.95}, {t: m(3.1), w: 3.3, y: [0.3, 0.85], cols: 4, edge: 0.05}, {t: m(6.3), w: 1.5, y: [0.4, 3.6], cols: 2, bars: [0.7]}]
    : [{t: m(2), w: 1.5, y: [0.5, 3.6], cols: 2, bars: [0.68]}, {t: m(5.35), w: 3.4, y: [0.5, 3.6], cols: 4, bars: [0.68]}];
  const [a, z] = big ? [m(5.1), m(5.45)].sort((p, q) => p - q) : [m(2.95), m(3.5)].sort((p, q) => p - q);
  return {items, boxes: [[0, 0.55, 0, 3.85, 0.04, 'concrete'], [W - 0.35, W, 0, 3.85, 0.04, 'concrete'], [0.55, W - 0.35, 3.62, 3.85, 0.04, 'concrete'], [a, z, 0, 3.62, 0.04, big ? 'concrete' : 'dark']], r: []};
};
const HOUSE = (c: Col, W: number, rows: string[], e: Edge, g: string): Design => {
  const ts = [1.75, 4, 6.2].map(t => t * W / 7.6), all = rows.flatMap((s, k) => [...s].map((x, i) => [x, ts[i], ROW[k], 1.45] as [string, number, number, number])), G = ground(g, W);
  return {...BASE, wall: c, base: [1.4, 'concrete'], items: [...all.flatMap(([k, t, y, w]) => cell(k, t, y, w)), ...G.items], extra: rails(all),
    boxes: [...all.flatMap(([, t, y]) => { const s = e.side === 'l' ? -1 : 1, x = t + s * 0.73, o: Boxes = [[Math.min(x, x + s * 0.32), Math.max(x, x + s * 0.32), y, y + H + 0.02, 0.035, 'stone']]; if (e.head || y > 13 && e.low) o.push([Math.min(t - 0.73, t - 0.73 + (s < 0 ? -0.32 : 0)), Math.max(t + 0.73, t + 0.73 + (s > 0 ? 0.32 : 0)), y + H + 0.02, y + H + (y > 13 && e.low ? 0.75 : 0.24), 0.035, 'stone']); return o; }), ...G.boxes],
    coping: [0.12, 0.06, c]};
};
type Spec = {a: number; z: number; c: Col; top: number; rows: string[]; e: Edge; g: string};
const row = (a: number, z: number, c: Col, top: number, rows: string[], e: Edge, g: string): Spec => ({a, z, c, top, rows, e, g});
const Lh: Edge = {side: 'r', head: true, low: true}, Le: Edge = {side: 'l', head: true, low: true}, Pl: Edge = {side: 'l', head: false, low: false}, Pr: Edge = {side: 'r', head: false, low: false};
const HOUSES: Spec[] = [
  row(0, 7.7, 'greyBrick', 17.2, ['frr', 'rbr', 'fff', 'rrr'], Lh, 'A'), row(7.7, 15.2, 'greyBrick', 17.2, ['rrr', 'rrr', 'rfr', 'rrr'], Lh, 'C'), row(15.2, 22.9, 'greyBrick', 16.7, ['rrf', 'rrb', 'rrr', 'brr'], Le, 'B'),
  row(22.9, 30.3, 'brick', 16.7, ['frr', 'rrr', 'brb', 'rrb'], Pl, 'A'), row(30.3, 37.8, 'brick', 16.95, ['rrr', 'rrr', 'rff', 'rrr'], Pr, 'C'), row(37.8, 45.9, 'brick', 16.7, ['rrl', 'rrr', 'rrb', 'rrr'], Pr, 'B'),
  row(54.9, 62.5, 'blue', 16.6, ['rrr', 'frr', 'rrf', 'frr'], Pl, 'A'), row(62.5, 70, 'blue', 16.6, ['rrr', 'rrr', 'rfr', 'rrr'], Pr, 'D'), row(70, 77.6, 'blue', 16.6, ['rrl', 'rrb', 'rrl', 'brr'], Pr, 'B'),
  row(77.6, 85.2, 'ochre', 17, ['lrf', 'rrr', 'rrb', 'rrr'], Pr, 'A'), row(85.2, 92.7, 'ochre', 17, ['frr', 'rrr', 'rrr', 'rrr'], Pl, 'C'), row(92.7, 100.1, 'ochre', 17, ['rrr', 'rrr', 'brb', 'rrr'], Pl, 'B'),
  row(100.1, 107.6, 'pink', 16.35, ['ffr', 'rrr', 'fff', 'rrr'], Lh, 'A'), row(107.6, 115.1, 'pink', 16.75, ['frr', 'rrr', 'fff', 'rrr'], Lh, 'D'), row(115.1, 123.05, 'pink', 16.75, ['fff', 'frl', 'frf', 'fbb'], Le, 'B'),
];

/** chequered end walls: per storey a word over the columns `ts` */
const CHECK = (c: Col, ts: number[], rows: string[], blind: Col, low: Item[], edge: Col | null, more: Partial<Design> = {}): Design => {
  const all = rows.flatMap((s, k) => [...s].map((x, i) => [x, ts[i], ROW[k], 1.45] as [string, number, number, number]));
  return {...BASE, wall: c, items: [...all.flatMap(([k, t, y, w]) => cell(k, t, y, w, blind)), ...low], extra: rails(all), coping: [0.12, 0.06, c],
    boxes: [...(more.boxes ?? []), ...(edge ? all.filter(x => x[0] !== '.' && x[0] !== 'p').flatMap(([, t, y]) => [[t - 1.05, t - 0.73, y, y + H, 0.035, edge], [t - 1.05, t + 0.73, y + H + 0.02, y + H + 0.26, 0.035, edge]] as Boxes) : [])]};
};
const low = (ts: number[], y: C = [1.5, 3.6]): Item[] => ts.map(t => ({t, w: 1.45, y, cols: 2}));

/** the water side of a house up to the third floor, balconies on every storey */
const WATER = (c: Col, W: number, k: number): Design => { const m = (t: number) => k % 2 ? W - t : t, r = ROW.slice(0, 2);
  return {...BASE, wall: c, base: [1.2, 'concrete'], items: [...r.flatMap(y => [{t: m(2.45), w: 3.1, y: [y - 0.1, y + H] as C, kind: 'balcony' as const, bw: 4.4, deep: 1.7, cols: 3, rail: 'glass' as const, slab: 'concrete' as const}, {t: m(5.9), w: 1.7, y: [y, y + H] as C, cols: 2}]),
    {t: m(2.45), w: 3.2, y: [1.35, 3.55], cols: 3}, {t: m(5.9), w: 1.7, y: [1.35, 3.55], cols: 2}], extra: (b, F) => rail(b, F, 0.08, F.len - 0.08, L2, -0.12, 'glass', 'bronze', false)}; };
const STEP = (c: Col, W: number, y: number, rl?: number): Design => ({...BASE, wall: c, items: grid([[W * 0.3, 2.9], [W * 0.75, 2.3]], [[y + 0.12, y + 2.4]], {cols: 3}), ...(rl ? {extra: (b, F) => rail(b, F, 0.08, F.len - 0.08, rl, -0.12, 'glass', 'bronze', false)} : {})});

export function buildLibauPark(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), V1 = 12.4, V2 = 15, V3 = 17.8, D = 20;
  beginParts();
  const NE_L = CHECK('green', [2.3, 4.8, 7.4, 9.9, 12.3], ['frprr', 'prfrr', 'ffprr', 'rprpr'], 'gold', [{t: 2.3, w: 1.65, y: [1.2, 3.5], kind: 'panel', c: 'gold'}, {t: 5.1, w: 1.1, y: [0.05, 2.6], kind: 'door', c: 'glass'}, {t: 8.6, w: 4, y: [0.05, 2.75], kind: 'gate'}, {t: 12.3, w: 1.4, y: [1.4, 3.5], kind: 'panel', c: 'gold'}], null);
  const NE_R = CHECK('greyBrick', [1.95, 4.5], ['rp', 'pr', 'pf', 'pr'], 'concrete', low([1.95, 4.5]), null);
  const SW = CHECK('pink', [2.1, 4.6, 7.2, 10.2, 13.1, 15.5, 17.9], ['r.r.rrr', '.r.rrrr', 'r.r.rrr', 'rr.r.rr'], 'stone', low([2.1, 4.6, 7.2, 10.2, 15.5], [0.5, 3.6]), 'stone');
  const TOWER = (c: Col, W: number): Design => CHECK(c, [1.6, 4, 6.4].map(t => t * W / 8), ['rrr', 'rrr', 'rrr', 'rrr'], 'gold', [1.6, 4, 6.4].map(t => ({t: t * W / 8, w: 1.7, y: [1.3, 3.5] as C, kind: 'panel' as const, c: 'gold' as Col})), null);
  const gapSide = (c: Col, rows: string[]): Design => CHECK(c, [1.9, 5, 8.1, 10.9], rows, 'stone', low([1.9, 5, 8.1, 10.9], [1.3, 3.6]), null);
  const cut = (d: Design, from: number, to: number): Design => ({...d, items: d.items!.filter(i => i.t - i.w / 2 > from && i.t + i.w / 2 < to).map(i => ({...i, t: i.t - from})), boxes: [], extra: undefined});
  const tower = {0: 8.4, 14: 8} as Record<number, number>;
  HOUSES.forEach((h, n) => {
    const W = h.z - h.a, prev = HOUSES[n - 1], next = HOUSES[n + 1], c = h.c, first = n === 0, last = n === HOUSES.length - 1;
    const side = (o: Spec | undefined, near: boolean): MassWall => near && o ? (h.top > o.top + 0.02 ? {d: 'plain', from: o.top} : 'none') : 'none';
    const joinP = !!prev && Math.abs(prev.z - h.a) < 0.1, joinN = !!next && Math.abs(next.a - h.z) < 0.1;
    // ring from the viewer's left on the park side: front, far side, water side, near side
    const L: MassWall = first ? {...NE_R, items: NE_R.items!.map(i => ({...i, t: i.t})), } : joinP ? side(prev, true) : gapSide(c, ['r.rr', 'rr.r', 'r.rr', '.rrr']);
    const R: MassWall = last ? 'none' : joinN ? side(next, true) : gapSide(c, ['rr.r', 'r.rr', '.rrr', 'rr.r']);
    const front = HOUSE(c, W, h.rows, h.e, h.g);
    if (first) { // the bridge end: dark grey to 6.8 m deep, the brown corner house behind it down to the water
      const t1 = tower[0];
      buildMass(b, at, {ring: [T(0, 0), T(W, 0), T(W, 6.8), T(0, 6.8)], top: h.top, c, walls: [front, side(next, true), {d: 'plain', from: 16.6}, L]});
      buildMass(b, at, {ring: [T(0, 6.8), T(W, 6.8), T(t1, 6.8), T(t1, D), T(0, D)], top: 16.6, c: 'green', walls: ['none', 'none', {d: CHECK('green', [3.4, 6.4], ['..', '..', '..', '.r'], 'gold', [], null), from: V2 > 0 ? 0 : 0}, TOWER('green', t1), NE_L]});
      return;
    }
    if (last) {
      const s = W - tower[14];
      buildMass(b, at, {ring: [T(h.a, 0), T(h.z, 0), T(h.z, D), T(h.a + s, D), T(h.a, D)], top: h.top, c, walls: [front, SW, TOWER(c, W), 'none', {...CHECK(c, [], [], 'stone', [], null), items: [{t: 1.5, w: 1.4, y: [ROW[3], ROW[3] + H]}, {t: 3.6, w: 1.2, y: [ROW[2], ROW[2] + H]}]}]});
      return;
    }
    const a = n === 1 ? tower[0] : h.a, w = h.z - a;
    buildMass(b, at, {ring: [T(h.a, 0), T(h.z, 0), T(h.z, V1), T(h.a, V1)], top: h.top, c, walls: [front, R === 'none' || typeof R === 'object' && 'from' in R ? R : cut(R as Design, 0, V1), {d: STEP(c, W, L1), from: L1}, L === 'none' || typeof L === 'object' && 'from' in L ? L : L]});
    const sm = (d: MassWall, len: number, y1: number): MassWall => d === 'none' || typeof d !== 'object' || 'from' in d ? 'none' : {...BASE, wall: c, items: grid([[len / 2, 1.3]], [[1.3, 3.6], ...ROW.map(y => [y, y + H] as C)].filter(y => y[1] < y1 - 0.2) as C[], {cols: 2})};
    buildMass(b, at, {ring: [T(a, V1), T(h.z, V1), T(h.z, V2), T(a, V2)], top: L1, c, roof: 'concrete', walls: ['none', sm(R, V2 - V1, L1), {d: STEP(c, w, L2, L1), from: L2}, sm(L, V2 - V1, L1)]});
    buildMass(b, at, {ring: [T(a, V2), T(h.z, V2), T(h.z, V3), T(a, V3)], top: L2, c, roof: 'concrete', walls: ['none', sm(R, V3 - V2, L2), WATER(c, w, n), sm(L, V3 - V2, L2)]});
  });
  endParts(b);
}
