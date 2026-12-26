import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, line} from './canal-monument-row-kit';
import {urn} from './canal-front-kit';
import {canalRow, clawLeaves, cutOutline, leafDoor, paneKinds, photoGrid, plainFronts, puiPosts, rowParts, stretch, windowRail, type CanalHouse, type HouseGable, type RowSource} from './canal-house';
import source from './singel-413-419-footprints.json';

/**
 * Singel 413 to 419 opposite the flower market, two outlines with two fronts each. 413 a brown neck gable of small panes with shutters; 415 a cafe behind a
 * white pui on a grey foot, under a high lijst with its hoist house; 417 the same height with a dentilled lijst, its shop up six steps; 419 a low neck gable
 * with a shop at street level. Read off the street cars of 13 January 2023 (TMX7316010203-002932_pano_0001_000248 and _000250) and 8 January 2020
 * (TMX7316010203-001544_pano_0001_000022), 13 m off, whose grid stands on the pavement and meets the roofs of 3DBAG.
 */
const C = {brown: 'greyBrick', dim: 'bronze', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', green: 'pink'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, S = {edge: 0.11, bar: 0.045}, FINE = {edge: 0.1, bar: 0.035};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const src = source as unknown as RowSource, g = photoGrid(0, 0), tag = 'w01-231';
const A = line([-6.85, -0.23], [-0.49, 7.57]), B = line([-0.49, 7.57], [5.68, 15.21]), CUT = [4.98, 4.87];
const flat = plainFronts(src, [{k: 0, at: A}, {k: 1, at: B}], 0.6), one = cutOutline(flat, 0, A, [CUT[0]]), two = cutOutline(flat, 1, B, [CUT[1]]);
const raw: RowSource = {nativeRings: [...one.nativeRings, ...two.nativeRings], surfaces: [...one.surfaces, ...two.surfaces], surfacePand: [...one.surfacePand, ...two.surfacePand.map(p => p + 2)]};
/** straight steps up to a door, coming forward */
const steps = (t: BuildingTools, f: Parameters<typeof longBand>[1], s: number, w: number, top: number, out = 0.5) => { const n = Math.max(2, Math.round(top / 0.2)), h = top / n; for (let k = 0; k < n; k++) slab(t, f.f, s, h * k, w, h, out + (n - 1 - k) * 0.22, C.hard, 0); };
const shutters = (t: BuildingTools, f: Parameters<typeof longBand>[1], at: number[], y: P2, w: number) => { for (const s of at) { slab(t, f.f, s, y[0], w, y[1] - y[0], 0.05, C.door, 0.05); slab(t, f.f, s, (y[0] + y[1]) / 2 - 0.05, w, 0.1, 0.03, C.iron, 0.1); } };

export function buildSingel413419(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill, cap, doorcase} = rowParts(g.y, C);
  { // ---- 413: small panes under a carved neck
    const F = stretch(A, 0, CUT[0]), L = F.L, m = 2.42, c = [0.9, m, 3.95], w = 1.14;
    const gable: HouseGable = {axis: m, neckHalf: 0.92, shoulderY: 14.95, footY: 14.4, clawTopY: 17.1, corniceY: 17.15, corniceH: 0.32, corniceHalf: 1.12, apexY: 18.2, crown: 'segment', neck: {scroll: 0.3, wingTop: 0.18, ledge: true, shell: true, crest: {kind: 'palmette', h: 0.5}, lights: [{s: m, w: 1.1, y: [14.5, 15.85], cols: 1, rows: 1, depth: 0.06, sill: C.stone}]}};
    houses.push({k: 0, tag, at: F, wall: C.brown, pui: [1.9, C.hard],
      wins: [at(0.87, 0.95, [2.05, 3.95], DOOR()), at(0.87, 0.95, [4.05, 5.1], SASH(1, 1, S)), ...cells(c.slice(1), w, [[2.4, 5.1]], SASH(4, 6, FINE)), ...cells(c, w, [[6.05, 8.45]], SASH(4, 5, FINE), 0.05), ...cells(c, w, [[9.2, 11.3]], SASH(4, 5, FINE), 0.05), ...cells([c[0], c[2]], w, [[12.1, 13.9]], SASH(4, 4, FINE), 0.05), at(m, w, [11.85, 13.9], SASH(4, 5, FINE)), at(2.42, 0.95, [0.75, 1.45], SASH(3, 1, FINE)), at(3.92, 0.95, [0.12, 1.5], DOOR())],
      shell: {ridge: 16.6, depth: 9.3}, gable,
      extra: (t, f) => {
        clawLeaves(t, f, gable, 6, C.stone); for (const s of [0.24, L - 0.24]) urn(t, f.f, s, 15.0, 0.75, C.stone, -0.18); slab(t, f.f, m, 14.56, 0.96, 1.23, 0.04, C.dark, 0.11); drawHoistBeam(t, f, m, 16.5, {c: C.stone, hookC: C.dark, hook: {}}); sill(t, f, c, w, [6.05, 9.2]); sill(t, f, [c[0], c[2]], w, [12.1]); sill(t, f, [m], w, [11.85]); sill(t, f, c.slice(1), w, [2.4]);
        shutters(t, f, [1.66, 3.19], [12.0, 13.95], 0.36); doorcase(t, f, 0.87, 0.95, 2.0, 5.15, 5.75, 1); slab(t, f.f, 0.87, 5.12, 1.2, 0.3, 0.06, C.stone, 0); cap(t, f, 1.7, L, 1.86); leafDoor(t, f, 3.92, 0.95, [0.12, 1.5], C.door, 0.2);
        for (const s of c.slice(1)) slab(t, f.f, s, 5.0, 1.25, 0.34, 0.3, C.iron, 0);
      }});
  }
  { // ---- 415: a cafe in a white pui
    const F = stretch(A, CUT[0], A.L), L = F.L, c = [0.95, 2.55, 4.15], w = 1.17, y: P2 = [15.85, 17.3];
    houses.push({k: 1, tag, at: F, wall: C.dim, pui: [1.85, C.hard],
      wins: [at(0.93, 1.0, [2.0, 3.62], DOOR()), at(0.93, 1.05, [3.78, 4.8], SASH(1, 1, DF)), retailBay(2.58, 1.12, [1.95, 4.8], {signs: {main: {y0: 4.88, y1: 5.22, outM: 0.11}}, door: false}), retailBay(4.12, 1.2, [1.95, 4.8], {signs: {}, door: false}), ...cells(c, w, [[5.8, 7.95]], SASH(3, 2, S), 0.05), ...cells(c, w, [[8.75, 10.6], [11.35, 13.25]], SASH(3, 2, S), 0.05), ...cells([c[0], c[2]], w, [[14.05, 15.35]], SASH(2, 2, S)), at(c[1], w, [13.75, 15.35], SASH(2, 1, S)), at(2.55, 0.95, [0.6, 1.45], SASH(2, 1, DF)), at(4.12, 1.05, [0.15, 1.5], DOOR())],
      shell: {ridge: 18.2, eaves: 17.75, run: 1.4, depth: 9.6}, cornice: {y: [y[0], y[1], 17.8], proj: 0.55, consoles: [0.2, 1.75, 3.35, L - 0.2]},
      extra: (t, f) => {
        sill(t, f, c, w, [5.8, 8.75, 11.35]); sill(t, f, [c[0], c[2]], w, [14.05]); windowRail(t, f, c[1], 1.1, 13.82, 0.75, C.iron, {out: 0.1, bars: 8}); slab(t, f.f, 2.75, 17.25, 0.5, 1.0, 0.85, C.stone, -0.1); slab(t, f.f, 2.75, 18.25, 0.62, 0.08, 0.95, C.stone, -0.12);
        longBand(t, f, 0, L, 1.72, 1.9, 0.14, C.hard); slab(t, f.f, 0.93, 3.6, 1.1, 0.2, 0.08, C.stone, 0); puiPosts(t, f, [[0.2, 0.4], [1.72, 0.58], [3.33, 0.36], [L - 0.18, 0.36]], 1.9, 4.82, C.stone, 0.12); longBand(t, f, 0, L, 4.8, 5.3, 0.1, C.stone); longBand(t, f, 0, L, 5.3, 5.5, 0.34, C.stone); leafDoor(t, f, 0.93, 1.0, [2.0, 3.62], C.door, 0.22); steps(t, f, 0.93, 1.5, 1.95); leafDoor(t, f, 4.12, 1.05, [0.15, 1.5], C.door, 0.2);
        slab(t, f.f, L / 2, 4.86, L - 0.3, 0.2, 0.55, C.green, 0.02);
      }});
  }
  { // ---- 417: dentils, a shop up the steps
    const F = stretch(B, 0, CUT[1]), L = F.L, c = [0.92, 2.42, 3.95], w = 1.15;
    houses.push({k: 2, tag, at: F, wall: C.dim, pui: [5.65, C.stone],
      wins: [retailBay(2.95, 2.85, [1.5, 4.85], {signs: {main: {y0: 5.0, y1: 5.32, outM: 0.1}}}), at(0.68, 1.05, [1.4, 3.45], DOOR()), at(0.68, 1.05, [3.6, 4.85], SASH(2, 1, DF)), ...cells(c, w, [[6.2, 8.7]], SASH(2, 2, S), 0.05), ...cells(c, w, [[9.7, 11.9]], SASH(3, 2, S), 0.05), ...cells([c[0], c[2]], w, [[12.65, 14.45]], SASH(2, 2, S)), at(c[1], w, [12.4, 14.45], SASH(2, 1, S)), at(3.95, 1.1, [0.12, 1.15], DOOR())],
      shell: {ridge: 18.0, eaves: 17.55, run: 1.4, depth: 9.9}, cornice: {y: [15.3, 17.05, 17.62], proj: 0.55, dentils: 0.42},
      extra: (t, f) => {
        sill(t, f, c, w, [6.2, 9.7]); sill(t, f, [c[0], c[2]], w, [12.65]); windowRail(t, f, c[1], 1.08, 12.46, 0.75, C.iron, {out: 0.1, bars: 8}); slab(t, f.f, 2.25, 17.1, 0.45, 0.95, 0.85, C.stone, -0.1); slab(t, f.f, 2.25, 18.05, 0.56, 0.08, 0.95, C.stone, -0.12);
        slab(t, f.f, L / 2 + 0.65, 0, L - 1.3, 0.1, 0.06, C.hard, 0); longBand(t, f, 1.35, L, 1.28, 1.44, 0.16, C.stone); puiPosts(t, f, [[0.08, 0.14], [1.38, 0.24], [L - 0.24, 0.36]], 1.44, 4.95, C.stone, 0.12); slab(t, f.f, 2.98, 1.5, 0.16, 3.35, 0.06, C.stone, 0); longBand(t, f, 0, L, 4.95, 5.4, 0.1, C.door); longBand(t, f, 0, L, 5.45, 5.7, 0.36, C.stone); leafDoor(t, f, 0.68, 1.05, [1.4, 3.45], C.door, 0.22); steps(t, f, 0.68, 1.3, 1.36);
      }});
  }
  { // ---- 419: the low neck gable
    const F = stretch(B, CUT[1], B.L), L = F.L, m = 2.58, c = [1.0, m, 4.12], w = 1.1;
    const gable: HouseGable = {axis: m, neckHalf: 1.12, shoulderY: 12.8, footY: 12.5, clawTopY: 14.95, corniceY: 15.0, corniceH: 0.3, corniceHalf: 1.32, apexY: 15.95, crown: 'segment', neck: {scroll: 0.3, wingTop: 0.16, ledge: true, shell: true, lights: [{s: m, w: 1.1, y: [12.7, 14.0], cols: 1, rows: 1, depth: 0.06, sill: C.stone}]}};
    houses.push({k: 3, tag, at: F, wall: C.brown, pui: [4.75, C.stone],
      wins: [retailBay(3.25, 3.05, [0.4, 3.3], {signs: {main: {y0: 3.55, y1: 4.05, outM: 0.12}}}), at(1.0, 0.9, [0.4, 2.65], DOOR()), at(1.0, 0.9, [2.78, 3.35], SASH(2, 1, S)), ...cells([c[0], c[2]], 0.95, [[5.15, 7.2], [7.95, 9.75], [10.5, 12.0]], SASH(4, 4, FINE), 0.05), ...cells([m], w, [[5.15, 7.2], [7.95, 9.75], [10.3, 12.0]], SASH(5, 4, FINE), 0.05)],
      shell: {ridge: 14.6, depth: 10.2}, gable,
      extra: (t, f) => {
        for (const s of [0.4, L - 0.42]) urn(t, f.f, s, 12.85, 0.5, C.stone, -0.18); slab(t, f.f, m, 12.76, 0.96, 1.18, 0.04, C.dark, 0.11); drawHoistBeam(t, f, m, 14.5, {c: C.stone, hookC: C.dark, hook: {}}); sill(t, f, [c[0], c[2]], 0.95, [5.15, 7.95, 10.5]); sill(t, f, [m], w, [5.15, 7.95, 10.3]); shutters(t, f, [1.76, 3.4], [10.4, 11.95], 0.4);
        puiPosts(t, f, [[0.2, 0.32], [1.6, 0.2], [L - 0.14, 0.24]], 0, 3.45, C.stone, 0.12); longBand(t, f, 0, L, 3.48, 4.4, 0.08, C.stone); longBand(t, f, 0, L, 4.4, 4.55, 0.2, C.stone); longBand(t, f, 0, L, 4.55, 4.78, 0.36, C.stone); leafDoor(t, f, 1.0, 0.9, [0.4, 2.65], C.door, 0.22); steps(t, f, L / 2, L - 0.4, 0.36, 0.25);
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
