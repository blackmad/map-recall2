import type {BuildingTools} from './cultural-builders';
import {letters, poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {front, line, pair, windowKinds} from './canal-monument-row-kit';
import {bellGable, gableSeat, type V2} from './canal-gables';
import {archBand, at, dormer, entablature, fan, ironRail, joinRow, quayRow, raiseRow, stoop, surround, wallAnchors, type RowSource} from './quay-row-kit';
import source from './rapenburg-21-39-footprints.json';

/**
 * Rapenburg 21-39 (monument ensemble Rapenburg, 2026-12-23): 51 m of the odd side from the Peperstraat, and that street's own side of 21.
 * Measured on rectified municipal panoramas, one for every 5 m (b_20250108_1041_Track13 and _Track14, January 2025); parts that stand
 * before the wall are brought back to their own distance. From the left:
 *  - 21 (1858): dark brown brick under a deep cornice round the corner, a corner shop between fluted cream pilasters;
 *  - 25: French balconies with hooded heads over a cream wooden front with navy doors; 27: two low floors under a deep cream cornice;
 *  - 29 (1704): an arched door on a high stone stoop, a bracketed attic; 31 (1929): wide and plain, French windows, two dormers;
 *  - 33: brick with stone bands and round-arched heads, a cornice on brackets; 35: warehouse with low-arched windows, red bars and doors;
 *  - 37: blue-grey front with the stone "BORDEAUX"; 39: a narrow neck gable over a cream wooden front with a red door.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {h21: 'bronze', h25: 'pink', h31: 'sandstone', h35: 'red', red: 'brick', cream: 'ochre', grey: 'blue', stoneC: 'greyBrick', leaf: 'green', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), {SASH: SASHR, DOOR: DOORR} = windowKinds(C.red, C.dark);
const low = (s: number, w: number, y: [number, number], o: Win['o']): Win => at(s, w, y, o, {head: {spring: y[1] - 0.16, segmental: true}});

export function buildRapenburg2139(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-8.863, 1.823], [29.965, 35.366]), {L0, P} = q;
  const X = [0.02, 5.61, 11.6, 15.27, 21.19, 30.02, 35.61, 44.36, 48.63, 51.31];
  const rings = ([
    [[0.02, 0], [5.61, 0], [5.46, -12.08], [15.42, -12.1], [15.45, -15.15], [0.08, -15.06]],
    [[5.61, 0], [11.6, 0], [11.46, -12.09], [5.46, -12.08]],
    [[11.6, 0], [15.27, 0], [15.42, -12.1], [11.46, -12.09]],
    [[15.27, 0], [21.19, 0], [21.27, -23.35], [15.55, -23.4], [15.45, -15.15], [15.42, -12.1]],
    [[21.19, 0], [30.02, 0], [30.69, -29.4], [19.59, -29.25], [19.57, -23.36], [21.27, -23.35]],
    [[30.02, 0], [35.61, 0], [35.95, -13.6], [36.2, -23.95], [34.5, -23.95], [34.64, -29.6], [30.69, -29.4]],
    [[35.61, 0], [44.36, 0], [44.95, -23.9], [39.2, -23.9], [38.95, -13.6], [35.95, -13.6]],
    [[44.36, 0], [48.63, 0], [49.12, -19.92], [49.22, -23.9], [44.95, -23.9]],
    [[48.63, 0], [51.31, 0], [51.6, -11.6], [52.5, -11.6], [52.75, -19.9], [49.12, -19.92]],
  ] as V2[][]).map(r => r.map(([s, d]) => P(s, d))); joinRow(q, rings, rings.map((_, i) => i));
  const house = (i: number) => q.house(rings[i], X[i], X[i + 1]);
  const heads = (t: BuildingTools, F: FR, ss: number[], w: number, ys: [number, number][], c: Col, sill: Col = C.white) => { for (const s of ss) for (const y of ys) { surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.1, c, 0.24); if (sill !== C.white) slab(t, F.f, s, y[0] - 0.16, w + 0.3, 0.21, 0.17, sill, 0); } };
  /** A fluted cream pilaster on a black foot, its capital under the fascia at `top`. */
  const pilaster = (t: BuildingTools, F: FR, s: number, w: number, top: number) => {
    slab(t, F.f, s, 0.02, w + 0.1, 0.94, 0.2, C.leaf, 0); slab(t, F.f, s, 0.96, w + 0.08, 0.2, 0.2, C.cream, 0); slab(t, F.f, s, 1.16, w, top - 1.16, 0.12, C.cream, 0); for (const k of [-1, 0, 1]) slab(t, F.f, s + k * w * 0.29, 1.3, w * 0.14, top - 1.75, 0.04, C.white, 0.12);
    slab(t, F.f, s, 1.95, w + 0.05, 0.12, 0.18, C.red, 0); slab(t, F.f, s, top - 0.36, w + 0.08, 0.36, 0.22, C.cream, 0);
  };
  const shopHead = (t: BuildingTools, F: FR, s0: number, s1: number) => { longBand(t, F, s0, s1, 4.32, 4.78, 0.14, C.cream); longBand(t, F, s0, s1, 4.78, 4.9, 0.26, C.cream); longBand(t, F, s0, s1, 4.9, 5.06, 0.42, C.cream); };
  const crown21 = (t: BuildingTools, F: FR) => entablature(t, F, [15.0, 15.72, 16.6], C.cream, {proj: 0.62, dentils: 0.3});

  // ---- 21 on the Rapenburg
  const H21 = house(0), b21: V2[] = [[1.06, 0.98], [2.74, 1.24], [4.42, 0.98]], y21 = [pair(6.14, 8.1), pair(9.36, 11.3), pair(12.56, 14.5)];
  const f21 = front('sw218', H21.L, [[4.3, C.h21], [99, C.h21]], [...b21.flatMap(([s, w]) => y21.map(y => at(s, w, y, SASH(w > 1 ? 2 : 1, 2)))), at(0.6, 0.86, [0.2, 4.1], DOORD(2.5)), at(2.64, 2.5, [0.94, 4.2], SASHD(1, 2)), at(4.72, 0.56, [0.94, 4.2], SASHD(1, 2))], (t, F) => {
    for (const [s, w] of b21) heads(t, F, [s], w, y21, C.h21, C.hard); shopHead(t, F, 0, F.len); for (const [s, w] of [[1.2, 0.2], [4.18, 0.36], [5.24, 0.4]]) pilaster(t, F, s, w, 4.32); slab(t, F.f, 0.09, 0.02, 0.14, 4.3, 0.14, C.cream, 0); slab(t, F.f, 0.6, 2.56, 0.9, 0.14, 0.08, C.cream, 0); for (const [s, w] of [[2.64, 2.54], [4.72, 0.6]]) { slab(t, F.f, s, 0.1, w, 0.78, 0.08, C.leaf, 0); slab(t, F.f, s, 0.82, w, 0.1, 0.16, C.cream, 0); }
    wallAnchors(t, F, [0.3, 1.86, 3.68, 5.18].flatMap((s): [number, number][] => [[s, 5.36], [s, 8.4], [s, 11.72], [s, 14.62]]), C.red, 0.36); slab(t, F.f, 0.95, 4.42, 0.56, 0.24, 0.04, C.leaf, 0.14); crown21(t, F);
  });

  // ---- 25
  const H25 = house(1), b25 = [1.12, 3.18, 5.06], yF: V2 = [7.24, 9.5];
  const f25 = front('sw218', H25.L, [[6.5, C.h25], [99, C.h25]], [...b25.map(s => at(s, 1.12, yF, SASHD(2, 3))), at(b25[1], 1.12, [10.5, 12.5], SASHD(2, 3)), ...[b25[0], b25[2]].map(s => at(s, 1.12, [11.2, 12.5], SASHD(2, 2))), at(1.02, 1.36, [4.6, 5.92], SASHD(2, 2)), at(2.6, 1.36, [4.6, 5.92], SASHD(2, 2)), at(4.56, 1.56, [4.6, 5.92], SASHD(2, 2)), at(1.8, 3.0, [3.04, 3.76], SASHD(6, 1)), at(4.56, 1.56, [3.04, 3.76], SASHD(2, 1)), at(1.8, 3.0, [0.1, 2.84], SASHD(2, 1)), at(4.24, 0.92, [0.92, 2.84], SASHD(1, 1)), at(5.12, 0.6, [0.1, 2.84], DOORD(2.6))], (t, F) => {
    for (const [i, s] of b25.entries()) for (const y of [yF, i === 1 ? [10.5, 12.5] : [11.2, 12.5]] as V2[]) { surround(t, F, s, 1.12, y, C.white); slab(t, F.f, s, y[1] + 0.12, 1.36, 0.22, 0.08, C.cream, 0); for (let k = 0; k < 9; k++) slab(t, F.f, s - 0.58 + k * 0.145, y[1] + 0.26, 0.07, 0.09, 0.16, C.cream, 0); slab(t, F.f, s, y[1] + 0.36, 1.5, 0.12, 0.26, C.cream, 0); if (y[1] - y[0] > 1.6) ironRail(t, F, s, 1.2, y[0] + 0.04, 0.84, C.iron, 0.1); }
    // the wooden front: end piers in blocks, posts, panels, a moulded cornice
    for (const s of [0.2, 5.76]) for (let k = 0; k < 11; k++) slab(t, F.f, s, 0.06 + k * 0.585, 0.36, 0.55, 0.12, C.cream, 0); slab(t, F.f, 3.52, 0.02, 0.3, 6.44, 0.14, C.cream, 0); for (const [y0, y1] of [[2.88, 3.02], [3.8, 4.58], [5.96, 6.46]]) for (const [s0, s1] of [[0.4, 3.36], [3.68, 5.56]]) longBand(t, F, s0, s1, y0, y1, 0.08, C.cream); for (const s of [1.02, 2.6, 4.56]) slab(t, F.f, s, 3.96, 1.3, 0.42, 0.05, C.white, 0.08); slab(t, F.f, 1.81, 4.6, 0.12, 1.34, 0.08, C.cream, 0); slab(t, F.f, 4.76, 0.1, 0.1, 2.76, 0.08, C.cream, 0); slab(t, F.f, 4.24, 0.78, 0.94, 0.1, 0.12, C.cream, 0);
    longBand(t, F, 0, F.len, 6.46, 6.62, 0.16, C.cream); longBand(t, F, 0, F.len, 6.62, 6.86, 0.34, C.cream); for (const sg of [-1, 1]) for (const [y, h] of [[0.24, 0.6], [1.06, 1.62]]) slab(t, F.f, 1.8 + sg * 0.75, y, 1.16, h, 0.05, C.leaf, -0.14);
    // the lantern
    slab(t, F.f, 3.9, 2.24, 0.06, 0.06, 0.6, C.iron, 0.02); poly(t, F.f, 3.98, 2.6, [[-0.1, 0], [0.1, 0], [0.19, 0.5], [-0.19, 0.5]], 0.3, C.cream, 0.42); poly(t, F.f, 3.98, 3.1, [[-0.24, 0], [0.24, 0], [0.07, 0.26], [-0.07, 0.26]], 0.4, C.iron, 0.37); slab(t, F.f, 3.98, 2.2, 0.06, 0.4, 0.06, C.iron, 0.54);
    entablature(t, F, [13.06, 13.34, 13.8], C.cream, {proj: 0.5, dentils: 0.3}); drawHoistBeam(t, F, 3.18, 13.34, {c: C.cream, reach: 1.2, out: 0.1});
  });

  // ---- 27
  const H27 = house(2), b27 = [0.9, 2.7], y27: V2[] = [[3.36, 5.1], [5.94, 7.32]];
  const f27 = front('sw218', H27.L, [[2.3, C.h25], [99, C.h25]], [...b27.flatMap(s => [at(s, 1.0, y27[0], SASH(3, 4)), at(s, 1.04, y27[1], SASH(3, 3))]), at(0.68, 0.74, [0.1, 2.1], DOORD(1.96)), at(2.34, 1.94, [0.1, 2.1], SASHD(2, 1))], (t, F) => {
    for (const y of y27) heads(t, F, b27, 1.04, [y], C.h25); for (const s of [1.22, 3.4, 0.24]) slab(t, F.f, s, 0.1, 0.11, 2.05, 0.07, s === 0.24 ? C.stoneC : C.cream, 0); longBand(t, F, 0.2, 3.44, 2.16, 2.36, 0.05, C.h25);
    // four arched lights in the double doors
    for (const sg of [-1, 1]) { slab(t, F.f, 2.34 + sg * 0.47, 0.14, 0.86, 1.92, 0.05, C.leaf, -0.14); for (const x of [-0.19, 0.19]) for (const [y, h] of [[0.42, 0.46], [1.08, 0.8]]) slab(t, F.f, 2.34 + sg * 0.47 + x, y, 0.3, h, 0.03, C.cream, -0.08); }
    wallAnchors(t, F, [[0.2, 4.9], [1.8, 4.9], [3.46, 4.9], [0.2, 7.36], [3.46, 7.36]], C.iron, 0.5); entablature(t, F, [7.96, 8.7, 9.5], C.cream, {proj: 0.5, dentils: 0.24}); drawHoistBeam(t, F, 1.8, 10.3, {c: C.cream, reach: 1.0, out: -0.1}); dormer(t, F, 1.8, 9.5, 1.1, 1.0, {trim: C.cream, frame: C.frame, dark: C.dark}, {flat: true, out: -0.12, deep: 1.6});
  });

  // ---- 29
  const H29 = house(3), b29 = [1.12, 2.86, 4.72], y29 = [pair(5.5, 7.56), pair(8.44, 10.5)], l29 = H29.len;
  const f29 = front('sw218', H29.L, [[1.78, C.stoneC], [99, C.h25]], [...b29.flatMap((s, k) => y29.map(y => low(s, k ? 1.16 : 1.0, y, SASHD(3, 4)))), at(1.02, 0.96, [2.02, 4.34], SASHD(3, 5)), at(2.3, 1.12, [2.02, 4.34], SASHD(3, 5)), at(3.84, 0.94, [1.24, 3.72], DOORD(2.2), {head: {spring: 3.26, seg: 6}}), at(5.16, 0.72, [2.02, 4.34], SASHD(2, 5)), at(1.6, 1.3, [0.12, 1.04], SASHD(2, 1))], (t, F) => {
    for (const [k, s] of b29.entries()) for (const y of y29) { const w = k ? 1.16 : 1.0; for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 + 0.05), y[0], 0.1, y[1] - y[0] - 0.12, 0.05, C.white, 0); archBand(t, F, s, y[1] - 0.12, w + 0.14, 0.18, C.h25, 0.26, 0.06); slab(t, F.f, s, y[0] - 0.14, w + 0.3, 0.14, 0.15, C.stoneC, 0); }
    for (const [s0, s1] of [[0, 3.2], [4.48, l29]]) longBand(t, F, s0, s1, 1.66, 1.84, 0.1, C.stoneC); longBand(t, F, 0, l29, 4.56, 4.78, 0.12, C.cream); longBand(t, F, 0, l29, 4.78, 4.9, 0.26, C.cream); longBand(t, F, 0, l29, 4.9, 5.0, 0.38, C.cream);
    // the arched door: jambs, a moulded arch, the oval light over it
    for (const sg of [-1, 1]) { slab(t, F.f, 3.84 + sg * 0.62, 1.24, 0.22, 3.3, 0.08, C.cream, 0); slab(t, F.f, 3.84 + sg * 0.55, 3.14, 0.16, 0.14, 0.16, C.cream, 0); } archBand(t, F, 3.84, 3.28, 0.98, 0.49, C.cream, 0.16, 0.12); slab(t, F.f, 3.84, 3.96, 1.04, 0.58, 0.05, C.cream, 0); ringSlab(t, F.f, 3.84, 4.24, 0.15, 0.22, 0.06, C.white, 0.05); slab(t, F.f, 3.84, 4.14, 0.22, 0.2, 0.05, C.iron, 0.02);
    stoop(t, F, 3.84, 1.16, 1.36, 0, {stone: C.stoneC, rail: C.iron}, 0.8); for (const y of [2.02]) for (const [s, w] of [[1.02, 0.96], [2.3, 1.12], [5.16, 0.72]]) slab(t, F.f, s, y - 0.14, w + 0.16, 0.13, 0.12, C.stoneC, 0);
    // the attic: two broad lights between carved brackets
    longBand(t, F, 0, l29, 11.2, 11.34, 0.1, C.cream); longBand(t, F, 0, l29, 11.34, 12.24, 0.06, C.cream); for (const s of [0.2, 1.62, 3.72, l29 - 0.2]) { slab(t, F.f, s, 11.14, 0.34, 0.2, 0.18, C.cream, 0); slab(t, F.f, s, 11.34, 0.3, 0.9, 0.26, C.cream, 0); slab(t, F.f, s, 12.0, 0.34, 0.24, 0.42, C.cream, 0); } for (const s of [2.67, 4.68]) for (const x of [-0.45, -0.15, 0.15, 0.45]) poly(t, F.f, s + x, 11.5, [[-0.12, 0], [0.12, 0], [0, 0.22]], 0.05, C.stoneC, 0.06);
    entablature(t, F, [12.24, 12.44, 13.3], C.cream, {proj: 0.6, dentils: 0.26});
  });

  // ---- 31
  const H31 = house(4), l31 = H31.len, b31 = [1.24, 3.36, 5.47, 7.41];
  const f31 = front('sw218', H31.L, [[4.3, C.h31], [99, C.h31]], [...b31.flatMap((s, k) => { const fr = k === 1 || k === 2; return [at(s, 1.26, [fr ? 5.02 : 5.44, 7.36], SASH(2, 2)), at(s, 1.26, [fr ? 8.24 : 8.94, 10.9], SASH(2, 2))]; }), at(1.1, 0.74, [0.16, 2.8], DOORD(2.12)), at(1.1, 0.74, [3.08, 4.06], SASH(1, 1)), at(3.0, 2.44, [0.46, 2.84], SASH(2, 1)), at(3.0, 2.44, [3.08, 4.06], SASH(2, 1)), at(6.06, 2.5, [0.46, 2.84], SASH(2, 1)), at(6.06, 2.5, [3.08, 4.06], SASH(2, 1)), at(7.98, 0.84, [0.16, 2.8], DOORD(2.12)), at(7.98, 0.84, [3.08, 4.06], SASH(1, 1))], (t, F) => {
    for (const [k, s] of b31.entries()) for (const y of [[k % 3 ? 5.02 : 5.44, 7.36], [k % 3 ? 8.24 : 8.94, 10.9]] as V2[]) { surround(t, F, s, 1.26, y, C.white); slab(t, F.f, s, y[1] + 0.12, 1.5, 0.3, 0.05, C.h31, 0); if (k % 3) ironRail(t, F, s, 1.3, y[0] + 0.04, 0.95, C.white, 0.08); }
    longBand(t, F, 0, l31, 4.14, 4.34, 0.1, C.cream); longBand(t, F, 0, l31, 4.34, 4.7, 0.16, C.cream); longBand(t, F, 0, l31, 4.7, 4.8, 0.3, C.cream); longBand(t, F, 0.3, 8.5, 2.88, 3.04, 0.1, C.cream);
    for (const [s, w] of [[0.3, 0.44], [4.56, 0.32], [l31 - 0.2, 0.38]]) { slab(t, F.f, s, 1.6, w, 2.56, 0.12, C.cream, 0); slab(t, F.f, s, 0.02, w, 1.58, 0.14, C.leaf, 0); } for (const s of [1.62, 7.44]) slab(t, F.f, s, 0.16, 0.12, 3.98, 0.08, C.cream, 0); for (const [s, w] of [[3.0, 2.6], [6.06, 2.6]]) { slab(t, F.f, s, 0.34, w, 0.1, 0.12, C.cream, 0); slab(t, F.f, s, 0.02, w, 0.32, 0.06, C.leaf, 0); }
    longBand(t, F, 0, l31, 12.16, 12.32, 0.4, C.h31); longBand(t, F, 0, l31, 12.32, 12.84, 0.62, C.cream); for (const s of [3.55, 5.4]) dormer(t, F, s, 12.7, 1.5, 0.95, {trim: C.cream, frame: C.frame, dark: C.dark}, {flat: true, out: -0.9, deep: 1.8, lights: 2});
  });

  // ---- 33
  const H33 = house(5), l33 = H33.len, b33 = [1.18, 2.82, 4.44], y33: V2[] = [[5.36, 7.56], [8.96, 10.9]];
  const f33 = front('sw218', H33.L, [[4.2, C.h35], [99, C.h35]], [...b33.flatMap((s, k) => y33.map((y, f) => at(s, 1.06, [k === 1 && !f ? 4.96 : y[0], y[1]], SASH(k === 1 && !f ? 2 : 1, 2)))), ...[0.94, 1.9, 2.86, 3.8, 4.74].map(s => at(s, 0.84, [3.08, 3.96], SASH(1, 1))), at(2.04, 3.14, [0.52, 2.86], SASH(2, 1)), at(4.58, 1.24, [0.24, 2.76], DOORD(2.0))], (t, F) => {
    for (const s of b33) { surround(t, F, s, 1.06, y33[0], C.white); surround(t, F, s, 1.06, y33[1], C.white); slab(t, F.f, s, 7.68, 1.16, 0.3, 0.05, C.stoneC, 0); poly(t, F.f, s, 7.98, Array.from({length: 9}, (_, k): V2 => [0.56 * Math.cos(k * Math.PI / 8), 0.3 * Math.sin(k * Math.PI / 8)]), 0.05, C.stoneC, 0); archBand(t, F, s, 7.98, 1.2, 0.36, C.h35, 0.26, 0.09); slab(t, F.f, s, 8.36, 0.16, 0.24, 0.14, C.stoneC, 0); }
    for (const [k, s] of [0.32, 2.0, 3.63, l33 - 0.32].entries()) { for (const y of [5.24, 6.78, 7.72, 10.2]) slab(t, F.f, s, y, k % 3 ? 0.46 : 0.6, 0.16, 0.06, C.stoneC, 0); slab(t, F.f, s, 8.0, 0.1, 0.42, 0.08, C.iron, 0.04); } longBand(t, F, 0, l33, 8.68, 8.86, 0.16, C.stoneC); for (const y of y33.slice(1)) for (const s of b33) ironRail(t, F, s, 1.0, y[0] + 0.1, 0.26, C.white, 0.06); ironRail(t, F, b33[1], 1.24, 4.98, 0.92, C.white, 0.3);
    longBand(t, F, 0, l33, 4.16, 4.58, 0.12, C.cream); longBand(t, F, 0, l33, 4.58, 4.7, 0.28, C.cream); longBand(t, F, 0.4, 5.3, 2.9, 3.04, 0.1, C.cream); for (const [s, w] of [[0.2, 0.36], [l33 - 0.16, 0.3]]) { slab(t, F.f, s, 1.6, w, 2.56, 0.12, C.cream, 0); slab(t, F.f, s, 0.02, w, 1.58, 0.14, C.leaf, 0); } slab(t, F.f, 3.78, 0.24, 0.16, 2.66, 0.1, C.cream, 0); slab(t, F.f, 2.04, 0.38, 3.2, 0.12, 0.12, C.cream, 0); slab(t, F.f, 2.04, 0.02, 3.2, 0.36, 0.06, C.leaf, 0);
    // frieze lights hidden behind carved panels, four brackets
    longBand(t, F, 0, l33, 11.3, 11.44, 0.12, C.cream); longBand(t, F, 0, l33, 11.44, 12.5, 0.06, C.cream); for (const s of [0.18, 1.98, 3.64, l33 - 0.18]) { slab(t, F.f, s, 11.2, 0.3, 1.0, 0.2, C.cream, 0); slab(t, F.f, s, 12.1, 0.34, 0.4, 0.46, C.cream, 0); } for (const s of [1.08, 2.81, 4.52]) { slab(t, F.f, s, 11.62, 1.2, 0.52, 0.04, C.white, 0.06); }
    entablature(t, F, [12.5, 12.72, 13.7], C.cream, {proj: 0.72, dentils: 0.24}); drawHoistBeam(t, F, 2.4, 13.7, {c: C.cream, reach: 1.2, out: 0.1});
  });

  // ---- 35: the warehouse
  const H35 = house(6), l35 = H35.len, b35 = [1.92, 4.42, 6.94], y35: V2[] = [[4.76, 7.0], [7.86, 9.66]];
  const f35 = front('sw218', H35.L, [[4.56, C.h35], [99, C.h35]], [...b35.flatMap(s => y35.map(y => low(s, 1.36, y, SASHR(4, y[0] < 5 ? 4 : 3)))), ...[b35[0], b35[2]].map(s => low(s, 1.36, [10.72, 12.02], SASHR(4, 2))), low(b35[1], 1.36, [10.56, 12.02], SASHR(2, 1)), ...[1.9, 6.98].flatMap(s => [at(s, 2.24, [0.24, 2.5], SASHR(2, 1)), low(s, 2.24, [2.6, 4.08], SASHR(4, 2))]), at(4.42, 1.14, [0.24, 2.46], DOORR(2.2)), at(4.42, 1.14, [2.58, 4.06], SASHR(4, 2))], (t, F) => {
    for (const s of b35) for (const y of [...y35, [s === b35[1] ? 10.56 : 10.72, 12.02]] as V2[]) { for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.73, y[0], 0.09, y[1] - y[0] - 0.14, 0.05, C.white, 0); archBand(t, F, s, y[1] - 0.12, 1.52, 0.18, C.h35, 0.26, 0.06); slab(t, F.f, s, y[0] - 0.13, 1.62, 0.13, 0.13, C.stoneC, 0); }
    for (const s of [1.9, 6.98]) { archBand(t, F, s, 3.96, 2.4, 0.2, C.h35, 0.3, 0.07); for (const sg of [-1, 1]) { slab(t, F.f, s + sg * 1.17, 0.24, 0.1, 3.68, 0.07, C.cream, 0); slab(t, F.f, s + sg * 0.55, 0.28, 1.0, 2.14, 0.05, C.red, -0.14); slab(t, F.f, s + sg * 0.55, 0.44, 0.76, 0.5, 0.03, C.red, -0.09); if (sg * (s - 4) > 0) slab(t, F.f, s + sg * 0.55, 1.2, 0.66, 1.0, 0.07, C.stoneC, -0.09); } slab(t, F.f, s, 2.5, 2.3, 0.1, 0.07, C.cream, 0); }
    for (const sg of [-1, 1]) slab(t, F.f, 4.42 + sg * 0.76, 0.2, 0.32, 4.28, 0.09, C.stoneC, 0); slab(t, F.f, 4.42, 4.16, 1.84, 0.32, 0.12, C.stoneC, 0); slab(t, F.f, 4.42, 2.48, 1.16, 0.1, 0.06, C.cream, 0); longBand(t, F, 0, l35, 0.02, 0.2, 0.06, C.stoneC);
    wallAnchors(t, F, [[0.6, 7.1], [3.17, 7.1], [5.68, 7.1], [8.24, 7.1], [0.6, 9.8], [3.17, 9.8], [5.68, 9.8], [8.24, 9.8], [3.38, 4.4], [5.44, 4.4], [0.6, 12.3], [3.17, 12.3], [5.68, 12.3], [8.24, 12.3]], C.iron, 0.42);
    longBand(t, F, 0, l35, 12.8, 13.06, 0.12, C.cream); longBand(t, F, 0, l35, 13.06, 13.3, 0.3, C.cream); longBand(t, F, 0, l35, 13.3, 13.66, 0.52, C.cream); drawHoistBeam(t, F, 4.42, 12.96, {c: C.cream, reach: 1.7, out: 0.08});
  });

  // ---- 37
  const H37 = house(7), l37 = H37.len, b37 = [1.12, 2.92], y37: V2[] = [[4.06, 5.6], [7.04, 8.56]];
  const f37 = front('sw218', H37.L, [[2.98, C.h35], [99, C.h35]], [...b37.flatMap(s => y37.map(y => at(s, 1.06, y, SASH(1, 2)))), at(0.6, 0.72, [0.2, 2.04], SASHR(2, 3)), at(0.6, 0.72, [2.2, 2.82], SASHR(3, 1)), at(2.42, 1.42, [0.2, 2.04], SASHR(4, 3)), at(2.42, 1.42, [2.2, 2.82], SASHR(5, 1))], (t, F) => {
    for (const s of b37) for (const y of y37) { surround(t, F, s, 1.06, y, C.white); fan(t, F, s, y[1] + 0.12, 1.2, C.h35, 0.26); } slab(t, F.f, 2.06, 3.26, 1.1, 0.42, 0.06, C.cream, 0); letters(t, F.f, 'BORDEAUX', 2.06, 3.4, 0.06, 0.02, 0.015, C.red);
    for (const [s, w] of [[0.12, 0.2], [1.33, 0.62], [3.72, 1.06]]) slab(t, F.f, s, 0.02, w, 2.9, 0.1, C.grey, 0); longBand(t, F, 0, l37, 2.9, 3.0, 0.12, C.grey); longBand(t, F, 0, l37, 3.0, 3.14, 0.24, C.grey); for (const [s, w] of [[0.6, 0.76], [2.42, 1.46]]) { slab(t, F.f, s, 2.08, w, 0.1, 0.07, C.cream, 0); for (const k of w > 1 ? [-0.36, 0.36] : [0]) slab(t, F.f, s + k, 0.22, 0.66, 0.54, 0.05, C.red, -0.12); }
    longBand(t, F, 0, l37, 9.2, 9.36, 0.1, C.white); longBand(t, F, 0, l37, 9.36, 9.8, 0.24, C.white);
  });

  // ---- 39
  const H39 = house(8), l39 = H39.len, a39 = 1.32;
  const f39 = front('sw218', H39.L, [[5.06, C.cream], [99, C.h31]], [at(1.32, 1.3, [6.06, 7.64], SASH(2, 2)), at(0.74, 0.74, [3.34, 4.92], SASH(2, 2)), at(1.86, 1.12, [3.34, 4.92], SASH(2, 2)), at(0.7, 0.74, [0.9, 3.0], DOORR(1.95)), at(1.9, 1.0, [1.56, 2.96], SASH(2, 1)), at(1.96, 0.98, [0.08, 0.74], SASHR(1, 1))], (t, F) => {
    surround(t, F, 1.32, 1.3, [6.06, 7.64], C.white); fan(t, F, 1.32, 7.76, 1.4, C.h31, 0.24); longBand(t, F, 0, l39, 5.0, 5.2, 0.12, C.white); longBand(t, F, 0, l39, 3.06, 3.26, 0.07, C.white); for (const s of [0.16, 1.24, 2.54]) slab(t, F.f, s, 0.8, 0.13, 4.2, 0.06, C.white, 0); slab(t, F.f, 1.9, 1.4, 1.14, 0.12, 0.12, C.white, 0); slab(t, F.f, 1.96, 0.1, 0.92, 0.6, 0.05, C.red, -0.12);
    stoop(t, F, 0.72, 0.8, 1.1, -1, {stone: C.stoneC}, 0.62);
    bellGable(t, F.f, {axis: a39, x0: 0.03, x1: l39 - 0.03, shoulderY: 9.1, neckHalf: 0.52, clawTopY: 10.3, corniceHalf: 0.68, corniceY: 10.56, corniceH: 0.12, apexY: 11.14, crown: 'segment', thick: 0.4}, {brick: C.h31, stone: C.white, frame: C.frame, footY: 8.3, feet: {kind: 'scroll', r: 0.17}, band: 0.11, lights: [{s: a39 + 0.04, w: 0.6, y: [8.46, 9.12], head: 'flat', cols: 1, rows: 1, frame: C.frame, ring: {w: 0.08, c: C.white}}]});
  });

  // ---- 21 on the Peperstraat
  const S = line(P(0.08, -15.06), P(0.02, 0)), bS = [1.7, 3.66, 5.62], yS = [pair(6.2, 8.14), pair(9.36, 11.3), pair(12.5, 14.4)];
  const f21s = front('nw308', S, [[4.3, C.h21], [99, C.h21]], [...bS.flatMap(s => [...yS.map(y => at(s, 1.14, y, SASHD(2, 3))), at(s, 1.14, [2.5, 5.1], SASHD(2, 3)), at(s, 1.14, [0.34, 1.34], SASHD(3, 2))]), ...([[7.1, 8.06], [10.12, 11.1], [13.12, 14.2]] as V2[]).map(y => at(7.76, 0.74, y, SASHD(2, 2))), at(12.72, 2.46, [0.94, 4.2], SASHD(1, 2)), at(14.5, 0.7, [0.94, 4.2], SASHD(1, 2))], (t, F) => {
    for (const y of [...yS, [2.5, 5.1]] as V2[]) heads(t, F, bS, 1.14, [y], C.h21, C.hard); for (const y of [[7.1, 8.06], [10.12, 11.1], [13.12, 14.2]] as V2[]) heads(t, F, [7.76], 0.74, [y], C.h21, C.hard); for (const s of bS) slab(t, F.f, s, 0.18, 1.3, 0.12, 0.1, C.hard, 0); longBand(t, F, 6.9, 8.62, 8.42, 8.52, 0.08, C.leaf);
    // a blind panel over the stone with the year
    slab(t, F.f, 7.76, 4.06, 0.94, 1.06, 0.05, C.cream, 0); fan(t, F, 7.76, 5.2, 1.0, C.h21, 0.24); slab(t, F.f, 7.76, 3.16, 1.86, 0.82, 0.06, C.stoneC, 0); slab(t, F.f, 7.76, 3.28, 1.12, 0.58, 0.05, C.cream, 0.06); slab(t, F.f, 7.76, 3.02, 1.98, 0.14, 0.14, C.stoneC, 0); letters(t, F.f, '1858', 7.76, 3.45, 0.11, 0.035, 0.015, C.red);
    longBand(t, F, 10.9, F.len, 4.32, 4.78, 0.14, C.cream); longBand(t, F, 10.8, F.len, 4.78, 4.9, 0.26, C.cream); longBand(t, F, 10.7, F.len, 4.9, 5.06, 0.42, C.cream); for (const [s, w] of [[11.24, 0.34], [14.04, 0.3]]) pilaster(t, F, s, w, 4.32); slab(t, F.f, F.len - 0.09, 0.02, 0.14, 4.3, 0.14, C.cream, 0); for (const [s, w] of [[12.72, 2.42], [14.5, 0.6]]) { slab(t, F.f, s, 0.1, w, 0.78, 0.08, C.leaf, 0); slab(t, F.f, s, 0.82, w, 0.1, 0.16, C.cream, 0); } slab(t, F.f, 14.4, 4.42, 0.56, 0.24, 0.04, C.leaf, 0.14);
    wallAnchors(t, F, [0.7, 2.66, 4.62, 6.6, 9.3, 11.0, 12.85, 14.84].flatMap((s): [number, number][] => [[s, 5.36], [s, 8.4], [s, 11.72], [s, 14.62]]).filter(([s, y]) => y > 6 || s < 10), C.red, 0.36); crown21(t, F);
  });

  const seat = (k: number, y: number) => ({across: true, acrossOnFront: true, steps: [gableSeat(P(X[k], 0), P(X[k + 1], 0), y)]});
  raiseRow(b, raw, q, rings, {
    0: {depth: 15.1, eaves: 16.5, ridge: 16.55, run: 2}, 1: {depth: 12, eaves: 13.7, ridge: 13.75, run: 2}, 2: {depth: 12, eaves: 9.4, ridge: 10.5, run: 2.4}, 3: {depth: 10, eaves: 13.2, ridge: 13.8, run: 3, rear: 11.6}, 4: {depth: 11, eaves: 12.74, ridge: 14.6, run: 3.6, rear: 12.2},
    5: {depth: 13, eaves: 13.6, ridge: 14.6, run: 3, rear: 13.2}, 6: {depth: 13, eaves: 13.5, ridge: 14.5, run: 3, rear: 13.2}, 7: {depth: 13, eaves: 9.7, ridge: 9.95, run: 2, rear: 9.4}, 8: {depth: 11.5, eaves: 8.4, ridge: 10.4, rear: 8, ...seat(8, 8.3)},
  }, {walls: [C.h21, C.h25, C.h25, C.h25, C.h31, C.h35, C.h35, C.h35, C.h31], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.leaf, C.leaf, C.leaf, C.leaf, C.leaf, C.leaf, C.red, C.red, C.red, null]}, [f21, f25, f27, f29, f31, f33, f35, f37, f39, f21s], [L0, S]);
}
