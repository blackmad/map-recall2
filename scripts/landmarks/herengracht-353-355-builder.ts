import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {stoopFront} from './canal-front-kit';
import {canalRow, photoGrid, puiPosts, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-353-355-footprints.json';

/**
 * Herengracht 353 and 355, seen from the canal left to right: a low black house over a pale pui with double doors, a scrolled dormer in its slate roof;
 * and a tall brown house of small panes over a white ground floor with grey shutters. Places and heights off the car of 6 February 2023 across the water
 * (TMX7316010203-002961_pano_0026_000127), raised 0.15 m to the pavement; ground floors off the street cars of March 2017 and January 2019.
 */
const C = {black: 'bronze', brown: 'brick', pale: 'ochre', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass', shut: 'pink'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.1}, S = {edge: 0.09, bar: 0.04};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-274', g = photoGrid(0, 0.15), R = source.nativeRings, front = (a: number[], z: number[]) => line(a as P2, z as P2);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };

export function buildHerengracht353355(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 353
    const A = front(R[0][3], R[0][7]), c = [0.97, 2.6, 4.22], w = 1.32, m = 2.7, T = g.y(4.95), y: [number, number, number] = [g.y(10.2), g.y(10.95), g.y(11.3)];
    houses.push({k: 0, tag, at: A, wall: C.black, pui: [T, C.pale],
      wins: [...cells(c, w, [g.p(5.55, 7.5), g.p(8.15, 9.7)], SASH(2, 2, E)), at(1.3, 1.62, [1.55, 3.65], DOOR()), at(1.3, 1.62, [3.8, 4.8], SASH(1, 1, DF)), ...cells([3.42, 4.55], 1.02, [[1.95, 4.8]], SASH(1, 2, DF)), ...cells([3.42, 4.55], 1.02, [[0.35, 1.45]], SASH(2, 2, DF))],
      shell: {ridge: 14.1, eaves: y[2] - 0.05, run: 2.6, hip: {left: 2.4, right: 2.4}, depth: 6.4}, cornice: {y, proj: 0.45},
      extra: (t, f) => {
        slab(t, f.f, m, y[2] + 0.02, 1.35, 1.3, 2.2, C.pale, -2.4); slab(t, f.f, m, y[2] + 1.32, 1.65, 0.12, 2.3, C.pale, -2.4); faceWindow(t, f, m, y[2] + 0.1, 1.0, 1.0, -0.2, {frame: C.stone, dark: C.glass}); slab(t, f.f, m, y[2] + 0.18, 0.05, 1.0, 0.03, C.dark, -0.1); for (const e of [-1, 1]) poly(t, f.f, m + e * 0.67, y[2] + 0.02, ([[0, 0], [0.34, 0], [0.32, 0.22], [0.18, 0.42], [0.12, 0.8], [0.18, 1.02], [0, 1.06]] as P2[]).map(([x, v]): P2 => [e * x, v]), 0.12, C.pale, -0.32); drawHoistBeam(t, f, m, y[2] + 1.6, {c: C.pale, hookC: C.dark, reach: 0.6, out: -0.3, hook: {}});
        sills(t, f, c, w, [5.55, 8.15], C.stone); longBand(t, f, 0, A.L, T, T + 0.14, 0.18, C.pale); longBand(t, f, 0, A.L, T + 0.14, T + 0.24, 0.32, C.pale); puiPosts(t, f, [[0.2, 0.32], [2.5, 0.4], [A.L - 0.08, 0.14]], 0.05, T, C.pale, 0.1); slab(t, f.f, 1.3, 1.6, 0.04, 2.0, 0.04, C.iron, -0.12); longBand(t, f, 2.75, A.L - 0.18, 1.6, 1.78, 0.1, C.pale); stoopFront(t, f.f, {t: 1.3, w: 2.3, top: 1.45, depth: 0.45, n: 5, stone: C.hard, rail: C.iron, run: 0.22}); slab(t, f.f, 2.5, 3.3, 0.2, 0.42, 0.22, C.iron, 0.14);
      }});
  }
  { // ---- 355
    const A = front(R[1][3], R[1][7]), c = [0.98, 2.65, 4.36], w = 1.16, T = g.y(3.2), y: [number, number, number] = [g.y(15.45), g.y(16.35), g.y(16.7)];
    houses.push({k: 1, tag, at: A, wall: C.brown, pui: [T, C.stone],
      wins: [...cells(c, w, [g.p(3.45, 5.8), g.p(7.1, 9.1)], SASH(4, 4, S)), ...cells([c[0], c[2]], w, [g.p(10.05, 11.7), g.p(12.85, 14.05)], SASH(3, 4, S)), at(c[1], w, g.p(9.75, 11.7), SASH(2, 1, DF)), at(c[1], w, g.p(12.7, 14.05), SASH(2, 1, DF)), ...cells([0.95, 2.7], 1.3, [[0.55, 2.35]], {...DOOR(), back: C.shut}), at(4.5, 1.15, [0.12, 2.45], DOOR())],
      shell: {ridge: 17.1, eaves: y[2] - 0.05, run: 1.5, depth: 6.8}, cornice: {y, proj: 0.45},
      extra: (t, f) => {
        sills(t, f, c, w, [3.45, 7.1], C.stone); sills(t, f, [c[0], c[2]], w, [10.05, 12.85], C.stone); sills(t, f, [c[1]], w, [9.75, 12.7], C.stone); for (const s of [1.8, 3.5]) for (const h of [6.05, 9.3, 14.2]) slab(t, f.f, s, g.y(h), 0.05, 0.5, 0.05, C.dark, 0); longBand(t, f, 0, A.L, T, T + 0.12, 0.13, C.stone); longBand(t, f, 0, 3.85, 0, 0.42, 0.06, C.hard); for (const s of [0.95, 2.7]) for (const h of [0.9, 1.2, 1.5, 1.8, 2.1]) slab(t, f.f, s, h, 1.18, 0.03, 0.03, C.hard, -0.13); slab(t, f.f, 3.6, 2.45, 0.24, 0.46, 0.26, C.iron, 0.14); slab(t, f.f, 4.5, 0.3, 0.04, 2.1, 0.03, C.iron, -0.12);
        drawHoistBeam(t, f, 2.65, y[2] + 0.1, {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.0, hook: {}});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
