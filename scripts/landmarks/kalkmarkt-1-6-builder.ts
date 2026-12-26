import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {front, line, pair, SLIM, windowKinds} from './canal-monument-row-kit';
import {planPrism} from './canted-bay-kit';
import {gableFace, gableSeat, scrollNeckGable, type V2} from './canal-gables';
import {at, entablature, fan, ironRail, joinRow, quayRow, raiseRow, ribbon, stoop, surround, urn, type RowSource} from './quay-row-kit';
import {cornerBelt, cornerCrown, cornerDormer, wideFrame} from './kalkmarkt-corner-kit';
import source from './kalkmarkt-1-6-footprints.json';

/**
 * Kalkmarkt 1-6 (monument ensemble Kalkmarkt / Montelbaanstoren, 2026-12-23): six houses from the corner of the Prins Hendrikkade, 31.2 m of front.
 * Measured on rectified municipal panoramas, one for every 5 m (b_20250108_1349_Track11, January 2025, 6 to 8 m off); the corner's other
 * side on recording_2025-06-17_09-10-34_00145. From the left:
 *  - 6: neck gable with a round pediment over a loft door and an old cream wooden front; 5: mottled brick under a deep cornice with dentils;
 *  - 4: almost black brick, windows in pairs, a cornice on consoles, a double door; 3: brown neck gable, plain brick edges, a straight cornice;
 *  - 2 and 1: one tall front under one cream cornice, wide cream window frames, round dormers with hoist beams, cream shop fronts; the ground
 *    floor of 1 is cut off at the corner and the brick above it is not.
 * The neon and posters in the tattoo shop's windows are left off; rear walls are inferred (no panorama reaches the courts).
 */
const C = {h6: 'red', h5: 'bronze', h4: 'greyBrick', h3: 'brick', h1: 'pink', cream: 'ochre', leaf: 'green', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark, SLIM), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark, SLIM);
// 4 and 3 have a heavy upright between the two lights (flat photo of 17 June 2025: about 11 and 6 cm), the other houses do not
const {SASH: SASH4} = windowKinds(C.dark, C.dark, {...SLIM, stile: 0.11}), {SASH: SASH3} = windowKinds(C.dark, C.dark, {...SLIM, stile: 0.06});
type Rows = [number, number][];

