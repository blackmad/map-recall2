import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {houseShells, isParty, scaleRows} from './canal-ensemble-kit';
import source from './herengracht-491-505-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Herengracht 491-505, Golden Bend quartet (Rijksmonument 1663, BAG 0363100012168481 + 3 pands).
 *
 * Re-review 2026-12-09 (lane rereview-ens-a-20261209): every opening of the canal front is laid out from the rectified
 * Gemeente Amsterdam panoramas (CC BY 4.0) recording_2025-06-16_06-42-40_00469 (2025) and b_20241203_0939_Track01_Sphere_00149
 * (2024, #501-505 before its scaffolding), read on a metre grid. Rows are read in crop metres and scaled per house onto the
 * 3DBAG eaves (`scaleRows`), since the crop's projecting cornices overshoot upward.
 *  - #491 (s 0..14.70): dark brown brick, three bays (s 1.9, 6.1, 11.4), grey stone basement and stoop to a raised door
 *    under a sculpted stone portal that runs on round the window above, white bracketed cornice;
 *  - #495-497 (s 14.70..22.79): white plastered, three bays (16.0, 18.5, 20.8) of 12/16-light sashes, four storeys over a
 *    grey stone basement with a door and two windows, a sandstone forecourt parapet;
 *  - #499 (s 22.79..29.52): grey sandstone ashlar, two bays, four storeys, cartouches over every window, rusticated base
 *    with a door and two windows;
 *  - #501-505 (s 29.52..36.94): red-brown brick, three bays, four storeys over a stone basement (2024 photo).
 * Not seen from any street: the west wall (w03-283, behind #489) and the long east wall (party with #507) stay plain brick;
 * the garden walls keep a plain inferred grid. Roofs (second pass, after the integrator's gallery-card review): 3DBAG's roof
 * shards and the first pass's mansards over its rear walls read as a heap from above. Each house is now redrawn whole from its
 * BAG footprint (`houseShells`): a front house under its own saddle, ridge parallel to the canal, from its cornice line, and
 * the back house behind it flat; the houses step at the party walls. #495-497's forecourt parapet (a loose plank on the
 * pavement in the street frame) is no longer drawn.
 */
const C = {
  brick: 'brick',
  red: 'red',
  stone: 'stone',
  ashlar: 'concrete',
  frame: 'frame',
  dark: 'dark',
  oak: 'bronze',
  sand: 'gold',
  rail: 'pink',
  roof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

/** Sash: white frame, `cols` lights across, `rows` down, stone sill. */
const SASH = (cols: number, rows: number, sill: Col | false = C.stone): OpenOpts => ({depth: 0.18, edge: 0.08, bar: 0.045, frame: C.frame, cols, rows, ...slimSash(cols, rows), sill});
const DOOR = (back: Col, transom?: number): OpenOpts => ({depth: 0.26, edge: 0.08, bar: 0.06, frame: C.frame, back, ...(transom ? {bars: [transom]} : {})});
const BASE = (back: Col = 'glass'): OpenOpts => ({depth: 0.2, edge: 0.06, bar: 0.04, frame: C.frame, cols: 2, rows: 2, back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: (row: number) => OpenOpts): Win[] =>
  ys.flatMap((y, r) => cols.map(s => ({s, w, y, o: o(r)})));

// rows in crop metres (a 46.8 px/m grid), scaled onto each house's 3DBAG eaves
const R491 = scaleRows([[3.25, 7.40], [9.10, 12.20], [13.70, 16.10]], 0.98);
const R495 = scaleRows([[3.45, 7.85], [9.30, 11.90], [12.90, 15.00], [16.10, 18.10]], 0.975);
const R499 = scaleRows([[4.40, 8.30], [10.10, 13.40], [14.80, 17.40], [18.60, 21.00]], 0.906);
const R501: [number, number][] = [[2.90, 6.30], [7.50, 10.60], [11.50, 14.90], [15.30, 18.00]];

/** A white console cornice: frieze band, consoles every `pitch` m, projecting lid. */
function cornice(b: BuildingTools, F: FR, t0: number, t1: number, y: number, h: number, lid: number, pitch = 0.9) {
  longBand(b, F, t0, t1, y, y + h * 0.6, 0.12, C.stone);
  for (let t = t0 + pitch / 2; t < t1 - 0.2; t += pitch) slab(b, F.f, t, y + h * 0.15, 0.16, h * 0.7, lid * 0.8, C.stone, 0.12);
  longBand(b, F, t0 - 0.05, t1 + 0.05, y + h * 0.85, y + h, lid, C.stone);
}

export function buildHerengracht491505(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const snapped = snapAcrossPands(split.flat() as never, pandOf) as unknown as Surface[];
  // each house redrawn whole from its BAG footprint: a 15 m front house under a saddle roof with its ridge parallel to the canal
  // at its front eaves (the cornice line: 491 16.7, 495-497 18.5, 499 20.2, 501-505 19.7), the back house behind it flat
  const roofs = houseShells(snapped, pandOf, raw0.nativeRings, {a: [-25.26, 11.10], n: norm2(-0.2229, 0.9748)}, {
    0: {depth: 15, eaves: 16.7, ridge: 21.0},
    1: {depth: 15, eaves: 18.5, ridge: 22.6},
    2: {depth: 15, eaves: 20.2, ridge: 24.0},
    3: {depth: 13, eaves: 19.7, ridge: 22.0, run: 2.5},
  });
  const partyWall = isParty(roofs.party);
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: weldTJunctions(roofs.surfaces as never) as never};

  const fW01: Front = {
    tag: 'w01-193',
    a: [-25.26, 11.10],
    b: [10.75, 19.33],
    n: norm2(-0.2229, 0.9748),
    ownEdge: true,
    segs: [
      {
        s: [0, 14.70],
        bands: [[2.60, C.ashlar], [99, C.brick]],
        wins: [
          {s: 1.9, w: 1.10, y: [0.10, 2.10], o: BASE(C.dark)},
          {s: 11.5, w: 1.50, y: [0.80, 2.25], o: BASE(C.dark)},
          {s: 6.4, w: 1.55, y: [2.66, 5.70], o: DOOR(C.oak, 2.21)},
          ...cells([1.9, 11.4], 1.55, [R491[0]], () => SASH(2, 4)),
          ...cells([1.9, 6.1, 11.4], 1.50, R491.slice(1), r => SASH(2, r === 0 ? 3 : 2)),
        ],
      },
      {
        s: [14.70, 22.79],
        bands: [[3.25, C.ashlar], [99, C.stone]],
        wins: [
          {s: 16.0, w: 1.00, y: [0.10, 2.35], o: DOOR(C.dark)},
          ...cells([18.5, 20.8], 1.30, [[0.80, 2.45]], () => BASE()),
          ...cells([16.0, 18.5, 20.8], 1.55, R495, r => SASH(3, r === 0 ? 5 : 3, false)),
        ],
      },
      {
        s: [22.79, 29.52],
        bands: [[3.45, C.ashlar], [99, C.ashlar]],
        wins: [
          {s: 23.9, w: 1.25, y: [0.10, 2.65], o: DOOR(C.dark, 2.0)},
          ...cells([26.1, 28.4], 1.25, [[0.90, 2.55]], () => BASE()),
          ...cells([24.4, 27.9], 1.50, R499, r => SASH(2, r === 0 ? 3 : 2, C.ashlar)),
        ],
      },
      {
        s: [29.52, 36.94],
        bands: [[2.60, C.ashlar], [99, C.red]],
        wins: [
          ...cells([31.2, 33.6], 1.20, [[0.80, 2.05]], () => BASE()),
          {s: 36.0, w: 1.05, y: [0.10, 2.30], o: DOOR(C.dark)},
          ...cells([31.2, 33.6, 36.0], 1.45, R501, r => SASH(2, r === 0 ? 3 : 2)),
        ],
      },
    ],
    extra: (tools, F) => {
      // cornices: #491's deep white console cornice, #495-497's plastered one, #499's stone one, #501-505's white one
      cornice(tools, F, 0, 14.70, 15.95, 0.80, 0.75);
      cornice(tools, F, 14.70, 22.79, 17.80, 0.70, 0.55);
      longBand(tools, F, 22.79, 29.52, 19.45, 20.20, 0.35, C.ashlar);
      cornice(tools, F, 29.52, 36.94, 18.85, 0.85, 0.55);
      // storey ledges: #495-497 sill courses, #499 rusticated base head
      for (const y of [R495[1][0] - 0.12, R495[2][0] - 0.12, R495[3][0] - 0.12]) longBand(tools, F, 14.78, 22.71, y, y + 0.1, 0.06, C.stone);
      longBand(tools, F, 22.79, 29.52, 3.30, 3.55, 0.12, C.ashlar);
      // #499 cartouches over the windows
      for (const s of [24.4, 27.9]) for (const y of R499) slab(tools, F.f, s, y[1] + 0.12, 0.55, 0.42, 0.12, C.ashlar, 0);
      // #491 portal: stone pilasters and entablature round the door, the sculpted surround on round the window above
      for (const s of [4.75, 8.05]) slab(tools, F.f, s, 2.60, 0.70, 5.55, 0.28, C.ashlar, 0);
      slab(tools, F.f, 6.4, 8.10, 4.40, 0.55, 0.45, C.ashlar, 0);
      for (const s of [5.05, 7.15]) slab(tools, F.f, s, 8.65, 0.35, R491[1][1] - 8.45, 0.18, C.ashlar, 0);
      slab(tools, F.f, 6.1, R491[1][1] + 0.15, 2.45, 0.85, 0.22, C.ashlar, 0);
      // #491 stoop: a landing at the door sill and a flight down to the east, black railings
      slab(tools, F.f, 6.2, 0, 5.2, 2.55, 1.7, C.ashlar, 0);
      for (let k = 0; k < 5; k++) slab(tools, F.f, 8.98 + k * 0.36, 0, 0.36, 2.55 * (5 - k) / 6, 1.5, C.ashlar, 0);
      slab(tools, F.f, 6.2, 2.55, 5.2, 0.05, 0.05, C.rail, 1.65);
      slab(tools, F.f, 6.2, 3.45, 5.2, 0.05, 0.05, C.rail, 1.65);
      for (const s of [3.7, 8.7, 10.7]) slab(tools, F.f, s, s > 10 ? 0.4 : 2.55, 0.08, s > 10 ? 1.4 : 0.95, 0.08, C.rail, 1.6);
      // #495-497's sandstone forecourt parapet is not drawn: standing 1.35 m out it read as a loose plank on the pavement
    },
  };

  const facing = (w: {n: P2}, n: P2) => w.n[0] * n[0] + w.n[1] * n[1] > 0.9;
  // party and side walls no street sees: east (#507) and west (#489) of the row
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    partyWall(w) || w.len < 3.6 || w.yt - w.yb < 3.4 || facing(w, norm2(0.9742, 0.2257)) || facing(w, norm2(-0.9742, -0.2257));

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows = scaleRows([[3.5, 6.2], [7.4, 9.9], [10.8, 13.0], [14.0, 16.0]], 1).filter(y => y[1] < w.yt - 0.6);
    return {bands: [[99, C.brick]], rows: rows.map(y => ({y, pitch: 2.8, w: 1.15, o: SASH(2, 2, false)}))};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fW01],
    wall: C.brick,
    roof: C.roof,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    zoned: zoneForWall,
    plain: isPlain,
  });
}
