import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, retailBay, type Front, type P2, type Win} from './hand-block-kit';
import {houseShells, isParty, mansardPerPand} from './canal-ensemble-kit';
import {stoop} from './canal-front-kit';
import {gableSeat, scrollNeckGable} from './canal-gables';
import {bellCrestOutline, gableWall, type GableOpening} from './shell-gable-fit';
import source from './prinsengracht-791-807-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Prinsengracht 791-807 and Nieuwe Spiegelstraat 60-68 (monument ensembles, lane mon-prinsengracht-791-807-20261211): the
 * corner of the Prinsengracht and the Nieuwe Spiegelstraat, twelve BAG panden, all rijksmonumenten (4403-4409, 5530-5534).
 * Each front laid out from a rectified panorama: the Prinsengracht from the water (TMX7316010203-001974 pano_0000_001079,
 * January 2021, 23 m, leaf-off; its crop labels run high and short, so heights are H(label) = (label - 2.8) x 1.12, fitted to
 * 3DBAG's roofs over 791, 793, 799, 801, 803 and 805) with b_20241203_0939_Track08_Sphere_00069 (December 2024, 40 m) as the
 * cross-check; the Nieuwe Spiegelstraat from the street (TMX7316010203-002542 pano_0001_000595, April 2022, published
 * camera height) and 805's side from recording_2025-06-16_06-42-40_00248.
 * Prinsengracht, north-west to south-east (fronts to the south-west):
 *  - 791 (rm 4403: "gevel (XVIII) onder armelijke kloktop (XIX?); deuromlijsting XIX A"): three bays, the bell top with its
 *    window and hatch, the door case on the right;
 *  - 793 (rm 4404: "gevel onder dak en daklijst uit XIX B"): two bays, the white cornice on consoles, the dormer;
 *  - 795-797 (rm 4405: "gevel onder gesneden rechte lijst waarop gesneden dakkapel (XVIIId)"): one pand, two fronts: 795's
 *    three bays under the carved cornice and carved dormer, 797 two bays a storey lower with the white oriel and its dormer
 *    (houseShells `steps`);
 *  - 799 (rm 4406: "gevel (XVIII) onder lijst en dak uit XIX B"): three bays, the white pui cornice, cornice and dormer;
 *  - 801 (rm 4407: "onderste helft XVIII, de bovenste met lijst en dak XIX B"): the tall house: souterrain lights, three bays
 *    on four floors, the door case and stoop on the right, the ornate cornice frieze, the dormer;
 *  - 803 (rm 4408: "huisje uit XVII B met gevel onder klokvormige rollagentop; hoge houten pui"): the high white wooden pui,
 *    two bays, the small bell top with its window;
 *  - 805-807 (rm 4409: "hoekcomplex uit XIX B onder omlopend dak"): the corner shop with its clerestory and fascia, two upper
 *    floors of paired windows on both streets, the white frieze cornice, the mansard all round.
 * Nieuwe Spiegelstraat 68 to 60, south to north (fronts to the east-south-east), each a shop ground floor:
 *  - 68 (rm 5534: the sandstone covers of the bell top's fronton): grey brick, two bays on three floors, the tall bell with its
 *    hatch and sandstone crown;
 *  - 66 (rm 5533: "klokgevel (XVIII B)"): the brown wooden pui, two and three windows, the bell with its window;
 *  - 64 (rm 5532: "halsgevel (XVII B)"): the white pui, segmental-headed windows, the neck with claws, window and fronton;
 *  - 62 (rm 5531: "tot puntgevel gewijzigde klokgevel"): two windows, the triple window, the pointed gable with its light;
 *  - 60 (rm 5530: "klokgevel (XVII B)"): two pairs of windows, the bell with its window.
 * One roof per house (houseShells): saddles running back from the bell and neck tops, saddles behind the cornices, 805's
 * mansard (mansardPerPand). 801's BAG outline carries its stoop 1.3 m before the front: the shell is drawn from the front
 * line (houseShells `jog`) and the stoop as a step block. 791's bell stands on its true foot (the eaves, H(11.6)); its window
 * crosses the foot as one opening through the wall, the shell gable-end and the bell solid (Win `gable`, gableWall openings).
 * Not drawn: the rollagen along the bell outlines, carving on the cornices, dormers and consoles (plain blocks), shop
 * lettering, awnings, signs and the clock, stoop railings.
 */
const C = {
  dk: 'greyBrick',
  grey: 'blue',
  brick: 'brick',
  light: 'bronze',
  red: 'red',
  white: 'stone',
  sand: 'sandstone',
  wood: 'copper',
  hard: 'concrete',
  frame: 'frame',
  dark: 'dark',
  slate: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 2, more: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.045, frame: C.frame, cols, rows, ...slimSash(cols, rows), ...more});
const DOOR = (transom?: number): OpenOpts =>
  ({depth: 0.22, edge: 0.08, bar: 0.06, frame: C.frame, cols: 1, bars: transom === undefined ? [] : [transom], back: C.dark});
const SHOP = (cols = 2, bars: number[] = []): OpenOpts => ({depth: 0.2, edge: 0.09, bar: 0.07, frame: C.frame, cols, rows: 1, bars, back: C.dark});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts, head?: number): Win[] =>
  ys.flatMap(y => cols.map(s => ({s, w, y, o, ...(head ? {head: {spring: y[1] - head, segmental: true}} : {})})));
