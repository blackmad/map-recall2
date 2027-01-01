import type {BuildingTools} from './cultural-builders';
import {diamondLatticeRows, letters, patternPanel, poly, slab} from './nearbar-kit';
import {flushFaces, resetFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, mergeGableHalves, roofSlope, stripDormer, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {cornice, oculus, stoop, stoopFront, weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {clipSlab, houseShells, isParty, type HouseShell} from './canal-ensemble-kit';
import source from './geldersekade-2-16-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Geldersekade 2-16 & Prins Hendrikkade, the canal corner ensemble (7 BAG panden, Rijksmonumenten, anchored at BAG
 * 0363100012170907). Re-read 2026-12-09 (lane rereview-ens-b-20261209) front by front from the rectified Gemeente
 * Amsterdam panoramas (CC BY 4.0) of geldersekade-2-16-brief.md; every height checked against 3DBAG's front walls (the
 * Prins Hendrikkade west crops read 1.17x tall and are scaled to 3DBAG's gable apexes).
 *
 * Prins Hendrikkade east (s from the corner):
 *  - 0-4.6 the corner house (pand 3): cream stucco, one window column at 2.95 between grey trellis strips, two lattice
 *    panels above it, a heavy cornice 13.9-15.0 and a roof lantern to 17.6;
 *  - 4.6-9.0 (pand 1): brick spout gable, three bays at 5.3/6.7/8.15, four storeys, shoulder 13.6, apex 17.0, one gable light;
 *  - 9.0-15.4 (pand 0): brick gable with two white oculi beside a central gable window, three bays, shoulder 12.6, apex 17.3;
 *  - 15.4-23.2 (pand 2): the wide brick gable, three bays round a central loading-door column (two balconied doors), a white
 *    string course, two small oculi and a top light in the gable, shoulder 13.7, apex 20.0.
 * Prins Hendrikkade west (s from the east end; one BAG pand, three houses):
 *  - 0-6.7: brick gable, three bays, apex 17.4; 6.7-14.6: dark brick cornice house, door and two bays, a wide white dormer;
 *  - 14.6-23.4: the warehouse: white timber ground floor, a central stack of loft doors between red shutters, paired small
 *    windows either side, an arched light in the triangle gable, hoist beam; apex 15.0.
 * Geldersekade (s from the south):
 *  - 0-8.3 charcoal brick, white stucco ground floor and door case, three bays, white entablature at 14.6-15.5;
 *  - 8.3-16.3 red-brown brick, three bays, white attic band with small lights, hipped roof;
 *  - north block (s from 0 at pand 4): 0-7.6 dark brick, three bays, stoop door, white attic with three lights and a white
 *    balustrade; 7.6-16.5 the Ship Chandlers Warehouse (no. 8): white shop front with two tall gridded windows, lettered
 *    frieze, four storeys of white-framed sashes, white attic and balustrade; 16.5-23.6 brown brick, tall ground-floor
 *    windows, white attic with a central window and a white balustrade; 23.6-28.6 narrow brown brick, three close bays,
 *    white attic and railing; 28.6-35.2 the white corner house, two bays, mansard with a central dormer.
 *
 * Roofs: each house is redrawn whole from its BAG lot (houseShells). Pands 0, 1, 2 and the east house of pand 4 run
 * through from one canal to the other: each is cut at a line parallel to the Geldersekade into a Prins Hendrikkade house
 * (a gable-fronted saddle, `across`) and a Geldersekade house (its own saddle or deck behind the cornice), so every front
 * stands under its own roof; the west BAG pand is cut into its three houses at 3DBAG's front steps.
 */
const C = {
  brick: 'brick',
  pink: 'pink',
  charcoal: 'greyBrick',
  red: 'red',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  beam: 'bronze',
  tile: 'ochre',
  greyTile: 'copper',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Pt = [number, number];
type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (h: number, cols = 2): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.05, frame: C.frame, cols, bars: [h * 0.55]});
const GRID = (cols: number, rows: number): OpenOpts => ({depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols, rows, ...slimSash(cols, rows)});
const DOOR = (back: Col = C.dark): OpenOpts => ({depth: 0.24, edge: 0.07, bar: 0.05, frame: C.frame, back});
const sash = (s: number, w: number, y: [number, number], cols = 2): Win => ({s, w, y, o: SASH(y[1] - y[0], cols)});
const grid = (s: number, w: number, y: [number, number], cols: number, rows: number): Win => ({s, w, y, o: GRID(cols, rows)});
const door = (s: number, w: number, y: [number, number], back: Col = C.dark): Win => ({s, w, y, o: DOOR(back)});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cols = (ss: number[], w: number, ys: [number, number][], n = 2): Win[] => ss.flatMap(s => ys.map(y => sash(s, w, y, n)));

