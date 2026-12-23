import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {anchors, canalRow, leafDoor, photoGrid, plainFronts, puiPosts, rowParts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-467-471-footprints.json';

/**
 * Keizersgracht 467 to 471 near the Leidsestraat. 467-469 a broad brown-red front of small panes over a ground floor on columns, a tall white dormer in its
 * roof; 471 dark brown over a pui two storeys high, a high white lijst with a hoist house. Heights and places off the boat of 22 January 2021
 * (TMX7316010203-001975_pano_0000_000123), raised 0.4 m to the pavement; ground floors off the cars of 7 May 2018 and 6 February 2023.
 */
const C = {brick: 'greyBrick', dim: 'bronze', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.06}, S = {edge: 0.12, bar: 0.05}, FINE = {edge: 0.12, bar: 0.035};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const g = photoGrid(0, 0.4), tag = 'w01-223', AT = [line([-15.15, 7.71], [-8.22, 14.22]), line([-8.22, 14.22], [-4.32, 17.9])];
const raw = plainFronts(source as unknown as RowSource, AT.map((F, k) => ({k, at: F})), 0.4);

export function buildKeizersgracht467471(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill} = rowParts(g.y, C);
  { // ---- 467-469: columns below, small panes above
    const F = AT[0], L = F.L, c = [1.4, 3.05, 5.15, 6.78, 8.5], w = 1.2, y: [number, number, number] = [g.y(12.95), g.y(13.55), g.y(13.95)], A = y[2], d = 6.7;
    houses.push({k: 0, tag, at: F, wall: C.brick,
      wins: [at(1.5, 1.0, [0.12, 2.55], DOOR()), at(3.05, 1.2, [0.12, 2.55], DOOR()), retailBay(6.85, 4.75, [0.12, 2.55]), ...cells(c, w, [g.p(3.25, 5.85), g.p(6.95, 9.6)], SASH(3, 4, FINE)), ...cells(c, w, [g.p(10.65, 12.6)], SASH(3, 4, FINE))],
      shell: {ridge: g.y(16.0), eaves: A - 0.05, run: 2.2, depth: 10.3}, cornice: {y, proj: 0.5},
      extra: (t, f) => {
        sill(t, f, c, w, [3.25, 6.95, 10.65]); for (const s of c) for (const v of [5.85, 9.6, 12.6]) slab(t, f.f, s, g.y(v) + 0.02, w + 0.2, 0.24, 0.035, C.brick, 0); anchors(t, f, [0.3, 2.22, 4.1, 5.97, 7.64, L - 0.3].map((s): P2 => [s, g.y(12.5)]), C.iron);
        for (const s of [2.25, 4.1, 5.97, 7.64]) for (const [q, o] of [[0.3, 0.1], [0.22, 0.16], [0.12, 0.2]] as P2[]) slab(t, f.f, s, 0.02, q, 2.56, o, C.hard, 0); longBand(t, f, 0.6, L - 0.1, 2.58, 2.72, 0.08, C.hard); leafDoor(t, f, 1.5, 1.0, [0.12, 2.55], C.door, 0.2); leafDoor(t, f, 3.05, 1.2, [0.12, 2.55], C.door, 0.2);
        slab(t, f.f, d, A, 1.8, 1.7, 2.6, C.stone, -2.63); slab(t, f.f, d, A + 0.1, 1.2, 1.35, 0.05, C.glass, -0.03); for (const x of [-0.6, 0, 0.6]) slab(t, f.f, d + x, A + 0.1, 0.08, 1.35, 0.04, C.stone, 0.02); slab(t, f.f, d, A + 0.95, 1.2, 0.06, 0.04, C.stone, 0.02); poly(t, f.f, d, A + 1.7, [[1.08, 0], [1.08, 0.12], [0.2, 0.6], [-0.2, 0.6], [-1.08, 0.12], [-1.08, 0]], 2.7, C.stone, -2.6); slab(t, f.f, d - 0.15, A + 2.2, 0.3, 0.5, 0.5, C.stone, -0.1); drawHoistBeam(t, f, d - 0.15, A + 1.95, {c: C.stone, hookC: C.dark, hook: {}});
        for (const s of [d - 1.55, d + 1.6]) { slab(t, f.f, s, A, 1.05, 0.85, 1.2, C.stone, -1.23); slab(t, f.f, s, A + 0.12, 0.8, 0.55, 0.05, C.glass, -0.03); }
      }});
  }
  { // ---- 471: a pui two storeys high
    const F = AT[1], L = F.L, c = [0.98, 2.68, 4.38], w = 1.24, y: [number, number, number] = [g.y(15.35), g.y(16.75), g.y(17.2)], P: P2[] = [[0.14, 0.26], [1.72, 0.2], [3.72, 0.2], [L - 0.14, 0.26]], bays = P.slice(1).map(([s, q], i): P2 => { const l = P[i][0] + P[i][1] / 2 + 0.05, r = s - q / 2 - 0.05; return [(l + r) / 2, r - l]; });
    houses.push({k: 1, tag, at: F, wall: C.dim, pui: [g.y(6.5), C.stone],
      wins: [retailBay(L / 2, L - 0.64, [0.12, 3.0], {signs: {main: {y0: 3.6, y1: 4.2, outM: 0.06}}}), ...bays.map(([s, q], i) => at(s, q, [3.2, 4.75], SASH(i === 1 ? 2 : 1, 1, DF))), ...bays.map(([s, q], i) => at(s, q, [4.92, 6.35], SASH(i === 1 ? 4 : 2, 2, {...S, edge: 0.09}))), ...cells(c, w, [g.p(7.15, 9.6)], SASH(2, 1, {...S, bars: [1.75]}), 0.06), ...cells(c, w, [g.p(10.45, 12.4)], SASH(2, 1, {...S, bars: [1.3]}), 0.05), ...cells(c, w, [g.p(13.2, 14.95)], SASH(2, 1, S), 0.05)],
      shell: {ridge: y[2] + 0.6, eaves: y[2] - 0.05, run: 1.5, depth: 11.4}, cornice: {y, proj: 0.5},
      extra: (t, f) => {
        sill(t, f, c, w, [7.15, 10.45, 13.2]); for (const s of c) windowRail(t, f, s, 1.05, g.y(13.28), 0.32, C.iron, {out: 0.08, bars: 8}); slab(t, f.f, 2.7, g.y(6.58), 0.42, 0.5, 0.1, C.stone, 0); slab(t, f.f, 2.75, y[2] - 0.4, 0.5, 1.1, 0.8, C.stone, -0.1); slab(t, f.f, 2.75, y[2] + 0.7, 0.62, 0.08, 0.92, C.stone, -0.12); drawHoistBeam(t, f, 2.75, y[1] - 0.35, {c: C.stone, hookC: C.dark, hook: {}});
        puiPosts(t, f, P, 0, g.y(6.05), C.stone, 0.14); longBand(t, f, 0, L, g.y(6.05), g.y(6.3), 0.1, C.stone); longBand(t, f, 0, L, g.y(6.3), g.y(6.52), 0.36, C.stone); longBand(t, f, 0.27, L - 0.27, 3.02, 3.16, 0.07, C.stone); longBand(t, f, 0.27, L - 0.27, 4.77, 4.9, 0.07, C.stone);
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
