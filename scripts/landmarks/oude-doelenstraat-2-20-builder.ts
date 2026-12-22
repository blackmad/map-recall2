import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {along, cells, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {corniceRun, garland, gableFace, gableSeat, leaf, scrollNeckGable, volute, type V2} from './canal-gables';
import {cantedBayOn} from './canted-bay-kit';
import {archBand, at, dormer, entablature, fan, headsAndSills, ironRail, joinRow, quayRow, raiseRow, ribbon, shopBay, shopFrame, urn, type RowSource} from './quay-row-kit';
import source from './oude-doelenstraat-2-20-footprints.json';

/**
 * Oude Doelenstraat 2-20 (building coverage block F, 2026-12-22): the whole south side between the Oudezijds Voorburgwal and the Oudezijds
 * Achterburgwal, nine houses, 45 m, with live shops on the street floor (David's yes of 22 December 2026). Measured on rectified municipal
 * panoramas, one for every 5 m of front (TMX7316010203-002629_pano_0001, June 2022, 5.6 m away, at the scale where neighbouring photos agree,
 * 0.94); parts that stand before the wall are brought back to their own distance. From the left:
 *  - 20: white neck gable of 1650 with scrolls and a pediment, brown oak shop front;
 *  - 18: white front, cornice broken by a loft door;
 *  - 16: black painted brick, white cornice rounded over an oval window under a carved crest;
 *  - 14: black painted brick under a carved white crest;
 *  - 12: red-brown brick of about 1900: wide windows, balcony, loggia, a small bay and an arched gable, white shop front with a wide arch;
 *  - 10: near-black brick, dentilled white cornice, tall cream shop front;
 *  - 6-8: a bell gable and a spout gable over one yellow oak shop front;
 *  - 4: purple-black brick, white cornice broken by a rounded loft dormer;
 *  - 2: low, cream: one floor of glass on branching posts, a parapet with a raised middle.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {
  white18: 'ochre', cream: 'sandstone', black: 'blue', b10: 'greyBrick', b12: 'red', b6: 'bronze', b4: 'pink', oak: 'gold', oak20: 'brick', red: 'green', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron',
} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD} = windowKinds(C.dark, C.dark);
const TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
const arc = (s: number, y: number, rx: number, ry: number, n = 10): V2[] => Array.from({length: n + 1}, (_, k): V2 => [s - rx * Math.cos(k * Math.PI / n), y + ry * Math.sin(k * Math.PI / n)]);
/** a white crest: two scrolls, a carved middle `r` wide and its leaves */
const carvedCrest = (b: BuildingTools, F: FR, s: number, y: number, half: number, h: number) => {
  for (const sg of [-1, 1] as const) { volute(b, F.f, s + sg * (half - 0.27), y + 0.28, 0.27, sg, C.white, {out: 0.05, d: 0.16, back: 0.25}); leaf(b, F.f, s + sg * (half - 0.45), y + 0.4, half * 0.55, 0.3, sg > 0 ? 2.5 : 0.64, 0.12, C.white, 0.05, 0.25); leaf(b, F.f, s + sg * half * 0.42, y + h * 0.45, h * 0.42, 0.26, sg > 0 ? 1.9 : 1.24, 0.12, C.white, 0.06, 0.25); }
};

export function buildOudeDoelenstraat220(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [37.818, 17.418], [-0.843, -5.318]), {L0, settle, rings} = q, r8 = raw.nativeRings[8];
  // 20 has a corner stub, steps of 10 cm in its front and of up to 50 cm in its canal side, which the photos show as one flat wall: both straight
  rings[8] = settle([r8[1], r8[13], ...r8.slice(14, 17)]);
  joinRow(q, rings, [8, 7, 6, 5, 4, 3, 2, 1, 0]);

  // ---- 20: the neck gable of 1650
  const H20 = q.house(rings[8], 0, 5.12), a20 = 2.45;
  const f20 = front('n30', H20.L, [[3.8, C.oak20], [99, C.white18]], [at(0.88, 0.62, [4.0, 5.3], SASH(1, 2)), at(a20, 1.2, [4.0, 5.35], SASH(1, 2)), at(4.2, 0.62, [4.0, 5.35], SASH(1, 2)), at(0.88, 0.62, [6.3, 7.6], SASH(1, 1)), at(a20, 1.25, [6.3, 7.6], SASH(2, 1)), at(4.2, 0.62, [6.4, 7.75], SASH(1, 1)), shopBay(0.32, 3.55, [0.12, 2.95], [3.12, 3.6]), at(4.45, 0.85, [0.1, 3.0], DOOR(2.1))], (t, F) => {
    shopFrame(t, F, [3.0, 3.68, 3.82], [[0.14, 0.26], [3.76, 0.26], [F.len - 0.12, 0.2]], {pier: C.oak20, fascia: C.oak20, cornice: C.oak20}, {proj: 0.32});
    for (const s of [0.88, a20, 4.2]) for (const [y0, y1] of [[4.0, 5.35], [6.3, 7.62]]) { const w = s === a20 ? 1.5 : 0.86; slab(t, F.f, s, y0 - 0.1, w, 0.1, 0.13, C.white, 0); slab(t, F.f, s, y1 + 0.12, w, 0.1, 0.15, C.white, 0); }
    for (const s of [0.28, 1.5, 3.42, F.len - 0.28]) slab(t, F.f, s, 3.85, 0.32, 4.45, 0.055, C.white, 0); longBand(t, F, 0, F.len, 5.72, 5.84, 0.1, C.white); longBand(t, F, 0, F.len, 7.95, 8.1, 0.12, C.white);
    scrollNeckGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: a20, neckHalf: 1.32, shoulderY: 8.45, clawTopY: 10.75, corniceY: 10.95, corniceH: 0.3, corniceHalf: 1.6, apexY: 12.2, thick: 0.45, crown: 'triangle'}, {footY: 8.4, brick: C.white18, stone: C.white, frame: C.frame, scroll: 0.34, wingTop: 0.2, lights: [{s: a20, w: 1.15, y: [8.75, 9.5], cols: 2, frame: C.frame}]});
    for (const sg of [-1, 1]) slab(t, F.f, a20 + sg * 1.05, 8.6, 0.3, 2.3, 0.06, C.white, 0.05); slab(t, F.f, a20, 9.95, 1.3, 0.42, 0.05, C.white, 0.05); slab(t, F.f, a20, 9.62, 1.4, 0.1, 0.12, C.white, 0.05); drawHoistBeam(t, F, a20 + 0.1, 10.55, {c: C.hard, reach: 1.2, out: 0.06});
  });

  // its side on the Oudezijds Achterburgwal: white, few windows, the oak shop front runs round the corner, a dormer on the tiles
  const LS = line([33.598, 25.413], [37.818, 17.418]), fs = front('n118', LS, [[99, C.white18]], [at(1.1, 1.0, [1.35, 3.05], SASH(3, 3)), at(2.95, 0.7, [1.5, 3.0], SASH(2, 2)), at(1.1, 1.0, [4.85, 6.3], SASH(1, 2)), at(2.8, 0.55, [5.85, 6.3], SASH(1, 1)), at(7.2, 1.0, [4.95, 6.4], SASH(1, 2)), at(6.45, 1.35, [0.55, 2.92], SASHD(1, 1)), at(7.9, 1.25, [0.55, 2.92], SASHD(1, 1))], (t, F) => {
    slab(t, F.f, 7.25, 3.0, 3.5, 0.68, 0.1, C.oak20, 0); slab(t, F.f, 7.25, 3.68, 3.5, 0.14, 0.3, C.oak20, 0); for (const s of [5.6, F.len - 0.18]) slab(t, F.f, s, 0.02, 0.22, 2.98, 0.1, C.oak20, 0); archBand(t, F, 4.5, 4.2, 1.35, 0.68, C.iron, 0.1, 0.06); for (const [s, y, w] of [[1.1, 1.35, 1.0], [2.95, 1.5, 0.7], [1.1, 4.85, 1.0], [7.2, 4.95, 1.0]] as const) slab(t, F.f, s, y - 0.1, w + 0.16, 0.1, 0.13, C.white, 0);
    longBand(t, F, 0, 5.4, 4.0, 4.1, 0.06, C.white); longBand(t, F, 0, F.len - 0.2, 8.2, 8.36, 0.2, C.white); dormer(t, F, 4.75, 8.62, 1.05, 1.15, TRIM, {out: -0.1});
  });

  // ---- 18: cornice broken by a loft door
  const H18 = q.house(rings[7], 5.12, 8.38), b18 = [0.9, 2.4], r18 = [pair(4.55, 6.5), pair(7.5, 9.25)], a18 = 1.65;
  const f18 = front('n30', H18.L, [[4.2, C.white], [99, C.white18]], [...cells(b18, 1.0, r18, SASHD(2, 2)), at(a18, 0.9, [10.25, 11.65], SASHD(2, 1)), at(0.72, 0.78, [0.1, 3.05], DOOR(2.2)), shopBay(1.3, 3.05, [0.12, 3.05], [3.6, 4.02])], (t, F) => {
    shopFrame(t, F, [3.1, 3.52, 3.56], [[0.14, 0.24], [1.2, 0.12], [F.len - 0.1, 0.18]], {pier: C.iron, fascia: C.iron, cornice: C.iron}, {proj: 0.16}); longBand(t, F, 0, F.len, 3.56, 4.06, 0.09, C.white); longBand(t, F, 0, F.len, 4.06, 4.2, 0.22, C.white); for (const s of [0.12, F.len - 0.12]) slab(t, F.f, s, 4.0, 0.2, 0.42, 0.28, C.white, 0);
    for (const s of b18) for (const [y0, y1] of r18) { slab(t, F.f, s, y0 - 0.1, 1.16, 0.1, 0.13, C.white, 0); poly(t, F.f, s, y1, [[-0.5, 0], [0.5, 0], [0.64, 0.3], [-0.64, 0.3]], 0.04, C.white, 0); poly(t, F.f, s, y1, [[-0.08, 0], [0.08, 0], [0.13, 0.34], [-0.13, 0.34]], 0.09, C.white, 0); }
    longBand(t, F, 0, F.len, 9.95, 10.1, 0.12, C.white); for (const [x0, x1] of [[0, 1.12], [2.18, F.len]] as V2[]) { longBand(t, F, x0, x1, 10.1, 10.75, 0.07, C.white); slab(t, F.f, (x0 + x1) / 2, 10.25, x1 - x0 - 0.36, 0.38, 0.12, C.white, 0); corniceRun(t, F.f, x0 + 0.02, x1 - 0.02, 10.75, 0.55, 0.5, C.white); }
    for (const sg of [-1, 1]) slab(t, F.f, a18 + sg * 0.54, 10.12, 0.14, 1.75, 0.1, C.white, 0); slab(t, F.f, a18, 11.68, 1.24, 0.25, 1.4, C.white, -1.25); corniceRun(t, F.f, a18 - 0.74, a18 + 0.74, 11.9, 0.14, 0.34, C.white); poly(t, F.f, a18, 12.04, [[-0.74, 0], [0.74, 0], [0, 0.42]], 1.5, C.white, -1.2); drawHoistBeam(t, F, a18 + 0.1, 11.72, {c: C.hard, reach: 1.4, out: 0.16});
  });

  // ---- 16: oval window and crest
  const H16 = q.house(rings[6], 8.38, 11.78), b16 = [0.88, 2.46], r16 = [pair(4.55, 6.55), pair(7.4, 9.4)], a16 = 1.62;
  const f16 = front('n30', H16.L, [[4.05, C.white], [99, C.black]], [...cells(b16, 1.06, r16, SASHD(2, 2)), shopBay(0.35, 2.25, [0.12, 3.4], [3.6, 3.98]), at(2.85, 0.8, [0.1, 3.35], DOOR(2.6))], (t, F) => {
    shopFrame(t, F, [3.44, 3.96, 4.08], [[0.15, 0.26], [2.35, 0.12], [F.len - 0.1, 0.18]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.2});
    for (const s of b16) for (const [y0, y1] of r16) { fan(t, F, s, y1 + 0.08, 1.06, C.black, 0.24); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.58, y0, 0.08, y1 - y0, 0.05, C.white, 0); slab(t, F.f, s, y1, 1.24, 0.08, 0.05, C.white, 0); slab(t, F.f, s, y0 - 0.1, 1.28, 0.1, 0.13, C.white, 0); }
    longBand(t, F, 0, F.len, 9.95, 10.1, 0.13, C.white); longBand(t, F, 0, F.len, 10.1, 10.95, 0.06, C.white); for (const [x0, x1] of [[0, a16 - 0.72], [a16 + 0.72, F.len]] as V2[]) corniceRun(t, F.f, x0 + 0.02, x1 - 0.02, 10.95, 0.5, 0.55, C.white); for (const s of [0.18, F.len - 0.18]) { slab(t, F.f, s, 10.15, 0.24, 0.8, 0.3, C.white, 0); slab(t, F.f, s, 9.92, 0.2, 0.25, 0.22, C.white, 0); }
    poly(t, F.f, 0, 0, [[a16 + 0.74, 10.6], ...arc(a16, 10.95, 0.74, 0.62).reverse(), [a16 - 0.74, 10.6]], 0.14, C.white, 0); for (const [r, d] of [[0.72, 0.4], [0.86, 0.56]]) ribbon(t, F, arc(a16, 10.95, r, r * 0.82), 0.16, d, C.white, 0.02);
    poly(t, F.f, a16, 10.78, Array.from({length: 14}, (_, k): V2 => [0.36 * Math.cos(k * Math.PI / 7), 0.3 * Math.sin(k * Math.PI / 7)]), 0.06, C.frame, 0.14); poly(t, F.f, a16, 10.78, Array.from({length: 14}, (_, k): V2 => [0.29 * Math.cos(k * Math.PI / 7), 0.23 * Math.sin(k * Math.PI / 7)]), 0.1, C.dark, 0.14); garland(t, F.f, a16, 10.12, 0.3, 1.2, C.white, 0.06);
    poly(t, F.f, a16, 11.65, [[-0.75, 0], [0.75, 0], [0.7, 0.35], [0.45, 0.6], [0.5, 0.9], [0.28, 1.25], [0, 1.38], [-0.28, 1.25], [-0.5, 0.9], [-0.45, 0.6], [-0.7, 0.35]], 0.25, C.white, -0.18); carvedCrest(t, F, a16, 11.55, 0.95, 1.2); drawHoistBeam(t, F, a16, 11.95, {c: C.white, reach: 1.1, out: 0.1});
  });

  // ---- 14: the carved crest
  const H14 = q.house(rings[5], 11.78, 14.95), b14 = [0.78, 2.28], r14 = [pair(4.35, 6.5), pair(7.2, 9.2), pair(9.95, 11.35)], a14 = 1.6;
  const f14 = front('n30', H14.L, [[3.95, C.iron], [99, C.black]], [...cells(b14, 1.02, r14, SASH(2, 2)), shopBay(0.25, 2.92, [0.12, 3.4], [3.5, 3.86])], (t, F) => {
    shopFrame(t, F, [3.45, 3.9, 3.98], [[0.11, 0.2], [F.len - 0.11, 0.2]], {pier: C.white, fascia: C.red, cornice: C.iron}, {proj: 0.14}); headsAndSills(t, F, b14, 1.02, r14, C.black, C.white);
    longBand(t, F, 0, F.len, 11.7, 11.82, 0.14, C.white); gableFace(t, F.f, [[0.05, 11.82], [F.len - 0.05, 11.82], [F.len - 0.05, 12.25], [2.75, 12.5], [2.35, 12.62], [2.28, 13.3], [2.42, 13.5], [2.42, 13.68], [0.78, 13.68], [0.78, 13.5], [0.92, 13.3], [0.85, 12.62], [0.45, 12.5], [0.05, 12.25]], 0.35, C.white, 0.04, [{s: a14, w: 0.4, y: [12.55, 13.25], head: 'oval', frame: C.frame}]);
    carvedCrest(t, F, a14, 11.98, 1.42, 1.5); poly(t, F.f, 0, 0, arc(a14, 13.62, 0.86, 0.42).reverse(), 0.38, C.white, -0.26); ribbon(t, F, arc(a14, 13.62, 0.86, 0.42), 0.16, 0.5, C.white, -0.2); poly(t, F.f, a14, 13.95, [[-0.3, 0], [0.3, 0], [0.34, 0.16], [0.14, 0.3], [0.18, 0.55], [0, 0.95], [-0.18, 0.55], [-0.14, 0.3], [-0.34, 0.16]], 0.2, C.white, -0.05); for (const s of [0.95, 2.25]) drawHoistBeam(t, F, s, 11.95, {c: C.white, reach: 0.9, out: 0.06});
  });

  // ---- 12: brick of about 1900
  const H12 = q.house(rings[4], 14.95, 21.11), aL = 1.95, aR = 4.72, aG = 3.15;
  const f12 = front('n30', H12.L, [[4.88, C.white], [99, C.b12]], [at(aL, 2.3, [5.0, 7.1], SASH(3, 2)), at(aL, 2.3, [8.2, 10.55], SASH(3, 2), {head: {spring: 10.25, segmental: true}}), at(aR, 1.2, [5.0, 7.3], SASH(2, 2)), at(aR, 1.2, [8.4, 10.45], SASH(2, 2), {head: {spring: 10.27, segmental: true}}), at(aL, 2.25, [11.65, 13.2], {depth: 0.3, edge: 0.06, bar: 0.05, frame: C.white, cols: 2, rows: 1, back: C.dark} as never), shopBay(0.55, 2.45, [0.12, 3.6], [4.05, 4.4]), at(3.05, 0.95, [0.1, 3.6], DOOR(2.2)), shopBay(3.65, 4.85, [0.12, 3.6], [4.05, 4.4]), at(5.45, 0.8, [0.1, 2.6], DOOR(2.1))], (t, F) => {
    for (const s of [0.24, F.len - 0.18]) { slab(t, F.f, s, 0.02, 0.4, 4.7, 0.12, C.white, 0); slab(t, F.f, s, 0.02, 0.44, 0.9, 0.16, C.iron, 0); slab(t, F.f, s, 4.95, 0.42, 9.9, 0.1, C.b12, 0); archBand(t, F, s, 14.85, 0.4, 0.2, C.b12, 0.1, 0.45, -0.3); slab(t, F.f, s, 14.6, 0.5, 0.25, 0.42, C.b12, -0.26); } longBand(t, F, 0, F.len, 4.72, 4.86, 0.2, C.white); ribbon(t, F, arc(2.95, 2.95, 2.5, 0.95, 14), 0.12, 0.14, C.white, 0); longBand(t, F, 0.45, 5.0, 2.78, 2.92, 0.16, C.white);
    slab(t, F.f, aL, 4.82, 2.5, 0.12, 0.14, C.white, 0); archBand(t, F, aL, 10.56, 2.5, 0.32, C.b12, 0.3, 0.09); archBand(t, F, aR, 10.42, 1.35, 0.2, C.b12, 0.28, 0.09); fan(t, F, aL, 7.12, 2.3, C.b12, 0.26); fan(t, F, aR, 7.32, 1.2, C.b12, 0.26); for (const [s, y] of [[aR, 4.83], [aR, 8.27]]) slab(t, F.f, s, y, 1.45, 0.13, 0.14, C.white, 0); for (const sg of [-1, 1]) for (const y of [10.45, 7.3]) slab(t, F.f, aR + sg * 0.8, y, 0.24, 0.3, 0.06, C.white, 0);
    slab(t, F.f, aL, 7.75, 2.7, 0.18, 0.75, C.b12, 0); ironRail(t, F, aL, 2.6, 7.95, 0.75, C.iron, 0.66); for (const sg of [-1, 1]) { slab(t, F.f, aL + sg * 1.28, 7.95, 0.05, 0.8, 0.62, C.iron, 0.02); slab(t, F.f, aL + sg * 1.05, 7.3, 0.18, 0.45, 0.4, C.b12, 0); }
    // the loggia's columns and rail, the small bay on its stepped foot
    slab(t, F.f, aL, 11.65, 0.2, 1.55, 0.2, C.white, -0.18); slab(t, F.f, aL, 12.5, 2.25, 0.12, 0.1, C.white, -0.12); ironRail(t, F, aL, 2.2, 11.72, 0.42, C.iron, -0.12); longBand(t, F, 0.6, 3.3, 11.45, 11.62, 0.16, C.white); longBand(t, F, 0.6, 3.3, 13.22, 13.5, 0.18, C.white);
    cantedBayOn(t, F.f, {plan: {t: aR, base: 1.35, front: 0.62, out: 0.5}, body: [11.95, 13.3], corbel: {y0: 11.35, foot: 0.25, colour: C.iron}, colours: {wall: C.white, trim: C.white, glass: 'glass', frame: C.white}, windows: [{y0: 12.12, y1: 13.1, cols: 1, rows: 2, rowWeights: [2, 1], sideCols: 1, margin: 0.07, out: 0.02}], bands: [{y: 13.18, h: 0.16, d: 0.12}]});
    for (const [x0, x1] of [[0.5, 1.75], [4.55, F.len - 0.4]] as V2[]) { longBand(t, F, x0, x1, 13.6, 13.75, 0.12, C.white); longBand(t, F, x0, x1, 13.75, 14.0, 0.28, C.b12); }
    gableFace(t, F.f, [[aG - 1.4, 13.6], [aG + 1.4, 13.6], [aG + 1.4, 15.3], [aG + 1.05, 15.6], [aG + 0.75, 16.1], [aG + 0.7, 17.0], [aG - 0.7, 17.0], [aG - 0.75, 16.1], [aG - 1.05, 15.6], [aG - 1.4, 15.3]], 0.35, C.b12, 0.05, [{s: aG, w: 1.05, y: [13.95, 15.05], head: 'round', cols: 2, frame: C.frame, ring: {w: 0.1, c: C.white}}]); archBand(t, F, aG, 14.6, 1.3, 0.62, C.white, 0.14, 0.1, 0.05); ribbon(t, F, arc(aG, 15.1, 1.4, 0.95), 0.16, 0.3, C.b12, -0.05); poly(t, F.f, 0, 0, arc(aG, 16.98, 0.8, 0.18, 6).reverse(), 0.46, C.b12, -0.3); ribbon(t, F, arc(aG, 16.98, 0.8, 0.18, 6), 0.16, 0.55, C.b12, -0.26); drawHoistBeam(t, F, aG, 16.0, {c: C.iron, reach: 1.2, out: 0.06});
  });

  // ---- 10: tall cream shop
  const H10 = q.house(rings[3], 21.11, 25.27), b10 = [1.2, 2.96], r10 = [pair(5.65, 7.9), pair(8.95, 11.1)];
  const f10 = front('n30', H10.L, [[5.4, C.cream], [99, C.b10]], [...cells(b10, 1.18, r10, SASH(2, 2), 0.1), shopBay(0.38, 2.55, [0.12, 4.5], [4.68, 5.12]), at(3.32, 0.95, [0.1, 4.45], DOOR(2.55))], (t, F) => {
    shopFrame(t, F, [4.6, 5.22, 5.42], [[0.17, 0.3], [2.7, 0.18], [F.len - 0.15, 0.26]], {pier: C.cream, fascia: C.cream, cornice: C.cream}, {proj: 0.3}); slab(t, F.f, 3.32, 3.0, 0.85, 0.12, 0.08, C.cream, -0.12); headsAndSills(t, F, b10, 1.18, r10, C.b10, C.white); for (const s of b10) for (const [y0] of r10) ironRail(t, F, s, 1.1, y0 + 0.3, 0.02, C.iron, 0.02);
    entablature(t, F, [11.85, 12.55, 13.35], C.white, {proj: 0.6, dentils: 0.15}); for (const s of [0.18, F.len - 0.18]) slab(t, F.f, s, 11.95, 0.24, 0.8, 0.3, C.white, 0); dormer(t, F, 2.2, 13.3, 1.3, 0.75, {trim: C.slate, frame: C.frame, dark: C.dark}, {out: -0.9});
  });

  // ---- 6-8: bell gable and spout gable over one oak shop front
  const H6 = q.house(rings[2], 25.27, 32.05), bA = [1.02, 2.5], bB = [4.28, 5.78], rA = [pair(5.55, 7.5), pair(8.2, 10.0)], rB = [pair(5.45, 7.7), pair(8.45, 10.35)], mid = 3.42, a6 = 1.76, a8 = 5.05;
  const f6 = front('n30', H6.L, [[5.2, C.oak], [99, C.b6]], [...cells(bA, 1.08, rA, SASH(2, 2)), ...cells(bB, 1.08, rB, SASH(2, 2)), at(a6, 0.7, [11.0, 11.55], SASH(1, 1)), at(a8, 1.0, [11.0, 11.88], SASH(1, 1)), shopBay(0.5, 2.7, [0.12, 4.2], [4.6, 5.02], 0.14), at(3.38, 1.0, [0.1, 4.1], DOOR(2.6)), shopBay(4.05, 6.3, [0.12, 4.2], [4.6, 5.02], 0.14)], (t, F) => {
    shopFrame(t, F, [4.28, 5.08, 5.22], [[0.24, 0.44], [2.78, 0.12], [3.97, 0.12], [F.len - 0.22, 0.4]], {pier: C.oak, fascia: C.oak, cornice: C.slate}, {proj: 0.34}); slab(t, F.f, mid, 4.42, 5.7, 0.58, 0.04, C.white, 0.1); for (const s of [0.24, F.len - 0.22]) { slab(t, F.f, s, 0.02, 0.5, 0.75, 0.17, C.iron, 0); poly(t, F.f, s, 5.2, [[-0.22, 0], [0.22, 0], [0.18, 0.15], [0, 0.28], [-0.18, 0.15]], 0.24, C.oak, 0); }
    headsAndSills(t, F, bA, 1.08, rA, C.b6, C.white); headsAndSills(t, F, bB, 1.08, rB, C.b6, C.white); slab(t, F.f, mid, 5.22, 0.1, 6.3, 0.05, C.iron, 0); for (const s of [0.35, 1.76, 3.15, 3.75, 5.03, 6.5]) for (const y of [7.95, 10.5]) { slab(t, F.f, s, y - 0.3, 0.05, 0.55, 0.05, C.iron, 0); slab(t, F.f, s, y + 0.02, 0.2, 0.05, 0.05, C.iron, 0); }
    gableFace(t, F.f, [[0.03, 11.0], [mid - 0.06, 11.0], [mid - 0.06, 11.65], [3.1, 11.75], [2.86, 12.05], [2.74, 12.55], [2.72, 13.15], [2.6, 13.3], [2.32, 13.32], [2.12, 13.6], [a6, 13.78], [1.4, 13.6], [1.2, 13.32], [0.92, 13.3], [0.8, 13.15], [0.78, 12.55], [0.66, 12.05], [0.42, 11.75], [0.03, 11.65]], 0.35, C.b6, 0.05, [{s: a6, w: 0.7, y: [11.05, 11.95], frame: C.frame, depth: 0.09}]);
    ribbon(t, F, [[2.12, 13.6], [a6, 13.78], [1.4, 13.6]].reverse() as V2[], 0.1, 0.46, C.b6, -0.28); for (const [x0, x1] of [[0.74, 1.24], [2.28, 2.78]]) slab(t, F.f, (x0 + x1) / 2, 13.32, x1 - x0, 0.09, 0.46, C.b6, -0.28);
    gableFace(t, F.f, [[mid + 0.06, 11.0], [F.len - 0.03, 11.0], [F.len - 0.03, 12.05], [6.45, 12.15], [6.05, 12.7], [5.72, 13.6], [5.72, 14.55], [4.38, 14.55], [4.38, 13.6], [4.05, 12.7], [3.68, 12.15], [mid + 0.06, 12.05]], 0.35, C.b6, 0.05, [{s: a8, w: 1.12, y: [11.05, 12.35], cols: 2, rows: 1, frame: C.frame, depth: 0.05, ring: {w: 0.08, c: C.white}}]);
    slab(t, F.f, a8, 13.5, 1.5, 0.14, 0.44, C.white, -0.28); slab(t, F.f, a8, 14.4, 1.6, 0.2, 0.44, C.white, -0.28); for (const sg of [-1, 1]) for (const [y0, y1, x0, x1] of [[12.13, 12.74, 1.42, 1.02], [12.74, 13.6, 1.02, 0.68]]) ribbon(t, F, sg < 0 ? [[a8 - x0, y0], [a8 - x1, y1]] : [[a8 + x1, y1], [a8 + x0, y0]], 0.08, 0.44, C.white, -0.28);
    drawHoistBeam(t, F, a6 + 0.1, 12.6, {c: C.white, reach: 1.2, out: 0.06}); drawHoistBeam(t, F, a8, 13.75, {c: C.white, reach: 1.1, out: 0.06});
  });

  // ---- 4: the rounded loft dormer
  const H4 = q.house(rings[1], 32.05, 36.81), b4 = [0.97, 2.42, 3.86], r4 = [pair(3.62, 5.55), pair(6.5, 8.3), pair(9.3, 11.0)], a4 = 2.42;
  const f4 = front('n30', H4.L, [[3.35, C.iron], [99, C.b4]], [...cells(b4, 1.06, r4, SASH(2, 2)), shopBay(0.4, 2.25, [0.12, 2.45], [2.6, 3.0]), at(2.85, 0.8, [0.1, 2.45], DOOR(2.05)), at(3.95, 0.78, [0.1, 2.45], DOOR(2.05))], (t, F) => {
    shopFrame(t, F, [2.5, 3.1, 3.3], [[0.16, 0.28], [2.35, 0.1], [3.4, 0.14], [F.len - 0.18, 0.3]], {pier: C.iron, fascia: C.iron, cornice: C.iron}, {proj: 0.24}); headsAndSills(t, F, b4, 1.06, r4, C.b4, C.white);
    for (const [x0, x1] of [[0, a4 - 0.85], [a4 + 0.85, F.len]] as V2[]) { longBand(t, F, x0, x1, 11.75, 11.88, 0.13, C.white); longBand(t, F, x0, x1, 11.88, 12.35, 0.06, C.white); corniceRun(t, F.f, x0 + 0.02, x1 - 0.02, 12.35, 0.75, 0.62, C.white); }
    slab(t, F.f, a4, 11.75, 1.68, 0.14, 0.16, C.white, 0); dormer(t, F, a4, 11.89, 1.5, 1.85, TRIM, {round: true, lights: 2, out: 0.06}); for (const sg of [-1, 1]) slab(t, F.f, a4 + sg * 0.8, 13.45, 0.24, 0.3, 0.3, C.white, -0.2); ribbon(t, F, arc(a4, 13.74, 0.78, 0.6), 0.13, 0.42, C.white, -0.1); drawHoistBeam(t, F, a4, 13.8, {c: C.white, reach: 1.6, out: 0.1});
  });

  // ---- 2: the floor of glass
  const H2 = q.house(rings[0], 36.81, 44.84), z2 = [[0.6, 2.75], [2.95, 5.05], [5.25, 7.5]] as V2[];
  const f2 = front('n30', H2.L, [[3.4, C.cream], [99, C.cream]], [...cells([1.6, 4.0, 6.45], 1.22, [pair(6.62, 8.5)], SASH(2, 2)), ...z2.map(([x0, x1]) => at((x0 + x1) / 2, x1 - x0, [3.55, 5.72], SASH(2, 1))), shopBay(0.6, 3.95, [0.12, 2.5], [2.58, 2.98]), shopBay(4.15, 7.5, [0.12, 2.5], [2.58, 2.98])], (t, F) => {
    shopFrame(t, F, [2.54, 3.02, 3.06], [[0.35, 0.3], [4.05, 0.14], [F.len - 0.25, 0.4]], {pier: C.cream, fascia: C.iron, cornice: C.iron}, {proj: 0.3}); longBand(t, F, 0.2, F.len - 0.1, 3.06, 3.25, 0.12, C.white); longBand(t, F, 0.1, F.len - 0.05, 3.25, 3.42, 0.3, C.white);
    for (const s of [0.5, 2.85, 5.15, 7.6]) { slab(t, F.f, s, 3.45, 0.13, 2.0, 0.14, C.white, -0.02); for (const sg of [-1, 1]) ribbon(t, F, sg > 0 ? [[s + 0.18, 5.72], [s + 0.05, 5.35]] : [[s - 0.05, 5.35], [s - 0.18, 5.72]], 0.07, 0.12, C.white, -0.02); }
    longBand(t, F, 0, F.len, 5.8, 5.95, 0.14, C.white); longBand(t, F, 0, F.len, 5.95, 6.2, 0.06, C.white); corniceRun(t, F.f, 0.02, F.len - 0.02, 6.2, 0.14, 0.3, C.white); for (const s of [1.6, 4.0, 6.45]) { slab(t, F.f, s, 6.48, 1.45, 0.12, 0.14, C.white, 0); slab(t, F.f, s, 8.55, 1.4, 0.1, 0.1, C.white, 0); }
    longBand(t, F, 0, F.len, 8.72, 8.8, 0.08, C.white); corniceRun(t, F.f, 0.02, F.len - 0.02, 8.95, 0.16, 0.22, C.white); for (const s of [0.55, 2.75, 5.25, 6.95, F.len - 0.1]) { slab(t, F.f, s, 7.9, 0.16, 1.6, 0.09, C.white, 0); urn(t, F, s, 9.4, 0.28, 0.11, C.white, 0.0); }
    slab(t, F.f, 4.0, 9.1, 1.7, 0.72, 0.4, C.cream, -0.3); corniceRun(t, F.f, 2.98, 5.02, 9.82, 0.2, 0.3, C.white); archBand(t, F, 4.0, 9.2, 1.15, 0.24, C.white, 0.08, 0.06, 0.1); slab(t, F.f, 4.0, 9.1, 1.3, 0.09, 0.06, C.white, 0.1); for (let k = 0; k < 7; k++) slab(t, F.f, 3.35 + k * 0.217, 9.64, 0.09, 0.14, 0.1, C.white, 0.1);
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 7, eaves: 9.3, ridge: 9.4, run: 2}, 1: {depth: 7, eaves: 13.05, ridge: 14.0, run: 3}, 2: {depth: 7, eaves: 10.95, ridge: 12.6, run: 3}, 3: {depth: 8, eaves: 13.3, ridge: 14.4, run: 3}, 4: {depth: 12, eaves: 13.55, ridge: 15.6, run: 4}, 5: {depth: 10, eaves: 11.75, ridge: 13.0, run: 3}, 6: {depth: 8, eaves: 11.4, ridge: 12.6, run: 3}, 7: {depth: 8, eaves: 11.25, ridge: 12.4, run: 3}, 8: {depth: 9, eaves: 8.4, ridge: 10.8, across: true, acrossOnFront: true, steps: [gableSeat(H20.L.A, along(H20.L, 5.12), 8.4)]},
  }, {walls: [C.cream, C.b4, C.b6, C.b10, C.b12, C.black, C.black, C.white18, C.white18], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.oak20, C.iron, C.iron, C.iron, C.cream, C.oak, C.iron, C.iron, C.iron]}, [f20, f18, f16, f14, f12, f10, f6, f4, f2, fs], [L0, LS]);
}
