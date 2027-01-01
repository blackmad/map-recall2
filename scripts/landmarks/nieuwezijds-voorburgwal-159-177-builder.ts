import type {BuildingTools} from './cultural-builders';
import {letters, poly, ringSlab, slab, type Frame} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, retailBay, mergeGableHalves, roofSlope, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {cornice, stoop, weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {clipSlab, houseShells, isParty, type HouseShell} from './canal-ensemble-kit';
import {bellGable, gableSeat} from './canal-gables';
import source from './nieuwezijds-voorburgwal-159-177-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Nieuwezijds Voorburgwal 159-177, the monument row behind the Royal Palace (5 BAG panden, Rijksmonumenten, anchored at
 * BAG 0363100012167521). Re-read 2026-12-09 (lane rereview-ens-b-20261209) house by house from Gemeente Amsterdam
 * panoramas (CC BY 4.0) rectified onto each front at 40 px/m (recording_2025-06-30 series), roof colours from the PDOK
 * orthophoto (Actueel_orthoHR).
 *
 * Nieuwezijds Voorburgwal, north part (s from the north end, 23 m):
 *  - 0-5.75 (pand 4) the Tabak house: white stucco shop front to 4.5 with a dark fascia, two shop windows and the door;
 *    brick, three bays, two storeys; a neck gable from the 10.6 shoulder, white claw scrolls, the neck with a window
 *    between two red-and-white hourglass shutters, segmental crown to 14.25;
 *  - 5.75-10.5 the MIU house: black marble shop plinth to 3.2 with three doors and the gold MIU fascia, three bays, a
 *    stone plaque at 6.0, white attic 12.25-13.65 with a small central light and the crowning cornice;
 *  - 10.5-16.6: marble plinth with three doors, three bays, four storeys, white attic 14.1-15.9 with a central cartouche;
 *  - 16.6-23.05: raised ground floor (stoop door with a lattice fanlight, two tall many-paned windows), five storeys of
 *    three bays, white attic 15.95-18.0 with its cornice.
 * Nieuwezijds Voorburgwal, south part (s from 2.5 m south of the MIU row's end):
 *  - 0-6.0 (pand 2): white stucco ground floor with the curved dark entrance canopy, charcoal brick, three bays, white
 *    balconettes on the second storey, white attic and dentil cornice to 16.5;
 *  - 6.0-11.75 (pand 0): brick neck gable with stone lions on the shoulders (11.2), segmental crown to 15.6 with a round
 *    medallion, a white arched door case over the stoop, a tiled inscription band;
 *  - 11.75-17.05 (pand 1, the lane corner): brick neck gable (shoulder 11.0, crown 15.3), stoop door, three bays.
 * Lane side of pand 1: white shop front, three bays of sashes (the timber erker in the photo is the next building's).
 *
 * Roofs: each house is redrawn whole from its lot (houseShells): the BAG pand of the four northern houses' row is cut
 * at their party lines, its north-east wing into the lane strip, the Spuistraat block and the court between.
 * Neck-gabled houses carry a saddle parallel to the street from the shoulder (the neck stands in front of it), cornice
 * houses a short slope back from the attic top; orange pantiles except the MIU house's flat roof.
 */
const C = {
  brick: 'brick',
  warm: 'pink',
  charcoal: 'greyBrick',
  marble: 'blue',
  door: 'dark',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  red: 'red',
  walnut: 'bronze',
  gold: 'gold',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Pt = [number, number];
type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (h: number, cols = 2): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.05, frame: C.frame, cols, bars: [h * 0.55]});
const GRID = (cols: number, rows: number): OpenOpts => ({depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols, rows, ...slimSash(cols, rows)});
const DOOR = (back: Col = C.door): OpenOpts => ({depth: 0.24, edge: 0.07, bar: 0.05, frame: C.frame, back});
const sash = (s: number, w: number, y: [number, number], cols = 2): Win => ({s, w, y, o: SASH(y[1] - y[0], cols)});
const grid = (s: number, w: number, y: [number, number], cols: number, rows: number): Win => ({s, w, y, o: GRID(cols, rows)});
const door = (s: number, w: number, y: [number, number], back: Col = C.door): Win => ({s, w, y, o: DOOR(back)});
const cols = (ss: number[], w: number, ys: [number, number][], n = 2): Win[] => ss.flatMap(s => ys.map(y => sash(s, w, y, n)));
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

/** A red-and-white hourglass shutter (zandloper): white leaf, red triangles from top and bottom meeting at its centre. */
function hourglassShutter(b: BuildingTools, F: FR, s: number, y0: number, y1: number, w: number, out: number) {
  const h = y1 - y0;
  slab(b, F.f, s, y0, w, h, 0.2, C.stone, out - 0.12);
  poly(b, F.f, s, y0, [[-w / 2 + 0.06, 0.06], [w / 2 - 0.06, 0.06], [0, h / 2]], 0.15, C.red, out - 0.02);
  poly(b, F.f, s, y0, [[0, h / 2], [w / 2 - 0.06, h - 0.06], [-w / 2 + 0.06, h - 0.06]], 0.15, C.red, out - 0.02);
}
/** `out` for a part laid on a house whose front stands `ho` m before its Front's line (`extra` gets the Front's mean plane). */
const onHouse = (F: FR, A: Front, ho: number) => ho - ((F.f.origin[0] - A.a[0]) * A.n[0] + (F.f.origin[1] - A.a[1]) * A.n[1]);
/** The front's frame moved `d` m out (a neck gable stands on its own house's plane). */
const shifted = (f: Frame, d: number): Frame => ({...f, origin: [f.origin[0] + f.n[0] * d, f.origin[1] + f.n[1] * d]});

export function buildNieuwezijdsVoorburgwal159177(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));

  // ---- the lots ------------------------------------------------------------------------------------------------------
  const NA: Pt = [-10.95, -20.55], NB: Pt = [-9.8, 2.5], SA: Pt = [-9.85, 2.55], SB: Pt = [-9.0, 19.6];
  const LN = Math.hypot(NB[0] - NA[0], NB[1] - NA[1]), tN: Pt = [(NB[0] - NA[0]) / LN, (NB[1] - NA[1]) / LN];
  const LS = Math.hypot(SB[0] - SA[0], SB[1] - SA[1]), tS: Pt = [(SB[0] - SA[0]) / LS, (SB[1] - SA[1]) / LS];
  const nN = norm2(-tN[1], tN[0]), nS = norm2(-tS[1], tS[0]);
  const sN = (p: Pt) => (p[0] - NA[0]) * tN[0] + (p[1] - NA[1]) * tN[1];
  const ring = (i: number): Pt[] => raw0.nativeRings[i].map(p => [p[0], p[1]] as Pt);
  const cut = (r: Pt[], f: (p: Pt) => number, lo: number, hi: number): Pt[] => clipSlab(r, f, lo, hi)[0][0];
  // pand 3: the three houses north of pand 2 at their party lines (s 10.5, 16.6; the first one's north side on the Tabak
  // house's slanting lot line), and its wing beyond: the lane strip (3DBAG 9.1), the court (12.2), the block east of the
  // houses (14.2) and the Spuistraat block (14.6)
  const gT = (p: Pt) => (p[0] + 10.7) * 0.309 + (p[1] + 14.7) * 0.951;
  const zOf = (p: Pt) => p[1], xOf = (p: Pt) => p[0];
  const row = cut(ring(3), sN, -99, 10.5), north = cut(ring(3), gT, -99, 0), east = cut(cut(row, gT, 0, 99), xOf, 9.6, 99);
  const lots: Pt[][] = [
    ring(0), ring(1).filter(p => p[0] > -10), ring(2), cut(cut(row, gT, 0, 99), xOf, -99, 9.6), ring(4),
    cut(ring(3), sN, 10.5, 16.6), cut(ring(3), sN, 16.6, 99),
    cut(north, zOf, -99, -28.6), cut(north, zOf, -28.6, 99), cut(east, xOf, -99, 14.0), cut(east, xOf, 14.0, 99),
  ];
  const nzS = {street: {a: SA, n: nS}}, lane = {street: {a: [20.8, -35.7] as Pt, n: norm2(-0.31, -0.95)}}, spui = {street: {a: [25.3, -21.9] as Pt, n: norm2(0.95, -0.31)}};
  // a gable's seat: the front cut down behind it, 0.3 m past the party lines; the roof runs back from it
  const seat = (o: Pt, t: Pt, s0: number, s1: number, y: number) => ({across: true, steps: [gableSeat([o[0] + t[0] * (s0 - 0.3), o[1] + t[1] * (s0 - 0.3)], [o[0] + t[0] * (s1 + 0.3), o[1] + t[1] * (s1 + 0.3)], y)]});
  const HOUSES: Record<number, HouseShell> = {
    // neck gables: a saddle running back from the bell gable on the front
    4: {depth: 14, eaves: 10.65, ridge: 12.9, rear: 4.9, ...seat(NA, tN, 0, 5.75, 10.55)},
    0: {depth: 12.5, eaves: 11.25, ridge: 13.7, rear: 16.4, ...nzS, ...seat(SA, tS, 6.0, 11.75, 11.15)},
    1: {depth: 30, eaves: 11.0, ridge: 13.3, ...nzS, ...seat(SA, tS, 11.75, 17.05, 10.7)},
    // cornice houses: a short slope back from the attic top; the MIU house flat
    3: {depth: 30, eaves: 13.65, ridge: 13.75, run: 0.4},
    5: {depth: 12, eaves: 15.9, ridge: 17.6, run: 3.0, rear: 14.2},
    6: {depth: 12, eaves: 18.0, ridge: 18.9, run: 2.0, rear: 14.2},
    2: {depth: 12, eaves: 16.5, ridge: 17.0, run: 1.5, rear: 11.0, ...nzS},
    // the north-east wing: lane strip, court, Spuistraat block (flat)
    7: {depth: 40, eaves: 9.5, ridge: 9.6, run: 0.4, ...lane},
    8: {depth: 40, eaves: 12.2, ridge: 12.3, run: 0.4, ...lane},
    9: {depth: 40, eaves: 14.2, ridge: 14.3, run: 0.4, ...spui},
    10: {depth: 40, eaves: 14.6, ridge: 14.7, run: 0.4, ...spui},
  };
  const shells = houseShells(snapAcrossPands(split.flat() as never, pandOf) as unknown as Surface[], pandOf, lots, {a: NA, n: nN}, HOUSES);
  const src: Src = {...raw0, surfacePand: shells.pands, surfaces: weldTJunctions(shells.surfaces as never) as never};
  const party = isParty(shells.party);

  const inside = (r: Pt[], p: Pt) => {
    let c = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, zi] = r[i], [xj, zj] = r[j];
      if ((zi > p[1]) !== (zj > p[1]) && p[0] < (xj - xi) * (p[1] - zi) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  const lotOf = (p: Pt) => lots.findIndex(r => inside(r, p));
  const WALL: Record<number, Col> = {2: C.charcoal, 6: C.warm, 7: C.charcoal, 10: C.stone};
  const wallAt = (w: {n: P2; cx: number; cz: number}): Col => WALL[lotOf([w.cx - w.n[0] * 0.2, w.cz - w.n[1] * 0.2])] ?? C.brick;

  // ---- Nieuwezijds Voorburgwal, north part ------------------------------------------------------------------------------
  const HO = {tabak: 0.036, miu: 0.064, h3: 0.101, h4: 0.04, p2: 0.092, p0: 0.006, p1: 0.004};
  const fNZV_N: Front = {
    tag: 'w01-267',
    a: NA,
    b: NB,
    n: nN,
    ownEdge: true, joinSplit: true,
    segs: [
      // the Tabak house: white shop front with two shop windows under transoms and the door; two storeys of three bays
      {s: [0, 5.75], bands: [[4.5, C.stone], [99, C.brick]], wins: [
        ...[1.0, 2.95].flatMap(s => [grid(s, 1.5, [0.7, 2.55], 2, 1), grid(s, 1.5, [3.05, 4.0], 3, 1)]),
        door(4.75, 1.0, [0.05, 2.55]), grid(4.75, 1.0, [3.05, 4.0], 2, 1),
        ...cols([0.75, 2.62, 4.5], 1.3, [[4.75, 7.4], [8.2, 10.05]]),
      ]},
      // the MIU house: marble plinth with three doors, three bays, white attic with a small light
      {s: [5.75, 10.5], bands: [[3.2, C.marble], [12.25, C.brick], [99, C.stone]], wins: [
        ...[6.7, 8.2, 9.8].map(s => door(s, 1.1, [0.1, 2.25])),
        ...cols([6.55, 8.18, 9.7], 1.1, [[3.45, 5.9], [6.6, 9.3], [10.1, 11.7]]),
        grid(8.05, 0.55, [12.55, 12.95], 2, 1),
      ]},
      // marble plinth with three doors, four storeys of three bays, white attic
      {s: [10.5, 16.6], bands: [[3.2, C.marble], [14.1, C.brick], [99, C.stone]], wins: [
        ...[11.95, 13.55, 15.35].map(s => door(s, 1.0, [0.1, 2.4])),
        ...cols([11.68, 13.5, 15.38], 1.15, [[3.45, 6.25], [7.0, 9.1], [9.95, 11.6], [12.25, 13.65]]),
      ]},
      // raised ground floor over a basement, five storeys of three bays of small-paned sashes, white attic
      {s: [16.6, 23.05], bands: [[1.15, C.charcoal], [15.95, C.warm], [99, C.stone]], wins: [
        door(17.75, 1.2, [1.3, 4.05]), grid(17.75, 1.2, [4.2, 5.5], 2, 2),
        ...[19.75, 21.7].flatMap(s => [grid(s, 1.4, [1.4, 5.5], 3, 4), grid(s, 1.0, [0.3, 0.95], 2, 1)]),
        ...[17.75, 19.75, 21.7].flatMap(s => [grid(s, 1.4, [6.45, 8.7], 3, 3), grid(s, 1.4, [9.45, 11.25], 3, 3),
          grid(s, 1.35, [12.0, 13.65], 3, 2), grid(s, 1.3, [14.3, 15.6], 3, 2)]),
      ]},
    ],
    extra: (t, F) => {
      // the Tabak house: frieze cornice and dark fascia over the shop front, the neck gable with its hourglass shutters
      const oT = onHouse(F, fNZV_N, HO.tabak);
      slab(t, F.f, 2.0, 2.6, 4.0, 0.42, 0.12, C.marble, oT - 0.04);
      letters(t, F.f, 'TABAK', 1.6, 2.68, oT + 0.08, 0.045, 0.02, C.stone);
      cornice(t, F.f, 0, 5.75, 4.2, {h: 0.3, proj: 0.25, col: C.stone, out: oT - 0.04});
      bellGable(t, shifted(F.f, oT), {x0: 0.02, x1: 5.73, axis: 2.75, neckHalf: 1.6, shoulderY: 10.65, clawTopY: 12.9, corniceY: 13.25, corniceH: 0.2, corniceHalf: 1.9, apexY: 14.1, thick: 0.45},
        {flush: true, brick: C.brick, stone: C.stone, frame: C.frame, footY: 10.55, band: 0.26, feet: {kind: 'scroll', r: 0.36}, crest: {kind: 'palmette', h: 0.6}, lights: [{s: 2.75, w: 1.15, y: [10.75, 12.15], cols: 3, rows: 3, sill: C.stone}]});
      for (const s of [1.87, 3.63]) hourglassShutter(t, F, s, 10.75, 12.15, 0.55, oT);
      // the MIU house: gold fascia lettering, the gable plaque, attic mouldings and cornice
      const oM = onHouse(F, fNZV_N, HO.miu);
      letters(t, F.f, 'MIU', 7.4, 2.55, oM + 0.02, 0.06, 0.03, C.gold);
      slab(t, F.f, 8.2, 6.0, 2.0, 0.5, 0.1, C.stone, oM - 0.04);
      slab(t, F.f, 8.12, 12.15, 4.75, 0.12, 0.16, C.stone, oM - 0.04);
      cornice(t, F.f, 5.75, 10.5, 13.2, {h: 0.45, proj: 0.4, col: C.stone, out: oM - 0.04});
      // house 3: attic cartouche, mouldings and cornice
      const o3 = onHouse(F, fNZV_N, HO.h3);
      slab(t, F.f, 13.55, 14.0, 6.1, 0.12, 0.16, C.stone, o3 - 0.04);
      poly(t, F.f, 13.55, 14.45, [[-0.7, 0], [0.7, 0], [0.55, 0.45], [0, 0.7], [-0.55, 0.45]], 0.14, C.stone, o3 - 0.04);
      cornice(t, F.f, 10.5, 16.6, 15.3, {h: 0.6, proj: 0.45, col: C.stone, out: o3 - 0.04});
      // house 4: stoop, attic and its cornice
      const o4 = onHouse(F, fNZV_N, HO.h4);
      // the landing with its flight down south along the front, rails (b_20250109_1300_Track10_Sphere_00183, recording_2025-06-30_05-16-46_00832)
      stoop(t, shifted(F.f, o4 - 0.05), {t0: 17.05, t1: 18.45, top: 1.3, depth: 1.4, flights: [{t: 18.45, dir: 1, n: 4}], stone: C.plinth, rail: C.flatRoof});
      slab(t, F.f, 19.8, 15.85, 6.45, 0.12, 0.16, C.stone, o4 - 0.04);
      cornice(t, F.f, 16.6, 23.05, 17.1, {h: 0.9, proj: 0.5, col: C.stone, out: o4 - 0.04});
    },
  };

  // ---- Nieuwezijds Voorburgwal, south part ------------------------------------------------------------------------------
  const fNZV_S: Front = {
    tag: 'w04-267',
    a: SA,
    b: SB,
    n: nS,
    ownEdge: true, joinSplit: true,
    segs: [
      // pand 2: white ground floor with two entrances, charcoal brick, three bays, white attic
      {s: [0, 6.0], bands: [[3.75, C.stone], [14.6, C.charcoal], [99, C.stone]], wins: [
        door(2.05, 2.5, [0.05, 2.85]), door(4.7, 1.0, [0.05, 2.85]), grid(4.7, 1.0, [2.95, 3.35], 2, 1),
        ...cols([1.2, 3.0, 4.8], 1.3, [[4.3, 7.1], [8.2, 10.8], [11.7, 13.6]]),
      ]},
      // pand 0: stoop door in an arched case, two tall windows, two storeys of three bays, basement lights
      {s: [6.0, 11.75], bands: [[99, C.brick]], wins: [
        door(7.05, 1.05, [1.6, 3.5]), grid(7.05, 1.05, [3.6, 4.5], 2, 1),
        ...[8.9, 10.6].flatMap(s => [grid(s, 1.2, [1.75, 4.75], 2, 3), grid(s, 1.0, [0.3, 1.2], 2, 1)]),
        ...cols([7.1, 8.9, 10.6], 1.3, [[5.9, 8.0]]), ...cols([7.0, 10.75], 0.9, [[8.95, 10.4]]), ...cols([8.9], 1.35, [[8.95, 10.4]]),
      ]},
      // pand 1: stoop door, two tall windows, two storeys of three bays
      {s: [11.75, 17.05], bands: [[99, C.brick]], wins: [
        door(12.6, 1.05, [1.1, 3.4]), grid(12.6, 1.05, [3.5, 4.6], 2, 1),
        ...[14.45, 16.1].flatMap(s => [grid(s, 1.1, [1.9, 4.75], 2, 3), grid(s, 0.9, [0.3, 1.2], 2, 1)]),
        ...cols([12.8, 14.45, 16.1], 1.1, [[5.7, 7.7], [8.5, 10.0]]),
      ]},
    ],
    extra: (t, F) => {
      // pand 2: the curved dark canopy over the double door, ground-floor cornice, balconettes, attic and dentil cornice
      const o2 = onHouse(F, fNZV_S, HO.p2);
      for (let k = 0; k < 5; k++) {
        const a0 = (k / 5) * Math.PI / 2, a1 = ((k + 1) / 5) * Math.PI / 2, r = 0.9;
        const z0 = r * Math.sin(a0), z1 = r * Math.sin(a1), y0 = 2.95 + 0.35 * Math.cos(a1);
        slab(t, F.f, 2.05, y0, 2.8, 0.06 + 0.35 * (Math.cos(a0) - Math.cos(a1)), z1 - z0 + 0.02, C.marble, o2 + z0);
      }
      for (const s of [0.75, 3.35]) slab(t, F.f, s, 0, 0.06, 3.0, 0.06, C.marble, o2 + 0.85);
      cornice(t, F.f, 0, 6.0, 3.4, {h: 0.35, proj: 0.3, col: C.stone, out: o2 - 0.04});
      for (const s of [1.2, 3.0, 4.8]) {
        slab(t, F.f, s, 8.2, 1.4, 0.06, 0.22, C.frame, o2 - 0.04);
        slab(t, F.f, s, 8.95, 1.4, 0.05, 0.22, C.frame, o2 - 0.04);
        for (let j = 0; j < 8; j++) slab(t, F.f, s - 0.62 + j * 0.177, 8.26, 0.03, 0.69, 0.03, C.frame, o2 + 0.12);
      }
      cornice(t, F.f, 0, 6.0, 15.6, {h: 0.9, proj: 0.5, col: C.stone, out: o2 - 0.04});
      for (let k = 0; k < 20; k++) slab(t, F.f, 0.2 + k * 0.29, 15.72, 0.12, 0.16, 0.12, C.stone, o2 + 0.1);
      // pand 0: arched door case and stoop, the inscription band, the neck gable with lions, light and medallion
      const o0 = onHouse(F, fNZV_S, HO.p0);
      for (const side of [-1, 1]) slab(t, F.f, 7.05 + side * 0.66, 1.5, 0.26, 3.1, 0.18, C.stone, o0 - 0.08);
      poly(t, F.f, 7.05, 4.55, [[-0.79, 0], [0.79, 0], [0.79, 0.15], [0.55, 0.5], [0, 0.68], [-0.55, 0.5], [-0.79, 0.15]], 0.18, C.stone, o0 - 0.08);
      // the landing before the arched door case, its flight down south along the front over the basement light, rails (Track10_Sphere_00130)
      stoop(t, shifted(F.f, o0 - 0.05), {t0: 6.25, t1: 7.85, top: 1.5, depth: 1.3, flights: [{t: 7.85, dir: 1, n: 5}], stone: C.plinth, rail: C.flatRoof});
      // grey stone dress; the lions on its shoulders drawn as the kit's carved feet, the oval's bell as a plain disc
      bellGable(t, shifted(F.f, o0), {x0: 6.02, x1: 11.73, axis: 8.9, neckHalf: 1.42, shoulderY: 11.25, clawTopY: 13.3, corniceY: 14.7, corniceH: 0.24, corniceHalf: 1.74, apexY: 15.65, thick: 0.45},
        {flush: true, brick: C.brick, stone: C.plinth, frame: C.frame, footY: 11.15, band: 0.22, feet: {kind: 'carved', w: 1.3, h: 1.5}, lights: [{s: 8.9, w: 1.1, y: [11.35, 12.6], cols: 2, sill: C.stone}]});
      ringSlab(t, F.f, 8.9, 13.8, 0.3, 0.46, 0.12, C.plinth, o0, 14);
      poly(t, F.f, 8.9, 13.8, Array.from({length: 14}, (_, k): [number, number] => [0.31 * Math.cos(k / 7 * Math.PI), 0.31 * Math.sin(k / 7 * Math.PI)]), 0.06, C.door, o0);
      poly(t, F.f, 8.9, 13.62, [[-0.2, 0], [0.2, 0], [0.12, 0.12], [0.1, 0.3], [0, 0.4], [-0.1, 0.3], [-0.12, 0.12]], 0.12, C.stone, o0);
      // pand 1: stoop, the neck gable and its shuttered light
      const o1 = onHouse(F, fNZV_S, HO.p1);
      // the landing, its flight down south along the front, rails (Track10_Sphere_00130)
      stoop(t, shifted(F.f, o1 - 0.05), {t0: 11.85, t1: 13.35, top: 1.1, depth: 1.1, flights: [{t: 13.35, dir: 1, n: 3}], stone: C.plinth, rail: C.flatRoof});
      bellGable(t, shifted(F.f, o1), {x0: 11.77, x1: 17.03, axis: 14.45, neckHalf: 1.12, shoulderY: 11.0, clawTopY: 13.4, corniceY: 14.4, corniceH: 0.2, corniceHalf: 1.36, apexY: 15.35, thick: 0.45},
        {flush: true, brick: C.brick, stone: C.plinth, frame: C.frame, footY: 10.7, band: 0.2, feet: {kind: 'scroll', r: 0.32}, lights: [{s: 14.45, w: 1.2, y: [10.85, 12.25], cols: 2, rows: 1, glass: C.door, sill: C.stone}]});
      drawHoistBeam(t, {...F, f: shifted(F.f, o1)}, 14.45, 13.6, {c: C.stone, hookC: C.door, hood: {}, hook: {}});
    },
  };

  // ---- the lane side of pand 1 ---------------------------------------------------------------------------------------
  const fSouth: Front = {
    tag: 'w07-163',
    a: [-9.0, 19.6],
    b: [-0.8, 17.1],
    n: norm2(0.292, 0.957),
    ownEdge: true, joinSplit: true,
    segs: [{
      s: [0, 8.6],
      bands: [[3.6, C.stone], [99, C.brick]],
      wins: [
        door(3.2, 1.1, [0.1, 2.6], C.walnut), grid(3.2, 1.1, [2.75, 3.3], 2, 1),
        grid(5.1, 1.9, [0.6, 3.3], 3, 2), grid(7.15, 1.6, [0.6, 3.3], 2, 2),
        ...cols([2.3, 4.6, 6.9], 1.2, [[4.3, 6.4], [7.0, 8.9], [9.5, 10.6]]),
      ],
    }],
  };

  // ---- the north lane: two shops under dark brick (open retail bays, live retail 2D sweep 2026-12-17) -------------------------------------------------------------------
  const fNorth: Front = {
    tag: 'w03-342',
    a: [20.80, -35.70],
    b: [8.10, -31.70],
    n: norm2(-0.31, -0.95),
    ownEdge: true, joinSplit: true,
    segs: [
      {s: [0, 7.6], bands: [[3.55, C.walnut], [99, C.charcoal]], wins: [
        retailBay(3.5, 3.2, [0.35, 2.75]), door(6.2, 1.1, [0.05, 2.75]),
        ...cols([2.0, 4.1, 6.1], 1.05, [[4.0, 6.3], [6.9, 8.9]]),
      ]},
      {s: [7.6, 13.3], bands: [[3.35, C.stone], [99, C.charcoal]], wins: [
        retailBay(10.4, 3.1, [0.35, 2.85]),
        ...cols([9.1, 11.7], 1.1, [[4.0, 6.3], [6.9, 8.9]]),
      ]},
    ],
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    party(w) || w.len < 3.4 || w.yt - w.yb < 3.4;
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: [4.05, 6.75], pitch: 2.8, w: 1.2, o: SASH(2.7)}];
    if (w.yt > 10.2) rows.push({y: [7.45, 9.75], pitch: 2.8, w: 1.12, o: SASH(2.3)});
    return {bands: [[99, wallAt(w)]], rows};
  };

  // houseShells splits a front wall at its neighbours' roof corners: an opening across such a split is one window cut on both pieces
  for (const f of [fNZV_N, fNZV_S, fNorth, fSouth]) for (const g of f.segs) g.wins = g.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts: [fNZV_N, fNZV_S, fNorth, fSouth],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    wallFor: wallAt,
    zoned: zoneForWall,
    plain: isPlain,
  });
}
