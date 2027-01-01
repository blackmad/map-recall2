import type {BuildingTools} from './cultural-builders';
import {poly} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {faceWindow, front, line} from './canal-monument-row-kit';
import type {V2} from './canal-gables';
import {archBand, at, doorLeaf, dormer, fan, lightRow, quayRow, shopBay, wallAnchors, type RowSource} from './quay-row-kit';
import {eaves, hipBoxes, joinShells, lump, prisms, raiseBoxes, type HipBox} from './hip-block-kit';
import {stripedAwningOn} from './striped-awning-kit';
import {C, DOORD, S, SASHD, TRIM, grid} from './nieuwe-spiegelstraat-kit';
import source from './nieuwe-spiegelstraat-26-32-footprints.json';

/**
 * Nieuwe Spiegelstraat 26-32 (monument row Nieuwe Spiegelstraat, 2026-12-23): 31 m of the west side up to the Keizersgracht, with live shops
 * on the street floor (David's yes of 23 December 2026). Measured on rectified panoramas from the street (b_20241211_0954_Track17,
 * December 2024, and recording_2025-06-16_06-21-55, June 2025, 4 m off) and, for the front of 26 on the canal,
 * TMX7316010203-002958. From the left, seen from the street:
 *  - 32: yellow brick with red arches, a white bay two floors high under a balcony, a shop between stone piers under a blue iron beam;
 *  - 30: grey-brown brick, six broad white sashes, a white cornice between scrolled brackets, a black shop front;
 *  - 28: two low floors in red-brown brick under a tiled roof, a black front with three rows of glass;
 *  - 26: the dark brown corner house, tall sashes in twos and threes between white tapered key blocks, arched windows in white stone, a cut
 *    corner with a door under a green awning.
 * Rear walls are inferred.
 */
const N = {b32: C.cream, b30: C.b51, b28: C.b53, b26: C.black, arch: C.b61, navy: C.band} as const satisfies Record<string, Col>;

