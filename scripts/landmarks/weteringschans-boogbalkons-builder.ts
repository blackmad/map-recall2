/**
 * Two blocks of flats of 1985 and 1986 either side of the Weteringschans near the Weteringcircuit, one design: brown brick, windows with side lights
 * under white lintels, and stacks of curved grey balconies set back under a white arch, held by black rods.
 *
 * Built on their outlines by outline-block-kit.ts; the arched stacks are notches in the wall with their own balconies (`arches`). Wall items are metres
 * read off grids over the panoramas of 19 March 2021, 10 January 2020 and 4 December 2024, CC BY 4.0. Roofs from AHN's surface model: the top floor stands back.
 * Guessed: the yard sides.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, strut, type Col, type P2} from './modern-front-kit';
import {archHead, extrude, frontFrame, span, tier, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {edgeFrame, outlineBlock, type Item, type Look, type Notch, type Range} from './outline-block-kit';

const same = (floors: string, kind: string, ...at: Range[]): Item[] => at.map(([p, q]) => [p, q, floors, kind]);
const LOOK: Look = {rows: [[2.15, 3.75], [4.85, 6.65], [7.7, 9.5], [10.5, 12.1]], band: 3.9, H: 13.5, first: 4.4, upper: 'brick', lower: 'brick', rail: 'stone', stairFrame: 'greyBrick', door: 'greyBrick', door2: 'bronze', line: false, lintel: true, sideLight: 0.42};
const DEEP = 1.7;
/** Stacks of curved balconies in an arched recess, left and right as on the photo sheet (half a metre margin). Returns the recesses to cut and the glass behind them. */
function arches(b: BuildingTools, ring: P2[], e: number, at: Range[], o: {top?: number; step?: number} = {}): {notches: Notch[]; items: Item[]} {
  const {F} = edgeFrame(ring, e), world = ([x, y]: P2): P2 => [x, -y], {G} = frontFrame(world(ring[e]), world(ring[(e + 1) % ring.length])), top = o.top ?? 12.5, rise = 0.75;
  for (const [p, q] of at) {
    const t0 = p - 0.5, t1 = q - 0.5, m = (t0 + t1) / 2, w = t1 - t0;
    archHead(b, F, m, w, top, rise, 'brick');
    for (let i = 0; i < 8; i++) { // the white arch over it
      const c = (j: number, r: number): P2 => [m - Math.cos(j * Math.PI / 8) * (w / 2 + r), top - rise + Math.sin(j * Math.PI / 8) * (rise + r) + 0.02];
      extrude(b, G, [c(i + 1, 0), c(i + 1, 0.16), c(i, 0.16), c(i, 0)], 'v', -0.07, 0.06, 'stone');
    }
    for (let r = 0; r < 3; r++) balcony(b, F, t0 + 0.055, w - 0.11, DEEP + 0.42, LOOK.first! + r * 2.85, {o0: -DEEP, slab: 'stone', slabT: 0.24, railH: 0.95, steps: 3, rLeft: Math.min(1.25, w / 2 - 0.1), rRight: Math.min(1.25, w / 2 - 0.1), parapet: 'greyBrick'});
    for (const s of [-1, 1]) { const t = m + s * w * 0.26, x = F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * 0.5, z = F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * 0.5; strut(b, [x, 4.0, z], [x, 11.95, z], 0.06, 'bronze', 4); }
  }
  return {notches: at.map(([p, q]) => ({e, t: [p - 0.5, q - 0.5], d: DEEP, y: [LOOK.band, top]})), items: at.map(([p, q]): Item => [p + 0.35, q - 0.35, '123', 'f'])};
}
/** Round white columns before a wall, foot to top. */
function columns(b: BuildingTools, ring: P2[], e: number, ts: number[], y1 = 3.9, r = 0.2, out = 0.12) {
  const {F} = edgeFrame(ring, e); for (const t of ts) { const x = F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * out, z = F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * out; strut(b, [x, -0.4, z], [x, y1, z], r, 'stone', 6); }
}
/** The top floor, standing back behind the edge of the roof, with a pair of windows every three metres. */
function attic(b: BuildingTools, ring: P2[], y0: number, y1: number, c: Col) {
  const {G} = edgeFrame(ring, 0), lights: Record<number, Light[]> = {};
  ring.forEach((_, e) => { const L = edgeFrame(ring, e).L, n = Math.floor(L / 3.2); if (L > 4) lights[e] = Array.from({length: n}, (_x, i) => span((i + 0.5) * L / n - 0.8, (i + 0.5) * L / n + 0.8, y0 + 0.55, 1.35, {cols: 2, frame: 'stone', edge: 0.08})); });
  tier(b, G, ring, y0, y1, c, lights, 'slate');
}
/** White dormer with three lights and a sloping lid, over two windows. */
function lantern(b: BuildingTools, ring: P2[], e: number, t0: number, t1: number) {
  const {G, at} = edgeFrame(ring, e), w = t1 - t0;
  tier(b, G, [at(t0, 0.05), at(t1, 0.05), at(t1, 1.8), at(t0, 1.8)], 13.3, 14.95, 'stone', {0: [0, 1, 2].map(i => span(0.2 + i * (w - 0.4) / 3 + 0.06, 0.2 + (i + 1) * (w - 0.4) / 3 - 0.06, 13.65, 1.15, {frame: 'stone', edge: 0.06}))}, 'slate');
  tier(b, G, [at(t0 + 0.45, 0.45), at(t1 - 0.45, 0.45), at(t1 - 0.45, 1.6), at(t0 + 0.45, 1.6)], 14.7, 15.6, 'greyBrick', {}, 'slate');
}
const local = (pts: P2[], o: P2): P2[] => pts.map(([p, q]) => [p - o[0], q - o[1]]);

