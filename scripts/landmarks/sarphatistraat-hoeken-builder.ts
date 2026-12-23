/**
 * Three more buildings beside the Sarphatistraat: the ochre corner of the Roetersstraat of 1993, with its round balconies and glass stair, and
 * two old fronts with new houses behind them, one with white pilasters and one of brown brick with stone lines and arched windows.
 *
 * Metres read off grids over the panoramas of 14 January 2019 and 18 March 2021, CC BY 4.0; roof heights from AHN. Guessed: the rear walls, and
 * the right-hand bay of the arched front, which a tree hides below the second floor.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, pipe, slab, type P2} from './modern-front-kit';
import {archHead, extrude, frontFrame, lidDormer, pitched, span, tier, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {edgeFrame} from './outline-block-kit';

const local = (pts: P2[], o: P2): P2[] => pts.map(([p, q]) => [p - o[0], q - o[1]]), W = (p: P2): P2 => [p[0], -p[1]];
const sash = {frame: 'stone', edge: 0.09, sill: 'stone'} as const;

export function buildSarphatiRoeterhoek(tools: BuildingTools) {
  const b = up(tools, -0.88, -0.84), ring = local([[-1444.56, -444.96], [-1450.44, -426.77]], [-1449.69, -445.536]), {G, at} = edgeFrame([ring[0], ring[1], [ring[0][0] - 10, ring[0][1]]], 0);
  // the whole plan in metres along the Roetersstraat front (t) and behind it (v)
  const plan = (q: P2[]): P2[] => q.map(([t, v]) => at(t, v)), fr = (p: P2, q: P2) => G.fr(at(...p), at(...q)), s8 = (s: number): P2 => [-1.32 + 0.195 * s, 6.64 - 0.981 * s];
  const FOOT = 3.95, rows = [4.8, 7.45, 10.1, 12.75], TOP = 15.4, win = (t0: number, t1: number, y: number, cols: number): Light => span(t0, t1, y, 1.6, {...sash, cols, bars: [0.4]});
  const corner: P2[] = [s8(1.3), s8(5.87), [-0.06, 0.36], [0.32, 0.03], [0.95, 0]], back: P2[] = [[9.1, 9.7], [0.5, 9.7], [0.5, 5.6]];
  const round = (y: number): Record<number, Light[]> => ({0: [span(0.15, 1.1, y, 1.6, {...sash, bars: [0.4]}), span(3.3, 4.5, y, 1.6, {...sash, bars: [0.4]})], 1: [span(0.04, 0.48, y, 1.6, {frame: 'stone', edge: 0.05})], 2: [span(0.04, 0.46, y, 1.6, {frame: 'stone', edge: 0.05})], 3: [span(0.04, 0.6, y, 1.6, {frame: 'stone', edge: 0.05})]});
  const merge = (all: Record<number, Light[]>[]) => { const o: Record<number, Light[]> = {}; for (const r of all) for (const [k, l] of Object.entries(r)) (o[Number(k)] ??= []).push(...l); return o; };
  // tall corner: brick foot with the café, five floors of ochre render over it
  tier(b, G, plan([...corner, [9.1, 0], ...back]), -9, FOOT, 'greyBrick', {0: [span(0.2, 3.2, 0.5, 2.9, {frame: 'stone', cols: 4, bars: [2.0], shop: true}), span(3.5, 4.45, 0.1, 3.3, {frame: 'stone', bars: [2.3], shop: true})], 4: [span(0.3, 3.9, 0.45, 2.9, {frame: 'bronze', cols: 3, bars: [2.1], shop: true}), span(4.3, 7.8, 0.45, 2.9, {frame: 'bronze', cols: 3, bars: [2.1], shop: true})], 7: [span(0.4, 3.6, 0.5, 2.8, {frame: 'stone', cols: 3, bars: [2.0], shop: true})]}, 'slate');
  const doors = rows.concat(TOP).map(y => span(1.45, 3.6, y - 0.6, 2.2, {frame: 'stone', cols: 3, edge: 0.08}));
  tier(b, G, plan([...corner, [9.1, 0], ...back]), FOOT, 17.5, 'brick', merge([...rows.concat(TOP).map(round), {4: [...rows.map(y => win(3.6, 6.95, y, 4)), win(0.25, 1.2, TOP, 1)], 7: doors}]), 'slate');
  // lower half: four floors, then two set back under one roof lid
  const low: P2[] = [[9.1, 0], [19.1, 0], [19.1, 9.7], [9.1, 9.7]], L = 10;
  tier(b, G, plan(low), -9, FOOT, 'greyBrick', {0: [span(0.5, 4.6, 0.45, 2.9, {frame: 'bronze', cols: 4, bars: [2.1], shop: true}), span(5.0, 9.4, 0.45, 2.9, {frame: 'bronze', cols: 4, bars: [2.1], shop: true})]}, 'slate');
  const F0 = fr([9.1, 0], [19.1, 0]), group = (t: number, y: number): Light[] => [win(t, t + 1.25, y, 2), span(t + 1.4, t + 2.6, y - 0.55, 2.15, {frame: 'stone', cols: 2, edge: 0.09}), win(t + 2.75, t + 4.0, y, 2)];
  tier(b, G, plan(low), FOOT, 12.35, 'brick', {0: rows.slice(0, 3).flatMap(y => [...group(0.55, y), ...group(5.35, y)]), 2: rows.slice(0, 3).flatMap(y => [win(1, 3, y, 2), win(6, 8, y, 2)])}, 'slate');
  for (const y of rows.slice(0, 3)) for (const t of [1.9, 6.7]) balcony(b, F0, t, 1.3, 0.22, y - 0.62, {slab: 'concrete', slabT: 0.1, railH: 0.95, rail: 'bronze'});
  tier(b, G, plan([[9.05, 1.3], [19.05, 1.3], [19.05, 9.65], [9.05, 9.65]]), 12.3, 16.55, 'brick', {0: [12.6, 14.75].flatMap(y => [span(0.6, 4.7, y, 1.65, {frame: 'stone', cols: 4}), span(5.3, 9.5, y, 1.65, {frame: 'stone', cols: 4})]), 2: [span(1, 9, 12.9, 1.7, {frame: 'stone', cols: 6})]}, 'slate');
  slab(b, fr([9.1, 1.3], [19.1, 1.3]).f, L / 2, 14.36, L - 0.1, 0.16, 1.15, 'concrete', -0.02);
  for (const y of [12.36, 14.52]) balcony(b, fr([9.1, 1.3], [19.1, 1.3]), 0.1, L - 0.2, 1.12, y, {slab: 'concrete', slabT: 0.05, railH: 0.9, rail: 'bronze'});
  tier(b, G, plan([[9.16, -0.12], [19.05, -0.12], [19.05, 9.6], [9.16, 9.6]]), 16.6, 16.95, 'greyBrick', {}, 'slate');
  // roof lid of the tall corner, following the round corner
  tier(b, G, plan([[-1.35, 5.6], [-0.36, 0.75], [-0.18, 0.18], [0.25, -0.17], [0.95, -0.2], [9.1, -0.2], [9.1, 9.6], [-0.6, 9.6], [-1.45, 6.6]]), 17.55, 17.85, 'greyBrick', {}, 'slate');
  // round balconies on both sides of the glass stair
  const R = fr([0.5, 9.7], [0.5, 5.6]), A = fr([0.2, 14], [0.2, 10.35]);
  for (const y of rows.concat(TOP)) balcony(b, R, 1.45, 2.62, 1.75, y - 0.65, {slab: 'brick', slabT: 0.32, railH: 1.0, steps: 4, rLeft: 1.3, rRight: 0.15, rail: 'greyBrick'});
  for (const y of rows) balcony(b, A, 0.03, 3.4, 1.5, y - 0.65, {slab: 'brick', slabT: 0.32, railH: 1.0, steps: 4, rLeft: 0.1, rRight: 1.3, rail: 'greyBrick'});
  tier(b, G, plan([[0.1, 10.32], [0.1, 8.4], [3, 8.4], [3, 10.32]]), -9, 13.4, 'bronze', {0: [span(0.25, 1.65, 0.1, 2.5, {frame: 'blue', back: 'blue'}), ...[2.9, 5.5, 8.1, 10.7].map(y => span(0.17, 1.75, y, 2.45, {frame: 'greyBrick', cols: 2, bars: [1.2], depth: 0.1}))]}, 'slate');
  // the low wing to the left
  const wing: P2[] = [[-1.3, 19.9], [-1.39, 14], [9.05, 14], [9.05, 19.9]], pair = (y: number): Light[] => [span(0.75, 1.65, y, 1.75, {...sash, bars: [0.4]}), span(3.55, 5.7, y, 1.6, {...sash, at: [0.7], bars: [0.4]})];
  tier(b, G, plan(wing), -9, 3.6, 'greyBrick', {0: pair(1.75)}, 'slate'); tier(b, G, plan(wing), 3.6, 12.4, 'brick', {0: [4.9, 7.6, 10.4].flatMap(pair)}, 'slate');
  tier(b, G, plan([[-1.42, 19.85], [-1.51, 13.96], [9, 13.96], [9, 19.85]]), 12.44, 12.72, 'greyBrick', {}, 'slate');
  const mid: P2[] = [[0.2, 13.96], [0.2, 10.35], [9, 10.35], [9, 13.96]];
  tier(b, G, plan(mid), -9, FOOT, 'greyBrick', {0: [span(0.4, 3.2, 1.7, 1.7, {frame: 'stone', cols: 3})]}, 'slate'); tier(b, G, plan(mid), FOOT, 15.0, 'brick', {0: rows.slice(0, 4).map(y => span(0.35, 3.25, y - 0.6, y > 12 ? 2.1 : 2.2, {frame: 'stone', cols: 3})), 3: [span(1, 4, 12.95, 1.6, {frame: 'stone', cols: 3})]}, 'slate');
  tier(b, G, plan([[-0.6, 14.1], [-1.0, 13.2], [-1.0, 11.6], [-0.5, 10.5], [8.9, 10.5], [8.9, 14.1]]), 15.04, 15.3, 'greyBrick', {}, 'slate');
  tier(b, G, plan([[9.15, 9.75], [19, 9.75], [19, 13.5], [9.15, 13.5]]), -9, 4.3, 'greyBrick', {2: [span(1, 9, 0.6, 2.6, {frame: 'stone', cols: 6})]}, 'slate');
  // awnings and the pale line over the shops
  for (const [p, q] of [[1.2, 4.9], [5.2, 8.8]] as P2[]) slab(b, fr([0.95, 0], [9.1, 0]).f, (p + q) / 2 - 0.95, 3.45, q - p, 0.32, 0.5, 'bronze', -0.02);
  slab(b, fr(corner[0], corner[1]).f, 1.7, 3.5, 3.2, 0.3, 0.6, 'green', -0.02);
}

export function buildSarphatiSpinozahuis(tools: BuildingTools) {
  const b = up(tools, 0, 0), ring = local([[-784.82, -232.01], [-791.1, -236.15], [-785.19, -245.14], [-778.91, -241.01]], [-786.213, -238.082]), {G, F, L, at} = edgeFrame(ring, 0), P = frontFrame(W(ring[0]), W(ring[1])).G, D = edgeFrame(ring, 1).L, H = 12.35;
  const w = (t: number, y: number, h: number): Light => span(t - 0.56, t + 0.56, y, h, {...sash, bars: [h - 0.6]}), ts = [1.65, 3.85, 6.07];
  tier(b, G, ring, -9, H, 'brick', {0: [w(1.65, 0.35, 1.35), w(3.85, 0.35, 1.35), w(1.65, 2.6, 2.05), w(3.85, 2.6, 2.05), span(5.5, 6.64, 0.1, 4.55, {frame: 'greyBrick', back: 'greyBrick', depth: 0.75, bars: [3.3]}), ...[5.75, 9.05].flatMap(y => [w(1.65, y, 2.0), span(3.29, 4.41, y - 0.35, 2.35, {...sash, sill: false, cols: 2, bars: [1.75]}), w(6.07, y, 2.0)])],
    2: [0.6, 2.9, 6, 9.3].flatMap(y => [1.4, 3.7, 6].map(t => span(t - 0.55, t + 0.55, y, 1.7, {...sash, bars: [1.2]})))}, 'slate');
  archHead(b, F, 6.07, 1.14, 4.65, 0.57, 'brick', 0.006);
  for (let i = 0; i < 4; i++) slab(b, F.f, 6.07, 0.1, 1.0, 0.24 + i * 0.24, 0.16, 'concrete', -0.2 - i * 0.16);
  // white pilasters, lines and lintels
  for (const t of [0.24, 2.78, 4.92, L - 0.24]) { slab(b, F.f, t, 2.05, 0.36, H - 2.1, 0.1, 'stone', -0.01); slab(b, F.f, t, H - 0.75, 0.42, 0.5, 0.3, 'stone', -0.01); }
  const gaps: P2[] = [[0.42, 2.6], [2.96, 4.74], [5.1, L - 0.42]];
  for (const [p, q] of gaps) { for (const y of [5.0, 8.3]) slab(b, F.f, (p + q) / 2, y, q - p, 0.22, 0.07, 'stone', -0.01); if (p < 5) slab(b, F.f, (p + q) / 2, 1.85, q - p, 0.24, 0.12, 'stone', -0.01); }
  for (const y of [6.55, 9.9]) for (const [p, q] of [[0.43, 1.05], [2.24, 2.59], [5.12, 5.48], [6.66, L - 0.43]]) slab(b, F.f, (p + q) / 2, y, q - p, 0.16, 0.05, 'stone', -0.01);
  for (const [y, all] of [[4.72, false], [7.82, true], [11.12, true]] as [number, boolean][]) for (const t of all ? ts : ts.slice(0, 2)) for (const d of [-0.55, 0, 0.55]) slab(b, F.f, t + d, y, 0.2, d ? 0.26 : 0.34, 0.06, 'stone', -0.01);
  balcony(b, F, 2.5, 2.7, 0.8, 5.3, {slab: 'concrete', slabT: 0.2, railH: 0.95, rail: 'greyBrick'}); balcony(b, F, 2.5, 2.7, 0.8, 8.6, {slab: 'concrete', slabT: 0.2, railH: 0.95, rail: 'stone'});
  for (const y of [4.75, 8.05]) for (const t of [2.78, 4.92]) slab(b, F.f, t, y, 0.26, 0.36, 0.55, 'stone', 0.08);
  slab(b, F.f, L / 2, H - 0.02, L - 0.02, 0.28, 0.5, 'stone', -0.05); slab(b, F.f, L / 2, H + 0.24, L, 0.2, 0.62, 'stone', -0.05); pipe(b, F, L - 0.02, 0.3, H - 0.3, 'greyBrick');
  pitched(b, P, [0.03, L - 0.03, 0.05, D - 0.1], H + 0.4, {kind: 'pitched', ridge: 15.1, c: 'slate', over: 0.02, run: 1.3, hipL: 0.1, hipR: 0.1}, 'brick');
  lidDormer(b, P, {t: 3.85, y: H + 0.42, w: 1.7, h: 1.75, v: -0.02, back: 2, cols: 2}); extrude(b, P, [[2.8, H + 2.22], [4.9, H + 2.22], [3.85, H + 2.85]], 'v', -0.2, 1.2, 'stone'); slab(b, F.f, 3.85, H + 2.55, 0.16, 1.25, 0.16, 'stone', 0.06);
}

export function buildSarphatiKadehuis(tools: BuildingTools) {
  const b = up(tools, 0, 0), ring = local([[-973.86, -239.35], [-979.49, -236.03], [-986.48, -248.02], [-980.83, -251.31]], [-980.915, -244.966]), {G, F, L, at} = edgeFrame(ring, 0), P = frontFrame(W(ring[0]), W(ring[1])).G, D = 9.6, H = 15.1;
  const ts = [1.4, 3.27, 5.14], w = (t: number, y: number, h: number): Light => span(t - 0.55, t + 0.55, y, h, {...sash, cols: 2, bars: [h - 0.62]}), box = [at(0, 0), at(L, 0), at(L, D), at(0, D)] as P2[], hs: P2[] = [[2.25, 2.0], [5.4, 2.1], [8.5, 2.1], [11.45, 1.8]];
  tier(b, G, box, -9, H, 'brick', {0: [...hs.flatMap(([y, h], r) => ts.filter((_, i) => r || i < 2).map(t => w(t, y, h))), ...ts.slice(0, 2).map(t => span(t - 0.5, t + 0.5, 0.3, 1.1, {frame: 'greyBrick', cols: 2, edge: 0.06})), span(4.6, 5.68, 0.1, 4.15, {frame: 'greyBrick', back: 'greyBrick', bars: [2.6], depth: 0.4})], 2: [0.5, 3.2, 6.2, 9.2, 12.2].flatMap(y => ts.map(t => span(t - 0.6, t + 0.6, y, 1.8, {...sash, bars: [1.3]})))}, 'slate');
  for (const [r, [y, h]] of hs.entries()) for (const [i, t] of ts.entries()) { archHead(b, F, t, 1.1, y + h, 0.5, 'brick', 0.006); if (r || i < 2) slab(b, F.f, t, y + h + 0.03, 0.2, 0.3, 0.06, 'stone', -0.01); }
  // stone lines between the windows
  for (const [y, h] of hs) for (const d of [0.35, 0.95, 1.55]) if (d < h) for (const [p, q] of [[0.03, 0.82], [1.98, 2.69], [3.85, 4.56], [5.72, L - 0.03]]) slab(b, F.f, (p + q) / 2, y + d, q - p, 0.14, 0.05, 'stone', -0.01);
  for (const y of [4.75, 7.95, 11.05, 13.6]) slab(b, F.f, L / 2, y, L - 0.04, 0.2, 0.07, 'stone', -0.01); slab(b, F.f, 2.3, 1.7, 4.4, 0.22, 0.09, 'stone', -0.01);
  for (const y of [5.02, 8.2]) { balcony(b, F, 2.1, 2.35, 0.8, y, {slab: 'stone', slabT: 0.18, railH: 0.95, rail: 'greyBrick'}); for (const t of [2.35, 4.2]) slab(b, F.f, t, y - 0.62, 0.22, 0.42, 0.5, 'stone', 0.07); }
  // cornice on small blocks, the steep roof and the brick gable with its arched window
  for (let i = 0; i < 9; i++) slab(b, F.f, 0.35 + i * (L - 0.7) / 8, H - 0.5, 0.18, 0.46, 0.24, 'stone', -0.01); slab(b, F.f, L / 2, H - 0.05, L - 0.02, 0.36, 0.42, 'stone', -0.05);
  pitched(b, P, [0.03, L - 0.03, 0.05, D - 0.1], H + 0.33, {kind: 'pitched', ridge: 19.4, c: 'slate', over: 0.02, run: 1.7, hipL: 0.1, hipR: 0.1}, 'brick');
  tier(b, G, [at(1.95, -0.05), at(4.6, -0.05), at(4.6, 2.6), at(1.95, 2.6)], H + 0.3, 17.75, 'brick', {0: [span(0.78, 1.87, H + 0.55, 1.65, {...sash, cols: 2, bars: [1.1]})]}, 'slate'); const gable = G.fr(at(1.95, -0.05), at(4.6, -0.05)); archHead(b, gable, 1.325, 1.09, H + 2.2, 0.5, 'brick', 0.006);
  slab(b, gable.f, 1.325, 17.72, 2.85, 0.2, 0.14, 'stone', -0.5); tier(b, G, [at(2.35, -0.03), at(4.2, -0.03), at(4.2, 1.6), at(2.35, 1.6)], 17.7, 18.65, 'brick', {}, 'slate'); slab(b, gable.f, 1.325, 18.62, 2.05, 0.2, 0.14, 'stone', -0.5);
  extrude(b, P, [[2.55, 18.8], [4.0, 18.8], [3.27, 19.5]], 'v', -0.03, 0.5, 'stone');
  tier(b, G, [at(0.1, D - 0.05), at(L - 0.1, D - 0.05), at(L - 0.1, 13.85), at(0.1, 13.85)], -9, 7.6, 'brick', {2: [0.4, 4.2].map(y => span(0.9, L - 1.1, y, 2.3, {...sash, cols: 4}))}, 'slate');
}
