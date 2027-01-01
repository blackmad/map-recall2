import type {BuildingTools} from './cultural-builders';
import {disc, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {front, pair, windowKinds} from './canal-monument-row-kit';
import {bellGable, gableSeat, type V2} from './canal-gables';
import {archBand, at, entablature, fan, ironRail, joinRow, quayRow, raiseRow, ribbon, stoop, surround, type RowSource} from './quay-row-kit';
import source from './binnenkant-43-50-footprints.json';

/**
 * Binnenkant 43-50 (monument ensemble Binnenkant / Prins Hendrikkade, 2026-12-23): eight canal houses on the Waalseilandsgracht, 44.8 m of front.
 * Measured on rectified municipal panoramas, one for every 5 m (b_20250108_1349_Track09, January 2025, 6 m off, bare trees). From the left:
 *  - 43 (1774): grey-brown brick, french windows behind scrolled iron rails; 44 (1763): red-brown brick, five floors, one balcony;
 *  - 45 (1875): black brick, many-paned sashes, a cornice on consoles, an oval in the light over the door; 46 (1748): the cream plastered front;
 *  - 47 (1739): dark brick over a cream rusticated ground floor, a white band with hoods, a high cornice on consoles;
 *  - 48: slate-grey bell gable over an old wooden front with two tall double windows and two doors; 49 (1885): black brick with white bands and hoods
 *    under a wide timber gable on brackets; 50 (1647): narrow, red-brown, a white door case with a cross light.
 * The year stone of 49 is a plain panel; rear walls are inferred (no panorama reaches the courts).
 */
const C = {h43: 'brick', h44: 'red', black: 'greyBrick', cream: 'ochre', h47: 'pink', h48: 'bronze', base: 'blue', leaf: 'green', wood: 'gold', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);

export function buildBinnenkant4350(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-7.835, 4.775], [24.915, 35.285]), {L0, P} = q, X = [0, 4.6, 9.27, 15.6, 21.78, 28.13, 34.41, 40.72, 44.76];
  const back = [16.17, 24.3, 17.33, 34.4, 21.2, 14.8, 11.8, 9.34], rings = back.map((d, i) => [P(X[i], 0), P(X[i + 1], 0), P(X[i + 1], -d), P(X[i], -d)]); joinRow(q, rings, rings.map((_, i) => i));
  const house = (i: number) => q.house(rings[i], X[i], X[i + 1]);
  const consoles = (t: BuildingTools, F: FR, ss: number[], y: number) => { for (const s of ss) { slab(t, F.f, s, y - 0.12, 0.17, 0.5, 0.2, C.white, 0); slab(t, F.f, s, y + 0.38, 0.2, 0.5, 0.4, C.white, 0); } };
  const anchors = (t: BuildingTools, F: FR, ss: number[], ys: number[]) => { for (const s of ss) for (const y of ys) slab(t, F.f, s, y, 0.05, 0.44, 0.07, C.iron, 0); };

  // ---- 43
  const H43 = house(0), w43: [number, number][] = [[0.95, 0.98], [2.17, 1.08], [3.68, 1.08]], y43 = [pair(7.5, 10.1), pair(11.1, 12.84), pair(14.0, 15.34)];
  const f43 = front('w223', H43.L, [[2.6, C.hard], [99, C.h43]], [...w43.flatMap(([s, w]) => y43.map((y, k) => at(s, w, y, SASHD(2, k ? 2 : 3)))), at(0.92, 0.98, [2.86, 6.4], SASHD(1, 2)), at(2.35, 1.08, [2.86, 6.4], SASHD(1, 2)), at(3.8, 0.9, [2.04, 4.22], DOORD(2.1)), at(3.8, 0.86, [5.1, 6.4], SASHD(1, 1)), at(0.9, 0.8, [0.42, 1.6], SASHD(3, 1)), at(3.86, 0.96, [0.06, 1.66], DOORD(1.5))], (t, F) => {
    longBand(t, F, 0, F.len, 2.56, 2.78, 0.1, C.hard); longBand(t, F, 0, F.len, 7.02, 7.3, 0.14, C.white); for (const [s, w] of w43) { ironRail(t, F, s, w, 7.52, 0.62, C.iron, 0.05); for (const y of y43) { fan(t, F, s, y[1], w + 0.06, C.h43, 0.26); slab(t, F.f, s, y[0] - 0.09, w + 0.14, 0.09, 0.1, C.hard, 0); } }
    for (const [s, w] of [[0.92, 0.98], [2.35, 1.08], [3.8, 0.9]]) { surround(t, F, s, w, [s > 3 ? 5.1 : 2.96, 6.4], C.white); fan(t, F, s, 6.52, w + 0.1, C.h43, 0.3); } slab(t, F.f, 3.8, 4.26, 0.98, 0.76, 0.05, C.white, 0); for (const s of [3.28, 4.32]) slab(t, F.f, s, 2.04, 0.1, 3.0, 0.07, C.white, 0);
    entablature(t, F, [15.9, 16.42, 16.98], C.white, {proj: 0.55}); drawHoistBeam(t, F, 2.1, 16.98, {c: C.white, reach: 1.5, out: 0.1}); stoop(t, F, 3.8, 1.84, 1.5, -1, {stone: C.hard, rail: C.iron});
  });

  // ---- 44
  const H44 = house(1), w44: [number, number][] = [[1.0, 1.06], [2.33, 0.92], [3.7, 1.06]], y44 = [pair(5.86, 7.94), pair(8.72, 10.5), pair(11.5, 13.4), pair(14.06, 15.42)];
  const f44 = front('w223', H44.L, [[2.5, C.base], [99, C.h44]], [...w44.flatMap(([s, w]) => y44.map(y => at(s, w, y, SASHD(2, 2)))), ...w44.slice(0, 2).map(([s, w]) => at(s, w, [2.72, 5.1], SASHD(1, 2))), at(3.7, 1.1, [2.04, 4.84], DOORD(2.2)), at(1.05, 1.36, [0.3, 2.06], DOORD(1.6))], (t, F) => {
    for (const [s, w] of w44) for (const y of y44) { surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.1, C.h44, 0.2); } for (const [s, w] of w44.slice(0, 2)) surround(t, F, s, w, [2.72, 5.1], C.white); slab(t, F.f, 3.7, 4.86, 1.3, 0.1, 0.1, C.hard, 0);
    slab(t, F.f, 2.33, 8.34, 1.16, 0.1, 0.4, C.iron, 0); ironRail(t, F, 2.33, 1.1, 8.44, 0.86, C.iron, 0.34); for (const sg of [-1, 1]) slab(t, F.f, 2.33 + sg * 0.56, 9.2, 0.04, 0.05, 0.36, C.iron, 0); anchors(t, F, [0.16, 1.66, 3.02, 4.5], [8.1, 10.8, 13.56]);
    entablature(t, F, [15.94, 16.5, 17.1], C.white, {proj: 0.55}); stoop(t, F, 3.6, 1.8, 1.9, -1, {stone: C.hard, rail: C.iron});
  });

  // ---- 45
  const H45 = house(2), b45 = [1.28, 3.08, 4.92], y45 = [pair(6.62, 9.4), pair(10.54, 13.0), pair(14.16, 15.86)];
  const f45 = front('w223', H45.L, [[2.42, C.hard], [99, C.black]], [...b45.flatMap(s => y45.map((y, k) => at(s, 1.3, y, SASHD(4, k === 2 ? 4 : 6, {bar: 0.035})))), ...b45.slice(1).map(s => at(s, 1.3, [2.62, 5.6], SASHD(3, 4))), at(1.24, 1.24, [1.98, 4.06], DOORD(2.0)), at(1.24, 1.24, [4.3, 5.6], SASHD(1, 1)), at(3.08, 1.24, [0.7, 1.9], SASHD(4, 2)), at(4.92, 1.36, [0.1, 1.9], DOORD(1.7))], (t, F) => {
    for (const s of b45) for (const y of y45) { surround(t, F, s, 1.3, y, C.white); fan(t, F, s, y[1] + 0.12, 1.44, C.black, 0.2); } for (const s of b45.slice(1)) surround(t, F, s, 1.3, [2.62, 5.6], C.white); longBand(t, F, 0, F.len, 2.3, 2.46, 0.1, C.hard);
    for (const s of [0.54, 1.94]) slab(t, F.f, s, 1.98, 0.12, 3.68, 0.08, C.white, 0); for (const [y, h] of [[4.1, 0.16], [5.62, 0.14]]) slab(t, F.f, 1.24, y, 1.52, h, 0.12, C.white, 0); ribbon(t, F, Array.from({length: 13}, (_, k): V2 => [1.24 + 0.46 * Math.cos(k * Math.PI / 6), 4.94 + 0.42 * Math.sin(k * Math.PI / 6)]), 0.05, 0.04, C.iron, -0.02); slab(t, F.f, 1.24, 4.34, 0.05, 1.22, 0.04, C.iron, -0.02);
    anchors(t, F, [0.28, 2.18, 4.0, 6.0], [5.9, 9.78, 13.42]); entablature(t, F, [16.3, 16.9, 17.6], C.white, {proj: 0.55}); consoles(t, F, [0.28, 2.18, 4.0, 6.05], 16.3); drawHoistBeam(t, F, 2.9, 17.0, {c: C.white, reach: 1.4, out: 0.1}); stoop(t, F, 1.24, 1.78, 2.0, 1, {stone: C.hard, rail: C.iron});
  });

  // ---- 46
  const H46 = house(3), b46 = [1.18, 3.08, 5.04], y46 = [pair(6.62, 9.34), pair(11.0, 13.0), pair(14.52, 16.0)];
  const f46 = front('w223', H46.L, [[99, C.cream]], [...b46.flatMap(s => y46.map(y => at(s, 1.28, y, SASHD(2, 2)))), ...b46.slice(0, 2).map(s => at(s, 1.32, [2.64, 5.28], SASHD(1, 2))), at(5.04, 1.32, [1.94, 5.3], DOORD(2.0)), at(1.14, 1.2, [0.1, 1.8], DOORD(1.6)), at(3.08, 1.36, [0.86, 1.72], SASHD(2, 1))], (t, F) => {
    longBand(t, F, 0, 4.2, 2.26, 2.46, 0.12, C.hard); for (const s of b46) for (const y of y46) slab(t, F.f, s, y[0] - 0.13, 1.46, 0.13, 0.13, C.hard, 0); for (let k = 0; k < 11; k++) longBand(t, F, 0, F.len, [5.66, 6.16, 9.78, 10.3, 10.74, 13.42, 13.9, 14.24, 16.3, 5.42, 6.4][k], [5.68, 6.18, 9.8, 10.32, 10.76, 13.44, 13.92, 14.26, 16.32, 5.44, 6.42][k], 0.03, C.hard);
    slab(t, F.f, 3.05, 0.42, 1.7, 0.08, 0.5, C.wood, 0.1); for (const y of [0.56, 0.7]) slab(t, F.f, 3.05, y, 1.7, 0.09, 0.05, C.wood, 0.1); for (const sg of [-1, 1]) slab(t, F.f, 3.05 + sg * 0.78, 0.02, 0.08, 0.62, 0.46, C.wood, 0.1); slab(t, F.f, 2.24, 1.72, 0.2, 0.34, 0.24, C.iron, 0.02);
    entablature(t, F, [16.5, 17.1, 17.76], C.white, {proj: 0.6, dentils: 0.3}); drawHoistBeam(t, F, 2.96, 17.0, {c: C.white, reach: 1.4, out: 0.1}); stoop(t, F, 5.04, 1.9, 1.7, 0, {stone: C.hard, rail: C.iron});
  });

  // ---- 47
  const H47 = house(4), b47 = [1.22, 3.16, 5.08], y47 = [pair(7.12, 10.0), pair(11.72, 14.3), pair(15.66, 17.2)];
  const f47 = front('w223', H47.L, [[2.36, C.hard], [6.3, C.cream], [99, C.h47]], [...b47.flatMap(s => y47.map(y => at(s, 1.22, y, SASH(2, 2)))), ...b47.slice(1).map(s => at(s, 1.2, [2.6, 5.3], SASHD(1, 2))), at(1.22, 1.3, [1.94, 5.16], DOORD(2.1)), at(3.2, 1.3, [0.52, 1.7], SASHD(2, 1)), at(5.3, 0.62, [0.06, 1.6], DOOR(1.5))], (t, F) => {
    longBand(t, F, 0, F.len, 2.28, 2.44, 0.12, C.hard); for (const s of [0.24, 2.18, 4.12, 6.08]) for (let k = 0; k < 9; k++) slab(t, F.f, s, 2.5 + k * 0.37, s > 6 || s < 1 ? 0.44 : 0.56, 0.31, 0.06, C.cream, 0); for (const s of b47) slab(t, F.f, s, 5.42, 0.26, 0.42, 0.11, C.white, 0); longBand(t, F, 0, F.len, 6.0, 6.1, 0.12, C.white); longBand(t, F, 0, F.len, 6.1, 6.34, 0.26, C.white);
    for (const s of b47) { slab(t, F.f, s, 6.56, 1.4, 0.36, 0.08, C.white, 0); ironRail(t, F, s, 1.2, 7.16, 0.6, C.iron, 0.06); for (const y of y47) surround(t, F, s, 1.22, y, C.white); archBand(t, F, s, 10.12, 1.5, 0.14, C.white, 0.18, 0.12); slab(t, F.f, s, 11.18, 1.6, 0.16, 0.26, C.white, 0); slab(t, F.f, s, 11.34, 1.44, 0.1, 0.16, C.white, 0); slab(t, F.f, s, 10.62, 1.0, 0.14, 0.13, C.white, 0.0); fan(t, F, s, 14.42, 1.36, C.h47, 0.28); archBand(t, F, s, 17.32, 1.42, 0.12, C.white, 0.16, 0.1); }
    ironRail(t, F, b47[1], 1.2, 11.74, 0.54, C.iron, 0.06); ironRail(t, F, b47[1], 1.2, 15.7, 0.54, C.iron, 0.06); longBand(t, F, 0, F.len, 10.44, 11.06, 0.07, C.white); entablature(t, F, [17.62, 18.3, 19.0], C.white, {proj: 0.62}); consoles(t, F, [0.2, 2.19, 4.12, 6.15], 17.6); anchors(t, F, [0.24, 2.19, 4.12, 6.1], [15.0]); stoop(t, F, 1.22, 1.9, 1.8, 0, {stone: C.hard, rail: C.iron});
  });

  // ---- 48
  const H48 = house(5), w48: [number, number][] = [[1.25, 1.44], [3.04, 0.84], [4.86, 1.46]], y48 = [pair(8.14, 10.26), pair(11.42, 13.4), pair(14.82, 16.16)], a48 = 3.1, e48 = H48.L.L - 0.03;
  const f48 = front('w223', H48.L, [[2.34, C.base], [99, C.h48]], [...w48.flatMap(([s, w]) => y48.map((y, k) => at(s, w, y, SASHD(w > 1 ? 4 : 2, k === 2 ? 3 : 4, {bar: 0.035})))), ...[1.17, 2.57].map(s => at(s, 1.14, [2.52, 6.8], SASHD(2, 5))), ...[3.86, 5.2].map(s => at(s, 1.0, [1.74, 4.12], DOORD(2.3))), ...[3.86, 5.2].map(s => at(s, 1.0, [4.34, 6.62], SASHD(1, 1))), at(0.86, 0.96, [0.06, 1.62], DOOR(1.4)), at(2.5, 0.9, [0.42, 1.5], SASH(2, 1))], (t, F) => {
    longBand(t, F, 0, F.len, 2.3, 2.44, 0.1, C.base); for (const [s, w] of w48) for (const y of y48) { surround(t, F, s, w, y, C.white); slab(t, F.f, s, y[0] + 0.3, w, 0.04, 0.05, C.white, 0.02); }
    for (const s of [0.54, 1.87, 3.23, 4.53, 5.78]) slab(t, F.f, s, s > 3 ? 1.74 : 2.46, 0.13, s > 3 ? 5.06 : 4.4, 0.1, C.white, 0); for (const s of [3.86, 5.2]) { slab(t, F.f, s, 4.16, 1.16, 0.14, 0.09, C.white, 0); const y = 5.86; ribbon(t, F, Array.from({length: 11}, (_, k): V2 => [s + 0.36 * Math.cos(k * Math.PI / 5), y + 0.6 * Math.sin(k * Math.PI / 5)]), 0.05, 0.04, C.iron, -0.02); archBand(t, F, s, 4.4, 0.86, 0.7, C.iron, 0.05, 0.04, -0.02); disc(t, F.f, s, y, 0.1, 0.05, C.iron, -0.02); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.16, 2.2, 0.05, 1.5, 0.04, C.iron, 0); }
    entablature(t, F, [6.86, 7.4, 7.84], C.white, {proj: 0.36, dentils: 0.24}); for (const s of [0.22, F.len - 0.22]) { slab(t, F.f, s, 7.0, 0.2, 0.7, 0.26, C.white, 0); slab(t, F.f, s, 6.6, 0.12, 0.42, 0.14, C.white, 0); }
    bellGable(t, F.f, {axis: a48, x0: 0.03, x1: e48, shoulderY: 17.0, neckHalf: 1.12, clawTopY: 19.0, corniceHalf: 1.42, corniceY: 20.0, corniceH: 0.2, apexY: 20.96, crown: 'segment', thick: 0.45}, {brick: C.h48, stone: C.white, footY: 16.6, feet: {kind: 'carved', w: 0.7, h: 0.5}, band: 0.13, lights: [{s: a48 - 0.04, w: 0.78, y: [17.36, 18.76], head: 'flat', cols: 2, rows: 2, frame: C.dark, ring: {w: 0.09, c: C.white}}]});
    drawHoistBeam(t, F, a48, 19.3, {c: C.white, reach: 1.4, out: 0.06}); anchors(t, F, [0.3, 2.42, 3.8, 5.96], [10.5, 13.6]); stoop(t, F, 4.7, 1.6, 2.7, -1, {stone: C.base, rail: C.iron});
  });

  // ---- 49
  const H49 = house(6), b49 = [1.4, 3.1, 5.02], y49 = [pair(6.12, 8.66), pair(9.86, 12.24)], a49 = 3.1, L49 = H49.L.L;
  const f49 = front('w223', H49.L, [[1.66, C.black], [2.1, C.white], [99, C.black]], [...b49.flatMap(s => y49.map(y => at(s, 1.26, y, SASH(2, 2)))), ...b49.slice(0, 2).map(s => at(s, 1.26, [2.2, 4.9], SASH(1, 2))), at(5.04, 1.36, [0.3, 4.92], DOORD(2.2)), at(a49, 0.94, [13.5, 14.96], SASH(2, 1)), at(1.92, 0.36, [13.86, 14.7], SASH(1, 1)), at(4.28, 0.36, [13.86, 14.7], SASH(1, 1))], (t, F) => {
    const hood = (s: number, y: number) => { archBand(t, F, s, y, 1.5, 0.3, C.white, 0.2, 0.14); slab(t, F.f, s, y + 0.34, 0.24, 0.36, 0.2, C.white, 0); }; for (const s of b49) { hood(s, 5.02); hood(s, 8.78); slab(t, F.f, s, 12.26, 1.44, 0.2, 0.1, C.white, 0); for (const y of y49) surround(t, F, s, 1.26, y, C.white); }
    for (const [y, h] of [[3.76, 0.17], [5.0, 0.2], [7.6, 0.17], [8.78, 0.2], [11.5, 0.17], [9.66, 0.14], [5.9, 0.16]]) for (const [s0, s1] of [[0, 0.62], [2.16, 2.34], [3.86, 4.24], [5.82, F.len]]) longBand(t, F, s0, s1, y, y + h, 0.12, C.white); longBand(t, F, 0, 4.26, 1.62, 2.12, 0.1, C.white); longBand(t, F, 0, F.len, 12.5, 12.68, 0.14, C.white); for (const s of [4.3, 5.9]) slab(t, F.f, s, 1.62, 0.36, 0.5, 0.14, C.white, 0);
    for (const s of b49.slice(0, 2)) { poly(t, F.f, s, 0.2, [[-0.68, 0], [0.68, 0], ...Array.from({length: 7}, (_, k): V2 => [0.68 * Math.cos(k * Math.PI / 6), 0.36 + 0.66 * Math.sin(k * Math.PI / 6)])], 0.05, C.white, 0); for (let k = 1; k < 6; k++) { const a = k * Math.PI / 6; poly(t, F.f, s, 0.24, [[-0.03, 0], [0.03, 0], [0.6 * Math.cos(a) + 0.02, 0.32 + 0.56 * Math.sin(a)], [0.6 * Math.cos(a) - 0.02, 0.34 + 0.56 * Math.sin(a)]], 0.035, C.iron, 0.05); } }
    // the year stone's plain panel, the loft window's white case
    slab(t, F.f, a49, 12.78, 1.6, 0.56, 0.1, C.white, 0); slab(t, F.f, a49, 12.86, 1.36, 0.4, 0.04, C.black, 0.1); for (const sg of [-1, 1]) { slab(t, F.f, a49 + sg * 0.58, 13.4, 0.2, 1.8, 0.13, C.white, 0); slab(t, F.f, a49 + sg * 1.18, 13.66, 0.56, 0.12, 0.1, C.white, 0); slab(t, F.f, a49 + sg * 1.18, 14.76, 0.56, 0.12, 0.1, C.white, 0); } slab(t, F.f, a49, 15.02, 1.4, 0.2, 0.2, C.white, 0);
    // the timber gable: verge boards a metre out on brackets, a flat top, a white arch before the wall, the hoist's own little roof
    const verge = (dy: number, th: number): V2[] => [[-0.16, 12.86 + dy], [2.2, 16.3 + dy], [L49 - 2.2, 16.3 + dy], [L49 + 0.0, 12.86 + dy], [L49 + 0.0, 12.86 + dy + th], [L49 - 2.12, 16.3 + dy + th], [2.12, 16.3 + dy + th], [-0.16, 12.86 + dy + th]];
    poly(t, F.f, 0, 0, verge(0.2, 0.16).map(([x, y]): V2 => [Math.max(0.01, x), y]), 1.0, C.slate, -0.1); poly(t, F.f, 0, 0, verge(-0.12, 0.3).map(([x, y]): V2 => [Math.max(0.01, x), y]), 0.09, C.white, 0.92);
    ribbon(t, F, Array.from({length: 11}, (_, k): V2 => { const a = Math.PI * k / 10; return [a49 - 2.2 * Math.cos(a), 13.3 + 2.76 * Math.sin(a)]; }), 0.24, 0.1, C.white, 0.78);
    for (const s of [0.2, 0.72, L49 - 0.72, L49 - 0.2]) { slab(t, F.f, s, 11.9, 0.12, 1.5, 0.14, C.white, 0); poly(t, F.f, s, 12.7, [[-0.06, 0], [0.06, 0], [0.06, 0.16], [-0.06, 0.16]], 0.9, C.white, 0); slab(t, F.f, s, 12.4, 0.1, 0.32, 0.45, C.white, 0); }
    slab(t, F.f, a49, 16.5, 0.72, 0.86, 1.1, C.white, 0); poly(t, F.f, a49, 17.36, [[-0.46, 0], [0.46, 0], [0.24, 0.32], [-0.24, 0.32]], 1.24, C.slate, 0); drawHoistBeam(t, F, a49, 15.5, {c: C.white, reach: 1.5, out: 0.1}); stoop(t, F, 5.04, 0.3, 1.3, 0, {stone: C.hard});
  });

  // ---- 50
  const H50 = house(7), w50: [number, number][] = [[1.12, 0.98], [2.94, 1.34]], y50 = [pair(6.3, 8.5), pair(9.36, 11.16)], top50: Win[] = [at(0.92, 0.62, [12.08, 13.24], SASH(1, 2)), at(2.02, 1.3, [12.08, 13.24], SASH(2, 1)), at(3.28, 0.7, [12.08, 13.24], SASH(1, 2))];
  const f50 = front('w223', H50.L, [[99, C.h44]], [...w50.flatMap(([s, w]) => y50.map(y => at(s, w, y, SASH(2, 3)))), ...top50, at(1.42, 1.5, [1.64, 5.48], SASH(3, 6)), at(3.24, 0.98, [0.54, 2.72], DOORD(2.0)), at(3.24, 0.92, [3.9, 5.46], SASH(2, 2)), at(3.24, 0.92, [2.84, 3.72], SASH(1, 1)), at(0.72, 0.8, [0.1, 0.96], SASHD(2, 1)), at(2.0, 0.44, [0.32, 0.72], SASH(1, 1))], (t, F) => {
    for (const [s, w] of w50) for (const y of y50) { surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.14, C.h44, 0.24); } slab(t, F.f, 2.1, 11.94, 3.24, 0.13, 0.12, C.white, 0); slab(t, F.f, 2.1, 13.26, 3.24, 0.12, 0.08, C.white, 0); ironRail(t, F, 2.02, 1.3, 12.1, 0.62, C.iron, 0.06);
    surround(t, F, 1.42, 1.5, [1.64, 5.48], C.white); longBand(t, F, 0, F.len, 5.72, 6.0, 0.14, C.white); for (const s of [2.58, 3.9]) { slab(t, F.f, s, 0.54, 0.24, 5.1, 0.12, C.white, 0); slab(t, F.f, s, 5.5, 0.32, 0.24, 0.2, C.white, 0); } for (const y of [2.74, 3.74]) slab(t, F.f, 3.24, y, 1.08, 0.1, 0.08, C.white, 0);
    for (const sg of [-1, 1]) poly(t, F.f, 3.24, 3.28, [[-0.4, sg * -0.36], [-0.36, sg * -0.4], [0.4, sg * 0.36], [0.36, sg * 0.4]].map(([x, y]): V2 => [x, y]), 0.03 + (sg > 0 ? 0.01 : 0), C.white, -0.03); anchors(t, F, [0.2, 2.06, 3.86], [8.8, 11.4]);
    entablature(t, F, [13.6, 14.24, 14.94], C.white, {proj: 0.6}); drawHoistBeam(t, F, 1.9, 14.3, {c: C.white, reach: 1.4, out: 0.1}); stoop(t, F, 3.24, 0.5, 1.4, 0, {stone: C.hard});
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 11, eaves: 16.85, ridge: 17.8, run: 2.6, rear: 8}, 1: {depth: 12, eaves: 17.0, ridge: 17.4, run: 2.6, rear: 9}, 2: {depth: 12, eaves: 17.5, ridge: 17.9, run: 2.6, rear: 12}, 3: {depth: 13, eaves: 17.7, ridge: 19.4, run: 3, rear: 10},
    4: {depth: 13, eaves: 18.9, ridge: 19.8, run: 3, rear: 10}, 5: {depth: 12, eaves: 17.0, ridge: 19.3, across: true, acrossOnFront: true, rear: 9, steps: [gableSeat(P(X[5], 0), P(X[6], 0), 16.6)]}, 6: {depth: 11.7, eaves: 12.9, ridge: 17.4, across: true, acrossOnFront: true}, 7: {depth: 9.3, eaves: 14.9, ridge: 15.6, run: 2.6},
  }, {walls: [C.h43, C.h44, C.black, C.cream, C.h47, C.h48, C.black, C.h44], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.leaf, C.leaf, C.leaf, C.iron, C.iron, C.leaf, C.iron, C.leaf], plainLeaves: true}, [f43, f44, f45, f46, f47, f48, f49, f50], [L0]);
}
