import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, front, pair, windowKinds} from './canal-monument-row-kit';
import {corniceRun, gableFace} from './canal-gables';
import {at, archBand, entablature, headsAndSills, joinRow, leafOver, lightRow, quayRow, raiseRow, shopBay, shopFrame, type RowSource} from './quay-row-kit';
import source from './damstraat-36-44-footprints.json';

/**
 * Damstraat 36-44 (building coverage block F, 2026-12-22): five narrow old fronts, 17 m, with live shops on the street floor (David's yes of 22 December 2026).
 * Measured on rectified municipal panoramas, one for every 5 m of front (recording_2025-06-16_06-42-40, June 2025, 5.2 m away, at the scale
 * where neighbouring photos agree, 0.94); parts that stand before the wall are brought back to their own distance. From the left:
 *  - 44: white gable with hollow sides, a loft door and a hoist beam;
 *  - 42: white front under a boarded cornice, four floors of low windows;
 *  - 40: white front, a carved leaf over every window, a triple loft window under a tall cornice on consoles;
 *  - 38: cream front, twin windows with stained glass in one tall frame;
 *  - 36: wine-red painted brick; 36 and 38 share one bracketed cornice.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {stucco: 'ochre', cream: 'sandstone', b36: 'red', door: 'green', red: 'pink', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD} = windowKinds(C.dark, C.dark);
/** a raised surround and sill round a window */
const surround = (b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, c: Col) => { for (const sg of [-1, 1]) slab(b, F.f, s + sg * (w / 2 + 0.06), y0, 0.11, y1 - y0 + 0.1, 0.06, c, 0); slab(b, F.f, s, y1, w + 0.02, 0.1, 0.06, c, 0); slab(b, F.f, s, y0 - 0.12, w + 0.3, 0.12, 0.14, c, 0); };

