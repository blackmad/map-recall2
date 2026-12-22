import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {garland, leaf, volute} from './canal-gables';
import {cartouche, festoon, lumps, stoop} from './canal-front-kit';
import {canalRow, lijst, photoGrid, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-416-420-footprints.json';

/**
 * Herengracht 420 down to 416, seen from the canal left to right: a black neck gable hung with white garlands, a brown front under a tiled mansard
 * with its hoist window breaking through the gutter, and the tall brown neck gable of 416 with stone pilasters, cartouches and scrolls. Places and
 * heights off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_000544, 000545), raised 0.5 m to the pavement; checked against the
 * picture over the canal of 30 January 2023 (002951_pano_0017_000287); doors, basements and stoops off the street cars of 2018 and 2023.
 */
const C = {brown: 'brick', warm: 'ochre', black: 'bronze', sand: 'pink', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), E = {edge: 0.1}, DF = {frame: C.dark, edge: 0.07};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-44', g = photoGrid(0, 0.5);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.16, 0.12, 0.12, col, 0); };

export function buildHerengracht416420(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 420: black, a white-winged neck gable under a round head; a cartouche under the hoist, long garlands beside the loft window, festoons
    const c = [1.35, 4.02, 6.7], m = 3.98, w = 1.4, L = 7.97, K = SASH(2, 1, DF), hw = 2.0;
    houses.push({k: 0, tag, at: line([11.1, -5.43], [5.27, -10.86]), wall: C.black, pui: [2.0, C.hard],
      wins: [...cells(c, w, [g.p(5.05, 8.6)], SASH(2, 2, DF)), ...cells(c, w, [g.p(10.05, 12.05), g.p(13.2, 15.05)], K), at(1.5, 1.15, [1.65, 4.3], DOOR()), ...cells(c.slice(1), 1.32, [[2.15, 4.35]], SASH(2, 2, DF)), at(c[1], 1.25, [0.5, 1.6], SASH(5, 3, DF)), at(c[2], 1.15, [0.12, 1.7], DOOR())],
      shell: {ridge: 19.4, depth: 24}, gable: {axis: m, neckHalf: hw, shoulderY: g.y(16.0), footY: g.y(15.6), clawTopY: g.y(18.7), corniceY: g.y(19.1), corniceH: 0.5, corniceHalf: 2.2, apexY: g.y(20.6), crown: 'segment', neck: {scroll: 0.3, wingTop: 0.3, crownHalf: 1.75, lights: [{s: m, w: 1.42, y: g.p(16.2, 17.45), cols: 3, rows: 1, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => {
        // the carved leaves climbing the wings
        for (const e of [-1, 1] as const) { for (const [x, y, r] of [[2.95, 16.75, 0.17], [2.6, 17.1, 0.17], [2.42, 17.5, 0.16], [2.3, 17.9, 0.15], [2.25, 18.3, 0.14]]) lumps(t, f.f, m + e * x, g.y(y), 0, [[0, 0, r, 1, 1.2, 0.9], [-e * 0.12, -0.12, r * 0.8, 1.2, 0.8, 0.9]], C.stone);
          garland(t, f.f, m + e * 1.22, g.y(18.95), 2.75, 0.24, C.stone, 0.04); festoon(t, f.f, m + e * 1.2, m + e * 0.45, g.y(18.9), 0.18, C.stone, 0.06); }
        cartouche(t, f.f, m, g.y(18.6), 0.85, 1.35, C.stone, 0.02); drawHoistBeam(t, f, m, g.y(18.95), {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.1, hook: {}}); for (let k = 0; k < 15; k++) slab(t, f.f, m - 2.05 + k * 0.293, g.y(18.98), 0.15, 0.13, 0.22, C.stone, 0);
        sills(t, f, c, w, [5.05, 13.2], C.frame); for (const s of c) { slab(t, f.f, s, g.y(9.88), w + 0.12, 0.16, 0.16, C.stone, 0); festoon(t, f.f, s - 0.62, s + 0.62, g.y(9.8), 0.22, C.stone, 0.05); for (const e of [-1, 1]) garland(t, f.f, s + e * 0.66, g.y(9.86), s === m ? 0.35 : 0.62, 0.14, C.stone, 0.03); }
        for (const e of [-1, 1]) slab(t, f.f, 1.5 + e * 0.68, 1.5, 0.16, 3.05, 0.08, C.frame, 0); slab(t, f.f, 1.5, 4.4, 1.52, 0.15, 0.1, C.frame, 0); longBand(t, f, 2.95, L, 1.88, 2.04, 0.1, C.hard);
        stoop(t, f.f, {t0: 0.05, t1: 2.8, top: 1.55, depth: 1.45, flights: [{t: 2.8, dir: 1, n: 8}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 418: brown brick, white cross windows, white gutter on blocks, a tiled mansard with two rooflights; the hoist window stands in the front
    const c = [1.45, 3.7, 5.92], m = 3.7, L = 7.43, w = 1.42, D = c[2], y = g.y(17.95), X = SASH(2, 2, {edge: 0.1, bar: 0.08}), a = 2.6, z = 4.8;
    houses.push({k: 1, tag, at: line([5.27, -10.86], [-0.1, -16.0]), wall: C.brown, pui: [g.y(2.3), C.hard],
      wins: [...cells(c.slice(0, 2), w, [g.p(2.45, 5.85)], SASH(2, 3, E)), ...cells(c, w, [g.p(7.55, 10.05)], SASH(2, 3, E)), ...cells(c, w, [g.p(11.2, 13.45), g.p(14.95, 16.9)], X), at(D, 1.2, g.p(1.75, 4.2), DOOR()), at(D, 1.2, g.p(4.45, 5.75), SASH(1, 1, E)), ...cells(c.slice(0, 2), 1.3, [[0.5, 1.7]], SASH(3, 2, DF))],
      shell: {ridge: g.y(20.0), eaves: g.y(18.3), run: 0.85, depth: 25}, cornice: {y: [y, y + 0.2, y + 0.5], proj: 0.5, t: [0, a]},
      extra: (t, f) => {
        lijst(t, f, {y: [y, y + 0.2, y + 0.5], proj: 0.5, t: [z, L]}, C.stone); for (const s of [0.25, 0.85, 1.45, 2.05, 5.35, 5.95, 6.55, 7.15]) slab(t, f.f, s, y - 0.18, 0.12, 0.2, 0.36, C.stone, 0);
        slab(t, f.f, m, y - 0.05, z - a, 2.3, 1.3, C.brown, -1.28); faceWindow(t, f, m, g.y(18.05), 1.2, 1.5, 0.02, {frame: C.stone, dark: C.dark}); slab(t, f.f, m, g.y(18.15), 0.08, 1.35, 0.04, C.stone, 0.14); slab(t, f.f, m, g.y(19.05), 1.1, 0.06, 0.04, C.stone, 0.14); slab(t, f.f, m, g.y(20.2), z - a + 0.3, 0.3, 1.75, C.stone, -1.3); for (const e of [-0.85, -0.45, 0.45, 0.85]) slab(t, f.f, m + e, g.y(20.02), 0.1, 0.18, 0.3, C.stone, 0.02); drawHoistBeam(t, f, m, g.y(20.05), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.05, hook: {}});
        for (const s of [1.4, 6.0]) { slab(t, f.f, s, g.y(18.85), 0.85, 0.72, 0.5, C.stone, -0.8); slab(t, f.f, s, g.y(18.93), 0.68, 0.56, 0.05, C.dark, -0.3); }
        sills(t, f, c, w, [7.55, 11.2, 14.95], C.frame); sills(t, f, c.slice(0, 2), w, [2.45], C.frame); longBand(t, f, 0, 4.7, g.y(2.2), g.y(2.36), 0.1, C.hard);
        for (const e of [-1, 1] as const) { const s = D + e * 0.98; slab(t, f.f, s, g.y(1.7), 0.5, 4.2, 0.16, C.stone, 0); for (const q of [-0.14, 0, 0.14]) slab(t, f.f, s + q, g.y(2.0), 0.07, 3.6, 0.04, C.stone, 0.16); slab(t, f.f, s, g.y(5.62), 0.6, 0.12, 0.26, C.stone, 0); for (const q of [-1, 1] as const) volute(t, f.f, s + q * 0.24, g.y(5.5), 0.12, q, C.stone, {out: 0.16, d: 0.08, back: 0.02}); }
        slab(t, f.f, D, g.y(5.85), 2.6, 0.32, 0.2, C.stone, 0); slab(t, f.f, D, g.y(6.17), 2.75, 0.13, 0.38, C.stone, 0); slab(t, f.f, D, g.y(6.3), 2.85, 0.13, 0.5, C.stone, 0); stoop(t, f.f, {t0: 4.7, t1: L - 0.04, top: g.y(1.65), depth: 1.45, flights: [{t: 4.7, dir: -1, n: 11}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 416: the tall neck gable: pilasters up the neck, stone ledges, a wreathed cartouche either side of the loft window, scrolled wings
    const c = [1.42, 3.78, 6.1], m = 3.78, L = 7.5, w = 1.4, D = c[2], hw = 1.68, sh = g.y(16.1), S = C.sand;
    houses.push({k: 2, tag, at: line([-0.1, -16.0], [-5.55, -21.14]), wall: C.warm, pui: [g.y(2.2), C.hard],
      wins: [...cells(c.slice(0, 2), w, [g.p(2.45, 6.55)], SASH(2, 3, E)), ...cells(c, w, [g.p(8.05, 10.35)], SASH(2, 3, E)), ...cells(c, w, [g.p(11.05, 13.1)], SASH(2, 2, {edge: 0.1, bar: 0.08})), at(m, 1.4, g.p(14.55, 15.95), SASH(2, 2, {edge: 0.16})), at(D, 1.25, g.p(2.0, 4.25), DOOR()), at(D, 1.25, g.p(4.5, 6.55), SASH(3, 3, DF)), ...cells(c, 1.3, [[0.45, 1.75]], SASH(4, 3, DF))],
      shell: {ridge: 20.2, depth: 26.5}, gable: {axis: m, neckHalf: hw, shoulderY: sh, footY: g.y(16.02), clawTopY: g.y(19.2), corniceY: g.y(20.3), corniceH: 0.6, corniceHalf: 1.92, apexY: g.y(22.0), crown: 'segment', neck: {scroll: 0.46, wingTop: 0.26, shell: true, lights: [{s: m, w: 1.0, y: g.p(17.05, 18.5), cols: 1, frame: C.frame, glass: C.frame, depth: 0.06}]}},
      extra: (t, f) => {
        // the gable's stone is weathered: pilasters with leafy capitals, the hoist block, the hatch, its carved sill
        for (const e of [-1, 1] as const) { const s = m + e * 1.3; slab(t, f.f, s, g.y(16.1), 0.56, 3.35, 0.1, C.warm, 0); slab(t, f.f, s, g.y(19.42), 0.66, 0.12, 0.18, C.stone, 0); for (const q of [-0.2, 0, 0.2]) leaf(t, f.f, s + q, g.y(19.5), 0.55, 0.2, Math.PI / 2 - q * 1.2, 0.09, C.stone, 0.1); slab(t, f.f, s, g.y(20.02), 0.72, 0.12, 0.24, C.stone, 0); volute(t, f.f, m + e * 1.98, g.y(18.1), 0.2, e, C.stone, {out: 0.03, d: 0.1, back: 0.1}); lumps(t, f.f, m + e * 2.15, g.y(17.4), 0.02, [[0, 0, 0.18, 1, 1.5, 0.8], [e * 0.35, -0.3, 0.16, 1.4, 0.9, 0.8]], C.stone); }
        slab(t, f.f, m, g.y(17.62), 0.18, 0.28, 0.03, C.dark, 0.03); lumps(t, f.f, m, g.y(16.55), 0.03, [[0, 0, 0.2, 1.6, 0.9, 0.6], [-0.42, 0.02, 0.17, 1.4, 1, 0.6], [0.42, 0.02, 0.17, 1.4, 1, 0.6]], S); slab(t, f.f, m, g.y(16.78), 1.45, 0.14, 0.2, S, 0); drawHoistBeam(t, f, m, g.y(19.45), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.05, hook: {}});
        for (const e of [-1, 1]) { cartouche(t, f.f, m + e * 2.4, g.y(15.25), 0.85, 1.3, S, 0.02); }
        // the entablature between the storeys and the loft, breaking forward over the piers
        const piers = [0.36, 2.6, 4.94, L - 0.36]; longBand(t, f, 0, L, g.y(14.02), g.y(14.18), 0.16, S); longBand(t, f, 0, L, g.y(14.18), g.y(14.36), 0.3, S); longBand(t, f, 0, L, g.y(13.32), g.y(13.62), 0.1, S); for (let k = 0; k < 25; k++) slab(t, f.f, 0.15 + k * 0.3, g.y(13.92), 0.15, 0.12, 0.14, S, 0);
        for (const s of piers) { slab(t, f.f, s, g.y(8.0), 0.56, 5.35, 0.07, C.warm, 0); slab(t, f.f, s, g.y(13.3), 0.7, 0.36, 0.2, S, 0); slab(t, f.f, s, g.y(7.58), 0.68, 0.46, 0.2, S, 0); slab(t, f.f, s, g.y(14.36), 0.6, 0.16, 0.3, S, 0); }
        longBand(t, f, 0, L, g.y(7.62), g.y(7.98), 0.13, S); longBand(t, f, 0, L, g.y(7.08), g.y(7.26), 0.2, S); slab(t, f.f, m, g.y(10.52), 1.5, 0.42, 0.08, S, 0); lumps(t, f.f, m, g.y(10.74), 0.08, [[0, 0, 0.17, 1.2, 1, 0.5], [-0.45, 0, 0.15, 1.7, 0.9, 0.5], [0.45, 0, 0.15, 1.7, 0.9, 0.5]], S);
        sills(t, f, [c[0], c[2]], w, [11.05], S); sills(t, f, c.slice(0, 2), w, [2.45], C.frame); longBand(t, f, 0, 4.9, g.y(2.1), g.y(2.27), 0.1, C.hard); stoop(t, f.f, {t0: 5.1, t1: L - 0.04, top: g.y(1.9), depth: 1.5, flights: [{t: 5.1, dir: -1, n: 12}], stone: C.hard, rail: C.iron});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
