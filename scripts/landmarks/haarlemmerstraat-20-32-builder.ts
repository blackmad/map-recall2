import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {corniceRun} from './canal-gables';
import {archBand, dormer, entablature, fan, quayRow, raiseRow, ribbon, shopFrame, type RowSource} from './quay-row-kit';
import source from './haarlemmerstraat-20-32-footprints.json';

/**
 * Haarlemmerstraat 20-32 (building coverage block F, 2026-12-22): six shop houses on the north side up to the alley beside 32, 31 m of
 * front, with live shops on the street floor (David's yes of 22 December 2026).
 * Measured on rectified municipal panoramas, one for every 5 m of front (TMX7316010203-002310_pano_0000, September 2021, 5.2 m away),
 * at the scale where neighbouring photos agree (1.02); the side of 32 on TMX7316010203-002531_pano_0004_000017 (April 2022).
 * House by house, from the left:
 *  - 32: dark brown brick, a wide cornice on three tall brackets, the alley side with twelve windows;
 *  - 30: wine-red brick with cream arches and courses, a pedimented loft dormer;
 *  - 28: near-black brick, two windows wide, grey cornice;
 *  - 24: orange brick front of 1900 with a mosaic panel under a round gable, twin wide windows, iron balconies, red shop columns;
 *  - 22: near-black brick, white shop front;
 *  - 20: narrow, purple-brown, tall cornice.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {
  b32: 'bronze', b30: 'red', b28: 'greyBrick', b24: 'brick', b22: 'blue', b20: 'pink', cream: 'ochre', wine: 'green', mosaic: 'sandstone', lilac: 'gold', white: 'stone', hard: 'concrete',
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

/** The tile picture of 24, read off TMX7316010203-002310_pano_0000_001644: `s` its axis, y 5.8 to 10.2. */
const paradise = (b: BuildingTools, F: FR, s: number) => {
  type V = [number, number];
  const P = (q: V[]): V[] => q.map(([x, y]) => [s + x, y]), limb = (q: V[], w: number, c: Col, out: number) => ribbon(b, F, P(q), w, 0.035, c, out);
  const oval = (x: number, y: number, rx: number, ry: number, c: Col, out: number) => poly(b, F.f, s + x, y, Array.from({length: 8}, (_, k): V => [rx * Math.cos(k * Math.PI / 4), ry * Math.sin(k * Math.PI / 4)]), 0.035, c, out);
  poly(b, F.f, s, 0, [[-0.62, 5.85], [-0.28, 6.12], [0.1, 6.0], [0.62, 5.85], [0.32, 6.25], [0.3, 8.2], [0.22, 9.55], [0.05, 9.72], [-0.14, 9.55], [-0.26, 8.2], [-0.27, 6.3]], 0.035, C.lilac, 0.05);
  for (const q of [[[-0.05, 9.6], [-0.3, 9.72], [-0.6, 9.6]], [[-0.02, 9.62], [-0.22, 9.95], [-0.45, 10.0]], [[0.02, 9.62], [-0.02, 9.95], [-0.12, 10.15]], [[0.06, 9.62], [0.2, 9.95], [0.18, 10.12]], [[0.1, 9.6], [0.36, 9.85], [0.5, 9.95]], [[0.1, 9.58], [0.4, 9.65], [0.62, 9.58]]] as V[][]) limb(q, 0.07, C.lilac, 0.05);
  limb([[-0.36, 8.95], [-0.42, 8.78], [-0.3, 8.66], [0.0, 8.7], [0.28, 8.68], [0.36, 8.5], [0.28, 8.34], [0.08, 8.3]], 0.1, C.white, 0.09); oval(-0.02, 8.26, 0.13, 0.15, C.white, 0.09);
  // the animals beside the trunk: body, neck or tail
  for (const [x, y, k] of [[-0.45, 9.25, 1], [0.45, 9.32, -1], [0.45, 8.88, 1], [-0.45, 8.25, -1], [-0.44, 7.5, 1], [0.46, 8.35, -1], [0.45, 7.8, 1]] as const) { oval(x, y, 0.13, 0.09, C.cream, 0.05); limb([[x - k * 0.08, y], [x - k * 0.16, y + 0.12], [x - k * 0.1, y + 0.2]], 0.06, C.cream, 0.05); limb([[x + k * 0.05, y - 0.02], [x + k * 0.09, y - 0.18]], 0.05, C.cream, 0.05); limb([[x - k * 0.06, y - 0.02], [x - k * 0.04, y - 0.18]], 0.05, C.cream, 0.05); }
  // Eve stands left, Adam strides right with an arm up
  oval(-0.36, 7.0, 0.08, 0.1, C.white, 0.09); limb([[-0.4, 6.92], [-0.44, 6.65], [-0.48, 6.4], [-0.38, 6.1], [-0.4, 5.92]], 0.13, C.white, 0.09); limb([[-0.4, 6.82], [-0.3, 6.66], [-0.4, 6.56]], 0.05, C.white, 0.09);
  oval(0.27, 7.12, 0.08, 0.1, C.white, 0.09); limb([[0.28, 7.02], [0.34, 6.8], [0.36, 6.58]], 0.17, C.white, 0.09); limb([[0.36, 6.95], [0.56, 7.15], [0.44, 7.4]], 0.06, C.white, 0.09); limb([[0.24, 6.95], [0.1, 6.72], [0.0, 6.9]], 0.05, C.white, 0.09);
  limb([[0.36, 6.6], [0.6, 6.42], [0.46, 6.12]], 0.1, C.white, 0.09); limb([[0.32, 6.6], [0.14, 6.35], [0.24, 6.02]], 0.1, C.white, 0.09);
};

