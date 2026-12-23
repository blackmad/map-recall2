import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {lumps, stoop} from './canal-front-kit';
import {crest} from './canal-gables';
import {cantedBayOn} from './canted-bay-kit';
import {canalRow, photoGrid, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-351-355-footprints.json';

/**
 * Keizersgracht 351 to 355, seen from the canal left to right: a red-brown house of two bays under a panelled lijst, a white neck-gabled house with red
 * loft shutters and a gilt crown over its middle window, and a dark one with a two-storey wooden bay under a round-topped neck. Places and heights off
 * the car of 6 March 2023 across the water (TMX7316010203-002990_pano_0008_000108) and the boat of 22 January 2021 (001975_pano_0000_000166); doors and
 * ground floors off the street cars of December 2022 and March 2023.
 */
const C = {red: 'brick', white: 'pink', black: 'ochre', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'bronze', gilt: 'gold', shutter: 'red', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.1};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-274', g = photoGrid(0, -0.15);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };

export function buildKeizersgracht351355(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 351
    const c = [1.18, 3.2], w = 1.26, L = 4.42, y: [number, number, number] = [g.y(12.15), g.y(13.1), g.y(13.5)];
    houses.push({k: 0, tag, at: line([-7.941, -3.465], [-8.226, 0.95]), wall: C.red, pui: [0.5, C.hard],
      wins: [...cells(c, w, [g.p(4.6, 6.85), g.p(7.75, 9.55)], SASH(1, 2, {edge: 0.09})), ...cells(c, w, [g.p(10.05, 11.75)], SASH(2, 2, {edge: 0.09})), at(c[0], 1.1, [0.6, 2.85], DOOR()), at(c[0], 1.1, [2.95, 3.7], SASH(2, 1, DF)), at(3.05, 1.7, [1.2, 3.7], SASH(1, 2, DF))],
      shell: {ridge: 13.6, eaves: y[2] - 0.05, run: 4, depth: 13.2}, cornice: {y, proj: 0.45, consoles: [0.2, 2.2, L - 0.2]},
      extra: (t, f) => {
        sills(t, f, c, w, [4.6, 7.75, 10.05], C.stone); for (const s of [1.2, 3.2]) { slab(t, f.f, s, y[0] + 0.22, 1.5, 0.5, 0.05, C.hard, 0.06); } longBand(t, f, 0, L, y[0] - 0.02, y[0] + 0.1, 0.14, C.stone);
        slab(t, f.f, 2.2, y[2] - 0.02, 0.5, 0.16, 0.5, C.dark, -0.3); slab(t, f.f, 3.05, 1.06, 1.86, 0.13, 0.12, C.stone, 0); for (const y0 of [4.25, 7.3, 9.75]) for (const s of [0.28, 2.2, L - 0.25]) slab(t, f.f, s, g.y(y0), 0.06, 0.5, 0.05, C.dark, 0);
        slab(t, f.f, c[0], 0, 1.7, 0.3, 0.9, C.hard, 0); slab(t, f.f, c[0], 0.3, 1.4, 0.27, 0.5, C.hard, 0); for (const e of [-1, 1]) { slab(t, f.f, c[0] + e * 0.86, 0, 0.05, 1.35, 0.05, C.iron, 0.8); slab(t, f.f, c[0] + e * 0.86, 1.3, 0.04, 0.05, 0.8, C.iron, 0.02); }
      }});
  }
  { // ---- 353: the middle bay stands forward on the first floor, under a gilt crown
    const c = [0.9, 2.27, 3.66], m = c[1], w = 0.96, L = 4.58, D = 3.66, foot = g.y(13.98);
    houses.push({k: 1, tag, at: line([-8.226, 0.95], [-8.507, 5.52]), wall: C.white,
      wins: [...cells([c[0], c[2]], w, [g.p(5.3, 7.7)], SASH(1, 2, E)), at(m, 1.02, g.p(5.3, 7.75), SASH(1, 2, E)), ...cells([c[0], c[2]], w, [g.p(8.95, 10.55), g.p(11.65, 13.05)], SASH(1, 2, E)), at(m, 0.9, g.p(8.95, 10.5), SASH(1, 1, E)), at(m, 0.96, g.p(11.65, 13.05), SASH(2, 1, E)), ...cells(c.slice(0, 2), w, [g.p(1.95, 4.1)], SASH(1, 2, E)), at(D, 0.94, [0.95, 3.2], {...DOOR(), back: C.shutter}), at(D, 0.94, [3.3, 3.92], SASH(1, 1, E)), ...cells(c.slice(0, 2), 0.95, [[0.15, 0.6]], SASH(3, 1, DF))],
      shell: {ridge: 16.3, depth: 13.6}, gable: {axis: m, neckHalf: 0.98, shoulderY: foot + 0.1, footY: foot, clawTopY: g.y(15.95), corniceY: g.y(16.0), corniceH: 0.18, corniceHalf: 1.2, crownHalf: 0.92, apexY: g.y(17.05), crown: 'segment', neck: {scroll: 0.3, wingTop: 0.2, ledge: true}},
      extra: (t, f) => {
        longBand(t, f, 0, L, foot - 0.22, foot + 0.02, 0.16, C.stone); slab(t, f.f, m, foot + 0.12, 1.02, 1.3, 0.05, C.shutter, 0.0); for (const e of [-1, 1]) slab(t, f.f, m + e * 0.55, foot + 0.12, 0.09, 1.4, 0.09, C.stone, 0); slab(t, f.f, m, foot + 1.43, 1.2, 0.1, 0.09, C.stone, 0); slab(t, f.f, m, foot + 0.12, 0.03, 1.28, 0.03, C.dark, 0.05); drawHoistBeam(t, f, m, g.y(15.62), {c: C.stone, hookC: C.dark, reach: 0.8, out: 0.02, hook: {}});
        for (const s of [0.2, L - 0.2]) crest(t, f.f, s, foot + 0.1, 0.62, 'vase', C.stone, 0.12);
        for (const [r, y] of [[c, 5.3], [c, 11.65]] as [number[], number][]) sills(t, f, r, w, [y], C.stone); longBand(t, f, 0.3, L - 0.3, g.y(10.55) + 0.02, g.y(10.55) + 0.12, 0.08, C.stone); sills(t, f, [c[0], c[2]], w, [8.95], C.stone);
        for (const e of [-1, 1]) { slab(t, f.f, m + e * 0.66, g.y(5.0), 0.2, 2.8, 0.12, C.stone, 0); slab(t, f.f, m + e * 0.66, g.y(7.35), 0.24, 0.45, 0.22, C.stone, 0); lumps(t, f.f, m + e * 0.66, g.y(5.75), 0.12, [[0, 0, 0.13, 0.8, 2, 0.7], [0, 0.45, 0.1, 0.8, 1.6, 0.7]], C.stone); slab(t, f.f, m + e * 0.7, g.y(4.35), 0.24, 0.5, 0.26, C.stone, 0); } slab(t, f.f, m, g.y(7.8), 1.75, 0.16, 0.34, C.stone, 0); poly(t, f.f, m, g.y(7.96), [[0.75, 0], [0.3, 0.16], [-0.3, 0.16], [-0.75, 0]], 0.2, C.stone, 0);
        lumps(t, f.f, m, g.y(8.3), 0.12, [[0, 0, 0.2, 1.1, 0.8, 0.6], [-0.17, 0.12, 0.08, 1, 1.4, 1], [0, 0.17, 0.09, 1, 1.5, 1], [0.17, 0.12, 0.08, 1, 1.4, 1], [0, 0.34, 0.06, 1, 1, 1]], C.gilt);
        longBand(t, f, 0, L, g.y(4.9), g.y(5.02), 0.18, C.stone); longBand(t, f, 0, L, g.y(4.35), g.y(4.45), 0.08, C.stone); for (const y of [2.1, 2.55, 3.0, 3.45]) for (const s of [0.18, 1.58, 2.96]) slab(t, f.f, s, y, 0.3, 0.38, 0.04, C.stone, 0); sills(t, f, c.slice(0, 2), w, [1.95], C.stone); longBand(t, f, 0, 3.1, 1.32, 1.44, 0.08, C.stone);
        lumps(t, f.f, 2.98, 3.0, 0.3, [[0, 0, 0.12, 0.8, 1.6, 0.8]], C.iron); slab(t, f.f, 2.98, 2.95, 0.04, 0.05, 0.28, C.iron, 0); stoop(t, f.f, {t0: 3.05, t1: L - 0.05, top: 0.9, depth: 0.95, flights: [{t: 3.05, dir: -1, n: 4}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 355: a two-storey wooden bay on a deep moulded foot
    const c = [0.85, 2.08, 3.3], m = 2.05, L = 4.11, foot = g.y(13.4), up = (y: number) => g.y(y);
    houses.push({k: 2, tag, at: line([-8.507, 5.52], [-8.76, 9.619]), wall: C.black, pui: [2.2, C.hard],
      wins: [...cells(c, 0.92, [g.p(11.65, 13.1)], SASH(1, 2, E)), at(0.7, 0.85, g.p(2.65, 4.9), SASH(1, 2, DF)), at(2.0, 1.14, g.p(2.65, 4.9), SASH(1, 2, DF)), at(3.4, 0.85, g.p(2.65, 4.9), SASH(1, 2, DF)), at(0.8, 1.24, [0.2, 1.45], SASH(3, 1, DF)), at(2.85, 1.3, [0.15, 1.5], DOOR())],
      shell: {ridge: 16.4, depth: 13.0}, gable: {axis: m, neckHalf: 0.95, shoulderY: foot + 0.1, footY: foot, clawTopY: g.y(15.2), corniceY: g.y(16.15), corniceH: 0.18, corniceHalf: 1.12, crownHalf: 0.9, apexY: g.y(17.15), crown: 'segment', hoist: g.y(15.75), neck: {scroll: 0.28, wingTop: 0.16, ledge: true, lights: [{s: m, w: 0.98, y: g.p(13.75, 15.2), cols: 2, rows: 1, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => {
        const plan = {t: m, base: 3.3, front: 2.4, out: 0.7}, colours = {wall: C.stone, trim: C.stone, glass: C.glass, frame: C.dark};
        cantedBayOn(t, f.f, {plan, body: [up(5.9), up(11.05)], colours, windows: [{y0: up(6.4), y1: up(8.15), cols: 3, rows: 1, sideCols: 1, margin: 0.1, out: 0.02}, {y0: up(9.2), y1: up(10.75), cols: 3, rows: 1, sideCols: 1, margin: 0.1, out: 0.02}], bands: [{y: up(6.12), h: 0.16, d: 0.1}, {y: up(8.4), h: 0.13, d: 0.16}, {y: up(8.95), h: 0.12, d: 0.08}, {y: up(11.05), h: 0.18, d: 0.2}]});
        slab(t, f.f, m, up(5.62), 3.75, 0.3, 0.98, C.stone, 0); slab(t, f.f, m, up(5.32), 3.6, 0.3, 0.82, C.stone, 0); slab(t, f.f, m, up(5.05), 3.4, 0.27, 0.5, C.stone, 0); for (const e of [-1, 1]) slab(t, f.f, m + e * 1.75, up(4.5), 0.16, 0.8, 0.36, C.stone, 0);
        sills(t, f, c, 0.92, [11.65], C.stone); longBand(t, f, 0, L, 2.2, 2.36, 0.2, C.stone); for (const s of [0.24, 1.64, 3.78]) slab(t, f.f, s, 0.02, 0.26, 2.18, 0.05, C.hard, 0); for (const s of [0.14, L - 0.14]) for (const y of [10.8, 11.9]) slab(t, f.f, s, y, 0.05, 0.5, 0.04, C.dark, 0);
        slab(t, f.f, 0.35, 14.3, 0.62, 1.9, 0.8, C.black, -1.6); slab(t, f.f, 0.35, 16.2, 0.72, 0.1, 0.9, C.hard, -1.65); slab(t, f.f, 2.85, 0, 1.6, 0.14, 0.4, C.hard, 0);
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
