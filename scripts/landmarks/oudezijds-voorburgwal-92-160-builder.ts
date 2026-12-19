import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, retailBay, roofSlope, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {neckGable} from './neck-gable';
import source from './oudezijds-voorburgwal-92-160-footprints.json';

/**
 * Oudezijds Voorburgwal 92-160 block opposite the Oude Kerk (De Wallen; 6 panden anchored at Rijksmonument 6127 / BAG
 * 0363100012179013).
 *
 * Re-review 2026-12-09 (lane rereview-ens-a-20261209): the canal front w01-129 laid out from the rectified Gemeente Amsterdam
 * panorama (CC BY 4.0) b_20250114_1026_Track02_Sphere_00174 (winter 2024/25, leaf-off; the 2025 summer crop is behind trees),
 * read on a metre grid (s from the SW corner, y from the pavement), five houses on their BAG lots:
 *  - H1 (s 0..5.5, pand 5): brown brick, three bays (0.85, 2.65, 4.4), five storeys, the door under a sandstone portal, a
 *    neck gable with white claws from 16.4 m;
 *  - H2 (5.5..9.5, pand 3): near-black painted brick, two bays (6.5, 8.35), three storeys and a basement, one attic light,
 *    eaves 12.0 m with a small round hoist cap and red pantiles behind;
 *  - H3 (9.5..15.1, pand 2): brown brick over the Bulldog's dark bar front, three bays (10.65, 12.3, 14.0) on three storeys,
 *    a neck gable: white scroll blocks at the shoulders, a light in the neck, white crowning cornice and crest to 17.6 m;
 *  - H4 (15.1..20.5, pand 1): brown brick over a white timber ground floor (door, small and wide window), three bays on the
 *    first floor, a bell gable with two lights to 11.3 m;
 *  - H5 (20.5..27.7, pand 0): brown brick over a white pilaster shopfront (two doors, two shop windows), three bays on two
 *    storeys, a wide bell gable with one light to 13.5 m.
 * The first pass's one-warehouse front over s 0..9.5 and its rule-placed bell gable at s 12.25 are gone. The side walls
 * (w02, w03 behind the row) are seen from no street (the w02 panorama shows the building opposite): an inferred grid; the
 * row's end walls against #90 and #162 are party walls, plain.
 * Roofs: each house redrawn whole from its BAG footprint (`houseShells`): a saddle behind each front, ridge along the canal,
 * pantiles; the rear wings flat. Not drawn: the H1 neck's top above the crop (its crown read as a plain triangle), the
 * Bulldog's signs and awnings.
 */
const C = {
  brick: 'brick',
  red: 'red',
  charcoal: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  greenDoor: 'bronze',
  tile: 'ochre',
  sand: 'gold',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 2, sill: Col | false = false): OpenOpts => ({depth: 0.17, edge: 0.08, bar: 0.05, frame: C.frame, cols, rows, sill});
const DOOR = (back: Col = C.dark, transom = 2.1): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [transom], back});
const SHOP = (cols = 2, frame: Col = C.frame): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame, cols});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => cols.map(s => ({s, w, y, o})));

/** A gable light on a neck solid (it stands behind the wall plane): white frame bars round a dark glass-less pane. */
function neckLight(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, out: number) {
  const e = 0.08;
  slab(b, F.f, s, y0 + e, w - 2 * e, y1 - y0 - 2 * e, 0.06, C.dark, out);
  for (const t of [s - w / 2 + e / 2, s + w / 2 - e / 2]) slab(b, F.f, t, y0, e, y1 - y0, 0.1, C.frame, out);
  for (const y of [y0, y1 - e]) slab(b, F.f, s, y, w - 2 * e, e, 0.1, C.frame, out);
}

