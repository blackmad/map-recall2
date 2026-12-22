import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {poly, put, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, type Front, type P2, type Win} from './hand-block-kit';
import {houseShells, isParty, mansardPerPand} from './canal-ensemble-kit';
import {bellSide, corniceRun, crest, gableFace, gableSeat} from './canal-gables';
import {stoop, stoopFront} from './canal-front-kit';
import {bellCrestOutline, gableWall} from './shell-gable-fit';
import source from './prinsengracht-318-332-footprints.json';

/**
 * Prinsengracht 318-332 and Looiersgracht 2-4 and 10 (monument ensembles, lane mon-prinsengracht-318-332-20261211): the
 * Prinsengracht's outer side at the Looiersgracht corner, eight BAG panden. 326 and 330 (no monuments) stay to the tiles.
 * Each front laid out from a rectified panorama: the Prinsengracht from the water across the canal (TMX7316010203-003007
 * pano_0007_000184..000190, March 2023, 38 m, leaf-off) with b_20250109_1300_Track07_Sphere_00008 (January 2025) for 328 and
 * 332, the Looiersgracht from across it (TMX7316010203-002951 pano_0017_000571, January 2023, 25 m); artifacts/ns/rect.mts.
 * Prinsengracht, south to north (fronts to the east):
 *  - 332 (gemeentelijk 208031, H.J. Zwaans 1912): the corner house, red brick, shop ground floor under a white fascia,
 *    arched windows with white upper sashes, the white cornice, a red-tiled hipped roof with dormers, the corner tower with its
 *    pointed roof; on the Looiersgracht four axes, the stone panel with the 1912 plaque, a balconette and the white dormer gable.
 *  - 328 (gemeentelijk 208030, B.H. and H. Koolhaas 1910): white plaster, shop ground floor, the wide left bay of triple
 *    windows (the arched one on the third floor) under a segmental parapet, a balcony, the narrow right bay a storey lower under its own
 *    cornice, its roof rising back to the main body with a dormer on it (houseShells `steps`).
 *  - 324 (rm 4555: "gevel (XVIII) onder klokvormige top met rollagen (XIX)"): dark brown brick, a glazed pui with transom
 *    lights, three bays on four floors, the neck with its window, oculus and cornice cap.
 *  - 322 (rm 4554: core 17th c., bell top 19th c.): pui with the door on the right, three bays on four floors, the bell top
 *    with its window and oculus.
 *  - 320 (rm 4552: bell top 19th c.): three bays on two floors, the tall bell with two windows.
 *  - 318 (rm 4553: "gevel (XVIII) onder rechte lijst (XIX)"): three bays on four floors, the door on the right, the white
 *    cornice, the roof behind.
 * Looiersgracht, west to east (fronts to the south-south-east):
 *  - 10 (rm 3596: "gevel onder rechte lijst met triglyfen (XVIIId)"): shop ground floor, three bays on three floors, the white
 *    triglyph frieze with its attic lights, the tiled roof.
 *  - 2-4 (rm 3595: "gevel (XVIII) onder cirkelvormige verhoogde lijst met consoles (XIXc)"): shop ground floor, three bays on
 *    three floors, the white cornice raised in a half-round over the middle with its light.
 * Heights: the crops' metres (the Looiersgracht crop +0.8 m, read against the Prinsengracht crop at 332's cornice); roofs per
 * house (`houseShells`): saddles running back from the bell and neck tops, saddles behind 318's and the Looiersgracht
 * cornices, a hipped roof over 332 (`mansardPerPand`).
 * Not drawn: the brick rollagen along the bell outlines (the outline is drawn, not its courses), the triglyph carving (plain
 * blocks), console carving, shop lettering and awnings, the 1912 plaque's lettering, stoop railings.
 */
const C = {
  b318: 'greyBrick',
  bBell: 'brick',
  b332: 'red',
  white: 'stone',
  plaster: 'sandstone',
  hard: 'concrete',
  frame: 'frame',
  dark: 'dark',
  slate: 'slate',
  tile: 'ochre',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 2, more: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.045, frame: C.frame, cols, rows, ...more});
