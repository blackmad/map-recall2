import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {bellGable, gableSeat, scrollNeckGable} from './canal-gables';
import {at, headsAndSills, ironRail, joinRow, quayRow, raiseRow, shopBay, shopFrame, type RowSource} from './quay-row-kit';
import {stripedAwningOn} from './striped-awning-kit';
import source from './haarlemmerdijk-52-58-footprints.json';

/**
 * Haarlemmerdijk 52-58 (building coverage block F, 2026-12-22): four houses on three BAG buildings on the north-east side, 21 m, with live shops
 * on the street floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front
 * (b_20241211_1256_Track12, December 2024); parts that stand before the wall are brought back to their own distance. From the left:
 *  - 58: brown brick bell gable of 1775 with a stone edge, a carved crest and scrolls on the shoulders, green striped awning;
 *  - 56: its twin with a neck gable under a round crown;
 *  - 54: wide neck gable of 1750 with carved wings and a tall crest, a blue-grey loft hatch, a white fascia;
 *  - 52: brick of 1907 with a stepped parapet, two white balconies, a red shop front with a red striped awning.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {b58: 'bronze', b52: 'red', head: 'ochre', hatch: 'blue', paint: 'pink', cream: 'sandstone', awn: 'green', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);
const markies = (b: BuildingTools, F: FR, s0: number, s1: number, y: number, drop: number, proj: number, c: Col) => stripedAwningOn(b, F.f, {head: [[s0, 0.12], [s1, 0.12]], yHead: y, drop, proj, stripe: 0.23, valance: 0.16, scallop: 0.05, cheeks: true, colours: [c, C.white]});

export function buildHaarlemmerdijk5258(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-21.21, -3.07], [-5.81, 11.14]), {L0, P, settle, rings} = q, X = [0, 4.62, 9.57, 15.15, 20.95], r = raw.nativeRings[2];
  // 56 and 58 are two houses on one BAG building: split behind the street
  const M = P(X[1], 0), Z = P(X[1], -9.5), W = P(0, -9.5), E = P(X[2], -9.5);
  rings[2] = settle([r[3], M, Z, W]); rings[3] = settle([M, r[5], E, Z]);
  joinRow(q, rings, [2, 3, 1, 0]);

  // ---- 58: the bell gable
  const H58 = q.house(rings[2], X[0], X[1]), b58 = [0.88, 2.22, 3.78], y58 = [pair(5.0, 6.68), pair(7.55, 8.78)], a58 = 2.26;
  const f58 = front('n223', H58.L, [[4.5, C.cream], [99, C.b58]], [...cells(b58, 0.92, y58, SASHD(2, 2)), shopBay(0.3, 3.3, [0.3, 2.85], [3.98, 4.26], 0.14), at(3.88, 0.8, [0.1, 2.85], DOORD(2.15))], (t, F) => {
    shopFrame(t, F, [3.86, 4.3, 4.48], [[0.12, 0.2], [3.4, 0.1], [F.len - 0.12, 0.2]], {pier: C.cream, fascia: C.cream, cornice: C.cream}, {proj: 0.3}); for (const s of [0.2, 1.1, 2.15, F.len - 0.2]) slab(t, F.f, s, 3.98, 0.14, 0.32, 0.26, C.cream, 0); markies(t, F, 0.1, F.len - 0.1, 3.8, 0.85, 1.0, C.awn);
    for (const s of b58) for (const [y0, y1] of y58) { for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.51, y0, 0.09, y1 - y0, 0.05, C.white, 0); slab(t, F.f, s, y1 + 0.02, 1.12, 0.08, 0.05, C.white, 0); } headsAndSills(t, F, b58, 1.1, [[5.0, 6.8], [7.55, 8.9]], C.head, C.white); longBand(t, F, 0, F.len, 7.12, 7.2, 0.04, C.head);
    bellGable(t, F.f, {x0: 0.03, x1: F.len - 0.03, axis: a58, neckHalf: 0.76, shoulderY: 9.62, clawTopY: 10.95, corniceY: 11.3, corniceH: 0.13, corniceHalf: 1.0, apexY: 12.2, thick: 0.4, crown: 'segment'}, {brick: C.b58, stone: C.white, frame: C.frame, footY: 9.2, crest: {kind: 'palmette', h: 0.75}, feet: {kind: 'scroll', r: 0.27}, headIn: 0.12, band: 0.15, lights: [{s: a58, w: 0.78, y: [9.45, 10.4], cols: 2, frame: C.frame, depth: 0.05, ring: {w: 0.1, c: C.white}}]});
    drawHoistBeam(t, F, a58 + 0.05, 11.35, {c: C.hard, reach: 1.1, out: 0.07});
  });

  // ---- 56: the twin with a neck gable
  const H56 = q.house(rings[3], X[1], X[2]), b56 = [0.95, 2.34, 4.02], a56 = 2.46;
  const f56 = front('n223', H56.L, [[4.5, C.cream], [99, C.b58]], [...cells(b56, 0.95, y58, SASH(2, 2)), shopBay(0.25, 1.62, [0.3, 2.85]), at(2.1, 0.8, [0.1, 2.85], DOORD(2.15)), shopBay(2.6, 4.62, [0.3, 2.85], [3.98, 4.26], 0.14)], (t, F) => {
    shopFrame(t, F, [3.86, 4.3, 4.48], [[0.1, 0.18], [1.66, 0.08], [2.55, 0.08], [F.len - 0.14, 0.24]], {pier: C.cream, fascia: C.cream, cornice: C.cream}, {proj: 0.3}); for (const s of [0.18, 1.2, 2.3, F.len - 0.2]) slab(t, F.f, s, 3.98, 0.14, 0.32, 0.26, C.cream, 0); markies(t, F, 0.08, F.len - 0.1, 3.8, 0.85, 1.0, C.awn);
    headsAndSills(t, F, b56, 0.98, y58, C.head, C.white); longBand(t, F, 0, F.len, 7.12, 7.2, 0.04, C.head);
    scrollNeckGable(t, F.f, {x0: 0.03, x1: F.len - 0.03, axis: a56, neckHalf: 0.98, shoulderY: 9.62, clawTopY: 11.2, corniceY: 11.62, corniceH: 0.18, corniceHalf: 1.2, apexY: 12.4, thick: 0.4, crown: 'segment'}, {brick: C.b58, stone: C.white, frame: C.frame, footY: 9.2, scroll: 0.26, wingTop: 0.16, shell: true, lights: [{s: a56, w: 0.74, y: [9.5, 10.35], cols: 2, frame: C.frame, depth: 0.05, ring: {w: 0.1, c: C.white}}]});
    drawHoistBeam(t, F, a56 + 0.02, 11.3, {c: C.hard, reach: 1.1, out: 0.07});
  });

  // ---- 54: the wide neck gable
  const H54 = q.house(rings[1], X[2], X[3]), b54 = [0.98, 2.68, 4.6], y54 = [pair(5.0, 6.72), pair(7.6, 9.0)], a54 = 2.74;
  const f54 = front('n223', H54.L, [[4.52, C.iron], [99, C.b58]], [...cells(b54, 1.04, y54, SASHD(2, 2)), shopBay(0.55, 3.25, [0.8, 3.78], [3.98, 4.36]), at(4.4, 0.95, [0.1, 2.75], DOORD(2.2))], (t, F) => {
    longBand(t, F, 0.35, F.len - 0.3, 3.92, 4.46, 0.1, C.white); longBand(t, F, 0.35, F.len - 0.3, 4.46, 4.54, 0.2, C.white); for (const s of [0.18, F.len - 0.16]) { slab(t, F.f, s, 0.02, 0.32, 3.9, 0.06, C.head, 0); slab(t, F.f, s, 3.92, 0.3, 0.7, 0.16, C.b52, 0); } for (const s of [0.46, 3.36]) slab(t, F.f, s, 0.02, 0.12, 3.86, 0.12, C.iron, 0); slab(t, F.f, 1.9, 0.04, 2.8, 0.72, 0.12, C.iron, 0); slab(t, F.f, 4.35, 2.8, 1.6, 0.1, 0.1, C.white, 0); poly(t, F.f, 4.35, 2.95, [[-0.75, 0], [0.75, 0], [0.75, 0.75], [-0.75, 0.75]], 0.05, C.dark, 0);
    for (const s of b54) for (const [y0, y1] of y54) { for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.57, y0, 0.1, y1 - y0, 0.05, C.white, 0); slab(t, F.f, s, y1 + 0.02, 1.24, 0.08, 0.05, C.white, 0); } headsAndSills(t, F, b54, 1.22, [[5.0, 6.84], [7.6, 9.12]], C.head, C.white); longBand(t, F, 0, F.len, 7.18, 7.26, 0.04, C.head); longBand(t, F, 0, F.len, 9.44, 9.52, 0.04, C.head);
    scrollNeckGable(t, F.f, {x0: 0.03, x1: F.len - 0.03, axis: a54, neckHalf: 1.2, shoulderY: 9.75, clawTopY: 12.05, corniceY: 12.35, corniceH: 0.32, corniceHalf: 1.48, apexY: 13.55, thick: 0.4, crown: 'segment'}, {brick: C.b58, stone: C.white, frame: C.frame, footY: 9.55, scroll: 0.36, wingTop: 0.2, crest: {kind: 'palmette', h: 1.15}, lights: [{s: a54, w: 1.08, y: [9.98, 11.02], cols: 2, frame: C.hatch, glass: C.hatch, depth: 0.05, ring: {w: 0.09, c: C.white}, sill: C.white}]});
    poly(t, F.f, a54, 12.7, Array.from({length: 13}, (_, k): [number, number] => [1.05 * Math.cos(k * Math.PI / 12), 0.5 * Math.sin(k * Math.PI / 12)]), 0.05, C.b58, 0.05);
    drawHoistBeam(t, F, a54 + 0.05, 12.2, {c: C.hard, reach: 1.2, out: 0.07}); for (const s of [1.75, 3.6]) slab(t, F.f, s, 9.2, 0.05, 0.3, 0.06, C.iron, 0);
  });

  // ---- 52: the stepped parapet of 1907
  const H52 = q.house(rings[0], X[3], X[4]), b52 = [1.14, 4.6], a52 = 2.86, w52 = [[4.95, 6.52], [7.68, 9.38]] as [number, number][];
  const f52 = front('n223', H52.L, [[4.05, C.paint], [99, C.b52]], [...cells(b52, 1.0, w52, SASH(1, 2)), at(a52, 1.36, [4.74, 6.62], SASH(2, 2)), at(a52, 1.36, [7.42, 9.38], SASH(2, 2)), shopBay(0.55, 3.9, [0.5, 2.85], [3.62, 3.94], 0.16), at(4.62, 0.9, [0.1, 2.85], DOORD(2.15))], (t, F) => {
    longBand(t, F, 0, F.len, 3.52, 3.98, 0.12, C.paint); longBand(t, F, 0, F.len, 3.98, 4.08, 0.22, C.paint); for (const s of [0.2, F.len - 0.2]) { slab(t, F.f, s, 0.02, 0.34, 4.1, 0.16, C.paint, 0); slab(t, F.f, s, 4.12, 0.4, 0.26, 0.26, C.paint, 0); slab(t, F.f, s, 3.02, 0.2, 0.26, 0.22, C.white, 0.16); } for (const s of [0.46, 4.05, 5.18]) slab(t, F.f, s, 0.02, 0.12, 3.5, 0.1, C.paint, 0); slab(t, F.f, 2.2, 0.04, 3.4, 0.42, 0.14, C.paint, 0); markies(t, F, 0.42, F.len - 0.42, 3.52, 0.95, 1.0, C.paint);
    for (const s of b52) for (const [y0, y1] of w52) { slab(t, F.f, s, y0 - 0.14, 1.24, 0.12, 0.14, C.hard, 0); slab(t, F.f, s, y1 + 0.06, 1.3, 0.24, 0.06, C.hard, 0); slab(t, F.f, s, y1 + 0.3, 0.9, 0.1, 0.08, C.hard, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.72, y1 - 0.2, 0.2, 0.16, 0.05, C.hard, 0); }
    for (const [y0, y1] of [[4.62, 6.62], [7.3, 9.38]]) { slab(t, F.f, a52, y1 + 0.06, 1.7, 0.26, 0.06, C.hard, 0); slab(t, F.f, a52, y0 - 0.12, 1.75, 0.13, 0.62, C.hard, 0); slab(t, F.f, a52, y0 - 0.32, 1.5, 0.2, 0.42, C.hard, 0); ironRail(t, F, a52, 1.68, y0 + 0.03, 0.88, C.white, 0.54); for (const sg of [-1, 1]) for (const o of [0.03, 0.88]) slab(t, F.f, a52 + sg * 0.82, y0 + o, 0.05, 0.05, 0.55, C.white, 0.01); }
    longBand(t, F, 0, F.len, 9.98, 10.12, 0.14, C.head); longBand(t, F, 0, F.len, 10.12, 10.34, 0.24, C.b52); longBand(t, F, 0, F.len, 10.34, 10.44, 0.3, C.hard); for (const s of [0.26, 1.88, 3.76, F.len - 0.28]) { slab(t, F.f, s, 9.92, 0.44, 0.98, 0.34, C.b52, 0); slab(t, F.f, s, 10.9, 0.52, 0.12, 0.44, C.hard, -0.04); } poly(t, F.f, a52, 9.9, [[-0.16, 0], [0.16, 0], [0, 0.95]], 0.36, C.hard, 0);
  });

  const seat = (x0: number, a: number, h: number, y: number) => gableSeat(P(x0 + a - h, 0), P(x0 + a + h, 0), y);
  raiseRow(b, raw, q, rings, {
    2: {depth: 9.5, eaves: 9.6, ridge: 11.6, run: 3.5, steps: [seat(X[0], a58, 0.7, 9.22)]}, 3: {depth: 9.5, eaves: 9.6, ridge: 11.6, run: 3.5, steps: [seat(X[1], a56, 0.7, 9.22)]}, 1: {depth: 9, eaves: 9.7, ridge: 12.2, run: 3.5, steps: [seat(X[2], a54, 0.8, 9.57)]}, 0: {depth: 9, eaves: 10.35, ridge: 10.42, run: 2},
  }, {walls: [C.b52, C.b58, C.b58, C.b58], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.iron, C.iron, C.paint]}, [f58, f56, f54, f52], [L0]);
}
