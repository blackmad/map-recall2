import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './spiegelgracht-31-lijnbaansgracht-287-295-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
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
  SHOP,
  shopSeg,
  type MultiPandSrc,
} from './ah03-sw-kit';

/**
 * Spiegelgracht 31 & Lijnbaansgracht 287-295 (12 pands):
 * - Spiegelgracht 31 / Lijnbaansgracht 287 (1724): iconic black-painted brick corner house with crisp white ground shopfront
 * - Lijnbaansgracht 288-290A & Tweede Weteringdwarsstraat 4-10: white stucco #288, brown-brick #289-290, klokgevel #6
 * - Lijnbaansgracht 291-295: 1725 charcoal and red-brown neck-gable canal houses with stone stoops.
 */
export function buildSpiegelgracht31Lijnbaansgracht287295(_w: number, _d: number, b: BuildingTools) {
  const src = prepareWeteringShell(source as unknown as MultiPandSrc, true);

  // North front along Tweede Weteringdwarsstraat & Spiegelgracht 31 north return
  const fTweede: Front = {
    tag: 'w01-11',
    a: [20.17, -7.40],
    b: [-31.26, -17.87],
    n: norm2(0.1996, -0.9799),
    ownEdge: true,
    segs: [
      // Tweede 10 (177612, s 0..6.63, st=6.71)
      houseSeg(0.00, 6.63, [[1.05, C.plinth], [99, C.brick]], [[3.85, 5.95]], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.92,
      }),
      // Tweede 6 klokgevel (177614, s 6.63..10.87, st=5.09)
      houseSeg(6.63, 10.87, [[1.05, C.plinth], [99, C.red]], [[3.45, 4.75]], {
        nBays: 2, doorIdx: 0, groundY: [0.40, 2.75], doorY: [0.20, 2.75], winW: 0.90,
      }),
      // Tweede 4 (177615, s 10.87..15.24, st=4.97)
      houseSeg(10.87, 15.24, [[1.05, C.plinth], [99, C.brick]], [[3.45, 4.65]], {
        nBays: 2, doorIdx: 1, groundY: [0.40, 2.75], doorY: [0.20, 2.75], winW: 0.90,
      }),
      // Lijnbaansgracht 290A (177111, s 15.24..23.68, st=10.68): brown brick warehouse/garage
      {
        s: [15.24, 23.68],
        bands: [[3.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 17.40, w: 2.30, y: [0.20, 2.75], o: DOOR(C.copper)},
          {s: 21.40, w: 2.30, y: [0.20, 2.75], o: DOOR(C.copper)},
          ...bayRow(15.65, 23.30, 3, [R1, R2], {margin: 0.45, winW: 1.05}),
        ],
      },
      // Lijnbaansgracht 289 (177110, s 23.68..30.63, st=12.92)
      houseSeg(23.68, 30.63, [[1.10, C.plinth], [99, C.brick]], [R1, R2, [10.05, 11.75]], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.00,
      }),
      // Lijnbaansgracht 288 (177109, s 30.80..37.63, st=7.37): white stuccoed
      houseSeg(30.80, 37.63, [[1.05, C.plinth], [99, C.stone]], [[3.85, 6.15]], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.00,
      }),
      // Spiegelgracht 31 north side (177108, s 37.63..52.49, yt=9.65..10.05)
      shopSeg(37.63, 52.49, [[3.25, C.stone], [99, C.charcoal]], [[4.05, 6.35], [7.05, 8.75]], {
        nUpper: 4, sideDoorS: 40.50, shopY: [0.25, 2.85], shopCols: 4, winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fTweede);
      drawGableTrimAt(tools, F, 8.75, 5.10, 3.60, 8.65, C.stone, true, fl(8.75));
      drawCorniceAt(tools, F, 10.95, 15.15, 4.65, 5.00, C.stone, 2, undefined, fl(13.0));
      drawCorniceAt(tools, F, 15.35, 23.55, 10.25, 10.75, C.stone, 3, 19.45, fl(19.45));
      drawCorniceAt(tools, F, 37.75, 52.35, 3.10, 3.45, C.stone, 0, undefined, fl(45.0));
      drawCorniceAt(tools, F, 37.75, 52.35, 9.15, 9.70, C.stone, 5, undefined, fl(45.0));
    },
  };

  // SW canal front along Spiegelgracht 31 & Lijnbaansgracht 288-295
  const fLijnbaans: Front = {
    tag: 'w02-218',
    a: [-33.22, -15.21],
    b: [11.42, 20.43],
    n: norm2(-0.6239, 0.7815),
    ownEdge: true,
    segs: [
      // Spiegelgracht 31 (177108, s 0..13.21, yt=9.65)
      shopSeg(0.00, 13.21, [[3.25, C.stone], [99, C.charcoal]], [[4.05, 6.35], [7.05, 8.75]], {
        nUpper: 3, sideDoorS: 11.40, shopY: [0.25, 2.85], shopCols: 3, winW: 1.10,
      }),
      // Lijnbaansgracht 288 (177109, s 13.21..19.54, st=7.45): white stuccoed
      houseSeg(13.21, 19.54, [[1.05, C.plinth], [99, C.stone]], [[3.85, 6.15]], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.95,
      }),
      // Lijnbaansgracht 289 (177110, s 19.54..25.79, yt=11.29)
      houseSeg(19.54, 25.79, [[1.05, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.95,
      }),
      // Lijnbaansgracht 290A (177111, s 25.79..33.42, st=10.63)
      houseSeg(25.79, 33.42, [[1.05, C.plinth], [99, C.red]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.00,
      }),
      // Lijnbaansgracht 292 (177113, s 39.50..44.58, yt=11.01)
      houseSeg(39.50, 44.58, [[1.15, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.00,
      }),
      // Lijnbaansgracht 293 (177613, s 44.82..48.94, st=7.62)
      houseSeg(44.82, 48.94, [[1.15, C.plinth], [99, C.charcoal]], [[4.05, 6.35]], {
        nBays: 2, doorIdx: 0, groundY: [1.25, 3.35], doorY: [1.15, 3.35], winW: 0.95,
      }),
      // Lijnbaansgracht 294 (177107, s 49.20..52.95, st=7.83)
      houseSeg(49.20, 52.95, [[1.15, C.plinth], [99, C.red]], [[4.05, 6.35]], {
        nBays: 2, doorIdx: 1, groundY: [1.25, 3.35], doorY: [1.15, 3.35], winW: 0.90,
      }),
      // Lijnbaansgracht 295 (171975, s 52.95..57.12, st=7.56)
      houseSeg(52.95, 57.12, [[1.15, C.plinth], [99, C.brick]], [[4.05, 6.35]], {
        nBays: 2, doorIdx: 0, groundY: [1.25, 3.35], doorY: [1.15, 3.35], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fLijnbaans);
      drawCorniceAt(tools, F, 0.15, 13.05, 3.10, 3.45, C.stone, 0, undefined, fl(6.6));
      drawGableTrimAt(tools, F, 6.60, 9.65, 5.20, 12.60, C.stone, true, fl(6.60));
      drawCorniceAt(tools, F, 19.65, 25.65, 10.65, 11.20, C.stone, 3, undefined, fl(22.6));
      drawCorniceAt(tools, F, 25.90, 33.30, 10.10, 10.65, C.stone, 3, undefined, fl(29.6));
      drawStoopAt(tools, F, 45.85, 1.55, 1.05, 0.95, true, fl(45.85));
      drawGableTrimAt(tools, F, 46.88, 7.65, 3.60, 11.25, C.stone, true, fl(46.88));
      drawStoopAt(tools, F, 52.00, 1.45, 1.05, 0.95, true, fl(52.00));
      drawGableTrimAt(tools, F, 51.07, 7.80, 3.40, 11.30, C.stone, true, fl(51.07));
      drawStoopAt(tools, F, 54.05, 1.55, 1.05, 0.95, true, fl(54.05));
      drawGableTrimAt(tools, F, 55.03, 7.55, 3.60, 11.25, C.stone, true, fl(55.03));
    },
  };

  // NE side/rear wing at Lijnbaansgracht 291-292
  const fEast291: Front = {
    tag: 'w03-129',
    a: [18.46, 9.23],
    b: [1.08, -4.60],
    n: norm2(0.6226, -0.7825),
    ownEdge: true,
    segs: [
      {s: [0.00, 10.92], bands: [[99, C.brick]], wins: []},
      houseSeg(10.93, 17.28, [[1.05, C.plinth], [99, C.charcoal]], [R1, R2, [10.05, 11.75]], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.95,
      }),
      houseSeg(17.28, 22.21, [[1.05, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 1, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.95,
      }),
    ],
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fTweede, fLijnbaans, fEast291]),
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
