import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, flushFront, longBand, roofSlope, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {clipSlab, houseShells, isParty} from './canal-ensemble-kit';
import {bellGable, corniceRun, gableSeat, scrollNeckGable} from './canal-gables';
import {stoop} from './canal-front-kit';
import source from './keizersgracht-557-565-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Keizersgracht 557-567 canal row (five canal houses on four BAG pands, Rijksmonumenten 2381-2385; anchored at RM 2385,
 * BAG 0363100012176757). BAG addresses per pand, west to east: 3 = #557, 2 = #559, 1 = #561 and #563 (one pand, two
 * houses: split here at the party line the photo shows, the eastern half drawn as house 4), 0 = #565-567.
 *
 * Re-review 2026-12-09 (lane mon-oldlane-ensembles-20261209; the first pass on lane centrum-ensembles-20261208 was rejected:
 * it had three bays on #557, a double stoop at #559/#561 and a bell gable and console frieze one house off). The canal front
 * is laid out from the Gemeente Amsterdam panorama TMX7316010203-001975_pano_0000_000093 (January 2021, leaf-off, taken
 * across the canal 30 m away, CC BY 4.0) rectified onto the whole 33.5 m front at 50 px/m and read on a metre grid (s from
 * #557's west corner, y from the pavement); its eaves (14.5) agree with 3DBAG's. Window kinds and panes, the doors and the
 * stoops were read from the close panorama TMX7316010203-002958_pano_0001_000341/343 (February 2023), whose scale is off
 * at 5 m (it is used for kinds, not measures). The house lines fall within 0.3 m of BAG's. Register texts read first:
 *  - #557 (s 0..3.75, RM 2381, "gevel onder rechte lijst (XIX A), versierde stoep"): two bays; a black door with a traceried
 *    fanlight and a tall small-paned window over a stoop platform; three storeys of sashes; a deep white cornice at 13.3..14.5;
 *  - #559 (3.75..8.42, RM 2382, "halsgevel (XVII B), deuromlijsting en snijraamhek XVIII A"): three bays on four storeys,
 *    the door in the third under a fanlight in a white surround, a neck gable with white claws, its light and a segmental
 *    crown to 16.0;
 *  - #561 (8.42..13.45): three bays (the middle narrower) on five storeys, the ground storey's tall windows with transoms,
 *    the door up the double stoop it shares with #563, a neck gable with white claws to 19.2;
 *  - #563 (13.45..18.67): a pui of three bays (door with lights over it, two transomed windows) under a white console
 *    frieze (puibalk), three bays (narrow, wide, narrow) on two storeys, a wide window in the gable foot, then the tall neck
 *    gable with its light, hoist beam and segmental crown to 19.8;
 *  - #565-567 (18.67..33.53, RM 2385, "vier traveeën ... links aansluitend overbouwde doorgang ... rechte lijsten (XIX),
 *    gevellantaarn"): the overbuilt passage (carriage doors in a white stone surround, one window column with dark shutters
 *    on three storeys) and the four-bay house (door up a stoop under a diamond fanlight, a souterrain, two storeys of tall
 *    sashes), both under one white cornice at 13.5..14.4; three white dormers; the facade lantern beside the door.
 * The east and west sides stand against #569 and #555 (party walls, plain); the back walls face closed gardens no panorama
 * reaches (an inferred sash grid, as the precedents). Roofs: each house redrawn whole from its BAG footprint (`houseShells`):
 * a saddle from the cornice or gable shoulder, the gables standing in front. Not drawn: the gable carving (the gable solids
 * carry the outline), the awning boxes over #557's and #559's windows, the stoop railings, house numbers and lamp brackets.
 * Kit limit: #563's gable shoulder is drawn at 15.55 (the photo's claws start at 14.8) because its wide gable window rises
 * to 15.4 and an opening cannot cross the wall top into a gable solid.
 */
const C = {
  brick: 'brick',
  red: 'red',
  umber: 'pink',
  shutter: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  door: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 3): OpenOpts => ({depth: 0.17, edge: 0.08, bar: 0.05, frame: C.frame, cols, rows, ...slimSash(cols, rows)});
/** a door; `bars` are transom heights over its foot */
const DOOR = (bars: number[] = [], back: Col = C.dark, cols = 1): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars, back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => cols.map(s => ({s, w, y, o})));

