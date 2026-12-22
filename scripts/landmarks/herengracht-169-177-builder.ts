import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {buildHandBlock, longBand, retailBay, type Win} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {gableSeat, scrollNeckGable} from './canal-gables';
import {stoop} from './canal-front-kit';
import type {BellCrestSpec} from './shell-gable-fit';
import {bell, cells, cornice, faceWindow, front, gableEndsOn, line, nearestRing, onFront, pair, proud, puiFront, stripesBetween, windowKinds, type Line} from './canal-monument-row-kit';
import source from './herengracht-169-177-footprints.json';

/**
 * Herengracht 169-177 and Oude Leliestraat 11 (monument ensemble 25, pass 2, lane mon-herengracht-pass2-20261212): seven
 * BAG panden on both corners of Oude Leliestraat at the Herengracht. Rijksmonumenten 1566 (171), 1567 (173), 1568 (175) and
 * 1570 (177); 169, 169A and Oude Leliestraat 11 are not on the register but stand in the row. Fronts from rectified
 * panoramas:
 *  - the canal row 169A-177 from the far quay, TMX7316010203-001979_pano_0001_000467 (25 January 2021, 22 m, leaf-off): each
 *    house's own s from its party walls in the crop, scaled to its BAG width; heights are the crop labels less 0.15 m (the
 *    pavement at 0.15); detail and bay spacing checked on the street-level crops TMX7316010203-001054 (2020-01-08, 6 m) and
 *    recording 2023-02-13 (6 m);
 *  - 169 from the far quay, TMX7316010203-001975_pano_0000_000424 (22 January 2021, 21 m); its Oude Leliestraat side from
 *    b_20250120_0926_Track11_Sphere_00012 (January 2025, 4.6 m);
 *  - Oude Leliestraat 11 and 169A's street side from TMX7316010203-001054_pano_0000_006225 (January 2019, 4.3 m) and
 *    TMX7316010203-000716_pano_0000_001116 (May 2018, 4.6 m); street-level crops stand 6-15 % large, so s is scaled to BAG.
 * The houses:
 *  - 169 (pand 1620, a 19th-century front): painted near-black, the white pui with its shop and door, two bays on two
 *    floors, the white cornice, the mansard with its bell-topped dormer; on the street side two bays and the shop windows;
 *  - 169A (1905, Herengracht 169A and Oude Leliestraat 13-15): dark grey brick, the white stone ground floor and arched shop
 *    windows, the oriel over two floors on the canal, the street side in three sections (the low east one under a white
 *    cornice, the gabled middle, the tall west one with its arched top windows);
 *  - 171 (rm 1566: "pand met halsgevel (XVIIIa)"): three bays, the door case with its oval fanlight, the neck between big
 *    white claws, the segmental crown;
 *  - 173 (rm 1567: "gevel ... onder rechte lijst (eerste helft negentiende eeuw)"): three bays on five floors, the basement
 *    lights, the pale door case, the deep pale frieze and cornice;
 *  - 175 (rm 1568: "pilastergevel (midden XVII) met pui (XVIII) en rollagentop (XIX)"): the white pui band, three bays, the
 *    triple window under the bell, the bell with its rollagen (rollaagBand, new in this lane) and gable window;
 *  - 177 (rm 1570: "18e eeuwse, in de 19e eeuw gewijzigde en van een geknikte lijst voorziene gevel"): painted dark grey,
 *    three bays, the basement lights, the white frieze and the cornice kinked up over the middle;
 *  - Oude Leliestraat 11: red brick with stone bands, the shop, two bays under pedimented hoods, the bracketed cornice and
 *    the dormer.
 * Shops: 169's three shop windows and Oude Leliestraat 11's are open retail bays (live retail, 2D sweep 2026-12-17); 169A's
 * segmental-arched 1905 shop windows stay glazed (the arches are the front's architecture).
 * Roofs: houseShells from the 3DBAG ridges: saddles for the canal houses (171 and 175 across, behind neck and bell), flat-topped
 * mansards for 169, 169A and Oude Leliestraat 11.
 * Not drawn: the carving on the claws and crown of 171 and in the frieze of 173, the pilasters of 175 (not visible in the
 * photo), the lettering of the shops, the lantern, the oriel's own brackets (a plain block).
 */
const C = {
  h169: 'ochre',
  h169a: 'blue',
  h171: 'brick',
  h173: 'bronze',
  h175: 'red',
  h177: 'greyBrick',
  ol11: 'copper',
  white: 'stone',
  pale: 'white',
  hard: 'concrete',
  frame: 'frame',
  dark: 'dark',
  slate: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};
