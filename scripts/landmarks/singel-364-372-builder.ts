import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {garland} from './canal-gables';
import {lumps} from './canal-front-kit';
import {anchors, canalRow, clawLeaves, dome, doorSteps, leafDoor, plainFronts, photoGrid, puiPosts, rowParts, sweptEdge, weldCorners, windowRail, type CanalHouse, type HouseGable, type RowSource} from './canal-house';
import source from './singel-364-372-footprints.json';

/**
 * Singel 364 to 372, five tall fronts south of the Raamsteeg. 372 brown under a bracketed lijst with a pointed dormer; 370 a black neck gable with hollow
 * leafy sides, garlands and a lit corner in each wing; 368 and 366 brown over high white wooden puis of two storeys, 366 with three low windows in its
 * frieze, a doorway between them; 364 the highest: a brown neck gable, figures lying on its shoulders, under a round head. Heights and places off the boat of 22
 * January 2021 (TMX7316010203-001975_pano_0000_001398 and _001400), raised 0.55 m to the pavement; ground floors off the street cars of 2016 to 2023.
 */
const C = {brown: 'greyBrick', black: 'bronze', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, S = {edge: 0.12, bar: 0.05};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w04-97', welded = weldCorners(source as unknown as RowSource, 0.13), g = photoGrid(0, 0.55);
const front = (k: number, sign: -1 | 1) => welded.nativeRings[k].filter(p => p[0] > 10).reduce((q, p) => sign * p[1] > sign * q[1] ? p : q) as P2;
const AT = welded.nativeRings.map((_, k) => line(front(k, 1), front(k, -1)));
const raw = plainFronts(welded, AT.map((F, k) => ({k, at: F})));

export function buildSingel364372(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill, cap, cased, doorcase} = rowParts(g.y, C);
  { // ---- 372
    const F = AT[0], L = F.L, c = [1.1, 3.0, 4.95], w = 1.36, m = 3.0, y: [number, number, number] = [g.y(13.95), g.y(14.85), g.y(15.2)], A = y[2];
    houses.push({k: 0, tag, at: F, wall: C.brown, pui: [2.6, C.stone],
      wins: [at(c[0], 1.1, [2.1, 4.5], DOOR()), at(c[0], 1.1, [4.65, 5.55], SASH(1, 1, S)), ...cells(c.slice(1), w, [g.p(2.25, 4.95)], SASH(1, 1, {...S, bars: [1.85]})), ...cells(c, w, [g.p(6.05, 8.45)], SASH(2, 1, {...S, bars: [1.65]})), ...cells(c, w, [g.p(9.3, 11.15)], SASH(2, 1, S)), ...cells([c[0], c[2]], w, [g.p(12.3, 13.5)], SASH(2, 1, S)), at(m, w, g.p(11.95, 13.55), SASH(2, 1, {...S, bars: [1.4]})), ...cells(c.slice(1), 1.3, [[0.6, 2.0]], SASH(2, 1, DF))],
      shell: {ridge: A + 1.7, eaves: A - 0.05, run: 3, depth: 11}, cornice: {y, proj: 0.65, consoles: [0.25, 2.05, 3.98, L - 0.25]},
      extra: (t, f) => {
        for (const s of [0.25, 2.05, 3.98, L - 0.25]) lumps(t, f.f, s, g.y(14.15), 0.08, [[0, 0, 0.15, 0.8, 1.5, 0.8]], C.stone); slab(t, f.f, m, A, 1.25, 1.1, 1.8, C.stone, -1.85); poly(t, f.f, m, A + 1.1, [[0.85, 0], [0.85, 0.1], [0, 0.75], [-0.85, 0.1], [-0.85, 0]], 1.95, C.stone, -1.88); slab(t, f.f, m, A + 0.12, 0.85, 0.92, 0.05, C.glass, -0.05); slab(t, f.f, m, A + 0.12, 0.05, 0.92, 0.04, C.stone, 0); slab(t, f.f, m, A + 1.35, 0.16, 0.18, 1.1, C.stone, 0); for (const e of [-1, 1]) { const q: P2[] = [[e * 0.62, 0], [e * 1.05, 0], [e * 0.85, 0.35], [e * 0.62, 0.95]]; poly(t, f.f, m, A, e > 0 ? q : q.reverse(), 0.16, C.stone, -0.25); }
        sill(t, f, c, w, [6.05, 9.3]); sill(t, f, [c[0], c[2]], w, [12.3]); sill(t, f, [m], w, [11.95]); for (const s of c) windowRail(t, f, s, w, g.y(9.4), 0.35, C.iron, {out: 0.05, bars: 3}); cap(t, f, 2.0, L, 2.45); cased(t, f, [c[0]], 1.1, [[2.1, 5.55]]); slab(t, f.f, c[0], 5.55, 1.5, 0.14, 0.08, C.stone, 0); leafDoor(t, f, c[0], 1.1, [2.1, 4.5], C.door, 0.22); doorSteps(t, f, c[0], 1.3, 2.05, 1, C); for (const s of c.slice(1)) windowRail(t, f, s, 1.35, 0.6, 1.35, C.iron, {out: 0.06, bars: 8}); anchors(t, f, [0.2, 2.05, 3.98, L - 0.2].flatMap(s => [8.85, 11.6].map((v): P2 => [s, g.y(v)])), C.iron);
      }});
  }
  { // ---- 370: leafy hollow sides, lit corners
    const F = AT[1], L = F.L, m = 3.12, c = [1.08, m, 5.15], w = 1.4, side: P2[] = [[2.95, g.y(13.0)], [2.35, g.y(13.15)], [1.85, g.y(13.75)], [1.5, g.y(14.6)], [1.32, g.y(15.6)], [1.27, g.y(17.0)]];
    const gable: HouseGable = {axis: m, neckHalf: 1.27, shoulderY: g.y(13.0), footY: g.y(12.2), clawTopY: g.y(16.8), corniceY: g.y(17.0), corniceH: 0.1, corniceHalf: 1.5, apexY: g.y(17.6), crown: 'segment', step: {swept: true, coping: 0.1, steps: side, lights: [{s: m, w: 1.6, y: g.p(12.35, 13.75)}, {s: m, w: 0.98, y: g.p(14.5, 15.7)}]}};
    houses.push({k: 1, tag, at: F, wall: C.black, pui: [2.35, C.stone],
      wins: [...cells(c.slice(1), w, [g.p(1.9, 4.95)], SASH(3, 3, S)), ...cells(c, w, [g.p(6.0, 8.6)], SASH(3, 1, {...S, bars: [1.75]})), ...cells([c[0], c[2]], 0.98, [g.p(9.7, 11.2)], SASH(3, 3, S)), at(m, 1.62, g.p(9.15, 11.2), SASH(4, 4, S)), at(c[0], 0.95, [1.75, 5.4], DOOR()), at(3.1, 0.9, [0.95, 1.4], SASH(2, 1, DF)), at(4.7, 1.2, [0.25, 1.95], SASH(3, 1, S))],
      shell: {ridge: g.y(16.6), depth: 11.2}, gable,
      extra: (t, f) => {
        sweptEdge(t, f, m, side, C.stone); clawLeaves(t, f, gable, 9, C.stone); slab(t, f.f, m, g.y(17.05), 2.85, 0.26, 0.6, C.stone, -0.44); slab(t, f.f, m, g.y(17.31), 3.15, 0.26, 0.82, C.stone, -0.46); for (const e of [-1, 1]) { garland(t, f.f, m + e * 1.0, g.y(16.5), 1.7, 0.24, C.stone, 0.02); lumps(t, f.f, m + e * 0.55, g.y(16.35), 0.03, [[-0.25, 0.1, 0.12, 1.2, 0.7, 0.6], [0, 0, 0.13, 1.2, 0.8, 0.6], [0.25, 0.1, 0.12, 1.2, 0.7, 0.6]], C.stone); lumps(t, f.f, m + e * 2.75, g.y(13.2), -0.1, [[0, 0, 0.2, 1.4, 0.9, 0.8]], C.stone); }
        lumps(t, f.f, m, g.y(16.35), 0.03, [[0, 0, 0.2, 0.9, 1.3, 0.6]], C.stone); drawHoistBeam(t, f, m, g.y(16.65), {c: C.stone, hookC: C.dark, hook: {}});
        for (const [y0, h, w0, cols, rows] of [[12.43, 1.24, 1.42, 4, 3], [14.58, 1.04, 0.8, 2, 2]]) { slab(t, f.f, m, g.y(y0), w0, h, 0.04, C.glass, 0.11); for (let k = 1; k < cols; k++) slab(t, f.f, m - w0 / 2 + w0 * k / cols, g.y(y0), 0.045, h, 0.04, C.stone, 0.15); for (let k = 1; k < rows; k++) slab(t, f.f, m, g.y(y0) + h * k / rows, w0, 0.045, 0.045, C.stone, 0.15); }
        // the lit corner under either wing, cut off by the gable's hollow side
        for (const e of [-1, 1]) { const o: P2[] = [[e * 1.05, 0], [e * 2.2, 0], [e * 1.62, 0.32], [e * 1.28, 0.8], [e * 1.05, 1.2]], n: P2[] = [[e * 1.14, 0.08], [e * 1.85, 0.08], [e * 1.52, 0.3], [e * 1.2, 0.76], [e * 1.14, 0.86]]; poly(t, f.f, m, g.y(12.45), e > 0 ? o : o.reverse(), 0.07, C.stone, 0); poly(t, f.f, m, g.y(12.45), e > 0 ? n : n.reverse(), 0.04, C.dark, 0.07); }
        slab(t, f.f, m, g.y(11.42), 0.85, 0.62, 0.07, C.stone, 0); lumps(t, f.f, m, g.y(11.73), 0.07, [[0, 0, 0.16, 1, 1, 0.4]], C.iron);
        sill(t, f, c, w, [6.0]); sill(t, f, [c[0], c[2]], 0.98, [9.7]); sill(t, f, [m], 1.62, [9.15, 12.35]); sill(t, f, c.slice(1), w, [1.9]); cap(t, f, 2.1, L, 2.15); doorcase(t, f, c[0], 0.95, 1.75, 4.2, 5.55, 1); for (const e of [-1, 1]) slab(t, f.f, c[0] + e * 0.24, 4.55, 0.05, 0.8, 0.035, C.stone, -0.1); for (const v of [4.7, 5.15]) slab(t, f.f, c[0], v, 0.8, 0.05, 0.035, C.stone, -0.1);
      }});
  }
  { // ---- 368: the white pui with the oval light
    const F = AT[2], L = F.L, c = [1.52, 3.78], w = 1.36, y: [number, number, number] = [g.y(13.6), g.y(14.6), g.y(14.95)], T = g.y(6.05), d = 3.85;
    houses.push({k: 2, tag, at: F, wall: C.brown, pui: [T, C.stone],
      wins: [...cells([0.82, 2.18], 1.18, [g.p(1.85, 3.75), g.p(4.1, 5.7)], SASH(1, 1, {...DF, bars: [1.25]})), at(d, 1.64, [1.85, 3.95], DOOR()), at(d, 1.64, [4.1, 6.25], SASH(1, 1, DF)), ...cells(c, w, [g.p(6.5, 8.6)], SASH(2, 2, S)), ...cells(c, w, [g.p(9.5, 11.1)], SASH(1, 1, {...S, bars: [0.95]})), ...cells(c, w, [g.p(11.8, 13.1)], SASH(1, 1, {...S, bars: [0.8]})), at(1.2, 1.76, [0.1, 2.1], DOOR())],
      shell: {ridge: g.y(15.3), eaves: y[2] - 0.05, run: 1.8, depth: 10.8}, cornice: {y, proj: 0.6, consoles: [1.6, 3.7]},
      extra: (t, f) => {
        puiPosts(t, f, [[0.12, 0.2], [1.5, 0.16], [2.9, 0.22], [L - 0.2, 0.36]], 2.3, T - 0.15, C.stone, 0.18); longBand(t, f, 0, L, T - 0.2, T + 0.02, 0.24, C.stone); longBand(t, f, 0, L, T + 0.02, T + 0.18, 0.42, C.stone); longBand(t, f, 0.2, 2.8, g.y(3.82), g.y(4.02), 0.1, C.stone); longBand(t, f, 0, 2.95, 2.18, 2.36, 0.14, C.hard);
        ringSlab(t, f.f, d, 5.17, 0.62, 0.69, 0.035, C.iron, -0.1, 18); for (const a of [0, 1, 2, 3]) poly(t, f.f, d, 5.17, [[Math.cos(a * Math.PI / 2 + 0.04) * 0.16, Math.sin(a * Math.PI / 2 + 0.04) * 0.16], [Math.cos(a * Math.PI / 2 + 0.02) * 0.64, Math.sin(a * Math.PI / 2 + 0.02) * 0.64], [Math.cos(a * Math.PI / 2 + 0.08) * 0.64, Math.sin(a * Math.PI / 2 + 0.08) * 0.64], [Math.cos(a * Math.PI / 2 + 0.3) * 0.16, Math.sin(a * Math.PI / 2 + 0.3) * 0.16]], 0.03, C.iron, -0.1); ringSlab(t, f.f, d, 5.17, 0.13, 0.19, 0.035, C.iron, -0.1, 12);
        for (const e of [-1, 1]) leafDoor(t, f, d + e * 0.42, 0.8, [1.85, 3.95], C.door, 0.2); for (const s of [0.75, 1.65]) leafDoor(t, f, s, 0.86, [0.1, 2.1], C.door, 0.2); for (let k = 0; k < 8; k++) slab(t, f.f, d, k * 0.225, 1.95, 0.225, 0.4 + (7 - k) * 0.24, C.hard, 0); for (const e of [-1, 1]) for (let k = 0; k < 5; k++) { slab(t, f.f, d + e * 0.95, 0.225 * (8 - k * 1.7), 0.04, 0.9, 0.04, C.iron, 0.35 + k * 0.42); if (k < 4) slab(t, f.f, d + e * 0.95, 0.225 * (8 - k * 1.7) + 0.66, 0.04, 0.05, 0.46, C.iron, 0.35 + k * 0.42); } sill(t, f, c, w, [6.5, 9.5, 11.8]); anchors(t, f, [0.3, 2.65, L - 0.3].flatMap(s => [9.0, 11.45].map((v): P2 => [s, g.y(v)])), C.iron);
        // the doorway in the slot before 366, closed by the same white pui
        const W = 1.13; slab(t, f.f, L + W / 2, 0, W + 0.1, T, 0.3, C.stone, -0.32); slab(t, f.f, L + W / 2, 1.2, 0.72, 2.75, 0.04, C.dark, -0.02); slab(t, f.f, L + W / 2, 4.1, 0.72, 1.55, 0.05, C.glass, -0.02); leafDoor(t, f, L + W / 2, 0.72, [1.2, 3.95], C.door, 0.02); longBand(t, f, L, L + W, T - 0.2, T + 0.05, 0.2, C.stone);
      }});
  }
  { // ---- 366: two storeys of white pui, low windows in the frieze
    const F = AT[3], L = F.L, c = [0.98, 2.5, 4.0], w = 1.08, y: [number, number, number] = [g.y(13.95), g.y(15.45), g.y(16.0)], T = g.y(5.75), d = 4.2;
    houses.push({k: 3, tag, at: F, wall: C.brown, pui: [T, C.stone],
      wins: [at(1.08, 1.34, g.p(1.5, 3.35), SASH(1, 1, {...DF, bars: [1.3]})), at(2.62, 1.34, g.p(1.5, 3.35), SASH(4, 1, {...DF, bars: [1.3], bar: 0.03})), ...cells([1.08, 2.62], 1.34, [g.p(4.0, 5.4)], SASH(2, 1, DF)), at(d, 0.8, [1.75, 3.7], DOOR()), at(d, 0.8, g.p(3.4, 5.4), SASH(1, 1, {...DF, bars: [1.55]})), ...cells(c, w, [g.p(6.25, 8.3)], SASH(1, 1, {...S, bars: [1.3]})), ...cells(c, w, [g.p(9.0, 11.0)], SASH(1, 1, {...S, bars: [1.4]})), ...cells(c, w, [g.p(11.75, 13.2)], SASH(1, 1, {...S, bars: [0.95]})), at(1.9, 1.7, [0.1, 1.75], SASH(4, 1, DF))],
      shell: {ridge: g.y(17.1), eaves: y[2] - 0.05, run: 2.4, depth: 11.1}, cornice: {y, proj: 0.65, consoles: [0.2, 1.74, 3.25, L - 0.2]},
      extra: (t, f) => {
        for (const s of c) { slab(t, f.f, s, g.y(14.38), 0.92, 0.42, 0.05, C.glass, 0.06); slab(t, f.f, s, g.y(14.3), 1.08, 0.08, 0.1, C.stone, 0.05); } for (const s of [0.2, L - 0.2]) lumps(t, f.f, s, g.y(14.1), 0.1, [[0, 0, 0.16, 0.8, 1.5, 0.8]], C.stone);
        puiPosts(t, f, [[0.16, 0.26], [1.85, 0.14], [3.5, 0.34], [L - 0.1, 0.2]], 1.95, T - 0.15, C.stone, 0.18); longBand(t, f, 0, L, T - 0.2, T, 0.22, C.stone); for (let k = 0; k < 17; k++) slab(t, f.f, 0.15 + k * (L - 0.3) / 16, T, 0.14, 0.12, 0.3, C.stone, 0); longBand(t, f, 0, L, T + 0.12, T + 0.26, 0.44, C.stone); longBand(t, f, 0.3, 3.35, g.y(3.42), g.y(3.92), 0.06, C.stone); longBand(t, f, 0, 3.7, 1.85, 1.98, 0.12, C.stone);
        slab(t, f.f, d, g.y(3.32), 0.95, 0.1, 0.45, C.hard, 0); windowRail(t, f, d, 0.95, g.y(3.45), 0.8, C.iron, {out: 0.42, bars: 7}); leafDoor(t, f, d, 0.8, [1.75, 3.7], C.door, 0.22); for (let k = 0; k < 8; k++) slab(t, f.f, d, k * 0.21, 1.1, 0.21, 0.35 + (7 - k) * 0.22, C.hard, 0); sill(t, f, c, w, [6.25, 9.0, 11.75]);
      }});
  }
  { // ---- 364: figures on the shoulders, a round head
    const F = AT[4], L = F.L, m = 3.52, c = [1.4, m, 5.72], w = 1.44, side: P2[] = [[1.42, g.y(15.2)], [1.38, g.y(16.5)], [1.36, g.y(19.0)]];
    houses.push({k: 4, tag, at: F, wall: C.brown, pui: [2.6, C.stone],
      wins: [...cells(c.slice(1), w, [g.p(2.2, 5.15)], SASH(2, 1, {...S, bars: [2.0]})), ...cells(c, w, [g.p(6.4, 9.0)], SASH(2, 1, {...S, bars: [1.75]})), ...cells(c, w, [g.p(9.6, 11.55)], SASH(2, 1, {...S, bars: [1.25]})), ...cells([c[0], c[2]], w, [g.p(12.85, 13.95)], SASH(2, 1, S)), at(m, 1.42, g.p(12.4, 13.95), SASH(2, 1, {...S, bars: [1.0]})), ...cells([0.92, 1.88], 0.86, [[1.85, 4.55]], DOOR()), at(1.0, 1.3, [0.5, 1.45], SASH(3, 1, S)), at(5.72, 1.35, [0.15, 2.0], DOOR())],
      shell: {ridge: g.y(18.8), depth: 11.3},
      gable: {axis: m, neckHalf: 1.36, shoulderY: g.y(15.2), footY: g.y(14.55), clawTopY: g.y(18.9), corniceY: g.y(19.0), corniceH: 0.1, corniceHalf: 1.6, apexY: g.y(20.3), crown: 'segment', step: {swept: true, coping: 0.1, steps: side, lights: [{s: m, w: 1.42, y: g.p(14.75, 16.3)}]}},
      extra: (t, f) => {
        // the figures: a body lying against the neck, head, arm and knee, over a carved foot
        for (const e of [-1, 1]) {
          const q: P2[] = [[e * 1.4, 0], [e * 3.42, 0], [e * 3.42, 0.22], [e * 2.8, 0.34], [e * 2.1, 0.5], [e * 1.8, 1.0], [e * 1.62, 1.9], [e * 1.55, 3.2], [e * 1.38, 3.2]]; poly(t, f.f, m, g.y(15.18), e > 0 ? q : q.reverse(), 0.46, C.stone, -0.42);
          lumps(t, f.f, m + e * 2.5, g.y(15.7), -0.08, [[0, 0.1, 0.32, 1.7, 0.8, 0.9], [e * 0.55, 0.05, 0.22, 1.5, 0.8, 0.9], [-e * 0.42, 0.42, 0.2, 1, 1.4, 0.9], [-e * 0.42, 0.78, 0.15, 1, 1.15, 1], [e * 0.2, 0.38, 0.13, 1.7, 0.8, 0.9], [e * 0.85, 0.1, 0.15, 1.3, 1, 0.9]], C.stone);
          for (let k = 0; k < 6; k++) lumps(t, f.f, m + e * (1.6 + (5 - k) * 0.045), g.y(16.2 + k * 0.45), 0, [[0, 0, 0.13, 1, 1.3, 0.8]], C.stone);
        }
        slab(t, f.f, m, g.y(19.05), 3.05, 0.2, 0.62, C.stone, -0.44); slab(t, f.f, m, g.y(19.25), 3.35, 0.16, 0.84, C.stone, -0.46); poly(t, f.f, m, g.y(19.41), dome(1.3, 0.78), 0.5, C.stone, -0.44); poly(t, f.f, m, g.y(19.41), [...dome(1.46, 0.94), ...dome(1.22, 0.72).reverse()], 0.82, C.stone, -0.46); lumps(t, f.f, m, g.y(19.75), 0.06, [[0, 0, 0.2, 1.6, 0.9, 0.5]], C.stone);
        lumps(t, f.f, m, g.y(18.45), 0.03, [[0, 0, 0.2, 0.9, 1.5, 0.6]], C.stone); drawHoistBeam(t, f, m, g.y(18.75), {c: C.stone, hookC: C.dark, hook: {}}); slab(t, f.f, m, g.y(14.85), 1.24, 1.36, 0.04, C.glass, 0.11); slab(t, f.f, m, g.y(14.85), 0.1, 1.36, 0.04, C.stone, 0.15); slab(t, f.f, m, g.y(15.75), 1.24, 0.06, 0.04, C.stone, 0.15);
        for (const e of [-1, 1]) slab(t, f.f, m + e * 0.95, g.y(12.5), 0.4, 1.4, 0.05, C.door, 0.01); sill(t, f, c, w, [6.4, 9.6]); sill(t, f, [c[0], c[2]], w, [12.85]); sill(t, f, [m], 1.42, [12.4, 14.75]); cap(t, f, 2.7, L, 2.45);
        for (const s of [0.28, 2.52]) { slab(t, f.f, s, 1.8, 0.36, 4.1, 0.16, C.stone, 0); lumps(t, f.f, s, 5.7, 0.16, [[0, 0, 0.15, 0.9, 1.2, 0.8]], C.stone); } slab(t, f.f, 1.4, 5.85, 2.7, 0.3, 0.22, C.stone, 0); slab(t, f.f, 1.4, 6.15, 2.8, 0.16, 0.46, C.stone, 0); slab(t, f.f, 1.4, 4.7, 1.88, 1.05, 0.05, C.glass, 0); slab(t, f.f, 1.4, 4.55, 1.88, 0.16, 0.1, C.stone, 0); slab(t, f.f, 1.4, 1.85, 0.1, 3.9, 0.1, C.stone, 0); lumps(t, f.f, 1.4, 5.2, 0.1, [[0, 0.25, 0.14, 1, 1, 0.6], [0, -0.05, 0.16, 0.9, 1.4, 0.6], [0, -0.38, 0.17, 1.2, 0.8, 0.6]], C.stone);
        for (const s of [0.92, 1.88]) leafDoor(t, f, s, 0.86, [1.85, 4.55], C.door, 0.2); doorSteps(t, f, 1.4, 2.0, 1.8, 1, C); for (const e of [-1, 1]) leafDoor(t, f, 5.72 + e * 0.33, 0.66, [0.15, 2.0], C.door, 0.1); anchors(t, f, [0.3, 2.45, 4.6, L - 0.3].flatMap(s => [9.3, 12.0].map((v): P2 => [s, g.y(v)])), C.iron);
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
