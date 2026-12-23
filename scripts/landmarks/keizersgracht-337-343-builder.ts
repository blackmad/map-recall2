import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {along, cells, line, windowKinds} from './canal-monument-row-kit';
import {clipRing, festoon, lumps, stoop} from './canal-front-kit';
import {canalRow, photoGrid, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-337-343-footprints.json';

/**
 * Keizersgracht 337 to 343, seen from the canal left to right: a dark red house and a brown one under plain white lijsten, a grey-brown house whose
 * carved lijst swells into an arch, and a taller one with lights between the long brackets of its lijst. Numbers 341 and 343 are one outline on the map
 * and two houses on the street, so the outline is cut in two at their party line. Places and heights off the boat of 22 January 2021
 * (TMX7316010203-001975_pano_0000_000169, 000170), raised 1.05 m to the pavement on the sills of the street cars of 2022 and 2023.
 */
const C = {red: 'bronze', brown: 'brick', grey: 'ochre', slate: 'pink', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.06}, E = {edge: 0.11};
type P2 = [number, number];
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-274', g = photoGrid(0, 1.05);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
/** the hoist cabin on a flat roof edge: a small gabled box with its beam */
const cabin = (t: BuildingTools, f: FR, s: number, y: number) => { slab(t, f.f, s, y, 0.7, 0.35, 1.6, C.stone, -1.6); poly(t, f.f, s, y + 0.35, [[0.45, 0], [0, 0.35], [-0.45, 0]], 1.7, C.stone, -1.65); drawHoistBeam(t, f, s, y + 0.3, {c: C.stone, hookC: C.dark, reach: 1.0, out: 0, hook: {}}); };
/** a long acanthus bracket: three swelling steps */
const bracket = (t: BuildingTools, f: FR, s: number, y: number, h: number) => { slab(t, f.f, s, y, 0.24, h, 0.16, C.stone, 0); slab(t, f.f, s, y + h * 0.45, 0.28, h * 0.55, 0.3, C.stone, 0); lumps(t, f.f, s, y + h * 0.85, 0.3, [[0, 0, 0.14, 1, 1.2, 1]], C.stone); lumps(t, f.f, s, y + h * 0.4, 0.16, [[0, 0, 0.13, 1, 1.4, 0.9], [0, -h * 0.35, 0.1, 1, 1.4, 0.8]], C.stone); };

const PAIR = line([-8.609, 6.319], [-9.246, 15.978]), CUT = 4.52;

export function buildKeizersgracht337343(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], doorAt = (t: BuildingTools, f: FR, s: number, w: number, top: number) => { for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.05), 1.35, 0.11, top - 1.35, 0.08, C.stone, 0); slab(t, f.f, s, top, w + 0.3, 0.11, 0.12, C.stone, 0); };
  { // ---- 337
    const c = [0.98, 2.62, 4.27], w = 1.14, D = c[2], L = 5.19, y: [number, number, number] = [g.y(12.45), g.y(13.3), g.y(13.85)];
    houses.push({k: 0, tag, at: line([-7.872, -3.313], [-8.363, 1.852]), wall: C.red, pui: [2.2, C.slate],
      wins: [...cells(c, w, [g.p(4.75, 7.05), g.p(7.85, 9.6), g.p(10.4, 11.85)], SASH(2, 2, E)), ...cells(c.slice(0, 2), w, [g.p(1.4, 3.95)], SASH(2, 2, E)), at(D, 0.96, [1.4, 3.95], DOOR()), at(D, 0.96, [4.08, 4.95], SASH(1, 1, E)), ...cells(c.slice(0, 2), 1.0, [[0.3, 1.3]], SASH(3, 1, DF))],
      shell: {ridge: 15.4, eaves: y[2] - 0.05, run: 3, depth: 14}, cornice: {y, proj: 0.5, consoles: [0.2, L - 0.2]},
      extra: (t, f) => { sills(t, f, c, w, [4.75, 7.85, 10.4], C.stone); sills(t, f, c.slice(0, 2), w, [1.4], C.stone); slab(t, f.f, c[1], g.y(12.8), 0.5, 0.2, 0.03, C.dark, 0.06); cabin(t, f, c[1], y[2]); longBand(t, f, 0, 3.6, 2.12, 2.26, 0.08, C.slate); doorAt(t, f, D, 0.96, 5.02); stoop(t, f.f, {t0: 3.55, t1: L - 0.05, top: 1.3, depth: 1.1, flights: [{t: 3.55, dir: -1, n: 7}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 339
    const c = [0.87, 2.28, 3.65], w = 1.02, D = 3.72, L = 4.47, y: [number, number, number] = [g.y(12.45), g.y(13.55), g.y(14.05)];
    houses.push({k: 1, tag, at: line([-8.363, 1.852], [-8.609, 6.319]), wall: C.brown, pui: [2.15, C.hard],
      wins: [...cells(c, w, [g.p(5.05, 6.98)], SASH(2, 3, E)), ...cells(c, w, [g.p(7.7, 9.7)], SASH(2, 3, E)), ...cells(c, w, [g.p(10.5, 11.9)], SASH(2, 2, E)), ...cells(c.slice(0, 2), w, [g.p(1.3, 4.05)], SASH(2, 3, E)), at(D, 0.86, [1.4, 3.95], DOOR()), at(D, 0.86, [4.08, 5.05], SASH(1, 1, DF)), ...cells(c.slice(0, 2), 0.9, [[0.3, 1.3]], SASH(3, 1, DF))],
      shell: {ridge: 15.8, eaves: y[2] - 0.05, run: 3, depth: 14.3}, cornice: {y, proj: 0.52, dentils: 0.2},
      extra: (t, f) => {
        sills(t, f, c, w, [5.05, 7.7, 10.5], C.stone); sills(t, f, c.slice(0, 2), w, [1.3], C.stone); for (const s of [0.2, L - 0.2]) bracket(t, f, s, y[0] - 0.05, 1.05); slab(t, f.f, c[1], g.y(12.95), 0.85, 0.2, 0.03, C.hard, 0.06); cabin(t, f, c[1], y[2]);
        for (const e of [-1, 1]) { slab(t, f.f, D + e * 0.58, 1.35, 0.26, 3.85, 0.16, C.stone, 0); slab(t, f.f, D + e * 0.58, 1.35, 0.32, 0.4, 0.2, C.stone, 0); } slab(t, f.f, D, 5.2, 1.46, 0.2, 0.2, C.stone, 0); slab(t, f.f, D - 0.02, 5.4, 1.52, 0.13, 0.4, C.stone, 0); ringSlab(t, f.f, D, 4.56, 0.2, 0.26, 0.05, C.stone, -0.1, 16); longBand(t, f, 0, 2.95, 2.08, 2.22, 0.08, C.hard);
        stoop(t, f.f, {t0: 2.95, t1: L - 0.03, top: 1.3, depth: 1.1, flights: [{t: 2.95, dir: -1, n: 7}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 341: the carved lijst with an arch in its middle
    const c = [1.3, 3.4], w = 1.36, m = 2.36, L = CUT, D = 1.02, y: [number, number, number] = [g.y(12.6), g.y(13.75), g.y(14.12)];
    houses.push({k: 2, tag, at: line(PAIR.A, along(PAIR, CUT)), wall: C.grey, pui: [2.1, C.slate],
      wins: [...cells(c, w, [g.p(5.05, 7.12), g.p(8.15, 9.7), g.p(10.55, 11.9)], SASH(2, 2, E)), at(D, 0.96, [1.35, 3.7], DOOR()), at(D, 0.96, [3.84, 5.0], SASH(1, 1, E)), at(3.2, 1.58, g.p(1.25, 4.05), SASH(1, 2, E)), at(3.2, 1.1, [0.3, 1.3], SASH(3, 1, DF))],
      shell: {ridge: 15.8, eaves: y[2] - 0.05, run: 3, depth: 13.6}, cornice: {y, proj: 0.5},
      extra: (t, f) => {
        sills(t, f, c, w, [5.05, 8.15, 10.55], C.stone); sills(t, f, [3.2], 1.58, [1.25], C.stone); for (const s of [0.24, L - 0.24]) bracket(t, f, s, y[0] - 0.3, 1.4); for (const s of [0.72, 1.12, 3.6, 4.0]) slab(t, f.f, s, y[1] - 0.24, 0.13, 0.24, 0.3, C.stone, 0);
        const arc = (q: number, k = 0.75): P2[] => Array.from({length: 13}, (_, i): P2 => [q * Math.cos(Math.PI * i / 12), k * q * Math.sin(Math.PI * i / 12)]); poly(t, f.f, m, y[1] + 0.12, arc(0.85), 0.42, C.stone, -0.3); poly(t, f.f, m, y[1] + 0.12, [...arc(1.02), ...arc(0.82).reverse()], 0.86, C.stone, -0.3); poly(t, f.f, m, y[2] - 0.02, [[1.35, 0], [0.98, 0.18], [0.9, 0], [1.0, 0]].slice(0, 3) as P2[], 0.5, C.stone, 0); poly(t, f.f, m, y[2] - 0.02, [[-0.9, 0], [-0.98, 0.18], [-1.35, 0]], 0.5, C.stone, 0);
        lumps(t, f.f, m, y[1] + 0.1, 0.12, [[0, 0.1, 0.24, 1, 1.1, 0.6], [0, -0.3, 0.26, 0.8, 1.3, 0.6], [-0.3, -0.05, 0.15, 1.4, 0.8, 0.6], [0.3, -0.05, 0.15, 1.4, 0.8, 0.6], [0, -0.7, 0.12, 1, 1.3, 0.6]], C.stone); for (const [p, q] of [[0.62, 1.95], [2.78, 4.1]]) festoon(t, f.f, p, q, y[0] + 0.62, 0.26, C.stone, 0.08);
        doorAt(t, f, D, 0.96, 5.08); longBand(t, f, 1.7, L, 2.02, 2.16, 0.08, C.slate); stoop(t, f.f, {t0: 0.3, t1: 1.75, top: 1.25, depth: 1.1, flights: [{t: 1.75, dir: 1, n: 6}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 343: attic lights between long brackets, tiles between white parapets
    const c = [1.03, 2.68, 4.28], w = 1.08, L = PAIR.L - CUT, D = 1.03, y: [number, number, number] = [g.y(13.65), g.y(15.0), g.y(15.5)];
    houses.push({k: 3, tag, at: line(along(PAIR, CUT), [-9.246, 15.978]), wall: C.grey, pui: [2.1, C.slate],
      wins: [...cells(c, w, [g.p(5.35, 7.9), g.p(8.65, 10.65), g.p(11.3, 13.2)], SASH(1, 2, E)), at(D, 0.96, [1.45, 4.05], DOOR()), at(D, 0.96, [4.2, 5.35], SASH(1, 1, E)), ...cells(c.slice(1), w, [g.p(1.4, 4.35)], SASH(1, 2, E)), ...cells(c.slice(1), 0.95, [[0.3, 1.35]], SASH(3, 1, DF))],
      shell: {ridge: 19.2, eaves: y[2] - 0.05, run: 4.5, depth: 13.9}, cornice: {y, proj: 0.6, dentils: 0.18},
      extra: (t, f) => {
        for (const s of c) for (const q of [5.35, 8.65, 11.3]) { slab(t, f.f, s, g.y(q) - 0.13, w + 0.14, 0.12, 0.12, C.stone, 0); if (q < 11) slab(t, f.f, s, g.y(q) + 0.12, 0.05, 1.3, 0.03, C.frame, -0.13); } sills(t, f, c.slice(1), w, [1.4], C.stone); for (const s of [0.2, 1.85, 3.48, L - 0.2]) bracket(t, f, s, y[0] - 0.4, 1.7); for (const s of c) slab(t, f.f, s, y[0] + 0.24, 1.05, 0.36, 0.05, C.dark, 0.06); longBand(t, f, 0, L, y[0] + 0.7, y[0] + 0.8, 0.14, C.stone);
        ringSlab(t, f.f, D, 4.78, 0.2, 0.27, 0.05, C.stone, -0.1, 16); for (const e of [0, Math.PI / 2]) slab(t, f.f, D, e ? 4.3 : 4.75, e ? 0.05 : 0.86, e ? 0.95 : 0.05, 0.04, C.stone, -0.13); doorAt(t, f, D, 0.96, 5.42); drawHoistBeam(t, f, 2.68, y[2] + 0.1, {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.1, hook: {}}); slab(t, f.f, L - 0.55, 17.4, 0.75, 2.3, 0.9, C.brown, -4.6); slab(t, f.f, L - 0.55, 19.7, 0.85, 0.1, 1.0, C.hard, -4.65); longBand(t, f, 1.7, L, 2.02, 2.16, 0.08, C.slate);
        stoop(t, f.f, {t0: 0.05, t1: 1.8, top: 1.35, depth: 1.25, flights: [{t: 1.8, dir: 1, n: 7}], stone: C.hard, rail: C.iron});
      }});
  }
  const row = source as unknown as RowSource, p = along(PAIR, CUT), side = (e: number) => clipRing(row.nativeRings[2], ([x, z]) => e * ((x - p[0]) * PAIR.U[0] + (z - p[1]) * PAIR.U[1])), rings = [row.nativeRings[0], row.nativeRings[1], side(-1), side(1)];
  const own = row.surfaces.map((q, i) => ({q, k: row.surfacePand[i]})), all = rings.flatMap((_, r) => own.filter(o => o.k === Math.min(r, 2)).map(o => ({...o, k: r})));
  canalRow(b, {nativeRings: rings, surfaces: all.map(o => o.q), surfacePand: all.map(o => o.k)}, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
