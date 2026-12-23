import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {stoop} from './canal-front-kit';
import {anchors, canalRow, photoGrid, puiPosts, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-457-461-footprints.json';

/**
 * Prinsengracht 457, 459 and 461, seen from the canal left to right: two brown houses under white lijsten with wooden ground floors, and a low black one
 * with a window as wide as the front and a bell-shaped dormer. Places and heights off the boat of 13 March 2017 (TMX7316010203-000205_pano_0000_001286,
 * 001287), lowered 0.25 m to the pavement; doors and basements off the street cars of April 2020 and 2022.
 */
const C = {brown: 'brick', black: 'bronze', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.06}, E = {edge: 0.1};
type P2 = [number, number];
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-275', g = photoGrid(0, -0.25);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
const lid = (t: BuildingTools, f: FR, L: number, y: number) => { longBand(t, f, 0, L, y, y + 0.16, 0.12, C.stone); longBand(t, f, 0, L, y + 0.16, y + 0.32, 0.28, C.stone); };

export function buildPrinsengracht457461(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 457
    const c = [0.98, 2.47], L = 3.47, w = 1.12;
    houses.push({k: 0, tag, at: line([-2.483, -2.06], [-2.797, 1.398]), wall: C.brown, pui: [3.6, C.stone],
      wins: [...cells(c, w, [g.p(4.85, 6.65), g.p(7.1, 8.85)], SASH(2, 3, E)), ...cells(c, w, [g.p(9.5, 11.1)], SASH(2, 2, E)), ...cells([0.95, 1.75, 2.55], 0.74, [g.p(11.65, 12.9)], SASH(2, 1, {edge: 0.07})), at(0.55, 0.78, [0.4, 2.8], DOOR()), at(0.55, 0.78, [2.92, 3.45], SASH(1, 1, DF)), ...cells([1.5, 2.18, 2.86], 0.6, [[1.75, 3.45]], SASH(1, 2, DF)), at(2.1, 1.7, [0.55, 0.95], SASH(4, 1, DF))],
      shell: {ridge: 15.6, eaves: g.y(14.45), run: 2.8, depth: 6.4}, cornice: {y: [g.y(13.2), g.y(13.95), g.y(14.5)], proj: 0.5},
      extra: (t, f) => {
        sills(t, f, c, w, [4.85, 7.1, 9.5], C.stone); slab(t, f.f, 1.75, g.y(11.65) - 0.12, 2.6, 0.12, 0.1, C.stone, 0); lid(t, f, L, 3.58); puiPosts(t, f, [[0.08, 0.14], [1.06, 0.14], [L - 0.08, 0.14]], 0.1, 3.58, C.stone); longBand(t, f, 1.15, L - 0.1, 1.62, 1.74, 0.12, C.stone); slab(t, f.f, 0.55, 0.02, 1.1, 0.34, 0.5, C.hard, 0); drawHoistBeam(t, f, 1.73, g.y(14.5), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.1, hook: {}});
      }});
  }
  { // ---- 459: gently arched windows in yellow-white frames, two windows and two doors under one lid
    const c = [1.05, 2.6, 4.12], L = 5.08, w = 1.06, seg = (a: number, z: number) => cells(c, w, [g.p(a, z)], SASH(2, 2, {edge: 0.09}), 0.1);
    houses.push({k: 1, tag, at: line([-2.797, 1.398], [-3.264, 6.455]), wall: C.brown, pui: [4.65, C.stone],
      wins: [...seg(5.65, 7.75), ...seg(8.2, 10.2), ...seg(10.85, 12.45), ...cells([0.72, 1.82], 0.94, [[2.1, 4.55]], SASH(2, 3, DF)), ...cells([3.06, 4.24], 0.94, [[0.35, 2.75]], DOOR()), ...cells([3.06, 4.24], 0.94, [[2.88, 4.55]], SASH(1, 2, DF)), at(0.72, 0.8, [0.15, 1.15], DOOR()), at(1.82, 0.9, [0.4, 1.15], SASH(5, 1, DF))],
      shell: {ridge: 16.0, eaves: g.y(14.35), run: 3.2, depth: 11}, cornice: {y: [g.y(12.95), g.y(13.85), g.y(14.4)], proj: 0.5, consoles: [0.25, L - 0.25]},
      extra: (t, f) => {
        sills(t, f, c, w, [5.65, 8.2, 10.85], C.frame); for (const s of c) for (const y of [7.8, 10.25, 12.5]) slab(t, f.f, s, g.y(y), w + 0.25, 0.22, 0.03, C.brown, 0); lid(t, f, L, 4.72); puiPosts(t, f, [[0.1, 0.18], [1.27, 0.12], [2.44, 0.18], [3.65, 0.16], [L - 0.1, 0.18]], 0.1, 4.72, C.stone); longBand(t, f, 0.1, 2.4, 1.92, 2.06, 0.12, C.stone); for (const s of [3.06, 4.24]) { slab(t, f.f, s, 0.02, 1.15, 0.3, 0.45, C.hard, 0); slab(t, f.f, s, 2.98, 0.6, 0.05, 0.03, C.stone, -0.08); }
        slab(t, f.f, 0.3, 14.6, 0.35, 1.5, 0.6, C.brown, -2.3); slab(t, f.f, L - 0.25, 14.6, 0.35, 1.7, 0.6, C.brown, -2.3); drawHoistBeam(t, f, 2.55, g.y(14.4), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.1, hook: {}}); anchors(t, f, [[0.28, 8.0], [L - 0.28, 8.0], [0.28, 10.4], [L - 0.28, 10.4]], C.iron);
      }});
  }
  { // ---- 461
    const L = 5.27, c = [1.42, 3.48], w = 1.28, y: [number, number, number] = [g.y(10.05), g.y(10.75), g.y(11.15)], m = 2.5, Y = y[2];
    houses.push({k: 2, tag, at: line([-3.264, 6.455], [-3.61, 11.713]), wall: C.black, pui: [2.05, C.stone],
      wins: [...cells(c, w, [g.p(5.25, 7.15)], SASH(2, 3, E)), at(2.48, 3.36, g.p(7.85, 9.5), SASH(6, 2, {edge: 0.1})), at(0.88, 0.94, [1.35, 3.5], DOOR()), at(0.88, 0.94, [3.62, 4.25], SASH(3, 1, DF)), ...cells([2.45, 4.02], 1.08, [g.p(2.42, 4.6)], SASH(2, 2, E)), at(2.75, 0.95, [0.3, 1.2], SASH(4, 1, DF)), at(4.2, 1.0, [0.15, 1.2], SASH(2, 1, DF))],
      shell: {ridge: 13.2, eaves: Y - 0.05, run: 3, depth: 11.2}, cornice: {y, proj: 0.48},
      extra: (t, f) => {
        sills(t, f, c, w, [5.25], C.stone); slab(t, f.f, 2.48, g.y(7.85) - 0.13, 3.5, 0.13, 0.12, C.stone, 0); for (const e of [-0.55, 0.55]) slab(t, f.f, 2.48 + e, g.y(7.9), 0.15, 1.58, 0.1, C.frame, -0.12); slab(t, f.f, 2.48, g.y(9.5), 3.42, 0.1, 0.06, C.frame, 0); longBand(t, f, 0, L, g.y(4.95), g.y(5.1), 0.1, C.stone); sills(t, f, [2.45, 4.02], 1.08, [2.42], C.stone); for (const e of [-1, 1]) slab(t, f.f, 0.88 + e * 0.54, 1.3, 0.12, 3.05, 0.08, C.stone, 0); slab(t, f.f, 0.88, 4.27, 1.3, 0.12, 0.12, C.stone, 0);
        const half: P2[] = [[0.92, 0], [0.86, 0.18], [0.68, 0.36], [0.6, 0.7], [0.55, 1.0], [0.4, 1.22], [0.2, 1.34], [0.16, 1.7]], bell: P2[] = [...half, ...half.slice().reverse().map(([x, v]): P2 => [-x, v])]; poly(t, f.f, m, Y, bell, 0.25, C.stone, -0.25); slab(t, f.f, m, Y, 1.05, 1.1, 1.3, C.stone, -1.6); const r = 0.4; poly(t, f.f, m, Y + 0.68, [[r, -0.56], ...Array.from({length: 11}, (_, i): P2 => [r * Math.cos(Math.PI * i / 10), r * Math.sin(Math.PI * i / 10)]), [-r, -0.56]], 0.05, C.dark, 0); slab(t, f.f, m, Y + 0.12, 0.05, 0.9, 0.03, C.frame, 0.05); slab(t, f.f, m, Y + 1.7, 0.44, 0.1, 0.5, C.stone, -0.35); drawHoistBeam(t, f, m, Y + 1.5, {c: C.stone, hookC: C.dark, reach: 0.8, out: 0, hook: {}});
        stoop(t, f.f, {t0: 0.15, t1: 1.65, top: 1.28, depth: 1.15, flights: [{t: 1.65, dir: 1, n: 6}], stone: C.hard, rail: C.iron});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
