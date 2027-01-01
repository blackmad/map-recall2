import type {BuildingTools} from './cultural-builders';
import {poly} from './nearbar-kit';
import type {FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {front, line} from './canal-monument-row-kit';
import {gableFace, type V2} from './canal-gables';
import {at, doorLeaf, dormer, quayRow, shopBay, wallAnchors, type RowSource} from './quay-row-kit';
import {hipBoxes, joinShells, prisms, raiseBoxes, saddle} from './hip-block-kit';
import {C, DOORD, S, SASH, SASHD, TRIM, awning, both, grid, loft, trim} from './nieuwe-spiegelstraat-kit';
import source from './nieuwe-spiegelstraat-54-58-footprints.json';

/**
 * Nieuwe Spiegelstraat 54-58 (monument row Nieuwe Spiegelstraat, 2026-12-23): 14 m of the west side from the corner of the Kerkstraat, with
 * live shops on the street floor (David's yes of 23 December 2026). Measured on rectified panoramas from the street
 * (b_20241211_0954_Track17, December 2024, 5 m off) and from the Kerkstraat. From the left, seen from the street:
 *  - 58: brown-red brick, two sashes a floor, a green awning;
 *  - 56: brown brick under a low round-topped gable, a light blue shop front with two wooden doors;
 *  - 54 (20th century): red-brown brick in towers of two heights with slotted parapets, white cross windows, a shop floor of washed gravel
 *    concrete under pointed heads, a red flue pipe up the Kerkstraat side.
 * Rear walls are inferred.
 */
export function buildNieuweSpiegelstraat5458(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [8.629, 11.304], [15.329, -0.596]), X = [0, 4.7, 9.42], own = (x: number, y: number): V2 => [x + 88.029, y + -141.196];
  const q0 = own(-74.8, 144.3), q1 = own(-74.03, 142.95), q2 = own(-72.7, 140.6), q3 = own(-72.9, 139.4), q4 = own(-74.81, 137.49), q5 = own(-76.8, 135.5), q6 = own(-81.8, 140.4), qi = own(-76.4, 140.3);
  const shell = joinShells(hipBoxes(P, [{s: [X[0], X[1]], d: [0, -8.0], levels: saddle(9.04, 11.5, 3.2)}, {s: [X[1], X[2] - 0.02], d: [0, -8.1], levels: [{y: 9.3, in: [0, 0, 0, 0]}, {y: 9.3, in: [0.45, 0, 0, 0]}, {y: 11.4, in: [0.45, 2.1, 0, 2.1]}]}]), prisms([{ring: [q0, q1, qi, q4, q5, q6], y: 13.3}, {ring: [q1, q2, q3, q4, qi], y: 14.2}]));

  // ---- 58
  const w8 = grid([1.32, 3.28], 1.12, [[4.0, 5.9], [6.7, 8.34]], SASHD(1, 2)), d8 = at(4.0, 0.8, [0.2, 2.7], DOORD(2.1));
  const f8 = front('s300a', line(P(X[0], 0), P(X[1], 0)), [[99, C.b53]], [...w8, d8, shopBay(0.5, 3.4, [0.76, 2.66], [2.78, 3.08])], (t, F) => { const s = S(t, F); trim(t, F, w8, C.b53); wallAnchors(t, F, [0.3, 2.3, 4.4].flatMap(q => [[q, 6.0], [q, 8.5]] as V2[]), C.iron, 0.42); longBand(t, F, 0.3, 3.56, 0.03, 0.62, 0.06, C.iron); s(1.95, 0.62, 3.1, 0.12, 0.14, C.iron); for (const q of [0.14, 3.54, F.len - 0.12]) s(q, 0.03, 0.2, 3.1, 0.1, C.iron); longBand(t, F, 0, F.len, 3.13, 3.3, 0.2, C.iron); awning(t, F, 0.1, 4.5, 3.4, 0.7, 1.5, C.shop); doorLeaf(t, F, d8, C.iron, 0.045);
    longBand(t, F, 0, F.len, 8.84, 9.06, 0.2, C.iron); dormer(t, F, 2.35, 8.96, 2.2, 1.3, TRIM, {out: 0, flat: true, deep: 1.8, lights: 3}); });

  // ---- 56
  const w6 = grid([1.24, 3.3], 1.24, [[4.0, 5.6], [6.6, 8.3]], SASHD(2, 2)), d6 = [at(2.86, 0.72, [0.16, 2.7], DOORD(2.1)), at(3.84, 0.76, [0.16, 2.7], DOORD(2.1))];
  const f6 = front('s300b', line(P(X[1], 0), P(X[2], 0)), [[3.64, C.band], [99, C.b51]], [...w6, ...d6, shopBay(0.36, 2.3, [0.72, 2.8], [3.0, 3.36], 0.16)], (t, F) => { const s = S(t, F); trim(t, F, w6, C.b51); for (const q of [0.12, F.len - 0.12]) s(q, 0.03, 0.22, 3.0, 0.08, C.hard); s(1.33, 0.6, 2.1, 0.12, 0.13, C.band); for (const q of [2.4, 3.35]) s(q, 0.03, 0.1, 2.8, 0.09, C.band); longBand(t, F, 0, F.len, 2.92, 3.44, 0.14, C.band); longBand(t, F, 0, F.len, 3.44, 3.6, 0.32, C.band); for (const d of d6) doorLeaf(t, F, d, C.gilt, 0.045);
    const a = F.len / 2, h = a - 0.03; gableFace(t, F.f, both(a, [[h, 9.2], [h, 11.02], [h * 0.66, 11.42], [h * 0.33, 11.66], [0.02, 11.74]]), 0.45, C.b51, 0.05, [loft(a - 0.1, 1.24, [9.62, 10.76], 2, 1)]); drawHoistBeam(t, F, a, 11.2, {c: C.white, reach: 1.2, out: 0.06}); });

  // ---- 54: brick towers with slotted parapets
  const cross = (q: number, w: number, ys: V2[]) => ys.map(y => at(q, w, y, SASH(2, 2)));
  const tower = (t: BuildingTools, F: FR, wins: ReturnType<typeof cross>, top: number) => { const s = S(t, F);
    for (const w of wins) { s(w.s, w.y[0] - 0.14, w.w + 0.2, 0.14, 0.12, C.black); s(w.s, w.y[1] + 0.02, w.w + 0.3, 0.2, 0.05, C.b53); for (const g of [-1, 1]) for (let k = 0; k < 3; k++) s(w.s + g * (w.w / 2 - 0.02), w.y[1] + 0.34 + k * 0.2, 0.14, 0.09, 0.05, C.black); }
    longBand(t, F, 0, F.len, top - 0.8, top - 0.7, 0.06, C.black); const n = Math.max(3, Math.round(F.len / 0.45)); for (let k = 0; k < n; k++) s((k + 0.5) * F.len / n, top - 0.52, 0.1, 0.32, 0.05, C.black); longBand(t, F, 0, F.len, top - 0.1, top + 0.08, 0.1, C.black); };
  const base = (t: BuildingTools, F: FR) => { longBand(t, F, 0, F.len, 0.03, 0.5, 0.08, C.b47); longBand(t, F, 0, F.len, 4.1, 4.36, 0.14, C.b47); };
  const head = (t: BuildingTools, F: FR, q: number, w: number) => poly(t, F.f, q, 3.34, [[-w / 2 - 0.16, 0], [w / 2 + 0.16, 0], [w / 2 + 0.16, 0.16], [0, 0.56], [-w / 2 - 0.16, 0.16]], 0.12, C.b47, 0);
  const hn = cross(0.8, 0.72, [[4.66, 6.3], [7.3, 9.0], [10.4, 12.1]]), dn = at(0.78, 0.8, [0.16, 2.6], DOORD(2.0)), hi: V2[] = [[4.7, 6.8], [8.0, 10.0], [11.2, 13.1]];
  const fn = front('s300c', line(q0, q1), [[4.3, C.b47], [99, C.b61]], [...hn, dn], (t, F) => { base(t, F); tower(t, F, hn, 13.3); doorLeaf(t, F, dn, C.iron, 0.045); });
  const ht = cross(1.38, 1.44, hi), ft = front('s300d', line(q1, q2), [[4.3, C.b47], [99, C.b61]], [...ht, shopBay(0.4, 2.34, [0.66, 2.72], [2.86, 3.24])], (t, F) => { base(t, F); tower(t, F, ht, 14.2); head(t, F, 1.37, 2.0); });
  const fc = front('s260a', line(q2, q3), [[4.3, C.b47], [99, C.b61]], [], (t, F) => { base(t, F); tower(t, F, [], 14.2); });
  const h1 = cross(1.36, 1.44, hi), f1 = front('s210a', line(q3, q4), [[4.3, C.b47], [99, C.b61]], [...h1, shopBay(0.4, 2.3, [0.66, 2.72], [2.86, 3.24])], (t, F) => { base(t, F); tower(t, F, h1, 14.2); head(t, F, 1.35, 1.96); });
  const h2 = [...cross(1.5, 1.4, [[4.6, 6.5], [7.7, 9.6], [10.7, 12.2]]), at(1.5, 1.36, [1.66, 3.3], SASH(2, 2))], f2 = front('s210b', line(q4, q5), [[99, C.b61]], h2, (t, F) => { tower(t, F, h2, 13.3); const s = S(t, F); s(0.22, 3.9, 0.3, 11.6, 0.24, C.wine, 0.02); s(0.42, 3.3, 0.44, 0.62, 0.24, C.wine, 0.02); s(0.22, 15.5, 0.46, 0.5, 0.4, C.wine, -0.06); });
  const N0 = line(P(0, 0), P(1, 0)).N;
  raiseBoxes(b, raw, shell, [f8, f6, fn, ft, fc, f1, f2], {wall: C.b61, roof: C.slate, ledge: C.black, frame: C.frame, walls: [C.b53, C.b51, C.b61, C.b61], roofs: [C.tile, C.tile, C.slate, C.slate]}, w => w.n[0] * N0[0] + w.n[1] * N0[1] > -0.9);
}
