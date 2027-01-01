import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, retailBay, roofSlope, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {clipSlab, houseShells, isParty} from './canal-ensemble-kit';
import {bellGable, gableSeat, scrollNeckGable} from './canal-gables';
import {stoop} from './canal-front-kit';
import source from './oudezijds-achterburgwal-74-82-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Oudezijds Achterburgwal 74-82 canal row and Oudezijds Voorburgwal 101 (six canal houses on six BAG pands, Rijksmonumenten
 * 94, 96, 97, 98, 99 and 6055; anchored at BAG 0363100012178290). BAG pand index (bagId first, then extraBagIds) and address,
 * south to north along the canal: 4 = #82, 2 = #80, 0 = #78A + Voorburgwal 101 (a through-lot, cut at 18 m from the canal;
 * its Voorburgwal half is drawn as pand 6), 1 = #78, 3 = #76 (reaching back to the Stoofsteeg), 5 = #74 (the Stoofsteeg
 * corner). The canal front faces bearing 123; s runs from #82's south corner, y from the pavement.
 *
 * Re-review 2026-12-09 (lane mon-oldlane-ensembles-20261209; the first pass on lane centrum-ensembles-20261208 was rejected:
 * it put the Rectorswoning's number on #76, drew a tenant's sign band as facade and kept 3DBAG's jumbled roofs). The
 * canal front is laid out from the Gemeente Amsterdam panoramas b_20250114_1026_Track06_Sphere_00130 (January 2025,
 * leaf-off, across the canal 19 m away, CC BY 4.0) rectified onto the whole 36.85 m front at 47 px/m and read on a metre grid,
 * with _00127 for the Rectorswoning (a lamp hides it in _00130) and _00132 for #76 and #74 (a tree trunk at s 30). The house
 * lines in the photo fall within 0.2 m of BAG's. BAG draws the fronts up to 0.36 m in and out of each other and #80's stoop
 * as a 0.8 m jut: the fronts are laid on one line and the stoop drawn as a stoop. Register texts read first:
 *  - #82 (s 0..5.57, RM 99, "benedenhelft 2e helft 17e eeuw, bovenhelft 2e helft 19e eeuw"): brown brick over a cream
 *    souterrain (a light and a door), the bel-etage door up the stoop and two windows, three storeys of three white-framed
 *    bays, the cream frieze with four consoles and the cornice to 15.3, the mansard and its pedimented dormer;
 *  - #80 (5.57..11.29, RM 98, "pilaster-halsgevel (1651, later versoberde top). Festoenen, jaartalsteen"): orange-brown brick
 *    over a cream base, the dark-framed pui (two windows, the door up the stoop), two storeys of three bays, the festoons and
 *    date stone between them, the gable-foot band and the concave neck gable with its flat later top, window and hoist door;
 *  - #78A (11.29..18.47, RM 97, "achterhuis van Oude Zijds Voorburgwal 101. Gevel (XVIIIb) onder XIX vernieuwde rechte
 *    lijst"): a grey plinth with the souterrain door, three storeys of three tall white-framed sashes, the plastered frieze
 *    and the straight cornice at 14.25;
 *  - #78 (18.47..26.06, RM 96, "Rectorswoning ... verbouwd tot pakhuis ... pakhuisgevel onder zware ingezwenkte hals"): the
 *    stack of loft openings on the axis between white lintels (railings across three), two side bays of small dark-framed
 *    windows with red curtains, three ground doors, and the heavy concave neck with white edges, shoulder blocks and crest;
 *  - #76 (26.06..31.12, no register text): the white-painted pui (entrance, door, three red-lit lights), two storeys of three
 *    bays, the string course and two tablets, the neck gable with white claws, its window and oval cartouche;
 *  - #74 (31.12..36.85, RM 94, "hoekhuis met ingezwenkte halsgevel (derde kwart achttiende eeuw)"): the white pui of five
 *    red-light doors and lights, two storeys of three bays and the concave neck gable with white edges and its window.
 * The Voorburgwal front of #101 (RM 6055, "zeer zware rijkgekuifde klokgevel (begin XVIIIc). Gesneden deurpartij") is read
 * from recording_2025-06-16_06-42-40_02075 and TMX7316010203-002930_pano_0005_000008 across the Voorburgwal, columns from
 * b_20250114_1026_Track02_Sphere_00089 (its upper storeys read short in that frame): the grey souterrain, the bel-etage, the
 * door in its white surround up the stoop, two storeys of three bays and the bell gable with white scrolls and crest.
 * The Stoofsteeg sides of #74 and #76 are seen by no panorama (none in the alley; the canal ones see the houses across it):
 * they carry the canal storey grid of their houses, the ground storey plain. The back walls face closed courts no panorama
 * reaches (an inferred sash grid, as the precedents); party walls and the side walls against the neighbours plain. Roofs:
 * each house redrawn whole from its BAG footprint (`houseShells`), a saddle from the cornice or gable shoulder, the gables
 * standing in front; #78A and #101 each over their half of the through-lot, joined by the flat link at 10.8 m.
 * Not drawn: the gable carving, festoon and cartouche relief (flat panels and solids carry the outline), the foot volutes of
 * #74 and #76 and the crest ornament of #74, wall anchors, house numbers, the lamp brackets,
 * and the tenants' signs and neon lettering (temporary).
 * Kit limits: hand-block openings are rectangles (the arched souterrain openings of #82 are square-headed), neckGable claws
 * are one concave curve (no scrolls or pilasters on them), and the bell outline is the kit's concave sweep, not the convex
 * swell of a klokgevel's lower sides.
 */
const C = {
  brick: 'brick',
  red: 'red',
  pink: 'pink',
  charcoal: 'greyBrick',
  cream: 'blue',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  darkFrame: 'green',
  dark: 'dark',
  curtain: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 3, frame: Col = C.frame, back?: Col): OpenOpts =>
  ({depth: 0.17, edge: 0.08, bar: 0.05, frame, cols, rows, ...slimSash(cols, rows), ...(back ? {back} : {})});
/** a door; `bars` are transom heights over its foot */
const DOOR = (bars: number[] = [], back: Col = C.dark, frame: Col = C.frame): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame, bars, back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => cols.map(s => ({s, w, y, o})));
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/** the Achterburgwal canal front line: from #82's south corner to #74's corner on the Stoofsteeg (s runs from A) */
const A: P2 = [8.33, 20.84], B: P2 = [28.813, -9.793];
const U = norm2(B[0] - A[0], B[1] - A[1]);
const N: P2 = [-U[1], U[0]];
const LEN = 36.85;
/** the Oudezijds Voorburgwal front of the through-lot (#101): s from its north-east corner */
const OA: P2 = [-14.39, -10.21], OB: P2 = [-18.74, -4.6];
const OU = norm2(OB[0] - OA[0], OB[1] - OA[1]);
const ON: P2 = [-OU[1], OU[0]];
/** the depth (from the canal line) where the through-lot is cut into its canal house (#78A) and its Voorburgwal house (#101) */
const CUT = 18.0;
/** the BAG pand index given to the Voorburgwal half of pand 0 */
const OZV = 6;

/** A light on a gable solid (it stands before the wall plane): frame bars round a dark pane. */
function gableLight(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, out = 0, mull = 0, frame: Col = C.frame, back: Col = C.dark) {
  const e = 0.08;
  slab(b, F.f, s, y0 + e, w - 2 * e, y1 - y0 - 2 * e, 0.06, back, out);
  for (const t of [s - w / 2 + e / 2, s + w / 2 - e / 2]) slab(b, F.f, t, y0, e, y1 - y0, 0.1, frame, out);
  for (const y of [y0, y1 - e]) slab(b, F.f, s, y, w - 2 * e, e, 0.1, frame, out);
  for (let k = 1; k <= mull; k++) slab(b, F.f, s - w / 2 + (w * k) / (mull + 1), y0 + e, 0.06, y1 - y0 - 2 * e, 0.1, frame, out);
}

/** An oval outline (for the cartouche of #76). */
const oval = (cx: number, cy: number, rx: number, ry: number, n = 16): [number, number][] =>
  Array.from({length: n}, (_, k) => [cx + rx * Math.cos((2 * Math.PI * k) / n), cy + ry * Math.sin((2 * Math.PI * k) / n)] as [number, number]);

/**
 * A ring snapped onto a street line: corners within (-0.45, 0.3) m of the line move onto it (BAG draws these fronts a few
 * decimetres in and out of each other), corners further out (the 0.8 m stoop jut of #80) are dropped, and of the corners on
 * the line only the two ends stay (houseShells rounds corners to the millimetre, and a front a fraction of a millimetre off
 * its own line gets cut into two walls by the body clip; keizersgracht-208-216).
 */
function onStreet(r0: number[][], a: P2, u: P2, n: P2): {ring: P2[]; street: {a: P2; n: P2}} {
  const outOf = (p: P2) => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
  const sOf = (p: P2) => (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1];
  const snapped = r0.map(p => [p[0], p[1]] as P2).filter(p => outOf(p) < 0.3)
    .map(p => (outOf(p) > -0.45 ? [a[0] + u[0] * sOf(p), a[1] + u[1] * sOf(p)] as P2 : p))
    .map(p => [r3(p[0]), r3(p[1])] as P2)
    .filter((p, i, all) => { const q = all[(i + 1) % all.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.02; });
  const front = snapped.filter(p => Math.abs(outOf(p)) < 0.01);
  if (front.length < 2) return {ring: snapped, street: {a, n}};
  const lo = front.reduce((m, p) => (sOf(p) < sOf(m) ? p : m)), hi = front.reduce((m, p) => (sOf(p) > sOf(m) ? p : m));
  const v = norm2(hi[0] - lo[0], hi[1] - lo[1]);
  return {ring: snapped.filter(p => p === lo || p === hi || Math.abs(outOf(p)) >= 0.01), street: {a: lo, n: [-v[1], v[0]]}};
}

export function buildOudezijdsAchterburgwal7482(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  // pand 0 is a through-lot: #78A on the canal (RM 97, "achterhuis van Oude Zijds Voorburgwal 101") and #101 on the
  // Voorburgwal (RM 6055), joined by a low link; it is cut at CUT m from the canal and its Voorburgwal half drawn as pand OZV
  const depthOf = (p: [number, number]) => -((p[0] - A[0]) * N[0] + (p[1] - A[1]) * N[1]);
  const ring0 = raw0.nativeRings[0].map(p => [p[0], p[1]] as [number, number]);
  const canal0 = clipSlab(ring0, depthOf, -1, CUT)[0][0], ozv0 = clipSlab(ring0, depthOf, CUT, 60)[0][0];
  const rings: number[][][] = [];
  const streets: {a: P2; n: P2}[] = [];
  raw0.nativeRings.forEach((r, k) => {
    const s = onStreet(k === 0 ? canal0 : r, A, U, N);
    rings[k] = s.ring;
    streets[k] = s.street;
  });
  const oz = onStreet(ozv0, OA, OU, ON);
  rings[OZV] = oz.ring;
  streets[OZV] = oz.street;
  // a gable's seat on its house, 0.3 m past the party lines, on the canal front and on the Voorburgwal one
  const seatOn = (o: P2, u: P2) => (s0: number, s1: number, y: number) => gableSeat([o[0] + u[0] * (s0 - 0.3), o[1] + u[1] * (s0 - 0.3)], [o[0] + u[0] * (s1 + 0.3), o[1] + u[1] * (s1 + 0.3)], y);
  const seat = seatOn(A, U), seatOzv = seatOn(OA, OU);
  // the gabled houses' roofs run back from the street (across), and stop behind their gables
  const roofs = houseShells(feet, raw0.surfacePand, rings, {a: A, n: N}, {
    0: {depth: 15.0, eaves: 14.25, ridge: 16.0, run: 4.0, rear: 10.8, street: streets[0]},
    [OZV]: {depth: 15.0, eaves: 12.85, ridge: 15.6, rear: 10.8, street: streets[OZV], across: true, steps: [seatOzv(0, 7.1, 12.3)]},
    1: {depth: 12.5, eaves: 13.6, ridge: 16.6, street: streets[1], across: true, steps: [seat(18.47, 26.06, 12.6)]},
    2: {depth: 8.0, eaves: 12.65, ridge: 15.4, rear: 11.9, street: streets[2], across: true, steps: [seat(5.57, 11.29, 12.6)]},
    3: {depth: 6.0, eaves: 9.9, ridge: 11.9, rear: 9.9, street: streets[3], across: true, steps: [seat(26.06, 31.12, 9.8)]},
    4: {depth: 13.0, eaves: 15.3, ridge: 17.8, run: 2.0, rear: 10.0, street: streets[4]},
    5: {depth: 9.0, eaves: 9.95, ridge: 12.0, street: streets[5], across: true, steps: [seat(31.12, LEN, 9.85)]},
  });
  const partyWall = isParty(roofs.party);
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: roofs.surfaces};

  const C82 = [1.17, 2.9, 4.64];
  const C80 = [6.85, 8.7, 10.43];
  const C78A = [13.02, 15.1, 17.14];
  const C76 = [27.23, 28.75, 30.33];
  const C74 = [32.4, 34.13, 35.9];
  const fCanal: Front = {
    tag: 'w02-123',
    a: A,
    b: B,
    n: N,
    ownEdge: true,
    joinSplit: true,
    segs: [
      { // #82: the cream souterrain, the bel-etage door up the stoop and two windows, three storeys of three bays
        s: [0, 5.57],
        bands: [[1.95, C.cream], [99, C.pink]],
        wins: [
          {s: 2.97, w: 1.0, y: [0.2, 1.45], o: SASH(2, 1, C.frame, C.dark)},
          {s: 4.58, w: 0.95, y: [0.05, 1.5], o: DOOR()},
          {s: 1.17, w: 1.25, y: [2.05, 4.85], o: DOOR([2.0])},
          ...cells([2.9, 4.64], 1.05, [[2.25, 4.75]], SASH(2, 2)),
          ...cells(C82, 1.15, [[5.85, 8.15], [8.95, 10.95], [11.85, 13.75]], SASH(2, 2)),
        ],
      },
      { // #80: the cream base and souterrain door, the dark pui (two windows, the door up the stoop), two storeys of three bays
        s: [5.57, 11.29],
        bands: [[2.05, C.cream], [99, C.red]],
        wins: [
          {s: 6.85, w: 0.95, y: [0.05, 1.5], o: DOOR()},
          {s: 8.75, w: 0.95, y: [0.3, 1.5], o: SASH(2, 2, C.dark, C.dark)},
          {s: 6.94, w: 1.35, y: [2.3, 5.0], o: SASH(2, 3, C.darkFrame)},
          {s: 8.78, w: 1.3, y: [2.3, 5.0], o: SASH(2, 3, C.darkFrame)},
          {s: 10.48, w: 1.2, y: [2.2, 5.0], o: DOOR([2.1], C.dark, C.darkFrame)},
          ...cells(C80, 1.15, [[6.65, 8.7]], {...SASH(2, 3), edge: 0.1}),
          ...cells(C80, 1.15, [[9.85, 11.4]], {...SASH(2, 2), edge: 0.1}),
        ],
      },
      { // #78A: the grey plinth and souterrain door, three storeys of three tall bays, the plastered frieze
        s: [11.29, 18.47],
        bands: [[2.25, C.plinth], [12.8, C.brick], [99, C.cream]],
        wins: [
          {s: 12.37, w: 1.2, y: [0.05, 1.6], o: DOOR()},
          ...cells(C78A, 1.4, [[2.5, 5.55]], SASH(2, 4)),
          ...cells(C78A, 1.4, [[6.35, 9.0], [9.8, 12.1]], SASH(2, 3)),
        ],
      },
      { // #78 Rectorswoning: the stack of loft openings on the axis, two side bays of small dark-framed windows, ground doors
        s: [18.47, 26.06],
        bands: [[99, C.brick]],
        wins: [
          // the two wide ground doors are Love Boutique's shop: open retail bays (live retail, 2D sweep 2026-12-18)
          // positions and widths from the street photo (narrow fronts, PR 853); the second bay's head from the awnings lane (PR 1074)
          retailBay(20.18, 1.4, [0.05, 2.6]),
          retailBay(22.43, 1.66, [0.05, 3.05]),
          {s: 24.75, w: 0.75, y: [0.05, 2.4], o: DOOR([], C.dark, C.darkFrame)},
          ...cells([22.3], 1.45, [[3.15, 5.75], [6.4, 9.25], [10.15, 11.9]], SASH(2, 3, C.darkFrame)),
          ...cells([19.9, 24.6], 0.95, [[4.25, 5.8], [7.6, 9.25], [10.9, 11.9]], SASH(2, 2, C.darkFrame, C.curtain)),
        ],
      },
      { // #76: the cream pui (the entrance, the door, three red-lit lights over them), two storeys of three bays
        s: [26.06, 31.12],
        bands: [[4.45, C.cream], [99, C.charcoal]],
        wins: [
          {s: 27.95, w: 2.3, y: [0.1, 2.6], o: {...DOOR([], C.dark, C.frame), cols: 2}},
          {s: 30.37, w: 1.0, y: [0.1, 2.6], o: DOOR()},
          ...cells(C76, 0.95, [[3.0, 3.85]], SASH(2, 1, C.frame, C.curtain)),
          ...cells(C76, 1.0, [[5.25, 6.9], [7.95, 9.25]], SASH(2, 2)),
        ],
      },
      { // #74: the cream pui of five red-light doors and lights, two storeys of three bays
        s: [31.12, LEN],
        bands: [[4.45, C.cream], [99, C.pink]],
        wins: [
          ...[32.32, 33.23, 34.13, 35.04, 35.93].map((s, k) => ({s, w: 0.72, y: [0.35, 2.15] as [number, number], o: DOOR([], k === 0 ? C.curtain : C.dark)})),
          ...cells([32.32, 33.23, 34.13, 35.04, 35.93], 0.72, [[2.8, 4.1]], SASH(2, 2, C.frame, C.curtain)),
          ...cells(C74, 1.2, [[5.15, 7.35]], SASH(2, 3)),
          ...cells(C74, 1.2, [[7.9, 9.5]], SASH(2, 2)),
        ],
      },
    ],
    extra: (tools, F) => {
      // #82: the stoop landing, the pui cornice, the frieze with its consoles and the cornice, the pedimented dormer
      // the landing before the double door, its flight down south along the front past the souterrain light, iron rails
      // (recording_2025-06-30_05-16-46_01587, June 2025)
      stoop(tools, F.f, {t0: 0.15, t1: 1.95, top: 2.0, depth: 1.3, flights: [{t: 1.95, dir: 1, n: 6}], stone: C.plinth, rail: C.flatRoof});
      longBand(tools, F, 0, 5.57, 4.9, 5.12, 0.12, C.stone);
      longBand(tools, F, 0, 5.57, 13.95, 14.75, 0.06, C.stone);
      for (const t of [0.3, 2.03, 3.77, 5.3]) slab(tools, F.f, t, 14.05, 0.22, 0.7, 0.25, C.stone, 0);
      longBand(tools, F, 0, 5.57, 14.75, 15.3, 0.45, C.stone);
      slab(tools, F.f, 2.85, 15.3, 1.8, 1.75, 1.6, C.stone, -1.75);
      poly(tools, F.f, 2.85, 17.05, [[-1.05, 0], [1.05, 0], [0, 0.6]], 0.5, C.stone, -0.6);
      gableLight(tools, F, 2.85, 1.1, 15.5, 16.85, -0.15, 1);
      // #80: the stoop, the pui head, the string course, the festoons and the date tablet, the gable foot band, the neck
      // gable with its flat-topped head (the "later versoberde top"), its window and the hoist door
      // the landing before the door, its flight down north along the front over the souterrain window, a rail (01586)
      stoop(tools, F.f, {t0: 9.75, t1: 11.25, top: 2.2, depth: 1.1, flights: [{t: 9.75, dir: -1, n: 6}], stone: C.plinth, rail: C.flatRoof});
      longBand(tools, F, 5.6, 11.29, 5.0, 5.3, 0.1, C.darkFrame);
      longBand(tools, F, 5.57, 11.29, 6.15, 6.4, 0.1, C.stone);
      for (const t of [6.85, 10.43]) slab(tools, F.f, t, 9.05, 0.95, 0.45, 0.08, C.stone, 0);
      slab(tools, F.f, 8.72, 9.1, 0.85, 0.35, 0.06, C.stone, 0);
      longBand(tools, F, 5.57, 11.29, 12.38, 12.62, 0.14, C.stone);
      bellGable(tools, F.f, {x0: 5.59, x1: 11.27, axis: 8.6, neckHalf: 1.22, shoulderY: 12.7, clawTopY: 15.6, corniceY: 16.35, corniceH: 0.16, corniceHalf: 1.36, apexY: 16.6, thick: 0.45},
        {flush: true, brick: C.red, stone: C.stone, frame: C.frame, footY: 12.6, band: 0.12, headIn: 0.1, feet: {kind: 'scroll', r: 0.14},
          lights: [{s: 8.6, w: 1.15, y: [12.85, 13.85], cols: 2, rows: 1, sill: C.stone}, {s: 8.6, w: 0.75, y: [14.6, 15.35], cols: 1, sill: C.stone}]});
      drawHoistBeam(tools, F, 8.6, 15.75, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      // #78A: the cornice over the plastered frieze
      longBand(tools, F, 11.29, 18.47, 13.95, 14.25, 0.3, C.stone);
      // #78: the white lintels of the loft stack, the side-window sills, the shoulder blocks, the neck gable and its top light
      for (const [y0, y1, w] of [[5.8, 6.35, 1.75], [9.3, 10.05, 1.75], [12.0, 12.5, 1.75], [14.3, 14.8, 1.75], [16.3, 16.65, 1.4]]) {
        slab(tools, F.f, 22.3, y0, w, y1 - y0, 0.08, C.stone, 0);
      }
      // the iron railings across the three upper loft doors (two rails and three bars each)
      for (const y0 of [6.4, 10.15, 12.85]) {
        for (const y of [y0 + 0.05, y0 + 0.95]) slab(tools, F.f, 22.3, y, 1.6, 0.05, 0.06, C.dark, 0);
        for (const t of [21.6, 22.3, 23.0]) slab(tools, F.f, t, y0 + 0.05, 0.04, 0.95, 0.05, C.dark, 0);
      }
      for (const s of [19.9, 24.6]) for (const y of [4.25, 7.6, 10.9]) slab(tools, F.f, s, y - 0.12, 1.1, 0.12, 0.1, C.stone, 0);
      bellGable(tools, F.f, {x0: 18.49, x1: 26.04, axis: 22.3, neckHalf: 1.32, shoulderY: 13.6, clawTopY: 16.9, corniceY: 17.6, corniceH: 0.3, corniceHalf: 1.6, apexY: 18.3, thick: 0.45},
        {flush: true, brick: C.brick, stone: C.stone, frame: C.darkFrame, footY: 12.6, band: 0.2, feet: {kind: 'carved', w: 1.15, h: 1.05}, crest: {kind: 'palmette', h: 0.7},
          lights: [{s: 22.3, w: 1.45, y: [12.85, 14.25], cols: 2, rows: 2, glass: C.curtain}, {s: 22.3, w: 0.95, y: [14.95, 16.25], cols: 2, rows: 1, glass: C.curtain}]});
      drawHoistBeam(tools, F, 22.3, 17.0, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      // #76: the pui cornice, the string course and its two tablets, the gable foot band, the neck gable with white claws,
      // its light and the oval cartouche
      longBand(tools, F, 26.06, 31.12, 4.45, 4.75, 0.15, C.stone);
      longBand(tools, F, 26.06, 31.12, 7.0, 7.3, 0.06, C.stone);
      for (const t of [27.23, 30.33]) slab(tools, F.f, t, 7.4, 0.9, 0.4, 0.06, C.stone, 0);
      longBand(tools, F, 26.06, 31.12, 9.45, 9.85, 0.1, C.stone);
      scrollNeckGable(tools, F.f, {x0: 26.08, x1: 31.1, axis: 28.7, neckHalf: 1.0, shoulderY: 9.95, clawTopY: 11.7, corniceY: 12.75, corniceH: 0.24, corniceHalf: 1.22, apexY: 13.6, crown: 'segment', thick: 0.45},
        {flush: true, brick: C.charcoal, stone: C.stone, frame: C.frame, footY: 9.8, scroll: 0.24, wingTop: 0.16, ledge: false, crownHalf: 1.05, tympanum: C.charcoal,
          lights: [{s: 28.7, w: 1.0, y: [10.1, 11.05], cols: 2, rows: 1, sill: C.stone}]});
      poly(tools, F.f, 0, 0, oval(28.7, 11.85, 0.42, 0.52), 0.12, C.stone, 0);
      poly(tools, F.f, 0, 0, oval(28.7, 11.85, 0.27, 0.36), 0.16, C.curtain, 0);
      // #74: the pui cornice and the neck gable with its white edge and light
      longBand(tools, F, 31.12, LEN, 4.3, 4.55, 0.15, C.stone);
      bellGable(tools, F.f, {x0: 31.14, x1: 36.82, axis: 34.1, neckHalf: 1.12, shoulderY: 10.0, clawTopY: 11.9, corniceY: 12.35, corniceH: 0.24, corniceHalf: 1.42, apexY: 13.25, thick: 0.45},
        {flush: true, brick: C.pink, stone: C.stone, frame: C.frame, footY: 9.85, band: 0.2, feet: {kind: 'carved', w: 1.0, h: 1.0}, crest: {kind: 'palmette', h: 0.45},
          lights: [{s: 34.1, w: 1.2, y: [10.1, 11.2], cols: 1, sill: C.stone}]});
      drawHoistBeam(tools, F, 34.1, 11.9, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
    },
  };

  // the Voorburgwal front of #101 (s from its north-east corner): the grey souterrain, the bel-etage, two storeys of three
  // bays, the carved door surround up the stoop, the bell gable with white scrolls at its feet and its crest
  const fOzv: Front = {
    tag: 'w03-308',
    a: OA,
    b: OB,
    n: ON,
    ownEdge: true,
    joinSplit: true,
    segs: [{
      s: [-0.2, 7.2],
      bands: [[1.9, C.plinth], [99, C.brick]],
      wins: [
        ...cells([1.35, 3.55], 0.9, [[0.25, 1.15]], SASH(2, 1, C.frame, C.dark)),
        ...cells([1.35, 3.55], 1.35, [[2.3, 5.3]], SASH(3, 4)),
        {s: 5.75, w: 1.05, y: [1.75, 5.25], o: DOOR([2.15])},
        ...cells([1.35, 3.55, 5.75], 1.3, [[6.2, 9.05]], SASH(3, 4)),
        ...cells([1.35, 3.55, 5.75], 1.3, [[9.8, 11.6]], SASH(3, 3)),
      ],
    }],
    extra: (tools, F) => {
      // the landing, shared in the photo with #103's, its flight down north along the front, iron rails (01747)
      stoop(tools, F.f, {t0: 4.95, t1: 7.1, top: 1.75, depth: 1.3, flights: [{t: 4.95, dir: -1, n: 5}], stone: C.plinth, rail: C.flatRoof});
      for (const t of [5.03, 6.47]) slab(tools, F.f, t, 1.75, 0.3, 3.65, 0.12, C.stone, 0);
      slab(tools, F.f, 5.75, 5.4, 2.0, 0.35, 0.25, C.stone, 0);
      bellGable(tools, F.f, {x0: 0.02, x1: 7.08, axis: 3.55, neckHalf: 1.32, shoulderY: 12.85, clawTopY: 15.8, corniceY: 16.35, corniceH: 0.3, corniceHalf: 1.62, apexY: 17.45, thick: 0.45},
        {flush: true, brick: C.brick, stone: C.stone, frame: C.frame, footY: 12.3, band: 0.24, feet: {kind: 'carved', w: 1.5, h: 1.15}, crest: {kind: 'palmette', h: 1.15},
          lights: [{s: 3.55, w: 1.45, y: [12.45, 14.2], cols: 2, rows: 2, sill: C.stone}]});
    },
  };

  // Stoofsteeg (no panorama reaches the alley; the corner panoramas see the houses across it): the storey grid of the
  // canal fronts of #74 and #76 carried round, the ground storey left plain
  const facesStoof = (w: {n: P2; cx: number; cz: number}) => w.n[0] * U[0] + w.n[1] * U[1] > 0.9 && w.cz < -8 && w.cx > 13;
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    partyWall(w) || w.len < 2.5 || w.yt - w.yb < 3.4 || (Math.abs(w.n[0] * U[0] + w.n[1] * U[1]) > 0.9 && !facesStoof(w));
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    if (facesStoof(w)) {
      const rows = ([[5.2, 7.3], [7.9, 9.4]] as [number, number][]).filter(y => y[1] < w.yt - 0.4);
      return {bands: [[99, w.cx > 20.5 ? C.pink : C.charcoal]], rows: rows.map(y => ({y, pitch: 2.4, w: 1.0, o: {...SASH(2, 2), depth: 0.10}}))};
    }
    // the back walls on closed courts (no panorama): an inferred sash grid, as the precedents
    const rows = ([[3.0, 5.0], [6.6, 8.4], [9.2, 11.0], [11.8, 13.4]] as [number, number][]).filter(y => y[1] < w.yt - 0.6 && y[0] > w.yb + 0.5);
    return {bands: [[99, C.brick]], rows: rows.map(y => ({y, pitch: 2.6, w: 1.05, o: {...SASH(2, 2), depth: 0.10}}))};
  };

  // houseShells splits a front wall at its neighbours' roof corners: an opening across such a split is one window cut on both pieces
  for (const f of [fCanal, fOzv]) for (const g of f.segs) g.wins = g.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal, fOzv],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
