import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './prinsengracht-652-674-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  drawAwningAt,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerAt,
  drawGableTrimAt,
  drawOrielAt,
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
 * Prinsengracht 652-674 (12 pands):
 * Classic 17th-19th c. canal houses along Prinsengracht south bank: #674 tall 1730 patrician
 * facade, #672-668 historic townhouses with stoops and sandstone portals, #662 white-stuccoed
 * mid-block house, #656 deep charcoal 3-bay bell gable over grey stone souterrain, #654 narrow
 * charcoal house with projecting 1st-floor erker and balcony, and #652 brown brick restaurant
 * house with red window awnings and dormer.
 */
export function buildPrinsengracht652674(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // North Prinsengracht canal front (E->W: #674 -> #672 -> #670 -> #668 -> #666 -> #664 -> #662 -> #660 -> #658 -> #656 -> #654 -> #652)
  const fPrinsen: Front = {
    tag: 'w01-14',
    a: [35.62, -0.51],
    b: [-27.18, -15.15],
    n: norm2(0.2271, -0.9739),
    ownEdge: true,
    segs: [
      // Prinsengracht 674 (s 0..6.22, y=1730, yt=18.24, step=15.06)
      houseSeg(0.00, 6.22, [[1.35, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: [1.50, 3.85], doorY: [1.45, 3.85], winW: 1.05,
      }),
      // Prinsengracht 672 (s 6.22..12.55, y=1685, yt=11.44, step=6.69)
      houseSeg(6.22, 12.55, [[1.30, C.plinth], [99, C.red]], [[4.45, 6.45]], {
        nBays: 3, doorIdx: 2, groundY: [1.45, 3.80], doorY: [1.40, 3.80], winW: 1.00,
      }),
      // Prinsengracht 670 (s 12.55..18.91, y=1920, yt=15.16, step=11.16)
      houseSeg(12.55, 18.91, [[1.30, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [1.45, 3.80], doorY: [1.40, 3.80], winW: 1.05,
      }),
      // Prinsengracht 668 (s 18.91..25.27, y=1680, yt=15.11, step=9.44)
      houseSeg(18.91, 25.27, [[1.30, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: [1.45, 3.80], doorY: [1.40, 3.80], winW: 1.05,
      }),
      // Prinsengracht 666 (s 25.27..31.55, y=1810, yt=12.57)
      houseSeg(25.27, 31.55, [[1.30, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [1.45, 3.80], doorY: [1.40, 3.80], winW: 1.05,
      }),
      // Prinsengracht 664 (s 31.55..35.91, y=1690, yt=12.38, step=8.68)
      houseSeg(31.55, 35.91, [[1.25, C.plinth], [99, C.red]], [[4.45, 6.75], [7.35, 8.55]], {
        nBays: 2, doorIdx: 1, groundY: [1.40, 3.75], doorY: [1.35, 3.75], winW: 0.95,
      }),
      // Prinsengracht 662 (s 35.91..40.14, y=1937, yt=9.98): white-stuccoed house
      houseSeg(35.91, 40.14, [[99, C.stone]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: [0.85, 3.25], doorY: [0.25, 3.25], winW: 0.95,
      }),
      // Prinsengracht 660 (s 40.14..44.32, y=1690, yt=12.05, step=8.58)
      houseSeg(40.14, 44.32, [[99, C.brick]], [[4.25, 6.55], [7.15, 8.45]], {
        nBays: 2, doorIdx: 1, groundY: [0.65, 3.25], doorY: [0.25, 3.25], winW: 0.95,
      }),
      // Prinsengracht 658 (s 44.32..50.53, y=1690, yt=11.76): dark charcoal with stone portal
      houseSeg(44.32, 50.53, [[1.25, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: [1.40, 3.75], doorY: [1.35, 3.75], winW: 1.00,
      }),
      // Prinsengracht 656 (s 50.53..56.78, y=1850, yt=15.85, step=12.56): deep charcoal 3-bay bell gable
      houseSeg(50.53, 56.78, [[1.35, C.plinth], [99, C.charcoal]], [[4.50, 6.95], [7.65, 9.95], [10.65, 12.40]], {
        nBays: 3, doorIdx: 0, groundY: [1.55, 3.85], doorY: [0.25, 1.25], winW: 1.10,
      }),
      // Prinsengracht 654 (s 56.78..60.64, y=1915, yt=10.06): narrow dark charcoal with erker
      {
        s: [56.78, 60.64],
        bands: [[99, C.charcoal]],
        wins: [
          ...bayRow(56.78, 60.64, 2, [[0.65, 2.75], [7.35, 9.35]], {doorIdx: 0, yGroundDoor: [0.25, 2.75], winW: 0.95}),
          {s: 59.75, w: 0.85, y: [4.25, 6.55], o: {depth: 0.16, frame: C.frame, cols: 2}},
        ],
      },
      // Prinsengracht 652 (s 60.64..64.48, y=1709, yt=12.63, step=9.35): brown brick with red awnings
      shopSeg(60.64, 64.48, [[99, C.brick]], [[4.30, 6.65], [7.30, 9.20]], {
        nUpper: 2, sideDoorS: 63.75, shopY: [0.65, 3.25], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fPrinsen);
      drawStoopAt(tools, F, 1.20, 1.45, 1.15, 0.95, true, fl(1.20));
      drawPortalAt(tools, F, 1.20, 1.38, 3.85, 1.55, C.stone, fl(1.20));
      drawCorniceAt(tools, F, 0.15, 6.10, 14.35, 14.95, C.stone, 3, 3.11, fl(3.11));
      drawStoopAt(tools, F, 11.35, 1.45, 1.12, 0.95, true, fl(11.35));
      drawGableTrimAt(tools, F, 9.38, 6.85, 3.80, 11.20, C.stone, true, fl(9.38));
      drawStoopAt(tools, F, 13.75, 1.45, 1.12, 0.95, true, fl(13.75));
      drawCorniceAt(tools, F, 12.65, 18.80, 10.65, 11.15, C.stone, 3, 15.73, fl(15.73));
      drawStepGableAt(tools, F, 15.73, 11.20, 4.00, 14.90, C.brick, 4, fl(15.73));
      drawStoopAt(tools, F, 24.05, 1.45, 1.12, 0.95, true, fl(24.05));
      drawGableTrimAt(tools, F, 22.09, 9.60, 4.20, 14.85, C.stone, true, fl(22.09));
      drawStoopAt(tools, F, 26.45, 1.45, 1.12, 0.95, true, fl(26.45));
      drawCorniceAt(tools, F, 25.35, 31.45, 11.80, 12.40, C.stone, 3, 28.41, fl(28.41));
      drawStoopAt(tools, F, 34.95, 1.35, 1.10, 0.90, true, fl(34.95));
      drawGableTrimAt(tools, F, 33.73, 8.75, 3.40, 12.15, C.stone, true, fl(33.73));
      drawCorniceAt(tools, F, 36.00, 40.05, 9.40, 9.90, C.stone, 2, undefined, fl(38.02));
      drawGableTrimAt(tools, F, 42.23, 8.65, 3.40, 11.90, C.stone, true, fl(42.23));
      drawStoopAt(tools, F, 49.30, 1.45, 1.10, 0.95, true, fl(49.30));
      drawPortalAt(tools, F, 49.30, 1.35, 3.75, 1.50, C.stone, fl(49.30));
      drawCorniceAt(tools, F, 44.40, 50.45, 11.10, 11.65, C.stone, 3, 47.42, fl(47.42));
      // #656 charcoal bell gable + side pilasters
      drawGableTrimAt(tools, F, 53.65, 12.60, 4.40, 15.65, C.stone, true, fl(53.65));
      // #654 projecting erker & 2nd-floor balcony
      drawOrielAt(tools, F, 58.15, 3.85, 6.75, 1.65, 0.65, C.stone, C.dark, fl(58.15));
      drawBalconyAt(tools, F, 58.15, 7.05, 1.75, 0.65, C.stone, C.charcoal, fl(58.15));
      drawCorniceAt(tools, F, 56.85, 60.55, 9.50, 9.95, C.stone, 2, undefined, fl(58.71));
      // #652 red window awnings, white cornice & pedimented dormer
      drawAwningAt(tools, F, 62.10, 3.25, 2.20, 0.55, C.red, fl(62.56));
      drawCorniceAt(tools, F, 60.75, 64.40, 9.10, 9.45, C.stone, 2, undefined, fl(62.56));
      drawDormerAt(tools, F, 62.56, 10.05, 1.35, 1.25, 0.90, C.stone, C.flatRoof, fl(62.56) - 0.35);
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fPrinsen]),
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
