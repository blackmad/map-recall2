import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, front, line, pair, windowKinds} from './canal-monument-row-kit';
import {bellGable, corniceRun, crest} from './canal-gables';
import {cantedBayOn} from './canted-bay-kit';
import {archBand, dormer, entablature, fan, joinRow, quayRow, raiseRow, ribbon, shopFrame, type RowSource} from './quay-row-kit';
import source from './damstraat-2-16-footprints.json';

/**
 * Damstraat 2-16 (building coverage block F, 2026-12-22): nine fronts on the south side from the Nes to number 16, 46 m, with live shops
 * on the street floor (David's yes of 22 December 2026), and the two fronts of 2 and 6 round the corner on the Nes.
 * Measured on rectified municipal panoramas, one for every 5 m of front (recording_2025-06-16_06-42-40, June 2025, 5.5 m away, at the
 * scale where neighbouring photos agree, 0.94), the street floor of 2 on TMX7316010203-002793_pano_0000 (September 2022), the Nes on
 * recording_2025-06-30_05-16-46_01109 to 01113. House by house, from the left:
 *  - 16: black-brown brick of 1880 with white blocks, keystones and patterned arches, a wide bracketed cornice and an arched dormer;
 *  - 14: yellow brick with red arches and bands, slotted cornice, brick dormer, a white shop front of two floors;
 *  - 12: black painted brick, the white cornice rounds over an oval loft window, cream shop front with a red door;
 *  - 10: low purple-brown brick with a white glazed bay window over the shop;
 *  - 8: purple-brown brick between two white pilasters;
 *  - 6: red-brown brick of about 1905, a round bay of two floors under a slotted balcony; its hotel front of brick and glass on the Nes
 *    with iron lilies on the piers, and the small sandstone front of Nes 9 beside it;
 *  - 4: grey-purple brick, white cornice with blocks, gabled loft dormer, oak shop front;
 *  - 2 (rear part): near-black bell gable under a brick coping;
 *  - 2: white stucco corner house of 1870 with pilasters, hoods on every window, two balconies, a round dormer and a rounded corner
 *    (drawn as one short face).
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {
  b16: 'bronze', b14: 'brick', b12: 'blue', b10: 'pink', b6: 'red', b4: 'greyBrick', stucco: 'ochre', sand: 'sandstone', oak: 'gold', door: 'white', shutter: 'green', white: 'stone', hard: 'concrete',
  frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron',
} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD} = windowKinds(C.dark, C.dark);
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const shop = (s0: number, s1: number, y0: number, y1: number, sign?: [number, number], out = 0.12): Win => retailBay((s0 + s1) / 2, s1 - s0, [y0, y1], sign ? {signs: {main: {y0: sign[0], y1: sign[1], outM: out}}} : {});
/** brick heads and sills over a grid of windows */
const heads = (b: BuildingTools, F: FR, cols: number[], w: number, ys: [number, number][], head: Col, sill: Col = C.white) => {
  for (const s of cols) for (const [y0, y1] of ys) { fan(b, F, s, y1, w, head, 0.24); slab(b, F.f, s, y0 - 0.1, w + 0.12, 0.1, 0.11, sill, 0); }
};
const gable = (len: number, axis: number, neckHalf: number, shoulderY: number, clawTopY: number, corniceY: number, corniceH: number, corniceHalf: number, apexY: number) =>
  ({x0: 0.02, x1: len - 0.02, axis, neckHalf, shoulderY, clawTopY, corniceY, corniceH, corniceHalf, apexY, thick: 0.35, crown: 'segment' as const});

const TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
/** small panes over a shop: `n` dark lights between s0 and s1 */
const leaded = (b: BuildingTools, F: FR, s0: number, s1: number, y0: number, y1: number, n: number, out = 0) => {
  const w = (s1 - s0) / n; for (let k = 0; k < n; k++) slab(b, F.f, s0 + (k + 0.5) * w, y0, w - 0.1, y1 - y0, 0.05, C.dark, out);
};
/** a low iron balcony rail across an opening */
const rail = (b: BuildingTools, F: FR, s: number, w: number, y: number, h: number, c: Col = C.iron) => {
  for (const dy of [0, h]) slab(b, F.f, s, y + dy, w, 0.05, 0.06, c, 0.12); const n = Math.round(w / 0.17); for (let k = 0; k <= n; k++) slab(b, F.f, s - w / 2 + k * w / n, y, 0.03, h, 0.04, c, 0.13);
};

