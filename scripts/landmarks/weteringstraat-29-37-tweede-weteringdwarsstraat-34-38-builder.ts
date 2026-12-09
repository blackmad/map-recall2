import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './weteringstraat-29-37-tweede-weteringdwarsstraat-34-38-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawCorniceAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareWeteringShell,
  R1,
  R2,
  RG_ST,
  SASH,
  SHOP,
  shopSeg,
  type MultiPandSrc,
} from './ah03-sw-kit';

/**
 * Weteringstraat 29-37 & Tweede Weteringdwarsstraat 34-38 (9 pands):
 * - Weteringstraat 29-31: 1670 brown-brick weaver corner houses with white multipane sashes & stone stoop
 * - Weteringstraat 33-37: 1868-1925 brown-brick townhouses with sandstone-framed shopfronts
 * - Derde Weteringdwarsstraat 1-5: 2024 infill beside 1874 #3-5 cream rusticated sandstone pui, twin black doors & red brick upper
 * - Tweede Weteringdwarsstraat 34-38: 1930s brown-brick townhouses over grey stone plinths & east return #38.
 */
export function buildWeteringstraat2937TweedeWeteringdwarsstraat3438(_w: number, _d: number, b: BuildingTools) {
  const src = prepareWeteringShell(source as unknown as MultiPandSrc, true);

  // North front along Tweede Weteringdwarsstraat (#38 -> #34 -> Weteringstraat 29 flank)
  const fTweede: Front = {
    tag: 'w04-11',
    a: [21.81, -9.02],
    b: [-8.72, -15.11],
    n: norm2(0.1955, -0.9807),
    ownEdge: true,
    segs: [
      houseSeg(0.00, 8.05, [[3.15, C.plinth], [99, C.brick]], [R1, R2, [10.05, 11.75]], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.05,
      }),
      houseSeg(8.05, 16.17, [[3.15, C.charcoal], [99, C.brick]], [R1, R2, [10.05, 11.75]], {
        nBays: 3, doorIdx: 1, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.05,
      }),
      houseSeg(16.17, 24.47, [[1.15, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.05,
      }),
      houseSeg(24.47, 28.68, [[1.20, C.plinth], [99, C.brick]], [[3.95, 6.15]], {
        nBays: 2, doorIdx: 1, groundY: [1.30, 3.35], doorY: [1.20, 3.35], winW: 0.95,
      }),
      houseSeg(28.68, 31.14, [[1.20, C.plinth], [99, C.brick]], [[3.95, 6.15]], {
        nBays: 1, groundY: [1.30, 3.35], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fTweede);
      drawCorniceAt(tools, F, 0.15, 8.00, 11.85, 12.30, C.stone, 3, undefined, fl(4.0));
      drawCorniceAt(tools, F, 8.15, 16.05, 11.85, 12.30, C.stone, 3, undefined, fl(12.1));
      drawCorniceAt(tools, F, 16.25, 24.30, 10.45, 11.10, C.stone, 3, undefined, fl(20.3));
      drawStoopAt(tools, F, 27.45, 1.35, 1.05, 0.95, true, fl(27.45));
      drawCorniceAt(tools, F, 24.55, 31.05, 6.85, 7.35, C.stone, 3, undefined, fl(27.8));
    },
  };

  // South front along Derde Weteringdwarsstraat (Weteringstraat 37 flank -> #1 -> #3-5)
  const fDerde: Front = {
    tag: 'w02-191',
    a: [-15.06, 11.75],
    b: [7.98, 15.94],
    n: norm2(-0.1787, 0.9839),
    ownEdge: true,
    segs: [
      shopSeg(0.00, 4.14, [[3.25, C.stone], [99, C.brick]], [[3.95, 6.15]], {
        nUpper: 2, shopY: [0.25, 2.85], shopCols: 2, winW: 0.95,
      }),
      houseSeg(4.15, 9.89, [[3.25, C.stone], [99, C.brick]], [[3.95, 5.85]], {
        nBays: 2, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.05,
      }),
      houseSeg(9.89, 15.19, [[1.05, C.plinth], [99, C.brick]], [[3.95, 6.15]], {
        nBays: 2, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.05,
      }),
      // Derde Weteringdwarsstraat 3-5: cream rusticated sandstone pui over souterrain + red brick upper
      {
        s: [15.19, 23.42],
        bands: [[3.95, C.stone], [99, C.red]],
        wins: [
          {s: 16.95, w: 1.55, y: [1.35, 3.45], o: SASH(2)},
          {s: 19.65, w: 1.05, y: [1.25, 3.45], o: DOOR(C.dark)},
          {s: 21.55, w: 1.05, y: [1.25, 3.45], o: DOOR(C.dark)},
          ...bayRow(15.35, 23.25, 3, [[4.65, 7.15], [7.95, 9.85]], {margin: 0.55, winW: 1.25, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fDerde);
      drawStoopAt(tools, F, 20.60, 2.95, 1.15, 1.05, true, fl(20.60));
      drawCorniceAt(tools, F, 15.25, 23.35, 3.70, 4.10, C.stone, 0, undefined, fl(19.3));
      drawCorniceAt(tools, F, 15.25, 23.35, 10.10, 10.65, C.stone, 4, undefined, fl(19.3));
    },
  };

  // West front along Weteringstraat (#31 -> #33-35 -> #37)
  const fWetering: Front = {
    tag: 'w01-283',
    a: [-10.20, -9.97],
    b: [-14.99, 10.81],
    n: norm2(-0.9745, -0.2245),
    ownEdge: true,
    segs: [
      houseSeg(0.00, 8.16, [[1.05, C.plinth], [99, C.brick]], [[3.95, 6.25]], {
        nBays: 3, doorIdx: 1, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.05,
      }),
      shopSeg(8.16, 16.30, [[3.35, C.stone], [99, C.brick]], [[3.95, 6.25]], {
        nUpper: 3, sideDoorS: 9.35, shopY: [0.25, 2.95], shopCols: 3, winW: 1.05,
      }),
      shopSeg(16.30, 21.33, [[3.35, C.stone], [99, C.brick]], [[3.95, 6.25]], {
        nUpper: 2, shopY: [0.25, 2.95], shopCols: 2, winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWetering);
      drawCorniceAt(tools, F, 0.10, 8.05, 7.75, 8.35, C.stone, 3, undefined, fl(4.1));
      drawCorniceAt(tools, F, 8.25, 16.20, 7.80, 8.40, C.stone, 4, undefined, fl(12.2));
      drawCorniceAt(tools, F, 16.40, 21.25, 7.55, 8.15, C.stone, 2, undefined, fl(18.8));
    },
  };

  // East return along alley at Tweede Weteringdwarsstraat 38
  const fEast: Front = {
    tag: 'w03-101',
    a: [19.21, 4.16],
    b: [21.78, -8.86],
    n: norm2(0.9811, 0.1938),
    ownEdge: true,
    segs: [
      {
        s: [3.48, 13.26],
        bands: [[3.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 5.10, w: 1.85, y: [0.15, 2.65], o: SHOP(2, C.dark)},
          {s: 8.35, w: 1.25, y: [0.20, 2.75], o: DOOR(C.walnut)},
          {s: 11.40, w: 1.45, y: [0.35, 2.75], o: SASH(2)},
          ...bayRow(3.75, 13.00, 3, [R1, R2, [10.05, 11.75]], {margin: 0.45, winW: 1.05}),
        ],
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fTweede, fDerde, fWetering, fEast]),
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
