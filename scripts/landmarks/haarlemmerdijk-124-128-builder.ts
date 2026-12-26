import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {gableFace, gableSeat, type V2} from './canal-gables';
import {archBand, at, dormer, entablature, fan, ironRail, joinRow, lightRow, quayRow, raiseRow, shopBay, shopFrame, stoop, surround, wallAnchors, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-124-128-footprints.json';

/**
 * Haarlemmerdijk 124-128 (building coverage block F, 2026-12-22): three houses on the north-east side up to the Buiten Dommersstraat, 13.8 m,
 * with live shops at 128 and 124 (David's yes of 22 December 2026). Measured on rectified municipal panoramas (b_20241211_1256_Track12,
 * December 2024; the side street on recording_2025-07-03_06-23-16_00009). From the left:
 *  - 128: ochre brick of 1913, three iron balconies one over another, a stair tower beside the cornice, a white shop front with a pointed
 *    tracery light and the door in a porch;
 *  - 126: dark brown brick, red sashes and doors, no shop;
 *  - 124: red-brown stepped gable with white copings, keys and bands; its white side has the stoop of Buiten Dommersstraat 36-38.
 * 130 has its own live-shop model. Rear walls are inferred.
 */
const C = {b128: 'bronze', b126: 'pink', b124: 'red', wine: 'brick', side: 'sandstone', foot: 'blue', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHW, DOOR: DOORW} = windowKinds(C.wine, C.dark), TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
/** an iron balcony on two brackets */
const balcony = (b: BuildingTools, F: FR, s: number, w: number, y: number) => {
  slab(b, F.f, s, y - 0.14, w, 0.14, 0.62, C.hard, 0); for (const sg of [-1, 1]) { slab(b, F.f, s + sg * (w / 2 - 0.16), y - 0.42, 0.14, 0.28, 0.42, C.hard, 0); slab(b, F.f, s + sg * (w / 2 - 0.03), y, 0.05, 0.86, 0.56, C.iron, 0.02); }
  ironRail(b, F, s, w - 0.08, y + 0.02, 0.84, C.iron, 0.54);
};

export function buildHaarlemmerdijk124128(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, corner: V2 = [1.728, 15.069], back: V2 = [10.648, 5.1], q = quayRow(raw, [-8.345, 5.581], corner), {L0, P, rings} = q, X = [0, 3.88, 7.6, 13.84];
  // the side on the Buiten Dommersstraat bends a few centimetres: one straight wall
  rings[2] = rings[2].filter(p => ![[5.578, 10.89], [6.353, 10.047], [9.408, 6.73], [9.296, 6.624]].some(v => Math.hypot(p[0] - v[0], p[1] - v[1]) < 0.02));
  joinRow(q, rings, [0, 1, 2]);

  // ---- 128
  const H128 = q.house(rings[0], X[0], X[1]), low128: [number, number][] = [pair(5.1, 6.7), pair(7.95, 9.62), pair(10.95, 12.5)];
  const f128 = front('n223', H128.L, [[4.55, C.iron], [99, C.b128]], [...low128.flatMap(y => [at(0.45, 0.42, y, SASH(1, 2)), at(2.22, 0.42, y, SASH(1, 2)), at(3.24, 0.72, y, SASH(1, 2))]), ...[4.72, 7.72, 10.72].map((y, k) => at(1.3, 0.92, [y + 0.06, low128[k][1] + 0.08], SASH(2, 2))), shopBay(0.34, 2.21, [0.6, 2.42], [4.14, 4.42]), at(2.415, 0.3, [0.1, 2.42], DOOR(1.95)), shopBay(2.62, 3.56, [0.6, 2.42]), at(2.92, 1.1, [2.66, 3.62], SASH(4, 2))], (t, F) => {
    // the white shop front: pilasters on blue-grey feet, the pointed tracery over the window
    longBand(t, F, 0.02, F.len - 0.02, 3.98, 4.1, 0.24, C.white); longBand(t, F, 0, F.len, 4.44, 4.56, 0.3, C.iron); for (const s of [0.17, F.len - 0.17]) { slab(t, F.f, s, 0.02, 0.32, 0.92, 0.2, C.foot, 0); slab(t, F.f, s, 0.94, 0.26, 3.04, 0.14, C.white, 0); slab(t, F.f, s, 4.1, 0.24, 1.0, 0.2, C.hard, 0); }
    slab(t, F.f, 1.21, 0.04, 1.7, 0.36, 0.2, C.white, 0); slab(t, F.f, 1.21, 0.4, 1.66, 0.22, 0.08, C.foot, 0); slab(t, F.f, 1.21, 0.64, 1.74, 0.08, 0.16, C.white, 0); slab(t, F.f, 2.22, 0.03, 0.16, 3.95, 0.12, C.white, 0); slab(t, F.f, 1.21, 2.46, 1.72, 0.1, 0.14, C.white, 0);
    lightRow(t, F, 0.42, 2.1, 2.56, 3.44, 6, {frame: C.white, light: 'glass'}); lightRow(t, F, 0.42, 2.1, 3.48, 3.94, 2, {frame: C.white, light: 'glass'}); for (const sg of [-1, 1]) archBand(t, F, 1.26 + sg * 0.42, 2.9, 0.84, 0.46, C.white, 0.07, 0.07, 0.1);
    for (const y of [2.5, 3.66]) slab(t, F.f, 2.95, y, 1.24, 0.1, 0.12, C.white, 0); lightRow(t, F, 2.4, 3.5, 3.76, 3.96, 1, {frame: C.white, light: 'glass'});
    // stone heads with ears, sills, balconies
    for (const [y0, y1] of low128) { longBand(t, F, 0.12, F.len - 0.14, y1 + 0.1, y1 + 0.26, 0.06, C.hard); for (const [s, w] of [[0.45, 0.56], [2.22, 0.56], [3.24, 0.9]]) slab(t, F.f, s, y0 - 0.1, w, 0.1, 0.13, C.hard, 0); }
    for (const y of [4.72, 7.72, 10.72]) balcony(t, F, 1.3, 1.24, y);
    // the cornice on brackets beside the stair tower with its loft door
    entablature(t, F, [13.55, 13.8, 14.45], C.white, {proj: 0.66, t0: 0, t1: 2.5}); for (const s of [0.3, 0.95, 1.6, 2.25]) slab(t, F.f, s, 13.32, 0.09, 0.5, 0.4, C.white, 0);
    slab(t, F.f, 3.16, 13.95, 1.24, 2.35, 2.7, C.b128, -2.64); slab(t, F.f, 3.2, 16.3, 1.46, 0.1, 2.95, C.hard, -2.82); slab(t, F.f, 3.24, 13.9, 0.78, 1.5, 0.05, C.frame, 0.06); slab(t, F.f, 3.24, 13.98, 0.28 * 2.2, 1.34, 0.05, C.dark, 0.1); slab(t, F.f, 3.24, 13.96, 0.06, 1.38, 0.05, C.frame, 0.14); drawHoistBeam(t, F, 3.24, 15.6, {c: C.iron, reach: 1.0, out: 0.08});
  });

  // ---- 126
  const H126 = q.house(rings[1], X[1], X[2]), b126 = [0.95, 2.58], y126 = [pair(4.72, 6.44), pair(7.12, 8.5)];
  const f126 = front('n223', H126.L, [[4.3, C.white], [99, C.b126]], [...y126.flatMap(y => b126.map(s => at(s, 1.12, y, SASHW(2, 2), {head: {spring: y[1] - 0.12, segmental: true}}))), at(0.62, 0.7, [0.1, 3.86], DOORW(2.1)), at(1.83, 1.2, [0.85, 2.25], SASHW(1, 1)), at(1.83, 1.2, [2.42, 3.86], SASHW(1, 1)), at(3.1, 0.74, [0.1, 3.86], DOORW(2.1))], (t, F) => {
    longBand(t, F, 0, F.len, 4.02, 4.14, 0.12, C.white); longBand(t, F, 0, F.len, 4.14, 4.3, 0.26, C.white); slab(t, F.f, 1.83, 0.03, 1.4, 0.3, 0.07, C.hard, 0); slab(t, F.f, 1.83, 0.74, 1.34, 0.08, 0.12, C.white, 0);
    for (const s of b126) for (const y of y126) { surround(t, F, s, 1.12, [y[0], y[1] - 0.06], C.white); archBand(t, F, s, y[1] + 0.06, 1.3, 0.14, C.b126, 0.28, 0.07); } wallAnchors(t, F, [[0.1, 6.75], [1.76, 6.75], [3.6, 6.75]], C.iron, 0.36);
    entablature(t, F, [9.02, 9.66, 10.5], C.white, {proj: 0.56}); dormer(t, F, 1.8, 10.5, 1.2, 0.98, TRIM, {lights: 2, out: -0.2}); drawHoistBeam(t, F, 1.84, 11.85, {c: C.white, reach: 1.5, out: 0.05});
  });

  // ---- 124: the stepped gable
  const H124 = q.house(rings[2], X[2], X[3]), a124 = 3.1, b124 = [1.3, a124, 4.93], y124 = [pair(4.86, 6.44), pair(7.34, 8.48)], e = H124.L.L - 0.03;
  const stepsOut: V2[] = [[2.62, 9.55], [2.18, 10.28], [1.8, 11.12], [1.4, 11.94], [0.98, 12.82], [0.58, 13.68], [0.22, 14.46]];
  const f124 = front('n223', H124.L, [[4.3, C.white], [99, C.b124]], [...cells(b124, 1.14, y124, SASH(3, 2)), shopBay(0.41, 2.98, [0.74, 3.42], [3.52, 3.78]), shopBay(3.48, 4.48, [0.1, 3.42]), shopBay(4.98, 5.89, [0.76, 3.42])], (t, F) => {
    shopFrame(t, F, [3.84, 4.06, 4.32], [[0.24, 0.4], [3.14, 0.34], [4.74, 0.3], [F.len - 0.18, 0.3]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.26, x1: F.len - 0.02}); slab(t, F.f, 1.74, 0.03, 2.4, 0.2, 0.08, C.hard, 0); for (const [s, w] of [[1.74, 2.4], [5.42, 0.96]]) slab(t, F.f, s, 0.62, w, 0.1, 0.16, C.white, 0); slab(t, F.f, 1.74, 0.74, 0.08, 2.68, 0.08, C.white, 0);
    longBand(t, F, 0.4, 5.9, 3.78, 3.86, 0.42, C.iron);
    // white bands between relieving arches with white keys
    for (const [x0, x1] of [[0, 0.62], [1.98, 2.42], [3.78, 4.25], [5.61, F.len]]) longBand(t, F, x0, x1, 6.58, 6.9, 0.05, C.white);
    for (const s of b124) { archBand(t, F, s, 6.66, 1.46, 0.24, C.b124, 0.26, 0.08); slab(t, F.f, s, 6.84, 0.24, 0.32, 0.12, C.white, 0); for (const y of y124) { surround(t, F, s, 1.14, y, C.white); slab(t, F.f, s, y[0] - 0.2, 1.36, 0.1, 0.16, C.hard, 0); } }
    wallAnchors(t, F, [[2.2, 9.1], [4.02, 9.1], [2.2, 6.95], [4.02, 6.95]], C.iron, 0.36);
    const right: V2[] = [], left: V2[] = []; let y0 = 8.92;
    for (const [x, y] of stepsOut) { right.push([a124 + x, y0], [a124 + x, y]); left.push([a124 - x, y0], [a124 - x, y]); y0 = y; }
    const gable: V2[] = [[0.03, 8.92], [0.03, 8.86], [e, 8.86], [e, 8.92], ...right, ...left.reverse()].filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 0.001) as V2[];
    gableFace(t, F.f, gable, 0.35, C.b124, 0.05, [{s: a124, w: 1.2, y: [9.86, 11.1], head: 'flat', cols: 2, frame: C.frame, ring: {w: 0.09, c: C.white}}]);
    // copings on the steps
    const tread = [e - a124, ...stepsOut.map(p => p[0]), 0], tops = [8.92, ...stepsOut.map(p => p[1])];
    for (let k = 0; k < tops.length; k++) { const x1 = tread[k], x0 = tread[k + 1]; if (k === tops.length - 1) slab(t, F.f, a124, tops[k], x1 * 2 + 0.16, 0.14, 0.52, C.white, -0.4); else for (const sg of [-1, 1]) slab(t, F.f, a124 + sg * (x0 + x1 + 0.08) / 2, tops[k], x1 - x0 + 0.06, 0.14, 0.52, C.white, -0.4); }
    longBand(t, F, a124 - 2.1, a124 + 2.1, 9.62, 9.76, 0.11, C.white); longBand(t, F, a124 - 0.95, a124 + 0.95, 11.72, 11.84, 0.11, C.white); archBand(t, F, a124, 11.2, 1.34, 0.12, C.b124, 0.22, 0.06, 0.05); slab(t, F.f, a124, 12.3, 0.26, 0.42, 0.14, C.white, 0.05); drawHoistBeam(t, F, a124, 13.3, {c: C.iron, reach: 0.9, out: 0.06});
  });

  // ---- 124's white side on the Buiten Dommersstraat
  const LS = line(corner, back), ys = [pair(2.8, 4.42), pair(5.76, 7.06)];
  const fs = front('n133', LS, [[99, C.side]], [at(1.24, 1.12, [0.8, 3.9], SASH(1, 3)), at(5.95, 0.86, [1.26, 4.4], DOOR(1.95)), at(5.92, 0.5, [6.45, 7.0], SASH(1, 1)), ...cells([7.82, 9.85], 1.14, ys, SASH(3, 2)), at(7.6, 0.9, [1.3, 1.9], SASH(3, 1)), at(12.3, 0.9, [5.8, 7.0], SASH(2, 2))], (t, F) => {
    slab(t, F.f, 1.24, 0.66, 1.36, 0.1, 0.13, C.white, 0); for (const s of [7.82, 9.85]) for (const y of ys) { surround(t, F, s, 1.14, y, C.white); slab(t, F.f, s, y[1] + 0.12, 1.42, 0.08, 0.13, C.hard, 0); }
    stoop(t, F, 5.95, 1.24, 1.1, 0, {stone: C.hard, rail: C.iron}); slab(t, F.f, 5.95, 4.48, 1.1, 0.1, 0.12, C.white, 0); wallAnchors(t, F, [[0.55, 7.3], [1.65, 7.3], [3.5, 7.3], [5.4, 7.3], [3.5, 4.72]], C.iron, 0.55);
    longBand(t, F, 0.4, F.len - 0.05, 8.48, 8.64, 0.1, C.white); longBand(t, F, 0.4, F.len - 0.05, 8.64, 8.78, 0.24, C.white);
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 9.5, eaves: 13.86, ridge: 14.0, run: 3}, 1: {depth: 9.5, eaves: 10.4, ridge: 12.6, run: 4}, 2: {depth: 11, eaves: 8.8, ridge: 12.4, across: true, acrossOnFront: true, steps: [gableSeat(P(X[2], 0), P(X[3], 0), 8.8)]},
  }, {walls: [C.b128, C.b126, C.b124], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.white, C.wine, C.white, C.iron]}, [f128, f126, f124, fs], [L0, LS]);
}
