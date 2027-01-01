import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, retailBay, roofSlope, type Front, type P2, type Win, type Zone} from './hand-block-kit';
/** An open retail bay from s0 to s1 (live retail, 2D sweep 2026-12-17): one void per shop, the lights (and a shop's own
 *  door between them) gone; fascias, pilasters and house doors stay. */
const bay = (s0: number, s1: number, top: number): Win => retailBay((s0 + s1) / 2, s1 - s0, [0.1, top]);
import {houseShells, isParty} from './canal-ensemble-kit';
import {cantedBayOn} from './canted-bay-kit';
import {bellGable, gableSeat} from './canal-gables';
import {cornerHouse, CORNER_PAND} from './spiegelgracht-6-20-corner';
import source from './spiegelgracht-6-20-footprints.json';

/**
 * Spiegelgracht 6-20 canal ensemble (7 contiguous panden anchored at Rijksmonument 5507 / BAG 0363100012170880).
 *
 * Re-review 2026-12-09 (lane rereview-ens-a-20261209): the canal front laid out from the rectified Gemeente Amsterdam
 * panoramas (CC BY 4.0) b_20241203_1333_Track19_Sphere_00192 / _00194 / _00197 (December 2024, leaf-off; the July 2025 crops
 * are behind the canal trees), read on a metre grid. s runs along the front from its SW end; y from the pavement. Seven houses
 * on their BAG lots:
 *  - pand 6 (s 0..4.1), the corner house, in spiegelgracht-6-20-corner.ts, and pand 5 (4.1..7.4): brown brick over white timber shopfronts, three and two bays on three storeys,
 *    one deep white cornice at 11.0..12.3 with a small brick hoist cap over each house;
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
 * Panden 6, 5 and 3 re-read 2026-12-23 on recording_2025-07-14_05-25-22_00410 and _00411 (window columns up to 0.5 m off, shop storey 4.1 not 4.5).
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

/** A small brick hoist cap standing on the cornice: a bell outline with a white rim. */
function hoistCap(b: BuildingTools, F: FR, s: number, y: number, w: number, h: number) {
  const hw = w / 2;
  poly(b, F.f, s, y, [[-hw, 0], [hw, 0], [hw * 0.75, h * 0.45], [hw * 0.35, h * 0.8], [0, h], [-hw * 0.35, h * 0.8], [-hw * 0.75, h * 0.45]], 0.4, C.brick, -0.4);
  slab(b, F.f, s, y + h - 0.02, 0.5, 0.12, 0.45, C.stone, -0.4);
}

