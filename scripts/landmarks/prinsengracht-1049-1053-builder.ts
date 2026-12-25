import type {BuildingTools} from './cultural-builders';
import {letters, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, retailBay, type Win} from './hand-block-kit';
import {cells, line} from './canal-monument-row-kit';
import {canalRow, doorSteps, leafDoor, oriel, paneKinds, photoGrid, puiPosts, rowParts, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-1049-1053-footprints.json';

/**
 * Prinsengracht 1049 to 1053 near the Utrechtsestraat, three small fronts: 1049 white with an oriel of two storeys under a slate mansard, 1051 a brown
 * bell gable over a wide studio window and the painted name N.V. ABAS, 1053 a low bell gable of three narrow bays. Upper storeys off the car across the
 * water of 30 January 2023 (TMX7316010203-002952_pano_0003_000879), raised 0.3 m to the pavement; ground floors off the street cars of 2019 and 2022.
 */
const C = {brown: 'greyBrick', dim: 'bronze', white: 'pink', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, S = {edge: 0.12, bar: 0.05};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-165', raw = source as unknown as RowSource, R = raw.nativeRings, g = photoGrid(0, 0.3);
const P = [R[0][2], R[0][5], R[1][4], R[1][8]] as P2[], AT = P.slice(1).map((p, i) => line(P[i], p));

export function buildPrinsengracht10491053(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill, cap, doorcase} = rowParts(g.y, C);
  { // ---- 1049: the white oriel and the mansard
    const F = AT[0], L = F.L, m = 1.95, y: [number, number, number] = [g.y(11.05), g.y(11.45), g.y(11.75)], A = y[2];
    houses.push({k: 0, tag, at: F, wall: C.white, pui: [2.2, C.hard],
      wins: [at(1.0, 1.55, [2.45, 4.6], SASH(1, 1, {...DF, bars: [1.55]})), at(3.05, 0.9, [1.55, 3.85], DOOR()), at(3.05, 0.9, [3.95, 4.55], SASH(1, 1, DF)), at(0.9, 1.0, [0.55, 1.55], SASH(2, 1, DF)), ...cells([0.38, L - 0.55], 0.62, [[6.1, 8.0], g.p(8.35, 9.95)], SASH(1, 1, {...DF, bars: [1.1]}))],
      shell: {ridge: g.y(13.3), eaves: A - 0.05, run: 0.7, depth: 9.6}, cornice: {y, proj: 0.45},
      extra: (t, f) => {
        for (const [a, z] of [[6.95, 8.35], [9.25, 10.6]] as P2[]) oriel(t, f, m, 2.0, [a, z], 0.75, {wood: C.stone, frame: C.stone, dark: C.glass}, {breast: a < 8 ? 0.85 : 0.72, n: 3, foot: a < 8 ? 0.7 : 0.02});
        cap(t, f, 0, 2.4, 2.1); leafDoor(t, f, 3.05, 0.9, [1.55, 3.85], C.door); for (const e of [-1, 1]) slab(t, f.f, 3.05 + e * 0.54, 1.5, 0.16, 3.1, 0.08, C.stone, 0); slab(t, f.f, 3.05, 4.6, 1.3, 0.14, 0.2, C.stone, 0); doorSteps(t, f, 3.05, 1.0, 1.5, -1, C);
        slab(t, f.f, 2.0, A, 1.2, 1.35, 1.2, C.stone, -1.2); slab(t, f.f, 2.0, A + 0.15, 0.85, 1.05, 0.04, C.glass, 0); slab(t, f.f, 2.0, A + 0.15, 0.06, 1.05, 0.03, C.stone, 0.04); slab(t, f.f, 2.0, A + 1.35, 1.4, 0.13, 1.4, C.stone, -1.22);
      }});
  }
  { // ---- 1051: the bell gable over the studio window
    const F = AT[1], L = F.L, c = [0.92, 3.0, 5.1], w = 1.35, m = 3.1;
    houses.push({k: 2, tag, at: F, wall: C.brown, pui: [2.4, C.hard],
      wins: [...cells(c, w, [g.p(5.85, 7.6)], SASH(2, 2, S)), ...cells(c, w, [g.p(8.35, 10.0)], SASH(2, 2, S)), ...cells([c[0], c[2]], w, [g.p(10.75, 12.1)], SASH(3, 2, S)), at(c[1], w, g.p(10.55, 12.1), SASH(2, 2, S)), retailBay(1.85, 3.3, [2.55, 4.9], {pavementM: 2.4, door: false, signs: {}}), at(4.95, 1.15, [1.8, 3.75], DOOR()), at(4.95, 1.15, [3.9, 4.8], SASH(1, 1, S)), ...cells([1.05, 2.65], 1.2, [[0.25, 1.75]], SASH(2, 1, DF))],
      shell: {ridge: g.y(14.0), depth: 11.4},
      gable: {axis: m, neckHalf: 1.05, shoulderY: g.y(12.5), footY: g.y(12.2), clawTopY: g.y(13.85), corniceY: g.y(14.1), corniceH: 0.16, corniceHalf: 1.3, apexY: g.y(14.75), crown: 'segment', hoist: g.y(14.2), bell: {feet: {kind: 'vase', h: 0.55}, band: 0.2, headIn: 0.2, crest: {kind: 'palmette', h: 0.4}, lights: [{s: m - 0.05, w: 1.2, y: g.p(12.55, 13.8), cols: 2, rows: 2, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => { sill(t, f, c, w, [5.85, 8.35]); sill(t, f, [c[0], c[2]], w, [10.75]); sill(t, f, [c[1]], w, [10.55]); longBand(t, f, 0.1, 3.6, 4.92, 5.04, 0.12, C.stone); longBand(t, f, 0.1, 3.6, 2.4, 2.54, 0.12, C.hard); letters(t, f.f, 'N.V. ABAS', 1.9, 2.0, 0.03, 0.04, 0.02, C.iron); doorcase(t, f, 4.95, 1.15, 1.8, 3.75, 4.95, 0); }});
  }
  { // ---- 1053: the low bell gable
    const F = AT[2], L = F.L, c = [0.75, 2.2, 3.65], w = 1.0, m = 2.25;
    houses.push({k: 1, tag, at: F, wall: C.dim, pui: [1.05, C.hard],
      wins: [...cells(c, w, [g.p(4.75, 6.4)], SASH(2, 2, S)), ...cells([c[0], c[2]], w, [g.p(7.15, 8.6)], SASH(2, 2, S)), at(c[1], w, g.p(7.0, 8.6), SASH(2, 2, S)), at(c[0], 1.0, [0.6, 2.95], DOOR()), at(c[0], 1.0, [3.1, 4.1], SASH(1, 1, S)), ...cells(c.slice(1), 1.05, [[1.7, 4.1]], SASH(2, 1, {...S, bars: [1.5]}))],
      shell: {ridge: g.y(11.0), depth: 7.4},
      gable: {axis: m, neckHalf: 0.72, shoulderY: g.y(8.95), footY: g.y(8.7), clawTopY: g.y(10.6), corniceY: g.y(10.9), corniceH: 0.16, corniceHalf: 0.92, apexY: g.y(11.4), crown: 'segment', hoist: g.y(10.65), bell: {feet: {kind: 'scroll', r: 0.18}, band: 0.16, headIn: 0.14, lights: [{s: m, w: 0.95, y: g.p(9.05, 10.05), cols: 2, rows: 2, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => { sill(t, f, c, w, [4.75]); sill(t, f, [c[0], c[2]], w, [7.15]); puiPosts(t, f, [[c[0] - 0.62, 0.2], [c[0] + 0.62, 0.2]], 0.5, 4.2, C.stone, 0.08); slab(t, f.f, c[0], 4.2, 1.6, 0.14, 0.25, C.stone, 0); leafDoor(t, f, c[0], 1.0, [0.6, 2.95], C.door); slab(t, f.f, c[0], 0, 1.4, 0.5, 0.6, C.hard, 0); for (const s of c.slice(1)) slab(t, f.f, s, 1.57, 1.18, 0.12, 0.12, C.stone, 0); }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
