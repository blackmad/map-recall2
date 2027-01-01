import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {addPolys, face, flushFaces, opening, sub, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, retailBay, squareFrontTops, stripDormer, type Front, type P2, type Win} from './hand-block-kit';
/** An open retail bay from s0 to s1 (live retail, 2D sweep 2026-12-17): the shop's lights become one lined void the live
 *  shop layer fills; pui cornices, pilasters and the house doors stay. */
const bay = (s0: number, s1: number, top: number): Win => retailBay((s0 + s1) / 2, s1 - s0, [0.1, top]);
import {houseShells, isParty, mansardPerPand} from './canal-ensemble-kit';
import {gableSeat, scrollNeckGable} from './canal-gables';
import source from './westermarkt-1-17-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Westermarkt 1-17 with Keizersgracht 200 (monument ensembles, lane mon-keizersgracht-218-20261211): the south side of the
 * Westermarkt from the Keizersgracht corner to Westermarkt 17, the street wall riders pass on the Raadhuisstraat axis opposite
 * the Westerkerk, eight BAG panden. Footprint order (block-complex-prepare.ts): 0 = Westermarkt 1 (rijksmonument 6307,
 * "hoekhuis met halsgevel voorzien van vleugelstukken van bijzondere vorm (plm 1725)"), 1 = Keizersgracht 200 (2526, the same
 * words: the canal-facing neck gable on the corner), 2 = Westermarkt 3 (6308, "gevel onder rechte lijst met dakkapel", XIXa),
 * 3 = Westermarkt 5 (6310, the same, mid XIX), 4 = Westermarkt 7 (6312, "gevel onder bijzondere gesneden lijst", XIXa),
 * 5 = Westermarkt 9 (BAG 1995, not a monument; closes the row), 6 = Westermarkt 11-15 (gemeentelijk monument 205046, A. Jacot's
 * former Cafe Centraal: granite pui with two "opbollende" shop arches between raised portieken, two light erkers over two
 * storeys carrying balconies, colossal pilasters with stone capitals, a stone attic storey and a white field on top),
 * 7 = Westermarkt 17 (205047, J. Bakker 1893, neo-renaissance: rusticated souterrain, white stucco bel-etage with a deep
 * portiek on the right, brown brick with a white centre axis, getoogde sashes, the ANNO 1893 frieze and a fronton dormer).
 * House order checked against the BAG verblijfsobjecten: s runs west along the Westermarkt from the Keizersgracht corner;
 * photo party lines agree with BAG within 0.25 m.
 *
 * Laid out on metre grids rectified from Gemeente Amsterdam panoramas (CC BY 4.0), each front from the capture square on to it
 * (heights above the complex ground, 1.16 m NAP): recording_2025-06-16_04-42-37_01000 (Westermarkt 1 and 3), _01002 (5, 7),
 * _01004 (9), _01005 (11-15), _01007 (17), all 22-23 m out, cross-checked on the overcast b_20241216_0911_Track31_Sphere_00094
 * / _00096 (2024-12-16) for colour and frames; the canal side from across the Keizersgracht: TMX7316010203-002862_pano_0001_000126
 * / _000127 (2022-12-15, leaf-off) for Keizersgracht 200, b_20241121_1354_Track03_Sphere_01114 (2024-11-21, 45 m out) for
 * Westermarkt 1's canal wall.
 *  - Westermarkt 1 (s 0..5.0): black-painted brick, three columns of white sashes on three storeys, flat shoulders at 12.15 and
 *    a narrow neck to 14.4 with one window; the Vleeschhouwerij pui (cream, two arched shop windows, an arched corner door with
 *    its red door behind a corner post) wrapping round to the canal side, whose wall has three white sashes under a white
 *    eaves board at 10.3 and a white dormer in the roof slope (the roof's ridge runs back from the Westermarkt);
 *  - Keizersgracht 200 (canal s 0..4.42): grey-brown brick, three columns on three storeys, the teak shopfront, and the neck
 *    gable: white claw pieces from 11.93, the neck with its window, a cornice and a segmental crown to 14.65;
 *  - Westermarkt 3 (5.0..9.27): brown brick, two wide window columns (the top ones with french-balcony rails), a white frieze
 *    and dentilled cornice to 12.1, the white shopfront with two doors, and the round-windowed dormer between dark claws;
 *  - Westermarkt 5 (9.27..13.51): dark brown brick, three columns, a wide white fascia and cornice to 12.55, the dormer with its
 *    cross-braced hoist doors and pointed head between dark claws, the white shopfront with two doors;
 *  - Westermarkt 7 (13.51..17.55): brown brick, a brick ground storey with a shop window between two door / window pairs under
 *    a white beam, two storeys of dark-framed sashes, the low attic lights, the carved white cornice on consoles and the pantile
 *    hip;
 *  - Westermarkt 9 (17.55..23.29): salmon brick over two storeys of white-panelled shopfront between dark grey piers, three
 *    red-framed columns with white keystones, a white cornice and a slate mansard with three dormers;
 *  - Westermarkt 11-15 (23.29..35.07): as the register describes it, laid out on the photo's grid;
 *  - Westermarkt 17 (35.07..40.87): as above.
 * Roofs: one per house (`houseShells`): Westermarkt 1 a saddle running back from its front (`across`, eaves on the canal side
 * at 10.3) whose front is squared to the shoulders and the neck (`squareFrontTops`), Keizersgracht 200 a saddle behind its
 * gable, 3, 5 and 17 saddles behind their cornices, 7 a hip (`mansardPerPand`), 9 a mansard to a deck, 11-15 flat behind its
 * white field. Not drawn: shop lettering and signs, the carving itself (consoles, frieze and crown are plain solids at their
 * measured size), the diamond bands of 11-15's granite piers, the lambrequins, the bus shelter in front of 9 and 17.
 */
const C = {
  b1: 'bronze',
  b200: 'greyBrick',
  b3: 'ochre',
  b5: 'brick',
  b9: 'pink',
  b11: 'red',
  b17: 'green',
  pier: 'slate',
  stone: 'stone',
  sand: 'blue',
  granite: 'concrete',
  frame: 'frame',
  dark: 'dark',
  slate: 'slate',
  tile: 'gold',
  rframe: 'copper',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const WHITE = (cols = 2, rows = 2): OpenOpts => ({depth: 0.17, edge: 0.07, bar: 0.045, frame: C.frame, cols, rows, ...slimSash(cols, rows)});
const DARKW = (cols = 2, rows = 2): OpenOpts => ({depth: 0.17, edge: 0.07, bar: 0.045, frame: C.dark, cols, rows});
const REDW = (h: number): OpenOpts => ({depth: 0.17, edge: 0.07, bar: 0.05, frame: C.rframe, cols: 2, bars: [h - 0.45], sill: C.stone});
const DOOR = (transom?: number, frame: Col = C.frame, back: Col = C.dark): OpenOpts =>
  ({depth: 0.24, edge: 0.08, bar: 0.06, frame, cols: 1, bars: transom === undefined ? [] : [transom], back});
const SHOP = (cols: number, frame: Col = C.frame, bars: number[] = []): OpenOpts =>
  ({depth: 0.22, edge: 0.08, bar: 0.06, frame, cols, bars, back: 'glass' as Col});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts, head?: (top: number) => Win['head']): Win[] =>
  ys.flatMap(y => cols.map(s => ({s, w, y, o, ...(head ? {head: head(y[1])} : {})})));
/** a segmental head `rise` m under the opening's top (rise kept under half the width: no arc flip) */
const SEG = (rise: number) => (top: number): Win['head'] => ({spring: top - rise, segmental: true});
const segHead = (top: number, rise: number): Win['head'] => ({spring: top - rise, segmental: true});

/** drop the jogs standing more than `tol` before the front line, snap the small notches onto it */
function cutStoops(ring: number[][], a: P2, n: P2, tol = 0.4): number[][] {
  const off = (p: number[]) => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
  const snapped = ring.filter(p => off(p) < tol).map(p => { const o = off(p); return Math.abs(o) < tol ? [p[0] - n[0] * o, p[1] - n[1] * o] : p; });
  const on = (p: number[]) => Math.abs(off(p)) < 1e-6;
  return snapped.filter((p, i) => !(on(p) && on(snapped[(i + snapped.length - 1) % snapped.length]) && on(snapped[(i + 1) % snapped.length])));
}

/** a french-balcony rail in front of an opening: top rail and bars */
function rail(b: BuildingTools, f: Parameters<typeof slab>[1], s: number, w: number, y0: number, h: number, c: Col, out = 0.02) {
  slab(b, f, s, y0 + h - 0.05, w, 0.05, 0.06, c, out);
  slab(b, f, s, y0, w, 0.04, 0.06, c, out);
  const n = Math.max(3, Math.round(w / 0.14));
  for (let k = 0; k <= n; k++) slab(b, f, s - w / 2 + 0.02 + (w - 0.04) * k / n, y0, 0.025, h, 0.025, c, out + 0.02);
}

/** a dark claw piece (vleugelstuk) against a dormer cheek at x = 0: its foot reaches `w` m out (dir -1 left, +1 right) and
 * its concave edge sweeps up to the cheek at `h` */
const claw = (w: number, h: number, dir: number): [number, number][] =>
  [[0, 0], ...Array.from({length: 7}, (_, k) => { const a = k / 6 * Math.PI / 2; return [dir * (w - w * Math.sin(a)), h - h * Math.cos(a)] as [number, number]; })];

export function buildWestermarkt117(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  // the Westermarkt line (s 0 at the Keizersgracht corner, running west), its outward normal north
  const A: P2 = [15.96, -6.25];
  const U = norm2(-24.86 - 15.96, -8.32 + 6.25);
  const N: P2 = [-U[1], U[0]];
  const L = 40.87;
  // the Keizersgracht line from Keizersgracht 200's south party line (s 0) north to the corner, outward east
  const AS: P2 = [15.36, 5.63];
  const US = norm2(15.96 - 15.36, -6.25 - 5.63);
  const NS: P2 = [-US[1], US[0]];
  const LS = 11.9;
  // Westermarkt 9's BAG outline steps 0.49 m back over its pui; its upper storeys stand on the row line (photo)
  const rings = raw0.nativeRings.map(r => cutStoops(cutStoops(r, A, N, 0.55), AS, NS));
  // Westermarkt 1's front stands as a 1.25 m deep strip to its shoulders (house 8): the saddle behind it runs back from the
  // Westermarkt with its eaves on the canal side at 10.3 (photo), and the top storey's windows stand in the gable, not under it
  const offW = (p: number[]) => (p[0] - A[0]) * N[0] + (p[1] - A[1]) * N[1];
  const inset = (p: number[]): number[] => [p[0] - N[0] * 1.25, p[1] - N[1] * 1.25];
  const r0 = rings[0], k0 = r0.findIndex((p, i) => Math.abs(offW(p)) < 0.01 && Math.abs(offW(r0[(i + 1) % r0.length])) < 0.01);
  const [fa, fb] = [r0[k0], r0[(k0 + 1) % r0.length]];
  rings[8] = [fa, fb, inset(fb), inset(fa)];
  rings[0] = r0.map(p => (p === fa ? inset(fa) : p === fb ? inset(fb) : p));
  const canal = {a: AS, n: NS};
  // Keizersgracht 200's gable stands on its cut-down front, 0.3 m past the party lines; the roof runs back from it
  const seat200 = {across: true, acrossOnFront: true, steps: [gableSeat([AS[0] - US[0] * 0.3, AS[1] - US[1] * 0.3], [AS[0] + US[0] * 4.72, AS[1] + US[1] * 4.72], 11.38)]};
  const shells = houseShells(feet, raw0.surfacePand, rings, {a: A, n: N}, {
    0: {depth: 30, eaves: 10.3, ridge: 14.2, across: true},
    8: {depth: 30, eaves: 12.15, ridge: 12.15},
    1: {depth: 30, eaves: 11.43, ridge: 13.2, street: canal, ...seat200},
    // 3 and 5: low saddles behind their cornices (the photo shows sky over both cornices beside the dormers and their claws)
    2: {depth: 11, eaves: 12.1, ridge: 13.3, run: 3.0, rear: 11.6},
    3: {depth: 11.6, eaves: 12.55, ridge: 13.9, run: 3.5, rear: 12.0},
    4: {depth: 30, eaves: 11.5, ridge: 11.5},
    5: {depth: 13, eaves: 15.2, ridge: 17.1, run: 1.3, rear: 12.0},
    6: {depth: 30, eaves: 19.7, ridge: 19.7},
    7: {depth: 14, eaves: 12.75, ridge: 14.3, run: 1.6, rear: 12.0},
  });
  // Westermarkt 7's pantile hip over its carved cornice
  const hips = mansardPerPand(shells.surfaces, shells.pands, {4: {eaves: 11.5, top: 13.4, depth: 1.85}});
  const partyWall = isParty(shells.party);
  // Westermarkt 1's front: flat shoulders at 12.15 either side of the neck (s 1.83..3.75) to 14.4
  const squared = squareFrontTops(hips.surfaces, {a: A, b: [A[0] + U[0] * L, A[1] + U[1] * L]},
    [{s0: 1.83, s1: 3.75, top: 14.4}, {s0: 37.13, s1: 38.81, top: 14.0}]);
  const src = {...raw0, surfaces: squared};

  // ---- the Westermarkt (s from the Keizersgracht corner) ----------------------------------------------------------------
  const c1 = [1.05, 2.6, 4.15];
  const c3 = [6.21, 8.04];
  const c5 = [10.25, 11.55, 12.8];
  const c7 = [14.32, 15.63, 16.93];
  const c9 = [18.86, 20.5, 22.14];
  const m11 = 29.18; // 11-15's axis
  const mir = (s: number) => 2 * m11 - s;
  const out11 = [24.62, mir(24.62)];
  const erker = [27.4, mir(27.4)];
  const c17 = [36.12, 37.97, 39.82];
  const fW: Front = {
    tag: 'w-westermarkt',
    a: A,
    b: [A[0] + U[0] * L, A[1] + U[1] * L],
    n: N,
    ownEdge: true,
    segs: [
      { // Westermarkt 1
        s: [0, 5.0],
        bands: [[0.5, C.granite], [4.5, C.stone], [99, C.b1]],
        wins: [
          {s: 0.72, w: 0.78, y: [0.05, 3.55], o: DOOR(undefined, C.frame, C.rframe), head: segHead(3.55, 0.36)},
          ...cells([2.17, 3.83], 1.3, [[0.75, 3.65]], SHOP(2, C.stone), SEG(0.4)),
          ...cells(c1, 1.2, [[4.7, 7.0], [7.47, 9.6], [10.15, 11.7]], WHITE(2, 2)),
          {s: 2.75, w: 1.15, y: [12.2, 13.2], o: WHITE(2, 2)},
        ],
      },
      { // Westermarkt 3
        s: [5.0, 9.27],
        bands: [[3.9, C.stone], [10.8, C.b3], [99, C.stone]],
        wins: [
          {s: 5.5, w: 0.64, y: [0.05, 2.6], o: DOOR(2.1)},
          {s: 6.58, w: 0.8, y: [0.05, 2.6], o: DOOR(2.1)},
          bay(7.35, 9.15, 3.0),
          ...cells(c3, 1.42, [[4.0, 6.25], [6.58, 8.58]], WHITE(2, 2)),
          ...cells(c3, 1.42, [[8.83, 10.42]], WHITE(2, 1)),
        ],
      },
      { // Westermarkt 5
        s: [9.27, 13.51],
        bands: [[3.85, C.stone], [11.25, C.b5], [99, C.stone]],
        wins: [
          bay(9.44, 11.06, 3.4),
          {s: 11.75, w: 0.8, y: [0.05, 3.3], o: DOOR(2.6)},
          {s: 12.92, w: 0.8, y: [0.05, 3.3], o: DOOR(2.6)},
          ...cells(c5, 0.95, [[4.17, 6.17], [6.75, 8.42], [8.92, 10.75]], WHITE(2, 3)),
        ],
      },
      { // Westermarkt 7
        s: [13.51, 17.55],
        bands: [[4.75, C.b5], [5.0, C.stone], [10.85, C.b5], [99, C.stone]],
        wins: [
          {s: 14.0, w: 0.8, y: [2.67, 4.0], o: DARKW(2, 1)},
          {s: 14.0, w: 0.8, y: [0.05, 2.2], o: DOOR(undefined, C.dark)},
          bay(14.69, 16.24, 4.0),
          {s: 16.95, w: 0.75, y: [2.67, 4.0], o: DARKW(2, 1)},
          {s: 16.95, w: 0.75, y: [0.05, 2.2], o: DOOR(undefined, C.dark)},
          ...cells(c7, 0.97, [[5.1, 6.83], [7.37, 9.25]], DARKW(2, 2)),
          ...cells(c7, 0.97, [[9.85, 10.7]], WHITE(2, 1)),
        ],
      },
      { // Westermarkt 9: the left pier
        s: [17.55, 18.45],
        bands: [[6.1, C.pier], [6.5, C.stone], [14.5, C.b9], [99, C.stone]],
        wins: [
          ...cells([c9[0]], 1.22, [[7.0, 8.83], [9.67, 11.5], [12.33, 14.17]], REDW(1.83)),
        ],
      },
      { // Westermarkt 9: the white-panelled pui and first storey between the piers
        s: [18.45, 22.5],
        bands: [[6.5, C.stone], [14.5, C.b9], [99, C.stone]],
        wins: [
          bay(18.575, 21.13, 3.35), // both lights one shop (Kim Ngan Nails)
          {s: 22.0, w: 0.72, y: [0.05, 3.35], o: {...DOOR(2.45, C.frame, C.rframe), depth: 0.55}},
          {s: 19.04, w: 0.9, y: [4.33, 5.67], o: REDW(1.34)},
          {s: 20.55, w: 1.25, y: [3.95, 6.0], o: REDW(2.05)},
          {s: 22.04, w: 0.9, y: [4.33, 5.67], o: REDW(1.34)},
          ...cells(c9, 1.22, [[7.0, 8.83], [9.67, 11.5], [12.33, 14.17]], REDW(1.83)).filter(w => w.s > 18.45 && w.s < 22.5),
        ],
      },
      { // Westermarkt 9: the right pier
        s: [22.5, 23.29],
        bands: [[6.1, C.pier], [6.5, C.stone], [14.5, C.b9], [99, C.stone]],
        wins: [],
      },
      { // Westermarkt 11-15
        s: [23.29, 35.07],
        bands: [[5.4, C.granite], [15.4, C.b11], [16.3, C.sand], [18.2, C.b11], [18.5, C.sand], [99, C.stone]],
        wins: [
          ...cells(out11, 1.4, [[1.07, 4.21]], {...DOOR(undefined, C.frame), depth: 1.0}, SEG(0.6)),
          ...cells(erker, 2.86, [[1.15, 4.45]], SHOP(4, C.frame, [2.6]), SEG(0.6)),
          ...cells(out11, 1.18, [[5.83, 8.31]], WHITE(2, 2)),
          ...cells(out11, 1.18, [[9.57, 11.79], [12.93, 15.11]], WHITE(2, 2)),
          ...cells(out11, 1.07, [[16.29, 18.1]], WHITE(2, 2)),
          ...erker.flatMap(e => [
            ...cells([e - 1.09, e + 1.09], 0.55, [[12.93, 15.07]], WHITE(1, 2)),
            ...cells([e], 1.12, [[12.93, 15.07]], WHITE(2, 2)),
            ...cells([e - 1.08, e + 1.08], 0.45, [[16.36, 18.0]], WHITE(1, 2)),
            ...cells([e], 0.97, [[16.36, 18.0]], WHITE(2, 2)),
          ]),
        ],
      },
      { // Westermarkt 17: west bay (the viewer's left)
        s: [35.07, 36.97],
        bands: [[1.33, C.granite], [4.9, C.stone], [5.05, C.dark], [11.67, C.b17], [99, C.stone]],
        wins: [
          {s: c17[0], w: 1.08, y: [2.33, 4.58], o: WHITE(2, 2), head: segHead(4.58, 0.36)},
          {s: c17[0], w: 0.9, y: [0.3, 1.15], o: DARKW(3, 1)},
          ...cells([c17[0]], 1.05, [[5.33, 7.75], [8.83, 11.0]], WHITE(2, 2), SEG(0.12)),
        ],
      },
      { // Westermarkt 17: the white centre axis
        s: [36.97, 38.8],
        bands: [[1.33, C.granite], [4.9, C.stone], [5.05, C.dark], [99, C.stone]],
        wins: [
          {s: c17[1], w: 1.08, y: [2.33, 4.58], o: WHITE(2, 2), head: segHead(4.58, 0.36)},
          {s: c17[1], w: 0.9, y: [0.3, 1.15], o: DARKW(3, 1)},
          ...cells([c17[1]], 1.0, [[5.33, 7.75], [8.83, 11.0]], WHITE(2, 2), SEG(0.12)),
          {s: c17[1], w: 0.95, y: [13.0, 13.85], o: WHITE(2, 2)},
        ],
      },
      { // Westermarkt 17: the portiek bay
        s: [38.8, 40.87],
        bands: [[1.33, C.granite], [4.9, C.stone], [5.05, C.dark], [11.67, C.b17], [99, C.stone]],
        wins: [
          // the deep portiek: red double doors under a transom at its back (recording_2025-06-16_04-42-37_01007); it rises from
          // the granite souterrain band into the stucco (dropped until hand-block `facesCrossed`, lane model-fixes-20261212)
          {s: 39.63, w: 1.5, y: [0.05, 4.58], o: {...DOOR(3.0, C.frame, C.rframe), cols: 2, depth: 1.2}, head: segHead(4.58, 0.6)},
          ...cells([c17[2]], 1.05, [[5.33, 7.75], [8.83, 11.0]], WHITE(2, 2), SEG(0.12)),
        ],
      },
    ],
    extra: (tools, F) => {
      // ---- Westermarkt 1: the pui (corner post, pilasters, fascia and its cornice), the neck's body and cap
      slab(tools, F.f, 0.15, 0, 0.3, 3.85, 0.12, C.rframe, 0);
      for (const [s, w] of [[1.29, 0.24], [3.0, 0.18], [4.68, 0.3]] as [number, number][]) slab(tools, F.f, s, 0.5, w, 3.35, 0.1, C.granite, 0);
      longBand(tools, F, 0, 5.0, 3.85, 4.3, 0.12, C.stone);
      longBand(tools, F, 0, 5.0, 4.3, 4.5, 0.22, C.stone);
      slab(tools, F.f, 2.79, 12.15, 1.92, 2.25, 0.9, C.b1, -1.25);
      slab(tools, F.f, 2.79, 14.4, 2.05, 0.1, 1.3, C.b1, -1.25);
      slab(tools, F.f, 2.79, 13.75, 0.14, 0.14, 0.7, C.dark, 0);
      // ---- Westermarkt 3: pui posts and fascia, the frieze's cornice and dentils, the dormer between dark claws, rails
      for (const s of [5.08, 6.07, 7.1, 9.2]) slab(tools, F.f, s, 0, 0.14, 3.05, 0.08, C.stone, 0);
      longBand(tools, F, 5.0, 9.27, 3.05, 3.7, 0.12, C.stone);
      longBand(tools, F, 5.0, 9.27, 3.7, 3.9, 0.2, C.stone);
      longBand(tools, F, 5.0, 9.27, 11.5, 11.7, 0.18, C.stone);
      for (let s = 5.2; s < 9.2; s += 0.3) slab(tools, F.f, s, 11.6, 0.14, 0.12, 0.26, C.stone, 0);
      longBand(tools, F, 5.0, 9.27, 11.72, 12.1, 0.38, C.stone);
      for (const s of c3) rail(tools, F.f, s, 1.42, 8.85, 0.7, C.dark);
      stripDormer(tools, F, {t0: 6.74, t1: 7.66, y0: 11.95, y1: 13.45, out: 0, depth: 1.7, wall: C.stone, cap: C.stone, cheek: C.stone,
        lights: [{s: 7.2, w: 0.58, y: [12.38, 13.25], o: WHITE(1, 2), head: segHead(13.25, 0.25)}]});
      poly(tools, F.f, 7.2, 13.45, Array.from({length: 9}, (_, k) => { const a = Math.PI * k / 8; return [0.5 * Math.cos(a), 0.45 * Math.sin(a)] as [number, number]; }), 0.3, C.stone, 0);
      slab(tools, F.f, 7.2, 12.0, 0.92, 1.95, 0.05, C.stone, -1.7);
      poly(tools, F.f, 6.74, 12.1, claw(0.92, 1.2, -1), 0.3, C.slate, -0.3);
      poly(tools, F.f, 7.66, 12.1, claw(0.92, 1.2, 1), 0.3, C.slate, -0.3);
      // ---- Westermarkt 5: pui posts and fascia, the deep fascia's cornice, the hoist dormer with its cross braces and claws
      for (const s of [9.35, 11.2, 12.33, 13.43]) slab(tools, F.f, s, 0, 0.14, 3.45, 0.08, C.stone, 0);
      longBand(tools, F, 9.27, 13.51, 3.45, 3.85, 0.15, C.stone);
      longBand(tools, F, 9.27, 13.51, 12.2, 12.55, 0.35, C.stone);
      stripDormer(tools, F, {t0: 11.16, t1: 12.08, y0: 12.4, y1: 14.5, out: 0, depth: 1.8, wall: C.stone, cap: C.stone, cheek: C.stone,
        lights: [{s: 11.62, w: 0.72, y: [12.8, 14.4], o: {...WHITE(1, 2), back: C.dark}}]});
      for (const k of [-1, 1]) {
        poly(tools, F.f, 11.62, 12.82, [[-0.3, 0], [-0.24, 0], [0.3, 0.78], [0.24, 0.78]].map(([x, y]) => [k * x, y] as [number, number]), 0.04, C.frame, 0.0);
        poly(tools, F.f, 11.62, 13.58, [[-0.3, 0], [-0.24, 0], [0.3, 0.78], [0.24, 0.78]].map(([x, y]) => [k * x, y] as [number, number]), 0.04, C.frame, 0.0);
      }
      poly(tools, F.f, 11.62, 14.62, [[-0.6, 0], [0.6, 0], [0, 0.42]], 0.3, C.stone, 0);
      slab(tools, F.f, 11.62, 12.4, 0.92, 2.65, 0.05, C.stone, -1.8);
      poly(tools, F.f, 11.16, 12.55, claw(1.3, 1.45, -1), 0.3, C.slate, -0.3);
      poly(tools, F.f, 12.08, 12.55, claw(1.3, 1.45, 1), 0.3, C.slate, -0.3);
      // ---- Westermarkt 7: the white beam over the pui, the frieze and the carved cornice on consoles
      longBand(tools, F, 13.51, 17.55, 4.75, 5.0, 0.12, C.stone);
      longBand(tools, F, 13.51, 17.55, 10.85, 11.2, 0.12, C.stone);
      for (const s of [13.7, 15.0, 16.25, 17.35]) slab(tools, F.f, s, 10.8, 0.24, 0.4, 0.34, C.stone, 0);
      longBand(tools, F, 13.51, 17.55, 11.2, 11.5, 0.42, C.stone);
      // ---- Westermarkt 9: piers' white band, keystones, the cornice, the mansard dormers
      longBand(tools, F, 17.55, 23.29, 3.4, 3.8, 0.1, C.stone);
      longBand(tools, F, 17.55, 23.29, 6.05, 6.5, 0.14, C.stone);
      for (const s of c9) for (const y of [8.83, 11.5, 14.17]) poly(tools, F.f, s, y + 0.08, [[-0.13, 0], [0.13, 0], [0.17, 0.35], [-0.17, 0.35]], 0.06, C.stone, 0);
      longBand(tools, F, 17.55, 23.29, 14.95, 15.2, 0.32, C.stone);
      for (const [s, w, y1] of [[19.05, 0.75, 16.4], [20.62, 1.6, 16.65], [22.1, 0.7, 16.4]] as [number, number, number][]) {
        stripDormer(tools, F, {t0: s - w / 2, t1: s + w / 2, y0: 15.05, y1, out: 0, depth: 1.1, wall: C.stone, cap: C.stone, cheek: C.slate,
          lights: [{s, w: w - 0.22, y: [15.52, y1 - 0.12], o: {...WHITE(w > 1 ? 2 : 1, 1), frame: C.rframe}}]});
      }
      poly(tools, F.f, 20.62, 16.77, [[-0.9, 0], [0.9, 0], [0, 0.55]], 0.3, C.stone, 0);
      // ---- Westermarkt 11-15: the granite pui's piers and cornice, steps, the erkers, pilasters and capitals, the attic
      for (const s of [23.55, 25.6, m11, mir(25.6), mir(23.55)]) slab(tools, F.f, s, 0, 0.5, 5.07, 0.08, C.granite, 0);
      longBand(tools, F, 23.29, 35.07, 5.07, 5.43, 0.22, C.granite);
      for (const s of out11) slab(tools, F.f, s, 0, 1.55, 0.35, 0.4, C.granite, 0);
      for (const s of out11) rail(tools, F.f, s, 1.24, 5.85, 1.0, C.frame);
      for (const s of [23.57, 25.57, 29.18, 32.79, 34.79]) {
        slab(tools, F.f, s, 5.43, 0.52, 9.43, 0.06, C.b11, 0);
        slab(tools, F.f, s, 14.86, 0.62, 0.62, 0.16, C.sand, 0);
        slab(tools, F.f, s, 16.3, 0.5, 1.9, 0.12, C.sand, 0);
      }
      longBand(tools, F, 23.29, 35.07, 15.38, 15.48, 0.1, C.sand);
      longBand(tools, F, 23.29, 35.07, 16.2, 16.35, 0.18, C.sand);
      longBand(tools, F, 23.29, 35.07, 18.2, 18.5, 0.16, C.sand);
      longBand(tools, F, 23.29, 35.07, 19.6, 19.75, 0.1, C.stone);
      for (const e of erker) {
        const t0 = e - 1.43, t1 = e + 1.43, P = 0.45, y0 = 5.43, y1 = 12.5;
        const fc = face(sub(F, t0, t1 - t0, P), y0, y1, C.b11);
        for (const [dt, w] of [[-1.09, 0.55], [0, 1.12], [1.09, 0.55]] as [number, number][]) {
          for (const [a, c] of [[6.07, 8.43], [9.57, 12.0]] as [number, number][]) opening(tools, fc, 1.43 + dt, a, w, c - a, {...WHITE(w > 1 ? 2 : 1, 2), sill: false});
        }
        addPolys(tools, F.f, [
          {pts: [[t0, y0, 0], [t0, y0, P], [t0, y1, P], [t0, y1, 0]]},
          {pts: [[t1, y0, P], [t1, y0, 0], [t1, y1, 0], [t1, y1, P]]},
          {pts: [[t0, y0, P], [t0, y0, 0], [t1, y0, 0], [t1, y0, P]]},
        ], C.b11);
        slab(tools, F.f, e, y1, t1 - t0 + 0.1, 0.18, P + 0.06, C.sand, 0);
        slab(tools, F.f, e, y0 - 0.12, t1 - t0, 0.12, P, C.granite, 0);
        rail(tools, F.f, e, t1 - t0, y1 + 0.18, 0.85, C.frame, P - 0.04);
      }
      // ---- Westermarkt 17: edge lisenes, sills and hoods, the frieze's cornice broken by the fronton dormer
      for (const s of [35.22, 40.7]) slab(tools, F.f, s, 5.05, 0.3, 6.62, 0.08, C.stone, 0);
      // the iron gate across the portiek's mouth, two steps up into it
      for (let x = -0.66; x <= 0.67; x += 0.12) slab(tools, F.f, 39.63 + x, 0.05, 0.025, 2.15, 0.025, C.dark, -0.12);
      for (const y of [0.15, 1.1, 2.15]) slab(tools, F.f, 39.63, y, 1.42, 0.05, 0.04, C.dark, -0.13);
      slab(tools, F.f, 39.63, 0, 1.5, 0.16, 0.95, C.granite, -1.15);
      for (const s of c17) for (const y of [5.33, 8.83]) {
        slab(tools, F.f, s, y - 0.12, 1.25, 0.12, 0.12, C.stone, 0);
        slab(tools, F.f, s, y + (y > 8 ? 2.17 : 2.42) + 0.05, 1.2, 0.22, 0.08, C.stone, 0);
      }
      longBand(tools, F, 35.07, 37.05, 12.45, 12.75, 0.38, C.stone);
      longBand(tools, F, 38.89, 40.87, 12.45, 12.75, 0.38, C.stone);
      // the centre axis rises through the cornice as the dormer front (squareFrontTops): cheeks and cap behind it
      for (const s of [37.18, 38.76]) slab(tools, F.f, s, 12.6, 0.1, 1.4, 1.5, C.stone, -1.5);
      slab(tools, F.f, 37.97, 14.0, 1.85, 0.12, 1.75, C.stone, -1.6);
      rail(tools, F.f, 37.97, 0.95, 13.0, 0.45, C.dark, 0);
      poly(tools, F.f, 37.97, 14.12, [[-0.95, 0], [0.95, 0], [0, 0.42]], 0.3, C.stone, 0.0);
      for (const s of [37.05, 37.97, 38.89]) slab(tools, F.f, s, s === 37.97 ? 14.5 : 14.12, 0.14, 0.2, 0.14, C.stone, 0.06);
    },
  };

  // ---- the Keizersgracht side (s from Keizersgracht 200's south party line, running north) -----------------------------
  // storeys read off the panorama of 27 March 2023: a high teak shopfront over a cellar, its cornice at 4.8
  const c200 = [0.85, 2.17, 3.5];
  const fK: Front = {
    tag: 'w-keizersgracht',
    a: AS,
    b: [AS[0] + US[0] * LS, AS[1] + US[1] * LS],
    n: NS,
    ownEdge: true,
    segs: [
      { // Keizersgracht 200
        s: [0, 4.42],
        bands: [[4.8, C.tile], [99, C.b200]],
        wins: [
          {s: 1.75, w: 2.5, y: [1.3, 4.1], o: SHOP(3, C.tile)},
          {s: 3.65, w: 0.8, y: [1.0, 4.1], o: DOOR(2.3, C.tile, C.b5)},
          {s: 1.75, w: 1.2, y: [0.12, 0.85], o: SHOP(1, C.tile)},
          ...cells(c200, 1.02, [[5.25, 7.0], [7.8, 9.25], [9.95, 10.95]], WHITE(2, 2)),
        ],
      },
      { // Westermarkt 1's canal wall
        s: [4.42, 11.9],
        bands: [[0.5, C.granite], [4.1, C.stone], [99, C.b1]],
        wins: [
          {s: 5.27, w: 0.65, y: [0.05, 2.45], o: DOOR(undefined, C.frame)},
          {s: 8.02, w: 1.15, y: [0.9, 3.5], o: SHOP(2, C.stone), head: segHead(3.5, 0.4)},
          {s: 9.6, w: 1.2, y: [0.9, 3.5], o: SHOP(2, C.stone), head: segHead(3.5, 0.4)},
          {s: 11.2, w: 0.8, y: [0.05, 3.5], o: DOOR(undefined, C.frame, C.rframe), head: segHead(3.5, 0.36)},
          ...cells([5.8, 9.85], 1.45, [[4.75, 6.4]], WHITE(2, 2)),
          {s: 5.9, w: 1.2, y: [7.55, 8.95], o: WHITE(2, 2)},
        ],
      },
    ],
    extra: (tools, F) => {
      // ---- Keizersgracht 200: the teak shopfront's cornice and posts, the neck gable with its window and crown
      longBand(tools, F, 0, 4.42, 4.3, 4.8, 0.2, C.tile);
      for (const s of [0.16, 3.13, 4.26]) slab(tools, F.f, s, 1.0, 0.24, 3.3, 0.14, C.tile, 0);
      slab(tools, F.f, 3.65, 0, 1.1, 0.95, 0.9, C.stone, 0);
      scrollNeckGable(tools, F.f, {x0: 0.02, x1: 4.4, axis: 2.17, neckHalf: 0.86, shoulderY: 11.43, clawTopY: 12.7, corniceY: 13.1, corniceH: 0.22, corniceHalf: 1.08, apexY: 13.9, crown: 'segment', thick: 0.45},
        {flush: true, brick: C.b200, stone: C.stone, frame: C.frame, footY: 11.38, wings: 'garland', wingTop: 0.18, ledge: true, tympanum: C.stone, lights: [{s: 2.17, w: 0.8, y: [11.65, 12.25], cols: 1, sill: C.stone}]});
      drawHoistBeam(tools, F, 2.17, 12.85, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      // ---- Westermarkt 1's canal wall: the pui's fascia and cornice, the corner post, the eaves board, the white dormer
      longBand(tools, F, 4.42, 11.9, 3.6, 4.1, 0.12, C.stone);
      longBand(tools, F, 4.42, 11.9, 4.1, 4.3, 0.22, C.stone);
      slab(tools, F.f, 11.75, 0, 0.3, 3.85, 0.12, C.rframe, 0);
      for (const s of [6.75, 8.8, 10.45]) slab(tools, F.f, s, 0.5, 0.22, 3.1, 0.1, C.granite, 0);
      longBand(tools, F, 4.42, 11.3, 9.95, 10.3, 0.3, C.stone);
      stripDormer(tools, F, {t0: 7.0, t1: 8.75, y0: 10.2, y1: 12.1, out: -0.1, depth: 1.5, wall: C.stone, cap: C.stone, cheek: C.stone,
        lights: [{s: 7.85, w: 0.8, y: [10.95, 11.85], o: WHITE(2, 2)}]});
      poly(tools, F.f, 7.875, 12.22, [[-0.98, 0], [0.98, 0], [0.5, 0.32], [0, 0.45], [-0.5, 0.32]], 0.3, C.stone, -0.1);
    },
  };

  // unmeasured walls (side walls above lower neighbours, backs) take their own house's brick
  const brickOf = [C.b1, C.b200, C.b3, C.b5, C.b5, C.b9, C.b11, C.b17];
  const inside = (p: P2, r: number[][]) => {
    let c = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
    }
    return c;
  };
  const pandAt = (p: P2) => raw0.nativeRings.findIndex(r => inside(p, r));
  const wallOf = (w: {n: P2; cx: number; cz: number}): Col => {
    const k = pandAt([w.cx - w.n[0] * 0.25, w.cz - w.n[1] * 0.25]);
    return k >= 0 ? brickOf[k] : C.b11;
  };
  // Westermarkt 7's hip is red pantile; every other roof dark
  const roofOf = (s: Surface): Col => {
    const r = s.rings[0];
    const p: P2 = [r.reduce((a, q) => a + q[0], 0) / r.length, r.reduce((a, q) => a + q[2], 0) / r.length];
    return pandAt(p) === 4 ? C.tile : C.slate;
  };
  const fronts = [fW, fK];
  const onFront = (w: {n: P2; cx: number; cz: number}) => fronts.some(F =>
    w.n[0] * F.n[0] + w.n[1] * F.n[1] > 0.95 && Math.abs((w.cx - F.a[0]) * F.n[0] + (w.cz - F.a[1]) * F.n[1]) < 0.5);
  // houseShells splits a front wall at its neighbours' roof corners: an opening across such a split is cut on both pieces
  for (const F of fronts) for (const seg of F.segs) seg.wins = seg.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.b11,
    roof: C.slate,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.b11,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    plain: w => partyWall(w) || !onFront(w) || w.len < 1.0,
    wallFor: w => wallOf(w),
    roofFor: s => roofOf(s as Surface),
  });
  // the dormer and erker faces opened in the fronts' `extra` are queued after buildHandBlock's own flush: emit them here
  flushFaces(b);
}
