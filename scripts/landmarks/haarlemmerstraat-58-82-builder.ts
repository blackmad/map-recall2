import type {BuildingTools} from './cultural-builders';
import {disc, letters, poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {gableWall, type V2} from './shell-gable-fit';
import {cells, faceWindow, front, pair, stripesBetween, windowKinds} from './canal-monument-row-kit';
import {archBand, dormer, entablature, fan, quayRow, raiseRow, ribbon, shopFrame, urn, type RowSource} from './quay-row-kit';
import source from './haarlemmerstraat-58-82-footprints.json';

/**
 * Haarlemmerstraat 58-82 (building coverage block F, 2026-12-22): thirteen narrow shop houses on the north side, 69 m of front, with
 * live shops on the street floor (David's yes of 22 December 2026).
 * Measured on rectified municipal panoramas (metres from the pavement; s from the viewer's left, 82 first):
 *  - TMX7316010203-002620_pano_0006_000025, _28, _30, _32, _33, _34, _36 (June 2022, 5.5 m, sun on the fronts). House widths
 *    against BAG show the fronts 1.16 times as far off as the map puts them; every measure is corrected for that;
 *  - TMX7316010203-002531_pano_0002_000005 / _000006 (April 2022, from the Buiten Brouwersstraat side, 17-22 m) for the tops of 58-64.
 * House by house, from the left:
 *  - 82: red brick of the 1890s, two balconies in the middle bay, stone heads; 80: purple-red with white bands, keystones and a dormer;
 *  - 78: green-grey painted, a mansard light; 76: brown brick, cornice with a hoist dormer; 74: its yellow twin with white blocks;
 *  - 72: brown, a loft light in the white frieze; 68-70: black, five bays, two round-topped dormers;
 *  - 66: neck gable with white scrolls; the slice beside it with a gable stone; 64: tall, a white swept top with a cartouche;
 *  - 62: grey painted, "ANNO 1745" in the frieze under a carved crest; 60: yellow brick with green tiles, a big hoist dormer;
 *  - 58: brown brick, wide white cornice, blue-grey shop floor with urns.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {
  h82: 'red', h80: 'pink', h78: 'green', h76: 'brick', yellow: 'ochre', brown: 'greyBrick', black: 'blue', h62: 'gold', h58: 'bronze',
  white: 'stone', hard: 'concrete', grey: 'sandstone', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron', door: 'white', tile: 'copper',
} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD} = windowKinds(C.dark, C.dark);
const TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
/** a live shop from s0 to s1 */
const shop = (s0: number, s1: number, y0: number, y1: number, sign?: [number, number], out = 0.12): Win => retailBay((s0 + s1) / 2, s1 - s0, [y0, y1], sign ? {signs: {main: {y0: sign[0], y1: sign[1], outM: out}}} : {});

export function buildHaarlemmerstraat5882(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-64.6, -17.8], [-1.4, 10.0]), {L0, P, settle} = q;
  // BAG panden 0..10 = 58, 60, 62, 64, 66, 68, 72, 74, 78, 80, 82; 74 is two houses, 64 has the narrow slice beside 66
  const rings = [...q.rings], cut76 = 23.1, cut64 = 45.6;
  rings[7] = settle([P(17.37, 0.19), P(cut76, 0.185), P(cut76, -20.3), P(17.37, -20.6)]);
  rings[11] = settle([P(cut76, 0.185), P(28.85, 0.17), P(28.85, -15.9), P(cut76, -20.3)]);
  rings[3] = settle([P(cut64, 0.1), P(51.55, 0.11), P(51.55, -14.2), P(cut64, -14.2)]);
  rings[12] = settle([P(44.63, 0.09), P(cut64, 0.1), P(cut64, -14.2), P(44.63, -14.2)]);
  const rail = (t: BuildingTools, F: Parameters<typeof longBand>[1], s: number, y: number, w: number, deep: number, h = 0.85) => {
    slab(t, F.f, s, y - 0.14, w + 0.1, 0.14, deep, C.hard, 0);
    for (let k = 0; k <= Math.round(w / 0.17); k++) slab(t, F.f, s - w / 2 + k * w / Math.round(w / 0.17), y, 0.03, h, 0.03, C.iron, deep - 0.08);
    slab(t, F.f, s, y + h, w + 0.04, 0.05, 0.05, C.iron, deep - 0.09);
    for (const sg of [-1, 1]) slab(t, F.f, s + sg * w / 2, y + h, 0.04, 0.05, deep - 0.05, C.iron, 0);
  };

  // ---- 82: red brick, balconies -----------------------------------------------------------------------------------------------
  const H82 = q.house(rings[10], 0, 5.89), b82 = [1.6, 3.0, 4.72], sm = 0.12;
  const f82 = front('w203', H82.L, [[3.85, C.white], [99, C.h82]], [
    ...cells([b82[0], b82[2]], 0.98, [pair(4.35, 6.35), pair(6.95, 8.7)], SASH(1, 2), sm), at(b82[1], 1.05, [4.0, 6.35], DOOR(1.75)), at(b82[1], 1.05, [6.9, 8.7], SASH(2, 2), {head: {spring: 8.57, segmental: true}}),
    ...cells([b82[0], b82[2]], 1.0, [pair(10.0, 11.75)], SASH(1, 2)), at(b82[1], 1.05, [10.0, 12.2], SASH(2, 2)),
    shop(0.62, 4.75, 0.12, 2.5, [2.64, 3.26]), at(5.27, 0.72, [0.1, 2.45], DOOR(2.0)),
  ], (t, F) => {
    shopFrame(t, F, [2.55, 3.35, 3.85], [[0.32, 0.5], [4.85, 0.16], [5.72, 0.2]], {pier: C.white, fascia: C.white, cornice: C.white});
    for (const s of b82) for (const y of [6.4, 8.72]) { archBand(t, F, s, y - 0.04, 1.1, 0.16, C.yellow, 0.22); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.66, y - 0.18, 0.24, 0.3, 0.07, C.grey, 0); }
    for (const [s, y] of [[b82[0], 11.8], [b82[1], 12.25], [b82[2], 11.8]]) { fan(t, F, s, y, 1.05, C.yellow); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.62, y - 0.1, 0.2, 0.34, 0.07, C.grey, 0); if (s !== b82[1]) slab(t, F.f, s, 9.82, 1.15, 0.12, 0.14, C.grey, 0); }
    rail(t, F, b82[1], 4.0, 1.75, 0.8); rail(t, F, b82[1], 6.9, 1.75, 0.8);
    for (const sg of [-1, 1]) for (const y of [5.9, 3.4]) slab(t, F.f, b82[1] + sg * 0.75, y + (y > 5 ? 0.2 : 0.1), 0.2, 0.66, 0.55, C.grey, 0);
    longBand(t, F, 0, F.len, 13.05, 13.25, 0.16, C.grey);
    for (const s of [0.25, F.len - 0.25]) { slab(t, F.f, s, 9.0, 0.5, 4.5, 0.12, C.h82, 0); slab(t, F.f, s, 13.4, 0.56, 0.14, 0.45, C.grey, -0.28); }
    drawHoistBeam(t, F, b82[1], 12.75, {c: C.iron, reach: 1.0, out: 0});
  });

  // ---- 80: white bands and keystones --------------------------------------------------------------------------------------------
  const H80 = q.house(rings[9], 5.89, 11.82), b80 = [7.22, 8.78, 10.35].map(H80.e);
  const w80 = cells(b80, 1.12, [pair(5.35, 7.1), pair(8.2, 9.95), pair(11.2, 12.65)], SASH(1, 2));
  const f80 = front('w203', H80.L, [[4.3, C.yellow], [99, C.h80]], [...w80, shop(0.62, 5.3, 0.12, 3.6, [4.22, 4.83])], (t, F) => {
    shopFrame(t, F, [4.1, 4.95, 5.2], [], {pier: C.white, fascia: C.white, cornice: C.white});
    for (const s of [0.3, F.len - 0.3]) { slab(t, F.f, s, 0.02, 0.5, 1.35, 0.1, C.iron, 0); slab(t, F.f, s, 4.6, 0.5, 0.8, 0.45, C.white, 0); }
    slab(t, F.f, F.len / 2, 3.18, 4.7, 0.1, 0.1, C.white, 0); for (const y of [3.45, 3.7, 3.95]) slab(t, F.f, F.len / 2, y, 4.7, 0.07, 0.07, C.white, 0);
    stripesBetween(t, F, [5.9, 6.8, 8.7, 9.65, 11.75].map(y => pair(y, y + 0.17)), w80, C.white);
    for (const y of [7.98, 11.0]) longBand(t, F, 0, F.len, y, y + 0.18, 0.12, C.white);
    for (const s of b80) for (const y of [7.12, 9.97]) { archBand(t, F, s, y, 1.24, 0.34, C.h82, 0.24); slab(t, F.f, s, y + 0.3, 0.26, 0.46, 0.16, C.white, 0); }
    for (const s of [0.18, 2.12, 3.7, F.len - 0.18]) slab(t, F.f, s, 11.18, 0.24, 1.8, 0.08, C.h80, 0);
    entablature(t, F, [12.95, 13.7, 14.2], C.white, {proj: 0.7, t0: 0.12, t1: F.len - 0.12});
    for (const s of [0.21, F.len - 0.21]) { slab(t, F.f, s, 12.9, 0.34, 1.5, 0.74, C.h80, 0); slab(t, F.f, s, 14.4, 0.4, 0.12, 0.75, C.white, -0.05); }
    dormer(t, F, b80[1], 14.2, 1.35, 1.45, TRIM);
  });

  // ---- 78: green-grey, French balconies, the mansard light ---------------------------------------------------------------------------
  const H78 = q.house(rings[8], 11.82, 17.37), b78 = [12.85, 14.55, 16.25].map(H78.e);
  const f78 = front('w203', H78.L, [[3.0, C.hard], [99, C.h78]], [
    ...cells([b78[0], b78[2]], 1.18, [pair(5.85, 7.8), pair(8.95, 10.9)], SASH(2, 1)), ...cells([b78[1]], 1.18, [pair(5.75, 7.85), pair(8.85, 10.95)], SASH(2, 1)), shop(0.5, 5.05, 0.12, 2.95, [3.18, 3.64]),
  ], (t, F) => {
    shopFrame(t, F, [3.0, 4.95, 5.4], [[0.24, 0.42], [5.31, 0.4]], {pier: C.hard, fascia: C.white, cornice: C.hard}, {proj: 0.2});
    for (const s of [b78[0], b78[2]]) for (const y of [5.85, 8.95]) { slab(t, F.f, s, y + 0.06, 1.05, 0.55, 0.05, C.white, -0.1); slab(t, F.f, s, y - 0.12, 1.36, 0.12, 0.14, C.hard, 0); slab(t, F.f, s, y + 0.95, 1.2, 0.05, 0.05, C.white, 0.05); }
    for (const y of [5.75, 8.85]) rail(t, F, b78[1], y, 1.25, 0.2);
    for (const y of [8.4, 11.55]) for (const s of [0.12, 1.88, 3.58, F.len - 0.12]) poly(t, F.f, s, y, [[-0.09, 0], [0.09, 0], [0.03, 0.18], [0.12, 0.36], [-0.12, 0.36], [-0.03, 0.18]], 0.06, C.iron, 0);
    entablature(t, F, [11.75, 12.4, 12.75], C.white, {proj: 0.45});
    dormer(t, F, F.len / 2 + 0.2, 12.7, 3.6, 1.15, TRIM, {lights: 4, out: 0.0, flat: true});
  });

  // ---- 76 and 74: the same house twice, brown and yellow -------------------------------------------------------------------------------
  const H76 = q.house(rings[7], 17.37, cut76), b76 = [18.62, 20.35, 22.05].map(H76.e), rows76 = [pair(4.25, 5.95), pair(6.8, 8.5), pair(9.6, 10.95)];
  const f76 = front('w203', H76.L, [[3.95, C.hard], [99, C.h76]], [...cells(b76, 1.24, rows76, SASH(2, 2)), shop(0.42, 5.3, 0.12, 3.1, [3.18, 3.67])], (t, F) => {
    shopFrame(t, F, [3.15, 3.7, 3.95], [[0.2, 0.36], [F.len - 0.18, 0.34]], {pier: C.hard, fascia: C.hard, cornice: C.hard}, {proj: 0.2});
    for (const s of b76) for (const [y0, y1] of rows76) { fan(t, F, s, y1, 1.24, C.h82, 0.28); slab(t, F.f, s, y0 - 0.13, 1.42, 0.12, 0.13, C.hard, 0); }
    entablature(t, F, [11.6, 12.4, 12.95], C.white, {proj: 0.75});
    dormer(t, F, b76[1], 12.95, 1.35, 1.25, TRIM, {out: 0.0}); drawHoistBeam(t, F, b76[1], 14.2, {c: C.white, reach: 1.3, out: -0.3});
  });
  const H74 = q.house(rings[11], cut76, 28.85), b74 = [24.15, 25.9, 27.75].map(H74.e), wd = [1.0, 1.24, 1.0], rows74 = [pair(4.25, 5.85), pair(6.8, 8.4), pair(9.55, 11.0)];
  const w74 = b74.flatMap((s, i) => cells([s], wd[i], rows74, SASH(2, 2)));
  const f74 = front('w203', H74.L, [[3.95, C.hard], [99, C.yellow]], [...w74, shop(0.42, 4, 0.12, 3.1, [3.18, 3.67]), at(4.72, 0.95, [0.1, 3.0], DOOR(2.35))], (t, F) => {
    shopFrame(t, F, [3.15, 3.7, 3.95], [[0.2, 0.36], [4.12, 0.18], [F.len - 0.24, 0.42]], {pier: C.hard, fascia: C.hard, cornice: C.hard}, {proj: 0.2});
    stripesBetween(t, F, [4.7, 5.4, 7.2, 7.9, 9.95, 10.6].map(y => pair(y, y + 0.16)), w74, C.white);
    b74.forEach((s, i) => { for (const [, y1] of rows74) { archBand(t, F, s, y1 + 0.04, wd[i] + 0.1, 0.24, C.h82, 0.16); slab(t, F.f, s, y1 + 0.2, 0.24, 0.42, 0.18, C.white, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * (wd[i] / 2 + 0.12), y1 - 0.08, 0.2, 0.2, 0.12, C.white, 0); } });
    for (const y of [6.35, 9.0]) for (const s of [1.92, 3.72]) disc(t, F.f, s, y + 0.1, 0.17, 0.09, C.iron, 0);
    for (const y of [6.6, 9.3]) longBand(t, F, 0, F.len, y, y + 0.09, 0.07, C.hard);
    rail(t, F, b74[1], 9.55, 1.2, 0.16, 0.7);
    entablature(t, F, [11.7, 12.6, 13.1], C.white, {proj: 0.75}); for (let k = -3; k <= 3; k++) disc(t, F.f, b74[1] + k * 0.2, 12.05, 0.11 - Math.abs(k) * 0.012, 0.12, C.white, 0.05);
    dormer(t, F, b74[1], 13.1, 1.35, 1.25, TRIM, {out: 0.0}); drawHoistBeam(t, F, b74[1], 14.35, {c: C.white, reach: 1.3, out: -0.3});
  });

  // ---- 72: the loft light in the frieze ---------------------------------------------------------------------------------------------------
  const H72 = q.house(rings[6], 28.85, 32.97), b72 = [29.95, 31.85].map(H72.e);
  const f72 = front('w203', H72.L, [[3.8, C.white], [99, C.brown]], [...cells(b72, 1.2, [pair(4.5, 6.45), pair(7.35, 9.15)], SASHD(1, 2)), at(1.95, 1.02, [10.0, 11.45], SASH(2, 1)), shop(1.35, 3.85, 0.12, 3.35, [3.43, 3.62]), at(0.68, 0.85, [0.1, 3.3], DOOR(2.3))], (t, F) => {
    shopFrame(t, F, [3.4, 3.65, 3.85], [[0.14, 0.2], [1.2, 0.18], [F.len - 0.12, 0.2]], {pier: C.white, fascia: C.white, cornice: C.white});
    for (const s of b72) for (const [y0, y1] of [[4.5, 6.45], [7.35, 9.15]]) { fan(t, F, s, y1, 1.2, C.brown); slab(t, F.f, s, y0 - 0.15, 1.42, 0.14, 0.13, C.white, 0); }
    for (const sg of [-1, 1]) { const x0 = sg < 0 ? 0 : 2.6, x1 = sg < 0 ? 1.3 : F.len; longBand(t, F, x0, x1, 10.65, 11.55, 0.1, C.white); slab(t, F.f, 1.95 + sg * 0.6, 9.85, 0.14, 1.75, 0.12, C.white, 0); }
    slab(t, F.f, 1.95, 9.8, 1.34, 0.12, 0.16, C.white, 0);
    longBand(t, F, 0, F.len, 11.55, 12.3, 0.16, C.white); longBand(t, F, 0, F.len, 12.3, 12.55, 0.4, C.white); longBand(t, F, 0, F.len, 12.55, 12.85, 0.7, C.white);
    drawHoistBeam(t, F, 1.95, 12.9, {c: C.white, reach: 0.9, out: 0});
  });

  // ---- 68-70: black, five bays ------------------------------------------------------------------------------------------------------------------
  const H68 = q.house(rings[5], 32.97, 40.42), b68 = [33.85, 35.3, 36.75, 38.25, 39.65].map(H68.e), rows68 = [pair(3.75, 5.4), pair(6.15, 7.8)];
  const f68 = front('w203', H68.L, [[3.5, C.white], [99, C.black]], [...cells(b68, 0.98, rows68, SASH(2, 2)), shop(0.38, 3.9, 0.12, 2.95, [3.03, 3.32]), shop(4.2, 7.05, 0.12, 2.95, [3.03, 3.32])], (t, F) => {
    shopFrame(t, F, [3.0, 3.35, 3.55], [[0.18, 0.3], [4.05, 0.24], [F.len - 0.18, 0.3]], {pier: C.white, fascia: C.iron, cornice: C.white});
    for (const s of b68) for (const [y0, y1] of rows68) { fan(t, F, s, y1, 0.98, C.black, 0.24); slab(t, F.f, s, y0 - 0.1, 1.12, 0.1, 0.12, C.white, 0); }
    entablature(t, F, [8.2, 8.95, 9.5], C.white, {proj: 0.6}); for (let k = 0; k < 6; k++) disc(t, F.f, 0.25 + k * (F.len - 0.5) / 5, 8.42, 0.09, 0.05, C.white, 0.06);
    for (const s of [2.5, 5.5]) { dormer(t, F, s, 9.45, 1.25, 1.25, TRIM, {round: true, deep: 2.2}); drawHoistBeam(t, F, s, 11.0, {c: C.white, reach: 1.2, out: -0.3}); }
  });

  // ---- 66: the neck gable with scrolls -------------------------------------------------------------------------------------------------------------
  const H66 = q.house(rings[4], 40.42, 44.63), a66 = 2.1;
  const f66 = front('w203', H66.L, [[3.55, C.white], [99, C.brown]], [...cells([1.12, 3.06], 1.32, [pair(3.75, 5.5)], SASHD(3, 3)), ...cells([a66 - 0.62, a66 + 0.62], 1.16, [pair(6.4, 7.95)], SASHD(3, 2)), shop(0.38, 2.75, 0.12, 2.9, [2.98, 3.32]), at(3.4, 0.85, [0.1, 2.85], DOOR(2.35))], (t, F) => {
    shopFrame(t, F, [2.95, 3.35, 3.6], [[0.18, 0.3], [2.86, 0.16], [F.len - 0.16, 0.26]], {pier: C.white, fascia: C.white, cornice: C.white});
    slab(t, F.f, a66, 6.26, 2.6, 0.14, 0.14, C.white, 0); for (const s of [1.12, 3.06]) slab(t, F.f, s, 3.6, 1.5, 0.12, 0.12, C.white, 0);
    fan(t, F, a66, 7.97, 2.4, C.brown);
    const side: V2[] = [[2.08, 9.25], [1.75, 9.4], [1.4, 9.75], [1.12, 10.3], [0.95, 10.95], [0.88, 11.7]];
    const L = side.map(([d, y]): V2 => [a66 - d, y]), R = side.slice().reverse().map(([d, y]): V2 => [a66 + d, y]);
    const cap = Array.from({length: 9}, (_, k): V2 => [a66 - 0.62 * Math.cos(k * Math.PI / 8), 12.05 + 0.5 * Math.sin(k * Math.PI / 8)]);
    gableWall(t, F.f, [[0.02, 8.6], [F.len - 0.02, 8.6], [F.len - 0.02, 9.2], ...R.slice().reverse(), [a66 + 0.88, 12.05], ...cap.slice().reverse(), [a66 - 0.88, 12.05], ...L.slice().reverse(), [0.02, 9.2]], 0.35, C.brown, 0.05);
    ribbon(t, F, L, 0.14, 0.42, C.white, -0.28); ribbon(t, F, R, 0.14, 0.42, C.white, -0.28); ribbon(t, F, cap, 0.14, 0.5, C.white, -0.3);
    for (const sg of [-1, 1]) { slab(t, F.f, a66 + sg * 0.85, 11.7, 0.42, 0.42, 0.45, C.white, -0.28); const s = a66 + sg * 1.88; disc(t, F.f, s, 9.62, 0.27, 0.3, C.white, -0.18); disc(t, F.f, s - sg * 0.03, 9.62, 0.12, 0.36, C.white, -0.18); slab(t, F.f, s, 9.15, 0.44, 0.24, 0.32, C.white, -0.18); }
    faceWindow(t, F, a66, 9.1, 0.86, 1.15, 0.05, {frame: C.frame, dark: C.dark});
    drawHoistBeam(t, F, a66, 11.35, {c: C.white, reach: 1.1, out: 0.05});
  });
  // the slice of 64 beside it: a door, a gable stone, two small lights
  const HS = q.house(rings[12], 44.63, cut64);
  const fs = front('w203', HS.L, [[3.4, C.white], [99, C.brown]], [at(0.5, 0.72, [0.1, 2.35], DOOR()), at(0.5, 0.62, [4.85, 6.45], SASH(2, 2)), at(0.5, 0.62, [8.1, 9.7], SASH(2, 2))], (t, F) => {
    slab(t, F.f, 0.5, 4.0, 0.42, 0.6, 0.06, C.grey, 0); disc(t, F.f, 0.5, 4.32, 0.14, 0.09, C.h82, 0); longBand(t, F, 0, F.len, 10.75, 10.9, 0.14, C.grey);
  });

  // ---- 64: tall, the white swept top --------------------------------------------------------------------------------------------------------------------
  const H64 = q.house(rings[3], cut64, 51.55), b64 = [46.85, 48.6, 50.3].map(H64.e), a64 = b64[1], three = SASH(3, 3);
  const f64 = front('w203', H64.L, [[4.4, C.white], [99, C.brown]], [
    ...cells(b64, 1.2, [pair(4.85, 7.0), pair(8.1, 10.3)], three), ...cells([b64[0], b64[2]], 1.2, [pair(11.15, 13.0), pair(14.35, 16.05)], three), ...cells([a64], 1.2, [pair(10.95, 13.35), pair(14.15, 16.2)], SASH(2, 3)),
    at(0.62, 0.82, [0.1, 2.9], DOOR(2.3)), shop(1.25, 5.6, 0.12, 2.9, [3.09, 3.71]),
  ], (t, F) => {
    shopFrame(t, F, [2.95, 3.85, 4.4], [[0.12, 0.2], [1.14, 0.18], [F.len - 0.16, 0.3]], {pier: C.white, fascia: C.white, cornice: C.white}, {proj: 0.5});
    for (const s of b64) for (const y of [7.02, 10.32, 13.02, 16.07]) if (!(s === a64 && y > 13)) { fan(t, F, s, y, 1.2, C.brown, 0.28); slab(t, F.f, s, y - (y < 8 ? 2.29 : y < 11 ? 2.34 : 1.97 - (y > 16 ? 0.13 : 0)), 1.36, 0.1, 0.12, C.hard, 0); }
    rail(t, F, a64, 10.95, 1.25, 0.32);
    const top: V2[] = [[2.95, 18.5], [1.9, 18.5], [1.55, 18.7], [1.25, 19.15], [1.0, 19.6], [0.6, 19.95], [0, 20.25]];
    const E0 = [...top.map(([d, y]): V2 => [Math.max(0.02, a64 - d), y]), ...top.slice(0, -1).reverse().map(([d, y]): V2 => [Math.min(F.len - 0.02, a64 + d), y])];
    gableWall(t, F.f, [[0.02, 16.6], [F.len - 0.02, 16.6], ...E0.slice().reverse()], 0.35, C.white, 0.05);
    longBand(t, F, 0, F.len, 16.55, 16.85, 0.22, C.white);
    ribbon(t, F, E0.map(([s, y]): V2 => [s, y - 0.3]), 0.28, 0.3, C.white, 0.05); ribbon(t, F, E0, 0.2, 0.75, C.white, -0.3);
    for (const sg of [-1, 1]) { for (const [d, y, r] of [[2.35, 17.55, 0.42], [1.45, 17.95, 0.34], [2.6, 18.05, 0.2]]) disc(t, F.f, a64 + sg * d, y, r, 0.16, C.white, 0.05); ribbon(t, F, [[a64 + sg * 0.85, 17.1], [a64 + sg * 1.0, 18.2], [a64 + sg * 0.75, 19.0]].sort((p, r) => (sg > 0 ? r[1] - p[1] : p[1] - r[1])) as V2[], 0.18, 0.18, C.white, 0.05); }
    faceWindow(t, F, a64, 17.85, 0.95, 0.95, 0.05, {frame: C.frame, dark: C.dark});
    poly(t, F.f, a64, 16.5, [[-0.95, 0.95], [-0.8, 0.2], [-0.4, 0.02], [0, 0], [0.4, 0.02], [0.8, 0.2], [0.95, 0.95]], 0.3, C.white, 0.05); slab(t, F.f, a64, 17.45, 2.0, 0.16, 0.42, C.white, 0.05);
    urn(t, F, a64, 20.3, 0.55, 0.26, C.white, 0); drawHoistBeam(t, F, a64, 19.2, {c: C.white, reach: 1.2, out: 0.05});
  });

  // ---- 62: grey, ANNO 1745 -------------------------------------------------------------------------------------------------------------------------------------
  const H62 = q.house(rings[2], 51.55, 57.26), b62 = [52.62, 54.4, 56.2].map(H62.e), fine = SASH(4, 4, {bar: 0.03});
  const f62 = front('w203', H62.L, [[4.3, C.iron], [99, C.h62]], [...cells(b62, 1.3, [pair(4.55, 6.8), pair(7.55, 9.75), pair(10.3, 12.35), pair(13.25, 14.85)], fine), at(0.72, 0.85, [0.1, 3.0], DOOR(2.35)), shop(1.5, 5.4, 0.12, 3.1, [3.29, 3.91])], (t, F) => {
    shopFrame(t, F, [3.15, 4.05, 4.3], [[0.14, 0.22], [1.32, 0.24], [F.len - 0.14, 0.22]], {pier: C.iron, fascia: C.iron, cornice: C.iron}, {proj: 0.2});
    for (const s of b62) for (const y of [4.55, 7.55, 10.3, 13.25]) slab(t, F.f, s, y - 0.12, 1.42, 0.12, 0.12, C.white, 0);
    longBand(t, F, 0, F.len, 15.35, 15.55, 0.3, C.white); longBand(t, F, 0, F.len, 15.55, 16.55, 0.12, C.white); longBand(t, F, 0, F.len, 16.55, 16.95, 0.34, C.white); longBand(t, F, 0, F.len, 16.95, 17.25, 0.6, C.white);
    letters(t, F.f, 'ANNO', b62[0], 15.85, 0.15, 0.055, 0.02, C.dark); letters(t, F.f, '1745', b62[2], 15.85, 0.15, 0.055, 0.02, C.dark);
    faceWindow(t, F, b62[1], 15.68, 1.15, 0.62, 0.12, {frame: C.frame, dark: C.dark}); for (const s of [1.95, 3.75, 0.15, F.len - 0.15]) slab(t, F.f, s, 15.5, 0.26, 1.05, 0.2, C.white, 0.05);
    for (const s of [0.15, F.len - 0.15]) slab(t, F.f, s, 15.0, 0.24, 0.5, 0.3, C.white, 0);
    // the carved crest: a middle piece between two scrolls
    const m = b62[1]; poly(t, F.f, m, 17.25, [[-0.75, 0], [0.75, 0], [0.5, 0.55], [0.55, 1.1], [0.2, 1.75], [-0.35, 1.8], [-0.55, 1.1], [-0.5, 0.55]], 0.3, C.white, 0.1);
    for (const sg of [-1, 1]) { ribbon(t, F, sg < 0 ? [[m - 2.0, 17.25], [m - 1.4, 17.55], [m - 0.6, 17.6]] : [[m + 0.6, 17.6], [m + 1.4, 17.55], [m + 2.0, 17.25]], 0.28, 0.25, C.white, 0.12); disc(t, F.f, m + sg * 1.55, 17.72, 0.32, 0.26, C.white, 0.12); disc(t, F.f, m + sg * 1.05, 17.72, 0.22, 0.26, C.white, 0.12); }
  });

  // ---- 60: yellow brick, green tiles, the hoist dormer ------------------------------------------------------------------------------------------------------------
  const H60 = q.house(rings[1], 57.26, 63.33), b60 = [58.5, 60.25, 62.0].map(H60.e), rows60 = [pair(4.55, 6.45), pair(7.55, 9.45), pair(10.55, 12.55)];
  const w60 = cells(b60, 1.08, rows60, SASHD(1, 2, {bar: 0.07}));
  const f60 = front('w203', H60.L, [[4.3, C.yellow], [99, C.yellow]], [...w60, shop(0.5, 4.2, 0.12, 3.2, [3.28, 3.52]), at(4.95, 0.9, [0.1, 3.2], DOOR(2.35))], (t, F) => {
    shopFrame(t, F, [3.25, 3.4, 3.5], [[0.24, 0.42], [4.35, 0.2], [F.len - 0.32, 0.56]], {pier: C.hard, fascia: C.iron, cornice: C.hard}, {proj: 0.16});
    longBand(t, F, 0, F.len, 4.22, 4.4, 0.16, C.hard);
    for (const s of b60) {
      for (const y of [6.62, 9.62]) { slab(t, F.f, s, y + 0.08, 1.06, 0.52, 0.04, C.tile, 0); slab(t, F.f, s, y + 0.68, 1.36, 0.14, 0.22, C.hard, 0); for (let k = -2; k <= 2; k++) disc(t, F.f, s + k * 0.2, y + 0.34, 0.07, 0.06, C.yellow, 0); }
      archBand(t, F, s, 12.72, 1.16, 0.58, C.h82, 0.26); poly(t, F.f, s, 12.72, Array.from({length: 9}, (_, k): V2 => [0.54 * Math.cos(k * Math.PI / 8), 0.54 * Math.sin(k * Math.PI / 8)]), 0.05, C.tile, 0); disc(t, F.f, s, 12.95, 0.14, 0.08, C.yellow, 0);
    }
    stripesBetween(t, F, [6.62, 9.62].map(y => pair(y, y + 0.14)), w60, C.h82); longBand(t, F, 0, F.len, 13.75, 13.95, 0.08, C.h82);
    for (const [x0, x1] of [[0, b60[1] - 1.05], [b60[1] + 1.05, F.len]]) longBand(t, F, x0, x1, 14.45, 14.6, 0.14, C.hard); for (const s of [0.42, F.len - 0.42]) { slab(t, F.f, s, 14.5, 0.84, 0.45, 0.5, C.yellow, -0.42); slab(t, F.f, s, 14.95, 0.92, 0.12, 0.6, C.hard, -0.47); }
    const m = b60[1]; slab(t, F.f, m, 14.1, 2.1, 2.3, 2.2, C.yellow, -2.15); slab(t, F.f, m, 16.4, 2.7, 0.16, 2.6, C.white, -2.2); poly(t, F.f, m, 16.56, [[-1.35, 0], [1.35, 0], [1.15, 0.75], [-1.15, 0.75]], 2.5, C.white, -2.2);
    faceWindow(t, F, m, 14.35, 1.15, 1.8, 0.05, {frame: C.dark, dark: C.dark}); slab(t, F.f, m, 14.15, 1.4, 0.14, 0.2, C.hard, 0.05); drawHoistBeam(t, F, m, 16.15, {c: C.iron, reach: 1.1, out: 0.05});
  });

  // ---- 58: brown brick, the wide cornice, blue-grey shop floor -----------------------------------------------------------------------------------------------------------
  const H58 = q.house(rings[0], 63.33, 69.02), b58 = [64.4, 66.15, 67.9].map(H58.e), rows58 = [pair(4.7, 6.55), pair(7.55, 9.35), pair(10.2, 11.6)];
  const f58 = front('w203', H58.L, [[4.55, C.grey], [99, C.h58]], [...cells(b58, 1.28, rows58.slice(0, 2), SASH(1, 2)), ...cells(b58, 1.28, [rows58[2]], SASH(2, 1)), shop(0.42, 4.05, 0.12, 3.55, [3.63, 4.12]), at(4.75, 0.9, [0.1, 3.4], DOOR(2.5))], (t, F) => {
    shopFrame(t, F, [3.6, 4.15, 4.55], [[0.2, 0.34], [4.18, 0.2], [F.len - 0.22, 0.38]], {pier: C.grey, fascia: C.grey, cornice: C.grey}, {proj: 0.4});
    for (const s of [0.22, F.len - 0.22]) { slab(t, F.f, s, 4.0, 0.4, 0.6, 0.46, C.grey, 0); urn(t, F, s, 4.6, 0.75, 0.19, C.grey, 0.24); }
    for (const s of b58) for (const [y0, y1] of rows58) { fan(t, F, s, y1, 1.28, C.h82, 0.28); slab(t, F.f, s, y0 - 0.12, 1.42, 0.12, 0.12, C.white, 0); }
    entablature(t, F, [12.3, 13.4, 14.1], C.white, {proj: 0.75, dentils: 0.32}); drawHoistBeam(t, F, b58[1], 14.15, {c: C.white, reach: 1.0, out: 0});
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 13, eaves: 13.7, ridge: 15.6, run: 4, rear: 11}, 1: {depth: 13, eaves: 14.5, ridge: 16.0, run: 4, rear: 11}, 2: {depth: 13, eaves: 16.8, ridge: 17.6, run: 4, rear: 12},
    3: {depth: 13, eaves: 16.65, ridge: 18.4, across: true, acrossOnFront: true, rear: 12}, 4: {depth: 11, eaves: 8.7, ridge: 11.2, across: true, acrossOnFront: true, rear: 8},
    5: {depth: 13, eaves: 9.2, ridge: 12.2, run: 4.2, rear: 8}, 6: {depth: 13, eaves: 12.5, ridge: 13.6, run: 4, rear: 9.5}, 7: {depth: 13, eaves: 12.6, ridge: 14.4, run: 4, rear: 10},
    8: {depth: 13, eaves: 12.5, ridge: 14.2, run: 1.6, rear: 10}, 9: {depth: 13, eaves: 13.9, ridge: 15.6, run: 4, rear: 10.5}, 10: {depth: 13, eaves: 13.35, ridge: 13.5, run: 1, rear: 10},
    11: {depth: 13, eaves: 12.8, ridge: 14.4, run: 4, rear: 10}, 12: {depth: 11, eaves: 10.95, ridge: 11.0, run: 1, rear: 9},
  }, {walls: [C.h58, C.yellow, C.h62, C.brown, C.brown, C.black, C.brown, C.h76, C.h78, C.h80, C.h82, C.yellow, C.brown], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.door]},
  [f82, f80, f78, f76, f74, f72, f68, f66, fs, f64, f62, f60, f58], [L0]);
}
