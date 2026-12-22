import type {BuildingTools} from './cultural-builders';
import {disc, poly, ringSlab, slab} from './nearbar-kit';
import {fabricAwning, type Col} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {gableSeat, scrollNeckGable} from './canal-gables';
import {stoop, stoopFront} from './canal-front-kit';
import type {BellCrestSpec} from './shell-gable-fit';
import {bell, cells, cornice, dormer, faceWindow, footScroll, front, gableEndsOn, line, nearestRing, onFront, pair, proud, puiFront, windowKinds, type Line} from './canal-monument-row-kit';
import source from './singel-162-182-footprints.json';

/**
 * Singel 162-182 (monument ensemble 25, pass 2, lane mon-herengracht-pass2-20261212): ten BAG panden, the Singel row between
 * Oude Leliestraat and Bergstraat, fronts to the south-east. Rijksmonumenten 5309 (162), 5310 (164), 5311 (166), 5312 (168),
 * 5313 and 5316 (170-172), 5314 (174), 5315 (176), 5317 (178) and 5318 (182); 180 (1905) stands in the row. Fronts from the far
 * quay, rectified on two straight lines:
 *  - 172-162 from TMX7316010203-002976_pano_0004_000562 (20 February 2023, 46 m, leaf-off): heights the crop labels less
 *    0.45 m (the pavement), each house's own s from its party walls in the crop;
 *  - 182-176 from TMX7316010203-001050_pano_0000_000261 (11 January 2019, 38 m): heights the labels less 0.4 m; 174, behind a
 *    tree there, from the street-level TMX7316010203-001054 run of 8 January 2020 (5.6 m, scaled to its BAG width, the
 *    heights from the pavement scaled the same); 182's Oude Leliestraat side from TMX7316010203-001050_pano_0000_000054.
 * North to south:
 *  - 162 (rm 5309: "gevel (achttiende eeuw) onder later versoberde klokvormige top; versierde stoep ... en empire
 *    deurpartij"): three bays, the tall ground floor, the oval oculi either side of the top window, the plain bell with its
 *    rollagen (rollaagBand) and the hoist beam under its crown (drawHoistBeam; both new in this lane), the stoop;
 *  - 164 (rm 5310: "gevel onder gesneden rechte lijst (laatste kwart achttiende eeuw)"): the white pui, two bays, the white
 *    frieze and cornice, the hipped roof;
 *  - 166 (rm 5311: "geveltje onder rechte lijst met consoles (XVIIId)"): 1.9 m wide, one bay, the door with its fanlight, the
 *    white cornice on its consoles;
 *  - 168 (rm 5312: "gevel onder rechte lijst (eerste helft negentiende eeuw)"): three bays on five low floors, the white
 *    frieze, the hipped roof;
 *  - 170-172 (rm 5313, 5316: "vierraamsgevel (XVIIIb) onder rechte lijst met triglyfen en met deur- en vensteromlijsting in de
 *    ingangsrisaliet"): four bays, the pale door case and window surround of the entrance bay, the triglyph frieze with its
 *    attic lights, the brick parapet over it;
 *  - 174 (rm 5314: "gevel onder gesneden verhoogde lijst (plm 1725)"): three bays, the basement lights, the cornice and the
 *    raised attic with its consoles and arched middle;
 *  - 176 (rm 5315: "gevel onder gesneden rechte lijst met consoles en fronton"): near-black brick, three bays, the door with
 *    its lattice fanlight, the white frieze, cornice and pediment;
 *  - 178 (rm 5317: "klokgevel (XVIIIc)"): three bays, the bell with its window across the foot, the vases at its feet;
 *  - 180 (1905): the tan brick tower bay with its arched lights and round window, the balconied right bay, the dormer, the
 *    dark shop front;
 *  - 182 (rm 5318: "hoekhuis (XVII) met halsgevel (XVIII a/b)"): the shop with its blue awning, three bays, the neck between
 *    white claws, the segmental crown; on Oude Leliestraat the shop windows and the side window.
 * Roofs: houseShells from the 3DBAG ridges for every house (162, 178 and 182 across, the rest flat-topped hips behind their
 * cornices); 180's tower is a block on its front rising above the eaves.
 * Not drawn: the carving in the friezes and crowns, the triglyphs (a plain pale frieze), the stoop of 162's ornament,
 * the balcony ironwork of 180 (plain bars), the shop lettering, 176's and 174's ground floors behind a parked van and a tree
 * (left plain: not seen).
 */
