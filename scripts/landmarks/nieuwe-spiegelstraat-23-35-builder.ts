import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {front, line, windowKinds} from './canal-monument-row-kit';
import {gableFace, type V2} from './canal-gables';
import {archBand, at, doorLeaf, dormer, fan, lightRow, quayRow, shopBay, stoop, surround, wallAnchors, type RowSource} from './quay-row-kit';
import {behindGable, dormerBars, eaves, hipBoxes, lump, raiseBoxes, type HipBox} from './hip-block-kit';
import {stripedAwningOn} from './striped-awning-kit';
import source from './nieuwe-spiegelstraat-23-35-footprints.json';

/**
 * Nieuwe Spiegelstraat 23-35 (monument row Nieuwe Spiegelstraat, 2026-12-23): 40 m of the east side between the Herengracht and the
 * Keizersgracht, with live shops on the street floor (David's yes of 23 December 2026). Measured on rectified panoramas from the middle
 * of the street (recording_2025-06-16_06-21-55, June 2025, and b_20241211_0954_Track17, December 2024, 5 m off). From the left:
 *  - 23: black painted front, the middle window in a white case with a balcony and a curved pediment, a deep white cornice, a big dormer;
 *  - 25-27: a broad white front over two shops, brackets under the eaves, a stoop between the shops, two dormers with hoist beams;
 *  - 29: a step gable with corbelled arches and white bands over a dark granite gallery front;
 *  - 31: an oak shop front with stained glass over an iron lattice, a high white cornice;
 *  - 33-35: orange-brown brick with blue glazed bands, a cream cornice on brackets, two hoist dormers, a grey stone shop front.
 * Rear walls are inferred.
 */
const C = {h23: 'greyBrick', h25: 'ochre', h29: 'brick', h31: 'bronze', h33: 'red', blue: 'blue', oak: 'gold', gilt: 'sandstone', shop: 'green', grey: 'pink', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), X = [0, 8.42, 17.84, 24.2, 30.5, 40.05], TRIM = {trim: C.white, frame: C.frame, dark: C.dark};

