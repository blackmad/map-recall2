import type {BuildingTools} from './cultural-builders';
import {letters, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {faceWindow, front, line, windowKinds} from './canal-monument-row-kit';
import type {V2} from './canal-gables';
import {at, doorLeaf, dormer, fan, quayRow, ribbon, shopBay, stoop, surround, wallAnchors, type RowSource} from './quay-row-kit';
import {dormerBars, eaves, hipBoxes, lump, raiseBoxes, type HipBox} from './hip-block-kit';
import {stripedAwningOn} from './striped-awning-kit';
import type {Look} from './amsterdam-1900/pieces';
import {loose, storeys} from './amsterdam-1870-row';
import {win} from './amsterdam-1910-row';
import source from './vijzelgracht-13-19-footprints.json';

/**
 * Vijzelgracht 13-19 (monument row Vijzelgracht, 2026-12-23): 20 m of the east side up to the Nieuwe Looiersstraat, with live shops on
 * the street floor (David's yes of 23 December 2026). Measured on rectified panoramas from the middle of the street
 * (b_20241203_1333_Track15, December 2024, 13.5 m off), the side wall on b_20241203_1333_Track11. From the left:
 *  - 13: yellow brick with white bands, a white bay with a balcony on it, an arched light over that, a white cornice on brackets;
 *  - 15: the pastry shop, orange wood under a dark green board; orange-brown brick, a gable stone, a mansard with a dormer;
 *  - 17: red-brown brick, segment-headed sashes, a high white cornice on brackets under a slate mansard;
 *  - 19: the corner pharmacy: white shop front round the corner, a tiled hipped roof, a high stoop on its long side wall.
 * Rear walls are inferred.
 */
const C = {h13: 'ochre', h15: 'red', h17: 'bronze', h19: 'brick', wood: 'gold', awn: 'sandstone', sign: 'green', stoop: 'greyBrick', tile: 'copper', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), X = [0, 4.7, 9.5, 15.05, 19.95], TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
const SIDE: Look = {wall: C.h19, arch: C.h19, frame: C.frame, sash: C.frame, sill: C.white, iron: C.iron, trim: C.white, roof: C.slate, glass: 'glass'};

export function buildVijzelgracht1319(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [-11.518, -4.825], [-15.718, 14.675]), z: [number, number, number, number] = [0, 0, 0, 0];
  const mansard = (e: number, k: number, r: number): HipBox['levels'] => [{y: e, in: z}, {y: k, in: [1.1, 0, 1.1, 0]}, {y: r, in: [4, 0, 4, 0]}];
  const boxes: HipBox[] = [
    {s: [X[0], X[1]], d: [0, -15], levels: [{y: 14.1, in: z}, {y: 14.3, in: [1.5, 0, 1.5, 0]}]}, {s: [X[1], X[2]], d: [0, -13.8], levels: mansard(9.75, 11.1, 11.7)}, {s: [X[2], X[3]], d: [0, -15.6], levels: mansard(12.1, 13.3, 14.3)}, {s: [X[3], X[4]], d: [0, -15.5], levels: [{y: 12.35, in: z}, {y: 14.4, in: [2.4, 2.4, 2.4, 2.4]}]},
  ];
  const L = (i: number) => line(P(X[i], 0), P(X[i + 1], 0)), S = (t: BuildingTools, F: FR) => (s: number, y: number, w: number, h: number, d: number, c: Col, out = 0) => slab(t, F.f, s, y, w, h, d, c, out);
  const grid = (cols: number[], w: number, ys: V2[], o: Win['o']): Win[] => cols.flatMap(s => ys.map(y => at(s, w, y, o)));
  const trim = (t: BuildingTools, F: FR, wins: Win[], brick: Col) => { for (const w of wins) { surround(t, F, w.s, w.w, w.y, C.white); fan(t, F, w.s, w.y[1] + 0.12, w.w + 0.1, brick, 0.26); } };
  const bracket = (t: BuildingTools, F: FR, q: number, y0: number, y1: number, w = 0.2, d = 0.42) => { slab(t, F.f, q, y0, w, y1 - y0, 0.16, C.white, 0); slab(t, F.f, q, (y0 + y1) / 2, w, (y1 - y0) / 2, d, C.white, 0); lump(t, F, q, y0 + 0.12, w / 2 + 0.02, 0.14, 0.22, C.white); };

  // ---- 13
  const a3 = 2.42, up: Win[] = [at(a3 - 0.86, 0.36, [8.42, 10.1], SASHD(1, 2)), at(a3, 1.06, [8.42, 10.1], SASH(2, 2)), at(a3 + 0.86, 0.36, [8.42, 10.1], SASHD(1, 2))], top: Win[] = [at(1.06, 0.4, [11.36, 12.96], SASHD(1, 2)), at(a3, 0.94, [11.36, 12.9], SASH(2, 2)), at(3.82, 0.4, [11.36, 12.96], SASHD(1, 2))];
  // the clothes shop has its name on the glass
  const f13 = front('s300a', L(0), [[3.62, C.stoop], [99, C.h13]], [...up, ...top, shopBay(1.36, 4.3, [0.16, 2.42]), at(0.78, 0.8, [0.16, 2.4], SASHD(1, 1))], (t, F) => {
    const s = S(t, F); for (const y of [4.66, 5.55, 6.45, 7.35, 8.24, 9.3, 10.26, 11.36, 12.44]) longBand(t, F, 0, F.len, y, y + 0.17, 0.045, C.white);
    for (const [q, w] of [[0.14, 0.26], [1.28, 0.14], [F.len - 0.18, 0.34]]) s(q, 0.03, w, 3.5, 0.1, q < 1 || q > 4 ? C.white : C.stoop); s(2.82, 2.48, 3.0, 0.66, 0.05, C.dark); s(2.82, 2.42, 3.0, 0.08, 0.1, C.stoop); for (const q of [0.76, 2.3, 3.8]) s(q, 2.5, 0.06, 0.6, 0.09, C.stoop); longBand(t, F, 0, F.len, 3.2, 3.62, 0.12, C.stoop); longBand(t, F, 0, F.len, 3.62, 3.86, 0.16, C.white); longBand(t, F, 0, F.len, 3.86, 4.06, 0.36, C.white);
    // the bay with its balcony
    s(a3, 4.1, 2.66, 0.86, 0.42, C.white); s(a3, 4.96, 2.5, 2.1, 0.3, C.white); s(a3, 7.06, 2.7, 0.24, 0.44, C.white); s(a3, 7.3, 2.94, 0.36, 0.58, C.white); for (const g of [-1, 1]) { faceWindow(t, F, a3 + g * 0.88, 4.98, 0.36, 1.9, 0.3, {frame: C.frame, dark: C.dark}); s(a3 + g * 0.88, 6.42, 0.4, 0.07, 0.14, C.white, 0.3); } faceWindow(t, F, a3, 4.98, 1.08, 1.9, 0.3, {frame: C.frame, dark: C.dark}); s(a3, 6.42, 1.1, 0.07, 0.14, C.white, 0.3); for (const g of [-1, 1]) s(a3 + g * 0.86, 4.24, 0.7, 0.56, 0.05, C.hard, 0.42); s(a3, 4.24, 0.8, 0.56, 0.05, C.hard, 0.42);
    for (const g of [-1, 1]) s(a3 + g * 1.4, 7.66, 0.16, 0.72, 0.16, C.white, 0.4); s(a3, 8.26, 2.9, 0.09, 0.14, C.white, 0.42); for (let k = 0; k < 9; k++) { const q = a3 - 1.12 + k * 0.28; s(q, 7.66, 0.05, 0.6, 0.06, C.white, 0.46); lump(t, F, q + 0.14, 7.96, 0.1, 0.13, 0.05, C.white, 0.46); }
    for (const w of up) for (const g of [-1, 1]) s(w.s + g * (w.w / 2 + 0.06), 8.42, 0.12, 1.72, 0.1, C.white); s(a3, 10.12, 2.36, 0.14, 0.14, C.white); s(a3, 9.44, 2.2, 0.07, 0.07, C.white);
    ribbon(t, F, Array.from({length: 9}, (_, k): V2 => [a3 - 1.2 * Math.cos(k * Math.PI / 8), 10.24 + 0.46 * Math.sin(k * Math.PI / 8)]), 0.26, 0.07, C.h15, 0.045); for (const [q, y] of [[-1.24, 10.34], [-0.72, 10.68], [0, 10.84], [0.72, 10.68], [1.24, 10.34]]) lump(t, F, a3 + q, y, 0.13, 0.2, 0.13, C.white, 0, -q * 0.6);
    longBand(t, F, 0, F.len, 11.08, 11.24, 0.16, C.white); for (const w of top) { for (const g of [-1, 1]) for (const y of [11.4, 12.1, 12.8]) s(w.s + g * (w.w / 2 + 0.08), y, 0.16, 0.2, 0.06, C.white); s(w.s, w.y[1], w.w + 0.3, 0.12, 0.07, C.white); } s(a3, 11.3, 1.06, 0.06, 0.24, C.white); s(a3, 11.86, 1.06, 0.06, 0.24, C.white); for (let k = 0; k < 7; k++) s(a3 - 0.48 + k * 0.16, 11.36, 0.06, 0.5, 0.06, C.white, 0.18);
    longBand(t, F, 0, F.len, 13.18, 13.28, 0.12, C.white); for (const q of [0.14, 0.36, 1.0, 1.55, 2.42, 3.3, 3.86, 4.34, 4.56]) bracket(t, F, q, 13.3, 13.98, q < 0.5 || q > 4.2 ? 0.14 : 0.18, 0.4); longBand(t, F, 0, F.len, 13.98, 14.14, 0.5, C.white); longBand(t, F, 0, F.len, 14.14, 14.32, 0.62, C.white);
  });

  // ---- 15
  const w15 = grid([1.42, 3.4], 1.08, [[3.98, 5.72], [6.46, 8.24]], SASHD(1, 2));
  const f15 = front('s300b', L(1), [[3.5, C.wood], [99, C.h15]], [...w15, shopBay(0.4, 2.5, [0.4, 2.24], [2.98, 3.3], 0.18), at(3.5, 1.0, [0.12, 2.2], DOORD()), at(2.68, 0.2, [0.5, 2.2], SASHD(1, 1))], (t, F) => {
    const s = S(t, F); for (const w of w15) { surround(t, F, w.s, w.w, w.y, C.white); const y = w.y[1]; for (const [q, r] of [[-0.62, -0.25], [0, 0], [0.62, 0.25]]) poly(t, F.f, w.s + q, y + 0.12, [[-0.1, 0], [0.1, 0], [0.13 + r * 0.2, 0.3], [-0.13 + r * 0.2, 0.3]], 0.07, C.white, 0); fan(t, F, w.s, y + 0.12, 1.2, C.h15, 0.26); }
    for (const y of [5.9, 8.45]) for (const q of [0.3, 2.4, 4.5]) { s(q, y - 0.16, 0.05, 0.36, 0.06, C.iron); lump(t, F, q, y, 0.13, 0.05, 0.05, C.iron); }
    // the gable stone
    poly(t, F.f, 2.4, 4.24, [[-0.42, 0], [0.42, 0], [0.44, 0.44], [0.24, 0.72], [0, 0.84], [-0.24, 0.72], [-0.44, 0.44]], 0.09, C.white, 0); lump(t, F, 2.36, 4.56, 0.2, 0.13, 0.05, C.awn, 0.09); lump(t, F, 2.56, 4.7, 0.09, 0.1, 0.06, C.awn, 0.09); for (const g of [-0.1, 0.08]) s(2.36 + g, 4.34, 0.05, 0.14, 0.05, C.awn, 0.09);
    // the pastry shop's wood
    longBand(t, F, 0, F.len, 0.03, 0.44, 0.09, C.wood); for (const [q, w] of [[0.16, 0.3], [2.84, 0.14], [4.2, 0.32], [4.62, 0.14]]) s(q, 0.03, w, 2.86, 0.13, C.wood); longBand(t, F, 0, F.len, 2.22, 2.34, 0.14, C.wood); longBand(t, F, 0.3, 4.4, 2.34, 2.82, 0.05, C.dark); for (let k = 0; k < 13; k++) s(0.44 + k * 0.32, 2.36, 0.05, 0.46, 0.09, C.wood); s(2.35, 2.56, 4.1, 0.05, 0.09, C.wood); longBand(t, F, 0, F.len, 2.82, 2.94, 0.16, C.wood);
    longBand(t, F, 0.04, F.len - 0.04, 2.94, 3.34, 0.18, C.sign); longBand(t, F, 0, F.len, 3.34, 3.44, 0.3, C.wood); longBand(t, F, 0, F.len, 3.44, 3.58, 0.4, C.white); doorLeaf(t, F, at(3.5, 1.0, [0.12, 2.2], DOORD()), C.wood);
    // the hanging sign: a gilt pretzel on an iron arm
    s(4.6, 4.95, 0.05, 0.6, 0.06, C.iron); s(4.6, 5.2, 0.05, 0.05, 0.85, C.iron); poly(t, F.f, 4.6, 4.6, Array.from({length: 10}, (_, k): V2 => [0.24 * Math.cos(k * Math.PI / 5), 0.22 * Math.sin(k * Math.PI / 5)]), 0.08, C.wood, 0.55, [Array.from({length: 8}, (_, k): V2 => [0.12 * Math.cos(k * Math.PI / 4), 0.1 * Math.sin(k * Math.PI / 4)])]); s(4.6, 4.8, 0.04, 0.42, 0.04, C.iron, 0.57);
    longBand(t, F, 0, F.len, 8.94, 9.06, 0.14, C.white); longBand(t, F, 0, F.len, 9.06, 9.52, 0.07, C.white); for (const q of [0.3, 2.42, 4.54]) bracket(t, F, q, 8.78, 9.54, 0.24, 0.42); longBand(t, F, 0, F.len, 9.54, 9.66, 0.46, C.white); longBand(t, F, 0, F.len, 9.66, 9.84, 0.58, C.white);
    dormer(t, F, 2.62, 9.8, 1.42, 1.3, TRIM, {out: 0, deep: 2.2}); dormerBars(t, F, 2.62, 9.8, 1.42, 1.3, 0, 2, 1, C.white); for (const g of [-1, 1]) { lump(t, F, 2.62 + g * 0.88, 10.06, 0.26, 0.24, 0.16, C.white, -0.2); lump(t, F, 2.62 + g * 0.78, 10.6, 0.12, 0.42, 0.16, C.white, -0.2); } drawHoistBeam(t, F, 2.62, 11.3, {c: C.white, reach: 0.9, out: 0.06});
    for (const q of [0.13, F.len - 0.13]) s(q, 9.8, 0.24, 1.55, 1.6, C.h15, -1.75);
  });

  // ---- 17
  const w17: Win[] = [1.0, 2.78, 4.56].flatMap(q => ([[4.86, 7.06], [8.36, 10.6]] as V2[]).map(y => at(q, 1.2, y, SASHD(1, 2), {head: {spring: y[1] - 0.14, segmental: true}} as Partial<Win>)));
  const f17 = front('s300c', L(2), [[3.9, C.h17], [99, C.h17]], [...w17, shopBay(0.4, 5.1, [0.4, 2.7], [3.94, 4.2])], (t, F) => {
    const s = S(t, F); for (const w of w17) { for (const g of [-1, 1]) s(w.s + g * 0.65, w.y[0], 0.1, w.y[1] - w.y[0] - 0.1, 0.05, C.white); ribbon(t, F, Array.from({length: 7}, (_, k): V2 => [w.s - 0.68 + k * 0.227, w.y[1] - 0.1 + 0.18 * Math.sin(k * Math.PI / 6)]), 0.1, 0.05, C.white, 0); ribbon(t, F, Array.from({length: 7}, (_, k): V2 => [w.s - 0.74 + k * 0.247, w.y[1] + 0.14 + 0.18 * Math.sin(k * Math.PI / 6)]), 0.26, 0.05, C.h15, 0); s(w.s, w.y[0] - 0.12, 1.5, 0.12, 0.14, C.hard); s(w.s, w.y[0] - 0.42, 1.24, 0.28, 0.06, C.white); }
    for (const y of [4.76, 8.26]) longBand(t, F, 0, F.len, y, y + 0.09, 0.07, C.hard); longBand(t, F, 0, F.len, 3.86, 4.24, 0.1, C.dark); longBand(t, F, 0, F.len, 4.24, 4.34, 0.22, C.dark); for (const [q, w] of [[0.18, 0.32], [2.75, 0.14], [F.len - 0.2, 0.34]]) s(q, 0.03, w, 3.8, 0.1, C.wood); s(2.75, 0.03, 4.9, 0.36, 0.08, C.wood);
    stripedAwningOn(t, F.f, {head: [[0.05, 0.14], [F.len - 0.35, 0.14]], yHead: 3.84, drop: 1.4, proj: 1.7, stripe: 0.5, valance: 0.24, scallop: 0, cheeks: true, colours: [C.awn, C.awn]});
    longBand(t, F, 0, F.len, 10.98, 11.1, 0.12, C.white); for (const q of [1.0, 2.78, 4.56]) s(q, 11.2, 1.3, 0.36, 0.08, C.white); longBand(t, F, 0, F.len, 11.66, 11.8, 0.16, C.white); for (const q of [0.24, 1.88, 3.67, F.len - 0.24]) bracket(t, F, q, 10.98, 11.82, 0.24, 0.44); longBand(t, F, 0, F.len, 11.82, 12.0, 0.48, C.white); longBand(t, F, 0, F.len, 12.0, 12.22, 0.62, C.white);
    dormer(t, F, 2.72, 12.18, 1.2, 1.5, TRIM, {out: 0, deep: 2.4}); dormerBars(t, F, 2.72, 12.18, 1.2, 1.5, 0, 1, 2, C.white); for (const g of [-1, 1]) lump(t, F, 2.72 + g * 0.74, 12.5, 0.2, 0.3, 0.16, C.white, -0.2); drawHoistBeam(t, F, 2.72, 13.9, {c: C.white, reach: 1.0, out: 0.06});
  });

  // ---- 19 and its long side wall
  const w19 = grid([1.42, 3.54], 1.3, [[3.68, 5.62], [6.68, 8.66], [9.68, 11.04]], SASHD(2, 2));
  const pharmacy = (t: BuildingTools, F: FR, x0: number, x1: number) => { const m = (x0 + x1) / 2, w = x1 - x0; for (const [y, h, d] of [[2.44, 0.12, 0.12], [2.56, 0.18, 0.08], [2.74, 0.1, 0.24], [2.84, 0.16, 0.4]]) slab(t, F.f, m, y, w + (d > 0.2 ? d * 0.6 : 0), h, d, C.white, 0); };
  // APOTHEEK stands on the glass, not on the cornice
  const f19 = front('s300d', L(3), [[99, C.h19]], [...w19, shopBay(0.58, 3.24, [0.4, 2.3]), at(4.12, 0.74, [0.1, 2.02], DOORD())], (t, F) => {
    const s = S(t, F); trim(t, F, w19, C.h19); pharmacy(t, F, 0, F.len); for (const [q, w] of [[0.28, 0.52], [3.48, 0.42], [F.len - 0.18, 0.36]]) s(q, 0.03, w, 2.44, 0.1, C.white); s(1.9, 0.03, 2.8, 0.34, 0.08, C.white); s(4.12, 2.06, 0.8, 0.3, 0.05, C.dark); doorLeaf(t, F, at(4.12, 0.74, [0.1, 2.02], DOORD()), C.sign);
    eaves(t, F, 11.5, 12.42, 0.5, C.white, 0.3); s(4.5, 3.24, 0.6, 0.2, 0.05, C.iron);
    dormer(t, F, 2.56, 12.36, 1.16, 1.2, TRIM, {out: 0, deep: 2.6}); dormerBars(t, F, 2.56, 12.36, 1.16, 1.2, 0, 2, 2, C.white); for (const g of [-1, 1]) lump(t, F, 2.56 + g * 0.72, 12.56, 0.18, 0.26, 0.16, C.white, -0.2);
  });
  const ys: V2[] = [[3.68, 5.62], [6.72, 8.66], [9.7, 11.0]], wS = [...grid([4.16, 6.12, 10.5, 12.42, 14.4], 1.28, ys, SASHD(2, 2)), ...grid([4.16, 12.42], 1.28, [[0.72, 2.6]], SASHD(2, 2)), ...grid([8.1], 0.62, [[7.66, 8.42], [10.14, 10.86]], SASHD(1, 1))], dS = at(8.05, 0.9, [2.32, 5.66], DOORD(2.0)), d2 = at(14.35, 1.0, [0.1, 2.4], DOORD(1.95));
  const side = front('s30a', line(P(X[4], 0), P(X[4], -15.5)), [[99, C.h19]], [...wS, dS, d2, at(1.02, 1.4, [0.72, 2.3], SASHD(1, 1))], (t, F) => {
    const s = S(t, F); trim(t, F, wS, C.h19); pharmacy(t, F, 0, 2.2); s(1.02, 0.03, 2.0, 0.66, 0.08, C.white); for (const q of [0.14, 1.94]) s(q, 0.03, 0.36, 2.42, 0.1, C.white); eaves(t, F, 11.5, 12.42, 0.5, C.white, 0.3); wallAnchors(t, F, [[2.6, 1.9], [9.5, 6.4], [13.4, 6.4]], C.iron, 0.5); s(9.55, 0.4, 0.1, 10.9, 0.1, C.hard);
    for (const d of [dS, d2]) { doorLeaf(t, F, d, C.sign); for (const g of [-1, 1]) s(d.s + g * (d.w / 2 + 0.06), d.y[0], 0.12, d.y[1] - d.y[0], 0.06, C.white); s(d.s, d.y[1], d.w + 0.24, 0.13, 0.07, C.white); } for (const g of [-1, 1]) for (const e of [-1, 1]) s(8.05 + g * 0.2, 5.0 + e * 0.28, 0.04, 0.5, 0.05, C.white, -0.1);
    stoop(t, F, 8.9, 2.24, 3.8, -1, {stone: C.stoop, rail: C.iron}, 1.3); s(8.9, 2.24, 3.9, 0.1, 1.38, C.hard); s(9.0, 0.08, 1.7, 2.0, 0.06, C.white, 1.3); for (const g of [-1, 1]) s(9.0 + g * 0.38, 0.12, 0.66, 1.82, 0.05, C.sign, 1.36);
  });
  const N0 = L(0).N;
  raiseBoxes(b, raw, hipBoxes(P, boxes), [f13, f15, f17, f19, side], {wall: C.h13, roof: C.slate, ledge: C.white, frame: C.frame, walls: [C.h13, C.h15, C.h17, C.h19], roofs: [C.slate, C.slate, C.slate, C.tile]}, w => w.n[0] * N0[0] + w.n[1] * N0[1] > -0.9);
  const [sx, sz] = [10.65 / Math.hypot(10.65, 2.39), 2.39 / Math.hypot(10.65, 2.39)];
  letters(b, {origin: [-0.34, 17.43], tangent: [sx, sz], n: [-sz, sx]}, 'JAMES PLACE', 5.45, 3.62, 0.06, 0.085, 0.02, C.dark);
  // the house belongs to no. 13 but looks out on the Noorderstraat: brown brick, a painted board over the ground floor, broad white windows
  loose(b, 'Noorderstraat', [[[-0.34, 17.43], [10.31, 19.82]]], [
    {k: SIDE, S: storeys([4.7, 7.9, 11.0], [6.6, 9.8, 12.6]), e: 13.5, slope: {eaves: 13.5, roof: 14.8, lean: 1.2}, foot: 4.4, heads: ['flat', 'flat', 'flat'], gutter: 'coping', deep: 11, bays: [{t: 0.95, w: 1.1}, {t: 2.75, w: 1.3}, {t: 5.45, w: 3.2}, {t: 8.15, w: 1.3}, {t: 9.95, w: 1.1}],
      more: (p, W) => { p.box(0.1, W - 0.1, 3.5, 4.3, 0, 0.06, C.white); for (const [t0, t1] of [[0, 4.05], [5.4, 9.3], [10.3, W]]) for (const y of [0.35, 1.0]) p.box(t0, t1, y, y + 0.28, 0, 0.03, C.hard); p.box(-0.05, W + 0.05, 13.1, 13.5, 0, 0.35, C.white); },
      g: {windows: [win(0.95, 1.1, 1.35, 3.1), win(2.75, 1.2, 1.35, 3.1), win(6.6, 1.2, 1.35, 3.1), win(8.25, 1.2, 1.35, 3.1)], doors: [{t0: 4.15, t1: 5.3, leaf: C.wood}, {t0: 9.4, t1: 10.2, leaf: C.hard}]}, doorTop: 3.0},
  ]);
}
