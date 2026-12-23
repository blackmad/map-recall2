import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {stoop} from './canal-front-kit';
import {cantedBayOn} from './canted-bay-kit';
import {archMouth, canalRow, photoGrid, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-357-361-footprints.json';

/**
 * Herengracht 357 to 361, seen from the canal left to right: a brick house of about 1900 with a white two-storey bay, a gabled attic light and a
 * hooded porch; a dark neck gable; and a small red crowstep gable with white bands over a wooden pui. Places and heights off the boat of 22 January 2021
 * (TMX7316010203-001975_pano_0000_000490, 000491), checked on the car of January 2019 across the water; doors off the street car of February 2023.
 */
const C = {brown: 'ochre', black: 'bronze', red: 'brick', grey: 'pink', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.06}, E = {edge: 0.1};
type P2 = [number, number];
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-274', g = photoGrid(0, 0.1), arc = (q: number, n = 12): P2[] => Array.from({length: n + 1}, (_, i): P2 => [q * Math.cos(Math.PI * i / n), q * Math.sin(Math.PI * i / n)]);
const bow = (top: number, rise = 0.25) => ({head: {spring: top - rise, segmental: true}});
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };

export function buildHerengracht357361(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 357
    const m = 1.85, R = 4.3, L = 5.25;
    houses.push({k: 0, tag, at: line([-6.047, -2.943], [-6.363, 2.295]), wall: C.brown, pui: [0.3, C.hard],
      wins: [at(R, 0.78, g.p(6.1, 8.45), SASH(1, 2, E)), at(R, 0.78, g.p(9.45, 11.6), SASH(1, 2, E)), at(m, 1.2, g.p(12.95, 14.85), SASH(2, 1, DF), bow(g.y(14.85), 0.4)), at(R, 0.9, g.p(12.95, 14.5), SASH(2, 1, DF), bow(g.y(14.5), 0.3)), ...cells([0.82, 2.88], 0.54, [g.p(2.9, 5.2)], SASH(1, 2, DF)), at(m, 1.3, g.p(2.9, 5.2), SASH(1, 2, DF)), at(0.85, 0.85, [0.2, 1.95], DOOR()), at(2.55, 2.0, [0.6, 1.95], SASH(3, 1, DF))],
      shell: {ridge: 16.0, eaves: 15.6, run: 4, depth: 11.0}, cornice: {y: [15.42, 15.5, 15.68], proj: 0.22, t: [2.9, L]},
      extra: (t, f) => {
        const colours = {wall: C.stone, trim: C.stone, glass: C.glass, frame: C.dark};
        cantedBayOn(t, f.f, {plan: {t: m, base: 2.8, front: 1.8, out: 0.75}, body: [g.y(6.1), g.y(12.25)], colours, windows: [{y0: g.y(6.6), y1: g.y(8.65), cols: 1, rows: 2, sideCols: 1, margin: 0.12, out: 0.02}, {y0: g.y(9.9), y1: g.y(11.95), cols: 1, rows: 2, sideCols: 1, margin: 0.12, out: 0.02}], bands: [{y: g.y(6.15), h: 0.16, d: 0.1}, {y: g.y(8.85), h: 0.16, d: 0.16}, {y: g.y(9.6), h: 0.12, d: 0.1}, {y: g.y(12.1), h: 0.16, d: 0.14}, {y: g.y(12.26), h: 0.14, d: 0.26}], corbel: {y0: g.y(5.45), foot: 0.7, colour: C.dark}});
        for (const s of [1.17, 2.53]) { slab(t, f.f, s, g.y(4.55), 0.2, 1.1, 0.26, C.stone, 0); slab(t, f.f, s, g.y(5.1), 0.22, 0.55, 0.5, C.stone, 0); } slab(t, f.f, m, g.y(2.72), 3.0, 0.16, 0.18, C.stone, 0); slab(t, f.f, m, 2.08, 3.35, 0.24, 0.1, C.stone, 0);
        for (const y of [5.95, 12.72]) { longBand(t, f, 0, 0.42, g.y(y), g.y(y) + 0.2, 0.06, C.stone); longBand(t, f, 3.28, L, g.y(y), g.y(y) + 0.2, 0.06, C.stone); } for (const y of [8.45, 11.6]) slab(t, f.f, R, g.y(y) + 0.02, 1.0, 0.2, 0.06, C.stone, 0); sills(t, f, [R], 0.78, [9.45], C.stone);
        for (const [s, w, y] of [[m, 1.2, 14.85], [R, 0.9, 14.5]]) { slab(t, f.f, s, g.y(y) - 0.04, 0.26, 0.42, 0.12, C.stone, 0); for (const e of [-1, 1]) for (const [k, l] of [[0.55, 0.42], [0.3, 0.3], [0.05, 0.18]]) slab(t, f.f, s + e * (w / 2 + 0.02 + l / 2), g.y(y) - 0.95 + k, l, 0.2, 0.07, C.stone, 0); }
        longBand(t, f, 0, 0.8, 15.42, 15.68, 0.2, C.stone); poly(t, f.f, m, 15.1, [[1.05, 0], [1.05, 0.82], [0.72, 0.82], [0.72, 1.02], [0.42, 1.02], [0.42, 1.22], [-0.42, 1.22], [-0.42, 1.02], [-0.72, 1.02], [-0.72, 0.82], [-1.05, 0.82], [-1.05, 0]], 0.58, C.brown, -0.5); for (const e of [-1, 1]) { slab(t, f.f, m + e * 0.9, 15.92, 0.42, 0.09, 0.7, C.stone, -0.54); slab(t, f.f, m + e * 0.56, 16.12, 0.34, 0.09, 0.7, C.stone, -0.54); } slab(t, f.f, m, 16.32, 0.94, 0.09, 0.7, C.stone, -0.54); slab(t, f.f, R, 15.2, 0.12, 0.16, 1.2, C.stone, 0); slab(t, f.f, R, 14.95, 0.03, 0.25, 0.03, C.dark, 1.1);
        archMouth(t, f, R - 0.02, 1.75, 3.6, 0.52, {ring: C.hard, dark: C.dark}, {band: 0.16, out: 0.12}); poly(t, f.f, R - 0.02, 4.12, [[0.85, -0.12], [0.85, 0.02], [0, 0.34], [-0.85, 0.02], [-0.85, -0.12], [0, 0.2]], 0.3, C.hard, 0); for (const e of [-0.27, 0.27]) archMouth(t, f, R - 0.02 + e, 4.52, 4.85, 0.17, {ring: C.stone, dark: C.dark}, {band: 0.08, out: 0.08});
        stoop(t, f.f, {t0: 3.72, t1: 4.86, top: 1.7, depth: 0.6, flights: [{t: 3.72, dir: -1, n: 8}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 359
    const c = [0.95, 2.45, 4.02], m = c[1], S = [c[0], c[2]], L = 4.84, foot = g.y(12.7);
    houses.push({k: 1, tag, at: line([-6.363, 2.295], [-6.637, 7.128]), wall: C.black, pui: [1.95, C.grey],
      wins: [...cells(S, 1.0, [g.p(5.3, 7.3), g.p(8.1, 9.85)], SASH(2, 2, E)), ...cells([m], 1.26, [g.p(5.3, 7.3), g.p(8.1, 9.85)], SASH(2, 2, E)), ...cells(S, 0.94, [g.p(10.85, 12.1)], SASH(2, 2, E)), at(m, 1.22, g.p(10.75, 12.15), SASH(2, 1, E)), ...cells(c.slice(1), 1.22, [g.p(2.1, 4.3)], SASH(2, 2, E)), at(c[0], 0.88, [1.45, 3.55], DOOR()), at(c[0], 0.88, [3.68, 4.4], SASH(1, 1, E)), ...cells(c.slice(1), 1.05, [[0.35, 1.4]], SASH(3, 1, E))],
      shell: {ridge: 16.3, depth: 14.2}, gable: {axis: m, neckHalf: 1.05, shoulderY: g.y(13.15), footY: foot, clawTopY: g.y(15.5), corniceY: g.y(16.05), corniceH: 0.2, corniceHalf: 1.35, crownHalf: 1.0, apexY: g.y(17.25), crown: 'segment', hoist: g.y(15.45), neck: {scroll: 0.32, wingTop: 0.24, ledge: true, lights: [{s: m, w: 1.14, y: g.p(12.8, 14.2), cols: 1, rows: 1, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => {
        sills(t, f, S, 1.0, [5.3, 8.1, 10.85], C.stone); sills(t, f, [m], 1.26, [5.3, 8.1, 10.75], C.stone); sills(t, f, c.slice(1), 1.22, [2.1], C.stone); poly(t, f.f, m, g.y(15.75), [[0.42, 0], [0.42, 0.18], ...arc(0.3, 8).map(([x, y]): P2 => [x, y * 0.4 + 0.18]), [-0.42, 0.18], [-0.42, 0]], 0.06, C.stone, 0);
        for (const e of [-1, 1]) slab(t, f.f, c[0] + e * 0.53, 1.4, 0.14, 3.05, 0.1, C.stone, 0); slab(t, f.f, c[0], 4.44, 1.3, 0.13, 0.18, C.stone, 0); ringSlab(t, f.f, c[0], 4.04, 0.2, 0.25, 0.05, C.stone, -0.1, 14); for (const s of [0.15, 1.7, 3.25, L - 0.15]) slab(t, f.f, s, g.y(12.35), 0.05, 0.45, 0.04, C.dark, 0); longBand(t, f, 1.6, L, 1.86, 1.98, 0.07, C.grey);
        stoop(t, f.f, {t0: 0.3, t1: 1.62, top: 1.4, depth: 1.0, flights: [{t: 1.62, dir: 1, n: 7}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 361
    const m = 2.56, c = [1.45, 3.68], L = 5.14, foot = g.y(9.75);
    houses.push({k: 2, tag, at: line([-6.637, 7.165], [-6.982, 12.293]), wall: C.red, pui: [1.9, C.red],
      wins: [...cells(c, 1.18, [g.p(5.3, 7.1)], SASH(2, 2, {...DF, edge: 0.09})), at(m, 1.12, g.p(8.42, 9.6), SASH(2, 1, E)), ...cells([1.12, 4.0], 0.58, [g.p(8.42, 9.6)], SASH(1, 2, E)), at(m, 4.1, [3.42, 4.24], SASH(10, 2, {edge: 0.1, bar: 0.05})), at(0.72, 0.8, [2.0, 3.1], SASH(2, 2, DF)), at(1.72, 0.86, [1.15, 3.1], DOOR()), at(2.85, 0.95, [2.0, 3.1], SASH(3, 2, DF)), at(4.05, 1.1, [2.0, 3.1], SASH(3, 2, DF)), at(3.85, 1.7, [0.35, 1.15], SASH(4, 2, E))],
      shell: {ridge: 12.9, depth: 11.4}, gable: {axis: m, neckHalf: 0.4, shoulderY: foot + 0.1, footY: foot, clawTopY: 13.0, corniceY: 13.1, corniceH: 0.05, corniceHalf: 0.4, apexY: 13.6, crown: 'segment', step: {steps: [[2.5, 10.35], [2.0, 11.05], [1.5, 11.8], [1.0, 12.6], [0.52, 13.1], [0.2, 13.55]], coping: 0.09, lights: [{s: m + 0.02, w: 0.6, y: g.p(10.7, 11.6)}]}},
      extra: (t, f) => {
        for (const s of c) { poly(t, f.f, s, g.y(7.28), [...arc(0.7), ...arc(0.52).reverse()], 0.07, C.red, 0); poly(t, f.f, s, g.y(7.28), arc(0.52), 0.05, C.dark, 0); slab(t, f.f, s, g.y(7.1), 0.22, 0.26, 0.12, C.stone, 0); for (const e of [-1, 1]) slab(t, f.f, s + e * 0.7, g.y(7.1), 0.3, 0.3, 0.1, C.stone, 0); }
        for (const y of [5.9, 6.6]) for (const [p, q] of [[0, 0.8], [2.1, 3.03], [4.33, L]]) longBand(t, f, p, q, g.y(y), g.y(y) + 0.13, 0.05, C.stone); longBand(t, f, 0, L, g.y(8.1), g.y(8.25), 0.07, C.stone); for (const [p, q] of [[0, 0.75], [1.45, 1.96], [3.16, 3.67], [4.33, L]]) longBand(t, f, p, q, g.y(9.4), g.y(9.6), 0.05, C.stone); poly(t, f.f, m, g.y(9.68), [[0.2, 0.34], [-0.2, 0.34], [-0.12, 0], [0.12, 0]], 0.1, C.stone, 0); for (const s of [1.12, 4.0]) slab(t, f.f, s, g.y(9.64), 0.2, 0.2, 0.08, C.stone, 0); for (const e of [-1, 1]) slab(t, f.f, m + e * 0.72, g.y(8.42), 0.26, 1.18, 0.05, C.dark, 0);
        slab(t, f.f, m, g.y(10.55), 2.5, 0.1, 0.05, C.stone, 0); poly(t, f.f, m + 0.02, g.y(11.66), [[0.2, 0.3], [-0.2, 0.3], [-0.12, 0], [0.12, 0]], 0.1, C.stone, 0); drawHoistBeam(t, f, m, g.y(12.1), {c: C.red, hookC: C.dark, reach: 0.7, out: 0.02, hook: {}}); sills(t, f, c, 1.18, [5.3], C.stone);
        longBand(t, f, 0, L, 4.7, 4.8, 0.12, C.stone); longBand(t, f, 0, L, 4.3, 4.46, 0.18, C.stone); longBand(t, f, 0.1, L - 0.1, 5.18, 5.3, 0.2, C.stone); for (const s of [0.24, m, L - 0.24]) slab(t, f.f, s, 4.8, 0.34, 0.38, 0.12, C.stone, 0); longBand(t, f, 0, L, 3.14, 3.4, 0.12, C.stone); for (const s of [0.13, 1.21, 2.27, 3.41, L - 0.24]) slab(t, f.f, s, 1.9, s > 4.5 ? 0.42 : 0.16, 1.24, 0.09, C.stone, 0); for (const s of [0.18, L - 0.18]) slab(t, f.f, s, 3.4, 0.3, 0.9, 0.09, C.stone, 0); longBand(t, f, 0, 1.2, 1.85, 1.99, 0.12, C.stone); longBand(t, f, 2.25, L, 1.85, 1.99, 0.12, C.stone);
        stoop(t, f.f, {t0: 0.1, t1: 2.5, top: 1.1, depth: 1.0, flights: [{t: 2.5, dir: 1, n: 5}], stone: C.hard, rail: C.iron});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
