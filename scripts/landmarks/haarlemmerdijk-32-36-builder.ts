import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand} from './hand-block-kit';
import {front, windowKinds} from './canal-monument-row-kit';
import {at, ironRail, joinRow, lightRow, quayRow, raiseRow, shopBay, type RowSource} from './quay-row-kit';
import {stripedAwningOn} from './striped-awning-kit';
import source from './haarlemmerdijk-32-36-footprints.json';

/**
 * Haarlemmerdijk 32-36 (building coverage block F, 2026-12-22): the pale blue block of 1984 on the north-east side, 15 m, with a passage to
 * the court and live shops on the street floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every
 * 5 m of front (b_20241211_1256_Track12, December 2024). Two towers with sloping walls beside their roof terraces hold a middle part of
 * navy window strips and white panels, balconies between them, over the passage and a glass shop on navy columns.
 * Rear walls are inferred (no panorama reaches the court); the passage is a deep dark opening, not a way through.
 */
const C = {body: 'blue', navy: 'green', teal: 'gold', awning: 'red', shade: 'greyBrick', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.navy, C.dark), LOGGIA = {depth: 0.85, edge: 0.05, bar: 0.05, frame: C.body, cols: 1, rows: 1, bars: [], back: C.shade};

export function buildHaarlemmerdijk3236(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-13.7, 4.86], [-2.54, 15.2]), {L0, P, settle, rings} = q, r = raw.nativeRings[0], X = [0, 4.08, 11.28, 15.21];
  // one BAG building in three parts: the towers and the middle
  rings[0] = settle([P(0, 0), P(X[1], 0), P(X[1], -12), r[9], r[10], r[11], r[12], r[13]]); rings[1] = settle([P(X[1], 0), P(X[2], 0), P(X[2], -12), P(X[1], -12)]); rings[2] = settle([P(X[2], 0), P(X[3], 0), r[2], r[3], r[4], r[5], r[6], r[7], P(X[2], -12)]);
  joinRow(q, rings, [0, 1, 2]);
  const loggia = (t: BuildingTools, F: FR, s: number, w: number, y0: number) => { for (const k of [-1, 0, 1]) { slab(t, F.f, s + k * w / 3.1, y0 + 0.02, w / 3.6, 1.12, 0.05, C.frame, -0.82); slab(t, F.f, s + k * w / 3.1, y0 + 0.12, w / 4.6, 0.92, 0.09, 'glass', -0.82); } ironRail(t, F, s, w - 0.1, y0 + 0.02, 0.24, C.hard, 0.02); };
  /** a tower: the high strip at one side, its wall sloping down over the terrace */
  const tower = (t: BuildingTools, F: FR, x0: number, x1: number, hi: number, lo: number) => { slab(t, F.f, (x0 + x1) / 2, 11.12, x1 - x0, 2.7, 9.6, C.body, -9.6); slab(t, F.f, (x0 + x1) / 2, 13.82, x1 - x0 + 0.06, 0.08, 9.7, C.hard, -9.64); poly(t, F.f, 0, 0, hi < lo ? [[hi, 11.1], [lo, 11.1], [lo, 11.45], [hi, 13.25]] : [[lo, 11.1], [hi, 11.1], [hi, 13.25], [lo, 11.45]], 0.25, C.shade, -1.3); const m = (hi + lo) / 2; poly(t, F.f, 0, 0, hi < lo ? [[hi, 13.0], [lo, 11.2], [lo, 11.55], [hi, 13.35]] : [[lo, 11.2], [hi, 13.0], [hi, 13.35], [lo, 11.55]], 0.55, C.body, -1.05); ironRail(t, F, m, Math.abs(hi - lo) - 0.08, 11.2, 0.78, C.iron, -0.14); };

  // ---- the left tower
  const H0 = q.house(rings[0], X[0], X[1]), a0 = 2.42;
  const f0 = front('n223', H0.L, [[99, C.body]], [at(a0, 2.6, [9.22, 10.62], SASH(3, 1)), at(a0, 2.6, [6.68, 8.2], SASH(3, 1)), at(a0, 2.64, [3.98, 5.4], LOGGIA), shopBay(0.56, 3.72, [0.72, 2.74], [2.92, 3.26], 0.06)], (t, F) => {
    for (const y of [9.22, 6.68]) for (const k of [-1, 1]) slab(t, F.f, a0 + k * 0.44, y, 0.1, y > 9 ? 1.4 : 1.52, 0.05, C.navy, -0.05); for (let k = 0; k < 3; k++) slab(t, F.f, a0 + (k - 1) * 0.87, 5.86, 0.76, 0.66, 0.05, C.white, 0); slab(t, F.f, a0, 5.56, 2.62, 0.2, 0.05, C.white, 0); slab(t, F.f, a0, 6.54, 2.7, 0.12, 0.07, C.navy, 0); slab(t, F.f, a0, 5.76, 2.7, 0.08, 0.07, C.navy, 0); slab(t, F.f, a0, 10.7, 2.66, 0.34, 0.05, C.white, 0); loggia(t, F, a0, 2.6, 3.98);
    slab(t, F.f, 2.14, 0.04, 3.24, 0.68, 0.1, C.teal, 0); for (const s of [0.52, 2.14, 3.76]) slab(t, F.f, s, 0.72, 0.08, 2.04, 0.09, C.teal, 0); stripedAwningOn(t, F.f, {head: [[0.5, 0.1], [3.78, 0.1]], yHead: 2.9, drop: 0.1, proj: 0.42, stripe: 0.55, valance: 0.24, cheeks: false, colours: [C.white, C.white]}); slab(t, F.f, 0.36, 0.3, 0.09, 11, 0.12, C.white, 0);
    tower(t, F, 0.02, 1.06, 1.06, F.len - 0.3);
  });

  // ---- the middle: passage, glass shop, window strips and balconies
  const H1 = q.house(rings[1], X[1], X[2]), strips = [1.18, 6.0], mid = 3.6;
  const f1 = front('n223', H1.L, [[99, C.body]], [...strips.flatMap(s => ([[5.0, 6.36], [7.42, 8.86], [10.72, 11.3]] as [number, number][]).map(y => at(s, 1.98, y, SASH(2, 1)))), at(mid, 2.5, [5.0, 6.78], LOGGIA), at(mid, 2.5, [7.32, 9.42], LOGGIA), at(mid, 2.5, [9.9, 11.7], LOGGIA), at(1.46, 2.6, [0.06, 3.84], {...LOGGIA, depth: 1.6, back: C.dark}), shopBay(3.1, 6.9, [0.5, 2.74], [3.02, 3.34], 0.06)], (t, F) => {
    for (const s of strips) { for (const [y0, y1] of [[6.5, 6.84], [6.98, 7.3], [8.98, 9.34], [9.46, 9.86], [9.98, 10.6]]) for (const k of [-1, 1]) slab(t, F.f, s + k * 0.5, y0, 0.9, y1 - y0, 0.05, C.white, 0); for (const y of [4.88, 6.38, 6.86, 7.32, 8.88, 9.36, 9.88, 10.62, 11.32]) slab(t, F.f, s, y, 2.12, 0.09, 0.08, C.navy, 0); for (const k of [-1, 0, 1]) slab(t, F.f, s + k * 1.03, 4.9, 0.08, 6.5, 0.09, C.navy, 0); }
    for (const [y, o] of [[4.72, 0.1], [7.06, 0.42], [9.62, 0.42]]) { slab(t, F.f, mid, y, 2.62, 0.26, o, C.body, 0); if (o > 0.2) ironRail(t, F, mid, 2.5, y + 0.28, 0.82, C.hard, o - 0.08); } loggia(t, F, mid, 2.4, 5.0); for (const s of [2.9, 3.6, 4.3]) slab(t, F.f, s, 7.6, 0.34, 0.3, 0.3, 'slate', 0.02);
    // the two flat hoods over the strips
    for (const [s, w] of [[1.36, 2.8], [5.86, 2.76]]) { slab(t, F.f, s, 11.92, w, 0.52, 0.5, C.body, 0); slab(t, F.f, s, 12.44, w + 0.06, 0.09, 0.56, C.hard, 0); }
    // the passage and the glass shop on its columns
    for (const s of [0.1, 2.88, 7.02]) slab(t, F.f, s, 0.02, 0.24, 3.84, 0.12, s === 0.1 ? C.body : C.navy, 0); lightRow(t, F, 3.04, 6.88, 3.44, 3.84, 4, {frame: C.frame, light: 'glass'}); slab(t, F.f, 4.98, 2.78, 3.9, 0.2, 0.07, C.frame, 0); slab(t, F.f, 4.98, 3.0, 3.9, 0.4, 0.05, C.white, 0); for (const s of [4.6, 5.76]) slab(t, F.f, s, 0.5, 0.08, 2.28, 0.09, s < 5 ? C.frame : C.navy, 0); slab(t, F.f, 3.78, 0.04, 1.6, 0.48, 0.08, C.frame, 0); for (const [y, h] of [[0.5, 0.3], [2.0, 0.12]]) slab(t, F.f, 5.18, y, 1.1, h, 0.07, C.navy, 0); longBand(t, F, 0, F.len, 3.88, 3.98, 0.05, C.shade);
  });

  // ---- the right tower
  const H2 = q.house(rings[2], X[2], X[3]), a2 = 1.68;
  const f2 = front('n223', H2.L, [[99, C.body]], [at(a2, 2.62, [9.1, 10.5], SASH(3, 1)), at(a2, 2.64, [6.44, 8.04], LOGGIA), at(a2, 2.64, [3.88, 5.38], LOGGIA), shopBay(0.38, 3.52, [0.6, 2.62], [2.88, 3.2], 0.06)], (t, F) => {
    for (const k of [-1, 1]) slab(t, F.f, a2 + k * 0.44, 9.1, 0.1, 1.4, 0.05, C.navy, -0.05); slab(t, F.f, a2, 10.58, 2.66, 0.34, 0.05, C.white, 0); loggia(t, F, a2, 2.6, 3.88); loggia(t, F, a2, 2.6, 6.44);
    slab(t, F.f, 1.95, 0.04, 3.2, 0.56, 0.1, C.frame, 0); for (const s of [0.36, 1.95, 2.6, 3.54]) slab(t, F.f, s, 0.6, 0.08, 2.04, 0.09, C.frame, 0); stripedAwningOn(t, F.f, {head: [[0.34, 0.1], [3.58, 0.1]], yHead: 2.86, drop: 0.12, proj: 0.4, stripe: 0.6, valance: 0.18, cheeks: false, colours: [C.awning, C.awning]}); slab(t, F.f, F.len - 0.26, 0.3, 0.09, 13, 0.12, C.white, 0);
    tower(t, F, 3.04, F.len - 0.02, 3.04, 0.3);
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 12, eaves: 11.14, ridge: 11.18, run: 1, rear: 3.4}, 1: {depth: 12, eaves: 12.1, ridge: 12.14, run: 1}, 2: {depth: 12, eaves: 11.14, ridge: 11.18, run: 1, rear: 8.8},
  }, {walls: [C.body, C.body, C.body], roof: C.slate, ledge: C.hard, frame: C.frame, doors: [null]}, [f0, f1, f2], [L0]);
}
