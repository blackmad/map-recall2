import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {stoop} from './canal-front-kit';
import {canalRow, onOnePlane, photoGrid, puiPosts, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-249-253-footprints.json';

/**
 * Prinsengracht 249 to 253, seen from the canal left to right: a brick house under a high white lijst, a dormer with a pediment above; a black one, a
 * white moulding over its tall ground floor and two doors side by side in one white case; and a lower one with a white pui and red tiles. Places and
 * heights off the boat of 25 January 2021 (TMX7316010203-001979_pano_0001_000303), raised 0.6 m to the pavement; ground floors off the street cars of
 * May 2018 and March 2023.
 */
const C = {brown: 'ochre', black: 'brick', plum: 'bronze', red: 'red', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.1}, S = {edge: 0.11, bar: 0.04};
const tag = 'w06-300', g = photoGrid(0, 0.6), R = source.nativeRings, bow = (v: Win): Win => ({...v, head: {spring: v.y[1] - 0.1, segmental: true}});
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
/** the star of thin bars in a door's light, `w` by `h` */
const star = (t: BuildingTools, f: FR, s: number, y: number, w: number, h: number) => {
  const q = (i: number): P2 => (i % 2 ? [w * 0.17 * Math.sign(Math.cos(i * Math.PI / 4)), h * 0.17 * Math.sign(Math.sin(i * Math.PI / 4))] : [w * 0.48 * Math.cos(i * Math.PI / 4), h * 0.48 * Math.sin(i * Math.PI / 4)]);
  for (let i = 0; i < 8; i++) { const [x0, y0] = q(i), [x1, y1] = q(i + 1), l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * 0.02, ny = (x1 - x0) / l * 0.02; poly(t, f.f, s, y, [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], 0.03, C.stone, -0.12); }
};
/** a white dormer behind the lijst: its front just behind the wall's face, a small gable or lid on top, its hoist beam */
const loft = (t: BuildingTools, f: FR, s: number, y: number, w: number, h: number, n = 2) => {
  slab(t, f.f, s, y + 0.02, w, h, 2.0, C.stone, -2.05); poly(t, f.f, s, y + h + 0.02, [[w / 2 + 0.16, 0], [w / 2 + 0.16, 0.1], [0.12, 0.42], [-0.12, 0.42], [-w / 2 - 0.16, 0.1], [-w / 2 - 0.16, 0]], 2.05, C.stone, -2.0); faceWindow(t, f, s, y + 0.12, w - 0.4, h - 0.34, -0.05, {frame: C.stone, dark: C.glass});
  for (let k = 1; k < n; k++) slab(t, f.f, s - (w - 0.4) / 2 + (w - 0.4) * k / n, y + 0.2, 0.045, h - 0.34, 0.03, C.stone, 0.05); for (const e of [-1, 1]) poly(t, f.f, s + e * (w / 2 - 0.01), y + 0.02, ([[0, 0], [0.3, 0], [0.28, 0.2], [0.14, 0.42], [0.08, h * 0.7], [0, h * 0.8]] as P2[]).map(([x, v]): P2 => [e * x, v]), 0.12, C.stone, -0.2); drawHoistBeam(t, f, s, y + h + 0.42, {c: C.stone, hookC: C.dark, reach: 0.8, out: -0.1, hook: {}});
};

export function buildPrinsengracht249253(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], A253 = line(R[2][0] as P2, R[2][5] as P2);
  { // ---- 249
    const A = line(R[0][1] as P2, R[0][5] as P2), L = A.L, c = [1.18, 2.88, 4.55], w = 1.2, P = g.y(1.25), D = 1.15, y: [number, number, number] = [g.y(11.8), g.y(12.65), g.y(13.05)];
    houses.push({k: 0, tag, at: A, wall: C.brown, pui: [P, C.hard],
      wins: [...cells(c, w, [g.p(4.1, 6.0), g.p(6.95, 8.72), g.p(9.6, 11.1)], SASH(2, 2, {frame: C.dark, edge: 0.08})).map(bow), ...cells(c.slice(1), w, [g.p(1.42, 3.35)], SASH(2, 2, {frame: C.dark, edge: 0.08})), ...cells([D - 0.38, D + 0.38], 0.66, [[1.5, 3.38]], DOOR()), at(D, 1.42, [3.52, 3.95], SASH(2, 1, E)), at(4.6, 1.0, [0.12, 1.5], DOOR()), at(2.88, 1.1, [0.6, 1.5], SASH(3, 1, DF))],
      shell: {ridge: 15.0, eaves: y[2] - 0.05, run: 2.4, depth: 11}, cornice: {y, proj: 0.5},
      extra: (t, f) => { longBand(t, f, 0, L, y[0] + 0.3, y[0] + 0.38, 0.1, C.stone); loft(t, f, 2.85, y[2], 1.5, 1.3); poly(t, f.f, 2.85, y[2] + 1.4, [[1.0, 0], [1.0, 0.1], [0, 0.62], [-1.0, 0.1], [-1.0, 0]], 0.5, C.stone, -0.28); for (const [y0, k] of [[4.1, 0], [6.95, 0], [9.6, 0], [1.42, 1]]) sills(t, f, c.slice(k), w, [y0], C.stone); longBand(t, f, 0, L, g.y(3.78), g.y(3.9), 0.12, C.hard); slab(t, f.f, 1.15, 4.12, 0.16, 0.24, 0.16, C.iron, 0.03); slab(t, f.f, L - 0.45, y[2] + 0.1, 0.6, 1.0, 0.6, C.black, -2.4); slab(t, f.f, L - 0.45, y[2] + 1.1, 0.4, 0.3, 0.3, C.tile, -2.25); stoop(t, f.f, {t0: 0.1, t1: 2.1, top: 1.4, depth: 1.15, flights: [{t: 2.1, dir: 1, n: 5}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 251
    const A = line(R[1][2] as P2, R[1][5] as P2), L = A.L, c = [1.22, 2.92, 4.56], W = [1.02, 1.45, 1.08], D = 4.58, y: [number, number, number] = [g.y(11.88), g.y(12.65), g.y(13.02)], B = g.y(6.12);
    houses.push({k: 1, tag, at: A, wall: C.black,
      wins: [...[g.p(6.6, 8.5), g.p(9.72, 11.6)].flatMap(v => c.map((s, i) => at(s, W[i], v, SASH(i === 1 ? 5 : 3, 3, S)))), at(1.85, 1.68, g.p(2.25, 5.6), SASH(3, 5, E)), ...cells([D - 0.47, D + 0.47], 0.8, [[2.25, 4.25]], DOOR()), ...cells([D - 0.47, D + 0.47], 0.8, [[4.42, 6.15]], SASH(2, 3, S)), at(0.95, 1.3, [0.3, 1.85], SASH(3, 2, DF)), at(2.2, 0.8, [1.0, 1.85], SASH(2, 1, DF)), at(4.2, 0.95, [0.12, 1.7], DOOR())],
      shell: {ridge: 13.95, eaves: y[2] - 0.05, run: 2, depth: 11.6}, cornice: {y, proj: 0.5},
      extra: (t, f) => { longBand(t, f, 0, L, B, B + 0.16, 0.12, C.stone); longBand(t, f, 0, L, B + 0.16, B + 0.36, 0.3, C.stone); for (const s of [D - 0.98, D, D + 0.98]) slab(t, f.f, s, 2.2, 0.13, 4.05, 0.09, C.stone, 0); slab(t, f.f, D, 6.24, 2.09, 0.14, 0.12, C.stone, 0); slab(t, f.f, 1.85, 6.24, 1.95, 0.14, 0.08, C.stone, 0); sills(t, f, [1.85], 1.68, [2.25], C.stone); c.forEach((s, i) => sills(t, f, [s], W[i], [9.72], C.stone)); slab(t, f.f, 3.15, 4.75, 0.24, 0.5, 0.26, C.iron, 0.12); longBand(t, f, 0, 3.4, 0, 0.25, 0.08, C.hard); stoop(t, f.f, {t0: 3.5, t1: L - 0.04, top: 2.1, depth: 1.2, flights: [{t: 3.5, dir: -1, n: 7}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 253
    const A = A253, L = A.L, c = [0.92, 2.4, 3.86], w = 1.0, T = g.y(5.3), P = g.y(2.0), D = 3.02, y: [number, number, number] = [g.y(11.05), g.y(11.85), g.y(12.15)];
    houses.push({k: 2, tag, at: A, wall: C.plum, pui: [T, C.stone], roof: C.red,
      wins: [...cells(c, w, [g.p(6.12, 8.2), g.p(8.92, 10.45)], SASH(2, 2, E)), ...cells([0.72, 1.8], 0.92, [g.p(2.12, 5.1)], SASH(2, 4, S)), at(D, 0.86, [2.3, 4.3], DOOR()), at(D, 0.86, [4.45, 5.7], SASH(1, 1, E)), at(4.25, 0.6, g.p(2.12, 5.1), SASH(1, 3, S))],
      shell: {ridge: 14.8, eaves: y[2] - 0.05, run: 2.4, hip: {left: 2.2, right: 2.2}, depth: 11.2}, cornice: {y, proj: 0.42},
      extra: (t, f) => { slab(t, f.f, 2.45, y[2] + 0.35, 0.5, 0.6, 1.5, C.stone, -2.0); sills(t, f, c, w, [6.12, 8.92], C.stone); longBand(t, f, 0, L, T, T + 0.12, 0.14, C.stone); longBand(t, f, 0, L, T + 0.12, T + 0.28, 0.32, C.stone); puiPosts(t, f, [[0.13, 0.22], [2.42, 0.22], [3.7, 0.24], [L - 0.1, 0.18]], P, T, C.stone, 0.09); longBand(t, f, 0, 2.45, 0.0, P - 0.02, 0.05, C.plum); slab(t, f.f, 0.85, 1.12, 1.12, 0.9, 0.09, C.stone, 0); slab(t, f.f, 0.85, 1.2, 0.96, 0.72, 0.03, C.glass, 0.09); for (const q of [-0.16, 0.16]) slab(t, f.f, 0.85 + q, 1.2, 0.04, 0.72, 0.03, C.stone, 0.12); longBand(t, f, 0, 2.45, P - 0.02, P + 0.08, 0.12, C.stone); stoop(t, f.f, {t0: 2.5, t1: 3.75, top: 2.15, depth: 1.2, flights: [{t: 2.5, dir: -1, n: 6}, {t: 3.75, dir: 1, n: 4}], stone: C.hard, rail: C.iron}); }});
  }
  canalRow(b, onOnePlane(source as unknown as RowSource, [{k: 2, at: A253, tol: 1.5}]), houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
