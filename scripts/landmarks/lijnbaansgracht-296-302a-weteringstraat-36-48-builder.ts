import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './lijnbaansgracht-296-302a-weteringstraat-36-48-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawCorniceAt,
  drawGableTrimAt,
  drawPortalAt,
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
 * Lijnbaansgracht 296-302A & Weteringstraat 36-48 (12 pands):
 * - Lijnbaansgracht 296-302: historic canal row with #301-302 paired brown-brick neck-gable houses & shared stone stoop
 * - Lijnbaansgracht 302A & Weteringstraat 48: white-stuccoed corner house with teal ground doors turning into Weteringstraat
 * - Weteringstraat 40-46: 1820-1875 brown-brick townhouses with sandstone portal #46 & ground workshop/garage bays.
 */
export function buildLijnbaansgracht296302aWeteringstraat3648(_w: number, _d: number, b: BuildingTools) {
  const src = prepareWeteringShell(source as unknown as MultiPandSrc, true);

  // SW canal front along Lijnbaansgracht (#296 -> #302A -> Weteringstraat 48 south side)
  const fLijnbaans: Front = {
    tag: 'w01-218',
    a: [-27.23, -10.03],
    b: [11.30, 20.51],
    n: norm2(-0.6212, 0.7837),
    ownEdge: true,
    segs: [
      // #296 (171976, s 0..6.29, st=9.36)
      houseSeg(0.00, 6.29, [[1.05, C.plinth], [99, C.brick]], [R1, [7.15, 8.95]], {
        nBays: 2, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.00,
      }),
      // #297 (171977, s 6.29..12.50, st=7.76)
      houseSeg(6.29, 12.50, [[1.05, C.plinth], [99, C.charcoal]], [[3.95, 6.25]], {
        nBays: 2, doorIdx: 1, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.00,
      }),
      // #298 (171973, s 12.50..19.07, yt=10.02)
      houseSeg(12.50, 19.07, [[3.25, C.plinth], [99, C.brick]], [R1, [7.15, 9.15]], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.00,
      }),
      // #299 (177025, s 19.07..25.42, st=11.17)
      houseSeg(19.07, 25.42, [[1.10, C.plinth], [99, C.red]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.95,
      }),
      // #301 (176833, s 25.42..28.57, st=9.52)
      houseSeg(25.42, 28.57, [[1.20, C.plinth], [99, C.brick]], [[4.05, 6.35], [7.05, 8.95]], {
        nBays: 2, doorIdx: 1, groundY: [1.30, 3.35], doorY: [1.20, 3.35], winW: 0.85,
      }),
      // #302 (176832, s 28.57..31.71, st=9.61)
      houseSeg(28.57, 31.71, [[1.20, C.plinth], [99, C.brick]], [[4.05, 6.35], [7.05, 8.95]], {
        nBays: 2, doorIdx: 0, groundY: [1.30, 3.35], doorY: [1.20, 3.35], winW: 0.85,
      }),
      // #302A (176835, s 31.71..37.88, st=9.41): white stuccoed with teal door
      {
        s: [31.71, 37.88],
        bands: [[1.05, C.plinth], [99, C.stone]],
        wins: [
          {s: 33.40, w: 1.55, y: [0.25, 2.75], o: DOOR('copper')},
          {s: 36.15, w: 1.45, y: [0.35, 2.85], o: SHOP(2)},
          ...bayRow(32.10, 37.55, 2, [[4.05, 6.35], [7.05, 8.85]], {margin: 0.55, winW: 1.15}),
        ],
      },
      // Weteringstraat 48 south side (177026, s 37.88..49.17, yt=7.48)
      houseSeg(37.88, 49.17, [[1.05, C.plinth], [99, C.brick]], [[3.95, 6.25]], {
        nBays: 4, doorIdx: 2, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fLijnbaans);
      drawGableTrimAt(tools, F, 9.40, 7.80, 3.80, 11.45, C.stone, true, fl(9.40));
      drawStoopAt(tools, F, 28.57, 2.75, 1.15, 1.05, true, fl(28.57));
      drawGableTrimAt(tools, F, 27.00, 9.55, 2.90, 12.30, C.stone, true, fl(27.00));
      drawGableTrimAt(tools, F, 30.14, 9.60, 2.90, 12.40, C.stone, true, fl(30.14));
      drawCorniceAt(tools, F, 31.85, 37.75, 9.45, 10.15, C.stone, 3, undefined, fl(34.8));
      drawCorniceAt(tools, F, 38.00, 49.00, 6.90, 7.40, C.stone, 4, undefined, fl(43.5));
    },
  };

  // East front along Weteringstraat (#48 -> #46 -> #44 -> #42 -> #40)
  const fWetering: Front = {
    tag: 'w02-103',
    a: [11.50, 20.27],
    b: [18.53, -10.44],
    n: norm2(0.9748, 0.2232),
    ownEdge: true,
    segs: [
      // #48 (177026, s 0..6.46, st=7.83)
      houseSeg(0.00, 6.46, [[1.05, C.plinth], [99, C.brick]], [[3.95, 6.25]], {
        nBays: 3, doorIdx: 1, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.95,
      }),
      // #46 (176834, s 6.46..12.74, st=10.09): sandstone portal
      houseSeg(6.46, 12.74, [[3.35, C.stone], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [1.15, 3.25], doorY: [0.95, 3.25], winW: 0.98,
      }),
      // #44 (176830, s 12.74..18.15, yt=10.09)
      houseSeg(12.74, 18.15, [[1.05, C.plinth], [99, C.red]], [R1, R2], {
        nBays: 2, doorIdx: 1, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.00,
      }),
      // #42 (176831, s 18.15..21.74, st=9.19)
      houseSeg(18.15, 21.74, [[3.15, C.charcoal], [99, C.brick]], [[3.95, 6.25], [6.95, 8.65]], {
        nBays: 2, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.88,
      }),
      // #40 (171972, s 21.74..31.50, yt=9.67)
      {
        s: [21.74, 31.50],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 23.60, w: 2.35, y: [0.20, 2.75], o: SHOP(2, C.dark)},
          {s: 26.60, w: 1.25, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 29.40, w: 2.35, y: [0.20, 2.75], o: SHOP(2, C.dark)},
          ...bayRow(22.15, 31.10, 4, [R1, [7.05, 8.95]], {margin: 0.45, winW: 1.05}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWetering);
      drawStoopAt(tools, F, 7.65, 1.55, 0.95, 0.90, true, fl(7.65));
      drawPortalAt(tools, F, 7.65, 0.95, 3.25, 1.50, C.stone, fl(7.65));
      drawCorniceAt(tools, F, 6.55, 12.60, 9.60, 10.15, C.stone, 3, undefined, fl(9.6));
      drawCorniceAt(tools, F, 21.85, 31.35, 9.10, 9.65, C.stone, 5, undefined, fl(26.6));
    },
  };

  // NW return along Lijnbaansgracht 296 (w03-309)
  const fNW296: Front = {
    tag: 'w03-309',
    a: [-14.75, -25.64],
    b: [-27.23, -10.03],
    n: norm2(-0.7812, -0.6243),
    ownEdge: true,
    segs: [
      houseSeg(0.00, 7.44, [[1.05, C.plinth], [99, C.brick]], [[3.95, 6.25]], {
        nBays: 3, doorIdx: 1, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.95,
      }),
      shopSeg(7.44, 19.98, [[3.35, C.stone], [99, C.brick]], [[4.05, 6.35], [7.05, 8.85]], {
        nUpper: 4, sideDoorS: 17.80, shopY: [0.25, 2.85], shopCols: 4, winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNW296);
      drawCorniceAt(tools, F, 7.55, 19.85, 8.95, 9.50, C.stone, 5, undefined, fl(13.7));
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src, {extraPlain: w => w.yt < 6.5});
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fLijnbaans, fWetering, fNW296]),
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
