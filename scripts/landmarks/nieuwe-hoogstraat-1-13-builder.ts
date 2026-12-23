import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {corniceRun, type V2} from './canal-gables';
import {cantedBayOn} from './canted-bay-kit';
import {archBand, at, entablature, ironRail, jambBlocks, joinRow, leafOver, quayRow, raiseRow, shopBay, shopFrame, type RowSource} from './quay-row-kit';
import source from './nieuwe-hoogstraat-1-13-footprints.json';

/**
 * Nieuwe Hoogstraat 1-13 (building coverage block F, 2026-12-22): the north side from the Kloveniersburgwal, 43 m, with live shops on the
 * street floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front
 * (recording_2025-07-03_03-29-47, July 2025); parts that stand before the wall are brought back to their own distance.
 *  - 1: white-grey brick of 1982: a tower part and a lower right part, pointed balconies in a slot, a garage;
 *  - 3: purple-brown brick with white blocks and carved keystones, a heavy white cornice, a black shop front between white pilasters;
 *  - 5: blue-grey painted brick, plain white windows, cream shop front;
 *  - 9, 11 and 13: one design of 1983 in white brick with red frames, box bays with rails, two shallow gables, a roof terrace between them.
 *    BAG's borders lie up to a metre beside the fronts' own; the fronts follow the photographs.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {grey: 'greyBrick', b3: 'red', b5: 'blue', w9: 'sandstone', redF: 'pink', cream: 'ochre', shop: 'bronze', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHR} = windowKinds(C.redF, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);

export function buildNieuweHoogstraat113(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-4.3, 0.375], [35.27, 17.4]), {L0, P, settle, rings} = q, r = raw.nativeRings;
  // 1: the porches and balcony slots BAG cuts out of the front are drawn on it; 9 to 13: the borders of the fronts
  rings[0] = settle([[-4.3, 0.375], r[0][14], ...r[0].slice(15, 20), r[0][23], r[0][24]]);
  const X = P(28.9, 0), Y = P(37.0, 0);
  rings[3] = settle([r[3][0], r[3][1], r[3][2], r[3][3], X]); rings[4] = settle([r[4][0], r[4][1], X, Y]); rings[5] = settle([r[5][0], r[5][1], Y, r[5][4], r[5][5]]);
  // 1 stands in two parts: the tower part, and the lower one at the right
  const K: V2 = [-4.9, -1.642], M = P(7.9, 0), Z: V2 = [1.92, -3.92]; rings[6] = settle([M, r[0][14], ...r[0].slice(15, 18), Z]); rings[0] = settle([[-4.3, 0.375], M, Z, r[0][18], K]);
  joinRow(q, rings, [0, 6, 1, 2, 3, 4, 5]);
  const [s1, s2, s3] = [11.6, 17.62, 23.36];

  // ---- 1: white-grey brick, tower and slot
  const H1 = q.house(rings[0], 0, s1), y1a = [[5.35, 6.95], [7.75, 9.6], [10.35, 12.25]] as V2[];
  const f1 = front('n203', H1.L, [[4.1, C.grey], [99, C.grey]], [
    ...y1a.map(y => at(0.82, 0.72, y, SASH(1, 3))), ...[[5.85, 6.95], [8.4, 9.6], [11.1, 12.3], [13.95, 15.0], [16.4, 17.8]].map(y => at(4.98, 1.3, y as V2, SASH(2, 1))), ...[[5.75, 7.0], [8.25, 9.7], [11.2, 12.45]].map(y => at(9.92, 1.3, y as V2, SASH(2, 1))),
    ...[[5.25, 7.2], [7.95, 9.9], [10.65, 12.55]].map(y => at(6.75, 1.5, y as V2, SASHD(2, 1))), ...[[13.95, 15.0], [16.4, 17.8]].map(y => at(6.95, 1.4, y as V2, SASH(2, 1))),
    shopBay(0.5, 4.1, [0.2, 3.95], [4.25, 4.75]), at(5.2, 0.92, [0.75, 2.6], SASHD(1, 1)), at(6.7, 1.5, [3.25, 4.15], SASH(2, 1)), at(9.85, 2.2, [0.1, 2.2], SASHD(2, 1)), at(9.85, 1.1, [3.2, 4.4], SASH(1, 1))], (t, F) => {
    slab(t, F.f, 3.95, 4.18, 7.8, 0.72, 0.1, C.hard, 0); longBand(t, F, 0, F.len, 4.9, 5.06, 0.2, C.iron); for (const s of [0.24, 4.42]) slab(t, F.f, s, 0.02, 0.38, 4.16, 0.16, C.iron, 0); for (let k = 0; k < 8; k++) slab(t, F.f, 5.2, 2.75 + k * 0.17, 0.94, 0.06, 0.07, C.frame, 0); for (let k = 0; k < 4; k++) slab(t, F.f, 6.7, 2.55 + k * 0.17, 1.6, 0.06, 0.07, C.frame, 0);
    // white panels under the windows, a grey ledge at every floor
    for (const [y0, y1] of [[5.1, 5.8], [7.5, 8.34], [10.2, 11.04], [13.2, 13.88], [15.55, 16.34]]) slab(t, F.f, 4.98, y0, 1.42, y1 - y0, 0.06, C.white, 0); for (const [y0, y1] of [[7.5, 8.2], [10.2, 11.14]]) slab(t, F.f, 9.92, y0, 1.42, y1 - y0, 0.06, C.white, 0); for (const [y0, y1] of [[13.2, 13.88], [15.55, 16.34]]) slab(t, F.f, 6.95, y0, 1.52, y1 - y0, 0.06, C.white, 0);
    for (const y of [7.2, 9.88]) for (const [s, w] of [[0.82, 0.82], [4.98, 1.42], [9.92, 1.42]]) slab(t, F.f, s, y, w, 0.26, 0.09, C.hard, 0); for (const s of [4.98, 6.95]) slab(t, F.f, s, 15.2, 1.45, 0.24, 0.09, C.hard, 0);
    longBand(t, F, 0, F.len, 12.72, 13.12, 0.16, C.iron); longBand(t, F, 0, 7.9, 18.1, 18.5, 0.16, C.white); slab(t, F.f, 7.92, 0.6, 0.09, 12.1, 0.09, C.hard, 0);
    // the pointed balconies: a dark floor, a white parapet
    for (const [y, h] of [[4.95, 0.9], [7.45, 1.0], [10.15, 1.0]]) { cantedBayOn(t, F.f, {plan: {t: 6.72, base: 1.95, front: 0.16, out: 1.05}, body: [y + 0.14, y + 0.14 + h], colours: {wall: C.white, trim: C.white, glass: 'glass', frame: C.white}, bands: [{y: y + 0.13 + h, h: 0.08, d: 0.05, colour: C.hard}], corbel: {y0: y, foot: 0.96, colour: C.iron}}); }
  });

  // ---- 3: white blocks and carved keystones
  const H3 = q.house(rings[1], s1, s2), b3 = [1.0, 2.92, 4.5], y3 = [pair(4.95, 6.7), pair(7.85, 9.7), pair(10.95, 12.75)];
  const f3 = front('n203', H3.L, [[4.35, C.iron], [99, C.b3]], [...cells(b3, 1.08, y3, SASH(2, 2), 0.14), at(0.85, 0.72, [0.1, 3.6], DOOR(2.75)), shopBay(1.45, 4.7, [0.4, 3.55], [3.68, 4.12]), at(5.2, 0.78, [0.1, 3.6], DOOR(2.75))], (t, F) => {
    shopFrame(t, F, [3.62, 4.18, 4.55], [[0.18, 0.34], [F.len - 0.18, 0.34]], {pier: C.white, fascia: C.iron, cornice: C.white}, {proj: 0.36}); for (const s of [0.18, F.len - 0.18]) { slab(t, F.f, s, 3.3, 0.44, 0.5, 0.2, C.white, 0); slab(t, F.f, s, 1.5, 0.4, 0.18, 0.16, C.white, 0); slab(t, F.f, s, 2.7, 0.4, 0.18, 0.16, C.white, 0); }
    for (const s of b3) for (const [y0, y1] of y3) { archBand(t, F, s, y1 + 0.02, 1.3, 0.16, C.b3, 0.3, 0.07); slab(t, F.f, s, y0 - 0.14, 1.3, 0.14, 0.13, C.white, 0); jambBlocks(t, F, s, 1.08, [y0 + 0.05, (y0 + y1) / 2 - 0.1, y1 - 0.08], C.white); slab(t, F.f, s, y1 + 0.1, 0.2, 0.52, 0.16, C.white, 0); poly(t, F.f, s, y1 + 0.24, [[-0.15, 0], [0, -0.16], [0.15, 0], [0.17, 0.24], [0, 0.36], [-0.17, 0.24]], 0.22, C.white, 0); }
    for (let k = 0; k < 10; k++) for (const s of [0.17, F.len - 0.17]) slab(t, F.f, s, 4.75 + k * 0.88, k % 2 ? 0.3 : 0.24, 0.24, 0.07, C.white, 0);
    entablature(t, F, [13.5, 14.15, 14.85], C.white, {proj: 0.8}); for (const s of [0.16, 1.95, 3.75, F.len - 0.16]) { slab(t, F.f, s, 13.35, 0.22, 0.95, 0.32, C.white, 0); slab(t, F.f, s, 13.95, 0.26, 0.3, 0.55, C.white, 0); } for (const s of [0.25, F.len - 0.25]) slab(t, F.f, s, 14.85, 0.45, 0.14, 0.8, C.white, 0); drawHoistBeam(t, F, 2.95, 15.0, {c: C.white, reach: 1.5, out: 0.1});
  });

  // ---- 5: blue-grey brick
  const H5 = q.house(rings[2], s2, s3), b5 = [0.86, 2.54, 4.28], y5 = [pair(4.05, 6.0), pair(6.7, 8.45), pair(9.95, 11.85)];
  const f5 = front('n203', H5.L, [[3.35, C.cream], [99, C.b5]], [...cells(b5, 1.24, y5, SASH(1, 2)), at(0.72, 0.82, [0.1, 3.0], DOOR(2.35)), shopBay(1.72, 4.72, [0.25, 2.35], [2.5, 3.25])], (t, F) => {
    shopFrame(t, F, [3.35, 3.62, 3.86], [[0.12, 0.2], [1.42, 0.34], [5.05, 0.34]], {pier: C.cream, fascia: C.cream, cornice: C.cream}, {proj: 0.34}); slab(t, F.f, 3.22, 2.46, 3.0, 0.84, 0.05, C.white, 0); for (const s of [1.42, 5.05]) slab(t, F.f, s, 3.12, 0.44, 0.24, 0.18, C.cream, 0);
    for (const s of b5) for (const [y0, y1] of y5) { slab(t, F.f, s, y0 - 0.12, 1.42, 0.12, 0.13, C.iron, 0); slab(t, F.f, s, y1 + 0.02, 1.4, 0.16, 0.05, C.iron, 0); }
    entablature(t, F, [12.3, 12.62, 13.0], C.white, {proj: 0.42}); drawHoistBeam(t, F, 2.4, 13.05, {c: C.hard, reach: 1.6, out: 0.1}); slab(t, F.f, F.len - 0.14, 3.9, 0.08, 8.4, 0.08, C.hard, 0);
  });

  // ---- 9 to 13: one design of 1983
  /** a red-framed strip of windows: the red head, posts and foot round white lights */
  const strip = (t: BuildingTools, F: FR, s0: number, s1_: number, y0: number, y1: number) => { slab(t, F.f, (s0 + s1_) / 2, y1 + 0.02, s1_ - s0 + 0.2, 0.17, 0.09, C.redF, 0); slab(t, F.f, (s0 + s1_) / 2, y0 - 0.09, s1_ - s0 + 0.2, 0.07, 0.11, C.redF, 0); for (const s of [s0 - 0.06, s1_ + 0.06]) slab(t, F.f, s, y0, 0.08, y1 - y0, 0.08, C.redF, 0); };
  const lights = (s0: number, s1_: number, y: V2, n: number) => at((s0 + s1_) / 2, s1_ - s0, y, SASH(n, 2));
  /** a white box bay with red heads: rails before the lower part of the glass */
  const box = (t: BuildingTools, F: FR, s: number, w: number, y0: number, floors: V2[], out = 0.5) => { const top = floors[floors.length - 1][1] + 0.42, f = w - 0.34; cantedBayOn(t, F.f, {plan: {t: s, base: w, front: f, out}, body: [y0, top], colours: {wall: C.white, trim: C.white, glass: 'glass', frame: C.redF}, windows: floors.map(([a, c]) => ({y0: a, y1: c, cols: 2, rows: 2, rowWeights: [1, 1], sideCols: 1, margin: 0.06, out: 0.02})), bands: [{y: top - 0.04, h: 0.12, d: 0.08, colour: C.white}, ...floors.map(([, c]) => ({y: c + 0.03, h: 0.14, d: 0.06, colour: C.redF}))]}); for (const [a] of floors) ironRail(t, F, s, f, a + 0.04, 0.95, C.iron, out + 0.1); };
  const gabled = (t: BuildingTools, F: FR, apex: number) => { const e = 14.75; poly(t, F.f, 0, 0, [[0.01, 14.4], [F.len - 0.01, 14.4], [F.len - 0.01, e - 0.08], [apex, 15.34], [0.01, e - 0.08]], 0.05, C.w9, 0); for (const [x0, x1, y0, y1] of [[0, apex, e, 15.42], [apex, F.len, 15.42, e]]) poly(t, F.f, 0, 0, [[x0, y0 - 0.22], [x1, y1 - 0.22], [x1, y1], [x0, y0]], 0.12, C.hard, 0); drawHoistBeam(t, F, apex, 14.55, {c: C.hard, reach: 1.9, out: 0.1}); };
  const H9 = q.house(rings[3], s3, 28.9), f9 = front('n203', H9.L, [[3.42, C.redF], [99, C.w9]], [lights(0.6, 2.15, [4.0, 5.95], 2), lights(2.35, 4.7, [4.7, 5.95], 3), lights(0.6, 4.7, [7.35, 8.65], 5), lights(2.4, 4.7, [10.05, 11.3], 3), lights(0.6, 4.7, [12.95, 14.05], 5), shopBay(0.55, 2.7, [0.5, 2.42], [2.5, 3.1]), at(3.2, 0.8, [0.1, 3.0], DOORD(2.3)), at(4.2, 0.95, [0.5, 3.0], SASHD(1, 2))], (t, F) => {
    for (const s of [0.28, 5.2]) slab(t, F.f, s, 0.02, 0.4, 3.36, 0.18, C.redF, 0); slab(t, F.f, 1.62, 2.46, 2.16, 0.92, 0.06, C.iron, 0); slab(t, F.f, 2.62, 3.42, 5.1, 0.22, 0.42, C.white, 0);
    strip(t, F, 0.6, 4.7, 4.7, 5.95); strip(t, F, 0.6, 4.7, 7.35, 8.65); strip(t, F, 2.4, 4.7, 10.05, 11.3); strip(t, F, 0.6, 4.7, 12.95, 14.05); ironRail(t, F, 1.38, 1.6, 3.95, 0.92, C.iron, 0.14); box(t, F, 1.2, 1.95, 9.55, [[9.85, 11.95]]); gabled(t, F, 2.75);
  });
  const H11 = q.house(rings[4], 28.9, 37.0), f11 = front('n203', H11.L, [[3.2, C.shop], [99, C.w9]], [lights(0.12, 3.6, [4.7, 6.0], 4), lights(4.45, 7.98, [4.7, 6.0], 4), ...([[7.35, 8.65], [10.05, 11.3]] as V2[]).flatMap(y => [lights(0.08, 0.6, y, 1), lights(2.92, 3.6, y, 1), lights(4.45, 5.02, y, 1), lights(7.36, 7.98, y, 1)]), at(0.5, 0.82, [0.1, 2.95], DOOR(2.2)), shopBay(1.1, 2.95, [0.5, 2.95], [3.24, 3.56]), shopBay(4.5, 6.9, [0.5, 2.95], [3.24, 3.56]), at(7.55, 0.85, [0.1, 2.95], DOOR(2.2))], (t, F) => {
    longBand(t, F, 0, F.len, 3.2, 3.6, 0.1, C.shop); for (const s of [0.12, 3.9]) slab(t, F.f, s, 0.02, 0.18, 3.16, 0.12, C.shop, 0);
    strip(t, F, 0.12, 3.6, 4.7, 6.0); strip(t, F, 4.45, 7.98, 4.7, 6.0); for (const [x0, x1] of [[0.08, 0.6], [2.92, 3.6], [4.45, 5.02], [7.36, 7.98]]) { strip(t, F, x0, x1, 7.35, 8.65); strip(t, F, x0, x1, 10.05, 11.3); slab(t, F.f, (x0 + x1) / 2, 8.88, x1 - x0 + 0.1, 1.02, 0.05, C.shop, 0); }
    for (const s of [1.76, 6.19]) { box(t, F, s, 2.14, 6.75, [[6.98, 9.0], [9.85, 11.9]]); slab(t, F.f, s, 9.42, 2.3, 0.2, 0.62, C.white, 0); } longBand(t, F, 0, F.len, 11.75, 12.08, 0.08, C.white); ironRail(t, F, F.len / 2, F.len - 0.2, 12.1, 0.85, C.iron, -0.12); slab(t, F.f, 4.05, 3.65, 0.09, 8.2, 0.08, C.hard, 0);
  });
  const H13 = q.house(rings[5], 37.0, 43.07), f13 = front('n203', H13.L, [[3.42, C.shop], [99, C.w9]], [lights(0.72, 3.0, [4.7, 5.95], 3), lights(3.2, 4.85, [4.0, 5.95], 2), lights(0.72, 4.85, [7.35, 8.65], 5), lights(0.72, 3.0, [10.05, 11.3], 3), lights(0.72, 4.85, [12.95, 14.05], 5), at(1.0, 0.95, [0.1, 2.9], DOORD(2.2)), shopBay(1.7, 4.95, [0.3, 2.9], [3.04, 3.36])], (t, F) => {
    for (const s of [0.28, 5.4]) slab(t, F.f, s, 0.02, 0.4, 3.36, 0.18, C.shop, 0); slab(t, F.f, 2.75, 3.42, 5.1, 0.16, 0.42, C.white, 0);
    strip(t, F, 0.72, 4.85, 4.7, 5.95); strip(t, F, 0.72, 4.85, 7.35, 8.65); strip(t, F, 0.72, 3.0, 10.05, 11.3); strip(t, F, 0.72, 4.85, 12.95, 14.05); ironRail(t, F, 4.02, 1.7, 3.95, 0.92, C.iron, 0.14); box(t, F, 4.1, 1.95, 9.55, [[9.85, 11.95]]); gabled(t, F, 3.03);
  });

  // ---- 1 on the Kloveniersburgwal: two columns of windows between white panels, glass rails, the glazed shop on black posts
  const LK = line([-2.359, -5.796], K), LC = line(K, [-4.3, 0.375]), yk: V2[] = [[5.9, 7.0], [8.1, 9.7], [10.8, 12.4]], yf: V2[] = [[5.1, 7.05], [7.65, 9.7], [10.3, 12.4]], yt: V2[] = [[13.4, 15.0], [16.0, 17.6]];
  const f1k = front('w293', LK, [[99, C.grey]], [...yk.map(y => at(2.4, 1.2, y, SASH(2, 1))), ...yf.map(y => at(3.86, 1.24, y, SASH(2, 1))), ...yt.map(y => at(3.86, 1.24, y, SASH(2, 1))), at(0.95, 0.5, [0.2, 4.0], SASHD(1, 1)), at(3.6, 2.2, [0.2, 3.98], SASHD(3, 2))], (t, F) => {
    for (const [y0, y1] of [[5.12, 5.84], [7.6, 8.04], [10.2, 10.74]]) slab(t, F.f, 2.4, y0, 1.3, y1 - y0, 0.06, C.white, 0); for (const y0 of [12.98, 15.3]) slab(t, F.f, 3.86, y0, 1.34, y0 < 14 ? 0.36 : 0.64, 0.06, C.white, 0);
    for (const y of yf) ironRail(t, F, 3.86, 1.24, y[0] + 0.05, 0.85, C.iron, 0.08); for (const y of [7.2, 9.86, 12.5]) longBand(t, F, 1.7, 4.6, y, y + 0.2, 0.1, C.hard); longBand(t, F, 0, F.len, 12.72, 12.94, 0.16, C.iron);
    longBand(t, F, 0, F.len, 4.18, 4.9, 0.1, C.hard); longBand(t, F, 0, F.len, 4.9, 5.06, 0.2, C.iron); for (const s of [1.62, 4.72]) slab(t, F.f, s, 0.02, 0.34, 4.16, 0.16, C.iron, 0); longBand(t, F, 0, F.len, 18.1, 18.5, 0.16, C.white);
  });
  // the corner between the two streets: the shop door under a glass box, three floors of a pointed bay, a roof terrace and the tower's prow
  const mid = Math.hypot(0.6, 2.017) / 2, f1c = front('w254', LC, [[99, C.grey]], [at(mid, 1.4, [0.12, 2.5], SASHD(2, 1)), ...yt.map(y => at(mid, 1.3, y, SASH(2, 1)))], (t, F) => {
    slab(t, F.f, mid, 2.62, 1.8, 1.5, 0.7, C.white, 0); slab(t, F.f, mid, 2.78, 1.56, 1.18, 0.06, 'glass', 0.7); for (const s of [-0.8, 0, 0.8]) slab(t, F.f, mid + s, 2.74, 0.06, 1.26, 0.1, C.iron, 0.7);
    cantedBayOn(t, F.f, {plan: {t: mid, base: 1.96, front: 1.1, out: 0.8}, body: [5.0, 12.56], colours: {wall: C.white, trim: C.white, glass: 'glass', frame: C.frame}, windows: yk.map(([y0, y1]) => ({y0, y1: y1 - 0.05, cols: 2, rows: 1, sideCols: 1, margin: 0.08, out: 0.02})), bands: [5.0, 7.3, 10.0, 12.56].map(y => ({y, h: 0.16, d: 0.12, colour: C.iron})), corbel: {y0: 4.7, foot: 0.8, colour: C.iron}});
    slab(t, F.f, mid, 12.72, 1.9, 0.12, 0.9, C.iron, 0); ironRail(t, F, mid, 1.86, 12.84, 0.9, C.iron, 0.8); longBand(t, F, 0, F.len, 4.18, 4.68, 0.12, C.iron);
    poly(t, F.f, mid, 18.1, [[-1.04, 0], [1.04, 0], [1.04, 0.4], [-1.04, 0.4]], 1.0, C.white, 0);
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 9.5, eaves: 18.45, ridge: 18.5, run: 2}, 6: {depth: 9.5, eaves: 13.1, ridge: 13.15, run: 2}, 1: {depth: 9, eaves: 14.75, ridge: 17.4, run: 3.5}, 2: {depth: 9, eaves: 12.9, ridge: 15.0, run: 3}, 3: {depth: 9, eaves: 14.7, ridge: 15.4, across: true, acrossOnFront: true},
    4: {depth: 9, eaves: 14.0, ridge: 14.05, run: 2, steps: [{a: P(28.88, 0), b: P(37.02, 0), top: 12.1, depth: 1.5}]}, 5: {depth: 9, eaves: 14.7, ridge: 15.4, across: true, acrossOnFront: true},
  }, {walls: [C.grey, C.b3, C.b5, C.w9, C.w9, C.w9, C.grey], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.iron, C.redF, C.white, C.shop, null, null]}, [f1, f3, f5, f9, f11, f13, f1k, f1c], [L0, LK, LC]);
}
