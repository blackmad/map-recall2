import type {BuildingTools} from './cultural-builders';
import {letters, poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {stoop} from './canal-front-kit';
import {crest} from './canal-gables';
import {canalRow, photoGrid, puiPosts, sweptEdge, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-219-221-footprints.json';

/**
 * Herengracht 219 and 221, seen from the canal left to right: a spout-like swept gable of 1683 with a round light, over the wide mouth of a car park, and
 * a small bell gable with stone shoulders and a white door case. Places and heights off the boat of 22 January 2021
 * (TMX7316010203-001975_pano_0000_000446), raised 0.35 m to the pavement; ground floors off the street cars of April 2022 and December 2024.
 */
const C = {brown: 'brick', pale: 'ochre', gate: 'red', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.12};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-275', g = photoGrid(0, 0.35);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.11, w + 0.1, 0.1, 0.1, col, 0); };

export function buildHerengracht219221(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 219
    const c = [0.95, 4.42], m = 2.7, L = 5.49, foot = 11.35, side: P2[] = [[2.7, 11.85], [2.4, 12.15], [2.05, 12.6], [1.7, 13.2], [1.35, 13.85], [1.0, 14.45], [0.72, 14.9], [0.55, 15.1], [0.52, 15.25]];
    houses.push({k: 1, tag, at: line([-7.238, -9.066], [-7.737, -3.6]), wall: C.brown, pui: [4.45, C.stone],
      wins: [...cells(c, 0.78, [g.p(5.1, 7.45), g.p(8.4, 9.95)], SASH(1, 2, E)), at(m, 1.5, g.p(5.1, 7.45), SASH(2, 2, E)), at(m, 1.5, g.p(8.4, 9.9), SASH(2, 1, {...E, bars: [1.0]} as never)), at(2.18, 3.1, [0.08, 4.0], {...DOOR(), back: C.dark}), at(4.5, 0.78, [0.25, 2.85], DOOR()), at(4.5, 0.78, [3.0, 3.95], SASH(1, 1, DF))],
      shell: {ridge: 15.0, depth: 18.6}, gable: {axis: m, neckHalf: 0.52, shoulderY: 11.7, footY: foot, clawTopY: 14.9, corniceY: 15.1, corniceH: 0.1, corniceHalf: 0.55, apexY: 15.3, crown: 'segment', hoist: 14.35, step: {swept: true, coping: 0.12, steps: side}},
      extra: (t, f) => {
        sweptEdge(t, f, m, side.slice(0, -1), C.stone); for (const s of [0.22, L - 0.22]) slab(t, f.f, s, 11.62, 0.5, 0.24, 0.62, C.stone, -0.46); faceWindow(t, f, m, foot + 0.05, 1.42, 1.42, 0, {frame: C.stone, dark: C.glass}); slab(t, f.f, m, foot + 0.1, 0.06, 1.32, 0.03, C.stone, 0.1); slab(t, f.f, m, 12.33, 1.3, 0.05, 0.03, C.stone, 0.1);
        ringSlab(t, f.f, m, 13.7, 0.26, 0.45, 0.1, C.stone, 0, 20); poly(t, f.f, m, 13.7, Array.from({length: 16}, (_, i): P2 => [0.27 * Math.cos(Math.PI * i / 8), 0.27 * Math.sin(Math.PI * i / 8)]), 0.05, C.dark, 0); for (const s of [0.45, 1.62, 3.78, 4.95]) for (const y of [10.75, 8.2]) slab(t, f.f, s, y, 0.05, 0.6, 0.05, C.dark, 0);
        sills(t, f, c, 0.78, [5.1, 8.4], C.stone); sills(t, f, [m], 1.5, [8.4], C.stone); slab(t, f.f, m, 4.92, 1.65, 0.5, 0.08, C.stone, 0); letters(t, f.f, 'ANNO 1683', m, 5.05, 0.08, 0.028, 0.012, C.dark, 0.035);
        slab(t, f.f, 2.5, 0.08, 2.3, 2.45, 0.05, C.gate, -0.21); for (const s of [1.85, 2.5, 3.15]) slab(t, f.f, s, 1.5, 0.42, 0.24, 0.03, C.dark, -0.16); longBand(t, f, 0.7, 3.7, 2.66, 2.74, 0.04, C.stone, -0.2);
        puiPosts(t, f, [[0.3, 0.44], [3.92, 0.28], [5.16, 0.4]], 0.05, 4.1, C.stone, 0.12); longBand(t, f, 0, L, 4.1, 4.4, 0.1, C.stone); longBand(t, f, 0, L, 4.4, 4.62, 0.36, C.stone); slab(t, f.f, 4.5, 0, 1.1, 0.2, 0.35, C.hard, 0);
      }});
  }
  { // ---- 221
    const c = [0.97, 2.55, 4.12], m = 2.55, w = 1.2, L = 5.19, D = 0.92, foot = 12.35, side: P2[] = [[2.5, 12.75], [2.2, 12.9], [1.85, 13.2], [1.58, 13.6], [1.42, 14.0], [1.36, 14.35], [1.32, 14.6], [0.95, 14.95], [0.55, 15.12], [0.3, 15.18]];
    houses.push({k: 0, tag, at: line([-7.737, -3.6], [-8.149, 1.578]), wall: C.pale, pui: [1.0, C.hard],
      wins: [...cells(c, w, [g.p(5.25, 7.05), g.p(7.95, 9.6), g.p(10.35, 11.9)], SASH(2, 2, E)), ...cells(c.slice(1), w, [[1.95, 4.75]], SASH(2, 3, E)), at(D, 0.82, [1.15, 3.55], DOOR()), at(D, 0.82, [3.72, 4.7], SASH(1, 1, E)), ...cells(c.slice(1), 1.15, [[0.3, 0.9]], SASH(1, 1, E))],
      shell: {ridge: 14.8, depth: 19}, gable: {axis: m, neckHalf: 1.36, shoulderY: 12.6, footY: foot, clawTopY: 14.4, corniceY: 14.7, corniceH: 0.1, corniceHalf: 1.3, apexY: 15.2, crown: 'segment', hoist: 14.15, step: {swept: true, coping: 0.1, steps: side}},
      extra: (t, f) => {
        slab(t, f.f, m, 15.18, 0.36, 0.26, 0.5, C.stone, -0.42); for (const s of [0.36, L - 0.36]) { slab(t, f.f, s, 12.28, 0.72, 0.18, 0.66, C.stone, -0.46); slab(t, f.f, s, 12.46, 0.62, 0.3, 0.6, C.stone, -0.46); crest(t, f.f, s, 12.76, 0.4, 'vase', C.stone, 0.0); }
        faceWindow(t, f, m, foot + 0.35, 1.08, 1.2, 0, {frame: C.stone, dark: C.glass}); slab(t, f.f, m, foot + 0.4, 0.05, 1.1, 0.03, C.stone, 0.1); sills(t, f, c, w, [5.25, 7.95, 10.35], C.stone); for (const s of c.slice(1)) slab(t, f.f, s, 1.83, w + 0.12, 0.12, 0.12, C.stone, 0); for (const s of [0.14, 1.76, 3.33, L - 0.14]) slab(t, f.f, s, 9.95, 0.05, 0.5, 0.05, C.dark, 0);
        for (const e of [-1, 1]) { slab(t, f.f, D + e * 0.56, 1.1, 0.24, 3.75, 0.16, C.stone, 0); slab(t, f.f, D + e * 0.56, 4.5, 0.3, 0.35, 0.26, C.stone, 0); } slab(t, f.f, D, 4.85, 1.45, 0.16, 0.2, C.stone, 0); slab(t, f.f, D, 5.0, 1.62, 0.12, 0.4, C.stone, 0); slab(t, f.f, 4.2, 14.6, 0.6, 1.0, 0.7, C.brown, -5); slab(t, f.f, 4.2, 15.6, 0.7, 0.1, 0.8, C.hard, -5.05);
        stoop(t, f.f, {t0: 0.12, t1: 1.72, top: 1.05, depth: 1.0, flights: [{t: 1.72, dir: 1, n: 5}], stone: C.hard, rail: C.iron});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
