import type {BuildingTools} from './cultural-builders';
import {letters, poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {lumps, stoop} from './canal-front-kit';
import {crest, garland, volute} from './canal-gables';
import {canalRow, photoGrid, puiPosts, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-542-548-footprints.json';

/**
 * Keizersgracht 548 down to 542 with the house beside 550, seen from the canal left to right: a black house under a white lijst; a brown neck gable with
 * a pediment and dark shutters; a black bell gable edged and crowned in carved stone; a black neck gable with garlands and small panes; and a brown
 * house of tall small-paned windows with a dormer in its roof. Places and heights off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_000114
 * to 000116), raised 0.5 m to the pavement; ground floors off the street cars of January 2019 and January 2023. The gallery in the cellar of 548 and the
 * art dealer in 542 are plain glass; the dealer's name stands on the wall.
 */
const C = {black: 'brick', brown: 'ochre', shut: 'green', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.1}, S = {edge: 0.11, bar: 0.04}, T7 = {edge: 0.07};
const tag = 'w01-44', g = photoGrid(0, 0.5), R = source.nativeRings, bow = (v: Win): Win => ({...v, head: {spring: v.y[1] - 0.1, segmental: true}});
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

export function buildKeizersgracht542548(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- the black house beside 550
    const A = line(R[0][0] as P2, R[0][3] as P2), L = A.L, c = [0.85, 2.4, 3.95], w = 1.2, P = g.y(1.7), y: [number, number, number] = [g.y(13.42), g.y(14.5), g.y(15.05)];
    houses.push({k: 0, tag, at: A, wall: C.black, pui: [P, C.hard],
      wins: [...[...cells(c, w, [g.p(5.45, 7.42), g.p(8.32, 10.0)], SASH(2, 3, T7)), ...cells([c[0], c[2]], w, [g.p(10.95, 12.28)], SASH(2, 2, T7)), at(c[1], w, g.p(10.78, 12.28), SASH(2, 2, T7))].map(bow), ...cells(c, w, [g.p(1.92, 4.55)], SASH(2, 4, DF)), at(c[0], 1.08, [0.12, 1.85], DOOR()), ...cells(c.slice(1), 1.1, [[0.6, 1.75]], SASH(5, 1, DF))],
      shell: {ridge: 15.9, eaves: y[2] - 0.05, run: 2, depth: 13}, cornice: {y, proj: 0.5, dentils: 0.24},
      extra: (t, f) => { sills(t, f, c, w, [5.45, 8.32], C.hard); sills(t, f, [c[0], c[2]], w, [10.95], C.hard); sills(t, f, [c[1]], w, [10.78], C.hard); longBand(t, f, 0, L, P, P + 0.12, 0.14, C.hard); puiPosts(t, f, [[0.12, 0.2], [1.62, 0.26], [3.17, 0.26], [L - 0.12, 0.2]], 0.05, P - 0.05, C.hard, 0.05); longBand(t, f, 0, L, y[0] + 0.32, y[0] + 0.4, 0.1, C.stone); drawHoistBeam(t, f, 2.45, y[2] + 0.35, {c: C.stone, hookC: C.dark, reach: 0.7, out: 0, hook: {}}); }});
  }
  { // ---- 548: the brown neck gable
    const A = line(R[1][0] as P2, R[1][3] as P2), L = A.L, c = [0.88, 2.46, 4.08], w = 1.2, m = 2.54, P = g.y(1.75), foot = g.y(10.4), Y = g.y(11.2);
    houses.push({k: 1, tag, at: A, wall: C.brown, pui: [P, C.hard],
      wins: [...cells(c, w, [g.p(5.35, 7.72), g.p(8.22, 10.0)], SASH(3, 4, S)), ...cells(c.slice(0, 2), w, [g.p(2.05, 4.6)], SASH(3, 5, S)), at(c[2], 1.18, [2.15, 4.05], DOOR()), at(c[2], 1.18, [4.2, 5.05], SASH(2, 1, DF)), at(0.9, 1.1, [0.12, 1.95], DOOR()), at(2.5, 1.1, [0.7, 1.95], SASH(3, 2, DF))],
      shell: {ridge: 15.4, depth: 13.4}, gable: {axis: m, neckHalf: 1.24, shoulderY: Y, footY: foot, clawTopY: g.y(14.7), corniceY: g.y(15.0), corniceH: 0.42, corniceHalf: 1.42, apexY: g.y(16.05), crown: 'triangle', hoist: g.y(14.6), neck: {scroll: 0.24, wingTop: 0.14, ledge: true, lights: [{s: m, w: 1.12, y: g.p(10.58, 11.95), cols: 2, rows: 2, depth: 0.06, sill: C.stone}, {s: m + 0.02, w: 0.82, y: g.p(12.8, 13.82), cols: 1, rows: 1, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => { for (const e of [-1, 1]) slab(t, f.f, m + e * 0.86, g.y(10.62), 0.46, 1.32, 0.06, C.shut, 0); for (const e of [-1, 1]) for (const [q, h] of [[1.52, 13.2], [1.6, 12.6], [1.75, 12.0], [2.05, 11.65]]) lumps(t, f.f, m + e * q, g.y(h), 0.06, [[0, 0, 0.1, 1.1, 1, 0.7]], C.stone); sills(t, f, c, w, [5.35, 8.22], C.stone); star(t, f, c[2] - 0.29, 4.62, 0.5, 0.66); star(t, f, c[2] + 0.29, 4.62, 0.5, 0.66); longBand(t, f, 0, 3.3, P, P + 0.1, 0.12, C.hard); longBand(t, f, 0, 3.3, P - 0.3, P - 0.24, 0.06, C.hard); stoop(t, f.f, {t0: 3.35, t1: L - 0.03, top: 2.02, depth: 1.15, flights: [{t: 3.35, dir: -1, n: 7}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 546: the carved bell gable
    const A = line(R[2][0] as P2, R[2][3] as P2), L = A.L, c = [0.85, 2.45, 4.06], m = 2.46, W = [1.08, 1.32, 1.08], P = g.y(1.72), foot = g.y(12.5), Y = g.y(12.72), rows = (y: P2, ny: number) => c.map((s, i) => at(s, W[i], y, SASH(i === 1 ? 3 : 2, ny, S)));
    houses.push({k: 2, tag, at: A, wall: C.black, pui: [P, C.hard],
      wins: [...rows(g.p(5.35, 7.55), 3).map(bow), ...rows(g.p(8.12, 10.05), 3).map(bow), ...rows(g.p(10.52, 12.2), 3), ...cells(c.slice(1), 1.22, [g.p(2.05, 4.65)], SASH(2, 4, E)), at(0.88, 1.2, [2.1, 4.02], DOOR()), at(0.88, 1.2, [4.18, 5.1], SASH(1, 1, E)), ...cells(c.slice(1), 1.15, [[0.65, 1.75]], SASH(3, 2, E))],
      shell: {ridge: 15.4, depth: 13}, gable: {axis: m, neckHalf: 1.12, shoulderY: Y, footY: foot, clawTopY: g.y(14.6), corniceY: g.y(15.0), corniceH: 0.2, corniceHalf: 1.4, apexY: g.y(15.72), crown: 'segment', bell: {band: 0.27, headIn: 0.3, feet: {kind: 'carved', w: 1.32, h: 0.8}, lights: [{s: m, w: 1.24, y: g.p(12.74, 13.8), cols: 2, rows: 1, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => {
        poly(t, f.f, m, g.y(15.35), [[0.98, 0], [0.92, 0.3], [0.72, 0.36], [0.7, 0.72], [0.3, 0.78], [0.2, 0.92], [-0.2, 0.92], [-0.3, 0.78], [-0.7, 0.72], [-0.72, 0.36], [-0.92, 0.3], [-0.98, 0]], 0.42, C.stone, -0.36); crest(t, f.f, m, g.y(16.2), 0.36, 'palmette', C.stone, 0.0); poly(t, f.f, m, g.y(14.25), [[0, 0], [0.25, 0.18], [0.32, 0.55], [0.6, 0.85], [0.7, 1.15], [-0.7, 1.15], [-0.6, 0.85], [-0.32, 0.55], [-0.25, 0.18]], 0.12, C.stone, 0); for (const e of [-1, 1]) { volute(t, f.f, m + e * 0.5, g.y(15.62), 0.17, e as -1 | 1, C.stone, {out: 0.1, d: 0.08, back: 0.05}); lumps(t, f.f, m + e * 0.3, g.y(15.1), 0.14, [[0, 0, 0.12, 1.3, 1, 0.6]], C.stone); } drawHoistBeam(t, f, m, g.y(14.85), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.12, hook: {}}); slab(t, f.f, 4.25, g.y(13.2), 0.5, 1.6, 0.6, C.brown, -3.0); slab(t, f.f, 4.25, g.y(14.8), 0.6, 0.12, 0.7, C.dark, -3.05);
        for (const y of [5.35, 8.12, 10.52]) c.forEach((s, i) => sills(t, f, [s], W[i], [y], C.stone)); ringSlab(t, f.f, 0.88, 4.64, 0.24, 0.28, 0.03, C.stone, -0.12, 18); for (const e of [-1, 1]) slab(t, f.f, 0.88 + e * 0.38, 4.62, 0.24, 0.04, 0.03, C.stone, -0.12); longBand(t, f, 1.75, L, P, P + 0.1, 0.12, C.hard); stoop(t, f.f, {t0: 0.05, t1: 1.72, top: 1.98, depth: 1.15, flights: [{t: 1.72, dir: 1, n: 7}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 544: the black neck gable
    const A = line(R[3][0] as P2, R[3][3] as P2), L = A.L, m = 2.82, foot = g.y(10.5), Y = g.y(11.7), P = g.y(1.95), D = 4.5;
    houses.push({k: 3, tag, at: A, wall: C.black, pui: [P, C.stone],
      wins: [...cells([1.75, 3.88], 1.2, [g.p(5.5, 7.72)], SASH(3, 4, S)), ...cells([1.1, 4.52], 0.78, [g.p(8.7, 10.05)], SASH(2, 3, S)), at(m, 1.36, g.p(8.32, 10.1), SASH(4, 3, S)), at(2.2, 1.5, g.p(3.0, 4.75), SASH(5, 4, S)), at(D, 1.0, [2.2, 4.15], DOOR()), at(D, 1.0, [4.3, 5.2], SASH(1, 1, E)), at(2.1, 1.5, [0.15, 1.85], DOOR())],
      shell: {ridge: 15.4, depth: 14}, gable: {axis: m, neckHalf: 1.36, shoulderY: Y, footY: foot, clawTopY: g.y(14.8), corniceY: g.y(15.1), corniceH: 0.42, corniceHalf: 1.6, apexY: g.y(16.25), crown: 'triangle', hoist: g.y(14.75), neck: {scroll: 0.26, wingTop: 0.16, ledge: true, lights: [{s: m, w: 1.24, y: g.p(10.75, 12.25), cols: 3, rows: 3, depth: 0.06, sill: C.stone}, {s: m - 0.05, w: 0.86, y: g.p(12.95, 14.02), depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => {
        for (const e of [-1, 1]) slab(t, f.f, m + e * 0.93, g.y(10.78), 0.44, 1.44, 0.06, C.shut, 0);
        for (const e of [-1, 1]) garland(t, f.f, m + e * 0.92, g.y(14.5), 1.6, 0.26, C.stone, 0.02, 0); crest(t, f.f, m, g.y(16.3), 0.34, 'palmette', C.stone, 0.1); sills(t, f, [1.75, 3.88], 1.2, [5.5], C.stone); sills(t, f, [1.1, 4.52], 0.78, [8.7], C.stone); sills(t, f, [m], 1.36, [8.32], C.stone); sills(t, f, [2.2], 1.5, [3.0], C.stone); star(t, f, D, 4.75, 0.84, 0.76);
        for (const e of [-1, 1]) slab(t, f.f, D + e * 0.68, 2.1, 0.28, 3.2, 0.16, C.stone, 0); slab(t, f.f, D, 5.3, 1.68, 0.22, 0.2, C.stone, 0); slab(t, f.f, D, 5.52, 1.9, 0.13, 0.4, C.stone, 0); longBand(t, f, 0, 3.6, P, P + 0.1, 0.1, C.stone); slab(t, f.f, 3.45, 3.95, 0.24, 0.48, 0.26, C.iron, 0.16); stoop(t, f.f, {t0: 3.7, t1: L - 0.05, top: 2.08, depth: 1.15, flights: [{t: 3.7, dir: -1, n: 7}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 542: tall windows, a dormer
    const A = line(R[4][0] as P2, R[4][3] as P2), L = A.L, c = [0.82, 2.86, 4.88], w = 1.42, P = g.y(2.42), y: [number, number, number] = [g.y(12.7), g.y(13.4), g.y(13.75)];
    houses.push({k: 4, tag, at: A, wall: C.brown, pui: [P, C.hard],
      wins: [...cells(c, w, [g.p(7.32, 9.62), g.p(10.6, 12.25)], SASH(4, 4, S)).map(bow), ...cells(c.slice(1), w, [g.p(2.62, 6.1)], SASH(4, 6, S)).map(bow), at(c[0], 1.22, [2.35, 4.62], DOOR()), at(c[0], 1.3, [4.8, 6.55], SASH(1, 1, E)), at(2.86, 1.3, [1.0, 2.05], SASH(4, 2, S)), at(4.88, 1.5, [0.65, 2.15], DOOR())],
      shell: {ridge: 15.6, eaves: y[2] - 0.05, run: 2.0, depth: 13.6}, cornice: {y, proj: 0.5},
      extra: (t, f) => {
        loft(t, f, 2.95, y[2], 1.45, 1.25); slab(t, f.f, 4.9, g.y(14.6), 1.0, 1.75, 0.7, C.brown, -2.6); slab(t, f.f, 4.9, g.y(16.35), 1.1, 0.1, 0.8, C.dark, -2.65); sills(t, f, c, w, [7.32, 10.6], C.hard); star(t, f, c[0], 5.68, 1.1, 1.5); ringSlab(t, f.f, c[0], 5.68, 0.3, 0.34, 0.025, C.stone, -0.124, 18);
        longBand(t, f, 1.7, L, P, P + 0.1, 0.1, C.hard); letters(t, f.f, 'KUNSTHANDEL M.L. DE BOER', 3.75, P - 0.4, 0.02, 0.022, 0.015, C.iron, 0.025); slab(t, f.f, 3.87, g.y(4.1), 0.26, 0.5, 0.28, C.iron, 0.18); stoop(t, f.f, {t0: 0.04, t1: 1.66, top: 2.25, depth: 1.15, flights: [{t: 1.66, dir: 1, n: 8}], stone: C.hard, rail: C.iron});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
