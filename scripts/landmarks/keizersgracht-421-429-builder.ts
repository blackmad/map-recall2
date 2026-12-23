import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {anchors, canalRow, doorSteps, leafDoor, lijst, oriel, photoGrid, puiPosts, rowParts, sweptEdge, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-421-429-footprints.json';

/**
 * Keizersgracht 421 to 429 by the Leidsegracht, four fronts. 421 narrow and white with a wooden oriel of two storeys and a balcony on its lid; 423 brown
 * under a tiled roof, over a coach door; 425 an old warehouse with a spout gable, twin round lights and a white pui with latticed fanlights; 427-429 brown
 * with a white attic storey over the lijst and a white grid of tall windows on the ground floor. Upper storeys off the boat of 22 January 2021
 * (TMX7316010203-001975_pano_0000_000137 to _000138), raised 0.42 m to the pavement; ground floors off the street cars of 2018 to 2023.
 */
const C = {brown: 'greyBrick', white: 'pink', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', wine: 'red'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, S = {edge: 0.12, bar: 0.05};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-223', raw = source as unknown as RowSource, R = raw.nativeRings, g = photoGrid(0, 0.42);
const P = [R[3][7], R[2][4], R[1][6], R[0][4], R[0][9]] as P2[], AT = P.slice(1).map((p, i) => line(P[i], p));

export function buildKeizersgracht421429(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill, cap} = rowParts(g.y, C);
  /** a fanlight's white lattice: crossing bars round a ring */
  const lattice = (t: BuildingTools, f: FR, s: number, w: number, y0: number, h: number) => { const n = Math.max(2, Math.round(w / 0.42)), p = (w - 0.1) / n; for (let k = 0; k < n; k++) { const x = s - w / 2 + 0.05 + p * (k + 0.5); ringSlab(t, f.f, x, y0 + h / 2, h * 0.2, h * 0.3, 0.04, C.stone, -0.06, 8); for (const [e, v] of [[-1, 0.05], [1, 0.05], [-1, 0.78], [1, 0.78]]) slab(t, f.f, x + e * p * 0.36, y0 + h * v, 0.05, h * 0.18, 0.04, C.stone, -0.06); } };
  { // ---- 421: the white oriel
    const F = AT[0], L = F.L, m = 1.95, W = 2.35, y: [number, number, number] = [g.y(13.0), g.y(13.6), g.y(13.95)];
    houses.push({k: 3, tag, at: F, wall: C.white, pui: [1.9, C.hard],
      wins: [at(0.55, 0.85, [1.75, 3.75], DOOR()), at(0.55, 0.85, [3.95, 4.4], SASH(1, 1, S)), ...cells([1.75, 2.85], 0.95, [[2.3, 4.4]], SASH(1, 1, {...S, bars: [1.6]})), ...cells([1.75, 2.85], 0.8, [[0.3, 1.35]], SASH(3, 1, DF)), at(3.6, 0.55, g.p(8.3, 9.9), SASH(1, 1, S)), at(3.6, 0.55, g.p(5.3, 7.0), SASH(1, 1, S)), ...cells([1.15, 2.1, 3.05], 0.8, [g.p(11.45, 12.6)], SASH(1, 1, S))],
      shell: {ridge: y[2] + 0.1, eaves: y[2] - 0.05, run: 0.5, depth: 11}, cornice: {y, proj: 0.45, consoles: [0.25, 1.45, 2.7, L - 0.25]},
      extra: (t, f) => {
        for (const [a, z] of [[5.35, 7.35], [8.55, 10.35]] as P2[]) oriel(t, f, m, W, [g.y(a) + 0.35, g.y(z)], 0.85, {wood: C.stone, frame: C.stone, dark: C.glass}, {breast: a < 6 ? 0.95 : 0.85, n: 2, foot: a < 6 ? 0.5 : 0.02});
        windowRail(t, f, m, W, g.y(10.55), 0.85, C.stone, {out: 0.8, bars: 16}); for (const e of [-1, 1]) for (let k = 0; k < 5; k++) slab(t, f.f, m + e * (W / 2 - 0.04), g.y(10.55), 0.03, 0.85, 0.03, C.stone, 0.05 + k * 0.16);
        longBand(t, f, 0, L, 4.55, 4.72, 0.12, C.stone); cap(t, f, 1.15, L, 1.85); leafDoor(t, f, 0.55, 0.85, [1.75, 3.75], C.stone); doorSteps(t, f, 0.6, 1.0, 1.7, 1, C);
      }});
  }
  { // ---- 423: over the coach door
    const F = AT[1], L = F.L, c = [1.0, 2.35], w = 1.1, y: [number, number, number] = [g.y(9.75), g.y(10.4), g.y(10.85)];
    houses.push({k: 2, tag, at: F, wall: C.brown, pui: [4.0, C.white],
      wins: [...cells(c, w, [g.p(4.4, 6.35), g.p(7.3, 9.3)], SASH(2, 3, S)), at(L / 2, 2.55, [0.35, 3.85], DOOR())],
      shell: {ridge: g.y(13.3), eaves: y[2] - 0.05, run: 3, depth: 11.3}, cornice: {y, proj: 0.45},
      extra: (t, f) => { sill(t, f, c, w, [4.4, 7.3]); puiPosts(t, f, [[0.2, 0.36], [L - 0.2, 0.36]], 0, 4.1, C.stone, 0.12); longBand(t, f, 0, L, 3.95, 4.25, 0.1, C.stone); longBand(t, f, 0, L, 4.25, 4.42, 0.34, C.stone);
        for (let k = 0; k < 4; k++) for (const [v, h] of [[0.5, 0.9], [1.55, 0.9], [2.6, 1.0]]) slab(t, f.f, L / 2 + (k - 1.5) * 0.6, v, 0.5, h, 0.04, C.door, -0.1); }});
  }
  { // ---- 425: the spout gable
    const F = AT[2], L = F.L, m = L / 2, c = [1.25, m, L - 1.3], w = 1.5, H = L / 2 - 0.12, side: P2[] = [[H, g.y(11.1)], [0.82, g.y(14.4)], [0.82, g.y(15.25)]];
    houses.push({k: 1, tag, at: F, wall: C.brown, pui: [4.0, C.white],
      wins: [...cells(c, w, [g.p(4.4, 6.35), g.p(7.25, 9.2)], SASH(4, 3, {edge: 0.12, bar: 0.045})),
        at(0.95, 0.85, [0.35, 2.9], DOOR()), at(0.95, 0.85, [3.05, 3.85], SASH(1, 1, S)), at(m, 1.95, [0.35, 2.9], DOOR()), at(m, 1.95, [3.05, 3.85], SASH(1, 1, S)), at(L - 0.95, 0.85, [0.35, 2.9], DOOR()), at(L - 0.95, 0.85, [3.05, 3.85], SASH(1, 1, S)), ...cells([m - 1.6, m + 1.6], 0.6, [[1.5, 3.85]], SASH(1, 3, S))],
      shell: {ridge: g.y(14.2), depth: 11.7},
      gable: {axis: m, neckHalf: 0.82, shoulderY: g.y(11.1), footY: g.y(9.9), clawTopY: g.y(14.4), corniceY: g.y(15.2), corniceH: 0.1, corniceHalf: 0.9, apexY: g.y(15.9), crown: 'segment', hoist: g.y(13.75), step: {swept: true, coping: 0.14, steps: side, lights: [{s: m, w: 1.5, y: g.p(10.15, 11.8)}, {s: m - 1.75, w: 0.7, y: g.p(10.15, 11.75)}, {s: m + 1.75, w: 0.7, y: g.p(10.15, 11.75)}]}},
      extra: (t, f) => {
        sweptEdge(t, f, m, side, C.stone); poly(t, f.f, m, g.y(15.35), [[0.9, 0], [0.9, 0.25], [0.6, 0.48], [0.2, 0.58], [-0.2, 0.58], [-0.6, 0.48], [-0.9, 0.25], [-0.9, 0]], 0.5, C.stone, -0.46); slab(t, f.f, m, g.y(14.3), 1.6, 0.1, 0.06, C.stone, 0);
        for (const e of [-1, 1]) { const x = m + 0.1 + e * 0.32; poly(t, f.f, x, g.y(12.45), [[0.26, 0], [0.26, 0.6], [0.18, 0.8], [0, 0.88], [-0.18, 0.8], [-0.26, 0.6], [-0.26, 0]], 0.04, C.glass, 0); poly(t, f.f, x + (e > 0 ? 0.62 : -0.62), g.y(12.45), [[0.3, 0], [0.3, 0.6], [0.2, 0.82], [0, 0.9], [-0.2, 0.82], [-0.3, 0.6], [-0.3, 0]], 0.07, C.door, 0); }
        for (const [s, q, n] of [[m, 1.5, 3], [m - 1.75, 0.7, 2], [m + 1.75, 0.7, 2]] as [number, number, number][]) { const y0 = g.y(10.15) + 0.1, h = 1.42; slab(t, f.f, s, y0, q - 0.2, h, 0.04, C.glass, 0.11); for (let k = 1; k < n; k++) slab(t, f.f, s - (q - 0.2) / 2 + (q - 0.2) * k / n, y0, 0.05, h, 0.04, C.stone, 0.15); for (const v of [0.33, 0.66]) slab(t, f.f, s, y0 + h * v, q - 0.2, 0.05, 0.04, C.stone, 0.15); }
        sill(t, f, c, w, [4.4, 7.25]); anchors(t, f, [0.18, 2.4, L - 2.4, L - 0.18].flatMap(s => [g.y(6.85), g.y(9.6)].map((v): P2 => [s, v])), C.iron);
        puiPosts(t, f, [[0.24, 0.4], [1.62, 0.34], [L - 1.62, 0.34], [L - 0.24, 0.4]], 0, 4.05, C.stone, 0.12); longBand(t, f, 0, L, 3.92, 4.3, 0.1, C.stone); longBand(t, f, 0, L, 4.3, 4.5, 0.4, C.stone);
        for (const [s, q] of [[0.95, 0.85], [m, 1.95], [L - 0.95, 0.85]] as P2[]) lattice(t, f, s, q, 3.08, 0.74); leafDoor(t, f, 0.95, 0.85, [0.35, 2.9], C.door); for (const e of [-1, 1]) leafDoor(t, f, m + e * 0.47, 0.9, [0.35, 2.9], C.door); leafDoor(t, f, L - 0.95, 0.85, [0.35, 2.9], C.wine);
      }});
  }
  { // ---- 427-429: the white attic and the grid of the ground floor
    const F = AT[3], L = F.L, c = [1.1, 2.75, 4.8, 6.48], w = 1.14, T: [number, number, number] = [g.y(14.2), g.y(14.4), g.y(14.7)], tall = [0.85, 1.95, 3.02, 4.45, 5.55, 6.62];
    houses.push({k: 0, tag, at: F, wall: C.brown, pui: [6.7, C.white],
      wins: [...cells(c, w, [g.p(7.0, 8.85), g.p(9.6, 11.15)], SASH(2, 1, {...DF, bars: [1.2]})), ...cells(c, 1.05, [g.p(12.45, 13.8)], SASH(1, 1, DF)), ...cells(tall.filter((_, i) => i !== 1), 0.92, [[2.45, 6.5]], SASH(1, 1, {edge: 0.05, bar: 0.1, bars: [1.45, 2.5]})), at(tall[1], 0.92, [4.0, 6.5], SASH(1, 1, {edge: 0.05, bar: 0.1, bars: [0.95]})), at(tall[1], 0.92, [1.85, 3.9], DOOR()), ...cells([tall[0], tall[2], ...tall.slice(3)], 0.88, [[0.7, 2.2]], SASH(1, 1, DF))],
      shell: {ridge: T[2] + 0.2, eaves: T[2] - 0.05, run: 0.6, depth: 11.5}, cornice: {y: T, proj: 0.4},
      extra: (t, f) => {
        sill(t, f, c, w, [7.0, 9.6]); lijst(t, f, {y: [g.y(11.4), g.y(12.0), g.y(12.3)], proj: 0.45, consoles: [0.2, 3.78, L - 0.2]}, C.stone);
        longBand(t, f, 0, L, g.y(12.3), g.y(12.45), 0.05, C.stone); longBand(t, f, 0, L, g.y(13.8), T[0], 0.05, C.stone); let from = 0; for (const s of [...c, L + 0.525]) { if (s - 0.525 - from > 0.05) longBand(t, f, from, s - 0.525, g.y(12.45), g.y(13.8), 0.05, C.stone); from = s + 0.525; }
        const posts: [number, number][] = [0.18, 1.4, 2.48, 3.74, 5.0, 6.08, L - 0.16].map((s, i) => [s, i === 3 ? 0.46 : i % 6 ? 0.18 : 0.32]); puiPosts(t, f, posts, 0, 6.6, C.stone, 0.1); longBand(t, f, 0, L, 6.6, 6.95, 0.12, C.stone); longBand(t, f, 0, L, 6.95, 7.12, 0.42, C.stone); longBand(t, f, 0, 1.45, 2.22, 2.42, 0.14, C.stone); longBand(t, f, 2.45, L, 2.22, 2.42, 0.14, C.stone);
        leafDoor(t, f, tall[1], 0.92, [1.85, 3.9], C.door); doorSteps(t, f, tall[1], 1.0, 1.8, 1, C);
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
