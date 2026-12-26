import type {BuildingTools} from './cultural-builders';
import {disc, poly, ringSlab, slab, type Frame} from './nearbar-kit';
import {fabricAwning, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, drawShutters, longBand, retailBay, type Front, type P2, type Shutters, type Win} from './hand-block-kit';
/** An open retail bay from s0 to s1 (live retail, 2D sweep 2026-12-17): one void per shop; pui piers, transoms, fascias
 *  and house doors stay. */
const bay = (s0: number, s1: number, top: number): Win => retailBay((s0 + s1) / 2, s1 - s0, [0.1, top]);
import {houseShells, isParty} from './canal-ensemble-kit';
import {neckGable} from './neck-gable';
import {gableSeat, scrollNeckGable} from './canal-gables';
import {bellCrestOutline, gableWall, type BellCrestSpec, type GableOpening} from './shell-gable-fit';
import {balustradeRun} from './canal-front-kit';
import source from './herengracht-155-165-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Herengracht 155-165 and Oude Leliestraat 4-14 (monument ensembles, lane mon-herengracht-155-165-20261211): thirteen BAG
 * panden, all rijksmonumenten (1560-1565, 3523-3528), the canal row between the Leliegracht crossing and Oude Leliestraat and
 * the row behind it on the street's north side. Each front laid out from a rectified panorama:
 *  - the Herengracht from the far quay, TMX7316010203-002865_pano_0024_000068 (15 December 2022, 41 m, leaf-off, clear sky):
 *    heights H(label) = 0.96 x label (the prep lane's fit to 3DBAG), each house's own s = crop label - 0.4; Herengracht 155,
 *    behind a tree in that view, from TMX7316010203-002968_pano_0000_000676 (13 February 2023, 41 m; own s = label + 0.35),
 *    cross-checked against TMX7316010203-002950_pano_0000_000580 and, for 161 and 163, the street-level
 *    TMX7316010203-002961_pano_0008_000164 (6 February 2023, 5 m) and b_20241203_0939_Track01_Sphere_00668 (December 2024);
 *  - Oude Leliestraat from the street, the January 2019 run TMX7316010203-001054_pano_0000_006221..006225 (2.9 m, one
 *    panorama in front of each house; the 2020 run sits 1.3 m off in s and scale), shop fronts checked against
 *    b_20250120_0926_Track11_Sphere_00015/00016 (January 2025); heights are the crop labels.
 * Herengracht, north to south (fronts to the west-north-west):
 *  - 155 (rm 1560: "pakhuis met klokgevel (1757)"; two panden, the low back one, 0363100012176009, keeps its 3DBAG shell):
 *    the round-arched carriage door, the column of loading doors between small side windows over five floors, the bell;
 *  - 157 (rm 1561: "pakhuis met klokgevel (XVIIIb) en houten pui"): the white wooden pui with its arched middle door, the
 *    loading doors with their pale shutter pairs folded back (Win `shutters`), the oculi, the bell with its white rim, scrolls
 *    at its feet and its oculus;
 *  - 159 (rm 1562: "gevel (XVIII, verbouwd XIX B) onder rechte lijst (XIX B)"): three bays, the door case, the white
 *    entablature, the balustrade and the arched attic with its hatch;
 *  - 161 (rm 1564: "klokgevel (XVIIIc)"): the white pui with pilasters, three bays, the bell with white claws and pinnacles at
 *    its feet, its neck hatch between dark green shutters, the flat white crown (BellCrestSpec `headRise`);
 *  - 163 (rm 1563: "halsgevel (XVIIIa). Empire deurpartij in oudere omlijsting"): painted near-black, three bays, the door
 *    case, the neck between big white claws, its hatch and shutters, the white cartouche, the arched crown;
 *  - 165 (rm 1565: "zandstenen onderdelen van de klokvormige topgevel (2e kwart 18e eeuw)"): the white office front, three
 *    bays on three floors, the tall bell with its window across the foot (Win `gable`) and sandstone shoulders and scrolls.
 * Oude Leliestraat 14 to 4, west to east (fronts to the south-south-west), each a shop ground floor:
 *  - 14 (rm 3528: "gevel (XVIII) onder rollagentop (XIX)"): grey-painted, the white pui with its arched window, the bell top
 *    with stone scrolls at its feet;
 *  - 12 (rm 3527, the same words): the white pui with its mezzanine lights and the cream awning, the bell top and scrolls;
 *  - 10 (rm 3526, the same words): the dark green wooden shop, the pointed bell top;
 *  - 8 (rm 3525: "gevel (XVIII, verbouwd 1848) onder in 1848 uit oudere onderdelen samengestelde hals"): the white pui, the
 *    wide neck with its small claws and arched crown;
 *  - 6 (rm 3524: "gevel (XVIII) onder rechte lijst (XIX A)"): the brown wooden shop, the triple window, the white cornice;
 *  - 4 (rm 3523: "gevel (XVIII) onder rechte lijst met dakkapel (XIX)"): the white pui, segmental-headed windows, the cornice
 *    and the hoist dormer.
 * One roof per house (houseShells): saddles running back from every bell and neck, from the 3DBAG ridges; the cornice houses
 * 159 (across, hidden behind its attic, as 3DBAG has it), Oude Leliestraat 6 and 4 (a slope behind the cornice to a deck).
 * Not drawn: carving on the claws, crowns, scrolls and consoles (plain blocks), the hoist beams, shop lettering and signs,
 * stoop railings, the basement light wells.
 */
const C = {
  h155: 'brick',
  h157: 'red',
  h159: 'bronze',
  h161: 'greyBrick',
  h163: 'ochre',
  h165: 'pink',
  ol14: 'blue',
  olBrick: 'copper',
  ol8: 'gold',
  white: 'stone',
  sand: 'sandstone',
  pale: 'white',
  green: 'green',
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
const SHOP = (cols = 2, bars: number[] = [], frame: Col = C.frame): OpenOpts => ({depth: 0.2, edge: 0.09, bar: 0.07, frame, cols, rows: 1, bars, back: C.dark});
/** a warehouse loading door: dark leaves behind a white frame */
const HATCH = (): OpenOpts => ({depth: 0.2, edge: 0.08, bar: 0.06, frame: C.frame, cols: 2, rows: 1, back: C.dark});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts, head?: number): Win[] =>
  ys.flatMap(y => cols.map(s => ({s, w, y, o, ...(head ? {head: {spring: y[1] - head, segmental: true}} : {})})));
/** a front frame from a to b (outward normal to the left of a->b seen from above, x east, z south) */
const line = (a: P2, b: P2) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), U = norm2(b[0] - a[0], b[1] - a[1]); return {A: a, U, N: [-U[1], U[0]] as P2, L}; };
type Line = ReturnType<typeof line>;
const front = (tag: string, F: Line, bands: [number, Col][], wins: Win[], extra: Front['extra']): Front =>
  ({tag, a: F.A, b: [F.A[0] + F.U[0] * F.L, F.A[1] + F.U[1] * F.L], n: F.N, ownEdge: true, joinSplit: true, segs: [{s: [0, F.L], bands, wins}], extra});
