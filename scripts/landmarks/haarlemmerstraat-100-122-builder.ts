import type {BuildingTools} from './cultural-builders';
import {letters, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, front, pair, windowKinds} from './canal-monument-row-kit';
import {bellGable, crest, scrollNeckGable, volute} from './canal-gables';
import {archBand, dormer, entablature, fan, quayRow, raiseRow, shopFrame, type RowSource} from './quay-row-kit';
import source from './haarlemmerstraat-100-122-footprints.json';

/**
 * Haarlemmerstraat 100-122 (building coverage block F, 2026-12-22): eight fronts on the north side, 58 m, with live shops on the
 * street floor (David's yes of 22 December 2026).
 * Measured on rectified municipal panoramas, one for every 5 m of front (TMX7316010203-002620_pano_0006_000002 to _000014, June
 * 2022, 5 m, sun on the fronts), sized by how far one window shifts between two photos and checked against the 3DBAG eaves. The
 * wide cornices stand nearer the camera than the wall and are brought back for that.
 * House by house, from the left:
 *  - 122: three bays under a white entablature with consoles, white shop front with a black board;
 *  - 116-120: the red brick block of the interwar years: a raised middle, corbelled hoods and brick balconies, a grey stone street
 *    floor with oak doors, a flagpole and two hoist beams;
 *  - 112-114: brown brick, a deep cream entablature with carved ends and a round-topped dormer;
 *  - 110: tall neck gable with carved wings, two oval stones and a round crown;
 *  - 106-108: "ANNO 2000", an open concrete frame with the glass set back behind it;
 *  - 104: black brick under a heavy cream cornice, grey painted lower floors;
 *  - 102: the brown bell gable, black shop front; 100: brown brick with a white cornice, loft dormer and shop front.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {
  warm: 'brick', brown: 'greyBrick', red: 'red', black: 'blue', white: 'stone', hard: 'concrete', cream: 'ochre', granite: 'gold', lilac: 'sandstone', oak: 'copper',
  frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron', door: 'white', rust: 'pink',
} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD} = windowKinds(C.dark, C.dark);
const TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const shop = (s0: number, s1: number, y0: number, y1: number, sign?: [number, number], out = 0.12): Win => retailBay((s0 + s1) / 2, s1 - s0, [y0, y1], sign ? {signs: {main: {y0: sign[0], y1: sign[1], outM: out}}} : {});
/** brick heads and sills over a grid of windows */
const heads = (b: BuildingTools, F: FR, cols: number[], w: number, ys: [number, number][], head: Col, sill: Col = C.white) => {
  for (const s of cols) for (const [y0, y1] of ys) { fan(b, F, s, y1, w, head, 0.24); slab(b, F.f, s, y0 - 0.1, w + 0.12, 0.1, 0.11, sill, 0); }
};
const gable = (len: number, axis: number, neckHalf: number, shoulderY: number, clawTopY: number, corniceY: number, corniceH: number, corniceHalf: number, apexY: number) =>
  ({x0: 0.02, x1: len - 0.02, axis, neckHalf, shoulderY, clawTopY, corniceY, corniceH, corniceHalf, apexY, thick: 0.35, crown: 'segment' as const});