export function buildWeteringschansBoogbalkonsNoord(tools: BuildingTools) {
  const b = up(tools, -0.13, -0.33), o: P2 = [-2839.817, -706.169];
  const ring = local([[-2861.57, -719.11], [-2835.38, -721.73], [-2829.33, -716.79], [-2827.86, -702.14], [-2829.61, -701.96], [-2830.75, -700.51], [-2838.2, -699.76], [-2839.61, -700.97], [-2841.37, -700.92], [-2841.86, -705.8], [-2855.47, -704.44], [-2855.62, -705.87], [-2860.14, -705.42]], o);
  const S = arches(b, ring, 0, [[2.8, 5.8], [6.35, 9.0], [15.05, 17.7], [23.4, 26.1]]), O = arches(b, ring, 2, [[0.75, 3.25], [8.35, 11.3]]);
  outlineBlock(b, {name: '165036', ring, party: [12], notches: [...S.notches, ...O.notches], walls: {
    0: {items: [...same('123', 'b', [0.65, 2.45], [9.7, 11.6], [12.4, 14.3], [18.4, 20.3], [20.9, 22.8]), ...same('0', 'P', [0.65, 2.45], [2.95, 5.65], [6.6, 8.8], [9.7, 11.6], [12.4, 14.3], [15.2, 17.5]), [18.5, 22.6, '', 'D'], [23.4, 26.0, '', 'K'], ...S.items]},
    1: {items: [...same('123', 'n', [1.4, 2.3], [2.6, 3.2]), ...same('123', 'b', [4.8, 6.6]), ...same('', 'X', [1.2, 3.5], [4.3, 7])]},
    2: {items: [...same('123', 'b', [3.7, 5.5], [6, 7.9], [11.9, 13.7]), [0.9, 2.3, '', 'X'], [3.1, 6.5, '', 'X'], [7.6, 9.5, '', 'X'], [12, 13.4, '', 'V'], ...O.items]}}}, LOOK);
  columns(b, ring, 0, [5.55, 17.4, 22.6, 24.0, 25.4], 3.95); columns(b, ring, 1, [0.4, 3.4, 7.2]); columns(b, ring, 2, [2.1, 6.55]);
  slab(b, edgeFrame(ring, 0).F.f, 21.8, 3.82, 8.6, 0.26, 0.14, 'stone', -0.02); slab(b, edgeFrame(ring, 2).F.f, 5.2, 3.82, 10.2, 0.26, 0.14, 'stone', -0.02); slab(b, edgeFrame(ring, 1).F.f, 3.9, 3.82, 7.6, 0.26, 0.14, 'stone', -0.02);
  attic(b, local([[-2861.2, -716.7], [-2836.2, -719.2], [-2831.5, -715.4], [-2830.4, -704.3], [-2832, -702.9], [-2838, -702.3], [-2839.8, -707.9], [-2859.9, -706]], o), 13.4, 15.65, 'slate');
  lantern(b, ring, 0, 18.1, 21.9); lantern(b, ring, 2, 3.5, 7.1);
}

