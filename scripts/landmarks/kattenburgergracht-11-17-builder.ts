import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {front, windowKinds} from './canal-monument-row-kit';
import {gableFace, gableSeat, type GableLight, type V2} from './canal-gables';
import {at, dormer, fan, ironRail, joinRow, quayRow, raiseRow, stoop, surround, wallAnchors, type RowSource} from './quay-row-kit';
import source from './kattenburgergracht-11-17-footprints.json';

/**
 * Kattenburgergracht 11-17 (monument row Kattenburgergracht, 2026-12-23): 20 m between the step gable of 9 and the brick school at 19.
 * Measured on rectified municipal panoramas, one for every 5 m (b_20250130_0915_Track09, January 2025), the heights again on the far side
 * of the street (b_20241210_1246_Track01, December 2024). From the left:
 *  - 11: brown gable with a step half way up either side and a square top, over a cream wooden front with two doors;
 *  - 13: brown bell gable with two carved oval lights, round panes over its doors;
 *  - 15 (about 1885): narrow, orange and yellow window heads, three small iron balconies, a dormer behind the cornice;
 *  - 17: white plaster, French windows in brown behind rails, deep white eaves.
 * Rear walls are inferred; the plants before the fronts are left out.
 */
const C = {h11: 'bronze', h13: 'pink', h15: 'red', head: 'gold', h17: 'sandstone', cream: 'ochre', brown: 'brick', leaf: 'green', step: 'blue', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);

