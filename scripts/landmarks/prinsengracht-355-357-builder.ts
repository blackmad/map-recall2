import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {lumps, stoop} from './canal-front-kit';
import {canalRow, photoGrid, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-355-357-footprints.json';

/**
 * Prinsengracht 355 and the two fronts of 357, seen from the canal left to right: a low bell gable, and a pair of tall ones that share a carved foot,
 * the left of them with a red deer on a round stone either side of its loft hatch. Places and heights off the boat of 22 January 2021
 * (TMX7316010203-001974_pano_0000_000598), raised 0.4 m to the pavement; ground floors off the car of March 2023 across the water.
 */
const C = {low: 'ochre', brown: 'brick', deer: 'red', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.1};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-273', g = photoGrid(0, 0.4);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
/** the deer on its round stone, over a carved foot */
const medallion = (t: BuildingTools, f: FR, s: number, y: number) => {
  poly(t, f.f, s, y, Array.from({length: 20}, (_, i): P2 => [0.35 * Math.cos(Math.PI * i / 10), 0.35 * Math.sin(Math.PI * i / 10)]), 0.05, C.stone, 0); ringSlab(t, f.f, s, y, 0.31, 0.37, 0.09, C.stone, 0, 20);
  poly(t, f.f, s, y - 0.03, [[-0.17, 0.08], [-0.18, -0.02], [-0.14, -0.22], [-0.1, -0.22], [-0.11, -0.03], [0.07, -0.03], [0.09, -0.22], [0.13, -0.22], [0.13, 0.02], [0.17, 0.14], [0.24, 0.13], [0.24, 0.18], [0.17, 0.22], [0.15, 0.31], [0.12, 0.31], [0.12, 0.22], [0.05, 0.3], [0.03, 0.28], [0.1, 0.19], [0.06, 0.08]].slice().reverse() as P2[], 0.04, C.deer, 0.05);
  poly(t, f.f, s, y - 0.55, [[0.62, 0], [0.62, 0.12], [0.42, 0.16], [0.3, 0.26], [-0.3, 0.26], [-0.42, 0.16], [-0.62, 0.12], [-0.62, 0]], 0.09, C.stone, 0); lumps(t, f.f, s, y - 0.44, 0.09, [[-0.42, 0, 0.09, 1.4, 0.8, 0.5], [0.42, 0, 0.09, 1.4, 0.8, 0.5], [0, 0.02, 0.09, 1.6, 0.8, 0.5]], C.stone);
};

export function buildPrinsengracht355357(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 355
    const c = [1.02, 2.55, 4.05], m = 2.48, w = 1.12, L = 5.0, D = 1.0, foot = g.y(10.55);
    houses.push({k: 0, tag, at: line([-10.997, -2.226], [-11.199, 2.772]), wall: C.low, pui: [1.15, C.stone],
      wins: [...cells(c, w, [g.p(4.95, 7.05)], SASH(3, 3, E)), ...cells(c, w, [g.p(8.0, 10.1)], SASH(3, 3, E)), ...cells(c.slice(1), w, [[1.3, 4.3]], SASH(2, 4, E)), at(D, 1.02, [1.3, 2.9], DOOR()), at(D, 1.02, [3.05, 4.25], SASH(1, 1, E)), at(2.4, 0.9, [0.3, 1.0], SASH(3, 1, DF)), at(3.8, 0.75, [0.1, 1.0], SASH(1, 1, DF))],
      shell: {ridge: 14.6, depth: 17.8}, gable: {axis: m, neckHalf: 0.88, shoulderY: g.y(11.45), footY: foot, clawTopY: g.y(13.4), corniceY: g.y(13.95), corniceH: 0.12, corniceHalf: 0.98, apexY: g.y(14.85), crown: 'segment', hoist: g.y(14.35), bell: {feet: {kind: 'scroll', r: 0.16}, band: 0.13, headIn: 0.08, lights: [{s: m, w: 1.1, y: g.p(10.7, 12.2), cols: 2, rows: 1, depth: 0.06, sill: C.stone}, {s: m - 0.02, w: 0.56, y: g.p(12.75, 13.45), depth: 0.06}]}},
      extra: (t, f) => {
        sills(t, f, c, w, [4.95, 8.0], C.stone); for (const s of c.slice(1)) slab(t, f.f, s, 1.17, w + 0.14, 0.12, 0.12, C.stone, 0); for (const s of [0.16, 1.8, 3.3, L - 0.16]) for (const y of [4.75, 7.65]) slab(t, f.f, s, y, 0.05, 0.55, 0.05, C.dark, 0);
        ringSlab(t, f.f, D, 3.65, 0.42, 0.47, 0.04, C.stone, -0.12, 18); for (const e of [-1, 1]) poly(t, f.f, D, 3.65, e > 0 ? [[-0.42, -0.45], [0.42, 0.4], [0.42, 0.45], [-0.42, -0.4]] : [[-0.42, 0.4], [0.42, -0.45], [0.42, -0.4], [-0.42, 0.45]], 0.04, C.stone, -0.12); slab(t, f.f, D, 4.34, 1.3, 0.12, 0.12, C.stone, 0);
        stoop(t, f.f, {t0: 0.25, t1: 1.72, top: 1.2, depth: 1.0, flights: [{t: 1.72, dir: 1, n: 6}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 357, the left front
    const c = [1.25, 2.72, 4.22], m = c[1], w = 1.08, L = 5.44, foot = g.y(13.45);
    houses.push({k: 1, tag, at: line([-11.199, 2.772], [-11.602, 8.197]), wall: C.brown,
      wins: [...cells(c, w, [g.p(2.85, 5.05), g.p(5.85, 8.2)], SASH(2, 3, E)), ...cells(c, w, [g.p(9.1, 10.75)], SASH(2, 2, E)), at(m, 1.08, g.p(11.5, 13.0), SASH(2, 1, E)), at(1.15, 1.02, [0.25, 2.2], DOOR()), at(1.15, 1.02, [2.32, 2.6], SASH(1, 1, DF)), ...cells(c.slice(1), w, [[0.95, 2.6]], SASH(2, 2, DF))],
      shell: {ridge: 16.6, depth: 18.6}, gable: {axis: m, neckHalf: 0.95, shoulderY: g.y(13.7), footY: foot, clawTopY: g.y(15.7), corniceY: g.y(16.3), corniceH: 0.18, corniceHalf: 1.1, apexY: g.y(17.25), crown: 'segment', hoist: g.y(15.55), bell: {feet: {kind: 'carved', w: 1.0, h: 0.8}, band: 0.2, headIn: 0.18, lights: [{s: m, w: 0.96, y: g.p(13.6, 14.55), cols: 2, rows: 1, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => { sills(t, f, c, w, [2.85, 5.85, 9.1], C.stone); sills(t, f, [m], 1.08, [11.5], C.stone); for (const s of [1.12, 4.28]) medallion(t, f, s, g.y(12.45)); longBand(t, f, 0, L, 2.76, 2.92, 0.08, C.hard); for (const s of c.slice(1)) slab(t, f.f, s, 0.8, w + 0.14, 0.12, 0.12, C.hard, 0); longBand(t, f, 0, L, 0, 0.28, 0.06, C.hard); slab(t, f.f, 1.15, 0, 1.3, 0.2, 0.4, C.hard, 0); for (const s of [0.45, 1.98, 3.48, 5.0]) slab(t, f.f, s, 11.35, 0.05, 0.5, 0.05, C.dark, 0); }});
  }
  { // ---- 357, the right front
    const c = [1.17, 2.96, 4.74], m = c[1], w = 1.22, L = 5.44, foot = g.y(13.45);
    houses.push({k: 2, tag, at: line([-11.602, 8.197], [-12.006, 13.619]), wall: C.brown,
      wins: [...cells(c, w, [g.p(2.85, 5.05), g.p(5.9, 8.3)], SASH(2, 3, E)), ...cells(c, w, [g.p(9.1, 10.85)], SASH(2, 2, E)), ...cells([c[0], c[2]], w, [g.p(12.0, 12.8)], SASH(2, 1, E)), at(m, w, g.p(11.4, 12.8), SASH(2, 1, E)), ...cells(c.slice(0, 2), w, [[0.95, 2.6]], SASH(2, 2, DF)), at(4.7, 1.02, [0.25, 2.2], DOOR()), at(4.7, 1.02, [2.32, 2.6], SASH(1, 1, DF))],
      shell: {ridge: 16.6, depth: 18.3}, gable: {axis: m, neckHalf: 0.98, shoulderY: g.y(13.65), footY: foot, clawTopY: g.y(15.5), corniceY: g.y(16.1), corniceH: 0.18, corniceHalf: 1.16, apexY: g.y(17.05), crown: 'segment', hoist: g.y(16.1), bell: {feet: {kind: 'carved', w: 1.0, h: 0.75}, band: 0.2, headIn: 0.18, lights: [{s: m - 0.05, w: 1.18, y: g.p(13.6, 14.85), cols: 2, rows: 1, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => { sills(t, f, c, w, [2.85, 5.9, 9.1], C.stone); sills(t, f, [c[0], c[2]], w, [12.0], C.stone); sills(t, f, [m], w, [11.4], C.stone); longBand(t, f, 0, L, 2.76, 2.92, 0.08, C.hard); for (const s of c.slice(0, 2)) slab(t, f.f, s, 0.8, w + 0.14, 0.12, 0.12, C.hard, 0); longBand(t, f, 0, L, 0, 0.28, 0.06, C.hard); slab(t, f.f, 4.7, 0, 1.2, 0.2, 0.4, C.hard, 0); slab(t, f.f, 0.06, 0.4, 0.07, 13, 0.08, C.hard, 0); }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
