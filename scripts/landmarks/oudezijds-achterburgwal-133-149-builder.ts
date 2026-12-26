import type {BuildingTools} from './cultural-builders';
import {disc, poly, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, flushFront, longBand, retailBay, roofSlope, type Front, type P2, type PointedHead, type Win, type Zone} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {bellGable, gableSeat, type GableLight} from './canal-gables';
import {stoop} from './canal-front-kit';
import source from './oudezijds-achterburgwal-133-149-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Oudezijds Achterburgwal 133-149 canal ensemble (monument cluster round the Walenpleintje / Oude Hoogstraat; the east bank
 * between the Bethaniënstraat corner and the Oude Hoogstraat). Nine BAG panden (verblijfsobject addresses, api.data.amsterdam.nl):
 * 0 = 0363100012178378 #133, 1 = 0363100012171250 #135, 2 = 0363100012171253 #137, 3 = 0363100012171214 #139,
 * 4 = 0363100012171235 #143, 5 = 0363100012171215 #145, 6 = 0363100012171237 #147, 7 = 0363100012171209 #149,
 * 8 = 0363100012178839 #149A-C / Oude Hoogstraat 1 (the corner). #141 is the canal end of 0363100012171249, a deep through
 * lot that is mostly Bethaniënstraat 6 (the white "Industriegebouw" front, not a monument): it stays on the tiles and the
 * row has a gap at s 26.0..34.1.
 *
 * Every front is laid out from rectified Gemeente Amsterdam panoramas (CC BY 4.0) of the canal front taken from the opposite
 * quay, December 2022 leaf-off: TMX7316010203-002862_pano_0005_000042 (#133, #135), _000044 (#137), _000046 (#139),
 * _000049 (#143, #145), _000051 (#147, #149), _000052 (the corner), read on a metre grid at 70 px/m (artifacts/walen/front.ts,
 * a scratch rectifier over pand-reference/rectify.ts); the June 2025 run recording_2025-06-30_05-16-46_01617..01627 checks
 * colour and detail; the Oude Hoogstraat side from TMX7316010203-002031_pano_0001_001770 (March 2021) and
 * TMX7316010203-001547_pano_0000_001237 (January 2020). Each crop's camera stands a little off its published position, so a
 * crop reads a house a few per cent wide or narrow: every reading below is written in its crop's own s and y and mapped onto
 * the BAG front by `cropMap` (s linearly between the house's crop edges and its BAG edges, y scaled about the 2.44 m eye by the
 * same factor). The house order was checked against the BAG addresses before laying out. Register texts (RCE, read first):
 *  - #133 (rm 39): hoekhuis, last quarter 19th c. Near-black brick, three bays on three storeys, white hoods over the ground
 *    floor openings, white keystone blocks, a white console frieze and cornice, a slate mansard with a pedimented dormer;
 *  - #135 (rm 40): ingezwenkte halsgevel (XVIIIc), puilijst, door, kalf and snijraam XIXb. Near-black, a pui under its white
 *    beam (window, door up the stoop over the souterrain), two windows, a three-light window, the neck gable with its light;
 *  - #137 (rm 41): double house, gevel onder rechte lijst met consoles, dwars dak; stoep with ten baluster railing, hardstone
 *    door surround. Red-brown brick on a stone basement, five bays on four storeys, the arched door in its carved surround,
 *    red shutters on the top storey's end bays, a white frieze with six carved consoles;
 *  - #139 (rm 42): gevel onder rijk gebeeldhouwde cirkelvormig verhoogde zandstenen lijst (XVIIIa). White stucco ground and
 *    mezzanine (door up its stoop), near-black brick above, three bays on four storeys, the white cornice with the raised
 *    semicircular crest;
 *  - #143 (rm 43): ingezwenkte halsgevel (XVIIIc). Grey-brown brick on a stone base, three bays on four storeys, the neck
 *    gable with white edges, vases on the shoulders and a segmental crown with its ornament;
 *  - #145 (gm 210040): A.F. Wennink 1886, orange facing brick, neo-renaissance: two bays, white bands and speklagen, white and
 *    red voussoirs over every window, white quoins, the shop below, a gable with sloped copings and three ball finials;
 *  - #147 (rm 44): gevel onder rechte klossenlijst (third quarter 19th c). Grey-brown brick on a blue-grey basement, two wide
 *    bays on five storeys, the white dentil cornice;
 *  - #149 (rm 45): gevel (XVIIIb/c) onder rechte lijst (XIXa), deuromlijsting, deur, kalf, snijraam, roedenverdeling XIXa.
 *    Near-black, three bays on five storeys, the white door surround over the stoop, the deep white cornice;
 *  - #149A-C / Oude Hoogstraat 1 (rm 1999): hoekhuis (sterk verbouwd XIX B), canal front (XVIIId) onder omlopende rechte lijst
 *    met snijwerk en fronton. Cream stucco over a dark grey shopfront, five bays (two and three) on three storeys, the frieze
 *    with festoons, the cornice on consoles and the pediment over the three right bays; the Oude Hoogstraat side with its
 *    round-arched shop lights, blind windows and a pilastered three-bay part under the same cornice.
 * Roofs: each house redrawn whole from its BAG footprint (`houseShells`): saddles behind cornices and gables, #145 gable-fronted
 * (`across`), #133's flat-topped mansard, flat rear wings. BAG's stoop juts of #135 and #149 are clipped off the house rings
 * and drawn as stoops. Not drawn: the carving of #139's crest, #137's door crest and consoles, the festoons' relief and the
 * pediment figure on the corner (flat solids carry their outline), the shop signs and barber poles, wall anchors, the hoist
 * beams of #147 and #149. The back walls face closed courtyards no panorama reaches: an inferred grid.
 */
const C = {
  black133: 'pink',
  black139: 'blue',
  brick137: 'brick',
  brick143: 'greyBrick',
  orange145: 'red',
  brick147: 'bronze',
  base147: 'green',
  cream: 'gold',
  shop: 'copper',
  shutter: 'white',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 2, frame: Col = C.frame): OpenOpts => ({depth: 0.17, edge: 0.08, bar: 0.05, frame, cols, rows, ...slimSash(cols, rows)});
const DOOR = (bars: number[] = [], back: Col = C.dark, frame: Col = C.frame): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame, bars, back});
/** a blind window: a shallow recess with the wall's own colour at its back, no frame */
const BLIND = (back: Col): OpenOpts => ({depth: 0.1, edge: 0, back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const r2 = (v: number) => Math.round(v * 100) / 100;

/** the canal front line: from #133's north corner to the Oude Hoogstraat corner (s runs from A) */
const A: P2 = [-3.091, -3.01], B: P2 = [-36.551, 49.101];
const U = norm2(B[0] - A[0], B[1] - A[1]);
const N: P2 = [-U[1], U[0]];
const LEN = 61.93;
/** the Oude Hoogstraat side of the corner house, from the canal corner east */
const OA: P2 = [-36.551, 49.101], OB: P2 = [-23.562, 54.831];
const OU = norm2(OB[0] - OA[0], OB[1] - OA[1]);
const ON: P2 = [-OU[1], OU[0]];

/**
 * A crop reading mapped onto the BAG front: s linearly from the house's crop edges [p0, p1] onto its BAG edges [b0, b1]; widths
 * by the same factor; y about the 2.44 m eye by `ky` (the crop group's scale), plus `dy` (the camera's pavement against the
 * house's ground).
 */
function cropMap(p0: number, p1: number, b0: number, b1: number, ky: number, dy = 0) {
  const k = (p1 - p0) / (b1 - b0);
  const y = (v: number) => r2(2.44 + (v - 2.44) / ky + dy);
  return {
    s: (v: number) => r2(b0 + (v - p0) / k),
    w: (v: number) => r2(v / k),
    y,
    ys: (a: number, b: number): [number, number] => [y(a), y(b)],
  };
}
type CropMap = ReturnType<typeof cropMap>;
/** an opening read off a crop */
const win = (m: CropMap, s: number, w: number, y0: number, y1: number, o: OpenOpts, head?: PointedHead): Win =>
  ({s: m.s(s), w: m.w(w), y: [Math.max(0.05, m.y(y0)), m.y(y1)], o, ...(head ? {head: {...head, spring: m.y(head.spring)}} : {})});
const wins = (m: CropMap, ss: number[], w: number, ys: [number, number][], o: OpenOpts, head?: (y1: number) => PointedHead): Win[] =>
  ys.flatMap(([y0, y1]) => ss.map(s => win(m, s, w, y0, y1, o, head?.(y1))));

// crop groups (December 2022 run, s along the crop, y above the camera's pavement)
const G1 = 1.024, G137 = 1.022, G139 = 1.033, G143 = 1.015, G147 = 1.037, GOH = 1.097;
const m133 = cropMap(0.07, 4.93, 0, 4.59, G1);
const m135 = cropMap(4.93, 9.07, 4.59, 8.79, G1);
const m137 = cropMap(8.86, 21.86, 8.79, 21.51, G137);
const m139 = cropMap(21.45, 26.1, 21.51, 26.01, G139);
const m143 = cropMap(34.14, 38.79, 34.14, 38.68, G143);
const m145 = cropMap(38.79, 42.86, 38.68, 42.73, G143);
const m147 = cropMap(42.3, 47.0, 42.73, 47.47, G147);
const m149 = cropMap(47.0, 52.29, 47.47, 52.36, G147);
const mOH = cropMap(51.8, 62.3, 52.36, 61.93, GOH, -0.2);

/** The hoist lights of #135 and #143 stand across the foot of their gables: the gable's brick runs down to under them (gableSeat). */
const light135: GableLight = {s: m135.s(6.76), w: m135.w(0.85), y: m135.ys(10.12, 11.2)};
const light143: GableLight = {s: 36.42, w: 1.05, y: [16.25, 17.55], cols: 2, rows: 2};
/** A light on a gable solid (it stands before the wall plane): frame bars round a dark pane. */
function gableLight(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, out = 0, mull = 0, frame: Col = C.frame) {
  const e = 0.08;
  slab(b, F.f, s, y0 + e, w - 2 * e, y1 - y0 - 2 * e, 0.06, C.dark, out);
  for (const t of [s - w / 2 + e / 2, s + w / 2 - e / 2]) slab(b, F.f, t, y0, e, y1 - y0, 0.1, frame, out);
  for (const y of [y0, y1 - e]) slab(b, F.f, s, y, w - 2 * e, e, 0.1, frame, out);
  for (let k = 1; k <= mull; k++) slab(b, F.f, s - w / 2 + (w * k) / (mull + 1), y0 + e, 0.06, y1 - y0 - 2 * e, 0.1, frame, out);
}
/** A half-ellipse solid on the wall from (s - half, y) to (s + half, y) rising `rise` (`steps` segments). */
function arcSolid(b: BuildingTools, F: FR, s: number, y: number, half: number, rise: number, d: number, c: Col, out: number, steps = 10) {
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) { const a = Math.PI * (i / steps); pts.push([s + half * Math.cos(a), y + rise * Math.sin(a)]); }
  poly(b, F.f, 0, 0, pts.reverse(), d, c, out);
}

export function buildOudezijdsAchterburgwal133149(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  // BAG's footprints carry the stoops of #135 and #149 as 1.3 m juts: dropped (drawn as stoops). Each house's front is then one
  // edge between its two end corners, and its own street line runs exactly through them (keizersgracht-208-216's method)
  const outOf = (p: [number, number]) => (p[0] - A[0]) * N[0] + (p[1] - A[1]) * N[1];
  const sOf = (p: [number, number]) => (p[0] - A[0]) * U[0] + (p[1] - A[1]) * U[1];
  const r3 = (v: number) => Math.round(v * 1000) / 1000;
  const streets: {a: P2; n: P2}[] = [];
  const rings = raw0.nativeRings.map((r0, k) => {
    const r = r0.map(p => [r3(p[0]), r3(p[1])] as [number, number]).filter(p => outOf(p) < 0.6);
    const front = r.filter(p => Math.abs(outOf(p)) < 0.3);
    const lo = front.reduce((m, p) => (sOf(p) < sOf(m) ? p : m)), hi = front.reduce((m, p) => (sOf(p) > sOf(m) ? p : m));
    const u = norm2(hi[0] - lo[0], hi[1] - lo[1]);
    streets[k] = {a: lo, n: [-u[1], u[0]]};
    return r.filter(p => p === lo || p === hi || Math.abs(outOf(p)) >= 0.3);
  });
  const street = {a: A, n: N}, on = (v: number): P2 => [A[0] + U[0] * v, A[1] + U[1] * v];
  const roofs = houseShells(feet, raw0.surfacePand, rings, street, {
    0: {depth: 99, eaves: 10.3, ridge: 11.0, run: 0.9, street: streets[0]},
    1: {depth: 99, eaves: 10.2, ridge: 11.6, across: true, street: streets[1], steps: [gableSeat(on(4.4), on(9), 9.9)]},
    2: {depth: 12, eaves: 16.35, ridge: 17.4, rear: 12.0, street: streets[2]},
    3: {depth: 99, eaves: 17.8, ridge: 18.0, run: 2, street: streets[3]},
    4: {depth: 10, eaves: 17.4, ridge: 18.6, rear: 12.0, across: true, street: streets[4], steps: [gableSeat(on(34), on(38.9), 16.1, 0.75)]},
    5: {depth: 12, eaves: 16.3, ridge: 17.6, rear: 12.0, across: true, street: streets[5]},
    6: {depth: 14, eaves: 18.95, ridge: 19.4, run: 2.5, rear: 12.0, street: streets[6]},
    7: {depth: 14, eaves: 19.45, ridge: 19.55, run: 2, rear: 10.3, street: streets[7]},
    8: {depth: 99, eaves: 14.78, ridge: 15.2, run: 3, street: streets[8]},
  });
  const partyWall = isParty(roofs.party);
  const flushed = flushFront(flushFront(roofs.surfaces, {a: A, b: B}, 0, LEN, 0.3), {a: OA, b: OB}, 0, 14.2, 0.2);
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: flushed};

  const fCanal: Front = {
    tag: 'w02-303',
    a: A,
    b: B,
    n: N,
    ownEdge: true,
    joinSplit: true,
    segs: [
      { // #133: near-black brick, door and two shop windows under white hoods, three bays on two storeys
        s: [0, 4.59],
        bands: [[99, C.black133]],
        wins: [
          win(m133, 1.25, 0.9, 0.4, 2.85, DOOR([2.2])),
          // Red Light Records' two shuttered shop windows: open retail bays (2D sweep n, 2026-12-18). The 2025-06-30 pano
          // (house:frames cut, 18 m off) puts their sills 0.45 m over the door's threshold (0.9 m), not 1.15 m: the bay
          // contract needs 1.8 m of height, and the photo gives it
          ...[2.64, 4.07].map(s => (w => retailBay(w.s, w.w, w.y))(win(m133, s, 1.06, 0.9, 2.8, {}))),
          ...wins(m133, [1.2, 2.6, 4.06], 1.06, [[4.5, 6.4], [7.1, 8.85]], SASH(2, 2), y1 => ({spring: y1 - 0.15, seg: 3, segmental: true})),
        ],
      },
      { // #135: near-black, the pui under its white beam (window; door up the stoop over the souterrain door), two windows, three lights
        s: [4.59, 8.79],
        bands: [[99, C.black133]],
        wins: [
          win(m135, 5.85, 0.85, 0.05, 1.7, DOOR()),
          win(m135, 6.2, 1.55, 2.3, 4.1, SASH(2, 2)),
          win(m135, 8.2, 0.95, 1.3, 4.1, DOOR([2.25])),
          win(m135, 5.87, 1.46, 5.3, 7.43, SASH(2, 2)),
          win(m135, 7.86, 1.51, 5.3, 7.43, SASH(2, 2)),
          win(m135, 5.79, 0.74, 8.4, 9.5, SASH(1, 2)),
          win(m135, 6.85, 1.25, 8.07, 9.7, SASH(2, 2)),
          win(m135, 7.9, 0.74, 8.4, 9.5, SASH(1, 2)),
        ],
      },
      { // #137: red-brown brick on a stone basement, five bays on four storeys, the arched door
        s: [8.79, 21.51],
        bands: [[m137.y(2.05), C.plinth], [99, C.brick137]],
        wins: [
          ...wins(m137, [10.49, 12.83, 17.74, 20.1], 1.5, [[0.45, 1.85]], SASH(3, 1)),
          ...wins(m137, [10.49, 12.83, 17.74, 20.1], 1.68, [[2.7, 5.45]], SASH(2, 3)),
          win(m137, 15.29, 1.29, 2.15, 5.43, DOOR([]), {spring: 4.85, seg: 4, segmental: true}),
          ...wins(m137, [10.49, 12.83, 15.29, 17.74, 20.1], 1.68, [[6.5, 8.86]], {...SASH(2, 2), bars: [1.75]}),
          ...wins(m137, [10.49, 12.83, 15.29, 17.74, 20.1], 1.68, [[9.64, 11.8], [12.64, 14.5]], SASH(2, 2)),
        ],
      },
      { // #139: white stucco ground and mezzanine (door up the stoop), near-black brick above, three bays on four storeys
        s: [21.51, 26.01],
        bands: [[m139.y(7.1), C.stone], [99, C.black139]],
        wins: [
          ...wins(m139, [22.15, 23.66], 1.03, [[2.8, 4.4]], SASH(2, 2, C.dark)),
          win(m139, 25.16, 0.95, 2.2, 4.4, DOOR([])),
          ...wins(m139, [22.15, 23.66, 25.16], 1.0, [[5.0, 6.7]], SASH(2, 2, C.dark)),
          ...wins(m139, [22.15, 23.67, 25.19], 1.24, [[7.8, 10.3], [10.9, 12.7], [13.4, 15.2], [15.9, 17.6]], SASH(2, 2)),
        ],
      },
      { // #143: grey-brown brick on a stone base, three bays on four storeys and the gable light
        s: [34.14, 38.68],
        bands: [[m143.y(2.65), C.plinth], [99, C.brick143]],
        wins: [
          win(m143, 35.0, 0.86, 0.1, 2.4, DOOR([])),
          win(m143, 37.86, 0.9, 0.8, 2.3, SASH(3, 2)),
          ...wins(m143, [35.0, 36.5, 37.86], 1.03, [[2.98, 5.64], [7.0, 9.64], [10.5, 12.86], [13.7, 15.64]], SASH(2, 3)),
        ],
      },
      { // #145: orange facing brick, the shop (window, door) under its fascia, two bays on four storeys under white-and-red arches
        s: [38.68, 42.73],
        bands: [[99, C.orange145]],
        wins: [
          // Love Stories' shop window: an open retail bay (live retail, 2D sweep 2026-12-18)
          (w => retailBay(w.s, w.w, w.y))(win(m145, 40.14, 2.0, 0.3, 3.2, {})),
          win(m145, 41.99, 0.74, 0.1, 3.3, DOOR([2.6], C.dark, C.dark)),
          ...wins(m145, [40.0, 41.53], 1.07, [[5.0, 7.3], [8.4, 10.7], [11.8, 14.0]], SASH(2, 2),
            y1 => ({spring: y1 - 0.12, seg: 3, segmental: true, ring: {th: 0.24, out: 0.05, c: C.stone, alt: C.orange145}})),
          ...wins(m145, [40.0, 41.53], 1.07, [[15.35, 16.4]], SASH(2, 1)),
        ],
      },
      { // #147: grey-brown brick on a blue-grey basement (door with side lights, window), two wide bays on five storeys
        s: [42.73, 47.47],
        bands: [[m147.y(3.0), C.base147], [99, C.brick147]],
        wins: [
          win(m147, 43.29, 1.4, 0.15, 2.3, {...DOOR([1.9]), colsAt: [0.3, 1.1]}),
          win(m147, 45.5, 1.5, 0.8, 2.3, SASH(3, 2)),
          ...wins(m147, [43.43, 45.61], 1.57, [[3.3, 6.1]], {...SASH(2, 1), bars: [2.0]}),
          ...wins(m147, [43.43, 45.61], 1.57, [[7.2, 9.9], [10.8, 13.1]], {...SASH(2, 1), bars: [1.85]}),
          ...wins(m147, [43.43, 45.61], 1.57, [[13.9, 15.6], [16.3, 17.7]], SASH(2, 1)),
        ],
      },
      { // #149: near-black on a stone basement, three bays on five storeys, the door in its white surround up the stoop
        s: [47.47, 52.36],
        bands: [[m149.y(1.95), C.plinth], [99, C.black139]],
        wins: [
          ...wins(m149, [47.86, 49.57], 1.0, [[0.5, 1.8]], SASH(2, 1, C.dark)),
          win(m149, 47.86, 1.1, 2.6, 6.6, SASH(2, 4)),
          win(m149, 49.57, 1.3, 2.6, 6.6, SASH(2, 4)),
          win(m149, 51.06, 0.97, 2.05, 4.65, DOOR([])),
          win(m149, 51.06, 0.97, 4.85, 6.5, SASH(2, 2)),
          ...wins(m149, [47.86, 51.26], 1.1, [[7.5, 10.1], [10.7, 12.8], [13.7, 15.4]], SASH(2, 3)),
          ...wins(m149, [49.57], 1.3, [[7.5, 10.1], [10.7, 13.1], [13.7, 15.7]], SASH(2, 3)),
          ...wins(m149, [47.86, 51.26], 1.05, [[16.6, 17.9]], SASH(2, 2)),
          win(m149, 49.57, 1.25, 16.6, 18.0, SASH(2, 2)),
        ],
      },
      { // #149A-C / Oude Hoogstraat 1: cream stucco over the dark grey shopfront, two and three bays on three storeys
        s: [52.36, 61.93],
        bands: [[mOH.y(4.95), C.shop], [99, C.cream]],
        wins: [
          win(mOH, 52.45, 0.8, 0.1, 3.6, DOOR([2.8], C.dark, C.shop)),
          ...wins(mOH, [53.88, 55.36, 57.0, 58.6], 1.5, [[0.6, 4.2]], {...SASH(1, 1, C.shop), depth: 0.22, bars: [2.6]}),
          win(mOH, 60.5, 0.9, 0.1, 3.6, DOOR([2.8], C.dark, C.shop)),
          ...wins(mOH, [53.1, 55.14, 57.64, 59.33, 61.1], 1.2, [[5.3, 7.6], [8.65, 10.8]], SASH(2, 2, C.shop),
            y1 => ({spring: y1 - 0.1, seg: 3, segmental: true})),
          ...wins(mOH, [53.1, 55.14, 57.64, 59.33, 61.1], 1.2, [[11.7, 13.35]], SASH(2, 2, C.shop)),
        ],
      },
    ],
    extra: (tools, F) => {
      // #133: sill band, white hoods and keystone blocks, the console frieze and cornice, the pedimented dormer
      longBand(tools, F, 0, 4.59, m133.y(4.3), m133.y(4.42), 0.06, C.stone);
      for (const [s, w] of [[1.21, 1.2], [2.64, 1.23], [4.08, 1.2]]) slab(tools, F.f, m133.s(s), m133.y(3.2), m133.w(w), 0.25, 0.18, C.stone, 0);
      for (const s of [1.21, 2.6, 4.04]) for (const y of [3.6, 6.45, 8.9]) slab(tools, F.f, m133.s(s), m133.y(y), 0.2, 0.32, 0.08, C.stone, 0);
      longBand(tools, F, 0, 4.59, m133.y(9.3), m133.y(10.05), 0.12, C.stone);
      for (const s of [0.5, 1.93, 3.36, 4.75]) slab(tools, F.f, m133.s(s), m133.y(9.35), 0.18, 0.7, 0.3, C.stone, 0);
      longBand(tools, F, 0, 4.59, m133.y(10.05), m133.y(10.45), 0.42, C.stone);
      const dS = m133.s(2.5);
      slab(tools, F.f, dS, 10.25, 1.3, 0.75, 1.2, C.flatRoof, -0.9);
      gableLight(tools, F, dS, 0.75, 10.32, 10.95, -0.88);
      poly(tools, F.f, dS, 11.0, [[0, 0.5], [0.72, 0], [-0.72, 0]], 0.16, C.stone, -0.85);
      slab(tools, F.f, dS, 11.45, 0.1, 0.55, 0.1, C.stone, -0.8);
      disc(tools, F.f, dS, 12.05, 0.09, 0.1, C.stone, -0.8);
      // #135: the white pui beam, the stoop, the neck gable and its light
      longBand(tools, F, 4.59, 8.79, m135.y(4.25), m135.y(4.6), 0.15, C.stone);
      // the landing over the souterrain light, its flight down south along the front, iron rails (recording_2025-06-30_05-16-46_01478)
      stoop(tools, F.f, {t0: m135.s(7.6), t1: m135.s(8.75), top: 1.25, depth: 1.25, flights: [{t: m135.s(8.75), dir: 1, n: 3}], stone: C.plinth, rail: C.flatRoof});
      bellGable(tools, F.f, {x0: 4.59, x1: 8.79, axis: m135.s(6.72), neckHalf: 0.78, shoulderY: 10.2, clawTopY: m135.y(11.65), corniceY: m135.y(11.98), corniceH: 0.13,
        corniceHalf: 0.9, apexY: m135.y(12.5), thick: 0.45}, {flush: true, footY: 9.9, brick: C.black133, stone: C.stone, feet: {kind: 'scroll', r: 0.17}, band: 0.1, headIn: 0.14,
        crest: {kind: 'palmette', h: 0.36}, lights: [light135]});
      drawHoistBeam(tools, F, m135.s(6.72), m135.y(11.65), {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      // #137: the stoop, the stone door surround, red shutters, the frieze with six consoles, the cornice
      // the hardstone landing before the door with a flight down each way along the front, iron rails (01477)
      stoop(tools, F.f, {t0: m137.s(14.0), t1: m137.s(16.6), top: m137.y(2.1), depth: 1.5, flights: [{t: m137.s(14.0), dir: -1, n: 6}, {t: m137.s(16.6), dir: 1, n: 6}], stone: C.plinth, rail: C.flatRoof});
      for (const s of [14.22, 16.36]) slab(tools, F.f, m137.s(s), m137.y(2.1), 0.28, m137.y(5.6) - m137.y(2.1), 0.14, C.plinth, 0);
      slab(tools, F.f, m137.s(15.29), m137.y(5.6), m137.w(2.45), m137.y(6.2) - m137.y(5.6), 0.2, C.plinth, 0);
      arcSolid(tools, F, m137.s(15.29), m137.y(6.2), 0.7, 0.3, 0.25, C.plinth, -0.1, 6);
      for (const s of [9.61, 11.61, 16.98, 19.33]) slab(tools, F.f, m137.s(s), m137.y(12.6), 0.62, m137.y(14.6) - m137.y(12.6), 0.06, C.shutter, 0);
      longBand(tools, F, 8.79, 21.51, m137.y(15.0), m137.y(16.3), 0.12, C.stone);
      for (const s of [9.14, 11.57, 14.07, 16.57, 19.07, 21.5]) slab(tools, F.f, Math.min(21.25, m137.s(s)), m137.y(15.0), 0.45, m137.y(16.4) - m137.y(15.0), 0.35, C.stone, 0);
      longBand(tools, F, 8.79, 21.51, m137.y(16.3), m137.y(16.65), 0.5, C.stone);
      // #139: the stoop, the white cornice, the raised semicircular crest with its carved field
      // the landing over the letterboxes, its flight down north along the front past the souterrain light, iron rails (01475)
      stoop(tools, F.f, {t0: m139.s(24.5), t1: m139.s(25.95), top: m139.y(2.2), depth: 1.3, flights: [{t: m139.s(24.5), dir: -1, n: 6}], stone: C.plinth, rail: C.flatRoof});
      longBand(tools, F, 21.51, 26.01, m139.y(17.65), m139.y(18.35), 0.38, C.stone);
      arcSolid(tools, F, m139.s(23.71), m139.y(18.35), m139.w(1.32), m139.y(19.65) - m139.y(18.35), 0.45, C.stone, -0.3);
      arcSolid(tools, F, m139.s(23.71), m139.y(18.35), m139.w(1.0), m139.y(19.3) - m139.y(18.35), 0.12, C.stone, 0.12, 8);
      // #143: the stone base's ledge, the neck gable with white edges, the shoulder vases, the crown ornament
      longBand(tools, F, 34.14, 38.68, m143.y(2.64), m143.y(2.86), 0.1, C.plinth);
      bellGable(tools, F.f, {x0: 34.03, x1: 38.68, axis: 36.38, neckHalf: 0.93, shoulderY: 17.4, clawTopY: 18.65, corniceY: 19.2, corniceH: 0.16,
        corniceHalf: 1.02, apexY: 19.98, thick: 0.72}, {flush: true, footY: 16.1, brick: C.brick143, stone: C.stone, feet: {kind: 'vase', h: 0.6}, band: 0.14, headIn: 0.2,
        crest: {kind: 'palmette', h: 0.5}, lights: [light143]});
      drawHoistBeam(tools, F, 36.38, 18.75, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      // #145: the shop's stone frame and fascia, the white bands, quoins and jamb blocks, the gable with sloped copings and finials
      for (const s of [38.95, 41.33, 42.6]) slab(tools, F.f, m145.s(s), 0, 0.22, m145.y(3.25), 0.08, C.stone, 0);
      slab(tools, F.f, m145.s(40.8), m145.y(3.25), m145.w(4.0), m145.y(3.65) - m145.y(3.25), 0.1, C.shop, 0);
      for (const [y0, y1] of [[4.35, 4.55], [7.55, 7.8], [11.2, 11.45], [14.85, 15.05], [16.45, 16.65]]) longBand(tools, F, 38.68, 42.73, m145.y(y0), m145.y(y1), 0.07, C.stone);
      for (let y = 4.75; y < 16.3; y += 0.45) {
        for (const s of [38.86, 42.6]) slab(tools, F.f, m145.s(s), m145.y(y), 0.28, 0.2, 0.05, C.stone, 0);
        if ((y > 5.0 && y < 7.1) || (y > 8.4 && y < 10.5) || (y > 11.8 && y < 13.8)) {
          for (const s of [39.36, 40.64, 40.89, 42.17]) slab(tools, F.f, m145.s(s), m145.y(y), 0.2, 0.2, 0.05, C.stone, 0);
        }
      }
      const g0 = m145.s(38.79), g1 = m145.s(42.86), gb = m145.y(16.65), gs = m145.y(17.85), gl = m145.s(39.6), gr = m145.s(42.0);
      poly(tools, F.f, 0, 0, [[gl, gs], [gr, gs], [g1, gb], [g0, gb]], 0.4, C.orange145, -0.34);
      // the sloped copings: a white strip 0.16 m deep standing on each slope
      for (const [x0, x1] of [[g0, gl], [gr, g1]] as [number, number][]) {
        const ya = x0 === g0 ? gb : gs, yb = x0 === g0 ? gs : gb;
        poly(tools, F.f, 0, 0, [[x0, ya + 0.16], [x1, yb + 0.16], [x1, yb], [x0, ya]], 0.5, C.stone, -0.4);
      }
      slab(tools, F.f, (gl + gr) / 2, gs, gr - gl + 0.2, m145.y(18.2) - gs, 0.5, C.stone, -0.4);
      for (const s of [39.74, 40.81, 41.84]) disc(tools, F.f, m145.s(s), m145.y(18.4), 0.16, 0.3, C.stone, -0.25);
      // #147: the white fascia, the dentils and the block cornice
      longBand(tools, F, 42.73, 47.47, m147.y(18.2), m147.y(18.85), 0.12, C.stone);
      for (let s = 43.0; s < 47.3; s += 0.32) slab(tools, F.f, s, m147.y(18.85), 0.14, 0.2, 0.3, C.stone, 0);
      longBand(tools, F, 42.73, 47.47, m147.y(19.05), m147.y(19.55), 0.45, C.stone);
      // #149: the stoop, the white door surround, the deep plain cornice
      // the landing before the door, its flight down north along the front over the souterrain light, iron rails (01469)
      stoop(tools, F.f, {t0: 50.4, t1: 52.3, top: m149.y(2.0), depth: 1.28, flights: [{t: 50.4, dir: -1, n: 6}], stone: C.plinth, rail: C.flatRoof});
      for (const s of [50.4, 51.9]) slab(tools, F.f, m149.s(s), m149.y(2.0), 0.2, m149.y(6.6) - m149.y(2.0), 0.12, C.stone, 0);
      slab(tools, F.f, m149.s(51.15), m149.y(6.6), m149.w(1.75), m149.y(6.95) - m149.y(6.6), 0.2, C.stone, 0);
      longBand(tools, F, 47.47, 52.36, m149.y(18.6), m149.y(19.5), 0.15, C.stone);
      longBand(tools, F, 47.47, 52.36, m149.y(19.5), m149.y(20.1), 0.5, C.stone);
      longBand(tools, F, 47.47, 52.36, m149.y(20.1), m149.y(20.3), 0.35, C.stone);
      // the corner house: shop fascia, the lisene between its two and three bays, the frieze with festoons, the consoles and
      // cornice, the pediment over the three right bays
      longBand(tools, F, 52.36, 61.93, mOH.y(4.55), mOH.y(4.95), 0.14, C.shop);
      slab(tools, F.f, mOH.s(56.64), mOH.y(4.95), 0.15, mOH.y(14.0) - mOH.y(4.95), 0.03, C.cream, 0);
      longBand(tools, F, 52.36, 61.93, mOH.y(14.0), mOH.y(15.3), 0.06, C.cream);
      for (const [s0, s1] of [[57.6, 59.4], [59.4, 61.2]]) {
        const c = mOH.s((s0 + s1) / 2), h = mOH.w(s1 - s0) / 2;
        const pts: [number, number][] = [];
        for (let i = 0; i <= 6; i++) { const a = Math.PI * (i / 6); pts.push([c - h * Math.cos(a), mOH.y(14.95) - 0.45 * Math.sin(a)]); }
        for (let i = 6; i >= 0; i--) { const a = Math.PI * (i / 6); pts.push([c - h * Math.cos(a), mOH.y(14.95) - 0.25 * Math.sin(a) + 0.12]); }
        poly(tools, F.f, 0, 0, pts.reverse(), 0.1, C.stone, 0.03);
      }
      for (const s of [53.0, 55.25]) slab(tools, F.f, mOH.s(s), mOH.y(15.0), 0.35, mOH.y(15.9) - mOH.y(15.0), 0.35, C.stone, 0);
      longBand(tools, F, 52.36, 61.93, mOH.y(15.3), mOH.y(15.65), 0.2, C.stone);
      longBand(tools, F, 52.36, 61.93, mOH.y(15.65), mOH.y(16.2), 0.5, C.stone);
      const p0 = mOH.s(57.3), p1 = 61.93, pb = mOH.y(16.2), pa = mOH.y(17.07), pm = (p0 + p1) / 2;
      poly(tools, F.f, 0, 0, [[pm, pa], [p1, pb], [p0, pb]], 0.5, C.stone, -0.45);
      poly(tools, F.f, 0, 0, [[pm, pa - 0.22], [p1 - 0.45, pb + 0.15], [p0 + 0.45, pb + 0.15]], 0.08, C.cream, 0.05);
      slab(tools, F.f, pm, pb + 0.15, 0.45, 0.5, 0.12, C.stone, 0.1);
    },
  };

  /** the Oude Hoogstraat side of the corner house: s from the canal corner east; y = crop y - 0.22 (002031 crop) */
  const oy = (v: number) => r2(v - 0.22);
  const OW = (s: number, w: number, y0: number, y1: number, o: OpenOpts, head?: PointedHead): Win => ({s, w, y: [Math.max(0.05, oy(y0)), oy(y1)], o, ...(head ? {head: {...head, spring: oy(head.spring)}} : {})});
  const fOH: Front = {
    tag: 'w01-203',
    a: OA,
    b: OB,
    n: ON,
    ownEdge: true,
    joinSplit: true,
    segs: [{
      s: [0, 14.2],
      bands: [[oy(5.2), C.shop], [99, C.cream]],
      wins: [
        ...[1.8, 3.7, 5.5, 7.4].map(s => OW(s, 1.5, 0.6, 4.5, {...SASH(1, 1, C.shop), depth: 0.22, bars: [3.2]}, {spring: 4.0, seg: 4, segmental: true})),
        OW(10.45, 2.6, 0.6, 4.5, {...SASH(2, 1, C.shop), depth: 0.22, bars: [3.2]}),
        OW(13.0, 1.9, 0.6, 4.5, {...SASH(1, 1, C.shop), depth: 0.22, bars: [3.2]}),
        ...[2.8, 5.45].flatMap(s => [OW(s, 1.6, 5.3, 8.2, BLIND(C.cream)), OW(s, 1.6, 9.2, 12.0, BLIND(C.cream))]),
        OW(7.5, 1.3, 5.3, 8.2, SASH(2, 2, C.shop)),
        OW(7.5, 1.3, 9.2, 12.0, SASH(2, 2, C.shop)),
        ...[10.4, 13.35].flatMap(s => [OW(s, 1.3, 6.2, 9.1, SASH(2, 2, C.shop)), OW(s, 1.2, 10.7, 13.1, SASH(2, 2, C.shop))]),
      ],
    }],
    extra: (tools, F) => {
      longBand(tools, F, 0, 14.2, oy(4.6), oy(5.2), 0.14, C.shop);
      slab(tools, F.f, 8.6, 0, 0.6, oy(4.6), 0.12, C.shop, 0);
      for (const s of [8.9, 12.3]) slab(tools, F.f, s, oy(5.2), 0.6, oy(13.8) - oy(5.2), 0.1, C.cream, 0);
      longBand(tools, F, 0, 14.2, oy(12.7), oy(13.0), 0.06, C.stone);
      longBand(tools, F, 0, 14.2, 13.9, 14.4, 0.2, C.stone);
      longBand(tools, F, 0, 14.2, 14.4, 14.78, 0.5, C.stone);
    },
  };

  // end walls (against #131, the #141 gap and the Oude Hoogstraat neighbour), party walls and slivers plain; the back walls
  // on the closed courtyards an inferred sash grid
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    partyWall(w) || w.len < 3.0 || w.yt - w.yb < 3.4 || Math.abs(w.n[0] * U[0] + w.n[1] * U[1]) > 0.9;
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows = ([[3.2, 5.2], [6.4, 8.4], [9.4, 11.4], [12.4, 14.2], [15.2, 17.0]] as [number, number][]).filter(y => y[1] < w.yt - 0.6);
    return {bands: [[99, C.brick143]], rows: rows.map(y => ({y, pitch: 2.6, w: 1.05, o: {...SASH(2, 2), depth: 0.10}}))};
  };

  buildHandBlock(b, {sidesFollowFront: true,
    src: src as never,
    fronts: [fCanal, fOH],
    wall: C.brick143,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick143,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
