import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {gableFace, gableSeat, type V2} from './canal-gables';
import {at, dormer, entablature, fan, ironRail, joinRow, leafOver, lightRow, quayRow, raiseRow, shopBay, surround, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-144-150-footprints.json';

/**
 * Haarlemmerdijk 144-150 (building coverage block F, 2026-12-22): four fronts on the north-east side, 16.2 m, with live shops on the street
 * floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front (b_20241211_1256_Track12,
 * December 2024); parts that stand before the wall are brought back to their own distance. From the left:
 *  - 150: bright red brick of 1997, a white attic under metal ribs, a white shop front;
 *  - 148: dark grey brick, french windows behind glass, a tall white glazed hall on the street (one BAG building with 150);
 *  - 146: red-brown brick with stone bands, carved pediments and a carved cornice with a big dormer, a black curved shop front (drawn flat);
 *  - 144: dark brown brick, a cut-off gable with a three-part loft window and a white box under the hoist.
 * The climbing plants are left out. Rear walls are inferred.
 */
const C = {b150: 'red', b148: 'greyBrick', b146: 'bronze', b144: 'pink', stone: 'sandstone', pui: 'blue', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), TRIM = {trim: C.white, frame: C.frame, dark: C.dark};

export function buildHaarlemmerdijk144150(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-10.4, 7.203], [1.47, 18.193]), {L0, P, rings, settle} = q, B0 = [-0.0, 7.61, 11.83, 16.18], X = [0, 4.74, B0[1], B0[2], B0[3]];
  // 150 and 148 are one BAG building: split behind the street
  const dOf = (p: number[]) => (p[0] - L0.A[0]) * L0.N[0] + (p[1] - L0.A[1]) * L0.N[1], sOf = (p: number[]) => (p[0] - L0.A[0]) * L0.U[0] + (p[1] - L0.A[1]) * L0.U[1], deep = Math.min(...rings[0].map(dOf)), d0 = rings[0].map(dOf).filter(d => d > -0.5)[0], r0 = Math.min(...rings[0].filter(p => dOf(p) < -8).map(sOf)), r1 = Math.max(...rings[0].filter(p => dOf(p) < -8).map(sOf)), kx = r0 + (r1 - r0) * X[1] / X[2];
  rings[3] = settle([P(X[1], d0), P(X[2], d0), P(r1, deep), P(kx, deep)]); rings[0] = settle([P(0, d0), P(X[1], d0), P(kx, deep), P(r0, deep)]);
  joinRow(q, rings, [0, 3, 1, 2]);

  // ---- 150
  const H150 = q.house(rings[0], X[0], X[1]), b150 = [1.32, 3.4], y150 = [pair(4.36, 5.8), pair(6.96, 8.34), pair(9.66, 10.96)];
  const f150 = front('n223', H150.L, [[3.2, C.white], [99, C.b150]], [...cells(b150, 1.42, y150, SASH(2, 1)), at(1.1, 0.96, [0.1, 2.94], DOOR(2.1)), shopBay(2.06, 4.1, [0.52, 2.86], [2.92, 3.14])], (t, F) => {
    longBand(t, F, 0, F.len, 3.16, 3.3, 0.2, C.white); slab(t, F.f, 3.08, 0.44, 2.16, 0.08, 0.14, C.white, 0); for (const s of [0.2, 1.84, F.len - 0.22]) slab(t, F.f, s, 0.03, 0.26, 3.1, 0.07, C.white, 0);
    for (const s of b150) for (const [y0, y1] of y150) { slab(t, F.f, s, y1, 1.5, 0.12, 0.08, C.hard, 0); slab(t, F.f, s, y0 - 0.12, 1.5, 0.1, 0.12, C.hard, 0); slab(t, F.f, s, y0 + 0.2, 1.42, 0.04, 0.05, C.iron, 0.02); }
    longBand(t, F, 0, F.len, 12.02, 13.06, 0.07, C.white); for (const s of [0.24, F.len - 0.24]) slab(t, F.f, s, 12.1, 0.4, 0.86, 0.12, C.hard, 0); for (let k = 0; k < 4; k++) slab(t, F.f, 0.92 + k * 0.97, 13.06, 0.78, 0.28, 0.08, C.dark, 0); for (let k = 0; k < 4; k++) longBand(t, F, 0, F.len, 13.36 + k * 0.15, 13.46 + k * 0.15, 0.16, C.hard);
  });

  // ---- 148
  const H148 = q.house(rings[3], X[1], X[2]), a148 = 1.42;
  const f148 = front('n223', H148.L, [[5.7, C.white], [99, C.b148]], [at(a148, 1.24, [6.42, 8.4], SASH(2, 1)), at(a148, 1.24, [9.02, 11.0], SASH(2, 1)), at(0.72, 1.0, [2.36, 5.5], SASHD(1, 2)), at(1.94, 1.0, [2.36, 5.5], SASHD(1, 2)), at(0.72, 1.0, [0.1, 2.24], DOORD(2.05)), at(1.94, 1.0, [0.62, 2.24], SASHD(1, 1))], (t, F) => {
    longBand(t, F, 0, F.len, 5.68, 5.8, 0.16, C.white); for (const y of [6.42, 9.02]) { slab(t, F.f, a148, y - 0.1, 1.44, 0.1, 0.16, C.hard, 0); slab(t, F.f, a148, y + 1.98, 1.36, 0.12, 0.08, C.hard, 0); slab(t, F.f, a148, y + 0.9, 1.34, 0.05, 0.1, C.white, 0.02); slab(t, F.f, a148, y + 0.02, 1.3, 0.86, 0.03, 'glass', 0.06); }
    entablature(t, F, [11.36, 12.1, 12.86], C.white, {proj: 0.6}); slab(t, F.f, F.len - 0.12, 5.9, 0.1, 5.4, 0.12, C.white, 0);
  });

  // ---- 146
  const H146 = q.house(rings[1], X[2], X[3]), b146 = [1.1, 3.1], y146 = [pair(4.46, 6.5), pair(7.6, 9.36)];
  const f146 = front('n223', H146.L, [[3.94, C.iron], [99, C.b146]], [...cells(b146, 1.22, y146, SASHD(1, 2)), shopBay(0.3, 2.9, [0.72, 3.16], [3.42, 3.74]), at(3.5, 0.84, [0.1, 3.16], DOORD(2.2))], (t, F) => {
    slab(t, F.f, 1.6, 0.03, 2.8, 0.56, 0.1, C.iron, 0); slab(t, F.f, 1.6, 0.6, 2.84, 0.09, 0.2, C.iron, 0); for (const s of [0.16, 3.0, F.len - 0.14]) slab(t, F.f, s, 0.03, 0.14, 3.2, 0.12, C.iron, 0); longBand(t, F, 0, F.len, 3.24, 3.34, 0.18, C.iron); longBand(t, F, 0, F.len, 3.82, 3.96, 0.3, C.iron);
    // stone bands between the windows, sills, carved pediments
    for (const [x0, x1] of [[0, 0.44], [1.76, 2.44], [3.76, F.len]]) for (const y of [4.44, 5.86, 7.58, 8.9]) longBand(t, F, x0, x1, y, y + 0.16, 0.06, C.stone); longBand(t, F, 0, F.len, 7.4, 7.52, 0.14, C.stone); longBand(t, F, 0, F.len, 4.26, 4.38, 0.14, C.stone);
    for (const s of b146) { slab(t, F.f, s, 6.56, 1.4, 0.14, 0.14, C.stone, 0); poly(t, F.f, s, 6.7, [[-0.74, 0], [0.74, 0], [0.6, 0.1], [0, 0.46], [-0.6, 0.1]], 0.16, C.stone, 0); leafOver(t, F, s, 6.74, C.white); slab(t, F.f, s, 9.42, 1.44, 0.16, 0.12, C.stone, 0); }
    entablature(t, F, [9.84, 11.1, 11.96], C.stone, {proj: 0.66}); for (const s of [0.18, 2.1, F.len - 0.18]) { slab(t, F.f, s, 10.02, 0.24, 0.5, 0.2, C.white, 0); slab(t, F.f, s, 10.52, 0.24, 0.58, 0.42, C.white, 0); } for (const s of [0.66, 1.14, 1.62, 2.58, 3.06, 3.54]) leafOver(t, F, s, 10.36, C.white);
    dormer(t, F, 2.06, 11.96, 1.36, 1.24, TRIM, {lights: 2, out: -0.1}); drawHoistBeam(t, F, 2.1, 13.5, {c: C.iron, reach: 1.4, out: 0.04}); for (const s of [0.72, 3.4]) slab(t, F.f, s, 11.96, 0.9, 0.3, 0.4, C.stone, -0.5);
  });

  // ---- 144
  const H144 = q.house(rings[2], X[3], X[4]), e = H144.L.L - 0.03, a144 = H144.L.L / 2, b144 = [1.28, 3.14], y144 = [pair(5.62, 7.66), pair(8.56, 10.62)];
  const f144 = front('n223', H144.L, [[4.7, C.pui], [99, C.b144]], [...cells(b144, 1.2, y144, SASH(1, 2)), shopBay(0.6, 3.78, [0.3, 2.56], [2.66, 2.9])], (t, F) => {
    for (const s of [0.24, F.len - 0.24]) slab(t, F.f, s, 0.03, 0.44, 4.4, 0.08, C.pui, 0); longBand(t, F, 0, F.len, 4.42, 4.72, 0.12, C.pui); lightRow(t, F, 0.56, 3.8, 3.0, 4.36, 2, {frame: C.pui, light: 'glass'}); for (const s of [1.14, 3.24]) slab(t, F.f, s, 0.3, 0.09, 2.26, 0.07, C.pui, 0);
    for (const s of b144) for (const y of y144) { surround(t, F, s, 1.2, y, C.white); fan(t, F, s, y[1] + 0.12, 1.36, C.b144, 0.26); } for (const s of [0.16, 2.21, F.len - 0.16]) for (const y of [8.06, 10.94]) { slab(t, F.f, s, y, 0.06, 0.34, 0.08, C.iron, 0); slab(t, F.f, s, y + 0.18, 0.18, 0.07, 0.1, C.iron, 0); }
    const g: V2[] = [[0.03, 11.4], [e, 11.4], [e, 12.2], [e - 0.3, 12.24], [e - 0.62, 14.02], [a144 + 0.55, 14.32], [a144 + 0.55, 14.44], [a144 - 0.55, 14.44], [a144 - 0.55, 14.32], [0.65, 14.02], [0.33, 12.24], [0.03, 12.2]];
    gableFace(t, F.f, g, 0.35, C.b144, 0.05, [{s: a144, w: 2.6, y: [11.86, 12.86], head: 'flat', cols: 3, frame: C.frame, ring: {w: 0.07, c: C.white}}]); slab(t, F.f, a144, 11.2, 1.36, 0.96, 0.4, C.white, 0.06); slab(t, F.f, a144, 12.16, 1.46, 0.08, 0.5, C.white, 0.04); fan(t, F, a144, 13.0, 2.6, C.b144, 0.24, 0.05);
    for (const pts of [[a144, 14.44, 1.24], [0.2, 12.2, 0.42], [e - 0.18, 12.2, 0.42]]) slab(t, F.f, pts[0], pts[1], pts[2], 0.1, 0.5, C.iron, -0.38); drawHoistBeam(t, F, a144, 13.6, {c: C.white, reach: 1.2, out: 0.06}); ironRail(t, F, a144, 1.3, 12.24, 0.22, C.white, 0.46);
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 11, eaves: 13.9, ridge: 13.98, run: 1, rear: 9}, 3: {depth: 11, eaves: 12.8, ridge: 12.88, run: 1, rear: 9}, 1: {depth: 10, eaves: 11.9, ridge: 13.8, run: 3.6}, 2: {depth: 11, eaves: 11.4, ridge: 13.9, across: true, acrossOnFront: true, steps: [gableSeat(P(X[3], 0), P(X[4], 0), 11.4)]},
  }, {walls: [C.b150, C.b146, C.b144, C.b148], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.white, C.iron, C.iron]}, [f150, f148, f146, f144], [L0]);
}
