import type {BuildingTools} from './cultural-builders';
import {disc, poly, ringSlab, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, retailBay, type Front, type P2, type Win} from './hand-block-kit';
import {houseShells, isParty, mansardPerPand} from './canal-ensemble-kit';
import source from './herengracht-464-474-footprints.json';
import {stoop} from './canal-front-kit';
import {slimSash} from './canal-monument-row-kit';

/**
 * Herengracht 464-474 (monument ensembles, lane mon-nieuwe-spiegelstraat-20261211): the Golden Bend row at the head of the
 * Nieuwe Spiegelstraat, six BAG panden. Footprint order 0 = 464 (rijksmonument 1860, "hoekhuis met gevel uit plm 1700 met
 * gelaagde hoeklisenen en rechte lijst met attiek"; the west corner of the Nieuwe Spiegelstraat), 1 = 466 (1861: the 1894
 * building behind Vingboons' reused 1669 sandstone front with its middle risaliet, window surrounds, fronton and attic, and
 * the sandstone Nieuwe Spiegelstraat side), 2 = 468 (1862: the double house with Van Rozendal's 1874 plastered front, its
 * stucco ornament by G.D. Martens), 3 = 470 (1863: double house, risaliet over the three right axes, cornice and pui XIX),
 * 4 = 472 (1864: double house with middle risaliet and corner lisenes under a straight cornice with attic and four
 * festoons; the decorated stoop and door case XVIIIb), 5 = 474 (1865: house of 1669 rebuilt in the XIXb with its sandstone
 * front). House order checked against the BAG verblijfsobjecten (474 at the canal viewer's left, 466 at the right; 464 on
 * its own across the Nieuwe Spiegelstraat). Herengracht 476 east of 474 is its own model.
 *
 * Laid out from rectified Gemeente Amsterdam panoramas (CC BY 4.0), each front from a capture square on to it:
 *  - the canal front from the leaf-off December 2024 run across the canal (b_20241203_0939_Track01_Sphere_00154 for 474,
 *    _00161 for 472-466, 41 m out); its party lines agree with BAG within 0.4 m (468/466), features placed by their share
 *    of each house's width. Heights above each pand's ground are the crop's (assumed ground 0.4 m NAP) less the pand's
 *    3DBAG ground above it (0.3-0.6 m);
 *  - 464's canal face from _00167 (December 2024, across the canal); its Nieuwe Spiegelstraat side from
 *    b_20241203_0939_Track09_Sphere_00439 (5.6 m out) with TMX7316010203-002537_pano_0002_000720 (April 2022) for detail;
 *  - 466's Nieuwe Spiegelstraat side from TMX7316010203-002537_pano_0002_000720 (April 2022, published camera height).
 * s runs along the canal from 474's party line with 476 (the viewer's left):
 *  - 474 (0..7.45): weathered sandstone, three bays on a basement and four storeys, segmental and scrolled hoods, rusticated
 *    pilaster strips between the bays, a frieze and cornice at 18.4-19.0, an attic band and the round-topped crest;
 *  - 472 (7.45..22.32): red-brown brick between white corner lisenes, five bays of white sashes, the door with its transom
 *    in a white door case over the stoop, white panels under the outer top windows, the white cornice and the attic over
 *    the middle three bays with its balustrade and piers;
 *  - 470 (22.32..37.34): dark brown brick over a pale rusticated stone pui with its door, five bays of dark-framed sashes, the white
 *    entablature at 15.1-16.9 and its two end chimneys;
 *  - 468 (37.34..51.97): white stucco over its rusticated white pui, five bays in cream frames, hoods over the bel-etage windows with a
 *    segmental pediment over the middle one and a small one over the middle window above, the frieze with its consoles, the
 *    cornice and the balustrade with four pedestals and vases and a solid middle panel;
 *  - 466 (51.97..72.22): sandstone, six bays (the five of the reused front and one added past its lisene) of dark-framed
 *    windows in eared stone surrounds, hoods over the bel-etage, the frieze and cornice, the attic, the fronton over the
 *    middle three bays and the vases.
 * 464's canal face: brown brick, three bays of white-framed windows between rusticated corner strips, the white cornice and the
 * brick attic with its white middle panel; its Nieuwe Spiegelstraat side: the white door case with its segmental pediment,
 * windows on three storeys under white lintels, the small middle window with the oculus over it, the corner strips.
 * 466's Nieuwe Spiegelstraat side: sandstone, the corner pier and a pilaster with their cartouches, three bays of
 * segment-headed windows in eared surrounds over barred souterrain windows, the modillion frieze and cornice; and the red
 * brick back part with its shop opening, two-light windows, stone cornice band and arched top window.
 * Roofs: one per house (`houseShells`; 464's and 466's hipped behind their cornices via `mansardPerPand`). Not drawn: the
 * four festoons of 472, the stucco ornament of 468's frieze, the carving of 474's hoods and crest, the fronton relief of
 * 466, the stoop railings, lamps and the posters on 470's pui (solids at their measured size stand for the carving).
 */