export function buildKattenburgergracht1117(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow({...raw, nativeRings: []}, [-4.639, 4.019], [12.52, 13.535]), {L0, P} = q, X = [0, 4.35, 8.31, 12.83, 19.62];
  const rings = ([
    [[0, 0], [4.35, 0], [4.47, -13.22], [0.41, -13.23], [0.39, -12.17]],
    [[4.35, 0], [8.31, 0], [8.43, -13.22], [4.47, -13.22]],
    [[8.31, 0], [12.83, 0], [13.07, -13.22], [8.43, -13.22]],
    [[12.83, 0], [19.62, 0], [19.63, -14.35], [13.11, -14.38], [13.07, -13.22]],
  ] as V2[][]).map(r => r.map(([s, d]) => P(s, d))); joinRow(q, rings, [0, 1, 2, 3]);
  const house = (i: number) => q.house(rings[i], X[i], X[i + 1]);
  const heads = (t: BuildingTools, F: FR, wins: [number, number][], ys: V2[], c: Col) => { for (const [s, w] of wins) for (const y of ys) { surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.1, c, 0.22); } };
  const pui = (t: BuildingTools, F: FR, y: number) => { longBand(t, F, 0, F.len, y, y + 0.14, 0.12, C.cream); longBand(t, F, 0, F.len, y + 0.14, y + 0.24, 0.24, C.cream); longBand(t, F, 0, F.len, y + 0.24, y + 0.34, 0.36, C.cream); };
  /** A gable's outline: the right-hand edge from its foot up, mirrored about the axis. */
  const mirrored = (a: number, right: V2[]): V2[] => [...right.map(([s, y]): V2 => [a + s, y]), ...right.slice().reverse().filter(([s]) => s > 0.001).map(([s, y]): V2 => [a - s, y])];
  /** A stone coping along that edge on both sides. */
  const coping = (t: BuildingTools, F: FR, a: number, edge: V2[]) => { for (const sg of [-1, 1]) for (let k = 0; k + 1 < edge.length; k++) { const p = edge[k], r = edge[k + 1]; if (Math.abs(p[1] - r[1]) < 0.02) slab(t, F.f, a + sg * (p[0] + r[0]) / 2, p[1], Math.abs(p[0] - r[0]) + 0.08, 0.09, 0.54, C.hard, -0.4); } };

  // ---- 11
  const H11 = house(0), l11 = H11.L.L, a11 = l11 / 2, b11: V2[] = [[1.24, 1.32], [l11 - 1.2, 1.16]], y11: V2[] = [[6.76, 8.86], [9.94, 11.62]];
  const f11 = front('s209a', H11.L, [[0.94, C.step], [5.7, C.cream], [99, C.h11]], [...b11.flatMap(([s, w]) => y11.map((y, k) => at(s, w, y, SASHD(4, k ? 3 : 4)))), ...[0.76, 1.86].map(s => at(s, 0.76, [1.0, 4.0], DOORD(2.16))), ...[0.76, 1.86].map(s => at(s, 0.76, [4.24, 5.3], SASHD(1, 1))), at(3.26, 1.42, [1.66, 4.0], SASHD(2, 2)), at(3.26, 1.42, [4.24, 5.3], SASHD(2, 1))], (t, F) => {
    heads(t, F, [b11[0]], y11, C.h11); heads(t, F, [b11[1]], y11, C.h11);
    for (const [s, w] of [[0.18, 0.28], [1.31, 0.26], [2.4, 0.24], [l11 - 0.18, 0.3]]) { slab(t, F.f, s, 0.96, w, 4.5, 0.12, C.cream, 0); for (const y of [3.4, 3.85, 4.3, 4.75]) slab(t, F.f, s, y, w * 0.45, 0.24, 0.04, C.white, 0.12); slab(t, F.f, s, 5.3, w + 0.04, 0.36, 0.22, C.cream, 0); }
    slab(t, F.f, l11 / 2, 4.04, l11 - 0.1, 0.16, 0.09, C.cream, 0); for (const s of [0.76, 1.86]) slab(t, F.f, s, 3.1, 0.78, 0.14, 0.08, C.cream, 0); slab(t, F.f, 3.26, 1.5, 1.5, 0.14, 0.16, C.cream, 0); pui(t, F, 5.6);
    stoop(t, F, 1.3, 0.94, 2.3, 0, {stone: C.step, rail: C.iron}, 0.6); wallAnchors(t, F, [[0.3, 9.1], [2.24, 9.1], [l11 - 0.28, 9.1], [0.3, 11.8], [2.24, 11.8], [l11 - 0.28, 11.8]], C.iron, 0.45);
    const edge: V2[] = [[a11 - 0.02, 11.9], [a11 - 0.02, 13.16], [1.76, 13.16], [1.5, 13.6], [1.26, 14.2], [1.16, 14.62], [1.16, 14.98], [0.82, 14.98], [0.6, 15.6], [0.4, 16.16], [0.34, 16.2], [0.34, 16.68]];
    gableFace(t, F.f, mirrored(a11, edge), 0.42, C.h11, 0.05, [{s: a11, w: 0.98, y: [12.2, 13.52], head: 'flat', cols: 2, rows: 2, frame: C.frame, ring: {w: 0.09, c: C.white}}, {s: a11, w: 0.74, y: [14.02, 14.96], head: 'flat', cols: 1, rows: 1, frame: C.dark, ring: {w: 0.08, c: C.white}}], C.frame);
    coping(t, F, a11, edge); slab(t, F.f, a11, 16.68, 0.8, 0.1, 0.56, C.hard, -0.4); drawHoistBeam(t, F, a11, 15.5, {c: C.cream, reach: 1.3, out: 0.08});
  });

  // ---- 13
  const H13 = house(1), l13 = H13.L.L, a13 = l13 / 2;
  const f13 = front('s209b', H13.L, [[0.94, C.step], [5.7, C.cream], [99, C.h13]], [...[1.08, 2.94].map(s => at(s, 1.24, [9.96, 11.46], SASHD(4, 3))), at(a13, 1.3, [6.84, 9.0], SASHD(4, 4)), ...[0.52, l13 - 0.52].map(s => at(s, 0.56, [6.84, 9.0], SASHD(2, 4))), ...[0.54, 1.56].map(s => at(s, 0.74, [1.0, 3.96], DOORD(2.12))), ...[0.54, 1.56].map(s => at(s, 0.74, [4.22, 5.3], SASHD(2, 2))), at(3.04, 1.44, [1.84, 3.96], SASHD(1, 2)), at(3.04, 1.44, [4.22, 5.3], SASHD(2, 1)), at(3.04, 1.1, [0.1, 0.86], SASHD(2, 1))], (t, F) => {
    heads(t, F, [[1.08, 1.24], [2.94, 1.24]], [[9.96, 11.46]], C.h13); heads(t, F, [[a13, 1.3], [0.52, 0.56], [l13 - 0.52, 0.56]], [[6.84, 9.0]], C.h13);
    for (const [s, w] of [[1.05, 0.2], [2.12, 0.3], [l13 - 0.08, 0.14]]) slab(t, F.f, s, 0.96, w, 4.5, 0.12, C.cream, 0); slab(t, F.f, l13 / 2, 4.0, l13 - 0.1, 0.16, 0.09, C.cream, 0); for (const s of [0.54, 1.56]) { slab(t, F.f, s, 3.08, 0.76, 0.12, 0.08, C.cream, 0); ringSlab(t, F.f, s, 3.58, 0.25, 0.3, 0.05, C.white, -0.11); }
    slab(t, F.f, 3.04, 1.68, 1.54, 0.14, 0.16, C.cream, 0); pui(t, F, 5.56); stoop(t, F, 1.04, 0.96, 1.96, 0, {stone: C.step, rail: C.iron}, 0.6);
    slab(t, F.f, a13, 6.04, 0.5, 0.56, 0.08, C.cream, 0); poly(t, F.f, a13, 6.16, [[-0.1, 0], [0.1, 0], [0.12, 0.3], [0, 0.4], [-0.12, 0.3]], 0.05, C.iron, 0.08); wallAnchors(t, F, [[0.14, 9.3], [1.16, 9.4], [l13 - 1.16, 9.4], [l13 - 0.14, 9.3]], C.iron, 0.45);
    const edge: V2[] = [[a13 - 0.02, 11.7], [a13 - 0.02, 13.04], [1.74, 13.04], [1.44, 13.6], [1.14, 14.3], [0.9, 15.0], [0.72, 15.64], [0.68, 15.86], [0.6, 15.86], ...[0, 1, 2, 3, 4, 5].map((k): V2 => [0.6 * Math.cos(k * Math.PI / 10), 15.86 + 0.44 * Math.sin(k * Math.PI / 10)]).slice(1)], oval = (s: number): GableLight => ({s, w: 0.4, y: [12.86, 13.5], depth: 0.07, head: 'oval', cols: 1, rows: 1, frame: C.dark, ring: {w: 0.12, c: C.white}});
    gableFace(t, F.f, mirrored(a13, edge), 0.42, C.h13, 0.05, [oval(a13 - 1.02), oval(a13 + 1.02), {s: a13, w: 0.88, y: [12.36, 13.62], head: 'flat', cols: 1, rows: 1, frame: C.dark, ring: {w: 0.08, c: C.white}}, {s: a13, w: 0.86, y: [13.98, 14.98], head: 'flat', cols: 1, rows: 1, frame: C.dark, ring: {w: 0.08, c: C.white}}], C.frame);
    coping(t, F, a13, edge.slice(0, 3)); drawHoistBeam(t, F, a13, 15.5, {c: C.cream, reach: 1.2, out: 0.08});
  });

  // ---- 15
  const H15 = house(2), l15 = H15.L.L, a15 = l15 / 2, b15 = [a15 - 1.28, a15 + 1.28], y15: V2[] = [[4.24, 5.8], [6.86, 8.36], [9.46, 10.98]];
  const f15 = front('s209c', H15.L, [[0.9, C.step], [99, C.h15]], [...b15.flatMap(s => y15.map(y => at(s, 0.92, y, SASHD(1, 2)))), ...y15.map(y => at(a15, 0.9, [y[0] - 0.46, y[1]], SASHD(2, 2))), ...b15.map(s => at(s, 0.76, [0.62, 3.08], DOORD(2.04))), at(a15, 1.44, [1.18, 3.08], SASHD(1, 1)), at(a15, 1.24, [0.08, 0.84], SASHD(2, 1))], (t, F) => {
    for (const y of y15) for (const s of [b15[0], a15, b15[1]]) { slab(t, F.f, s, y[1] + 0.02, 1.0, 0.2, 0.06, C.h15, 0); for (let k = 0; k < 7; k++) slab(t, F.f, s - 0.45 + k * 0.15, y[1] + 0.22, 0.09, 0.2, 0.07, C.head, 0); if (s !== a15) slab(t, F.f, s, y[0] - 0.12, 1.06, 0.12, 0.13, C.cream, 0); else { slab(t, F.f, s, y[0] - 0.6, 1.16, 0.12, 0.36, C.cream, 0); ironRail(t, F, s, 1.08, y[0] - 0.46, 0.76, C.iron, 0.26); for (const g of [-1, 1]) slab(t, F.f, s + g * 0.54, y[0] - 0.46, 0.04, 0.8, 0.3, C.iron, 0); } }
    // piers between the windows, the corbelled brick head and the eaves on brackets
    for (const s of [0.12, l15 - 0.12]) slab(t, F.f, s, 4.1, 0.24, 7.6, 0.07, C.h15, 0); longBand(t, F, 0, l15, 11.42, 11.62, 0.1, C.head); for (let k = 0; k < 14; k++) slab(t, F.f, 0.16 + k * (l15 - 0.32) / 13, 11.62, 0.16, 0.22, 0.16, C.h15, 0); longBand(t, F, 0, l15, 11.84, 12.0, 0.2, C.h15); longBand(t, F, 0, l15, 12.0, 12.36, 0.1, C.cream); for (let k = 0; k < 6; k++) slab(t, F.f, 0.2 + k * (l15 - 0.4) / 5, 12.06, 0.11, 0.3, 0.36, C.cream, 0); longBand(t, F, 0, l15, 12.36, 12.74, 0.5, C.cream);
    // the shop front between two stone blocks with small pediments
    longBand(t, F, 0, l15, 3.16, 3.42, 0.14, C.cream); longBand(t, F, 0, l15, 3.42, 3.56, 0.3, C.cream); for (const s of [0.18, l15 - 0.18]) { slab(t, F.f, s, 3.1, 0.34, 0.62, 0.36, C.cream, 0); poly(t, F.f, s, 3.72, [[-0.22, 0], [0.22, 0], [0, 0.34]], 0.38, C.cream, 0); } for (const s of [a15 - 0.8, a15 + 0.8]) slab(t, F.f, s, 0.9, 0.12, 2.26, 0.1, C.cream, 0); slab(t, F.f, a15, 0.98, 1.6, 0.16, 0.16, C.cream, 0); for (const s of b15) { slab(t, F.f, s, 2.62, 0.78, 0.1, 0.08, C.cream, 0); slab(t, F.f, s, 0, 0.94, 0.56, 0.5, C.step, 0); slab(t, F.f, s, 0, 1.0, 0.28, 0.8, C.step, 0); }
    dormer(t, F, a15, 12.74, 1.2, 1.24, {trim: C.white, frame: C.frame, dark: C.dark}, {out: 0}); drawHoistBeam(t, F, a15, 14.1, {c: C.cream, reach: 1.2, out: 0.18});
  });

  // ---- 17
  const H17 = house(3), l17 = H17.L.L, a17 = l17 / 2 + 0.08, b17 = [1.3, l17 - 1.28], y17: V2[] = [[4.36, 5.7], [6.96, 8.34], [9.86, 11.2], [12.7, 14.04]];
  const f17 = front('s209d', H17.L, [[3.02, C.iron], [99, C.h17]], [...b17.flatMap(s => y17.map(y => at(s, 1.16, y, SASHD(2, 1)))), ...y17.map(y => at(a17, 1.32, [y[0] - 0.66, y[1]], SASHD(2, 1))), at(1.12, 1.06, [0.3, 2.9], DOORD(2.1)), at(3.28, 2.9, [1.12, 2.86], SASHD(4, 2)), at(5.52, 1.0, [0.3, 2.9], DOORD(2.1))], (t, F) => {
    for (const y of y17) { for (const s of b17) slab(t, F.f, s, y[0] - 0.1, 1.28, 0.1, 0.12, C.hard, 0); for (const x of [-0.33, 0.33]) { slab(t, F.f, a17 + x, y[0] - 0.6, 0.6, 0.5, 0.05, C.brown, -0.15); for (const g of [-1, 1]) slab(t, F.f, a17 + x + g * 0.26, y[0] - 0.1, 0.08, y[1] - y[0] + 0.04, 0.05, C.brown, -0.15); } ironRail(t, F, a17, 1.44, y[0] - 0.64, 1.0, C.iron, 0.05); slab(t, F.f, a17, y[0] - 0.78, 1.44, 0.1, 0.12, C.hard, 0); }
    longBand(t, F, 0, l17, 3.02, 3.3, 0.14, C.white); longBand(t, F, 0, l17, 3.3, 3.58, 0.1, C.white); for (const s of [0.3, 1.71, 4.92, 6.3]) slab(t, F.f, s, 0.1, 0.12, 2.92, 0.13, C.iron, 0); for (const [s, w] of [[1.12, 1.08], [5.52, 1.02]]) slab(t, F.f, s, 2.36, w, 0.12, 0.08, C.white, 0); slab(t, F.f, 3.28, 0.98, 3.0, 0.14, 0.14, C.white, 0); for (const x of [-1.5, 1.5]) slab(t, F.f, 3.28 + x, 1.12, 0.1, 1.9, 0.08, C.white, 0);
    wallAnchors(t, F, [6.2, 9.0, 11.9].flatMap(y => [0.5, 2.36, 4.66, l17 - 0.4].map((s): V2 => [s, y])), C.iron, 0.9); for (const s of [0.24, l17 - 0.2]) slab(t, F.f, s, 3.6, 0.09, 11.2, 0.09, C.hard, 0);
    longBand(t, F, 0, l17, 14.84, 15.0, 0.4, C.white); longBand(t, F, 0, l17, 15.0, 15.66, 0.62, C.white);
  });

  const seat = (k: number, y: number) => ({across: true, acrossOnFront: true, steps: [gableSeat(P(X[k], 0), P(X[k + 1], 0), y)]});
  raiseRow(b, raw, q, rings, {
    0: {depth: 12.1, eaves: 12.1, ridge: 15.2, ...seat(0, 11.9)}, 1: {depth: 13, eaves: 11.9, ridge: 14.8, ...seat(1, 11.7)}, 2: {depth: 12.6, eaves: 12.5, ridge: 14.2}, 3: {depth: 13.1, eaves: 15.3, ridge: 15.5, run: 3},
  }, {walls: [C.h11, C.h13, C.h15, C.h17], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.leaf, C.leaf, C.leaf, C.brown]}, [f11, f13, f15, f17], [L0]);
}
