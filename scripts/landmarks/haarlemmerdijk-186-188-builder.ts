import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {gableSeat, scrollNeckGable, volute} from './canal-gables';
import {at, entablature, fan, joinRow, lightRow, quayRow, raiseRow, shopBay, surround, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-186-188-footprints.json';

/**
 * Haarlemmerdijk 186-188 (building coverage block F, 2026-12-23): the last two old houses on the north-east side before the
 * Haarlemmerplein, 8 m, with live shops on the street floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas,
 * one for every 5 m of front (b_20241211_1256_Track12, December 2024); parts before the wall are brought back to their own distance.
 *  - 188: brown brick neck gable with scrolls and a carved crest, small-paned sashes, a white shop front under a wooden canopy;
 *  - 186: dark brown brick, a carved cream cornice with two hoist beams, a tall two-storey cream shop front between pilasters.
 * Rear walls are inferred.
 */
const C = {b188: 'red', b186: 'pink', cream: 'ochre', wood: 'gold', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {DOOR: DOORD} = windowKinds(C.dark, C.dark);

export function buildHaarlemmerdijk186188(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-8.35, 6.312], [-2.54, 11.762]), {L0, P, rings} = q, X = [-0.01, 4.08, 7.96];
  joinRow(q, rings, [0, 1]);

  // ---- 188
  const H188 = q.house(rings[0], X[0], X[1]), w188: [number, number][] = [[0.88, 0.74], [2.02, 0.92], [3.28, 0.92]], y188 = [pair(4.0, 6.0), pair(7.08, 8.88)];
  const f188 = front('n223', H188.L, [[3.42, C.white], [99, C.b188]], [...w188.flatMap(([s, w]) => y188.map(y => at(s, w, y, SASH(3, 4)))), at(1.02, 0.84, [0.1, 2.3], DOORD(2.15)), shopBay(1.72, 3.9, [0.52, 2.36], [2.94, 3.26], 0.1)], (t, F) => {
    slab(t, F.f, 2.81, 0.03, 2.3, 0.42, 0.06, C.iron, 0); slab(t, F.f, 2.81, 0.45, 2.34, 0.07, 0.14, C.white, 0); lightRow(t, F, 1.7, 3.92, 2.46, 2.9, 4, {frame: C.white, light: 'glass'}, 0.02); for (const s of [0.12, 0.5, 1.56, F.len - 0.08]) slab(t, F.f, s, 0.03, 0.12, 3.1, 0.1, C.white, 0); longBand(t, F, 0, F.len, 3.3, 3.42, 0.42, C.wood);
    for (const [s, w] of w188) for (const y of y188) { surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.16, C.b188, 0.18); }
    scrollNeckGable(t, F.f, {x0: 0.03, x1: F.len - 0.03, axis: 2.08, neckHalf: 0.92, shoulderY: 10.72, clawTopY: 11.9, corniceY: 12.44, corniceH: 0.2, corniceHalf: 1.2, apexY: 13.36, thick: 0.4, crown: 'segment'}, {brick: C.b188, stone: C.white, frame: C.frame, footY: 10.2, scroll: 0.3, wingTop: 0.2, crest: {kind: 'palmette', h: 0.6}, lights: [{s: 2.08, w: 0.86, y: [10.44, 11.2], cols: 2, frame: C.dark, depth: 0.05, ring: {w: 0.09, c: C.white}, sill: C.white}]});
    for (const [s, k] of [[0.42, 1], [F.len - 0.42, -1]] as const) { slab(t, F.f, s, 10.6, 0.76, 0.12, 0.5, C.white, -0.36); volute(t, F.f, s, 11.02, 0.26, k, C.white, {out: 0.05}); } drawHoistBeam(t, F, 2.08, 12.9, {c: C.white, reach: 1.1, out: 0.08});
  });

  // ---- 186
  const H186 = q.house(rings[1], X[1], X[2]), w186: [number, number][] = [[1.08, 1.12], [2.88, 1.18]], y186 = [pair(6.0, 8.1), pair(8.96, 10.84), pair(11.74, 12.86)];
  const f186 = front('n223', H186.L, [[5.5, C.cream], [99, C.b186]], [...w186.flatMap(([s, w]) => y186.map((y, k) => at(s, w, y, k < 2 ? SASH(2, 2) : SASH(3, 2)))), at(1.02, 1.42, [3.58, 4.8], SASH(2, 1)), at(2.95, 1.46, [3.58, 4.8], SASH(2, 1)), at(0.64, 0.66, [0.1, 2.74], DOORD(2.15)), at(1.46, 0.66, [0.1, 2.74], DOORD(2.15)), shopBay(2.16, 3.74, [0.56, 2.42], [3.02, 3.32], 0.06)], (t, F) => {
    longBand(t, F, 0, F.len, 0.03, 0.4, 0.05, C.iron); lightRow(t, F, 2.14, 3.76, 2.52, 2.92, 2, {frame: C.cream, light: 'glass'}, 0.02); longBand(t, F, 0, F.len, 2.94, 3.02, 0.12, C.cream); longBand(t, F, 0, F.len, 3.36, 3.46, 0.14, C.cream);
    for (const s of [0.14, 1.94, F.len - 0.12]) { slab(t, F.f, s, 0.44, 0.18, 2.5, 0.1, C.cream, 0); slab(t, F.f, s, 3.46, 0.18, 1.3, 0.1, C.cream, 0); slab(t, F.f, s, 4.76, 0.3, 0.28, 0.18, C.cream, 0); } longBand(t, F, 0, F.len, 5.04, 5.2, 0.14, C.cream); longBand(t, F, 0, F.len, 5.34, 5.52, 0.34, C.cream);
    for (const [s, w] of w186) for (const y of y186) { surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.16, C.b186, 0.22); } for (const y of [8.62, 11.44]) longBand(t, F, 0, F.len, y, y + 0.05, 0.04, C.b186);
    entablature(t, F, [13.3, 14.1, 14.72], C.cream, {proj: 0.58}); for (const s of [0.24, 1.94, F.len - 0.22]) { slab(t, F.f, s, 13.5, 0.22, 0.32, 0.2, C.cream, 0); slab(t, F.f, s, 13.82, 0.24, 0.3, 0.42, C.cream, 0); } for (const s of [1.4, 2.5]) drawHoistBeam(t, F, s, 14.78, {c: C.white, reach: 1.5, out: 0.04});
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 10, eaves: 10.2, ridge: 12.7, across: true, acrossOnFront: true, steps: [gableSeat(P(X[0], 0), P(X[1], 0), 10.2)]}, 1: {depth: 10, eaves: 14.64, ridge: 15.5, run: 4},
  }, {walls: [C.b188, C.b186], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.iron]}, [f188, f186], [L0]);
}
