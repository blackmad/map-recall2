import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {bellGable, corniceRun, gableSeat} from './canal-gables';
import {at, dormer, entablature, fan, headsAndSills, joinRow, lightRow, quayRow, raiseRow, shopBay, shopFrame, surround, wallAnchors, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-64-78-footprints.json';

/**
 * Haarlemmerdijk 64-78 (building coverage block F, 2026-12-22): five houses on the north-east side, 29 m, with live shops on the street
 * floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front (b_20241211_1256_Track12,
 * December 2024; 68, which stood in scaffolding then, from TMX7316010203-002620 of 2022; the side of 64 from recording_2025-06-17_08-04-10);
 * parts that stand before the wall are brought back to their own distance. From the left:
 *  - 74-78: a wide front painted charcoal with bands of cream windows over a chain shop under a steel awning box;
 *  - 70: brown brick, a white cornice with a small hoist dormer, cream shop front;
 *  - 68: a bell gable with carved shoulders, white shop front with a slatted upper light;
 *  - 66: tall sashes under a double white cornice with little frieze lights, black and white shop front;
 *  - 64: the corner house, a bell gable with carved lions, a black awning that turns the corner, white plaster on the side street.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {b74: 'greyBrick', b70: 'bronze', b68: 'red', b64: 'pink', cream: 'ochre', steel: 'sandstone', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), {SASH: SASHC} = windowKinds(C.cream, C.dark), TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
const pins = (b: BuildingTools, F: FR, at: [number, number][]) => wallAnchors(b, F, at, C.iron, 0.55);

export function buildHaarlemmerdijk6478(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-21.938, -13.461], [-0.779, 6.099]), {L0, P, rings} = q;
  joinRow(q, rings, [4, 3, 2, 1, 0]);
  const X = [0, 8.47, 12.79, 17.26, 21.77, 28.81];

  // ---- 74-78
  const H74 = q.house(rings[4], X[0], X[1]), b74 = [2.35, 6.38], y74 = [pair(4.95, 6.95), pair(8.2, 10.2)];
  const f74 = front('n223', H74.L, [[4.2, C.steel], [99, C.b74]], [...b74.flatMap((s, k) => y74.map(y => at(s, k ? 2.78 : 3.12, y, SASHC(3, 2)))), at(0.98, 0.9, [0.1, 2.35], DOOR(2.05)), shopBay(2.5, 7.95, [0.4, 2.56], [2.9, 3.34], 0.4)], (t, F) => {
    longBand(t, F, 0, F.len, 3.2, 4.12, 0.22, C.steel); longBand(t, F, 0, F.len, 4.12, 4.22, 0.27, C.hard); longBand(t, F, 0, F.len, 2.96, 3.2, 0.1, C.iron); longBand(t, F, 0, F.len, 2.62, 2.96, 0.16, C.steel); slab(t, F.f, 4.4, 2.86, 4.0, 0.54, 0.36, C.white, 0); for (let k = 1; k < 11; k++) slab(t, F.f, k * F.len / 11, 3.22, 0.025, 0.88, 0.235, C.hard, 0);
    for (const [s, w] of [[0.2, 0.4], [1.98, 0.9], [F.len - 0.22, 0.44]]) slab(t, F.f, s, 0.02, w, 2.6, 0.07, C.steel, 0); slab(t, F.f, 5.22, 0.03, 5.5, 0.34, 0.08, C.hard, 0); slab(t, F.f, 5.42, 0.37, 0.12, 2.24, 0.1, C.steel, 0);
    for (const [k, s] of b74.entries()) for (const y of y74) { surround(t, F, s, k ? 2.78 : 3.12, y, C.cream); for (const sg of [-1, 1]) slab(t, F.f, s + sg * (k ? 0.72 : 0.8), y[0], 0.1, 2, 0.05, C.cream, -0.05); }
    longBand(t, F, 0, F.len, 11.36, 11.46, 0.1, C.iron); slab(t, F.f, F.len - 0.12, 4.3, 0.1, 7.0, 0.1, C.steel, 0);
  });

  // ---- 70
  const H70 = q.house(rings[3], X[1], X[2]), b70 = [1.16, 3.08], y70 = [pair(4.88, 6.36), pair(7.38, 8.86)];
  const f70 = front('n223', H70.L, [[4.1, C.cream], [99, C.b70]], [...cells(b70, 1.16, y70, SASHD(3, 3)), shopBay(0.36, 2.72, [0.62, 2.66], [3.72, 3.98]), at(3.3, 0.72, [0.1, 3.55], DOORD(2.35))], (t, F) => {
    shopFrame(t, F, [3.62, 4.02, 4.18], [[0.16, 0.26], [2.86, 0.13], [F.len - 0.2, 0.36]], {pier: C.cream, fascia: C.cream, cornice: C.cream}, {proj: 0.26}); lightRow(t, F, 0.3, 2.78, 2.74, 3.56, 3, {frame: C.iron, light: 'glass'}); slab(t, F.f, 1.1, 0.04, 1.5, 0.52, 0.09, C.cream, 0); slab(t, F.f, 1.92, 0.5, 0.09, 2.2, 0.1, C.iron, 0);
    headsAndSills(t, F, b70, 1.16, y70, C.b70, C.white); for (const s of b70) for (const y of y70) surround(t, F, s, 1.16, y, C.white);
    entablature(t, F, [9.28, 9.66, 10.16], C.white, {proj: 0.6}); dormer(t, F, 2.12, 10.16, 0.72, 0.62, TRIM, {out: -0.1}); drawHoistBeam(t, F, 2.12, 11.0, {c: C.hard, reach: 1.3, out: 0.06});
  });

  // ---- 68: the bell gable that stood in scaffolding in 2024
  const H68 = q.house(rings[2], X[2], X[3]), b68 = [1.4, 3.38], a68 = 2.42;
  const f68 = front('n223', H68.L, [[4.08, C.white], [99, C.b68]], [...cells(b68, 1.16, [pair(5.0, 6.56)], SASHD(3, 3)), shopBay(0.46, 3.2, [0.6, 2.44], [3.72, 3.98], 0.1), at(3.72, 0.7, [0.1, 3.05], DOORD(2.42))], (t, F) => {
    shopFrame(t, F, [3.62, 4.02, 4.16], [[0.16, 0.28], [F.len - 0.16, 0.3]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.24}); lightRow(t, F, 0.34, 4.1, 3.16, 3.56, 5, {frame: C.iron, light: 'glass'}); slab(t, F.f, 2.22, 2.5, 3.8, 0.08, 0.1, C.white, 0); slab(t, F.f, 2.22, 3.08, 3.8, 0.08, 0.1, C.white, 0); slab(t, F.f, 2.3, 2.58, 1.86, 0.5, 0.05, C.dark, 0); for (let k = 0; k < 7; k++) slab(t, F.f, 1.42 + k * 0.295, 2.58, 0.075, 0.5, 0.1, C.white, 0); slab(t, F.f, 0.82, 2.58, 0.84, 0.5, 0.05, C.dark, 0);
    for (const s of [1.3, 3.28]) slab(t, F.f, s, 0.04, 0.1, 2.5, 0.12, C.white, 0); slab(t, F.f, 2.3, 0.04, 1.86, 0.55, 0.1, C.white, 0);
    headsAndSills(t, F, b68, 1.16, [pair(5.0, 6.56)], C.b68, C.white); for (const s of b68) surround(t, F, s, 1.16, [5.0, 6.56], C.white); fan(t, F, a68, 9.0, 2.5, C.b68, 0.24, 0.05); pins(t, F, [[2.4, 5.6], [0.3, 6.7], [4.2, 6.7]]);
    bellGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: a68, neckHalf: 0.76, shoulderY: 9.62, clawTopY: 11.45, corniceY: 11.86, corniceH: 0.2, corniceHalf: 0.94, apexY: 12.5, thick: 0.35, crown: 'segment'}, {brick: C.b68, stone: C.white, frame: C.frame, footY: 7.22, feet: {kind: 'carved', w: 0.72, h: 0.5}, band: 0.11, lights: [{s: a68, w: 2.26, y: [7.42, 8.86], cols: 2, rows: 2, frame: C.dark, depth: 0.01, ring: {w: 0.12, c: C.white}}, {s: a68, w: 0.66, y: [9.6, 10.5], frame: C.white, depth: 0.01, ring: {w: 0.08, c: C.white}}]}); slab(t, F.f, a68, 7.42, 0.1, 1.44, 0.07, C.white, 0.02);
    drawHoistBeam(t, F, a68, 11.7, {c: C.cream, reach: 1.25, out: 0.06});
  });

  // ---- 66: the double cornice
  const H66 = q.house(rings[1], X[3], X[4]), b66 = [1.2, 3.32], y66 = [pair(4.85, 6.8), pair(7.72, 9.76)];
  const f66 = front('n223', H66.L, [[4.5, C.white], [99, C.b64]], [...cells(b66, 1.3, y66, SASHD(3, 3)), shopBay(0.32, 3.96, [0.42, 2.6], [4.1, 4.4], 0.12)], (t, F) => {
    longBand(t, F, 0, F.len, 4.04, 4.46, 0.09, C.white); longBand(t, F, 0, F.len, 4.46, 4.6, 0.28, C.white); for (const s of [0.12, F.len - 0.14]) slab(t, F.f, s, 0.02, 0.2, 4.02, 0.12, C.iron, 0); slab(t, F.f, F.len - 0.36, 0.02, 0.22, 4.02, 0.08, C.white, 0); slab(t, F.f, 2.14, 2.62, 3.72, 0.12, 0.2, C.iron, 0); lightRow(t, F, 0.26, 4.0, 2.76, 3.96, 6, {frame: C.iron, light: 'glass'}); slab(t, F.f, 1.5, 0.04, 2.4, 0.4, 0.09, C.iron, 0); for (const s of [2.72, 3.74]) slab(t, F.f, s, 0.44, 0.09, 2.18, 0.1, C.iron, 0);
    headsAndSills(t, F, b66, 1.3, y66, C.b64, C.white); for (const s of b66) for (const y of y66) surround(t, F, s, 1.3, y, C.white);
    longBand(t, F, 0, F.len, 10.22, 10.36, 0.1, C.white); longBand(t, F, 0, F.len, 10.36, 10.5, 0.3, C.white); longBand(t, F, 0, F.len, 10.5, 11.04, 0.06, C.white); for (const s of [0.9, 2.25, 3.6]) { slab(t, F.f, s, 10.6, 0.72, 0.36, 0.12, C.dark, 0); slab(t, F.f, s, 10.6, 0.05, 0.36, 0.16, C.white, 0); }
    entablature(t, F, [11.04, 11.24, 11.9], C.white, {proj: 0.62, dentils: 0.2});
  });

  // ---- 64: the corner house
  const H64 = q.house(rings[0], X[4], X[5]), b64 = [1.36, 3.42, 5.42], y64 = [pair(5.0, 6.52), pair(7.58, 9.02)], a64 = 3.46;
  const f64 = front('n223', H64.L, [[4.12, C.iron], [99, C.b64]], [...cells(b64, 1.22, y64, SASH(1, 2)), shopBay(0.36, 5.0, [0.45, 2.94], [3.5, 3.82], 0.16), at(5.78, 0.92, [0.1, 2.94], DOORD(2.3))], (t, F) => {
    longBand(t, F, 0, F.len, 3.0, 4.1, 0.08, C.iron); slab(t, F.f, F.len / 2, 3.42, F.len, 0.5, 0.15, C.iron, 0); longBand(t, F, 0, F.len, 4.12, 4.3, 0.12, C.white); longBand(t, F, 0, F.len, 4.3, 4.46, 0.34, C.white); for (const s of [0.16, 5.16, 6.44]) slab(t, F.f, s, 0.02, 0.24, 2.96, 0.09, C.b64, 0); slab(t, F.f, F.len - 0.18, 0.02, 0.34, 2.96, 0.09, C.b64, 0); slab(t, F.f, 2.68, 0.04, 4.6, 0.38, 0.09, C.white, 0); slab(t, F.f, 2.68, 2.96, 4.7, 0.1, 0.6, C.iron, 0); slab(t, F.f, 2.68, 2.72, 4.7, 0.24, 0.04, C.iron, 0.56);
    headsAndSills(t, F, b64, 1.22, y64, C.b64, C.white); for (const s of b64) for (const y of y64) surround(t, F, s, 1.22, y, C.white); pins(t, F, [[0.38, 9.2], [2.4, 9.25], [4.42, 9.25], [6.5, 9.2]]);
    bellGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: a64, neckHalf: 1.06, shoulderY: 10.02, clawTopY: 12.2, corniceY: 12.72, corniceH: 0.26, corniceHalf: 1.28, apexY: 13.62, thick: 0.35, crown: 'segment'}, {brick: C.b64, stone: C.white, frame: C.frame, footY: 9.42, feet: {kind: 'carved', w: 1.02, h: 0.72}, band: 0.15, lights: [{s: a64, w: 1.26, y: [10.06, 11.36], cols: 2, rows: 1, frame: C.white, depth: 0.01, ring: {w: 0.1, c: C.white}, sill: C.white}]});
    drawHoistBeam(t, F, a64 + 0.05, 12.5, {c: C.cream, reach: 1.3, out: 0.06});
  });

  // ---- the white side of 64
  const LS = line([-0.779, 6.099], [5.901, -1.376]), big = pair(2.55, 4.68), top = pair(5.98, 7.32);
  const fs = front('n133', LS, [[0.3, C.hard], [99, C.white]], [at(1.02, 1.36, [1.36, 4.3], SASHD(2, 3)), at(3.46, 0.52, [6.12, 7.02], SASH(1, 2)), at(4.36, 0.66, [3.08, 4.74], SASHD(2, 2)), ...cells([6.05, 7.92], 1.12, [big], SASHD(3, 3)), ...cells([6.05, 7.82], 1.0, [top], SASH(1, 2)), at(7.9, 1.12, [0.56, 1.98], SASHD(2, 1)), at(9.34, 0.66, [0.34, 2.2], DOORD()), at(9.32, 0.36, [2.6, 4.74], SASH(1, 7))], (t, F) => {
    for (const s of [6.05, 7.92]) surround(t, F, s, 1.12, big, C.cream); for (const s of [6.05, 7.82]) surround(t, F, s, 1.0, top, C.white); surround(t, F, 1.02, 1.36, [1.36, 4.3], C.cream); surround(t, F, 4.36, 0.66, [3.08, 4.74], C.cream); surround(t, F, 7.9, 1.12, [0.56, 1.98], C.cream);
    slab(t, F.f, 1.32, 4.68, 2.62, 0.3, 0.3, C.white, 0); slab(t, F.f, 1.32, 4.98, 2.66, 0.1, 0.38, C.hard, 0); for (const s of [5.6, 6.52]) { slab(t, F.f, s, 0.38, 0.74, 1.02, 0.08, C.iron, 0); slab(t, F.f, s, 0.46, 0.58, 0.86, 0.15, C.cream, 0); }
    longBand(t, F, 3.35, 9.75, 9.1, 9.42, 0.1, C.white); corniceRun(t, F.f, 3.35, 9.75, 9.42, 0.34, 0.42, C.white); slab(t, F.f, 9.88, 0.3, 0.09, 8.9, 0.1, C.hard, 0); pins(t, F, [[4.95, 4.9], [6.98, 4.9], [9.4, 5.0], [4.7, 7.6]]);
  });

  raiseRow(b, raw, q, rings, {
    4: {depth: 24, eaves: 11.4, ridge: 11.46, run: 1}, 3: {depth: 11, eaves: 10.1, ridge: 11.6, run: 3, rear: 8.5}, 2: {depth: 11, eaves: 9.6, ridge: 11.0, across: true, acrossOnFront: true, rear: 3, steps: [gableSeat(P(X[2], 0), P(X[3], 0), 7.22)]},
    1: {depth: 10.3, eaves: 11.84, ridge: 12.6, run: 3, rear: 9}, 0: {depth: 10, eaves: 9.8, ridge: 11.9, across: true, acrossOnFront: true, steps: [gableSeat(P(X[4], 0), P(X[5], 0), 9.42)]},
  }, {walls: [C.white, C.b64, C.b68, C.b70, C.b74], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.white, C.iron, C.iron, C.iron, C.iron, C.iron]}, [f74, f70, f68, f66, f64, fs], [L0, LS]);
}
