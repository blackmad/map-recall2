import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {bellGable, corniceRun} from './canal-gables';
import {dormer, entablature, fan, quayRow, raiseRow, shopFrame, type RowSource} from './quay-row-kit';
import source from './haarlemmerstraat-46-56-footprints.json';

/**
 * Haarlemmerstraat 46-56 (building coverage block F, 2026-12-22): six shop houses on the north side up to the alley beside 46, 29 m of
 * front, with live shops on the street floor (David's yes of 22 December 2026).
 * Measured on rectified municipal panoramas, one for every 5 m of front (TMX7316010203-002310_pano_0000, September 2021, 5.2 m away),
 * at the scale where neighbouring photos agree (1.08); the top of 52 on the oblique view of 001634. House by house, from the left:
 *  - 56: low wine-red brick, red sashes in white frames, cream cornice, leaded lights over the shop;
 *  - 54: brown bell gable on white shell feet, white shop front between two dark doors;
 *  - 52: brown gable with tall shell wings under a round head, a white timber front of two floors behind iron spikes;
 *  - 50: plain brown front of the 1930s under a white gutter board;
 *  - 48: low brown bell gable on scrolled feet, red sashes, cream shop front with red doors;
 *  - 46: brown brick, white bracketed cornice, two doors beside a small shop, the alley side with its windows.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {
  b56: 'red', b54: 'bronze', b52: 'pink', b50: 'greyBrick', b48: 'brick', b46: 'blue', cream: 'ochre', wine: 'green', white: 'stone', hard: 'concrete',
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

const {SASH: SASHR} = windowKinds(C.wine, C.dark);
/** the white frame round a coloured sash */
const surround = (b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number) => {
  for (const sg of [-1, 1]) slab(b, F.f, s + sg * (w / 2 + 0.06), y0 - 0.12, 0.12, y1 - y0 + 0.24, 0.07, C.white, 0); for (const y of [y0 - 0.12, y1]) slab(b, F.f, s, y, w, 0.12, 0.07, C.white, 0);
};
const anchors = (b: BuildingTools, F: FR, ss: number[], ys: number[]) => { for (const s of ss) for (const y of ys) { slab(b, F.f, s, y - 0.15, 0.07, 0.3, 0.08, C.iron, 0); slab(b, F.f, s, y - 0.05, 0.18, 0.1, 0.08, C.iron, 0); } };

