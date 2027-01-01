import type {BuildingTools} from './cultural-builders';
import {letters, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {faceWindow, front, line} from './canal-monument-row-kit';
import {copingSection, gableFace, moulding, volute, type V2} from './canal-gables';
import {archBand, at, doorLeaf, dormer, fan, lightRow, quayRow, ribbon, shopBay, stoop, surround, wallAnchors, type RowSource} from './quay-row-kit';
import {behindGable, chimney, eaves, hipBoxes, hippedPrism, joinShells, lump, raiseBoxes, type HipBox} from './hip-block-kit';
import {C, DOORD, S, SASH, SASHD, TRIM, awning, both, crown, grid, loft, oldNeck, trim} from './nieuwe-spiegelstraat-kit';
import north from './nieuwe-spiegelstraat-47-55-footprints.json';
import south from './nieuwe-spiegelstraat-57-67-footprints.json';

/**
 * Nieuwe Spiegelstraat 47-67 with Kerkstraat 146 (monument rows Nieuwe Spiegelstraat, 2026-12-23): 61 m of the east side from the
 * Kerkstraat to the Prinsengracht, in two models, with live shops on the street floor (David's yes of 23 December 2026). Measured on rectified
 * panoramas from the middle of the street (recording_2025-06-16_06-42-40, June 2025, and b_20241211_0954_Track18, December 2024, 5.6 m
 * off; 53 stood in scaffolding in 2025 and comes from December 2024). Rear walls are inferred.
 */
/** Kerkstraat 146 on the corner, then 47-55. */
export function buildNieuweSpiegelstraat4755(_w: number, _d: number, b: BuildingTools) {
  const raw = north as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [-0.605, -4.7], [-16.925, 25.59]), z: [number, number, number, number] = [0, 0, 0, 0], X = [0, 9.2, 13.83, 18.12, 22.55, 28.06, 34.41];
  const roof = (e: number, up: number, back = 3): HipBox['levels'] => [{y: e, in: z}, {y: e + up, in: [back, 0, back, 0]}];
  const row: HipBox[] = [
    {s: [X[1] + 0.02, X[2]], d: [0, -9.6], levels: roof(10.6, 1.5)}, {s: [X[2], X[3]], d: [0, -8.8], levels: behindGable(8.9, 11.6, X[3] - X[2])}, {s: [X[3], X[4]], d: [0, -8.7], levels: behindGable(8.84, 11.7, X[4] - X[3])},
    {s: [X[4], X[5]], d: [0, -12.4], levels: roof(11.5, 1.3)}, {s: [X[5], X[6]], d: [0, -15.6], levels: behindGable(11.2, 14.0, X[6] - X[5])},
  ];
  const n0 = P(-1.47, -5.68), n1 = P(0, 0), n2 = P(X[1], 0), n3 = P(X[1], -7.1), shell = joinShells(hippedPrism([n1, n2, n3, n0], 10.55, 12.6, [1.9, 0, 1.9, 1.9]), hipBoxes(P, row)), L = (i: number) => line(P(X[i], 0), P(X[i + 1], 0));

  // ---- Kerkstraat 146: the side with the stoop, then the shop front on the Kerkstraat
  const w6 = grid([5.86, 8.0], 1.16, [[2.5, 4.2], [5.32, 6.92], [7.74, 9.2]], SASHD(3, 4)), small = grid([3.66], 0.34, [[6.24, 6.58], [8.46, 8.8]], SASHD(1, 1)), d6 = at(3.6, 0.78, [2.04, 4.2], DOORD(1.9)), tall = at(1.42, 0.9, [1.3, 4.22], SASHD(3, 4)), cel = at(7.3, 2.6, [0.3, 1.24], SASHD(3, 1));
  const f6 = front('s300a', L(0), [[99, C.black]], [...w6, ...small, d6, tall, cel], (t, F) => {
    const s = S(t, F); trim(t, F, [...w6, tall], C.black); for (const w of small) surround(t, F, w.s, w.w, w.y, C.white); for (const g of [-1, 1]) s(3.6 + g * 0.45, 2.04, 0.1, 2.2, 0.06, C.white); s(3.6, 4.24, 1.02, 0.12, 0.07, C.white); doorLeaf(t, F, d6, C.shop, 0.045); stoop(t, F, 3.7, 1.98, 2.4, -1, {stone: C.hard, rail: C.iron}, 1.05); s(4.5, 0.03, 1.0, 1.86, 1.0, C.black);
    s(7.3, 1.24, 3.1, 0.18, 0.09, C.white); for (const q of [5.82, 8.72]) s(q, 0.1, 0.14, 1.14, 0.09, C.white); wallAnchors(t, F, [[1.0, 7.4], [4.6, 7.4], [6.95, 7.2], [1.0, 9.3], [6.95, 9.4]], C.iron, 0.5); crown(t, F, 9.86, 0.86); dormer(t, F, 5.9, 10.62, 1.4, 1.1, TRIM, {out: 0, deep: 2.0}); drawHoistBeam(t, F, 5.9, 11.98, {c: C.white, reach: 1.1, out: 0.06}); s(F.len - 0.14, 0.2, 0.09, 9.6, 0.1, C.hard); chimney(t, F, 8.4, 1.5, [10.9, 12.5], 0.6, 0.6, {brick: C.b61, cap: C.hard});
  });
  const wn = grid([1.24, 2.96, 4.66], 1.08, [[4.8, 6.34], [7.26, 8.7]], SASHD(4, 3)), dn = at(4.86, 0.8, [0.34, 2.9], DOORD(2.2));
  const fn = front('s30a', line(n0, n1), [[4.3, C.white], [99, C.black]], [...wn, dn, shopBay(0.62, 2.6, [1.1, 3.0], [4.02, 4.24]), shopBay(3.06, 4.12, [1.0, 2.94])], (t, F) => {
    const s = S(t, F); trim(t, F, wn, C.black); wallAnchors(t, F, [0.3, 2.1, 3.82].flatMap((q): [number, number][] => [[q, 6.6], [q, 8.86]]), C.iron, 0.45); crown(t, F, 9.36, 1.36);
    longBand(t, F, 0, F.len, 0.03, 0.9, 0.05, C.black); for (const q of [0.14, 0.52, 1.6, 2.74, 4.34, 5.4]) s(q, 0.03, q === 1.6 ? 0.16 : 0.2, 3.96, 0.1, C.white); s(1.6, 0.94, 2.3, 0.14, 0.13, C.white); s(3.6, 3.0, 1.5, 0.2, 0.3, C.white); s(3.6, 0.82, 1.3, 0.12, 0.2, C.white); lightRow(t, F, 0.62, 2.64, 3.1, 3.9, 4, {frame: C.white, light: 'glass'}, 0.03); lightRow(t, F, 2.86, 5.3, 3.26, 3.9, 4, {frame: C.white, light: 'glass'}, 0.03); longBand(t, F, 0, F.len, 3.98, 4.26, 0.13, C.white); longBand(t, F, 0, F.len, 4.26, 4.42, 0.32, C.white); doorLeaf(t, F, dn, C.shop, 0.045); s(4.86, 0.03, 1.1, 0.28, 0.4, C.hard);
  });

  // ---- 47
  const w7 = grid([1.0, 2.34, 3.68], 0.84, [[4.24, 5.94], [6.84, 8.44]], SASHD(2, 3)), e7 = at(0.62, 0.66, [0.24, 2.8], DOORD(2.2)), r7 = at(4.0, 0.68, [0.24, 2.8], DOORD(2.2));
  const f7 = front('s300b', L(1), [[3.6, C.white], [99, C.b47]], [...w7, e7, r7, shopBay(1.2, 3.4, [0.66, 2.8], [3.3, 3.56])], (t, F) => {
    const s = S(t, F); trim(t, F, w7, C.b47); for (const d of [e7, r7]) doorLeaf(t, F, d, C.shop, 0.045); for (const q of [0.12, 1.08, 3.52, F.len - 0.14]) s(q, 0.03, 0.18, 3.2, 0.1, C.white); s(2.3, 0.5, 2.3, 0.12, 0.16, C.white); longBand(t, F, 0, F.len, 3.22, 3.64, 0.13, C.white); longBand(t, F, 0, F.len, 3.64, 3.78, 0.32, C.white); awning(t, F, 0.2, 3.5, 3.2, 0.42, 0.5, C.shop); crown(t, F, 9.14, 1.6); dormer(t, F, 2.4, 10.64, 1.42, 1.1, TRIM, {out: 0, deep: 1.9}); drawHoistBeam(t, F, 2.4, 11.95, {c: C.white, reach: 1.1, out: 0.06}); s(0.1, 3.9, 0.09, 6.0, 0.1, C.hard);
  });

  // ---- 49: black neck gable over dark red wood
  const a9 = 2.18, w9 = grid([1.26, 3.12], 1.14, [[5.14, 7.3]], SASH(2, 2)), d9 = at(3.52, 0.8, [0.42, 3.1], DOORD(2.2));
  const f9 = front('s300c', L(2), [[4.6, C.wine], [99, C.black]], [...w9, d9, shopBay(0.5, 2.6, [1.0, 2.9], [4.1, 4.36])], (t, F) => {
    const s = S(t, F); trim(t, F, w9, C.black); wallAnchors(t, F, [[0.3, 7.7], [2.2, 7.7], [4.0, 7.7]], C.iron, 0.5); longBand(t, F, 0, F.len, 0.03, 0.4, 0.08, C.hard); for (const [q, w] of [[0.18, 0.34], [2.86, 0.34], [4.12, 0.32]] as V2[]) { s(q, 0.4, w, 3.6, 0.13, C.wine); s(q, 2.5, w * 0.5, 1.2, 0.18, C.wine); s(q, 3.9, w, 0.7, 0.26, C.wine); } s(1.54, 0.4, 2.3, 0.56, 0.095, C.wine); longBand(t, F, 0.34, 4.0, 2.94, 3.06, 0.08, C.wine); lightRow(t, F, 0.5, 2.66, 3.1, 3.92, 1, {frame: C.wine, light: 'glass'}, 0.02); lightRow(t, F, 3.1, 3.94, 3.18, 3.92, 1, {frame: C.wine, light: 'glass'}, 0.02); longBand(t, F, 0, F.len, 4.0, 4.44, 0.14, C.wine); longBand(t, F, 0, F.len, 4.44, 4.64, 0.32, C.wine); doorLeaf(t, F, d9, C.wine, 0.045);
    oldNeck(t, F, a9, [[2.14, 8.9], [2.06, 9.0], [1.74, 9.34], [1.38, 9.86], [1.08, 10.6], [0.92, 11.4], [0.86, 12.4]], C.black, [loft(a9, 1.06, [9.0, 9.84], 2, 2), loft(a9 - 0.04, 0.54, [10.3, 11.1], 1, 1)], {y: 12.3, h: 1.0, w: 2.2}, C.black); drawHoistBeam(t, F, a9, 11.8, {c: C.white, reach: 1.0, out: 0.06});
  });

  // ---- 51: neck gable with scrolls over the old butcher's shop
  const a1 = 2.2, w1 = grid([1.28, 3.16], 1.14, [[5.3, 7.36]], SASHD(2, 2)), d1 = at(3.42, 0.8, [0.42, 2.9], DOORD(2.0));
  const f1 = front('s300d', L(3), [[4.86, C.hard], [99, C.b51]], [...w1, d1, shopBay(0.56, 2.76, [1.04, 2.96])], (t, F) => {
    const s = S(t, F); trim(t, F, w1, C.b51); wallAnchors(t, F, [[0.28, 7.7], [2.2, 7.7], [4.1, 7.7]], C.iron, 0.5); longBand(t, F, 0, F.len, 0.03, 0.9, 0.06, C.hard); for (const [q, w] of [[0.2, 0.34], [2.92, 0.16], [4.2, 0.36]] as V2[]) { s(q, 0.03, w + 0.08, 0.8, 0.2, C.hard); s(q, 0.8, w, 3.1, 0.15, q === 2.92 ? C.wine : C.hard); if (q !== 2.92) { for (const y of [3.5, 3.72, 3.94]) lump(t, F, q, y, 0.2, 0.15, 0.24, C.cream); s(q, 4.08, w + 0.12, 0.14, 0.3, C.cream); } }
    // arched lights over the window and the door
    for (const [q, w] of [[1.66, 2.2], [3.42, 0.86]] as V2[]) { const h = 0.62; poly(t, F.f, q, 3.06, [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.4], [w * 0.4, h * 0.8], [w * 0.2, h], [-w * 0.2, h], [-w * 0.4, h * 0.8], [-w / 2, h * 0.4]], 0.05, C.dark, 0.01); ribbon(t, F, [[q - w / 2, 3.0], [q - w / 2, 3.3], [q - w * 0.4, 3.56], [q - w * 0.2, 3.7], [q + w * 0.2, 3.7], [q + w * 0.4, 3.56], [q + w / 2, 3.3], [q + w / 2, 3.0]], 0.09, 0.12, C.wine, 0); s(q, 2.98, w, 0.1, 0.12, C.wine); s(q - w * 0.16, 3.06, 0.04, 0.6, 0.09, C.wine); s(q + w * 0.16, 3.06, 0.04, 0.6, 0.09, C.wine); }
    longBand(t, F, 0, F.len, 4.22, 4.7, 0.16, C.shop); letters(t, F.f, 'VLEESCHHOUWERIJ', 2.2, 4.34, 0.17, 0.036, 0.015, C.gilt); longBand(t, F, 0, F.len, 4.7, 4.92, 0.34, C.hard); doorLeaf(t, F, d1, C.wine, 0.045); s(3.42, 0.03, 1.0, 0.36, 0.36, C.hard);
    oldNeck(t, F, a1, [[2.2, 8.9], [2.0, 9.02], [1.82, 9.2], [1.42, 9.6], [1.1, 10.3], [0.94, 11.1], [0.9, 12.1]], C.b51, [loft(a1, 1.06, [9.02, 9.7], 2, 2), loft(a1, 0.56, [10.14, 10.98], 1, 1)], {y: 12.0, h: 0.86, w: 2.24, peak: 0.36}, C.white); for (const g of [-1, 1] as const) { volute(t, F.f, a1 + g * 1.92, 9.2, 0.25, g, C.white, {out: 0.05, d: 0.14}); s(a1 + g * 1.98, 8.86, 0.44, 0.12, 0.2, C.white); } drawHoistBeam(t, F, a1, 11.5, {c: C.white, reach: 1.0, out: 0.06});
  });

  // ---- 53: brick with cream blocks
  const cols = [1.12, 2.76, 4.4], w3 = [...grid(cols, 1.04, [[4.36, 6.4]], SASHD(1, 2)), ...cols.map(q => at(q, 1.04, [7.5, 9.6], SASHD(1, 2)))], e3 = at(0.82, 0.86, [0.3, 2.4], DOORD()), r3 = at(4.74, 0.8, [0.3, 2.4], DOORD());
  const f3 = front('s300e', L(4), [[3.7, C.white], [99, C.b53]], [...w3, e3, r3, shopBay(1.56, 4.0, [0.86, 2.68], [2.76, 3.2])], (t, F) => {
    const s = S(t, F), pier: V2[] = [[0.2, 0.36], [1.94, 0.44], [3.58, 0.44], [5.28, 0.4]]; for (const y of [4.4, 5.1, 5.8, 7.5, 8.2, 8.9, 9.6]) for (const [q, w] of pier) s(q, y, w, 0.22, 0.045, C.cream); for (const q of cols) for (const [y, y1] of [[4.36, 6.4], [7.5, 9.6]] as V2[]) {
      s(q, y - 0.14, 1.36, 0.14, 0.15, C.cream); for (const g of [-1, 1]) s(q + g * 0.56, y, 0.08, y1 - y, 0.05, C.white); poly(t, F.f, q, y1, [[-0.6, 0], [0.6, 0], [0.4, 0.22], [0, 0.32], [-0.4, 0.22]], 0.05, C.gilt, 0); archBand(t, F, q, y1 + 0.06, 1.42, 0.32, y < 5 ? C.cream : C.wine, 0.2, 0.09); poly(t, F.f, q, y1 + 0.24, [[-0.1, 0], [0.1, 0], [0.16, 0.44], [-0.16, 0.44]], 0.15, C.cream, 0); for (const g of [-1, 1]) poly(t, F.f, q + g * 0.76, y1 - 0.02, [[-0.13, 0], [0.13, 0], [0.18, 0.26], [-0.18, 0.26]], 0.13, C.cream, 0);
    }
    longBand(t, F, 0, F.len, 7.18, 7.32, 0.09, C.cream); longBand(t, F, 0, F.len, 4.06, 4.18, 0.09, C.cream); longBand(t, F, 0, F.len, 10.14, 10.28, 0.12, C.cream); for (const q of [0.2, 1.94, 3.58, 5.3]) { s(q, 10.28, 0.34, 0.9, 0.24, C.cream); lump(t, F, q, 10.5, 0.2, 0.2, 0.32, C.cream); } longBand(t, F, 0, F.len, 11.16, 11.34, 0.42, C.cream); longBand(t, F, 0, F.len, 11.34, 11.6, 0.56, C.cream); dormer(t, F, 2.76, 11.5, 1.42, 0.96, TRIM, {out: 0, deep: 1.7});
    for (const q of [0.18, 1.4, 4.16, 5.34]) { s(q, 0.03, 0.22, 3.2, 0.12, C.white); s(q, 0.03, 0.28, 0.7, 0.18, C.hard); } s(2.78, 0.03, 2.5, 0.78, 0.09, C.white); longBand(t, F, 0, F.len, 2.7, 3.26, 0.07, C.wine); longBand(t, F, 0, F.len, 3.28, 3.5, 0.2, C.white); longBand(t, F, 0, F.len, 3.5, 3.7, 0.4, C.white); for (const d of [e3, r3]) { doorLeaf(t, F, d, C.shop, 0.045); s(d.s, 0.03, 0.96, 0.26, 0.3, C.hard); }
  });

  // ---- 55: the big bell gable
  const a5 = 3.18, w5 = grid([1.32, 3.18, 5.0], 1.2, [[4.02, 6.16], [7.24, 9.36]], SASH(2, 2)), e5 = at(4.9, 1.3, [0.12, 2.24], DOORD());
  const f5 = front('s300f', L(5), [[3.6, C.hard], [99, C.b51]], [...w5, e5, shopBay(0.42, 3.9, [0.42, 2.26], [2.86, 3.24])], (t, F) => {
    const s = S(t, F); trim(t, F, w5, C.b51); wallAnchors(t, F, [[0.3, 6.6], [2.25, 6.6], [4.1, 6.6], [6.1, 6.6], [0.3, 9.7], [6.1, 9.7]], C.iron, 0.5); for (const q of [0.16, 4.06, F.len - 0.36]) s(q, 0.03, q < 1 ? 0.3 : q < 5 ? 0.2 : 0.7, 3.2, 0.09, C.hard); s(2.2, 0.03, 3.6, 0.36, 0.12, C.hard); longBand(t, F, 0, F.len, 2.32, 2.84, 0.12, C.white); for (let k = 0; k < 11; k++) s(0.5 + k * 0.54, 2.4, 0.2, 0.36, 0.05, C.dark, 0.12); longBand(t, F, 0, F.len, 3.24, 3.62, 0.14, C.hard);
    const half: V2[] = [[3.16, 11.2], [3.1, 11.62], [2.9, 11.7], [2.3, 12.1], [1.8, 12.66], [1.42, 13.4], [1.14, 14.2], [1.0, 14.8]]; gableFace(t, F.f, both(a5, half), 0.45, C.b51, 0.05, [loft(a5, 1.2, [11.32, 12.4], 2, 2), loft(a5, 0.6, [13.06, 13.8], 2, 2)]); const side = half.slice(1).map(([w, y]): V2 => [a5 + w, y]); moulding(t, F.f, side, copingSection(0.12, 0.12, 0.4), C.hard); moulding(t, F.f, side.map(([x, y]): V2 => [2 * a5 - x, y]).reverse(), copingSection(0.12, 0.12, 0.4), C.hard); s(a5, 14.78, 2.2, 0.16, 0.62, C.hard, -0.45); poly(t, F.f, a5, 14.94, [[-0.98, 0], [0.98, 0], [0.5, 0.34], [0, 0.44], [-0.5, 0.34]], 0.45, C.hard, -0.4); drawHoistBeam(t, F, a5, 14.1, {c: C.white, reach: 1.1, out: 0.06});
  });
  const N0 = L(0).N;
  raiseBoxes(b, raw, shell, [f6, fn, f7, f9, f1, f3, f5], {wall: C.black, roof: C.tile, ledge: C.white, frame: C.frame, walls: [C.black, C.b47, C.black, C.b51, C.b53, C.b51]}, w => w.n[0] * N0[0] + w.n[1] * N0[1] > -0.9);
}

