import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {leaf, volute} from './canal-gables';
import {lumps, stoop} from './canal-front-kit';
import {canalRow, type CanalHouse, type HouseGable, type RowSource} from './canal-house';
import source from './keizersgracht-640-646-footprints.json';

/**
 * Keizersgracht 646 down to 640, seen from the canal left to right: a brown and a black front under one long white lijst, then two black neck gables
 * with white leafy wings and round heads; 640 with red and white chevron shutters in its hoist bay. Places off the boat of 22 January 2021
 * (TMX7316010203-001975_pano_0000_000083, 000084); its heights shrink towards the foot, so they are stretched to the street cars of 2016, 2019 and
 * 2021 below and to 3DBAG's roofs above.
 */
const C = {brown: 'brick', black: 'bronze', white: 'pink', red: 'red', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.1};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-13', Y = (y: number) => y + 1 - 0.05 * y, P = (a: number, z: number): [number, number] => [Y(a), Y(z)];
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, Y(y) - 0.13, w + 0.16, 0.12, 0.12, col, 0); };
/** the hardstone foot of 642 to 646: a ledge, piers between the openings, a step before the door */
const foot = (t: BuildingTools, f: FR, L: number, door: number) => { longBand(t, f, 0, L, 2.4, 2.72, 0.12, C.hard); longBand(t, f, 0, L, 0, 0.28, 0.08, C.hard); slab(t, f.f, door, 0, 1.3, 0.2, 0.5, C.hard, 0); };
/** the round gate wings climb the neck in leaves: small carved lumps and curls up either side */
const leaves = (t: BuildingTools, f: FR, m: number, pts: [number, number, number][]) => { for (const e of [-1, 1] as const) for (const [x, y, r] of pts) { volute(t, f.f, m + e * x, Y(y), r, e, C.stone, {out: 0.03, d: 0.09, back: 0.15}); lumps(t, f.f, m + e * (x + r * 0.4), Y(y) - r * 1.1, 0, [[0, 0, r * 0.8, 1, 1.2, 0.9]], C.stone); } };
const neck = (m: number, half: number, sh: number, claw: number, lid: number, top: number, foot0: number, light: {w: number; y: [number, number]}, plain = false): HouseGable => ({axis: m, neckHalf: half, shoulderY: Y(sh), footY: Y(foot0), clawTopY: Y(claw), corniceY: Y(lid), corniceH: 0.3, corniceHalf: half + 0.2, apexY: Y(top), crown: 'segment', neck: {scroll: 0.32, wingTop: 0.28, shell: !plain, crownHalf: half + 0.05, lights: plain ? [] : [{s: m, w: light.w, y: light.y, cols: 2, rows: 2, depth: 0.06, sill: C.stone}]}});

