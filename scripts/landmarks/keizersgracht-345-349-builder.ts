import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {along, cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {clipRing, stoop} from './canal-front-kit';
import {canalRow, photoGrid, puiPosts, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-345-349-footprints.json';

/**
 * Keizersgracht 345 to 349, seen from the canal left to right: a brown house whose toothed lijst runs on over the narrow gate house beside it, with a white
 * attic and a loft hatch above; a brick house of two wide bays; and one with bowed windows over a white shop front. The gate house, 347 and 349 are one
 * outline on the map, cut here at their party lines. Places off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_000167, 000168), raised 0.7 m
 * to the pavement on the car of January 2019 across the water; ground floors off the street cars of August 2016 and March 2023.
 */
const C = {brown: 'brick', gate: 'bronze', warm: 'ochre', blue: 'pink', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.09};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-275', g = photoGrid(0, 0.7), bow = (v: Win): Win => ({...v, head: {spring: v.y[1] - 0.16, segmental: true}});
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.12, w + 0.12, 0.11, 0.11, col, 0); };
const A345 = line([-8.067, -2.459], [-8.476, 2.43]), REST = line([-8.476, 2.43], [-9.429, 13.347]), CUT = [2.8, 7.15] as const;

export function buildKeizersgracht345349(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], y: [number, number, number] = [g.y(10.65), g.y(11.4), g.y(11.75)];
  { // ---- 345
    const c = [0.98, 2.58, 4.18], w = 1.0, L = A345.L, D = 4.18;
    houses.push({k: 0, tag, at: A345, wall: C.brown, pui: [1.75, C.blue],
      wins: [...cells(c, w, [g.p(5.7, 8.05)], SASH(1, 2, E)), ...cells([c[0], c[2]], w, [g.p(9.1, 10.5)], SASH(2, 2, E)), at(c[1], w, g.p(8.95, 10.5), SASH(2, 1, E)), ...cells(c.slice(0, 2), w, [g.p(1.3, 4.5)], SASH(1, 2, E)), at(D, 0.92, [1.6, 3.8], DOOR()), at(D, 0.92, [3.95, 5.25], SASH(3, 4, DF)), ...cells(c.slice(0, 2), 0.95, [[0.35, 1.3]], SASH(3, 1, DF))],
      shell: {ridge: 15.4, eaves: y[2] + 1.2, run: 3, depth: 12.6}, cornice: {y, proj: 0.5, dentils: 0.18},
      extra: (t, f) => {
        slab(t, f.f, L / 2, y[2], L - 0.1, 1.28, 0.4, C.stone, -0.35); slab(t, f.f, L / 2, y[2] + 1.28, L, 0.1, 0.55, C.stone, -0.42); faceWindow(t, f, c[1], y[2] + 0.08, 1.06, 1.25, 0.05, {frame: C.stone, dark: C.glass}); slab(t, f.f, c[1], y[2] + 0.12, 0.05, 1.15, 0.03, C.stone, 0.15); poly(t, f.f, c[1], y[2] + 1.36, [[0.95, 0], [0.55, 0.2], [0.42, 0.55], [0, 0.7], [-0.42, 0.55], [-0.55, 0.2], [-0.95, 0]], 0.5, C.stone, -0.3); drawHoistBeam(t, f, c[1], y[2] + 1.6, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.2, hook: {}});
        sills(t, f, c, w, [5.7], C.stone); sills(t, f, [c[0], c[2]], w, [9.1], C.stone); sills(t, f, [c[1]], w, [8.95], C.stone); longBand(t, f, 0, 3.5, g.y(1.3) - 0.16, g.y(1.3) - 0.03, 0.12, C.stone); for (const s of [0.16, 1.78, 3.38]) for (const h of [5.0, 8.3]) slab(t, f.f, s, g.y(h), 0.05, 0.5, 0.05, C.dark, 0);
        for (const e of [-1, 1]) slab(t, f.f, D + e * 0.58, 1.55, 0.22, 3.8, 0.15, C.stone, 0); slab(t, f.f, D, 5.35, 1.42, 0.18, 0.2, C.stone, 0); slab(t, f.f, D - 0.03, 5.52, 1.5, 0.13, 0.38, C.stone, 0); stoop(t, f.f, {t0: 3.45, t1: L, top: 1.5, depth: 1.0, flights: [{t: 3.45, dir: -1, n: 7}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- the gate house: three square windows over a garage door, under the lijst of 345
    const L = CUT[0], c = 1.62;
    houses.push({k: 1, tag, at: line(REST.A, along(REST, CUT[0])), wall: C.gate,
      wins: [...cells([c], 1.25, [g.p(3.25, 4.5), g.p(5.75, 7.05), g.p(8.1, 9.3)], SASH(2, 2, E)), at(c, 1.7, [0.2, 2.5], DOOR()), at(c, 1.7, [2.62, 3.4], SASH(3, 1, DF))],
      shell: {ridge: y[2] + 0.25, eaves: y[2] - 0.05, run: 3, depth: 12.2}, cornice: {y, proj: 0.5, dentils: 0.18},
      extra: (t, f) => { sills(t, f, [c], 1.25, [5.75, 8.1], C.stone); slab(t, f.f, c, 3.46, 1.95, 0.13, 0.14, C.hard, 0); for (const q of [-0.42, 0, 0.42]) slab(t, f.f, c + q, 0.25, 0.04, 2.15, 0.05, C.iron, -0.2); longBand(t, f, 0, L, 0, 0.18, 0.05, C.hard); }});
  }
  { // ---- 347
    const L = CUT[1] - CUT[0], c = [1.17, 3.0], w = 1.26, yy: [number, number, number] = [g.y(12.65), g.y(13.25), g.y(13.65)];
    houses.push({k: 2, tag, at: line(along(REST, CUT[0]), along(REST, CUT[1])), wall: C.warm, pui: [g.y(1.6), C.hard],
      wins: [...cells(c, w, [g.p(1.8, 3.95), g.p(4.95, 7.0), g.p(8.0, 10.05)], SASH(1, 2, E)), ...cells(c, w, [g.p(10.75, 12.25)], SASH(2, 1, E)), at(1.1, 1.1, [0.45, 1.7], SASH(3, 1, DF)), at(3.05, 1.0, [0.15, 1.8], DOOR())],
      shell: {ridge: 14.7, eaves: yy[2] - 0.05, run: 3, depth: 13}, cornice: {y: yy, proj: 0.4},
      extra: (t, f) => { sills(t, f, c, w, [4.95, 8.0, 10.75], C.stone); longBand(t, f, 0, L, g.y(1.42), g.y(1.58), 0.09, C.hard); for (const h of [0.5, 1.0]) longBand(t, f, 0, L, h + 0.4, h + 0.43, 0.03, C.dark); slab(t, f.f, L - 0.2, 3.05, 0.2, 0.42, 0.2, C.iron, 0.12); slab(t, f.f, L - 0.2, 3.47, 0.05, 0.05, 0.2, C.iron, 0); }});
  }
  { // ---- 349
    const L = REST.L - CUT[1], c = [0.74, 2.0, 3.2], w = 0.98, yy: [number, number, number] = [g.y(11.35), g.y(12.2), g.y(12.65)], T = g.y(3.15);
    houses.push({k: 3, tag, at: line(along(REST, CUT[1]), [-9.429, 13.347]), wall: C.warm, pui: [T, C.stone],
      wins: [...[[3.95, 6.3], [7.05, 8.75]].flatMap(([a, z]) => cells(c, w, [g.p(a, z)], SASH(1, 2, E)).map(bow)), ...cells(c, w, [g.p(9.45, 10.8)], SASH(1, 1, E)).map(bow), ...cells([0.85, 1.93], 0.98, [[0.75, 2.35]], SASH(3, 3, E)), ...cells([0.85, 1.93, 3.05], 0.98, [[2.5, 3.5]], SASH(3, 2, E)), at(3.05, 0.9, [0.2, 2.35], DOOR())],
      shell: {ridge: 13.8, eaves: yy[2] - 0.05, run: 3, depth: 12.4}, cornice: {y: yy, proj: 0.42},
      extra: (t, f) => { sills(t, f, c, w, [3.95, 7.05, 9.45], C.stone); for (const q of [0.35, 0.7]) slab(t, f.f, c[1], g.y(9.45) + q, w - 0.05, 0.03, 0.04, C.iron, 0.02); longBand(t, f, 0, L, T, T + 0.14, 0.2, C.stone); longBand(t, f, 0, L, T + 0.14, T + 0.28, 0.34, C.stone); puiPosts(t, f, [[0.17, 0.24], [2.49, 0.14], [L - 0.14, 0.24]], 0.05, T, C.stone, 0.1); longBand(t, f, 0, 2.45, 0, 0.2, 0.08, C.hard); }});
  }
  const row = source as unknown as RowSource, side = (ring: number[][], s: number, e: number) => { const p = along(REST, s); return clipRing(ring, ([x, z]) => e * ((x - p[0]) * REST.U[0] + (z - p[1]) * REST.U[1])); };
  const R = row.nativeRings[1], rings = [row.nativeRings[0], side(R, CUT[0], -1), side(side(R, CUT[0], 1), CUT[1], -1), side(R, CUT[1], 1)];
  const own = row.surfaces.map((q, i) => ({q, k: row.surfacePand[i]})), all = rings.flatMap((_, r) => own.filter(o => o.k === Math.min(r, 1)).map(o => ({...o, k: r})));
  canalRow(b, {nativeRings: rings, surfaces: all.map(o => o.q), surfacePand: all.map(o => o.k)}, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
