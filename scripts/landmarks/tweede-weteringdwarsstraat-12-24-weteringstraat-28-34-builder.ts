import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './tweede-weteringdwarsstraat-12-24-weteringstraat-28-34-footprints.json';
import {
  C,
  defaultWeteringZone,
  drawCorniceAt,
  drawGableTrimAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareWeteringShell,
  R1,
  R2,
  RG_ST,
  shopSeg,
  type MultiPandSrc,
} from './ah03-sw-kit';

/**
 * Tweede Weteringdwarsstraat 12-24 & Weteringstraat 28-34 (11 pands):
 * - Weteringstraat 28 (1861): tall brown-brick corner house with white timber shopfront & sandstone cornice
 * - Tweede Weteringdwarsstraat 12-24 (1858-1958): rhythmic row of charcoal & brown-brick neck-gable houses with stoops
 * - Weteringstraat 30-34: low 1831-1857 cottages beside 1937 #34 townhouse.
 */
export function buildTweedeWeteringdwarsstraat1224Weteringstraat2834(_w: number, _d: number, b: BuildingTools) {
  const src = prepareWeteringShell(source as unknown as MultiPandSrc, true);

  // North front along Tweede Weteringdwarsstraat (Weteringstraat 28 corner -> #24 -> #12)
  const fTweede: Front = {
    tag: 'w02-12',
    a: [19.48, -2.31],
    b: [-21.98, -10.51],
    n: norm2(0.1940, -0.9810),
    ownEdge: true,
    segs: [
      // Weteringstraat 28 flank (177616, s 0..11.49, yt=11.62..13.47)
      shopSeg(0.00, 11.49, [[3.35, C.stone], [99, C.brick]], [R1, R2, [10.05, 11.15]], {
        nUpper: 4, sideDoorS: 1.55, shopY: [0.25, 2.95], shopCols: 4, winW: 1.05,
      }),
      // Tweede 24 (177375, s 11.68..15.31, yt=12.78)
      houseSeg(11.68, 15.31, [[1.05, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.90,
      }),
      // Tweede 22 (177377, s 15.31..19.86, st=8.45)
      houseSeg(15.31, 19.86, [[1.05, C.plinth], [99, C.charcoal]], [[3.95, 6.25]], {
        nBays: 2, doorIdx: 1, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.98,
      }),
      // Tweede 20 (177378, s 19.86..24.40, st=8.46)
      houseSeg(19.86, 24.40, [[1.05, C.plinth], [99, C.brick]], [[3.95, 6.25]], {
        nBays: 2, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.98,
      }),
      // Tweede 18 (177379, s 24.40..28.86, st=8.27)
      houseSeg(24.40, 28.86, [[1.05, C.plinth], [99, C.charcoal]], [[3.95, 6.25]], {
        nBays: 2, doorIdx: 1, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.98,
      }),
      // Tweede 16 (177546, s 28.86..33.33, st=8.29)
      houseSeg(28.86, 33.33, [[1.05, C.plinth], [99, C.brick]], [[3.95, 6.25]], {
        nBays: 2, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.98,
      }),
      // Tweede 14 (177547, s 33.33..37.78, st=8.41)
      houseSeg(33.33, 37.78, [[1.05, C.plinth], [99, C.charcoal]], [[3.95, 6.25]], {
        nBays: 2, doorIdx: 1, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.98,
      }),
      // Tweede 12 (177611, s 37.78..42.26, st=9.88..11.36)
      houseSeg(37.78, 42.26, [[1.05, C.plinth], [99, C.red]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fTweede);
      drawCorniceAt(tools, F, 0.15, 11.35, 12.80, 13.45, C.stone, 5, undefined, fl(5.7));
      // Neck gable trims along Tweede 14-22
      for (const sx of [17.58, 22.13, 26.63, 31.10, 35.55]) {
        drawGableTrimAt(tools, F, sx, 8.35, 3.60, 11.95, C.stone, true, fl(sx));
      }
      drawStoopAt(tools, F, 18.70, 1.45, 0.95, 0.85, true, fl(18.70));
      drawStoopAt(tools, F, 27.60, 1.45, 0.95, 0.85, true, fl(27.60));
      drawCorniceAt(tools, F, 37.85, 42.15, 11.35, 11.95, C.stone, 2, undefined, fl(40.0));
    },
  };

  // East front along Weteringstraat (#34 South -> #28 North)
  const fWetering: Front = {
    tag: 'w01-103',
    a: [14.95, 16.92],
    b: [19.45, -2.21],
    n: norm2(0.9735, 0.2288),
    ownEdge: true,
    segs: [
      // #34 (171978, s 0..6.50, st=9.43..10.47)
      houseSeg(0.00, 6.50, [[1.05, C.plinth], [99, C.brick]], [R1, [7.15, 8.95]], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.95,
      }),
      // #32 (177373, s 6.50..9.65, st=6.99)
      houseSeg(6.50, 9.65, [[1.05, C.plinth], [99, C.brick]], [[3.95, 6.15]], {
        nBays: 2, doorIdx: 1, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.82,
      }),
      // #30 (177374, s 9.65..12.82, st=6.71)
      houseSeg(9.65, 12.82, [[1.05, C.plinth], [99, C.charcoal]], [[3.95, 6.05]], {
        nBays: 2, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.82,
      }),
      // #28 (177616, s 12.82..19.66, st=12.64..15.52)
      shopSeg(12.82, 19.66, [[3.35, C.stone], [99, C.brick]], [R1, R2, [10.05, 11.75]], {
        nUpper: 3, shopY: [0.25, 2.95], shopCols: 3, winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWetering);
      drawCorniceAt(tools, F, 0.15, 6.40, 9.85, 10.40, C.stone, 3, undefined, fl(3.2));
      drawCorniceAt(tools, F, 12.90, 19.50, 14.85, 15.45, C.stone, 3, undefined, fl(16.2));
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fTweede, fWetering]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 11.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
