import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './noorderstraat-71-115-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawCorniceAt,
  drawDormerAt,
  drawGableTrimAt,
  drawPilastersAt,
  drawSpeklagenAt,
  drawStepGableAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah03-ne-kit';

/**
 * Noorderstraat 71-115 (8 pands):
 * Long eastern Noorderstraat streetscape (#71A-#95) anchored by the monumental 1929 brick
 * garage/atelier complex at #97-115 with wide arched workshop bays along Noorderstraat, an
 * Amsterdam-School banded rear elevation, and the landmark twin-gabled Reguliersgracht warehouse
 * facade with twin dark carriage portals.
 */
export function buildNoorderstraat71115(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // South Noorderstraat front (W->E: #71A -> #77A -> #81 -> #83A -> #87A -> #89A -> #95 -> #101)
  const fNoorder: Front = {
    tag: 'w01-193',
    a: [-34.73, 0.82],
    b: [60.38, 22.66],
    n: norm2(-0.2238, 0.9746),
    ownEdge: true,
    segs: [
      // Noorderstraat 71A (s 0..12.45, y=1987, yt=10.52, step=10.12): charcoal apartment row
      houseSeg(0.00, 12.45, [[99, C.charcoal]], [R1, R2], {
        nBays: 5, doorIdx: 1, groundY: [0.65, 3.15], doorY: [0.25, 3.15], winW: 1.00,
      }),
      // Noorderstraat 77A (s 12.45..18.73, y=2004, yt=14.12): modern warm brick
      houseSeg(12.45, 18.73, [[99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: [0.65, 3.15], doorY: [0.25, 3.15], winW: 1.05,
      }),
      // Noorderstraat 81 (s 18.73..25.01, y=1694, yt=9.84, step=7.52): 1694 weaver cottage
      houseSeg(18.73, 25.01, [[99, C.brick]], [[4.05, 6.45]], {
        nBays: 3, doorIdx: 2, groundY: [0.65, 3.10], doorY: [0.25, 3.10], winW: 0.95,
      }),
      // Noorderstraat 83A (s 25.01..31.30, y=2009, yt=11.38..13.84): grey slate base + brick upper
      houseSeg(25.01, 31.30, [[3.35, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [0.65, 3.05], doorY: [0.25, 3.05], winW: 1.00,
      }),
      // Noorderstraat 87A (s 31.30..34.11 & 35.00..37.61, y=1711, yt=12.36)
      houseSeg(31.30, 34.11, [[99, C.red]], [R1, R2], {
        nBays: 1, groundY: [0.65, 3.15], winW: 1.00,
      }),
      houseSeg(35.00, 37.61, [[99, C.red]], [R1, R2], {
        nBays: 1, doorIdx: 0, doorY: [0.25, 3.15], winW: 1.00,
      }),
      // Noorderstraat 89A (s 37.61..43.91, y=1789, yt=12.44)
      houseSeg(37.61, 43.91, [[99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [0.65, 3.15], doorY: [0.25, 3.15], winW: 1.00,
      }),
      // Noorderstraat 95 (s 43.91..48.27, y=1690, yt=14.15, step=10.08): 1690 gabled house
      houseSeg(43.91, 48.27, [[1.25, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 1, groundY: [1.45, 3.65], doorY: [1.35, 3.65], winW: 1.00,
      }),
      // Noorderstraat 101 west garage & atelier block (s 48.27..57.24, yt=12.80..15.60)
      {
        s: [48.27, 57.24],
        bands: [[99, C.brick]],
        wins: [
          {s: 50.65, w: 3.10, y: [0.20, 3.15], o: {...DOOR(C.dark), cols: 2, bars: [1.55, 2.35]}},
          {s: 54.90, w: 3.30, y: [0.55, 3.35], o: SHOP(4, C.dark)},
          ...bayRow(48.27, 57.24, 4, [[4.45, 6.75], [7.55, 9.65], [10.40, 12.10]], {winW: 1.15, sashO: SASH(2)}),
        ],
      },
      // Noorderstraat 101 east continuation split cleanly along planar segments
      {
        s: [58.13, 62.96],
        bands: [[99, C.brick]],
        wins: [
          ...bayRow(58.13, 62.96, 2, [[0.55, 3.15]], {winW: 1.45, sashO: SHOP(2, C.dark)}),
          ...bayRow(58.13, 62.96, 2, [[4.45, 6.65], [7.45, 9.55]], {winW: 1.45, sashO: {depth: 0.20, edge: 0.08, bar: 0.06, frame: C.frame, cols: 2, bars: [1.05]}}),
        ],
      },
      {
        s: [64.24, 80.16],
        bands: [[99, C.brick]],
        wins: [
          ...bayRow(64.24, 80.16, 5, [[0.55, 3.15]], {doorIdx: 1, yGroundDoor: [0.25, 3.15], winW: 1.85, sashO: SHOP(3, C.dark)}),
          ...bayRow(64.24, 80.16, 5, [[4.45, 6.65], [7.45, 9.55]], {winW: 1.85, sashO: {depth: 0.20, edge: 0.08, bar: 0.06, frame: C.frame, cols: 3, bars: [1.05]}}),
        ],
      },
      {
        s: [80.16, 91.09],
        bands: [[99, C.brick]],
        wins: [
          ...bayRow(80.16, 91.09, 3, [[0.55, 3.15]], {doorIdx: 2, yGroundDoor: [0.25, 3.15], winW: 1.85, sashO: SHOP(3, C.dark)}),
          ...bayRow(80.16, 91.09, 3, [[4.45, 6.65], [7.45, 9.55]], {winW: 1.85, sashO: {depth: 0.20, edge: 0.08, bar: 0.06, frame: C.frame, cols: 3, bars: [1.05]}}),
        ],
      },
      {
        s: [92.43, 97.58],
        bands: [[99, C.brick]],
        wins: [
          ...bayRow(92.43, 97.58, 2, [[0.55, 3.15]], {winW: 1.45, sashO: SHOP(2, C.dark)}),
          ...bayRow(92.43, 97.58, 2, [[4.45, 6.65], [7.45, 9.55]], {winW: 1.45, sashO: {depth: 0.20, edge: 0.08, bar: 0.06, frame: C.frame, cols: 2, bars: [1.05]}}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNoorder);
      drawCorniceAt(tools, F, 0.15, 12.35, 9.65, 10.10, C.stone, 5, undefined, fl(6.22));
      drawCorniceAt(tools, F, 12.55, 18.65, 13.55, 14.05, C.stone, 3, undefined, fl(15.59));
      drawStepGableAt(tools, F, 21.87, 7.45, 3.40, 9.75, C.brick, 3, fl(21.87));
      drawCorniceAt(tools, F, 25.10, 31.20, 10.90, 11.35, C.stone, 3, undefined, fl(28.15));
      drawCorniceAt(tools, F, 31.40, 43.80, 11.85, 12.30, C.stone, 5, undefined, fl(37.61));
      drawGableTrimAt(tools, F, 46.09, 9.95, 2.95, 13.85, C.stone, true, fl(46.09));
      drawPilastersAt(tools, F, [48.55, 52.80, 57.00], 0.0, 11.2, 0.35, C.brick, fl(52.8));
      drawCorniceAt(tools, F, 64.35, 91.00, 11.05, 11.45, C.stone, 6, undefined, fl(78.0));
    },
  };

  // East Reguliersgracht twin-gabled warehouse facade (w05-88, s 0..14.26, yt=15.69..21.12)
  const fReguliers: Front = {
    tag: 'w05-88',
    a: [72.05, 25.37],
    b: [71.55, 11.12],
    n: norm2(0.9994, -0.0350),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 14.26],
        bands: [[99, C.brick]],
        wins: [
          {s: 3.10, w: 3.20, y: [0.20, 3.15], o: {...DOOR(C.dark), cols: 2, bars: [1.55, 2.35]}},
          {s: 7.13, w: 1.20, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 11.15, w: 3.20, y: [0.20, 3.15], o: {...DOOR(C.dark), cols: 2, bars: [1.55, 2.35]}},
          // Left and right twin bays above the arched carriage portals
          {s: 2.35, w: 1.05, y: [4.25, 6.75], o: SASH(2)},
          {s: 3.85, w: 1.05, y: [4.25, 6.75], o: SASH(2)},
          {s: 2.35, w: 1.05, y: [7.65, 9.95], o: SASH(2)},
          {s: 3.85, w: 1.05, y: [7.65, 9.95], o: SASH(2)},
          {s: 3.10, w: 1.35, y: [10.85, 12.65], o: SASH(2)},
          {s: 10.40, w: 1.05, y: [4.25, 6.75], o: SASH(2)},
          {s: 11.90, w: 1.05, y: [4.25, 6.75], o: SASH(2)},
          {s: 10.40, w: 1.05, y: [7.65, 9.95], o: SASH(2)},
          {s: 11.90, w: 1.05, y: [7.65, 9.95], o: SASH(2)},
          {s: 11.15, w: 1.35, y: [10.85, 12.65], o: SASH(2)},
          // Central vertical bay (small diamond/hatch aperture)
          {s: 7.13, w: 0.70, y: [4.45, 5.15], o: SASH(1)},
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fReguliers);
      // Central decorative stone vertical band + twin gable stone trim
      drawSpeklagenAt(tools, F, 6.15, 8.10, [5.6, 7.0, 8.4, 9.8, 11.2, 12.6], C.stone, fl(7.13));
      drawGableTrimAt(tools, F, 3.10, 14.05, 3.10, 18.60, C.stone, false, fl(3.10));
      drawGableTrimAt(tools, F, 11.15, 14.05, 3.10, 18.60, C.stone, false, fl(11.15));
    },
  };

  // North Amsterdam-School wing of #101 facing canal/courtyard (w03-13, s 0..20.32)
  const fNorth101: Front = {
    tag: 'w03-13',
    a: [42.63, -28.31],
    b: [22.82, -32.83],
    n: norm2(0.2223, -0.9750),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 17.60],
        bands: [[3.55, C.brick], [4.35, C.gold], [99, C.brick]],
        wins: [
          ...bayRow(0.00, 17.60, 5, [[0.65, 3.05]], {doorIdx: 2, winW: 1.55, sashO: SHOP(3, C.frame)}),
          ...bayRow(0.00, 17.60, 5, [[4.95, 7.25], [8.05, 10.25]], {winW: 1.55, sashO: {depth: 0.20, edge: 0.08, bar: 0.06, frame: C.frame, cols: 3, bars: [1.05]}}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNorth101);
      drawSpeklagenAt(tools, F, 0.20, 17.40, [6.2, 9.2], C.gold, fl(8.8));
    },
  };

  // Exposed brick flank walls of #101 & #71A
  const fWest101: Front = {
    tag: 'w02-284',
    a: [22.80, -32.88],
    b: [15.77, -2.35],
    n: norm2(-0.9745, -0.2245),
    ownEdge: true,
    segs: [
      houseSeg(1.50, 21.20, [[3.55, C.brick], [4.35, C.gold], [99, C.brick]], [R1, R2, R3], {nBays: 5, winW: 1.05}),
      houseSeg(23.20, 31.20, [[99, C.brick]], [R1, R2, R3], {nBays: 3, winW: 1.00}),
    ],
  };

  const fEast101: Front = {
    tag: 'w05-88',
    a: [35.93, 0.79],
    b: [42.63, -28.31],
    n: norm2(0.9745, 0.2245),
    ownEdge: true,
    segs: [
      houseSeg(6.30, 29.50, [[3.55, C.brick], [4.35, C.gold], [99, C.brick]], [R1, R2, R3], {nBays: 6, winW: 1.05}),
    ],
  };

  const fWest71: Front = {
    tag: 'w04-283',
    a: [-32.00, -11.03],
    b: [-34.74, 0.86],
    n: norm2(-0.9745, -0.2246),
    ownEdge: true,
    segs: [
      houseSeg(0.80, 10.80, [[99, C.charcoal]], [R1, R2], {nBays: 3, winW: 0.95}),
    ],
  };

  const fSouthWing101: Front = {
    tag: 'w01-193',
    a: [60.72, 22.81],
    b: [72.05, 25.37],
    n: norm2(-0.2211, 0.9753),
    ownEdge: true,
    segs: [
      houseSeg(0.50, 11.20, [[99, C.brick]], [R1, R2, R3], {nBays: 4, winW: 1.00}),
    ],
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fNoorder, fReguliers, fNorth101, fWest101, fEast101, fWest71, fSouthWing101]),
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
