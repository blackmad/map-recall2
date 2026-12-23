import type {BuildingTools} from './cultural-builders';
import {archSlab, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {lumps, stoopFront} from './canal-front-kit';
import {archMouth, canalRow, casings, onOnePlane, photoGrid, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-527-footprints.json';

/**
 * Herengracht 527, a front of pale sandstone in the French manner: a rusticated ground floor with a round-headed red door, four fluted Ionic pilasters
 * through two storeys, and a broad pediment over a toothed cornice. Places and heights off the boat of 22 January 2021
 * (TMX7316010203-001975_pano_0000_000590), raised 0.75 m to the pavement; the ground floor off the street car of February 2020.
 */
const C = {wall: 'sandstone', trim: 'stone', roof: 'slate', brick: 'brick', red: 'red', frame: 'frame', dark: 'dark', iron: 'gold', hard: 'concrete', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), X = {frame: C.dark, edge: 0.05, bar: 0.055};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
const tag = 'w01-193', g = photoGrid(0, 0.75), R = source.nativeRings;

export function buildHerengracht527(_w: number, _d: number, b: BuildingTools) {
  const A = line(R[0][4] as P2, R[0][9] as P2), L = A.L, m = L / 2, c = [m - 6.25, m - 3.35, m + 3.35, m + 6.25], w = 1.3, S = g.y(5.2), y: [number, number, number] = [g.y(11.95), g.y(12.95), g.y(13.3)], D = 0.85, sp = 4.15, r = 1.05;
  const wins = [...cells(c, w, [g.p(0.98, 4.2)], SASH(2, 2, {...X, bars: [2.35], rows: 1})), ...cells([c[0], c[1], m, c[2], c[3]], w, [g.p(6.05, 8.35), g.p(9.4, 11.2)], SASH(2, 3, X))];
  const house: CanalHouse = {k: 0, tag, at: A, wall: C.wall,
    wins: [...wins, ...cells(c, 1.15, [[0.35, 1.2]], SASH(2, 1, X))],
    shell: {ridge: 17.8, eaves: y[2] - 0.05, run: 4.2, hip: {left: 3.2, right: 3.2}, depth: 12}, cornice: {y, proj: 0.6, dentils: 0.42},
    extra: (t, f) => {
      casings(t, f, wins, C.trim, 0.14, 0.05); for (const yy of [6.05, 9.4]) sills(t, f, [c[0], c[1], c[2], c[3]], w + 0.2, [yy], C.trim); sills(t, f, [m], w + 0.2, [9.4], C.trim); sills(t, f, c, w + 0.2, [0.98], C.trim);
      // rusticated courses between the ground floor's openings
      for (let v = 1.75; v < S - 0.3; v += 0.42) for (const [a, z] of [[0, c[0] - 0.85], [c[0] + 0.85, c[1] - 0.85], [c[1] + 0.85, m - 1.4], [m + 1.4, c[2] - 0.85], [c[2] + 0.85, c[3] - 0.85], [c[3] + 0.85, L]]) longBand(t, f, a, z, v, v + 0.36, 0.045, C.wall);
      longBand(t, f, 0, m - 1.45, 1.35, 1.5, 0.12, C.trim); longBand(t, f, m + 1.45, L, 1.35, 1.5, 0.12, C.trim); longBand(t, f, m - 5.55, m + 5.55, S, S + 0.16, 0.2, C.trim); longBand(t, f, m - 5.6, m + 5.6, S + 0.16, S + 0.34, 0.36, C.trim);
      // the fluted pilasters on their pedestals, Ionic heads
      for (const x of [-4.75, -1.9, 1.9, 4.75]) {
        const s = m + x, y0 = g.y(6.05), y1 = y[0]; slab(t, f.f, s, S + 0.34, 1.05, y0 - S - 0.34, 0.16, C.wall, 0); slab(t, f.f, s, y0, 1.0, 0.24, 0.2, C.trim, 0); slab(t, f.f, s, y0 + 0.24, 0.8, y1 - y0 - 0.62, 0.12, C.wall, 0);
        for (let k = 0; k < 5; k++) slab(t, f.f, s - 0.32 + 0.16 * k, y0 + 0.34, 0.08, y1 - y0 - 0.85, 0.045, C.trim, 0.12); slab(t, f.f, s, y1 - 0.38, 0.86, 0.2, 0.18, C.trim, 0); slab(t, f.f, s, y1 - 0.18, 1.04, 0.18, 0.22, C.trim, 0); for (const e of [-1, 1]) lumps(t, f.f, s + e * 0.42, y1 - 0.36, 0.14, [[0, 0, 0.15, 1, 1, 0.6]], C.trim);
      }
      poly(t, f.f, m, y[2] - 0.02, [[5.3, 0], [0, 2.36], [-5.3, 0]], 0.7, C.wall, -0.5); for (const e of [-1, 1]) for (const [lo, hi, d] of [[0, 0.2, 0.42], [0.2, 0.36, 0.6]]) poly(t, f.f, m, y[2], ([[5.95 - 2.245 * (0.36 - lo), 0], [5.95 - 2.245 * (0.36 - hi), 0], [0, 2.65 - 0.36 * 1.095 + hi * 1.095], [0, 2.65 - 0.36 * 1.095 + lo * 1.095]] as P2[]).map(([x, v]): P2 => [e * x, v]), d + 0.55, C.trim, -0.55);
      for (const e of [-1, 1]) for (let k = 1; k < 13; k++) slab(t, f.f, m + e * (0.2 + k * 0.4), y[2] + 2.65 - (0.2 + k * 0.4) * 2.65 / 5.95 - 0.62, 0.17, 0.17, 0.4, C.trim, 0.2);
      for (const e of [-1, 1]) { const s = m + e * 2.6; slab(t, f.f, s, 15.6, 0.95, 3.7, 0.8, C.brick, -4.6); slab(t, f.f, s, 19.3, 1.2, 0.3, 1.05, C.dark, -4.72); }
      // the door under its fanlight
      archMouth(t, f, m, D, sp, r, {ring: C.trim, dark: C.glass}, {band: 0.28, out: 0.12}); slab(t, f.f, m, D, 2 * r - 0.14, sp - 0.25 - D, 0.08, C.red, 0); slab(t, f.f, m, sp - 0.25, 2 * r, 0.25, 0.11, C.red, 0); slab(t, f.f, m, D, 0.05, sp - 0.25 - D, 0.045, C.dark, 0.08);
      for (const e of [-1, 1]) for (const [v, h] of [[D + 0.2, 0.7], [D + 1.05, 1.15], [D + 2.4, 0.45]]) slab(t, f.f, m + e * 0.5, v, 0.68, h, 0.035, C.red, 0.08); for (let k = 1; k < 6; k++) { const a = Math.PI * k / 6; poly(t, f.f, m, sp, [[0.25 * Math.cos(a) - 0.02 * Math.sin(a), 0.25 * Math.sin(a) + 0.02 * Math.cos(a)], [0.25 * Math.cos(a) + 0.02 * Math.sin(a), 0.25 * Math.sin(a) - 0.02 * Math.cos(a)], [r * Math.cos(a) + 0.02 * Math.sin(a), r * Math.sin(a) - 0.02 * Math.cos(a)], [r * Math.cos(a) - 0.02 * Math.sin(a), r * Math.sin(a) + 0.02 * Math.cos(a)]], 0.04, C.red, 0.04); } archSlab(t, f.f, m, sp, 0.5, 0.25, 0.05, C.red, 0.04, 6);
      lumps(t, f.f, m, S - 0.22, 0.1, [[0, 0, 0.17, 0.9, 1.3, 0.7]], C.trim); stoopFront(t, f.f, {t: m, w: 2.9, top: D, depth: 0.7, n: 4, stone: C.hard, rail: C.iron});
      // the middle window: a hood on brackets, an iron balcony
      const H = g.y(9.0); slab(t, f.f, m, H, 2.5, 0.16, 0.36, C.trim, 0); slab(t, f.f, m, H + 0.16, 2.85, 0.12, 0.52, C.trim, 0); for (const e of [-1, 1]) slab(t, f.f, m + e * 1.1, H - 0.55, 0.18, 0.55, 0.26, C.trim, 0); windowRail(t, f, m, 2.8, S + 0.36, 0.95, C.iron, {out: 0.42, bars: 18});
      for (const x of [-2.0, 2.0]) { slab(t, f.f, m + x * 2.5, 2.9, 0.3, 0.6, 0.3, C.iron, 0.3); slab(t, f.f, m + x * 2.5, 2.75, 0.05, 0.05, 0.4, C.iron, 0); }
    }};
  canalRow(b, onOnePlane(source as unknown as RowSource, [{k: 0, at: A}]), [house], {stone: C.trim, frame: C.frame, dark: C.dark, roof: C.roof});
}
