import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {lumps, stoop} from './canal-front-kit';
import {crest, leaf} from './canal-gables';
import {canalRow, photoGrid, puiPosts, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-550-558-footprints.json';

/**
 * Keizersgracht 558 down to 550, seen from the canal left to right: a tall blue-black house of two wide bays under a toothed lijst, its door in a stone
 * case; a neck gable under a round head with red loft shutters; one under a pediment, over two storeys of stone with three arches and a balcony; and a
 * small neck gable with a carved head. Places and heights off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_000112 to 000114), raised 0.5 m
 * to the pavement; ground floors off the street cars of January 2020, April 2022 and January 2023.
 */
const C = {black: 'brick', slateBlue: 'bronze', wood: 'green', red: 'pink', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.1}, W = {frame: C.wood, edge: 0.08};
const tag = 'w02-43', g = photoGrid(0, 0.5), R = source.nativeRings;
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };

export function buildKeizersgracht550558(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 558
    const A = line(R[0][0] as P2, R[0][3] as P2), L = A.L, c = [2.3, 5.85], w = 1.62, D = 5.8, P = g.y(1.85), y: [number, number, number] = [g.y(16.7), g.y(17.62), g.y(18.0)];
    houses.push({k: 0, tag, at: A, wall: C.black, pui: [P, C.hard],
      wins: [...cells(c, w, [g.p(6.02, 8.35), g.p(8.98, 11.1)], SASH(3, 4, E)), ...cells(c, w, [g.p(11.78, 13.42), g.p(14.42, 16.08)], SASH(3, 3, E)), at(c[0], w, g.p(2.38, 5.2), SASH(3, 5, E)), at(D, 0.98, [2.2, 4.3], DOOR()), at(D, 1.2, [4.68, 5.42], SASH(3, 1, DF)), at(2.1, 1.3, [0.75, 1.8], SASH(5, 1, DF)), at(5.75, 1.2, [0.1, 1.72], DOOR())],
      shell: {ridge: 20.2, eaves: g.y(18.4), run: 3.4, depth: 15}, cornice: {y, proj: 0.55, dentils: 0.2},
      extra: (t, f) => {
        longBand(t, f, 0, L, y[2], g.y(18.42), 0.12, C.stone); longBand(t, f, 0, L, g.y(18.42), g.y(18.56), 0.28, C.stone); longBand(t, f, 0, L, y[0] + 0.3, y[0] + 0.38, 0.1, C.stone); sills(t, f, c, w, [6.02, 8.98, 11.78, 14.42], C.hard); sills(t, f, [c[0]], w, [2.38], C.hard); for (const s of [0.2, 4.1, L - 0.2]) for (const h of [8.5, 13.6]) slab(t, f.f, s, g.y(h), 0.05, 0.55, 0.05, C.dark, 0);
        for (const [s, u] of [[0.9, 0], [2.6, 1], [6.2, 1]]) { slab(t, f.f, s, g.y(18.3), 0.6, 1.0, 0.5, u ? C.stone : C.black, -1.6); slab(t, f.f, s, g.y(19.3), 0.72, 0.1, 0.62, u ? C.stone : C.dark, -1.66); }
        // the stone doorcase
        for (const e of [-1, 1]) { slab(t, f.f, D + e * 0.78, 2.15, 0.42, 2.25, 0.2, C.hard, 0); slab(t, f.f, D + e * 0.8, 4.62, 0.36, 0.88, 0.16, C.hard, 0); } slab(t, f.f, D, 4.4, 2.15, 0.2, 0.32, C.hard, 0); slab(t, f.f, D, 5.5, 2.0, 0.16, 0.22, C.hard, 0); slab(t, f.f, D, 5.66, 2.2, 0.14, 0.4, C.hard, 0); longBand(t, f, 0, 4.6, P - 0.12, P + 0.03, 0.1, C.hard); slab(t, f.f, 4.25, 4.55, 0.26, 0.55, 0.28, C.iron, 0.3); slab(t, f.f, 4.25, 4.0, 0.05, 0.55, 0.34, C.iron, 0.05);
        stoop(t, f.f, {t0: 4.7, t1: L - 0.05, top: 2.08, depth: 1.35, flights: [{t: 4.7, dir: -1, n: 8}], stone: C.hard, rail: C.iron});
      }});
  }
  const crumbs = (t: BuildingTools, f: FR, m: number, pts: P2[]) => { for (const e of [-1, 1]) lumps(t, f.f, m, 0, 0.04, pts.map(([x, v]): [number, number, number, number, number, number] => [e * x, v, 0.1, 1.1, 1, 0.7]), C.stone); };
  { // ---- 556
    const A = line(R[1][0] as P2, R[1][1] as P2), L = A.L, c = [0.88, 2.4, 3.92], w = 1.16, m = 2.42, T = g.y(2.85), foot = g.y(14.78), Y = g.y(14.95);
    houses.push({k: 1, tag, at: A, wall: C.black, pui: [T, C.hard],
      wins: [...cells(c, w, [g.p(3.0, 5.92)], SASH(2, 4, DF)), ...cells(c, w, [g.p(6.92, 9.1), g.p(9.9, 11.7)], SASH(2, 3, {edge: 0.07})), ...cells([c[0], c[2]], w, [g.p(12.68, 14.05)], SASH(2, 2, {edge: 0.07})), at(c[1], w, g.p(12.45, 14.05), SASH(2, 1, {edge: 0.07})), at(c[0], 1.1, [0.12, 2.5], DOOR()), ...cells(c.slice(1), 1.12, [[0.75, 2.6]], SASH(5, 1, DF))],
      shell: {ridge: 17.9, depth: 14.6}, gable: {axis: m, neckHalf: 1.2, shoulderY: Y, footY: foot, clawTopY: g.y(17.4), corniceY: g.y(17.72), corniceH: 0.3, corniceHalf: 1.38, apexY: g.y(18.6), crown: 'segment', hoist: g.y(17.25), neck: {scroll: 0.14, wingTop: 0.12, lights: [{s: m, w: 1.12, y: g.p(14.98, 16.2), cols: 2, rows: 2, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => {
        for (const e of [-1, 1]) { slab(t, f.f, m + e * 0.8, g.y(15.0), 0.34, 1.2, 0.05, C.red, 0); leaf(t, f.f, m + e * 0.2, g.y(18.2), 0.75, 0.24, e > 0 ? 0 : Math.PI, 0.08, C.stone, 0.12, 0.05); } slab(t, f.f, m, g.y(16.22), 1.4, 0.14, 0.18, C.stone, 0); lumps(t, f.f, m, g.y(18.26), 0.14, [[0, 0, 0.17, 1, 1.1, 0.5]], C.stone); crumbs(t, f, m, [[2.2, g.y(15.2)], [1.9, g.y(15.3)], [1.62, g.y(15.6)], [1.45, g.y(16.0)], [1.36, g.y(16.45)], [1.32, g.y(16.9)], [1.3, g.y(17.3)]]);
        sills(t, f, c, w, [6.92, 9.9], C.hard); sills(t, f, [c[0], c[2]], w, [12.68], C.hard); sills(t, f, [c[1]], w, [12.45], C.hard); for (const s of c) for (const h of [6.92, 9.9]) for (let q = -0.48; q < 0.5; q += 0.12) slab(t, f.f, s + q, g.y(h), 0.03, 0.24, 0.03, C.stone, 0.04); longBand(t, f, 0, L, T, T + 0.12, 0.2, C.hard); longBand(t, f, 0, L, T - 0.55, T - 0.47, 0.07, C.hard); puiPosts(t, f, [[0.12, 0.2], [1.64, 0.3], [3.16, 0.3], [L - 0.14, 0.24]], 0.06, T - 0.56, C.hard, 0.07); slab(t, f.f, 1.64, 2.2, 0.26, 0.5, 0.28, C.iron, 0.16);
      }});
  }
  { // ---- 554: two storeys of stone, arches and a balcony
    const A = line(R[2][1] as P2, R[2][2] as P2), L = A.L, c = [0.92, 2.42, 3.9], w = 1.2, m = 2.42, T = g.y(6.22), foot = g.y(14.78), Y = g.y(14.95), arch = (v: Win): Win => ({...v, head: {spring: v.y[1] - 0.54, segmental: false}});
    houses.push({k: 2, tag, at: A, wall: C.slateBlue, pui: [T, C.hard],
      wins: [...cells(c, 1.08, [g.p(3.1, 5.65)], SASH(2, 2, W)).map(arch), ...cells(c, w, [g.p(7.02, 9.2), g.p(9.95, 11.72)], SASH(2, 2, E)), ...cells([0.78, 4.06], 0.76, [g.p(12.85, 14.15)], SASH(2, 2, E)), at(m, 1.36, g.p(12.5, 14.2), SASH(2, 1, E)), ...cells(c.slice(0, 2), 1.08, [[0.45, 2.4]], SASH(2, 2, W)), at(c[2], 1.0, [0.12, 2.4], {...DOOR(), back: C.wood})],
      shell: {ridge: 18.1, depth: 14.2}, gable: {axis: m, neckHalf: 1.26, shoulderY: Y, footY: foot, clawTopY: g.y(17.3), corniceY: g.y(17.62), corniceH: 0.28, corniceHalf: 1.44, apexY: g.y(18.5), crown: 'triangle', hoist: g.y(17.15), neck: {scroll: 0.14, wingTop: 0.12, lights: [{s: m, w: 1.32, y: g.p(14.98, 16.35), depth: 0.06, sill: C.stone, glass: C.slateBlue}]}},
      extra: (t, f) => {
        crumbs(t, f, m, [[2.12, g.y(15.2)], [1.88, g.y(15.32)], [1.66, g.y(15.65)], [1.52, g.y(16.05)], [1.42, g.y(16.5)], [1.37, g.y(16.95)]]); sills(t, f, c, w, [7.02, 9.95], C.stone); sills(t, f, [0.78, 4.06], 0.76, [12.85], C.stone); sills(t, f, [m], 1.36, [12.5], C.stone);
        for (const s of c) { for (let i = 0; i < 10; i++) { const q = (k: number, r: number): P2 => [r * Math.cos(Math.PI * k / 10), r * Math.sin(Math.PI * k / 10)]; poly(t, f.f, s, g.y(5.11), [q(i, 0.56), q(i, 0.7), q(i + 1, 0.7), q(i + 1, 0.56)], 0.1, C.hard, 0); } for (const e of [-0.24, 0.24]) poly(t, f.f, s + e, 2.72, [[-0.17, 0], [0.17, 0], [0.17, 0.42], [0.1, 0.52], [-0.1, 0.52], [-0.17, 0.42]], 0.07, C.hard, 0); }
        longBand(t, f, 0, L, T, T + 0.14, 0.26, C.hard); longBand(t, f, 0, L, g.y(2.88), g.y(3.0), 0.2, C.hard); longBand(t, f, 0, L, g.y(2.0), g.y(2.12), 0.14, C.hard); puiPosts(t, f, [[0.1, 0.2], [1.67, 0.3], [3.16, 0.3], [L - 0.1, 0.2]], 0.06, g.y(5.0), C.hard, 0.09);
        // the balcony on two brackets
        slab(t, f.f, m, g.y(6.42), 1.85, 0.14, 0.85, C.hard, 0); for (const e of [-1, 1]) { poly(t, {origin: [f.f.origin[0] + f.f.tangent[0] * (m + e * 0.62 - 0.09), f.f.origin[1] + f.f.tangent[1] * (m + e * 0.62 - 0.09)], tangent: [f.f.n[0], f.f.n[1]], n: [-f.f.tangent[0], -f.f.tangent[1]]}, 0, 0, [[0.02, g.y(5.75)], [0.3, g.y(5.95)], [0.7, g.y(6.42)], [0.02, g.y(6.42)]], 0.18, C.hard, -0.18); slab(t, f.f, m + e * 0.86, g.y(6.56), 0.14, 0.72, 0.16, C.hard, 0.68); slab(t, f.f, m + e * 0.86, g.y(6.56), 0.08, 0.62, 0.62, C.hard, 0.05); } slab(t, f.f, m, g.y(7.22), 1.9, 0.1, 0.2, C.hard, 0.66); for (let q = -0.6; q < 0.7; q += 0.24) slab(t, f.f, m + q, g.y(6.56), 0.09, 0.66, 0.09, C.hard, 0.72);
      }});
  }
  { // ---- 550 and 552
    const A = line(R[3][0] as P2, R[3][3] as P2), L = A.L, c = [0.94, 2.5, 4.06], w = 1.2, m = 2.5, P = g.y(1.75), foot = g.y(13.35), Y = g.y(13.55);
    houses.push({k: 3, tag, at: A, wall: C.black, pui: [P, C.hard],
      wins: [...cells(c, w, [g.p(5.98, 8.2)], SASH(2, 3, E)), ...cells(c, w, [g.p(9.12, 10.8)], SASH(2, 2, E)), ...cells([c[0], c[2]], w, [g.p(11.78, 13.02)], SASH(2, 2, E)), at(c[1], w, g.p(11.68, 13.02), SASH(2, 1, E)), ...cells(c.slice(1), w, [g.p(2.02, 5.05)], SASH(2, 4, E)), at(c[0], 1.08, [2.12, 4.1], DOOR()), at(c[0], 1.08, [4.25, 5.55], SASH(1, 1, E)), ...cells(c.slice(1), 1.15, [[0.6, 1.75]], SASH(2, 1, DF))],
      shell: {ridge: 16.2, depth: 13.8}, gable: {axis: m, neckHalf: 0.96, shoulderY: Y, footY: foot, clawTopY: g.y(15.4), corniceY: g.y(15.68), corniceH: 0.22, corniceHalf: 1.2, apexY: g.y(16.45), crown: 'segment', neck: {scroll: 0.2, wingTop: 0.2, ledge: true, lights: [{s: m, w: 1.08, y: g.p(13.62, 14.42), depth: 0.06, sill: C.stone, glass: C.red}]}},
      extra: (t, f) => {
        poly(t, f.f, m, g.y(14.85), [[0, 0], [0.3, 0.12], [0.42, 0.45], [0.72, 0.62], [0.74, 0.85], [-0.74, 0.85], [-0.72, 0.62], [-0.42, 0.45], [-0.3, 0.12]], 0.1, C.stone, 0); crest(t, f.f, m, g.y(16.0), 0.42, 'palmette', C.stone, 0.2); drawHoistBeam(t, f, m, g.y(15.3), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.1, hook: {}}); for (const e of [-1, 1]) for (const [q, h] of [[1.55, 14.0], [2.2, 13.98]]) lumps(t, f.f, m + e * q, g.y(h), 0.1, [[0, 0, 0.13, 1.2, 0.9, 0.6]], C.stone);
        sills(t, f, c, w, [5.98, 9.12], C.stone); sills(t, f, [c[0], c[2]], w, [11.78], C.stone); sills(t, f, [c[1]], w, [11.68], C.stone); sills(t, f, c.slice(1), w, [2.02], C.stone); for (const s of c) for (const h of [5.98, 9.12]) for (const q of [0.14, 0.4]) slab(t, f.f, s, g.y(h) + q, w - 0.08, 0.025, 0.04, C.iron, 0.02);
        const q = (i: number): P2 => (i % 2 ? [0.16 * Math.SQRT1_2 * Math.sign(Math.cos(i * Math.PI / 4)), 0.18 * Math.SQRT1_2 * Math.sign(Math.sin(i * Math.PI / 4))] : [0.44 * Math.cos(i * Math.PI / 4), 0.52 * Math.sin(i * Math.PI / 4)]); for (let i = 0; i < 8; i++) { const [x0, y0] = q(i), [x1, y1] = q(i + 1), l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * 0.02, ny = (x1 - x0) / l * 0.02; poly(t, f.f, c[0], 4.9, [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], 0.03, C.stone, -0.12); } ringSlab(t, f.f, c[0], 4.9, 0.24, 0.27, 0.025, C.stone, -0.124, 16);
        longBand(t, f, 1.75, L, P, P + 0.1, 0.12, C.hard); stoop(t, f.f, {t0: 0.05, t1: 1.75, top: 2.0, depth: 1.2, flights: [{t: 1.75, dir: 1, n: 8}], stone: C.hard, rail: C.iron});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
