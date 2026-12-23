import type {BuildingTools} from './cultural-builders';
import {letters, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {corniceRun, scrollNeckGable} from './canal-gables';
import {archBand, dormer, entablature, fan, quayRow, raiseRow, ribbon, shopFrame, type RowSource} from './quay-row-kit';
import source from './haarlemmerstraat-34-44-footprints.json';

/**
 * Haarlemmerstraat 34-44 (building coverage block F, 2026-12-22): six shop houses on the north side between two alleys, 30 m of front,
 * with live shops on the street floor (David's yes of 22 December 2026).
 * Measured on rectified municipal panoramas, one for every 5 m of front (TMX7316010203-002310_pano_0000, September 2021, 5.2 m away),
 * at the scale where neighbouring photos agree (1.11); the top of 44 on the oblique view of 001631. House by house, from the left:
 *  - 44: dark brown brick, five floors, the neck gable of 1740 between white scrolled wings, a dark shop round the corner;
 *  - 42: red-brown brick under segment arches, black wall anchors, a tall cream cornice, white snack bar front;
 *  - 40: dark brown neck gable with garlands and two carved oval lights over a cream shop front of two floors;
 *  - 38: near-black neck gable with a white pediment;
 *  - 36: wine-red brick, grey-white cornice, white arched shop front, ivy up both edges;
 *  - 34: very dark brick, wide pointed gable with white toothing under a pale coping, black shop with white bars, grey plastered side.
 * The outline's cut corners at 34 and 44 are squared, as their upper floors are. Rear walls are inferred (no panorama reaches the courts).
 */
const C = {
  b44: 'bronze', b42: 'brick', b40: 'pink', b38: 'greyBrick', b36: 'red', b34: 'blue', cream: 'ochre', ivy: 'green', plaster: 'sandstone', mauve: 'gold', white: 'stone', hard: 'concrete',
  frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron', door: 'white',
} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD} = windowKinds(C.dark, C.dark);
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const shop = (s0: number, s1: number, y0: number, y1: number, sign?: [number, number], out = 0.12): Win => retailBay((s0 + s1) / 2, s1 - s0, [y0, y1], sign ? {signs: {main: {y0: sign[0], y1: sign[1], outM: out}}} : {});
/** brick heads and sills over a grid of windows */
const heads = (b: BuildingTools, F: FR, cols: number[], w: number, ys: [number, number][], head: Col, sill: Col = C.white) => {
  for (const s of cols) for (const [y0, y1] of ys) { fan(b, F, s, y1, w, head, 0.24); slab(b, F.f, s, y0 - 0.1, w + 0.12, 0.1, 0.11, sill, 0); }
};
const gable = (len: number, axis: number, neckHalf: number, shoulderY: number, clawTopY: number, corniceY: number, corniceH: number, corniceHalf: number, apexY: number) =>
  ({x0: 0.02, x1: len - 0.02, axis, neckHalf, shoulderY, clawTopY, corniceY, corniceH, corniceHalf, apexY, thick: 0.35, crown: 'segment' as const});

const TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
/** small panes over a shop: `n` dark lights between s0 and s1 */
const leaded = (b: BuildingTools, F: FR, s0: number, s1: number, y0: number, y1: number, n: number, out = 0) => {
  const w = (s1 - s0) / n; for (let k = 0; k < n; k++) slab(b, F.f, s0 + (k + 0.5) * w, y0, w - 0.1, y1 - y0, 0.05, C.dark, out);
};
/** a low iron balcony rail across an opening */
const rail = (b: BuildingTools, F: FR, s: number, w: number, y: number, h: number, c: Col = C.iron) => {
  for (const dy of [0, h]) slab(b, F.f, s, y + dy, w, 0.05, 0.06, c, 0.12); const n = Math.round(w / 0.17); for (let k = 0; k <= n; k++) slab(b, F.f, s - w / 2 + k * w / n, y, 0.03, h, 0.04, c, 0.13);
};

