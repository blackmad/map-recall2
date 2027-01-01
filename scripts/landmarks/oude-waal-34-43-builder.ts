import type {BuildingTools} from './cultural-builders';
import {disc, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {front, line, pair, windowKinds} from './canal-monument-row-kit';
import {bellGable, gableFace, gableSeat, scrollNeckGable, type V2} from './canal-gables';
import {at, dormer, entablature, fan, ironRail, joinRow, quayRow, raiseRow, ribbon, stoop, surround, wallAnchors, type RowSource} from './quay-row-kit';
import source from './oude-waal-34-43-footprints.json';

/**
 * Oude Waal 34-43 (monument ensemble Oude Waal / Waalseilandsgracht, 2026-12-23): ten fronts from the corner by the Montelbaanstoren, 59 m of front.
 * Measured on rectified municipal panoramas, one for every 5 m (b_20250108_1349_Track13, January 2025, 3.8 m off); the corner's side front from June 2025; roofs from 3DBAG. From the left:
 *  - 43: red-brown corner house of 1935 with leaded top lights; 42: black neck gable with carved cream claws; 41: small red pointed gable;
 *  - 40: tall neck gable with white scrolls over two high stoops; 39 and 38: black-painted brick under deep white cornices;
 *  - 35-37: brown twin gables of 1938 with round holes over the entrances; 34: bell gable with a white pediment.
 * Carving is plain relief; the creepers and stoop gardens are left off; rear walls are inferred.
 */
const C = {dark: 'dark', b43: 'red', b41: 'pink', b36: 'bronze', b34: 'sandstone', black: 'brick', blue: 'greyBrick', step: 'blue', cream: 'ochre', leaf: 'green', white: 'stone', hard: 'concrete', frame: 'frame', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, SHOP} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);

