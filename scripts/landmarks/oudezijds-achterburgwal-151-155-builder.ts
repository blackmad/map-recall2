import type {BuildingTools} from './cultural-builders';
import * as T from 'three';
import {poly, put, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, flushFront, longBand, retailBay, roofSlope, type Front, type P2, type PointedHead, type Win} from './hand-block-kit';
import {houseShells} from './canal-ensemble-kit';
import source from './oudezijds-achterburgwal-151-155-footprints.json';

/**
 * Oudezijds Achterburgwal 151-155 and Oude Hoogstraat 2-12 (monument cluster round the Walenpleintje / Oude Hoogstraat: the
 * east bank of the OZA south of the Oude Hoogstraat and the south side of the Oude Hoogstraat). Seven BAG panden (verblijfsobject
 * addresses, api.data.amsterdam.nl): 0 = 0363100012178732 OZA 153, 1 = 0363100012178734 Oude Hoogstraat 2 (the corner),
 * 2 = 0363100012178733 OZA 151, 3 = 0363100012171213 OZA 155 / Walenpleintje 155, 4 = 0363100012178736 Oude Hoogstraat 6,
 * 5 = 0363100012178737 Oude Hoogstraat 8, 6 = 0363100012171210 Oude Hoogstraat 12. Oude Hoogstraat 4 and 10 are not monuments
 * and stay on the tiles (the street front has gaps at s 18.9..24.2 and 4.2..8.9); Walenpleintje 157 (0363100012171205) fronts
 * the closed Walenpleintje, which no panorama reaches, and stays on the tiles too. The house order was checked against the BAG
 * addresses before laying out: along the canal from the Oude Hoogstraat corner OH 2, 151, 153, 155; along the street from the
 * east OH 12, (10), 8, 6, (4), 2.
 *
 * Every street front is read off rectified Gemeente Amsterdam panoramas (CC BY 4.0) on a metre grid (artifacts/walen2/front.ts,
 * a scratch rectifier over pand-reference/rectify.ts): the canal front from across the water, December 2021 leaf-off
 * TMX7316010203-002356_pano_0005_000004 (151-155), February 2023 TMX7316010203-002963_pano_0004_000064 (OH 2's canal side),
 * checked on January 2019 TMX7316010203-001051_pano_0002_001243 and January 2025 b_20250108_1349_Track16_Sphere_00039; the
 * Oude Hoogstraat from the street, March 2017 TMX7316010203-000227_pano_0000_000226 (OH 6, 8), January 2019
 * TMX7316010203-001051_pano_0002_001542 (OH 12), July 2025 recording_2025-07-03_03-29-47_02985 and December 2022
 * TMX7316010203-002862_pano_0005_000058 (OH 2's street gable). Each crop's camera stands a little off its published position (the
 * street crops from 3-4 m read about 10 per cent large): every reading is written in its crop's own s and y and mapped onto the
 * BAG front by `cropMap`. Register texts (read first):
 *  - OZA 151, 153, 155 (rm 46, 47, 48): houses of 1642/43 sharing one lisenengevel, the ground floors rebuilt in the 19th c.
 *    Near-black brick, nine window columns on three storeys, pilasters, a top storey with a pedimented window over each house's
 *    middle column (the outer columns of 151 and 155 blind there, with a white claw piece on 151's corner), an attic band with
 *    four oculi in white cartouches round a square light, a white architrave, frieze and cornice raised over 153, two hoist-beam
 *    hoods; 151's door, transom and cellar hatch, 153's white stucco pui with mezzanine, 155's arched ground-floor windows;
 *  - Oude Hoogstraat 2 (rm 518443): J. Stuyt and Jos. Th. J. Cuypers 1901-02, Neo-Dutch Renaissance corner shop-house, red brick,
 *    cross windows with stone sills, quoins and keystones, a stepped gable with stone-capped steps and a lion on the street front
 *    (three bays, shopfront with an inscription band), on the canal side the near-blind corner travee under a stepped gable with a
 *    window and a lion, the two-bay part under a straight cornice, a second door with an 18-light transom;
 *  - Oude Hoogstraat 6 (gm 212032): 1878, three bays, dark painted brick, segmental-headed windows with stucco keystones, a
 *    wooden entablature over the symmetric shopfront and the stair door, a cornice on four consoles, a small dormer with a pediment;
 *  - Oude Hoogstraat 8 (rm 2007): 17th-c. front altered to a point gable, two bays, the gable's light and loading door;
 *  - Oude Hoogstraat 12 (rm 2008): front under a carved raised cornice (XVIIIb), two bays on four storeys over a shop.
 * Roofs: each house redrawn whole from its BAG footprint (`houseShells`): flat-topped behind the lisenen cornice, OH 2's saddle
 * running along the canal (its street gable is the saddle's end) with a cross roof behind the canal-side gable, OH 8 gable-fronted
 * (`across`), OH 6 and 12 flat-topped. Not drawn: the lions' carving (a stone block), the oculi cartouches' and keystones'
 * relief, the inscription's letters and the relief tableau over OH 2's shop, OH 2's year anchors, OH 6's cast-iron anchors and
 * window guards, the shop signs and awnings, the hoist beams' irons. Back walls face closed courts no panorama reaches: plain.
 */
