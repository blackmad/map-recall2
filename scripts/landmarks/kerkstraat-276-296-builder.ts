import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Frame, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-276-296-footprints.json';
import {C, DOOR, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Kerkstraat 276-296 north street frontage (11 monumental panden, E -> W).
 */
export function buildKerkstraat276296(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const bandAt = (
    tools: BuildingTools,
    frame: Frame,
    s0: number,
    s1: number,
    y0: number,
    y1: number,
    dWall: number,
    out: number,
    col: typeof C[keyof typeof C],
  ) => {
    const a = s0 + 0.08, e = s1 - 0.08;
    const dBack = dWall - 0.35;
    const dFront = Math.max(0.26, dWall + out);
    if (e > a) slab(tools, frame, (a + e) / 2, y0, e - a, y1 - y0, dFront - dBack, col, dBack);
  };

  const trimGable = (
    tools: BuildingTools,
    frame: Frame,
    sc: number,
    yEave: number,
    w: number,
    yPeak: number,
    dWall: number,
    hoist: boolean,
  ) => {
    const bw = 0.42;
    const h = Math.max(0.8, yPeak - yEave - 0.55);
    const dBack = dWall - 0.35;
    const dFront = Math.max(0.26, dWall + 0.26);
    slab(tools, frame, sc - w / 2, yEave, bw, h, dFront - dBack, C.stone, dBack);
    slab(tools, frame, sc + w / 2, yEave, bw, h, dFront - dBack, C.stone, dBack);
    slab(tools, frame, sc, yPeak - 0.42, Math.min(1.50, w * 0.46), 0.46, dFront - dBack, C.stone, dBack);
    if (hoist) slab(tools, frame, sc, yPeak + 0.05, 0.16, 0.16, 1.05, C.walnut, dBack);
  };

  const fNorth: Front = {
    tag: 'w01-13',
    a: [42.76, 1.54],
    b: [-2.06, -8.53],
    n: norm2(0.2192, -0.9757),
    ownEdge: true,
    segs: [
      // #296 brown-brick 3-bay klokgevel (s 0..4.18)
      {
        s: [0, 4.18],
        bands: [[1.00, C.plinth], [99, C.brick]],
        wins: [
          {s: 0.95, w: 1.05, y: [0.45, 2.55], o: SASH(2)},
          {s: 2.75, w: 1.25, y: [0.35, 2.75], o: DOOR(C.dark)},
          ...[0.85, 2.10, 3.35].flatMap(s => [
            {s, w: 0.85, y: [3.45, 5.75] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [6.45, 8.65] as [number, number], o: SASH(2)},
          ]),
          {s: 2.10, w: 2.15, y: [9.25, 10.65], o: SASH(3)},
          {s: 2.10, w: 0.95, y: [11.25, 12.35], o: {...DOOR(C.dark), bars: []}},
        ],
      },
      // #294 dark charcoal 2-bay cornice house w/ dark shopfront (s 4.18..8.34)
      {
        s: [4.18, 8.34],
        bands: [[2.95, C.stone], [99, C.charcoal]],
        wins: [
          {s: 5.05, w: 1.25, y: [0.25, 2.65], o: DOOR(C.dark)},
          {s: 7.05, w: 1.65, y: [0.35, 2.65], o: SHOP(2)},
          ...[5.25, 7.15].flatMap(s => [
            {s, w: 1.05, y: [3.55, 5.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [6.55, 8.55] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [9.15, 10.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #292 brown-brick 2-bay klokgevel (s 8.34..12.23)
      {
        s: [8.34, 12.23],
        bands: [[1.00, C.plinth], [99, C.brick]],
        wins: [
          {s: 9.35, w: 1.05, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 11.15, w: 1.15, y: [0.45, 2.75], o: SASH(2)},
          ...[9.45, 11.15].map(s => ({s, w: 1.05, y: [3.65, 6.25] as [number, number], o: SASH(2)})),
          {s: 10.30, w: 2.15, y: [7.05, 8.45], o: SASH(3)},
          {s: 10.30, w: 0.95, y: [9.35, 10.35], o: {...DOOR(C.dark), bars: []}},
        ],
      },
      // #290 dark charcoal spout gable w/ cream piers (s 12.23..16.94)
      {
        s: [12.23, 16.94],
        bands: [[3.05, C.stone], [99, C.charcoal]],
        wins: [
          {s: 13.65, w: 1.45, y: [0.35, 2.75], o: SHOP(2)},
          {s: 15.85, w: 0.95, y: [0.35, 2.75], o: DOOR(C.dark)},
          ...[13.45, 15.55].map(s => ({s, w: 1.15, y: [3.75, 6.25] as [number, number], o: SASH(2)})),
          {s: 14.55, w: 1.15, y: [7.25, 8.55], o: SASH(2)},
          {s: 14.55, w: 0.85, y: [9.45, 10.35], o: SASH(1)},
        ],
      },
      // #288 silver-grey painted spout gable w/ pediment (s 16.94..20.89)
      {
        s: [16.94, 20.89],
        bands: [[3.05, C.stone], [99, C.plinth]],
        wins: [
          {s: 18.05, w: 1.25, y: [0.35, 2.75], o: SASH(2)},
          {s: 19.85, w: 0.95, y: [0.35, 2.75], o: DOOR(C.dark)},
          ...[17.95, 19.75].map(s => ({s, w: 1.05, y: [3.75, 6.25] as [number, number], o: SASH(2)})),
          {s: 18.85, w: 1.05, y: [7.15, 8.45], o: SASH(2)},
          {s: 18.85, w: 0.80, y: [9.25, 10.15], o: SASH(1)},
        ],
      },
      // #286 brown-brick 2-bay w/ white quoin bands (s 20.89..24.68)
      {
        s: [20.89, 24.68],
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 21.85, w: 1.15, y: [0.35, 2.75], o: SHOP(2)},
          {s: 23.65, w: 0.90, y: [0.35, 2.75], o: DOOR(C.dark)},
          ...[21.95, 23.65].flatMap(s => [
            {s, w: 1.05, y: [3.65, 5.95] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [6.65, 8.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #284 brown-brick 2-bay cornice house w/ scrolled dormer (s 24.68..28.42)
      {
        s: [24.68, 28.42],
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 25.55, w: 0.90, y: [0.35, 2.75], o: DOOR(C.dark)},
          {s: 27.25, w: 1.15, y: [0.45, 2.65], o: SASH(2)},
          ...[25.65, 27.35].flatMap(s => [
            {s, w: 1.05, y: [3.65, 5.95] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [6.65, 8.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #282 dark grey-black 2-bay cornice house w/ red door (s 28.42..32.10)
      {
        s: [28.42, 32.10],
        bands: [[0.95, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 29.35, w: 1.15, y: [0.45, 2.65], o: SASH(2)},
          {s: 31.15, w: 0.90, y: [0.35, 2.75], o: DOOR(C.red)},
          ...[29.35, 31.15].flatMap(s => [
            {s, w: 1.05, y: [3.65, 5.95] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [6.65, 8.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #280 & #278 twin brown-brick klokgevels (s 32.10..39.63)
      {
        s: [32.10, 39.63],
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 33.05, w: 0.90, y: [0.45, 2.75], o: DOOR(C.dark)},
          {s: 34.65, w: 1.15, y: [0.45, 2.65], o: SASH(2)},
          {s: 36.85, w: 1.15, y: [0.45, 2.65], o: SASH(2)},
          {s: 38.65, w: 0.90, y: [0.45, 2.75], o: DOOR(C.dark)},
          ...[33.15, 34.75, 36.85, 38.55].map(s => ({s, w: 1.05, y: [3.55, 5.85] as [number, number], o: SASH(2)})),
          ...[33.95, 37.75].map(s => ({s, w: 1.85, y: [6.45, 7.65] as [number, number], o: SASH(3)})),
          ...[33.95, 37.75].map(s => ({s, w: 0.95, y: [8.45, 9.55] as [number, number], o: {...DOOR(C.dark), bars: []}})),
        ],
      },
      // #276 dark charcoal wide spout gable w/ round oculi & shopfront (s 39.63..45.94)
      {
        s: [39.63, 45.94],
        bands: [[3.05, C.stone], [99, C.charcoal]],
        wins: [
          {s: 40.55, w: 0.85, y: [0.35, 2.75], o: DOOR(C.dark)},
          {s: 42.75, w: 2.15, y: [0.35, 2.75], o: SHOP(2)},
          {s: 44.85, w: 0.85, y: [0.35, 2.75], o: DOOR(C.dark)},
          ...[40.65, 42.75, 44.85].map(s => ({s, w: 1.15, y: [3.75, 6.15] as [number, number], o: SASH(2)})),
          {s: 42.75, w: 1.35, y: [6.85, 8.35], o: SASH(2)},
          {s: 42.75, w: 0.95, y: [9.25, 10.35], o: {...DOOR(C.dark), bars: []}},
        ],
      },
    ],
    extra: (tools, F) => {
      const f0: Frame = {origin: fNorth.a, tangent: F.f.tangent, n: F.f.n};
      // #296 klokgevel scrolls & hoist
      trimGable(tools, f0, 2.10, 8.85, 3.00, 12.95, 0.13, false);
      // #294 deep bracketed white cornice
      bandAt(tools, f0, 4.18, 8.34, 10.65, 11.35, 0.07, 0.28, C.stone);
      // #292, #290, #288 gable trims
      trimGable(tools, f0, 10.30, 6.75, 2.85, 11.45, 0.00, true);
      trimGable(tools, f0, 14.55, 6.75, 3.20, 11.65, -0.06, true);
      trimGable(tools, f0, 18.85, 6.75, 2.85, 11.55, -0.06, true);
      // #286 white brick quoin bands & cornice + proud dormer pediments (clear of wall d=-0.06)
      for (const y of [4.85, 7.65]) bandAt(tools, f0, 20.89, 24.68, y, y + 0.18, -0.06, 0.24, C.stone);
      bandAt(tools, f0, 20.89, 24.68, 9.45, 10.15, -0.06, 0.28, C.stone);
      bandAt(tools, f0, 22.00, 23.60, 10.35, 12.05, -0.06, 0.26, C.stone);
      // #284, #282 white cornices + proud dormer pediments
      bandAt(tools, f0, 24.68, 28.42, 9.45, 10.15, -0.07, 0.28, C.stone);
      bandAt(tools, f0, 25.75, 27.35, 10.35, 12.05, -0.07, 0.26, C.stone);
      bandAt(tools, f0, 28.42, 32.10, 9.45, 10.15, -0.04, 0.28, C.stone);
      bandAt(tools, f0, 29.45, 31.05, 10.35, 11.95, -0.04, 0.26, C.stone);
      // #280 & #278 twin klokgevel scrolls & hoists
      trimGable(tools, f0, 33.95, 6.15, 2.80, 11.05, 0.01, true);
      trimGable(tools, f0, 37.75, 6.15, 2.80, 11.05, 0.03, true);
      // #276 wide spout gable frame & round oculi reliefs + crown
      bandAt(tools, f0, 39.63, 45.94, 3.05, 3.35, 0.07, 0.26, C.stone);
      bandAt(tools, f0, 41.00, 41.50, 7.55, 8.05, 0.07, 0.26, C.dark);
      bandAt(tools, f0, 44.00, 44.50, 7.55, 8.05, 0.07, 0.26, C.dark);
      bandAt(tools, f0, 42.20, 43.30, 11.85, 12.45, 0.07, 0.28, C.stone);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w, 3.2, 2.8);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: [4.25, 6.45], pitch: 2.8, w: 1.00, o: SASH(2)}];
    if (w.yt > 9.8) rows.push({y: [7.35, 9.45], pitch: 2.8, w: 0.95, o: SASH(2)});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fNorth],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
