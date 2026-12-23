import type {BuildingTools} from './cultural-builders';
import {disc, poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {gableWall, type V2} from './shell-gable-fit';
import {neckGable} from './neck-gable';
import {cells, faceWindow, front, pair, proud, stripesBetween, windowKinds} from './canal-monument-row-kit';
import {entablature, jambBlocks, quayRow, raiseRow, ribbon, stoop, urn, type RowSource} from './quay-row-kit';
import source from './binnenkant-18-26-footprints.json';

/**
 * Binnenkant 18-26 (monument ensemble Binnenkant / Prins Hendrikkade, 2026-12-22): nine houses on the Waalseilandsgracht from the
 * Kalkmarkt end down, 57 m of front.
 * Measured on rectified municipal panoramas (metres from the pavement; s from the viewer's left, 18 first):
 *  - TMX7316010203-001981_pano_0000_000531 / _000534 / _000535 (January 2021, from a boat 46 m off, bare trees, sun on the fronts)
 *    for the openings and gables, its camera height set by the street-level strips;
 *  - TMX7316010203-000354_pano_0001_000707 / _000709 / _000711 (July 2017, from a boat) for colour and the roof of 19;
 *  - b_20250108_1349_Track09_Sphere_00086 to _00096 (January 2025, 6 m) for the ground floors and stoops.
 * House by house:
 *  - 18: brown brick over a white pui with paired posts, many-paned sashes, bracketed cornice;
 *  - 19: red-brown brick with stone bands and arch fields, a mansard roof with one pedimented dormer;
 *  - 20: the same family, taller, a round-headed door and window, balustrade on its cornice; 19 and 20 share a stoop;
 *  - 21: dark brick with white aprons and keystones, a wide low arch into the cellar;
 *  - 22: brown brick, the white round-headed door case; 24: red-brown, a white door case with a fanlight, white cornice;
 *  - 23: striped gable of 1886 rising to a square top, round-headed ground floor with oak doors;
 *  - 25: tall brown neck gable with white claws; 26: the stone front, many-paned sashes and a balustrade.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {
  h18: 'brick', h19: 'pink', h20: 'ochre', h21: 'blue', h22: 'greyBrick', h23: 'bronze', h24: 'red', h25: 'green', h26: 'gold', band: 'sandstone',
  white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', oak: 'copper', slate: 'slate', iron: 'iron', door: 'white',
} as const satisfies Record<string, Col>;
const {SASH, DOOR, SHOP} = windowKinds(C.frame, C.dark);
const FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const round = (s: number, w: number, y: [number, number], o: Win['o']): Win => at(s, w, y, o, {head: {spring: y[1] - w * 0.48, seg: 5}});

export function buildBinnenkant1826(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-9, 4.2], [77.6, 84.1]), {L0, rings} = q;
  const X = [0.02, 6.19, 12.55, 18.84, 25.15, 31.76, 38.32, 44.9, 50.49, 56.81];
  const house = (n: number) => q.house(rings[n - 18], X[n - 18], X[n - 17]);

  // ---- 18: the white pui, many-paned sashes ----------------------------------------------------------------------------------
  const H18 = house(18), b18 = [1.2, 3.22, 5.05], paned = SASH(3, 5, {bar: 0.035});
  const f18 = front('w222', H18.L, [[6.1, C.white], [99, C.h18]], [
    ...cells(b18, 1.28, [pair(6.55, 9.0), pair(10.0, 12.4)], paned), ...cells(b18, 1.28, [pair(13.2, 14.95), pair(15.5, 17.1)], SASH(3, 4, {bar: 0.035})),
    at(0.85, 1.05, [2.0, 5.75], DOOR(2.75)), ...cells([2.85, 4.75], 1.35, [pair(2.35, 5.75)], SASH(2, 3)), ...cells([2.85, 4.75], 1.2, [pair(0.2, 1.3)], SASH(2, 1)),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 1.95, 2.1, 0.12, C.hard);
    for (const s of [0.14, 1.62, 1.95, 3.8, F.len - 0.2]) slab(t, F.f, s, 2.1, 0.22, 3.75, 0.13, C.white, 0);
    longBand(t, F, 0, F.len, 5.85, 6.05, 0.2, C.white); longBand(t, F, 0, F.len, 6.05, 6.25, 0.36, C.white);
    entablature(t, F, [17.5, 18.3, 18.9], C.white, {proj: 0.5, dentils: 0.45});
    stoop(t, F, 0.85, 2.0, 1.5, 1, {stone: C.hard, rail: C.iron});
  });

  // ---- 19: stone bands and arch fields under the mansard ----------------------------------------------------------------------
  const bands = (t: BuildingTools, F: Parameters<typeof stripesBetween>[1], ys: number[], wins: Win[]) => stripesBetween(t, F, ys.map(y => pair(y, y + 0.17)), wins, C.band);
  /** a segmental brick arch with its stone keystone and springers over an opening */
  const arch = (t: BuildingTools, F: Parameters<typeof stripesBetween>[1], s: number, y: number, w: number, rise: number) => {
    const N = 6, P = Array.from({length: N + 1}, (_, k): V2 => { const u = -1 + 2 * k / N; return [s + u * w / 2, y + rise * (1 - u * u)]; });
    ribbon(t, F, P, 0.3, 0.06, C.h24, 0);
    slab(t, F.f, s, y + rise - 0.03, 0.22, 0.4, 0.1, C.band, 0);
    for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 + 0.12), y - 0.08, 0.26, 0.24, 0.07, C.band, 0);
  };
  const H19 = house(19), b19 = [7.65, 9.5, 11.35].map(H19.e);
  const w19 = [...cells(b19, 1.18, [pair(6.1, 8.5), pair(9.65, 11.7)], SASH(1, 2)), ...cells([b19[0] - 0.2, b19[1] - 0.05], 1.25, [pair(2.1, 4.85)], SASH(1, 2)),
    at(H19.e(11.05), 1.25, [1.92, 4.85], DOOR(2.05)), at(H19.e(7.4), 1.7, [0.1, 1.35], SHOP(2)), at(H19.e(9.4), 1.0, [0.2, 1.1], SASH(2, 1))];
  const f19 = front('w222', H19.L, [[1.85, C.hard], [99, C.h19]], w19, (t, F) => {
    longBand(t, F, 0, F.len, 1.8, 1.96, 0.1, C.hard);
    bands(t, F, [3.0, 4.2, 7.0, 8.2, 10.5], w19);
    for (const y of [5.85, 9.35]) longBand(t, F, 0, F.len, y, y + 0.15, 0.1, C.band);
    for (const s of [b19[0] - 0.2, b19[1] - 0.05, H19.e(11.05)]) { arch(t, F, s, 4.92, 1.4, 0.42); poly(t, F.f, s, 4.92, [[-0.62, 0], [0.62, 0], [0.4, 0.28], [0, 0.4], [-0.4, 0.28]], 0.04, C.band, 0); }
    for (const s of b19) { arch(t, F, s, 8.56, 1.3, 0.16); slab(t, F.f, s, 11.74, 1.4, 0.18, 0.06, C.band, 0); }
    entablature(t, F, [12.6, 13.1, 13.65], C.white, {proj: 0.45, dentils: 0.4});
    // the pedimented dormer between two small ones on the mansard's front slope
    const s = H19.e(9.45);
    slab(t, F.f, s, 13.55, 1.55, 2.2, 1.6, C.white, -1.6); faceWindow(t, F, s, 13.65, 0.85, 1.55, 0, FD);
    slab(t, F.f, s, 15.75, 1.95, 0.16, 1.9, C.white, -1.7); poly(t, F.f, s, 15.91, [[-0.98, 0], [0.98, 0], [0, 0.55]], 1.8, C.white, -1.7);
    for (const x of [H19.e(7.7), H19.e(11.0)]) { slab(t, F.f, x, 13.6, 0.85, 1.2, 1.0, C.slate, -1.15); faceWindow(t, F, x, 13.65, 0.55, 0.9, -0.15, FD); }
    slab(t, F.f, 0.35, 13.5, 0.55, 5.2, 0.7, C.h19, -3.0);
    // the stoop 19 and 20 share
    stoop(t, F, H19.e(12.35), 1.85, 4.3, 1, {stone: C.hard, rail: C.iron}, 1.15);
  });

  // ---- 20: round heads, the balustraded cornice -------------------------------------------------------------------------------
  const H20 = house(20), b20 = [13.95, 15.8, 17.62].map(H20.e);
  const w20 = [...cells(b20, 1.2, [pair(14.65, 16.1)], SASH(2, 2)), ...cells(b20, 1.2, [pair(11.2, 13.45)], SASH(2, 2), 0.14), ...cells(b20, 1.2, [pair(6.95, 9.6)], SASH(1, 2)),
    round(b20[0], 1.36, [1.9, 5.6], SASH(2, 3)), ...b20.slice(1).map(s => round(s, 1.3, [2.4, 5.6], SASH(1, 2))), at(b20[1] - 0.15, 0.9, [0.55, 1.45], SASH(2, 1)), at(b20[2] - 0.05, 1.5, [0.1, 1.7], SHOP(2))];
  const f20 = front('w222', H20.L, [[2.0, C.hard], [99, C.h20]], w20, (t, F) => {
    longBand(t, F, 0, F.len, 1.95, 2.1, 0.1, C.hard);
    bands(t, F, [2.85, 3.75, 4.6, 7.6, 8.7, 11.9, 12.8, 15.2], w20);
    for (const y of [6.4, 10.75, 14.3]) longBand(t, F, 0, F.len, y, y + 0.17, 0.1, C.band);
    const ring = (s: number, y: number, r: number) => ribbon(t, F, Array.from({length: 9}, (_, k): V2 => [s - r * Math.cos(k * Math.PI / 8), y + r * Math.sin(k * Math.PI / 8)]), 0.3, 0.07, C.h24, 0);
    for (const s of b20) { ring(s, 4.95, 0.7); slab(t, F.f, s, 5.62, 0.24, 0.5, 0.12, C.band, 0); arch(t, F, s, 9.66, 1.3, 0.42); poly(t, F.f, s, 9.66, [[-0.58, 0], [0.58, 0], [0.38, 0.27], [0, 0.4], [-0.38, 0.27]], 0.04, C.band, 0); arch(t, F, s, 13.5, 1.3, 0.14); }
    entablature(t, F, [16.7, 17.8, 18.45], C.white, {proj: 0.55, dentils: 0.42});
    longBand(t, F, 0, F.len, 19.05, 19.15, 0.1, C.white, );
    for (let k = 0; k <= 16; k++) slab(t, F.f, 0.1 + k * (F.len - 0.2) / 16, 18.4, 0.07, 0.7, 0.07, C.white, 0);
    slab(t, F.f, F.len - 0.5, 18.4, 0.6, 1.7, 0.7, C.h20, -2.4);
  });

  // ---- 21: dark brick, white aprons and keystones --------------------------------------------------------------------------------
  const H21 = house(21), b21 = [20.25, 22.12, 24.02].map(H21.e);
  const f21 = front('w222', H21.L, [[2.6, C.hard], [99, C.h21]], [
    ...cells(b21, 1.38, [pair(7.2, 9.85), pair(11.1, 13.75), pair(15.1, 17.25)], SASH(1, 2), 0.12), ...cells(b21.slice(0, 2), 1.4, [pair(2.75, 6.15)], SASH(1, 2), 0.12),
    at(b21[2] - 0.1, 1.6, [2.1, 5.85], DOOR(2.75)), at(H21.e(21.1), 2.75, [0.08, 1.6], SHOP(3), {head: {spring: 1.35, segmental: true}}),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 2.5, 2.68, 0.14, C.hard);
    for (const s of b21) for (const y of [6.7, 10.6, 14.6]) {
      slab(t, F.f, s, y, 1.62, 0.42, 0.1, C.white, 0); slab(t, F.f, s, y + 0.3, 1.7, 0.14, 0.18, C.white, 0);
      for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.72, y - 0.2, 0.16, 0.3, 0.12, C.white, 0);
      slab(t, F.f, s, y - 0.3, 0.26, 0.34, 0.14, C.white, 0);
    }
    for (const s of b21) { slab(t, F.f, s, 17.3, 0.26, 0.36, 0.12, C.white, 0); }
    entablature(t, F, [17.95, 18.8, 19.3], C.white, {proj: 0.55});
    for (const s of [0.3, 2.35, 4.2, F.len - 0.3]) slab(t, F.f, s, 18.1, 0.26, 0.75, 0.32, C.white, 0);
    slab(t, F.f, 0.3, 19.0, 0.5, 1.0, 0.6, C.h21, -2);
    stoop(t, F, b21[2] - 0.1, 2.1, 1.7, 0, {stone: C.hard, rail: C.iron}, 0.5);
  });

  // ---- 22: the white round-headed door case -----------------------------------------------------------------------------------------
  const H22 = house(22), b22 = [26.62, 28.62, 30.55].map(H22.e), d22 = H22.e(26.35);
  const f22 = front('w222', H22.L, [[2.7, C.hard], [99, C.h22]], [
    ...cells(b22, 1.34, [pair(6.6, 8.9), pair(9.6, 11.5), pair(12.2, 14.1), pair(14.8, 16.5)], SASH(2, 2)), ...cells(b22.slice(1), 1.45, [pair(2.85, 5.9)], SASH(2, 2)),
    round(d22, 1.42, [2.05, 5.95], SASH(2, 2, {back: C.dark})), at(b22[1], 1.3, [0.1, 1.95], SHOP(1)), at(b22[2], 1.2, [0.1, 1.95], SHOP(2)),
  ], (t, F) => {
    longBand(t, F, 1.6, F.len, 2.62, 2.78, 0.12, C.hard);
    for (const sg of [-1, 1]) slab(t, F.f, d22 + sg * 0.95, 2.05, 0.42, 3.95, 0.16, C.white, 0);
    ribbon(t, F, Array.from({length: 9}, (_, k): V2 => [d22 - 0.74 * Math.cos(k * Math.PI / 8), 5.25 + 0.74 * Math.sin(k * Math.PI / 8)]), 0.2, 0.18, C.white, 0);
    slab(t, F.f, d22, 6.12, 2.45, 0.2, 0.2, C.white, 0); slab(t, F.f, d22, 6.32, 2.65, 0.16, 0.4, C.white, 0);
    entablature(t, F, [17.2, 18.2, 18.85], C.white, {proj: 0.6, dentils: 0.4});
    drawHoistBeam(t, F, b22[1], 18.9, {c: C.white, reach: 0.95, out: 0, hood: {pitch: 40, half: 0.28}});
    stoop(t, F, d22, 2.05, 2.3, 1, {stone: C.hard, rail: C.iron}, 1.2);
  });

  // ---- 23: the striped gable -----------------------------------------------------------------------------------------------------------
  const H23 = house(23), b23 = [33.0, 35.0, 37.0].map(H23.e), a23 = b23[1];
  const w23 = [...b23.slice(0, 2).map(s => round(s, 1.36, [2.9, 5.95], SASH(1, 2))), round(b23[2] - 0.1, 1.42, [1.9, 5.95], DOOR(2.75)),
    ...cells(b23, 1.32, [pair(7.1, 9.85), pair(11.35, 13.95)], SASH(2, 2)), at(b23[0] - 0.05, 1.5, [0.1, 2.0], DOOR()), at(b23[1] + 0.05, 1.0, [0.7, 1.9], SASH(2, 1))];
  const f23 = front('w222', H23.L, [[2.45, C.hard], [99, C.h23]], w23, (t, F) => {
    longBand(t, F, 0, F.len, 2.4, 2.56, 0.12, C.hard);
    bands(t, F, [3.6, 5.1, 8.1, 9.2, 12.2, 13.3], w23);
    for (const y of [6.45, 10.75, 14.25]) longBand(t, F, 0, F.len, y, y + 0.18, 0.12, C.band);
    for (const s of b23) { const c = s === b23[2] ? s - 0.1 : s; ribbon(t, F, Array.from({length: 9}, (_, k): V2 => [c - 0.72 * Math.cos(k * Math.PI / 8), 5.28 + 0.72 * Math.sin(k * Math.PI / 8)]), 0.26, 0.08, C.h24, 0); slab(t, F.f, c, 5.95, 0.24, 0.4, 0.13, C.band, 0);
      for (const y of [9.92, 14.0]) slab(t, F.f, s, y, 1.6, 0.16, 0.08, C.band, 0); }
    for (const sg of [-1, 1]) slab(t, F.f, b23[2] - 0.1 + sg * 0.33, 1.98, 0.58, 2.6, 0.06, C.oak, -0.2);
    // straight sides to a square top with a moulded cap, stone stripes across, the hoist light and its beam
    const half = (y: number) => (y < 19.4 ? 3.26 - (3.26 - 1.12) * (y - 14.5) / 4.9 : 1.12 - 0.3 * (y - 19.4) / 1.4);
    gableWall(t, F.f, [[0.02, 14.2], [F.len - 0.02, 14.2], [F.len - 0.02, 14.6], [a23 + 1.12, 19.4], [a23 + 0.82, 20.8], [a23 - 0.82, 20.8], [a23 - 1.12, 19.4], [0.02, 14.6]], 0.35, C.h23, 0.05);
    for (const y of [15.6, 16.5, 17.6, 18.6]) for (const sg of [-1, 1]) {
      const h = half(y + 0.2) - 0.02, in0 = y < 17 ? 0.75 : 0;
      slab(t, F.f, a23 + sg * (h + in0) / 2, y, h - in0, 0.2, 0.05, C.band, 0.05);
    }
    for (const sg of [-1, 1]) ribbon(t, F, sg < 0 ? [[0.02, 14.6], [a23 - 1.12, 19.4], [a23 - 0.82, 20.8]] : [[a23 + 0.82, 20.8], [a23 + 1.12, 19.4], [F.len - 0.02, 14.6]], 0.16, 0.46, C.band, -0.3);
    slab(t, F.f, a23, 19.35, 2.3, 0.18, 0.12, C.band, 0.05); slab(t, F.f, a23, 20.75, 2.05, 0.3, 0.62, C.band, -0.4); disc(t, F.f, a23, 21.1, 0.45, 0.4, C.band, -0.35);
    faceWindow(t, F, a23, 15.4, 0.95, 1.2, 0.05, FD);
    drawHoistBeam(t, F, a23, 17.9, {c: C.iron, reach: 0.9, out: 0.05, hood: {pitch: 40, half: 0.25}});
    stoop(t, F, b23[2] - 0.15, 1.9, 2.3, -1, {stone: C.hard, rail: C.iron}, 1.2);
  });

  // ---- 24: red-brown, the white door case ------------------------------------------------------------------------------------------------
  const H24 = house(24), b24 = [39.55, 41.6, 43.65].map(H24.e), d24 = H24.e(39.42);
  const f24 = front('w222', H24.L, [[2.6, C.hard], [99, C.h24]], [
    ...cells(b24, 1.4, [pair(6.25, 8.85), pair(9.65, 12.1), pair(12.75, 14.5), pair(15.1, 16.95)], SASH(2, 2)), ...cells([41.28, 43.42].map(H24.e), 1.5, [pair(2.7, 5.7)], SASH(2, 3)),
    at(d24, 1.35, [0.95, 5.55], DOOR(3.2)), at(H24.e(42.5), 3.5, [0.08, 1.95], SHOP(4)),
  ], (t, F) => {
    for (const sg of [-1, 1]) slab(t, F.f, d24 + sg * 0.84, 0.95, 0.24, 4.75, 0.16, C.white, 0);
    slab(t, F.f, d24, 5.62, 2.0, 0.3, 0.2, C.white, 0); slab(t, F.f, d24, 5.92, 2.2, 0.18, 0.42, C.white, 0);
    // the fanlight's rays
    for (const a of [30, 60, 90, 120, 150]) ribbon(t, F, [[d24, 4.3], [d24 + 0.58 * Math.cos(a * Math.PI / 180), 4.3 + 0.95 * Math.sin(a * Math.PI / 180)]], 0.03, 0.04, C.white, -0.18);
    longBand(t, F, 1.95, F.len, 2.5, 2.66, 0.12, C.hard);
    entablature(t, F, [17.4, 18.5, 19.1], C.white, {proj: 0.6});
    for (const s of [0.25, 2.3, 4.35, F.len - 0.25]) slab(t, F.f, s, 18.1, 0.26, 0.5, 0.34, C.white, 0);
    slab(t, F.f, b24[1], 19.0, 1.0, 0.9, 1.4, C.white, -1.5); poly(t, F.f, b24[1], 19.9, [[-0.65, 0], [0.65, 0], [0, 0.45]], 1.5, C.white, -1.55);
    drawHoistBeam(t, F, b24[1], 19.35, {c: C.white, reach: 0.95, out: 0, hood: {pitch: 40, half: 0.26}});
    stoop(t, F, d24, 0.95, 1.9, 0, {stone: C.hard}, 0.6);
  });

  // ---- 25: the tall neck gable ---------------------------------------------------------------------------------------------------------------
  const H25 = house(25), b25 = [45.98, 47.85, 49.55].map(H25.e), a25 = b25[1];
  const f25 = front('w222', H25.L, [[2.6, C.hard], [99, C.h25]], [
    ...cells(b25, 1.32, [pair(7.5, 9.45), pair(10.3, 12.05), pair(12.8, 14.5), pair(15.4, 17.0), pair(17.95, 19.25)], SASH(2, 2)),
    ...cells(b25.slice(0, 2), 1.4, [pair(2.8, 6.75)], SASH(3, 6, {bar: 0.035})), at(b25[2], 1.25, [2.0, 6.75], DOOR(3.0)), at(b25[0], 1.4, [0.1, 2.0], DOOR()), at(b25[1], 1.3, [0.9, 2.2], SASH(2, 1)),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 2.5, 2.66, 0.12, C.hard);
    longBand(t, F, 0, F.len, 19.62, 19.78, 0.12, C.white);
    neckGable(t, proud(F.f), {x0: 0.04, x1: F.len - 0.04, axis: a25, neckHalf: 1.08, shoulderY: 19.75, clawTopY: 21.75, corniceY: 21.95, corniceH: 0.24, corniceHalf: 1.36, apexY: 23.15, crown: 'segment', footScroll: false}, {wall: C.white, neck: C.h25, trim: C.white});
    for (const sg of [-1, 1]) { disc(t, F.f, sg < 0 ? 0.5 : F.len - 0.5, 20.1, 0.4, 0.28, C.white, -0.05); disc(t, F.f, a25 + sg * 1.24, 21.7, 0.24, 0.22, C.white, 0); }
    urn(t, F, a25, 23.1, 0.5, 0.24, C.white, 0);
    faceWindow(t, F, a25, 19.85, 1.1, 1.0, 0.05, FD);
    drawHoistBeam(t, F, a25, 21.45, {c: C.white, reach: 0.95, out: 0.05, hood: {pitch: 40, half: 0.26}});
    stoop(t, F, b25[2] - 0.05, 2.0, 1.7, -1, {stone: C.hard, rail: C.iron}, 1.15);
  });

  // ---- 26: the stone front ---------------------------------------------------------------------------------------------------------------------
  const H26 = house(26), b26 = [51.7, 53.68, 55.68].map(H26.e), many = SASH(5, 6, {bar: 0.03}), sg12 = 0.12;
  const f26 = front('w222', H26.L, [[2.55, C.hard], [99, C.h26]], [
    ...cells(b26, 1.34, [pair(7.55, 10.15), pair(11.15, 13.0)], many, sg12), ...cells(b26, 1.34, [pair(13.95, 15.7)], SASH(5, 5, {bar: 0.03}), sg12),
    ...cells([b26[0] - 0.1, b26[1] + 0.05], 1.42, [pair(2.7, 6.15)], SASH(5, 7, {bar: 0.03}), sg12), at(b26[2], 1.35, [2.0, 6.15], DOOR(2.85)), at(b26[0] - 0.05, 1.35, [0.45, 1.5], SASH(3, 2)),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 2.45, 2.62, 0.14, C.hard);
    for (const s of [0.16, F.len - 0.16]) slab(t, F.f, s, 2.62, 0.3, 14.7, 0.08, C.h26, 0);
    // the carved hood over the middle first-floor light, the plain sills
    slab(t, F.f, b26[1], 6.55, 2.2, 0.2, 0.3, C.h26, 0); poly(t, F.f, b26[1], 6.75, [[-0.95, 0], [0.95, 0], [0.55, 0.32], [0, 0.5], [-0.55, 0.32]], 0.14, C.h26, 0);
    for (const y of [10.95, 13.75]) for (const s of b26) slab(t, F.f, s, y, 1.6, 0.14, 0.12, C.h26, 0);
    entablature(t, F, [16.5, 17.2, 17.8], C.h26, {proj: 0.5});
    // the attic: a plain middle, balusters either side
    slab(t, F.f, F.len / 2, 17.75, 2.3, 1.75, 0.3, C.h26, -0.32); slab(t, F.f, F.len / 2, 19.5, 2.6, 0.2, 0.5, C.h26, -0.4);
    for (const sg of [-1, 1]) {
      const c = F.len / 2 + sg * 2.05;
      slab(t, F.f, c, 17.75, 1.85, 0.2, 0.3, C.h26, -0.32); slab(t, F.f, c, 18.75, 1.85, 0.2, 0.34, C.h26, -0.34);
      for (let k = 0; k < 6; k++) slab(t, F.f, c - 0.7 + k * 0.28, 17.95, 0.13, 0.8, 0.13, C.h26, -0.24);
      slab(t, F.f, F.len / 2 + sg * (F.len / 2 - 0.2), 17.75, 0.4, 1.3, 0.4, C.h26, -0.36); urn(t, F, F.len / 2 + sg * (F.len / 2 - 0.2), 19.05, 0.7, 0.24, C.h26, -0.16);
    }
    drawHoistBeam(t, F, b26[1], 18.5, {c: C.white, reach: 0.9, out: -0.02});
    stoop(t, F, b26[2], 2.0, 2.0, -1, {stone: C.hard, rail: C.iron}, 1.2);
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 12, eaves: 18.5, ridge: 21.2, run: 3.2, rear: 12},
    1: {depth: 11, eaves: 13.3, ridge: 17.2, run: 1.7, rear: 9},
    2: {depth: 14, eaves: 18.2, ridge: 18.4, run: 1.0, rear: 11},
    3: {depth: 14, eaves: 19.0, ridge: 20.6, run: 4.0, rear: 11},
    4: {depth: 14, eaves: 18.5, ridge: 20.0, run: 4.0, rear: 11},
    5: {depth: 14, eaves: 14.3, ridge: 19.2, across: true, acrossOnFront: true, rear: 11},
    6: {depth: 14, eaves: 18.8, ridge: 20.2, run: 4.0, rear: 11},
    7: {depth: 14, eaves: 19.6, ridge: 21.8, across: true, acrossOnFront: true, rear: 11},
    8: {depth: 14, eaves: 17.6, ridge: 19.4, run: 4.0, rear: 11},
  }, {walls: [C.h18, C.h19, C.h20, C.h21, C.h22, C.h23, C.h24, C.h25, C.h26], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.door, C.door, C.door, C.door, C.door, null, C.door, C.door, C.door]}, [f18, f19, f20, f21, f22, f23, f24, f25, f26], [L0]);
}
