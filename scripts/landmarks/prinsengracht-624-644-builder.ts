import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './prinsengracht-624-644-footprints.json';
import {
  C,
  defaultWeteringZone,
  drawCorniceAt,
  drawDormerAt,
  drawGableTrimAt,
  drawSpeklagenAt,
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
  withSink,
  type MultiPandSrc,
} from './ah03-nw-kit';

/**
 * Prinsengracht 624-644 (10 pands):
 * Ten 17th/18th-c. and 19th-c. canal houses from curved charcoal corner #642-644 west to #624-626,
 * featuring raised stone stoops, souterrain basements, white-painted canal house #634, and
 * historic neck/bell-gable trims with hoist beams.
 */
export function buildPrinsengracht624644(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // North canal front along Prinsengracht (#644 -> #624, E to W)
  const fPrinsen: Front = {
    tag: 'w01-13',
    a: [47.20, 2.90],
    b: [-2.00, -8.60],
    n: norm2(-(-8.60 - 2.90), -2.00 - 47.20),
    ownEdge: true,
    segs: [
      // #644 corner (p9, s 0..6.32, yt=10.47..12.71, st=9.76)
      houseSeg(0, 6.32, [[1.05, C.plinth], [99, C.charcoal]], [R1, [7.05, 8.95]], {
        nBays: 3, doorIdx: 1, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.92,
      }),
      // #642 (p8, s 6.41..11.31, yt=14.31, st=12.86)
      shopSeg(6.41, 11.31, [[3.15, C.charcoal], [99, C.charcoal]], [R1, R2, [9.95, 11.80]], {
        nBays: 2, doorIdx: 0, shopCols: 2, winW: 0.95,
      }),
      // #640 (p7, s 11.31..15.88, st=8.79)
      houseSeg(11.31, 15.88, [[1.15, C.plinth], [99, C.brick]], [R1, [6.95, 8.35]], {
        nBays: 2, doorIdx: 1, groundY: [1.15, 3.25], doorY: [0.95, 3.25], winW: 0.92,
      }),
      // #638 (p6, s 15.88..20.60, yt=10.19..14.16, st=10.11)
      houseSeg(15.88, 20.60, [[1.15, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: [1.15, 3.25], doorY: [0.95, 3.25], winW: 0.92,
      }),
      // #636 (p5, s 20.60..25.32, st=8.75..8.97)
      houseSeg(20.60, 25.32, [[1.15, C.plinth], [99, C.red]], [R1, [6.95, 8.35]], {
        nBays: 2, doorIdx: 1, groundY: [1.15, 3.25], doorY: [0.95, 3.25], winW: 0.92,
      }),
      // #634 white-painted canal house (p4, s 25.32..29.60, st=9.34)
      houseSeg(25.32, 29.60, [[1.15, C.plinth], [99, C.stone]], [R1, [7.05, 8.75]], {
        nBays: 2, doorIdx: 0, groundY: [1.15, 3.25], doorY: [0.95, 3.25], winW: 0.92,
      }),
      // #632 (p3, s 29.60..33.76, st=9.22)
      houseSeg(29.60, 33.76, [[1.15, C.plinth], [99, C.brick]], [R1, [7.05, 8.70]], {
        nBays: 2, doorIdx: 1, groundY: [1.15, 3.25], doorY: [0.95, 3.25], winW: 0.92,
      }),
      // #630 (p2, s 33.76..37.94, st=9.26)
      houseSeg(33.76, 37.94, [[1.15, C.plinth], [99, C.brick]], [R1, [7.05, 8.70]], {
        nBays: 2, doorIdx: 0, groundY: [1.15, 3.25], doorY: [0.95, 3.25], winW: 0.92,
      }),
      // #628 (p1, s 37.94..42.13, yt=13.71)
      houseSeg(37.94, 42.13, [[1.15, C.plinth], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 2, doorIdx: 1, groundY: [1.15, 3.25], doorY: [0.95, 3.25], winW: 0.92,
      }),
      // #624-626 twin houses (p0, s 42.13..50.57, st=8.84)
      houseSeg(42.13, 50.57, [[1.15, C.plinth], [99, C.red]], [R1, [6.95, 8.35]], {
        nBays: 4, doorIdx: [1, 2], groundY: [1.15, 3.25], doorY: [0.95, 3.25], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fPrinsen);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.20, 2.60, 9.75, 10.30, C.stone, 2, undefined, fl(1.4));
        drawCorniceAt(tools, F, 6.60, 11.10, 12.25, 12.80, C.stone, 3, undefined, fl(8.8));
        drawDormerAt(tools, F, 8.85, 13.05, 1.35, 1.25, 0.90, C.stone, C.flatRoof, fl(8.85) - 0.35);
        // Historic raised stoops and white gable trims along #640-#624
        drawStoopAt(tools, F, 14.70, 1.45, 0.95, 0.85, true, fl(14.70));
        drawGableTrimAt(tools, F, 13.60, 8.80, 3.80, 12.60, C.stone, true, fl(13.60));
        drawStoopAt(tools, F, 17.05, 1.45, 0.95, 0.85, true, fl(17.05));
        drawGableTrimAt(tools, F, 18.24, 10.10, 3.80, 12.60, C.stone, false, fl(18.24));
        drawStoopAt(tools, F, 24.10, 1.45, 0.95, 0.85, true, fl(24.10));
        drawGableTrimAt(tools, F, 22.95, 8.90, 3.80, 12.65, C.stone, true, fl(22.95));
        drawStoopAt(tools, F, 26.40, 1.45, 0.95, 0.85, true, fl(26.40));
        drawGableTrimAt(tools, F, 27.46, 9.35, 3.80, 13.25, C.stone, false, fl(27.46));
        drawStoopAt(tools, F, 32.70, 1.45, 0.95, 0.85, true, fl(32.70));
        drawGableTrimAt(tools, F, 31.68, 9.20, 3.80, 12.95, C.stone, true, fl(31.68));
        drawStoopAt(tools, F, 34.80, 1.45, 0.95, 0.85, true, fl(34.80));
        drawGableTrimAt(tools, F, 35.85, 9.25, 3.80, 13.00, C.stone, false, fl(35.85));
        drawStoopAt(tools, F, 41.05, 1.45, 0.95, 0.85, true, fl(41.05));
        drawCorniceAt(tools, F, 38.15, 41.95, 12.90, 13.55, C.stone, 3, 40.0, fl(40.0));
        drawStoopAt(tools, F, 46.35, 2.25, 0.95, 0.85, true, fl(46.35));
        drawGableTrimAt(tools, F, 44.20, 8.85, 3.80, 12.25, C.stone, true, fl(44.20));
        drawGableTrimAt(tools, F, 48.45, 8.85, 3.80, 12.45, C.stone, true, fl(48.45));
      });
    },
  };

  // West alley flank on #624 (N to S, yt=9.05)
  const fWest: Front = {
    tag: 'w03-283',
    a: [-2.00, -8.60],
    b: [-4.50, 2.20],
    n: norm2(-(2.20 - -8.60), -4.50 - (-2.00)),
    ownEdge: true,
    segs: [
      houseSeg(0, 11.06, [[1.05, C.plinth], [99, C.red]], [R1, [6.95, 8.40]], {
        nBays: 4, doorIdx: 1, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWest);
      withSink(0.24, () => {
        drawSpeklagenAt(tools, F, 0.30, 10.75, [3.35, 6.55], C.stone, fl(5.5));
        drawCorniceAt(tools, F, 0.25, 10.80, 8.45, 8.95, C.stone, 4, undefined, fl(5.5));
      });
    },
  };

  // East passage flank on #644 (S to N)
  const fEast: Front = {
    tag: 'w06-283',
    a: [45.30, 11.00],
    b: [47.20, 2.90],
    n: norm2(-(2.90 - 11.00), 47.20 - 45.30),
    ownEdge: true,
    segs: [
      houseSeg(0, 6.44, [[1.05, C.plinth], [99, C.brick]], [[4.15, 6.45]], {
        nBays: 3, doorIdx: 1, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.90,
      }),
      houseSeg(6.44, 8.32, [[1.05, C.plinth], [99, C.charcoal]], [R1, [7.05, 8.95]], {
        nBays: 1, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.90,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEast);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 6.25, 7.55, 8.05, C.stone, 3, undefined, fl(3.2));
      });
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fPrinsen, fWest, fEast]),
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
