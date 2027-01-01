import type {BuildingTools} from './cultural-builders';
import {disc, poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {front, line, SLIM, windowKinds} from './canal-monument-row-kit';
import {gableSeat, scrollNeckGable, type V2} from './canal-gables';
import {at, dormer, entablature, fan, quayRow, raiseRow, ribbon, surround, urn, wallAnchors, type RowSource} from './quay-row-kit';
import source from './brouwersgracht-82-86-footprints.json';

/**
 * Brouwersgracht 82-86 (monument ensemble Brouwersgracht 82-120, 2026-12-23): the three houses east of the Binnen Brouwersstraat and that
 * street's side of 86. Measured on rectified municipal panoramas (the quay on b_20241121_1354_Track01, November 2024). From the left:
 *  - 86: blue-black brick, a neck gable with white carved wings and vases, a tall wooden front; on the side street a porch over a stair, round
 *    windows, a wedge dormer and a white boarded shed at the corner. It stands a metre before its neighbours;
 *  - 84: the same dark brick four floors high, light blue sills, a tall cornice with consoles; 82: white plaster with masks over the windows.
 * Rear walls are inferred; the climbing plants and the street sign before the porch are left out.
 */
const C = {black: 'pink', cream: 'ochre', plaster: 'sandstone', foot: 'blue', sky: 'gold', leaf: 'green', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark, SLIM);

export function buildBrouwersgracht8286(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow({...raw, nativeRings: []}, [1.24, 4.331], [9.816, 7.464]);
  const corner: V2 = [-4.02, 3.528], back: V2 = [1.324, -5.757], quay86: V2 = [0.711, 5.359], in84: V2 = [1.24, 4.331], in82: V2 = [5.48, 5.971], shedIn: V2 = [-3.016, 1.783], shedOut: V2 = [-4.056, 1.184], shedQuay: V2 = [-5.139, 3.095];
  const rings: V2[][] = [
    [corner, quay86, in84, [5.363, -3.678], back],
    [in84, in82, [11.665, -6.043], [7.429, -7.692], [5.363, -3.678]],
    // 82 without the wing behind its yard
    [in82, [9.816, 7.464], [14.118, -1.551], [12.048, -2.539], [13.398, -5.369], [11.665, -6.043]],
    [corner, shedIn, shedOut, shedQuay],
  ];
  const L86 = line(corner, quay86), L84 = line(in84, in82), L82 = line(in82, [9.816, 7.464]), S86 = line(back, corner), SS = line(shedOut, shedQuay), SQ = line(shedQuay, corner);
  const heads = (t: BuildingTools, F: FR, ss: number[], w: number, ys: V2[], sill: Col = C.white) => { for (const s of ss) for (const y of ys) { surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.1, C.black, 0.24); if (sill !== C.white) slab(t, F.f, s, y[0] - 0.14, w + 0.26, 0.18, 0.18, sill, 0); } };
  const pui = (t: BuildingTools, F: FR, s0: number, s1: number, y: number) => { longBand(t, F, s0, s1, y, y + 0.14, 0.12, C.cream); longBand(t, F, s0, s1, y + 0.14, y + 0.24, 0.24, C.cream); longBand(t, F, s0, s1, y + 0.24, y + 0.36, 0.38, C.cream); };

  // ---- 86 on the quay: twin glazed doors and two tall lights in one wooden front, over it six windows and the neck gable
  const l86 = L86.L, a86 = 2.6, b86 = [1.02, a86, 4.1], y86: V2[] = [[6.0, 7.72], [8.62, 10.0]];
  const f86 = front('n337', L86, [[99, C.black]], [...b86.flatMap(s => y86.map((y, k) => at(s, 1.08, y, SASHD(3, k ? 2 : 4)))), at(1.24, 1.24, [0.56, 4.92], DOORD(2.08, 2.74)), at(2.92, 1.14, [1.5, 4.92], SASHD(2, 4)), at(4.22, 1.14, [1.5, 4.92], SASHD(2, 4))], (t, F) => {
    heads(t, F, b86, 1.08, y86); pui(t, F, 0.04, l86, 5.16);
    for (const [s, w] of [[0.47, 0.22], [2.12, 0.28], [3.57, 0.12], [4.93, 0.2]]) slab(t, F.f, s, 0.5, w, 4.66, 0.12, C.cream, 0); slab(t, F.f, 1.24, 4.96, 1.4, 0.2, 0.1, C.cream, 0); slab(t, F.f, 3.57, 4.96, 2.64, 0.2, 0.1, C.cream, 0);
    slab(t, F.f, 1.24, 3.5, 1.26, 0.16, 0.08, C.cream, 0); slab(t, F.f, 1.24, 2.66, 1.26, 0.12, 0.08, C.cream, 0); for (const s of [2.92, 4.22]) slab(t, F.f, s, 3.56, 1.16, 0.12, 0.08, C.cream, 0);
    // the light over the doors: crossing ovals; panelled leaves with tall panes
    for (const s of [0.94, 1.24, 1.54]) ringSlab(t, F.f, s, 3.14, 0.22, 0.27, 0.05, C.iron, -0.11);
    for (const x of [-0.3, 0.3]) { slab(t, F.f, 1.24 + x, 1.3, 0.34, 1.2, 0.05, C.white, -0.1); slab(t, F.f, 1.24 + x, 0.74, 0.36, 0.36, 0.05, C.leaf, -0.1); }
    slab(t, F.f, 3.6, 1.34, 2.5, 0.16, 0.16, C.cream, 0); slab(t, F.f, 4.24, 0.56, 1.2, 0.74, 0.08, C.white, 0); slab(t, F.f, 1.24, 0, 1.6, 0.5, 0.62, C.foot, 0); slab(t, F.f, 1.24, 0, 1.7, 0.25, 0.92, C.foot, 0);
    // the cellar hatch, black boards with a white strip, sloping from the wall
    slab(t, F.f, 3.9, 0, 1.9, 0.42, 0.7, C.leaf, 0); slab(t, F.f, 3.9, 0.42, 0.08, 0.05, 0.7, C.white, 0); wallAnchors(t, F, [[0.3, 8.0], [1.82, 8.0], [3.36, 8.0], [4.88, 8.0], [0.3, 10.3], [1.82, 10.3], [3.36, 10.3], [4.88, 10.3]], C.iron, 0.4);
    scrollNeckGable(t, F.f, {x0: 0.03, x1: l86 - 0.03, axis: a86, neckHalf: 0.88, shoulderY: 11.3, clawTopY: 13.6, corniceY: 13.74, corniceH: 0.12, corniceHalf: 1.08, apexY: 14.6, thick: 0.44, crown: 'segment'}, {brick: C.black, stone: C.white, frame: C.frame, footY: 10.9, scroll: 0.4, wingTop: 0.3, crownHalf: 0.94, lights: [{s: a86, w: 0.94, y: [11.0, 12.16], head: 'flat', cols: 1, rows: 1, frame: C.dark, ring: {w: 0.08, c: C.white}}]});
    for (const [s0, s1] of [[0.02, 1.66], [3.54, l86 - 0.02]]) longBand(t, F, s0, s1, 11.1, 11.3, 0.16, C.white); for (const s of [0.42, l86 - 0.42]) urn(t, F, s, 12.06, 0.62, 0.17, C.white, -0.1); drawHoistBeam(t, F, a86, 13.1, {c: C.white, reach: 1.7, out: 0.08});
  });

  // ---- 86 in the Binnen Brouwersstraat
  const c86 = [1.42, 3.93], ys: V2[] = [[4.0, 5.48], [6.76, 8.16], [9.26, 10.4]];
  const f86s = front('w240', S86, [[99, C.black]], [...c86.flatMap(s => ys.map(y => at(s, 1.16, y, SASHD(3, 3)))), at(2.44, 0.94, [1.5, 2.72], SASHD(2, 2)), at(3.5, 0.94, [1.5, 2.72], SASHD(2, 2)), at(4.98, 0.8, [0.36, 2.72], DOORD(2.2)), at(6.42, 0.84, [2.3, 4.34], DOORD(1.9)), at(6.28, 0.8, [4.98, 5.44], SASHD(2, 1))], (t, F) => {
    for (const s of c86) for (const y of ys) { surround(t, F, s, 1.16, y, C.white); slab(t, F.f, s, y[1] + 0.12, 1.5, 0.12, 0.16, C.white, 0); } surround(t, F, 6.28, 0.8, [4.98, 5.44], C.white);
    for (const y of [9.52, 7.42]) { ringSlab(t, F.f, 6.05, y, 0.34, 0.44, 0.07, C.iron, 0); disc(t, F.f, 6.05, y, 0.34, 0.045, C.dark, 0); for (const g of [-1, 1]) ribbon(t, F, [[6.05 - 0.23, y - 0.23 * g], [6.05 + 0.23, y + 0.23 * g]], 0.05, 0.05, C.hard, 0.05); }
    // the workshop window and door under one white head
    for (const s of [1.88, 2.97, 4.06]) slab(t, F.f, s, 1.42, 0.12, 1.36, 0.09, C.white, 0); slab(t, F.f, 2.97, 1.32, 2.4, 0.12, 0.14, C.white, 0); slab(t, F.f, 3.6, 2.78, 3.7, 0.14, 0.12, C.white, 0); slab(t, F.f, 4.98, 0, 1.0, 0.32, 0.4, C.hard, 0);
    // the porch: a brick landing with a light, black boards edged white, two posts, a flat roof and the stair down beside it
    slab(t, F.f, 6.42, 0, 1.7, 2.2, 1.14, C.black, 0); slab(t, F.f, 6.42, 2.2, 1.78, 0.1, 1.2, C.white, 0); slab(t, F.f, 6.42, 2.3, 1.7, 0.9, 0.07, C.leaf, 1.07); slab(t, F.f, 6.42, 3.2, 1.78, 0.1, 0.13, C.white, 1.04); slab(t, F.f, 6.42, 1.2, 0.66, 0.74, 0.05, C.white, 1.14); slab(t, F.f, 6.42, 1.28, 0.5, 0.58, 0.04, C.dark, 1.19);
    for (const s of [5.62, 8.56]) slab(t, F.f, s, s < 6 ? 3.3 : 0, 0.1, s < 6 ? 1.42 : 4.72, 0.1, C.white, 1.04); slab(t, F.f, 7.1, 4.72, 3.2, 0.14, 1.3, C.white, 0); slab(t, F.f, 7.1, 4.86, 3.26, 0.06, 1.36, C.hard, 0);
    for (let k = 1; k < 9; k++) slab(t, F.f, 7.27 + 0.14 * (k - 0.5), 0, 0.14, 2.2 - 0.245 * k, 1.06, C.hard, 0); ribbon(t, F, [[7.3, 3.2], [8.5, 1.1]], 0.07, 0.07, C.white, 1.06);
    slab(t, F.f, 0.24, 0.1, 0.1, 10.8, 0.1, C.foot, 0); for (const [y0, y1, d] of [[10.92, 11.16, 0.1], [11.16, 11.28, 0.26], [11.28, 11.42, 0.4]]) longBand(t, F, 0, F.len - 0.5, y0, y1, d, C.white);
    dormer(t, F, 5.1, 11.5, 1.24, 1.5, {trim: C.white, frame: C.frame, dark: C.dark}, {deep: 2.4, out: 0});
  });
  /** The shed's white boards: narrow strips under a plain edge. */
  const boards = (t: BuildingTools, F: FR, y0: number, y1: number, skip: V2 = [9, 9]) => { const n = Math.round(F.len / 0.2); for (let k = 0; k < n; k++) { const s = (k + 0.5) * F.len / n; if (s < skip[0] || s > skip[1]) slab(t, F.f, s, y0, F.len / n - 0.035, y1 - y0, 0.05, C.white, 0); } };
  const shedS = front('w240', SS, [[0.5, C.foot], [99, C.cream]], [at(0.9, 0.96, [1.72, 2.86], SASHD(3, 3))], (t, F) => { surround(t, F, 0.9, 0.96, [1.72, 2.86], C.white); boards(t, F, 0.5, 2.98, [0.2, 1.6]); slab(t, F.f, 0.9, 0.56, 1.1, 0.82, 0.06, C.leaf, 0); longBand(t, F, 0, F.len, 3.0, 3.12, 0.14, C.white); });
  const shedQ = front('n337', SQ, [[0.5, C.foot], [99, C.cream]], [], (t, F) => boards(t, F, 0.5, 2.98));

  // ---- 84
  const l84 = L84.L, b84 = [0.82, 2.3, 3.78], y84: V2[] = [[4.3, 6.1], [6.84, 8.72], [9.78, 11.42], [12.52, 13.82]];
  const f84 = front('n339', L84, [[1.06, C.hard], [99, C.black]], [...b84.flatMap(s => y84.map((y, k) => at(s, 1.02, y, SASHD(2, k > 2 ? 2 : 4)))), at(0.62, 0.66, [0.62, 3.36], DOORD(2.04)), at(1.44, 0.66, [0.62, 3.36], DOORD(2.04)), at(2.72, 0.94, [1.36, 3.42], SASHD(2, 3)), at(3.82, 0.94, [1.36, 3.42], SASHD(2, 3)), at(3.3, 1.1, [0.08, 0.98], SASHD(2, 1))], (t, F) => {
    heads(t, F, b84, 1.02, y84, C.sky);
    for (const s of [0.18, 1.03, 1.9, 2.18, 3.27, 4.4]) slab(t, F.f, s, 0.6, s === 1.03 ? 0.12 : 0.16, 2.94, 0.12, C.cream, 0); for (const s of [0.62, 1.44]) slab(t, F.f, s, 2.6, 0.68, 0.14, 0.08, C.cream, 0); slab(t, F.f, 3.27, 1.16, 2.36, 0.16, 0.18, C.cream, 0); longBand(t, F, 0, l84, 3.54, 3.72, 0.12, C.cream); longBand(t, F, 0, l84, 3.72, 3.88, 0.28, C.cream);
    for (const s of [2.72, 3.82]) for (let k = 0; k < 5; k++) slab(t, F.f, s - 0.32 + k * 0.16, 1.32, 0.15, 0.2 + 0.07 * ((k * 3) % 4), 0.2, C.leaf, 0.12);
    for (const s of [0.18, 1.9]) { slab(t, F.f, s, 2.92, 0.05, 0.05, 0.36, C.iron, 0.12); slab(t, F.f, s, 2.5, 0.2, 0.36, 0.2, C.iron, 0.28); slab(t, F.f, s, 2.86, 0.28, 0.06, 0.28, C.iron, 0.24); } slab(t, F.f, 1.03, 0, 1.8, 0.56, 0.6, C.foot, 0); slab(t, F.f, 1.03, 0, 1.9, 0.28, 0.9, C.foot, 0); wallAnchors(t, F, [6.4, 9.1, 11.8].flatMap(y => [0.14, 1.56, 3.04, 4.44].map((s): V2 => [s, y])), C.iron, 0.4);
    entablature(t, F, [14.9, 15.9, 16.7], C.white, {proj: 0.6, dentils: 0.2}); for (const s of [0.24, l84 - 0.24]) { slab(t, F.f, s, 14.9, 0.26, 1.2, 0.34, C.white, 0); slab(t, F.f, s, 14.7, 0.18, 0.2, 0.22, C.white, 0); }
  });

  // ---- 82
  const l82 = L82.L, b82 = [0.92, 2.22, 3.6], y82: V2[] = [[5.12, 6.74], [7.78, 9.34], [10.28, 11.46]];
  const f82 = front('n341', L82, [[1.2, C.cream], [99, C.plaster]], [...b82.flatMap(s => y82.map((y, k) => at(s, 0.92, y, SASHD(2, k > 1 ? 1 : 2)))), at(0.86, 0.8, [0.78, 3.92], DOORD(2.24)), at(2.16, 1.0, [1.56, 4.08], SASHD(1, 2)), at(3.64, 1.24, [1.56, 4.08], SASHD(1, 2)), at(2.16, 0.9, [0.1, 0.84], SASHD(1, 1)), at(3.64, 1.1, [0.1, 0.84], SASHD(2, 1))], (t, F) => {
    for (const s of b82) for (const y of y82) { slab(t, F.f, s, y[0] - 0.12, 1.12, 0.12, 0.12, C.white, 0); slab(t, F.f, s, y[1] + 0.02, 1.06, 0.1, 0.06, C.white, 0); }
    // a mask on a small console over each window
    for (const s of b82) for (const y of y82) { disc(t, F.f, s, y[1] + 0.4, 0.13, 0.13, C.cream, 0); poly(t, F.f, s, y[1] + 0.12, [[-0.05, 0], [0.05, 0], [0.12, 0.2], [-0.12, 0.2]], 0.1, C.cream, 0); poly(t, F.f, s, y[1] + 0.5, [[-0.18, 0], [0.18, 0], [0.1, 0.12], [0, 0.07], [-0.1, 0.12]], 0.16, C.cream, 0); }
    // joints in the plaster of the piers
    for (const [s, w] of [[0.18, 0.34], [1.57, 0.24], [2.91, 0.3], [l82 - 0.2, 0.36]]) for (let k = 0; k < 11; k++) slab(t, F.f, s, 5.2 + k * 0.6, w, 0.03, 0.045, C.hard, 0); wallAnchors(t, F, [7.1, 9.7].flatMap(y => [0.22, 2.91, l82 - 0.22].map((s): V2 => [s, y])), C.iron, 0.5);
    for (const [s, w] of [[0.24, 0.3], [1.44, 0.28], [2.84, 0.26], [l82 - 0.13, 0.24]]) slab(t, F.f, s, 0.76, w, 3.58, 0.12, C.cream, 0); slab(t, F.f, 0.86, 3.02, 0.84, 0.12, 0.08, C.cream, 0); longBand(t, F, 1.3, l82, 1.36, 1.52, 0.18, C.cream); for (const [s, w] of [[2.16, 0.9], [3.64, 1.14]]) { slab(t, F.f, s, 0.94, w, 0.34, 0.06, C.white, 0); slab(t, F.f, s, 1.54, 0.6, 0.18, 0.2, C.foot, 0.18); for (let k = 0; k < 4; k++) slab(t, F.f, s - 0.22 + 0.15 * k, 1.72, 0.13, 0.16 + 0.08 * (k % 2), 0.16, C.leaf, 0.2); }
    longBand(t, F, 0, l82, 4.34, 4.5, 0.12, C.cream); longBand(t, F, 0, l82, 4.5, 4.62, 0.24, C.cream); longBand(t, F, 0, l82, 4.62, 4.76, 0.36, C.cream); slab(t, F.f, 0.86, 0, 1.0, 0.72, 0.6, C.foot, 0); slab(t, F.f, 0.86, 0, 1.1, 0.36, 0.9, C.foot, 0);
    entablature(t, F, [12.0, 12.62, 13.26], C.white, {proj: 0.6, dentils: 0.2}); for (const s of [0.3, l82 - 0.3]) { slab(t, F.f, s, 11.96, 0.3, 0.8, 0.4, C.white, 0); slab(t, F.f, s, 11.72, 0.22, 0.24, 0.26, C.white, 0); }
  });

  const seat = {across: true, acrossOnFront: true, steps: [gableSeat(corner, quay86, 10.9)]};
  raiseRow(b, raw, q, rings, {
    0: {street: {a: L86.A, n: L86.N}, depth: 14, eaves: 11.2, ridge: 13.4, ...seat}, 1: {street: {a: L84.A, n: L84.N}, depth: 10.6, eaves: 16.4, ridge: 16.8, run: 3, rear: 9}, 2: {street: {a: L82.A, n: L82.N}, depth: 9.4, eaves: 12.9, ridge: 13.3, run: 3, rear: 8}, 3: {street: {a: SS.A, n: SS.N}, depth: 2, eaves: 3.1, ridge: 3.5, backEaves: 3.45},
  }, {walls: [C.black, C.black, C.plaster, C.cream], roof: C.slate, ledge: C.white, frame: C.frame, doors: [null, C.leaf, C.leaf, C.leaf, C.leaf, C.leaf], plainLeaves: true}, [f86, f86s, f84, f82, shedS, shedQ], [L86, S86, L84, L82, SS, SQ]);
}