/** Herengracht heights from the far-quay crops' labels (see the header) */
const H = (label: number) => Math.round(label * 0.96 * 100) / 100;
const pair = (a: number, b: number): [number, number] => [a, b];
/** the frame `d` m out from the wall: neckGable's solids end on the frame's plane, and the shell's gable end stands there */
const proud = (f: Frame, d = 0.05): Frame => ({...f, origin: [f.origin[0] + f.n[0] * d, f.origin[1] + f.n[1] * d]});

/** a window drawn on a gable solid's face (the solid's face `out` m before the wall plane): white frame, dark light */
function faceWindow(b: BuildingTools, F: FR, s: number, y0: number, w: number, h: number, out: number, sh?: Shutters) {
  slab(b, F.f, s, y0, w + 0.16, h + 0.16, 0.05, C.frame, out);
  slab(b, F.f, s, y0 + 0.08, w, h, 0.1, C.dark, out);
  if (sh) drawShutters(b, F, s, w + 0.16, [y0, y0 + h + 0.16], {...sh, out: out + 0.05});
}
/** a bell gable solid 5 cm proud of the wall; with `rim`, a white rim `rim` m wide round it and the brick part 7 cm prouder */
function bell(b: BuildingTools, F: FR, g: BellCrestSpec, col: Col, o: {openings?: GableOpening[]; rim?: number; rimTop?: number; out?: number} = {}) {
  // the wall opening's own glazing runs on up through the gable's part: no second pane behind it
  const openings = o.openings?.map(q => ({...q, back: null})), out = o.out ?? 0.05;
  if (!o.rim) { gableWall(b, F.f, bellCrestOutline(g), 0.35, col, out, openings); return; }
  gableWall(b, F.f, bellCrestOutline(g), 0.35, C.white, out, openings);
  // the brick field inside the rim, up to `rimTop` (the white head stays white above it)
  const r = o.rim, inner = bellCrestOutline({...g, half: g.half - r, neckHalf: g.neckHalf - r, footY: g.footY, shoulderY: g.shoulderY, neckTopY: g.neckTopY});
  const top = o.rimTop ?? Infinity;
  const field = inner.filter(p => p[1] <= top + 1e-6);
  if (top < Infinity) field.push([g.axis + g.neckHalf - r, top], [g.axis - g.neckHalf + r, top]);
  const ordered = orderRing(field, g.axis);
  // its back 5 cm short of the rim's, so the two never share a plane
  gableWall(b, F.f, ordered, 0.3, col, out + 0.07, openings);
}
/** a ring of points round an axis, counter-clockwise from the foot (left foot, right foot, up the right, over, down the left) */
function orderRing(pts: P2[], axis: number): P2[] {
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  return pts.slice().sort((p, q) => Math.atan2(p[1] - cy, p[0] - axis) - Math.atan2(q[1] - cy, q[0] - axis))
    .filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-6);
}
/** a scroll block at a gable foot: a block and a disc on its face */
function footScroll(b: BuildingTools, F: FR, s: number, y: number, w: number, h: number, col: Col, out = 0.05) {
  slab(b, F.f, s, y, w, h, 0.3, col, out - 0.25);
  disc(b, F.f, s, y + h * 0.55, Math.min(w, h) * 0.32, 0.12, col, out + 0.05);
}
/** a white pui: piers between the openings, the cornice over them */
function puiFront(b: BuildingTools, F: FR, piers: [number, number][], top: number, col: Col = C.white, cornice = 0.35, pierTop = top) {
  for (const [s, w] of piers) slab(b, F.f, s, 0, w, pierTop, 0.19, col, 0);
  if (pierTop < top) longBand(b, F, 0, F.len, pierTop, pierTop + 0.2, 0.19, col);
  longBand(b, F, 0, F.len, top, top + cornice, 0.16, col);
}
/** a dormer on a roof slope: its body from `back` m behind the front to 10 cm before it, a gable cap, its light */
function dormer(b: BuildingTools, F: FR, s: number, y0: number, w: number, h: number, col: Col, back = 1.5) {
  slab(b, F.f, s, y0, w, h, back + 0.1, col, -back);
  poly(b, F.f, s, y0 + h, [[-w / 2 - 0.08, 0], [w / 2 + 0.08, 0], [0, Math.min(0.6, w * 0.4)]], back + 0.2, col, -back - 0.05);
  faceWindow(b, F, s, y0 + 0.2, w - 0.5, h - 0.45, 0.1);
}

