import type {BuildingTools} from './cultural-builders';
import {disc, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {front, line, windowKinds} from './canal-monument-row-kit';
import {gableFace, type V2} from './canal-gables';
import {at, doorLeaf, dormer, entablature, fan, ironRail, lightRow, quayRow, ribbon, stoop, surround, wallAnchors, type RowSource} from './quay-row-kit';
import {behindGable, chimney, dormerBars, hipBoxes, lump, raiseBoxes, saddle, type HipBox} from './hip-block-kit';
import source from './kloveniersburgwal-77-85-footprints.json';

/**
 * Kloveniersburgwal 77-85 (monument row Kloveniersburgwal, 2026-12-23): 34 m of the east quay. Heights measured from across the canal
 * (b_20250108_1041_Track21, January 2025, 42 m off), details from the quay before it (Track19, 5 m off). From the left:
 *  - 77: brick pilasters with stone caps, a white cornice with a blue pediment, tall hipped roof, gilded cross in the door's light;
 *  - 79: two broad white windows a floor over a grey stone foot, a carved dormer on a steep roof;
 *  - 81: neck gable with a round top, three tall windows a floor, a garage door in a stone foot;
 *  - 83: grey-brown house of three narrow windows with black sashes and iron balconies;
 *  - 85 (about 1960): white plaster with a dark red strip of glass and panels up the middle and a set-back top floor.
 * Rear walls and rear wings are inferred.
 */
const C = {h77: 'bronze', h79: 'red', h81: 'pink', h83: 'greyBrick', h85: 'sandstone', stoneFoot: 'concrete', azure: 'blue', panel: 'brick', cream: 'ochre', gilt: 'gold', leaf: 'green', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), X = [0, 11.48, 17.19, 22.57, 27.62, 34.17], TRIM = {trim: C.white, frame: C.frame, dark: C.dark};

export function buildKloveniersburgwal7785(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [-3.867, -8.997], [-20.993, 20.606]);
  const box = (i: number, deep: number, levels: HipBox['levels']): HipBox => ({s: [X[i], X[i + 1]], d: [0, -deep], levels}), flat = (y: number): HipBox['levels'] => [{y, in: [0, 0, 0, 0]}];
  const boxes = [box(0, 14.5, [{y: 14.45, in: [0, 0, 0, 0]}, {y: 19.3, in: [4.3, 4.3, 4.3, 4.3]}]), box(1, 12, saddle(14.4, 18.3, 3.4)), box(2, 13, behindGable(12.45, 15.4, X[3] - X[2])), box(3, 12.6, saddle(12.2, 15.7, 4)), box(4, 13.4, [{y: 14.85, in: [0, 0, 0, 0]}, {y: 14.85, in: [1.3, 0, 0, 0]}, {y: 16.5, in: [1.3, 0, 0, 0]}]),
    ...([[0, 14.53, 24.4], [2, 13.03, 24.4], [4, 13.43, 17.4]] as [number, number, number][]).map(([i, a, z]): HipBox => ({s: [X[i] + 0.03, X[i + 1] - 0.03], d: [-a, -z], levels: flat(9.4)}))];
  const L = (i: number) => line(P(X[i], 0), P(X[i + 1], 0));
  const grid = (cols: number[], w: number, ys: V2[], o: (y: V2) => Win['o']): Win[] => cols.flatMap(s => ys.map(y => at(s, w, y, o(y))));
  /** the sills' thin iron rail and the wide white frames of 77 and 79 */
  const wideFrame = (t: BuildingTools, F: FR, s: number, w: number, y: V2, e = 0.17) => { for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 + e / 2), y[0] - e * 0.7, e, y[1] - y[0] + e * 1.7, 0.08, C.white, 0); slab(t, F.f, s, y[1], w, e, 0.08, C.white, 0); slab(t, F.f, s, y[1] + e, w + 2 * e + 0.1, 0.07, 0.13, C.white, 0); slab(t, F.f, s, y[0] - e * 0.7, w, e * 0.7, 0.11, C.white, 0); };

  // ---- 77
  const c7 = [2.0, 4.6, 7.26, 9.8], r7: V2[] = [[2.42, 6.6], [7.72, 10.1], [11.34, 13.12]], pil = [0.58, 3.3, 5.94, 8.52, 11.1], door7: Win = at(c7[2], 1.1, [1.84, 4.28], DOORD());
  const f7 = front('s300a', L(0), [[1.95, C.hard], [99, C.h77]], [...grid(c7, 1.4, r7.slice(1), () => SASHD(2, 3)), ...grid([c7[0], c7[1], c7[3]], 1.4, [r7[0]], () => SASHD(2, 5)), door7, at(c7[2], 1.4, [5.0, 6.6], SASHD(1, 1)), ...[c7[0], c7[1], c7[3]].map(s => at(s, 1.36, [0.62, 1.66], SASHD(4, 2)))], (t, F) => {
    for (const s of c7) for (const y of r7.slice(s === c7[2] ? 1 : 0)) wideFrame(t, F, s, 1.4, y); wideFrame(t, F, c7[2], 1.4, [5.12, 6.6]);
    for (const s of pil) { slab(t, F.f, s, 1.95, 0.62, 4.95, 0.1, C.h77, 0); slab(t, F.f, s, 0, 0.8, 1.95, 0.1, C.hard, 0); slab(t, F.f, s, 6.9, 0.72, 0.12, 0.2, C.stoneFoot, 0); slab(t, F.f, s, 7.02, 0.64, 0.5, 0.12, C.hard, 0); slab(t, F.f, s, 7.52, 0.86, 0.22, 0.26, C.stoneFoot, 0); slab(t, F.f, s, 7.74, 0.62, 5.6, 0.1, C.h77, 0); }
    longBand(t, F, 0, F.len, 6.96, 7.08, 0.06, C.hard); longBand(t, F, 0, F.len, 1.95, 2.08, 0.05, C.hard); for (const s of [c7[0], c7[1], c7[3]]) ribbon(t, F, [[s - 0.76, 1.6], [s - 0.4, 1.74], [s, 1.79], [s + 0.4, 1.74], [s + 0.76, 1.6]], 0.13, 0.07, C.white, 0);
    // the door's case and the gilded cross and ring before its light
    doorLeaf(t, F, door7, C.leaf); for (const sg of [-1, 1]) { slab(t, F.f, c7[2] + sg * 0.74, 1.8, 0.38, 2.7, 0.14, C.white, 0); slab(t, F.f, c7[2] + sg * 1.06, 3.0, 0.14, 0.5, 0.08, C.gilt, 0); } slab(t, F.f, c7[2], 4.28, 1.1, 0.22, 0.14, C.white, 0); slab(t, F.f, c7[2], 4.5, 2.0, 0.16, 0.24, C.white, 0); slab(t, F.f, c7[2], 4.66, 2.2, 0.14, 0.4, C.white, 0);
    for (const sg of [-1, 1]) poly(t, F.f, c7[2], 5.8, ([[-0.66, -0.72], [-0.6, -0.76], [0.66, 0.72], [0.6, 0.76]] as V2[]).map(([s, y]): V2 => [s * sg, y]), 0.05, C.gilt, 0.02); ribbon(t, F, Array.from({length: 17}, (_, k): V2 => [c7[2] - 0.5 * Math.cos(k * Math.PI / 8), 5.8 + 0.5 * Math.sin(k * Math.PI / 8)]), 0.06, 0.05, C.iron, 0.02); disc(t, F.f, c7[2], 5.8, 0.1, 0.09, C.gilt, 0.02);
    stoop(t, F, 6.95, 1.74, 3.34, -1, {stone: C.hard, rail: C.iron}, 1.3); slab(t, F.f, 7.6, 0.06, 1.1, 1.2, 0.05, C.leaf, 1.3); slab(t, F.f, 5.94, 4.4, 0.28, 0.5, 0.28, C.iron, 0.16); slab(t, F.f, 5.94, 4.46, 0.2, 0.36, 0.32, C.cream, 0.14); slab(t, F.f, 5.94, 3.9, 0.05, 0.5, 0.08, C.iron, 0.12);
    entablature(t, F, [13.34, 13.98, 14.55], C.white, {proj: 0.5, dentils: 0.3});
    const px = 5.8, tri = (w: number, h: number): V2[] => [[-w, 0], [w, 0], [0, h]]; poly(t, F.f, px, 14.55, tri(3.1, 1.5), 1.6, C.slate, -1.65); poly(t, F.f, px, 14.55, tri(3.0, 1.45), 0.2, C.white, -0.02); poly(t, F.f, px, 14.62, tri(2.3, 1.08), 0.05, C.azure, 0.18); ribbon(t, F, [[px - 3.3, 14.56], [px, 16.1]], 0.2, 0.5, C.white, 0); ribbon(t, F, [[px, 16.1], [px + 3.3, 14.56]], 0.2, 0.5, C.white, 0);
    for (const sg of [-1, 1]) { lump(t, F, px + sg * 0.62, 14.92, 0.5, 0.1, 0.06, C.white, 0.23, -sg * 0.5); lump(t, F, px + sg * 1.25, 14.72, 0.42, 0.07, 0.06, C.white, 0.23, -sg * 0.25); } disc(t, F.f, px, 15.1, 0.24, 0.08, C.gilt, 0.23);
    for (const s of [2.0, 9.76]) { dormer(t, F, s, 14.56, 1.14, 1.36, TRIM, {out: 0, deep: 1.5}); dormerBars(t, F, s, 14.56, 1.14, 1.36, 0, 2, 2, C.white); } for (const s of [2.95, 8.8]) chimney(t, F, s, 4.6, [16.6, 20.4], 1.0, 1.2, {brick: C.h77, cap: C.hard});
  });

  // ---- 79
  const c9 = [1.86, 4.3], r9: V2[] = [[3.56, 6.16], [7.42, 9.62], [10.62, 12.42]], door9: Win = at(4.28, 1.28, [0.16, 2.5], DOORD());
  const f9 = front('s300b', L(1), [[3.06, C.stoneFoot], [99, C.h79]], [...grid(c9, 1.34, r9, y => SASH(2, y[1] - y[0] > 2.4 ? 4 : 3)), at(1.86, 1.3, [1.0, 2.5], SASH(2, 1)), door9], (t, F) => {
    for (const s of c9) for (const y of r9) wideFrame(t, F, s, 1.34, y, 0.2); for (const y of [0.55, 1.1, 1.65, 2.2]) for (const [a, z] of [[0.05, 1.1], [2.62, 3.52], [5.02, 5.66]]) slab(t, F.f, (a + z) / 2, y, z - a, 0.48, 0.05, C.stoneFoot, 0);
    for (const s of [1.86, 4.28]) for (let k = -3; k <= 3; k++) poly(t, F.f, s + k * 0.2, 2.56, [[-0.09 - k * 0.0, 0], [0.09, 0], [0.09 + k * 0.03, 0.42], [-0.09 + k * 0.03, 0.42]], k ? 0.06 : 0.1, C.hard, 0); longBand(t, F, 0, F.len, 3.06, 3.28, 0.09, C.hard); for (let k = 0; k < 6; k++) slab(t, F.f, 1.36 + k * 0.2, 0.98, 0.03, 1.52, 0.04, C.iron, -0.08);
    doorLeaf(t, F, door9, C.leaf); slab(t, F.f, 3.02, 6.68, 0.32, 0.46, 0.07, C.gilt, 0); entablature(t, F, [13.2, 13.86, 14.46], C.white, {proj: 0.46}); wallAnchors(t, F, [[0.4, 6.9], [5.3, 6.9], [0.4, 10.0], [5.3, 10.0]], C.iron, 0.5);
    dormer(t, F, 3.06, 14.47, 1.1, 1.46, TRIM, {round: true, out: 0, deep: 1.7}); dormerBars(t, F, 3.06, 14.47, 1.1, 1.46, 0, 2, 3, C.white); for (const sg of [-1, 1]) { lump(t, F, 3.06 + sg * 0.74, 14.72, 0.26, 0.22, 0.2, C.white, -0.24); lump(t, F, 3.06 + sg * 0.64, 15.15, 0.12, 0.34, 0.2, C.white, -0.24); } disc(t, F.f, 3.06, 16.42, 0.13, 0.12, C.white, -0.1);
  });

  // ---- 81
  const l1 = X[3] - X[2], a1 = l1 / 2, c1 = [1.0, a1, l1 - 0.98], r1: V2[] = [[3.44, 6.5], [7.52, 9.84], [10.72, 12.2]], gar: Win = at(3.46, 2.6, [0.2, 2.42], DOORD());
  const f1 = front('s300c', L(2), [[3.16, C.stoneFoot], [99, C.h81]], [...grid(c1, 1.12, r1, y => SASH(1, y[1] - y[0] > 2.6 ? 4 : 2)), at(1.04, 1.1, [1.0, 2.42], SASH(2, 1)), gar], (t, F) => {
    for (const s of c1) for (const y of r1) { surround(t, F, s, 1.12, y, C.white); slab(t, F.f, s, y[0], 0.13, y[1] - y[0], 0.08, C.white, -0.12); fan(t, F, s, y[1] + 0.12, 1.2, C.h81, 0.26); } longBand(t, F, 0, F.len, 3.16, 3.3, 0.08, C.stoneFoot); surround(t, F, 1.04, 1.1, [1.0, 2.42], C.cream);
    slab(t, F.f, 3.46, 0.24, 2.4, 2.1, 0.05, C.leaf, -0.2); for (let k = 1; k < 4; k++) slab(t, F.f, 3.46, 0.24 + k * 0.52, 2.4, 0.04, 0.05, C.iron, -0.15); for (const sg of [-1, 1]) slab(t, F.f, 3.46 + sg * 1.36, 0.1, 0.12, 2.32, 0.05, C.cream, 0); slab(t, F.f, 3.46, 2.42, 2.84, 0.12, 0.05, C.cream, 0);
    wallAnchors(t, F, [6.7, 10.0].flatMap(y => [0.2, 1.85, 3.55, l1 - 0.2].map((s): V2 => [s, y])), C.iron, 0.5);
    const right: V2[] = [[a1 - 0.02, 12.42], [a1 - 0.02, 12.75], [2.2, 12.85], [1.75, 13.15], [1.4, 13.6], [1.18, 14.2], [1.1, 14.9], [1.1, 16.0], [0.86, 16.0], ...[1, 2, 3, 4, 5].map((k): V2 => [0.86 * Math.cos(k * Math.PI / 10), 16.1 + 0.62 * Math.sin(k * Math.PI / 10)])];
    gableFace(t, F.f, [...right.map(([s, y]): V2 => [a1 + s, y]), ...right.slice().reverse().filter(([s]) => s > 0.01).map(([s, y]): V2 => [a1 - s, y])], 0.42, C.h81, 0.05, [{s: a1, w: 1.0, y: [13.06, 14.42], head: 'flat', cols: 2, rows: 2, frame: C.frame, ring: {w: 0.1, c: C.white}}], C.frame);
    slab(t, F.f, a1, 15.98, 2.5, 0.12, 0.2, C.hard, 0.05); ribbon(t, F, Array.from({length: 9}, (_, k): V2 => [a1 - 0.9 * Math.cos(k * Math.PI / 8), 16.1 + 0.64 * Math.sin(k * Math.PI / 8)]), 0.1, 0.5, C.hard, -0.36); disc(t, F.f, a1, 15.25, 0.12, 0.06, C.white, 0.05);
    for (const sg of [-1, 1]) ribbon(t, F, sg < 0 ? [[a1 - 2.62, 12.78], [a1 - 2.2, 12.88], [a1 - 1.75, 13.18], [a1 - 1.4, 13.63], [a1 - 1.18, 14.23], [a1 - 1.1, 14.9]] : [[a1 + 1.1, 14.9], [a1 + 1.18, 14.23], [a1 + 1.4, 13.63], [a1 + 1.75, 13.18], [a1 + 2.2, 12.88], [a1 + 2.62, 12.78]], 0.08, 0.5, C.hard, -0.38);
  });

  // ---- 83
  const c3 = [0.98, 2.54, 4.12], r3: V2[] = [[3.2, 5.72], [7.02, 8.86], [10.0, 11.32]], door3: Win = at(4.08, 0.86, [0.3, 2.4], DOORD());
  const f3 = front('s300d', L(3), [[3.06, C.hard], [99, C.h83]], [...grid([c3[0], c3[2]], 1.08, r3, y => SASHD(2, y[1] - y[0] > 1.6 ? 3 : 2)), at(c3[1], 1.08, r3[0], SASHD(2, 3)), at(c3[1], 1.08, r3[1], SASHD(2, 3)), at(c3[1], 1.08, [9.42, 11.32], SASHD(2, 3)), ...[0.98, 2.54].map(s => at(s, 1.08, [1.06, 2.36], SASHD(2, 1))), door3], (t, F) => {
    for (const s of c3) for (const [k, y] of r3.entries()) { surround(t, F, s, 1.08, k === 2 && s === c3[1] ? [9.42, 11.32] : y, C.cream); fan(t, F, s, y[1] + 0.12, 1.16, C.h83, 0.24); slab(t, F.f, s, y[0] + (y[1] - y[0]) * 0.66, 1.0, 0.1, 0.07, C.cream, -0.1); }
    for (const s of c3) ironRail(t, F, s, 1.12, 3.22, 0.64, C.iron, 0.05); ironRail(t, F, c3[1], 1.12, 9.44, 0.64, C.iron, 0.05); for (const s of [0.98, 2.54]) surround(t, F, s, 1.08, [1.06, 2.36], C.cream); longBand(t, F, 0, F.len, 3.0, 3.1, 0.06, C.hard); doorLeaf(t, F, door3, C.leaf); for (const sg of [-1, 1]) slab(t, F.f, 4.08 + sg * 0.5, 0.2, 0.1, 2.2, 0.05, C.cream, 0); slab(t, F.f, 4.08, 2.4, 1.1, 0.1, 0.05, C.cream, 0);
    entablature(t, F, [11.62, 11.94, 12.32], C.cream, {proj: 0.42}); dormer(t, F, 2.7, 12.33, 1.04, 1.36, TRIM, {out: 0, deep: 1.6, flat: true}); dormerBars(t, F, 2.7, 12.33, 1.04, 1.36, 0, 2, 2, C.white); disc(t, F.f, 2.7, 13.98, 0.14, 0.12, C.white, -0.1);
  });

  // ---- 85
  const c5 = [1.38, 5.52], r5: V2[] = [[4.8, 6.12], [7.5, 8.92], [10.2, 11.62]], mid = 3.42;
  const f5 = front('s300e', L(4), [[3.62, C.h79], [99, C.h85]], [...grid(c5, 1.04, r5, () => SASH(2, 1)), ...c5.map(s => at(s, 1.04, [12.86, 14.0], SASH(2, 1))), ...[4.98, 7.78, 10.58].map(y => at(mid, 1.72, [y, y + 1.42], SASH(3, 1))), at(mid, 1.3, [12.44, 14.1], SASH(2, 1)), at(1.1, 1.2, [0.3, 2.6], DOORD()), ...[3.42, 5.5].map(s => at(s, 1.06, [1.7, 3.44], SASH(1, 1))), ...[3.42, 5.5].map(s => at(s, 1.06, [0.36, 0.76], SASH(1, 1)))], (t, F) => {
    // the dark red strip: posts either side of its glass and panels between the floors
    for (const sg of [-1, 1]) slab(t, F.f, mid + sg * 0.93, 3.98, 0.12, 8.36, 0.16, C.panel, 0); for (const [a, z] of [[3.98, 4.9], [6.48, 7.7], [9.28, 10.5], [12.08, 12.34]]) slab(t, F.f, mid, a, 1.76, z - a, 0.12, C.panel, 0); for (const y of [4.98, 7.78, 10.58]) for (const x of [-0.5, 0.5]) slab(t, F.f, mid + x, y, 0.1, 1.42, 0.08, C.panel, -0.12);
    for (const s of c5) { for (const y of r5) slab(t, F.f, s, y[0] - 0.1, 1.2, 0.09, 0.12, C.hard, 0); slab(t, F.f, s, 12.76, 1.2, 0.09, 0.12, C.hard, 0); lightRow(t, F, s - 0.92, s + 0.92, 14.1, 14.56, 3, {frame: C.white, light: 'glass'}, 0); } longBand(t, F, 0, F.len, 3.62, 3.96, 0.22, C.white); for (const s of [3.42, 5.5]) { slab(t, F.f, s, 1.6, 1.24, 0.09, 0.12, C.iron, 0); slab(t, F.f, s, 0.26, 1.24, 0.09, 0.1, C.iron, 0); }
    longBand(t, F, 0, F.len, 14.62, 14.88, 0.3, C.white); slab(t, F.f, F.len / 2, 14.9, F.len - 0.1, 0.06, 0.05, C.iron, -0.06); slab(t, F.f, F.len / 2, 16.5, F.len, 0.36, 0.34, C.white, -1.3);
    slab(t, F.f, mid, 14.86, 1.9, 2.46, 1.4, C.white, -1.38); for (const x of [-0.42, 0.42]) { slab(t, F.f, mid + x, 15.06, 0.66, 1.7, 0.05, C.frame, 0.02); slab(t, F.f, mid + x, 15.14, 0.5, 1.54, 0.05, C.dark, 0.06); } for (const x of [1.0, 5.75]) { slab(t, F.f, x, 15.1, 1.3, 1.24, 0.06, C.frame, -1.3); slab(t, F.f, x, 15.18, 1.14, 1.08, 0.05, C.dark, -1.24); }
    slab(t, F.f, mid, 17.3, 0.05, 1.0, 0.05, C.iron, -0.5);
  });
  const N0 = L(0).N;
  raiseBoxes(b, raw, hipBoxes(P, boxes), [f7, f9, f1, f3, f5], {wall: C.h77, roof: C.slate, ledge: C.white, frame: C.frame, walls: [C.h77, C.h79, C.h81, C.h83, C.h85, C.h77, C.h81, C.h85]}, w => w.n[0] * N0[0] + w.n[1] * N0[1] > -0.9);
}
