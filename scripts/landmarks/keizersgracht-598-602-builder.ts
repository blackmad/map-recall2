import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {lumps, stoop} from './canal-front-kit';
import {canalRow, lijst, photoGrid, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-598-602-footprints.json';

/**
 * Keizersgracht 602 down to 598, seen from the canal left to right: three black-painted fronts with white frames: a tall one of five floors with a
 * carved door case, one whose hoist window breaks through the lijst over a white wooden shop front, and one full of small panes under a tiled roof
 * with a dormer. Places and heights off the picture over the canal of 27 March 2023 (TMX7316010203-003011_pano_0002_000148), lowered 0.35 m to the
 * pavement, and the boat of 22 January 2021 (001975_pano_0000_000098); ground floors and stoops off the street cars of 2021.
 */
const C = {black: 'bronze', white: 'pink', chimney: 'brick', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.12};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w06-14', g = photoGrid(0, -0.35);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.16, 0.12, 0.12, col, 0); };
const chimney = (t: BuildingTools, f: FR, s: number, y: number, h: number, out: number) => { slab(t, f.f, s, y, 0.62, h, 0.9, C.chimney, out); slab(t, f.f, s, y + h, 0.72, 0.1, 1.0, C.hard, out - 0.05); for (const e of [-0.15, 0.15]) slab(t, f.f, s + e, y + h + 0.1, 0.2, 0.3, 0.2, C.chimney, out + 0.35); };

export function buildKeizersgracht598602(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 602
    const c = [1.42, 3.62], L = 5.18, w = 1.46, D = 3.72;
    houses.push({k: 1, tag, at: line([10.23, -11.73], [5.2, -12.98]), wall: C.black, pui: [2.05, C.white],
      wins: [...[[5.9, 7.85], [8.5, 10.2], [10.75, 12.55], [13.0, 14.5]].flatMap(([a, z], r) => cells(c, w, [g.p(a, z)], r === 2 ? SASH(2, 1, E) : SASH(2, 2, E))), at(1.4, 1.72, [2.4, 4.85], SASH(1, 2, E)), at(D, 1.0, [1.7, 3.75], DOOR()), at(D, 1.0, [3.9, 4.65], SASH(1, 1, E)), ...cells([0.85, 1.85], 0.72, [[0.55, 1.65]], SASH(2, 1, DF)), at(D, 0.95, [0.12, 1.3], DOOR())],
      shell: {ridge: 16.9, eaves: g.y(16.1), run: 3.5, depth: 22}, cornice: {y: [g.y(14.8), g.y(15.65), g.y(16.15)], proj: 0.5},
      extra: (t, f) => {
        sills(t, f, c, w, [5.9, 8.5, 10.75, 13.0], C.frame); slab(t, f.f, 1.4, 2.26, 1.9, 0.13, 0.14, C.frame, 0); longBand(t, f, 0, 2.8, 1.95, 2.12, 0.1, C.white); drawHoistBeam(t, f, 2.6, g.y(16.35), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.1, hook: {}}); chimney(t, f, 0.8, 16.0, 1.4, -2.6);
        for (const e of [-1, 1]) { slab(t, f.f, D + e * 0.72, 1.65, 0.34, 3.2, 0.16, C.stone, 0); lumps(t, f.f, D + e * 0.72, 4.65, 0.15, [[0, 0, 0.15, 1, 1.4, 0.8]], C.stone); } slab(t, f.f, D, 4.72, 1.5, 0.3, 0.14, C.stone, 0); slab(t, f.f, D, 5.02, 1.86, 0.12, 0.3, C.stone, 0); slab(t, f.f, D, 5.14, 1.98, 0.12, 0.42, C.stone, 0); lumps(t, f.f, D, 4.87, 0.14, [[0, 0, 0.12, 1.4, 0.9, 0.5], [-0.35, 0, 0.09, 1.8, 0.7, 0.5], [0.35, 0, 0.09, 1.8, 0.7, 0.5]], C.stone);
        stoop(t, f.f, {t0: 2.95, t1: 4.6, top: 1.65, depth: 1.35, flights: [{t: 2.95, dir: -1, n: 8}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 600: the antique shop's white wooden front, narrow side bays, the hoist window through the lijst, a long tiled slope with a chimney
    const c = [0.9, 2.68, 4.45], m = 2.68, L = 5.19, wd = [0.95, 1.45, 0.95], y: [number, number, number] = [g.y(12.35), g.y(13.0), g.y(13.4)], a = m - 0.95, z = m + 0.95;
    houses.push({k: 0, tag, at: line([5.2, -12.98], [0.17, -14.24]), wall: C.black, pui: [4.5, C.white],
      wins: [...c.flatMap((s, k) => [at(s, wd[k], g.p(5.45, 7.85), SASH(k === 1 ? 2 : 1, 2, E)), at(s, wd[k], g.p(8.5, 10.05), SASH(k === 1 ? 2 : 1, 2, E))]), ...cells([c[0], c[2]], 0.75, [g.p(11.1, 12.15)], SASH(1, 1, E)), at(2.05, 3.1, [1.85, 4.25], SASH(1, 1, DF)), at(4.33, 0.9, [1.6, 3.55], DOOR()), at(4.33, 0.9, [3.68, 4.25], SASH(1, 1, DF)), ...cells([1.25, 2.55], 1.1, [[0.65, 1.55]], SASH(5, 4, {frame: C.dark, edge: 0.05, bar: 0.02}))],
      shell: {ridge: 17.4, eaves: g.y(13.35), run: 4.2, depth: 21.6}, cornice: {y, proj: 0.4, t: [0, a]},
      extra: (t, f) => {
        lijst(t, f, {y, proj: 0.4, t: [z, L]}, C.stone); const y0 = g.y(10.8);
        slab(t, f.f, m, y0 - 0.1, 1.9, g.y(13.95) - y0 + 0.1, 0.1, C.stone, -0.02); slab(t, f.f, m, g.y(13.0), 1.8, 0.95, 1.4, C.stone, -1.38); faceWindow(t, f, m, y0 + 0.02, 1.4, 2.65, 0.08, {frame: C.stone, dark: C.glass}); slab(t, f.f, m, y0 + 0.12, 0.08, 2.5, 0.04, C.stone, 0.18); slab(t, f.f, m, y0 + 1.1, 1.35, 0.07, 0.04, C.stone, 0.18); slab(t, f.f, m, y0 - 0.2, 2.0, 0.13, 0.2, C.stone, 0);
        slab(t, f.f, m, g.y(13.95), 2.2, 0.14, 1.75, C.stone, -1.4); poly(t, f.f, m, g.y(14.09), [[1.02, 0], [0.45, 0.35], [0.3, 0.5], [-0.3, 0.5], [-0.45, 0.35], [-1.02, 0]], 1.65, C.stone, -1.4); drawHoistBeam(t, f, m, g.y(14.15), {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.2, hook: {}}); chimney(t, f, 0.45, 14.6, 2.3, -3.1);
        c.forEach((s, k) => { for (const q of [5.45, 8.5]) slab(t, f.f, s, g.y(q) - 0.13, wd[k] + 0.16, 0.12, 0.12, C.frame, 0); }); for (const s of [c[0], c[2]]) slab(t, f.f, s, g.y(11.1) - 0.12, 0.9, 0.11, 0.12, C.frame, 0);
        longBand(t, f, 0, L, 4.35, 4.82, 0.12, C.white); longBand(t, f, 0, L, 4.82, 4.98, 0.34, C.white); for (const s of [0.2, 3.78, 4.98]) slab(t, f.f, s, 0.1, 0.24, 4.3, 0.14, C.white, 0); for (const s of [0.2, 4.98]) lumps(t, f.f, s, 4.6, 0.14, [[0, 0, 0.16, 1, 1.4, 0.9]], C.white); longBand(t, f, 0.3, 3.7, 1.62, 1.78, 0.14, C.white);
        stoop(t, f.f, {t0: 3.75, t1: L, top: 1.55, depth: 1.35, flights: [{t: 3.75, dir: -1, n: 7}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 598: small panes everywhere, a plain lijst under a stone gutter, a white dormer in the tiles
    const c = [1.35, 3.45], L = 5.19, w = 1.44, S = (r: number) => SASH(4, r, {edge: 0.11, bar: 0.03});
    houses.push({k: 2, tag, at: line([0.17, -14.24], [-4.87, -15.47]), wall: C.black, pui: [2.1, C.white],
      wins: [...cells(c, w, [g.p(5.5, 7.85)], S(6)), ...cells(c, w, [g.p(8.5, 10.1), g.p(10.5, 12.0)], S(4)), at(1.35, 1.08, [1.65, 3.5], DOOR()), at(1.35, 1.08, [3.65, 4.45], SASH(1, 1, E)), at(c[1], 1.36, [2.3, 4.6], S(6)), at(c[1], 1.15, [0.75, 1.5], SASH(8, 5, {frame: C.dark, edge: 0.05, bar: 0.02}))],
      shell: {ridge: 17.0, eaves: g.y(13.5), run: 4.2, depth: 22.4}, cornice: {y: [g.y(12.3), g.y(12.95), g.y(13.55)], proj: 0.5},
      extra: (t, f) => {
        sills(t, f, c, w, [5.5, 8.5, 10.5], C.frame); slab(t, f.f, c[1], 2.17, 1.52, 0.12, 0.12, C.frame, 0); longBand(t, f, 2.2, L, 2.0, 2.16, 0.12, C.white);
        slab(t, f.f, 2.3, g.y(13.5), 1.15, 1.65, 2.1, C.stone, -2.1); faceWindow(t, f, 2.3, g.y(13.85), 0.72, 1.0, 0, {frame: C.stone, dark: C.glass}); slab(t, f.f, 2.3, g.y(13.95), 0.05, 0.9, 0.04, C.stone, 0.1); slab(t, f.f, 2.3, g.y(15.15), 1.35, 0.13, 2.4, C.stone, -2.15); drawHoistBeam(t, f, 2.3, g.y(13.75), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.1, hook: {}}); chimney(t, f, 4.5, 14.4, 2.2, -2.6);
        for (const e of [-1, 1]) slab(t, f.f, 1.35 + e * 0.68, 1.55, 0.24, 3.05, 0.1, C.stone, 0); slab(t, f.f, 1.35, 4.55, 1.62, 0.2, 0.14, C.stone, 0); slab(t, f.f, 1.35, 4.75, 1.8, 0.1, 0.24, C.stone, 0); stoop(t, f.f, {t0: 0.02, t1: 2.2, top: 1.55, depth: 1.35, flights: [{t: 2.2, dir: 1, n: 7}], stone: C.hard, rail: C.iron});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
