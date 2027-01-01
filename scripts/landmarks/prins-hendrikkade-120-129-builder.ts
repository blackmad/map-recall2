import type {BuildingTools} from './cultural-builders';
import {awning, disc, letters, poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, type P2, type Win} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {gableWall, type V2} from './shell-gable-fit';
import {neckGable} from './neck-gable';
import {cantedBayOn} from './canted-bay-kit';
import {along, cells, dateStone, faceWindow, front, gableEndsOn, line, nearestRing, onFront, pair, proud, windowKinds, type Line} from './canal-monument-row-kit';
import {entablature, friezeLight, jambBlocks, stoop} from './quay-row-kit';
import source from './prins-hendrikkade-120-129-footprints.json';

/**
 * Prins Hendrikkade 120-129 (monument ensemble Binnenkant / Prins Hendrikkade, 2026-12-22): the ten houses between the Buiten
 * Bantammerstraat and the Schippersstraat side, one straight front of 56 m on the quay opposite the Oosterdok.
 * Measured on rectified municipal panoramas (metres from the pavement; s from the viewer's left, 129 first):
 *  - b_20250108_1041_Track08_Sphere_00145 / _00148 / _00152 / _00154 (January 2025, 16-18 m, square on, bare trees);
 *  - TMX7316010203-002546_pano_0002_002572 / _002576 (April 2022, 25 m, sun on the fronts) for colour and for 129;
 *  - b_20250108_1041_Track08_Sphere_00140 and TMX7316010203-002037_pano_0000_000163 for 120's side.
 * House by house:
 *  - 129: the sandstone-coloured front, three bays of many-paned sashes, carved hood over the first floor's middle light,
 *    deep frieze and cornice with a round-headed crest;
 *  - 128: brown brick, white pui, five storeys under a panelled white frieze;
 *  - 127: blue-black painted, the middle bay's stacked hoist doors under white lintels between small side lights;
 *  - 126: grey painted front with a three-sided oriel, the outline of an old spout gable with its disc drawn on the plaster;
 *  - 125: low black-brown house, white cornice with dentils, the round-headed hoist dormer in a dark pantile roof;
 *  - 124: black-brown neck gable, white scrolls and crest, the middle row of hoist windows, a gable stone;
 *  - 123: purple-brown brick, white pui and entablature, tall main-floor windows (Hotel Mansion);
 *  - 122: grey hardstone pui, five storeys, the frieze with three oeils-de-boeuf and the tilted hoist beam;
 *  - 121: "1675", red-brown neck gable under a white pediment with white festoons, the burgundy awning of Cafe Pollux;
 *  - 120: black with white blocks and sill bands, round the corner on the Buiten Bantammerstraat, six bays.
 * Roofs: houseShells, one roof per house; the rear wings are flat. Rear walls are inferred (no panorama reaches the court).
 */
