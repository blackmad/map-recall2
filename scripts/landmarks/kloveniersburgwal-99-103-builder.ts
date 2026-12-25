import type {BuildingTools} from './cultural-builders';
import {disc, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {front, line, windowKinds} from './canal-monument-row-kit';
import type {V2} from './canal-gables';
import {at, doorLeaf, fan, quayRow, ribbon, surround, wallAnchors, type RowSource} from './quay-row-kit';
import {hipBoxes, lump, raiseBoxes, saddle, type HipBox} from './hip-block-kit';
import source from './kloveniersburgwal-99-103-footprints.json';

/**
 * Kloveniersburgwal 99-103 (monument row Kloveniersburgwal, 2026-12-23): 20 m of the east quay. Heights measured from across the canal
 * (b_20250108_1041_Track21, January 2025, 42 m off), details from the quay before it (Track19, 5 m off). From the left:
 *  - 99 and 101: a pair with small-paned and dark sashes, two white door cases side by side on one high stoop; 99 ends in a curved
 *    white attic with a vase, 101 in a cornice with dentils;
 *  - 103: a narrow plastered bay full of carving (door, arched window, a railed opening under the cornice) beside three windows in
 *    black brick, one white attic over both.
 * Rear walls and wings are inferred.
 */
const C = {h99: 'bronze', h101: 'red', h103: 'greyBrick', carved: 'sandstone', cream: 'ochre', foot: 'blue', leaf: 'green', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), X = [0, 5.82, 11.45, 20.13];

export function buildKloveniersburgwal99103(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [-11.21, -9.793], [-21.29, 7.632]), all = (v: number): [number, number, number, number] => [v, v, v, v];
  const boxes: HipBox[] = [{s: [X[0], X[1]], d: [0, -14], levels: saddle(16.0, 17.2, 4)}, {s: [X[1], X[2]], d: [0, -13.2], levels: saddle(16.6, 17.4, 4)}, {s: [X[2], X[3]], d: [0, -15], levels: [{y: 13.95, in: all(0)}, {y: 14.9, in: [3, 1.4, 3, 1.4]}]},
    {s: [X[0] + 0.03, X[2] - 0.6], d: [-14.03, -24.6], levels: [{y: 10, in: all(0)}]}, {s: [X[2] + 0.03, 19.7], d: [-15.03, -25], levels: [{y: 9, in: all(0)}]}];
  const L = (i: number) => line(P(X[i], 0), P(X[i + 1], 0)), grid = (cols: number[], w: number, ys: V2[], o: (y: V2) => Win['o']): Win[] => cols.flatMap(s => ys.map(y => at(s, w, y, o(y))));
  const S = (t: BuildingTools, F: FR) => (s: number, y: number, w: number, h: number, d: number, c: Col, out = 0) => slab(t, F.f, s, y, w, h, d, c, out);
  /** a white door case from the stoop at `y0` to its cornice at 6.4 m, a light over the door */
  const doorCase = (t: BuildingTools, F: FR, c: number, w: number, y0: number, head: number) => { const s = S(t, F); for (const g of [-1, 1]) { s(c + g * (w / 2 - 0.17), y0, 0.34, 5.92 - y0, 0.18, C.white); s(c + g * (w / 2 - 0.17), y0, 0.42, 0.34, 0.24, C.white); s(c + g * (w / 2 - 0.17), 5.6, 0.42, 0.12, 0.25, C.white); } s(c, head, w - 0.68, 0.18, 0.1, C.white); s(c, 5.52, w - 0.68, 0.4, 0.1, C.white); s(c, 5.92, w, 0.22, 0.2, C.white); for (const g of [-0.7, -0.25, 0.25, 0.7]) s(c + g, 6.1, 0.13, 0.16, 0.42, C.white); s(c, 6.24, w + 0.1, 0.16, 0.54, C.white); };

  // ---- 99
  const c9 = [1.1, 2.86, 4.66], r9: V2[] = [[6.68, 9.14], [10.06, 11.92], [13.1, 14.42]], d9: Win = at(4.72, 1.0, [1.9, 3.98], DOORD());
  const f9 = front('s300a', L(0), [[2.14, C.foot], [99, C.h99]], [...grid(c9, 1.2, r9.slice(0, 2), y => SASH(4, y[1] - y[0] > 2 ? 8 : 6)), ...grid([c9[0], c9[2]], 1.2, [r9[2]], () => SASH(4, 4)), at(c9[1], 1.2, [12.6, 14.42], SASH(2, 2)), ...grid(c9.slice(0, 2), 1.2, [[2.42, 5.52]], () => SASH(4, 9)), d9, at(4.72, 0.92, [4.3, 5.42], SASHD(1, 1)), at(1.24, 1.5, [0.18, 1.72], DOORD()), at(2.8, 0.9, [0.9, 1.62], SASHD(4, 1))], (t, F) => {
    const s = S(t, F); for (const c of c9) for (const y of [...(c === c9[2] ? [] : [[2.42, 5.52] as V2]), ...r9]) { const q: V2 = y === r9[2] && c === c9[1] ? [12.6, 14.42] : y; surround(t, F, c, 1.2, q, C.white); if (q[1] - q[0] > 2) s(c, (q[0] + q[1]) / 2 - 0.05, 1.08, 0.11, 0.07, C.white, -0.1); fan(t, F, c, y[1] + 0.12, 1.28, C.h99, 0.28); }
    longBand(t, F, 0, 3.7, 2.14, 2.28, 0.08, C.hard); doorLeaf(t, F, d9, C.leaf); doorLeaf(t, F, at(1.24, 1.5, [0.18, 1.72], DOORD()), C.leaf); doorCase(t, F, 4.74, 2.08, 1.82, 3.98); ribbon(t, F, Array.from({length: 13}, (_, k): V2 => [4.72 - 0.22 * Math.cos(k * Math.PI / 6), 4.86 + 0.4 * Math.sin(k * Math.PI / 6)]), 0.04, 0.05, C.white, -0.1); s(4.72, 4.38, 0.04, 0.98, 0.05, C.white, -0.1);
    wallAnchors(t, F, [9.5, 12.3].flatMap(y => [0.24, 1.98, 3.76, 5.56].map((q): V2 => [q, y])), C.iron, 0.45);
    // cornice and the curved attic with its vase
    longBand(t, F, 0, F.len, 14.96, 15.1, 0.14, C.cream); longBand(t, F, 0, F.len, 15.1, 15.66, 0.08, C.cream); longBand(t, F, 0, F.len, 15.66, 15.84, 0.3, C.cream); longBand(t, F, 0, F.len, 15.84, 16.04, 0.48, C.cream);
    const a = F.len / 2, up: V2[] = [[2.66, 0], [2.66, 0.66], [2.3, 0.74], [2.0, 0.6], [1.6, 0.72], [1.35, 1.02], [0.95, 1.2], [0.5, 1.28]]; poly(t, F.f, a, 16.04, [[-2.66, 0], ...up, ...up.slice().reverse().filter(p => p[1] > 0).map(([x, y]): V2 => [-x, y])], 0.3, C.cream, -0.28); ribbon(t, F, [...up.slice(1).map(([x, y]): V2 => [a - x, 16.04 + y]), ...up.slice(1).reverse().map(([x, y]): V2 => [a + x, 16.04 + y])], 0.12, 0.42, C.cream, -0.32); for (const g of [-1, 1]) { lump(t, F, a + g * 2.4, 16.98, 0.14, 0.24, 0.24, C.cream, -0.24); lump(t, F, a + g * 0.9, 16.62, 0.5, 0.16, 0.06, C.cream, 0.02, -g * 0.25); } disc(t, F.f, a, 16.7, 0.24, 0.08, C.cream, 0.02);
    s(a, 17.36, 0.4, 0.16, 0.3, C.cream, -0.26); lump(t, F, a, 17.74, 0.24, 0.24, 0.26, C.cream, -0.24); s(a, 17.92, 0.56, 0.1, 0.3, C.cream, -0.26); lump(t, F, a, 18.16, 0.13, 0.2, 0.2, C.cream, -0.21);
    // the stoop both doors share, stairs to the left and the right
    const y0 = 1.76, x0 = 3.68, x1 = 7.92, n = 9, go = 0.27, rise = y0 / n; s((x0 + x1) / 2, 0, x1 - x0, y0 - 0.14, 1.1, C.hard); s((x0 + x1) / 2, y0 - 0.14, x1 - x0 + 0.06, 0.14, 1.2, C.hard); s(7.12, 0.04, 1.3, 1.16, 0.05, C.leaf, 1.1); s(7.12, 1.2, 1.5, 0.12, 0.07, C.cream, 1.1);
    for (const [e, g, m] of [[x0, -1, 7], [x1, 1, 7]] as [number, number, number][]) { for (let k = 1; k <= m; k++) s(e + g * go * (k - 0.5), 0, go, y0 - rise * k, 1.06, C.hard); const z = e + g * go * m, yz = y0 - rise * m; for (const [q, y] of [[e, y0], [z, yz]]) s(q, y, 0.07, 0.96, 0.07, C.iron, 1.0); const q: V2[] = [[e, y0 + 0.88], [z, yz + 0.88], [z, yz + 0.95], [e, y0 + 0.95]]; poly(t, F.f, 0, 0, g > 0 ? q : q.reverse(), 0.06, C.iron, 1.0); }
    s((x0 + x1) / 2, y0 + 0.9, x1 - x0, 0.06, 0.06, C.iron, 1.02); s((x0 + x1) / 2, y0 + 0.45, x1 - x0, 0.04, 0.05, C.iron, 1.02); for (const q of [5.82]) s(q, y0, 0.07, 0.96, 0.07, C.iron, 1.0);
  });

  // ---- 101
  const c1 = [1.3, 3.02, 4.8], r1: V2[] = [[6.92, 9.02], [10.38, 11.96], [13.0, 14.5]], d1: Win = at(1.24, 1.16, [1.9, 4.1], DOORD());
  const f1 = front('s300b', L(1), [[2.14, C.foot], [99, C.h101]], [...grid(c1, 1.14, r1, () => SASHD(1, 2)), ...grid(c1.slice(1), 1.14, [[2.42, 5.44]], () => SASHD(1, 2)), d1, at(1.24, 1.08, [4.32, 5.44], SASHD(1, 1)), at(4.8, 1.2, [0.44, 1.56], SASHD(1, 2))], (t, F) => {
    const s = S(t, F); for (const c of c1) for (const y of [...(c === c1[0] ? [] : [[2.42, 5.44] as V2]), ...r1]) { surround(t, F, c, 1.14, y, C.cream); fan(t, F, c, y[1] + 0.12, 1.22, C.h101, 0.28); } longBand(t, F, 2.2, F.len, 2.14, 2.28, 0.08, C.hard); surround(t, F, 4.8, 1.2, [0.44, 1.56], C.cream);
    doorLeaf(t, F, d1, C.leaf); doorCase(t, F, 1.24, 2.1, 1.82, 4.1); for (const g of [-1, 1]) for (const z of [-1, 1]) ribbon(t, F, Array.from({length: 7}, (_, k): V2 => [1.24 + g * (0.5 - 0.5 * Math.sin(k * Math.PI / 6)), 4.88 + z * 0.5 * Math.cos(k * Math.PI / 6)]), 0.035, 0.05, C.iron, -0.1);
    wallAnchors(t, F, [9.5, 12.35].flatMap(y => [0.4, 2.16, 3.9, 5.4].map((q): V2 => [q, y])), C.iron, 0.45);
    longBand(t, F, 0, F.len, 15.06, 15.2, 0.14, C.cream); longBand(t, F, 0, F.len, 15.2, 16.0, 0.08, C.cream); longBand(t, F, 0, F.len, 16.0, 16.12, 0.16, C.cream); for (let k = 0; k < 20; k++) s(0.18 + k * (F.len - 0.36) / 19, 16.12, 0.15, 0.17, 0.26, C.cream); longBand(t, F, 0, F.len, 16.29, 16.44, 0.4, C.cream); longBand(t, F, 0, F.len, 16.44, 16.66, 0.54, C.cream); for (const q of [0.2, F.len - 0.2]) { s(q, 15.0, 0.28, 1.1, 0.22, C.cream); lump(t, F, q, 15.8, 0.14, 0.3, 0.32, C.cream); }
    s(2.98, 16.66, 0.8, 0.5, 1.4, C.h101, -1.7); poly(t, F.f, 2.98, 17.16, [[-0.55, 0], [0.55, 0], [0, 0.5]], 1.5, C.slate, -1.75); s(2.98, 17.2, 0.16, 0.18, 1.2, C.cream, -0.6);
  });

  // ---- 103: the carved bay and the black brick
  const bay = 1.2, W = 2.4, c3 = [3.7, 5.46, 7.34], r3: V2[] = [[2.26, 5.22], [6.3, 8.46], [9.2, 11.02]], top: V2 = [12.08, 13.16], d3: Win = at(bay, 1.22, [1.42, 3.78], DOORD()), l3 = X[3] - X[2];
  const f3 = front('s300c', L(2), [[2.0, C.hard], [99, C.h103]], [...grid(c3, 1.24, r3, () => SASHD(1, 2)), ...c3.map(s => at(s, 1.2, top, SASHD(2, 1))), d3, at(bay, 1.22, [4.12, 5.3], SASHD(1, 1)), at(bay, 1.22, [6.5, 8.7], SASHD(1, 3), {head: {spring: 8.3, segmental: true}} as Partial<Win>), at(bay, 1.24, [12.2, 13.2], SASHD(1, 1), {head: {spring: 12.96, segmental: true}} as Partial<Win>), ...[3.7, 5.46].map(s => at(s, 1.24, [0.5, 1.84], SASHD(2, 2))), at(7.34, 1.24, [0.12, 1.84], DOORD(1.34))], (t, F) => {
    const s = S(t, F); for (const c of c3) for (const y of r3) { surround(t, F, c, 1.24, y, C.cream); fan(t, F, c, y[1] + 0.12, 1.32, C.h103, 0.26); } for (const c of c3.slice(0, 2)) surround(t, F, c, 1.24, [0.5, 1.84], C.cream); for (const g of [-1, 1]) s(7.34 + g * 0.67, 0.1, 0.1, 1.74, 0.05, C.cream); s(7.34, 1.84, 1.44, 0.08, 0.05, C.cream); longBand(t, F, W, l3, 2.0, 2.12, 0.08, C.hard); wallAnchors(t, F, [5.6, 8.95].flatMap(y => [2.74, 4.58, 6.4, l3 - 0.3].map((q): V2 => [q, y])), C.iron, 0.5);
    // the plastered bay, 7 cm proud: its field round four openings
    const B = (y0: number, y1: number, w = 1.22) => { for (const g of [-1, 1]) s(bay + g * (w / 2 + (W - w) / 4), y0, (W - w) / 2, y1 - y0, 0.08, C.carved); }, A = (y0: number, y1: number) => s(bay, y0, W, y1 - y0, 0.08, C.carved);
    B(1.3, 3.78); A(3.78, 4.12); B(4.12, 5.3); A(5.3, 6.5); B(6.5, 8.7); A(8.7, 11.9); doorLeaf(t, F, d3, C.leaf);
    for (const g of [-1, 1]) { s(bay + g * 0.94, 1.34, 0.36, 0.5, 0.2, C.carved); s(bay + g * 0.94, 1.84, 0.28, 3.6, 0.15, C.carved); s(bay + g * 0.94, 3.0, 0.14, 0.9, 0.07, C.hard, 0.13); lump(t, F, bay + g * 0.94, 5.1, 0.12, 0.24, 0.2, C.carved, 0.1); s(bay + g * 0.98, 5.44, 0.4, 0.6, 0.18, C.carved); s(bay + g * 0.96, 6.04, 0.62, 0.12, 0.42, C.carved); s(bay + g * 0.9, 6.5, 0.24, 2.3, 0.14, C.carved); lump(t, F, bay + g * 0.92, 7.0, 0.18, 0.28, 0.14, C.carved, 0.12); lump(t, F, bay + g * 0.92, 7.42, 0.1, 0.2, 0.12, C.carved, 0.12); lump(t, F, bay + g * 0.92, 8.72, 0.13, 0.22, 0.2, C.carved, 0.12); }
    s(bay, 3.8, 1.7, 0.12, 0.26, C.carved); s(bay, 3.96, 1.5, 0.08, 0.18, C.carved); const bow = (y: number, w: number, h: number, th: number, d: number) => ribbon(t, F, Array.from({length: 11}, (_, k): V2 => [bay - w / 2 + k * w / 10, y + h * Math.sin(k * Math.PI / 10)]), th, d, C.carved, 0); bow(5.42, 1.4, 0.12, 0.1, 0.18); bow(6.08, 1.5, 0.28, 0.13, 0.44); bow(8.78, 1.7, 0.42, 0.16, 0.34);
    for (const [x, y, r, q] of [[0, 5.84, 0.24, 0.16], [0.36, 5.8, 0.18, 0.11], [0, 9.52, 0.32, 0.24], [0.42, 9.44, 0.24, 0.13], [0.66, 9.68, 0.15, 0.2], [0, 10.1, 0.2, 0.3], [0.32, 10.3, 0.16, 0.24], [0.6, 10.34, 0.22, 0.1], [0, 10.86, 0.3, 0.14], [0.42, 11.2, 0.12, 0.26], [0, 11.42, 0.18, 0.28], [0.72, 11.5, 0.2, 0.12]] as [number, number, number, number][]) for (const g of x ? [-1, 1] : [1]) lump(t, F, bay + g * x, y, r, q, 0.1, C.carved, 0.07, -g * 0.3);
    bow(10.5, 1.9, 0.3, 0.12, 0.24); for (const g of [-1, 1]) lump(t, F, bay + g * 1.0, 10.48, 0.18, 0.16, 0.22, C.carved, 0.06);
    s(bay, 1.0, W, 0.24, 1.25, C.hard); s(bay, 0, W - 0.1, 1.0, 1.15, C.hard); s(bay, 0.04, 1.3, 0.86, 0.05, C.dark, 1.15); s(bay, 1.24, W, 0.12, 0.5, C.hard); for (let k = 1; k <= 5; k++) s(W + 0.27 * (k - 0.5), 0, 0.27, 1.24 - k * 0.206, 1.15, C.hard); for (const q of [0.1, W - 0.05]) s(q, 1.24, 0.08, 1.05, 0.08, C.iron, 1.12); s(bay, 2.2, W, 0.07, 0.07, C.iron, 1.12); s(bay, 1.72, W, 0.05, 0.05, C.iron, 1.12);
    // the white attic over both
    longBand(t, F, 0, l3, 11.6, 11.76, 0.18, C.cream); longBand(t, F, 0, l3, 11.76, 12.0, 0.3, C.cream); const gaps: V2[] = [[0, bay - 0.64], [bay + 0.64, 3.08], [4.32, 4.84], [6.08, 6.72], [7.96, l3]]; for (const [x0, x1] of gaps) { s((x0 + x1) / 2, 12.0, x1 - x0, 1.5, 0.12, C.cream); if (x1 - x0 > 0.9) s((x0 + x1) / 2 + 0.1, 12.2, (x1 - x0) * 0.5, 1.0, 0.06, C.cream, 0.12); } for (let k = 0; k < 6; k++) lump(t, F, bay - 0.5 + k * 0.2, 12.44, 0.06, 0.24, 0.12, C.cream, -0.02); s(bay, 12.66, 1.3, 0.08, 0.16, C.cream, -0.02);
    longBand(t, F, 0, l3, 13.3, 13.52, 0.18, C.cream); longBand(t, F, 0, l3, 13.52, 13.7, 0.36, C.cream); longBand(t, F, 0, l3, 13.7, 13.98, 0.56, C.cream); poly(t, F.f, 5.5, 13.98, [[-0.75, 0], [0.75, 0], [0, 0.95]], 1.3, C.slate, -1.7);
  });
  const N0 = L(0).N;
  raiseBoxes(b, raw, hipBoxes(P, boxes), [f9, f1, f3], {wall: C.h99, roof: C.slate, ledge: C.white, frame: C.frame, walls: [C.h99, C.h101, C.h103, C.h99, C.h103]}, w => w.n[0] * N0[0] + w.n[1] * N0[1] > -0.9);
}
