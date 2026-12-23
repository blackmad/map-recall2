import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {lumps, stoop} from './canal-front-kit';
import {crest, leaf, volute} from './canal-gables';
import {canalRow, photoGrid, puiPosts, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-331-335-footprints.json';

/**
 * Herengracht 331 to 335, seen from the canal left to right: a black bell gable whose whole edge is carved stone, a flame on its head; a narrow house of
 * the 1880s in banded brick and stone under a slate mansard; and a broad black house on a white pui, a fan light over its double door. Places and heights
 * off the car of 27 February 2023 across the water (TMX7316010203-002984_pano_0013_000126), raised 0.4 m to the pavement; ground floors off the street
 * cars of May 2019 and February 2023.
 */
const C = {black: 'brick', pink: 'ochre', tiles: 'pink', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.1};
const tag = 'w01-273', g = photoGrid(0, 0.4), R = source.nativeRings;
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
const anchors = (t: BuildingTools, f: FR, ss: number[], ys: number[]) => { for (const s of ss) for (const y of ys) slab(t, f.f, s, g.y(y), 0.05, 0.5, 0.05, C.dark, 0); };

export function buildHerengracht331335(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 331
    const A = line(R[0][2] as P2, R[0][6] as P2), c = [1.2, 3.1, 4.95], m = 3.08, w = 1.3, foot = g.y(13.95), D = 5.0, P = g.y(2.55), Y = g.y(14.15), X = g.y(17.6);
    houses.push({k: 0, tag, at: A, wall: C.black, pui: [P, C.hard],
      wins: [...cells(c, w, [g.p(6.5, 8.65), g.p(9.6, 11.25)], SASH(2, 3, E)), ...cells([c[0], c[2]], w, [g.p(12.2, 13.6)], SASH(2, 2, E)), at(c[1], w, g.p(12.0, 13.6), SASH(2, 1, E)), ...cells(c.slice(0, 2), w, [g.p(2.8, 5.4)], SASH(2, 3, E)), at(D, 1.02, [2.5, 4.55], DOOR()), at(D, 1.02, [4.72, 5.65], SASH(1, 1, DF)), ...cells(c.slice(0, 2), 1.25, [[0.95, 2.1]], SASH(2, 2, E))],
      shell: {ridge: 17.2, depth: 9.6}, gable: {axis: m, neckHalf: 1.3, shoulderY: Y, footY: foot, clawTopY: g.y(16.1), corniceY: g.y(16.6), corniceH: 0.24, corniceHalf: 1.68, apexY: X, crown: 'segment', bell: {band: 0.32, feet: {kind: 'carved', w: 1.5, h: 0.62}, headIn: 0.42, crest: {kind: 'palmette', h: 0.85}, lights: [{s: m, w: 1.22, y: g.p(14.3, 15.75), cols: 2, rows: 1, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => {
        for (const e of [-1, 1]) { volute(t, f.f, m + e * 2.68, g.y(14.95), 0.33, e as -1 | 1, C.stone, {out: 0.1, d: 0.12, back: 0.45}); leaf(t, f.f, m + e * 0.25, g.y(17.05), 0.85, 0.3, e > 0 ? -0.35 : Math.PI + 0.35, 0.09, C.stone, 0.03, 0.05); } lumps(t, f.f, m, g.y(17.1), 0.06, [[0, 0, 0.24, 1, 1.2, 0.6], [-0.42, 0.02, 0.15, 1.3, 1, 0.6], [0.42, 0.02, 0.15, 1.3, 1, 0.6]], C.stone); drawHoistBeam(t, f, m, g.y(16.55), {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.05, hook: {}});
        slab(t, f.f, 1.3, g.y(14.4), 0.5, 2.5, 0.6, C.hard, -3.2); slab(t, f.f, 1.3, g.y(16.9), 0.3, 0.45, 0.3, C.dark, -3.05);
        sills(t, f, c, w, [6.5, 9.6], C.stone); sills(t, f, [c[0], c[2]], w, [12.2], C.stone); sills(t, f, [c[1]], w, [12.0], C.stone); sills(t, f, c.slice(0, 2), w, [2.8], C.stone); longBand(t, f, 0, 4.1, P - 0.12, P + 0.02, 0.1, C.hard); for (const s of [0.4, 2.15]) slab(t, f.f, s, 0.3, 0.28, P - 0.45, 0.07, C.hard, 0);
        // the door's white case under a bowed head
        for (const e of [-1, 1]) slab(t, f.f, D + e * 0.72, 2.4, 0.34, 3.4, 0.16, C.stone, 0); poly(t, f.f, D, 5.76, [[0.98, 0], [0.98, 0.14], [0.6, 0.34], [0.3, 0.5], [-0.3, 0.5], [-0.6, 0.34], [-0.98, 0.14], [-0.98, 0]], 0.3, C.stone, 0); for (const e of [-1, 1]) poly(t, f.f, D, 4.82, ([[-0.4, 0], [-0.36, 0], [0.4, 0.74], [0.36, 0.74]] as P2[]).map(([x, v]): P2 => [e * x, v]), 0.03, C.stone, -0.13);
        stoop(t, f.f, {t0: 4.1, t1: A.L - 0.04, top: 2.35, depth: 1.2, flights: [{t: 4.1, dir: -1, n: 9}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 333: banded brick and stone
    const A = line(R[1][1] as P2, R[1][8] as P2), c = [1.33, 3.37], w = 1.2, y: [number, number, number] = [g.y(12.1), g.y(12.42), g.y(12.65)], G = 1.76, D = 3.82, L = A.L;
    houses.push({k: 1, tag, at: A, wall: C.pink, pui: [g.y(1.9), C.hard],
      wins: [...cells(c, w, [g.p(6.1, 8.2), g.p(9.55, 11.35)], SASH(2, 2, {frame: C.dark, edge: 0.08})), at(G, 1.5, g.p(2.15, 4.65), SASH(2, 2, {frame: C.dark, edge: 0.08})), at(D, 0.82, [1.95, 4.05], DOOR()), at(D, 0.9, [4.25, 5.0], SASH(2, 1, E)), at(1.1, 1.15, [0.85, 1.75], SASH(2, 1, E)), at(2.5, 0.45, [0.85, 1.75], SASH(1, 1, E))],
      shell: {ridge: g.y(14.2), eaves: y[2] - 0.05, run: 0.6, hip: {left: 0.5, right: 0.5}, depth: 10.6}, cornice: {y, proj: 0.4},
      extra: (t, f) => {
        const spans = (y0: number, y1: number, h: number, gaps: P2[], d = 0.05) => { let s = 0; for (const [a, z] of [...gaps, [L, L] as P2]) { if (a - s > 0.08) longBand(t, f, s, a, g.y(y0), g.y(y0) + h, d, C.stone); s = z; } void y1; }, W: P2[] = c.map(s => [s - 0.62, s + 0.62]), GW: P2[] = [[G - 0.78, G + 0.78], [D - 0.5, D + 0.5]];
        for (const h of [3.75, 4.6]) spans(h, 0, 0.15, GW); spans(2.0, 0, 0.14, [[D - 0.45, D + 0.45]], 0.09); for (const h of [7.35, 8.2, 10.6, 11.35]) spans(h, 0, 0.15, W); for (const h of [5.92, 9.36, 11.9]) longBand(t, f, 0, L, g.y(h), g.y(h) + 0.14, 0.12, C.stone); for (const [h, k] of [[5.3, 0.3], [8.85, 0.26], [12.06, 0.0]]) if (k) longBand(t, f, 0, L, g.y(h), g.y(h) + k, 0.05, C.tiles);
        // the stones of the flat arches over the windows
        for (const [s, l, h] of [[c[0], w, 8.35], [c[1], w, 8.35], [c[0], w, 11.5], [c[1], w, 11.5], [G, 1.5, 4.78], [D, 0.9, 5.0]]) for (const q of [-1, 0, 1]) slab(t, f.f, s + q * l * 0.46, g.y(h) + (q ? 0 : 0.06), 0.15, 0.24, 0.08, C.stone, 0); poly(t, f.f, G, g.y(4.68), [[0.75, 0], [0.5, 0.16], [0, 0.24], [-0.5, 0.16], [-0.75, 0]], 0.04, C.tiles, 0);
        slab(t, f.f, 2.35, y[2] + 0.02, 1.15, 1.5, 1.6, C.stone, -1.65); poly(t, f.f, 2.35, y[2] + 1.52, [[0.72, 0], [0.72, 0.1], [0.3, 0.32], [0, 0.42], [-0.3, 0.32], [-0.72, 0.1], [-0.72, 0]], 1.7, C.stone, -1.7); faceWindow(t, f, 2.35, y[2] + 0.28, 0.72, 0.95, -0.05, {frame: C.stone, dark: C.glass}); slab(t, f.f, 2.35, y[2] + 0.36, 0.04, 0.95, 0.03, C.dark, 0.05);
        for (let s = 1.5; s < 4.3; s += 0.2) slab(t, f.f, s, g.y(14.2) - 0.1, 0.03, 0.9, 0.03, C.iron, -1.1); slab(t, f.f, 2.9, g.y(15.0), 2.9, 0.05, 0.06, C.iron, -1.12); for (const s of [0.55, 2.95]) slab(t, f.f, s, 4.2, 0.18, 0.4, 0.2, C.iron, 0.14); slab(t, f.f, G, g.y(2.0), 1.55, 0.22, 0.28, C.iron, 0.05);
        stoop(t, f.f, {t0: 3.35, t1: L - 0.06, top: 1.8, depth: 1.0, flights: [{t: 3.35, dir: -1, n: 7}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 335: the broad black house on its white pui
    const A = line(R[2][1] as P2, R[2][6] as P2), c = [1.22, 3.1, 5.03, 6.97], w = 1.3, L = A.L, T = g.y(5.9), P = g.y(2.0), D = 4.22, y: [number, number, number] = [g.y(14.45), g.y(15.35), g.y(15.7)];
    houses.push({k: 2, tag, at: A, wall: C.black, pui: [T, C.stone],
      wins: [...cells(c, w, [g.p(6.55, 8.75), g.p(9.45, 11.25)], SASH(2, 2, E)), ...cells([c[0], c[3]], w, [g.p(11.95, 13.55)], SASH(2, 1, E)), ...cells(c.slice(1, 3), w, [g.p(12.35, 13.55)], SASH(2, 1, E)), ...cells([1.02, 2.44], 1.22, [g.p(2.2, 5.72)], SASH(2, 2, E)), ...cells([5.98, 7.18], 1.0, [g.p(2.2, 5.72)], SASH(2, 2, E)), at(D, 1.62, [1.65, 4.6], DOOR()), at(D, 1.62, [4.72, 6.1], SASH(1, 1, E)), ...cells([0.7, 1.48, 2.26], 0.52, [[0.95, 1.95]], SASH(2, 1, DF)), at(6.75, 1.6, [0.2, 1.8], DOOR())],
      shell: {ridge: 17.1, eaves: g.y(16.3), run: 0.8, depth: 9.0}, cornice: {y, proj: 0.4},
      extra: (t, f) => {
        longBand(t, f, 0, L, g.y(16.05), g.y(16.22), 0.2, C.stone); longBand(t, f, 0, L, g.y(16.22), g.y(16.36), 0.36, C.stone); for (const s of [1.25, 6.9]) drawHoistBeam(t, f, s, g.y(16.35), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.0, hook: {}});
        sills(t, f, c, w, [6.55, 9.45], C.stone); sills(t, f, [c[0], c[3]], w, [11.95], C.stone); sills(t, f, c.slice(1, 3), w, [12.35], C.stone); for (const s of c) for (const [h, n] of [[6.55, 3], [9.45, 2]]) for (let q = 0; q < n; q++) slab(t, f.f, s, g.y(h) + 0.16 + q * 0.15, w - 0.06, 0.025, 0.04, C.iron, 0.02);
        longBand(t, f, 0, L, T, T + 0.16, 0.2, C.stone); longBand(t, f, 0, L, T + 0.16, T + 0.3, 0.36, C.stone); puiPosts(t, f, [[0.16, 0.3], [3.24, 0.28], [5.24, 0.28], [L - 0.14, 0.26]], P + 0.12, T, C.stone, 0.12); for (const [a, z] of [[0, 3.25], [5.2, L]] as P2[]) longBand(t, f, a, z, P, P + 0.12, 0.16, C.stone); longBand(t, f, 0, 0.4, 0, P, 0.06, C.hard); longBand(t, f, 2.56, 3.2, 0, P, 0.06, C.hard); longBand(t, f, 0.4, 2.56, 0, 0.9, 0.06, C.hard); longBand(t, f, 0.4, 2.56, 2.0, P, 0.06, C.hard);
        // the fan over the double door
        { const q = (i: number, r: number): P2 => [r * Math.cos(Math.PI * i / 12), r * Math.sin(Math.PI * i / 12)]; for (let i = 0; i < 12; i++) poly(t, f.f, D, 4.82, [q(i, 0.62), q(i, 0.68), q(i + 1, 0.68), q(i + 1, 0.62)], 0.04, C.stone, -0.12); } for (const e of [-1, 1]) poly(t, f.f, D, 4.8, ([[0.0, 0], [0.06, 0], [0.6, 1.2], [0.54, 1.2]] as P2[]).map(([x, v]): P2 => [e * x, v]), 0.04, C.stone, -0.12); slab(t, f.f, D, 1.7, 0.05, 2.8, 0.04, C.iron, -0.12); slab(t, f.f, 5.24, 4.3, 0.24, 0.5, 0.26, C.iron, 0.14);
        stoop(t, f.f, {t0: 3.3, t1: 5.6, top: 1.5, depth: 1.2, flights: [{t: 3.3, dir: -1, n: 6}], stone: C.hard, rail: C.iron});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
