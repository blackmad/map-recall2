import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {cartouche, oculus} from './canal-front-kit';
import {gableSeat, scrollNeckGable} from './canal-gables';
import {cells, cornice, faceWindow, front, gableEndsOn, line, nearestRing, onFront, pair, proud, windowKinds, type Line} from './canal-monument-row-kit';
import source from './bergstraat-5-11-footprints.json';

/**
 * Bergstraat 5 and 11 (lane mon-bergstraat-20261212): two rijksmonumenten on the odd side of Bergstraat, the lane between
 * Singel and Herengracht. No city panorama shows either front: Bergstraat is not driven, the corner captures on both canals
 * look along the street at 70-100 degrees, and every capture within 45 m that faces the fronts stands behind the even side.
 * Both fronts are drawn from Stadsarchief Amsterdam Beeldbank photographs (searched through the Memorix API of the public
 * viewer), scaled to the BAG front widths and the 3DBAG heights:
 *  - layout and detail from the Bureau Monumentenzorg negatives by C.P. Schaap, 1961, BMAB00020000130_005 (Bergstraat 1-11,
 *    https://archief.amsterdam/beeldbank/detail/dff21606-ff9e-d8ec-8904-83de0aba98e8) for 5 and BMAB00020000130_001
 *    (Bergstraat 7-11, https://archief.amsterdam/beeldbank/detail/77730e74-b672-debc-3b0f-a458bf7d33da) for 11, the most
 *    frontal views on file;
 *  - the current state (paint, doors, the ornaments still in place) from Martin Alberts' photographs of 30 September 2009,
 *    010122058781 (https://archief.amsterdam/beeldbank/detail/fb88128d-d7b0-a7e4-8753-d691524f30c7, 5-11 from the Singel
 *    end), 010122058780 (670d3127-e424-3a76-1a1c-83bf2db65aaa) and 010122058784 (b3b29786-43c3-5bdd-c6bb-aceb33cb65ad), the
 *    newest on file; both fronts were painted dark grey by then, 5 with red doors in its white pui.
 * Rights holder of all four: Stadsarchief Amsterdam (no use conditions listed); used for measurement only, not committed.
 * The houses:
 *  - 5 (rm 396: "pand met halsgevel (eerste kwart achttiende eeuw) van het type-met-doorboorde-bloem, met cartouche in de
 *    afdekking en oeil-de-boeuf om de hijsbalk"): the white pui with the red glazed double doors, two bays on two floors,
 *    three lights under the shoulder, the brick neck with one light between white sandstone claws, each with its pierced
 *    flower (neckGable `flower`, new in this lane), the hoist beam through its oeil-de-boeuf, the segmental crown with the
 *    cartouche in it;
 *  - 11 (rm 397: "huis onder dwars dak (XVII). Gevel (XVII, verbouwd XVIII) onder rechte lijst. Op het dak een vierkante
 *    schoorsteen"): the stoop at the right end (BAG's outline takes it in, 1.1 m before the front), the basement lights, the
 *    wide bel-etage window and the door with its fanlight, two bays on two floors, the white cornice, the dormer with its
 *    hoist beam on the transverse roof, the square chimney.
 * Roofs: houseShells from the 3DBAG heights: 5 a saddle running back from the street behind the neck (3DBAG's eaves 10.3-10.6,
 * ridge 14.1) over 11.1 m (short of the jog in its outline at 11.2 m), its long low rear wing to Herengracht 155 at 4.5 m; 11 the transverse saddle (front eaves 10.84,
 * ridge 13.85, back eaves 7.94).
 * Not drawn: the carving of the claws beyond the flowers, the cartouche's arms, the door hardware and stoop railing pattern.
 */
const C = {
  h5: 'greyBrick',
  h11: 'blue',
  claw: 'stone',
  white: 'stone',
  red: 'red',
  hard: 'concrete',
  frame: 'frame',
  dark: 'dark',
  slate: 'slate',
  chimney: 'copper',
  rail: 'bronze',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};
const {SASH, DOOR, SHOP} = windowKinds(C.frame, C.dark);
const FD = {frame: C.frame, dark: C.dark};

