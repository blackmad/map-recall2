import type {BuildingTools} from './cultural-builders';
import {letters, poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, line} from './canal-monument-row-kit';
import {lumps} from './canal-front-kit';
import {anchors, canalRow, dome, leafDoor, paneKinds, photoGrid, plainFronts, puiPosts, rowParts, sweptEdge, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-176-182-footprints.json';

/**
 * Prinsengracht 176 to 182. 182 of 1890, banded brick with arched heads, a red mansard and a white scrolled dormer; 180 the old coffee and tea shop, a neck
 * gable edged in white with KOFFIE KEIZER THEE across its brick and an oiled wooden pui; 178 grey-brown under a white lijst, a door up the steps on either side
 * of its cafe window; 176 of 1935 in red brick under a deep eave. Heights and places off the boat of 13 March 2017 (TMX7316010203-000205_pano_0000_000940 and
 * _000941), raised 0.1 m; ground floors off the cars of 15 January 2019 and 13 March 2023. 3DBAG has no 180: its body here is the BAG outline.
 */
const C = {brick: 'greyBrick', dim: 'bronze', red: 'pink', wood: 'ochre', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', redTile: 'red', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07, bar: 0.05}, WF = {frame: C.wood, edge: 0.09, bar: 0.06}, S = {edge: 0.12, bar: 0.05};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const g = photoGrid(0, 0.1), tag = 'w02-70', P: P2[] = [[4.08, 15.1], [4.5, 9.49], [5.0, 3.85], [5.42, -1.95], [5.68, -7.06]], AT = P.slice(1).map((p, i) => line(P[i], p)), K = [2, 3, 0, 1];
const flat = plainFronts(source as unknown as RowSource, AT.map((F, i) => ({k: K[i], at: F})), 1.6);
// the party corners stand a few centimetres apart on the map; each house gets the two ends of its own front
const raw: RowSource = {...flat, nativeRings: flat.nativeRings.map((r, k) => { const i = K.indexOf(k); return r.map((p): number[] => P.slice(i, i + 2).find(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.35) ?? p).filter((p, n, all) => all.findIndex(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.01) === n); })};
const steps = (t: BuildingTools, f: Parameters<typeof longBand>[1], s: number, w: number, top: number, out = 0.4) => { const n = Math.max(2, Math.round(top / 0.2)), h = top / n; for (let k = 0; k < n; k++) slab(t, f.f, s, h * k, w, h, out + (n - 1 - k) * 0.2, C.hard, 0); };

export function buildPrinsengracht176182(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill} = rowParts(g.y, C);
  { // ---- 182: anno 1890
    const F = AT[0], L = F.L, m = L / 2, c = [m - 1.62, m, m + 1.62], w = 1.18, y: [number, number, number] = [g.y(10.75), g.y(11.4), g.y(11.8)], A = y[2], B = g.y(13.2);
    houses.push({k: K[0], tag, at: F, wall: C.brick, pui: [4.98, C.stone], roof: C.redTile,
      wins: [retailBay(2.12, 3.5, [0.45, 3.15], {signs: {main: {y0: 4.0, y1: 4.45, outM: 0.1}}}), at(2.12, 3.5, [3.28, 3.85], SASH(4, 1, S)), at(4.62, 0.95, [0.15, 2.75], DOOR()), at(4.62, 0.95, [2.88, 3.85], SASH(2, 1, DF)), ...cells(c, w, [g.p(5.35, 7.2)], SASH(2, 1, {...S, bars: [1.4]})), ...cells(c, w, [g.p(8.45, 10.1)], SASH(2, 1, {...S, bars: [1.25]}))],
      shell: {ridge: B, eaves: A - 0.05, run: 0.75, depth: 10.6}, cornice: {y, proj: 0.55, consoles: [0.2, m - 0.81, m + 0.81, L - 0.2]},
      extra: (t, f) => {
        const gaps: P2[] = [[0, c[0] - 0.62], [c[0] + 0.62, c[1] - 0.62], [c[1] + 0.62, c[2] - 0.62], [c[2] + 0.62, L]]; for (const v of [5.4, 6.05, 6.7, 8.5, 9.1, 9.7]) for (const [p, q] of gaps) longBand(t, f, p, q, g.y(v), g.y(v) + 0.16, 0.04, C.stone);
        longBand(t, f, 0, L, g.y(5.1), g.y(5.3), 0.14, C.stone); longBand(t, f, 0, L, g.y(8.1), g.y(8.4), 0.16, C.stone); longBand(t, f, 0, L, g.y(10.4), g.y(10.5), 0.08, C.stone);
        c.forEach((s, i) => { poly(t, f.f, s, g.y(7.22), dome(0.66, 0.55), 0.09, C.stone, 0); slab(t, f.f, s, g.y(7.7), 0.18, 0.42, 0.18, C.stone, 0); if (i === 1) lumps(t, f.f, s, g.y(7.42), 0.09, [[0, 0, 0.13, 1.6, 0.8, 0.4]], C.stone); else letters(t, f.f, i ? '1890' : 'ANNO', s, g.y(7.32), 0.1, 0.03, 0.03, C.iron); slab(t, f.f, s, g.y(10.12), w + 0.3, 0.26, 0.12, C.stone, 0); for (const x of [-0.5, 0, 0.5]) slab(t, f.f, s + x, g.y(10.38), 0.2, x ? 0.2 : 0.34, 0.14, C.stone, 0); });
        for (const s of [0.28, m - 0.81, m + 0.81, L - 0.28]) lumps(t, f.f, s, g.y(7.45), 0, [[0, 0, 0.11, 1, 1.5, 0.6], [-0.13, 0.2, 0.09, 1, 1, 0.6], [0.13, 0.2, 0.09, 1, 1, 0.6], [0, -0.26, 0.06, 1, 1.6, 0.6]], C.iron);
        // white hips along the mansard, its top lijst, and the scrolled dormer
        longBand(t, f, 0.45, L - 0.45, B - 0.06, B + 0.32, -0.42, C.stone); slab(t, f.f, m, B, L - 0.9, 0.34, 0.5, C.stone, -0.95); for (const e of [-1, 1]) poly(t, f.f, m, 0, ((q: P2[]) => e > 0 ? q : q.reverse())([[e * (m - 0.32), A], [e * (m - 0.02), A], [e * (m - 0.42), B], [e * (m - 0.7), B]]), 0.72, C.stone, -0.8);
        slab(t, f.f, m, A, 1.3, 1.65, 0.9, C.stone, -0.93); slab(t, f.f, m, A + 0.1, 0.82, 1.0, 0.05, C.glass, -0.03); slab(t, f.f, m, A + 0.1, 0.07, 1.0, 0.04, C.stone, 0.02); poly(t, f.f, m, A + 1.65, dome(0.58, 0.6), 0.6, C.stone, -0.6); slab(t, f.f, m, A + 1.55, 1.5, 0.12, 0.16, C.stone, -0.05); for (const e of [-1, 1]) lumps(t, f.f, m + e * 0.78, A + 0.05, -0.35, [[0, 0.16, 0.2, 1, 1, 0.8], [-e * 0.05, 0.5, 0.15, 1, 1.2, 0.8], [-e * 0.08, 0.85, 0.11, 1, 1.4, 0.8]], C.stone); drawHoistBeam(t, f, m, A + 1.78, {c: C.stone, hookC: C.dark, hook: {}});
        puiPosts(t, f, [[0.18, 0.28], [4.0, 0.2], [L - 0.24, 0.34]], 0, 3.95, C.stone, 0.13); longBand(t, f, 0, L, 3.95, 4.6, 0.1, C.stone); longBand(t, f, 0, L, 4.6, 4.98, 0.34, C.stone); leafDoor(t, f, 4.62, 0.95, [0.15, 2.75], C.door, 0.2);
      }});
  }
  { // ---- 180: Koffie Keizer Thee
    const F = AT[1], L = F.L, m = L / 2, c = [m - 1.72, m, m + 1.72], w = 1.25, side: P2[] = [[m - 0.02, g.y(9.3)], [m - 0.45, g.y(9.42)], [m - 0.95, g.y(9.85)], [m - 1.32, g.y(10.6)], [m - 1.55, g.y(11.4)], [m - 1.6, g.y(11.9)]];
    houses.push({k: K[1], tag, at: F, wall: C.dim, pui: [4.3, C.wood],
      wins: [retailBay(1.72, 2.75, [0.6, 2.75], {signs: {main: {y0: 3.92, y1: 4.12, outM: 0.1}}}), at(1.72, 2.75, [2.92, 3.75], SASH(3, 1, WF)), at(3.72, 0.85, [0.12, 2.75], DOOR()), at(3.72, 0.85, [2.92, 3.75], SASH(1, 1, WF)), at(4.85, 1.0, [0.95, 2.75], SASH(1, 2, WF)), at(4.85, 1.0, [2.92, 3.75], SASH(2, 1, WF)), ...cells(c, w, [g.p(4.42, 6.15)], SASH(2, 1, {...S, bars: [1.15]})), ...cells([c[0], c[2]], 0.88, [g.p(7.25, 8.5)], SASH(1, 1, S)), at(m, 1.48, g.p(7.2, 8.5), SASH(2, 1, S))],
      shell: {ridge: g.y(11.6), depth: 9.8},
      gable: {axis: m, neckHalf: m - 1.6, shoulderY: g.y(9.3), footY: g.y(9.0), clawTopY: g.y(11.85), corniceY: g.y(11.9), corniceH: 0.12, corniceHalf: m - 1.42, apexY: g.y(12.95), crown: 'segment', step: {swept: true, coping: 0.06, steps: side, lights: [{s: m + 0.05, w: 0.85, y: g.p(9.2, 10.4)}]}},
      extra: (t, f) => {
        sweptEdge(t, f, m, side, C.stone); const R = m - 1.55; poly(t, f.f, m, g.y(12.0), dome(R - 0.1, 0.92), 0.45, C.dim, -0.42); poly(t, f.f, m, g.y(12.0), [...dome(R, 1.0), ...dome(R - 0.17, 0.82).reverse()], 0.55, C.stone, -0.46); lumps(t, f.f, m, g.y(13.05), -0.1, [[0, 0, 0.12, 1, 1.4, 1]], C.stone); for (const e of [-1, 1]) lumps(t, f.f, m + e * (m - 0.3), g.y(9.55), -0.15, [[0, 0, 0.2, 1.2, 1, 1], [e * 0.06, 0.3, 0.13, 1, 1.3, 1]], C.stone);
        slab(t, f.f, m + 0.05, g.y(9.28), 0.68, 1.05, 0.04, C.glass, 0.11); slab(t, f.f, m + 0.05, g.y(9.28), 0.06, 1.05, 0.04, C.stone, 0.15); slab(t, f.f, m - 0.72, g.y(9.2), 0.56, 1.2, 0.06, C.door, 0.06); drawHoistBeam(t, f, m, g.y(11.25), {c: C.stone, hookC: C.dark, hook: {}});
        letters(t, f.f, 'KOFFIE KEIZER THEE', m, g.y(6.65), 0.05, 0.042, 0.04, C.brick); sill(t, f, c, w, [4.42]); sill(t, f, [c[0], c[2]], 0.88, [7.25]); sill(t, f, [m], 1.48, [7.2]); anchors(t, f, [0.3, 1.95, L - 1.95, L - 0.3].map((s): P2 => [s, g.y(8.7)]), C.iron);
        puiPosts(t, f, [[0.15, 0.24], [3.2, 0.18], [4.25, 0.16], [L - 0.15, 0.24]], 0, 3.85, C.wood, 0.14); longBand(t, f, 0, L, 3.85, 4.14, 0.1, C.wood); longBand(t, f, 0, L, 4.14, 4.32, 0.36, C.wood); longBand(t, f, 0.28, L - 0.28, 2.77, 2.9, 0.16, C.wood); slab(t, f.f, 3.72, 0.2, 0.66, 2.45, 0.04, C.wood, -0.15); slab(t, f.f, 3.72, 1.0, 0.44, 1.45, 0.05, C.glass, -0.12); slab(t, f.f, 1.72, 0, 2.75, 0.32, 0.06, C.hard, 0);
      }});
  }
  { // ---- 178: two doors up the steps
    const F = AT[2], L = F.L, c = [1.08, L / 2, L - 1.12], w = 1.24, y: [number, number, number] = [g.y(13.6), g.y(14.75), g.y(15.2)], m = L / 2;
    houses.push({k: K[2], tag, at: F, wall: C.dim,
      wins: [at(c[0] - 0.1, 1.0, [1.7, 3.85], DOOR()), at(c[0] - 0.1, 1.0, [4.0, 4.8], SASH(1, 1, DF)), retailBay(m, 1.65, [2.4, 4.85], {signs: {main: {y0: 1.92, y1: 2.22, outM: 0.06}}, door: false}), at(c[2] + 0.1, 0.9, [1.7, 3.85], DOOR()), at(c[2] + 0.1, 0.9, [4.0, 4.8], SASH(1, 1, DF)), at(m - 0.45, 0.65, [0.55, 1.6], SASH(1, 2, DF)), at(m + 0.42, 0.8, [0.12, 1.6], DOOR()), ...cells(c, w, [g.p(5.58, 7.7)], SASH(2, 1, {...S, bars: [1.45]})), ...cells(c, w, [g.p(8.38, 10.05)], SASH(2, 1, {...S, bars: [1.15]})), ...cells([c[0], c[2]], w, [g.p(10.95, 12.3)], SASH(2, 1, S)), at(m, w, g.p(10.65, 12.3), SASH(2, 2, S))],
      shell: {ridge: y[2] + 0.05, eaves: y[2] - 0.05, run: 2, depth: 10.2}, cornice: {y, proj: 0.55},
      extra: (t, f) => {
        for (const s of c) for (const v of [7.7, 10.05, 12.3]) slab(t, f.f, s, g.y(v) + 0.02, w + 0.24, 0.24, 0.035, C.dim, 0); sill(t, f, c, w, [5.58, 8.38]); sill(t, f, [c[0], c[2]], w, [10.95]); sill(t, f, [m], w, [10.65]); drawHoistBeam(t, f, m, g.y(14.1), {c: C.stone, hookC: C.dark, hook: {}});
        longBand(t, f, 0, L, 4.95, 5.12, 0.12, C.stone); longBand(t, f, 0, L, 5.12, 5.28, 0.3, C.stone); for (const [s, q] of [[c[0] - 0.1, 1.0], [c[2] + 0.1, 0.9]] as P2[]) { puiPosts(t, f, [[s - q / 2 - 0.14, 0.26], [s + q / 2 + 0.14, 0.26]], 1.6, 4.95, C.stone, 0.13); slab(t, f.f, s, 3.86, q, 0.13, 0.08, C.stone, 0); leafDoor(t, f, s, q, [1.7, 3.85], C.door, 0.2); steps(t, f, s, q + 0.45, 1.6); }
        sill(t, f, [m], 1.65, [2.3]); slab(t, f.f, m, 1.72, 1.2, 0.36, 0.06, C.door, 0.03); leafDoor(t, f, m + 0.42, 0.8, [0.12, 1.6], C.door, 0.2);
      }});
  }
  { // ---- 176: red brick under a deep eave
    const F = AT[3], L = F.L, c = [1.4, 3.7], w = 1.34, T = g.y(14.45);
    houses.push({k: K[3], tag, at: F, wall: C.red, pui: [3.62, C.stone],
      wins: [retailBay(3.25, 3.1, [0.6, 2.62], {signs: {main: {y0: 3.24, y1: 3.5, outM: 0.1}}}), at(1.05, 0.95, [0.12, 2.62], DOOR()), at(2.68, 4.25, [2.74, 3.18], SASH(7, 1, S)), ...cells(c, w, [g.p(3.85, 5.85), g.p(7.35, 9.05), g.p(10.5, 12.15)], SASH(1, 1, {...S, bars: [1.0]})), ...[0.72, 1.98, 3.24, 4.48].map(s => at(s, 0.98, g.p(13.55, 14.25), SASH(1, 1, {edge: 0.09})))],
      shell: {ridge: g.y(16.2), eaves: T, run: 3, depth: 11.2},
      extra: (t, f) => {
        longBand(t, f, 0, L, T - 0.05, T + 0.3, 0.75, C.stone); longBand(t, f, 0, L, T + 0.3, T + 0.42, 0.85, C.stone); longBand(t, f, 0, L, g.y(13.32), g.y(13.45), 0.08, C.red);
        sill(t, f, c, w, [7.35, 10.5]); for (const s of c) { slab(t, f.f, s, g.y(3.68), w + 0.3, 0.12, 0.3, C.stone, 0); windowRail(t, f, s, 1.45, g.y(3.85), 0.75, C.iron, {out: 0.28, bars: 11}); for (const v of [5.9, 9.1, 12.2]) slab(t, f.f, s, g.y(v), 0.22, 0.42, 0.08, C.hard, 0); }
        longBand(t, f, 0, L, 3.2, 3.54, 0.09, C.stone); longBand(t, f, 0, L, 3.54, 3.66, 0.4, C.stone); puiPosts(t, f, [[0.2, 0.3], [1.6, 0.12], [L - 0.17, 0.26]], 0, 3.2, C.stone, 0.12); slab(t, f.f, 3.25, 0, 3.1, 0.5, 0.05, C.door, 0); leafDoor(t, f, 1.05, 0.95, [0.12, 2.62], C.wood, 0.2);
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
