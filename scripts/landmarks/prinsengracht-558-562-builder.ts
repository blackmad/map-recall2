import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {volute} from './canal-gables';
import {lumps, stoop} from './canal-front-kit';
import {canalRow, photoGrid, sweptEdge, type CanalHouse, type HouseGable, type RowSource} from './canal-house';
import source from './prinsengracht-558-562-footprints.json';

/**
 * Prinsengracht 562, 560 and 558, seen from the canal left to right: a slim brown house under a white-edged bell with a scrolled top, a red-brown house
 * under a plain lijst, and a black one with a round-headed dormer. Places and heights off the boat of 22 January 2021 (TMX7316010203-001974_pano_0000_001078,
 * 001079), raised 0.8 m to the pavement on the sills of the street cars of January and August 2020; ground floors off those cars.
 */
const C = {brown: 'brick', red: 'pink', black: 'bronze', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.06}, E = {edge: 0.1};
type P2 = [number, number];
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-47', g = photoGrid(0, 0.8);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };

export function buildPrinsengracht558562(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 562
    const c = [0.6, 2.04, 3.5], m = c[1], L = 4.25, foot = g.y(11.35), rows = [g.p(3.65, 5.9), g.p(6.7, 8.5), g.p(9.5, 10.95)] as P2[];
    const side: P2[] = [[1.32, g.y(12.0)], [1.03, g.y(12.5)], [0.84, g.y(13.0)], [0.76, g.y(13.7)], [0.78, g.y(14.15)]], top: P2[] = [[0.62, g.y(14.5)], [0.36, g.y(14.75)], [0.2, g.y(14.85)]];
    const gable: HouseGable = {axis: m, neckHalf: 0.76, shoulderY: g.y(11.8), footY: foot, clawTopY: g.y(13.9), corniceY: g.y(14.85), corniceH: 0.1, corniceHalf: 0.3, apexY: g.y(15.3), crown: 'segment', step: {swept: true, coping: 0.05, steps: [[2.02, g.y(11.8)], [1.6, g.y(11.86)], ...side, ...top]}};
    houses.push({k: 0, tag, at: line([5.054, -2.092], [2.114, -5.171]), wall: C.brown, pui: [4.0, C.stone],
      wins: [...rows.flatMap(y => [at(c[0], 0.76, y, SASH(2, y[1] > 9.5 ? 2 : 3, E)), at(c[1], 1.32, y, SASH(3, y[1] > 11 ? 2 : 3, E)), at(c[2], 0.76, y, SASH(2, y[1] > 9.5 ? 2 : 3, E))]), at(0.62, 0.86, [0.35, 2.9], DOOR()), at(0.62, 0.86, [3.02, 3.8], SASH(1, 1, DF)), at(2.05, 1.16, [1.15, 3.8], SASH(3, 4, DF)), at(3.38, 1.0, [1.15, 3.8], SASH(3, 4, DF))],
      shell: {ridge: 14.2, depth: 8}, gable,
      extra: (t, f) => {
        sweptEdge(t, f, m, [[1.6, g.y(11.86)], ...side], C.stone); sweptEdge(t, f, m, [side[4], ...top], C.stone); for (const e of [-1, 1] as const) { volute(t, f.f, m + e * 0.86, g.y(14.05), 0.17, e, C.stone, {out: 0.06, d: 0.2, back: 0.3}); lumps(t, f.f, m + e * 0.6, g.y(14.55), 0.03, [[0, 0, 0.13, 1.5, 0.8, 0.9]], C.stone); slab(t, f.f, m + e * 1.84, g.y(11.72), 0.46, 0.2, 0.54, C.stone, -0.46); lumps(t, f.f, m + e * 1.8, g.y(12.02), -0.15, [[0, 0, 0.2, 1.1, 0.8, 1], [0, 0.18, 0.13, 1, 1, 1]], C.stone); }
        slab(t, f.f, m, g.y(14.85), 0.6, 0.14, 0.62, C.stone, -0.5); lumps(t, f.f, m, g.y(15.05), -0.15, [[0, 0.06, 0.24, 1, 0.8, 0.9], [-0.22, -0.02, 0.13, 1, 1, 1], [0.22, -0.02, 0.13, 1, 1, 1], [0, 0.3, 0.12, 1, 1.4, 1]], C.stone);
        faceWindow(t, f, m, g.y(11.86), 0.86, 0.95, 0, {frame: C.stone, dark: C.glass}); slab(t, f.f, m, g.y(11.94), 0.06, 0.95, 0.04, C.dark, 0.1); slab(t, f.f, m, g.y(12.4), 0.84, 0.05, 0.035, C.dark, 0.1); drawHoistBeam(t, f, m, g.y(14.1), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.05, hook: {}});
        for (const y of [3.65, 6.7, 9.5]) { sills(t, f, [c[0], c[2]], 0.76, [y], C.stone); sills(t, f, [m], 1.32, [y], C.stone); } longBand(t, f, 0, L, 3.92, 4.08, 0.16, C.stone); longBand(t, f, 0, L, 4.08, 4.22, 0.32, C.stone); for (const s of [0.09, 1.25, 2.75, L - 0.12]) slab(t, f.f, s, 0.1, 0.17, 3.82, 0.1, C.stone, 0); longBand(t, f, 1.35, L, 1.0, 1.12, 0.12, C.stone);
      }});
  }
  const lid = (o = 0): [number, number, number] => [g.y(9.1) + o, g.y(9.7) + o, g.y(10.25) + o];
  { // ---- 560
    const c = [1.0, 2.58, 4.14], L = 5.32, w = 1.14, D = 1.05;
    houses.push({k: 1, tag, at: line([2.114, -5.171], [-1.544, -9.046]), wall: C.red, pui: [2.25, C.stone],
      wins: [...cells(c, w, [g.p(4.35, 6.45)], SASH(2, 2, E)), ...cells(c, w, [g.p(7.15, 8.6)], SASH(1, 2, E)), ...cells(c.slice(1), w, [g.p(1.65, 3.7)], SASH(1, 2, E)), ...cells([D - 0.31, D + 0.31], 0.54, [[1.35, 3.35]], DOOR()), ...cells([D - 0.31, D + 0.31], 0.54, [[3.5, 4.3]], SASH(1, 1, DF)), ...cells(c.slice(1), 1.05, [[0.4, 1.45]], SASH(3, 1, DF))],
      shell: {ridge: 12.5, eaves: lid()[2] - 0.05, run: 2.6, depth: 19}, cornice: {y: lid(), proj: 0.45},
      extra: (t, f) => {
        sills(t, f, c, w, [4.35, 7.15], C.stone); sills(t, f, c.slice(1), w, [1.65], C.stone); longBand(t, f, 1.75, L, 2.18, 2.32, 0.12, C.stone); for (const e of [-1, 1]) slab(t, f.f, D + e * 0.66, 1.25, 0.12, 3.2, 0.1, C.stone, 0); slab(t, f.f, D, 4.36, 1.44, 0.14, 0.12, C.stone, 0); for (const s of [c[0], c[1], c[2]]) slab(t, f.f, s, s === c[0] ? 4.55 : g.y(3.75), w + 0.3, 0.3, 0.03, C.red, 0); for (const s of [0.15, 1.8, 3.36, L - 0.2]) lumps(t, f.f, s, g.y(3.95), 0.04, [[0, 0, 0.09, 1, 1, 1]], C.dark);
        slab(t, f.f, 2.6, lid()[2], 1.0, 1.15, 1.6, C.stone, -1.75); slab(t, f.f, 2.6, lid()[2] + 0.12, 0.75, 0.85, 0.04, C.glass, -0.15); slab(t, f.f, 2.6, lid()[2] + 1.15, 1.2, 0.12, 1.8, C.stone, -1.85); for (const s of [0.18, L - 0.18]) { slab(t, f.f, s, 10.9, 0.3, 1.9, 0.6, C.brown, -2.4); slab(t, f.f, s, 12.8, 0.36, 0.1, 0.7, C.hard, -2.45); }
        stoop(t, f.f, {t0: 0.15, t1: 1.85, top: 1.25, depth: 1.1, flights: [{t: 0.15, dir: -1, n: 6}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 558
    const c = [0.85, 2.42], L = 3.49, w = 1.12, y = lid(0.03), m = 2.35, r = 0.5;
    houses.push({k: 2, tag, at: line([-1.544, -9.046], [-3.914, -11.606]), wall: C.black,
      wins: [...cells(c, w, [g.p(4.2, 6.4), g.p(7.15, 8.55)], SASH(2, 2, E)), ...cells(c, w, [g.p(1.5, 3.7)], SASH(2, 3, E)), at(0.95, 1.2, [0.12, 1.55], SASH(2, 1, DF)), at(2.42, 0.95, [0.75, 1.55], SASH(2, 1, DF))],
      shell: {ridge: 12.2, eaves: y[2] - 0.05, run: 3, depth: 18.6}, cornice: {y, proj: 0.47},
      extra: (t, f) => {
        sills(t, f, c, w, [1.5, 4.2, 7.15], C.stone); slab(t, f.f, 1.6, 1.62, 2.3, 0.1, 0.08, C.frame, 0); const arc = (q: number): P2[] => Array.from({length: 11}, (_, i): P2 => [q * Math.cos(Math.PI * i / 10), q * Math.sin(Math.PI * i / 10)]), Y = y[2] + 0.62;
        poly(t, f.f, m, Y, [[r + 0.14, -0.62], ...arc(r + 0.14), [-r - 0.14, -0.62]], 1.75, C.stone, -1.75); poly(t, f.f, m, Y, [[r, -0.5], ...arc(r), [-r, -0.5]], 0.05, C.glass, 0); slab(t, f.f, m, Y - 0.5, 0.05, 0.98, 0.03, C.frame, 0.05); slab(t, f.f, m, Y - 0.02, 0.98, 0.05, 0.03, C.frame, 0.05); drawHoistBeam(t, f, m, Y + 0.72, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0, hook: {}});
        slab(t, f.f, 0.75, 2.0, 0.22, 0.26, 0.03, C.iron, 0);
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