const C = {
  h120: 'blue', h121: 'pink', h122: 'ochre', h123: 'greyBrick', h124: 'copper', h125: 'bronze', h126: 'green', h127: 'sandstone',
  h128: 'brick', h129: 'gold', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', cloth: 'red', iron: 'iron', ink: 'white',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]};
const {SASH, DOOR, SHOP} = windowKinds(C.frame, C.dark);
const FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
/** basement lights in a hardstone plinth */
const cellar = (ss: number[], w: number, y1 = 0.95): Win[] => ss.map(s => at(s, w, [0.12, y1], SASH(2, 1)));

export function buildPrinsHendrikkade120129(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  // BAG draws a 9 cm stub at the front corner of 127 and 126: without it both party walls run on one line
  const rings = raw0.nativeRings.map(r => r.filter((p, k) => { const q = r[(k + 1) % r.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.12; }));
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const L0 = line([44.108, 31.491], [2.497, -6.528]), LS = line([2.497, -6.528], [-7.9, 5.3]);
  // party lines along the front (BAG)
  const X = [0, 6.33, 11.45, 16.38, 21.3, 26.21, 31.22, 37.43, 43.68, 50.05, L0.L];
  const house = (n: number) => { const k = 129 - n, s0 = X[k]; return {L: line(along(L0, s0), along(L0, X[k + 1])), s0, len: X[k + 1] - s0, e: (s: number) => s - s0}; };

  // BAG panden 0..9 = 120..129
  const shells = houseShells(feet, raw0.surfacePand, rings, {a: L0.A, n: L0.N}, {
    0: {depth: 15.8, eaves: 17.7, ridge: 17.9, run: 1.0},
    1: {depth: 12, eaves: 14.9, ridge: 16.9, across: true, acrossOnFront: true, rear: 8},
    2: {depth: 12, eaves: 18.1, ridge: 20.1, run: 3.2, backEaves: 17.6, rear: 9},
    3: {depth: 14.3, eaves: 15.9, ridge: 17.9, run: 3.0, rear: 10},
    4: {depth: 14, eaves: 13.8, ridge: 15.3, across: true, acrossOnFront: true, rear: 10},
    5: {depth: 14, eaves: 12.8, ridge: 15.8, across: true, acrossOnFront: true, rear: 10},
    6: {depth: 14, eaves: 15.6, ridge: 15.8, run: 1.0, rear: 11},
    7: {depth: 14, eaves: 15.5, ridge: 16.6, run: 3.0, rear: 12},
    8: {depth: 14, eaves: 17.1, ridge: 17.3, run: 1.0, rear: 12},
    9: {depth: 16, eaves: 18.3, ridge: 19.3, run: 3.0, rear: 10},
  });
  const partyWall = isParty(shells.party);
  const src: Src = {...raw0, surfacePand: shells.pands, surfaces: shells.surfaces as Surface[]};

  // ---- 129: the sandstone-coloured front ------------------------------------------------------------------------------------
  const H129 = house(129), b129 = [1.02, 3.05, 5.08];
  const f129 = front('n47', H129.L, [[1.9, C.hard], [99, C.h129]], [
    ...cellar([3.05, 5.08], 1.2, 1.3),
    at(1.15, 1.2, [1.3, 5.5], DOOR(3.0)), ...cells(b129.slice(1), 1.22, [pair(2.05, 5.5)], SASH(4, 7, {bar: 0.035})),
    ...cells(b129, 1.22, [pair(6.6, 8.7), pair(9.5, 11.15), pair(12.0, 13.65), pair(14.5, 15.85)], SASH(4, 5, {bar: 0.035})),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 1.9, 2.02, 0.12, C.hard);
    // the carved hood on two consoles over the middle light, the bands under the storeys
    for (const s of [2.15, 3.95]) slab(t, F.f, s, 5.35, 0.24, 0.55, 0.26, C.h129, 0);
    slab(t, F.f, 3.05, 5.9, 2.3, 0.16, 0.36, C.h129, 0);
    poly(t, F.f, 3.05, 6.06, [[-0.85, 0], [0.85, 0], [0.5, 0.26], [0, 0.4], [-0.5, 0.26]], 0.16, C.h129, 0);
    slab(t, F.f, 3.05, 8.86, 1.9, 0.2, 0.18, C.h129, 0);
    for (const y of [11.4, 13.9]) longBand(t, F, 0, F.len, y, y + 0.14, 0.09, C.h129);
    for (const s of [0.16, F.len - 0.16]) slab(t, F.f, s, 2.0, 0.3, 14.3, 0.08, C.h129, 0);
    longBand(t, F, 0, F.len, 16.3, 16.5, 0.2, C.h129);
    longBand(t, F, 0, F.len, 17.55, 17.8, 0.3, C.h129);
    longBand(t, F, 0, F.len, 17.8, 18.35, 0.5, C.h129);
    for (const s of [0.3, F.len - 0.3]) slab(t, F.f, s, 18.35, 0.55, 0.45, 0.5, C.h129, -0.35);
    const crest: V2[] = [[2.0, 18.3], [4.1, 18.3], [4.1, 19.0], ...Array.from({length: 9}, (_, k): V2 => [3.05 + 0.92 * Math.cos(Math.PI * k / 8), 19.15 + 0.95 * Math.sin(Math.PI * k / 8)]), [2.0, 19.0]];
    gableWall(t, F.f, crest, 0.35, C.h129, 0.1);
    slab(t, F.f, 3.05, 19.2, 0.34, 0.34, 0.08, C.white, 0.1);
    stoop(t, F, 1.15, 1.3, 1.7, 0, {stone: C.hard, rail: C.iron}, 0.8);
  });

  // ---- 128: brown brick, the panelled white frieze ---------------------------------------------------------------------------
  const H128 = house(128), b128 = [7.2, 8.8, 10.4].map(H128.e);
  const f128 = front('n47', H128.L, [[1.5, C.hard], [4.3, C.white], [99, C.h128]], [
    ...cells(b128, 1.1, [pair(4.6, 6.8), pair(7.75, 9.4), pair(10.2, 12.0)], SASH(1, 2)),
    ...cells([b128[0], b128[2]], 1.1, [pair(13.0, 14.4)], SASH(1, 2)), at(b128[1], 1.1, [12.5, 14.4], SASH(2, 1)),
    at(b128[0], 1.0, [0.95, 4.0], DOOR(2.35)), ...cells(b128.slice(1), 1.2, [pair(1.7, 4.0)], SHOP(1, [1.7])), ...cellar([b128[1], b128[2]], 1.1),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 4.12, 4.4, 0.16, C.white);
    stoop(t, F, b128[0], 0.95, 1.3, 0, {stone: C.hard, rail: C.iron}, 0.7);
    entablature(t, F, [15.35, 16.75, 17.35], C.white, {proj: 0.45});
    for (const s of b128) slab(t, F.f, s, 15.85, 0.95, 0.42, 0.1, C.hard, 0);
  });

  // ---- 127: the hoist doors under white lintels -------------------------------------------------------------------------------
  const H127 = house(127), m127 = H127.e(13.8), s127 = [12.28, 15.42].map(H127.e);
  const f127 = front('n47', H127.L, [[1.0, C.hard], [4.0, C.white], [99, C.h127]], [
    ...cells([m127], 1.34, [pair(4.2, 5.95), pair(6.25, 8.4), pair(8.8, 10.95), pair(11.4, 13.35)], SASH(2, 1, {bars: [0.9]})),
    ...cells(s127, 0.56, [pair(4.5, 5.6), pair(7.0, 8.0), pair(9.5, 10.45), pair(11.7, 12.7)], SASH(1, 1)),
    at(H127.e(12.12), 0.95, [0.1, 3.5], DOOR(2.7)), at(H127.e(13.18), 0.95, [0.9, 3.5], SASH(2, 3)), at(H127.e(14.95), 2.1, [1.05, 3.5], SHOP(3, [1.6])),
  ], (t, F) => {
    for (const y of [5.98, 8.45, 11.0, 13.4]) slab(t, F.f, m127, y, 1.46, 0.26, 0.07, C.white, 0);
    for (const y of [6.95, 9.55, 12.1]) slab(t, F.f, m127, y, 1.4, 0.05, 0.12, C.frame, 0);
    longBand(t, F, 0, F.len, 3.68, 4.02, 0.16, C.white);
    for (const s of [0.1, F.len - 0.1]) slab(t, F.f, s, 0, 0.18, 4.4, 0.14, C.white, 0);
    entablature(t, F, [13.95, 15.0, 15.7], C.white, {proj: 0.42});
    drawHoistBeam(t, F, m127, 15.75, {c: C.white, reach: 0.9, out: 0.0, hood: {pitch: 40, half: 0.3}});
  });

  // ---- 126: the grey front with its oriel and drawn spout gable ----------------------------------------------------------------
  const H126 = house(126), o126 = H126.e(18.1), r126 = H126.e(20.15);
  const f126 = front('n47', H126.L, [[2.6, C.hard], [99, C.h126]], [
    at(r126, 0.98, [2.95, 5.45], SASH(2, 3)), at(r126, 0.98, [6.6, 8.85], SASH(1, 2)), at(r126, 0.98, [9.85, 12.1], SASH(1, 2)),
    at(H126.e(18.0), 2.0, [10.75, 12.05], SASH(3, 1)), at(H126.e(18.0), 1.02, [12.85, 14.55], SASH(2, 2)), at(H126.e(20.1), 0.55, [13.75, 14.55], SASH(1, 1)),
    at(H126.e(18.05), 0.95, [0.06, 1.95], DOOR()), at(H126.e(20.1), 0.75, [0.06, 1.95], DOOR()), ...cells([17.0, 19.15].map(H126.e), 0.4, [pair(0.65, 1.55)], SASH(1, 3)),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 2.5, 2.66, 0.1, C.hard);
    cantedBayOn(t, F.f, {plan: {t: o126, base: 2.5, front: 1.45, out: 0.6}, body: [2.75, 10.15],
      windows: [{y0: 3.0, y1: 5.45, cols: 2, rows: 3, sideCols: 1, out: 0.02}, {y0: 6.6, y1: 8.95, cols: 1, rows: 2, sideCols: 1, out: 0.02}],
      bands: [{y: 5.75, h: 0.16, d: 0.08}, {y: 10.0, h: 0.26, d: 0.14}], colours: {wall: C.h126, trim: C.h126, glass: 'glass', frame: C.frame}});
    // the outline of the old spout gable in raised plaster, its disc over the cornice
    const a = H126.e(18.05);
    for (const sg of [-1, 1]) poly(t, F.f, a, 0, sg > 0 ? [[1.52, 13.4], [1.7, 13.4], [0.34, 16.2], [0.16, 16.2]] : [[-1.7, 13.4], [-1.52, 13.4], [-0.16, 16.2], [-0.34, 16.2]], 0.1, C.h126, 0);
    disc(t, F.f, a, 16.5, 0.4, 0.3, C.h126, -0.1);
    slab(t, F.f, a, 15.6, 0.6, 0.6, 0.25, C.h126, -0.1);
    longBand(t, F, 0, F.len, 13.5, 13.6, 0.05, C.hard);
    longBand(t, F, 0, F.len, 15.35, 15.75, 0.16, C.h126);
  });

  // ---- 125: the low house with its round-headed hoist dormer --------------------------------------------------------------------
  const H125 = house(125), b125 = [21.98, 23.5, 24.98].map(H125.e);
  const f125 = front('n47', H125.L, [[1.95, C.hard], [99, C.h125]], [
    ...cells(b125, 1.08, [pair(6.1, 8.7), pair(9.4, 10.8)], SASH(2, 2)),
    at(b125[0], 1.08, [1.3, 5.4], DOOR(2.45)), ...cells(b125.slice(1), 1.08, [pair(2.1, 5.4)], SASH(1, 2)), ...cellar(b125.slice(1), 1.0),
  ], (t, F) => {
    entablature(t, F, [11.4, 12.2, 12.95], C.white, {proj: 0.5, dentils: 0.4});
    const s = b125[1];
    slab(t, F.f, s, 12.9, 1.15, 1.05, 1.6, C.white, -1.5);
    disc(t, F.f, s, 13.95, 0.575, 1.6, C.white, -1.5);
    faceWindow(t, F, s, 13.0, 0.62, 1.05, 0.1, FD);
    drawHoistBeam(t, F, s, 14.62, {c: C.white, reach: 0.75, out: 0, hood: {pitch: 40, half: 0.26}});
    stoop(t, F, b125[0], 1.3, 1.4, 1, {stone: C.hard, rail: C.iron});
  });

  // ---- 124: the black-brown neck gable -------------------------------------------------------------------------------------------
  const H124 = house(124), b124 = [27.2, 28.72, 30.24].map(H124.e), a124 = b124[1];
  const f124 = front('n47', H124.L, [[2.05, C.hard], [99, C.h124]], [
    ...cells([b124[0], b124[2]], 1.08, [pair(6.2, 8.5), pair(9.4, 10.95), pair(11.85, 13.1)], SASH(1, 2)),
    ...cells([a124], 1.08, [pair(6.2, 8.5), pair(9.0, 10.95), pair(11.45, 13.1)], SASH(2, 2)),
    at(b124[0], 1.08, [1.35, 5.2], DOOR(2.4)), ...cells(b124.slice(1), 1.08, [pair(2.2, 5.2)], SASH(1, 2)), ...cellar(b124.slice(1), 1.05, 1.5),
  ], (t, F) => {
    const g = {...F, f: proud(F.f)};
    neckGable(t, g.f, {x0: 0.02, x1: F.len - 0.02, axis: a124, neckHalf: 0.72, shoulderY: 13.8, clawTopY: 15.7, corniceY: 15.85, corniceH: 0.2, corniceHalf: 0.92, apexY: 16.65, crown: 'segment', footScroll: false}, {wall: C.h124, neck: C.h124, trim: C.white});
    // the white rim along the claws, the scrolls on the shoulders, the crest's vase
    for (const sg of [-1, 1] as const) {
      const edge = sg < 0 ? 0.02 : F.len - 0.02, neck = a124 + sg * 0.72, N = 8;
      const P = Array.from({length: N + 1}, (_, k): V2 => { const u = k / N * Math.PI / 2; return [edge + (neck - edge) * Math.sin(u), 13.8 + 1.9 * (1 - Math.cos(u))]; });
      const q = P.map(([x, y], k): V2 => { const u = k / N * Math.PI / 2; return [x - sg * -0.12 * Math.sin(u), y + 0.12 * Math.cos(u)]; });
      const ring = [...P, ...q.reverse()], ar = ring.reduce((m, p, i) => { const n = ring[(i + 1) % ring.length]; return m + p[0] * n[1] - n[0] * p[1]; }, 0);
      poly(t, F.f, 0, 0, ar < 0 ? ring.reverse() : ring, 0.25, C.white, -0.12);
      disc(t, F.f, edge - sg * 0.36, 14.24, 0.32, 0.22, C.white, -0.1);
      slab(t, F.f, edge - sg * 0.36, 13.8, 0.66, 0.2, 0.24, C.white, -0.1);
    }
    disc(t, F.f, a124, 16.85, 0.26, 0.24, C.white, -0.1);
    slab(t, F.f, a124, 16.3, 0.42, 0.5, 0.24, C.white, -0.1);
    faceWindow(t, F, a124, 13.75, 0.58, 0.85, 0.05, FD);
    drawHoistBeam(t, F, a124, 15.25, {c: C.white, reach: 0.8, out: 0.05, hood: {pitch: 40, half: 0.26}});
    slab(t, F.f, a124, 5.62, 0.58, 0.4, 0.06, C.white, 0);
    stoop(t, F, b124[0], 1.35, 1.3, 1, {stone: C.hard, rail: C.iron});
  });

  // ---- 123: purple-brown brick, the white pui and entablature --------------------------------------------------------------------
  const H123 = house(123), b123 = [32.35, 34.26, 36.18].map(H123.e);
  const f123 = front('n47', H123.L, [[5.0, C.white], [99, C.h123]], [
    ...cells(b123, 1.36, [pair(5.45, 8.65)], SASH(1, 2)), ...cells(b123, 1.36, [pair(9.5, 11.05), pair(11.8, 13.5)], SASH(2, 2)),
    at(b123[1], 1.5, [1.2, 4.5], DOOR(2.55)), ...cells([b123[0], b123[2]], 1.5, [pair(1.7, 4.5)], SHOP(1, [1.85])), ...cellar([b123[0], b123[2]], 1.4),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 1.45, 1.6, 0.1, C.white);
    for (const s of [0.18, (b123[0] + b123[1]) / 2, (b123[1] + b123[2]) / 2, F.len - 0.18]) slab(t, F.f, s, 0, 0.32, 4.7, 0.1, C.white, 0);
    longBand(t, F, 0, F.len, 4.7, 4.88, 0.18, C.white); longBand(t, F, 0, F.len, 4.88, 5.05, 0.3, C.white);
    for (const s of b123) for (const y of [5.32, 9.36, 11.66]) slab(t, F.f, s, y, 1.5, 0.12, 0.12, C.white, 0);
    entablature(t, F, [14.15, 15.2, 16.0], C.white, {proj: 0.52, dentils: 0.4});
    drawHoistBeam(t, F, b123[1], 16.05, {c: C.white, reach: 0.8, out: 0.0, hood: {pitch: 30, half: 0.28}});
    slab(t, F.f, 0.3, 15.9, 0.55, 1.6, 0.6, C.h123, -3.4);
    letters(t, F.f, 'MANSION', b123[1], 4.12, 0.02, 0.03, 0.02, C.ink);
    stoop(t, F, b123[1], 1.2, 1.7, 0, {stone: C.hard, rail: C.iron}, 0.7);
  });

  // ---- 122: the grey hardstone pui, the frieze with three oeils-de-boeuf -----------------------------------------------------------
  const H122 = house(122), b122 = [38.58, 40.45, 42.35].map(H122.e);
  const f122 = front('n47', H122.L, [[5.45, C.hard], [99, C.h122]], [
    ...cells(b122, 1.14, [pair(5.85, 9.0)], SASH(2, 4)), ...cells(b122, 1.14, [pair(10.4, 12.6)], SASH(2, 3)),
    ...cells([b122[0], b122[2]], 1.14, [pair(13.7, 15.2)], SASH(2, 2)), at(b122[1], 1.14, [13.4, 15.2], SASH(2, 1)),
    ...cells(b122.slice(0, 2), 1.14, [pair(2.1, 4.8)], SASH(2, 2)), at(b122[2], 1.14, [1.3, 4.8], DOOR(2.35)), ...cellar(b122.slice(0, 2), 1.1),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 1.75, 1.95, 0.12, C.hard);
    longBand(t, F, 0, F.len, 5.3, 5.62, 0.2, C.hard);
    for (const s of [0.24, (b122[0] + b122[1]) / 2, (b122[1] + b122[2]) / 2, F.len - 0.24]) slab(t, F.f, s, 1.95, 0.44, 3.2, 0.09, C.hard, 0);
    for (const s of b122) for (const y of [10.28, 13.28]) slab(t, F.f, s, y, 1.3, 0.12, 0.1, C.white, 0);
    entablature(t, F, [16.05, 17.35, 18.35], C.white, {proj: 0.6, dentils: 0.42});
    for (const s of b122) friezeLight(t, F, s, 16.72, 0.2, {ring: C.white, dark: C.dark});
    drawHoistBeam(t, F, H122.e(40.7), 18.4, {c: C.white, reach: 1.0, out: 0.0, hood: {pitch: 40, half: 0.3}});
    stoop(t, F, b122[2], 1.3, 1.5, 0, {stone: C.hard, rail: C.iron}, 0.8);
  });

  // ---- 121: "1675", the neck gable under its pediment --------------------------------------------------------------------------------
  const H121 = house(121), a121 = H121.e(46.96), b121 = [a121 - 1.95, a121, a121 + 1.95];
  const seg = 0.12;
  const f121 = front('n47', H121.L, [[4.1, C.iron], [99, C.h121]], [
    ...cells(b121, 1.3, [pair(4.5, 6.2)], SASH(2, 2), seg), ...cells(b121, 1.3, [pair(6.95, 9.4)], SASH(2, 3), seg),
    ...cells(b121, 1.3, [pair(10.1, 11.8)], SASH(1, 2)), ...cells([b121[0], b121[2]], 1.24, [pair(13.2, 14.45)], SASH(2, 2)), at(a121, 1.3, [13.1, 14.6], SASH(2, 1)),
    at(b121[0], 1.5, [0.9, 2.6], SHOP(2)), at(a121 - 0.55, 0.85, [0.1, 2.6], DOOR(2.1)), at(b121[2] - 0.75, 0.9, [0.9, 2.6], SHOP(1)), at(b121[2] + 0.45, 0.9, [0.1, 2.6], DOOR(2.1)),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 4.12, 4.34, 0.14, C.white);
    longBand(t, F, 0, F.len, 9.92, 10.06, 0.12, C.white);
    slab(t, F.f, a121, 11.95, 1.42, 1.08, 0.06, C.white, 0);
    neckGable(t, proud(F.f), {x0: 0.05, x1: F.len - 0.05, axis: a121, neckHalf: 1.38, shoulderY: 14.9, clawTopY: 18.6, corniceY: 18.7, corniceH: 0.42, corniceHalf: 1.62, apexY: 19.95, footScroll: false}, {wall: C.h121, neck: C.h121, trim: C.white});
    // the festoons down the neck, the shoulder stones
    for (const sg of [-1, 1]) {
      for (let k = 0; k < 7; k++) slab(t, F.f, a121 + sg * (1.06 + 0.03 * (k % 2)), 16.05 + k * 0.36, k % 2 ? 0.16 : 0.24, 0.31, 0.08, C.white, 0.05);
      slab(t, F.f, a121 + sg * 0.62, 18.32, 0.7, 0.2, 0.08, C.white, 0.05);
      slab(t, F.f, a121 + sg * (F.len / 2 - 0.4), 14.86, 0.6, 0.16, 0.2, C.white, 0);
    }
    faceWindow(t, F, a121, 15.75, 0.95, 1.35, 0.05, FD);
    dateStone(t, F, a121, 15.02, {text: '1675', width: 1.15, height: 0.56, ends: 'square', colour: C.white, ink: C.iron, out: 0.05});
    drawHoistBeam(t, F, a121, 18.0, {c: C.white, reach: 1.0, out: 0.05, hood: {pitch: 40, half: 0.28}});
    // the awning, measured on recording_2025-06-17_08-04-10_03895: under the cornice, its scalloped edge clear of the door
    awning(t, F.f, F.len / 2, 2.52, F.len - 0.2, 1.42, 1.35, C.cloth);
    slab(t, F.f, F.len / 2, 2.26, F.len - 0.2, 0.3, 0.06, C.cloth, 1.27);
    letters(t, F.f, 'CAFE POLLUX', F.len / 2, 2.62, 1.34, 0.05, 0.02, C.iron);
  });

  // ---- 120: black with white blocks, round the corner ----------------------------------------------------------------------------------
  const rows120: [number, number][] = [pair(4.85, 6.95), pair(8.3, 10.15), pair(11.45, 13.3), pair(14.6, 16.2)];
  const trim120 = (t: BuildingTools, F: Parameters<NonNullable<ReturnType<typeof front>['extra']>>[1], cs: [number, number][]) => {
    for (const [y0, y1] of rows120) {
      longBand(t, F, 0, F.len, y0 - 0.17, y0 - 0.01, 0.08, C.white);
      for (const [s, w] of cs) jambBlocks(t, F, s, w, y1 > 16 ? [y1 - 0.62] : [y1 - 0.12, y1 - 0.72], C.white);
    }
    longBand(t, F, 0, F.len, 3.75, 4.62, 0.12, C.white);
    entablature(t, F, [16.75, 17.45, 18.0], C.white, {proj: 0.42});
  };
  const H120 = house(120), c120: [number, number][] = [[H120.e(51.2), 1.0], [H120.e(53.1), 1.36], [H120.e(54.92), 1.04]];
  const f120 = front('n47', H120.L, [[99, C.h120]], [
    ...c120.flatMap(([s, w]) => cells([s], w, rows120, SASH(1, 2))),
    at(H120.e(51.25), 1.0, [0.15, 3.5], DOOR(2.8)), at(H120.e(53.95), 3.05, [0.45, 3.5], SHOP(2)),
  ], (t, F) => {
    trim120(t, F, c120);
    letters(t, F.f, 'FINE HARMONY', F.len / 2 + 0.2, 4.15, 0.12, 0.045, 0.02, C.iron);
    letters(t, F.f, 'HOTEL', F.len / 2 + 0.2, 3.86, 0.12, 0.028, 0.02, C.iron);
  });
  const c120s: [number, number][] = [[1.85, 1.1], [4.35, 0.98], [6.78, 0.98], [9.32, 0.92], [11.8, 1.15], [14.5, 0.86]];
  const f120s = front('w312', LS, [[99, C.h120]], [
    ...c120s.flatMap(([s, w]) => cells([s], w, rows120, SASH(1, 2))),
    ...c120s.filter((_, k) => k !== 2).map(([s, w]) => at(s, w, [1.2, 3.55], SASH(1, 2))), at(6.9, 0.95, [0.1, 3.55], DOOR(2.7)),
  ], (t, F) => trim120(t, F, c120s));

  const pandCol: Col[] = [C.h120, C.h121, C.h122, C.h123, C.h124, C.h125, C.h126, C.h127, C.h128, C.h129];
  const fronts = [f129, f128, f127, f126, f125, f124, f123, f122, f121, f120, f120s], lines: Line[] = [L0, LS];
  for (const F of fronts) for (const sg of F.segs) sg.wins = sg.wins.map(w => ({...w, across: true}));
  // the court side has no panorama: an inferred grid on the rear walls, party walls plain
  const rear = (w: {n: P2; yb: number}) => w.n[0] * L0.N[0] + w.n[1] * L0.N[1] < -0.9;
  const exposed = onFront(lines);
  buildHandBlock(b, {
    src: src as never, fronts, wall: C.h123, roof: C.slate, ledge: C.white, setbackAbove: 99, setbackColour: C.h123,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => pandCol[nearestRing(rings, w.cx, w.cz)],
    shellWallFor: gableEndsOn(lines, C.slate),
    plain: w => partyWall(w) || (!exposed(w) && !rear(w)) || w.len < 1.0,
  });
}
