import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {type V2} from './canal-gables';
import {cantedBayOn} from './canted-bay-kit';
import {archBand, at, dormer, entablature, fan, headsAndSills, ironRail, joinRow, lightRow, quayRow, raiseRow, ribbon, shopBay, shopFrame, type RowSource} from './quay-row-kit';
import {stripedAwningOn} from './striped-awning-kit';
import source from './haarlemmerdijk-40-48-footprints.json';

/**
 * Haarlemmerdijk 40-48 (building coverage block F, 2026-12-22): five houses on four BAG buildings on the north-east side, 25 m, with live shops
 * on the street floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front
 * (b_20241211_1256_Track12, December 2024); parts that stand before the wall are brought back to their own distance. From the left:
 *  - 48: brown brick, a deep cornice on close brackets, a black shop front with a bowed window;
 *  - 46: cream Art Nouveau front, a round oriel with a balcony on top, coloured upper lights, eaves far over the street;
 *  - 44: orange brick, a square white oriel over three floors between round arches, the orange awning of the cafe;
 *  - 42: triple arched windows with blue sashes under a tall white cornice on brackets;
 *  - 40: three narrow windows a floor under a cream cornice.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {b48: 'bronze', b44: 'red', b42: 'pink', head: 'ochre', cream: 'sandstone', navy: 'blue', orange: 'gold', tint: 'green', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), {SASH: SASHN} = windowKinds(C.navy, C.dark), TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
const pins = (b: BuildingTools, F: FR, ss: number[], ys: number[]) => { for (const s of ss) for (const y of ys) { slab(b, F.f, s, y, 0.05, 0.4, 0.06, C.iron, 0); slab(b, F.f, s, y + 0.17, 0.15, 0.05, 0.06, C.iron, 0); } };

export function buildHaarlemmerdijk4048(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-19.63, -8.89], [-1.36, 8.07]), {L0, P, settle, rings} = q, r = raw.nativeRings[0], X = [0, 5.6, 11.35, 17.1, 21.2, 24.93];
  // 40 and 42 are two houses on one BAG building: split behind the street
  const M = P(X[4], 0), Z = P(X[4], -9), W = P(X[3], -9), E = P(X[5], -9);
  rings[4] = settle([r[3], M, Z, W]); rings[0] = settle([M, r[6], E, Z]);
  joinRow(q, rings, [3, 2, 1, 4, 0]);

  // ---- 48: the bowed shop window
  const H48 = q.house(rings[3], X[0], X[1]), b48 = [1.2, 2.98, 4.58], y48 = [pair(5.45, 7.72), pair(8.8, 10.55)];
  const f48 = front('n223', H48.L, [[5.2, C.iron], [99, C.b48]], [...cells(b48, 1.06, y48, SASH(2, 2)), at(0.55, 0.62, [0.1, 2.6], DOORD(2.2)), shopBay(1.05, 4.2, [0.62, 4.0], [4.14, 4.5], 0.34), at(4.8, 0.62, [0.1, 2.6], DOORD(2.2))], (t, F) => {
    longBand(t, F, 0, F.len, 4.56, 4.98, 0.12, C.iron); longBand(t, F, 0, F.len, 4.98, 5.1, 0.3, C.hard); longBand(t, F, 0, F.len, 5.1, 5.22, 0.2, C.iron);
    // the bow: a head and a sill that swing out over the pavement
    const bow = (y: number, h: number, d: number, col: Col) => { for (let k = 0; k < 6; k++) { const u = (k + 0.5) / 6 * 2 - 1; slab(t, F.f, 2.62 + u * 1.62, y, 0.56, h, 0.08 + d * (1 - u * u), col, 0); } };
    bow(4.06, 0.5, 0.24, C.iron); bow(0.08, 0.5, 0.26, C.navy); bow(0.58, 0.07, 0.3, C.iron); for (const s of [0.98, 4.28]) slab(t, F.f, s, 0.02, 0.12, 4.05, 0.14, C.iron, 0); for (const s of [0.13, F.len - 0.14]) { slab(t, F.f, s, 0.02, 0.24, 1.25, 0.16, C.navy, 0); slab(t, F.f, s, 1.27, 0.2, 3.3, 0.12, C.hard, 0); ribbon(t, F, [[s, 4.72], [s + (s < 1 ? 0.35 : -0.35), 4.82], [s + (s < 1 ? 0.75 : -0.75), 4.74]], 0.09, 0.16, C.cream); }
    for (const s of [0.55, 4.8]) slab(t, F.f, s, 2.75, 0.66, 1.1, 0.06, C.dark, 0);
    headsAndSills(t, F, b48, 1.08, y48, C.head, C.hard); for (const s of b48) for (const y of [5.85, 9.2]) slab(t, F.f, s, y, 1.06, 0.05, 0.04, C.iron, 0.02); longBand(t, F, 0, F.len, 8.12, 8.2, 0.04, C.head);
    entablature(t, F, [11.18, 11.72, 12.45], C.white, {proj: 0.82, dentils: 0.24}); for (const s of [0.36, 2.1, 3.7, F.len - 0.36]) slab(t, F.f, s, 11.36, 0.32, 0.34, 0.16, C.cream, 0);
  });

  // ---- 46: the round oriel
  const H46 = q.house(rings[2], X[1], X[2]), a46 = 2.28, sun = [[1.22, 1.22, 2], [2.28, 0.5, 1], [3.2, 1.02, 2], [4.12, 0.5, 1], [4.98, 0.86, 1]] as [number, number, number][];
  const f46 = front('n223', H46.L, [[4.1, C.cream], [99, C.cream]], [...sun.map(([s, w, n]) => at(s, w, [4.42, 5.9], SASH(n, 1))), at(4.8, 0.82, [7.95, 9.08], SASH(1, 1)), at(4.8, 0.82, [11.2, 12.08], SASH(1, 1)), at(a46, 1.72, [9.95, 12.1], SASH(3, 1)), shopBay(0.35, 3.3, [0.5, 2.72], [3.62, 3.92]), at(3.92, 0.62, [0.1, 2.5], DOORD(2.1)), at(4.98, 0.72, [0.1, 2.5], DOORD(2.1))], (t, F) => {
    shopFrame(t, F, [3.56, 3.94, 4.16], [[0.12, 0.2], [3.46, 0.16], [F.len - 0.1, 0.18]], {pier: C.cream, fascia: C.cream, cornice: C.cream}, {proj: 0.26}); lightRow(t, F, 0.3, 3.36, 2.82, 3.54, 6, {frame: C.frame, light: 'glass'}); lightRow(t, F, 3.58, 5.5, 2.62, 3.4, 4, {frame: C.frame, light: 'glass'}); slab(t, F.f, 0.2, 0.02, 0.36, 2.0, 0.14, C.iron, 0); slab(t, F.f, 5.62, 0.02, 0.24, 1.8, 0.14, C.iron, 0); slab(t, F.f, 1.82, 0.04, 2.9, 0.42, 0.1, C.cream, 0);
    // coloured upper lights, a flat drawing of their curls
    const curls = (s: number, w: number, y0: number, y1: number, o = 0) => { slab(t, F.f, s, y0, w, y1 - y0, 0.05, C.tint, o); const n = Math.max(1, Math.round(w / 0.42)); for (let k = 0; k < n; k++) { const m = s - w / 2 + (k + 0.5) * w / n; poly(t, F.f, m, (y0 + y1) / 2, [[-0.15, 0], [0, -0.13], [0.15, 0], [0, 0.13]], 0.09, C.cream, o); } };
    for (const [s, w] of sun) { curls(s, w, 6.06, 6.46); slab(t, F.f, s, 5.92, w + 0.1, 0.12, 0.1, C.cream, 0); } for (const s of [0.54, 1.94, 2.62, 3.78, 4.46, 5.48]) slab(t, F.f, s, 4.38, 0.12, 2.16, 0.12, C.cream, 0); longBand(t, F, 0.4, 5.55, 6.5, 6.62, 0.16, C.cream); longBand(t, F, 0.4, 5.55, 4.24, 4.36, 0.16, C.cream); for (const s of [2.28, 4.12]) ironRail(t, F, s, 0.55, 4.45, 0.4, C.iron, 0.12);
    for (const [y, h] of [[9.2, 0.52], [12.2, 0.5]]) { curls(4.8, 0.82, y, y + h); slab(t, F.f, 4.8, y - 0.12, 0.96, 0.12, 0.12, C.cream, 0); slab(t, F.f, 4.8, y + h, 1.0, 0.18, 0.1, C.cream, 0); } for (const y of [7.8, 11.06]) slab(t, F.f, 4.8, y, 1.06, 0.12, 0.14, C.iron, 0);
    cantedBayOn(t, F.f, {plan: {t: a46, base: 2.86, front: 1.3, out: 0.72}, body: [7.22, 9.62], corbel: {y0: 6.66, foot: 0.4, colour: C.cream}, colours: {wall: C.cream, trim: C.cream, glass: 'glass', frame: C.frame}, windows: [{y0: 7.5, y1: 8.62, cols: 2, rows: 1, sideCols: 1, margin: 0.08, out: 0.02}], bands: [{y: 7.3, h: 0.1, d: 0.07, colour: C.iron}, {y: 8.7, h: 0.07, d: 0.05, colour: C.cream}, {y: 8.8, h: 0.42, d: 0.05, colour: C.tint}, {y: 9.25, h: 0.12, d: 0.07, colour: C.cream}, {y: 9.5, h: 0.16, d: 0.16, colour: C.iron}]});
    for (let k = 0; k < 6; k++) poly(t, F.f, a46 - 0.55 + k * 0.22, 9.01, [[-0.08, 0], [0, -0.13], [0.08, 0], [0, 0.13]], 0.05, C.cream, 0.77);
    ironRail(t, F, a46, 1.5, 9.72, 0.92, C.iron, 0.72); for (const sg of [-1, 1]) for (const [o, x] of [[0.05, 1.42], [0.28, 1.2], [0.52, 0.96]]) slab(t, F.f, a46 + sg * x, 9.7, 0.1, 0.96, 0.24, C.cream, o); curls(a46, 1.72, 12.24, 12.66); slab(t, F.f, a46, 12.12, 1.86, 0.1, 0.1, C.cream, 0); slab(t, F.f, a46, 12.7, 1.94, 0.12, 0.12, C.cream, 0);
    slab(t, F.f, F.len / 2, 13.42, F.len - 0.03, 0.14, 1.0, C.white, 0); slab(t, F.f, F.len / 2, 13.56, F.len - 0.03, 0.16, 1.08, C.cream, 0); for (let k = 0; k < 9; k++) { const s = 0.25 + k * (F.len - 0.5) / 8; slab(t, F.f, s, 13.26, 0.08, 0.16, 0.86, C.cream, 0); slab(t, F.f, s, 12.94, 0.08, 0.32, 0.26, C.cream, 0); }
  });

  // ---- 44: the square white oriel
  const H44 = q.house(rings[1], X[2], X[3]), b44 = [1.38, 4.72], a44 = 3.08, y44 = [[5.0, 6.72], [8.0, 9.85]] as V2[];
  const f44 = front('n223', H44.L, [[3.95, C.white], [99, C.b44]], [...b44.flatMap(s => [...y44.map(y => at(s, 1.06, y, SASH(1, 2))), at(s, 1.06, [10.85, 12.35], SASH(1, 2))]), at(a44, 1.5, [11.3, 12.35], SASH(3, 1)), shopBay(0.55, 4.0, [0.45, 2.8], [3.62, 3.92]), at(4.72, 0.9, [0.1, 2.8], DOORD(2.15))], (t, F) => {
    shopFrame(t, F, [3.56, 3.94, 4.1], [[0.22, 0.36], [4.12, 0.14], [F.len - 0.24, 0.36]], {pier: C.iron, fascia: C.white, cornice: C.white}, {proj: 0.24}); stripedAwningOn(t, F.f, {head: [[0.45, 0.12], [F.len - 0.3, 0.12]], yHead: 3.5, drop: 0.72, proj: 1.1, stripe: 0.6, valance: 0.26, cheeks: true, colours: [C.orange, C.orange]});
    for (const s of b44) { for (const [y0, y1] of y44) { poly(t, F.f, s, y1 + 0.04, Array.from({length: 11}, (_, k): V2 => [0.55 * Math.cos(k * Math.PI / 10), 0.5 * Math.sin(k * Math.PI / 10)]), 0.05, C.white, 0); archBand(t, F, s, y1 + 0.06, 1.36, 0.68, C.head, 0.22, 0.09); slab(t, F.f, s, y0 - 0.14, 1.3, 0.13, 0.16, C.hard, 0); ironRail(t, F, s, 1.12, y0 + 0.02, 0.34, C.iron, 0.14); } slab(t, F.f, s, 10.71, 1.3, 0.13, 0.16, C.hard, 0); ironRail(t, F, s, 1.12, 10.87, 0.34, C.iron, 0.14); }
    for (const y of [6.62, 9.72]) for (const [x0, x1] of [[0.02, 0.62], [5.48, F.len - 0.02]]) longBand(t, F, x0, x1, y, y + 0.14, 0.06, C.hard);
    cantedBayOn(t, F.f, {plan: {t: a44, base: 1.98, front: 1.9, out: 0.5}, body: [4.35, 10.85], corbel: {y0: 4.12, foot: 0.3, colour: C.white}, colours: {wall: C.white, trim: C.white, glass: 'glass', frame: C.frame}, windows: [{y0: 5.25, y1: 6.98, cols: 1, rows: 2, rowWeights: [2.2, 1], sideCols: 1, margin: 0.42, out: 0.02}, {y0: 8.6, y1: 10.22, cols: 1, rows: 2, rowWeights: [2.2, 1], sideCols: 1, margin: 0.42, out: 0.02}], bands: [{y: 4.4, h: 0.12, d: 0.06, colour: C.white}, {y: 5.0, h: 0.1, d: 0.08, colour: C.white}, {y: 7.12, h: 0.12, d: 0.08, colour: C.white}, {y: 7.7, h: 0.1, d: 0.05, colour: C.white}, {y: 8.36, h: 0.1, d: 0.08, colour: C.white}, {y: 10.42, h: 0.14, d: 0.1, colour: C.white}, {y: 10.7, h: 0.18, d: 0.18, colour: C.white}]});
    for (const y of [5.12, 8.48]) ironRail(t, F, a44, 1.2, y, 0.4, C.iron, 0.58); ironRail(t, F, a44, 1.7, 10.9, 0.42, C.iron, 0.42); slab(t, F.f, a44, 12.4, 1.75, 0.14, 0.12, C.white, 0);
    entablature(t, F, [12.72, 12.98, 13.5], C.white, {proj: 0.55}); dormer(t, F, 3.24, 13.5, 1.55, 0.95, TRIM, {flat: true, lights: 2, out: -0.1}); drawHoistBeam(t, F, 3.24, 14.65, {c: C.white, reach: 1.2, out: 0.08});
  });

  // ---- 42: triple arched windows
  const H42 = q.house(rings[4], X[3], X[4]), a42 = 2.3, y42 = [[3.72, 5.42], [6.45, 7.92]] as V2[];
  const f42 = front('n223', H42.L, [[3.12, C.cream], [99, C.b42]], [...y42.flatMap(y => [at(a42, 1.3, y, SASHN(2, 1), {head: {spring: y[1] - 0.12, segmental: true}}), at(a42 - 1.06, 0.6, [y[0], y[1] - 0.1], SASHD(1, 1)), at(a42 + 1.06, 0.6, [y[0], y[1] - 0.1], SASHD(1, 1))]), at(0.92, 0.9, [0.1, 2.5], DOOR(2.1)), shopBay(2.12, 3.72, [0.62, 2.56], [2.64, 2.96])], (t, F) => {
    shopFrame(t, F, [2.6, 2.98, 3.12], [[0.18, 0.28], [1.66, 0.4], [F.len - 0.14, 0.24]], {pier: C.cream, fascia: C.cream, cornice: C.hard}, {proj: 0.16}); slab(t, F.f, 2.92, 0.04, 1.75, 0.52, 0.1, C.hard, 0);
    for (const [y0, y1] of y42) { slab(t, F.f, a42, y0 - 0.12, 2.92, 0.11, 0.15, C.white, 0); for (const s of [a42 - 1.42, a42 - 0.7, a42 + 0.7, a42 + 1.42]) slab(t, F.f, s, y0, 0.09, y1 - y0 - 0.02, 0.07, C.white, 0); ribbon(t, F, [[a42 - 1.45, y1 - 0.02], [a42 - 0.7, y1 + 0.06], [a42, y1 + 0.1], [a42 + 0.7, y1 + 0.06], [a42 + 1.45, y1 - 0.02]], 0.1, 0.08, C.white); fan(t, F, a42, y1 + 0.26, 2.95, C.head, 0.3); } ironRail(t, F, a42, 1.24, 6.52, 0.26, C.iron, 0.04); pins(t, F, [0.4, 3.9], [5.7, 8.35]);
    entablature(t, F, [8.88, 9.72, 10.2], C.white, {proj: 0.5}); for (let k = 0; k < 7; k++) slab(t, F.f, 0.35 + k * (F.len - 0.7) / 6, 9.3, 0.1, 0.42, 0.34, C.white, 0); slab(t, F.f, F.len / 2 - 0.1, 10.21, 2.3, 0.4, 1.0, C.white, -1.08);
  });

  // ---- 40
  const H40 = q.house(rings[0], X[4], X[5]), b40 = [0.76, 1.94, 3.06], y40 = [[4.02, 5.52, 2], [6.6, 7.92, 2], [8.82, 9.74, 1]] as [number, number, number][];
  const f40 = front('n223', H40.L, [[3.12, C.cream], [99, C.b42]], [...y40.flatMap(([y0, y1, n]) => b40.map((s, k) => at(s, k ? 0.68 : 0.82, [y0, y1], SASH(k ? 1 : 2, n)))), at(0.78, 0.8, [0.1, 2.5], DOORD(2.1)), shopBay(1.52, 3.36, [0.62, 2.56], [2.64, 2.96])], (t, F) => {
    shopFrame(t, F, [2.6, 2.98, 3.12], [[0.18, 0.24], [1.34, 0.22], [F.len - 0.16, 0.26]], {pier: C.cream, fascia: C.cream, cornice: C.hard}, {proj: 0.16}); slab(t, F.f, 2.44, 0.04, 1.95, 0.52, 0.1, C.hard, 0);
    for (const [y0, y1] of y40) for (let k = 0; k < 3; k++) { const w = k ? 0.68 : 0.82; for (const sg of [-1, 1]) slab(t, F.f, b40[k] + sg * (w / 2 + 0.05), y0, 0.08, y1 - y0, 0.05, C.white, 0); slab(t, F.f, b40[k], y0 - 0.12, w + 0.3, 0.11, 0.13, C.white, 0); slab(t, F.f, b40[k], y1 + 0.02, w + 0.18, 0.07, 0.05, C.white, 0); fan(t, F, b40[k], y1 + 0.16, w + 0.1, C.head, 0.24); } pins(t, F, [0.16, 1.36, 2.5], [5.82, 8.15]);
    entablature(t, F, [10.12, 10.62, 11.2], C.cream, {proj: 0.6});
  });

  raiseRow(b, raw, q, rings, {
    3: {depth: 9, eaves: 12.4, ridge: 13.8, run: 3}, 2: {depth: 10, eaves: 13.4, ridge: 13.8, run: 3}, 1: {depth: 9, eaves: 13.45, ridge: 15.4, run: 3}, 4: {depth: 9, eaves: 10.15, ridge: 11.6, run: 3}, 0: {depth: 9, eaves: 11.15, ridge: 12.4, run: 3},
  }, {walls: [C.b42, C.b44, C.cream, C.b48, C.b42], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.iron, C.iron, C.navy, C.iron]}, [f48, f46, f44, f42, f40], [L0]);
}