/** a front frame from a to b (outward normal to the left of a->b seen from above, x east, z south) */
const line = (a: P2, b: P2) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), U = norm2(b[0] - a[0], b[1] - a[1]); return {A: a, U, N: [-U[1], U[0]] as P2, L}; };
type Line = ReturnType<typeof line>;
const at = (F: Line, s: number): P2 => [F.A[0] + F.U[0] * s, F.A[1] + F.U[1] * s];
const front = (tag: string, F: Line, bands: [number, Col][], wins: Win[], extra: Front['extra']): Front =>
  ({tag, a: F.A, b: [F.A[0] + F.U[0] * F.L, F.A[1] + F.U[1] * F.L], n: F.N, ownEdge: true, joinSplit: true, segs: [{s: [0, F.L], bands, wins}], extra});
/** Prinsengracht heights from the boat crop's labels (see the header) */
const H = (label: number) => Math.round((label - 2.8) * 1.12 * 100) / 100;
/** Window and door heights of 791-803 from the same boat drive laid flat over the model (pano_0000_001077 to _001080, `y` over its quay line):
 *  the scale that puts the cornices on 3DBAG's roofs and the ground storeys on the street panoramas (TMX7316010203-003002_pano_0007_000116 to
 *  _000122, March 2023). `H` fits the roofs alone and drew the storeys under them up to a metre low. */
const P = (y: number) => Math.round((0.6 + 1.05 * y) * 100) / 100;
/** Nieuwe Spiegelstraat heights from its crop's labels (the street at label 0.2) */
const N = (label: number) => Math.round((label - 0.2) * 100) / 100;
/** An open retail bay from s0 to s1 (live retail, 2D sweep 2026-12-17): the shop's lights become one lined void the live
 *  shop layer fills; the piers, posts, pui cornices, clerestories and house doors stay. */
const bay = (s0: number, s1: number, top: number): Win => retailBay((s0 + s1) / 2, s1 - s0, [0.1, top]);
const pair = (a: number, b: number): [number, number] => [a, b];

/** a window drawn on a gable solid's face (the solid's face `out` m before the wall plane): white frame, dark light */
function faceWindow(b: BuildingTools, F: FR, s: number, y0: number, w: number, h: number, out: number) {
  slab(b, F.f, s, y0, w + 0.16, h + 0.16, 0.05, C.frame, out);
  slab(b, F.f, s, y0 + 0.08, w, h, 0.1, C.dark, out);
}
/** a bell top in front of the across saddle: its outline solid 5 cm proud of the wall, rising from `foot` */
function bell(b: BuildingTools, F: FR, L: number, axis: number, neckHalf: number, foot: number, shoulder: number, crownTop: number, col: Col,
  openings?: GableOpening[]) {
  gableWall(b, F.f, bellCrestOutline({axis, half: Math.min(axis, L - axis) - 0.05, neckHalf, footY: foot, shoulderY: shoulder, neckTopY: crownTop - neckHalf}), 0.35, col, 0.05, openings);
}
/** a white shop front: piers between the openings, the fascia over them */
function shopFront(b: BuildingTools, F: FR, piers: [number, number][], top: number, fascia: Col = C.white) {
  for (const [s, w] of piers) slab(b, F.f, s, 0, w, top, 0.19, C.white, 0);
  longBand(b, F, 0, F.len, top, top + 0.35, 0.14, fascia);
}
/** a dormer on a roof slope: its body from `back` m behind the front to 10 cm before it, a gable cap, its light */
function dormer(b: BuildingTools, F: FR, s: number, y0: number, w: number, h: number, col: Col, back = 1.5) {
  slab(b, F.f, s, y0, w, h, back + 0.1, col, -back);
  poly(b, F.f, s, y0 + h, [[-w / 2 - 0.08, 0], [w / 2 + 0.08, 0], [0, Math.min(0.6, w * 0.4)]], back + 0.2, col, -back - 0.05);
  faceWindow(b, F, s, y0 + 0.2, w - 0.5, h - 0.45, 0.1);
}

