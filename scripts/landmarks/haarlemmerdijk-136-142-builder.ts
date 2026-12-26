import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {gableFace, gableSeat, scrollNeckGable, type V2} from './canal-gables';
import {cantedBayOn} from './canted-bay-kit';
import {stripedAwningOn} from './striped-awning-kit';
import {archBand, at, dormer, entablature, fan, ironRail, joinRow, lightRow, quayRow, raiseRow, ribbon, shopBay, surround, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-136-142-footprints.json';

/**
 * Haarlemmerdijk 136-142 (building coverage block F, 2026-12-22): four houses on the north-east side, 17.2 m, with live shops on the street
 * floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front (b_20241211_1256_Track12,
 * December 2024); parts that stand before the wall are brought back to their own distance. From the left:
 *  - 142: red-brown brick with white windows, a white scrolled neck gable with an arched crown, a black shop front;
 *  - 140: Art Nouveau front of orange-brown wood between brick piers with stone blocks: a canted bay, arched lights over iron rails, painted
 *    tile panels (drawn as a pale field with a green border) and curved boards at the top;
 *  - 138: mixed brown brick, dark sashes, white cornice on scrolled brackets with a dormer, a blue-grey shop front;
 *  - 136: red-brown brick, a white bracketed cornice that runs into white window arches, a white shop front with dark red wood.
 * Rear walls are inferred.
 */
const C = {b142: 'bronze', b140: 'greyBrick', b138: 'pink', b136: 'red', wood: 'gold', boards: 'ochre', tile: 'sandstone', grey: 'blue', wine: 'brick', orange: 'green', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), {SASH: SASHO, DOOR: DOORO} = windowKinds(C.wood, C.dark), {SASH: SASHR} = windowKinds(C.wine, C.dark), TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
/** a segment-headed window with a brick arch, a white frame and a sill */
const arched = (b: BuildingTools, F: FR, s: number, w: number, y: [number, number], brick: Col, sill: Col) => { surround(b, F, s, w, [y[0], y[1] - 0.08], C.white); archBand(b, F, s, y[1] + 0.04, w + 0.2, 0.14, brick, 0.26, 0.07); slab(b, F.f, s, y[0] - 0.2, w + 0.26, 0.08, 0.15, sill, 0); };
/** a cast-iron wall anchor with a curl */
const anchors = (b: BuildingTools, F: FR, ss: number[], ys: number[]) => { for (const s of ss) for (const y of ys) { slab(b, F.f, s, y, 0.05, 0.34, 0.08, C.iron, 0); slab(b, F.f, s, y + 0.2, 0.2, 0.07, 0.1, C.iron, 0); } };

export function buildHaarlemmerdijk136142(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-8.726, 6.288], [3.824, 17.978]), {L0, P, rings} = q, X = [0.0, 4.15, 8.63, 12.9, 17.15];
  joinRow(q, rings, [0, 1, 2, 3]);

  // ---- 142
  const H142 = q.house(rings[0], X[0], X[1]), a142 = 2.12, y142 = [pair(3.88, 5.78), pair(6.7, 8.66), pair(9.44, 11.26)];
  const f142 = front('n223', H142.L, [[3.62, C.iron], [99, C.b142]], [...y142.flatMap(y => [at(0.84, 0.64, y, SASH(1, 2)), at(a142, 1.2, y, SASH(1, 2)), at(3.4, 0.64, y, SASH(1, 2))]), at(0.5, 0.76, [0.1, 2.74], DOORD(2.2)), at(1.36, 0.76, [0.1, 2.74], DOORD(2.2)), shopBay(1.96, 3.86, [0.78, 2.66], [2.84, 3.14])], (t, F) => {
    longBand(t, F, 0.06, F.len - 0.06, 3.42, 3.52, 0.3, C.white); longBand(t, F, 0, F.len, 3.54, 3.66, 0.16, C.iron); slab(t, F.f, 2.9, 0.03, 2.1, 0.62, 0.1, C.iron, 0); slab(t, F.f, 2.9, 0.65, 2.14, 0.08, 0.17, C.iron, 0); for (const s of [0.06, 1.84, F.len - 0.12]) slab(t, F.f, s, 0.03, 0.14, 3.3, 0.09, C.iron, 0);
    for (const [k, y] of y142.entries()) for (const [s, w] of [[0.84, 0.64], [a142, 1.2], [3.4, 0.64]]) { slab(t, F.f, s, y[0] - 0.1, w + 0.12, 0.08, 0.12, C.hard, 0); fan(t, F, s, y[1] + 0.02, w + 0.02, C.b142, 0.28); if (k < 2) for (const sg of [0]) slab(t, F.f, s + sg, y[0] + 0.46, w, 0.03, 0.05, C.white, 0.02); }
    scrollNeckGable(t, F.f, {x0: 0.03, x1: F.len - 0.03, axis: a142, neckHalf: 0.92, shoulderY: 12.2, clawTopY: 13.7, corniceY: 14.2, corniceH: 0.2, corniceHalf: 1.16, apexY: 15.0, thick: 0.4, crown: 'segment'}, {brick: C.b142, stone: C.white, frame: C.frame, footY: 11.9, scroll: 0.3, wingTop: 0.2, crest: {kind: 'palmette', h: 0.5}, lights: [{s: a142, w: 0.96, y: [12.36, 13.44], cols: 1, frame: C.frame, depth: 0.05, ring: {w: 0.08, c: C.white}, sill: C.hard}]});
    for (const s of [0.26, F.len - 0.26]) slab(t, F.f, s, 12.28, 0.24, 0.5, 0.3, C.white, -0.1); drawHoistBeam(t, F, a142, 13.9, {c: C.iron, reach: 1.1, out: 0.06});
  });

  // ---- 140: wood between two brick piers
  const H140 = q.house(rings[1], X[1], X[2]), a140 = (X[2] - X[1]) / 2, cols: [number, number][] = [[a140 - 1.34, 0.56], [a140, 1.2], [a140 + 1.34, 0.56]], y140 = [pair(6.62, 8.2), pair(9.42, 11.0)], w0 = a140 - 1.74, w1 = a140 + 1.74;
  const f140 = front('n223', H140.L, [[99, C.b140]], [...y140.flatMap(y => cols.map(([s, w]) => at(s, w, y, SASHO(w > 1 ? 2 : 1, 2), {head: {spring: y[1] - (w > 1 ? 0.18 : 0.1), segmental: true}}))), at(cols[0][0], 0.66, [0.1, 2.72], DOORO(2.1)), shopBay(a140 - 0.76, a140 + 0.76, [0.12, 2.72]), at(cols[2][0], 0.66, [0.1, 2.72], DOORO(2.1))], (t, F) => {
    // stone blocks in the piers and their rounded heads
    for (const s of [w0 / 2 + 0.01, (F.len + w1) / 2 - 0.01]) { const w = w0 - 0.06; for (const [y0, y1] of [[0.02, 3.72], [5.62, 6.52], [8.44, 9.34], [11.16, 12.2]]) slab(t, F.f, s, y0, w, y1 - y0, 0.07, C.hard, 0); slab(t, F.f, s, 12.2, w - 0.1, 0.1, 0.4, C.hard, -0.32); }
    // the wood: posts, rails between the floors, the painted tile panel with its green border
    for (const s of [w0 + 0.06, a140 - 0.86, a140 + 0.86, w1 - 0.06]) slab(t, F.f, s, 6.4, 0.18, 4.9, 0.12, C.wood, 0); for (const [y0, y1] of [[6.36, 6.5], [8.42, 8.52], [9.1, 9.28]]) longBand(t, F, w0, w1, y0, y1, 0.17, C.wood); for (const [s, w] of cols) { slab(t, F.f, s, 8.52, w + 0.16, 0.58, 0.06, C.tile, 0); for (const y of [8.54, 9.03]) slab(t, F.f, s, y, w + 0.04, 0.05, 0.1, C.orange, 0); }
    for (const [y0, y1] of y140) for (const [s, w] of cols) { archBand(t, F, s, y1 - (w > 1 ? 0.14 : 0.06), w + 0.12, w > 1 ? 0.22 : 0.14, C.wood, 0.12, 0.12); ironRail(t, F, s, w, y0 + 0.02, 0.26, C.iron, 0.14); }
    // the canted bay under its own arched roof line
    cantedBayOn(t, F.f, {plan: {t: a140, base: 3.44, front: 1.66, out: 0.62}, body: [3.72, 6.1], colours: {wall: C.wood, trim: C.wood, glass: 'glass', frame: C.wood}, windows: [{y0: 4.0, y1: 5.86, cols: 2, rows: 2, rowWeights: [2, 1], sideCols: 1, margin: 0.12, out: 0.02}], bands: [{y: 3.72, h: 0.14, d: 0.08, colour: C.wood}, {y: 5.94, h: 0.16, d: 0.12, colour: C.wood}]});
    // curved boards over the top windows
    const wave = (k: number): V2 => [w0 + (w1 - w0) * k / 14, 11.84 + 0.34 * Math.pow(Math.sin(Math.PI * k / 14), 1.6)], top = Array.from({length: 15}, (_, k) => wave(k));
    gableFace(t, F.f, [[w0, 11.24], [w1, 11.24], ...top.slice().reverse()], 0.36, C.boards, 0.05, []); ribbon(t, F, top, 0.09, 0.5, C.boards, -0.34); for (let k = 1; k < 22; k++) slab(t, F.f, w0 + (w1 - w0) * k / 22, 11.3, 0.025, 0.5, 0.045, C.wood, 0.05);
    // shop: awning, posts
    for (const s of [w0 + 0.05, a140 - 0.84, a140 + 0.84, w1 - 0.05]) slab(t, F.f, s, 0.03, 0.14, 2.9, 0.1, C.wood, 0); longBand(t, F, w0, w1, 2.8, 3.62, 0.08, C.iron); stripedAwningOn(t, F.f, {head: [[w0 + 0.04, 0.12], [w1 - 0.04, 0.12]], yHead: 3.42, drop: 0.75, proj: 1.05, stripe: 0.17, valance: 0.16, colours: [C.orange, C.white]});
  });

  // ---- 138
  const H138 = q.house(rings[2], X[2], X[3]), b138 = [0.74, 2.0, 3.28], y138 = [pair(4.76, 6.42), pair(7.32, 8.92)];
  const f138 = front('n223', H138.L, [[4.42, C.grey], [99, C.b138]], [...y138.flatMap(y => b138.map(s => at(s, 0.84, y, SASHD(1, 2), {head: {spring: y[1] - 0.1, segmental: true}}))), at(0.66, 0.78, [0.1, 2.66], DOORD(2.5)), shopBay(1.26, 3.86, [0.5, 2.62], [3.98, 4.2])], (t, F) => {
    for (const s of [0.13, 1.14, 2.9, F.len - 0.14]) { slab(t, F.f, s, 0.02, s === 2.9 ? 0.12 : 0.24, 0.5, 0.14, C.grey, 0); slab(t, F.f, s, 0.52, s === 2.9 ? 0.09 : 0.18, 3.4, 0.1, C.grey, 0); } longBand(t, F, 0, F.len, 3.86, 3.96, 0.13, C.grey); longBand(t, F, 0, F.len, 4.24, 4.44, 0.28, C.grey); longBand(t, F, 0.28, F.len - 0.28, 2.66, 2.8, 0.1, C.grey); lightRow(t, F, 0.28, 1.02, 2.86, 3.8, 1, {frame: C.grey, light: 'glass'}); lightRow(t, F, 1.24, 2.84, 2.86, 3.8, 1, {frame: C.grey, light: 'glass'}); lightRow(t, F, 2.96, 3.96, 2.86, 3.8, 1, {frame: C.grey, light: 'glass'}); slab(t, F.f, 2.0, 0.03, 1.6, 0.42, 0.07, C.grey, 0);
    for (const s of b138) for (const y of y138) arched(t, F, s, 0.84, y, C.b138, C.hard); anchors(t, F, [0.12, 1.37, 2.64, 3.98], [6.7, 9.14]);
    entablature(t, F, [9.62, 10.5, 11.16], C.white, {proj: 0.62}); for (const s of [0.16, F.len - 0.16]) { slab(t, F.f, s, 9.76, 0.2, 0.42, 0.18, C.white, 0); slab(t, F.f, s, 10.18, 0.2, 0.5, 0.36, C.white, 0); } dormer(t, F, 2.12, 11.16, 1.1, 0.84, TRIM, {lights: 2, out: -0.15}); drawHoistBeam(t, F, 2.2, 12.22, {c: C.white, reach: 1.3, out: 0.06});
  });

  // ---- 136
  const H136 = q.house(rings[3], X[3], X[4]), b136 = [0.76, 2.04, 3.4], y136 = [pair(4.62, 6.32), pair(7.24, 8.88), pair(9.82, 11.34)];
  const f136 = front('n223', H136.L, [[4.4, C.white], [99, C.b136]], [...y136.flatMap(y => b136.map(s => at(s, 0.88, y, SASHD(1, 2), {head: {spring: y[1] - 0.1, segmental: true}}))), at(0.72, 0.7, [0.1, 2.22], DOORD(2.05)), at(1.72, 0.66, [0.1, 2.22], DOOR(2.05)), shopBay(2.32, 4.0, [0.5, 2.34], [3.92, 4.14]), at(0.72, 0.72, [2.4, 3.78], SASHR(1, 2)), at(1.72, 0.68, [2.4, 3.78], SASHR(1, 2)), at(3.16, 1.64, [2.6, 3.78], SASHR(2, 2))], (t, F) => {
    for (const s of [0.16, 1.24, 2.2, F.len - 0.14]) { slab(t, F.f, s, 0.02, 0.26, 0.72, 0.16, C.white, 0); slab(t, F.f, s, 0.74, 0.2, 3.1, 0.1, C.white, 0); slab(t, F.f, s, 3.84, 0.24, 0.34, 0.18, C.white, 0); } longBand(t, F, 0, F.len, 4.18, 4.42, 0.26, C.white); slab(t, F.f, 3.16, 0.03, 1.66, 0.42, 0.08, C.hard, 0); slab(t, F.f, 3.16, 2.38, 1.7, 0.1, 0.1, C.wine, 0);
    for (const s of b136) for (const [k, y] of y136.entries()) { arched(t, F, s, 0.88, y, k === 2 ? C.white : C.b136, C.white); } anchors(t, F, [0.1, 1.4, 2.72, 4.12], [6.7, 9.2]);
    entablature(t, F, [11.74, 12.12, 12.72], C.white, {proj: 0.62}); for (const s of [0.14, 1.4, 2.72, F.len - 0.14]) { slab(t, F.f, s, 11.24, 0.22, 0.6, 0.16, C.white, 0); slab(t, F.f, s, 11.84, 0.22, 0.4, 0.34, C.white, 0); } for (const s of [0.52, 0.78, 1.04, 1.78, 2.06, 2.34, 3.1, 3.38, 3.66]) slab(t, F.f, s, 11.92, 0.1, 0.24, 0.3, C.white, 0);
    dormer(t, F, 1.98, 12.72, 1.0, 0.9, TRIM, {lights: 2, out: -0.3}); drawHoistBeam(t, F, 2.04, 13.8, {c: C.white, reach: 1.3, out: 0.0});
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 10, eaves: 12.2, ridge: 14.0, across: true, acrossOnFront: true, steps: [gableSeat(P(X[0], 0), P(X[1], 0), 11.9)]}, 1: {depth: 10, eaves: 11.2, ridge: 11.9, run: 3}, 2: {depth: 11, eaves: 11.1, ridge: 12.8, run: 4}, 3: {depth: 10, eaves: 12.66, ridge: 14.4, run: 3.6},
  }, {walls: [C.b142, C.b140, C.b138, C.b136], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.wood, C.grey, C.wine]}, [f142, f140, f138, f136], [L0]);
}
