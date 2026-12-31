import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line} from './canal-monument-row-kit';
import {crest, scrollNeckGable} from './canal-gables';
import {lumps} from './canal-front-kit';
import {anchors, canalRow, dome, doorSteps, leafDoor, paneKinds, photoGrid, plainFronts, rowParts, weldCorners, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-280-294-footprints.json';

/**
 * Keizersgracht 280 to 294, from the right: 280 a neck gable under a palmette; 282 a white lijst that sweeps up to a small top; 284 a carved white attic with
 * a round-headed loading door; 286 bowed windows under an attic on brackets; 288 pale brown brick under a plain lijst; 290 red brick on a white basement; and
 * 292-294, one wide grey front with two neck gables. Read off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_000186 to 190), raised 1.05 m
 * (checked against the car on the other quay, TMX7316010203-001543_pano_0000_002529); doors and basements off the street car of February 2023.
 */
const C = {grey: 'greyBrick', brown: 'bronze', pale: 'ochre', brick: 'pink', slab: 'red', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), S = {edge: 0.1, bar: 0.045}, DF = {frame: C.dark, edge: 0.07};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const src = weldCorners(source as unknown as RowSource, 0.09), g = photoGrid(0, 1.05), tag = 'w02-94', Y = g.y;
const P: P2[] = [[8.85, 42.53], [9.45, 32.25], [9.8, 26.46], [10.1, 20.89], [10.45, 15.36], [10.85, 9.64], [11.21, 3.94], [11.59, -1.9]];
const AT = P.slice(1).map((p, i) => line(P[i], p)), K = [6, 5, 4, 3, 2, 1, 0], raw = plainFronts(src, AT.map((F, i) => ({k: K[i], at: F})), 0.6);

export function buildKeizersgracht280294(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill, cap, doorcase} = rowParts(g.y, C);
  /** the little lights of the basement, in the hardstone foot */
  const cellar = (t: BuildingTools, f: Parameters<typeof slab>[1], c: number[], w: number, y: P2) => { for (const s of c) { slab(t, f, s, y[0] - 0.06, w + 0.16, y[1] - y[0] + 0.12, 0.05, C.stone, 0); slab(t, f, s, y[0], w, y[1] - y[0], 0.05, C.dark, 0.05); for (const e of [-0.36, -0.18, 0, 0.18, 0.36]) slab(t, f, s + e * w, y[0], 0.05, y[1] - y[0], 0.04, C.hard, 0.09); } };
  /** low lying lights between the brackets of an attic */
  const attic = (t: BuildingTools, f: Parameters<typeof slab>[1], c: number[], w: number, y: P2) => { for (const s of c) { slab(t, f, s, Y(y[0]), w, y[1] - y[0], 0.04, C.dark, 0.06); slab(t, f, s, Y(y[0]) - 0.1, w + 0.16, 0.09, 0.08, C.stone, 0.04); slab(t, f, s, Y(y[0]), 0.05, y[1] - y[0], 0.04, C.stone, 0.08); } };
  { // ---- 292-294: one front, two neck gables that share a shoulder with a vase on either side
    const F = AT[0], L = F.L, c = [0.92, 2.58, 4.22, 5.95, 7.62, 9.3], w = 1.2, a = [2.6, 7.65], mid = L / 2, sh = Y(15.0), foot = Y(14.72), d = 9.28;
    const gable = {neckHalf: 1.12, shoulderY: sh, clawTopY: Y(17.6), corniceY: Y(17.95), corniceH: 0.18, corniceHalf: 1.32, apexY: Y(19.0), crown: 'segment' as const};
    const light = (s: number) => [{s, w: 1.16, y: g.p(14.85, 16.2), cols: 2, rows: 2, depth: 0.06, sill: C.stone}];
    houses.push({k: 6, tag, at: F, wall: C.slab, pui: [2.15, C.hard],
      wins: [...cells(c, w, [g.p(5.6, 8.1), g.p(9.3, 11.3), g.p(12.25, 13.75)], SASH(2, 2, S)), ...cells(c.slice(1, 5), w, [g.p(1.15, 4.25)], SASH(2, 3, S)), at(c[0], 1.05, [1.95, 4.05], DOOR()), at(c[0], 1.05, [4.25, Y(4.2)], SASH(1, 1, S)),
        at(d, 1.05, [2.0, 3.9], DOOR()), at(d, 1.0, [4.12, 5.15], SASH(1, 1, S), {head: {spring: 4.65}}), at(4.22, 1.25, [0.1, 1.85], DOOR()), at(2.58, 1.2, [0.45, 1.85], SASH(2, 2, DF)), at(5.95, 1.2, [0.45, 1.85], SASH(2, 2, DF))],
      shell: {ridge: Y(17.7), depth: 15, eaves: sh}, gable: {...gable, axis: a[0], x0: 0.02, x1: mid - 0.02, footY: foot, hoist: Y(17.35), neck: {scroll: 0.36, wingTop: 0.2, ledge: true, lights: light(a[0])}},
      extra: (t, f) => {
        scrollNeckGable(t, f.f, {...gable, axis: a[1], thick: 0.45, x0: mid + 0.02, x1: L - 0.02}, {flush: true, brick: C.slab, stone: C.stone, footY: foot, scroll: 0.36, wingTop: 0.2, ledge: true, lights: light(a[1])}); drawHoistBeam(t, f, a[1], Y(17.35), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.1, hook: {}});
        for (const m of a) lumps(t, f.f, m, Y(17.5), 0.12, [[0, 0, 0.36, 1.3, 1, 0.5], [-0.3, 0.12, 0.2, 1.2, 0.9, 0.5], [0.3, 0.12, 0.2, 1.2, 0.9, 0.5], [0, -0.36, 0.18, 1, 1.1, 0.5]], C.stone); for (const s of [0.42, mid - 0.5, mid + 0.5, L - 0.42]) crest(t, f.f, s, Y(15.75), 0.72, 'vase', C.stone, -0.06);
        longBand(t, f, 0, L, Y(14.62), Y(14.8), 0.12, C.stone); sill(t, f, c, w, [5.6, 9.3, 12.25]); cap(t, f, 0, L, 2.08); anchors(t, f, [1.75, 6.8, 8.45].flatMap(s => [5.0, 8.65, 11.6, 14.1].map((y): P2 => [s, Y(y)])), C.iron);
        // the arched stone case of 292's door
        for (const e of [-1, 1]) { slab(t, f.f, d + e * 0.68, 1.95, 0.3, 3.05, 0.2, C.stone, 0); slab(t, f.f, d + e * 0.68, 4.72, 0.4, 0.2, 0.28, C.stone, 0); } poly(t, f.f, d, 4.92, [...dome(0.9, 0.92), ...dome(0.55, 0.5).reverse()], 0.24, C.stone, 0); poly(t, f.f, d, 5.05, [...dome(1.0, 0.98), ...dome(0.88, 0.82).reverse()], 0.42, C.stone, 0); slab(t, f.f, d, 3.92, 1.1, 0.18, 0.1, C.stone, 0);
        leafDoor(t, f, d, 1.05, [2.0, 3.9], C.door, 0.2); doorSteps(t, f, d, 1.3, 1.95, -1, C); leafDoor(t, f, c[0], 1.05, [1.95, 4.05], C.door, 0.2); slab(t, f.f, c[0], 4.05, 1.15, 0.17, 0.08, C.stone, 0); doorSteps(t, f, c[0], 1.2, 1.9, 1, C); leafDoor(t, f, 4.22, 1.25, [0.1, 1.85], C.door, 0.2);
      }});
  }
  { // ---- 290: red brick on a white basement
    const F = AT[1], L = F.L, c = [1.2, 2.93, 4.67], w = 1.22, y: [number, number, number] = [Y(15.55), Y(17.05), Y(17.5)];
    houses.push({k: 5, tag, at: F, wall: C.brick, pui: [2.85, C.stone],
      wins: [...cells(c, w, [g.p(1.85, 4.5)], SASH(2, 1, {...S, bars: [1.75]})), ...cells(c, w, [g.p(5.95, 8.4)], SASH(2, 1, {...S, bars: [1.6]})), ...cells(c, w, [g.p(9.5, 11.6), g.p(12.5, 14.65)], SASH(2, 1, {...S, bars: [1.35]})), at(1.0, 1.0, [0.12, 2.1], DOOR()), ...cells([2.75, 4.45], 1.15, [[0.75, 2.1]], SASH(2, 2, S))],
      shell: {ridge: 19.4, eaves: y[2] - 0.05, run: 2.2, depth: 12}, cornice: {y, proj: 0.5, consoles: [0.12, 1.98, 3.82, L - 0.12]},
      extra: (t, f) => {
        attic(t, f.f, c, 0.95, [16.0, 16.42]); longBand(t, f, 0, L, Y(16.6), Y(16.7), 0.08, C.stone); longBand(t, f, 0, L, 2.62, 2.9, 0.16, C.stone); for (const s of [0.24, 1.85, 3.6, L - 0.24]) slab(t, f.f, s, 0, 0.36, 2.62, 0.08, C.stone, 0); for (const s of c) for (const v of [5.95, 9.5, 12.5]) for (const e of [-0.52, 0.52]) slab(t, f.f, s + e, Y(v) - 0.3, 0.16, 0.18, 0.09, C.brick, 0);
        sill(t, f, c, w, [5.95, 9.5, 12.5]); leafDoor(t, f, 1.0, 1.0, [0.12, 2.1], C.door, 0.16); slab(t, f.f, c[1], Y(17.3), 0.5, 0.85, 0.9, C.stone, -0.3); drawHoistBeam(t, f, c[1], Y(17.75), {c: C.stone, hookC: C.dark, reach: 0.8, out: 0.5, hook: {}});
      }});
  }
  { // ---- 288: pale brown, a plain lijst
    const F = AT[2], L = F.L, c = [1.08, 2.83, 4.55], w = 1.2, y: [number, number, number] = [Y(13.55), Y(14.85), Y(15.4)];
    houses.push({k: 4, tag, at: F, wall: C.pale, pui: [1.75, C.hard],
      wins: [...cells(c, w, [g.p(5.2, 7.6)], SASH(2, 1, {...S, bars: [1.55]})), ...cells(c, w, [g.p(8.5, 10.3), g.p(11.1, 12.55)], SASH(2, 2, S)), ...cells(c.slice(1), w, [g.p(0.85, 4.0)], SASH(1, 1, {...S, bars: [2.05]})), at(c[0], 1.0, [1.45, 3.6], DOOR()), at(c[0], 1.0, [3.85, Y(4.0)], SASH(1, 1, S))],
      shell: {ridge: 16.95, eaves: y[2] - 0.05, run: 2.4, depth: 11.4}, cornice: {y, proj: 0.5},
      extra: (t, f) => { longBand(t, f, 0, L, Y(13.55), Y(13.72), 0.16, C.stone); sill(t, f, c, w, [5.2, 8.5, 11.1]); cap(t, f, 0, L, 1.68); doorcase(t, f, c[0], 1.0, 1.45, 3.62, 5.1, 1); cellar(t, f.f, [2.9, 4.5], 1.0, [0.3, 1.15]); anchors(t, f, [1.98, 3.7].flatMap(s => [7.95, 10.75].map((v): P2 => [s, Y(v)])), C.iron); }});
  }
  { // ---- 286: bowed windows, attic lights between four brackets, the hoist's own block
    const F = AT[3], L = F.L, c = [1.1, 2.87, 4.63], w = 1.26, y: [number, number, number] = [Y(13.42), Y(14.6), Y(15.0)];
    houses.push({k: 3, tag, at: F, wall: C.brown, pui: [1.75, C.hard],
      wins: [...cells(c, w, [g.p(5.3, 7.75), g.p(8.45, 10.5), g.p(11.25, 12.75)], SASH(2, 2, S), 0.14), ...cells(c.slice(0, 2), w, [g.p(1.0, 4.15)], SASH(2, 2, S), 0.14), at(c[2], 1.1, [1.6, 3.45], DOOR()), at(c[2], w, [3.65, Y(4.15)], SASH(1, 1, S), {head: {spring: Y(4.0), segmental: true}})],
      shell: {ridge: 16.7, eaves: y[2] - 0.05, run: 2, depth: 11.8}, cornice: {y, proj: 0.55, consoles: [0.16, 1.98, 3.75, L - 0.16]},
      extra: (t, f) => {
        attic(t, f.f, c, 1.15, [13.68, 14.18]); longBand(t, f, 0, L, Y(13.42), Y(13.56), 0.14, C.stone); slab(t, f.f, c[1], y[2] - 0.02, 1.35, 0.42, 0.7, C.stone, -0.55); slab(t, f.f, c[1], y[2] + 0.4, 0.55, 0.62, 0.75, C.stone, -0.45); drawHoistBeam(t, f, c[1], Y(15.75), {c: C.stone, hookC: C.dark, reach: 0.8, out: 0.3, hook: {}});
        sill(t, f, c, w, [5.3, 8.45, 11.25]); cap(t, f, 0, L, 1.68); leafDoor(t, f, c[2], 1.1, [1.6, 3.45], C.door, 0.2); slab(t, f.f, c[2], 3.46, 1.3, 0.17, 0.1, C.stone, 0); for (const e of [-1, 1]) poly(t, f.f, c[2], 3.75, [[-0.5 * e, 0], [-0.44 * e, 0], [0.5 * e, 1.3], [0.44 * e, 1.3]], 0.04, C.stone, -0.06); doorSteps(t, f, c[2], 1.3, 1.55, -1, C); cellar(t, f.f, [1.15, 2.75], 1.1, [0.3, 1.1]);
      }});
  }
  { // ---- 284: a carved white attic, the loading door in a round head, scrolls up to the palmette
    const F = AT[4], L = F.L, m = L / 2, c = [1.12, m, 4.65], w = 1.24, y: [number, number, number] = [Y(13.12), Y(14.75), Y(15.1)];
    houses.push({k: 2, tag, at: F, wall: C.grey, pui: [1.8, C.hard],
      wins: [...cells(c, w, [g.p(5.35, 7.8)], SASH(2, 2, S)), ...cells(c, w, [g.p(8.6, 10.15), g.p(10.9, 12.25)], SASH(2, 2, S)), ...cells(c.slice(0, 2), w, [g.p(1.0, 4.2)], SASH(2, 3, S)), at(4.65, 1.15, [1.55, 3.7], DOOR()), at(4.65, 1.15, [3.9, Y(4.4)], SASH(1, 1, S))],
      shell: {ridge: 17.1, eaves: y[2] - 0.05, run: 2.2, depth: 12.2}, cornice: {y, proj: 0.45, consoles: [0.2, 2.0, L - 2.0, L - 0.2]},
      extra: (t, f) => {
        attic(t, f.f, [1.1, L - 1.1], 1.1, [13.42, 14.05]); longBand(t, f, 0, L, Y(13.12), Y(13.28), 0.16, C.stone);
        // the loading door breaks through the crown
        slab(t, f.f, m, Y(13.3), 1.7, 1.3, 0.56, C.stone, 0); poly(t, f.f, m, Y(14.6), dome(0.85, 0.82), 0.56, C.stone, 0); slab(t, f.f, m, Y(13.34), 1.14, 1.2, 0.05, C.dark, 0.56); poly(t, f.f, m, Y(14.54), dome(0.57, 0.52), 0.05, C.dark, 0.56);
        // the white top: two flat scrolls that sweep up to the middle
        const sweep: P2[] = [[2.5, 0], [2.35, 0.42], [1.95, 0.34], [1.5, 0.42], [1.12, 0.72], [0.85, 1.15], [0.42, 1.38]]; poly(t, f.f, m, y[2] - 0.02, [...sweep, ...sweep.map(([x, v]): P2 => [-x, v]).reverse()], 0.34, C.stone, -0.3); for (const e of [-1, 1]) { crest(t, f.f, m + e * 2.38, y[2] + 0.36, 0.62, 'vase', C.stone, -0.16); lumps(t, f.f, m + e * 1.05, y[2] + 0.52, 0.1, [[0, 0, 0.2, 1.7, 0.8, 0.5], [e * 0.5, -0.18, 0.15, 1.6, 0.8, 0.5]], C.stone); } crest(t, f.f, m, y[2] + 1.3, 0.72, 'palmette', C.stone, -0.1); drawHoistBeam(t, f, m, Y(15.75), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.05, hook: {}});
        sill(t, f, c, w, [5.35, 8.6, 10.9]); cap(t, f, 0, L, 1.72); doorcase(t, f, 4.65, 1.15, 1.55, 3.7, 5.4, -1); cellar(t, f.f, [1.1, 2.75], 1.05, [0.3, 1.15]);
      }});
  }
  { // ---- 282: the lijst sweeps up to a small white top
    const F = AT[5], L = F.L, c = [1.08, 2.84, 4.6], w = 1.24, y: [number, number, number] = [Y(12.72), Y(12.95), Y(13.2)];
    houses.push({k: 1, tag, at: F, wall: C.grey, pui: [1.9, C.hard],
      wins: [...cells(c, w, [g.p(5.35, 7.65)], SASH(2, 2, S)), ...cells(c, w, [g.p(8.45, 10.0), g.p(10.75, 12.0)], SASH(2, 2, S)), ...cells(c.slice(0, 2), w, [g.p(1.0, 4.15)], SASH(2, 3, S)), at(c[2], 1.1, [1.65, 3.85], DOOR()), at(c[2], w, [4.05, Y(4.15)], SASH(1, 1, S))],
      shell: {ridge: 15.8, eaves: y[2] - 0.05, run: 2.6, depth: 11.6}, cornice: {y, proj: 0.4},
      extra: (t, f) => {
        const m = L / 2, top: P2[] = [[2.8, 0], [2.8, 0.42], [2.1, 0.4], [1.5, 0.55], [0.95, 0.95], [0.6, 1.0], [0.55, 1.75], [0.36, 1.8]], edge = (o: number): P2[] => top.slice(1).map(([x, v]) => [x, v + o]);
        poly(t, f.f, m, y[2] - 0.02, [...top, ...top.map(([x, v]): P2 => [-x, v]).reverse()], 0.42, C.stone, -0.38); for (const e of [-1, 1]) poly(t, f.f, m, y[2] - 0.02, [...edge(0.02), ...edge(-0.13).reverse()].map(([x, v]): P2 => [e * x, v]), 0.16, C.stone, 0.02);
        slab(t, f.f, m, y[2] + 1.72, 1.1, 0.14, 0.7, C.stone, -0.42); crest(t, f.f, m, y[2] + 1.82, 0.4, 'palmette', C.stone, -0.05); lumps(t, f.f, m, y[2] + 0.75, 0.06, [[-0.75, 0, 0.16, 1.8, 0.8, 0.5], [0.75, 0, 0.16, 1.8, 0.8, 0.5]], C.stone); drawHoistBeam(t, f, m, y[2] + 1.35, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.05, hook: {}});
        sill(t, f, c, w, [5.35, 8.45, 10.75]); cap(t, f, 0, L, 1.82); leafDoor(t, f, c[2], 1.1, [1.65, 3.85], C.door, 0.2); slab(t, f.f, c[2], 3.86, 1.32, 0.17, 0.12, C.stone, 0); doorSteps(t, f, c[2], 1.3, 1.6, -1, C); cellar(t, f.f, [1.0, 2.6], 1.05, [0.35, 1.3]);
        poly(t, f.f, c[2], 4.62, [...dome(0.3, 0.42), ...dome(0.24, 0.35).reverse()], 0.03, C.stone, -0.08); slab(t, f.f, c[2], 4.1, 0.05, 1.0, 0.03, C.stone, -0.08);
      }});
  }
  { // ---- 280: the neck gable
    const F = AT[6], L = F.L, c = [1.24, 2.98, 4.7], m = 3.05, w = 1.24;
    houses.push({k: 0, tag, at: F, wall: C.grey, pui: [1.95, C.hard],
      wins: [...cells(c, w, [g.p(5.15, 7.6)], SASH(2, 2, S)), ...cells(c, w, [g.p(8.3, 10.3), g.p(11.25, 12.85)], SASH(2, 2, S)), ...cells(c.slice(1), w, [g.p(1.05, 4.15)], SASH(2, 2, S)), at(1.1, 1.12, [1.65, 3.95], DOOR()), at(1.1, 1.12, [4.15, Y(4.15)], SASH(1, 1, S))],
      shell: {ridge: Y(15.9), depth: 12.4}, gable: {axis: m, neckHalf: 1.12, shoulderY: Y(13.6), footY: Y(13.3), clawTopY: Y(15.85), corniceY: Y(16.0), corniceH: 0.14, corniceHalf: 1.3, apexY: Y(16.85), crown: 'segment', hoist: Y(15.5), neck: {scroll: 0.32, wingTop: 0.22, ledge: true, lights: [{s: m, w: 1.16, y: g.p(13.5, 14.7), cols: 1, rows: 1, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => {
        lumps(t, f.f, m, Y(15.65), 0.12, [[0, 0, 0.36, 1.2, 1, 0.5], [0, -0.35, 0.2, 1, 1.1, 0.5]], C.stone); crest(t, f.f, m, Y(16.8), 0.5, 'palmette', C.stone, 0); for (const s of [0.45, L - 0.45]) lumps(t, f.f, s, Y(13.95), 0.02, [[0, 0, 0.26, 1.3, 0.9, 0.6]], C.stone);
        sill(t, f, c, w, [5.15, 8.3, 11.25]); cap(t, f, 0, L, 1.88); leafDoor(t, f, 1.1, 1.12, [1.65, 3.95], C.door, 0.2); slab(t, f.f, 1.1, 3.96, 1.3, 0.17, 0.12, C.stone, 0); doorSteps(t, f, 1.1, 1.3, 1.6, 1, C); cellar(t, f.f, [3.1, 4.9], 1.0, [0.35, 1.1]);
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
