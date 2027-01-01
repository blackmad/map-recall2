import type {BuildingTools} from './cultural-builders';
import {disc, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {front, line, pair, windowKinds} from './canal-monument-row-kit';
import {cantedBayOn} from './canted-bay-kit';
import {bellGable, gableFace, gableSeat, scrollNeckGable, volute, type V2} from './canal-gables';
import {archBand, at, entablature, fan, ironRail, joinRow, quayRow, raiseRow, ribbon, stoop, surround, urn, type RowSource} from './quay-row-kit';
import source from './kalkmarkt-7-13-footprints.json';

/**
 * Kalkmarkt 7-13 (monument ensemble Kalkmarkt / Montelbaanstoren, 2026-12-23): seven houses on the quay of the Oude Schans, 37.7 m of front.
 * Measured on rectified municipal panoramas, one for every 5 m (b_20250108_1349_Track11, January 2025, 4 to 6 m off). From the left:
 *  - 13 (1700s): dark bell gable with a stone edge over an old cream wooden front; 12: brown brick under a deep white cornice; 11: red painted brick;
 *  - 10: four tall floors, a cornice on four consoles, a stoop with iron balusters, the stone band of a cloth warehouse;
 *  - 9 (1880s): brick with cream stone blocks, a stone oriel over two floors on lion heads, a stepped and curved gable;
 *  - 8: neck gable with shutters at its hoist doors and three carved stones; 7: neck gable with white carved wings, a white door case, a pale blue foot.
 * The band's lettering on 10 and the pictures on 8's stones are left plain; rear walls are inferred (no panorama reaches the courts).
 */
const C = {dark13: 'pink', brown: 'bronze', red: 'red', h10: 'brick', h9: 'greyBrick', stone: 'ochre', base: 'blue', leaf: 'green', ivy: 'sandstone', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);
const round = (s: number, w: number, y: [number, number], o: Win['o']): Win => at(s, w, y, o, {head: {spring: y[1] - w * 0.48, seg: 5}});

export function buildKalkmarkt713(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [0.214, 4.497], [55.934, -36.063]), {L0, P} = q, X = [0, 3.87, 8.33, 12.66, 19.11, 25.3, 31.48, 37.72];
  const rings = ([[[0, 0], [3.87, 0], [3.6, -8.93], [-1.84, -8.9]], [[3.87, 0], [8.33, 0], [7.91, -8.96], [3.6, -8.93]], [[8.33, -0.02], [12.66, -0.02], [12.24, -9.02], [7.91, -8.96]], [[12.66, -0.2], [19.11, -0.2], [18.01, -23.5], [11.66, -21.1]],
    [[19.11, -0.25], [25.3, -0.25], [24.15, -24.59], [18.01, -23.52]], [[25.3, -0.3], [31.48, -0.3], [30.28, -25.66], [24.15, -24.59]], [[31.48, -0.3], [37.72, -0.3], [36.67, -21.9], [30.46, -21.9]]] as V2[][]).map(r => r.map(([s, d]) => P(s, d))); joinRow(q, rings, rings.map((_, i) => i));
  const house = (i: number) => q.house(rings[i], X[i], X[i + 1]);
  const anchors = (t: BuildingTools, F: FR, ss: number[], ys: number[]) => { for (const s of ss) for (const y of ys) slab(t, F.f, s, y, 0.05, 0.44, 0.07, C.iron, 0); };
  const heads = (t: BuildingTools, F: FR, ss: number[], w: number, ys: [number, number][], c: Col, sill: Col = C.white) => { for (const s of ss) for (const y of ys) { surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.1, c, 0.22); if (sill !== C.white) slab(t, F.f, s, y[0] - 0.16, w + 0.3, 0.21, 0.17, sill, 0); } };

  // ---- 13
  const H13 = house(0), a13 = 1.98, b13 = [1.2, 2.96], y13 = [pair(6.22, 8.2), pair(9.06, 11.02)];
  const f13 = front('se144', H13.L, [[5.3, C.white], [99, C.dark13]], [...b13.flatMap(s => y13.map(y => at(s, 1.14, y, SASHD(2, 3)))), at(a13 + 0.16, 1.14, [12.08, 13.22], SASHD(2, 2)), at(0.82, 1.02, [0.22, 2.5], DOORD(2.2)), at(0.82, 1.02, [2.74, 5.0], SASHD(2, 2)), at(2.1, 1.08, [1.02, 5.0], SASHD(2, 4)), at(3.24, 0.74, [1.02, 5.0], SASHD(2, 4))], (t, F) => {
    for (const s of [0.16, 1.46, 2.76, 3.72]) { slab(t, F.f, s, 0.02, 0.2, 5.1, 0.12, C.white, 0); slab(t, F.f, s, 4.98, 0.28, 0.16, 0.18, C.white, 0); } entablature(t, F, [5.14, 5.42, 5.82], C.white, {proj: 0.4}); slab(t, F.f, 2.68, 0.86, 1.98, 0.12, 0.16, C.white, 0); slab(t, F.f, 1.46, 2.9, 0.2, 0.3, 0.24, C.iron, 0.14);
    heads(t, F, b13, 1.14, y13, C.dark13); surround(t, F, a13 + 0.16, 1.14, [12.08, 13.22], C.white); fan(t, F, a13 + 0.16, 13.3, 1.2, C.dark13, 0.16); anchors(t, F, [0.3, 2.08, 3.68], [8.5, 11.5]);
    bellGable(t, F.f, {axis: a13, x0: 0.03, x1: F.len - 0.03, shoulderY: 13.5, neckHalf: 0.86, clawTopY: 15.5, corniceHalf: 1.08, corniceY: 16.2, corniceH: 0.2, apexY: 17.0, crown: 'segment', thick: 0.42}, {brick: C.dark13, stone: C.white, footY: 13.4, feet: {kind: 'scroll', r: 0.24}, band: 0.13, lights: [{s: a13 + 0.16, w: 0.56, y: [14.12, 14.84], head: 'flat', cols: 1, rows: 1, frame: C.frame, ring: {w: 0.07, c: C.white}}]});
    drawHoistBeam(t, F, a13 + 0.2, 15.7, {c: C.white, reach: 1.1, out: 0.06});
  });

  // ---- 12
  const H12 = house(1), b12 = [1.36, 3.34], y12 = [pair(4.24, 6.0), pair(6.8, 8.56), pair(9.46, 11.16)];
  const f12 = front('se144', H12.L, [[1.12, C.hard], [99, C.brown]], [...b12.flatMap(s => y12.map(y => at(s, 1.32, y, SASH(3, 3)))), at(1.32, 1.36, [1.18, 2.86], DOORD(1.6)), at(1.32, 1.36, [2.96, 3.44], SASH(2, 1)), at(3.34, 1.24, [1.3, 3.44], SASH(3, 4)), at(3.3, 1.2, [0.06, 0.52], SASHD(1, 1)), at(1.52, 0.44, [12.14, 13.16], SASH(1, 2)), at(2.42, 0.9, [12.14, 13.16], SASH(2, 1)), at(3.3, 0.44, [12.14, 13.16], SASH(1, 2))], (t, F) => {
    heads(t, F, b12, 1.32, y12, C.brown); surround(t, F, 3.34, 1.24, [1.3, 3.44], C.white); fan(t, F, 3.34, 3.56, 1.34, C.brown, 0.22); fan(t, F, 1.32, 3.56, 1.5, C.brown, 0.22); for (const s of [0.58, 2.06]) slab(t, F.f, s, 1.18, 0.1, 2.3, 0.07, C.white, 0); slab(t, F.f, 1.32, 1.18, 0.09, 1.7, 0.05, C.white, -0.1); slab(t, F.f, 1.32, 3.44, 1.58, 0.1, 0.07, C.white, 0);
    slab(t, F.f, 2.42, 11.98, 2.4, 0.14, 0.14, C.white, 0); slab(t, F.f, 2.42, 13.18, 2.4, 0.1, 0.07, C.white, 0); for (const s of [1.84, 3.0]) slab(t, F.f, s, 12.1, 0.14, 1.08, 0.06, C.white, 0); slab(t, F.f, 1.3, 3.72, 0.5, 0.18, 0.1, C.base, 0); anchors(t, F, [0.3, 2.36, 4.2], [5.96, 8.66, 11.3]);
    entablature(t, F, [13.96, 14.56, 15.3], C.white, {proj: 0.55}); stoop(t, F, 1.32, 1.1, 1.7, 0, {stone: C.hard});
  });

  // ---- 11
  const H11 = house(2), b11 = [1.04, 2.96], y11 = [pair(4.16, 5.96), pair(6.76, 8.52), pair(9.38, 11.14)];
  const f11 = front('se144', H11.L, [[1.2, C.hard], [99, C.red]], [...y11.flatMap(y => [at(b11[0], 1.02, y, SASHD(2, 3)), at(b11[1], 1.36, y, SASHD(3, 3))]), at(0.98, 1.16, [1.08, 2.92], DOORD(1.7)), at(0.98, 1.16, [3.04, 3.56], SASHD(2, 1)), at(2.98, 1.28, [1.34, 3.56], SASHD(2, 3)), at(2.96, 1.1, [0.06, 0.56], SASHD(1, 1))], (t, F) => {
    for (const y of y11) { heads(t, F, [b11[0]], 1.02, [y], C.red, C.hard); heads(t, F, [b11[1]], 1.36, [y], C.red, C.hard); } surround(t, F, 2.98, 1.28, [1.34, 3.56], C.leaf); for (const s of [0.34, 1.62]) slab(t, F.f, s, 1.08, 0.1, 2.5, 0.07, C.leaf, 0); slab(t, F.f, 0.98, 2.94, 1.24, 0.09, 0.08, C.white, 0); slab(t, F.f, 1.3, 3.5, 0.24, 0.36, 0.26, C.iron, 0.14); anchors(t, F, [0.28, 1.96, 3.98], [6.1, 8.7]);
    entablature(t, F, [11.9, 12.6, 13.4], C.white, {proj: 0.5}); drawHoistBeam(t, F, 1.7, 12.9, {c: C.white, reach: 1.3, out: 0.1}); stoop(t, F, 0.98, 0.98, 1.4, 0, {stone: C.hard});
  });

  // ---- 10
  const H10 = house(3), b10 = [1.3, 3.3, 5.2], y10 = [pair(7.24, 9.24), pair(10.4, 12.02), pair(13.3, 14.62)];
  const f10 = front('se144', H10.L, [[2.62, C.hard], [2.96, C.hard], [99, C.h10]], [...b10.flatMap(s => y10.map((y, k) => at(s, 1.28, y, SASHD(2, k === 2 ? 2 : 3)))), at(1.3, 1.26, [2.26, 4.16], DOORD(1.85)), round(1.3, 1.2, [4.3, 6.24], SASHD(2, 1)), at(3.3, 1.12, [3.06, 6.26], SASHD(1, 2)), at(5.16, 1.12, [3.06, 6.26], SASHD(1, 2)), at(1.34, 1.1, [0.06, 1.46], DOORD(1.3)), at(3.3, 1.12, [0.74, 1.86], SASHD(2, 1)), at(5.16, 1.12, [0.74, 1.86], SASHD(2, 1))], (t, F) => {
    longBand(t, F, 0, F.len, 2.56, 2.62, 0.05, C.white); longBand(t, F, 0, F.len, 2.88, 2.98, 0.1, C.hard); for (const s of b10) for (const y of y10) { surround(t, F, s, 1.28, y, C.white); fan(t, F, s, y[1] + 0.12, 1.38, C.h10, 0.24); slab(t, F.f, s, y[0] - 0.16, 1.6, 0.21, 0.17, C.hard, 0); } for (const s of [3.3, 5.16]) { fan(t, F, s, 6.3, 1.2, C.h10, 0.24); ironRail(t, F, s, 1.1, 10.44, 0.2, C.iron, 0.05); }
    for (const s of [0.58, 2.02]) slab(t, F.f, s, 2.26, 0.12, 4.06, 0.08, C.white, 0); slab(t, F.f, 1.3, 6.32, 1.56, 0.12, 0.1, C.white, 0); slab(t, F.f, 1.3, 4.16, 1.32, 0.14, 0.1, C.white, 0); for (const sg of [-1, 1]) slab(t, F.f, 1.3 + sg * 0.3, 2.56, 0.05, 1.3, 0.05, C.white, -0.12);
    longBand(t, F, 0, F.len, 16.2, 16.56, 0.14, C.white); entablature(t, F, [16.56, 17.1, 17.72], C.white, {proj: 0.66}); for (const s of [0.3, 2.4, 4.3, 6.15]) { slab(t, F.f, s, 16.1, 0.26, 0.8, 0.24, C.white, 0); slab(t, F.f, s, 16.6, 0.32, 0.56, 0.48, C.white, 0); }
    stoop(t, F, 1.24, 1.84, 2.3, 1, {stone: C.hard, rail: C.iron}); slab(t, F.f, 1.34, 0.06, 0.84, 1.28, 0.05, C.leaf, 0.98); for (const s of [0.24, 2.24]) { slab(t, F.f, s, 1.84, 0.13, 1.0, 0.13, C.iron, 0.8); urn(t, F, s, 2.84, 0.2, 0.09, C.iron, 0.86); }
  });

  // ---- 9
  const H9 = house(4), a9 = 3.18, b9 = [1.15, 5.06], y9 = [pair(5.94, 7.9), pair(9.06, 10.8), pair(11.94, 13.46)], w9 = H9.len;
  const bands9 = [2.72, 3.5, 4.3, 6.4, 7.3, 8.5, 9.4, 10.3, 11.4, 12.4, 13.3];
  const half: V2[] = [[3.06, 15.0], [2.62, 15.3], [2.34, 15.95], [2.3, 16.5], [1.95, 16.5], [1.72, 16.8], [1.34, 17.3], [1.3, 17.75], [1.0, 17.75], [0.96, 18.6]];
  const f9 = front('se144', H9.L, [[1.98, C.hard], [2.32, C.hard], [99, C.h9]], [...b9.flatMap(s => y9.map(y => at(s, 1.08, y, SASH(1, 2), {head: {spring: y[1] - 0.14, segmental: true}}))), round(b9[0], 1.22, [0.34, 4.72], DOORD(3.3)), round(3.12, 1.12, [2.5, 4.66], SASH(1, 2)), round(b9[1], 1.12, [2.5, 4.66], SASH(1, 2)), at(3.12, 1.0, [0.86, 1.92], SASH(1, 1)), at(b9[1], 1.0, [0.3, 1.92], DOORD(1.5))], (t, F) => {
    // cream blocks: the corners, bands over the ground floor, keys and springers round every window
    for (const [k, y] of bands9.entries()) for (const s of [0.16, w9 - 0.16]) slab(t, F.f, s, y, k % 2 ? 0.44 : 0.3, 0.3, 0.07, C.stone, 0); for (const y of [2.72, 3.5, 4.3]) for (const [s0, s1] of [[1.9, 2.42], [3.82, 4.36]]) longBand(t, F, s0, s1, y, y + 0.3, 0.05, C.stone);
    for (const s of [b9[0], 3.12, b9[1]]) { archBand(t, F, s, 4.2, 1.3, 0.62, C.h9, 0.3, 0.07); slab(t, F.f, s, 4.82, 0.26, 0.42, 0.13, C.stone, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.62, 4.62, 0.28, 0.22, 0.1, C.stone, 0); }
    for (const s of b9) for (const y of y9) { archBand(t, F, s, y[1] - 0.1, 1.24, 0.16, C.h9, 0.3, 0.06); slab(t, F.f, s, y[1] + 0.06, 0.24, 0.4, 0.11, C.stone, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.62, y[1] - 0.06, 0.24, 0.3, 0.11, C.stone, 0); slab(t, F.f, s, y[0] - 0.18, 1.36, 0.17, 0.18, C.hard, 0); }
    longBand(t, F, 0, w9, 2.26, 2.42, 0.13, C.hard); longBand(t, F, 0, w9, 5.36, 5.56, 0.12, C.stone); longBand(t, F, 0, w9, 14.2, 14.36, 0.16, C.hard); longBand(t, F, 0, w9, 14.36, 14.56, 0.3, C.hard); for (const y of [0.5, 0.98, 1.46]) longBand(t, F, 3.8, 4.4, y, y + 0.05, 0.04, C.white);
    for (const s of [2.3, 4.04]) { slab(t, F.f, s, 4.12, 0.3, 0.3, 0.26, C.stone, 0); slab(t, F.f, s, 4.42, 0.44, 0.52, 0.5, C.stone, 0); slab(t, F.f, s, 4.94, 0.5, 0.24, 0.72, C.stone, 0); disc(t, F.f, s, 4.72, 0.2, 0.12, C.stone, 0.5); }
    cantedBayOn(t, F.f, {plan: {t: a9, base: 2.16, front: 2.06, out: 0.7}, body: [5.2, 11.44], colours: {wall: C.h9, trim: C.stone, glass: 'glass', frame: C.frame}, windows: [{y0: 5.86, y1: 7.7, cols: 2, rows: 2, rowWeights: [1.7, 1], sideCols: 1, margin: 0.22, out: 0.02}, {y0: 8.8, y1: 10.5, cols: 2, rows: 2, rowWeights: [1.7, 1], sideCols: 1, margin: 0.22, out: 0.02}], bands: [{y: 5.16, h: 0.16, d: 0.12, colour: C.stone}, {y: 5.32, h: 0.34, d: 0.04, colour: C.stone}, {y: 5.66, h: 0.12, d: 0.12, colour: C.hard}, {y: 7.84, h: 0.16, d: 0.06, colour: C.stone}, {y: 8.02, h: 0.18, d: 0.2, colour: C.hard}, {y: 8.24, h: 0.34, d: 0.05, colour: C.stone}, {y: 8.6, h: 0.12, d: 0.12, colour: C.hard}, {y: 10.64, h: 0.2, d: 0.06, colour: C.stone}, {y: 11.16, h: 0.14, d: 0.12, colour: C.stone}, {y: 11.32, h: 0.2, d: 0.26, colour: C.hard}]});
    for (const y of [6.2, 6.9, 9.1, 9.8]) for (const sg of [-1, 1]) slab(t, F.f, a9 + sg * 0.92, y, 0.18, 0.28, 0.04, C.stone, 0.7); ironRail(t, F, a9, 1.94, 11.6, 0.62, C.iron, 0.66); for (const sg of [-1, 1]) slab(t, F.f, a9 + sg * 0.98, 12.18, 0.05, 0.05, 0.66, C.iron, 0);
    at9(t, F, half);
  });
  function at9(t: BuildingTools, F: FR, h: V2[]) {
    const mid = w9 / 2, R = h.map(([x, y]): V2 => [mid + x, y]), L = h.map(([x, y]): V2 => [mid - x, y]).reverse();
    gableFace(t, F.f, [[0.03, 14.1], [w9 - 0.03, 14.1], ...R, ...L], 0.42, C.h9, 0.05, [2.35, 3.95].map(s => ({s, w: 0.72, y: [14.84, 15.76] as V2, head: 'flat' as const, cols: 1, rows: 2, frame: C.frame, ring: {w: 0.1, c: C.stone}})), C.frame);
    for (const [y, x0, x1] of [[15.9, 2.36, 1.3], [16.6, 1.8, 0], [17.5, 1.3, 0]] as [number, number, number][]) for (const sg of [-1, 1]) slab(t, F.f, mid + sg * (x0 + x1) / 2, y, x0 - x1 - 0.02, 0.18, 0.05, C.stone, 0.05);
    for (const sg of [-1, 1]) { const run = h.slice(0, 4).map(([x, y]): V2 => [mid + sg * x, y]), run2 = h.slice(4, 8).map(([x, y]): V2 => [mid + sg * x, y]); for (const r of [run, run2]) ribbon(t, F, sg > 0 ? r.slice().reverse() : r, 0.14, 0.5, C.hard, -0.32); volute(t, F.f, mid + sg * 2.12, 16.72, 0.2, sg as -1 | 1, C.hard, {out: 0.05, d: 0.12, back: 0.3}); slab(t, F.f, mid + sg * 1.16, 17.75, 0.36, 0.14, 0.52, C.hard, -0.34); }
    disc(t, F.f, mid, 17.06, 0.24, 0.05, C.stone, 0.05); disc(t, F.f, mid, 17.06, 0.15, 0.08, C.dark, 0.05); slab(t, F.f, mid, 18.6, 2.2, 0.16, 0.56, C.hard, -0.36); poly(t, F.f, mid, 18.76, [[-0.9, 0], [0.9, 0], [0.2, 0.42], [-0.2, 0.42]], 0.4, C.hard, -0.3); urn(t, F, mid, 19.18, 0.6, 0.13, C.hard, -0.1);
  }

  // ---- 8
  const H8 = house(5), a8 = 3.08, b8 = [1.2, 3.06, 4.9], y8 = [pair(6.2, 8.56), pair(9.6, 11.4)];
  const f8 = front('se144', H8.L, [[1.9, C.hard], [99, C.brown]], [...b8.flatMap(s => y8.map(y => at(s, 1.26, y, SASHD(3, y[0] < 7 ? 4 : 3)))), ...[b8[0], b8[2]].map(s => at(s, 1.26, [12.2, 13.4], SASHD(3, 2))), at(b8[1], 1.16, [12.2, 13.4], SASHD(1, 1)), at(1.12, 1.24, [1.44, 3.56], DOORD(2.0)), at(1.12, 1.24, [3.74, 4.94], SASHD(3, 2)), ...b8.slice(1).map(s => at(s, 1.24, [2.12, 4.96], SASHD(3, 4))), at(b8[1], 1.1, [0.36, 1.12], SASHD(2, 1)), at(b8[2], 1.2, [0.1, 1.2], SASHD(2, 1))], (t, F) => {
    heads(t, F, b8, 1.26, y8, C.brown); heads(t, F, [b8[0], b8[2]], 1.26, [[12.2, 13.4]], C.brown); heads(t, F, b8.slice(1), 1.24, [[2.12, 4.96]], C.brown); for (const s of [0.44, 1.8]) slab(t, F.f, s, 1.44, 0.11, 3.54, 0.08, C.white, 0); slab(t, F.f, 1.12, 3.58, 1.5, 0.14, 0.14, C.white, 0); slab(t, F.f, 1.12, 4.98, 1.5, 0.1, 0.08, C.white, 0); fan(t, F, 1.12, 5.1, 1.4, C.brown, 0.22);
    // the three carved stones: a white frame, a field and a shape in relief
    for (const [s, w] of [[b8[0] - 0.08, 0.74], [b8[1] - 0.02, 1.3], [b8[2], 0.74]]) { slab(t, F.f, s, 5.44, w, 0.54, 0.06, C.white, 0); slab(t, F.f, s, 5.5, w - 0.1, 0.4, 0.06, C.stone, 0.05); if (w > 1) { poly(t, F.f, s, 5.54, [[-0.42, 0.1], [-0.34, 0], [0.34, 0], [0.44, 0.12]], 0.05, C.hard, 0.1); for (const x of [-0.2, 0.05, 0.26]) poly(t, F.f, s + x, 5.66, [[-0.08, 0], [0.09, 0], [0.05, 0.2], [-0.05, 0.2]], 0.05, C.white, 0.1); } else disc(t, F.f, s, 5.7, 0.13, 0.05, C.hard, 0.1); }
    // shutters standing open at the hoist doors
    for (const y of [12.16, 14.5]) for (const sg of [-1, 1]) slab(t, F.f, b8[1] + sg * 0.7, y, 0.06, y < 13 ? 1.3 : 1.05, 0.56, C.leaf, 0.05);
    scrollNeckGable(t, F.f, {x0: 0.03, x1: F.len - 0.03, axis: a8, neckHalf: 1.12, shoulderY: 14.3, clawTopY: 16.1, corniceY: 16.5, corniceH: 0.22, corniceHalf: 1.42, apexY: 17.5, thick: 0.42, crown: 'segment'}, {brick: C.brown, stone: C.white, frame: C.frame, footY: 13.9, scroll: 0.4, wingTop: 0.2, shell: true, crownHalf: 1.1, lights: [{s: b8[1], w: 1.12, y: [14.56, 15.5], cols: 2, frame: C.frame, depth: 0.05, ring: {w: 0.08, c: C.white}}]});
    drawHoistBeam(t, F, a8, 16.0, {c: C.white, reach: 1.3, out: 0.08}); slab(t, F.f, a8, 16.24, 0.4, 0.9, 0.5, C.white, 0.05); anchors(t, F, [0.22, 2.12, 3.98, 5.96], [8.7, 11.7]); stoop(t, F, 1.0, 1.3, 1.8, 1, {stone: C.hard, rail: C.iron});
  });

  // ---- 7
  const H7 = house(6), a7 = 3.08, b7 = [1.22, 3.02, 4.86], y7 = [pair(6.74, 8.94), pair(9.86, 12.04), pair(13.02, 14.24)];
  const f7 = front('se144', H7.L, [[2.62, C.base], [99, C.dark13]], [...b7.flatMap(s => y7.map((y, k) => at(s, 1.26, y, SASHD(2, k === 2 ? 2 : 3)))), ...b7.slice(0, 2).map(s => at(s, 1.22, [2.78, 5.84], SASHD(2, 3))), at(4.8, 1.02, [2.08, 4.4], DOORD(2.2)), at(4.8, 1.02, [4.62, 5.86], SASHD(1, 1)), at(1.2, 1.36, [0.34, 2.06], DOORD(1.6)), at(3.04, 1.14, [0.86, 1.84], SASHD(2, 1))], (t, F) => {
    longBand(t, F, 0, F.len, 2.56, 2.7, 0.1, C.base); for (const s of b7) for (const y of y7) { surround(t, F, s, 1.26, y, C.white); fan(t, F, s, y[1] + 0.12, 1.36, C.dark13, 0.22); slab(t, F.f, s, y[0] - 0.16, 1.6, 0.21, 0.17, C.base, 0); } for (const s of b7.slice(0, 2)) { surround(t, F, s, 1.22, [2.84, 5.84], C.white); fan(t, F, s, 5.98, 1.34, C.dark13, 0.22); }
    for (const s of [4.12, 5.5]) { slab(t, F.f, s, 2.08, 0.36, 3.86, 0.13, C.white, 0); slab(t, F.f, s, 5.94, 0.42, 0.14, 0.2, C.white, 0); } slab(t, F.f, 4.81, 4.42, 1.04, 0.18, 0.16, C.white, 0); slab(t, F.f, 4.81, 5.88, 1.06, 0.2, 0.1, C.white, 0); slab(t, F.f, 4.81, 6.1, 1.86, 0.2, 0.2, C.white, 0); slab(t, F.f, 4.81, 6.3, 2.0, 0.14, 0.36, C.white, 0); disc(t, F.f, 4.81, 6.18, 0.1, 0.06, C.white, 0.2);
    for (const sg of [-1, 1]) ribbon(t, F, Array.from({length: 9}, (_, k): V2 => { const a = Math.PI * k / 8; return [4.8 + sg * (0.46 - 0.6 * Math.sin(a)), 5.24 - sg * 0.56 * Math.cos(a)]; }), 0.045, 0.04, C.white, -0.02); slab(t, F.f, 3.86, 4.7, 0.3, 0.56, 0.3, C.iron, 0.28); slab(t, F.f, 3.86, 4.3, 0.05, 0.44, 0.28, C.iron, 0);
    // the white cornice at the wings' feet, with a crowned block at either end
    scrollNeckGable(t, F.f, {x0: 0.03, x1: F.len - 0.03, axis: a7, neckHalf: 1.18, shoulderY: 14.96, clawTopY: 17.0, corniceY: 17.36, corniceH: 0.22, corniceHalf: 1.46, apexY: 18.4, thick: 0.44, crown: 'segment'}, {brick: C.dark13, stone: C.white, frame: C.frame, footY: 14.5, scroll: 0.42, wingTop: 0.26, shell: true, crownHalf: 1.06, crest: {kind: 'palmette', h: 0.5}, lights: [{s: a7, w: 1.0, y: [15.02, 15.84], cols: 2, frame: C.dark, depth: 0.05, ring: {w: 0.08, c: C.white}}]});
    for (const [s0, s1] of [[0.02, 1.84], [4.32, F.len - 0.02]]) { longBand(t, F, s0, s1, 14.5, 14.8, 0.14, C.white); for (let k = 0; k < 4; k++) slab(t, F.f, s0 + 0.22 + k * 0.45, 14.4, 0.18, 0.3, 0.2, C.white, 0); } for (const s of [0.42, F.len - 0.42]) { slab(t, F.f, s, 15.72, 0.5, 0.14, 0.34, C.white, -0.16); for (const dx of [-0.17, 0, 0.17]) urn(t, F, s + dx, 15.86, dx ? 0.3 : 0.42, 0.08, C.white, 0); }
    drawHoistBeam(t, F, a7 + 0.05, 16.5, {c: C.white, reach: 1.3, out: 0.08}); anchors(t, F, [0.24, 2.12, 3.94, 5.98], [9.1, 12.3]); stoop(t, F, 4.72, 1.96, 1.9, -1, {stone: C.base, rail: C.iron});
  });

  // ---- 13 at the bridge: the white side wall with its own door on a high stoop grown over with ivy
  const S = line(P(-1.84, -8.9), P(0, 0)), c13 = [1.4, 3.46], v13: [number, number][] = [[0.94, 2.46], [3.26, 5.02], [6.28, 8.14], [9.06, 10.84]];
  const f13s = front('sw231', S, [[0.8, C.hard], [99, C.white]], [...c13.flatMap(s => v13.map(y => at(s, 1.26, y, SASHD(3, 4)))), at(6.2, 0.86, [2.78, 5.2], DOORD(1.98)), at(8.36, 0.92, [3.1, 5.16], SASHD(2, 3))], (t, F) => {
    for (const s of c13) for (const y of v13) { surround(t, F, s, 1.26, y, C.white); }
    for (const [s, w] of [[6.2, 0.86], [8.36, 0.92]]) { for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 + 0.12), 2.78, 0.18, 2.56, 0.1, C.white, 0); slab(t, F.f, s, 5.34, w + 0.5, 0.14, 0.14, C.white, 0); slab(t, F.f, s, 5.48, w + 0.62, 0.14, 0.26, C.white, 0); }
    slab(t, F.f, 7.28, 4.6, 0.76, 0.52, 0.06, C.stone, 0); slab(t, F.f, 7.28, 4.68, 0.62, 0.36, 0.04, C.red, 0.06); for (const [y, ss] of [[5.3, [2.42]], [8.5, [2.42, 6.75, 7.7, 8.6]], [11.0, [6.75, 8.6]]] as [number, number[]][]) for (const s of ss) { slab(t, F.f, s, y, 0.05, 0.62, 0.07, C.iron, 0); disc(t, F.f, s, y + 0.62, 0.09, 0.07, C.iron, 0); }
    // the bracket lamp over the door
    slab(t, F.f, 5.3, 5.7, 0.06, 1.0, 0.1, C.iron, 0); slab(t, F.f, 5.3, 6.64, 0.06, 0.06, 0.5, C.iron, 0); poly(t, F.f, 5.3, 6.76, [[-0.13, 0], [0.13, 0], [0.24, 0.6], [-0.24, 0.6]], 0.36, C.stone, 0.3); poly(t, F.f, 5.3, 7.36, [[-0.3, 0], [0.3, 0], [0.08, 0.3], [-0.08, 0.3]], 0.46, C.iron, 0.25);
    slab(t, F.f, 6.95, 0, 2.5, 2.7, 1.1, C.hard, 0); for (let k = 1; k < 12; k++) slab(t, F.f, 5.7 - 0.15 * (k - 0.5), 0, 0.15, 2.7 - 0.225 * k, 1.06, C.hard, 0);
    for (const [s, y] of [[5.72, 2.7], [6.9, 2.7], [4.1, 0.225]]) slab(t, F.f, s, y, 0.05, 0.92, 0.05, C.iron, 0.98); slab(t, F.f, 6.31, 3.6, 1.23, 0.05, 0.05, C.iron, 0.98); poly(t, F.f, 4.1, 1.1, [[0, 0], [1.62, 2.475], [1.62, 2.525], [0, 0.05]], 0.05, C.iron, 0.98);
    for (const [s, y, w, h, o] of [[7.0, 0.02, 2.5, 1.5, 0.34], [7.5, 1.3, 1.7, 1.3, 0.26], [6.3, 1.2, 1.1, 0.9, 0.2], [8.0, 2.3, 0.8, 0.9, 0.3]]) poly(t, F.f, s, y, [[-w / 2, h * 0.1], [-w * 0.3, 0], [w * 0.34, 0], [w / 2, h * 0.2], [w * 0.46, h * 0.7], [w * 0.2, h], [-w * 0.1, h * 0.9], [-w * 0.34, h], [-w / 2, h * 0.6]], o, C.ivy, 1.1);
    for (const [y0, y1, d] of [[11.9, 12.1, 0.1], [12.1, 12.7, 0.06], [12.7, 12.94, 0.3], [12.94, 13.3, 0.46]]) longBand(t, F, 0, F.len, y0, y1, d, C.white);
  });

  const seat = (i: number, y: number) => ({across: true, acrossOnFront: true, steps: [gableSeat(P(X[i], 0), P(X[i + 1], 0), y)]});
  raiseRow(b, raw, q, rings, {
    0: {depth: 8.9, eaves: 13.4, ridge: 15.0, ...seat(0, 13.4)}, 1: {depth: 8.9, eaves: 15.2, ridge: 15.6, run: 2.6}, 2: {depth: 8.9, eaves: 13.3, ridge: 15.0, run: 2.6}, 3: {depth: 13, eaves: 17.7, ridge: 19.4, run: 3, rear: 12},
    4: {depth: 13, eaves: 14.1, ridge: 17.2, rear: 9, ...seat(4, 14.1)}, 5: {depth: 13, eaves: 14.0, ridge: 16.3, rear: 9.5, ...seat(5, 13.9)}, 6: {depth: 13, eaves: 14.6, ridge: 17.1, rear: 10, ...seat(6, 14.5)},
  }, {walls: [C.dark13, C.brown, C.red, C.h10, C.h9, C.brown, C.dark13], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.leaf, C.leaf, C.leaf, C.leaf, C.leaf, C.leaf, C.leaf, C.leaf], plainLeaves: true}, [f13, f12, f11, f10, f9, f8, f7, f13s], [L0, S]);
}
