import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './amstel-84-94-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawCorniceAt,
  drawGableTrimAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  RG,
  safeBayRow,
  SHOP,
  type MultiPandSrc,
} from './ag03-north-kit';

/**
 * Amstel 84-94 (3 pands):
 * Dark charcoal 1744 canal row (#88-94) with classical stone stoops and bell gables,
 * culminating in ornate red-brick Amstel 84 with sandstone speklagen, stone pediment,
 * and pale-stuccoed ground floor portico.
 */
export function buildAmstel8494(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fAmstel: Front = {
    tag: 'w01-85',
    a: [6.86, 30.35],
    b: [3.57, -5.27],
    n: norm2(0.9957, -0.0922),
    ownEdge: true,
    segs: [
      // Amstel 94 (171129, s=0..7.21, yt=9.86): dark charcoal 3-storey canal house
      {
        s: [0, 7.21],
        bands: [[3.15, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 1.55, w: 1.40, y: [0.35, 2.85], o: DOOR(C.dark)},
          ...safeBayRow(2.40, 7.21, 2, [RG], 3.15, {margin: 0.45, winW: 1.00, sashCols: 2}),
          ...safeBayRow(0, 7.21, 3, [R1, R2], 9.75, {margin: 0.65, winW: 1.05, sashCols: 2}),
        ],
      },
      // Amstel 88-92 (178952, s=7.21..21.51, yt=10.10): twin dark charcoal canal facades
      {
        s: [7.21, 14.36],
        bands: [[3.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 10.78, w: 1.45, y: [0.40, 2.90], o: DOOR(C.dark)},
          ...safeBayRow(7.21, 9.80, 1, [RG], 3.15, {margin: 0.40, winW: 1.00, sashCols: 2}),
          ...safeBayRow(11.80, 14.36, 1, [RG], 3.15, {margin: 0.40, winW: 1.00, sashCols: 2}),
          ...safeBayRow(7.21, 14.36, 3, [R1, R2], 9.95, {margin: 0.65, winW: 1.05, sashCols: 2}),
        ],
      },
      {
        s: [14.36, 21.51],
        bands: [[3.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 16.05, w: 1.45, y: [0.40, 2.90], o: DOOR(C.dark)},
          {s: 19.35, w: 2.80, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(14.36, 21.51, 3, [R1, R2], 9.95, {margin: 0.65, winW: 1.05, sashCols: 2}),
        ],
      },
      // Amstel 84 south wing (178948, s=21.51..23.45, yt=9.85)
      {
        s: [21.51, 23.45],
        bands: [[3.15, C.stone], [99, C.red]],
        wins: [
          ...safeBayRow(21.51, 23.45, 1, [RG, R1, R2], 9.75, {margin: 0.35, winW: 0.85, sashCols: 2}),
        ],
      },
      // Amstel 84 ornate main facade (178948, s=23.45..31.71, yt=11.70)
      {
        s: [23.45, 31.71],
        bands: [[3.25, C.stone], [99, C.red]],
        wins: [
          {s: 27.58, w: 1.55, y: [0.45, 3.05], o: DOOR(C.dark)},
          ...safeBayRow(23.45, 26.60, 1, [RG], 3.25, {margin: 0.55, winW: 1.05, sashCols: 2}),
          ...safeBayRow(28.60, 31.71, 1, [RG], 3.25, {margin: 0.55, winW: 1.05, sashCols: 2}),
          ...safeBayRow(23.45, 31.71, 3, [R1, R2], 11.45, {margin: 0.80, winW: 1.15, sashCols: 2}),
        ],
      },
      // Amstel 84 north wing (178948, s=31.71..35.77, yt=9.68)
      {
        s: [31.71, 35.77],
        bands: [[3.25, C.stone], [99, C.red]],
        wins: [
          {s: 33.74, w: 2.30, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(31.71, 35.54, 2, [R1, R2], 9.55, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fa = frontOutFn(src, fAmstel);
      drawStoopAt(tools, F, 1.55, 1.75, 0.80, 1.35, true, fa(1.55));
      drawCorniceAt(tools, F, 0.10, 7.15, 9.25, 9.75, C.stone, 4, undefined, fa(3.60));
      drawStoopAt(tools, F, 10.78, 1.75, 0.85, 1.35, true, fa(10.78));
      drawCorniceAt(tools, F, 7.25, 14.30, 9.45, 9.95, C.stone, 4, undefined, fa(10.78));
      drawStoopAt(tools, F, 16.05, 1.75, 0.85, 1.35, true, fa(16.05));
      drawCorniceAt(tools, F, 14.40, 21.45, 9.45, 9.95, C.stone, 4, undefined, fa(17.90));
      drawStoopAt(tools, F, 27.58, 1.75, 0.95, 1.50, true, fa(27.58));
      drawPortalAt(tools, F, 27.58, 0.25, 3.15, 1.65, C.stone, fa(27.58));
      drawSpeklagenAt(tools, F, 23.50, 31.65, [4.2, 7.2, 10.2], C.stone, fa(27.58));
      drawCorniceAt(tools, F, 23.50, 31.65, 10.95, 11.55, C.stone, 4, undefined, fa(27.58));
    },
  };

  const fNorthEnd: Front = {
    tag: 'w02-355',
    a: [3.57, -5.27],
    b: [-2.10, -4.76],
    n: norm2(-0.0897, -0.996),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.68],
        bands: [[3.25, C.stone], [99, C.red]],
        wins: [
          ...safeBayRow(0.22, 5.68, 3, [RG, R1, R2], 9.55, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fn = frontOutFn(src, fNorthEnd);
      drawGableTrimAt(tools, F, 2.95, 9.65, 4.60, 14.10, C.stone, false, fn(2.95));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.charcoal);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fAmstel, fNorthEnd],
    wall: C.charcoal,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
