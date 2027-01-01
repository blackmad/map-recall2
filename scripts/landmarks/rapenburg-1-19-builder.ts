import type {BuildingTools} from './cultural-builders';
import {disc, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {front, line, pair, windowKinds} from './canal-monument-row-kit';
import {bellGable, gableFace, gableSeat, type V2} from './canal-gables';
import {archBand, at, entablature, fan, joinRow, quayRow, raiseRow, stoop, surround, wallAnchors, type RowSource} from './quay-row-kit';
import source from './rapenburg-1-19-footprints.json';

/**
 * Rapenburg 1-19 (monument ensemble Rapenburg, 2026-12-23): 36 m of the odd side up to the Peperstraat, and that street's own side of 15-19.
 * Measured on rectified municipal panoramas, one for every 5 m (b_20250108_1041_Track13 and _Track14, January 2025). From the left:
 *  - 1-3 (1896): four floors of brown brick with French windows in the middle, a cream shop front; a narrow low part with its own cornice;
 *  - 5 and 7: two brown bell gables with a white rim and carved shoulders over black workshop doors;
 *  - 13 (1614): step gable with stone bands, an arched hoist door with shutters, a carved ship, an old cream wooden front on a high stoop;
 *  - 15-19 (1981): brown brick with cream window boxes over two and three floors, round the corner into the Peperstraat.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {h1: 'bronze', h5: 'pink', h13: 'red', h15: 'brick', cream: 'ochre', band: 'blue', leaf: 'green', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);

/** A cream window box of 1981: jambs and panels proud of the brick between the storeys' windows, which are cut into the wall. */
function windowBox(t: BuildingTools, F: FR, s0: number, s1: number, y0: number, y1: number, lights: [number, number][], jamb = 0.18, d = 0.16) {
  for (const s of [s0 + jamb / 2, s1 - jamb / 2]) slab(t, F.f, s, y0, jamb, y1 - y0, d, C.cream, 0);
  const cuts = [y0, ...lights.flat(), y1], w = s1 - s0 - 2 * jamb;
  for (let k = 0; k < cuts.length; k += 2) if (cuts[k + 1] - cuts[k] > 0.04) slab(t, F.f, (s0 + s1) / 2, cuts[k], w, cuts[k + 1] - cuts[k], d - 0.04, C.cream, 0);
}

export function buildRapenburg119(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-10.631, 6.007], [16.488, 29.713]), {L0, P} = q;
  const X = [0.03, 5.98, 7.38, 12.45, 16.6, 22.05, 30.95, 36.02];
  const rings = ([
    [[0.03, 0], [5.98, 0], [5.21, -12.09], [5.12, -17.93], [7.11, -17.96], [7.03, -23.29], [-0.31, -23.21]],
    [[7.38, 0], [12.45, 0], [12.2, -23.35], [7.03, -23.29], [7.11, -17.96], [7.2, -12.12]],
    [[16.6, 0], [22.05, 0], [21.9, -8.97], [21.8, -11.92], [16.44, -11.87]],
    [[22.05, 0], [30.95, 0], [31.06, -4.84], [29.24, -4.86], [29.28, -7.6], [27.09, -7.63], [27.11, -8.9], [21.9, -8.97]],
    [[5.98, 0], [7.38, 0], [7.2, -12.12], [5.21, -12.09]],
    [[12.45, 0], [16.6, 0], [16.44, -11.87], [14.78, -11.85], [14.67, -19.18], [15.1, -20.3], [15.09, -23.38], [12.2, -23.35]],
    [[30.95, 0], [36.02, 0], [36.293, -9.84], [31.13, -9.96], [31.06, -4.84]],
    [[36.293, -9.84], [36.5, -17.29], [27.44, -17.41], [27.37, -12.62], [27.12, -10.01], [31.13, -9.96]],
  ] as V2[][]).map(r => r.map(([s, d]) => P(s, d))); joinRow(q, rings, [0, 4, 1, 5, 2, 3, 6]);
  const house = (i: number, k: number) => q.house(rings[i], X[k], X[k + 1]);
  const heads = (t: BuildingTools, F: FR, ss: number[], w: number, ys: [number, number][], c: Col) => { for (const s of ss) for (const y of ys) { surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.1, c, 0.22); } };

  // ---- 1-3
  const H1 = house(0, 0), y1 = [pair(4.72, 6.6), pair(7.96, 9.76), pair(10.66, 12.5), pair(13.95, 15.4)];
  const f1 = front('sw218', H1.L, [[3.9, C.h1], [99, C.h1]], [...[1.08, 4.8].flatMap(s => y1.map(y => at(s, 0.68, y, SASHD(1, 2)))), ...y1.map((y, k) => at(2.96, 1.36, k === 2 ? [10.12, 12.16] : y, SASHD(2, k === 1 || k === 0 ? 1 : 2))), ...[0.72, 5.22].map(s => at(s, 0.84, [0.1, 3.72], DOORD(2.86))), at(2.94, 2.24, [0.16, 2.86], SASHD(4, 2)), at(2.94, 2.24, [3.04, 3.72], SASHD(3, 1))], (t, F) => {
    heads(t, F, [1.08, 4.8], 0.68, y1, C.h1); heads(t, F, [2.96], 1.36, [y1[0], y1[1], [10.12, 12.16], y1[3]], C.h1); for (let k = 0; k < 11; k++) slab(t, F.f, 2.38 + k * 0.116, 10.16, 0.03, 0.86, 0.04, C.white, 0.12); slab(t, F.f, 2.96, 11.02, 1.36, 0.06, 0.08, C.white, 0.1); slab(t, F.f, 2.96, 9.9, 1.66, 0.1, 0.2, C.white, 0);
    // the shop front: panelled piers, a cornice over the middle, a white head over either door
    for (const s of [1.5, 4.4]) { slab(t, F.f, s, 0.02, 0.4, 4.0, 0.14, C.cream, 0); slab(t, F.f, s, 0.3, 0.22, 3.3, 0.05, C.white, 0.14); slab(t, F.f, s, 0.02, 0.46, 0.3, 0.2, C.cream, 0); } slab(t, F.f, 2.95, 3.76, 3.3, 0.3, 0.12, C.cream, 0); slab(t, F.f, 2.95, 4.06, 3.4, 0.16, 0.24, C.cream, 0); slab(t, F.f, 2.95, 4.22, 3.5, 0.14, 0.42, C.cream, 0); slab(t, F.f, 2.94, 2.88, 2.3, 0.14, 0.08, C.cream, 0);
    for (const s of [0.72, 5.22]) { slab(t, F.f, s, 3.76, 1.04, 0.14, 0.1, C.cream, 0); fan(t, F, s, 3.98, 1.0, C.h1, 0.2); slab(t, F.f, s, 2.84, 0.86, 0.1, 0.06, C.cream, 0); } slab(t, F.f, 0.16, 0.1, 0.09, 16, 0.09, C.white, 0);
    wallAnchors(t, F, [0.36, 1.94, 4.02, 5.6].flatMap((s): [number, number][] => [[s, 6.72], [s, 9.8], [s, 12.6]]), C.iron, 0.7);
    entablature(t, F, [15.9, 16.6, 17.3], C.white, {proj: 0.5, dentils: 0.3});
  });

  // ---- the narrow part of 3
  const H3 = house(4, 1);
  const f3 = front('sw218', H3.L, [[99, C.h1]], [...([[2.94, 4.52], [5.14, 6.78], [7.42, 8.98]] as V2[]).map(y => at(0.62, 0.8, y, SASHD(2, 3))), at(0.6, 0.86, [0.1, 2.0], DOORD(1.9))], (t, F) => {
    heads(t, F, [0.62], 0.8, [[2.94, 4.52], [5.14, 6.78], [7.42, 8.98]], C.h1); fan(t, F, 0.6, 2.1, 1.0, C.h1, 0.2); entablature(t, F, [9.46, 9.86, 10.3], C.cream, {proj: 0.36});
  });

  // ---- 5 and 7: a pair of bell gables
  const y5 = [pair(4.06, 5.82), pair(7.16, 8.92)];
  const gable = (t: BuildingTools, F: FR, a: number, nh: number, ch: number, foot: number, lw: number) => {
    bellGable(t, F.f, {axis: a, x0: 0.03, x1: F.len - 0.03, shoulderY: 10.56, neckHalf: nh, clawTopY: 12.62, corniceHalf: ch, corniceY: 12.96, corniceH: 0.16, apexY: 13.84, crown: 'segment', thick: 0.42}, {brick: C.h5, stone: C.white, frame: C.frame, footY: 10.0, feet: {kind: 'carved', w: foot, h: foot * 0.62}, band: 0.13, lights: [{s: a, w: lw, y: [10.3, 11.72], head: 'flat', cols: 2, rows: 2, frame: C.frame, ring: {w: 0.09, c: C.white}}]});
    drawHoistBeam(t, F, a, 12.9, {c: C.white, reach: 1.2, out: 0.06}); slab(t, F.f, a, 12.1, 0.3, 1.6, 0.16, C.cream, 0.05);
  };
  const fascia = (t: BuildingTools, F: FR) => { slab(t, F.f, F.len / 2, 2.96, F.len - 0.02, 0.3, 0.1, C.white, 0); slab(t, F.f, F.len / 2, 3.26, F.len - 0.02, 0.1, 0.22, C.white, 0); slab(t, F.f, F.len / 2, 3.36, F.len - 0.02, 0.08, 0.34, C.white, 0); };
  const H5 = house(1, 2), b5 = [0.9, 2.46, 4.04];
  const f5 = front('sw218', H5.L, [[99, C.h5]], [...b5.flatMap((s, k) => y5.map((y, f) => at(s, k === 2 && !f ? 0.86 : 1.12, y, SASHD(3, 3)))), at(1.88, 2.86, [0.1, 2.02], SASHD(2, 1)), at(1.88, 2.86, [2.12, 2.84], SASHD(6, 1)), at(4.28, 0.94, [0.1, 2.84], DOORD(1.9))], (t, F) => {
    heads(t, F, b5, 1.12, [y5[1]], C.h5); heads(t, F, b5.slice(0, 2), 1.12, [y5[0]], C.h5); heads(t, F, [b5[2]], 0.86, [y5[0]], C.h5); fascia(t, F); for (const s of [0.38, 3.38, 3.74, 4.82]) slab(t, F.f, s, 0.1, 0.12, 2.84, 0.08, C.cream, 0); for (const s of [1.17, 2.59]) { slab(t, F.f, s, 0.14, 1.34, 1.84, 0.05, C.leaf, -0.14); slab(t, F.f, s, 0.3, 1.06, 0.6, 0.03, C.leaf, -0.09); }
    slab(t, F.f, F.len - 0.04, 0.1, 0.08, 9.9, 0.09, C.hard, 0); gable(t, F, 2.46, 0.92, 1.08, 1.02, 1.14);
  });
  const H7 = house(5, 3), b7 = [1.09, 2.98];
  const f7 = front('sw218', H7.L, [[99, C.h5]], [...b7.flatMap(s => y5.map(y => at(s, 1.4, y, SASHD(4, 3)))), at(1.06, 1.36, [0.1, 2.84], DOORD(2.02)), at(3.04, 1.36, [0.1, 2.84], DOORD(2.02))], (t, F) => {
    heads(t, F, b7, 1.4, y5, C.h5); fascia(t, F); for (const s of [0.28, 1.84, 2.26, 3.82]) slab(t, F.f, s, 0.1, 0.12, 2.84, 0.08, C.cream, 0); gable(t, F, 1.86, 0.78, 0.96, 0.56, 1.14); wallAnchors(t, F, [[3.96, 6.2]], C.iron, 0.4);
  });

  // ---- 13: the step gable of 1614
  const H13 = house(2, 4), a13 = 2.68, l13 = H13.len, w13: V2 = [5.68, 7.64];
  const f13 = front('sw218', H13.L, [[1.72, C.h13], [4.9, C.h13], [99, C.h13]], [...[0.88, 1.9].map(s => at(s, 0.86, [1.94, 4.46], SASHD(3, 5))), at(3.42, 0.8, [1.16, 4.46], DOORD(2.1)), at(4.56, 0.76, [1.94, 4.46], SASHD(3, 5)), at(1.46, 1.26, w13, SASHD(4, 4)), at(3.88, 1.26, w13, SASHD(4, 4)),
    at(a13, 1.0, [8.2, 9.92], SASHD(2, 1), {head: {spring: 9.44, seg: 5}}), at(1.52, 0.6, [8.94, 9.94], SASHD(2, 3)), at(3.86, 0.6, [8.94, 9.94], SASHD(2, 3)), at(1.4, 1.3, [0.24, 0.98], SASHD(1, 1))], (t, F) => {
    // the wooden front: posts, sills, a fascia with its moulding
    for (const s of [0.34, 1.39, 2.42, 2.9, 3.96, 4.09, 5.03]) slab(t, F.f, s, s > 2.8 && s < 4 ? 1.12 : 1.8, 0.12, s > 2.8 && s < 4 ? 3.42 : 2.74, 0.1, C.cream, 0); for (const [s, w] of [[1.39, 2.2], [4.56, 1.06]]) slab(t, F.f, s, 1.78, w, 0.13, 0.14, C.cream, 0); slab(t, F.f, l13 / 2, 4.54, l13 - 0.02, 0.24, 0.12, C.cream, 0); slab(t, F.f, l13 / 2, 4.78, l13 - 0.02, 0.12, 0.3, C.cream, 0); slab(t, F.f, 3.43, 3.24, 0.9, 0.16, 0.1, C.cream, 0); disc(t, F.f, 3.42, 3.98, 0.26, 0.04, C.white, -0.1); disc(t, F.f, 3.42, 3.98, 0.19, 0.05, C.dark, -0.1);
    slab(t, F.f, 1.4, 1.06, 2.1, 0.14, 0.7, C.white, 0); stoop(t, F, 3.42, 1.06, 1.3, 0, {stone: C.hard}, 0.7);
    // the ship on its stone
    slab(t, F.f, 2.66, 5.0, 0.84, 0.62, 0.06, C.band, 0); poly(t, F.f, 2.66, 5.1, [[-0.26, 0.1], [-0.2, 0], [0.22, 0], [0.32, 0.12]], 0.05, C.cream, 0.06); for (const x of [-0.16, 0.02, 0.18]) poly(t, F.f, 2.66 + x, 5.24, [[-0.07, 0], [0.08, 0], [0.05, 0.22], [-0.05, 0.2]], 0.05, C.cream, 0.06);
    for (const s of [1.46, 3.88]) { surround(t, F, s, 1.26, w13, C.cream); fan(t, F, s, 7.86, 1.44, C.h13, 0.2); }
    for (const y of [5.76, 6.84, 7.86]) for (const [s0, s1] of [[0, 0.62], [4.7, l13]]) longBand(t, F, s0, s1, y, y + 0.14, 0.05, C.band); for (const [s0, s1] of [[0, 1.1], [4.3, l13]]) longBand(t, F, s0, s1, 8.72, 8.86, 0.08, C.band); for (const y of [6.84]) longBand(t, F, 2.24, 3.1, y, y + 0.14, 0.05, C.band);
    // the hoist door between its shutters, three blind arches over it
    slab(t, F.f, a13, 8.04, 1.5, 0.12, 0.2, C.hard, 0); for (const sg of [-1, 1]) { slab(t, F.f, a13 + sg * 0.6, 8.18, 0.12, 1.8, 0.07, C.cream, 0); slab(t, F.f, a13 + sg * 0.76, 8.2, 0.06, 1.5, 0.52, C.leaf, 0.04); } for (const s of [1.52, 3.86]) surround(t, F, s, 0.6, [8.94, 9.94], C.cream); longBand(t, F, 1.0, 4.36, 10.06, 10.18, 0.09, C.band);
    for (const s of [1.52, a13, 3.86]) { archBand(t, F, s, 10.5, s === a13 ? 1.0 : 0.86, 0.36, C.h13, 0.16, 0.07, 0.05); } longBand(t, F, 0.9, 4.46, 11.02, 11.12, 0.1, C.band);
    // the steps, each under a stone cover
    const st: [number, number][] = [[2.62, 10.5], [2.16, 11.4], [1.72, 12.3], [1.28, 13.36], [0.86, 14.4], [0.44, 14.86]], y0 = [10.2, ...st.map(s => s[1])];
    const R = st.flatMap(([h, y], k): V2[] => [[a13 + h, y0[k]], [a13 + h, y]]).slice(1), Lf = R.map(([x, y]): V2 => [2 * a13 - x, y]).reverse();
    gableFace(t, F.f, [[a13 - 2.62, 10.2], [a13 + 2.62, 10.2], ...R, ...Lf], 0.42, C.h13, 0.05, [{s: a13, w: 0.8, y: [11.3, 12.6], head: 'flat', cols: 1, rows: 2, frame: C.frame, ring: {w: 0.08, c: C.cream}}], C.frame);
    st.forEach(([h, y], k) => { const inner = st[k + 1]?.[0] ?? 0; for (const sg of inner ? [-1, 1] : [1]) { slab(t, F.f, inner ? a13 + sg * (h + inner) / 2 : a13, y, inner ? h - inner + 0.1 : 2 * h + 0.12, 0.1, 0.56, C.band, -0.38); if (k && inner) slab(t, F.f, a13 + sg * (h - 0.16), y - 0.42, 0.28, 0.16, 0.06, C.band, 0.05); } });
    wallAnchors(t, F, [[0.55, 9.3], [4.84, 9.3], [2.62, 7.24], [1.36, 11.7], [4.0, 11.7], [5.2, 6.2]], C.iron, 0.6); drawHoistBeam(t, F, a13, 13.6, {c: C.cream, reach: 1.3, out: 0.06}); slab(t, F.f, a13, 12.86, 0.28, 1.2, 0.14, C.cream, 0.05);
  });

  // ---- 15-19: 1981, the lower part and the corner
  const lint = (t: BuildingTools, F: FR, s: number, w: number, y: number) => slab(t, F.f, s, y, w + 0.12, 0.17, 0.12, C.cream, 0);
  const plainWin = (t: BuildingTools, F: FR, s: number, w: number, y: V2) => { surround(t, F, s, w, y, C.cream); lint(t, F, s, w, y[1] + 0.1); };
  const H15 = house(3, 5), yA: V2 = [3.86, 5.24], yB: V2 = [6.6, 8.06];
  const f15 = front('sw218', H15.L, [[2.72, C.h15], [99, C.h15]], [...[yA, yB].flatMap(y => [at(1.0, 1.46, y, SASH(2, 1)), at(3.6, 0.62, y, SASH(1, 1)), at(6.02, 1.94, y, SASH(3, 1))]), at(8.04, 0.6, [3.8, 5.12], SASH(1, 1)), at(1.76, 2.9, [9.6, 10.56], SASH(4, 1)), at(5.7, 1.3, [9.28, 10.42], SASH(2, 1)), at(1.18, 0.86, [0.1, 2.34], DOOR(2.2)), at(3.58, 0.76, [1.9, 2.3], SASH(1, 1)), at(6.08, 0.86, [0.1, 2.34], DOOR(2.2)), at(8.08, 1.3, [0.3, 2.44], SASH(2, 1))], (t, F) => {
    for (const y of [yA, yB]) { plainWin(t, F, 1.0, 1.46, y); plainWin(t, F, 3.6, 0.62, y); } plainWin(t, F, 8.04, 0.6, [3.8, 5.12]);
    windowBox(t, F, 4.88, 7.2, 2.6, 8.44, [yA, yB]); slab(t, F.f, 1.0, 8.58, 1.6, 0.78, 0.1, C.cream, 0); for (const [s0, s1, y0, y1, w] of [[0.14, 3.38, 9.46, 11.1, [9.6, 10.56]], [4.9, 6.5, 9.14, 10.98, [9.28, 10.42]]] as [number, number, number, number, V2][]) windowBox(t, F, s0, s1, y0, y1, [w], 0.13, 0.12);
    longBand(t, F, 0.2, 4.9, 2.66, 2.84, 0.09, C.h15); slab(t, F.f, 2.0, 0.02, 0.2, 2.64, 0.1, C.h15, 0); longBand(t, F, 0, F.len, 11.12, 11.24, 0.12, C.cream); slab(t, F.f, 0.12, 0.1, 0.09, 11, 0.09, C.white, 0); for (const s of [0.68, 1.68, 5.58, 6.58]) slab(t, F.f, s, 0.1, 0.1, 2.3, 0.07, C.cream, 0); slab(t, F.f, 7.72, 0.3, 0.56, 1.42, 0.05, C.white, -0.1); slab(t, F.f, 8.08, 2.5, 1.5, 0.12, 0.1, C.cream, 0);
  });
  const H19 = house(6, 6), y19: V2[] = [[3.08, 5.24], [5.86, 8.06], [8.72, 10.86]];
  const f19 = front('sw218', H19.L, [[2.72, C.h15], [99, C.h15]], [...y19.map(y => at(1.32, 2.0, y, SASH(2, 2))), at(1.36, 1.0, [1.06, 2.38], SASH(1, 1)), at(3.44, 1.34, [0.92, 2.34], SASH(2, 1)), at(1.74, 3.0, [12.0, 12.84], SASH(4, 1))], (t, F) => {
    windowBox(t, F, 0.06, 2.62, 2.78, 11.24, y19, 0.2, 0.2); for (const y of y19) slab(t, F.f, 1.32, y[0] + 0.92, 2.0, 0.07, 0.06, C.cream, 0.02); windowBox(t, F, 0.08, 3.42, 11.82, 13.06, [[12.0, 12.84]], 0.16, 0.12);
    windowBox(t, F, 2.62, 4.3, 0.7, 2.76, [[0.92, 2.34]], 0.15, 0.18); slab(t, F.f, 4.66, 2.5, 0.72, 0.2, 0.14, C.cream, 0); slab(t, F.f, 4.62, 2.86, 0.56, 0.2, 0.05, C.leaf, 0); longBand(t, F, 3.5, F.len, 13.6, 13.72, 0.1, C.iron);
    // the bench under the sliding doors
    for (const y of [0.36, 0.48]) slab(t, F.f, 3.45, y, 1.3, 0.05, 0.4, C.h5, 0.1); for (const s of [2.95, 3.95]) slab(t, F.f, s, 0.02, 0.07, 0.34, 0.36, C.iron, 0.12);
  });

  // ---- the Peperstraat side
  const S1 = line(P(36.02, 0), P(36.293, -9.84)), S2 = line(P(36.293, -9.84), P(36.5, -17.29)), yS: V2[] = [[3.84, 5.38], [6.8, 8.36], [9.82, 11.36]], yR: V2[] = [[3.02, 5.3], [5.92, 8.24], [8.84, 11.2]];
  const f19s = front('se128', S1, [[2.72, C.h15], [99, C.h15]], [...yS.map(y => at(2.08, 1.66, y, SASH(2, 1))), ...yR.map(y => at(8.38, 2.1, y, SASH(2, 2))), at(6.14, 0.64, [3.72, 5.24], SASH(1, 1)), at(2.06, 0.56, [0.92, 2.42], SASH(1, 1)), at(0.44, 0.5, [0.92, 2.34], SASH(1, 1)), at(6.0, 1.5, [0.8, 2.36], SASH(3, 1)), at(8.9, 1.06, [0.86, 2.4], SASH(2, 1)), at(8.0, 2.7, [12.7, 13.42], SASH(4, 1))], (t, F) => {
    windowBox(t, F, 1.1, 3.06, 2.42, 11.9, yS, 0.14, 0.14); windowBox(t, F, 7.06, 9.7, 2.54, 11.66, yR, 0.2, 0.2); for (const y of yR) slab(t, F.f, 8.38, y[0] + 0.94, 2.1, 0.07, 0.06, C.cream, 0.02); windowBox(t, F, 6.5, 9.5, 12.56, 13.6, [[12.7, 13.42]], 0.13, 0.1);
    plainWin(t, F, 6.14, 0.64, [3.72, 5.24]); windowBox(t, F, 0.04, 0.84, 0.7, 2.76, [[0.92, 2.34]], 0.13, 0.12); windowBox(t, F, 5.0, 6.96, 0.6, 2.86, [[0.8, 2.36]], 0.2, 0.14); surround(t, F, 2.06, 0.56, [0.92, 2.42], C.cream); surround(t, F, 8.9, 1.06, [0.86, 2.4], C.cream); slab(t, F.f, 4.88, 2.9, 0.09, 10.7, 0.09, C.iron, 0); slab(t, F.f, 0.44, 2.86, 0.6, 0.2, 0.05, C.leaf, 0);
  });
  const f19r = front('se128', S2, [[2.5, C.h15], [99, C.h15]], [...([[3.7, 5.2], [6.58, 8.06]] as V2[]).map(y => at(1.0, 1.36, y, SASH(2, 1))), at(1.0, 1.4, [9.62, 10.76], SASH(2, 1)), ...([[3.8, 5.3], [6.72, 8.32]] as V2[]).flatMap(y => [at(3.34, 0.66, y, SASH(1, 1)), at(6.08, 1.4, y, SASH(2, 1))]), at(5.3, 2.9, [9.88, 11.0], SASH(4, 1)), at(1.0, 0.86, [0.1, 2.2], DOORD(2.1)), at(3.42, 0.66, [1.06, 2.54], SASH(1, 1)), at(6.1, 1.4, [0.86, 2.54], SASH(2, 1))], (t, F) => {
    for (const y of [[3.7, 5.2], [6.58, 8.06]] as V2[]) plainWin(t, F, 1.0, 1.36, y); for (const y of [[3.8, 5.3], [6.72, 8.32]] as V2[]) { plainWin(t, F, 3.34, 0.66, y); plainWin(t, F, 6.08, 1.4, y); } plainWin(t, F, 6.1, 1.4, [0.86, 2.54]); surround(t, F, 3.42, 0.66, [1.06, 2.54], C.cream);
    windowBox(t, F, 0.2, 1.8, 9.5, 11.24, [[9.62, 10.76]], 0.1, 0.12); windowBox(t, F, 3.74, 6.86, 9.74, 11.5, [[9.88, 11.0]], 0.11, 0.12); slab(t, F.f, 6.08, 8.8, 1.6, 0.78, 0.08, C.cream, 0); slab(t, F.f, 1.1, 2.54, 2.0, 0.28, 0.08, C.cream, 0); slab(t, F.f, 2.2, 0.1, 0.09, 11.3, 0.09, C.white, 0);
  });

  const seat = (k: number, y: number) => ({across: true, acrossOnFront: true, steps: [gableSeat(P(X[k], 0), P(X[k + 1], 0), y)]});
  raiseRow(b, raw, q, rings, {
    0: {depth: 23, eaves: 17.2, ridge: 17.3, run: 2}, 4: {depth: 12, eaves: 10.2, ridge: 10.4, run: 1}, 1: {depth: 12, eaves: 10.1, ridge: 13.0, rear: 8, ...seat(2, 10.0)}, 5: {depth: 11.8, eaves: 10.1, ridge: 13.0, rear: 8, ...seat(3, 10.0)}, 2: {depth: 11.8, eaves: 10.3, ridge: 12.8, ...seat(4, 10.2)},
    3: {depth: 8.9, eaves: 11.2, ridge: 11.25, run: 2}, 6: {depth: 9.9, eaves: 13.7, ridge: 13.75, run: 2}, 7: {street: {a: S2.A, n: S2.N}, depth: 9, eaves: 11.5, ridge: 11.55, run: 2},
  }, {walls: [C.h1, C.h5, C.h13, C.h15, C.h1, C.h5, C.h15, C.h15], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.leaf, C.leaf, C.leaf, C.leaf, C.leaf, C.cream, null, null, C.leaf], plainLeaves: true}, [f1, f3, f5, f7, f13, f15, f19, f19s, f19r], [L0, S1, S2]);
}
