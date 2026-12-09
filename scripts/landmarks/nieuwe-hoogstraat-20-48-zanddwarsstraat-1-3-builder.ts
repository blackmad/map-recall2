import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './nieuwe-hoogstraat-20-48-zanddwarsstraat-1-3-footprints.json';
import {
  bayRow,
  C,
  defaultZuiderkerkZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawGablePeakAt,
  drawSpeklagenAt,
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
 * Nieuwe Hoogstraat 20-48 & Zanddwarsstraat 1-3 (11 pands):
 * - North Nieuwe Hoogstraat streetfront (#20 curved-window brick house, #22 black stepped/spout-gabled
 *   house over red Diabolo shopfront `w02-24`, #24-#44 historic shopfronts & 1980s corner infill
 *   `w04-24`, and #48 white arched modernist Sint Antoniesbreestraat corner `w05-107`).
 * - East Sint Antoniesbreestraat / metro-plaza block (`1627`, `w07-199`).
 * - South Zuiderkerkhof brick & sandstone-quoined wall with green double doors (`w01-209`).
 */
export function buildNieuweHoogstraat2048Zanddwarsstraat13(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // North Nieuwe Hoogstraat streetfront (#20 West -> #48 / Sint Antoniesbreestraat East)
  const fNHoog: Front = {
    tag: 'w02-24',
    a: [-0.58, -7.97],
    b: [45.21, 14.03],
    n: norm2(0.4330, -0.9014),
    ownEdge: true,
    segs: [
      // #20 (2245: s 0..5.47, y=16.8): curved-window brown brick over dark shopfront
      shopSeg(0.10, 5.47, [[3.55, C.charcoal], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, shopCols: 2, shopBack: C.dark, winW: 0.90,
      }),
      // #22 (8158: s 5.56..10.34, y=15.0): black-painted brick stepped/spout-gable house over red shopfront
      shopSeg(5.56, 10.34, [[3.55, C.red], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, shopCols: 2, shopBack: C.dark, winW: 0.88,
      }),
      // #24-#26 (8157: s 10.34..15.38, y=11.6..14.0): dark shopfront + brick upper
      shopSeg(10.34, 15.38, [[3.55, C.charcoal], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 1, shopCols: 2, shopBack: C.dark, winW: 0.95,
      }),
      // #28-#42 (2328..8156: s 15.38..39.57, y=12.2..16.3): brown brick historic strip + striped shutters
      shopSeg(15.38, 24.69, [[3.45, C.stone], [99, C.brick]], [R1, R2, R3], {
        nBays: 4, doorIdx: 0, shopCols: 3, shopBack: C.dark, winW: 0.95,
      }),
      shopSeg(24.69, 33.40, [[3.45, C.charcoal], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, shopCols: 2, shopBack: C.dark, winW: 0.95,
      }),
      // #48 / corner (1627: s 39.57..49.48, y=15.7..16.6): bright white corner shopfront & upper glazing
      {
        s: [39.57, 49.48],
        bands: [[3.65, C.stone], [99, C.stone]],
        wins: [
          {s: 42.20, w: 3.10, y: [0.20, 3.05], o: SHOP(3, C.dark)},
          {s: 47.00, w: 2.80, y: [0.20, 3.05], o: SHOP(2, C.dark)},
          ...bayRow(40.00, 49.00, 4, [R1, R2], {margin: 0.45, winW: 1.25}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNHoog);
      drawCorniceAt(tools, F, 0.40, 5.15, 11.40, 12.10, C.stone, 3, undefined, fl(2.7));
      drawGablePeakAt(tools, F, 7.95, 10.45, 3.20, 1.55, C.stone, fl(7.95));
      drawCorniceAt(tools, F, 15.75, 29.20, 10.40, 11.00, C.stone, 5, undefined, fl(22.5));
    },
  };

  // East Sint Antoniesbreestraat / metro-plaza block (1627: w05-107 + w07-199)
  const fEast: Front = {
    tag: 'w05-107',
    a: [45.60, 13.29],
    b: [48.32, 54.98],
    n: norm2(0.9979, -0.0650),
    ownEdge: true,
    segs: [
      {
        s: [1.30, 6.40],
        bands: [[3.65, C.stone], [99, C.stone]],
        wins: [
          {s: 3.80, w: 2.60, y: [0.20, 3.05], o: SHOP(2, C.dark)},
          ...bayRow(1.60, 6.10, 2, [R1, R2], {margin: 0.45, winW: 1.15}),
        ],
      },
      {
        s: [6.40, 40.50],
        bands: [[3.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 12.00, w: 3.60, y: [0.20, 2.95], o: SHOP(3, C.dark)},
          {s: 26.00, w: 3.60, y: [0.20, 2.95], o: SHOP(3, C.dark)},
          ...bayRow(7.00, 40.00, 9, [R1, R2, R3], {margin: 0.55, winW: 1.35}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEast);
      drawBalconyAt(tools, F, 12.50, 4.10, 3.20, 0.85, C.stone, C.dark, fl(12.5));
      drawBalconyAt(tools, F, 28.00, 7.20, 3.20, 0.85, C.stone, C.dark, fl(28.0));
    },
  };

  // South Zuiderkerkhof quoined brick wall & green coach doors (w01-209)
  const fSouth: Front = {
    tag: 'w01-209',
    a: [15.64, 19.51],
    b: [-9.21, 5.04],
    n: norm2(-0.5033, 0.8641),
    ownEdge: true,
    segs: [{
      s: [15.30, 27.54],
      bands: [[1.05, C.plinth], [99, C.red]],
      wins: [
        {s: 18.20, w: 2.25, y: [0.15, 2.85], o: DOOR(C.copper)},
        {s: 23.20, w: 2.25, y: [0.15, 2.85], o: DOOR(C.copper)},
        ...bayRow(15.80, 27.10, 4, [R1, R2], {margin: 0.55, winW: 1.15}),
      ],
    }],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth);
      drawSpeklagenAt(tools, F, 15.50, 27.30, [4.05, 7.45], C.stone, fl(21.4));
    },
  };

  // West Zanddwarsstraat 1-3 flank (w03-300)
  const fWest: Front = {
    tag: 'w03-300',
    a: [-8.79, 6.23],
    b: [-0.58, -7.97],
    n: norm2(-0.8659, -0.5002),
    ownEdge: true,
    segs: [{
      s: [0.10, 3.10],
      bands: [[3.45, C.stone], [99, C.brick]],
      wins: bayRow(0.40, 2.80, 1, [R1, R2], {margin: 0.35, winW: 1.15}),
    }],
  };

  const {isPlain, zoneForWall} = defaultZuiderkerkZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fNHoog, fEast, fSouth, fWest]),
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
