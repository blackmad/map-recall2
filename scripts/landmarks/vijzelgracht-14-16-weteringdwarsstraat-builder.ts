import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './vijzelgracht-14-16-weteringdwarsstraat-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  drawCorniceAt,
  drawSpeklagenAt,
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
 * Vijzelgracht 14-16 & Weteringdwarsstraat (13 pands):
 * - Tweede Weteringdwarsstraat 62-70 (1670-1768): historic Noordsche Bos weaver cottages with raised stoops & white multipane sashes
 * - Derde Weteringdwarsstraat 27-33 (1670): matching weaver cottages with stoops, souterrains & attic rows
 * - Tweede 72, Vijzelgracht 14-16 & Derde 35 (1880-1905, H. Moen): grand corner Neo-Renaissance/Jugendstil apartment block.
 */
export function buildVijzelgracht1416Weteringdwarsstraat(_w: number, _d: number, b: BuildingTools) {
  const src = prepareWeteringShell(source as unknown as MultiPandSrc, true);

  // North front along Tweede Weteringdwarsstraat (#72 East -> #62 West)
  const fTweede: Front = {
    tag: 'w02-11',
    a: [26.80, -7.19],
    b: [-26.55, -17.89],
    n: norm2(0.1966, -0.9805),
    ownEdge: true,
    segs: [
      // #72 (175719, s 0..13.42, yt=11.94)
      houseSeg(0.00, 13.42, [[3.35, C.plinth], [99, C.red]], [R1, R2, [9.95, 11.45]], {
        nBays: 4, doorIdx: 2, groundY: [1.10, 3.25], doorY: [0.35, 3.25], winW: 1.15,
      }),
      // #70 (175717, s 13.42..21.77, yt=8.30..10.37)
      houseSeg(13.42, 21.77, [[1.10, C.plinth], [99, C.brick]], [[3.95, 6.25]], {
        nBays: 3, doorIdx: 0, groundY: [1.20, 3.25], doorY: [1.10, 3.25], winW: 1.00,
      }),
      // #68 (175718, s 21.77..29.95, yt=8.55)
      houseSeg(21.77, 29.95, [[1.10, C.plinth], [99, C.charcoal]], [[3.95, 6.25]], {
        nBays: 3, doorIdx: 2, groundY: [1.20, 3.25], doorY: [1.10, 3.25], winW: 1.00,
      }),
      // #66 (175793, s 29.95..35.57, yt=8.69; projecting porch 35.57..36.93)
      houseSeg(29.95, 35.57, [[1.10, C.plinth], [99, C.charcoal]], [[3.95, 6.25]], {
        nBays: 2, doorIdx: 1, groundY: [1.20, 3.25], doorY: [1.10, 3.25], winW: 1.00,
      }),
      {s: [35.57, 40.46], bands: [[1.10, C.plinth], [99, C.brick]], wins: []},
      // #64 (175792, s 40.46..46.26, yt=8.60)
      houseSeg(40.46, 46.26, [[1.10, C.plinth], [99, C.brick]], [[3.95, 6.25]], {
        nBays: 2, doorIdx: 0, groundY: [1.20, 3.25], doorY: [1.10, 3.25], winW: 1.00,
      }),
      // #62 (168489, s 46.26..54.41, yt=13.55)
      houseSeg(46.26, 54.41, [[1.15, C.plinth], [99, C.brick]], [R1, R2, [10.05, 11.75]], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fTweede);
      drawStoopAt(tools, F, 7.60, 2.10, 1.05, 0.95, true, fl(7.60));
      drawCorniceAt(tools, F, 0.15, 13.30, 11.35, 11.90, C.stone, 5, undefined, fl(6.7));
      drawStoopAt(tools, F, 14.95, 1.85, 1.00, 0.95, true, fl(14.95));
      drawStoopAt(tools, F, 28.45, 1.85, 1.00, 0.95, true, fl(28.45));
      drawCorniceAt(tools, F, 13.55, 46.15, 7.80, 8.30, C.stone, 10, undefined, fl(29.8));
      drawCorniceAt(tools, F, 46.40, 54.25, 12.70, 13.35, C.stone, 4, undefined, fl(50.3));
    },
  };

  // South front along Derde Weteringdwarsstraat (#27 West -> #35 East)
  const fDerde: Front = {
    tag: 'w01-191',
    a: [-23.93, 9.03],
    b: [21.04, 17.76],
    n: norm2(-0.1906, 0.9817),
    ownEdge: true,
    segs: [
      // #27-#33 weaver cottages (s 0..32.45, yt=8.26..8.42)
      houseSeg(0.00, 8.06, [[1.15, C.plinth], [99, C.brick]], [[3.95, 6.25]], {
        nBays: 3, doorIdx: 0, groundY: [1.25, 3.25], doorY: [1.15, 3.25], winW: 1.00,
      }),
      houseSeg(8.06, 16.28, [[1.15, C.plinth], [99, C.brick]], [[3.95, 6.25]], {
        nBays: 3, doorIdx: 2, groundY: [1.25, 3.25], doorY: [1.15, 3.25], winW: 1.00,
      }),
      houseSeg(16.28, 24.44, [[1.15, C.plinth], [99, C.brick]], [[3.95, 6.25]], {
        nBays: 3, doorIdx: 0, groundY: [1.25, 3.25], doorY: [1.15, 3.25], winW: 1.00,
      }),
      houseSeg(24.44, 32.45, [[1.15, C.plinth], [99, C.brick]], [[3.95, 6.25]], {
        nBays: 3, doorIdx: 2, groundY: [1.25, 3.25], doorY: [1.15, 3.25], winW: 1.00,
      }),
      // #35 (175548, s 32.45..45.81, yt=11.64..13.44)
      houseSeg(32.45, 45.81, [[3.25, C.stone], [99, C.red]], [R1, R2, [9.95, 11.25]], {
        nBays: 4, doorIdx: 1, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.15,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fDerde);
      for (const sx of [1.55, 14.70, 17.85, 30.85]) {
        drawStoopAt(tools, F, sx, 1.95, 1.05, 0.95, true, fl(sx));
      }
      drawCorniceAt(tools, F, 0.15, 32.30, 7.65, 8.15, C.stone, 12, undefined, fl(16.2));
      drawSpeklagenAt(tools, F, 32.55, 45.70, [3.40, 6.80, 9.65], C.stone, fl(39.1));
      drawCorniceAt(tools, F, 32.55, 45.70, 11.10, 11.60, C.stone, 5, undefined, fl(39.1));
    },
  };

  // East Vijzelgracht 14-16 front (Derde 35 -> Vijzelgracht 16 -> 14 -> Tweede 72)
  const fVijzel: Front = {
    tag: 'w03-103',
    a: [20.95, 17.77],
    b: [26.73, -7.18],
    n: norm2(0.9741, 0.2259),
    ownEdge: true,
    segs: [
      shopSeg(0.00, 5.82, [[3.25, C.stone], [99, C.red]], [R1, R2, [9.95, 11.45]], {
        nUpper: 2, shopY: [0.25, 2.85], shopCols: 2, winW: 1.05,
      }),
      {
        s: [5.82, 19.83],
        bands: [[3.35, C.stone], [99, C.red]],
        wins: [
          ...bayRow(6.15, 19.50, 4, [[0.35, 2.85], R1, R2, [9.95, 11.45]], {
            doorIdx: [1, 2], yGroundDoor: [0.20, 2.85], margin: 0.45, winW: 1.20,
          }),
        ],
      },
      shopSeg(19.83, 25.61, [[3.25, C.stone], [99, C.red]], [R1, R2, [9.95, 11.45]], {
        nUpper: 2, shopY: [0.25, 2.85], shopCols: 2, winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fVijzel);
      drawSpeklagenAt(tools, F, 0.15, 25.45, [3.45, 6.90, 9.70], C.stone, fl(12.8));
      drawCorniceAt(tools, F, 0.15, 25.45, 11.25, 11.80, C.stone, 9, undefined, fl(12.8));
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fTweede, fDerde, fVijzel]),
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