const {SASH, DOOR, SHOP} = windowKinds(C.frame, C.dark);
const FD = {frame: C.frame, dark: C.dark};

export function buildHerengracht169177(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[1]] : p)))}));
  const rings = raw0.nativeRings;
  // BAG panden: 0 169, 1 169A, 2 171, 3 173, 4 175, 5 177, 6 Oude Leliestraat 11
  const L169 = line([-0.854, -4.167], [-3.796, 0.88]);
  const L169s = line([-3.796, 0.88], [2.946, 3.763]);
  const L169A = line([-8.0, 7.72], [-10.194, 11.663]);
  const L169As = line([7.137, 13.033], [-6.308, 7.144]);
  const L171 = line([-10.194, 11.663], [-13.159, 16.901]);
  const L173 = line([-13.159, 16.901], [-15.828, 21.684]);
  const L175 = line([-15.828, 21.684], [-18.518, 26.573]);
  const L177 = line([-18.518, 26.573], [-21.175, 31.195]);
  const LOL11 = line([10.662, 14.594], [7.172, 13.073]);
  const gracht = {a: L171.A, n: L171.N};
  const jog = (F: Line) => ({a: F.A, n: F.N});

  // a gable stands on its house's cut-down front, 0.3 m past the party lines; the roof runs back from it
  const seat = {across: true, acrossOnFront: true, steps: [gableSeat([L171.A[0] - L171.U[0] * 0.3, L171.A[1] - L171.U[1] * 0.3], [L171.A[0] + L171.U[0] * (L171.L + 0.3), L171.A[1] + L171.U[1] * (L171.L + 0.3)], 13.45)]};
  const shells = houseShells(feet, raw0.surfacePand, rings, gracht, {
    0: {depth: 8, eaves: 11.5, ridge: 13.6, run: 1.5},
    1: {depth: 16, eaves: 15.5, ridge: 18.1, run: 2.0},
    6: {street: {a: LOL11.A, n: LOL11.N}, depth: 12, eaves: 12.47, ridge: 14.0, run: 2.0, rear: 10.0},
    2: {depth: 12.2, eaves: 13.5, ridge: 16.2, rear: 10.5, jog: jog(L171), ...seat},
    3: {depth: 12, eaves: 18.35, ridge: 18.8, rear: 12.0, jog: jog(L173)},
    4: {depth: 11, eaves: 14.3, ridge: 17.5, across: true, acrossOnFront: true, rear: 11.0},
    5: {depth: 11, eaves: 14.1, ridge: 16.0, rear: 11.0},
  });
  const partyWall = isParty(shells.party);
  const src: Src = {...raw0, surfacePand: shells.pands, surfaces: shells.surfaces};

  // ---- 169: near-black paint, the white pui, the cornice and the mansard dormer -----------------------------------------------
  const b169 = [1.7, 4.15];
  const f169 = front('w01-300', L169, [[3.9, C.white], [99, C.h169]], [
    {s: 0.9, w: 0.8, y: [0.2, 3.1], o: DOOR(2.5)},
    retailBay(3.05, 2.4, [0.5, 3.5]),
    ...cells(b169, 1.2, [pair(4.25, 6.6), pair(7.9, 9.9)], SASH(2, 3)),
  ], (t, F) => {
    puiFront(t, F, [[0.15, 0.3], [1.55, 0.3], [5.65, 0.3]], 3.6, C.white, 0.3);
    cornice(t, F, 10.75, 11.25, 0.3, 0.4, C.white);
    // the bell-topped dormer on the mansard
    slab(t, F.f, 2.95, 11.55, 1.5, 1.5, 1.2, C.white, -1.15);
    poly(t, F.f, 2.95, 13.05, [[-0.8, 0], [0.8, 0], [0.55, 0.3], [0.2, 0.5], [-0.2, 0.5], [-0.55, 0.3]], 1.25, C.white, -1.2);
    faceWindow(t, F, 2.95, 11.75, 0.9, 1.0, 0.07, FD);
  });
  const f169s = front('w01-300', L169s, [[3.9, C.white], [99, C.h169]], [
    retailBay(2.65, 2.2, [0.4, 3.5]),
    retailBay(5.65, 2.0, [0.4, 3.5]),
    ...cells([4.0, 5.85], 1.2, [pair(4.25, 6.6), pair(7.9, 9.9)], SASH(2, 3), 0.15),
  ], (t, F) => {
    puiFront(t, F, [[0.15, 0.3], [1.3, 0.35], [4.15, 0.4], [7.1, 0.35]], 3.6, C.white, 0.3);
    cornice(t, F, 10.75, 11.25, 0.3, 0.4, C.white);
  });

  // ---- 169A: the 1905 corner, its stone ground floor and oriel --------------------------------------------------------------
  const f169A = front('w01-300', L169A, [[4.2, C.white], [99, C.h169a]], [
    {s: 1.35, w: 2.1, y: [0.6, 3.8], o: SHOP(3, [2.6]), head: {spring: 3.2, segmental: true}},
    {s: 3.6, w: 0.9, y: [0.3, 3.0], o: DOOR(2.4)},
    ...cells([3.6], 0.8, [pair(5.4, 7.6), pair(8.6, 10.6)], SASH(1, 3)),
    {s: 1.35, w: 1.6, y: [12.6, 14.6], o: SASH(2, 3)},
    {s: 1.35, w: 1.1, y: [15.9, 17.3], o: SASH(2, 2)},
  ], (t, F) => {
    // the oriel over the first and second floors: a box on a stone corbel, its lights on the face
    slab(t, F.f, 1.35, 5.0, 2.5, 0.45, 0.7, C.white, 0);
    slab(t, F.f, 1.35, 5.45, 2.4, 6.6, 0.6, C.h169a, 0);
    slab(t, F.f, 1.35, 12.05, 2.6, 0.25, 0.75, C.white, 0);
    for (const y0 of [5.75, 9.05]) faceWindow(t, F, 1.35, y0, 2.0, 2.55, 0.6, FD);
    longBand(t, F, 0, F.len, 4.2, 4.5, 0.12, C.white);
  });
  const shop = (s: number, w: number): Win => ({s, w, y: [0.5, 3.3], o: SHOP(2), head: {spring: 2.9, segmental: true}});
  const f169As = front('w01-300', L169As, [[3.9, C.white], [99, C.h169a]], [
    shop(1.75, 2.5), shop(5.35, 2.7), {s: 7.5, w: 0.8, y: [0.2, 3.0], o: DOOR(2.4)}, shop(10.7, 3.0), shop(13.75, 1.9),
    // the low east section
    ...cells([0.95, 3.0], 1.2, [pair(4.85, 7.95), pair(8.6, 11.4)], SASH(2, 3), 0.2),
    // the gabled middle section
    ...cells([5.35, 7.25], 1.3, [pair(4.85, 7.95), pair(8.6, 11.4)], SASH(2, 3), 0.2),
    {s: 7.25, w: 1.2, y: [12.65, 14.3], o: SASH(2, 2)},
    // the tall west section: the wide middle lights, the arched top light, the narrow light by the corner
    {s: 10.85, w: 2.4, y: [4.85, 7.95], o: SASH(3, 3)},
    {s: 10.85, w: 2.4, y: [8.8, 11.6], o: SASH(3, 3)},
    {s: 10.85, w: 2.0, y: [12.65, 15.0], o: SASH(3, 3), head: {spring: 14.3, segmental: true}},
    {s: 13.55, w: 1.3, y: [4.85, 7.95], o: SASH(2, 3), head: {spring: 7.7, segmental: true}},
  ], (t, F) => {
    longBand(t, F, 0, F.len, 3.9, 4.25, 0.14, C.white);
    // the east section's white cornice and eaves
    cornice(t, F, 12.3, 12.75, 0.3, 0.55, C.white, 0, 3.95);
    // the arched white hoods of the west section's top light and dormer
    slab(t, F.f, 10.85, 15.05, 2.5, 0.25, 0.2, C.white, 0);
  });

  // ---- 171: the neck between white claws ------------------------------------------------------------------------------------
  const b171 = [1.25, 3.09, 4.94];
  // the dark-painted plinth holds two souterrain windows and the cellar door under the landing; the flight descends north
  // along the front, black rails (recording_2025-06-16_03-46-32_00764, June 2025)
  const f171 = front('w01-300', L171, [[1.85, C.hard], [99, C.h171]], [
    ...cells(b171.slice(0, 2), 1.15, [[0.3, 1.5]], SASH(3, 2)),
    {s: 4.94, w: 0.75, y: [0.05, 1.3], o: DOOR()},
    ...cells(b171.slice(0, 2), 1.25, [pair(2.25, 5.05)], SASH(2, 3)),
    {s: 4.94, w: 0.95, y: [1.95, 3.95], o: DOOR()},
    {s: 4.94, w: 0.95, y: [4.05, 4.95], o: SASH(1, 1)},
    ...cells(b171, 1.25, [pair(5.8, 8.0), pair(8.6, 10.5), pair(11.2, 12.85)], SASH(2, 3)),
  ], (t, F) => {
    // the door case and the stoop
    for (const s of [4.3, 5.58]) slab(t, F.f, s, 1.85, 0.28, 5.35 - 1.85, 0.14, C.white, 0);
    slab(t, F.f, 4.94, 5.0, 1.6, 0.4, 0.2, C.white, 0);
    stoop(t, F.f, {t0: 4.09, t1: Math.min(L171.L - 0.05, 5.79), top: 1.85, depth: 1.3, flights: [{t: 4.09, dir: -1, n: 6}], stone: C.hard, rail: C.slate});
    scrollNeckGable(t, F.f, {x0: 0.02, x1: L171.L - 0.02, axis: 3.12, neckHalf: 1.2, shoulderY: 13.5, clawTopY: 16.0, corniceY: 16.65, corniceH: 0.34, corniceHalf: 1.42, apexY: 17.7, crown: 'segment', thick: 0.45},
        {flush: true, brick: C.h171, stone: C.white, frame: C.frame, footY: 13.45, scroll: 0.42, wingTop: 0.28, crownHalf: 0.95, shell: true, ledge: true, lights: [{s: 3.12, w: 1.05, y: [13.62, 14.95], cols: 3, rows: 3, sill: C.white}]});
  });

  // ---- 173: five floors under the deep pale cornice -----------------------------------------------------------------------
  const b173 = [1.08, 2.7, 4.3];
  // the painted plinth with its basement lights and the white-framed cellar door under the landing; the flight descends north
  // (recording_2025-06-16_03-46-32_00762, June 2025)
  const f173 = front('w01-300', L173, [[1.45, C.hard], [99, C.h173]], [
    {s: 4.29, w: 0.75, y: [0.05, 1.2], o: DOOR()},
    ...cells(b173.slice(0, 2), 1.05, [pair(0.3, 1.25)], SASH(2, 1)),
    ...cells(b173.slice(0, 2), 1.05, [pair(2.27, 4.34)], SASH(2, 3)),
    {s: 4.29, w: 1.15, y: [1.57, 3.72], o: DOOR()},
    {s: 4.29, w: 1.15, y: [3.82, 4.5], o: SASH(2, 1)},
    ...cells(b173, 1.05, [pair(5.22, 7.43), pair(8.35, 10.6), pair(11.6, 13.2), pair(14.15, 15.7)], SASH(2, 3)),
  ], (t, F) => {
    for (const s of [3.55, 5.03]) slab(t, F.f, s, 1.45, 0.3, 4.85 - 1.45, 0.14, C.pale, 0);
    slab(t, F.f, 4.29, 4.6, 1.9, 0.3, 0.22, C.pale, 0);
    stoop(t, F.f, {t0: 3.42, t1: Math.min(L173.L - 0.05, 5.16), top: 1.45, depth: 1.25, flights: [{t: 3.42, dir: -1, n: 5}], stone: C.hard, rail: C.slate});
    cornice(t, F, 16.3, 17.85, 0.5, 0.45, C.pale);
  });

  // ---- 175: the white pui band, the bell with its rollagen ----------------------------------------------------------------
  const b175 = [1.02, 2.77, 4.54];
  const g175: BellCrestSpec = {axis: 2.85, half: 2.69, neckHalf: 1.1, footY: 14.3, shoulderY: 16.9, neckTopY: 17.1, headRise: 1.06};
  const f175 = front('w01-300', L175, [[5.4, C.h175], [5.95, C.white], [99, C.h175]], [
    ...cells(b175.slice(0, 2), 1.2, [pair(2.15, 5.3)], SASH(2, 4)),
    {s: 4.54, w: 1.15, y: [1.3, 3.85], o: DOOR()},
    {s: 4.54, w: 1.15, y: [3.95, 5.3], o: SASH(2, 2)},
    ...cells(b175, 1.3, [pair(6.45, 8.8), pair(9.4, 11.3)], SASH(2, 3)),
    {s: 2.85, w: 3.05, y: [12.2, 13.75], o: SASH(3, 2)},
  ], (t, F) => {
    bell(t, F, g175, C.h175, {rollaag: {width: 0.13, colour: C.white}});
    faceWindow(t, F, 2.83, 14.95, 0.95, 1.15, 0.05, FD);
    // the stoop's flight descends north along the front, rails (recording_2025-06-16_03-46-32_00760, June 2025)
    stoop(t, F.f, {t0: 3.72, t1: Math.min(L175.L - 0.05, 5.36), top: 1.3, depth: 1.2, flights: [{t: 3.72, dir: -1, n: 4}], stone: C.hard, rail: C.slate});
  });

  // ---- 177: dark grey paint, the kinked cornice -------------------------------------------------------------------------------
  const b177 = [1.01, 2.67, 4.32];
  // a hardstone plinth (1.15 m) under the paint, the basement lights in it; the stoop's flight descends north along the front
  // with dark rails (recording_2025-06-16_03-46-32_00760, June 2025)
  const f177 = front('w01-300', L177, [[1.15, C.hard], [99, C.h177]], [
    ...cells(b177.slice(0, 2), 1.0, [pair(0.25, 1.15)], SASH(2, 1)),
    ...cells(b177.slice(0, 2), 1.13, [pair(1.67, 4.72)], SASH(2, 4)),
    {s: 4.32, w: 1.0, y: [1.2, 3.45], o: DOOR()},
    {s: 4.32, w: 1.0, y: [3.55, 4.72], o: SASH(1, 2)},
    ...cells(b177, 1.13, [pair(5.7, 8.16), pair(8.97, 10.93), pair(11.5, 13.1)], SASH(2, 3)),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 13.4, 13.9, 0.04, C.white);
    const m = F.len / 2;
    poly(t, F.f, 0, 0, [[0, 13.9], [F.len, 13.9], [F.len, 14.12], [m + 1.0, 14.12], [m + 0.5, 14.35], [m, 14.42], [m - 0.5, 14.35], [m - 1.0, 14.12], [0, 14.12]], 0.4, C.white, 0);
    stoop(t, F.f, {t0: 3.55, t1: Math.min(L177.L - 0.05, 5.09), top: 1.2, depth: 1.15, flights: [{t: 3.55, dir: -1, n: 4}], stone: C.hard, rail: C.slate});
  });

  // ---- Oude Leliestraat 11: brick and stone bands, the pedimented hoods, the dormer ------------------------------------------
  const wOL: Win[] = [
    retailBay(1.9, 3.3, [0.25, 3.7]),
    ...cells([1.35, 2.84], 0.98, [pair(4.5, 6.6), pair(8.0, 10.0)], SASH(2, 3)),
  ];
  const fOL11 = front('w01-300', LOL11, [[3.9, C.hard], [99, C.ol11]], wOL, (t, F) => {
    longBand(t, F, 0, F.len, 3.9, 4.2, 0.16, C.white);
    stripesBetween(t, F, [[5.4, 5.55], [8.8, 8.95]], wOL, C.white);
    for (const [s, y] of [[1.35, 6.6], [2.84, 6.6], [1.35, 10.0], [2.84, 10.0]] as [number, number][]) {
      slab(t, F.f, s, y, 1.25, 0.15, 0.15, C.white, 0);
      poly(t, F.f, s, y + 0.15, [[-0.62, 0], [0.62, 0], [0, 0.45]], 0.15, C.white, 0);
    }
    cornice(t, F, 11.47, 12.1, 0.37, 0.45, C.white);
    slab(t, F.f, 1.93, 12.47, 1.9, 1.3, 1.0, C.ol11, -0.95);
    poly(t, F.f, 1.93, 13.77, [[-1.0, 0], [1.0, 0], [0, 0.55]], 1.05, C.white, -1.0);
    faceWindow(t, F, 1.93, 12.65, 1.1, 0.95, 0.07, FD);
  });

  const pandCol: Col[] = [C.h169, C.h169a, C.h171, C.h173, C.h175, C.h177, C.ol11];
  const fronts = [f169, f169s, f169A, f169As, f171, f173, f175, f177, fOL11];
  const lines: Line[] = [L169, L169s, L169A, L169As, L171, L173, L175, L177, LOL11];
  const exposed = onFront(lines);
  for (const F of fronts) for (const seg of F.segs) seg.wins = seg.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.h171,
    roof: C.slate,
    ledge: C.white,
    setbackAbove: 99,
    setbackColour: C.h171,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => pandCol[nearestRing(rings, w.cx, w.cz)],
    shellWallFor: gableEndsOn(lines, C.slate),
    plain: w => partyWall(w) || !exposed(w) || w.len < 1.2,
  });
}
