import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {anchors, canalRow, lijst, windowRail, type CanalHouse, type RowSource} from './canal-house';
import {stoop} from './canal-front-kit';
import source from './keizersgracht-390-396-footprints.json';

/**
 * Keizersgracht 396 down to 390, seen from the canal left to right: a tiny white house under a dark wooden chalet gable, a brown front banded in
 * white plaster under a white wooden attic, and the double black front of 392 and 390, each half with its own white lijst. Places off the boat of
 * 22 January 2021 (TMX7316010203-001975_pano_0000_000166, 000167); heights stretched to the street cars of 2022 and 2023 below and 3DBAG's roofs above.
 */
const C = {brown: 'brick', black: 'bronze', white: 'pink', tiles: 'red', wood: 'ochre', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.1};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-94', Y = (y: number) => 1.2 + 1.03 * y, P = (a: number, z: number): [number, number] => [Y(a), Y(z)], Z = (y: number) => y + 0.7;
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, y - 0.13, w + 0.16, 0.12, 0.12, col, 0); };
const arch = (q: number, h: number, n = 10) => Array.from({length: n + 1}, (_, i): [number, number] => [q * Math.cos(Math.PI * i / n), h * Math.sin(Math.PI * i / n)]);

export function buildKeizersgracht390396(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 396: white, two bays, brick arches over the windows; a balcony before a dark timber gable under wide bargeboards, red tiles behind
    const c = [1.1, 2.72], L = 3.67, m = 1.85, w = 1.04, eave = Z(8.4);
    houses.push({k: 0, tag, at: line([7.09, 2.07], [7.32, -1.59]), wall: C.white,
      wins: [...cells(c, w, [[Z(2.35), Z(4.6)]], SASH(1, 2, DF)), ...cells(c, w, [[Z(5.7), Z(7.9)]], SASH(1, 2, DF)), at(c[0], 1.2, [0.7, 1.95], SASH(1, 1, DF)), at(c[1], 0.85, [0.12, 1.98], DOOR())],
      shell: {ridge: Z(11.4), eaves: eave + 0.1, run: 3.2, depth: 14.5}, cornice: {y: [eave - 0.25, eave - 0.1, eave + 0.05], proj: 0.4}, roof: C.tiles,
      extra: (t, f) => {
        for (const s of c) for (const y of [2.12, Z(4.75)]) { poly(t, f.f, s, y, [...arch(0.74, 0.36), ...arch(0.6, 0.16).reverse()], 0.07, C.wood, 0); slab(t, f.f, s, y + 0.14, 0.14, 0.26, 0.1, C.white, 0); } for (const y of [Z(1.75), Z(3.4), Z(5.4), Z(6.6)]) for (const [a, z] of [[0, 0.5], [1.68, 2.12], [3.3, L]]) slab(t, f.f, (a + z) / 2, y, z - a, 0.08, 0.04, C.wood, 0); sills(t, f, c, w, [Z(2.35), Z(5.7)], C.frame);
        // the balcony rail, the timber wall behind it, the open bargeboards with their tie beam
        const base = eave + 0.05; windowRail(t, f, m, L - 0.1, base, 0.72, C.stone, {out: 0.36, bars: 22}); slab(t, f.f, m, base, L - 0.5, 0.75, 0.3, C.black, -0.5); poly(t, f.f, m, base + 0.7, [[1.6, 0], [0, 2.65], [-1.6, 0]], 0.3, C.black, -0.5); faceWindow(t, f, m, base + 0.55, 0.7, 1.2, -0.2, {frame: C.stone, dark: C.glass}); for (const x of [-0.85, 0.85]) slab(t, f.f, m + x, base, 0.09, 1.7, 0.08, C.iron, -0.2);
        poly(t, f.f, m, base + 0.45, [[1.98, 0], [1.98, 0.22], [0, 3.42], [-1.98, 0.22], [-1.98, 0], [-1.7, 0], [0, 2.8], [1.7, 0]], 0.95, C.black, -0.5); slab(t, f.f, m, base + 2.0, 1.45, 0.12, 0.1, C.black, 0.3); slab(t, f.f, m, base + 2.0, 0.1, 1.1, 0.1, C.black, 0.3); for (const e of [-1, 1]) slab(t, f.f, m + e * 1.8, base + 0.38, 0.34, 0.12, 1.02, C.stone, -0.5);
      }});
  }
  { // ---- 394: brown brick between white bands, a tiled frieze over the ground floor, a white wooden attic with three windows and a raised middle
    const c = [1.42, 3.58], L = 5.04, w = 1.28, top = Y(13.4), a0 = Y(11.75);
    houses.push({k: 1, tag, at: line([7.32, -1.59], [7.65, -6.62]), wall: C.brown, pui: [1.95, C.white],
      wins: [...cells(c, w, [P(4.75, 6.85), P(7.95, 10.05)], SASH(2, 2, E)), at(0.82, 0.9, [1.3, 3.95], DOOR()), at(0.82, 0.9, [4.1, 4.85], SASH(1, 1, E)), ...cells([2.65, 3.85], 1.1, [[2.15, 4.85]], SASH(1, 1, E)), ...cells([2.65, 3.85], 0.95, [[0.35, 1.05]], SASH(5, 3, DF))],
      shell: {ridge: top + 0.1, eaves: top, run: 2, depth: 16.5}, cornice: {y: [Y(10.75), Y(11.45), a0], proj: 0.45, consoles: [0.25, 0.6, 2.2, 2.6, 4.45, 4.8]},
      extra: (t, f) => {
        // white bands, blocks over the windows, the frieze of small diamonds, a brown door
        for (const y of [6.0, 6.75, 7.75, 9.45, 10.1]) for (const [a, z] of [[0, 0.74], [2.12, 2.88], [4.28, L]]) slab(t, f.f, (a + z) / 2, Y(y), z - a, 0.17, 0.07, C.stone, 0); for (const s of c) for (const y of [6.95, 10.15]) for (const q of [-0.6, 0, 0.6]) poly(t, f.f, s + q, Y(y), [[0.08, 0], [0.12, 0.3], [-0.12, 0.3], [-0.08, 0]], 0.1, C.stone, 0); sills(t, f, c, w, [Y(4.75), Y(7.95)], C.hard);
        longBand(t, f, 0, L, 5.72, 5.86, 0.2, C.stone); longBand(t, f, 0, L, 5.3, 5.38, 0.1, C.stone); for (let k = 0; k < 15; k++) poly(t, f.f, 0.2 + k * 0.33, 5.55, [[0.1, 0], [0, 0.11], [-0.1, 0], [0, -0.11]], 0.06, C.stone, 0); for (const s of [0.3, 1.35, 1.95, 3.25, 4.55]) poly(t, f.f, s, 4.95, [[0.08, 0], [0.12, 0.32], [-0.12, 0.32], [-0.08, 0]], 0.08, C.stone, 0); slab(t, f.f, 0.82, 1.4, 0.66, 2.4, 0.05, C.wood, -0.14);
        longBand(t, f, 0, L, 1.9, 2.06, 0.12, C.white); longBand(t, f, 2.0, 4.5, 1.3, 1.75, 0.05, C.frame);
        // the attic: a white board wall, three windows, its own lid; the middle runs up into a small pediment
        slab(t, f.f, L / 2, a0 - 0.02, L, top - a0, 0.08, C.stone, 0); for (const [s, wd] of [[0.82, 1.0], [2.5, 0.95], [4.2, 1.0]]) faceWindow(t, f, s, a0 + 0.15, wd, 1.1, 0.08, {frame: C.white, dark: C.glass}); longBand(t, f, 0, L, top - 0.05, top + 0.18, 0.42, C.stone);
        slab(t, f.f, 2.6, top + 0.1, 1.7, 0.75, 1.0, C.stone, -0.85); slab(t, f.f, 2.6, top + 0.2, 0.7, 0.5, 0.05, C.dark, 0.15); poly(t, f.f, 2.6, top + 0.85, [[1.08, 0], [1.08, 0.1], [0, 0.55], [-1.08, 0.1], [-1.08, 0]], 1.35, C.stone, -0.9); drawHoistBeam(t, f, 2.6, top + 0.62, {c: C.stone, hookC: C.dark, reach: 1.1, out: 0.2, hook: {}});
        anchors(t, f, [0.3, 2.5, 4.72].flatMap(s => [7.1, 10.35].map((y): [number, number] => [s, Y(y)])), C.iron); stoop(t, f.f, {t0: 0.1, t1: 1.5, top: 1.25, depth: 1.2, flights: [{t: 1.5, dir: 1, n: 6}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 392 and 390 under one black coat: left a lijst on paired brackets, right a deep toothed lijst cut by the hoist window, tiles behind
    const l = [1.0, 2.8, 4.55], r = [6.72, 8.48, 10.28], L = 11.29, M = 5.72, w = 1.28, K = SASH(2, 2, DF), hx = r[1];
    houses.push({k: 2, tag, at: line([7.65, -6.62], [8.45, -17.88]), wall: C.black, pui: [1.2, C.hard],
      wins: [...cells(l.slice(0, 2), 1.36, [[1.4, 3.95]], SASH(2, 2, DF)), at(l[2], 1.1, [1.3, 3.2], DOOR()), at(l[2], 1.1, [3.32, 3.95], SASH(1, 1, E)), ...cells(l, w, [P(3.6, 5.9), P(6.65, 8.85), P(9.75, 11.35)], K), at(r[0], 1.15, [1.6, Y(2.05)], DOOR()), at(r[0], 1.15, [Y(2.2), Y(3.35)], SASH(1, 1, E)), ...cells(r.slice(1), w, [[1.75, Y(3.3)]], SASH(2, 2, E)), ...cells(r, w, [P(4.05, 6.4), P(7.25, 9.05)], SASH(2, 2, E)), ...cells([r[0], r[2]], w, [P(9.85, 11.35)], SASH(2, 2, E)), at(hx, w, P(9.65, 11.2), SASH(2, 1, E)), ...cells([1.0, 2.8, r[1], r[2]], 1.0, [[0.35, 0.95]], SASH(4, 1, DF))],
      shell: {ridge: Y(14.7), eaves: Y(13.55), run: 3.2, depth: 21}, cornice: {y: [Y(12.3), Y(13.1), Y(13.65)], proj: 0.55, t: [0, M], consoles: [0.3, 1.9, 3.7, M - 0.3]},
      extra: (t, f) => {
        for (const [a, z] of [[M, hx - 0.78], [hx + 0.78, L]]) lijst(t, f, {y: [Y(12.1), Y(12.95), Y(13.2)], proj: 0.3, t: [a, z]}, C.stone); for (let k = 0; k < 22; k++) slab(t, f.f, M + 0.18 + k * 0.248, Y(13.05), 0.13, 0.16, 0.42, C.stone, 0); longBand(t, f, M, L, Y(13.2), Y(13.55), 0.75, C.stone);
        faceWindow(t, f, hx, Y(11.85), 1.28, 1.1, 0.02, {frame: C.stone, dark: C.glass}); slab(t, f.f, hx, Y(11.95), 0.07, 0.95, 0.04, C.stone, 0.12); for (const e of [-1, 1]) slab(t, f.f, hx + e * 0.75, Y(12.05), 0.08, 1.2, 0.3, C.stone, 0);
        for (const s of [M + 0.1, L - 0.16]) poly(t, f.f, s, Y(13.5), [[0.14, 0], [0.14, 1.35], [-0.14, 1.35], [-0.14, 0]], 0.5, C.stone, -1.1); drawHoistBeam(t, f, hx, Y(13.85), {c: C.stone, hookC: C.dark, reach: 1.2, out: 0.1, hook: {}}); drawHoistBeam(t, f, l[1], Y(13.8), {c: C.stone, hookC: C.dark, reach: 1.1, out: 0.1, hook: {}});
        sills(t, f, l, w, [3.6, 6.65, 9.75].map(Y), C.hard); sills(t, f, r, w, [4.05, 7.25].map(Y), C.hard); sills(t, f, [r[0], r[2]], w, [Y(9.85)], C.hard); sills(t, f, [hx], w, [Y(9.65)], C.hard); sills(t, f, r.slice(1), w, [1.75], C.stone); longBand(t, f, 0, 3.6, 1.12, 1.27, 0.1, C.hard); longBand(t, f, 7.6, L, 1.12, 1.27, 0.1, C.hard);
        stoop(t, f.f, {t0: 3.75, t1: 5.35, top: 1.25, depth: 1.2, flights: [{t: 3.75, dir: -1, n: 6}], stone: C.hard, rail: C.iron}); stoop(t, f.f, {t0: 5.9, t1: 7.6, top: 1.55, depth: 1.3, flights: [{t: 7.6, dir: 1, n: 8}], stone: C.hard, rail: C.iron});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