const C = {
  lisenen: 'pink',
  oh2: 'brick',
  oh6: 'blue',
  oh8: 'greyBrick',
  oh12: 'red',
  sand: 'gold',
  shop: 'copper',
  redDoor: 'white',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 2, frame: Col = C.frame): OpenOpts => ({depth: 0.17, edge: 0.08, bar: 0.05, frame, cols, rows});
const DOOR = (bars: number[] = [], back: Col = C.dark, frame: Col = C.frame): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame, bars, back});
/** a cross window (kruisvenster): mullion and transom, the transom at 60 per cent */
const CROSS = (h: number): OpenOpts => ({depth: 0.18, edge: 0.08, bar: 0.07, frame: C.frame, cols: 2, rows: 1, bars: [h * 0.6]});
/** an oculus: a dark light set in, no bars */
const OCULUS: OpenOpts = {depth: 0.18, edge: 0, back: C.dark};
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const r2 = (v: number) => Math.round(v * 100) / 100;

/** Oude Hoogstraat 2's street-gable lights [s, w, y0, y1]: a three-light window over the third storey, one light above */
const OH2_LIGHTS: [number, number, number, number][] = [[26.02, 0.4, 15.0, 15.68], [26.67, 0.7, 15.0, 15.68], [27.32, 0.4, 15.0, 15.68], [26.67, 0.66, 16.0, 16.68]];
/** the canal front: from Oude Hoogstraat 2's corner south to 155's south corner (s runs from A) */
const A: P2 = [1.86, -17.1], B: P2 = [-10.91, 4.7];
const U = norm2(B[0] - A[0], B[1] - A[1]);
const N: P2 = [-U[1], U[0]];
const LEN = 25.26;
/** the Oude Hoogstraat front: from 12's east corner west to the canal corner (s runs from OA) */
const OA: P2 = [28.64, -5.5], OB: P2 = [1.86, -17.1];
const OU = norm2(OB[0] - OA[0], OB[1] - OA[1]);
const ON: P2 = [-OU[1], OU[0]];
const OLEN = 29.18;

/** a crop reading mapped onto the BAG front (oudezijds-achterburgwal-133-149's method): s linearly from the house's crop edges
 * [p0, p1] onto its BAG edges [b0, b1]; y about the 2.44 m eye by `ky`, plus `dy` (the crop's pavement against the house's ground) */
function cropMap(p0: number, p1: number, b0: number, b1: number, ky: number, dy = 0) {
  const k = (p1 - p0) / (b1 - b0);
  const y = (v: number) => r2(2.44 + (v - 2.44) / ky + dy);
  return {s: (v: number) => r2(b0 + (v - p0) / k), w: (v: number) => r2(v / k), y};
}
type CropMap = ReturnType<typeof cropMap>;
const win = (m: CropMap, s: number, w: number, y0: number, y1: number, o: OpenOpts, head?: PointedHead): Win =>
  ({s: m.s(s), w: m.w(w), y: [Math.max(0.05, m.y(y0)), m.y(y1)], o, ...(head ? {head: {...head, spring: m.y(head.spring)}} : {})});
/** a shop window read as an open retail bay (live retail, 2D sweep 2026-12-17): the void over the stall riser, frames kept. OH 6's
 * two windows stand 0.87 m off the pavement and stay glazed: the live front in a bay that high left the room's walls bare
 * (in-game frame 2026-12-18). */
const shopBay = (m: CropMap, s: number, w: number, y0: number, y1: number): Win => retailBay(m.s(s), m.w(w), [Math.max(0.1, m.y(y0)), m.y(y1)]);

// canal crops: 151-155 on the December 2021 view (s = px/50 - 1, pavement at y 0.74); OH 2 on the February 2023 view
const m151 = cropMap(8.0, 13.74, 8.17, 13.95, 1.0, -0.74);
const m153 = cropMap(13.74, 19.56, 13.95, 19.64, 1.0, -0.74);
const m155 = cropMap(19.56, 24.7, 19.64, 25.26, 1.0, -0.74);
const mO2 = cropMap(-0.33, 7.67, 0, 8.17, 1.0, -0.5);
// street crops (3-4 m off the front: they read about 10 per cent large)
const m12 = cropMap(0.0, 4.7, 0, 4.16, 1.13, -0.81);
const m8 = cropMap(8.9, 13.8, 8.85, 13.39, 1.087, -0.61);
const m6 = cropMap(13.8, 19.9, 13.39, 18.94, 1.087, -0.61);

