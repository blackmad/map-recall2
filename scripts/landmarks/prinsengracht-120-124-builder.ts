import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, line} from './canal-monument-row-kit';
import {crest} from './canal-gables';
import {canalRow, onOnePlane, paneKinds, puiPosts, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-120-124-footprints.json';

/**
 * Prinsengracht 124, 122 and 120, seen from the canal left to right: a brown house with bowed small-paned windows and an old cream wooden front, a
 * neck gable with carved feet and a shell on its head, and a brick house of about 1880 between white pilasters with a gabled loft light. Places and
 * heights off the car across the water of 8 January 2020 (TMX7316010203-001541_pano_0002_000000). The cafe behind the small panes of 124 and the office window of 122 are live.
 */
const C = {brown: 'brick', black: 'bronze', red: 'ochre', cream: 'pink', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.1};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-120', bow = (v: Win): Win => ({...v, head: {spring: v.y[1] - 0.14, segmental: true}});
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, y - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
/** Glazing bars over a live shop window: `n` lights across and `r` up, 3.5 cm wide. */
const lattice = (t: BuildingTools, f: FR, s: number, w: number, [y0, y1]: P2, n: number, r: number, col: Col) => { for (let i = 1; i < n; i++) slab(t, f.f, s - w / 2 + w * i / n, y0, 0.035, y1 - y0, 0.04, col, -0.03); for (let i = 1; i < r; i++) slab(t, f.f, s, y0 + (y1 - y0) * i / r - 0.0175, w, 0.035, 0.036, col, -0.03); };
const A124 = line([5.229, 6.015], [8.001, 0.86]), A122 = line([8.001, 0.86], [10.673, -4.267]), A120 = line([10.673, -4.267], [13.913, -9.525]);

export function buildPrinsengracht120124(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 124
    const c = [1.05, 2.82, 4.62], w = 1.24, L = A124.L, y: [number, number, number] = [12.65, 14.0, 14.5], P = {edge: 0.09, bar: 0.035};
    houses.push({k: 0, tag, at: A124, wall: C.brown, pui: [4.0, C.cream],
      wins: [...[[4.8, 6.95], [7.75, 9.75], [10.5, 12.0]].flatMap(([a, z], i) => cells(c, w, [[a, z]], SASH(4, i === 2 ? 4 : 5, P)).map(bow)), retailBay(1.32, 1.5, [0.9, 3.75], {signs: {main: {y0: 3.78, y1: 3.99, outM: 0.21}}, glass: {paneM: 1.6}, door: false}), at(2.95, 0.98, [0.25, 2.65], DOOR()), at(2.95, 0.98, [2.8, 3.7], SASH(1, 2, DF)), at(4.02, 0.5, [0.9, 3.75], SASH(2, 7, {edge: 0.07, bar: 0.035})), at(4.95, 0.78, [0.25, 2.5], DOOR()), at(4.95, 0.78, [2.62, 3.75], SASH(3, 3, {edge: 0.07, bar: 0.035}))],
      shell: {ridge: 16.6, eaves: y[2] - 0.05, run: 3.5, depth: 13.2}, cornice: {y, proj: 0.5, consoles: [0.18, 1.94, 3.72, L - 0.18]},
      extra: (t, f) => {
        for (const s of c) { slab(t, f.f, s, 13.08, 1.12, 0.5, 0.05, C.dark, 0.06); slab(t, f.f, s, 13.3, 1.12, 0.05, 0.03, C.stone, 0.11); } longBand(t, f, 0, L, 12.84, 13.0, 0.2, C.stone); drawHoistBeam(t, f, c[1], 14.15, {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.1, hook: {}});
        puiPosts(t, f, [[0.24, 0.42], [2.28, 0.24], [3.6, 0.22], [4.42, 0.2], [L - 0.2, 0.36]], 0.3, 3.85, C.cream, 0.12); longBand(t, f, 0, L, 3.85, 4.0, 0.2, C.cream); longBand(t, f, 0, L, 4.0, 4.16, 0.34, C.cream); longBand(t, f, 0, L, 0, 0.3, 0.1, C.hard); slab(t, f.f, 2.95, 0, 1.3, 0.2, 0.4, C.hard, 0); sills(t, f, [1.32], 1.5, [0.9], C.cream); lattice(t, f, 1.32, 1.5, [0.9, 3.75], 5, 7, C.frame);
      }});
  }
  { // ---- 122
    const c = [1.12, 2.8, 4.45], m = c[1], w = 1.12, L = A122.L, foot = 11.95;
    houses.push({k: 1, tag, at: A122, wall: C.black, pui: [3.95, C.cream],
      wins: [...cells(c, w, [[4.4, 6.4], [7.2, 9.1]], SASH(2, 2, E)), ...cells([c[0], c[2]], w, [[9.85, 11.3]], SASH(2, 1, E)), at(m, w, [9.7, 11.35], SASH(2, 1, E)), retailBay(1.9, 2.5, [0.7, 3.2], {signs: {main: {y0: 3.36, y1: 3.7, outM: 0.11}}, door: false}), ...cells([4.05, 4.86], 0.7, [[0.2, 2.35]], DOOR()), ...cells([4.05, 4.86], 0.7, [[2.5, 3.15]], SASH(1, 1, DF))],
      shell: {ridge: 15.1, depth: 12.6}, gable: {axis: m, neckHalf: 1.2, shoulderY: 12.05, footY: foot, clawTopY: 14.2, corniceY: 14.88, corniceH: 0.2, corniceHalf: 1.5, apexY: 15.75, crown: 'segment', hoist: 14.25, bell: {feet: {kind: 'carved', w: 1.25, h: 1.0}, band: 0.2, crest: {kind: 'palmette', h: 0.7}, lights: [{s: m, w: 1.08, y: [12.15, 13.3], cols: 2, rows: 1, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => {
        for (const s of [0.5, L - 0.5]) crest(t, f.f, s, 12.95, 0.65, 'vase', C.stone, 0.0); sills(t, f, c, w, [4.4, 7.2], C.stone); sills(t, f, [c[0], c[2]], w, [9.85], C.stone); sills(t, f, [m], w, [9.7], C.stone);
        puiPosts(t, f, [[0.26, 0.34], [3.42, 0.2], [L - 0.3, 0.46]], 0.1, 3.3, C.cream, 0.14); longBand(t, f, 0, L, 3.3, 3.75, 0.1, C.cream); longBand(t, f, 0, L, 3.75, 3.98, 0.32, C.cream); longBand(t, f, 0.5, 3.3, 0, 0.62, 0.08, C.cream); slab(t, f.f, 4.45, 0, 1.6, 0.16, 0.35, C.hard, 0);
      }});
  }
  { // ---- 120: white pilasters, scalloped sills and a loft light under its own small gable
    const c = [1.25, 3.05, 4.88], m = c[1], w = 1.2, L = A120.L, y: [number, number, number] = [13.95, 14.2, 14.5];
    houses.push({k: 2, tag, at: A120, wall: C.red, pui: [4.0, C.cream],
      wins: [...cells(c, w, [[4.45, 6.45], [7.4, 9.6], [10.5, 12.65]], SASH(2, 1, {...E, bars: [1.45]} as never)), ...cells(c.slice(0, 2), 1.12, [[0.9, 3.15]], SASH(2, 2, E)), at(4.95, 1.0, [0.35, 2.3], DOOR()), at(4.95, 1.0, [2.42, 3.12], SASH(3, 2, DF))],
      shell: {ridge: 17.4, eaves: y[2] - 0.05, run: 4.5, depth: 12.9}, cornice: {y, proj: 0.42},
      extra: (t, f) => {
        for (const s of [0.24, L - 0.24]) { slab(t, f.f, s, 4.25, 0.42, 9.75, 0.1, C.stone, 0); slab(t, f.f, s, 13.35, 0.46, 0.9, 0.2, C.stone, 0); } longBand(t, f, 0.45, L - 0.45, 13.3, 13.45, 0.1, C.stone); longBand(t, f, 0.45, L - 0.45, 13.45, 13.95, 0.02, C.red);
        poly(t, f.f, m, 13.32, [[1.02, 0], [1.02, 2.15], [0, 2.68], [-1.02, 2.15], [-1.02, 0]], 0.7, C.red, -0.25); for (const e of [-1, 1]) { slab(t, f.f, m + e * 0.88, 13.2, 0.36, 2.3, 0.82, C.stone, -0.3); slab(t, f.f, m + e * 0.88, 12.98, 0.24, 0.35, 0.4, C.stone, 0); slab(t, f.f, m + e * 0.92, 15.46, 0.52, 0.16, 0.95, C.stone, -0.34); poly(t, f.f, m, 15.5, e > 0 ? [[1.2, 0], [0, 0.66], [0, 0.42], [1.02, -0.1]] : [[-1.2, 0], [-1.02, -0.1], [0, 0.42], [0, 0.66]], 0.9, C.stone, -0.3); }
        slab(t, f.f, m, 15.9, 0.56, 0.75, 0.62, C.stone, -0.2); slab(t, f.f, m, 16.65, 0.72, 0.12, 0.75, C.stone, -0.26); faceWindow(t, f, m, 13.5, 0.78, 1.25, 0.45, {frame: C.stone, dark: C.dark}); poly(t, f.f, m, 14.75, [[0.39, 0], [0, 0.36], [-0.39, 0]], 0.56, C.stone, 0); drawHoistBeam(t, f, m, 15.45, {c: C.stone, hookC: C.dark, reach: 1.3, out: 0.45, hook: {}});
        for (const y0 of [4.45, 7.4, 10.5]) for (const s of c) { slab(t, f.f, s, y0 - 0.13, w + 0.16, 0.12, 0.14, C.stone, 0); if (y0 > 5) for (const q of [-0.45, 0, 0.45]) poly(t, f.f, s + q, y0 - 0.13, [[0.2, 0], [-0.2, 0], [-0.08, -0.16], [0.08, -0.16]], 0.08, C.stone, 0); } for (const y0 of [6.5, 9.65]) for (const s of c) for (const q of [-0.68, 0.68]) slab(t, f.f, s + q * 0.98, y0, 0.2, 0.26, 0.05, C.stone, 0);
        puiPosts(t, f, [[0.24, 0.42], [4.22, 0.34], [L - 0.3, 0.5]], 0.1, 3.4, C.cream, 0.14); longBand(t, f, 0, L, 3.4, 3.8, 0.1, C.cream); longBand(t, f, 0, L, 3.8, 4.02, 0.34, C.cream); longBand(t, f, 0.5, 4.0, 0, 0.5, 0.08, C.hard); sills(t, f, c.slice(0, 2), 1.12, [0.9], C.stone); slab(t, f.f, 4.95, 0, 1.3, 0.15, 0.7, C.hard, 0); slab(t, f.f, 4.95, 0.15, 1.2, 0.17, 0.4, C.hard, 0);
      }});
  }
  canalRow(b, onOnePlane(source as unknown as RowSource, [{k: 0, at: A124}, {k: 1, at: A122}, {k: 2, at: A120}]), houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
