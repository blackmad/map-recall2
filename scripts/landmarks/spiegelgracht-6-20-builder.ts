import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, roofSlope, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {cantedBayOn} from './canted-bay-kit';
import {neckGable} from './neck-gable';
import source from './spiegelgracht-6-20-footprints.json';

/**
 * Spiegelgracht 6-20 canal ensemble (7 contiguous panden anchored at Rijksmonument 5507 / BAG 0363100012170880).
 *
 * Re-review 2026-12-09 (lane rereview-ens-a-20261209): the canal front laid out from the rectified Gemeente Amsterdam
 * panoramas (CC BY 4.0) b_20241203_1333_Track19_Sphere_00192 / _00194 / _00197 (December 2024, leaf-off; the July 2025 crops
 * are behind the canal trees), read on a metre grid. s runs along the front from its SW end; y from the pavement. Seven houses
 * on their BAG lots:
 *  - pand 6 (s 0..4.1) and pand 5 (4.1..7.4): brown brick over white timber shopfronts, three and two bays on three storeys,
 *    one white crowning cornice at 11.5..12.3 with a small brick hoist cap over each house;
 *  - pand 3 (7.5..15.5, Dols & Co): brown brick, three wide bays on four storeys, a deep white cornice to 15.3, the dark
 *    lettered fascia over a white ground floor (two shop windows and the door);
 *  - pand 1 (15.5..20.1, Art-Elier 12): brown brick, three bays (the middle one wide) on four storeys, white cornice to 15.0,
 *    a white pilaster shopfront with transom lights;
 *  - pand 0 (20.1..26.6): the tallest, brown brick, three bays on four storeys over a white shopfront, white cornice at 16 m
 *    and a bell gable with a three-light window to 18.6 m;
 *  - pand 2 (26.6..32.8, Tribal Design): near-black, flat-topped, a dentil cornice at 15 m, a three-sided bay over the first
 *    and second floors with a balcony on its top, a wide window above, the dark shopfront and fascia below;
 *  - pand 4 (32.9..37.1, the corner house): near-black brick over a white stucco ground floor with two red doors, two windows
 *    on the first floor, a three-light window on the second, a bell gable with a red-shuttered light to 12.1 m.
 * The first pass's stepped gable with stone bars over pand 0, the dark panels and bars standing for the bay, and the rule-placed
 * shopfront grid on the courtyard wall (w05) are gone; its fronts were one house off from #26.6 on. The short side crops
 * (w04, w05, w06) show other buildings or a contractor's hoarding (Bouwcon, temporary): the row's end walls and the walls behind
 * it stand against neighbours or courtyards, so the end walls are plain and the rear walls take an inferred grid.
 * Roofs: each house redrawn whole from its BAG footprint (`houseShells`): a saddle behind each cornice, flat decks on pand 1
 * and the black house, pantiles; rear wings flat. Not drawn: the shop lettering, the bay's balcony railing (a solid parapet).
 */
const C = {
  brick: 'brick',
  dark4: 'red',
  charcoal: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  redDoor: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 2): OpenOpts => ({depth: 0.17, edge: 0.08, bar: 0.05, frame: C.frame, cols, rows});
const DOOR = (back: Col = C.dark, transom = 2.3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [transom], back});
const SHOP = (cols = 2, transom = 2.3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [transom]});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => cols.map(s => ({s, w, y, o})));

/** A gable light on a neck solid (it stands before the wall plane): frame bars round a dark pane, `mull` mullions. */
function neckLight(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, out: number, mull = 0, pane: Col = C.dark) {
  const e = 0.08;
  slab(b, F.f, s, y0 + e, w - 2 * e, y1 - y0 - 2 * e, 0.06, pane, out);
  for (const t of [s - w / 2 + e / 2, s + w / 2 - e / 2]) slab(b, F.f, t, y0, e, y1 - y0, 0.1, C.frame, out);
  for (const y of [y0, y1 - e]) slab(b, F.f, s, y, w - 2 * e, e, 0.1, C.frame, out);
  for (let k = 1; k <= mull; k++) slab(b, F.f, s - w / 2 + (w * k) / (mull + 1), y0 + e, 0.06, y1 - y0 - 2 * e, 0.1, C.frame, out);
}

