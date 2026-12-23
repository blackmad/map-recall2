import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {lumps, stoop, urn} from './canal-front-kit';
import {canalRow, cutOutline, lidDormer, onOnePlane, photoGrid, puiPosts, stretch, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-662-668-footprints.json';

/**
 * Keizersgracht 662 to 668, three houses of one outline on the map: 668 and 666 together, seven bays of near-black brick with an oak double door in a
 * sandstone case, a stone balcony over it and a toothed cornice; 664, three narrow bays under a white attic with a round light; and 662, lower, with a
 * dormer. Places and heights off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_000075), raised 0.5 m to the pavement; ground floors off
 * the street car of January 2023.
 */
const C = {wall: 'brick', brown: 'ochre', stone: 'stone', sand: 'sandstone', oak: 'bronze', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), S = {edge: 0.12, bar: 0.05}, N = {edge: 0.1, bar: 0.04};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
const tag = 'w01-13', g = photoGrid(0, 0.5), R = source.nativeRings, CUTS = [22.28, 27.75];

export function buildKeizersgracht662668(_w: number, _d: number, b: BuildingTools) {
  const A = line(R[0][0] as P2, R[0][12] as P2), houses: CanalHouse[] = [];
  { // ---- 668 and 666
    const F = stretch(A, 0, CUTS[0]), L = F.L, m = L / 2, c = [-8.95, -6.45, -3.95, 3.95, 6.45, 8.95].map(x => m + x), w = 1.55, y: [number, number, number] = [g.y(14.4), g.y(15.55), g.y(16.1)], P = g.y(1.95), B = g.y(6.6);
    houses.push({k: 0, tag, at: F, wall: C.wall, pui: [P, C.hard],
      wins: [...cells(c, w, [g.p(2.15, 6.05)], SASH(2, 4, S)), ...cells(c, w, [g.p(7.5, 10.5)], SASH(2, 4, S)), ...cells([...c, m], w, [g.p(11.85, 13.7)], SASH(2, 2, S)), at(m, 1.45, g.p(7.0, 10.4), SASH(2, 3, S)), at(m, 1.8, [2.08, 5.1], DOOR()), at(m, 1.8, [5.3, 6.35], SASH(4, 3, {frame: C.dark, edge: 0.06, bar: 0.03})), ...cells([c[1], c[2], c[3], c[4]], 1.4, [[0.4, 1.5]], SASH(3, 1, S)), ...cells([c[0], c[5]], 1.4, [[0.1, 1.85]], DOOR()), at(m, 1.7, [0.1, 1.7], DOOR())],
      shell: {ridge: 18.6, eaves: y[2] - 0.05, run: 3.6, hip: {left: 0, right: 0}, depth: 12}, cornice: {y, proj: 0.62, dentils: 0.36},
      extra: (t, f) => {
        for (const v of [7.5, 11.85]) sills(t, f, v === 7.5 ? c : [...c, m], w + 0.15, [v], C.sand); for (const v of [6.05, 10.5, 13.7]) for (const s of v > 13 ? [...c, m] : c) { slab(t, f.f, s, g.y(v), w + 0.1, 0.16, 0.06, C.sand, 0); slab(t, f.f, s, g.y(v) + 0.16, w + 0.34, 0.09, 0.2, C.sand, 0); }
        for (const s of c) windowRail(t, f, s, w + 0.1, g.y(2.1), 0.6, C.iron, {out: 0.14, bars: 9}); for (const [a, z] of [[0, c[0]], [c[0], c[1]], [c[1], c[2]], [c[2], m - 1.9], [m + 1.9, c[3]], [c[3], c[4]], [c[4], c[5]], [c[5], L]]) { const p = a && c.includes(a) ? a + 0.92 : a, q = c.includes(z) ? z - 0.92 : z; if (q - p > 0.1) longBand(t, f, p, q, g.y(2.5), g.y(2.65), 0.12, C.stone); }
        longBand(t, f, 0, m - 1.9, P, P + 0.1, 0.12, C.hard); longBand(t, f, m + 1.9, L, P, P + 0.1, 0.12, C.hard);
        // the oak door, its case, the balcony and the window over it
        slab(t, f.f, m, 2.12, 1.6, 2.86, 0.065, C.oak, -0.2); slab(t, f.f, m, 2.12, 0.04, 2.86, 0.04, C.dark, -0.135); for (const e of [-1, 1]) for (let k = 0; k < 3; k++) { slab(t, f.f, m + e * 0.42, 2.25 + 0.95 * k, 0.6, 0.78, 0.035, C.oak, -0.135); ringSlab(t, f.f, m + e * 0.42, 2.64 + 0.95 * k, 0.12, 0.17, 0.035, C.iron, -0.1, 10); }
        puiPosts(t, f, [[m - 1.32, 0.62], [m + 1.32, 0.62]], 2.0, B - 0.2, C.sand, 0.2); slab(t, f.f, m, 6.42, 2.0, B - 6.62, 0.16, C.sand, 0); for (const e of [-1, 1]) for (const [v, d] of [[0.25, 0.7], [0.5, 0.5], [0.75, 0.32]]) slab(t, f.f, m + e * 1.55, B - 0.2 - v, 0.36, 0.25, d, C.sand, 0);
        slab(t, f.f, m, B - 0.2, 4.1, 0.16, 0.95, C.sand, 0); slab(t, f.f, m, B - 0.04, 4.3, 0.14, 1.08, C.sand, 0); for (const e of [-1, 1]) { slab(t, f.f, m + e * 1.75, B + 0.1, 0.62, 1.05, 0.9, C.sand, 0); slab(t, f.f, m + e * 1.75, B + 1.15, 0.76, 0.12, 1.02, C.sand, 0); lumps(t, f.f, m + e * 1.75, B + 1.36, 0.35, [[0, 0, 0.16, 1, 1, 1]], C.sand); } windowRail(t, f, m, 2.8, B + 0.14, 0.85, C.iron, {out: 0.86, bars: 14, rings: true});
        for (const e of [-1, 1]) slab(t, f.f, m + e * 0.98, g.y(7.0), 0.46, 3.45, 0.14, C.sand, 0); slab(t, f.f, m, g.y(10.45), 2.42, 0.45, 0.16, C.sand, 0); slab(t, f.f, m, g.y(10.9), 2.75, 0.14, 0.34, C.sand, 0); poly(t, f.f, m, g.y(11.04), [[0.85, 0], [0.6, 0.35], [0.42, 0.6], [-0.42, 0.6], [-0.6, 0.35], [-0.85, 0]], 0.1, C.sand, 0);
        poly(t, f.f, m, y[2], [[1.2, 0], [1.2, 0.18], ...Array.from({length: 9}, (_, i): P2 => [0.95 * Math.cos(Math.PI * (i + 0.5) / 9), 0.18 + 0.85 * Math.sin(Math.PI * (i + 0.5) / 9)]), [-1.2, 0.18], [-1.2, 0]], 0.45, C.stone, -0.1); lumps(t, f.f, m, y[2] + 0.5, 0.33, [[0, 0, 0.32, 1.1, 1, 0.4]], C.stone); urn(t, f.f, L - 0.4, y[2], 0.55, C.stone, 0);
        for (const [s, h] of [[1.2, 3.2], [L - 2, 2.9]]) { slab(t, f.f, s, y[2], 1.05, h, 0.7, C.wall, -2.6); slab(t, f.f, s, y[2] + h, 1.2, 0.14, 0.85, C.hard, -2.68); }
        for (const e of [-1, 1]) { slab(t, f.f, m + e * 2.95, 4.75, 0.34, 0.6, 0.34, C.iron, 0.3); slab(t, f.f, m + e * 2.95, 4.6, 0.05, 0.05, 0.45, C.iron, 0); }
        stoop(t, f.f, {t0: m - 1.95, t1: m + 1.95, top: 2.02, depth: 1.45, flights: [{t: m - 1.95, dir: -1, n: 7}, {t: m + 1.95, dir: 1, n: 7}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 664: three bays under a white attic
    const F = stretch(A, CUTS[0], CUTS[1]), L = F.L, c = [1.02, 2.72, 4.42], w = 1.14, m = c[1], y: [number, number, number] = [g.y(14.45), g.y(15.72), g.y(16.1)], P = g.y(1.3);
    houses.push({k: 1, tag, at: F, wall: C.brown, pui: [P, C.hard],
      wins: [...cells(c.slice(0, 2), w, [g.p(1.6, 4.5)], SASH(4, 6, N)), ...cells(c, w, [g.p(5.5, 7.95)], SASH(4, 5, N)), ...cells(c, w, [g.p(8.9, 11.0)], SASH(2, 2, N)), ...cells(c, w, [g.p(11.95, 13.6)], SASH(3, 3, N)), at(c[2], 0.98, [1.18, 3.55], DOOR()), at(c[2], 0.98, [3.7, 5.0], SASH(1, 1, N)), at(c[0], 0.95, [0.1, 1.55], DOOR()), at(m - 0.1, 0.9, [0.6, 1.55], SASH(3, 2, N))],
      shell: {ridge: 17.6, eaves: y[2] - 0.05, run: 2.6, depth: 11.4}, cornice: {y, proj: 0.4, consoles: [0.2, 1.85, 3.6, L - 0.2]},
      extra: (t, f) => {
        sills(t, f, c.slice(0, 2), w, [1.6], C.stone); sills(t, f, c, w, [5.5, 8.9, 11.95], C.stone); for (const s of [c[0], c[2]]) { faceWindow(t, f, s, g.y(14.95), 0.95, 0.42, 0.06, {frame: C.stone, dark: C.glass}); for (const q of [-0.16, 0.16]) slab(t, f.f, s + q, g.y(14.95) + 0.1, 0.035, 0.42, 0.03, C.stone, 0.16); }
        // the round light in its own little front through the lijst
        slab(t, f.f, m, y[0] + 0.1, 1.75, 1.75, 0.5, C.stone, 0); poly(t, f.f, m, y[0] + 1.85, [[1.0, 0], [1.0, 0.1], ...Array.from({length: 9}, (_, i): P2 => [0.9 * Math.cos(Math.PI * (i + 0.5) / 9), 0.1 + 0.62 * Math.sin(Math.PI * (i + 0.5) / 9)]), [-1.0, 0.1], [-1.0, 0]], 0.62, C.stone, 0);
        poly(t, f.f, m, y[0] + 1.25, Array.from({length: 16}, (_, i): P2 => [0.42 * Math.cos(Math.PI * i / 8), 0.62 * Math.sin(Math.PI * i / 8)]), 0.04, C.glass, 0.5); slab(t, f.f, m, y[0] + 0.66, 0.05, 1.18, 0.04, C.stone, 0.54); for (const e of [-1, 1]) lumps(t, f.f, m + e * 0.66, y[0] + 0.55, 0.5, [[0, 0, 0.17, 0.8, 1.7, 0.5]], C.stone);
        for (let k = 0; k < 3; k++) for (const e of [-1, 1]) ringSlab(t, f.f, c[2] + e * 0.17, 3.98 + 0.33 * k, 0.1, 0.14, 0.03, C.iron, -0.1, 10); slab(t, f.f, c[2], 3.52, 1.0, 0.2, 0.05, C.stone, 0);
        longBand(t, f, 0, 3.6, P, P + 0.1, 0.1, C.hard); stoop(t, f.f, {t0: 3.6, t1: L - 0.05, top: 1.08, depth: 1.15, flights: [{t: 3.6, dir: -1, n: 4}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 662: lower, a dormer over the lijst
    const F = stretch(A, CUTS[1], A.L), L = F.L, c = [0.98, 2.62, 4.26], w = 1.05, y: [number, number, number] = [g.y(11.2), g.y(12.0), g.y(12.35)], P = g.y(2.0);
    houses.push({k: 2, tag, at: F, wall: C.brown, pui: [P, C.hard],
      wins: [...cells(c, w, [g.p(2.5, 5.05), g.p(6.0, 8.1)], SASH(2, 3, S)), ...cells(c, w, [g.p(9.15, 10.65)], SASH(2, 2, S)), ...cells([c[0], c[1]], 1.0, [[0.7, 1.95]], SASH(3, 2, N)), at(c[2] - 0.05, 0.95, [0.1, 2.15], DOOR())],
      shell: {ridge: 16.0, eaves: y[2] - 0.05, run: 3.6, depth: 11}, cornice: {y, proj: 0.42},
      extra: (t, f) => { sills(t, f, c, w, [2.5, 6.0, 9.15], C.stone); longBand(t, f, 0, L, P, P + 0.12, 0.14, C.hard); lidDormer(t, f, c[1], y[2] - 0.02, 1.55, 1.45, {stone: C.stone, fill: C.glass, dark: C.dark}, {rise: 0.4, foot: 0.4, bars: [2, 1], beam: 0.7}); slab(t, f.f, L - 0.75, y[2] + 1.2, 0.9, 3.2, 0.7, C.brown, -3.6); slab(t, f.f, L - 0.75, y[2] + 4.4, 1.04, 0.14, 0.84, C.hard, -3.67); }});
  }
  canalRow(b, cutOutline(onOnePlane(source as unknown as RowSource, [{k: 0, at: A}]), 0, A, CUTS), houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
