import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {balustradeRun, lumps, stoop, urn} from './canal-front-kit';
import {volute} from './canal-gables';
import {canalRow, casings, onOnePlane, photoGrid, puiPosts, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-480-footprints.json';

/**
 * Herengracht 480, five bays of black brick under a white attic: small lights and brackets in the frieze, a balustrade between carved panels and a crest
 * with a vase, a sandstone door case whose window above stands between scrolls, and a double stoop. Places and heights off the boat of 22 January 2021
 * (TMX7316010203-001975_pano_0000_000581), raised 0.45 m to the pavement.
 */
const C = {wall: 'brick', stone: 'stone', sand: 'sandstone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), X = {frame: C.dark, edge: 0.05, bar: 0.06};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
const tag = 'w01-12', g = photoGrid(-0.3, 0.45), R = source.nativeRings;

export function buildHerengracht480(_w: number, _d: number, b: BuildingTools) {
  const A = line(R[0][0] as P2, R[0][5] as P2), L = A.L, m = 7.5, c = [1.72, 4.12, 10.88, 13.28], w = 1.3, y: [number, number, number] = [g.y(13.35), g.y(14.85), g.y(15.25)], T = g.y(16.2), P = g.y(2.3);
  const wins = [...cells(c, w, [g.p(2.95, 6.1)], SASH(2, 4, X)), ...cells(c, w, [g.p(7.6, 9.95)], SASH(2, 3, X)), ...cells([c[1], c[2]], w, [g.p(11.25, 12.55)], SASH(2, 1, X)), ...cells([c[0], c[3]], w, [g.p(11.15, 12.55)], SASH(2, 1, X)), at(m, 1.36, g.p(11.05, 12.55), SASH(2, 1, X))];
  const house: CanalHouse = {k: 0, tag, at: A, wall: C.wall, pui: [P, C.hard],
    wins: [...wins, at(m, 1.4, g.p(7.85, 10.1), SASH(2, 3, X)), at(m, 1.6, [2.62, 5.4], DOOR()), at(m, 1.6, [5.62, 6.5], SASH(3, 1, X)), ...cells(c, 1.3, [[0.5, 2.1]], SASH(2, 2, {edge: 0.1})), at(m, 1.6, [0.1, 2.2], DOOR())],
    shell: {ridge: 16.0, eaves: y[2] - 0.05, run: 2.5, depth: 12}, cornice: {y, proj: 0.62, consoles: [0.25, 3.0, 5.35, 9.65, 12.0, L - 0.25]},
    extra: (t, f) => {
      casings(t, f, wins, C.stone); sills(t, f, c, w + 0.1, [2.95, 7.6], C.stone); sills(t, f, [c[1], c[2]], w + 0.1, [11.25], C.stone); for (const s of [c[0], c[3]]) slab(t, f.f, s, g.y(10.7), w + 0.24, 0.44, 0.08, C.stone, 0);
      for (const s of [1.35, 2.1, 7.1, 7.9, 12.9, 13.65]) faceWindow(t, f, s, g.y(13.85), 0.6, 0.5, 0.05, {frame: C.stone, dark: C.glass});
      // the attic: dies, two runs of balusters, carved panels and the crest
      for (const [s0, s1] of [[0, 3.7], [5.1, 9.9], [11.7, L]]) { slab(t, f.f, (s0 + s1) / 2, y[2], s1 - s0, T - y[2], 0.3, C.stone, -0.35); slab(t, f.f, (s0 + s1) / 2, T - 0.02, s1 - s0 + 0.08, 0.13, 0.42, C.stone, -0.41); }
      for (const [s0, s1] of [[3.7, 5.1], [9.9, 11.7]]) balustradeRun(t, f.f, s0 + 0.03, s1 - 0.03, y[2], {h: T - y[2] + 0.06, col: C.stone, out: -0.33, depth: 0.24, pitch: 0.24, post: 0.05});
      for (const s of [0.4, 3.3, 5.5, 9.5, 12.1, L - 0.4]) slab(t, f.f, s, y[2] + 0.06, 0.5, T - y[2] - 0.1, 0.08, C.stone, -0.05);
      for (const s of [1.85, 13.0]) lumps(t, f.f, s, (y[2] + T) / 2, -0.05, [[0, 0, 0.26, 1.1, 1, 0.4], [-0.5, 0, 0.16, 1.7, 1, 0.5], [0.5, 0, 0.16, 1.7, 1, 0.5]], C.stone);
      poly(t, f.f, m, T, [[1.6, 0], [1.35, 0.1], [0.95, 0.12], [0.7, 0.3], [0.42, 0.42], [0.36, 0.95], [-0.36, 0.95], [-0.42, 0.42], [-0.7, 0.3], [-0.95, 0.12], [-1.35, 0.1], [-1.6, 0]], 0.32, C.stone, -0.36); for (const e of [-1, 1]) volute(t, f.f, m + e * 0.98, T + 0.22, 0.24, e as -1 | 1, C.stone, {out: -0.02, d: 0.1, back: 0.05});
      lumps(t, f.f, m, y[2] + 0.55, -0.05, [[0, 0, 0.34, 1, 1.2, 0.45], [-0.55, 0.1, 0.2, 1.5, 0.9, 0.5], [0.55, 0.1, 0.2, 1.5, 0.9, 0.5], [0, 0.7, 0.2, 0.9, 1.2, 0.5]], C.stone); urn(t, f.f, m, T + 0.93, 0.72, C.stone, -0.4, true);
      slab(t, f.f, 13.75, y[2], 0.75, 2.9, 0.8, C.wall, -2.4); slab(t, f.f, 13.75, y[2] + 2.9, 0.87, 0.14, 0.92, C.hard, -2.46);
      // the sandstone case: posts, entablature, a panel, and the window between its scrolls
      const E = g.y(6.3); puiPosts(t, f, [[m - 1.15, 0.52], [m + 1.15, 0.52]], 2.5, E, C.sand, 0.2); slab(t, f.f, m, E, 3.0, 0.32, 0.26, C.sand, 0); slab(t, f.f, m, E + 0.32, 3.25, 0.12, 0.4, C.sand, 0); slab(t, f.f, m, E + 0.44, 3.5, 0.13, 0.55, C.sand, 0); slab(t, f.f, m, E + 0.57, 3.0, g.y(7.72) - E - 0.57, 0.16, C.sand, 0); slab(t, f.f, m, g.y(7.72) - 0.02, 3.1, 0.12, 0.24, C.sand, 0);
      for (const e of [-1, 1]) { slab(t, f.f, m + e * 0.9, g.y(7.85), 0.36, 2.42, 0.12, C.sand, 0); poly(t, f.f, m + e * 1.07, g.y(7.82), ([[0, 0], [0.42, 0], [0.4, 0.3], [0.24, 0.5], [0.28, 0.85], [0.12, 1.15], [0, 1.2]] as P2[]).map(([x, v]): P2 => [e * x, v]), 0.1, C.sand, 0); } slab(t, f.f, m, g.y(10.27), 2.3, 0.4, 0.14, C.sand, 0); slab(t, f.f, m, g.y(10.67), 2.5, 0.12, 0.24, C.sand, 0);
      longBand(t, f, 0, m - 1.75, P, P + 0.1, 0.1, C.hard); longBand(t, f, m + 1.75, L, P, P + 0.1, 0.1, C.hard); slab(t, f.f, 9.55, 3.65, 0.5, 0.7, 0.05, C.iron, 0);
      stoop(t, f.f, {t0: m - 1.7, t1: m + 1.7, top: 2.5, depth: 1.3, flights: [{t: m - 1.7, dir: -1, n: 9}, {t: m + 1.7, dir: 1, n: 9}], stone: C.hard, rail: C.iron});
    }};
  canalRow(b, onOnePlane(source as unknown as RowSource, [{k: 0, at: A}]), [house], {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
