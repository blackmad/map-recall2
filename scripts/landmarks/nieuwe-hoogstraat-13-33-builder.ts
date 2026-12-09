import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './nieuwe-hoogstraat-13-33-footprints.json';
import {
  bayRow,
  C,
  defaultZuiderkerkZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawGablePeakAt,
  drawPilastersAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RG,
  SASH,
  SHOP,
  shopSeg,
  type MultiPandSrc,
} from './af08-north-kit';

/**
 * Nieuwe Hoogstraat 13-33 & Sint Antoniesbreestraat corner (8 pands):
 * - Historic western Nieuwe Hoogstraat shopfront row (#13-#21: dark timber & white-framed shopfronts
 *   under brick canal houses, `w01-204` / `w03-289`).
 * - Mid-block spout-gabled pale brick house (`2243` / `w07-85`).
 * - Eastern 1983 postmodern Theo Bosch residential-commercial complex (`5560`) wrapping from Nieuwe
 *   Hoogstraat (`w08-85`, `w06-22`) around the Sint Antoniesbreestraat corner (`w04-85`) with blue-and-yellow
 *   shop piers, teal ribbon glazing, and rounded steel corner balconies (`w05-24`).
 */
export function buildNieuweHoogstraat1333(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // South Nieuwe Hoogstraat streetfront (East 1983 corner -> West #13)
  const fSouth: Front = {
    tag: 'w01-204',
    a: [57.30, 32.55],
    b: [-6.47, 4.93],
    n: norm2(-0.3974, 0.9176),
    ownEdge: true,
    segs: [
      // 5560 East postmodern curved corner (s 0..31.80, y=13.4..16.4): stone/concrete brick + teal-framed ribbon glazing
      {
        s: [0.10, 16.85],
        bands: [[3.55, C.charcoal], [99, C.stone]],
        wins: [
          {s: 5.50, w: 4.10, y: [0.20, 2.95], o: SHOP(3, C.dark)},
          {s: 12.20, w: 3.40, y: [0.20, 2.95], o: SHOP(3, C.dark)},
          ...bayRow(0.65, 16.40, 5, [R1, R2, R3], {margin: 0.45, winW: 1.45, frame: C.copper}),
        ],
      },
      {
        s: [17.45, 31.80],
        bands: [[3.55, C.plinth], [99, C.stone]],
        wins: [
          {s: 21.50, w: 3.60, y: [0.20, 2.95], o: SHOP(3, C.dark)},
          {s: 27.50, w: 3.20, y: [0.20, 2.95], o: DOOR(C.dark)},
          ...bayRow(17.90, 31.40, 4, [R1, R2, R3], {margin: 0.55, winW: 1.40, frame: C.copper}),
        ],
      },
      // 2243 + 2246 (s 33.18..42.80, y=11.3..14.5): pale brick spout-gabled infill
      shopSeg(33.18, 42.80, [[3.55, C.stone], [99, C.stone]], [R1, R2], {
        nBays: 3, doorIdx: 2, shopCols: 3, shopBack: C.dark, winW: 1.00,
      }),
      // 2242 + 2506 + 2504 + 2332 + 2331 (#21..#13: s 43.20..69.50, y=12.9..15.3): brick shopfronts
      shopSeg(43.20, 47.80, [[3.55, C.walnut], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 0, shopCols: 2, shopBack: C.dark, winW: 0.95,
      }),
      houseSeg(48.50, 53.30, [[3.55, C.walnut], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 1, groundY: [0.85, 3.15], doorY: [0.20, 3.15], winW: 0.95,
      }),
      shopSeg(53.41, 62.02, [[3.55, C.charcoal], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, shopCols: 2, shopBack: C.dark, winW: 1.00,
      }),
      shopSeg(63.07, 69.50, [[3.65, C.stone], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, shopCols: 2, shopBack: C.dark, winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth);
      drawBalconyAt(tools, F, 3.20, 4.10, 2.60, 0.85, C.stone, C.copper, fl(3.2));
      drawBalconyAt(tools, F, 3.20, 7.20, 2.60, 0.85, C.stone, C.copper, fl(3.2));
      drawGablePeakAt(tools, F, 37.90, 11.40, 4.80, 2.20, C.stone, fl(37.9));
      drawCorniceAt(tools, F, 43.40, 47.80, 10.60, 11.20, C.stone, 2, undefined, fl(45.5));
      drawCorniceAt(tools, F, 53.55, 58.25, 11.10, 11.70, C.stone, 2, undefined, fl(55.9));
      drawCorniceAt(tools, F, 63.20, 69.30, 12.20, 12.95, C.stone, 3, undefined, fl(66.2));
    },
  };

  // East Sint Antoniesbreestraat postmodern glazed facade (w04-85)
  const fEast: Front = {
    tag: 'w04-85',
    a: [53.19, -20.67],
    b: [57.69, 32.18],
    n: norm2(0.9964, -0.0849),
    ownEdge: true,
    segs: [
      {
        s: [5.15, 9.70],
        bands: [[3.35, C.flatRoof], [5.85, C.charcoal], [99, C.copper]],
        wins: [
          {s: 7.40, w: 2.20, y: [3.85, 5.20], o: {depth: 0.16, edge: 0.08, bar: 0.05, frame: C.gold, cols: 2}},
          ...bayRow(5.40, 9.45, 2, [[6.20, 8.95], [9.45, 12.15]], {margin: 0.35, winW: 1.45, sashCols: 2}),
        ],
      },
      {
        s: [12.45, 21.85],
        bands: [[3.35, C.flatRoof], [5.85, C.charcoal], [99, C.copper]],
        wins: [
          ...bayRow(12.80, 21.50, 3, [[3.85, 5.20]], {margin: 0.45, winW: 1.45, frame: C.gold}),
          ...bayRow(12.80, 21.50, 3, [[6.20, 8.95], [9.45, 12.15]], {margin: 0.45, winW: 1.85, sashCols: 2}),
        ],
      },
      {
        s: [24.60, 33.85],
        bands: [[3.35, C.flatRoof], [5.85, C.charcoal], [99, C.copper]],
        wins: [
          ...bayRow(24.95, 33.50, 3, [[3.85, 5.20]], {margin: 0.45, winW: 1.45, frame: C.gold}),
          ...bayRow(24.95, 33.50, 3, [[6.20, 8.95], [9.45, 12.15]], {margin: 0.45, winW: 1.85, sashCols: 2}),
        ],
      },
      {
        s: [39.96, 53.04],
        bands: [[3.55, C.charcoal], [99, C.stone]],
        wins: bayRow(40.40, 52.60, 4, [RG, R1, R2, R3], {margin: 0.50, winW: 1.45, frame: C.copper}),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEast);
      for (const sx of [2, 8, 14, 20, 26, 32]) {
        drawPilastersAt(tools, F, [sx], 0, 12.80, 0.36, C.copper, fl(sx), 0.16);
      }
    },
  };

  // West alley flank (w03-289: 2243 [1.6..9.9] y=14.45)
  const fWest: Front = {
    tag: 'w03-289',
    a: [23.07, 17.41],
    b: [38.21, -26.74],
    n: norm2(-0.9459, -0.3244),
    ownEdge: true,
    segs: [{
      s: [1.60, 9.95],
      bands: [[3.55, C.stone], [99, C.brick]],
      wins: bayRow(2.00, 9.50, 3, [RG, R1, R2], {margin: 0.45, winW: 0.95}),
    }],
  };

  // North Zandstraat / courtyard wing (w05-24 / w06-22)
  const fNorth: Front = {
    tag: 'w05-24',
    a: [-1.02, -8.17],
    b: [57.42, 17.01],
    n: norm2(0.3957, -0.9184),
    ownEdge: true,
    segs: [
      {
        s: [0.10, 6.07],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: bayRow(0.45, 5.70, 2, [RG, R1, R2], {margin: 0.45, winW: 0.95}),
      },
      {
        s: [10.78, 15.78],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: bayRow(11.10, 15.40, 2, [RG, R1, R2], {margin: 0.45, winW: 0.95}),
      },
      {
        s: [58.50, 63.60],
        bands: [[3.55, C.plinth], [99, C.stone]],
        wins: bayRow(58.85, 63.25, 2, [R1, R2, R3], {margin: 0.45, winW: 1.15, frame: C.copper}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultZuiderkerkZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fSouth, fEast, fWest, fNorth]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
