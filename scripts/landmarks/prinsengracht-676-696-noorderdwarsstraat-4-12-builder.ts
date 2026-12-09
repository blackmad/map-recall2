import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './prinsengracht-676-696-noorderdwarsstraat-4-12-footprints.json';
import {
  C,
  defaultWeteringZone,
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
 * Prinsengracht 676-696 & Noorderdwarsstraat 4-12 (14 pands):
 * Historic Prinsengracht canal townhouses (#676-694) with raised stone stoops, sandstone
 * door portals and charcoal/brown/red brick facades, crowned by the deep-charcoal bell gable
 * corner at #696 and Noorderdwarsstraat 4-12 brick weaver/artisan houses with ground workshops.
 */
export function buildPrinsengracht676696Noorderdwarsstraat412(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // North Prinsengracht canal front (E->W: #696 -> #694 -> #692 -> #690 -> #688 -> #686 -> #684 -> #682 -> #680 -> #678 -> #676)
  const fPrinsen: Front = {
    tag: 'w02-13',
    a: [22.33, -6.02],
    b: [-30.63, -18.12],
    n: norm2(0.2228, -0.9749),
    ownEdge: true,
    segs: [
      // Prinsengracht 696 (s 0..3.52, y=1900, yt=16.85)
      houseSeg(0.00, 3.52, [[1.35, C.plinth], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, groundY: [1.50, 3.80], doorY: [0.30, 1.25], winW: 0.90,
      }),
      // Prinsengracht 694 (s 3.52..7.82, y=1630, yt=11.97, step=8.14)
      houseSeg(3.52, 7.82, [[1.35, C.plinth], [99, C.charcoal]], [[4.45, 6.75], [7.20, 8.00]], {
        nBays: 2, doorIdx: 1, groundY: [1.50, 3.80], doorY: [1.45, 3.80], winW: 1.00,
      }),
      // Prinsengracht 692 (s 7.82..12.10, y=1690, yt=11.29, step=8.32)
      houseSeg(7.82, 12.10, [[1.25, C.plinth], [99, C.brick]], [[4.40, 6.65], [7.15, 8.15]], {
        nBays: 2, doorIdx: 0, groundY: [1.45, 3.75], doorY: [1.35, 3.75], winW: 0.95,
      }),
      // Prinsengracht 690 / Noorderdwarsstraat 12 (s 12.89..16.20, y=1865, yt=13.44, step=10.85)
      houseSeg(12.89, 16.20, [[1.25, C.plinth], [99, C.red]], [[4.40, 6.65], [7.35, 9.45]], {
        nBays: 2, doorIdx: 1, groundY: [1.45, 3.75], doorY: [1.35, 3.75], winW: 0.90,
      }),
      // Prinsengracht 688 (s 16.52..22.80, y=1920, yt=13.73)
      houseSeg(16.52, 22.80, [[1.30, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: [1.45, 3.80], doorY: [1.40, 3.80], winW: 1.05,
      }),
      // Prinsengracht 686 (s 22.80..29.09, y=1690, yt=13.01, step=7.80)
      houseSeg(22.80, 29.09, [[1.30, C.plinth], [99, C.charcoal]], [[4.45, 6.75]], {
        nBays: 3, doorIdx: 2, groundY: [1.45, 3.80], doorY: [1.40, 3.80], winW: 1.05,
      }),
      // Prinsengracht 684 (s 29.09..33.29, y=1865, yt=16.22, step=12.96)
      houseSeg(29.09, 33.29, [[1.30, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, groundY: [1.45, 3.80], doorY: [1.40, 3.80], winW: 1.00,
      }),
      // Prinsengracht 682 (s 33.28..36.59, y=1750, yt=13.59, step=9.54)
      houseSeg(33.28, 36.59, [[1.25, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 1, groundY: [1.45, 3.75], doorY: [1.35, 3.75], winW: 0.90,
      }),
      // Prinsengracht 680 (s 37.47..41.65, y=1665, yt=13.72, step=11.47)
      houseSeg(37.47, 41.65, [[1.30, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: [1.45, 3.80], doorY: [1.40, 3.80], winW: 0.95,
      }),
      // Prinsengracht 678 (s 41.65..47.98, y=1675, yt=14.59, step=9.71)
      houseSeg(41.65, 47.98, [[1.30, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: [1.45, 3.80], doorY: [1.40, 3.80], winW: 1.05,
      }),
      // Prinsengracht 676 (s 47.98..54.32, y=1690, yt=14.45, step=12.48)
      houseSeg(47.98, 54.32, [[1.30, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: [1.45, 3.80], doorY: [1.40, 3.80], winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fPrinsen);
      drawCorniceAt(tools, F, 0.15, 3.40, 14.35, 14.95, C.stone, 2, 1.76, fl(1.76));
      drawStoopAt(tools, F, 6.75, 1.35, 1.12, 0.90, true, fl(6.75));
      drawPortalAt(tools, F, 6.75, 1.40, 3.80, 1.45, C.stone, fl(6.75));
      drawGableTrimAt(tools, F, 5.67, 8.25, 3.40, 11.70, C.stone, true, fl(5.67));
      drawStoopAt(tools, F, 8.85, 1.35, 1.12, 0.90, true, fl(8.85));
      drawGableTrimAt(tools, F, 9.96, 8.40, 3.40, 11.15, C.stone, true, fl(9.96));
      drawCorniceAt(tools, F, 12.95, 16.10, 10.65, 11.15, C.stone, 2, 14.54, fl(14.54));
      drawStoopAt(tools, F, 17.65, 1.45, 1.12, 0.95, true, fl(17.65));
      drawPortalAt(tools, F, 17.65, 1.38, 3.80, 1.55, C.stone, fl(17.65));
      drawCorniceAt(tools, F, 16.60, 22.70, 13.00, 13.60, C.stone, 4, 19.66, fl(19.66));
      drawStoopAt(tools, F, 27.95, 1.45, 1.12, 0.95, true, fl(27.95));
      drawGableTrimAt(tools, F, 25.95, 7.90, 4.00, 12.75, C.stone, true, fl(25.95));
      drawStoopAt(tools, F, 30.15, 1.35, 1.12, 0.90, true, fl(30.15));
      drawGableTrimAt(tools, F, 31.19, 13.10, 3.40, 15.95, C.stone, true, fl(31.19));
      drawStoopAt(tools, F, 35.65, 1.30, 1.10, 0.90, true, fl(35.65));
      drawStepGableAt(tools, F, 34.93, 9.75, 3.10, 13.35, C.brick, 4, fl(34.93));
      drawStoopAt(tools, F, 38.55, 1.35, 1.12, 0.90, true, fl(38.55));
      drawGableTrimAt(tools, F, 39.56, 11.55, 3.40, 13.55, C.stone, true, fl(39.56));
      drawStoopAt(tools, F, 46.85, 1.45, 1.12, 0.95, true, fl(46.85));
      drawPortalAt(tools, F, 46.85, 1.38, 3.80, 1.55, C.stone, fl(46.85));
      drawGableTrimAt(tools, F, 44.81, 9.85, 4.20, 14.35, C.stone, true, fl(44.81));
      drawStoopAt(tools, F, 49.10, 1.45, 1.12, 0.95, true, fl(49.10));
      drawPortalAt(tools, F, 49.10, 1.38, 3.80, 1.55, C.stone, fl(49.10));
      drawGableTrimAt(tools, F, 51.15, 12.60, 4.20, 14.30, C.stone, true, fl(51.15));
    },
  };

  // East Noorderdwarsstraat street front (S->N: #12 -> #8-10 -> #6 -> #4 -> Prinsengracht 696 flank)
  const fDwars: Front = {
    tag: 'w01-103',
    a: [15.78, 25.57],
    b: [23.07, -4.84],
    n: norm2(0.9724, 0.2331),
    ownEdge: true,
    segs: [
      // Noorderdwarsstraat 12 (s 0..3.99, y=1865, yt=12.72)
      shopSeg(0.00, 3.99, [[99, C.brick]], [[4.10, 6.45], [7.20, 9.25]], {
        nUpper: 2, sideDoorS: 3.30, shopY: [0.55, 3.15], winW: 0.95,
      }),
      // Noorderdwarsstraat 8-10 (s 3.99..11.99, y=1941, yt=12.97)
      shopSeg(3.99, 11.99, [[99, C.brick]], [[4.10, 6.45], [7.20, 9.25], [10.05, 11.55]], {
        nUpper: 4, sideDoorS: 4.80, shopY: [0.55, 3.15], winW: 1.00,
      }),
      // Noorderdwarsstraat 6 (s 11.99..15.95, y=1905, yt=12.70)
      houseSeg(11.99, 15.95, [[99, C.red]], [[4.10, 6.45], [7.20, 9.25]], {
        nBays: 2, doorIdx: 0, groundY: [0.75, 3.15], doorY: [0.25, 3.15], winW: 0.95,
      }),
      // Noorderdwarsstraat 4 (s 16.93..20.74, y=1707, yt=14.24)
      houseSeg(16.93, 20.74, [[99, C.brick]], [[4.10, 6.45], [7.20, 9.25], [10.05, 11.65]], {
        nBays: 2, doorIdx: 1, groundY: [0.75, 3.15], doorY: [0.25, 3.15], winW: 0.95,
      }),
      // Prinsengracht 696 east Noorderdwarsstraat flank (s 20.74..31.27, y=1900, yt=16.79)
      houseSeg(20.74, 31.27, [[1.35, C.plinth], [99, C.charcoal]], [[4.45, 6.75], [7.45, 9.55], [10.25, 11.95]], {
        nBays: 4, doorIdx: 3, groundY: [1.50, 3.80], doorY: [1.45, 3.80], winW: 1.10,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fDwars);
      drawCorniceAt(tools, F, 0.10, 3.90, 9.85, 10.35, C.stone, 2, undefined, fl(2.00));
      drawDormerAt(tools, F, 2.00, 10.85, 1.35, 1.25, 0.90, C.stone, C.flatRoof, fl(2.00) - 0.35);
      drawCorniceAt(tools, F, 4.10, 11.90, 12.15, 12.75, C.stone, 4, 8.00, fl(8.00));
      drawCorniceAt(tools, F, 12.10, 15.85, 9.85, 10.35, C.stone, 2, undefined, fl(13.97));
      drawDormerAt(tools, F, 13.97, 10.85, 1.35, 1.25, 0.90, C.stone, C.flatRoof, fl(13.97) - 0.35);
      drawCorniceAt(tools, F, 17.00, 20.65, 12.50, 13.10, C.stone, 2, 18.83, fl(18.83));
      drawGableTrimAt(tools, F, 26.00, 12.25, 5.40, 16.55, C.stone, true, fl(26.00));
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fPrinsen, fDwars]),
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
