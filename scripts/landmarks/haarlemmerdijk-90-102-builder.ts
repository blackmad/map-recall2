import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import type {V2} from './canal-gables';
import {archBand, at, entablature, headsAndSills, ironRail, joinRow, lightRow, quayRow, raiseRow, ribbon, shopBay, shopFrame, surround, wallAnchors, type RowSource} from './quay-row-kit';
import {stripedAwningOn} from './striped-awning-kit';
import source from './haarlemmerdijk-90-102-footprints.json';

/**
 * Haarlemmerdijk 90-102 (building coverage block F, 2026-12-22): six houses on four BAG buildings on the north-east side, 30 m, with live
 * shops on the street floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front
 * (b_20241211_1256_Track12, December 2024); parts that stand before the wall are brought back to their own distance. From the left:
 *  - 98-102: a wide brown front of six windows a floor under one deep cream cornice, a gate to the court with a carved stone over it;
 *  - 96: dark brick, three windows a floor under white-blocked arches, a hoist beam over the cornice;
 *  - 94: red brick of 1905 with three balconies one over another and a loft under a wide arch;
 *  - 92: slate-black brick under a white attic, the red awning of the bookshop, rolled up (recording_2025-07-03_06-23-16_00178);
 *  - 90: red brick of 1997 over a white floor of tall lights, a white floor set back on top.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {b98: 'bronze', b96: 'pink', b94: 'red', b92: 'greyBrick', cream: 'ochre', green: 'green', grey: 'blue', awning: 'gold', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), {SASH: SASHG, DOOR: DOORG} = windowKinds(C.grey, C.dark);
/** three white blocks in a flat brick arch */
const blocks = (b: BuildingTools, F: FR, s: number, w: number, y: number) => { for (const k of [-1, 0, 1]) poly(b, F.f, s + k * (w / 2 + 0.02), y, [[-0.08, 0], [0.08, 0], [0.12 + k * 0.05, 0.3], [-0.12 + k * 0.05, 0.3]], 0.07, C.white, 0); };

