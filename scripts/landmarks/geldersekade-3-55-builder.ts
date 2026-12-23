import type {BuildingTools} from './cultural-builders';
import {ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, retailBay, longBand, squareFrontTops, type FrontTop, type P2, type Win} from './hand-block-kit';
import {houseShells, isParty, type HouseShell} from './canal-ensemble-kit';
import type {BellCrestSpec} from './shell-gable-fit';
import {bellGable, scrollNeckGable} from './canal-gables';
import {bell, cells, cornice, dormer, faceWindow, footScroll, front, gableEndsOn, line, nearestRing, onFront, pair, proud, stripesBetween,
  windowKinds, type Line} from './canal-monument-row-kit';
import source from './geldersekade-3-55-footprints.json';

/**
 * Geldersekade 3-55 (monument ensemble 7, Geldersekade / Prins Hendrikkade, row 2; lane mon-geldersekade-20261212): the
 * eighteen rijksmonumenten on the odd quay of the Geldersekade south of Prins Hendrikkade 96, in five runs between the
 * houses that are not listed (9, 19, 31-33, 37, 49-51 stay with the city layer). Every front measured on rectified
 * 2025-06-17 panoramas from the quay (recording_2025-06-17_08-04-10_03725, _03720, _03716, _03710, _03706; 6-7 m out,
 * 50 px/m), heights from the pavement:
 *  - 3 (rm 1127, "klokgevel, derde kwart achttiende eeuw"): three bays, white pui, the bell with scroll feet and hoist beam;
 *  - 5 (rm 1128, "rechte lijst, eerste helft negentiende eeuw, gesneden puilijst"): four bays over five storeys, the deep
 *    white lijst with its block frieze and the two white finials, the white pui with its cornice;
 *  - 7 (rm 1129, "zandstenen afdekkingen van de klokvormige top, twee stenen jaartallinten (1686)"): the bell with its stone
 *    coping, the two date stones, three storeys of two bays;
 *  - 11 (rm 1130, "20e eeuwse halsgevel"): the neck gable with white claws and a segmental crown, the narrow side bays and
 *    the oval lights beside the top balcony window;
 *  - 13 (rm 1131, "gevel in de 2e helft van de 19e eeuw zeer verbouwd"): the concave top under a deep cap, white blocks and
 *    bands, the tripled window at the foot of the top;
 *  - 15 (rm 1132): one bay, the concave top with hoist beam, the white pui;
 *  - 17 (rm 1133, "halsgevel (XVIII A) met later fronton"): the tall neck gable under its triangular fronton;
 *  - 21, 23-25 (rm 1134, 1135): neck gables with segmental crowns, the tripled windows under them;
 *  - 27-29 (rm 1136): the bell with hoist beam over two bays;
 *  - 35 (rm 1137): the concave top over two bays;
 *  - 39 (rm 1138): two storeys of two bays under a white cornice and balustrade, the dormer, the wooden shop front;
 *  - 41 (rm 1139): the neck gable with segmental crown over three bays;
 *  - 43 (rm 1140): the white cornice on consoles over four storeys;
 *  - 45 (rm 1141, "gevel onder in- en uitgezwenkte top, met gevelsteen"): five storeys under the ogee top
 *    (BellCrestSpec.shoulder 'ogee'), the white pui with its pilasters;
 *  - 47 (rm 1142, "stucversiering (tweede helft negentiende eeuw), deuromlijsting"): the white stucco front over BAG's step;
 *  - 53 (rm 1143, "rechte lijst, eerste helft negentiende eeuw"): the two-storey white pui, the deep white lijst;
 *  - 55 (rm 1144, "gesneden lijst met ingezwenkte verhoging, gesneden deuromlijsting"): the arched windows, the white
 *    cornice with its concave raised crest, the door surround.
 * Roofs: houseShells per pand (gabled houses with the ridge running back, cornice houses flat-decked behind), fronts squared
 * to each top's foot (squareFrontTops, keepRoof). Pand 45's 3DBAG ground is a basement floor (-6.73 NAP against 1.38 for its
 * neighbours): its surfaces are lowered onto the quay before the shells are drawn.
 * Not drawn: shop signs and awnings (temporary), the consulate plaque on 45, wall anchors (too small), 45's gevelsteen (not
 * legible in the panoramas), the carving of 5's puilijst, 55's crest and door surround and the consoles (plain blocks).
 */
const C = {
  charcoal: 'blue', slatePaint: 'greyBrick', grey: 'copper', redBrick: 'pink', brown: 'brick', b17: 'bronze', darkBrick: 'sandstone',
  white: 'stone', wood: 'ochre', puiDark: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; groundsNAP: number[]};
