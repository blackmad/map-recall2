import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {lumps, urn} from './canal-front-kit';
import {anchors, canalRow, clawLeaves, dome, doorSteps, leafDoor, photoGrid, plainFronts, puiPosts, rowParts, sweptEdge, weldCorners, windowRail, type CanalHouse, type HouseGable, type RowSource} from './canal-house';
import source from './singel-374-388-footprints.json';

/**
 * Singel 374 to 388, eight fronts on the even side. 388 a brown neck gable between carved wings, its door arched in a grey stone case; 386 brown under a carved
 * white attic; 384 a brown neck gable with white edges and an arched porch; 382 low and blue-grey with scalloped sills; 380 dark brown over the stone pui of a
 * coach entrance; 378 brown with a bracketed lijst; 376 a neck gable with dark red shutters and a red door; 374 four storeys of small panes under a white
 * arched attic. Heights and places off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_001394 to _001397), raised 0.5 m to the pavement; ground
 * floors off the street cars of 2019 to 2023.
 */
const C = {brown: 'greyBrick', dim: 'bronze', slateBlue: 'pink', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', red: 'red'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, S = {edge: 0.12, bar: 0.05};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-97', welded = weldCorners(source as unknown as RowSource, 0.13), g = photoGrid(0, 0.5);
const P = [welded.nativeRings[0].find(p => p[1] > 4 && p[0] > 10)!, ...welded.nativeRings.map(r => r.filter(p => p[0] > 10).reduce((q, p) => p[1] < q[1] ? p : q))] as P2[], AT = P.slice(1).map((p, i) => line(P[i], p));
const raw = plainFronts(welded, AT.map((F, k) => ({k, at: F})));
/** a star of four curved bars in a door's light */
const star = (t: BuildingTools, F: Parameters<typeof longBand>[1], s: number, y: number, w: number, h: number) => { for (const e of [-1, 1]) for (const q of [-1, 1]) { const p: P2[] = [[e * w / 2, 0], [e * w / 2, q * 0.06], [e * w * 0.14, q * h * 0.18], [e * 0.03, q * h / 2], [0, q * h / 2], [e * w * 0.1, q * h * 0.13]]; poly(t, F.f, s, y, e * q > 0 ? p : p.reverse(), 0.035, C.stone, -0.1); } };

export function buildSingel374388(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill, cap, cased, doorcase} = rowParts(g.y, C);
  { // ---- 388: carved wings, a medallion
    const F = AT[0], L = F.L, m = 3.05, c = [1.15, m, 4.95], w = 1.3;
    const gable: HouseGable = {axis: m, neckHalf: 1.3, shoulderY: g.y(11.55), footY: g.y(11.3), clawTopY: g.y(14.9), corniceY: g.y(15.0), corniceH: 0.26, corniceHalf: 1.56, apexY: g.y(15.98), crown: 'segment', neck: {scroll: 0.3, wingTop: 0.22, ledge: true, lights: [{s: m, w: 1.2, y: g.p(11.65, 13.05), cols: 2, rows: 2, depth: 0.06, sill: C.stone}]}};
    houses.push({k: 0, tag, at: F, wall: C.brown, pui: [2.25, C.hard],
      wins: [...cells(c.slice(1), w, [g.p(1.85, 4.95)], SASH(2, 1, {...S, bars: [2.05]})), ...cells(c, w, [g.p(6.2, 8.35)], SASH(2, 1, {...S, bars: [1.4]})), ...cells([c[0], c[2]], w, [g.p(9.3, 10.7)], SASH(2, 1, S)), at(m, w, g.p(8.95, 10.7), SASH(2, 2, S)), at(1.18, 1.12, [1.55, 3.9], DOOR()), at(m, 1.2, [0.7, 1.75], SASH(2, 1, DF)), at(c[2], 1.2, [0.1, 1.85], DOOR())],
      shell: {ridge: g.y(14.6), depth: 11}, gable,
      extra: (t, f) => {
        clawLeaves(t, f, gable, 6, C.stone); ringSlab(t, f.f, m, g.y(14.05), 0.26, 0.48, 0.08, C.stone, 0, 16); slab(t, f.f, m, g.y(13.72), 0.2, 0.66, 0.05, C.stone, 0); drawHoistBeam(t, f, m, g.y(14.2), {c: C.stone, hookC: C.dark, hook: {}}); sill(t, f, c, w, [6.2]); sill(t, f, [c[0], c[2]], w, [9.3]); sill(t, f, [m], w, [8.95]); cap(t, f, 2.4, L, 2.1);
        for (const s of [0.32, 2.05]) { slab(t, f.f, s, 1.45, 0.42, 4.15, 0.14, C.hard, 0); slab(t, f.f, s, 5.35, 0.52, 0.2, 0.2, C.hard, 0); } slab(t, f.f, 1.18, 5.6, 2.24, 0.2, 0.2, C.hard, 0); slab(t, f.f, 1.18, 5.8, 2.36, 0.16, 0.36, C.hard, 0); poly(t, f.f, 1.18, 3.9, dome(0.56, 0.5), 0.03, C.dark, 0); poly(t, f.f, 1.18, 3.9, [...dome(0.67, 0.62), ...dome(0.56, 0.5).reverse()], 0.09, C.stone, 0); slab(t, f.f, 1.18, 4.65, 1.3, 0.9, 0.04, C.dark, 0); ringSlab(t, f.f, 1.18, 5.08, 0.22, 0.27, 0.04, C.iron, 0.04, 14); for (const e of [-1, 1]) leafDoor(t, f, 1.18 + e * 0.27, 0.54, [1.55, 3.9], C.door, 0.1); doorSteps(t, f, 1.18, 1.5, 1.5, 1, C); anchors(t, f, [2.1, 4.0].map((s): P2 => [s, g.y(9)]), C.iron);
      }});
  }
  { // ---- 386: the carved white attic
    const F = AT[1], L = F.L, m = L / 2, c = [0.85, m, L - 0.87], w = 1.14, y0 = g.y(13.55), A = g.y(15.1);
    houses.push({k: 1, tag, at: F, wall: C.brown, pui: [2.05, C.hard],
      wins: [...cells(c.slice(1), w, [g.p(1.75, 4.2)], SASH(3, 1, {...S, bars: [1.6]})), at(c[0], 1.0, [1.4, 3.4], DOOR()), at(c[0], 1.0, [3.55, 4.85], SASH(1, 1, S)), ...cells(c, w, [g.p(5.25, 7.6)], SASH(2, 1, {...S, bars: [1.55]})), ...cells([c[0], c[2]], w, [g.p(8.7, 10.4)], SASH(2, 1, {...S, bars: [1.1]})), at(m, w, g.p(8.4, 10.4), SASH(2, 1, {...S, bars: [1.4]})), ...cells(c, w, [g.p(11.5, 12.95)], SASH(2, 1, {...S, bars: [0.95]})), at(m, 1.1, [0.7, 1.45], SASH(2, 1, DF)), at(c[2], 1.1, [0.1, 1.6], DOOR())],
      shell: {ridge: A + 0.6, eaves: A - 0.05, run: 1.6, depth: 11.3}, cornice: {y: [y0 - 0.25, y0 - 0.05, y0 + 0.12], proj: 0.3},
      extra: (t, f) => {
        longBand(t, f, 0, L, y0 + 0.12, A, 0.08, C.stone); slab(t, f.f, m, g.y(13.95), 0.72, 1.0, 0.05, C.dark, 0.08); for (const e of [-1, 1]) { slab(t, f.f, m + e * 0.52, y0 + 0.12, 0.2, A - y0 - 0.12, 0.16, C.stone, 0); longBand(t, f, e < 0 ? 0 : m + 0.95, e < 0 ? m - 0.95 : L, A - 0.14, A, 0.34, C.stone); lumps(t, f.f, m + e * 1.55, g.y(14.15), 0.08, [[0, 0, 0.2, 1.7, 0.8, 0.5], [e * 0.36, 0.14, 0.13, 1, 1, 0.6], [-e * 0.34, -0.1, 0.13, 1, 1, 0.6]], C.stone); urn(t, f.f, m + e * (m - 0.28), A, 0.5, C.stone, -0.12); }
        poly(t, f.f, m, A - 0.14, dome(0.95, 0.92), 0.7, C.stone, -0.6); poly(t, f.f, m, A - 0.14, [...dome(1.06, 1.02), ...dome(0.84, 0.8).reverse()], 0.98, C.stone, -0.62); lumps(t, f.f, m, A + 0.28, 0.1, [[0, 0, 0.17, 1.5, 0.8, 0.5]], C.stone); drawHoistBeam(t, f, m, A - 0.02, {c: C.stone, hookC: C.dark, hook: {}});
        sill(t, f, c, w, [5.25, 11.5]); sill(t, f, [c[0], c[2]], w, [8.7]); sill(t, f, [m], w, [8.4]); cap(t, f, 1.5, L, 1.9); cased(t, f, [c[0]], 1.0, [[1.4, 4.85]]); star(t, f, c[0], 4.2, 0.85, 1.1); leafDoor(t, f, c[0], 1.0, [1.4, 3.4], C.door, 0.22); doorSteps(t, f, c[0], 1.1, 1.35, 1, C);
      }});
  }
  { // ---- 384: white-edged neck gable, an arched porch
    const F = AT[2], L = F.L, m = 2.35, c = [0.8, m, 3.95], w = 1.12, side: P2[] = [[2.3, g.y(12.95)], [1.9, g.y(13.1)], [1.5, g.y(13.55)], [1.24, g.y(14.2)], [1.14, g.y(15.0)], [1.12, g.y(15.45)]];
    houses.push({k: 2, tag, at: F, wall: C.brown, pui: [2.35, C.stone],
      wins: [...cells(c.slice(1), w, [g.p(1.95, 4.5)], SASH(3, 1, {...DF, bars: [1.65]})), ...cells(c, w, [g.p(5.3, 7.4), g.p(8.2, 9.95)], SASH(2, 2, DF)), ...cells(c, w, [g.p(10.75, 12.2)], SASH(2, 1, DF)), at(c[0], 0.98, [1.3, 4.15], DOOR()), at(3.05, 2.0, [0.25, 1.95], SASH(3, 1, DF))],
      shell: {ridge: g.y(15.0), depth: 11.1},
      gable: {axis: m, neckHalf: 1.12, shoulderY: g.y(12.95), footY: g.y(12.75), clawTopY: g.y(15.4), corniceY: g.y(15.45), corniceH: 0.1, corniceHalf: 1.25, apexY: g.y(16.3), crown: 'segment', step: {swept: true, coping: 0.1, steps: side, lights: [{s: m, w: 1.3, y: g.p(12.95, 14.2)}]}},
      extra: (t, f) => {
        for (const e of [-1, 1]) for (let k = 0; k < side.length - 1; k++) { const [x, v] = side[k], [u, z] = side[k + 1], q: P2[] = [[e * (x - 0.06), v - 0.1], [e * (x + 0.05), v + 0.06], [e * (u + 0.08), z + 0.03], [e * (u - 0.14), z]]; poly(t, f.f, m, 0, e > 0 ? q : q.reverse(), 0.55, C.stone, -0.46); }
        slab(t, f.f, m, g.y(15.5), 2.5, 0.2, 0.66, C.stone, -0.44); poly(t, f.f, m, g.y(15.7), dome(1.0, 0.5), 0.5, C.stone, -0.44); poly(t, f.f, m, g.y(15.7), [...dome(1.12, 0.66), ...dome(0.92, 0.48).reverse()], 0.72, C.stone, -0.46); for (const s of [0.32, L - 0.32]) { urn(t, f.f, s, g.y(13.0), 0.4, C.stone, -0.16); lumps(t, f.f, s + (s < 2 ? 0.45 : -0.45), g.y(13.2), 0, [[0, 0, 0.17, 1.4, 0.8, 0.8]], C.stone); }
        slab(t, f.f, m, g.y(13.03), 1.12, 1.08, 0.04, C.glass, 0.11); for (const s of [m]) slab(t, f.f, s, g.y(13.03), 0.05, 1.08, 0.04, C.stone, 0.15); lumps(t, f.f, m, g.y(14.95), 0.03, [[0, 0, 0.17, 0.9, 1.5, 0.7]], C.stone); drawHoistBeam(t, f, m, g.y(15.2), {c: C.stone, hookC: C.dark, hook: {}});
        cased(t, f, c, w, [g.p(5.3, 7.4), g.p(8.2, 9.95), g.p(10.75, 12.2)]); cased(t, f, c.slice(1), w, [g.p(1.95, 4.5)]); sill(t, f, c, w, [5.3, 8.2, 10.75]); longBand(t, f, 1.5, L, 2.3, 2.45, 0.12, C.stone); poly(t, f.f, c[0], 4.15, dome(0.49, 0.49), 0.045, C.dark, 0); poly(t, f.f, c[0], 4.15, [...dome(0.72, 0.72), ...dome(0.5, 0.5).reverse()], 0.07, C.brown, 0); slab(t, f.f, c[0], 4.6, 0.26, 0.34, 0.14, C.stone, 0); for (const e of [-1, 1]) slab(t, f.f, c[0] + e * 0.6, 0.0, 0.22, 2.3, 0.1, C.stone, 0); leafDoor(t, f, c[0], 0.98, [1.3, 3.75], C.door, 0.22); for (let k = 0; k < 6; k++) slab(t, f.f, c[0], k * 0.21, 1.35, 0.21, 0.4 + (5 - k) * 0.24, C.hard, 0);
      }});
  }
  { // ---- 382: blue-grey, scalloped sills
    const F = AT[3], L = F.L, c = [0.82, 2.38, 4.0], w = 1.1, y: [number, number, number] = [g.y(8.75), g.y(9.35), g.y(9.7)], A = y[2], m = 2.45;
    houses.push({k: 3, tag, at: F, wall: C.slateBlue,
      wins: [...cells(c.slice(0, 2), w, [[1.35, 3.6]], SASH(3, 1, {...S, bars: [1.5]})), ...cells(c, w, [g.p(3.5, 5.65), g.p(6.1, 7.9)], SASH(2, 1, {...S, bars: [1.45]})), at(c[2], 0.98, [0.9, 3.9], DOOR())],
      shell: {ridge: g.y(11.2), eaves: A - 0.05, run: 2.6, depth: 10.6}, cornice: {y, proj: 0.45},
      extra: (t, f) => {
        for (const s of c) for (const v of [3.5, 6.1]) { slab(t, f.f, s, g.y(v) - 0.13, w + 0.18, 0.12, 0.14, C.stone, 0); poly(t, f.f, s, g.y(v) - 0.13, [[0.62, 0], [-0.62, 0], [-0.55, -0.14], [-0.3, -0.08], [0, -0.18], [0.3, -0.08], [0.55, -0.14]], 0.07, C.stone, 0); }
        slab(t, f.f, m, A, 1.1, 1.05, 1.9, C.stone, -1.85); poly(t, f.f, m, A + 1.05, [...dome(0.82, 0.5, 10)], 2.05, C.stone, -1.9); slab(t, f.f, m, A + 0.1, 0.7, 0.86, 0.05, C.glass, 0.05); slab(t, f.f, m, A + 0.1, 0.05, 0.86, 0.04, C.stone, 0.1); slab(t, f.f, m, A + 0.55, 0.7, 0.05, 0.04, C.stone, 0.1); for (const e of [-1, 1]) { const q: P2[] = [[e * 0.55, 0], [e * 0.85, 0], [e * 0.72, 0.3], [e * 0.55, 0.8]]; poly(t, f.f, m, A, e > 0 ? q : q.reverse(), 0.16, C.stone, -0.18); }
        doorcase(t, f, c[2], 0.8, 0.9, 2.9, 3.85, 0); star(t, f, c[2], 3.45, 0.8, 0.65); for (const s of c.slice(0, 2)) windowRail(t, f, s, w + 0.2, 1.3, 0.55, C.iron, {out: 0.14, bars: 8}); longBand(t, f, 0, 3.0, 1.0, 1.15, 0.1, C.stone); slab(t, f.f, 4.68, g.y(9.7), 0.18, 4.2, 0.18, C.stone, -2.2);
      }});
  }
  { // ---- 380: the coach entrance
    const F = AT[4], L = F.L, m = L / 2, c = [1.4, 3.42], w = 1.18, y: [number, number, number] = [g.y(12.55), g.y(13.2), g.y(13.5)], A = y[2];
    houses.push({k: 4, tag, at: F, wall: C.dim, pui: [3.75, C.hard],
      wins: [...cells(c, w, [g.p(3.85, 5.95), g.p(7.05, 9.15), g.p(10.0, 11.85)], SASH(1, 1, {...S, bars: [1.4]}), 0.06), at(1.3, 1.25, [0.1, 2.1], DOOR()), at(1.3, 1.25, [2.22, 2.75], SASH(2, 1, DF), {arch: 0.12} as Partial<Win>), at(3.35, 2.0, [0.1, 2.1], DOOR()), at(3.35, 2.0, [2.22, 2.8], SASH(4, 1, DF), {arch: 0.14} as Partial<Win>)],
      shell: {ridge: A + 1.4, eaves: A - 0.05, run: 2.2, depth: 11.2}, cornice: {y, proj: 0.6},
      extra: (t, f) => {
        for (const s of [0.2, 2.18, L - 0.2]) { puiPosts(t, f, [[s, 0.32]], 0, 3.35, C.hard, 0.14); ringSlab(t, f.f, s, 3.18, 0.03, 0.13, 0.05, C.hard, 0.18, 10); } longBand(t, f, 0, L, 3.35, 3.6, 0.2, C.hard); longBand(t, f, 0, L, 3.6, 3.75, 0.4, C.hard); for (const e of [-1, 1]) leafDoor(t, f, 1.3 + e * 0.31, 0.62, [0.1, 2.1], C.door, 0.1); for (const e of [-1, 1]) leafDoor(t, f, 3.35 + e * 0.5, 1.0, [0.1, 2.1], C.door, 0.1);
        for (const s of c) { for (const v of [5.95, 9.15, 11.85]) slab(t, f.f, s, g.y(v) + 0.06, 0.24, 0.32, 0.13, C.stone, 0); for (const v of [3.92, 7.12]) windowRail(t, f, s, w, g.y(v), 0.3, C.stone, {out: 0.05, bars: 2}); } sill(t, f, c, w, [7.05, 10.0]); anchors(t, f, [0.35, 2.42, L - 0.35].flatMap(s => [6.4, 9.6].map((v): P2 => [s, g.y(v)])), C.iron);
        slab(t, f.f, m, A, 3.6, 0.85, 1.6, C.stone, -1.9); slab(t, f.f, m, A + 0.85, 3.8, 0.12, 1.8, C.stone, -1.95); slab(t, f.f, m, A, 1.3, 1.5, 1.75, C.stone, -1.9); poly(t, f.f, m, A + 1.5, [[0.8, 0], [0.8, 0.1], [0, 0.45], [-0.8, 0.1], [-0.8, 0]], 1.9, C.stone, -1.92); slab(t, f.f, m, A + 0.2, 0.85, 1.0, 0.05, C.glass, -0.15); slab(t, f.f, m, A + 0.2, 0.05, 1.0, 0.04, C.stone, -0.1); for (const e of [-1, 1]) slab(t, f.f, m + e * 1.22, A + 0.15, 0.75, 0.55, 0.05, C.glass, -0.3); slab(t, f.f, m, A + 1.7, 0.16, 0.18, 1.1, C.stone, -0.05);
      }});
  }
  { // ---- 378: three brackets, stepped side walls over the roof
    const F = AT[5], L = F.L, c = [1.12, 2.95], w = 1.28, y: [number, number, number] = [g.y(13.55), g.y(14.5), g.y(14.95)], A = y[2];
    houses.push({k: 5, tag, at: F, wall: C.brown, pui: [2.85, C.hard],
      wins: [...cells(c, w, [g.p(2.45, 5.15)], SASH(1, 1, {...DF, bars: [1.8]})), ...cells(c, w, [g.p(6.35, 8.3), g.p(9.2, 10.8)], SASH(1, 1, {...S, bars: [1.0]})), ...cells(c, w, [g.p(11.65, 13.1)], SASH(2, 1, S)), at(1.05, 1.65, [0.55, 2.15], SASH(3, 1, DF)), at(3.1, 1.0, [0.1, 2.15], DOOR())],
      shell: {ridge: A + 0.9, eaves: A - 0.05, run: 1.8, depth: 10.8}, cornice: {y, proj: 0.6, consoles: [0.25, L / 2, L - 0.25]},
      extra: (t, f) => { cased(t, f, c, w, [g.p(2.45, 5.15)]); sill(t, f, c, w, [6.35, 9.2, 11.65]); cap(t, f, 0, L, 2.7); for (const s of [0.13, L - 0.13]) { slab(t, f.f, s, A - 0.1, 0.24, 0.5, 0.6, C.brown, -0.65); slab(t, f.f, s, A - 0.1, 0.24, 0.85, 0.6, C.brown, -1.25); slab(t, f.f, s, A - 0.1, 0.24, 1.2, 0.8, C.brown, -2.05); } leafDoor(t, f, 3.1, 1.0, [0.1, 2.15], C.door, 0.22); anchors(t, f, [0.25, L / 2, L - 0.2].flatMap(s => [8.75, 11.2].map((v): P2 => [s, g.y(v)])), C.iron); }});
  }
  { // ---- 376: dark red shutters and a red door
    const F = AT[6], L = F.L, m = 2.05, c = [1.02, 3.12], w = 1.36, side: P2[] = [[2.02, g.y(12.7)], [1.62, g.y(12.85)], [1.25, g.y(13.35)], [1.02, g.y(14.05)], [0.95, g.y(14.85)]];
    houses.push({k: 6, tag, at: F, wall: C.brown, pui: [2.15, C.stone],
      wins: [...cells(c, w, [g.p(5.2, 7.05), g.p(7.7, 9.4)], SASH(3, 2, S)), ...cells([0.62, 3.5], 0.7, [g.p(10.4, 11.45)], SASH(2, 2, S)), at(m, 1.26, g.p(10.05, 11.5), SASH(3, 2, S)), ...cells([0.78, 2.05], 0.98, [g.p(1.75, 4.3)], SASH(2, 4, S)), at(3.42, 0.95, [1.9, 3.9], DOOR()), at(3.42, 0.95, [4.02, 4.75], SASH(1, 1, S)), ...cells([0.75, 1.95], 0.8, [[0.6, 1.6]], SASH(1, 1, DF)), at(3.35, 0.95, [0.1, 1.6], DOOR())],
      shell: {ridge: g.y(14.3), depth: 11},
      gable: {axis: m, neckHalf: 0.95, shoulderY: g.y(12.7), footY: g.y(11.9), clawTopY: g.y(14.8), corniceY: g.y(14.85), corniceH: 0.1, corniceHalf: 1.1, apexY: g.y(15.6), crown: 'segment', step: {swept: true, coping: 0.1, steps: side, lights: [{s: m, w: 1.3, y: g.p(12.05, 13.45)}]}},
      extra: (t, f) => {
        sweptEdge(t, f, m, side, C.stone); slab(t, f.f, m, g.y(14.9), 2.3, 0.16, 0.66, C.stone, -0.44); poly(t, f.f, m, g.y(15.06), [[1.2, 0], [1.2, 0.08], [0, 0.66], [-1.2, 0.08], [-1.2, 0]], 0.66, C.stone, -0.44); for (const s of [0.26, L - 0.26]) lumps(t, f.f, s, g.y(12.95), -0.1, [[0, 0, 0.22, 1, 1, 0.8]], C.stone);
        slab(t, f.f, m, g.y(12.13), 1.12, 1.24, 0.04, C.glass, 0.11); for (const x of [-0.19, 0.19]) slab(t, f.f, m + x, g.y(12.13), 0.05, 1.24, 0.04, C.stone, 0.15); slab(t, f.f, m, g.y(12.78), 1.12, 0.05, 0.04, C.stone, 0.15); for (const e of [-1, 1]) slab(t, f.f, m + e * 0.86, g.y(12.1), 0.36, 1.3, 0.05, C.red, 0.01); drawHoistBeam(t, f, m, g.y(14.45), {c: C.stone, hookC: C.dark, hook: {}});
        sill(t, f, c, w, [5.2, 7.7]); sill(t, f, [0.62, 3.5], 0.7, [10.4]); sill(t, f, [m], 1.26, [10.05]); longBand(t, f, 0, L, g.y(4.42), g.y(4.62), 0.24, C.stone); longBand(t, f, 0, L, 2.1, 2.25, 0.12, C.stone); cased(t, f, [3.42], 0.95, [[1.9, 4.75]]); star(t, f, 3.42, 4.38, 0.8, 0.6); leafDoor(t, f, 3.42, 0.95, [1.9, 3.9], C.red, 0.22); doorSteps(t, f, 3.42, 1.0, 1.85, -1, C); anchors(t, f, [0.2, L / 2, L - 0.15].map((s): P2 => [s, g.y(9.75)]), C.iron);
      }});
  }
  { // ---- 374: small panes, the arched attic
    const F = AT[7], L = F.L, m = L / 2, c = [0.78, m, L - 0.78], w = 1.02, y0 = g.y(13.95), A = g.y(15.3);
    houses.push({k: 7, tag, at: F, wall: C.brown, pui: [1.9, C.stone],
      wins: [at(c[0], 0.95, [1.65, 3.45], DOOR()), at(c[0], 0.95, [3.55, 4.05], SASH(1, 1, S)), ...cells(c.slice(1), w, [g.p(1.55, 3.55)], SASH(1, 1, {...S, bars: [1.4]})), ...cells(c, w, [g.p(4.1, 6.05)], SASH(1, 1, {...S, bars: [1.3]})), ...cells(c, w, [g.p(6.75, 8.75), g.p(9.4, 11.4)], SASH(2, 1, {...S, bars: [1.35]})), ...cells(c, w, [g.p(12.15, 13.6)], SASH(3, 2, S)), at(3.2, 0.9, [0.4, 1.5], SASH(2, 1, DF))],
      shell: {ridge: A + 1.0, eaves: A - 0.05, run: 2, depth: 11.4}, cornice: {y: [y0, A - 0.32, A], proj: 0.5, t: [0, m - 0.9]},
      extra: (t, f) => {
        longBand(t, f, m + 0.9, L, y0, y0 + 0.14, 0.12, C.stone); longBand(t, f, m + 0.9, L, y0 + 0.14, A - 0.32, 0.06, C.stone); longBand(t, f, m + 0.9, L, A - 0.32, A - 0.19, 0.33, C.stone); longBand(t, f, m + 0.9, L, A - 0.19, A, 0.5, C.stone); slab(t, f.f, m, y0, 1.8, A - y0, 0.07, C.stone, 0); slab(t, f.f, m, g.y(14.15), 0.74, 0.85, 0.05, C.dark, 0.07);
        poly(t, f.f, m, A - 0.2, dome(1.0, 0.95), 0.9, C.stone, -0.82); poly(t, f.f, m, A - 0.2, [...dome(1.14, 1.08), ...dome(0.92, 0.85).reverse()], 1.3, C.stone, -0.84); lumps(t, f.f, m, A + 0.2, 0.1, [[0, 0, 0.2, 1.6, 0.9, 0.5]], C.stone); drawHoistBeam(t, f, m, A - 0.05, {c: C.stone, hookC: C.dark, hook: {}});
        sill(t, f, c, w, [4.1, 6.75, 9.4, 12.15]); longBand(t, f, 1.4, L, 1.85, 2.0, 0.1, C.stone); cased(t, f, [c[0]], 0.95, [[1.65, 4.05]]); leafDoor(t, f, c[0], 0.95, [1.65, 3.45], C.door, 0.22); for (let k = 0; k < 7; k++) slab(t, f.f, c[0], k * 0.23, 1.3, 0.23, 0.4 + (6 - k) * 0.24, C.hard, 0); slab(t, f.f, 2.72, 3.1, 0.22, 0.5, 0.26, C.iron, 0.08); anchors(t, f, [0.15, 1.42, 2.72, L - 0.12].flatMap(s => [6.4, 9.1, 11.75].map((v): P2 => [s, g.y(v)])), C.iron);
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
