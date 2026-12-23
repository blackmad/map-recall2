import type {BuildingTools} from './cultural-builders';
import {disc, letters, poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {gableWall, type V2} from './shell-gable-fit';
import {neckGable} from './neck-gable';
import {cells, faceWindow, front, line, pair, proud, windowKinds} from './canal-monument-row-kit';
import {entablature, friezeLight, jambBlocks, quayRow, raiseRow, ribbon, scrollGable, stoop, urn, type RowSource} from './quay-row-kit';
import source130 from './prins-hendrikkade-130-137-footprints.json';
import source138 from './prins-hendrikkade-138-141-footprints.json';

/**
 * Prins Hendrikkade 130-141 (monument ensemble Binnenkant / Prins Hendrikkade, 2026-12-22): twelve houses either side of the
 * Schippersstraat, 82 m of quay opposite the Oosterdok: two models, 138-141 west of the street and 130-137 east of it.
 * Measured on rectified municipal panoramas (metres from the pavement; s from the viewer's left, 141 first):
 *  - b_20250108_1041_Track08_Sphere_* (January 2025, 16-18 m, square on, bare trees) for the heights and openings;
 *  - TMX7316010203-002546_pano_0002_* (April 2022, sun on the fronts) for colour and for the ground floors of 140 and 141;
 *  - b_20250108_1041_Track11_Sphere_00106 / _00109 for the two side walls on the Schippersstraat.
 * House by house:
 *  - 141: dark painted brick over a grey stone pui lettered ANDRE HERTZBERGER, many-paned sashes, a bracketed white cornice;
 *  - 140: brown brick, the deep white frieze with one round light and a tilted hoist beam;
 *  - 139 left: "The Hendrick's Hotel", brown neck gable with white carved claws, vases and an arched crown, open shutters;
 *  - 139 right: red-brown bell gable with cap stones, round the corner on the Schippersstraat (one BAG pand with its neighbour);
 *  - 137: black front on a white pui, four consoles in its frieze, white side wall, a low tiled house behind;
 *  - 136: black, white frieze, the hoist dormer before a tiled roof, double doors under lattice lights;
 *  - 135: brown-grey bell gable with a white stone edge; 134: black-brown under a white carved attic with an oval light;
 *  - 133: the sandstone front with its hood, arched door and the figures and vases on the attic; 132: black, bracketed frieze;
 *  - 131: brown brick with white blocks and red arch fields; 130: black, City Hotel, the tall dormer in a steep tiled roof.
 * Roofs: houseShells, one roof per house. Rear walls are inferred (no panorama reaches the courts).
 */
const C = {
  dark1: 'blue', h140: 'ochre', h139a: 'greyBrick', h139b: 'pink', black: 'sandstone', h136: 'copper', h135: 'bronze', h134: 'green', h133: 'gold',
  h131: 'brick', arch: 'red', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron', ink: 'white',
} as const satisfies Record<string, Col>;

const {SASH, DOOR, SHOP} = windowKinds(C.frame, C.dark);
const FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const cellar = (ss: number[], w: number, y1 = 1.05, y0 = 0.2): Win[] => ss.map(s => at(s, w, [y0, y1], SASH(2, 1)));

/** West of the Schippersstraat: 141, 140 and the two houses of 139. */
export function buildPrinsHendrikkade138141(_w: number, _d: number, b: BuildingTools) {
  const raw = source138 as unknown as RowSource, q = quayRow(raw, [20.25, 7.982], [-39.97, -47.588]), {L0, P, settle} = q;
  // BAG panden 0..2 = 139, 140, 141; 139 is two houses in one pand, split at the party line the gables show
  const split = 19.1, rings = [...q.rings];
  rings[0] = settle([P(12.55, -0.1), P(split, -0.155), P(split, -20.29), P(12.38, -20.24)]);
  rings[3] = settle([P(split, -0.155), P(25.35, -0.25), P(24.97, -20.35), P(split, -20.29)]);
  const LE = line(P(25.35, -0.205), P(24.97, -20.35));

  // ---- 141: dark painted, the lettered stone pui ------------------------------------------------------------------------------
  const H141 = q.house(rings[2], 0, 6.27), b141 = [1.2, 3.12, 5.08];
  const f141 = front('n47', H141.L, [[3.95, C.hard], [99, C.dark1]], [
    at(b141[0] + 0.2, 1.15, [0.12, 3.0], DOOR(2.35)), ...cells([3.3, 5.2], 1.35, [pair(1.2, 3.0)], SASH(4, 4, {bar: 0.035})),
    ...cells(b141, 1.35, [pair(4.05, 7.45), pair(8.45, 10.95)], SASH(4, 6, {bar: 0.035})),
    ...cells(b141, 1.35, [pair(11.95, 13.85)], SASH(4, 4, {bar: 0.035})), ...cells([b141[0], b141[2]], 1.35, [pair(14.9, 16.15)], SASH(4, 3, {bar: 0.035})),
    at(b141[1], 1.35, [14.7, 16.15], SASH(2, 1)),
  ], (t, F) => {
    letters(t, F.f, 'ANDRE HERTZBERGER', F.len / 2, 3.35, 0.0, 0.045, 0.03, C.dark);
    longBand(t, F, 0, F.len, 3.8, 3.98, 0.12, C.hard);
    for (const s of [0.18, 2.3, 4.25, F.len - 0.18]) slab(t, F.f, s, 0, 0.3, 3.2, 0.08, C.hard, 0);
    for (const y of [8.3, 11.8]) for (const s of b141) slab(t, F.f, s, y, 1.5, 0.12, 0.1, C.hard, 0);
    entablature(t, F, [16.75, 18.05, 18.95], C.white, {proj: 0.6, dentils: 0.42});
    drawHoistBeam(t, F, 2.7, 19.0, {c: C.white, reach: 1.0, out: 0, hood: {pitch: 40, half: 0.28}});
  });

  // ---- 140: brown brick, the frieze with one round light -----------------------------------------------------------------------
  const H140 = q.house(rings[1], 6.27, 12.55), b140 = [7.43, 9.4, 11.35].map(H140.e);
  const f140 = front('n47', H140.L, [[1.15, C.hard], [99, C.h140]], [
    ...cells(b140, 1.2, [pair(4.45, 6.7), pair(7.65, 10.0), pair(11.1, 13.4)], SASH(2, 2)), ...cells(b140, 1.2, [pair(14.3, 15.75)], SASH(2, 1)),
    ...cells(b140.slice(0, 2), 1.2, [pair(1.3, 3.75)], SASH(2, 2)), at(b140[2], 1.2, [0.7, 3.6], DOOR(2.3)),
  ], (t, F) => {
    entablature(t, F, [16.4, 17.75, 18.35], C.white, {proj: 0.45, dentils: 0.28});
    for (const s of [0.22, F.len - 0.22]) slab(t, F.f, s, 16.6, 0.28, 1.3, 0.24, C.white, 0);
    friezeLight(t, F, b140[1], 17.12, 0.18, {ring: C.white, dark: C.dark});
    drawHoistBeam(t, F, b140[1] - 0.1, 18.45, {c: C.white, reach: 1.1, out: 0, section: [0.2, 0.3], hood: {pitch: 40, half: 0.3}});
    stoop(t, F, b140[2], 0.7, 1.4, 0, {stone: C.hard, rail: C.iron}, 0.6);
  });

  // ---- 139 left: The Hendrick's Hotel, the neck gable ----------------------------------------------------------------------------
  const H139 = q.house(rings[0], 12.55, split), b139 = [14.1, 15.98, 17.95].map(H139.e), a139 = b139[1];
  const f139 = front('n47', H139.L, [[1.95, C.hard], [99, C.h139a]], [
    ...cells(b139.slice(0, 2), 1.3, [pair(2.1, 4.6)], SASH(2, 2)), at(b139[2], 1.3, [1.45, 4.55], DOOR(2.3)),
    ...cells(b139, 1.3, [pair(5.5, 8.1), pair(9.1, 10.95)], SASH(2, 2)), ...cells([b139[0], b139[2]], 1.3, [pair(11.85, 13.4), pair(14.35, 15.65)], SASH(2, 2)),
    ...cells([a139], 1.2, [pair(11.6, 13.4), pair(14.1, 15.65)], SASH(2, 1)), ...cellar([b139[0]], 1.3),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 1.88, 2.02, 0.1, C.hard);
    letters(t, F.f, "THE HENDRICK'S HOTEL", F.len / 2, 4.88, 0.0, 0.034, 0.03, C.ink);
    // the white door case, the shutters folded open by the hoist doors
    for (const sg of [-1, 1]) slab(t, F.f, b139[2] + sg * 0.76, 1.45, 0.2, 2.45, 0.12, C.white, 0);
    slab(t, F.f, b139[2], 3.78, 1.75, 0.14, 0.2, C.white, 0);
    for (const [y0, y1] of [[11.65, 13.5], [14.15, 15.75]]) for (const sg of [-1, 1]) slab(t, F.f, a139 + sg * 0.92, y0, 0.5, y1 - y0, 0.07, C.white, 0);
    // white carved claws either side of the brick neck, their vases, the arched crown
    longBand(t, F, 0, F.len, 16.2, 16.36, 0.1, C.white);
    neckGable(t, proud(F.f), {x0: 0.05, x1: F.len - 0.05, axis: a139, neckHalf: 1.2, shoulderY: 16.35, clawTopY: 19.1, corniceY: 19.35, corniceH: 0.26, corniceHalf: 1.55, apexY: 20.5, crown: 'segment', footScroll: false}, {wall: C.white, neck: C.h139a, trim: C.white});
    for (const sg of [-1, 1]) {
      const s = a139 + sg * 2.45;
      slab(t, F.f, s, 16.35, 0.95, 0.5, 0.28, C.white, -0.05); disc(t, F.f, s - sg * 0.5, 16.75, 0.26, 0.24, C.white, 0);
      urn(t, F, s, 16.85, 0.85, 0.32, C.white, 0.08);
      disc(t, F.f, a139 + sg * 1.42, 18.95, 0.26, 0.22, C.white, 0);
    }
    slab(t, F.f, a139, 18.95, 1.3, 0.42, 0.1, C.white, 0.05);
    faceWindow(t, F, a139, 16.35, 1.25, 1.3, 0.05, FD);
    drawHoistBeam(t, F, a139, 18.75, {c: C.white, reach: 1.1, out: 0.05, hood: {pitch: 40, half: 0.3}});
    stoop(t, F, b139[2] - 0.6, 1.45, 2.4, 0, {stone: C.hard, rail: C.iron}, 0.9);
  });

  // ---- 139 right: the red-brown bell gable on the corner --------------------------------------------------------------------------
  const H138 = q.house(rings[3], split, 25.35), b138 = [20.33, 22.23, 24.12].map(H138.e), a138 = b138[1] + 0.02;
  const f138 = front('n47', H138.L, [[1.95, C.hard], [99, C.h139b]], [
    ...cells(b138, 1.3, [pair(2.1, 4.65), pair(5.5, 8.15), pair(9.15, 11.0), pair(11.9, 13.45)], SASH(2, 2)), ...cellar([b138[0], b138[2]], 1.2),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 1.88, 2.02, 0.1, C.hard);
    scrollGable(t, F, {axis: a138, x0: 0.03, x1: F.len - 0.03, footY: 13.52, shoulderY: 14.75, block: [0.78, 0.55], neckHalf: 1.32, neckTopY: 17.1, capHalf: 1.52, headHalf: 0.98, headRise: 0.78}, {wall: C.h139b, trim: C.white}, {finial: 0.45});
    urn(t, F, a138, 18.05, 0.55, 0.26, C.white, 0);
    faceWindow(t, F, a138, 14.15, 1.25, 1.35, 0.05, FD);
    drawHoistBeam(t, F, a138, 16.75, {c: C.white, reach: 0.85, out: 0.05, hood: {pitch: 35, half: 0.22}});
  });
  const b138s = [6.0, 7.9, 11, 13.5, 16];
  const f138s = front('w138', LE, [[1.95, C.hard], [99, C.h139b]], [
    ...cells(b138s, 1.15, [pair(2.15, 4.5), pair(5.5, 8.2), pair(9.05, 10.95)], SASH(2, 2)), ...cellar(b138s.slice(0, 2), 1.1),
  ], (t, F) => {
    longBand(t, F, 2.3, F.len, 12.65, 13.25, 0.1, C.white); longBand(t, F, 2.2, F.len, 13.25, 13.6, 0.38, C.white);
    for (const [y, r] of [[3.15, 0.3], [6.85, 0.22], [10.5, 0.22]]) { disc(t, F.f, 2.35, y, r, 0.05, C.iron, 0); ringSlab(t, F.f, 2.35, y, r, r + 0.12, 0.08, C.white, 0); }
    // the front's brick returns round the corner above the eaves
    slab(t, F.f, 1.0, 13.5, 1.9, 1.1, 0.3, C.h139b, -0.32);
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 14, eaves: 16.2, ridge: 19.0, across: true, acrossOnFront: true, rear: 11},
    1: {depth: 14, eaves: 18.1, ridge: 18.9, run: 3.0, rear: 11},
    2: {depth: 14, eaves: 18.8, ridge: 19.9, run: 3.0, rear: 12},
    3: {depth: 30, eaves: 13.6, ridge: 17.0, across: true, acrossOnFront: true},
  }, {walls: [C.h139a, C.h140, C.dark1, C.h139b], roof: C.slate, ledge: C.white, frame: C.frame}, [f141, f140, f139, f138, f138s], [L0, LE]);
}

