import type {BuildingTools} from './cultural-builders';
import {poly} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {faceWindow, front, line} from './canal-monument-row-kit';
import type {V2} from './canal-gables';
import {archBand, at, doorLeaf, dormer, lightRow, quayRow, shopBay, stoop, surround, wallAnchors, type RowSource} from './quay-row-kit';
import {eaves, hipBoxes, hippedPrism, joinShells, lump, raiseBoxes, type HipBox} from './hip-block-kit';
import {C, DOORD, S, SASH, SASHD, TRIM, awning, grid, trim} from './nieuwe-spiegelstraat-kit';
import source from './nieuwe-spiegelstraat-46-52-footprints.json';

/**
 * Nieuwe Spiegelstraat 46-52 (monument row Nieuwe Spiegelstraat, 2026-12-23): 16 m of the west side up to the corner of the Kerkstraat, with
 * live shops on the street floor (David's yes of 23 December 2026). Measured on rectified panoramas from the street (b_20241211_0954_Track17,
 * December 2024, 5 m off, and TMX7316010203-000714) and from the Kerkstraat (TMX7316010203-002937). From the left, seen from the street:
 *  - 52 (about 1890): black brick with white bands and red-edged sashes, a white shop cornice, a stepped dormer in stone on each street, the corner cut off;
 *  - 50: brown brick, a cream shop front with gilt masks, a dormer with a hoist beam;
 *  - 48: black brick, nine segment-headed sashes, a high white cornice, a blue awning;
 *  - 46: narrow and black, two white cornices one over the other, a stoop beside the cellar door.
 * The corner of 52 is cut off (register and photographs): an arched door, a white bay, a balcony and a stepped gable. Rear walls are inferred.
 */
