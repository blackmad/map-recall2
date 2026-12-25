import type {BuildingTools} from './cultural-builders';
import {archSlab, disc, poly, segBand, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, retailBay, squareFrontTops, type FrontTop, type Win} from './hand-block-kit';
/** An open retail bay from s0 to s1 (live retail, 2D sweep 2026-12-17): one void per shop; the pui posts, bands and house
 *  doors stay. */
const bay = (s0: number, s1: number, top: number): Win => retailBay((s0 + s1) / 2, s1 - s0, [0.1, top]);
import {houseShells, isParty, type HouseShell} from './canal-ensemble-kit';
import type {BellCrestSpec} from './shell-gable-fit';
import {scrollNeckGable} from './canal-gables';
import {steppedGable} from '../../src/canalRecall/landmarks/steppedGable';
import {bell, cells, cornice, dormer, faceWindow, footScroll, front, gableEndsOn, line, nearestRing, onFront, pair, proud,
  stripesBetween, windowKinds, type Line} from './canal-monument-row-kit';
import source from './binnen-bantammerstraat-3-27-footprints.json';

/**
 * Binnen Bantammerstraat 3-27 (monument ensemble 7, Geldersekade / Prins Hendrikkade, row 4; lane mon-geldersekade-20261212):
 * the thirteen monuments on the street's south-east side, their fronts facing south-west (bearing 215) across the 6 m street.
 * Measured on rectified street panoramas 3.6-4.4 m out (TMX7316010203-001552_pano_0001_001403 and _001410,
 * TMX7316010203-002031_pano_0000_001509, TMX7316010203-000492_pano_0000_000442, TMX7316010203-000709_pano_0000_000690,
 * recording_2025-07-03_04-36-25_00630; 50 px/m), each crop's vertical scale read against 3DBAG's roofs at the front
 * (0.90-0.97; 19 at 0.87) and the register text per house:
 *  - 3 (rm 294, "klokvormige top onder rollagen en afsluitende lijst"): the bell over a double window, its white hood;
 *  - 5 (rm 295, "halsgevel met gelobde volutenafdekking"): the neck gable with its white lobed claws and crown;
 *  - 7 (rm 296, "rechte lijst, empire roedenverdeling"): three storeys under the white lijst, its wall anchors;
 *  - 9 (rm 297, "ingezwenkte halsgevel"): the concave-sided neck over four storeys, white claws, the white pui;
 *  - 11 (gm 200127, 1900 pui by P. van Dijk): the cast-iron shop front, basket-arched windows with keystones and yellow
 *    voussoirs and bands, the waterlijst, the lijst with frieze, the dormer with its half-round pediment and hoist beam;
 *  - 13 (rm 298, "goede houten pui en gesneden puilijst"): the dark front under its lijst, the tall wooden pui;
 *  - 15 (rm 299, "gesneden pui en puilijst"): the carved cream pui with its pilasters, four storeys under the lijst;
 *  - 17 (gm 200131): keystones over every window, the cornice on four consoles, the mansard and its dormer;
 *  - 19, 21 (rm 300, 301): lijst fronts, 19's tall first-floor windows and white pui, 21's three bays;
 *  - 23 (rm 302, "halsgevel met palmet"): the small neck gable with its white palmette crown and claws;
 *  - 25 (rm 303, "klokvormige top met rollagen"): the bell with its hood, the white pui and the blue door;
 *  - 27 (gm 200133, C.A. Bombach 1892): the neo-renaissance stepped gable, white stone bands, the round-arched frieze and
 *    the arched heads with white voussoirs, the dark café front.
 * Roofs: houseShells per pand, the gabled fronts squared to the foot of their tops (squareFrontTops, keepRoof). Frame: the
 * anchor is 15, the middle house. Not drawn: shop signs and the green awning of 17 (temporary), the carving on 15's pui and
 * 13's puilijst (plain mouldings), the decorated anchors (17, 27: plain discs or none), 11's frieze consoles.
 */
