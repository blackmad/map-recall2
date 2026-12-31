import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line} from './canal-monument-row-kit';
import {lumps, stoop} from './canal-front-kit';
import {leafDoor, anchors, archMouth, canalRow, paneKinds, photoGrid, sweptEdge, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-164-168-footprints.json';

/**
 * Prinsengracht 168, 166 and 164, seen from the canal left to right: the warehouse De Eikeboom, four arched hoist doors between red shutters under a
 * pointed gable, a grey house with small lights in its frieze, and a low brown one with small panes. Places and heights off the boats of 22 and 25
 * January 2021 (TMX7316010203-001979_pano_0001_000289, 000290; 001974_pano_0000_000566), raised to the pavement on the street cars of 2022.
 */
const C = {black: 'bronze', grey: 'pink', brown: 'brick', shutter: 'red', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.06}, E = {edge: 0.1};
type P2 = [number, number];
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-94';
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, y - 0.13, w + 0.14, 0.12, 0.12, col, 0); };

export function buildPrinsengracht164168(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 168: De Eikeboom
    const g = photoGrid(-0.72, 0.4), m = 3.13, L = 6.36, r = 0.74, foot = g.y(11.62), doors = [[4.45, 6.15], [6.78, 8.65], [9.35, 11.15]] as P2[], side: P2[] = [[2.86, g.y(12.95)], [0.72, g.y(16.1)], [0.58, g.y(16.12)], [0.58, g.y(16.65)]];
    const arch = ([a, z]: P2): Win => at(m, 2 * r, g.p(a, z), SASH(2, 2, DF), {head: {spring: g.y(z) - 0.62, segmental: true}});
    houses.push({k: 0, tag, at: line([8.609, -0.518], [8.868, -6.873]), wall: C.black, pui: [4.62, C.stone],
      wins: [...doors.map(arch), ...[[5.1, 6.2], [7.7, 8.8], [10.2, 11.3]].flatMap(([a, z]) => [0.95, 5.32].map(s => at(s, 0.56, g.p(a, z), SASH(1, 2, DF), {head: {spring: g.y(z) - 0.26, segmental: true}}))), at(m, 1.42, [0.18, 4.1], SASH(2, 3, DF)), ...cells([1.12, 5.16], 1.44, [[2.7, 4.12]], SASH(1, 1, DF)), ...cells([1.12, 5.16], 1.44, [[1.85, 2.6]], SASH(1, 1, DF)), ...cells([0.72, 1.5, 4.78, 5.56], 0.66, [[0.35, 1.7]], SASH(1, 1, DF))],
      shell: {ridge: 16.4, depth: 16}, gable: {axis: m, neckHalf: 0.58, shoulderY: g.y(12.9), footY: foot, clawTopY: g.y(16.1), corniceY: g.y(16.65), corniceH: 0.1, corniceHalf: 0.75, apexY: g.y(17.25), crown: 'segment', step: {swept: true, coping: 0.05, steps: [[3.08, g.y(12.9)], ...side]}},
      extra: (t, f) => {
        sweptEdge(t, f, m, side.slice(0, 2), C.hard); const y4 = g.y(12.95); archMouth(t, f, m, g.y(11.8), y4, r, {ring: C.hard, dark: C.glass}, {band: 0.08, out: 0.08}); slab(t, f.f, m, g.y(11.8), 0.07, 1.8, 0.04, C.dark, 0.04); slab(t, f.f, m, g.y(12.7), 1.44, 0.06, 0.04, C.dark, 0.04);
        for (const [a, z] of [...doors, [11.8, 13.65] as P2]) {
          const y = g.y(a), sp = g.y(z) - 0.62, h = g.y(z) - y; slab(t, f.f, m, y - 0.18, 1.8, 0.16, 0.18, C.stone, 0); for (const e of [-1, 1]) { slab(t, f.f, m + e * (r + 0.1), sp - 0.12, 0.2, 0.24, 0.13, C.stone, 0); slab(t, f.f, m + e * (r + 0.1), y - 0.04, 0.2, 0.3, 0.13, C.stone, 0); }
          const R = (q: number): P2[] => Array.from({length: 11}, (_, i): P2 => [q * Math.cos(Math.PI * i / 10), (q * 0.84) * Math.sin(Math.PI * i / 10)]); if (z < 13) poly(t, f.f, m, sp, [...R(r + 0.1), ...R(r).reverse()], 0.07, C.hard, 0); slab(t, f.f, m, g.y(z) + 0.02, 0.24, 0.26, 0.12, C.stone, 0); slab(t, f.f, m, g.y(z) + 0.3, 1.7, 0.05, 0.14, C.iron, 0);
          for (const e of [-1, 1]) { const x = (v: number) => e * (r + 0.24 + v), q: P2[] = [[x(0), 0], [x(0.8), 0], [x(0.8), h - 0.02], [x(0.62), h - 0.06], [x(0.3), h - 0.24], [x(0), h - 0.62]]; poly(t, f.f, m, y, e > 0 ? q : q.reverse(), 0.06, C.shutter, 0.06); for (const v of [0.35, h - 0.95]) slab(t, f.f, m + x(0.4), y + v, 0.78, 0.05, 0.03, C.iron, 0.12); }
        }
        for (const e of [-1, 1]) for (let k = 0; k < 5; k++) slab(t, f.f, m + e * (r + 0.42 + k * 0.1), g.y(4.95), 0.06, 0.16, 0.012, C.stone, 0.12);
        for (const s of [0.24, L - 0.24]) { slab(t, f.f, s, g.y(12.85), 0.44, 0.16, 0.54, C.stone, -0.46); ringSlab(t, f.f, s, g.y(13.13), 0.02, 0.17, 0.3, C.stone, -0.3, 14); }
        slab(t, f.f, m, g.y(16.13), 1.3, 0.53, 0.59, C.stone, -0.5); slab(t, f.f, m, g.y(16.2), 0.5, 0.4, 0.05, C.dark, 0.09); slab(t, f.f, m, g.y(16.66), 1.56, 0.12, 0.72, C.stone, -0.52); poly(t, f.f, m, g.y(16.78), [[0.76, 0], [0, 0.42], [-0.76, 0]], 0.66, C.stone, -0.5); drawHoistBeam(t, f, m, g.y(15.75), {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.05, hook: {}}); archMouth(t, f, m, g.y(14.2), g.y(14.62), 0.14, {ring: C.hard, dark: C.dark}, {band: 0.1});
        longBand(t, f, 0, L, 4.3, 4.5, 0.14, C.stone); longBand(t, f, 0, L, 4.5, 4.64, 0.26, C.stone); for (const s of [0.14, 2.14, 4.12, L - 0.14]) slab(t, f.f, s, 0.1, 0.26, 4.2, 0.1, C.stone, 0); anchors(t, f, [[0.55, g.y(11.8)], [L - 0.5, g.y(11.8)], [0.4, g.y(9.4)], [L - 0.4, g.y(9.2)], [0.5, g.y(6.7)], [L - 0.4, g.y(6.7)]], C.iron);
      }});
  }
  { // ---- 166
    const g = photoGrid(0, 0.35), c = [1.12, 2.86, 4.6], W = [0.98, 1.24, 1.04], L = 5.8, y: [number, number, number] = [g.y(11.4), g.y(12.2), g.y(12.7)], rows = [g.p(3.25, 5.35), g.p(6.0, 8.05), g.p(9.0, 10.85)] as P2[];
    houses.push({k: 1, tag, at: line([8.868, -6.873], [9.277, -12.66]), wall: C.grey, pui: [3.35, C.stone],
      wins: [...rows.flatMap(q => c.map((s, k) => at(s, W[k], q, SASH(k === 1 ? 2 : 1, 2, E)))), at(0.62, 0.74, [0.2, 2.75], DOOR(2.2)), at(2.35, 2.3, [0.3, 2.75], SASH(3, 2, DF)), at(4.7, 1.7, [0.5, 2.75], SASH(2, 2, DF))],
      shell: {ridge: 14.5, eaves: y[2] - 0.05, run: 2.4, depth: 15.2}, cornice: {y, proj: 0.5, consoles: [0.2, 1.98, 3.74, L - 0.2]},
      extra: (t, f) => {
        for (const s of c) { slab(t, f.f, s, y[0] + 0.24, 1.05, 0.44, 0.04, C.dark, 0.06); } leafDoor(t, f, 0.62, 0.74, [0.2, 2.38], C.dark, 0.1); rows.forEach(([a]) => c.forEach((s, k) => slab(t, f.f, s, a - 0.13, W[k] + 0.14, 0.12, 0.12, C.stone, 0))); longBand(t, f, 0, L, 2.95, 3.15, 0.14, C.stone); longBand(t, f, 0, L, 3.15, 3.28, 0.26, C.stone); longBand(t, f, 0, L, 3.28, 3.4, 0.36, C.stone); for (const s of [0.1, 1.1, 3.68, L - 0.12]) slab(t, f.f, s, 0.1, 0.2, 2.85, 0.1, C.stone, 0); drawHoistBeam(t, f, 2.86, y[2] + 0.1, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.1, hook: {}});
      }});
  }
  { // ---- 164
    const g = photoGrid(0, 0.35), c = [1.22, 2.92, 4.62], L = 5.61, w = 1.12, y: [number, number, number] = [g.y(9.15), g.y(9.75), g.y(10.2)], D = 1.12;
    houses.push({k: 2, tag, at: line([9.277, -12.66], [9.752, -18.247]), wall: C.brown, pui: [4.35, C.stone],
      wins: [...cells(c, w, [g.p(4.85, 6.65)], SASH(4, 4, {edge: 0.1, bar: 0.03})), ...cells(c, w, [g.p(7.2, 8.75)], SASH(4, 3, {edge: 0.1, bar: 0.03})), at(D, 0.86, [1.15, 3.1], DOOR()), at(D, 0.86, [3.22, 4.05], SASH(1, 1, DF)), ...cells([2.95, 4.35], 1.22, [[1.95, 4.05]], SASH(4, 5, {edge: 0.09, bar: 0.03})), at(3.1, 1.66, [0.15, 1.55], DOOR()), at(4.65, 0.9, [0.8, 1.55], SASH(2, 1, DF))],
      shell: {ridge: 12.2, eaves: y[2] - 0.05, run: 3, depth: 9}, cornice: {y, proj: 0.45},
      extra: (t, f) => {
        sills(t, f, c, w, [g.y(4.85), g.y(7.2)], C.stone); longBand(t, f, 0, L, 4.12, 4.28, 0.12, C.stone); longBand(t, f, 0, L, 4.28, 4.42, 0.26, C.stone); for (const s of [0.12, 0.6, 1.68, 2.2, 5.1, L - 0.12]) slab(t, f.f, s, 0.1, 0.17, 4.0, 0.09, C.stone, 0); longBand(t, f, 2.2, 5.1, 1.72, 1.86, 0.14, C.stone); ringSlab(t, f.f, D, 3.63, 0.24, 0.3, 0.05, C.stone, -0.1, 18); for (const s of [2.72, 3.1, 3.48]) slab(t, f.f, s, 0.3, 0.05, 1.1, 0.06, C.hard, -0.2); lumps(t, f.f, 0.6, 2.6, 0.09, [[0, 0, 0.07, 1, 1.4, 1]], C.iron);
        stoop(t, f.f, {t0: 0.3, t1: 1.85, top: 1.05, depth: 1.0, flights: [{t: 0.3, dir: -1, n: 5}], stone: C.hard, rail: C.iron});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
