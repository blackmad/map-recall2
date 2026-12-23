import type {BuildingTools} from './cultural-builders';
import {letters, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {bellGable, corniceRun} from './canal-gables';
import {cantedBayOn} from './canted-bay-kit';
import {archBand, dormer, entablature, fan, quayRow, raiseRow, ribbon, shopFrame, type RowSource} from './quay-row-kit';
import source from './haarlemmerstraat-128-148-footprints.json';

/**
 * Haarlemmerstraat 128-148 (building coverage block F, 2026-12-22): five shop houses and the former St. Antonia girls' school on the
 * north side, 42 m of front, with live shops on the street floor (David's yes of 22 December 2026).
 * Measured on rectified municipal panoramas, one for every 5 m of front (TMX7316010203-002531_pano_0000, 2022, 4.5 m), the school's
 * tiled name on TMX7316010203-002859_pano_0000_000106 (December 2022), checked against the 3DBAG eaves; parts that stand
 * forward (bay windows, cornices) are nearer the camera and brought back. The map puts the camera 17 % too far off here: the scale is set so that
 * the windows run on across the seams between photos.
 * House by house, from the left:
 *  - 146-148: brown brick of 1939, two stacks of three white bay windows, a wide pale cornice, a shop with a porch in the middle;
 *  - 144: brown brick, white entablature, a two-storey white timber front with two doors;
 *  - 142: tall bell gable with a triple loft window, white shop front;
 *  - 138-140: wide bell gable with scrolls and a crest, cream shop front;
 *  - 132-136: the school of 1895, red-brown brick with yellow bands, wall anchors, a tiled name, an arched gable window and three timber gables;
 *  - 128-130: brown brick with white keystones, a cream entablature broken by a loft window, a dark red shop front, plastered side wall.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {
  b146: 'greyBrick', b144: 'brick', b142: 'bronze', b138: 'red', school: 'sandstone', yellow: 'ochre', b128: 'pink', cream: 'green', white: 'stone', hard: 'concrete',
  frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron', wine: 'blue', door: 'white',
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
/** a wrought-iron wall anchor: a stem with two pairs of curls */
const anchor = (b: BuildingTools, F: FR, s: number, y: number, h = 0.8) => {
  slab(b, F.f, s, y, 0.05, h, 0.05, C.iron, 0);
  for (const sg of [-1, 1]) for (const [y0, r] of [[y + h * 0.35, 0.2], [y + h * 0.62, 0.15]]) ribbon(b, F, [[s, y0], [s + sg * r * 0.7, y0 + 0.03], [s + sg * r, y0 + r * 0.75], [s + sg * r * 0.55, y0 + r]], 0.04, 0.04, C.iron, 0);
};

export function buildHaarlemmerstraat128148(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-39.3, -14.7], [-8.2, 14.3]), {L0, P, settle, rings} = q;
  // BAG panden 0..4 = 128-130, 132-136, 138-140, 142-144, 146-148; 144 and 142 share one pand and become rings 3 and 5
  const cut = 11.05;
  rings[3] = settle([P(7.52, 0.02), P(cut, 0.0), P(cut, -14.4), P(7.37, -14.4)]); rings[5] = settle([P(cut, 0.0), P(14.6, 0.0), P(14.35, -17.5), P(cut, -17.5)]);

  // ---- 146-148: two stacks of bay windows
  const H146 = q.house(rings[4], 0, 7.52), bays = [2.12, 5.52];
  const f146 = front('w223', H146.L, [[3.65, C.white], [99, C.b146]], [shop(0.5, 3.15, 0.12, 2.75, [2.83, 3.35]), at(3.77, 0.86, [0.1, 2.75], DOOR(2.2)), shop(4.4, 6.95, 0.12, 2.75, [2.83, 3.35])], (t, F) => {
    shopFrame(t, F, [2.8, 3.38, 3.62], [[0.2, 0.36], [3.24, 0.12], [4.3, 0.12], [F.len - 0.24, 0.42]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.3});
    for (let k = 0; k < 8; k++) slab(t, F.f, 0.92 + k * 0.81, 2.88, 0.56, 0.42, 0.05, C.dark, 0.1); // leaded lights over the shop
    for (const s of bays) cantedBayOn(t, F.f, {plan: {t: s, base: 2.45, front: 1.35, out: 0.55}, body: [4.4, 12.15], colours: {wall: C.b146, trim: C.white, glass: 'glass', frame: C.frame}, corbel: {y0: 4.1, foot: 0.75, colour: C.b146},
      windows: ([[4.5, 6.3], [7.3, 9.15], [10.15, 11.98]] as const).map(([y0, y1]) => ({y0, y1, cols: 2, rows: 2, rowWeights: [2, 1], sideCols: 1, margin: 0.03, out: 0.02})), bands: [4.36, 7.18, 10.03].map(y => ({y, h: 0.1, d: 0.08}))});
    longBand(t, F, 0, F.len, 12.15, 12.32, 0.66, C.white); longBand(t, F, 0, F.len, 12.95, 13.35, 0.4, C.white); corniceRun(t, F.f, 0.02, F.len - 0.02, 13.35, 0.55, 0.8, C.white);
    for (const s of [1.95, 5.75]) drawHoistBeam(t, F, s, 13.1, {c: C.white, reach: 1.3, out: 0.1});
  });

  // ---- 144: the timber front of two storeys
  const H144 = q.house(rings[3], 7.52, cut), b144 = [1.13, 2.63], r144 = [pair(6.2, 7.85), pair(8.9, 10.65)], pui: [number, number][] = [[0.88, 0.86], [1.88, 0.86], [2.84, 0.7]];
  const f144 = front('w223', H144.L, [[5.8, C.white], [99, C.b144]], [...cells(b144, 1.08, r144, SASH(2, 3)), ...pui.slice(0, 2).map(([s, w]) => at(s, w, [0.1, 2.75], DOOR(2.1))), at(pui[2][0], pui[2][1], [0.6, 2.75], SASH(2, 4)), ...pui.map(([s, w]) => at(s, w, [3.45, 4.95], SASH(2, 3)))], (t, F) => {
    for (const s of [0.2, 1.38, 2.4, F.len - 0.16]) slab(t, F.f, s, 0.02, 0.16, 5.0, 0.07, C.white, 0); longBand(t, F, 0, F.len, 2.9, 3.3, 0.05, C.white); entablature(t, F, [5.05, 5.45, 5.78], C.white, {proj: 0.3});
    heads(t, F, b144, 1.08, r144, C.b144); entablature(t, F, [11.45, 12.0, 12.75], C.white, {proj: 0.8}); drawHoistBeam(t, F, 2.0, 12.8, {c: C.white, reach: 1.5, out: 0});
  });

  // ---- 142: the tall bell gable
  const H142 = q.house(rings[5], cut, 14.6), a142 = 1.86, b142 = [0.95, 2.62], r142 = [pair(3.5, 5.1), pair(6.05, 7.65)];
  const f142 = front('w223', H142.L, [[3.25, C.white], [99, C.b142]], [...cells(b142, 1.12, r142, SASHD(3, 3)), at(0.88, 0.58, [9.05, 10.35], SASHD(2, 2)), at(a142, 1.05, [8.75, 10.35], SASHD(2, 2)), at(2.76, 0.58, [9.05, 10.35], SASHD(2, 2)), at(a142, 1.05, [11.3, 12.5], SASHD(2, 1)),
    at(0.68, 0.66, [0.75, 2.75], SASH(1, 2)), at(1.55, 0.78, [0.1, 2.75], DOOR(2.05)), shop(2.08, 3.35, 0.12, 2.75, [2.83, 3.05])], (t, F) => {
    shopFrame(t, F, [2.8, 3.08, 3.24], [[0.17, 0.3], [2.01, 0.1], [F.len - 0.1, 0.18]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.25});
    heads(t, F, b142, 1.12, r142, C.b142); fan(t, F, a142, 10.42, 2.5, C.b142, 0.26); fan(t, F, a142, 12.55, 1.1, C.b142, 0.22);
    bellGable(t, F.f, gable(F.len, a142, 0.62, 13.0, 14.1, 14.55, 0.2, 0.84, 15.2), {brick: C.b142, stone: C.white, frame: C.frame, crest: {kind: 'palmette', h: 0.7}, feet: {kind: 'vase', h: 0.72}, band: 0.12}); drawHoistBeam(t, F, a142, 14.2, {c: C.white, reach: 1.4, out: 0.05});
  });

  // ---- 138-140: the wide bell gable
  const H138 = q.house(rings[2], 14.6, 21.52), b138 = [1.18, 2.74, 4.32, 5.9], a138 = 3.42, r138 = [pair(4.6, 6.15), pair(7.1, 8.65)];
  const f138 = front('w223', H138.L, [[4.1, C.cream], [99, C.b138]], [...cells(b138, 1.12, r138, SASH(3, 3)),
    shop(0.5, 1.98, 0.12, 3.6, [3.63, 3.89]), ...[2.6, 3.47, 4.34].map(s => at(s, 0.76, [0.1, 3.6], DOOR(2.35))), shop(4.95, 6.6, 0.12, 3.6, [3.63, 3.89])], (t, F) => {
    shopFrame(t, F, [3.65, 3.88, 4.08], [[0.22, 0.36], [2.1, 0.14], [3.035, 0.08], [3.905, 0.08], [4.84, 0.12], [F.len - 0.14, 0.24]], {pier: C.cream, fascia: C.cream, cornice: C.cream}, {proj: 0.3});
    heads(t, F, b138, 1.12, r138, C.b138); longBand(t, F, 0, F.len, 9.35, 9.47, 0.06, C.b138);
    bellGable(t, F.f, gable(F.len, a138, 1.02, 10.3, 12.55, 13.1, 0.2, 1.22, 14.3), {brick: C.b138, stone: C.white, frame: C.frame, crest: {kind: 'palmette', h: 1.1}, feet: {kind: 'scroll', r: 0.33}, band: 0.13, footY: 9.6});
    for (const s of [2.66, 4.26]) { faceWindow(t, F, s, 9.78, 1.0, 0.95, 0.05, {frame: C.frame, dark: 'glass'}); for (const k of [-1, 1]) slab(t, F.f, s + k * 0.17, 9.86, 0.05, 0.95, 0.03, C.frame, 0.15); slab(t, F.f, s, 10.3, 1.0, 0.06, 0.03, C.frame, 0.15); fan(t, F, s, 10.95, 1.1, C.b138, 0.24, 0.05); }
    for (const s of [2.6, 4.35]) drawHoistBeam(t, F, s, 12.45, {c: C.white, reach: 1.3, out: 0.05});
  });

  // ---- 132-136: the St. Antonia school, 1895
  const H132 = q.house(rings[1], 21.52, 35.31), big = 2.25, side = [5.98, 9.23, 12.38], sw = [1.8, 2.8, 1.75], tw = [1.8, 1.9, 1.75], G = SASH(2, 3);
  const f132 = front('w223', H132.L, [[1.8, C.hard], [99, C.school]], [
    at(1.52, 1.3, [0.1, 2.85], DOOR(2.2)), at(3.48, 0.92, [1.9, 4.45], G), at(5.9, 1.45, [0.1, 2.85], DOOR(2.2)), at(1.3, 1.6, [3.55, 4.4], SASHD(3, 1)), at(5.85, 2.0, [3.55, 4.4], SASHD(3, 1)),
    at(8.93, 0.92, [1.9, 4.65], G), at(10.85, 2.1, [1.9, 4.65], SASH(4, 3)), at(12.76, 0.95, [1.9, 4.65], G),
    at(big, 2.7, [6.15, 9.2], SASH(6, 3)), at(big, 2.55, [11.6, 13.55], SASH(6, 2)), ...side.flatMap((s, i) => [at(s, sw[i], [6.15, 9.1], SASH(4, 3)), at(s, tw[i], [11.9, 13.75], SASH(4, 2))])], (t, F) => {
    // yellow courses, stopped at the windows
    const low: [number, number][] = [[0.04, 0.32], [2.36, 2.88], [4.1, 4.7], [7.0, 8.35], [13.4, F.len - 0.04]], high: [number, number][] = [[0.04, 0.75], [3.75, 4.95], [7.02, 7.7], [10.77, 11.37], [13.38, F.len - 0.04]];
    for (const [ys, gaps] of [[[2.15, 2.35, 3.45], low], [[6.2, 6.4, 7.95, 8.15, 11.85, 12.6], high]] as const) for (const y of ys) for (const [x0, x1] of gaps) longBand(t, F, x0, x1, y, y + 0.11, 0.045, C.yellow);
    // flat arches over the big windows, white blocks at the springing
    for (const [s, w, y] of [[big, 2.85, 9.5], ...side.map((s, i) => [s, sw[i] + 0.15, 9.4])] as [number, number, number][]) { archBand(t, F, s, y, w, 0.38, C.yellow, 0.16, 0.08); archBand(t, F, s, y + 0.23, w + 0.15, 0.38, C.school, 0.2, 0.06); slab(t, F.f, s, 5.92, w + 0.15, 0.17, 0.22, C.hard, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 + 0.05), 8.05, 0.2, 0.2, 0.12, C.white, 0); }
    for (const [s, w] of [[8.93, 0.92], [10.85, 2.1], [12.76, 0.95]]) archBand(t, F, s, 4.8, w + 0.1, 0.22, C.yellow, 0.18, 0.06); for (const [s, w] of [[1.52, 1.45], [5.9, 1.6]]) archBand(t, F, s, 2.95, w, 0.14, C.school, 0.16, 0.07);
    // the tiled name
    slab(t, F.f, 3.95, 4.82, 6.4, 0.08, 0.2, C.hard, 0); slab(t, F.f, 3.95, 4.93, 5.2, 0.66, 0.05, C.white, 0); slab(t, F.f, 3.95, 4.97, 5.12, 0.58, 0.11, C.iron, 0); longBand(t, F, 0.8, 7.1, 5.62, 5.74, 0.16, C.yellow);
    letters(t, F.f, 'ANNO', 1.72, 5.18, 0.14, 0.019, 0.02, C.cream); letters(t, F.f, 'ST ANTONIA MEISJESSCHOOL', 3.95, 5.13, 0.14, 0.026, 0.02, C.cream); letters(t, F.f, '1895', 6.18, 5.18, 0.14, 0.019, 0.02, C.cream);
    for (const s of [0.3, 4.2, 7.36, 11.08, 13.5]) anchor(t, F, s, 9.35, 0.75); for (const s of [2.62, 7.5, 13.5]) anchor(t, F, s, 4.1, 0.55);
    // the bracketed string course and the gutters between the gables
    longBand(t, F, 4.35, F.len, 11.38, 11.62, 0.32, C.white); for (let k = 0; k < 8; k++) { const s = 4.75 + k * 1.2; slab(t, F.f, s, 10.75, 0.22, 0.63, 0.2, C.yellow, 0); slab(t, F.f, s, 11.0, 0.28, 0.38, 0.27, C.school, 0); }
    longBand(t, F, 4.35, F.len, 10.45, 10.55, 0.08, C.yellow);
    side.forEach((s, i) => {
      const h = tw[i] / 2 + 0.18, top = 14.35, up = h * 1.2;
      slab(t, F.f, s, 13.85, h * 2, top - 13.85, 1.6, C.school, -1.6); poly(t, F.f, s, top, [[-h, 0], [h, 0], [0, up]], 2.4, C.white, -2.3);
      for (let k = -3; k <= 3; k++) slab(t, F.f, s + k * 0.2, top + 0.05, 0.03, up * (1 - Math.abs(k) * 0.2 / h) - 0.16, 0.04, C.frame, 0.1);
      for (const sg of [-1, 1]) { ribbon(t, F, [[s + sg * (h + 0.26), top - 0.2], [s, top + up + 0.22]], 0.16, 2.7, C.slate, -2.3); ribbon(t, F, [[s + sg * (h + 0.24), top - 0.32], [s, top + up + 0.08]], 0.15, 0.12, C.white, 0.32); slab(t, F.f, s + sg * (h - 0.07), 13.1, 0.14, 1.0, 0.26, C.white, 0); }
      longBand(t, F, s - h, s + h, top - 0.1, top + 0.02, 0.18, C.yellow);
    });
    for (const [x0, x1] of [[4.4, 4.78], [7.18, 8.0], [10.46, 11.22], [13.5, F.len]]) longBand(t, F, x0, x1, 13.45, 13.8, 0.36, C.white);
    // the big gable with the arched head of its window
    poly(t, F.f, 0, 13.6, [[0.02, 0], [4.4, 0], [4.4, 1.95], [3.9, 1.95], [2.9, 3.75], [1.6, 3.75], [0.6, 1.95], [0.02, 1.95]], 0.4, C.school, -0.36);
    const half = Array.from({length: 11}, (_, k): [number, number] => [1.27 * Math.cos(Math.PI * k / 10), 0.95 * Math.sin(Math.PI * k / 10)]);
    poly(t, F.f, big, 13.72, half, 0.05, C.dark, 0.05); archBand(t, F, big, 13.72, 2.62, 0.98, C.white, 0.14, 0.1, 0.05); archBand(t, F, big, 13.76, 2.95, 1.15, C.yellow, 0.2, 0.1, 0.03); archBand(t, F, big, 13.76, 3.35, 1.36, C.school, 0.2, 0.08, 0.05);
    for (const sg of [-1, 1]) { slab(t, F.f, big + sg * 0.52, 13.72, 0.11, 0.88, 0.09, C.white, 0.06); slab(t, F.f, big + sg * 0.52, 14.8, 0.13, 0.75, 0.2, C.white, 0); slab(t, F.f, big + sg * 1.5, 13.5, 0.28, 0.2, 0.16, C.white, 0); }
    slab(t, F.f, big, 13.62, 2.6, 0.1, 0.07, C.white, 0.06); slab(t, F.f, big, 17.35, 1.45, 0.12, 0.5, C.white, -0.4); for (const s of [0.32, 4.14]) slab(t, F.f, s, 15.55, 0.56, 0.1, 0.5, C.white, -0.4);
  });

  // ---- 128-130: keystones and the broken entablature
  const H128 = q.house(rings[0], 35.31, 42.52), b128 = [1.75, 3.85, 5.95], w128 = 1.38, r128 = [pair(5.1, 7.0), pair(7.95, 9.85)], mid = 3.88;
  const f128 = front('w223', H128.L, [[4.82, C.wine], [99, C.b128]], [...cells(b128, w128, r128, SASH(2, 2)), at(0.85, 0.72, [0.15, 2.25], windowKinds(C.wine, C.dark).DOOR(2.0)), at(2.3, 0.72, [0.15, 2.25], windowKinds(C.wine, C.dark).DOOR(2.0)), shop(2.95, 5.55, 0.12, 2.32, [3.98, 4.52]), at(6.45, 0.76, [0.15, 2.25], windowKinds(C.wine, C.dark).DOOR(2.0))], (t, F) => {
    shopFrame(t, F, [3.95, 4.55, 4.8], [[0.2, 0.34], [1.55, 0.3], [2.8, 0.16], [5.75, 0.2], [F.len - 0.14, 0.24]], {pier: C.wine, fascia: C.wine, cornice: C.wine}, {proj: 0.32});
    for (const s of [0.65, 1.1, 2.0, 2.45, 3.2, 3.8, 4.4, 5.0, 6.15, 6.65]) slab(t, F.f, s, 2.55, 0.34, 1.3, 0.05, C.dark, 0); longBand(t, F, 0, F.len, 2.36, 2.48, 0.12, C.wine);
    for (const s of b128) for (const [y0, y1] of r128) { fan(t, F, s, y1, w128, C.b128, 0.3); slab(t, F.f, s, y0 - 0.1, w128 + 0.12, 0.1, 0.11, C.white, 0); slab(t, F.f, s, y1 + 0.08, 0.22, 0.5, 0.12, C.white, 0); slab(t, F.f, s, y1 + 0.44, 0.3, 0.16, 0.16, C.white, 0); }
    for (const [x0, x1] of [[0, mid - 0.95], [mid + 0.95, F.len]] as const) entablature(t, F, [10.95, 11.5, 12.45], C.cream, {proj: 0.75, t0: x0, t1: x1});
    dormer(t, F, mid, 11.05, 1.7, 1.35, {...TRIM, trim: C.cream}, {flat: true, lights: 2, out: 0.06, deep: 2}); slab(t, F.f, mid, 12.5, 1.8, 0.75, 0.35, C.cream, -0.27); drawHoistBeam(t, F, mid, 12.85, {c: C.cream, reach: 1.4, out: 0.1});
  });
  const LS = line([-8.2, 14.3], [0.5, 4.8]);
  const f128s = front('s133', LS, [[99, C.hard]], [], (t, F) => { for (const y of [4.6, 8.3]) for (const s of [2.4, 5.6, 9.2]) slab(t, F.f, s, y, 0.05, 0.75, 0.05, C.iron, 0); longBand(t, F, 0, F.len, 12.15, 12.4, 0.18, C.cream); });

  raiseRow(b, raw, q, rings, {
    0: {depth: 12.5, eaves: 12.5, ridge: 14.6, run: 4, rear: 12.4}, 1: {depth: 14, eaves: 13.85, ridge: 16.6, run: 6, rear: 12}, 2: {depth: 13, eaves: 10.25, ridge: 12.9, across: true, acrossOnFront: true, rear: 8.5},
    3: {depth: 11, eaves: 12.7, ridge: 13.4, run: 3, rear: 10}, 4: {depth: 11, eaves: 13.85, ridge: 15.8, run: 5, rear: 11}, 5: {depth: 13, eaves: 12.95, ridge: 14.0, across: true, acrossOnFront: true, rear: 9},
  }, {walls: [C.b128, C.school, C.b138, C.b144, C.b146, C.b142], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.iron, C.iron, C.iron, C.wine, C.wine]}, [f146, f144, f142, f138, f132, f128, f128s], [L0, LS]);
}
