import type {BuildingTools} from './cultural-builders';
import {awning, letters, poly, slab, archBand} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, stripDormer, type Front, type P2, type Win} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {gableSeat, scrollNeckGable} from './canal-gables';
import {stoop} from './canal-front-kit';
import source from './singel-184-208-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Singel 184-208 (monument ensembles, lane mon-driekoningen-20261209): the west bank of the Singel between the Oude
 * Leliestraat and the Driekoningenstraat, seven BAG panden, every one a monument. Footprint order 0 = 184 (gemeentelijk
 * monument 211039: G.D. Clausing's 1909 Jugendstil shop-house on the Oude Leliestraat corner, two storeys and a mansard,
 * the shop door on the corner), 1 = 186 (rijksmonument 5319, "hoge zandstenen gevel onder gebeeldhouwde door een
 * borstbeeld bekroonde verhoogde lijst, met gebeeldhouwde middelste vensters", c. 1725), 2 = 188 (5320, "halsgevel met
 * gevelsteen", 1737), 3 = 190 (gemeentelijk 210051: P.F. Laarman's 1880 warehouse front over souterrain and bel-etage, broad
 * three-light windows, a flattened hipped roof), 4 = 192 (5321, "halsgevel met gebeeldhouwde stoep", 1739), 5 = 194-198
 * (gemeentelijk 204059, the bank of the Associatie Cassa, eight window axes under an entablature and a mansard), 6 = 200-208
 * (gemeentelijk 203051, A.D.N. van Gendt's office building "De Drie Koningen" on the Driekoningenstraat corner). House order
 * checked against the BAG verblijfsobjecten and the register: 184 at the Oude Leliestraat (s 0), 200-208 at the
 * Driekoningenstraat (s 73).
 *
 * Laid out from rectified Gemeente Amsterdam panoramas (CC BY 4.0) taken from the far quay of the Singel, 51 m out and square
 * on: TMX7316010203-001530_pano_0003_000412 and _000409 (2019-12-20, leaf-off; their party lines fall within 0.2 m of BAG)
 * for 184-192, TMX7316010203-002947_pano_0000_000234 (2023-01-30, leaf-off; 0.9 m along the front off BAG, corrected) for
 * 194-208, TMX7316010203-001975_pano_0000_001452 and _001448 (2021-01-22, canal boat, 20-24 m out) for glazing, ornament and
 * the ground floors behind the parked vans; heights in m above the pavement (the 2019 crops' 1.0 m NAP; the 2023 crop less
 * 0.3 m), checked against 3DBAG's front eaves (186 19.3, 194 15.8, 200 21.0). The Oude Leliestraat side of 184 from
 * TMX7316010203-001054_pano_0000_006220 (2019-01-15, 5 m out); the Driekoningenstraat side of 200-208 from
 * b_20250120_0926_Track13_Sphere_00013 and _00014 (2025-01-20, leaf-off, 5-9 m out; its rows matched to the Singel rows of the
 * same floors). s runs along the Singel from the chamfer of 184 (north) to the Driekoningenstraat corner (south); the crops
 * are mirror images of the view from the water, so "left" in a crop is the north.
 *  - 184 (-0.13..4.85): orange-red brick; the shop with its awning and door, two storeys of three windows (the middle one
 *    wider, balconies under it: a stone balustrade, then railings), small windows either side of a round-arched window in a
 *    stone arch, the front stepping in to a flat top with two piers (the section of the mansard behind it); the chamfered corner
 *    with the shop door; the Oude Leliestraat side with two shops, one/two/one windows a storey, a chequered brick frieze, a
 *    cornice and two gabled dormers;
 *  - 186 (4.85..10.59): white sandstone, three bays of black-framed windows on five storeys, the door with its lattice fanlight
 *    in the south bay over the stoop, carved cartouches over the middle windows, an arched attic window, corner vases and the
 *    raised middle cornice crowned by the bust;
 *  - 188 (10.59..16.05): dark red-brown brick, a white shopfront with red doors and the gable stone over it, three bays of white
 *    sashes on three storeys, the neck gable between tall carved wings with its window, the hooded hoist beam, an arched crown filled with a
 *    shell;
 *  - 190 (16.05..21.84): cream stucco, rusticated pilasters, the arched door and bel-etage window over the souterrain, three
 *    storeys of three-light windows, sill bands, the entablature and the slate mansard with its pedimented dormer;
 *  - 192 (21.84..26.81): near-black brick, the door with its transom over the stoop, three bays of small-paned white sashes, the
 *    neck gable between scrolled wings with its window and hoist beam, a segmental crown under a palmette, the chimney behind it;
 *  - the 1.2 m gang between 192 and 194 (no BAG pand: the tiles leave a slot): brick to the entablature, a white door and the
 *    stone plaque over it;
 *  - 194-198 (28.02..50.3): red-brown brick, eight axes on BAG's recessed window bays, segment-headed ground and first-floor
 *    windows, round-headed second-floor windows, the door in the fourth axis, an impost course, the cream entablature on
 *    consoles, the mansard with two white dormers;
 *  - 200-208 (50.3..73.0): dark brown brick over a grey stone ground storey lettered DE DRIE KONINGEN, five axes of white
 *    windows on five storeys between two pilasters and a narrow bay of paired windows at either end with its door, a console
 *    band, the eaves cornice and the hipped roof; round the corner on the Driekoningenstraat the same front for four axes with
 *    brick piers between the windows, then the two lower wings with their paired windows.
 * Roofs: one per house (`houseShells`): 184 a mansard across the corner, 186/188/192 saddles behind their cornice and gables,
 * 190 and 194-198 flat-topped mansards, 200-208 a hipped roof (drawn as a deep saddle) with flat lower wings. Not drawn: the
 * carving itself (bust, cartouches and vases are plain solids at their measured size), lamps, house
 * numbers, the painted ghost signs on 190, shop lettering on 184's awnings, roller shutters, roof railings and roof lights.
 */
const C = {
  b184: 'red',
  w186: 'stone',
  b188: 'brick',
  c190: 'ochre',
  b192: 'bronze',
  b194: 'greyBrick',
  b200: 'copper',
  b200w: 'pink',
  stone: 'stone',
  base: 'concrete',
  frame: 'frame',
  dark: 'dark',
  slate: 'slate',
  tile: 'gold',
  awning: 'blue',
  shop: 'green',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const WHITE = (cols = 2, rows = 2): OpenOpts => ({depth: 0.17, edge: 0.07, bar: 0.045, frame: C.frame, cols, rows, ...slimSash(cols, rows)});
/** 194-198: white sashes with a dark mullion under a dark transom */
const TBAR = (h: number): OpenOpts => ({depth: 0.17, edge: 0.09, bar: 0.07, frame: C.frame, barCol: C.dark, cols: 2, bars: [h * 0.66]});
const DARKW = (cols = 2, rows = 3): OpenOpts => ({depth: 0.17, edge: 0.07, bar: 0.045, frame: C.dark, cols, rows});
const DOOR = (transom?: number, frame: Col = C.frame): OpenOpts =>
  ({depth: 0.24, edge: 0.08, bar: 0.06, frame, cols: 1, bars: transom === undefined ? [] : [transom], back: C.dark});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts, head?: Win['head']): Win[] =>
  ys.flatMap(y => cols.map(s => ({s, w, y, o, ...(head ? {head: {...head, spring: y[1] - (head.spring as number)}} : {})})));
/** a shallow segmental head `rise` m over the opening's springing (rise well under half the width: no arc flip) */
const SEG = (rise: number): Win['head'] => ({spring: rise, segmental: true, sash: {c: C.frame, w: 0.09}});

/** drop the stoop jogs standing more than `tol` before the front line, snap the pilaster notches onto it */
function cutStoops(ring: number[][], a: P2, n: P2, tol = 0.4): number[][] {
  const off = (p: number[]) => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
  const snapped = ring.filter(p => off(p) < tol).map(p => { const o = off(p); return Math.abs(o) < tol ? [p[0] - n[0] * o, p[1] - n[1] * o] : p; });
  const on = (p: number[]) => Math.abs(off(p)) < 1e-6;
  return snapped.filter((p, i) => !(on(p) && on(snapped[(i + snapped.length - 1) % snapped.length]) && on(snapped[(i + 1) % snapped.length])));
}

export function buildSingel184208(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  // the Singel line (s 0 at the corner end of 184's front), the Oude Leliestraat side of 184, the Driekoningenstraat side
  const A: P2 = [3.2, 0.6];
  const U = norm2(-0.2299, 0.9732);
  const N: P2 = [U[1], -U[0]];
  // the Singel front runs 0.3 m past both ends of the row (184 starts at s -0.13, the corner is at 73.0)
  const L = 73.3;
  const AO: P2 = [2.6, -0.63];
  const UO = norm2(-7.45, -3.47);
  const NO: P2 = [-UO[1], UO[0]];
  const AD: P2 = [-14.16, 72.05];
  const LD = 34.57;
  const UD = norm2(-33.9, -6.77);
  const ND: P2 = [UD[1], -UD[0]];
  const AC: P2 = [3.09, 0.44];
  const BC: P2 = [2.6, -0.63];
  const NC: P2 = [0.907, -0.415];
  const on = (s: number): P2 => [A[0] + U[0] * s, A[1] + U[1] * s];
  const rings = raw0.nativeRings.map(r => cutStoops(cutStoops(cutStoops(r, A, N), AO, NO), AD, ND));
  const roofs = houseShells(feet, raw0.surfacePand, rings, {a: A, n: N}, {
    // 184: the mansard runs along the Oude Leliestraat (its own street line); the Singel front is its end, the two slopes the
    // trapezoid the photo shows
    0: {street: {a: AO, n: NO}, depth: 5.95, eaves: 12.5, ridge: 14.7, run: 0.75},
    1: {depth: 12, eaves: 19.2, ridge: 21.0, run: 2.5, rear: 17.3},
    2: {depth: 14, eaves: 14.1, ridge: 17.2, rear: 12.8, across: true, steps: [gableSeat(on(10.5), on(16.15), 14.1)]},
    3: {depth: 14, eaves: 16.5, ridge: 19.2, run: 1.0, rear: 11},
    4: {depth: 16, eaves: 14.6, ridge: 16.9, rear: 13, across: true, steps: [gableSeat(on(21.75), on(26.9), 14.6)]},
    5: {depth: 13, eaves: 15.6, ridge: 20.5, run: 3.5, rear: 19.5},
    6: {depth: 15, eaves: 21.3, ridge: 25.9, run: 5, rear: 13.6, hip: {left: 5}},
  });
  const partyWall = isParty(roofs.party);
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: roofs.surfaces};

  // ---- per-house columns (s along the Singel) -------------------------------------------------------------------------
  const k184 = {l: 0.55, m: 2.1, r: 3.85};
  const c186 = [5.92, 7.72, 9.52];
  const c188 = [11.5, 13.32, 15.14];
  const c192 = [22.8, 24.33, 25.86];
  const ax194 = [29.64, 32.09, 34.54, 36.99, 39.85, 42.76, 45.67, 48.58];
  const ax200 = [55.95, 58.8, 61.65, 64.5, 67.35];
  const side200 = [52.2, 71.1];
  const R200: [number, number][] = [[6.0, 8.55], [9.95, 12.5], [13.9, 16.25]];
  const R200s: [number, number][] = [[6.0, 7.8], [10.0, 11.7], [13.9, 15.5], [17.7, 19.4]];

  const fCanal: Front = {
    tag: 'w02-103',
    a: [A[0] + U[0] * L, A[1] + U[1] * L],
    b: [A[0] - U[0] * 0.3, A[1] - U[1] * 0.3],
    n: N,
    ownEdge: true,
    segs: [
      { // 184
        s: [-0.13, 4.85],
        bands: [[99, C.b184]],
        wins: [
          {s: 1.55, w: 3.1, y: [0.35, 3.4], o: {depth: 0.2, edge: 0.08, bar: 0.06, frame: C.dark, cols: 3, bars: [2.6], back: 'glass'}},
          {s: 3.95, w: 0.95, y: [0.05, 3.3], o: DOOR(2.55, C.dark)},
          ...cells([k184.l, k184.r], 1.12, [[5.1, 7.1], [8.3, 10.3]], {...DARKW(2, 1), bars: [1.45]}),
          ...cells([k184.m], 1.5, [[5.1, 7.1], [8.3, 10.3]], {...DARKW(2, 1), bars: [1.45]}),
          ...cells([k184.l + 0.2, k184.r - 0.4], 0.6, [[11.4, 12.6]], DARKW(1, 2)),
          {s: k184.m, w: 1.5, y: [11.4, 13.5], o: DARKW(3, 2), head: {spring: 12.85, segmental: true}},
        ],
      },
      { // 186
        s: [4.85, 10.59],
        bands: [[99, C.w186]],
        wins: [
          ...cells(c186.slice(0, 2), 1.25, [[3.0, 5.9]], DARKW(2, 3)),
          {s: c186[2], w: 0.8, y: [0.05, 2.1], o: DOOR(undefined, C.dark)},
          {s: c186[2], w: 1.2, y: [2.9, 5.9], o: {...DOOR(2.0, C.dark)}},
          ...cells(c186, 1.25, [[7.05, 9.3], [10.25, 12.2], [13.05, 14.9]], DARKW(2, 3)),
          ...cells(c186, 1.2, [[15.7, 17.3]], DARKW(2, 2)),
          {s: c186[1], w: 0.9, y: [17.9, 18.95], o: DARKW(1, 1), head: {spring: 18.55, segmental: true}},
          ...cells(c186.slice(0, 2), 1.0, [[1.5, 2.5]], {...DARKW(2, 1), back: C.dark}),
        ],
      },
      { // 188
        s: [10.59, 16.05],
        bands: [[99, C.b188]],
        wins: [
          {s: 11.2, w: 0.85, y: [0.05, 2.7], o: DOOR(2.1, C.frame)},
          {s: 12.6, w: 1.45, y: [0.45, 4.4], o: {depth: 0.2, edge: 0.09, bar: 0.06, frame: C.frame, cols: 1, bars: [3.3]}},
          {s: 14.65, w: 2.2, y: [0.15, 4.4], o: {depth: 0.22, edge: 0.09, bar: 0.06, frame: C.frame, cols: 2, bars: [3.3], back: C.shop}},
          ...cells(c188, 1.15, [[5.9, 8.25], [9.25, 11.5], [12.25, 13.9]], WHITE(2, 2)),
        ],
      },
      { // 190
        s: [16.05, 21.84],
        bands: [[99, C.c190]],
        wins: [
          {s: 17.26, w: 1.3, y: [1.4, 5.4], o: DOOR(3.4, C.dark), head: {spring: 4.75, segmental: true}},
          {s: 19.93, w: 1.85, y: [2.9, 5.5], o: {...DARKW(3, 1), bars: [1.85]}},
          {s: 19.93, w: 1.6, y: [0.9, 1.9], o: {...DARKW(3, 1), back: C.dark}},
          ...[[6.75, 9.4], [10.1, 12.4], [13.0, 15.4]].map(([y0, y1]) => ({s: 18.95, w: 3.2, y: [y0, y1] as [number, number],
            o: {depth: 0.17, edge: 0.07, bar: 0.08, frame: C.dark, colsAt: [0.78, 2.5], bars: [(y1 - y0) * 0.72]}})),
        ],
      },
      { // 192
        s: [21.84, 26.81],
        bands: [[99, C.b192]],
        wins: [
          {s: c192[0], w: 1.05, y: [1.2, 4.75], o: DOOR(2.7, C.frame)},
          ...cells(c192.slice(1), 1.15, [[2.05, 4.75]], WHITE(3, 4)),
          ...cells(c192.slice(1), 1.0, [[1.15, 1.85]], {...WHITE(2, 1), back: C.dark}),
          ...cells(c192, 1.15, [[5.85, 8.5]], WHITE(3, 4)),
          ...cells(c192, 1.15, [[9.5, 11.4], [12.3, 14.0]], WHITE(3, 3)),
        ],
      },
      { // 194-198
        s: [28.02, 50.3],
        bands: [[99, C.b194]],
        wins: [
          ...cells(ax194.filter((_, i) => i !== 3), 1.35, [[2.0, 5.7]], TBAR(3.7), SEG(0.25)),
          {s: ax194[3], w: 1.35, y: [0.6, 5.7], o: DOOR(3.4, C.frame), head: {spring: 5.45, segmental: true}},
          ...cells(ax194, 1.35, [[7.1, 9.85]], TBAR(2.75), SEG(0.22)),
          ...cells(ax194, 1.35, [[11.0, 13.4]], TBAR(2.4), SEG(0.28)),
        ],
      },
      { // 200-208
        s: [50.3, 73.0],
        bands: [[5.95, C.base], [99, C.b200]],
        wins: [
          ...cells(ax200, 1.6, [[2.1, 4.5]], WHITE(2, 3)),
          ...cells(ax200, 1.6, R200, WHITE(2, 3)),
          ...cells(ax200, 1.6, [[17.8, 19.6]], WHITE(2, 2)),
          ...cells(side200, 1.55, R200s, WHITE(2, 2)),
          ...cells(side200, 1.4, [[0.05, 3.4]], DOOR(2.6, C.frame)),
        ],
      },
    ],
    extra: (tools, F) => {
      // ---- 184: fascia, awning, balconies, lintels, the arch, the flat top's cornice and piers
      longBand(tools, F, L - (4.85), L - (-0.13), 3.6, 4.05, 0.15, C.stone);
      awning(tools, F.f, L - (1.55), 2.75, 3.1, 0.85, 0.95, C.awning);
      slab(tools, F.f, L - (k184.m), 4.6, 1.95, 0.5, 0.55, C.stone, 0);
      slab(tools, F.f, L - (k184.m), 5.1, 1.85, 0.75, 0.12, C.stone, 0.4);
      slab(tools, F.f, L - (k184.m), 7.8, 1.95, 0.18, 0.55, C.stone, 0);
      slab(tools, F.f, L - (k184.m), 8.95, 1.85, 0.05, 0.05, C.dark, 0.5);
      for (const k of [-0.88, -0.44, 0, 0.44, 0.88]) slab(tools, F.f, L - (k184.m + k), 7.98, 0.03, 0.97, 0.03, C.dark, 0.5);
      for (const [s, w] of [[k184.l, 1.12], [k184.m, 1.5], [k184.r, 1.12]] as const) for (const y of [7.1, 10.3]) slab(tools, F.f, L - (s), y, w + 0.2, 0.25, 0.06, C.stone, 0);
      archBand(tools, F.f, L - (k184.m), 11.5, 1.9, 2.2, 0.2, 0.06, C.stone, 0, 8);
      longBand(tools, F, L - (4.1), L - (0.62), 14.55, 14.75, 0.18, C.dark);
      for (const s of [0.77, 3.95]) slab(tools, F.f, L - (s), 13.4, 0.3, 1.7, 0.3, C.b184, 0);
      // ---- 186: stoop and steps, cartouches over the middle windows, attic window surround, cornice, corner vases,
      //            the raised middle cornice with its curved shoulders and the bust
      // the high landing before the door over the cellar door, its flight down north along the front with rails
      // (recording_2025-06-16_03-46-32_01406, June 2025)
      stoop(tools, F.f, {t0: L - 10.45, t1: L - 8.65, top: 2.85, depth: 1.3, flights: [{t: L - 8.65, dir: 1, n: 8}], stone: C.base, rail: C.slate});
      slab(tools, F.f, L - (c186[1]), 5.95, 1.0, 0.5, 0.1, C.w186, 0);
      slab(tools, F.f, L - (c186[1]), 9.35, 0.8, 0.35, 0.08, C.w186, 0);
      longBand(tools, F, L - (10.59), L - (4.85), 18.85, 19.2, 0.3, C.w186);
      for (const s of [5.05, 10.39]) {
        slab(tools, F.f, L - (s), 19.2, 0.3, 0.35, 0.3, C.w186, -0.05);
        slab(tools, F.f, L - (s), 19.55, 0.2, 0.4, 0.2, C.w186, 0);
      }
      poly(tools, F.f, L - (c186[1]), 19.2, [[-1.4, 0], [1.4, 0], [1.1, 0.35], [0.85, 0.85], [0.85, 1.2], [-0.85, 1.2], [-0.85, 0.85], [-1.1, 0.35]], 0.35, C.w186, -0.05);
      slab(tools, F.f, L - (c186[1]), 20.4, 1.9, 0.15, 0.45, C.w186, -0.05);
      slab(tools, F.f, L - (c186[1]), 20.55, 0.55, 0.35, 0.4, C.w186, -0.05);
      slab(tools, F.f, L - (c186[1]), 20.9, 0.42, 0.6, 0.36, C.w186, -0.02);
      slab(tools, F.f, L - (c186[1]), 21.5, 0.24, 0.35, 0.26, C.w186, 0.03);
      // ---- 188: shopfront cornice, the gable stone, neck gable with white claws, triangular pediment
      longBand(tools, F, L - (16.05), L - (10.59), 4.5, 4.9, 0.18, C.frame);
      slab(tools, F.f, L - (13.32), 4.95, 1.4, 0.55, 0.08, C.stone, 0);
      slab(tools, F.f, L - (13.32), 5.05, 1.0, 0.35, 0.05, C.dark, 0.06);
      scrollNeckGable(tools, F.f, {x0: L - 16.0, x1: L - 10.64, axis: L - 13.32, neckHalf: 1.25, shoulderY: 14.1, clawTopY: 17.4,
        corniceY: 17.5, corniceH: 0.28, corniceHalf: 1.45, apexY: 18.6, crown: 'segment', thick: 0.45}, {flush: true, brick: C.b188, stone: C.stone,
        frame: C.frame, scroll: 0.36, crownHalf: 0.98, shell: true, lights: [{s: L - 13.32, w: 1.25, y: [14.45, 15.75], cols: 2, rows: 2, sill: C.stone}]});
      drawHoistBeam(tools, F, L - 13.32, 16.5, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      // ---- 190: rusticated pilasters, plinth, sill bands, entablature and cornice, the dormer and its pediment
      for (const s of [16.3, 21.59]) slab(tools, F.f, L - (s), 0, 0.5, 15.6, 0.12, C.c190, 0);
      longBand(tools, F, L - (21.84), L - (16.05), 0, 0.9, 0.08, C.base);
      for (const y of [6.55, 9.95, 12.85]) longBand(tools, F, L - (21.34), L - (16.55), y, y + 0.18, 0.06, C.c190);
      longBand(tools, F, L - (21.84), L - (16.05), 15.65, 16.25, 0.1, C.c190);
      longBand(tools, F, L - (21.84), L - (16.05), 16.25, 16.55, 0.4, C.c190);
      slab(tools, F.f, L - (18.99), 16.5, 1.6, 2.4, 1.0, C.c190, -1.2);
      slab(tools, F.f, L - (18.99), 16.75, 1.1, 1.8, 0.12, C.dark, -0.25);
      poly(tools, F.f, L - (18.99), 18.9, [[-0.95, 0], [0.95, 0], [0, 0.55]], 0.35, C.c190, -0.4);
      // ---- 192: stoop, door case, neck gable with white claws and a segmental crown with its cartouche, chimney
      // the carved stoop: the landing's panelled front, its flight down south with the rail (03-46-32_01408)
      stoop(tools, F.f, {t0: L - 23.6, t1: L - 22.0, top: 1.15, depth: 1.3, flights: [{t: L - 23.6, dir: -1, n: 4}], stone: C.base, rail: C.slate});
      slab(tools, F.f, L - 22.8, 0, 1.2, 0.93, 1.15, C.base, 0); // the landing's front is a solid carved panel, no cellar door
      slab(tools, F.f, L - (c192[0]), 4.8, 1.35, 0.3, 0.15, C.stone, 0);
      scrollNeckGable(tools, F.f, {x0: L - 26.76, x1: L - 21.89, axis: L - c192[1], neckHalf: 1.0, shoulderY: 14.6, clawTopY: 16.9,
        corniceY: 17.2, corniceH: 0.28, corniceHalf: 1.35, apexY: 18.1, crown: 'segment', thick: 0.45}, {flush: true, brick: C.b192, stone: C.stone,
        frame: C.frame, scroll: 0.32, crownHalf: 0.85, shell: true, crest: {kind: 'palmette', h: 0.35}, lights: [{s: L - c192[1], w: 1.15, y: [14.8, 16.0], cols: 2, rows: 2, sill: C.stone}]});
      drawHoistBeam(tools, F, L - c192[1], 16.55, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      slab(tools, F.f, L - (26.1), 15.0, 0.7, 3.0, 0.6, C.b192, -1.0);
      // ---- the gang between 192 and 194: brick to the entablature, its door and the plaque over it
      slab(tools, F.f, L - (27.415), 0, 1.21, 15.6, 3.0, C.b194, -3.05);
      slab(tools, F.f, L - (27.45), 0.05, 1.05, 2.3, 0.04, C.frame, -0.05);
      slab(tools, F.f, L - (27.45), 0.1, 0.85, 2.1, 0.07, C.dark, -0.04);
      slab(tools, F.f, L - (27.45), 2.7, 0.8, 1.1, 0.06, C.stone, -0.045);
      // ---- 194-198: stoop, impost course between the ground windows, cream entablature on consoles, cornice, dormers
      slab(tools, F.f, L - (ax194[3]), 0, 1.6, 0.6, 0.8, C.base, 0);
      for (let i = 0; i <= ax194.length; i++) {
        const t0 = i === 0 ? 26.81 : ax194[i - 1] + 0.75, t1 = i === ax194.length ? 50.3 : ax194[i] - 0.75;
        if (t1 - t0 > 0.2) longBand(tools, F, L - (t1), L - (t0), 4.7, 4.82, 0.05, C.stone);
      }
      longBand(tools, F, L - (50.3), L - (26.81), 13.8, 14.9, 0.1, C.stone);
      longBand(tools, F, L - (50.3), L - (26.81), 14.9, 15.6, 0.5, C.stone);
      for (let s = 27.4; s < 50.1; s += 1.32) slab(tools, F.f, L - (s), 14.2, 0.2, 0.7, 0.42, C.stone, 0);
      for (const s of [42.95, 45.69]) {
        slab(tools, F.f, L - (s), 15.4, 2.3, 1.6, 1.3, C.stone, -1.5);
        slab(tools, F.f, L - (s), 15.75, 1.8, 0.95, 0.09, C.dark, -0.21);
      }
      // ---- 200-208: ledge over the stone storey, lettering, pilasters, console band, eaves cornice, chimneys
      longBand(tools, F, L - (73.0), L - (50.3), 5.75, 5.95, 0.18, C.base);
      letters(tools, F.f, 'DE DRIE KONINGEN', L - 61.65, 4.85, 0, 0.065, 0.05, C.dark, 0.07);
      for (const [a, c] of [[50.3, 50.6], [53.8, 54.15], [69.15, 69.5], [72.7, 73.0]]) slab(tools, F.f, L - ((a + c) / 2), 5.95, c - a, 15.35, 0.15, C.b200, 0);
      longBand(tools, F, L - (69.15), L - (54.15), 16.4, 16.62, 0.12, C.base);
      for (const s of ax200) for (const k of [-1, 1]) slab(tools, F.f, L - (s + k * 1.0), 16.62, 0.18, 0.3, 0.15, C.base, 0);
      longBand(tools, F, L - (73.0), L - (50.3), 20.9, 21.3, 0.12, C.base);
      longBand(tools, F, L - (73.0), L - (50.3), 21.3, 21.6, 0.42, C.base);
      for (const s of [56.7, 66.6]) slab(tools, F.f, L - (s), 24.6, 0.9, 2.2, 0.7, C.b200, -6.5);
    },
  };

  // ---- 184's corner chamfer: the shop door
  const fCorner: Front = {
    tag: 'w-chamfer',
    a: AC,
    b: BC,
    n: NC,
    facing: 0.9,
    segs: [{s: [0, 1.18], bands: [[99, C.b184]], wins: [{s: 0.59, w: 0.85, y: [0.05, 2.9], o: DOOR(2.3, C.dark)}]}],
    extra: (tools, F) => { longBand(tools, F, 0, 1.18, 3.6, 4.05, 0.15, C.stone); },
  };

  // ---- 184's Oude Leliestraat side (s from the chamfer, west)
  const fOL: Front = {
    tag: 'w04-10',
    a: AO,
    b: [AO[0] + UO[0] * 8.2, AO[1] + UO[1] * 8.2],
    n: NO,
    ownEdge: true,
    segs: [{
      s: [0, 8.2],
      bands: [[99, C.b184]],
      wins: [
        {s: 1.55, w: 2.6, y: [0.35, 3.3], o: {depth: 0.2, edge: 0.08, bar: 0.06, frame: C.dark, cols: 2, bars: [2.5], back: 'glass'}},
        {s: 5.15, w: 3.0, y: [0.35, 3.3], o: {depth: 0.2, edge: 0.08, bar: 0.06, frame: C.dark, cols: 3, bars: [2.5], back: 'glass'}},
        {s: 7.5, w: 0.9, y: [0.05, 3.3], o: DOOR(2.5, C.dark), head: {spring: 3.0, segmental: true}},
        ...cells([0.85, 7.4], 1.1, [[5.1, 7.1], [8.3, 10.3]], {...DARKW(2, 1), bars: [1.45]}),
        ...cells([4.38, 5.52], 0.95, [[5.1, 7.1], [8.3, 10.3]], {...DARKW(1, 1), bars: [1.45]}),
      ],
    }],
    extra: (tools, F) => {
      longBand(tools, F, 0, 8.2, 3.6, 4.05, 0.15, C.stone);
      awning(tools, F.f, 1.55, 2.75, 2.8, 0.85, 0.95, C.awning);
      awning(tools, F.f, 5.15, 2.75, 3.3, 0.85, 0.95, C.awning);
      for (const [s, w] of [[0.85, 1.1], [4.95, 2.2], [7.4, 1.1]] as const) for (const y of [7.1, 10.3]) slab(tools, F.f, s, y, w + 0.2, 0.25, 0.06, C.stone, 0);
      // the chequered frieze under the cornice: light courses and a row of dark squares
      longBand(tools, F, 0, 8.2, 11.3, 11.42, 0.05, C.stone);
      longBand(tools, F, 0, 8.2, 12.1, 12.22, 0.05, C.stone);
      for (let s = 0.3; s < 8.0; s += 0.6) slab(tools, F.f, s, 11.55, 0.3, 0.3, 0.04, C.b188, 0);
      longBand(tools, F, 0, 8.2, 12.25, 12.48, 0.25, C.dark);
      // two dormers with gabled roofs in the mansard
      for (const s of [4.15, 6.6]) {
        stripDormer(tools, F, {t0: s - 0.7, t1: s + 0.7, y0: 13.25, y1: 14.4, out: -0.3, depth: 0.7, wall: C.frame, cap: C.slate, cheek: C.frame,
          lights: [{s, w: 0.8, y: [13.55, 14.2], o: WHITE(2, 1)}]});
        poly(tools, F.f, s, 14.5, [[-0.85, 0], [0.85, 0], [0, 0.5]], 0.75, C.slate, -0.95);
      }
    },
  };

  // ---- 200-208's Driekoningenstraat side (s from the Singel corner, west)
  const dkR: [number, number][] = [[6.0, 8.55], [9.95, 12.5], [13.9, 16.25]];
  const dk1 = [5.05, 7.7, 10.26, 12.9];
  const fDK: Front = {
    tag: 'w01-191',
    a: [AD[0] + UD[0] * LD, AD[1] + UD[1] * LD],
    b: AD,
    n: ND,
    ownEdge: true,
    segs: [
      { // the main front, round the corner
        s: [0, 15.57],
        bands: [[5.95, C.base], [99, C.b200]],
        wins: [
          ...cells([1.55], 1.5, R200s, WHITE(2, 2)),
          ...cells(dk1, 1.2, [[2.1, 4.3]], WHITE(2, 3)),
          ...cells(dk1, 1.2, dkR, WHITE(2, 3)),
          ...cells(dk1, 1.2, [[17.8, 19.6]], WHITE(2, 2)),
        ],
      },
      { // the lower wing
        s: [15.57, 27.6],
        bands: [[99, C.b200]],
        wins: [
          ...cells([17.0, 19.33, 22.83, 25.25], 1.6, [[2.1, 4.6], [6.2, 8.7]], WHITE(2, 3)),
          ...cells([17.0, 19.33, 22.83, 25.25], 1.6, [[10.35, 12.3]], WHITE(2, 2)),
        ],
      },
      { // the west wing, lighter brick
        s: [27.6, 34.57],
        bands: [[99, C.b200w]],
        wins: [
          ...cells([29.15, 31.95], 1.0, [[0.05, 2.4]], DOOR(undefined, C.frame)),
          ...cells([29.15, 31.95], 1.2, [[3.2, 4.6]], WHITE(2, 1)),
          ...cells([29.15, 31.95], 1.3, [[6.4, 8.9], [10.9, 12.9]], WHITE(2, 3)),
        ],
      },
    ],
    extra: (tools, F) => {
      longBand(tools, F, LD - (15.57), LD - (0), 5.75, 5.95, 0.18, C.base);
      for (const [a, c] of [[2.8, 3.6], [6.25, 6.5], [8.85, 9.1], [11.45, 11.7], [14.0, 15.57]]) slab(tools, F.f, LD - ((a + c) / 2), 5.95, c - a, 14.6, 0.22, C.b200, 0);
      longBand(tools, F, LD - (15.57), LD - (0), 20.9, 21.3, 0.12, C.base);
      longBand(tools, F, LD - (15.57), LD - (0), 21.3, 21.6, 0.42, C.base);
      longBand(tools, F, LD - (27.6), LD - (15.57), 12.9, 13.35, 0.2, C.base);
      longBand(tools, F, LD - (34.57), LD - (27.6), 13.0, 13.4, 0.2, C.base);
    },
  };

  // the kit wants n = (-u.z, u.x) (a right-handed wall frame: shapes' own x runs along t); the Singel and Driekoningenstraat
  // fronts are measured in s from their north / east ends, so they run from the far end and every s is mirrored (L - s)
  const flip = (F: Front, len: number) => { F.segs = F.segs.map(g => ({...g, s: [len - g.s[1], len - g.s[0]] as [number, number], wins: g.wins.map(w => ({...w, s: len - w.s}))})); };
  flip(fCanal, L);
  flip(fDK, LD);
  const fronts = [fCanal, fCorner, fOL, fDK];
  const onFront = (w: {n: P2; cx: number; cz: number}) => fronts.some(F =>
    w.n[0] * F.n[0] + w.n[1] * F.n[1] > (F.facing ?? 0.95) && Math.abs((w.cx - F.a[0]) * F.n[0] + (w.cz - F.a[1]) * F.n[1]) < 0.5);
  // houseShells splits a front wall at its neighbours' roof corners: an opening across such a split is cut on both pieces
  for (const F of fronts) F.joinSplit = true;
  for (const F of fronts) for (const seg of F.segs) seg.wins = seg.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.b194,
    roof: C.slate,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.b194,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => (roofs.pands[roofs.surfaces.indexOf(s as never)] === 6 ? C.tile : C.slate),
    plain: w => partyWall(w) || !onFront(w) || w.len < 1.0,
  });
}
