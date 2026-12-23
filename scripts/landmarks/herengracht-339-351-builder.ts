import type {BuildingTools} from './cultural-builders';
import {letters, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {clipRing, lumps, stoop} from './canal-front-kit';
import {crest} from './canal-gables';
import {canalRow, photoGrid, puiPosts, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-339-351-footprints.json';

/**
 * Herengracht 339 to 351, seen from the canal left to right, five fronts, most of them the Ambassade Hotel: a brown house under a cream swept gable; the
 * grey plastered house with the hotel's name (one outline with 339 on the map, cut at the bend in its front); a brick bell gable without stone; four bays
 * under a white lijst and a pyramid of red tiles; and a bell gable edged in stone with red loft shutters. Places and heights off the car of 6 February
 * 2023 across the water (TMX7316010203-002961_pano_0026_000127), raised 0.15 m to the pavement; ground floors off the street cars of 2017, 2019 and 2023.
 */
const C = {brown: 'brick', cream: 'blue', grey: 'bronze', warm: 'ochre', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'red', roof: 'slate', iron: 'gold', glass: 'glass', shutter: 'pink'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.1}, S = {edge: 0.09, bar: 0.04};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-273', g = photoGrid(0, 0.15), R = source.nativeRings, front = (a: number[], z: number[]) => line(a as P2, z as P2);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
const anchors = (t: BuildingTools, f: FR, ss: number[], ys: number[]) => { for (const s of ss) for (const y of ys) slab(t, f.f, s, g.y(y), 0.05, 0.5, 0.05, C.dark, 0); };

export function buildHerengracht339351(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 339: the cream gable
    const A = front(R[0][2], R[0][5]), c = [0.92, 2.48, 4.02], w = 1.1, m = 2.42, foot = g.y(14.85), D = 0.74, P = g.y(2.5), side = ([[2.38, 15.8], [2.12, 15.85], [1.8, 16.12], [1.55, 16.5], [1.38, 16.92], [1.36, 17.0], [1.06, 17.02], [0.95, 17.3], [0.75, 17.55], [0.52, 17.7], [0.46, 17.72], [0.46, 17.9]] as P2[]).map(([x, y]): P2 => [x, g.y(y)]);
    houses.push({k: 0, tag, at: A, wall: C.cream, pui: [foot, C.brown],
      wins: [...cells(c, w, [g.p(7.15, 9.45), g.p(10.3, 12.1)], SASH(4, 4, S)), ...cells([c[0], c[2]], w, [g.p(13.1, 14.25)], SASH(4, 2, S)), at(c[1], w, g.p(12.95, 14.25), SASH(2, 1, E)), ...cells(c.slice(1), 1.02, [g.p(2.7, 6.1)], SASH(4, 7, S)), at(D, 0.86, [2.2, 4.3], DOOR()), at(D, 0.86, [4.45, 6.2], SASH(3, 4, S))],
      shell: {ridge: 17.3, depth: 10.6}, gable: {axis: m, neckHalf: 0.95, shoulderY: g.y(15.0), footY: foot, clawTopY: g.y(17), corniceY: g.y(17.7), corniceH: 0.1, corniceHalf: 0.6, apexY: g.y(17.9), crown: 'segment', hoist: g.y(16.75), step: {swept: true, coping: 0.12, steps: side}},
      extra: (t, f) => {
        faceWindow(t, f, m, g.y(15.05), 0.5, 0.88, 0.01, {frame: C.stone, dark: C.glass}); slab(t, f.f, m, g.y(15.05) + 0.1, 0.04, 0.84, 0.03, C.stone, 0.11); for (const [y, l] of [[14.93, 1.25], [16.12, 1.2], [16.5, 1.35]]) slab(t, f.f, m, g.y(y), l, 0.09, 0.12, C.stone, 0); for (const e of [-1, 1]) { slab(t, f.f, m + e * 1.22, g.y(16.92), 0.4, 0.12, 0.12, C.stone, 0); slab(t, f.f, m + e * 2.2, g.y(15.78), 0.38, 0.12, 0.14, C.stone, 0); }
        longBand(t, f, 0.02, A.L, foot - 0.03, foot + 0.06, 0.07, C.cream); sills(t, f, c, w, [7.15, 10.3], C.stone); sills(t, f, [c[0], c[2]], w, [13.1], C.stone); sills(t, f, [c[1]], w, [12.95], C.stone); sills(t, f, c.slice(1), 1.02, [2.7], C.stone); anchors(t, f, [1.7, 3.25], [6.4, 9.6, 12.3]);
        longBand(t, f, 1.22, A.L, 0, P, 0.05, C.hard); longBand(t, f, 1.22, A.L, P, P + 0.1, 0.13, C.hard); for (const s of [2.55, 3.95]) { faceWindow(t, f, s, 0.72, 1.02, 1.15, 0.05, {frame: C.stone, dark: C.glass}); for (const q of [-0.17, 0.17]) slab(t, f.f, s + q, 0.8, 0.04, 1.14, 0.03, C.stone, 0.15); slab(t, f.f, s, 1.4, 1.02, 0.04, 0.035, C.stone, 0.15); }
        slab(t, f.f, 1.62, 3.0, 0.36, 0.52, 0.07, C.stone, 0); slab(t, f.f, 1.62, 3.05, 0.27, 0.4, 0.02, C.iron, 0.07); stoop(t, f.f, {t0: 0.12, t1: 1.25, top: 2.1, depth: 1.05, flights: [{t: 1.25, dir: 1, n: 9}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 341: the grey front with the name
    const A = front(R[0][5], R[0][6]), c = [0.95, 2.48, 4.03], w = 0.98, y: [number, number, number] = [g.y(15.05), g.y(15.6), g.y(16.0)], P = g.y(2.95);
    houses.push({k: 1, tag, at: A, wall: C.grey, pui: [P, C.hard],
      wins: [...cells(c, w, [g.p(3.2, 6.4)], SASH(4, 7, S)), ...cells(c, w, [g.p(7.35, 9.65), g.p(10.5, 12.2)], SASH(4, 4, S)), ...cells([c[0], c[2]], w, [g.p(13.1, 14.45)], SASH(3, 3, S)), at(c[1], w, g.p(12.85, 14.45), SASH(2, 1, E)), at(c[0], 1.0, [0.12, 1.75], DOOR()), at(c[0], 1.0, [1.88, 2.2], SASH(4, 1, S)), ...cells(c.slice(1), 1.0, [[0.85, 2.15]], SASH(4, 3, S))],
      shell: {ridge: 17.0, eaves: y[2] - 0.05, run: 2.4, hip: {left: 1.7, right: 1.7}, depth: 10.8}, cornice: {y, proj: 0.5, consoles: [0.18, 1.7, 3.25, A.L - 0.2]}, roof: C.tile,
      extra: (t, f) => { sills(t, f, c, w, [7.35, 10.5], C.hard); sills(t, f, [c[0], c[2]], w, [13.1], C.hard); longBand(t, f, 0, A.L, P, P + 0.1, 0.1, C.grey); longBand(t, f, 0, A.L, P - 0.72, P - 0.64, 0.06, C.hard); letters(t, f.f, 'AMBASSADE HOTEL', 2.5, 2.62, 0.03, 0.036, 0.02, C.iron, 0.04); slab(t, f.f, 1.95, y[2], 0.4, 0.75, 0.5, C.stone, -0.9); slab(t, f.f, 1.95, y[2] + 0.75, 0.56, 0.1, 0.66, C.stone, -0.98);
        for (const s of c) for (const q of [0.2, 0.36]) slab(t, f.f, s, g.y(3.2) + q, w - 0.08, 0.025, 0.04, C.iron, 0.02); slab(t, f.f, 0.1, 2.9, 0.22, 0.42, 0.24, C.iron, 0.18); }});
  }
  { // ---- 345: a brick bell gable without stone
    const A = front(R[1][1], R[1][2]), c = [0.86, 2.42, 3.96], m = 2.42, w = [0.96, 1.4, 0.96], foot = g.y(13.15), side = ([[2.4, 13.3], [2.05, 13.33], [1.65, 13.6], [1.35, 14.0], [1.1, 14.5], [0.98, 15.0], [0.92, 15.48], [0.98, 15.5], [0.95, 15.6], [0.8, 15.88], [0.58, 16.1], [0.32, 16.22], [0.2, 16.24]] as P2[]).map(([x, y]): P2 => [x, g.y(y)]);
    const row = (y: P2) => c.map((s, i) => at(s, w[i], y, SASH(i === 1 ? 4 : 2, 4, S)));
    houses.push({k: 2, tag, at: A, wall: C.warm, pui: [0.55, C.hard],
      wins: [...row(g.p(2.75, 4.65)), ...row(g.p(5.9, 7.75)), ...row(g.p(8.95, 10.7)), at(m, 1.32, g.p(11.85, 13.0), SASH(4, 3, S)), at(3.98, 0.9, [0.62, 2.6], DOOR()), at(1.88, 2.45, [0.75, 2.2], SASH(6, 3, S))],
      shell: {ridge: 15.6, depth: 8.6}, gable: {axis: m, neckHalf: 0.95, shoulderY: g.y(13.3), footY: foot, clawTopY: g.y(15.4), corniceY: g.y(16), corniceH: 0.1, corniceHalf: 0.6, apexY: g.y(16.3), crown: 'segment', step: {swept: true, coping: 0.06, steps: side}},
      extra: (t, f) => {
        faceWindow(t, f, m, g.y(13.72), 0.42, 0.44, 0.01, {frame: C.stone, dark: C.glass}); slab(t, f.f, m, g.y(13.62), 0.72, 0.1, 0.13, C.stone, 0); drawHoistBeam(t, f, m, g.y(15.05), {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.02, hook: {}});
        for (const e of [-1, 1]) { slab(t, f.f, m + e * 2.24, g.y(13.3) + 0.06, 0.32, 0.34, 0.5, C.dark, -0.42); slab(t, f.f, m + e * 0.98, g.y(15.48), 0.2, 0.08, 0.55, C.dark, -0.47); } lumps(t, f.f, m, g.y(16.36), 0.02, [[0, 0, 0.2, 1.1, 0.8, 0.6], [-0.22, -0.08, 0.12, 1, 0.8, 0.6], [0.22, -0.08, 0.12, 1, 0.8, 0.6]], C.dark);
        for (const y of [2.75, 5.9, 8.95]) c.forEach((s, i) => sills(t, f, [s], w[i], [y], C.stone)); sills(t, f, [m], 1.32, [11.85], C.stone); for (const q of [-0.41, 0.41]) slab(t, f.f, 1.88 + q, 0.75, 0.13, 1.45, 0.06, C.stone, -0.08); slab(t, f.f, 3.98, 0, 1.2, 0.3, 0.75, C.hard, 0); slab(t, f.f, 3.98, 0.3, 1.1, 0.28, 0.4, C.hard, 0); anchors(t, f, [0.1, A.L - 0.1], [7.6, 10.7]);
      }});
  }
  { // ---- 347 and 349: four bays behind one lijst
    const A = front(R[2][1], R[2][3]), c = [0.9, 2.4, 3.86, 5.33], w = 1.12, T = g.y(2.35), y: [number, number, number] = [g.y(11.05), g.y(11.75), g.y(12.05)], m = 3.1, n: Col = C.stone;
    houses.push({k: 3, tag, at: A, wall: C.brown, pui: [T, n],
      wins: [...cells(c, w, [g.p(3.0, 4.95), g.p(5.9, 7.85), g.p(8.85, 10.4)], SASH(2, 2, {...E, frame: C.dark, edge: 0.06})), at(c[0], 1.1, [0.5, 2.15], SASH(1, 1, DF)), at(c[1], 1.02, [0.12, 2.15], DOOR()), ...cells(c.slice(2), 1.1, [[0.5, 2.15]], SASH(2, 1, DF))],
      shell: {ridge: 14.95, eaves: y[2] - 0.05, run: 2.9, hip: {left: 2.9, right: 2.9}, depth: 8.2}, cornice: {y, proj: 0.4}, roof: C.tile,
      extra: (t, f) => {
        for (const s of c) for (const [a, z] of [[3.0, 4.95], [5.9, 7.85], [8.85, 10.4]]) { slab(t, f.f, s, g.y(z), w + 0.06, 0.1, 0.07, C.stone, 0); slab(t, f.f, s, g.y(a) - 0.14, w + 0.12, 0.13, 0.12, C.stone, 0); }
        for (const s of [1.85, 4.75]) { slab(t, f.f, s, y[0] + 0.32, 0.55, 0.2, 0.05, C.dark, 0.05); } anchors(t, f, [1.65, 3.13, 4.6], [5.15, 8.05]);
        slab(t, f.f, m, y[2] + 0.02, 1.2, 1.28, 2.4, C.stone, -2.6); slab(t, f.f, m, y[2] + 1.3, 1.44, 0.12, 2.5, C.stone, -2.6); faceWindow(t, f, m, y[2] + 0.12, 0.82, 0.95, -0.2, {frame: C.stone, dark: C.glass}); slab(t, f.f, m, y[2] + 0.2, 0.04, 0.95, 0.03, C.dark, -0.1); for (const e of [-1, 1]) poly(t, f.f, m + e * 0.6, y[2] + 0.02, ([[0, 0], [0.38, 0], [0.36, 0.22], [0.2, 0.42], [0.12, 0.75], [0.2, 0.98], [0, 1.02]] as P2[]).map(([x, v]): P2 => [e * x, v]), 0.12, C.stone, -0.32); drawHoistBeam(t, f, m, y[2] + 1.85, {c: C.stone, hookC: C.dark, reach: 0.6, out: -0.3, hook: {}});
        longBand(t, f, 0, A.L, T, T + 0.12, 0.2, n); longBand(t, f, 0, A.L, T + 0.12, T + 0.2, 0.3, n); puiPosts(t, f, [[0.16, 0.24], [1.65, 0.26], [3.13, 0.26], [4.6, 0.26], [A.L - 0.14, 0.22]], 0.05, T, n, 0.1); longBand(t, f, 0, 1.6, 0, 0.3, 0.07, C.hard); longBand(t, f, 3.2, A.L, 0, 0.3, 0.07, C.hard);
      }});
  }
  { // ---- 351: the bell gable edged in stone, with red shutters
    const A = front(R[3][2], R[3][6]), c = [1.18, 3.02, 4.82], m = 3.02, w = 1.22, foot = g.y(13.78), D = 4.85, P = g.y(2.6);
    houses.push({k: 4, tag, at: A, wall: C.warm, pui: [P, C.hard],
      wins: [...cells(c, w, [g.p(6.3, 8.35), g.p(9.15, 10.8)], SASH(2, 2, E)), ...cells([c[0], c[2]], w, [g.p(12.0, 13.2)], SASH(2, 2, E)), at(c[1], w, g.p(11.85, 13.2), SASH(2, 1, E)), ...cells(c.slice(0, 2), w, [g.p(3.05, 5.2)], SASH(2, 2, E)), at(D, 0.94, [2.1, 4.65], DOOR()), at(D, 0.94, [4.78, 5.25], SASH(3, 1, E)), ...cells(c.slice(0, 2), 1.18, [[0.9, 2.05]], SASH(2, 2, E))],
      shell: {ridge: 15.9, depth: 8.7}, gable: {axis: m, neckHalf: 1.06, shoulderY: g.y(13.95), footY: foot, clawTopY: g.y(15.75), corniceY: g.y(16.12), corniceH: 0.16, corniceHalf: 1.26, apexY: g.y(16.75), crown: 'segment', hoist: g.y(15.6), bell: {band: 0.15, feet: {kind: 'vase', h: 0.5}, lights: [{s: m, w: 0.86, y: g.p(13.95, 14.98), cols: 1, rows: 1, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => {
        for (const e of [-1, 1]) slab(t, f.f, m + e * 0.68, g.y(13.98), 0.42, 0.98, 0.06, C.shutter, 0); lumps(t, f.f, m, g.y(16.72), 0.3, [[0, 0, 0.26, 1, 1, 0.5], [-0.34, -0.06, 0.18, 1.2, 0.8, 0.5], [0.34, -0.06, 0.18, 1.2, 0.8, 0.5]], C.stone); crest(t, f.f, m, g.y(16.9), 0.4, 'palmette', C.stone, 0.2);
        sills(t, f, c, w, [6.3, 9.15], C.stone); sills(t, f, [c[0], c[2]], w, [12.0], C.stone); sills(t, f, [c[1]], w, [11.85], C.stone); sills(t, f, c.slice(0, 2), w, [3.05], C.stone); for (const s of c) for (const q of [0.18, 0.34]) slab(t, f.f, s, g.y(6.3) + q, w - 0.05, 0.025, 0.04, C.iron, 0.02); anchors(t, f, [2.08, 3.95], [5.4, 8.5, 11.1, 13.2]);
        for (const e of [-1, 1]) slab(t, f.f, D + e * 0.62, 2.1, 0.24, 3.2, 0.13, C.stone, 0); slab(t, f.f, D, 5.32, 1.55, 0.2, 0.2, C.stone, 0); slab(t, f.f, D, 5.52, 1.75, 0.12, 0.36, C.stone, 0); lumps(t, f.f, D, 5.78, 0.1, [[0, 0, 0.17, 1, 1, 0.6], [-0.25, -0.07, 0.12, 1.4, 0.7, 0.6], [0.25, -0.07, 0.12, 1.4, 0.7, 0.6]], C.stone); slab(t, f.f, 3.98, 4.3, 0.22, 0.42, 0.24, C.iron, 0.16);
        longBand(t, f, 0, 4.1, P - 0.02, P + 0.1, 0.1, C.hard); stoop(t, f.f, {t0: 4.12, t1: A.L, top: 2.0, depth: 1.1, flights: [{t: 4.12, dir: -1, n: 8}], stone: C.hard, rail: C.iron});
      }});
  }
  // 339 and 341 are one outline: cut along their party wall, square to the front's bend
  const row = source as unknown as RowSource, p = R[0][5], q = [R[0][7][0] - R[0][6][0], R[0][7][1] - R[0][6][1]], side = (e: number) => clipRing(R[0], v => e * ((v[1] - p[1]) * q[0] - (v[0] - p[0]) * q[1]));
  const rings = [side(-1), side(1), R[1], R[2], R[3]], of = [0, 0, 1, 2, 3], all = of.flatMap((k, r) => row.surfaces.flatMap((v, i) => (row.surfacePand[i] === k ? [{v, r}] : [])));
  canalRow(b, {nativeRings: rings, surfaces: all.map(o => o.v), surfacePand: all.map(o => o.r)}, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.roof});
}
