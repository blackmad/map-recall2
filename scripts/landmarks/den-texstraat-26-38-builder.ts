import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './den-texstraat-26-38-footprints.json';
import {
  C,
  defaultDenTexZone,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerRowAt,
  drawOrielAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  pandColAt,
  prepareDenTexShell,
  R1,
  R2,
  R3,
  RG_ST,
  type Col,
  type MultiPandSrc,
} from './ah07-east-kit';

const PAND_COLS: Col[] = [
  C.brick, // P0 9507 (#26)
  C.brick, // P1 9508 (#28)
  C.brick, // P2 9506 (#30)
  C.brick, // P3 8125 (#30A)
  C.brick, // P4 8038 (#32)
  C.red,   // P5 9099 (#34)
  C.red,   // P6 9793 (#36)
  C.brick, // P7 8039 (#38)
];

/**
 * Den Texstraat 26-38 (8 pands, 1872-1905):
 * - Three-to-four-storey Eclectic townhouses along the south side of Den Texstraat
 * - Dark brown & warm red-brown brickwork with rusticated grey stone plinths, white keystones & sandstone speklagen
 * - Projecting 1st-floor cream erkers (#28, #38), cantilevered iron balconies (#30A, #34, #36) & mansard dormers.
 */
export function buildDenTexstraat2638(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  // North street front along Den Texstraat (#38 East -> #26 West)
  const fNorth: Front = {
    tag: 'w01-6',
    a: [26.07, -5.08],
    b: [-24.19, -10.17],
    n: norm2(0.100, -0.995),
    ownEdge: true,
    segs: [
      // P7 #38 (8039, s 0..6.16, yt=14.18)
      houseSeg(0.00, 6.16, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.00,
      }),
      // P6 #36 (9793, s 6.16..12.55, pieces [6.16..8.02], [8.05..10.32], [10.33..12.55], yt=14.82)
      houseSeg(6.16, 8.02, [[1.10, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 1, doorIdx: -1, groundY: RG_ST, winW: 0.90, margin: 0.28,
      }),
      houseSeg(8.05, 10.32, [[1.10, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 1, doorIdx: -1, groundY: RG_ST, winW: 1.00, margin: 0.30,
      }),
      houseSeg(10.33, 12.55, [[1.10, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 1, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 0.95, margin: 0.30,
      }),
      // P5 #34 (9099, s 12.55..19.06, yt=14.85)
      houseSeg(12.55, 19.06, [[1.10, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.05,
      }),
      // P4 #32 (8038, s 19.06..25.56, yt=15.11)
      houseSeg(19.06, 25.56, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.05,
      }),
      // P3 #30A (8125, s 25.56..32.17, yt=15.12)
      houseSeg(25.56, 32.17, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.05,
      }),
      // P2 #30 (9506, s 32.17..38.26, yt=13.42)
      houseSeg(32.17, 38.26, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.00,
      }),
      // P1 #28 (9508, s 38.26..44.38, yt=13.33)
      houseSeg(38.26, 44.38, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.00,
      }),
      // P0 #26 (9507, s 44.38..50.52, yt=14.34)
      houseSeg(44.38, 50.52, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNorth);
      drawSpeklagenAt(tools, F, 0.20, 50.30, [3.75, 7.00, 9.85], C.stone, fl(25.0));
      for (const sx of [5.00, 11.44, 13.75, 24.35, 26.75, 37.05, 39.45, 49.30]) {
        drawStoopAt(tools, F, sx, 1.35, 0.35, 0.65, false, fl(sx));
        drawPortalAt(tools, F, sx, 0.35, 3.30, 1.35, C.stone, fl(sx));
      }
      drawOrielAt(tools, F, 1.25, 4.15, 6.95, 2.05, 0.58, C.stone, C.frame, fl(1.25));
      drawOrielAt(tools, F, 43.10, 4.15, 6.95, 2.05, 0.58, C.stone, C.frame, fl(43.10));
      drawBalconyAt(tools, F, 9.18, 7.15, 2.15, 0.70, C.stone, C.charcoal, fl(9.18));
      drawBalconyAt(tools, F, 15.80, 7.15, 2.15, 0.70, C.stone, C.charcoal, fl(15.80));
      drawBalconyAt(tools, F, 28.86, 7.15, 2.15, 0.70, C.stone, C.charcoal, fl(28.86));
      // Eaves cornices
      drawCorniceAt(tools, F, 0.15, 6.10, 13.55, 14.15, C.stone, 3, undefined, fl(3.1));
      drawCorniceAt(tools, F, 6.20, 32.10, 14.30, 14.95, C.stone, 10, undefined, fl(19.0));
      drawCorniceAt(tools, F, 32.20, 44.30, 12.75, 13.30, C.stone, 5, undefined, fl(38.2));
      drawCorniceAt(tools, F, 44.40, 50.45, 13.70, 14.30, C.stone, 3, undefined, fl(47.4));
      drawDormerRowAt(tools, F, 3.0, 47.5, 5, 14.6, fl, 1.30, 1.20);
    },
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src, {
    extraPlain: w =>
      (w.cx < -21 && w.n[0] < -0.85) // West party wall against excluded 9378
      || (w.cx > 21 && w.n[0] > 0.85), // East party wall against #40
  });

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fNorth]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 15.2,
    setbackColour: C.brick,
    wallFor: w => pandColAt(src, w, PAND_COLS, C.brick),
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
