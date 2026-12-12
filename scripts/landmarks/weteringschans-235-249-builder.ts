import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './weteringschans-235-249-footprints.json';
import {
  bayRow,
  C,
  defaultDenTexZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerAt,
  drawGablePeakAt,
  drawOrielAt,
  drawSpeklagenAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareDenTexShell,
  R1,
  R2,
  R3,
  RG_ST,
  RG_STOOP,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah07-west-kit';

/**
 * Weteringschans 235-249 (8 pands, 1870-1877):
 * - #235-237: brown-brick townhouses with #237 white-framed shopfront & twin dormers
 * - #239-241: red-brown brick with stone speklagen, raised portico gablet & stone balustrade balconies
 * - #243-245: charcoal-painted brick with rusticated souterrains, stone speklagen & bay windows
 * - #247-249: brown-red brick with projecting 1st-floor wooden oriels & mansard dormers.
 */
export function buildWeteringschans235249(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  const fStreet: Front = {
    tag: 'w03-185',
    a: [-4.69, 9.34],
    b: [45.69, 14.46],
    n: norm2(-0.0981, 0.9952),
    ownEdge: true,
    segs: [
      // #235 (0..6.4)
      houseSeg(0.00, 6.40, [[0.85, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.25, 3.05], winW: 1.05,
      }),
      // #237 (6.4..14.0) white-framed shopfront
      {
        s: [6.40, 14.00],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 7.45, w: 0.95, y: [0.20, 3.05], o: DOOR(C.frame)},
          {s: 10.60, w: 3.60, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          ...bayRow(6.90, 13.50, 3, [R1, R2], {margin: 0.35, winW: 1.15, sashO: SASH(2)}),
        ],
      },
      // #239-241 (14.0..25.8) red-brown brick + raised stoops
      houseSeg(14.00, 19.90, [[0.95, C.plinth], [99, C.red]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: RG_STOOP, doorY: [1.10, 3.45], winW: 1.05,
      }),
      houseSeg(19.90, 25.80, [[0.95, C.plinth], [99, C.red]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [1.10, 3.45], winW: 1.05,
      }),
      // #243-245 (25.8..38.0) charcoal brick
      houseSeg(25.80, 32.00, [[1.05, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: RG_STOOP, doorY: [1.10, 3.45], winW: 1.05,
      }),
      houseSeg(32.00, 38.00, [[1.05, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [1.10, 3.45], winW: 1.05,
      }),
      // #247-249 (38.0..50.64) brown-red brick + oriels
      houseSeg(38.00, 44.30, [[0.95, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: RG_STOOP, doorY: [1.10, 3.45], winW: 1.05,
      }),
      houseSeg(44.30, 50.64, [[0.95, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [1.10, 3.45], winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fStreet);
      drawCorniceAt(tools, F, 0.00, 14.00, 10.60, 11.10, C.frame, 4, undefined, fl(7.0));
      drawDormerAt(tools, F, 3.20, 11.40, 1.55, 1.45, 0.90, C.frame, C.flatRoof, fl(3.20) - 0.35);
      drawDormerAt(tools, F, 10.20, 11.40, 1.55, 1.45, 0.90, C.frame, C.flatRoof, fl(10.20) - 0.35);
      drawSpeklagenAt(tools, F, 14.15, 50.45, [3.65, 6.65, 9.55], C.stone, fl(32.0));
      drawStoopAt(tools, F, 19.00, 1.35, 1.05, 0.90, true, fl(19.00));
      drawStoopAt(tools, F, 20.80, 1.35, 1.05, 0.90, true, fl(20.80));
      drawGablePeakAt(tools, F, 20.80, 3.65, 1.65, 1.25, C.stone, fl(20.80));
      drawBalconyAt(tools, F, 16.50, 4.05, 1.85, 0.75, C.stone, fl(16.50));
      drawBalconyAt(tools, F, 23.40, 4.05, 1.85, 0.75, C.stone, fl(23.40));
      drawStoopAt(tools, F, 31.10, 1.35, 1.05, 0.90, true, fl(31.10));
      drawStoopAt(tools, F, 32.90, 1.35, 1.05, 0.90, true, fl(32.90));
      drawOrielAt(tools, F, 28.40, 4.00, 1.85, 2.45, 0.75, C.walnut, fl(28.40));
      drawOrielAt(tools, F, 35.50, 4.00, 1.85, 2.45, 0.75, C.frame, fl(35.50));
      drawStoopAt(tools, F, 43.40, 1.35, 1.05, 0.90, true, fl(43.40));
      drawStoopAt(tools, F, 45.20, 1.35, 1.05, 0.90, true, fl(45.20));
      drawOrielAt(tools, F, 40.60, 4.00, 1.85, 2.45, 0.75, C.walnut, fl(40.60));
      drawOrielAt(tools, F, 47.80, 4.00, 1.85, 2.45, 0.75, C.frame, fl(47.80));
      drawCorniceAt(tools, F, 14.00, 50.64, 10.60, 11.15, C.frame, 12, undefined, fl(32.0));
    },
  };

  const fWest: Front = {
    tag: 'w01-276',
    a: [-3.76, -0.06],
    b: [-4.54, 7.81],
    n: norm2(-0.9951, -0.0988),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 7.91],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: bayRow(0.90, 7.00, 2, [RG_ST, R1, R2], {margin: 0.45, winW: 1.05, sashO: SASH(2)}),
      },
    ],
  };

  const fEast: Front = {
    tag: 'w02-96',
    a: [45.69, 14.46],
    b: [46.86, 2.68],
    n: norm2(0.9951, 0.0987),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 11.84],
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: bayRow(1.00, 10.80, 3, [RG_ST, R1, R2], {margin: 0.45, winW: 1.05, sashO: SASH(2)}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fStreet, fWest, fEast]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 13.8,
    setbackColour: C.slate,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.slate : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
