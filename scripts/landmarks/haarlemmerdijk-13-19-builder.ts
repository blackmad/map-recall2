import type {BuildingTools} from './cultural-builders';
import {letters, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {gableFace, type V2} from './canal-gables';
import {cantedBayOn} from './canted-bay-kit';
import {at, dormer, entablature, fan, ironRail, joinRow, lightRow, quayRow, raiseRow, ribbon, shopBay, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-13-19-footprints.json';

/**
 * Haarlemmerdijk 13-19 (building coverage block F, 2026-12-22): one BAG building of 1905 that is three houses, 17 m on the south-west side,
 * with live shops on the street floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas: 13-17 from
 * TMX7316010203-002620 of 2022 (wrapped in scaffolding in December 2024), 19 from b_20241211_1256_Track12; parts that stand before the
 * wall are brought back to their own distance. From the left:
 *  - 13-15: dark brick with thin red bands, a wide white bay window over two floors with a balcony on top, a wooden loft under a flat pediment;
 *  - 17: the same brick, two windows a floor, a hoist dormer on the cornice;
 *  - 19: a lower house in brown brick, white sashes, the locksmith's dark fascia with gold letters.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {brick: 'bronze', band: 'red', b19: 'pink', wood: 'brick', steel: 'greyBrick', gold: 'gold', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), WOOD = {trim: C.wood, frame: C.frame, dark: C.dark};
const Y = [pair(4.88, 6.76), pair(7.62, 9.42), pair(10.3, 12.1)];
/** a window of the 1905 block: white jambs, a flat brick head, a stone sill */
const dress = (b: BuildingTools, F: FR, s: number, w: number, y: [number, number]) => { for (const sg of [-1, 1]) slab(b, F.f, s + sg * (w / 2 + 0.04), y[0], 0.08, y[1] - y[0], 0.05, C.white, 0); slab(b, F.f, s, y[1], w + 0.16, 0.08, 0.05, C.white, 0); fan(b, F, s, y[1] + 0.12, w, C.band, 0.2); slab(b, F.f, s, y[0] - 0.11, w + 0.2, 0.11, 0.13, C.hard, 0); };
/** the cornice on brackets with its thin red bands on the wall below */
const lid = (b: BuildingTools, F: FR, x0: number, x1: number) => { entablature(b, F, [12.56, 12.86, 13.2], C.white, {proj: 0.6, t0: x0, t1: x1}); const n = Math.max(3, Math.round((x1 - x0) / 0.42)); for (let k = 0; k < n; k++) slab(b, F.f, x0 + 0.14 + k * (x1 - x0 - 0.28) / (n - 1), 12.5, 0.09, 0.36, 0.34, C.white, 0); };
const stripes = (b: BuildingTools, F: FR, spans: V2[], ys: number[]) => { for (const y of ys) for (const [x0, x1] of spans) longBand(b, F, x0, x1, y, y + 0.09, 0.04, C.band); };
/** the four white stones in a row under a window */
const stones = (b: BuildingTools, F: FR, s: number, y: number) => { for (let k = 0; k < 4; k++) slab(b, F.f, s + (k - 1.5) * 0.23, y, 0.11, 0.11, 0.05, C.white, 0); };

export function buildHaarlemmerdijk1319(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [17.707, -5.247], [5.095, -16.88]), {L0, P, settle, rings} = q, r = raw.nativeRings[0], X = [0, 9.05, 12.96, 17.158];
  // one BAG building, three houses: split at the party walls
  rings[0] = settle([r[0], P(X[1], 0), P(X[1], -23.03), r[10], r[11], r[12], r[13]]); rings[1] = settle([P(X[1], 0), P(X[2], 0), P(X[2], -22.62), r[8], r[9], P(X[1], -23.03)]); rings[2] = settle([P(X[2], 0), r[3], r[4], r[5], r[6], P(X[2], -22.62)]);
  joinRow(q, rings, [0, 1, 2]);

  // ---- 13-15: the bay window and the loft
  const H13 = q.house(rings[0], X[0], X[1]), w13 = [0.9, 8.02], a13 = 4.4;
  const f13 = front('n43', H13.L, [[4.5, C.steel], [99, C.brick]], [...w13.flatMap((s, k) => Y.map(y => at(s, k ? 1.36 : 0.98, y, SASHD(1, 2)))), at(3.12, 2.3, [10.42, 12.1], SASH(3, 2)), at(5.68, 2.0, [10.42, 12.1], SASH(3, 2)), at(0.92, 0.72, [0.1, 3.1], DOORD(2.25)), shopBay(1.5, 3.3, [0.55, 2.85], [4.02, 4.32], 0.12), at(4.55, 1.24, [0.1, 3.1], DOORD(3.0)), shopBay(5.55, 7.32, [0.55, 2.85], [4.02, 4.32], 0.12), at(7.86, 0.66, [0.1, 3.1], DOORD(2.25))], (t, F) => {
    longBand(t, F, 0, F.len, 3.94, 4.42, 0.09, C.steel); longBand(t, F, 0, F.len, 4.42, 4.6, 0.3, C.white); lightRow(t, F, 1.42, 3.38, 3.14, 3.86, 5, {frame: C.iron, light: 'glass'}); lightRow(t, F, 5.48, 7.4, 3.14, 3.86, 5, {frame: C.iron, light: 'glass'}); for (const s of [0.92, 7.86]) slab(t, F.f, s, 3.18, 0.8, 0.5, 0.06, C.wood, 0);
    for (const s of [0.24, 1.38, 3.44, 5.42, 7.45, F.len - 0.35]) { slab(t, F.f, s, 0.02, 0.16, 3.9, 0.08, C.steel, 0); slab(t, F.f, s, 3.8, 0.2, 0.34, 0.2, C.steel, 0); } for (const [s, w] of [[2.4, 1.9], [6.44, 1.86]]) { slab(t, F.f, s, 0.04, w, 0.46, 0.08, C.iron, 0); slab(t, F.f, s, 2.94, w, 0.12, 0.1, C.white, 0); }
    for (const [k, s] of w13.entries()) { for (const y of Y) dress(t, F, s, k ? 1.36 : 0.98, y); stones(t, F, s, 7.3); } stripes(t, F, [[0.02, 1.72], [7.08, F.len - 0.02]], [9.86, 12.3]);
    cantedBayOn(t, F.f, {plan: {t: a13, base: 4.96, front: 3.7, out: 0.72}, body: [4.66, 10.18], colours: {wall: C.wood, trim: C.white, glass: 'glass', frame: C.frame}, windows: [{y0: 5.0, y1: 6.98, cols: 4, rows: 2, rowWeights: [2.4, 1], sideCols: 1, margin: 0.14, out: 0.02}, {y0: 7.95, y1: 9.92, cols: 4, rows: 2, rowWeights: [2.4, 1], sideCols: 1, margin: 0.14, out: 0.02}], bands: [{y: 4.66, h: 0.14, d: 0.06, colour: C.white}, {y: 7.12, h: 0.16, d: 0.06, colour: C.white}, {y: 7.36, h: 0.2, d: 0.13, colour: C.white}, {y: 9.98, h: 0.24, d: 0.12, colour: C.white}, {y: 10.22, h: 0.12, d: 0.2, colour: C.white}]});
    for (const y of [5.06, 8.0]) for (const sg of [-1, 1]) ironRail(t, F, a13 + sg * 0.92, 1.6, y, 0.62, C.iron, 0.8); for (const y of [4.82, 7.56]) slab(t, F.f, a13, y, 0.26, 2.35, 0.05, C.wood, 0.72); ironRail(t, F, a13, 3.6, 10.38, 0.78, C.iron, 0.72); for (const sg of [-1, 1]) for (let k = 0; k < 4; k++) slab(t, F.f, a13 + sg * (1.95 + k * 0.17), 10.38, 0.03, 0.78, 0.05, C.iron, 0.6 - k * 0.17); slab(t, F.f, 3.12, 12.12, 2.5, 0.1, 0.09, C.white, 0); slab(t, F.f, 5.68, 12.12, 2.2, 0.1, 0.09, C.white, 0);
    lid(t, F, 0.02, 1.42); lid(t, F, 7.36, F.len - 0.02);
    // the wooden loft: six lights under a flat pediment
    slab(t, F.f, a13, 12.62, 5.86, 0.5, 0.12, C.wood, 0); gableFace(t, F.f, [[1.45, 13.1], [7.35, 13.1], [7.35, 14.55], [a13, 15.05], [1.45, 14.55]], 1.3, C.wood, 0.1, [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map(k => ({s: a13 + k * 0.93, w: 0.62, y: [13.16, 14.12] as [number, number], frame: C.frame, depth: 0.02}))); ribbon(t, F, [[1.2, 14.5], [a13, 15.05], [7.6, 14.5]], 0.2, 1.75, C.wood, -1.25);
    for (const k of [-3, -2, -1, 0, 1, 2, 3]) slab(t, F.f, a13 + k * 0.93, 13.12, 0.12, 1.25, 0.1, C.wood, 0.1); drawHoistBeam(t, F, 5.75, 14.35, {c: C.iron, reach: 1.2, out: 0.1});
  });

  // ---- 17
  const H17 = q.house(rings[1], X[1], X[2]), b17 = [0.98, 2.5];
  const f17 = front('n43', H17.L, [[4.5, C.steel], [99, C.brick]], [...cells(b17, 0.98, Y, SASHD(1, 2)), at(0.62, 0.7, [0.1, 2.85], DOORD(2.3)), shopBay(1.12, 3.5, [0.55, 2.85], [4.02, 4.32], 0.12)], (t, F) => {
    longBand(t, F, 0, F.len, 3.94, 4.42, 0.09, C.steel); longBand(t, F, 0, F.len, 4.42, 4.6, 0.3, C.white); lightRow(t, F, 0.24, 3.56, 3.02, 3.86, 9, {frame: C.steel, light: 'glass'}); for (const s of [0.13, 1.04, 3.62]) slab(t, F.f, s, 0.02, 0.18, 3.9, 0.1, C.steel, 0); slab(t, F.f, 2.32, 0.04, 2.4, 0.46, 0.08, C.steel, 0); slab(t, F.f, 1.9, 2.9, 3.4, 0.1, 0.1, C.steel, 0);
    for (const s of b17) { for (const y of Y) dress(t, F, s, 0.98, y); stones(t, F, s, 7.3); } stripes(t, F, [[0.02, F.len - 0.36]], [9.86, 12.3]); slab(t, F.f, F.len - 0.18, 0.1, 0.1, 12.3, 0.12, C.hard, 0);
    lid(t, F, 0.02, 3.42); dormer(t, F, 1.68, 13.2, 1.1, 0.95, WOOD, {out: -0.04}); drawHoistBeam(t, F, 1.68, 14.35, {c: C.iron, reach: 1.2, out: 0.06});
  });

  // ---- 19: the locksmith
  const H19 = q.house(rings[2], X[2], X[3]), b19 = [1.1, 2.94], y19 = [pair(4.62, 6.04), pair(7.38, 8.88)];
  const f19 = front('n43', H19.L, [[4.28, C.iron], [99, C.b19]], [at(b19[0], 1.02, y19[0], SASH(2, 2)), at(b19[0], 1.02, y19[1], SASH(2, 2)), at(b19[1], 1.3, y19[0], SASH(3, 2)), at(b19[1], 1.3, y19[1], SASH(3, 2)), shopBay(0.35, 3.86, [0.5, 2.88], 'model')], (t, F) => {
    longBand(t, F, 0, F.len, 3.02, 4.2, 0.12, C.iron); longBand(t, F, 0, F.len, 4.2, 4.3, 0.26, C.iron); letters(t, F.f, 'DE SLEUTELKONING', F.len / 2, 3.42, 0.12, 0.046, 0.03, C.gold); for (const s of [0.14, F.len - 0.15]) slab(t, F.f, s, 0.02, 0.26, 3.0, 0.1, C.wood, 0); slab(t, F.f, 1.45, 0.04, 2.2, 0.42, 0.09, C.wood, 0); for (const s of [2.6, 3.62]) slab(t, F.f, s, 0.46, 0.08, 2.5, 0.09, C.wood, 0); slab(t, F.f, 2.1, 2.9, 3.6, 0.1, 0.09, C.wood, 0);
    for (const [k, s] of b19.entries()) for (const [n, y] of y19.entries()) { slab(t, F.f, s, y[1], (k ? 1.3 : 1.02) + 0.16, 0.09, 0.06, C.white, 0); fan(t, F, s, y[1] + 0.12, k ? 1.3 : 1.02, C.b19, 0.22); slab(t, F.f, s, y[0] - 0.12, (k ? 1.3 : 1.02) + 0.18, 0.12, 0.13, n ? C.b19 : C.white, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * ((k ? 0.65 : 0.51) + 0.04), y[0], 0.08, y[1] - y[0], 0.05, C.white, 0); }
    entablature(t, F, [9.22, 9.5, 9.96], C.white, {proj: 0.52}); drawHoistBeam(t, F, 2.16, 9.55, {c: C.hard, reach: 1.1, out: 0.52});
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 18.5, eaves: 13.12, ridge: 14.6, run: 2, rear: 3.4}, 1: {depth: 18.5, eaves: 13.12, ridge: 14.6, run: 2, rear: 5}, 2: {depth: 12.5, eaves: 9.92, ridge: 10.6, run: 2, rear: 3.8},
  }, {walls: [C.brick, C.brick, C.b19], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.iron, C.iron]}, [f13, f17, f19], [L0]);
}
