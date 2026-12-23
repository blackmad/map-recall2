import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {gableFace, type V2} from './canal-gables';
import {cantedBayOn} from './canted-bay-kit';
import {archBand, at, fan, ironRail, joinRow, lightRow, quayRow, raiseRow, ribbon, shopBay, shopFrame, type RowSource} from './quay-row-kit';
import source from './damstraat-18-20-footprints.json';

/**
 * Damstraat 18-20 (building coverage block F, 2026-12-22): two brick fronts of about 1895 beside the alley, 8.5 m, with live shops on the street floor (David's yes of 22 December 2026).
 * Measured on rectified municipal panoramas, one for every 5 m of front (recording_2025-06-16_06-42-40, June 2025, 5.2 m away, at the scale
 * where neighbouring photos agree, 0.94); parts that stand before the wall are brought back to their own distance. From the left:
 *  - 20: red brick, a white timber oriel under an iron balcony, tall curved windows at the corner of the alley (drawn flat), clipped gable with a
 *    round window, yellow stained glass over a red-brown shop front;
 *  - 18: purple-red brick with white blocks, wide windows under hanging brick arches, a gable with stepped shoulders.
 *  - 20's side on the alley (Pieter Jacobszdwarsstraat; recording_2025-06-16_06-42-40_02264 and b_20250108_1349_Track25_Sphere_00021): red brick at the
 *    corner, dark brown brick behind it, one column of windows every 3.8 m, and the shop front running 4 m round the corner. The last column
 *    towards the court is out of sight and repeats the others.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {b20: 'red', b18: 'pink', sand: 'sandstone', oak: 'gold', stained: 'ochre', doors: 'green', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', brown: 'greyBrick', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD} = windowKinds(C.dark, C.dark);

export function buildDamstraat1820(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [7.503, -6.755], [-0.046, -10.775]), {L0, rings} = q; joinRow(q, rings, [0, 1]);
  // the alley wall bends 7 cm at a third of its length: one straight wall here, the brown brick 6 cm behind the red of the corner
  const corner = rings[0].find(p => Math.hypot(p[0] - 7.503, p[1] + 6.755) < 0.05)! as [number, number], back: [number, number] = [-1.85, 11.22], alley = line(back, corner), cut = [0, 1].map(k => Math.round((back[k] + alley.U[k] * 15.9) * 1000) / 1000) as [number, number], cutIn = [0, 1].map(k => Math.round((cut[k] - alley.N[k] * 0.06) * 1000) / 1000) as [number, number];
  rings[0] = rings[0].flatMap(p => p === corner ? [cutIn, cut, p] : Math.hypot(p[0] - 1.29, p[1] - 5.23) < 0.05 || Math.hypot(p[0] - 5.43, p[1] + 2.88) < 0.1 ? [] : [p]);

  // ---- 20: the oriel
  const H20 = q.house(rings[0], 0, 4.45), a20 = 2.78;
  const f20 = front('n28', H20.L, [[4.75, C.oak], [99, C.b20]], [at(0.68, 0.66, [4.95, 7.15], SASH(1, 2), {head: {spring: 6.9, segmental: true}}), at(0.68, 0.66, [8.35, 9.95], SASH(1, 2), {head: {spring: 9.62, segmental: true}}), at(0.75, 0.74, [11.1, 13.0], SASH(2, 3)), at(1.94, 0.72, [11.1, 13.0], SASH(2, 3)), at(2.78, 0.8, [11.1, 13.0], SASH(2, 3)), at(3.62, 0.72, [11.1, 13.0], SASH(2, 3)), at(a20, 2.3, [7.8, 9.95], SASH(4, 2)), shopBay(0.35, 4.15, [0.12, 2.6], [2.68, 2.98], 0.16)], (t, F) => {
    shopFrame(t, F, [2.64, 3.0, 3.12], [[0.14, 0.26], [F.len - 0.13, 0.24]], {pier: C.oak, fascia: C.oak, cornice: C.oak}, {proj: 0.4}); lightRow(t, F, 0.4, 4.1, 3.16, 4.1, 4, {frame: C.oak, light: C.stained}); longBand(t, F, 0, F.len, 4.15, 4.3, 0.2, C.oak); longBand(t, F, 0, F.len, 4.3, 4.75, 0.06, C.hard);
    cantedBayOn(t, F.f, {plan: {t: a20, base: 2.75, front: 2.05, out: 0.6}, body: [4.6, 7.5], colours: {wall: C.white, trim: C.white, glass: 'glass', frame: C.white}, windows: [{y0: 4.85, y1: 7.2, cols: 4, rows: 2, rowWeights: [2.6, 1], sideCols: 1, margin: 0.1, out: 0.02}], bands: [{y: 4.6, h: 0.14, d: 0.08, colour: C.white}, {y: 7.32, h: 0.16, d: 0.12, colour: C.white}]});
    for (const s of [1.75, 2.44, 3.12, 3.8]) poly(t, F.f, s, 4.1, [[-0.05, 0], [0.05, 0], [0.05, 0.5], [-0.05, 0.5]], 0.45, C.sand, 0);
    slab(t, F.f, a20, 7.5, 2.95, 0.16, 0.78, C.sand, 0); ironRail(t, F, a20, 2.6, 7.7, 0.8, C.iron, 0.66); for (const sg of [-1, 1]) { slab(t, F.f, a20 + sg * 1.4, 7.66, 0.2, 0.95, 0.24, C.sand, 0.52); slab(t, F.f, a20 + sg * 1.4, 7.75, 0.05, 0.72, 0.5, C.iron, 0.02); slab(t, F.f, a20 + sg * 1.46, 6.7, 0.18, 0.8, 0.4, C.sand, 0); }
    for (const [y0, y1] of [[4.95, 7.0], [8.35, 9.75]]) { slab(t, F.f, 0.68, y0 - 0.12, 0.85, 0.12, 0.16, C.white, 0); archBand(t, F, 0.68, y1 - 0.02, 0.8, 0.32, C.sand, 0.18, 0.1); } longBand(t, F, 0.05, 1.25, 7.55, 7.95, 0.14, C.sand); longBand(t, F, 0, F.len, 10.6, 10.74, 0.12, C.sand); for (const s of [1.6, 2.9, 4.1]) slab(t, F.f, s, 10.8, 0.1, 0.24, 0.05, C.iron, 0);
    slab(t, F.f, 0.75, 10.98, 0.86, 0.1, 0.12, C.iron, 0); slab(t, F.f, a20, 10.98, 2.6, 0.1, 0.12, C.iron, 0); fan(t, F, 0.75, 13.0, 0.74, C.b20, 0.2);
    longBand(t, F, 0.34, 1.35, 13.35, 13.5, 0.14, C.white); longBand(t, F, 0.34, 1.35, 13.5, 13.95, 0.24, C.white); slab(t, F.f, 0.17, 4.75, 0.3, 9.6, 0.1, C.b20, 0); slab(t, F.f, 0.17, 14.35, 0.38, 0.14, 0.2, C.sand, 0); for (const [y, w] of [[14.49, 0.05], [14.75, 0.3], [14.95, 0.18]] as const) slab(t, F.f, 0.17, y, w, w < 0.1 ? 0.75 : 0.05, 0.05, C.iron, 0.08);
    ribbon(t, F, Array.from({length: 9}, (_, k): V2 => [a20 - 1.3 * Math.cos(k * Math.PI / 8), 13.4 + 0.45 * Math.sin(k * Math.PI / 8)]), 0.14, 0.14, C.sand, 0.0);
    gableFace(t, F.f, [[1.4, 13.95], [4.2, 13.95], [4.2, 14.95], [3.3, 16.05], [2.28, 16.05], [1.4, 14.95]], 0.35, C.b20, 0.05, [{s: a20, w: 0.82, y: [14.2, 15.2], head: 'round', cols: 2, frame: C.frame, ring: {w: 0.1, c: C.white}}]); archBand(t, F, a20, 14.95, 0.98, 0.5, C.b20, 0.16, 0.08, 0.05);
    for (const pts of [[[1.38, 14.95], [2.26, 16.07]], [[2.26, 16.07], [3.32, 16.07]], [[3.32, 16.07], [4.22, 14.95]]] as V2[][]) ribbon(t, F, pts, 0.12, 0.5, C.white, -0.36); for (const s of [1.78, 3.8]) { slab(t, F.f, s, 14.3, 0.26, 0.6, 0.05, C.dark, 0.05); archBand(t, F, s, 14.9, 0.32, 0.14, C.sand, 0.09, 0.1, 0.05); }
  });

  // ---- 20's side on the alley
  const LA = line(back, cutIn), LC = line(cut, corner), up: [number, number][] = [[8.46, 10.4], [11.42, 13.2]], cols = [2.75, 6.5, 10.3, 14.15];
  const trim = (t: BuildingTools, F: Parameters<typeof shopFrame>[1], ss: number[], brick: Col) => { for (const s of ss) { for (const [y0, y1] of up) { slab(t, F.f, s, y0 - 0.12, 1.2, 0.12, 0.13, C.iron, 0); archBand(t, F, s, y1 + 0.02, 1.1, 0.16, brick, 0.24, 0.05); } slab(t, F.f, s, 5.36, 2.5, 0.12, 0.13, C.iron, 0); slab(t, F.f, s, 7.56, 2.5, 0.12, 0.09, C.white, 0); } longBand(t, F, 0, F.len, 13.56, 13.86, 0.14, C.white); };
  const wide = (s: number) => [at(s - 0.87, 0.5, [5.5, 7.54], SASH(1, 2)), at(s, 1.12, [5.5, 7.54], SASH(2, 2)), at(s + 0.87, 0.5, [5.5, 7.54], SASH(1, 2))];
  const sideWall = front('n118', LA, [[99, C.brown]], [...cols.flatMap(s => [...wide(s), ...up.map(y => at(s, 1.0, y, SASH(1, 2)))]), at(14.15, 2.2, [3.35, 4.5], SASH(3, 1)), at(10.4, 2.1, [0.12, 4.4], DOOR(2.9)), at(6.5, 1.1, [0.12, 2.9], DOOR(2.2)), at(2.75, 1.6, [1.3, 3.2], SASH(2, 2))], (t, F) => trim(t, F, cols, C.brown));
  const sideShop = front('n118', LC, [[4.75, C.oak], [99, C.b20]], [...wide(1.9), ...up.map(y => at(1.9, 1.0, y, SASH(1, 2))), at(1.35, 2.0, [0.5, 2.6], SASH(2, 1)), at(3.3, 1.2, [0.5, 2.6], SASH(1, 1))], (t, F) => {
    trim(t, F, [1.9], C.b20); shopFrame(t, F, [2.64, 3.0, 3.12], [[0.14, 0.26], [2.53, 0.2]], {pier: C.oak, fascia: C.oak, cornice: C.oak}, {proj: 0.4, x1: F.len - 0.02}); lightRow(t, F, 0.35, 2.45, 3.3, 4.2, 3, {frame: C.oak, light: C.stained}); lightRow(t, F, 2.75, 4.05, 3.3, 4.2, 1, {frame: C.oak, light: C.stained}); longBand(t, F, 0, F.len - 0.02, 4.35, 4.75, 0.06, C.hard);
  });

  // ---- 18: hanging arches
  const H18 = q.house(rings[1], 4.45, 8.55), a18 = 2.02, b18 = [0.7, 2.02, 3.34];
  const f18 = front('n28', H18.L, [[4.78, C.iron], [99, C.b18]], [at(0.92, 0.62, [4.95, 6.95], SASHD(1, 2)), at(2.02, 1.4, [4.95, 6.95], SASH(2, 2)), at(3.12, 0.62, [4.95, 6.95], SASHD(1, 2)), at(0.96, 0.62, [7.92, 9.85], SASH(1, 2)), at(2.05, 1.38, [7.92, 9.85], SASH(2, 2)), at(3.14, 0.62, [7.92, 9.85], SASH(1, 2)), ...[0.66, 0.84, 0.66].map((w, i) => at(b18[i], w, [11.12, i === 1 ? 13.0 : 12.8], SASH(1, 2), {head: {spring: (i === 1 ? 13.0 : 12.8) - 0.32, segmental: true}})), shopBay(0.35, 3.75, [0.12, 3.35], [3.95, 4.55])], (t, F) => {
    shopFrame(t, F, [3.4, 4.7, 4.8], [[0.15, 0.28], [F.len - 0.14, 0.26]], {pier: C.iron, fascia: C.iron, cornice: C.hard}, {proj: 0.16});
    for (const [i, s] of b18.entries()) { const w = [0.66, 0.84, 0.66][i], y1 = i === 1 ? 13.0 : 12.8; archBand(t, F, s, y1 - 0.26, w + 0.12, 0.36, C.b18, 0.26, 0.09); slab(t, F.f, s, 11.0, w + 0.2, 0.11, 0.13, C.iron, 0); }
    for (const [y, r] of [[7.02, 0.55], [9.95, 0.68]] as const) { longBand(t, F, 0.6, 3.5, y, y + 0.12, 0.12, C.iron); ribbon(t, F, Array.from({length: 11}, (_, k): V2 => [a18 - 1.42 * Math.cos(k * Math.PI / 10), y + 0.14 + r * Math.pow(Math.sin(k * Math.PI / 10), 0.6)]), 0.2, 0.12, C.b18, 0); for (let k = -2; k <= 2; k++) poly(t, F.f, a18 + k * 0.24, y + r - 0.32, [[-0.05, 0], [0.05, 0], [0.1, 0.34], [-0.1, 0.34]], 0.16, C.b18, 0); }
    longBand(t, F, 0, F.len, 7.72, 7.86, 0.16, C.iron); for (const y of [6.1, 7.2, 9.05, 9.95, 10.95, 12.55]) for (const [x0, x1] of [[0.02, y > 10.5 ? 0.3 : 0.46], [y > 10.5 ? F.len - 0.3 : F.len - 0.46, F.len - 0.02]]) longBand(t, F, x0, x1, y, y + 0.14, 0.05, C.white); for (const y of [12.55, 13.35]) for (const s of [1.33, 2.71]) slab(t, F.f, s, y, 0.34, 0.14, 0.05, C.white, 0);
    for (const [x0, x1] of [[0.02, 0.92], [F.len - 0.92, F.len - 0.02]]) { longBand(t, F, x0, x1, 13.98, 14.1, 0.14, C.iron); longBand(t, F, x0, x1, 14.1, 14.32, 0.24, C.white); archBand(t, F, (x0 + x1) / 2 + (x0 < 1 ? 0.1 : -0.1), 13.45, 0.42, 0.3, C.b18, 0.12, 0.09); }
    const e = F.len - 0.03, gb: V2[] = [[0.03, 14.32], [e, 14.32], [e, 14.62], [e - 0.35, 14.62], [e - 0.75, 14.98], [a18 + 0.78, 15.28], [a18 + 0.78, 16.2], [a18, 16.72], [a18 - 0.78, 16.2], [a18 - 0.78, 15.28], [0.78, 14.98], [0.38, 14.62], [0.03, 14.62]];
    gableFace(t, F.f, gb, 0.35, C.b18, 0.05, [{s: a18, w: 0.62, y: [14.42, 15.3], head: 'round', frame: C.frame, depth: 0.08, ring: {w: 0.08, c: C.white}}]); archBand(t, F, a18, 15.05, 0.8, 0.42, C.b18, 0.2, 0.1, 0.05); for (const sg of [-1, 1]) { ribbon(t, F, sg < 0 ? [[a18 - 0.86, 16.16], [a18, 16.74]] : [[a18, 16.74], [a18 + 0.86, 16.16]], 0.1, 0.5, C.hard, -0.36); for (const y of [14.5, 15.15]) slab(t, F.f, a18 + sg * 0.62, y, 0.28, 0.13, 0.05, C.white, 0.05); slab(t, F.f, a18 + sg * 1.98, 14.6, 0.14, 0.4, 0.3, C.b18, -0.25); }
    drawHoistBeam(t, F, a18 + 0.12, 16.02, {c: C.iron, reach: 1.7, out: 0.06});
  });

  raiseRow(b, raw, q, rings, {0: {depth: 8.1, eaves: 13.9, ridge: 15.6, run: 3.5}, 1: {depth: 9, eaves: 14.3, ridge: 15.9, run: 3.5}},
    {walls: [C.b20, C.b18], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.oak]}, [f20, sideWall, sideShop, f18], [L0, LA, LC]);
}
