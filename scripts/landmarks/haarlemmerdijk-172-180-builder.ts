import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {cantedBayOn} from './canted-bay-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {gableFace, gableSeat, type V2} from './canal-gables';
import {archBand, at, dormer, entablature, fan, ironRail, joinRow, lightRow, quayRow, raiseRow, shopBay, surround, urn, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-172-180-footprints.json';

/**
 * Haarlemmerdijk 172-180 (building coverage block F, 2026-12-23): five houses on the north-east side, 21.8 m, with live shops on the street
 * floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front (b_20241211_1256_Track12,
 * December 2024); parts that stand before the wall are brought back to their own distance. From the left:
 *  - 180: dark brick with a shallow bay of white three-light windows over three floors under a tall pointed gable;
 *  - 178: red-brown brick, a white canted bay window with a balcony on top, a white cornice;
 *  - 176: a taller brown brick front of the 1980s with french windows, two round windows and a cream cornice;
 *  - 174: brown brick, dark sashes in cream frames, a cream cornice and shop front;
 *  - 172: red brick of 1890 with stone bands, arches with keys, a stepped gable with a wooden hoist canopy, date stones over the shop.
 * Rear walls are inferred.
 */
const C = {b180: 'pink', b178: 'red', b176: 'bronze', b174: 'greyBrick', b172: 'brick', cream: 'ochre', shop: 'blue', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), TRIM = {trim: C.white, frame: C.frame, dark: C.dark};

export function buildHaarlemmerdijk172180(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-8.366, 6.044], [7.504, 21.004]), {L0, P, rings} = q, X = [-0.0, 4.11, 8.35, 13.94, 17.82, 21.78];
  joinRow(q, rings, [0, 1, 2, 3, 4]);
  const anchors = (t: BuildingTools, F: Parameters<typeof fan>[1], ss: number[], ys: number[]) => { for (const s of ss) for (const y of ys) { slab(t, F.f, s, y, 0.07, 0.36, 0.07, C.iron, 0); slab(t, F.f, s, y + 0.2, 0.16, 0.07, 0.09, C.iron, 0); } };

  // ---- 180
  const H180 = q.house(rings[0], X[0], X[1]), a180 = 2.0, e180 = H180.L.L - 0.03;
  const f180 = front('n223', H180.L, [[4.42, C.shop], [99, C.b180]], [at(0.98, 0.78, [0.1, 2.72], DOORD(2.25)), shopBay(1.5, 3.8, [0.46, 2.72], [4.02, 4.32], 0.1)], (t, F) => {
    lightRow(t, F, 0.42, 3.76, 2.92, 3.86, 5, {frame: C.white, light: 'glass'}, 0.02); slab(t, F.f, 2.65, 0.36, 2.36, 0.09, 0.12, C.white, 0); longBand(t, F, 0, F.len, 4.36, 4.46, 0.1, C.shop); slab(t, F.f, a180, 4.62, 3.1, 0.2, 0.62, C.shop, 0);
    cantedBayOn(t, F.f, {plan: {t: a180, base: 3.12, front: 2.76, out: 0.3}, body: [4.82, 14.56], colours: {wall: C.b180, trim: C.white, glass: 'glass', frame: C.frame}, windows: [[5.96, 7.9], [9.08, 11.02], [12.38, 14.36]].map(([y0, y1]) => ({y0, y1, cols: 3, rows: 2, rowWeights: [5, 4], sideCols: 1, margin: 0.06, out: 0.02})), bands: [5.84, 8.96, 12.26].map(y => ({y, h: 0.1, d: 0.1, colour: C.white})).concat([{y: 14.44, h: 0.16, d: 0.12, colour: C.white}])});
    const g: V2[] = [[0.03, 15.3], [e180, 15.3], [e180, 15.62], [e180 - 0.42, 15.66], [a180 + 0.4, 18.36], [a180 + 0.4, 19.0], [a180 - 0.36, 19.0], [a180 - 0.36, 18.36], [0.45, 15.66], [0.03, 15.62]];
    gableFace(t, F.f, g, 0.35, C.b180, 0.05, [{s: a180, w: 0.86, y: [15.34, 15.94], head: 'flat', cols: 2, frame: C.frame, ring: {w: 0.07, c: C.white}}]); slab(t, F.f, a180 + 0.02, 19.0, 0.86, 0.1, 0.5, C.white, -0.38); for (const s of [0.22, e180 - 0.2]) slab(t, F.f, s, 15.62, 0.44, 0.09, 0.5, C.white, -0.38); drawHoistBeam(t, F, a180, 18.1, {c: C.iron, reach: 1.1, out: 0.06});
  });

  // ---- 178
  const H178 = q.house(rings[1], X[1], X[2]), b178: [number, number][] = [[1.15, 1.26], [2.95, 1.26]];
  const f178 = front('n223', H178.L, [[3.04, C.white], [99, C.b178]], [...b178.map(([s, w]) => at(s, w, [6.52, 8.84], SASH(2, 2))), ...b178.map(([s, w]) => at(s, w, [9.8, 11.6], SASH(2, 2))), at(0.72, 0.78, [0.1, 2.2], DOORD(2.05)), shopBay(1.28, 2.9, [0.46, 2.32], [2.42, 2.8], 0.08), at(3.4, 0.72, [0.1, 2.2], DOORD(2.05))], (t, F) => {
    slab(t, F.f, 2.09, 0.03, 1.7, 0.4, 0.05, C.iron, 0); for (const s of [0.14, 1.19, 2.98, F.len - 0.2]) slab(t, F.f, s, 0.03, 0.12, 2.86, 0.09, C.white, 0); longBand(t, F, 0, F.len, 2.88, 3.04, 0.2, C.white);
    cantedBayOn(t, F.f, {plan: {t: 2.05, base: 3.2, front: 2.44, out: 0.56}, body: [3.08, 5.86], colours: {wall: C.white, trim: C.white, glass: 'glass', frame: C.frame}, windows: [{y0: 3.86, y1: 5.7, cols: 3, rows: 2, rowWeights: [5, 3], sideCols: 1, margin: 0.1, out: 0.02}], bands: [{y: 3.08, h: 0.12, d: 0.08, colour: C.white}, {y: 3.72, h: 0.1, d: 0.1, colour: C.white}]});
    slab(t, F.f, 2.05, 5.86, 3.5, 0.3, 0.74, C.white, 0); slab(t, F.f, 2.05, 6.16, 3.8, 0.24, 0.9, C.white, 0); ironRail(t, F, 2.05, 3.7, 6.4, 0.9, C.iron, 0.84); for (const s of [0.24, 3.86]) { slab(t, F.f, s, 6.42, 0.05, 0.9, 0.05, C.iron, 0.8); slab(t, F.f, s, 7.26, 0.05, 0.05, 0.84, C.iron, 0); }
    for (const [s, w] of b178) for (const y of [[6.52, 8.84], [9.8, 11.6]] as [number, number][]) { surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.12, C.b178, 0.22); } for (const [s, w] of b178) { for (let k = 0; k < 9; k++) slab(t, F.f, s - w / 2 + 0.1 + k * (w - 0.2) / 8, 9.86, 0.03, 0.82, 0.04, C.white, 0.05); slab(t, F.f, s, 10.68, w, 0.05, 0.05, C.white, 0.05); }
    anchors(t, F, [0.12, 2.05, F.len - 0.14], [9.18]); entablature(t, F, [11.94, 12.16, 12.58], C.white, {proj: 0.36}); dormer(t, F, 1.95, 12.58, 1.2, 0.98, TRIM, {lights: 2, out: -0.12});
  });

  // ---- 176
  const H176 = q.house(rings[2], X[2], X[3]), a176 = 2.7, side: [number, number][] = [[0.97, 1.28], [4.42, 1.28]];
  const f176 = front('n223', H176.L, [[3.0, C.iron], [99, C.b176]], [...side.flatMap(([s, w]) => [pair(4.0, 5.58), pair(7.06, 8.62), pair(10.12, 11.68)].map(y => at(s, w, y, SASH(1, 1)))), ...[pair(3.36, 5.58), pair(6.4, 8.62), pair(9.46, 11.68)].map(y => at(a176, 1.24, y, SASH(2, 2))), at(a176, 1.22, [12.9, 14.42], SASH(2, 2)), at(0.82, 0.86, [0.1, 2.5], DOORD(2.0)), shopBay(1.5, 3.96, [0.56, 2.4], [2.52, 2.88], 0.1), at(4.62, 0.86, [0.1, 2.5], DOORD(2.0))], (t, F) => {
    slab(t, F.f, 2.73, 0.03, 2.5, 0.46, 0.08, C.b178, 0); slab(t, F.f, 2.73, 0.49, 2.56, 0.08, 0.14, C.white, 0); for (const s of [1.4, 4.06]) slab(t, F.f, s, 0.1, 0.1, 2.36, 0.09, C.white, 0); longBand(t, F, 0, F.len, 2.9, 3.0, 0.26, C.iron);
    for (const [s, w] of side) for (const y of [pair(4.0, 5.58), pair(7.06, 8.62), pair(10.12, 11.68)]) { surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.16, C.b176, 0.24); ironRail(t, F, s, w + 0.1, y[0] + 0.06, 0.3, C.iron, 0.1); }
    for (const y of [pair(3.36, 5.58), pair(6.4, 8.62), pair(9.46, 11.68)]) { surround(t, F, a176, 1.24, y, C.white); fan(t, F, a176, y[1] + 0.12, 1.4, C.b176, 0.24); ironRail(t, F, a176, 1.3, y[0] + 0.02, 0.98, C.iron, 0.1); } surround(t, F, a176, 1.22, [12.9, 14.42], C.white);
    // the round windows
    for (const s of [0.96, 4.44]) { slab(t, F.f, s, 13.28, 0.74, 0.74, 0.04, 'glass', 0); archBand(t, F, s, 13.65, 0.78, 0.39, C.white, 0.14, 0.12); archBand(t, F, s, 13.65, -0.78, -0.39, C.white, 0.14, 0.12); }
    entablature(t, F, [14.74, 15.24, 15.74], C.cream, {proj: 0.46}); drawHoistBeam(t, F, a176, 15.0, {c: C.iron, reach: 0.9, out: 0.06});
  });

  // ---- 174
  const H174 = q.house(rings[3], X[3], X[4]), b174 = [1.0, 2.83], y174 = [pair(4.5, 6.6), pair(7.3, 9.1)];
  const f174 = front('n223', H174.L, [[4.1, C.cream], [99, C.b174]], [...cells(b174, 1.2, y174, SASHD(1, 2)), at(0.56, 0.7, [0.1, 3.2], DOORD(2.25)), at(1.52, 0.72, [0.1, 3.2], DOORD(2.25)), shopBay(2.12, 3.76, [0.62, 3.0], [3.32, 3.6], 0.1)], (t, F) => {
    for (const s of [0.1, 1.04, 2.0, F.len - 0.06]) slab(t, F.f, s, 0.03, 0.12, 3.2, 0.09, C.cream, 0); longBand(t, F, 0, F.len, 3.28, 3.62, 0.05, C.iron); longBand(t, F, 0, F.len, 3.94, 4.1, 0.24, C.cream);
    for (const s of b174) for (const y of y174) { surround(t, F, s, 1.2, y, C.cream); fan(t, F, s, y[1] + 0.12, 1.36, C.b174, 0.2); } anchors(t, F, [0.12, 1.92, F.len - 0.14], [6.86]);
    entablature(t, F, [9.44, 9.94, 10.6], C.cream, {proj: 0.54}); dormer(t, F, 1.9, 10.6, 1.06, 0.72, TRIM, {lights: 2, out: -0.1, flat: true}); drawHoistBeam(t, F, 1.8, 9.8, {c: C.white, reach: 0.9, out: 0.06});
  });

  // ---- 172
  const H172 = q.house(rings[4], X[4], X[5]), a172 = H172.L.L / 2, e172 = H172.L.L - 0.03, b172 = [1.2, 2.75], y172 = [pair(5.62, 7.46), pair(8.76, 10.42)];
  const f172 = front('n223', H172.L, [[4.96, C.white], [99, C.b172]], [...cells(b172, 1.06, y172, SASHD(2, 2)), at(0.88, 0.76, [0.1, 4.0], DOORD(2.6)), shopBay(1.56, 3.52, [0.76, 3.5], [3.7, 4.04], 0.06)], (t, F) => {
    longBand(t, F, 0, F.len, 0.03, 0.42, 0.05, C.iron); for (const s of [0.22, 1.42, F.len - 0.2]) slab(t, F.f, s, 0.46, 0.18, 3.7, 0.08, C.white, 0); longBand(t, F, 0, F.len, 4.12, 4.24, 0.16, C.white); for (const [s, w] of [[1.0, 1.4], [2.84, 1.6]]) slab(t, F.f, s, 4.34, w, 0.36, 0.06, C.cream, 0); longBand(t, F, 0, F.len, 4.82, 4.98, 0.2, C.hard);
    for (const [s, w] of [[0.96, 0.32], [a172, 0.62], [2.96, 0.32]]) slab(t, F.f, s, 5.04, w, w > 0.4 ? 0.36 : 0.2, 0.06, C.white, 0); longBand(t, F, 0, F.len, 5.46, 5.58, 0.14, C.hard); longBand(t, F, 0, F.len, 8.5, 8.68, 0.16, C.hard);
    // brick tympana under arches with stone keys and springers
    for (const s of b172) for (const [y0, y1] of y172) {
      slab(t, F.f, s, y1 + 0.02, 1.2, 0.1, 0.1, C.white, 0); archBand(t, F, s, y1 + 0.14, 1.12, 0.6, C.b172, 0.24, 0.1); slab(t, F.f, s, y1 + 0.7, 0.18, 0.38, 0.16, C.white, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.5, y1 + 0.52, 0.2, 0.16, 0.14, C.white, 0); void y0;
    }
    for (const [x0, x1] of [[0, 0.3], [0.44, 0.62], [1.78, 2.17], [3.33, 3.5], [3.66, F.len]]) for (const y of [5.98, 6.42, 6.86, 7.3, 8.98, 9.42, 9.86, 10.3, 10.72]) longBand(t, F, x0, x1, y, y + 0.12, 0.05, C.white); longBand(t, F, 0, F.len, 11.5, 11.62, 0.07, C.white); longBand(t, F, 0, F.len, 12.1, 12.34, 0.24, C.hard);
    const w0 = 1.5, w1 = 1.18, w2 = 0.6, g: V2[] = [[0.03, 12.0], [e172, 12.0], [e172, 12.34], [a172 + w0, 12.34], [a172 + w0, 13.26], [a172 + w1, 13.26], [a172 + w1, 14.12], [a172 + w2, 14.12], [a172 + w2, 15.54], [a172 - w2, 15.54], [a172 - w2, 14.12], [a172 - w1, 14.12], [a172 - w1, 13.26], [a172 - w0, 13.26], [a172 - w0, 12.34], [0.03, 12.34]];
    gableFace(t, F.f, g, 0.35, C.b172, 0.05, [{s: a172, w: 0.9, y: [12.44, 13.1], head: 'flat', cols: 2, frame: C.dark, ring: {w: 0.06, c: C.white}}]);
    for (const [s, w, y] of [[a172, 1.36, 15.54], [a172 - (w1 + w2) / 2, 0.66, 14.12], [a172 + (w1 + w2) / 2, 0.66, 14.12], [a172 - (w0 + w1) / 2, 0.42, 13.26], [a172 + (w0 + w1) / 2, 0.42, 13.26]]) slab(t, F.f, s, y, w, 0.11, 0.52, C.white, -0.4);
    for (const sg of [-1, 1]) { urn(t, F, a172 + sg * 1.36, 13.37, 0.5, 0.12, C.white, -0.1); urn(t, F, a172 + sg * 1.72, 12.34, 0.42, 0.15, C.white, 0.02); for (const y of [12.62, 13.0]) slab(t, F.f, a172 + sg * 1.3, y, 0.36, 0.12, 0.05, C.white, 0.05); slab(t, F.f, a172 + sg * 0.56, 13.3, 0.12, 0.66, 0.4, C.white, 0.05); slab(t, F.f, a172 + sg * 1.0, 13.7, 0.28, 0.12, 0.05, C.white, 0.05); }
    slab(t, F.f, a172, 13.96, 1.34, 0.14, 0.6, C.hard, 0.05); slab(t, F.f, a172, 14.72, 0.4, 0.4, 0.05, C.iron, 0.05); drawHoistBeam(t, F, a172, 13.7, {c: C.iron, reach: 1.0, out: 0.06});
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 12, eaves: 15.3, ridge: 18.5, across: true, acrossOnFront: true, steps: [gableSeat(P(X[0], 0), P(X[1], 0), 15.3)]}, 1: {depth: 11, eaves: 12.5, ridge: 15.2, run: 4}, 2: {depth: 11, eaves: 15.66, ridge: 15.76, run: 1}, 3: {depth: 11, eaves: 10.5, ridge: 12.7, run: 4}, 4: {depth: 11, eaves: 12.0, ridge: 14.9, across: true, acrossOnFront: true, steps: [gableSeat(P(X[4], 0), P(X[5], 0), 12.0)]},
  }, {walls: [C.b180, C.b178, C.b176, C.b174, C.b172], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.iron, C.iron, C.cream, C.iron]}, [f180, f178, f176, f174, f172], [L0]);
}