/** A small brick hoist cap standing on the cornice: a bell outline with a white rim. */
function hoistCap(b: BuildingTools, F: FR, s: number, y: number, w: number, h: number) {
  const hw = w / 2;
  poly(b, F.f, s, y, [[-hw, 0], [hw, 0], [hw * 0.75, h * 0.45], [hw * 0.35, h * 0.8], [0, h], [-hw * 0.35, h * 0.8], [-hw * 0.75, h * 0.45]], 0.4, C.brick, -0.4);
  slab(b, F.f, s, y + h - 0.02, 0.5, 0.12, 0.45, C.stone, -0.4);
}

export function buildSpiegelgracht620(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const street = {a: [-3.42, 18.27] as P2, n: norm2(0.87, 0.50)};
  // each house whole from its BAG footprint: a saddle behind its cornice (flat decks where the photo shows a flat top)
  const roofs = houseShells(feet, raw0.surfacePand, raw0.nativeRings, street, {
    6: {depth: 7, eaves: 12.3, ridge: 13.6},
    5: {depth: 7, eaves: 12.3, ridge: 14.4},
    3: {depth: 12, eaves: 15.3, ridge: 16.6, rear: 12.0},
    1: {depth: 99, eaves: 15.0, ridge: 15.0},
    0: {depth: 11, eaves: 16.2, ridge: 18.4, rear: 15.0},
    2: {depth: 99, eaves: 15.0, ridge: 15.0},
    4: {depth: 8, eaves: 9.6, ridge: 11.6, rear: 7.5},
  });
  const partyWall = isParty(roofs.party);
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: roofs.surfaces};

  const fCanal: Front = {
    tag: 'w01-120',
    a: [-3.42, 18.27],
    b: [15.10, -13.99],
    n: norm2(0.87, 0.50),
    ownEdge: true,
    segs: [
      { // pand 6: white timber shopfront (door, two windows), three bays on three storeys
        s: [0, 4.1],
        bands: [[4.5, C.stone], [99, C.brick]],
        wins: [
          {s: 1.0, w: 0.85, y: [0.25, 3.5], o: DOOR(C.dark, 2.6)},
          {s: 2.15, w: 0.8, y: [0.7, 3.6], o: SHOP(1, 2.1)},
          {s: 3.3, w: 0.85, y: [0.7, 3.6], o: SHOP(1, 2.1)},
          ...cells([0.95, 2.1, 3.35], 0.9, [[4.7, 6.5], [7.0, 8.9], [9.4, 10.9]], SASH(2, 2)),
        ],
      },
      { // pand 5: white timber shopfront, two bays on three storeys
        s: [4.1, 7.4],
        bands: [[4.5, C.stone], [99, C.brick]],
        wins: [
          {s: 5.15, w: 1.3, y: [0.6, 3.7], o: SHOP(2, 2.3)},
          {s: 6.6, w: 0.85, y: [0.25, 3.5], o: DOOR(C.dark, 2.6)},
          ...cells([5.1, 6.5], 1.1, [[4.7, 6.5], [7.0, 8.9], [9.4, 10.9]], SASH(2, 2)),
        ],
      },
      { // pand 3, Dols & Co: white ground floor under a dark fascia, three wide bays on four storeys
        s: [7.5, 15.5],
        bands: [[3.0, C.stone], [3.6, C.charcoal], [99, C.brick]],
        wins: [
          {s: 9.35, w: 1.65, y: [0.3, 2.7], o: SHOP(2, 1.9)},
          {s: 11.45, w: 1.0, y: [0.3, 2.7], o: DOOR(C.dark, 2.0)},
          {s: 13.65, w: 1.85, y: [0.3, 2.7], o: SHOP(2, 1.9)},
          ...cells([9.0, 11.3, 13.6], 1.35, [[4.0, 5.9], [6.8, 8.8], [9.8, 11.7]], SASH(2, 2)),
          ...cells([9.0, 11.3, 13.6], 1.35, [[12.6, 13.9]], SASH(2, 1)),
        ],
      },
      { // pand 1, Art-Elier 12: white pilaster shopfront with transom lights, bays 0.75 / 1.3 / 0.8 on four storeys
        s: [15.5, 20.1],
        bands: [[4.9, C.stone], [99, C.brick]],
        wins: [
          {s: 16.3, w: 0.95, y: [0.3, 4.3], o: SHOP(1, 3.1)},
          {s: 17.8, w: 1.55, y: [0.3, 4.3], o: SHOP(2, 3.1)},
          {s: 19.2, w: 0.8, y: [0.3, 4.3], o: DOOR(C.dark, 3.1)},
          ...cells([16.15, 19.1], 0.78, [[5.3, 7.2], [8.0, 9.6], [10.4, 12.0], [12.7, 14.2]], SASH(1, 2)),
          ...cells([17.65], 1.3, [[5.3, 7.2], [8.0, 9.6], [10.4, 12.0], [12.7, 14.2]], SASH(2, 2)),
        ],
      },
      { // pand 0: white shopfront under a white fascia, three bays on four storeys
        s: [20.1, 26.6],
        bands: [[4.1, C.stone], [99, C.brick]],
        wins: [
          {s: 21.4, w: 1.45, y: [0.3, 3.3], o: SHOP(2, 2.5)},
          {s: 23.35, w: 1.0, y: [0.2, 3.3], o: DOOR(C.dark, 2.5)},
          {s: 25.15, w: 1.6, y: [0.3, 3.3], o: SHOP(2, 2.5)},
          ...cells([21.35, 23.4, 25.4], 1.4, [[4.4, 6.4], [7.3, 9.5], [10.3, 12.5], [13.3, 14.9]], SASH(2, 2)),
        ],
      },
      { // pand 2, Tribal Design: near-black; the door and two shop windows; the bay (in extra) covers the middle storeys
        s: [26.6, 32.8],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 27.55, w: 0.95, y: [0.2, 2.7], o: DOOR(C.dark, 2.1)},
          {s: 29.8, w: 2.3, y: [0.5, 2.9], o: SHOP(3, 2.0)},
          {s: 31.7, w: 1.05, y: [0.5, 2.9], o: SHOP(1, 2.0)},
          {s: 29.75, w: 3.0, y: [12.2, 13.5], o: SASH(4, 1)},
        ],
      },
      { // pand 4, the corner house: white stucco ground floor with two red doors, near-black brick above
        s: [32.9, 37.1],
        bands: [[4.5, C.stone], [99, C.dark4]],
        wins: [
          {s: 33.9, w: 1.45, y: [1.5, 4.1], o: SASH(3, 2)},
          {s: 35.6, w: 0.7, y: [0.3, 3.1], o: {...DOOR(C.redDoor, 2.9), bars: []}},
          {s: 36.6, w: 0.65, y: [0.3, 3.1], o: {...DOOR(C.redDoor, 2.9), bars: []}},
          ...cells([35.6, 36.6], 0.6, [[3.35, 4.1]], SASH(1, 1)),
          {s: 33.7, w: 0.95, y: [5.5, 7.0], o: SASH(2, 2)},
          {s: 35.9, w: 1.05, y: [5.5, 7.0], o: SASH(2, 2)},
          {s: 35.0, w: 3.1, y: [8.0, 9.1], o: SASH(3, 1)},
        ],
      },
    ],
    extra: (tools, F) => {
      // panden 6 and 5: one white crowning cornice, a hoist cap over each house, white fascias over the shopfronts
      longBand(tools, F, 0, 7.4, 11.5, 12.3, 0.3, C.stone);
      longBand(tools, F, 0, 7.4, 4.2, 4.5, 0.12, C.stone);
      hoistCap(tools, F, 2.1, 12.3, 1.4, 1.2);
      hoistCap(tools, F, 5.6, 12.3, 1.4, 1.2);
      // pand 3: deep white cornice; pand 1: white cornice and the shopfront's white entablature
      longBand(tools, F, 7.5, 15.5, 14.3, 15.3, 0.35, C.stone);
      longBand(tools, F, 15.5, 20.1, 14.4, 15.0, 0.3, C.stone);
      longBand(tools, F, 15.5, 20.1, 4.5, 4.9, 0.15, C.stone);
      // pand 0: white fascia over the shop, white cornice, bell gable with a three-light window
      longBand(tools, F, 20.1, 26.6, 3.6, 4.1, 0.12, C.stone);
      longBand(tools, F, 20.1, 26.6, 15.6, 16.2, 0.3, C.stone);
      neckGable(tools, F.f, {x0: 20.5, x1: 26.2, axis: 23.35, neckHalf: 1.65, shoulderY: 16.2, clawTopY: 16.9, corniceY: 17.9, corniceH: 0.2,
        corniceHalf: 1.85, apexY: 18.6, crown: 'segment', thick: 0.4, footScroll: false}, {wall: C.brick, trim: C.stone});
      neckLight(tools, F, 23.35, 2.1, 16.45, 17.6, 0, 2);
      // pand 2: white shopfront cornice and dark fascia, the three-sided bay, its balcony parapet, a dentil cornice
      longBand(tools, F, 26.6, 32.8, 2.95, 3.1, 0.12, C.stone);
      slab(tools, F.f, 29.6, 3.1, 2.6, 0.45, 0.14, C.dark, 0);
      cantedBayOn(tools, F.f, {
        plan: {t: 29.75, base: 5.2, front: 2.5, out: 0.6},
        body: [4.0, 11.6],
        windows: [{y0: 4.3, y1: 6.8, cols: 2, rows: 2, rowWeights: [3, 1], sideCols: 1, out: 0.02}, {y0: 8.1, y1: 10.5, cols: 2, rows: 1, sideCols: 1, out: 0.02}],
        bands: [{y: 3.95, h: 0.15, d: 0.05}, {y: 6.9, h: 0.12, d: 0.05}, {y: 7.85, h: 0.12, d: 0.05}, {y: 10.7, h: 0.15, d: 0.05}, {y: 11.6, h: 0.12, d: 0.07}],
        colours: {wall: C.charcoal, trim: C.stone, glass: 'glass', frame: C.frame},
      });
      longBand(tools, F, 26.6, 32.8, 14.75, 15.0, 0.3, C.stone);
      for (let k = 0; k < 15; k++) slab(tools, F.f, 26.9 + k * 0.4, 14.45, 0.16, 0.25, 0.18, C.stone, 0);
      // pand 4: white cornice over the ground floor, bell gable with the red-shuttered light
      longBand(tools, F, 32.9, 37.1, 4.4, 4.6, 0.12, C.stone);
      neckGable(tools, F.f, {x0: 33.0, x1: 37.0, axis: 35.0, neckHalf: 1.2, shoulderY: 9.6, clawTopY: 10.6, corniceY: 11.6, corniceH: 0.15,
        corniceHalf: 1.35, apexY: 12.1, crown: 'segment', thick: 0.4, footScroll: false}, {wall: C.dark4, trim: C.stone});
      neckLight(tools, F, 35.2, 0.8, 9.8, 10.6, 0, 0, C.redDoor);
    },
  };

  // the row's end walls (against #22 at the SW, the Prinsengracht houses at the NE) and walls against the next house: plain
  const along: P2 = norm2(15.10 + 3.42, -13.99 - 18.27);
  const isEnd = (w: {n: P2}) => Math.abs(w.n[0] * along[0] + w.n[1] * along[1]) > 0.9;
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    partyWall(w) || isEnd(w) || w.len < 3.4 || w.yt - w.yb < 3.4;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows = ([[3.9, 6.0], [6.8, 8.8], [9.7, 11.6], [12.5, 13.9]] as [number, number][]).filter(y => y[1] < w.yt - 0.6);
    return {bands: [[99, C.brick]], rows: rows.map(y => ({y, pitch: 2.5, w: 1.05, o: {...SASH(2), depth: 0.10}}))};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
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
