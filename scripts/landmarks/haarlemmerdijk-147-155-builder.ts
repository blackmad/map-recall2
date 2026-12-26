import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {timberWindow} from './wallen-more-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type P2} from './hand-block-kit';
import {cells, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {gableSeat, scrollNeckGable, volute} from './canal-gables';
import {at, fan, joinRow, lightRow, quayRow, raiseRow, shopBay, surround, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-147-155-footprints.json';

/**
 * Haarlemmerdijk 147-155 (building coverage block F, 2026-12-23): the south-west side from the alley beside 145, 22.5 m, with live shops on
 * the street floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front
 * (b_20241211_1256_Track12, December 2024); 147's side on b_20241211_1256_Track12_Sphere_00591. From the left:
 *  - 147 and 149: a pair of dark brown neck gables with carved wings and rounded tops, 147 with small white panes, 149 with dark sashes;
 *    147 keeps its three old side windows and a lower back part on the alley;
 *  - 151-155: dark grey brick of about 2004, steel windows in four panes high, two strips of french windows between zinc bands that run up
 *    into tall dormers, over one long grey shop front.
 * The rear walls are inferred.
 */
const C = {b147: 'pink', b149: 'red', b151: 'greyBrick', cream: 'ochre', green: 'green', shop: 'blue', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);

export function buildHaarlemmerdijk147155(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, corner: P2 = [6.037, -2.253], back: P2 = [-1.815, 6.204], q = quayRow(raw, corner, [-10.501, -17.498]), {L0, P, rings} = q, X = [0, 5.76, 11.4, 22.49];
  joinRow(q, rings, [0, 1, 2]);
  const foot = rings[0].reduce((a, p) => (Math.hypot(p[0] - corner[0], p[1] - corner[1]) < Math.hypot(a[0] - corner[0], a[1] - corner[1]) ? p : a)) as P2;
  /** the neck gable both houses share: carved wings, a cornice and a rounded top with its shield */
  const neck = (t: BuildingTools, F: FR, axis: number, brick: Col, loft: [number, number], frame: Col) => {
    scrollNeckGable(t, F.f, {x0: 0.03, x1: F.len - 0.03, axis, neckHalf: 1.08, shoulderY: 11.5, clawTopY: 13.6, corniceY: 14.2, corniceH: 0.3, corniceHalf: 1.36, apexY: 15.5, thick: 0.4, crown: 'segment'}, {brick, stone: C.white, frame: C.frame, footY: 11.1, scroll: 0.34, wingTop: 0.24, lights: [{s: axis, w: 1.08, y: loft, cols: 2, frame, depth: 0.05, ring: {w: 0.09, c: C.white}, sill: C.white}]});
    for (const [s, k] of [[0.5, 1], [F.len - 0.5, -1]] as const) { slab(t, F.f, s, 11.42, 0.9, 0.12, 0.5, C.white, -0.36); volute(t, F.f, s, 11.86, 0.28, k, C.white, {out: 0.05}); } drawHoistBeam(t, F, axis, 14.0, {c: C.white, reach: 1.2, out: 0.08});
  };
  const ties = (t: BuildingTools, F: FR, ss: number[], ys: number[]) => { for (const s of ss) for (const y of ys) slab(t, F.f, s, y, 0.05, 0.44, 0.06, C.iron, 0); };

  // ---- 147
  const H147 = q.house(rings[0], X[0], X[1]), b147 = [0.93, 2.66, 4.42], y147 = [pair(4.34, 5.86), pair(6.86, 8.44), pair(9.36, 10.62)];
  const f147 = front('n43', H147.L, [[3.86, C.white], [99, C.b147]], [...cells(b147, 1.08, y147, SASH(3, 4)), shopBay(0.52, 3.02, [0.94, 2.98], [3.34, 3.72], 0.08), at(3.76, 0.94, [0.1, 3.22], DOORD(2.35)), at(4.96, 0.72, [0.94, 3.2], SASH(2, 4))], (t, F) => {
    longBand(t, F, 0, F.len, 0.03, 0.8, 0.06, C.b151); longBand(t, F, 0.44, 3.1, 0.8, 0.9, 0.12, C.white); lightRow(t, F, 0.5, 3.04, 3.02, 3.26, 6, {frame: C.white, light: 'glass'}, 0.02); for (const s of [0.24, 3.18, 4.42, F.len - 0.22]) slab(t, F.f, s, 0.44, 0.24, 2.84, 0.1, C.white, 0); longBand(t, F, 0, F.len, 3.76, 3.92, 0.26, C.white);
    for (const s of b147) for (const y of y147) { surround(t, F, s, 1.08, y, C.white); fan(t, F, s, y[1] + 0.12, 1.24, C.b147, 0.24); } ties(t, F, [1.78, 3.54, F.len - 0.14], [6.1, 8.7]); slab(t, F.f, 0.6, 4.0, 0.84, 0.18, 0.04, C.shop, 0); slab(t, F.f, F.len - 0.04, 3.96, 0.08, 7.3, 0.1, C.white, 0); neck(t, F, 2.6, C.b147, [11.66, 12.62], C.frame);
  });
  const LS = line(back, foot), ys = [pair(0.52, 2.5), pair(3.76, 5.26), pair(6.46, 7.96)];
  const fs = front('n313', LS, [[99, C.b147]], [...ys.map(y => at(9.8, 1.0, y, SASH(3, 4))), at(4.3, 0.56, [5.86, 6.66], SASH(1, 1)), at(4.3, 0.56, [8.4, 9.1], SASH(1, 1)), at(4.4, 0.8, [0.1, 2.5], DOOR(2.05)), at(2.1, 0.7, [5.86, 6.9], SASH(1, 2))], (t, F) => { for (const y of ys) { surround(t, F, 9.8, 1.0, y, C.white); fan(t, F, 9.8, y[1] + 0.12, 1.16, C.b147, 0.2); } ties(t, F, [8.3, 11.1], [5.7, 8.5]); longBand(t, F, 0.02, F.len - 0.02, 10.96, 11.12, 0.16, C.white); });

  // ---- 149
  const H149 = q.house(rings[1], X[1], X[2]), b149 = [0.94, 2.7, 4.46], y149 = [pair(4.32, 5.92), pair(6.9, 8.46), pair(9.5, 10.7)];
  const f149 = front('n43', H149.L, [[3.8, C.cream], [99, C.b149]], [...cells(b149, 1.08, y149, SASHD(2, 2)), shopBay(0.3, 2.78, [0.94, 2.98], [3.34, 3.66], 0.08), at(3.7, 0.86, [0.1, 3.3], DOORD(2.6)), at(4.86, 0.78, [0.1, 3.3], DOORD(2.6))], (t, F) => {
    longBand(t, F, 0, 3.1, 0.03, 0.86, 0.06, C.green); slab(t, F.f, 1.54, 0.86, 2.6, 0.07, 0.12, C.cream, 0); for (const s of [0.12, 3.02, 4.3, F.len - 0.14]) slab(t, F.f, s, 0.4, 0.2, 2.96, 0.1, C.cream, 0); slab(t, F.f, 1.54, 0.94, 0.09, 2.06, 0.06, C.cream, 0); longBand(t, F, 0, F.len, 3.7, 3.86, 0.24, C.cream); slab(t, F.f, 4.06, 3.12, 0.16, 0.5, 0.5, C.green, 0.12);
    for (const s of b149) for (const y of y149) { surround(t, F, s, 1.08, y, C.cream); fan(t, F, s, y[1] + 0.12, 1.24, C.b149, 0.24); } ties(t, F, [0.16, 1.84, 3.56], [10.86]); neck(t, F, 2.72, C.b149, [11.74, 12.7], C.dark);
  });

  // ---- 151-155
  const H151 = q.house(rings[2], X[2], X[3]), small = [1.15, 4.68, 6.64, 10.17], tall = [2.92, 8.48], pipes = [0.1, 5.52, 10.97];
  const f151 = front('n43', H151.L, [[3.24, C.shop], [99, C.b151]], [...cells(small, 1.14, [pair(4.6, 6.08), pair(7.56, 9.06)], SASHD(2, 4)), ...cells(tall, 1.46, [pair(3.86, 6.08), pair(6.84, 9.06)], SASHD(2, 6)), shopBay(1.66, 4.14, [0.4, 2.88], [2.96, 3.22], 0.12), shopBay(7.16, 9.6, [0.4, 2.88], [2.96, 3.22], 0.12), at(1.02, 0.84, [0.1, 2.88], DOORD(2.4)), at(4.74, 0.84, [0.1, 2.88], SASHD(1, 1)), at(6.5, 0.8, [0.1, 2.88], SASHD(1, 1)), at(10.26, 0.8, [0.1, 2.88], DOORD(2.4))], (t, F) => {
    longBand(t, F, 0.05, F.len - 0.05, 3.22, 3.32, 0.12, C.iron); for (const s of [2.9, 8.38]) slab(t, F.f, s, 0.32, 2.5, 0.07, 0.12, C.hard, 0); for (const s of [1.5, 4.24, 7.04, 9.72]) slab(t, F.f, s, 0.03, 0.12, 2.9, 0.07, C.shop, 0); for (const s of pipes) slab(t, F.f, s, 0.03, 0.09, 10.2, 0.12, C.hard, 0); longBand(t, F, 0, F.len, 10.3, 10.42, 0.1, C.iron);
    for (const s of small) for (const y of [pair(4.6, 6.08), pair(7.56, 9.06)]) { slab(t, F.f, s, y[0] - 0.09, 1.24, 0.08, 0.08, C.iron, 0); fan(t, F, s, y[1] + 0.02, 1.16, C.b151, 0.2); }
    for (const s of tall) {
      for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.83, 3.34, 0.1, 6.9, 0.07, C.hard, 0);
      for (const y0 of [3.86, 6.84]) { slab(t, F.f, s, y0 + 0.98, 1.5, 0.05, 0.07, C.iron, 0.02); for (let k = 0; k < 11; k++) slab(t, F.f, s - 0.7 + k * 0.14, y0 + 0.04, 0.025, 0.94, 0.03, C.iron, 0.04); }
      // the tall dormer: a zinc box standing on the wall, its window as wide as the strip below
      slab(t, F.f, s, 9.56, 1.76, 2.66, 2.2, C.hard, -2.1); slab(t, F.f, s, 12.22, 1.9, 0.14, 2.3, C.iron, -2.1); timberWindow(t, F.f, s, 9.68, 1.5, 2.4, {cols: 2, rows: 6, frame: C.dark, glass: 'glass', sill: null, out: 0.12} as never); slab(t, F.f, s, 10.66, 1.5, 0.05, 0.05, C.iron, 0.2);
    }
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 11.5, eaves: 11.1, ridge: 15.4, across: true, acrossOnFront: true, steps: [gableSeat(P(X[0], 0), P(X[1], 0), 11.1)]}, 1: {depth: 11.3, eaves: 11.1, ridge: 15.4, across: true, acrossOnFront: true, rear: 10, steps: [gableSeat(P(X[1], 0), P(X[2], 0), 11.1)]}, 2: {depth: 10.5, eaves: 10.4, ridge: 14.0, run: 2.2, rear: 8},
  }, {walls: [C.b147, C.b149, C.b151], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.green, C.shop]}, [f147, f149, f151, fs], [L0, LS]);
}
