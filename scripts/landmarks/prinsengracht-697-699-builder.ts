import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {anchors, canalRow, cutOutline, leafDoor, lijst, photoGrid, plainFronts, puiPosts, rowParts, stretch, weldCorners, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-697-699-footprints.json';

/**
 * Prinsengracht 697 to 699, one outline behind three old fronts on a cream basement: black with a deep dentilled lijst and folding shutters over the
 * tall windows; dark brown with white cases, hoods and brackets; and brown brick with broad white casings, the last two under one lijst and one tiled roof. Read
 * off the boat of 22 January 2021 (TMX7316010203-001974_pano_0000_001042), raised 0.8 m and moved 0.3 m; the basement off the street car of 3 December 2024
 * (b_20241203_0939_Track09_Sphere_00277).
 */
const C = {black: 'greyBrick', dim: 'bronze', brown: 'pink', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', cream: 'ochre', wood: 'copper'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), S = {edge: 0.1, bar: 0.045}, DF = {frame: C.dark, edge: 0.07};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const src = weldCorners(source as unknown as RowSource, 0.09), g = photoGrid(0, 0.8), tag = 'w01-227', Y = g.y;
const A = line([-20.42, 4.71], [-7.28, 19]), CUTS = [6.45, 12.88], raw = cutOutline(plainFronts(src, [{k: 0, at: A}], 0.6), 0, A, CUTS);

export function buildPrinsengracht697699(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill} = rowParts(g.y, C), base = 2.95, crown: [number, number, number] = [Y(13.45), Y(14.55), Y(14.95)];
  const foot = (t: BuildingTools, f: Parameters<typeof longBand>[1]) => { longBand(t, f, 0, f.len, base - 0.18, base + 0.06, 0.14, C.cream); };
  { // ---- the black house
    const F = stretch(A, 0, CUTS[0]), L = F.L, c = [1.1, 3.12, 5.15], w = 1.5, y: [number, number, number] = [Y(15.1), Y(16.55), Y(17.05)];
    houses.push({k: 0, tag, at: F, wall: C.black, pui: [base, C.cream],
      wins: [...cells(c, w, [g.p(2.35, 5.95)], SASH(2, 1, {...S, bar: 0.05, bars: [2.55]})), ...cells(c, w, [g.p(6.85, 9.15)], SASH(2, 1, {...S, bars: [1.5]})), ...cells(c, w, [g.p(10.05, 12.35)], SASH(2, 1, {...S, bars: [1.5]})), ...cells(c, w, [g.p(13.3, 14.85)], SASH(2, 1, S)), ...cells(c, 1.42, [[0.65, 2.1]], SASH(1, 1, {...S, bars: [1.0]}))],
      shell: {ridge: 17.95, eaves: y[2] - 0.05, run: 2.5, depth: 11.6}, cornice: {y, proj: 0.65, dentils: 0.26},
      extra: (t, f) => {
        foot(t, f); for (const s of c) { slab(t, f.f, s, Y(6.0), w + 0.4, 0.14, 0.3, C.iron, 0); for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.12), Y(3.4), 0.14, 2.6, 0.24, C.black, 0); } sill(t, f, c, w, [6.85, 10.05, 13.3]); for (const s of c) for (const v of [6.98, 10.18]) { slab(t, f.f, s, Y(v) + 0.22, w - 0.1, 0.03, 0.03, C.iron, 0.02); }
        drawHoistBeam(t, f, c[1], Y(15.4), {c: C.stone, hookC: C.dark, reach: 1.3, out: 0.05, hook: {}});
      }});
  }
  { // ---- the ornate dark house
    const F = stretch(A, CUTS[0], CUTS[1]), L = F.L, c = [1.05, 3.05, 5.1], w = 1.26;
    houses.push({k: 1, tag, at: F, wall: C.dim, pui: [base, C.cream],
      wins: [...cells(c, w, [g.p(2.4, 5.3)], SASH(1, 1, {...DF, bars: [2.1]})), ...cells(c, w, [g.p(6.3, 8.6)], SASH(1, 1, {...DF, bars: [1.45]})), ...cells(c, w, [g.p(9.45, 11.2)], SASH(1, 1, {...DF, bars: [0.95]})), ...cells(c, w, [g.p(12.15, 13.05)], SASH(1, 1, {...DF, bars: [0.5]})), at(c[0], 1.15, [0.15, 2.3], DOOR()), ...cells(c.slice(1), 1.25, [[0.6, 2.25]], SASH(1, 1, {...DF, bars: [1.25]}))],
      shell: {ridge: 17.4, eaves: crown[2] - 0.05, run: 3.2, depth: 12.1}, cornice: {y: crown, proj: 0.6},
      extra: (t, f) => {
        foot(t, f); const box = (s: number, a: number, z: number, hood: number) => { for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.1), Y(a), 0.2, z - a, 0.1, C.stone, 0); slab(t, f.f, s, Y(z), w + 0.4, 0.2, 0.12, C.stone, 0); slab(t, f.f, s, Y(z) + 0.18, w + 0.5, 0.08, hood, C.stone, 0); slab(t, f.f, s, Y(a) - 0.16, w + 0.42, 0.16, 0.18, C.stone, 0); };
        for (const s of c) { box(s, 6.3, 8.6, 0.24); box(s, 9.45, 11.2, 0.2); box(s, 12.15, 13.05, 0.16); for (const v of [9.45, 12.15]) for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.1), Y(v) - 0.36, 0.16, 0.2, 0.14, C.stone, 0);
          for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.1), Y(2.4), 0.2, 2.9, 0.12, C.stone, 0); slab(t, f.f, s, Y(5.3), w + 0.42, 0.4, 0.12, C.stone, 0); slab(t, f.f, s, Y(5.68), w + 0.62, 0.16, 0.34, C.stone, 0); slab(t, f.f, s, Y(5.84), w + 0.46, 0.2, 0.2, C.stone, 0); slab(t, f.f, s, Y(2.4) - 0.16, w + 0.42, 0.16, 0.2, C.stone, 0); }
        leafDoor(t, f, c[0], 1.15, [0.15, 2.3], C.wood, 0.2); for (const s of c) { slab(t, f.f, s, 2.3, 1.5, 0.12, 0.08, C.stone, 0); slab(t, f.f, s, 2.3, 0.22, 0.36, 0.12, C.stone, 0); }
      }});
  }
  { // ---- the brown house with its broad white casings
    const F = stretch(A, CUTS[1], A.L), L = F.L, c = [1.05, 3.08, 5.1], w = 1.2;
    houses.push({k: 2, tag, at: F, wall: C.brown, pui: [base, C.cream],
      wins: [...cells(c, w, [g.p(2.45, 5.2)], SASH(2, 1, {...DF, bars: [1.7]})), ...cells(c, w, [g.p(5.95, 8.3)], SASH(2, 1, {...DF, bars: [1.45]})), ...cells(c, w, [g.p(9.05, 10.8)], SASH(2, 1, {...DF, bars: [0.95]})), ...cells(c, w, [g.p(12.05, 13.0)], SASH(2, 1, DF)), ...cells(c.slice(0, 2), 1.4, [[0.6, 2.4]], SASH(2, 1, DF)), at(c[2], 1.4, [0.15, 2.4], {...DOOR(), cols: 2})],
      shell: {ridge: 17.4, eaves: crown[2] - 0.05, run: 3.2, depth: 12.5}, cornice: undefined,
      extra: (t, f) => {
        lijst(t, f, {y: crown, proj: 0.6}, C.stone); foot(t, f); for (const s of c) for (const [a, z] of [[2.45, 5.2], [5.95, 8.3], [9.05, 10.8], [12.05, 13.0]] as P2[]) { for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.11), Y(a) - 0.02, 0.22, z - a + 0.04, 0.1, C.stone, 0); slab(t, f.f, s, Y(z), w + 0.44, 0.2, 0.1, C.stone, 0); slab(t, f.f, s, Y(a) - 0.2, w + 0.44, 0.2, 0.14, C.stone, 0); }
        longBand(t, f, 0, L, Y(5.58), Y(5.74), 0.18, C.stone); anchors(t, f, [0.18, 2.06, 4.08, L - 0.3].flatMap(s => [8.8, 11.55].map((v): P2 => [s, Y(v)])), C.iron); puiPosts(t, f, [[0.12, 0.2], [2.06, 0.3], [4.08, 0.3], [L - 0.2, 0.3]], 0, base - 0.18, C.cream, 0.1); for (const e of [-1, 1]) slab(t, f.f, c[2] + e * 0.32, 0.2, 0.55, 2.05, 0.04, C.door, -0.14);
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
