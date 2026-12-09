import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './staalstraat-14-20-groenburgwal-44-56-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawCorniceAt,
  drawGableTrimAt,
  drawJulietRailAt,
  drawLoftStripAt,
  drawShopfrontBaseAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RG,
  safeBayRow,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './af08-south-kit';

/**
 * Staalstraat 14-20 & Groenburgwal 44-56 (11 panden):
 * Twin 1758 brown-brick bell gables over tall white-framed timber shopfronts along Staalstraat 14-20,
 * turning down Groenburgwal 44-56 with charcoal/brick townhouses, a carriage-door warehouse gable,
 * and pale stuccoed 's-Gravelandse Veer 9-10 corner.
 */
export function buildStaalstraat1420Groenburgwal4456(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // SE Groenburgwal 44-56 quay (w01-121 + w06-119, 51.38 m)
  const fGroen: Front = {
    tag: 'w01-121',
    a: [-5.62, 38.08],
    b: [20.46, -6.18],
    n: norm2(0.8615, 0.5077),
    ownEdge: true,
    segs: [
      {
        s: [9.36, 15.10],
        bands: [[0.85, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 10.6, w: 0.95, y: [0.20, 2.80], o: DOOR(C.dark)},
          {s: 13.0, w: 1.95, y: [0.35, 2.85], o: SASH(2)},
          ...safeBayRow(9.5, 14.9, 2, [R1, R2, R3], 12.40, {margin: 0.40, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [15.10, 20.86],
        bands: [[99, C.brick]],
        wins: [
          {s: 18.00, w: 2.05, y: [0.15, 2.80], o: DOOR(C.dark)},
          {s: 16.30, w: 0.85, y: R1, o: SASH(2)},
          {s: 19.70, w: 0.85, y: R1, o: SASH(2)},
        ],
      },
      {
        s: [21.20, 27.10],
        bands: [[0.85, C.plinth], [99, C.red]],
        wins: [
          {s: 25.6, w: 1.05, y: [0.80, 3.15], o: DOOR(C.dark)},
          ...safeBayRow(21.4, 24.5, 2, [RG], 3.40, {margin: 0.30, winW: 0.85, sashCols: 2}),
          ...safeBayRow(21.4, 26.8, 3, [R1, R2], 11.40, {margin: 0.40, winW: 0.88, sashCols: 2}),
        ],
      },
      {
        s: [27.76, 38.34],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 29.5, w: 1.00, y: [0.20, 2.80], o: DOOR(C.dark)},
          {s: 34.5, w: 2.80, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(28.0, 32.0, 2, [R1, R2, R3], 13.40, {margin: 0.35, winW: 0.85, sashCols: 2}),
          ...safeBayRow(32.7, 38.1, 2, [R1], 7.20, {margin: 0.40, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [38.34, 51.38],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 40.5, w: 2.30, y: [0.25, 2.85], o: SHOP(2)},
          {s: 45.0, w: 1.05, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 49.0, w: 2.60, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(38.5, 51.1, 5, [R1], 7.80, {margin: 0.50, winW: 1.00, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fg = frontOutFn(src, fGroen);
      drawLoftStripAt(tools, F, 18.00, 3.60, 7.55, 1.00, C.stone, C.charcoal, fg(18.00));
      drawGableTrimAt(tools, F, 18.00, 7.60, 4.10, 10.10, C.stone, false, fg(18.00));
      drawStoopAt(tools, F, 25.6, 1.55, 0.70, 1.10, true, fg(25.6));
      drawShopfrontBaseAt(tools, F, 38.5, 51.2, 3.25, C.stone, fg(44.8));
    },
  };

  // N Staalstraat 14-20 front (w02-6, 22.06 m)
  const fStaal: Front = {
    tag: 'w02-6',
    a: [20.40, -6.31],
    b: [-1.57, -8.25],
    n: norm2(0.0880, -0.9961),
    ownEdge: true,
    segs: [
      {
        s: [0, 10.61],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 1.60, w: 1.05, y: [0.20, 2.95], o: DOOR(C.dark)},
          {s: 5.80, w: 4.20, y: [0.30, 3.05], o: SHOP(4)},
          ...safeBayRow(0.4, 10.2, 3, [R1], 7.80, {margin: 0.45, winW: 1.15, sashCols: 2}),
        ],
      },
      {
        s: [10.61, 15.78],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 11.7, w: 0.90, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 13.8, w: 2.10, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(10.8, 15.5, 2, [R1, R2], 8.80, {margin: 0.40, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [16.44, 22.06],
        bands: [[3.25, C.stone], [99, C.red]],
        wins: [
          {s: 17.5, w: 0.95, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 20.0, w: 2.40, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(16.6, 21.8, 3, [R1, R2], 10.60, {margin: 0.40, winW: 0.90, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fs = frontOutFn(src, fStaal);
      drawShopfrontBaseAt(tools, F, 0.2, 10.5, 3.45, C.stone, fs(5.3));
      drawGableTrimAt(tools, F, 5.20, 8.20, 4.40, 12.00, C.stone, false, fs(5.20));
      drawShopfrontBaseAt(tools, F, 10.7, 21.9, 3.25, C.stone, fs(16.3));
      drawGableTrimAt(tools, F, 19.25, 10.75, 4.10, 13.70, C.stone, false, fs(19.25));
    },
  };

  // S 's-Gravelandse Veer 9-10 corner (w03-211 + p8/p10, 11.53 m)
  const fSouth: Front = {
    tag: 'w03-211',
    a: [-15.71, 39.47],
    b: [-4.22, 38.40],
    n: norm2(0.0927, 0.9957),
    ownEdge: true,
    segs: [
      {
        s: [0, 11.53],
        bands: [[99, C.stone]],
        wins: [
          {s: 2.2, w: 1.05, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 6.8, w: 3.10, y: [0.35, 2.85], o: SHOP(3)},
          ...safeBayRow(0.4, 11.2, 4, [R1, R2, R3], 15.90, {margin: 0.45, winW: 1.15, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fs = frontOutFn(src, fSouth);
      drawJulietRailAt(tools, F, 4.5, 4.10, 1.30, C.charcoal, fs(4.5));
      drawCorniceAt(tools, F, 0.2, 11.3, 12.60, 13.00, C.stone, 0, undefined, fs(5.7));
    },
  };

  // W Groenburgwal inner alley / 's-Gravelandse Veer flank (w04-210 / 263°, 19.10 m)
  const fWestAlley: Front = {
    tag: 'w04-210',
    a: [-17.90, 20.53],
    b: [-15.70, 39.51],
    n: norm2(-0.9934, 0.1149),
    ownEdge: true,
    segs: [
      {
        s: [0, 19.10],
        bands: [[99, C.stone]],
        wins: safeBayRow(7.5, 18.8, 4, [RG, R1, R2], 12.70, {margin: 0.45, winW: 1.15, sashCols: 2}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fGroen, fStaal, fSouth, fWestAlley],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
