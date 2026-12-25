import type {BuildingTools} from './cultural-builders';
import {disc, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {faceWindow, front, line, windowKinds} from './canal-monument-row-kit';
import type {V2} from './canal-gables';
import {archBand, at, doorLeaf, dormer, quayRow, ribbon, shopBay, surround, wallAnchors, type RowSource} from './quay-row-kit';
import {dormerBars, eaves, hipBoxes, lump, raiseBoxes, saddle, type HipBox} from './hip-block-kit';
import {stripedAwningOn} from './striped-awning-kit';
import source from './vijzelgracht-27-35-footprints.json';

/**
 * Vijzelgracht 27-35 (monument row Vijzelgracht, 2026-12-23): 41 m of the east side up to the Fokke Simonszstraat, with live shops on the
 * street floor (David's yes of 23 December 2026). Measured on rectified panoramas from the middle of the street
 * (b_20241203_1333_Track15, December 2024, 13.5 m off), the side wall on recording_2025-07-14. From the left:
 *  - 27: yellow brick round a stone bay two floors high under wavy hoods, small panes in every top light, the wine shop in orange wood;
 *  - 29: orange-red brick with three small-paned windows a floor in a sunk panel, a steep tiled roof between brick gables;
 *  - 31: a low white front on a grey stone floor with one wide arch, a dormer with a pediment;
 *  - 33: orange-brown brick between quoins, four segment-headed sashes a floor, a tall dormer on orange tiles;
 *  - 35: two floors under a hipped roof of orange tiles, its side wall painted black.
 * Rear walls are inferred.
 */
const C = {h27: 'ochre', h29: 'red', carved: 'sandstone', h33: 'brick', h35: 'pink', black: 'bronze', wood: 'gold', grey: 'greyBrick', tile: 'copper', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), X = [0, 8.2, 16.49, 24.55, 32.68, 40.97], TRIM = {trim: C.white, frame: C.frame, dark: C.dark};

export function buildVijzelgracht2735(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [-0.27, -4.231], [-9.158, 35.766]), z: [number, number, number, number] = [0, 0, 0, 0];
  const boxes: HipBox[] = [
    {s: [X[0], X[1]], d: [0, -20.4], levels: [{y: 13.6, in: z}, {y: 14.7, in: [1.2, 0, 1.2, 0]}]}, {s: [X[1], X[2]], d: [0, -19.5], levels: saddle(12.95, 15.7, 3.4)}, {s: [X[2], X[3]], d: [0, -11.4], levels: saddle(8.3, 11.2, 4)},
    {s: [X[3], X[4]], d: [0, -12.6], levels: [{y: 12.85, in: z}, {y: 14.0, in: [1.2, 0, 1.2, 0]}, {y: 14.4, in: [4, 0, 4, 0]}]}, {s: [X[4], X[5]], d: [0, -11.6], levels: [{y: 7.75, in: z}, {y: 10.2, in: [3.2, 2.9, 3.2, 0]}]},
  ];
  const L = (i: number) => line(P(X[i], 0), P(X[i + 1], 0)), S = (t: BuildingTools, F: FR) => (s: number, y: number, w: number, h: number, d: number, c: Col, out = 0) => slab(t, F.f, s, y, w, h, d, c, out);
  const grid = (cols: number[], w: number, ys: V2[], o: Win['o']): Win[] => cols.flatMap(s => ys.map(y => at(s, w, y, o)));
  const awning = (t: BuildingTools, F: FR, s0: number, s1: number, y: number, drop: number, proj: number) => stripedAwningOn(t, F.f, {head: [[s0, 0.16], [s1, 0.16]], yHead: y, drop, proj, stripe: 0.5, valance: 0.2, scallop: 0, cheeks: true, colours: [C.black, C.black]});
  /** small panes in a window's top, from `y` to its head */
  const panes = (t: BuildingTools, F: FR, c: number, w: number, y: number, top: number, n: number, m: number, out = -0.11) => { slab(t, F.f, c, y - 0.05, w, 0.1, 0.07, C.frame, out); for (let k = 1; k < n; k++) slab(t, F.f, c - w / 2 + k * w / n, y, 0.035, top - y, 0.05, C.dark, out); for (let k = 1; k < m; k++) slab(t, F.f, c, y + (top - y) * k / m, w, 0.035, 0.05, C.dark, out); };

  // ---- 27
  const a = 4.02, w27 = grid([1.52, 6.6], 1.16, [[5.68, 8.04], [9.34, 11.68]], SASHD(1, 1));
  const f27 = front('s300a', L(0), [[4.5, C.wood], [99, C.h27]], [...w27, shopBay(2.2, 3.36, [0.5, 2.5], [2.76, 3.1], 0.2), at(a, 1.2, [0.14, 2.5], DOORD()), shopBay(4.7, 5.94, [0.5, 2.5])], (t, F) => {
    const s = S(t, F); for (const w of w27) { panes(t, F, w.s, w.w, w.y[1] - 0.86, w.y[1], 6, 3); s(w.s, w.y[0], 0.09, 1.45, 0.07, C.frame, -0.12); ribbon(t, F, Array.from({length: 9}, (_, k): V2 => [w.s - 0.78 + k * 0.195, w.y[1] + 0.24 + 0.24 * Math.sin(k * Math.PI / 8)]), 0.13, 0.14, C.carved); poly(t, F.f, w.s, w.y[1], [[-0.62, 0], [0.62, 0], [0.62, 0.26], [0.3, 0.4], [-0.3, 0.4], [-0.62, 0.26]], 0.04, C.h27, 0); s(w.s, w.y[0] - 0.13, 1.5, 0.13, 0.13, C.carved); for (const g of [-1, 1]) s(w.s + g * 0.64, w.y[0], 0.09, w.y[1] - w.y[0], 0.05, C.carved); }
    longBand(t, F, 0, F.len, 5.24, 5.5, 0.08, C.carved); longBand(t, F, 0, F.len, 9.14, 9.22, 0.08, C.carved); for (const g of [0.36, F.len - 0.36]) { for (const y of [5.02, 8.8]) { s(g, y, 0.62, 0.52, 0.1, C.carved); for (const q of [-0.7, 0.7]) lump(t, F, g, y + 0.26, 0.28, 0.05, 0.05, C.h27, 0.1, q); } }
    // the stone bay
    s(a, 5.2, 2.72, 8.0, 0.34, C.carved); for (const g of [-1, 1]) { s(a + g * 1.24, 5.2, 0.26, 7.9, 0.44, C.carved); s(a + g * 1.24, 9.0, 0.36, 0.3, 0.5, C.carved); s(a + g * 1.24, 13.0, 0.36, 0.3, 0.5, C.carved); }
    for (const [y0, y1] of [[5.86, 8.6], [9.74, 12.48]] as V2[]) { for (const [q, w] of [[-0.76, 0.5], [0, 0.78], [0.76, 0.5]] as V2[]) { faceWindow(t, F, a + q, y0, w, y1 - y0 - 0.16, 0.34, {frame: C.frame, dark: C.dark}); const tr = y1 - 1.0; s(a + q, tr, w, 0.07, 0.14, C.frame, 0.34); for (let k = 1; k < 4; k++) s(a + q - w / 2 + k * w / 4, tr, 0.03, y1 - tr - 0.1, 0.13, C.hard, 0.34); for (const h of [0.33, 0.66]) s(a + q, tr + h * 0.9, w, 0.03, 0.13, C.hard, 0.34); }
      const hood = (h: number): V2[] => Array.from({length: 13}, (_, k): V2 => { const u = (k - 6) / 6; return [a + u * 1.5, y1 + 0.42 + h * (1 + Math.cos(u * Math.PI)) / 2]; }); ribbon(t, F, hood(0.44), 0.15, 0.6, C.carved, 0); disc(t, F.f, a, y1 + 0.44, 0.22, 0.06, C.h27, 0.34); for (let k = 0; k < 6; k++) lump(t, F, a + 0.13 * Math.cos(k * Math.PI / 3), y1 + 0.44 + 0.13 * Math.sin(k * Math.PI / 3), 0.05, 0.05, 0.05, C.carved, 0.4); s(a, y0 - 0.14, 2.5, 0.13, 0.52, C.carved); }
    s(a, 4.96, 2.9, 0.26, 0.56, C.black); for (const g of [-1.2, -0.4, 0.4, 1.2]) s(a + g, 4.6, 0.12, 0.4, 0.4, C.black); longBand(t, F, 0.92, F.len - 0.92, 4.5, 4.98, 0.2, C.black);
    // the shallow arcade under the eaves and the strip of small lights in the roof
    for (const c of [0.96, 1.4, 1.84, 2.28, 5.78, 6.22, 6.66, 7.1]) { s(c, 12.8, 0.2, 0.4, 0.05, C.dark); lump(t, F, c, 13.2, 0.1, 0.1, 0.05, C.dark); } longBand(t, F, 0, F.len, 12.62, 12.72, 0.08, C.carved); longBand(t, F, 0, F.len, 13.34, 13.6, 0.3, C.carved); for (const g of [0.3, F.len - 0.3]) { s(g, 13.0, 0.3, 0.6, 0.62, C.carved); lump(t, F, g, 13.5, 0.2, 0.26, 0.76, C.black); }
    s(F.len / 2, 13.6, 6.9, 0.8, 1.3, C.white, -1.45); s(F.len / 2, 14.4, 7.2, 0.14, 1.5, C.slate, -1.5); [1.5, 2.35, 3.2, 4.1, 5.0, 5.85, 6.7].forEach((c, k) => { const w = k === 3 ? 0.98 : 0.66; s(c, 13.76, w, 0.44, 0.05, C.dark, -0.15); for (let q = 1; q < 5; q++) s(c - w / 2 + q * w / 5, 13.76, 0.035, 0.44, 0.05, C.white, -0.13); s(c, 13.96, w, 0.035, 0.05, C.white, -0.13); }); for (const g of [0.17, F.len - 0.17]) s(g, 13.6, 0.24, 1.5, 3.4, C.h27, -3.6);
    // stone piers and the wooden shop front
    for (const g of [0.46, F.len - 0.46]) { s(g, 0.02, 0.92, 1.5, 0.16, C.hard); s(g, 1.52, 0.92, 3.4, 0.14, C.carved); s(g, 4.4, 1.0, 0.24, 0.26, C.carved); s(g, 3.9, 0.06, 0.06, 0.6, C.iron, 0.14); s(g, 3.42, 0.24, 0.42, 0.24, C.iron, 0.5); }
    for (const q of [1.28, 6.88]) { s(q, 0.14, 0.62, 4.2, 0.05, C.dark); s(q, 2.5, 0.62, 0.1, 0.1, C.wood); } for (const [q, w] of [[2.12, 0.16], [3.38, 0.12], [4.66, 0.12], [6.02, 0.16]] as V2[]) s(q, 0.04, w, 4.3, 0.2, C.wood); s(4.06, 0.04, 4.0, 0.42, 0.16, C.wood); s(4.06, 2.56, 4.0, 0.12, 0.2, C.wood); s(4.06, 2.68, 3.8, 1.0, 0.06, C.dark); s(4.06, 3.7, 4.1, 0.1, 0.24, C.wood); s(4.06, 3.8, 3.9, 0.52, 0.06, C.dark); for (let k = 0; k < 16; k++) s(2.28 + k * 0.238, 3.8, 0.06, 0.52, 0.14, C.wood); s(4.06, 4.32, 4.24, 0.14, 0.34, C.wood); for (const [q, w] of [[2.75, 0.24], [4.06, 0.3], [5.35, 0.24]] as V2[]) lump(t, F, q, 3.42, w, 0.2, 0.05, C.white, 0.06); doorLeaf(t, F, at(a, 1.2, [0.14, 2.5], DOORD()), C.wood);
  });

  // ---- 29
  const c29 = [1.98, 4.1, 6.16], w29 = grid(c29, 1.32, [[4.9, 6.54], [8.32, 10.1]], SASH(5, 5));
  const f29 = front('s300b', L(1), [[4.62, C.white], [99, C.h29]], [...w29, at(0.98, 1.16, [0.14, 3.58], DOORD(2.46)), shopBay(1.92, 3.76, [0.4, 3.5], [3.86, 4.2]), at(4.72, 1.7, [0.14, 3.5], DOORD(2.5)), shopBay(5.76, 7.7, [0.4, 3.5])], (t, F) => {
    const s = S(t, F); for (const w of w29) { surround(t, F, w.s, w.w, w.y, C.white); s(w.s, w.y[0] + (w.y[1] - w.y[0]) * 0.6, w.w, 0.09, 0.07, C.white, -0.1); }
    // the raised frame round the sunk panel, piers between the windows
    s(4.08, 10.62, 6.5, 0.2, 0.12, C.h29); s(4.08, 10.82, 6.6, 0.06, 0.16, C.hard); for (const q of [0.94, 7.22]) s(q, 4.7, 0.2, 5.94, 0.12, C.h29); for (const q of [3.04, 5.13]) { s(q, 4.7, 0.36, 5.8, 0.09, C.h29); s(q, 10.3, 0.46, 0.26, 0.16, C.h29); } for (const c of c29) { s(c, 7.06, 1.3, 0.92, 0.05, C.h29); poly(t, F.f, c, 7.44, [[-0.1, 0.08], [0, -0.02], [0.1, 0.08], [0, 0.18]], 0.06, C.white, 0.05); }
    for (const y of [6.8, 10.1]) for (const q of [0.46, 7.7]) s(q, y, 0.12, 0.22, 0.07, C.iron); longBand(t, F, 0, F.len, 11.76, 11.94, 0.13, C.h29); longBand(t, F, 0, F.len, 11.94, 12.0, 0.18, C.hard); for (const q of [0.3, 2.9, 5.0, 7.7]) s(q, 12.62, 0.42, 0.2, 0.24, C.h29); longBand(t, F, 0, F.len, 12.82, 12.98, 0.36, C.slate);
    for (const g of [0.14, F.len - 0.14]) { for (let k = 0; k < 7; k++) s(g, 12.7 + k * 0.4, 0.26, 0.72, 0.62, C.h29, -0.55 - k * 0.5); }
    dormer(t, F, 3.98, 12.95, 1.5, 0.92, TRIM, {out: 0, deep: 1.9, flat: true}); dormerBars(t, F, 3.98, 12.95, 1.5, 0.92, 0, 5, 2, C.white); s(4.06, 14.1, 0.1, 0.9, 0.1, C.hard, -0.5);
    longBand(t, F, 0, F.len, 4.52, 4.66, 0.3, C.white); longBand(t, F, 0, F.len, 3.6, 3.72, 0.1, C.hard); for (const [q, w] of [[0.2, 0.36], [1.7, 0.2], [8.0, 0.5]] as V2[]) { s(q, 0.03, w, 3.58, 0.08, C.white); s(q, 0.03, w + 0.04, 0.5, 0.12, C.hard); } for (const q of [1.86, 3.8, 5.66, 7.74]) s(q, 0.05, 0.13, 3.5, 0.1, C.wood); s(4.8, 3.48, 6.0, 0.12, 0.12, C.wood); for (const q of [2.84, 6.74]) s(q, 0.05, 1.86, 0.35, 0.08, C.wood); s(4.72, 2.56, 1.8, 0.1, 0.1, C.wood); doorLeaf(t, F, at(0.98, 1.16, [0.14, 3.58], DOORD(2.46)), C.wood); doorLeaf(t, F, at(4.72, 1.7, [0.14, 3.5], DOORD(2.5)), C.wood);
  });

  // ---- 31
  const w31 = grid([1.62, 4.14, 6.5], 1.34, [[4.86, 6.64]], SASH(4, 4)), ar = 3.62;
  const f31 = front('s300c', L(2), [[4.4, C.grey], [99, C.white]], [...w31, shopBay(0.92, 2.82, [0.5, 2.5]), at(3.6, 1.36, [0.12, 2.42], SASH(2, 1)), shopBay(4.38, 6.34, [0.5, 2.5], [3.94, 4.24], 0.14), at(7.45, 0.74, [0.14, 2.55], DOORD()), at(7.45, 0.7, [2.94, 3.76], SASHD(1, 1), {head: {spring: 3.42}} as Partial<Win>)], (t, F) => {
    const s = S(t, F); for (const w of w31) { s(w.s, w.y[1], 1.6, 0.12, 0.1, C.hard); s(w.s, w.y[0] - 0.12, 1.6, 0.12, 0.12, C.hard); s(w.s, 5.98, 1.34, 0.08, 0.07, C.white, -0.1); } for (const y of [7.4]) for (const q of [0.7, 2.9, 5.3, 7.4]) s(q, y, 0.05, 0.4, 0.05, C.hard); eaves(t, F, 7.86, 8.36, 0.4, C.white);
    // the wide arch: its lights over the shop, white bars, the stone ring
    const arc = Array.from({length: 17}, (_, k): V2 => { const g = k * Math.PI / 16; return [2.88 * Math.cos(g), 2.62 + 1.0 * Math.sin(g)]; }); poly(t, F.f, ar, 0, arc, 0.05, C.dark, 0); for (const q of [2.82, 4.4]) s(q, 0.1, 0.13, q < 3 ? 3.4 : 3.38, 0.1, C.white); s(ar, 2.5, 5.72, 0.13, 0.12, C.white); for (const q of [0.84, 6.4]) s(q, 0.1, 0.1, 2.5, 0.1, C.white); archBand(t, F, ar, 2.62, 6.0, 1.1, C.grey, 0.34, 0.12); archBand(t, F, ar, 2.62, 6.5, 1.32, C.white, 0.09, 0.16); for (const q of [0.36, 6.86]) { s(q, 0.03, 0.44, 2.62, 0.1, C.grey); s(q, 0.03, 0.5, 0.5, 0.15, C.hard); } for (const q of [1.86, 5.36]) s(q, 0.05, 1.96, 0.44, 0.08, C.hard); disc(t, F.f, 0.9, 3.84, 0.12, 0.05, C.dark, 0); disc(t, F.f, 6.5, 3.84, 0.12, 0.05, C.dark, 0);
    longBand(t, F, 0, F.len, 4.36, 4.5, 0.14, C.grey); s(7.45, 2.66, 1.1, 0.12, 0.24, C.grey); s(7.45, 2.78, 0.9, 0.1, 0.12, C.grey); for (const g of [-1, 1]) s(7.45 + g * 0.45, 0.05, 0.14, 2.6, 0.1, C.grey); doorLeaf(t, F, at(7.45, 0.74, [0.14, 2.55], DOORD()), C.white);
    dormer(t, F, 4.14, 8.34, 1.7, 1.75, TRIM, {out: 0, deep: 2.6}); dormerBars(t, F, 4.14, 8.34, 1.7, 1.75, 0, 4, 3, C.white); for (const q of [1.4, 6.65]) { s(q, 8.95, 0.92, 0.95, 0.16, C.hard, -1.35); s(q, 9.05, 0.74, 0.75, 0.1, C.iron, -1.24); }
  });

  // ---- 33
  const c33 = [1.62, 3.24, 4.86, 6.48], w33: Win[] = c33.flatMap(q => ([[4.96, 7.36], [8.4, 10.68]] as V2[]).map(y => at(q, 1.1, y, SASHD(1, 2), {head: {spring: y[1] - 0.14, segmental: true}} as Partial<Win>)));
  const f33 = front('s300d', L(3), [[4.0, C.black], [99, C.h33]], [...w33, shopBay(1.9, 7.5, [0.5, 2.9], [4.02, 4.26]), at(0.92, 0.9, [0.12, 3.6], DOORD(2.5))], (t, F) => {
    const s = S(t, F); for (const w of w33) { for (const g of [-1, 1]) s(w.s + g * 0.6, w.y[0], 0.1, w.y[1] - w.y[0] - 0.12, 0.05, C.white); ribbon(t, F, Array.from({length: 7}, (_, k): V2 => [w.s - 0.62 + k * 0.207, w.y[1] - 0.1 + 0.16 * Math.sin(k * Math.PI / 6)]), 0.1, 0.05, C.white); ribbon(t, F, Array.from({length: 7}, (_, k): V2 => [w.s - 0.7 + k * 0.233, w.y[1] + 0.14 + 0.18 * Math.sin(k * Math.PI / 6)]), 0.28, 0.05, C.h35); s(w.s, w.y[0] - 0.12, 1.36, 0.12, 0.14, C.hard); }
    for (const y of [7.75, 10.95]) for (const q of [0.68, 2.43, 4.05, 5.67, 7.3]) { s(q, y - 0.12, 0.05, 0.36, 0.06, C.iron); lump(t, F, q, y + 0.06, 0.11, 0.05, 0.05, C.iron); } for (const g of [0.24, F.len - 0.24]) for (let k = 0; k < 16; k++) s(g, 4.5 + k * 0.45, 0.46, 0.38, 0.1, k % 2 ? C.h33 : C.h35);
    longBand(t, F, 0, F.len, 4.36, 4.48, 0.3, C.black); s(4.7, 0.04, 5.7, 0.46, 0.08, C.black); for (const q of [0.24, 1.6, 1.82, 7.6, F.len - 0.2]) s(q, 0.03, 0.22, 3.95, 0.11, C.black); s(0.92, 3.0, 0.7, 0.44, 0.06, C.white); awning(t, F, 1.55, 7.6, 3.86, 1.6, 1.7);
    longBand(t, F, 0, F.len, 11.4, 11.5, 0.12, C.white); longBand(t, F, 0, F.len, 11.5, 12.1, 0.07, C.white); for (const q of [2.1, 3.9, 5.6]) s(q, 11.86, 0.08, 0.2, 0.05, C.hard, 0.07); for (let k = 0; k < 34; k++) s(0.2 + k * (F.len - 0.4) / 33, 12.14, 0.13, 0.17, 0.26, C.white); longBand(t, F, 0, F.len, 12.31, 12.5, 0.4, C.white); longBand(t, F, 0, F.len, 12.5, 12.88, 0.58, C.white);
    dormer(t, F, 4.08, 12.85, 1.6, 2.2, TRIM, {out: 0, deep: 3}); dormerBars(t, F, 4.08, 12.85, 1.6, 2.2, 0, 2, 1, C.white); slab(t, F.f, 4.08, 12.95, 0.12, 2.0, 0.13, C.white, 0); drawHoistBeam(t, F, 4.2, 15.1, {c: C.white, reach: 1.1, out: 0.06}); s(0.56, 12.9, 0.4, 1.3, 0.5, C.h35, -1.7);
  });

  // ---- 35 and its black side wall
  const w35 = grid([1.66, 4.14, 6.52], 1.3, [[4.9, 6.86]], SASHD(1, 1));
  const f35 = front('s300e', L(4), [[4.05, C.black], [99, C.h35]], [...w35, shopBay(0.5, 2.9, [0.5, 2.9], [4.06, 4.28]), at(4.1, 1.6, [0.12, 2.9], DOORD(2.4)), shopBay(5.3, 7.7, [0.5, 2.9])], (t, F) => {
    const s = S(t, F); for (const w of w35) { surround(t, F, w.s, w.w, w.y, C.white); s(w.s, 6.28, 1.3, 0.08, 0.06, C.dark, -0.11); } eaves(t, F, 7.2, 7.8, 0.6, C.white, 0.3); longBand(t, F, 0, F.len, 4.3, 4.44, 0.28, C.black); for (const q of [0.3, 3.08, 5.12, F.len - 0.36]) s(q, 0.03, 0.3, 3.95, 0.1, C.black); for (const q of [1.7, 6.5]) s(q, 0.03, 2.5, 0.46, 0.08, C.black); awning(t, F, 0.1, F.len - 0.35, 3.9, 0.9, 1.8);
    dormer(t, F, 4.14, 7.9, 1.3, 1.85, TRIM, {out: 0, deep: 2.4, flat: true}); drawHoistBeam(t, F, 4.1, 9.9, {c: C.white, reach: 0.9, out: 0.06}); s(0.9, 8.5, 0.6, 3.2, 0.7, C.h35, -4.4);
  });
  const w5 = [...grid([7.2, 9.55], 1.2, [[5.1, 6.9], [2.25, 3.85]], SASHD(2, 2)), at(4.75, 0.68, [5.42, 6.5], SASHD(2, 2))], d5 = [at(6.0, 0.9, [0.24, 2.7], DOORD(2.25)), at(7.75, 0.9, [0.08, 1.6], DOORD())];
  const side = front('s30a', line(P(X[5], 0), P(X[5], -11.6)), [[99, C.black]], [...w5, ...d5, shopBay(0.62, 3.7, [0.7, 3.6])], (t, F) => {
    const s = S(t, F); for (const w of w5) surround(t, F, w.s, w.w, w.y, C.white); for (const d of d5) doorLeaf(t, F, d, C.black); eaves(t, F, 7.2, 7.8, 0.6, C.white, 0.3); for (const q of [0.3, 3.95]) s(q, 0.03, 0.34, 3.9, 0.09, C.black); s(2.1, 3.68, 4.1, 0.4, 0.12, C.black); for (const q of [1.62, 2.66]) s(q, 2.6, 0.07, 1.0, 0.08, C.iron, -0.1); s(2.16, 2.6, 3.0, 0.07, 0.08, C.iron, -0.1); s(5.3, 0.3, 0.09, 6.9, 0.1, C.hard);
    dormer(t, F, 7.2, 7.9, 1.1, 1.5, TRIM, {out: 0, deep: 2, flat: true}); wallAnchors(t, F, [[2.0, 6.5], [6.0, 4.4], [8.4, 4.4]], C.iron, 0.4);
  });
  const N0 = L(0).N;
  raiseBoxes(b, raw, hipBoxes(P, boxes), [f27, f29, f31, f33, f35, side], {wall: C.h27, roof: C.slate, ledge: C.white, frame: C.frame, walls: [C.h27, C.h29, C.white, C.h33, C.h35], roofs: [C.slate, C.slate, C.slate, C.tile, C.tile]}, w => w.n[0] * N0[0] + w.n[1] * N0[1] > -0.9);
}
