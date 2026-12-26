import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {gableFace, gableSeat, type V2} from './canal-gables';
import {archBand, at, dormer, entablature, fan, joinRow, lightRow, quayRow, raiseRow, shopBay, surround, urn, type RowSource} from './quay-row-kit';
import source from './nieuwe-hoogstraat-4-8-footprints.json';

/**
 * Nieuwe Hoogstraat 4-8 (building coverage block F, 2026-12-23): three houses on the south side, 14.5 m, with live shops on the street floor
 * (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front (b_20250114_1026_Track14, January
 * 2025); parts that stand before the wall are brought back to their own distance. From the left:
 *  - 8: red brick with green glazed edges, white stone bands, arches with keys and springers, a brick corbel table under a white cornice, a
 *    dark blue shop front;
 *  - 6: dark brown brick under a tall white cornice on carved brackets, broken by a round-headed hoist dormer, a brown wooden shop front;
 *  - 4: brown brick of about 1905 with small panes and a spout gable, a wooden shop front with seven top lights.
 * Rear walls are inferred.
 */
const C = {b8: 'brick', b6: 'pink', b4: 'red', glaze: 'green', shop: 'blue', wood: 'gold', oak: 'bronze', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {DOOR: DOORD} = windowKinds(C.dark, C.dark), TRIM = {trim: C.white, frame: C.frame, dark: C.dark};

export function buildNieuweHoogstraat48(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [14.903, -2.003], [1.633, -7.743]), {L0, P, rings} = q, X = [0, 4.78, 10.1, 14.46];
  joinRow(q, rings, [2, 1, 0]);

  // ---- 8
  const H8 = q.house(rings[2], X[0], X[1]), b8 = [1.4, 3.36], y8 = [pair(4.3, 6.28), pair(7.36, 9.32)];
  const f8 = front('n23', H8.L, [[3.94, C.shop], [99, C.b8]], [...cells(b8, 1.2, y8, SASH(1, 2)), shopBay(0.5, 3.3, [0.44, 2.86], [3.14, 3.5], 0.1), at(3.98, 0.86, [0.1, 2.86], DOORD(2.1))], (t, F) => {
    for (const s of [0.16, 3.42, F.len - 0.16]) { slab(t, F.f, s, 0.03, 0.26, 0.5, 0.13, C.shop, 0); slab(t, F.f, s, 0.53, 0.16, 2.5, 0.12, C.shop, 0); slab(t, F.f, s, 3.03, 0.26, 0.16, 0.16, C.wood, 0); } longBand(t, F, 0, F.len, 3.62, 3.78, 0.16, C.shop); longBand(t, F, 0, F.len, 3.78, 3.94, 0.3, C.shop);
    // white bands on the three piers, green glazed brick down the piers' edges
    for (const [x0, x1] of [[0.02, 0.66], [2.12, 2.64], [4.08, F.len - 0.02]]) for (const y of [4.0, 5.56, 6.46, 7.18, 8.74, 9.5]) longBand(t, F, x0, x1, y, y + 0.17, 0.07, C.white);
    for (const s of b8) for (const [y0, y1] of y8) {
      for (const sg of [-1, 1]) { slab(t, F.f, s + sg * 0.69, y0, 0.14, y1 - y0 + 0.2, 0.045, C.glaze, 0); slab(t, F.f, s + sg * 0.68, y1 + 0.24, 0.17, 0.3, 0.12, C.white, 0); }
      slab(t, F.f, s, y1 + 0.02, 1.24, 0.09, 0.09, C.white, 0); archBand(t, F, s, y1 + 0.26, 1.16, 0.26, C.glaze, 0.24, 0.09); slab(t, F.f, s, y1 + 0.46, 0.18, 0.44, 0.15, C.white, 0); slab(t, F.f, s, y0 - 0.13, 1.3, 0.13, 0.14, C.iron, 0);
    }
    // the corbel table: stepped brick teeth in green and red
    const n = 5, p = F.len / n; for (let k = 0; k < n; k++) for (const [j, w] of [[0, 0.16], [1, 0.42], [2, 0.7]]) slab(t, F.f, p * (k + 0.5), 10.12 + j * 0.13, w, 0.13, 0.06 + j * 0.03, j === 1 ? C.glaze : C.b8, 0);
    longBand(t, F, 0, F.len, 10.51, 10.62, 0.16, C.b8); entablature(t, F, [10.62, 10.72, 11.2], C.white, {proj: 0.5, dentils: 0.36, shade: C.hard}); dormer(t, F, 2.42, 11.2, 1.5, 1.5, TRIM, {lights: 2, out: -0.1}); drawHoistBeam(t, F, 2.42, 12.5, {c: C.white, reach: 1.2, out: 0.02});
  });

  // ---- 6
  const H6 = q.house(rings[1], X[1], X[2]), b6 = [0.98, 2.67, 4.34], y6 = [pair(4.36, 6.52), pair(7.62, 9.5), pair(10.58, 11.94)];
  const f6 = front('n23', H6.L, [[4.06, C.wood], [99, C.b6]], [...cells(b6, 1.08, y6, SASH(1, 2)), shopBay(0.54, 3.0, [0.12, 2.12], [3.3, 3.62], 0.12), at(3.54, 0.8, [0.1, 3.0], DOORD(2.2)), at(4.54, 0.8, [0.1, 3.0], DOORD(2.2))], (t, F) => {
    lightRow(t, F, 0.5, 3.04, 2.22, 3.04, 4, {frame: C.wood, light: 'glass'}, 0.02); for (const s of [0.18, 3.1, 4.04, F.len - 0.18]) slab(t, F.f, s, 0.03, 0.16, 3.05, 0.1, C.wood, 0);
    longBand(t, F, 0, F.len, 3.14, 3.24, 0.12, C.wood); longBand(t, F, 0, F.len, 3.84, 4.02, 0.26, C.white); for (const s of [0.18, F.len - 0.18]) { slab(t, F.f, s, 3.2, 0.3, 0.72, 0.24, C.wood, 0); urn(t, F, s, 4.02, 0.4, 0.13, C.wood, 0.12); }
    for (const s of b6) for (const y of y6) { surround(t, F, s, 1.08, y, C.white); fan(t, F, s, y[1] + 0.12, 1.24, C.b6, 0.24); } slab(t, F.f, 0.1, 4.1, 0.09, 8.4, 0.09, C.iron, 0);
    // the cornice in two halves on carved brackets, the hoist dormer between them
    for (const [t0, t1] of [[0, 1.86], [3.48, F.len]]) entablature(t, F, [12.68, 13.3, 13.94], C.white, {proj: 0.74, t0, t1}); longBand(t, F, 1.86, 3.48, 12.68, 12.94, 0.14, C.white);
    for (const s of [0.2, 1.7, 3.64, F.len - 0.2]) { slab(t, F.f, s, 12.66, 0.24, 0.3, 0.2, C.white, 0); slab(t, F.f, s, 12.96, 0.24, 0.34, 0.36, C.white, 0); slab(t, F.f, s, 13.28, 0.28, 0.2, 0.52, C.white, 0); } for (const s of [0.6, 0.95, 1.3, 4.04, 4.4, 4.76]) slab(t, F.f, s, 13.14, 0.13, 0.16, 0.2, C.white, 0);
    dormer(t, F, 2.67, 12.94, 1.5, 1.42, TRIM, {round: true, out: 0.12, deep: 1.5}); slab(t, F.f, 2.67, 13.42, 1.1, 0.07, 0.05, C.iron, 0.14); drawHoistBeam(t, F, 2.67, 14.6, {c: C.white, reach: 1.4, out: 0.18});
  });

  // ---- 4
  const H4 = q.house(rings[0], X[2], X[3]), e4 = H4.L.L - 0.03, a4 = 2.2, b4 = [1.27, 3.08], y4 = [pair(3.52, 5.12), pair(6.5, 8.12)];
  const f4 = front('n23', H4.L, [[2.86, C.oak], [99, C.b4]], [...cells(b4, 1.08, y4, SASH(3, 4)), at(2.18, 1.02, [9.78, 11.06], SASH(2, 3)), shopBay(0.3, 2.82, [0.12, 2.0], [2.5, 2.76], 0.1), at(3.5, 0.9, [0.1, 2.4], DOORD(2.0))], (t, F) => {
    lightRow(t, F, 0.28, 3.96, 2.06, 2.42, 7, {frame: C.oak, light: 'glass'}, 0.03); for (const s of [0.13, 2.94, F.len - 0.14]) slab(t, F.f, s, 0.03, 0.2, 2.0, 0.09, C.oak, 0); longBand(t, F, 0, F.len, 2.86, 3.0, 0.24, C.oak);
    for (const [s, w, y] of [...b4.flatMap(s => y4.map(y => [s, 1.08, y] as [number, number, [number, number]])), [2.18, 1.02, [9.78, 11.06]] as [number, number, [number, number]]]) { surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.14, C.b4, 0.2); }
    const g: V2[] = [[0.03, 11.2], [e4, 11.2], [e4, 11.46], [e4 - 0.32, 11.5], [a4 + 0.36, 14.0], [a4 + 0.36, 14.5], [a4 - 0.36, 14.5], [a4 - 0.36, 14.0], [0.35, 11.5], [0.03, 11.46]];
    gableFace(t, F.f, g, 0.35, C.b4, 0.05, []); slab(t, F.f, a4, 14.5, 0.84, 0.1, 0.5, C.hard, -0.38); for (const s of [0.2, e4 - 0.17]) slab(t, F.f, s, 11.48, 0.38, 0.1, 0.5, C.hard, -0.38); slab(t, F.f, a4, 11.9, 0.36, 0.24, 0.1, C.iron, 0.05); drawHoistBeam(t, F, a4, 12.1, {c: C.iron, reach: 1.4, out: 0.06});
  });

  raiseRow(b, raw, q, rings, {
    2: {depth: 11, eaves: 11.1, ridge: 13.8, run: 4}, 1: {depth: 11, eaves: 13.8, ridge: 16.1, run: 4}, 0: {depth: 11, eaves: 11.2, ridge: 14.0, across: true, acrossOnFront: true, steps: [gableSeat(P(X[2], 0), P(X[3], 0), 11.2)]},
  }, {walls: [C.b4, C.b6, C.b8], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.shop, C.wood, C.oak]}, [f8, f6, f4], [L0]);
}
