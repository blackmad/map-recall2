import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {gableFace, type V2} from './canal-gables';
import {cantedBayOn} from './canted-bay-kit';
import {archBand, at, dormer, entablature, ironRail, joinRow, lightRow, quayRow, raiseRow, ribbon, shopBay, shopFrame, urn, type RowSource} from './quay-row-kit';
import source from './haarlemmerdijk-6-14-footprints.json';

/**
 * Haarlemmerdijk 6-14 (building coverage block F, 2026-12-22): five narrow houses on the north-east side, 21 m, with live shops on the street
 * floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front
 * (b_20241211_1256_Track12, December 2024); parts that stand before the wall are brought back to their own distance. From the left:
 *  - 14: grey-brown brick of 1905, a green framed oriel over two floors with a balcony on top, a cut-off gable;
 *  - 12: orange and brown brick, a narrow cream oriel in two tiers between round arches;
 *  - 10: low white plaster front with dark windows;
 *  - 8: plastered spout gable with a hatch and wall anchors;
 *  - 6: near-black brick, thick white window frames with leaded top lights.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {b14: 'red', b12: 'pink', in12: 'bronze', plaster: 'ochre', b6: 'blue', green: 'green', cream: 'sandstone', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
const anchor = (b: BuildingTools, F: FR, s: number, y: number) => { slab(b, F.f, s, y, 0.07, 0.4, 0.07, C.iron, 0); slab(b, F.f, s, y + 0.12, 0.16, 0.14, 0.05, C.iron, 0); };

export function buildHaarlemmerdijk614(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-18.67, -8.28], [-3.17, 6.05]), {L0, rings} = q;
  joinRow(q, rings, [4, 3, 2, 1, 0]);

  // ---- 14: the green oriel
  const H14 = q.house(rings[4], 0, 4.02), aO = 2.08;
  const f14 = front('n223', H14.L, [[3.95, C.cream], [99, C.b14]], [at(aO, 2.0, [10.0, 11.8], SASH(2, 2)), shopBay(0.72, 2.72, [0.42, 3.2], [3.36, 3.82]), at(3.36, 0.66, [0.1, 3.1], DOOR(2.35))], (t, F) => {
    shopFrame(t, F, [3.26, 3.88, 3.98], [[0.24, 0.36], [2.88, 0.14], [F.len - 0.16, 0.28]], {pier: C.cream, fascia: C.cream, cornice: C.iron}, {proj: 0.3}); for (const s of [0.24, F.len - 0.18]) poly(t, F.f, s, 3.98, [[-0.18, 0], [0.18, 0], [0.18, 0.3], [0.1, 0.42], [-0.1, 0.42], [-0.18, 0.3]], 0.3, C.cream, 0);
    cantedBayOn(t, F.f, {plan: {t: aO, base: 2.95, front: 1.7, out: 0.62}, body: [4.05, 9.85], colours: {wall: C.white, trim: C.green, glass: 'glass', frame: C.green}, windows: [{y0: 5.2, y1: 6.85, cols: 2, rows: 1, sideCols: 1, margin: 0.08, out: 0.02}, {y0: 8.0, y1: 9.6, cols: 2, rows: 1, sideCols: 1, margin: 0.08, out: 0.02}], bands: [{y: 4.08, h: 0.1, d: 0.07, colour: C.green}, {y: 5.0, h: 0.09, d: 0.07, colour: C.green}, {y: 6.95, h: 0.09, d: 0.07, colour: C.green}, {y: 7.82, h: 0.09, d: 0.07, colour: C.green}, {y: 9.72, h: 0.18, d: 0.14, colour: C.green}]});
    ironRail(t, F, aO, 1.75, 9.9, 0.95, C.white, 0.6); for (const sg of [-1, 1]) for (const o of [0.05, 0.32]) slab(t, F.f, aO + sg * (1.38 - o * 0.7), 9.9, 0.05, 0.95, 0.05, C.white, o);
    for (const y of [5.6, 7.75, 10.75, 11.55]) for (const [x0, x1] of [[0.02, 0.55], [3.58, 4.0]]) longBand(t, F, x0, x1, y, y + 0.09, 0.03, C.b12); archBand(t, F, aO, 11.86, 2.2, 0.1, C.b12, 0.24, 0.1);
    gableFace(t, F.f, [[0.03, 11.2], [F.len - 0.03, 11.2], [F.len - 0.03, 11.62], [3.62, 11.85], [3.42, 12.75], [0.6, 12.75], [0.4, 11.75], [0.03, 11.5]].map(([x, y]): V2 => [x, y + 0.55]), 0.35, C.b14, 0.03, []); slab(t, F.f, 2.01, 13.28, 2.95, 0.12, 0.45, C.hard, -0.28); for (const s of [0.2, F.len - 0.2]) slab(t, F.f, s, 12.02, 0.36, 0.13, 0.45, C.hard, -0.28); drawHoistBeam(t, F, aO, 12.65, {c: C.iron, reach: 1.0, out: 0.08});
  });

  // ---- 12: the narrow oriel
  const H12 = q.house(rings[3], 4.02, 8.33), s12 = [0.94, 3.36], a12 = 2.16;
  const f12 = front('n223', H12.L, [[3.42, C.white], [99, C.b12]], [...s12.flatMap(s => [at(s, 0.7, [4.0, 5.85], SASH(1, 2), {head: {spring: 5.72, segmental: true}}), at(s, 0.7, [6.75, 8.7], SASH(1, 2))]), shopBay(0.55, 3.75, [0.12, 2.3], [2.42, 2.95])], (t, F) => {
    shopFrame(t, F, [2.36, 3.05, 3.4], [[0.24, 0.36], [F.len - 0.24, 0.36]], {pier: C.white, fascia: C.iron, cornice: C.white}, {proj: 0.32}); for (const s of [0.24, F.len - 0.24]) slab(t, F.f, s, 0.02, 0.44, 1.15, 0.17, C.iron, 0);
    for (const s of s12) { for (const [y0, y1] of [[4.0, 5.9], [6.75, 8.7]]) { for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.55, y0 - 0.1, 0.3, y1 - y0 + 0.3, 0.05, C.in12, 0); slab(t, F.f, s, y0 - 0.12, 0.95, 0.12, 0.14, C.hard, 0); } archBand(t, F, s, 5.95, 1.0, 0.18, C.in12, 0.22, 0.09); archBand(t, F, s, 8.8, 1.02, 0.48, C.in12, 0.22, 0.12); poly(t, F.f, s, 8.8, Array.from({length: 9}, (_, k): V2 => [0.4 * Math.cos(k * Math.PI / 8), 0.36 * Math.sin(k * Math.PI / 8)]), 0.04, C.cream, 0); }
    for (const y of [5.98, 8.72]) for (const [x0, x1] of [[0.02, 0.36], [F.len - 0.4, F.len - 0.02]]) longBand(t, F, x0, x1, y, y + 0.14, 0.08, C.cream);
    cantedBayOn(t, F.f, {plan: {t: a12, base: 1.42, front: 0.78, out: 0.45}, body: [4.05, 7.1], corbel: {y0: 3.5, foot: 0.5, colour: C.cream}, colours: {wall: C.cream, trim: C.cream, glass: 'glass', frame: C.cream}, windows: [{y0: 4.35, y1: 6.15, cols: 1, rows: 2, rowWeights: [2.4, 1], sideCols: 1, margin: 0.07, out: 0.02}], bands: [{y: 4.1, h: 0.14, d: 0.07, colour: C.cream}, {y: 6.35, h: 0.18, d: 0.12, colour: C.cream}, {y: 6.98, h: 0.12, d: 0.06, colour: C.cream}]});
    cantedBayOn(t, F.f, {plan: {t: a12, base: 1.2, front: 0.66, out: 0.36}, body: [7.15, 10.0], colours: {wall: C.cream, trim: C.cream, glass: 'glass', frame: C.cream}, windows: [{y0: 7.4, y1: 9.35, cols: 1, rows: 2, rowWeights: [2.4, 1], sideCols: 1, margin: 0.06, out: 0.02}], bands: [{y: 9.5, h: 0.14, d: 0.08, colour: C.cream}, {y: 9.92, h: 0.16, d: 0.14, colour: C.cream}]});
    longBand(t, F, 0, F.len, 9.62, 9.78, 0.1, C.cream); for (const [x0, x1] of [[0, 1.45], [2.85, F.len]]) slab(t, F.f, (x0 + x1) / 2, 9.8, x1 - x0, 0.14, 0.22, C.cream, -0.08); for (const s of [0.18, F.len - 0.18]) { slab(t, F.f, s, 9.92, 0.26, 0.12, 0.26, C.cream, -0.12); urn(t, F, s, 10.04, 0.42, 0.14, C.cream, -0.0); }
  });

  // ---- 10: white plaster
  const H10 = q.house(rings[2], 8.33, 12.49), b10 = [1.12, 3.1], y10 = [pair(3.65, 5.15), pair(6.02, 7.55)];
  const f10 = front('n223', H10.L, [[3.4, C.white], [99, C.white]], [...cells(b10, 1.2, y10, SASHD(1, 2)), shopBay(0.3, 2.85, [0.5, 2.7], [2.88, 3.34]), at(3.52, 0.9, [0.1, 2.7], DOORD(2.1))], (t, F) => {
    longBand(t, F, 0, F.len, 2.78, 3.4, 0.09, C.white); longBand(t, F, 0, F.len, 3.42, 3.52, 0.16, C.hard); for (const s of [0.14, 2.98, F.len - 0.1]) for (let k = 0; k < 7; k++) slab(t, F.f, s, 0.5 + k * 0.32, 0.16, 0.16, 0.06, k % 2 ? C.white : C.iron, 0); slab(t, F.f, 1.55, 0.06, 2.8, 0.4, 0.12, C.hard, 0);
    for (const s of b10) for (const [y0, y1] of y10) { for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.68, y0, 0.1, y1 - y0 + 0.02, 0.05, C.hard, 0); slab(t, F.f, s, y1 + 0.02, 1.5, 0.12, 0.09, C.hard, 0); slab(t, F.f, s, y0 - 0.12, 1.42, 0.11, 0.13, C.hard, 0); }
    longBand(t, F, 0, F.len, 7.98, 8.06, 0.08, C.hard); entablature(t, F, [8.1, 8.55, 9.0], C.white, {proj: 0.42});
  });

  // ---- 8: the plastered spout gable
  const H8 = q.house(rings[1], 12.49, 16.88), b8 = [1.28, 3.2], a8 = 2.22;
  const f8 = front('n223', H8.L, [[3.0, C.white], [99, C.plaster]], [...cells(b8, 1.36, [pair(3.72, 5.35), pair(6.3, 7.88)], SASHD(1, 2)), ...[1.5, 3.05].map(s => at(s, 1.06, [8.75, 10.05], SASHD(1, 2))), at(0.62, 0.7, [0.1, 2.68], DOORD(2.1)), at(1.6, 0.78, [0.1, 2.08], DOORD(2.0)), shopBay(2.2, 4.02, [0.58, 2.62], [2.68, 3.0], 0.3)], (t, F) => {
    longBand(t, F, 0, F.len, 2.7, 3.04, 0.1, C.white); longBand(t, F, 0, F.len, 3.04, 3.16, 0.22, C.hard); slab(t, F.f, 2.6, 2.5, 2.9, 0.12, 0.55, C.green, 0); slab(t, F.f, 2.6, 2.28, 2.9, 0.26, 0.05, C.green, 0.5); for (const s of [0.12, F.len - 0.14]) slab(t, F.f, s, 0.02, 0.2, 2.65, 0.1, C.iron, 0);
    for (const s of b8) for (const [y0, y1] of [[3.72, 5.35], [6.3, 7.88]]) { slab(t, F.f, s, y0 - 0.1, 1.5, 0.1, 0.12, C.hard, 0); slab(t, F.f, s, y1 + 0.02, 1.5, 0.07, 0.05, C.hard, 0); } for (const s of [1.5, 3.05]) slab(t, F.f, s, 8.64, 1.2, 0.1, 0.12, C.hard, 0); for (const s of [0.3, a8, 4.12]) for (const y of [5.5, 8.15, 10.1]) anchor(t, F, s, y);
    gableFace(t, F.f, [[0.03, 10.1], [F.len - 0.03, 10.1], [F.len - 0.03, 10.58], [3.95, 10.62], [a8 + 0.16, 12.75], [a8 - 0.16, 12.75], [0.46, 10.62], [0.03, 10.58]], 0.35, C.plaster, 0.04, [{s: a8, w: 0.56, y: [10.72, 11.45], frame: C.dark, depth: 0.05}]);
    for (const sg of [-1, 1]) { ribbon(t, F, sg < 0 ? [[0.42, 10.64], [a8 - 0.18, 12.78]] : [[a8 + 0.18, 12.78], [3.98, 10.64]], 0.09, 0.46, C.hard, -0.28); } for (const s of [0.24, F.len - 0.24]) slab(t, F.f, s, 10.58, 0.5, 0.13, 0.5, C.hard, -0.28); slab(t, F.f, a8, 12.76, 0.44, 0.12, 0.46, C.hard, -0.28); drawHoistBeam(t, F, a8 + 0.08, 11.95, {c: C.iron, reach: 1.1, out: 0.06});
  });

  // ---- 6: leaded lights
  const H6 = q.house(rings[0], 16.88, 21.11), b6 = [1.26, 3.2], y6 = [pair(3.72, 5.42), pair(6.15, 7.95)];
  const f6 = front('n223', H6.L, [[3.1, C.white], [99, C.b6]], [...cells(b6, 1.3, y6, SASH(1, 2)), shopBay(0.3, 2.2, [0.42, 2.35], [3.02, 3.38]), at(2.92, 0.8, [0.1, 2.85], DOORD(2.15)), at(3.8, 0.64, [0.1, 2.85], DOORD(2.15))], (t, F) => {
    longBand(t, F, 0, F.len, 2.98, 3.12, 0.1, C.white); longBand(t, F, 0, F.len, 3.12, 3.42, 0.05, C.white); longBand(t, F, 0, F.len, 3.42, 3.54, 0.26, C.white); lightRow(t, F, 0.35, 2.15, 2.46, 2.9, 3, {frame: C.white, light: 'glass'}); for (const s of [0.12, 2.36, 3.42, F.len - 0.06]) slab(t, F.f, s, 0.02, 0.12, 2.95, 0.08, C.white, 0); slab(t, F.f, 1.25, 0.04, 2.0, 0.46, 0.09, C.iron, 0);
    for (const s of b6) for (const [y0, y1] of y6) { for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.71, y0 - 0.02, 0.12, y1 - y0 + 0.04, 0.05, C.white, 0); slab(t, F.f, s, y1 + 0.02, 1.54, 0.12, 0.05, C.white, 0); slab(t, F.f, s, y0 - 0.14, 1.54, 0.12, 0.12, C.white, 0); }
    entablature(t, F, [8.5, 9.05, 9.62], C.white, {proj: 0.52}); dormer(t, F, 2.3, 9.62, 1.05, 0.75, TRIM, {out: -0.06}); drawHoistBeam(t, F, 2.3, 10.4, {c: C.white, reach: 1.2, out: 0.08});
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 9, eaves: 9.6, ridge: 11.8, run: 3}, 1: {depth: 9, eaves: 10.5, ridge: 12.6, across: true, acrossOnFront: true}, 2: {depth: 9, eaves: 8.95, ridge: 10.2, run: 3}, 3: {depth: 9, eaves: 9.75, ridge: 12.0, run: 3.5}, 4: {depth: 9, eaves: 12.0, ridge: 13.2, run: 3},
  }, {walls: [C.b6, C.plaster, C.white, C.b12, C.b14], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.green, null, C.iron, C.iron, C.iron]}, [f14, f12, f10, f8, f6], [L0]);
}
