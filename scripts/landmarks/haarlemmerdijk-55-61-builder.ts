import type {BuildingTools} from './cultural-builders';
import {letters, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {bellGable, corniceRun, gableFace, gableSeat} from './canal-gables';
import {at, dormer, entablature, fan, headsAndSills, joinRow, lightRow, quayRow, raiseRow, ribbon, shopBay, shopFrame, stoop, surround, wallAnchors, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-55-61-footprints.json';

/**
 * Haarlemmerdijk 55-61 (building coverage block F, 2026-12-22): four houses on the south-west side, 23 m, with live shops on the street
 * floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front (b_20241211_1256_Track12,
 * December 2024; the side of 61 from recording_2025-06-17_08-04-10); parts that stand before the wall are brought back to their own
 * distance. From the left:
 *  - 55: brown brick, a wide white cornice between scrolled brackets, a dormer with a hoist beam, stone consoles beside the shop;
 *  - 57: orange brick round one white window wall over two floors;
 *  - 59: a bell gable painted dark grey over a dark shop front with cream posts;
 *  - 61: a black spout gable over an oak cafe front, its side wall white plaster with a stoop.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {b55: 'bronze', b57: 'red', b59: 'greyBrick', b61: 'pink', cream: 'ochre', oak: 'gold', shade: 'blue', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), {DOOR: DOORO} = windowKinds(C.oak, C.dark), TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
const pins = (b: BuildingTools, F: FR, at: [number, number][]) => wallAnchors(b, F, at, C.iron, 0.75);

export function buildHaarlemmerdijk5561(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [10.278, -6.061], [-6.568, -21.756]), {L0, P, rings} = q;
  joinRow(q, rings, [0, 1, 2, 3]);
  const X = [0, 5.62, 10.75, 15.87, 23.02];

  // ---- 55
  const H55 = q.house(rings[0], X[0], X[1]), b55 = [0.9, 2.68, 4.46], y55 = [pair(4.42, 6.4), pair(7.25, 8.8)];
  const f55 = front('n43', H55.L, [[3.86, C.cream], [99, C.b55]], [...cells(b55, 1.08, y55, SASHD(2, 2)), at(0.58, 0.74, [0.1, 3.2], DOORD(2.42)), at(1.52, 0.78, [0.1, 3.2], DOORD(2.42)), shopBay(2.14, 5.12, [0.5, 3.26], [3.4, 3.72])], (t, F) => {
    shopFrame(t, F, [3.34, 3.74, 3.9], [[1.05, 0.12], [2.02, 0.14]], {pier: C.cream, fascia: C.cream, cornice: C.cream}, {proj: 0.24, x0: 0.16, x1: F.len - 0.16}); slab(t, F.f, 3.62, 0.04, 2.95, 0.42, 0.14, C.cream, 0);
    // the stone consoles beside the shop, a ball on each
    for (const s of [0.11, F.len - 0.13]) { slab(t, F.f, s, 0.02, 0.2, 2.5, 0.16, C.hard, 0); for (const [y, h, d] of [[2.52, 0.5, 0.22], [3.02, 0.6, 0.3], [3.62, 0.42, 0.24]]) slab(t, F.f, s, y, 0.22, h, d, C.hard, 0); slab(t, F.f, s, 4.04, 0.26, 0.1, 0.3, C.hard, 0); slab(t, F.f, s, 4.14, 0.16, 0.26, 0.2, C.hard, 0); }
    headsAndSills(t, F, b55, 1.08, y55, C.b55, C.white); for (const s of b55) for (const y of y55) surround(t, F, s, 1.08, y, C.white); pins(t, F, [[1.78, 8.95], [3.56, 8.95], [0.16, 8.6], [5.3, 6.2]]);
    entablature(t, F, [9.6, 10.18, 10.72], C.white, {proj: 0.62}); for (const s of [0.16, F.len - 0.18]) { slab(t, F.f, s, 9.45, 0.24, 0.35, 0.2, C.white, 0); slab(t, F.f, s, 9.8, 0.26, 0.42, 0.34, C.white, 0); }
    dormer(t, F, 2.62, 10.72, 1.2, 1.0, TRIM, {flat: true, lights: 2, out: -0.1}); drawHoistBeam(t, F, 2.62, 12.0, {c: C.hard, reach: 1.3, out: 0.08});
  });

  // ---- 57: the white window wall
  const H57 = q.house(rings[1], X[1], X[2]), b57 = [1.23, 2.6, 3.97], y57 = [pair(4.72, 6.22), pair(7.5, 9.0)];
  const f57 = front('n43', H57.L, [[4.02, C.shade], [99, C.b57]], [...cells(b57, 1.16, y57, SASH(2, 2, {bars: undefined})), shopBay(0.35, 3.72, [0.6, 2.86], [3.2, 3.62], 0.08), at(4.38, 0.76, [0.1, 2.86], DOORD(2.35))], (t, F) => {
    longBand(t, F, 0, F.len, 4.02, 4.14, 0.1, C.hard); longBand(t, F, 0, F.len, 4.14, 4.34, 0.26, C.hard); slab(t, F.f, 2.04, 0.04, 3.5, 0.5, 0.08, C.shade, 0); slab(t, F.f, 2.04, 0.54, 3.5, 0.07, 0.14, C.white, 0); for (const s of [0.28, 1.5, 2.45, 3.8]) slab(t, F.f, s, 0.6, 0.09, 2.3, 0.08, C.white, 0); slab(t, F.f, 2.04, 2.88, 3.6, 0.09, 0.08, C.white, 0); slab(t, F.f, 2.04, 2.42, 3.44, 0.07, 0.07, C.white, 0);
    for (let k = 0; k < 4; k++) slab(t, F.f, 0.545 + k * 1.37, 4.5, 0.17, 4.74, 0.12, C.hard, 0); slab(t, F.f, 2.6, 9.06, 4.28, 0.18, 0.14, C.hard, 0); slab(t, F.f, 2.6, 4.46, 4.28, 0.18, 0.18, C.hard, 0);
    for (const s of b57) { slab(t, F.f, s, 6.3, 1.2, 1.12, 0.06, C.white, 0); for (const sg of [-1, 1]) ribbon(t, F, [[s - sg * 0.52, 6.45], [s + sg * 0.52, 7.28]], 0.02, 0.075, C.hard); for (const [y0, y1] of y57) slab(t, F.f, s, y0 + (y1 - y0) * 0.68, 1.16, 0.09, 0.06, C.white, -0.08); }
    entablature(t, F, [9.42, 9.62, 9.98], C.white, {proj: 0.52}); drawHoistBeam(t, F, 2.55, 9.72, {c: C.iron, reach: 1.1, out: 0.5});
  });

  // ---- 59: the bell gable
  const H59 = q.house(rings[2], X[2], X[3]), b59 = [1.42, 3.62], a59 = 2.56;
  const f59 = front('n43', H59.L, [[4.0, C.iron], [99, C.b59]], [...cells(b59, 1.06, [pair(4.95, 6.52)], SASHD(3, 3)), shopBay(0.3, 3.78, [0.72, 2.92], [3.98, 4.22], 0.1), at(4.42, 0.68, [0.1, 3.85], DOORD(2.45))], (t, F) => {
    for (const s of [0.16, 1.44, 2.5, 3.9]) { slab(t, F.f, s, 0.02, 0.17, 0.62, 0.15, C.cream, 0); slab(t, F.f, s, 0.64, 0.14, 3.3, 0.12, C.cream, 0); } slab(t, F.f, F.len - 0.1, 0.02, 0.18, 3.92, 0.12, C.cream, 0); for (const [s, w] of [[0.8, 1.14], [3.2, 1.26]]) slab(t, F.f, s, 0.04, w, 0.62, 0.1, C.cream, 0);
    lightRow(t, F, 0.24, 3.84, 3.0, 3.86, 6, {frame: C.iron, light: 'glass'}); longBand(t, F, 0, F.len, 3.92, 4.24, 0.09, C.cream); longBand(t, F, 0, F.len, 4.24, 4.38, 0.24, C.cream);
    for (const s of b59) { surround(t, F, s, 1.06, [4.95, 6.52], C.cream); fan(t, F, s, 6.66, 1.2, C.b59, 0.24); } pins(t, F, [[0.3, 6.7], [2.5, 6.2], [4.8, 6.7]]);
    bellGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: a59, neckHalf: 0.7, shoulderY: 8.32, clawTopY: 10.7, corniceY: 11.3, corniceH: 0.22, corniceHalf: 0.92, apexY: 12.08, thick: 0.35, crown: 'segment'}, {brick: C.b59, stone: C.cream, frame: C.frame, footY: 7.12, feet: {kind: 'scroll', r: 0.24}, band: 0.09, lights: [{s: a59, w: 2.4, y: [7.42, 8.86], cols: 2, rows: 2, frame: C.dark, depth: 0.01, ring: {w: 0.12, c: C.cream}}, {s: a59, w: 0.56, y: [9.62, 10.26], frame: C.cream, depth: 0.01}]}); slab(t, F.f, a59, 7.42, 0.1, 1.44, 0.07, C.cream, 0.02);
    drawHoistBeam(t, F, a59 + 0.05, 11.2, {c: C.cream, reach: 1.15, out: 0.06});
  });

  // ---- 61: the spout gable over the cafe
  const H61 = q.house(rings[3], X[3], X[4]), b61 = [1.32, 3.52, 5.72], y61 = [pair(3.88, 5.62), pair(6.62, 7.94)], a61 = 3.52;
  const f61 = front('n43', H61.L, [[3.5, C.oak], [99, C.b61]], [...cells(b61, 1.4, [y61[0]], SASHD(4, 4)), ...cells([b61[0], b61[2]], 1.4, [y61[1]], SASHD(4, 3)), at(a61, 1.34, [6.42, 7.94], SASHD(2, 2)), shopBay(0.36, 5.86, [0.62, 2.92], [3.04, 3.32]), at(6.5, 0.8, [0.1, 2.9], DOORO(2.2))], (t, F) => {
    longBand(t, F, 0, F.len, 2.98, 3.36, 0.1, C.oak); longBand(t, F, 0, F.len, 3.36, 3.5, 0.24, C.oak); for (const s of [0.16, 1.62, 3.06, 4.5, 5.98, F.len - 0.1]) slab(t, F.f, s, 0.55, 0.16, 2.42, 0.13, C.oak, 0); slab(t, F.f, 3.1, 0.03, 5.9, 0.5, 0.12, C.cream, 0); slab(t, F.f, 3.1, 0.53, 5.9, 0.08, 0.18, C.oak, 0);
    // the porch brackets and the two lamps
    ribbon(t, F, [[6.08, 2.3], [6.22, 2.66], [6.6, 2.94]], 0.09, 0.16, C.oak); for (const s of [0.1, 6.08]) { slab(t, F.f, s, 3.42, 0.05, 0.05, 0.5, C.iron, 0); slab(t, F.f, s, 3.0, 0.16, 0.3, 0.16, C.cream, 0.36); slab(t, F.f, s, 3.3, 0.24, 0.12, 0.24, C.iron, 0.32); }
    for (const s of b61) { surround(t, F, s, 1.4, y61[0], C.white); surround(t, F, s, s === a61 ? 1.34 : 1.4, s === a61 ? [6.42, 7.88] : [6.62, 7.88], C.white); } slab(t, F.f, a61, 6.92, 1.34, 0.05, 0.08, C.iron, 0); pins(t, F, [[2.42, 6.1], [4.62, 6.1]]);
    gableFace(t, F.f, [[0.03, 8.02], [F.len - 0.03, 8.02], [F.len - 0.03, 8.72], [6.38, 8.74], [4.02, 12.68], [4.02, 13.45], [3.08, 13.45], [3.08, 12.68], [0.76, 8.74], [0.03, 8.72]], 0.35, C.b61, 0.05, [{s: a61, w: 1.3, y: [8.78, 9.9], cols: 2, rows: 2, frame: C.frame, depth: 0.01, sill: C.white}, {s: a61, w: 0.58, y: [10.58, 11.44], frame: C.frame, depth: 0.01}]);
    slab(t, F.f, a61 + 0.02, 13.45, 1.04, 0.09, 0.46, C.hard, -0.3); for (const s of [0.4, F.len - 0.42]) slab(t, F.f, s, 8.72, 0.78, 0.08, 0.46, C.hard, -0.3); ribbon(t, F, [[0.76, 8.76], [3.06, 12.7]], 0.07, 0.42, C.b61, -0.3); ribbon(t, F, [[4.04, 12.7], [6.38, 8.76]], 0.07, 0.42, C.b61, -0.3); drawHoistBeam(t, F, a61 + 0.1, 12.95, {c: C.white, reach: 1.2, out: 0.06});
  });

  // ---- the white side of 61
  const LS = line([-6.568, -21.756], [-16.485, -11.198]), yS = {lo: pair(1.1, 3.42), hi: pair(4.72, 6.05)};
  const fs = front('n313', LS, [[0.75, C.iron], [99, C.white]], [at(2.66, 1.06, [0.85, 3.12], SASHD(3, 4)), at(6.85, 0.86, [0.62, 3.4], DOORD(2.3)), at(6.82, 0.44, [4.92, 5.56], SASHD(1, 1)), at(8.86, 1.02, yS.lo, SASHD(3, 4)), at(8.86, 1.02, yS.hi, SASHD(3, 3)), at(10.7, 1.02, [1.4, 3.75], SASHD(3, 4)), at(10.7, 1.02, [5.0, 6.45], SASHD(3, 3)), at(12.72, 0.86, [0.62, 3.7], DOORD(2.35))], (t, F) => {
    for (const [s, w, y] of [[2.66, 1.06, [0.85, 3.12]], [8.86, 1.02, yS.lo], [8.86, 1.02, yS.hi], [10.7, 1.02, [1.4, 3.75]], [10.7, 1.02, [5.0, 6.45]], [6.82, 0.44, [4.92, 5.56]]] as [number, number, [number, number]][]) surround(t, F, s, w, y, C.cream);
    longBand(t, F, 0.05, 11.45, 7.48, 7.74, 0.07, C.white); corniceRun(t, F.f, 0.05, 11.45, 7.74, 0.16, 0.2, C.hard); slab(t, F.f, 7.55, 0.8, 0.09, 6.7, 0.09, C.hard, 0); pins(t, F, [[0.7, 5.8], [2.35, 5.8], [4.3, 5.8], [6.1, 6.2], [8.05, 6.2], [9.82, 6.2], [4.2, 3.2], [6.1, 3.35], [11.55, 4.0]]);
    // the oak front turns the corner
    slab(t, F.f, 0.68, 2.98, 1.3, 0.38, 0.1, C.oak, 0); slab(t, F.f, 0.68, 3.36, 1.34, 0.14, 0.2, C.oak, 0); for (const s of [0.12, 1.24]) slab(t, F.f, s, 0.1, 0.18, 2.88, 0.13, C.oak, 0); slab(t, F.f, 0.68, 0.5, 0.94, 2.44, 0.05, C.dark, 0); letters(t, F.f, 'calisto', 0.62, 3.06, 0.1, 0.036, 0.02, C.cream);
    for (const s of [6.85, 12.72]) { stoop(t, F, s, 0.6, 1.25, 0, {stone: C.hard}, 0.95); slab(t, F.f, s, 3.42, 1.08, 0.1, 0.1, C.cream, 0); }
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 10.5, eaves: 10.66, ridge: 13.4, run: 2.8}, 1: {depth: 10.5, eaves: 9.94, ridge: 11.7, run: 2.8}, 2: {depth: 10, eaves: 8.32, ridge: 10.1, across: true, acrossOnFront: true, steps: [gableSeat(P(X[2], 0), P(X[3], 0), 7.12)]}, 3: {depth: 11.5, eaves: 8.0, ridge: 11.1, across: true, acrossOnFront: true, rear: 4.2, steps: [gableSeat(P(X[3], 0), P(X[4], 0), 8.0)]},
  }, {walls: [C.b55, C.b57, C.b59, C.white], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.iron, C.iron, C.oak, C.iron]}, [f55, f57, f59, f61, fs], [L0, LS]);
}