export function buildNieuweSpiegelstraat2632(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, A: V2 = [2.262, 4.835], B: V2 = [17.162, -21.965], {P} = quayRow({...raw, nativeRings: []}, A, B), z: [number, number, number, number] = [0, 0, 0, 0], X = [0, 6.53, 13.06, 19.65, 30.6];
  const row: HipBox[] = [
    {s: [X[0], X[1]], d: [0, -8.8], levels: [{y: 12.72, in: z}, {y: 12.9, in: [1.2, 0, 1.2, 0]}]}, {s: [X[1], X[2]], d: [0, -8.2], levels: [{y: 11.9, in: z}, {y: 13.2, in: [2.6, 0, 2.6, 0]}]},
    {s: [X[2], X[3]], d: [0, -6.55], levels: [{y: 8.36, in: z}, {y: 10.7, in: [2.4, 0, 2.4, 0]}]},
  ];
  const at0 = (x: number, y: number): V2 => [A[0] + x + 45.5, A[1] + y - 91.3], c0 = P(X[3] + 0.02, 0), c1 = at0(-30.64, 64.5), c2 = at0(-31.0, 63.1), c3 = at0(-35.5, 58.6), c4 = at0(-46.2, 69.95), c5 = P(X[3] + 0.02, -6.75);
  const shell = joinShells(hipBoxes(P, row), prisms([{ring: [c0, c1, c2, c3, c4, c5], y: 15.9}])), L = (i: number) => line(P(X[i], 0), P(X[i + 1], 0));
  const sash = (t: BuildingTools, F: FR, wins: Win[]) => { for (const w of wins) { for (const g of [-1, 1]) S(t, F)(w.s + g * (w.w / 2 + 0.03), w.y[0], 0.08, w.y[1] - w.y[0], 0.05, C.white); S(t, F)(w.s, w.y[1], w.w + 0.14, 0.08, 0.05, C.white); S(t, F)(w.s, w.y[0] - 0.12, w.w + 0.24, 0.12, 0.14, C.white); } };

  // ---- 32: yellow brick, a white bay two floors high
  const y2: V2[] = [[4.3, 6.28], [7.1, 9.1], [9.9, 11.86]], w2 = grid([1.32, 5.1], 1.06, y2, SASHD(2, 1)), up2 = at(3.2, 1.1, [11.2, 11.86], SASHD(2, 1)), d2 = at(5.5, 0.78, [0.24, 3.1], DOORD(2.3)), e2 = at(2.86, 0.72, [0.3, 3.1], DOORD(2.3));
  const f2 = front('s300a', L(0), [[3.84, C.hard], [99, N.b32]], [...w2, up2, d2, e2, shopBay(0.72, 2.36, [0.98, 3.1]), shopBay(3.34, 4.76, [0.98, 3.1])], (t, F) => {
    const s = S(t, F); sash(t, F, w2); for (const w of w2) if (w.y[0] < 9) archBand(t, F, w.s, w.y[1] + 0.12, w.w + 0.2, 0.2, N.arch, 0.26, 0.06); else fan(t, F, w.s, w.y[1] + 0.12, w.w + 0.2, N.arch, 0.26); fan(t, F, 3.2, 11.98, 1.3, N.arch, 0.26);
    for (const g of [0.22, F.len - 0.22]) { s(g, 5.8, 0.4, 6.4, 0.12, N.b32); s(g, 5.62, 0.44, 0.18, 0.2, C.hard); }
    // the bay: a boarded foot, two floors of small-topped windows, a cap over each, the balcony on top
    const o = 0.62; s(3.2, 3.6, 1.94, 0.82, o, C.white); for (const [y0, y1] of [[4.42, 6.72], [7.55, 10.0]] as V2[]) { for (const q of [-0.92, -0.42, 0.42, 0.92]) s(3.2 + q, y0, 0.12, y1 - y0, o, C.white); s(3.2, y0, 1.85, y1 - y0, o - 0.12, C.iron); s(3.2, y1 - 0.62, 1.9, 0.09, o - 0.03, C.white); s(3.2, y0, 0.07, y1 - y0 - 0.6, o - 0.05, C.white); for (const q of [-0.2, 0, 0.2]) s(3.2 + q, y1 - 0.55, 0.04, 0.55, o - 0.06, C.white); }
    for (const y of [6.72, 10.0]) { s(3.2, y, 2.0, 0.26, o + 0.04, C.white); s(3.2, y + 0.26, 2.24, 0.12, o + 0.16, C.white); s(3.2, y + 0.38, 2.36, 0.08, o + 0.24, C.hard); } s(3.2, 7.18, 1.94, 0.37, o, C.white);
    for (const y of [10.5, 11.16]) s(3.2, y, 1.9, 0.08, 0.08, C.white, o - 0.08); for (let k = 0; k < 9; k++) s(2.3 + k * 0.225, 10.46, k % 8 ? 0.05 : 0.12, k % 8 ? 0.72 : 0.9, 0.06, C.white, o - 0.06); for (const g of [-1, 1]) for (const y of [10.5, 11.16]) s(3.2 + g * 0.92, y, 0.06, 0.08, o - 0.06, C.white);
    // the shop floor: stone piers, the iron beam with its rosettes
    for (const q of [0.24, 4.96, 6.28]) { s(q, 0.03, 0.42, 3.2, 0.16, C.hard); s(q, 2.96, 0.5, 0.3, 0.24, C.hard); s(q, 0.03, 0.5, 0.5, 0.22, C.hard); } longBand(t, F, 0, F.len, 3.28, 3.76, 0.16, N.navy); longBand(t, F, 0, F.len, 3.76, 3.86, 0.26, N.navy); for (const q of [0.3, 0.95, 1.6, 4.7, 5.3, 6.2]) lump(t, F, q, 3.52, 0.09, 0.09, 0.05, N.navy, 0.16);
    for (const [m, w] of [[1.54, 1.76], [4.03, 1.42]] as V2[]) { s(m, 0.86, w, 0.12, 0.12, N.navy); s(m, 0.42, 0.7, 0.36, 0.05, C.iron); for (const g of [-1, 1]) s(m + g * (w / 2), 0.96, 0.09, 2.3, 0.1, N.navy); } for (const d of [d2, e2]) doorLeaf(t, F, d, N.navy, 0.045); s(2.86, 0.03, 0.9, 0.24, 0.24, C.hard);
    longBand(t, F, 0, F.len, 12.18, 12.3, 0.1, N.arch); eaves(t, F, 12.42, 12.76, 0.62, C.white, 0.1); for (let k = 0; k < 9; k++) s(0.36 + k * 0.73, 12.24, 0.1, 0.18, 0.5, C.white); drawHoistBeam(t, F, 1.4, 12.86, {c: C.iron, reach: 1.0, out: 0.06});
  });

  // ---- 30: broad white sashes over a black shop front
  const w0 = grid([1.2, 3.1, 5.06], 1.44, [[5.0, 6.9], [7.72, 9.62]], SASHD(2, 1)), d0 = at(5.5, 0.86, [0.22, 2.76], DOORD(2.2));
  const f0 = front('s300b', L(1), [[4.56, C.shop], [99, N.b30]], [...w0, d0, shopBay(0.5, 2.16, [0.84, 2.84], 'model'), shopBay(3.16, 4.8, [0.84, 2.84], 'model'), at(2.65, 4.3, [3.02, 3.94], {...SASHD(3, 1), frame: C.shop})], (t, F) => {
    const s = S(t, F); sash(t, F, w0); for (const w of w0) fan(t, F, w.s, w.y[1] + 0.12, w.w + 0.2, N.arch, 0.28);
    s(1.33, 0.03, 1.86, 0.74, 0.08, C.shop); s(3.98, 0.03, 1.86, 0.74, 0.08, C.shop); for (const q of [0.2, 5.0, 6.28]) s(q, 0.03, 0.3, 3.96, 0.14, C.shop); s(2.66, 2.86, 4.6, 0.1, 0.09, C.shop); longBand(t, F, 0, F.len, 4.0, 4.4, 0.14, C.shop); longBand(t, F, 0, F.len, 4.4, 4.58, 0.36, C.shop); lightRow(t, F, 5.1, 5.92, 2.92, 3.8, 1, {frame: C.shop, light: 'glass'}, 0.02); s(2.66, 0.2, 0.74, 2.6, 0.05, C.shop); s(2.66, 0.46, 0.5, 2.1, 0.05, C.iron, 0.05); doorLeaf(t, F, d0, C.shop, 0.045);
    longBand(t, F, 0, F.len, 10.4, 10.56, 0.12, C.white); longBand(t, F, 0, F.len, 10.56, 11.3, 0.06, C.white); longBand(t, F, 0, F.len, 11.3, 11.5, 0.3, C.white); longBand(t, F, 0, F.len, 11.5, 11.74, 0.52, C.white); longBand(t, F, 0, F.len, 11.74, 11.94, 0.64, C.white);
    for (const q of [0.3, F.len - 0.3]) { s(q, 10.6, 0.3, 0.72, 0.24, C.white); lump(t, F, q, 11.12, 0.17, 0.2, 0.42, C.white); lump(t, F, q, 10.72, 0.15, 0.15, 0.3, C.white); } wallAnchors(t, F, [[0.14, 7.1], [4.1, 7.1]], C.iron, 0.5);
  });

  // ---- 28: two low floors
  const w8 = grid([0.86, 3.12, 5.4], 0.86, [[5.04, 6.44]], SASHD(2, 1)), d8 = [at(4.72, 0.72, [0.3, 2.66], DOORD()), at(5.72, 0.72, [0.3, 2.66], DOORD())];
  const f8 = front('s300c', L(2), [[4.56, C.shop], [99, N.b28]], [...w8, ...d8, shopBay(0.36, 2.04, [0.94, 2.84], [3.0, 3.4]), shopBay(2.26, 4.04, [0.94, 2.84], [3.0, 3.4])], (t, F) => {
    const s = S(t, F); sash(t, F, w8); for (const w of w8) fan(t, F, w.s, w.y[1] + 0.12, w.w + 0.2, N.b28, 0.24); for (const y of [7.02, 7.4]) for (let k = 0; k < 32; k++) s(0.12 + k * 0.204, y, 0.1, 0.09, 0.05, N.b30);
    longBand(t, F, 0, 4.2, 0.03, 0.72, 0.09, C.white); longBand(t, F, 0, 4.2, 0.74, 0.9, 0.16, C.shop); for (const q of [0.16, 2.15, 4.22, 5.22, 6.36]) s(q, 0.72, 0.2, 3.5, 0.12, C.shop); longBand(t, F, 0, F.len, 3.44, 3.6, 0.2, C.shop); for (const [a, e] of [[0.3, 2.02], [2.28, 4.08], [4.36, 6.24]] as V2[]) lightRow(t, F, a, e, 3.62, 4.18, 3, {frame: C.white, light: 'glass'}, 0.01);
    lightRow(t, F, 4.36, 6.24, 2.8, 3.4, 5, {frame: C.white, light: 'glass'}, 0.02); longBand(t, F, 0, F.len, 4.2, 4.44, 0.18, C.shop); longBand(t, F, 0, F.len, 4.44, 4.6, 0.34, C.shop); doorLeaf(t, F, d8[0], C.hard, 0.045); doorLeaf(t, F, d8[1], C.white, 0.045); s(5.2, 0.03, 1.8, 0.24, 0.2, C.hard);
    eaves(t, F, 8.1, 8.42, 0.6, C.white, 0.06); for (let k = 0; k < 9; k++) s(0.36 + k * 0.73, 7.86, 0.1, 0.24, 0.46, C.white); dormer(t, F, 3.0, 8.3, 1.9, 1.3, TRIM, {out: 0, deep: 2.0, flat: true, lights: 2});
  });

  // ---- 26: tall sashes between white key blocks, arches in white stone
  const rows: V2[] = [[5.08, 7.2], [8.8, 10.9], [12.62, 14.7]], key = (t: BuildingTools, F: FR, q: number, y: number) => poly(t, F.f, q, y, [[-0.17, -0.12], [0.17, -0.12], [0.11, 0.4], [-0.11, 0.4]], 0.09, C.white, 0);
  const bays = (t: BuildingTools, F: FR, gs: {q: number[]; r: number}[]) => { const s = S(t, F); for (const {q, r} of gs) { const y = rows[r], p = q[1] - q[0], m = (q[0] + q[q.length - 1]) / 2, w = q.length * p + 0.2; s(m, y[0] - 0.13, w, 0.13, 0.18, C.white); for (let k = 0; k <= q.length; k++) key(t, F, q[0] - p / 2 + k * p, y[1]); for (const c of q) { for (const g of [-1, 1]) s(c + g * 0.4, y[0], 0.07, y[1] - y[0], 0.05, C.white); s(c, y[1] - 0.09, 0.84, 0.09, 0.05, C.white); } } };
  const gs: {q: number[]; r: number}[] = [...[0, 1].flatMap(r => [[1.42, 2.6], [4.68, 5.86], [8.0, 9.18]].map(q => ({q, r}))), {q: [1.3, 2.5, 3.7], r: 2}, {q: [6.7, 7.9, 9.1], r: 2}], win = (v: typeof gs) => v.flatMap(({q, r}) => q.map(c => at(c, 0.8, rows[r], SASHD(1, 2))));
  const arch = (t: BuildingTools, F: FR, m: number, w: number) => { const s = S(t, F), h = 0.78, e = (r: number, k: number): V2 => [r * Math.cos(k * Math.PI / 10), h * r / (w / 2) * Math.sin(k * Math.PI / 10)]; poly(t, F.f, m, 2.84, Array.from({length: 11}, (_, k) => e(w / 2, k)), 0.05, C.dark, 0.01); archBand(t, F, m, 2.84 + h - 0.42, w + 0.1, 0.42, C.white, 0.12, 0.13); for (const q of [-0.5, 0, 0.5]) s(m + q * w / 2, 2.84, 0.07, h * Math.sqrt(1 - q * q) - 0.04, 0.12, C.white); s(m, 2.74, w + 0.1, 0.12, 0.14, C.white); s(m, 0.62, w + 0.16, 0.14, 0.16, C.white); s(m, 0.03, w + 0.1, 0.58, 0.09, N.b26);
    for (const y of [0.9, 1.12]) s(m, y, w - 0.1, 0.05, 0.05, C.iron, 0.12); for (const g of [-1, 1]) { s(m + g * (w / 2 + 0.19), 1.9, 0.34, 1.2, 0.12, C.white); poly(t, F.f, m + g * (w / 2 + 0.19), 3.1, [[-0.17, 0], [0.17, 0], [0.12, 0.42], [-0.12, 0.42]], 0.12, C.white, 0); s(m + g * (w / 2 + 0.19), 0.76, 0.34, 0.5, 0.12, C.white); s(m + g * (w / 2 + 0.19), 1.26, 0.34, 0.64, 0.07, N.b26); } };
  const porch = (t: BuildingTools, F: FR, d: Win) => { const s = S(t, F); doorLeaf(t, F, d, C.shop, 0.045); for (const g of [-1, 1]) { s(d.s + g * 0.56, 1.8, 0.28, 1.2, 0.12, C.white); s(d.s + g * 0.56, 0.4, 0.28, 0.62, 0.12, C.white); } s(d.s, 2.86, 1.4, 0.32, 0.12, C.white); for (let k = 0; k < 5; k++) lump(t, F, d.s - 0.34 + k * 0.17, 2.88, 0.1, 0.1, 0.16, C.white); };
  const lid = (t: BuildingTools, F: FR) => { longBand(t, F, 0, F.len, 15.7, 15.86, 0.09, N.b26); longBand(t, F, 0, F.len, 15.86, 16.02, 0.2, C.hard); };
  const d6 = at(0.8, 0.78, [0.2, 2.76], DOORD(2.0)), f6 = front('s300d', line(c0, c1), [[99, N.b26]], [...win(gs), d6, shopBay(2.0, 4.1, [0.78, 2.72]), shopBay(4.98, 7.08, [0.78, 2.72]), shopBay(7.86, 9.96, [0.78, 2.72])], (t, F) => { bays(t, F, gs); for (const m of [3.05, 6.03, 8.91]) arch(t, F, m, 2.1); porch(t, F, d6); lid(t, F); S(t, F)(0.1, 0.1, 0.09, 15.4, 0.1, C.hard); });
  const LC = line(c1, c2), m = LC.L / 2, dc = at(m, 0.8, [0.3, 2.7], DOORD(2.0)), wc = rows.slice(0, 2).map(y => at(m, 0.8, y, SASHD(1, 2)));
  const fc = front('s240a', LC, [[99, N.b26]], [dc, ...wc], (t, F) => { const s = S(t, F); doorLeaf(t, F, dc, C.shop, 0.045); for (const w of wc) { s(m, w.y[0] - 0.13, 1.1, 0.13, 0.18, C.white); for (const g of [-1, 1]) { s(m + g * 0.4, w.y[0], 0.07, 2.1, 0.05, C.white); key(t, F, m + g * 0.5, w.y[1]); } } s(m, 11.5, F.len + 0.3, 0.3, 0.34, C.white); s(m, 12.5, F.len + 0.3, 0.3, 0.3, C.white); s(m, 15.86, F.len + 0.06, 1.7, 0.7, N.b26, -0.66); s(m, 17.56, F.len + 0.16, 0.14, 0.82, C.hard, -0.72);
    stripedAwningOn(t, F.f, {head: [[0.08, 0.12], [F.len - 0.08, 0.12]], yHead: 3.5, drop: 0.7, proj: 1.0, stripe: 0.5, valance: 0.2, scallop: 0, cheeks: true, colours: [C.shop, C.shop]}); });
  const gn: {q: number[]; r: number}[] = [...[0, 1].flatMap(r => [[1.3, 2.42], [3.82, 4.94]].map(q => ({q, r}))), {q: [1.36, 2.5, 3.64], r: 2}], d7 = at(5.2, 0.78, [0.2, 2.76], DOORD(2.0));
  const fn = front('s200a', line(c2, c3), [[99, N.b26]], [...win(gn), d7, shopBay(1.1, 3.9, [0.78, 2.72])], (t, F) => { const s = S(t, F); bays(t, F, gn); arch(t, F, 2.5, 2.8); porch(t, F, d7); lid(t, F); s(3.2, 15.9, 1.3, 1.1, 1.4, C.white, -1.7); faceWindow(t, F, 3.2, 16.0, 0.9, 0.7, -0.29, {frame: C.white, dark: C.iron}); s(3.2, 17.0, 1.5, 0.12, 1.6, C.white, -1.7); });
  const N0 = L(0).N;
  raiseBoxes(b, raw, shell, [f2, f0, f8, f6, fc, fn], {wall: N.b26, roof: C.slate, ledge: C.white, frame: C.frame, walls: [N.b32, N.b30, N.b28, N.b26], roofs: [C.slate, C.slate, C.tile, C.slate]}, w => w.n[0] * N0[0] + w.n[1] * N0[1] > -0.9);
}