export function buildNieuweSpiegelstraat2335(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [-3.2, -8.6], [-22.5, 26.5]), z: [number, number, number, number] = [0, 0, 0, 0];
  const mansard = (e: number, up = 1.6): HipBox['levels'] => [{y: e, in: z}, {y: e + up, in: [1.1, 0, 1.1, 0]}, {y: e + up + 0.5, in: [3.6, 0, 3.6, 0]}];
  const boxes: HipBox[] = [
    {s: [X[0], X[1]], d: [0, -10.2], levels: mansard(13.4)}, {s: [X[1], X[2]], d: [0, -9.2], levels: mansard(11.1, 1.4)}, {s: [X[2], X[3]], d: [0, -11.4], levels: behindGable(9.95, 13.2, X[3] - X[2])},
    {s: [X[3], X[4]], d: [0, -14.5], levels: mansard(13.45, 0.9)}, {s: [X[4], X[5]], d: [0, -17], levels: mansard(13.5)},
  ];
  const L = (i: number) => line(P(X[i], 0), P(X[i + 1], 0)), S = (t: BuildingTools, F: FR) => (s: number, y: number, w: number, h: number, d: number, c: Col, out = 0) => slab(t, F.f, s, y, w, h, d, c, out);
  const grid = (cols: number[], w: number, ys: V2[], o: Win['o']): Win[] => cols.flatMap(s => ys.map(y => at(s, w, y, o)));
  const bracket = (t: BuildingTools, F: FR, q: number, y0: number, y1: number, w = 0.2, d = 0.42) => { slab(t, F.f, q, y0, w, y1 - y0, 0.16, C.white, 0); slab(t, F.f, q, (y0 + y1) / 2, w, (y1 - y0) / 2, d, C.white, 0); lump(t, F, q, y0 + 0.12, w / 2 + 0.02, 0.14, 0.22, C.white); };
  const anchor = (t: BuildingTools, F: FR, q: number, y: number) => { slab(t, F.f, q, y - 0.2, 0.05, 0.42, 0.06, C.iron, 0); lump(t, F, q, y + 0.1, 0.13, 0.05, 0.05, C.iron); lump(t, F, q, y - 0.02, 0.09, 0.04, 0.05, C.iron); };
  const lantern = (t: BuildingTools, F: FR, q: number, y: number) => { slab(t, F.f, q, y - 0.5, 0.05, 0.5, 0.06, C.iron, 0); slab(t, F.f, q, y - 0.08, 0.05, 0.05, 0.4, C.iron, 0); slab(t, F.f, q, y, 0.26, 0.4, 0.26, C.dark, 0.28); slab(t, F.f, q, y + 0.4, 0.34, 0.08, 0.34, C.iron, 0.24); slab(t, F.f, q, y + 0.48, 0.16, 0.12, 0.16, C.iron, 0.33); };

  // ---- 23: the black house
  const w23 = [...grid([1.06, 6.78], 1.42, [[5.0, 7.36], [8.5, 10.72]], SASH(2, 2)), at(3.94, 1.42, [8.5, 10.72], SASH(2, 2)), at(3.94, 1.3, [4.95, 7.64], SASH(2, 2))], door23 = at(3.94, 1.3, [0.34, 3.74], DOORD(2.3));
  const f23 = front('s300a', L(0), [[4.1, C.h23], [99, C.h23]], [...w23, door23, shopBay(0.2, 2.5, [0.86, 3.8], [3.94, 4.2]), shopBay(5.4, 7.8, [0.86, 3.8])], (t, F) => {
    const s = S(t, F); for (const w of w23.slice(0, 5)) { surround(t, F, w.s, w.w, w.y, C.white); fan(t, F, w.s, w.y[1] + 0.12, 1.6, C.h23, 0.24); } for (const y of [4.62, 8.12]) longBand(t, F, 0, F.len, y, y + 0.12, 0.07, C.h23);
    // the middle window's white case: pilasters, a curved pediment, a balcony on consoles
    for (const g of [-1, 1]) { s(3.94 + g * 0.86, 4.9, 0.34, 2.8, 0.14, C.white); s(3.94 + g * 0.86, 7.5, 0.44, 0.24, 0.24, C.white); } s(3.94, 7.72, 2.3, 0.16, 0.18, C.white); s(3.94, 7.88, 2.6, 0.12, 0.36, C.white); poly(t, F.f, 3.94, 8.0, [[-1.24, 0], [1.24, 0], [0.86, 0.26], [0.42, 0.4], [0, 0.45], [-0.42, 0.4], [-0.86, 0.26]], 0.34, C.white, 0); poly(t, F.f, 3.94, 8.05, [[-0.86, 0], [0.86, 0], [0.4, 0.22], [0, 0.27], [-0.4, 0.22]], 0.05, C.hard, 0.34);
    s(3.94, 4.4, 2.5, 0.2, 0.62, C.white); s(3.94, 4.6, 2.3, 0.1, 0.56, C.white); for (const g of [-1, 1]) { s(3.94 + g * 1.05, 4.7, 0.18, 0.68, 0.18, C.white, 0.36); s(3.94 + g * 0.92, 2.9, 0.26, 1.5, 0.2, C.white); s(3.94 + g * 0.92, 3.7, 0.26, 0.7, 0.4, C.white); lump(t, F, 3.94 + g * 0.92, 3.5, 0.14, 0.24, 0.3, C.white); s(3.94 + g * 0.92, 0.1, 0.26, 2.8, 0.14, C.white); } s(3.94, 5.3, 2.2, 0.1, 0.2, C.white, 0.35); for (let k = 0; k < 9; k++) lump(t, F, 3.94 - 0.8 + k * 0.2, 5.0, 0.065, 0.3, 0.1, C.white, 0.4);
    // the shop floor
    longBand(t, F, 0, F.len, 0, 0.6, 0.08, C.hard); for (const [m, w] of [[1.35, 2.3], [6.6, 2.4]] as V2[]) { for (const g of [-1, 1]) s(m + g * (w / 2 + 0.06), 0.72, 0.12, 3.1, 0.08, C.white); s(m, 0.74, w + 0.3, 0.12, 0.16, C.white); s(m, 2.58, w, 0.07, 0.05, C.white); s(m, 3.8, w + 0.24, 0.1, 0.08, C.white); }
    longBand(t, F, 0, 2.7, 3.92, 4.22, 0.1, C.white); longBand(t, F, 5.2, F.len, 3.92, 4.22, 0.1, C.white); longBand(t, F, 0, 2.7, 4.22, 4.32, 0.24, C.white); longBand(t, F, 5.2, F.len, 4.22, 4.32, 0.24, C.white); for (const q of [0.5, 2.3, 5.7, 7.5]) { s(q, 4.36, 0.04, 0.05, 0.3, C.iron, 0); lump(t, F, q, 4.3, 0.13, 0.09, 0.14, C.iron, 0.26); }
    stoop(t, F, 3.94, 0.32, 1.5, 0, {stone: C.hard}, 0.5); doorLeaf(t, F, door23, C.white);
    longBand(t, F, 0, F.len, 11.28, 11.46, 0.2, C.white); longBand(t, F, 0, F.len, 11.46, 12.1, 0.07, C.white); longBand(t, F, 0, F.len, 12.1, 12.26, 0.18, C.white); for (let k = 0; k < 40; k++) s(0.14 + k * 0.209, 12.28, 0.1, 0.3, 0.16, C.white); for (const q of [0.26, 2.32, 2.96, 5.0, 5.64, 8.1]) bracket(t, F, q, 12.0, 12.94, 0.22, 0.44); longBand(t, F, 0, F.len, 12.64, 12.98, 0.2, C.white); longBand(t, F, 0, F.len, 12.98, 13.2, 0.56, C.white); longBand(t, F, 0, F.len, 13.2, 13.46, 0.7, C.white);
    dormer(t, F, 4.0, 13.36, 2.5, 1.62, TRIM, {out: 0, deep: 2.2, round: true, lights: 2}); drawHoistBeam(t, F, 4.0, 15.35, {c: C.white, reach: 0.9, out: 0.06});
  });

  // ---- 25-27: the white double shop
  const w25 = [...grid([1.44, 3.44, 5.94, 7.98], 1.12, [[4.95, 6.72], [7.66, 8.98]], SASHD(2, 2))], door25 = at(5.24, 0.86, [1.02, 3.66], DOORD(2.2));
  const f25 = front('s300b', L(1), [[99, C.h25]], [...w25, door25, shopBay(1.2, 3.66, [1.2, 3.66], [3.86, 4.16], 0.16), shopBay(6.36, 8.6, [1.16, 3.66], [3.86, 4.16], 0.16), at(2.1, 1.7, [0.3, 0.88], SASHD(4, 1))], (t, F) => {
    const s = S(t, F); for (const w of w25) { surround(t, F, w.s, w.w, w.y, C.white); s(w.s, w.y[1] + 0.12, 1.5, 0.12, 0.16, C.white); } for (const q of [0.16, 2.3, 4.62, 6.92, 9.1]) anchor(t, F, q, 7.2);
    for (const [q, w] of [[0.2, 0.4], [0.98, 0.2], [4.3, 0.5], [6.02, 0.3], [9.1, 0.5]] as V2[]) s(q, 0.03, w, 3.76, 0.09, C.white); longBand(t, F, 0, F.len, 3.78, 4.24, 0.14, C.white); longBand(t, F, 0, F.len, 4.24, 4.36, 0.26, C.white); longBand(t, F, 0, F.len, 4.36, 4.5, 0.4, C.white); s(7.48, 0.94, 2.5, 0.14, 0.14, C.white); s(2.4, 0.98, 2.7, 0.14, 0.14, C.white); s(7.1, 0.03, 1.1, 0.52, 0.4, C.shop);
    stoop(t, F, 5.0, 1.0, 1.9, -1, {stone: C.hard, rail: C.iron}, 1.0); doorLeaf(t, F, door25, C.shop);
    stripedAwningOn(t, F.f, {head: [[4.0, 0.2], [F.len - 0.2, 0.2]], yHead: 3.76, drop: 0.95, proj: 1.35, stripe: 0.28, valance: 0.2, scallop: 0, cheeks: true, colours: [C.iron, C.white]}); s(2.6, 3.84, 2.6, 0.34, 0.06, C.shop, 0.14);
    longBand(t, F, 0, F.len, 9.3, 9.46, 0.08, C.white); longBand(t, F, 0, F.len, 10.0, 10.12, 0.12, C.white); for (const q of [0.24, 1.8, 4.3, 6.8, 9.14]) { bracket(t, F, q, 9.96, 10.72, 0.16, 0.6); } longBand(t, F, 0, F.len, 10.12, 10.72, 0.07, C.white); longBand(t, F, 0, F.len, 10.72, 10.88, 0.66, C.white); longBand(t, F, 0, F.len, 10.88, 11.16, 0.78, C.white);
    for (const q of [3.2, 6.2]) { dormer(t, F, q, 11.06, 1.42, 1.12, TRIM, {out: 0, deep: 1.9}); drawHoistBeam(t, F, q, 12.46, {c: C.white, reach: 1.0, out: 0.06}); }
  });

  // ---- 29: the step gable
  const a = 3.2, w1: Win[] = [1.44, 3.24, 5.14].map(q => at(q, 1.14, [4.96, 7.2], SASHD(1, 2))), w2: Win[] = [at(1.88, 0.56, [8.16, 9.56], SASHD(1, 2)), at(3.24, 1.14, [8.16, 9.56], SASHD(2, 2)), at(4.62, 0.56, [8.16, 9.56], SASHD(1, 2))], dl = at(1.0, 0.82, [0.44, 2.5], DOORD()), dr = at(5.76, 0.76, [0.44, 2.5], DOORD());
  const f29 = front('s300c', L(2), [[4.54, C.shop], [99, C.h29]], [...w1, ...w2, dl, dr, shopBay(1.66, 5.1, [0.74, 3.44], [3.66, 3.98])], (t, F) => {
    const s = S(t, F), edge = F.len; for (const w of w1) { s(w.s, 7.2, 1.2, 0.1, 0.05, C.white); poly(t, F.f, w.s, 7.24, [[-0.57, 0], [0.57, 0], [0.4, 0.2], [0, 0.32], [-0.4, 0.2]], 0.05, C.gilt, 0); archBand(t, F, w.s, 7.3, 1.36, 0.32, C.h31, 0.22, 0.08); for (const g of [-1, 1]) poly(t, F.f, w.s + g * 0.72, 7.16, [[-0.14, 0], [0.14, 0], [0.18, 0.3], [-0.1, 0.36]], 0.1, C.white, 0); poly(t, F.f, w.s, 7.5, [[-0.09, 0], [0.09, 0], [0.13, 0.34], [-0.13, 0.34]], 0.12, C.white, 0); s(w.s, 4.84, 1.34, 0.12, 0.14, C.hard); s(w.s, 5.4, 1.14, 0.04, 0.04, C.iron); }
    for (const [y, y1] of [[6.36, 6.5], [7.98, 8.14], [9.6, 9.76]] as V2[]) for (const [p, q] of y > 7 ? [[0, edge]] : [[0.04, 0.8], [2.1, 2.6], [3.88, 4.5], [5.78, edge - 0.04]] as V2[]) longBand(t, F, p, q, y, y1, 0.05, C.white);
    for (const w of w2) s(w.s, 8.02, w.w + 0.16, 0.12, 0.14, C.hard); for (const [q, w] of [[3.24, 1.14], [4.62, 0.56]] as V2[]) { s(q, 8.74, w, 0.05, 0.06, C.iron, 0.06); for (let k = 0; k <= Math.round(w / 0.12); k++) s(q - w / 2 + k * w / Math.round(w / 0.12), 8.2, 0.025, 0.56, 0.04, C.iron, 0.07); }
    // corbelled pilasters at the edges and between the arches
    for (const g of [-1, 1]) { const q = a + g * 2.86; s(q, 8.2, 0.62, 1.76, 0.2, C.h29); s(q, 7.98, 0.5, 0.24, 0.14, C.hard); archBand(t, F, a + g * 2.0, 9.2, 0.94, 0.44, C.h31, 0.2, 0.12); poly(t, F.f, a + g * 2.0, 9.2, [[-0.4, -0.2], [0.4, -0.2], [0.4, 0], [0.28, 0.27], [0, 0.4], [-0.28, 0.27], [-0.4, 0]], 0.045, C.white, 0); s(a + g * 1.56, 8.98, 0.2, 0.24, 0.24, C.hard); }
    const st: V2[] = [[3.18, 9.98], [2.72, 10.76], [2.36, 11.4], [1.86, 12.16], [1.32, 12.94], [0.8, 13.68], [0.42, 14.8]], half: V2[] = []; st.forEach(([w, y], k) => { half.push([w, y]); if (st[k + 1]) half.push([st[k + 1][0], y]); });
    gableFace(t, F.f, [[a - 3.18, 9.95], [a + 3.18, 9.95], ...half.slice(1).map(([w, y]): V2 => [a + w, y]), ...half.slice(1).reverse().map(([w, y]): V2 => [a - w, y])], 0.45, C.h29, 0.05, [{s: a, w: 0.68, y: [10.56, 11.5], cols: 2, rows: 1, frame: C.dark, depth: 0.08}]);
    st.forEach(([w, y], k) => { const n = st[k + 1]?.[0] ?? 0; for (const g of k + 1 < st.length ? [-1, 1] : [0]) { const m = a + g * (w + n) / 2, l = g ? w - n : 2 * w; s(m, y, l + 0.12, 0.12, 0.62, C.hard, -0.5); s(m, y - 0.18, l * 0.8, 0.12, 0.06, C.white, 0.05); } });
    poly(t, F.f, a, 11.5, [[-0.36, 0], [0.36, 0], [0.27, 0.27], [0, 0.4], [-0.27, 0.27]], 0.05, C.gilt, 0.05); archBand(t, F, a, 11.42, 1.0, 0.52, C.h31, 0.22, 0.12, 0.05); archBand(t, F, a, 11.62, 1.46, 0.74, C.h29, 0.18, 0.1, 0.05); for (const g of [-1, 1]) { s(a + g * 0.86, 10.3, 0.34, 0.26, 0.26, C.hard, 0.05); s(a + g * 0.72, 10.56, 0.2, 1.06, 0.1, C.h29, 0.05); archBand(t, F, a + g * 1.42, 10.28, 1.0, 0.42, C.h31, 0.2, 0.1, 0.05); s(a + g * 0.56, 11.0, 0.3, 0.12, 0.05, C.white, 0.05); s(a + g * 0.98, 11.66, 0.5, 0.12, 0.05, C.white, 0.05); } s(a, 10.42, 0.9, 0.12, 0.14, C.hard, 0.05); drawHoistBeam(t, F, a, 13.2, {c: C.white, reach: 1.1, out: 0.06});
    // the gallery's granite front
    longBand(t, F, 0, edge, 0.03, 0.42, 0.1, C.shop); for (const [q, w] of [[0.24, 0.42], [1.53, 0.2], [5.24, 0.22], [6.22, 0.24]] as V2[]) s(q, 0.03, w, 3.5, 0.12, C.shop); longBand(t, F, 0, edge, 3.5, 4.2, 0.12, C.shop); longBand(t, F, 0, edge, 4.2, 4.36, 0.24, C.shop); longBand(t, F, 0, edge, 4.36, 4.54, 0.36, C.shop); s(3.38, 0.62, 3.5, 0.1, 0.14, C.hard);
    for (const d of [dl, dr]) { doorLeaf(t, F, d, C.oak); lightRow(t, F, d.s - 0.38, d.s + 0.38, 2.72, 3.36, 3, {frame: C.oak, light: 'glass'}, 0); s(d.s, 2.54, 0.8, 0.12, 0.06, C.oak); }
  });

  // ---- 31: the oak shop front
  const w31 = grid([1.2, 3.1, 5.02], 1.16, [[6.2, 8.14], [9.04, 11.0]], SASHD(2, 2)), d1 = at(0.78, 0.7, [0.46, 2.72], DOORD(1.9)), d2 = at(5.24, 0.84, [0.46, 2.72], DOORD(1.9));
  const f31 = front('s300d', L(3), [[5.8, C.oak], [99, C.h31]], [...w31, d1, d2, shopBay(1.6, 4.6, [0.76, 2.72], [2.94, 3.2])], (t, F) => {
    const s = S(t, F); for (const w of w31) { surround(t, F, w.s, w.w, w.y, C.white); fan(t, F, w.s, w.y[1] + 0.12, 1.36, C.h33, 0.24); } for (const y of [8.44, 11.28]) for (const q of [0.24, 2.16, 4.08, 6.04]) anchor(t, F, q, y);
    longBand(t, F, 0, F.len, 0.03, 0.42, 0.08, C.hard); for (const q of [0.2, 1.36, 4.72, F.len - 0.18]) s(q, 0.42, 0.22, 2.44, 0.12, C.oak); longBand(t, F, 0, F.len, 2.82, 3.3, 0.14, C.oak); longBand(t, F, 0, F.len, 3.3, 3.4, 0.26, C.oak); s(3.05, 0.56, 3.1, 0.16, 0.14, C.oak);
    // iron lattice before the window
    for (let k = 0; k < 9; k++) s(1.76 + k * 0.33, 0.78, 0.03, 0.72, 0.04, C.iron, 0.06); for (const y of [0.8, 1.46]) s(3.1, y, 2.9, 0.035, 0.05, C.iron, 0.06);
    // the stained glass: seven leaded lights between oak posts
    for (let k = 0; k < 7; k++) { const q = 0.6 + k * 0.84; s(q, 3.5, 0.58, 1.8, 0.05, C.dark); for (const g of [-0.15, 0, 0.15]) s(q + g, 3.5, 0.02, 1.8, 0.07, C.iron); for (const y of [3.9, 4.4, 4.85]) s(q, y, 0.58, 0.02, 0.07, C.iron); lump(t, F, q, 4.62, 0.12, 0.17, 0.08, k % 2 ? C.gilt : C.blue); } for (let k = 0; k < 8; k++) s(0.18 + k * 0.84, 3.4, 0.22, 1.98, 0.13, C.oak); longBand(t, F, 0, F.len, 5.36, 5.72, 0.12, C.oak); longBand(t, F, 0, F.len, 5.72, 5.84, 0.24, C.hard);
    for (const d of [d1, d2]) doorLeaf(t, F, d, C.oak); for (const q of [0.32, F.len - 0.34]) lantern(t, F, q, 3.76);
    s(4.0, 4.98, 1.7, 0.05, 0.06, C.iron, 0.13); for (const [q, y] of [[3.4, 5.06], [3.9, 5.1], [4.4, 5.06]] as V2[]) lump(t, F, q, y, 0.17, 0.07, 0.05, C.iron, 0.13); poly(t, F.f, 3.7, 3.72, [[-0.45, 0.12], [0.4, 0], [0.48, 0.66], [-0.38, 0.76]], 0.05, C.shop, 0.5); s(3.7, 4.42, 0.04, 0.6, 0.05, C.iron, 0.5); s(3.7, 4.98, 0.05, 0.05, 0.5, C.iron, 0.1);
    longBand(t, F, 0, F.len, 11.56, 11.7, 0.12, C.white); longBand(t, F, 0, F.len, 11.7, 12.6, 0.06, C.white); longBand(t, F, 0, F.len, 12.6, 12.8, 0.18, C.white); for (let k = 0; k < 24; k++) s(0.2 + k * 0.257, 12.82, 0.13, 0.16, 0.22, C.white); for (const q of [0.18, F.len - 0.18]) bracket(t, F, q, 12.1, 13.04, 0.24, 0.44); longBand(t, F, 0, F.len, 13.02, 13.24, 0.5, C.white); longBand(t, F, 0, F.len, 13.24, 13.5, 0.64, C.white);
    dormer(t, F, 3.15, 13.4, 1.42, 1.0, TRIM, {out: -0.05, deep: 1.6, flat: true});
  });

  // ---- 33-35: blue bands
  const cols = [1.24, 3.66, 6.3, 8.3], y1: V2 = [5.3, 7.5], w33: Win[] = [...cols.map(q => at(q, 1.12, y1, SASHD(2, 2), {head: {spring: 7.36, segmental: true}} as Partial<Win>)), ...cols.map(q => at(q, 1.12, [8.8, 10.86], SASHD(2, 2)))], d35 = at(3.62, 0.76, [0.2, 2.9], DOORD(2.0)), d33 = at(8.62, 0.86, [0.2, 2.9], DOORD(2.0));
  const f33 = front('s300e', L(4), [[4.5, C.grey], [99, C.h33]], [...w33, d35, d33, shopBay(0.62, 3.06, [0.72, 3.3], [3.6, 3.92]), shopBay(4.4, 7.9, [0.72, 3.3], [3.6, 3.92])], (t, F) => {
    const s = S(t, F); for (const y of [5.42, 5.86, 6.3, 6.74, 7.2, 8.92, 9.4, 9.88, 10.36]) for (const [p, q] of [[0.02, 0.44], [2.06, 2.9], [4.44, 5.5], [7.08, 7.5], [9.08, F.len - 0.02]] as V2[]) longBand(t, F, p, q, y, y + 0.08, 0.045, C.blue);
    for (const q of cols) { archBand(t, F, q, 7.54, 1.4, 0.24, C.blue, 0.24, 0.07); s(q, 7.44, 1.1, 0.1, 0.05, C.white); s(q, 5.18, 1.4, 0.12, 0.14, C.hard); s(q, 8.68, 1.4, 0.12, 0.14, C.hard); fan(t, F, q, 10.9, 1.4, C.blue, 0.26); for (const y of [y1, [8.8, 10.86] as V2]) for (const g of [-1, 1]) s(q + g * 0.6, y[0], 0.08, y[1] - y[0] - 0.14, 0.05, C.white); }
    for (const q of [0.3, 2.45, 4.95, 7.3, 9.3]) anchor(t, F, q, 8.24); longBand(t, F, 0, F.len, 11.3, 11.4, 0.07, C.blue);
    longBand(t, F, 0, F.len, 11.66, 11.78, 0.14, C.white); longBand(t, F, 0, F.len, 11.78, 12.86, 0.05, C.gilt); for (const q of [0.24, 2.7, 4.6, 5.1, 7.4, 9.3]) { s(q, 11.78, 0.3, 1.08, 0.2, C.h33); s(q, 12.3, 0.3, 0.56, 0.42, C.h33); s(q, 11.6, 0.22, 0.2, 0.16, C.h33); } longBand(t, F, 0, F.len, 12.86, 13.06, 0.48, C.white); longBand(t, F, 0, F.len, 13.06, 13.28, 0.58, C.white); longBand(t, F, 0, F.len, 13.28, 13.56, 0.72, C.white);
    for (const q of [2.4, 7.4]) { dormer(t, F, q, 13.46, 1.42, 1.5, TRIM, {out: 0, deep: 1.9}); dormerBars(t, F, q, 13.46, 1.42, 1.5, 0, 2, 2, C.white); drawHoistBeam(t, F, q, 15.25, {c: C.white, reach: 1.1, out: 0.06}); }
    // the grey stone shop front
    longBand(t, F, 0, 3.12, 0.03, 0.62, 0.12, C.grey); longBand(t, F, 4.3, 8.0, 0.03, 0.62, 0.12, C.grey); for (const [q, w] of [[0.24, 0.46], [F.len - 0.24, 0.46]] as V2[]) { s(q, 0.03, w, 3.5, 0.16, C.grey); s(q, 2.0, w + 0.06, 0.1, 0.2, C.grey); s(q, 3.5, w, 0.7, 0.28, C.grey); lump(t, F, q, 4.0, 0.22, 0.2, 0.4, C.grey); }
    longBand(t, F, 0.47, F.len - 0.47, 3.4, 4.04, 0.1, C.shop); longBand(t, F, 0, F.len, 4.1, 4.36, 0.2, C.grey); longBand(t, F, 0, F.len, 4.36, 4.52, 0.36, C.grey); for (const [q, w] of [[3.16, 0.1], [4.12, 0.18], [8.04, 0.12]] as V2[]) s(q, 0.03, w, 3.37, 0.08, C.shop); for (const d of [d35, d33]) doorLeaf(t, F, d, C.shop);
    s(F.len - 0.06, 4.6, 0.09, 7.0, 0.1, C.hard);
  });
  const N0 = L(0).N;
  raiseBoxes(b, raw, hipBoxes(P, boxes), [f23, f25, f29, f31, f33], {wall: C.h23, roof: C.slate, ledge: C.white, frame: C.frame, walls: [C.h23, C.h25, C.h29, C.h31, C.h33]}, w => w.n[0] * N0[0] + w.n[1] * N0[1] > -0.9);
}
