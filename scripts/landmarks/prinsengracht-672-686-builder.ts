import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {lumps} from './canal-front-kit';
import {anchors, canalRow, clawLeaves, dome, doorSteps, leafDoor, lidDormer, photoGrid, puiPosts, rowParts, sweptEdge, weldCorners, type CanalHouse, type HouseGable, type RowSource} from './canal-house';
import source from './prinsengracht-672-686-footprints.json';

/**
 * Prinsengracht 672 to 686, eight fronts west of the Vijzelgracht. 686 a brown neck gable with hollow sides under a flat lijst; 684 black with a white
 * pointed dormer over its lijst; 682 brown under a broad white round-headed top with an arched light; 680 black with brackets and a round dormer; 678 a
 * black neck gable hung with garlands; 676 black with a lijst on brackets; 674 tall and black with a white parapet; 672 a low brown spout gable with two round
 * lights. Heights and places off the boat of 22 January 2021 (TMX7316010203-001974_pano_0000_001185 to _001189), raised 0.5 m to the pavement as the car
 * across the water reads them; ground floors off the street cars of 2016 to 2022.
 */
const C = {brown: 'greyBrick', black: 'bronze', white: 'pink', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, S = {edge: 0.12, bar: 0.04};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-13', raw = weldCorners(source as unknown as RowSource, 0.12), R = raw.nativeRings, g = photoGrid(0, 0.5);
const P = [...R.map(r => r[0]), R[7][3]] as P2[], AT = P.slice(1).map((p, i) => line(P[i], p));

export function buildPrinsengracht672686(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill, cap, cased, doorcase} = rowParts(g.y, C);
  { // ---- 686: hollow-sided neck, small panes
    const F = AT[0], L = F.L, m = 3.15, c = [1.2, m, 5.1], w = 1.42, side: P2[] = [[3.05, g.y(9.75)], [2.6, g.y(9.95)], [2.05, g.y(10.5)], [1.6, g.y(11.3)], [1.36, g.y(12.1)], [1.3, g.y(12.8)]];
    houses.push({k: 0, tag, at: F, wall: C.brown, pui: [2.75, C.hard],
      wins: [...cells(c, w, [g.p(2.4, 4.7)], SASH(4, 5, S)), ...cells(c, w, [g.p(5.35, 7.05)], SASH(4, 3, S)), ...cells([1.55, 4.8], 0.8, [g.p(7.95, 9.25)], SASH(3, 3, S)), at(m, 1.2, g.p(7.45, 9.25), SASH(3, 4, S)), ...cells([1.1, 2.9], 1.45, [[0.55, 2.1]], SASH(4, 3, S)), at(4.72, 1.25, [0.1, 2.15], DOOR())],
      shell: {ridge: g.y(12.5), depth: 10.8},
      gable: {axis: m, neckHalf: 1.3, shoulderY: g.y(9.75), footY: g.y(9.5), clawTopY: g.y(12.7), corniceY: g.y(12.8), corniceH: 0.1, corniceHalf: 1.5, apexY: g.y(13.3), crown: 'segment', step: {swept: true, coping: 0.1, steps: side, lights: [{s: m, w: 0.95, y: g.p(10.05, 11.2)}]}},
      extra: (t, f) => {
        sweptEdge(t, f, m, side, C.stone); slab(t, f.f, m, g.y(12.85), 2.85, 0.24, 0.6, C.stone, -0.44); slab(t, f.f, m, g.y(13.09), 3.1, 0.2, 0.78, C.stone, -0.46);
        slab(t, f.f, m, g.y(10.12), 0.76, 1.0, 0.04, C.glass, 0.11); slab(t, f.f, m, g.y(10.12), 0.05, 1.0, 0.04, C.stone, 0.15); for (const v of [10.45, 10.78]) slab(t, f.f, m, g.y(v), 0.76, 0.04, 0.04, C.stone, 0.15);
        for (const e of [-1, 1]) slab(t, f.f, m + e * 2.85, g.y(9.7), 0.5, 0.16, 0.56, C.stone, -0.44); sill(t, f, c, w, [5.35]); sill(t, f, [m], 1.2, [7.45]); sill(t, f, [1.55, 4.8], 0.8, [7.95]); cap(t, f, 0, L, 2.6); for (const e of [-1, 1]) leafDoor(t, f, 4.72 + e * 0.3, 0.6, [0.1, 2.15], C.door, 0.12);
      }});
  }
  { // ---- 684: two windows, a white pointed dormer
    const F = AT[1], L = F.L, c = [1.25, 2.95], w = 1.25, m = 2.1, y: [number, number, number] = [g.y(12.3), g.y(13.05), g.y(13.45)], A = y[2];
    houses.push({k: 1, tag, at: F, wall: C.black,
      wins: [...cells(c, w, [g.p(3.4, 5.4), g.p(6.65, 8.75), g.p(9.65, 11.7)], SASH(1, 1, {...S, bars: [1.25]})), at(1.32, 1.3, [0.3, 3.0], DOOR()), at(3.0, 1.15, [1.6, 3.0], SASH(2, 1, DF))],
      shell: {ridge: g.y(15.4), eaves: A - 0.05, run: 3, depth: 11.2}, cornice: {y, proj: 0.5},
      extra: (t, f) => {
        sill(t, f, c, w, [3.4, 6.65, 9.65]); longBand(t, f, 0, L, 3.4, 3.52, 0.2, C.stone); cased(t, f, [3.0], 1.15, [[1.6, 3.0]]); for (const e of [-1, 1]) leafDoor(t, f, 1.32 + e * 0.32, 0.64, [0.3, 3.0], C.door, 0.12); slab(t, f.f, 1.32, 0, 1.9, 0.28, 0.6, C.hard, 0);
        poly(t, f.f, m, A, [[1.2, 0], [1.1, 0.25], [0.88, 0.75], [0.8, 1.2], [0, 1.95], [-0.8, 1.2], [-0.88, 0.75], [-1.1, 0.25], [-1.2, 0]], 1.6, C.stone, -1.6); slab(t, f.f, m, A + 0.18, 0.82, 0.92, 0.05, C.glass, 0); slab(t, f.f, m, A + 0.18, 0.05, 0.92, 0.04, C.stone, 0.05); slab(t, f.f, m, A + 0.62, 0.82, 0.05, 0.04, C.stone, 0.05);
        for (const e of [-1, 1]) { const q: P2[] = [[e * 0.92, 1.12], [e * 0.92, 1.28], [0, 2.12], [0, 1.94]]; poly(t, f.f, m, A, e > 0 ? q : q.reverse(), 0.4, C.stone, -0.26); } slab(t, f.f, m, A + 1.62, 0.14, 0.16, 1.0, C.iron, 0.12); anchors(t, f, [0.35, m, 3.85].map((s): P2 => [s, 6.5]), C.iron);
      }});
  }
  { // ---- 682: the broad white round head
    const F = AT[2], L = F.L, c = [0.98, 2.28, 3.55], w = 0.98, m = L / 2, y: [number, number, number] = [g.y(9.95), g.y(10.65), g.y(10.9)];
    const half: P2[] = [[1.98, y[2]], [1.92, g.y(11.15)], [1.62, g.y(11.3)], [1.42, g.y(11.65)], [1.36, g.y(12.0)], [1.12, g.y(12.4)], [0.72, g.y(12.7)], [0, g.y(12.85)]], edge = [...half, ...half.slice(0, -1).reverse().map(([x, v]): P2 => [-x, v])];
    houses.push({k: 2, tag, at: F, wall: C.brown, pui: [2.4, C.hard],
      wins: [...cells(c, w, [g.p(5.25, 6.95), g.p(7.7, 9.35)], SASH(1, 1, {...DF, bars: [1.0]})), ...cells(c.slice(0, 2), w, [g.p(2.15, 4.35)], SASH(1, 1, {...DF, bars: [1.45]})), at(c[2] - 0.12, 0.9, [2.0, 4.7], DOOR()), at(0.75, 0.9, [0.7, 1.75], SASH(3, 1, DF)), at(2.1, 0.95, [0.1, 1.75], DOOR())],
      shell: {ridge: g.y(12.6), eaves: y[2] - 0.05, run: 2.2, depth: 11}, cornice: {y, proj: 0.16},
      extra: (t, f) => {
        poly(t, f.f, m, 0, edge, 0.5, C.stone, -0.42); for (let k = 0; k < edge.length - 1; k++) { const [x, v] = edge[k], [u, z] = edge[k + 1], l = Math.hypot(u - x, z - v), nx = (z - v) / l * 0.13, ny = (x - u) / l * 0.13; poly(t, f.f, m, 0, [[x, v], [x + nx, v + ny], [u + nx, z + ny], [u, z]], 0.68, C.stone, -0.44); }
        for (const e of [-1, 1]) lumps(t, f.f, m + e * 1.45, g.y(11.35), 0.06, [[0, 0, 0.2, 0.9, 0.9, 0.5]], C.stone); lumps(t, f.f, m, g.y(12.5), 0.1, [[0, 0, 0.17, 0.8, 1.4, 0.7]], C.stone);
        slab(t, f.f, m, g.y(10.4), 0.92, 1.0, 0.09, C.stone, 0.09); poly(t, f.f, m, g.y(11.4), dome(0.46, 0.46), 0.09, C.stone, 0.09); slab(t, f.f, m, g.y(10.45), 0.64, 0.95, 0.04, C.glass, 0.18); poly(t, f.f, m, g.y(11.4), dome(0.32, 0.32), 0.04, C.glass, 0.18); slab(t, f.f, m, g.y(11.36), 0.64, 0.06, 0.04, C.stone, 0.22);
        cased(t, f, c, w, [g.p(5.25, 6.95), g.p(7.7, 9.35)]); cased(t, f, c.slice(0, 2), w, [g.p(2.15, 4.35)]); sill(t, f, c, w, [5.25, 7.7]); cap(t, f, 0, 2.7, 2.25); doorcase(t, f, c[2] - 0.12, 0.9, 2.0, 3.75, 4.85, 0);
      }});
  }
  { // ---- 680: brackets and a round dormer
    const F = AT[3], L = F.L, c = [0.98, 2.28, 3.55], w = 0.95, m = L / 2, y: [number, number, number] = [g.y(9.95), g.y(10.95), g.y(11.25)];
    houses.push({k: 3, tag, at: F, wall: C.black, pui: [2.2, C.hard],
      wins: [...cells(c, w, [g.p(4.85, 6.75), g.p(7.6, 9.45)], SASH(1, 1, {...S, bars: [1.15]}), 0.08), ...cells(c.slice(1), w, [g.p(1.9, 4.0)], SASH(1, 1, {...S, bars: [1.4]}), 0.08), at(c[0], 0.95, [1.55, 3.7], DOOR()), at(c[0], 0.95, [3.8, 4.5], SASH(1, 1, S), {arch: 0.08} as Partial<Win>), at(c[1], 0.95, [0.15, 1.75], DOOR()), at(c[2], 0.95, [0.6, 1.75], SASH(2, 1, DF))],
      shell: {ridge: g.y(12.4), eaves: y[2] - 0.05, run: 2.4, depth: 11.6}, cornice: {y, proj: 0.5, consoles: [0.2, 1.5, 2.75, L - 0.2]},
      extra: (t, f) => {
        for (const s of [0.2, 1.5, 2.75, L - 0.2]) lumps(t, f.f, s, g.y(9.95), 0.06, [[0, 0, 0.13, 0.8, 1.5, 0.8]], C.stone); lidDormer(t, f, m, y[2], 1.2, 0.95, {stone: C.stone, fill: C.glass, dark: C.iron}, {rise: 0.45, foot: 0.24, bars: [2, 1], back: 1.8, beam: 0.9});
        sill(t, f, c, w, [4.85, 7.6]); sill(t, f, c.slice(1), w, [1.9]); cap(t, f, 1.6, L, 2.05); leafDoor(t, f, c[0], 0.95, [1.55, 3.7], C.door, 0.22); doorSteps(t, f, c[0], 1.0, 1.5, -1, C); anchors(t, f, [0.3, 1.63, 2.92, L - 0.2].flatMap(s => [g.y(4.35), g.y(7.15)].map((v): P2 => [s, v])), C.iron);
      }});
  }
  { // ---- 678: the garland neck gable
    const F = AT[4], L = F.L, m = 3.45, c = [1.5, m, 5.35], w = 1.32;
    const gable: HouseGable = {axis: m, neckHalf: 1.15, shoulderY: g.y(11.0), footY: g.y(10.75), clawTopY: g.y(13.85), corniceY: g.y(13.9), corniceH: 0.18, corniceHalf: 1.4, apexY: g.y(14.72), crown: 'segment', neck: {wings: 'garland', wingTop: 0.24, ledge: false, lights: [{s: m, w: 1.05, y: g.p(11.2, 12.4), cols: 3, rows: 3, depth: 0.06, sill: C.stone}]}};
    houses.push({k: 4, tag, at: F, wall: C.black, pui: [3.0, C.hard],
      wins: [...cells(c.slice(1), w, [g.p(2.65, 5.05)], SASH(3, 5, S)), ...cells(c, w, [g.p(5.85, 7.8)], SASH(3, 4, S)), ...cells(c, w, [g.p(8.4, 10.1)], SASH(3, 3, S)), at(c[0], 1.0, [2.65, 5.35], DOOR()), at(1.3, 1.5, [0.2, 2.2], DOOR()), at(m, 1.25, [1.55, 2.6], SASH(3, 2, S)), at(c[2], 1.25, [0.95, 2.5], SASH(3, 3, S))],
      shell: {ridge: g.y(13.4), depth: 11}, gable,
      extra: (t, f) => {
        clawLeaves(t, f, gable, 7, C.stone); longBand(t, f, 0, 2.2, g.y(10.94), g.y(11.08), 0.2, C.stone); longBand(t, f, 4.7, L, g.y(10.94), g.y(11.08), 0.2, C.stone); lumps(t, f.f, m, g.y(13.45), 0.02, [[0, 0.1, 0.16, 0.9, 1.1, 0.7], [0, -0.2, 0.12, 0.7, 1.5, 0.7]], C.stone);
        sill(t, f, c, w, [5.85, 8.4]); cap(t, f, 0, L, 2.85); doorcase(t, f, c[0], 1.0, 2.65, 4.3, 5.4, 1); for (const e of [-1, 1]) leafDoor(t, f, 1.3 + e * 0.37, 0.74, [0.2, 2.2], C.door, 0.12); slab(t, f.f, c[0], 4.6, 0.5, 0.05, 0.04, C.stone, -0.1); for (const e of [-1, 1]) for (const q of [-1, 1]) poly(t, f.f, c[0], 4.92, ([[e * 0.42, q * 0.02], [e * 0.42, -q * 0.02], [0, q * 0.3], [0, q * 0.34]] as P2[]).slice()[e * q > 0 ? 'slice' : 'reverse'](), 0.03, C.stone, -0.1);
      }});
  }
  { // ---- 676: a lijst and a hatch on the roof
    const F = AT[5], L = F.L, c = [1.2, 3.2, 5.12], w = 1.38, y: [number, number, number] = [g.y(11.15), g.y(12.0), g.y(12.4)], m = L / 2;
    houses.push({k: 5, tag, at: F, wall: C.black, pui: [3.0, C.hard],
      wins: [...cells(c.slice(0, 2), w, [g.p(2.65, 5.0)], SASH(2, 1, {...S, bars: [1.6]})), ...cells(c, w, [g.p(6.05, 7.85), g.p(8.85, 10.65)], SASH(2, 1, {...S, bars: [1.2]})), at(c[2], 1.05, [2.7, 5.4], DOOR()), at(1.2, 1.2, [0.75, 2.3], SASH(2, 1, S)), at(3.2, 1.2, [0.75, 2.3], SASH(2, 1, S)), at(c[2], 1.1, [0.1, 2.2], DOOR())],
      shell: {ridge: g.y(14.2), eaves: y[2] - 0.05, run: 3.2, depth: 11.2}, cornice: {y, proj: 0.55, consoles: [0.2, m, L - 0.2]},
      extra: (t, f) => { sill(t, f, c, w, [6.05, 8.85]); cap(t, f, 0, L, 2.85); lidDormer(t, f, m, y[2], 1.15, 0.85, {stone: C.stone, fill: C.glass, dark: C.iron}, {rise: 0.3, foot: 0.1, bars: [2, 1], back: 1.8, beam: 0.8, out: -0.3}); doorcase(t, f, c[2], 1.05, 2.7, 4.45, 5.5, -1); anchors(t, f, [0.2, 2.2, 4.15].flatMap(s => [g.y(5.5), g.y(8.35)].map((v): P2 => [s, v])), C.iron); }});
  }
  { // ---- 674: the tall one with its white parapet
    const F = AT[6], L = F.L, m = L / 2 + 0.25, c = [1.5, 3.42, 5.38], w = 1.4, y: [number, number, number] = [g.y(14.65), g.y(15.6), g.y(15.95)], A = y[2], T = g.y(16.85);
    houses.push({k: 6, tag, at: F, wall: C.black, pui: [2.5, C.hard],
      wins: [...cells(c, w, [g.p(6.35, 8.65), g.p(9.4, 11.6)], SASH(2, 1, {...S, bars: [1.45]})), ...cells(c, w, [g.p(12.55, 14.25)], SASH(2, 1, {...S, bars: [0.85]})), ...cells(c.slice(0, 2), w, [g.p(2.3, 5.25)], SASH(1, 1, {...DF, bars: [1.9]})), at(c[2], 1.1, [2.4, 5.35], DOOR()), ...cells([1.4, 3.1], 1.2, [[0.6, 1.95]], SASH(2, 1, DF)), at(c[2], 1.1, [0.1, 1.95], DOOR())],
      shell: {ridge: g.y(17.4), eaves: T - 0.05, run: 2.6, depth: 11.4}, cornice: {y, proj: 0.65, consoles: [0.25, L - 0.25]},
      extra: (t, f) => {
        longBand(t, f, 0, L, A, T, 0.08, C.stone); longBand(t, f, 0, L, T - 0.14, T + 0.02, 0.3, C.stone); slab(t, f.f, m, A + 0.1, 0.92, 0.72, 0.05, C.glass, 0.08); slab(t, f.f, m, A + 0.1, 0.05, 0.72, 0.04, C.stone, 0.13); poly(t, f.f, m, T, dome(0.85, 0.72), 0.9, C.stone, -0.55); poly(t, f.f, m, T, [...dome(0.92, 0.79), ...dome(0.76, 0.64).reverse()], 1.0, C.stone, -0.55); slab(t, f.f, m, T + 0.42, 0.15, 0.17, 1.0, C.iron, 0.3);
        for (const s of [0.25, L - 0.25]) lumps(t, f.f, s, g.y(15.0), 0.1, [[0, 0, 0.17, 0.8, 1.5, 0.8]], C.stone); sill(t, f, c, w, [6.35, 9.4, 12.55]); cased(t, f, c.slice(0, 2), w, [g.p(2.3, 5.25)]); cap(t, f, 0, 4.3, 2.4); doorcase(t, f, c[2], 1.1, 2.4, 4.3, 5.7, -1); lumps(t, f.f, c[2], 5.86, 0.24, [[-0.3, 0, 0.13, 1.5, 0.8, 0.5], [0.3, 0, 0.13, 1.5, 0.8, 0.5]], C.stone);
      }});
  }
  { // ---- 672: the low spout gable with two round lights
    const F = AT[7], L = F.L, m = 3.45, c = [1.55, m, 5.3], w = 1.3, side: P2[] = [[2.72, g.y(8.05)], [2.4, g.y(8.45)], [1.9, g.y(9.2)], [1.45, g.y(9.95)], [1.08, g.y(10.4)], [0.86, g.y(11.0)], [0.8, g.y(11.6)]];
    houses.push({k: 7, tag, at: F, wall: C.brown,
      wins: [...cells(c, w, [g.p(4.65, 6.35)], SASH(2, 2, {...DF, bar: 0.05})), at(m, w, g.p(7.15, 8.8), SASH(2, 3, DF)), ...cells([1.12, 1.95], 0.72, [[1.75, 4.45]], DOOR()), ...cells([3.62, 5.32], 1.0, [g.p(1.85, 3.95)], SASH(1, 1, {...DF, bars: [1.45]})), at(3.55, 1.2, [0.1, 1.65], DOOR()), at(5.25, 1.2, [0.75, 1.6], SASH(4, 1, DF))],
      shell: {ridge: g.y(11.2), depth: 7.2},
      gable: {axis: m, neckHalf: 0.8, shoulderY: g.y(8.05), footY: g.y(6.75), clawTopY: g.y(11.5), corniceY: g.y(11.6), corniceH: 0.1, corniceHalf: 0.85, apexY: g.y(11.95), crown: 'segment', step: {swept: true, coping: 0.08, steps: side, lights: [{s: m, w: w, y: g.p(7.15, 8.8)}, {s: m, w: 0.85, y: g.p(9.5, 10.55)}]}},
      extra: (t, f) => {
        sweptEdge(t, f, m, side, C.hard); slab(t, f.f, m, g.y(11.68), 1.0, 0.28, 0.5, C.brown, -0.45); slab(t, f.f, m, g.y(11.96), 1.12, 0.08, 0.6, C.hard, -0.5); slab(t, f.f, 0.36, g.y(6.75), 0.72, 1.3, 0.45, C.brown, -0.45); slab(t, f.f, 0.36, g.y(8.05), 0.76, 0.1, 0.56, C.hard, -0.5);
        slab(t, f.f, m, g.y(7.22), w - 0.18, 1.5, 0.04, C.glass, 0.11); slab(t, f.f, m, g.y(7.22), 0.06, 1.5, 0.04, C.stone, 0.15); for (const v of [7.7, 8.2]) slab(t, f.f, m, g.y(v), w - 0.18, 0.05, 0.04, C.stone, 0.15); slab(t, f.f, m, g.y(9.57), 0.68, 0.9, 0.04, C.glass, 0.11); slab(t, f.f, m, g.y(9.57), 0.05, 0.9, 0.04, C.stone, 0.15);
        for (const s of [2.05, 4.9]) { ringSlab(t, f.f, s, g.y(8.2), 0.22, 0.34, 0.07, C.stone, 0, 14); poly(t, f.f, s, g.y(8.2), Array.from({length: 14}, (_, i): P2 => [0.24 * Math.cos(Math.PI * i / 7), 0.24 * Math.sin(Math.PI * i / 7)]), 0.04, C.dark, 0.02); }
        cased(t, f, c, w, [g.p(4.65, 6.35)]); cased(t, f, [3.62, 5.32], 1.0, [g.p(1.85, 3.95)]); sill(t, f, c, w, [4.65]); sill(t, f, [3.62, 5.32], 1.0, [1.85]);
        for (const s of [1.12, 1.95]) leafDoor(t, f, s, 0.72, [1.75, 3.75], C.door, 0.2); for (const [s, h] of [[0.68, 0.16], [1.535, 0.1], [2.39, 0.16]] as P2[]) slab(t, f.f, s, 1.7, h, 2.85, 0.08, C.stone, 0); slab(t, f.f, 1.535, 4.45, 1.9, 0.14, 0.1, C.stone, 0); slab(t, f.f, 1.535, 3.72, 1.6, 0.12, 0.06, C.stone, -0.06); for (let k = 0; k < 7; k++) slab(t, f.f, 1.5, 0.23 * k, 2.4, 0.23, 0.6 + (6 - k) * 0.22, C.hard, 0); for (const e of [-1, 1]) leafDoor(t, f, 3.55 + e * 0.29, 0.58, [0.1, 1.65], C.door, 0.12);
        anchors(t, f, [0.5, 2.5, 4.4, 6.0].map((s): P2 => [s, g.y(6.7)]), C.iron);
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
