import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {lumps, stoop} from './canal-front-kit';
import {anchors, canalRow, photoGrid, sweptEdge, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-551-561-footprints.json';

/**
 * Herengracht 551 to 561, seen from the canal left to right: two tall cornice houses, a brown bell gable, a broad low house under a mansard and
 * the hotel on the corner of the Thorbeckeplein, half white plaster and half brick. Places and heights off one picture of the whole row from
 * over the canal (8 January 2020, TMX7316010203-001543_pano_0000_003273), raised 0.5 m to the pavement; the cornices off the boat of
 * 22 January 2021 (001975, 000602 to 000605), stoops off the street cars, the side on the square off the car of 14 February 2020.
 */
const C = {brown: 'brick', red: 'ochre', plaster: 'pink', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), FD = {frame: C.frame, dark: C.dark}, E = {edge: 0.1}, W = {edge: 0.17};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-193', side = 'w04-87', g = photoGrid(0, 0.5);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col = C.hard) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.16, 0.12, 0.1, col, 0); };
/** the white frame of a stoop door: two posts and a lid */
const doorCase = (t: BuildingTools, f: FR, s: number, w: number, foot: number, top: number) => { for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.28), foot, 0.36, top - foot, 0.14, C.stone, 0); slab(t, f.f, s, top - 0.32, w + 0.2, 0.32, 0.12, C.stone, 0); slab(t, f.f, s, top, w + 1.15, 0.12, 0.26, C.stone, 0); slab(t, f.f, s, top + 0.12, w + 1.35, 0.13, 0.4, C.stone, 0); };
/** a dormer on the slope behind the cornice, its lid flat or pointed */
const dormer = (t: BuildingTools, f: FR, s: number, w: number, y: number, top: number, d: number, point = false) => { slab(t, f.f, s, y, w, top - y, d + 0.05, C.stone, -d); faceWindow(t, f, s, y + 0.1, w - 0.42, top - y - 0.32, 0.05, FD); slab(t, f.f, s, top, w + 0.24, 0.13, d + 0.2, C.stone, -d); if (point) poly(t, f.f, s, top + 0.13, [[w / 2 + 0.1, 0], [0.12, 0.32], [-0.12, 0.32], [-w / 2 - 0.1, 0]], d + 0.1, C.stone, -d); };

