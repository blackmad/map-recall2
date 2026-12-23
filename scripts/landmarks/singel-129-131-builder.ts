import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {canalRow, leafDoor, photoGrid, rowParts, weldCorners, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './singel-129-131-footprints.json';

/**
 * Singel 129 and 131 on the south corner of the Nieuwe Spaarpotsteeg: two low black houses, 129 with white casements and a dark red arched door, 131 with a lijst
 * over one small window. Heights and places off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_001464), raised 0.4 m to the pavement; ground
 * floors off the street cars of February and March 2023.
 */
const C = {black: 'bronze', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', door: 'blue', wine: 'red'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, S = {edge: 0.12, bar: 0.05};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-303', raw = weldCorners(source as unknown as RowSource, 0.05), R = raw.nativeRings, g = photoGrid(0, 0.4);
const P = [R[1][1], R[0][0], R[0][1]] as P2[], AT = P.slice(1).map((p, i) => line(P[i], p));

export function buildSingel129131(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill, cap, cased} = rowParts(g.y, C);
  { // ---- 129
    const F = AT[0], L = F.L, c = [1.02, 2.68], w = 1.14, y: [number, number, number] = [g.y(10.15), g.y(10.75), g.y(11.05)];
    houses.push({k: 1, tag, at: F, wall: C.black, pui: [2.15, C.hard],
      wins: [...cells(c, w, [g.p(2.35, 4.65), g.p(5.45, 7.65)], SASH(2, 1, {...S, bars: [1.7]}), 0.08), ...cells(c, w, [g.p(8.45, 9.6)], SASH(2, 1, S), 0.08), at(1.02, 1.0, [0.12, 1.8], DOOR()), at(2.68, 0.98, [1.0, 1.85], SASH(2, 1, DF))],
      shell: {ridge: g.y(11.6), eaves: y[2] - 0.05, run: 2}, cornice: {y, proj: 0.45},
      extra: (t, f) => { sill(t, f, c, w, [2.35, 5.45, 8.45]); cap(t, f, 0, L, 2.0); leafDoor(t, f, 1.02, 1.0, [0.12, 1.8], C.wine, 0.2); for (const s of c) windowRail(t, f, s, w, g.y(8.55), 0.3, C.iron, {out: 0.06, bars: 3}); windowRail(t, f, 2.68, 1.0, 1.0, 0.75, C.iron, {out: 0.05, bars: 6}); slab(t, f.f, c[0], g.y(5.5), 0.75, 0.24, 0.26, C.hard, 0.03); drawHoistBeam(t, f, L / 2, g.y(10.5), {c: C.stone, hookC: C.dark, hook: {}}); }});
  }
  { // ---- 131
    const F = AT[1], L = F.L, c = [1.02, 2.62], w = 1.26, y: [number, number, number] = [g.y(6.95), g.y(7.35), g.y(7.7)];
    houses.push({k: 0, tag, at: F, wall: C.black,
      wins: [...cells(c, w, [g.p(3.8, 5.45)], SASH(2, 1, {...DF, bars: [0.95]})), at(1.8, 0.62, g.p(6.1, 6.85), SASH(1, 1, S)), at(1.12, 1.4, [1.1, 3.35], SASH(3, 1, {...DF, bars: [1.6]})), at(2.8, 0.88, [0.55, 2.55], DOOR()), at(2.8, 0.88, [2.68, 3.35], SASH(1, 1, DF))],
      shell: {ridge: g.y(9.6), eaves: y[2] - 0.05, run: 2.4}, cornice: {y, proj: 0.4},
      extra: (t, f) => { cased(t, f, c, w, [g.p(3.8, 5.45)]); sill(t, f, c, w, [3.8]); for (const s of c) windowRail(t, f, s, w, g.y(3.85), 0.32, C.iron, {out: 0.05, bars: 6}); cased(t, f, [1.12], 1.4, [[1.1, 3.35]]); slab(t, f.f, 1.12, 3.35, 1.64, 0.12, 0.08, C.stone, 0); slab(t, f.f, 1.12, 0.98, 1.6, 0.12, 0.12, C.stone, 0); cased(t, f, [2.8], 0.88, [[0.55, 3.35]]); slab(t, f.f, 2.8, 3.35, 1.12, 0.12, 0.08, C.stone, 0); leafDoor(t, f, 2.8, 0.88, [0.55, 2.55], C.door, 0.2); for (let k = 0; k < 2; k++) slab(t, f.f, 2.8, k * 0.25, 1.2, 0.25, 0.65 - k * 0.28, C.hard, 0); longBand(t, f, 0, L, 0, 0.45, 0.05, C.hard); }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
