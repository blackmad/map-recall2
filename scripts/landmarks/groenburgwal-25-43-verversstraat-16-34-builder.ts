import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './groenburgwal-25-43-verversstraat-16-34-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawCorniceAt,
  drawGableTrimAt,
  drawLoftStripAt,
  drawShopfrontBaseAt,
  drawSpeklagenAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  RG,
  safeBayRow,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './af08-south-kit';

/**
 * Groenburgwal 25-43 & Verversstraat 16-34 (13 panden):
 * 1711 brown-brick warehouse (#25) with central stacked loft doors, sandstone-speklagen canal
 * houses (#27-31), tall spout-gabled #33 with white central loft strip, #35-39 canal houses,
 * and 1918 #41-43 corner with grey souterrain, stone stoops and gable plaque.
 */
export function buildGroenburgwal2543Verversstraat1634(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // NW Groenburgwal quay (w03-300, 54.71 m)
  const fGroen: Front = {
    tag: 'w03-300',
    a: [20.80, -47.42],
    b: [-6.48, 0.01],
    n: norm2(-0.8668, -0.4986),
    ownEdge: true,
    segs: [
      // #25 (p2, s=0..5.71, stepTop=9.87..10.30): 1711 warehouse
      {
        s: [0, 5.71],
        bands: [[99, C.brick]],
        wins: [
          {s: 2.85, w: 1.75, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 1.00, w: 0.78, y: RG, o: SASH(1)},
          {s: 4.70, w: 0.78, y: RG, o: SASH(1)},
          ...[1.00, 4.70].flatMap(s => [R1, R2].map(y => ({s, w: 0.78, y, o: SASH(2)}))),
        ],
      },
      // #27 (p3, s=5.71..11.37, stepTop=9.96..12.11): brown brick with sandstone speklagen
      {
        s: [5.71, 11.37],
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 6.75, w: 0.90, y: [0.85, 3.15], o: DOOR(C.dark)},
          {s: 8.55, w: 0.95, y: [0.95, 3.25], o: SASH(2)},
          {s: 10.35, w: 0.95, y: [0.95, 3.25], o: SASH(2)},
          ...safeBayRow(5.71, 11.37, 3, [R1, R2], 9.85, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
      // #29 (p4, s=11.37..17.12, yt=17.20): tall brick spout gable with central loft strip & white shop base
      {
        s: [11.37, 17.12],
        bands: [[3.20, C.stone], [99, C.red]],
        wins: [
          {s: 12.30, w: 0.90, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 14.95, w: 2.95, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(11.37, 17.12, 3, [R1, R2, R3], 13.00, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      // #31-33 (p5, p6, s=17.12..28.40, stepTop=8.90..11.28)
      {
        s: [17.12, 22.80],
        bands: [[3.20, C.stone], [99, C.brick]],
        wins: [
          {s: 18.10, w: 0.90, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 20.60, w: 2.80, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(17.12, 22.80, 3, [R1, R2], 10.20, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [22.80, 28.40],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 23.80, w: 0.90, y: [0.85, 3.15], o: DOOR(C.dark)},
          {s: 25.60, w: 0.95, y: [0.95, 3.25], o: SASH(2)},
          {s: 27.40, w: 0.95, y: [0.95, 3.25], o: SASH(2)},
          ...safeBayRow(22.80, 28.40, 3, [R1, R2], 10.80, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
      // #35-39 (p8, p9, p10, s=28.40..45.50)
      {
        s: [28.40, 31.37],
        bands: [[0.95, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 29.20, w: 0.90, y: [0.85, 3.15], o: DOOR(C.dark)},
          ...safeBayRow(30.00, 31.25, 1, [[1.05, 3.20], R1, R2], 9.80, {margin: 0.25, winW: 0.85, sashCols: 2}),
        ],
      },
      {
        s: [34.27, 39.91],
        bands: [[3.20, C.stone], [99, C.red]],
        wins: [
          {s: 35.30, w: 0.90, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 37.80, w: 2.60, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(34.35, 39.85, 3, [R1, R2, R3], 11.70, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [39.91, 45.50],
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 40.90, w: 0.90, y: [0.85, 3.15], o: DOOR(C.dark)},
          ...safeBayRow(41.80, 45.40, 2, [[1.05, 3.20], R1, R2, R3], 11.70, {margin: 0.35, winW: 0.88, sashCols: 2}),
        ],
      },
      // #41-43 (p0, s=46.30..54.71, yt=19.91): 1918 tall corner canal building
      {
        s: [46.30, 54.71],
        bands: [[1.05, C.plinth], [99, C.brick]],
        wins: [
          {s: 50.50, w: 1.45, y: [1.05, 3.45], o: DOOR(C.dark)},
          ...safeBayRow(46.40, 49.40, 1, [[1.10, 3.40]], 3.60, {margin: 0.35, winW: 1.05, sashCols: 2}),
          ...safeBayRow(51.60, 54.60, 1, [[1.10, 3.40]], 3.60, {margin: 0.35, winW: 1.05, sashCols: 2}),
          ...safeBayRow(46.40, 54.65, 3, [R1, R2, R3, R4], 18.80, {margin: 0.60, winW: 1.15, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fo = frontOutFn(src, fGroen);
      drawLoftStripAt(tools, F, 2.85, 3.55, 9.55, 1.00, C.stone, C.charcoal, fo(2.85));
      drawGableTrimAt(tools, F, 2.85, 9.95, 4.10, 13.40, C.stone, false, fo(2.85));
      drawSpeklagenAt(tools, F, 5.80, 11.25, [4.0, 6.9, 9.7], C.stone, fo(8.5));
      drawCorniceAt(tools, F, 5.80, 11.25, 11.60, 12.05, C.stone, 3, undefined, fo(8.5));
      drawShopfrontBaseAt(tools, F, 11.45, 17.05, 3.25, C.stone, fo(14.2));
      drawLoftStripAt(tools, F, 14.25, 3.55, 13.00, 1.00, C.stone, C.charcoal, fo(14.25));
      drawGableTrimAt(tools, F, 14.25, 13.10, 4.40, 16.80, C.stone, true, fo(14.25));
      drawShopfrontBaseAt(tools, F, 17.20, 22.70, 3.25, C.stone, fo(19.9));
      drawCorniceAt(tools, F, 22.90, 28.30, 10.75, 11.20, C.stone, 3, 25.6, fo(25.6));
      drawCorniceAt(tools, F, 34.30, 39.80, 11.55, 11.95, C.stone, 3, undefined, fo(37.0));
      drawStoopAt(tools, F, 50.50, 1.85, 0.95, 1.35, true, fo(50.50));
      drawCorniceAt(tools, F, 46.40, 54.60, 18.60, 19.15, C.stone, 4, 50.5, fo(50.5));
    },
  };

  // SW Groenburgwal 41-43 south flank (w02-210, 13.65 m)
  const fGroen41South: Front = {
    tag: 'w02-210',
    a: [-7.19, 0.90],
    b: [4.31, 8.25],
    n: norm2(-0.5380, 0.8429),
    ownEdge: true,
    segs: [
      {
        s: [0, 13.65],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 4.50, w: 1.00, y: [1.10, 3.50], o: DOOR(C.dark)},
          {s: 8.60, w: 1.00, y: [1.10, 3.50], o: DOOR(C.dark)},
          {s: 2.30, w: 1.10, y: [1.25, 3.50], o: SASH(2)},
          {s: 6.55, w: 1.10, y: [1.25, 3.50], o: SASH(2)},
          {s: 11.10, w: 1.10, y: [1.25, 3.50], o: SASH(2)},
          ...safeBayRow(0.5, 13.2, 5, [R1, R2, R3, R4], 17.50, {margin: 0.65, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fs = frontOutFn(src, fGroen41South);
      drawStoopAt(tools, F, 4.50, 1.75, 1.00, 1.35, true, fs(4.50));
      drawStoopAt(tools, F, 8.60, 1.75, 1.00, 1.35, true, fs(8.60));
      // Stone plaque between upper windows
      slab(tools, F.f, 6.55, 6.75, 0.85, 0.65, 0.14, C.stone, fs(6.55) - 0.04);
      drawCorniceAt(tools, F, 0.4, 13.2, 17.30, 17.75, C.stone, 5, undefined, fs(6.8));
    },
  };

  // SE Verversstraat 16-34 front (w01-124, 76.91 m)
  const fVervers: Front = {
    tag: 'w01-124',
    a: [2.88, 21.19],
    b: [46.94, -41.85],
    n: norm2(0.8196, 0.5729),
    ownEdge: true,
    segs: [
      {
        s: [0, 11.32],
        bands: [[0.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 2.8, w: 1.05, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 8.8, w: 1.05, y: [0.20, 2.75], o: DOOR(C.dark)},
          ...safeBayRow(0.3, 11.1, 4, [RG, R1, R2], 9.40, {margin: 0.40, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [11.32, 22.65],
        bands: [[0.55, C.plinth], [99, C.stone]],
        wins: [
          {s: 16.5, w: 1.25, y: [0.20, 2.80], o: DOOR(C.dark)},
          ...safeBayRow(11.5, 22.4, 4, [RG, R1], 8.20, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [23.21, 33.61],
        bands: [[0.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 26.2, w: 1.15, y: [0.20, 2.80], o: DOOR(C.dark)},
          {s: 30.8, w: 1.15, y: [0.20, 2.80], o: DOOR(C.dark)},
          ...safeBayRow(23.4, 33.4, 4, [RG, R1, R2, R3], 13.80, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [45.51, 57.12],
        bands: [[99, C.stone]],
        wins: safeBayRow(45.7, 56.9, 4, [RG, R1], 7.40, {margin: 0.45, winW: 0.95, sashCols: 2}),
      },
      {
        s: [57.12, 68.54],
        bands: [[0.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 60.0, w: 1.00, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 65.5, w: 1.00, y: [0.20, 2.75], o: DOOR(C.dark)},
          ...safeBayRow(57.3, 68.3, 4, [RG, R1, R2], 12.10, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [68.98, 76.91],
        bands: [[0.55, C.plinth], [99, C.red]],
        wins: [
          {s: 71.5, w: 1.15, y: [0.20, 2.80], o: DOOR(C.dark)},
          ...safeBayRow(69.2, 76.7, 3, [RG, R1, R2, R3], 16.50, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fv = frontOutFn(src, fVervers);
      drawCorniceAt(tools, F, 23.3, 33.5, 13.90, 14.35, C.stone, 4, undefined, fv(28.4));
      drawCorniceAt(tools, F, 57.2, 62.8, 11.80, 12.25, C.stone, 3, undefined, fv(60.0));
      drawCorniceAt(tools, F, 69.1, 76.8, 16.50, 17.00, C.stone, 3, undefined, fv(73.0));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fGroen, fGroen41South, fVervers],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
  // Seal vertical pand-junction slit at east Verversstraat corner seam (covers u=0.25 & u=0.75)
  b.add(new T.BoxGeometry(0.65, 0.06, 0.65), C.brick, 42.18, 4.27, -35.23, 0);
  b.add(new T.BoxGeometry(0.65, 0.06, 0.65), C.brick, 42.18, 12.82, -35.23, 0);
}
