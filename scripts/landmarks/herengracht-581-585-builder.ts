import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {anchors, canalRow, doorSteps, dome, leafDoor, lidDormer, plainFronts, rowParts, weldCorners, windowRail, type CanalHouse, type RowSource} from './canal-house';
import {mansardRoof} from './pavilion-kit';
import {lumps} from './canal-front-kit';
import source from './herengracht-581-585-footprints.json';

/**
 * Herengracht 581 to 585: a double house of the 18th century, two carved garlands hanging down its whole front between tall windows, a stoop and a curved
 * dormer; a black house two windows wide under a white attic with an arched light in a shell ring; and a tall narrow house over a white shop front, its slate
 * mansard with a pedimented dormer. Off the car across the canal of March 2023 (42 m, lowered 0.15 m) and the boats of 22 January 2021
 * (TMX7316010203-001975_pano_0000_000619 and 000028).
 */
const C = {warm: 'pink', black: 'greyBrick', brown: 'brick', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', sand: 'ochre'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), S = {edge: 0.1, bar: 0.045}, DF = {frame: C.iron, edge: 0.07, bar: 0.045};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-1', A: P2 = [-1.08, 15.08], B: P2 = [8.2, 12.17], D: P2 = [11.8, 11.15], E: P2 = [15.31, 10.09];
const N581 = line(A, B), N583 = line(B, D), N585 = line(D, E);
const raw = plainFronts(weldCorners(source as unknown as RowSource, 0.09), [{k: 0, at: N581}, {k: 1, at: N583}, {k: 2, at: N585}], 0.4);

export function buildHerengracht581585(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill, cased} = rowParts(y => y, C);
  { // ---- 581: garlands between tall windows
    const F = N581, L = F.L, c = [4.0, 7.75], w = 1.62, dr = 0.95, lo: P2 = [2.95, 6.25], hi: P2 = [7.45, 10.5], y: [number, number, number] = [11.15, 11.6, 11.95];
    const tall = (r: P2) => SASH(1, 1, {...DF, bars: [(r[1] - r[0]) * 0.6]});
    houses.push({k: 0, tag, at: F, wall: C.warm, pui: [2.7, C.hard],
      wins: [...cells(c, w, [lo], tall(lo)), ...cells(c, w, [hi], tall(hi)), at(dr, 1.12, hi, tall(hi)), at(dr, 1.12, [2.2, 4.6], DOOR()), at(dr, 1.12, [4.72, 6.25], SASH(1, 1, DF)), ...cells(c, w, [[0.75, 2.05]], SASH(1, 1, {...DF, bars: [0.7]})), at(0.62, 0.95, [0.1, 1.55], DOOR())],
      shell: {ridge: 14.8, eaves: y[2] - 0.05, run: 3.6, depth: 11.5, rear: 11.5}, cornice: {y, proj: 0.55, consoles: Array.from({length: 23}, (_, k) => 0.16 + k * (L - 0.32) / 22)},
      extra: (t, f) => {
        for (const r of [lo, hi]) { cased(t, f, c, w, [r]); for (const s of c) slab(t, f.f, s, r[1], w + 0.24, 0.1, 0.07, C.stone, 0); } cased(t, f, [dr], 1.12, [hi, [2.2, 6.25]]); for (const v of [6.25, 10.5]) slab(t, f.f, dr, v, 1.36, 0.1, 0.07, C.stone, 0); sill(t, f, c, w, [lo[0], hi[0]], C.hard); sill(t, f, [dr], 1.12, [hi[0]], C.hard); longBand(t, f, 1.8, L, 2.52, 2.74, 0.1, C.hard); longBand(t, f, 1.8, 3.0, 2.2, 2.3, 0.06, C.hard); longBand(t, f, 5.0, 6.75, 2.2, 2.3, 0.06, C.hard);
        // the garlands: a knot of leaves and fruit every hand's breadth, a bow at the top, a tassel below
        for (const s of [2.4, 5.6]) { slab(t, f.f, s, 3.0, 0.07, 7.5, 0.06, C.stone, 0); for (let k = 0; k < 17; k++) lumps(t, f.f, s + (k % 2 ? 0.05 : -0.05), 3.15 + k * 0.44, 0.03, [[0, 0, k % 4 === 1 ? 0.15 : 0.11, 1.05, 1.35, 0.8]], C.stone); for (const e of [-1, 1]) poly(t, f.f, s, 10.3, ([[0, 0], [0.2, 0.06], [0.22, 0.26], [0, 0.12]] as P2[]).map(([x, v]): P2 => [e * x, v]), 0.07, C.stone, 0); }
        leafDoor(t, f, dr, 1.12, [2.2, 4.55], C.door, 0.2); for (const e of [-1, 1]) poly(t, f.f, dr, 5.48, ([[-0.42, -0.6], [-0.36, -0.62], [0.42, 0.6], [0.36, 0.62]] as P2[]).map(([x, v]): P2 => [e * x, v]), 0.03, C.sand, -0.06); poly(t, f.f, dr, 5.48, Array.from({length: 10}, (_, k): P2 => [0.17 * Math.cos(Math.PI * k / 5), 0.17 * Math.sin(Math.PI * k / 5)]), 0.06, C.sand, -0.06); doorSteps(t, f, dr + 0.1, 1.15, 2.1, 1, C); slab(t, f.f, dr, 2.0, 1.9, 0.14, 0.1, C.hard, 0);
        for (const s of [1.78, 8.95]) { slab(t, f.f, s, 4.25, 0.05, 0.8, 0.08, C.iron, 0); slab(t, f.f, s, 4.75, 0.26, 0.5, 0.26, C.iron, 0.16); slab(t, f.f, s, 5.25, 0.14, 0.14, 0.14, C.iron, 0.22); } slab(t, f.f, 6.15, 2.8, 0.09, 8.3, 0.09, C.iron, 0);
        lidDormer(t, f, 4.2, 11.93, 1.75, 1.55, {stone: C.stone, fill: C.glass, dark: C.dark}, {out: -0.02, back: 2.4, rise: 0.4, foot: 0.42, bars: [4, 3], beam: 0.9}); for (const s of [1.4, 6.8]) slab(t, f.f, s, 12.35, 1.2, 0.4, 0.4, C.hard, -0.85); for (const [s, h] of [[0.6, 0.7], [L - 0.45, 1.1]]) slab(t, f.f, s, 14.3, 0.6, h, 0.6, C.warm, -3.9);
      }});
  }
  { // ---- 583: black, a white attic with an arched light
    const F = N583, L = F.L, c = [0.92, 2.62], w = 1.18, m = L / 2, y: [number, number, number] = [11.35, 11.7, 12.0], rows: P2[] = [[2.9, 4.95], [5.95, 8.05], [9.05, 10.65]];
    houses.push({k: 1, tag, at: F, wall: C.black, pui: [2.7, C.stone],
      wins: [...rows.flatMap(r => c.map(s => at(s, w, r, SASH(2, 1, {...S, bars: [(r[1] - r[0]) * 0.68]}), {head: {spring: r[1] - 0.14, segmental: true}}))), at(c[0], 1.05, [0.15, 2.0], {...DOOR(), cols: 2}, {head: {spring: 1.84, segmental: true}}), at(c[1], 1.1, [0.55, 1.95], SASH(2, 1, {...S, bars: [0.95]}), {head: {spring: 1.82, segmental: true}})],
      shell: {ridge: 14.7, eaves: 13.6, run: 2.4, depth: 10.8}, 
      extra: (t, f) => {
        for (const r of rows) sill(t, f, c, w, [r[0]]); longBand(t, f, 0, L, 2.62, 2.8, 0.1, C.stone); anchors(t, f, [0.2, m, L - 0.2].flatMap(s => [5.45, 8.5, 10.95].map((v): P2 => [s, v])), C.iron);
        longBand(t, f, 0.02, L - 0.02, 11.35, 13.65, 0.12, C.stone); longBand(t, f, 0, L, 11.28, 11.4, 0.24, C.stone); longBand(t, f, 0, L, 13.65, 13.86, 0.34, C.stone); for (const s of [0.17, L - 0.17]) lumps(t, f.f, s, 11.18, 0.2, [[0, 0, 0.15, 1, 1, 1]], C.stone);
        for (const [a, z] of [[0, 1.05], [L - 1.05, L]]) { longBand(t, f, a, z, 12.35, 12.5, 0.24, C.stone); longBand(t, f, a, z, 12.62, 12.76, 0.3, C.stone); } for (const s of [1.12, L - 1.12]) slab(t, f.f, s, 11.9, 0.16, 0.8, 0.2, C.stone, 0.06);
        // the arched light in its two rings
        poly(t, f.f, m, 12.6, [[0.42, -0.8], ...dome(0.42, 0.42), [-0.42, -0.8]], 0.05, C.glass, 0.12); for (const [r, d] of [[0.5, 0.17], [0.72, 0.12]]) poly(t, f.f, m, 12.6, [...dome(r + 0.14, r + 0.14), ...dome(r - 0.08, r - 0.08).reverse()], d, C.stone, 0.12); for (const e of [-1, 1]) slab(t, f.f, m + e * 0.5, 11.7, 0.16, 0.9, 0.16, C.stone, 0.12); slab(t, f.f, m, 11.8, 0.09, 0.95, 0.05, C.stone, 0.17); slab(t, f.f, m, 11.68, 1.3, 0.12, 0.2, C.stone, 0.12); slab(t, f.f, m, 13.3, 0.24, 0.72, 0.26, C.stone, 0.12);
        for (const e of [-1, 1]) slab(t, f.f, c[0] + e * 0.24, 0.45, 0.32, 1.15, 0.04, C.glass, -0.1); windowRail(t, f, m, 2.4, 14.72, 0.8, C.iron, {out: -1.8});
      }});
  }
  { // ---- 585: tall and narrow, a white shop front, a slate mansard
    const F = N585, L = F.L, c = [0.95, 2.62], w = 1.2, m = 1.78, y: [number, number, number] = [16.45, 16.85, 17.15], rows: P2[] = [[5.35, 7.85], [8.7, 10.95], [11.85, 13.6], [14.5, 16.2]];
    houses.push({k: 2, tag, at: F, wall: C.brown, pui: [5.05, C.stone],
      wins: [...rows.flatMap(r => cells(c, w, [r], SASH(2, 1, {...S, bar: 0.09, ...(r[1] < 11 ? {bars: [(r[1] - r[0]) * 0.63]} : {})}))), ...cells([1.05, 2.62], 0.98, [[2.95, 4.6]], SASH(2, 1, {...S, bar: 0.1})), at(0.95, 1.3, [0.3, 2.35], SASH(2, 1, {...DF, bar: 0.06})), at(2.6, 1.3, [0.12, 2.35], {...DOOR(), cols: 2, frame: C.iron})],
      shell: {ridge: y[2] + 0.04, eaves: y[2] - 0.04, depth: 9.5}, cornice: {y, proj: 0.45},
      extra: (t, f) => {
        const [r0, r1] = [raw.nativeRings[2], 9.5], inw = (p: P2): P2 => [p[0] - f.f.n[0] * r1, p[1] - f.f.n[1] * r1]; void r0; mansardRoof(t, [inw(D), D, E, inw(E)] as never, [0.55, 0.75, 0.55, 0.75], y[2] - 0.05, 18.8, C.tile, C.hard);
        lidDormer(t, f, m, y[2] - 0.05, 1.95, 1.85, {stone: C.stone, fill: C.glass, dark: C.dark}, {out: 0.0, back: 1.6, rise: 0.05, foot: 0.14, bars: [2, 2]}); poly(t, f.f, m, 19.02, [[1.2, 0], [1.2, 0.14], [0, 0.62], [-1.2, 0.14], [-1.2, 0]], 1.3, C.stone, -1.1); drawHoistBeam(t, f, m, 19.12, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.18, hook: {}});
        for (const r of rows) sill(t, f, c, w, [r[0]]); longBand(t, f, 0, L, 5.0, 5.2, 0.3, C.stone); longBand(t, f, 0, L, 2.5, 2.8, 0.14, C.stone); longBand(t, f, 0, L, 2.8, 2.9, 0.28, C.stone); for (const s of [0.27, 1.83, L - 0.27]) slab(t, f.f, s, 3.0, 0.36, 1.6, 0.06, C.stone, 0); for (const s of [0.12, 1.78, L - 0.12]) slab(t, f.f, s, 0, 0.2, 2.5, 0.12, C.stone, 0); for (const s of [0.12, L - 0.12]) slab(t, f.f, s, 2.2, 0.16, 0.36, 0.2, C.iron, 0.18);
        for (const e of [-1, 1]) slab(t, f.f, 2.6 + e * 0.32, 0.75, 0.42, 1.4, 0.04, C.glass, -0.1);
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
