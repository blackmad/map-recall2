import type {BuildingTools} from './cultural-builders';
import {disc, letters, poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {front, windowKinds} from './canal-monument-row-kit';
import {gableFace, gableSeat, scrollNeckGable, volute, type V2} from './canal-gables';
import {archBand, at, fan, ironRail, joinRow, quayRow, raiseRow, ribbon, stoop, surround, wallAnchors, type RowSource} from './quay-row-kit';
import source from './brouwersgracht-104-120-footprints.json';

/**
 * Brouwersgracht 100-120 (monument ensemble Brouwersgracht 82-120, 2026-12-23): 22 m of quay up to the gated alley beside 98.
 * Measured on rectified municipal panoramas, one for every 5 m (b_20241121_1354_Track01, November 2024). The map puts that camera 8.6 m
 * from the fronts; neighbouring photographs only agree at 1/1.84 of it, which also brings the gables to 3DBAG's heights. From the left:
 *  - 120: cream front with pilasters over two floors, a neck gable with scrolls, claws and a pediment, a high stoop;
 *  - 104-118: the warehouse De Kroon: two columns of round-arched hoist doors with their shutters open, small windows between, a carved
 *    crown over the entrance;
 *  - 106: red-brown brick with low-arched windows under a white cornice that swells over the middle.
 * The vine over the warehouse's workshop doors and the alley's wall of 106 are left out; rear walls are inferred.
 */
const C = {wh: 'bronze', h106: 'red', cream: 'ochre', shut: 'blue', leaf: 'green', gold: 'gold', pale: 'sandstone', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);
const low = (s: number, w: number, y: [number, number], o: Win['o']): Win => at(s, w, y, o, {head: {spring: y[1] - 0.14, segmental: true}});
const round = (s: number, w: number, y: [number, number], o: Win['o']): Win => at(s, w, y, o, {head: {spring: y[1] - w * 0.48, seg: 7}});

export function buildBrouwersgracht104120(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-11.151, 7.778], [20.45, 37.483]), {L0, P} = q, X = [0.02, 5.89, 16.82, 22.2];
  const rings = ([
    [[0.02, 0], [5.89, 0], [5.69, -26.63], [-0.39, -26.58]],
    [[5.89, 0], [16.82, 0], [16.89, -25.67], [16.87, -29.29], [12.99, -29.27], [12.96, -33.67], [10.64, -33.65], [10.59, -40.62], [5.58, -40.58], [5.69, -26.63]],
    [[16.82, 0], [22.2, 0], [21.92, -16.72], [19.86, -16.69], [19.84, -19.09], [21.91, -19.11], [21.77, -25.71], [16.89, -25.67]],
  ] as V2[][]).map(r => r.map(([s, d]) => P(s, d))); joinRow(q, rings, [0, 1, 2]);
  const house = (i: number) => q.house(rings[i], X[i], X[i + 1]);

  // ---- 120
  const H120 = house(0), a120 = 2.86, w120: V2[] = [[1.1, 0.64], [2.86, 1.16], [4.62, 0.64]], y120: V2[] = [[5.96, 7.5], [8.28, 9.82]];
  const f120 = front('sw223', H120.L, [[2.36, C.shut], [99, C.cream]], [...w120.flatMap(([s, w]) => y120.map(y => at(s, w, y, SASH(w > 1 ? 4 : 2, 4)))), at(1.14, 0.8, [1.98, 4.78], DOORD(1.8)), ...[2.86, 4.46].map(s => at(s, 1.06, [2.56, 4.82], SASH(4, 6))), at(2.7, 0.76, [0.84, 1.8], SASH(3, 3)), at(4.28, 1.1, [0.3, 1.8], SASHD(2, 1))], (t, F) => {
    // pilasters over two floors on a moulded belt, their capitals under the frieze
    for (const s of [0.3, 1.86, 3.86, 5.54]) { slab(t, F.f, s, 5.84, 0.44, 4.5, 0.1, C.cream, 0); slab(t, F.f, s, 5.84, 0.52, 0.18, 0.15, C.cream, 0); slab(t, F.f, s, 10.12, 0.54, 0.24, 0.17, C.cream, 0); slab(t, F.f, s, 2.4, 0.3, 2.8, 0.08, C.cream, 0); slab(t, F.f, s, 5.0, 0.38, 0.2, 0.14, C.cream, 0); slab(t, F.f, s, 7.6, 0.05, 0.6, 0.05, C.iron, 0.1); }
    for (const [y0, y1, d] of [[5.24, 5.36, 0.2], [5.36, 5.62, 0.1], [5.62, 5.76, 0.3], [10.36, 10.84, 0.12], [10.84, 10.96, 0.3], [10.96, 11.1, 0.44], [2.28, 2.44, 0.1]]) longBand(t, F, 0, F.len, y0, y1, d, y0 < 3 ? C.shut : C.cream);
    for (const [s, w] of w120) { slab(t, F.f, s, 7.9, w + 0.24, 0.12, 0.09, C.white, 0); slab(t, F.f, s, 7.56, w + 0.16, 0.1, 0.06, C.white, 0); slab(t, F.f, s, 9.88, w + 0.16, 0.1, 0.06, C.white, 0); slab(t, F.f, s, 8.16, w + 0.2, 0.1, 0.12, C.white, 0); }
    for (const sg of [-1, 1]) { slab(t, F.f, 4.28 + sg * 0.27, 0.34, 0.5, 1.4, 0.05, C.leaf, -0.14); slab(t, F.f, 4.28 + sg * 0.62, 0.3, 0.1, 1.56, 0.07, C.cream, 0); } slab(t, F.f, 4.28, 1.84, 1.36, 0.12, 0.09, C.cream, 0); surround(t, F, 2.7, 0.76, [0.84, 1.8], C.cream); slab(t, F.f, 1.14, 3.78, 0.84, 0.12, 0.07, C.cream, 0);
    scrollNeckGable(t, F.f, {x0: 0.5, x1: F.len - 0.5, axis: a120, neckHalf: 1.4, shoulderY: 11.1, clawTopY: 14.3, corniceY: 14.6, corniceH: 0.3, corniceHalf: 1.72, apexY: 16.2, thick: 0.44, crown: 'triangle'}, {brick: C.cream, stone: C.white, frame: C.frame, scroll: 0.5, wingTop: 0.24, shell: false, lights: [{s: a120, w: 1.06, y: [11.32, 12.16], head: 'flat', cols: 2, rows: 1, frame: C.frame, ring: {w: 0.08, c: C.white}}]});
    // the oval lights at the scrolls' feet, the cartouche under the beam
    for (const sg of [-1, 1]) { ringSlab(t, F.f, a120 + sg * 1.95, 11.56, 0.2, 0.34, 0.12, C.white, 0.06); disc(t, F.f, a120 + sg * 1.95, 11.56, 0.2, 0.05, C.dark, 0.06); } slab(t, F.f, a120, 12.5, 1.9, 0.14, 0.2, C.white, 0.05); poly(t, F.f, a120, 13.4, [[-0.42, 0.1], [0, 0], [0.42, 0.1], [0.2, 0.36], [-0.2, 0.36]], 0.1, C.white, 0.05); drawHoistBeam(t, F, a120, 14.8, {c: C.white, reach: 1.4, out: 0.1});
    stoop(t, F, 0.98, 1.9, 1.8, 1, {stone: C.hard, rail: C.iron}, 1.1);
  });

  // ---- 104-118: De Kroon
  const HW = house(1), lW = HW.len, cW = [2.76, 8.1], yW: V2[] = [[4.36, 6.4], [6.86, 8.9], [9.42, 11.46], [12.02, 14.02]], sm = [1.0, 4.74, 6.22, 9.95];
  const small: [number[], V2][] = [[sm, [5.16, 6.3]], [sm, [7.94, 8.8]], [sm, [10.5, 11.24]], [[4.74, 6.22], [13.54, 14.0]]];
  const fW = front('sw223', HW.L, [[4.24, C.wh], [99, C.wh]], [...cW.flatMap(s => yW.map(y => round(s, 1.46, y, SASHD(2, 2)))), ...small.flatMap(([ss, y]) => ss.map(s => at(s, 0.68, y, SASHD(2, y[1] - y[0] > 1 ? 2 : 1)))), at(2.9, 3.6, [0.42, 3.86], SASHD(5, 2)), at(6.3, 1.0, [0.5, 3.8], DOORD(2.5)), at(9.0, 2.3, [0.5, 3.0], SASHD(3, 2)), at(9.0, 2.3, [3.16, 3.8], SASHD(4, 1))], (t, F) => {
    const open = (s: number, y: V2, w = 1.46) => {
      archBand(t, F, s, y[1] - w * 0.48, w + 0.12, w * 0.5, C.wh, 0.28, 0.07); slab(t, F.f, s, y[1] + 0.02, 0.26, 0.3, 0.13, C.white, 0); slab(t, F.f, s, y[0] - 0.13, w + 0.24, 0.13, 0.18, C.white, 0);
      for (const sg of [-1, 1]) { slab(t, F.f, s + sg * (w / 2 + 0.05), y[0] + 0.02, 0.1, 0.34, 0.09, C.white, 0); // shutters standing open, planks with two straps
        slab(t, F.f, s + sg * (w / 2 + 0.16), y[0] + 0.04, 0.07, y[1] - y[0] - 0.42, 0.62, C.shut, 0.05); poly(t, F.f, s + sg * (w / 2 + 0.16), y[1] - 0.38, [[-0.035, 0], [0.035, 0], [0.035, 0.24], [-0.035, 0.24]], 0.36, C.shut, 0.05); }
      slab(t, F.f, s, y[0] + 1.02, w - 0.04, 0.12, 0.12, C.wh, -0.12);
    };
    for (const s of cW) { yW.forEach(y => open(s, y)); for (const y of yW.slice(0, 2)) ironRail(t, F, s, 1.42, y[0] + 0.06, 0.66, C.iron, -0.08); }
    for (const [ss, y] of small) for (const s of ss) { surround(t, F, s, 0.68, y, C.white); fan(t, F, s, y[1] + 0.12, 0.86, C.wh, 0.24); }
    // the frieze over the ground floor, painted pilasters, doors
    longBand(t, F, 0, lW, 3.94, 4.14, 0.1, C.pale); longBand(t, F, 0, lW, 4.14, 4.24, 0.24, C.pale); for (const [s, w] of [[5.38, 0.5], [7.0, 0.32]]) { slab(t, F.f, s, 0.3, w, 3.64, 0.13, C.pale, 0); slab(t, F.f, s, 0.02, w + 0.1, 0.76, 0.18, C.pale, 0); slab(t, F.f, s, 1.1, w * 0.55, 1.3, 0.05, C.white, 0.13); slab(t, F.f, s, 2.7, w * 0.55, 1.0, 0.05, C.white, 0.13); }
    slab(t, F.f, 6.3, 3.02, 1.02, 0.12, 0.07, C.pale, 0); slab(t, F.f, 9.0, 3.02, 2.4, 0.12, 0.07, C.pale, 0); for (const x of [-1.5, -0.75, 0, 0.75, 1.5]) slab(t, F.f, 2.9 + x, 0.46, 0.62, 0.86, 0.05, C.leaf, -0.13); for (const x of [-0.77, 0, 0.77]) slab(t, F.f, 9.0 + x, 0.54, 0.62, 0.7, 0.05, C.leaf, -0.13); for (let k = 0; k < 6; k++) slab(t, F.f, 2.9 - 0.34 + (k % 2) * 0.46, 1.4 + (k >> 1) * 0.24, 0.36, 0.16, 0.06, C.white, -0.13);
    // the crown on its stone
    slab(t, F.f, 5.36, 4.42, 0.82, 0.2, 0.09, C.pale, 0); letters(t, F.f, 'DE KROON', 5.36, 4.47, 0.09, 0.013, 0.012, C.dark); poly(t, F.f, 5.36, 4.64, [[-0.32, 0], [0.32, 0], [0.36, 0.14], [-0.36, 0.14]], 0.16, C.gold, 0.05); for (const x of [-0.24, 0, 0.24]) poly(t, F.f, 5.36 + x, 4.78, [[-0.09, 0], [0.09, 0], [0.08, 0.3], [-0.08, 0.3]], 0.13, x ? C.shut : C.h106, 0.06); poly(t, F.f, 5.36, 5.08, [[-0.3, 0], [0.3, 0], [0.12, 0.2], [-0.12, 0.2]], 0.14, C.gold, 0.06); slab(t, F.f, 5.36, 5.28, 0.12, 0.24, 0.1, C.shut, 0.07);
    // the gable: straight shoulders, a slope, a white cornice; the round light and the top hoist doors stand in it
    const top = 17.6, foot = 14.24, xs = [0.03, 0.72, 2.05, lW - 1.9, lW - 0.72, lW - 0.03];
    gableFace(t, F.f, [[xs[0], foot], [xs[5], foot], [xs[5], 14.76], [xs[4], 14.76], [xs[3], top], [xs[2], top], [xs[1], 14.76], [xs[0], 14.76]], 0.44, C.wh, 0.05, cW.map(s => ({s, w: 1.2, y: [14.92, 16.6] as V2, head: 'round' as const, cols: 2, rows: 1, frame: C.dark, ring: {w: 0.06, c: C.wh}})), C.dark);
    for (const s of cW) { slab(t, F.f, s, 14.8, 1.4, 0.12, 0.2, C.white, 0.05); slab(t, F.f, s, 16.64, 0.24, 0.26, 0.09, C.white, 0.05); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.76, 14.94, 0.07, 1.3, 0.6, C.shut, 0.05); drawHoistBeam(t, F, s, 16.95, {c: C.white, reach: 1.5, out: 0.1}); }
    ringSlab(t, F.f, 5.4, 15.76, 0.32, 0.46, 0.09, C.white, 0.05); disc(t, F.f, 5.4, 15.76, 0.32, 0.05, C.dark, 0.05); const mid = (xs[2] + xs[3]) / 2, wT = xs[3] - xs[2]; slab(t, F.f, mid, top, wT + 0.1, 0.3, 0.62, C.white, -0.4); slab(t, F.f, mid, top + 0.3, wT + 0.36, 0.3, 0.86, C.white, -0.44);
    for (const [x0, y0, x1, y1] of [[xs[2], top, xs[1], 14.76], [xs[4], 14.76, xs[3], top]]) ribbon(t, F, [[x1, y1], [x0, y0]], 0.12, 0.6, C.hard, -0.47); for (const s of [(xs[0] + xs[1]) / 2, (xs[4] + xs[5]) / 2]) slab(t, F.f, s, 14.76, 0.76, 0.1, 0.6, C.hard, -0.47);
    wallAnchors(t, F, [[0.3, 6.7], [5.4, 6.7], [10.6, 6.7], [0.3, 9.3], [5.4, 9.3], [10.6, 9.3], [0.3, 12.0], [5.4, 12.0], [10.6, 12.0]], C.iron, 0.5);
  });

  // ---- 106
  const H6 = house(2), b6 = [1.02, 2.68, 4.34], y6: V2[] = [[4.6, 6.24], [6.96, 8.56], [9.26, 10.76]];
  const f6 = front('sw223', H6.L, [[0.9, C.hard], [99, C.h106]], [...b6.flatMap(s => y6.map(y => low(s, 1.1, y, SASHD(2, 2)))), low(0.94, 0.84, [0.96, 3.76], DOORD(1.9)), low(2.72, 1.3, [1.04, 3.76], SASHD(2, 2)), low(4.5, 0.82, [1.04, 3.76], SASHD(1, 2))], (t, F) => {
    for (const s of b6) for (const y of y6) { for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.6, y[0], 0.1, y[1] - y[0] - 0.12, 0.05, C.white, 0); archBand(t, F, s, y[1] - 0.1, 1.24, 0.16, C.h106, 0.26, 0.06); slab(t, F.f, s, y[0] - 0.12, 1.34, 0.12, 0.13, C.hard, 0); }
    for (const [s, w] of [[0.94, 0.84], [2.72, 1.3], [4.5, 0.82]]) { for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 + 0.05), 1.0, 0.1, 2.62, 0.06, C.white, 0); archBand(t, F, s, 3.66, w + 0.14, 0.16, C.h106, 0.26, 0.06); slab(t, F.f, s, 2.9, w + 0.1, 0.11, 0.07, C.white, 0); } ringSlab(t, F.f, 0.94, 3.34, 0.14, 0.19, 0.04, C.white, -0.1); for (const [s, w] of [[2.72, 1.22], [4.5, 0.74]]) slab(t, F.f, s, 1.06, w, 0.6, 0.08, C.white, -0.1);
    longBand(t, F, 0, F.len, 0.84, 0.98, 0.08, C.hard); slab(t, F.f, 0.94, 0, 1.3, 0.48, 0.7, C.hard, 0); slab(t, F.f, 0.94, 0.48, 1.1, 0.44, 0.36, C.hard, 0); wallAnchors(t, F, [0.18, 1.85, 3.52, 5.2].flatMap((s): [number, number][] => [[s, 4.0], [s, 6.44], [s, 8.8], [s, 11.0]]), C.iron, 0.36);
    // the cornice swells over the middle: frieze, mould and crown follow one arc between two consoles
    const m = F.len / 2, h = m - 0.5, swell = (y: number, r: number): V2[] => Array.from({length: 13}, (_, k): V2 => { const x = -1 + k / 6; return [m + x * h, y + r * (1 - x * x)]; });
    poly(t, F.f, m, 0, [[-h, 11.5], ...swell(11.5, 0.34).slice(1, -1).map(([x, y]): V2 => [x - m, y]), [h, 11.5], [h, 12.4], [-h, 12.4]], 0.09, C.white, 0); ribbon(t, F, swell(11.52, 0.34), 0.14, 0.18, C.white, 0); for (const s of [0.27, F.len - 0.27]) { slab(t, F.f, s, 11.3, 0.36, 1.1, 0.2, C.white, 0); volute(t, F.f, s, 11.42, 0.15, s < 1 ? 1 : -1, C.white, {out: 0.2, d: 0.08, back: 0.1}); slab(t, F.f, s, 12.1, 0.42, 0.3, 0.42, C.white, 0); }
    for (const [y0, y1, d] of [[12.4, 12.56, 0.3], [12.56, 12.74, 0.5], [12.74, 12.96, 0.7]]) longBand(t, F, 0, F.len, y0, y1, d, C.white); for (const s of [0.3, F.len - 0.3]) slab(t, F.f, s, 12.96, 0.56, 0.22, 0.76, C.white, 0); drawHoistBeam(t, F, m, 12.96, {c: C.white, reach: 1.4, out: 0.12});
  });

  const seat = (k: number, y: number) => ({across: true, acrossOnFront: true, steps: [gableSeat(P(X[k], 0), P(X[k + 1], 0), y)]});
  raiseRow(b, raw, q, rings, {
    0: {depth: 14, eaves: 11.1, ridge: 14.6, rear: 9.7, ...seat(0, 11.0)}, 1: {depth: 25, eaves: 14.4, ridge: 16.9, rear: 8, ...seat(1, 14.3)}, 2: {depth: 14, eaves: 12.8, ridge: 13.4, run: 3, rear: 10},
  }, {walls: [C.cream, C.wh, C.h106], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.leaf, C.leaf, C.leaf], plainLeaves: true}, [f120, fW, f6], [L0]);
}