/** a stucco window hood: a raised surround, a curved label on two consoles and a leaf on its middle */
const hood = (b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number) => {
  for (const sg of [-1, 1]) slab(b, F.f, s + sg * (w / 2 + 0.11), y0 - 0.05, 0.16, y1 - y0 + 0.1, 0.07, C.white, 0);
  archBand(b, F, s, y1 + 0.08, w + 0.42, 0.14, C.white, 0.16, 0.07); archBand(b, F, s, y1 + 0.26, w + 0.62, 0.16, C.white, 0.1, 0.2); poly(b, F.f, s, y1 + 0.2, [[-0.09, 0], [0.09, 0], [0.17, 0.28], [0.07, 0.36], [0, 0.46], [-0.07, 0.36], [-0.17, 0.28]], 0.26, C.white, 0);
  slab(b, F.f, s, y0 - 0.14, w + 0.42, 0.12, 0.16, C.white, 0);
};
/** a stone balcony on two consoles, turned balusters */
const balcony = (b: BuildingTools, F: FR, s: number, w: number, y: number) => {
  slab(b, F.f, s, y, w, 0.16, 0.75, C.white, 0); for (const sg of [-1, 1]) { slab(b, F.f, s + sg * (w / 2 - 0.2), y - 0.6, 0.2, 0.6, 0.3, C.white, 0); slab(b, F.f, s + sg * (w / 2 - 0.2), y - 0.3, 0.2, 0.3, 0.55, C.white, 0); }
  slab(b, F.f, s, y + 0.72, w, 0.11, 0.18, C.white, 0.58); for (const sg of [-1, 1]) { slab(b, F.f, s + sg * (w / 2 - 0.08), y + 0.16, 0.16, 0.56, 0.16, C.white, 0.58); slab(b, F.f, s + sg * (w / 2 - 0.06), y + 0.72, 0.1, 0.11, 0.58, C.white, 0); }
  const n = Math.round(w / 0.24); for (let k = 1; k < n; k++) poly(b, F.f, s - w / 2 + k * w / n, y + 0.16, [[-0.03, 0], [0.03, 0], [0.065, 0.16], [0.03, 0.4], [0.045, 0.56], [-0.045, 0.56], [-0.03, 0.4], [-0.065, 0.16]], 0.09, C.white, 0.62);
};
const pilaster = (b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, d = 0.12) => { slab(b, F.f, s, y0, w, y1 - y0, d, C.white, 0); slab(b, F.f, s, y1 - 0.65, w + 0.14, 0.5, d + 0.08, C.white, 0); slab(b, F.f, s, y1 - 0.15, w + 0.24, 0.15, d + 0.14, C.white, 0); };
/** a wrought-iron lily on a pier */
const lily = (b: BuildingTools, F: FR, s: number, y: number) => { slab(b, F.f, s, y - 0.4, 0.07, 0.75, 0.07, C.iron, 0); for (const sg of [-1, 1]) { ribbon(b, F, [[s, y - 0.05], [s + sg * 0.16, y + 0.16], [s + sg * 0.26, y + 0.1], [s + sg * 0.2, y]], 0.05, 0.05, C.iron, 0.01); ribbon(b, F, [[s, y - 0.12], [s + sg * 0.12, y - 0.24], [s + sg * 0.2, y - 0.18]], 0.05, 0.05, C.iron, 0.01); } };

