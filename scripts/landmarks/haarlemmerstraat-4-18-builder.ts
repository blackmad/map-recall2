import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, front, pair, windowKinds} from './canal-monument-row-kit';
import {bellGable, corniceRun, crest} from './canal-gables';
import {cantedBayOn} from './canted-bay-kit';
import {archBand, dormer, entablature, fan, quayRow, raiseRow, ribbon, shopFrame, urn, type RowSource} from './quay-row-kit';
import source from './haarlemmerstraat-4-18-footprints.json';

/**
 * Haarlemmerstraat 4-18 (building coverage block F, 2026-12-22): six shop houses on the north side near the Singel, 46 m of front, with
 * live shops on the street floor (David's yes of 22 December 2026).
 * Measured on rectified municipal panoramas, one for every 5 m of front (TMX7316010203-002310_pano_0000, September 2021, 5.3 m away),
 * at the scale where neighbouring photos agree (1.02). House by house, from the left:
 *  - 18: red-brown brick, four windows a floor, a white frieze with four garlands, two dormers;
 *  - 14-16: near-black brick with a white bay window of three floors in the middle, two shops;
 *  - 12: dark brown warehouse, bell gable with carved feet, loft doors behind balconies between white lintels, two quatrefoils;
 *  - 8-10: low wine-red brick, bracketed cornice with two dormers, and a narrow part with a carved top;
 *  - 6: brown bell gable under a carved segment head, cream shop front with leaded lights and a wine-red door;
 *  - 4: dark brick striped with white blocks, a cornice between vases broken by a gabled loft window.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {
  b18: 'red', b14: 'bronze', b12: 'brick', b8: 'pink', b6: 'greyBrick', b4: 'sandstone', cream: 'ochre', sky: 'blue', wine: 'green', white: 'stone', hard: 'concrete',
  frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron', door: 'white',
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

export function buildHaarlemmerstraat418(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-34.6, -25.3], [-1.1, 6.7]), {L0, rings} = q;
  // BAG panden 0..5 = 4, 6, 8-10, 12, 14-16, 18

  // ---- 18: the garlands
  const H18 = q.house(rings[5], 0, 8.28), b18 = [1.5, 3.35, 5.58, 7.35], r18 = [pair(5.05, 7.25), pair(8.15, 9.85), pair(10.85, 12.45)];
  const f18 = front('w204', H18.L, [[4.95, C.white], [99, C.b18]], [...cells(b18, 1.25, r18, SASH(2, 2)), at(1.12, 0.9, [0.1, 2.6], DOOR(2.55)), shop(1.95, 8, 0.12, 3.1, [3.54, 4.16])], (t, F) => {
    shopFrame(t, F, [3.15, 4.55, 4.92], [[0.3, 0.42], [1.78, 0.2], [F.len - 0.12, 0.22]], {pier: C.white, fascia: C.white, cornice: C.hard}, {proj: 0.3});
    heads(t, F, b18, 1.25, r18, C.b18); entablature(t, F, [13.05, 13.85, 14.4], C.white, {proj: 0.55});
    for (const s of b18) { // garlands on the frieze
      ribbon(t, F, Array.from({length: 9}, (_, k): [number, number] => [s - 0.62 + k * 0.155, 13.74 - 0.36 * Math.sin(Math.PI * k / 8)]), 0.2, 0.08, C.hard, 0.06); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.72, 13.25, 0.12, 0.5, 0.09, C.hard, 0.06);
    }
    for (const s of [0.55, 2.42, 4.2, 4.72, 6.46, 8.1]) for (const y of [7.6, 10.2, 12.72]) poly(t, F.f, s, y, [[0, -0.2], [0.11, 0], [0, 0.2], [-0.11, 0]], 0.06, C.iron, 0);
    for (const s of [2.3, 6.3]) { dormer(t, F, s, 14.4, 1.35, 1.2, TRIM, {flat: true, lights: 2, out: 0.0}); drawHoistBeam(t, F, s, 15.3, {c: C.hard, reach: 1.3, out: -0.1}); }
  });

  // ---- 14-16: the white bay
  const H14 = q.house(rings[4], 8.28, 16.85), b14 = [1.67, 7.55], r14 = [pair(4.55, 6.5), pair(7.65, 9.55), pair(10.65, 12.6)], m14 = 4.6;
  const f14 = front('w204', H14.L, [[3.95, C.hard], [99, C.b14]], [...cells(b14, 1.22, r14, SASH(2, 2)), at(0.92, 0.85, [0.1, 2.35], DOOR(2.05)), shop(1.65, 4.5, 0.12, 2.35, [2.66, 3.28]), shop(4.95, 7.2, 0.12, 2.35, [2.66, 3.28]), at(7.9, 0.82, [0.1, 2.35], DOOR(2.05))], (t, F) => {
    shopFrame(t, F, [2.4, 3.55, 3.9], [[0.24, 0.36], [1.5, 0.16], [4.72, 0.24], [7.34, 0.14], [F.len - 0.12, 0.2]], {pier: C.hard, fascia: C.hard, cornice: C.white}, {proj: 0.3});  leaded(t, F, 7.35, 8.30, 2.62, 3.2, 1, 0.1);
    heads(t, F, b14, 1.22, r14, C.b14);
    cantedBayOn(t, F.f, {plan: {t: m14, base: 3.8, front: 3.3, out: 0.5}, body: [4.25, 12.75], colours: {wall: C.white, trim: C.white, glass: 'glass', frame: C.frame}, corbel: {y0: 3.98, foot: 0.85, colour: C.hard},
      windows: ([[4.55, 6.45], [7.5, 9.35], [10.5, 12.45]] as const).map(([y0, y1]) => ({y0, y1, cols: 4, rows: 2, rowWeights: [2, 1], sideCols: 1, margin: 0.09, out: 0.02}))});
    // brick panels between its floors
    for (const [y0, y1] of [[6.62, 7.36], [9.52, 10.36]]) { slab(t, F.f, m14, y0, 3.3, y1 - y0, 0.55, C.b14, 0); slab(t, F.f, m14, y1, 3.42, 0.1, 0.6, C.white, 0); slab(t, F.f, m14, y0 - 0.12, 3.42, 0.12, 0.6, C.white, 0); }
    entablature(t, F, [13.05, 13.45, 14.05], C.white, {proj: 0.6}); poly(t, F.f, m14, 14.05, [[-0.9, 0], [0.9, 0], [0.6, 0.35], [0, 0.6], [-0.6, 0.35]], 0.5, C.white, -0.3); drawHoistBeam(t, F, m14, 14.1, {c: C.hard, reach: 1.7, out: 0.2});
  });

  // ---- 12: the warehouse
  const H12 = q.house(rings[3], 16.85, 23.2), b12 = [1.25, 5.13], r12 = [pair(4.6, 6.0), pair(7.15, 8.5)], a12 = 3.25, loft = [pair(4.3, 5.95), pair(6.4, 8.5), pair(9.05, 11.0)];
  const f12 = front('w204', H12.L, [[4.15, C.white], [99, C.b12]], [...cells(b12, 0.86, r12, SASH(1, 2)), ...cells([a12], 1.55, loft, SASHD(2, 1)), shop(0.75, 2.7, 0.12, 2.9, [3.04, 3.66]), at(3.4, 0.9, [0.1, 2.85], DOOR(2.2)), shop(4.05, 5.6, 0.12, 2.9, [3.04, 3.66])], (t, F) => {
    shopFrame(t, F, [2.95, 3.75, 4.12], [[0.32, 0.5], [2.82, 0.14], [3.95, 0.12], [F.len - 0.36, 0.5]], {pier: C.sky, fascia: C.white, cornice: C.white}, {proj: 0.32});
    heads(t, F, b12, 0.86, r12, C.b12);
    for (const y of [5.98, 8.55, 11.25, 13.0]) slab(t, F.f, a12, y, 1.7, 0.36, 0.09, C.white, y > 11 ? 0.05 : 0); for (const [y0] of loft) rail(t, F, a12, 1.5, y0 + 0.06, 0.55);
    faceWindow(t, F, a12, 11.65, 1.4, 1.2, 0.05, {frame: C.frame, dark: C.iron});
    for (const [s, y] of [[1.35, 9.95], [5.2, 9.95]]) { for (const [dx, dy] of [[0.2, 0], [-0.2, 0], [0, 0.22], [0, -0.22]]) poly(t, F.f, s + dx, y + dy, Array.from({length: 10}, (_, k): [number, number] => [0.24 * Math.cos(k * Math.PI / 5), 0.24 * Math.sin(k * Math.PI / 5)]), 0.07, C.white, 0); poly(t, F.f, s, y, Array.from({length: 8}, (_, k): [number, number] => [0.25 * Math.cos(k * Math.PI / 4 + 0.39), 0.27 * Math.sin(k * Math.PI / 4 + 0.39)]), 0.03, C.dark, 0.08); }
    bellGable(t, F.f, gable(F.len, a12, 1.02, 11.55, 14.35, 14.75, 0.24, 1.32, 15.7), {brick: C.b12, stone: C.white, frame: C.frame, feet: {kind: 'carved', w: 1.05, h: 0.75}, band: 0.17}); drawHoistBeam(t, F, a12, 14.7, {c: C.white, reach: 1.4, out: 0.05});
  });

  // ---- 8-10: low, two dormers; the narrow part on the right has its own carved top
  const H8 = q.house(rings[2], 23.2, 34.8), nar = [1.15, 3.7, 5.5, 8.2], mid8 = [2.42, 6.88], r8 = [pair(3.9, 5.85), pair(6.65, 8.45)], x8 = 9.05, n8 = 10.35;
  const f8 = front('w204', H8.L, [[3.6, C.white], [99, C.b8]], [...cells(nar, 0.8, r8, SASH(1, 2)), ...cells(mid8, 1.15, [pair(3.9, 5.85), pair(6.3, 8.45)], SASH(2, 2)), ...cells([n8], 1.75, [pair(3.9, 5.95), pair(6.95, 8.9)], SASH(3, 2)),
    at(0.9, 0.84, [0.1, 2.85], DOOR(2.2)), shop(1.65, 4.2, 0.12, 2.9, [2.98, 3.37]), shop(4.95, 8.8, 0.12, 2.9, [2.98, 3.37]), shop(9.45, 11.3, 0.12, 2.9, [2.98, 3.37])], (t, F) => {
    shopFrame(t, F, [2.95, 3.4, 3.58], [[0.24, 0.4], [1.45, 0.24], [4.58, 0.6], [9.12, 0.5], [F.len - 0.13, 0.22]], {pier: C.white, fascia: C.white, cornice: C.iron}, {proj: 0.25});
    heads(t, F, nar, 0.8, r8, C.b8); heads(t, F, mid8, 1.15, r8.slice(0, 1), C.b8); for (const s of mid8) { fan(t, F, s, 8.45, 1.15, C.b8, 0.24); rail(t, F, s, 1.15, 6.4, 0.85, C.frame); }
    longBand(t, F, 0, x8 - 0.2, 8.95, 9.1, 0.1, C.white); corniceRun(t, F.f, 0.02, x8 - 0.2, 9.45, 0.3, 0.6, C.white); for (let k = 0; k < 8; k++) slab(t, F.f, 0.35 + k * 1.16, 8.95, 0.14, 0.5, 0.42, C.white, 0);
    for (const s of mid8) dormer(t, F, s, 9.72, 1.3, 1.2, TRIM, {flat: true, lights: 2});
    slab(t, F.f, x8 - 0.05, 3.6, 0.3, 6.6, 0.08, C.b8, 0);
    // the narrow part: three small lights, then the carved board between two consoles
    for (const s of [n8 - 0.68, n8, n8 + 0.68]) faceWindow(t, F, s, 9.05, 0.42, 0.25, 0, {frame: C.frame, dark: C.dark});
    slab(t, F.f, n8 + 0.05, 9.62, 2.35, 1.05, 0.14, C.white, -0.02); corniceRun(t, F.f, x8 + 0.12, F.len - 0.02, 10.67, 0.4, 0.5, C.white); for (const s of [x8 + 0.3, F.len - 0.2]) { slab(t, F.f, s, 9.6, 0.24, 1.05, 0.3, C.white, 0); urn(t, F, s, 9.75, 0.6, 0.1, C.white, 0.3); }
    crest(t, F.f, n8 + 0.05, 9.95, 0.5, 'palmette', C.white, 0.14); drawHoistBeam(t, F, n8, 10.8, {c: C.white, reach: 1.2, out: 0.1});
  });

  // ---- 6: the carved segment head
  const H6 = q.house(rings[1], 34.8, 40.5), a6 = 2.86, b6 = [1.25, 4.62], r6 = [pair(5.2, 7.3), pair(8.55, 9.8)];
  const f6 = front('w204', H6.L, [[4.85, C.cream], [99, C.b6]], [...cells(b6, 1.05, r6, SASH(2, 2)), ...cells([a6 + 0.05], 1.15, [pair(5.2, 7.3), pair(8.1, 9.8)], SASH(2, 2)), at(1.12, 0.92, [0.1, 2.85], DOOR(2.2)), shop(1.8, 3.9, 0.12, 2.85, [4.15, 4.42]), at(4.65, 1.12, [0.1, 2.85], DOOR(2.75))], (t, F) => {
    shopFrame(t, F, [4.12, 4.45, 4.8], [[0.28, 0.44], [1.7, 0.12], [4.0, 0.14], [F.len - 0.24, 0.4]], {pier: C.cream, fascia: C.cream, cornice: C.cream}, {proj: 0.35});
    leaded(t, F, 0.6, 1.6, 3.05, 4.05, 2);  leaded(t, F, 4.1, 5.2, 3.05, 4.05, 2);
    heads(t, F, b6, 1.05, r6, C.b6); heads(t, F, [a6 + 0.05], 1.15, [pair(5.2, 7.3), pair(8.1, 9.8)], C.b6);
    bellGable(t, F.f, gable(F.len, a6, 1.2, 10.7, 13.6, 14.2, 0.42, 1.38, 15.35), {brick: C.b6, stone: C.white, frame: C.frame, feet: {kind: 'scroll', r: 0.28}, band: 0.11, crest: {kind: 'palmette', h: 0.45}});
    faceWindow(t, F, a6, 10.85, 0.95, 1.2, 0.05, {frame: C.frame, dark: C.dark}); crest(t, F.f, a6, 14.62, 0.55, 'palmette', C.white, 0.16); drawHoistBeam(t, F, a6, 13.75, {c: C.hard, reach: 1.5, out: 0.05});
  });

  // ---- 4: white blocks and the gabled loft
  const H4 = q.house(rings[0], 40.5, 46.33), b4 = [1.25, 3.0, 4.68], r4 = [pair(3.72, 5.75), pair(6.65, 8.5), pair(9.5, 11.25)], m4 = 2.98;
  const f4 = front('w204', H4.L, [[3.55, C.white], [99, C.b4]], [...cells(b4, 1.0, r4, SASHD(1, 2)), at(0.62, 0.72, [0.1, 2.55], DOOR(2.1)), shop(1.15, 5.45, 0.12, 2.65, [2.73, 3.32])], (t, F) => {
    shopFrame(t, F, [2.7, 3.35, 3.53], [[0.12, 0.2], [1.06, 0.12], [F.len - 0.16, 0.28]], {pier: C.white, fascia: C.white, cornice: C.hard}, {proj: 0.25});
    // white blocks beside the windows and at the ends of the front
    for (const y of [4.1, 4.75, 5.35, 6.75, 7.6, 8.3, 9.6, 10.4, 11.05]) for (const [x0, x1] of [[0.02, 0.26], [1.83, 2.42], [3.58, 4.1], [F.len - 0.24, F.len - 0.02]]) longBand(t, F, x0, x1, y, y + 0.15, 0.05, C.white);
    for (const s of b4) for (const [i, [y0, y1]] of r4.entries()) { slab(t, F.f, s, y0 - 0.1, 1.15, 0.1, 0.11, C.hard, 0); if (i < 2) { archBand(t, F, s, y1 + 0.12, 1.15, 0.26, C.b4, 0.22, 0.07); slab(t, F.f, s, y1 + 0.32, 0.2, 0.34, 0.12, C.white, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.62, y1 - 0.02, 0.2, 0.24, 0.1, C.white, 0); } else for (const k of [-0.5, -0.25, 0, 0.25, 0.5]) slab(t, F.f, s + k * 1.05, y1 + 0.1, 0.14, 0.42, 0.08, C.white, 0); }
    for (const [x0, x1] of [[0, m4 - 0.95], [m4 + 0.95, F.len]]) entablature(t, F, [11.95, 12.45, 13.0], C.white, {proj: 0.45, t0: x0, t1: x1}); for (const s of [0.14, F.len - 0.14]) { slab(t, F.f, s, 11.7, 0.26, 1.3, 0.5, C.white, 0); urn(t, F, s, 13.0, 0.7, 0.13, C.white, 0.2); }
    // the gabled loft: brick with white blocks, a round head between two pinnacles
    slab(t, F.f, m4, 11.9, 1.88, 2.9, 0.16, C.b4, -0.02); slab(t, F.f, m4, 13.0, 1.88, 1.8, 1.8, C.b4, -1.8); faceWindow(t, F, m4, 12.3, 0.95, 0.75, 0.14, {frame: C.frame, dark: C.dark});
    archBand(t, F, m4, 11.55, 1.1, 0.24, C.b4, 0.2, 0.08); for (const y of [12.2, 12.9, 13.6, 14.3]) for (const sg of [-1, 1]) slab(t, F.f, m4 + sg * 0.78, y, 0.32, 0.16, 0.18, C.white, 0);
    slab(t, F.f, m4, 14.8, 1.98, 0.16, 0.45, C.white, -0.2); poly(t, F.f, m4, 14.96, Array.from({length: 9}, (_, k): [number, number] => [0.58 * Math.cos(k * Math.PI / 8), 0.78 * Math.sin(k * Math.PI / 8)]), 0.3, C.white, -0.15); for (const sg of [-1, 1]) slab(t, F.f, m4 + sg * 0.82, 14.96, 0.24, 0.42, 0.3, C.white, -0.15);
    drawHoistBeam(t, F, m4, 14.1, {c: C.hard, reach: 1.4, out: 0.14});
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 11, eaves: 13.0, ridge: 14.7, run: 4, rear: 10}, 1: {depth: 11, eaves: 10.65, ridge: 13.6, across: true, acrossOnFront: true, rear: 8.5}, 2: {depth: 11, eaves: 9.7, ridge: 12.2, run: 5, rear: 8},
    3: {depth: 11.5, eaves: 11.5, ridge: 14.2, across: true, acrossOnFront: true, rear: 9}, 4: {depth: 8, eaves: 14.0, ridge: 14.8, run: 3, rear: 12}, 5: {depth: 8, eaves: 14.35, ridge: 15.4, run: 4, rear: 12},
  }, {walls: [C.b4, C.b6, C.b8, C.b12, C.b14, C.b18], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.wine, C.sky, C.iron, C.wine, C.iron]}, [f18, f14, f12, f8, f6, f4], [L0]);
}
