import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {lumps} from './canal-front-kit';
import {anchors, canalRow, dome, doorSteps, leafDoor, lidDormer, photoGrid, plainFronts, rowParts, weldCorners, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-370-376-footprints.json';

/**
 * Keizersgracht 370 to 376, from the right: 370 broad and pale brown with three wide bays on a grey stone basement, a white lijst and a dormer on a dark tiled
 * roof; 372 narrow, two bays under a red tiled roof; 374 red-brown with white cross windows; 376 a dark cafe front under bowed windows with carved heads and a
 * slate mansard. Read off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_000172 to 174), raised 0.95 m; ground floors off the street car
 * (TMX7316010203-002990_pano_0008_000094).
 */
const C = {pale: 'greyBrick', tan: 'pink', red: 'bronze', brown: 'red', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', clay: 'ochre', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', wood: 'copper'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), S = {edge: 0.1, bar: 0.045}, DF = {frame: C.dark, edge: 0.07};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const src = weldCorners(source as unknown as RowSource, 0.15), g = photoGrid(0, 0.95), tag = 'w01-93', Y = g.y;
const P: P2[] = [[9.28, 19.9], [9.65, 14.42], [9.9, 8.69], [10.17, 4.61], [10.76, -4.07]];
const AT = P.slice(1).map((p, i) => line(P[i], p)), K = [3, 2, 1, 0], raw = plainFronts(src, AT.map((F, i) => ({k: K[i], at: F})), 0.6);

export function buildKeizersgracht370376(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill, cap} = rowParts(g.y, C);
  const bars = (t: BuildingTools, f: Parameters<typeof slab>[1], s: number, w: number, y: P2) => { for (let k = 0; k <= 6; k++) slab(t, f, s + (k / 6 - 0.5) * w, y[0], 0.03, y[1] - y[0], 0.03, C.iron, 0.05); for (const v of y) slab(t, f, s, v - 0.02, w + 0.1, 0.04, 0.04, C.iron, 0.05); };
  { // ---- 376: bowed windows with carved heads over them, a dark cafe front, a slate mansard
    const F = AT[0], L = F.L, c = [1.12, 2.82, 4.5], w = 1.28, y: [number, number, number] = [Y(12.85), Y(13.9), Y(14.35)];
    houses.push({k: 3, tag, at: F, wall: C.brown, pui: [Y(2.82), C.iron],
      wins: [...cells(c, w, [g.p(3.25, 5.95), g.p(6.9, 9.15), g.p(10.1, 12.1)], SASH(2, 1, {...S, bars: [1.7]}), 0.16), at(0.95, 1.12, [0.45, 3.1], DOOR(), {head: {spring: 2.95, segmental: true}}), ...cells([2.8, 4.55], 1.26, [[1.25, 3.1]], SASH(1, 1, {...S, bars: [1.25]}), 0.15)],
      shell: {ridge: 17.4, eaves: y[2] - 0.05, run: 0.8, depth: 11}, cornice: {y, proj: 0.5, consoles: [0.22, 1.95, 3.68, L - 0.22]},
      extra: (t, f) => {
        for (const s of c) for (const v of [6.05, 9.25, 12.2]) { slab(t, f.f, s, Y(v), 0.24, 0.42, 0.1, C.stone, 0); lumps(t, f.f, s, Y(v) + 0.25, 0.1, [[0, 0, 0.11, 0.85, 1.2, 0.8]], C.stone); }
        sill(t, f, c, w, [3.25, 6.9, 10.1]); longBand(t, f, 0, L, Y(2.72), Y(2.95), 0.16, C.hard); longBand(t, f, 0, L, 0, 0.35, 0.08, C.hard); slab(t, f.f, 0.95, 0.1, 1.3, 0.35, 0.3, C.hard, 0);
        for (const e of [-1, 1]) { slab(t, f.f, 0.95 + e * 0.27, 0.48, 0.5, 2.55, 0.05, C.wood, -0.14); slab(t, f.f, 0.95 + e * 0.27, 1.5, 0.32, 1.3, 0.04, C.iron, -0.08); }
        // the white dormer with its round head in the mansard
        const m = 2.85; lidDormer(t, f, m, y[2], 1.35, 1.35, {stone: C.stone, fill: C.stone, dark: C.dark}); slab(t, f.f, m, y[2] + 1.42, 1.5, 0.14, 0.5, C.stone, -0.35); poly(t, f.f, m, y[2] + 1.54, dome(0.62, 0.62), 0.3, C.stone, -0.25); slab(t, f.f, m, y[2] + 2.05, 0.34, 0.3, 0.36, C.stone, -0.28); for (const s of [0.35, L - 0.35]) slab(t, f.f, s, y[2], 0.3, 1.05, 0.5, C.stone, -0.75);
      }});
  }
  { // ---- 374: red-brown, white cross windows
    const F = AT[1], L = F.L, c = [1.18, 2.9, 4.62], w = 1.2, y: [number, number, number] = [Y(12.02), Y(12.95), Y(13.35)];
    houses.push({k: 2, tag, at: F, wall: C.red, pui: [2.15, C.hard],
      wins: [...cells(c, w, [g.p(4.85, 6.85)], SASH(2, 1, {...S, bar: 0.09, bars: [1.2]})), ...cells(c, w, [g.p(7.7, 9.25)], SASH(2, 1, {...S, bar: 0.09, bars: [0.85]})), ...cells([c[0], c[2]], w, [g.p(10.0, 11.6)], SASH(2, 1, {...S, bar: 0.09, bars: [0.85]})), at(c[1], w, g.p(10.4, 11.6), SASH(2, 1, {...S, bar: 0.09})), ...cells(c.slice(0, 2), w, [g.p(1.4, 3.95)], SASH(2, 1, {...S, bar: 0.09, bars: [1.5]})), at(c[2], 1.05, [1.6, Y(2.95)], DOOR()), at(c[2], 1.05, g.p(3.15, 3.95), SASH(1, 1, S))],
      shell: {ridge: 14.7, eaves: y[2] - 0.05, run: 2, depth: 11.4}, cornice: {y, proj: 0.5, dentils: 0.38},
      extra: (t, f) => {
        slab(t, f.f, c[1], Y(9.85), w + 0.1, 0.52, 0.12, C.stone, 0); sill(t, f, c, w, [4.85, 7.7]); sill(t, f, [c[0], c[2]], w, [10.0]); cap(t, f, 0, L, 2.1); anchors(t, f, [0.25, 2.03, 3.76, L - 0.25].flatMap(s => [4.35, 7.2, 9.6].map((v): P2 => [s, Y(v)])), C.iron);
        for (const s of [0.85, 2.7]) { slab(t, f.f, s, 0.45, 1.1, 0.95, 0.05, C.dark, 0); } leafDoor(t, f, c[2], 1.05, [1.6, Y(2.95)], C.door, 0.18); slab(t, f.f, c[2], Y(2.97), 1.2, 0.16, 0.08, C.stone, 0); poly(t, f.f, c[2], Y(3.25), [...dome(0.34, 0.5), ...dome(0.26, 0.42).reverse()], 0.03, C.stone, -0.08); doorSteps(t, f, c[2], 1.3, 1.55, -1, C);
        slab(t, f.f, c[1], y[2], 0.35, 0.42, 0.5, C.hard, -0.35); drawHoistBeam(t, f, c[1], y[2] + 0.1, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.1, hook: {}});
      }});
  }
  { // ---- 372: two bays under red tiles
    const F = AT[2], L = F.L, c = [1.2, 2.92], w = 1.06, y: [number, number, number] = [Y(11.12), Y(12.15), Y(12.6)];
    houses.push({k: 1, tag, at: F, wall: C.tan, pui: [3.15, C.hard], roof: C.clay,
      wins: [...cells(c, w, [g.p(2.55, 5.0)], SASH(1, 1, {...S, bars: [1.75]})), ...cells(c, w, [g.p(6.1, 7.95)], SASH(1, 1, {...S, bars: [1.25]})), ...cells(c, w, [g.p(9.0, 10.35)], SASH(2, 2, S)), at(1.0, 0.95, [0.12, 2.45], DOOR()), at(2.8, 1.1, [1.35, 2.45], SASH(1, 1, {...DF, bars: [0.8]}))],
      shell: {ridge: 14.9, eaves: y[2] - 0.05, run: 2.4, depth: 10.6}, cornice: {y, proj: 0.5, dentils: 0.24},
      extra: (t, f) => { sill(t, f, c, w, [2.55, 6.1, 9.0]); longBand(t, f, 0, L, 3.02, 3.2, 0.14, C.hard); leafDoor(t, f, 1.0, 0.95, [0.12, 2.45], C.door, 0.14); anchors(t, f, [0.2, 2.06, L - 0.2].map((s): P2 => [s, Y(4.4)]), C.iron); slab(t, f.f, 2.15, Y(12.85), 0.75, 0.32, 0.25, C.stone, -0.75); for (const v of [0.75, 1.5, 2.25]) slab(t, f.f, 3.75, v, 0.5, 0.03, 0.03, C.iron, 0); }});
  }
  { // ---- 370: three wide bays
    const F = AT[3], L = F.L, c = [1.82, 4.42, 6.98], w = 1.66, y: [number, number, number] = [Y(11.58), Y(12.45), Y(12.85)], m = 4.45;
    houses.push({k: 0, tag, at: F, wall: C.pale, pui: [2.95, C.hard],
      wins: [...cells(c, w, [g.p(2.15, 5.1)], SASH(2, 1, {...S, bars: [2.1]})), ...cells(c, w, [g.p(6.45, 9.05)], SASH(2, 1, {...S, bars: [1.75]})), ...cells(c, w, [g.p(10.05, 11.35)], SASH(2, 1, S)), ...cells(c.slice(0, 2), 1.55, [[0.75, 2.05]], SASH(2, 1, DF)), at(6.9, 1.15, [0.15, 2.15], DOOR())],
      shell: {ridge: 16.4, eaves: y[2] - 0.05, run: 3.6, depth: 11.8}, cornice: {y, proj: 0.55, consoles: [0.2, L - 0.2]},
      extra: (t, f) => {
        sill(t, f, c, w, [6.45, 10.05]); longBand(t, f, 0, L, 2.86, 3.08, 0.16, C.hard); for (const v of [0.75, 1.45, 2.15]) for (const [p, q] of [[0, 1.0], [2.65, 3.6], [5.25, 6.2], [7.6, L]] as P2[]) longBand(t, f, p, q, v, v + 0.03, 0.015, C.iron); for (const s of c.slice(0, 2)) bars(t, f.f, s, 1.6, [0.75, 2.05]);
        leafDoor(t, f, 6.9, 1.15, [0.15, 2.15], C.door, 0.16); for (const e of [-1, 1]) slab(t, f.f, 6.9 + e * 0.95, 1.55, 0.2, 0.36, 0.2, C.iron, 0);
        lidDormer(t, f, m, y[2], 1.75, 1.6, {stone: C.stone, fill: C.stone, dark: C.dark}); slab(t, f.f, 0.55, 15.5, 0.6, 1.3, 0.9, C.tan, -4.2); slab(t, f.f, L - 0.35, 14.6, 0.6, 2.4, 0.9, C.tan, -3.4);
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