/** a light on a gable solid: frame bars round a dark pane, `mull` mullions */
function gableLight(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, out = 0, mull = 0, frame: Col = C.frame) {
  const e = 0.08;
  slab(b, F.f, s, y0 + e, w - 2 * e, y1 - y0 - 2 * e, 0.06, C.dark, out);
  for (const t of [s - w / 2 + e / 2, s + w / 2 - e / 2]) slab(b, F.f, t, y0, e, y1 - y0, 0.1, frame, out);
  for (const y of [y0, y1 - e]) slab(b, F.f, s, y, w - 2 * e, e, 0.1, frame, out);
  for (let k = 1; k <= mull; k++) slab(b, F.f, s - w / 2 + (w * k) / (mull + 1), y0 + e, 0.06, y1 - y0 - 2 * e, 0.1, frame, out);
}
/** an outline extruded `d` off the wall from `out`, with rectangular or listed holes (each hole an outline, wound either way) */
function holed(b: BuildingTools, F: FR, outline: [number, number][], holes: [number, number][][], d: number, c: Col, out: number) {
  const sh = new T.Shape(outline.map(p => new T.Vector2(p[0], p[1])));
  for (const h of holes) sh.holes.push(new T.Path(h.map(p => new T.Vector2(p[0], p[1]))));
  put(b, F.f, new T.ExtrudeGeometry(sh, {depth: d, bevelEnabled: false}), 0, 0, out, c);
}
const ellipse = (s: number, y: number, rx: number, ry: number, n = 14): [number, number][] =>
  Array.from({length: n}, (_, i) => [s + rx * Math.cos((2 * Math.PI * i) / n), y + ry * Math.sin((2 * Math.PI * i) / n)] as [number, number]);
const rect = (s: number, w: number, y0: number, y1: number): [number, number][] => [[s - w / 2, y0], [s + w / 2, y0], [s + w / 2, y1], [s - w / 2, y1]];
/**
 * A stepped gable: from `base` the outline rises in steps, each [half-width, top y], to the crown block; each tread capped with a
 * stone plate. `thick` deep, standing `out` off the wall plane (negative: set into it).
 */
function stepGable(b: BuildingTools, F: FR, cx: number, base: number, steps: [number, number][], thick: number, out: number, wall: Col,
  holes: [number, number][][] = []) {
  const right: [number, number][] = [];
  let y = base;
  for (const [h, top] of steps) { right.push([cx + h, y], [cx + h, top]); y = top; }
  const left = right.map(([x, yy]) => [2 * cx - x, yy] as [number, number]).reverse();
  holed(b, F, [...right, ...left], holes, thick, wall, out);
  for (let k = 0; k < steps.length; k++) {
    const [h, top] = steps[k], hn = k + 1 < steps.length ? steps[k + 1][0] : 0;
    const tread = k + 1 < steps.length ? h - hn + 0.08 : 2 * h + 0.1;
    if (k + 1 < steps.length) for (const sgn of [-1, 1]) slab(b, F.f, cx + sgn * (hn + tread / 2 - 0.04), top, tread, 0.1, thick + 0.1, C.stone, out - 0.05);
    else slab(b, F.f, cx, top, tread, 0.12, thick + 0.1, C.stone, out - 0.05);
  }
}
/** Neo-Renaissance dressings round a window: stone jamb blocks at three heights, three lintel blocks, a sill */
function dressings(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number) {
  for (const sgn of [-1, 1]) for (const y of [y0 + 0.05, (y0 + y1) / 2 - 0.11, y1 - 0.3]) slab(b, F.f, s + sgn * (w / 2 + 0.13), y, 0.22, 0.22, 0.09, C.stone, 0);
  for (const t of [-w / 3, 0, w / 3]) slab(b, F.f, s + t, y1 + 0.05, 0.24, 0.26, 0.09, C.stone, 0);
  slab(b, F.f, s, y0 - 0.12, w + 0.3, 0.12, 0.13, C.stone, 0);
}