export function buildHaarlemmerstraat100122(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-44.8, -31.6], [-2.4, 7.6]), {L0, rings} = q;
  // BAG panden 0..7 = 100, 102, 104, 106-108, 110, 112-114, 116-120, 122

  // ---- 122
  const H122 = q.house(rings[7], 0.03, 5.08), b122 = [0.97, 2.66, 4.3], r122 = [pair(4.09, 5.78), pair(6.76, 8.34), pair(9.32, 10.52)];
  const f122 = front('w222', H122.L, [[3.92, C.white], [99, C.brown]], [...cells(b122, 1.12, r122, SASH(2, 2)), at(0.75, 0.8, [0.11, 3.27], DOOR(2.23)), shop(1.35, 4.8, 0.12, 3.27, [3.35, 3.68])], (t, F) => {
    shopFrame(t, F, [3.32, 3.71, 3.92], [[0.12, 0.2], [1.25, 0.14], [F.len - 0.1, 0.18]], {pier: C.white, fascia: C.black, cornice: C.white}, {proj: 0.25});
    heads(t, F, b122, 1.12, r122, C.brown);
    entablature(t, F, [11.12, 11.72, 12.37], C.cream, {proj: 0.6}); for (const s of [0.25, 2.0, 3.75, F.len - 0.15]) { slab(t, F.f, s, 11.01, 0.22, 0.82, 0.26, C.cream, 0); volute(t, F.f, s, 11.06, 0.11, 1, C.cream, {out: 0.2, d: 0.08, back: 0.1}); }
    drawHoistBeam(t, F, 2.9, 12.43, {c: C.white, reach: 1.1, out: 0});
  });

  // ---- 116-120: the red block
  const H116 = q.house(rings[6], 5.08, 19.61), m = 7.4, wing = [1.75, 12.95], mid = [4.65, 6.15, 8.65, 10.15];
  const w116 = [...cells(wing, 1.02, [pair(5.56, 7.25), pair(8.77, 10.52), pair(12.1, 13.19)], SASHD(2, 1)), ...cells(mid, 1.02, [pair(5.56, 7.25), pair(9.43, 10.95), pair(13.35, 14.33)], SASH(2, 1))];
  const f116 = front('w222', H116.L, [[4.91, C.granite], [99, C.red]], [...w116, shop(3.4, 6.25, 1.04, 3.43), shop(6.65, 8.15, 0.12, 2.7), shop(8.75, 11.5, 1.04, 3.43)], (t, F) => {
    // the raised middle and the corner piers
    slab(t, F.f, m, 15.86, 9.7, 2.29, 0.45, C.red, -0.32); for (const s of [0.25, F.len - 0.25]) slab(t, F.f, s, 5.01, 0.5, 11.28, 0.1, C.red, 0);
    longBand(t, F, 0, F.len, 4.74, 5.01, 0.16, C.granite);
    for (let k = 0; k <= 8; k++) slab(t, F.f, m - 4.4 + k * 1.1, 17.6, 0.5, 0.25, 0.1, C.red, 0.13); for (const s of [0.9, 1.75, 2.45, 12.3, 13.1, 13.9]) slab(t, F.f, s, 15.37, 0.4, 0.22, 0.09, C.red, 0);
    slab(t, F.f, m, 18.15, 9.75, 0.09, 0.58, C.hard, -0.36); for (const [x0, x1] of [[0, 2.55], [m + 4.85, F.len]]) longBand(t, F, x0, x1, 15.86, 15.98, 0.14, C.hard);
    for (const s of [2.7, m - 0.08, m + 0.08 + 4.62]) slab(t, F.f, s, 5.01, 0.16, 9.81, 0.09, C.red, 0);
    for (const c of [5.4, 9.4]) {
      // a corbelled hood over the first floor, a brick balcony under the third
      for (const [y, d] of [[7.42, 0.09], [7.57, 0.18], [7.72, 0.27], [7.87, 0.18], [8.02, 0.09]]) slab(t, F.f, c, y, 3.0, 0.15, d, C.red, 0);
      for (const [y, d] of [[11.83, 0.1], [11.99, 0.2]]) slab(t, F.f, c, y, 3.1, 0.16, d, C.red, 0);
      slab(t, F.f, c, 12.15, 3.1, 0.82, 0.42, C.red, 0); slab(t, F.f, c, 12.97, 3.2, 0.12, 0.5, C.hard, 0); for (let k = 0; k < 9; k++) slab(t, F.f, c - 1.2 + k * 0.3, 12.34, 0.1, 0.44, 0.04, C.iron, 0.42);
      slab(t, F.f, c, 9.27, 2.7, 0.12, 0.14, C.hard, 0); slab(t, F.f, c, 5.32, 2.9, 0.14, 0.16, C.granite, 0); fan(t, F, c, 14.39, 2.6, C.red, 0.3);
    }
    for (const s of wing) for (const y of [5.56, 8.77, 12.1]) { slab(t, F.f, s, y - 0.12, 1.2, 0.12, 0.13, C.hard, 0); }
    for (const s of [4.3, 5.75, 6.7, 8.1, 9.05, 10.5]) { faceWindow(t, F, s, 16.05, 0.5, 0.5, 0.14, {frame: C.red, dark: C.dark}); slab(t, F.f, s, 15.93, 0.78, 0.13, 0.14, C.hard, 0.13); }
    // the oak doors and the lights over them, the middle door on its step
    for (const [s, w] of [[1.35, 0.92], [2.55, 0.92], [12.35, 0.92], [13.55, 0.92]]) {
      slab(t, F.f, s, 0.02, w + 0.3, 0.28, 0.2, C.hard, 0); slab(t, F.f, s, 0.35, w, 2.13, 0.06, C.oak, 0); slab(t, F.f, s, 0.6, w - 0.3, 0.6, 0.1, C.oak, 0); slab(t, F.f, s, 1.36, w - 0.3, 0.87, 0.1, C.oak, 0);
      if (s !== m) faceWindow(t, F, s, 2.67, w - 0.16, 0.6, 0, {frame: C.oak, dark: C.dark});
    }
    for (const sg of [-1, 1] as const) { slab(t, F.f, m + sg * 0.95, 0.02, 0.3, 2.73, 0.16, C.granite, 0); volute(t, F.f, m + sg * 0.95, 2.56, 0.2, sg, C.granite, {out: 0.12, d: 0.12, back: 0.1}); }
    slab(t, F.f, m, 2.73, 2.2, 0.22, 0.3, C.granite, 0);
    slab(t, F.f, m, 4.8, 0.13, 14.61, 0.13, C.white, 0.5); for (const y of [4.96, 6.87]) slab(t, F.f, m, y, 0.08, 0.1, 0.52, C.iron, 0);
    for (const s of [1.75, 12.95]) drawHoistBeam(t, F, s, 14.93, {c: C.white, reach: 1.4, out: 0.05});
  });

  // ---- 112-114
  const H112 = q.house(rings[5], 19.61, 26.72), b112 = [1.4, 3.62, 5.85], r112 = [pair(3.87, 6), pair(6.81, 8.39)];
  const f112 = front('w222', H112.L, [[3.65, C.lilac], [99, C.warm]], [...cells(b112, 1.42, r112, SASHD(3, 3), 0.08), at(0.75, 0.72, [0.11, 3], DOOR(2.29)), shop(1.35, 6.75, 0.12, 2.95, [3.03, 3.4])], (t, F) => {
    shopFrame(t, F, [3, 3.43, 3.65], [[0.16, 0.28], [1.23, 0.18], [F.len - 0.18, 0.3]], {pier: C.lilac, fascia: C.lilac, cornice: C.lilac}, {proj: 0.25});
    heads(t, F, b112, 1.42, r112, C.warm);
    entablature(t, F, [9.27, 10.57, 11.34], C.cream, {proj: 0.62, dentils: 0.24});
    for (const s of [0.22, F.len - 0.22]) { slab(t, F.f, s, 9.21, 0.3, 1.42, 0.24, C.cream, 0); volute(t, F.f, s, 10.3, 0.18, s < 1 ? -1 : 1, C.cream, {out: 0.2, d: 0.1, back: 0.1}); poly(t, F.f, s, 8.88, [[-0.13, 0.33], [0, 0], [0.13, 0.33]], 0.2, C.cream, 0); }
    dormer(t, F, 3.75, 11.28, 1.35, 1.31, TRIM, {round: true, out: 0.0, deep: 1.6}); drawHoistBeam(t, F, 3.75, 12.86, {c: C.white, reach: 1.3, out: -0.2});
  });

  // ---- 110: the tall neck gable
  const H110 = q.house(rings[4], 26.72, 33.89), b110 = [1.56, 3.68, 5.76], a110 = 3.68, r110 = [pair(5.23, 7.58), pair(8.67, 10.79)];
  const f110 = front('w222', H110.L, [[5.01, C.white], [99, C.brown]], [...cells(b110, 1.36, r110, SASH(2, 2)), at(a110, 1.6, [11.83, 13.19], SASH(2, 1)), shop(0.5, 5.8, 0.12, 3.6, [4.23, 4.77]), at(6.4, 0.72, [0.16, 4.09], DOOR(2.67))], (t, F) => {
    shopFrame(t, F, [4.2, 4.8, 5.01], [[0.2, 0.38], [5.94, 0.18], [F.len - 0.18, 0.34]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.35});
    heads(t, F, b110, 1.36, r110, C.brown); slab(t, F.f, a110, 11.72, 1.75, 0.1, 0.11, C.white, 0);
    // the oval stones in carved frames
    for (const s of [1.55, 5.8]) { slab(t, F.f, s, 12.21, 0.52, 1.09, 0.1, C.white, 0); poly(t, F.f, s, 12.75, Array.from({length: 12}, (_, k): [number, number] => [0.17 * Math.cos(k * Math.PI / 6), 0.3 * Math.sin(k * Math.PI / 6)]), 0.05, C.iron, 0.1); poly(t, F.f, s, 11.99, [[-0.2, 0.22], [0, 0], [0.2, 0.22]], 0.12, C.white, 0); }
    scrollNeckGable(t, F.f, gable(F.len, a110, 1.38, 13.46, 16.35, 17.17, 0.35, 1.66, 18.26), {brick: C.brown, stone: C.white, frame: C.frame, scroll: 0.4, wingTop: 0.24, shell: true, crownHalf: 1.45});
    faceWindow(t, F, a110, 14.12, 0.85, 0.98, 0.05, {frame: C.frame, dark: C.dark}); crest(t, F.f, a110, 16.08, 0.87, 'palmette', C.white, 0.1); drawHoistBeam(t, F, a110, 16.35, {c: C.white, reach: 1.5, out: 0.2});
  });

  // ---- 106-108: the concrete frame of 2000
  const H106 = q.house(rings[3], 33.89, 40.69), c106 = [1.2, 3.47, 5.68], w106 = [1.96, 2.16, 1.76], deep = 0.75;
  const glass = (s: number, w: number, y: [number, number], c: Col) => at(s, w, y, {...SASH(3, 1), frame: c, depth: deep, sill: false});
  const f106 = front('w222', H106.L, [[3.6, C.granite], [99, C.hard]], [...[pair(4.03, 6.43), pair(6.92, 9.27), pair(9.76, 12.1)].flatMap(y => c106.map((s, i) => glass(s, w106[i], y, i === 2 ? C.oak : C.dark))), shop(0.5, 4.85, 0.12, 3.27), at(5.6, 1.0, [0.11, 3.27], DOOR(2.4))], (t, F) => {
    slab(t, F.f, F.len / 2, 3.6, F.len, 0.35, 0.1, C.hard, 0); letters(t, F.f, 'ANNO 2000', 3.5, 3.7, 0.12, 0.03, 0.02, C.dark);
    c106.forEach((s, i) => { for (const y of i === 2 ? [9.76] : [4.03, 6.92, 9.76]) { const n = Math.round(w106[i] / 0.14); for (let k = 1; k < n; k++) slab(t, F.f, s - w106[i] / 2 + k * w106[i] / n, y, 0.03, 1, 0.03, C.iron, -0.12); slab(t, F.f, s, y + 0.92, w106[i], 0.05, 0.05, C.iron, -0.13); } });
    // the frame goes on up past the roof: four posts and a beam
    for (const s of [0.12, 2.33, 4.68, F.len - 0.12]) slab(t, F.f, s, 12.21, 0.22, 2.29, 0.35, C.hard, -0.33); slab(t, F.f, F.len / 2, 14.39, F.len, 0.3, 0.45, C.hard, -0.33);
    slab(t, F.f, 3.5, 14.22, 0.12, 0.14, 1.6, C.iron, -0.3);
  });

  // ---- 104: black brick, the heavy cornice
  const H104 = q.house(rings[2], 40.69, 48.02), b104 = [1.6, 3.78, 5.95], r104 = [pair(7.36, 9.05), pair(9.97, 11.72)];
  const f104 = front('w222', H104.L, [[6.87, C.lilac], [99, C.black]], [...cells(b104, 1.5, r104, SASH(2, 2)), at(b104[0], 1.5, [12.7, 13.84], SASH(3, 2)), at(b104[1], 1.5, [12.59, 13.9], SASH(2, 1)), at(b104[2], 1.5, [12.7, 13.84], SASH(3, 2)), ...cells(b104, 1.86, [pair(4.52, 5.78)], SASH(3, 1)), shop(0.45, 5.85, 0.12, 2.84, [2.87, 3.13]), at(6.45, 0.8, [0.11, 2.83], DOOR(2.29))], (t, F) => {
    shopFrame(t, F, [2.89, 3, 3.11], [[0.16, 0.28], [5.98, 0.18], [F.len - 0.16, 0.28]], {pier: C.lilac, fascia: C.lilac, cornice: C.lilac}, {proj: 0.12});
    heads(t, F, b104, 1.5, [...r104, pair(12.7, 13.84)], C.black); longBand(t, F, 0, F.len, 6.7, 6.98, 0.1, C.cream); longBand(t, F, 0, F.len, 6.98, 7.17, 0.22, C.cream);
    for (const sg of [-1, 1]) slab(t, F.f, b104[1] + sg * 0.37, 12.67, 0.7, 1.18, 0.07, C.white, -0.08);
    entablature(t, F, [14.28, 14.99, 15.81], C.cream, {proj: 0.85}); longBand(t, F, 0, F.len, 14.12, 14.28, 0.08, C.cream); drawHoistBeam(t, F, b104[1], 14.5, {c: C.white, reach: 1.7, out: 0.05});
  });

  // ---- 102: the brown bell gable
  const H102 = q.house(rings[1], 48.02, 52.87), b102 = [1.45, 3.48], a102 = 2.42;
  const f102 = front('w222', H102.L, [[3.05, C.black], [99, C.brown]], [...cells(b102, 1.25, [pair(3.27, 4.74), pair(5.61, 7.19)], SASHD(2, 2), 0.08), at(a102, 2.4, [8.18, 9.21], SASHD(6, 2)), shop(0.45, 2.7, 0.12, 2.62, [2.65, 2.91]), at(3.2, 0.74, [0.11, 2.62], DOOR(2.13)), at(4.15, 0.8, [0.11, 2.62], DOOR(2.13))], (t, F) => {
    shopFrame(t, F, [2.67, 2.89, 3.03], [[0.2, 0.36], [2.78, 0.1], [F.len - 0.12, 0.2]], {pier: C.iron, fascia: C.iron, cornice: C.iron}, {proj: 0.2});
    heads(t, F, b102, 1.25, [pair(3.27, 4.74), pair(5.61, 7.19)], C.brown, C.iron); fan(t, F, a102, 9.23, 2.4, C.brown); slab(t, F.f, a102, 8.07, 2.55, 0.1, 0.11, C.white, 0);
    bellGable(t, F.f, gable(F.len, a102, 0.62, 9.76, 12.54, 12.92, 0.17, 0.8, 13.63), {brick: C.brown, stone: C.hard, frame: C.frame, feet: {kind: 'scroll', r: 0.16}, band: 0.08});
    faceWindow(t, F, a102, 10.19, 0.62, 0.82, 0.05, {frame: C.frame, dark: C.dark}); drawHoistBeam(t, F, a102, 12.81, {c: C.iron, reach: 1.2, out: 0.05});
  });

  // ---- 100: white cornice, loft dormer and shop front
  const H100 = q.house(rings[0], 52.87, 57.8), b100 = [0.88, 2.36, 3.86], r100 = [pair(5.23, 7.09), pair(8.01, 9.7), pair(10.68, 12.37)];
  const f100 = front('w222', H100.L, [[4.36, C.white], [99, C.warm]], [...cells(b100, 1.04, r100, SASH(2, 2)), at(0.68, 0.76, [0.13, 3.76], DOOR(2.34)), shop(1.35, 4.65, 0.12, 3.6, [3.85, 4.13])], (t, F) => {
    shopFrame(t, F, [3.82, 4.16, 4.36], [[0.14, 0.24], [1.2, 0.18], [F.len - 0.13, 0.22]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.3});
    heads(t, F, b100, 1.04, r100, C.warm);
    entablature(t, F, [13.13, 13.57, 14.12], C.white, {proj: 0.4, dentils: 0.5}); dormer(t, F, 2.36, 14.12, 1.5, 1.36, TRIM, {flat: true, out: 0.0, deep: 2}); drawHoistBeam(t, F, 2.36, 15.64, {c: C.white, reach: 1.2, out: -0.1});
    archBand(t, F, 2.36, 3.65, 0.4, 0.05, C.white, 0.05);
  });

  const gabled = (eaves: number, ridge: number) => ({depth: 11.5, eaves, ridge, across: true, acrossOnFront: true, rear: 8.72});
  raiseRow(b, raw, q, rings, {
    0: {depth: 9, eaves: 13.95, ridge: 14.82, run: 3, rear: 11.99}, 1: gabled(9.7, 11.99), 2: {depth: 11.5, eaves: 14.82, ridge: 15.91, run: 4, rear: 9.81}, 3: {depth: 13, eaves: 12.21, ridge: 12.32, run: 1, rear: 11.45},
    4: gabled(13.41, 15.91), 5: {depth: 12, eaves: 11.12, ridge: 13.41, run: 4, rear: 9.81}, 6: {depth: 14, eaves: 15.86, ridge: 16.02, run: 1, rear: 14.17}, 7: {depth: 11, eaves: 12.21, ridge: 12.64, run: 3, rear: 8.72},
  }, {walls: [C.warm, C.brown, C.black, C.hard, C.brown, C.warm, C.red, C.brown], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.door]},
  [f122, f116, f112, f110, f106, f104, f102, f100], [L0]);
}