export function buildNieuweSpiegelstraat4652(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [1.645, 2.946], [9.345, -11.004]), z: [number, number, number, number] = [0, 0, 0, 0], X = [0, 3.85, 7.83, 12.39, 15.93], own = (x: number, y: number): V2 => [x + 68.445, y + -126.704];
  const row: HipBox[] = [
    {s: [X[1], X[2]], d: [0, -5.6], levels: [{y: 9.66, in: z}, {y: 11.3, in: [2.4, 0, 2.4, 0]}]}, {s: [X[2], X[3]], d: [0, -6.3], levels: [{y: 12.9, in: z}, {y: 14.2, in: [2.4, 0, 2.4, 0]}]}, {s: [X[3], X[4]], d: [0, -8.6], levels: [{y: 10.5, in: z}, {y: 11.3, in: [2.4, 0, 2.4, 0]}]},
  ];
  /** The cut-off corner of 52: `CUT` m of the Nieuwe Spiegelstraat line and 1.55 m of the Kerkstraat line, as the register has it. */
  const CUT = 0.9, c0 = P(0, 0), c1 = P(X[1] - 0.02, 0), c2 = own(-70.5, 120.6), c3 = own(-73.5, 123.5), LK = line(c3, c0), kA: V2 = [c3[0] + LK.U[0] * (LK.L - 1.55), c3[1] + LK.U[1] * (LK.L - 1.55)], kB = P(CUT, 0), shell = joinShells(hippedPrism([kA, kB, c1, c2, c3], 11.76, 13.5, [1.0, 1.0, 0, 0, 1.0]), hipBoxes(P, row)), L = (i: number) => line(P(X[i], 0), P(X[i + 1], 0));

  // ---- 52: the corner house, the shop round the corner
  const fl: V2[] = [[5.2, 7.36], [8.5, 10.66]], tall = (qs: number[], w: number) => grid(qs, w, fl, SASHD(1, 2));
  const face = (t: BuildingTools, F: FR, qs: number[], w: number) => { const s = S(t, F);
    for (const [y, h] of [[5.0, 0.16], [8.3, 0.16]] as V2[]) longBand(t, F, 0, F.len, y, y + h, 0.09, C.white);
    for (const y of [7.2, 10.62]) { let p = 0; for (const q of [...qs, F.len + w]) { const e = Math.min(F.len, q - w / 2 - 0.12); if (e - p > 0.1) longBand(t, F, p, e, y, y + 0.16, 0.07, C.white); p = q + w / 2 + 0.12; } }
    for (const q of qs) for (const y of fl) { for (const g of [-1, 1]) { s(q + g * (w / 2 + 0.02), y[0], 0.07, y[1] - y[0], 0.05, C.white); for (let k = 0; k < 9; k++) s(q + g * (w / 2 + (k % 2 ? 0.12 : 0.16)), y[0] + 0.02 + k * 0.22, k % 2 ? 0.12 : 0.2, 0.17, 0.045, C.b53); poly(t, F.f, q + g * (w / 2 + 0.16), y[1] - 0.14, [[-0.14, 0], [0.14, 0], [0.1, 0.5], [-0.1, 0.5]], 0.1, C.white, 0); } archBand(t, F, q, y[1] + 0.12, w + 0.06, 0.16, C.b53, 0.18, 0.06); }
    longBand(t, F, 0, F.len, 11.12, 11.3, 0.12, C.white); longBand(t, F, 0, F.len, 11.3, 11.56, 0.26, C.white); longBand(t, F, 0, F.len, 11.56, 11.78, 0.46, C.white); };
  // the stone dormer in steps: a tall light, blocks at the sides, a top like a little house
  const tower = (t: BuildingTools, F: FR, q: number) => { const s = S(t, F); s(q, 11.2, 1.5, 2.0, 0.44, C.black, -0.36); for (const g of [-1, 1]) { s(q + g * 0.7, 11.0, 0.24, 2.4, 0.62, C.white, -0.46); s(q + g * 0.7, 13.4, 0.18, 0.3, 0.4, C.white, -0.4); } s(q, 11.8, 1.1, 2.2, 0.56, C.white, -0.42); faceWindow(t, F, q, 11.92, 0.66, 1.5, 0.12, {frame: C.frame, dark: C.iron}); s(q, 13.9, 1.3, 0.16, 0.7, C.white, -0.46); s(q, 14.06, 0.8, 0.5, 0.5, C.white, -0.42); poly(t, F.f, q, 14.56, [[-0.5, 0], [0.5, 0], [0, 0.42]], 0.5, C.white, -0.42); drawHoistBeam(t, F, q, 13.7, {c: C.white, reach: 1.0, out: 0.24}); };
  const cap = (t: BuildingTools, F: FR, s0: number, s1: number) => { longBand(t, F, s0, s1, 4.2, 4.5, 0.18, C.white); longBand(t, F, s0, s1, 4.5, 4.66, 0.34, C.white); longBand(t, F, s0, s1, 4.66, 4.78, 0.46, C.white); };
  const f2 = front('s300a', line(kB, P(X[1], 0)), [[99, C.black]], [...tall([0.74, 2.1], 0.86), shopBay(0.62, 2.62, [0.8, 3.0], [3.2, 3.9])], (t, F) => { const s = S(t, F); face(t, F, [0.74, 2.1], 0.86); cap(t, F, 0, F.len); for (const q of [0.2, 2.76]) { for (const y of [0.9, 2.74]) s(q, y, 0.32, 0.26, 0.09, C.white); s(q, 4.0, 0.34, 0.7, 0.3, C.white); lump(t, F, q, 4.96, 0.15, 0.22, 0.2, C.white); } s(1.62, 0.66, 2.1, 0.14, 0.18, C.white); for (const g of [-1, 1]) s(1.62 + g * 1.05, 0.8, 0.1, 3.2, 0.08, C.white); s(1.62, 4.0, 2.1, 0.12, 0.1, C.white); longBand(t, F, 0, F.len, 0.03, 0.56, 0.08, C.hard); tower(t, F, 2.06); });
  const LS = line(c3, kA), q3 = [1.32, 3.9, 6.45], gd = at(1.05, 0.86, [0.16, 2.4], DOORD(1.8)), ga = at(1.05, 0.86, [2.8, 4.0], SASHD(1, 1)), gw = [2.5, 3.9].map(q => at(q, 1.0, [2.1, 4.0], SASHD(1, 2))), gc = [2.5, 3.9].map(q => at(q, 1.0, [0.5, 1.5], SASHD(2, 1)));
  const fs = front('s210a', LS, [[99, C.black]], [...tall(q3, 1.06), gd, ga, ...gw, ...gc, shopBay(4.98, 7.1, [0.8, 3.0], [3.2, 3.9])], (t, F) => { const s = S(t, F); face(t, F, q3, 1.06); cap(t, F, 4.6, F.len); doorLeaf(t, F, gd, C.shop, 0.045);
    for (const q of [0.36, 1.78, 3.2, 4.66]) poly(t, F.f, q, 4.06, [[-0.17, 0], [0.17, 0], [0.12, 0.42], [-0.12, 0.42]], 0.1, C.white, 0); for (const w of [ga, ...gw]) { archBand(t, F, w.s, 4.16, w.w + 0.1, 0.14, C.black, 0.24, 0.06); for (const g of [-1, 1]) s(w.s + g * (w.w / 2 + 0.02), w.y[0], 0.07, w.y[1] - w.y[0], 0.05, C.white); s(w.s, w.y[0] - 0.13, w.w + 0.2, 0.13, 0.14, C.white); } for (const [q, w] of [[0.3, 0.44], [1.75, 0.3], [3.2, 0.26], [4.62, 0.3]] as V2[]) s(q, 2.62, w, 0.16, 0.08, C.white);
    for (const q of [4.72, 7.33]) { s(q, 4.0, 0.34, 0.7, 0.3, C.white); lump(t, F, q, 4.96, 0.15, 0.22, 0.2, C.white); } s(6.04, 0.66, 2.2, 0.14, 0.18, C.white); awning(t, F, 4.9, 7.2, 4.14, 0.8, 1.2, C.wine); longBand(t, F, 0, 0.5, 0.03, 0.42, 0.08, C.hard); longBand(t, F, 4.6, F.len, 0.03, 0.56, 0.08, C.hard);
    tower(t, F, 3.9); for (const q of [1.3, 6.2]) dormer(t, F, q, 11.66, 1.42, 1.0, TRIM, {out: 0, deep: 1.6}); });
  // the cut-off corner itself: an arched door with small panes, a white bay with a balcony on it, and a brick gable in steps
  const M = 0.8, dk = {...at(M, 1.06, [0.16, 3.72], SASH(3, 6, {depth: 0.22, back: C.dark})), head: {spring: 3.19, segmental: true, sash: {c: C.frame, fan: 3}}}, bk = at(M, 0.86, [8.0, 9.9], SASH(2, 2));
  const fk = front('s255a', line(kA, kB), [[99, C.black]], [dk, bk, at(M, 1.3, [4.86, 7.62], {back: null, edge: 0, depth: 0.2})], (t, F) => { const s = S(t, F), e = F.len;
    cap(t, F, 0, e); archBand(t, F, M, 3.24, 1.24, 0.6, C.white, 0.1, 0.07); for (const q of [0.12, e - 0.12]) { for (const y of [0.9, 2.74]) s(q, y, 0.2, 0.26, 0.07, C.white); s(q, 3.72, 0.2, 0.5, 0.32, C.white); } longBand(t, F, 0, 0.2, 0.03, 0.56, 0.08, C.hard); longBand(t, F, e - 0.2, e, 0.03, 0.56, 0.08, C.hard);
    s(M, 4.78, 1.42, 2.92, 0.34, C.white); s(M, 4.78, 1.42, 0.68, 0.16, C.white, 0.34); s(M, 7.54, 1.42, 0.16, 0.16, C.white, 0.34); for (const g of [-1, 1]) s(M + g * 0.665, 5.46, 0.09, 2.08, 0.16, C.white, 0.34); s(M, 7.7, 1.56, 0.14, 0.62, C.white); s(M, 5.36, 1.5, 0.08, 0.56, C.white); for (const g of [-1, 1]) faceWindow(t, F, M + g * 0.31, 5.46, 0.46, 1.16, 0.34, {frame: C.frame, dark: 'glass'}); faceWindow(t, F, M, 6.76, 1.08, 0.62, 0.34, {frame: C.frame, dark: 'glass'});
    for (const q of [M - 0.72, M + 0.72]) for (const o of [0.14, 0.52]) s(q, 7.84, 0.05, 0.86, 0.05, C.white, o); for (let k = 0; k < 9; k++) s(M - 0.6 + k * 0.15, 7.84, 0.025, 0.82, 0.03, C.white, 0.53); s(M, 8.64, 1.5, 0.06, 0.06, C.white, 0.51); s(M, 7.9, 1.0, 0.2, 0.2, C.shop, 0.57);
    surround(t, F, M, 0.86, [8.0, 9.9], C.white); for (const g of [-1, 1]) for (let k = 0; k < 9; k++) s(M + g * 0.6, 8.02 + k * 0.21, k % 2 ? 0.1 : 0.17, 0.16, 0.045, C.b53);
    // yellow blocks in the arch over the balcony door, then the gable
    s(M, 10.14, 1.2, 0.72, 0.045, C.black); archBand(t, F, M, 10.16, 1.0, 0.46, C.black, 0.16, 0.08); for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) { const q = (k - 2) * 0.17 + (i % 2 ? 0.05 : -0.03), y = 10.18 + i * 0.11; if (Math.hypot(q / 0.46, (y - 10.14) / 0.46) < 1) s(M + q, y, 0.1, 0.07, 0.075, C.gilt); }
    longBand(t, F, 0, e, 11.12, 11.34, 0.12, C.white); s(M, 11.3, e, 2.3, 0.54, C.black, -0.42); s(M, 11.34, e, 0.12, 0.18, C.black, 0.08); s(M, 13.09, e, 0.51, 0.18, C.black, 0.08); for (const g of [-1, 1]) { s(M + g * (e / 4 + 0.195), 11.46, e / 2 - 0.39, 1.63, 0.18, C.black, 0.08); poly(t, F.f, M, 12.7, [[g * 0.39, 0], [g * 0.39, 0.39], [0, 0.39], ...[1, 2, 3].map((k): V2 => [g * 0.39 * Math.sin(k * Math.PI / 8), 0.39 * Math.cos(k * Math.PI / 8)])], 0.18, C.black, 0.08); } s(M, 13.6, e - 0.5, 0.5, 0.5, C.black, -0.42); s(M, 14.1, 0.62, 0.34, 0.5, C.black, -0.42);
    for (const g of [-1, 1]) { s(M + g * (e / 2 - 0.13), 13.6, 0.3, 0.12, 0.6, C.white, -0.47); s(M + g * 0.45, 14.1, 0.28, 0.12, 0.6, C.white, -0.47); s(M + g * 0.55, 12.62, 0.3, 0.16, 0.05, C.white, 0.26); } s(M, 14.44, 0.74, 0.14, 0.6, C.white, -0.47); s(M, 13.3, 0.16, 0.4, 0.07, C.white, 0.08);
    faceWindow(t, F, M, 11.46, 0.62, 1.1, 0.08, {frame: C.white, dark: 'glass'}); poly(t, F.f, M, 12.7, Array.from({length: 9}, (_, k): V2 => [0.39 * Math.cos(k * Math.PI / 8), 0.39 * Math.sin(k * Math.PI / 8)]), 0.05, C.white, 0.08); poly(t, F.f, M, 12.7, Array.from({length: 9}, (_, k): V2 => [0.3 * Math.cos(k * Math.PI / 8), 0.3 * Math.sin(k * Math.PI / 8)]), 0.1, 'glass', 0.08); s(M, 11.46, 0.06, 1.5, 0.12, C.white, 0.08); });

  // ---- 50: the cream shop front
  const w5 = grid([1.14, 2.82], 1.06, [[4.16, 5.72], [6.46, 7.92]], SASHD(2, 1)), d5 = at(1.74, 0.78, [0.24, 2.9], DOORD(2.2)), l5 = at(0.72, 0.8, [0.8, 2.8], SASHD(1, 1));
  const f5 = front('s300b', L(1), [[3.84, C.cream], [99, C.b51]], [...w5, d5, l5, shopBay(2.36, 3.72, [0.8, 2.84], [3.22, 3.62], 0.18)], (t, F) => { const s = S(t, F); trim(t, F, w5, C.b51); longBand(t, F, 0, F.len, 0.03, 0.4, 0.08, C.hard); for (const q of [0.12, 1.26, 2.24, F.len - 0.1]) s(q, 0.4, 0.14, 2.6, 0.1, C.cream); s(3.04, 0.62, 1.5, 0.14, 0.14, C.cream); s(0.7, 0.62, 0.96, 0.14, 0.14, C.cream); longBand(t, F, 0, F.len, 3.06, 3.7, 0.14, C.cream); longBand(t, F, 0, F.len, 3.7, 3.88, 0.34, C.cream); for (const q of [0.2, F.len - 0.2]) { lump(t, F, q, 3.4, 0.13, 0.17, 0.12, C.gilt, 0.14); lump(t, F, q, 3.62, 0.17, 0.07, 0.1, C.gilt, 0.14); } doorLeaf(t, F, d5, C.cream, 0.045);
    longBand(t, F, 0, F.len, 8.72, 8.86, 0.1, C.white); longBand(t, F, 0, F.len, 8.86, 9.26, 0.06, C.white); longBand(t, F, 0, F.len, 9.26, 9.46, 0.28, C.white); longBand(t, F, 0, F.len, 9.46, 9.7, 0.46, C.white); dormer(t, F, 2.0, 9.6, 1.42, 1.1, TRIM, {out: 0, deep: 1.7}); drawHoistBeam(t, F, 2.0, 10.95, {c: C.white, reach: 1.0, out: 0.06}); });

  // ---- 48: nine sashes under a high cornice
  const seg = (qs: number[], w: number, ys: V2[]): Win[] => grid(qs, w, ys, SASHD(1, 2)), rim = (t: BuildingTools, F: FR, wins: Win[], col: Col) => { for (const w of wins) { surround(t, F, w.s, w.w, w.y, C.white); archBand(t, F, w.s, w.y[1] + 0.1, w.w + 0.14, 0.1, col, 0.24, 0.06); } };
  const w8 = seg([0.84, 2.22, 3.6], 0.98, [[4.2, 5.74], [6.72, 8.26], [9.16, 10.7]]), d8 = at(3.86, 0.76, [0.24, 2.9], DOORD(2.2)), e8 = at(2.76, 0.78, [0.24, 2.9], DOORD(2.2));
  const f8 = front('s300c', L(2), [[99, C.black]], [...w8, d8, e8, shopBay(0.36, 2.1, [1.1, 3.0])], (t, F) => { const s = S(t, F); rim(t, F, w8, C.black); wallAnchors(t, F, [0.14, 1.53, 2.91, 4.4].flatMap(q => [[q, 5.9], [q, 8.4]] as V2[]), C.iron, 0.42); for (const g of [0.3, 2.16]) s(g, 1.02, 0.1, 2.1, 0.08, C.white); s(1.23, 0.94, 1.96, 0.14, 0.14, C.white); s(1.23, 0.4, 0.8, 0.36, 0.05, C.iron); awning(t, F, 0.2, 3.3, 3.5, 0.5, 0.8, C.band); longBand(t, F, 0.1, 3.4, 3.5, 3.72, 0.2, C.shop); doorLeaf(t, F, d8, C.shop, 0.045); doorLeaf(t, F, e8, C.shop, 0.045);
    longBand(t, F, 0, F.len, 11.1, 11.24, 0.12, C.white); longBand(t, F, 0, F.len, 11.24, 11.9, 0.06, C.white); longBand(t, F, 0, F.len, 11.9, 12.2, 0.22, C.white); longBand(t, F, 0, F.len, 12.2, 12.6, 0.4, C.white); longBand(t, F, 0, F.len, 12.6, 12.94, 0.6, C.white); drawHoistBeam(t, F, 2.2, 13.1, {c: C.iron, reach: 1.1, out: 0.06}); });

  // ---- 46: two cornices, the stoop beside the cellar
  const w6 = seg([0.96, 2.4], 1.0, [[4.94, 6.36], [7.04, 8.3]]), d6 = at(0.72, 0.8, [1.14, 3.1], DOORD(1.55)), c6 = at(1.86, 0.72, [0.16, 0.96], SASHD(1, 1));
  const f6 = front('s300d', L(3), [[4.62, C.white], [99, C.black]], [...w6, d6, c6, shopBay(1.36, 3.3, [1.15, 3.0])], (t, F) => { const s = S(t, F); rim(t, F, w6, C.black); wallAnchors(t, F, [0.16, 1.68, 3.36].map(q => [q, 6.5] as V2), C.iron, 0.42); for (const q of [0.14, 1.22, F.len - 0.1]) s(q, 0.03, 0.16, 4.0, 0.1, C.white); lightRow(t, F, 0.26, 1.12, 3.24, 3.96, 1, {frame: C.white, light: 'glass'}, 0.03); lightRow(t, F, 1.34, F.len - 0.2, 3.24, 3.96, 3, {frame: C.white, light: 'glass'}, 0.03); s(2.34, 1.04, 2.0, 0.14, 0.14, C.white); longBand(t, F, 0, F.len, 4.06, 4.4, 0.14, C.white); longBand(t, F, 0, F.len, 4.4, 4.64, 0.34, C.white); stoop(t, F, 0.72, 1.12, 1.0, 0, {stone: C.hard, rail: C.iron}, 0.8); doorLeaf(t, F, d6, C.shop, 0.045);
    longBand(t, F, 0, F.len, 8.72, 8.88, 0.14, C.white); longBand(t, F, 0, F.len, 8.88, 9.5, 0.06, C.white); for (const q of [0.98, 2.56]) s(q, 9.02, 1.2, 0.34, 0.05, C.white, 0.06); longBand(t, F, 0, F.len, 9.5, 9.68, 0.24, C.white); longBand(t, F, 0, F.len, 9.68, 9.84, 0.4, C.white); longBand(t, F, 0, F.len, 9.84, 10.2, 0.08, C.white); eaves(t, F, 10.2, 10.52, 0.5, C.white, 0); drawHoistBeam(t, F, 1.8, 10.66, {c: C.iron, reach: 1.1, out: 0.06}); });
  const N0 = L(0).N;
  raiseBoxes(b, raw, shell, [f2, fs, fk, f5, f8, f6], {wall: C.black, roof: C.slate, ledge: C.white, frame: C.frame, walls: [C.black, C.b51, C.black, C.black], roofs: [C.slate, C.tile, C.tile, C.tile]}, w => w.n[0] * N0[0] + w.n[1] * N0[1] > -0.9);
}
