import type {BuildingTools} from './cultural-builders';
import {disc, letters, poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {front, line, windowKinds} from './canal-monument-row-kit';
import {bellGable, gableFace, type V2} from './canal-gables';
import {at, doorLeaf, dormer, entablature, fan, lightRow, quayRow, ribbon, shopBay, stoop, surround, wallAnchors, type RowSource} from './quay-row-kit';
import {behindGable, dormerBars, eaves, hipBoxes, lump, raiseBoxes, type HipBox} from './hip-block-kit';
import {stripedAwningOn} from './striped-awning-kit';
import source from './vijzelgracht-37-49-footprints.json';

/**
 * Vijzelgracht 37-49 (monument row Vijzelgracht, 2026-12-23): seven narrow houses on the east side between the Fokke Simonszstraat and the
 * next street, 31 m, with live shops on the street floor (David's yes of 23 December 2026). Measured on rectified panoramas from the
 * middle of the street (b_20241203_1333_Track15, December 2024, 13.5 m off), the side walls on Track14 and recording_2025-07-14. From the left:
 *  - 37: dark brown brick, a carved and painted stone, white shop floor; on its side wall the old painted advertisements, letter for letter;
 *  - 39: a neck gable with white scrolls over an antique shop; 41-43: a pair under one white cornice, a dormer each;
 *  - 45: tall sashes under a tiled roof, the hairdresser's black board; 47: a black bell gable with shutters, a shop front of tall lights;
 *  - 49: a step gable in yellow brick with white bands and a round stone, its side wall in cream plaster.
 * Rear walls are inferred.
 */
const C = {h37: 'bronze', h39: 'red', h41: 'brick', h45: 'pink', h47: 'greyBrick', h49: 'sandstone', cream: 'ochre', gilt: 'gold', shop: 'green', red: 'blue', tile: 'copper', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), X = [0, 5.1, 9.45, 13.83, 18.1, 22.5, 26.8, 31.23], TRIM = {trim: C.white, frame: C.frame, dark: C.dark};

export function buildVijzelgracht3749(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [-4.636, -1.753], [-11.336, 28.747]), z: [number, number, number, number] = [0, 0, 0, 0];
  const mansard = (e: number): HipBox['levels'] => [{y: e, in: z}, {y: e + 1.05, in: [0.9, 0, 0.9, 0]}, {y: e + 1.3, in: [3, 0, 3, 0]}];
  const boxes: HipBox[] = [
    {s: [X[0], X[1]], d: [0, -10.3], levels: [{y: 10.1, in: z}, {y: 12.4, in: [2.5, 0, 2.5, 2.5]}]}, {s: [X[1], X[2]], d: [0, -10.3], levels: behindGable(8.3, 10.6, X[2] - X[1])}, {s: [X[2], X[3]], d: [0, -10.4], levels: mansard(10.85)}, {s: [X[3], X[4]], d: [0, -10.4], levels: mansard(10.85)},
    {s: [X[4], X[5]], d: [0, -10.4], levels: [{y: 13.3, in: z}, {y: 14.35, in: [0.9, 0.9, 0.9, 0.9]}]}, {s: [X[5], X[6]], d: [0, -8.4], levels: behindGable(8.0, 11.2, X[6] - X[5])}, {s: [X[6], X[7]], d: [0, -8.3], levels: behindGable(8.62, 11.6, X[7] - X[6])},
  ];
  const L = (i: number) => line(P(X[i], 0), P(X[i + 1], 0)), S = (t: BuildingTools, F: FR) => (s: number, y: number, w: number, h: number, d: number, c: Col, out = 0) => slab(t, F.f, s, y, w, h, d, c, out);
  const grid = (cols: V2[], ys: V2[], o: (w: number) => Win['o']): Win[] => cols.flatMap(([s, w]) => ys.map(y => at(s, w, y, o(w))));
  const trim = (t: BuildingTools, F: FR, wins: Win[], brick: Col, key = false) => { for (const w of wins) { surround(t, F, w.s, w.w, w.y, C.white); fan(t, F, w.s, w.y[1] + 0.12, w.w + 0.1, brick, 0.26); if (key) poly(t, F.f, w.s, w.y[1] + 0.12, [[-0.09, 0], [0.09, 0], [0.13, 0.4], [-0.13, 0.4]], 0.11, C.white, 0); } };
  const cross = (t: BuildingTools, F: FR, q: number, y: number) => { slab(t, F.f, q, y - 0.16, 0.05, 0.34, 0.06, C.iron, 0); lump(t, F, q, y, 0.1, 0.045, 0.05, C.iron); };
  const awning = (t: BuildingTools, F: FR, s0: number, s1: number, y: number, drop: number, proj: number, c: Col) => stripedAwningOn(t, F.f, {head: [[s0, 0.14], [s1, 0.14]], yHead: y, drop, proj, stripe: 0.5, valance: 0.14, scallop: 0, cheeks: true, colours: [c, c]});

  // ---- 37 and its side wall with the painted advertisements
  const w37 = grid([[0.98, 0.7], [2.5, 1.34], [4.2, 0.7]], [[4.04, 5.3], [6.3, 7.84], [8.56, 10.02]], w => SASHD(w > 1 ? 2 : 1, 2));
  const f37 = front('s300a', L(0), [[3.86, C.white], [99, C.h37]], [...w37, at(0.96, 0.86, [0.5, 2.7], SASHD(1, 2)), shopBay(2.0, 4.6, [0.98, 2.5], [2.9, 3.24])], (t, F) => {
    const s = S(t, F); trim(t, F, w37, C.h39); s(2.5, 5.52, 1.5, 0.52, 0.09, C.white); poly(t, F.f, 2.5, 6.04, [[-0.75, 0], [0.75, 0], [0, 0.14]], 0.09, C.white, 0); for (const [q, w] of [[-0.42, 0.16], [-0.1, 0.12], [0.2, 0.17], [0.5, 0.1]] as V2[]) lump(t, F, 2.5 + q, 5.78, w, 0.13, 0.05, C.red, 0.09);
    longBand(t, F, 0, F.len, 3.74, 3.86, 0.2, C.white); longBand(t, F, 0, F.len, 3.86, 3.98, 0.3, C.hard); s(3.3, 0.84, 2.8, 0.12, 0.14, C.hard); s(3.3, 0.36, 1.4, 0.08, 0.36, C.iron); for (const q of [1.9, 4.7]) s(q, 0.96, 0.1, 1.6, 0.07, C.white);
    // the front stands above the roof as a screen
    s(F.len / 2, 10.08, F.len - 0.02, 0.32, 0.4, C.h37, -0.39); entablature(t, F, [10.32, 10.98, 11.38], C.white, {proj: 0.46}); s(F.len / 2, 10.36, F.len - 0.04, 0.96, 0.36, C.white, -0.38); s(4.98, 4.0, 0.08, 6.3, 0.1, C.hard);
    dormer(t, F, 2.5, 11.36, 1.1, 1.12, TRIM, {out: -0.02, deep: 2.6}); drawHoistBeam(t, F, 2.5, 12.55, {c: C.white, reach: 0.9, out: 0.06});
  });
  const wS = grid([[1.75, 1.2], [3.66, 1.2]], [[4.25, 5.7], [7.1, 8.16]], () => SASHD(2, 2)), dS = at(5.7, 0.76, [2.86, 5.24], DOORD(2.0));
  const side37 = front('n30a', line(P(0, -10.3), P(0, 0)), [[99, C.h37]], [...wS, dS, at(6.2, 0.44, [6.9, 7.5], SASHD(1, 1)), at(4.6, 0.96, [0.1, 2.16], DOORD()), at(9.5, 0.8, [0.9, 2.5], SASHD(1, 1))], (t, F) => {
    const s = S(t, F); trim(t, F, wS, C.h39); surround(t, F, 6.2, 0.44, [6.9, 7.5], C.white); eaves(t, F, 9.4, 10.08, 0.45, C.white); s(4.5, 3.0, 0.09, 6.3, 0.1, C.hard); for (const y of [8.8, 6.2]) s(0.34, y, 0.05, 0.55, 0.06, C.iron);
    for (const d of [dS, at(4.6, 0.96, [0.1, 2.16], DOORD())]) { doorLeaf(t, F, d, C.shop); for (const g of [-1, 1]) s(d.s + g * (d.w / 2 + 0.05), d.y[0], 0.1, d.y[1] - d.y[0], 0.06, C.white); s(d.s, d.y[1], d.w + 0.2, 0.1, 0.07, C.white); }
    // the white board and the bare letters under it
    s(8.32, 5.42, 3.36, 3.7, 0.045, C.white); const T = (x: string, y: number, w: number, c: Col, out = 0.05, h = 1.15) => { const px = w / ([...x].length * 6 - 1); letters(t, F.f, x, 8.32, y, out, px, 0.02, c, px * h); };
    T("HEINEKEN'S", 8.5, 2.6, C.red, 0.05, 1.3); T('GLAZENWASSCHERIJ', 7.95, 3.15, C.iron, 0.05, 1.7); T('STOOM JALOEZIEEN', 7.36, 3.15, C.red, 0.05, 1.6); T('& ROLLUIKENFABRIEK', 6.78, 3.15, C.iron, 0.05, 1.7); T('VAN DER HELSTSTRAAT No.1', 6.2, 3.2, C.iron, 0.05, 1.9); T('EENIG ADRES', 5.62, 2.5, C.red, 0.05, 1.1);
    T('BREUKBANDEN', 4.72, 3.3, C.white, 0.01, 1.3); T('ZIEKENVERPLARTIKELEN', 4.2, 3.3, C.white, 0.01, 1.4); T('AARDAPPELHANDEL', 3.72, 2.6, C.white, 0.01, 1.2); T('N.J. BIJL', 3.3, 1.4, C.white, 0.01, 1.1);
    stoop(t, F, 5.55, 2.76, 2.9, 1, {stone: C.h37, rail: C.iron}, 1.25); s(5.55, 2.76, 3.0, 0.1, 1.34, C.hard); s(4.7, 0.08, 0.96, 2.0, 0.05, C.shop, 1.25); for (const g of [-1, 1]) s(4.7 + g * 0.53, 0.05, 0.1, 2.12, 0.07, C.white, 1.25); s(4.7, 2.12, 1.16, 0.1, 0.07, C.white, 1.25); s(1.6, 1.5, 1.4, 1.5, 0.05, C.hard);
  });

  // ---- 39
  const w39 = [...grid([[1.2, 1.12], [3.2, 1.12]], [[6.4, 7.86]], () => SASHD(5, 3)), ...grid([[0.76, 0.6], [2.2, 1.18], [3.64, 0.6]], [[4.16, 5.62]], w => SASHD(w > 1 ? 4 : 2, 3))];
  const f39 = front('s300b', L(1), [[3.9, C.shop], [99, C.h39]], [...w39, shopBay(2.24, 4.1, [0.45, 3.0], [3.42, 3.76], 0.3), at(0.72, 0.6, [0.1, 3.1], DOORD(2.3)), at(1.72, 0.76, [0.1, 3.1], DOORD(2.3))], (t, F) => {
    const s = S(t, F); trim(t, F, w39, C.h41); wallAnchors(t, F, [[0.34, 5.8], [1.36, 5.8], [3.06, 5.8], [4.06, 5.8]], C.iron, 0.42); for (const q of [0.14, 2.16, F.len - 0.16]) s(q, 0.03, 0.16, 3.2, 0.09, C.shop); s(3.16, 0.03, 1.9, 0.4, 0.08, C.shop); longBand(t, F, 0, F.len, 3.88, 4.0, 0.2, C.hard); s(F.len / 2, 3.24, 4.2, 0.62, 0.26, C.red); for (const q of [0.12, 4.22]) s(q, 2.4, 0.12, 0.9, 0.2, C.red); letters(t, F.f, 'ANTIEK', 2.16, 3.4, 0.27, 0.054, 0.02, C.gilt);
    bellGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: 2.14, neckHalf: 1.0, shoulderY: 8.55, clawTopY: 9.7, corniceY: 10.7, corniceH: 0.18, corniceHalf: 1.18, apexY: 11.52, thick: 0.45, crown: 'segment'}, {brick: C.h39, stone: C.white, frame: C.frame, footY: 8.3, feet: {kind: 'scroll', r: 0.22}, band: 0.14, lights: [{s: 2.14, w: 0.66, y: [8.6, 9.6], cols: 1, rows: 1, frame: C.dark, depth: 0.08, ring: {w: 0.09, c: C.white}}]}); drawHoistBeam(t, F, 2.18, 10.2, {c: C.white, reach: 0.9, out: 0.06});
  });

  // ---- 41 and 43: one design
  const YP: V2[] = [[4.16, 6.12], [7.16, 9.2]], twin = (i: number, q: V2, bars: boolean, more: Win[], extra: (t: BuildingTools, F: FR) => void, ax: number) => { const w = grid([[q[0], 1.26], [q[1], 1.26]], YP, () => SASH(1, 1)); return front(i === 2 ? 's300c' : 's300d', L(i), [[3.92, C.white], [99, C.h41]], [...w, ...more], (t, F) => {
    const s = S(t, F); trim(t, F, w, C.h45, true); for (const v of w) { const m = v.y[0] + (v.y[1] - v.y[0]) * 0.63; s(v.s, m, 1.26, 0.09, 0.08, C.white, -0.11); if (bars) s(v.s, v.y[0], 0.1, m - v.y[0], 0.08, C.white, -0.11); } for (const y of [6.44, 9.52]) for (const c of [0.24, (q[0] + q[1]) / 2, F.len - 0.24]) cross(t, F, c, y); extra(t, F);
    entablature(t, F, [9.92, 10.5, 10.95], C.white, {proj: 0.5}); dormer(t, F, ax, 10.88, 1.5, 1.15, TRIM, {out: 0, deep: 2.2, lights: 2}); drawHoistBeam(t, F, ax + 0.2, 12.35, {c: C.iron, reach: 0.9, out: 0.06}); }); };
  const f41 = twin(2, [1.24, 3.02], false, [shopBay(2.1, 4.06, [0.5, 2.9], [3.36, 3.66], 0.2), at(1.0, 1.5, [0.2, 2.6], SASHD(2, 1))], (t, F) => { const s = S(t, F); longBand(t, F, 0, F.len, 3.28, 3.72, 0.16, C.shop); longBand(t, F, 0, F.len, 3.72, 3.94, 0.28, C.white); for (const q of [0.1, 1.94, F.len - 0.12]) s(q, 0.03, 0.18, 3.3, 0.1, C.shop); lightRow(t, F, 0.24, 1.8, 2.68, 3.22, 2, {frame: C.white, light: C.hard}, 0.02); s(3.08, 2.98, 1.96, 0.26, 0.07, C.h45); s(3.08, 0.03, 2.0, 0.45, 0.08, C.h45); }, 2.2);
  const f43 = twin(3, [1.02, 2.84], true, [at(1.34, 0.6, [0.12, 2.3], SASHD(3, 4)), shopBay(2.3, 3.76, [0.86, 2.78], [3.0, 3.26])], (t, F) => { const s = S(t, F); longBand(t, F, 0, F.len, 3.7, 3.94, 0.26, C.white); awning(t, F, 0.1, F.len - 0.1, 3.66, 0.2, 0.34, C.red); for (const q of [0.1, F.len - 0.12]) s(q, 2.0, 0.14, 1.3, 0.16, C.red); s(0.5, 2.42, 0.42, 0.36, 0.05, C.hard); for (const g of [-1, 1]) s(1.34 + g * 0.38, 0.05, 0.14, 2.6, 0.08, C.white); s(1.34, 2.34, 0.9, 0.36, 0.07, C.white); s(3.03, 0.7, 1.66, 0.14, 0.14, C.hard); for (const q of [2.24, 3.82]) s(q, 0.84, 0.1, 2.0, 0.07, C.white); }, 1.92);

  // ---- 45
  const w45 = grid([[1.24, 1.22], [3.12, 1.22]], [[4.0, 5.94], [6.96, 8.92], [9.74, 11.66]], () => SASHD(1, 2));
  const f45 = front('s300e', L(4), [[3.78, C.white], [99, C.h45]], [...w45, shopBay(0.3, 2.3, [0.68, 2.36], [3.24, 3.58], 0.2), at(2.86, 0.62, [0.12, 2.36], DOORD()), at(3.74, 0.66, [0.12, 2.36], DOORD())], (t, F) => {
    const s = S(t, F); trim(t, F, w45, C.h41); s(F.len / 2, 3.14, F.len - 0.1, 0.56, 0.17, C.shop); for (const y of [3.14, 3.66]) s(F.len / 2, y, F.len - 0.06, 0.05, 0.2, C.gilt); longBand(t, F, 0, F.len, 3.72, 3.86, 0.28, C.hard); lightRow(t, F, 0.3, 2.34, 2.5, 3.04, 4, {frame: C.white, light: C.dark}, 0.02); lightRow(t, F, 2.52, 4.1, 2.5, 3.04, 2, {frame: C.white, light: C.dark}, 0.02); for (const q of [0.12, 2.42, 3.3, F.len - 0.14]) s(q, 0.03, 0.16, 3.1, 0.08, C.white); s(1.3, 0.03, 2.1, 0.62, 0.07, C.white); s(1.3, 0.62, 2.16, 0.08, 0.13, C.hard); for (const d of [2.86, 3.74]) doorLeaf(t, F, at(d, 0.64, [0.12, 2.36], DOORD()), C.shop);
    for (let k = 0; k < 7; k++) s(3.3, 0.9 + k * 0.12, 0.09, 0.1, 0.09, k % 3 ? (k % 3 > 1 ? C.red : C.white) : C.iron, 0.08);
    entablature(t, F, [12.36, 13.0, 13.48], C.white, {proj: 0.5}); dormer(t, F, 2.18, 13.4, 1.36, 1.12, TRIM, {out: 0, deep: 2.2, flat: true, lights: 2}); drawHoistBeam(t, F, 2.22, 14.4, {c: C.iron, reach: 0.9, out: 0.06});
  });

  // ---- 47
  const w47 = [...grid([[1.28, 1.22], [3.18, 1.22]], [[5.46, 7.3]], () => SASHD(3, 2))], a7 = 2.24;
  const f47 = front('s300f', L(5), [[5.06, C.shop], [99, C.h47]], [...w47, at(0.74, 0.8, [2.92, 4.84], SASHD(2, 3)), at(1.74, 0.8, [2.92, 4.84], SASHD(2, 3)), at(0.74, 0.8, [0.2, 2.66], DOORD()), at(1.74, 0.8, [0.2, 2.66], SASHD(1, 1)), shopBay(2.62, 3.94, [1.0, 2.9], [0.64, 0.9], 0.08), at(3.28, 1.3, [3.04, 4.62], SASHD(1, 1))], (t, F) => {
    const s = S(t, F); trim(t, F, w47, C.h37); for (const q of [0.24, 1.24, 2.24]) s(q, 0.05, 0.15, 4.95, 0.09, C.white); for (const y of [2.72, 4.9]) s(1.24, y, 2.14, 0.15, 0.1, C.white); s(1.24, 5.05, 2.3, 0.1, 0.2, C.white); for (const q of [2.54, 4.02]) s(q, 0.95, 0.12, 3.75, 0.09, C.white); s(3.28, 4.66, 1.6, 0.13, 0.12, C.white); s(3.28, 0.05, 1.5, 0.5, 0.08, C.hard); for (const g of [-1, 1]) poly(t, F.f, 0.74 + (g > 0 ? 1 : 0), 3.34, [[-0.2, 0], [0, -0.26], [0.2, 0], [0, 0.26]], 0.04, C.white, -0.1); doorLeaf(t, F, at(0.74, 0.8, [0.2, 2.66], DOORD()), C.shop); s(1.24, 0.03, 2.1, 0.16, 0.5, C.hard);
    const out: V2[] = [[2.13, 8.0], [2.13, 9.1], [1.98, 9.3], [1.92, 9.8], [1.72, 10.4], [1.36, 10.9], [0.9, 11.34], [0.56, 11.8], [0.36, 12.3], [0.3, 12.7]];
    gableFace(t, F.f, [...out.map(([x, y]): V2 => [a7 + x, y]), ...out.slice().reverse().map(([x, y]): V2 => [a7 - x, y])], 0.45, C.h47, 0.05, [{s: a7, w: 0.94, y: [8.06, 9.62], cols: 3, rows: 4, frame: C.frame, depth: 0.08, ring: {w: 0.1, c: C.white}}, ...[-1, 1].map(g => ({s: a7 + g * 0.84, w: 0.42, y: [8.06, 8.94] as V2, cols: 1, rows: 1, frame: C.frame, depth: 0.08, ring: {w: 0.08, c: C.white}})), {s: a7, w: 0.72, y: [10.14, 10.78], cols: 2, frame: C.frame, depth: 0.08, ring: {w: 0.08, c: C.white}}]);
    for (const g of [-1, 1]) { const e = out.slice(2).map(([x, y]): V2 => [a7 + g * x, y]); ribbon(t, F, g > 0 ? e.reverse() : e, 0.1, 0.56, C.h37, -0.46); s(a7 + g * 1.98, 9.1, 0.4, 0.14, 0.56, C.white, -0.46); s(a7 + g * 1.38, 8.0, 0.36, 1.06, 0.06, C.iron, 0.05); s(a7 + g * 0.62, 10.1, 0.3, 0.74, 0.06, C.iron, 0.05); }
    s(a7, 12.68, 0.5, 0.12, 0.5, C.white, -0.44); s(a7, 11.7, 0.3, 1.0, 0.14, C.h37, 0.05); wallAnchors(t, F, [[0.34, 7.5], [2.2, 7.5], [4.0, 7.5]], C.iron, 0.4);
  });

  // ---- 49: the step gable, and the plastered side wall
  const w49: Win[] = [1.12, 3.06].map(q => at(q, 1.06, [5.62, 7.5], SASH(2, 1), {head: {spring: 7.32, segmental: true}} as Partial<Win>)), a9 = 2.18;
  const f49 = front('s300g', L(6), [[5.0, C.shop], [99, C.h49]], [...w49, shopBay(0.3, 3.7, [0.9, 3.1], [3.16, 3.42])], (t, F) => {
    const s = S(t, F); for (const y of [5.5, 5.98, 6.46, 6.94, 7.42]) for (const [q, w] of [[0.16, 0.3], [2.09, 0.5], [F.len - 0.2, 0.36]] as V2[]) s(q, y, w, 0.13, 0.045, C.white); for (const w of w49) { s(w.s, 6.72, 1.06, 0.13, 0.08, C.white, -0.11); for (const g of [-1, 1]) s(w.s + g * 0.57, 5.62, 0.09, 1.72, 0.06, C.white); ribbon(t, F, Array.from({length: 7}, (_, k): V2 => [w.s - 0.68 + k * 0.227, 7.5 + 0.2 * Math.sin(k * Math.PI / 6)]), 0.24, 0.06, C.h41); for (const q of [-0.55, 0, 0.55]) poly(t, F.f, w.s + q, 7.52 + (q ? 0 : 0.16), [[-0.08, 0], [0.08, 0], [0.11, 0.34], [-0.11, 0.34]], 0.11, C.white, 0); }
    ringSlab(t, F.f, 2.12, 6.62, 0.22, 0.34, 0.1, C.white, 0, 14); disc(t, F.f, 2.12, 6.62, 0.22, 0.07, C.red, 0); for (let k = 0; k < 8; k++) lump(t, F, 2.12 + 0.36 * Math.cos(k * Math.PI / 4), 6.62 + 0.36 * Math.sin(k * Math.PI / 4), 0.08, 0.08, 0.11, C.white);
    longBand(t, F, 0, F.len, 8.1, 8.2, 0.12, C.h41); longBand(t, F, 0, F.len, 8.5, 8.62, 0.14, C.h41); longBand(t, F, 0, F.len, 5.0, 5.12, 0.12, C.h49);
    const st: V2[] = [[2.17, 9.58], [1.8, 10.52], [1.42, 11.38], [0.98, 12.36], [0.5, 12.84]], half: V2[] = []; st.forEach(([w, y], k) => { half.push([w, y]); if (st[k + 1]) half.push([st[k + 1][0], y]); });
    gableFace(t, F.f, [[a9 - 2.17, 8.62], [a9 + 2.17, 8.62], ...half.map(([w, y]): V2 => [a9 + w, y]), ...half.slice().reverse().map(([w, y]): V2 => [a9 - w, y])], 0.45, C.h49, 0.05, [{s: a9, w: 0.62, y: [8.72, 9.86], cols: 2, rows: 2, frame: C.dark, depth: 0.08}]);
    st.forEach(([w, y], k) => { const n = st[k + 1]?.[0] ?? 0; for (const g of k + 1 < st.length ? [-1, 1] : [0]) { const m = a9 + g * (w + n) / 2, l = g ? w - n : 2 * w; s(m, y, l + 0.12, 0.12, 0.62, C.white, -0.5); s(m, y - 0.2, l * 0.7, 0.14, 0.05, C.h41, 0.05); } }); for (const [y, w] of [[8.98, 1.9], [9.36, 1.9], [9.74, 1.56], [10.1, 1.56], [10.72, 1.16], [11.14, 1.16], [11.62, 0.76], [12.04, 0.76]] as V2[]) for (const g of [-1, 1]) s(a9 + g * (w + 0.1), y, 0.4, 0.13, 0.05, C.white, 0.05); for (const q of [-0.3, 0, 0.3]) poly(t, F.f, a9 + q, 9.94, [[-0.07, 0], [0.07, 0], [0.1, 0.3], [-0.1, 0.3]], 0.1, C.white, 0.03); for (const g of [-1, 1]) s(a9 + g * 0.62, 11.2, 0.12, 0.42, 0.24, C.hard, 0.05); drawHoistBeam(t, F, a9 + 0.1, 11.9, {c: C.iron, reach: 0.9, out: 0.06});
    // the black shop front
    longBand(t, F, 0, F.len, 4.62, 4.8, 0.2, C.shop); longBand(t, F, 0, F.len, 4.8, 5.0, 0.4, C.shop); lightRow(t, F, 0.3, 4.2, 3.6, 4.48, 6, {frame: C.white, light: C.dark}, 0.02); longBand(t, F, 0, F.len, 3.44, 3.56, 0.2, C.shop); for (const q of [0.14, 3.86, F.len - 0.14]) s(q, 0.03, 0.24, 4.5, 0.12, C.shop); s(2.0, 0.03, 3.5, 0.85, 0.08, C.shop); for (const q of [1.0, 2.0, 3.0]) s(q, 0.3, 0.7, 0.3, 0.05, C.hard, 0.08);
  });
  const small: Win[] = [at(3.8, 0.52, [4.75, 5.45], SASHD(1, 1)), at(2.35, 0.32, [7.1, 7.55], SASHD(1, 1)), at(5.68, 0.26, [5.16, 5.6], SASHD(1, 1))], big = [at(5.85, 1.44, [6.7, 8.2], SASHD(2, 2)), at(7.15, 1.0, [4.1, 5.56], SASHD(2, 2)), at(7.15, 1.0, [1.75, 3.2], SASHD(2, 1))], dE = at(5.75, 0.74, [0.96, 3.24], DOORD(2.2));
  const side49 = front('s30a', line(P(X[7], 0), P(X[7], -8.3)), [[0.88, C.shop], [99, C.cream]], [...small, ...big, dE, at(0.72, 0.86, [3.6, 4.6], SASHD(1, 1)), at(0.72, 0.86, [0.95, 3.3], SASHD(1, 1))], (t, F) => {
    const s = S(t, F); for (const w of [...small, ...big]) { s(w.s, w.y[0] - 0.09, w.w + 0.18, 0.09, 0.1, C.white); s(w.s, w.y[1], w.w + 0.14, 0.07, 0.06, C.white); for (const g of [-1, 1]) s(w.s + g * (w.w / 2 + 0.035), w.y[0], 0.07, w.y[1] - w.y[0], 0.06, C.white); } doorLeaf(t, F, dE, C.shop); for (const g of [-1, 1]) s(5.75 + g * 0.41, 0.92, 0.08, 2.32, 0.06, C.white); s(5.75, 3.24, 0.9, 0.08, 0.06, C.white); eaves(t, F, 8.34, 8.6, 0.2, C.cream); s(1.56, 0.9, 0.08, 7.5, 0.1, C.hard); wallAnchors(t, F, [[0.6, 7.9], [2.1, 7.9], [4.4, 7.7], [2.4, 5.7], [6.0, 5.8], [3.6, 3.4], [6.1, 3.35]], C.iron, 0.45);
    for (const q of [0.12, 1.32]) s(q, 0.03, 0.22, 4.7, 0.1, C.shop); s(0.72, 3.36, 1.4, 0.22, 0.14, C.shop); s(0.72, 4.7, 1.46, 0.3, 0.3, C.shop); dormer(t, F, 3.9, 8.9, 0.9, 1.0, TRIM, {out: -0.02, deep: 1.6}); drawHoistBeam(t, F, 3.9, 10.05, {c: C.white, reach: 1.0, out: 0.06});
  });
  const N0 = L(0).N;
  raiseBoxes(b, raw, hipBoxes(P, boxes), [f37, side37, f39, f41, f43, f45, f47, f49, side49], {wall: C.h37, roof: C.slate, ledge: C.white, frame: C.frame, walls: [C.h37, C.h39, C.h41, C.h41, C.h45, C.h47, C.cream], roofs: [C.tile, C.slate, C.slate, C.slate, C.tile, C.slate, C.slate]}, w => w.n[0] * N0[0] + w.n[1] * N0[1] > -0.9);
}