export function buildWeteringschansBoogbalkonsZuid(tools: BuildingTools) {
  const b = up(tools, -0.05, -0.25), o: P2 = [-2868, -750];
  const ring = local([[-2895.37, -725.82], [-2900.07, -736.8], [-2879.89, -744.93], [-2880.11, -755.85], [-2884.12, -766.72], [-2882.77, -766.27], [-2882.18, -768.16], [-2868.26, -763.33], [-2867.73, -736.89]], o);
  const Z = arches(b, ring, 6, [[3.65, 6.35]]), O = arches(b, ring, 7, [[3.0, 5.8], [9.05, 11.75], [14.75, 17.4], [20.4, 23.1]]), N = arches(b, ring, 8, [[9.3, 12.0]]);
  outlineBlock(b, {name: '165002', ring, party: [0, 3], notches: [...Z.notches, ...O.notches, ...N.notches], walls: {
    6: {items: [...same('123', 'b', [1.1, 2.9], [7.0, 8.9]), ...same('123', 'n', [12.55, 13.2], [13.9, 14.5]), ...same('0', 'P', [1.1, 2.9], [3.8, 6.2]), [7.05, 8.6, '', 'D'], ...same('0', 'b', [12.6, 14.4]), ...Z.items]},
    7: {items: [...same('123', 'b', [0.75, 2.5], [6.5, 8.3], [18, 19.8], [23.9, 25.6]), ...same('0', 'P', [0.75, 2.5], [3.2, 5.6], [6.5, 8.3], [9.2, 11.6], [15, 17.2], [18, 19.8], [20.6, 22.9]), ...same('0', 'b', [23.9, 25.6]), [12.4, 14.0, '', 'D'], ...O.items]},
    8: {items: [...same('123', 'b', [6.9, 8.7], [12.65, 14.45], [15.1, 16.9], [17.65, 19.45], [22.6, 24.4], [25.1, 26.9], [27.6, 29.4]), ...same('123', 'n', [1.45, 1.95], [2.7, 3.25]), ...same('0123', 'M', [20.05, 20.65], [21.35, 21.95]),
      ...same('0', 'b', [1.7, 3.3], [15.1, 16.9]), ...same('0', 'P', [9.5, 11.8], [12.65, 14.45], [22.6, 24.4], [25.1, 26.9], [27.6, 29.4]), [7.2, 9.1, '', 'D'], [18, 19.2, '', 'V'], [20.1, 21.9, '', 'D'], ...N.items]}}}, {...LOOK, stair: [5.4, 12.6]});
  // stair glass in two strips over the entrance
  const E = edgeFrame(ring, 7).F, N8 = edgeFrame(ring, 8).F, S6 = edgeFrame(ring, 6).F;
  for (const t of [12.15, 13.25]) slab(b, E.f, t, 5.5, 0.55, 7.0, 0.07, 'glass', -0.02);
  slab(b, N8.f, 4.5, 3.82, 8.5, 0.26, 0.14, 'stone', -0.02); slab(b, N8.f, 4.75, 2.05, 3.4, 1.85, 0.07, 'stone', -0.01); slab(b, S6.f, 10.25, 3.82, 8.3, 0.26, 0.14, 'stone', -0.02); slab(b, S6.f, 10.1, 2.05, 3.5, 1.85, 0.07, 'stone', -0.01); slab(b, E.f, 12.7, 3.82, 5.2, 0.26, 0.14, 'stone', -0.02);
  columns(b, ring, 8, [0.5, 8.6]); columns(b, ring, 6, [6.2, 14.3]); columns(b, ring, 7, [11.5, 13.85]);
  attic(b, local([[-2894.5, -728.3], [-2898.9, -734.9], [-2878.4, -743.2], [-2878.1, -756], [-2881.3, -765], [-2870.5, -761.5], [-2870.1, -738.4]], o), 13.4, 15.75, 'slate');
  // the lower wing to the west
  const wing = local([[-2879.83, -755.75], [-2900.2, -762.96], [-2896.51, -773.39], [-2886.23, -769.7], [-2886.93, -767.72], [-2883.84, -766.62]], o);
  outlineBlock(b, {name: 'wing', ring: wing, party: [1, 5], walls: {2: {items: [...same('123', 'b', [3.65, 5.5], [6.2, 8.1]), ...same('3', 'b', [8.65, 10.5]), ...same('12', 'h', [9.2, 10.2]), ...same('23', 'I', [0.8, 2.9]), ...same('23', 'f', [1.1, 2.6]), ...same('0', 'P', [1.3, 5.4]), [6.2, 7.7, '', 'D']]}}},
    {...LOOK, rows: [[0.75, 2.2], [3.3, 5.2], [6.1, 8.0], [9.0, 10.7]], band: 2.6, H: 11.7, first: 2.85, rail: 'stone'});
}