const C = {
  s162: 'brick',
  s164: 'bronze',
  s166: 'red',
  s168: 'greyBrick',
  s172: 'gold',
  s174: 'pink',
  s176: 'ochre',
  s178: 'copper',
  s180: 'green',
  s182: 'pink',
  awning: 'blue',
  white: 'stone',
  pale: 'stone',
  hard: 'concrete',
  frame: 'frame',
  dark: 'dark',
  slate: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};
const {SASH, DOOR, SHOP} = windowKinds(C.frame, C.dark);
const FD = {frame: C.frame, dark: C.dark};

export function buildSingel162182(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[1]] : p)))}));
  const rings = raw0.nativeRings;
  // BAG panden: 0 162, 1 164, 2 166, 3 168, 4 170-172, 5 174, 6 176, 7 178, 8 180, 9 182; each front from its south-west end
  const L162 = line([1.368, 4.393], [5.006, -0.825]);
  const L164 = line([-1.331, 8.278], [1.368, 4.393]);
  const L166 = line([-2.422, 9.859], [-1.331, 8.278]);
  const L168 = line([-5.295, 14.058], [-2.422, 9.859]);
  const L172 = line([-11.822, 23.583], [-5.295, 14.058]);
  const L174 = line([-14.882, 28.008], [-11.822, 23.583]);
  const L176 = line([-18.472, 33.109], [-15.462, 28.758]);
  const L178 = line([-21.803, 37.802], [-18.547, 33.193]);
  const L180 = line([-25.157, 42.577], [-21.83, 37.815]);
  const L182 = line([-27.902, 46.949], [-25.051, 42.649]);
  const L182s = line([-36.521, 43.968], [-29.161, 47.319]);
  const singel = {a: L172.A, n: L172.N};
  const jog = (F: Line) => ({a: F.A, n: F.N});

  // #182's gable stands on its cut-down front, 0.3 m past the party lines; the roof runs back from it
  const seat182 = {across: true, acrossOnFront: true, steps: [gableSeat([L182.A[0] - L182.U[0] * 0.3, L182.A[1] - L182.U[1] * 0.3], [L182.A[0] + L182.U[0] * (L182.L + 0.3), L182.A[1] + L182.U[1] * (L182.L + 0.3)], 10.55)]};
  const shells = houseShells(feet, raw0.surfacePand, rings, singel, {
    0: {depth: 14, eaves: 13.2, ridge: 17.6, across: true, acrossOnFront: true, rear: 11.0, jog: jog(L162)},
    1: {depth: 12, eaves: 12.72, ridge: 14.4, run: 2.0, rear: 10.0},
    2: {depth: 10, eaves: 10.1, ridge: 11.3, run: 1.5, rear: 9.0},
    3: {depth: 12, eaves: 14.12, ridge: 15.3, run: 2.0, rear: 11.0},
    4: {depth: 14, eaves: 16.3, ridge: 19.9, run: 2.0, rear: 12.0},
    5: {depth: 13, eaves: 15.6, ridge: 16.6, run: 2.0, rear: 12.0},
    6: {depth: 12, eaves: 12.85, ridge: 14.5, run: 2.0, rear: 10.0, jog: jog(L176)},
    7: {depth: 12, eaves: 12.6, ridge: 15.0, across: true, acrossOnFront: true, rear: 10.0},
    8: {depth: 12, eaves: 14.1, ridge: 17.0, run: 2.0, rear: 10.0},
    9: {depth: 9, eaves: 10.6, ridge: 12.9, rear: 8.5, ...seat182},
  });
  const partyWall = isParty(shells.party);
  const src: Src = {...raw0, surfacePand: shells.pands, surfaces: shells.surfaces};

  // ---- 162: the plain bell with its rollagen and hoist beam, the oculi --------------------------------------------------
  const b162 = [1.22, 3.24, 5.26];
  const g162: BellCrestSpec = {axis: 3.24, half: 3.08, neckHalf: 1.62, footY: 13.2, shoulderY: 16.0, neckTopY: 16.05, headRise: 1.62};
  const f162 = front('w01-125', L162, [[0.6, C.hard], [99, C.s162]], [
    {s: 1.22, w: 1.05, y: [0.7, 2.45], o: DOOR()},
    {s: 1.22, w: 1.3, y: [2.55, 4.48], o: SASH(2, 2)},
    ...cells(b162.slice(1), 1.35, [pair(0.7, 4.48)], SASH(2, 4)),
    ...cells(b162, 1.35, [pair(5.74, 7.97), pair(9.13, 11.11)], SASH(2, 3)),
    {s: 3.24, w: 1.4, y: [12.04, 13.79], o: SASH(2, 3), gable: true},
  ], (t, F) => {
    bell(t, F, g162, C.s162, {openings: [{s: 3.24, w: 1.4, y: [12.04, 13.79]}], rollaag: {width: 0.12, colour: C.pale}});
    faceWindow(t, F, 3.24, 14.37, 1.05, 1.3, 0.05, FD);
    drawHoistBeam(t, F, 3.24, 16.5, {c: C.dark, reach: 0.85, out: 0.05, hood: {pitch: 40, half: 0.28}, hoodC: C.pale});
    for (const s of [1.12, 5.12]) { ringSlab(t, F.f, s, 12.94, 0.3, 0.42, 0.08, C.white, 0); disc(t, F.f, s, 12.94, 0.31, 0.05, C.dark, 0); }
    // the stoop before the door
    slab(t, F.f, 1.22, 0, 1.6, 0.7, 1.2, C.hard, 0);
  });

  // ---- 164: the white pui, the frieze and cornice ---------------------------------------------------------------------------
  const f164 = front('w01-125', L164, [[3.7, C.white], [99, C.s164]], [
    {s: 1.27, w: 1.6, y: [0.15, 3.3], o: SHOP(2, [2.4])},
    {s: 3.4, w: 1.6, y: [0.15, 3.3], o: SHOP(2, [2.4])},
    ...cells([1.37, 3.4], 1.3, [pair(4.28, 6.51), pair(7.19, 9.04), pair(9.72, 11.23)], SASH(2, 3)),
  ], (t, F) => {
    puiFront(t, F, [[0.2, 0.3], [2.33, 0.35], [4.55, 0.3]], 3.3, C.white, 0.35);
    cornice(t, F, 11.65, 12.4, 0.32, 0.45, C.white);
  });

  // ---- 166: one bay under the cornice on consoles ---------------------------------------------------------------------------
  const f166 = front('w01-125', L166, [[99, C.s166]], [
    {s: 0.99, w: 1.0, y: [0.1, 2.1], o: DOOR()},
    {s: 0.99, w: 1.0, y: [2.2, 3.3], o: SASH(2, 1)},
    ...cells([0.99], 1.05, [pair(4.38, 6.32), pair(7.1, 8.75)], SASH(2, 3)),
  ], (t, F) => {
    for (const s of [0.2, 1.72]) slab(t, F.f, s, 9.13, 0.2, 0.55, 0.25, C.white, 0);
    cornice(t, F, 9.13, 9.75, 0.35, 0.4, C.white);
  });

  // ---- 168: five low floors, the white frieze ----------------------------------------------------------------------------------
  const b168 = [1.1, 2.6, 4.1];
  const f168 = front('w01-125', L168, [[99, C.s168]], [
    ...cells(b168.slice(0, 2), 1.05, [pair(0.5, 2.44)], SASH(2, 2)),
    {s: 4.1, w: 1.0, y: [0.15, 2.44], o: DOOR(1.85)},
    ...cells(b168, 1.05, [pair(3.12, 5.49), pair(6.03, 7.97), pair(8.65, 10.2), pair(11.07, 12.59)], SASH(2, 3)),
  ], (t, F) => cornice(t, F, 13.01, 13.8, 0.32, 0.4, C.white));

  // ---- 170-172: four bays, the entrance bay's door case and window surround, the triglyph frieze -------------------------
  const b172 = [1.6, 4.1, 6.55];
  const f172 = front('w01-125', L172, [[99, C.s172]], [
    ...cells(b172, 1.4, [pair(1.08, 4.75), pair(6.42, 9.62), pair(11.17, 13.79)], SASH(2, 3)),
    {s: 9.6, w: 1.25, y: [0.05, 2.83], o: DOOR()},
    {s: 9.6, w: 1.25, y: [3.02, 4.67], o: SASH(2, 2)},
    {s: 9.6, w: 1.4, y: [6.42, 9.62], o: SASH(2, 3)},
    {s: 9.6, w: 1.4, y: [11.17, 13.79], o: SASH(2, 3)},
    // the small lights in the frieze
    ...cells([4.1, 6.55, 9.6], 1.2, [pair(14.75, 15.2)], SASH(3, 1)),
  ], (t, F) => {
    // the door case: pilasters and entablature; the window surround over it
    for (const s of [8.15, 11.05]) slab(t, F.f, s, 0, 0.38, 5.55, 0.18, C.pale, 0);
    slab(t, F.f, 9.6, 4.85, 3.4, 0.7, 0.24, C.pale, 0);
    for (const s of [8.62, 10.58]) slab(t, F.f, s, 6.05, 0.3, 4.05, 0.1, C.pale, 0);
    slab(t, F.f, 9.6, 10.1, 2.3, 0.4, 0.14, C.pale, 0);
    longBand(t, F, 0, F.len, 14.55, 14.7, 0.08, C.pale);
    for (const [s0, s1] of [[0, 3.35], [4.85, 5.8], [7.3, 8.85], [10.35, F.len]] as [number, number][]) longBand(t, F, s0, s1, 14.7, 15.4, 0.04, C.pale);
    longBand(t, F, 0, F.len, 15.4, 15.92, 0.04, C.pale);
    longBand(t, F, 0, F.len, 15.92, 16.2, 0.45, C.pale);
  });

  // ---- 174: the raised attic with its consoles ---------------------------------------------------------------------------------
  const b174 = [0.82, 2.56, 4.29];
  const f174 = front('w01-125', L174, [[99, C.s174]], [
    ...cells(b174.slice(1), 1.1, [pair(0.1, 0.95)], SASH(2, 1)),
    ...cells(b174.slice(1), 1.12, [pair(1.8, 4.45)], SASH(2, 3)),
    {s: 0.82, w: 0.95, y: [0.93, 3.42], o: DOOR()},
    {s: 0.82, w: 0.95, y: [3.52, 4.45], o: SASH(1, 1)},
    ...cells(b174, 1.12, [pair(5.37, 7.4), pair(7.95, 9.97), pair(11.07, 12.84)], SASH(2, 3)),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 13.0, 13.6, 0.04, C.white);
    longBand(t, F, 0, F.len, 13.6, 13.85, 0.35, C.white);
    // the attic over the cornice, its consoles, the arched middle
    slab(t, F.f, F.len / 2, 13.85, F.len, 15.6 - 13.85, 0.35, C.s174, -0.3);
    for (const s of [0.35, 1.45, 3.9, 5.0]) slab(t, F.f, s, 13.85, 0.25, 1.4, 0.22, C.white, 0);
    longBand(t, F, 0, F.len, 15.4, 15.6, 0.25, C.white);
    poly(t, F.f, 2.3, 15.6, [[-0.95, 0], [0.95, 0], [0.8, 0.5], [0.45, 0.85], [0, 1.0], [-0.45, 0.85], [-0.8, 0.5]], 0.4, C.white, -0.3);
  });

  // ---- 176: near-black brick, the frieze with its pediment -----------------------------------------------------------------
  const b176 = [1.21, 2.81, 4.33];
  // the ground storey is clad in pale stone to 2.5 m: a street door in the first bay, a window in the second, and the stoop's
  // landing at 2.05 before the bel-etage door in the third, its flight down north along the front over a grilled window
  // (recording_2025-06-16_03-46-32_01394/01395, June 2025)
  const f176 = front('w01-125', L176, [[2.5, C.pale], [99, C.s176]], [
    {s: 1.21, w: 0.9, y: [0.05, 2.3], o: DOOR()},
    {s: 2.81, w: 1.0, y: [0.5, 2.3], o: SASH(2, 2)},
    {s: 4.33, w: 0.9, y: [0.3, 1.7], o: SASH(2, 2)},
    ...cells(b176.slice(0, 2), 1.2, [pair(3.69, 6.16)], SASH(2, 3)),
    {s: 4.33, w: 1.05, y: [2.1, 4.55], o: DOOR()},
    {s: 4.33, w: 1.1, y: [4.64, 6.16], o: SASH(2, 2)},
    ...cells(b176, 1.2, [pair(6.83, 9.01), pair(9.62, 11.1)], SASH(2, 3)),
  ], (t, F) => {
    longBand(t, F, 0, F.len, 11.55, 12.5, 0.04, C.white);
    for (const s of [0.25, 1.95, 3.5, 5.05]) slab(t, F.f, s, 11.55, 0.22, 0.95, 0.3, C.white, 0);
    longBand(t, F, 0, F.len, 12.5, 12.85, 0.45, C.white);
    poly(t, F.f, 2.8, 12.85, [[-1.2, 0], [1.2, 0], [0, 0.95]], 0.35, C.white, -0.2);
    stoop(t, F.f, {t0: 3.55, t1: Math.min(L176.L - 0.05, 5.1), top: 2.05, depth: 1.3, flights: [{t: 3.55, dir: -1, n: 7}], stone: C.hard, rail: C.slate});
  });

  // ---- 178: the bell with its window across the foot, vases at the feet --------------------------------------------------
  const b178 = [0.99, 2.82, 4.64];
  const g178: BellCrestSpec = {axis: 2.82, half: 2.0, neckHalf: 1.08, footY: 12.6, shoulderY: 13.95, neckTopY: 14.05, headRise: 0.66};
  // a white-plastered plinth with a souterrain light; two steps up to the door with rails (03-46-32_01394)
  const f178 = front('w01-125', L178, [[0.95, C.white], [99, C.s178]], [
    {s: 2.82, w: 0.9, y: [0.2, 0.8], o: SASH(2, 1)},
    {s: 0.99, w: 1.0, y: [1.1, 3.6], o: DOOR()},
    {s: 0.99, w: 1.0, y: [3.7, 4.36], o: SASH(2, 1)},
    ...cells(b178.slice(1), 1.25, [pair(1.6, 4.36)], SASH(2, 3)),
    ...cells(b178, 1.25, [pair(5.3, 7.4), pair(8.15, 9.87), pair(10.63, 11.95)], SASH(2, 3)),
  ], (t, F) => {
    bell(t, F, g178, C.s178, {rim: 0.12, rimCol: C.white, rimTop: 14.05});
    faceWindow(t, F, 2.82, 12.62, 0.85, 0.86, 0.12, FD);
    for (const s of [0.35, F.len - 0.35]) footScroll(t, F, s, 12.6, 0.5, 0.9, C.white);
    slab(t, F.f, 2.82, 14.65, 0.25, 0.65, 0.25, C.white, -0.05);
    stoopFront(t, F.f, {t: 0.99, w: 1.2, top: 1.1, depth: 0.5, n: 3, stone: C.hard, rail: C.slate});
  });

  // ---- 180 (1905): the tower bay and the balconied bay ---------------------------------------------------------------------
  const f180 = front('w01-125', L180, [[4.07, C.hard], [99, C.s180]], [
    // the shop (Caffe Il): an open retail bay under its transom lights (live retail, 2D sweep 2026-12-18)
    retailBay(2.9, 5.4, [0.2, 2.85]),
    {s: 2.9, w: 5.4, y: [2.95, 3.85], o: SHOP(4)},
    ...cells([1.25], 1.15, [pair(4.73, 6.92), pair(7.97, 10.05), pair(11.1, 13.28)], SASH(2, 3), 0.3),
    ...cells([3.15, 5.28], 0.4, [pair(4.73, 6.92), pair(7.68, 10.05), pair(11.1, 13.28)], SASH(1, 3)),
    ...cells([4.2], 1.05, [pair(4.73, 6.92), pair(7.68, 10.05), pair(11.1, 13.28)], SASH(2, 3)),
  ], (t, F) => {
    // the round window at the tower's top and its parapet with raised corners
    slab(t, F.f, 1.225, 14.0, 2.45, 2.6, 2.0, C.s180, -1.95);
    ringSlab(t, F.f, 1.25, 15.1, 0.7, 0.85, 0.1, C.s180, 0.05);
    disc(t, F.f, 1.25, 15.1, 0.7, 0.06, C.dark, 0.05);
    for (const s of [0.2, 2.25]) slab(t, F.f, s, 16.6, 0.4, 1.05, 0.4, C.s180, -0.35);
    // the balconies of the right bay
    for (const y of [4.75, 7.7, 10.95]) {
      slab(t, F.f, 4.2, y - 0.15, 3.3, 0.15, 0.55, C.white, 0);
      longBand(t, F, 2.6, 5.6, y + 0.85, y + 0.9, 0.55, C.dark);
    }
    cornice(t, F, 13.7, 14.05, 0.2, 0.4, C.white, 2.45, F.len);
    dormer(t, F, 4.15, 14.25, 1.7, 1.4, C.s180, FD, 1.0);
  });

  // ---- 182: the shop and blue awning, the neck between white claws --------------------------------------------------------
  // storeys read off the panorama of 11 January 2019: the pui runs up to 4.75
  const b182 = [0.8, 2.52, 4.3];
  const f182 = front('w01-125', L182, [[0.9, C.hard], [4.75, C.white], [99, C.s182]], [
    retailBay(2.2, 2.8, [0.85, 3.5]), // the shop under the blue awning: an open retail bay (live retail, 2D sweep 2026-12-18)
    {s: 4.5, w: 0.8, y: [0.1, 3.4], o: DOOR(2.7)},
    {s: 4.5, w: 0.8, y: [3.6, 4.4], o: SASH(1, 1)},
    ...cells(b182, 1.15, [[5.35, 7.35], [8.2, 9.75]], SASH(2, 2)),
  ], (t, F) => {
    fabricAwning(t, F, 0.1, 3.8, 4.4, 1.2, 0.25, C.awning, C.dark);
    scrollNeckGable(t, F.f, {x0: 0.02, x1: L182.L - 0.02, axis: 2.52, neckHalf: 1.3, shoulderY: 10.6, clawTopY: 13.1, corniceY: 13.5, corniceH: 0.26, corniceHalf: 1.5, apexY: 14.6, crown: 'segment', thick: 0.45},
        {flush: true, brick: C.s182, stone: C.white, frame: C.frame, footY: 10.55, scroll: 0.42, wingTop: 0.3, crownHalf: 1.1, shell: true, lights: [{s: 2.52, w: 1.1, y: [10.75, 12.05], cols: 2, rows: 2, sill: C.white}]});
    cornice(t, F, 4.75, 5.0, 0.16, 0.3, C.white, 0, F.len);
    drawHoistBeam(t, F, 2.52, 12.75, {c: C.white, hookC: C.dark, hood: {}, hook: {}});
  });
  const w182s: Win[] = [
    {s: 5.3, w: 1.6, y: [0.3, 3.0], o: SHOP(2)},
    {s: 7.2, w: 1.4, y: [0.3, 3.0], o: SHOP(2)},
    {s: 3.3, w: 0.9, y: [4.6, 6.3], o: SASH(2, 3)},
  ];
  const f182s = front('w01-215', L182s, [[3.5, C.white], [99, C.s182]], w182s, (t, F) => {
    for (const s of [4.3, 6.25, 7.95]) slab(t, F.f, s, 0, 0.25, 3.0, 0.15, C.white, 0);
    fabricAwning(t, F, 4.4, 3.6, 3.0, 0.9, 0.25, C.awning, C.dark);
  });

  const pandCol: Col[] = [C.s162, C.s164, C.s166, C.s168, C.s172, C.s174, C.s176, C.s178, C.s180, C.s182];
  const fronts = [f162, f164, f166, f168, f172, f174, f176, f178, f180, f182, f182s];
  const lines: Line[] = [L162, L164, L166, L168, L172, L174, L176, L178, L180, L182, L182s];
  const exposed = onFront(lines);
  for (const F of fronts) for (const seg of F.segs) seg.wins = seg.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.s172,
    roof: C.slate,
    ledge: C.white,
    setbackAbove: 99,
    setbackColour: C.s172,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => pandCol[nearestRing(rings, w.cx, w.cz)],
    shellWallFor: gableEndsOn(lines, C.slate),
    plain: w => partyWall(w) || !exposed(w) || w.len < 1.2,
  });
}