/** A light drawn on a gable above the shell's eaves (no wall to cut there): white frame, glass, a meeting bar. */
function gableLight(b: BuildingTools, F: FR, s: number, y0: number, y1: number, w: number, out = 0, back = 0.12) {
  // glass and frame stand `back` into the wall and 11 / 16 cm out of it: a gable's plane is known to a few cm only
  const e = 0.07, h = y1 - y0;
  slab(b, F.f, s, y0 + e, w - 2 * e, h - 2 * e, back + 0.11, 'glass', out - back);
  for (const side of [-1, 1]) slab(b, F.f, s + side * (w - e) / 2, y0, e, h, back + 0.16, C.frame, out - back);
  for (const y of [y0, y1 - e]) slab(b, F.f, s, y, w - 2 * e, e, back + 0.16, C.frame, out - back);
  slab(b, F.f, s, y0 + e, 0.05, h - 2 * e, back + 0.16, C.frame, out - back);
}
/** `out` for a part laid on a house whose front stands `ho` m before its Front's line (`extra` gets the Front's mean plane). */
const onHouse = (F: FR, A: Front, ho: number) => ho - ((F.f.origin[0] - A.a[0]) * A.n[0] + (F.f.origin[1] - A.a[1]) * A.n[1]);
/** A white door case: two jambs and a head round an opening s +- w/2, y0..y1. */
function doorCase(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, jamb = 0.2, out = 0) {
  for (const side of [-1, 1]) slab(b, F.f, s + side * (w / 2 + jamb / 2 - 0.04), y0, jamb, y1 - y0, 0.18, C.stone, out - 0.08);
  slab(b, F.f, s, y1, w + 2 * jamb, 0.28, 0.22, C.stone, out - 0.08);
}
/** A white attic balustrade of square balusters between dies (the kit's turned balusters weld into degenerate tips). */
function balustrade(b: BuildingTools, F: FR, t0: number, t1: number, y: number, h: number) {
  const W = t1 - t0, mid = (t0 + t1) / 2, dies = Math.max(2, Math.round(W / 2.4) + 1);
  slab(b, F.f, mid, y, W, 0.14, 0.34, C.stone, -0.06);
  slab(b, F.f, mid, y + h - 0.12, W + 0.04, 0.12, 0.38, C.stone, -0.07);
  const dieAt = Array.from({length: dies}, (_, k) => t0 + 0.16 + (W - 0.32) * k / (dies - 1));
  for (const t of dieAt) slab(b, F.f, t, y + 0.14, 0.32, h - 0.26, 0.3, C.stone, -0.04);
  for (let k = 0; k + 1 < dieAt.length; k++) {
    const a = dieAt[k] + 0.16, c = dieAt[k + 1] - 0.16, n = Math.max(1, Math.round((c - a) / 0.26));
    for (let j = 0; j < n; j++) slab(b, F.f, a + (c - a) * (j + 0.5) / n, y + 0.14, 0.1, h - 0.26, 0.1, C.stone, 0.06);
  }
}
/** A hoist beam at a gable's top. */
const hoist = (b: BuildingTools, F: FR, s: number, y: number) => slab(b, F.f, s, y, 0.18, 0.2, 1.1, C.beam, -0.2);