export function buildDamstraat3644(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [2.875, -1.481], [-12.402, -9.678]), {L0, rings} = q; joinRow(q, rings, [0, 1, 2, 3, 4]);

  // ---- 44: the white gable
  const H44 = q.house(rings[0], 0, 3.74), b44 = [1.0, 2.7], r44 = [pair(5.05, 6.9), pair(7.85, 9.7)];
  const f44 = front('n28', H44.L, [[99, C.stucco]], [...cells(b44, 1.05, r44, SASHD(2, 2)), ...cells([1.12, 2.6], 0.85, [pair(10.35, 11.45)], SASHD(2, 1)), shopBay(0.3, 2.35, [0.12, 3.4], [3.6, 4.08]), at(2.85, 0.8, [0.1, 3.4], DOOR(2.3))], (t, F) => {
    shopFrame(t, F, [3.45, 4.15, 4.32], [[0.13, 0.24], [2.4, 0.1], [F.len - 0.2, 0.3]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.18});
    for (const s of b44) for (const [y0] of r44) slab(t, F.f, s, y0 - 0.11, 1.25, 0.11, 0.14, C.iron, 0); for (const s of [1.12, 2.6]) slab(t, F.f, s, 10.25, 1.0, 0.1, 0.14, C.iron, 0);
    const e = F.len - 0.03; gableFace(t, F.f, [[0.03, 11.62], [e, 11.62], [e, 11.8], [e - 0.3, 11.95], [e - 0.5, 12.3], [e - 0.68, 12.75], [e - 0.8, 13.2], [0.83, 13.2], [0.71, 12.75], [0.53, 12.3], [0.33, 11.95], [0.03, 11.8]], 0.35, C.stucco, 0.05, [{s: 1.87, w: 0.5, y: [12.02, 12.85], frame: C.dark, depth: 0.08}], C.dark);
    slab(t, F.f, 1.87, 13.2, 2.2, 0.1, 0.46, C.white, -0.34); slab(t, F.f, 1.87, 11.9, 0.7, 0.1, 0.16, C.iron, 0); for (const x of [0.2, F.len - 0.2]) slab(t, F.f, x, 11.8, 0.38, 0.09, 0.45, C.white, -0.33); drawHoistBeam(t, F, 1.87, 12.98, {c: C.white, reach: 1.1, out: 0.06});
  });

  // ---- 42: the boarded cornice
  const H42 = q.house(rings[1], 3.74, 7.31), b42 = [0.82, 2.65], r42 = [pair(3.98, 5.25), pair(5.75, 7.2), pair(8.05, 9.7), pair(10.4, 11.7)];
  const f42 = front('n28', H42.L, [[99, C.stucco]], [...cells(b42, 1.08, r42, SASHD(2, 2)), shopBay(0.3, 2.45, [0.12, 3.05], [3.18, 3.6]), at(2.98, 0.8, [0.1, 3.05], DOOR(2.3))], (t, F) => {
    shopFrame(t, F, [3.1, 3.68, 3.8], [[0.13, 0.24], [2.52, 0.12], [F.len - 0.1, 0.18]], {pier: C.white, fascia: C.white, cornice: C.hard}, {proj: 0.16}); slab(t, F.f, 1.38, 2.72, 2.2, 0.2, 0.5, C.red, 0.1);
    for (const s of b42) for (const [y0, y1] of r42) { slab(t, F.f, s, y0 - 0.09, 1.2, 0.09, 0.1, C.white, 0); poly(t, F.f, s, y1, [[-0.54, 0], [0.54, 0], [0.68, 0.32], [-0.68, 0.32]], 0.035, C.white, 0); }
    for (const [y, h, d] of [[11.98, 0.14, 0.14], [12.12, 0.24, 0.07], [12.36, 0.24, 0.1], [12.6, 0.26, 0.07], [12.86, 0.14, 0.24]]) longBand(t, F, 0, F.len, y, y + h, d, C.white); drawHoistBeam(t, F, 1.8, 12.7, {c: C.white, reach: 1.5, out: 0.1});
  });

  // ---- 40: the tall cornice
  const H40 = q.house(rings[2], 7.31, 10.92), b40 = [0.95, 2.82], r40 = [pair(4.7, 6.65), pair(7.4, 9.05), pair(9.85, 11.35)];
  const f40 = front('n28', H40.L, [[99, C.stucco]], [...cells(b40, 1.16, r40, SASHD(2, 2)), at(1.05, 0.62, [12.4, 13.3], SASHD(1, 1)), at(1.9, 0.95, [12.15, 13.3], SASHD(2, 1)), at(2.75, 0.62, [12.4, 13.3], SASHD(1, 1)), shopBay(0.3, 2.35, [0.12, 3.5], [3.68, 4.15]), at(2.92, 0.82, [0.1, 3.5], DOOR(2.35))], (t, F) => {
    shopFrame(t, F, [3.55, 4.22, 4.36], [[0.13, 0.24], [2.42, 0.1], [F.len - 0.13, 0.24]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.2}); for (const s of b40) for (const [y0, y1] of r40) { surround(t, F, s, 1.16, y0, y1, C.white); leafOver(t, F, s, y1 + 0.12, C.white); }
    longBand(t, F, 0.4, F.len - 0.4, 13.32, 13.44, 0.14, C.white); slab(t, F.f, 1.9, 12.03, 1.2, 0.11, 0.14, C.white, 0); for (const s of [1.05, 2.75]) slab(t, F.f, s, 12.28, 0.72, 0.11, 0.12, C.white, 0);
    for (const y of [4.9, 6.1, 7.6, 8.8, 10.1, 11.2, 12.5]) for (const [x0, x1] of [[0.02, 0.26], [F.len - 0.26, F.len - 0.02]]) longBand(t, F, x0, x1, y, y + 0.04, 0.045, C.hard);
    entablature(t, F, [13.62, 14.25, 14.85], C.white, {proj: 0.72, dentils: 0.24}); for (const s of [0.2, F.len - 0.2]) { slab(t, F.f, s, 13.45, 0.24, 0.85, 0.24, C.white, 0); slab(t, F.f, s, 13.85, 0.28, 0.45, 0.44, C.white, 0); } drawHoistBeam(t, F, 1.95, 14.0, {c: C.white, reach: 1.2, out: 0.1});
  });

  // ---- 38 and 36 under one cornice
  const crown = (t: BuildingTools, F: FR) => { entablature(t, F, [10.32, 10.72, 11.15], C.white, {proj: 0.5}); const n = Math.round(F.len / 0.4); for (let k = 0; k < n; k++) slab(t, F.f, (k + 0.5) * F.len / n, 10.6, 0.13, 0.17, 0.34, C.white, 0); for (const s of [F.len * 0.27, F.len * 0.73]) slab(t, F.f, s, 10.42, F.len * 0.38, 0.14, 0.09, C.white, 0); };
  const H38 = q.house(rings[3], 10.92, 14.14), r38 = [pair(4.55, 6.75), pair(7.85, 9.65)];
  const f38 = front('n28', H38.L, [[99, C.cream]], [...cells([1.02, 2.2], 0.96, r38, SASH(1, 2, {rows: 1, bars: [1.3]})), shopBay(0.25, 2.25, [0.12, 3.05], [3.2, 3.66]), at(2.72, 0.78, [0.1, 3.05], DOOR(2.3))], (t, F) => {
    shopFrame(t, F, [3.1, 3.72, 3.84], [[0.11, 0.2], [2.3, 0.1], [F.len - 0.07, 0.12]], {pier: C.white, fascia: C.iron, cornice: C.white}, {proj: 0.24}); slab(t, F.f, 1.25, 2.72, 2.1, 0.22, 0.55, C.red, 0.1);
    for (const sg of [-1, 1]) slab(t, F.f, 1.61 + sg * 1.2, 4.25, 0.2, 5.6, 0.1, C.cream, 0); for (const [y0, y1] of r38) { slab(t, F.f, 1.61, y0, 0.16, y1 - y0, 0.14, C.white, 0); slab(t, F.f, 1.61, y1 - 0.5, 0.24, 0.16, 0.2, C.white, 0); slab(t, F.f, 1.61, y0 - 0.14, 2.6, 0.14, 0.16, C.cream, 0); for (const s of [1.02, 2.2]) lightRow(t, F, s - 0.42, s + 0.42, y1 - 0.52, y1 - 0.08, 3, {frame: C.white, light: 'glass'}, -0.14); }
    slab(t, F.f, 1.61, 6.9, 2.6, 0.75, 0.06, C.cream, 0); slab(t, F.f, 1.61, 9.72, 2.8, 0.18, 0.2, C.cream, 0); archBand(t, F, 1.61, 9.92, 0.5, 0.22, C.white, 0.1, 0.16); for (const y of [4.7, 5.6, 6.5, 8.0, 8.9]) for (const [x0, x1] of [[0.02, 0.28], [F.len - 0.28, F.len - 0.02]]) longBand(t, F, x0, x1, y, y + 0.04, 0.045, C.hard); crown(t, F);
  });
  const H36 = q.house(rings[4], 14.14, 17.34), r36 = [pair(5.05, 6.95), pair(7.85, 9.8)];
  const f36 = front('n28', H36.L, [[4.0, C.white], [99, C.b36]], [...cells([0.92, 2.4], 0.98, r36, SASH(1, 2, {rows: 1, bars: [1.28]})), at(0.65, 0.78, [0.1, 3.4], DOOR(2.4)), shopBay(1.15, 2.95, [0.12, 3.4], [3.6, 3.96])], (t, F) => {
    shopFrame(t, F, [3.45, 3.98, 4.12], [[0.12, 0.2], [1.1, 0.08], [F.len - 0.12, 0.2]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.22}); headsAndSills(t, F, [0.92, 2.4], 0.98, r36, C.b36, C.white); for (const s of [0.92, 2.4]) for (const [, y1] of r36) lightRow(t, F, s - 0.42, s + 0.42, y1 - 0.58, y1 - 0.08, 2, {frame: C.white, light: 'glass'}, -0.14); crown(t, F);
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 4.5, eaves: 11.55, ridge: 12.0, across: true}, 1: {depth: 6, eaves: 12.9, ridge: 13.8, run: 2}, 2: {depth: 5, eaves: 14.8, ridge: 15.2, run: 2}, 3: {depth: 7, eaves: 11.1, ridge: 12.2, run: 3}, 4: {depth: 7, eaves: 11.1, ridge: 12.2, run: 3},
  }, {walls: [C.stucco, C.stucco, C.stucco, C.cream, C.b36], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.iron, C.door, C.iron, C.iron]}, [f44, f42, f40, f38, f36], [L0]);
}
