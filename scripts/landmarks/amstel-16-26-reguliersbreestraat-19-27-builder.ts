import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './amstel-16-26-reguliersbreestraat-19-27-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawBalconyAt,
  drawCanopyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
  drawPilastersAt,
  drawSpeklagenAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  RG,
  safeBayRow,
  SHOP,
  type MultiPandSrc,
} from './ag03-north-kit';

/**
 * Amstel 16-26 & Reguliersbreestraat 19-27 (11 pands):
 * Grand cream stuccoed Amstel 20-22 hotel mansion with twin cantilevered stone balconies,
 * red-brick Amstel 18 with stone bands, dark #16 & #26 bell gables, brown brick #24,
 * and curved Reguliersbreestraat 19-27 retail row (Dunkin' Donuts corner & stone facades).
 */
export function buildAmstel1626Reguliersbreestraat1927(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fAmstelW: Front = {
    tag: 'w02-8',
    a: [17.76, 0.13],
    b: [-2.25, -2.68],
    n: norm2(0.1391, -0.9903),
    ownEdge: true,
    segs: [
      // Amstel 20-22 (p4, s=0..10.25): grand cream mansion with balconies & arched shopfront
      {
        s: [0, 10.25],
        bands: [[3.85, C.stone], [99, C.stone]],
        wins: [
          {s: 3.15, w: 1.05, y: [0.25, 3.25], o: DOOR(C.dark)},
          {s: 6.45, w: 4.10, y: [0.35, 3.45], o: SHOP(3, C.dark)},
          {s: 9.35, w: 0.95, y: [0.25, 3.25], o: DOOR(C.dark)},
          ...safeBayRow(1.49, 10.25, 4, [[4.65, 6.95], [7.65, 9.75], [10.45, 12.25], [13.05, 14.65]], 21.0, {margin: 0.65, winW: 1.15, sashCols: 2}),
        ],
      },
      // Amstel 18 (p2, s=10.25..15.10): red-brown brick with white stone ground floor
      {
        s: [10.25, 15.10],
        bands: [[3.45, C.stone], [99, C.red]],
        wins: [
          {s: 12.62, w: 3.30, y: [0.25, 3.05], o: SHOP(3)},
          ...safeBayRow(10.25, 15.00, 3, [R1, R2, R3], 13.60, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      // Amstel 16 (p0, s=15.10..20.21): dark charcoal 3-bay house
      {
        s: [15.10, 20.21],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 17.49, w: 3.20, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(15.23, 19.76, 3, [R1, R2, R3], 12.25, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fa = frontOutFn(src, fAmstelW);
      drawPilastersAt(tools, F, [1.8, 4.4, 7.3, 9.9], 4.20, 15.20, 0.24, C.stone, fa(5.8));
      drawBalconyAt(tools, F, 5.85, 7.25, 3.85, 0.85, C.stone, C.stone, fa(5.85));
      drawBalconyAt(tools, F, 5.85, 12.65, 3.85, 0.85, C.stone, C.stone, fa(5.85));
      drawCorniceAt(tools, F, 1.55, 10.20, 15.25, 15.95, C.stone, 6, undefined, fa(5.85));
      drawSpeklagenAt(tools, F, 10.30, 14.95, [4.1, 7.1, 10.1], C.stone, fa(12.62));
      drawGableTrimAt(tools, F, 12.62, 13.70, 3.80, 16.30, C.stone, true, fa(12.62));
      drawCorniceAt(tools, F, 15.30, 19.70, 11.75, 12.30, C.stone, 3, undefined, fa(17.5));
    },
  };

  const fAmstelE: Front = {
    tag: 'w05-6',
    a: [30.96, 1.44],
    b: [18.50, 0.13],
    n: norm2(0.1046, -0.9945),
    ownEdge: true,
    segs: [
      // Amstel 26 (p10, s=0.28..6.28, st=8.08): dark charcoal low house
      {
        s: [0.28, 6.28],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 2.05, w: 1.85, y: [0.25, 2.85], o: SHOP(2)},
          {s: 4.55, w: 1.85, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(0.28, 6.28, 3, [R1], 8.0, {margin: 0.55, winW: 1.05, sashCols: 2}),
        ],
      },
      // Amstel 24 (p6, s=6.34..12.53): brown brick 4-storey
      {
        s: [6.34, 12.53],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 9.43, w: 4.30, y: [0.25, 2.95], o: SHOP(4)},
          ...safeBayRow(6.34, 12.53, 3, [R1, R2, R3], 15.20, {margin: 0.55, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fe = frontOutFn(src, fAmstelE);
      drawGableTrimAt(tools, F, 3.28, 8.15, 3.80, 11.40, C.stone, true, fe(3.28));
      drawCorniceAt(tools, F, 6.40, 12.45, 14.55, 15.20, C.stone, 4, 9.43, fe(9.43));
    },
  };

  const fReguliers: Front = {
    tag: 'w01-206',
    a: [-9.75, 18.97],
    b: [22.15, 34.32],
    n: norm2(-0.4336, 0.9011),
    ownEdge: true,
    segs: [
      // #19 (p1, s=0..5.13): dark charcoal
      {
        s: [0, 5.13],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 2.56, w: 3.45, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(0, 5.13, 2, [R1, R2, R3, R4], 17.0, {margin: 0.55, winW: 1.10, sashCols: 2}),
        ],
      },
      // #21 (p3, s=5.13..21.73): pale cream curved retail block (Dunkin' Donuts)
      {
        s: [5.13, 14.75],
        bands: [[3.45, C.charcoal], [99, C.stone]],
        wins: [
          {s: 9.94, w: 7.40, y: [0.25, 3.10], o: SHOP(6)},
          ...safeBayRow(5.13, 14.75, 5, [R1, R2, R3], 12.70, {margin: 0.65, winW: 1.15, sashCols: 2}),
        ],
      },
      {
        s: [14.75, 21.73],
        bands: [[3.45, C.charcoal], [99, C.stone]],
        wins: [
          {s: 18.24, w: 5.10, y: [0.25, 3.10], o: SHOP(4)},
          ...safeBayRow(14.75, 21.73, 3, [R1, R2, R3, R4], 16.95, {margin: 0.65, winW: 1.15, sashCols: 2}),
        ],
      },
      // #25 (p5, s=21.73..27.21): cream/stone facade
      {
        s: [21.73, 27.21],
        bands: [[3.35, C.charcoal], [99, C.stone]],
        wins: [
          {s: 24.47, w: 3.80, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(21.73, 27.21, 3, [R1, R2, R3], 13.0, {margin: 0.50, winW: 1.05, sashCols: 2}),
        ],
      },
      // #27 (p7, s=27.21..35.40): dark charcoal corner
      {
        s: [27.21, 35.40],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 31.39, w: 5.80, y: [0.25, 2.95], o: SHOP(4)},
          ...safeBayRow(27.45, 35.34, 4, [R1, R2, R3, R4], 16.70, {margin: 0.60, winW: 1.10, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fr = frontOutFn(src, fReguliers);
      drawCanopyAt(tools, F, 11.50, 3.25, 12.20, 0.90, C.charcoal, 'gold', fr(11.50));
      drawCorniceAt(tools, F, 5.20, 21.65, 15.95, 16.55, C.stone, 8, undefined, fr(13.4));
      drawCorniceAt(tools, F, 27.50, 35.25, 15.95, 16.55, C.stone, 4, undefined, fr(31.4));
    },
  };

  const fSteeg: Front = {
    tag: 'w03-105',
    a: [26.28, 18.99],
    b: [30.96, 1.66],
    n: norm2(0.9654, 0.2607),
    segs: [
      {
        s: [0, 9.79],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 6.04, w: 4.50, y: [0.25, 2.95], o: SHOP(4)},
          ...safeBayRow(2.29, 9.79, 4, [R1, R2, R3], 13.35, {margin: 0.55, winW: 1.00, sashCols: 2}),
        ],
      },
      {
        s: [9.79, 17.95],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 14.19, w: 4.50, y: [0.25, 2.95], o: SHOP(4)},
          ...safeBayRow(10.52, 17.87, 3, [RG, R1], 8.65, {margin: 0.55, winW: 1.00, sashCols: 2}),
        ],
      },
    ],
  };

  const fSteegS: Front = {
    tag: 'w04-105',
    a: [22.15, 34.32],
    b: [26.21, 19.10],
    n: norm2(0.9662, 0.2577),
    segs: [
      {
        s: [0, 15.75],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 4.50, w: 4.80, y: [0.25, 2.95], o: SHOP(4)},
          {s: 11.50, w: 4.80, y: [0.25, 2.95], o: SHOP(4)},
          ...safeBayRow(0.36, 15.52, 6, [R1, R2, R3, R4], 16.40, {margin: 0.75, winW: 1.10, sashCols: 2}),
        ],
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fAmstelW, fAmstelE, fReguliers, fSteeg, fSteegS],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 17.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
