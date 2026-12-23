import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {festoon, lumps, stoop, stoopFront} from './canal-front-kit';
import {canalRow, photoGrid, puiPosts, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-325-329-footprints.json';

/**
 * Herengracht 325 to 329, seen from the canal left to right: four narrow bays under a white attic with slit vents; a small house with two blue-grey doors,
 * star lights over them and a dormer in its tiled roof; and a broad neck gable between white wings, garlands hung round its oval light. Places and heights
 * off the car of 13 February 2023 across the water (TMX7316010203-002971_pano_0003_000032), raised 0.15 m to the pavement; doors off the street cars of
 * March 2017, January 2023 and December 2024.
 */
const C = {brown: 'brick', warm: 'ochre', door: 'green', grey: 'bronze', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.06}, E = {edge: 0.1}, S = {edge: 0.1, bar: 0.045};
const tag = 'w01-273', g = photoGrid(0, 0.15), R = source.nativeRings;
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
const anchors = (t: BuildingTools, f: FR, ss: number[], ys: number[]) => { for (const s of ss) for (const y of ys) slab(t, f.f, s, g.y(y), 0.05, 0.5, 0.05, C.dark, 0); };

export function buildHerengracht325329(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 325
    const A = line(R[0][3] as P2, R[0][5] as P2), c = [0.88, 2.3, 3.7, 5.12], w = 1.04, T = g.y(3.4), y: [number, number, number] = [g.y(13.65), g.y(14.95), g.y(15.3)], rows = [g.p(3.6, 5.7), g.p(6.2, 8.35), g.p(8.95, 11.1), g.p(11.65, 13.1)], D = [2.9, 4.15, 5.42];
    houses.push({k: 0, tag, at: A, wall: C.brown, pui: [T, C.stone],
      wins: [...cells(c, w, rows, SASH(2, 2, DF)), at(1.22, 1.45, [1.3, 2.8], SASH(3, 3, DF)), ...cells(D, 0.86, [[0.4, 2.55]], DOOR()), ...cells(D, 0.86, [[2.68, 2.98]], SASH(1, 1, DF))],
      shell: {ridge: 17.15, eaves: y[2] - 0.05, run: 1.5, depth: 6.6}, cornice: {y, proj: 0.42},
      extra: (t, f) => {
        for (const s of c) for (const [a, z] of rows) { slab(t, f.f, s, a - 0.1, w + 0.1, 0.1, 0.1, C.stone, 0); for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.03), a, 0.06, z - a, 0.05, C.stone, 0); slab(t, f.f, s, z, w + 0.12, 0.06, 0.05, C.stone, 0); }
        for (const s of c) slab(t, f.f, s, g.y(14.28), 0.9, 0.24, 0.05, C.dark, 0.06); anchors(t, f, [0.15, 1.6, 3.0, 4.41], [5.75, 8.45, 11.12]);
        for (const e of [0.17, A.L - 0.17]) { slab(t, f.f, e, y[2], 0.3, 0.95, 0.5, C.stone, -0.5); slab(t, f.f, e, y[2] + 0.95, 0.4, 0.1, 0.6, C.stone, -0.55); slab(t, f.f, e, y[2] + 0.4, 0.28, 1.45, 0.4, C.stone, -1.9); slab(t, f.f, e, y[2] + 1.85, 0.4, 0.1, 0.5, C.stone, -1.95); }
        longBand(t, f, 0, A.L, T, T + 0.13, 0.16, C.stone); longBand(t, f, 0, A.L, T - 0.42, T - 0.32, 0.08, C.stone); puiPosts(t, f, [[0.2, 0.3], [2.18, 0.3], [3.52, 0.28], [4.78, 0.28], [A.L - 0.08, 0.14]], 0.35, T - 0.45, C.stone, 0.08); longBand(t, f, 0, 2.4, 0, 0.32, 0.12, C.hard); slab(t, f.f, 3.52, 2.45, 0.24, 0.48, 0.26, C.iron, 0.14); slab(t, f.f, 1.1, 0.7, 1.9, 0.1, 0.45, C.hard, 0.05); for (const s of [0.4, 1.8]) slab(t, f.f, s, 0, 0.14, 0.7, 0.4, C.hard, 0.12); longBand(t, f, 2.4, A.L, 0, 0.3, 0.3, C.hard);
      }});
  }
  { // ---- 327: two doors with star lights
    const A = line(R[1][1] as P2, R[1][5] as P2), c = [0.92, 2.63, 4.35], w = [0.74, 1.38, 0.74], D = [0.7, 4.56], y: [number, number, number] = [g.y(10.65), g.y(10.95), g.y(11.25)], L = A.L;
    const row = (v: P2) => c.map((s, i) => at(s, w[i], v, SASH(i === 1 ? 4 : 2, 4, S)));
    houses.push({k: 1, tag, at: A, wall: C.warm,
      wins: [...row(g.p(5.95, 7.7)), ...row(g.p(8.55, 10.1)), at(c[1], 1.38, g.p(2.45, 4.9), SASH(4, 6, S)), at(D[0], 0.84, [1.75, 3.8], {...DOOR(), back: C.door}), at(D[1], 0.84, [1.35, 3.8], {...DOOR(), back: C.door}), ...cells(D, 0.84, [[3.98, 4.95]], SASH(1, 1, E)), at(c[1], 1.35, [0.55, 1.6], SASH(4, 2, S))],
      shell: {ridge: 14.8, eaves: y[2] - 0.05, run: 2.4, depth: 5.2}, cornice: {y, proj: 0.4},
      extra: (t, f) => {
        for (const [h, q] of [[5.95, 0], [8.55, 0]]) c.forEach((s, i) => sills(t, f, [s], w[i], [h + q], C.stone)); sills(t, f, [c[1]], 1.38, [2.45], C.stone); anchors(t, f, [0.3, 1.75, 3.5, 5.0], [7.75, 10.12]); slab(t, f.f, c[1], g.y(5.32), 0.78, 0.18, 0.05, C.stone, 0);
        for (const s of D) { for (const e of [-1, 1]) slab(t, f.f, s + e * 0.55, 1.35, 0.2, 3.72, 0.13, C.stone, 0); slab(t, f.f, s, 5.07, 1.36, 0.14, 0.2, C.stone, 0); slab(t, f.f, s, 5.21, s < 2 ? 1.38 : 1.44, 0.1, 0.34, C.stone, 0); const q = (a: number): P2 => [0.3 * Math.cos(a) * (Math.abs(Math.sin(2 * a)) > 0.5 ? 0.45 : 1), 0.38 * Math.sin(a) * (Math.abs(Math.sin(2 * a)) > 0.5 ? 0.45 : 1)]; for (let i = 0; i < 8; i++) { const [x0, y0] = q(i * Math.PI / 4), [x1, y1] = q((i + 1) * Math.PI / 4), l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * 0.02, ny = (x1 - x0) / l * 0.02; poly(t, f.f, s, 4.46, [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], 0.03, C.stone, -0.12); } }
        slab(t, f.f, 2.62, y[2] + 0.02, 1.4, 1.35, 1.9, C.stone, -1.95); poly(t, f.f, 2.62, y[2] + 1.37, [[0.8, 0], [0.8, 0.1], [0.4, 0.24], [0.14, 0.5], [-0.14, 0.5], [-0.4, 0.24], [-0.8, 0.1], [-0.8, 0]], 1.9, C.stone, -1.9); for (const e of [-1, 1]) { faceWindow(t, f, 2.62 + e * 0.28, y[2] + 0.12, 0.42, 0.9, -0.05, {frame: C.stone, dark: C.glass}); slab(t, f.f, 2.62 + e * 0.28, y[2] + 0.2, 0.03, 0.9, 0.03, C.stone, 0.05); } slab(t, f.f, 2.62, y[2] + 0.62, 1.0, 0.035, 0.035, C.stone, 0.05);
        for (const e of [0.16, L - 0.16]) { poly(t, f.f, e, y[2], [[0.13, 0], [0.13, 0.6], [-0.13, 0.6], [-0.13, 0]], 0.6, C.stone, -0.55); slab(t, f.f, e, y[2] + 1.0, 0.26, 2.42, 0.4, C.stone, -2.55); slab(t, f.f, e, y[2] + 3.42, 0.36, 0.1, 0.5, C.dark, -2.6); }
        stoop(t, f.f, {t0: 0.02, t1: 1.3, top: 1.65, depth: 1.1, flights: [{t: 1.3, dir: 1, n: 6}], stone: C.hard, rail: C.stone}); stoopFront(t, f.f, {t: 4.56, w: 1.36, top: 1.25, depth: 0.3, n: 4, stone: C.hard, rail: C.stone, run: 0.24});
      }});
  }
  { // ---- 329: the neck gable between white wings
    const A = line(R[2][5] as P2, R[2][7] as P2), c = [1.55, 4.8], w = 1.68, m = 3.2, foot = g.y(11.95), Y = g.y(12.12), T = g.y(3.95), O = g.y(15.0), L = A.L;
    houses.push({k: 2, tag, at: A, wall: C.warm, pui: [T, C.grey],
      wins: [...cells(c, w, [g.p(4.15, 7.55)], SASH(3, 5, E)), ...cells(c, w, [g.p(9.05, 11.15)], SASH(3, 3, E)), at(1.15, 1.02, [0.5, 3.35], DOOR()), ...cells([2.98, 4.95], 1.32, [[1.55, 3.3]], SASH(4, 5, S))],
      shell: {ridge: 16.0, depth: 6.4}, gable: {axis: m, neckHalf: 1.62, shoulderY: Y, footY: foot, clawTopY: g.y(15.9), corniceY: g.y(16.02), corniceH: 0.32, corniceHalf: 1.78, apexY: g.y(16.38), crown: 'segment', neck: {scroll: 0.2, wingTop: 0.12, ledge: true, lights: [{s: m, w: 1.42, y: g.p(12.18, 13.65), cols: 4, rows: 3, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => {
        ringSlab(t, f.f, m, O, 0.32, 0.52, 0.1, C.stone, 0.0, 20); poly(t, f.f, m, O, Array.from({length: 16}, (_, i): P2 => [0.33 * Math.cos(Math.PI * i / 8), 0.33 * Math.sin(Math.PI * i / 8)]), 0.04, C.glass, 0.0); lumps(t, f.f, m, O + 0.6, 0.06, [[0, 0, 0.15, 1.4, 1, 0.6], [0, 0.16, 0.1, 1, 1.2, 0.6]], C.stone); lumps(t, f.f, m, O - 0.62, 0.06, [[0, 0, 0.08, 1, 1.6, 0.6], [0, -0.2, 0.06, 1, 1.8, 0.6]], C.stone);
        for (const e of [-1, 1]) { festoon(t, f.f, m + Math.min(e * 0.1, e * 1.2), m + Math.max(e * 0.1, e * 1.2), O + 0.78, 0.14, C.stone, 0.03); lumps(t, f.f, m + e * 1.24, O + 0.7, 0.06, Array.from({length: 12}, (_, i): [number, number, number, number, number, number] => [i % 2 ? 0.02 : -0.02, -i * 0.21, 0.08, 0.9, 1.4, 0.7]), C.stone); }
        slab(t, f.f, m, g.y(13.72), 1.72, 0.14, 0.16, C.stone, 0); sills(t, f, c, w, [4.15, 9.05], C.stone); anchors(t, f, [0.42, 3.2, 5.9], [7.85]); for (const s of c) { slab(t, f.f, s, 7.05, 0.36, 0.42, 0.05, C.stone, -0.12); ringSlab(t, f.f, s, 7.26, 0.08, 0.12, 0.03, C.dark, -0.07, 12); }
        slab(t, f.f, 3.25, g.y(5.55), 0.48, 0.56, 0.07, C.stone, 0); lumps(t, f.f, 3.25, g.y(5.83), 0.07, [[0, 0, 0.09, 1.3, 0.8, 0.5]], C.dark); longBand(t, f, 0, L, T, T + 0.08, 0.1, C.grey); longBand(t, f, 0, L, T - 0.62, T - 0.54, 0.06, C.grey); for (const s of [2.98, 4.95]) slab(t, f.f, s, 1.35, 1.45, 0.14, 0.14, C.grey, 0); slab(t, f.f, 1.15, 0, 1.3, 0.4, 0.6, C.hard, 0); longBand(t, f, 2.0, L, 0, 0.35, 0.08, C.hard); slab(t, f.f, m + 2.05, g.y(14.1), 0.3, 1.0, 0.3, C.dark, -4.0);
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