export function buildPrinsengracht791807(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[1]] : p)))}));
  // Prinsengracht fronts, north-west to south-east (outward south-west); BAG panden 0..6
  const L791 = line([-8.9, 4.44], [-5.39, 8.17]);
  const L793 = line([-5.42, 8.22], [-2.96, 10.96]);
  const L795 = line([-3, 11.04], [3.04, 17.75]);
  const L799 = line([3.04, 17.75], [7.2, 22.29]);
  const L801 = line([7.2, 22.29], [11.62, 27.08]);
  const L803 = line([11.62, 27.08], [14.15, 29.87]);
  const L805 = line([14.15, 29.87], [19.35, 35.49]);
  // Nieuwe Spiegelstraat fronts, south to north (outward east-south-east); 805's side from the corner, BAG panden 7..11
  const L805s = line([21.97, 35.27], [28.61, 23.36]);
  const L68 = line([34.73, 12.36], [36.8, 8.63]);
  const L66 = line([36.8, 8.63], [38.87, 4.9]);
  const L64 = line([38.87, 4.9], [40.91, 1.24]);
  const L62 = line([40.91, 1.24], [42.85, -2.25]);
  const L60 = line([42.85, -2.25], [44.69, -5.56]);
  const prins = {a: L791.A, n: L791.N}, ns = {a: L68.A, n: L68.N};
  const rings = raw0.nativeRings;

  // #64's gable stands on its cut-down front, 0.3 m past the party lines; the roof runs back from it
  const seat64 = {across: true, acrossOnFront: true, steps: [gableSeat([L64.A[0] - L64.U[0] * 0.3, L64.A[1] - L64.U[1] * 0.3], [L64.A[0] + L64.U[0] * (L64.L + 0.3), L64.A[1] + L64.U[1] * (L64.L + 0.3)], 9.85)]};
  const shells = houseShells(feet, raw0.surfacePand, rings, prins, {
    0: {depth: 12, eaves: H(11.6), ridge: 12.6, across: true, rear: 9.5},
    1: {depth: 12, eaves: H(11.9), ridge: 12.0, run: 2.5, rear: 9.5},
    // 795 under its cornice; 797, the pand's south-east 3.6 m, a storey lower under its oriel's roof
    2: {depth: 13, eaves: H(15.1), ridge: 15.5, run: 2.5, rear: 9, steps: [{a: at(L795, 5.4), b: at(L795, L795.L), top: H(11.5), depth: 4, rise: 2.6}]},
    3: {depth: 13, eaves: H(13.4), ridge: 13.8, run: 2.5, rear: 7.3},
    // 801's BAG outline takes in its stoop, 1.3 m before the front: the shell runs along the front line (`jog`)
    4: {depth: 14, eaves: H(17.4), ridge: 17.5, run: 1.5, rear: 9, jog: {a: L801.A, n: L801.N}},
    5: {depth: 10, eaves: H(10.3), ridge: 11.0, across: true, rear: 8.8},
    6: {depth: 30, eaves: H(15.9), ridge: H(15.9)},
    // Nieuwe Spiegelstraat 60, 62, 64, 66, 68 (BAG panden 7..11)
    7: {street: ns, depth: 12, eaves: N(8.2), ridge: 9.9, across: true, rear: 7},
    8: {street: ns, depth: 12, eaves: N(8.7), ridge: N(11.0), across: true, rear: 7},
    9: {street: ns, depth: 12, eaves: 9.9, ridge: 11.8, rear: 8, ...seat64},
    10: {street: ns, depth: 12, eaves: N(9.9), ridge: 11.7, across: true, rear: 8},
    11: {street: ns, depth: 12, eaves: N(12.9), ridge: 14.4, across: true, rear: 9},
  });
  // 805: the mansard all round the corner block
  const hips = mansardPerPand(shells.surfaces, shells.pands, {6: {eaves: H(15.9), top: 16.0, depth: 1.6}});
  const partyWall = isParty(shells.party);
  const src: Src = {...raw0, surfacePand: hips.pands, surfaces: hips.surfaces};

  // ---- 791: three bays, the bell top, the door case on the right -------------------------------------------------------
  const ax791 = L791.L / 2, b791 = [ax791 - 1.5, ax791, ax791 + 1.5];
  const f791 = front('w01-228', L791, [[99, C.dk]], [
    ...cells(b791.slice(0, 2), 1.05, [[1.15, 3.4]], SASH(2, 2)),
    {s: b791[2], w: 1.0, y: [0.1, 3.2], o: DOOR(2.45)},
    ...cells(b791, 1.05, [pair(P(3.65), P(5.9)), pair(P(6.8), P(8.25))], SASH(2, 3)),
    // the bell window, across the bell's foot: one opening through the wall and the bell solid (gableWall openings)
    {s: ax791, w: 0.95, y: [9.85, 11.35], o: SASH(2, 2), gable: true},
  ], (t, F) => {
    for (const s of [b791[2] - 0.72, b791[2] + 0.72]) slab(t, F.f, s, 0, 0.24, 3.4, 0.12, C.white, 0);
    slab(t, F.f, b791[2], 3.4, 1.9, 0.3, 0.25, C.white, 0);
    bell(t, F, L791.L, ax791, 1.0, H(11.6), 12.0, H(15.5), C.dk, [{s: ax791, w: 0.95, y: [9.85, 11.35]}]);
    faceWindow(t, F, ax791, 12.05, 0.55, 0.9, 0.05);
  });

  // ---- 793: two bays under the white cornice and dormer --------------------------------------------------------------------
  const b793 = [0.98, 2.68];
  const f793 = front('w01-228', L793, [[99, C.dk]], [
    {s: b793[0], w: 1.3, y: [0.45, 3.0], o: SASH(1, 1, {bars: [1.75]})},
    // the salmon-red double door
    {s: b793[1], w: 1.2, y: [0.05, 3.0], o: {...DOOR(2.35), cols: 2, back: C.red}},
    ...cells(b793, 1.1, [pair(P(2.95), P(5.75)), pair(P(6.45), 9.05)], SASH(2, 3)),
  ], (t, F) => {
    longBand(t, F, 0, L793.L, H(11.0), H(11.4), 0.1, C.white);
    longBand(t, F, 0, L793.L, H(11.4), H(11.9), 0.38, C.white);
    for (const s of [0.2, L793.L - 0.2]) slab(t, F.f, s, H(10.4), 0.25, H(11.0) - H(10.4), 0.3, C.white, 0);
    dormer(t, F, 1.85, H(11.9), 1.6, 1.6, C.white);
  });

  // ---- 795-797: the carved cornice and dormer; 797's oriel ------------------------------------------------------------------
  const b795 = [1.05, 2.72, 4.4], b797 = [6.5, 8.2];
  const f795 = front('w01-228', L795, [[0.55, C.dk], [99, C.brick]], [
    ...cells(b795.slice(0, 2), 1.15, [[1.05, 3.0]], SASH(2, 2)),
    {s: b795[2], w: 1.05, y: [0.1, 2.95], o: DOOR(2.25)},
    ...cells(b795, 1.15, [pair(P(3.15), P(5.55)), pair(P(6.4), P(8.05)), pair(P(8.95), P(10.25))], SASH(2, 3)),
    {s: b797[0], w: 1.15, y: [0.65, 2.7], o: SASH(2, 2)},
    {s: b797[1], w: 0.95, y: [0.05, 2.65], o: DOOR(2.1)},
    ...cells(b797, 1.05, [pair(P(2.65), P(5.4))], SASH(2, 3)),
  ], (t, F) => {
    // 795: the frieze on consoles and its cornice
    longBand(t, F, 0, 5.4, H(13.5), H(14.5), 0.1, C.white);
    for (const s of [0.25, 1.95, 3.85, 5.15]) slab(t, F.f, s, H(13.3), 0.3, H(14.5) - H(13.3), 0.35, C.white, 0.1);
    longBand(t, F, 0, 5.4, H(14.5), H(15.1), 0.45, C.white);
    dormer(t, F, 2.65, H(15.1), 2.1, H(17.2) - H(15.1), C.white);
    // the carved crest over the dormer
    poly(t, F.f, 2.65, H(17.2) + 0.55, [[-0.8, 0], [0.8, 0], [0.3, 0.6], [-0.3, 0.6]], 0.3, C.white, -0.2);
    // 797: the white oriel on the third floor, its roof, the dormer above
    const o0 = 5.5, o1 = L795.L - 0.1, oc = (o0 + o1) / 2;
    slab(t, F.f, oc, 6.55, o1 - o0, 2.75, 0.6, C.white, 0);
    slab(t, F.f, oc, 9.3, o1 - o0 + 0.2, 0.25, 0.75, C.white, 0);
    for (const s of [6.75, 8.05]) { slab(t, F.f, s, 7.2, 1.12, 1.6, 0.05, C.frame, 0.6); slab(t, F.f, s, 7.28, 0.96, 1.44, 0.1, C.dark, 0.6); }
    dormer(t, F, 7.55, H(11.5) + 0.3, 1.5, 1.6, C.white);
  });

  // ---- 799: pui cornice, three bays, the cornice and dormer ---------------------------------------------------------------
  const b799 = [1.4, 3.15, 4.85];
  const f799 = front('w01-228', L799, [[99, C.dk]], [
    // the gallery's one wide window in its white frame, the orange house door beside it
    {s: 2.65, w: 4.0, y: [0.25, 3.75], o: {...SHOP(1), edge: 0.16}},
    {s: 5.35, w: 1.0, y: [0.05, 3.3], o: {...DOOR(2.55), back: C.wood}},
    ...cells(b799, 1.15, [pair(P(4.0), P(6.35)), pair(P(7.2), P(9.15))], SASH(2, 3)),
  ], (t, F) => {
    longBand(t, F, 0, L799.L, 3.95, 4.3, 0.16, C.white);
    longBand(t, F, 0, L799.L, H(12.2), H(12.8), 0.1, C.white);
    longBand(t, F, 0, L799.L, H(12.8), H(13.4), 0.4, C.white);
    dormer(t, F, 1.75, H(13.4), 1.9, H(14.7) - H(13.4) + 0.2, C.white);
  });

  // ---- 801: the tall house --------------------------------------------------------------------------------------------------
  const b801 = [1.3, 3.25, 5.15];
  const f801 = front('w01-228', L801, [[99, C.dk]], [
    ...cells(b801.slice(0, 1), 1.2, [[0.15, 1.25]], SASH(2, 1)),
    ...cells(b801.slice(0, 2), 1.25, [pair(P(1.65), P(4.3))], SASH(2, 3)),
    // two doors side by side in one door case, at the top of the stoop
    ...[4.7, 5.7].map((s): Win => ({s, w: 0.85, y: [1.5, 4.95], o: DOOR(2.6)})),
    ...cells(b801, 1.25, [pair(P(5.15), P(7.35)), pair(P(8.15), P(10.35)), pair(P(11.35), 14.4)], SASH(2, 3)),
  ], (t, F) => {
    // the door case and the stoop (BAG's 1.3 m before the front), its flight down along the front to the left
    for (const s of [4.12, 5.2, 6.28]) slab(t, F.f, s, 1.45, s === 5.2 ? 0.1 : 0.24, 3.55, 0.14, C.white, 0);
    slab(t, F.f, 5.2, 5.0, 2.5, 0.35, 0.25, C.white, 0);
    stoop(t, F.f, {t0: 3.95, t1: 6.4, top: 1.45, depth: 1.1, flights: [{t: 3.95, dir: -1, n: 6}], stone: C.hard, rail: C.slate});
    // the frieze with consoles and the cornice
    longBand(t, F, 0, L801.L, H(15.7), H(16.8), 0.1, C.white);
    for (const s of [0.2, 2.1, 4.1, 6.3]) slab(t, F.f, s, H(15.6), 0.3, H(16.8) - H(15.6), 0.32, C.white, 0.1);
    longBand(t, F, 0, L801.L, H(16.8), H(17.4), 0.45, C.white);
    dormer(t, F, 3.3, H(17.4), 1.5, H(18.7) - H(17.4) + 0.2, C.white);
  });

  // ---- 803: the high wooden pui, the small bell -------------------------------------------------------------------------------
  const ax803 = 1.88, b803 = [1.1, 2.55];
  const f803 = front('w01-228', L803, [[5.7, C.white], [99, C.light]], [
    // the white wooden pui to the pavement: two windows over panels, the dark door on the right, three top lights
    ...cells([0.75, 1.98], 1.0, [[1.85, 4.1]], SASH(1, 1)),
    {s: 3.2, w: 0.8, y: [0.05, 4.1], o: DOOR(3.2)},
    ...cells([0.75, 1.98, 3.2], 0.8, [[4.4, 5.55]], SASH(1, 1)),
    ...cells(b803, 0.95, [pair(P(5.45), P(7.05))], SASH(2, 2)),
  ], (t, F) => {
    for (const s of [0.1, 1.37, 2.62, 3.68]) slab(t, F.f, s, 0, 0.16, 5.65, 0.12, C.white, 0);
    longBand(t, F, 0, L803.L, 4.15, 4.32, 0.16, C.white);
    longBand(t, F, 0, L803.L, 5.65, 6.0, 0.22, C.white);
    bell(t, F, L803.L, ax803, 0.8, H(10.3), H(12.8) - 0.3, H(13.9), C.light);
    slab(t, F.f, ax803, H(13.6), 1.8, 0.25, 0.25, C.white, 0.05);
    faceWindow(t, F, 1.85, H(10.75), 0.85, H(11.8) - H(10.75), 0.05);
  });

  // ---- 805-807: the corner shop, its floors and frieze, both streets ----------------------------------------------------------
  const corner = (F: FR, bays: number[], L: number, piers: [number, number][]) => {
    shopFront(b, F, piers, H(7.9), C.dark);
    longBand(b, F, 0, L, H(7.9) + 0.35, H(8.5), 0.2, C.white);
    longBand(b, F, 0, L, H(14.6), H(15.4), 0.1, C.white);
    longBand(b, F, 0, L, H(15.4), H(15.9), 0.45, C.white);
    for (const s of bays) slab(b, F.f, s, H(14.6) - 0.15, 0.28, 0.15, 0.2, C.white, 0.1);
  };
  const b805 = [0.65, 2.25, 4.5, 6.3], b805s = [4.2, 5.8, 7.9, 9.85, 11.35, 12.8];
  const up805 = (bays: number[]) => cells(bays, 1.0, [pair(H(8.95), H(11.1)), pair(H(12.0), H(14.3))], SASH(2, 3));
  const f805 = front('w01-228', L805, [[99, C.red]], [
    ...[1.35, 3.5, 5.6].map(s => bay(s - 0.95, s + 0.95, H(6.4))), // between the shop's piers, under its clerestory
    ...cells([1.35, 3.5, 5.6], 1.9, [pair(H(6.7), H(7.8))], SASH(3, 1)),
    ...up805(b805),
  ], (_t, F) => corner(F, b805, L805.L, [[0.2, 0.4], [2.43, 0.3], [4.57, 0.3], [6.85, 0.6]]));
  const f805s = front('w02-137', L805s, [[99, C.red]], [
    ...[1.2, 3.4, 5.6, 7.8, 10.0, 12.2].map(s => bay(s - 0.95, s + 0.95, N(4.0))),
    ...cells([1.2, 3.4, 5.6, 7.8, 10.0, 12.2], 1.9, [pair(N(4.75), N(5.6))], SASH(3, 1)),
    ...up805(b805s),
  ], (_t, F) => corner(F, b805s, L805s.L, [[0.12, 0.2], [2.3, 0.3], [4.5, 0.3], [6.7, 0.3], [8.9, 0.3], [11.1, 0.3], [13.4, 0.4]]));

  // ---- Nieuwe Spiegelstraat 68: grey brick, the tall bell with its sandstone crown --------------------------------------------
  const ax68 = L68.L / 2, b68 = [1.0, 2.9];
  const f68 = front('w02-137', L68, [[99, C.grey]], [
    {s: 0.6, w: 0.8, y: [0.05, N(3.0)], o: DOOR(N(2.4))},
    bay(1.4, 3.7, N(3.6)),
    ...cells(b68, 1.0, [pair(N(4.6), N(6.4)), pair(N(7.4), N(9.4)), pair(N(10.4), N(11.9))], SASH(2, 2)),
  ], (t, F) => {
    shopFront(t, F, [[0.1, 0.16], [1.18, 0.26], [4.15, 0.2]], N(3.9));
    bell(t, F, L68.L, ax68, 1.1, N(12.9), N(15.0), N(16.7), C.grey);
    slab(t, F.f, ax68, N(15.7), 2.4, 0.3, 0.2, C.sand, 0.05);
    faceWindow(t, F, ax68, N(12.9) + 0.1, 0.55, 0.85, 0.05);
  });

  // ---- 66: the brown wooden pui, the bell -------------------------------------------------------------------------------------
  const f66 = front('w02-137', L66, [[99, C.brick]], [
    {s: 1.05, w: 0.65, y: [0.05, N(3.6)], o: DOOR(N(2.9))},
    bay(1.5, 3.9, N(4.0)),
    ...cells([1.25, 3.1], 1.3, [pair(N(5.1), N(7.1))], SASH(2, 2)),
    {s: 0.75, w: 0.7, y: [N(8.3), N(9.5)], o: SASH(1, 2)},
    {s: 2.2, w: 1.45, y: [N(8.3), N(9.5)], o: SASH(2, 2)},
    {s: 3.6, w: 0.7, y: [N(8.3), N(9.5)], o: SASH(1, 2)},
  ], (t, F) => {
    for (const [s, w] of [[0.1, 0.2], [1.55, 0.2], [4.17, 0.2]] as [number, number][]) slab(t, F.f, s, 0, w, N(4.6), 0.19, C.wood, 0);
    longBand(t, F, 0, L66.L, N(4.6), N(4.95), 0.16, C.wood);
    bell(t, F, L66.L, 2.15, 1.15, N(9.9), N(12.2), N(14.3), C.brick);
    poly(t, F.f, 2.15, N(14.3) - 0.2, [[-1.2, 0], [1.2, 0], [0.9, 0.3], [0, 0.42], [-0.9, 0.3]], 0.45, C.white, -0.35);
    faceWindow(t, F, 2.15, N(10.2), 0.8, N(11.3) - N(10.2), 0.05);
  });

  // ---- 64: the white pui, the neck gable ------------------------------------------------------------------------------------
  const f64 = front('w02-137', L64, [[99, C.red]], [
    bay(0.3, 2.0, N(4.2)),
    {s: 2.75, w: 0.7, y: [0.05, N(4.0)], o: DOOR(N(3.2))},
    ...cells([1.05, 3.1], 1.15, [[4.75, 6.6]], SASH(2, 2), 0.14),
    {s: 0.62, w: 0.72, y: [8.0, 9.35], o: SASH(1, 2)},
    {s: 2.1, w: 1.15, y: [8.15, 9.3], o: SASH(2, 2)},
    {s: 3.55, w: 0.72, y: [8.0, 9.35], o: SASH(1, 2)},
  ], (t, F) => {
    shopFront(t, F, [[0.12, 0.2], [2.2, 0.3], [3.3, 0.3], [4.07, 0.2]], N(4.6));
    scrollNeckGable(t, F.f, {x0: 0.02, x1: L64.L - 0.02, axis: 2.1, neckHalf: 1.16, shoulderY: 9.9, clawTopY: 12.4, corniceY: 13.0, corniceH: 0.34, corniceHalf: 1.42, apexY: 14.6, crown: 'triangle', thick: 0.45},
        {flush: true, brick: C.red, stone: C.white, frame: C.frame, footY: 9.85, wings: 'garland', wingTop: 0.24, ledge: true, tympanum: C.white, lights: [{s: 2.1, w: 0.85, y: [10.3, 11.7], cols: 1, glass: C.white}]});
    slab(t, F.f, 2.1, 12.75, 2.5, 0.26, 0.1, C.white, 0);
    // the hoist door's hourglass
    for (const d of [0, 1]) poly(t, F.f, 2.1, 11.0, [[0, 0], d ? [-0.3, -0.6] : [0.3, 0.6], d ? [0.3, -0.6] : [-0.3, 0.6]], 0.08, C.wood, -0.2);
    drawHoistBeam(t, F, 2.1, 12.2, {c: C.wood, hookC: C.dark, hood: {}, hook: {}});
  });

  // ---- 62: the pointed gable (the saddle across draws it) -------------------------------------------------------------------
  const f62 = front('w02-137', L62, [[99, C.dk]], [
    {s: 0.6, w: 0.75, y: [0.05, N(3.5)], o: DOOR(N(2.8))},
    bay(1.35, 3.65, N(3.6)),
    ...cells([0.75, 2.65], 1.05, [pair(N(4.3), N(6.0))], SASH(2, 2)),
    {s: 1.95, w: 2.1, y: [N(6.8), N(8.2)], o: SASH(3, 2)},
    {s: 1.95, w: 0.8, y: [N(8.6), N(9.7)], o: SASH(1, 2)},
  ], (t, F) => shopFront(t, F, [[0.1, 0.16], [1.1, 0.22], [3.85, 0.22]], N(3.9)));

  // ---- 60: the bell -------------------------------------------------------------------------------------------------------
  const f60 = front('w02-137', L60, [[99, C.red]], [
    {s: 0.55, w: 0.7, y: [0.05, N(3.5)], o: DOOR(N(2.8))},
    {s: 2.35, w: 2.3, y: [N(1.0), N(3.6)], o: SHOP(3)},
    ...cells([0.75, 2.4], 0.9, [pair(N(4.2), N(5.9))], SASH(2, 2)),
    ...cells([1.0, 2.05], 0.85, [pair(N(6.8), N(8.1))], SASH(2, 2)),
  ], (t, F) => {
    shopFront(t, F, [[0.1, 0.16], [1.05, 0.22], [3.65, 0.22]], N(3.9));
    bell(t, F, L60.L, 1.8, 0.95, N(8.2), N(10.0), N(11.3), C.red);
    faceWindow(t, F, 1.8, N(8.4), 0.7, N(9.5) - N(8.4), 0.05);
  });

  const pandCol: Col[] = [C.dk, C.dk, C.brick, C.dk, C.dk, C.light, C.red, C.red, C.dk, C.red, C.brick, C.grey];
  const near = (x: number, z: number) => {
    let best = 0, bd = Infinity;
    rings.forEach((r, i) => r.forEach((p, k) => {
      const q = r[(k + 1) % r.length], dx = q[0] - p[0], dz = q[1] - p[1], L2 = dx * dx + dz * dz || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / L2)), d = Math.hypot(x - p[0] - t * dx, z - p[1] - t * dz);
      if (d < bd) { bd = d; best = i; }
    }));
    return best;
  };
  const fronts = [f791, f793, f795, f799, f801, f803, f805, f805s, f68, f66, f64, f62, f60];
  const lines = [L791, L793, L795, L799, L801, L803, L805, L805s, L68, L66, L64, L62, L60];
  const exposed = (w: {n: P2; cx: number; cz: number}) => lines.some(F => w.n[0] * F.N[0] + w.n[1] * F.N[1] > 0.95 && Math.abs((w.cx - F.A[0]) * F.N[0] + (w.cz - F.A[1]) * F.N[1]) < 0.6);
  for (const F of fronts) for (const seg of F.segs) seg.wins = seg.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.dk,
    roof: C.slate,
    ledge: C.white,
    setbackAbove: 99,
    setbackColour: C.dk,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => pandCol[near(w.cx, w.cz)],
    plain: w => partyWall(w) || !exposed(w) || w.len < 1.2,
  });
}
