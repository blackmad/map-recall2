import type {BuildingTools} from './cultural-builders';
import {disc, poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {gableWall, type V2} from './shell-gable-fit';
import {cells, faceWindow, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {entablature, quayRow, raiseRow, ribbon, stoop, type RowSource} from './quay-row-kit';
import source from './binnenkant-34-42-footprints.json';

/**
 * Binnenkant 34-42 (monument ensemble Binnenkant / Prins Hendrikkade, 2026-12-22): nine houses on the Waalseilandsgracht from the
 * lane beside 33, 47 m of front.
 * Measured on rectified municipal panoramas (metres from the pavement; s from the viewer's left, on the row's line from 18):
 *  - TMX7316010203-001981_pano_0000_000542 / _000543 / _000545 (January 2021, from a boat 38 m off, bare trees, sun on the fronts);
 *  - TMX7316010203-000354_pano_0001_000695 to _000700 (July 2017, from a boat) for colour;
 *  - b_20250108_1349_Track09_Sphere_00068 to _00075 (January 2025, 6 m) for the ground floors and stoops;
 *  - recording_2025-06-17_08-04-10_03970 (June 2025) for 41, which stood in scaffolding in 2021;
 *  - TMX7316060226-000030_pano_0010_000224 (August 2016, in the lane) for the side of 34.
 * House by house:
 *  - 34 and 35: twin of 1878 under one white bracketed cornice, white keystones and sills, grey stone street floor, white dormers;
 *  - 36 and 37: low red-brown pair under one white cornice, a white portal on 36's stoop;
 *  - 38: many-paned top lights and orange brick arches, balconettes in the middle, oak double doors, big white brackets;
 *  - 39: round-arched street floor of brick, two floors of wide white-framed windows between white cornices;
 *  - 40: orange-brown brick, corbelled eaves, a wide white dormer; 41: the tall neck gable, white street floor over a blue-grey base;
 *  - 42: dark brick, the wide window under a white frieze, white street floor.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {
  h34: 'brick', h36: 'ochre', h37: 'pink', h38: 'greyBrick', h39: 'bronze', h40: 'gold', h41: 'green', h42: 'red', base: 'blue', oak: 'copper', grey: 'sandstone',
  white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron', door: 'white',
} as const satisfies Record<string, Col>;
const {SASH, DOOR, SHOP} = windowKinds(C.frame, C.dark);
const FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});

export function buildBinnenkant3442(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-84.386, -70.106], [2.214, 9.794]), {L0, P, rings} = q;
  const X = [107.32, 112.72, 117.82, 122.16, 126.38, 132.74, 138.79, 144.96, 149.63, 154.24];
  const house = (n: number) => q.house(rings[n - 34], X[n - 34], X[n - 33]);
  type F0 = {f: Parameters<typeof slab>[1]; len: number};
  /** a flat fan of brick over an opening, its keystone and springers of stone */
  const fan = (t: BuildingTools, F: F0, s: number, y: number, w: number, col: Col) => ribbon(t, F as never, [[s - w / 2 - 0.08, y - 0.02], [s - w * 0.25, y + 0.09], [s, y + 0.13], [s + w * 0.25, y + 0.09], [s + w / 2 + 0.08, y - 0.02]], 0.26, 0.05, col, 0);

  // ---- 34 and 35: the twin of 1878 ---------------------------------------------------------------------------------------------
  const rows34 = [pair(4.5, 6.9), pair(8.05, 10.45), pair(11.6, 13.85)], two = SASH(2, 2);
  const twin = (t: BuildingTools, F: F0 & Parameters<typeof longBand>[1], bays: number[], mid: number) => {
    longBand(t, F, 0, F.len, 4.12, 4.3, 0.16, C.grey);
    for (const s of bays) for (const [y0, y1] of rows34) {
      slab(t, F.f, s, y1 + 0.02, 0.3, 0.42, 0.14, C.white, 0);
      if (y0 > 5) { slab(t, F.f, s, y0 - 0.18, 1.42, 0.14, 0.18, C.white, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.5, y0 - 0.38, 0.16, 0.2, 0.12, C.white, 0); }
    }
    entablature(t, F, [14.5, 15.35, 15.85], C.white, {proj: 0.6});
    for (let k = 0; k <= 4; k++) slab(t, F.f, 0.22 + k * (F.len - 0.44) / 4, 14.6, 0.2, 0.75, 0.3, C.white, 0);
    slab(t, F.f, mid, 15.8, 1.35, 1.35, 1.5, C.white, -1.6); poly(t, F.f, mid, 17.15, [[-0.82, 0], [0.82, 0], [0.6, 0.45], [0.25, 0.72], [0, 1.0], [-0.25, 0.72], [-0.6, 0.45]], 1.5, C.white, -1.55);
    faceWindow(t, F, mid, 15.95, 0.8, 1.35, -0.1, FD);
  };
  const H34 = house(34), b34 = [108.22, 109.92, 111.62].map(H34.e);
  const f34 = front('w222', H34.L, [[4.2, C.grey], [99, C.h34]], [
    ...cells(b34, 1.05, rows34, two, 0.12), ...cells(b34.slice(0, 2), 1.12, [pair(0.95, 3.35)], SASH(1, 2), 0.12), at(b34[2] - 0.2, 0.95, [0.3, 3.35], DOOR(2.5)),
  ], (t, F) => { twin(t, F, b34, b34[1] + 0.2); longBand(t, F, 0, F.len, 0.62, 0.74, 0.08, C.grey); slab(t, F.f, b34[2] - 0.2, 0.02, 1.4, 0.24, 0.6, C.hard, 0); });
  const H35 = house(35), b35 = [113.72, 115.32, 116.92].map(H35.e);
  const f35 = front('w222', H35.L, [[4.2, C.grey], [99, C.h34]], [
    ...cells(b35, 1.05, rows34, two, 0.12), at(b35[0], 0.98, [0.3, 3.35], DOOR(2.72)), at(H35.e(116.2), 2.5, [0.3, 3.35], SHOP(3)),
  ], (t, F) => { twin(t, F, b35, b35[1] - 0.2); slab(t, F.f, F.len / 2, 3.5, F.len - 0.1, 0.5, 0.12, C.white, 0); slab(t, F.f, F.len / 2, 4.0, F.len - 0.04, 0.12, 0.24, C.white, 0); slab(t, F.f, b35[0], 0.02, 1.4, 0.24, 0.6, C.hard, 0); });

  // ---- 36: the white portal ------------------------------------------------------------------------------------------------------
  const H36 = house(36), b36 = [119.0, 120.9].map(H36.e), d36 = H36.e(118.75);
  const cornice36 = (t: BuildingTools, F: Parameters<typeof longBand>[1]) => entablature(t, F, [12.45, 13.3, 13.75], C.white, {proj: 0.5});
  const dormer = (t: BuildingTools, F: F0 & Parameters<typeof faceWindow>[1], s: number) => { slab(t, F.f, s, 13.6, 1.1, 0.95, 1.2, C.white, -1.5); poly(t, F.f, s, 14.55, [[-0.7, 0], [0.7, 0], [0, 0.4]], 1.3, C.white, -1.55); faceWindow(t, F, s, 13.75, 0.7, 0.7, -0.3, FD); };
  const f36 = front('w222', H36.L, [[1.15, C.hard], [99, C.h36]], [
    ...cells(b36, 1.18, [pair(5.2, 7.2)], SASH(2, 3)), ...cells(b36, 1.18, [pair(8.0, 9.95)], SASH(2, 3)), ...cells(b36, 1.18, [pair(10.7, 11.95)], SASH(2, 2)),
    at(d36, 1.55, [1.25, 4.05], DOOR(2.1)), at(b36[1], 1.12, [2.05, 4.1], SASH(2, 2)), at(b36[1] + 0.05, 1.15, [0.3, 1.05], SASH(2, 1)),
  ], (t, F) => {
    for (const sg of [-1, 1]) slab(t, F.f, d36 + sg * 0.95, 1.2, 0.24, 2.95, 0.14, C.white, 0);
    slab(t, F.f, d36, 4.12, 2.14, 0.26, 0.18, C.white, 0); slab(t, F.f, d36, 4.38, 2.3, 0.16, 0.36, C.white, 0);
    cornice36(t, F); dormer(t, F, H36.e(121.0));
    stoop(t, F, d36, 1.25, 1.6, 1, {stone: C.hard, rail: C.iron}, 1.1);
  });

  // ---- 37 ------------------------------------------------------------------------------------------------------------------------------
  const H37 = house(37), b37 = [123.25, 125.12].map(H37.e);
  const f37 = front('w222', H37.L, [[0.2, C.hard], [99, C.h37]], [
    ...cells(b37, 1.3, [pair(4.3, 6.7)], SASH(2, 2)), ...cells(b37, 1.3, [pair(7.6, 9.2), pair(10.1, 11.65)], SASH(3, 2)),
    at(b37[0], 1.22, [0.27, 3.35], DOOR(2.35)), at(b37[1], 1.28, [1.1, 3.35], SASH(1, 2)),
  ], (t, F) => { cornice36(t, F); dormer(t, F, H37.e(124.2)); slab(t, F.f, b37[0], 0.02, 1.5, 0.2, 0.5, C.hard, 0); });

  // ---- 38: brick arches, balconettes, oak doors -----------------------------------------------------------------------------------------------
  const H38 = house(38), b38 = [127.45, 129.38, 131.33].map(H38.e), sm = 0.1;
  const w38 = [...cells([b38[0], b38[2]], 1.3, [pair(6.1, 8.5), pair(9.55, 11.95), pair(12.8, 15.1)], two, sm), ...cells([b38[1]], 1.3, [pair(5.6, 8.5), pair(9.1, 11.95), pair(12.45, 15.1)], two, sm),
    ...cells(b38.slice(0, 2), 1.25, [pair(2.35, 4.9)], two, sm), at(b38[2], 1.95, [3.95, 4.9], SASH(6, 3, {bar: 0.03})), at(b38[2], 1.95, [1.68, 3.85], DOOR()), at(b38[2] - 0.2, 1.4, [0.08, 0.95], SHOP(2)), at(b38[0], 1.25, [0.7, 1.35], SASH(3, 1))];
  const f38 = front('w222', H38.L, [[1.55, C.hard], [99, C.h38]], w38, (t, F) => {
    longBand(t, F, 0, F.len, 1.5, 1.64, 0.12, C.hard);
    for (const w of w38) if (w.y[1] > 4) {
      fan(t, F, w.s, w.y[1], w.w, C.h40);
      // the many-paned top light
      if (w.w < 1.5) { for (let k = 1; k < 5; k++) slab(t, F.f, w.s - w.w / 2 + k * w.w / 5, w.y[1] - 0.8, 0.028, 0.72, 0.03, C.white, -0.1); for (const h of [0.27, 0.53, 0.8]) slab(t, F.f, w.s, w.y[1] - h, w.w - 0.12, 0.03, 0.03, C.white, -0.1); }
      if (w.s !== b38[1] && w.y[0] > 5) slab(t, F.f, w.s, w.y[0] - 0.16, 1.56, 0.13, 0.16, C.white, 0);
    }
    for (const y of [5.6, 9.1, 12.45]) { slab(t, F.f, b38[1], y - 0.14, 1.6, 0.12, 0.34, C.white, 0); for (let k = 0; k <= 6; k++) slab(t, F.f, b38[1] - 0.72 + k * 0.24, y, 0.035, 0.72, 0.035, C.iron, 0.26); slab(t, F.f, b38[1], y + 0.72, 1.5, 0.05, 0.05, C.iron, 0.25); }
    for (const sg of [-1, 1]) slab(t, F.f, b38[2] + sg * 0.48, 1.75, 0.84, 2.1, 0.06, C.oak, -0.13);
    entablature(t, F, [15.8, 16.95, 17.4], C.white, {proj: 0.7});
    for (let k = 0; k < 7; k++) slab(t, F.f, 0.28 + k * (F.len - 0.56) / 6, 15.95, 0.2, 1.0, 0.42, C.white, 0);
    stoop(t, F, b38[2] - 0.05, 1.6, 2.35, -1, {stone: C.hard, rail: C.iron}, 1.2);
  });

  // ---- 39: round arches under wide windows -------------------------------------------------------------------------------------------------------
  const H39 = house(39), b39 = [134.1, 135.78].map(H39.e), d39 = H39.e(137.45), wide = [134.18, 135.75, 137.32].map(H39.e);
  const round = (s: number, w: number, y: [number, number], o: Win['o']): Win => at(s, w, y, o, {head: {spring: y[1] - w * 0.48, seg: 5}});
  const f39 = front('w222', H39.L, [[1.1, C.h39], [99, C.h39]], [
    ...b39.map(s => round(s, 1.36, [1.4, 4.4], SASH(1, 2))), round(d39, 1.36, [0.5, 4.4], DOOR(2.75)),
    ...cells(wide, 1.42, [pair(6.1, 9.1), pair(10.9, 14.0)], SASH(2, 2)),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 1.18, 1.34, 0.12, C.hard);
    for (const s of [...b39, d39]) { ribbon(t, F, Array.from({length: 9}, (_, k): V2 => [s - 0.72 * Math.cos(k * Math.PI / 8), 3.72 + 0.72 * Math.sin(k * Math.PI / 8)]), 0.14, 0.09, C.hard, 0); slab(t, F.f, s, 4.42, 0.26, 0.5, 0.13, C.grey, 0); }
    slab(t, F.f, F.len / 2 - 0.3, 5.15, 4.7, 0.42, 0.07, C.grey, 0); longBand(t, F, 0.2, F.len - 0.2, 5.78, 5.95, 0.24, C.hard);
    for (const [y0, y1] of [[6.0, 9.2], [10.8, 14.1]]) {
      for (const s of [wide[0] - 0.8, (wide[0] + wide[1]) / 2, (wide[1] + wide[2]) / 2, wide[2] + 0.8]) slab(t, F.f, s, y0, 0.15, y1 - y0, 0.12, C.white, 0);
      slab(t, F.f, wide[1], y1, 5.0, 0.42, 0.14, C.white, 0); slab(t, F.f, wide[1], y1 + 0.42, 5.2, 0.14, 0.34, C.white, 0); slab(t, F.f, wide[1], y0 - 0.14, 5.0, 0.14, 0.2, C.white, 0);
    }
    entablature(t, F, [15.0, 15.8, 16.25], C.white, {proj: 0.5});
    for (let k = 0; k < 4; k++) { slab(t, F.f, 0.2 + k * (F.len - 0.4) / 3, 14.75, 0.26, 1.05, 0.26, C.white, 0); }
    slab(t, F.f, d39, 0.02, 2.0, 0.4, 0.9, C.hard, 0); slab(t, F.f, d39, 0.02, 2.3, 0.2, 1.25, C.hard, 0);
  });

  // ---- 40: orange-brown brick, the wide dormer ---------------------------------------------------------------------------------------------------------
  const H40 = house(40), b40 = [139.95, 141.85, 143.72].map(H40.e);
  const f40 = front('w222', H40.L, [[2.55, C.hard], [99, C.h40]], [
    ...cells(b40, 1.2, [pair(7.55, 9.6), pair(10.4, 12.25)], SASH(2, 2), 0.08), ...cells(b40, 1.22, [pair(2.75, 6.05)], SASH(1, 2)),
    at(H40.e(139.75), 1.0, [0.08, 2.0], DOOR()), at(H40.e(142.0), 1.5, [0.35, 2.0], SHOP(2)), at(H40.e(143.95), 1.2, [0.35, 2.0], SHOP(2)),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 2.45, 2.62, 0.14, C.hard); for (const y of [6.7, 7.05]) longBand(t, F, 0, F.len, y, y + 0.12, 0.08, C.h40);
    for (const s of b40) for (const [y0, y1] of [[7.55, 9.6], [10.4, 12.25]]) { fan(t, F, s, y1, 1.2, C.h40); slab(t, F.f, s, y0 - 0.15, 1.46, 0.12, 0.14, C.white, 0); }
    // little brick corbels under the eaves
    for (let k = 0; k < 13; k++) slab(t, F.f, 0.25 + k * (F.len - 0.5) / 12, 12.95, 0.24, 0.4, 0.14, C.h40, 0);
    longBand(t, F, 0, F.len, 13.35, 13.65, 0.18, C.h40); longBand(t, F, 0, F.len, 13.65, 13.95, 0.42, C.white);
    const s = H40.e(141.75); slab(t, F.f, s, 13.9, 2.5, 1.35, 1.5, C.white, -1.55); for (const k of [-1, 0, 1]) faceWindow(t, F, s + k * 0.76, 14.02, 0.62, 1.05, -0.05, FD);
    poly(t, F.f, s, 15.25, [[-1.5, 0], [1.5, 0], [0, 0.75]], 1.7, C.white, -1.55);
  });

  // ---- 41: the neck gable ---------------------------------------------------------------------------------------------------------------------------------
  const H41 = house(41), b41 = [146.0, 147.55, 149.0].map(H41.e), a41 = H41.e(147.25);
  const pui = (t: BuildingTools, F: Parameters<typeof longBand>[1], posts: number[]) => {
    for (const s of posts) slab(t, F.f, s, 2.7, 0.2, 3.85, 0.12, C.white, 0);
    longBand(t, F, 0, F.len, 2.6, 2.74, 0.14, C.white); longBand(t, F, 0, F.len, 6.6, 6.85, 0.16, C.white); longBand(t, F, 0, F.len, 6.85, 7.05, 0.36, C.white);
  };
  const f41 = front('w222', H41.L, [[2.6, C.base], [7.0, C.white], [99, C.h41]], [
    ...cells(b41, 1.05, [pair(7.55, 9.4), pair(10.3, 11.95)], SASH(2, 3)), at(a41, 2.2, [13.2, 14.35], SHOP(3)),
    ...cells([145.85, 147.4].map(H41.e), 1.28, [pair(2.95, 6.35)], SASH(2, 4)), at(H41.e(148.92), 0.95, [2.15, 6.35], DOOR(2.5)), at(H41.e(145.95), 1.15, [0.25, 1.85], SHOP(2)), at(H41.e(147.35), 0.85, [1.2, 1.85], SASH(1, 1)),
  ], (t, F) => {
    pui(t, F, [0.12, 1.66, 3.28, 4.55]);
    const side: V2[] = [[2.3, 14.75], [1.85, 14.95], [1.45, 15.35], [1.2, 15.95], [1.1, 16.6], [1.08, 17.6]];
    gableWall(t, F.f, [[0.02, 14.5], [F.len - 0.02, 14.5], ...side.map(([d, y]): V2 => [Math.min(F.len - 0.02, a41 + d), y]), ...side.slice().reverse().map(([d, y]): V2 => [Math.max(0.02, a41 - d), y])], 0.35, C.h41, 0.05);
    for (const sg of [-1, 1]) ribbon(t, F, sg < 0 ? side.map(([d, y]): V2 => [Math.max(0.02, a41 - d), y]) : side.slice().reverse().map(([d, y]): V2 => [Math.min(F.len - 0.02, a41 + d), y]), 0.1, 0.42, C.hard, -0.3);
    slab(t, F.f, a41, 17.45, 2.4, 0.35, 0.2, C.white, 0.05); slab(t, F.f, a41, 17.8, 2.6, 0.5, 0.45, C.white, -0.2); slab(t, F.f, a41, 18.3, 2.95, 0.3, 0.8, C.white, -0.3);
    faceWindow(t, F, a41, 15.2, 0.72, 0.85, 0.05, FD);
    drawHoistBeam(t, F, a41, 18.65, {c: C.white, reach: 1.1, out: 0.05});
    stoop(t, F, H41.e(148.95), 2.1, 1.35, -1, {stone: C.hard, rail: C.iron}, 1.2);
  });

  // ---- 42: the white frieze -------------------------------------------------------------------------------------------------------------------------------------
  const H42 = house(42), b42 = [150.52, 152.0, 153.45].map(H42.e);
  const f42 = front('w222', H42.L, [[2.6, C.hard], [7.0, C.white], [99, C.h42]], [
    ...cells(b42, 1.1, [pair(7.4, 9.4), pair(10.35, 12.25)], SASH(2, 2)), at(H42.e(152.0), 2.3, [13.15, 14.65], SHOP(3)),
    at(H42.e(150.55), 1.18, [2.85, 6.4], SASH(2, 4)), at(H42.e(152.05), 1.12, [2.85, 6.4], SASH(2, 4)), at(H42.e(153.5), 0.92, [2.05, 6.4], DOOR(2.4)), at(H42.e(150.6), 1.35, [0.08, 2.1], SHOP(3)),
  ], (t, F) => {
    pui(t, F, [0.14, 1.67, 3.2, F.len - 0.14]);
    entablature(t, F, [15.2, 16.45, 16.95], C.white, {proj: 0.55, dentils: 0.4});
    disc(t, F.f, b42[1], 15.75, 0.2, 0.05, C.hard, 0.06);
    drawHoistBeam(t, F, b42[1], 17.0, {c: C.white, reach: 1.0, out: 0});
    stoop(t, F, H42.e(153.45), 2.0, 1.35, -1, {stone: C.hard, rail: C.iron}, 1.2);
  });

  // ---- the lane side of 34, from the back to the corner ------------------------------------------------------------------------------------------------------------
  const L1 = line(P(107.32, -13.9), P(107.32, 0.12));
  const f34s = front('n313', L1, [[99, C.h34]], cells([2.7, 5.5], 0.95, [pair(1.3, 3.2), ...rows34], two, 0.1), (t, F) => {
    entablature(t, F, [14.5, 15.35, 15.85], C.white, {proj: 0.6});
    for (let k = 1; k < 9; k++) slab(t, F.f, k * F.len / 9, 14.6, 0.2, 0.75, 0.3, C.white, 0);
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 14, eaves: 15.3, ridge: 17.6, run: 4.5, rear: 13}, 1: {depth: 14, eaves: 15.3, ridge: 17.6, run: 4.5, rear: 13},
    2: {depth: 13.5, eaves: 13.3, ridge: 16.0, run: 4.2, rear: 11}, 3: {depth: 13.5, eaves: 13.3, ridge: 16.0, run: 4.2, rear: 11},
    4: {depth: 14, eaves: 17.0, ridge: 17.6, run: 4.0, rear: 12}, 5: {depth: 14, eaves: 15.8, ridge: 16.8, run: 4.0, rear: 11},
    6: {depth: 14, eaves: 13.6, ridge: 16.6, run: 3.6, rear: 11}, 7: {depth: 11.8, eaves: 14.55, ridge: 17.0, across: true, acrossOnFront: true, rear: 10},
    8: {depth: 11.8, eaves: 16.4, ridge: 17.6, run: 4.0, rear: 10},
  }, {walls: [C.h34, C.h34, C.h36, C.h37, C.h38, C.h39, C.h40, C.h41, C.h42], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.door]}, [f34, f35, f36, f37, f38, f39, f40, f41, f42, f34s], [L0, L1]);
}