const {SASH: SASHM} = windowKinds(C.mauve, C.dark);
/** ivy: leaf clumps up a wavering stem between `s0` and `s1`, thinner towards the top */
const ivy = (b: BuildingTools, F: FR, s0: number, s1: number, y0: number, y1: number, n: number, lean: -1 | 1) => {
  for (let k = 0; k < n; k++) {
    const u = k / (n - 1), w = (s1 - s0) * (0.75 + 0.25 * Math.sin(k * 1.7)) * (1 - 0.45 * u * u), r = 0.17 + 0.07 * ((k * 5) % 4) / 3;
    const v = r * 1.2 + ((k * 0.618) % 1) * Math.max(0, w - r * 2.4), x = lean > 0 ? s0 + v : s1 - v;
    poly(b, F.f, x, y0 + (y1 - y0) * u, Array.from({length: 7}, (_, i): [number, number] => { const a = i * Math.PI * 2 / 7 + k, q = r * (i % 2 ? 1.2 : 0.8); return [q * Math.cos(a), q * Math.sin(a)]; }), 0.13 + 0.05 * (k % 3), C.ivy, 0);
  }
};

export function buildHaarlemmerstraat3444(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, A: [number, number] = [-21.96, -15.927], Z: [number, number] = [-0.507, 4.593], q = quayRow(raw, A, Z), {L0, P, settle, rings} = q;
  // BAG panden 0..5 = 34, 36, 38, 40, 42, 44; the cut corners squared
  rings[0] = settle([P(22.09, 0), P(29.68, 0), [6.2, -4.9], [0.3, -9.6]]); rings[5] = settle([P(0, -0.02), P(3.94, -0.02), ...raw.nativeRings[5].filter(p => p[1] < -25)]);
  // 38 and 36 start at the very point where the house to their left ends, so each party wall stays one line
  const end = (ring: number[][]) => Math.max(...ring.map(p => (p[0] - L0.A[0]) * L0.U[0] + (p[1] - L0.A[1]) * L0.U[1]));
  rings[2] = settle([...rings[2].slice(0, -2), P(end(rings[3]), -0.08), P(17.09, -0.08)]); rings[1] = settle([...rings[1].slice(0, -2), P(end(rings[2]), -0.08), P(22.09, -0.08)]);

  // ---- 44: 1740
  const H44 = q.house(rings[5], 0, 3.94), b44 = [1.05, 2.92], r44 = [pair(4.6, 6.4), pair(7.2, 9.1), pair(10.0, 11.95), pair(13.1, 14.4)], a44 = 2.02;
  const f44 = front('w204', H44.L, [[4.2, C.iron], [99, C.b44]], [...cells(b44, 1.28, r44, SASH(2, 3)), at(0.62, 0.8, [0.1, 2.9], DOOR(2.3)), shop(1.25, 3.6, 0.12, 3.4, [3.48, 3.92])], (t, F) => {
    shopFrame(t, F, [3.45, 3.95, 4.18], [[0.12, 0.2], [1.14, 0.16], [F.len - 0.14, 0.24]], {pier: C.iron, fascia: C.iron, cornice: C.iron}, {proj: 0.3}); heads(t, F, b44, 1.28, r44, C.b44);
    for (const [y0] of r44) for (const s of b44) rail(t, F, s, 1.2, y0 + 0.05, 0.42);
    for (const s of [0.18, 1.98, 3.74]) for (const y of [6.9, 9.6, 12.5]) slab(t, F.f, s, y, 0.06, 0.75, 0.07, C.iron, 0);
    scrollNeckGable(t, F.f, gable(F.len, a44, 1.02, 15.2, 17.1, 17.15, 0.16, 1.14, 18.1), {brick: C.b44, stone: C.white, frame: C.frame, scroll: 0.27, wingTop: 0.2, tympanum: C.b44, crownHalf: 1.0});
    faceWindow(t, F, a44, 15.45, 0.95, 0.9, 0.06, {frame: C.frame, dark: C.dark}); letters(t, F.f, '17', a44 - 0.62, 16.62, 0.06, 0.055, 0.03, C.white); letters(t, F.f, '40', a44 + 0.62, 16.62, 0.06, 0.055, 0.03, C.white); drawHoistBeam(t, F, a44, 17.35, {c: C.hard, reach: 1.7, out: 0.1});
  });
  const S44 = line([-13.9, -27.7], A), rs44 = [pair(5.2, 7.0), pair(7.8, 9.6), pair(10.6, 12.3)];
  const f44s = front('n304', S44, [[99, C.b44]], [...cells([1.0, 3.4], 1.15, rs44, SASH(2, 2)), at(8.4, 2.1, [5.2, 7.0], SASH(3, 2)), at(6.1, 0.95, [0.1, 2.4], DOOR(2.1)), ...cells([1.0, 3.4], 1.0, [pair(3.2, 4.4)], SASH(2, 1)), at(12.0, 3.0, [0.7, 3.4], SASHD(3, 1))], (t, F) => {
    heads(t, F, [1.0, 3.4], 1.15, rs44, C.b44); longBand(t, F, 10.2, F.len, 3.45, 4.15, 0.12, C.iron); corniceRun(t, F.f, 0.02, F.len - 0.02, 14.9, 0.2, 0.3, C.white);
    for (const s of [6.0, 8.4, 10.8]) poly(t, F.f, s, 8.7, Array.from({length: 12}, (_, k): [number, number] => [0.42 * Math.cos(k * Math.PI / 6), 0.42 * Math.sin(k * Math.PI / 6)]), 0.08, C.white, 0);
  });

  // ---- 42: segment arches and anchors
  const H42 = q.house(rings[4], 3.94, 7.9), b42 = [0.93, 2.62], r42 = [pair(4.35, 5.85), pair(7.0, 8.75), pair(9.9, 11.7)];
  const f42 = front('w204', H42.L, [[4.2, C.white], [99, C.b42]], [...cells(b42, 1.24, r42, SASH(2, 2)), at(0.82, 0.85, [0.1, 2.45], DOOR(2.35)), shop(1.42, 3.5, 0.12, 2.95, [3.17, 3.79])], (t, F) => {
    shopFrame(t, F, [3.0, 3.95, 4.18], [[0.18, 0.3], [1.33, 0.12], [F.len - 0.17, 0.28]], {pier: C.white, fascia: C.white, cornice: C.hard}, {proj: 0.25});
    for (const s of b42) for (const [y0, y1] of r42) { archBand(t, F, s, y1 + 0.03, 1.3, 0.14, C.b42, 0.24, 0.06); slab(t, F.f, s, y0 - 0.1, 1.38, 0.1, 0.11, C.white, 0); rail(t, F, s, 1.2, y0 + 0.08, 0.35); }
    for (const s of [0.17, 1.78, 3.68]) for (const y of [6.45, 9.35, 12.05]) { slab(t, F.f, s, y - 0.17, 0.07, 0.34, 0.08, C.iron, 0); for (const dy of [-0.13, 0.13]) slab(t, F.f, s, y + dy - 0.04, 0.2, 0.08, 0.08, C.iron, 0); }
    entablature(t, F, [12.4, 13.2, 14.35], C.cream, {proj: 0.6}); dormer(t, F, 1.95, 14.35, 0.95, 0.75, TRIM, {out: 0.0}); drawHoistBeam(t, F, 1.95, 15.0, {c: C.hard, reach: 1.6, out: 0.1});
  });

  // ---- 40: garlands, oval lights, a timber front of two floors
  const H40 = q.house(rings[3], 7.9, 11.96), a40 = 1.96;
  const oval = (rx: number, ry: number): [number, number][] => Array.from({length: 12}, (_, k) => [rx * Math.cos(k * Math.PI / 6), ry * Math.sin(k * Math.PI / 6)]);
  const f40 = front('w204', H40.L, [[5.25, C.cream], [99, C.b40]], [...cells([0.7, 3.24], 0.5, [pair(5.95, 7.95)], SASH(1, 2)), ...cells([a40], 1.02, [pair(5.95, 7.95), pair(8.6, 10.1)], SASH(2, 2)),
    at(0.52, 0.72, [0.1, 2.6], DOOR(2.1)), at(1.5, 0.74, [0.1, 2.6], DOOR(2.1)), shop(2.18, 3.8, 0.12, 2.95, [2.99, 3.33], 0.15), ...cells([0.55, 1.52], 0.72, [pair(3.5, 4.8)], SASH(1, 1)), at(2.98, 1.6, [3.5, 4.8], SASH(2, 1))], (t, F) => {
    shopFrame(t, F, [4.88, 5.08, 5.23], [[0.07, 0.12], [1.03, 0.16], [2.02, 0.16], [F.len - 0.09, 0.16]], {pier: C.cream, fascia: C.cream, cornice: C.cream}, {proj: 0.2}); longBand(t, F, 0, F.len, 3.15, 3.35, 0.14, C.cream);
    for (const s of [0.7, 3.24]) { slab(t, F.f, s, 5.85, 0.62, 0.1, 0.11, C.white, 0); poly(t, F.f, s, 9.75, oval(0.3, 0.52), 0.1, C.white, 0); poly(t, F.f, s, 9.75, oval(0.15, 0.3), 0.03, C.dark, 0.11); for (const [dx, dy] of [[-0.22, -0.42], [0.22, -0.42], [-0.22, 0.42], [0.22, 0.42]]) poly(t, F.f, s + dx, 9.75 + dy, oval(0.13, 0.13), 0.09, C.white, 0); }
    heads(t, F, [a40], 1.02, [pair(5.95, 7.95), pair(8.6, 10.1)], C.b40);
    scrollNeckGable(t, F.f, gable(F.len, a40, 1.02, 11.05, 13.5, 13.55, 0.14, 1.2, 14.25), {brick: C.b40, stone: C.white, frame: C.frame, wings: 'garland', wingTop: 0.26, tympanum: C.b40, crownHalf: 0.6});
    for (const s of [0.38, F.len - 0.38]) { poly(t, F.f, s, 11.35, oval(0.26, 0.22), 0.2, C.white, 0); poly(t, F.f, s + (s < 1 ? 0.3 : -0.3), 11.25, oval(0.16, 0.14), 0.2, C.white, 0); }
    faceWindow(t, F, a40 - 0.05, 11.0, 0.8, 0.85, 0.06, {frame: C.frame, dark: C.dark}); poly(t, F.f, a40, 12.65, oval(0.3, 0.36), 0.09, C.white, 0.05); drawHoistBeam(t, F, a40, 13.05, {c: C.hard, reach: 1.3, out: 0.12});
  });

  // ---- 38: near black under a pediment
  const H38 = q.house(rings[2], 11.96, 17.09), b38 = [1.08, 2.62, 4.12], r38 = [pair(4.25, 6.25), pair(7.15, 8.6)], a38 = 2.6;
  const f38 = front('w204', H38.L, [[3.85, C.white], [99, C.b38]], [...cells(b38, 1.05, r38, SASH(1, 2)), shop(0.5, 3.6, 0.12, 2.95, [3.03, 3.57]), at(4.3, 0.95, [0.1, 2.95], DOOR(2.2))], (t, F) => {
    shopFrame(t, F, [3.0, 3.6, 3.83], [[0.16, 0.26], [3.72, 0.14], [F.len - 0.13, 0.2]], {pier: C.white, fascia: C.white, cornice: C.iron}, {proj: 0.3}); heads(t, F, b38, 1.05, r38, C.b38);
    scrollNeckGable(t, F.f, {...gable(F.len, a38, 1.12, 9.6, 11.95, 12.05, 0.3, 1.42, 13.05), crown: 'triangle'}, {brick: C.b38, stone: C.white, frame: C.frame, wings: 'garland', wingTop: 0.24});
    for (const s of [0.42, F.len - 0.42]) for (const [dx, r] of [[0, 0.24], [0.36, 0.2], [0.66, 0.15]]) poly(t, F.f, s + (s < 1 ? dx : -dx), 9.6 + r, oval(r, r), 0.2, C.white, 0);
    faceWindow(t, F, a38, 9.45, 1.1, 1.2, 0.06, {frame: C.frame, dark: C.dark}); drawHoistBeam(t, F, a38, 11.7, {c: C.hard, reach: 1.6, out: 0.1});
  });

  // ---- 36: arched shop lights, ivy
  const H36 = q.house(rings[1], 17.09, 22.09), b36 = [1.1, 2.65, 4.12], r36 = [pair(5.05, 6.95), pair(7.85, 9.5)];
  const f36 = front('w204', H36.L, [[4.9, C.white], [99, C.b36]], [...cells(b36, 0.98, r36, SASH(2, 2)), ...cells([1.1, 4.12], 0.98, [pair(10.5, 11.75)], SASH(2, 2)), shop(0.42, 1.68, 0.12, 2.95, [4.18, 4.57]), at(2.2, 0.76, [0.1, 2.95], DOOR(2.2)), shop(2.72, 4, 0.12, 2.95, [4.18, 4.57]), at(4.5, 0.68, [0.1, 2.95], DOOR(2.35))], (t, F) => {
    shopFrame(t, F, [4.15, 4.6, 4.88], [[0.18, 0.28], [1.76, 0.12], [2.65, 0.1], [4.08, 0.12], [F.len - 0.09, 0.14]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.25});
    for (const [s, w] of [[1.05, 1.2], [2.2, 0.72], [3.36, 1.22], [4.5, 0.64]]) poly(t, F.f, s, 0, [[-w / 2, 3.12], [w / 2, 3.12], [w / 2, 3.75], [w * 0.3, 3.92], [0, 3.98], [-w * 0.3, 3.92], [-w / 2, 3.75]], 0.05, C.dark, 0);
    heads(t, F, b36, 0.98, r36, C.b36); heads(t, F, [1.1, 4.12], 0.98, [pair(10.5, 11.75)], C.b36); slab(t, F.f, 2.65, 10.4, 1.12, 1.45, 0.07, C.white, 0); for (const sg of [-1, 1]) slab(t, F.f, 2.65 + sg * 0.23, 10.52, 0.42, 1.2, 0.05, C.hard, 0.07);
    entablature(t, F, [12.6, 13.4, 14.4], C.white, {proj: 0.55}); ivy(t, F, 0.02, 0.75, 5.0, 10.6, 44, 1); ivy(t, F, 0.02, 0.36, 0.3, 5.0, 24, 1); ivy(t, F, 4.2, F.len - 0.02, 4.95, 12.5, 56, -1);
  });

  // ---- 34: the pointed gable
  const H34 = q.house(rings[0], 22.09, 29.68), b34 = [1.42, 3.06, 4.9, 6.5], r34 = [pair(5.15, 6.9), pair(8.05, 9.8)], m = 4.0;
  const edge: [number, number][] = [[0.02, 11.0], [0.85, 11.15], [2.78, 13.95], [2.86, 14.8], [m, 15.15], [5.1, 14.8], [5.18, 13.95], [6.9, 11.0], [H34.len - 0.02, 10.85]];
  const f34 = front('w204', H34.L, [[4.05, C.iron], [99, C.b34]], [...cells(b34, 0.9, r34, SASHM(2, 2)), at(1.35, 1.0, [0.1, 2.5], DOOR(2.05)), shop(2.15, 6.2, 0.12, 3.5, [3.58, 3.82]), at(6.95, 0.8, [0.1, 2.5], DOOR(2.1))], (t, F) => {
    shopFrame(t, F, [3.55, 3.85, 4.03], [[0.3, 0.5], [2.0, 0.2], [6.36, 0.22], [F.len - 0.1, 0.16]], {pier: C.iron, fascia: C.iron, cornice: C.hard}, {proj: 0.2}); longBand(t, F, 0.7, 6.5, 2.58, 2.74, 0.35, C.white);
    // the row of small lights over the shop, white bars on dark glass
    slab(t, F.f, 3.95, 2.82, 6.0, 0.72, 0.05, C.white, 0); for (let k = 0; k < 9; k++) for (const y of [2.88, 3.22]) slab(t, F.f, 1.31 + k * 0.66, y, 0.58, 0.27, 0.05, C.dark, 0.045);
    for (const s of b34) for (const [y0, y1] of r34) { slab(t, F.f, s, y1 + 0.14, 1.28, 0.17, 0.09, C.cream, 0); slab(t, F.f, s, y0 - 0.12, 1.1, 0.12, 0.12, C.b34, 0); }
    poly(t, F.f, 0, 0, [[0.02, 10.2], [H34.len - 0.02, 10.2], ...edge.slice().reverse()], 0.38, C.b34, -0.33);
    ribbon(t, F, edge, 0.13, 0.45, C.hard, -0.3); slab(t, F.f, m, 12.85, 2.4, 0.15, 0.1, C.cream, 0.05); slab(t, F.f, m, 13.9, 0.75, 0.12, 0.09, C.cream, 0.05); slab(t, F.f, m, 10.98, 2.3, 0.1, 0.12, C.b34, 0.05);
    for (const s of [m - 0.6, m + 0.6]) faceWindow(t, F, s, 11.1, 0.9, 1.6, 0.06, {frame: C.mauve, dark: C.dark}); faceWindow(t, F, m, 13.2, 0.62, 0.62, 0.06, {frame: C.frame, dark: C.dark});
    // white toothing: stepped wedges against the slopes
    for (const [x0, y0, x1, y1] of [[0.85, 11.15, 2.78, 13.95], [6.9, 11.0, 5.18, 13.95]]) for (let k = 0; k < 6; k++) { const a = [x0 + (x1 - x0) * k / 6, y0 + (y1 - y0) * k / 6], e = [x0 + (x1 - x0) * (k + 1) / 6, y0 + (y1 - y0) * (k + 1) / 6]; poly(t, F.f, 0, 0, [[a[0], a[1] - 0.08], [e[0], a[1] - 0.08], [e[0], e[1] - 0.14]], 0.05, C.cream, 0.05); }
    drawHoistBeam(t, F, m, 14.35, {c: C.iron, reach: 1.7, out: 0.1});
  });
  const S34 = line(Z, [6.2, -4.9]), f34s = front('n126', S34, [[4.05, C.iron], [99, C.plaster]], [...cells([5.85, 7.35, 8.95], 0.9, [pair(5.4, 7.0), pair(8.1, 9.6)], SASHM(2, 2)), at(3.7, 3.4, [0.3, 2.5], SASHD(4, 1)), at(8.1, 0.9, [0.1, 2.4], DOOR(2.1))], (t, F) => {
    for (const s of [5.85, 7.35, 8.95]) for (const y of [5.3, 8.0]) slab(t, F.f, s, y - 0.02, 1.05, 0.1, 0.11, C.hard, 0); longBand(t, F, 0, 5.6, 3.85, 4.03, 0.2, C.hard); slab(t, F.f, 3.7, 2.7, 3.4, 0.8, 0.05, C.dark, 0); corniceRun(t, F.f, 0.02, F.len - 0.02, 10.3, 0.2, 0.25, C.hard);
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 12, eaves: 10.4, ridge: 13.9, across: true, acrossOnFront: true}, 1: {depth: 9, eaves: 14.4, ridge: 15.2, run: 4, rear: 10}, 2: {depth: 11, eaves: 9.55, ridge: 12.2, across: true, acrossOnFront: true, rear: 8},
    3: {depth: 10, eaves: 11.0, ridge: 13.2, across: true, acrossOnFront: true, rear: 9}, 4: {depth: 10, eaves: 14.35, ridge: 15.4, run: 4, rear: 11}, 5: {depth: 15, eaves: 15.1, ridge: 16.6, across: true, acrossOnFront: true},
  }, {walls: [C.b34, C.b36, C.b38, C.b40, C.b42, C.b44], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.door, C.iron, C.door, C.white, C.iron, C.iron, C.iron]}, [f44, f42, f40, f38, f36, f34, f44s, f34s], [L0, S44, S34]);
}
