import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {crest, volute} from './canal-gables';
import {balustradeRun, cartouche, lumps, stoop, urn} from './canal-front-kit';
import {canalRow, photoGrid, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-487-491-footprints.json';

/**
 * Herengracht 487 to 491, seen from the canal left to right: a brown front under a white carved attic with an arched middle, a brown front with a
 * sandstone door bay, and a sandstone-coloured front with quoins under an open balustrade. Places and heights off one picture from over the canal
 * (16 January 2023, TMX7316010203-002937_pano_0009_000071), lowered 0.6 m to the pavement; the carving off the boat of 22 January 2021
 * (001975_pano_0000_000571, 000572), stoops and basements off the street cars of 2016, 2022 and 2023.
 */
const C = {brown: 'brick', red: 'ochre', sand: 'pink', wood: 'red', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), E = {edge: 0.1}, DF = {frame: C.dark, edge: 0.07};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-192', g = photoGrid(0, -0.6);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.16, 0.12, 0.1, col, 0); };
const arc = (q: number, h: number, n = 12) => Array.from({length: n + 1}, (_, i): [number, number] => [q * Math.cos(Math.PI * i / n), h * Math.sin(Math.PI * i / n)]);

export function buildHerengracht487491(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 487: four floors of white-framed windows, the attic a white carved parapet: scrolls, corner vases, a round field under an arch
    const c = [1.35, 3.7, 6.0], m = 3.7, L = 7.36, w = 1.44, y = g.y(18.1);
    houses.push({k: 2, tag, at: line([-23.05, 11.46], [-15.84, 12.94]), wall: C.brown, pui: [g.y(3.7), C.hard],
      wins: [...cells(c, w, [g.p(4.0, 7.4)], SASH(1, 2, E)), ...cells(c, w, [g.p(8.75, 11.7)], SASH(1, 2, E)), ...cells(c, w, [g.p(12.8, 14.85)], SASH(2, 2, E)), ...cells([c[0], c[2]], w, [g.p(15.85, 17.4)], SASH(2, 1, E)), at(m, w, g.p(15.5, 17.4), SASH(2, 1, E)), at(c[0], 1.0, [0.12, 2.3], DOOR()), ...cells(c.slice(1), 1.5, [[0.12, 2.3]], SASH(1, 1, {back: C.hard}))],
      shell: {ridge: 19.5, eaves: y + 0.25, run: 3, depth: 23}, cornice: {y: [y - 0.05, y + 0.1, y + 0.32], proj: 0.32},
      extra: (t, f) => {
        longBand(t, f, 0, L, g.y(3.58), g.y(3.76), 0.14, C.hard); sills(t, f, c, w, [8.75, 12.8], C.frame); for (const s of [2.42, 4.98]) { slab(t, f.f, s, y - 0.32, 0.5, 0.36, 0.2, C.stone, 0); lumps(t, f.f, s, y - 0.4, 0.08, [[0, 0, 0.16, 1.3, 1, 0.6]], C.stone); }
        const side = (e: number): [number, number][] => [[1.45, 0.3], [L / 2 - 0.05, 0.3], [L / 2 - 0.05, 1.3], [3.15, 1.35], [3.0, 1.75], [2.4, 1.85], [2.0, 1.45], [1.45, 1.2]].map(([x, v]) => [e * x, y + v]); for (const e of [-1, 1] as const) { poly(t, f.f, m, 0, side(e), 0.34, C.stone, -0.1); volute(t, f.f, m + e * 2.6, y + 1.35, 0.32, e, C.stone, {out: 0.24, d: 0.1, back: 0.05}); lumps(t, f.f, m + e * 1.95, y + 0.75, 0.26, [[0, 0, 0.2, 1.4, 0.8, 0.5], [e * 0.4, 0.12, 0.13, 1.4, 0.8, 0.5]], C.stone); urn(t, f.f, m + e * (L / 2 - 0.3), y + 1.3, 0.75, C.stone, 0.06); }
        slab(t, f.f, m, y + 0.3, 2.9, 1.25, 0.42, C.stone, -0.1); poly(t, f.f, m, y + 1.55, arc(1.45, 1.05), 0.42, C.stone, -0.1); poly(t, f.f, m, y + 1.55, [...arc(1.6, 1.2), ...arc(1.36, 0.95).reverse()], 0.62, C.stone, -0.1); ringSlab(t, f.f, m, y + 1.3, 0.62, 0.78, 0.08, C.stone, 0.32, 18); cartouche(t, f.f, m, y + 0.95, 0.8, 0.75, C.stone, 0.32); crest(t, f.f, m, y + 2.7, 0.55, 'palmette', C.stone, 0.05); for (const e of [-1, 1]) slab(t, f.f, m + e * 1.4, y + 0.3, 0.3, 1.25, 0.12, C.stone, 0.32);
      }});
  }
  { // ---- 489: brown brick under a white lijst on blocks, a carved sandstone bay round a wooden door
    const c = [1.3, 3.58, 5.85], L = 7.47, w = 1.44, D = c[2], y = g.y(3.4);
    houses.push({k: 1, tag, at: line([-15.84, 12.94], [-8.54, 14.51]), wall: C.red, pui: [g.y(3.7), C.hard],
      wins: [...cells(c.slice(0, 2), w, [g.p(4.0, 7.4)], SASH(2, 3, E)), ...cells(c, w, [g.p(8.9, 11.65)], SASH(2, 2, E)), ...cells(c, w, [g.p(12.9, 14.85)], SASH(2, 2, E)), ...cells(c, w, [g.p(15.8, 17.9)], SASH(2, 2, E)), at(D, 1.24, g.p(3.45, 5.95), DOOR()), at(D, 1.24, g.p(6.15, 7.45), SASH(1, 1, {edge: 0.05}), {head: {spring: g.y(7.25), segmental: true}}), ...cells(c.slice(0, 2), 1.4, [[0.7, 2.25]], SASH(2, 2, E)), at(D, 1.5, [0.12, 2.05], DOOR())],
      shell: {ridge: 20.0, eaves: g.y(19.6), run: 3, depth: 26}, cornice: {y: [g.y(18.2), g.y(19.2), g.y(19.65)], proj: 0.5, consoles: [0.3, 2.42, 4.75, L - 0.3]},
      extra: (t, f) => {
        sills(t, f, c, w, [8.9, 12.9, 15.8], C.frame); longBand(t, f, 0, 4.4, g.y(3.58), g.y(3.76), 0.14, C.hard); drawHoistBeam(t, f, 3.6, g.y(19.75), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.1, hook: {}}); slab(t, f.f, 1.15, g.y(19.6), 1.4, 1.5, 1.2, C.brown, -3.2); slab(t, f.f, 1.15, g.y(21.1), 1.55, 0.14, 1.32, C.hard, -3.26);
        slab(t, f.f, D, y, 1.1, 2.3, 0.05, C.wood, -0.14); for (const e of [-1, 1] as const) { slab(t, f.f, D + e * 0.95, y - 0.05, 0.62, 4.15, 0.16, C.sand, 0); slab(t, f.f, D + e * 1.02, y - 0.05, 0.3, 4.15, 0.24, C.sand, 0); lumps(t, f.f, D + e * 1.02, g.y(7.35), 0.24, [[0, 0, 0.18, 0.8, 1.5, 0.7]], C.sand); ringSlab(t, f.f, D + e * 0.3, g.y(6.75), 0.17, 0.23, 0.04, C.stone, -0.12, 12); }
        slab(t, f.f, D, g.y(7.5), 1.3, 0.2, 0.16, C.sand, 0); poly(t, f.f, D, g.y(7.68), [[1.3, 0], [1.38, 0.22], [1.05, 0.3], [0.75, 0.5], [0.45, 0.8], [0, 0.92], [-0.45, 0.8], [-0.75, 0.5], [-1.05, 0.3], [-1.38, 0.22], [-1.3, 0]], 0.3, C.sand, 0); poly(t, f.f, D, g.y(7.72), [[1.45, 0.18], [1.05, 0.3], [0.75, 0.5], [0.45, 0.8], [0, 0.92], [-0.45, 0.8], [-0.75, 0.5], [-1.05, 0.3], [-1.45, 0.18], [-1.45, 0.34], [-1.1, 0.45], [-0.8, 0.67], [-0.5, 0.95], [0, 1.08], [0.5, 0.95], [0.8, 0.67], [1.1, 0.45], [1.45, 0.34]], 0.5, C.sand, 0); lumps(t, f.f, D, g.y(8.15), 0.3, [[0, 0, 0.24, 1.3, 1.2, 0.5], [-0.4, -0.12, 0.13, 1.6, 0.8, 0.5], [0.4, -0.12, 0.13, 1.6, 0.8, 0.5]], C.sand);
        stoop(t, f.f, {t0: 4.6, t1: L, top: y, depth: 1.55, flights: [{t: 4.6, dir: -1, n: 11}], stone: C.hard, rail: C.iron}); slab(t, f.f, D, 0.12, 1.3, 1.9, 0.05, C.iron, 1.42);
      }});
  }
  { // ---- 491: sandstone-coloured, dark sashes, quoins up both sides, small lights in the frieze, an open balustrade with a crest
    const c = [1.32, 3.5, 5.65], L = 7.46, w = 1.42, y = g.y(3.3), top = g.y(19.3), K = (r: number) => SASH(2, r, DF);
    houses.push({k: 0, tag, at: line([-8.54, 14.51], [-1.25, 16.08]), wall: C.sand, pui: [g.y(3.7), C.hard],
      wins: [...cells(c.slice(1), w, [g.p(4.05, 7.4)], K(3)), ...cells(c, w, [g.p(8.75, 11.6)], K(3)), ...cells(c, w, [g.p(12.7, 14.45), g.p(15.3, 16.85)], K(2)), ...cells(c, w, [g.p(17.75, 18.35)], SASH(2, 1, {frame: C.stone})), at(c[0], 1.2, g.p(3.35, 6.3), DOOR()), at(c[0], 1.2, g.p(6.45, 7.4), SASH(1, 1, DF)), ...cells(c.slice(1), 1.25, [[0.8, 2.6]], DOOR()), at(c[0], 1.3, [0.12, 2.0], DOOR())],
      shell: {ridge: 20.2, eaves: top, run: 3, depth: 27}, cornice: {y: [g.y(18.55), g.y(18.85), g.y(19.3)], proj: 0.6, colour: C.sand, dentils: 0.4},
      extra: (t, f) => {
        for (let q = 0; q < 26; q++) for (const s of [0, L]) { const n = q % 2 ? 0.52 : 0.36; slab(t, f.f, s ? L - n / 2 - 0.02 : n / 2 + 0.02, g.y(3.8) + q * 0.545, n, 0.49, 0.05, C.sand, 0); }
        for (const s of c) for (const [a, z] of [[8.75, 11.6], [12.7, 14.45], [15.3, 16.85]]) { slab(t, f.f, s, g.y(z), w + 0.3, 0.13, 0.1, C.sand, 0); slab(t, f.f, s, g.y(a) - 0.16, w + 0.34, 0.15, 0.14, C.sand, 0); } longBand(t, f, 0, L, g.y(17.3), g.y(17.5), 0.16, C.sand); longBand(t, f, 0, L, g.y(3.58), g.y(3.76), 0.14, C.hard); for (const s of c) windowRail(t, f, s, w - 0.05, g.y(8.8), 0.5, C.iron, {out: 0.08, bars: 10}); for (const s of [0.3, 2.4, 4.6, L - 0.3]) { slab(t, f.f, s, g.y(17.5), 0.34, 1.1, 0.12, C.sand, 0); lumps(t, f.f, s, g.y(18.3), 0.12, [[0, 0, 0.15, 1, 1.4, 0.8]], C.sand); }
        // the balustrade: blocks at the ends, a carved crest in the middle
        for (const [a, z] of [[0, 0.6], [2.35, 5.1], [L - 0.6, L]]) slab(t, f.f, (a + z) / 2, top, z - a, 1.45, 0.36, C.sand, -0.05); for (const [a, z] of [[0.6, 2.35], [5.1, L - 0.6]]) { slab(t, f.f, (a + z) / 2, top, z - a, 0.3, 0.36, C.sand, -0.05); balustradeRun(t, f.f, a, z, top + 0.3, {h: 1.1, col: C.sand, out: 0.24, bays: 1, pitch: 0.29}); } longBand(t, f, 0, L, top + 1.4, top + 1.58, 0.42, C.sand);
        const m = 3.72; poly(t, f.f, m, top + 1.58, [[1.2, 0], [1.05, 0.35], [0.65, 0.5], [0.55, 0.95], [0, 1.2], [-0.55, 0.95], [-0.65, 0.5], [-1.05, 0.35], [-1.2, 0]], 0.36, C.sand, -0.05); cartouche(t, f.f, m, top + 0.55, 1.1, 1.2, C.sand, 0.32); for (const e of [-1, 1] as const) { volute(t, f.f, m + e * 0.85, top + 1.85, 0.26, e, C.sand, {out: 0.32, d: 0.1, back: 0.05}); lumps(t, f.f, m + e * 0.95, top + 0.85, 0.32, [[0, 0, 0.2, 0.9, 2, 0.6]], C.sand); } lumps(t, f.f, m, top + 2.1, 0.32, [[0, 0, 0.26, 1.2, 1.1, 0.6]], C.sand); drawHoistBeam(t, f, 3.7, g.y(18.95), {c: C.stone, hookC: C.dark, reach: 0.7, out: 0.62, hook: {}});
        stoop(t, f.f, {t0: 0.1, t1: 2.35, top: y, depth: 1.55, flights: [{t: 2.35, dir: 1, n: 11}], stone: C.hard, rail: C.iron});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
