import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './staalkade-4-7-zwanenburgwal-272-296-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawGableTrimAt,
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
 * Staalkade 4-7 & Zwanenburgwal 272-296 (7 panden):
 * White-stuccoed Staalkade 4-5 townhouses with projecting balcony & gold frieze,
 * Staalkade 6-7 curved corner with 2-storey white stucco base and brown-brick upper gable,
 * and Zwanenburgwal 272-296 with wide dark carriage/garage doors & stone stoops.
 */
export function buildStaalkade47Zwanenburgwal272296(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // S Staalkade / Amstel front (w02-192, 26.03 m)
  const fStaalkade: Front = {
    tag: 'w02-192',
    a: [-24.56, -2.75],
    b: [0.95, 2.43],
    n: norm2(-0.1990, 0.9800),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.99],
        bands: [[99, C.stone]],
        wins: [
          {s: 4.90, w: 1.05, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...safeBayRow(0.3, 4.1, 2, [RG, R1, R2, R3], 15.60, {margin: 0.40, winW: 0.95, sashCols: 2}),
          {s: 4.90, w: 0.95, y: R1, o: SASH(2)},
          {s: 4.90, w: 0.95, y: R2, o: SASH(2)},
          {s: 4.90, w: 0.95, y: R3, o: SASH(2)},
        ],
      },
      {
        s: [5.99, 11.84],
        bands: [[99, C.stone]],
        wins: [
          {s: 7.05, w: 1.05, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...safeBayRow(8.0, 11.6, 2, [RG, R1, R2], 12.60, {margin: 0.35, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [11.84, 25.73],
        bands: [[6.45, C.stone], [99, C.brick]],
        wins: [
          {s: 16.50, w: 1.10, y: [0.70, 3.15], o: DOOR(C.dark)},
          {s: 13.80, w: 2.35, y: [0.20, 2.65], o: DOOR(C.dark)},
          {s: 19.60, w: 1.10, y: [0.70, 3.15], o: DOOR(C.dark)},
          {s: 23.00, w: 2.35, y: [0.20, 2.65], o: DOOR(C.dark)},
          ...safeBayRow(12.2, 17.8, 2, [[3.80, 6.00], R2], 9.15, {margin: 0.45, winW: 1.15, sashCols: 2}),
          ...safeBayRow(18.5, 25.3, 3, [[3.80, 6.00], R2], 9.25, {margin: 0.45, winW: 1.10, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fs = frontOutFn(src, fStaalkade);
      drawBalconyAt(tools, F, 3.00, 6.90, 4.80, 0.85, C.stone, C.charcoal, fs(3.00));
      drawCorniceAt(tools, F, 0.15, 5.85, 16.80, 17.40, C.stone, 3, undefined, fs(3.00));
      drawCorniceAt(tools, F, 6.05, 11.75, 12.40, 12.90, C.stone, 3, 8.90, fs(8.90));
      drawStoopAt(tools, F, 16.50, 1.55, 0.65, 1.05, true, fs(16.50));
      drawStoopAt(tools, F, 19.60, 1.55, 0.65, 1.05, true, fs(19.60));
      drawCorniceAt(tools, F, 12.00, 25.50, 6.15, 6.55, C.stone, 0, undefined, fs(18.8));
      drawGableTrimAt(tools, F, 22.00, 9.40, 4.60, 13.00, C.stone, false, fs(22.00));
    },
  };

  // SE Zwanenburgwal 272-296 front (w03-121, 11.75 m + 16.73 m)
  const fZwan: Front = {
    tag: 'w03-121',
    a: [1.35, 2.59],
    b: [7.60, -7.36],
    n: norm2(0.8470, 0.5317),
    ownEdge: true,
    segs: [
      {
        s: [0, 3.92],
        bands: [[0.85, C.plinth], [99, C.stone]],
        wins: [
          {s: 1.95, w: 1.15, y: [0.85, 3.15], o: DOOR(C.dark)},
          ...safeBayRow(0.3, 3.7, 2, [R1, R2], 9.95, {margin: 0.35, winW: 0.85, sashCols: 2}),
        ],
      },
      {
        s: [4.35, 11.75],
        bands: [[3.65, C.stone], [99, C.brick]],
        wins: [
          {s: 7.40, w: 3.10, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 10.20, w: 1.05, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...safeBayRow(4.5, 11.5, 3, [R1, R2], 10.45, {margin: 0.45, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fz = frontOutFn(src, fZwan);
      drawStoopAt(tools, F, 1.95, 1.65, 0.75, 1.15, true, fz(1.95));
      drawShopfrontBaseAt(tools, F, 4.45, 11.65, 3.65, C.stone, fz(8.0));
      drawCorniceAt(tools, F, 4.45, 11.65, 10.20, 10.60, C.stone, 0, undefined, fz(8.0));
    },
  };

  // SE Zwanenburgwal 272 north extension (p3, p1)
  const fZwanNorth: Front = {
    tag: 'w04-118',
    a: [1.63, 1.73],
    b: [9.56, -13.00],
    n: norm2(0.8806, 0.4739),
    ownEdge: true,
    segs: [
      {
        s: [10.88, 16.73],
        bands: [[0.85, C.plinth], [99, C.stone]],
        wins: [
          {s: 12.20, w: 1.05, y: [0.80, 3.10], o: DOOR(C.dark)},
          ...safeBayRow(13.30, 16.50, 2, [RG, R1, R2], 10.10, {margin: 0.35, winW: 0.85, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      drawStoopAt(tools, F, 12.20, 1.65, 0.75, 1.15, true, 0.45);
    },
  };

  // W Staalkade/Groenburgwal alley flank (w01-282, 16.57 m)
  const fWestAlley: Front = {
    tag: 'w01-282',
    a: [-14.29, -22.74],
    b: [-17.65, -6.52],
    n: norm2(-0.9791, -0.2032),
    ownEdge: true,
    segs: [
      {
        s: [0, 16.57],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 3.50, w: 1.05, y: [0.80, 3.10], o: DOOR(C.dark)},
          ...safeBayRow(0.5, 16.0, 5, [R1, R2], 13.20, {margin: 0.50, winW: 0.95, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      drawStoopAt(tools, F, 3.50, 1.65, 0.75, 1.15, true, 0);
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fStaalkade, fZwan, fZwanNorth, fWestAlley],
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