export function buildOudezijdsVoorburgwal92160(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  // each house whole from its BAG footprint: a saddle behind its front from the shoulder / eaves line, the lot behind flat
  const roofs = houseShells(feet, raw0.surfacePand, raw0.nativeRings, {a: [3.53, 16.45], n: norm2(0.775, 0.632)}, {
    5: {depth: 12, eaves: 16.4, ridge: 18.8},
    3: {depth: 8, eaves: 12.0, ridge: 13.8},
    2: {depth: 12, eaves: 14.6, ridge: 16.8},
    1: {depth: 10, eaves: 9.1, ridge: 11.0},
    0: {depth: 10, eaves: 9.2, ridge: 12.0},
    4: {depth: 99, eaves: 12.7, ridge: 12.7},
  });
  const partyWall = isParty(roofs.party);
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: roofs.surfaces};

  const fW01: Front = {
    tag: 'w01-129',
    a: [3.53, 16.45],
    b: [21.08, -5.00],
    n: norm2(0.775, 0.632),
    ownEdge: true,
    segs: [
      { // H1: door under a sandstone portal, a tall window either side, five storeys
        s: [0, 5.5],
        bands: [[1.0, C.plinth], [99, C.brick]],
        wins: [
          {s: 2.5, w: 0.85, y: [1.15, 4.4], o: DOOR(C.greenDoor, 3.3)},
          {s: 0.75, w: 0.9, y: [1.3, 4.5], o: SASH(2, 3)},
          {s: 4.45, w: 1.1, y: [1.6, 5.2], o: SASH(2, 3)},
          ...cells([0.85, 2.65, 4.4], 1.15, [[6.2, 8.6], [9.4, 11.3], [12.1, 13.9], [14.6, 15.9]], SASH(2, 2)),
        ],
      },
      { // H2: basement light, window and door; three bays storeys; attic light
        s: [5.5, 9.5],
        bands: [[0.5, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 6.5, w: 1.25, y: [0.65, 1.8], o: SASH(2, 1)},
          {s: 6.5, w: 1.3, y: [2.1, 4.1], o: SASH(2, 2)},
          {s: 8.4, w: 1.05, y: [0.65, 4.2], o: DOOR(C.dark, 3.2)},
          ...cells([6.5, 8.35], 1.3, [[5.0, 6.6], [7.1, 8.8]], SASH(2, 2)),
          {s: 7.4, w: 1.05, y: [9.6, 10.9], o: SASH(2, 1)},
        ],
      },
      { // H3: the Bulldog's dark bar front, three bays on three storeys, the neck light in the wall up to the scroll blocks
        s: [9.5, 15.1],
        bands: [[5.0, C.charcoal], [99, C.brick]],
        wins: [
          {s: 10.4, w: 1.1, y: [0.2, 3.3], o: DOOR(C.dark, 2.4)},
          retailBay(12.9, 3.0, [0.9, 4.4]), // the Bulldog's bar window: an open retail bay, raised 0.9 m (2D sweep n, 2026-12-18)
          ...cells([10.65, 12.3, 14.0], 1.2, [[5.3, 7.5], [8.2, 9.95], [10.65, 12.3]], SASH(2, 2)),
          {s: 12.3, w: 1.1, y: [13.2, 14.4], o: SASH(2, 2)},
        ],
      },
      { // H4: white timber ground floor, three first-floor bays, the bell gable's lower light in the wall
        s: [15.1, 20.5],
        bands: [[4.25, C.stone], [99, C.brick]],
        wins: [
          {s: 15.4, w: 0.55, y: [2.65, 3.6], o: SASH(1, 1)},
          {s: 16.4, w: 0.8, y: [0.3, 3.6], o: DOOR(C.dark, 2.7)},
          retailBay(18.65, 2.1, [0.8, 3.6]), // the coffeeshop's window: an open retail bay (live retail, 2D sweep 2026-12-18)
          ...cells([16.0, 17.7, 19.3], 1.25, [[4.45, 6.7]], SASH(2, 2)),
          {s: 17.7, w: 1.25, y: [7.35, 8.9], o: SASH(2, 2)},
        ],
      },
      { // H5: white pilaster shopfront, three bays on two storeys
        s: [20.5, 27.72],
        bands: [[4.4, C.stone], [99, C.brick]],
        wins: [
          {s: 21.35, w: 0.75, y: [0.4, 3.9], o: DOOR(C.dark, 2.8)},
          {s: 23.05, w: 1.9, y: [1.4, 3.9], o: SHOP(2)},
          {s: 25.15, w: 1.5, y: [1.4, 3.9], o: SHOP(2)},
          {s: 26.8, w: 0.75, y: [0.4, 3.9], o: DOOR(C.dark, 2.8)},
          ...cells([21.9, 24.1, 26.35], 1.45, [[4.4, 6.65], [7.35, 9.0]], SASH(2, 2)),
        ],
      },
    ],
    extra: (tools, F) => {
      // H1: sandstone portal (pilasters and lintel), neck gable with white claws
      for (const s of [1.75, 3.25]) slab(tools, F.f, s, 1.0, 0.4, 4.4, 0.15, C.sand, 0);
      slab(tools, F.f, 2.5, 5.2, 2.0, 0.5, 0.22, C.sand, 0);
      longBand(tools, F, 0, 5.5, 0.9, 1.05, 0.5, C.plinth);
      neckGable(tools, F.f, {x0: 0.05, x1: 5.45, axis: 2.65, neckHalf: 1.55, shoulderY: 16.4, clawTopY: 17.3, corniceY: 18.3, corniceH: 0.3,
        corniceHalf: 1.75, apexY: 19.3, thick: 0.4}, {wall: C.brick, trim: C.stone});
      // H2: the hoist cap over the eaves, white cornice board
      longBand(tools, F, 5.5, 9.5, 11.85, 12.0, 0.12, C.stone);
      slab(tools, F.f, 7.4, 12.0, 0.9, 0.25, 0.35, C.charcoal, -0.3);
      poly(tools, F.f, 7.4, 12.25, [[-0.45, 0], [0.45, 0], [0.32, 0.22], [0, 0.32], [-0.32, 0.22]], 0.35, C.charcoal, -0.3);
      // H3: white scroll blocks at the shoulders, neck to a white cornice and crest
      for (const [s0, s1] of [[9.55, 11.1], [13.5, 15.05]]) slab(tools, F.f, (s0 + s1) / 2, 13.2, s1 - s0, 1.4, 0.2, C.stone, 0);
      neckGable(tools, F.f, {x0: 11.2, x1: 13.4, axis: 12.3, neckHalf: 1.05, shoulderY: 14.6, clawTopY: 14.7, corniceY: 15.9, corniceH: 0.45,
        corniceHalf: 1.5, apexY: 17.6, crown: 'segment', thick: 0.4, footScroll: false}, {wall: C.brick, trim: C.stone});
      // H4: bell cap with a small light; H5: wide bell gable with its light
      neckGable(tools, F.f, {x0: 15.6, x1: 20.0, axis: 17.8, neckHalf: 1.15, shoulderY: 9.1, clawTopY: 9.5, corniceY: 10.6, corniceH: 0.2,
        corniceHalf: 1.3, apexY: 11.3, crown: 'segment', thick: 0.4, footScroll: false}, {wall: C.brick, trim: C.stone});
      neckLight(tools, F, 17.75, 0.6, 9.3, 9.95, 0);
      neckGable(tools, F.f, {x0: 20.8, x1: 27.4, axis: 24.15, neckHalf: 1.4, shoulderY: 9.2, clawTopY: 10.4, corniceY: 12.4, corniceH: 0.25,
        corniceHalf: 1.6, apexY: 13.5, crown: 'segment', thick: 0.4, footScroll: false}, {wall: C.brick, trim: C.stone});
      neckLight(tools, F, 24.2, 1.1, 9.8, 11.1, 0);
      // white fascias over the H4 / H5 ground floors
      longBand(tools, F, 15.1, 27.72, 3.95, 4.4, 0.12, C.stone);
    },
  };

  // the row's end walls against #90 (SW) and #162 (NE), within the front houses' depth: party walls, plain
  const along: P2 = norm2(21.08 - 3.53, -5.00 - 16.45);
  const depthOf = (w: {cx: number; cz: number}) => -((w.cx - 3.53) * 0.775 + (w.cz - 16.45) * 0.632) / Math.hypot(0.775, 0.632);
  const isEnd = (w: {n: P2; cx: number; cz: number}) => Math.abs(w.n[0] * along[0] + w.n[1] * along[1]) > 0.9 && depthOf(w) < 21.5;
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    partyWall(w) || isEnd(w) || w.len < 3.6 || w.yt - w.yb < 3.4;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows = ([[3.65, 6.0], [6.65, 8.75], [9.5, 11.4]] as [number, number][]).filter(y => y[1] < w.yt - 0.6);
    return {bands: [[99, C.brick]], rows: rows.map(y => ({y, pitch: 2.7, w: 1.02, o: {...SASH(2), depth: 0.10}}))};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fW01],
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
