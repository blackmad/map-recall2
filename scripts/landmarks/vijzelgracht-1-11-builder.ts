import type {BuildingTools} from './cultural-builders';
import {disc, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {front, line, windowKinds} from './canal-monument-row-kit';
import {bellGable, gableFace, scrollNeckGable, type V2} from './canal-gables';
import {archBand, at, doorLeaf, dormer, entablature, fan, lightRow, quayRow, shopBay, surround, wallAnchors, type RowSource} from './quay-row-kit';
import {behindGable, dormerBars, eaves, hipBoxes, lump, raiseBoxes, saddle, type HipBox} from './hip-block-kit';
import {stripedAwningOn} from './striped-awning-kit';
import source from './vijzelgracht-1-11-footprints.json';

/**
 * Vijzelgracht 1-11 (monument row Vijzelgracht, 2026-12-23): 26 m of the east side from the Prinsengracht on, with live shops on the
 * street floor (David's yes of 23 December 2026). Measured on rectified panoramas from the middle of the street
 * (b_20241203_1333_Track15, December 2024, 13.5 m off), the side wall on recording_2025-06-16. From the left:
 *  - 1: the corner pub in ochre wood under a red-brown bell gable with a white edge, its side wall with a stoop on the Prinsengracht;
 *  - 3: grey-brown brick, white cornice, a dormer with scrolls; 5: a light brown bell gable with an oval in its top; one orange awning;
 *  - 7: a step gable over three round-arched lights, a black-green shop front;
 *  - 9-11: a white plastered pair of neck gables of 1678, the year in four plaster shields.
 * Rear walls are inferred.
 */
const C = {h1: 'red', h3: 'bronze', h5: 'brick', h7: 'greyBrick', cream: 'sandstone', pub: 'ochre', awn1: 'pink', awn3: 'gold', shop: 'green', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), X = [0, 5.36, 9.42, 13.3, 19.72, 23.0, 26.3], TRIM = {trim: C.white, frame: C.frame, dark: C.dark};

export function buildVijzelgracht111(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [-2.7, -1.8], [-8.4, 23.9]), z: [number, number, number, number] = [0, 0, 0, 0];
  const boxes: HipBox[] = [
    {s: [X[0], X[1]], d: [0, -8.9], levels: behindGable(10.05, 13, X[1])}, {s: [X[1], X[2]], d: [0, -10.4], levels: saddle(12.3, 13.7, 3)}, {s: [X[2], X[3]], d: [0, -10.6], levels: behindGable(11.35, 13.2, X[3] - X[2])},
    {s: [X[3], X[4]], d: [0, -18.6], levels: behindGable(9.35, 14, X[4] - X[3])},
    {s: [X[4], X[5]], d: [0, -17.8], levels: behindGable(9.0, 11.2, X[5] - X[4])}, {s: [X[5], X[6]], d: [0, -17.8], levels: behindGable(9.0, 11.4, X[6] - X[5])},
  ];
  const L = (i: number) => line(P(X[i], 0), P(X[i + 1], 0)), S = (t: BuildingTools, F: FR) => (s: number, y: number, w: number, h: number, d: number, c: Col, out = 0) => slab(t, F.f, s, y, w, h, d, c, out);
  const grid = (cols: V2[], ys: V2[], o: (w: number) => Win['o']): Win[] => cols.flatMap(([s, w]) => ys.map(y => at(s, w, y, o(w))));
  const trim = (t: BuildingTools, F: FR, wins: Win[], brick: Col) => { for (const w of wins) { surround(t, F, w.s, w.w, w.y, C.white); fan(t, F, w.s, w.y[1] + 0.12, w.w + 0.1, brick, 0.26); } };
  const awning = (t: BuildingTools, F: FR, s0: number, s1: number, y: number, drop: number, proj: number, c: [Col, Col], stripe = 0.5, scallop = 0) => stripedAwningOn(t, F.f, {head: [[s0, 0.14], [s1, 0.14]], yHead: y, drop, proj, stripe, valance: 0.2, scallop, cheeks: true, colours: c});

  // ---- 1
  const w1 = [...grid([[1.2, 0.72], [2.62, 1.36], [4.16, 0.72]], [[8.32, 9.86]], w => SASH(w > 1 ? 4 : 2, 4)), ...grid([[1.6, 1.3], [3.62, 1.3]], [[5.5, 7.5]], () => SASH(4, 5))];
  const f1 = front('s300a', L(0), [[4.9, C.pub], [99, C.h1]], [...w1, shopBay(1.5, 5.06, [0.42, 2.9], [4.42, 4.7]), at(2.2, 1.36, [3.2, 4.2], SASHD(2, 1)), at(4.24, 1.5, [3.2, 4.2], SASHD(2, 1)), at(0.7, 0.8, [2.5, 4.2], SASHD(2, 3)), at(0.7, 0.86, [0.1, 2.3], DOORD())], (t, F) => {
    const s = S(t, F); trim(t, F, w1, C.h1); wallAnchors(t, F, [[0.62, 7.2], [2.6, 7.2], [4.86, 7.2], [1.88, 10.0], [3.4, 10.0]], C.iron, 0.6);
    for (const q of [0.16, 1.3, 3.22, F.len - 0.16]) { s(q, 0.04, 0.24, 4.3, 0.12, C.pub); s(q, 0.04, 0.32, 0.42, 0.18, C.pub); s(q, 4.14, 0.34, 0.24, 0.2, C.pub); } longBand(t, F, 1.4, F.len, 0.04, 0.4, 0.09, C.pub); longBand(t, F, 0, F.len, 2.98, 3.12, 0.13, C.pub); longBand(t, F, 0, F.len, 4.38, 4.72, 0.1, C.pub); longBand(t, F, 0, F.len, 4.72, 4.82, 0.26, C.pub); longBand(t, F, 0, F.len, 4.82, 4.94, 0.42, C.white);
    doorLeaf(t, F, at(0.7, 0.86, [0.1, 2.3], DOORD()), C.pub); awning(t, F, 1.3, 5.3, 2.98, 1.16, 1.5, [C.awn1, C.awn1]);
    bellGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: 2.62, neckHalf: 0.98, shoulderY: 10.5, clawTopY: 13.4, corniceY: 14.4, corniceH: 0.3, corniceHalf: 1.3, apexY: 15.42, thick: 0.45, crown: 'segment'}, {brick: C.h1, stone: C.white, frame: C.frame, footY: 10.05, feet: {kind: 'scroll', r: 0.26}, band: 0.17, lights: [{s: 2.62, w: 1.22, y: [10.95, 12.2], cols: 2, frame: C.shop, glass: C.shop, depth: 0.08, ring: {w: 0.12, c: C.white}}]});
    poly(t, F.f, 2.62, 14.74, Array.from({length: 11}, (_, k): V2 => [1.16 * Math.cos(k * Math.PI / 10), 0.5 * Math.sin(k * Math.PI / 10)]), 0.05, C.white, 0.05); drawHoistBeam(t, F, 2.7, 13.9, {c: C.white, reach: 1.1, out: 0.06}); for (const q of [2.36, 2.88]) lump(t, F, q, 11.55, 0.07, 0.14, 0.05, C.white, 0.02);
  });
  // its side wall on the Prinsengracht, from the back to the corner
  const wS = grid([[1.95, 1.0], [3.4, 1.0]], [[5.75, 7.2], [2.9, 4.7]], () => SASH(4, 4)), small = at(4.95, 0.56, [5.85, 7.15], SASH(2, 4)), dS = at(4.98, 0.86, [2.12, 4.7], DOORD(2.0));
  const side1 = front('n30a', line(P(0, -8.9), P(0, 0)), [[99, C.h1]], [...wS, small, dS, at(1.7, 0.9, [0.85, 1.6], SASHD(2, 1)), at(7.4, 1.1, [0.1, 2.6], DOORD()), at(7.4, 1.1, [2.9, 4.1], SASHD(2, 2)), at(8.42, 0.7, [0.6, 4.1], SASHD(1, 3))], (t, F) => {
    const s = S(t, F); trim(t, F, [...wS, small], C.h1); surround(t, F, 1.7, 0.9, [0.85, 1.6], C.white); doorLeaf(t, F, dS, C.shop); for (const g of [-1, 1]) s(4.98 + g * 0.49, 2.12, 0.1, 2.58, 0.06, C.white); s(4.98, 4.7, 1.08, 0.12, 0.06, C.white); fan(t, F, 4.98, 4.84, 1.0, C.h1);
    eaves(t, F, 9.42, 10.05, 0.4, C.white); wallAnchors(t, F, [[0.6, 7.5], [2.7, 7.5], [6.6, 7.5]], C.iron, 0.5);
    s(3.9, 0, 3.0, 2.1, 1.05, C.white); s(3.9, 2.1, 3.1, 0.12, 1.15, C.hard); s(3.2, 0.05, 0.7, 1.45, 0.05, C.dark, 1.05); for (let k = 1; k <= 8; k++) s(5.4 + 0.27 * (k - 0.5), 0, 0.27, 2.1 - k * 0.233, 1.02, C.hard); for (const q of [2.46, 5.34]) s(q, 2.2, 0.06, 0.95, 0.06, C.iron, 1.0); s(3.9, 3.1, 2.94, 0.06, 0.06, C.iron, 1.0);
    // the pub's wood turns the corner
    s(7.55, 0.02, 2.62, 0.5, 0.05, C.pub); for (const q of [6.36, 6.7, 8.04, F.len - 0.13]) { s(q, 0.04, 0.24, 4.34, 0.12, C.pub); s(q, 4.14, 0.32, 0.24, 0.18, C.pub); } s(7.6, 4.38, 2.66, 0.34, 0.1, C.pub); s(7.6, 4.72, 2.66, 0.1, 0.24, C.pub); s(7.6, 4.82, 2.66, 0.12, 0.38, C.white); s(7.4, 2.62, 1.1, 0.26, 0.09, C.pub); doorLeaf(t, F, at(7.4, 1.1, [0.1, 2.6], DOORD()), C.pub);
    s(7.1, 5.2, 0.62, 0.5, 0.07, C.white); lump(t, F, 7.1, 5.45, 0.22, 0.14, 0.05, C.hard, 0.07);
  });

  // ---- 3
  const w3 = grid([[1.12, 1.22], [2.92, 1.22]], [[4.06, 6.06], [6.8, 8.68], [9.36, 10.72]], () => SASHD(2, 2));
  // the photos have the name of 3-5 on the glass, nothing on the white beam above
  const f3 = front('s300b', L(1), [[3.85, C.white], [99, C.h3]], [...w3, shopBay(0.25, 3.82, [0.35, 2.3])], (t, F) => {
    const s = S(t, F); trim(t, F, w3, C.h3); for (const q of [0.12, F.len - 0.1]) s(q, 0.03, 0.2, 3.4, 0.09, C.shop); s(2.03, 0.03, 3.6, 0.3, 0.07, C.hard); longBand(t, F, 0, F.len, 3.55, 3.72, 0.1, C.white); longBand(t, F, 0, F.len, 3.72, 3.85, 0.24, C.white); awning(t, F, 0.16, F.len - 0.02, 3.5, 0.95, 1.35, [C.awn3, C.awn3]);
    entablature(t, F, [11.16, 11.92, 12.36], C.white, {proj: 0.5}); dormer(t, F, 2.1, 12.3, 1.15, 1.45, TRIM, {out: 0, deep: 2.2, round: true}); dormerBars(t, F, 2.1, 12.3, 1.15, 1.45, 0, 2, 2, C.white); for (const g of [-1, 1]) { lump(t, F, 2.1 + g * 0.76, 12.6, 0.24, 0.26, 0.16, C.white, -0.2); lump(t, F, 2.1 + g * 0.66, 13.15, 0.12, 0.4, 0.16, C.white, -0.2); }
    for (const q of [0.16, F.len - 0.16]) { s(q, 12.2, 0.28, 1.55, 0.7, C.h3, -1.3); s(q, 13.75, 0.38, 0.14, 0.8, C.hard, -1.35); }
  });

  // ---- 5
  const w5 = [...grid([[0.52, 0.62], [1.72, 1.12], [2.98, 0.72]], [[7.32, 8.98]], w => SASH(w > 1 ? 4 : 2, 5)), ...grid([[0.52, 0.62], [2.98, 0.72]], [[10.2, 11.14]], () => SASH(3, 3)), at(1.72, 1.12, [9.76, 11.14], SASH(4, 4)), ...grid([[0.86, 1.16], [2.66, 1.16]], [[4.42, 6.26]], () => SASH(4, 5))];
  const f5 = front('s300c', L(2), [[4.1, C.white], [99, C.h5]], [...w5, shopBay(0.2, 2.5, [0.35, 2.3]), at(3.1, 0.9, [0.1, 3.2], DOORD(2.2))], (t, F) => {
    const s = S(t, F); trim(t, F, w5, C.h5); wallAnchors(t, F, [[0.3, 11.5], [2.5, 6.6], [3.6, 11.5]], C.iron, 0.4); s(1.35, 0.03, 2.4, 0.3, 0.07, C.hard); for (const q of [0.1, 2.58, F.len - 0.12]) s(q, 0.03, 0.2, 3.4, 0.09, C.shop); doorLeaf(t, F, at(3.1, 0.9, [0.1, 3.2], DOORD(2.2)), C.h1);
    longBand(t, F, 0, F.len, 3.86, 4.0, 0.12, C.white); longBand(t, F, 0, F.len, 4.0, 4.12, 0.26, C.white); awning(t, F, 0.06, F.len - 0.25, 3.8, 1.15, 1.35, [C.awn3, C.awn3]);
    bellGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: 1.78, neckHalf: 0.76, shoulderY: 11.8, clawTopY: 13.3, corniceY: 14.02, corniceH: 0.2, corniceHalf: 0.98, apexY: 14.76, thick: 0.45, crown: 'segment'}, {brick: C.h5, stone: C.white, frame: C.frame, footY: 11.35, feet: {kind: 'scroll', r: 0.16}, band: 0.1, lights: [{s: 1.78, w: 0.64, y: [11.95, 12.86], cols: 2, rows: 1, frame: C.shop, depth: 0.08, ring: {w: 0.1, c: C.white}}]});
    for (let k = 0; k < 14; k++) { const a = k * Math.PI / 7; lump(t, F, 1.78 + 0.46 * Math.cos(a), 13.88 + 0.34 * Math.sin(a), 0.11, 0.05, 0.08, C.white, 0.05, a + Math.PI / 2); } lump(t, F, 1.78, 13.88, 0.4, 0.28, 0.05, C.h3, 0.05); drawHoistBeam(t, F, 1.78, 13.2, {c: C.white, reach: 1.0, out: 0.06});
  });

  // ---- 7
  const w7 = grid([[1.28, 1.24], [3.2, 1.24], [5.06, 1.24]], [[4.86, 7.86]], () => SASHD(1, 2)), a7 = 3.16;
  const f7 = front('s300d', L(3), [[4.4, C.shop], [99, C.h7]], [...w7, shopBay(1.45, 4.55, [0.4, 3.5], [3.9, 4.24]), at(0.94, 0.8, [0.1, 3.5], DOORD(2.1)), at(5.02, 0.7, [0.1, 3.5], DOORD(2.1))], (t, F) => {
    const s = S(t, F); trim(t, F, w7, C.h7); for (const w of w7) for (const g of [-1, 1]) s(w.s + g * 0.62, 4.86, 0.07, 3.0, 0.08, C.white, -0.06);
    for (const q of [0.22, F.len - 0.42]) s(q, 0.03, q < 1 ? 0.42 : 0.82, 3.6, 0.09, C.shop); s(3, 0.03, 3.2, 0.36, 0.08, C.shop); longBand(t, F, 0, F.len, 3.62, 3.8, 0.12, C.iron); longBand(t, F, 0, F.len, 4.28, 4.42, 0.2, C.iron); longBand(t, F, 0, F.len, 8.5, 8.66, 0.1, C.white); wallAnchors(t, F, [0.3, 2.24, 4.1, 5.96].map((q): V2 => [q, 8.02]), C.iron, 0.42);
    const st: V2[] = [[3.14, 11.98], [2.6, 12.42], [2.05, 12.92], [1.45, 13.4], [0.9, 13.9], [0.42, 14.36]], half: V2[] = []; st.forEach(([w, y], k) => { half.push([w, y]); if (st[k + 1]) half.push([st[k + 1][0], y]); });
    gableFace(t, F.f, [[a7 - 3.14, 9.35], [a7 + 3.14, 9.35], ...half.map(([w, y]): V2 => [a7 + w, y]), ...half.slice().reverse().map(([w, y]): V2 => [a7 - w, y])], 0.45, C.h7, 0.05, [
      {s: a7, w: 1.42, y: [9.42, 12.06], head: 'round', cols: 4, rows: 5, frame: C.frame, depth: 0.07, ring: {w: 0.1, c: C.white}}, ...[-1, 1].map(g => ({s: a7 + g * 1.4, w: 0.84, y: [9.42, 11.42] as V2, head: 'round' as const, cols: 2, rows: 4, frame: C.frame, depth: 0.07, ring: {w: 0.09, c: C.white}}))], C.white);
    st.forEach(([w, y], k) => { const w1 = st[k + 1]?.[0] ?? 0, m = k + 1 < st.length ? [-1, 1] : [0]; for (const g of m) s(a7 + g * (w + w1) / 2, y, (m.length > 1 ? w - w1 : 2 * w) + 0.08, 0.1, 0.6, C.h3, -0.47); });
    archBand(t, F, a7, 11.36, 2.3, 1.18, C.h7, 0.3, 0.05, 0.05); archBand(t, F, a7, 11.44, 2.7, 1.3, C.white, 0.08, 0.1, 0.05); for (const g of [-1, 1]) { const q = g < 0 ? [0, 1, 2, 3, 4, 5] : [3, 4, 5, 6, 7, 8]; const c = a7 + g * 1.4, pts = q.map((k): V2 => [c - 0.92 * Math.cos(k * Math.PI / 8), 11.0 + 0.96 * Math.sin(k * Math.PI / 8)]).filter(p => Math.abs(p[0] - a7) > 1.24); pts.slice(1).forEach((p, k) => { const o = pts[k], m: V2 = [(p[0] + o[0]) / 2, (p[1] + o[1]) / 2]; lump(t, F, m[0], m[1], Math.hypot(p[0] - o[0], p[1] - o[1]) / 2 + 0.05, 0.06, 0.1, C.white, 0.05, Math.atan2(p[1] - o[1], p[0] - o[0])); }); }
    longBand(t, F, 0, F.len, 9.2, 9.36, 0.16, C.white); for (const w of [0.3, F.len - 0.3]) for (const y of [10.0, 11.1]) s(w, y, 0.06, 0.42, 0.06, C.iron, 0.05); s(a7, 14.46, 0.05, 0.55, 0.05, C.iron, -0.2); for (const q of [0.7, -0.7]) lump(t, F, a7, 14.8, 0.2, 0.025, 0.05, C.iron, -0.2, q); lump(t, F, a7, 14.8, 0.2, 0.025, 0.04, C.iron, -0.2);
  });

  // ---- 9 and 11: a pair of 1678, the year in plaster shields
  const digit: Record<string, V2[][]> = {1: [[[0, -0.13], [0, 0.13]], [[-0.06, 0.07], [0, 0.13]]], 6: [[[0.06, 0.13], [-0.06, 0.03]], [[-0.06, 0.03], [-0.06, -0.12]], [[-0.06, -0.12], [0.06, -0.12]], [[0.06, -0.12], [0.06, 0]], [[0.06, 0], [-0.06, 0]]], 7: [[[-0.07, 0.13], [0.07, 0.13]], [[0.07, 0.13], [-0.02, -0.13]]], 8: [[[-0.06, 0.13], [0.06, 0.13]], [[0.06, 0.13], [0.06, -0.13]], [[0.06, -0.13], [-0.06, -0.13]], [[-0.06, -0.13], [-0.06, 0.13]], [[-0.06, 0], [0.06, 0]]]};
  const shield = (t: BuildingTools, F: FR, q: number, y: number, n: string) => { poly(t, F.f, q, y, [[-0.22, 0.24], [-0.24, -0.1], [-0.12, -0.28], [0.12, -0.28], [0.24, -0.1], [0.22, 0.24]], 0.07, C.white, 0); for (const g of [-1, 1]) lump(t, F, q + g * 0.22, y + 0.2, 0.08, 0.08, 0.11, C.white); for (const [p, r] of digit[n]) lump(t, F, q + (p[0] + r[0]) / 2, y + (p[1] + r[1]) / 2, Math.hypot(p[0] - r[0], p[1] - r[1]) / 2 + 0.02, 0.024, 0.04, C.iron, 0.07, Math.atan2(r[1] - p[1], r[0] - p[0])); };
  const half = (t: BuildingTools, F: FR, wins: Win[], axis: number, n: [string, string], mid: Win, w: number, up: number) => {
    for (const q of [...wins, mid]) { slab(t, F.f, q.s, q.y[1], q.w + 0.06, 0.08, 0.05, C.iron, 0); slab(t, F.f, q.s, q.y[0] - 0.1, q.w + 0.16, 0.1, 0.11, C.white, 0); }
    shield(t, F, 0.42, 7.62, n[0]); shield(t, F, F.len - 0.36, 7.62, n[1]); for (const q of [[0.3, 6.1], [F.len / 2 + 0.3, 6.2], [0.98, 8.5]] as V2[]) disc(t, F.f, q[0], q[1], 0.06, 0.06, C.iron, 0);
    scrollNeckGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis, neckHalf: w, shoulderY: 9.1, clawTopY: 10.7, corniceY: 11.22 + up, corniceH: 0.2, corniceHalf: w + 0.14, apexY: 11.9 + up, thick: 0.45, crown: 'segment'}, {brick: C.cream, stone: C.white, frame: C.frame, footY: 9.0, wings: 'garland', wingTop: 0.42, ledge: false, lights: [{s: axis, w: 0.62, y: [9.12, 9.8], cols: 2, rows: 2, frame: C.dark, depth: 0.08}]});
    // the carved wings at the neck's foot
    for (const g of [-1, 1]) { const e = g < 0 ? axis - w : F.len - axis - w, dir = g * Math.min(e, 1.0); for (const [u, y, r, h] of [[0.72, 9.24, 0.2, 0.18], [0.45, 9.46, 0.2, 0.24], [0.25, 9.8, 0.13, 0.3]]) lump(t, F, axis + g * w + dir * u, y, r, h, 0.3, C.white, -0.25, -g * 0.5); } lump(t, F, axis, 10.7, 0.3, 0.2, 0.06, C.white, 0.05); longBand(t, F, 0, F.len, 8.92, 9.02, 0.08, C.white);
  };
  const w9 = grid([[0.96, 1.06], [2.56, 1.06]], [[3.86, 5.8]], () => SASH(3, 5)), m9 = at(1.86, 1.06, [6.96, 8.2], SASH(4, 3));
  const f9 = front('s300e', L(4), [[99, C.cream]], [...w9, m9, shopBay(0.3, 1.1, [0.3, 2.4]), at(1.72, 0.76, [0.1, 2.0], DOORD()), shopBay(2.3, 3.1, [0.3, 2.4])], (t, F) => {
    const s = S(t, F); half(t, F, w9, 1.86, ['1', '6'], m9, 0.62, 0); longBand(t, F, 0, F.len, 3.05, 3.58, 0.12, C.white); s(0.72, 3.08, 0.26, 0.46, 0.05, C.awn1, 0.12); longBand(t, F, 0, F.len, 2.84, 3.05, 0.22, C.pub); longBand(t, F, 0, F.len, 3.58, 3.66, 0.26, C.white); awning(t, F, 0.25, F.len - 0.1, 2.82, 0.12, 0.6, [C.white, C.pub], 0.2, 0.08); for (const q of [0.12, 1.22, 2.2, F.len - 0.08]) s(q, 0.03, 0.14, 2.8, 0.07, C.shop); s(1.72, 2.08, 0.84, 0.62, 0.05, C.dark); doorLeaf(t, F, at(1.72, 0.76, [0.1, 2.0], DOORD()), C.white);
  });
  const w11 = grid([[0.9, 1.06], [2.46, 1.08]], [[4.14, 6.16]], () => SASH(3, 5)), m11 = at(1.72, 1.08, [7.2, 8.5], SASH(4, 3));
  const f11 = front('s300f', L(5), [[99, C.cream]], [...w11, m11, shopBay(0.35, 2.2, [0.36, 2.2], [3.32, 3.58]), at(2.62, 0.72, [0.1, 2.2], DOORD())], (t, F) => {
    const s = S(t, F); half(t, F, w11, 1.74, ['7', '8'], m11, 0.78, 0.1); s(1.72, 3.28, 3.0, 0.36, 0.1, C.shop); awning(t, F, 0.3, 3.18, 3.26, 0.14, 0.55, [C.white, C.pub], 0.2, 0.08); lightRow(t, F, 0.34, 3.06, 2.38, 2.94, 3, {frame: C.white, light: C.dark}, 0.02); for (const q of [0.12, 3.18]) s(q, 0.03, 0.2, 3.6, 0.07, C.white); s(2.24, 0.1, 0.08, 2.2, 0.07, C.white); s(1.28, 0.03, 1.9, 0.32, 0.06, C.hard); doorLeaf(t, F, at(2.62, 0.72, [0.1, 2.2], DOORD()), C.shop); longBand(t, F, 0, F.len, 3.7, 3.8, 0.1, C.white);
  });
  const N0 = L(0).N;
  raiseBoxes(b, raw, hipBoxes(P, boxes), [f1, side1, f3, f5, f7, f9, f11], {wall: C.h1, roof: C.slate, ledge: C.white, frame: C.frame, walls: [C.h1, C.h3, C.h5, C.h7, C.cream, C.cream]}, w => w.n[0] * N0[0] + w.n[1] * N0[1] > -0.9);
}
