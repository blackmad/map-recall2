import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import type {V2} from './canal-gables';
import {stripedAwningOn} from './striped-awning-kit';
import {at, entablature, fan, joinRow, lightRow, quayRow, raiseRow, shopBay, surround, wallAnchors, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-132-134-footprints.json';

/**
 * Haarlemmerdijk 132-134 (building coverage block F, 2026-12-22): one BAG building of two houses on the north-east side, 8.7 m, with one live shop
 * in each street floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas (b_20241211_1256_Track12, December 2024).
 *  - 134: two window strips the width of the house in cream tile panels under a deep white eave;
 *  - 132: red-brown brick, tall windows with cream boxes over them, a tall cream cornice with a loft light.
 * One blue-grey shop front with striped awnings runs under both. Rear walls are inferred.
 */
const C = {b132: 'red', cream: 'ochre', grey: 'greyBrick', blue: 'blue', wood: 'brick', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);

export function buildHaarlemmerdijk132134(_w: number, _d: number, b: BuildingTools) {
  const f0: V2 = [-12.803, 7.051], f1: V2 = [-6.465, 12.983], r0: V2 = [5.018, -12.381], r1: V2 = [11.108, -6.634];
  const raw = source as unknown as RowSource, q = quayRow(raw, f0, f1), {L0, rings, settle} = q, X = [0, 4.3, 8.68];
  const mix = (a: V2, c: V2, k: number): V2 => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k];
  for (const [i, [k0, k1]] of ([[0, X[1] / X[2]], [X[1] / X[2], 1]] as V2[]).entries()) rings[i] = settle([mix(f0, f1, k0), mix(f0, f1, k1), mix(r0, r1, k1), mix(r0, r1, k0)]);
  joinRow(q, rings, [0, 1]);
  /** the shop front's lights over the doors, its fascia and rolled awning */
  const pui = (t: BuildingTools, F: FR, n: number) => {
    longBand(t, F, 0.02, F.len - 0.02, 2.36, 2.68, 0.08, C.grey); lightRow(t, F, 0.42, F.len - 0.42, 2.74, 3.22, n, {frame: C.grey, light: 'glass'}, 0.02); longBand(t, F, 0, F.len, 3.66, 3.84, 0.14, C.grey); longBand(t, F, 0, F.len, 3.84, 3.94, 0.34, C.grey);
    for (const s of [0.18, F.len - 0.18]) { slab(t, F.f, s, 0.02, 0.32, 0.4, 0.13, C.hard, 0); slab(t, F.f, s, 0.42, 0.28, 3.24, 0.09, C.grey, 0); }
    stripedAwningOn(t, F.f, {head: [[0.1, 0.12], [F.len - 0.1, 0.12]], yHead: 3.62, drop: 0.12, proj: 0.55, stripe: 0.16, valance: 0.18, colours: [C.blue, C.white]});
  };

  // ---- 134
  const H134 = q.house(rings[0], X[0], X[1]), y134 = [pair(4.36, 5.94), pair(7.12, 8.7)];
  const f134 = front('n223', H134.L, [[3.9, C.grey], [99, C.cream]], [...cells([2.18], 3.26, y134, SASHD(4, 1)), at(0.95, 0.9, [0.1, 2.28], DOORD(2.1)), shopBay(1.68, 3.92, [0.46, 2.28], [2.42, 2.64])], (t, F) => {
    pui(t, F, 3); slab(t, F.f, 2.8, 0.04, 2.3, 0.36, 0.07, C.hard, 0);
    // tile courses, sunblind boxes and their arms
    for (const y of [4.16, 6.36, 6.6, 6.84]) longBand(t, F, 0.02, F.len - 0.02, y, y + 0.03, 0.04, C.hard); for (const y of [6.1, 8.94]) { longBand(t, F, 0.14, F.len - 0.14, y, y + 0.12, 0.2, C.white); for (const s of [0.24, F.len - 0.24]) slab(t, F.f, s, y - 0.95, 0.05, 0.95, 0.08, C.white, 0); }
    for (const [y0] of y134) slab(t, F.f, 2.18, y0 - 0.1, 3.4, 0.08, 0.14, C.iron, 0);
    longBand(t, F, 0, F.len, 9.52, 9.66, 0.1, C.white); longBand(t, F, 0, F.len, 9.66, 10.0, 0.34, C.white); longBand(t, F, 0, F.len, 10.0, 10.46, 0.82, C.white);
  });

  // ---- 132
  const H132 = q.house(rings[1], X[1], X[2]), b132 = [0.95, 2.22, 3.48], y132 = [pair(4.62, 6.44), pair(7.14, 8.66)];
  const f132 = front('n223', H132.L, [[3.9, C.grey], [99, C.b132]], [...cells(b132, 0.84, y132, SASHD(1, 2)), shopBay(0.78, 2.7, [0.18, 2.28], [2.42, 2.64]), at(3.48, 0.82, [0.1, 2.28], DOORD(2.1))], (t, F) => {
    pui(t, F, 3); slab(t, F.f, 1.74, 0.18, 0.1, 2.1, 0.07, C.grey, 0);
    for (const s of b132) { for (const y of y132) surround(t, F, s, 0.84, y, C.cream); slab(t, F.f, s, 6.54, 1.04, 0.32, 0.1, C.cream, 0); fan(t, F, s, 8.8, 1.0, C.b132, 0.2); }
    wallAnchors(t, F, [[0.14, 6.7], [1.58, 6.7], [2.84, 6.7], [4.24, 6.7], [0.14, 8.96], [1.58, 8.96], [2.84, 8.96], [4.24, 8.96]], C.iron, 0.46);
    entablature(t, F, [9.5, 10.56, 11.36], C.cream, {proj: 0.62}); longBand(t, F, 0, F.len, 10.36, 10.44, 0.1, C.cream); slab(t, F.f, 2.2, 9.8, 0.74, 0.46, 0.1, C.white, 0); slab(t, F.f, 2.2, 9.86, 0.6, 0.34, 0.15, C.dark, 0); slab(t, F.f, 2.2, 9.86, 0.05, 0.34, 0.19, C.white, 0);
    slab(t, F.f, 2.2, 10.46, 0.1, 0.1, 0.7, C.wood, 0); drawHoistBeam(t, F, 2.2, 10.5, {c: C.wood, reach: 0.9, out: 0.06});
  });

  raiseRow(b, raw, q, rings, {0: {depth: 13, eaves: 10.4, ridge: 10.5, run: 2, rear: 3.6}, 1: {depth: 13, eaves: 11.3, ridge: 12.4, run: 3.4, rear: 3.6}},
    {walls: [C.cream, C.b132], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.wood, C.grey]}, [f134, f132], [L0]);
}