export function buildHaarlemmerstraat4656(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-26.8, -6.1], [-0.2, 5.2]), {L0, rings} = q;
  // BAG panden 0..5 = 46, 48, 50, 52, 54, 56

  // ---- 56: red sashes
  const H56 = q.house(rings[5], 0, 5.58), b56 = [1.2, 2.88, 4.55], r56 = [pair(4.42, 6.3), pair(7.25, 8.5)];
  const f56 = front('w203', H56.L, [[4.05, C.white], [99, C.b56]], [...cells(b56, 1.08, r56, SASHR(2, 2)), shop(0.45, 4.2, 0.12, 3.37, [3.45, 3.77]), at(4.78, 0.8, [0.1, 2.6], DOOR(2.35))], (t, F) => {
    shopFrame(t, F, [3.42, 3.8, 4.03], [[0.2, 0.34], [4.29, 0.12], [F.len - 0.17, 0.3]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.4}); leaded(t, F, 4.35, 5.25, 2.7, 3.36, 1);
    for (const s of b56) for (const [y0, y1] of r56) { surround(t, F, s, 1.08, y0, y1); fan(t, F, s, y1 + 0.13, 1.25, C.b56, 0.24); } anchors(t, F, [0.3, 2.04, 3.72, 5.35], [6.7, 9.0]);
    entablature(t, F, [9.2, 9.95, 11.0], C.cream, {proj: 0.55}); dormer(t, F, 2.9, 11.0, 0.8, 0.7, TRIM, {out: 0.0}); drawHoistBeam(t, F, 2.9, 11.6, {c: C.hard, reach: 1.4, out: 0.1});
  });

  // ---- 54: shell feet
  const H54 = q.house(rings[4], 5.58, 10.37), b54 = [1.03, 2.38, 3.74], r54 = [pair(4.75, 6.65), pair(7.7, 9.55), pair(10.85, 12.05)], a54 = 2.4;
  const f54 = front('w203', H54.L, [[4.02, C.white], [4.5, C.hard], [99, C.b54]], [...cells(b54, 0.95, r54, SASH(2, 2)), at(0.78, 0.8, [0.1, 2.45], DOOR(2.35)), shop(1.42, 3.24, 0.12, 3.37, [3.45, 3.72]), at(3.86, 0.78, [0.1, 2.45], DOOR(2.35))], (t, F) => {
    shopFrame(t, F, [3.42, 3.75, 4.0], [[0.18, 0.3], [1.3, 0.14], [3.35, 0.14], [F.len - 0.2, 0.34]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.3}); for (const [x0, x1] of [[0.4, 1.18], [1.42, 3.24], [3.47, 4.25]]) leaded(t, F, x0, x1, 2.72, 3.36, x1 - x0 > 1 ? 2 : 1);
    heads(t, F, b54, 0.95, r54, C.b54);
    bellGable(t, F.f, gable(F.len, a54, 0.76, 12.85, 14.55, 14.95, 0.2, 1.0, 15.8), {brick: C.b54, stone: C.white, frame: C.frame, feet: {kind: 'carved', w: 0.85, h: 0.75}, band: 0.12}); faceWindow(t, F, a54, 13.0, 0.75, 1.1, 0.06, {frame: C.frame, dark: C.white}); drawHoistBeam(t, F, a54, 14.65, {c: C.hard, reach: 1.6, out: 0.1});
  });

  // ---- 52: the tall gable over a timber front
  const H52 = q.house(rings[3], 10.37, 14.98), b52 = [0.9, 2.32, 3.73], r52 = [pair(5.65, 7.55), pair(8.45, 10.45), pair(11.5, 12.85)], a52 = 2.32;
  const f52 = front('w203', H52.L, [[4.95, C.white], [99, C.b52]], [...cells(b52, 0.93, r52, SASH(2, 2)), ...cells([0.95, 3.68], 1.3, [pair(0.6, 3.95)], SASH(2, 2)), at(2.31, 0.84, [0.1, 3.95], DOOR(2.25))], (t, F) => {
    shopFrame(t, F, [4.05, 4.5, 4.93], [[0.12, 0.18], [1.75, 0.12], [2.87, 0.12], [F.len - 0.12, 0.18]], {pier: C.white, fascia: C.white, cornice: C.iron}, {proj: 0.35}); heads(t, F, b52, 0.93, r52, C.b52, C.b52);
    for (const s of [0.95, 3.68]) { for (const y of [0.72, 1.3]) slab(t, F.f, s, y, 1.25, 0.05, 0.05, C.iron, 0.12); for (let k = 0; k < 8; k++) slab(t, F.f, s - 0.56 + k * 0.16, 0.62, 0.035, 0.95, 0.04, C.iron, 0.13); }
    bellGable(t, F.f, gable(F.len, a52, 0.94, 13.95, 16.6, 17.2, 0.32, 1.26, 18.3), {brick: C.b52, stone: C.white, frame: C.frame, feet: {kind: 'carved', w: 1.15, h: 1.3}, band: 0.16}); faceWindow(t, F, a52, 13.95, 1.0, 1.0, 0.06, {frame: C.frame, dark: C.dark}); drawHoistBeam(t, F, a52, 16.7, {c: C.hard, reach: 1.7, out: 0.1});
  });

  // ---- 50: the 1930s
  const H50 = q.house(rings[2], 14.98, 19.58), b50 = [1.02, 2.3, 3.6], r50 = [pair(4.3, 5.8), pair(7.25, 8.6)];
  const f50 = front('w203', H50.L, [[3.3, C.iron], [99, C.b50]], [...cells(b50, 0.86, r50, SASH(1, 2)), at(0.68, 0.8, [0.1, 2.7], DOOR(2.2)), shop(1.42, 4.35, 0.12, 2.73, [2.81, 3.09])], (t, F) => {
    shopFrame(t, F, [2.78, 3.12, 3.28], [[0.13, 0.2], [1.25, 0.24], [F.len - 0.12, 0.2]], {pier: C.white, fascia: C.iron, cornice: C.hard}, {proj: 0.35}); for (const s of b50) for (const [y0, y1] of r50) { slab(t, F.f, s, y0 - 0.1, 0.96, 0.1, 0.1, C.hard, 0); fan(t, F, s, y1, 0.86, C.b50, 0.2); }
    longBand(t, F, 0, F.len, 9.35, 9.6, 0.12, C.white); corniceRun(t, F.f, 0.02, F.len - 0.02, 9.6, 0.45, 0.45, C.white); drawHoistBeam(t, F, 2.4, 10.2, {c: C.hard, reach: 1.3, out: 0.1});
  });

  // ---- 48: scrolled feet, red sashes
  const H48 = q.house(rings[1], 19.58, 24.19), a48 = 2.33;
  const f48 = front('w203', H48.L, [[3.45, C.cream], [99, C.b48]], [...cells([1.32, 3.36], 1.22, [pair(3.98, 5.65)], SASHR(3, 3)), at(1.12, 0.84, [6.32, 7.6], SASHR(2, 3)), at(2.33, 1.22, [6.32, 7.6], SASHR(3, 3)), at(3.54, 0.84, [6.32, 7.6], SASHR(2, 3)), shop(0.45, 2.15, 0.12, 2.95, [2.98, 3.24]), at(2.82, 0.9, [0.1, 2.95], DOOR(2.2)), at(3.92, 0.74, [0.1, 2.95], DOOR(2.2))], (t, F) => {
    shopFrame(t, F, [3.0, 3.2, 3.43], [[0.2, 0.34], [2.26, 0.14], [3.42, 0.14], [F.len - 0.14, 0.22]], {pier: C.cream, fascia: C.cream, cornice: C.cream}, {proj: 0.25});
    for (const s of [1.32, 3.36]) { surround(t, F, s, 1.22, 3.98, 5.65); fan(t, F, s, 5.78, 1.4, C.b48, 0.24); }
    for (const y of [6.2, 7.6]) slab(t, F.f, a48, y, 3.5, 0.12, 0.08, C.white, 0); for (const s of [0.64, 1.63, 3.03, 4.02]) slab(t, F.f, s, 6.32, 0.13, 1.28, 0.08, C.white, 0);
    bellGable(t, F.f, gable(F.len, a48, 0.68, 8.35, 9.95, 10.12, 0.16, 0.84, 10.85), {brick: C.b48, stone: C.white, frame: C.frame, feet: {kind: 'scroll', r: 0.27}, band: 0.11}); faceWindow(t, F, a48, 8.3, 0.82, 0.8, 0.06, {frame: C.frame, dark: C.wine}); drawHoistBeam(t, F, a48, 9.85, {c: C.hard, reach: 1.4, out: 0.1});
  });

  // ---- 46: the bracketed cornice, the alley side
  const H46 = q.house(rings[0], 24.19, 28.91), b46 = [1.36, 3.4], r46 = [pair(3.35, 4.9), pair(5.75, 7.35), pair(8.4, 9.95)];
  const f46 = front('w203', H46.L, [[0.55, C.hard], [99, C.b46]], [...cells(b46, 1.3, r46, SASH(2, 2)), shop(0.45, 2.15, 0.12, 2.6, [2.66, 3.02], 0.14), at(2.85, 0.76, [0.1, 2.6], DOOR(2.1)), at(3.75, 0.76, [0.1, 2.6], DOOR(2.1))], (t, F) => {
    longBand(t, F, 2.38, 4.24, 2.62, 2.76, 0.1, C.white); for (const s of [2.42, 3.3, 4.19]) slab(t, F.f, s, 0.02, 0.1, 2.6, 0.08, C.white, 0); poly(t, F.f, 1.3, 0, [[-1.05, 2.62], [1.05, 2.62], [1.05, 3.05], [-1.05, 3.05]], 0.12, C.iron, 0);
    heads(t, F, b46, 1.3, r46, C.b46); anchors(t, F, [0.25, 2.38, 4.5], [5.05, 7.8, 10.2]); entablature(t, F, [10.65, 11.0, 12.35], C.white, {proj: 0.7}); for (const s of [0.25, F.len - 0.25]) { slab(t, F.f, s, 11.05, 0.2, 0.8, 0.3, C.white, 0); slab(t, F.f, s, 11.5, 0.24, 0.35, 0.45, C.white, 0); }
    dormer(t, F, 2.6, 12.35, 0.85, 0.7, TRIM, {out: 0.0}); drawHoistBeam(t, F, 2.6, 12.95, {c: C.hard, reach: 1.7, out: 0.1});
  });
  const S46 = line([-0.2, 5.2], [5.3, -3.0]), c46 = [0.95, 5.9, 7.95], rs46 = [pair(3.6, 5.2), pair(6.7, 8.4)];
  const f46s = front('n124', S46, [[0.55, C.hard], [99, C.b46]], [...cells(c46, 1.15, rs46, SASH(2, 2)), ...cells([5.9, 7.95], 1.15, [pair(0.9, 2.2)], SASH(2, 1)), at(4.3, 0.6, [6.8, 7.6], SASH(1, 1))], (t, F) => {
    heads(t, F, c46, 1.15, rs46, C.b46); entablature(t, F, [10.65, 11.0, 12.35], C.white, {proj: 0.5}); slab(t, F.f, 3.2, 3.0, 0.5, 0.65, 0.08, C.hard, 0); anchors(t, F, [2.4, 6.9, 9.2], [5.6, 8.9]);
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 12, eaves: 12.35, ridge: 13.7, run: 3.5}, 1: {depth: 9, eaves: 8.3, ridge: 10.0, across: true, acrossOnFront: true, rear: 7}, 2: {depth: 10, eaves: 10.05, ridge: 11.8, run: 5, rear: 8},
    3: {depth: 11, eaves: 13.85, ridge: 16.3, across: true, acrossOnFront: true, rear: 10}, 4: {depth: 11, eaves: 12.8, ridge: 14.5, across: true, acrossOnFront: true, rear: 9.5}, 5: {depth: 11, eaves: 11.0, ridge: 12.6, run: 5, rear: 8},
  }, {walls: [C.b46, C.b48, C.b50, C.b52, C.b54, C.b56], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.door, C.iron, C.iron, C.iron, C.wine, C.iron, C.iron]}, [f56, f54, f52, f50, f48, f46, f46s], [L0, S46]);
}
