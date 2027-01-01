import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {faceWindow, front, line, windowKinds} from './canal-monument-row-kit';
import {copingSection, gableFace, moulding, type V2} from './canal-gables';
import {archBand, at, doorLeaf, dormer, fan, ironRail, lightRow, quayRow, shopBay, surround, wallAnchors, type RowSource} from './quay-row-kit';
import {behindGable, dormerBars, eaves, hipBoxes, hippedPrism, joinShells, lump, raiseBoxes, type HipBox} from './hip-block-kit';
import {stripedAwningOn} from './striped-awning-kit';
import source from './nieuwe-spiegelstraat-37-45-footprints.json';

/**
 * Nieuwe Spiegelstraat 37-45 (monument row Nieuwe Spiegelstraat, 2026-12-23): 28 m of the east side up to the Kerkstraat, with live
 * shops on the street floor (David's yes of 23 December 2026). Measured on rectified panoramas from the middle of the street
 * (recording_2025-06-16_06-21-55, June 2025; b_20241211_0954_Track17, December 2024; TMX7316010203-002542 for 41-45, which stood in
 * scaffolding in 2025). From the left:
 *  - 37: brown brick, small-paned sashes, a white cornice, a wooden shop front with red awnings;
 *  - 39: a broad white bell-shaped gable of 1890, carved window cases, a three-part attic window with a round arch, black shop front;
 *  - 41: dark brick on a wine red shop floor, a white oriel with a balcony on it; its back house stands on the Kerkstraat;
 *  - 43-45: the corner house in blue-grey brick with white blocks, an oriel and a balcony on the chamfered corner, red awnings.
 * Rear walls are inferred.
 */
const C = {h37: 'bronze', h39: 'ochre', h41: 'greyBrick', h43: 'blue', wine: 'red', wood: 'gold', awn: 'pink', tile: 'copper', shop: 'green', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), X = [0, 7.8, 15.73, 22.42, 28.1], TRIM = {trim: C.white, frame: C.frame, dark: C.dark};

