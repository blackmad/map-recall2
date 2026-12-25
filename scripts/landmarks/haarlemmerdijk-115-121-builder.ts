import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {bellGable, corniceRun, crest, gableSeat} from './canal-gables';
import {at, fan, joinRow, quayRow, raiseRow, shopBay, surround, wallAnchors, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-115-121-footprints.json';

/**
 * Haarlemmerdijk 115-121 (building coverage block F, 2026-12-22): four houses on the south-west side, 17.7 m, with live shops on the
 * street floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front
 * (b_20241211_1256_Track12, December 2024; the side of 115 from recording_2025-07-03_06-23-16). From the left:
 *  - 115: the corner house, brown brick under a tall bell gable with small scrolls, a cream shop front that turns the corner;
 *  - 117: plain grey-brown brick of three floors under a tiled roof, a dark shop front;
 *  - 119 and 121: a pair of low houses, each a white-edged bell gable with a carved crest and carved feet, two wide sashes, navy doors.
 * 119 and 121 are 4.5 m wide each in the photos, BAG gives them 4.7 and 3.8 m: they share its 8.4 m evenly.
 * The cut corner at the door of 115 is drawn square. Rear walls are inferred.
 */
const C = {b115: 'bronze', b117: 'greyBrick', b119: 'pink', cream: 'ochre', navy: 'blue', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {DOOR: DOORN} = windowKinds(C.navy, C.dark);
const pins = (b: BuildingTools, F: FR, at: [number, number][]) => wallAnchors(b, F, at, C.iron, 0.42);

export function buildHaarlemmerdijk115121(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [3.303, -1.031], [-9.626, -13.069]), {L0, P, rings} = q;
  const X = [0, 4.68, 9.23, 13.46, 17.67];
  // the photo's wall between 119 and 121, not BAG's
for (const k of [2, 3]) rings[k] = q.settle(rings[k].map(p => { const d = (p[0] - L0.A[0]) * L0.N[0] + (p[1] - L0.A[1]) * L0.N[1]; return Math.hypot(p[0] + 6.806, p[1] + 10.562) < 0.4 ? P(X[3], d) : p; }));
  joinRow(q, rings, [0, 1, 2, 3]);

  // ---- 115
  const H115 = q.house(rings[0], X[0], X[1]), b115 = [0.94, 2.26, 3.58], y115 = [pair(3.4, 5.64), pair(6.5, 8.55)], a115 = 2.28;
  const f115 = front('n43', H115.L, [[3.0, C.cream], [99, C.b115]], [...cells(b115, 0.94, y115, SASH(1, 3)), at(0.52, 0.8, [0.12, 2.5], DOOR(2.1)), shopBay(1.42, 3.98, [0.52, 2.5], [2.62, 2.88])], (t, F) => {
    longBand(t, F, 0, F.len, 2.56, 2.94, 0.07, C.cream); longBand(t, F, 0, F.len, 2.94, 3.06, 0.2, C.cream); longBand(t, F, 0, F.len, 3.06, 3.16, 0.3, C.hard);
    slab(t, F.f, 2.72, 0.03, 2.7, 0.44, 0.07, C.iron, 0); slab(t, F.f, 2.7, 0.47, 2.66, 0.07, 0.14, C.white, 0); for (const s of [1.36, 4.04]) slab(t, F.f, s, 0.54, 0.1, 2.0, 0.08, C.white, 0); slab(t, F.f, 2.7, 2.12, 2.6, 0.07, 0.07, C.white, 0); slab(t, F.f, 4.39, 0.03, 0.5, 2.5, 0.05, C.b115, 0);
    for (const s of b115) for (const y of y115) { surround(t, F, s, 0.94, y, C.white); slab(t, F.f, s, y[0] + (y[1] - y[0]) * 0.3, 0.94, 0.09, 0.07, C.white, -0.06); fan(t, F, s, y[1] + 0.12, 1.1, C.b115, 0.22); }
    bellGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: a115, neckHalf: 1.03, shoulderY: 10.3, clawTopY: 11.85, corniceY: 12.2, corniceH: 0.26, corniceHalf: 1.2, apexY: 13.1, thick: 0.35, crown: 'segment'}, {brick: C.b115, stone: C.hard, frame: C.frame, footY: 9.2, feet: {kind: 'scroll', r: 0.22}, band: 0.12, lights: [{s: a115, w: 0.72, y: [9.92, 10.8], frame: C.white, depth: 0.01, ring: {w: 0.08, c: C.white}, sill: C.white}]});
    crest(t, F.f, a115, 13.02, 0.8, 'palmette', C.hard, 0.02); drawHoistBeam(t, F, a115, 12.3, {c: C.hard, reach: 1.2, out: 0.06});
  });

  // ---- 117
  const H117 = q.house(rings[1], X[1], X[2]), b117 = [1.1, 2.36, 3.6], y117 = [pair(4.0, 5.48), pair(6.78, 8.24)];
  const f117 = front('n43', H117.L, [[3.26, C.iron], [99, C.b117]], [...cells(b117, 0.86, y117, SASH(1, 1)), shopBay(0.68, 4.02, [0.62, 2.72], [2.84, 3.12], 0.08)], (t, F) => {
    longBand(t, F, 0, F.len, 3.2, 3.3, 0.12, C.hard); slab(t, F.f, 0.19, 0.03, 0.36, 9.3, 0.07, C.hard, 0); slab(t, F.f, 0.48, 0.05, 0.09, 8.5, 0.12, C.hard, 0);
    slab(t, F.f, 1.32, 0.55, 1.34, 0.08, 0.12, C.white, 0); slab(t, F.f, 3.4, 0.55, 1.26, 0.08, 0.12, C.white, 0); for (const s of [0.64, 2.0, 2.72, 4.06]) slab(t, F.f, s, s === 2.0 || s === 2.72 ? 0.08 : 0.6, 0.1, s === 2.0 || s === 2.72 ? 2.66 : 2.14, 0.1, C.white, 0); slab(t, F.f, 2.36, 0.08, 0.62, 0.66, 0.05, C.white, 0); slab(t, F.f, 2.36, 2.3, 3.4, 0.07, 0.08, C.white, 0);
    for (const s of b117) for (const y of y117) { surround(t, F, s, 0.86, y, C.white); slab(t, F.f, s, y[1] + 0.12, 1.02, 0.1, 0.055, C.iron, 0); }
    longBand(t, F, 0.02, F.len - 0.02, 9.9, 10.1, 0.24, C.hard); longBand(t, F, 0.02, F.len - 0.02, 10.1, 10.2, 0.32, C.white);
  });

  // ---- 119 and 121: the pair of bell gables
  type Pair = {ring: number; x: number; win: [number, number]; y: [number, number]; axis: number; loft: [number, number]; neck: number; ears: number; foot: number; cornice: number; doors: [number, number]; bay: [number, number]};
  const low = (o: Pair) => {
    const H = q.house(rings[o.ring], X[o.x], X[o.x + 1]);
    return front('n43', H.L, [[2.98, C.cream], [99, C.b119]], [...cells(o.win, 1.14, [o.y], SASH(3, 3)), at(o.doors[0], 0.8, [0.1, 2.32], DOORN(2.2)), at(o.doors[1], 0.76, [0.1, 2.32], DOORN(2.2)), shopBay(o.bay[0], o.bay[1], [0.46, 2.34], [2.48, 2.74], 0.08)], (t, F) => {
      longBand(t, F, 0, F.len, 2.42, 2.78, 0.07, C.cream); longBand(t, F, 0, F.len, 2.78, 2.9, 0.16, C.cream); longBand(t, F, 0, F.len, 2.9, 3.04, 0.27, C.hard);
      const m = (o.bay[0] + o.bay[1]) / 2, w = o.bay[1] - o.bay[0]; slab(t, F.f, m, 0.03, w + 0.12, 0.36, 0.06, C.hard, 0); slab(t, F.f, m, 0.39, w + 0.16, 0.08, 0.13, C.white, 0); for (const s of o.bay) slab(t, F.f, s, 0.47, 0.1, 1.9, 0.09, C.white, 0);
      // the glass of the shop's own door
      slab(t, F.f, o.doors[1], 1.24, 0.5, 0.9, 0.04, C.white, 0);
      for (const s of o.win) { surround(t, F, s, 1.14, o.y, C.white); fan(t, F, s, o.y[1] + 0.13, 1.3, C.b119, 0.24); } pins(t, F, [[0.26, 5.2], [0.3, 4.3], [F.len - 0.28, 5.2], [F.len - 0.28, 4.3]]); fan(t, F, o.axis, o.loft[1] + 0.12, 0.95, C.b119, 0.2, 0.05);
      bellGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: o.axis, neckHalf: o.neck, shoulderY: o.foot, clawTopY: 7.75, corniceY: o.cornice, corniceH: 0.24, corniceHalf: o.ears, apexY: 8.88, thick: 0.35, crown: 'segment'}, {brick: C.b119, stone: C.white, frame: C.frame, footY: 5.5, feet: {kind: 'carved', w: 0.86, h: 0.78}, band: 0.13, lights: [{s: o.axis, w: 0.7, y: o.loft, cols: 2, rows: 2, frame: C.white, depth: 0.01, ring: {w: 0.09, c: C.white}, sill: C.white}]});
      crest(t, F.f, o.axis, 8.8, 0.72, 'palmette', C.white, 0.02); drawHoistBeam(t, F, o.axis + 0.08, 8.3, {c: C.hard, reach: 1.1, out: 0.06});
    });
  };
  const f119 = low({ring: 2, x: 2, win: [1.23, 3.18], y: pair(3.2, 5.24), axis: 2.22, loft: [5.86, 7.0], neck: 0.76, ears: 1.06, foot: 6.12, cornice: 8.12, doors: [0.8, 3.68], bay: [1.5, 3.12]});
  const f121 = low({ring: 3, x: 3, win: [1.2, 3.06], y: pair(3.16, 5.08), axis: 2.14, loft: [5.8, 7.0], neck: 0.86, ears: 1.05, foot: 6.08, cornice: 7.98, doors: [0.76, 3.52], bay: [1.42, 2.98]});

  // ---- the side of 115 on the Binnen Dommersstraat
  const LS = line([-2.474, 5.225], [3.303, -1.031]), lo = pair(3.45, 5.55), hi = pair(6.5, 8.4);
  const fs = front('n133', LS, [[3.0, C.b115], [99, C.b115]], [...cells([1.55, 7.05], 1.2, [lo, hi], SASH(2, 2)), ...cells([3.32], 1.2, [pair(4.15, 5.55), pair(7.15, 8.4)], SASH(2, 1)), at(1.64, 2.86, [0.78, 2.5], SASH(2, 1)), at(5.32, 2.86, [0.78, 2.5], SASH(2, 1))], (t, F) => {
    longBand(t, F, 0, F.len, 2.56, 2.94, 0.07, C.cream); longBand(t, F, 0, F.len, 2.94, 3.06, 0.2, C.cream); longBand(t, F, 0, F.len, 3.06, 3.16, 0.3, C.hard); longBand(t, F, 0, 6.86, 0.03, 0.66, 0.06, C.iron); slab(t, F.f, 7.68, 0.03, 1.6, 2.5, 0.05, C.cream, 0);
    for (const s of [1.64, 5.32]) { surround(t, F, s, 2.86, [0.78, 2.5], C.white); slab(t, F.f, s, 2.02, 2.86, 0.08, 0.07, C.white, -0.05); }
    for (const s of [1.55, 7.05]) for (const y of [lo, hi]) surround(t, F, s, 1.2, y, C.white); for (const y of [pair(4.15, 5.55), pair(7.15, 8.4)]) surround(t, F, 3.32, 1.2, y, C.white);
    longBand(t, F, 0.02, 8.06, 8.68, 8.98, 0.09, C.white); longBand(t, F, 0.02, 8.06, 8.98, 9.14, 0.2, C.iron); corniceRun(t, F.f, 0.02, 8.06, 9.14, 0.2, 0.34, C.white);
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 8.4, eaves: 9.3, ridge: 12.2, across: true, acrossOnFront: true, steps: [gableSeat(P(X[0], 0), P(X[1], 0), 9.2)]}, 1: {depth: 11, eaves: 10.12, ridge: 12.9, run: 2.8, rear: 9},
    2: {depth: 10, eaves: 6.0, ridge: 8.5, across: true, acrossOnFront: true, steps: [gableSeat(P(X[2], 0), P(X[3], 0), 5.5)]}, 3: {depth: 10, eaves: 6.0, ridge: 8.4, across: true, acrossOnFront: true, steps: [gableSeat(P(X[3], 0), P(X[4], 0), 5.5)]},
  }, {walls: [C.b115, C.b117, C.b119, C.b119], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.cream, null, C.navy, C.navy, C.navy, C.navy]}, [f115, f117, f119, f121, fs], [L0, LS]);
}
