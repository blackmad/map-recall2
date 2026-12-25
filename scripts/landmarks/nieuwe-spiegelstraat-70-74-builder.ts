import type {BuildingTools} from './cultural-builders';
import {balcony, type FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {front, line} from './canal-monument-row-kit';
import {copingSection, gableFace, moulding, type V2} from './canal-gables';
import {stripedAwningOn} from './striped-awning-kit';
import {archBand, at, doorLeaf, dormer, quayRow, shopBay, wallAnchors, type RowSource} from './quay-row-kit';
import {behindGable, hipBoxes, raiseBoxes, saddle} from './hip-block-kit';
import {C, DOORD, S, SASHD, TRIM, both, grid, loft} from './nieuwe-spiegelstraat-kit';
import source from './nieuwe-spiegelstraat-70-74-footprints.json';

/**
 * Nieuwe Spiegelstraat 70-74 (monument row Nieuwe Spiegelstraat, 2026-12-23): 12.6 m of the west side near the Prinsengracht, with live shops
 * on the street floor (David's yes of 23 December 2026). Measured on rectified panoramas from the street (b_20241211_0954_Track17,
 * December 2024, 5 m off), heights checked against 3DBAG. From the left, seen from the street:
 *  - 74 and 72: twins of orange-red brick under pointed gables, an arched light in each, black shop fronts under black-and-white awnings;
 *  - 70: light orange brick, narrow sashes under round arches on both sides of two iron balconies, a white cornice, a cream shop front.
 * Rear walls are inferred; the names and the hanging clock are left out.
 */
export function buildNieuweSpiegelstraat7074(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [3.412, 3.821], [9.512, -7.179]), X = [0, 4.2, 8.32, 12.58], L = (i: number) => line(P(X[i], 0), P(X[i + 1], 0));
  const shell = hipBoxes(P, [{s: [X[0], X[1]], d: [0, -6.4], levels: behindGable(7.0, 9.2, 4.2)}, {s: [X[1], X[2]], d: [0, -6.3], levels: behindGable(7.0, 9.2, 4.12)}, {s: [X[2], X[3]], d: [0, -6.0], levels: saddle(8.9, 11.0, 2.4)}]);

  const twin = (k: number, side: string) => { const len = X[k + 1] - X[k], a = len / 2, w = grid([a - 0.96, a + 0.92], 1.0, [[4.14, 5.6]], SASHD(1, 2)), d = at(len - 0.62, 0.74, [0.2, 3.0], DOORD(2.2));
    return front(side, L(k), [[99, C.b53]], [...w, d, shopBay(0.5, 2.7, [0.86, 2.86], [3.0, 3.34])], (t, F) => { const s = S(t, F), h = F.len / 2 - 0.03;
      for (const v of w) { archBand(t, F, v.s, v.y[1] + 0.03, v.w + 0.16, 0.18, C.b61, 0.2, 0.07); s(v.s, v.y[0] - 0.12, v.w + 0.2, 0.12, 0.13, C.white); for (const g of [-1, 1]) s(v.s + g * (v.w / 2 + 0.03), v.y[0], 0.08, v.y[1] - v.y[0], 0.05, C.white); }
      longBand(t, F, 0, F.len, 6.14, 6.28, 0.07, C.white); wallAnchors(t, F, [[0.2, 4.9], [F.len - 0.2, 4.9]], C.iron, 0.44);
      // the shop: black posts, a brick pier before the door, the striped awning
      longBand(t, F, 0.3, 2.9, 0.03, 0.66, 0.08, C.black); s(1.6, 0.68, 2.5, 0.14, 0.15, C.black); for (const q of [0.38, 2.82]) s(q, 0.7, 0.14, 2.3, 0.09, C.black); for (const q of [0.12, 3.08]) s(q, 0.03, 0.26, 0.5, 0.12, C.black); longBand(t, F, 0, F.len, 2.94, 3.42, 0.14, C.black); longBand(t, F, 0, F.len, 3.42, 3.62, 0.36, C.black); doorLeaf(t, F, d, C.shop, 0.045);
      stripedAwningOn(t, F.f, {head: [[0.12, 0.38], [F.len - 0.12, 0.38]], yHead: 3.6, drop: 0.36, proj: 0.8, stripe: 0.22, valance: 0.2, scallop: 0, cheeks: true, colours: [C.black, C.white]});
      // the pointed gable: white coping up to a stone block with the hoist beam
      const half: V2[] = [[h, 6.9], [h, 7.24], [h - 0.34, 7.3], [0.36, 9.3], [0.36, 9.74]]; gableFace(t, F.f, both(a, half), 0.45, C.b53, 0.05, [loft(a, 0.94, [7.02, 8.16], 2, 1)]);
      const rim = half.slice(1, 4).map(([x, y]): V2 => [a + x, y]); moulding(t, F.f, rim, copingSection(0.12, 0.13, 0.4), C.white); moulding(t, F.f, rim.map(([x, y]): V2 => [2 * a - x, y]).reverse(), copingSection(0.12, 0.13, 0.4), C.white);
      archBand(t, F, a, 8.3, 1.16, 0.2, C.b61, 0.22, 0.12); s(a, 9.24, 0.8, 0.56, 0.64, C.white, -0.5); s(a, 9.8, 1.0, 0.16, 0.8, C.white, -0.54); drawHoistBeam(t, F, a, 9.1, {c: C.white, reach: 1.1, out: 0.06}); }); };

  const n0 = grid([0.72, 3.56], 0.66, [[3.84, 5.3], [6.24, 7.6]], SASHD(1, 2)), m0 = [at(2.14, 1.1, [3.3, 5.3], DOORD(1.6)), at(2.14, 1.1, [5.9, 7.6], DOORD(1.3))], g0 = at(3.42, 0.86, [0.14, 2.8], DOORD(2.2));
  const f0 = front('s300c', L(2), [[2.98, C.cream], [99, C.b51]], [...n0, ...m0, g0, shopBay(0.66, 2.6, [0.8, 2.62])], (t, F) => { const s = S(t, F);
    for (const v of [...n0, ...m0]) { const low = v.y[1] < 6; for (const g of [-1, 1]) s(v.s + g * (v.w / 2 + 0.03), v.y[0], 0.08, v.y[1] - v.y[0], 0.05, C.white); if (v.w < 1) s(v.s, v.y[0] - 0.12, v.w + 0.22, 0.12, 0.13, C.white); if (low) { archBand(t, F, v.s, 5.42, v.w + 0.2, v.w * 0.42, C.b61, 0.2, 0.08); } else s(v.s, 7.62, v.w + 0.3, 0.16, 0.08, C.white); }
    longBand(t, F, 0, F.len, 6.04, 6.12, 0.06, C.white); for (const y of [3.28, 5.88]) { balcony(t, F, 1.24, 1.8, 0.62, y, {slabT: 0.14, railH: 0.86, slab: C.iron, rail: C.iron}); }
    longBand(t, F, 0, F.len, 2.74, 3.0, 0.16, C.cream); s(1.63, 0.68, 2.2, 0.12, 0.13, C.cream); longBand(t, F, 0.4, 2.76, 0.03, 0.4, 0.08, C.black); for (const q of [0.2, 2.84, 4.08]) { s(q, 0.03, 0.22, 0.5, 0.12, C.black); for (let k = 0; k < 12; k++) s(q, 0.6 + k * 0.175, 0.2, 0.09, 0.09, C.black); } doorLeaf(t, F, g0, C.shop, 0.045);
    longBand(t, F, 0, F.len, 8.0, 8.12, 0.1, C.white); longBand(t, F, 0, F.len, 8.12, 8.46, 0.05, C.white); longBand(t, F, 0, F.len, 8.46, 8.66, 0.26, C.white); longBand(t, F, 0, F.len, 8.66, 8.94, 0.46, C.white); dormer(t, F, 2.14, 8.84, 1.6, 1.16, TRIM, {out: 0, deep: 1.7}); drawHoistBeam(t, F, 2.14, 10.2, {c: C.white, reach: 1.0, out: 0.06}); });
  const N0 = L(0).N;
  raiseBoxes(b, raw, shell, [twin(0, 's300a'), twin(1, 's300b'), f0], {wall: C.b53, roof: C.tile, ledge: C.white, frame: C.frame, walls: [C.b53, C.b53, C.b51], roofs: [C.tile, C.tile, C.tile]}, w => w.n[0] * N0[0] + w.n[1] * N0[1] > -0.9);
}