export function buildNieuweSpiegelstraat3745(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [-6.971, -10.009], [-20.871, 14.391]), {P: K} = quayRow({...raw, nativeRings: []}, [-12.071, 17.791], [-4.271, 19.491]), z: [number, number, number, number] = [0, 0, 0, 0];
  const row: HipBox[] = [
    {s: [X[0], X[1]], d: [0, -14.2], levels: [{y: 12.0, in: z}, {y: 13.4, in: [1.3, 0, 1.3, 0]}, {y: 13.7, in: [3.4, 0, 3.4, 0]}]}, {s: [X[1], X[2]], d: [0, -14.2], levels: behindGable(11.75, 14.9, X[2] - X[1])}, {s: [X[2], X[3]], d: [0, -8.6], levels: [{y: 11.45, in: z}, {y: 12.5, in: [1.4, 0.3, 1.4, 0.3]}]},
  ];
  const kerk: HipBox[] = [{s: [0, 4.3], d: [0, -5.4], levels: [{y: 12.1, in: z}, {y: 12.7, in: [1, 0.2, 1, 0.2]}]}, {s: [4.34, 7.98], d: [0, -5.0], levels: [{y: 4.7, in: z}, {y: 9.6, in: [0.6, 0.1, 0.6, 3.0]}]}];
  const c0 = P(X[3] + 0.02, 0), c1 = P(X[4], 0), c2 = P(29.1, -1.46), c3 = P(27.75, -6.1), c4 = P(X[3] + 0.02, -4.5);
  const shell = joinShells(hipBoxes(P, row), hippedPrism([c0, c1, c2, c3, c4], 11.4, 13.0, [1.2, 1.25, 1.2, 0, 0]), hipBoxes(K, kerk));
  const L = (i: number) => line(P(X[i], 0), P(X[i + 1], 0)), S = (t: BuildingTools, F: FR) => (s: number, y: number, w: number, h: number, d: number, c: Col, out = 0) => slab(t, F.f, s, y, w, h, d, c, out);
  const grid = (cols: number[], w: number, ys: V2[], o: Win['o']): Win[] => cols.flatMap(s => ys.map(y => at(s, w, y, o)));
  const awning = (t: BuildingTools, F: FR, s0: number, s1: number, y: number, drop: number, proj: number) => stripedAwningOn(t, F.f, {head: [[s0, 0.16], [s1, 0.16]], yHead: y, drop, proj, stripe: 0.5, valance: 0.16, scallop: 0, cheeks: true, colours: [C.awn, C.awn]});

  // ---- 37
  const w37 = grid([1.38, 3.82, 6.24], 1.24, [[4.76, 6.9], [8.02, 9.76]], SASHD(4, 3)), e37 = at(5.72, 0.74, [0.1, 2.56], DOORD(2.1)), r37 = at(7.1, 0.68, [0.24, 2.7], DOORD());
  const f37 = front('s300a', L(0), [[3.9, C.wood], [99, C.h37]], [...w37, e37, r37, shopBay(0.8, 3.0, [0.6, 2.54], [3.62, 3.86]), shopBay(3.42, 5.2, [0.6, 2.54])], (t, F) => {
    const s = S(t, F); for (const w of w37) { surround(t, F, w.s, w.w, w.y, C.white); fan(t, F, w.s, w.y[1] + 0.12, 1.44, C.h37, 0.24); } for (const y of [7.3, 10.0]) wallAnchors(t, F, [0.16, 2.6, 5.05, 7.62].map((q): [number, number] => [q, y]), C.iron, 0.5);
    longBand(t, F, 0, F.len, 0.03, 0.5, 0.08, C.hard); for (const [q, w] of [[0.16, 0.3], [0.7, 0.14], [3.2, 0.34], [5.28, 0.12], [6.24, 0.24], [7.62, 0.3]] as V2[]) s(q, 0.03, w, 3.5, 0.13, C.wood); longBand(t, F, 0, F.len, 2.58, 2.7, 0.13, C.wood); for (const [p, q, n] of [[0.8, 3.02, 3], [3.4, 6.1, 4]] as [number, number, number][]) lightRow(t, F, p, q, 2.74, 3.22, n, {frame: C.wood, light: 'glass'}, 0); longBand(t, F, 0, F.len, 3.28, 3.6, 0.16, C.awn); longBand(t, F, 0, F.len, 3.6, 3.88, 0.22, C.wood); longBand(t, F, 0, F.len, 3.88, 4.0, 0.34, C.white); doorLeaf(t, F, r37, C.wine);
    for (const [p, q] of [[0.3, 3.0], [3.3, 6.2]] as V2[]) awning(t, F, p, q, 3.5, 0.36, 0.42);
    longBand(t, F, 0, F.len, 10.4, 10.56, 0.1, C.white); longBand(t, F, 0, F.len, 10.56, 11.2, 0.06, C.white); longBand(t, F, 0, F.len, 11.2, 11.4, 0.2, C.white); longBand(t, F, 0, F.len, 11.4, 11.74, 0.34, C.white); longBand(t, F, 0, F.len, 11.74, 12.08, 0.56, C.white);
    dormer(t, F, 3.8, 11.98, 1.5, 1.24, TRIM, {out: 0, deep: 1.9}); drawHoistBeam(t, F, 3.8, 13.5, {c: C.white, reach: 1.2, out: 0.06}); s(4.0, 4.5, 0.04, 1.3, 0.05, C.iron, 0.1); s(4.0, 5.3, 0.04, 0.04, 0.9, C.iron, 0.06); s(4.0, 4.6, 0.06, 0.56, 0.8, C.shop, 0.24);
  });

  // ---- 39: the bell-shaped gable
  const a = 4.08, w39 = [a - 2.46, a, a + 2.46].flatMap(q => ([[4.84, 6.96], [8.18, 10.06]] as V2[]).map(y => at(q, 1.16, y, SASHD(1, 2)))), dl = at(0.84, 0.72, [0.3, 2.9], DOORD(2.3)), dm = at(4.42, 0.72, [0.3, 3.0], DOORD(2.4));
  const f39 = front('s300b', L(1), [[4.36, C.shop], [99, C.h39]], [...w39, dl, dm, shopBay(1.68, 3.86, [0.76, 3.1], [3.72, 4.0]), shopBay(5.12, 7.36, [0.76, 3.1])], (t, F) => {
    const s = S(t, F); for (const w of w39) {
      const up = w.y[0] > 8, mid = w.s === a, [y0, y1] = w.y; for (const g of [-1, 1]) { s(w.s + g * 0.76, y0, 0.28, y1 - y0 + 0.1, 0.12, C.white); s(w.s + g * 0.76, y1 - 0.24, 0.34, 0.3, 0.2, C.white); s(w.s + g * 0.76, y0 + 0.5, 0.34, 0.12, 0.17, C.white); } s(w.s, y0 - 0.16, 1.98, 0.16, 0.2, C.white); s(w.s, y1 + 0.06, 1.9, 0.22, 0.13, C.white); s(w.s, y1 + 0.28, mid ? 2.24 : 2.06, 0.12, 0.28, C.white); if (!up) s(w.s, 5.62 + 0.62, 1.16, 0.08, 0.08, C.white, -0.1);
      if (up && mid) { poly(t, F.f, a, y1 + 0.4, [[-1.12, 0], [1.12, 0], [1.12, 0.16], [0.6, 0.52], [0, 0.66], [-0.6, 0.52], [-1.12, 0.16]], 0.14, C.white, 0); archBand(t, F, a, y1 + 0.52, 2.24, 0.5, C.white, 0.12, 0.3); for (const q of [-0.5, 0, 0.5]) lump(t, F, a + q, y1 + 0.56 + (q ? 0 : 0.06), 0.2, 0.09, 0.07, C.white, 0.14); }
      else if (up) { poly(t, F.f, w.s, y1 + 0.4, [[-0.86, 0], [0.86, 0], [0.62, 0.22], [0.42, 0.6], [0.16, 0.78], [-0.16, 0.78], [-0.42, 0.6], [-0.62, 0.22]], 0.12, C.white, 0); lump(t, F, w.s, y1 + 0.82, 0.2, 0.22, 0.12, C.white, 0.12); for (const g of [-1, 1]) lump(t, F, w.s + g * 0.36, y1 + 0.6, 0.16, 0.13, 0.1, C.white, 0.12, g * 0.6); lump(t, F, w.s, y1 + 1.3, 0.12, 0.14, 0.12, C.white); }
      else if (mid) { s(w.s, y1 + 0.42, 2.0, 0.5, 0.1, C.white); for (let k = 0; k < 6; k++) s(w.s - 0.75 + k * 0.3, y1 + 0.52, 0.08, 0.26, 0.05, C.hard, 0.1); }
      else { poly(t, F.f, w.s, y1 + 0.4, [[-0.8, 0], [0.8, 0], [0.5, 0.24], [0.3, 0.46], [-0.3, 0.46], [-0.5, 0.24]], 0.12, C.white, 0); lump(t, F, w.s, y1 + 0.62, 0.3, 0.13, 0.09, C.white, 0.12); for (const g of [-1, 1]) { s(w.s + g * 0.84, y1 + 0.4, 0.12, 0.3, 0.12, C.white); lump(t, F, w.s + g * 0.84, y1 + 0.78, 0.08, 0.13, 0.1, C.white); } }
    }
    for (const y of [7.4, 10.6]) for (const q of [0.28, F.len - 0.28]) s(q, y, 0.16, 0.16, 0.1, C.iron);
    const half: V2[] = [[3.92, 11.9], [3.62, 12.0], [3.42, 12.5], [3.16, 13.2], [2.84, 13.9], [2.42, 14.55], [1.86, 15.1], [1.2, 15.45], [0.6, 15.62], [0, 15.68]], rim = [...half.map(([w, y]): V2 => [a + w, y]), ...half.slice(0, -1).reverse().map(([w, y]): V2 => [a - w, y])];
    gableFace(t, F.f, [[a - 3.92, 11.75], [a + 3.92, 11.75], ...rim], 0.45, C.h39, 0.05, [{s: a, w: 0.96, y: [11.9, 12.86], cols: 2, rows: 1, frame: C.frame, depth: 0.08}, ...[-1.24, 1.24].map(q => ({s: a + q, w: 0.78, y: [11.9, 12.7] as V2, cols: 2, rows: 1, frame: C.frame, depth: 0.08}))]);
    moulding(t, F.f, rim.slice(1, -1), copingSection(0.16, 0.16, 0.4), C.white); for (const g of [-1, 1]) s(a + g * 3.7, 11.86, 0.6, 0.14, 0.62, C.white, -0.42);
    s(a, 11.6, 3.7, 0.16, 0.22, C.white); for (const g of [-1, 1]) { s(a + g * 0.68, 11.76, 0.18, 1.2, 0.12, C.white, 0.05); s(a + g * 1.76, 11.76, 0.18, 1.1, 0.1, C.white, 0.05); s(a + g * 1.28, 12.78, 1.24, 0.16, 0.18, C.white, 0.05); } archBand(t, F, a, 12.96, 1.34, 0.62, C.white, 0.2, 0.16, 0.05); poly(t, F.f, a, 12.96, [[-0.56, 0], [0.56, 0], [0.4, 0.38], [0, 0.55], [-0.4, 0.38]], 0.045, C.dark, 0.05); for (const g of [-0.2, 0.2]) s(a + g, 12.96, 0.05, 0.44, 0.08, C.white, 0.05); drawHoistBeam(t, F, a, 14.6, {c: C.white, reach: 1.3, out: 0.06});
    // the black shop front between white piers
    for (const [q, w] of [[0.18, 0.3], [1.42, 0.24], [F.len - 0.2, 0.36]] as V2[]) { s(q, 0.03, w, 3.7, 0.16, C.white); lump(t, F, q, 3.5, 0.17, 0.2, 0.28, C.white); } s(4.4, 0.03, 5.8, 0.6, 0.1, C.shop); for (const q of [4.0, 4.88, 7.44]) s(q, 0.63, 0.12, 2.7, 0.08, C.shop); s(4.5, 3.14, 5.9, 0.3, 0.1, C.shop); longBand(t, F, 0, 1.3, 3.72, 4.16, 0.4, C.shop); longBand(t, F, 1.5, F.len, 3.66, 4.16, 0.4, C.shop); longBand(t, F, 0, F.len, 4.16, 4.28, 0.26, C.white); for (const d of [dl, dm]) doorLeaf(t, F, d, C.shop, 0.03, false);
  });

  // ---- 41: the oriel over the wine red shop floor
  const m = 3.36, w41 = grid([1.3, 5.4], 1.14, [[5.02, 6.86], [7.92, 9.68]], SASHD(1, 2)), bd = at(m, 1.04, [7.76, 9.68], SASHD(2, 1)), p1 = at(1.34, 0.86, [0.2, 2.84], DOORD(2.2)), p2 = at(5.46, 0.86, [0.2, 2.84], DOORD(2.2));
  const f41 = front('s300c', L(2), [[4.84, C.wine], [99, C.h41]], [...w41, bd, p1, p2, shopBay(1.98, 4.78, [0.86, 2.84], [3.88, 4.2])], (t, F) => {
    const s = S(t, F); for (const w of [...w41, bd]) surround(t, F, w.s, w.w, w.y, C.white);
    poly(t, F.f, m, 4.36, [[-0.6, 0], [0.6, 0], [1.02, 0.62], [-1.02, 0.62]], 0.6, C.wine, 0); s(m, 4.98, 1.56, 2.42, 0.72, C.white); for (const g of [-1, 1]) s(m + g * 0.88, 4.98, 0.3, 2.42, 0.42, C.white); s(m, 7.4, 2.2, 0.22, 0.84, C.white); faceWindow(t, F, m, 5.34, 1.3, 1.72, 0.72, {frame: C.frame, dark: C.dark}); s(m, 6.54, 1.32, 0.07, 0.08, C.white, 0.74); for (const g of [-1, 1]) s(m + g * 0.88, 5.34, 0.2, 1.72, 0.05, C.dark, 0.42);
    ironRail(t, F, m, 2.1, 7.62, 0.94, C.iron, 0.76); for (const g of [-1, 1]) { s(m + g * 1.04, 8.52, 0.05, 0.05, 0.78, C.iron); s(m + g * 1.04, 7.62, 0.05, 0.92, 0.05, C.iron, 0.4); }
    longBand(t, F, 0, F.len, 11.3, 11.5, 0.08, C.hard); longBand(t, F, 0, F.len, 4.78, 4.9, 0.1, C.wine); for (const [q, w] of [[0.4, 0.8], [F.len - 0.36, 0.72]] as V2[]) s(q, 0.03, w, 4.2, 0.1, C.wine); s(3.38, 0.03, 2.9, 0.74, 0.08, C.wine); for (const q of [1.86, 4.9]) s(q, 0.03, 0.12, 3.9, 0.09, C.wine); longBand(t, F, 0.8, 5.98, 2.88, 3.0, 0.09, C.wine); lightRow(t, F, 0.86, 5.94, 3.02, 3.76, 5, {frame: C.wine, light: 'glass'}, 0); for (const d of [p1, p2]) doorLeaf(t, F, d, C.wine);
    dormer(t, F, 3.3, 11.4, 2.7, 0.62, TRIM, {out: -0.5, deep: 1.2, flat: true, lights: 3}); drawHoistBeam(t, F, 3.4, 12.0, {c: C.white, reach: 1.3, out: 0.06}); s(F.len - 0.12, 11.4, 0.24, 0.66, 1.9, C.h41, -1.95);
  });

  // ---- 43-45: the corner house: three sides under one cornice
  const seg = (q: number, w: number, y: V2, c: number): Win => at(q, w, y, SASHD(c, 1), {head: {spring: y[1] - 0.12, segmental: true}} as Partial<Win>);
  const cornice = (t: BuildingTools, F: FR) => { longBand(t, F, 0, F.len, 10.98, 11.14, 0.12, C.white); longBand(t, F, 0, F.len, 11.14, 11.46, 0.34, C.white); longBand(t, F, 0, F.len, 0.03, 0.6, 0.07, C.h43); };
  const hood = (t: BuildingTools, F: FR, p: number, q: number) => { const c = (p + q) / 2, w = q - p; s0(t, F)(c, 2.96, w + 0.1, 0.24, 0.16, C.white); poly(t, F.f, c, 3.2, [[-w / 2, 0], [w / 2, 0], [w * 0.36, 0.3], [0, 0.44], [-w * 0.36, 0.3]], 0.05, C.dark, 0); archBand(t, F, c, 3.24, w, 0.42, C.white, 0.09, 0.09); for (const e of [-0.22, 0, 0.22]) s0(t, F)(c + e * w, 3.2, 0.05, 0.4, 0.08, C.white); };
  const s0 = S, block = (t: BuildingTools, F: FR, q: number, y: number, w = 0.26) => slab(t, F.f, q, y, w, 0.2, 0.09, C.white, 0);
  const cl = [1.0, 2.78, 4.52], w43 = cl.flatMap(q => [seg(q, 1.16, [4.98, 6.96], 1), at(q, 1.16, [8.16, 10.0], SASHD(1, 1))]), t1 = at(0.68, 0.6, [0.16, 2.66], DOORD()), t2 = at(1.42, 0.6, [0.16, 2.66], DOORD());
  const f43 = front('s300d', line(c0, c1), [[99, C.h43]], [...w43, t1, t2, shopBay(2.4, 4.96, [1.0, 2.92], [4.22, 4.42], 0.07)], (t, F) => {
    const s = S(t, F); cornice(t, F); for (const q of cl) for (const [y, yh] of [[4.98, 6.96], [8.16, 10.0]] as V2[]) { for (const g of [-1, 1]) s(q + g * 0.62, y, 0.1, yh - y - 0.1, 0.05, C.white); s(q, y - 0.13, 1.4, 0.13, 0.12, C.shop); s(q, 4.98 + (y > 8 ? 4.6 : 1.42), 1.16, 0.07, 0.07, C.white, -0.1); for (const e of [-0.2, 0.2]) s(q + e, 4.98 + (y > 8 ? 4.6 : 1.42), 0.04, 0.46, 0.05, C.white, -0.1); archBand(t, F, q, yh + 0.06, 1.36, 0.28, y > 8 ? C.h43 : C.white, 0.14, 0.12); poly(t, F.f, q, yh, [[-0.6, 0], [0.6, 0], [0.4, 0.2], [0, 0.3], [-0.4, 0.2]], 0.06, C.white, 0); for (const g of [-1, 1]) { block(t, F, q + g * 0.76, yh - 0.02); block(t, F, q + g * 0.76, y - 0.16); } }
    for (const q of [1.89, 3.65]) { s(q, 9.0, 0.2, 1.7, 0.1, C.white); lump(t, F, q, 9.0, 0.17, 0.2, 0.2, C.white); } block(t, F, 0.14, 10.0); block(t, F, F.len - 0.14, 10.0);
    // the twin doors in their arch, the shop window under its fanlight
    for (const d of [t1, t2]) doorLeaf(t, F, d, C.shop, 0.03, false); poly(t, F.f, 1.05, 2.74, [[-0.78, 0], [0.78, 0], [0.72, 0.5], [0.4, 0.92], [0, 1.06], [-0.4, 0.92], [-0.72, 0.5]], 0.07, C.white, 0); archBand(t, F, 1.05, 3.16, 1.72, 0.78, C.white, 0.12, 0.13); s(1.05, 2.68, 1.6, 0.09, 0.12, C.white); for (const g of [-1, 1]) block(t, F, 1.05 + g * 0.9, 3.0, 0.24); s(3.68, 0.86, 2.7, 0.12, 0.14, C.white); for (const g of [-1, 1]) s(3.68 + g * 1.33, 0.98, 0.1, 1.98, 0.08, C.white); hood(t, F, 2.4, 4.96); awning(t, F, 2.2, 5.16, 4.12, 0.9, 1.0); for (const q of [2.06, 5.36]) s(q, 3.3, 0.22, 0.8, 0.12, C.white);
    dormer(t, F, 2.72, 11.36, 1.42, 1.42, TRIM, {out: 0, deep: 1.9, flat: true}); dormerBars(t, F, 2.72, 11.36, 1.42, 1.42, 0, 2, 2, C.white); drawHoistBeam(t, F, 2.72, 12.95, {c: C.white, reach: 1.0, out: 0.06});
  });
  const LC = line(c1, c2), mc = LC.L / 2, dc = at(mc, 0.84, [0.24, 2.66], DOORD(2.2)), uc = at(mc, 0.9, [8.44, 10.2], SASH(2, 2));
  const fc = front('s240a', LC, [[99, C.h43]], [dc, uc], (t, F) => {
    const s = S(t, F); cornice(t, F); surround(t, F, mc, 0.9, uc.y, C.white); doorLeaf(t, F, dc, C.white); for (const g of [-1, 1]) { s(mc + g * 0.47, 0.24, 0.1, 2.5, 0.07, C.white); s(mc + g * 0.76, 3.3, 0.18, 0.8, 0.12, C.white); } s(mc, 2.68, 1.04, 0.2, 0.1, C.white); poly(t, F.f, mc, 2.9, [[-0.5, 0], [0.5, 0], [0.46, 0.4], [0.24, 0.72], [0, 0.8], [-0.24, 0.72], [-0.46, 0.4]], 0.05, C.dark, 0); archBand(t, F, mc, 3.2, 1.08, 0.54, C.white, 0.09, 0.09); s(mc, 0.03, 1.1, 0.2, 0.3, C.hard);
    // the white oriel and the balcony on it
    s(mc, 4.24, 1.62, 1.1, 0.34, C.white); s(mc, 5.34, 1.62, 1.52, 0.3, C.white); s(mc, 6.86, 1.62, 1.04, 0.34, C.white); for (const y of [4.24, 5.26, 6.94, 7.86]) s(mc, y, 1.74, 0.1, 0.42, C.white); faceWindow(t, F, mc, 5.42, 1.3, 1.4, 0.3, {frame: C.frame, dark: C.dark}); s(mc, 5.46, 0.12, 1.32, 0.14, C.white, 0.28);
    ironRail(t, F, mc, 1.66, 7.98, 1.0, C.iron, 0.34); for (let k = 0; k < 5; k++) lump(t, F, mc - 0.64 + k * 0.32, 8.42, 0.1, 0.18, 0.04, C.iron, 0.36); s(mc, 10.44, 1.6, 0.34, 0.12, C.white); awning(t, F, 0.14, F.len - 0.14, 4.1, 0.86, 0.9);
  });
  const LS = line(c2, c3), gs: [number, number][] = [[0.62, 0.56], [1.72, 1.1], [2.8, 0.56], [4.0, 0.68]], wS = gs.flatMap(([q, w]) => ([[4.92, 6.94], [8.1, 10.06]] as V2[]).map(y => at(q, w, y, SASHD(w > 1 ? 2 : 1, 1)))), dk = at(3.94, 0.8, [0.2, 2.74], DOORD(2.3));
  const fs = front('s200a', LS, [[99, C.h43]], [...wS, dk, shopBay(0.44, 2.96, [1.0, 2.92], [4.22, 4.42], 0.07)], (t, F) => {
    const s = S(t, F); cornice(t, F); for (const w of wS) { for (const g of [-1, 1]) s(w.s + g * (w.w / 2 + 0.04), w.y[0], 0.08, w.y[1] - w.y[0], 0.05, C.white); s(w.s, w.y[1], w.w + 0.16, 0.08, 0.05, C.white); s(w.s, w.y[0] + 1.44, w.w, 0.07, 0.07, C.white, -0.1); for (const e of w.w > 1 ? [-0.3, 0, 0.3] : [0]) s(w.s + e, w.y[0] + 1.44, 0.04, 0.5, 0.05, C.white, -0.1); }
    for (const y of [4.76, 7.94]) { s(1.7, y, 3.0, 0.13, 0.13, C.shop); s(4.0, y, 0.96, 0.13, 0.13, C.shop); for (const q of [0.1, 3.36, 4.62]) block(t, F, q, y - 0.02, 0.2); } s(3.36, 4.9, 0.24, 6.1, 0.08, C.h43); s(1.7, 0.86, 2.7, 0.12, 0.14, C.white); for (const q of [0.36, 3.04]) s(q, 0.98, 0.1, 1.98, 0.08, C.white); hood(t, F, 0.44, 2.96); awning(t, F, 0.2, 3.14, 4.12, 0.9, 1.0);
    doorLeaf(t, F, dk, C.shop, 0.03, false); poly(t, F.f, 3.94, 2.86, [[-0.44, 0], [0.44, 0], [0.4, 0.6], [0.2, 0.9], [-0.2, 0.9], [-0.4, 0.6]], 0.05, C.dark, 0); archBand(t, F, 3.94, 3.4, 1.0, 0.44, C.white, 0.09, 0.09); for (const g of [-1, 1]) block(t, F, 3.94 + g * 0.62, 3.2, 0.24);
    dormer(t, F, 1.8, 11.36, 1.42, 1.36, TRIM, {out: 0, deep: 1.9, flat: true}); dormerBars(t, F, 1.8, 11.36, 1.42, 1.36, 0, 2, 2, C.white);
  });

  // ---- the back house of 41 on the Kerkstraat, and the low shop beside it
  const wk = grid([1.34, 3.02], 1.14, [[5.2, 7.12], [8.36, 10.16]], SASHD(1, 2)), kd = [0.92, 1.56, 2.2, 2.84, 3.48].slice(0, 4).map(q => at(q + 0.28, 0.54, [0.36, 3.36], DOORD(2.5)));
  const fk = front('s210a', line(K(0, 0), K(4.3, 0)), [[5.0, C.wine], [99, C.h41]], [...wk, ...kd], (t, F) => {
    const s = S(t, F); for (const w of wk) { surround(t, F, w.s, w.w, w.y, C.white); s(w.s, w.y[0] + 0.3, w.w, 0.04, 0.05, C.iron, 0.02); } for (const d of kd) { s(d.s, 0.36, 0.54, 0.86, 0.05, C.wine, -0.1); s(d.s, 2.5, 0.54, 0.1, 0.05, C.wine, -0.1); } for (let k = 0; k < 5; k++) s(0.88 + k * 0.64, 0.3, 0.1, 3.1, 0.09, C.wine); archBand(t, F, 2.16, 3.5, 2.7, 0.3, C.wine, 0.12, 0.1); s(2.16, 0.03, 2.8, 0.26, 0.2, C.hard); longBand(t, F, 0, F.len, 4.9, 5.0, 0.07, C.wine); longBand(t, F, 0, F.len, 11.98, 12.14, 0.07, C.hard); s(2.3, 12.16, 1.6, 0.72, 0.9, C.white, -1.3); for (const g of [-1, 1]) s(2.3 + g * 0.36, 12.36, 0.56, 0.3, 0.05, C.dark, -0.4); s(2.3, 12.88, 1.8, 0.08, 1.06, C.white, -1.38); drawHoistBeam(t, F, 2.3, 12.5, {c: C.white, reach: 1.1, out: 0.06});
  });
  const kw = at(2.42, 1.9, [1.3, 3.2], SASHD(2, 1)), kq = at(0.8, 0.76, [0.36, 2.9], DOORD(2.2)), fl = front('s210b', line(K(4.34, 0), K(7.98, 0)), [[99, C.white]], [kw, kq], (t, F) => { const s = S(t, F); doorLeaf(t, F, kq, C.wine); s(2.42, 1.16, 2.1, 0.12, 0.14, C.white); lightRow(t, F, 0.44, 3.3, 3.34, 3.84, 6, {frame: C.white, light: 'glass'}, 0.03); longBand(t, F, 0, F.len, 3.96, 4.4, 0.1, C.shop); eaves(t, F, 4.4, 4.72, 0.3, C.white); s(0.8, 0.03, 1.1, 0.3, 0.7, C.hard); });
  const N0 = L(0).N;
  raiseBoxes(b, raw, shell, [f37, f39, f41, f43, fc, fs, fk, fl], {wall: C.h37, roof: C.slate, ledge: C.white, frame: C.frame, walls: [C.h37, C.h39, C.h41, C.h43, C.h41, C.h41], roofs: [C.slate, C.tile, C.slate, C.tile, C.slate, C.slate]}, w => w.n[0] * N0[0] + w.n[1] * N0[1] > -0.9);
}
