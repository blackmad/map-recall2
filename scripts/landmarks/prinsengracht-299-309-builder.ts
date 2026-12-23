import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {stoop} from './canal-front-kit';
import {anchors, canalRow, cutOutline, doorSteps, leafDoor, lidDormer, photoGrid, plainFronts, puiPosts, rowParts, stretch, weldCorners, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-299-309-footprints.json';

/**
 * Prinsengracht 299 to 309, six fronts of about 1720 which the map draws as one outline, from the left: a sandstone bell with a loaf of carving under it and
 * vases; a neck gable with garlands and a round head; a rich bell with carved feet and a crest; a white-edged bell with a crest; a tall neck gable of five
 * storeys; and the low black coach house 309 with its gate. Upper floors off the boat of 22 January 2021 (TMX7316010203-001974_pano_0000_000580 and 582),
 * raised 0.25 m (checked on the cars of March 2021 and February 2023 from the other quay); doors and stoops off the street car of June 2025.
 */
const C = {brick: 'bronze', warm: 'pink', black: 'greyBrick', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', wood: 'copper'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), S = {edge: 0.1, bar: 0.045}, DF = {frame: C.dark, edge: 0.07};
type P2 = [number, number];
type FR = Parameters<typeof longBand>[1];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const g = photoGrid(0, 0.25), Y = g.y, tag = 'w01-274', A = line([-3.74, -20.39], [-6.05, 19.06]), CUTS = [6.43, 11.9, 17.75, 23.2, 29.1];
/** the stoop of 309, which the map draws as wall */ const own = source as unknown as RowSource, src = weldCorners({...own, nativeRings: own.nativeRings.map(r => r.filter(p => p[0] > -7))}, 0.09);
const raw = cutOutline(plainFronts(src, [{k: 0, at: A}], 0.6), 0, A, CUTS), front = (i: number) => stretch(A, i ? CUTS[i - 1] : 0, CUTS[i] ?? A.L);

export function buildPrinsengracht299309(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill} = rowParts(g.y, C);
  /** white cases round a row of windows */
  const cased = (t: BuildingTools, f: FR, c: number[], w: number, rows: P2[]) => { for (const [a, z] of rows) for (const s of c) for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.06), a, 0.12, z - a, 0.06, C.stone, 0); };
  const foot = (t: BuildingTools, f: FR, y: number) => longBand(t, f, 0, f.len, y - 0.06, y + 0.06, 0.1, C.hard);
  /** a door in a white case, its stoop on the side given */
  const portal = (t: BuildingTools, f: FR, s: number, w: number, sillY: number, leaf: number, top: number, side: -1 | 0 | 1, col: Col) => {
    puiPosts(t, f, [[s - w / 2 - 0.2, 0.32], [s + w / 2 + 0.2, 0.32]], sillY - 0.05, top - 0.35, C.stone, 0.16); slab(t, f.f, s, top - 0.35, w + 0.8, 0.28, 0.2, C.stone, 0); slab(t, f.f, s, top - 0.07, w + 1.05, 0.14, 0.4, C.stone, 0); slab(t, f.f, s, leaf, w, 0.14, 0.08, C.stone, 0); leafDoor(t, f, s, w, [sillY, leaf], col, 0.18); if (side) doorSteps(t, f, s, w + 0.3, sillY - 0.05, side, C);
  };
  /** an oval of thin bars in a transom light */
  const oval = (t: BuildingTools, f: FR, s: number, y: number, rx: number, ry: number) => { const n = 14, p = (k: number, d: number): P2 => [(rx - d) * Math.cos(2 * Math.PI * k / n), (ry - d) * Math.sin(2 * Math.PI * k / n)]; for (let k = 0; k < n; k++) poly(t, f.f, s, y, [p(k, 0), p(k + 1, 0), p(k + 1, 0.05), p(k, 0.05)], 0.05, C.stone, -0.06); };
  const loft = (s: number, w: number, y: P2, cols = 1, rows = 1) => [{s, w, y, cols, rows, depth: 0.06, sill: C.stone}];
  { // ---- 299: the sandstone bell
    const F = front(0), L = F.L, c = [1.15, 3.2, 5.2], w = 1.4, m = 3.2, rows = [g.p(5.95, 8.0), g.p(8.95, 10.5), g.p(11.35, 12.75)], sh = Y(14.35);
    houses.push({k: 0, tag, at: F, wall: C.stone, layers: [[1.75, C.hard], [Y(13.62), C.brick]],
      wins: [...cells([c[0], c[2]], w, rows, SASH(4, 3, {...S, bar: 0.035})), at(m, w, rows[0], SASH(4, 3, {...S, bar: 0.035})), at(m, w, rows[1], SASH(4, 2, {...S, bar: 0.035})), at(m, w, [Y(11.2), Y(12.75)], SASH(2, 1, {...S, bar: 0.09})), ...cells(c.slice(1), 1.3, [g.p(1.85, 4.85)], SASH(4, 5, {...S, bar: 0.035})), at(c[0], 1.1, g.p(1.2, 3.1), DOOR()), at(c[0], 1.1, g.p(3.3, 4.7), SASH(1, 1, S)), ...cells(c.slice(1), 1.1, [[0.45, 1.35]], SASH(3, 1, DF))],
      shell: {ridge: Y(16.6), depth: 13.2}, gable: {axis: m, neckHalf: 1.25, shoulderY: sh, footY: Y(13.62), clawTopY: Y(16.3), corniceY: Y(16.45), corniceH: 0.2, corniceHalf: 1.5, apexY: Y(17.2), crown: 'segment', bell: {band: 0.26, headIn: 0.3, feet: {kind: 'vase', h: 0.75}, crest: {kind: 'palmette', h: 0.8}, lights: loft(m, 0.86, [sh + 0.03, Y(15.2)], 2, 1)}},
      extra: (t, f) => {
        foot(t, f, 1.75); sill(t, f, c, w, [5.95, 8.95]); sill(t, f, [c[0], c[2]], w, [11.35]); longBand(t, f, 0, L, Y(14.12), Y(14.32), 0.14, C.stone);
        // the carved edge of the stone hangs over the brick in two swags
        for (const e of [-1, 1]) poly(t, f.f, m + e * 1.75, Y(13.66), ([[-1.4, 0], [-1.15, -0.12], [-0.6, -0.34], [-0.1, -0.12], [0.35, -0.02], [0.75, -0.16], [1.35, 0], [1.35, 0.1], [-1.4, 0.1]] as P2[]).map(([x, v]): P2 => [-e * x, v]), 0.09, C.stone, 0); portal(t, f, c[0], 1.1, 1.45, Y(3.1), Y(5.2), 1, C.wood); for (const e of [-0.24, 0.24]) oval(t, f, c[0] + e, Y(4.0), 0.26, 0.62);
      }});
  }
  { // ---- 301: the neck with garlands
    const F = front(1), c = [0.86, 2.62, 4.45], m = 2.66, rows = [g.p(6.0, 7.9), g.p(8.85, 10.4), g.p(11.3, 12.7)], Yb = Y(13.42);
    houses.push({k: 1, tag, at: F, wall: C.brick, pui: [1.75, C.hard],
      wins: [...cells([c[0], c[2]], 1.02, rows, SASH(2, 2, DF)), ...cells([c[1]], 1.26, rows, SASH(2, 2, DF)), at(c[0], 1.08, g.p(1.75, 4.75), SASH(3, 3, {...DF, bar: 0.035})), at(c[1], 1.26, g.p(1.75, 4.75), SASH(3, 3, {...DF, bar: 0.035})), at(c[2], 1.0, g.p(1.2, 3.1), DOOR()), at(c[2], 1.0, g.p(3.3, 4.85), SASH(1, 1, S)), ...cells(c.slice(0, 2), 1.0, [[0.45, 1.3]], SASH(3, 1, DF))],
      shell: {ridge: Y(15.6), depth: 13.4}, gable: {axis: m, neckHalf: 1.38, shoulderY: Yb, footY: Y(13.15), clawTopY: Y(15.2), corniceY: Y(15.95), corniceH: 0.22, corniceHalf: 1.55, apexY: Y(16.95), crown: 'segment', hoist: Y(15.75), neck: {scroll: 0.36, wingTop: 0.14, ledge: true, tympanum: C.brick, lights: loft(m, 1.05, g.p(13.5, 14.6))}},
      extra: (t, f) => { foot(t, f, 1.75); cased(t, f, [c[0], c[2]], 1.02, rows); cased(t, f, [c[1]], 1.26, rows); cased(t, f, [c[0]], 1.08, [g.p(1.75, 4.75)]); cased(t, f, [c[1]], 1.26, [g.p(1.75, 4.75)]); sill(t, f, c, 1.2, [6.0, 8.85, 11.3]); portal(t, f, c[2], 1.0, 1.45, Y(3.1), Y(5.35), 0, C.dark); oval(t, f, c[2], Y(4.05), 0.34, 0.66); anchors(t, f, [0.18, 1.72, 3.6].flatMap(s => [8.35, 10.8].map((v): P2 => [s, Y(v)])), C.iron); }});
  }
  { // ---- 303: the rich bell
    const F = front(2), c = [0.95, 2.86, 4.8], w = 1.34, m = 2.86, rows = [g.p(5.9, 8.2), g.p(8.95, 10.75), g.p(11.45, 12.95)], sh = Y(13.55);
    houses.push({k: 2, tag, at: F, wall: C.brick, pui: [1.9, C.hard],
      wins: [...cells(c, w, rows, SASH(4, 4, {...S, bar: 0.035})), ...cells([2.95, 4.8], 1.22, [g.p(1.95, 4.8)], SASH(4, 5, {...S, bar: 0.035})), at(0.98, 1.05, g.p(1.2, 3.5), DOOR()), at(0.98, 1.05, g.p(3.65, 4.8), SASH(2, 2, S)), at(2.95, 1.2, [0.55, 1.5], SASH(3, 1, DF)), at(4.8, 1.15, [0.15, 1.5], SASH(2, 1, S))],
      shell: {ridge: Y(16.6), depth: 13}, gable: {axis: m, neckHalf: 1.2, shoulderY: sh, footY: Y(13.2), clawTopY: Y(16.4), corniceY: Y(16.75), corniceH: 0.3, corniceHalf: 1.62, apexY: Y(17.75), crown: 'segment', hoist: Y(16.1), bell: {band: 0.26, headIn: 0.32, feet: {kind: 'carved', w: 1.4, h: 0.78}, crest: {kind: 'palmette', h: 0.7}, lights: loft(m, 1.24, g.p(13.62, 14.9), 2, 1)}},
      extra: (t, f) => { foot(t, f, 1.9); sill(t, f, c, w, [5.9, 8.95, 11.45]); sill(t, f, [2.95, 4.8], 1.22, [1.95]); portal(t, f, 0.98, 1.05, 1.45, Y(3.5), Y(5.35), 0, C.door); stoop(t, f.f, {t0: -1.75, t1: 1.8, top: 1.4, depth: 1.25, flights: [{t: -1.75, dir: -1, n: 5}, {t: 1.8, dir: 1, n: 5}], stone: C.hard, rail: C.iron}); anchors(t, f, [0.16, 1.9, 3.85].flatMap(s => [8.5, 11.05].map((v): P2 => [s, Y(v)])), C.iron); }});
  }
  { // ---- 305: the white-edged bell
    const F = front(3), c = [1.2, 3.0, 4.72], w = 1.16, m = 2.8, rows = [g.p(5.75, 7.95), g.p(8.95, 10.6), g.p(11.35, 12.8)], sh = Y(13.5);
    houses.push({k: 3, tag, at: F, wall: C.warm, pui: [1.9, C.hard],
      wins: [...cells([c[0], c[2]], w, rows, SASH(4, 4, {...S, bar: 0.035})), ...cells([c[1]], 1.24, rows, SASH(4, 4, {...S, bar: 0.035})), ...cells(c.slice(1), 1.14, [g.p(1.95, 4.85)], SASH(4, 5, {...S, bar: 0.035})), at(1.25, 1.1, g.p(1.25, 3.55), DOOR()), at(1.25, 1.1, g.p(3.7, 4.75), SASH(1, 1, S), {head: {spring: Y(4.62), segmental: true}}), at(c[1], 1.1, [0.55, 1.5], SASH(3, 1, DF)), at(c[2], 1.05, [0.15, 1.5], SASH(2, 1, S))],
      shell: {ridge: Y(15.6), depth: 13.3}, gable: {axis: m, neckHalf: 1.0, shoulderY: sh, footY: Y(13.2), clawTopY: Y(15.7), corniceY: Y(15.75), corniceH: 0.16, corniceHalf: 1.25, apexY: Y(16.4), crown: 'segment', bell: {band: 0.42, headIn: 0.1, feet: {kind: 'carved', w: 0.95, h: 0.9}, crest: {kind: 'palmette', h: 0.85}, lights: loft(m, 0.9, g.p(13.65, 14.85))}},
      extra: (t, f) => { foot(t, f, 1.9); sill(t, f, c, w, [5.75, 8.95, 11.35, 1.95].slice(0, 3)); sill(t, f, c.slice(1), 1.14, [1.95]); portal(t, f, 1.25, 1.1, 1.5, Y(3.55), Y(5.2), 1, C.dark); }});
  }
  { // ---- 307: the tall neck
    const F = front(4), c = [1.12, 2.88, 4.62], w = 1.2, m = 2.88, rows = [g.p(5.6, 7.7), g.p(8.7, 10.65), g.p(11.5, 13.4), g.p(14.3, 15.8)], sh = Y(16.6);
    houses.push({k: 4, tag, at: F, wall: C.warm, pui: [1.85, C.hard],
      wins: [...cells(c, w, rows.slice(0, 2), SASH(3, 4, {...DF, bar: 0.035})), ...cells(c, w, rows.slice(2), SASH(1, 1, {...DF, bars: [0.95]})), ...cells(c.slice(0, 2), w, [g.p(1.85, 4.7)], SASH(3, 5, {...DF, bar: 0.035})), at(4.68, 1.0, g.p(1.2, 3.6), DOOR()), at(4.68, 1.0, g.p(3.75, 4.6), SASH(1, 1, DF)), ...cells(c.slice(0, 2), 1.1, [[0.4, 1.4]], SASH(3, 1, DF))],
      shell: {ridge: Y(18.7), depth: 13.1}, gable: {axis: m, neckHalf: 1.1, shoulderY: sh, footY: Y(16.25), clawTopY: Y(18.3), corniceY: Y(19.35), corniceH: 0.28, corniceHalf: 1.38, apexY: Y(20.3), crown: 'segment', hoist: Y(19.0), neck: {scroll: 0.34, wingTop: 0.16, ledge: true, lights: loft(m, 1.18, g.p(16.85, 17.8), 2, 1)}},
      extra: (t, f) => { foot(t, f, 1.85); for (const r of [rows, [g.p(1.85, 4.7)]]) cased(t, f, r === rows ? c : c.slice(0, 2), w, r); for (const [a, z] of rows) for (const s of c) { slab(t, f.f, s, z, w + 0.24, 0.12, 0.06, C.stone, 0); slab(t, f.f, s, a - 0.13, w + 0.3, 0.12, 0.12, C.stone, 0); } portal(t, f, 4.68, 1.0, 1.45, Y(3.6), Y(5.05), -1, C.dark); }});
  }
  { // ---- 309: the black coach house
    const F = front(5), L = F.L, c = [1.82, 4.2, 6.5, 8.85], w = 1.2, y: [number, number, number] = [Y(8.5), Y(9.1), Y(9.5)];
    houses.push({k: 5, tag, at: F, wall: C.black,
      wins: [...cells(c, w, [g.p(4.95, 7.7)], SASH(2, 1, {...S, bar: 0.09, bars: [1.95]})), at(4.35, 3.35, [0.1, Y(2.95)], {...DOOR(), cols: 4}), at(1.2, 0.95, [0.6, Y(2.45)], DOOR()), at(1.2, 0.95, g.p(2.6, 3.75), SASH(1, 1, DF)), at(8.9, 1.15, [0.6, Y(3.75)], DOOR())],
      shell: {ridge: Y(12.0), eaves: y[2] - 0.05, run: 3.6, depth: 9.6}, cornice: {y, proj: 0.45},
      extra: (t, f) => {
        longBand(t, f, 0, L, Y(4.58), Y(4.8), 0.13, C.stone); longBand(t, f, 0, L, 0, 0.5, 0.08, C.hard); sill(t, f, c, w, [4.95]); for (const s of [3.35, 7.0]) lidDormer(t, f, s, Y(9.55), 1.35, 1.6, {stone: C.stone, fill: C.glass, dark: C.dark}, {out: -0.45, back: 2.4, rise: 0.08, foot: 0.05});
        puiPosts(t, f, [[2.42, 0.4], [6.28, 0.4]], 0, Y(3.85), C.stone, 0.16); slab(t, f.f, 4.35, Y(3.0), 3.46, 0.82, 0.1, C.stone, 0); for (let k = 0; k <= 6; k++) slab(t, f.f, 2.85 + k * 0.5, Y(3.05), 0.07, 0.72, 0.15, C.stone, 0); slab(t, f.f, 4.35, Y(3.85), 4.5, 0.36, 0.22, C.stone, 0); slab(t, f.f, 4.35, Y(4.2), 4.85, 0.14, 0.42, C.stone, 0);
        for (const [s, z, top] of [[1.2, 0.95, 3.8], [8.9, 1.15, 3.8]]) { puiPosts(t, f, [[s - z / 2 - 0.15, 0.24], [s + z / 2 + 0.15, 0.24]], 0.55, Y(top), C.stone, 0.13); slab(t, f.f, s, Y(top), z + 0.7, 0.24, 0.18, C.stone, 0); slab(t, f.f, s, Y(top) + 0.24, z + 0.95, 0.14, 0.36, C.stone, 0); for (let k = 0; k < 3; k++) slab(t, f.f, s, 0.19 * k, z + 0.6, 0.19, 0.4 + (2 - k) * 0.24, C.hard, 0); } leafDoor(t, f, 1.2, 0.95, [0.6, Y(2.4)], C.dark, 0.18); leafDoor(t, f, 8.9, 1.15, [0.6, Y(3.7)], C.door, 0.18); for (const e of [-1, 1]) slab(t, f.f, 4.35 + e * 0.82, 0.2, 1.52, Y(2.8) - 0.2, 0.05, C.iron, -0.12); for (const s of [2.05, 6.85]) slab(t, f.f, s, Y(3.2), 0.24, 0.45, 0.24, C.iron, 0.2);
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