const DOOR = (transom?: number): OpenOpts =>
  ({depth: 0.22, edge: 0.08, bar: 0.06, frame: C.frame, cols: 1, bars: transom === undefined ? [] : [transom], back: C.dark});
const SHOP = (cols = 2, bars: number[] = []): OpenOpts => ({depth: 0.2, edge: 0.09, bar: 0.07, frame: C.frame, cols, rows: 1, bars, back: C.dark});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts, head?: number): Win[] =>
  ys.flatMap(y => cols.map(s => ({s, w, y, o, ...(head ? {head: {spring: y[1] - head, segmental: true}} : {})})));
/** a front frame from a to b (outward normal to the left of a->b seen from above, x east, z south) */
const line = (a: P2, b: P2) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), U = norm2(b[0] - a[0], b[1] - a[1]); return {A: a, U, N: [-U[1], U[0]] as P2, L}; };
type Line = ReturnType<typeof line>;
/** the point `s` m along a front line */
const at = (F: Line, s: number): P2 => [F.A[0] + F.U[0] * s, F.A[1] + F.U[1] * s];
const front = (tag: string, F: Line, bands: [number, Col][], wins: Win[], extra: Front['extra']): Front =>
  ({tag, a: F.A, b: [F.A[0] + F.U[0] * F.L, F.A[1] + F.U[1] * F.L], n: F.N, ownEdge: true, segs: [{s: [0, F.L], bands, wins}], extra});

/** a window drawn on a gable solid's face (the solid stands `out` proud of the wall plane): white frame, dark light */
function faceWindow(b: BuildingTools, F: FR, s: number, y0: number, w: number, h: number, out: number) {
  slab(b, F.f, s, y0, w + 0.16, h + 0.16, 0.05, C.frame, out);
  slab(b, F.f, s, y0 + 0.08, w, h, 0.1, C.dark, out);
}
/** a pui cornice / fascia band and white pilasters between the ground-floor openings */
function pui(b: BuildingTools, F: FR, L: number, piers: number[], top: number, base = 1.4) {
  for (const s of piers) slab(b, F.f, s, base, 0.28, top - base, 0.08, C.white, 0);
  longBand(b, F, 0, L, top, top + 0.3, 0.14, C.white);
}

