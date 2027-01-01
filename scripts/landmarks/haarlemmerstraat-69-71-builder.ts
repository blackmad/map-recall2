import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {timberWindow} from './wallen-more-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {gableSeat} from './canal-gables';
import {archBand, at, fan, joinRow, lightRow, quayRow, raiseRow, scrollGable, shopBay, surround, type RowSource} from './quay-row-kit';
import source from './haarlemmerstraat-69-71-footprints.json';

/**
 * Haarlemmerstraat 69-71 (building coverage block F, 2026-12-23): one BAG pand with two fronts on the south-west side, 11.5 m, with live shops on the street
 * floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas (b_20241121_1354_Track01, November 2024; the shop fronts on
 * 2021-09). From the left:
 *  - 69: dark brown brick of the 1990s with two window strips and a white box with big panes that leans out over the street;
 *  - 71: red-brown gable of about 1890 with stone blocks, arches over the first floor, a curved gable with a round head and a hoist box, a
 *    cream shop front with rounded top lights.
 * Rear walls are inferred.
 */
const C = {b69: 'pink', b71: 'red', cream: 'ochre', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);

export function buildHaarlemmerstraat6971(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [6.712, -2.908], [-3.757, -7.657]), {L0, P, settle, rings} = q, r = raw.nativeRings[0], X = 5.8, M = P(X, 0);
  // one pand, two fronts: cut from the joint in the front to the corner between the two backs
  rings[0] = settle([r[0], M, r[7], r[8]]); rings[1] = settle([M, r[4], r[5], r[6], r[7]]); joinRow(q, rings, [0, 1]);

  // ---- 69
  const H69 = q.house(rings[0], 0, X), strips = [pair(3.92, 5.06), pair(6.62, 7.78)], panes = [0.92, 2.28, 3.64, 5.0];
  const f69 = front('n24', H69.L, [[2.56, C.iron], [99, C.b69]], [...cells(panes, 1.24, strips, SASH(1, 1)), at(0.84, 1.1, [0.1, 2.44], DOORD(2.1)), shopBay(2.2, 5.36, [0.12, 2.14], [2.2, 2.48], 0.08)], (t, F) => {
    for (const [y0, y1] of strips) { longBand(t, F, 0.2, F.len - 0.08, y1 + 0.01, y1 + 0.09, 0.07, C.white); longBand(t, F, 0.2, F.len - 0.08, y0 - 0.1, y0 - 0.01, 0.1, C.white); for (const s of [0.24, 1.6, 2.96, 4.32, 5.68]) slab(t, F.f, s, y0, 0.08, y1 - y0, 0.06, C.white, 0); }
    for (const s of [1.86, 5.56]) slab(t, F.f, s, 0.03, 0.3, 2.12, 0.07, C.white, 0); slab(t, F.f, 3.71, 2.16, 4.0, 0.36, 0.07, C.white, 0); slab(t, F.f, 0.1, 0.03, 0.12, 9.1, 0.08, C.iron, 0); longBand(t, F, 0, F.len, 9.22, 9.34, 0.06, C.hard);
    // the white box: its frame round dark-framed panes set 12 cm in
    const s0 = 0.34, s1 = 4.72, y0 = 9.36, y1 = 13.8, mid = (s0 + s1) / 2; slab(t, F.f, mid, y0, s1 - s0, y1 - y0, 4.4, C.white, -4.06);
    for (const s of [s0 + 0.07, s1 - 0.07]) slab(t, F.f, s, y0, 0.14, y1 - y0, 0.16, C.white, 0.34); for (const [y, h] of [[y0, 0.22], [y1 - 0.62, 0.62]]) slab(t, F.f, mid, y, s1 - s0 - 0.28, h, 0.16, C.white, 0.34);
    for (const [s, w, cols, rows] of [[1.74, 2.44, 3, 2], [3.8, 1.48, 1, 3]]) timberWindow(t, F.f, s, y0 + 0.26, w, y1 - y0 - 0.94, {cols, rows, frame: C.dark, glass: 'glass', sill: null, out: 0.36});
  });

  // ---- 71
  const H71 = q.house(rings[1], X, L0.L), a = 2.85, b71 = [1.1, a, 4.6], y71 = [pair(4.96, 6.98), pair(8.06, 9.78)], white = SASHD(1, 2);
  const f71 = front('n24', H71.L, [[4.3, C.cream], [99, C.b71]], [...cells(b71, 1.12, y71, white), at(0.64, 0.62, [0.1, 2.5], DOORD(2.0)), at(1.7, 0.78, [0.62, 3.26], SASHD(1, 1)), at(2.78, 0.7, [0.1, 2.5], DOORD(2.05)), shopBay(3.36, 5.3, [0.62, 3.2], [4.04, 4.3], 0.08)], (t, F) => {
    for (const s of [0.18, 1.14, 2.26, 3.24, F.len - 0.18]) slab(t, F.f, s, 0.03, 0.2, 4.0, 0.1, C.cream, 0); for (const [s0, s1, n] of [[1.3, 2.12, 2], [3.38, 5.42, 4]]) lightRow(t, F, s0, s1, 3.34, 3.96, n, {frame: C.cream, light: 'glass'}, 0.02);
    for (const s of [0.66, 2.75]) for (const [y0, y1] of [[2.62, 3.0], [3.1, 3.92]]) lightRow(t, F, s - 0.34, s + 0.34, y0, y1, 1, {frame: C.cream, light: 'glass'}, 0.02); longBand(t, F, 0, F.len, 4.32, 4.44, 0.16, C.cream); longBand(t, F, 0, F.len, 4.44, 4.56, 0.3, C.cream);
    for (const s of b71) for (const y of y71) surround(t, F, s, 1.12, y, C.cream); for (const s of b71) fan(t, F, s, 9.9, 1.26, C.b71, 0.24);
    // brick tympana under round arches at the sides, a flat arch with three stones in the middle
    for (const s of [b71[0], b71[2]]) { archBand(t, F, s, 7.12, 1.12, 0.46, C.b71, 0.24, 0.08); slab(t, F.f, s, 7.62, 0.17, 0.26, 0.13, C.white, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.54, 7.44, 0.2, 0.17, 0.12, C.white, 0); } for (const [s, w] of [[-0.66, 0.16], [0, 0.22], [0.66, 0.16]]) slab(t, F.f, a + s, 7.16, w, 0.44, 0.1, C.white, 0);
    for (const [x0, x1] of [[0.02, 0.42], [1.78, 2.17], [3.53, 3.92], [5.28, F.len - 0.02]]) for (const y of [5.36, 6.24, 7.24]) longBand(t, F, x0, x1, y, y + 0.14, 0.06, C.white); for (const [x0, x1] of [[0.02, 0.3], [F.len - 0.3, F.len - 0.02]]) longBand(t, F, x0, x1, 8.96, 9.1, 0.06, C.white); for (const s of [0.5, 1.96, 3.74, 5.2]) slab(t, F.f, s, 7.6, 0.05, 0.6, 0.07, C.iron, 0);
    longBand(t, F, 0, F.len, 10.52, 10.72, 0.2, C.hard); scrollGable(t, F, {axis: a, x0: 0.72, x1: 5.0, footY: 10.5, shoulderY: 11.46, block: [0.5, 0.12], neckHalf: 0.92, neckTopY: 13.36, capHalf: 1.02, headHalf: 0.66, headRise: 0.62}, {wall: C.b71, trim: C.hard}, {rim: 0.1, finial: 0.02});
    slab(t, F.f, a, 10.76, 0.66, 1.24, 0.03, C.dark, 0.05); for (const sg of [-1, 1]) { slab(t, F.f, a + sg * 0.4, 10.76, 0.14, 1.42, 0.1, C.white, 0.05); slab(t, F.f, a + sg * 0.58, 11.3, 0.22, 0.14, 0.05, C.white, 0.05); slab(t, F.f, a + sg * 0.58, 12.0, 0.26, 0.14, 0.05, C.white, 0.05); slab(t, F.f, a + sg * 1.72, 10.9, 0.26, 0.14, 0.05, C.white, 0.05); } archBand(t, F, a, 12.0, 0.66, 0.16, C.white, 0.16, 0.1, 0.05); slab(t, F.f, a, 10.76, 0.05, 1.24, 0.06, C.white, 0.05); slab(t, F.f, a, 11.4, 0.6, 0.05, 0.06, C.white, 0.05);
    slab(t, F.f, a, 12.7, 0.34, 1.96, 0.34, C.hard, 0.05); slab(t, F.f, a, 14.66, 0.46, 0.09, 0.46, C.hard, 0.02);
  });

  raiseRow(b, raw, q, rings, {0: {depth: 10, eaves: 9.3, ridge: 9.4, run: 1}, 1: {depth: 10, eaves: 10.5, ridge: 13.7, across: true, acrossOnFront: true, steps: [gableSeat(P(X, 0), P(L0.L, 0), 10.5)]}},
    {walls: [C.b69, C.b71], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.iron]}, [f69, f71], [L0]);
}
