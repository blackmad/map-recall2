import type {BuildingTools} from './cultural-builders';
import {letters, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {along, cells, line} from './canal-monument-row-kit';
import {clipRing, lumps} from './canal-front-kit';
import {canalRow, lijst, paneKinds, photoGrid, puiPosts, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-255-261-footprints.json';

/**
 * Prinsengracht 255 to 261, seen from the canal left to right: a bell gable and a black house with a hoisting hatch through its lijst, over one white
 * board that reads J. Rappange, makelaar, assuradeur, aannemer; a plain house of three bays; and a pointed warehouse gable with two arched loading doors.
 * The map puts the wall between 257 and 259 0.6 m too far along; the houses are cut where the photo shows them. Places and heights off the boat of 22
 * January 2021 (TMX7316010203-001974_pano_0000_000338), raised 0.45 m to the pavement; ground floors off the street cars of 2016, 2020 and 2023. The
 * lunch room in the cellar of 261 is a plain door.
 */
const C = {brown: 'brick', black: 'bronze', warm: 'ochre', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.1};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-299', g = photoGrid(0, 0.45), R = source.nativeRings, ROW = line(R[0][0] as P2, R[1][1] as P2), CUT = [6.6, 12.42] as const;
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
const anchors = (t: BuildingTools, f: FR, ss: number[], ys: number[]) => { for (const s of ss) for (const y of ys) slab(t, f.f, s, g.y(y), 0.05, 0.5, 0.05, C.dark, 0); };
const board = (t: BuildingTools, f: FR, text: string, s: number) => { longBand(t, f, 0, f.len, g.y(2.2), g.y(2.85), 0.16, C.stone); longBand(t, f, 0, f.len, g.y(2.85), g.y(2.94), 0.24, C.stone); letters(t, f.f, text, s, g.y(2.4), 0.16, 0.036, 0.02, C.iron, 0.04); };

export function buildPrinsengracht255261(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 255: the bell gable
    const A = line(ROW.A, along(ROW, CUT[0])), L = A.L, c = [1.3, 3.32, 5.32], w = 1.5, m = 3.3, foot = g.y(11.92), T = g.y(2.2);
    houses.push({k: 0, tag, at: A, wall: C.brown, pui: [T, C.hard],
      wins: [...cells(c, w, [g.p(3.1, 5.1), g.p(6.1, 8.12), g.p(9.15, 11.12)], SASH(2, 3, {edge: 0.14})), at(2.2, 2.9, [0.4, 2.35], SASH(4, 2, DF)), at(4.9, 0.95, [0.12, 2.0], DOOR()), at(4.9, 0.95, [2.1, 2.42], SASH(1, 1, DF))],
      shell: {ridge: 15.0, depth: 20}, gable: {axis: m, neckHalf: 1.26, shoulderY: g.y(12.08), footY: foot, clawTopY: g.y(14.1), corniceY: g.y(14.5), corniceH: 0.12, corniceHalf: 1.4, apexY: g.y(15.2), crown: 'segment', hoist: g.y(14.35), bell: {band: 0.12, headIn: 0.45, feet: {kind: 'vase', h: 0.4}, lights: [{s: m, w: 1.02, y: g.p(12.12, 13.45), cols: 2, rows: 3, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => { lumps(t, f.f, m, g.y(15.22), 0.2, [[0, 0, 0.2, 1.2, 0.8, 0.5], [-0.24, -0.06, 0.12, 1.2, 0.8, 0.5], [0.24, -0.06, 0.12, 1.2, 0.8, 0.5]], C.stone); sills(t, f, c, w, [3.1, 6.1, 9.15], C.stone); board(t, f, 'J.RAPPANGE MAKELAAR', 3.5); puiPosts(t, f, [[0.35, 0.62], [3.98, 0.56], [5.95, 0.9]], 0.04, T, C.hard, 0.06); }});
  }
  { // ---- 257: the black house, a hatch through its lijst
    const A = line(along(ROW, CUT[0]), along(ROW, CUT[1])), L = A.L, c = [1.28, 3.0, 4.72], w = 1.26, T = g.y(2.2), m = 2.95, bow = (v: Win): Win => ({...v, head: {spring: v.y[1] - 0.12, segmental: true}});
    houses.push({k: 1, tag, at: A, wall: C.black, pui: [T, C.hard],
      wins: [...cells(c, w, [g.p(3.1, 5.08), g.p(6.15, 8.3), g.p(9.65, 11.45), g.p(12.65, 14.35)], SASH(2, 2, E)).map(bow), at(1.0, 1.3, [0.12, 2.3], DOOR()), at(3.75, 2.9, [0.3, 2.35], SASH(5, 3, DF))],
      shell: {ridge: 17.4, eaves: g.y(17.05), run: 3, depth: 20.4},
      extra: (t, f) => {
        const y = (v: number) => g.y(v); slab(t, f.f, m, y(15.44), 1.24, 1.56, 0.45, C.dark, -0.4); slab(t, f.f, m, y(16.2), 1.24, 0.05, 0.03, C.iron, 0.05); for (const T of [[0, m - 0.68], [m + 0.68, L]] as P2[]) { lijst(t, f, {y: [y(15.25), y(15.98), y(16.4)], proj: 0.42, t: T}, C.stone); longBand(t, f, T[0], T[1], y(16.4), y(16.72), 0.12, C.stone); }
        for (const e of [-1, 1]) slab(t, f.f, m + e * 0.72, y(15.25), 0.22, 2.0, 0.16, C.stone, 0); longBand(t, f, m - 0.6, m + 0.6, y(15.25), y(15.44), 0.12, C.stone); slab(t, f.f, m, y(17.0), 1.7, 0.36, 0.7, C.stone, -0.55); poly(t, f.f, m, y(17.36), [[1.02, 0], [1.02, 0.14], [0.2, 0.62], [-0.2, 0.62], [-1.02, 0.14], [-1.02, 0]], 0.95, C.stone, -0.6); for (const e of [-1, 1]) poly(t, f.f, m + e * 0.83, y(16.74), ([[0, 0], [0.32, 0], [0.1, 0.16], [0, 0.5]] as P2[]).map(([x, v]): P2 => [e * x, v]), 0.12, C.stone, 0); drawHoistBeam(t, f, m, y(17.3), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.1, hook: {}});
        sills(t, f, c, w, [3.1, 6.15, 9.65, 12.65], C.stone); anchors(t, f, [0.2, 2.14, 3.86, 5.6], [5.35, 8.6]); board(t, f, 'ASSURADEUR-AANNEMER', 2.7); puiPosts(t, f, [[0.14, 0.26], [1.98, 0.6], [L - 0.27, 0.5]], 0.04, T, C.hard, 0.06);
      }});
  }
  { // ---- 259: three plain bays
    const A = line(along(ROW, CUT[1]), R[1][1] as P2), L = A.L, c = [1.05, 2.72, 4.38], w = 1.3, T = g.y(2.75), y: [number, number, number] = [g.y(12.4), g.y(12.95), g.y(13.25)];
    houses.push({k: 2, tag, at: A, wall: C.warm, pui: [T, C.hard],
      wins: [...cells(c, w, [g.p(3.7, 5.75), g.p(6.7, 8.8), g.p(9.75, 11.92)], SASH(2, 3, E)), at(0.88, 0.85, [0.12, 2.2], DOOR()), at(0.88, 0.85, [2.35, 2.95], SASH(1, 1, DF)), at(2.0, 0.55, [1.1, 2.95], SASH(1, 1, DF)), retailBay(3.95, 2.6, [0.3, 2.95], {signs: {main: {y0: 3.02, y1: 3.26, outM: 0.08}}})],
      shell: {ridge: 14.0, eaves: y[2] - 0.05, run: 3, depth: 20.8}, cornice: {y, proj: 0.4},
      extra: (t, f) => { sills(t, f, c, w, [3.7, 6.7, 9.75], C.hard); longBand(t, f, 0, L, T, T + 0.28, 0.14, C.stone); longBand(t, f, 0, L, T + 0.28, T + 0.38, 0.26, C.stone); puiPosts(t, f, [[0.18, 0.3], [1.5, 0.2], [2.44, 0.2], [L - 0.14, 0.24]], 0.04, T, C.hard, 0.05); drawHoistBeam(t, f, 2.75, g.y(13.05), {c: C.stone, hookC: C.dark, reach: 1.1, out: 0.1, hook: {}}); }});
  }
  { // ---- 261: the pointed warehouse gable
    const A = line(R[2][0] as P2, R[2][7] as P2), L = A.L, m = 2.92, foot = g.y(11.85), side = ([[L / 2 - 0.02, 11.98], [2.42, 12.4], [0.56, 15.02], [0.46, 15.04], [0.46, 15.6], [0.53, 15.62], [0.53, 15.8]] as P2[]).map(([x, v]): P2 => [x, g.y(v)]);
    houses.push({k: 3, tag, at: A, wall: C.brown,
      wins: [at(m, 1.12, g.p(10.3, 11.8), {...SASH(1, 3, E)}, {head: {spring: g.y(11.35), segmental: false}} as never), at(m, 1.12, g.p(8.1, 9.8), DOOR()), ...cells([1.42, 4.42], 0.52, [g.p(10.95, 11.6)], SASH(1, 1, DF)), ...cells([0.95, 4.9], 0.52, [g.p(8.8, 9.65)], SASH(1, 1, DF)), ...cells([1.42, 2.92, 4.42], 1.4, [g.p(5.6, 7.25)], SASH(3, 2, E)), at(0.95, 0.92, g.p(2.35, 4.25), SASH(2, 1, DF)), at(0.95, 0.92, [0.12, 2.6], DOOR()), at(2.7, 1.15, [2.1, 4.7], DOOR()), at(4.85, 0.55, g.p(3.15, 4.3), SASH(1, 2, DF)), at(2.7, 1.1, [0.5, 1.6], SASH(4, 2, E)), retailBay(4.75, 1.5, [0.08, 1.92], {signs: {main: {y0: 2.05, y1: 2.4, outM: 0.12}}})],
      shell: {ridge: 15.05, depth: 21.2}, gable: {axis: L / 2, neckHalf: 0.5, shoulderY: g.y(11.98), footY: foot, clawTopY: g.y(15), corniceY: g.y(15.5), corniceH: 0.1, corniceHalf: 0.55, apexY: g.y(15.8), crown: 'segment', hoist: g.y(14.2), step: {swept: true, coping: 0.07, steps: side}},
      extra: (t, f) => {
        for (const e of [-1, 1]) { slab(t, f.f, m + e * 0.74, g.y(10.15), 0.26, 1.98, 0.12, C.stone, 0); slab(t, f.f, m + e * 0.74, g.y(7.72), 0.26, 2.36, 0.12, C.stone, 0); } slab(t, f.f, m, g.y(12.12), 1.86, 0.18, 0.2, C.stone, 0); slab(t, f.f, m, g.y(9.92), 1.22, 0.3, 0.1, C.stone, 0); slab(t, f.f, m, g.y(7.72), 1.22, 0.3, 0.1, C.stone, 0);
        for (const e of [-1, 1]) poly(t, f.f, m, g.y(11.35), ([[0.56, 0], [0.62, 0], [0.62, 0.72], [0, 0.72], [0, 0.58], [0.3, 0.48], [0.49, 0.28]] as P2[]).map(([x, v]): P2 => [e * x, v]), 0.08, C.stone, 0.0); for (let q = -0.45; q < 0.5; q += 0.15) slab(t, f.f, m + q, g.y(8.12), 0.04, 0.8, 0.05, C.stone, 0.04); slab(t, f.f, m, g.y(8.92), 1.1, 0.06, 0.08, C.stone, 0.03);
        slab(t, f.f, m, g.y(7.34), 4.66, 0.24, 0.1, C.dark, 0); slab(t, f.f, m, g.y(5.42), 4.6, 0.12, 0.14, C.stone, 0); for (const q of [0.95, 4.85]) slab(t, f.f, q, g.y(4.32), q < 2 ? 1.05 : 0.7, 0.1, 0.05, C.dark, 0); anchors(t, f, [0.35, L - 0.35], [9.7, 4.6]); slab(t, f.f, 2.7, 1.86, 1.5, 0.14, 0.3, C.hard, 0); for (const e of [-1, 1]) slab(t, f.f, 4.75 + e * 0.82, 0.1, 0.12, 1.9, 0.08, C.stone, 0); slab(t, f.f, 4.75, 2.0, 1.76, 0.12, 0.08, C.stone, 0);
      }});
  }
  // the first outline holds two houses and the start of a third: cut it along the party walls the photo shows, every piece with both outlines' surfaces
  const row = source as unknown as RowSource, side = (r: number[][], s: number, e: number) => clipRing(r, ([x, z]) => e * ((x - ROW.A[0]) * ROW.U[0] + (z - ROW.A[1]) * ROW.U[1] - s)), P = along(ROW, CUT[1]), back = R[0][5], up = R[0][6], l = Math.hypot(up[0] - back[0], up[1] - back[1]), d = (R[0][4][0] - P[0]) * ROW.U[0] + (R[0][4][1] - P[1]) * ROW.U[1];
  const rings = [side(R[0], CUT[0], -1), side(side(R[0], CUT[0], 1), CUT[1], -1), [P, ...R[1].slice(1, 6), [back[0] + (up[0] - back[0]) * d / l, back[1] + (up[1] - back[1]) * d / l]], R[2]];
  const of = [[0, 1], [0, 1], [0, 1], [2]], all = of.flatMap((ks, r) => row.surfaces.flatMap((v, i) => (ks.includes(row.surfacePand[i]) ? [{v, r}] : [])));
  canalRow(b, {nativeRings: rings, surfaces: all.map(o => o.v), surfacePand: all.map(o => o.r)}, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
