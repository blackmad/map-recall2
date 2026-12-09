import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './verversstraat-101-137-zwanenburgwal-168-190-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawPilastersAt,
  drawShopfrontBaseAt,
  drawSpeklagenAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  R5,
  RG,
  RIBBON,
  safeBayRow,
  SHOP,
  type MultiPandSrc,
} from './af08-south-kit';

/**
 * Verversstraat 101-137 & Zwanenburgwal 168-190 (7 panden):
 * White-stuccoed curved Zwanenburgwal 184-190 apartment block with three stacked semicircular
 * balconies, flanked by 1905 brown-brick Verversstraat houses with rusticated stone ground piers,
 * white shopfront fascias and tall studio glazing.
 */
export function buildVerversstraat101137Zwanenburgwal168190(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // SE Zwanenburgwal 168-190 quay (w02-125 + w05-124, 41.34 m)
  const fZwan: Front = {
    tag: 'w02-125',
    a: [-11.58, 30.01],
    b: [11.85, -4.06],
    n: norm2(0.8239, 0.5667),
    ownEdge: true,
    segs: [
      {
        s: [0, 10.30],
        bands: [[3.25, C.plinth], [99, C.stone]],
        wins: [
          {s: 3.1, w: 1.50, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 7.4, w: 3.20, y: [0.35, 2.85], o: SHOP(3)},
          ...safeBayRow(0.4, 10.0, 3, [R1, R2, R3, R4, R5], 20.60, {margin: 0.45, winW: 1.45, sashO: RIBBON(2, 1)}),
        ],
      },
      {
        s: [10.92, 24.88],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 12.6, w: 1.05, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 18.2, w: 3.40, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(11.1, 24.6, 5, [R1, R2, R3], 14.30, {margin: 0.50, winW: 1.05, sashCols: 2}),
        ],
      },
      {
        s: [25.00, 41.34],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 27.0, w: 1.10, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 32.0, w: 3.10, y: [0.25, 2.85], o: SHOP(3)},
          {s: 38.2, w: 3.10, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(25.2, 41.0, 5, [R1, R2, R3], 12.20, {margin: 0.50, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fz = frontOutFn(src, fZwan);
      for (const y of [6.90, 9.85, 12.80]) {
        drawBalconyAt(tools, F, 5.20, y, 3.60, 0.90, C.stone, C.charcoal, fz(5.20));
      }
      drawPilastersAt(tools, F, [25.3, 29.0, 35.0, 40.8], 0, 3.35, 0.34, C.stone, fz(33.0));
      drawSpeklagenAt(tools, F, 25.2, 41.1, [3.35, 6.90, 10.10], C.stone, fz(33.0));
      drawCorniceAt(tools, F, 11.0, 24.7, 14.00, 14.45, C.stone, 0, undefined, fz(17.8));
    },
  };

  // NW Verversstraat 101-137 (w01-305 + w06-305, 44.43 m)
  const fVervers: Front = {
    tag: 'w01-305',
    a: [-7.59, -17.25],
    b: [-32.60, 19.47],
    n: norm2(-0.8264, -0.5631),
    ownEdge: true,
    segs: [
      {
        s: [0, 4.35],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: [
          {s: 2.15, w: 2.60, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(0.3, 4.1, 2, [R1, R2], 8.30, {margin: 0.35, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [20.23, 25.05],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 22.6, w: 2.80, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(20.4, 24.8, 2, [R1], 7.20, {margin: 0.40, winW: 1.00, sashCols: 2}),
        ],
      },
      {
        s: [25.15, 31.32],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 28.2, w: 2.80, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(25.4, 31.0, 2, [R1, R2], 10.20, {margin: 0.45, winW: 1.00, sashCols: 2}),
        ],
      },
      {
        s: [31.32, 36.77],
        bands: [[3.25, C.plinth], [99, C.stone]],
        wins: [
          {s: 34.0, w: 2.40, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(31.5, 36.5, 2, [R1], 7.20, {margin: 0.40, winW: 1.15, sashO: RIBBON(2, 1)}),
        ],
      },
      {
        s: [36.98, 43.40],
        bands: [[3.25, C.plinth], [99, C.stone]],
        wins: [
          {s: 40.2, w: 2.80, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(37.2, 43.1, 2, [R1, R2], 9.40, {margin: 0.45, winW: 1.15, sashO: RIBBON(2, 1)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fv = frontOutFn(src, fVervers);
      drawShopfrontBaseAt(tools, F, 20.3, 31.2, 3.30, C.stone, fv(25.7));
    },
  };

  // SW Zwanenburgwal 184 south flank (w04-215, 14.62 m)
  const fSouth: Front = {
    tag: 'w04-215',
    a: [-23.66, 21.93],
    b: [-11.48, 30.00],
    n: norm2(-0.5522, 0.8337),
    ownEdge: true,
    segs: [
      {
        s: [2.57, 14.62],
        bands: [[3.25, C.plinth], [99, C.stone]],
        wins: [
          {s: 8.5, w: 3.10, y: [0.35, 2.85], o: SHOP(3)},
          ...safeBayRow(5.1, 14.3, 3, [R1, R2, R3, R4, R5], 18.40, {margin: 0.45, winW: 1.35, sashO: RIBBON(2, 1)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fs = frontOutFn(src, fSouth);
      for (const y of [6.90, 9.85, 12.80]) {
        drawBalconyAt(tools, F, 9.8, y, 3.60, 0.90, C.stone, C.charcoal, fs(9.8));
      }
    },
  };

  // NE north side wing (w03-34, 23.13 m)
  const fNorth: Front = {
    tag: 'w03-34',
    a: [11.88, -4.03],
    b: [-7.26, -17.02],
    n: norm2(0.5614, -0.8275),
    ownEdge: true,
    segs: [
      {
        s: [0, 23.13],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 4.5, w: 2.60, y: [0.25, 2.85], o: SHOP(3)},
          {s: 19.0, w: 2.40, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(0.5, 11.2, 3, [R1, R2, R3], 16.90, {margin: 0.45, winW: 1.05, sashCols: 2}),
          ...safeBayRow(15.3, 22.8, 2, [R1, R2], 8.30, {margin: 0.40, winW: 1.00, sashCols: 2}),
        ],
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fZwan, fVervers, fSouth, fNorth],
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