export function buildHaarlemmerdijk90102(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-24.34, -11.94], [-1.92, 8.57]), {L0, rings} = q;
  joinRow(q, rings, [3, 2, 1, 0]);
  const X = [0, 11.4, 17.01, 21.45, 30.39];

  // ---- 98-102
  const H98 = q.house(rings[3], X[0], X[1]), b98 = [1.24, 2.95, 4.45, 6.98, 8.48, 10.0], y98 = [pair(3.9, 5.42), pair(6.18, 7.66), pair(8.42, 9.44)];
  const f98 = front('n222', H98.L, [[3.0, C.cream], [99, C.b98]], [...y98.flatMap(y => b98.map((s, k) => at(s, k ? 0.96 : 1.28, y, SASHG(2, 3)))), shopBay(0.5, 3.16, [0.6, 2.44], [2.6, 2.86]), at(4.02, 0.82, [0.08, 2.44], DOORG(2.05)), at(5.78, 0.98, [0.06, 2.5], {...DOORD(), rows: 1, depth: 1.2}), at(7.68, 0.8, [0.08, 2.44], DOORG(2.05)), shopBay(8.5, 10.92, [0.6, 2.44], [2.6, 2.86])], (t, F) => {
    longBand(t, F, 0, F.len, 2.54, 2.92, 0.08, C.cream); longBand(t, F, 0, F.len, 2.92, 3.1, 0.24, C.hard); for (const [x0, x1] of [[0.02, 3.55], [4.48, 5.24], [6.32, 7.22], [8.14, F.len - 0.02]] as V2[]) longBand(t, F, x0, x1, 0.02, 0.56, 0.08, C.grey);
    // the light green frames
    const box = (x0: number, x1: number, y0: number, y1: number) => { for (const s of [x0, x1]) slab(t, F.f, s, y0, 0.09, y1 - y0, 0.1, C.green, 0); for (const y of [y0, y1 - 0.09]) slab(t, F.f, (x0 + x1) / 2, y, x1 - x0, 0.09, 0.1, C.green, 0); };
    for (const [x0, x1] of [[0.5, 1.56], [1.92, 3.16], [8.5, 9.92], [10.24, 10.92]] as V2[]) { box(x0, x1, 0.58, 2.46); slab(t, F.f, (x0 + x1) / 2, 2.14, x1 - x0, 0.07, 0.09, C.green, 0); } for (const [s, w] of [[1.74, 0.28], [10.08, 0.24]]) slab(t, F.f, s, 0.56, w, 1.9, 0.07, C.cream, 0); for (const s of [4.02, 7.68]) box(s - 0.44, s + 0.44, 0.06, 2.5);
    for (const [k, s] of b98.entries()) for (const y of y98) surround(t, F, s, k ? 0.96 : 1.28, y, C.white); headsAndSills(t, F, b98, 1.0, y98, C.b98, C.white); wallAnchors(t, F, [0.3, 2.05, 3.7, 5.72, 7.72, 9.24, 11.1].flatMap(s => [[s, 5.7], [s, 7.85]] as [number, number][]), C.iron, 0.5);
    // the carved stone over the gate
    poly(t, F.f, 5.78, 3.24, [[-0.72, 0], [0.72, 0], [0.78, 0.28], [0.5, 0.42], [0.2, 0.54], [-0.2, 0.54], [-0.5, 0.42], [-0.78, 0.28]], 0.1, C.hard, 0); for (const [s, h] of [[-0.42, 0.22], [0, 0.34], [0.4, 0.24]]) slab(t, F.f, 5.78 + s, 3.3, 0.26, h, 0.17, C.hard, 0);
    entablature(t, F, [10.02, 10.62, 11.28], C.cream, {proj: 0.78}); longBand(t, F, 0, F.len, 9.8, 9.94, 0.1, C.white); drawHoistBeam(t, F, 3.05, 10.75, {c: C.white, reach: 0.95, out: 0.06}); drawHoistBeam(t, F, 8.4, 10.75, {c: C.white, reach: 0.95, out: 0.06});
  });

  // ---- 96
  const H96 = q.house(rings[2], X[1], X[2]), b96 = [1.14, 2.68, 4.24], y96 = [pair(3.62, 5.2), pair(6.18, 7.66), pair(8.62, 10.06)];
  const f96 = front('n222', H96.L, [[3.2, C.white], [99, C.b96]], [...cells(b96, 0.98, y96, SASH(1, 2)), at(0.82, 0.74, [0.1, 2.9], DOORD(2.12)), shopBay(1.5, 5.36, [0.45, 2.32], [2.42, 2.7], 0.1)], (t, F) => {
    shopFrame(t, F, [3.0, 3.1, 3.34], [[0.2, 0.3], [1.34, 0.14], [F.len - 0.12, 0.22]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.3}); slab(t, F.f, 3.42, 2.36, 3.9, 0.4, 0.08, C.white, 0); lightRow(t, F, 1.5, 5.36, 2.78, 3.0, 4, {frame: C.white, light: 'glass'}); for (const s of [2.55, 4.52]) slab(t, F.f, s, 0.45, 0.12, 1.92, 0.1, C.white, 0); slab(t, F.f, 2.02, 0.04, 0.96, 0.42, 0.09, C.white, 0); slab(t, F.f, 4.94, 0.04, 0.76, 0.42, 0.09, C.white, 0); slab(t, F.f, 3.53, 0.45, 0.07, 1.92, 0.08, C.white, 0);
    headsAndSills(t, F, b96, 0.98, y96, C.b96, C.white); for (const s of b96) for (const y of y96) { surround(t, F, s, 0.98, y, C.white); blocks(t, F, s, 0.98, y[1] + 0.12); ironRail(t, F, s, 0.98, y[0] + 0.06, 0.24, C.iron, 0.05); } wallAnchors(t, F, [0.34, 1.92, 3.46, 5.02].flatMap(s => [[s, 5.6], [s, 8.05]] as [number, number][]), C.iron, 0.4);
    entablature(t, F, [10.62, 11.0, 11.5], C.white, {proj: 0.58}); drawHoistBeam(t, F, 2.6, 11.95, {c: C.white, reach: 1.3, out: 0.1}); slab(t, F.f, 2.6, 11.5, 1.5, 0.5, 0.9, C.white, -1.0);
  });

  // ---- 94: balconies one over another
  const H94 = q.house(rings[1], X[2], X[3]), a94 = 2.12, y94 = [pair(3.92, 5.72), pair(6.62, 8.4), pair(9.32, 11.05)];
  const f94 = front('n222', H94.L, [[3.2, C.white], [99, C.b94]], [...cells([0.84, 3.38], 0.72, y94, SASH(1, 2)), ...cells([a94], 0.94, y94, SASH(2, 2)), at(a94, 0.8, [12.05, 13.3], SASH(2, 2)), ...cells([a94 - 0.98, a94 + 0.98], 0.62, [pair(12.05, 12.98)], SASH(2, 2)), shopBay(0.52, 2.9, [0.56, 2.72], [2.94, 3.2]), at(3.54, 0.8, [0.1, 2.86], DOOR(2.35))], (t, F) => {
    shopFrame(t, F, [2.88, 3.22, 3.4], [[3.02, 0.14]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.26, x0: 0.3, x1: F.len - 0.3}); slab(t, F.f, 1.7, 0.04, 2.5, 0.52, 0.12, C.white, 0); lightRow(t, F, 0.52, 2.9, 2.36, 2.72, 4, {frame: C.white, light: 'glass'}, 0.04); for (const s of [0.17, F.len - 0.18]) { slab(t, F.f, s, 0.02, 0.3, 0.7, 0.2, C.white, 0); slab(t, F.f, s, 0.72, 0.24, 2.5, 0.14, C.white, 0); slab(t, F.f, s, 3.22, 0.3, 0.42, 0.24, C.white, 0); }
    for (const [k, [y0, y1]] of y94.entries()) { slab(t, F.f, a94, y1 + 0.04, 3.4, k === 2 ? 0.34 : 0.22, 0.07, C.white, 0); for (const s of [0.84, 3.38]) { surround(t, F, s, 0.72, [y0, y1 - 0.02], C.white); slab(t, F.f, s, y0 - 0.2, 1.0, 0.09, 0.15, C.b96, 0); }
      slab(t, F.f, a94, y0 - 0.2, 1.62, 0.13, 0.66, k ? C.iron : C.white, 0); for (const sg of [-1, 1]) { slab(t, F.f, a94 + sg * 0.62, y0 - 0.62, 0.12, 0.42, 0.24, k ? C.b96 : C.white, 0); slab(t, F.f, a94 + sg * 0.62, y0 - 0.36, 0.12, 0.16, 0.5, k ? C.b96 : C.white, 0); for (const dy of [0.05, 0.95]) slab(t, F.f, a94 + sg * 0.76, y0 - 0.07 + dy, 0.04, 0.04, 0.6, C.cream, 0.02); for (let j = 1; j < 4; j++) slab(t, F.f, a94 + sg * 0.76, y0 - 0.02, 0.03, 0.96, 0.03, C.cream, j * 0.15); } ironRail(t, F, a94, 1.52, y0 - 0.02, 0.92, C.cream, 0.58); }
    // the loft under its arch
    const arc = Array.from({length: 11}, (_, k): V2 => [a94 + 1.62 * Math.cos(k * Math.PI / 10), 13.1 + 0.62 * Math.sin(k * Math.PI / 10)]); ribbon(t, F, arc.slice().reverse(), 0.14, 0.14, C.b96); ribbon(t, F, arc.map(([s, y]): V2 => [a94 + (s - a94) * 0.94, y - 0.12]).reverse(), 0.12, 0.08, C.white); for (const sg of [-1, 1]) slab(t, F.f, a94 + sg * 1.5, 11.9, 0.16, 1.24, 0.08, C.white, 0); for (const sg of [-1, 1]) slab(t, F.f, a94 + sg * 0.52, 11.98, 0.2, 1.5, 0.08, C.white, 0); slab(t, F.f, a94, 11.8, 3.2, 0.14, 0.14, C.white, 0);
    longBand(t, F, 0.02, F.len - 0.02, 14.04, 14.16, 0.16, C.b96); for (const s of [0.16, F.len - 0.17]) { slab(t, F.f, s, 11.55, 0.3, 2.5, 0.08, C.b94, 0); slab(t, F.f, s, 14.16, 0.3, 0.26, 0.4, C.b94, -0.3); } drawHoistBeam(t, F, a94 + 0.05, 14.2, {c: C.iron, reach: 1.1, out: 0.08});
  });

  // ---- 90-92: slate-black and red brick over one shop
  const H90 = q.house(rings[0], X[3], X[4]), z = 3.78;
  const f90 = front('n222', H90.L, [[3.0, C.white], [99, C.b94]], [at(2.16, 1.3, [3.42, 5.12], SASHD(2, 2)), at(2.16, 1.3, [6.06, 7.74], SASHD(2, 2)), ...cells([5.68, 7.68], 1.22, [pair(6.66, 7.92), pair(9.1, 10.32)], SASH(2, 1)), at(5.62, 1.6, [3.52, 5.3], SASHD(3, 2)), at(7.62, 1.6, [3.52, 5.3], SASHD(3, 2)), shopBay(0.72, 6.36, [0.55, 2.5], [2.66, 2.92], 0.1), at(7.94, 0.72, [0.1, 2.9], DOORD(2.1)), at(7.16, 0.62, [1.3, 2.9], SASHD(1, 2))], (t, F) => {
    // the two brick skins over one white wall
    const skin = (x0: number, x1: number, y0: number, y1: number, holes: [number, number, number, number][], col: Col) => { const cuts = [...new Set([y0, y1, ...holes.flatMap(h => [h[2], h[3]])])].sort((p, n) => p - n); for (let k = 0; k + 1 < cuts.length; k++) { const m = (cuts[k] + cuts[k + 1]) / 2; let x = x0; for (const h of [...holes.filter(o => o[2] < m && o[3] > m).sort((p, n) => p[0] - n[0]), [x1, x1, 0, 0]]) { if (h[0] - x > 0.02) longBand(t, F, x, h[0], cuts[k], cuts[k + 1], 0.05, col); x = h[1]; } } };
    skin(0.02, z, 3.06, 8.86, [[1.51, 2.81, 3.42, 5.12], [1.51, 2.81, 6.06, 7.74]], C.b92); longBand(t, F, 0.02, z, 8.86, 10.9, 0.06, C.white); longBand(t, F, 0.02, z, 8.8, 8.9, 0.14, C.hard); for (let k = 0; k < 4; k++) slab(t, F.f, 0.95 + k * 0.68, 9.94, 0.52, 0.2, 0.1, C.dark, 0);
    entablature(t, F, [10.72, 10.96, 11.4], C.white, {proj: 0.42, t0: 0.02, t1: z}); slab(t, F.f, 0.42, 3.1, 0.08, 7.6, 0.12, C.white, 0); for (const y of [5.18, 7.8]) slab(t, F.f, 2.16, y, 1.5, 0.1, 0.12, C.hard, 0); for (const y of [3.48, 6.1]) ironRail(t, F, 2.16, 1.3, y, 0.72, C.iron, 0.07);
    longBand(t, F, z, F.len, 3.0, 3.2, 0.07, C.white); longBand(t, F, z, F.len, 5.36, 5.52, 0.2, C.hard); for (const s of [z + 0.12, 4.74, 6.62, 8.5]) slab(t, F.f, s, 3.2, 0.2, 2.16, 0.1, C.white, 0); for (const s of [6.72, F.len - 0.1]) slab(t, F.f, s, 0.02, 0.24, 2.98, 0.09, C.white, 0); slab(t, F.f, 7.16, 0.1, 0.66, 1.16, 0.05, C.white, 0); slab(t, F.f, 7.16, 0.7, 0.56, 0.5, 0.09, C.hard, 0);
    for (const s of [5.68, 7.68]) for (const [y0, y1] of [[6.66, 7.92], [9.1, 10.32]]) { slab(t, F.f, s, y1 + 0.02, 1.36, 0.14, 0.1, C.hard, 0); slab(t, F.f, s, y0 - 0.12, 1.36, 0.1, 0.12, C.hard, 0); } longBand(t, F, z, F.len, 11.26, 11.4, 0.12, C.iron);
    slab(t, F.f, 6.35, 11.38, 4.95, 1.35, 6, C.white, -7.2); for (let k = 0; k < 5; k++) slab(t, F.f, 4.65 + k * 0.85, 12.3, 0.6, 0.22, 0.06, C.dark, -1.2); slab(t, F.f, 6.35, 12.73, 5.0, 0.14, 6.6, C.hard, -7.3);
    stripedAwningOn(t, F.f, {head: [[0.3, 0.12], [6.55, 0.12]], yHead: 2.7, drop: 0.12, proj: 0.3, stripe: 0.62, valance: 0.2, cheeks: true, colours: [C.awning, C.awning]}); for (const s of [2.9, 3.72, 5.0]) slab(t, F.f, s, 0.5, 0.09, 2.04, 0.09, C.white, 0); slab(t, F.f, 3.55, 0.04, 5.6, 0.48, 0.08, C.hard, 0);
  });

  raiseRow(b, raw, q, rings, {
    3: {depth: 10.8, eaves: 11.2, ridge: 12.3, run: 3.5}, 2: {depth: 12, eaves: 11.42, ridge: 12.6, run: 3.5}, 1: {depth: 13, eaves: 14.08, ridge: 14.14, run: 1}, 0: {depth: 13, eaves: 11.36, ridge: 11.4, run: 1},
  }, {walls: [C.white, C.b94, C.b96, C.b98], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.grey, C.iron, C.white, C.iron]}, [f98, f96, f94, f90], [L0]);
}
