import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, line, pair, windowKinds} from './canal-monument-row-kit';
import type {V2} from './canal-gables';
import {at, dormer, entablature, fan, ironRail, joinRow, quayRow, raiseRow, shopBay, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-120-122-footprints.json';

/**
 * Haarlemmerdijk 120-122 (building coverage block F, 2026-12-22): two houses on the north-east side from the Buiten Dommersstraat, 8.7 m, with
 * live shops on the street floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas (b_20241211_1256_Track12,
 * December 2024; the side on b_20241217_0841_Track07_Sphere_00031 and recording_2025-07-03_06-23-16_00009, at the scale where its window heads
 * meet the front's, 0.935). From the left:
 *  - 122: red-brown brick with white keys, a green canopy round the corner over a white shop front, a white bracketed cornice with a dormer;
 *    its side has three window columns and a lower wing of four. The door stands across the corner in the photo, on the front here;
 *  - 120: a house of 1999 with french windows behind rails and the year in a yellow tile frieze.
 * Rear walls are inferred.
 */
const C = {b122: 'bronze', b120: 'pink', green: 'green', tiles: 'ochre', grey: 'greyBrick', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
/** a segment-headed window of 122: brick arch with a white key, white sill, a rail before the lower sash */
const dressed = (b: BuildingTools, F: FR, s: number, w: number, [y0, y1]: [number, number], key = true) => {
  fan(b, F, s, y1 + 0.04, w + 0.06, C.b122, 0.24); if (key) slab(b, F.f, s, y1 + 0.02, 0.17, 0.4, 0.13, C.white, 0); slab(b, F.f, s, y0 - 0.12, w + 0.24, 0.12, 0.14, C.white, 0); for (const dy of [0.42, 0.56]) slab(b, F.f, s, y0 + dy, w, 0.03, 0.04, C.iron, 0.02);
};
/** the green canopy with its dentils from `s0` to `s1` */
const canopy = (b: BuildingTools, F: FR, s0: number, s1: number) => {
  longBand(b, F, s0, s1, 3.52, 3.9, 0.1, C.green); longBand(b, F, s0, s1, 3.9, 4.02, 0.3, C.green); longBand(b, F, s0, s1, 4.02, 4.22, 0.46, C.green);
  const n = Math.round((s1 - s0) / 0.34); for (let k = 0; k < n; k++) slab(b, F.f, s0 + (k + 0.5) * (s1 - s0) / n, 3.42, 0.1, 0.12, 0.09, C.green, 0);
};
/** strokes of 1 and 9 on a grid of 3 x 5 */
const DIGIT: Record<string, [number, number, number, number][]> = {1: [[1, 0, 1, 5], [0, 4, 1, 1]], 9: [[0, 2, 1, 3], [1, 4, 1, 1], [1, 2, 1, 1], [2, 0, 1, 5], [0, 0, 2, 1]]};

export function buildHaarlemmerdijk120122(_w: number, _d: number, b: BuildingTools) {
  // BAG cuts the corner where the shop door stands; the walls above meet in a square corner
  const raw = source as unknown as RowSource, corner: V2 = [-6.464, 3.877], back: V2 = [5.458, -8.95], q = quayRow(raw, corner, [-0.107, 9.772]), {L0, rings, settle} = q, X = [0, 4.72, 8.66];
  rings[0] = settle([[8.949, -5.773], back, corner, [-2.992, 7.01]]); joinRow(q, rings, [0, 1]);
  const foot = rings[0].reduce((a, p) => (Math.hypot(p[0] - corner[0], p[1] - corner[1]) < Math.hypot(a[0] - corner[0], a[1] - corner[1]) ? p : a)) as V2;

  // ---- 122
  const H122 = q.house(rings[0], X[0], X[1]), b122 = [0.95, 2.43, 3.8], y122 = [pair(4.66, 6.24), pair(7.16, 8.86)];
  const f122 = front('n223', H122.L, [[3.6, C.white], [99, C.b122]], [...cells(b122, 0.94, y122, SASH(1, 2)), at(0.78, 0.84, [0.12, 3.32], DOOR(2.1)), shopBay(1.72, 4.3, [0.72, 3.32], [3.58, 3.84])], (t, F) => {
    for (const [s, w] of [[0.17, 0.3], [1.46, 0.3], [F.len - 0.18, 0.32]]) { slab(t, F.f, s, 0.02, w + 0.08, 0.62, 0.16, C.white, 0); slab(t, F.f, s, 0.64, w, 2.78, 0.1, C.white, 0); slab(t, F.f, s, 1.9, w + 0.08, 0.12, 0.16, C.white, 0); slab(t, F.f, s, 3.0, w + 0.08, 0.42, 0.16, C.white, 0); }
    slab(t, F.f, 3.0, 0.62, 2.72, 0.09, 0.18, C.white, 0); canopy(t, F, 0, F.len - 0.04);
    for (const s of b122) for (const y of y122) dressed(t, F, s, 0.94, y);
    entablature(t, F, [9.5, 10.26, 10.86], C.white, {proj: 0.62, t0: 0}); for (const s of [0.24, 1.7, 3.1, 4.5]) { slab(t, F.f, s, 9.44, 0.16, 0.5, 0.2, C.white, 0); slab(t, F.f, s, 9.94, 0.18, 0.34, 0.38, C.white, 0); }
    dormer(t, F, 2.42, 10.86, 1.24, 1.2, TRIM, {out: -0.1}); for (const s of [1.2, 3.64]) slab(t, F.f, s, 10.86, 1.0, 0.24, 0.4, C.white, -0.5);
  });

  // ---- 122's side on the Buiten Dommersstraat
  const LS = line(back, foot), hi = [8.65, 10.42, 12.4], lo = [1.5, 2.9, 4.25, 5.6], yLo = [pair(0.52, 2.36), pair(3.3, 5.16), pair(6.1, 7.92)];
  const fs = front('n313', LS, [[99, C.b122]], [...cells(hi, 0.98, y122, SASH(1, 2)), ...cells(hi.slice(0, 2), 0.98, [pair(2.1, 3.84)], SASH(1, 2)), ...cells(lo, 0.94, yLo, SASH(1, 2)), at(7.36, 0.84, [0.1, 2.1], DOOR(1.85)), at(8.65, 1.0, [0.42, 1.2], SASH(1, 3)), at(10.42, 1.0, [0.42, 1.2], SASH(1, 1)), at(14.72, 2.2, [0.78, 3.32], SASH(1, 1)), at(16.62, 0.9, [0.78, 3.32], SASH(1, 1))], (t, F) => {
    for (const s of hi) for (const y of y122) dressed(t, F, s, 0.98, y); for (const s of hi.slice(0, 2)) dressed(t, F, s, 0.98, [2.1, 3.84]); for (const s of lo) for (const y of yLo) dressed(t, F, s, 0.94, y, false);
    // the shop front round the corner
    const e = F.len - 0.02; longBand(t, F, 13.36, e, 0.02, 0.62, 0.07, C.white); longBand(t, F, 13.36, e, 0.62, 0.72, 0.16, C.white); for (const s of [13.5, 15.98, e - 0.14]) slab(t, F.f, s, 0.72, 0.26, 2.7, 0.1, C.white, 0); canopy(t, F, 13.2, F.len + 0.02);
    entablature(t, F, [9.5, 10.26, 10.86], C.white, {proj: 0.62, t0: 6.7}); for (const s of [9.5, 11.4, 13.3, 15.4]) { slab(t, F.f, s, 9.44, 0.16, 0.5, 0.2, C.white, 0); slab(t, F.f, s, 9.94, 0.18, 0.34, 0.38, C.white, 0); }
    entablature(t, F, [8.78, 9.34, 9.86], C.white, {proj: 0.5, t0: 0.02, t1: 6.56}); slab(t, F.f, 6.62, 0.05, 0.1, 8.7, 0.12, C.hard, 0); slab(t, F.f, 15.75, 4.3, 0.09, 5.1, 0.12, C.iron, 0); drawHoistBeam(t, F, 11.0, 11.1, {c: C.iron, reach: 1.2, out: 0.02});
  });

  // ---- 120
  const H120 = q.house(rings[1], X[1], X[2]), b120 = [1.18, 2.82], y120 = [pair(3.52, 5.4), pair(5.98, 7.86), pair(8.52, 10.32)];
  const f120 = front('n223', H120.L, [[3.0, C.white], [99, C.b120]], [...cells(b120, 1.2, y120, SASH(2, 1)), shopBay(0.52, 2.56, [0.24, 2.34], [2.46, 2.72]), at(3.18, 0.8, [0.1, 2.34], DOOR(2.1))], (t, F) => {
    longBand(t, F, 0.4, 3.66, 2.4, 2.78, 0.06, C.grey); longBand(t, F, 0.02, F.len - 0.02, 3.02, 3.16, 0.6, C.iron); longBand(t, F, 0.02, F.len - 0.02, 3.16, 3.34, 0.3, C.iron); for (const s of [0.16, F.len - 0.16]) slab(t, F.f, s, 2.2, 0.08, 0.84, 0.3, C.iron, 0);
    for (const [y0, y1] of y120) { longBand(t, F, 0.24, F.len - 0.24, y1 + 0.06, y1 + 0.18, 0.08, C.hard); longBand(t, F, 0.24, F.len - 0.24, y0 - 0.14, y0 - 0.02, 0.1, C.iron); for (const s of b120) ironRail(t, F, s, 1.24, y0 + 0.06, 0.88, C.iron, 0.1); }
    longBand(t, F, 0.1, F.len - 0.1, 10.94, 11.76, 0.07, C.tiles); longBand(t, F, 0, F.len, 11.76, 11.94, 0.24, C.iron); for (let k = 0; k < 14; k++) slab(t, F.f, 0.2 + k * (F.len - 0.4) / 13, 10.84, 0.16, 0.12, 0.05, C.white, 0);
    for (const [i, d] of ['1', '9', '9', '9'].entries()) for (const [x, y, w, h] of DIGIT[d]) slab(t, F.f, 0.62 + i * 0.92 + (x + w / 2 - 1.5) * 0.11, 11.08 + y * 0.115, w * 0.11, h * 0.115, 0.11, C.iron, 0);
    drawHoistBeam(t, F, 2.0, 11.3, {c: C.iron, reach: 1.0, out: 0.1}); slab(t, F.f, 0.06, 3.4, 0.09, 7.4, 0.1, C.hard, 0);
  });

  raiseRow(b, raw, q, rings, {0: {depth: 10.9, eaves: 10.8, ridge: 12.6, run: 3, rear: 9.8}, 1: {depth: 10, eaves: 11.88, ridge: 11.98, run: 2}},
    {walls: [C.b122, C.b120], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.white, C.iron, C.white]}, [f122, fs, f120], [L0, LS]);
}
