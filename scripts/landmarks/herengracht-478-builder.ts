import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {balustradeRun, lumps} from './canal-front-kit';
import {canalRow, photoGrid, plainFronts, weldCorners, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-478-footprints.json';

/**
 * Herengracht 478: five bays of brown brick over a rusticated stone ground floor with an arched door and barred windows, a dentilled cornice, and an attic with a
 * balustrade between two statues. Read off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_000579), raised 0.35 m and spread to the map's
 * front; the ground floor off the street car of May 2018.
 */
const C = {brick: 'bronze', stone: 'stone', sand: 'ochre', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.08};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const g = photoGrid(0, 0.35), Y = g.y, tag = 'w01-13', A = line([13.64, -11.14], [-0.91, -14.4]), raw = plainFronts(weldCorners(source as unknown as RowSource, 0.09), [{k: 0, at: A}], 0.5);

export function buildHerengracht478(_w: number, _d: number, b: BuildingTools) {
  const L = A.L, m = L / 2, c = [1.95, 4.7, m, L - 4.7, L - 1.95], sides = [c[0], c[1], c[3], c[4]], w = 1.36, y: [number, number, number] = [Y(13.0), Y(13.75), Y(14.15)], rows = [g.p(4.5, 7.75), g.p(9.4, 12.2)];
  const house: CanalHouse = {k: 0, tag, at: A, wall: C.brick, pui: [4.2, C.hard],
    wins: [...cells(c, w, [rows[0]], SASH(2, 1, {...DF, bar: 0.08, bars: [2.35]})), ...cells(c, w, [rows[1]], SASH(2, 1, {...DF, bar: 0.08, bars: [1.9]})), ...cells(sides, 1.34, [[0.95, 3.5]], SASH(8, 1, {...DF, bar: 0.035, bars: [1.75]})), at(m, 1.6, [0.2, 3.5], {...DOOR(), cols: 2, bars: [2.65]}, {head: {spring: 2.72}}), ...cells(sides, 1.34, [g.p(14.42, 15.2)], SASH(2, 1, DF))],
    shell: {ridge: 19.2, eaves: Y(15.65), run: 5, depth: 12}, cornice: {y, proj: 0.6, dentils: 0.4, colour: C.sand},
    extra: (t, f) => {
      // rusticated stone: courses cut round the openings, wedges over them
      for (let v = 0.6; v < 4.0; v += 0.42) { let s = 0; for (const [a, z] of [...c.map((x, i): P2 => (i === 2 ? (v < 3.75 ? [x - 1.05, x + 1.05] : [x, x]) : v > 0.85 && v < 3.6 ? [x - 0.72, x + 0.72] : [x, x])), [L, L] as P2]) { if (a - s > 0.1) longBand(t, f, s, a, v, v + 0.34, 0.06, C.hard); s = z; } }
      for (const s of sides) for (let k = -2; k <= 2; k++) poly(t, f.f, s, 3.56, [[k * 0.26 - 0.12, 0], [k * 0.26 + 0.12, 0], [k * 0.36 + 0.15, 0.5], [k * 0.36 - 0.15, 0.5]], 0.11, C.hard, 0); for (let k = 1; k < 10; k++) { const a = Math.PI * k / 10, p = (r: number, d: number): P2 => [r * Math.cos(a + d), r * Math.sin(a + d)]; poly(t, f.f, m, 2.72, [p(0.84, -0.13), p(1.24, -0.12), p(1.24, 0.12), p(0.84, 0.13)], 0.12, C.hard, 0); }
      longBand(t, f, 0, L, 4.12, 4.34, 0.24, C.sand); longBand(t, f, 0, L, 0, 0.55, 0.1, C.hard); for (const s of c) { slab(t, f.f, s, 4.34, 1.7, 0.44, 0.16, C.sand, 0); slab(t, f.f, s, 4.76, 1.86, 0.1, 0.24, C.sand, 0); slab(t, f.f, s, Y(9.05), 1.4, 0.32, 0.1, C.sand, 0); slab(t, f.f, s, Y(9.28), 1.7, 0.12, 0.2, C.sand, 0); for (const e of [-1, 1]) slab(t, f.f, s + e * 0.7, Y(8.75), 0.2, 0.52, 0.12, C.sand, 0); }
      for (const s of sides) { windowRail(t, f, s, 1.4, 1.0, 0.55, C.iron, {out: 0.2}); } for (const e of [-1, 1]) { slab(t, f.f, m + e * 0.38, 0.25, 0.7, 2.4, 0.05, C.door, -0.12); slab(t, f.f, m + e * 0.38, 1.2, 0.45, 1.2, 0.05, C.iron, -0.07); slab(t, f.f, m + e * 1.7, 3.15, 0.3, 0.6, 0.3, C.iron, 0.3); slab(t, f.f, m + e * 1.7, 3.0, 0.06, 0.16, 0.45, C.iron, 0); }
      // the attic: white cases, the balustrade under a low point, a statue on each pier
      for (const s of sides) { for (const e of [-1, 1]) slab(t, f.f, s + e * 0.78, y[2], 0.2, 1.2, 0.09, C.sand, 0); slab(t, f.f, s, Y(15.22), 1.9, 0.18, 0.18, C.sand, 0); } longBand(t, f, m - 1.75, m + 1.75, y[2], Y(15.6), 0.05, C.iron); for (const e of [-1, 1]) slab(t, f.f, m + e * 1.4, y[2], 0.68, 1.62, 0.3, C.sand, 0); balustradeRun(t, f.f, m - 1.08, m + 1.08, y[2], {open: true, h: 1.45, col: C.sand, out: 0.07, depth: 0.2, pitch: 0.36, post: 0.16}); longBand(t, f, m - 1.8, m + 1.8, Y(15.6), Y(15.78), 0.36, C.sand); poly(t, f.f, m, Y(15.78), [[1.1, 0], [0, 0.34], [-1.1, 0]], 0.3, C.sand, 0); longBand(t, f, 0, L, Y(15.55), Y(15.68), 0.14, C.sand);
      for (const s of [(c[0] + c[1]) / 2, (c[3] + c[4]) / 2]) { slab(t, f.f, s, y[2], 0.7, 1.75, 0.4, C.sand, 0); slab(t, f.f, s, y[2] + 1.75, 0.86, 0.12, 0.5, C.sand, 0); lumps(t, f.f, s, y[2] + 1.87, 0.12, [[0, 0.42, 0.24, 0.85, 1.9, 0.75], [0, 0.95, 0.22, 1, 1.35, 0.75], [0, 1.42, 0.13, 0.9, 1.15, 0.95], [-0.22, 0.95, 0.09, 0.8, 2.4, 0.9], [0.24, 1.0, 0.09, 1.3, 1.6, 0.9]], C.sand); }
      for (const s of [2.6, L - 0.3]) slab(t, f.f, s, Y(15.6), 0.75, 2.3, 0.7, C.brick, -2.2);
    }};
  canalRow(b, raw, [house], {stone: C.sand, frame: C.frame, dark: C.dark, roof: C.tile});
}
