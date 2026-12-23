import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {gableSeat} from './canal-gables';
import {archBand, at, dormer, entablature, fan, joinRow, quayRow, raiseRow, scrollGable, shopBay, surround, type RowSource} from './quay-row-kit';
import source from './nieuwe-hoogstraat-22-26-footprints.json';

/**
 * Nieuwe Hoogstraat 22-26 (building coverage block F, 2026-12-23): three houses on the south side, 14.5 m, with live shops on the street
 * floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front (b_20250114_1026_Track14,
 * January 2025), the shop front of 24, which stands behind a van there, on recording_2025-07-03_03-29-47_03144. From the left:
 *  - 26: low black-painted front under a deep cream cornice with panels, a round hoist dormer, a white shop front with its own house door;
 *  - 24: red-brown brick between pilasters with stone bands, two wide three-light windows under shallow arches, a hoist dormer, a black shop front;
 *  - 22: black-painted bell gable with white carved stones and a white hoist door, red posts round the shop.
 * Rear walls are inferred.
 */
const C = {b26: 'greyBrick', b24: 'red', b22: 'pink', band: 'sandstone', cream: 'ochre', shop: 'blue', post: 'gold', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {DOOR: DOORD} = windowKinds(C.dark, C.dark), TRIM = {trim: C.white, frame: C.frame, dark: C.dark};

export function buildNieuweHoogstraat2226(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [13.363, -0.179], [0.063, -5.929]), {L0, P, rings} = q, X = [0, 4.67, 9.71, 14.49];
  joinRow(q, rings, [2, 1, 0]);
  const anchors = (t: BuildingTools, F: Parameters<typeof fan>[1], ss: number[], ys: number[]) => { for (const s of ss) for (const y of ys) { slab(t, F.f, s, y, 0.06, 0.34, 0.07, C.iron, 0); slab(t, F.f, s, y + 0.18, 0.15, 0.06, 0.09, C.iron, 0); } };

  // ---- 26
  const H26 = q.house(rings[2], X[0], X[1]), b26 = [0.96, 2.35, 3.74], y26 = [pair(3.34, 5.0), pair(5.9, 7.54)];
  const f26 = front('n23', H26.L, [[2.94, C.white], [99, C.b26]], [...cells(b26, 0.92, y26, SASH(1, 2)), at(0.58, 0.72, [0.1, 2.48], DOOR(2.0)), shopBay(1.1, 3.3, [0.14, 2.06], [2.14, 2.5], 0.08), at(3.98, 0.76, [0.1, 2.48], DOOR(1.95))], (t, F) => {
    for (const s of [0.1, 1.02, 3.42, F.len - 0.14]) slab(t, F.f, s, 0.03, 0.12, 2.5, 0.08, C.white, 0); longBand(t, F, 0, F.len, 2.56, 2.94, 0.12, C.white); longBand(t, F, 0, F.len, 2.94, 3.02, 0.18, C.white);
    for (const s of b26) for (const y of y26) { surround(t, F, s, 0.92, y, C.cream); fan(t, F, s, y[1] + 0.12, 1.06, C.b26, 0.18); } anchors(t, F, [0.12, 1.66, 3.05, F.len - 0.14], [5.3, 7.8]);
    entablature(t, F, [8.2, 8.66, 9.16], C.cream, {proj: 0.48}); for (const s of [0.86, 2.34, 3.82]) slab(t, F.f, s, 8.42, 1.05, 0.18, 0.11, C.hard, 0); dormer(t, F, 2.38, 9.16, 1.0, 0.8, TRIM, {round: true, out: 0.08}); drawHoistBeam(t, F, 2.38, 9.98, {c: C.white, reach: 1.1, out: 0.02});
  });

  // ---- 24
  const H24 = q.house(rings[1], X[1], X[2]), a24 = 2.5, y24 = [pair(4.02, 6.02), pair(7.06, 9.04)];
  const f24 = front('n23', H24.L, [[3.74, C.shop], [99, C.b24]], [...cells([a24 - 0.92, a24 + 0.92], 0.6, y24, SASH(1, 2)), ...cells([a24], 1.12, y24, SASH(1, 2)), shopBay(0.42, 3.3, [0.56, 2.9], [3.02, 3.34], 0.12), at(4.0, 0.82, [0.1, 2.9], DOORD(2.2))], (t, F) => {
    longBand(t, F, 0, F.len, 3.5, 3.6, 0.16, C.shop); longBand(t, F, 0, F.len, 3.6, 3.78, 0.32, C.shop); for (const s of [0.18, 3.44, F.len - 0.2]) { slab(t, F.f, s, 0.03, 0.3, 0.6, 0.15, C.shop, 0); slab(t, F.f, s, 0.63, 0.22, 2.7, 0.11, C.shop, 0); slab(t, F.f, s, 3.33, 0.3, 0.17, 0.18, C.shop, 0); } slab(t, F.f, 1.86, 0.42, 2.9, 0.1, 0.12, C.shop, 0);
    // the pilasters at both ends, then the stone bands over piers and pilasters
    for (const s of [0.3, F.len - 0.3]) { slab(t, F.f, s, 3.8, 0.56, 6.24, 0.12, C.b24, 0); for (const y of [4.02, 5.44, 6.3, 7.06, 8.4, 9.2]) slab(t, F.f, s, y, 0.6, 0.17, 0.16, C.band, 0); slab(t, F.f, s, 9.94, 0.66, 0.16, 0.2, C.band, 0); }
    for (const [x0, x1] of [[0.62, 1.14], [3.86, F.len - 0.62]]) for (const y of [4.02, 5.44, 7.06, 8.4, 9.02]) longBand(t, F, x0, x1, y, y + 0.17, 0.05, C.band);
    for (const [y0, y1] of y24) { surround(t, F, a24, 2.44, [y0, y1], C.cream); for (const sg of [-1, 1]) slab(t, F.f, a24 + sg * 0.59, y0, 0.12, y1 - y0, 0.07, C.cream, 0); for (let k = 0; k < 14; k++) slab(t, F.f, a24 - 1.04 + k * 0.16, y1 + 0.12, 0.09, 0.1 + 0.16 * Math.sin(Math.PI * (k + 0.5) / 14), 0.05, C.band, 0); archBand(t, F, a24, y1 + 0.14, 2.62, 0.3, C.b24, 0.26, 0.09); slab(t, F.f, a24, y1 + 0.34, 0.2, 0.46, 0.16, C.band, 0); slab(t, F.f, a24, y0 - 0.2, 2.8, 0.1, 0.18, C.iron, 0); }
    entablature(t, F, [10.1, 10.32, 10.66], C.cream, {proj: 0.34}); for (const s of [0.3, F.len - 0.3]) slab(t, F.f, s, 10.34, 0.66, 0.42, 0.46, C.cream, 0); dormer(t, F, a24, 10.66, 1.24, 1.3, TRIM, {lights: 2, out: -0.1}); drawHoistBeam(t, F, a24, 11.9, {c: C.white, reach: 1.2, out: 0.02});
  });

  // ---- 22
  const H22 = q.house(rings[0], X[2], X[3]), e22 = H22.L.L - 0.03, a22 = 2.32, sides = [0.8, 3.86], y22 = [pair(5.06, 7.02), pair(7.8, 9.64)];
  const f22 = front('n23', H22.L, [[3.4, C.shop], [99, C.b22]], [...cells(sides, 0.92, y22, SASH(2, 2)), ...cells([a22], 1.1, y22, SASH(2, 2)), ...cells(sides, 0.68, [pair(10.42, 11.2)], SASH(1, 1)), at(a22, 1.0, [10.3, 11.3], SASH(2, 2)), shopBay(0.5, 2.62, [0.2, 2.52], [2.72, 3.12], 0.08), at(3.52, 1.0, [0.1, 2.52], DOORD(2.0))], (t, F) => {
    longBand(t, F, 0, F.len, 3.32, 3.64, 0.14, C.post); longBand(t, F, 0, F.len, 3.64, 3.74, 0.28, C.shop); for (const s of [0.2, 2.86, F.len - 0.2]) slab(t, F.f, s, 0.8, 0.16, 2.52, 0.12, C.post, 0); slab(t, F.f, 1.56, 0.06, 2.2, 0.08, 0.14, C.post, 0);
    for (const y of y22) { for (const s of sides) { surround(t, F, s, 0.92, y, C.white); slab(t, F.f, s, y[0] + 0.22, 0.92, 0.04, 0.04, C.white, 0.03); } surround(t, F, a22, 1.1, y, C.white); slab(t, F.f, a22, y[0] + 0.22, 1.1, 0.04, 0.04, C.white, 0.03); } for (const s of sides) surround(t, F, s, 0.68, [10.42, 11.2], C.white);
    // the white hoist door with its carved block
    surround(t, F, a22, 1.0, [10.3, 11.3], C.white); slab(t, F.f, a22, 9.8, 1.36, 0.36, 0.07, C.white, 0); for (const sg of [-1, 1]) slab(t, F.f, a22 + sg * 0.65, 10.18, 0.1, 1.72, 0.08, C.white, 0); slab(t, F.f, a22, 11.4, 1.2, 0.5, 0.1, C.white, 0); slab(t, F.f, a22, 11.9, 1.52, 0.12, 0.2, C.white, 0); slab(t, F.f, a22, 12.12, 0.8, 0.26, 0.14, C.white, 0.05);
    scrollGable(t, F, {axis: a22, x0: 0.03, x1: e22, footY: 12.0, shoulderY: 12.34, block: [0.56, 0.36], neckHalf: 0.92, neckTopY: 15.2, capHalf: 1.04, headHalf: 0.7, headRise: 0.76}, {wall: C.b22, trim: C.white}, {rim: 0.1, finial: 0.3});
    slab(t, F.f, a22, 12.5, 0.72, 0.84, 0.03, C.dark, 0.05); for (const sg of [-1, 1]) slab(t, F.f, a22 + sg * 0.41, 12.5, 0.1, 0.84, 0.09, C.white, 0.05); slab(t, F.f, a22, 13.34, 0.92, 0.1, 0.09, C.white, 0.05); slab(t, F.f, a22, 12.92, 0.72, 0.05, 0.05, C.white, 0.05); anchors(t, F, [0.12, 1.5, 3.12, F.len - 0.14], [7.3]); drawHoistBeam(t, F, a22, 14.8, {c: C.white, reach: 1.3, out: 0.08});
  });

  raiseRow(b, raw, q, rings, {
    2: {depth: 10, eaves: 9.06, ridge: 13.4, run: 4}, 1: {depth: 10, eaves: 10.56, ridge: 14.9, run: 4}, 0: {depth: 10, eaves: 12.0, ridge: 15.4, across: true, acrossOnFront: true, steps: [gableSeat(P(X[2], 0), P(X[3], 0), 12.0)]},
  }, {walls: [C.b22, C.b24, C.b26], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.white, C.shop, C.post]}, [f26, f24, f22], [L0]);
}
