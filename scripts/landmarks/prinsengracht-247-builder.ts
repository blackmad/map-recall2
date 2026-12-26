import type {BuildingTools} from './cultural-builders';
import {letters, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, line} from './canal-monument-row-kit';
import {anchors, canalRow, cutOutline, dome, leafDoor, paneKinds, photoGrid, plainFronts, puiPosts, rowParts, stretch, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-247-footprints.json';

/**
 * Prinsengracht 247 on the corner of the Leliegracht, one outline with two houses. The corner of 1789 brown under a hipped roof, white frames and five broad
 * arched windows in a grey-blue ground floor; beside it on the Prinsengracht a warehouse with a pointed gable, loading doors up its middle and a white wooden
 * pui. The Leliegracht front off the car across the water of 13 February 2023 (TMX7316010203-002972_pano_0000_000016), the Prinsengracht front off the boat of
 * 25 January 2021 (TMX7316010203-001979_pano_0001_000304), lowered 0.25 m; ground floors off the cars of 11 January and 27 February 2023.
 */
const C = {brick: 'greyBrick', ware: 'bronze', blue: 'pink', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', orange: 'ochre'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07, bar: 0.05}, S = {edge: 0.17, bar: 0.05}, FINE = {edge: 0.09, bar: 0.035};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const src = source as unknown as RowSource, g = photoGrid(0, 0), q = photoGrid(0, -0.25), tag = 'w01-31', CUT = 5.72;
const NORTH = line([9.47, -1.02], [-0.67, -7]), WEST = line([-0.67, -7], [-6.29, 3.03]), raw = cutOutline(plainFronts(src, [{k: 0, at: NORTH}, {k: 0, at: WEST}], 0.4), 0, WEST, [CUT]);
const CROWN: [number, number, number] = [10.45, 11.05, 11.45];
/** a shop window under a full arch: white case, dark sash, the light above the bar */
const arched = (t: BuildingTools, f: FR, s: number) => {
  poly(t, f.f, s, 3.55, [...dome(0.92, 0.95), ...dome(0.72, 0.75).reverse()], 0.1, C.stone, 0); poly(t, f.f, s, 3.55, dome(0.72, 0.75), 0.05, C.glass, 0); slab(t, f.f, s, 3.55, 0.05, 0.74, 0.03, C.dark, 0.05); poly(t, f.f, s, 3.55, [...dome(0.72, 0.75), ...dome(0.66, 0.69).reverse()], 0.04, C.dark, 0.05);
  for (const e of [-1, 1]) slab(t, f.f, s + e * 0.82, 1.3, 0.2, 2.25, 0.1, C.stone, 0); slab(t, f.f, s, 1.14, 2.0, 0.16, 0.18, C.stone, 0); slab(t, f.f, s, 3.42, 1.44, 0.13, 0.08, C.stone, 0); slab(t, f.f, s, 1.3, 1.44, 0.36, 0.03, C.dark, -0.04);
};
/** the shared canopy of the arched windows on its scrolled consoles */
const canopy = (t: BuildingTools, f: FR, a: number, z: number, consoles: number[]) => {
  longBand(t, f, 0, f.len, 4.72, 4.98, 0.08, C.stone); longBand(t, f, a, z, 4.98, 5.12, 0.45, C.stone); longBand(t, f, a - 0.12, z + 0.12, 5.12, 5.28, 0.62, C.stone);
  for (const s of consoles) { slab(t, f.f, s, 4.6, 0.2, 0.38, 0.4, C.stone, 0); slab(t, f.f, s, 4.3, 0.18, 0.3, 0.24, C.stone, 0); slab(t, f.f, s, 4.05, 0.14, 0.25, 0.13, C.stone, 0); }
};

export function buildPrinsengracht247(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {cased} = rowParts(g.y, C), sash = SASH(2, 1, {frame: C.dark, edge: 0.06, bar: 0.05, bars: [1.45]});
  const frames = (t: BuildingTools, f: FR, c: number[]) => { cased(t, f, c, 1.0, [[5.6, 7.6], [8.72, 9.98]]); for (const s of c) for (const [v, h] of [[5.44, 0.16], [7.6, 0.16], [8.56, 0.16], [9.98, 0.14]] as P2[]) slab(t, f.f, s, v, 1.28, h, 0.09, C.stone, 0); };
  { // ---- the corner, its long front on the Leliegracht
    const F = NORTH, L = F.L, c = [1.35, 3.5, 5.52, 7.48, 9.85], arch = [3.5, 5.52, 7.48], d = 5.6, A = CROWN[2];
    houses.push({k: 0, tag, at: F, wall: C.brick, pui: [4.75, C.blue],
      wins: [...arch.map(s => retailBay(s, 1.44, [1.3, 3.42], {signs: {}, door: false})), at(1.15, 0.95, [1.3, 3.5], DOOR()), at(1.15, 0.95, [3.62, 4.4], SASH(4, 1, {...FINE, frame: C.stone})), at(9.95, 1.15, [0.12, 3.2], DOOR()), at(5.52, 1.6, [0.1, 0.95], SASH(3, 1, DF)), ...cells(c, 1.0, [[5.6, 7.6]], sash), ...cells(c, 1.0, [[8.72, 9.98]], SASH(1, 1, {frame: C.dark, edge: 0.06, bar: 0.05, bars: [0.75]}))],
      shell: {ridge: 13.8, eaves: A - 0.05, depth: 5.7, hip: {right: 3.1}}, cornice: {y: CROWN, proj: 0.5, t: [0, L + 0.5]},
      extra: (t, f) => {
        frames(t, f, c); for (const s of arch) arched(t, f, s); canopy(t, f, 2.25, 8.75, [2.45, 4.5, 6.5, 8.55]); longBand(t, f, 2.2, 8.8, 10.5, 11.05, 0.16, C.stone); longBand(t, f, 2.2, 8.8, 11.05, A + 0.04, 0.66, C.stone); letters(t, f.f, 'LOVERS', 7.48, 3.62, 0.09, 0.035, 0.03, C.orange);
        puiPosts(t, f, [[0.52, 0.24], [1.78, 0.24]], 1.2, 4.5, C.stone, 0.14); longBand(t, f, 0.3, 2.0, 4.5, 4.72, 0.26, C.stone); leafDoor(t, f, 1.15, 0.95, [1.3, 3.5], C.door, 0.2); for (let k = 0; k < 6; k++) slab(t, f.f, 1.15, 0.2 * k, 1.5, 0.2, 0.55 + (5 - k) * 0.22, C.hard, 0);
        for (const e of [-0.66, 0.66]) slab(t, f.f, 9.95 + e, 0.05, 0.17, 3.3, 0.09, C.stone, 0); slab(t, f.f, 9.95, 3.22, 1.49, 0.17, 0.09, C.stone, 0); longBand(t, f, 0, L, 0, 0.32, 0.05, C.dark);
        slab(t, f.f, d, A, 1.25, 1.35, 1.7, C.stone, -1.73); slab(t, f.f, d, A + 0.12, 0.85, 1.05, 0.05, C.glass, -0.03); slab(t, f.f, d, A + 0.12, 0.07, 1.05, 0.04, C.stone, 0.02); slab(t, f.f, d, A + 1.35, 1.5, 0.12, 1.9, C.stone, -1.75); drawHoistBeam(t, f, d, A + 1.47, {c: C.dark, hookC: C.dark, hook: {}});
      }});
  }
  { // ---- the corner on the Prinsengracht
    const F = stretch(WEST, 0, CUT), L = F.L, c = [1.8, 3.98];
    houses.push({k: 0, tag: 'w02-299', at: F, wall: C.brick, pui: [4.75, C.blue], shell: null,
      wins: [...c.map(s => at(s, 1.44, [1.3, 3.42], sash)), at(4.4, 2.0, [0.12, 1.0], SASH(3, 1, DF)), ...cells(c, 1.0, [[5.6, 7.6]], sash), ...cells(c, 1.0, [[8.72, 9.98]], SASH(1, 1, {frame: C.dark, edge: 0.06, bar: 0.05, bars: [0.75]}))],
      cornice: {y: CROWN, proj: 0.5, t: [0.02, L]},
      extra: (t, f) => { frames(t, f, c); for (const s of c) arched(t, f, s); canopy(t, f, 0.6, 5.2, [0.8, 2.89, 5.0]); longBand(t, f, 0.02, L, 0, 0.1, 0.05, C.dark); }});
  }
  { // ---- the warehouse
    const F = stretch(WEST, CUT, WEST.L), L = F.L, m = 2.78, side: P2[] = [[m - 0.02, q.y(12.0)], [m - 0.65, q.y(12.12)], [0.42, q.y(15.1)], [0.4, q.y(15.45)]], sides = [0.95, 4.65], w = 0.78;
    houses.push({k: 1, tag: 'w02-299', at: F, wall: C.ware, pui: [q.y(5.05), C.stone],
      wins: [at(0.85, 0.75, [0.12, 2.0], DOOR()), at(2.85, 2.5, [0.12, 2.0], DOOR()), at(5.0, 0.8, [0.12, 2.0], DOOR()), ...cells(sides, 0.72, [q.p(2.65, 4.1)], SASH(2, 3, FINE)), at(m, 1.6, q.p(2.65, 4.1), SASH(4, 3, FINE)), ...cells(sides, w, [q.p(5.3, 6.75)], SASH(2, 3, FINE)), at(m, 1.6, q.p(5.3, 6.75), SASH(4, 3, FINE)), ...cells(sides, w, [q.p(8.0, 9.15), q.p(10.55, 11.6)], SASH(2, 2, FINE)), ...[[7.25, 9.0], [9.75, 11.6]].map(([u, v]) => at(m, 1.35, q.p(u, v), SASH(2, 1, {...S, bars: [1.2]})))],
      shell: {ridge: q.y(13.7), depth: 9.4},
      gable: {axis: m, neckHalf: 0.4, shoulderY: q.y(12.0), footY: q.y(11.85), clawTopY: q.y(15.4), corniceY: q.y(15.45), corniceH: 0.1, corniceHalf: 0.5, apexY: q.y(15.7), crown: 'segment', step: {swept: true, coping: 0.06, steps: side, lights: [{s: m, w: 1.0, y: q.p(12.75, 13.95)}]}},
      extra: (t, f) => {
        slab(t, f.f, m, q.y(12.85), 0.82, 1.0, 0.04, C.glass, 0.11); slab(t, f.f, m, q.y(12.85), 0.05, 1.0, 0.04, C.stone, 0.15); slab(t, f.f, m, q.y(13.5), 0.82, 0.05, 0.04, C.stone, 0.15);
        for (const v of [7.32, 9.82]) windowRail(t, f, m, 1.15, q.y(v), 0.75, C.iron, {out: 0.08, bars: 8}); for (const [u, v] of [[7.1, 9.0], [9.6, 11.6]] as P2[]) { for (const e of [-0.77, 0.77]) slab(t, f.f, m + e, q.y(u), 0.18, v - u + 0.18, 0.1, C.stone, 0); slab(t, f.f, m, q.y(v), 1.36, 0.18, 0.1, C.stone, 0); slab(t, f.f, m, q.y(u), 1.36, 0.14, 0.16, C.stone, 0); } for (const s of sides) for (const v of [7.86, 10.41]) slab(t, f.f, s, q.y(v), w + 0.24, 0.13, 0.14, C.stone, 0);
        drawHoistBeam(t, f, m, q.y(14.35), {c: C.dark, hookC: C.dark, hook: {}}); anchors(t, f, [0.25, 1.75, 3.85, L - 0.2].flatMap(s => [7.3, 9.6, 11.8].map((v): P2 => [s, q.y(v)])), C.iron);
        puiPosts(t, f, [[0.25, 0.3], [1.42, 0.26], [4.33, 0.26], [L - 0.17, 0.26]], 0, 2.1, C.stone, 0.16); longBand(t, f, 0, L, 2.1, 2.3, 0.26, C.stone); for (const s of [0.25, 1.6, 3.98, L - 0.2]) { slab(t, f.f, s, 2.3, 0.26, 1.95, 0.08, C.stone, 0); slab(t, f.f, s, 4.15, 0.24, 0.36, 0.26, C.stone, 0); } longBand(t, f, 0, L, 4.5, 4.62, 0.3, C.stone); longBand(t, f, 0, L, 4.62, 4.82, 0.42, C.stone);
        leafDoor(t, f, 0.85, 0.75, [0.12, 2.0], C.door, 0.2); for (const e of [-0.62, 0.62]) leafDoor(t, f, 2.85 + e, 1.2, [0.12, 2.0], C.door, 0.1); leafDoor(t, f, 5.0, 0.8, [0.12, 2.0], C.door, 0.2); slab(t, f.f, 1.42, 2.75, 0.2, 0.4, 0.2, C.iron, 0.25); slab(t, f.f, 1.42, 2.72, 0.05, 0.05, 0.3, C.iron, 0);
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