export function buildDamstraat216(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [41.2, 17.2], [0.549, -4.493]), {L0, settle, rings} = q;
  // BAG panden 0..8 = 2, 2 (rear part), 4, 6, 8, 10, 12, 14, 16. The corner house gets a plain outline with one face for its rounded corner;
  // 6 is cut in three: its Damstraat front with the courts behind, the hotel on the Nes (9) and the sandstone front of the Nes (10)
  type V = [number, number];
  const c1: V = [0.549, -4.493], c2: V = [-0.88, -3.83], c3: V = [-3.646, 2.181], c4: V = [-7.902, 12.507], c5: V = [-9.395, 16.585], in1: V = [4.35, 6.316], in2: V = [0.1, 15.9], in3: V = [-2.03, 19.706];
  rings[0] = settle([raw.nativeRings[0][0], c1, c2, c3, ...raw.nativeRings[0].slice(-3)]);
  rings[3] = settle([...raw.nativeRings[3].slice(0, 9), in1, in2, in3, ...raw.nativeRings[3].slice(15)]);
  rings.push([c3, c4, in2, in1], [c4, c5, in3, in2]);
  joinRow(q, rings, [8, 7, 6, 5, 4, 3, 2, 1, 0]);

  // ---- 16: blocks and keystones
  const H16 = q.house(rings[8], 0, 5.49), b16 = [0.92, 2.66, 4.5], r16 = [pair(4.82, 6.95), pair(8.45, 10.3), pair(11.75, 13.3)];
  const f16 = front('n28', H16.L, [[4.72, C.iron], [99, C.b16]], [...cells(b16, 1.02, r16, SASH(2, 2)), shop(0.45, 2.55, 0.12, 3.25, [3.65, 4.27]), shop(2.8, 5.05, 0.12, 3.25, [3.65, 4.27])], (t, F) => {
    shopFrame(t, F, [3.3, 4.62, 4.7], [[0.2, 0.34], [2.67, 0.16], [F.len - 0.2, 0.34]], {pier: C.iron, fascia: C.white, cornice: C.hard}, {proj: 0.2});
    for (const s of b16) for (const [i, [y0, y1]] of r16.entries()) {
      const rise = i === 2 ? 0.1 : 0.5; if (i < 2) { archBand(t, F, s, y1 + 0.1, 1.1, 0.42, C.hard, 0.06, 0.05); archBand(t, F, s, y1 + 0.2, 1.26, 0.5, C.b16, 0.24, 0.09); } else archBand(t, F, s, y1 + 0.12, 1.2, 0.16, C.b16, 0.26, 0.09);
      poly(t, F.f, s, y1 + rise + 0.12, [[-0.11, 0], [0.11, 0], [0.18, 0.55], [-0.18, 0.55]], 0.2, C.white, 0); slab(t, F.f, s, y0 - 0.1, 1.12, 0.1, 0.12, C.hard, 0);
    }
    for (const [x0, x1] of [[0.02, 0.36], [1.5, 2.08], [3.24, 3.9], [5.08, F.len - 0.02]]) {
      for (const y of [6.35, 8.25, 9.75, 11.58, 12.85]) longBand(t, F, x0, x1, y, y + 0.16, 0.07, C.white);
      for (const y of [7.2, 10.45]) { longBand(t, F, x0, x1, y, y + 0.2, 0.14, C.white); poly(t, F.f, (x0 + x1) / 2, y + 0.2, [[-(x1 - x0) / 2, 0], [(x1 - x0) / 2, 0], [0, 0.14]], 0.14, C.white, 0); }
      longBand(t, F, x0, x1, 13.5, 13.7, 0.09, C.white);
    }
    longBand(t, F, 0, F.len, 14.35, 14.7, 0.1, C.white); longBand(t, F, 0, F.len, 14.7, 15.3, 0.05, C.white); for (const s of [0.24, 1.72, 3.5, 5.24]) slab(t, F.f, s, 14.75, 0.2, 0.6, 0.45, C.white, 0); longBand(t, F, 0, F.len, 15.3, 15.75, 0.4, C.white); corniceRun(t, F.f, 0.02, F.len - 0.02, 15.75, 0.7, 0.75, C.white);
    dormer(t, F, 2.7, 16.45, 1.35, 1.25, TRIM, {round: true, out: 0.0}); for (const sg of [-1, 1]) slab(t, F.f, 2.7 + sg * 0.78, 16.45, 0.2, 1.2, 0.3, C.white, -0.1); drawHoistBeam(t, F, 2.7, 17.75, {c: C.hard, reach: 1.7, out: 0.1});
  });

  // ---- 14: yellow brick, red arches
  const H14 = q.house(rings[7], 5.49, 11.67), b14 = [1.16, 3.02, 4.86], r14 = [pair(7.2, 8.9), pair(9.88, 11.72)], a14 = 3.05;
  const f14 = front('n28', H14.L, [[3.72, C.iron], [6.75, C.white], [99, C.b14]], [...cells(b14, 1.16, r14, SASH(1, 2)), at(1.18, 1.18, [4.4, 6.25], SASH(1, 2)), at(2.5, 1.18, [4.4, 6.25], SASH(1, 2)), at(3.82, 1.18, [4.4, 6.25], SASH(1, 2)), at(5.12, 1.1, [4.4, 6.25], SASH(1, 2)), at(0.9, 0.9, [0.1, 3.0], DOOR(2.3)), shop(1.55, 5.35, 0.12, 3.35, [3.78, 4.26], 0.09)], (t, F) => {
    for (const x of [0.18, F.len - 0.18]) slab(t, F.f, x, 0.02, 0.3, 3.4, 0.1, C.iron, 0); longBand(t, F, 0.25, 5.9, 3.45, 3.72, 0.55, C.white); longBand(t, F, 0.4, 5.7, 3.72, 4.32, 0.07, C.stucco);
    for (const x of [0.12, F.len - 0.12]) for (let k = 0; k < 7; k++) slab(t, F.f, x, 3.85 + k * 0.36, 0.22, 0.16, 0.05, C.b6, 0); longBand(t, F, 0, F.len, 6.4, 6.6, 0.16, C.white); longBand(t, F, 0, F.len, 6.6, 6.82, 0.26, C.hard);
    for (const s of b14) for (const [y0, y1] of r14) { archBand(t, F, s, y1 + 0.02, 1.22, 0.16, C.white, 0.08, 0.05); archBand(t, F, s, y1 + 0.13, 1.42, 0.2, C.b6, 0.24, 0.07); slab(t, F.f, s, y0 - 0.12, 1.24, 0.12, 0.12, C.iron, 0); rail(t, F, s, 1.1, y0 + 0.28, 0.02); }
    for (const y of [7.75, 8.05, 8.75, 10.55, 10.85, 11.5]) for (const [x0, x1] of [[0.02, 0.5], [1.82, 2.36], [3.68, 4.2], [5.52, F.len - 0.02]]) longBand(t, F, x0, x1, y, y + 0.08, 0.045, C.b6);
    // slotted cornice, pins at both ends, the brick dormer in the middle
    for (let k = 0; k < 19; k++) { const s = 0.35 + k * 0.304; if (Math.abs(s - a14) > 0.9) slab(t, F.f, s, 12.65, 0.1, 0.42, 0.05, C.b6, 0); }
    for (const [x0, x1] of [[0.02, a14 - 0.8], [a14 + 0.8, F.len - 0.02]]) for (const [y, d] of [[13.1, 0.1], [13.25, 0.16], [13.4, 0.22]]) longBand(t, F, x0, x1, y, y + 0.15, d, y > 13.2 && y < 13.3 ? C.b6 : C.b14); for (const x of [0.17, F.len - 0.17]) { slab(t, F.f, x, 12.9, 0.32, 1.05, 0.26, C.b14, 0); slab(t, F.f, x, 13.95, 0.38, 0.1, 0.32, C.b6, 0); }
    slab(t, F.f, a14, 12.4, 1.56, 2.35, 0.2, C.b14, 0); slab(t, F.f, a14, 13.5, 1.56, 1.25, 1.2, C.b14, -1.2); slab(t, F.f, a14, 14.75, 1.7, 0.12, 1.5, C.b6, -1.2); faceWindow(t, F, a14, 12.6, 0.86, 0.72, 0.2, {frame: C.frame, dark: C.dark}); archBand(t, F, a14, 13.62, 1.1, 0.4, C.b6, 0.16, 0.06, 0.2); drawHoistBeam(t, F, a14, 14.05, {c: C.iron, reach: 0.9, out: 0.22});
  });

  // ---- 12: the rounded cornice
  const H12 = q.house(rings[6], 11.67, 15.47), b12 = [1.02, 2.72], r12 = [pair(4.0, 6.05), pair(6.95, 8.7)], a12 = 1.9;
  const f12 = front('n28', H12.L, [[3.72, C.white], [99, C.b12]], [...cells(b12, 1.14, r12, SASH(2, 2)), at(0.84, 0.86, [9.65, 11.15], SASH(1, 2)), at(1.9, 0.9, [9.45, 11.15], SASH(1, 2)), at(2.96, 0.86, [9.65, 11.15], SASH(1, 2)), shop(0.35, 2.55, 0.12, 2.9, [2.98, 3.47]), at(3.14, 0.76, [0.1, 2.75], DOOR(2.3))], (t, F) => {
    shopFrame(t, F, [2.95, 3.5, 3.7], [[0.14, 0.24], [2.65, 0.12], [F.len - 0.12, 0.2]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.3}); 
    heads(t, F, b12, 1.14, r12, C.b12); longBand(t, F, 0.34, 3.46, 11.15, 11.27, 0.1, C.white); longBand(t, F, 0, F.len, 9.1, 9.2, 0.07, C.b12);
    const arc = (r: number, k: number): V => [a12 + r * Math.cos(k * Math.PI / 10), 14.2 + r * 1.3 * Math.sin(k * Math.PI / 10)];
    for (const [x0, x1] of [[0, a12 - 0.62], [a12 + 0.62, F.len]]) { longBand(t, F, x0, x1, 12.65, 12.8, 0.14, C.white); longBand(t, F, x0, x1, 12.8, 13.75, 0.08, C.white); corniceRun(t, F.f, x0 + 0.02, x1 - 0.02, 14.4, 0.6, 0.7, C.white); longBand(t, F, x0, x1, 13.75, 14.4, 0.14, C.white); for (const x of [x0 + 0.2, x1 - 0.2]) { slab(t, F.f, x, 12.85, 0.26, 0.9, 0.16, C.white, 0); slab(t, F.f, x, 13.75, 0.3, 0.62, 0.42, C.white, 0); } }
    poly(t, F.f, 0, 0, [[a12 - 0.62, 12.4], [a12 + 0.62, 12.4], ...Array.from({length: 11}, (_, k) => arc(0.62, k))], 0.12, C.white, 0); for (const [r, d] of [[0.68, 0.45], [0.82, 0.62]]) ribbon(t, F, Array.from({length: 11}, (_, k) => arc(r, k)), 0.15, d, C.white, 0.02);
    poly(t, F.f, a12, 13.35, Array.from({length: 12}, (_, k): V => [0.4 * Math.cos(k * Math.PI / 6), 0.72 * Math.sin(k * Math.PI / 6)]), 0.06, C.frame, 0.12); for (const sg of [-1, 1]) poly(t, F.f, a12, 13.35, [[sg * 0.03, -0.6], [sg * 0.2, -0.5], [sg * 0.31, -0.2], [sg * 0.31, 0.2], [sg * 0.2, 0.5], [sg * 0.03, 0.6]].map(p => p as V), 0.05, C.dark, 0.18);
  });

  // ---- 10: the glazed bay window
  const H10 = q.house(rings[5], 15.47, 19.34), w10 = [1.02, 2.68];
  const f10 = front('n28', H10.L, [[3.0, C.white], [99, C.b10]], [...cells(w10, 0.95, [pair(6.4, 7.95)], SASH(1, 2)), ...cells([1.36, 2.36], 0.86, [pair(8.7, 9.98)], SASH(2, 2)), shop(0.28, 2.5, 0.12, 2.55, [2.63, 2.83]), at(3.12, 0.84, [0.1, 2.55], DOOR(2.05))], (t, F) => {
    shopFrame(t, F, [2.6, 2.86, 2.98], [[0.12, 0.2], [2.6, 0.14], [F.len - 0.14, 0.24]], {pier: C.shutter, fascia: C.white, cornice: C.hard}, {proj: 0.3}); heads(t, F, w10, 0.95, [pair(6.4, 7.95)], C.b10); fan(t, F, 1.86, 9.98, 2.0, C.b10, 0.22); slab(t, F.f, 1.86, 8.58, 2.05, 0.12, 0.13, C.white, 0); slab(t, F.f, 1.86, 8.7, 0.12, 1.28, 0.06, C.white, 0);
    cantedBayOn(t, F.f, {plan: {t: 1.9, base: 2.95, front: 2.1, out: 0.5}, body: [3.2, 5.65], colours: {wall: C.white, trim: C.white, glass: 'glass', frame: C.frame}, windows: [{y0: 3.42, y1: 5.45, cols: 2, rows: 1, sideCols: 1, margin: 0.1, out: 0.02}]});
    entablature(t, F, [10.4, 11.05, 11.7], C.white, {proj: 0.55}); for (const s of [0.22, 0.95, 2.95, 3.65]) slab(t, F.f, s, 10.62, 0.18, 0.55, 0.3, C.white, 0); dormer(t, F, 1.86, 11.7, 1.05, 0.85, TRIM, {out: 0.0}); drawHoistBeam(t, F, 1.86, 12.6, {c: C.hard, reach: 1.5, out: 0.1});
  });

  // ---- 8: between white pilasters
  const H8 = q.house(rings[4], 19.34, 23.6), b8 = [1.36, 2.88], r8 = [pair(4.1, 5.95), pair(6.8, 8.45), pair(9.25, 10.95)];
  const f8 = front('n28', H8.L, [[3.85, C.white], [99, C.b10]], [...cells(b8, 0.92, r8, SASH(2, 2)), at(0.86, 0.8, [0.1, 2.55], DOOR(2.05)), shop(1.5, 3.95, 0.12, 3, [3.08, 3.62])], (t, F) => {
    shopFrame(t, F, [3.05, 3.65, 3.83], [[0.2, 0.34], [1.38, 0.14], [F.len - 0.14, 0.22]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.25}); longBand(t, F, 0.05, F.len - 0.05, 2.62, 2.92, 0.4, C.iron); heads(t, F, b8, 0.92, r8, C.b10);
    for (const s of [0.17, F.len - 0.17]) { slab(t, F.f, s, 3.85, 0.3, 7.65, 0.12, C.white, 0); for (const y of [6.3, 8.9, 11.2]) slab(t, F.f, s, y, 0.34, 0.12, 0.18, C.white, 0); } entablature(t, F, [11.5, 12.4, 13.4], C.white, {proj: 0.7});
    dormer(t, F, 2.1, 13.4, 1.5, 0.95, TRIM, {out: 0.0}); drawHoistBeam(t, F, 2.1, 14.35, {c: C.hard, reach: 1.5, out: 0.1});
  });

  // ---- 6: the round bay
  const H6 = q.house(rings[3], 23.6, 28.23), a6 = 2.3;
  const f6 = front('n28', H6.L, [[4.15, C.iron], [99, C.b6]], [...cells([1.48, 3.12], 1.08, [pair(12.4, 13.45)], SASH(2, 2)), at(0.68, 0.82, [0.1, 2.75], DOOR(2.3)), shop(1.3, 4.25, 0.12, 3.05, [3.19, 3.81])], (t, F) => {
    shopFrame(t, F, [3.1, 3.9, 4.13], [[0.13, 0.22], [1.2, 0.12], [F.len - 0.14, 0.24]], {pier: C.shutter, fascia: C.iron, cornice: C.hard}, {proj: 0.3});
    cantedBayOn(t, F.f, {plan: {t: a6, base: 3.8, front: 1.9, out: 0.62}, body: [4.6, 11.35], colours: {wall: C.b6, trim: C.hard, glass: 'glass', frame: C.dark}, corbel: {y0: 4.2, foot: 0.8, colour: C.hard},
      windows: [{y0: 4.95, y1: 7.25, cols: 2, rows: 2, rowWeights: [2, 1], sideCols: 1, margin: 0.22, out: 0.02}, {y0: 8.5, y1: 10.4, cols: 2, rows: 2, rowWeights: [2, 1], sideCols: 1, margin: 0.22, out: 0.02}],
      bands: [{y: 4.72, h: 0.14, d: 0.08, colour: C.hard}, {y: 7.55, h: 0.14, d: 0.05, colour: C.sand}, {y: 8.28, h: 0.13, d: 0.08, colour: C.hard}, {y: 11.2, h: 0.2, d: 0.12, colour: C.sand}, {y: 12.05, h: 0.16, d: 0.06, colour: C.hard}]});
    cantedBayOn(t, F.f, {plan: {t: a6, base: 3.8, front: 1.9, out: 0.62}, body: [11.4, 12.1], colours: {wall: C.b6, trim: C.hard, glass: 'glass', frame: C.dark}});
    for (let k = 0; k < 9; k++) slab(t, F.f, a6 - 0.8 + k * 0.2, 11.5, 0.08, 0.48, 0.05, C.dark, 0.62);
    for (const y of [5.6, 7.55, 9.5, 13.55, 14.35]) for (const [x0, x1] of (y > 13 ? [[0.02, F.len - 0.02]] : [[0.02, 0.38], [4.22, F.len - 0.02]])) longBand(t, F, x0, x1, y, y + 0.13, 0.06, C.sand); for (const s of [1.48, 3.12]) archBand(t, F, s, 13.58, 1.2, 0.1, C.b6, 0.24, 0.12);
    for (let k = 0; k < 14; k++) if (k !== 6 && k !== 7) slab(t, F.f, 0.72 + k * 0.245, 14.6, 0.1, 0.45, 0.04, C.dark, 0); longBand(t, F, 0, F.len, 15.2, 15.42, 0.14, C.hard); slab(t, F.f, a6, 13.4, 0.07, 2.6, 0.07, C.iron, 0.1);
  });

  // ---- 4: grey-purple, oak shop front
  const H4 = q.house(rings[2], 28.23, 32.1), b4 = [0.98, 2.58], r4 = [pair(3.98, 6.1), pair(6.98, 8.8), pair(9.98, 11.8)];
  const f4 = front('n28', H4.L, [[3.7, C.oak], [99, C.b4]], [...cells(b4, 1.02, r4, SASH(2, 2)), shop(0.25, 2.3, 0.12, 2.95, [3.03, 3.42]), at(2.86, 0.8, [0.1, 2.95], DOOR(2.25))], (t, F) => {
    shopFrame(t, F, [3.0, 3.45, 3.68], [[0.12, 0.2], [2.38, 0.12], [F.len - 0.26, 0.42]], {pier: C.oak, fascia: C.oak, cornice: C.iron}, {proj: 0.35}); heads(t, F, b4, 1.02, r4, C.b4, C.b4);
    longBand(t, F, 0, F.len, 12.55, 12.85, 0.14, C.white); longBand(t, F, 0, F.len, 12.85, 13.4, 0.06, C.white); for (let k = 0; k < 14; k++) slab(t, F.f, 0.2 + k * 0.267, 13.05, 0.12, 0.35, 0.18, C.white, 0); corniceRun(t, F.f, 0.02, F.len - 0.02, 13.45, 0.75, 0.6, C.white);
    dormer(t, F, 1.92, 14.2, 1.45, 1.25, TRIM, {out: 0.0}); for (const sg of [-1, 1]) slab(t, F.f, 1.92 + sg * 0.66, 14.2, 0.2, 1.25, 0.2, C.white, -0.05); drawHoistBeam(t, F, 1.92, 15.5, {c: C.hard, reach: 1.8, out: 0.1});
  });

  // ---- 2, rear part: the bell gable
  const H2r = q.house(rings[1], 32.1, 36.69), b2r = [0.95, 2.28, 3.66], r2r = [pair(3.95, 5.85), pair(6.4, 8.2), pair(8.75, 10.45)], a2r = 2.28;
  const f2r = front('n28', H2r.L, [[3.6, C.hard], [99, C.b12]], [...cells(b2r, 0.96, r2r, SASH(2, 2)), at(0.68, 0.85, [0.1, 2.6], DOOR(2.1)), shop(1.3, 4.3, 0.12, 2.95, [3.03, 3.35])], (t, F) => {
    shopFrame(t, F, [3.0, 3.38, 3.58], [[0.14, 0.22], [1.2, 0.12], [F.len - 0.14, 0.22]], {pier: C.hard, fascia: C.hard, cornice: C.white}, {proj: 0.32}); heads(t, F, b2r, 0.96, r2r, C.b12);
    bellGable(t, F.f, gable(F.len, a2r, 0.66, 11.75, 13.45, 13.75, 0.12, 0.76, 14.4), {brick: C.b12, stone: C.b4, frame: C.frame, band: 0.13}); slab(t, F.f, a2r, 11.0, 1.12, 1.52, 0.09, C.white, 0); for (const sg of [-1, 1]) slab(t, F.f, a2r + sg * 0.235, 11.1, 0.44, 1.32, 0.05, C.iron, 0.09); drawHoistBeam(t, F, a2r, 13.35, {c: C.hard, reach: 1.5, out: 0.1});
  });

  // ---- 2: the white corner house
  const H2 = q.house(rings[0], 36.69, 46.1), rows2 = [pair(4.2, 6.2), pair(7.25, 9.25), pair(10.35, 12.3)], b2 = [1.25, 2.72, 6.58, 8.05], m2 = 4.76;
  const top2 = (t: BuildingTools, F: FR, proud: [number, number][]) => {
    longBand(t, F, 0, F.len, 3.35, 3.5, 0.22, C.white); longBand(t, F, 0, F.len, 3.9, 4.0, 0.14, C.white); longBand(t, F, 0, F.len, 13.1, 13.35, 0.16, C.white); longBand(t, F, 0, F.len, 13.35, 13.95, 0.07, C.white); corniceRun(t, F.f, 0.0, F.len, 13.95, 1.0, 0.7, C.white);
    for (const [s, w] of proud) { slab(t, F.f, s, 13.1, w, 1.0, 0.24, C.white, 0); corniceRun(t, F.f, s - w / 2, s + w / 2, 14.02, 0.95, 0.86, C.white); } longBand(t, F, 0, F.len, 0.02, 1.0, 0.09, C.hard);
  };
  const f2 = front('n28', H2.L, [[3.95, C.stucco], [99, C.stucco]], [...cells(b2, 0.95, rows2, SASH(2, 2)), ...cells([m2], 1.15, rows2, SASH(2, 2)), shop(0.7, 3.25, 0.12, 3.22, [3.52, 3.88], 0.03), shop(4.1, 5.45, 0.12, 3.22, [3.52, 3.88], 0.03), shop(6.2, 8.75, 0.12, 3.22, [3.52, 3.88], 0.03)], (t, F) => {
    top2(t, F, [[0.4, 0.75], [m2, 2.9], [F.len - 0.4, 0.75]]); for (const s of [0.38, F.len - 0.38]) pilaster(t, F, s, 0.42, 4.0, 13.1); for (const s of b2) for (const [y0, y1] of rows2) hood(t, F, s, 0.95, y0, y1); for (const [y0, y1] of rows2) hood(t, F, m2, 1.15, y0, y1);
    for (const s of [0.35, 3.68, 5.82, F.len - 0.33]) { slab(t, F.f, s, 1.0, 0.5, 2.35, 0.1, C.white, 0); slab(t, F.f, s, 0.02, 0.6, 1.05, 0.16, C.hard, 0); }
    balcony(t, F, m2, 2.6, 7.05); balcony(t, F, m2, 2.6, 3.72);
    for (const [x0, x1] of [[0.8, m2 - 1.2], [m2 + 1.2, F.len - 0.3]]) longBand(t, F, x0, x1, 14.95, 15.5, 0.05, C.white); slab(t, F.f, m2, 14.97, 1.75, 0.2, 0.3, C.white, -0.25); dormer(t, F, m2, 15.12, 1.7, 0.95, TRIM, {round: true, out: 0.0}); for (const sg of [-1, 1]) slab(t, F.f, m2 + sg * 1.0, 14.97, 0.28, 1.15, 0.5, C.white, 0.05); ribbon(t, F, Array.from({length: 9}, (_, k): V => [m2 + 1.0 * Math.cos(k * Math.PI / 8), 16.1 + 0.8 * Math.sin(k * Math.PI / 8)]), 0.18, 0.5, C.white, 0.1);
  });
  // its rounded corner as one face, and the front on the Nes
  const LF = line(c1, c2), LS = line(c2, c3), ff = front('n335', LF, [[99, C.stucco]], [...cells([LF.L / 2], 0.95, rows2, SASH(2, 2)), at(LF.L / 2, 1.05, [0.1, 2.9], DOOR(2.25))], (t, F) => { top2(t, F, []); for (const [y0] of rows2) slab(t, F.f, F.len / 2, y0 - 0.14, F.len, 0.12, 0.16, C.white, 0); for (const [, y1] of rows2) longBand(t, F, 0.1, F.len - 0.1, y1 + 0.15, y1 + 0.27, 0.14, C.white); });
  const bS = [1.45, 3.9, 5.5], fs = front('n295', LS, [[99, C.stucco]], [...cells(bS, 0.95, rows2, SASH(2, 2)), shop(0.6, 2.4, 0.12, 3.22, [3.52, 3.88], 0.03), shop(3.2, 5.2, 0.12, 3.22, [3.52, 3.88], 0.03), at(5.95, 0.78, [0.1, 2.9], DOOR(2.25))], (t, F) => {
    top2(t, F, [[0.3, 0.55], [2.7, 0.8], [F.len - 0.3, 0.55]]); for (const s of [0.24, 2.7, F.len - 0.24]) pilaster(t, F, s, 0.38, 4.0, 13.1); for (const s of bS) for (const [y0, y1] of rows2) hood(t, F, s, 0.95, y0, y1); for (const s of [0.3, 2.8]) { slab(t, F.f, s, 1.0, 0.45, 2.35, 0.1, C.white, 0); slab(t, F.f, s, 0.02, 0.55, 1.05, 0.16, C.hard, 0); }
  });

  // ---- the hotel of 6 on the Nes: brick piers, wide windows
  const LW = line(c3, c4), wH = [1.62, 4.3, 7.0, 9.68], rH = [pair(5.4, 7.7), pair(9.35, 11.5), pair(12.95, 15.0)];
  const fw = front('n292', LW, [[1.35, C.hard], [4.7, C.b16], [99, C.b10]], [...cells(wH, 1.95, rH, SASH(2, 2)), at(1.62, 0.95, [0.1, 3.2], DOOR(2.4)), at(4.3, 1.95, [0.35, 3.2], SASHD(2, 1)), ...cells([7.0, 9.68], 1.95, [pair(1.45, 3.35)], SASHD(2, 1))], (t, F) => {
    for (const s of wH) for (const [y0, y1] of rH) { slab(t, F.f, s, y0 - 0.12, 2.1, 0.12, 0.12, C.iron, 0); slab(t, F.f, s, y1 + 0.02, 2.05, 0.14, 0.1, C.white, 0); slab(t, F.f, s, y1 + 0.16, 2.1, 0.34, 0.07, C.b16, 0);  }
    for (const s of [0.28, 2.96, 5.65, 8.34, F.len - 0.25]) { slab(t, F.f, s, 4.7, 0.42, 11.6, 0.1, C.b10, 0); for (const y of [8.4, 12.1, 15.7]) lily(t, F, s, y); }
    longBand(t, F, 0, F.len, 4.55, 4.75, 0.2, C.hard); for (const s of [1.62, 4.3]) for (let k = 0; k < 9; k++) slab(t, F.f, s - 0.88 + k * 0.22, 3.4, 0.05, 0.85, 0.05, C.door, 0); for (const s of [7.0, 9.68]) { slab(t, F.f, s, 3.42, 2.3, 0.5, 0.6, C.shutter, 0); slab(t, F.f, s, 3.92, 2.3, 0.3, 0.3, C.shutter, 0); }
    longBand(t, F, 0, F.len, 16.3, 16.5, 0.14, C.white); corniceRun(t, F.f, 0.02, F.len - 0.02, 17.15, 0.45, 0.95, C.white); longBand(t, F, 0, F.len, 16.5, 17.15, 0.06, C.white); for (let k = 0; k < 11; k++) slab(t, F.f, 0.5 + k * 1.01, 16.6, 0.12, 0.6, 0.75, C.white, 0);
    slab(t, F.f, 0.85, 9.7, 0.12, 5.6, 0.95, C.white, 0.1); drawHoistBeam(t, F, 4.6, 16.3, {c: C.iron, reach: 1.4, out: 0.14});
  });
  // ---- the sandstone front beside it
  const LO = line(c4, c5), fo = front('n290', LO, [[4.0, C.hard], [99, C.sand]], [...cells([1.28, 3.05], 0.95, [pair(4.45, 6.95), pair(7.85, 9.35)], SASH(2, 2)), at(2.15, 1.75, [9.95, 10.95], SASH(3, 1)), at(0.95, 0.85, [0.1, 3.65], DOOR(2.5)), at(2.75, 1.9, [0.6, 3.65], SASHD(2, 2))], (t, F) => {
    for (const s of [0.22, 2.16, F.len - 0.22]) { slab(t, F.f, s, 4.0, 0.36, s === 2.16 ? 5.6 : 7.7, 0.11, C.sand, 0); for (const y of [7.2, 9.5]) slab(t, F.f, s, y, 0.44, 0.14, 0.17, C.sand, 0); }
    for (const y of [5.2, 6.0, 6.75, 8.3, 8.95]) longBand(t, F, 0.42, 0.78, y, y + 0.05, 0.05, C.hard); longBand(t, F, 0, F.len, 3.85, 4.05, 0.3, C.sand); longBand(t, F, 0, F.len, 7.2, 7.35, 0.14, C.sand); longBand(t, F, 0, F.len, 9.55, 9.7, 0.16, C.sand);
    for (const s of [1.28, 3.05]) { rail(t, F, s, 1.15, 4.5, 0.95); archBand(t, F, s, 7.02, 1.1, 0.12, C.sand, 0.14, 0.08); } for (const s of [0.68, 3.62]) crest(t, F.f, s, 10.2, 0.6, 'palmette', C.sand, 0.08);
    entablature(t, F, [11.2, 12.1, 13.0], C.sand, {proj: 0.65}); dormer(t, F, 2.4, 13.0, 1.3, 0.85, TRIM, {flat: true, lights: 2, out: 0.0}); drawHoistBeam(t, F, 2.9, 12.2, {c: C.hard, reach: 1.1, out: 0.7});
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 9, eaves: 14.95, ridge: 16.2, run: 2}, 1: {depth: 4, eaves: 11.65, ridge: 13.3, across: true, acrossOnFront: true}, 2: {depth: 8, eaves: 14.2, ridge: 15.2, run: 3}, 3: {depth: 7.5, eaves: 15.35, ridge: 15.5, run: 2, rear: 14},
    4: {depth: 7, eaves: 13.4, ridge: 14.5, run: 3}, 5: {depth: 8, eaves: 11.7, ridge: 13.0, run: 3}, 6: {depth: 8, eaves: 14.9, ridge: 15.1, run: 3}, 7: {depth: 12, eaves: 13.6, ridge: 14.6, run: 4, rear: 12}, 8: {depth: 12, eaves: 16.4, ridge: 17.6, run: 4, rear: 14},
    9: {depth: 12, eaves: 17.55, ridge: 18.0, run: 2, street: {a: LW.A, n: LW.N}}, 10: {depth: 12, eaves: 13.0, ridge: 14.0, run: 3, street: {a: LO.A, n: LO.N}},
  }, {walls: [C.stucco, C.b12, C.b4, C.b6, C.b10, C.b10, C.b12, C.b14, C.b16, C.b10, C.sand], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.iron, C.door, C.shutter, C.iron, C.shutter, C.oak, C.hard, null, C.iron, C.white, C.iron, C.iron]}, [f16, f14, f12, f10, f8, f6, f4, f2r, f2, ff, fs, fw, fo], [L0, LF, LS, LW, LO]);
}