export function buildGeldersekade216(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));

  // ---- the lots ------------------------------------------------------------------------------------------------------
  const PH = {a: [9.08, -23.94] as Pt, n: norm2(-0.62, -0.78)};
  const PHW = {a: [-9.27, -9.46] as Pt, b: [-27.53, 5.14] as Pt};
  const GKN = {a: [3.16, 13.36] as Pt, n: norm2(0.95, 0.31)};
  const GKS = {a: [-3.66, 34.31] as Pt, n: norm2(0.95, 0.31)};
  const LW = Math.hypot(PHW.b[0] - PHW.a[0], PHW.b[1] - PHW.a[1]), tW: Pt = [(PHW.b[0] - PHW.a[0]) / LW, (PHW.b[1] - PHW.a[1]) / LW];
  const sW = (p: Pt) => (p[0] - PHW.a[0]) * tW[0] + (p[1] - PHW.a[1]) * tW[1];
  /** depth behind the Geldersekade line */
  const gk = (p: Pt) => -((p[0] - GKN.a[0]) * GKN.n[0] + (p[1] - GKN.a[1]) * GKN.n[1]);
  const ring = (i: number): Pt[] => raw0.nativeRings[i].map(p => [p[0], p[1]] as Pt);
  const cut = (r: Pt[], f: (p: Pt) => number, lo: number, hi: number): Pt[] => clipSlab(r, f, lo, hi)[0][0];
  // the west BAG pand: its three houses at 3DBAG's front steps (s 6.7 and 14.6); the through-lots cut parallel to the
  // Geldersekade where the Geldersekade house's roof ends (PDOK orthophoto)
  const east4 = cut(ring(4), sW, -99, 6.68);
  const GKD: Record<number, number> = {0: 7.0, 1: 4.5, 2: 9.0};
  const lots: Pt[][] = [
    cut(ring(0), gk, GKD[0], 99), cut(ring(1), gk, GKD[1], 99), cut(ring(2), gk, GKD[2], 99), ring(3),
    cut(east4, gk, 9.0, 99), ring(5), ring(6),
    cut(ring(4), sW, 6.68, 14.6), cut(ring(4), sW, 14.6, 99),
    cut(ring(0), gk, -99, GKD[0]), cut(ring(1), gk, -99, GKD[1]), cut(ring(2), gk, -99, GKD[2]), cut(east4, gk, -99, 9.0),
  ];
  const gkN = {street: GKN}, gkS = {street: GKS};
  const HOUSES: Record<number, HouseShell> = {
    // Prins Hendrikkade gables (3DBAG front apexes)
    0: {depth: 30, eaves: 12.6, ridge: 17.3, across: true},
    1: {depth: 30, eaves: 13.6, ridge: 17.0, across: true},
    2: {depth: 30, eaves: 13.7, ridge: 20.0, across: true},
    4: {depth: 30, eaves: 12.4, ridge: 17.4, across: true},
    7: {depth: 8.6, eaves: 11.4, ridge: 15.5, run: 3.5, rear: 10.8},
    8: {depth: 30, eaves: 10.2, ridge: 15.0, across: true},
    // the corner house: a mansard from its Geldersekade cornice
    3: {depth: 30, eaves: 15.0, ridge: 17.7, run: 1.8, ...gkN},
    // Geldersekade south
    5: {depth: 9, eaves: 11.9, ridge: 15.2, run: 2.5, rear: 10.8, ...gkS},
    6: {depth: 9.5, eaves: 15.5, ridge: 19.8, run: 4.2, rear: 14.8, ...gkS},
    // Geldersekade north: the through-lots' Geldersekade houses (decks behind the balustrades; the Ship Chandlers' saddle)
    9: {depth: 30, eaves: 16.3, ridge: 16.4, run: 0.4, ...gkN},
    10: {depth: 30, eaves: 15.3, ridge: 15.4, run: 0.4, ...gkN},
    11: {depth: 30, eaves: 17.1, ridge: 20.4, run: 3.5, ...gkN},
    12: {depth: 30, eaves: 17.1, ridge: 17.2, run: 0.4, ...gkN},
  };
  const shells = houseShells(snapAcrossPands(split.flat() as never, pandOf) as unknown as Surface[], pandOf, lots, PH, HOUSES);
  const src: Src = {...raw0, surfacePand: shells.pands, surfaces: weldTJunctions(shells.surfaces as never) as never};
  const party = isParty(shells.party);

  /** the lot a point stands in (walls and roofs take their house's colours) */
  const inside = (r: Pt[], p: Pt) => {
    let c = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, zi] = r[i], [xj, zj] = r[j];
      if ((zi > p[1]) !== (zj > p[1]) && p[0] < (xj - xi) * (p[1] - zi) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  const lotOf = (p: Pt) => lots.findIndex(r => inside(r, p));
  const WALL: Record<number, Col> = {3: C.stone, 5: C.pink, 9: C.pink, 10: C.pink, 6: C.charcoal, 7: C.charcoal, 11: C.charcoal, 12: C.charcoal};
  const ROOF: Record<number, Col> = {1: C.tile, 4: C.tile, 7: C.tile, 8: C.tile};
  const wallAt = (w: {n: P2; cx: number; cz: number}): Col => WALL[lotOf([w.cx - w.n[0] * 0.2, w.cz - w.n[1] * 0.2])] ?? C.brick;

  // ---- Prins Hendrikkade east -----------------------------------------------------------------------------------------
  const PR1: [number, number] = [2.1, 4.2], PR2: [number, number] = [5.2, 7.2], PR3: [number, number] = [8.4, 10.3], PR4: [number, number] = [11.5, 12.8];
  const OC1: [number, number] = [3.1, 5.4], OC2: [number, number] = [6.1, 8.4], OC3: [number, number] = [9.2, 11.2];
  const fPrinsE: Front = {
    tag: 'w02-322',
    a: PH.a,
    b: [-9.11, -9.58],
    n: PH.n,
    ownEdge: true,
    segs: [
      // the corner house: one window column between the trellis strips; ground-floor door and window
      {s: [0, 4.6], bands: [[99, C.stone]], wins: [
        sash(2.95, 1.15, [4.6, 7.1]), door(3.4, 1.0, [0.05, 2.4]), sash(1.2, 1.0, [1.0, 2.6]),
      ]},
      // spout gable: basement lights, four storeys of three bays
      {s: [4.6, 9.0], bands: [[99, C.brick]], wins: [
        ...cols([5.3, 6.7, 8.15], 0.9, [PR1, PR2, PR3, PR4]),
        ...[5.3, 6.7].map(s => sash(s, 0.8, [0.45, 1.6], 1)), door(8.15, 0.9, [0.05, 1.85]),
      ]},
      // the oculus gable: three bays of white-framed sashes
      {s: [9.0, 15.4], bands: [[99, C.brick]], wins: [
        ...cols([10.1, 12.15, 14.1], 1.2, [[0.9, 2.6], OC1, OC2, OC3]),
      ]},
      // the wide gable: three bays round the loading-door column
      {s: [15.4, 23.2], bands: [[99, C.brick]], wins: [
        ...[17.15, 19.45, 21.8].map(s => grid(s, 1.3, [0.6, 2.2], 3, 2)),
        ...[17.15, 19.45, 21.8].map(s => grid(s, 1.3, [2.8, 5.2], 3, 4)),
        ...[17.15, 19.45, 21.8].map(s => grid(s, 1.25, [6.2, 7.8], 3, 3)),
        ...[17.15, 21.8].flatMap(s => [grid(s, 1.25, [8.7, 10.4], 3, 3), grid(s, 1.25, [11.3, 13.0], 3, 3)]),
        door(19.45, 1.2, [8.7, 10.4]), door(19.45, 1.2, [11.3, 13.0]),
      ]},
    ],
    extra: (t, F) => {
      // corner house: trellis strips, lattice panels over the window, cornice and the roof lantern
      for (const [s, w] of [[0.15, 0.3], [1.8, 0.7], [4.1, 0.7]] as const) slab(t, F.f, s, 4.3, w, 9.4, 0.03, C.plinth, 0);
      patternPanel(t, F.f, 2.95, 8.0, 1.6, 2.4, diamondLatticeRows(9, 13, 8, 4), C.stone, C.plinth, 0.04, 0.09, 0);
      patternPanel(t, F.f, 2.95, 11.4, 1.6, 2.1, diamondLatticeRows(9, 11, 8, 4), C.stone, C.plinth, 0.04, 0.09, 0);
      for (const y of [7.4, 10.65]) slab(t, F.f, 2.95, y, 1.9, 0.18, 0.12, C.stone, 0);
      slab(t, F.f, 2.3, 3.9, 4.6, 0.3, 0.12, C.stone, 0);
      cornice(t, F.f, 0, 4.6, 13.9, {h: 1.1, proj: 0.5, col: C.stone, returns: 0.3});
      slab(t, F.f, 0.9, 15.0, 0.55, 2.0, 0.6, C.brick, -1.2);
      // spout gable: kneelers at the shoulders, the gable light, the spout's hoist beam
      for (const s of [4.85, 8.75]) slab(t, F.f, s, 13.45, 0.5, 0.3, 0.3, C.stone, -0.05);
      gableLight(t, F, 6.8, 13.8, 14.9, 0.9, onHouse(F, fPrinsE, -0.09));
      slab(t, F.f, 6.8, 16.7, 0.6, 0.35, 0.3, C.stone, -0.05);
      hoist(t, F, 6.8, 16.2);
      // oculus gable: shoulder scrolls, the central gable window, the two white oculi, the top light and beam
      for (const s of [9.25, 15.15]) slab(t, F.f, s, 12.5, 0.5, 0.35, 0.3, C.stone, -0.05);
      gableLight(t, F, 12.15, 12.6, 13.9, 1.2, onHouse(F, fPrinsE, -0.062));
      for (const s of [10.7, 13.6]) oculus(t, F.f, s, 13.15, 0.42, {ring: C.stone, frame: C.frame, out: onHouse(F, fPrinsE, -0.062)});
      gableLight(t, F, 12.15, 14.5, 15.7, 0.8, onHouse(F, fPrinsE, -0.062));
      hoist(t, F, 12.15, 16.6);
      // wide gable: string course, balcony rails at the loading doors, the R5 door, small oculi, the top light and beam
      slab(t, F.f, 19.3, 5.5, 7.8, 0.14, 0.1, C.stone, 0);
      for (const y of [8.7, 11.3]) {
        slab(t, F.f, 19.45, y - 0.12, 1.6, 0.12, 0.45, C.stone, -0.05);
        slab(t, F.f, 19.45, y, 1.5, 0.9, 0.03, C.dark, 0.38);
      }
      gableLight(t, F, 19.45, 13.75, 15.2, 1.15, onHouse(F, fPrinsE, 0.055));
      for (const s of [17.15, 21.8]) oculus(t, F.f, s, 14.8, 0.28, {ring: C.stone, frame: C.frame, out: onHouse(F, fPrinsE, 0.055)});
      gableLight(t, F, 19.45, 16.1, 17.3, 0.8, onHouse(F, fPrinsE, 0.055));
      hoist(t, F, 19.45, 18.4);
    },
  };

  // ---- Prins Hendrikkade west ------------------------------------------------------------------------------------------
  const WP = [15.6, 16.8, 21.3, 22.55], WC = 19.05;
  const fPrinsW: Front = {
    tag: 'w01-321',
    a: PHW.a,
    b: PHW.b,
    n: PH.n,
    ownEdge: true,
    segs: [
      // gable house: door and two ground-floor windows, three bays, the centre bay on into the gable
      {s: [0, 6.68], bands: [[99, C.brick]], wins: [
        door(1.25, 1.0, [0.05, 2.5]), ...[3.35, 5.45].map(s => sash(s, 1.15, [1.45, 3.6])),
        ...cols([1.25, 3.35, 5.45], 1.15, [[4.3, 6.5], [7.9, 9.8]]),
        sash(1.25, 1.0, [10.3, 11.4]), sash(3.35, 1.15, [10.3, 11.4]), sash(5.45, 0.65, [10.4, 11.4], 1),
      ]},
      // the dark cornice house: door with a transom left, three bays
      {s: [6.68, 14.6], bands: [[99, C.charcoal]], wins: [
        door(8.2, 1.0, [0.05, 2.05]), grid(8.2, 1.0, [2.2, 3.7], 2, 1),
        ...[10.35, 12.5].map(s => sash(s, 1.15, [1.45, 3.7])),
        ...cols([8.2, 10.35, 12.5], 1.15, [[4.3, 6.6], [7.9, 9.9]]),
      ]},
      // the warehouse: five timber bays at the street (transoms over doors and windows), paired windows, the loft stack
      {s: [14.6, 23.4], bands: [[99, C.brick]], wins: [
        ...[15.55, 17.35, 18.95, 20.55, 22.3].map(s => grid(s, 1.45, [2.15, 2.8], 3, 1)),
        ...[17.35, 18.95, 20.55].map(s => door(s, 1.4, [0.05, 1.95])),
        ...[15.55, 22.3].map(s => grid(s, 1.4, [0.6, 1.95], 2, 1)),
        ...WP.flatMap(s => [grid(s, 0.7, [4.0, 5.3], 2, 2), grid(s, 0.7, [6.5, 7.9], 2, 2)]),
        ...[16.8, 21.3].map(s => grid(s, 0.7, [9.2, 10.15], 2, 2)),
        grid(WC, 1.55, [3.2, 5.2], 2, 2), grid(WC, 1.55, [5.7, 7.7], 2, 2), grid(WC, 1.55, [8.3, 10.15], 2, 2),
      ]},
    ],
    extra: (t, F) => {
      // gable house: the centre bay's gable lights 
      gableLight(t, F, 3.35, 12.1, 13.85, 1.05, onHouse(F, fPrinsW, 0.152));
      gableLight(t, F, 3.35, 14.5, 15.2, 0.6, onHouse(F, fPrinsW, 0.152));
      hoist(t, F, 3.35, 16.4);
      // cornice house: cornice and the wide white dormer with three lights
      cornice(t, F.f, 6.68, 14.6, 10.9, {h: 0.5, proj: 0.7, col: C.stone, out: onHouse(F, fPrinsW, 0.117) - 0.04});
      resetFaces();
      stripDormer(t, F, {t0: 8.6, t1: 12.3, y0: 11.8, y1: 13.3, out: -0.4, depth: 1.6, wall: C.stone, cap: C.stone,
        lights: [9.3, 10.45, 11.6].map(s => grid(s, 0.95, [12.3, 13.05], 2, 1))});
      flushFaces(t);
      // warehouse: white posts and beam over the street floor, red shutters beside the loft stack, the arched gable light
      slab(t, F.f, 19.0, 2.85, 8.8, 0.4, 0.14, C.stone, 0);
      for (const s of [14.75, 16.45, 18.2, 19.7, 21.4, 23.25]) slab(t, F.f, s, 0, 0.18, 2.85, 0.1, C.stone, 0);
      for (const [y0, y1] of [[3.2, 5.2], [5.7, 7.7], [8.3, 10.15], [10.8, 12.1]] as const) {
        for (const side of [-1, 1]) slab(t, F.f, WC + side * 1.25, y0, 0.85, y1 - y0, 0.06, C.red, 0.02);
        slab(t, F.f, WC, y0 - 0.12, 1.75, 0.12, 0.12, C.stone, 0);
      }
      gableLight(t, F, WC, 10.8, 12.1, 1.5, onHouse(F, fPrinsW, 0.062));
      poly(t, F.f, WC, 12.1, [[-0.75, 0], [0.75, 0], [0.55, 0.3], [0, 0.42], [-0.55, 0.3]], 0.05, C.frame, 0);
      hoist(t, F, WC, 14.2);
    },
  };

  // ---- Geldersekade south (s from the south end) -----------------------------------------------------------------------
  const fGelderS: Front = {
    tag: 'w05-108',
    a: GKS.a,
    b: [1.31, 19.04],
    n: GKS.n,
    ownEdge: true,
    segs: [
      {s: [0, 8.3], bands: [[4.7, C.stone], [99, C.charcoal]], wins: [
        ...[1.7, 6.9].map(s => grid(s, 1.3, [1.2, 3.9], 2, 3)), door(4.3, 1.1, [0.3, 2.5]), grid(4.3, 1.1, [2.6, 3.4], 3, 1),
        ...cols([1.7, 4.3, 6.9], 1.3, [[5.0, 8.0], [8.9, 11.3], [12.3, 14.1]]),
      ]},
      {s: [8.3, 16.3], bands: [[9.7, C.pink], [99, C.stone]], wins: [
        ...[10.6, 12.75].map(s => sash(s, 1.3, [0.6, 2.7])), door(14.85, 1.1, [0.1, 2.5]),
        ...cols([10.6, 12.75, 14.85], 1.3, [[3.5, 5.7], [6.5, 8.7]]),
        ...[9.15, 10.35, 11.1, 13.2, 14.5].map(s => grid(s, 0.5, [10.1, 10.8], 1, 1)),
      ]},
    ],
    extra: (t, F) => {
      slab(t, F.f, 4.15, 4.7, 8.3, 0.45, 0.16, C.stone, 0);
      doorCase(t, F, 4.3, 1.1, 0.3, 3.45, 0.22, onHouse(F, fGelderS, -0.383));
      cornice(t, F.f, 0, 8.3, 14.6, {h: 0.9, proj: 0.55, col: C.stone, out: onHouse(F, fGelderS, -0.383) - 0.04});
      doorCase(t, F, 14.85, 1.1, 0.1, 2.6, 0.18, onHouse(F, fGelderS, -0.267));
      cornice(t, F.f, 8.3, 16.3, 11.35, {h: 0.55, proj: 0.55, col: C.stone, out: onHouse(F, fGelderS, -0.267) - 0.04});
    },
  };

  // ---- Geldersekade north (s from pand 4's south corner) ---------------------------------------------------------------
  const fGelderN: Front = {
    tag: 'w04-109',
    a: GKN.a,
    b: [14.12, -20.23],
    n: GKN.n,
    ownEdge: true,
    segs: [
      // pand 4: dark brick, a stoop door, three bays, white attic
      // a grey hardstone plinth (1.1 m) holds the souterrain lights (b_20250108_1349_Track19_Sphere_00454)
      {s: [0, 7.6], bands: [[1.1, C.plinth], [14.75, C.charcoal], [99, C.stone]], wins: [
        ...[1.5, 3.8].flatMap(s => [sash(s, 1.3, [2.4, 4.65]), grid(s, 1.1, [0.4, 1.3], 2, 1)]),
        door(6.1, 1.1, [1.15, 3.4]), grid(6.1, 1.1, [3.5, 4.65], 2, 1),
        ...cols([1.5, 3.8, 6.1], 1.35, [[5.35, 7.75], [8.45, 10.95], [11.75, 13.4]]),
        ...[1.5, 3.8, 6.1].map(s => grid(s, 0.9, [15.25, 15.8], 3, 1)),
      ]},
      // the Ship Chandlers Warehouse: white shop front, lettered frieze, four storeys of gridded sashes, white attic
      {s: [7.6, 16.5], bands: [[5.75, C.stone], [15.1, C.charcoal], [99, C.stone]], wins: [
        ...[9.4, 14.7].map(s => grid(s, 1.8, [0.95, 5.3], 3, 5)), door(12.05, 1.0, [0.95, 3.5]), grid(12.05, 1.0, [3.6, 4.35], 2, 1),
        ...[9.4, 12.05, 14.7].flatMap(s => [grid(s, 1.35, [6.15, 8.5], 3, 4), grid(s, 1.35, [9.05, 10.7], 3, 3),
          grid(s, 1.35, [11.4, 12.75], 3, 2), grid(s, 1.35, [13.4, 14.85], 3, 2)]),
      ]},
      // brown brick with tall ground-floor windows and a glazed door, white attic with a central window
      {s: [16.5, 23.6], bands: [[14.0, C.pink], [99, C.stone]], wins: [
        ...[18.0, 20.1].map(s => grid(s, 1.3, [1.0, 5.3], 2, 5)), door(22.2, 0.95, [0.3, 2.5]), grid(22.2, 1.1, [2.7, 5.2], 2, 3),
        grid(23.2, 0.35, [1.0, 2.6], 1, 1),
        ...[18.0, 20.1, 22.2].flatMap(s => [grid(s, 1.35, [6.3, 8.25], 3, 3), grid(s, 1.35, [9.0, 11.0], 3, 3), grid(s, 1.35, [11.8, 13.4], 3, 2)]),
        sash(20.1, 1.2, [14.1, 15.3]),
      ]},
      // narrow brown brick: three close bays, white attic with small lights
      {s: [23.6, 28.6], bands: [[13.7, C.pink], [99, C.stone]], wins: [
        ...cols([24.55, 25.95, 27.35], 1.0, [[1.6, 4.4], [5.4, 7.5], [8.5, 10.6], [11.4, 12.9]]),
        ...[24.55, 25.95, 27.35].map(s => grid(s, 0.9, [0.1, 0.9], 2, 1)),
        ...[24.55, 25.95, 27.35].map(s => grid(s, 0.8, [13.9, 14.4], 2, 1)),
      ]},
      // the white corner house: shop windows under two bays of sashes
      {s: [28.6, 35.2], bands: [[99, C.stone]], wins: [
        ...[30.15, 32.7].map(s => grid(s, 1.6, [1.0, 3.6], 3, 1)), door(34.2, 1.0, [0.05, 2.5]),
        ...cols([30.15, 32.7], 1.0, [[4.95, 7.3], [8.3, 10.6], [11.6, 13.4]]),
      ]},
    ],
    extra: (t, F) => {
      // pand 4: stoop, attic cornice, balustrade
      // the landing before the door, its flight down south along the front, iron rails (Track19_Sphere_00452/00454)
      stoop(t, F.f, {t0: 5.4, t1: 7.0, top: 1.15, depth: 1.2, flights: [{t: 5.4, dir: -1, n: 4}], stone: C.plinth, rail: C.flatRoof});
      doorCase(t, F, 6.1, 1.1, 1.15, 4.75, 0.18, onHouse(F, fGelderN, -0.023));
      cornice(t, F.f, 0, 7.6, 16.55, {h: 0.55, proj: 0.4, col: C.stone});
      balustrade(t, F, 0.1, 7.5, 17.1, 0.8);
      // Ship Chandlers: pilasters, lettered frieze, door crest, attic swag, cornice, balustrade
      for (const s of [7.8, 11.2, 12.9, 16.3]) slab(t, F.f, s, 0, 0.35, 5.75, 0.12, C.stone, 0);
      slab(t, F.f, 12.05, 5.3, 8.9, 0.45, 0.16, C.stone, 0);
      letters(t, F.f, 'SHIP CHANDLERS WAREHOUSE', 12.05, 5.35, 0.16, 0.045, 0.02, C.dark);
      poly(t, F.f, 12.05, 4.4, [[-0.7, 0], [0.7, 0], [0.45, 0.35], [0, 0.5], [-0.45, 0.35]], 0.1, C.stone, 0);
      // Ship Chandlers: the low stoop straight out to the pavement between rails (Track19_Sphere_00449/00451)
      stoopFront(t, F.f, {t: 12.05, w: 1.7, top: 0.95, depth: 0.7, n: 3, stone: C.plinth, rail: C.flatRoof});
      poly(t, F.f, 12.05, 15.7, [[-1.2, 0.5], [-0.6, 0.15], [0, 0], [0.6, 0.15], [1.2, 0.5], [1.2, 0.62], [0.6, 0.3], [0, 0.15], [-0.6, 0.3], [-1.2, 0.62]], 0.08, C.stone, 0.02);
      cornice(t, F.f, 7.6, 16.5, 16.55, {h: 0.55, proj: 0.4, col: C.stone});
      balustrade(t, F, 7.7, 16.4, 17.1, 0.8);
      // brown house: attic consoles, cornice and balustrade
      for (const s of [16.8, 19.05, 21.15, 23.3]) slab(t, F.f, s, 14.0, 0.3, 1.8, 0.14, C.stone, 0.02);
      cornice(t, F.f, 16.5, 23.6, 15.8, {h: 0.5, proj: 0.4, col: C.stone});
      balustrade(t, F, 16.6, 23.5, 16.3, 0.85);
      // narrow house: cornice and the white openwork railing
      cornice(t, F.f, 23.6, 28.6, 14.85, {h: 0.45, proj: 0.35, col: C.stone});
      slab(t, F.f, 26.1, 15.3, 5.0, 0.12, 0.1, C.stone, 0);
      slab(t, F.f, 26.1, 15.95, 5.0, 0.1, 0.1, C.stone, 0);
      for (let k = 0; k <= 10; k++) slab(t, F.f, 23.7 + k * 0.48, 15.3, 0.06, 0.75, 0.06, C.stone, 0.02);
      // white corner house: ground-floor band, cornice, the mansard's central dormer with scroll cheeks
      slab(t, F.f, 31.9, 3.9, 6.6, 0.25, 0.12, C.stone, 0);
      cornice(t, F.f, 28.6, 35.2, 14.3, {h: 0.7, proj: 0.4, col: C.stone, returns: 0.3});
      slab(t, F.f, 31.4, 15.0, 1.5, 2.2, 1.4, C.stone, -1.55);
      gableLight(t, F, 31.4, 15.2, 16.9, 0.95, -0.15, 0.01);
      slab(t, F.f, 31.4, 17.2, 1.8, 0.2, 1.5, C.stone, -1.6);
      for (const side of [-1, 1]) poly(t, F.f, 31.4 + side * 0.95, 15.0, [[-0.2, 0], [0.2, 0], [0.12, 0.6], [0, 0.75], [-0.12, 0.6]], 0.12, C.stone, -0.3);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    party(w) || w.len < 3.4 || w.yt - w.yb < 3.4 || (Math.abs(w.cx) < 8 && Math.abs(w.cz) < 12);
  // the inner courts' walls (seen only from above): a sash per storey
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: [4.05, 6.75], pitch: 2.8, w: 1.2, o: SASH(2.7)}];
    if (w.yt > 10.2) rows.push({y: [7.45, 9.75], pitch: 2.8, w: 1.12, o: SASH(2.3)});
    return {bands: [[99, wallAt(w)]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fPrinsE, fPrinsW, fGelderS, fGelderN],
    wall: C.brick,
    roof: C.greyTile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => {
      if (roofSlope(s) < 12) return C.flatRoof;
      const r = s.rings[0], c: Pt = [r.reduce((m, p) => m + p[0], 0) / r.length, r.reduce((m, p) => m + p[2], 0) / r.length];
      return ROOF[lotOf(c)] ?? C.greyTile;
    },
    wallFor: wallAt,
    zoned: zoneForWall,
    plain: isPlain,
  });
}