export function buildHerengracht155165(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[1]] : p)))}));
  // Herengracht fronts, north to south (outward west-north-west); BAG panden 0, 2..6 (1 is 155's low back pand)
  const L155 = line([-10.14, -8.72], [-13.37, -3.1]);
  const L157 = line([-13.37, -3.1], [-16.42, 2.16]);
  const L159 = line([-16.42, 2.16], [-19.16, 6.97]);
  const L161 = line([-19.16, 6.97], [-22.08, 12.16]);
  const L163 = line([-22.08, 12.16], [-24.9, 17.27]);
  const L165 = line([-24.9, 17.27], [-27.86, 22.41]);
  // Oude Leliestraat fronts, west to east (outward south-south-west); BAG panden 7..12
  const L14 = line([-22.83, 37.15], [-19.13, 38.71]);
  const L12 = line([-19.13, 38.71], [-15.33, 40.35]);
  const L10 = line([-15.33, 40.35], [-11.77, 41.95]);
  const L8 = line([-11.71, 41.97], [-8.07, 43.55]);
  const L6 = line([-8.03, 43.6], [-4.05, 45.27]);
  const L4 = line([-4.05, 45.27], [-0.25, 46.9]);
  const gracht = {a: L155.A, n: L155.N}, straat = {a: L14.A, n: L14.N};
  const rings = raw0.nativeRings;

  // #163's gable stands on its cut-down front, 0.3 m past the party lines; the roof runs back from it
  const seat163 = {acrossOnFront: true, steps: [gableSeat([L163.A[0] - L163.U[0] * 0.3, L163.A[1] - L163.U[1] * 0.3], [L163.A[0] + L163.U[0] * (L163.L + 0.3), L163.A[1] + L163.U[1] * (L163.L + 0.3)], 9.5)]};
  const shells = houseShells(feet, raw0.surfacePand, rings, gracht, {
    0: {depth: 22.5, eaves: H(17.0), ridge: 19.0, across: true},
    // 155's back pand (0363100012176009) in the block's interior: one flat-roofed body at its 3DBAG roof (8.2 m)
    1: {depth: 40, eaves: 8.2, ridge: 8.2, rear: 8.2},
    2: {depth: 17.3, eaves: H(15.6), ridge: 17.9, across: true},
    3: {depth: 12, eaves: H(13.8), ridge: 14.8, across: true, rear: 7.8},
    4: {depth: 12.2, eaves: H(14.25), ridge: 16.5, across: true, rear: 10.9},
    5: {depth: 10.5, eaves: H(9.95), ridge: 12.4, across: true, rear: 7.3, ...seat163},
    6: {depth: 9, eaves: H(15.2), ridge: 17.6, across: true, rear: 13.8},
    7: {street: straat, depth: 9, eaves: 12.5, ridge: 14.0, across: true, rear: 9.3},
    8: {street: straat, depth: 11.6, eaves: 13.15, ridge: 14.9, across: true, rear: 7.0},
    9: {street: straat, depth: 10.6, eaves: 12.6, ridge: 15.0, across: true, rear: 8.0},
    10: {street: straat, depth: 11, eaves: 10.4, ridge: 13.0, across: true, rear: 3.5},
    11: {street: straat, depth: 9, eaves: 9.0, ridge: 10.4, run: 2.5, rear: 3.5},
    12: {street: straat, depth: 8.9, eaves: 8.9, ridge: 10.3, run: 2.5, rear: 3.5},
  });
  const partyWall = isParty(shells.party);
  const src: Src = {...raw0, surfacePand: shells.pands, surfaces: shells.surfaces};

  // ---- 155: the warehouse ---------------------------------------------------------------------------------------------------
  const ax155 = L155.L / 2, side155 = [0.85, L155.L - 0.85];
  const g155: BellCrestSpec = {axis: ax155, half: ax155 - 0.12, neckHalf: 1.35, footY: H(17.0), shoulderY: H(19.2), neckTopY: H(19.2), headRise: H(20.6) - H(19.2)};
  const f155 = front('w01-300', L155, [[99, C.h155]], [
    {s: ax155, w: 2.6, y: [0.05, H(3.3)], o: DOOR(), head: {spring: H(2.6), segmental: true}},
    {s: side155[0], w: 0.75, y: [0.05, 2.1], o: DOOR()},
    {s: side155[1], w: 0.65, y: [0.05, 2.0], o: DOOR()},
    ...cells(side155, 0.7, [pair(2.45, 3.1)], SASH(2, 1)),
    ...cells(side155, 0.75, [pair(H(4.4), H(5.5)), pair(H(6.9), H(7.9)), pair(H(9.4), H(10.3)), pair(H(11.7), H(12.6)), pair(H(14.3), H(15.2))], SASH(2, 2)),
    ...cells([ax155], 1.4, [pair(H(4.4), H(6.1)), pair(H(6.6), H(8.3)), pair(H(9.0), H(10.8)), pair(H(11.6), H(13.5)), pair(H(14.3), H(16.2))], HATCH()),
    // the gable's loading door, across the bell's foot: one opening through wall and bell
    {s: ax155, w: 1.1, y: [H(16.5), H(18.3)], o: HATCH(), gable: true},
  ], (t, F) => {
    bell(t, F, g155, C.h155, {openings: [{s: ax155, w: 1.1, y: [H(16.5), H(18.3)]}]});
    for (const s of [0.3, L155.L - 0.3]) footScroll(t, F, s, g155.footY, 0.5, 0.6, C.h155);
    slab(t, F.f, ax155, H(19.2) - 0.05, 2.9, 0.25, 0.25, C.h155, 0.05);
  });

  // ---- 157: the white pui, the shuttered loading doors, the white-rimmed bell ------------------------------------------------
  const ax157 = 3.0, side157 = [0.8, 4.97], SH157: Shutters = {c: C.pale, width: 0.85, rails: 1};
  const up157: [number, number][] = [[3.95, 5.45], [6.05, 7.7], [8.25, 10.15], [10.65, 12.55], [13.05, 14.75]];
  const g157: BellCrestSpec = {axis: ax157, half: 1.8, neckHalf: 1.15, footY: H(15.6), shoulderY: H(18.4), neckTopY: H(18.4), headRise: H(19.6) - H(18.4)};
  const f157 = front('w01-300', L157, [[H(3.95), C.white], [99, C.h157]], [
    {s: 2.97, w: 2.3, y: [0.05, 2.1], o: DOOR()},
    {s: 2.97, w: 2.3, y: [2.25, H(3.3)], o: SASH(4, 1), head: {spring: 2.6, segmental: true}},
    {s: 0.75, w: 0.7, y: [0.05, 2.0], o: DOOR()},
    {s: 5.1, w: 0.8, y: [0.05, 2.0], o: DOOR()},
    ...cells([0.75, 5.1], 0.7, [pair(2.3, 3.07)], SASH(3, 2)),
    ...up157.map((y): Win => ({s: ax157, w: 1.75, y, o: HATCH(), shutters: SH157})),
    ...cells(side157, 0.55, [pair(4.5, 5.3), pair(6.7, 7.6), pair(9.0, 9.8), pair(11.5, 12.3)], SASH(1, 2)),
  ], (t, F) => {
    puiFront(t, F, [[0.22, 0.3], [1.45, 0.65], [4.4, 0.45], [5.87, 0.3]], H(3.65), C.white, 0.3);
    // the white boards over each loading door
    for (const [, y1] of up157) slab(t, F.f, ax157, y1 + 0.05, 1.85, 0.25, 0.12, C.white, 0);
    // the oculi of the top floor
    for (const s of side157) { ringSlab(t, F.f, s, H(14.2), 0.22, 0.32, 0.1, C.white, 0); disc(t, F.f, s, H(14.2), 0.24, 0.06, C.dark, 0); }
    bell(t, F, g157, C.h157, {rim: 0.18, rimTop: H(18.4)});
    for (const s of [0.65, L157.L - 0.65]) footScroll(t, F, s, g157.footY, 1.25, H(16.6) - H(15.6), C.white);
    slab(t, F.f, ax157, H(18.4) - 0.05, 2.75, 0.3, 0.3, C.white, 0.05);
    ringSlab(t, F.f, ax157, H(17.0), 0.22, 0.32, 0.1, C.white, 0.17);
    disc(t, F.f, ax157, H(17.0), 0.24, 0.05, C.dark, 0.17);
  });

  // ---- 159: the cornice house, its balustrade and attic -------------------------------------------------------------------------
  const b159 = [1.19, 2.92];
  const f159 = front('w01-300', L159, [[H(1.4), C.hard], [99, C.h159]], [
    ...cells(b159, 1.1, [pair(0.15, 0.85)], SASH(2, 1)),
    ...cells(b159, 1.2, [pair(H(1.9), H(4.5))], SASH(2, 3)),
    {s: 4.77, w: 0.85, y: [H(1.5), H(4.3)], o: DOOR(H(3.8) - H(1.5))},
    ...cells([...b159, 4.69], 1.2, [pair(H(5.1), H(7.3)), pair(H(7.9), H(9.9)), pair(H(10.4), H(12.0))], SASH(2, 3)),
  ], (t, F) => {
    // the door case and the stoop
    for (const s of [4.17, 5.37]) slab(t, F.f, s, H(1.5), 0.3, H(4.8) - H(1.5), 0.14, C.white, 0);
    slab(t, F.f, 4.77, H(4.4), 1.6, H(4.8) - H(4.4), 0.2, C.white, 0);
    slab(t, F.f, 4.77, 0, 1.3, H(1.5), 1.2, C.hard, 0);
    // the entablature, the balustrade either side of the attic, the attic with its arched cap and hatch
    longBand(t, F, 0, L159.L, H(12.2), H(13.3), 0.12, C.white);
    longBand(t, F, 0, L159.L, H(13.3), H(13.8), 0.42, C.white);
    const a0 = 1.64, a1 = 3.94, ac = (a0 + a1) / 2;
    balustradeRun(t, F.f, 0.05, a0, H(13.8), {h: H(14.3) - H(13.8) + 0.05, col: C.white, out: 0.05, seg: 4, pitch: 0.3, post: 0.2});
    balustradeRun(t, F.f, a1, L159.L - 0.05, H(13.8), {h: H(14.3) - H(13.8) + 0.05, col: C.white, out: 0.05, seg: 4, pitch: 0.3, post: 0.2});
    slab(t, F.f, ac, H(13.8), a1 - a0, H(15.1) - H(13.8), 0.3, C.white, -0.2);
    poly(t, F.f, ac, H(15.1), [[-(a1 - a0) / 2 - 0.1, 0], [(a1 - a0) / 2 + 0.1, 0], [(a1 - a0) / 2 + 0.1, 0.12], [0.6, 0.32], [0, 0.38], [-0.6, 0.32], [-(a1 - a0) / 2 - 0.1, 0.12]], 0.4, C.white, -0.25);
    // the hoist hatch through the frieze and the attic (the cornice runs across it)
    slab(t, F.f, 2.87, H(12.95), 1.1, H(13.3) - H(12.95), 0.05, C.dark, 0.12);
    slab(t, F.f, 2.87, H(13.8) + 0.03, 1.1, H(14.3) - H(13.8) - 0.03, 0.05, C.dark, 0.1);
    // the chimney behind the balustrade
    slab(t, F.f, 0.8, H(13.8), 0.75, H(16.4) - H(13.8), 0.6, C.h165, -1.2);
  });

  // ---- 161: the white pui, the bell with white claws, the shuttered neck hatch -------------------------------------------------
  const b161 = [1.26, 3.16, 5.01];
  const g161: BellCrestSpec = {axis: 3.11, half: 2.1, neckHalf: 1.2, footY: H(14.25), shoulderY: H(16.8), neckTopY: H(16.8), headRise: H(17.4) - H(16.8)};
  const f161 = front('w01-300', L161, [[H(1.6), C.hard], [H(6.8), C.white], [99, C.h161]], [
    ...cells([2.9, 4.8], 1.0, [pair(0.2, 1.0)], SASH(2, 1)),
    {s: 1.26, w: 1.15, y: [H(1.75), H(4.4)], o: DOOR()},
    {s: 1.26, w: 1.15, y: [H(4.55), H(5.75)], o: SASH(2, 1)},
    {s: 4.01, w: 3.05, y: [H(2.1), H(6.0)], o: SHOP(2, [H(4.7) - H(2.1)])},
    ...cells(b161, 1.2, [pair(H(7.0), H(9.0)), pair(H(9.6), H(11.8)), pair(H(12.2), H(13.9))], SASH(2, 3)),
  ], (t, F) => {
    for (const [s, w] of [[0.38, 0.45], [2.16, 0.5], [5.73, 0.45]] as [number, number][]) slab(t, F.f, s, H(1.6), w, H(6.05) - H(1.6), 0.16, C.white, 0);
    longBand(t, F, 0, L161.L, H(6.05), H(6.5), 0.14, C.white);
    longBand(t, F, 0, L161.L, H(6.5), H(6.8), 0.32, C.white);
    slab(t, F.f, 1.26, 0, 1.4, H(1.75), 1.5, C.hard, 0);
    bell(t, F, g161, C.h161, {rim: 0.15, rimTop: H(16.8)});
    // white claws and pinnacles at the feet, the shoulder caps, the finial
    for (const s of [0.55, L161.L - 0.55]) { footScroll(t, F, s, g161.footY, 0.9, H(15.2) - H(14.25), C.white); slab(t, F.f, s, H(15.2), 0.3, 0.35, 0.3, C.white, -0.15); }
    slab(t, F.f, g161.axis, H(16.8) - 0.05, 2.75, 0.22, 0.3, C.white, 0.05);
    slab(t, F.f, g161.axis, H(17.4) - 0.05, 0.3, 0.45, 0.3, C.white, -0.1);
    faceWindow(t, F, g161.axis, H(14.65), 0.95, H(15.75) - H(14.65), 0.12, {c: C.green, width: 0.62});
  });

  // ---- 163: the black neck gable between white claws ----------------------------------------------------------------------------
  const b163 = [1.36, 3.16];
  const f163 = front('w01-300', L163, [[H(1.6), C.hard], [99, C.h163]], [
    ...cells(b163, 1.1, [pair(0.2, 1.0)], SASH(2, 1)),
    ...cells(b163, 1.25, [pair(H(1.72), H(4.4))], SASH(2, 3)),
    {s: 4.86, w: 0.8, y: [H(1.72), H(4.2)], o: DOOR(H(3.7) - H(1.72))},
    ...cells([...b163, 4.94], 1.25, [pair(H(5.0), H(7.1)), pair(H(7.9), H(9.4))], SASH(2, 3)),
  ], (t, F) => {
    // the Empire door case in its older surround, the stoop
    for (const s of [4.3, 5.42]) slab(t, F.f, s, H(1.65), 0.28, H(4.9) - H(1.65), 0.14, C.white, 0);
    slab(t, F.f, 4.86, H(4.5), 1.55, H(4.9) - H(4.5), 0.2, C.white, 0);
    slab(t, F.f, 4.86, 0, 1.2, H(1.65), 1.3, C.hard, 0);
      scrollNeckGable(t, F.f, {x0: 0.02, x1: L163.L - 0.02, axis: 3.05, neckHalf: 1.06, shoulderY: 9.7, clawTopY: 12.2, corniceY: 12.7, corniceH: 0.24, corniceHalf: 1.36, apexY: 13.6, crown: 'segment', thick: 0.45},
        {flush: true, brick: C.h163, stone: C.white, frame: C.frame, footY: 9.5, scroll: 0.3, wingTop: 0.28, crownHalf: 0.95, shell: true, lights: [{s: 3.05, w: 1.1, y: [9.72, 10.95], cols: 2, rows: 1, sill: C.white}]});
    for (const s of [2.24, 3.86]) slab(t, F.f, s, 9.75, 0.42, 1.2, 0.05, C.white, 0);
    // the white cartouche over the hatch
    disc(t, F.f, 3.05, 11.95, 0.4, 0.1, C.white, 0);
  });

  // ---- 165: the tall bell, its window across the foot -----------------------------------------------------------------------
  const b165 = [1.45, 3.1, 4.77], ax165 = 3.07;
  const g165: BellCrestSpec = {axis: ax165, half: 2.88, neckHalf: 1.25, footY: H(15.2), shoulderY: H(18.5), neckTopY: H(18.5), headRise: H(19.7) - H(18.5)};
  const win165: [number, number] = [H(15.0), H(16.6)];
  const f165 = front('w01-300', L165, [[H(4.0), C.white], [99, C.h165]], [
    {s: 0.95, w: 0.72, y: [0.75, H(3.4)], o: DOOR()},
    {s: 0.95, w: 0.72, y: [H(3.45), H(3.75)], o: SASH(1, 1)},
    {s: 3.65, w: 3.9, y: [0.75, H(3.7)], o: SHOP(4, [1.9])},
    ...cells(b165, 1.25, [pair(H(5.0), H(7.0)), pair(H(8.0), H(10.1)), pair(H(11.1), H(13.6))], SASH(2, 3)),
    {s: 3.12, w: 1.15, y: win165, o: SASH(2, 2), gable: true},
  ], (t, F) => {
    longBand(t, F, 0.2, L165.L, H(3.75), H(4.0), 0.14, C.white);
    for (const [s, w] of [[0.25, 0.3], [1.45, 0.3], [5.95, 0.25]] as [number, number][]) slab(t, F.f, s, 0, w, H(3.75), 0.14, C.white, 0);
    bell(t, F, g165, C.h165, {openings: [{s: 3.12, w: 1.15, y: win165}]});
    slab(t, F.f, 3.12, H(14.6), 1.25, win165[0] - H(14.6), 0.05, C.white, 0.05);
    // the sandstone parts: shoulder caps, scrolls at the feet, the crown's lip
    slab(t, F.f, ax165, H(18.5) - 0.05, 2.9, 0.28, 0.3, C.sand, 0.05);
    for (const s of [0.35, L165.L - 0.35]) footScroll(t, F, s, g165.footY, 0.55, 0.65, C.sand);
    slab(t, F.f, ax165, H(19.7) - 0.12, 0.5, 0.2, 0.3, C.sand, 0.05);
  });

  // ---- Oude Leliestraat 14: grey paint, the arched pui window, the bell top ---------------------------------------------------
  const g14: BellCrestSpec = {axis: 2.0, half: 1.55, neckHalf: 0.7, footY: 12.5, shoulderY: 14.6, neckTopY: 14.6, headRise: 0.7};
  const f14 = front('w04-204', L14, [[5.05, C.white], [99, C.ol14]], [
    {s: 1.1, w: 0.55, y: [0.3, 3.3], o: DOOR(2.6)},
    {s: 2.47, w: 1.85, y: [0.9, 3.55], o: SHOP(3), head: {spring: 3.0, segmental: true}},
    ...cells([1.15, 2.85], 1.1, [pair(5.15, 6.9), pair(7.3, 9.2)], SASH(2, 3)),
    {s: 2.0, w: 2.3, y: [9.8, 11.1], o: SASH(3, 2)},
    {s: 2.0, w: 0.5, y: [12.3, 12.85], o: SASH(1, 1), gable: true},
  ], (t, F) => {
    puiFront(t, F, [[0.15, 0.3], [3.85, 0.3]], 4.65, C.white, 0.4);
    bell(t, F, g14, C.ol14, {openings: [{s: 2.0, w: 0.5, y: [12.3, 12.85]}]});
    for (const s of [0.3, L14.L - 0.3]) footScroll(t, F, s, 12.45, 0.55, 0.95, C.white);
  });

  // ---- 12: the white pui with its mezzanine and awning, the bell top --------------------------------------------------------
  const g12: BellCrestSpec = {axis: 2.07, half: 1.45, neckHalf: 0.8, footY: 13.15, shoulderY: 14.9, neckTopY: 14.9, headRise: 1.1};
  const f12 = front('w04-204', L12, [[5.25, C.white], [99, C.olBrick]], [
    bay(0.325, 1.475, 2.8),
    {s: 2.15, w: 0.62, y: [0.5, 2.7], o: DOOR()},
    {s: 3.1, w: 0.58, y: [0.5, 2.7], o: DOOR()},
    {s: 1.0, w: 1.15, y: [3.7, 4.75], o: SASH(3, 2)},
    {s: 2.4, w: 0.95, y: [3.7, 4.75], o: SASH(3, 2)},
    {s: 3.55, w: 0.85, y: [3.7, 4.75], o: SASH(3, 2)},
    ...cells([0.98, 2.7], 0.98, [pair(6.2, 8.0), pair(9.1, 10.9)], SASH(2, 3)),
    {s: 2.07, w: 0.85, y: [12.25, 13.08], o: SASH(2, 2)},
  ], (t, F) => {
    puiFront(t, F, [[0.12, 0.24], [1.66, 0.3], [2.635, 0.3], [4.0, 0.24]], 4.9, C.white, 0.35, 3.45);
    fabricAwning(t, F, 0.15, L12.L - 0.3, 3.55, 1.1, 0.25, C.pale, C.dark);
    bell(t, F, g12, C.olBrick);
    for (const s of [0.4, L12.L - 0.4]) footScroll(t, F, s, 12.8, 0.7, 0.95, C.white);
  });

  // ---- 10: the dark green wooden shop, the pointed bell top -------------------------------------------------------------------
  const g10: BellCrestSpec = {axis: 1.97, half: 1.9, neckHalf: 0.85, footY: 12.6, shoulderY: 15.9, neckTopY: 15.9, headRise: 0.4};
  const f10 = front('w04-204', L10, [[5.1, C.green], [99, C.olBrick]], [
    bay(0.225, 3.675, 3.75), // both lights and the shop door between them; the green posts, transom lights and fascia stay
    {s: 1.95, w: 3.6, y: [3.95, 4.65], o: SHOP(4, [], C.green)},
    ...cells([1.1, 2.78], 1.1, [pair(5.6, 7.9)], SASH(2, 3)),
    {s: 1.95, w: 2.0, y: [9.0, 10.6], o: SASH(3, 2)},
    {s: 1.95, w: 1.0, y: [12.4, 13.4], o: SASH(2, 2), gable: true},
  ], (t, F) => {
    puiFront(t, F, [[0.08, 0.16], [3.86, 0.16]], 4.8, C.green, 0.3);
    // BAG's front of 10 stands a few cm before the crop's line: the bell 12 cm out clears the shell's gable end
    bell(t, F, g10, C.olBrick, {openings: [{s: 1.95, w: 1.0, y: [12.4, 13.4]}], out: 0.12});
  });

  // ---- 8: the white pui, the wide neck of 1848 --------------------------------------------------------------------------------
  const f8 = front('w04-204', L8, [[5.05, C.white], [99, C.ol8]], [
    {s: 0.78, w: 0.62, y: [0.6, 3.1], o: DOOR()},
    {s: 0.78, w: 0.62, y: [3.15, 3.45], o: SASH(1, 1)},
    bay(1.935, 3.385, 3.6),
    {s: 1.21, w: 1.3, y: [3.7, 4.6], o: SASH(3, 1)},
    {s: 2.7, w: 1.35, y: [3.7, 4.6], o: SASH(3, 1)},
    ...cells([1.09, 2.84], 1.2, [pair(5.75, 7.6), pair(8.4, 10.05)], SASH(2, 3)),
  ], (t, F) => {
    puiFront(t, F, [[0.14, 0.26], [1.6, 0.4], [3.85, 0.26]], 4.7, C.white, 0.35);
    neckGable(t, proud(F.f), {x0: 0.05, x1: L8.L - 0.05, axis: 1.97, neckHalf: 1.45, shoulderY: 10.4, clawTopY: 11.8, corniceY: 13.0,
      corniceH: 0.22, corniceHalf: 1.55, apexY: 14.1, crown: 'segment', thick: 0.35, footScroll: false}, {wall: C.ol8, trim: C.white, neck: C.ol8});
    faceWindow(t, F, 1.96, 10.75, 0.95, 12.35 - 10.75, 0.05);
  });

  // ---- 6: the brown wooden shop, the cornice ---------------------------------------------------------------------------------
  const f6 = front('w04-204', L6, [[3.6, C.h157], [99, C.ol8]], [
    bay(0.505, 2.455, 3.0),
    {s: 3.08, w: 0.78, y: [0.3, 3.0], o: DOOR()},
    ...cells([1.18, 3.06], 1.15, [pair(3.95, 5.6)], SASH(2, 3)),
    {s: 1.0, w: 0.8, y: [6.0, 7.6], o: SASH(1, 2)},
    {s: 2.16, w: 1.2, y: [6.0, 7.6], o: SASH(2, 2)},
    {s: 3.28, w: 0.78, y: [6.0, 7.6], o: SASH(1, 2)},
  ], (t, F) => {
    longBand(t, F, 0, L6.L, 3.2, 3.6, 0.16, C.h157);
    longBand(t, F, 0, L6.L, 8.2, 8.5, 0.12, C.white);
    longBand(t, F, 0, L6.L, 8.5, 9.0, 0.45, C.white);
  });

  // ---- 4: the white pui, segmental heads, the cornice and the hoist dormer ----------------------------------------------------
  const f4 = front('w04-204', L4, [[3.4, C.white], [99, C.h161]], [
    {s: 0.84, w: 0.6, y: [0.4, 2.6], o: DOOR()},
    {s: 2.49, w: 2.25, y: [0.5, 2.8], o: SHOP(4, [1.5])},
    ...cells([0.89, 2.07, 3.22], 0.82, [pair(3.9, 5.5), pair(6.2, 7.7)], SASH(2, 2), 0.2),
  ], (t, F) => {
    puiFront(t, F, [[0.1, 0.2], [1.25, 0.2], [4.02, 0.2]], 3.0, C.white, 0.4);
    longBand(t, F, 0, L4.L, 8.1, 8.4, 0.12, C.white);
    longBand(t, F, 0, L4.L, 8.4, 8.9, 0.45, C.white);
    dormer(t, F, 2.0, 8.9, 1.5, 1.3, C.white, 1.0);
  });

  const pandCol: Col[] = [C.h155, C.h155, C.h157, C.h159, C.h161, C.h163, C.h165, C.ol14, C.olBrick, C.olBrick, C.ol8, C.ol8, C.h161];
  const near = (x: number, z: number) => {
    let best = 0, bd = Infinity;
    rings.forEach((r, i) => r.forEach((p, k) => {
      const q = r[(k + 1) % r.length], dx = q[0] - p[0], dz = q[1] - p[1], L2 = dx * dx + dz * dz || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / L2)), d = Math.hypot(x - p[0] - t * dx, z - p[1] - t * dz);
      if (d < bd) { bd = d; best = i; }
    }));
    return best;
  };
  const fronts = [f155, f157, f159, f161, f163, f165, f14, f12, f10, f8, f6, f4];
  const lines: Line[] = [L155, L157, L159, L161, L163, L165, L14, L12, L10, L8, L6, L4];
  const exposed = (w: {n: P2; cx: number; cz: number}) => lines.some(F => w.n[0] * F.N[0] + w.n[1] * F.N[1] > 0.95 && Math.abs((w.cx - F.A[0]) * F.N[0] + (w.cz - F.A[1]) * F.N[1]) < 0.6);
  for (const F of fronts) for (const seg of F.segs) seg.wins = seg.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.h155,
    roof: C.slate,
    ledge: C.white,
    setbackAbove: 99,
    setbackColour: C.h155,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => pandCol[near(w.cx, w.cz)],
    // the shell's gable ends over the fronts, where they show beside a bell or neck, are the roof slopes seen end on
    shellWallFor: s => {
      const r = s.rings[0];
      if (Math.min(...r.map(p => p[1])) < 5) return undefined;
      return lines.some(F => r.every(p => Math.abs((p[0] - F.A[0]) * F.N[0] + (p[2] - F.A[1]) * F.N[1]) < 0.3)) ? C.slate : undefined;
    },
    plain: w => partyWall(w) || !exposed(w) || w.len < 1.2,
  });
}