const C = {
  b474: 'bronze',
  door: 'copper',
  b472: 'brick',
  b470: 'red',
  stucco: 'stone',
  sand: 'sandstone',
  b464: 'greyBrick',
  rear: 'ochre',
  stone: 'stone',
  grey: 'concrete',
  frame: 'frame',
  dark: 'dark',
  slate: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (frame: Col, cols = 2, rows = 2, more: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.18, edge: 0.07, bar: 0.045, frame, cols, rows, ...slimSash(cols, rows), ...more});
const DOOR = (transom?: number, frame: Col = C.frame): OpenOpts =>
  ({depth: 0.24, edge: 0.08, bar: 0.06, frame, cols: 1, bars: transom === undefined ? [] : [transom], back: C.dark});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts, head?: number): Win[] =>
  ys.flatMap(y => cols.map(s => ({s, w, y, o, ...(head ? {head: {spring: y[1] - head, segmental: true}} : {})})));
/** a front frame from a to b (its outward normal to the left of a->b seen from above, x east, z south) */
const line = (a: P2, b: P2) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), U = norm2(b[0] - a[0], b[1] - a[1]); return {A: a, U, N: [-U[1], U[0]] as P2, L}; };

/** a stone surround round an opening: jambs, a head and a sill, `ear` the head's overhang past the jambs */
function surround(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, th: number, c: Col, ear = 0.1, out = 0.06) {
  for (const e of [-1, 1]) slab(b, F.f, s + e * (w / 2 + th / 2), y0, th, y1 - y0, out, c, 0);
  slab(b, F.f, s, y1, w + 2 * th + 2 * ear, th, out + 0.02, c, 0);
  slab(b, F.f, s, y0 - th * 0.8, w + 2 * th, th * 0.8, out + 0.04, c, 0);
}
/** a balustrade from s0 to s1: plinth, rail and square balusters every `pitch` m */
function balustrade(b: BuildingTools, F: FR, s0: number, s1: number, y0: number, y1: number, c: Col, pitch = 0.32, out = -0.1) {
  slab(b, F.f, (s0 + s1) / 2, y0, s1 - s0, 0.22, 0.4, c, out - 0.1);
  slab(b, F.f, (s0 + s1) / 2, y1 - 0.2, s1 - s0, 0.2, 0.4, c, out - 0.1);
  const n = Math.max(1, Math.round((s1 - s0) / pitch));
  for (let k = 0; k < n; k++) slab(b, F.f, s0 + (k + 0.5) * (s1 - s0) / n, y0 + 0.22, 0.13, y1 - y0 - 0.42, 0.13, c, out);
}
/** an urn on a pedestal top: a foot, a bellied body and a knob, as one lathe-like outline extruded 0.4 m */
const URN: [number, number][] = [[-0.12, 0], [0.12, 0], [0.12, 0.08], [0.06, 0.14], [0.22, 0.3], [0.24, 0.48], [0.14, 0.66], [0.08, 0.72], [0.08, 0.82], [-0.08, 0.82], [-0.08, 0.72], [-0.14, 0.66], [-0.24, 0.48], [-0.22, 0.3], [-0.06, 0.14], [-0.12, 0.08]];

