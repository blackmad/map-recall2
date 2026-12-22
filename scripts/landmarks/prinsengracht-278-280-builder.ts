import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {lumps} from './canal-front-kit';
import {anchors, canalRow, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-278-280-footprints.json';

/**
 * Prinsengracht 280 and 278, seen from the canal left to right: a dark grey front over a white ground floor and under a deep white lijst, and a double
 * warehouse: two tiers of hoist doors in white frames, small barred windows between them, one broad gable with sloping shoulders. Places off the boat
 * of 13 March 2017 (TMX7316010203-000205_pano_0000_001136); its heights shrink towards the foot, so they are stretched to the street cars of 2016 and
 * 2023 below and to 3DBAG's roofs above.
 */
const C = {grey: 'bronze', brick: 'ochre', cream: 'pink', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.1};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-94', Y = (y: number) => y + 1.65 - 0.1 * y, P = (a: number, z: number): [number, number] => [Y(a), Y(z)];
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, y - 0.12, w + 0.16, 0.12, 0.12, col, 0); };

export function buildPrinsengracht278280(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 280: dark grey paint, tall windows with French doors in the hoist bay, white plaster below, a deep lijst with dentils and carved ends
    const c = [1.3, 3.45, 5.58], m = 3.45, L = 6.9, w = 1.34, K = SASH(2, 2, {edge: 0.1}), sides = [c[0], c[2]];
    houses.push({k: 0, tag, at: line([6.47, 0.84], [6.98, -6.04]), wall: C.grey, pui: [3.6, C.cream],
      wins: [...cells(sides, w, [[3.75, Y(5.3)]], SASH(1, 2, E)), at(m, w, [3.75, Y(5.3)], SASH(2, 2, E)), ...cells(sides, w, [P(6.35, 8.85)], SASH(1, 2, E)), at(m, w, P(6.35, 8.75), SASH(2, 2, E)), ...cells(c, w, [P(9.7, 11.45)], K), ...cells([1.4, 3.55], 1.15, [[0.5, 2.7]], DOOR()), at(5.58, 1.15, [1.1, 2.7], SASH(2, 1, DF))],
      shell: {ridge: 14.6, eaves: Y(14.05), run: 1.5, depth: 15.3}, cornice: {y: [Y(11.85), Y(13.3), Y(14.1)], proj: 0.65, dentils: 0.2},
      extra: (t, f) => {
        for (const [s, wd] of [[1.55, 1.7], [3.45, 1.5], [5.35, 1.7]]) { slab(t, f.f, s, Y(12.2), wd, 0.75, 0.05, C.stone, 0.06); } for (const s of [0.24, L - 0.24]) { slab(t, f.f, s, Y(11.7), 0.36, 1.45, 0.2, C.stone, 0); lumps(t, f.f, s, Y(12.9), 0.2, [[0, 0, 0.19, 1, 1.5, 0.9], [0, -0.55, 0.13, 1, 1.6, 0.8]], C.stone); }
        drawHoistBeam(t, f, m, Y(12.6), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.12, hook: {}}); sills(t, f, c, w, [Y(6.35), Y(9.7)], C.grey); longBand(t, f, 0, L, 3.52, 3.68, 0.14, C.cream); longBand(t, f, 0, 0.75, 0, 0.45, 0.05, C.hard); longBand(t, f, 4.2, L, 0, 0.45, 0.05, C.hard); for (const e of [-0.25, 0.25]) slab(t, f.f, 1.4 + e, 1.15, 0.36, 1.3, 0.04, C.cream, -0.13);
      }});
  }
  { // ---- 278: the double warehouse
    const L = 11.9, h = [2.95, 8.5], small = [1.2, 4.75, 6.75, 10.3], m = 5.88, foot = Y(7.62), sh = Y(8.85), B = SASH(2, 3, {edge: 0.14, bar: 0.05}), glass = {frame: C.stone, dark: C.glass};
    houses.push({k: 1, tag, at: line([6.98, -6.04], [7.63, -17.9]), wall: C.brick,
      wins: [...cells(h, 1.5, [P(2.7, 4.8), P(5.3, 7.4)], SASH(2, 1, DF)), ...cells(small, 0.8, [P(3.4, 4.7), P(6.05, 7.3)], B), at(2.0, 2.1, [0.45, 2.7], DOOR()), at(2.0, 2.1, [2.85, 3.55], SASH(8, 2, E)), at(4.55, 1.25, [1.3, 3.5], SASH(4, 5, {frame: C.dark, edge: 0.07, bar: 0.03})), at(6.35, 0.85, [0.45, 2.6], DOOR()), at(6.35, 0.85, [2.75, 3.3], SASH(1, 1, E)), at(9.05, 2.5, [0.45, 2.7], DOOR()), at(9.05, 2.5, [2.85, 3.55], SASH(8, 2, E))],
      shell: {ridge: Y(11.4), depth: 14.6}, gable: {axis: m, neckHalf: 3.95, shoulderY: sh, footY: foot, clawTopY: Y(11.5), corniceY: Y(11.6), corniceH: 0.1, corniceHalf: 3.95, apexY: Y(11.7), crown: 'segment', step: {swept: true, coping: 0.12, steps: [[6.0, sh], [5.25, sh + 0.03], [3.98, Y(11.68)], [3.96, Y(11.7)]]}},
      extra: (t, f) => {
        for (const s of h) {
          // one white board from the first sill to over the loft door; the doors stand in it
          for (const e of [-0.86, 0.86]) slab(t, f.f, s + e, Y(2.5), 0.16, Y(9.95) - Y(2.5), 0.1, C.stone, 0); for (const [a, z] of [[2.5, 2.68], [4.86, 5.28], [7.46, 7.6]]) slab(t, f.f, s, Y(a), 1.56, Y(z) - Y(a), 0.08, C.stone, 0); slab(t, f.f, s, Y(7.62), 1.56, 0.3, 0.08, C.stone, 0); slab(t, f.f, s, Y(9.8), 1.9, 0.17, 0.14, C.stone, 0);
          faceWindow(t, f, s, Y(7.98), 1.52, Y(9.78) - Y(7.98), 0, glass); slab(t, f.f, s, Y(8.0), 0.09, 1.55, 0.04, C.dark, 0.1); for (const y of [2.72, 5.32, 8.0]) windowRail(t, f, s, 1.44, Y(y), 0.72, C.iron, {out: 0.14, bars: 12});
          slab(t, f.f, s + 0.1, Y(10.1), 0.72, 0.42, 0.75, C.stone, 0); drawHoistBeam(t, f, s + 0.1, Y(10.0), {c: C.stone, hookC: C.dark, reach: 0.7, out: 0.1, hook: {}});
        }
        for (const [k, col, d, o] of [[0.36, C.brick, 0.05, 0], [0.27, C.dark, 0.04, 0.05]] as const) poly(t, f.f, 5.1, Y(9.2), Array.from({length: 16}, (_, i): [number, number] => [k * Math.cos(Math.PI * i / 8), k * Math.sin(Math.PI * i / 8)]), d, col, o);
        sills(t, f, small, 0.8, [Y(3.4), Y(6.05)], C.stone); for (const s of small) for (const z of [4.7, 7.3]) slab(t, f.f, s, Y(z), 1.0, 0.1, 0.06, C.stone, 0); for (const [a, z] of [[0, 0.72], [L - 0.72, L]]) slab(t, f.f, (a + z) / 2, sh - 0.02, 0.72, 0.16, 0.5, C.hard, -0.42);
        anchors(t, f, [0.5, 5.75, 11.2].flatMap(s => [5.2, 7.75].map((y): [number, number] => [s, Y(y)])), C.iron); anchors(t, f, [2.5, 4.4, 7.0, 8.7].map((s): [number, number] => [s, Y(10.9)]), C.iron);
        for (const [a, z] of [[0.15, 3.6], [7.1, 11.3]]) { longBand(t, f, a, z, 3.7, 3.86, 0.22, C.cream); longBand(t, f, a - 0.08, z + 0.08, 3.86, 4.0, 0.4, C.cream); } for (const [s, wd] of [[2.0, 2.1], [9.05, 2.5]]) for (const e of [-1, 1]) { slab(t, f.f, s + e * (wd / 2 + 0.17), 0.1, 0.32, 3.62, 0.12, C.cream, 0); } for (const e of [-0.52, 0.52]) slab(t, f.f, 6.35 + e, 0.1, 0.16, 3.4, 0.08, C.cream, 0); slab(t, f.f, 6.35, 3.38, 1.2, 0.13, 0.1, C.cream, 0); for (const s of [2.0, 9.05]) slab(t, f.f, s, 0.5, 0.04, 2.15, 0.04, C.iron, -0.13); slab(t, f.f, 4.55, 1.16, 1.45, 0.12, 0.12, C.stone, 0); longBand(t, f, 3.6, 5.75, 0, 0.35, 0.04, C.hard);
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
