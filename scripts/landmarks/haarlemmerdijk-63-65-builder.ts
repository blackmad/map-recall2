import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {bellGable} from './canal-gables';
import {archBand, at, dormer, headsAndSills, joinRow, lightRow, quayRow, raiseRow, shopBay, shopFrame, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-63-65-footprints.json';

/**
 * Haarlemmerdijk 63-65 (building coverage block F, 2026-12-22): two houses on the south-west side, 12 m, with live shops on the street floor
 * (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front (b_20241211_1256_Track12,
 * December 2024; the side of 63 from recording_2025-06-17_08-04-10); parts that stand before the wall are brought back to their own distance.
 *  - 63: the corner house in brown brick, eaves on brackets far over the street, two dormers, a shop front of blue tiles that turns the corner
 *    under a thin canopy, and on the side street a tall brick gable;
 *  - 65: a bell gable over four floors, a vase on each shoulder, a cream shop front with arched upper lights.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {b63: 'bronze', b65: 'red', cream: 'ochre', tile: 'blue', wood: 'brick', rust: 'gold', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), {DOOR: DOORR} = windowKinds(C.rust, C.dark), WOOD = {trim: C.wood, frame: C.frame, dark: C.dark};
/** a flat dark lintel and sill, as 63 has over and under every window */
const lids = (b: BuildingTools, F: FR, s: number, w: number, [y0, y1]: [number, number]) => { slab(b, F.f, s, y1 + 0.02, w + 0.24, 0.09, 0.15, C.wood, 0); slab(b, F.f, s, y0 - 0.1, w + 0.22, 0.09, 0.13, C.wood, 0); };
/** eaves on brackets, `d` m over the street */
const eaves = (b: BuildingTools, F: FR, x0: number, x1: number, y: number, d: number, n: number) => { longBand(b, F, x0, x1, y, y + 0.16, d, C.wood); longBand(b, F, x0, x1, y + 0.16, y + 0.26, d + 0.07, C.hard); longBand(b, F, x0, x1, y - 0.5, y - 0.38, 0.08, C.wood); for (let k = 0; k < n; k++) { const s = x0 + 0.3 + k * (x1 - x0 - 0.6) / (n - 1); slab(b, F.f, s, y - 0.17, 0.12, 0.17, d - 0.1, C.wood, 0); slab(b, F.f, s, y - 0.42, 0.12, 0.25, d * 0.42, C.wood, 0); } };

export function buildHaarlemmerdijk6365(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [4.528, -1.104], [-4.246, -9.812]), {L0, rings} = q;
  joinRow(q, rings, [0, 1]);
  const X = [0, 6.9, 12.36];

  // ---- 63: the butcher on the corner
  const H63 = q.house(rings[0], X[0], X[1]), b63 = [1.7, 3.36, 5.02], y63 = [pair(5.45, 7.12), pair(8.42, 10.1)];
  const f63 = front('n43', H63.L, [[4.8, C.tile], [99, C.b63]], [...cells(b63, 1.06, y63, SASH(1, 2)), at(0.66, 0.84, [0.1, 2.86], DOOR(2.3)), shopBay(1.52, 6.3, [0.55, 2.84], [3.2, 3.52], 0.2)], (t, F) => {
    longBand(t, F, 0, F.len, 4.8, 4.88, 0.07, C.hard); for (const s of [0.1, 1.3, 6.5]) slab(t, F.f, s, 0.02, 0.2, 2.9, 0.08, C.tile, 0); slab(t, F.f, 3.9, 0.04, 4.7, 0.44, 0.08, C.tile, 0); slab(t, F.f, 3.9, 0.48, 4.7, 0.08, 0.15, C.white, 0);
    // the thin canopy, the name board and the upper lights
    slab(t, F.f, F.len / 2, 2.94, F.len, 0.13, 0.62, C.white, 0); slab(t, F.f, F.len / 2, 3.07, F.len, 0.06, 0.55, C.hard, 0); longBand(t, F, 0, F.len, 3.16, 3.56, 0.18, C.hard); lightRow(t, F, 1.5, 6.25, 3.68, 4.4, 5, {frame: C.iron, light: 'glass'}); lightRow(t, F, 0.2, 1.05, 3.68, 4.4, 1, {frame: C.iron, light: 'glass'});
    for (const s of b63) for (const y of y63) lids(t, F, s, 1.06, y);
    eaves(t, F, 0.0, F.len, 11.32, 0.88, 7); for (const s of [2.5, 4.2]) dormer(t, F, s, 11.6, 1.15, 1.3, WOOD, {flat: true, out: -0.12});
  });

  // ---- 65: bell gable over four floors
  const H65 = q.house(rings[1], X[1], X[2]), b65 = [1.0, 2.62, 4.2], y65 = [pair(4.72, 6.22), pair(7.18, 8.7), pair(9.66, 11.18)], a65 = 2.68;
  const f65 = front('n43', H65.L, [[4.0, C.cream], [99, C.b65]], [...cells(b65, 1.02, y65, SASHD(3, 3)), shopBay(0.42, 4.98, [0.72, 2.58], [2.98, 3.34], 0.14)], (t, F) => {
    shopFrame(t, F, [3.62, 3.84, 4.06], [[0.18, 0.34], [F.len - 0.2, 0.38]], {pier: C.cream, fascia: C.cream, cornice: C.cream}, {proj: 0.26}); for (const s of [1.5, 3.62]) { slab(t, F.f, s, 0.02, 0.36, 0.62, 0.14, C.hard, 0); slab(t, F.f, s, 0.64, 0.3, 2.98, 0.1, C.cream, 0); } for (const [s, w] of [[0.84, 1.0], [4.4, 1.24]]) { slab(t, F.f, s, 0.04, w, 0.6, 0.08, C.hard, 0); slab(t, F.f, s, 0.64, w, 0.09, 0.14, C.cream, 0); }
    for (const [s, w] of [[0.84, 0.96], [2.56, 1.8], [4.38, 1.14]]) { slab(t, F.f, s, 2.6, w, 0.12, 0.1, C.cream, 0); slab(t, F.f, s, 2.72, w, 0.66, 0.05, C.dark, 0); archBand(t, F, s, 3.32, w, 0.2, C.cream, 0.12, 0.1); }
    headsAndSills(t, F, b65, 1.02, y65, C.b65, C.hard); for (const s of b65) for (const [y0, y1] of y65) for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.55, y0, 0.08, y1 - y0, 0.04, C.cream, 0); for (const s of [0.24, 1.82, 3.42, 5.2]) for (const y of [6.5, 8.95]) slab(t, F.f, s, y, 0.05, 0.6, 0.06, C.iron, 0);
    bellGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: a65, neckHalf: 0.92, shoulderY: 12.85, clawTopY: 14.5, corniceY: 14.98, corniceH: 0.24, corniceHalf: 1.12, apexY: 15.85, thick: 0.35, crown: 'segment'}, {brick: C.b65, stone: C.cream, frame: C.frame, footY: 11.7, feet: {kind: 'vase', h: 0.8}, band: 0.15, lights: [{s: a65, w: 0.98, y: [12.5, 13.56], cols: 2, rows: 1, frame: C.dark, depth: 0.01, ring: {w: 0.1, c: C.cream}, sill: C.hard}]});
    drawHoistBeam(t, F, a65 + 0.05, 14.6, {c: C.cream, reach: 1.25, out: 0.06});
  });

  // ---- the side of 63
  const LS = line([-3.041, 6.996], [4.528, -1.104]), lo = pair(6.12, 7.66), hi = pair(8.92, 10.08);
  const fs = front('n133', LS, [[5.0, C.b63], [99, C.b63]], [...[0.85, 2.58, 4.1].flatMap(s => [at(s, 1.0, lo, SASH(1, 2)), at(s, 1.0, hi, SASH(1, 2))]), at(7.95, 1.66, [5.72, 7.4], SASH(3, 2)), at(7.95, 1.66, [8.7, 10.38], SASH(3, 2)), at(7.92, 0.86, [11.72, 12.62], SASH(1, 1)), at(1.32, 1.2, [0.2, 2.62], DOORR(2.0)), at(7.55, 3.2, [1.12, 2.84], SASHD(3, 1)), at(10.1, 0.86, [0.1, 2.86], DOORD(2.3))], (t, F) => {
    for (const s of [0.85, 2.58, 4.1]) for (const y of [lo, hi]) lids(t, F, s, 1.0, y); lids(t, F, 7.95, 1.66, [5.72, 7.4]); lids(t, F, 7.95, 1.66, [8.7, 10.38]); lids(t, F, 7.92, 0.86, [11.72, 12.62]);
    slab(t, F.f, 1.32, 2.72, 1.75, 0.14, 0.3, C.wood, 0); poly(t, F.f, 1.32, 3.72, Array.from({length: 14}, (_, k): [number, number] => [0.36 * Math.cos(k * Math.PI / 7), 0.36 * Math.sin(k * Math.PI / 7)]), 0.05, C.frame, 0); poly(t, F.f, 1.32, 3.72, Array.from({length: 14}, (_, k): [number, number] => [0.28 * Math.cos(k * Math.PI / 7), 0.28 * Math.sin(k * Math.PI / 7)]), 0.09, C.dark, 0);
    longBand(t, F, 2.1, 5.4, 0.02, 1.0, 0.05, C.tile); longBand(t, F, 0.03, 0.55, 0.02, 1.0, 0.05, C.tile); eaves(t, F, 0.04, 5.15, 10.5, 0.62, 5);
    // the blue shop front turns the corner
    longBand(t, F, 5.4, F.len, 0.02, 1.02, 0.07, C.tile); longBand(t, F, 5.4, 5.85, 1.02, 4.8, 0.07, C.tile); longBand(t, F, 9.25, 9.6, 1.02, 4.8, 0.07, C.tile); longBand(t, F, 10.62, F.len, 1.02, 4.8, 0.07, C.tile); longBand(t, F, 5.85, 9.25, 4.45, 4.8, 0.07, C.tile); longBand(t, F, 9.6, 10.62, 4.45, 4.8, 0.07, C.tile); longBand(t, F, 5.4, F.len, 4.8, 4.92, 0.12, C.hard);
    lightRow(t, F, 5.95, 9.15, 3.68, 4.4, 4, {frame: C.iron, light: 'glass'}); lightRow(t, F, 9.68, 10.55, 3.68, 4.4, 1, {frame: C.iron, light: 'glass'}); longBand(t, F, 5.85, F.len, 3.16, 3.56, 0.18, C.hard); slab(t, F.f, 8.45, 2.94, 5.25, 0.13, 0.62, C.white, 0); slab(t, F.f, 8.45, 3.07, 5.25, 0.06, 0.55, C.hard, 0); slab(t, F.f, 7.55, 1.02, 3.35, 0.09, 0.16, C.white, 0);
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 5.95, eaves: 11.55, ridge: 15.2, run: 2.95, rear: 10.78}, 1: {depth: 10, eaves: 12.85, ridge: 14.5, across: true, acrossOnFront: true, rear: 4.5},
  }, {walls: [C.b63, C.b65], roof: C.slate, ledge: C.hard, frame: C.frame, doors: [C.white, C.iron, C.rust]}, [f63, f65, fs], [L0, LS]);
}
