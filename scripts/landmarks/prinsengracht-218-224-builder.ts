import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {lumps} from './canal-front-kit';
import {anchors, canalRow, photoGrid, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-218-224-footprints.json';

/**
 * Prinsengracht 224 down to 218, seen from the canal left to right: a neck gable over a white wooden pui of two storeys, the small neck gable of
 * 222 with fat white scrolls, a red front of five floors under a high white lijst, and the plain bell gable of 218. Places and heights off the
 * picture over the canal of 20 February 2023 (TMX7316010203-002976_pano_0008_000051, right to the pavement); carving off the boat of January 2021
 * (001979_pano_0001_000270, 000271); the puien off the street cars of 2019, 2022 and 2023.
 */
const C = {brown: 'brick', red: 'ochre', cream: 'pink', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), E = {edge: 0.1}, DF = {frame: C.dark, edge: 0.06};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-94', g = photoGrid(0, 0);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, y - 0.13, w + 0.16, 0.12, 0.12, col, 0); };

export function buildPrinsengracht218224(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 224: brown, white wings and a round head; below a white pui: a tall glazed upper floor with a rail, a row of lights, doors and a window
    const c = [0.92, 2.72, 4.55], m = 2.74, L = 5.5, w = 1.22;
    houses.push({k: 0, tag, at: line([3.59, 1.25], [4.0, -4.25]), wall: C.brown, pui: [5.75, C.cream],
      wins: [...cells(c, w, [g.p(6.75, 8.4), g.p(9.2, 11.0), g.p(11.85, 13.1)], SASH(2, 2, E)), at(0.72, 0.72, [3.9, 5.5], SASH(1, 1, DF)), at(1.92, 1.2, [3.9, 5.5], SASH(2, 1, DF)), at(3.05, 0.68, [3.9, 5.5], SASH(1, 1, DF)), at(4.4, 1.55, [3.9, 5.5], SASH(2, 1, DF)), ...cells([0.78, 1.55, 2.32, 3.2, 3.98, 4.75], 0.62, [[2.92, 3.62]], SASH(1, 1, DF)), ...cells([0.78, 1.55, 2.32], 0.62, [[0.2, 2.72]], DOOR()), at(3.55, 1.25, [1.2, 2.72], SASH(1, 1, DF)), at(4.72, 0.72, [1.2, 2.72], SASH(1, 1, DF))],
      shell: {ridge: 16.2, depth: 13.1}, gable: {axis: m, neckHalf: 1.3, shoulderY: 13.65, footY: 13.4, clawTopY: 15.75, corniceY: 16.35, corniceH: 0.26, corniceHalf: 1.45, apexY: 17.25, crown: 'segment', hoist: 15.75, neck: {crownHalf: 0.85, scroll: 0.36, wingTop: 0.24, lights: [{s: m, w: 1.1, y: [13.95, 15.0], cols: 2, rows: 1, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => {
        sills(t, f, c, w, [6.75, 9.2, 11.85], C.frame); anchors(t, f, [0.15, 1.82, 3.64, 5.32].flatMap(s => [8.75, 11.4].map((y): [number, number] => [s, y])), C.iron);
        longBand(t, f, 0, L, 5.6, 5.86, 0.16, C.cream); longBand(t, f, 0, L, 5.86, 6.02, 0.34, C.cream); longBand(t, f, 0.1, L - 0.1, 3.68, 3.84, 0.14, C.cream); longBand(t, f, 0.1, L - 0.1, 2.76, 2.88, 0.1, C.cream); longBand(t, f, 2.7, 5.2, 0.2, 0.95, 0.05, C.hard); for (const s of [0.18, 5.32]) slab(t, f.f, s, 0.15, 0.24, 5.45, 0.14, C.cream, 0); for (const s of [1.2, 2.66, 3.5]) slab(t, f.f, s, 3.84, 0.12, 1.76, 0.12, C.cream, 0); windowRail(t, f, 2.75, 4.8, 3.95, 0.72, C.iron, {out: 0.18, bars: 34});
        // the carved arms over the pui
        slab(t, f.f, m, 6.1, 0.5, 0.42, 0.12, C.stone, 0); lumps(t, f.f, m, 6.28, 0.1, [[0, 0.05, 0.2, 1, 1.1, 0.5], [-0.42, -0.02, 0.17, 1.4, 1, 0.6], [0.42, -0.02, 0.17, 1.4, 1, 0.6], [-0.7, -0.1, 0.1, 1.3, 0.8, 0.6], [0.7, -0.1, 0.1, 1.3, 0.8, 0.6]], C.stone);
      }});
  }
  { // ---- 222: two floors and a gable: fat scrolls at its foot, white wings, a shell in the round head
    const c = [1.05, 2.85, 4.6], m = 2.8, L = 5.68, w = 1.32;
    houses.push({k: 1, tag, at: line([4.0, -4.49], [4.49, -10.15]), wall: C.brown, pui: [3.35, C.cream],
      wins: [...cells(c, w, [g.p(4.45, 6.3), g.p(7.1, 8.65)], SASH(2, 2, E)), ...cells([0.62, 1.45, 2.18, 3.02, 3.75, 4.48], 0.62, [[2.68, 3.22]], SASH(1, 1, DF)), ...cells([0.62, 3.02, 3.75, 4.48], 0.62, [[0.2, 2.52]], DOOR()), ...cells([1.45, 2.18], 0.62, [[1.35, 2.52]], SASH(1, 1, DF))],
      shell: {ridge: 11.9, depth: 12.8}, gable: {axis: m, neckHalf: 1.12, shoulderY: 9.5, footY: 9.3, clawTopY: 11.9, corniceY: 12.2, corniceH: 0.2, corniceHalf: 1.27, apexY: 13.15, crown: 'segment', hoist: 11.35, neck: {crownHalf: 0.95, shell: true, scroll: 0.42, wingTop: 0.22, lights: [{s: m, w: 1.22, y: [9.55, 10.65], cols: 3, rows: 2, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => { sills(t, f, c, w, [4.45, 7.1], C.frame); anchors(t, f, [0.15, 1.95, 3.72, 5.5].flatMap(s => [6.5, 8.9].map((y): [number, number] => [s, y])), C.iron); longBand(t, f, 0, L, 3.3, 3.62, 0.14, C.cream); longBand(t, f, 0, L, 3.62, 3.76, 0.32, C.cream); longBand(t, f, 0.2, 5.0, 2.54, 2.66, 0.1, C.cream); for (const s of [0.16, 5.4]) slab(t, f.f, s, 0.15, 0.26, 3.15, 0.12, C.cream, 0); longBand(t, f, 1.08, 2.58, 0.3, 1.2, 0.05, C.hard); }});
  }
  { // ---- 220: red brick, bowed heads, a low white rail before every window, small panes on the third floor, a high white lijst with a hatch
    const c = [1.18, 2.95, 4.72], m = 2.95, L = 5.88, w = 1.26, rows: [number, number][] = [[4.7, 6.7], [7.6, 9.5], [10.35, 12.2], [13.05, 14.85]], bow = (q: [number, number]) => ({head: {spring: q[1] - 0.17, segmental: true}});
    houses.push({k: 2, tag, at: line([4.37, -10.36], [4.74, -16.23]), wall: C.red, pui: [4.0, C.cream],
      wins: [...rows.flatMap((q, r) => c.map(s => at(s, w, q, r === 2 ? SASH(4, 4, {edge: 0.1, bar: 0.035}) : SASH(2, 2, E), bow(q)))), at(0.6, 0.78, [0.15, 2.75], DOOR()), at(0.6, 0.78, [2.95, 3.7], SASH(1, 1, DF)), at(1.95, 1.4, [0.85, 3.7], SASH(1, 2, DF)), at(3.35, 0.95, [0.15, 2.75], DOOR()), at(3.35, 0.95, [2.95, 3.7], SASH(1, 1, DF)), at(4.85, 1.4, [0.85, 3.7], SASH(1, 2, DF))],
      shell: {ridge: 17.3, eaves: 16.9, run: 1.5, depth: 16.5}, cornice: {y: [15.3, 16.5, 16.95], proj: 0.5},
      extra: (t, f) => {
        sills(t, f, c, w, rows.map(q => q[0]), C.frame); for (const s of c) for (const r of [0, 1, 2]) windowRail(t, f, s, w, rows[r][0] + 0.02, 0.46, C.stone, {out: 0.14, bars: 11}); anchors(t, f, [0.18, 2.06, 3.84, 5.7].flatMap(s => [7.15, 9.95, 12.65].map((y): [number, number] => [s, y])), C.iron);
        slab(t, f.f, m, 15.5, 0.62, 0.85, 0.06, C.dark, 0.06); slab(t, f.f, m, 15.6, 0.3, 0.7, 0.05, C.red, 0.12); for (const s of [0.28, L - 0.28]) { slab(t, f.f, s, 15.1, 0.34, 1.35, 0.16, C.stone, 0); lumps(t, f.f, s, 16.1, 0.14, [[0, 0, 0.17, 1, 1.3, 0.8]], C.stone); }
        longBand(t, f, 0, L, 3.8, 4.12, 0.14, C.cream); longBand(t, f, 0, L, 4.12, 4.34, 0.36, C.cream); for (const s of [0.12, 1.12, 2.77, 3.98, L - 0.13]) slab(t, f.f, s, 0.15, 0.2, 3.65, 0.12, C.cream, 0); for (const s of [0.16, L - 0.16]) lumps(t, f.f, s, 4.0, 0.16, [[0, 0, 0.15, 1, 1.6, 1]], C.cream);
      }});
  }
  { // ---- 218: the smallest, low rows of narrow windows, a triple loft window under a plain bell gable with a pink hatch, a small-paned pui
    const c = [0.87, 2.27, 3.7], m = 2.3, L = 4.49, w = 1.02;
    const side: [number, number][] = [[2.2, 9.0], [1.85, 9.3], [1.55, 9.75], [1.28, 10.25], [1.05, 10.75], [0.92, 11.1], [0.84, 11.4], [0.72, 11.66], [0.52, 11.86], [0.28, 11.97], [0.08, 12.0]];
    houses.push({k: 3, tag, at: line([4.74, -16.23], [5.06, -20.71]), wall: C.brown, pui: [3.2, C.cream],
      wins: [...cells(c, w, [g.p(3.85, 5.25), g.p(5.85, 7.35)], SASH(1, 2, E)), at(0.8, 0.72, [0.15, 2.35], DOOR()), at(0.8, 0.72, [2.5, 3.1], SASH(3, 3)), at(1.98, 0.8, [0.15, 2.35], DOOR()), at(1.98, 0.8, [2.5, 3.1], SASH(3, 3)), at(3.4, 1.5, [0.75, 3.1], SASH(6, 8, {edge: 0.06, bar: 0.03}))],
      shell: {ridge: 11.4, depth: 12.4}, gable: {axis: m, neckHalf: 0.84, shoulderY: 9.0, footY: 8.15, clawTopY: 11.4, corniceY: 11.6, corniceH: 0.1, corniceHalf: 0.84, apexY: 12.0, crown: 'segment', hoist: 10.85, step: {swept: true, coping: 0.07, steps: side}},
      extra: (t, f) => {
        faceWindow(t, f, m, 8.25, 1.72, 1.17, 0, {frame: C.stone, dark: C.glass}); for (const e of [-0.42, 0.42]) slab(t, f.f, m + e, 8.3, 0.09, 1.05, 0.04, C.stone, 0.1); slab(t, f.f, m, 8.12, 1.9, 0.12, 0.12, C.frame, 0); slab(t, f.f, m, 9.85, 0.62, 0.7, 0.05, C.stone, 0); slab(t, f.f, m, 9.92, 0.48, 0.56, 0.04, C.red, 0.05); sills(t, f, c, w, [3.85, 5.85], C.frame);
        anchors(t, f, [0.15, 1.57, 2.98, 4.32].flatMap(s => [5.5, 7.75].map((y): [number, number] => [s, y])), C.iron); longBand(t, f, 0, L, 3.15, 3.32, 0.12, C.cream); longBand(t, f, 0, L, 3.32, 3.46, 0.3, C.cream); longBand(t, f, 2.6, 4.2, 0.1, 0.6, 0.05, C.hard); for (const s of [0.14, 2.5, 4.35]) slab(t, f.f, s, 0.15, 0.2, 3.0, 0.1, C.cream, 0);
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
