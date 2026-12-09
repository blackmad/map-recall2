import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './staalstraat-2-12-kloveniersburgwal-127-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawCanopyAt,
  drawCorniceAt,
  drawShopfrontBaseAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RG,
  safeBayRow,
  SHOP,
  type MultiPandSrc,
} from './af08-south-kit';

/**
 * Staalstraat 2-12 & Kloveniersburgwal 127-129 (8 panden):
 * Charcoal-brick Café Staalmeesters corner (#2 / Kloveniersburgwal 127) with café canopy
 * and crisp white cornices, continuing east along Staalstraat 4-12 in variegated brown
 * and red-brown brickwork over white-framed shopfronts.
 */
export function buildStaalstraat212Kloveniersburgwal127(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // N Staalstraat 2-12 front (w01-6, 38.01 m)
  const fStaal: Front = {
    tag: 'w01-6',
    a: [30.11, 0.95],
    b: [-7.65, -3.40],
    n: norm2(0.1144, -0.9934),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.76],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 1.10, w: 0.95, y: [0.20, 2.80], o: DOOR(C.dark)},
          {s: 3.60, w: 2.50, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(0.3, 5.5, 3, [R1, R2, R3], 12.15, {margin: 0.40, winW: 0.88, sashCols: 2}),
        ],
      },
      {
        s: [6.22, 11.56],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: [
          {s: 7.30, w: 0.95, y: [0.20, 2.80], o: DOOR(C.dark)},
          {s: 9.70, w: 2.40, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(6.4, 11.3, 3, [R1, R2, R3], 14.30, {margin: 0.40, winW: 0.88, sashCols: 2}),
        ],
      },
      {
        s: [11.56, 16.70],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 12.6, w: 0.90, y: [0.20, 2.80], o: DOOR(C.dark)},
          {s: 15.0, w: 2.20, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(11.7, 16.5, 2, [R1, R2], 11.10, {margin: 0.40, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [16.70, 21.79],
        bands: [[3.25, C.stone], [99, C.charcoal]],
        wins: [
          {s: 17.8, w: 0.90, y: [0.20, 2.80], o: DOOR(C.dark)},
          {s: 20.1, w: 2.20, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(16.9, 21.6, 2, [R1, R2], 9.80, {margin: 0.40, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [21.79, 26.82],
        bands: [[3.25, C.stone], [99, C.red]],
        wins: [
          {s: 23.0, w: 0.95, y: [0.20, 2.80], o: DOOR(C.red)},
          {s: 25.1, w: 2.10, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(22.0, 26.6, 2, [R1, R2, R3], 13.60, {margin: 0.40, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [26.82, 38.01],
        bands: [[3.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 29.8, w: 3.10, y: [0.25, 2.95], o: SHOP(3)},
          {s: 34.8, w: 3.20, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(27.1, 37.7, 5, [R1, R2, R3], 12.80, {margin: 0.50, winW: 1.00, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fs = frontOutFn(src, fStaal);
      drawShopfrontBaseAt(tools, F, 0.15, 5.65, 3.25, C.stone, fs(2.9));
      drawCorniceAt(tools, F, 0.15, 5.65, 11.80, 12.20, C.stone, 3, 2.9, fs(2.9));
      drawCorniceAt(tools, F, 6.30, 11.45, 14.00, 14.45, C.stone, 3, undefined, fs(8.9));
      drawShopfrontBaseAt(tools, F, 11.65, 26.70, 3.25, C.stone, fs(19.0));
      drawCorniceAt(tools, F, 21.85, 26.75, 13.30, 13.75, C.stone, 3, 24.3, fs(24.3));
      drawCanopyAt(tools, F, 32.3, 3.15, 9.60, 1.05, C.red, C.stone, fs(32.3));
      drawCorniceAt(tools, F, 26.95, 37.85, 12.50, 13.00, C.stone, 5, undefined, fs(32.4));
    },
  };

  // NW Kloveniersburgwal 127-129 quay (w05-299 + w06-298, 12.28 m)
  const fKlov: Front = {
    tag: 'w05-299',
    a: [-7.79, -3.41],
    b: [-13.66, 7.38],
    n: norm2(-0.8784, -0.4779),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.40],
        bands: [[3.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 2.70, w: 3.10, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(0.3, 5.2, 3, [R1, R2, R3], 13.10, {margin: 0.40, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [5.92, 12.28],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 7.20, w: 0.95, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 10.10, w: 2.40, y: [0.25, 2.90], o: SHOP(3)},
          ...safeBayRow(6.1, 12.0, 3, [R1, R2, R3], 14.50, {margin: 0.40, winW: 0.90, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fk = frontOutFn(src, fKlov);
      drawCanopyAt(tools, F, 2.70, 3.15, 4.80, 1.05, C.red, C.stone, fk(2.70));
      drawCorniceAt(tools, F, 0.15, 5.30, 12.70, 13.15, C.stone, 3, undefined, fk(2.70));
      drawCorniceAt(tools, F, 6.00, 12.15, 14.35, 14.80, C.stone, 3, undefined, fk(9.10));
    },
  };

  // SW south side wing / Café de Doelen flank (w02-211, 22.80 m)
  const fSouthWing: Front = {
    tag: 'w02-211',
    a: [-13.67, 7.61],
    b: [6.30, 18.62],
    n: norm2(-0.4827, 0.8758),
    ownEdge: true,
    segs: [
      {
        s: [0, 17.77],
        bands: [[3.45, C.stone], [99, C.charcoal]],
        wins: [
          {s: 4.5, w: 2.40, y: [0.25, 2.85], o: SHOP(3)},
          {s: 11.0, w: 2.40, y: [0.25, 2.85], o: SHOP(3)},
          {s: 15.6, w: 1.05, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...safeBayRow(0.5, 17.2, 5, [R1, R2], 9.50, {margin: 0.50, winW: 1.15, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fw = frontOutFn(src, fSouthWing);
      drawAwningAt(tools, F, 4.5, 2.85, 2.80, 0.90, C.stone, fw(4.5));
      drawAwningAt(tools, F, 11.0, 2.85, 2.80, 0.90, C.stone, fw(11.0));
      drawCorniceAt(tools, F, 0.3, 17.5, 3.25, 3.60, C.stone, 0, undefined, fw(9.0));
    },
  };

  // E Staalstraat 12 east return (w03-105, 17.22 m)
  const fEast: Front = {
    tag: 'w03-105',
    a: [26.99, 17.80],
    b: [30.11, 0.86],
    n: norm2(0.9835, 0.1810),
    ownEdge: true,
    segs: [
      {
        s: [7.27, 17.22],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: safeBayRow(7.5, 16.9, 3, [RG, R1, R2, R3], 14.50, {margin: 0.45, winW: 1.00, sashCols: 2}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fStaal, fKlov, fSouthWing, fEast],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
  // Close ground-floor courtyard annex recess under upper overhang (20 cm below annex roof)
  b.add(new T.BoxGeometry(2.1, 3.00, 4.0), C.brick, 26.2, 1.50, 15.4, 0);
}
