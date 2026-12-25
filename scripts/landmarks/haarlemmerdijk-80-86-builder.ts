import type {BuildingTools} from './cultural-builders';
import {disc, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand} from './hand-block-kit';
import {front, windowKinds} from './canal-monument-row-kit';
import {cantedBayOn} from './canted-bay-kit';
import {at, lightRow, quayRow, raiseRow, shopBay, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-80-86-footprints.json';

/**
 * Haarlemmerdijk 80-86 (building coverage block F, 2026-12-22): the cream block of flats on the north-east side, 27 m, that stands like a
 * gate over a passage to the court, with live shops on the street floor (David's yes of 22 December 2026). Measured on rectified municipal
 * panoramas, one for every 5 m of front (b_20241211_1256_Track12, December 2024). Two wings with a shop, a band of white panels and a strip
 * of windows; between them the passage, 6 m high, with a gallery of flats, green-blue columns and round stair corners; on top a floor set back
 * behind the parapet. Rear walls are inferred (no panorama reaches the court); the passage is a deep opening, not a way through.
 */
const C = {body: 'ochre', shade: 'sandstone', teal: 'green', sign: 'blue', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), GRID = {depth: 0.5, edge: 0.06, bar: 0.05, frame: C.body, cols: 1, rows: 1, bars: [], back: C.shade};

export function buildHaarlemmerdijk8086(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-18.388, -0.281], [1.263, 18.099]), {L0, settle, rings} = q, {A, U, N} = L0;
  const sd = (p: number[]) => [(p[0] - A[0]) * U[0] + (p[1] - A[1]) * U[1], (p[0] - A[0]) * N[0] + (p[1] - A[1]) * N[1]];
  // the passage is drawn as an opening: BAG's notch for it goes
  rings[0] = settle(raw.nativeRings[0].filter(p => { const [s, d] = sd(p); return !(s > 10 && s < 18 && d > -5); }));
  const H = q.house(rings[0], 0, 26.91), gate = pairOf(8.82, 18.62), aG = (gate[0] + gate[1]) / 2;
  const f = front('n223', H.L, [[99, C.body]], [
    // left wing
    at(3.6, 4.9, [4.86, 6.22], SASH(8, 1)), shopBay(1.08, 6.1, [0.2, 2.42], [2.6, 2.94], 0.1), at(7.46, 1.94, [5.44, 6.28], GRID), at(7.7, 1.44, [2.9, 5.16], GRID), at(7.34, 1.7, [0.08, 1.98], DOOR()),
    // the gate
    at(aG, gate[1] - gate[0], [0.06, 6.3], {depth: 3.4, edge: 0.04, bar: 0.04, frame: C.body, cols: 1, rows: 1, bars: [], back: C.shade}),
    // right wing
    at(20.0, 1.94, [5.44, 6.28], GRID), at(19.76, 1.44, [2.9, 5.16], GRID), at(20.2, 2.1, [0.4, 1.86], SASH(2, 1)), at(23.98, 4.06, [4.86, 6.22], SASH(6, 1)), shopBay(21.98, 26.0, [0.12, 2.42], [2.58, 2.98], 0.2),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 7.62, 7.74, 0.1, C.white);
    // the wings: white panels under the window strips, dark lights over the shops
    for (const [s, w, n, dark] of [[3.6, 4.98, 5, true], [23.98, 4.14, 3, false]] as const) { slab(t, F.f, s, 6.24, w + 0.1, 0.12, 0.12, C.white, 0); slab(t, F.f, s, 4.7, w + 0.1, 0.14, 0.12, C.white, 0); slab(t, F.f, s, 3.9, w, 0.8, 0.06, C.white, 0); lightRow(t, F, s - w / 2, s + w / 2, 3.02, 3.86, n, {frame: C.frame, light: dark ? C.dark : 'glass'}); slab(t, F.f, s, 2.44, w, 0.12, 0.09, C.frame, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 + 0.05), 0.05, 0.12, 6.3, 0.11, C.frame, 0); }
    slab(t, F.f, 3.6, 2.58, 4.94, 0.4, 0.07, C.white, 0); for (const s of [1.7, 3.38, 5.0]) slab(t, F.f, s, 0.2, 0.09, 2.24, 0.09, C.frame, 0); slab(t, F.f, 3.6, 0.03, 5.0, 0.18, 0.1, C.frame, 0); slab(t, F.f, 23.98, 2.54, 4.1, 0.46, 0.17, C.sign, 0); for (const s of [22.56, 23.82, 25.14]) slab(t, F.f, s, 0.12, 0.1, 2.3, 0.1, C.frame, 0);
    // stairs behind mesh, high loggias, the shop door's panel
    for (const s of [7.7, 19.76]) { for (let k = 0; k < 9; k++) slab(t, F.f, s - 0.64 + k * 0.16, 2.92, 0.025, 2.22, 0.03, C.iron, -0.1); for (let k = 0; k < 6; k++) slab(t, F.f, s - 0.5 + k * 0.2, 3.1 + k * 0.28, 0.22, 0.09, 0.3, C.hard, -0.46); slab(t, F.f, s, 4.0, 1.4, 0.05, 0.03, C.iron, -0.1); }
    for (const s of [7.46, 20.0]) { slab(t, F.f, s, 5.46, 1.86, 0.3, 0.03, C.iron, -0.12); slab(t, F.f, s, 5.5, 0.8, 0.7, 0.05, C.frame, -0.46); } slab(t, F.f, 7.34, 2.06, 1.94, 0.68, 0.06, C.white, 0); slab(t, F.f, 20.2, 1.92, 2.2, 0.86, 0.06, C.white, 0); slab(t, F.f, 19.6, 0.5, 0.42, 1.24, 0.05, C.sign, -0.08);
    // inside the gate: the gallery of flats, the dark way to the court, the columns, the round corners
    slab(t, F.f, aG, 0.14, 9.7, 3.16, 0.12, C.iron, -3.36); slab(t, F.f, aG, 3.3, 9.7, 0.62, 0.9, C.body, -3.38); slab(t, F.f, aG, 3.92, 9.6, 0.05, 0.08, C.iron, -2.5); for (let k = 0; k < 7; k++) { slab(t, F.f, gate[0] + 0.85 + k * 1.35, 4.0, 1.1, 0.98, 0.05, C.white, -3.36); slab(t, F.f, gate[0] + 0.85 + k * 1.35, 4.12, 0.86, 0.76, 0.09, k % 2 ? C.teal : C.iron, -3.36); }
    for (const s of [11.62, 16.7]) slab(t, F.f, s, 0.02, 0.3, 6.26, 0.3, C.teal, -0.5); for (const s of [12.2, 14.7, 16.1]) slab(t, F.f, s, 0.02, 0.2, 3.28, 0.2, C.teal, -2.6); for (const s of [12.9, 15.4]) disc(t, F.f, s, 6.2, 0.12, 0.05, C.white, -1.4);
    for (const s of [gate[0] + 0.42, gate[1] - 0.42]) cantedBayOn(t, {...F.f, origin: [F.f.origin[0] - F.f.n[0] * 1.5, F.f.origin[1] - F.f.n[1] * 1.5]}, {plan: {t: s, base: 0.8, front: 0.42, out: 1.3}, body: [0.05, 3.72], colours: {wall: C.body, trim: C.body, glass: 'glass', frame: C.frame}, windows: [], bands: []});
    // the floor set back behind the parapet
    slab(t, F.f, 3.6, 7.7, 7.1, 1.9, 6, C.body, -7.2); slab(t, F.f, 3.6, 9.6, 7.3, 0.12, 6.6, C.white, -7.4); lightRow(t, F, 1.1, 6.1, 8.6, 9.0, 7, {frame: C.frame, light: C.dark}, -1.22); slab(t, F.f, 7.95, 9.6, 1.6, 0.12, 6.6, C.white, -7.4); slab(t, F.f, 24.2, 7.7, 5.2, 1.9, 5, C.body, -7.2); slab(t, F.f, 24.2, 9.6, 5.4, 0.12, 5.4, C.white, -7.3); for (const s of [22.6, 24.2, 25.8]) for (const y of [8.1, 8.86]) slab(t, F.f, s, y, 0.36, 0.34, 0.06, C.dark, -2.2);
  });
  raiseRow(b, raw, q, rings, {0: {depth: 12, eaves: 7.7, ridge: 7.74, run: 1, rear: 3.6}}, {walls: [C.body], roof: C.slate, ledge: C.white, frame: C.frame, doors: [null]}, [f], [L0]);
}
const pairOf = (a: number, b: number): [number, number] => [a, b];