export function buildOudeWaal3443(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [3.346, -0.481], [-39.954, -40.181]), {L0, P} = q, X = [-1.04, 13.21, 17.54, 21.91, 26.41, 30.79, 36.44, 45.09, 53.73, 58.72], D = [0.04, 0, 0, 0, 0, 0, -0.08, -0.08, 0];
  const back: V2[][] = [[[13.61, -5.47], [0.24, -5.57]], [[18.52, -12.68], [20.04, -12.63], [20.73, -21.45], [14.78, -21.46], [14.35, -15.55], [13.61, -5.47]], [[22.67, -9.84], [22.88, -12.53], [20.04, -12.63], [18.52, -12.68]], [[27.06, -9.81], [22.67, -9.84]], [[31.59, -12.23], [28.93, -12.32], [28.76, -9.75], [27.06, -9.81]], [[37.23, -12.04], [31.59, -12.23]], [[46.49, -21.33], [37.85, -21.38], [37.23, -12.04]], [[54.52, -12.07], [55.12, -21.28], [46.49, -21.33]], [[60.06, -21.26], [55.12, -21.28], [54.52, -12.07]]];
  const rings = back.map((r, i) => ([[X[i], D[i]], [X[i + 1], D[i]], ...r] as V2[]).map(([s, d]) => P(s, d)));
  joinRow(q, rings, rings.map((_, i) => i));
  const house = (i: number) => q.house(rings[i], X[i], X[i + 1]);
  const rims = (t: BuildingTools, F: FR, wins: [number, number][], ys: [number, number][], brick: Col) => { for (const [s, w] of wins) for (const y of ys) { surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.1, brick, 0.22); } };
  const posts = (t: BuildingTools, F: FR, ps: [number, number][], y0: number, y1: number) => { for (const [s, w] of ps) { slab(t, F.f, s, y0, w, y1 - y0, 0.1, C.cream, 0); slab(t, F.f, s, y1 - 0.16, w + 0.07, 0.1, 0.15, C.cream, 0); } };
  const lantern = (t: BuildingTools, F: FR, s: number, y: number) => { slab(t, F.f, s, y - 0.3, 0.05, 0.3, 0.05, C.iron, 0); slab(t, F.f, s, y - 0.06, 0.05, 0.05, 0.32, C.iron, 0); poly(t, F.f, s, y, [[-0.08, 0], [0.08, 0], [0.13, 0.34], [-0.13, 0.34]], 0.22, C.iron, 0.18); poly(t, F.f, s, y + 0.34, [[-0.16, 0], [0.16, 0], [0, 0.16]], 0.26, C.iron, 0.16); };
  const ringLight = (t: BuildingTools, F: FR, s: number, y: number, r: number) => ribbon(t, F, Array.from({length: 13}, (_, k): V2 => [s + r * Math.cos(k * Math.PI / 6), y + r * Math.sin(k * Math.PI / 6)]), 0.045, 0.03, C.iron, -0.03);

  // ---- 43, the corner: small panes in the upper lights, the middle bay under its own piece of cornice
  const H43 = house(0), y43 = [pair(4.16, 6.0), pair(7.18, 9.0), pair(10.22, 12.04)], y9 = [pair(4.5, 6.3), pair(7.54, 9.3), pair(10.5, 12.3)], ym = [pair(4.74, 6.06), pair(7.92, 9.2), pair(10.94, 12.4)];
  const sash43 = (s: number, w: number, y: [number, number], cols = 2): Win[] => [at(s, w, [y[0], y[1] - 0.76], SASH(cols, 2)), at(s, w, [y[1] - 0.68, y[1]], SASH(cols * 2, y[0] > 10 ? 2 : 1))];
  const f43 = front('ne43', H43.L, [[99, C.b43]], [...y43.flatMap(y => [...sash43(1.04, 1.04, y), ...sash43(6.55, 1.0, y), ...sash43(7.71, 1.0, y)]), ...ym.map(y => at(9.86, 1.32, y, SASH(2, 1))), ...y9.flatMap(y => [...sash43(11.92, 1.0, y), ...sash43(13.08, 1.0, y)]), at(0.42, 0.58, [0.28, 2.5], DOORD()), at(0.42, 0.58, [2.62, 3.0], SASH(1, 1)), at(2.5, 2.3, [0.62, 2.46], SHOP(1)), at(2.5, 2.3, [2.58, 3.02], SASH(4, 1)), ...[5.42, 6.6, 7.78].map(s => at(s, 1.06, [1.18, 3.02], SASH(2, 3))), at(9.92, 1.2, [1.18, 3.02], SASH(2, 3)), at(11.8, 1.06, [1.42, 3.14], SASH(2, 3)), at(13.04, 0.78, [0.48, 2.68], DOORD()), at(13.04, 0.78, [2.8, 3.14], SASH(2, 1))], (t, F) => {
    const rim = (s: number, w: number, y: [number, number]) => { slab(t, F.f, s, y[0] - 0.12, w + 0.2, 0.11, 0.13, C.cream, 0); fan(t, F, s, y[1] + 0.04, w + 0.06, C.b43, 0.22); }; for (const y of y43) { rim(1.04, 1.04, y); rim(7.13, 2.2, y); slab(t, F.f, 7.13, y[0], 0.14, y[1] - y[0], 0.05, C.cream, 0); } for (const y of y9) { rim(12.5, 2.2, y); slab(t, F.f, 12.5, y[0], 0.14, y[1] - y[0], 0.05, C.cream, 0); } for (const y of ym) rim(9.86, 1.32, y);
    for (const s of [8.62, 11.1]) slab(t, F.f, s, 3.5, 0.07, 9.0, 0.09, C.b43, 0); longBand(t, F, -0.12, F.len, 3.24, 3.44, 0.16, C.hard); for (const [s, w] of [[2.5, 2.44], [6.6, 3.56], [9.92, 1.34], [11.8, 1.2]]) slab(t, F.f, s, s === 2.5 ? 0.5 : s === 11.8 ? 1.3 : 1.06, w, 0.11, 0.12, C.cream, 0); for (const s of [6.01, 7.19]) slab(t, F.f, s, 1.18, 0.1, 1.84, 0.06, C.cream, 0); slab(t, F.f, 13.04, 0.0, 1.3, 0.46, 0.5, C.step, 0); slab(t, F.f, 0.42, 0.0, 0.8, 0.24, 0.26, C.step, 0);
    entablature(t, F, [12.56, 12.8, 13.24], C.cream, {proj: 0.36, t0: -0.3}); longBand(t, F, 8.5, 11.2, 12.96, 13.4, 0.48, C.cream); slab(t, F.f, 13.95, 0.2, 0.09, 12.3, 0.11, C.hard, 0); dormer(t, F, 5.6, 13.4, 1.2, 0.8, {trim: C.cream, frame: C.hard, dark: C.dark}, {flat: true, out: -0.4, deep: 1.0}); dormer(t, F, 9.85, 13.42, 2.0, 0.8, {trim: C.cream, frame: C.hard, dark: C.dark}, {flat: true, out: -0.35, deep: 1.0, lights: 2});
    for (const y of [10.0, 7.1, 4.3]) slab(t, F.f, 8.75, y + 0.4, 0.1, 0.5, 0.1, C.iron, 0);
  });
  const S = line(P(0.24, -5.57), P(-1.04, 0.04)), f43s = front('se133', S, [[99, C.b43]], [...[1.16, 2.88, 4.6].flatMap(s => y43.flatMap(y => sash43(s, 0.9, y, 1))), at(1.9, 2.4, [0.72, 2.46], SHOP(2)), at(1.9, 2.4, [2.58, 3.02], SASH(5, 1)), at(4.1, 1.2, [0.72, 3.02], SASH(1, 2))], (t, F) => {
    for (const s of [1.16, 2.88, 4.6]) for (const y of y43) { slab(t, F.f, s, y[0] - 0.12, 1.1, 0.11, 0.13, C.cream, 0); fan(t, F, s, y[1] + 0.04, 0.96, C.b43, 0.22); } longBand(t, F, 0, F.len + 0.1, 3.24, 3.44, 0.16, C.hard); longBand(t, F, 0, F.len, 12.56, 12.74, 0.09, C.hard); gableFace(t, F.f, [[0.03, 12.8], [F.len - 0.03, 12.8], [F.len - 0.03, 13.2], [2.88, 17.0], [0.03, 13.2]], 0.36, C.b43, 0.05, [{s: 2.88, w: 0.86, y: [14.0, 15.1], depth: 0.01, head: 'flat', cols: 2, rows: 2, frame: C.frame, ring: {w: 0.08, c: C.cream}}], C.frame); for (const [p0, p1] of [[[0.03, 13.2], [2.88, 17.0]], [[2.88, 17.0], [F.len - 0.03, 13.2]]] as [V2, V2][]) ribbon(t, F, [p0, p1], 0.09, 0.46, C.cream, -0.32); drawHoistBeam(t, F, 2.88, 15.5, {c: C.white, reach: 1.1, out: 0.02}); for (const s of [1.9, 4.1]) slab(t, F.f, s, 0.6, s < 2 ? 2.5 : 1.3, 0.11, 0.12, C.cream, 0);
  });

  // ---- 42
  const H42 = house(1), a42 = 2.16, w42: [number, number][] = [[0.8, 0.8], [a42, 0.8], [3.54, 0.8]], y42 = [pair(4.2, 5.76), pair(7.0, 8.4)];
  const f42 = front('ne43', H42.L, [[3.2, C.cream], [99, C.black]], [...w42.flatMap(([s, w]) => y42.map(y => at(s, w, y, SASH(2, 1)))), at(0.88, 0.86, [0.16, 2.36], DOORD()), at(0.88, 0.86, [2.5, 2.98], SASHD(1, 1)), at(2.86, 2.0, [0.94, 2.36], SASH(2, 1)), at(2.86, 2.0, [2.48, 2.98], SASH(2, 1))], (t, F) => {
    rims(t, F, w42, y42, C.black); entablature(t, F, [3.14, 3.26, 3.46], C.cream, {proj: 0.24}); posts(t, F, [[0.18, 0.28], [1.6, 0.4], [4.1, 0.36]], 0.05, 3.14); slab(t, F.f, 2.86, 0.8, 2.1, 0.12, 0.14, C.cream, 0); lantern(t, F, 1.6, 2.86);
    bellGable(t, F.f, {axis: a42, x0: 0.03, x1: F.len - 0.03, shoulderY: 9.2, neckHalf: 0.82, clawTopY: 10.86, corniceHalf: 1.12, corniceY: 11.3, corniceH: 0.24, apexY: 12.06, crown: 'segment', thick: 0.42}, {brick: C.black, stone: C.cream, frame: C.frame, footY: 8.98, feet: {kind: 'carved', w: 0.78, h: 0.6}, band: 0.28, shell: true, lights: [{s: a42, w: 0.8, y: [9.24, 10.24], head: 'flat', cols: 1, rows: 1, frame: C.frame, ring: {w: 0.08, c: C.white}}]});
    drawHoistBeam(t, F, a42, 10.96, {c: C.hard, reach: 1.4, out: 0.1});
  });

  // ---- 41
  const H41 = house(2), a41 = 2.14, w41: [number, number][] = [[1.18, 1.04], [2.86, 1.04]], y41 = [pair(3.72, 5.42), pair(6.54, 7.84)], L41 = H41.len;
  const f41 = front('ne43', H41.L, [[2.6, C.cream], [99, C.b41]], [...w41.flatMap(([s, w]) => y41.map((y, k) => at(s, w, y, SASH(2, k ? 2 : 3)))), at(1.62, 2.06, [0.14, 2.12], DOORD()), at(1.62, 2.06, [2.24, 2.52], SASH(3, 1, {onRail: true})), at(3.24, 0.66, [0.14, 2.12], DOORD()), at(3.24, 0.66, [2.24, 2.52], SASH(2, 1))], (t, F) => {
    rims(t, F, w41, y41, C.b41); entablature(t, F, [2.7, 2.8, 2.98], C.cream, {proj: 0.2}); posts(t, F, [[0.3, 0.42], [2.78, 0.16], [3.94, 0.62]], 0.05, 2.68); for (let k = 0; k < 5; k++) slab(t, F.f, 1.62, 0.32 + k * 0.36, 1.98, 0.04, 0.04, C.iron, -0.16); for (const s of [1.0, 1.62, 2.24]) slab(t, F.f, s, 1.42, 0.5, 0.24, 0.05, C.iron, -0.16);
    gableFace(t, F.f, [[0.05, 8.5], [L41 - 0.05, 8.5], [L41 - 0.05, 9.0], [a41 + 0.16, 11.6], [a41 - 0.16, 11.6], [0.05, 9.0]], 0.4, C.b41, 0.05, [], C.frame); for (const [p0, p1] of [[[0.05, 9.0], [a41 - 0.16, 11.6]], [[a41 + 0.16, 11.6], [L41 - 0.05, 9.0]]] as [V2, V2][]) ribbon(t, F, [p0, p1], 0.08, 0.48, C.hard, -0.36); for (const s of [0.16, L41 - 0.16]) slab(t, F.f, s, 8.94, 0.3, 0.1, 0.14, C.hard, 0);
    slab(t, F.f, a41, 9.0, 0.7, 0.8, 0.08, C.white, 0.05); poly(t, F.f, a41, 9.4, [[0, -0.16], [0.1, 0], [0, 0.16], [-0.1, 0]], 0.04, C.iron, 0.13); slab(t, F.f, a41, 8.92, 0.84, 0.09, 0.12, C.b41, 0.05); drawHoistBeam(t, F, a41, 10.5, {c: C.hard, reach: 1.4, out: 0.08});
  });

  // ---- 40
  const H40 = house(3), a40 = 2.2, w40: [number, number][] = [[0.76, 0.76], [a40, 1.1], [3.64, 0.76]], y40 = [pair(4.86, 6.4), pair(7.48, 8.82), pair(9.98, 11.4)];
  const f40 = front('ne43', H40.L, [[4.36, C.cream], [99, C.b36]], [...w40.flatMap(([s, w]) => y40.map(y => at(s, w, y, SASHD(w > 1 ? 3 : 2, 3)))), ...[0.76, 3.64].map(s => at(s, 0.76, [12.56, 13.38], SASHD(2, 2))), at(a40, 1.1, [12.4, 13.6], SASHD(2, 1)), ...[0.76, 3.64].flatMap(s => [at(s, 0.76, [1.18, 3.06], DOORD()), at(s, 0.76, [3.32, 4.08], SASHD(1, 1))]), at(a40, 1.34, [1.82, 4.08], SASHD(3, 4)), at(a40, 1.34, [1.16, 1.5], SASHD(1, 1)), at(a40, 1.3, [0.1, 0.92], DOORD())], (t, F) => {
    rims(t, F, w40, y40, C.b36); for (const s of [0.76, 3.64]) surround(t, F, s, 0.76, [12.56, 13.38], C.white); surround(t, F, a40, 1.1, [12.4, 13.6], C.white); entablature(t, F, [4.28, 4.42, 4.66], C.cream, {proj: 0.24}); posts(t, F, [[0.18, 0.28], [1.34, 0.3], [3.06, 0.3], [4.3, 0.32]], 1.0, 4.28); for (const s of [0.76, 3.64]) { slab(t, F.f, s, 3.1, 0.8, 0.18, 0.1, C.cream, 0); ringLight(t, F, s, 3.7, 0.27); } slab(t, F.f, a40, 1.58, 1.42, 0.18, 0.14, C.cream, 0); slab(t, F.f, a40, 0.98, 1.4, 0.12, 0.1, C.cream, 0); lantern(t, F, 3.06, 3.2);
    stoop(t, F, 0.76, 1.1, 1.0, 0, {stone: C.step, rail: C.iron}, 0.6); stoop(t, F, 3.64, 1.1, 1.0, 0, {stone: C.step, rail: C.iron}, 0.6);
    scrollNeckGable(t, F.f, {axis: a40, x0: 0.03, x1: F.len - 0.03, shoulderY: 14.3, neckHalf: 0.98, clawTopY: 16.6, corniceHalf: 1.26, corniceY: 17.0, corniceH: 0.34, apexY: 18.1, crown: 'segment', thick: 0.42}, {brick: C.b36, stone: C.white, frame: C.frame, footY: 13.96, scroll: 0.3, ledge: true, wingTop: 0.2, tympanum: C.white, lights: [{s: a40, w: 1.02, y: [14.62, 15.6], head: 'flat', cols: 2, rows: 1, frame: C.dark, ring: {w: 0.09, c: C.white}}]});
    longBand(t, F, 0.03, F.len - 0.03, 14.02, 14.16, 0.12, C.white); drawHoistBeam(t, F, a40, 16.4, {c: C.hard, reach: 1.4, out: 0.1}); wallAnchors(t, F, [[1.44, 11.5], [2.96, 11.5], [1.44, 13.7], [2.96, 13.7]], C.iron, 0.4);
  });

  // ---- 39
  const H39 = house(4), w39: [number, number][] = [[1.14, 1.2], [2.96, 1.2]], y39 = [pair(4.6, 6.24), pair(7.16, 8.62)];
  const f39 = front('ne43', H39.L, [[3.8, C.cream], [99, C.blue]], [...w39.flatMap(([s, w]) => y39.map(y => at(s, w, y, SASHD(2, 2)))), at(0.98, 1.6, [1.82, 2.86], SASHD(1, 1)), at(0.98, 1.6, [2.96, 3.62], SASHD(2, 1)), at(0.72, 0.8, [0.86, 1.5], SASHD(2, 1)), ...[2.54, 3.56].flatMap(s => [at(s, 0.76, [0.74, 2.7], DOORD()), at(s, 0.76, [2.86, 3.6], SASHD(1, 1))])], (t, F) => {
    rims(t, F, w39, y39, C.blue); for (const y of [6.44, 8.8]) for (const s of [0.24, 2.05, F.len - 0.24]) for (const dx of [-0.05, 0.05]) slab(t, F.f, s + dx, y, 0.04, 0.24, 0.07, C.iron, 0); entablature(t, F, [3.74, 3.86, 4.06], C.cream, {proj: 0.22}); posts(t, F, [[0.09, 0.14], [1.96, 0.28], [3.05, 0.2], [4.16, 0.36]], 0.72, 3.74); slab(t, F.f, 0.98, 1.6, 1.68, 0.14, 0.14, C.cream, 0); for (const s of [2.54, 3.56]) { slab(t, F.f, s, 2.73, 0.78, 0.1, 0.08, C.cream, 0); ribbon(t, F, [[s - 0.3, 3.0], [s, 3.4], [s + 0.3, 3.0]], 0.035, 0.03, C.iron, -0.03); } lantern(t, F, 3.05, 3.1); stoop(t, F, 3.05, 0.68, 2.1, 0, {stone: C.step, rail: C.iron}, 0.7);
    longBand(t, F, 0, F.len, 9.24, 9.38, 0.14, C.cream); longBand(t, F, 0, F.len, 9.38, 10.0, 0.06, C.cream); for (const [s, w] of [[0.9, 1.3], [2.19, 0.6], [3.48, 1.3]]) slab(t, F.f, s, 9.5, w, 0.38, 0.05, C.cream, 0.06); entablature(t, F, [10.0, 10.2, 10.62], C.cream, {proj: 0.5}); dormer(t, F, 2.1, 10.62, 1.0, 0.76, {trim: C.white, frame: C.hard, dark: C.dark}, {flat: true, out: 0.02, deep: 1.6}); drawHoistBeam(t, F, 2.1, 11.36, {c: C.hard, reach: 1.3, out: 0.02});
  });

  // ---- 38
  const H38 = house(5), w38: [number, number][] = [[1.0, 1.0], [2.66, 1.0], [4.46, 1.0]], y38 = [pair(5.12, 6.8), pair(7.98, 9.62)];
  const f38 = front('ne43', H38.L, [[4.14, C.cream], [99, C.black]], [...w38.flatMap(([s, w]) => y38.flatMap(y => [at(s, w, [y[0], y[1] - 0.72], SASH(2, 1)), at(s, w, [y[1] - 0.64, y[1]], SASH(1, 1))])), ...[0.68, 1.68].flatMap(s => [at(s, 0.76, [1.14, 3.1], DOORD()), at(s, 0.76, [3.24, 3.94], SASHD(1, 1))]), ...[3.24, 4.58].map(s => at(s, 1.12, [1.76, 3.94], SASHD(1, 2))), at(4.46, 1.2, [0.08, 0.76], SASHD(3, 1))], (t, F) => {
    rims(t, F, w38, y38, C.black); entablature(t, F, [4.1, 4.24, 4.48], C.cream, {proj: 0.26}); posts(t, F, [[0.14, 0.2], [1.18, 0.16], [2.36, 0.36], [3.91, 0.12], [5.42, 0.34]], 0.9, 4.1); slab(t, F.f, 3.9, 1.6, 2.6, 0.14, 0.15, C.cream, 0); for (const s of [0.68, 1.68]) slab(t, F.f, s, 3.12, 0.78, 0.1, 0.08, C.cream, 0); lantern(t, F, 0.14, 3.4); stoop(t, F, 1.18, 1.08, 2.0, 0, {stone: C.step, rail: C.iron}, 0.7);
    longBand(t, F, 0, F.len, 10.42, 10.58, 0.15, C.cream); longBand(t, F, 0, F.len, 10.58, 11.5, 0.06, C.cream); entablature(t, F, [11.5, 11.76, 12.26], C.cream, {proj: 0.6}); slab(t, F.f, 2.5, 12.26, 1.7, 0.1, 1.4, C.hard, -1.38); poly(t, F.f, 2.5, 12.36, [[-0.85, 0], [0.85, 0], [0, 1.05]], 1.4, C.white, -1.38); poly(t, F.f, 2.5, 12.46, [[-0.56, 0], [0.56, 0], [0, 0.72]], 0.05, C.hard, 0.02); drawHoistBeam(t, F, 2.5, 12.9, {c: C.hard, reach: 1.5, out: 0.02}); wallAnchors(t, F, [[0.2, 7.2], [1.82, 7.2], [3.56, 7.2], [F.len - 0.2, 7.2], [0.2, 9.8], [1.82, 9.8], [3.56, 9.8], [F.len - 0.2, 9.8]], C.iron, 0.4);
  });

  // ---- 35-37: twin gables, one the mirror of the other
  const twin = (i: number, m: number) => {
    const H = house(i), L = H.len, M = (s: number) => (m > 0 ? s : L - s), cols = [1.28, 3.3, 5.32, 7.3], ys = [pair(5.76, 7.56), pair(8.66, 10.48), pair(11.62, 13.44)], ax = M(4.31);
    return front('ne43', H.L, [[99, C.b36]], [...cols.flatMap(s => ys.flatMap(y => [at(M(s), 1.14, [y[0], y[1] - 0.8], SASH(2, 2)), at(M(s), 1.14, [y[1] - 0.72, y[1]], SASH(2, 1))])), ...[1.28, 2.46, 6.14, 7.32].flatMap(s => [at(M(s), 1.06, [2.82, 3.86], SASH(2, 2)), at(M(s), 1.06, [3.94, 4.62], SASH(2, 1))]), ...[1.87, 6.73].map(s => at(M(s), 2.34, [0.24, 1.88], SASHD(4, 2))), at(ax, 1.1, [0.4, 2.46], SASHD(4, 1))], (t, F) => {
      const rim = (s: number, w: number, y0: number, y1: number) => { slab(t, F.f, s, y0 - 0.12, w + 0.24, 0.11, 0.13, C.cream, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 + 0.04), y0, 0.08, y1 - y0, 0.05, C.cream, 0); slab(t, F.f, s, y1, w + 0.16, 0.08, 0.05, C.cream, 0); fan(t, F, s, y1 + 0.1, w + 0.06, C.b36, 0.2); };
      for (const s of cols) for (const y of ys) rim(M(s), 1.14, y[0], y[1]); for (const s of [1.87, 6.73]) { rim(M(s), 2.24, 2.82, 4.62); slab(t, F.f, M(s), 1.92, 2.44, 0.1, 0.09, C.cream, 0); for (const k of [-0.88, -0.29, 0.29, 0.88]) slab(t, F.f, M(s) + k, 0.28, 0.5, 0.62, 0.05, C.leaf, -0.14); }
      disc(t, F.f, ax, 4.1, 0.5, 0.07, C.iron, 0); for (const [dx, dy, w, h] of [[-0.66, -0.08, 0.34, 0.17], [0.66, -0.08, 0.34, 0.17], [0, 0.48, 0.17, 0.3], [0, -0.78, 0.17, 0.3]]) slab(t, F.f, ax + dx, 4.1 + dy, w, h, 0.11, C.white, 0); for (const dx of [-0.36, -0.18, 0, 0.18, 0.36]) slab(t, F.f, ax + dx, 0.5, 0.04, 1.9, 0.04, C.iron, -0.06);
      gableFace(t, F.f, [[0.03, 14.2], [L - 0.03, 14.2], [L - 0.03, 14.86], [ax + 0.46, 18.8], [ax + 0.46, 20.0], [ax - 0.46, 20.0], [ax - 0.46, 18.8], [0.03, 14.86]], 0.4, C.b36, 0.05, [3.3, 5.32].map(s => ({s: M(s), w: 1.12, y: [14.78, 15.74] as [number, number], head: 'flat' as const, cols: 4, rows: 2, frame: C.frame, ring: {w: 0.08, c: C.cream}})), C.frame);
      for (const [p0, p1] of [[[0.03, 14.86], [ax - 0.46, 18.8]], [[ax + 0.46, 18.8], [L - 0.03, 14.86]]] as [V2, V2][]) ribbon(t, F, [p0, p1], 0.09, 0.48, C.hard, -0.36); slab(t, F.f, ax, 20.0, 1.06, 0.1, 0.52, C.hard, -0.4); slab(t, F.f, M(0.3), 13.6, 0.5, 0.95, 0.16, C.step, 0); for (const dx of [-0.8, 0.8]) slab(t, F.f, ax + dx, 16.3, 0.05, 1.5, 0.06, C.iron, 0.05);
    });
  };
  const f36a = twin(6, 1), f36b = twin(7, -1);

  // ---- 34
  const H34 = house(8), a34 = 2.46, w34: [number, number][] = [[0.94, 1.0], [a34, 1.0], [3.98, 1.0]], y34 = [pair(5.62, 7.6), pair(8.86, 10.86)];
  const f34 = front('ne43', H34.L, [[4.62, C.cream], [99, C.b34]], [...w34.flatMap(([s, w]) => y34.flatMap(y => [at(s, w, [y[0], y[1] - 0.8], SASHD(2, 1)), at(s, w, [y[1] - 0.72, y[1]], SASHD(1, 1))])), at(1.5, 0.6, [12.14, 13.3], SASH(2, 2)), at(a34, 1.1, [12.14, 13.3], SASHD(2, 1)), at(3.42, 0.6, [12.14, 13.3], SASH(2, 2)), at(1.22, 1.62, [1.66, 4.34], SASHD(4, 4)), at(1.0, 1.1, [0.48, 1.26], SASHD(2, 2)), ...([[2.84, 0.82], [4.06, 0.74]] as [number, number][]).flatMap(([s, w]) => [at(s, w, [0.8, 2.74], DOORD()), at(s, w, [3.1, 4.34], SASHD(2, 2))])], (t, F) => {
    for (const [s, w] of w34) for (const y of y34) { slab(t, F.f, s, y[0] - 0.14, w + 0.26, 0.13, 0.13, C.hard, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 + 0.035), y[0], 0.07, y[1] - y[0], 0.05, C.cream, 0); fan(t, F, s, y[1] + 0.05, w + 0.1, C.b34, 0.26); } longBand(t, F, 1.08, 3.84, 11.98, 12.12, 0.13, C.hard); for (const s of [1.12, 1.86, 3.06, 3.8]) slab(t, F.f, s, 12.12, 0.1, 1.2, 0.07, C.white, 0); fan(t, F, a34, 13.4, 2.8, C.b34, 0.24);
    entablature(t, F, [4.56, 4.74, 5.02], C.cream, {proj: 0.28}); posts(t, F, [[0.18, 0.32], [2.23, 0.28], [3.47, 0.28], [4.72, 0.44]], 0.3, 4.56); slab(t, F.f, 1.22, 1.46, 1.7, 0.16, 0.14, C.cream, 0); for (const [s, w] of [[2.84, 0.84], [4.06, 0.76]]) slab(t, F.f, s, 2.82, w, 0.18, 0.1, C.cream, 0); stoop(t, F, 3.46, 0.74, 2.3, 0, {stone: C.step}, 0.7);
    gableFace(t, F.f, [[0.03, 13.56], [F.len - 0.03, 13.56], [F.len - 0.03, 13.84], [4.42, 13.84], [4.0, 14.06], [3.66, 14.44], [3.46, 14.96], [3.42, 16.6], [1.5, 16.6], [1.46, 14.96], [1.26, 14.44], [0.92, 14.06], [0.5, 13.84], [0.03, 13.84]], 0.42, C.b34, 0.05, [{s: a34, w: 0.72, y: [14.24, 14.94], head: 'flat', cols: 1, rows: 1, frame: C.frame, ring: {w: 0.07, c: C.white}}], C.frame);
    for (const m of [-1, 1]) ribbon(t, F, ([[2.43, 13.84], [1.96, 13.84], [1.54, 14.06], [1.2, 14.44], [1.0, 14.96], [0.96, 16.5]] as V2[]).map(([s, y]): V2 => [a34 + m * s, y]).sort((u, v) => (m < 0 ? u[0] - v[0] || u[1] - v[1] : u[0] - v[0] || v[1] - u[1])), 0.08, 0.5, C.hard, -0.38);
    slab(t, F.f, a34, 16.6, 2.2, 0.2, 0.72, C.white, -0.42); poly(t, F.f, a34, 16.8, [[-1.16, 0], [1.16, 0], [1.16, 0.3], [0, 0.66], [-1.16, 0.3]], 0.62, C.white, -0.42); ribbon(t, F, [[a34 - 1.24, 17.1], [a34, 17.48], [a34 + 1.24, 17.1]], 0.12, 0.8, C.white, -0.42); drawHoistBeam(t, F, a34, 16.1, {c: C.hard, reach: 1.5, out: 0.08}); wallAnchors(t, F, [[0.2, 7.9], [1.7, 7.9], [3.22, 7.9], [F.len - 0.2, 7.9], [0.2, 11.2], [1.7, 11.2], [3.22, 11.2], [F.len - 0.2, 11.2], [0.5, 12.8], [F.len - 0.5, 12.8]], C.iron, 0.36);
  });

  // ---- the garden wing of 36, its side seen from the Oudeschans over the low houses between
  const W = line(P(37.85, -21.38), P(37.23, -12.04)), wing: [number, number][] = [[7.1, 8.6], [10.0, 11.5], [12.5, 13.9]];
  const f36w = front('se133w', W, [[99, C.b36]], [1.3, 4.1].flatMap(s => wing.map(y => at(s, 0.96, y, SASH(1, 1)))), (t, F) => { for (const s of [1.3, 4.1]) for (const y of wing) surround(t, F, s, 0.96, y, C.cream); longBand(t, F, 0, F.len, 14.22, 14.48, 0.14, C.cream); });

  const seat = (i: number, y: number) => ({across: true, acrossOnFront: true, steps: [gableSeat(P(X[i], 0), P(X[i + 1], 0), y)]});
  raiseRow(b, raw, q, rings, {
    0: {depth: 5.4, eaves: 13.14, ridge: 16.8, run: 2.6}, 1: {depth: 12, eaves: 9.05, ridge: 11.2, rear: 9, ...seat(1, 9.0)}, 2: {depth: 9.6, eaves: 8.65, ridge: 11.2, rear: 8, ...seat(2, 8.54)}, 3: {depth: 9.8, eaves: 14.05, ridge: 16.2, ...seat(3, 14.0)}, 4: {depth: 9.6, eaves: 10.5, ridge: 11.6, run: 3, rear: 9.4},
    5: {depth: 11, eaves: 12.16, ridge: 13.3, run: 3.4}, 6: {depth: 12, eaves: 14.5, ridge: 18.4, rear: 16, ...seat(6, 14.24)}, 7: {depth: 12, eaves: 14.5, ridge: 18.4, rear: 16, ...seat(7, 14.24)}, 8: {depth: 11.8, eaves: 13.7, ridge: 15.8, rear: 9.4, ...seat(8, 13.6)},
  }, {walls: [C.b43, C.black, C.b41, C.b36, C.blue, C.black, C.b36, C.b36, C.b34], roof: C.slate, ledge: C.cream, frame: C.frame, doors: [C.leaf, C.leaf, C.leaf, C.leaf, C.leaf, C.leaf, C.leaf, C.leaf, C.leaf, null, null], plainLeaves: true}, [f43, f42, f41, f40, f39, f38, f36a, f36b, f34, f43s, f36w], [L0, S, W]);
}
