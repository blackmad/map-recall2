import type {BuildingTools} from './cultural-builders';
import {face, opening, type P2} from './modern-front-kit';
import {facePanel, ledgeStrip, slab} from './nearbar-kit';
import {box} from './old-row-kit';
import {backWall, BARE, BLIND, buildRow, clinicWindows, FRAME, IRON, pane, PLATE, porch, REDDISH, SHOP, shopWall, stack, stairs, WHITE, FL, type RowSpec} from './bos-en-lommerweg-kit';

/** Bos en Lommerweg 357: health centre Sanitas in the east half, an open passage under a glazed link, shops west of it (bos-en-lommerweg-kit.ts). */
const U: P2 = [-0.96712, -0.25431], V: P2 = [-0.2535, 0.9674], L = 105.46, D = 15.97;
const SPEC: RowSpec = {
  O: [35.748, -4.8], U, V, L, D, small: [[3.4, 4.6], [5.55, 6.75], [7.8, 8.9]], halves: [[10.3, 13.6]],
  talls: [[15.55, 17.85], [19.5, 21.85], [32.55, 34.8], [36.5, 38.75], [49.5, 51.75], [53.5, 55.75], [85.5, 87.75], [89.5, 91.7], [102.4, 104.7]],
  strips: [[23.75, 30.45], [40.75, 47.5], [57.75, 64.5], [76.75, 83.5], [93.7, 100.4]], stairs: [27.1, 44.1, 61.1, 80.1, 97.05], lastStair: 18.55, link: [67, 74], deep: 'east', spirals: [78.5],
};
export function buildBosEnLommerweg357(b: BuildingTools) {
  buildRow(b, SPEC, (R, F) => {
    // the street: Sanitas, then the shops
    const S = shopWall(b, R, 0, 44.4, WHITE, []); clinicWindows(b, S, 0.2, 44.2, 22, [0, 5, 9, 13, 17]); slab(b, S.f, 22.2, 0, 44.4, 0.3, 0.04, IRON);
    shopWall(b, R, 44.4, 67, WHITE, [{span: [44.6, 50.4], front: 'a'}, {span: [50.7, 56.3], front: 'b'}, {span: [56.7, 66.6], front: 'c'}]);
    shopWall(b, R, 74, L, IRON, [{span: [74.4, 88.1], front: 'd'}, {span: [88.8, 97], front: 'e'}, {span: [97.4, 105], front: 'f'}]);
    // the free end, on the Jan van Schaffelaarstraat side: small windows, two stacks of balconies, the entrance of the health centre
    stack(b, F.endUp, [1, 2.2], 'small'); stack(b, F.endUp, [3.15, 4.35], 'small'); for (const y of FL) { porch(b, F.endUp, [6.6, 9.8], y - 0.6, 1.2); porch(b, F.endUp, [11.7, 14.6], y - 0.6, 1.2); }
    const G = face(F.end, 0, SHOP, WHITE); clinicWindows(b, G, 0.15, 5.15, 2, [0]); clinicWindows(b, G, 10.7, 15.85, 2, [1]);
    opening(b, G, 8.05, 0.05, 4.7, 2.75, {depth: 0.35, edge: 0.08, frame: IRON, cols: 7, bar: 0.05}); facePanel(b, G.f, 8.05, 3.05, 4.7, 0.95, WHITE, 0.05); slab(b, F.end.f, 0.75, 4.75, 1.0, 0.22, 0.03, PLATE); slab(b, F.end.f, 15.3, 4.75, 1.0, 0.22, 0.03, PLATE);
    // the south end of it
    stack(b, F.southUp, [0.8, 1.9], 'small'); stack(b, F.southUp, [7.6, 8.7], 'small'); slab(b, F.south.f, 5.4, 4.95, 1.1, 1.35, 0.04, REDDISH); slab(b, F.south.f, 5.4, 5.05, 0.9, 1.0, 0.03, BARE, 0.045);
    const Z = face(F.south, 0, SHOP, WHITE); clinicWindows(b, Z, 4.6, 9, 2, [0]); opening(b, Z, 2.7, 1.5, 1.6, 0.85, {...pane}); for (const t of [0.15, 4.45]) slab(b, Z.f, t, 0, 0.26, SHOP - 0.05, 0.08, WHITE);
    // the shop backs on the car park: red-brown brick and white boards west of the passage, white boards with windows east of it
    const A = backWall(b, R, 74, L, WHITE, [0.2, 4.15, 9.3, 17.2, 20.9, 25.6, 30.1]);
    for (const [p, q] of [[0.45, 2.7], [4.4, 9.1], [11, 17], [19.4, 20.7], [21.1, 25.4]]) slab(b, A.f, (p + q) / 2, 0.05, q - p, 2.9, 0.05, REDDISH);
    for (const [p, q] of [[4.4, 6.6], [6.75, 8.9]]) opening(b, A, (p + q) / 2, 3.05, q - p, 0.95, {...pane, bars: [0.5]});
    for (const [t, w] of [[10.1, 1.25], [20, 1.25]]) { opening(b, A, t, 3.05, w, 0.95, {depth: 0.1, edge: 0.05, frame: IRON, back: IRON}); for (let y = 3.15; y < 3.9; y += 0.14) ledgeStrip(b, A.f, t, y, w - 0.12, 0.05, 0.05, BARE, -0.08); }
    for (const t of [3.4, 18.4]) opening(b, A, t, 0.05, 1.05, 2.2, {depth: 0.1, edge: 0.07, frame: FRAME, back: WHITE}); opening(b, A, 10.2, 0.05, 1.5, 2.75, {depth: 0.12, edge: 0.06, frame: BLIND, back: BLIND, cols: 2, bar: 0.04});
    // the padded wall with a shop window in it
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { if (i > 1 && i < 4 && j > 1 && j < 4 || (i === 1 || i === 4) && (j === 2 || j === 3)) continue; slab(b, A.f, 25.95 + 0.7 * i + 0.1, 0.25 + 0.68 * j, 0.62, 0.6, 0.12, BLIND); } opening(b, A, 27.8, 1.72, 2.3, 1.15, pane);
    const B = backWall(b, R, 10, 67, WHITE, [1.5, 6.1, 8.2, 10.7, 14.6, 18.4, 23, 27.5, 31.55, 39.8, 48.3, 53.3, 56.8]);
    for (const [p, q] of [[1.8, 3.3], [3.9, 5.8], [6.4, 7.9], [11, 13.1], [13.3, 14.35], [14.85, 18.1], [23.25, 27.2], [28.3, 31.3], [31.8, 33.4], [35.5, 37.5], [48.6, 53]] as [number, number][]) { opening(b, B, (p + q) / 2, 1.3, q - p, 1.75, {...pane, cols: q - p > 3 ? 2 : 1, bars: [0.85]}); }
    for (const t of [9.45, 19.9, 38.65, 47.1]) opening(b, B, t, 0.05, 1.8, 2.5, {depth: 0.1, edge: 0.07, frame: FRAME, back: WHITE, cols: 2, bar: 0.04});
    stairs(b, B, 78.5 - 38.46); for (const t of [2.2, 23.8, 24.9, 26.4, 27.6, 37.2, 49.6, 51, 53.6]) { box(b, B, t - 0.42, t + 0.42, 0.04, 0.4, 3.3, 3.95, WHITE); slab(b, B.f, t - 0.08, 3.36, 0.5, 0.52, 0.03, BARE, 0.41); }
  });
}
