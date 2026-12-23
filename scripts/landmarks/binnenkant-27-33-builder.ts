import type {BuildingTools} from './cultural-builders';
import {disc, letters, poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {gableWall, type V2} from './shell-gable-fit';
import {cells, faceWindow, front, pair, windowKinds} from './canal-monument-row-kit';
import {entablature, quayRow, raiseRow, ribbon, stoop, urn, type RowSource} from './quay-row-kit';
import {line} from './canal-monument-row-kit';
import source from './binnenkant-27-33-footprints.json';

/**
 * Binnenkant 27-33 (monument ensemble Binnenkant / Prins Hendrikkade, 2026-12-22): seven houses on the Waalseilandsgracht up to the
 * corner of the lane beside 33, 44 m of front.
 * Measured on rectified municipal panoramas (metres from the pavement; s from the viewer's left, on the row's line from 18):
 *  - TMX7316010203-001981_pano_0000_000537 / _000539 (January 2021, from a boat 42 m off, bare trees, sun on the fronts);
 *  - TMX7316010203-000354_pano_0001_000703 / _000705 (July 2017, from a boat) for colour;
 *  - b_20250108_1349_Track09_Sphere_00077 to _00085 (January 2025, 6 m) for the ground floors and stoops;
 *  - TMX7316060226-000030_pano_0010_000220 / _000223 (August 2016, in the lane) for the side of 33.
 * House by house:
 *  - 27: brick neck gable with a dark pediment, two swept steps on each shoulder and an oval light in each;
 *  - 28: white moulded top with vases, green hoist shutters in the middle, a lattice light over the door;
 *  - 29: brown brick with orange-red hoods round every window, a low white pediment with an aedicule;
 *  - 30: grey stone street floor under brown brick, white dentilled cornice; 31: red-brown, many-paned, white cornice;
 *  - 32: brown brick with a neck under a round head; 33: 1943, spout gable, "PISTON HOUSE" over the garage doors, balconettes,
 *    a glazed bay on the corner and three floors of windows on the lane.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {
  h27: 'brick', h28: 'ochre', h29: 'pink', h30: 'greyBrick', h31: 'bronze', h32: 'blue', h33: 'gold', hood: 'red', leaf: 'green',
  white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron', door: 'white',
} as const satisfies Record<string, Col>;
const {SASH, DOOR, SHOP} = windowKinds(C.frame, C.dark);
const FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
/** the left half of an outline about `axis`, and its mirror, as one line from left to right */
const mirrored = (axis: number, half: V2[]): V2[] => [...half.map(([d, y]): V2 => [axis - d, y]), ...half.slice().reverse().filter(([d]) => d > 0.001).map(([d, y]): V2 => [axis + d, y])];

export function buildBinnenkant2733(_w: number, _d: number, b: BuildingTools) {
  // the same line as Binnenkant 18-26: s runs on from there
  const raw = source as unknown as RowSource, q = quayRow(raw, [-54.254, -30.575], [32.346, 49.325]), {L0, P, rings} = q;
  const X = [56.81, 62.96, 69.24, 75.49, 81.8, 87.89, 94.43, 100.74];
  const house = (n: number) => q.house(rings[n - 27], X[n - 27], X[n - 26]);

  // ---- 27: the neck gable with swept steps -------------------------------------------------------------------------------------
  const H27 = house(27), b27 = [57.95, 59.72, 61.6].map(H27.e), a27 = b27[1];
  const f27 = front('w222', H27.L, [[2.3, C.hard], [99, C.h27]], [
    ...cells(b27, 1.14, [pair(6.85, 9.3)], SASH(1, 2)), ...cells(b27, 1.14, [pair(10.3, 12.45)], SASH(2, 2)),
    at(b27[0], 1.1, [1.9, 5.9], DOOR(2.75)), ...cells(b27.slice(1), 1.18, [pair(2.6, 5.95)], SASH(1, 2)), at(b27[1], 1.05, [0.7, 1.8], SASH(2, 1)), at(b27[2], 1.05, [0.7, 1.8], SASH(2, 1)),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 2.22, 2.38, 0.12, C.hard);
    longBand(t, F, 0, F.len, 13.0, 13.16, 0.12, C.white);
    const side: V2[] = [[3.0, 13.5], [2.95, 13.9], [2.55, 14.15], [2.35, 14.6], [2.3, 15.0], [1.95, 15.1], [1.65, 15.5], [1.5, 16.1], [1.3, 16.3], [1.3, 18.55]];
    const edge = mirrored(a27, side);
    gableWall(t, F.f, [[0.02, 12.8], [F.len - 0.02, 12.8], ...edge.slice().reverse()], 0.35, C.h27, 0.05);
    ribbon(t, F, edge.slice(0, 9), 0.14, 0.42, C.white, -0.28); ribbon(t, F, edge.slice(-9), 0.14, 0.42, C.white, -0.28);
    slab(t, F.f, a27, 18.0, 2.75, 0.14, 0.12, C.white, 0.05); slab(t, F.f, a27, 18.5, 3.1, 0.22, 0.7, C.hard, -0.4);
    poly(t, F.f, a27, 18.72, [[-1.6, 0], [1.6, 0], [0, 0.95]], 0.55, C.h27, -0.35);
    for (const sg of [-1, 1]) ribbon(t, F, sg < 0 ? [[a27 - 1.68, 18.7], [a27, 19.7]] : [[a27, 19.7], [a27 + 1.68, 18.7]], 0.17, 0.72, C.hard, -0.42);
    for (const sg of [-1, 1]) { disc(t, F.f, a27 + sg * 1.95, 14.15, 0.26, 0.05, C.white, 0.05); disc(t, F.f, a27 + sg * 1.95, 14.15, 0.17, 0.07, C.iron, 0.05); }
    faceWindow(t, F, a27, 13.75, 0.85, 0.85, 0.05, FD); faceWindow(t, F, a27, 15.8, 0.8, 0.9, 0.05, FD);
    drawHoistBeam(t, F, a27, 17.25, {c: C.white, reach: 0.95, out: 0.05, hood: {pitch: 40, half: 0.3}});
    stoop(t, F, b27[0] + 0.02, 1.9, 1.5, 1, {stone: C.hard, rail: C.iron}, 1.1);
  });

  // ---- 28: the white moulded top, green shutters ---------------------------------------------------------------------------------
  const H28 = house(28), b28 = [64.15, 66.12, 68.1].map(H28.e), a28 = b28[1];
  const f28 = front('w222', H28.L, [[2.5, C.hard], [99, C.h28]], [
    ...cells([b28[0], b28[2]], 1.34, [pair(7.8, 9.95), pair(10.55, 12.5), pair(13.2, 14.5)], SASH(2, 2)), at(a28, 1.3, [7.2, 9.95], SASH(2, 2)), at(a28, 1.3, [10.2, 12.5], SASH(2, 2)),
    at(b28[0], 1.25, [2.0, 6.55], DOOR(2.75)), ...cells(b28.slice(1), 1.25, [pair(2.8, 6.55)], SASH(1, 2)), ...cells(b28.slice(1), 1.1, [pair(0.6, 1.8)], SASH(2, 1)),
    at(a28, 1.3, [12.95, 14.55], SASH(2, 1, {back: C.leaf})),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 2.42, 2.58, 0.12, C.hard);
    for (const k of [-2, -1, 0, 1, 2]) { slab(t, F.f, b28[0] + k * 0.2, 4.95, 0.03, 1.5, 0.03, C.white, -0.1); slab(t, F.f, b28[0], 5.7 + k * 0.28, 1.05, 0.03, 0.03, C.white, -0.1); }
    slab(t, F.f, a28, 13.0, 1.02, 1.5, 0.05, C.leaf, -0.14);
    for (const s of [b28[0], b28[2]]) slab(t, F.f, s, 14.95, 1.5, 0.62, 0.05, C.white, 0.05);
    const top = mirrored(a28, [[3.05, 16.75], [2.05, 16.8], [1.75, 17.05], [1.35, 17.35], [0.95, 17.85], [0.55, 18.2], [0.35, 18.45], [0, 18.5]]);
    gableWall(t, F.f, [[0.02, 14.72], [F.len - 0.02, 14.72], ...top.slice().reverse()], 0.35, C.h28, 0.05);
    // the moulding: a deep inner band under a lighter, further standing edge
    ribbon(t, F, top.map(([s, y]): V2 => [s, y - 0.6]), 0.55, 0.12, C.white, 0.05); ribbon(t, F, top.map(([s, y]): V2 => [s, y - 0.14]), 0.18, 0.62, C.white, -0.3);
    for (const sg of [-1, 1]) { const s = a28 + sg * 2.72; slab(t, F.f, s, 16.9, 0.5, 0.3, 0.45, C.white, -0.2); urn(t, F, s, 17.2, 0.55, 0.24, C.white, 0.02); slab(t, F.f, a28 + sg * 2.72, 15.85, 0.3, 0.5, 0.2, C.white, 0.05); }
    slab(t, F.f, a28, 18.5, 0.6, 0.18, 0.45, C.white, -0.2); urn(t, F, a28, 18.68, 0.75, 0.32, C.white, 0.02);
    slab(t, F.f, a28, 14.95, 1.4, 1.6, 0.09, C.white, 0.05); slab(t, F.f, a28, 15.05, 1.16, 1.4, 0.13, C.leaf, 0.05);
    drawHoistBeam(t, F, a28, 17.0, {c: C.iron, reach: 0.95, out: 0.05, hood: {pitch: 40, half: 0.3}});
    stoop(t, F, b28[0], 2.0, 1.5, 1, {stone: C.hard, rail: C.iron}, 1.15);
  });

  // ---- 29: orange-red hoods, the white pediment -------------------------------------------------------------------------------------
  const H29 = house(29), b29 = [70.42, 72.36, 74.3].map(H29.e), rows29 = [pair(7.7, 9.9), pair(10.7, 12.7), pair(13.5, 15.35)];
  const w29 = [...cells(b29, 1.24, rows29, SASH(2, 2), 0.1), ...cells(b29.slice(0, 2), 1.36, [pair(2.8, 6.45)], SASH(2, 2), 0.1), at(b29[2], 1.2, [2.1, 6.3], DOOR(2.9)), ...cells(b29.slice(0, 2), 1.2, [pair(0.6, 1.7)], SASH(2, 1))];
  const f29 = front('w222', H29.L, [[2.45, C.hard], [99, C.h29]], w29, (t, F) => {
    longBand(t, F, 0, F.len, 2.38, 2.54, 0.12, C.hard);
    // each hood: a top bar and two short legs on little consoles
    const hood = (s: number, w: number, y: number) => {
      slab(t, F.f, s, y + 0.06, w + 0.44, 0.15, 0.16, C.hood, 0);
      for (const sg of [-1, 1]) { slab(t, F.f, s + sg * (w / 2 + 0.13), y - 1.15, 0.13, 1.21, 0.09, C.hood, 0); slab(t, F.f, s + sg * (w / 2 + 0.13), y - 1.4, 0.17, 0.25, 0.14, C.white, 0); }
    };
    for (const s of b29) for (const [, y] of rows29) hood(s, 1.24, y);
    for (const s of b29.slice(0, 2)) hood(s, 1.36, 6.45);
    for (const y of [7.35, 10.35, 13.1]) { longBand(t, F, 0, F.len, y - 0.05, y + 0.06, 0.08, C.hard); for (const s of b29) disc(t, F.f, s, y - 0.3, 0.12, 0.06, C.white, 0); }
    entablature(t, F, [15.85, 16.6, 17.05], C.white, {proj: 0.45});
    const m = F.len / 2;
    poly(t, F.f, m, 17.05, [[-2.55, 0], [2.55, 0], [0, 1.5]], 0.3, C.h29, -0.3);
    for (const sg of [-1, 1]) {
      ribbon(t, F, sg < 0 ? [[m - 2.7, 17.05], [m, 18.62]] : [[m, 18.62], [m + 2.7, 17.05]], 0.2, 0.5, C.white, -0.35);
      slab(t, F.f, m + sg * 2.8, 17.05, 0.5, 0.75, 0.5, C.white, -0.3); slab(t, F.f, m + sg * 0.56, 17.05, 0.26, 1.35, 0.14, C.white, 0);
    }
    slab(t, F.f, m, 17.05, 0.9, 1.4, 0.06, C.white, 0); faceWindow(t, F, m, 17.2, 0.42, 0.85, 0.06, FD);
    slab(t, F.f, m, 18.4, 1.45, 0.14, 0.5, C.white, -0.3); poly(t, F.f, m, 18.54, [[-0.72, 0], [0.72, 0], [0, 0.5]], 0.45, C.white, -0.28);
    stoop(t, F, b29[2], 2.1, 1.6, 0, {stone: C.hard, rail: C.iron}, 0.7);
  });

  // ---- 30: the grey stone street floor -----------------------------------------------------------------------------------------------
  const H30 = house(30), b30 = [76.75, 78.7, 80.68].map(H30.e);
  const f30 = front('w222', H30.L, [[3.9, C.hard], [99, C.h30]], [
    ...cells(b30, 1.36, [pair(4.15, 7.1)], SASH(4, 4, {bar: 0.035})), ...cells(b30, 1.34, [pair(8.5, 10.4), pair(11.6, 13.0), pair(14.1, 15.5)], SASH(2, 2)),
    at(b30[0], 1.15, [0.1, 2.95], DOOR(2.2)), at(b30[1], 1.35, [1.3, 2.95], SASH(2, 1)), at(b30[2], 1.15, [0.1, 2.95], DOOR(2.2)),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 3.68, 3.84, 0.14, C.hard); longBand(t, F, 0, F.len, 3.84, 4.0, 0.28, C.hard);
    entablature(t, F, [16.7, 17.9, 18.35], C.white, {proj: 0.55, dentils: 0.36});
    poly(t, F.f, b30[1], 18.35, [[-0.6, 0], [0.6, 0], [0, 0.6]], 0.4, C.white, 0.1);
    for (const sg of [-1, 1]) faceWindow(t, F, b30[1] + sg * 0.28, 17.0, 0.36, 0.4, 0.06, FD);
    drawHoistBeam(t, F, b30[1], 18.4, {c: C.white, reach: 1.0, out: 0});
  });

  // ---- 31: red-brown, many panes ------------------------------------------------------------------------------------------------------
  const H31 = house(31), b31 = [83.05, 85.0, 86.92].map(H31.e), many = SASH(4, 4, {bar: 0.035});
  const f31 = front('w222', H31.L, [[2.6, C.hard], [99, C.h31]], [
    ...cells(b31, 1.4, [pair(6.95, 8.9)], SASH(2, 2)), ...cells(b31, 1.4, [pair(9.75, 11.4), pair(12.1, 13.8), pair(14.45, 16.15)], many),
    at(b31[0], 1.35, [2.1, 5.9], DOOR(2.6)), ...cells(b31.slice(1), 1.35, [pair(2.9, 5.9)], many), at(b31[2], 1.25, [0.6, 1.9], SASH(2, 1)),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 2.52, 2.68, 0.12, C.hard);
    entablature(t, F, [16.75, 17.9, 18.45], C.white, {proj: 0.55, dentils: 0.4});
    drawHoistBeam(t, F, b31[1], 18.5, {c: C.white, reach: 0.95, out: 0});
    stoop(t, F, b31[0], 2.1, 1.7, 1, {stone: C.hard, rail: C.iron}, 1.2);
  });

  // ---- 32: the neck under a round head --------------------------------------------------------------------------------------------------
  const H32 = house(32), b32 = [89.2, 91.2, 93.2].map(H32.e), a32 = b32[1];
  const f32 = front('w222', H32.L, [[2.6, C.hard], [99, C.h32]], [
    ...cells(b32, 1.42, [pair(7.6, 9.65), pair(10.7, 12.5), pair(13.75, 15.4)], SASH(1, 2)), ...cells(b32.slice(0, 2), 1.42, [pair(2.85, 6.5)], SASH(2, 3)),
    at(b32[2], 1.45, [2.0, 6.4], DOOR(3.0)), ...cells(b32.slice(0, 2), 1.25, [pair(0.5, 1.8)], SASH(2, 1)),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 2.52, 2.68, 0.12, C.hard);
    const side: V2[] = [[3.1, 16.0], [2.6, 16.1], [2.15, 16.4], [1.8, 16.9], [1.55, 17.6], [1.5, 18.6], [1.72, 18.62], [1.72, 18.82], [1.4, 18.85], [1.3, 19.35], [0.95, 19.85], [0.5, 20.15], [0, 20.25]];
    const edge = mirrored(a32, side);
    gableWall(t, F.f, [[0.02, 15.55], [F.len - 0.02, 15.55], ...edge.slice().reverse()], 0.35, C.h32, 0.05);
    ribbon(t, F, edge, 0.12, 0.46, C.white, -0.3);
    faceWindow(t, F, a32, 16.1, 1.35, 1.35, 0.05, FD); slab(t, F.f, a32, 18.55, 0.42, 0.5, 0.07, C.white, 0.05);
    drawHoistBeam(t, F, a32, 18.15, {c: C.white, reach: 0.95, out: 0.05, hood: {pitch: 40, half: 0.3}});
    stoop(t, F, b32[2] - 0.05, 2.0, 1.8, -1, {stone: C.hard, rail: C.iron}, 1.2);
  });

  // ---- 33: 1943, Piston House ---------------------------------------------------------------------------------------------------------------
  const H33 = house(33), b33 = [95.75, 97.65, 99.58].map(H33.e), a33 = b33[1], twin = SASH(2, 1);
  const f33 = front('w222', H33.L, [[0.35, C.hard], [99, C.h33]], [
    ...cells(b33, 1.36, [pair(3.75, 6.1)], twin), ...cells(b33, 1.32, [pair(7.4, 9.3)], SASH(2, 2)), ...cells(b33, 1.32, [pair(10.7, 12.5)], SASH(2, 2)),
    at(H33.e(95.55), 1.15, [0.42, 2.85], DOOR(2.05)), at(H33.e(98.45), 2.95, [0.42, 2.8], SHOP(4)),
  ], (t, F) => {
    slab(t, F.f, H33.e(98.45), 2.9, 3.5, 0.45, 0.1, C.hard, 0); letters(t, F.f, 'PISTON HOUSE', H33.e(98.45), 3.02, 0.1, 0.034, 0.02, C.dark);
    // balconettes, their rails
    for (const s of b33) { for (let k = 0; k <= 8; k++) slab(t, F.f, s - 0.72 + k * 0.18, 3.72, 0.03, 0.8, 0.03, C.iron, 0.12); slab(t, F.f, s, 4.5, 1.5, 0.05, 0.05, C.iron, 0.11); slab(t, F.f, s, 3.62, 1.55, 0.1, 0.2, C.white, 0); slab(t, F.f, s, 6.17, 1.7, 0.16, 0.16, C.white, 0); }
    const side: V2[] = [[3.12, 13.7], [2.7, 13.95], [2.35, 14.5], [0.95, 17.6], [0.62, 18.2], [0.62, 19.15]];
    const edge = mirrored(a33, side);
    gableWall(t, F.f, [[0.02, 13.45], [F.len - 0.02, 13.45], ...edge.slice().reverse()], 0.35, C.h33, 0.05);
    ribbon(t, F, edge.slice(0, 6), 0.13, 0.44, C.hard, -0.3); ribbon(t, F, edge.slice(6), 0.13, 0.44, C.hard, -0.3);
    slab(t, F.f, a33, 19.1, 1.55, 0.26, 0.6, C.hard, -0.4);
    faceWindow(t, F, a33, 13.75, 0.95, 1.7, 0.05, FD); for (const sg of [-1, 1]) faceWindow(t, F, a33 + sg * 1.65, 13.8, 0.55, 0.55, 0.05, FD);
    drawHoistBeam(t, F, a33, 16.1, {c: C.iron, reach: 1.0, out: 0.05});
  });

  // ---- the lane side of 33, from the corner back ------------------------------------------------------------------------------------------
  const d33 = 0.18, L1 = line(P(100.75, d33), P(100.75, -10.4));
  const f33s = front('s133', L1, [[99, C.h33]], [
    ...cells([2.75, 4.5, 6.2, 7.9, 9.7], 0.85, [pair(2.0, 2.95)], SASH(2, 1)), ...cells([7.9, 9.7], 1.35, [pair(5.2, 6.6), pair(8.0, 9.4), pair(11.0, 12.4)], twin), ...cells([2.75], 1.25, [pair(8.0, 9.2), pair(11.0, 12.4)], twin),
  ], (t, F) => {
    // the glazed bay on the corner
    slab(t, F.f, 1.2, 3.9, 2.0, 0.75, 0.75, C.white, 0); slab(t, F.f, 1.2, 6.7, 2.1, 0.25, 0.85, C.white, 0); slab(t, F.f, 1.2, 4.65, 1.9, 2.05, 0.62, C.white, 0);
    faceWindow(t, F, 0.72, 4.8, 0.85, 1.75, 0.62, FD); faceWindow(t, F, 1.68, 4.8, 0.85, 1.75, 0.62, FD);
    longBand(t, F, 0.4, F.len, 13.3, 13.55, 0.45, C.white);
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 14, eaves: 12.9, ridge: 16.2, across: true, acrossOnFront: true, rear: 11},
    1: {depth: 14, eaves: 14.85, ridge: 17.4, across: true, acrossOnFront: true, rear: 11},
    2: {depth: 14, eaves: 16.9, ridge: 18.2, run: 4.0, rear: 11},
    3: {depth: 14, eaves: 18.1, ridge: 19.3, run: 4.0, rear: 11},
    4: {depth: 11.5, eaves: 18.2, ridge: 19.6, run: 4.0, rear: 11},
    5: {depth: 11.5, eaves: 15.7, ridge: 18.7, across: true, acrossOnFront: true, rear: 11},
    6: {depth: 10.5, eaves: 13.55, ridge: 17.8, across: true, acrossOnFront: true, rear: 10.6},
  }, {walls: [C.h27, C.h28, C.h29, C.h30, C.h31, C.h32, C.h33], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.door]}, [f27, f28, f29, f30, f31, f32, f33, f33s], [L0, L1]);
}
