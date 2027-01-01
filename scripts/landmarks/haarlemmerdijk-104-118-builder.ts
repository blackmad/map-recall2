import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {bellGable, crest, gableSeat, type V2} from './canal-gables';
import {at, entablature, fan, headsAndSills, joinRow, lightRow, quayRow, raiseRow, shopBay, surround, wallAnchors, type RowSource} from './quay-row-kit';
import {stripedAwningOn} from './striped-awning-kit';
import source from './haarlemmerdijk-104-118-footprints.json';

/**
 * Haarlemmerdijk 104-118 (building coverage block F, 2026-12-22): eight fronts on five BAG buildings on the north-east side, 36 m, with
 * live shops on the street floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front
 * (b_20241211_1256_Track12, December 2024); parts that stand before the wall are brought back to their own distance. From the left:
 *  - 118: a dark brick bell gable on a white wooden shop front of two rows of small panes;
 *  - 116: brown brick, big white-framed sashes, a high white cornice, dark green shop doors;
 *  - 108-114: new houses of about 2000 in the old rhythm: slate-black brick under a white cornice, red brick piers with glass
 *    balustrades, slate-black brick over a white floor of tall lights with a white floor set back on top;
 *  - 106: a low bell gable with carved white feet over a dark chocolate shop;
 *  - 104: the same new houses again, slate-black and red, red awnings over the shop.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {b118: 'pink', b116: 'bronze', slab: 'greyBrick', red: 'red', panel: 'sandstone', green: 'green', awning: 'gold', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);

export function buildHaarlemmerdijk104118(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-29.813, -13.822], [-3.218, 10.807]), {L0, P, settle, rings} = q;
  const X = [0, 3.96, 8.26, 13.1, 17.85, 22.0, 26.21, 31.45, 36.25];
  // 108-114 and 104 are rows of houses on one BAG building each: split behind the street
  const cut = (f0: V2, f1: V2, r0: V2, r1: V2, marks: number[]) => {
    const s0 = marks[0], len = marks[marks.length - 1] - s0, back = (s: number): V2 => { const k = (s - s0) / len; return [r0[0] + (r1[0] - r0[0]) * k, r0[1] + (r1[1] - r0[1]) * k]; }, fore = (s: number): V2 => { const k = (s - s0) / len; return [f0[0] + (f1[0] - f0[0]) * k, f0[1] + (f1[1] - f0[1]) * k]; };
    return marks.slice(1).map((m, k) => settle([fore(marks[k]), fore(m), back(m), back(marks[k])]));
  };
  [rings[2], rings[5], rings[6]] = cut([-23.643, -8.327], [-13.529, 0.984], [-10.163, -22.967], [-0.051, -13.657], [X[2], X[3], X[4], X[5]]);
  [rings[0], rings[7]] = cut([-10.443, 3.836], [-3.218, 10.807], [3.137, -10.721], [10.523, -3.921], [X[6], X[7], X[8]]);
  joinRow(q, rings, [4, 3, 2, 5, 6, 1, 0, 7]);

  // ---- 118
  const H118 = q.house(rings[4], X[0], X[1]), b118 = [0.67, 1.98, 3.28], y118 = [pair(5.05, 6.62), pair(7.04, 8.34)], a118 = 1.98;
  const f118 = front('n223', H118.L, [[4.2, C.white], [99, C.b118]], [...cells(b118, 0.78, y118, SASH(2, 3)), at(1.0, 1.5, [2.76, 4.04], SASHD(4, 3)), at(3.02, 1.32, [2.76, 4.04], SASHD(4, 3)), at(0.62, 0.66, [0.1, 1.98], DOOR(1.55)), at(1.5, 0.64, [0.1, 1.98], DOORD(1.55)), shopBay(2.34, 3.7, [0.58, 2.4], [2.46, 2.7])], (t, F) => {
    longBand(t, F, 0, F.len, 4.2, 4.38, 0.1, C.white); longBand(t, F, 0, F.len, 4.38, 4.5, 0.24, C.white); longBand(t, F, 0, F.len, 2.5, 2.7, 0.1, C.white); for (const s of [0.12, 2.06, F.len - 0.12]) slab(t, F.f, s, 0.03, 0.2, 4.15, 0.08, C.white, 0); slab(t, F.f, 3.02, 0.04, 1.36, 0.56, 0.06, C.white, 0); slab(t, F.f, 1.0, 2.76, 0.1, 1.28, 0.07, C.white, 0);
    // the two oval lights over the doors
    for (const s of [0.62, 1.5]) { slab(t, F.f, s, 2.08, 0.66, 0.34, 0.05, C.dark, 0); for (const [w, y] of [[0.72, 2.05], [0.72, 2.41]]) slab(t, F.f, s, y, w, 0.05, 0.09, C.white, 0); slab(t, F.f, s, 2.22, 0.5, 0.05, 0.09, C.white, 0); }
    for (const s of b118) for (const y of y118) { surround(t, F, s, 0.78, y, C.white); fan(t, F, s, y[1] + 0.12, 0.9, C.b118, 0.22); } slab(t, F.f, b118[1], 7.0, 0.78, 0.44, 0.05, C.white, -0.08); wallAnchors(t, F, [[0.2, 8.6], [1.34, 8.6], [2.62, 8.6], [3.78, 8.6]], C.iron, 0.45);
    bellGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: a118, neckHalf: 0.8, shoulderY: 9.38, clawTopY: 10.6, corniceY: 10.86, corniceH: 0.16, corniceHalf: 0.92, apexY: 11.56, thick: 0.35, crown: 'segment'}, {brick: C.b118, stone: C.b118, frame: C.frame, footY: 8.86, feet: {kind: 'scroll', r: 0.17}, band: 0.08, lights: [{s: a118, w: 0.96, y: [9.2, 10.06], cols: 2, rows: 2, frame: C.white, depth: 0.01, ring: {w: 0.07, c: C.white}}]});
    for (const s of [0.24, F.len - 0.24]) slab(t, F.f, s, 9.36, 0.42, 0.12, 0.42, C.white, -0.1); for (const sg of [-1, 1]) slab(t, F.f, a118 + sg * 0.82, 10.9, 0.24, 0.12, 0.24, C.white, 0.06); drawHoistBeam(t, F, a118 + 0.05, 10.75, {c: C.white, reach: 1.2, out: 0.06});
  });

  // ---- 116
  const H116 = q.house(rings[3], X[1], X[2]), b116 = [1.42, 3.12], y116 = [pair(4.02, 5.64), pair(6.52, 8.12), pair(8.7, 10.28)];
  const f116 = front('n223', H116.L, [[3.72, C.white], [99, C.b116]], [...cells(b116, 1.16, y116, SASHD(2, 2)), at(1.3, 0.64, [0.1, 2.1], DOORD(1.98)), shopBay(1.94, 2.98, [0.42, 2.24], [2.36, 2.62]), at(3.64, 0.66, [0.1, 2.1], DOORD(1.98))], (t, F) => {
    lightRow(t, F, 0.86, 4.12, 2.76, 3.28, 7, {frame: C.green, light: 'glass'}, 0.04); slab(t, F.f, 2.49, 2.7, 3.36, 0.07, 0.1, C.green, 0); slab(t, F.f, 2.49, 3.29, 3.36, 0.07, 0.1, C.green, 0); longBand(t, F, 0, F.len, 3.66, 3.78, 0.13, C.hard); slab(t, F.f, 0.2, 0.03, 0.34, 10.2, 0.05, C.hard, 0);
    slab(t, F.f, 2.46, 0.04, 1.1, 0.5, 0.06, C.hard, 0); for (const s of [1.9, 3.02]) slab(t, F.f, s, 0.5, 0.09, 1.8, 0.08, C.white, 0); for (const s of [1.3, 3.64]) slab(t, F.f, s, 2.1, 0.78, 0.14, 0.09, C.white, 0);
    headsAndSills(t, F, b116, 1.16, y116, C.b116, C.white); for (const s of b116) for (const y of y116) surround(t, F, s, 1.16, y, C.white);
    entablature(t, F, [10.44, 10.86, 11.4], C.white, {proj: 0.66}); longBand(t, F, 0, F.len, 10.3, 10.44, 0.1, C.white); for (const s of [1.42, 3.12]) slab(t, F.f, s, 10.6, 1.2, 0.2, 0.1, C.white, 0); drawHoistBeam(t, F, 2.3, 11.6, {c: C.white, reach: 1.3, out: 0.06});
  });

  // ---- the new houses: one hand for slate-black, red and white fronts
  const SY = [pair(4.05, 5.35), pair(6.45, 7.78), pair(8.92, 10.2)], pane = (t: BuildingTools, F: FR, s: number, w: number, y: V2, side: Col) => {
    slab(t, F.f, s, y[1] + 0.02, w + 0.1, 0.16, 0.1, C.hard, 0); slab(t, F.f, s, y[0] - 0.12, w + 0.1, 0.1, 0.13, C.hard, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 + 0.03), y[0], 0.07, y[1] - y[0], 0.06, side, 0);
  };
  const slateTop = (t: BuildingTools, F: FR, s: number[], drain: number) => { for (const x of s) for (const y of SY) pane(t, F, x, 1.2, y, C.iron); slab(t, F.f, drain, 2.95, 0.08, 7.4, 0.1, C.white, 0); longBand(t, F, 0.01, F.len - 0.01, 10.36, 10.44, 0.1, C.white); entablature(t, F, [10.44, 10.66, 11.14], C.white, {proj: 0.6}); longBand(t, F, 0, F.len, 2.88, 3.0, 0.16, C.white); };
  /** the white floor set back on the roof: a strip of lights under a stepped white edge */
  const attic = (t: BuildingTools, F: FR) => { slab(t, F.f, F.len / 2, 11.2, F.len - 0.26, 3.4, 5.9, C.white, -7.1); for (let k = 0; k < 5; k++) slab(t, F.f, F.len * (k + 0.75) / 5.5, 13.55, 0.62, 0.36, 0.06, C.dark, -1.2); for (const [y, d] of [[14.25, 0.3], [14.6, 0.5]]) slab(t, F.f, F.len / 2, y, F.len - 0.08, 0.16, 6.1 + d, C.hard, -7.2); };
  const LIGHTS = (s: number) => at(s, 1.56, [3.42, 5.3], SASH(3, 2));
  const whiteFloor = (t: BuildingTools, F: FR, s: [number, number]) => { longBand(t, F, 0, F.len, 5.54, 5.68, 0.16, C.white); for (const x of s) { slab(t, F.f, x, 3.88, 1.56, 0.07, 0.08, C.white, -0.05); slab(t, F.f, x, 3.32, 1.72, 0.08, 0.1, C.white, 0); } longBand(t, F, 0, F.len, 3.06, 3.16, 0.08, C.white); };
  /** the entrance to the homes: dark glass in white bars, grey letter boxes */
  const hall = (t: BuildingTools, F: FR, s: number) => { for (const x of [-0.76, 0, 0.76]) slab(t, F.f, s + x, 0.04, 0.08, 3.0, 0.08, C.white, 0); slab(t, F.f, s, 2.06, 1.5, 0.08, 0.08, C.white, 0); slab(t, F.f, s - 0.38, 0.86, 0.66, 0.52, 0.06, C.panel, 0); };

  // ---- 114: slate-black
  const H114 = q.house(rings[2], X[2], X[3]), b114 = [1.45, 3.42];
  const f114 = front('n223', H114.L, [[2.9, C.white], [99, C.slab]], [...cells(b114, 1.2, SY, SASHD(2, 1)), shopBay(0.72, 4.58, [0.42, 2.46], [2.56, 2.82], 0.06)], (t, F) => { slateTop(t, F, b114, 0.4); slab(t, F.f, 2.65, 0.03, 3.9, 0.34, 0.06, C.hard, 0); for (const s of [0.66, 4.64]) slab(t, F.f, s, 0.37, 0.09, 2.16, 0.08, C.white, 0); });

  // ---- 112: red piers and glass balustrades
  const H112 = q.house(rings[5], X[3], X[4]), b112: [number, number][] = [[1.22, 1.4], [3.36, 1.6]], y112: V2[] = [[3.4, 5.32], [5.86, 7.78], [8.38, 10.18], [10.88, 12.6]];
  const f112 = front('n223', H112.L, [[99, C.red]], [...b112.flatMap(([s, w]) => y112.map(y => at(s, w, y, SASHD(2, 1)))), ...b112.map(([s, w]) => shopBay(s - w / 2, s + w / 2, [0.12, 2.0], [2.04, 2.3]))], (t, F) => {
    for (const [s, w] of b112) { slab(t, F.f, s, 2.36, w, 0.98, 0.04, C.panel, 0); for (let k = 0; k < 5; k++) slab(t, F.f, s, 2.44 + k * 0.18, w, 0.03, 0.09, C.hard, 0); slab(t, F.f, s, 2.02, w, 0.32, 0.09, C.white, 0);
      for (const [y0, y1] of y112) { slab(t, F.f, s, y0 + 0.02, w - 0.04, 0.92, 0.03, C.panel, 0.03); slab(t, F.f, s, y0 + 0.94, w, 0.05, 0.08, C.hard, 0.02); slab(t, F.f, s, y1 + 0.02, w, 0.14, 0.06, C.hard, 0); slab(t, F.f, s, y0 - 0.1, w, 0.1, 0.12, C.hard, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 - 0.02), y0, 0.06, y1 - y0, 0.05, C.white, 0); } slab(t, F.f, s, 0.03, w, 0.07, 0.1, C.hard, 0); }
    for (let k = 0; k < 4; k++) longBand(t, F, 0, F.len, 13.12 + k * 0.14, 13.2 + k * 0.14, 0.06 + k * 0.03, C.red);
  });

  // ---- 108: slate-black on a white floor
  const H108 = q.house(rings[6], X[4], X[5]), b108 = [1.06, 3.0];
  const f108 = front('n223', H108.L, [[5.6, C.white], [99, C.slab]], [...cells(b108, 1.2, SY.slice(1), SASHD(2, 1)), LIGHTS(1.02), LIGHTS(2.96), shopBay(0.24, 1.8, [0.46, 2.6], [2.66, 2.94], 0.08), at(2.96, 1.5, [0.1, 3.0], SASHD(2, 1))], (t, F) => { for (const x of b108) for (const y of SY.slice(1)) pane(t, F, x, 1.2, y, C.iron); whiteFloor(t, F, [1.02, 2.96]); hall(t, F, 2.96); slab(t, F.f, 1.02, 0.03, 1.7, 0.4, 0.06, C.hard, 0); longBand(t, F, 0, F.len, 11.12, 11.24, 0.1, C.iron); attic(t, F); });

  // ---- 106: the low bell gable
  const H106 = q.house(rings[1], X[5], X[6]), b106 = [1.32, 2.94], a106 = 2.14, y106 = [pair(4.22, 5.9), pair(6.55, 7.86)];
  const f106 = front('n223', H106.L, [[3.4, C.white], [99, C.b118]], [...cells(b106, 1.06, y106, SASH(3, 3)), shopBay(0.42, 2.72, [0.34, 2.2], [2.28, 2.56]), at(3.3, 0.78, [0.1, 3.1], DOORD(2.35))], (t, F) => {
    lightRow(t, F, 0.42, 2.72, 2.64, 3.14, 6, {frame: C.white, light: 'glass'}, 0.04); slab(t, F.f, 1.56, 0.04, 2.3, 0.28, 0.08, C.white, 0); for (const s of [0.36, 2.78]) slab(t, F.f, s, 0.32, 0.1, 2.9, 0.1, C.white, 0); slab(t, F.f, 0.18, 0.03, 0.26, 3.3, 0.06, C.b118, 0);
    longBand(t, F, 0, F.len, 3.2, 3.34, 0.36, C.white); longBand(t, F, 0, F.len, 3.46, 3.6, 0.1, C.white); longBand(t, F, 0, F.len, 3.6, 3.74, 0.26, C.hard);
    // the carved post at the right of the porch
    slab(t, F.f, F.len - 0.18, 0.03, 0.26, 3.12, 0.12, C.white, 0); for (let k = 0; k < 6; k++) slab(t, F.f, F.len - 0.18, 0.5 + k * 0.45, 0.16, 0.26, 0.18, C.hard, 0);
    for (const s of b106) for (const y of y106) { surround(t, F, s, 1.06, y, C.white); fan(t, F, s, y[1] + 0.12, 1.2, C.b118, 0.22); } wallAnchors(t, F, [[0.34, 6.1], [2.13, 6.1], [3.94, 6.1], [0.34, 7.75], [3.94, 7.75]], C.iron, 0.4);
    bellGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: a106, neckHalf: 0.72, shoulderY: 8.34, clawTopY: 9.4, corniceY: 9.76, corniceH: 0.24, corniceHalf: 0.96, apexY: 10.66, thick: 0.35, crown: 'segment'}, {brick: C.b118, stone: C.white, frame: C.frame, footY: 8.0, feet: {kind: 'carved', w: 0.7, h: 0.76}, band: 0.13, lights: [{s: a106, w: 0.72, y: [8.24, 8.84], cols: 3, frame: C.white, depth: 0.01, ring: {w: 0.08, c: C.white}}]});
    crest(t, F.f, a106, 10.58, 0.62, 'palmette', C.white, 0.02); drawHoistBeam(t, F, a106, 9.9, {c: C.b118, reach: 1.2, out: 0.06});
  });

  // ---- 104: slate-black, and red on the white floor
  const H104 = q.house(rings[0], X[6], X[7]), b104 = [1.86, 3.84], canopy = (t: BuildingTools, F: FR, s0: number, s1: number) => stripedAwningOn(t, F.f, {head: [[s0, 0.12], [s1, 0.12]], yHead: 2.72, drop: 0.52, proj: 1.0, stripe: 0.7, valance: 0.14, cheeks: true, colours: [C.awning, C.awning]});
  const f104 = front('n223', H104.L, [[2.9, C.white], [99, C.slab]], [...cells(b104, 1.2, SY, SASHD(2, 1)), shopBay(0.62, 3.68, [0.42, 2.42], [2.52, 2.78], 0.06), at(4.34, 0.8, [0.1, 2.36], DOORD(2.2))], (t, F) => { slateTop(t, F, b104, 0.4); slab(t, F.f, 2.15, 0.03, 3.1, 0.34, 0.06, C.hard, 0); slab(t, F.f, 0.18, 0.4, 0.3, 2.4, 0.05, C.white, 0); canopy(t, F, 0.62, 3.72); });
  const H102 = q.house(rings[7], X[7], X[8]), b102 = [1.52, 3.4];
  const f102 = front('n223', H102.L, [[5.6, C.white], [99, C.red]], [...cells(b102, 1.26, SY.slice(1), SASH(2, 1)), LIGHTS(1.36), LIGHTS(3.5), shopBay(0.3, 2.36, [0.42, 2.42], [2.52, 2.78], 0.06), at(3.5, 1.5, [0.1, 3.0], SASHD(2, 1))], (t, F) => { for (const x of b102) for (const y of SY.slice(1)) pane(t, F, x, 1.26, y, C.white); whiteFloor(t, F, [1.36, 3.5]); hall(t, F, 3.5); slab(t, F.f, 1.33, 0.03, 2.16, 0.34, 0.06, C.hard, 0); canopy(t, F, 0.02, 2.44); longBand(t, F, 0, F.len, 11.12, 11.24, 0.1, C.iron); attic(t, F); });

  raiseRow(b, raw, q, rings, {
    4: {depth: 11, eaves: 9.1, ridge: 11.0, across: true, acrossOnFront: true, steps: [gableSeat(P(X[0], 0), P(X[1], 0), 8.86)]}, 3: {depth: 12, eaves: 11.3, ridge: 12.7, run: 3.2, rear: 9},
    2: {depth: 12, eaves: 11.1, ridge: 11.16, run: 1, rear: 8}, 5: {depth: 12, eaves: 13.7, ridge: 13.76, run: 1, rear: 8}, 6: {depth: 12, eaves: 11.2, ridge: 11.26, run: 1, rear: 8},
    1: {depth: 11, eaves: 8.1, ridge: 9.9, across: true, acrossOnFront: true, steps: [gableSeat(P(X[5], 0), P(X[6], 0), 8.0)]},
    0: {depth: 12, eaves: 11.1, ridge: 11.16, run: 1, rear: 8}, 7: {depth: 12, eaves: 11.2, ridge: 11.26, run: 1, rear: 8},
  }, {walls: [C.slab, C.b118, C.slab, C.b116, C.b118, C.red, C.slab, C.red], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.white, C.white, C.green, C.green, C.iron, C.iron]}, [f118, f116, f114, f112, f108, f106, f104, f102], [L0]);
}