/** the canal front line: from #557's west corner to #565's east corner (s runs from A) */
const A: P2 = [-27.5, 1.94], B: P2 = [5.18, 9.44];
const U = norm2(B[0] - A[0], B[1] - A[1]);
/** the party line of #561 and #563 inside BAG pand 1 (photo: 13.45 m along the front) */
const S_563 = 13.45;

/** A light on a gable solid (it stands before the wall plane): frame bars round a dark pane. */
function gableLight(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, out = 0, mull = 0) {
  const e = 0.08;
  slab(b, F.f, s, y0 + e, w - 2 * e, y1 - y0 - 2 * e, 0.06, C.dark, out);
  for (const t of [s - w / 2 + e / 2, s + w / 2 - e / 2]) slab(b, F.f, t, y0, e, y1 - y0, 0.1, C.frame, out);
  for (const y of [y0, y1 - e]) slab(b, F.f, s, y, w - 2 * e, e, 0.1, C.frame, out);
  for (let k = 1; k <= mull; k++) slab(b, F.f, s - w / 2 + (w * k) / (mull + 1), y0 + e, 0.06, y1 - y0 - 2 * e, 0.1, C.frame, out);
}

/** A white box dormer standing back on the roof: front at `out` (behind the wall plane), a tile cap, a light. */
function dormer(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, out: number) {
  slab(b, F.f, s, y0, w, y1 - y0, 1.4, C.stone, out - 1.4);
  slab(b, F.f, s, y1, w + 0.16, 0.12, 1.5, C.tile, out - 1.4);
  gableLight(b, F, s, w - 0.3, y0 + 0.45, y1 - 0.12, out);
}