export function buildPrinsengracht318332(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  // Prinsengracht fronts, each from its south end to its north end (outward east); BAG panden 0..5
  const L318 = line([6.76, 4.3], [7.25, -1.48]);
  const L320 = line([6.34, 9.9], [6.76, 4.3]);
  const L322 = line([5.96, 15.58], [6.34, 9.9]);
  const L324 = line([5.47, 21.51], [5.96, 15.58]);
  const L328 = line([4.85, 33.21], [5.23, 27.02]);
  const L332e = line([4.1, 44.34], [4.43, 38.91]);
  // Looiersgracht fronts, west to east (outward south-south-east)
  const L10 = line([-13.11, 54.26], [-8.08, 51.56]);
  const L24 = line([-8.13, 51.48], [-4.3, 49.29]);
  const L332s = line([-4.26, 49.36], [3.44, 45.36]);
  const prins = {a: L318.A, n: L318.N}, looier = {a: L24.A, n: L24.N};

  const rings = raw0.nativeRings;
  // #324's gable stands on its cut-down front, 0.3 m past the party lines; the roof runs back from it
  const seat324 = {across: true, acrossOnFront: true, steps: [gableSeat([L324.A[0] - L324.U[0] * 0.3, L324.A[1] - L324.U[1] * 0.3], [L324.A[0] + L324.U[0] * (L324.L + 0.3), L324.A[1] + L324.U[1] * (L324.L + 0.3)], 14.65)]};
  const shells = houseShells(feet, raw0.surfacePand, rings, prins, {
    // 318: the roof behind the cornice reads low from the canal (3DBAG draws its ridge to 18.6 m further back)
    0: {depth: 13, eaves: 14.9, ridge: 17.3, run: 3, rear: 12},
    1: {depth: 12, eaves: 10.6, ridge: 12.0, across: true, rear: 9},
    2: {depth: 13, eaves: 14.4, ridge: 15.8, across: true, rear: 12},
    3: {depth: 13, eaves: 14.7, ridge: 16.6, rear: 12, ...seat324},
    // 328: the right bay stops a storey lower at its cornice (12.65 m), a roof rising 2.65 m over 3 m back to the main body's
    // top, its dormer on that slope (houseShells `steps`)
    4: {depth: 14, eaves: 15.3, ridge: 15.3, rear: 12, steps: [{a: at(L328, 4.3), b: at(L328, L328.L), top: 12.65, depth: 3, rise: 2.65}]},
    5: {depth: 30, eaves: 12.0, ridge: 12.0},
    6: {street: looier, depth: 10, eaves: 12.3, ridge: 13.7, run: 2.5, rear: 9},
    7: {street: looier, depth: 10, eaves: 12.4, ridge: 14.0, run: 2.5, rear: 7.9},
  });
  // 332: a hipped roof over the corner house to 14.4 m
  const hips = mansardPerPand(shells.surfaces, shells.pands, {5: {eaves: 12.0, top: 14.4, depth: 2.6}});
  const partyWall = isParty(shells.party);
  const src: Src = {...raw0, surfacePand: hips.pands, surfaces: hips.surfaces};

  // ---- 318: three bays, door on the right, white cornice ---------------------------------------------------------------
  const b318 = [1.1, 2.9, 4.7];
  // the ground storey is a grey-painted pui at street level under a white fascia: a door at each end, two transomed windows
  // between (b_20241216_0911_Track22_Sphere_00011 / recording_2025-06-16_04-42-37_02330; no stoop, no souterrain)
  const f318 = front('w01-94', L318, [[4.9, C.hard], [99, C.b318]], [
    ...cells([0.8, 4.4], 0.9, [[0.05, 2.9]], DOOR()),
    ...cells([0.8, 4.4], 0.9, [[3.05, 3.65]], SASH(1, 1)),
    ...cells([2.0, 3.2], 1.1, [[1.0, 4.35]], {...SASH(2, 1), bars: [2.5]}),
    ...cells(b318, 1.15, [[6.2, 7.9], [9.1, 10.8], [12.1, 13.6]], SASH(2, 3)),
  ], (t, F) => {
    longBand(t, F, 0, L318.L, 4.9, 5.45, 0.14, C.white);
    longBand(t, F, 0, L318.L, 14.2, 14.55, 0.08, C.white);
    longBand(t, F, 0, L318.L, 14.55, 14.9, 0.4, C.white);
  });

  // ---- 320: two floors under the tall bell ------------------------------------------------------------------------------
  const ax320 = L320.L / 2, b320 = [ax320 - 1.65, ax320, ax320 + 1.65];
  // a white-plastered souterrain with two windows and its door under the stoop; the bel-etage's two doors at 1.55 reached by a
  // flight descending south along the front, iron rails (recording_2025-06-16_04-42-37_02330, June 2025)
  const f320 = front('w01-94', L320, [[1.55, C.white], [99, C.bBell]], [
    ...cells([b320[0], b320[1]], 1.0, [[0.3, 1.25]], SASH(2, 1)),
    {s: b320[2], w: 0.8, y: [0.05, 1.3], o: DOOR()},
    ...cells([b320[0], b320[1]], 1.1, [[2.3, 4.6]], SASH(2, 3)),
    ...cells([b320[2] - 0.4, b320[2] + 0.4], 0.72, [[1.6, 4.0]], DOOR()),
    {s: b320[2], w: 1.52, y: [4.15, 4.6], o: SASH(2, 1)},
    ...cells(b320, 1.1, [[5.9, 7.6], [8.7, 10.3]], SASH(2, 3)),
  ], (t, F) => {
    stoop(t, F.f, {t0: b320[2] - 0.95, t1: Math.min(L320.L - 0.05, b320[2] + 0.95), top: 1.55, depth: 1.25, flights: [{t: b320[2] - 0.95, dir: -1, n: 5}], stone: C.hard, rail: C.slate});
    longBand(t, F, 0, L320.L, 10.45, 10.6, 0.08, C.white);
    gableWall(t, F.f, bellCrestOutline({axis: ax320, half: L320.L / 2 - 0.05, neckHalf: 0.85, footY: 10.6, shoulderY: 13.0, neckTopY: 14.6}), 0.35, C.bBell, 0.05);
    faceWindow(t, F, ax320, 11.0, 1.0, 1.2, 0.05);
    faceWindow(t, F, ax320, 13.3, 0.6, 0.8, 0.05);
  });

  // ---- 322: pui, three bays on four floors, the bell ---------------------------------------------------------------------
  const ax322 = L322.L / 2, b322 = [ax322 - 1.75, ax322, ax322 + 1.75];
  // a white souterrain (two windows and its door at street level) under the raised pui; the bel-etage's doors at 1.55 up a
  // flight running straight out to the pavement (recording_2025-06-16_04-42-37_02332, June 2025)
  const f322 = front('w01-94', L322, [[1.55, C.white], [99, C.bBell]], [
    ...cells([0.5, 2.55], 0.7, [[0.3, 1.3]], SASH(2, 1)),
    {s: 1.52, w: 0.8, y: [0.05, 1.35], o: DOOR()},
    ...cells([b322[0], b322[1]], 1.35, [[1.9, 3.4]], SHOP(2)),
    ...cells([b322[0], b322[1]], 1.35, [[3.6, 4.9]], SASH(2, 1)),
    {s: b322[2], w: 1.1, y: [1.6, 4.9], o: DOOR(2.5)},
    ...cells(b322, 1.15, [[5.6, 7.2], [8.0, 9.9], [10.95, 12.3]], SASH(2, 3)),
    ...cells([b322[0], b322[2]], 0.7, [[13.25, 14.2]], SASH(1, 2)),
    {s: ax322, w: 1.15, y: [13.0, 14.3], o: SASH(2, 2)},
  ], (t, F) => {
    pui(t, F, L322.L, [0.15, (b322[0] + b322[1]) / 2, (b322[1] + b322[2]) / 2, L322.L - 0.15], 5.0, 1.55);
    stoopFront(t, F.f, {t: b322[2], w: 1.7, top: 1.55, depth: 0.9, n: 4, stone: C.hard, rail: C.slate});
    gableWall(t, F.f, bellCrestOutline({axis: ax322, half: L322.L / 2 - 0.05, neckHalf: 0.9, footY: 14.4, shoulderY: 16.1, neckTopY: 16.7}), 0.35, C.bBell, 0.05);
    faceWindow(t, F, ax322, 15.0, 0.65, 0.95, 0.05);
    slab(t, F.f, ax322, 16.85, 0.3, 0.3, 0.1, C.white, 0.05);
    for (const s of [0.25, L322.L - 0.25]) slab(t, F.f, s, 14.4, 0.3, 0.4, 0.3, C.white, 0.05);
  });

  // ---- 324: glazed pui, three bays on four floors, the neck with its cornice cap -----------------------------------------
  const ax324 = L324.L / 2, b324 = [ax324 - 1.65, ax324, ax324 + 1.65];
  // the glazed pui runs down to a low white sill at the pavement (no souterrain): four lights and the door on the right
  // (recording_2025-06-16_04-42-37_02333, June 2025)
  const f324 = front('w01-94', L324, [[0.4, C.white], [99, C.bBell]], [
    ...cells([b324[0], b324[1]], 1.4, [[0.45, 3.45]], SHOP(2)),
    {s: b324[2] - 0.38, w: 0.62, y: [0.45, 3.45], o: SHOP(1)},
    {s: b324[2] + 0.38, w: 0.78, y: [0.05, 3.45], o: DOOR()},
    ...cells(b324, 1.4, [[3.8, 4.5]], SASH(3, 1)),
    ...cells(b324, 1.15, [[5.1, 6.9], [7.6, 9.5], [10.05, 11.8], [12.9, 14.2]], SASH(2, 3)),
  ], (t, F) => {
    pui(t, F, L324.L, [0.15, (b324[0] + b324[1]) / 2, (b324[1] + b324[2]) / 2, L324.L - 0.15], 4.6, 0);
    longBand(t, F, 0, L324.L, 3.5, 3.72, 0.1, C.white);
    // a plain brick neck swept up in two hollow curves under a deep straight cornice, white blocks on its shoulders (22 January 2021)
    const g324 = {x0: 0.02, x1: L324.L - 0.02, axis: ax324, neckHalf: 1.27, shoulderY: 14.75, clawTopY: 17.0, corniceY: 17.3, corniceH: 0.3, corniceHalf: 1.37, apexY: 18.6, thick: 0.45};
    gableFace(t, F.f, [[g324.x0, 14.65], [g324.x1, 14.65], ...bellSide(g324, 1, 0.55), ...bellSide(g324, -1, 0.55).reverse()], 0.45, C.bBell, 0,
      [{s: ax324, w: 1.3, y: [14.75, 15.95], cols: 1, sill: C.white}], C.frame);
    slab(t, F.f, ax324, 17.3, 2.8, 0.7, 0.55, C.white, -0.45);
    corniceRun(t, F.f, ax324 - 1.6, ax324 + 1.6, 17.95, 0.6, 0.34, C.white, 0.45);
    for (const s of [0.4, L324.L - 0.4]) { slab(t, F.f, s, 14.72, 0.76, 0.3, 0.53, C.white, -0.43); crest(t, F.f, s, 15.0, 0.6, 'vase', C.white, 0.05); }
    drawHoistBeam(t, F, ax324, 16.75, {c: C.white, hookC: C.dark, hood: {}, hook: {}});
  });

  // ---- 328: Koolhaas 1910, white plaster -----------------------------------------------------------------------------------
  const f328 = front('w01-94', L328, [[99, C.plaster]], [
    {s: 1.4, w: 2.2, y: [0.4, 3.6], o: SHOP(3)},
    {s: 4.6, w: 2.1, y: [0.4, 3.6], o: SHOP(2)},
    ...cells([2.15], 3.0, [[5.1, 7.1], [7.6, 9.3]], SASH(3, 2)),
    {s: 2.15, w: 3.0, y: [10.2, 12.2], o: SASH(3, 2), head: {spring: 11.7, segmental: true}},
    ...cells([1.35, 2.15, 2.95], 0.6, [[13.1, 14.3]], SASH(1, 2)),
    ...cells([5.15], 1.2, [[5.1, 7.1], [7.6, 9.3], [10.2, 11.9]], SASH(2, 3)),
  ], (t, F) => {
    longBand(t, F, 0, L328.L, 3.6, 4.05, 0.14, C.white);
    // the balcony before the second-floor triple window, the segmental parapet over the left bay, the right bay's cornice
    slab(t, F.f, 2.15, 9.5, 3.4, 0.15, 0.7, C.white, 0);
    for (let s = 0.6; s <= 3.7; s += 0.31) slab(t, F.f, s, 9.65, 0.04, 0.85, 0.04, C.hard, 0.62);
    slab(t, F.f, 2.15, 10.4, 3.4, 0.06, 0.04, C.hard, 0.62);
    longBand(t, F, 0, 4.3, 14.55, 14.85, 0.25, C.white);
    poly(t, F.f, 2.15, 14.85, [[-2.1, 0], [2.1, 0], [2.0, 0.45], [1.4, 0.75], [0.5, 0.88], [-0.5, 0.88], [-1.4, 0.75], [-2.0, 0.45]], 0.35, C.plaster, -0.3);
    longBand(t, F, 4.3, L328.L, 12.3, 12.65, 0.3, C.white);
    // the dormer on the right bay's roof slope (0.88 m of rise per metre back)
    slab(t, F.f, 5.15, 12.65, 1.3, 1.65, 1.6, C.white, -1.5);
    poly(t, F.f, 5.15, 14.3, [[-0.75, 0], [0.75, 0], [0, 0.5]], 1.7, C.white, -1.55);
    faceWindow(t, F, 5.15, 13.0, 0.75, 0.95, 0.1);
  });

  // ---- 332: Zwaans 1912, the corner ----------------------------------------------------------------------------------------
  const arched = (ss: number[], w: number, ys: [number, number][]) => cells(ss, w, ys, SASH(2, 2), 0.4);
  const f332e = front('w01-94', L332e, [[99, C.b332]], [
    {s: 1.25, w: 2.2, y: [0.4, 4.3], o: SHOP(2)},
    {s: 3.9, w: 1.9, y: [0.4, 4.3], o: SHOP(2)},
    ...arched([1.25], 2.1, [[5.3, 7.1], [8.0, 10.0]]),
    ...arched([3.9], 1.3, [[5.3, 7.1], [8.0, 10.0]]),
  ], (t, F) => {
    longBand(t, F, 0, L332e.L, 4.3, 4.8, 0.14, C.white);
    for (const y of [7.3, 10.2]) longBand(t, F, 0, L332e.L, y, y + 0.15, 0.06, C.white);
    longBand(t, F, 0, L332e.L, 11.5, 12.0, 0.35, C.white);
    // the corner tower over the cornice: its walls, the window, the pointed roof
    slab(t, F.f, 1.15, 12.0, 2.3, 2.0, 2.3, C.b332, -2.3);
    faceWindow(t, F, 1.15, 12.25, 0.9, 1.3, 0);
    put(t, F.f, new T.ConeGeometry(1.75, 1.1, 4).rotateY(Math.PI / 4).translate(0, 0.55, -1.15), 1.15, 14.0, 0, C.slate);
    slab(t, F.f, 3.9, 12.0, 1.0, 1.4, 1.2, C.white, -1.0);
    faceWindow(t, F, 3.9, 12.45, 0.55, 0.75, 0.2);
  });
  const b332s = [1.35, 2.75, 4.35, 7.85];
  const f332s = front('w02-151', L332s, [[99, C.b332]], [
    ...cells([1.35, 3.55], 2.2, [[0.4, 3.9]], SHOP(2)),
    ...cells([7.0], 1.9, [[0.4, 3.9]], SHOP(2)),
    ...arched(b332s, 1.1, [[5.6, 8.0], [8.8, 10.9]]),
  ], (t, F) => {
    longBand(t, F, 0, L332s.L, 3.9, 4.3, 0.14, C.white);
    for (const y of [8.2, 11.05]) longBand(t, F, 0, 5.4, y, y + 0.15, 0.06, C.white);
    // the stone panel with the 1912 plaque, the balconette, the cornice, the white dormer gable and its two side dormers
    slab(t, F.f, 6.1, 4.4, 1.0, 6.5, 0.08, C.plaster, 0);
    slab(t, F.f, 6.1, 10.0, 0.7, 0.45, 0.12, C.white, 0.08);
    slab(t, F.f, 2.75, 8.0, 1.4, 0.12, 0.45, C.white, 0);
    for (let s = 2.15; s <= 3.36; s += 0.2) slab(t, F.f, s, 8.12, 0.04, 0.75, 0.04, C.hard, 0.38);
    longBand(t, F, 0, L332s.L, 11.5, 12.0, 0.35, C.white);
    slab(t, F.f, 2.75, 12.0, 1.6, 1.9, 1.4, C.white, -1.0);
    poly(t, F.f, 2.75, 13.9, [[-0.9, 0], [0.9, 0], [0, 0.6]], 1.5, C.white, -1.05);
    faceWindow(t, F, 2.75, 12.2, 0.9, 1.2, 0.4);
    for (const s of [1.0, 5.0]) { slab(t, F.f, s, 12.0, 0.9, 1.4, 1.2, C.white, -1.2); faceWindow(t, F, s, 12.55, 0.5, 0.7, 0); }
  });

  // ---- Looiersgracht 2-4: the raised half-round cornice ----------------------------------------------------------------
  const ax24 = L24.L / 2, b24 = [ax24 - 1.35, ax24, ax24 + 1.35];
  const f24 = front('w02-151', L24, [[99, C.b318]], [
    {s: 1.25, w: 1.9, y: [0.4, 3.5], o: SHOP(2)},
    {s: 3.25, w: 0.95, y: [0.4, 3.3], o: DOOR(2.5)},
    ...cells(b24, 0.95, [[5.2, 6.7], [7.6, 9.1], [9.9, 11.2]], SASH(2, 2)),
  ], (t, F) => {
    for (const [sx, w] of [[0.13, 0.2], [2.48, 0.4], [4.07, 0.55]]) slab(t, F.f, sx, 0, w, 3.5, 0.19, C.white, 0);
    longBand(t, F, 0, L24.L, 3.5, 3.85, 0.12, C.white);
    longBand(t, F, 0, L24.L, 11.55, 11.95, 0.12, C.white);
    longBand(t, F, 0, L24.L, 11.95, 12.3, 0.35, C.white);
    for (const s of [0.3, L24.L - 0.3]) slab(t, F.f, s, 11.35, 0.25, 0.6, 0.25, C.white, 0);
    const arc: [number, number][] = [[-1.15, 0], [1.15, 0]];
    for (let k = 0; k <= 12; k++) arc.push([1.15 * Math.cos(k * Math.PI / 12), 1.0 * Math.sin(k * Math.PI / 12)]);
    poly(t, F.f, ax24, 12.3, arc.slice(2), 0.45, C.white, -0.25);
    faceWindow(t, F, ax24, 12.5, 0.45, 0.35, 0.2);
  });

  // ---- Looiersgracht 10: the triglyph frieze ------------------------------------------------------------------------------
  const ax10 = L10.L / 2, b10 = [ax10 - 1.65, ax10, ax10 + 1.65];
  const f10 = front('w02-151', L10, [[99, C.b318]], [
    {s: 1.6, w: 2.5, y: [0.4, 3.4], o: SHOP(3)},
    {s: 4.3, w: 0.95, y: [0.4, 3.3], o: DOOR(2.5)},
    ...cells(b10, 1.05, [[4.0, 5.4], [6.3, 7.6], [8.4, 9.8]], SASH(2, 2)),
  ], (t, F) => {
    // the white shop front
    for (const [sx, w] of [[0.17, 0.24], [3.35, 0.8], [5.25, 0.8]]) slab(t, F.f, sx, 0, w, 3.4, 0.19, C.white, 0);
    longBand(t, F, 0, L10.L, 3.4, 3.8, 0.12, C.white);
    longBand(t, F, 0, L10.L, 11.3, 12.05, 0.06, C.white);
    for (let s = 0.35; s < L10.L - 0.2; s += 0.85) slab(t, F.f, s, 11.4, 0.28, 0.55, 0.05, C.white, 0.06);
    for (const s of b10) slab(t, F.f, s, 11.45, 0.55, 0.3, 0.05, C.dark, 0.06);
    longBand(t, F, 0, L10.L, 12.05, 12.4, 0.38, C.white);
  });

  const pandCol: Col[] = [C.b318, C.bBell, C.bBell, C.bBell, C.plaster, C.b332, C.b318, C.b318];
  const near = (x: number, z: number) => {
    let best = 0, bd = Infinity;
    rings.forEach((r, i) => r.forEach((p, k) => {
      const q = r[(k + 1) % r.length], dx = q[0] - p[0], dz = q[1] - p[1], L2 = dx * dx + dz * dz || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / L2)), d = Math.hypot(x - p[0] - t * dx, z - p[1] - t * dz);
      if (d < bd) { bd = d; best = i; }
    }));
    return best;
  };
  const fronts = [f318, f320, f322, f324, f328, f332e, f332s, f24, f10];
  const lines = [L318, L320, L322, L324, L328, L332e, L332s, L24, L10];
  const exposed = (w: {n: P2; cx: number; cz: number}) => lines.some(F => w.n[0] * F.N[0] + w.n[1] * F.N[1] > 0.95 && Math.abs((w.cx - F.A[0]) * F.N[0] + (w.cz - F.A[1]) * F.N[1]) < 0.6);
  // houseShells splits a front wall at its neighbours' roof corners: an opening across such a split is cut on both pieces
  for (const F of fronts) for (const seg of F.segs) seg.wins = seg.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.b318,
    roof: C.slate,
    ledge: C.white,
    setbackAbove: 99,
    setbackColour: C.b318,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    // 332's red tiles (its hipped roof), slate elsewhere
    roofFor: s => { const r = s.rings[0], n = r.length; const cx = r.reduce((a, p) => a + p[0], 0) / n, cz = r.reduce((a, p) => a + p[2], 0) / n; return near(cx, cz) === 5 ? C.tile : C.slate; },
    wallFor: w => pandCol[near(w.cx, w.cz)],
    plain: w => partyWall(w) || !exposed(w) || w.len < 1.2,
  });
}
