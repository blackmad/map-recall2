import type {BuildingTools} from './cultural-builders';
import {face, opening, type Face, type P2} from './modern-front-kit';
import {ledgeStrip, poly, slab} from './nearbar-kit';
import {backWall, BARE, BLIND, buildRow, DARK, FL, FRAME, IRON, PLATE, REDDISH, SHOP, shopWall, stack, stairs, TEAL, WHITE, type RowSpec} from './bos-en-lommerweg-kit';

/** Bos en Lommerweg 369: ten shops in a dark brick street floor, a free end on the Leeuwendalersweg with a tree painted up its corner (bos-en-lommerweg-kit.ts). */
const U: P2 = [-0.9664, -0.25717], V: P2 = [-0.253, 0.9675], L = 103.36, D = 15.95;
const SPEC: RowSpec = {
  O: [59.591, 3.499], U, V, L, D, small: [], halves: [],
  talls: [[1.25, 3.35], [14.2, 16.5], [18.05, 20.4], [31.2, 33.5], [35.25, 37.35], [48.1, 50.4], [52.2, 54.4], [65.2, 67.5], [69.15, 71.4], [82.1, 84.4], [86.1, 88.35], [99.3, 101.6]],
  strips: [[5.5, 12.25], [22.5, 29.1], [39.4, 46.15], [56.5, 63.1], [73.4, 80.1], [90.4, 97.3]], stairs: [8.9, 25.8, 42.8, 59.8, 76.8, 93.6], deep: 'west', spirals: [22.3, 94.5],
};
/** A strip of glass blocks, four or five side by side, two high. */
function blocks(b: BuildingTools, F: Face, t: number, w = 0.95) {
  opening(b, F, t, 2.35, w, 0.38, {depth: 0.08, edge: 0.03, frame: BARE, back: BLIND}); const n = Math.round(w / 0.19); for (let k = 1; k < n; k++) ledgeStrip(b, F.f, t - w / 2 + w * k / n, 2.38, 0.025, 0.32, 0.035, BARE, -0.08); ledgeStrip(b, F.f, t, 2.53, w - 0.06, 0.025, 0.035, BARE, -0.08);
}
export function buildBosEnLommerweg369(b: BuildingTools) {
  buildRow(b, SPEC, (R, F) => {
    shopWall(b, R, 0, L, DARK, ([[0.6, 8.3], [9, 17.2], [17.7, 30.3], [30.7, 42.4], [43, 51.4], [51.8, 63.9], [64.2, 76.5], [77, 85.2], [85.7, 96.9], [97.8, 102.5]] as [number, number][]).map((span, i) => ({span, front: String(i)})));
    // the free end: dark brick with glass blocks, two stacks of windows and a loggia window between them
    stack(b, F.endUp, [1.8, 4.1], 'tall'); stack(b, F.endUp, [5.5, 10.55], 'strip'); stack(b, F.endUp, [11.95, 14.3], 'tall');
    const G = face(F.end, 0, SHOP, DARK); for (const t of [2.1, 4.1, 9.2, 12.4, 14.9]) blocks(b, G, t); slab(b, F.end.f, 0.75, 4.75, 0.8, 0.22, 0.03, PLATE);
    // its south end: windows, and the stairs in the open air
    stack(b, F.southUp, [3.3, 5.6], 'tall', 1); for (const y of FL) { opening(b, F.southUp, 8.5, y - 0.1, 2.15, 2.15, {depth: 1.5, edge: 0, back: BARE, reveal: BARE}); for (const r of [0.15, 0.32, 0.5]) ledgeStrip(b, F.south.f, 8.5, y - 0.1 + r, 2.15, 0.04, 0.04, IRON, -0.08); for (let k = 0; k < 13; k++) ledgeStrip(b, F.south.f, 7.5 + k * 2 / 12, y - 0.1, 0.03, 0.5, 0.03, IRON, -0.08); slab(b, F.south.f, 8.5, y + 2.05, 2.25, 0.16, 0.05, WHITE); }
    const Z = face(F.south, 0, SHOP, DARK); for (const t of [2.3, 4.1, 7.1, 8.4]) blocks(b, Z, t); for (const t of [5.85, 9.8]) slab(b, Z.f, t, 0, 0.3, SHOP - 0.05, 0.08, WHITE);
    // the painted tree on the corner of both walls: a brown trunk, boughs, mint leaves
    const O: P2 = [0, 0], limb = (X: typeof F.end, pts: P2[], c: typeof TEAL) => poly(b, X.f, O[0], O[1], pts, 0.04, c, 0.05);
    limb(F.end, [[14.5, 0], [15.9, 0], [15.9, 3.9], [15.3, 3.9], [14.9, 1.6]], REDDISH); limb(F.end, [[15.3, 5], [15.9, 5], [15.9, 9.8], [14.9, 11.3], [14.75, 11.1], [15.35, 9.4]], REDDISH); limb(F.end, [[15.9, 11.2], [15.9, 11.5], [12.1, 11], [12.1, 10.85]].reverse() as P2[], REDDISH);
    limb(F.south, [[0.05, 0], [1.6, 0], [0.9, 1.4], [0.75, 3.9], [0.05, 3.9]], REDDISH); limb(F.south, [[0.05, 5], [0.7, 5], [0.6, 9.4], [0.05, 9.8]], REDDISH); limb(F.south, [[0.05, 10.2], [3, 10.85], [3, 11], [0.05, 10.75]], REDDISH);
    const leaf = (X: typeof F.end, t: number, y: number, r: number) => poly(b, X.f, t, y, Array.from({length: 9}, (_, i): [number, number] => { const q = r * (i % 2 ? 0.75 : 1), w = i * Math.PI * 2 / 9; return [q * Math.cos(w), q * Math.sin(w) * 0.7]; }), 0.04, TEAL, 0.05);
    for (const [t, y, r] of [[2.35, 7.2, 0.6], [2.45, 5.2, 0.55], [1.6, 12.4, 0.45], [2.5, 12.9, 0.4]]) leaf(F.south, t, y, r); for (const [t, y, r] of [[14.95, 12.6, 0.42], [15.35, 7.6, 0.36]]) leaf(F.end, t, y, r);
    // the shop backs on the car park: dark brick between white posts, glass blocks, white doors
    const S = backWall(b, R, 0, L - 10, DARK, [4.6, 7.8, 18.2, 21.6, 25.8, 34, 38.5, 42.5, 46.2, 51, 55.4, 61.6, 68, 72.7, 76.3, 84.2]);
    for (const t of [0.8, 2.1, 9.3, 19, 20.5, 23, 24.5, 35.5, 37, 39.8, 41.2, 43.7, 45, 48, 52.6, 56.8, 58.2, 60.4, 69.3, 74, 75.2, 77.8, 79.2, 83.3]) blocks(b, S, t);
    for (const [t, w] of [[3.35, 1.1], [6.3, 1.7], [11.3, 1.5], [30, 1.3], [49.7, 1.3], [54.2, 1.3], [71.4, 1.6], [81.2, 1.2], [91.8, 1.8]]) { opening(b, S, t, 0.05, w, 2.15, {depth: 0.1, edge: 0.07, frame: FRAME, back: WHITE, cols: w > 1.4 ? 2 : 1, bar: 0.04}); slab(b, S.f, t, 2.3, w + 0.1, 1.7, 0.05, WHITE); }
    for (const s of SPEC.spirals) stairs(b, S, s - 10);
  });
}