const C = {
  brick: 'brick', dark2: 'bronze', black: 'concrete', light: 'pink', red2: 'greyBrick', white: 'stone', wood: 'ochre',
  yellow: 'gold', door: 'blue', green: 'green', frame: 'frame', dark: 'dark', slate: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; groundsNAP: number[]};
const {SASH, DOOR, SHOP} = windowKinds(C.frame, C.dark);
const FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const st = (L: Line) => ({a: L.A, n: L.N});
/** a segmental pediment's outline: chord `w`, rise `h`, foot at 0 */
const segment = (w: number, h: number): [number, number][] => {
  const R = (w * w / 4 + h * h) / (2 * h), pts: [number, number][] = [];
  for (let i = 0; i <= 10; i++) { const x = -w / 2 + w * i / 10; pts.push([x, h - R + Math.sqrt(R * R - x * x)]); }
  return pts;
};

export function buildBinnenBantammerstraat327(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const rings = raw0.nativeRings;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => [p[0], p[1] < 0.35 ? 0 : p[1], p[2]]))}));
  // panden 0-12: 15 3 5 7 9 11 13 17 19 21 23 25 27; each front on its own BAG edge (a -> b north-west to south-east)
  const L: Record<string, Line> = {
    b3: line([-34.53, -14.44], [-29.89, -11.29]), b5: line([-29.75, -11.30], [-25.23, -8.17]), b7: line([-25.10, -8.16], [-20.55, -4.96]),
    b9: line([-20.43, -4.80], [-15.76, -1.54]), b11: line([-15.76, -1.54], [-11.07, 1.79]), b13: line([-11.07, 1.79], [-6.26, 5.01]),
    b15: line([-6.12, 5.09], [-1.58, 8.29]), b17: line([-1.58, 8.29], [2.93, 11.48]), b19: line([3.04, 11.54], [7.63, 14.75]),
    b21: line([7.79, 14.88], [12.31, 18.01]), b23: line([12.36, 18.14], [15.73, 20.40]), b25: line([15.73, 20.40], [18.84, 22.66]),
    b27: line([18.93, 22.70], [22.06, 24.88]),
  };
  const order = ['b15', 'b3', 'b5', 'b7', 'b9', 'b11', 'b13', 'b17', 'b19', 'b21', 'b23', 'b25', 'b27'];
  // shells: [eaves, ridge, gabled (ridge running back from the front), run]
  const shell: [number, number, boolean, number?][] = [
    [14.4, 15.5, false, 1.5], [9.3, 13.4, true], [11.0, 14.6, true], [10.0, 12.7, false], [12.4, 15.0, true], [11.5, 14.0, false, 1.2],
    [13.3, 15.2, false, 1.5], [13.4, 16.5, false, 2.5], [13.6, 14.0, false, 1], [13.8, 14.1, false, 1], [8.4, 10.8, true], [8.2, 11.0, true],
    [11.5, 13.9, true],
  ];
  const houses: Record<number, HouseShell> = {};
  shell.forEach(([eaves, ridge, across, run], i) => {
    houses[i] = {street: st(L[order[i]]), depth: 10, eaves, ridge, rear: Math.max(6, eaves - 3), ...(across ? {across: true, acrossOnFront: true} : {}), ...(run ? {run} : {})};
  });
  const shells = houseShells(feet, raw0.surfacePand, rings, st(L.b15), houses);
  const partyWall = isParty(shells.party);
  // every bell, neck and stepped top stands on a level wall: the fronts squared to its foot
  const tops: [string, number][] = [['b3', 9.3], ['b5', 10.95], ['b9', 12.4], ['b23', 8.3], ['b25', 8.2], ['b27', 11.5]];
  let surfaces = shells.surfaces;
  for (const [k, top] of tops) {
    const run: FrontTop = {s0: -0.05, s1: L[k].L + 0.05, top, keepRoof: true};
    surfaces = squareFrontTops(surfaces, {a: L[k].A, b: [L[k].A[0] + L[k].U[0] * L[k].L, L[k].A[1] + L[k].U[1] * L[k].L]}, [run]);
  }
  const pandOf = (s: Surface) => { const r = s.rings[0]; return nearestRing(rings, r.reduce((m, p) => m + p[0], 0) / r.length, r.reduce((m, p) => m + p[2], 0) / r.length); };
  const surfPand = surfaces.length === shells.pands.length ? shells.pands : surfaces.map(s => pandOf(s as Surface));
  const src = {...raw0, surfaces, surfacePand: surfPand};

  const hoist = (t: BuildingTools, F: FR, s: number, y: number) => drawHoistBeam(t, F, s, y, {c: C.white, reach: 0.8, out: 0.05, hood: {pitch: 40, half: 0.26}});
  const keystones = (t: BuildingTools, F: FR, wins: Win[], h = 0.4) => {
    for (const w of wins) slab(t, F.f, w.s, w.y[1] + 0.03, 0.24, h, 0.08, C.white, 0);
  };
  // a white hood over a gable's neck: frieze, projecting crown, pitched cap
  const hood = (t: BuildingTools, F: FR, s: number, y: number, w: number) => {
    slab(t, F.f, s, y, w - 0.3, 0.3, 0.45, C.white, -0.1);
    slab(t, F.f, s, y + 0.3, w, 0.35, 0.9, C.white, -0.2);
    poly(t, F.f, s, y + 0.65, [[-w / 2, 0], [w / 2, 0], [0, 0.45]], 0.9, C.white, -0.2);
  };

  // ---- 3: the bell under its white hood ----------------------------------------------------------------------------------------
  const g3: BellCrestSpec = {axis: 2.8, half: 2.8, neckHalf: 0.85, footY: 9.3, shoulderY: 11.0, neckTopY: 12.0, headRise: 0.15};
  const f3 = front('w01-215', L.b3, [[3.1, C.wood], [99, C.dark2]], [
    ...cells([1.1, 2.8, 4.5], 1.15, [pair(3.35, 5.0), pair(5.4, 7.1)], SASH(2, 3)),
    ...cells([2.22, 3.38], 1.1, [pair(7.8, 8.9)], SASH(2, 2)),
    bay(1.4, 3.8, 2.7), at(0.65, 0.9, [0.1, 2.7], DOOR(2.1)), at(4.6, 0.9, [0.1, 2.7], DOOR(2.1)),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 2.85, 3.15, 0.1, C.wood);
    bell(t, F, g3, C.dark2, {rollaag: {width: 0.14, colour: C.black}});
    faceWindow(t, F, 2.8, 9.55, 0.75, 0.95, 0.05, FD);
    hood(t, F, 2.8, 12.0, 2.6);
    hoist(t, F, 2.8, 12.5);
  });

  // ---- 5: the neck gable with its lobed white claws and crown --------------------------------------------------------------------
  const f5 = front('w01-215', L.b5, [[4.15, C.wood], [99, C.brick]], [
    ...cells([1.0, 2.7, 4.35], 1.2, [pair(4.3, 5.9), pair(6.6, 8.3)], SASH(2, 3)), ...cells([1.0, 2.7, 4.35], 1.2, [pair(9.0, 10.3)], SASH(2, 2)),
    at(2.1, 2.8, [0.4, 3.6], SHOP(3)), at(4.45, 1.0, [0.1, 3.6], DOOR(2.6)),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 3.9, 4.15, 0.1, C.wood);
    scrollNeckGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: 2.75, neckHalf: 1.2, shoulderY: 11.1, clawTopY: 13.4, corniceY: 13.95, corniceH: 0.22, corniceHalf: 1.4, apexY: 14.85, crown: 'segment', thick: 0.45},
      {flush: true, brick: C.brick, stone: C.white, frame: C.frame, footY: 10.95, scroll: 0.42, wingTop: 0.24, crownHalf: 1.0, shell: true, ledge: true, lights: [{s: 2.75, w: 1.15, y: [11.15, 12.4], head: 'segment', cols: 2, sill: C.white}]});
    hoist(t, F, 2.75, 13.3);
  });

  // ---- 7: three storeys under the white lijst, the wall anchors ------------------------------------------------------------------
  const f7 = front('w01-215', L.b7, [[3.95, C.green], [99, C.light]], [
    ...cells([1.05, 2.78, 4.5], 1.2, [pair(4.3, 6.2), pair(7.0, 8.45)], SASH(2, 3)),
    bay(0.7, 3.3, 3.4), at(4.75, 0.9, [0.1, 3.4], DOOR(2.6)),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 3.7, 3.95, 0.1, C.green);
    for (const s of [1.92, 3.64]) for (const y of [6.55, 8.75]) disc(t, F.f, s, y, 0.12, 0.04, C.dark, 0);
    cornice(t, F, 8.95, 9.5, 0.5, 0.45, C.white);
  });

  // ---- 9: the concave neck over four storeys, its white claws, the white pui -------------------------------------------------------
  const g9: BellCrestSpec = {axis: 3.05, half: 2.45, neckHalf: 1.0, footY: 12.4, shoulderY: 14.0, neckTopY: 14.9, headRise: 0.5};
  const f9 = front('w01-215', L.b9, [[4.05, C.white], [99, C.light]], [
    ...cells([1.12, 3.05, 4.92], 1.35, [pair(4.3, 6.5), pair(7.5, 9.2), pair(10.2, 11.6)], SASH(2, 3)),
    bay(0.6, 3.4, 3.3), at(3.95, 0.75, [0.1, 3.2], DOOR(2.4)), at(4.85, 0.8, [0.1, 3.2], DOOR(2.4)),
  ], (t, F) => {
    cornice(t, F, 3.8, 4.05, 0.12, 0.2, C.white);
    bell(t, F, g9, C.light, {rollaag: {width: 0.14, colour: C.white}});
    faceWindow(t, F, 3.05, 12.55, 1.3, 1.05, 0.05, FD);
    footScroll(t, F, 0.35, 12.4, 0.6, 0.7, C.white);
    footScroll(t, F, F.len - 0.2, 12.4, 0.4, 0.7, C.white);
    hoist(t, F, 3.05, 14.3);
  });

  // ---- 11: the 1900 shop front, basket arches with keystones and yellow bands, the dormer --------------------------------------------
  const w11: Win[] = cells([1.05, 2.87, 4.7], 1.3, [pair(4.85, 6.95), pair(7.95, 9.95)], SASH(2, 3), 0.3);
  const f11 = front('w01-215', L.b11, [[4.45, C.wood], [99, C.brick]], [
    ...w11, bay(1.37, 4.37, 3.9), at(0.5, 0.75, [0.1, 3.2], DOOR(2.5)), at(5.2, 0.85, [0.1, 3.2], DOOR(2.5)),
  ], (t, F) => {
    for (const s of [1.2, 4.55]) slab(t, F.f, s, 0, 0.2, 4.15, 0.12, C.white, 0);
    longBand(t, F, 0, F.len, 4.15, 4.45, 0.12, C.wood);
    stripesBetween(t, F, [[5.3, 5.42], [5.9, 6.02], [8.4, 8.52], [9.0, 9.12]], w11, C.yellow);
    for (const w of w11) segBand(t, F.f, w.s, w.y[1] - 0.3, w.w + 0.3, 0.32, 0.2, 0.05, C.yellow, 0);
    keystones(t, F, w11, 0.4);
    longBand(t, F, 0, F.len, 7.45, 7.62, 0.1, C.white);
    cornice(t, F, 10.4, 11.0, 0.45, 0.45, C.white);
    dormer(t, F, 2.65, 11.9, 1.5, 1.35, C.white, FD, 1.0);
    poly(t, F.f, 2.65, 13.25, segment(1.7, 0.45), 0.3, C.white, -0.1);
    hoist(t, F, 2.65, 13.45);
  });

  // ---- 13: the dark front under its lijst, the tall wooden pui ---------------------------------------------------------------------
  const f13 = front('w01-215', L.b13, [[5.15, C.wood], [99, C.black]], [
    ...cells([1.1, 2.9, 4.7], 1.2, [pair(5.4, 6.95), pair(7.7, 9.45)], SASH(2, 3)), ...cells([1.1, 2.9, 4.7], 1.2, [pair(10.1, 11.6)], SASH(2, 2)),
    at(1.0, 0.85, [0.1, 2.8], DOOR()), at(1.0, 0.85, [3.0, 4.5], SHOP(1)), at(2.4, 1.0, [0.9, 4.5], SHOP(1, [2.9])),
    at(3.55, 0.8, [0.9, 2.7], DOOR()), at(4.75, 1.3, [0.9, 4.5], SHOP(1, [2.9])),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 4.8, 5.15, 0.14, C.wood);
    cornice(t, F, 12.2, 12.7, 0.6, 0.55, C.white);
  });

  // ---- 15: the carved cream pui under four storeys ---------------------------------------------------------------------------------
  const f15 = front('w01-215', L.b15, [[5.6, C.white], [99, C.brick]], [
    ...cells([1.1, 2.78, 4.45], 1.15, [pair(6.3, 8.4), pair(9.05, 10.7)], SASH(2, 3)), ...cells([1.1, 2.78, 4.45], 1.15, [pair(11.5, 12.6)], SASH(2, 2)),
    at(1.05, 1.25, [0.5, 4.9], SHOP(1, [3.2])), at(2.75, 1.0, [0.15, 2.6], DOOR()), at(2.75, 1.0, [3.2, 4.9], SHOP(1)),
    at(4.45, 1.25, [0.15, 4.9], DOOR(3.2)),
  ], (t, F) => {
    for (const s of [0.12, 1.95, 3.6, F.len - 0.12]) slab(t, F.f, s, 0, 0.28, 5.2, 0.12, C.white, 0);
    cornice(t, F, 5.2, 5.45, 0.2, 0.3, C.white);
    cornice(t, F, 13.4, 13.9, 0.5, 0.5, C.white);
  });

  // ---- 17: keystones over every window, the cornice on four consoles, the mansard dormer ------------------------------------------------
  const w17: Win[] = [...cells([1.25, 2.75, 4.25], 1.15, [pair(3.7, 5.35), pair(6.35, 8.0), pair(9.0, 10.6)], SASH(2, 2))];
  const f17 = front('w01-215', L.b17, [[3.5, C.white], [99, C.brick]], [
    ...w17, at(2.55, 3.4, [0.4, 2.9], SHOP(3)), at(4.65, 0.8, [0.1, 2.9], DOOR(2.3)),
  ], (t, F) => {
    for (const s of [0.15, F.len - 0.15]) slab(t, F.f, s, 0, 0.3, 3.2, 0.15, C.white, 0);
    cornice(t, F, 3.2, 3.35, 0.15, 0.25, C.white);
    keystones(t, F, w17, 0.4);
    cornice(t, F, 11.25, 12.9, 0.5, 0.6, C.white);
    for (const s of [0.25, 1.95, 3.55, F.len - 0.25]) slab(t, F.f, s, 11.3, 0.26, 1.6, 0.55, C.white, 0);
    dormer(t, F, 2.75, 13.7, 1.4, 1.5, C.white, FD, 1.2);
    hoist(t, F, 2.75, 15.0);
  });

  // ---- 19 and 21: lijst fronts -------------------------------------------------------------------------------------------------------
  const f19 = front('w01-215', L.b19, [[4.2, C.white], [99, C.light]], [
    ...cells([1.06, 2.8, 4.54], 1.15, [pair(4.4, 7.3)], SASH(2, 4)), ...cells([1.06, 2.8, 4.54], 1.15, [pair(7.9, 9.9)], SASH(2, 3)),
    ...cells([1.06, 2.8, 4.54], 1.15, [pair(11.0, 12.55)], SASH(2, 2)),
    at(2.45, 2.9, [0.4, 3.7], SHOP(3, [2.9])), at(0.6, 0.8, [0.1, 2.9], DOOR(2.3)), at(4.6, 0.8, [0.1, 3.0], DOOR(2.4)),
  ], (t, F) => {
    for (const s of [0.12, F.len - 0.12]) slab(t, F.f, s, 0, 0.24, 3.95, 0.12, C.white, 0);
    cornice(t, F, 3.95, 4.2, 0.12, 0.2, C.white);
    cornice(t, F, 12.9, 13.2, 0.4, 0.5, C.white);
  });
  const f21 = front('w01-215', L.b21, [[2.6, C.white], [99, C.light]], [
    ...cells([1.1, 2.75, 4.4], 1.25, [pair(2.9, 5.5), pair(6.3, 8.65), pair(9.75, 12.1)], SASH(2, 3)),
    at(1.1, 1.3, [0.3, 2.2], SHOP(1)), at(2.75, 1.3, [0.3, 2.2], SHOP(1)), at(3.95, 0.7, [0.05, 2.2], DOOR()), at(4.85, 0.7, [0.05, 2.2], DOOR()),
  ], (t, F) => {
    for (const s of [0.12, 1.92, 3.5, F.len - 0.12]) slab(t, F.f, s, 0, 0.24, 2.4, 0.12, C.white, 0);
    cornice(t, F, 13.0, 13.35, 0.45, 0.5, C.white);
  });

  // ---- 23: the small neck gable with its white palmette crown ---------------------------------------------------------------------------
  const f23 = front('w01-215', L.b23, [[3.95, C.white], [99, C.brick]], [
    ...cells([0.65, 2.03, 3.4], 0.95, [pair(4.2, 5.75), pair(6.35, 7.95)], SASH(2, 3)),
    at(0.75, 0.6, [0.1, 3.0], DOOR(2.4)), at(1.45, 0.65, [0.3, 3.4], SHOP(1)), at(2.95, 1.6, [0.3, 3.4], SHOP(2)),
  ], (t, F) => {
    for (const s of [0.1, 1.15, 2.05, F.len - 0.1]) slab(t, F.f, s, 0, 0.2, 3.7, 0.12, C.white, 0);
    cornice(t, F, 3.7, 3.95, 0.12, 0.2, C.white);
    scrollNeckGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: 1.95, neckHalf: 0.88, shoulderY: 8.4, clawTopY: 9.6, corniceY: 10.0, corniceH: 0.18, corniceHalf: 1.05, apexY: 10.55, crown: 'segment', thick: 0.45},
      {flush: true, brick: C.brick, stone: C.white, frame: C.frame, footY: 8.3, scroll: 0.3, wingTop: 0.18, crownHalf: 0.85, tympanum: C.white, crest: {kind: 'palmette', h: 0.5}, ledge: true, lights: [{s: 1.95, w: 0.85, y: [8.42, 9.4], cols: 2, rows: 2, sill: C.white}]});
  });

  // ---- 25: the bell with its hood, the white pui and the blue door -------------------------------------------------------------------
  const g25: BellCrestSpec = {axis: 1.92, half: 1.92, neckHalf: 0.8, footY: 8.2, shoulderY: 10.0, neckTopY: 10.4, headRise: 0.12};
  const f25 = front('w01-215', L.b25, [[3.45, C.white], [99, C.dark2]], [
    ...cells([1.1, 2.75], 1.3, [pair(4.0, 5.9)], SASH(2, 3)),
    at(0.7, 0.6, [6.7, 7.6], SASH(1, 2)), at(1.9, 0.75, [6.3, 7.6], SASH(1, 2)), at(3.05, 0.6, [6.7, 7.6], SASH(1, 2)),
    at(1.25, 2.2, [0.6, 3.25], SHOP(3, [2.6])), at(2.98, 0.7, [0.1, 3.25], {...DOOR(2.55), back: C.door}),
  ], (t, F) => {
    for (const s of [0.1, 2.5, F.len - 0.1]) slab(t, F.f, s, 0, 0.2, 3.3, 0.1, C.white, 0);
    cornice(t, F, 3.3, 3.45, 0.1, 0.15, C.white);
    // the gable light cut through the bell, its frame in the cut (a frame on the bell's face read past the shoulders)
    bell(t, F, g25, C.dark2, {rollaag: {width: 0.12, colour: C.black}, openings: [{s: 1.92, w: 0.81, y: [8.45, 9.36]}]});
    slab(t, F.f, 1.92, 8.45, 0.81, 0.91, 0.06, C.frame, -0.2);
    slab(t, F.f, 1.92, 8.53, 0.65, 0.75, 0.06, C.dark, -0.3);
    hood(t, F, 1.92, 10.4, 1.9);
    hoist(t, F, 1.92, 10.8);
  });

  // ---- 27: Bombach's 1892 stepped gable, stone bands, the round-arched frieze ---------------------------------------------------------
  const w27: Win[] = [...cells([0.98, 2.83], 1.05, [pair(7.3, 8.6)], SASH(2, 3), 0.25), ...cells([0.98, 2.83], 1.05, [pair(4.75, 6.3)], SASH(2, 3))];
  const g27 = steppedGable({width: L.b27.L, y0: 10.8, stepsPerSide: 3, rise: [0.7, 0.65, 0.65, 1.3], run: 0.45});
  const bands27: [number, number][] = [];
  for (let y = 4.75; y < 10.0; y += 0.36) bands27.push([+y.toFixed(2), +(y + 0.12).toFixed(2)]);
  const f27 = front('w01-215', L.b27, [[4.6, C.wood], [99, C.red2]], [
    ...w27, at(1.9, 0.55, [10.85, 11.4], SASH(2, 2)), bay(0.35, 3.5, 3.9), // both wooden lights and the shop door between them
  ], (t, F) => {
    longBand(t, F, 0, F.len, 4.3, 4.6, 0.14, C.wood);
    stripesBetween(t, F, bands27, w27, C.white);
    for (const w of w27) segBand(t, F.f, w.s, w.y[1] - 0.25, w.w + 0.35, 0.3, 0.22, 0.05, C.white, 0);
    // the round-arched frieze over the second floor and the band over it
    for (let k = 0; k < 7; k++) archSlab(t, F.f, 0.32 + k * 0.53, 9.75, 0.4, 0.45, 0.06, C.white, 0);
    longBand(t, F, 0, F.len, 10.55, 10.8, 0.1, C.white);
    // the tiers over the squared front (11.5), their copings and the top
    for (const tr of g27.tiers.slice(1)) slab(t, F.f, F.len / 2 + (tr.t0 + tr.t1) / 2, tr.y0, tr.t1 - tr.t0, tr.y1 - tr.y0, 0.35, C.red2, -0.3);
    for (const cp of g27.copings) slab(t, F.f, F.len / 2 + (cp.t0 + cp.t1) / 2, cp.y, cp.t1 - cp.t0, cp.h, 0.45, C.white, -0.35);
    for (const y of [11.85, 12.5]) longBand(t, F, F.len / 2 - 1.0, F.len / 2 + 1.0, y, y + 0.1, 0.1, C.white);
    slab(t, F.f, F.len / 2, g27.top, 0.2, 0.6, 0.2, C.white, -0.1);
    hoist(t, F, F.len / 2, 13.2);
  });

  // pand order: 15 3 5 7 9 11 13 17 19 21 23 25 27
  // 23's front is brown brick; its hidden sides keep the dark brick, which 21's party wall covers
  const wallCol: Col[] = [C.brick, C.dark2, C.brick, C.light, C.light, C.brick, C.black, C.brick, C.light, C.light, C.dark2, C.dark2, C.red2];
  const fronts = [f3, f5, f7, f9, f11, f13, f15, f17, f19, f21, f23, f25, f27];
  const lines = Object.values(L);
  const slateEnds = gableEndsOn(lines, C.slate);
  const exposed = onFront(lines);
  // a window split at a neighbour's roof corner is one window, its bars whole
  for (const F of fronts) { F.joinSplit = true; for (const sg of F.segs) sg.wins = sg.wins.map(w => ({...w, across: true})); }
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.brick,
    roof: C.slate,
    ledge: C.white,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => wallCol[nearestRing(rings, w.cx, w.cz)],
    shellWallFor: s => slateEnds(s),
    plain: w => partyWall(w) || !exposed(w) || w.len < 1.0,
  });
}
