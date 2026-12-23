import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {lumps, stoop} from './canal-front-kit';
import {crest} from './canal-gables';
import {canalRow, onOnePlane, photoGrid, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-578-580-footprints.json';

/**
 * Prinsengracht 580 and 578, seen from the canal left to right: a tall dark-grey neck gable with scrolled wings and a ringed light over its door, and a
 * black house under a deep white attic with a half-round light in it. Places and heights off the boat of 22 January 2021
 * (TMX7316010203-001974_pano_0000_001153, 001154), raised 0.35 m to the pavement; doors off the street cars of February and March 2023. The map draws
 * 580's stoop as part of the house; its wall is one plane.
 */
const C = {grey: 'brick', black: 'bronze', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, E = {edge: 0.1};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-13', g = photoGrid(0, 0.35), arc = (q: number, n = 14): P2[] => Array.from({length: n + 1}, (_, i): P2 => [q * Math.cos(Math.PI * i / n), q * Math.sin(Math.PI * i / n)]);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
const A580 = line([4.25, -6.16], [-1.752, -7.554]), A578 = line([-1.752, -7.554], [-7.878, -8.985]);

export function buildPrinsengracht578580(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 580
    const c = [1.28, 3.13, 5.02], m = c[1], w = 1.26, L = A580.L, D = 1.3, foot = g.y(13.2);
    houses.push({k: 0, tag, at: A580, wall: C.grey, pui: [g.y(1.85), C.hard],
      wins: [...cells(c, w, [g.p(5.35, 7.85)], SASH(2, 1, {...E, bars: [1.75]} as never)), ...cells(c, w, [g.p(8.45, 10.4)], SASH(2, 1, {...E, bars: [1.35]} as never)), ...cells([c[0], c[2]], w, [g.p(11.35, 12.7)], SASH(2, 1, E)), at(m, w, g.p(11.05, 12.7), SASH(2, 1, E)), ...cells(c.slice(1), w, [g.p(1.95, 4.6)], SASH(1, 2, E)), at(D, 1.08, [1.55, 3.85], DOOR()), at(D, 1.08, [4.02, 4.95], SASH(1, 1, E)), at(5.3, 1.2, [0.3, 1.45], SASH(2, 1, DF)), at(3.6, 0.7, [0.3, 1.2], SASH(1, 1, DF))],
      shell: {ridge: 17.1, depth: 11.6}, gable: {axis: m, neckHalf: 1.27, shoulderY: g.y(13.32), footY: foot, clawTopY: g.y(15.9), corniceY: g.y(16.55), corniceH: 0.22, corniceHalf: 1.5, apexY: g.y(17.25), crown: 'segment', hoist: g.y(16.0), bell: {feet: {kind: 'scroll', r: 0.36}, band: 0.26, crest: {kind: 'palmette', h: 0.6}, lights: [{s: m, w: 1.2, y: g.p(13.4, 14.75), cols: 2, rows: 1, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => {
        sills(t, f, c, w, [5.35, 8.45], C.stone); sills(t, f, [c[0], c[2]], w, [11.35], C.stone); sills(t, f, [m], w, [11.05], C.stone); sills(t, f, c.slice(1), w, [1.95], C.stone);
        for (const e of [-1, 1]) { slab(t, f.f, D + e * 0.74, 1.5, 0.3, 3.55, 0.16, C.stone, 0); slab(t, f.f, D + e * 0.74, 1.5, 0.36, 0.4, 0.2, C.stone, 0); slab(t, f.f, D + e * 0.74, 5.0, 0.24, 0.3, 0.32, C.stone, 0); } slab(t, f.f, D, 5.03, 1.8, 0.2, 0.2, C.stone, 0); slab(t, f.f, D, 5.22, 2.1, 0.14, 0.4, C.stone, 0); ringSlab(t, f.f, D, 4.48, 0.33, 0.39, 0.05, C.stone, -0.12, 18); for (const e of [-1, 1]) poly(t, f.f, D, 4.48, e > 0 ? [[-0.5, -0.43], [0.5, 0.37], [0.5, 0.43], [-0.5, -0.37]] : [[-0.5, 0.37], [0.5, -0.43], [0.5, -0.37], [-0.5, 0.43]], 0.04, C.stone, -0.12);
        longBand(t, f, 2.5, L, g.y(1.7), g.y(1.82), 0.08, C.hard); stoop(t, f.f, {t0: 0.05, t1: 2.45, top: 1.45, depth: 1.25, flights: [{t: 2.45, dir: 1, n: 8}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 578
    const c = [1.2, 3.16, 5.05], m = c[1], w = 1.28, L = A578.L, y0 = g.y(10.95), top = g.y(13.75), r = 0.66, spring = g.y(11.35);
    houses.push({k: 1, tag, at: A578, wall: C.black, pui: [0.85, C.hard],
      wins: [...cells(c, w, [g.p(3.3, 5.05), g.p(6.15, 8.05)], SASH(3, 3, E)), ...cells([c[0], c[2]], w, [g.p(8.85, 10.15)], SASH(2, 2, E)), at(m, w, g.p(8.7, 10.15), SASH(2, 2, E)), ...cells([c[0], c[2]], 1.2, [[0.95, 2.95]], SASH(3, 3, E)), at(m, 0.95, [0.3, 2.35], DOOR()), at(m, 0.95, [2.46, 2.92], SASH(1, 1, DF))],
      shell: {ridge: 14.4, eaves: top - 0.1, run: 4, depth: 11.9}, cornice: {y: [y0, g.y(13.6), top], proj: 0.24},
      extra: (t, f) => {
        // the attic: an architrave broken by the half-round light, long consoles, panels
        for (const [p, q] of [[0, m - 1.05], [m + 1.05, L]]) { longBand(t, f, p, q, g.y(11.35), g.y(11.5), 0.16, C.stone); longBand(t, f, p, q, g.y(11.95), g.y(12.12), 0.42, C.stone); } poly(t, f.f, m, spring, [[1.02, -0.4], ...arc(1.02), [-1.02, -0.4]], 0.2, C.stone, 0); poly(t, f.f, m, spring, [...arc(1.12), ...arc(0.9).reverse()], 0.42, C.stone, 0); poly(t, f.f, m, spring, [[r, -0.02], ...arc(r), [-r, -0.02]], 0.05, C.dark, 0.2); for (const q of [-0.3, 0, 0.3]) slab(t, f.f, m + q, spring, 0.04, q ? 0.56 : 0.63, 0.03, C.stone, 0.25); slab(t, f.f, m, spring + 0.3, 1.2, 0.04, 0.03, C.stone, 0.25); poly(t, f.f, m, spring, [...arc(r + 0.09), ...arc(r - 0.01).reverse()], 0.1, C.stone, 0.2); slab(t, f.f, m, spring - 0.12, 1.5, 0.11, 0.3, C.stone, 0);
        for (const s of [0.25, 2.2, 4.12, L - 0.25]) { slab(t, f.f, s, g.y(10.95), 0.32, 1.0, 0.28, C.stone, 0); slab(t, f.f, s, g.y(11.7), 0.38, 0.32, 0.42, C.stone, 0); lumps(t, f.f, s, g.y(11.05), 0.24, [[0, 0, 0.15, 1, 1.5, 0.7], [0, -0.22, 0.1, 1, 1.2, 0.7], [0, 0.5, 0.15, 1, 1, 0.9]], C.stone); }
        for (const s of [1.3, 5.0]) { slab(t, f.f, s, g.y(12.4), 1.75, 1.0, 0.05, C.stone, 0.06); slab(t, f.f, s, g.y(12.55), 1.45, 0.7, 0.05, C.stone, 0.11); } for (const s of [0.18, L - 0.18]) { slab(t, f.f, s, top, 0.42, 0.14, 0.4, C.stone, -0.25); crest(t, f.f, s, top + 0.14, 0.62, 'vase', C.stone, -0.2); } drawHoistBeam(t, f, m, g.y(13.1), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.1, hook: {}});
        sills(t, f, c, w, [3.3, 6.15], C.stone); sills(t, f, [c[0], c[2]], w, [8.85], C.stone); sills(t, f, [m], w, [8.7], C.stone); for (const s of [c[0], c[2]]) slab(t, f.f, s, 0.8, 1.34, 0.12, 0.12, C.hard, 0);
        for (const e of [-1, 1]) slab(t, f.f, m + e * 0.6, 0.25, 0.2, 2.75, 0.12, C.stone, 0); slab(t, f.f, m, 2.98, 1.5, 0.12, 0.24, C.stone, 0); poly(t, f.f, m, 3.1, [[0.8, 0], [0.8, 0.12], [0.55, 0.3], [0.25, 0.26], [0, 0.36], [-0.25, 0.26], [-0.55, 0.3], [-0.8, 0.12], [-0.8, 0]], 0.2, C.stone, 0); lumps(t, f.f, m, 3.22, 0.2, [[0, 0, 0.12, 1, 1, 0.6], [-0.42, 0, 0.1, 2, 0.8, 0.6], [0.42, 0, 0.1, 2, 0.8, 0.6]], C.stone); slab(t, f.f, m, 0, 1.5, 0.25, 0.4, C.hard, 0);
        slab(t, f.f, 5.6, 14.1, 0.8, 0.85, 0.7, C.grey, -3); slab(t, f.f, 5.6, 14.95, 0.9, 0.1, 0.8, C.hard, -3.05);
      }});
  }
  canalRow(b, onOnePlane(source as unknown as RowSource, [{k: 0, at: A580, tol: 1.3}, {k: 1, at: A578}]), houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