export function buildHerengracht464474(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  // the canal front (474's party line with 476 to 466's corner), 464's canal face, 464's and 466's Nieuwe Spiegelstraat sides
  const K = line([92.265, 14.019], [21.86, -2.04]);
  const K4 = line([12.05, -6.82], [5.88, -12.57]);
  const S4 = line([3.04, 8.97], [12.05, -6.82]);
  const S6 = line([19.55, -1.725], [10.71, 14.38]);
  // 474's front corner with 476 sits 4 mm off its front line and 8 mm off it at the next vertex: put both on the line (the
  // 4 mm jog left a sliver wall that split the front into planes the openings gate could not host the windows on)
  const rings = raw0.nativeRings.map((r, i) => (i === 5 ? r.filter((_, k) => k !== 2).map((p, k) => (k === 1 ? [92.271, 14.016] : p)) : r));
  const shells = houseShells(feet, raw0.surfacePand, rings, {a: K.A, n: K.N}, {
    0: {depth: 30, eaves: 14.93, ridge: 14.93, street: {a: K4.A, n: K4.N}},
    1: {depth: 14, eaves: 17.43, ridge: 17.43, rear: 15.2},
    2: {depth: 14, eaves: 17.1, ridge: 19.0, run: 2.5},
    3: {depth: 14, eaves: 16.87, ridge: 18.3, run: 2.5},
    4: {depth: 13, eaves: 14.72, ridge: 19.8},
    5: {depth: 12, eaves: 18.97, ridge: 19.4, run: 1.0},
  });
  // 464's hipped roof behind its attic, 466's low hipped roof behind its attic and fronton
  const hips = mansardPerPand(shells.surfaces, shells.pands, {0: {eaves: 14.93, top: 17.3, depth: 2.4}, 1: {eaves: 17.43, top: 19.6, depth: 2.0}});
  const partyWall = isParty(shells.party);
  const src: Src = {...raw0, surfacePand: hips.pands, surfaces: hips.surfaces};

  const dark2 = (cols = 2, rows = 3) => SASH(C.dark, cols, rows);
  const white2 = (cols = 2, rows = 3) => SASH(C.frame, cols, rows);

  // ---- the canal front ---------------------------------------------------------------------------------------------------
  const ax474 = [1.43, 3.73, 6.08];
  const ax472 = [9.32, 11.97, 15.02, 18.07, 20.82];
  const ax470 = [24.27, 27.12, 30.12, 33.02, 35.92];
  const ax468 = [38.8, 41.63, 44.51, 47.43, 50.21];
  const ax466 = [53.52, 56.57, 59.56, 62.61, 65.61, 69.48];
  const out = (xs: number[], ...drop: number[]) => xs.filter((_, i) => !drop.includes(i));
  const fCanal: Front = {
    tag: 'w01-13',
    a: K.A,
    b: [K.A[0] + K.U[0] * K.L, K.A[1] + K.U[1] * K.L],
    n: K.N,
    ownEdge: true,
    segs: [
      { // 474
        s: [0, 7.45],
        bands: [[99, C.b474]],
        wins: [
          // the brown front door in the east bay, at street level (TMX7316010203-000714_pano_0001_001994)
          {s: ax474[0], w: 1.25, y: [0.05, 1.75], o: {...DOOR(undefined, C.dark), back: C.door}},
          ...cells(out(ax474, 0), 1.3, [[0.2, 1.45]], {...dark2(2, 1), back: C.dark}),
          ...cells(ax474, 1.3, [[2.25, 5.35], [6.65, 9.65], [10.85, 13.35]], dark2(2, 3)),
          ...cells(ax474, 1.3, [[14.75, 16.95]], dark2(2, 2)),
        ],
      },
      { // 472
        s: [7.45, 22.32],
        bands: [[1.72, C.grey], [99, C.b472]],
        wins: [
          ...cells(out(ax472, 2), 1.5, [[0.1, 1.37]], {...white2(2, 1), back: C.dark}),
          {s: 15.02, w: 1.1, y: [0.05, 1.75], o: DOOR(undefined, C.dark)},
          {s: 15.02, w: 1.2, y: [2.07, 6.47], o: DOOR(2.6)},
          ...cells(out(ax472, 2), 1.6, [[2.57, 6.32]], white2(2, 3)),
          ...cells(ax472, 1.6, [[7.82, 10.67]], white2(2, 3)),
          ...cells(ax472, 1.6, [[11.57, 13.47]], white2(2, 2)),
        ],
      },
      { // 470
        s: [22.32, 37.34],
        bands: [[2.77, C.stone], [99, C.b470]], // the pui is pale rusticated stone (recording_2025-06-16_06-42-40_00427)
        wins: [
          // the pale stone pui: the door and four tall glazed windows (lit and hung with posters, not souterrain squares)
          {s: 30.12, w: 1.5, y: [0.05, 2.45], o: DOOR(1.95, C.dark)},
          ...cells(out(ax470, 2), 1.3, [[0.05, 2.3]], {...dark2(2, 1), bars: [1.7]}),
          ...cells(ax470, 1.45, [[3.22, 6.97]], dark2(2, 3)),
          ...cells(ax470, 1.45, [[8.72, 11.57]], dark2(2, 3)),
          ...cells(ax470, 1.45, [[12.67, 14.37]], dark2(2, 2)),
        ],
      },
      { // 468
        s: [37.34, 51.97],
        bands: [[3.5, C.stucco], [99, C.stucco]], // the rusticated ground floor is white like the front (recording_2025-06-16_06-42-40_00424)
        wins: [
          {s: 44.51, w: 1.45, y: [0.05, 2.7], o: DOOR(undefined, C.dark)},
          ...cells(out(ax468, 2), 1.3, [[0.4, 2.45]], {...white2(2, 2), back: C.dark}),
          ...cells(ax468, 1.3, [[3.7, 6.9], [8.75, 11.6]], white2(2, 3)),
          ...cells(ax468, 1.3, [[12.75, 14.4]], white2(2, 2)),
        ],
      },
      { // 466
        s: [51.97, 72.22],
        bands: [[99, C.sand]],
        wins: [
          ...cells(ax466, 1.45, [[0.63, 2.33]], {...dark2(2, 2), back: C.dark}),
          ...cells(ax466, 1.45, [[3.63, 6.93], [8.83, 11.83], [12.63, 15.03]], dark2(2, 3)),
        ],
      },
    ],
    extra: (tools, F) => {
      // ---- 474: plinth ledge, pilaster strips, hoods, frieze, cornice, attic band, crest
      longBand(tools, F, 0, 7.45, 1.8, 2.05, 0.1, C.grey);
      for (const s of [0.2, 2.58, 4.9, 7.25]) { slab(tools, F.f, s, 0, 0.35, 1.8, 0.06, C.b474, 0); slab(tools, F.f, s, 2.05, 0.35, 15.4, 0.06, C.b474, 0); }
      for (const s of ax474) {
        slab(tools, F.f, s, 5.45, 1.6, 0.35, 0.16, C.sand, 0);
        slab(tools, F.f, s, 9.75, 1.6, 0.35, 0.16, C.sand, 0);
        slab(tools, F.f, s, 13.45, 1.6, 0.3, 0.14, C.sand, 0);
        poly(tools, F.f, s, 17.0, [[-0.8, 0], [0.8, 0], [0, 0.35]], 0.12, C.sand, 0);
      }
      poly(tools, F.f, ax474[1], 5.8, [[-0.6, 0], [0.6, 0], [0.45, 0.5], [0, 0.8], [-0.45, 0.5]], 0.14, C.sand, 0);
      poly(tools, F.f, ax474[1], 10.1, [[-0.85, 0], [0.85, 0], [0, 0.6]], 0.16, C.sand, 0);
      poly(tools, F.f, ax474[1], 13.75, [[-0.8, 0], [0.8, 0], [0, 0.5]], 0.14, C.sand, 0);
      longBand(tools, F, 0, 7.45, 17.45, 18.35, 0.08, C.b474);
      longBand(tools, F, 0, 7.45, 18.35, 18.97, 0.45, C.sand);
      slab(tools, F.f, 3.725, 18.97, 7.3, 0.7, 0.3, C.b474, -0.1);
      poly(tools, F.f, ax474[1], 19.67, [[-0.95, 0], [0.95, 0], [0.95, 0.55], [0.7, 0.95], [0, 1.18], [-0.7, 0.95], [-0.95, 0.55]], 0.4, C.b474, -0.2);
      // ---- 472: plinth ledge, corner lisenes, door case and stoop, panels, cornice, attic with its balustrade and piers
      longBand(tools, F, 7.45, 22.32, 1.72, 1.98, 0.1, C.stone);
      for (const s of [7.6, 22.17]) slab(tools, F.f, s, 1.95, 0.3, 11.77, 0.06, C.stone, 0);
      // the double stoop on the hardstone plinth: the landing before the door, the cellar door under it, a flight down each side
      // along the front with the scrolled iron railing (recording_2025-06-16_06-42-40_00430, June 2025)
      stoop(tools, F.f, {t0: 13.72, t1: 16.32, top: 1.95, depth: 1.4, flights: [{t: 13.72, dir: -1, n: 7}, {t: 16.32, dir: 1, n: 7}], stone: C.grey, rail: C.slate});
      for (const s of [14.1, 15.94]) slab(tools, F.f, s, 1.95, 0.3, 4.65, 0.1, C.stone, 0);
      slab(tools, F.f, 15.02, 6.6, 2.6, 0.6, 0.22, C.stone, 0);
      for (const s of [ax472[0], ax472[4]]) slab(tools, F.f, s, 10.95, 1.6, 0.55, 0.03, C.stone, 0);
      longBand(tools, F, 7.45, 22.32, 13.72, 14.05, 0.08, C.stone);
      longBand(tools, F, 7.45, 22.32, 14.05, 14.3, 0.2, C.stone);
      longBand(tools, F, 7.45, 22.32, 14.3, 14.72, 0.45, C.stone);
      for (const [a, c] of [[10.37, 13.05], [16.85, 19.47]]) slab(tools, F.f, (a + c) / 2, 14.72, c - a, 1.6, 0.35, C.stone, -0.15);
      balustrade(tools, F, 13.55, 16.5, 14.72, 16.2, C.stone);
      for (const s of [13.3, 16.75]) { slab(tools, F.f, s, 14.72, 0.5, 1.88, 0.45, C.stone, -0.15); slab(tools, F.f, s, 16.6, 0.6, 0.15, 0.55, C.stone, -0.2); }
      slab(tools, F.f, 15.02, 16.2, 0.5, 0.55, 0.3, C.stone, -0.15);
      // ---- 470: pui ledge, entablature, chimneys
      longBand(tools, F, 22.32, 37.34, 2.6, 2.9, 0.12, C.grey);
      longBand(tools, F, 22.32, 37.34, 15.07, 15.97, 0.08, C.stone);
      longBand(tools, F, 22.32, 37.34, 15.97, 16.4, 0.22, C.stone);
      longBand(tools, F, 22.32, 37.34, 16.4, 16.87, 0.45, C.stone);
      for (const s of [23.0, 36.7]) slab(tools, F.f, s, 16.5, 0.8, 3.3, 0.7, C.b470, -1.6);
      // ---- 468: pui ledge, door case, hoods and pediments, frieze with consoles, cornice, balustrade, pedestals and urns
      longBand(tools, F, 37.34, 51.97, 3.4, 3.65, 0.15, C.grey);
      surround(tools, F, 44.51, 1.45, 0.05, 2.75, 0.2, C.grey, 0.1, 0.08);
      for (const s of out(ax468, 2)) slab(tools, F.f, s, 7.05, 1.9, 0.28, 0.2, C.stucco, 0);
      poly(tools, F.f, ax468[2], 7.05, Array.from({length: 9}, (_, k) => { const x = 1.25 * (1 - 2 * k / 8); return [x, 0.3 + 0.6 * (1 - (x / 1.25) ** 2)] as [number, number]; }).concat([[-1.25, 0], [1.25, 0]] as [number, number][]), 0.22, C.stucco, 0);
      poly(tools, F.f, ax468[2], 11.72, [[-1.0, 0], [1.0, 0], [1.0, 0.18], [0, 0.65], [-1.0, 0.18]], 0.2, C.stucco, 0);
      longBand(tools, F, 37.34, 51.97, 14.9, 16.5, 0.06, C.stucco);
      for (const s of [37.62, 40.22, 43.07, 45.97, 48.82, 51.69]) slab(tools, F.f, s, 15.0, 0.32, 1.5, 0.22, C.stucco, 0);
      longBand(tools, F, 37.34, 51.97, 16.5, 17.1, 0.45, C.stucco);
      for (const [a, c] of [[37.93, 42.21], [46.71, 50.59]]) balustrade(tools, F, a, c, 17.1, 18.2, C.stucco);
      slab(tools, F.f, 44.46, 17.1, 3.3, 1.1, 0.4, C.stucco, -0.2);
      for (const s of [37.63, 42.51, 46.41, 50.89]) {
        slab(tools, F.f, s, 17.1, 0.6, 1.2, 0.5, C.stucco, -0.15);
        poly(tools, F.f, s, 18.3, URN, 0.4, C.stucco, -0.1);
      }
      // ---- 466: plinth ledges, window surrounds and hoods, lisene, frieze, cornice, attic, fronton, urns
      longBand(tools, F, 51.97, 72.22, 2.63, 2.85, 0.12, C.sand);
      longBand(tools, F, 51.97, 72.22, 3.2, 3.43, 0.14, C.sand);
      for (const s of ax466) {
        surround(tools, F, s, 1.45, 3.63, 6.93, 0.16, C.sand, 0.1, 0.07);
        slab(tools, F.f, s, 7.03, 1.95, 0.25, 0.16, C.sand, 0);
        surround(tools, F, s, 1.45, 8.83, 11.83, 0.16, C.sand, 0.12, 0.07);
        surround(tools, F, s, 1.45, 12.63, 15.03, 0.14, C.sand, 0.1, 0.06);
      }
      slab(tools, F.f, 66.9, 3.43, 0.6, 12.2, 0.08, C.sand, 0);
      longBand(tools, F, 51.97, 72.22, 15.63, 16.73, 0.06, C.sand);
      longBand(tools, F, 51.97, 72.22, 16.73, 17.0, 0.25, C.sand);
      longBand(tools, F, 51.97, 72.22, 17.0, 17.43, 0.5, C.sand);
      for (const [a, c] of [[51.97, 54.6], [64.52, 72.22]]) slab(tools, F.f, (a + c) / 2, 17.43, c - a, 0.97, 0.4, C.sand, -0.25);
      poly(tools, F.f, ax466[2], 17.43, [[-4.95, 0], [4.95, 0], [0, 2.2]], 0.5, C.sand, -0.05);
      poly(tools, F.f, ax466[2], 17.43, [[-5.15, 0], [-4.95, 0], [0, 2.2], [4.95, 0], [5.15, 0], [0, 2.4]], 0.6, C.sand, -0.05);
      for (const s of [66.37, 70.4]) poly(tools, F.f, s, 18.4, URN.map(([x, y]) => [x * 1.4, y * 1.5] as [number, number]), 0.5, C.sand, -0.2);
    },
  };

  // ---- 464's canal face (s from the Nieuwe Spiegelstraat corner) ----------------------------------------------------------
  const ax464 = [1.75, 4.2, 6.7];
  const f464c: Front = {
    tag: 'w02-43',
    a: K4.A,
    b: [K4.A[0] + K4.U[0] * K4.L, K4.A[1] + K4.U[1] * K4.L],
    n: K4.N,
    ownEdge: true,
    segs: [{
      s: [0, 8.43],
      bands: [[1.7, C.grey], [99, C.b464]],
      wins: [
        ...cells(ax464, 1.4, [[0.15, 1.0]], {...white2(2, 1), back: C.dark}),
        ...cells(ax464, 1.55, [[2.28, 4.93]], {...white2(2, 2), bars: [1.9]}),
        ...cells(ax464, 1.55, [[6.63, 9.63]], white2(2, 3)),
        ...cells(ax464, 1.55, [[11.38, 13.33]], white2(2, 2)),
      ],
    }],
    extra: (tools, F) => {
      for (const s of [0.22, 8.21]) slab(tools, F.f, s, 1.7, 0.45, 12.23, 0.06, C.grey, 0);
      for (const s of ax464) slab(tools, F.f, s, 9.7, 1.75, 0.22, 0.1, C.stone, 0);
      longBand(tools, F, 0, 8.43, 13.93, 14.3, 0.08, C.stone);
      longBand(tools, F, 0, 8.43, 14.3, 14.93, 0.4, C.stone);
      slab(tools, F.f, 4.215, 14.93, 8.43, 1.1, 0.4, C.b464, -0.2);
      slab(tools, F.f, 4.2, 15.0, 1.6, 0.95, 0.05, C.stone, 0.2);
    },
  };

  // ---- 464's Nieuwe Spiegelstraat side (s from its south end) --------------------------------------------------------------
  const up464 = [2.3, 6.8, 11.2, 15.6];
  const f464s: Front = {
    tag: 'w03-120',
    a: S4.A,
    b: [S4.A[0] + S4.U[0] * S4.L, S4.A[1] + S4.U[1] * S4.L],
    n: S4.N,
    ownEdge: true,
    segs: [{
      s: [0, 18.18],
      bands: [[0.3, C.grey], [99, C.b464]], // the brick runs down to a low plinth (recording_2025-06-16_06-42-40_00415)
      wins: [
        {s: 1.8, w: 1.5, y: [0.05, 2.65], o: DOOR(undefined, C.dark)},
        {s: 1.8, w: 1.2, y: [3.3, 4.05], o: white2(2, 1)},
        ...cells([6.85, 11.15], 1.1, [[0.15, 0.75]], {...dark2(3, 1), back: C.dark}),
        ...cells([6.85, 9.0, 11.15, 15.6], 1.5, [[1.93, 4.33]], white2(2, 2)),
        ...cells(up464, 1.5, [[5.93, 9.63]], white2(2, 3)),
        {s: 9.0, w: 1.35, y: [6.63, 8.23], o: white2(2, 2)},
        ...cells(up464, 1.6, [[11.93, 13.33]], white2(2, 1)),
      ],
    }],
    extra: (tools, F) => {
      // the door case: pilasters, entablature and the segmental pediment
      for (const s of [0.72, 2.88]) slab(tools, F.f, s, 0, 0.36, 4.2, 0.14, C.stone, 0);
      slab(tools, F.f, 1.8, 4.2, 2.9, 0.32, 0.2, C.stone, 0);
      poly(tools, F.f, 1.8, 4.52, Array.from({length: 9}, (_, k) => { const x = 1.45 * (1 - 2 * k / 8); return [x, 0.25 + 0.75 * (1 - (x / 1.45) ** 2)] as [number, number]; }).concat([[-1.45, 0], [1.45, 0]] as [number, number][]), 0.22, C.stone, 0);
      for (const s of [6.85, 9.0, 11.15, 15.6]) slab(tools, F.f, s, 4.4, 1.7, 0.2, 0.08, C.stone, 0);
      for (const s of up464) { slab(tools, F.f, s, 9.7, 1.7, 0.25, 0.1, C.stone, 0); slab(tools, F.f, s, 13.4, 1.8, 0.22, 0.08, C.stone, 0); }
      ringSlab(tools, F.f, 9.0, 9.48, 0.36, 0.48, 0.1, C.stone, 0, 16);
      disc(tools, F.f, 9.0, 9.48, 0.36, 0.04, C.dark, 0);
      for (const s of [0.25, 17.93]) slab(tools, F.f, s, 0.3, 0.5, 13.63, 0.06, C.grey, 0);
      longBand(tools, F, 0, 18.18, 13.93, 14.3, 0.08, C.stone);
      longBand(tools, F, 0, 18.18, 14.3, 14.93, 0.4, C.stone);
    },
  };

  // ---- 466's Nieuwe Spiegelstraat side (s from the canal corner) ----------------------------------------------------------
  const ax6s = [3.85, 7.8, 11.45];
  const f466s: Front = {
    tag: 'w04-299',
    a: S6.A,
    b: [S6.A[0] + S6.U[0] * S6.L, S6.A[1] + S6.U[1] * S6.L],
    n: S6.N,
    ownEdge: true,
    segs: [
      {
        s: [0, 13.79],
        bands: [[99, C.sand]],
        wins: [
          ...cells(ax6s, 1.35, [[1.35, 3.0]], {...dark2(3, 2), back: C.dark}),
          ...cells(ax6s, 1.45, [[4.25, 7.85]], dark2(2, 3), 0.16),
          ...cells(ax6s, 1.45, [[9.65, 12.25]], dark2(2, 3), 0.15),
          ...cells(ax6s, 1.45, [[13.55, 15.15]], dark2(2, 2), 0.14),
        ],
      },
      {
        s: [13.79, 18.37],
        bands: [[99, C.rear]],
        wins: [
          // the shop opening: an open retail bay under its transom light (live retail, 2D sweep 2026-12-18)
          retailBay(15.9, 2.6, [0.05, 2.45]),
          {s: 15.9, w: 2.6, y: [2.55, 3.35], o: {depth: 0.3, edge: 0.08, bar: 0.06, frame: C.dark, cols: 2, back: C.dark}},
          ...cells([14.85, 16.4], 0.95, [[5.6, 7.35], [8.65, 10.3]], white2(2, 2)),
          {s: 15.6, w: 1.3, y: [12.1, 13.7], o: white2(2, 2), head: {spring: 13.05, segmental: true}},
        ],
      },
    ],
    extra: (tools, F) => {
      longBand(tools, F, 0, 13.79, 3.85, 4.1, 0.14, C.sand);
      for (const [a, c] of [[1.78, 2.48], [5.21, 5.9]]) slab(tools, F.f, (a + c) / 2, 4.1, c - a, 11.8, 0.04, C.sand, 0);
      for (const s of [2.13, 5.55]) slab(tools, F.f, s, 13.3, 0.6, 1.0, 0.2, C.sand, 0.04);
      for (const s of ax6s) {
        surround(tools, F, s, 1.45, 4.25, 7.85, 0.15, C.sand, 0.08, 0.06);
        surround(tools, F, s, 1.45, 9.62, 12.25, 0.15, C.sand, 0.08, 0.06);
        slab(tools, F.f, s, 13.3, 1.8, 0.25, 0.14, C.grey, 0);
        slab(tools, F.f, s, 9.4, 1.8, 0.25, 0.14, C.grey, 0);
      }
      longBand(tools, F, 0, 13.79, 15.63, 16.73, 0.06, C.sand);
      for (let s = 0.7; s < 13.4; s += 0.95) slab(tools, F.f, s, 16.2, 0.22, 0.5, 0.25, C.sand, 0.06);
      longBand(tools, F, 0, 13.79, 16.73, 17.0, 0.25, C.sand);
      longBand(tools, F, 0, 13.79, 17.0, 17.47, 0.55, C.sand);
      // the red back part: shop canopy band, stone cornice band, arch over the top window
      longBand(tools, F, 13.79, 18.37, 3.35, 3.85, 0.3, C.stone);
      longBand(tools, F, 13.79, 18.37, 11.2, 11.95, 0.3, C.stone);
      slab(tools, F.f, 15.6, 13.05, 1.7, 0.12, 0.08, C.stone, 0);
    },
  };

  // nearest pand to a wall's centre: its colour for the shell walls (party walls standing above a lower neighbour)
  const pandCol: Col[] = [C.b464, C.sand, C.stucco, C.b470, C.b472, C.b474];
  const near = (x: number, z: number) => {
    let best = 0, bd = Infinity;
    rings.forEach((r, i) => r.forEach((p, k) => {
      const q = r[(k + 1) % r.length], dx = q[0] - p[0], dz = q[1] - p[1], L2 = dx * dx + dz * dz || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / L2)), d = Math.hypot(x - p[0] - t * dx, z - p[1] - t * dz);
      if (d < bd) { bd = d; best = i; }
    }));
    return best;
  };
  const fronts = [fCanal, f464c, f464s, f466s];
  const lines = [K, K4, S4, S6];
  const exposed = (w: {n: P2; cx: number; cz: number}) => lines.some(F => w.n[0] * F.N[0] + w.n[1] * F.N[1] > 0.95 && Math.abs((w.cx - F.A[0]) * F.N[0] + (w.cz - F.A[1]) * F.N[1]) < 0.6);
  // houseShells splits a front wall at its neighbours' roof corners: an opening across such a split is cut on both pieces
  for (const F of fronts) for (const seg of F.segs) seg.wins = seg.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.b472,
    roof: C.slate,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.b472,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: () => C.slate,
    wallFor: w => pandCol[near(w.cx, w.cz)],
    plain: w => partyWall(w) || !exposed(w) || w.len < 2.5,
  });
}
