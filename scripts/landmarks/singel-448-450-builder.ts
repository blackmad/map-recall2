import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {along, cells, faceWindow, line} from './canal-monument-row-kit';
import {stoop} from './canal-front-kit';
import {gableSeat} from './canal-gables';
import {canalRow, paneKinds, type CanalHouse, type RowSource} from './canal-house';
import source from './singel-448-450-footprints.json';

/**
 * Singel 450 and 448, seen from the canal left to right: the crowstep gable of 1642 beside the hidden church, whose left third (the arched door to the
 * church passage) belongs to the church's outline and is drawn by the `singelkerk` model, so this one starts at the party line and carries the steps on at
 * the same heights; and the dark presbytery of the Krijtberg with its arched windows under a wide white lijst. Places and heights off the car across the
 * water of 13 March 2023 (TMX7316010203-002996_pano_0008_000023); doors, stoop and mouldings off the street cars of 2018, 2021 and 2023.
 */
const C = {brick: 'brick', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', wood: 'red', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, FINE = {edge: 0.09, bar: 0.035};
type P2 = [number, number];
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-50';
/** a flat relieving arch of brick laid on end, its white key and skewbacks */
const relief = (t: BuildingTools, f: FR, s: number, w: number, y: number) => {
  const n = 8, r = w / 2, h = 0.42, out: P2[] = Array.from({length: n + 1}, (_, i): P2 => { const x = r - w * i / n; return [x, h * (1 - (x / r) ** 2)]; });
  poly(t, f.f, s, y, [...out, [-r, -0.16], ...out.slice(1, -1).reverse().map(([x, v]): P2 => [x, v - 0.2]), [r, -0.16]], 0.05, C.hard, 0); slab(t, f.f, s, y + 0.18, 0.2, 0.36, 0.09, C.stone, 0); for (const e of [-1, 1]) slab(t, f.f, s + e * (r + 0.12), y - 0.2, 0.24, 0.34, 0.07, C.stone, 0);
};

export function buildSingel448450(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 450
    const A = line([12.829, 2.046], [9.684, -1.604]), L = A.L, m = 1.2, foot = 12.3, D = 0.68, big = 2.72, c2 = 1.15, c3 = 3.08;
    const steps: P2[] = [[3.6, 13.1], [2.9, 13.9], [2.3, 14.7], [1.83, 15.5], [1.4, 16.4], [0.62, 17.1]];
    houses.push({k: 1, tag, at: A, wall: C.brick, pui: [1.95, C.hard],
      wins: [at(D, 0.98, [1.42, 3.8], DOOR()), at(D, 1.05, [4.2, 6.0], SASH(3, 4, FINE)), at(big, 1.9, [2.35, 6.0], SASH(5, 7, FINE)), ...cells([c2, c3], 1.28, [[7.42, 9.5]], SASH(4, 5, FINE)), at(c2, 1.12, [9.95, 12.0], SASH(4, 4, FINE)), at(2.82, 0.62, [10.92, 12.1], SASH(2, 3, FINE)), at(2.05, 0.6, [0.55, 1.75], SASH(3, 1, DF)), at(3.35, 1.3, [0.15, 1.78], SASH(4, 3, DF))],
      shell: {ridge: 16.0, eaves: 13.0, depth: 15.8, across: true, acrossOnFront: true, steps: [gableSeat(along(A, -0.3), along(A, L + 0.3), foot)]},
      extra: (t, f) => {
        // the gable from the party line on: its left half is cut off where the church's own strip begins
        const right = steps.flatMap(([w, y], i): P2[] => [[Math.min(m + w, L - 0.02), i ? steps[i - 1][1] : foot], [Math.min(m + w, L - 0.02), y]]), left = steps.slice(4).reverse().flatMap(([w, y], i): P2[] => [[Math.max(0.02, m - w), y], [Math.max(0.02, m - w), i ? foot : steps[4][1]]]);
        poly(t, f.f, 0, 0, [...right, ...left], 0.45, C.brick, -0.45); const cap = (a: number, z: number, y: number) => slab(t, f.f, (a + z) / 2, y, z - a, 0.13, 0.58, C.stone, -0.51);
        steps.forEach(([w, y], i) => { const next = steps[i + 1]?.[0]; if (next === undefined) return cap(m - w - 0.06, m + w + 0.06, y); cap(m + next - 0.0, Math.min(L, m + w + 0.06), y); if (m - next > 0.05) cap(Math.max(0.02, m - w), m - next, y); });
        faceWindow(t, f, m, 12.68, 1.05, 1.35, 0, {frame: C.stone, dark: C.glass}); for (const x of [-0.26, 0, 0.26]) slab(t, f.f, m + x, 12.76, x ? 0.03 : 0.1, 1.35, 0.04, C.frame, 0.1); for (const y of [13.1, 13.43, 13.76]) slab(t, f.f, m, y, 1.04, 0.03, 0.035, C.frame, 0.1); drawHoistBeam(t, f, m, 14.75, {c: C.stone, hookC: C.dark, reach: 0.8, out: 0.05, hook: {}});
        slab(t, f.f, m - 0.03, 12.1, 1.42, 0.5, 0.07, C.stone, 0); for (let k = 0; k < 8; k++) slab(t, f.f, m - 0.45 + k * 0.12, 12.25, k === 4 ? 0.02 : 0.06, 0.16, 0.012, C.dark, 0.07); slab(t, f.f, c2, 9.62, 1.4, 0.26, 0.1, C.stone, 0); relief(t, f, c3, 1.45, 9.75); relief(t, f, 2.82, 0.95, 12.42);
        for (const [y, spans] of [[12.12, [[3.3, L]]], [10.6, [[1.85, 2.4], [3.25, L]]], [8.5, [[0, 0.44], [1.86, 2.38], [3.78, L]]], [13.55, [[1.95, 4.05]]], [15.05, [[0.0, 0.5], [1.9, 3.0]]]] as [number, P2[]][]) for (const [a, z] of spans) longBand(t, f, a, z, y, y + 0.18, 0.05, C.stone);
        longBand(t, f, 0, L, 7.12, 7.36, 0.12, C.stone); for (const s of [0.16, 2.12, 4.25]) slab(t, f.f, s, 6.6, 0.42, 0.52, 0.09, C.stone, 0); longBand(t, f, 0, L, 6.05, 6.32, 0.1, C.stone); longBand(t, f, 0, L, 6.32, 6.48, 0.24, C.stone); longBand(t, f, 0, L, 6.48, 6.6, 0.34, C.stone);
        for (const s of [0.06, 1.35, 1.62, 3.84]) slab(t, f.f, s, 1.95, 0.2, 4.1, 0.09, C.frame, 0); slab(t, f.f, D, 3.84, 1.1, 0.32, 0.09, C.frame, 0); slab(t, f.f, D, 4.02, 1.3, 0.1, 0.16, C.frame, 0.09); slab(t, f.f, big, 2.12, 2.2, 0.2, 0.2, C.frame, 0); for (const s of [3.95, 0.33]) slab(t, f.f, s, 10.9, 0.04, 0.5, 0.05, C.iron, 0);
        stoop(t, f.f, {t0: 0.03, t1: 1.45, top: 1.32, depth: 1.2, flights: [{t: 1.45, dir: 1, n: 6}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 448
    const L = 12.5, c = [1.95, 6.27, 10.6], M = c[1], y: [number, number, number] = [13.5, 14.95, 15.6];
    houses.push({k: 0, tag, at: line([9.645, -1.57], [1.584, -11.171]), wall: C.brick, pui: [4.8, C.hard],
      wins: [...cells([c[0], c[2]], 2.05, [[1.1, 4.1]], SASH(4, 5, {edge: 0.13, bar: 0.05, depth: 0.13})), at(M, 2.05, [0.35, 3.4], {...DOOR(), cols: 2, back: C.wood}), at(M, 2.05, [3.52, 4.12], SASH(1, 1, {edge: 0.08, depth: 0.13})), ...c.map(s => at(s, 2.05, [5.4, 8.9], SASH(4, 5, {edge: 0.14, bar: 0.055}), {head: {spring: 7.88, segmental: true}})), ...cells(c, 2.05, [[10.0, 12.65]], SASH(4, 4, {edge: 0.14, bar: 0.055}))],
      shell: {ridge: 19.6, eaves: 15.55, run: 6, depth: 13.6}, cornice: {y, proj: 0.6},
      extra: (t, f) => {
        const cuts: P2[] = [[0.02, c[0] - 1.1], [c[0] + 1.1, M - 1.15], [M + 1.15, c[2] - 1.1], [c[2] + 1.1, L - 0.02]]; for (let k = 0; k < 9; k++) for (const [a, z] of cuts) longBand(t, f, a, z, 0.85 + k * 0.385, 0.85 + k * 0.385 + 0.34, 0.05, C.hard);
        longBand(t, f, 0, M - 1.2, 0.05, 0.8, 0.12, C.hard); longBand(t, f, M + 1.2, L, 0.05, 0.8, 0.12, C.hard); for (const s of c) for (const k of [-3, -2, -1, 0, 1, 2, 3]) slab(t, f.f, s + k * 0.33, 4.2, 0.26, k ? 0.5 : 0.62, k ? 0.06 : 0.12, C.hard, 0);
        longBand(t, f, 0, L, 4.82, 4.98, 0.2, C.hard); longBand(t, f, 0, L, 4.98, 5.12, 0.34, C.hard); slab(t, f.f, M, 0.02, 2.5, 0.3, 0.4, C.hard, 0); for (const e of [-1, 1]) slab(t, f.f, M + e * 1.1, 0.35, 0.16, 3.8, 0.1, C.frame, 0); slab(t, f.f, M, 4.12, 2.4, 0.14, 0.12, C.frame, 0); ringSlab(t, f.f, M, 3.82, 0.18, 0.25, 0.05, C.stone, -0.1, 18);
        for (const s of [4.12, 8.43]) { slab(t, f.f, s, 5.12, 1.2, 0.75, 0.16, C.hard, 0); slab(t, f.f, s, 5.87, 1.32, 0.14, 0.26, C.hard, 0); slab(t, f.f, s, 6.01, 0.98, 0.2, 0.18, C.hard, 0); slab(t, f.f, s, 6.21, 0.8, 6.9, 0.1, C.hard, 0); for (const e of [-1, 1]) slab(t, f.f, s + e * 0.34, 6.21, 0.1, 6.9, 0.05, C.hard, 0.1); slab(t, f.f, s, 13.11, 1.0, 0.14, 0.2, C.hard, 0); slab(t, f.f, s, 13.25, 1.1, 0.2, 0.26, C.hard, 0); }
        for (const s of c) { slab(t, f.f, s, 5.2, 2.3, 0.16, 0.18, C.stone, 0); slab(t, f.f, s, 9.82, 2.4, 0.15, 0.22, C.hard, 0); for (const e of [-1, 1]) slab(t, f.f, s + e * 0.98, 9.52, 0.16, 0.3, 0.16, C.hard, 0); const r = 1.08, arc = (q: number): P2[] => Array.from({length: 13}, (_, i): P2 => [q * Math.cos(Math.PI * i / 12), q * Math.sin(Math.PI * i / 12)]); poly(t, f.f, s, 7.88, [...arc(r + 0.05), ...arc(r - 0.06).reverse()], 0.07, C.frame, 0); }
        for (let k = 0; k < 8; k++) slab(t, f.f, 0.9 + k * 1.53, 14.0, 0.09, 0.85, 0.05, C.stone, 0.06); longBand(t, f, 0, L, 15.6, 15.72, 0.3, C.hard); slab(t, f.f, 0.36, 15.6, 0.7, 1.4, 0.9, C.brick, -2.4);
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