export function buildSpiegelgracht620(_w: number, _d: number, b: BuildingTools) {
  // the corner house at the south end has a second street front: drawn on its own
  const all = source as unknown as Src, keep = all.surfacePand.map(p => p !== CORNER_PAND);
  const raw0: Src = {...all, surfaces: all.surfaces.filter((_, i) => keep[i]), surfacePand: all.surfacePand.filter((_, i) => keep[i])};
  cornerHouse(b);
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const street = {a: [-3.42, 18.27] as P2, n: norm2(0.87, 0.50)};
  // each house whole from its BAG footprint: a saddle behind its cornice (flat decks where the photo shows a flat top)
  const SO: P2 = [-3.42, 18.27], SU = norm2(15.10 + 3.42, -13.99 - 18.27);
  // a gable stands on its house's cut-down front, 0.3 m past the party lines; the roof runs back from it
  const seat = (s0: number, s1: number, y: number) => ({across: true, acrossOnFront: true, steps: [gableSeat([SO[0] + SU[0] * (s0 - 0.3), SO[1] + SU[1] * (s0 - 0.3)], [SO[0] + SU[0] * (s1 + 0.3), SO[1] + SU[1] * (s1 + 0.3)], y)]});
  const roofs = houseShells(feet, raw0.surfacePand, raw0.nativeRings, street, {
    5: {depth: 7, eaves: 12.3, ridge: 14.4},
    3: {depth: 12, eaves: 15.3, ridge: 16.6, rear: 12.0},
    1: {depth: 99, eaves: 15.0, ridge: 15.0},
    0: {depth: 11, eaves: 16.4, ridge: 18.0, rear: 15.0, ...seat(20.1, 26.6, 15.75)},
    2: {depth: 99, eaves: 15.0, ridge: 15.0},
    4: {depth: 8, eaves: 9.55, ridge: 11.3, rear: 7.5, ...seat(32.9, 37.1, 9.2)},
  });
  const partyWall = isParty(roofs.party);
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: roofs.surfaces};

  const fCanal: Front = {
    tag: 'w01-120',
    a: [-3.42, 18.27],
    b: [15.10, -13.99],
    n: norm2(0.87, 0.50),
    ownEdge: true, joinSplit: true,
    segs: [
      { // pand 5: white timber front, the window over a dark panel, the door up its steps; two wide bays on three storeys
        s: [4.1, 7.4],
        bands: [[4.1, C.stone], [99, C.brick]],
        wins: [
          {s: 5.35, w: 1.2, y: [1.95, 3.7], o: SHOP(2, 1.05)},
          {s: 6.7, w: 0.9, y: [1.2, 3.7], o: DOOR(C.dark, 1.95)},
          ...cells([5.1, 6.45], 1.2, [[4.25, 6.05], [6.75, 8.5], [9.25, 10.4]], SASH(2, 2)),
        ],
      },
      { // pand 3, Dols & Co: white ground floor under a dark fascia, three wide bays on four storeys
        s: [7.5, 15.5],
        bands: [[3.0, C.stone], [3.6, C.charcoal], [99, C.brick]],
        wins: [
          bay(8.525, 14.575, 3.55), // up to the dark fascia, where Dols & Co's board hangs: the two windows and the shop door between them
          ...cells([9.45, 11.65, 13.95], 1.25, [[4.0, 5.9], [6.9, 8.8], [9.85, 11.75]], SASH(2, 2)),
          ...cells([9.45, 11.65, 13.95], 1.25, [[12.8, 14.0]], SASH(2, 1)),
        ],
      },
      { // pand 1, Art-Elier 12: white pilaster shopfront with transom lights, bays 0.75 / 1.3 / 0.8 on four storeys
        s: [15.5, 20.1],
        bands: [[4.9, C.stone], [99, C.brick]],
        wins: [
          bay(15.825, 18.575, 4.3),
          {s: 19.2, w: 0.8, y: [0.3, 4.3], o: DOOR(C.dark, 3.1)},
          ...cells([16.15, 19.1], 0.78, [[5.3, 7.2], [8.0, 9.6], [10.4, 12.0], [12.7, 14.2]], SASH(1, 2)),
          ...cells([17.65], 1.3, [[5.3, 7.2], [8.0, 9.6], [10.4, 12.0], [12.7, 14.2]], SASH(2, 2)),
        ],
      },
      { // pand 0: white shopfront under a white fascia, three bays on four storeys
        s: [20.1, 26.6],
        bands: [[4.1, C.stone], [99, C.brick]],
        wins: [
          bay(20.675, 25.95, 3.3), // the two windows and the shop door between them
          ...cells([21.35, 23.4, 25.4], 1.4, [[4.4, 6.4], [7.3, 9.5], [10.3, 12.5], [13.3, 14.9]], SASH(2, 2)),
        ],
      },
      { // pand 2, Tribal Design: near-black; the door and two shop windows; the bay (in extra) covers the middle storeys
        s: [26.6, 32.8],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 27.55, w: 0.95, y: [0.2, 2.7], o: DOOR(C.dark, 2.1)},
          bay(28.65, 32.225, 2.9),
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
      longBand(tools, F, 0, 7.4, 11.0, 11.8, 0.12, C.stone);
      longBand(tools, F, 0, 7.4, 11.8, 12.3, 0.38, C.stone);
      longBand(tools, F, 0, 7.4, 3.88, 4.1, 0.14, C.stone);
      slab(tools, F.f, 5.35, 1.0, 1.2, 0.8, 0.2, C.dark, -0.15);
      for (const [h, d] of [[1.15, 0.8], [0.8, 1.1], [0.42, 1.4]]) slab(tools, F.f, 6.7, 0, 1.15, h, d, C.plinth, 0);
      hoistCap(tools, F, 2.1, 12.3, 1.4, 1.2);
      hoistCap(tools, F, 5.6, 12.3, 1.4, 1.2);
      // pand 3: deep white cornice; pand 1: white cornice and the shopfront's white entablature
      longBand(tools, F, 7.5, 15.5, 14.3, 15.3, 0.35, C.stone);
      longBand(tools, F, 15.5, 20.1, 14.4, 15.0, 0.3, C.stone);
      longBand(tools, F, 15.5, 20.1, 4.5, 4.9, 0.15, C.stone);
      // pand 0: white fascia over the shop, the plastered parapet swelling into a bell, its shuttered light
      longBand(tools, F, 20.1, 26.6, 3.6, 4.1, 0.12, C.stone);
      longBand(tools, F, 20.1, 26.6, 15.5, 15.75, 0.2, C.stone);
      bellGable(tools, F.f, {x0: 20.12, x1: 26.58, axis: 23.4, neckHalf: 1.75, shoulderY: 16.95, clawTopY: 17.75, corniceY: 17.95, corniceH: 0.08, corniceHalf: 1.72, apexY: 18.65, thick: 0.45},
        {flush: true, brick: C.stone, stone: C.stone, frame: C.frame, footY: 15.75, band: 0.18, headIn: 0.18, feet: {kind: 'scroll', r: 0.13}, crest: {kind: 'palmette', h: 0.4}, lights: [{s: 23.4, w: 1.15, y: [16.05, 17.1], cols: 2, rows: 2, sill: C.stone}]});
      for (const t of [22.52, 24.28]) slab(tools, F.f, t, 16.05, 0.56, 1.05, 0.05, C.charcoal, 0);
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
      bellGable(tools, F.f, {x0: 32.92, x1: 37.08, axis: 35.1, neckHalf: 0.84, shoulderY: 9.55, clawTopY: 11.25, corniceY: 11.5, corniceH: 0.14, corniceHalf: 1.0, apexY: 12.05, thick: 0.45},
        {flush: true, brick: C.dark4, stone: C.stone, frame: C.frame, footY: 9.2, band: 0.14, headIn: 0.13, feet: {kind: 'scroll', r: 0.16}, crest: {kind: 'vase', h: 0.4}, lights: [{s: 35.1, w: 0.85, y: [9.35, 10.15], cols: 1, glass: C.redDoor, sill: C.stone}]});
      drawHoistBeam(tools, F, 35.1, 10.85, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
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

  // houseShells splits a front wall at its neighbours' roof corners: an opening across such a split is one window cut on both pieces
  for (const f of [fCanal]) for (const g of f.segs) g.wins = g.wins.map(w => ({...w, across: true}));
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
