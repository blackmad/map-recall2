import type {BuildingTools} from './cultural-builders';
import {disc, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {faceWindow, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {planPrism} from './canted-bay-kit';
import {bellGable, gableFace, gableSeat, volute, type V2} from './canal-gables';
import {archBand, at, dormer, entablature, fan, ironRail, joinRow, quayRow, raiseRow, ribbon, stoop, surround, urn, wallAnchors, type RowSource} from './quay-row-kit';
import source from './oude-waal-2-12-footprints.json';

/**
 * Oude Waal 2-12 (2026-12-23): nine house fronts from the bell gable of number 13 to the Buiten Bantammerstraat, 55 m of front.
 * Measured on rectified municipal panoramas, one for every 5 m (b_20250108_1349_Track12, January 2025, 4 m off) and, for the side wall, January 2019; roofs from 3DBAG. From the left:
 *  - 11-12: red-brown brick of 1933, four floors under broad wooden eaves; 9-11: a brown pointed gable with a chimney (1934);
 *  - 8: two orange-red halves of 1880 under one bracketed cornice with round dormers; 7: black bell gable over a carved cream shop front;
 *  - 6: five tall floors with heavy white window frames; 5: brown brick; 4: black brick under a white cornice that swells over the middle;
 *  - 2-3: flats of 1987 in grey-yellow brick with white panels, a boxed bay hung on the blind side wall.
 * The restaurant's lettering on 9-12 is left off (quiet fronts, no live shop here); rear walls are inferred.
 */
const C = {dark: 'dark', b12: 'red', b10: 'bronze', b8: 'pink', b7: 'brick', flats: 'sandstone', pier: 'greyBrick', cream: 'ochre', leaf: 'green', azure: 'blue', white: 'stone', hard: 'concrete', frame: 'frame', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, SHOP} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD, SHOP: SHOPD} = windowKinds(C.dark, C.dark);
const bow = (s: number, w: number, y: [number, number], rise: number, o: Win['o']): Win => at(s, w, y, o, {head: {spring: y[1] - rise, seg: 5}});

export function buildOudeWaal212(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [7.289, -2.261], [-25.261, -31.431]), {L0, P} = q, X = [0, 8.61, 16.09, 20.36, 24.71, 28.76, 34.56, 38.64, 43.71, 54.95];
  const D = [0.03, 0.15, 0.26, 0.29, 0.39, 0.41, 0.25, 0.1, 0], back: V2[][] = [[[8.86, -13.12], [0.09, -13.13]], [[16.6, -13.18], [8.86, -13.12]], [[20.87, -10.67], [18.84, -10.68], [18.86, -13.17], [16.6, -13.18]], [[25.13, -13.11], [22.86, -13.13], [22.84, -10.65], [20.87, -10.67]], [[29.04, -10.59], [27.24, -10.6], [27.24, -13.11], [25.13, -13.11]], [[34.83, -10.54], [34.89, -12.9], [31.5, -12.92], [31.5, -10.57], [29.04, -10.59]], [[38.8, -10.54], [34.83, -10.54]], [[44.05, -12.9], [38.8, -12.9], [38.8, -10.54]], [[55.18, -13.96], [44.07, -14.18], [44.05, -12.9]]];
  const rings = back.map((r, i) => ([[X[i], D[i]], [X[i + 1], D[i]], ...r] as V2[]).map(([s, d]) => P(s, d)));
  joinRow(q, rings, rings.map((_, i) => i));
  const house = (i: number) => q.house(rings[i], X[i], X[i + 1]);
  /** a flat 1930s frame: cream jambs and head, a dark brick sill */
  const plain = (t: BuildingTools, F: FR, ss: number[], w: number, ys: [number, number][], sill: Col, wall: Col) => { for (const s of ss) for (const y of ys) { slab(t, F.f, s, y[0] - 0.13, w + 0.24, 0.12, 0.12, sill, 0); fan(t, F, s, y[1] + 0.04, w + 0.06, wall, 0.2); } };
  const frames = (t: BuildingTools, F: FR, ss: number[], w: number, ys: [number, number][]) => { for (const s of ss) for (const y of ys) surround(t, F, s, w, y, C.white); };

  // ---- 12-11
  const H12 = house(0), b12 = [1.2, 3.18, 5.18, 7.1], y12 = [pair(4.06, 5.84), pair(6.86, 8.58), pair(9.7, 11.34), pair(12.5, 13.68)];
  const f12 = front('ne43', H12.L, [[99, C.b12]], [...b12.flatMap(s => y12.map((y, k) => at(s, 1.14, y, SASH(3, k === 3 ? 3 : 4)))), at(0.72, 0.78, [0.3, 2.96], DOORD(2.2)), at(2.52, 2.4, [0.66, 2.14], SHOP(2, [0.92])), at(2.52, 2.4, [2.28, 2.96], SASH(3, 1)), at(4.92, 0.72, [0.66, 2.2], SASH(1, 1)), at(5.88, 0.92, [0.3, 2.2], DOORD()), at(6.76, 0.62, [0.66, 2.2], SASH(1, 1)), at(5.82, 2.52, [2.32, 2.96], SASH(3, 1)), at(7.72, 0.82, [0.3, 2.96], DOORD(2.2))], (t, F) => {
    plain(t, F, b12, 1.14, y12, C.b10, C.b12); longBand(t, F, 0.1, F.len - 0.1, 3.1, 3.32, 0.12, C.cream); longBand(t, F, 0.1, F.len - 0.1, 3.32, 3.4, 0.2, C.cream); for (const [s, w] of [[1.21, 0.12], [3.84, 0.14], [4.47, 0.1], [7.18, 0.14]]) slab(t, F.f, s, 0.3, w, 2.8, 0.08, C.cream, 0);
    slab(t, F.f, 2.52, 0.05, 2.5, 0.5, 0.08, C.hard, 0); for (const s of [4.92, 6.76]) slab(t, F.f, s, 0.05, 0.72, 0.5, 0.08, C.hard, 0); slab(t, F.f, 2.52, 2.16, 2.4, 0.08, 0.06, C.cream, 0); slab(t, F.f, 5.82, 2.22, 2.5, 0.07, 0.06, C.cream, 0);
    longBand(t, F, 0, F.len, 13.94, 14.12, 0.14, C.hard); longBand(t, F, 0, F.len, 14.12, 14.3, 0.62, C.hard); longBand(t, F, 0, F.len, 14.3, 14.52, 0.78, C.leaf); for (const s of [0.12, F.len - 0.12]) slab(t, F.f, s, 0.2, 0.09, 13.7, 0.11, C.hard, 0); for (const s of [3.1, 5.5]) drawHoistBeam(t, F, s, 13.98, {c: C.leaf, reach: 1.5, out: 0.1});
  });

  // ---- 11-9
  const H10 = house(1), a10 = 3.8, b10 = [1.4, 3.04, 4.68, 6.38], y10 = [pair(4.24, 6.1), pair(7.2, 9.08)], L10 = H10.len;
  const f10 = front('ne43', H10.L, [[99, C.b10]], [...b10.flatMap(s => y10.flatMap(y => [at(s, 1.12, [y[0], y[1] - 0.94], SASH(1, 1)), at(s, 1.12, [y[1] - 0.86, y[1]], SASH(4, 2))])), at(1.28, 0.74, [0.3, 2.22], DOORD()), at(1.28, 0.78, [2.44, 3.2], SASH(3, 1)), at(3.38, 2.86, [0.78, 2.26], SHOP(1)), at(3.38, 2.86, [2.44, 3.2], SASH(9, 2)), at(5.34, 0.74, [0.3, 2.22], DOORD()), at(5.34, 0.74, [2.44, 2.84], SASH(1, 1)), at(6.44, 0.82, [0.3, 2.22], DOORD()), at(6.44, 0.82, [2.44, 3.2], SASH(3, 1))], (t, F) => {
    plain(t, F, b10, 1.12, y10, C.b7, C.b10); for (const s of b10) for (const y of y10) slab(t, F.f, s, y[1] - 0.94, 1.12, 0.08, 0.05, C.white, -0.01); longBand(t, F, 0, F.len, 3.34, 3.46, 0.12, C.cream); longBand(t, F, 0, F.len, 3.46, 3.66, 0.3, C.cream); for (const [s, w] of [[0.3, 0.56], [7.2, 0.44]]) slab(t, F.f, s, 0.02, w, 3.3, 0.06, C.leaf, 0); for (const s of [0.76, 1.8, 4.88, 5.8, 6.95]) slab(t, F.f, s, 0.3, 0.12, 3.02, 0.09, C.cream, 0); slab(t, F.f, 3.36, 0.66, 2.9, 0.1, 0.13, C.cream, 0); slab(t, F.f, 3.38, 0.14, 0.6, 0.42, 0.06, C.cream, 0); for (const [s, w] of [[1.28, 0.78], [3.38, 2.86], [5.34, 0.74], [6.44, 0.82]]) slab(t, F.f, s, 2.28, w, 0.12, 0.07, C.cream, 0); slab(t, F.f, 5.34, 2.9, 0.74, 0.36, 0.05, C.cream, 0);
    gableFace(t, F.f, [[0.05, 9.9], [L10 - 0.05, 9.9], [L10 - 0.05, 10.34], [a10 + 0.56, 14.2], [a10 + 0.56, 15.3], [a10 - 0.56, 15.3], [a10 - 0.56, 14.2], [0.05, 10.34]], 0.4, C.b10, 0.05, [{s: a10 - 0.72, w: 0.98, y: [10.36, 11.62], head: 'flat', cols: 3, rows: 2, frame: C.frame, ring: {w: 0.07, c: C.white}}, {s: a10 + 0.66, w: 0.98, y: [10.36, 11.62], head: 'flat', cols: 3, rows: 2, frame: C.frame, ring: {w: 0.07, c: C.white}}, {s: a10, w: 0.74, y: [12.66, 13.02], head: 'flat', cols: 2, rows: 1, frame: C.frame, ring: {w: 0.06, c: C.white}}], C.frame);
    for (const [s0, s1, sg] of [[0.05, a10 - 0.56, -1], [L10 - 0.05, a10 + 0.56, 1]]) ribbon(t, F, sg < 0 ? [[s0, 10.34], [s1, 14.2]] : [[s1, 14.2], [s0, 10.34]], 0.1, 0.5, C.slate, -0.38); slab(t, F.f, a10, 15.3, 1.26, 0.1, 0.54, C.hard, -0.42); slab(t, F.f, a10, 10.14, 2.6, 0.12, 0.09, C.b7, 0.05);
  });

  // ---- 8: two halves
  const half = (i: number, wins: number[], ground: Win[], extra: (t: BuildingTools, F: FR) => void) => {
    const H = house(i), ys = [pair(4.0, 5.92), pair(6.74, 8.66), pair(9.52, 11.3)], w = 0.96;
    return front('ne43', H.L, [[3.36, C.pier], [99, C.b8]], [...wins.flatMap(s => ys.flatMap(y => [bow(s, w, [y[1] - 0.66, y[1]], 0.12, SASHD(1, 1)), at(s, w, [y[0], y[1] - 0.76], SASHD(2, 1))])), ...ground], (t, F) => {
      for (const s of wins) for (const y of ys) { archBand(t, F, s, y[1] - 0.06, w + 0.1, 0.16, C.b8, 0.22, 0.07); slab(t, F.f, s, y[0] - 0.15, w + 0.2, 0.13, 0.13, C.pier, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 + 0.03), y[0], 0.06, y[1] - y[0] - 0.12, 0.05, C.cream, 0); }
      const m = [0.16, (wins[0] + wins[1]) / 2, (wins[1] + wins[2]) / 2 + 0.02, F.len - 0.16]; for (const s of [m[0], i === 2 ? m[2] : m[1], m[3]]) { for (const y of [6.2, 8.98, 11.52]) { disc(t, F.f, s, y + 0.1, 0.08, 0.1, C.iron, 0); slab(t, F.f, s, y - 0.16, 0.12, 0.16, 0.08, C.iron, 0); } slab(t, F.f, s, 12.02, 0.18, 0.84, 0.2, C.cream, 0.1); slab(t, F.f, s, 12.86, 0.2, 0.42, 0.34, C.cream, 0.1); }
      longBand(t, F, 0, F.len, 11.9, 12.06, 0.13, C.cream); longBand(t, F, 0, F.len, 12.06, 13.22, 0.06, C.cream); entablature(t, F, [13.22, 13.44, 13.84], C.cream, {proj: 0.52}); longBand(t, F, 0, F.len, 3.42, 3.66, 0.13, C.pier);
      dormer(t, F, 2.14, 13.84, 1.04, 0.62, {trim: C.white, frame: C.hard, dark: C.dark}, {flat: true, out: -0.42, deep: 1.3}); poly(t, F.f, 2.14, 14.6, Array.from({length: 9}, (_, k): V2 => [0.52 * Math.cos(k * Math.PI / 8), 0.42 * Math.sin(k * Math.PI / 8)]), 1.2, C.hard, -1.6); extra(t, F);
    });
  };
  const f8a = half(2, [0.84, 2.1, 3.4], [at(0.58, 0.64, [0.36, 2.46], DOORD()), at(1.32, 0.64, [0.36, 2.46], DOORD()), at(0.58, 0.64, [2.6, 3.2], SASHD(1, 1)), at(1.32, 0.64, [2.6, 3.2], SASHD(1, 1)), at(3.0, 1.88, [1.16, 2.64], SASH(2, 1)), at(3.0, 1.88, [2.74, 3.2], SASH(2, 1))], (t, F) => { for (const [s, w] of [[0.13, 0.2], [1.84, 0.26], [4.12, 0.24]]) slab(t, F.f, s, 0.3, w, 3.08, 0.1, C.pier, 0); slab(t, F.f, 0.95, 0.4, 0.09, 2.9, 0.08, C.white, 0); longBand(t, F, 2.0, F.len, 0.92, 1.08, 0.14, C.pier); drawHoistBeam(t, F, 2.14, 14.2, {c: C.hard, reach: 1.6, out: -0.4}); stoop(t, F, 0.95, 0.28, 1.4, 0, {stone: C.hard}, 0.4); });
  const f8b = half(3, [0.76, 2.08, 3.4], [at(1.2, 1.94, [1.16, 2.64], SASHD(2, 1)), at(1.2, 1.94, [2.74, 3.2], SASHD(2, 1)), at(2.76, 0.64, [0.36, 2.46], DOORD()), at(3.56, 0.68, [0.36, 2.46], DOORD()), at(2.76, 0.64, [2.6, 3.2], SASHD(1, 1)), at(3.56, 0.68, [2.6, 3.2], SASHD(1, 1))], (t, F) => { for (const [s, w] of [[0.1, 0.16], [2.3, 0.18], [4.12, 0.3]]) slab(t, F.f, s, 0.3, w, 3.08, 0.1, C.pier, 0); slab(t, F.f, 3.15, 0.4, 0.08, 2.9, 0.08, C.white, 0); longBand(t, F, 0, 2.2, 0.92, 1.08, 0.14, C.pier); drawHoistBeam(t, F, 2.14, 14.2, {c: C.hard, reach: 1.6, out: -0.4}); stoop(t, F, 3.16, 0.28, 1.5, 0, {stone: C.hard}, 0.4); });

  // ---- 7
  const H7 = house(4), a7 = 2.03, b7 = [1.12, 2.96], y7 = [pair(4.72, 6.56), pair(7.64, 9.32)];
  const f7 = front('ne43', H7.L, [[4.02, C.cream], [99, C.b7]], [...b7.flatMap(s => y7.map(y => at(s, 1.14, y, SASH(4, 4)))), at(a7, 1.18, [10.3, 11.86], SASHD(2, 2)), at(0.66, 0.72, [0.3, 2.78], DOORD(2.3)), at(1.54, 0.72, [0.3, 2.78], DOORD(2.3)), bow(0.66, 0.74, [2.98, 3.7], 0.24, SASH(1, 1)), bow(1.54, 0.74, [2.98, 3.7], 0.24, SASH(1, 1)), at(3.12, 1.24, [0.98, 2.78], SASH(2, 2)), bow(3.12, 1.24, [2.92, 3.72], 0.24, SASH(2, 1))], (t, F) => {
    frames(t, F, b7, 1.14, y7); surround(t, F, a7, 1.18, [10.3, 11.86], C.white); entablature(t, F, [3.98, 4.12, 4.34], C.cream, {proj: 0.26}); for (const s of [0.13, 2.22, F.len - 0.13]) { slab(t, F.f, s, 0.02, 0.24, 3.98, 0.1, C.cream, 0); slab(t, F.f, s, 3.4, 0.2, 0.6, 0.22, C.cream, 0.1); disc(t, F.f, s, 3.42, 0.1, 0.12, C.cream, 0.14); urn(t, F, s, 3.0, 0.38, 0.07, C.cream, 0.12); } slab(t, F.f, 1.1, 0.3, 0.1, 3.4, 0.08, C.cream, 0); slab(t, F.f, 1.1, 2.82, 1.7, 0.12, 0.1, C.cream, 0); slab(t, F.f, 3.12, 2.8, 1.26, 0.1, 0.07, C.cream, 0); slab(t, F.f, 3.12, 0.82, 1.4, 0.13, 0.16, C.cream, 0); slab(t, F.f, 3.12, 0.12, 1.2, 0.56, 0.05, C.cream, 0);
    bellGable(t, F.f, {axis: a7, x0: 0.03, x1: F.len - 0.03, shoulderY: 12.46, neckHalf: 0.76, clawTopY: 13.7, corniceHalf: 0.9, corniceY: 14.2, corniceH: 0.1, apexY: 14.88, crown: 'segment', thick: 0.42}, {brick: C.b7, stone: C.hard, frame: C.frame, footY: 12.06, feet: {kind: 'scroll', r: 0.2}, band: 0.08, lights: [{s: a7, w: 0.84, y: [12.5, 13.36], head: 'flat', cols: 1, rows: 1, frame: C.frame, ring: {w: 0.07, c: C.white}}]});
    drawHoistBeam(t, F, a7, 13.8, {c: C.iron, reach: 1.5, out: 0.08}); wallAnchors(t, F, [[0.2, 7.0], [2.04, 7.0], [F.len - 0.2, 7.0], [0.2, 9.8], [F.len - 0.2, 9.8]], C.iron, 0.44);
  });

  // ---- 6
  const H6 = house(5), b6 = [1.08, 2.94, 4.8], y6 = [pair(4.24, 6.3), pair(7.22, 9.4), pair(10.54, 12.64), pair(13.36, 15.06)];
  const f6 = front('ne43', H6.L, [[3.7, C.cream], [99, C.b10]], [...b6.flatMap(s => y6.map((y, k) => at(s, 1.18, y, SASHD(2, k === 3 ? 2 : 3)))), at(1.0, 1.06, [0.84, 3.42], SASHD(1, 2)), at(2.6, 1.3, [0.42, 2.5], DOORD()), at(2.6, 1.3, [2.72, 3.42], SASHD(1, 1)), at(3.92, 0.54, [0.84, 3.42], SASHD(1, 2)), at(5.12, 0.84, [0.42, 2.36], DOORD()), at(5.12, 0.84, [2.56, 3.32], SASHD(1, 1))], (t, F) => {
    for (const s of b6) for (const y of y6) { for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.68, y[0], 0.18, y[1] - y[0], 0.08, C.white, 0); slab(t, F.f, s, y[1], 1.54, 0.16, 0.08, C.white, 0); slab(t, F.f, s, y[1] + 0.16, 1.62, 0.07, 0.15, C.white, 0); slab(t, F.f, s, y[0] - 0.17, 1.66, 0.16, 0.18, C.white, 0); }
    ironRail(t, F, 2.94, 1.16, 4.34, 0.5, C.iron, 0.1); for (const [s, w] of [[0.26, 0.34], [1.76, 0.3], [3.45, 0.34], [4.42, 0.36], [5.67, 0.2]]) { slab(t, F.f, s, 0.4, w, 3.2, 0.09, C.cream, 0); slab(t, F.f, s, 0.02, w + 0.06, 0.38, 0.13, C.hard, 0); } entablature(t, F, [3.62, 3.74, 3.98], C.cream, {proj: 0.24}); slab(t, F.f, 1.0, 0.68, 1.1, 0.13, 0.14, C.cream, 0); for (const [s, w] of [[2.6, 1.3], [5.12, 0.84]]) slab(t, F.f, s, w > 1 ? 2.54 : 2.4, w, 0.13, 0.1, C.cream, 0);
    slab(t, F.f, 2.6, 0.5, 0.06, 1.98, 0.05, C.leaf, -0.13); for (const sg of [-1, 1]) { slab(t, F.f, 2.6 + sg * 0.32, 0.86, 0.36, 1.4, 0.05, C.hard, -0.13); } for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; ribbon(t, F, [[5.12 + 0.05 * Math.cos(a), 1.5 + 0.05 * Math.sin(a)], [5.12 + 0.24 * Math.cos(a), 1.5 + 0.42 * Math.sin(a)]], 0.025, 0.03, C.leaf, -0.16); } stoop(t, F, 2.6, 0.36, 1.6, 0, {stone: C.hard, rail: C.iron}, 0.6); stoop(t, F, 5.02, 0.36, 1.1, 0, {stone: C.hard, rail: C.iron}, 0.6);
    entablature(t, F, [15.36, 15.8, 16.34], C.cream, {proj: 0.55}); drawHoistBeam(t, F, 3.1, 15.5, {c: C.hard, reach: 1.5, out: 0.1});
  });

  // ---- 5
  const H5 = house(6), b5 = [1.14, 2.94], y5 = [pair(4.18, 6.1), pair(7.02, 8.82), pair(9.84, 11.56)];
  const f5 = front('ne43', H5.L, [[3.5, C.cream], [99, C.b12]], [...b5.flatMap(s => y5.map(y => at(s, 1.16, y, SASHD(1, 2)))), at(1.22, 1.94, [0.72, 2.3], SASH(2, 1)), at(1.22, 1.94, [2.42, 3.32], SASH(2, 1)), at(2.62, 0.62, [0.32, 2.3], DOORD(1.0)), at(3.46, 0.68, [0.32, 2.3], DOORD()), at(2.62, 0.62, [2.42, 3.32], SASH(1, 1)), at(3.46, 0.68, [2.42, 3.32], SASH(1, 1))], (t, F) => {
    for (const s of b5) for (const y of y5) { for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.62, y[0], 0.08, y[1] - y[0], 0.05, C.cream, 0); slab(t, F.f, s, y[1], 1.32, 0.08, 0.05, C.cream, 0); slab(t, F.f, s, y[0] - 0.11, 1.36, 0.1, 0.12, C.cream, 0); fan(t, F, s, y[1] + 0.12, 1.24, C.b12, 0.22); } for (const y of [6.42, 9.24, 11.86]) for (const s of [0.2, 2.04, F.len - 0.2]) for (const dx of [-0.05, 0.05]) slab(t, F.f, s + dx, y - 0.1, 0.04, 0.34, 0.07, C.iron, 0);
    for (const [s, w] of [[0.11, 0.18], [2.25, 0.1], [3.03, 0.1], [3.95, 0.2]]) slab(t, F.f, s, 0.2, w, 3.3, 0.09, C.cream, 0); entablature(t, F, [3.44, 3.56, 3.8], C.cream, {proj: 0.26}); slab(t, F.f, 1.22, 0.56, 2.0, 0.13, 0.14, C.cream, 0); entablature(t, F, [12.26, 12.86, 13.42], C.white, {proj: 0.5});
    dormer(t, F, 2.4, 13.42, 1.1, 0.7, {trim: C.white, frame: C.hard, dark: C.dark}, {flat: true, out: 0.02, deep: 1.4}); drawHoistBeam(t, F, 2.4, 13.9, {c: C.hard, reach: 1.3, out: 0.02});
  });

  // ---- 4
  const H4 = house(7), b4 = [1.08, 2.56, 4.04], y4 = [pair(4.62, 6.74), pair(7.7, 9.4), pair(10.2, 11.14)], a4 = H4.len / 2;
  const f4 = front('ne43', H4.L, [[4.1, C.cream], [99, C.b7]], [...b4.flatMap(s => y4.flatMap((y, k) => k === 2 ? [bow(s, 1.06, y, 0.16, SASH(2, 1))] : [bow(s, 1.06, [y[1] - 0.72, y[1]], 0.16, SASH(1, 1)), at(s, 1.06, [y[0], y[1] - 0.8], SASH(2, 1))])), at(1.06, 0.92, [0.32, 2.16], DOORD()), at(1.06, 1.24, [2.42, 2.82], SASHD(1, 1)), bow(1.06, 1.24, [3.06, 3.82], 0.3, SASHD(1, 1)), at(2.44, 0.74, [0.32, 2.82], DOORD(0.8)), bow(2.44, 0.8, [3.06, 3.82], 0.24, SASHD(1, 1)), at(3.84, 1.36, [0.84, 2.82], SASH(1, 1)), bow(3.84, 1.36, [3.06, 3.82], 0.3, SASHD(1, 1)), at(3.84, 1.1, [0.06, 0.42], SASHD(1, 1))], (t, F) => {
    for (const s of b4) for (const y of y4) { archBand(t, F, s, y[1] - 0.12, 1.18, 0.2, C.b7, 0.24, 0.07); slab(t, F.f, s, y[0] - 0.14, 1.26, 0.13, 0.14, C.pier, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.57, y[0], 0.08, y[1] - y[0] - 0.18, 0.05, C.cream, 0); } for (const s of b4) ironRail(t, F, s, 1.06, 4.72, 0.44, C.iron, 0.12);
    for (const s of [0.18, F.len - 0.18]) { slab(t, F.f, s, 0.3, 0.32, 3.8, 0.12, C.cream, 0); disc(t, F.f, s, 1.44, 0.13, 0.05, C.white, 0.12); } for (const s of [1.8, 3.02]) slab(t, F.f, s, 0.3, 0.14, 3.6, 0.1, C.cream, 0); longBand(t, F, 0.36, F.len - 0.36, 2.88, 3.0, 0.14, C.cream); slab(t, F.f, 1.06, 2.2, 1.3, 0.16, 0.1, C.cream, 0); slab(t, F.f, 3.84, 0.66, 1.46, 0.15, 0.18, C.hard, 0); entablature(t, F, [4.06, 4.2, 4.44], C.cream, {proj: 0.3});
    for (const s of [0.68, 1.5]) slab(t, F.f, s, 0.32, 0.12, 1.8, 0.07, C.cream, 0);
    // the white cornice: brackets at the ends, panels in the frieze, the lid swelling over the middle
    longBand(t, F, 0, F.len, 11.66, 11.82, 0.18, C.white); longBand(t, F, 0, F.len, 11.82, 13.0, 0.06, C.white); for (const s of [0.26, F.len - 0.26]) { slab(t, F.f, s, 11.82, 0.42, 1.18, 0.16, C.white, 0); slab(t, F.f, s, 12.2, 0.24, 0.8, 0.34, C.white, 0); volute(t, F.f, s, 12.18, 0.12, 1, C.white, {out: 0.16, d: 0.14}); slab(t, F.f, s, 13.0, 0.6, 0.62, 0.62, C.white, 0); } for (const s of [1.1, F.len - 1.1]) slab(t, F.f, s, 12.02, 0.9, 0.56, 0.05, C.white, 0.06);
    const lid: V2[] = [[0.56, 13.0], [a4 - 1.2, 13.0], [a4 - 0.9, 13.08], [a4 - 0.5, 13.38], [a4, 13.52], [a4 + 0.5, 13.38], [a4 + 0.9, 13.08], [a4 + 1.2, 13.0], [F.len - 0.56, 13.0]]; ribbon(t, F, lid, 0.24, 0.36, C.white, 0); ribbon(t, F, lid.map(([s, y]): V2 => [s, y + 0.24]), 0.26, 0.56, C.white, 0); poly(t, F.f, 0, 0, lid.slice(1, 8), 0.1, C.white, 0); drawHoistBeam(t, F, a4, 12.9, {c: C.hard, reach: 1.4, out: 0.1});
  });

  // ---- 3-2: the flats. Strips of four lights with white panels under them, one blue front door
  const H2 = house(8), S = line(P(54.95, 0), P(55.18, -13.96)), yF = [pair(4.76, 6.48), pair(7.6, 9.22), pair(10.24, 11.98)];
  const strip: [number, number][] = [[1.02, 0.84], [1.93, 0.84], [2.84, 0.84], [3.55, 0.44]].map(([s, w]) => [s, w]), right: [number, number][] = [[7.34, 0.42], [8.06, 0.84], [8.97, 0.84], [9.96, 0.84]], tilt = (s: number, w: number, y: [number, number]) => at(s, w, y, SASH(1, 2));
  const f2 = front('ne43', H2.L, [[99, C.flats]], [...[...strip, ...right].flatMap(([s, w]) => [...yF.map(y => tilt(s, w, y)), tilt(s, w, [2.12, 3.6]), at(s, w, [0.42, 0.86], SASH(1, 1))]), ...[4.97, 5.89].flatMap(s => [tilt(s, 0.86, yF[0]), tilt(s, 0.86, yF[1]), at(s, 0.86, [2.12, 3.6], SASH(1, 2))]), ...[1.0, 1.86, 3.5, 4.42, 6.4, 7.24, 8.96, 9.88].map(s => tilt(s, 0.78, [12.98, 14.52])), at(5.44, 0.86, [0.14, 1.78], {...DOORD(), frame: C.azure, back: C.azure})], (t, F) => {
    for (const [s0, s1] of [[0.56, 3.8], [7.1, 10.42]]) { for (const y of yF) { longBand(t, F, s0, s1, y[1], y[1] + 0.09, 0.07, C.cream); longBand(t, F, s0, s1, y[0] - 0.1, y[0], 0.09, C.cream); } for (const y of [yF[1], yF[2]]) longBand(t, F, s0, s1, y[0] - 0.9, y[0] - 0.16, 0.05, C.white); longBand(t, F, s0, s1, 1.02, 2.04, 0.05, C.white); longBand(t, F, s0, s1, 3.62, 3.72, 0.08, C.cream); }
    for (const [s, w] of [[1.43, 1.8], [3.96, 1.84], [6.82, 1.76], [9.42, 1.8]]) { slab(t, F.f, s, 14.54, w, 0.1, 0.08, C.flats, 0); slab(t, F.f, s, 12.86, w, 0.1, 0.11, C.cream, 0); slab(t, F.f, s + 0.43, 13.1, 0.84, 0.05, 0.05, C.leaf, 0.06); slab(t, F.f, s + 0.43, 13.3, 0.84, 0.05, 0.05, C.leaf, 0.06); } for (const y of yF.slice(0, 2)) { slab(t, F.f, 5.43, y[0] - 0.11, 1.9, 0.1, 0.11, C.cream, 0); slab(t, F.f, 5.43, y[1] + 0.02, 1.96, 0.12, 0.05, C.hard, 0); }
    for (const y of yF) for (const s of [2.38, 8.5]) for (const dy of [0.14, 0.32]) slab(t, F.f, s, y[0] + dy, 1.74, 0.05, 0.05, C.leaf, 0.1); for (const s of [4.76, 6.12]) slab(t, F.f, s, 0.1, 0.42, 1.68, 0.06, C.white, 0); disc(t, F.f, 5.44, 1.4, 0.13, 0.05, C.dark, -0.21); slab(t, F.f, 5.43, 1.84, 1.86, 0.16, 0.12, C.hard, 0); disc(t, F.f, 5.43, 4.12, 0.2, 0.09, C.cream, 0); for (const sg of [-1, 1]) slab(t, F.f, 5.43 + sg * 0.3, 4.0, 0.22, 0.24, 0.07, C.cream, 0);
    for (const s of [0.36, 10.84]) slab(t, F.f, s, 0.1, 0.1, 14.8, 0.11, C.hard, 0); longBand(t, F, 0, F.len, 15.1, 15.24, 0.05, C.hard); for (const s of [1.9, 9.1]) { ribbon(t, F, [[s - 0.6, 15.24], [s, 16.3], [s + 0.6, 15.24]], 0.07, 0.07, C.iron, -0.12); drawHoistBeam(t, F, s, 16.12, {c: C.iron, reach: 0.9, out: -0.3}); }
    // the boxed bay seen end-on from the quay
    for (const [y0, y1] of [[4.76, 6.48], [7.6, 9.0]]) { faceWindow(t, F, 11.72, y0, 0.66, (y1 - y0) / 2 - 0.2, -0.5, {frame: C.hard, dark: C.dark}); faceWindow(t, F, 11.72, (y0 + y1) / 2 + 0.02, 0.66, (y1 - y0) / 2 - 0.2, -0.5, {frame: C.hard, dark: C.dark}); }
  });
  const fS = front('nw313', S, [[99, C.flats]], [], (t, F) => {
    planPrism(t, F.f, [[0.5, 0], [5.5, 0], [5.5, 1.0], [0.5, 1.0]], 3.7, 5.6, C.white); ribbon(t, F, [[0.4, 9.32], [5.62, 9.32]], 0.12, 1.1, C.iron, 0); for (const y of [3.72, 4.62, 5.56, 6.5, 7.4, 8.3, 9.2]) longBand(t, F, 0.5, 5.5, y, y + 0.06, 0.04, C.cream, 1.0); for (const s of [0.54, 1.5, 2.5, 3.5, 4.5, 5.46]) slab(t, F.f, s, 3.72, 0.07, 5.5, 0.05, C.cream, 1.0);
    for (const y of [4.72, 7.5]) for (const dy of [0, 0.86]) faceWindow(t, F, 4.98, y + dy, 0.72, 0.56, 1.0, {frame: C.hard, dark: C.dark}); slab(t, F.f, 2.6, 0.2, 0.1, 9.0, 0.1, C.hard, 1.0 - 0.94); longBand(t, F, 0, F.L, 3.56, 3.66, 0.04, C.hard); slab(t, F.f, 8.0, 14.2, 1.4, 1.6, 0.4, C.flats, -0.4); slab(t, F.f, 8.0, 15.8, 1.56, 0.1, 0.56, C.iron, -0.48);
  });

  const seat = (i: number, y: number) => ({across: true, acrossOnFront: true, steps: [gableSeat(P(X[i], 0), P(X[i + 1], 0), y)]});
  raiseRow(b, raw, q, rings, {
    0: {depth: 12, eaves: 14.4, ridge: 17.4, rear: 13}, 1: {depth: 12, eaves: 10.0, ridge: 14.0, rear: 9.5, ...seat(1, 9.94)}, 2: {depth: 10, eaves: 13.7, ridge: 15.5, run: 2.8, rear: 11}, 3: {depth: 10, eaves: 13.7, ridge: 15.5, run: 2.8, rear: 11},
    4: {depth: 10, eaves: 12.15, ridge: 13.7, rear: 10, ...seat(4, 12.1)}, 5: {depth: 10, eaves: 16.2, ridge: 16.5, run: 3, rear: 15}, 6: {depth: 10, eaves: 13.3, ridge: 15.3, run: 3, rear: 10}, 7: {depth: 10, eaves: 13.3, ridge: 15.4, run: 3, rear: 10}, 8: {depth: 12, eaves: 15.24, ridge: 15.3, run: 3, rear: 13.4},
  }, {walls: [C.b12, C.b10, C.b8, C.b8, C.b7, C.b10, C.b12, C.b7, C.flats], roof: C.slate, ledge: C.hard, frame: C.frame, doors: [C.leaf, C.leaf, C.leaf, C.leaf, C.leaf, C.leaf, C.leaf, C.leaf, null, null], plainLeaves: true}, [f12, f10, f8a, f8b, f7, f6, f5, f4, f2, fS], [L0, S]);
}
