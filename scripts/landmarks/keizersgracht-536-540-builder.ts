import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {lumps, stoop} from './canal-front-kit';
import {corniceRun} from './canal-gables';
import {canalRow, ovalLight, photoGrid, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-536-540-footprints.json';

/**
 * Keizersgracht 540, 538 and 536, seen from the canal left to right: a tall narrow brown house of small panes; a lower one of three bays with a dormer;
 * and a broad brick house that narrows in one long sweep to a round white head, two ovals in its shoulders. Places and heights off the boat of 22
 * January 2021 (TMX7316010203-001975_pano_0000_000117, 000118), raised 0.5 m to the pavement; ground floors off the street cars of August 2016, January
 * 2019 and March 2023. A tree hides the right of 540 from the water: its second bay is off the street car.
 */
const C = {brown: 'ochre', warm: 'brick', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.1}, S = {edge: 0.11, bar: 0.04};
const tag = 'w01-43', g = photoGrid(0, 0.5), R = source.nativeRings, bow = (v: Win): Win => ({...v, head: {spring: v.y[1] - 0.1, segmental: true}});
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

export function buildKeizersgracht536540(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], front = (r: number, a: number, z: number) => line(R[r][a] as P2, R[r][z] as P2);
  { // ---- 540
    const A = front(0, 0, 3), L = A.L, c = [1.25, 3.3], w = 1.3, P = g.y(2.35), D = 3.4, y: [number, number, number] = [g.y(14.95), g.y(15.55), g.y(16.0)];
    houses.push({k: 0, tag, at: A, wall: C.brown, pui: [P, C.hard],
      wins: [...cells(c, w, [g.p(7.2, 9.6), g.p(11.0, 12.5)], SASH(4, 4, S)).map(bow), ...cells(c, w, [g.p(13.45, 14.8)], SASH(4, 3, S)), at(1.35, 1.72, g.p(2.6, 6.12), SASH(5, 6, S)), at(D, 1.02, [2.2, 4.45], DOOR()), at(D, 1.02, [4.95, 6.55], SASH(3, 3, S)), at(1.2, 1.3, [0.9, 1.95], SASH(4, 2, S)), at(D, 1.1, [0.12, 1.75], DOOR())],
      shell: {ridge: 17.0, eaves: y[2] - 0.05, run: 2, depth: 11}, cornice: {y, proj: 0.5},
      extra: (t, f) => { sills(t, f, c, w, [7.2, 11.0, 13.45], C.hard); slab(t, f.f, D, 4.55, 1.12, 0.34, 0.06, C.stone, 0); longBand(t, f, 0, 2.5, P, P + 0.1, 0.1, C.hard); slab(t, f.f, 0.7, y[2], 0.8, 1.1, 0.6, C.warm, -2.4); slab(t, f.f, 0.7, y[2] + 1.1, 0.9, 0.1, 0.7, C.dark, -2.45); for (const s of [0.2, 2.3, L - 0.2]) for (const h of [10.0, 12.75]) slab(t, f.f, s, g.y(h), 0.05, 0.5, 0.05, C.dark, 0); stoop(t, f.f, {t0: 2.55, t1: L - 0.04, top: 2.1, depth: 1.2, flights: [{t: 2.55, dir: -1, n: 7}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 538
    const A = front(1, 0, 4), L = A.L, c = [1.0, 2.95, 4.9], w = 1.4, P = g.y(2.35), y: [number, number, number] = [g.y(12.6), g.y(13.25), g.y(13.6)];
    houses.push({k: 1, tag, at: A, wall: C.brown, pui: [P, C.hard],
      wins: [...cells(c, w, [g.p(7.32, 9.62)], SASH(4, 4, S)).map(bow), ...cells([c[0], c[2]], w, [g.p(10.88, 12.45)], SASH(3, 3, S)), at(c[1], w, g.p(10.6, 12.45), SASH(4, 3, S)), ...cells(c.slice(0, 2), w, [g.p(2.52, 6.08)], SASH(4, 6, S)), at(c[2], 1.15, [2.2, 4.65], DOOR()), at(c[2], 1.22, [5.4, 6.55], SASH(4, 2, S)), ...cells(c.slice(0, 2), 1.3, [[0.9, 2.05]], SASH(4, 3, S)), at(5.3, 1.0, [0.12, 1.75], DOOR())],
      shell: {ridge: 15.5, eaves: y[2] - 0.05, run: 2.2, depth: 11.6}, cornice: {y, proj: 0.5},
      extra: (t, f) => { loft(t, f, 3.1, y[2], 1.35, 1.2); sills(t, f, c, w, [7.32], C.hard); sills(t, f, [c[0], c[2]], w, [10.88], C.stone); sills(t, f, [c[1]], w, [10.6], C.stone); for (const e of [-1, 1]) slab(t, f.f, c[2] + e * 0.68, 2.2, 0.16, 4.4, 0.12, C.stone, 0); slab(t, f.f, c[2], 4.74, 1.2, 0.56, 0.08, C.stone, 0); lumps(t, f.f, c[2], 5.0, 0.08, [[0, 0, 0.12, 1, 1, 0.5]], C.dark); slab(t, f.f, L - 0.2, y[2] + 0.9, 0.3, 1.2, 0.35, C.stone, -1.9); slab(t, f.f, L - 0.2, y[2] + 2.1, 0.42, 0.1, 0.45, C.stone, -1.95); slab(t, f.f, L - 0.2, y[2], 0.3, 0.45, 0.4, C.stone, -0.45); longBand(t, f, 0, 4.1, P, P + 0.1, 0.1, C.hard); stoop(t, f.f, {t0: 4.15, t1: 6.2, top: 2.1, depth: 1.2, flights: [{t: 4.15, dir: -1, n: 7}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 536: the long swept gable
    const A = front(2, 6, 9), L = A.L, c = [1.25, 3.35, 5.45], w = 1.34, m = 3.4, foot = g.y(10.9), P = g.y(2.4), side = ([[3.36, 11.85], [3.1, 11.95], [2.72, 12.35], [2.35, 13.0], [2.02, 13.8], [1.76, 14.7], [1.58, 15.6], [1.5, 16.4], [1.5, 16.72]] as P2[]).map(([x, v]): P2 => [x, g.y(v)]);
    houses.push({k: 2, tag, at: A, wall: C.warm, pui: [P, C.hard],
      wins: [...cells(c, w, [g.p(6.05, 8.05), g.p(8.68, 10.42)], SASH(4, 4, {edge: 0.08, bar: 0.035})), ...cells(c.slice(0, 2), w, [g.p(2.52, 5.35)], SASH(4, 5, {edge: 0.08, bar: 0.035})), at(c[2], 1.1, [2.25, 4.65], DOOR()), at(c[2], 1.1, [4.82, 5.8], SASH(1, 1, DF)), at(1.25, 1.3, [0.5, 2.1], DOOR()), at(3.35, 1.2, [1.0, 2.05], SASH(5, 1, DF)), at(5.45, 1.2, [0.12, 1.75], DOOR())],
      shell: {ridge: 17.0, depth: 11.2}, gable: {axis: m, neckHalf: 1.5, shoulderY: g.y(11.85), footY: foot, clawTopY: g.y(16.5), corniceY: g.y(16.72), corniceH: 0.3, corniceHalf: 1.62, apexY: g.y(17.9), crown: 'segment', hoist: g.y(16.4), step: {swept: true, coping: 0.03, steps: side}},
      extra: (t, f) => {
        corniceRun(t, f.f, m - 1.66, m + 1.66, g.y(16.74), 0.34, 0.26, C.stone, 0.46); const arc = (r: number, h: number): P2[] => Array.from({length: 15}, (_, i): P2 => [r * Math.cos(Math.PI * i / 14), h * Math.sin(Math.PI * i / 14) ** 0.8]); poly(t, f.f, m, g.y(17.08), arc(1.58, 0.8), 0.56, C.stone, -0.44); poly(t, f.f, m, g.y(17.12), arc(1.3, 0.56), 0.05, C.stone, 0.125); for (const e of [-1, 1]) for (let i = 1; i < side.length - 1; i++) { const [x0, y0] = side[i], [x1, y1] = side[i + 1]; poly(t, f.f, m, 0, ([[x0, y0], [x1, y1], [x1 - 0.13, y1], [x0 - 0.13, y0]] as P2[]).map(([x, v]): P2 => [e * x, v]), 0.07, C.stone, 0); }
        for (const [y0, h, wl] of [[11.25, 1.55, 1.22], [13.65, 1.2, 0.95]]) { faceWindow(t, f, m, g.y(y0), wl, h, 0.0, {frame: C.stone, dark: C.glass}); slab(t, f.f, m, g.y(y0) + 0.1, 0.045, h - 0.04, 0.03, C.stone, 0.1); slab(t, f.f, m, g.y(y0) - 0.12, wl + 0.35, 0.12, 0.14, C.stone, 0); } for (const e of [-1, 1]) { ovalLight(t, f, m + e * 2.2, g.y(11.98), {stone: C.stone, dark: C.dark}, 0.95, 0.04); slab(t, f.f, m + e * 3.2, g.y(11.78), 0.44, 0.12, 0.56, C.stone, -0.42); }
        sills(t, f, c, w, [6.05, 8.68], C.stone); star(t, f, c[2], 5.3, 0.9, 0.82); longBand(t, f, 0, 4.6, P, P + 0.1, 0.1, C.hard); slab(t, f.f, 4.42, 4.2, 0.24, 0.5, 0.26, C.iron, 0.16); stoop(t, f.f, {t0: 4.7, t1: L - 0.1, top: 2.15, depth: 1.2, flights: [{t: 4.7, dir: -1, n: 7}], stone: C.hard, rail: C.iron});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