const {SASH, DOOR, SHOP} = windowKinds(C.frame, C.dark);
const FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const st = (L: Line) => ({a: L.A, n: L.N});
/** An open retail bay from s0 to s1 along the front (live retail, 2D sweep 2026-12-17): one void per shop, its panes and
 *  the piers between them gone; the pui band, cornice and house doors stay. */
const bay = (s0: number, s1: number, top: number): Win => retailBay((s0 + s1) / 2, s1 - s0, [0.1, top]);

export function buildGeldersekade355(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  // Geldersekade 53: BAG draws its stoop 1.1 m before the front (3DBAG's wall there stands 1.3 m); the front runs straight
  // from 53's own edge to 55's corner, as the panorama shows, and the shell is drawn on that line
  const at53 = (p: number[]) => Math.hypot(p[0] - (-35.78 + 15.192), p[1] - (100.45 - 52.904)) < 0.05;
  const rings = raw0.nativeRings.map((r, i) => (i !== 16 ? r : (() => {
    const k = r.findIndex(at53);
    return k < 0 ? r : [...r.slice(0, k), ...r.slice(k + 5)];
  })()));
  // pand 14 (Geldersekade 45): 3DBAG's ground is its basement; its own surfaces come down to the quay's level
  const drop = raw0.groundsNAP[13] - raw0.groundsNAP[14];
  const feet = raw0.surfaces.map((f, k) => ({...f, rings: f.rings.map(r => r.map(p => {
    const y = raw0.surfacePand[k] === 14 ? Math.max(0, p[1] - drop) : p[1];
    return [p[0], y < 0.35 ? 0 : y, p[2]];
  }))}));
  // BAG panden 0-17: 3 5 7 11 13 15 17 21 23 27 35 39 41 43 45 47 53 55; each front on its own BAG edge
  // the frame's origin is Geldersekade 27-29 (the middle of the row); the edges below are read in the frame of Geldersekade 3,
  // `SHIFT` metres east/south of it
  const SHIFT: P2 = [-15.192, 52.904];
  const ln = (a: P2, c: P2) => line([a[0] - SHIFT[0], a[1] - SHIFT[1]], [c[0] - SHIFT[0], c[1] - SHIFT[1]]);
  const L: Record<string, Line> = {
    g3: ln([-1.80, -3.89], [-3.35, 1.56]), g5: ln([-3.41, 1.72], [-5.55, 8.97]), g7: ln([-5.48, 9.06], [-6.63, 12.88]),
    g11: ln([-8.55, 18.64], [-10.02, 23.45]), g13: ln([-10.07, 23.57], [-11.18, 26.73]), g15: ln([-11.18, 26.73], [-12.03, 29.23]),
    g17: ln([-12.03, 29.23], [-13.71, 34.47]), g21: ln([-15.52, 39.94], [-16.80, 44.00]), g23: ln([-16.80, 44.00], [-18.07, 47.95]),
    g27: ln([-18.07, 47.95], [-19.35, 51.99]), g35: ln([-19.55, 53.17], [-20.84, 56.85]), g39: ln([-22.78, 62.53], [-24.08, 66.53]),
    g41: ln([-23.94, 66.57], [-25.35, 71.35]), g43: ln([-25.35, 71.35], [-27.16, 76.85]), g45: ln([-27.16, 76.85], [-28.87, 82.41]),
    g47: ln([-28.87, 82.41], [-30.07, 86.23]), g47b: ln([-31.32, 85.83], [-31.94, 87.84]), g53: ln([-33.68, 97.66], [-35.19, 102.44]),
    g55: ln([-35.19, 102.44], [-36.87, 107.99]),
  };
  const order = ['g3', 'g5', 'g7', 'g11', 'g13', 'g15', 'g17', 'g21', 'g23', 'g27', 'g35', 'g39', 'g41', 'g43', 'g45', 'g47', 'g53', 'g55'];
  // shells: [eaves, ridge, gabled (ridge running back from the front), run for a deck]
  const shell: [number, number, boolean, number?][] = [
    [11.0, 13.6, true], [18.0, 18.3, false, 1], [14.3, 16.8, true], [14.2, 17.0, true], [10.2, 12.5, true], [9.9, 11.8, true],
    [15.6, 18.2, true], [12.2, 14.5, true], [12.2, 14.6, true], [12.1, 14.6, true], [12.6, 14.6, true], [11.4, 13.6, false],
    [12.0, 14.0, true], [16.0, 16.4, false, 1], [17.3, 19.5, true], [18.0, 18.3, false, 1], [16.4, 16.6, false, 1], [14.3, 14.5, false, 1],
  ];
  const houses: Record<number, HouseShell> = {};
  shell.forEach(([eaves, ridge, across, run], i) => {
    houses[i] = {street: st(L[order[i]]), depth: 10, eaves, ridge, rear: Math.max(6, eaves - 3), ...(across ? {across: true, acrossOnFront: true} : {}), ...(run ? {run} : {})};
  });
  const shells = houseShells(feet, raw0.surfacePand, rings, st(L.g3), houses);
  const partyWall = isParty(shells.party);
  // every top stands on a level wall: the fronts squared to the foot of their bell, neck or ogee
  const tops: [string, number][] = [['g3', 11.0], ['g7', 14.3], ['g11', 14.2], ['g13', 10.2], ['g15', 9.9], ['g17', 15.6], ['g21', 12.2],
    ['g23', 12.1], ['g27', 12.1], ['g35', 12.6], ['g41', 11.9], ['g45', 17.3]];
  let surfaces = shells.surfaces;
  for (const [k, top] of tops) {
    const run: FrontTop = {s0: -0.05, s1: L[k].L + 0.05, top, keepRoof: true};
    surfaces = squareFrontTops(surfaces, {a: L[k].A, b: [L[k].A[0] + L[k].U[0] * L[k].L, L[k].A[1] + L[k].U[1] * L[k].L]}, [run]);
  }
  const pandOf = (s: Surface) => { const r = s.rings[0]; return nearestRing(rings, r.reduce((m, p) => m + p[0], 0) / r.length, r.reduce((m, p) => m + p[2], 0) / r.length); };
  const src = {...raw0, surfaces, surfacePand: surfaces.length === shells.pands.length ? shells.pands : surfaces.map(s => pandOf(s as Surface))};

  const hoist = (t: BuildingTools, F: FR, s: number, y: number) => drawHoistBeam(t, F, s, y, {c: C.white, reach: 0.8, out: 0.05, hood: {pitch: 40, half: 0.26}});
  const crest = (t: BuildingTools, F: FR, g: BellCrestSpec, wall: Col, openings?: {s: number; w: number; y: [number, number]}[]) =>
    bell(t, F, g, wall, {openings, rollaag: {width: 0.14, colour: C.white}});

  // ---- 3: the bell over three bays ------------------------------------------------------------------------------------------
  const f3 = front('w01-287', L.g3, [[5.3, C.white], [99, C.charcoal]], [
    ...cells([0.85, 2.83, 4.8], 1.15, [pair(5.8, 8.0), pair(8.55, 10.3)], SASH(2, 3)),
    bay(0.15, 5.5, 4.4), // BEST: the three lights one shop
  ], (t, F) => {
    cornice(t, F, 4.95, 5.15, 0.15, 0.25, C.white);
    crest(t, F, {axis: 2.83, half: 2.6, neckHalf: 0.9, footY: 11.0, shoulderY: 12.6, neckTopY: 13.0, headRise: 0.8}, C.charcoal);
    faceWindow(t, F, 2.83, 11.15, 0.9, 0.95, 0.05, FD);
    footScroll(t, F, 0.35, 11.0, 0.5, 0.5, C.white);
    footScroll(t, F, F.len - 0.35, 11.0, 0.5, 0.5, C.white);
    hoist(t, F, 2.83, 13.0);
    slab(t, F.f, 1.3, 11.0, 0.9, 2.5, 0.6, C.charcoal, -2.5);
  });

  // ---- 5: the deep lijst over four bays --------------------------------------------------------------------------------------
  const f5 = front('w01-287', L.g5, [[4.6, C.white], [99, C.slatePaint]], [
    ...cells([1.17, 2.97, 4.67, 6.37], 1.25, [pair(4.8, 7.1), pair(7.8, 9.7), pair(10.4, 12.4)], SASH(2, 3)),
    ...cells([1.17, 2.97, 4.67, 6.37], 1.25, [pair(13.2, 14.6)], SASH(2, 2)),
    bay(0.5, 6.1, 3.4), at(6.75, 0.9, [0.1, 3.4], DOOR(2.6)), // No Nonsense: both lights and the shop door one bay; the house door kept
  ], (t, F) => {
    cornice(t, F, 4.0, 4.4, 0.2, 0.3, C.white);
    longBand(t, F, 0, F.len, 15.1, 15.4, 0.06, C.white);
    longBand(t, F, 0, F.len, 15.4, 16.4, 0.06, C.white);
    for (let s = 0.4; s < F.len; s += 1.2) slab(t, F.f, s, 15.55, 0.5, 0.7, 0.04, C.slatePaint, 0.06);
    longBand(t, F, 0, F.len, 16.4, 18.0, 0.6, C.white);
    for (const s of [2.97, 4.67]) slab(t, F.f, s, 18.0, 0.35, 1.4, 0.35, C.white, -0.5);
  });

  // ---- 7: the bell with its stone coping and the date stones of 1686 --------------------------------------------------------
  const g7: BellCrestSpec = {axis: L.g7.L / 2, half: L.g7.L / 2, neckHalf: 0.85, footY: 14.3, shoulderY: 16.2, neckTopY: 16.5, headRise: 0.5};
  const f7 = front('w16-287', L.g7, [[3.7, C.white], [99, C.redBrick]], [
    ...cells([1.05, 2.95], 1.15, [pair(4.3, 6.2), pair(7.3, 9.1), pair(10.3, 12.0)], SASH(2, 3)),
    at(g7.axis, 1.0, [13.3, 14.7], SASH(2, 2), {gable: true}),
    at(0.78, 0.95, [0.5, 3.2], SHOP(1)), at(1.93, 0.75, [0.5, 3.2], SHOP(1)), at(3.2, 0.9, [0.1, 3.2], DOOR(2.5)),
  ], (t, F) => {
    cornice(t, F, 3.45, 3.7, 0.15, 0.2, C.white);
    crest(t, F, g7, C.redBrick, [{s: g7.axis, w: 1.0, y: [13.3, 14.7]}]);
    for (const s of [1.05, 2.95]) slab(t, F.f, s, 12.25, 0.6, 0.32, 0.05, C.white, 0);
    footScroll(t, F, 0.3, 14.3, 0.45, 0.45, C.white);
    footScroll(t, F, F.len - 0.3, 14.3, 0.45, 0.45, C.white);
    hoist(t, F, g7.axis, 15.6);
  });

  // ---- 11: the twentieth-century neck gable --------------------------------------------------------------------------------
  const f11 = front('w04-286', L.g11, [[4.6, C.white], [99, C.redBrick]], [
    ...cells([0.95, 4.1], 0.7, [pair(5.1, 7.2), pair(7.7, 9.4), pair(9.9, 11.6)], SASH(1, 3)),
    ...cells([2.52], 1.3, [pair(5.1, 7.2), pair(7.7, 9.4), pair(9.9, 11.6), pair(12.1, 13.8)], SASH(2, 3)),
    at(1.5, 0.95, [0.1, 3.4], DOOR(2.7)), at(3.6, 2.7, [0.6, 3.8], SHOP(3)),
  ], (t, F) => {
    cornice(t, F, 4.3, 4.6, 0.15, 0.25, C.white);
    for (const s of [0.95, 4.1]) ringSlab(t, F.f, s, 13.0, 0.22, 0.34, 0.06, C.white, 0);
    slab(t, F.f, 2.52, 12.05, 1.5, 0.08, 0.5, C.dark, 0);
    scrollNeckGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: 2.52, neckHalf: 1.32, shoulderY: 14.2, clawTopY: 16.6, corniceY: 17.05, corniceH: 0.25, corniceHalf: 1.45, apexY: 18.1, crown: 'segment', thick: 0.45},
      {flush: true, brick: C.redBrick, stone: C.white, frame: C.frame, footY: 14.15, scroll: 0.3, wingTop: 0.16, crownHalf: 1.12, ledge: true, tympanum: C.white, lights: [{s: 2.52, w: 0.75, y: [14.6, 15.55], cols: 2, rows: 2, sill: C.white}]});
    hoist(t, F, 2.52, 16.4);
  });

  // ---- 13: the concave top under its deep cap, the white blocks -------------------------------------------------------------
  const w13: Win[] = [
    ...cells([0.95, 2.4], 0.9, [pair(3.6, 5.3), pair(6.2, 8.0)], SASH(2, 3)),
    at(1.67, 2.0, [8.7, 10.0], SASH(3, 2)),
    at(0.5, 0.8, [0.1, 2.9], DOOR()), at(2.25, 1.6, [0.1, 2.9], DOOR()),
  ];
  const f13 = front('w04-286', L.g13, [[3.2, C.puiDark], [99, C.redBrick]], w13, (t, F) => {
    crest(t, F, {axis: 1.67, half: 1.67, neckHalf: 0.5, footY: 10.2, shoulderY: 12.6, neckTopY: 12.7, headRise: 0.1}, C.redBrick);
    faceWindow(t, F, 1.67, 10.75, 0.55, 0.65, 0.05, FD);
    slab(t, F.f, 1.67, 13.0, 2.2, 0.75, 0.7, C.white, -0.3);
    stripesBetween(t, F, [[5.55, 5.7], [8.25, 8.4], [3.25, 3.4]], w13, C.white);
    for (const s of [0.95, 2.4]) for (const sg of [-1, 1]) for (const y of [3.8, 4.6, 6.4, 7.2]) slab(t, F.f, s + sg * 0.55, y, 0.2, 0.18, 0.04, C.white, 0);
  });

  // ---- 15: one bay under the concave top ----------------------------------------------------------------------------------------
  const g15: BellCrestSpec = {axis: L.g15.L / 2, half: L.g15.L / 2, neckHalf: 0.45, footY: 9.9, shoulderY: 11.7, neckTopY: 11.8, headRise: 0.35};
  const f15 = front('w04-286', L.g15, [[4.6, C.white], [99, C.charcoal]], [
    at(g15.axis, 1.3, [5.1, 6.7], SASH(2, 3)), at(g15.axis, 1.3, [7.5, 8.9], SASH(2, 3)),
    at(g15.axis, 0.9, [9.4, 10.6], SASH(2, 2), {gable: true}),
    at(g15.axis, 2.0, [0.5, 4.2], SHOP(2, [2.7])),
  ], (t, F) => {
    cornice(t, F, 4.3, 4.6, 0.15, 0.2, C.white);
    crest(t, F, g15, C.charcoal, [{s: g15.axis, w: 0.9, y: [9.4, 10.6]}]);
    footScroll(t, F, 0.25, 9.9, 0.4, 0.4, C.white);
    footScroll(t, F, F.len - 0.25, 9.9, 0.4, 0.4, C.white);
    hoist(t, F, g15.axis, 11.6);
  });

  // ---- 17: the tall neck gable under its fronton ----------------------------------------------------------------------------
  const f17 = front('w04-286', L.g17, [[4.2, C.charcoal], [4.6, C.white], [99, C.brown]], [
    ...cells([1.1, 4.4], 0.95, [pair(5.5, 7.7)], SASH(2, 3), 0.3), at(2.75, 1.3, [5.5, 7.7], SASH(2, 3), {head: {spring: 7.4, segmental: true}}),
    ...cells([1.1, 4.4], 0.95, [pair(8.9, 11.0), pair(12.3, 14.3)], SASH(2, 3)), ...cells([2.75], 1.3, [pair(8.9, 11.0), pair(12.3, 14.3)], SASH(2, 3)),
    at(1.1, 0.9, [0.1, 3.2], DOOR(2.5)), bay(2.5, 5.1, 3.8),
  ], (t, F) => {
    cornice(t, F, 4.6, 4.8, 0.2, 0.25, C.white);
    scrollNeckGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: 2.75, neckHalf: 1.22, shoulderY: 15.6, clawTopY: 17.2, corniceY: 18.2, corniceH: 0.26, corniceHalf: 1.5, apexY: 19.4, crown: 'triangle', thick: 0.45},
      {flush: true, brick: C.brown, stone: C.white, frame: C.frame, footY: 15.55, scroll: 0.36, wingTop: 0.2, ledge: true, lights: [{s: 2.75, w: 1.2, y: [15.7, 16.95], cols: 2, rows: 2, sill: C.white}]});
  });

  // ---- 21 and 23-25: neck gables with segmental crowns, tripled windows ------------------------------------------------------
  const tripled = (c: number, side: number, mid: number, y: [number, number]): Win[] =>
    [at(c - (mid + side) / 2 - 0.1, side, y, SASH(1, 2)), at(c, mid, y, SASH(2, 2)), at(c + (mid + side) / 2 + 0.1, side, y, SASH(1, 2))];
  const f21 = front('w03-206', L.g21, [[3.9, C.white], [99, C.redBrick]], [
    ...cells([1.05, 3.2], 1.25, [pair(5.0, 6.9), pair(7.4, 9.2)], SASH(2, 3)),
    ...tripled(2.12, 0.85, 1.4, [9.8, 11.4]),
    at(1.55, 1.1, [0.1, 3.4], DOOR(2.6)), at(2.75, 1.1, [0.1, 3.4], DOOR(2.6)),
  ], (t, F) => {
    cornice(t, F, 3.65, 3.9, 0.15, 0.2, C.white);
    bellGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: 2.12, neckHalf: 0.95, shoulderY: 12.2, clawTopY: 14.1, corniceY: 14.6, corniceH: 0.2, corniceHalf: 1.22, apexY: 15.45, thick: 0.45},
      {flush: true, brick: C.redBrick, stone: C.white, frame: C.frame, footY: 12.15, band: 0.24, feet: {kind: 'scroll', r: 0.33}, lights: [{s: 2.12, w: 0.85, y: [12.3, 13.25], cols: 1, sill: C.white}]});
    hoist(t, F, 2.12, 13.95);
  });
  const f23 = front('w03-206', L.g23, [[4.0, C.white], [99, C.charcoal]], [
    ...cells([1.02, 3.17], 1.3, [pair(4.6, 6.9), pair(7.3, 9.2)], SASH(2, 3)),
    ...tripled(2.08, 0.8, 1.4, [9.8, 11.4]),
    bay(0.35, 2.05, 3.6), at(3.1, 1.3, [0.1, 3.6], DOOR(2.7)),
  ], (t, F) => {
    cornice(t, F, 3.75, 4.0, 0.15, 0.2, C.white);
    scrollNeckGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: 2.08, neckHalf: 1.0, shoulderY: 12.2, clawTopY: 14.5, corniceY: 14.9, corniceH: 0.22, corniceHalf: 1.2, apexY: 15.75, crown: 'segment', thick: 0.45},
      {flush: true, brick: C.charcoal, stone: C.white, frame: C.frame, footY: 12.1, scroll: 0.32, wingTop: 0.18, crownHalf: 0.75, shell: true, ledge: true, lights: [{s: 2.08, w: 0.85, y: [12.2, 13.3], cols: 2, sill: C.white}]});
    hoist(t, F, 2.08, 14.35);
  });

  // ---- 27-29: the bell over two bays --------------------------------------------------------------------------------------------
  const f27 = front('w03-206', L.g27, [[4.2, C.puiDark], [99, C.charcoal]], [
    ...cells([1.12, 3.12], 1.3, [pair(4.9, 6.9), pair(7.3, 9.2)], SASH(2, 3)),
    at(2.12, 1.4, [9.7, 11.4], SASH(2, 3)),
    at(1.0, 1.0, [0.1, 3.4], DOOR(2.7)), bay(2.1, 3.9, 3.6),
  ], (t, F) => {
    crest(t, F, {axis: 2.12, half: 2.12, neckHalf: 0.7, footY: 12.1, shoulderY: 14.3, neckTopY: 14.5, headRise: 0.55}, C.charcoal);
    faceWindow(t, F, 2.12, 12.15, 0.75, 0.9, 0.05, FD);
    footScroll(t, F, 0.3, 12.1, 0.45, 0.45, C.white);
    footScroll(t, F, F.len - 0.3, 12.1, 0.45, 0.45, C.white);
    hoist(t, F, 2.12, 14.4);
  });

  // ---- 35: the concave top over two bays ----------------------------------------------------------------------------------------
  const f35 = front('w03-206', L.g35, [[3.9, C.white], [99, C.grey]], [
    ...cells([1.15, 2.75], 1.05, [pair(4.5, 6.4), pair(7.4, 9.3), pair(10.3, 11.6)], SASH(2, 3)),
    at(1.3, 1.8, [0.6, 3.4], SHOP(2)), at(2.95, 0.9, [0.1, 3.4], DOOR(2.6)),
  ], (t, F) => {
    cornice(t, F, 3.65, 3.9, 0.15, 0.2, C.white);
    crest(t, F, {axis: 1.95, half: 1.95, neckHalf: 0.55, footY: 12.6, shoulderY: 14.5, neckTopY: 14.7, headRise: 0.6}, C.grey);
    footScroll(t, F, 0.3, 12.6, 0.45, 0.45, C.white);
    footScroll(t, F, F.len - 0.3, 12.6, 0.45, 0.45, C.white);
    hoist(t, F, 1.95, 13.3);
  });

  // ---- 39: two storeys under a white cornice and balustrade, the wooden shop front ----------------------------------------------
  const f39 = front('w01-287', L.g39, [[5.0, C.wood], [99, C.grey]], [
    ...cells([1.25, 2.95], 1.1, [pair(5.5, 7.4), pair(8.0, 9.7)], SASH(2, 3)),
    at(2.1, 3.6, [0.4, 3.9], SHOP(4)), // the register's wooden shop front (rm 1138) stays glazed: aperture candidate
  ], (t, F) => {
    cornice(t, F, 10.9, 11.2, 0.2, 0.35, C.white);
    longBand(t, F, 0, F.len, 11.4, 11.9, 0.06, C.white);
    dormer(t, F, 2.1, 11.9, 1.3, 1.2, C.white, FD, 1.2);
  });

  // ---- 41: the neck gable over three bays -----------------------------------------------------------------------------------------
  const f41 = front('w01-287', L.g41, [[3.8, C.white], [99, C.brown]], [
    ...cells([0.98, 4.0], 1.0, [pair(4.4, 6.2), pair(7.0, 8.8), pair(9.4, 11.2)], SASH(2, 3)),
    ...cells([2.49], 1.3, [pair(4.4, 6.2), pair(7.0, 8.8), pair(9.4, 11.2)], SASH(2, 3)),
    bay(0.2, 3.0, 3.3), at(4.0, 1.0, [0.1, 3.3], DOOR(2.6)),
  ], (t, F) => {
    cornice(t, F, 3.55, 3.8, 0.15, 0.2, C.white);
    scrollNeckGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: 2.49, neckHalf: 1.05, shoulderY: 12.0, clawTopY: 13.5, corniceY: 13.95, corniceH: 0.2, corniceHalf: 1.25, apexY: 14.7, crown: 'segment', thick: 0.45},
      {flush: true, brick: C.brown, stone: C.white, frame: C.frame, footY: 11.9, scroll: 0.36, wingTop: 0.22, crownHalf: 0.75, shell: true, ledge: true, lights: [{s: 2.49, w: 1.0, y: [12.05, 13.05], cols: 1, sill: C.white}]});
    hoist(t, F, 2.49, 13.5);
  });

  // ---- 43: the white cornice on consoles ------------------------------------------------------------------------------------------
  const f43 = front('w01-287', L.g43, [[4.0, C.white], [99, C.brown]], [
    ...cells([1.1, 2.9, 4.65], 1.2, [pair(4.7, 6.5), pair(7.0, 8.8), pair(9.6, 10.9), pair(11.9, 13.4)], SASH(2, 3)),
    at(0.8, 0.9, [0.1, 3.4], DOOR(2.7)), bay(1.95, 3.85, 3.6), at(4.95, 0.9, [0.1, 3.4], DOOR(2.7)),
  ], (t, F) => {
    cornice(t, F, 3.75, 4.0, 0.15, 0.2, C.white);
    longBand(t, F, 0, F.len, 14.0, 15.1, 0.06, C.white);
    for (const s of [0.18, F.len - 0.18]) slab(t, F.f, s, 13.9, 0.32, 1.2, 0.4, C.white, 0);
    longBand(t, F, 0, F.len, 15.1, 16.1, 0.5, C.white);
    hoist(t, F, 2.9, 15.9);
  });

  // ---- 45: five storeys under the ogee top ---------------------------------------------------------------------------------------
  const g45: BellCrestSpec = {axis: L.g45.L / 2, half: L.g45.L / 2, neckHalf: 1.0, footY: 17.3, shoulderY: 19.0, neckTopY: 19.3, headRise: 0.7, shoulder: 'ogee'};
  const f45 = front('w01-287', L.g45, [[5.2, C.white], [99, C.brown]], [
    ...cells([1.05, 2.91, 4.75], 1.25, [pair(5.8, 7.8), pair(9.0, 11.0), pair(12.2, 14.3), pair(15.3, 16.6)], SASH(2, 3)),
    at(1.05, 1.4, [0.8, 4.4], SASH(2, 3)), at(2.91, 1.4, [0.8, 4.4], SASH(2, 3)), at(4.75, 1.1, [0.2, 3.9], DOOR(3.0)),
  ], (t, F) => {
    for (const s of [0.15, 1.98, 3.85, F.len - 0.15]) slab(t, F.f, s, 0, 0.3, 4.6, 0.08, C.white, 0);
    cornice(t, F, 4.6, 4.95, 0.25, 0.25, C.white);
    crest(t, F, g45, C.brown);
    footScroll(t, F, 0.35, 17.3, 0.6, 0.6, C.white);
    footScroll(t, F, F.len - 0.35, 17.3, 0.6, 0.6, C.white);
    hoist(t, F, g45.axis, 18.6);
  });

  // ---- 47: the white stucco front over BAG's step ------------------------------------------------------------------------------
  const r47: [number, number][] = [pair(6.4, 8.6), pair(9.5, 11.7), pair(12.9, 14.9)];
  const top47 = (t: BuildingTools, F: FR) => {
    longBand(t, F, 0, F.len, 16.6, 17.5, 0.06, C.white);
    longBand(t, F, 0, F.len, 17.5, 18.2, 0.5, C.white);
    for (const y of [6.2, 9.3, 12.7]) longBand(t, F, 0, F.len, y, y + 0.12, 0.08, C.white);
  };
  const f47 = front('w01-287', L.g47, [[99, C.white]], [
    ...cells([1.1, 3.0], 1.15, [pair(2.8, 5.5), ...r47], SASH(2, 3)), ...cells([1.1, 3.0], 0.9, [pair(15.7, 16.4)], SASH(2, 1)),
  ], top47);
  const f47b = front('w18-289', L.g47b, [[99, C.white]], [
    at(1.05, 0.95, [0.7, 3.6], DOOR(2.8)), ...cells([1.05], 1.0, r47, SASH(2, 3)), at(1.05, 0.8, [15.7, 16.4], SASH(2, 1)),
  ], (t, F) => {
    top47(t, F);
    // the stuccoed door surround: jambs and a lintel band, the door frame kept clear
    longBand(t, F, 0.4, 0.55, 0.7, 3.75, 0.1, C.white); longBand(t, F, 1.55, 1.7, 0.7, 3.75, 0.1, C.white);
    longBand(t, F, 0.4, 1.7, 3.75, 4.0, 0.12, C.white);
  });

  // ---- 53: the two-storey white pui under the deep lijst --------------------------------------------------------------------------
  const top53 = (t: BuildingTools, F: FR) => {
    cornice(t, F, 5.9, 6.2, 0.1, 0.2, C.white);
    longBand(t, F, 0, F.len, 13.8, 15.1, 0.06, C.white);
    longBand(t, F, 0, F.len, 15.1, 16.5, 0.55, C.white);
  };
  const r53: [number, number][] = [pair(6.6, 8.5), pair(9.3, 11.1), pair(11.7, 13.2)];
  const f53 = front('w13-287', L.g53, [[6.2, C.white], [99, C.darkBrick]], [
    ...cells([0.8, 2.25, 3.7], 1.0, r53, SASH(2, 3)), ...cells([0.8, 2.25], 1.0, [pair(2.3, 3.7), pair(4.5, 5.7)], SASH(2, 2)),
    at(3.7, 0.95, [4.5, 5.7], SASH(2, 2)), at(3.7, 0.95, [0.3, 3.7], DOOR(2.4)),
  ], (t, F) => { top53(t, F); hoist(t, F, 2.25, 16.0); });

  // ---- 55: arched windows under the cornice with its raised concave crest, the door surround -----------------------------------------
  const b55 = [1.2, 2.9, 4.6];
  const f55 = front('w01-287', L.g55, [[99, C.charcoal]], [
    ...cells(b55, 1.1, [pair(5.3, 7.5), pair(8.2, 9.8), pair(10.6, 11.9)], SASH(2, 3), 0.25),
    ...cells([2.9, 4.6], 1.1, [pair(1.8, 4.4)], SASH(2, 3), 0.25), at(1.2, 1.0, [0.4, 3.9], DOOR(3.0)),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 12.3, 14.2, 0.06, C.white);
    for (const s of [0.18, F.len - 0.18]) slab(t, F.f, s, 12.2, 0.3, 2.0, 0.35, C.white, 0);
    longBand(t, F, 0, F.len, 14.2, 14.5, 0.45, C.white);
    // the raised concave crest over the middle of the cornice (white, carved: a plain solid here)
    bell(t, F, {axis: 2.9, half: 1.75, neckHalf: 0.6, footY: 14.5, shoulderY: 16.2, neckTopY: 16.3, headRise: 0.5}, C.white, {out: 0.1});
    // the carved door surround: pilasters and a cornice
    for (const sg of [-1, 1]) slab(t, F.f, 1.2 + sg * 0.68, 0.3, 0.28, 3.8, 0.1, C.white, 0);
    slab(t, F.f, 1.2, 4.05, 1.7, 0.4, 0.25, C.white, 0);
  });

  const wallCol: Col[] = [C.charcoal, C.slatePaint, C.redBrick, C.redBrick, C.redBrick, C.charcoal, C.brown, C.redBrick, C.charcoal,
    C.charcoal, C.grey, C.grey, C.brown, C.brown, C.brown, C.white, C.darkBrick, C.charcoal];
  const fronts = [f3, f5, f7, f11, f13, f15, f17, f21, f23, f27, f35, f39, f41, f43, f45, f47, f47b, f53, f55];
  const lines = Object.values(L);
  const exposed = onFront(lines);
  // a window split at a neighbour's roof corner is one window, its bars whole
  for (const F of fronts) { F.joinSplit = true; for (const sg of F.segs) sg.wins = sg.wins.map(w => ({...w, across: true})); }
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.brown,
    roof: C.slate,
    ledge: C.white,
    setbackAbove: 99,
    setbackColour: C.brown,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => wallCol[nearestRing(rings, w.cx, w.cz)],
    shellWallFor: gableEndsOn(lines, C.slate),
    plain: w => partyWall(w) || !exposed(w) || w.len < 1.0,
  });
}