export function buildOudezijdsAchterburgwal151155(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  // each house's own street line runs through its two front corners (keizersgracht-208-216's method)
  const r3 = (v: number) => Math.round(v * 1000) / 1000;
  const lineOf = (k: number, a: P2, n: P2, u: P2) => {
    const out = (p: P2) => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1], s = (p: P2) => (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1];
    const front = raw0.nativeRings[k].map(p => [r3(p[0]), r3(p[1])] as P2).filter(p => Math.abs(out(p)) < 0.3);
    const lo = front.reduce((m, p) => (s(p) < s(m) ? p : m)), hi = front.reduce((m, p) => (s(p) > s(m) ? p : m));
    const d = norm2(hi[0] - lo[0], hi[1] - lo[1]);
    return {a: lo, n: [-d[1], d[0]] as P2};
  };
  const canal = (k: number) => lineOf(k, A, N, U), street = (k: number) => lineOf(k, OA, ON, OU);
  const roofs = houseShells(feet, raw0.surfacePand, raw0.nativeRings, {a: A, n: N}, {
    0: {depth: 99, eaves: 17.2, ridge: 17.5, run: 2, street: canal(0)},
    1: {depth: 5.0, eaves: 14.9, ridge: 18.4, rear: 14.0, street: canal(1)},
    2: {depth: 99, eaves: 17.2, ridge: 17.5, run: 2, street: canal(2)},
    3: {depth: 99, eaves: 17.2, ridge: 17.5, run: 2, street: canal(3)},
    4: {depth: 99, eaves: 11.9, ridge: 13.1, run: 3, street: street(4)},
    5: {depth: 99, eaves: m8.y(13.4), ridge: m8.y(18.3), rear: 11.0, across: true, street: street(5)},
    6: {depth: 99, eaves: m12.y(19.0), ridge: 17.4, run: 2, street: street(6)},
  });
  const flushed = flushFront(flushFront(roofs.surfaces, {a: A, b: B}, 0, LEN, 0.3), {a: OA, b: OB}, 0, OLEN, 0.2);
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: flushed};

  // ---- the canal front ----
  const cols151: [number, number][] = [[9.0, 1.0], [10.86, 1.5], [12.7, 1.0]];
  const cols153: [number, number][] = [[14.8, 1.0], [16.64, 1.5], [18.5, 1.0]];
  const cols155: [number, number][] = [[20.6, 1.0], [22.4, 1.5], [24.2, 1.0]];
  const rows = (m: CropMap, cols: [number, number][], top: number[]): Win[] => [
    ...cols.map(([s, w]) => win(m, s, w, 6.4, 9.0, SASH(2, 3))),
    ...cols.map(([s, w]) => win(m, s, w, 9.7, 11.9, SASH(2, 3))),
    ...top.map(i => win(m, cols[i][0], cols[i][1], 12.84, 14.4, SASH(2, 2))),
  ];
  const fCanal: Front = {
    tag: 'w01-301',
    a: A,
    b: B,
    n: N,
    ownEdge: true,
    segs: [
      { // Oude Hoogstraat 2's canal side: the near-blind corner travee over the shop, the two-bay part, the second door
        s: [0, 8.17],
        bands: [[99, C.oh2]],
        wins: [
          win(mO2, 0.42, 0.8, 1.0, 4.5, {...SASH(1, 2, C.stone), depth: 0.2}),
          win(mO2, 1.92, 0.8, 1.0, 4.5, {...SASH(1, 2, C.stone), depth: 0.2}),
          win(mO2, 0.92, 1.17, 5.83, 8.17, CROSS(2.34)),
          ...[4.67, 6.58].flatMap(s => [[5.83, 8.0], [9.0, 11.17], [12.33, 14.5]].map(([y0, y1]) => win(mO2, s, 1.17, y0, y1, CROSS(y1 - y0)))),
          win(mO2, 5.6, 1.0, 2.9, 4.5, SASH(3, 2)),
          win(mO2, 7.08, 0.8, 0.9, 3.0, DOOR([], C.dark, C.stone)),
          win(mO2, 7.08, 0.9, 3.2, 4.5, SASH(3, 3)),
        ],
      },
      { // 151: three columns, the door and transom, the cellar hatch; the top storey's outer column blind
        s: [8.17, 13.95],
        bands: [[99, C.lisenen]],
        wins: [
          win(m151, 9.0, 1.6, 0.8, 1.9, {...DOOR([]), depth: 0.15}),
          win(m151, 9.0, 1.0, 2.6, 5.7, SASH(2, 3)),
          win(m151, 10.86, 1.5, 2.6, 5.7, SASH(2, 3)),
          win(m151, 12.7, 1.0, 3.4, 5.7, SASH(2, 2)),
          win(m151, 12.7, 1.0, 0.8, 3.3, DOOR([])),
          ...rows(m151, cols151, [1, 2]),
          win(m151, 12.7, 0.42, 15.2, 15.8, OCULUS, {spring: 15.6, seg: 3, segmental: true}),
        ],
      },
      { // 153: the white stucco pui (door, shop window, door; mezzanine lights), three columns above, the attic light
        s: [13.95, 19.64],
        bands: [[m153.y(6.3), C.stone], [99, C.lisenen]],
        wins: [
          win(m153, 14.8, 1.0, 0.8, 3.0, DOOR([])),
          win(m153, 16.64, 2.3, 0.9, 3.0, {...SASH(1, 1, C.dark), depth: 0.2}),
          win(m153, 18.5, 1.0, 0.8, 3.0, DOOR([])),
          win(m153, 14.8, 0.9, 3.7, 5.6, SASH(2, 2, C.dark)),
          win(m153, 16.64, 1.6, 3.7, 5.6, SASH(3, 2, C.dark)),
          win(m153, 18.5, 0.9, 3.7, 5.6, SASH(2, 2, C.dark)),
          ...rows(m153, cols153, [0, 1, 2]),
          win(m153, 16.64, 0.9, 15.3, 16.4, SASH(2, 2)),
          ...[14.8, 18.5].map(s => win(m153, s, 0.42, 15.2, 15.8, OCULUS, {spring: 15.6, seg: 3, segmental: true})),
        ],
      },
      { // 155: two arched ground-floor windows and the door, the lights over them, three columns; top storey's outer column blind
        s: [19.64, 25.26],
        bands: [[99, C.lisenen]],
        wins: [
          win(m155, 20.55, 0.9, 1.0, 3.1, SASH(2, 2), {spring: 2.65, seg: 4, segmental: true}),
          win(m155, 22.15, 1.3, 1.0, 3.1, SASH(2, 2), {spring: 2.65, seg: 4, segmental: true}),
          win(m155, 24.05, 1.1, 0.8, 3.1, DOOR([])),
          win(m155, 20.6, 0.9, 3.9, 5.6, SASH(2, 2)),
          win(m155, 22.3, 1.2, 3.9, 5.6, SASH(2, 2)),
          win(m155, 24.0, 1.0, 3.9, 5.6, SASH(2, 2)),
          ...rows(m155, cols155, [0, 1]),
          win(m155, 20.6, 0.42, 15.2, 15.8, OCULUS, {spring: 15.6, seg: 3, segmental: true}),
        ],
      },
    ],
    extra: (tools, F) => {
      // OH 2: the shop's white frame and dark fascia, the sill course, dressings, quoins, the cornice of the two-bay part
      for (const s of [-0.25, 1.17, 2.5]) slab(tools, F.f, mO2.s(s), 0, 0.22, mO2.y(4.6), 0.08, C.stone, 0);
      longBand(tools, F, 0, mO2.s(2.6), mO2.y(4.6), mO2.y(5.05), 0.12, C.shop);
      longBand(tools, F, 0, 8.17, mO2.y(5.7), mO2.y(5.82), 0.08, C.stone);
      dressings(tools, F, mO2.s(0.92), 1.25, mO2.y(5.83), mO2.y(8.17));
      for (const s of [4.67, 6.58]) for (const [y0, y1] of [[5.83, 8.0], [9.0, 11.17], [12.33, 14.5]]) dressings(tools, F, mO2.s(s), 1.25, mO2.y(y0), mO2.y(y1));
      dressings(tools, F, mO2.s(5.6), 1.05, mO2.y(2.9), mO2.y(4.5));
      for (const s of [6.55, 7.55]) slab(tools, F.f, mO2.s(s), 0.05, 0.2, mO2.y(4.55) - 0.05, 0.05, C.stone, 0);
      slab(tools, F.f, mO2.s(7.08), mO2.y(4.55), 1.25, 0.25, 0.06, C.stone, 0);
      for (let y = 5.2; y < 14.6; y += 0.7) slab(tools, F.f, 0.2 + ((Math.round(y / 0.7) % 2) ? 0.06 : 0), y, ((Math.round(y / 0.7) % 2) ? 0.5 : 0.38), 0.24, 0.1, C.stone, 0);
      longBand(tools, F, mO2.s(3.9), 8.17, mO2.y(15.15), mO2.y(15.42), 0.22, C.stone);
      // OH 2: the stepped cross gable over the corner travee, its light, the lion's block; the cross roof behind it
      const gc = mO2.s(2.46), gb = 14.9;
      poly(tools, F.f, 0, 0, [[gc - 2.3, gb], [gc + 2.3, gb], [gc, gb + 3.4]], 2.6, C.tile, -2.95);
      stepGable(tools, F, gc, gb, [[2.62, mO2.y(16.25)], [2.25, mO2.y(16.75)], [1.88, mO2.y(17.25)], [1.5, mO2.y(17.75)], [1.12, mO2.y(18.25)], [0.52, mO2.y(19.75)]], 0.45, -0.35, C.oh2);
      gableLight(tools, F, mO2.s(2.25), 1.45, mO2.y(15.4), mO2.y(17.0), 0.1, 1);
      dressings(tools, F, mO2.s(2.25), 1.5, mO2.y(15.4), mO2.y(17.0));
      slab(tools, F.f, gc, mO2.y(19.87), 0.42, 1.2, 0.4, C.plinth, -0.3);

      // the lisenen front: pilasters between the columns, 153's pui, 155's band, 151's claw piece
      const pil = [8.2, 9.8, 11.9, 13.74, 15.6, 17.7, 19.56, 21.38, 23.42, 24.55];
      for (const s0 of pil) {
        const s = s0 < 13.8 ? m151.s(s0) : s0 < 19.5 ? m153.s(s0) : m155.s(s0);
        const y0 = s0 >= 13.7 && s0 <= 19.6 ? m153.y(6.35) : 0.05;
        slab(tools, F.f, Math.min(25.1, Math.max(8.32, s)), y0, 0.3, m153.y(16.45) - y0, 0.05, C.lisenen, 0);
      }
      for (const s of [13.85, 15.6, 17.75, 19.45]) slab(tools, F.f, Math.min(19.5, m153.s(s)), 0.05, 0.32, m153.y(6.0) - 0.05, 0.13, C.stone, 0);
      longBand(tools, F, 13.95, 19.64, m153.y(3.1), m153.y(3.6), 0.08, C.stone);
      longBand(tools, F, 13.95, 19.64, m153.y(6.0), m153.y(6.35), 0.18, C.stone);
      longBand(tools, F, 19.64, 25.26, m155.y(6.2), m155.y(6.35), 0.06, C.stone);
      slab(tools, F.f, m153.s(16.64), m153.y(0.8), m153.w(2.4), 0.3, 0.06, C.stone, 0);
      poly(tools, F.f, 0, 0, [[8.17, m151.y(13.1)], [8.6, m151.y(13.3)], [8.95, m151.y(14.2)], [9.2, m151.y(15.6)], [9.25, m151.y(16.8)], [8.17, m151.y(16.8)]], 0.18, C.stone, 0);
      // pediments over each house's middle column on the top storey
      for (const [m, s] of [[m151, 10.86], [m153, 16.64], [m155, 22.4]] as [CropMap, number][]) {
        const c = m.s(s), y = m.y(14.45);
        slab(tools, F.f, c, y, 1.9, 0.12, 0.14, C.stone, 0);
        poly(tools, F.f, c, y + 0.12, [[-0.95, 0], [0.95, 0], [0, 0.55]], 0.12, C.stone, 0);
      }
      // the attic band: four oculi in white cartouches round 153's square light
      for (const [m, s] of [[m151, 12.7], [m153, 14.8], [m153, 18.5], [m155, 20.6]] as [CropMap, number][]) {
        holed(tools, F, ellipse(m.s(s), m.y(15.5), 0.5, 0.62), [ellipse(m.s(s), m.y(15.52), 0.25, 0.36)], 0.1, C.stone, 0);
      }
      // the architrave, frieze and cornice (raised over 153), the two hoist-beam hoods
      longBand(tools, F, 8.17, 25.26, m153.y(16.45), m153.y(16.9), 0.1, C.stone);
      for (const [s0, s1, dy] of [[8.17, 13.95, 0], [13.95, 19.64, 0.15], [19.64, 25.26, 0]] as [number, number, number][]) {
        longBand(tools, F, s0, s1, m153.y(17.75) + dy, m153.y(17.95) + dy, 0.22, C.stone);
        longBand(tools, F, s0, s1, m153.y(17.95) + dy, m153.y(18.5) + dy, 0.55, C.stone);
      }
      slab(tools, F.f, m151.s(10.7), m151.y(16.6), 0.45, 1.2, 0.6, C.stone, 0);
      slab(tools, F.f, m153.s(16.7), m153.y(17.2), 0.4, 1.0, 0.6, C.stone, 0);
    },
  };

  // ---- the Oude Hoogstraat front ----
  const fStreet: Front = {
    tag: 'w05-24',
    a: OA,
    b: OB,
    n: ON,
    ownEdge: true,
    segs: [
      { // 12: the shop window and door under the fascia, two columns on four storeys
        s: [0, 4.16],
        bands: [[99, C.oh12]],
        wins: [
          shopBay(m12, 1.8, 2.4, 1.0, 4.3),
          win(m12, 3.55, 0.9, 0.6, 4.2, DOOR([3.0], C.dark, C.shop)),
          ...[1.44, 3.36].flatMap(s => [[5.4, 7.6], [8.4, 10.5], [11.4, 13.3], [14.3, 15.9]].map(([y0, y1]) => win(m12, s, 1.35, y0, y1, SASH(2, 2)))),
        ],
      },
      { // 8: the pui (doors either side of the shop window, the transom strip), two columns, the point gable's light and door
        s: [8.85, 13.39],
        bands: [[99, C.oh8]],
        wins: [
          win(m8, 10.1, 0.8, 0.6, 4.0, DOOR([], C.dark, C.shop)),
          shopBay(m8, 11.75, 1.9, 1.0, 3.5),
          win(m8, 13.15, 0.55, 0.6, 4.0, DOOR([], C.dark, C.shop)),
          win(m8, 11.55, 3.4, 4.75, 5.35, {...SASH(8, 1, C.shop), depth: 0.15}),
          ...[10.0, 12.55].flatMap(s => [[6.7, 9.0], [9.9, 12.3]].map(([y0, y1]) => win(m8, s, 1.55, y0, y1, SASH(2, 2)))),
          win(m8, 11.15, 1.6, 13.2, 14.8, SASH(4, 2)),
          win(m8, 11.25, 1.2, 15.3, 16.9, DOOR([], C.dark, C.stone)),
        ],
      },
      { // 6: the stair door and the symmetric shopfront under the entablature, three segmental-headed columns
        s: [13.39, 18.94],
        bands: [[m6.y(1.3), C.plinth], [99, C.oh6]],
        wins: [
          win(m6, 14.65, 0.65, 0.9, 3.6, DOOR([], C.redDoor, C.stone)),
          win(m6, 15.9, 1.3, 1.4, 3.7, {...SASH(1, 1, C.stone), depth: 0.2}),
          win(m6, 17.05, 0.75, 0.9, 3.6, DOOR([], C.redDoor, C.stone)),
          win(m6, 18.25, 1.4, 1.4, 3.7, {...SASH(1, 1, C.stone), depth: 0.2}),
          ...[15.9, 18.25].map(s => win(m6, s, 1.3, 3.9, 4.6, {...SASH(1, 1, C.stone), depth: 0.12, back: C.dark})),
          ...[15.1, 16.8, 18.4].flatMap(s => [[5.9, 7.9], [8.7, 10.6]].map(([y0, y1]) => win(m6, s, 1.2, y0, y1, SASH(2, 2), {spring: y1 - 0.2, seg: 3, segmental: true}))),
        ],
      },
      { // 2: the shopfront (two windows round the door) under the inscription band, three bays of cross windows, the step gable
        s: [24.15, 29.18],
        bands: [[99, C.oh2]],
        wins: [
          ...[25.18, 28.18].map(s => ({s, w: 1.2, y: [0.6, 3.5] as [number, number], o: {...SASH(1, 2, C.stone), depth: 0.2}})),
          {s: 26.68, w: 1.1, y: [0.05, 3.5], o: DOOR([], C.dark, C.stone)},
          ...[25.18, 26.68, 28.18].map(s => ({s, w: 1.15, y: [3.65, 4.2] as [number, number], o: {...SASH(3, 1, C.stone), depth: 0.12}})),
          ...[25.18, 26.68, 28.18].flatMap(s => [[5.33, 7.5], [8.5, 10.67], [11.83, 14.0]].map(([y0, y1]) => ({s, w: 1.15, y: [y0, y1] as [number, number], o: CROSS(y1 - y0)}))),
          ...OH2_LIGHTS.map(([s, w, y0, y1]) => ({s, w, y: [y0, y1] as [number, number], o: {...SASH(1, 1), depth: 0.65}})),
        ],
      },
    ],
    extra: (tools, F) => {
      // 12: the fascia, the sandstone frieze with its panels, the cornice and the raised carved crest
      longBand(tools, F, 0, 4.16, m12.y(4.4), m12.y(5.0), 0.12, C.shop);
      longBand(tools, F, 0, 4.16, m12.y(16.8), m12.y(18.2), 0.1, C.sand);
      for (const s of [1.2, 3.6]) slab(tools, F.f, m12.s(s), m12.y(17.0), m12.w(1.6), m12.y(18.0) - m12.y(17.0), 0.06, C.stone, 0.1);
      longBand(tools, F, 0, 4.16, m12.y(18.2), m12.y(19.0), 0.45, C.sand);
      {
        const c = m12.s(2.4), y = m12.y(19.0), h = m12.w(1.0), rise = m12.y(21.0) - y;
        const pts: [number, number][] = [];
        for (let i = 0; i <= 8; i++) { const a = Math.PI * (i / 8); pts.push([c + h * Math.cos(a), y + rise * Math.sin(a)]); }
        poly(tools, F.f, 0, 0, pts.reverse(), 0.4, C.sand, -0.2);
      }
      // 8: the pui's posts and beam, the gable's white edges, the loading door, the hoist beam
      for (const s of [9.2, 10.6, 12.75, 13.35]) slab(tools, F.f, Math.min(13.25, m8.s(s)), 0.05, 0.2, m8.y(5.4) - 0.05, 0.08, C.shop, 0);
      longBand(tools, F, 8.85, 13.39, m8.y(5.4), m8.y(5.75), 0.14, C.shop);
      {
        const x0 = 8.85, x1 = 13.39, yb = m8.y(13.4), xa = m8.s(11.25), ya = m8.y(18.3);
        for (const [p, q] of [[[x0, yb], [xa, ya]], [[x1, yb], [xa, ya]]] as [P2, P2][]) {
          poly(tools, F.f, 0, 0, [[p[0], p[1]], [q[0], q[1]], [q[0], q[1] + 0.18], [p[0], p[1] + 0.18]], 0.12, C.stone, 0);
        }
        slab(tools, F.f, xa, m8.y(17.3), 0.25, 0.3, 1.0, C.dark, 0);
      }
      // 6: the pilasters and entablature of the pui, keystones, the architrave, consoles and cornice, the dormer
      for (const s of [14.25, 15.15, 16.6, 17.5, 18.95]) slab(tools, F.f, Math.min(18.8, m6.s(s)), 0.05, 0.22, m6.y(4.8) - 0.05, 0.08, C.stone, 0);
      longBand(tools, F, 13.39, 18.94, m6.y(4.8), m6.y(5.4), 0.16, C.stone);
      for (const s of [15.1, 16.8, 18.4]) for (const y of [7.75, 10.45]) slab(tools, F.f, m6.s(s), m6.y(y), 0.2, 0.32, 0.06, C.stone, 0);
      longBand(tools, F, 13.39, 18.94, m6.y(11.4), m6.y(11.6), 0.08, C.stone);
      for (const s of [14.1, 16.0, 17.8, 19.65]) slab(tools, F.f, Math.min(18.75, m6.s(s)), m6.y(12.0), 0.25, m6.y(13.0) - m6.y(12.0), 0.35, C.stone, 0);
      longBand(tools, F, 13.39, 18.94, m6.y(13.0), m6.y(13.7), 0.45, C.stone);
      {
        const c = m6.s(16.8), y0 = m6.y(13.7), y1 = m6.y(14.6);
        slab(tools, F.f, c, y0 - 0.1, m6.w(1.4), y1 - y0 + 0.1, 1.2, C.stone, -1.0);
        gableLight(tools, F, c, 0.75, y0 + 0.05, y1 - 0.05, 0.22);
        poly(tools, F.f, c, y1, [[-0.8, 0], [0.8, 0], [0, 0.35]], 0.25, C.stone, 0.0);
      }
      // 2: the shopfront's white posts, the inscription band, the sill course, dressings, quoins, the step gable and its lights
      for (const s of [24.3, 25.93, 27.43, 29.03]) slab(tools, F.f, s, 0.05, 0.28, 4.25, 0.08, C.stone, 0);
      longBand(tools, F, 24.15, 29.18, 4.25, 4.85, 0.1, C.stone);
      longBand(tools, F, 24.15, 29.18, 5.2, 5.32, 0.08, C.stone);
      for (const s of [25.18, 26.68, 28.18]) for (const [y0, y1] of [[5.33, 7.5], [8.5, 10.67], [11.83, 14.0]]) dressings(tools, F, s, 1.23, y0, y1);
      for (let y = 5.2; y < 14.6; y += 0.7) slab(tools, F.f, 28.98 - ((Math.round(y / 0.7) % 2) ? 0.06 : 0), y, ((Math.round(y / 0.7) % 2) ? 0.5 : 0.38), 0.24, 0.1, C.stone, 0);
      stepGable(tools, F, 26.67, 14.9, [[2.5, 15.75], [1.9, 16.7], [1.35, 17.7], [0.8, 18.65], [0.4, 19.85]], 0.45, -0.35, C.oh2,
        OH2_LIGHTS.map(([s, w, y0, y1]) => rect(s, w, y0, y1)));
      slab(tools, F.f, 26.67, 19.97, 0.42, 1.15, 0.4, C.plinth, -0.3);
    },
  };

  // side and back walls take their house's own wall colour (the nearest footprint centroid)
  const cents = raw0.nativeRings.map(r => [r.reduce((t, p) => t + p[0], 0) / r.length, r.reduce((t, p) => t + p[1], 0) / r.length]);
  const nearest = (x: number, z: number) => cents.reduce((bi, c, i) => (Math.hypot(c[0] - x, c[1] - z) < Math.hypot(cents[bi][0] - x, cents[bi][1] - z) ? i : bi), 0);
  const HOUSE_WALL: Col[] = [C.lisenen, C.oh2, C.lisenen, C.lisenen, C.oh6, C.oh8, C.oh12];

  // party walls, end walls against the tile neighbours (OH 4, OH 10, Walenpleintje 157, OZA 157) and the courtyard backs: plain
  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal, fStreet],
    wall: C.lisenen,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.lisenen,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    plain: () => true,
    wallFor: w => HOUSE_WALL[nearest(w.cx, w.cz)],
  });
}
