import type {BuildingTools} from './cultural-builders';
import {poly} from './nearbar-kit';
import {balcony, type Col, type FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {faceWindow, front, line} from './canal-monument-row-kit';
import {bellGable, type V2} from './canal-gables';
import {archBand, at, doorLeaf, dormer, lightRow, shellArch, shopBay, stoop, type RowSource} from './quay-row-kit';
import {behindGable, hipBoxes, hippedPrism, joinShells, lump, prisms, raiseBoxes, saddle} from './hip-block-kit';
import {C, DOORD, S, SASH, SASHD, TRIM, awning, grid, loft, trim} from './nieuwe-spiegelstraat-kit';
import source from './nieuwe-spiegelstraat-20-22-footprints.json';

/**
 * Nieuwe Spiegelstraat 20-22 with Keizersgracht 539-543 (monument row Nieuwe Spiegelstraat, 2026-12-23): the corner of the Keizersgracht and
 * the 23 m of street front beside it, with live shops (David's yes of 23 December 2026 for this street and for rebuilt canal houses).
 * Measured on rectified panoramas from the street (recording_2025-06-16_06-21-55, June 2025) and from the quay (TMX7316010203-002984),
 * heights checked against 3DBAG. One BAG building holds three old fronts on the canal and the long one on the street:
 *  - Keizersgracht 539: two sashes a floor under a boxed white cornice; 541: a bell gable; both over white shop fronts;
 *  - 543, the cut corner of 1905: twin windows under shell arches, a white oriel over the shop door, a pointed roof;
 *  - Nieuwe Spiegelstraat 22: red-brown brick in white bands, a deep cornice on brackets, two dormers with arched lights;
 *  - 20 (1992): light brown brick, wide dark windows, a steel balcony, a sloping roof screen.
 * Rear walls are inferred.
 */
export function buildNieuweSpiegelstraat2022(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, own = (x: number, y: number): V2 => [x + 5.502, y + -8.49], K0 = own(-14.1, 10.3), u: V2 = [0.7262, 0.6875], Q = (s: number, d: number): V2 => [K0[0] + u[0] * s - u[1] * d, K0[1] + u[1] * s + u[0] * d];
  const k3 = Q(7.5, 0), kc = own(-6.6, 17.4), n0 = own(-4.5, 17.9), nt = own(-2.82, 14.71), n1 = own(2.5, 4.63), m1 = own(6.3, -1.9), x = Q(7.5, -5);
  const shell = joinShells(hipBoxes(Q, [{s: [0, 3.85], d: [0, -7], levels: saddle(13.0, 14.0, 2.4)}, {s: [3.85, 7.48], d: [0, -5.02], levels: behindGable(11.2, 13.4, 3.63)}]), prisms([{ring: [k3, kc, n0, nt, x], y: 14.9}]),
    hippedPrism([nt, n1, own(-5, 0.5), own(-6.5, 2.0), x], 12.86, 15.3, [1.5, 0, 0, 1, 0]), hippedPrism([n1, m1, own(0.3, -5.2), own(-4.9, 0.4)], 13.1, 15.9, [1.8, 0, 0.6, 0]));

  // ---- Keizersgracht 539 and 541
  const w9 = grid([1.08, 2.8], 1.06, [[5.94, 7.7], [8.4, 10.2]], SASHD(2, 2)), d9 = at(3.2, 0.78, [0.36, 2.7], DOORD(1.9));
  const f9 = front('s30a', line(Q(0, 0), Q(3.85, 0)), [[5.3, C.white], [99, C.b53]], [...w9, d9, shopBay(0.4, 2.6, [0.8, 2.66], [2.78, 3.06])], (t, F) => { const s = S(t, F); trim(t, F, w9, C.b53); longBand(t, F, 0, F.len, 0.03, 0.42, 0.09, C.hard); for (const q of [0.14, 2.72, F.len - 0.12]) s(q, 0.42, 0.2, 4.5, 0.09, C.white); s(1.5, 0.66, 2.3, 0.12, 0.14, C.white); awning(t, F, 0.1, F.len - 0.1, 3.5, 0.6, 1.2, C.gilt); lightRow(t, F, 0.3, F.len - 0.3, 3.72, 4.86, 3, {frame: C.white, light: 'glass'}, 0.03); doorLeaf(t, F, d9, C.shop, 0.045);
    longBand(t, F, 0, F.len, 4.96, 5.2, 0.14, C.white); longBand(t, F, 0, F.len, 5.2, 5.4, 0.32, C.white); longBand(t, F, 0, F.len, 11.2, 11.36, 0.14, C.white); longBand(t, F, 0, F.len, 11.36, 12.2, 0.06, C.white); longBand(t, F, 0, F.len, 12.2, 12.46, 0.26, C.white); longBand(t, F, 0, F.len, 12.46, 13.04, 0.48, C.white); dormer(t, F, 1.92, 12.94, 1.5, 1.1, TRIM, {out: 0, flat: true, deep: 1.8}); drawHoistBeam(t, F, 1.92, 14.3, {c: C.white, reach: 1.1, out: 0.06}); });
  const w1 = grid([0.98, 2.62], 1.06, [[5.8, 7.62], [8.22, 9.96]], SASH(2, 2)), d1 = at(3.0, 0.76, [0.36, 2.7], DOORD(1.9));
  const f1 = front('s30b', line(Q(3.85, 0), Q(7.48, 0)), [[5.3, C.white], [99, C.b53]], [...w1, d1, shopBay(0.36, 2.4, [0.8, 2.66], [2.78, 3.06])], (t, F) => { const s = S(t, F); trim(t, F, w1, C.b53); longBand(t, F, 0, F.len, 0.03, 0.42, 0.09, C.hard); for (const q of [0.12, 2.5, F.len - 0.1]) s(q, 0.42, 0.18, 4.5, 0.09, C.white); s(1.38, 0.66, 2.1, 0.12, 0.14, C.white); awning(t, F, 0.1, F.len - 0.1, 3.6, 0.7, 1.2, C.wine); lightRow(t, F, 0.28, F.len - 0.28, 3.72, 4.86, 4, {frame: C.white, light: 'glass'}, 0.03); doorLeaf(t, F, d1, C.shop, 0.045); longBand(t, F, 0, F.len, 4.96, 5.2, 0.14, C.white); longBand(t, F, 0, F.len, 5.2, 5.4, 0.32, C.white);
    bellGable(t, F.f, {x0: 0.03, x1: F.len - 0.03, axis: 1.8, neckHalf: 0.72, shoulderY: 11.22, clawTopY: 13.2, corniceY: 13.3, corniceH: 0.2, corniceHalf: 0.92, apexY: 14.3, thick: 0.42, crown: 'segment'}, {brick: C.b53, stone: C.white, frame: C.frame, footY: 11.0, lights: [loft(1.8, 0.86, [11.4, 12.6], 2, 1)], feet: {kind: 'scroll', r: 0.3}}); drawHoistBeam(t, F, 1.8, 13.5, {c: C.white, reach: 1.2, out: 0.1}); });

  // ---- the corner of 1905 and number 22: white bands between the windows, quoins at the tower
  const fl: V2[] = [[5.2, 7.1], [8.2, 9.94]], bands = (t: BuildingTools, F: FR, ys: number[], qs: number[], w: number) => { for (const y of ys) { let p = 0; for (const q of [...qs, F.len + w]) { const e = Math.min(F.len, q - w / 2 - 0.12); if (e - p > 0.1) longBand(t, F, p, e, y, y + 0.17, 0.05, C.white); p = q + w / 2 + 0.12; } } };
  const quoins = (t: BuildingTools, F: FR, qs: number[]) => { for (const q of qs) for (let k = 0; k < 14; k++) S(t, F)(q, 5.16 + k * 0.62, k % 2 ? 0.26 : 0.4, 0.2, 0.06, C.white); };
  const keyed = (t: BuildingTools, F: FR, wins: ReturnType<typeof grid>) => { const s = S(t, F); for (const w of wins) { for (const g of [-1, 1]) s(w.s + g * (w.w / 2 + 0.03), w.y[0], 0.08, w.y[1] - w.y[0], 0.05, C.white); s(w.s, w.y[0] - 0.13, w.w + 0.24, 0.13, 0.14, C.white); archBand(t, F, w.s, w.y[1] + 0.03, w.w + 0.2, 0.16, C.b61, 0.24, 0.07); poly(t, F.f, w.s, w.y[1] + 0.06, [[-0.1, 0], [0.1, 0], [0.16, 0.56], [-0.16, 0.56]], 0.16, C.white, 0); } };
  const top = (t: BuildingTools, F: FR) => { longBand(t, F, 0, F.len, 13.86, 14.02, 0.12, C.white); longBand(t, F, 0, F.len, 14.02, 14.4, 0.3, C.white); longBand(t, F, 0, F.len, 14.4, 14.94, 0.6, C.white); };
  const shop = (t: BuildingTools, F: FR) => { longBand(t, F, 0, F.len, 0.03, 0.72, 0.09, C.hard); longBand(t, F, 0, F.len, 4.3, 4.6, 0.12, C.white); longBand(t, F, 0, F.len, 4.6, 4.86, 0.34, C.white); };
  const rows3: V2[] = [[5.2, 6.7], [8.1, 9.6], [11.0, 12.5]], w3 = grid([0.94, 1.9], 0.82, rows3, SASH(1, 1));
  const f3 = front('s30c', line(k3, kc), [[4.4, C.white], [99, C.b51]], [...w3, shopBay(0.36, 2.44, [0.86, 3.0], [3.2, 3.6])], (t, F) => { const s = S(t, F); quoins(t, F, [0.21, F.len - 0.21]); for (const y of rows3) { s(1.42, y[0] - 0.14, 2.1, 0.14, 0.14, C.white); s(1.42, y[1] + 0.02, 1.98, 0.14, 0.08, C.white); shellArch(t, F, 1.42, y[1] + 0.16, 0.86, {field: C.white, rib: C.hard}, 0); archBand(t, F, 1.42, y[1] + 0.5, 2.1, 0.56, C.b61, 0.2, 0.09); s(1.42, y[1] + 1.02, 0.24, 0.32, 0.18, C.white); }
    shop(t, F); awning(t, F, 0.2, F.len - 0.1, 4.24, 1.0, 1.4, C.wine); top(t, F); });
  const dc = at(1.08, 0.96, [0.3, 4.0], DOORD(2.7)), fc = front('s70a', line(kc, n0), [[4.4, C.white], [99, C.b51]], [dc], (t, F) => { const s = S(t, F); shop(t, F); doorLeaf(t, F, dc, C.shop, 0.045); for (const g of [-1, 1]) { s(1.08 + g * 0.82, 0.72, 0.42, 3.5, 0.14, C.white); s(1.08 + g * 0.82, 3.7, 0.34, 0.5, 0.22, C.white); }
    // the oriel: a stepped foot, three floors of glass between white ledges, a pointed roof
    s(1.08, 4.5, 0.7, 0.24, 0.3, C.white); s(1.08, 4.74, 1.2, 0.22, 0.46, C.white); s(1.08, 4.96, 1.66, 9.9, 0.62, C.white);
    for (const [y0, y1] of [[5.5, 7.2], [8.5, 10.2], [11.5, 13.2]] as V2[]) { faceWindow(t, F, 1.08, y0, 1.12, y1 - y0, 0.62, {frame: C.frame, dark: C.dark}); s(1.08, y0 + 1.16, 1.16, 0.09, 0.12, C.white, 0.62); s(1.08, y0 + 0.1, 0.09, 1.04, 0.12, C.white, 0.62); s(1.08, y1 + 0.34, 1.86, 0.24, 0.78, C.white); s(1.08, y1 + 0.58, 1.76, 0.12, 0.7, C.white); }
    longBand(t, F, 0, F.len, 13.86, 14.94, 0.12, C.white); s(1.08, 14.4, 2.1, 0.54, 0.98, C.white); poly(t, F.f, 1.08, 14.94, [[-0.98, 0], [0.98, 0], [0.42, 1.3], [0.12, 3.0], [-0.12, 3.0], [-0.42, 1.3]], 1.5, C.slate, -0.6); s(1.08, 17.9, 0.1, 0.9, 0.1, C.iron, 0.1); });
  const rt: V2[] = [...fl, [11.3, 12.96]], wt = grid([2.3], 0.96, rt, SASHD(1, 2)), ft = front('s120a', line(n0, nt), [[4.4, C.white], [99, C.b51]], [...wt, shopBay(0.7, 3.2, [0.86, 3.0], [3.2, 3.6])], (t, F) => { keyed(t, F, wt); quoins(t, F, [0.24, F.len - 0.21]); shop(t, F); awning(t, F, 0.3, F.len - 0.1, 4.24, 1.0, 1.4, C.wine); top(t, F); });
  const q2 = [1.0, 3.25, 5.2, 6.8, 8.4, 9.9], w2 = grid(q2, 1.04, fl, SASHD(1, 2)), g2 = grid([1.0, 2.32, 5.2, 6.8, 8.4], 1.08, [[2.2, 4.0]], SASHD(1, 2)), c2 = grid([5.2, 6.8, 8.4], 1.1, [[0.3, 1.3]], SASHD(2, 1)), d2 = [at(3.56, 0.78, [0.2, 3.9], DOORD(2.7)), at(10.4, 1.1, [1.5, 4.0], DOORD(2.0))];
  const f2 = front('s120b', line(nt, n1), [[1.66, C.hard], [99, C.b51]], [...w2, ...g2, ...c2, ...d2], (t, F) => { const s = S(t, F); keyed(t, F, w2); bands(t, F, [5.5, 6.7, 8.5, 9.6], q2, 1.04); bands(t, F, [2.5, 3.4], [1.0, 2.32, 3.56, 5.2, 6.8, 8.4, 10.4], 1.1); for (const y of [4.62, 7.82]) longBand(t, F, 0, F.len, y, y + 0.17, 0.09, C.white);
    for (const w of g2) { for (const g of [-1, 1]) s(w.s + g * (w.w / 2 + 0.03), w.y[0], 0.08, w.y[1] - w.y[0], 0.05, C.white); s(w.s, 2.06, w.w + 0.2, 0.14, 0.16, C.white); awning(t, F, w.s - 0.62, w.s + 0.62, 4.2, 0.6, 0.8, C.wine); } longBand(t, F, 0, 3.0, 1.66, 1.8, 0.12, C.white); longBand(t, F, 4.2, 9.6, 1.66, 1.8, 0.12, C.white); s(1.66, 0.3, 2.3, 1.1, 0.06, C.wine); for (const d of d2) doorLeaf(t, F, d, C.shop, 0.045); stoop(t, F, 10.4, 1.48, 1.2, 0, {stone: C.hard, rail: C.iron}, 1.0);
    // the deep cornice on brackets
    longBand(t, F, 0, F.len, 10.96, 11.12, 0.1, C.white); longBand(t, F, 0, F.len, 11.6, 11.86, 0.24, C.white); for (let k = 0; k < 15; k++) s(0.3 + k * (F.len - 0.6) / 14, 11.12, 0.18, 0.74, 0.5, C.white); longBand(t, F, 0, F.len, 11.86, 12.2, 0.72, C.white); longBand(t, F, 0, F.len, 12.2, 12.9, 0.96, C.white);
    // two dormers: arched lights between short columns, a pediment with the hoist beam
    for (const [q, w, n] of [[2.0, 2.7, 3], [7.95, 4.3, 4]] as [number, number, number][]) { const p = (w - 0.5) / n; s(q, 12.9, w, 2.16, 1.5, C.white, -1.3); for (let k = 0; k < n; k++) { const c = q + (k - (n - 1) / 2) * p; s(c, 13.3, p - 0.34, 0.8, 0.05, C.dark, 0.2); lump(t, F, c, 14.1, (p - 0.34) / 2, 0.3, 0.05, C.dark, 0.2); } for (let k = 0; k <= n; k++) s(q + (k - n / 2) * p, 13.2, 0.16, 1.2, 0.12, C.white, 0.2); s(q, 13.06, w + 0.1, 0.16, 0.2, C.white, 0.2); s(q, 15.06, w + 0.5, 0.24, 1.9, C.white, -1.3); poly(t, F.f, q, 15.3, [[-w / 2 - 0.3, 0], [w / 2 + 0.3, 0], [0, w * 0.4]], 1.7, C.white, -1.3); poly(t, F.f, q, 15.42, [[-w / 2 + 0.2, 0], [w / 2 - 0.2, 0], [0, w * 0.27]], 0.06, C.hard, 0.4); drawHoistBeam(t, F, q, 15.3 + w * 0.26, {c: C.white, reach: 1.2, out: 0.42}); } });

  // ---- 20: the building of 1992
  const wide = (y: V2) => at(4.72, 4.2, y, SASHD(4, 1)), w0 = [...([[4.66, 6.06], [7.4, 9.1], [10.3, 12.0]] as V2[]).flatMap(y => [at(1.0, 0.94, y, SASHD(1, 1)), wide(y)]), at(1.5, 0.5, [12.4, 12.86], SASHD(1, 1))], e0 = at(1.6, 0.96, [0.1, 2.7], DOORD(2.2));
  const f0 = front('s120c', line(n1, m1), [[3.6, C.wine], [99, C.b47]], [...w0, e0, shopBay(3.0, 6.9, [0.3, 2.86], [3.0, 3.44])], (t, F) => { const s = S(t, F), dark: Col = C.wine; for (const q of [0.12, 2.86, F.len - 0.12]) s(q, 0.03, 0.18, 3.5, 0.08, dark); longBand(t, F, 0, F.len, 3.5, 3.66, 0.1, dark); for (const y of [4.5, 7.24, 10.14]) s(4.72, y, 4.36, 0.12, 0.12, dark); balcony(t, F, 2.8, 3.9, 1.1, 7.3, {slabT: 0.2, railH: 0.95, slab: dark, rail: C.iron}); s(4.72, 10.94, 4.3, 0.07, 0.1, C.iron); doorLeaf(t, F, e0, C.shop, 0.045); longBand(t, F, 0, F.len, 13.0, 13.16, 0.12, dark);
    s(4.7, 13.16, 4.9, 1.9, 0.12, C.dark, -1.2); for (let k = 0; k < 5; k++) s(2.35 + k * 1.17, 13.16, 0.1, 1.9, 0.12, dark, -1.1); s(4.7, 15.06, 5.3, 0.3, 2.2, dark, -1.7); drawHoistBeam(t, F, 4.7, 15.2, {c: C.iron, reach: 1.6, out: 0.5}); });
  const NK = line(K0, Q(1, 0)).N, NS = line(n0, n1).N;
  raiseBoxes(b, raw, shell, [f9, f1, f3, fc, ft, f2, f0], {wall: C.b51, roof: C.slate, ledge: C.white, frame: C.frame, walls: [C.b53, C.b53, C.b51, C.b51, C.b47], roofs: [C.tile, C.tile, C.slate, C.slate, C.slate]}, w => w.n[0] * NK[0] + w.n[1] * NK[1] > -0.9 && w.n[0] * NS[0] + w.n[1] * NS[1] > -0.9);
}