export function buildKalkmarkt16(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-23.533, 33.675], [32.187, -6.885]), {L0, P} = q, X = [37.72, 41.81, 46.21, 50.18, 55.91, 61.45, 68.92];
  const cut: [V2, V2] = [[68.92, -0.12], [69.8, -0.93]], end: V2 = [69.01, -4.98];
  const rings = ([[[37.72, -0.3], [41.81, -0.3], [40.83, -24.85], [36.55, -24.85]], [[41.81, -0.28], [46.21, -0.28], [46.44, -10.25], [46.69, -16.25], [44.19, -16.35], [44.03, -12.36], [41.32, -12.46]], [[46.21, -0.25], [50.18, -0.25], [50.83, -14.35], [48.91, -14.35], [48.75, -10.36], [46.44, -10.25]],
    [[50.18, -0.25], [55.91, -0.25], [55.92, -11.93], [53.42, -12.4], [53.42, -14.35], [50.83, -14.35]], [[55.91, -0.26], [61.45, -0.26], [61.3, -3.42], [61.02, -9.23], [57.39, -12.23], [55.92, -11.93]], [[61.45, -0.12], cut[0], cut[1], end, [61.3, -3.42]]] as V2[][]).map(r => r.map(([s, d]) => P(s, d))); joinRow(q, rings, rings.map((_, i) => i));
  const house = (i: number) => q.house(rings[i], X[i], X[i + 1]);
  const anchors = (t: BuildingTools, F: FR, ss: number[], ys: number[]) => { for (const s of ss) for (const y of ys) slab(t, F.f, s, y, 0.05, 0.44, 0.07, C.iron, 0); };
  const heads = (t: BuildingTools, F: FR, ss: number[], w: number, ys: Rows, c: Col) => { for (const s of ss) for (const y of ys) { surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.1, c, 0.22); } };
  const wide = (t: BuildingTools, F: FR, s: number, w: number, y: [number, number]) => wideFrame(t, F, s, w, y, C.cream), LID = {lintel: C.cream, moulding: C.hard} as const, DORMER = {trim: C.cream, frame: C.frame, dark: C.dark, beam: C.white} as const;

  // ---- 6
  const H6 = house(0), a6 = 2.1, m6 = pair(9.68, 11.62);
  const f6 = front('se144', H6.L, [[1.82, C.hard], [99, C.h6]], [...[0.76, 2.1, 3.38].map(s => at(s, 0.88, [7.12, 8.96], SASHD(2, 4))), at(a6, 1.06, m6, SASHD(2, 2)), ...[0.7, 3.5].map(s => at(s, 0.46, [10.24, 11.58], SASHD(1, 2))), ...[0.86, 2.16].map(s => at(s, 1.04, [2.04, 5.84], SASHD(2, 5))), at(3.52, 0.8, [1.4, 3.4], DOORD(1.8)), at(3.52, 0.8, [3.66, 5.8], SASHD(1, 2)), at(0.92, 1.04, [0.08, 1.28], SASHD(2, 1)), at(2.24, 1.0, [0.3, 1.28], SASHD(2, 1))], (t, F) => {
    heads(t, F, [0.76, 2.1, 3.38], 0.88, [[7.12, 8.96]], C.h6); surround(t, F, a6, 1.06, m6, C.white); ironRail(t, F, a6, 1.02, 9.72, 0.6, C.iron, 0.05); for (const s of [0.7, 3.5]) surround(t, F, s, 0.46, [10.24, 11.58], C.white);
    for (const [s, w] of [[0.24, 0.16], [1.51, 0.2], [2.82, 0.16], [4.02, 0.12]]) slab(t, F.f, s, 1.82, w, 4.1, 0.1, C.cream, 0); entablature(t, F, [5.94, 6.12, 6.42], C.cream, {proj: 0.3}); slab(t, F.f, 1.5, 1.8, 2.6, 0.14, 0.14, C.cream, 0); slab(t, F.f, 3.52, 3.42, 1.0, 0.14, 0.12, C.cream, 0); slab(t, F.f, 2.96, 4.2, 0.3, 0.44, 0.3, C.iron, 0.28); slab(t, F.f, 2.96, 3.8, 0.05, 0.44, 0.28, C.iron, 0);
    for (const sg of [-1, 1]) longBand(t, F, sg < 0 ? 0 : a6 + 0.8, sg < 0 ? a6 - 0.8 : F.len, 12.62, 12.82, 0.16, C.white);
    scrollNeckGable(t, F.f, {x0: 0.03, x1: F.len - 0.03, axis: a6, neckHalf: 1.0, shoulderY: 12.86, clawTopY: 14.5, corniceY: 15.1, corniceH: 0.2, corniceHalf: 1.22, apexY: 16.1, thick: 0.42, crown: 'segment'}, {brick: C.h6, stone: C.white, frame: C.frame, footY: 12.4, scroll: 0.24, wingTop: 0.16, ledge: false, tympanum: C.white, lights: [{s: a6, w: 0.96, y: [12.72, 13.76], cols: 2, frame: C.dark, depth: 0.05, ring: {w: 0.09, c: C.white}}]});
    urn(t, F, a6, 16.1, 0.6, 0.14, C.white, -0.1); drawHoistBeam(t, F, a6, 14.7, {c: C.white, reach: 1.1, out: 0.08}); anchors(t, F, [0.16, 3.94], [8.9]); stoop(t, F, 3.46, 1.28, 1.1, 0, {stone: C.hard, rail: C.iron});
  });

  // ---- 5
  const H5 = house(1), b5 = [0.88, 2.2, 3.46], y5 = [pair(6.96, 8.76), pair(9.5, 11.24), pair(12.18, 13.36)];
  const f5 = front('se144', H5.L, [[1.82, C.hard], [99, C.h5]], [...b5.flatMap(s => y5.map((y, k) => at(s, 0.92, y, SASHD(2, k === 2 ? 2 : 3)))), ...b5.slice(0, 2).map(s => at(s, 1.04, [1.94, 5.72], SASHD(2, 3))), at(3.54, 0.98, [1.44, 3.24], DOORD(1.65)), at(3.54, 0.98, [3.84, 5.7], SASHD(2, 2)), at(0.9, 0.98, [0.08, 1.34], SASHD(2, 1)), at(2.22, 0.92, [0.42, 1.34], SASHD(3, 1))], (t, F) => {
    heads(t, F, b5, 0.92, y5, C.h5); for (const s of [0.28, 1.54, 2.86, 4.22]) slab(t, F.f, s, 1.82, 0.14, 4.02, 0.09, C.cream, 0); entablature(t, F, [5.84, 6.04, 6.36], C.cream, {proj: 0.32}); slab(t, F.f, 1.52, 1.76, 2.5, 0.14, 0.15, C.hard, 0); slab(t, F.f, 3.54, 3.44, 1.12, 0.34, 0.08, C.leaf, 0); slab(t, F.f, 3.54, 3.28, 1.2, 0.1, 0.14, C.cream, 0); slab(t, F.f, 2.86, 4.2, 0.3, 0.44, 0.3, C.iron, 0.28); slab(t, F.f, 2.86, 3.8, 0.05, 0.44, 0.28, C.iron, 0);
    entablature(t, F, [13.98, 14.7, 15.62], C.white, {proj: 0.55, dentils: 0.28}); drawHoistBeam(t, F, 2.14, 14.8, {c: C.white, reach: 1.2, out: 0.1}); stoop(t, F, 3.6, 1.32, 1.3, -1, {stone: C.hard, rail: C.iron});
  });

  // ---- 4
  const H4 = house(2), b4 = [1.1, 2.94], y4 = [pair(4.22, 6.34), pair(7.1, 9.04), pair(9.84, 11.2), pair(11.98, 13.24)];
  const f4 = front('se144', H4.L, [[1.42, C.hard], [99, C.h4]], [...b4.flatMap(s => y4.map((y, k) => at(s, 1.36, y, SASH4(2, k > 1 ? 2 : 3)))), at(1.06, 1.4, [1.66, 3.62], SASH4(2, 2)), at(2.92, 1.36, [1.14, 3.02], DOORD(1.7)), at(2.92, 1.36, [3.14, 3.54], SASH4(2, 1))], (t, F) => {
    for (const s of b4) for (const y of y4) { surround(t, F, s, 1.36, y, C.white); fan(t, F, s, y[1] + 0.12, 1.46, C.h4, 0.2); ironRail(t, F, s, 1.3, y[0] + 0.04, 0.14, C.iron, 0.05); } surround(t, F, 1.06, 1.4, [1.66, 3.62], C.white); for (const s of [2.18, 3.66]) slab(t, F.f, s, 1.14, 0.1, 2.44, 0.07, C.white, 0); slab(t, F.f, 2.92, 3.04, 1.4, 0.08, 0.07, C.white, 0); slab(t, F.f, 2.92, 1.14, 0.1, 1.88, 0.06, C.white, -0.1); slab(t, F.f, 2.92, 3.56, 1.58, 0.1, 0.08, C.white, 0);
    longBand(t, F, 0, F.len, 14.26, 14.4, 0.14, C.white); entablature(t, F, [14.4, 14.86, 15.36], C.white, {proj: 0.5}); for (const s of [0.18, 1.9, F.len - 0.2]) { slab(t, F.f, s, 14.2, 0.18, 0.66, 0.24, C.white, 0); slab(t, F.f, s, 14.5, 0.22, 0.34, 0.38, C.white, 0); } stoop(t, F, 2.92, 1.02, 1.9, 0, {stone: C.hard});
  });

  // ---- 3
  const H3 = house(3), b3 = [1.12, 2.96, 4.68], y3 = [pair(4.02, 5.86), pair(6.6, 8.44), pair(9.1, 10.92)], a3 = 2.9;
  const f3 = front('se144', H3.L, [[99, C.h3]], [...b3.flatMap(s => y3.map(y => at(s, 1.12, y, SASH3(2, 2)))), at(1.08, 1.56, [1.08, 3.0], DOORD(1.7)), at(1.08, 1.56, [3.12, 3.46], SASHD(1, 1)), ...b3.slice(1).map(s => at(s, 1.12, [1.4, 3.32], SASH3(2, 2))), ...b3.slice(1).map(s => at(s, 1.12, [0.08, 0.86], SASH3(2, 1)))], (t, F) => {
    for (const s of b3) for (const y of y3) { surround(t, F, s, 1.12, y, C.white); fan(t, F, s, y[1] + 0.12, 1.24, C.h3, 0.22); ironRail(t, F, s, 1.06, y[0] + 0.04, 0.22, C.iron, 0.05); } heads(t, F, b3.slice(1), 1.12, [[1.4, 3.32]], C.h3);
    for (const s of [0.24, 1.92]) slab(t, F.f, s, 1.08, 0.12, 2.42, 0.08, C.white, 0); slab(t, F.f, 1.08, 3.5, 1.82, 0.12, 0.1, C.white, 0); slab(t, F.f, 1.08, 3.02, 1.56, 0.08, 0.07, C.white, 0); slab(t, F.f, 1.08, 1.08, 0.14, 1.92, 0.06, C.white, -0.1); fan(t, F, 1.08, 3.64, 1.8, C.h3, 0.2); poly(t, F.f, 1.08, 3.16, [[-0.26, 0], [0.26, 0], [0.12, 0.12], [0, 0.24], [-0.12, 0.12]], 0.05, C.white, -0.04);
    // the neck: brick sides that swing in, a thin edge of brick, a straight cornice with short returns
    const side = (sg: number): V2[] => Array.from({length: 8}, (_, k): V2 => { const a = k / 7 * Math.PI / 2; return [a3 + sg * (2.5 - 1.28 * Math.sin(a)), 12.9 + 2.2 * (1 - Math.cos(a))]; });
    gableFace(t, F.f, [[0.03, 11.5], [F.len - 0.03, 11.5], [F.len - 0.03, 12.9], ...side(1), [a3 + 1.22, 15.62], [a3 - 1.22, 15.62], ...side(-1).reverse(), [0.03, 12.9]], 0.42, C.h3, 0.05, [{s: a3 + 0.06, w: 1.14, y: [11.84, 12.98], head: 'flat', cols: 2, rows: 1, frame: C.frame, ring: {w: 0.09, c: C.white}, sill: C.white}, {s: a3 + 0.02, w: 0.62, y: [13.82, 14.7], head: 'flat', cols: 1, rows: 1, frame: C.frame, ring: {w: 0.08, c: C.white}}], C.frame);
    ribbon(t, F, side(1).reverse(), 0.1, 0.5, C.h3, -0.35); ribbon(t, F, side(-1), 0.1, 0.5, C.h3, -0.35); for (const sg of [-1, 1]) slab(t, F.f, a3 + sg * 2.68, 12.88, 0.34, 0.1, 0.5, C.hard, -0.36);
    slab(t, F.f, a3, 15.5, 2.6, 0.34, 0.62, C.white, -0.46); slab(t, F.f, a3, 15.84, 2.8, 0.16, 0.7, C.white, -0.42); slab(t, F.f, a3, 16.0, 2.98, 0.18, 0.84, C.white, -0.44); drawHoistBeam(t, F, a3 - 0.1, 15.0, {c: C.white, reach: 1.3, out: 0.08}); anchors(t, F, [0.2, 2.06, 3.82, 5.5], [5.9, 8.6]); stoop(t, F, 1.08, 0.96, 2.0, 0, {stone: C.hard});
  });

  // ---- 2 and 1: the same cream cornice, window frames and shop fronts
  const caps = (t: BuildingTools, F: FR, ss: number[]) => { for (const s of ss) { slab(t, F.f, s, 6.0, 0.36, 6.7, 0.06, C.h1, 0); slab(t, F.f, s, 12.7, 0.46, 0.24, 0.13, C.hard, 0); } };
  const H2 = house(4), y2 = [pair(6.28, 7.94), pair(8.76, 10.36), pair(11.62, 12.52)], c2 = 2.98;
  const f2 = front('se144', H2.L, [[99, C.h1]], [...[1.22, 4.86].flatMap(s => y2.map((y, k) => at(s, 0.62, y, SASHD(2, k === 2 ? 2 : 4)))), at(c2, 1.32, y2[0], SASHD(4, 4)), at(c2, 1.32, [8.8, 10.5], SASHD(4, 4)), at(c2, 1.32, [11.06, 12.52], SASHD(2, 2)), at(1.36, 1.6, [1.5, 5.06], SASHD(3, 5)), at(2.96, 0.98, [0.52, 2.58], DOORD(2.0)), at(2.96, 1.0, [3.28, 5.06], SASHD(3, 2)), at(4.7, 1.62, [1.28, 5.06], SASHD(3, 5)), at(4.6, 1.3, [0.1, 0.92], SASHD(2, 1))], (t, F) => {
    for (const s of [1.22, 4.86]) for (const y of y2) wide(t, F, s, 0.62, y); wide(t, F, c2, 1.32, y2[0]); wide(t, F, c2, 1.32, [8.8, 10.5]); wide(t, F, c2, 1.32, [11.06, 12.52]); cornerCrown(t, F, 12.98, C.cream); caps(t, F, [0.22, 2.02]); cornerBelt(t, F, 5.2, LID);
    for (const [s, w] of [[0.42, 0.24], [2.32, 0.24], [3.68, 0.34], [5.52, 0.04]]) slab(t, F.f, s, w < 0.1 ? 1.2 : 0.4, w, w < 0.1 ? 4.0 : 4.8, 0.1, C.cream, 0); for (const [s, w] of [[1.36, 1.7], [4.68, 1.7]]) { slab(t, F.f, s, 1.1, w, 0.16, 0.2, C.cream, 0); longBand(t, F, s - w / 2 + 0.06, s + w / 2 - 0.06, 3.28, 3.4, 0.06, C.cream); } slab(t, F.f, 2.96, 2.62, 1.0, 0.6, 0.06, C.cream, 0); slab(t, F.f, 2.96, 2.74, 0.8, 0.34, 0.03, C.leaf, 0.06);
    cornerDormer(t, F, c2, 14.0, DORMER); anchors(t, F, [0.6, 1.98, 4.04], [8.2, 10.8]); stoop(t, F, 2.96, 0.46, 1.4, 0, {stone: C.hard});
  });
  const H1 = house(5), b1 = [0.92, 2.96, 5.0, 6.74], y1 = [pair(6.02, 7.76), pair(8.52, 10.24), pair(11.04, 12.36)], shop1 = [1.52, 3.76, 6.06];
  const f1 = front('se144', H1.L, [[99, C.h1]], [...b1.flatMap(s => y1.map((y, k) => at(s, 1.16, y, SASHD(3, k === 2 ? 3 : 4)))), ...shop1.map(s => at(s, 1.62, [1.3, 4.74], SASHD(3, 4))), at(1.3, 0.8, [0.1, 0.54], SASHD(1, 1)), at(3.9, 1.04, [0.08, 0.84], SASHD(2, 1))], (t, F) => {
    for (const s of b1) for (const y of y1) wide(t, F, s, 1.16, y); slab(t, F.f, b1[2], 10.44, 1.44, 0.46, 0.05, C.cream, 0); cornerCrown(t, F, 12.98, C.cream, {t1: F.len + 0.76}); caps(t, F, [1.94, 3.98]); cornerBelt(t, F, 4.96, LID, {t1: F.len + 0.6}); slab(t, F.f, 3.74, 1.02, 7.3, 0.18, 0.18, C.cream, 0);
    for (const [s, w] of [[0.4, 0.56], [2.64, 0.54], [4.91, 0.6], [7.17, 0.56]]) { slab(t, F.f, s, 1.2, w, 3.76, 0.1, C.cream, 0); slab(t, F.f, s, 1.4, w - 0.2, 3.2, 0.05, C.cream, 0.1); }
    cornerDormer(t, F, b1[2], 14.0, DORMER); anchors(t, F, [1.94, 3.98], [8.3]);
  });
  // the corner: a door in the cut, the brick above it square
  const K = line(P(...cut[0]), P(...cut[1])), S = line(P(...cut[1]), P(...end)), square: V2[] = [[0, 0], [0.756, 0.713], [K.L, 0]];
  const fK = front('corner', K, [[4.96, C.cream], [99, C.h1]], [at(0.6, 0.78, [0.12, 2.5], DOORD(2.2)), at(0.6, 0.74, [2.76, 4.0], SASHD(1, 1))], (t, F) => {
    planPrism(t, F.f, square, 4.96, 9.0, C.h1); for (const s of [0.09, 1.11]) slab(t, F.f, s, 0.1, 0.14, 4.8, 0.08, C.cream, 0); slab(t, F.f, 0.6, 2.54, 0.96, 0.16, 0.1, C.cream, 0); slab(t, F.f, 0.6, 4.06, 0.96, 0.14, 0.1, C.cream, 0); for (const sg of [-1, 1]) ribbon(t, F, [[0.6 + sg * 0.3, 2.86], [0.6 + sg * 0.06, 3.38], [0.6 + sg * 0.3, 3.92]], 0.04, 0.03, C.white, -0.03); slab(t, F.f, 0.6, 0.0, 1.0, 0.1, 0.24, C.hard, 0);
  });
  const fS = front('ne54', S, [[99, C.h1]], [...[0.72, 2.56].flatMap(s => y1.map((y, k) => at(s, 1.16, y, SASHD(3, k === 2 ? 3 : 4)))), at(0.84, 1.1, [1.3, 4.74], SASHD(2, 4))], (t, F) => {
    for (const s of [0.72, 2.56]) for (const y of y1) wide(t, F, s, 1.16, y); slab(t, F.f, 2.56, 10.44, 1.44, 0.46, 0.05, C.cream, 0); cornerCrown(t, F, 12.98, C.cream, {t0: -0.6}); cornerBelt(t, F, 4.96, LID, {t0: -0.6}); for (const s of [0.15, 1.52]) slab(t, F.f, s, 0.1, 0.24, 4.86, 0.1, C.cream, 0); slab(t, F.f, 0.84, 1.02, 1.12, 0.18, 0.18, C.cream, 0); anchors(t, F, [1.64], [8.3]);
  });

  const seat = (i: number, y: number) => ({across: true, acrossOnFront: true, steps: [gableSeat(P(X[i], 0), P(X[i + 1], 0), y)]});
  raiseRow(b, raw, q, rings, {
    0: {depth: 12, eaves: 12.5, ridge: 14.8, rear: 9, ...seat(0, 12.4)}, 1: {depth: 10, eaves: 15.5, ridge: 16.2, run: 2.6, rear: 11}, 2: {depth: 10, eaves: 15.2, ridge: 15.9, run: 2.6, rear: 11}, 3: {depth: 11.6, eaves: 11.6, ridge: 14.9, rear: 9, ...seat(3, 11.5)},
    4: {depth: 9, eaves: 13.95, ridge: 17.6, run: 3.6, rear: 12}, 5: {depth: 3.3, eaves: 13.95, ridge: 17.2, run: 1.6, rear: 13.9},
  }, {walls: [C.h6, C.h5, C.h4, C.h3, C.h1, C.h1], roof: C.slate, ledge: C.cream, frame: C.frame, doors: [C.leaf, C.leaf, C.leaf, C.leaf, C.leaf, null, C.leaf, null], plainLeaves: true}, [f6, f5, f4, f3, f2, f1, fK, fS], [L0, K, S]);
}
