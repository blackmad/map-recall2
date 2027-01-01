import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {corniceRun, crest, gableFace, leaf, scrollNeckGable, volute, type V2} from './canal-gables';
import {archBand, at, dormer, entablature, fan, headsAndSills, joinRow, lightRow, quayRow, raiseRow, ribbon, shopBay, shopFrame, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-21-29-footprints.json';

/**
 * Haarlemmerdijk 21-29 (building coverage block F, 2026-12-22): five houses on the south-west side, 23 m, with live shops on the street floor
 * (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front (b_20241211_1256_Track12,
 * December 2024); parts that stand before the wall are brought back to their own distance. From the left:
 *  - 21: red-brown brick, wide white cornice with small blocks, oak shop front;
 *  - 23: bell gable of 1725, five and a half metres wide, a triple loft window, a deep brown awning;
 *  - 25: one floor and a small neck gable between carved scrolls;
 *  - 27: dark grey brick, white cornice on consoles, a tall loft dormer with a pediment;
 *  - 29: one floor, a white balustrade round a twin arched dormer under a crest, blue plinth.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {b21: 'red', b25: 'bronze', b27: 'blue', oak: 'pink', olive: 'green', awning: 'ochre', plinth: 'greyBrick', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), {SASH: SASHO, DOOR: DOORO} = windowKinds(C.oak, C.dark), TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
const arc = (s: number, y: number, rx: number, ry: number, n = 10): V2[] => Array.from({length: n + 1}, (_, k): V2 => [s - rx * Math.cos(k * Math.PI / n), y + ry * Math.sin(k * Math.PI / n)]);
const pins = (b: BuildingTools, F: FR, ss: number[], ys: number[]) => { for (const s of ss) for (const y of ys) { slab(b, F.f, s, y, 0.05, 0.42, 0.06, C.iron, 0); slab(b, F.f, s, y + 0.18, 0.15, 0.05, 0.06, C.iron, 0); } };

export function buildHaarlemmerdijk2129(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [7.43, -2.85], [-9.16, -18.57]), {L0, settle, rings} = q, r4 = raw.nativeRings[4];
  rings[4] = settle([r4[0], r4[1], ...r4.slice(3)]);
  joinRow(q, rings, [0, 1, 2, 3, 4]);
  const X = [0, 5.83, 11.34, 15.23, 19.02, 22.86];

  // ---- 21
  const H21 = q.house(rings[0], X[0], X[1]), b21 = [1.1, 2.68, 4.58], y21 = [pair(3.85, 5.6), pair(6.4, 8.02), pair(8.8, 9.95)];
  const f21 = front('n43', H21.L, [[3.62, C.oak], [99, C.b21]], [...cells(b21, 1.04, y21, SASH(2, 2), 0.12), shopBay(0.35, 2.62, [0.62, 2.72], [2.96, 3.36]), at(3.22, 0.62, [0.12, 2.72], SASHO(1, 2)), at(4.0, 0.62, [0.12, 2.72], SASHO(1, 2)), at(4.86, 0.68, [0.1, 2.72], DOORO(2.2))], (t, F) => {
    shopFrame(t, F, [2.8, 3.42, 3.62], [[2.76, 0.12], [3.61, 0.1], [4.42, 0.12]], {pier: C.oak, fascia: C.oak, cornice: C.oak}, {proj: 0.4}); for (const s of [0.13, F.len - 0.24]) slab(t, F.f, s, 0.02, s < 1 ? 0.24 : 0.44, 2.75, 0.13, C.hard, 0); slab(t, F.f, 1.5, 0.04, 2.35, 0.5, 0.18, C.hard, 0);
    for (const s of b21) for (const [y0, y1] of y21) { fan(t, F, s, y1 + 0.05, 1.04, C.b25, 0.3); slab(t, F.f, s, y0 - 0.1, 1.2, 0.1, 0.12, C.white, 0); } pins(t, F, [0.2, 1.9, 3.6, 5.6], [5.95, 8.2]);
    entablature(t, F, [10.45, 11.0, 11.5], C.white, {proj: 0.55, dentils: 0.15}); dormer(t, F, 2.75, 11.5, 1.1, 0.72, TRIM, {round: true, out: -0.06}); drawHoistBeam(t, F, 2.75, 12.3, {c: C.white, reach: 1.3, out: 0.08});
  });

  // ---- 23: the bell gable of 1725
  const H23 = q.house(rings[1], X[1], X[2]), a23 = 2.78;
  const f23 = front('n43', H23.L, [[4.16, C.olive], [99, C.b21]], [at(0.98, 1.08, [4.75, 6.35], SASHD(2, 2)), at(a23, 1.36, [4.75, 6.35], SASHD(3, 2)), at(4.6, 1.1, [4.75, 6.35], SASHD(2, 2)), at(a23, 1.36, [7.05, 8.22], SASHD(2, 2)), at(1.62, 0.74, [7.25, 8.22], SASHD(1, 2)), at(3.94, 0.74, [7.25, 8.22], SASHD(1, 2)), shopBay(0.45, 3.65, [0.45, 2.75], [2.86, 3.36], 0.86), at(4.3, 0.85, [0.1, 2.7], DOORD(2.15))], (t, F) => {
    longBand(t, F, 0, F.len, 3.85, 3.98, 0.12, C.olive); longBand(t, F, 0, F.len, 3.98, 4.12, 0.26, C.olive); for (const s of [0.16, F.len - 0.2]) { slab(t, F.f, s, 0.02, 0.3, 3.85, 0.1, C.olive, 0); slab(t, F.f, s, 0.02, 0.34, 0.6, 0.14, C.hard, 0); }
    // the awning: a sloping cloth, its front board carries the name
    poly(t, F.f, 2.72, 3.78, [[-2.3, 0], [2.3, 0], [2.3, 0.05], [-2.3, 0.05]], 0.1, C.iron, 0); for (let k = 0; k < 4; k++) slab(t, F.f, 2.72, 3.38 + k * 0.1, 4.75, 0.1, 0.78 - k * 0.19, C.awning, 0); slab(t, F.f, 2.72, 2.84, 4.75, 0.56, 0.06, C.awning, 0.76);
    for (const [s, w, y0, y1] of [[0.98, 1.08, 4.75, 6.35], [a23, 1.36, 4.75, 6.35], [4.6, 1.1, 4.75, 6.35], [a23, 1.36, 7.05, 8.22], [1.62, 0.74, 7.25, 8.22], [3.94, 0.74, 7.25, 8.22]]) { for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 + 0.07), y0 - 0.02, 0.13, y1 - y0 + 0.04, 0.05, C.white, 0); slab(t, F.f, s, y1 + 0.02, w + 0.27, 0.13, 0.05, C.white, 0); slab(t, F.f, s, y0 - 0.14, w + 0.27, 0.12, 0.09, C.white, 0); }
    ribbon(t, F, [[0.4, 6.56], [1.6, 6.68], [a23, 6.72], [4.0, 6.68], [5.1, 6.56]], 0.2, 0.05, C.b25); ribbon(t, F, [[1.2, 8.45], [a23, 8.52], [4.35, 8.45]], 0.14, 0.05, C.b25, 0.05); longBand(t, F, 0, F.len, 6.86, 6.93, 0.04, C.hard); pins(t, F, [0.35, 5.15], [7.3]);
    gableFace(t, F.f, [[0.03, 8.36], [F.len - 0.03, 8.36], [F.len - 0.03, 8.5], [5.0, 8.62], [4.5, 9.05], [4.18, 9.6], [4.02, 10.1], [4.0, 10.42], [3.74, 10.5], [3.6, 10.78], [3.25, 11.0], [a23, 11.05], [2.3, 11.0], [1.96, 10.78], [1.82, 10.5], [1.56, 10.42], [1.54, 10.1], [1.38, 9.6], [1.06, 9.05], [0.56, 8.62], [0.03, 8.5]], 0.35, C.b21, 0.05, [{s: a23, w: 0.8, y: [8.86, 9.86], frame: C.frame, depth: 0.05, ring: {w: 0.12, c: C.white}}]);
    ribbon(t, F, arc(a23, 10.5, 0.92, 0.52), 0.1, 0.46, C.b25, -0.28); for (const sg of [-1, 1] as const) { slab(t, F.f, a23 + sg * 1.08, 10.42, 0.36, 0.1, 0.46, C.b25, -0.28); const s = sg < 0 ? 0.28 : F.len - 0.28; slab(t, F.f, s, 8.5, 0.55, 0.12, 0.42, C.white, -0.26); volute(t, F.f, s, 8.74, 0.14, sg, C.white, {out: 0.05, d: 0.16, back: 0.2}); ribbon(t, F, sg < 0 ? [[0.56, 8.62], [1.06, 9.05], [1.38, 9.6], [1.54, 10.1], [1.56, 10.42]] : [[4.0, 10.42], [4.02, 10.1], [4.18, 9.6], [4.5, 9.05], [5.0, 8.62]], 0.08, 0.42, C.b25, -0.28); } drawHoistBeam(t, F, a23 - 0.05, 10.2, {c: C.hard, reach: 1.1, out: 0.07});
  });

  // ---- 25: the small neck gable
  const H25 = q.house(rings[2], X[2], X[3]), a25 = 1.95;
  const f25 = front('n43', H25.L, [[3.56, C.olive], [99, C.b25]], [at(a25, 2.6, [3.88, 5.1], SASHD(4, 2)), shopBay(0.3, 2.62, [0.78, 2.66], [2.68, 3.02], 0.14), at(3.28, 0.74, [0.1, 2.66], DOORD(2.2))], (t, F) => {
    shopFrame(t, F, [2.68, 3.36, 3.56], [[0.1, 0.18], [2.78, 0.16], [F.len - 0.1, 0.18]], {pier: C.olive, fascia: C.olive, cornice: C.olive}, {proj: 0.24}); lightRow(t, F, 0.25, 3.72, 3.08, 3.32, 7, {frame: C.olive, light: 'glass'}, 0.1); slab(t, F.f, 1.45, 0.04, 2.45, 0.66, 0.09, C.hard, 0);
    for (const s of [a25 - 1.37, a25, a25 + 1.37]) slab(t, F.f, s, 3.86, 0.13, 1.26, 0.06, C.white, 0); slab(t, F.f, a25, 5.12, 2.9, 0.12, 0.06, C.white, 0); slab(t, F.f, a25, 3.74, 2.9, 0.12, 0.1, C.white, 0); fan(t, F, a25, 5.3, 2.7, C.b21, 0.26);
    scrollNeckGable(t, F.f, {x0: 0.05, x1: F.len - 0.05, axis: a25, neckHalf: 0.98, shoulderY: 5.62, clawTopY: 7.0, corniceY: 7.32, corniceH: 0.16, corniceHalf: 1.14, apexY: 8.0, thick: 0.4, crown: 'segment'}, {brick: C.b25, stone: C.white, frame: C.frame, scroll: 0.26, wingTop: 0.16, lights: [{s: a25, w: 0.72, y: [5.78, 6.5], cols: 1, frame: C.dark, depth: 0.05}]});
    for (const sg of [-1, 1]) for (const [s, y, l, a] of [[1.45, 5.75, 0.62, 1.2], [1.6, 5.7, 0.5, 0.6]]) leaf(t, F.f, a25 + sg * s * 0.92, y, l, 0.2, sg > 0 ? Math.PI - a : a, 0.1, C.white, 0.08, 0.2); drawHoistBeam(t, F, a25, 6.95, {c: C.hard, reach: 1.0, out: 0.07});
  });

  // ---- 27: the tall loft dormer
  const H27 = q.house(rings[3], X[3], X[4]), b27 = [0.98, 2.78], y27 = [pair(3.8, 5.6), pair(6.35, 8.08)], a27 = 1.85;
  const f27 = front('n43', H27.L, [[3.5, C.iron], [99, C.b27]], [...cells(b27, 1.02, y27, SASHD(2, 2)), shopBay(0.32, 2.3, [0.6, 2.5], [2.67, 2.97]), at(2.98, 0.84, [0.1, 2.9], DOORD(2.2))], (t, F) => {
    longBand(t, F, 0, F.len, 3.0, 3.4, 0.09, C.iron); longBand(t, F, 0, F.len, 3.4, 3.52, 0.22, C.white); slab(t, F.f, 1.31, 2.54, 2.0, 0.46, 0.09, C.white, 0); for (const s of [0.13, F.len - 0.14]) { slab(t, F.f, s, 0.45, 0.24, 2.6, 0.12, C.white, 0); slab(t, F.f, s, 2.75, 0.26, 0.3, 0.24, C.white, 0); slab(t, F.f, s, 3.3, 0.26, 0.26, 0.28, C.white, 0); slab(t, F.f, s, 0.02, 0.28, 0.43, 0.16, C.plinth, 0); } slab(t, F.f, 1.31, 0.3, 2.1, 0.12, 0.09, C.white, 0); slab(t, F.f, 1.31, 0.02, 2.05, 0.28, 0.1, C.plinth, 0); slab(t, F.f, 1.31, 0.68, 2.05, 0.12, 0.12, C.white, 0);
    for (const s of b27) for (const [y0, y1] of y27) { for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.55, y0, 0.08, y1 - y0, 0.05, C.white, 0); slab(t, F.f, s, y1 + 0.02, 1.18, 0.09, 0.05, C.white, 0); slab(t, F.f, s, y0 - 0.12, 1.22, 0.11, 0.12, C.white, 0); archBand(t, F, s, y1 + 0.14, 1.3, 0.08, C.iron, 0.12, 0.05); } pins(t, F, [0.14, 1.88, 3.64], [5.8, 8.2]);
    entablature(t, F, [8.5, 8.98, 9.42], C.white, {proj: 0.45}); for (const s of [0.2, a27 - 0.05, F.len - 0.2]) { slab(t, F.f, s, 8.35, 0.18, 0.75, 0.24, C.white, 0); leaf(t, F.f, s, 9.05, 0.6, 0.2, -Math.PI / 2, 0.08, C.white, 0.24, 0.1); }
    for (const sg of [-1, 1]) dormer(t, F, a27 + sg * 1.12, 9.42, 0.62, 0.42, TRIM, {flat: true, out: -0.08}); dormer(t, F, a27, 9.42, 1.35, 1.15, TRIM, {flat: true, lights: 2, out: -0.06}); for (const sg of [-1, 1]) slab(t, F.f, a27 + sg * 0.6, 10.3, 0.16, 0.3, 0.16, C.white, 0.02); corniceRun(t, F.f, a27 - 0.95, a27 + 0.95, 10.6, 0.16, 0.36, C.white); poly(t, F.f, a27, 10.76, [[-0.95, 0], [0.95, 0], [0, 0.36]], 1.35, C.white, -1.05); drawHoistBeam(t, F, a27 + 0.05, 10.62, {c: C.hard, reach: 1.5, out: 0.1});
  });

  // ---- 29: the balustrade
  const H29 = q.house(rings[4], X[4], X[5]), b29 = [0.98, 2.58], a29 = 1.75;
  const f29 = front('n43', H29.L, [[3.4, C.white], [99, C.b25]], [...cells(b29, 0.94, [pair(3.72, 5.45)], SASHD(1, 2)), shopBay(0.2, 2.24, [0.55, 2.46], [2.54, 2.86]), at(2.78, 0.76, [0.1, 2.4], DOORD(2.2))], (t, F) => {
    slab(t, F.f, 1.22, 2.5, 2.1, 0.4, 0.09, C.plinth, 0); longBand(t, F, 0, F.len, 3.0, 3.24, 0.08, C.white); longBand(t, F, 0, F.len, 3.24, 3.38, 0.24, C.white); for (const s of [0.09, 2.32, 3.4]) slab(t, F.f, s, 0.02, 0.14, 2.95, 0.09, C.white, 0); slab(t, F.f, 1.22, 0.04, 2.05, 0.62, 0.1, C.plinth, 0); slab(t, F.f, F.len - 0.2, 0.02, 0.38, 1.05, 0.12, C.plinth, 0);
    for (const s of b29) { for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.53, 3.7, 0.11, 1.8, 0.05, C.white, 0); slab(t, F.f, s, 5.48, 1.17, 0.12, 0.06, C.white, 0); slab(t, F.f, s, 3.56, 1.2, 0.13, 0.12, C.white, 0); }
    entablature(t, F, [5.85, 6.22, 6.62], C.white, {proj: 0.52}); for (const s of [0.2, a29, F.len - 0.2]) { slab(t, F.f, s, 5.75, 0.16, 0.58, 0.28, C.white, 0); leaf(t, F.f, s, 6.2, s === a29 ? 1.15 : 0.5, 0.18, -Math.PI / 2, 0.09, C.white, s === a29 ? 0.06 : 0.28, 0.1); }
    for (const [x0, x1] of [[0.08, 1.02], [2.48, F.len - 0.08]]) { const m = (x0 + x1) / 2, w = x1 - x0; slab(t, F.f, m, 6.62, w, 0.09, 0.16, C.white, 0.05); slab(t, F.f, m, 7.12, w, 0.1, 0.18, C.white, 0.04); for (let k = 0; k <= 7; k++) slab(t, F.f, x0 + 0.06 + k * (w - 0.12) / 7, 6.71, k % 7 ? 0.06 : 0.13, 0.41, k % 7 ? 0.07 : 0.16, C.white, k % 7 ? 0.09 : 0.05); }
    gableFace(t, F.f, [[a29 - 0.68, 6.62], [a29 + 0.68, 6.62], [a29 + 0.68, 7.72], [a29 - 0.68, 7.72]], 1.2, C.white, 0.1, [-1, 1].map(sg => ({s: a29 + sg * 0.3, w: 0.46, y: [6.76, 7.52] as [number, number], head: 'round' as const, frame: C.frame, depth: 0.05}))); corniceRun(t, F.f, a29 - 0.76, a29 + 0.76, 7.72, 0.16, 0.24, C.white); crest(t, F.f, a29, 7.88, 0.42, 'palmette', C.white, 0.1); for (const sg of [-1, 1]) leaf(t, F.f, a29 + sg * 0.66, 7.86, 0.34, 0.14, sg > 0 ? 1.2 : 1.94, 0.09, C.white, 0.1, 0.1);
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 9, eaves: 11.45, ridge: 13.4, run: 3}, 1: {depth: 9, eaves: 8.44, ridge: 10.4, run: 3}, 2: {depth: 6, eaves: 5.65, ridge: 7.2, run: 2.5}, 3: {depth: 6, eaves: 9.4, ridge: 11.2, run: 2.5}, 4: {depth: 8, eaves: 6.6, ridge: 9.0, run: 3},
  }, {walls: [C.b21, C.b21, C.b25, C.b27, C.b25], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.oak, C.iron, C.iron, C.iron, C.iron]}, [f21, f23, f25, f27, f29], [L0]);
}
