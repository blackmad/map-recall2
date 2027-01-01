import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, retailBay, roofSlope, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {bellGable, gableSeat, scrollNeckGable} from './canal-gables';
import {stoop} from './canal-front-kit';
import source from './kloveniersburgwal-39-45-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Kloveniersburgwal 39-45 with Nieuwe Hoogstraat 2A (monument ensembles pilot, lane mon-kloveniersburgwal-41-20261209):
 * the canal row between the Nieuwe Hoogstraat and the Onkelboerensteeg, five BAG panden, four rijksmonuments (2980 K41,
 * 2981 K43, 2982 K45 / Onkelboerensteeg 1, 1995 Nieuwe Hoogstraat 2A) and gemeentelijk monument 211053 (K39 / Nieuwe
 * Hoogstraat 2, the 1892 corner shop-house). BAG addresses per pand: 0 = K41, 1 = K39, 2 = K43, 3 = K45, 4 = NH 2A.
 *
 * Laid out from rectified Gemeente Amsterdam panoramas (CC BY 4.0), January 2025 (leaf-off), read on a metre grid:
 * canal front b_20250108_1041_Track23_Sphere_00144 (K39, K41) and _00143 (K43, K45), the whole row on
 * b_20250114_1026_Track15_Sphere_00001; the Nieuwe Hoogstraat front on b_20250114_1026_Track14_Sphere_00022. t runs along
 * the canal from K39's canal corner (south), along the Nieuwe Hoogstraat from NH 2A's east party line (west). Register
 * (RCE): K45 "hoekhuis met gevel (achttiende eeuw) onder rechte lijst"; K39 (municipal) "1892 ... sobere stijl".
 *  - K39 (canal t 0..4.62, NH t 4.25..16.81): red-brown brick over a dark blue shopfront with pilasters, three storeys of
 *    windows under segmental heads with three white blocks, white sill and springing bands, a white dentil cornice at 14.5,
 *    a slate mansard with a white dormer on each front; the corner chamfer carries a white two-storey oriel and a pedimented
 *    corner dormer; on the Nieuwe Hoogstraat three window columns at the east end, blind brick beyond (as photographed);
 *  - K41 (4.62..10.85): brown brick, a door with a white surround in the first bay over the stoop, three bays on three
 *    storeys, a neck gable with white claws, the attic light and a segmental crown to 18.6;
 *  - K43 (10.85..17.29): the same, its door in the third bay;
 *  - K45 (17.29..23.57): brown brick, three bays on two storeys over the raised ground floor, its door in the third bay
 *    over the stoop, a white straight cornice at 12.0..12.7, a slate mansard with one dormer;
 *  - NH 2A (NH t 0..4.25): grey-brown brick over a shopfront, three narrow bays on three storeys, a small neck gable.
 * Roofs: one per house from its BAG footprint (`houseShells`). The Onkelboerensteeg side of K45 has no usable panorama (the
 * alley is 2.5 m wide): it takes an inferred sash grid. Not drawn: shop signs, lamp brackets, the gable carving.
 */
const C = {
  brick: 'brick', // K41, K43
  red: 'red', // K39
  pink: 'pink', // K45
  grey: 'greyBrick', // NH 2A
  stone: 'stone',
  frame: 'frame',
  dark: 'dark',
  shop: 'blue',
  slate: 'slate',
  tile: 'ochre',
  plinth: 'concrete',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 2): OpenOpts => ({depth: 0.17, edge: 0.08, bar: 0.05, frame: C.frame, cols, rows, ...slimSash(cols, rows)});
const DOOR = (back: Col = C.dark, transom?: number, cols = 1): OpenOpts =>
  ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: transom === undefined ? [] : [transom], back});
const BARS: OpenOpts = {depth: 0.17, edge: 0.07, bar: 0.04, frame: C.dark, cols: 4, rows: 1};
const SHOP: OpenOpts = {depth: 0.2, edge: 0.08, bar: 0.06, frame: C.shop, cols: 2, rows: 1};
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => cols.map(s => ({s, w, y, o})));

