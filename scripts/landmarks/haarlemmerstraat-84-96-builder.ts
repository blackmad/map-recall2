import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {scrollNeckGable} from './canal-gables';
import {archBand, entablature, fan, quayRow, raiseRow, shopFrame, type RowSource} from './quay-row-kit';
import source from './haarlemmerstraat-84-96-footprints.json';

/**
 * Haarlemmerstraat 84-96 (building coverage block F, 2026-12-22): five shop houses on the north side up to the rounded corner, 26 m of
 * front, with live shops on the street floor (David's yes of 22 December 2026).
 * Measured on rectified municipal panoramas, one for every 5 m of front (TMX7316010203-002620_pano_0006_000018 to _000024, June
 * 2022, 5.5 m, sun on the fronts), checked against the 3DBAG eaves; the wide cornices stand nearer the camera and are brought back.
 * House by house, from the left:
 *  - 96: black brick on the rounded corner, a deep cream entablature, cream shop front;
 *  - 94 and 92: grey-brown and brown brick under white cornices, 92 taller, white shop fronts (painted since: the 2025 panorama);
 *  - 86: low, salmon brick, a corbelled brick hoist dormer through its bracketed cornice;
 *  - 84: dark brown, neck gable with carved wings and a crest, slate-blue shop front with red doors.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {
  black: 'blue', grey: 'greyBrick', brown: 'brick', salmon: 'red', dkbrown: 'bronze', white: 'stone', hard: 'concrete', cream: 'ochre', slateBlue: 'sandstone',
  frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron', door: 'white', wine: 'pink',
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

export function buildHaarlemmerstraat8496(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-27.1, 1.1], [-3.0, 11.9]), {L0, rings} = q;
  // BAG panden 0..4 = 84, 86, 92, 94, 96

  // ---- 96: black brick on the corner
  const H96 = q.house(rings[4], 0.06, 4.85), b96 = [0.75, 2.2, 3.75], r96 = [pair(4.32, 6.04), pair(7.02, 8.65), pair(9.86, 10.88)];
  const f96 = front('w204', H96.L, [[4.09, C.cream], [99, C.black]], [...cells(b96, 1.2, r96, SASH(1, 2)), shop(0.25, 3.35, 0.12, 3.39, [3.47, 3.8]), at(3.95, 0.72, [0.09, 3.35], DOOR(2.28))], (t, F) => {
    shopFrame(t, F, [3.44, 3.83, 4.07], [[0.1, 0.16], [3.47, 0.14], [F.len - 0.18, 0.28]], {pier: C.cream, fascia: C.cream, cornice: C.cream}, {proj: 0.4});
    heads(t, F, b96, 1.2, r96, C.black);
    entablature(t, F, [11.49, 11.9, 12.46], C.cream, {proj: 0.8}); drawHoistBeam(t, F, b96[1], 12.51, {c: C.white, reach: 1.5, out: 0});
  });

  // its side to the alley, from TMX7316010203-002531_pano_0005_000024 (3.8 m away, April 2022)
  const LS = line([-23.2, -10.0], [-27.6, -2.3]), bs = [1.65, 4.1, 6.4], rs = [pair(2.56, 4.51), pair(5.63, 7.58), pair(8.42, 10.32)];
  const f96s = front('n300', LS, [[99, C.black]], [...cells(bs, 1.3, rs, SASH(2, 2)), at(3.0, 0.8, [0.09, 2.14], DOOR(1.67)), at(0.95, 0.9, [0.56, 1.4], SASH(2, 1)), at(5.2, 1.6, [0.56, 1.4], SASH(3, 1))], (t, F) => {
    heads(t, F, bs, 1.3, rs, C.black); slab(t, F.f, F.len / 2, 2.25, F.len - 0.5, 0.1, 0.5, C.slateBlue, 0);
    longBand(t, F, 0, F.len, 11.49, 11.9, 0.1, C.cream); longBand(t, F, 0, F.len, 11.9, 12.14, 0.3, C.cream);
  });

  // ---- 94: grey-brown
  const H94 = q.house(rings[3], 4.85, 9.65), b94 = [1.02, 2.48, 3.92], r94 = [pair(4.14, 6.04), pair(7.3, 8.32), pair(9.49, 10.6)];
  const f94 = front('w204', H94.L, [[3.81, C.white], [99, C.grey]], [...cells(b94, 1.1, r94, SASH(2, 2), 0.08), at(0.92, 0.85, [0.09, 3.07], DOOR(2.19)), shop(1.55, 4.5, 0.12, 3.09, [3.17, 3.58])], (t, F) => {
    shopFrame(t, F, [3.14, 3.61, 3.79], [[0.16, 0.28], [1.45, 0.12], [F.len - 0.14, 0.24]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.3});
    heads(t, F, b94, 1.1, r94, C.grey);
    entablature(t, F, [11.16, 11.67, 12.18], C.white, {proj: 0.7}); drawHoistBeam(t, F, b94[1], 12.23, {c: C.white, reach: 1.2, out: 0});
  });

  // ---- 92: brown, taller
  const H92 = q.house(rings[2], 9.65, 14.94), b92 = [1.2, 2.72, 4.15], r92 = [pair(4.05, 5.95), pair(6.88, 8.51), pair(9.86, 10.93)];
  const f92 = front('w204', H92.L, [[3.91, C.white], [99, C.brown]], [...cells([b92[0], b92[2]], 1.1, r92, SASH(3, 3), 0.08), at(b92[1], 1.1, [4.05, 5.95], SASH(3, 3)), at(b92[1], 1.1, [6.74, 8.51], SASH(3, 3)), at(b92[1], 1.1, [9.49, 10.93], SASH(2, 2)), shop(0.45, 4.9, 0.12, 3.16, [3.24, 3.69])], (t, F) => {
    shopFrame(t, F, [3.21, 3.72, 3.89], [[0.2, 0.34], [F.len - 0.17, 0.28]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.3});
    heads(t, F, b92, 1.1, r92, C.brown); for (const y of [6.79, 9.53]) { for (let k = 0; k < 3; k++) slab(t, F.f, b92[1], y + 0.18 * k + 0.1, 1.0, 0.035, 0.035, C.white, 0.03); }
    entablature(t, F, [11.72, 12.23, 12.79], C.white, {proj: 0.8});
  });

  // ---- 86: salmon brick, the brick hoist dormer
  const H86 = q.house(rings[1], 14.94, 20.51), b86 = [1.2, 2.82, 4.45], r86 = [pair(3.21, 4.93), pair(5.63, 7.44)], m = b86[1];
  const f86 = front('w204', H86.L, [[2.93, C.slateBlue], [99, C.salmon]], [...cells([b86[0], b86[2]], 1.14, r86, SASHD(1, 2)), ...cells([m], 0.95, r86, SASHD(1, 2)), at(0.75, 0.8, [0.09, 2.46], DOOR(1.91)), shop(1.4, 5.2, 0.12, 2.46, [2.54, 2.74])], (t, F) => {
    shopFrame(t, F, [2.51, 2.77, 2.91], [[0.15, 0.26], [1.27, 0.16], [F.len - 0.16, 0.26]], {pier: C.slateBlue, fascia: C.slateBlue, cornice: C.slateBlue}, {proj: 0.18});
    heads(t, F, [b86[0], b86[2]], 1.14, r86, C.salmon, C.iron); heads(t, F, [m], 0.95, r86.slice(0, 1), C.salmon, C.iron);
    for (const [x0, x1] of [[0, m - 0.85], [m + 0.85, F.len]]) { longBand(t, F, x0, x1, 8.37, 8.48, 0.1, C.white); longBand(t, F, x0, x1, 8.7, 8.84, 0.45, C.white); }
    for (const s of [0.75, 1.45, 4.2, 4.95]) slab(t, F.f, s, 8.46, 0.13, 0.28, 0.36, C.cream, 0);
    // the dormer: corbels, two cheeks round the tall light, a pointed head
    for (const sg of [-1, 1]) { slab(t, F.f, m + sg * 0.62, 7.53, 0.4, 0.3, 0.16, C.salmon, 0); slab(t, F.f, m + sg * 0.62, 7.81, 0.45, 2.56, 0.3, C.salmon, 0); }
    slab(t, F.f, m, 9.63, 0.9, 0.74, 0.3, C.salmon, 0); slab(t, F.f, m, 7.81, 0.9, 0.51, 0.3, C.salmon, 0); archBand(t, F, m, 9.58, 0.95, 0.2, C.iron, 0.1, 0.05, 0.3);
    slab(t, F.f, m, 8.32, 0.9, 1.3, 0.06, C.dark, 0); slab(t, F.f, m, 8.32, 0.06, 1.3, 0.04, C.frame, 0.06); slab(t, F.f, m, 9.07, 0.9, 0.06, 0.04, C.frame, 0.06);
    slab(t, F.f, m, 8.84, 1.68, 1.53, 1.6, C.salmon, -1.65); poly(t, F.f, m, 10.34, [[-0.88, 0], [0.88, 0], [0.88, 0.11], [0.14, 0.58], [0.1, 0.79], [-0.1, 0.79], [-0.14, 0.58], [-0.88, 0.11]], 0.5, C.salmon, -0.18);
  });

  // ---- 84: the neck gable with carved wings
  const H84 = q.house(rings[0], 20.51, 26.38), b84 = [1.08, 2.8, 4.7], a84 = 2.82, r84 = [pair(4.65, 6.51), pair(7.67, 9.49)];
  const f84 = front('w204', H84.L, [[3.91, C.slateBlue], [99, C.dkbrown]], [...cells(b84, 1.3, r84, SASH(1, 2)), at(0.78, 0.84, [0.14, 3.3], DOOR(2.19)), shop(1.4, 4.5, 0.12, 3.32, [3.4, 3.69]), at(5.12, 0.84, [0.14, 3.3], DOOR(2.19))], (t, F) => {
    shopFrame(t, F, [3.37, 3.72, 3.89], [[0.17, 0.3], [1.3, 0.14], [4.6, 0.14], [F.len - 0.15, 0.26]], {pier: C.slateBlue, fascia: C.slateBlue, cornice: C.slateBlue}, {proj: 0.3});
    heads(t, F, b84, 1.3, r84, C.dkbrown);
    scrollNeckGable(t, F.f, gable(F.len, a84, 1.02, 10.79, 12.69, 12.97, 0.24, 1.32, 13.9), {brick: C.dkbrown, stone: C.white, frame: C.frame, scroll: 0.36, wingTop: 0.2, tympanum: C.dkbrown, crownHalf: 1.12, crest: {kind: 'palmette', h: 0.95}});
    faceWindow(t, F, a84, 10.65, 1.25, 1.21, 0.05, {frame: C.frame, dark: C.dark}); slab(t, F.f, a84, 10.79, 0.07, 1.07, 0.03, C.frame, 0.15); drawHoistBeam(t, F, a84, 12.46, {c: C.white, reach: 1.5, out: 0.05});
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 13, eaves: 10.74, ridge: 12.56, across: true, acrossOnFront: true, rear: 8.37}, 1: {depth: 13, eaves: 8.7, ridge: 11.16, run: 4, rear: 7.91}, 2: {depth: 12, eaves: 12.56, ridge: 13.49, run: 4, rear: 9.3},
    3: {depth: 12, eaves: 12, ridge: 12.37, run: 3, rear: 11.62}, 4: {depth: 11, eaves: 12.18, ridge: 13.02, run: 3, rear: 11.9},
  }, {walls: [C.dkbrown, C.salmon, C.brown, C.grey, C.black], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.door, C.door, C.door, C.door, C.wine, C.door]}, [f96, f94, f92, f86, f84, f96s], [L0, LS]);
}