/** 57-67, up to the corner of the Prinsengracht. */
export function buildNieuweSpiegelstraat5767(_w: number, _d: number, b: BuildingTools) {
  const raw = south as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [-4.971, -5.136], [-18.071, 18.164]), z: [number, number, number, number] = [0, 0, 0, 0], X = [0, 3.1, 6.81, 12.54, 15.67, 18.85, 26.73];
  const row: HipBox[] = [
    {s: [X[0], X[1]], d: [0, -12], levels: [{y: 7.7, in: z}, {y: 12.6, in: [4.6, 0, 4.6, 0]}]}, {s: [X[1], X[2]], d: [0, -4.8], levels: [{y: 9.75, in: z}, {y: 10.6, in: [2.2, 0, 2.2, 0]}]}, {s: [X[2], X[3]], d: [0, -12], levels: [{y: 12.9, in: z}, {y: 13.0, in: [1, 1, 1, 1]}]},
    {s: [X[3], X[4]], d: [0, -7.2], levels: [{y: 9.72, in: z}, {y: 11.4, in: [2.6, 0, 2.6, 0]}]}, {s: [X[4], X[5]], d: [0, -8.6], levels: [{y: 10.1, in: z}, {y: 11.4, in: [2.6, 0, 2.6, 0]}]},
  ];
  const c0 = P(X[5] + 0.02, 0), c1 = P(X[6], 0), c2 = P(27.78, -1.39), c3 = P(26.02, -7.17), c4 = P(X[5] + 0.02, -5.05), shell = joinShells(hipBoxes(P, row), hippedPrism([c0, c1, c2, c3, c4], 14.86, 16.9, [1.0, 1.0, 1.0, 0, 0])), L = (i: number) => line(P(X[i], 0), P(X[i + 1], 0));

  // ---- 57: low, under a long tiled roof
  const w7 = grid([0.78, 2.3], 1.02, [[4.22, 6.1]], SASHD(4, 3)), d7 = at(0.6, 0.76, [0.2, 2.1], DOORD());
  // 57 and 59 have their names on the glass, the white beams above are bare
  const f7 = front('s300a', L(0), [[3.5, C.white], [99, C.black]], [...w7, d7, shopBay(1.18, 2.92, [0.5, 2.34])], (t, F) => { const s = S(t, F); trim(t, F, w7, C.black); s(2.04, 0.03, 1.9, 0.44, 0.09, C.shop); for (const q of [0.12, 1.08, F.len - 0.1]) s(q, 0.03, 0.16, 3.0, 0.1, C.white); longBand(t, F, 0, F.len, 2.36, 2.48, 0.12, C.white); lightRow(t, F, 0.2, 2.96, 2.52, 3.02, 4, {frame: C.white, light: 'glass'}, 0.03); longBand(t, F, 0, F.len, 3.06, 3.4, 0.13, C.white); longBand(t, F, 0, F.len, 3.4, 3.54, 0.3, C.white); crown(t, F, 6.76, 1.0); dormer(t, F, 1.2, 7.66, 1.42, 1.3, TRIM, {out: 0, deep: 1.7}); doorLeaf(t, F, d7, C.shop); s(F.len - 0.08, 3.6, 0.09, 3.2, 0.1, C.hard); });
  // ---- 59
  const w9 = grid([0.88, 2.66], 1.04, [[4.3, 6.18], [6.98, 8.68]], SASHD(4, 3)), d9 = at(3.16, 0.66, [0.3, 2.9], DOORD(2.2));
  const f9 = front('s300b', L(1), [[3.66, C.white], [99, C.b51]], [...w9, d9, shopBay(0.46, 2.6, [1.2, 3.1])], (t, F) => { const s = S(t, F); trim(t, F, w9, C.b51); crown(t, F, 9.0, 0.96); for (const q of [0.16, 2.72, F.len - 0.1]) s(q, 0.03, 0.18, 3.1, 0.1, C.white); s(1.5, 0.6, 2.4, 0.5, 0.09, C.white); s(1.5, 0.03, 2.4, 0.56, 0.06, C.shop); s(1.54, 1.2, 0.09, 1.9, 0.09, C.white, -0.02); longBand(t, F, 0, F.len, 3.14, 3.52, 0.12, C.white); longBand(t, F, 0, F.len, 3.52, 3.7, 0.26, C.white); doorLeaf(t, F, d9, C.shop); drawHoistBeam(t, F, 1.8, 9.98, {c: C.white, reach: 0.9, out: 0.06}); s(0.08, 3.8, 0.09, 5.4, 0.1, C.hard); });
  // ---- 61: the brick front of 1935
  const ys: V2[] = [[4.16, 6.14], [7.22, 8.94], [10.12, 11.72]], w1 = [1.88, 2.88, 3.88].flatMap(q => ys.map(y => at(q, 0.94, y, SASH(1, 2)))), l1 = at(1.14, 0.76, [0.3, 2.5], DOORD(1.9)), r1 = at(4.72, 0.76, [0.3, 2.5], DOORD(1.9));
  const f1 = front('s300c', L(2), [[3.3, C.shop], [99, C.b61]], [...w1, l1, r1, shopBay(1.92, 3.98, [0.96, 2.98], [3.44, 3.86], 0.2)], (t, F) => {
    const s = S(t, F); for (const y of ys) { s(2.88, y[0] - 0.16, 3.24, 0.16, 0.14, C.hard); for (const q of [1.36, 2.38, 3.38, 4.4]) s(q, y[0], 0.09, y[1] - y[0], 0.06, C.white); s(2.88, y[1], 3.14, 0.09, 0.06, C.white); for (let k = 0; k < 16; k++) s(1.42 + k * 0.195, y[1] + 0.12, 0.15, 0.26, 0.06, C.b51); } for (const y of [6.3, 6.5, 6.7, 6.9, 9.1, 9.3, 9.5, 9.7]) s(2.88, y, 3.1, 0.09, 0.045, C.b51);
    for (const g of [0.32, F.len - 0.32]) for (const [w, d] of [[0.64, 0.07], [0.44, 0.15], [0.24, 0.21]] as V2[]) s(g, 3.96, w, 8.86 - d, d, C.b61); s(F.len / 2, 12.6, F.len - 1.36, 0.26, 0.06, C.b61); longBand(t, F, 0, F.len, 12.9, 13.06, 0.24, C.hard); for (let k = 0; k < 18; k++) s(0.85 + k * 0.237, 12.62, 0.08, 0.24, 0.13, C.b51);
    longBand(t, F, 0, F.len, 3.32, 3.92, 0.18, C.white); longBand(t, F, 0, F.len, 3.92, 4.02, 0.3, C.white); for (const q of [0.3, F.len - 0.3]) s(q, 0.03, 0.4, 3.29, 0.08, C.white); s(2.94, 0.03, 2.4, 0.88, 0.09, C.shop); for (const q of [1.78, 4.12]) s(q, 0.9, 0.18, 2.3, 0.1, C.shop); for (const d of [l1, r1]) { doorLeaf(t, F, d, C.shop); lightRow(t, F, d.s - 0.36, d.s + 0.36, 2.6, 3.1, 1, {frame: C.white, light: 'glass'}, 0.02); } drawHoistBeam(t, F, 2.9, 12.3, {c: C.iron, reach: 1.2, out: 0.08});
  });
  // ---- 63
  const seg = (q: number, w: number, y: V2, r: number): Win => at(q, w, y, SASHD(1, r), {head: {spring: y[1] - 0.1, segmental: true}} as Partial<Win>);
  const rim = (t: BuildingTools, F: FR, wins: Win[], brick: Col) => { for (const w of wins) { for (const g of [-1, 1]) slab(t, F.f, w.s + g * (w.w / 2 + 0.04), w.y[0], 0.08, w.y[1] - w.y[0] - 0.08, 0.05, C.white, 0); archBand(t, F, w.s, w.y[1] - 0.04, w.w + 0.16, 0.14, brick, 0.24, 0.06); slab(t, F.f, w.s, w.y[0] - 0.11, w.w + 0.24, 0.11, 0.13, C.white, 0); } };
  const w3 = [0.9, 2.22].flatMap(q => [seg(q, 0.86, [3.86, 5.6], 2), seg(q, 0.86, [6.76, 8.42], 1)]), d3 = at(2.52, 0.66, [0.24, 2.4], DOORD(1.9));
  const f3 = front('s300d', L(3), [[3.3, C.white], [99, C.b51]], [...w3, d3, shopBay(0.36, 1.94, [0.94, 2.78], [3.08, 3.32])], (t, F) => { const s = S(t, F); rim(t, F, w3, C.b51); longBand(t, F, 0, F.len, 8.86, 9.0, 0.1, C.white); crown(t, F, 9.0, 0.78); for (const q of [0.14, 2.06, F.len - 0.12]) { s(q, 0.03, 0.2, 2.9, 0.12, C.white); lump(t, F, q, 2.82, 0.12, 0.14, 0.18, C.white); } s(1.14, 0.03, 1.66, 0.84, 0.09, C.white); longBand(t, F, 0, F.len, 2.96, 3.38, 0.15, C.white); longBand(t, F, 0, F.len, 3.38, 3.54, 0.34, C.hard); doorLeaf(t, F, d3, C.white); dormer(t, F, 1.5, 9.68, 1.42, 1.04, TRIM, {out: 0, deep: 1.7}); });
  // ---- 65
  const w5 = [0.92, 2.28].flatMap(q => [seg(q, 0.86, [3.96, 6.0], 2), seg(q, 0.86, [6.8, 8.5], 2)]), d5 = at(2.42, 0.86, [0.24, 2.72], DOORD());
  const f5 = front('s300e', L(4), [[3.66, C.white], [99, C.b53]], [...w5, d5, shopBay(0.38, 1.88, [0.7, 2.72], [3.1, 3.4])], (t, F) => { const s = S(t, F); rim(t, F, w5, C.b53); for (const y of [4.6, 5.7, 6.42, 7.3, 8.2]) for (const [q, w] of [[0.18, 0.34], [1.6, 0.36], [F.len - 0.18, 0.34]] as V2[]) s(q, y, w, 0.12, 0.045, C.white); for (const w of w5) poly(t, F.f, w.s, w.y[1] + 0.06, [[-0.08, 0], [0.08, 0], [0.12, 0.32], [-0.12, 0.32]], 0.12, C.white, 0);
    longBand(t, F, 0, F.len, 8.96, 9.6, 0.08, C.gilt); for (let k = 0; k < 4; k++) s(0.62 + k * 0.65, 9.14, 0.44, 0.3, 0.05, C.wine, 0.08); for (const q of [0.14, F.len - 0.14]) { s(q, 8.9, 0.24, 0.84, 0.3, C.gilt); lump(t, F, q, 9.0, 0.12, 0.16, 0.36, C.gilt); } longBand(t, F, 0, F.len, 9.7, 9.9, 0.4, C.white); longBand(t, F, 0, F.len, 9.9, 10.14, 0.54, C.white); s(F.len / 2, 10.12, F.len - 0.4, 0.96, 1.4, C.white, -1.7); lightRow(t, F, 0.36, F.len - 0.36, 10.26, 10.92, 4, {frame: C.white, light: C.iron}, -0.29);
    for (const q of [0.16, F.len - 0.14]) s(q, 0.03, 0.26, 3.0, 0.1, C.white); s(1.14, 0.03, 1.6, 0.6, 0.08, C.shop); longBand(t, F, 0, F.len, 2.86, 3.5, 0.12, C.white); longBand(t, F, 0, F.len, 3.5, 3.68, 0.3, C.white); doorLeaf(t, F, d5, C.shop); });
  // ---- 67: the corner house, three sides
  const rows: V2[] = [[5.06, 7.16], [8.12, 10.2], [11.36, 13.42]], big = (q: number, w: number): Win[] => rows.flatMap(y => [-1, 1].map(g => at(q + g * w / 4, w / 2 - 0.08, y, SASHD(1, 2))));
  const face = (t: BuildingTools, F: FR, cs: V2[]) => { const s = S(t, F); for (const y of [4.9, 6.3, 7.9, 9.36, 11.14, 12.6]) { let p = 0; for (const [q, w] of [...cs, [F.len + 1, 1.6] as V2]) { const e = Math.min(F.len, q - w / 2 - 0.1); if (e - p > 0.2) longBand(t, F, p, e, y, y + 0.17, 0.045, C.band); p = q + w / 2 + 0.1; } }
    for (const [q, w] of cs) rows.forEach((y, k) => { for (const g of [-1, 1]) s(q + g * (w / 2 + 0.02), y[0], 0.1, y[1] - y[0], 0.06, C.white); s(q, y[0], 0.12, y[1] - y[0], 0.06, C.white); s(q, y[1], w + 0.2, 0.09, 0.07, C.white); s(q, y[0] - 0.14, w + 0.34, 0.14, 0.15, C.band); for (const g of [-1, 1]) for (const e of [0.2, 0.62, 1.04, 1.46, 1.88]) s(q + g * (w / 2 + 0.17), y[0] + e, 0.2, 0.16, 0.05, C.band); if (k < 2) { poly(t, F.f, q, y[1] + 0.1, [[-w / 2, 0], [w / 2, 0], [w * 0.3, 0.26], [0, 0.36], [-w * 0.3, 0.26]], 0.05, C.gilt, 0); for (let i = -2; i < 3; i++) lump(t, F, q + i * w * 0.15, y[1] + 0.22, 0.09, 0.07, 0.04, C.band, 0.05); archBand(t, F, q, y[1] + 0.14, w + 0.2, 0.36, C.b53, 0.18, 0.1); } else fan(t, F, q, y[1] + 0.1, w + 0.3, C.band, 0.3); });
    longBand(t, F, 0, F.len, 13.94, 14.1, 0.09, C.band); longBand(t, F, 0, F.len, 14.1, 14.6, 0.14, C.white); longBand(t, F, 0, F.len, 14.6, 14.74, 0.4, C.white); longBand(t, F, 0, F.len, 14.74, 14.92, 0.52, C.white); longBand(t, F, 0, F.len, 0.03, 0.56, 0.07, C.shop); longBand(t, F, 0, F.len, 4.2, 4.48, 0.1, C.white); longBand(t, F, 0, F.len, 4.48, 4.68, 0.32, C.white); };
  const cA: V2[] = [[2.56, 1.84], [5.78, 1.84]], d7a = at(0.68, 0.72, [0.4, 2.5], DOORD(1.9)), up7 = at(2.6, 1.7, [2.06, 3.8], SASHD(2, 2)), cl7 = grid([2.2, 3.06], 0.72, [[0.14, 1.12]], SASHD(1, 1));
  const f67 = front('s300f', line(c0, c1), [[4.6, C.white], [99, C.b53]], [...cA.flatMap(([q, w]) => big(q, w)), d7a, up7, ...cl7, shopBay(4.66, 7.0, [0.96, 3.3], [3.96, 4.18])], (t, F) => { const s = S(t, F); face(t, F, cA); doorLeaf(t, F, d7a, C.white); ribbon(t, F, Array.from({length: 13}, (_, k): V2 => [0.68 + 0.3 * Math.cos(k * Math.PI / 6), 3.4 + 0.34 * Math.sin(k * Math.PI / 6)]), 0.08, 0.08, C.white, 0); lump(t, F, 0.68, 3.4, 0.26, 0.3, 0.05, C.dark); s(2.6, 1.72, 2.3, 0.14, 0.2, C.white); for (const w of cl7) s(w.s, 0.24, 0.6, 0.74, 0.05, C.wine, -0.1); for (const q of [1.42, 3.86, 4.42, 7.3]) s(q, 0.56, 0.2, 3.64, 0.1, C.white); s(5.83, 0.8, 2.6, 0.14, 0.16, C.white); awning(t, F, 1.5, 3.8, 4.1, 0.5, 0.5, C.wine); awning(t, F, 4.3, 7.46, 3.94, 0.9, 1.1, C.wine); });
  const LC = line(c1, c2), m = LC.L / 2, dc = at(m, 0.86, [0.3, 2.7], DOORD(2.2));
  const fc = front('s240a', LC, [[4.6, C.white], [99, C.b53]], [dc], (t, F) => { const s = S(t, F); doorLeaf(t, F, dc, C.shop); poly(t, F.f, m, 2.82, [[-0.46, 0], [0.46, 0], [0.42, 0.44], [0.2, 0.72], [-0.2, 0.72], [-0.42, 0.44]], 0.05, C.dark, 0); archBand(t, F, m, 3.2, 1.0, 0.4, C.white, 0.09, 0.1); for (const g of [-1, 1]) { s(m + g * 0.66, 0.5, 0.18, 3.0, 0.12, C.shop); lump(t, F, m + g * 0.66, 3.66, 0.13, 0.3, 0.3, C.shop); } s(m, 0.03, 1.1, 0.26, 0.4, C.hard); longBand(t, F, 0, F.len, 4.2, 4.5, 0.36, C.white);
    // the white oriel, three floors high
    s(m, 4.5, 1.6, 10.1, 0.36, C.white); for (const y of rows) { for (const e of [y[0] - 0.42, y[1] + 0.26]) s(m, e, 1.74, 0.13, 0.5, C.white); faceWindow(t, F, m, y[0] - 0.1, 1.16, y[1] - y[0] + 0.2, 0.36, {frame: C.frame, dark: C.dark}); s(m, y[0] - 0.06, 0.1, y[1] - y[0] + 0.12, 0.18, C.white, 0.34); s(m, y[1] - 0.62, 1.14, 0.08, 0.17, C.white, 0.34); for (const g of [-1, 1]) s(m + g * 0.7, y[0] - 0.2, 0.12, y[1] - y[0] + 0.4, 0.07, C.white, 0.35); } s(m, 14.6, 1.76, 0.18, 0.62, C.white); s(m, 14.78, 1.9, 0.18, 0.72, C.white); poly(t, F.f, m, 14.96, [[-0.8, 0], [0.8, 0], [0.4, 0.86], [-0.4, 0.86]], 0.9, C.slate, -0.4); });
  const LS = line(c2, c3), cS: V2[] = [[1.3, 1.6], [4.3, 1.5]], cs2 = at(4.3, 1.1, [1.9, 3.6], SASHD(1, 2)), cs3 = at(4.3, 1.1, [0.2, 1.1], SASHD(3, 1));
  const fs = front('s200a', LS, [[4.6, C.white], [99, C.b53]], [...cS.flatMap(([q, w]) => big(q, w)), cs2, cs3, shopBay(0.4, 2.7, [0.96, 3.3], [3.96, 4.18])], (t, F) => { const s = S(t, F); face(t, F, cS); for (const q of [0.24, 2.9, 3.56, 5.04, F.len - 0.14]) s(q, 0.56, 0.18, 3.64, 0.1, C.white); s(1.55, 0.8, 2.5, 0.14, 0.16, C.white); s(4.3, 1.74, 1.3, 0.12, 0.16, C.white); awning(t, F, 0.14, 2.96, 3.94, 0.9, 1.1, C.wine); awning(t, F, 3.5, 5.1, 4.1, 0.5, 0.5, C.wine); });
  const N0 = L(0).N;
  raiseBoxes(b, raw, shell, [f7, f9, f1, f3, f5, f67, fc, fs], {wall: C.black, roof: C.tile, ledge: C.white, frame: C.frame, walls: [C.black, C.b51, C.b61, C.b51, C.b53, C.b53], roofs: [C.tile, C.slate, C.slate, C.tile, C.slate, C.slate]}, w => w.n[0] * N0[0] + w.n[1] * N0[1] > -0.9);
}
