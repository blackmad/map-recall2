import type {BuildingTools} from './cultural-builders';
import type {FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {front, line} from './canal-monument-row-kit';
import {scrollNeckGable, type V2} from './canal-gables';
import {archBand, at, doorLeaf, fan, lightRow, quayRow, shopBay, surround, wallAnchors, type RowSource} from './quay-row-kit';
import {behindGable, chimney, eaves, hipBoxes, raiseBoxes, type HipBox} from './hip-block-kit';
import {C, DOORD, S, SASHD, awning, grid, loft, trim} from './nieuwe-spiegelstraat-kit';
import source from './nieuwe-spiegelstraat-34-44-footprints.json';

/**
 * Nieuwe Spiegelstraat 34-44 (monument row Nieuwe Spiegelstraat, 2026-12-23): 28 m of the west side between the Keizersgracht and the
 * Kerkstraat, with live shops on the street floor (David's yes of 23 December 2026). Measured on rectified panoramas from the street
 * (b_20241211_0954_Track17, December 2024, 4.3 m off), the two gables on TMX7316010203-002364. From the left, seen from the street:
 *  - 42-44: red brick, four sashes a floor under a boxed white cornice, a gallery front under one long black awning;
 *  - 40 and 38: a pair of brown neck gables with carved white wings and round crowns, small panes over both shops;
 *  - 34-36 (1988): red brick on granite columns in two heights, deep eaves on struts, a white bay with a green sun screen.
 * Rear walls are inferred; the names on the fascias are left to the live signs.
 */
export function buildNieuweSpiegelstraat3444(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [7.332, 7.122], [20.932, -17.278]), z: [number, number, number, number] = [0, 0, 0, 0], X = [0, 7.48, 11.35, 15.45, 21.5, 27.93];
  const row: HipBox[] = [
    {s: [X[0], X[1]], d: [0, -9.0], levels: [{y: 13.1, in: z}, {y: 13.3, in: [1.2, 0, 1.2, 0]}]}, {s: [X[1], X[2]], d: [0, -9.1], levels: behindGable(10.1, 12.4, X[2] - X[1])}, {s: [X[2], X[3]], d: [0, -9.2], levels: behindGable(10.1, 12.2, X[3] - X[2])},
    {s: [X[3], X[4]], d: [0, -8.9], levels: [{y: 10.9, in: z}, {y: 11.2, in: [2, 0, 2, 0]}]}, {s: [X[4], X[5]], d: [0, -8.8], levels: [{y: 13.5, in: z}, {y: 13.9, in: [2, 0, 2, 0]}]},
  ];
  const L = (i: number) => line(P(X[i], 0), P(X[i + 1], 0));

  // ---- 42-44
  const w4 = grid([1.3, 2.95, 4.6, 6.25], 0.98, [[4.3, 5.95], [7.3, 8.95], [10.3, 11.95]], SASHD(1, 2)), d4 = [at(0.5, 0.74, [0.24, 2.6], DOORD(2.0)), at(6.84, 0.74, [0.24, 2.6], DOORD(2.0))];
  const f4 = front('s300a', L(0), [[3.72, C.wine], [99, C.cream]], [...w4, ...d4, shopBay(1.1, 3.5, [0.74, 2.6], [2.7, 3.0], 0.2), shopBay(3.7, 6.2, [0.74, 2.6], [2.7, 3.0], 0.2)], (t, F) => {
    const s = S(t, F); trim(t, F, w4, C.cream); for (const y of [6.1, 9.14]) for (const q of [0.2, F.len - 0.2]) wallAnchors(t, F, [[q, y]], C.iron, 0.4);
    longBand(t, F, 0.96, 6.4, 0.03, 0.62, 0.05, C.shop); longBand(t, F, 0.96, 6.4, 0.62, 0.76, 0.14, C.wine); for (const q of [0.06, 0.98, 3.6, 6.36, F.len - 0.07]) s(q, 0.03, 0.12, 2.64, 0.1, C.wine); longBand(t, F, 0, F.len, 2.68, 3.04, 0.12, C.wine); longBand(t, F, 0, F.len, 3.04, 3.16, 0.24, C.wine); for (const d of d4) doorLeaf(t, F, d, C.wine, 0.045); awning(t, F, 0.1, F.len - 0.1, 3.66, 0.6, 1.5, C.black);
    longBand(t, F, 0, F.len, 12.3, 12.44, 0.14, C.white); longBand(t, F, 0, F.len, 12.44, 12.8, 0.34, C.white); longBand(t, F, 0, F.len, 12.8, 13.12, 0.56, C.white); s(0.08, 3.9, 0.1, 8.4, 0.1, C.hard);
  });

  // ---- 40 and 38: two neck gables with carved wings
  const neck = (t: BuildingTools, F: FR, a: number, half: number, y: number, top: number, light: V2) => { scrollNeckGable(t, F.f, {x0: 0.03, x1: F.len - 0.03, axis: a, neckHalf: half, shoulderY: 10.16, clawTopY: top - 0.28, corniceY: top, corniceH: 0.22, corniceHalf: half + 0.24, apexY: top + y, thick: 0.42, crown: 'segment'}, {brick: C.b51, stone: C.white, frame: C.frame, footY: 9.86, scroll: 0.24, wingTop: 0.2, tympanum: C.white, lights: [loft(a, 0.74, light, 2, 2)]}); drawHoistBeam(t, F, a, top - 0.36, {c: C.white, reach: 1.2, out: 0.06}); };
  const w0 = [at(0.98, 1.1, [5.86, 7.56], SASHD(1, 2)), at(2.9, 1.1, [5.86, 7.56], SASHD(1, 2))], u0 = [at(0.82, 0.68, [8.72, 9.56], SASHD(2, 2)), at(1.93, 0.9, [8.1, 9.56], SASHD(2, 3)), at(3.02, 0.68, [8.72, 9.56], SASHD(2, 2))], d0 = at(3.22, 0.76, [0.26, 2.5], DOORD(2.0));
  const f0 = front('s300b', L(1), [[4.74, C.wine], [99, C.b51]], [...w0, ...u0, d0, shopBay(0.34, 2.56, [0.9, 2.78], [2.92, 3.24])], (t, F) => {
    const s = S(t, F); for (const w of w0) { surround(t, F, w.s, w.w, w.y, C.white); archBand(t, F, w.s, w.y[1] + 0.1, w.w + 0.16, 0.12, C.b51, 0.26, 0.06); } for (const w of u0) surround(t, F, w.s, w.w, w.y, C.white); fan(t, F, 1.92, 9.72, 3.1, C.b51, 0.24);
    longBand(t, F, 0, F.len, 0.03, 0.5, 0.1, C.hard); s(1.45, 0.5, 2.3, 0.38, 0.09, C.wine); for (const q of [0.14, 2.7, F.len - 0.12]) s(q, 0.03, 0.2, 3.26, 0.13, C.wine); longBand(t, F, 0, F.len, 3.26, 3.42, 0.24, C.wine); lightRow(t, F, 0.2, F.len - 0.2, 3.5, 4.62, 4, {frame: C.white, light: 'glass'}, 0.04); longBand(t, F, 0, F.len, 4.68, 4.92, 0.18, C.wine); longBand(t, F, 0, F.len, 4.92, 5.1, 0.4, C.wine); doorLeaf(t, F, d0, C.wine, 0.045);
    neck(t, F, 1.95, 0.9, 0.86, 12.36, [10.56, 11.5]);
  });
  const w8 = grid([1.2, 2.95], 1.04, [[5.92, 7.44], [8.06, 9.5]], SASHD(2, 1)), d8 = at(0.84, 0.8, [0.26, 2.94], DOORD(2.3));
  const f8 = front('s300c', L(2), [[5.76, C.white], [99, C.b51]], [...w8, d8, shopBay(1.5, 3.76, [0.86, 2.96], [3.14, 3.58], 0.16)], (t, F) => {
    const s = S(t, F); trim(t, F, w8, C.b51); longBand(t, F, 0, F.len, 0.03, 0.5, 0.1, C.hard); s(2.63, 0.5, 2.4, 0.34, 0.09, C.white); for (const q of [0.16, F.len - 0.14]) s(q, 0.5, 0.2, 5.0, 0.11, C.white); s(1.36, 0.5, 0.2, 2.6, 0.11, C.white); longBand(t, F, 0, F.len, 3.08, 3.64, 0.14, C.white); longBand(t, F, 0, F.len, 3.64, 3.76, 0.26, C.white); lightRow(t, F, 0.42, F.len - 0.38, 3.84, 5.24, 5, {frame: C.shop, light: 'glass'}, 0.03); longBand(t, F, 0, F.len, 5.32, 5.6, 0.14, C.white); longBand(t, F, 0, F.len, 5.6, 5.78, 0.3, C.white); doorLeaf(t, F, d8, C.shop, 0.045, false);
    neck(t, F, 2.1, 0.86, 0.8, 12.04, [10.42, 11.24]);
  });

  // ---- 34-36: the building of 1988 in two heights
  const struts = (t: BuildingTools, F: FR, y: number) => { eaves(t, F, y - 0.3, y, 1.0, C.white, 0.04); for (let k = 0; k < 9; k++) S(t, F)(0.4 + k * (F.len - 0.8) / 8, y - 0.74, 0.1, 0.46, 0.5, C.white); };
  const pier = (t: BuildingTools, F: FR, qs: number[]) => { const s = S(t, F); for (const q of qs) { s(q, 0.03, 0.3, 3.56, 0.16, C.hard); s(q, 0.03, 0.4, 0.3, 0.22, C.hard); } longBand(t, F, 0, F.len, 3.56, 3.94, 0.2, C.hard); longBand(t, F, 0, F.len, 3.94, 4.06, 0.34, C.white); };
  const w6 = grid([1.14, 3.24, 5.4], 1.2, [[4.46, 6.42], [7.64, 9.6]], SASHD(2, 2)), g6 = at(0.98, 1.1, [0.2, 3.3], DOORD(2.4)), d6 = at(5.06, 1.0, [0.2, 3.3], DOORD(2.4));
  const f6 = front('s300d', L(3), [[3.6, C.hard], [99, C.b53]], [...w6, g6, d6, shopBay(1.98, 4.16, [0.74, 2.66], [2.8, 3.44])], (t, F) => { const s = S(t, F); trim(t, F, w6, C.b53); pier(t, F, [0.2, 1.78, 4.34, F.len - 0.2]); s(3.06, 0.6, 2.3, 0.12, 0.14, C.shop); s(3.06, 2.68, 2.3, 0.09, 0.09, C.shop); for (const d of [g6, d6]) doorLeaf(t, F, d, C.shop, 0.045, false); for (let k = 0; k < 26; k++) s(0.3 + k * 0.218, 6.98, 0.1, 0.09, 0.05, C.b61); struts(t, F, 11.0); });
  const y3: V2[] = [[4.46, 6.42], [11.1, 12.56]], w3 = [...y3.flatMap(y => [1.42, 2.66].map(q => at(q, 1.1, y, SASHD(2, 2)))), ...[y3[0], [7.7, 9.6] as V2, y3[1]].map(y => at(4.86, 1.0, y, SASHD(2, 2)))], d3 = at(4.9, 0.96, [0.2, 3.3], DOORD(2.4));
  const f3 = front('s300e', L(4), [[3.6, C.hard], [99, C.b53]], [...w3, d3, shopBay(0.5, 2.16, [0.74, 2.66], [2.8, 3.44]), shopBay(2.36, 4.02, [0.74, 2.66], [2.8, 3.44])], (t, F) => { const s = S(t, F); trim(t, F, w3, C.b53); pier(t, F, [0.24, 4.2, F.len - 0.24]); s(2.26, 0.6, 3.6, 0.12, 0.14, C.shop); s(2.26, 0.74, 0.1, 2.8, 0.1, C.shop); s(2.26, 2.68, 3.6, 0.09, 0.09, C.shop); doorLeaf(t, F, d3, C.shop, 0.045, false);
    // the bay on the second floor: a shelf on brackets, glass, a green screen, a cap
    for (let k = 0; k < 9; k++) s(0.72 + k * 0.33, 6.72, 0.1, 0.3, 0.44, C.white); s(2.04, 7.0, 3.0, 0.16, 0.56, C.white); s(2.04, 7.16, 2.7, 0.5, 0.3, C.b53); s(2.04, 7.66, 2.5, 2.9, 0.3, C.white); for (const g of [-1, 0, 1]) s(2.04 + g * 0.8, 7.86, 0.68, 1.5, 0.06, C.iron, 0.28); s(2.04, 9.44, 2.4, 0.62, 0.2, C.band, 0.28); s(2.04, 10.56, 2.9, 0.22, 0.44, C.white); s(2.04, 10.78, 3.1, 0.1, 0.56, C.white);
    struts(t, F, 13.6); chimney(t, F, 3.2, 2.4, [13.7, 14.6], 0.9, 0.6, {brick: C.b61, cap: C.hard}); });
  const N0 = L(0).N;
  raiseBoxes(b, raw, hipBoxes(P, row), [f4, f0, f8, f6, f3], {wall: C.b51, roof: C.slate, ledge: C.white, frame: C.frame, walls: [C.cream, C.b51, C.b51, C.b53, C.b53], roofs: [C.slate, C.tile, C.tile, C.slate, C.slate]}, w => w.n[0] * N0[0] + w.n[1] * N0[1] > -0.9);
}