/** East of the Schippersstraat: 130-137. */
export function buildPrinsHendrikkade130137(_w: number, _d: number, b: BuildingTools) {
  const raw = source130 as unknown as RowSource, q = quayRow(raw, [69.38, 40.963], [9.16, -14.607]), {L0, P, settle} = q;
  // BAG panden 0..7 = 130..137; 137 is a shallow front house with a low tiled one behind it on the Schippersstraat
  const rings = [...q.rings];
  rings[7] = settle([P(31.4, 0.29), P(37.79, 0.19), P(37.8, -3.7), P(31.46, -3.7)]);
  rings[8] = [P(31.46, -3.7), P(37.8, -3.7), P(37.81, -9.35), P(31.56, -9.38)];
  const LW = line(P(31.46, -3.7), P(31.4, 0.24)), LR = line(P(31.56, -9.38), P(31.46, -3.7));

  // ---- 137: black over a white pui, four consoles, the white side wall ---------------------------------------------------------------
  const H137 = q.house(rings[7], 31.4, 37.79), b137 = [32.45, 34.42, 36.32].map(H137.e);
  const f137 = front('n47', H137.L, [[6.2, C.white], [99, C.black]], [
    ...cells(b137, 1.3, [pair(6.95, 9.2), pair(9.95, 11.9), pair(12.5, 14.2)], SASH(2, 2)),
    ...cells([32.7, 34.82].map(H137.e), 1.6, [pair(1.75, 5.85)], SASH(4, 5, {bar: 0.035})), at(H137.e(36.72), 1.0, [0.95, 5.85], DOOR(3.4)),
    ...cellar([32.7, 34.82].map(H137.e), 1.3, 0.9, 0.1),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 1.45, 1.62, 0.1, C.white);
    for (const s of [0.15, H137.e(33.76), H137.e(35.95), F.len - 0.15]) slab(t, F.f, s, 0, 0.28, 6.0, 0.1, C.white, 0);
    longBand(t, F, 0, F.len, 6.1, 6.25, 0.16, C.white); longBand(t, F, 0, F.len, 6.25, 6.45, 0.34, C.white);
    entablature(t, F, [14.72, 16.05, 16.65], C.white, {proj: 0.55});
    for (const s of [0.35, 2.28, 4.2, F.len - 0.35]) { slab(t, F.f, s, 15.0, 0.34, 1.05, 0.34, C.white, 0); slab(t, F.f, s, 14.8, 0.24, 0.3, 0.2, C.white, 0); }
    for (const s of [1.3, 3.24, 5.15]) slab(t, F.f, s, 15.35, 1.15, 0.4, 0.1, C.white, 0);
    stoop(t, F, H137.e(36.72), 0.95, 1.3, 0, {stone: C.hard, rail: C.iron}, 0.6);
  });
  const f137s = front('w312', LW, [[99, C.white]], [
    at(1.7, 1.1, [1.75, 3.55], SASH(2, 1)), at(2.55, 0.75, [13.25, 14.2], SASH(2, 1)), at(2.55, 0.75, [15.0, 15.85], SASH(2, 1)),
  ], (t, F) => { longBand(t, F, 0, F.len, 16.05, 16.65, 0.2, C.white); });
  const b137r = [1.45, 3.6, 5.05];
  const f137r = front('w312', LR, [[99, C.white]], [
    ...cells(b137r.slice(0, 2), 1.15, [pair(4.0, 5.65), pair(7.05, 8.85), pair(10.0, 11.55)], SASH(2, 2)), at(5.0, 1.05, [7.05, 8.85], SASH(2, 2)), at(5.0, 1.05, [10.0, 11.55], SASH(2, 2)),
    at(5.0, 0.95, [1.65, 5.65], DOOR(2.3)), ...cells([1.45, 3.3], 1.1, [pair(1.75, 3.3)], SASH(2, 1)),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 12.3, 12.75, 0.3, C.white);
    slab(t, F.f, 5.0, 5.85, 1.7, 0.2, 0.2, C.white, 0);
    slab(t, F.f, 4.9, 12.6, 1.4, 1.6, 1.8, C.white, -1.7);
    poly(t, F.f, 4.9, 14.2, [[-0.85, 0], [0.85, 0], [0, 0.55]], 2.2, C.white, -2.0);
    faceWindow(t, F, 4.9, 12.85, 1.0, 1.05, 0.1, FD);
    drawHoistBeam(t, F, 4.9, 14.3, {c: C.white, reach: 0.9, out: 0.1});
    stoop(t, F, 5.0, 1.65, 1.2, -1, {stone: C.hard, rail: C.iron}, 0.8);
  });

  // ---- 136: black, the hoist dormer before the tiled roof -----------------------------------------------------------------------------
  const H136 = q.house(rings[6], 37.79, 44.26), b136 = [38.72, 40.85, 42.92].map(H136.e);
  const f136 = front('n47', H136.L, [[1.35, C.hard], [99, C.h136]], [
    ...cells(b136, 1.55, [pair(5.3, 7.15), pair(7.75, 9.75)], SASH(2, 3)), ...cells([b136[0], b136[2]], 1.55, [pair(10.65, 12.05)], SASH(2, 1)), at(b136[1], 1.55, [10.35, 12.05], SASH(2, 1, {bars: [0.6]})),
    ...cells([38.42, 39.6].map(H136.e), 0.98, [pair(0.7, 4.45)], DOOR(2.25)), ...cells([41.2, 43.1].map(H136.e), 1.45, [pair(1.5, 4.5)], SASH(1, 2)),
    ...cellar([41.2, 43.05].map(H136.e), 1.35, 0.95, 0.12),
  ], (t, F) => {
    // the lattice over the double doors
    for (const s of [38.42, 39.6].map(H136.e)) for (const sg of [-1, 1]) for (const y of [3.05, 3.75]) {
      ribbon(t, F, [[s - 0.4, y + (sg > 0 ? 0 : 0.62)], [s + 0.4, y + (sg > 0 ? 0.62 : 0)]], 0.05, 0.05, C.white, -0.15);
    }
    longBand(t, F, H136.e(40.35), F.len, 1.3, 1.44, 0.1, C.hard);
    entablature(t, F, [12.65, 13.65, 14.2], C.white, {proj: 0.48});
    slab(t, F.f, b136[1] - 0.05, 14.1, 1.55, 1.35, 1.9, C.white, -1.8); slab(t, F.f, b136[1] - 0.05, 15.45, 1.75, 0.2, 2.1, C.white, -1.85);
    faceWindow(t, F, b136[1] - 0.05, 14.15, 1.1, 1.0, 0.1, FD);
    slab(t, F.f, b136[1] - 0.05, 15.65, 0.34, 1.2, 0.3, C.white, -0.3);
    drawHoistBeam(t, F, b136[1] - 0.05, 16.7, {c: C.white, reach: 0.9, out: 0, hood: {pitch: 35, half: 0.24}});
    stoop(t, F, H136.e(39.0), 0.7, 2.4, 0, {stone: C.hard}, 0.5);
  });

  // ---- 135: the brown-grey bell gable with its stone edge --------------------------------------------------------------------------------
  const H135 = q.house(rings[5], 44.26, 50.51), b135 = [45.25, 47.35, 49.3].map(H135.e), a135 = b135[1];
  const f135 = front('n47', H135.L, [[1.55, C.hard], [99, C.h135]], [
    ...cells([b135[0], b135[2]], 1.3, [pair(6.2, 8.1), pair(9.0, 10.65), pair(11.55, 13.2)], SASH(3, 3, {bar: 0.035})), ...cells([a135], 1.3, [pair(6.2, 8.1), pair(8.75, 10.65), pair(11.4, 13.2)], SASH(2, 2)),
    ...cells([b135[0] + 0.08, a135], 1.3, [pair(1.72, 5.05)], SASH(1, 2)), at(b135[2], 1.25, [0.95, 5.05], DOOR(2.5)),
    at(b135[0] + 0.15, 1.1, [0.1, 1.2], DOOR()), at(a135, 1.2, [0.2, 0.85], SASH(2, 1)),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 1.48, 1.62, 0.1, C.hard);
    scrollGable(t, F, {axis: a135, x0: 0.03, x1: F.len - 0.03, footY: 13.5, shoulderY: 14.1, block: [1.15, 0.85], neckHalf: 1.18, neckTopY: 16.6, capHalf: 1.6, headHalf: 0.95, headRise: 0.75}, {wall: C.h135, trim: C.white}, {rim: 0.2, finial: 0.35});
    // the carved crest on the head
    disc(t, F.f, a135, 17.2, 0.56, 0.2, C.white, 0.02); for (const sg of [-1, 1]) disc(t, F.f, a135 + sg * 0.6, 17.45, 0.24, 0.24, C.white, -0.02);
    urn(t, F, a135, 17.65, 0.75, 0.3, C.white, 0);
    faceWindow(t, F, a135, 14.1, 1.2, 1.2, 0.05, FD);
    drawHoistBeam(t, F, a135, 16.35, {c: C.white, reach: 0.95, out: 0.05, hood: {pitch: 35, half: 0.22}});
    stoop(t, F, b135[2], 0.95, 1.4, 0, {stone: C.hard, rail: C.iron}, 0.6);
  });

  // ---- 134: black-brown under the white carved attic ---------------------------------------------------------------------------------------
  const H134 = q.house(rings[4], 50.51, 56.73), b134 = [51.4, 53.38, 55.35].map(H134.e), a134 = H134.e(53.35);
  const f134 = front('n47', H134.L, [[1.0, C.hard], [99, C.h134]], [
    ...cells(b134, 1.36, [pair(5.35, 7.75), pair(8.75, 10.8)], SASH(2, 3)), ...cells(b134, 1.36, [pair(11.7, 13.45), pair(14.3, 15.75)], SASH(2, 1)),
    ...cells(b134.slice(0, 2), 1.36, [pair(1.4, 4.25)], SASH(2, 2)), at(b134[2], 1.3, [0.9, 4.3], DOOR(2.3)), ...cellar(b134.slice(0, 2), 1.1, 0.85, 0.15),
  ], (t, F) => {
    ringSlab(t, F.f, b134[2], 3.72, 0.36, 0.44, 0.08, C.white, -0.12);
    longBand(t, F, 0, F.len, 16.3, 16.45, 0.2, C.white); longBand(t, F, 0, F.len, 16.45, 16.62, 0.34, C.white);
    // the attic: straight ends, an S-swing up to the middle, a carved crest
    const h = F.len / 2 - 0.02, swing: V2[] = [[h, 18.25], [h - 0.35, 18.45], [2.35, 18.75], [1.95, 19.2], [1.55, 19.75], [1.1, 20.0], [0.8, 20.35], [0.35, 20.55]];
    const R = swing.map(([x, y]): V2 => [a134 + x, y]), Lf = swing.map(([x, y]): V2 => [a134 - x, y]).reverse();
    R[0][0] = F.len - 0.02; Lf[Lf.length - 1][0] = 0.02;
    gableWall(t, F.f, [[0.02, 16.6], [F.len - 0.02, 16.6], ...R, ...Lf], 0.35, C.white, 0.08);
    ribbon(t, F, [...R, ...Lf].slice().reverse(), 0.14, 0.5, C.white, -0.18);
    for (const sg of [-1, 1]) {
      slab(t, F.f, a134 + sg * 2.45, 17.78, 1.25, 0.2, 0.24, C.white, 0.06);
      slab(t, F.f, a134 + sg * 2.9, 16.65, 0.34, 1.1, 0.12, C.white, 0.06);
      disc(t, F.f, a134 + sg * 1.75, 17.55, 0.3, 0.16, C.white, 0.06); disc(t, F.f, a134 + sg * 1.3, 18.75, 0.28, 0.16, C.white, 0.06);
      disc(t, F.f, a134 + sg * 0.75, 19.55, 0.24, 0.16, C.white, 0.06);
      ribbon(t, F, Array.from({length: 7}, (_, k): V2 => { const u = k / 6 * Math.PI / 2; return [a134 - sg * -1.7 * Math.cos(u), 17.95 + 0.75 * Math.sin(u)]; }), sg * 0.13, 0.12, C.white, 0.06);
    }
    const oval = (rx: number, ry: number): V2[] => Array.from({length: 16}, (_, k): V2 => [rx * Math.cos(k * Math.PI / 8), ry * Math.sin(k * Math.PI / 8)]);
    poly(t, F.f, a134, 17.42, oval(0.46, 0.62), 0.08, C.white, 0.06); poly(t, F.f, a134, 17.42, oval(0.3, 0.46), 0.12, C.dark, 0.06);
    urn(t, F, a134, 20.5, 0.55, 0.3, C.white, 0);
    drawHoistBeam(t, F, a134, 19.35, {c: C.white, reach: 0.95, out: 0.08, hood: {pitch: 35, half: 0.24}});
    stoop(t, F, b134[2], 0.9, 1.4, 0, {stone: C.hard, rail: C.iron}, 0.6);
  });

  // ---- 133: the sandstone front with figures on its attic ------------------------------------------------------------------------------------
  const H133 = q.house(rings[3], 56.73, 63.02), b133 = [57.78, 59.78, 61.75].map(H133.e), a133 = b133[1];
  const f133 = front('n47', H133.L, [[1.6, C.hard], [99, C.h133]], [
    ...cells(b133, 1.36, [pair(6.75, 8.9), pair(9.75, 11.6)], SASH(2, 2)), ...cells(b133, 1.3, [pair(12.5, 13.95)], SASH(2, 1)),
    ...cells([b133[0] + 0.12, a133 + 0.05], 1.34, [pair(1.75, 5.15)], SASH(2, 2)),
    at(b133[2] + 0.05, 1.08, [1.2, 4.42], DOOR(), {head: {spring: 3.88, segmental: true}}), ...cellar([b133[0] + 0.12, a133], 1.1),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 1.55, 1.7, 0.12, C.hard);
    const dx = b133[2] + 0.05;
    // the arched door case and the carved panel over it
    ribbon(t, F, [[dx + 0.56, 1.2], [dx + 0.56, 3.9], ...Array.from({length: 7}, (_, k): V2 => [dx + 0.56 * Math.cos(k * Math.PI / 6), 3.95 + 0.52 * Math.sin(k * Math.PI / 6)]), [dx - 0.56, 3.9], [dx - 0.56, 1.2]], -0.13, 0.1, C.white, 0);
    poly(t, F.f, dx, 4.62, [[-0.6, 0], [0.6, 0], [0.6, 0.5], [-0.6, 0.5]], 0.05, C.h131, 0);
    // pilaster consoles and the balcony-like hood over the ground floor's middle light
    for (const s of [H133.e(58.8), H133.e(60.85)]) { slab(t, F.f, s, 1.7, 0.3, 3.4, 0.09, C.h133, 0); slab(t, F.f, s, 5.1, 0.34, 0.85, 0.3, C.h133, 0); }
    longBand(t, F, 0, F.len, 5.3, 5.55, 0.12, C.h133);
    slab(t, F.f, a133, 5.92, 2.7, 0.16, 0.46, C.h133, 0); slab(t, F.f, a133, 6.08, 2.1, 0.5, 0.16, C.h133, 0); disc(t, F.f, a133, 6.33, 0.24, 0.1, C.h133, 0.16);
    slab(t, F.f, a133, 9.12, 1.75, 0.16, 0.12, C.h133, 0); slab(t, F.f, a133, 9.28, 2.1, 0.16, 0.3, C.h133, 0);
    for (const s of [0.18, F.len - 0.18]) slab(t, F.f, s, 5.6, 0.32, 8.9, 0.07, C.h133, 0);
    // the entablature, the attic with its arched relief, the parapet's figures and vases
    longBand(t, F, 0, F.len, 14.5, 14.7, 0.14, C.h133); longBand(t, F, 0, F.len, 15.2, 15.42, 0.34, C.h133);
    for (const s of [0.5, 2.0, 4.05, 5.6]) slab(t, F.f, s, 14.7, 0.32, 0.5, 0.26, C.h133, 0);
    longBand(t, F, 0, F.len, 16.4, 16.65, 0.26, C.h133);
    const arc = Array.from({length: 13}, (_, k): V2 => [a133 + 1.05 * Math.cos(Math.PI * k / 12), 16.1 + 1.0 * Math.sin(Math.PI * k / 12)]);
    poly(t, F.f, 0, 0, [[a133 - 1.05, 15.42], [a133 + 1.05, 15.42], ...arc], 0.5, C.h133, -0.3);
    ribbon(t, F, arc.slice().reverse(), 0.16, 0.62, C.h133, -0.3);
    ringSlab(t, F.f, a133, 16.25, 0.34, 0.5, 0.1, C.h133, 0.2);
    // the carved arms with the crown on the arch, a seated figure either side, a vase at each end
    slab(t, F.f, a133, 17.15, 0.9, 0.5, 0.4, C.h133, -0.2); disc(t, F.f, a133, 17.85, 0.55, 0.36, C.h133, -0.18);
    for (const sg of [-1, 0, 1]) disc(t, F.f, a133 + sg * 0.36, 18.42 + (sg ? 0 : 0.14), 0.24, 0.3, C.h133, -0.15);
    for (const sg of [-1, 1]) {
      const s = a133 + sg * 1.65;
      poly(t, F.f, s, 16.63, sg > 0 ? [[-0.5, 0], [0.42, 0], [0.4, 0.3], [0.05, 0.42], [-0.02, 0.75], [-0.4, 0.72]] : [[-0.42, 0], [0.5, 0], [0.4, 0.72], [0.02, 0.75], [-0.05, 0.42], [-0.4, 0.3]], 0.36, C.h133, -0.2);
      disc(t, F.f, s - sg * 0.2, 17.52, 0.16, 0.26, C.h133, -0.15);
      urn(t, F, sg < 0 ? 0.3 : F.len - 0.3, 16.63, 0.8, 0.27, C.h133, 0);
    }
    stoop(t, F, dx, 1.2, 1.4, 0, {stone: C.hard, rail: C.iron}, 0.8);
  });

  // ---- 132: black, the bracketed frieze -----------------------------------------------------------------------------------------------------
  const H132 = q.house(rings[2], 63.02, 69.38), b132 = [64.22, 66.15, 68.1].map(H132.e);
  const f132 = front('n47', H132.L, [[1.15, C.hard], [1.9, C.white], [99, C.black]], [
    ...cells(b132, 1.36, [pair(6.55, 8.6), pair(9.45, 11.3), pair(12.15, 13.75), pair(14.6, 16.1)], SASH(1, 2)),
    ...cells(b132.slice(0, 2), 1.36, [pair(2.02, 5.3)], SASH(2, 2)), at(b132[2], 1.3, [1.2, 5.3], DOOR(2.85)), ...cellar(b132.slice(0, 2), 1.2, 1.0),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 1.85, 1.97, 0.1, C.white);
    entablature(t, F, [16.9, 18.2, 19.05], C.white, {proj: 0.6});
    for (const s of [0.24, 2.2, 4.1, F.len - 0.24]) { slab(t, F.f, s, 16.95, 0.24, 1.25, 0.28, C.white, 0); slab(t, F.f, s, 16.45, 0.16, 0.5, 0.18, C.white, 0); }
    drawHoistBeam(t, F, H132.e(66.2), 19.15, {c: C.white, reach: 1.0, out: 0, section: [0.2, 0.3], hood: {pitch: 40, half: 0.3}});
    stoop(t, F, b132[2], 1.2, 1.5, 0, {stone: C.hard, rail: C.iron}, 0.8);
  });

  // ---- 131: brown brick, white blocks and red arch fields -------------------------------------------------------------------------------------
  const H131 = q.house(rings[1], 69.38, 75.63), b131 = [70.38, 72.4, 74.35].map(H131.e), many = SASH(4, 6, {bar: 0.035});
  const f131 = front('n47', H131.L, [[1.75, C.hard], [99, C.h131]], [
    ...cells(b131, 1.28, [pair(6.55, 9.4), pair(10.55, 13.15)], many), ...cells(b131, 1.28, [pair(14.75, 16.2)], SASH(4, 4, {bar: 0.035})),
    ...cells(b131.slice(1), 1.28, [pair(1.95, 5.45)], SASH(4, 7, {bar: 0.035})), at(b131[0] + 0.1, 1.25, [1.2, 5.45], DOOR()), ...cellar(b131.slice(1), 1.2, 1.0),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 1.72, 1.86, 0.1, C.white);
    const arch: V2[] = [[-0.62, 0], [0.62, 0], [0.5, 0.26], [0.28, 0.42], [0, 0.48], [-0.28, 0.42], [-0.5, 0.26]];
    for (const s of b131) {
      for (const y of [9.52, 13.27]) {
        poly(t, F.f, s, y, arch, 0.05, C.arch, 0);
        slab(t, F.f, s, y + 0.42, 0.24, 0.42, 0.1, C.white, 0);
        for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.8, y - 0.12, 0.34, 0.32, 0.07, C.white, 0);
      }
      jambBlocks(t, F, s, 1.28, [7.1, 8.35, 11.0, 12.25, 15.3], C.white, [0.28, 0.18]);
      for (const y of [6.38, 10.38, 14.58]) slab(t, F.f, s, y, 1.55, 0.13, 0.12, C.white, 0);
      for (const y of [2.6, 3.6, 4.6]) for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.82, y, 0.28, 0.2, 0.06, C.white, 0);
    }
    // the door's white case, the carved panel between ground and first floor
    slab(t, F.f, b131[0] + 0.1, 3.5, 1.5, 0.4, 0.14, C.white, 0); for (const sg of [-1, 1]) slab(t, F.f, b131[0] + 0.1 + sg * 0.7, 1.2, 0.16, 2.4, 0.12, C.white, 0);
    slab(t, F.f, b131[1], 5.62, 1.3, 0.66, 0.08, C.white, 0); disc(t, F.f, b131[1], 5.95, 0.24, 0.06, C.white, 0.08);
    entablature(t, F, [17.0, 18.25, 19.1], C.white, {proj: 0.6, dentils: 0.42});
    stoop(t, F, b131[0] + 0.1, 1.2, 1.6, 0, {stone: C.hard, rail: C.iron}, 0.8);
  });

  // ---- 130: black, City Hotel, the tall dormer -------------------------------------------------------------------------------------------------
  const H130 = q.house(rings[0], 75.63, 81.94), b130 = [76.78, 78.7, 80.6].map(H130.e);
  const f130 = front('n47', H130.L, [[1.7, C.hard], [99, C.black]], [
    ...cells(b130, 1.3, [pair(6.5, 9.25), pair(10.45, 13.2)], SASH(1, 2)), ...cells(b130.slice(0, 2), 1.3, [pair(1.85, 5.45)], SASH(1, 2)),
    at(b130[2], 1.25, [1.2, 5.45], DOOR(2.5)), at(b130[0], 1.3, [0.1, 1.2], DOOR()), ...cellar([b130[1]], 1.2, 1.0),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 1.65, 1.78, 0.1, C.hard);
    entablature(t, F, [13.9, 14.95, 15.55], C.white, {proj: 0.5});
    const s = b130[1];
    slab(t, F.f, s, 15.45, 1.95, 2.35, 2.2, C.white, -2.1);
    poly(t, F.f, s, 17.8, [[-1.12, 0], [1.12, 0], [1.12, 0.16], [0, 0.6], [-1.12, 0.16]], 2.4, C.white, -2.2);
    faceWindow(t, F, s, 15.85, 0.98, 1.55, 0.1, FD); slab(t, F.f, s, 15.93, 0.08, 1.55, 0.13, C.frame, 0.1);
    drawHoistBeam(t, F, s, 18.45, {c: C.white, reach: 1.0, out: 0.1, hood: {pitch: 35, half: 0.26}});
    // the hotel's sign standing out from the wall by the first floor's left window
    slab(t, F.f, 0.28, 4.9, 0.1, 3.9, 0.75, C.iron, 0.1);
    stoop(t, F, b130[2], 1.2, 1.5, 0, {stone: C.hard, rail: C.iron}, 0.8);
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 13, eaves: 15.3, ridge: 18.8, across: true, acrossOnFront: true, rear: 10},
    1: {depth: 14, eaves: 18.7, ridge: 18.9, run: 1.0, rear: 11},
    2: {depth: 14, eaves: 18.7, ridge: 19.0, run: 1.0, rear: 11},
    3: {depth: 13, eaves: 16.4, ridge: 18.6, run: 3.4, rear: 10},
    4: {depth: 14, eaves: 16.4, ridge: 18.9, across: true, acrossOnFront: true, rear: 10.5},
    5: {depth: 12, eaves: 13.6, ridge: 16.6, across: true, acrossOnFront: true, rear: 9},
    6: {depth: 12, eaves: 13.9, ridge: 16.7, across: true, acrossOnFront: true, rear: 8},
    7: {depth: 5, eaves: 16.4, ridge: 16.6, run: 1.0},
    8: {depth: 30, eaves: 12.7, ridge: 15.0, street: {a: LR.A, n: LR.N}},
  }, {walls: [C.black, C.h131, C.black, C.h133, C.h134, C.h135, C.h136, C.white, C.white], roof: C.slate, ledge: C.white, frame: C.frame}, [f137, f137s, f137r, f136, f135, f134, f133, f132, f131, f130], [L0, LW, LR]);
}
