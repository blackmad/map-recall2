import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {festoon, lumps, stoop} from './canal-front-kit';
import {volute} from './canal-gables';
import {canalRow, photoGrid, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-596-footprints.json';

/**
 * Keizersgracht 596, the corner of the Nieuwe Spiegelstraat: a broad blue-black house, three bays to the canal round a white stone doorcase that climbs
 * through the first floor to a shell, a high white lijst and attic round the corner, and four round windows one above the other on the street side. Canal
 * front off the car of December 2022 across the water, raised 0.68 m to the pavement, and the street car of March 2023; side off the car of April 2020.
 */
const C = {black: 'brick', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), E = {edge: 0.1}, S = {edge: 0.1, bar: 0.04};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const g = photoGrid(0, 0.68), R = source.nativeRings, ROWS: P2[] = [[2.15, 4.92], [5.95, 8.12], [9.1, 10.58]];
const Y: [number, number, number] = [g.y(10.35), g.y(11.1), g.y(11.5)], TOP = g.y(12.5);
const attic = (t: BuildingTools, f: FR, piers: P2[], t0 = 0, t1 = f.len) => {
  longBand(t, f, t0, t1, Y[2], TOP, 0.1, C.stone); longBand(t, f, t0, t1, TOP, TOP + 0.12, 0.26, C.stone); longBand(t, f, t0, t1, Y[2], Y[2] + 0.1, 0.18, C.stone); for (const [s, w] of piers) { slab(t, f.f, s, Y[2] + 0.1, w, TOP - Y[2] - 0.1, 0.17, C.stone, 0); slab(t, f.f, s, Y[0] + 0.2, 0.2, Y[1] - Y[0] - 0.2, 0.26, C.stone, 0); }
};
const trim = (t: BuildingTools, f: FR, c: number[], w: number) => { for (const s of c) for (const [a] of ROWS) slab(t, f.f, s, a - 0.13, w + 0.14, 0.12, 0.14, C.hard, 0); longBand(t, f, 0, f.len, 0, 0.18, 0.08, C.hard); };

export function buildKeizersgracht596(_w: number, _d: number, b: BuildingTools) {
  const F = line(R[0][0] as P2, R[0][6] as P2), Q = line(R[0][6] as P2, R[0][9] as P2), c = [2.72, 11.5], w = 1.6, D = 7.05, L = F.L;
  const canal: CanalHouse = {k: 0, tag: 'w01-00', at: F, wall: C.black,
    wins: [...cells(c, w, ROWS.slice(0, 2), SASH(4, 6, S)), ...cells([...c, D], w, [ROWS[2]], SASH(4, 4, S)), at(D, 1.5, [6.12, 8.1], SASH(4, 5, S)), at(D, 1.42, [1.42, 3.92], DOOR()), at(D, 1.42, [4.08, 4.95], SASH(1, 1, {frame: C.dark, edge: 0.07})), ...cells(c, w, [[0.3, 1.1]], SASH(4, 1, S))],
    shell: {ridge: 14.0, eaves: TOP + 0.08, run: 3, depth: 11}, cornice: {y: Y, proj: 0.62},
    extra: (t, f) => {
      attic(t, f, [[0.3, 0.5], [2.7, 0.4], [5.1, 0.5], [9.0, 0.5], [11.5, 0.4], [L - 0.3, 0.5]]); trim(t, f, c, w); for (const s of [0.35, 4.9, 9.2, 13.7]) for (const h of [5.2, 8.45]) slab(t, f.f, s, h, 0.05, 0.5, 0.05, C.dark, 0);
      // the doorcase: pilasters, a carved panel, the window above between scrolls, a shell on top
      for (const e of [-1, 1]) { slab(t, f.f, D + e * 1.0, 1.42, 0.46, 3.75, 0.2, C.stone, 0); slab(t, f.f, D + e * 1.02, 4.85, 0.34, 0.42, 0.32, C.stone, 0); poly(t, f.f, D, 6.16, ([[0.8, 0], [1.32, 0], [1.24, 0.18], [1.12, 0.5], [1.06, 1.0], [1.06, 2.05], [0.8, 2.05]] as P2[]).map(([x, v]): P2 => [e * x, v]), 0.2, C.stone, 0); volute(t, f.f, D + e * 1.12, 6.36, 0.16, e as -1 | 1, C.stone, {out: 0.2, d: 0.08, back: 0.05}); for (const [q, v] of [[0.46, 0.0], [0.24, 0.02]]) lumps(t, f.f, D + e * q, 5.86 + v, 0.24, [[0, 0, 0.12, 1.2, 0.8, 0.5]], C.stone); }
      slab(t, f.f, D, 4.98, 1.52, 0.2, 0.12, C.stone, 0); slab(t, f.f, D, 5.2, 2.5, 0.28, 0.24, C.stone, 0); slab(t, f.f, D, 5.48, 2.85, 0.14, 0.44, C.stone, 0); slab(t, f.f, D, 5.62, 2.4, 0.42, 0.22, C.stone, 0); slab(t, f.f, D, 6.0, 2.62, 0.12, 0.34, C.stone, 0); slab(t, f.f, D, 8.2, 2.4, 0.18, 0.34, C.stone, 0);
      poly(t, f.f, D, 8.38, Array.from({length: 13}, (_, i): P2 => [0.88 * Math.cos(Math.PI * i / 12), 0.52 * Math.sin(Math.PI * i / 12)]), 0.26, C.stone, 0); for (let i = 1; i < 8; i++) { const a = Math.PI * i / 8; poly(t, f.f, D, 8.4, [[0.02, 0.02], [0.74 * Math.cos(a - 0.12), 0.42 * Math.sin(a - 0.12)], [0.74 * Math.cos(a + 0.12), 0.42 * Math.sin(a + 0.12)]], 0.06, C.stone, 0.26); } festoon(t, f.f, D - 0.6, D + 0.6, 5.42, 0.08, C.stone, 0.24);
      ringSlab(t, f.f, D, 4.5, 0.24, 0.29, 0.04, C.stone, -0.12, 18); for (const e of [-1, 1]) slab(t, f.f, D + e * 0.45, 4.48, 0.34, 0.05, 0.04, C.stone, -0.12); slab(t, f.f, D, 1.46, 0.04, 2.4, 0.04, C.iron, -0.12);
      for (const e of [-1, 1]) { slab(t, f.f, D + e * 1.85, 4.55, 0.06, 0.5, 0.3, C.iron, 0); slab(t, f.f, D + e * 1.85, 4.95, 0.32, 0.6, 0.32, C.iron, 0.22); slab(t, f.f, D + e * 1.85, 5.55, 0.2, 0.18, 0.2, C.iron, 0.28); }
      stoop(t, f.f, {t0: D - 1.45, t1: D + 1.45, top: 1.3, depth: 1.25, flights: [{t: D - 1.45, dir: -1, n: 5}, {t: D + 1.45, dir: 1, n: 5}], stone: C.hard, rail: C.iron}); slab(t, f.f, 1.5, TOP + 0.05, 0.95, 2.6, 0.7, C.hard, -3.6); slab(t, f.f, 1.5, TOP + 2.65, 1.1, 0.12, 0.85, C.hard, -3.68);
    }};
  const q = [2.02, 4.58], street: CanalHouse = {k: 0, tag: 'w02-00', at: Q, wall: C.black, shell: null,
    wins: [...cells(q, 1.45, ROWS.slice(0, 2), SASH(4, 6, S)), ...cells(q, 1.45, [ROWS[2]], SASH(4, 4, S)), ...cells(q, 1.45, [[0.3, 1.25]], SASH(4, 1, S)), at(6.75, 0.95, [0.12, 1.3], DOOR())],
    cornice: {y: Y, proj: 0.62},
    extra: (t, f) => { attic(t, f, [[0.3, 0.5], [2.9, 0.4], [5.6, 0.4], [Q.L - 0.3, 0.5]]); trim(t, f, q, 1.45); for (const h of [2.92, 5.2, 7.52, 9.78]) { ringSlab(t, f.f, 6.75, h, 0.4, 0.64, 0.1, C.stone, 0, 24); poly(t, f.f, 6.75, h, Array.from({length: 20}, (_, i): P2 => [0.38 * Math.cos(Math.PI * i / 10), 0.38 * Math.sin(Math.PI * i / 10)]), 0.04, C.glass, 0.0); for (const e of [-1, 1]) poly(t, f.f, 6.75, h, [[-0.27 - 0.014, -e * 0.27], [-0.27 + 0.014, -e * 0.27], [0.27 + 0.014, e * 0.27], [0.27 - 0.014, e * 0.27]] as P2[], 0.03, C.stone, 0.04 + (e > 0 ? 0 : 0.004)); } }};
  canalRow(b, source as unknown as RowSource, [canal, street], {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
