import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './noorderdwarsstraat-1-11-noorderstraat-61-69-footprints.json';
import {
  C,
  defaultWeteringZone,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerAt,
  drawGableTrimAt,
  drawPortalAt,
  drawStepGableAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  shopSeg,
  type MultiPandSrc,
} from './ah03-ne-kit';

/**
 * Noorderdwarsstraat 1-11 & Noorderstraat 61-69 (10 pands):
 * Weteringbuurt corner ensemble: Noorderdwarsstraat 3-9-2 including #7-H deep charcoal house
 * with stone stoop and #9-2 red-brick facade with ochre frieze & wrought balconies, white stuccoed
 * corner block #11 turning into Noorderstraat 61-69 historic brown-brick weaver houses (#65 paired
 * portal stoop, #67 1694 stepped cottage, #69-1 white timber shopfront).
 */
export function buildNoorderdwarsstraat111Noorderstraat6169(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // West Noorderdwarsstraat front (N->S: #3 -> #5-H -> #7-H -> #9-2 -> #11)
  const fDwars: Front = {
    tag: 'w02-283',
    a: [-6.92, -25.47],
    b: [-14.45, 7.77],
    n: norm2(-0.9752, -0.2212),
    ownEdge: true,
    segs: [
      // Noorderdwarsstraat 3 (s 0..9.40, y=1721, yt=11.26)
      houseSeg(0.00, 9.40, [[1.25, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [1.45, 3.65], doorY: [1.35, 3.65], winW: 1.05,
      }),
      // Noorderdwarsstraat 5-H (s 10.11..14.55, y=1708, yt=13.25)
      houseSeg(10.11, 14.55, [[1.30, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 1, groundY: [1.45, 3.70], doorY: [1.35, 3.70], winW: 1.00,
      }),
      // Noorderdwarsstraat 7-H (s 14.55..21.03, y=1739, yt=16.31, step=13.24): charcoal + stoop
      houseSeg(14.55, 21.03, [[1.35, C.plinth], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: [1.50, 3.80], doorY: [1.40, 3.80], winW: 1.05,
      }),
      // Noorderdwarsstraat 9-2 (s 21.03..26.06, y=1802, yt=17.46, step=12.22): red brick + wrought balconies
      houseSeg(21.03, 26.06, [[1.30, C.plinth], [3.65, C.red], [4.15, C.tile], [99, C.red]], [R1, R2, [9.75, 11.45]], {
        nBays: 2, doorIdx: 1, groundY: [1.45, 3.55], doorY: [1.40, 3.55], winW: 1.05,
      }),
      // Noorderdwarsstraat 11 (s 27.07..34.08, y=1940, yt=18.68, step=13.45): white stucco corner
      shopSeg(27.07, 34.08, [[99, C.stone]], [R1, R2, R3], {
        nUpper: 3, sideDoorS: 27.95, shopY: [0.45, 2.95], winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fDwars);
      drawStoopAt(tools, F, 1.30, 1.20, 1.00, 0.85, true, fl(1.30));
      drawCorniceAt(tools, F, 0.10, 9.30, 10.75, 11.20, C.stone, 4, undefined, fl(4.70));

      drawStoopAt(tools, F, 13.55, 1.25, 1.00, 0.85, true, fl(13.55));
      drawCorniceAt(tools, F, 10.20, 14.45, 12.75, 13.20, C.stone, 2, undefined, fl(12.33));

      drawStoopAt(tools, F, 20.05, 1.30, 1.05, 0.85, true, fl(20.05));
      drawPortalAt(tools, F, 20.05, 1.40, 1.25, 2.55, C.stone, fl(20.05));
      drawCorniceAt(tools, F, 14.65, 20.95, 12.75, 13.20, C.stone, 3, undefined, fl(17.79));

      drawStoopAt(tools, F, 24.95, 1.25, 1.00, 0.85, true, fl(24.95));
      drawBalconyAt(tools, F, 22.45, 3.85, 2.15, 0.70, C.stone, C.charcoal, fl(22.45));
      drawBalconyAt(tools, F, 22.45, 7.10, 2.15, 0.70, C.stone, C.charcoal, fl(22.45));
      drawCorniceAt(tools, F, 21.15, 25.95, 11.75, 12.20, C.stone, 3, undefined, fl(23.55));

      drawCorniceAt(tools, F, 27.15, 34.00, 12.95, 13.40, C.stone, 3, undefined, fl(30.58));
      drawDormerAt(tools, F, 30.58, 13.95, 1.45, 1.30, 0.90, C.stone, C.flatRoof, fl(30.58) - 0.35);
    },
  };

  // South Noorderstraat front (W->E: #11 corner -> #61 -> #63 -> #65-H -> #67 -> #69-1)
  const fNoorder: Front = {
    tag: 'w01-193',
    a: [-14.21, 8.03],
    b: [14.59, 14.75],
    n: norm2(-0.2270, 0.9739),
    ownEdge: true,
    segs: [
      // Noorderdwarsstraat 11 south corner (s 0..9.14, y=1940, yt=13.16): white stucco
      houseSeg(0.00, 9.14, [[99, C.stone]], [R1, R2, R3], {
        nBays: 4, doorIdx: 3, groundY: [0.65, 3.15], doorY: [0.25, 3.15], winW: 1.05,
      }),
      // Noorderstraat 61 (s 9.14..13.04, y=1713, yt=12.77): brown brick + wide white window
      shopSeg(9.14, 13.04, [[99, C.brick]], [R1, R2], {
        nUpper: 2, sideDoorS: 12.35, shopY: [0.50, 2.85], winW: 0.95,
      }),
      // Noorderstraat 63 (s 14.19..16.43, y=1705, yt=11.65)
      houseSeg(14.19, 16.43, [[1.20, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: [1.40, 3.45], doorY: [1.30, 3.45], winW: 0.75,
      }),
      // Noorderstraat 65-H (s 16.93..21.87, y=1711, yt=13.88, step=10.26): paired stoop portal
      houseSeg(16.93, 21.87, [[1.25, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: [1.45, 3.60], doorY: [1.35, 3.60], winW: 1.00,
      }),
      // Noorderstraat 67 (s 22.50..25.72, y=1694, yt=10.48, step=8.06): 1694 weaver cottage
      houseSeg(22.50, 25.72, [[99, C.brick]], [[4.05, 6.45]], {
        nBays: 2, doorIdx: 0, groundY: [0.65, 3.10], doorY: [0.25, 3.10], winW: 0.90,
      }),
      // Noorderstraat 69-1 (s 25.72..29.56, y=1715, yt=11.35, step=10.81): white timber shopfront
      shopSeg(25.72, 29.56, [[3.35, C.stone], [99, C.brick]], [R1, R2], {
        nUpper: 2, sideDoorS: 26.40, shopY: [0.45, 2.85], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNoorder);
      drawCorniceAt(tools, F, 0.10, 9.05, 12.65, 13.10, C.stone, 4, undefined, fl(4.57));
      drawCorniceAt(tools, F, 9.20, 12.95, 12.25, 12.70, C.stone, 2, undefined, fl(11.09));
      drawCorniceAt(tools, F, 14.25, 16.35, 11.15, 11.60, C.stone, 2, undefined, fl(15.31));

      drawStoopAt(tools, F, 20.95, 1.20, 1.35, 0.90, true, fl(20.95));
      drawPortalAt(tools, F, 20.95, 1.35, 1.55, 2.45, C.stone, fl(20.95));
      drawCorniceAt(tools, F, 17.00, 21.80, 9.80, 10.22, C.stone, 3, undefined, fl(19.40));
      drawDormerAt(tools, F, 19.40, 10.75, 1.35, 1.25, 0.90, C.stone, C.flatRoof, fl(19.40) - 0.35);

      drawStepGableAt(tools, F, 24.11, 8.00, 2.75, 10.35, C.brick, 3, fl(24.11));
      drawCorniceAt(tools, F, 25.80, 29.45, 10.35, 10.78, C.stone, 2, undefined, fl(27.64));
      drawGableTrimAt(tools, F, 27.64, 7.65, 2.70, 10.75, C.stone, false, fl(27.64));
    },
  };

  // Exposed east brick flank of #69-1 & courtyard rear faces
  const fEast69: Front = {
    tag: 'w01-193',
    a: [14.58, 14.75],
    b: [16.78, 5.20],
    n: norm2(0.9744, 0.2247),
    ownEdge: true,
    segs: [
      houseSeg(0.80, 9.20, [[1.20, C.plinth], [99, C.brick]], [R1, R2], {nBays: 3, winW: 0.90}),
    ],
  };

  const fRearNoorder: Front = {
    tag: 'w03-13',
    a: [3.38, 4.68],
    b: [-10.87, 1.40],
    n: norm2(0.2244, -0.9745),
    ownEdge: true,
    segs: [
      houseSeg(0.00, 4.90, [[99, C.brick]], [R1, R2], {nBays: 2, winW: 0.90}),
      houseSeg(5.37, 14.63, [[99, C.red]], [R1, R2], {nBays: 3, winW: 0.95}),
    ],
  };

  const fNorth3: Front = {
    tag: 'w02-283',
    a: [-2.33, -24.41],
    b: [-6.87, -25.46],
    n: norm2(0.2245, -0.9745),
    ownEdge: true,
    segs: [
      houseSeg(0.00, 4.67, [[99, C.brick]], [R1, R2, R3], {nBays: 2, winW: 0.90}),
    ],
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fDwars, fNoorder, fEast69, fRearNoorder, fNorth3]),
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
