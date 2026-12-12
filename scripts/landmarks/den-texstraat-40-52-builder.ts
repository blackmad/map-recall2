import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './den-texstraat-40-52-footprints.json';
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
  C.brick, // P0 8040 (#40)
  C.brick, // P1 9097 (#42)
  C.brick, // P2 9096 (#44)
  C.red,   // P3 8037 (#46)
  C.brick, // P4 9015 (#48)
  C.brick, // P5 1216 (#50)
  C.brick, // P6 1194 (#52)
];

/**
 * Den Texstraat 40-52 (7 pands, 1875-1885):
 * - Cohesive 3.5-storey late-19th-century brick row along the south side of Den Texstraat
 * - White keystone lintels, recessed portals (with red timber doors at #52), projecting cream erker (#40, #50)
 * - Cantilevered stone balconies with wrought-iron railings (#46) & bracketed eaves cornices with mansard dormers.
 */
export function buildDenTexstraat4052(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  // North street front along Den Texstraat (#52 East -> #40 West)
  const fNorth: Front = {
    tag: 'w02-5',
    a: [22.10, -4.86],
    b: [-20.26, -9.06],
    n: norm2(0.100, -0.995),
    ownEdge: true,
    segs: [
      // P6 #52 (1194, s 0..5.85, yt=14.37): dark brown brick with red double doors
      houseSeg(0.00, 5.85, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 1, groundY: RG_ST, doorY: [0.35, 3.05], doorCol: C.red, winW: 0.96,
      }),
      // P5 #50 (1216, s 6.14..12.24, pieces [6.14..8.39], [10.11..12.24], yt=14.50)
      houseSeg(6.14, 8.39, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 1, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 0.95, margin: 0.30,
      }),
      houseSeg(10.11, 12.24, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 1, doorIdx: -1, groundY: RG_ST, winW: 0.95, margin: 0.30,
      }),
      // P4 #48 (9015, s 12.24..18.44, yt=14.63)
      houseSeg(12.24, 18.44, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.00,
      }),
      // P3 #46 (8037, s 18.44..24.64, yt=14.54)
      houseSeg(18.44, 24.64, [[1.10, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.00,
      }),
      // P2 #44 (9096, s 24.64..30.66, yt=14.23)
      houseSeg(24.64, 30.66, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.00,
      }),
      // P1 #42 (9097, s 30.66..36.64, yt=14.47)
      houseSeg(30.66, 36.64, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.00,
      }),
      // P0 #40 (8040, s 36.64..42.57, yt=14.47)
      houseSeg(36.64, 42.57, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 0.98,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNorth);
      drawSpeklagenAt(tools, F, 0.20, 42.40, [3.75, 7.00, 9.85], C.stone, fl(21.0));
      for (const sx of [2.92, 7.26, 13.45, 23.40, 25.85, 35.45, 37.80]) {
        drawStoopAt(tools, F, sx, 1.35, 0.35, 0.65, false, fl(sx));
        drawPortalAt(tools, F, sx, 0.35, 3.30, 1.35, C.stone, fl(sx));
      }
      drawOrielAt(tools, F, 9.25, 4.15, 6.95, 2.25, 0.62, C.stone, C.frame, fl(9.25));
      drawOrielAt(tools, F, 41.35, 4.15, 6.95, 2.05, 0.58, C.stone, C.frame, fl(41.35));
      drawBalconyAt(tools, F, 19.65, 7.15, 2.15, 0.72, C.stone, C.charcoal, fl(19.65));
      drawCorniceAt(tools, F, 0.15, 42.45, 13.80, 14.40, C.stone, 14, undefined, fl(21.0));
      drawDormerRowAt(tools, F, 2.5, 40.0, 5, 14.7, fl, 1.30, 1.20);
    },
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src, {
    extraPlain: w =>
      (w.cx < -17 && w.n[0] < -0.85) // West party wall against #38
      || (w.cx > 17 && w.n[0] > 0.85), // East party wall against #54
  });

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fNorth]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 14.8,
    setbackColour: C.brick,
    wallFor: w => pandColAt(src, w, PAND_COLS, C.brick),
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