export function buildHerengracht551561(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 551: five floors of small windows, a high white lijst with lying lights, its middle bay carved and hanging lower
    const c = [1.12, 3.62, 6.1], m = 3.62, L = 7.43, w = 1.34;
    houses.push({k: 4, tag, at: line([-32.55, -4.69], [-25.34, -2.91]), wall: C.brown, pui: [g.y(2.15), C.hard],
      wins: [...cells(c.slice(0, 2), w, [g.p(2.35, 5.5)], SASH(2, 2, E)), ...cells(c, w, [g.p(6.7, 9.35), g.p(10.35, 12.15), g.p(13.0, 14.85), g.p(15.75, 17.3)], SASH(2, 2, E)), at(6.05, 1.18, g.p(1.8, 4.35), DOOR()), at(6.05, 1.18, g.p(4.5, 5.5), SASH(1, 1)), ...cells(c.slice(0, 2), 1.3, [g.p(0.15, 1.55)], SASH(2, 2))],
      shell: {ridge: 20.4, eaves: g.y(19.5), run: 3, depth: 25}, cornice: {y: [g.y(18.4), g.y(19.45), g.y(20.05)], proj: 0.55},
      extra: (t, f) => {
        sills(t, f, c, w, [6.7, 10.35, 13.0, 15.75]); longBand(t, f, 0, L, g.y(2.02), g.y(2.22), 0.12, C.hard); doorCase(t, f, 6.05, 1.18, g.y(1.75), g.y(5.85));
        for (const s of [1.05, 6.2]) { slab(t, f.f, s, g.y(18.72), 1.75, 0.6, 0.05, C.frame, 0.06); slab(t, f.f, s, g.y(18.79), 1.6, 0.46, 0.05, C.dark, 0.11); for (const e of [-0.27, 0.27]) slab(t, f.f, s + e, g.y(18.79), 0.05, 0.46, 0.04, C.frame, 0.16); }
        poly(t, f.f, m, 0, [[1.35, g.y(19.45)], [1.35, g.y(18.35)], [1.1, g.y(18.2)], [0.75, g.y(18.24)], [0.5, g.y(18.02)], [0, g.y(17.96)], [-0.5, g.y(18.02)], [-0.75, g.y(18.24)], [-1.1, g.y(18.2)], [-1.35, g.y(18.35)], [-1.35, g.y(19.45)]], 0.17, C.stone, 0);
        for (const s of [-1.05, 1.05]) { slab(t, f.f, m + s, g.y(18.55), 0.34, 0.95, 0.42, C.stone, 0); slab(t, f.f, m + s, g.y(19.05), 0.4, 0.45, 0.6, C.stone, 0); } lumps(t, f.f, m, g.y(18.75), 0.18, [[0, 0, 0.3, 1.2, 1, 0.5], [0, 0.4, 0.2, 1, 1.1, 0.6], [-0.5, 0.05, 0.16, 1.3, 0.8, 0.6], [0.5, 0.05, 0.16, 1.3, 0.8, 0.6]], C.stone);
        longBand(t, f, m - 1.5, m + 1.5, g.y(19.6), g.y(20.12), 0.75, C.stone); drawHoistBeam(t, f, m, g.y(19.3), {c: C.stone, hookC: C.dark, reach: 0.8, out: 0.3, hook: {}});
        stoop(t, f.f, {t0: 5.35, t1: 6.85, top: g.y(1.72), depth: 1.35, flights: [{t: 5.35, dir: -1, n: 10}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 553: the same height, a plain broad white frieze under a dark roof edge, the hoist bay's upper windows longer
    const c = [1.4, 3.68, 5.92], m = 3.68, L = 7.32, w = 1.42;
    houses.push({k: 3, tag, at: line([-25.34, -2.91], [-18.2, -1.27]), wall: C.brown, pui: [g.y(2.15), C.hard],
      wins: [...cells(c.slice(0, 2), w, [g.p(2.35, 5.6)], SASH(2, 2, E)), ...cells(c, w, [g.p(6.5, 8.9), g.p(9.8, 11.9)], SASH(2, 2, E)), ...cells([c[0], c[2]], w, [g.p(12.9, 14.7), g.p(15.6, 17.05)], SASH(2, 2, E)), ...cells([m], w, [g.p(12.6, 14.7), g.p(15.3, 17.05)], SASH(2, 2, E)), at(5.95, 1.22, g.p(1.8, 4.35), DOOR()), at(5.95, 1.22, g.p(4.5, 5.6), SASH(1, 1)), ...cells(c.slice(0, 2), 1.3, [g.p(0.15, 1.5)], SASH(4, 1))],
      shell: {ridge: 20.6, eaves: g.y(19.3), run: 3, depth: 21}, cornice: {y: [g.y(17.5), g.y(19.0), g.y(19.32)], proj: 0.45},
      extra: (t, f) => {
        sills(t, f, c, w, [6.5, 9.8]); sills(t, f, [c[0], c[2]], w, [12.9, 15.6]); longBand(t, f, 0, L, g.y(17.78), g.y(17.9), 0.12, C.stone); longBand(t, f, 0, L, g.y(2.02), g.y(2.22), 0.12, C.hard); longBand(t, f, 0.05, L - 0.05, g.y(19.32), g.y(20.0), 0.24, C.tile);
        doorCase(t, f, 5.95, 1.22, g.y(1.75), g.y(5.95)); drawHoistBeam(t, f, 3.55, g.y(19.75), {c: C.stone, hookC: C.dark, reach: 1.1, out: 0.25, hood: {}, hook: {}});
        anchors(t, f, [0.25, 2.55, 4.8, 7.08].flatMap(s => [9.2, 12.35].map((y): [number, number] => [s, g.y(y)])), C.iron); stoop(t, f.f, {t0: 5.2, t1: 6.8, top: g.y(1.72), depth: 1.35, flights: [{t: 5.2, dir: -1, n: 10}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 555: the brown bell gable, wide feet and a long slender neck under a flat lid, broad white window frames
    const c = [1.5, 3.72, 5.92], m = 3.85, L = 7.33, w = 1.32, neck: [number, number][] = [[3.4, 14.72], [2.95, 14.8], [2.45, 15.05], [1.95, 15.5], [1.5, 16.05], [1.18, 16.55], [0.95, 17.05], [0.8, 17.5], [0.7, 17.98]].map(([x, y]) => [x, g.y(y)]);
    houses.push({k: 2, tag, at: line([-18.2, -1.27], [-11.04, 0.28]), wall: C.brown, pui: [g.y(2.4), C.hard],
      wins: [...cells(c.slice(0, 2), w, [g.p(2.65, 5.65)], SASH(2, 1, W)), ...cells(c, w, [g.p(6.5, 8.7), g.p(9.6, 11.2)], SASH(2, 1, W)), ...cells([c[0], c[2]], w, [g.p(12.4, 13.85)], SASH(2, 1, W)), at(c[1], w, g.p(11.95, 13.85), SASH(2, 1, W)), at(5.95, 1.1, g.p(1.95, 4.35), DOOR()), at(5.95, 1.1, g.p(4.5, 5.6), SASH(1, 1)), ...cells(c.slice(0, 2), 1.15, [[0.7, 2.2]], SASH(2, 2))],
      shell: {ridge: 18.0, depth: 14}, gable: {axis: m, neckHalf: 0.7, shoulderY: g.y(14.55), footY: g.y(14.35), clawTopY: g.y(17.5), corniceY: g.y(17.9), corniceH: 0.12, corniceHalf: 0.85, apexY: g.y(18.1), crown: 'segment', step: {swept: true, coping: 0.06, steps: neck}},
      extra: (t, f) => {
        faceWindow(t, f, c[1], g.y(14.75), 1.3, 1.25, 0, FD); slab(t, f.f, c[1], g.y(14.8), 0.05, 1.15, 0.04, C.frame, 0.12); sweptEdge(t, f, m, neck, C.hard); slab(t, f.f, m, g.y(17.96), 1.62, 0.16, 0.6, C.hard, -0.5); drawHoistBeam(t, f, m, g.y(17.6), {c: C.stone, hookC: C.dark, reach: 0.9, hood: {}, hook: {}});
        anchors(t, f, [[2.45, 14.6], [5.05, 14.6], [2.85, 16.1], [4.85, 16.1]].map(([s, y]): [number, number] => [s, g.y(y)]), C.iron); longBand(t, f, 0, L, g.y(2.3), g.y(2.45), 0.1, C.hard); doorCase(t, f, 5.95, 1.1, g.y(1.9), g.y(5.8));
        stoop(t, f.f, {t0: 5.2, t1: 6.75, top: g.y(1.85), depth: 1.35, flights: [{t: 5.2, dir: -1, n: 10}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 559: four bays, the door in a hardstone ground storey, forked wall anchors between the windows, two hoist dormers in a dark mansard
    const c = [1.08, 2.8, 4.55, 6.28], L = 7.6, w = 1.18;
    houses.push({k: 1, tag, at: line([-11.04, 0.28], [-3.65, 2.08]), wall: C.red, pui: [g.y(2.6), C.hard],
      wins: [...cells(c, w, [g.p(2.9, 5.05), g.p(6.1, 7.85), g.p(8.85, 10.6)], SASH(1, 2, E)), ...cells(c.slice(0, 3), 1.05, [[0.75, 2.45]], SASH(1, 2)), at(c[3], 1.0, [0.12, 2.45], DOOR())],
      shell: {ridge: g.y(13.35), eaves: g.y(12.2), run: 0.55, hip: {left: 0.5, right: 0.5}, depth: 12}, cornice: {y: [g.y(11.05), g.y(11.8), g.y(12.2)], proj: 0.5},
      extra: (t, f) => {
        for (const s of [2.9, 4.72]) { dormer(t, f, s, 1.2, g.y(12.2), g.y(13.6), 1.6, true); drawHoistBeam(t, f, s, g.y(13.72), {c: C.stone, hookC: C.dark, reach: 0.7, out: 0.1, hook: {}}); } slab(t, f.f, 3.8, g.y(13.2), 0.7, 1.1, 0.8, C.brown, -2.4);
        sills(t, f, c, w, [6.1, 8.85]); longBand(t, f, 0, L, g.y(2.4), g.y(2.55), 0.12, C.hard); longBand(t, f, 0, L, g.y(2.55), g.y(2.72), 0.24, C.hard); for (const s of [0.18, 1.94, 3.68, 5.42, 7.4]) { slab(t, f.f, s, 0.1, 0.24, g.y(2.35), 0.07, C.hard, 0); slab(t, f.f, s, g.y(1.95), 0.2, 0.45, 0.18, C.hard, 0); }
        for (const s of [0.22, 1.94, 3.68, 5.42, 7.4]) for (const y of [5.15, 8.0, 10.65]) { const v = g.y(y) - 0.32; slab(t, f.f, s, v, 0.05, 0.36, 0.05, C.iron, 0); for (const e of [-1, 1]) poly(t, f.f, s, v + 0.3, [[e * 0.03, 0], [e * 0.16, 0.06], [e * 0.17, -0.06], [e * 0.13, -0.06], [e * 0.11, 0.0], [e * 0.03, -0.05]].map(([x, z]): [number, number] => [x, z]), 0.05, C.iron, 0); }
        slab(t, f.f, c[3], 0, 1.3, 0.12, 0.5, C.hard, 0);
      }});
  }
  { // ---- 561, left half: white plaster with keystones over small windows, the stoop to the hotel, its cellar entrance
    const c = [1.35, 3.0], L = 4.3, A: [number, number] = [-3.65, 2.08], Z: [number, number] = [4.49, 3.77], M: [number, number] = [A[0] + (Z[0] - A[0]) * 4.3 / 8.31, A[1] + (Z[1] - A[1]) * 4.3 / 8.31];
    houses.push({k: 0, tag, at: line(A, M), wall: C.plaster,
      wins: [...cells(c, 0.98, [g.p(7.3, 8.85), g.p(4.8, 6.4)], SASH(2, 2, E)), at(2.95, 1.42, g.p(2.05, 3.9), SASH(3, 3, E)), at(0.72, 0.92, g.p(1.2, 3.25), DOOR()), at(0.72, 0.92, g.p(3.35, 3.85), SASH(1, 1)), at(3.45, 1.05, [0.12, 1.65], DOOR())],
      shell: {ridge: g.y(12.35), eaves: g.y(9.75), run: 2.6, hip: {left: 0.5}, depth: 9.4}, cornice: {y: [g.y(9.15), g.y(9.5), g.y(9.75)], proj: 0.35},
      extra: (t, f) => {
        for (const s of c) for (const y of [7.3, 4.8]) { slab(t, f.f, s, g.y(y) - 0.15, 1.3, 0.14, 0.12, C.plaster, 0); slab(t, f.f, s, g.y(y) + 1.62, 1.3, 0.1, 0.1, C.plaster, 0); lumps(t, f.f, s, g.y(y) + 1.86, 0.03, [[0, 0, 0.13, 1, 1.2, 0.6]], C.plaster); } for (const [s, w] of [[0.72, 1.3], [2.95, 1.8]]) { slab(t, f.f, s, g.y(3.98), w, 0.1, 0.1, C.plaster, 0); lumps(t, f.f, s, g.y(4.24), 0.03, [[0, 0, 0.13, 1, 1.2, 0.6]], C.plaster); }
        for (const y of [2.3, 3.1]) longBand(t, f, 1.35, 2.1, g.y(y), g.y(y) + 0.05, 0.03, C.plaster); dormer(t, f, 2.1, 1.5, g.y(9.75), g.y(11.3), 1.7); stoop(t, f.f, {t0: 0.1, t1: 1.35, top: g.y(1.12), depth: 1.2, flights: [{t: 1.35, dir: 1, n: 5}], stone: C.hard, rail: C.iron}); slab(t, f.f, 4.18, g.y(3.0), 0.09, 1.0, 0.7, C.iron, 0);
      }});
    // ---- 561, right half: brown brick, broad double casements in small panes
    const R = 4.01;
    houses.push({k: 5, tag, at: line(M, Z), wall: C.brown, shell: {ridge: g.y(12.35), eaves: g.y(9.75), run: 2.6, hip: {right: 2.6}, depth: 9.6},
      wins: [...cells([1.95], 1.95, [g.p(7.0, 8.75), g.p(4.55, 6.2)], SASH(4, 3, E)), ...cells([0.85, 2.85], 1.2, [g.p(2.15, 3.85)], SASH(3, 3, E)), at(2.0, 0.95, [0.12, 1.5], DOOR())],
      cornice: {y: [g.y(9.15), g.y(9.5), g.y(9.75)], proj: 0.35},
      extra: (t, f) => { sills(t, f, [1.95], 1.95, [7.0, 4.55], C.stone); sills(t, f, [0.85, 2.85], 1.2, [2.15], C.stone); dormer(t, f, 1.75, 1.5, g.y(9.75), g.y(11.4), 1.7); slab(t, f.f, R - 0.35, g.y(3.2), 0.34, 0.5, 0.34, C.iron, 0.25); slab(t, f.f, R - 0.35, g.y(3.4), 0.05, 0.05, 0.3, C.iron, 0); }});
  }
  { // ---- the side on the Thorbeckeplein: the café's door and window in one white frame, a blind window, the high door up its own steps
    const y = photoGrid(0, 0.9), L = 9.16;
    houses.push({k: 5, tag: side, at: line([4.49, 3.77], [4.08, -5.38]), wall: C.brown, shell: null,
      wins: [at(0.68, 0.85, [0.12, 2.55], DOOR()), at(0.68, 0.85, [2.65, 3.1], SASH(4, 1)), at(2.05, 1.4, [1.3, 3.95], SASH(4, 4, E)), at(4.55, 0.85, y.p(6.2, 7.75), SASH(2, 3, E)), at(4.5, 0.78, y.p(2.2, 4.1), DOOR()), at(4.5, 0.78, y.p(4.2, 4.95), SASH(1, 1)), at(7.65, 1.15, y.p(6.1, 7.75), SASH(3, 3, E)), at(7.65, 1.15, [1.9, 4.2], SASH(3, 4, E))],
      cornice: {y: [g.y(9.15), g.y(9.5), g.y(9.75)], proj: 0.35},
      extra: (t, f) => {
        slab(t, f.f, 2.6, y.y(6.2), 0.95, 1.6, 0.04, C.red, 0); for (const e of [-1, 1]) slab(t, f.f, 2.6 + e * 0.45, y.y(6.2), 0.06, 1.6, 0.07, C.brown, 0); slab(t, f.f, 1.55, 4.02, 2.7, 0.16, 0.16, C.stone, 0); for (const s of [0.16, 1.22, 2.86]) slab(t, f.f, s, 0.1, 0.14, 3.9, 0.08, C.stone, 0);
        dormer(t, f, 5.0, 1.45, g.y(9.75), g.y(11.4), 1.7); slab(t, f.f, 3.3, 0.1, 0.09, g.y(9.0), 0.1, C.stone, 0); stoop(t, f.f, {t0: 3.95, t1: 5.05, top: y.y(2.15), depth: 1.0, flights: [{t: 5.05, dir: 1, n: 9}], stone: C.hard, rail: C.iron}); windowRail(t, f, 7.65, 1.15, 1.92, 0.8, C.iron, {out: 0.1, bars: 8}); longBand(t, f, 5.3, L, 0, 0.5, 0.08, C.hard);
      }});
  }
  // the corner house is cut in two where its plaster ends
  const row = source as unknown as RowSource, cut: [number, number][] = [[0.562, 2.954], [1.4, -5.56]], rings = [[[-3.65, 2.08], cut[0], cut[1], [-0.04, -5.66], [-0.01, -8.44], [-2.58, -8.69]], ...row.nativeRings.slice(1), [cut[0], [4.49, 3.77], [4.08, -5.38], cut[1]]];
  canalRow(b, {nativeRings: rings, surfaces: rings.flatMap(() => row.surfaces), surfacePand: rings.flatMap((_, k) => row.surfaces.map(() => k))}, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
