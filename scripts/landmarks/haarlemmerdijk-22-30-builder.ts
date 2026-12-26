import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {corniceRun, gableFace, gableSeat, volute, type V2} from './canal-gables';
import {archBand, at, dormer, entablature, fan, headsAndSills, ironRail, joinRow, lightRow, quayRow, raiseRow, ribbon, shopBay, shopFrame, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-22-30-footprints.json';

/**
 * Haarlemmerdijk 22-30 (building coverage block F, 2026-12-22): five narrow houses on three BAG buildings, 19 m, with live shops on the
 * street floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front
 * (b_20241211_1256_Track12, December 2024); 28 and 30 stood in scaffolding then and come from TMX7316010203-002620, June 2022. From the left:
 *  - 30: tall, yellow-brown brick with pale stone heads, a wide white frieze between two piers;
 *  - 28: the same brick, two iron balconies between narrow arched windows, a dentilled cornice over a wide arch;
 *  - 26: bell gable in brown brick on two stone scrolls, blue-grey shop front;
 *  - 24: dark grey brick, cornice broken by a loft door, an orange-brown wooden front with a peaked row of upper lights;
 *  - 22: brown brick, white frieze, an orange shop front with white arched bars.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {b30: 'red', b26: 'bronze', b24: 'blue', band: 'ochre', wood: 'pink', orange: 'gold', bluegrey: 'green', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), {SASH: SASHW} = windowKinds(C.wood, C.dark), TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
const arc = (s: number, y: number, rx: number, ry: number, n = 10): V2[] => Array.from({length: n + 1}, (_, k): V2 => [s - rx * Math.cos(k * Math.PI / n), y + ry * Math.sin(k * Math.PI / n)]);

export function buildHaarlemmerdijk2230(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-21.53, -0.47], [-7.52, 12.65]), {L0, P, settle, rings} = q, [r24, , r30] = raw.nativeRings, X = [0, 4.2, 7.68, 11.48, 15.32, 19.19];
  // 28-30 and 22-24 are two houses each on one BAG building: split behind the street
  const M30 = P(X[1], 0), Z30 = P(X[1], -9), M24 = P(X[4], 0), Z24 = P(X[4], -9), W30 = P(0, -9), E30 = P(X[2], -9), E24 = P(X[5], -9);
  rings[2] = settle([r30[6], M30, Z30, W30]); rings[3] = settle([M30, r30[7], E30, Z30]); rings[4] = settle([r24[16], M24, Z24, r24[15]]); rings[0] = settle([M24, r24[18], E24, Z24]);
  joinRow(q, rings, [2, 3, 1, 4, 0]);

  // ---- 30
  const H30 = q.house(rings[2], X[0], X[1]), b30 = [1.55, 3.05], y30 = [pair(4.85, 7.05), pair(8.2, 10.2)];
  const f30 = front('n223', H30.L, [[3.5, C.white], [99, C.b30]], [...cells(b30, 1.04, y30, SASH(1, 2)), at(1.68, 1.1, [11.5, 13.2], SASH(1, 2)), at(3.0, 1.1, [11.5, 13.2], SASH(1, 2)), shopBay(0.75, 2.75, [0.12, 2.75], [2.95, 3.4]), at(3.4, 0.72, [0.1, 2.75], DOOR(2.2))], (t, F) => {
    shopFrame(t, F, [2.82, 3.44, 3.6], [[0.24, 0.32], [2.95, 0.12], [F.len - 0.16, 0.28]], {pier: C.white, fascia: C.white, cornice: C.hard}, {proj: 0.18}); for (const s of [0.24, F.len - 0.18]) poly(t, F.f, s, 3.6, [[-0.15, 0], [0.15, 0], [0.13, 0.12], [0, 0.2], [-0.13, 0.12]], 0.2, C.white, 0);
    for (const s of b30) { for (const [y0, y1] of y30) { slab(t, F.f, s, y0 - 0.12, 1.24, 0.12, 0.13, C.hard, 0); slab(t, F.f, s, y1 + 0.03, 1.4, 0.2, 0.09, C.hard, 0); } archBand(t, F, s, 7.32, 1.3, 0.16, C.b26, 0.26, 0.09); slab(t, F.f, s, 7.52, 0.16, 0.24, 0.13, C.hard, 0); } archBand(t, F, 2.3, 10.5, 2.75, 0.32, C.b26, 0.28, 0.09); slab(t, F.f, 2.3, 10.8, 0.16, 0.34, 0.13, C.hard, 0); for (const s of [0.9, 2.3, 3.7]) slab(t, F.f, s, 8.75, 0.32, 0.18, 0.05, C.hard, 0);
    slab(t, F.f, 2.34, 11.36, 2.8, 0.13, 0.14, C.hard, 0); slab(t, F.f, 2.34, 11.5, 0.16, 1.75, 0.08, C.white, 0); for (const s of [0.24, F.len - 0.2]) { slab(t, F.f, s, 12.4, 0.36, 2.6, 0.3, C.b30, -0.02); poly(t, F.f, s, 11.7, [[-0.1, 0.7], [0, 0], [0.1, 0.7]], 0.26, C.hard, 0); slab(t, F.f, s, 15.0, 0.46, 0.14, 0.4, C.hard, -0.06); }
    longBand(t, F, 0.44, F.len - 0.4, 13.32, 14.1, 0.1, C.white); corniceRun(t, F.f, 0.46, F.len - 0.42, 14.1, 0.5, 0.66, C.white); dormer(t, F, 2.4, 14.62, 1.15, 0.62, TRIM, {flat: true, lights: 2, out: -0.06}); drawHoistBeam(t, F, 2.4, 15.35, {c: C.white, reach: 1.4, out: 0.08});
  });

  // ---- 28
  const H28 = q.house(rings[3], X[1], X[2]), a28 = 1.94, n28 = [0.62, 3.0], y28 = [[4.1, 6.0], [6.95, 8.85]] as V2[], round = (y1: number): Partial<Win> => ({head: {spring: y1 - 0.12, segmental: true}});
  const f28 = front('n223', H28.L, [[3.5, C.white], [99, C.b30]], [...y28.flatMap(y => [...n28.map(s => at(s, 0.66, y, SASH(1, 2), round(y[1]))), at(a28, 1.1, [y[0] + 0.06, y[1]], SASH(2, 2))]), at(a28, 1.2, [10.4, 11.15], SASH(3, 1)), shopBay(0.28, 1.52, [0.35, 2.75], [2.95, 3.35]), at(2.04, 0.78, [0.1, 2.75], DOORD(2.2)), at(3.02, 0.62, [0.1, 2.75], DOORD(2.2))], (t, F) => {
    shopFrame(t, F, [2.82, 3.42, 3.56], [[0.12, 0.2], [1.58, 0.1], [2.56, 0.12], [F.len - 0.07, 0.1]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.18});
    for (const [y0, y1] of y28) { for (const s of n28) { archBand(t, F, s, y1 + 0.04, 0.8, 0.28, C.b26, 0.2, 0.08); slab(t, F.f, s, y0 - 0.12, 0.8, 0.11, 0.12, C.hard, 0); } archBand(t, F, a28, y1 + 0.06, 1.3, 0.24, C.b26, 0.2, 0.08); slab(t, F.f, a28, y0 - 0.12, 1.7, 0.13, 0.55, C.hard, 0); ironRail(t, F, a28, 1.62, y0 + 0.02, 0.82, C.iron, 0.48); for (const sg of [-1, 1]) { slab(t, F.f, a28 + sg * 0.8, y0 + 0.02, 0.05, 0.82, 0.46, C.iron, 0.02); slab(t, F.f, a28 + sg * 0.6, y0 - 0.42, 0.16, 0.3, 0.4, C.hard, 0); } }
    // the wide flat arch under the cornice, the loft light with its lower half
    slab(t, F.f, a28, 9.95, 0.6, 0.42, 0.05, C.white, 0); slab(t, F.f, a28, 10.26, 1.4, 0.11, 0.1, C.white, 0); for (const s of [0.16, F.len - 0.16]) { slab(t, F.f, s, 9.6, 0.3, 1.75, 0.09, C.b30, 0); slab(t, F.f, s, 9.45, 0.24, 0.16, 0.14, C.hard, 0); } ribbon(t, F, [[0.32, 10.9], [0.6, 11.3], [1.1, 11.46], [a28, 11.52], [2.4, 11.46], [2.9, 11.3], [F.len - 0.32, 10.9]], 0.2, 0.09, C.b26);
    entablature(t, F, [11.68, 11.98, 12.32], C.white, {proj: 0.36, dentils: 0.18}); drawHoistBeam(t, F, a28, 11.5, {c: C.iron, reach: 0.9, out: 0.1});
  });

  // ---- 26: the bell gable
  const H26 = q.house(rings[1], X[2], X[3]), a26 = 2.03;
  const f26 = front('n223', H26.L, [[4.02, C.bluegrey], [99, C.b26]], [...cells([0.95, 2.58], 1.14, [pair(4.8, 6.6)], SASH(2, 2)), at(a26, 2.16, [7.4, 8.72], SASH(4, 2)), shopBay(0.35, 2.28, [0.3, 2.6], [2.66, 2.98]), at(3.0, 0.82, [0.1, 2.5], DOORD(2.2))], (t, F) => {
    longBand(t, F, 0, F.len, 2.62, 3.02, 0.09, C.bluegrey); longBand(t, F, 0, F.len, 3.02, 3.1, 0.16, C.bluegrey); lightRow(t, F, 0.2, 3.6, 3.14, 3.74, 4, {frame: C.bluegrey, light: 'glass'}); longBand(t, F, 0, F.len, 3.86, 4.0, 0.14, C.bluegrey); longBand(t, F, 0, F.len, 4.0, 4.1, 0.24, C.hard); for (const s of [0.12, 2.42, F.len - 0.12]) slab(t, F.f, s, 0.02, 0.2, 2.6, 0.09, C.bluegrey, 0);
    headsAndSills(t, F, [0.95, 2.58], 1.14, [[4.8, 6.6]], C.b26, C.white); headsAndSills(t, F, [a26], 2.16, [[7.4, 8.72]], C.b26, C.white); for (const s of [0.12, 1.77, 3.5]) { slab(t, F.f, s, 6.55, 0.05, 0.4, 0.06, C.iron, 0); }
    gableFace(t, F.f, [[0.03, 9.05], [F.len - 0.03, 9.05], [F.len - 0.03, 9.6], [3.3, 9.75], [2.98, 10.15], [2.84, 10.7], [2.82, 11.05], [2.62, 11.12], [2.5, 11.35], [2.28, 11.5], [a26, 11.55], [1.78, 11.5], [1.56, 11.35], [1.44, 11.12], [1.24, 11.05], [1.22, 10.7], [1.08, 10.15], [0.76, 9.75], [0.03, 9.6]], 0.35, C.b26, 0.05, [{s: a26, w: 0.72, y: [9.1, 10.12], frame: C.frame, depth: 0.05}]);
    for (const [sg, s] of [[-1, 0.36], [1, F.len - 0.36]] as const) { volute(t, F.f, s, 9.62, 0.28, sg, C.white, {out: 0.05, d: 0.2, back: 0.25}); slab(t, F.f, s, 9.18, 0.7, 0.16, 0.4, C.white, -0.22); slab(t, F.f, a26 + sg * 0.7, 11.05, 0.3, 0.1, 0.46, C.b26, -0.28); } ribbon(t, F, arc(a26, 11.1, 0.52, 0.48), 0.1, 0.46, C.b26, -0.28); slab(t, F.f, a26, 10.45, 0.07, 1.3, 0.09, C.iron, 0.05); fan(t, F, a26, 10.18, 0.75, C.b26, 0.2, 0.05);
  });

  // ---- 24: the peaked wooden front
  const H24 = q.house(rings[4], X[3], X[4]), b24 = [1.18, 2.92], y24 = [pair(5.45, 7.5), pair(8.15, 9.95)], a24 = 2.05;
  const f24 = front('n223', H24.L, [[5.38, C.band], [99, C.b24]], [...cells(b24, 1.24, y24, SASH(3, 2), 0.12), at(0.88, 0.76, [3.2, 4.12], SASHW(1, 1)), at(1.93, 0.9, [3.2, 4.35], SASHW(1, 1)), at(2.98, 0.76, [3.2, 4.12], SASHW(1, 1)), at(0.62, 0.66, [0.1, 2.7], SASHW(1, 2)), shopBay(1.12, 2.78, [0.5, 2.7], [2.78, 3.08]), at(3.22, 0.62, [0.1, 2.7], DOOR(2.0))], (t, F) => {
    slab(t, F.f, 1.93, 2.74, 3.3, 0.38, 0.1, C.wood, 0); slab(t, F.f, 1.93, 3.1, 3.4, 0.09, 0.2, C.wood, 0); for (const s of [0.42, 1.36, 2.5, 3.44]) slab(t, F.f, s, 3.18, 0.12, 1.0, 0.12, C.wood, 0); ribbon(t, F, [[0.34, 4.18], [1.36, 4.42], [2.5, 4.42], [3.52, 4.18]], 0.13, 0.2, C.wood); for (const s of [0.22, 1.02, 2.84, 3.6]) slab(t, F.f, s, 0.02, 0.12, 2.75, 0.1, C.wood, 0); slab(t, F.f, 1.95, 0.04, 1.75, 0.4, 0.14, C.iron, 0); for (const s of [0.08, F.len - 0.09]) slab(t, F.f, s, 0.02, 0.15, 5.2, 0.07, C.hard, 0); longBand(t, F, 0, F.len, 5.26, 5.38, 0.08, C.hard);
    for (const s of b24) for (const [y0, y1] of y24) { archBand(t, F, s, y1 + 0.03, 1.4, 0.1, C.iron, 0.14, 0.06); slab(t, F.f, s, y0 - 0.1, 1.36, 0.1, 0.12, C.white, 0); }
    for (const [x0, x1] of [[0, a24 - 0.58], [a24 + 0.58, F.len]] as V2[]) { longBand(t, F, x0, x1, 10.42, 10.55, 0.12, C.white); longBand(t, F, x0, x1, 10.55, 11.0, 0.06, C.white); corniceRun(t, F.f, x0 + 0.02, x1 - 0.02, 11.0, 0.5, 0.56, C.white); slab(t, F.f, (x0 + x1) / 2, 10.72, 0.16, 0.34, 0.3, C.white, 0); } for (const s of [0.1, F.len - 0.12]) slab(t, F.f, s, 10.2, 0.16, 0.4, 0.18, C.white, 0);
    gableFace(t, F.f, [[a24 - 0.56, 10.42], [a24 + 0.56, 10.42], [a24 + 0.56, 11.95], [a24 - 0.56, 11.95]], 0.35, C.white, 0.05, [{s: a24, w: 0.74, y: [10.62, 11.82], cols: 2, rows: 2, frame: C.frame, depth: 0.05}]); for (const sg of [-1, 1]) slab(t, F.f, a24 + sg * 0.48, 10.55, 0.16, 1.45, 0.14, C.white, 0); slab(t, F.f, a24, 11.92, 1.14, 0.2, 1.3, C.white, -1.15); poly(t, F.f, a24, 12.12, [[-0.66, 0], [0.66, 0], [0, 0.34]], 1.4, C.white, -1.15); drawHoistBeam(t, F, a24, 11.98, {c: C.white, reach: 1.3, out: 0.14});
  });

  // ---- 22: the orange shop front
  const H22 = q.house(rings[0], X[4], X[5]), b22 = [1.14, 2.88], y22 = [pair(4.22, 6.3), pair(7.15, 8.8)];
  const f22 = front('n223', H22.L, [[3.98, C.orange], [99, C.b26]], [...cells(b22, 1.12, y22, SASH(2, 2)), shopBay(0.35, 2.5, [0.5, 2.9], [3.08, 3.5]), at(3.12, 0.76, [0.1, 2.9], DOORD(2.2))], (t, F) => {
    shopFrame(t, F, [3.0, 3.56, 3.95], [[0.14, 0.26], [2.6, 0.1], [F.len - 0.14, 0.24]], {pier: C.orange, fascia: C.orange, cornice: C.white}, {proj: 0.32}); slab(t, F.f, 1.42, 0.04, 2.3, 0.42, 0.14, C.iron, 0); ribbon(t, F, arc(1.42, 2.2, 1.0, 0.55), 0.07, 0.06, C.white, 0.02); for (const sg of [-1, 1]) ribbon(t, F, arc(1.42 + sg * 0.52, 1.95, 0.46, 0.28), 0.06, 0.06, C.white, 0.02);
    headsAndSills(t, F, b22, 1.12, y22, C.b26, C.white); for (const s of [0.16, 2.0, 3.72]) for (const y of [6.45, 9.0]) { slab(t, F.f, s, y, 0.06, 0.34, 0.06, C.iron, 0); slab(t, F.f, s, y + 0.1, 0.16, 0.06, 0.06, C.iron, 0); } entablature(t, F, [9.45, 10.0, 10.5], C.white, {proj: 0.6}); dormer(t, F, 1.95, 10.5, 1.3, 0.8, TRIM, {flat: true, lights: 2, out: -0.06}); drawHoistBeam(t, F, 1.95, 11.5, {c: C.white, reach: 1.5, out: 0.08});
  });

  raiseRow(b, raw, q, rings, {
    2: {depth: 9, eaves: 14.55, ridge: 16.2, run: 3}, 3: {depth: 9, eaves: 12.28, ridge: 13.4, run: 3}, 1: {depth: 9, eaves: 9.1, ridge: 10.9, run: 3}, 4: {depth: 9, eaves: 11.45, ridge: 12.6, run: 3, steps: [gableSeat(P(X[3] + a24 - 0.56, 0), P(X[3] + a24 + 0.56, 0), 10.45)]}, 0: {depth: 9, eaves: 10.45, ridge: 12.2, run: 3},
  }, {walls: [C.b26, C.b26, C.b30, C.b30, C.b24], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.iron, C.wood, C.wood, C.iron]}, [f30, f28, f26, f24, f22], [L0]);
}