export function buildBergstraat511(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[1]] : p)))}));
  const rings = raw0.nativeRings;
  // BAG panden: 0 Bergstraat 5, 1 Bergstraat 11; each front from its south-east (Singel) end, the viewer's left
  const L5 = line([16.998, -18.242], [13.199, -20.702]);
  const L11 = line([5.818, -25.778], [2.159, -28.313]);
  const shells = houseShells(feet, raw0.surfacePand, rings, {a: L5.A, n: L5.N}, {
    0: {depth: 11.1, eaves: 10.6, ridge: 13.4, across: true, acrossOnFront: true, rear: 4.5, steps: [gableSeat([L5.A[0] - L5.U[0] * 0.3, L5.A[1] - L5.U[1] * 0.3], [L5.A[0] + L5.U[0] * (L5.L + 0.3), L5.A[1] + L5.U[1] * (L5.L + 0.3)], 10.6)]},
    1: {street: {a: L11.A, n: L11.N}, depth: 5.9, eaves: 10.84, ridge: 13.85, backEaves: 7.94, jog: {a: L11.A, n: L11.N}},
  });
  const partyWall = isParty(shells.party);
  const src: Src = {...raw0, surfacePand: shells.pands, surfaces: shells.surfaces};

  // ---- 5: the white pui with red doors, the neck between white claws with pierced flowers -----------------------------------
  const b5 = [1.22, 3.37];
  const w5: Win[] = [
    {s: 1.7, w: 2.5, y: [0.05, 2.95], o: SHOP(2, [1.05, 2.0], C.red)},
    {s: 1.7, w: 2.5, y: [3.05, 3.4], o: SASH(4, 1)},
    {s: 3.75, w: 0.85, y: [0.05, 2.95], o: DOOR()},
    ...cells(b5, 1.15, [pair(4.35, 6.45), pair(7.0, 8.85)], SASH(2, 3)),
    ...cells([0.85, 2.27, 3.69], 0.7, [pair(9.25, 10.3)], SASH(1, 2)),
  ];
  const f5 = front('w02-33', L5, [[99, C.h5]], w5, (t, F) => {
    // the white pui: its cornice, the piers round the doors
    longBand(t, F, 0, F.len, 3.5, 3.85, 0.25, C.white);
    for (const [s, w] of [[0.2, 0.4], [3.17, 0.3], [4.38, 0.3]] as [number, number][]) slab(t, F.f, s, 0, w, 3.5, 0.12, C.white, 0);
    // the neck gable: brick neck, white sandstone claws with their pierced flowers, the segmental crown
    const P = proud(F.f);
    scrollNeckGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: 2.27, neckHalf: 1.0, shoulderY: 10.75, clawTopY: 12.4, corniceY: 12.75, corniceH: 0.22, corniceHalf: 1.2, apexY: 14.0, crown: 'segment', thick: 0.45},
      {flush: true, brick: C.h5, stone: C.claw, frame: C.frame, footY: 10.6, scroll: 0.36, wingTop: 0.2, crownHalf: 1.05, ledge: true, tympanum: C.claw, lights: [{s: 2.27, w: 0.85, y: [10.85, 11.8], cols: 2, rows: 2, sill: C.claw}]});
    // the oeil-de-boeuf round the hoist beam, the cartouche in the crown
    oculus(t, P, 2.27, 12.32, 0.24, {ring: C.claw, frame: C.claw, glass: C.dark, spokes: 0, out: 0});
    drawHoistBeam(t, F, 2.27, 12.22, {c: C.dark, reach: 0.85, out: 0.05, hood: {pitch: 35, half: 0.24}, hook: {}});
    cartouche(t, P, 2.27, 13.45, 0.62, 0.5, C.claw, 0.15);
  });

  // ---- 11: the stoop, the bel-etage, the white cornice, the dormer on the transverse roof ----------------------------------
  const b11 = [1.1, 3.35];
  const w11: Win[] = [
    {s: 1.25, w: 1.55, y: [0.1, 1.05], o: SASH(4, 2)},
    {s: 1.3, w: 1.85, y: [1.55, 4.2], o: SASH(2, 4)},
    {s: 3.72, w: 0.85, y: [1.3, 3.75], o: DOOR()},
    {s: 3.72, w: 0.85, y: [3.85, 4.25], o: SASH(1, 1)},
    ...cells(b11, 1.15, [pair(4.8, 7.0), pair(7.7, 9.45)], SASH(2, 3)),
  ];
  const f11 = front('w01-34', L11, [[99, C.h11]], w11, (t, F) => {
    cornice(t, F, 10.1, 10.45, 0.39, 0.45, C.white);
    // the stoop at the right end, in BAG's outline: a landing at the door and four steps down to the street
    slab(t, F.f, 3.72, 0, 1.45, 1.25, 0.5, C.hard, 0);
    for (let k = 1; k <= 4; k++) slab(t, F.f, 3.72, 0, 1.45 - k * 0.02, 1.25 - k * 0.25, 0.5 + k * 0.15, C.hard, 0);
    for (const s of [3.02, 4.42]) slab(t, F.f, s, 1.25, 0.04, 0.9, 1.1, C.rail, 0);
    // the dormer 0.4 m behind the cornice on the front slope, its hoist beam, the square chimney at the ridge
    slab(t, F.f, 1.1, 11.0, 1.25, 1.45, 1.2, C.white, -1.6);
    poly(t, F.f, 1.1, 12.45, [[-0.72, 0], [0.72, 0], [0, 0.45]], 1.3, C.slate, -1.65);
    faceWindow(t, F, 1.1, 11.15, 0.8, 0.8, -0.4, FD);
    drawHoistBeam(t, F, 1.1, 12.0, {c: C.rail, reach: 0.6, out: -0.4, hood: {pitch: 35, half: 0.2}});
    slab(t, F.f, 0.55, 12.6, 0.6, 1.9, 0.6, C.chimney, -3.25);
  });

  const pandCol: Col[] = [C.h5, C.h11];
  const fronts = [f5, f11];
  const lines: Line[] = [L5, L11];
  const exposed = onFront(lines);
  for (const F of fronts) for (const seg of F.segs) seg.wins = seg.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.h5,
    roof: C.slate,
    ledge: C.white,
    setbackAbove: 99,
    setbackColour: C.h5,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => pandCol[nearestRing(rings, w.cx, w.cz)],
    shellWallFor: gableEndsOn(lines, C.slate),
    plain: w => partyWall(w) || !exposed(w) || w.len < 1.2,
  });
}