export function buildHaarlemmerstraat2032(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-22.3, -19.6], [-0.4, 2.4]), {L0, P, settle, rings} = q;
  // BAG panden 0..5 = 20, 22, 24, 28, 30, 32

  // 30's back is squared off: its notch would put a corner in the middle of the front wall
  rings[4] = settle([P(4.8, -0.08), P(9.24, -0.08), P(7.65, -8.63), P(3.21, -8.63)]);

  // ---- 32: the bracketed cornice
  const cornice32 = (t: BuildingTools, F: FR, at32: number[]) => { slab(t, F.f, F.len / 2, 12.4, F.len, 0.95, 0.06, C.white, 0); longBand(t, F, 0, F.len, 12.4, 12.54, 0.14, C.white); corniceRun(t, F.f, 0.02, F.len - 0.02, 13.3, 0.4, 0.75, C.white); for (const s of at32) { slab(t, F.f, s, 12.55, 0.24, 0.75, 0.34, C.white, 0); slab(t, F.f, s, 13.02, 0.3, 0.28, 0.5, C.white, 0); } };
  const H32 = q.house(rings[5], 0, 4.81), b32 = [1.2, 2.6, 3.98], r32 = [pair(4.2, 6.0), pair(7.1, 8.85), pair(10.1, 11.6)];
  const f32 = front('w204', H32.L, [[3.8, C.iron], [99, C.b32]], [...cells(b32, 0.98, r32, SASH(1, 2)), shop(0.72, 3.5, 0.12, 2.75, [2.89, 3.51]), at(4.1, 0.78, [0.1, 2.7], DOOR(2.0))], (t, F) => {
    shopFrame(t, F, [2.8, 3.6, 3.78], [[0.32, 0.5], [3.6, 0.14], [F.len - 0.12, 0.2]], {pier: C.iron, fascia: C.iron, cornice: C.iron}, {proj: 0.25});
    heads(t, F, b32, 0.98, r32, C.b32); cornice32(t, F, [0.42, 1.95, 3.4, 4.6]); dormer(t, F, 2.7, 13.7, 1.25, 0.8, TRIM, {flat: true, out: 0.0}); drawHoistBeam(t, F, 2.7, 14.2, {c: C.hard, reach: 1.7, out: 0.1});
  });
  const LS = line([-15.1, -29.9], [-22.3, -19.6]), bs = [1.5, 3.1, 6.1], rs = [pair(1.05, 3.3), pair(4.9, 6.5), pair(7.85, 9.25), pair(10.8, 12.0)];
  const f32s = front('n305', LS, [[99, C.b32]], [...cells(bs, 1.2, rs, SASH(2, 2))], (t, F) => { heads(t, F, bs, 1.2, rs, C.b32); slab(t, F.f, 4.55, 3.6, 0.7, 8.7, 0.3, C.b32, 0); cornice32(t, F, [0.4, 3.0, 5.6, 8.2, 10.8]); longBand(t, F, 10.4, F.len, 2.8, 3.78, 0.1, C.iron); });

  // ---- 30: cream arches
  const H30 = q.house(rings[4], 4.81, 9.24), b30 = [1.12, 2.42, 3.72], r30 = [pair(3.95, 5.85), pair(6.95, 8.65), pair(9.7, 11.2)];
  const f30 = front('w204', H30.L, [[3.8, C.white], [99, C.b30]], [...cells(b30, 0.92, r30, SASH(2, 2)), at(0.98, 0.95, [0.1, 2.2], DOOR(2.05)), shop(1.7, 4.18, 0.12, 3.03, [3.11, 3.42])], (t, F) => {
    shopFrame(t, F, [3.08, 3.45, 3.78], [[0.2, 0.3], [1.6, 0.12], [F.len - 0.12, 0.2]], {pier: C.white, fascia: C.white, cornice: C.iron}, {proj: 0.4}); leaded(t, F, 0.50, 1.55, 2.38, 3.0, 1, 0.02);
    for (const s of b30) for (const [y0, y1] of r30) { archBand(t, F, s, y1 + 0.04, 1.0, 0.3, C.b30, 0.2, 0.05); archBand(t, F, s, y1 + 0.22, 1.22, 0.36, C.cream, 0.1, 0.07); slab(t, F.f, s, y0 - 0.1, 1.05, 0.1, 0.11, C.hard, 0); }
    for (const y of [4.2, 4.45, 5.3, 7.3, 7.55, 8.3, 9.95, 10.6, 10.85]) for (const [x0, x1] of [[0.02, 0.5], [1.68, 1.86], [2.98, 3.16], [4.28, F.len - 0.02]]) longBand(t, F, x0, x1, y, y + 0.07, 0.045, C.cream);
    entablature(t, F, [11.95, 12.35, 12.9], C.white, {proj: 0.6}); dormer(t, F, 2.42, 12.9, 1.35, 1.15, TRIM, {out: 0.0}); drawHoistBeam(t, F, 2.42, 13.95, {c: C.hard, reach: 1.7, out: 0.15});
  });

  // ---- 28: near black
  const H28 = q.house(rings[3], 9.24, 13.7), b28 = [1.6, 3.48], r28 = [pair(3.95, 5.65), pair(6.55, 8.25)];
  const f28 = front('w204', H28.L, [[3.78, C.white], [99, C.b28]], [...cells(b28, 1.25, r28, SASH(2, 2)), at(1.0, 0.85, [0.1, 2.25], DOOR(2.05)), shop(1.62, 4.05, 0.12, 2.8, [2.88, 3.37])], (t, F) => {
    shopFrame(t, F, [2.85, 3.4, 3.76], [[0.2, 0.34], [1.52, 0.12], [F.len - 0.2, 0.3]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.3}); leaded(t, F, 0.50, 1.47, 2.38, 2.75, 1, 0.02);
    heads(t, F, b28, 1.25, r28, C.b28, C.hard); entablature(t, F, [9.05, 9.75, 10.3], C.white, {proj: 0.55}); dormer(t, F, 2.42, 10.3, 1.05, 1.05, TRIM, {out: 0.0}); drawHoistBeam(t, F, 2.42, 11.45, {c: C.hard, reach: 1.6, out: 0.1});
  });

  // ---- 24: the mosaic front
  const H24 = q.house(rings[2], 13.7, 23.18), m = 4.98, wide = [2.42, 7.55];
  const f24 = front('w204', H24.L, [[4.55, C.white], [99, C.b24]], [
    ...wide.flatMap(s => [at(s, 2.8, [5.25, 6.85], SASH(4, 2)), at(s, 2.8, [8.15, 9.75], SASH(4, 2))]), at(0.85, 0.72, [0.1, 2.95], DOOR(2.35)), shop(1.4, 3.6, 0.12, 2.98, [3.1, 3.68], 0.08), at(m, 1.4, [0.1, 2.95], DOOR(2.2)), shop(6.35, 8.4, 0.12, 2.98, [3.1, 3.68], 0.08), at(8.92, 0.62, [0.1, 2.95], DOOR(2.35))], (t, F) => {
    // red iron columns and beam, a white cornice with a small pediment in the middle
    longBand(t, F, 0, F.len, 3.05, 3.75, 0.06, C.white); longBand(t, F, 0, F.len, 3.75, 4.1, 0.16, C.wine); longBand(t, F, 0, F.len, 4.1, 4.3, 0.24, C.white); corniceRun(t, F.f, 0.02, F.len - 0.02, 4.3, 0.24, 0.42, C.white);
    for (const s of [3.86, 6.08]) { slab(t, F.f, s, 0.02, 0.34, 0.4, 0.34, C.wine, 0); slab(t, F.f, s, 0.42, 0.18, 2.95, 0.22, C.wine, 0.04); slab(t, F.f, s, 3.37, 0.36, 0.38, 0.34, C.wine, 0); }
    poly(t, F.f, m, 4.54, [[-1.05, 0], [1.05, 0], [0, 0.75]], 0.35, C.white, 0); poly(t, F.f, m, 4.64, [[-0.3, 0], [0.3, 0], [0.3, 0.16], [0, 0.36], [-0.3, 0.16]], 0.04, C.wine, 0.34);
    for (const s of wide) for (const [y0, y1] of [[5.25, 6.85], [8.15, 9.75]]) { for (const x of [-0.72, 0.72]) slab(t, F.f, s + x, y0, 0.14, y1 - y0, 0.07, C.frame, 0); slab(t, F.f, s, y0 - 0.12, 2.95, 0.12, 0.14, C.hard, 0); longBand(t, F, s - 1.5, s + 1.5, y1 + 0.04, y1 + 0.2, 0.1, C.white); }
    for (const [y, h] of [[6.95, 0.16], [9.35, 0.12]]) for (const [x0, x1] of [[0.02, 0.9], [3.95, 4.2], [5.76, 6.03], [9.08, F.len - 0.02]]) longBand(t, F, x0, x1, y, y + h, 0.05, C.hard);
    // iron balconies with curls on the upper floor
    for (const s of wide) { slab(t, F.f, s, 7.62, 1.55, 0.12, 0.5, C.hard, 0); for (const y of [7.8, 8.75]) slab(t, F.f, s, y, 1.55, 0.05, 0.05, C.iron, 0.44); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.75, 7.8, 0.05, 0.95, 0.05, C.iron, 0.44);
      for (const x of [-0.5, 0, 0.5]) for (const sg of [-1, 1]) ribbon(t, F, [[s + x, 7.86], [s + x + sg * 0.2, 8.05], [s + x + sg * 0.12, 8.32], [s + x, 8.45], [s + x + sg * 0.18, 8.66]], 0.04, 0.03, C.iron, 0.45); }
    // the mosaic: Adam and Eve under the lilac tree, the white serpent round its trunk
    const arch = (hw: number, y0: number, y1: number): [number, number][] => [[-hw, y0], [hw, y0], ...Array.from({length: 9}, (_, k): [number, number] => [hw * Math.cos(k * Math.PI / 8), y1 + hw * 0.75 * Math.sin(k * Math.PI / 8)])];
    poly(t, F.f, m, 0, arch(0.7, 5.8, 9.72), 0.05, C.mosaic, 0); paradise(t, F, m);
    archBand(t, F, m, 9.76, 1.56, 0.62, C.b24, 0.2, 0.08); slab(t, F.f, m, 10.32, 0.26, 0.38, 0.12, C.white, 0); slab(t, F.f, m, 5.68, 1.6, 0.12, 0.14, C.hard, 0);
    // side cornices on brackets, mansard dormers, the round gable with its brick hoist
    for (const [x0, x1] of [[0, 3.95], [6.02, F.len]] as const) { longBand(t, F, x0, x1, 10.2, 10.34, 0.1, C.white); corniceRun(t, F.f, x0 + 0.02, x1 - 0.02, 10.85, 0.3, 0.55, C.white); for (let k = 0; k < 4; k++) slab(t, F.f, x0 + 0.45 + k * (x1 - x0 - 0.9) / 3, 10.34, 0.12, 0.5, 0.36, C.white, 0); }
    for (const s of wide) dormer(t, F, s, 11.15, 1.0, 0.95, TRIM, {out: 0.0});
    poly(t, F.f, m, 0, [[-1.02, 10.2], [1.02, 10.2], [1.02, 12.9], ...Array.from({length: 9}, (_, k): [number, number] => [1.02 * Math.cos(k * Math.PI / 8), 12.95 + 0.75 * Math.sin(k * Math.PI / 8)]), [-1.02, 12.9]], 0.45, C.b24, -0.33);
    ribbon(t, F, Array.from({length: 9}, (_, k): [number, number] => [m + 1.06 * Math.cos(k * Math.PI / 8), 12.98 + 0.78 * Math.sin(k * Math.PI / 8)]), 0.14, 0.4, C.white, -0.2); for (const sg of [-1, 1]) slab(t, F.f, m + sg * 1.12, 12.75, 0.3, 0.2, 0.45, C.white, -0.2);
    faceWindow(t, F, m, 11.05, 1.05, 1.15, 0.12, {frame: C.frame, dark: C.dark}); archBand(t, F, m, 12.36, 1.2, 0.22, C.b24, 0.18, 0.07, 0.12); slab(t, F.f, m, 11.15, 0.06, 1.1, 0.03, C.frame, 0.22); slab(t, F.f, m, 10.93, 1.35, 0.1, 0.12, C.hard, 0.12);
    slab(t, F.f, m, 13.05, 0.85, 1.05, 0.75, C.b24, -0.3); slab(t, F.f, m, 14.1, 0.95, 0.12, 0.85, C.white, -0.35); for (const sg of [-1, 1]) slab(t, F.f, m + sg * 0.3, 12.75, 0.2, 0.3, 0.2, C.b24, 0.12);
  });

  // ---- 22: near black, white shop
  const H22 = q.house(rings[1], 23.18, 27.72), b22 = [1.58, 3.35], r22 = [pair(4.1, 5.85), pair(7.1, 8.55)];
  const f22 = front('w204', H22.L, [[3.45, C.white], [99, C.b22]], [...cells(b22, 1.15, r22, SASH(1, 2)), at(1.28, 1.15, [0.5, 2.95], SASH(2, 2)), at(2.38, 0.85, [0.1, 2.95], DOOR(2.1)), shop(2.92, 4.25, 0.12, 2.95, [3.03, 3.22])], (t, F) => {
    shopFrame(t, F, [3.0, 3.25, 3.43], [[0.26, 0.44], [1.92, 0.08], [2.86, 0.08], [F.len - 0.12, 0.2]], {pier: C.white, fascia: C.white, cornice: C.iron}, {proj: 0.35});
    heads(t, F, b22, 1.15, r22, C.b22); entablature(t, F, [8.75, 9.15, 9.7], C.white, {proj: 0.4});
  });

  // ---- 20: narrow
  const H20 = q.house(rings[0], 27.72, 31.04), b20 = [1.1, 2.45], r20 = [pair(4.3, 6.0), pair(6.95, 8.5), pair(9.5, 10.75)];
  const f20 = front('w204', H20.L, [[3.6, C.hard], [99, C.b20]], [...cells(b20, 0.98, r20, SASH(2, 2)), shop(0.35, 2.2, 0.12, 3, [3.08, 3.37]), at(2.76, 0.74, [0.1, 2.42], DOOR(2.2))], (t, F) => {
    shopFrame(t, F, [3.05, 3.4, 3.58], [[0.14, 0.24], [2.29, 0.1], [F.len - 0.09, 0.14]], {pier: C.hard, fascia: C.hard, cornice: C.white}, {proj: 0.3}); leaded(t, F, 2.35, 3.15, 2.55, 2.98, 1, 0.02);
    heads(t, F, b20, 0.98, r20, C.b20, C.hard); entablature(t, F, [11.35, 11.8, 12.3], C.white, {proj: 0.45}); drawHoistBeam(t, F, 1.7, 12.0, {c: C.hard, reach: 1.1, out: 0.4});
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 4, eaves: 12.3, ridge: 12.9, run: 2, rear: 10}, 1: {depth: 6, eaves: 9.7, ridge: 11.2, run: 3, rear: 8.5}, 2: {depth: 11, eaves: 11.1, ridge: 13.2, run: 3, rear: 10},
    3: {depth: 10, eaves: 10.3, ridge: 12.4, run: 4, rear: 8.5}, 4: {depth: 8.4, eaves: 12.9, ridge: 14.6, run: 4, rear: 10}, 5: {depth: 12.5, eaves: 13.65, ridge: 14.6, run: 3, rear: 13.65},
  }, {walls: [C.b20, C.b22, C.b24, C.b28, C.b30, C.b32], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.iron, C.iron, C.iron, C.iron, C.iron, C.iron]}, [f32, f30, f28, f24, f22, f20, f32s], [L0, LS]);
}