export function buildKeizersgracht640646(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], w = 1.28, K = SASH(2, 2, E), G = SASH(2, 4, E);
  { // ---- 646: brown brick
    const c = [1.12, 2.92, 4.7], L = 5.5;
    houses.push({k: 0, tag, at: line([6.1, -17.25], [0.73, -18.46]), wall: C.brown, pui: [2.72, C.hard],
      wins: [...cells(c, w, [P(1.95, 5.6)], G), ...cells(c, w, [P(6.7, 8.95), P(9.8, 11.45), P(12.3, 13.75)], K), ...cells(c.slice(0, 2), 1.1, [[0.8, 2.15]], SASH(1, 1, DF)), at(c[2], 1.0, [0.25, 2.2], DOOR())],
      shell: {ridge: 17.6, eaves: Y(16.0), run: 4, depth: 25}, cornice: {y: [Y(14.3), Y(15.5), Y(16.15)], proj: 0.6},
      extra: (t, f) => { sills(t, f, c, w, [6.7, 9.8, 12.3], C.stone); foot(t, f, L, c[2]); slab(t, f.f, c[1], Y(14.75), 0.42, 0.42, 0.05, C.dark, 0.06); slab(t, f.f, 2.75, Y(15.6), 0.5, 1.35, 1.6, C.tile, -1.7); slab(t, f.f, 2.75, Y(17.1), 0.66, 0.12, 2.2, C.stone, -1.7); drawHoistBeam(t, f, 2.75, Y(16.55), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.02, hook: {}}); }});
  }
  { // ---- 644: the same lijst over black paint, its hoist bay's top window lower than its neighbours
    const c = [1.2, 2.98, 4.68], L = 5.63, m = c[1];
    houses.push({k: 1, tag, at: line([0.73, -18.46], [-4.76, -19.69]), wall: C.black, pui: [2.72, C.hard],
      wins: [...cells(c, w, [P(1.95, 5.6)], G), ...cells(c, w, [P(6.7, 8.95), P(9.8, 11.45)], K), ...cells([c[0], c[2]], w, [P(12.3, 13.75)], K), at(m, w, P(12.0, 13.75), K), at(c[0], 1.0, [0.25, 2.2], DOOR()), ...cells(c.slice(1), 1.1, [[0.8, 2.15]], SASH(6, 1, DF))],
      shell: {ridge: 17.5, eaves: Y(16.0), run: 4, depth: 25.7}, cornice: {y: [Y(14.3), Y(15.5), Y(16.15)], proj: 0.6},
      extra: (t, f) => { sills(t, f, c, w, [6.7, 9.8], C.stone); sills(t, f, [c[0], c[2]], w, [12.3], C.stone); sills(t, f, [m], w, [12.0], C.stone); foot(t, f, L, c[0]); slab(t, f.f, m, Y(14.75), 0.42, 0.42, 0.05, C.dark, 0.06); slab(t, f.f, 2.85, Y(15.6), 0.5, 1.1, 1.6, C.tile, -1.7); slab(t, f.f, 2.85, Y(16.8), 0.66, 0.12, 2.2, C.stone, -1.7); drawHoistBeam(t, f, 2.85, Y(16.3), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.02, hook: {}}); }});
  }
  { // ---- 642: neck gable, a wreathed oval behind the hoist, wings of curling leaves
    const c = [1.25, 3.0, 4.75], L = 5.63, m = 2.95;
    houses.push({k: 2, tag, at: line([-4.76, -19.69], [-10.25, -20.93]), wall: C.black, pui: [2.72, C.hard],
      wins: [...cells(c, w, [P(1.95, 5.6)], G), ...cells(c, w, [P(6.7, 8.95), P(9.8, 11.4)], K), ...cells([c[0], c[2]], w, [P(12.5, 13.7)], K), at(c[1], w, P(12.2, 13.7), K), ...cells(c.slice(0, 2), 1.1, [[0.8, 2.15]], SASH(6, 1, DF)), at(c[2], 1.0, [0.25, 2.2], DOOR())],
      shell: {ridge: 17.4, depth: 25.2}, gable: neck(m, 1.2, 14.35, 17.3, 17.85, 18.85, 14.3, {w: 1.15, y: P(14.6, 15.75)}),
      extra: (t, f) => {
        sills(t, f, c, w, [6.7, 9.8], C.stone); sills(t, f, [c[0], c[2]], w, [12.5], C.stone); sills(t, f, [c[1]], w, [12.2], C.stone); foot(t, f, L, c[2]); leaves(t, f, m, [[1.42, 16.7, 0.17], [1.5, 16.1, 0.18], [1.65, 15.5, 0.2], [2.0, 15.0, 0.18]]);
        const y = Y(16.95); ringSlab(t, f.f, m, y, 0.36, 0.52, 0.1, C.stone, 0.02, 18); for (let k = 0; k < 14; k++) { const a = Math.PI * 2 * k / 14; leaf(t, f.f, m + 0.46 * Math.cos(a), y + 0.46 * Math.sin(a), 0.26, 0.16, a, 0.06, C.stone, 0.04); } drawHoistBeam(t, f, m, y - 0.1, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.04, hook: {}}); lumps(t, f.f, m, Y(17.55), 0.05, [[0, 0, 0.2, 1, 1.1, 0.7]], C.stone);
      }});
  }
  { // ---- 640: neck gable, chevron shutters, a high stoop with an iron rail
    const c = [1.05, 2.85, 4.65], L = 5.57, m = 2.95, H = (y: number) => Y(y) + 0.2, top = 2.4;
    houses.push({k: 3, tag, at: line([-10.25, -20.93], [-15.68, -22.17]), wall: C.black, pui: [2.6, C.hard],
      wins: [...cells(c.slice(1), w, [[H(2.1), H(5.2)]], SASH(2, 4, E)), at(c[0], 1.0, [top + 0.05, H(3.55)], DOOR()), at(c[0], 1.0, [H(3.72), H(5.2)], SASH(1, 1, E)), ...cells(c, w, [[H(6.25), H(8.6)], [H(9.45), H(11.15)]], K), ...cells([c[0], c[2]], w, [[H(12.1), H(13.5)]], K), at(c[0], 1.0, [0.12, 1.9], DOOR()), ...cells(c.slice(1), 1.05, [[1.1, 2.25]], SASH(5, 1, DF))],
      shell: {ridge: 17.2, depth: 22.5}, gable: {...neck(m, 1.24, 14.0, 16.7, 17.35, 18.3, 13.95, {w: 1, y: [0, 0]}, true), neck: {scroll: 0.28, wingTop: 0.28, shell: true, crownHalf: 1.3, lights: []}},
      extra: (t, f) => {
        // two pairs of closed shutters, white with red chevrons
        for (const [a, z] of [[11.85, 13.55], [14.1, 15.3]]) { const y0 = H(a) - 0.05, h = Y(z) - Y(a), n = Math.round(h / 0.42), W = 1.16; slab(t, f.f, m, y0, W + 0.16, h + 0.1, 0.06, C.white, 0); for (let k = 0; k < n; k++) { const y = y0 + 0.06 + k * (h - 0.3) / n; for (const e of [-1, 1]) poly(t, f.f, m, y, e > 0 ? [[0.02, 0.32], [W / 2, 0], [W / 2, 0.2], [0.02, 0.52]] : [[-W / 2, 0], [-0.02, 0.32], [-0.02, 0.52], [-W / 2, 0.2]], 0.04, C.red, 0.06); } slab(t, f.f, m, y0 + h + 0.1, W + 0.34, 0.12, 0.14, C.stone, 0); }
        ringSlab(t, f.f, m, Y(16.45), 0.3, 0.5, 0.09, C.stone, 0.02, 20); drawHoistBeam(t, f, m, Y(16.3), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.04, hook: {}}); leaves(t, f, m, [[1.45, 16.1, 0.16], [1.52, 15.55, 0.17], [1.66, 15.0, 0.18], [2.0, 14.55, 0.16]]);
        sills(t, f, c, w, [6.46, 9.66], C.stone); sills(t, f, [c[0], c[2]], w, [12.31], C.stone); longBand(t, f, 1.8, L, 2.48, 2.64, 0.1, C.hard); slab(t, f.f, c[0], H(5.25), 1.3, 0.13, 0.12, C.stone, 0); for (const e of [-1, 1]) slab(t, f.f, c[0] + e * 0.6, top, 0.14, H(5.25) - top, 0.08, C.stone, 0); ringSlab(t, f.f, c[0], H(4.45), 0.22, 0.3, 0.04, C.stone, -0.12, 14);
        stoop(t, f.f, {t0: 0.05, t1: 1.95, top, depth: 1.4, flights: [{t: 1.95, dir: 1, n: 12}], stone: C.hard, rail: C.iron});
      }});
  }
  // 644 and 642 share one outline: cut it where their fronts part
  const row = source as unknown as RowSource, R = row.nativeRings, a = [-4.76, -19.69], z = [-10.66, 6.1];
  const cut = R[1].findIndex(p => Math.hypot(p[0] - a[0], p[1] - a[1]) < 0.05), rings = [R[0], [...R[1].slice(0, cut + 1), z, R[1][R[1].length - 1]], [...R[1].slice(cut, -1), z], R[2]] as number[][][];
  canalRow(b, {nativeRings: rings, surfaces: rings.flatMap(() => row.surfaces), surfacePand: rings.flatMap((_, k) => row.surfaces.map(() => k))}, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
