import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {lumps, stoop, urn} from './canal-front-kit';
import {volute} from './canal-gables';
import {anchors, archMouth, canalRow, photoGrid, sweptEdge, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-403-409-footprints.json';

/**
 * Keizersgracht 403 to 409, seen from the canal left to right: a white warehouse with five arched hoist doors under a steep pointed gable, a brown
 * warehouse with sandstone bands under a deep white lijst, a brown bell-sided gable that carries a heavy white cornice, and a sandstone front under a
 * low pediment. Places and heights off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_000147 to 000150), each front brought to the
 * pavement on the sills of the street cars of December 2021 and February 2023; ground floors and stoops off those cars.
 */
const C = {white: 'pink', brown: 'brick', sand: 'bronze', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07};
type P2 = [number, number];
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-256';
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, y - 0.13, w + 0.16, 0.12, 0.12, col, 0); };

export function buildKeizersgracht403409(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 403: the white warehouse
    const g = photoGrid(-0.25, -0.22), c = [1.42, 5.95], m = 3.67, L = 7.29, w = 1.25, foot = g.y(15.75);
    const arch = (a: number, z: number): Win => at(m, 1.4, g.p(a, z), SASH(2, 2, DF), {head: {spring: g.y(z) - 0.6, segmental: true}});
    const side: P2[] = [[3.55, g.y(17.4)], [3.3, g.y(17.5)], [0.95, g.y(22.2)], [0.92, g.y(23.3)]];
    houses.push({k: 3, tag, at: line([-13.16, -25.049], [-13.201, -17.76]), wall: C.white,
      wins: [...cells(c, w, [g.p(7.5, 9.15), g.p(10.8, 12.45), g.p(13.75, 15.05)], SASH(2, 1, DF)), arch(6.7, 9.1), arch(10.2, 12.45), arch(13.3, 15.1), at(2.1, 2.45, [3.75, 5.75], SASH(3, 2, DF)), at(5.35, 2.45, [3.75, 5.75], SASH(3, 2, DF)), at(1.35, 0.95, [0.12, 2.4], SASH(1, 4, {edge: 0.12, bar: 0.1})), at(3.67, 3.15, [0.12, 2.4], SASH(4, 4, {edge: 0.12, bar: 0.12})), at(6.02, 0.95, [0.12, 2.4], SASH(1, 4, {edge: 0.12, bar: 0.1}))],
      shell: {ridge: 21.9, depth: 28}, gable: {axis: m, neckHalf: 0.92, shoulderY: g.y(17.4), footY: foot, clawTopY: g.y(22.2), corniceY: g.y(23.3), corniceH: 0.12, corniceHalf: 1.0, apexY: g.y(24.1), crown: 'segment', step: {swept: true, coping: 0.06, steps: side}},
      extra: (t, f) => {
        archMouth(t, f, m, g.y(16.1), g.y(17.25), 0.7, {ring: C.stone, dark: C.glass}, {band: 0.1, out: 0.08}); slab(t, f.f, m, g.y(16.1), 0.07, 1.8, 0.04, C.dark, 0.05); slab(t, f.f, m, g.y(17.2), 1.36, 0.07, 0.04, C.dark, 0.05); slab(t, f.f, m, g.y(16.0), 1.7, 0.12, 0.14, C.stone, 0);
        for (const s of [1.8, 5.55]) faceWindow(t, f, s, g.y(16.7), 0.5, 0.95, 0, {frame: C.stone, dark: C.glass}); faceWindow(t, f, m, g.y(19.65), 0.7, 1.1, 0, {frame: C.stone, dark: C.glass}); slab(t, f.f, m, g.y(19.75), 0.05, 1.0, 0.04, C.dark, 0.1); faceWindow(t, f, m, g.y(22.0), 0.34, 0.85, 0, {frame: C.stone, dark: C.dark});
        sweptEdge(t, f, m, side.slice(1, 3), C.hard); slab(t, f.f, m, g.y(23.3), 2.08, 0.16, 0.7, C.stone, -0.52); poly(t, f.f, m, g.y(23.46), Array.from({length: 11}, (_, i): P2 => [1.04 * Math.cos(Math.PI * i / 10), 0.5 * Math.sin(Math.PI * i / 10)]), 0.62, C.stone, -0.5); drawHoistBeam(t, f, m, g.y(23.05), {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.05, hook: {}});
        for (const s of [0.18, L - 0.18]) { slab(t, f.f, s, g.y(16.3), 0.34, 1.35, 0.55, C.stone, -0.47); lumps(t, f.f, s, g.y(17.65), -0.19, [[0, 0, 0.17, 1, 1, 1.4]], C.stone, 8); }
        for (const s of c) for (const y of [7.5, 10.8, 13.75]) slab(t, f.f, s, g.y(y) - 0.15, 1.45, 0.14, 0.14, C.stone, 0); for (const y of [6.7, 10.2, 13.3]) slab(t, f.f, m, g.y(y) - 0.13, 1.66, 0.12, 0.14, C.stone, 0); windowRail(t, f, m, 1.5, g.y(6.7) + 0.05, 0.95, C.iron); windowRail(t, f, m, 1.5, g.y(10.2) + 0.05, 0.75, C.iron);
        longBand(t, f, 0.6, L - 0.6, 6.2, 6.32, 0.1, C.stone); longBand(t, f, 0.5, L - 0.5, 6.32, 6.42, 0.2, C.stone); for (const e of [-1, 1] as const) volute(t, f.f, m + e * 3.25, 6.55, 0.24, e, C.stone, {out: 0.05, d: 0.14, back: 0.05}); for (const s of [2.1, 5.35]) slab(t, f.f, s, 3.6, 2.65, 0.12, 0.14, C.stone, 0); longBand(t, f, 0.75, L - 0.68, 2.44, 2.55, 0.16, C.dark);
        anchors(t, f, [[0.5, g.y(16.0)], [2.55, g.y(13.0)], [4.8, g.y(13.0)], [L - 0.45, g.y(16.2)], [2.55, g.y(16.1)], [4.8, g.y(16.1)], [0.4, g.y(13.0)], [L - 0.4, g.y(13.3)]], C.iron);
      }});
  }
  { // ---- 405: brown brick, sandstone bands, small deep-set warehouse lights beside two open hoist bays
    const g = photoGrid(0, -0.22), c = [1.65, 3.95, 6.28], L = 7.53, w = 1.34, m = 3.95, y: [number, number, number] = [g.y(16.55), g.y(17.8), g.y(18.4)];
    houses.push({k: 2, tag, at: line([-13.201, -17.76], [-11.881, -10.345]), wall: C.brown,
      wins: [...cells(c, w, [g.p(4.15, 6.45)], SASH(1, 2, {edge: 0.09})), ...cells(c, w, [g.p(7.55, 9.9)], SASH(4, 4, {edge: 0.07, bar: 0.03})), ...cells([1.5, 6.2], 0.78, [g.p(11.6, 12.85), g.p(14.35, 15.45)], SASH(1, 1, {...DF, depth: 0.3})), ...cells([m], 1.55, [g.p(10.65, 12.9), g.p(13.5, 15.7)], SASH(2, 2, {...DF, depth: 0.3})), at(1.7, 0.98, [0.2, 2.8], DOOR(2.2)), at(3.95, 1.95, [0.45, 2.8], SASH(4, 2, {...DF, bar: 0.05})), at(6.28, 1.25, [1.05, 2.8], SASH(1, 2, {edge: 0.09}))],
      shell: {ridge: 18.9, eaves: y[2] - 0.05, run: 2.2, depth: 21}, cornice: {y, proj: 0.55, consoles: [0.3, 0.62, L - 0.62, L - 0.3]},
      extra: (t, f) => {
        for (const [a, z] of [[4.0, 4.0], [7.4, 7.4], [6.5, 6.5], [10.05, 10.05]]) for (const [p, q] of [[0, c[0] - 0.85], [c[0] + 0.85, c[1] - 0.85], [c[1] + 0.85, c[2] - 0.85], [c[2] + 0.85, L]]) longBand(t, f, p, q, g.y(a) - 0.1, g.y(z) + 0.1, 0.05, C.stone);
        for (const s of c) for (const h of [6.48, 9.93]) for (const q of [-0.72, 0, 0.72]) slab(t, f.f, s + q, g.y(h), 0.17, 0.3, 0.06, C.stone, 0); sills(t, f, c, w, [g.y(4.15), g.y(7.55)], C.hard); sills(t, f, [1.5, 6.2], 0.78, [g.y(11.6), g.y(14.35)], C.hard);
        for (const a of [10.42, 13.15]) slab(t, f.f, m, g.y(a), 1.62, 0.22, 0.16, C.stone, 0); slab(t, f.f, m, g.y(15.76), 1.6, 0.75, 0.05, C.stone, 0); for (const a of [10.65, 13.5]) windowRail(t, f, m, 1.55, g.y(a) + 0.05, 0.85, C.iron);
        drawHoistBeam(t, f, m, g.y(18.5), {c: C.stone, hookC: C.dark, reach: 1.1, out: 0.1, hook: {}}); slab(t, f.f, m, g.y(18.4), 0.34, 0.75, 1.0, C.stone, -0.9);
        longBand(t, f, 0, L, 3.55, 3.8, 0.12, C.hard); for (const [s, l] of [[1.6, 1.5], [3.95, 2.35], [6.28, 1.6]]) slab(t, f.f, s, 2.86, l, 0.18, 0.08, C.dark, 0); longBand(t, f, 2.25, 2.95, 0.05, 0.35, 0.06, C.hard); sills(t, f, [6.28], 1.25, [1.05], C.hard); slab(t, f.f, 2.6, 2.2, 0.18, 0.32, 0.2, C.iron, 0.02);
      }});
  }
  { // ---- 407: broad white window frames between brick strips, swept white sides under a cornice as wide as the neck is narrow
    const g = photoGrid(0, 0.6), c = [1.6, 3.92, 6.24], m = 3.87, L = 7.53, w = 1.62, B = {edge: 0.17}, D = 1.42, foot = g.y(13.75), Y = g.y(16.45);
    const side: P2[] = [[2.8, g.y(13.92)], [2.42, g.y(14.05)], [2.02, g.y(14.5)], [1.72, g.y(15.1)], [1.57, g.y(15.8)], [1.53, Y]];
    houses.push({k: 1, tag, at: line([-11.881, -10.345], [-10.008, -3.046]), wall: C.brown, pui: [1.75, C.hard],
      wins: [...cells(c.slice(1), w, [[2.02, 5.9]], SASH(2, 3, B)), ...cells(c, w, [g.p(5.9, 8.35)], SASH(2, 3, B)), ...cells(c, w, [g.p(9.2, 11.15), g.p(11.85, 13.6)], SASH(2, 2, B)), at(D, 1.14, [1.5, 4.0], DOOR()), at(D, 1.14, [4.15, 5.65], SASH(1, 1, {edge: 0.08})), at(D, 1.2, [0.12, 1.12], SASH(4, 1, DF)), ...cells(c.slice(1), 1.2, [[0.3, 1.45]], SASH(5, 1, DF))],
      shell: {ridge: 18.3, depth: 14}, gable: {axis: m, neckHalf: 1.53, shoulderY: g.y(13.9), footY: foot, clawTopY: Y - 0.4, corniceY: Y, corniceH: 0.12, corniceHalf: 1.7, apexY: g.y(18.7), crown: 'segment', step: {swept: true, coping: 0.05, steps: [[3.74, g.y(13.9)], ...side]}},
      extra: (t, f) => {
        sweptEdge(t, f, m, [[3.72, g.y(13.9)], ...side], C.stone); faceWindow(t, f, c[1] - 0.05, g.y(14.25), 1.5, 1.2, 0, {frame: C.stone, dark: C.glass}); for (const e of [-1, 1]) slab(t, f.f, c[1] - 0.05 + e * 0.68, g.y(14.33), 0.14, 1.2, 0.05, C.stone, 0.1); slab(t, f.f, c[1] - 0.05, g.y(14.33), 0.06, 1.2, 0.04, C.stone, 0.1); slab(t, f.f, c[1] - 0.05, g.y(14.9), 1.24, 0.05, 0.04, C.stone, 0.1);
        for (const [y, h, half, out] of [[0, 0.2, 1.7, 0.14], [0.2, 0.2, 1.74, 0.2], [0.4, 0.14, 1.82, 0.28], [0.54, 0.62, 1.62, 0.12], [1.16, 0.12, 1.72, 0.2], [1.46, 0.14, 2.1, 0.5], [1.6, 0.32, 2.4, 0.72], [1.92, 0.24, 2.55, 0.86]]) slab(t, f.f, m, Y + y, 2 * half, h, 0.52 + out, C.stone, -0.52); slab(t, f.f, m, Y + 1.28, 3.6, 0.18, 0.76, C.stone, -0.52); for (let k = 0; k < 17; k++) slab(t, f.f, m - 1.76 + 0.22 * k, Y + 1.28, 0.12, 0.17, 0.1, C.stone, 0.24);
        for (const s of [0.32, L - 0.32]) { slab(t, f.f, s, g.y(13.9), 0.42, 0.28, 0.46, C.stone, -0.42); urn(t, f.f, s, g.y(14.18), 0.72, C.stone, -0.2); } slab(t, f.f, m, g.y(16.0), 0.42, 0.55, 0.5, C.stone, 0.02); drawHoistBeam(t, f, m, g.y(16.1), {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.05, hook: {}});
        for (const s of [2.76, 5.08]) slab(t, f.f, s, 1.75, 0.42, Y - 1.8, 0.06, C.brown, 0); longBand(t, f, 2.7, L, 1.7, 1.86, 0.1, C.hard);
        for (const e of [-1, 1]) slab(t, f.f, D + e * 0.82, 1.4, 0.46, 4.5, 0.16, C.stone, 0); slab(t, f.f, D, 5.9, 2.12, 0.22, 0.2, C.stone, 0); slab(t, f.f, D, 6.12, 2.3, 0.12, 0.36, C.stone, 0); slab(t, f.f, D, 6.24, 2.5, 0.14, 0.48, C.stone, 0); slab(t, f.f, D, 4.02, 1.16, 0.12, 0.08, C.stone, 0);
        stoop(t, f.f, {t0: 0.06, t1: 2.5, top: 1.4, depth: 1.4, flights: [{t: 2.5, dir: 1, n: 7}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 409: weathered sandstone, a carved crest over the door, a low pediment before a tiled roof with two dormers
    const g = photoGrid(0, 0.75), c = [1.52, 3.78, 6.05, 8.3], L = 9.53, w = 1.44, D = c[1], y: [number, number, number] = [g.y(13.4), g.y(14.2), g.y(14.75)], S = (r: number) => SASH(2, r, {edge: 0.1, bar: 0.06}), M = 4.95;
    houses.push({k: 0, tag, at: line([-10.008, -3.046], [-7.638, 6.19]), wall: C.sand, pui: [1.95, C.hard],
      wins: [...cells([c[0], c[2], c[3]], w, [[2.3, 5.25]], S(3)), ...cells(c, w, [g.p(5.4, 7.5)], S(3)), ...cells(c, w, [g.p(8.5, 10.3), g.p(11.2, 12.75)], S(2)), at(D, 1.4, [1.5, 4.2], DOOR()), at(D, 1.4, [4.32, 5.1], SASH(1, 1, {edge: 0.08}), {head: {spring: 4.75, segmental: true}}), ...cells([c[0], c[2], c[3]], 1.36, [[0.25, 1.45]], SASH(7, 1, DF)), at(D - 0.25, 1.3, [0.15, 1.2], SASH(5, 4, {frame: C.dark, edge: 0.06, bar: 0.02}))],
      shell: {ridge: 17.4, eaves: y[2] - 0.05, run: 2.6, depth: 16}, cornice: {y, proj: 0.55},
      extra: (t, f) => {
        const half = 3.15, rise = 1.42; poly(t, f.f, M, y[2], [[half, 0], [0, rise], [-half, 0]], 0.5, C.stone, -0.3); for (const e of [-1, 1]) { const q: P2[] = [[e * (half + 0.12), 0.04], [0, rise + 0.08], [0, rise + 0.26], [e * (half + 0.42), 0.04]]; poly(t, f.f, M, y[2], e > 0 ? q.reverse() : q, 0.82, C.stone, -0.3); }
        lumps(t, f.f, M, y[2] + 0.45, 0.2, [[0, 0.1, 0.3, 1, 1, 0.4], [-0.5, 0, 0.22, 1.7, 0.8, 0.4], [0.5, 0, 0.22, 1.7, 0.8, 0.4], [-1.1, -0.1, 0.16, 2.2, 0.7, 0.4], [1.1, -0.1, 0.16, 2.2, 0.7, 0.4]], C.stone);
        for (const s of [1.4, 8.35]) { slab(t, f.f, s, y[2], 1.2, 1.15, 1.6, C.stone, -1.7); archMouth(t, f, s, y[2] + 0.12, y[2] + 0.65, 0.4, {ring: C.stone, dark: C.glass}, {band: 0.1, out: -0.02}); slab(t, f.f, s, y[2] + 1.15, 1.36, 0.12, 1.8, C.stone, -1.75); }
        for (const s of c) for (const [a, z] of [[7.62, 8.36], [10.42, 11.06]]) slab(t, f.f, s, g.y(a), 1.5, z - a, 0.05, C.hard, 0); sills(t, f, c, w, [g.y(5.4), g.y(8.5), g.y(11.2)], C.hard); sills(t, f, [c[0], c[2], c[3]], w, [2.3], C.hard); longBand(t, f, 0, 2.7, 1.88, 2.06, 0.12, C.hard); longBand(t, f, 4.85, L, 1.88, 2.06, 0.12, C.hard); for (const s of [0.2, 2.65, 4.93, 7.18, L - 0.2]) slab(t, f.f, s, 2.06, 0.3, y[0] - 2.06, 0.05, C.sand, 0);
        for (const e of [-1, 1]) slab(t, f.f, D + e * 0.82, 1.5, 0.22, 3.75, 0.14, C.hard, 0); const arc: P2[] = [[1.0, 0], [1.02, 0.16], [0.7, 0.24], [0.45, 0.5], [0.2, 0.72], [0, 0.78], [-0.2, 0.72], [-0.45, 0.5], [-0.7, 0.24], [-1.02, 0.16], [-1.0, 0]]; poly(t, f.f, D, 5.25, arc, 0.3, C.hard, 0); slab(t, f.f, D, 5.17, 2.2, 0.1, 0.42, C.hard, 0); lumps(t, f.f, D, 5.5, 0.3, [[0, 0.1, 0.2, 1, 1.1, 0.6], [-0.35, 0, 0.13, 1.5, 1, 0.5], [0.35, 0, 0.13, 1.5, 1, 0.5]], C.hard); ringSlab(t, f.f, D, 4.68, 0.16, 0.24, 0.1, C.stone, -0.1, 12);
        stoop(t, f.f, {t0: 2.3, t1: 4.9, top: 1.4, depth: 1.4, flights: [{t: 4.9, dir: 1, n: 7}], stone: C.hard, rail: C.iron});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