export function buildKeizersgracht557565(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  // BAG pand 1 holds two houses (#561, #563): its ring cut at their party line, #563 drawn as house 4
  const uOf = (p: [number, number]) => (p[0] - A[0]) * U[0] + (p[1] - A[1]) * U[1];
  const ring1 = raw0.nativeRings[1].map(p => [p[0], p[1]] as [number, number]);
  const rings = [...raw0.nativeRings];
  rings[1] = clipSlab(ring1, uOf, -99, S_563)[0][0];
  rings[4] = clipSlab(ring1, uOf, S_563, 99)[0][0];
  const street = {a: A, n: norm2(-U[1], U[0])};
  // the gables stand on their houses' cut-down fronts, 0.3 m past the party lines; their roofs run back from them
  const on = (s: number): P2 => [A[0] + U[0] * s, A[1] + U[1] * s];
  const seat = (s0: number, s1: number, y: number) => ({across: true, acrossOnFront: true, steps: [gableSeat(on(s0 - 0.3), on(s1 + 0.3), y)]});
  const roofs = houseShells(feet, raw0.surfacePand, rings, street, {
    3: {depth: 99, eaves: 14.5, ridge: 16.3},
    2: {depth: 99, eaves: 12.85, ridge: 15.0, ...seat(3.75, 8.42, 12.6)},
    1: {depth: 99, eaves: 16.0, ridge: 18.0, ...seat(8.42, S_563, 15.55)},
    4: {depth: 99, eaves: 14.1, ridge: 17.4, ...seat(S_563, 18.67, 13.4)},
    0: {depth: 13.8, eaves: 14.5, ridge: 18.2, rear: 3.0},
  });
  const partyWall = isParty(roofs.party);
  // BAG's fronts stand up to 15 cm before or behind each other: laid on one plane, so the front's trim lands on every piece
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: flushFront(roofs.surfaces, {a: A, b: B}, 0, 33.53, 0.2)};

  const fCanal: Front = {
    tag: 'w01-193',
    a: A,
    b: B,
    n: norm2(-U[1], U[0]),
    ownEdge: true, joinSplit: true,
    segs: [
      { // #557: two bays; door with a traceried fanlight and a tall window over the stoop; three storeys of sashes
        s: [0, 3.75],
        // the hardstone plinth with a souterrain window, the cellar door under the stoop (recording_2025-06-16_06-42-40_00387)
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 0.85, w: 0.6, y: [0.05, 0.9], o: DOOR()},
          {s: 2.6, w: 1.2, y: [0.15, 0.85], o: SASH(3, 1)},
          {s: 0.85, w: 0.8, y: [1.0, 3.5], o: DOOR()},
          {s: 0.85, w: 0.8, y: [3.65, 5.9], o: SASH(2, 2)},
          {s: 2.6, w: 1.35, y: [2.3, 5.9], o: SASH(3, 6)},
          ...cells([0.85], 1.05, [[6.5, 8.3], [8.9, 10.8], [11.3, 12.8]], SASH(3, 4)),
          ...cells([2.6], 1.2, [[6.5, 8.3], [8.9, 10.8], [11.3, 12.8]], SASH(3, 4)),
        ],
      },
      { // #559: three bays on four storeys, the door in the third under a fanlight
        s: [3.75, 8.42],
        bands: [[99, C.brick]],
        wins: [
          ...cells([4.72, 6.13], 0.95, [[1.0, 4.2]], SASH(2, 4)),
          {s: 7.59, w: 0.85, y: [0.4, 3.2], o: DOOR()},
          {s: 7.59, w: 0.85, y: [3.35, 4.4], o: SASH(2, 1)},
          ...cells([4.72, 6.13, 7.59], 0.95, [[5.2, 7.4], [8.2, 10.2]], SASH(2, 3)),
          ...cells([4.72, 7.59], 0.95, [[11.05, 12.45]], SASH(2, 2)),
          {s: 6.13, w: 1.0, y: [10.9, 12.45], o: DOOR([], C.stone)},
        ],
      },
      { // #561: three bays (the middle narrower) on five storeys; tall transomed ground windows, the door up the stoop
        s: [8.42, S_563],
        // the hardstone plinth under both houses, the two cellar doors under the shared landing (06-42-40_00385)
        bands: [[1.6, C.plinth], [99, C.umber]],
        wins: [
          {s: 12.4, w: 0.75, y: [0.05, 1.45], o: DOOR()},
          {s: 9.45, w: 1.0, y: [0.4, 1.4], o: SASH(2, 1)},
          {s: 9.45, w: 1.1, y: [2.4, 7.2], o: {...SASH(2, 5), bars: [2.8]}},
          {s: 11.1, w: 0.8, y: [2.4, 7.2], o: {...SASH(2, 5), bars: [2.8]}},
          {s: 12.4, w: 0.85, y: [1.65, 5.8], o: DOOR([3.1])},
          ...cells([9.4, 10.95, 12.5], 1.12, [[8.05, 10.1], [11.0, 12.6]], SASH(2, 3)),
          ...cells([9.4, 10.95, 12.5], 1.12, [[13.8, 15.15]], SASH(2, 2)),
        ],
      },
      { // #563: a pui of three bays under the console frieze; narrow, wide, narrow on two storeys; the gable-foot window
        s: [S_563, 18.67],
        bands: [[1.6, C.plinth], [99, C.umber]],
        wins: [
          {s: 14.12, w: 0.75, y: [0.05, 1.45], o: DOOR()},
          {s: 17.24, w: 1.1, y: [0.3, 1.4], o: SASH(3, 2)},
          {s: 14.12, w: 0.9, y: [1.7, 7.0], o: DOOR([2.95, 3.65])},
          ...cells([15.71, 17.24], 1.15, [[2.4, 7.0]], {...SASH(2, 4), bars: [3.1]}),
          ...cells([14.12, 17.24], 0.75, [[8.1, 10.2], [11.1, 12.75]], SASH(2, 3)),
          ...cells([15.71], 1.25, [[8.1, 10.2], [11.1, 12.75]], SASH(3, 3)),
        ],
      },
      { // #565: the overbuilt passage: carriage doors, one window column with shutters
        s: [18.67, 22.35],
        bands: [[99, C.red]],
        wins: [
          {s: 20.5, w: 2.85, y: [0.05, 3.6], o: DOOR([2.4], C.dark, 2)},
          ...cells([20.5], 1.25, [[4.3, 5.9], [7.3, 9.3], [10.3, 12.0]], SASH(3, 3)),
        ],
      },
      { // #567: four bays; door up the stoop under a diamond fanlight, a souterrain, two storeys of tall sashes
        s: [22.35, 33.53],
        bands: [[99, C.red]],
        wins: [
          {s: 23.55, w: 1.1, y: [1.6, 5.8], o: DOOR([3.0])},
          {s: 23.55, w: 1.0, y: [0.1, 1.3], o: DOOR()},
          ...cells([26.35, 29.15, 31.85], 1.35, [[0.35, 1.55]], SASH(4, 2)),
          ...cells([26.35, 29.15, 31.85], 1.4, [[2.4, 5.6]], SASH(3, 4)),
          ...cells([23.55, 26.35, 29.15, 31.85], 1.4, [[7.0, 10.0]], SASH(3, 4)),
          ...cells([23.55, 26.35, 29.15, 31.85], 1.4, [[10.6, 12.4]], SASH(3, 3)),
        ],
      },
    ],
    extra: (tools, F) => {
      // #557: the low stoop with its flight down east, rails (00387); the deep white cornice
      stoop(tools, F.f, {t0: 0.1, t1: 1.6, top: 1.0, depth: 1.1, flights: [{t: 1.6, dir: 1, n: 3}], stone: C.plinth, rail: C.flatRoof});
      longBand(tools, F, 0, 3.75, 13.3, 14.5, 0.4, C.stone);
      // #559: the white door surround, the neck gable with white claws, its light and segmental crown
      for (const t of [6.98, 8.2]) slab(tools, F.f, t, 0.3, 0.16, 4.3, 0.12, C.stone, 0);
      slab(tools, F.f, 7.59, 4.55, 1.45, 0.3, 0.18, C.stone, 0);
      const dress = (brick: Col) => ({flush: true, brick, stone: C.stone, frame: C.frame});
      const hoist = (s: number, y: number) => drawHoistBeam(tools, F, s, y, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      scrollNeckGable(tools, F.f, {x0: 3.77, x1: 8.4, axis: 6.05, neckHalf: 1.14, shoulderY: 12.85, clawTopY: 14.7, corniceY: 15.3, corniceH: 0.22, corniceHalf: 1.36, apexY: 16.15, crown: 'segment', thick: 0.45},
        {...dress(C.brick), footY: 12.6, scroll: 0.28, wingTop: 0.2, crownHalf: 1.3, tympanum: C.brick, lights: [{s: 6.05, w: 0.9, y: [12.75, 13.6], glass: C.stone}]});
      hoist(6.05, 13.95);
      // #561 and #563: the shared landing before both doors, a flight down each way along the front, rails (00385)
      stoop(tools, F.f, {t0: 11.85, t1: 14.75, top: 1.6, depth: 1.4, flights: [{t: 11.85, dir: -1, n: 5}, {t: 14.75, dir: 1, n: 5}], stone: C.plinth, rail: C.flatRoof});
      // #561: neck gable with white claws, its light
      bellGable(tools, F.f, {x0: 8.44, x1: 13.43, axis: 10.95, neckHalf: 0.94, shoulderY: 16.0, clawTopY: 17.75, corniceY: 18.15, corniceH: 0.2, corniceHalf: 1.22, apexY: 18.9, thick: 0.45},
        {...dress(C.umber), footY: 15.55, band: 0.2, feet: {kind: 'carved', w: 0.95, h: 0.75}, crest: {kind: 'palmette', h: 0.5}, lights: [{s: 10.95, w: 1.15, y: [15.7, 17.05], cols: 2, glass: C.stone}]});
      hoist(10.95, 17.45);
      // #563: the white console frieze over the pui, the tall neck gable, its light and hoist beam
      longBand(tools, F, S_563, 18.67, 7.0, 7.6, 0.3, C.stone);
      for (const t of [13.65, 14.9, 16.48, 18.5]) slab(tools, F.f, t, 6.55, 0.22, 0.45, 0.24, C.stone, 0);
      bellGable(tools, F.f, {x0: 13.47, x1: 18.65, axis: 15.95, neckHalf: 1.16, shoulderY: 14.1, clawTopY: 17.9, corniceY: 18.45, corniceH: 0.24, corniceHalf: 1.46, apexY: 19.8, thick: 0.45},
        {...dress(C.umber), footY: 13.4, band: 0.16, headIn: 0.16, feet: {kind: 'scroll', r: 0.16}, lights: [{s: 15.95, w: 1.35, y: [13.55, 15.1], cols: 3, rows: 3, sill: C.stone}, {s: 15.95, w: 0.85, y: [15.75, 17.1], cols: 2, rows: 2, sill: C.stone}]});
      corniceRun(tools, F.f, 14.78, 17.12, 18.45, 0.24, 0.22, C.stone);
      hoist(15.95, 17.6);
      // #565: the carriage doors' white stone surround, the shutters, the passage dormer
      for (const t of [18.95, 22.05]) slab(tools, F.f, t, 0, 0.25, 3.95, 0.12, C.stone, 0);
      slab(tools, F.f, 20.5, 3.6, 3.35, 0.35, 0.14, C.stone, 0);
      for (const [y0, y1] of [[4.2, 6.0], [7.25, 9.4], [10.25, 12.1]]) for (const t of [19.55, 21.45]) slab(tools, F.f, t, y0, 0.62, y1 - y0, 0.05, C.shutter, 0);
      // #565-567: one white cornice, the stoop, the door's white surround, the facade lantern, the dormers
      longBand(tools, F, 18.67, 33.53, 13.5, 14.45, 0.4, C.stone);
      stoop(tools, F.f, {t0: 22.5, t1: 24.6, top: 1.5, depth: 1.4, flights: [{t: 24.6, dir: 1, n: 5}], stone: C.plinth, rail: C.flatRoof}); // #567: flight down east over the cellar doors (00383)
      for (const t of [22.9, 24.2]) slab(tools, F.f, t, 1.5, 0.16, 4.5, 0.12, C.stone, 0);
      slab(tools, F.f, 27.75, 3.7, 0.35, 0.7, 0.35, C.dark, 0);
      for (const s of [20.5, 26.35, 29.2]) dormer(tools, F, s, 1.15, 14.6, 16.0, -0.8);
    },
  };

  // the back walls on the closed gardens (no panorama): an inferred sash grid; party walls, side walls and slivers plain
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    partyWall(w) || w.len < 3.0 || w.yt - w.yb < 3.4 || Math.abs(w.n[0] * U[0] + w.n[1] * U[1]) > 0.9;
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows = ([[3.0, 5.0], [6.6, 8.4], [9.2, 11.0], [11.8, 13.4]] as [number, number][]).filter(y => y[1] < w.yt - 0.6);
    return {bands: [[99, C.brick]], rows: rows.map(y => ({y, pitch: 2.6, w: 1.05, o: {...SASH(2, 2), depth: 0.10}}))};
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
