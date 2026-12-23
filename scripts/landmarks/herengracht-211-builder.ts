import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {lumps, stoop} from './canal-front-kit';
import {crest, leaf, volute} from './canal-gables';
import {canalRow, photoGrid, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-211-footprints.json';

/**
 * Herengracht 211: a dark brick neck gable on two long carved feet with vases, its white head stepping up in scrolls to a shell. Places and heights off the
 * car of 17 March 2021 across the water (TMX7316010203-002045_pano_0001_003161), lowered 0.15 m to the pavement.
 */
const C = {brick: 'brick', door: 'green', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), E = {edge: 0.1};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const g = photoGrid(0, -0.15);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };

export function buildHerengracht211(_w: number, _d: number, b: BuildingTools) {
  const c = [1.02, 2.85, 4.68], m = 2.82, w = 1.32, A = line([-2.856, -3.867], [-3.386, 1.928]), L = A.L, D = 4.7, foot = g.y(13.05), Y = g.y(13.45), H = g.y(16.75);
  const house: CanalHouse = {k: 0, tag: 'w01-00', at: A, wall: C.brick, pui: [g.y(1.75), C.stone],
    wins: [...cells(c, w, [g.p(5.85, 7.95)], SASH(2, 3, E)), ...cells([c[0], c[2]], w, [g.p(9.0, 10.6)], SASH(2, 2, E)), at(c[1], w, g.p(8.75, 10.55), SASH(2, 2, E)), ...cells([c[0], c[2]], w, [g.p(11.6, 12.85)], SASH(2, 2, E)), at(c[1], w, g.p(11.3, 12.85), SASH(2, 2, E)), ...cells(c.slice(0, 2), w, [g.p(2.05, 4.65)], SASH(2, 3, E)), at(D, 0.9, [1.15, 3.25], {...DOOR(), back: C.door}), at(D, 0.9, [3.45, 4.45], SASH(1, 1, E)), ...cells([0.95, 2.45], 1.0, [[0.12, 0.85]], SASH(2, 1, E))],
    shell: {ridge: 16.2, depth: 9.6}, gable: {axis: m, neckHalf: 1.12, shoulderY: Y, footY: foot, clawTopY: H, corniceY: H, corniceH: 0.05, corniceHalf: 1.36, apexY: H + 0.1, crown: 'segment', neck: {wings: 'garland', wingTop: 0.2, ledge: false, lights: [{s: m, w: 0.88, y: g.p(13.5, 14.75), cols: 1, rows: 2, depth: 0.06, sill: C.stone}]}},
    extra: (t, f) => {
      // the head: a shaped stone that steps up in scrolls to a shell
      const up: P2[] = [[1.42, 0], [1.42, 0.12], [1.12, 0.2], [0.98, 0.36], [0.94, 0.6], [0.7, 0.62], [0.56, 0.74], [0.5, 0.98], [0.3, 1.02], [0.24, 1.2]]; poly(t, f.f, m, H + 0.02, [...up, ...up.slice().reverse().map(([x, y]): P2 => [-x, y])], 0.62, C.stone, -0.4);
      crest(t, f.f, m, H + 1.15, 0.45, 'palmette', C.stone, 0.1); for (const e of [-1, 1]) { volute(t, f.f, m + e * 0.82, H + 0.3, 0.17, e as -1 | 1, C.stone, {out: 0.22, d: 0.08, back: 0.1}); leaf(t, f.f, m + e * 0.2, H + 0.3, 0.6, 0.2, e > 0 ? 0.5 : Math.PI - 0.5, 0.08, C.stone, 0.23, 0.05); } lumps(t, f.f, m, H + 0.6, 0.22, [[0, 0, 0.2, 1, 1.1, 0.5]], C.stone);
      // the carved feet, from the house's edge to the neck
      for (const e of [-1, 1]) { const x0 = e < 0 ? 0.02 : L - 0.02, n = m + e * 1.12, W = Math.abs(n - x0), P = (u: number, y: number): P2 => [e < 0 ? x0 + u * W : x0 - u * W, y], pts = [P(0, Y - 0.12), P(1, Y - 0.12), P(1, Y + 1.45), P(0.93, Y + 1.05), P(0.8, Y + 0.72), P(0.62, Y + 0.55), P(0.42, Y + 0.62), P(0.2, Y + 0.58), P(0.06, Y + 0.45)];
        poly(t, f.f, 0, 0, e < 0 ? pts : pts.reverse(), 0.5, C.stone, -0.4); slab(t, f.f, (x0 + n) / 2, Y - 0.2, W + 0.06, 0.15, 0.62, C.stone, -0.4); crest(t, f.f, P(0.45, 0)[0], Y + 0.6, 0.55, 'vase', C.stone, 0.0);
        for (const [u, y, l, a] of [[0.12, 0.12, 0.5, 0.5], [0.4, 0.14, 0.5, 0.75], [0.66, 0.15, 0.6, 1.1], [0.35, 0.1, 0.5, 0.15]]) leaf(t, f.f, P(u, 0)[0], Y + y, l, 0.2, e < 0 ? a : Math.PI - a, 0.07, C.stone, 0.11, 0.05); }
      drawHoistBeam(t, f, m, g.y(16.2), {c: C.stone, hookC: C.dark, reach: 1.1, out: 0.05, hook: {}}); sills(t, f, c, w, [5.85], C.stone); sills(t, f, [c[0], c[2]], w, [9.0, 11.6], C.stone); sills(t, f, [c[1]], w, [8.75, 11.3], C.stone); sills(t, f, c.slice(0, 2), w, [2.05], C.stone);
      for (const e of [-1, 1]) { slab(t, f.f, D + e * 0.62, 1.1, 0.26, 3.6, 0.16, C.stone, 0); slab(t, f.f, D + e * 0.62, 4.35, 0.3, 0.36, 0.28, C.stone, 0); } slab(t, f.f, D, 4.68, 1.62, 0.14, 0.24, C.stone, 0); slab(t, f.f, D, 4.81, 1.9, 0.12, 0.42, C.stone, 0); ringSlab(t, f.f, D, 3.95, 0.27, 0.32, 0.05, C.stone, -0.12, 8); for (const [q, v, a, h] of [[0, 0.38, 0.05, 0.14], [0, -0.38, 0.05, 0.14]]) slab(t, f.f, D + q, 3.95 + v - h / 2, a, h, 0.04, C.stone, -0.12); for (const e of [-1, 1]) slab(t, f.f, D + e * 0.36, 3.93, 0.12, 0.05, 0.04, C.stone, -0.12);
      stoop(t, f.f, {t0: 3.55, t1: L - 0.04, top: 1.0, depth: 1.0, flights: [{t: 3.55, dir: -1, n: 5}], stone: C.hard, rail: C.iron}); longBand(t, f, 0, 3.5, g.y(1.62), g.y(1.73), 0.08, C.stone);
    }};
  canalRow(b, source as unknown as RowSource, [house], {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
