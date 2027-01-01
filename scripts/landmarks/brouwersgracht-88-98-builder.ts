import type {BuildingTools} from './cultural-builders';
import {disc, poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {front, line, windowKinds} from './canal-monument-row-kit';
import {bellGable, gableSeat, scrollNeckGable, type V2} from './canal-gables';
import {at, entablature, fan, joinRow, quayRow, raiseRow, stoop, surround, urn, wallAnchors, type RowSource} from './quay-row-kit';
import source from './brouwersgracht-88-98-footprints.json';

/**
 * Brouwersgracht 88-98 (monument ensemble Brouwersgracht 82-120, 2026-12-23): six houses from the gated alley to the Binnen Brouwersstraat,
 * and that street's side of 88. Measured on rectified municipal panoramas, one for every 5 m (b_20241121_1354_Track01, November 2024; the
 * side street on b_20241211_1256_Track15). The quay bends at 90 and 88, so those two stand on lines of their own. From the left:
 *  - 98: brown neck gable with tall carved wings and two round windows, a door case at the left; 96: a white cornice on brackets, twin doors;
 *  - 94: black brick, a carved stone, a white boarded shop front; 92: bell gable with a vase on either shoulder;
 *  - 90: blue-black bell gable with a wide triple window; 88: bell gable over a cream corner shop with pilasters.
 * Rear walls are inferred; plants and the rails of the cellar steps are left out.
 */
const C = {brown: 'bronze', h88: 'red', black: 'greyBrick', h90: 'pink', cream: 'ochre', foot: 'blue', side: 'sandstone', leaf: 'green', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);

export function buildBrouwersgracht8898(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow({...raw, nativeRings: raw.nativeRings.slice(0, 4)}, [-8.791, 5.596], [5.964, 19.466]), {L0, P} = q, X = [0.01, 5.1, 9.99, 14.89, 20.22];
  const rings = ([
    [[0.01, 0], [5.1, 0], [4.74, -10.33], [2.07, -10.24], [1.85, -16.74], [4.51, -17.09], [4.45, -18.63], [4.25, -24.52], [-0.31, -23.39]],
    [[5.1, 0], [9.99, 0], [9.12, -10.87], [7.05, -10.7], [6.74, -14.61], [8.81, -14.78], [8.42, -19.62], [4.45, -18.63], [4.51, -17.09], [4.74, -10.33]],
    [[9.99, 0], [14.89, 0], [13.62, -10.8], [11.47, -10.55], [10.93, -15.16], [13.07, -15.42], [12.46, -20.63], [8.42, -19.62], [8.81, -14.78], [9.12, -10.87]],
    [[14.89, 0], [20.22, 0], [18.56, -10.25], [18.05, -13.38], [17.54, -16.58], [16.71, -21.68], [12.46, -20.63], [13.07, -15.42], [13.62, -10.8]],
    [[20.22, 0], [26.01, -2.38], [23.26, -13.58], [22.23, -17.74], [17.54, -16.58], [18.05, -13.38], [20.95, -14.1], [21.44, -11.11], [18.56, -10.25]],
    [[26.05, -2.397], [31.42, -4.62], [28.88, -14.98], [23.3, -13.59]],
  ] as V2[][]).map(r => r.map(([s, d]) => P(s, d))); joinRow(q, rings, [0, 1, 2, 3]);
  rings[4][0] = rings[3][1];
  const L90 = line(rings[4][0], rings[4][1]), L88 = line(rings[5][0], rings[5][1]), S88 = line(rings[5][1], rings[5][2]);
  const house = (i: number) => q.house(rings[i], X[i], X[i + 1]);
  const heads = (t: BuildingTools, F: FR, ss: number[], w: number, ys: V2[], c: Col, sill: Col = C.white) => { for (const s of ss) for (const y of ys) { surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.1, c, 0.24); if (sill !== C.white) slab(t, F.f, s, y[0] - 0.16, w + 0.3, 0.21, 0.17, sill, 0); } };
  /** A wooden front's cornice: fascia, moulding, crown, from `y` up to about 0.45 m higher. */
  const pui = (t: BuildingTools, F: FR, s0: number, s1: number, y: number, c: Col = C.cream) => { longBand(t, F, s0, s1, y, y + 0.24, 0.12, c); longBand(t, F, s0, s1, y + 0.24, y + 0.34, 0.24, c); longBand(t, F, s0, s1, y + 0.34, y + 0.46, 0.38, c); };

  // ---- 98
  const H98 = house(0), a98 = 2.55, b98 = [1.0, 2.55, 4.1], y98: V2 = [5.66, 7.62];
  const f98 = front('sw223', H98.L, [[2.2, C.foot], [99, C.brown]], [...b98.map(s => at(s, s === a98 ? 1.0 : 1.14, y98, SASHD(2, 3))), at(a98, 1.2, [8.46, 9.92], SASHD(2, 2)), at(0.96, 0.78, [1.72, 4.8], DOORD(1.95)), at(2.62, 1.02, [2.36, 4.86], SASHD(2, 4)), at(4.12, 1.14, [2.36, 4.86], SASHD(2, 4)), at(2.6, 0.9, [0.3, 1.44], SASHD(1, 1)), at(4.18, 1.24, [0.12, 1.62], SASHD(2, 1))], (t, F) => {
    heads(t, F, [1.0, 4.1], 1.14, [y98], C.brown); heads(t, F, [a98], 1.0, [y98], C.brown); heads(t, F, [a98], 1.2, [[8.46, 9.92]], C.brown); heads(t, F, [2.62], 1.02, [[2.36, 4.86]], C.brown); heads(t, F, [4.12], 1.14, [[2.36, 4.86]], C.brown); for (const s of [0.94, 4.16]) { ringSlab(t, F.f, s, 9.4, 0.22, 0.36, 0.12, C.white, 0); disc(t, F.f, s, 9.4, 0.22, 0.05, C.dark, 0); }
    // the door case: two posts, a fan light, a cornice; the cellar doors in the grey foot
    for (const s of [0.36, 1.58]) { slab(t, F.f, s, 1.7, 0.36, 3.26, 0.12, C.cream, 0); slab(t, F.f, s, 1.7, 0.42, 0.3, 0.18, C.cream, 0); } slab(t, F.f, 0.96, 3.66, 0.84, 0.14, 0.08, C.cream, 0); for (const x of [-0.16, 0, 0.16]) poly(t, F.f, 0.96, 3.84, [[x * 0.2 - 0.015, 0], [x * 0.2 + 0.015, 0], [x * 2 + 0.015, 0.84], [x * 2 - 0.015, 0.84]], 0.04, C.iron, -0.1); pui(t, F, 0.02, 1.96, 4.96);
    longBand(t, F, 2.0, F.len, 2.02, 2.2, 0.1, C.hard); for (const x of [-0.31, 0.31]) { slab(t, F.f, 4.18 + x, 0.16, 0.58, 1.4, 0.05, C.leaf, -0.13); slab(t, F.f, 4.18 + x, 0.3, 0.42, 1.16, 0.04, C.cream, -0.08); } stoop(t, F, 0.94, 1.64, 1.6, 1, {stone: C.foot, rail: C.iron}, 1.0);
    scrollNeckGable(t, F.f, {x0: 0.03, x1: F.len - 0.03, axis: a98, neckHalf: 1.2, shoulderY: 10.44, clawTopY: 13.0, corniceY: 13.36, corniceH: 0.26, corniceHalf: 1.46, apexY: 14.4, thick: 0.44, crown: 'segment'}, {brick: C.brown, stone: C.white, frame: C.frame, footY: 10.2, scroll: 0.44, wingTop: 0.3, crownHalf: 1.36, lights: [{s: a98, w: 0.92, y: [10.72, 12.0], head: 'flat', cols: 1, rows: 1, frame: C.dark, ring: {w: 0.08, c: C.white}}]});
    for (const [s0, s1] of [[0.02, 1.34], [3.76, F.len - 0.02]]) longBand(t, F, s0, s1, 10.26, 10.42, 0.16, C.white); slab(t, F.f, 1.62, 10.76, 0.76, 1.24, 0.06, C.side, 0.06); drawHoistBeam(t, F, a98, 12.6, {c: C.white, reach: 1.4, out: 0.08});
  });

  // ---- 96
  const H96 = house(1), b96 = [0.92, 2.46, 3.96], y96: V2[] = [[5.34, 7.22], [8.0, 9.84], [10.72, 11.98]];
  const f96 = front('sw223', H96.L, [[1.44, C.hard], [99, C.brown]], [...b96.flatMap(s => y96.map((y, k) => at(s, 0.98, y, SASHD(2, k > 1 ? 2 : 3)))), ...[0.72, 1.48].map(s => at(s, 0.64, [1.06, 4.26], DOORD(1.98))), at(2.86, 0.86, [1.62, 4.26], SASHD(2, 4)), at(4.14, 0.9, [1.62, 4.26], SASHD(2, 4)), at(2.8, 0.8, [0.08, 0.6], SASHD(1, 1)), at(4.1, 0.84, [0.08, 0.6], SASHD(1, 1))], (t, F) => {
    heads(t, F, b96, 0.98, y96, C.brown, C.foot); for (const s of [0.2, 1.98]) slab(t, F.f, s, 1.0, 0.26, 3.4, 0.12, C.cream, 0); slab(t, F.f, 1.1, 1.06, 0.12, 3.3, 0.08, C.cream, 0); slab(t, F.f, 1.1, 3.04, 1.5, 0.14, 0.08, C.cream, 0); for (const s of [0.72, 1.48]) { ringSlab(t, F.f, s, 3.72, 0.2, 0.24, 0.04, C.iron, -0.11); slab(t, F.f, s, 3.24, 0.04, 0.98, 0.04, C.iron, -0.11); }
    for (const [s, w] of [[2.86, 0.86], [4.14, 0.9]]) surround(t, F, s, w, [1.62, 4.26], C.white); pui(t, F, 0, F.len, 4.42); stoop(t, F, 1.1, 0.98, 1.9, 0, {stone: C.foot}, 0.5);
    longBand(t, F, 0, F.len, 12.7, 13.0, 0.1, C.white); entablature(t, F, [13.0, 13.34, 14.1], C.white, {proj: 0.62}); for (let k = 0; k < 8; k++) slab(t, F.f, 0.24 + k * (F.len - 0.48) / 7, 13.3, 0.17, 0.42, 0.4, C.white, 0);
  });

  // ---- 94
  const H94 = house(2), b94 = [0.98, 2.5, 4.02], y94: V2[] = [[5.16, 7.02], [8.1, 9.96], [11.1, 12.34]];
  const f94 = front('sw223', H94.L, [[1.44, C.hard], [99, C.black]], [...b94.flatMap(s => y94.map((y, k) => at(s, 0.96, y, SASHD(2, k > 1 ? 2 : 3)))), ...[0.66, 1.36].map(s => at(s, 0.6, [1.5, 4.2], DOORD(1.86))), at(3.36, 1.96, [1.76, 4.12], SASH(2, 2)), at(2.7, 0.86, [0.5, 0.94], SASHD(2, 1)), at(4.1, 0.9, [0.1, 0.94], SASHD(1, 1))], (t, F) => {
    heads(t, F, b94, 0.96, y94, C.black, C.foot); slab(t, F.f, 2.5, 7.36, 0.76, 0.46, 0.07, C.cream, 0); poly(t, F.f, 2.5, 7.42, [[-0.24, 0], [0.26, 0.04], [0.16, 0.26], [0.04, 0.2], [-0.1, 0.32], [-0.22, 0.22]], 0.05, C.white, 0.07);
    // the white front: boards in blocks round a wide window, twin doors with a scrolled post
    for (const s of [0.18, 1.86]) { slab(t, F.f, s, 1.44, 0.24, 2.9, 0.12, C.cream, 0); slab(t, F.f, s, 3.9, 0.3, 0.4, 0.2, C.cream, 0); } slab(t, F.f, 1.01, 1.5, 0.1, 2.74, 0.08, C.cream, 0); slab(t, F.f, 1.01, 3.4, 1.36, 0.12, 0.08, C.cream, 0); for (let k = 0; k < 9; k++) { slab(t, F.f, 2.15, 1.5 + k * 0.31, 0.32, 0.28, 0.07, C.white, 0); slab(t, F.f, 4.6, 1.5 + k * 0.31, 0.44, 0.28, 0.07, C.white, 0); } slab(t, F.f, 3.36, 4.14, 2.06, 0.16, 0.08, C.white, 0); slab(t, F.f, 3.36, 1.6, 2.1, 0.14, 0.14, C.white, 0); pui(t, F, 0, F.len, 4.32);
    stoop(t, F, 1.0, 1.42, 1.7, 1, {stone: C.foot, rail: C.iron}, 0.95); entablature(t, F, [12.92, 13.46, 14.4], C.white, {proj: 0.62, dentils: 0.24}); drawHoistBeam(t, F, 2.5, 13.6, {c: C.white, reach: 1.5, out: 0.1});
  });

  // ---- 92
  const H92 = house(3), a92 = 2.62, b92 = [0.96, 2.62, 4.28], y92: V2[] = [[4.98, 6.8], [7.52, 9.04], [9.76, 10.92]];
  const f92 = front('sw223', H92.L, [[1.36, C.hard], [1.72, C.foot], [99, C.brown]], [...b92.flatMap(s => y92.map((y, k) => at(s, 0.96, y, SASH(4, 5 - k)))), ...[0.62, 1.34].map(s => at(s, 0.6, [1.3, 4.1], DOORD(1.98))), ...[2.96, 4.38].map(s => at(s, 0.92, [1.84, 4.02], SASH(5, 7))), at(2.86, 1.0, [0.5, 1.24], SASHD(1, 1)), at(4.34, 1.04, [0.1, 1.24], SASHD(2, 1))], (t, F) => {
    heads(t, F, b92, 0.96, y92, C.brown); heads(t, F, [2.96, 4.38], 0.92, [[1.84, 4.02]], C.brown); for (const s of [2.96, 4.38]) slab(t, F.f, s, 1.76, 0.86, 0.17, 0.24, C.cream, 0.12);
    for (const s of [0.17, 1.8]) { slab(t, F.f, s, 1.26, 0.24, 3.0, 0.12, C.cream, 0); slab(t, F.f, s, 3.86, 0.3, 0.4, 0.2, C.cream, 0); } slab(t, F.f, 0.98, 1.3, 0.12, 2.94, 0.08, C.cream, 0); slab(t, F.f, 0.98, 3.32, 1.34, 0.12, 0.08, C.cream, 0); pui(t, F, 0, 2.02, 4.2); stoop(t, F, 0.96, 1.24, 1.7, -1, {stone: C.foot, rail: C.iron}, 0.95);
    bellGable(t, F.f, {axis: a92, x0: 0.03, x1: F.len - 0.03, shoulderY: 11.86, neckHalf: 1.02, clawTopY: 13.6, corniceHalf: 1.2, corniceY: 13.94, corniceH: 0.14, apexY: 14.8, crown: 'segment', thick: 0.42}, {brick: C.brown, stone: C.white, frame: C.frame, footY: 11.2, feet: {kind: 'carved', w: 0.94, h: 0.56}, band: 0.13, lights: [{s: a92, w: 0.92, y: [11.5, 12.24], head: 'flat', cols: 2, rows: 1, frame: C.frame, ring: {w: 0.08, c: C.white}}]});
    for (const s of [0.28, F.len - 0.28]) { slab(t, F.f, s, 11.9, 0.34, 0.5, 0.34, C.white, -0.28); urn(t, F, s, 12.4, 0.62, 0.14, C.white, -0.1); } poly(t, F.f, a92, 11.1, [[-0.4, 0.04], [0, 0], [0.4, 0.04], [0.3, 0.2], [-0.3, 0.2]], 0.08, C.white, 0); drawHoistBeam(t, F, a92, 13.2, {c: C.white, reach: 1.2, out: 0.08});
  });

  // ---- 90
  const l90 = L90.L, a90 = l90 / 2, b90 = [1.16, a90, l90 - 1.16], y90: V2 = [5.06, 7.02];
  const f90 = front('sw202', L90, [[0.86, C.foot], [99, C.h90]], [...b90.map(s => at(s, 1.28, y90, SASHD(4, 4), {head: {spring: y90[1] - 0.12, segmental: true}})), ...[-0.84, 0.84].map(x => at(a90 + x, 0.62, [7.86, 9.42], SASHD(1, 2))), at(a90, 0.96, [7.86, 9.42], SASHD(2, 2)), at(0.62, 0.78, [0.36, 3.86], DOORD(2.3)), at(l90 - 0.62, 0.78, [0.36, 3.86], DOORD(2.3)), ...[-0.86, 0.86].map(x => at(a90 + x, 1.5, [1.12, 3.86], SASHD(2, 2))), ...[-0.86, 0.86].map(x => at(a90 + x, 1.36, [0.1, 0.72], SASHD(1, 1)))], (t, F) => {
    for (const s of b90) { for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.69, y90[0], 0.1, y90[1] - y90[0] - 0.1, 0.05, C.white, 0); fan(t, F, s, y90[1] + 0.06, 1.36, C.h90, 0.24); slab(t, F.f, s, y90[0] - 0.12, 1.56, 0.12, 0.12, C.white, 0); }
    slab(t, F.f, a90, 9.46, 2.56, 0.12, 0.07, C.white, 0); slab(t, F.f, a90, 7.7, 2.6, 0.12, 0.14, C.foot, 0); for (const x of [-1.22, -0.505, 0.505, 1.22]) slab(t, F.f, a90 + x, 7.84, x > -1 && x < 1 ? 0.05 : 0.1, 1.62, 0.07, C.white, 0);
    for (const s of [0.14, 1.12, l90 - 1.12, l90 - 0.14]) slab(t, F.f, s, 0.3, 0.16, 3.7, 0.1, C.cream, 0); slab(t, F.f, a90, 0.9, 0.12, 3.1, 0.1, C.cream, 0); slab(t, F.f, a90, 0.84, 3.64, 0.2, 0.12, C.cream, 0); for (const s of [0.62, l90 - 0.62]) slab(t, F.f, s, 2.64, 0.82, 0.14, 0.07, C.cream, 0); pui(t, F, 0, l90, 3.96);
    for (const s of [0.62, l90 - 0.62]) slab(t, F.f, s, 0, 1.0, 0.3, 0.6, C.foot, 0);
    bellGable(t, F.f, {axis: a90, x0: 0.03, x1: l90 - 0.03, shoulderY: 9.96, neckHalf: 1.1, clawTopY: 12.5, corniceHalf: 1.32, corniceY: 12.92, corniceH: 0.14, apexY: 13.7, crown: 'segment', thick: 0.42}, {brick: C.h90, stone: C.white, frame: C.frame, footY: 9.72, feet: {kind: 'scroll', r: 0.26}, band: 0.13, lights: [{s: a90 + 0.05, w: 0.84, y: [10.2, 11.5], head: 'flat', cols: 1, rows: 1, frame: C.frame, ring: {w: 0.08, c: C.white}}]}); drawHoistBeam(t, F, a90, 12.6, {c: C.white, reach: 1.4, out: 0.08});
  });

  // ---- 88 on the quay
  const l88 = L88.L, a88 = l88 / 2, b88 = [1.24, a88, l88 - 1.24], y88: V2[] = [[5.7, 7.62], [8.72, 10.04]];
  const pil = (t: BuildingTools, F: FR, s: number, w: number) => { slab(t, F.f, s, 0.02, w + 0.1, 0.86, 0.18, C.cream, 0); slab(t, F.f, s, 0.88, w, 3.8, 0.12, C.cream, 0); for (const x of [-0.25, 0.25]) slab(t, F.f, s + x * w, 1.1, w * 0.2, 2.5, 0.04, C.white, 0.12); slab(t, F.f, s, 4.42, w + 0.1, 0.24, 0.2, C.cream, 0); poly(t, F.f, s, 3.7, [[-0.03, 0], [0.03, 0], [0.09, 0.5], [-0.09, 0.5]], 0.06, C.white, 0.12); };
  const f88 = front('sw202', L88, [[4.7, C.cream], [99, C.h88]], [...b88.flatMap(s => y88.map(y => at(s, s === a88 ? 1.08 : 1.2, y, SASHD(2, 2)))), at(1.2, 1.28, [0.98, 4.4], SASHD(1, 2)), at(3.06, 1.5, [0.98, 4.4], SASHD(1, 2)), at(4.88, 0.78, [0.24, 4.4], DOORD(2.26)), at(1.2, 1.24, [0.1, 0.62], SASHD(1, 1)), at(3.06, 1.4, [0.1, 0.62], SASHD(1, 1))], (t, F) => {
    for (const s of b88) heads(t, F, [s], s === a88 ? 1.08 : 1.2, y88, C.h88); for (const [s, w] of [[0.27, 0.38], [2.06, 0.32], [4.16, 0.4], [l88 - 0.18, 0.3]]) pil(t, F, s, w); for (const [s, w] of [[1.2, 1.34], [3.06, 1.6]]) slab(t, F.f, s, 0.76, w, 0.16, 0.16, C.cream, 0); slab(t, F.f, 4.88, 2.52, 0.8, 0.12, 0.07, C.cream, 0); slab(t, F.f, 4.88, 3.4, 0.8, 0.08, 0.07, C.cream, 0); pui(t, F, 0, l88, 4.72); slab(t, F.f, 4.88, 0, 0.9, 0.2, 0.36, C.foot, 0); slab(t, F.f, l88 - 0.7, 5.3, 0.9, 0.2, 0.05, C.leaf, 0);
    bellGable(t, F.f, {axis: a88, x0: 0.03, x1: l88 - 0.03, shoulderY: 11.36, neckHalf: 0.96, clawTopY: 13.1, corniceHalf: 1.12, corniceY: 13.7, corniceH: 0.12, apexY: 14.6, crown: 'segment', thick: 0.42}, {brick: C.h88, stone: C.white, frame: C.frame, footY: 10.5, feet: {kind: 'scroll', r: 0.26}, band: 0.13, lights: [{s: a88, w: 0.84, y: [10.96, 12.24], head: 'flat', cols: 1, rows: 1, frame: C.frame, ring: {w: 0.08, c: C.white}}]});
  });

  // ---- 88 in the Binnen Brouwersstraat
  const c88 = [6.5, 8.0, 9.5], yb: V2[] = [[1.24, 2.72], [3.62, 4.82], [6.0, 7.5]];
  const f88s = front('se131', S88, [[1.1, C.side], [99, C.h88]], [...c88.flatMap(s => yb.map(y => at(s, 0.88, y, SASHD(2, 2)))), at(0.72, 0.9, [5.74, 7.3], SASHD(2, 3)), at(4.28, 0.6, [6.46, 7.4], SASHD(2, 2), {head: {spring: 7.28, segmental: true}}), at(4.22, 0.74, [0.8, 3.98], DOORD(2.1)), at(1.22, 0.84, [1.2, 4.42], SASHD(1, 2))], (t, F) => {
    heads(t, F, c88, 0.88, yb, C.h88); heads(t, F, [0.72], 0.9, [[5.74, 7.3]], C.h88); surround(t, F, 4.28, 0.6, [6.46, 7.4], C.white);
    // the corner shop comes round for one window
    pui(t, F, 0, 2.12, 4.72); for (const [s, w] of [[0.36, 0.34], [1.88, 0.3]]) pil(t, F, s, w); slab(t, F.f, 1.2, 0.02, 1.3, 1.1, 0.1, C.cream, 0);
    for (const s of [3.76, 4.68]) slab(t, F.f, s, 0.8, 0.14, 3.3, 0.1, C.cream, 0); slab(t, F.f, 4.22, 4.0, 1.12, 0.14, 0.12, C.cream, 0); slab(t, F.f, 4.22, 2.98, 0.78, 0.12, 0.07, C.cream, 0); stoop(t, F, 4.22, 0.76, 1.1, -1, {stone: C.hard}, 0.8); slab(t, F.f, 2.72, 3.12, 0.8, 0.22, 0.05, C.leaf, 0); wallAnchors(t, F, [[3.2, 2.1], [3.2, 3.5], [7.24, 5.0], [8.76, 5.0], [5.6, 7.6]], C.iron, 0.4); for (const s of c88) slab(t, F.f, s, 0.4, 0.26, 0.18, 0.04, C.iron, 0); slab(t, F.f, F.len - 0.18, 0.1, 0.09, 9.6, 0.09, C.hard, 0);
    for (const [y0, y1, d] of [[9.5, 9.96, 0.1], [9.96, 10.12, 0.3], [10.12, 10.36, 0.46]]) longBand(t, F, 0.9, F.len, y0, y1, d, C.white);
  });

  const seat = (k: number, y: number) => ({across: true, acrossOnFront: true, steps: [gableSeat(P(X[k], 0), P(X[k + 1], 0), y)]});
  raiseRow(b, raw, q, rings, {
    0: {depth: 10.2, eaves: 10.3, ridge: 12.9, rear: 8.5, ...seat(0, 10.2)}, 1: {depth: 10.4, eaves: 13.9, ridge: 14.6, run: 3, rear: 9}, 2: {depth: 10.4, eaves: 14.2, ridge: 14.7, run: 3, rear: 9}, 3: {depth: 13.2, eaves: 11.3, ridge: 14.3, rear: 9.6, ...seat(3, 11.2)},
    4: {street: {a: L90.A, n: L90.N}, depth: 11, eaves: 9.8, ridge: 12.4, rear: 8, across: true, acrossOnFront: true, steps: [gableSeat(rings[4][0], rings[4][1], 9.72)]}, 5: {street: {a: L88.A, n: L88.N}, depth: 10.6, eaves: 10.6, ridge: 13.3, across: true, acrossOnFront: true, steps: [gableSeat(rings[5][0], rings[5][1], 10.5)]},
  }, {walls: [C.brown, C.brown, C.black, C.brown, C.h90, C.h88], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.leaf, C.leaf, C.leaf, C.leaf, C.leaf, C.leaf, C.leaf], plainLeaves: true}, [f98, f96, f94, f92, f90, f88, f88s], [L0, L90, L88, S88]);
}