/** A light on a gable or dormer solid: frame bars round a dark pane, `mull` mullions. */
function gableLight(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, out: number, mull = 0) {
  const e = 0.08;
  slab(b, F.f, s, y0 + e, w - 2 * e, y1 - y0 - 2 * e, 0.06, C.dark, out);
  for (const t of [s - w / 2 + e / 2, s + w / 2 - e / 2]) slab(b, F.f, t, y0, e, y1 - y0, 0.1, C.frame, out);
  for (const y of [y0, y1 - e]) slab(b, F.f, s, y, w - 2 * e, e, 0.1, C.frame, out);
  for (let k = 1; k <= mull; k++) slab(b, F.f, s - w / 2 + (w * k) / (mull + 1), y0 + e, 0.06, y1 - y0 - 2 * e, 0.1, C.frame, out);
}

/** A ring with its stoop cut back to the street line (as groenburgwal-45-73: BAG draws the stoop into the footprint). */
function cutStoops(ring: number[][], a: P2, n: P2, tol = 0.4): number[][] {
  const off = (p: number[]) => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
  const snapped = ring.filter(p => off(p) < tol).map(p => { const o = off(p); return Math.abs(o) < tol ? [p[0] - n[0] * o, p[1] - n[1] * o] : p; });
  const on = (p: number[]) => Math.abs(off(p)) < 1e-6;
  return snapped.filter((p, i) => !(on(p) && on(snapped[(i + snapped.length - 1) % snapped.length]) && on(snapped[(i + 1) % snapped.length])));
}

/** A white door surround: jambs and a lintel round an opening of width w from y0 to y1. */
function doorSurround(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number) {
  for (const t of [s - w / 2 - 0.1, s + w / 2 + 0.1]) slab(b, F.f, t, y0, 0.2, y1 - y0, 0.1, C.stone, 0);
  slab(b, F.f, s, y1, w + 0.5, 0.3, 0.14, C.stone, 0);
}

/** Segmental window heads with a white keystone and two springer blocks over each window (K39). */
function k39Heads(b: BuildingTools, F: FR, cols: number[], w: number, tops: number[]) {
  for (const s of cols) for (const y of tops) {
    slab(b, F.f, s, y, w + 0.1, 0.12, 0.05, C.red, 0);
    for (const [dt, h] of [[-w / 2 - 0.05, 0.3], [0, 0.42], [w / 2 + 0.05, 0.3]] as [number, number][]) slab(b, F.f, s + dt, y + 0.02, 0.24, h, 0.08, C.stone, 0);
  }
}

