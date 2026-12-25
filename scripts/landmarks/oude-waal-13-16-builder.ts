import type {BuildingTools} from './cultural-builders';
import {disc, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {front, pair, windowKinds} from './canal-monument-row-kit';
import {bellGable, gableSeat, type V2} from './canal-gables';
import {archBand, at, dormer, entablature, fan, ironRail, joinRow, quayRow, raiseRow, ribbon, stoop, surround, urn, wallAnchors, type RowSource} from './quay-row-kit';
import source from './oude-waal-13-16-footprints.json';

/**
 * Oude Waal 13-16 (monument ensemble Oude Waal / Waalseilandsgracht, 2026-12-23): four houses beyond the alley, 18.3 m of front.
 * Measured on rectified municipal panoramas, one for every 5 m (b_20250108_1349_Track12, January 2025, 3.5 m off). From the left:
 *  - 16: low brown house with a white carved bell gable, stone vases on its shoulders, a cream wooden front with a stoop and two lanterns;
 *  - 15: brown bell gable with two oval stone portraits and a cream shop front with a pair of doors;
 *  - 14: black painted brick, wide windows, black garage doors under small panes; 13: near-black bell gable over dark green workshop doors.
 * The portraits are plain ovals in relief, the climber on 16's corner is left off; rear walls are inferred.
 */
const C = {dark: 'dark', b16: 'bronze', b15: 'brick', b14: 'greyBrick', b13: 'pink', cream: 'ochre', leaf: 'green', white: 'stone', hard: 'concrete', frame: 'frame', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD, SHOP: SHOPD} = windowKinds(C.dark, C.dark);

export function buildOudeWaal1316(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [25.335, 17.736], [-8.774, -13.953]), {L0, P} = q, X = [28.24, 33.07, 37.56, 42.08, 46.56];
  const rings = ([[[28.24, 0.05], [33.07, 0.05], [32.92, -12.86], [28.1, -12.84]], [[33.07, 0.05], [37.56, 0.05], [37.41, -13.0], [32.92, -12.86]], [[37.56, 0.05], [42.08, 0.05], [41.93, -9.54], [37.45, -9.51]], [[42.08, 0.03], [46.56, 0.03], [46.4, -14.86], [41.86, -14.83]]] as V2[][]).map(r => r.map(([s, d]) => P(s, d)));
  joinRow(q, rings, rings.map((_, i) => i));
  const house = (i: number) => q.house(rings[i], X[i], X[i + 1]);
  const lantern = (t: BuildingTools, F: FR, s: number, y: number) => { slab(t, F.f, s, y - 0.3, 0.05, 0.3, 0.05, C.iron, 0); slab(t, F.f, s, y - 0.06, 0.05, 0.05, 0.32, C.iron, 0); poly(t, F.f, s, y, [[-0.08, 0], [0.08, 0], [0.13, 0.34], [-0.13, 0.34]], 0.22, C.iron, 0.18); poly(t, F.f, s, y + 0.34, [[-0.16, 0], [0.16, 0], [0, 0.16]], 0.26, C.iron, 0.16); };

  // ---- 16
  const H16 = house(0), a16 = 2.4, b16 = [0.84, a16, 3.96], y16 = [pair(4.92, 6.84), pair(7.56, 8.88)];
  const f16 = front('ne43', H16.L, [[4.0, C.cream], [99, C.b16]], [...b16.flatMap(s => y16.map((y, k) => at(s, 0.96, y, SASHD(3, k ? 3 : 4)))), at(0.72, 0.88, [1.02, 2.86], DOORD(1.6)), at(0.72, 0.88, [3.0, 3.92], SASHD(1, 1)), at(2.42, 1.68, [1.56, 3.08], SASHD(4, 2)), at(2.42, 1.68, [3.18, 3.92], SASHD(2, 1)), at(4.18, 0.86, [1.02, 2.86], DOORD(1.6)), at(4.18, 0.86, [3.0, 3.92], SASHD(1, 1)), at(2.62, 1.3, [0.05, 0.62], SHOPD(2))], (t, F) => {
    for (const s of b16) for (const y of y16) { surround(t, F, s, 0.96, y, C.white); fan(t, F, s, y[1] + 0.12, 1.06, C.b16, 0.24); } entablature(t, F, [3.98, 4.1, 4.36], C.cream, {proj: 0.26, dentils: 0.14}); for (const [s, w] of [[0.14, 0.22], [1.36, 0.3], [3.5, 0.32], [4.72, 0.16]]) { slab(t, F.f, s, 0.9, w, 3.1, 0.1, C.cream, 0); slab(t, F.f, s, 3.76, w + 0.08, 0.16, 0.16, C.cream, 0); } slab(t, F.f, 2.42, 1.4, 1.76, 0.14, 0.18, C.cream, 0); slab(t, F.f, 2.42, 0.72, 1.7, 0.66, 0.06, C.cream, 0); for (const sg of [-1, 1]) slab(t, F.f, 2.42 + sg * 0.42, 0.84, 0.66, 0.4, 0.04, C.cream, 0.06); slab(t, F.f, 2.42, 3.1, 1.68, 0.08, 0.06, C.iron, 0);
    for (const s of [0.72, 4.18]) { slab(t, F.f, s, 2.88, 0.9, 0.11, 0.1, C.cream, 0); ribbon(t, F, Array.from({length: 13}, (_, k): V2 => [s + 0.3 * Math.cos(k * Math.PI / 6), 3.46 + 0.3 * Math.sin(k * Math.PI / 6)]), 0.045, 0.03, C.iron, -0.03); stoop(t, F, s, 0.92, 1.0, 0, {stone: C.hard, rail: C.iron}, 0.6); } for (const s of [1.36, 3.5]) lantern(t, F, s, 3.3); poly(t, F.f, a16, 4.4, [[-0.86, 0], [0.86, 0], [0.8, 0.16], [0.56, 0.4], [-0.56, 0.4], [-0.8, 0.16]], 0.1, C.white, 0);
    bellGable(t, F.f, {axis: a16, x0: 0.03, x1: F.len - 0.03, shoulderY: 9.62, neckHalf: 0.82, clawTopY: 11.2, corniceHalf: 1.06, corniceY: 11.78, corniceH: 0.22, apexY: 12.62, crown: 'segment', thick: 0.42}, {brick: C.b16, stone: C.white, frame: C.frame, footY: 9.36, feet: {kind: 'carved', w: 0.66, h: 0.44}, band: 0.24, shell: true, crest: {kind: 'palmette', h: 0.5}, lights: [{s: a16, w: 0.88, y: [9.64, 10.62], head: 'flat', cols: 2, rows: 1, frame: C.dark, ring: {w: 0.07, c: C.white}}]});
    for (const s of [0.42, F.len - 0.42]) { slab(t, F.f, s, 10.06, 0.34, 0.12, 0.34, C.white, -0.18); slab(t, F.f, s, 10.18, 0.24, 0.42, 0.24, C.hard, -0.13); slab(t, F.f, s, 10.6, 0.34, 0.1, 0.34, C.hard, -0.18); } drawHoistBeam(t, F, a16, 11.36, {c: C.white, reach: 1.2, out: 0.1});
  });

  // ---- 15
  const H15 = house(1), a15 = 2.1, b15: [number, number][] = [[0.76, 0.84], [a15, 1.1], [3.5, 0.84]], y15 = [pair(4.76, 6.4), pair(7.24, 8.5)];
  const f15 = front('ne43', H15.L, [[3.98, C.cream], [99, C.b15]], [...b15.flatMap(([s, w]) => y15.map(y => at(s, w, y, SASHD(2, 3)))), at(a15, 1.08, [9.3, 10.84], SASHD(1, 1)), at(0.72, 0.62, [0.8, 2.84], DOORD(1.7)), at(1.52, 0.62, [0.8, 2.84], DOORD(1.7)), at(0.72, 0.62, [2.96, 3.66], SASHD(1, 1)), at(1.52, 0.62, [2.96, 3.66], SASHD(1, 1)), at(2.58, 0.9, [1.42, 3.66], SASHD(1, 2)), at(3.66, 0.9, [1.42, 3.66], SASHD(1, 2)), at(3.0, 1.0, [0.05, 0.5], SASHD(2, 1))], (t, F) => {
    for (const [s, w] of b15) for (const y of y15) { surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.1, C.b15, 0.24); } surround(t, F, a15, 1.08, [9.3, 10.84], C.white); for (let k = 0; k < 9; k++) slab(t, F.f, a15, 9.4 + k * 0.1, 0.94, 0.035, 0.04, C.hard, -0.06);
    for (const s of [0.74, F.len - 1.02]) { const oval = (rx: number, ry: number): V2[] => Array.from({length: 14}, (_, k): V2 => [rx * Math.cos(k * Math.PI / 7), ry * Math.sin(k * Math.PI / 7)]); poly(t, F.f, s, 10.24, oval(0.33, 0.48), 0.07, C.white, 0); poly(t, F.f, s, 10.24, oval(0.25, 0.39), 0.05, C.cream, 0.07); poly(t, F.f, s, 10.02, [[-0.15, 0], [0.15, 0], [0.09, 0.16], [0.1, 0.34], [0, 0.44], [-0.1, 0.34], [-0.09, 0.16]], 0.05, C.white, 0.12); }
    for (const [s, w] of [[0.2, 0.3], [1.12, 0.12], [1.98, 0.24], [3.12, 0.14], [4.32, 0.3]]) slab(t, F.f, s, 0.6, w, 3.2, 0.1, C.cream, 0); entablature(t, F, [3.74, 3.9, 4.16], C.cream, {proj: 0.24}); slab(t, F.f, 3.12, 1.26, 2.1, 0.14, 0.18, C.cream, 0); slab(t, F.f, 3.12, 0.62, 2.1, 0.62, 0.05, C.cream, 0); for (const s of [0.72, 1.52]) slab(t, F.f, s, 2.85, 0.64, 0.1, 0.08, C.cream, 0);
    bellGable(t, F.f, {axis: a15, x0: 0.03, x1: F.len - 0.03, shoulderY: 11.46, neckHalf: 0.74, clawTopY: 12.8, corniceHalf: 0.92, corniceY: 13.26, corniceH: 0.12, apexY: 13.9, crown: 'segment', thick: 0.42}, {brick: C.b15, stone: C.hard, frame: C.frame, footY: 11.0, feet: {kind: 'scroll', r: 0.2}, band: 0.1, lights: [{s: a15 - 0.02, w: 0.72, y: [11.4, 12.42], head: 'flat', cols: 1, rows: 2, frame: C.dark, ring: {w: 0.07, c: C.white}}]});
    drawHoistBeam(t, F, a15, 12.9, {c: C.iron, reach: 1.3, out: 0.08}); wallAnchors(t, F, [[0.16, 6.7], [1.42, 6.7], [2.86, 6.7], [F.len - 0.2, 6.7], [0.16, 8.76], [F.len - 0.2, 8.76]], C.iron, 0.44); stoop(t, F, 1.12, 0.7, 1.7, 0, {stone: C.hard});
  });

  // ---- 14
  const H14 = house(2), b14 = [1.16, 3.36], y14 = [pair(4.2, 6.3), pair(7.2, 9.0)];
  const f14 = front('ne43', H14.L, [[99, C.b14]], [...b14.flatMap(s => y14.map(y => at(s, 1.36, y, SASH(2, 2)))), at(0.8, 0.58, [10.1, 11.5], SASH(1, 2)), at(2.26, 1.12, [10.06, 11.5], SASH(2, 2)), at(3.76, 0.6, [10.04, 11.46], SASH(1, 2)), at(0.74, 0.66, [0.16, 2.48], DOORD(1.6)), at(2.7, 2.86, [0.16, 2.48], SHOPD(4)), at(0.74, 0.7, [2.62, 3.06], SASH(3, 1)), at(2.7, 2.86, [2.62, 3.06], SASH(8, 1))], (t, F) => {
    for (const s of b14) for (const y of y14) { surround(t, F, s, 1.36, y, C.white); fan(t, F, s, y[1] + 0.12, 1.48, C.b14, 0.22); } for (const [s, w] of [[0.8, 0.58], [2.26, 1.12], [3.76, 0.6]]) surround(t, F, s, w, [10.08, 11.5], C.white); for (const s of [0.34, 1.16, 4.2]) slab(t, F.f, s, 0.12, 0.1, 2.98, 0.07, C.cream, 0); longBand(t, F, 0.3, 4.25, 2.5, 2.6, 0.06, C.cream);
    // black boarded garage doors with small panes
    for (let k = 0; k < 4; k++) { const s = 1.63 + k * 0.71; slab(t, F.f, s, 0.22, 0.6, 0.72, 0.05, C.leaf, -0.14); for (const x of [-0.09, 0.09]) slab(t, F.f, s + x, 0.94, 0.03, 1.36, 0.04, C.cream, -0.14); } entablature(t, F, [3.2, 3.38, 3.62], C.cream, {proj: 0.26}); wallAnchors(t, F, [[0.18, 9.2], [F.len - 0.18, 9.2]], C.iron, 0.4);
    entablature(t, F, [11.96, 12.34, 12.72], C.white, {proj: 0.42}); dormer(t, F, 2.36, 12.7, 1.0, 0.72, {trim: C.white, frame: C.frame, dark: C.dark}, {out: 0.02, deep: 1.4}); drawHoistBeam(t, F, 2.36, 13.46, {c: C.iron, reach: 1.1, out: 0.02});
  });

  // ---- 13
  const H13 = house(3), a13 = 2.24, b13 = [0.84, a13, 3.62], y13 = [pair(5.06, 7.0), pair(7.9, 9.7), pair(10.44, 11.86)];
  const f13 = front('ne43', H13.L, [[99, C.b13]], [...b13.flatMap(s => y13.map(y => at(s, 0.94, y, SASH(2, 3)))), at(1.52, 2.16, [0.16, 3.1], SHOPD(2, [0.9])), ...[0.76, 1.28, 1.78, 2.3].map(s => at(s, 0.46, [3.42, 4.1], SASH(1, 1))), at(3.68, 0.7, [0.16, 3.1], DOORD(2.6)), at(3.68, 0.72, [3.42, 4.1], SASH(1, 1))], (t, F) => {
    for (const s of b13) for (const y of y13) { surround(t, F, s, 0.94, y, C.white); fan(t, F, s, y[1] + 0.12, 1.04, C.b13, 0.24); } longBand(t, F, 0.05, F.len - 0.05, 4.3, 4.56, 0.14, C.cream); longBand(t, F, 0.44, 2.62, 3.2, 3.34, 0.1, C.cream); longBand(t, F, 0.44, 2.62, 4.14, 4.28, 0.1, C.cream); for (const s of [0.46, 2.6, 3.28, 4.08]) slab(t, F.f, s, 0.14, 0.09, 4.1, 0.07, C.cream, 0); for (const s of [1.02, 1.53, 2.04]) slab(t, F.f, s, 3.36, 0.07, 0.78, 0.1, C.cream, 0); for (const s of [0.76, 1.28, 1.78, 2.3]) archBand(t, F, s, 3.98, 0.4, 0.1, C.cream, 0.05, 0.05); slab(t, F.f, 3.68, 3.2, 0.72, 0.12, 0.1, C.cream, 0);
    for (let k = 0; k < 3; k++) slab(t, F.f, 0.82 + k * 0.7, 0.22, 0.58, 0.66, 0.05, C.leaf, -0.14); lantern(t, F, 2.94, 3.9);
    bellGable(t, F.f, {axis: a13, x0: 0.03, x1: F.len - 0.03, shoulderY: 13.1, neckHalf: 0.8, clawTopY: 14.3, corniceHalf: 0.98, corniceY: 14.74, corniceH: 0.12, apexY: 15.36, crown: 'segment', thick: 0.42}, {brick: C.b13, stone: C.hard, frame: C.frame, footY: 12.4, feet: {kind: 'scroll', r: 0.2}, band: 0.1, lights: [{s: a13, w: 0.72, y: [12.7, 13.8], head: 'flat', cols: 1, rows: 1, frame: C.frame, ring: {w: 0.07, c: C.white}}]});
    drawHoistBeam(t, F, a13 + 0.04, 14.3, {c: C.iron, reach: 1.3, out: 0.08}); wallAnchors(t, F, [[1.54, 13.0], [2.96, 13.0], [0.5, 12.6], [F.len - 0.5, 12.6]].map(([s, y]): [number, number] => [s, y - 0.7]), C.iron, 0.4); disc(t, F.f, a13, 14.96, 0.05, 0.08, C.iron, 0.05); urn(t, F, 0.3, 0.02, 0.5, 0.16, C.hard, 0.3);
  });

  const seat = (i: number, y: number) => ({across: true, acrossOnFront: true, steps: [gableSeat(P(X[i], 0), P(X[i + 1], 0), y)]});
  raiseRow(b, raw, q, rings, {
    0: {depth: 12.8, eaves: 9.5, ridge: 11.2, ...seat(0, 9.4)}, 1: {depth: 12.9, eaves: 11.1, ridge: 12.7, ...seat(1, 11.04)}, 2: {depth: 9.5, eaves: 12.6, ridge: 13.6, run: 2.8}, 3: {depth: 11, eaves: 12.5, ridge: 14.2, rear: 9, ...seat(3, 12.44)},
  }, {walls: [C.b16, C.b15, C.b14, C.b13], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.leaf, C.leaf, C.leaf, C.leaf]}, [f16, f15, f14, f13], [L0]);
}
