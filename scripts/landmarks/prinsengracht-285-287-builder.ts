import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, line} from './canal-monument-row-kit';
import {anchors, canalRow, paneKinds, photoGrid, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-285-287-footprints.json';

/**
 * Prinsengracht 285 and 287, seen from the canal left to right: a brown front with white bowed windows and a white door case under a plain lijst, and
 * a black warehouse under a spout gable, narrow lights either side of its hoist bay. Places and heights off the boat of 22 January 2021
 * (TMX7316010203-001974_pano_0000_000577), raised 0.4 m to the pavement; the ground floors off the street cars of 2018 and 2020.
 */
const C = {brown: 'brick', black: 'bronze', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.1};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-273', g = photoGrid(0, 0.4), bow = (top: number) => ({head: {spring: top - 0.13, segmental: true}});
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.12, w + 0.16, 0.12, 0.12, col, 0); };

export function buildPrinsengracht285287(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 285
    const c = [1.0, 2.82, 4.62], L = 5.6, w = 1.36, D = c[0];
    houses.push({k: 1, tag, at: line([-6.05, -8.35], [-6.35, -2.76]), wall: C.brown, pui: [1.35, C.hard],
      wins: [...[[4.6, 7.1], [7.8, 9.6], [10.2, 12.0]].flatMap(([a, z]) => cells(c, w, [g.p(a, z)], SASH(2, 2, E)).map(v => ({...v, ...bow(g.y(z))}))), ...cells(c.slice(1), w, [g.p(1.2, 3.8)], SASH(2, 2, E)).map(v => ({...v, ...bow(g.y(3.8))})), at(D, 1.0, [0.6, 3.1], DOOR()), at(D, 1.0, [3.2, 3.95], SASH(1, 1, DF), {head: {spring: 3.65, segmental: true}}), ...cells(c.slice(1), 1.2, [[0.3, 0.8]], SASH(2, 1, DF))],
      shell: {ridge: 14.7, eaves: g.y(14.0), run: 1.5, depth: 17}, cornice: {y: [g.y(12.5), g.y(13.5), g.y(14.0)], proj: 0.5},
      extra: (t, f) => {
        sills(t, f, c, w, [4.6, 7.8, 10.2], C.frame); sills(t, f, c.slice(1), w, [1.2], C.frame); anchors(t, f, [0.16, 1.92, 3.72, 5.44].flatMap(s => [4.1, 7.35, 9.85].map((y): [number, number] => [s, g.y(y)])).filter(([s, y]) => s > 1.95 || y > 5.2), C.iron); drawHoistBeam(t, f, 2.85, g.y(13.1), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.1, hook: {}});
        for (const e of [-1, 1]) { slab(t, f.f, D + e * 0.7, 0.3, 0.38, 4.0, 0.16, C.stone, 0); slab(t, f.f, D + e * 0.7, 0.3, 0.44, 0.35, 0.2, C.stone, 0); } slab(t, f.f, D, 4.02, 1.75, 0.6, 0.13, C.stone, 0); slab(t, f.f, D, 4.6, 1.86, 0.13, 0.3, C.stone, 0); for (const q of [-0.35, 0, 0.35]) slab(t, f.f, D + q, 4.18, 0.24, 0.28, 0.03, C.frame, 0.13); slab(t, f.f, D, 0, 1.9, 0.3, 0.75, C.hard, 0); slab(t, f.f, D, 0.3, 1.5, 0.28, 0.4, C.hard, 0); longBand(t, f, 2.0, L, 1.3, 1.42, 0.08, C.hard);
      }});
  }
  { // ---- 287: a black warehouse; the restaurant's small-paned doors under a bowed head, a side door on the left
    const m = 2.5, sides = [0.87, 4.15], L = 4.94, w = 1.48, foot = g.y(13.55), top = g.y(17.0);
    houses.push({k: 0, tag, at: line([-6.35, -2.7], [-6.64, 2.23]), wall: C.black,
      wins: [...[[4.2, 5.6], [7.2, 8.35], [9.95, 10.9], [12.45, 13.4]].flatMap(([a, z]) => cells(sides, 0.52, [g.p(a, z)], SASH(1, 1, {edge: 0.06})).map(v => ({...v, ...bow(g.y(z))}))), at(m, w, g.p(3.65, 5.6), SASH(1, 2, E)), at(m, w, g.p(6.75, 8.35), SASH(2, 2, DF)), at(m, w, g.p(9.45, 10.9), SASH(1, 1, {edge: 0.12})), at(m, w, g.p(12.5, 13.35), SASH(2, 1, DF)), at(0.85, 0.75, [0.2, 2.7], DOOR(), bow(2.7)), retailBay(3.1, 2.0, [0.2, 2.45], {signs: {main: {y0: 2.6, y1: 2.86, outM: 0.02}}, glass: {paneM: 0.5}}), at(3.1, 2.0, [2.55, 3.15], SASH(6, 1, DF), bow(3.15))],
      shell: {ridge: 17.1, depth: 14.7}, gable: {axis: m, neckHalf: 0.5, shoulderY: foot + 0.1, footY: foot, clawTopY: top - 0.1, corniceY: top - 0.05, corniceH: 0.05, corniceHalf: 0.5, apexY: top, crown: 'segment', step: {swept: true, coping: 0.06, steps: [[2.44, foot + 0.12], [2.36, foot + 0.2], [0.5, top - 0.02], [0.48, top]]}},
      extra: (t, f) => {
        faceWindow(t, f, m, g.y(14.5), 0.86, 1.0, 0, {frame: C.stone, dark: C.glass}); slab(t, f.f, m, top - 0.02, 1.16, 0.17, 0.62, C.stone, -0.42); drawHoistBeam(t, f, m, g.y(16.35), {c: C.stone, hookC: C.dark, reach: 1.1, out: 0.02, hook: {}});
        slab(t, f.f, m, g.y(11.65), w + 0.1, 0.72, 0.07, C.dark, 0); slab(t, f.f, m, g.y(11.95), w + 0.12, 0.06, 0.1, C.stone, 0); for (const y of [3.65, 9.45]) slab(t, f.f, m, g.y(y) - 0.12, w + 0.16, 0.12, 0.12, C.frame, 0); slab(t, f.f, m, g.y(6.75) - 0.12, w + 0.16, 0.12, 0.12, C.frame, 0); sills(t, f, sides, 0.52, [4.2, 7.2, 9.95, 12.45], C.black);
        anchors(t, f, [[1.45, g.y(6.3)], [3.55, g.y(6.3)], [1.45, g.y(11.35)], [3.55, g.y(11.35)]], C.iron); slab(t, f.f, 3.1, 0.2, 0.06, 2.25, 0.04, C.dark, -0.12); for (const s of [1.85, 4.35]) { slab(t, f.f, s, 2.5, 0.2, 0.42, 0.2, C.iron, 0.14); slab(t, f.f, s, 2.92, 0.05, 0.05, 0.2, C.iron, 0); } slab(t, f.f, m, 3.5, 0.3, 0.12, 0.3, C.iron, 0); longBand(t, f, 0, L, 0, 0.18, 0.05, C.hard);
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