export function buildKloveniersburgwal3945(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  // the canal line through K39's canal corner and K45's south corner (bearing 300)
  const A: P2 = [-0.52, -8.28];
  const U = norm2(-11.73, 20.44);
  const N: P2 = [U[1] * -1, U[0]]; // outward, towards the canal
  const street = {a: A, n: N};
  // the Nieuwe Hoogstraat line (bearing 24), from NH 2A's east party corner to K39's corner
  const NA: P2 = [16.78, -2.17];
  const NU = norm2(1.42 - 16.78, -8.99 + 2.17);
  const NN: P2 = [-NU[1], NU[0]];
  const nh = {a: NA, n: NN};
  const rings = raw0.nativeRings.map((r, i) => (i === 0 || i === 2 || i === 3 ? cutStoops(r, A, N) : r));
  // the gables stand on their houses' cut-down fronts, 0.3 m past the party lines; their roofs run back from them
  const seat = (o: P2, u: P2, s0: number, s1: number, y: number) => ({across: true, steps: [gableSeat([o[0] + u[0] * (s0 - 0.3), o[1] + u[1] * (s0 - 0.3)], [o[0] + u[0] * (s1 + 0.3), o[1] + u[1] * (s1 + 0.3)], y)]});
  const roofs = houseShells(feet, raw0.surfacePand, rings, street, {
    1: {depth: 99, eaves: 14.5, ridge: 16.6, run: 0.8},
    0: {depth: 9.2, eaves: 14.45, ridge: 17.3, rear: 8.7, ...seat(A, U, 4.62, 10.85, 14.1)},
    2: {depth: 9.2, eaves: 14.45, ridge: 17.1, rear: 8.8, ...seat(A, U, 10.85, 17.29, 14.1)},
    3: {depth: 10, eaves: 12.7, ridge: 16.7, run: 1.6, rear: 12.6},
    4: {depth: 99, eaves: 12.6, ridge: 14.7, street: nh, ...seat(NA, NU, 0, 4.25, 12.35)},
  });
  const partyWall = isParty(roofs.party);
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: roofs.surfaces};

  // K39 storeys (both fronts) and the canal houses' rows, read on the leaf-off crops
  const k39Rows: [number, number][] = [[4.25, 6.4], [7.6, 9.65], [11.0, 12.95]];
  const neckRows41: [number, number][] = [[5.6, 8.1], [9.2, 11.15], [12.05, 13.75]];
  const neckRows43: [number, number][] = [[5.6, 8.1], [9.2, 11.15], [12.05, 13.75]];
  const k45Rows: [number, number][] = [[5.4, 8.0], [9.0, 11.2]];
  const k39Bands: [number, Col][] = [[3.9, C.shop], [13.95, C.red], [14.5, C.stone], [99, C.slate]];
  /** K39's white sill and springing courses, in the piers between its window columns (t0..t1 the front's run) */
  const k39Courses = (tools: BuildingTools, F: FR, t0: number, t1: number, cols: number[], w: number) => {
    const cuts = [t0, ...cols.flatMap(c => [c - w / 2 - 0.02, c + w / 2 + 0.02]), t1];
    for (const y of [4.12, 6.15, 7.5, 9.45, 10.9, 12.75]) for (let k = 0; k < cuts.length; k += 2) {
      if (cuts[k + 1] - cuts[k] > 0.1) longBand(tools, F, cuts[k], cuts[k + 1], y, y + 0.12, 0.04, C.stone);
    }
    // the sill course runs under the windows too
    for (const y of [4.12, 7.5, 10.9]) for (const c of cols) longBand(tools, F, c - w / 2 - 0.02, c + w / 2 + 0.02, y, y + 0.12, 0.06, C.stone);
  };

  const fCanal: Front = {
    tag: 'w04-300',
    a: A,
    b: [A[0] + U[0] * 23.6, A[1] + U[1] * 23.6],
    n: N,
    ownEdge: true, joinSplit: true,
    segs: [
      { // K39: the shopfront, two window columns
        s: [0, 4.62],
        bands: k39Bands,
        wins: [
          // the shop's windows (canal and Nieuwe Hoogstraat): open retail bays between the pilasters (live retail, 2D sweep 2026-12-18)
          retailBay(1.05, 1.5, [0.5, 3.3]),
          retailBay(3.2, 1.5, [0.5, 3.3]),
          ...cells([1.4, 3.22], 1.15, k39Rows, SASH(2, 2)),
        ],
      },
      { // K41: door in the first bay over the stoop, tall ground windows, three bays on three storeys
        s: [4.62, 10.85],
        // the hardstone plinth (1.4 m) with the barred cellar door under the landing and barred souterrain windows under the
        // other bays; the door stands on the landing at the plinth top (recording_2025-07-03_03-29-47_03177, July 2025)
        bands: [[1.4, C.plinth], [99, C.brick]],
        wins: [
          {s: 5.93, w: 1.1, y: [1.45, 4.4], o: DOOR(C.dark, 2.0)},
          {s: 5.93, w: 0.75, y: [0.05, 1.2], o: {...BARS, cols: 3, back: C.dark}},
          ...cells([7.87, 9.63], 1.05, [[0.3, 1.2]], BARS),
          ...cells([7.87, 9.75], 1.25, [[1.5, 4.5]], SASH(2, 2)),
          ...cells([5.93, 7.87, 9.75], 1.25, neckRows41, SASH(2, 2)),
        ],
      },
      { // K43: tall ground windows, the door in the third bay over the stoop
        s: [10.85, 17.29],
        // the hardstone plinth (1.4 m): the glazed double cellar door under the first bay, a barred souterrain window under the
        // second, a four-pane cellar light under the landing (recording_2025-07-03_03-29-47_03178, July 2025)
        bands: [[1.4, C.plinth], [99, C.brick]],
        wins: [
          {s: 15.95, w: 1.1, y: [1.45, 4.4], o: DOOR(C.dark, 2.0)},
          {s: 12.55, w: 1.05, y: [0.05, 1.3], o: DOOR(C.dark, 0.75, 2)},
          {s: 13.9, w: 1.05, y: [0.3, 1.2], o: BARS},
          {s: 16.3, w: 0.95, y: [0.15, 1.1], o: SASH(2, 2)},
          ...cells([12.15, 14.05], 1.25, [[1.5, 4.5]], SASH(2, 3)),
          ...cells([12.15, 14.05, 15.95], 1.3, neckRows43, SASH(2, 2)),
        ],
      },
      { // K45: three bays on the raised ground floor and two storeys, the door in the third bay
        s: [17.29, 23.6],
        // the hardstone plinth with two barred souterrain windows and the cellar door under the landing; its top just under the
        // door sill (recording_2025-07-03_03-29-47_03179, July 2025)
        bands: [[1.15, C.plinth], [99, C.pink]],
        wins: [
          ...cells([18.5, 20.55], 1.05, [[0.25, 1.05]], BARS),
          {s: 23.0, w: 0.75, y: [0.05, 1.0], o: DOOR(C.dark)},
          ...cells([18.5, 20.55], 1.25, [[1.5, 4.3]], SASH(2, 2)),
          {s: 22.55, w: 1.15, y: [1.2, 4.3], o: DOOR(C.dark, 2.5)},
          ...cells([18.5, 20.55, 22.55], 1.26, k45Rows, SASH(2, 3)),
        ],
      },
    ],
    extra: (tools, F) => {
      // K39: window heads, the dentil cornice, the canal dormer
      k39Heads(tools, F, [1.4, 3.22], 1.15, k39Rows.map(r => r[1]));
      k39Courses(tools, F, 0, 4.62, [1.4, 3.22], 1.15);
      longBand(tools, F, 0, 4.62, 13.95, 14.5, 0.3, C.stone);
      for (let t = 0.2; t < 4.5; t += 0.55) slab(tools, F.f, t, 13.62, 0.22, 0.3, 0.12, C.stone, 0);
      slab(tools, F.f, 1.8, 14.5, 1.8, 1.4, 0.9, C.stone, -0.3);
      gableLight(tools, F, 1.8, 1.4, 14.65, 15.75, 0.6, 1);
      // K41: door surround, the stoop, the neck gable with white claws, the attic light
      doorSurround(tools, F, 5.93, 1.1, 1.45, 4.4);
      // the landing with its flight down south along the front, black iron rails (03177)
      stoop(tools, F.f, {t0: 5.15, t1: 6.65, top: 1.4, depth: 1.3, flights: [{t: 6.65, dir: 1, n: 4}], stone: C.plinth, rail: C.slate});
      const dress = {flush: true, brick: C.brick, stone: C.stone, frame: C.frame, footY: 14.1, band: 0.22, feet: {kind: 'carved' as const, w: 1.65, h: 1.0}, crest: {kind: 'palmette' as const, h: 0.8}};
      const hoist = (s: number, y: number) => drawHoistBeam(tools, F, s, y, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      bellGable(tools, F.f, {x0: 4.64, x1: 10.83, axis: 7.87, neckHalf: 1.22, shoulderY: 14.45, clawTopY: 16.9, corniceY: 17.4, corniceH: 0.24, corniceHalf: 1.54, apexY: 18.35, thick: 0.45},
        {...dress, lights: [{s: 7.87, w: 1.25, y: [14.3, 15.55], cols: 3, rows: 2, sill: C.stone}]});
      hoist(7.87, 16.75);
      // K43: the same, door in the third bay
      doorSurround(tools, F, 15.95, 1.1, 1.45, 4.4);
      // the landing with its flight down north along the front, black iron rails (03178)
      stoop(tools, F.f, {t0: 15.2, t1: 17.2, top: 1.4, depth: 1.3, flights: [{t: 15.2, dir: -1, n: 4}], stone: C.plinth, rail: C.slate});
      bellGable(tools, F.f, {x0: 10.87, x1: 17.27, axis: 14.05, neckHalf: 1.22, shoulderY: 14.45, clawTopY: 16.65, corniceY: 17.15, corniceH: 0.24, corniceHalf: 1.54, apexY: 18.1, thick: 0.45},
        {...dress, lights: [{s: 14.05, w: 1.25, y: [14.3, 15.55], cols: 3, rows: 2, sill: C.stone}]});
      hoist(14.05, 16.5);
      // K45: the stoop, the straight white cornice, the dormer
      // the landing with its flight down north along the front, black iron rails (03179)
      stoop(tools, F.f, {t0: 21.85, t1: 23.5, top: 1.2, depth: 1.3, flights: [{t: 21.85, dir: -1, n: 4}], stone: C.plinth, rail: C.slate});
      longBand(tools, F, 17.29, 23.6, 12.0, 12.7, 0.35, C.stone);
      slab(tools, F.f, 20.55, 12.7, 1.5, 1.9, 1.2, C.stone, -0.9);
      gableLight(tools, F, 20.55, 1.1, 13.4, 14.5, 0.3, 1);
    },
  };

  // the corner chamfer (bearing 336): the white two-storey oriel and the pedimented corner dormer
  const CA: P2 = [1.26, -8.65], CB: P2 = [-0.1, -8.04];
  const CU = norm2(CB[0] - CA[0], CB[1] - CA[1]);
  const fCorner: Front = {
    tag: 'chamfer-336',
    a: CA, b: CB, n: [CU[1], -CU[0]],
    ownEdge: true, joinSplit: true,
    facing: 0.9,
    segs: [{s: [0, 1.5], bands: k39Bands, wins: [retailBay(0.75, 1.1, [0.5, 3.3])]}],
    extra: (tools, F) => {
      for (const [y0, y1] of [[4.0, 7.3], [7.3, 10.5]] as [number, number][]) {
        slab(tools, F.f, 0.75, y0, 1.5, y1 - y0, 0.55, C.stone, 0);
        gableLight(tools, F, 0.75, 1.15, y0 + 0.35, y1 - 0.4, 0.55, 1);
      }
      slab(tools, F.f, 0.75, 10.5, 1.7, 0.15, 0.7, C.stone, 0);
      slab(tools, F.f, 0.75, 14.5, 1.6, 1.8, 0.4, C.stone, -0.2);
      gableLight(tools, F, 0.75, 1.0, 14.7, 16.0, 0.2, 1);
      poly(tools, F.f, 0.75, 16.3, [[-0.9, 0], [0.9, 0], [0, 0.9]], 0.5, C.stone, -0.25);
    },
  };

  // Nieuwe Hoogstraat: NH 2A, then K39's side (three columns at its east end, blind beyond, the shop pilasters below)
  const fNH: Front = {
    tag: 'w02-24',
    a: NA,
    b: [NA[0] + NU[0] * 16.81, NA[1] + NU[1] * 16.81],
    n: NN,
    ownEdge: true, joinSplit: true,
    segs: [
      { // NH 2A: shopfront, three narrow bays on three storeys
        s: [0, 4.25],
        bands: [[99, C.grey]],
        wins: [
          retailBay(2.49, 2.72, [0.4, 3.6]), // the bar's window: an open retail bay (live retail, 2D sweep 2026-12-18)
          {s: 0.63, w: 0.72, y: [0.05, 3.4], o: DOOR(C.dark, 2.5)},
          ...cells([0.9, 2.2, 3.5], 0.82, [[5.1, 6.9], [7.6, 9.5], [10.2, 11.8]], SASH(2, 2)),
        ],
      },
      { // K39's side
        s: [4.25, 16.81],
        bands: k39Bands,
        wins: [
          ...[5.75, 8.7, 11.7, 14.7].map(s => retailBay(s, 2.4, [0.5, 3.3])),
          ...cells([5.75, 8.25, 10.05], 1.1, k39Rows, SASH(2, 2)),
        ],
      },
    ],
    extra: (tools, F) => {
      // shop pilasters and fascia of K39, its window heads, the cornice and dentils, the dormer
      for (const s of [4.45, 7.2, 10.2, 13.2, 16.2]) slab(tools, F.f, s, 0, 0.35, 3.9, 0.15, C.shop, 0);
      k39Heads(tools, F, [5.75, 8.25, 10.05], 1.1, k39Rows.map(r => r[1]));
      k39Courses(tools, F, 4.25, 16.81, [5.75, 8.25, 10.05], 1.1);
      longBand(tools, F, 4.25, 16.81, 13.95, 14.5, 0.3, C.stone);
      for (let t = 4.5; t < 16.7; t += 0.55) slab(tools, F.f, t, 13.62, 0.22, 0.3, 0.12, C.stone, 0);
      slab(tools, F.f, 10.0, 14.5, 1.6, 1.5, 0.9, C.stone, -0.3);
      gableLight(tools, F, 10.0, 1.2, 14.65, 15.8, 0.6, 1);
      poly(tools, F.f, 10.0, 16.0, [[-0.95, 0], [0.95, 0], [0, 0.6]], 0.9, C.stone, -0.3);
      // NH 2A: the shop fascia, the small neck gable and its light
      slab(tools, F.f, 2.12, 3.95, 4.2, 0.5, 0.12, C.dark, 0);
      scrollNeckGable(tools, F.f, {x0: 0.02, x1: 4.23, axis: 2.15, neckHalf: 1.02, shoulderY: 12.65, clawTopY: 14.7, corniceY: 14.8, corniceH: 0.22, corniceHalf: 1.26, apexY: 15.75, crown: 'segment', thick: 0.45},
        {flush: true, brick: C.grey, stone: C.stone, frame: C.frame, footY: 12.35, scroll: 0.22, wingTop: 0.24, crownHalf: 0.8, shell: true, lights: [{s: 2.15, w: 0.9, y: [12.5, 13.7], cols: 1, glass: C.stone, sill: C.stone}]});
      drawHoistBeam(tools, F, 2.15, 14.2, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
    },
  };

  // the Onkelboerensteeg side of K45 (bearing 202): no panorama sees it; an inferred sash grid on its storeys
  const AL: P2 = [-12.25, 12.16], AN: P2 = [Math.sin(202 * Math.PI / 180), -Math.cos(202 * Math.PI / 180)];
  const isAlley = (w: {n: P2; cx: number; cz: number}) => w.n[0] * AN[0] + w.n[1] * AN[1] > 0.95
    && Math.abs((w.cx - AL[0]) * AN[0] + (w.cz - AL[1]) * AN[1]) < 0.5;
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (partyWall(w) || !isAlley(w) || w.len < 2.5) return null;
    const ys = ([[1.5, 4.0], [5.4, 7.6], [9.0, 11.0]] as [number, number][]).filter(y => y[0] >= w.yb + 0.3 && y[1] < w.yt - 0.4);
    return {bands: [[99, C.pink]], rows: ys.map(y => ({y, pitch: 2.6, w: 1.05, o: {...SASH(2), depth: 0.15}}))};
  };

  // houseShells splits a front wall at its neighbours' roof corners: an opening across such a split is one window cut on both pieces
  for (const f of [fCanal, fNH]) for (const g of f.segs) g.wins = g.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal, fCorner, fNH],
    wall: C.brick,
    roof: C.slate,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 && Math.max(...s.rings[0].map(p => p[1])) > 17 ? C.tile : C.slate),
    zoned: zoneForWall,
    plain: w => partyWall(w) || !isAlley(w) || w.len < 2.5,
  });
}
