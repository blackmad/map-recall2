import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './den-texstraat-45-57-footprints.json';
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
  C.brick, // P0 9792 (#45)
  C.brick, // P1 9095 (#47)
  C.brick, // P2 9791 (#49)
  C.brick, // P3 9090 (#51)
  C.red,   // P4 9789 (#53)
  C.brick, // P5 9091 (#55)
  C.brick, // P6 9092 (#57)
];

/**
 * Den Texstraat 45-57 (7 pands, 1870-1880):
 * - Cohesive 3.5-storey dark brown and warm red-brown brick Eclectic row on the north side of Den Texstraat
 * - Rusticated stone plinths, recessed portals, white sandstone keystones & speklagen
 * - Projecting 1st-floor cream erkers (#45, #49), wrought-iron balconies & mansard dormers.
 */
export function buildDenTexstraat4557(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  // South street front along Den Texstraat (#45 West -> #57 East)
  const fSouth: Front = {
    tag: 'w02-186',
    a: [-22.06, 2.76],
    b: [19.52, 6.94],
    n: norm2(-0.100, 0.995),
    ownEdge: true,
    segs: [
      // P0 #45 (9792, s 0..6.25, pieces [0..2.21], [2.22..4.03], [4.03..6.25], yt=14.57)
      houseSeg(0.00, 2.21, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 1, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 0.95, margin: 0.30,
      }),
      houseSeg(2.22, 4.03, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 1, doorIdx: -1, groundY: RG_ST, winW: 0.90, margin: 0.25,
      }),
      houseSeg(4.03, 6.25, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 1, doorIdx: -1, groundY: RG_ST, winW: 0.95, margin: 0.30,
      }),
      // P1 #47 (9095, s 6.25..12.41, yt=14.57)
      houseSeg(6.25, 12.41, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.00,
      }),
      // P2 #49 (9791, s 12.42..18.56, pieces [12.42..14.57], [16.36..18.56], yt=14.43)
      houseSeg(12.42, 14.57, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 1, doorIdx: -1, groundY: RG_ST, winW: 0.95, margin: 0.30,
      }),
      houseSeg(16.36, 18.56, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 1, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 0.95, margin: 0.30,
      }),
      // P3 #51 (9090, s 18.55..24.73, yt=14.47)
      houseSeg(18.55, 24.73, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.00,
      }),
      // P4 #53 (9789, s 24.73..30.77, pieces [24.73..26.86], [26.86..28.67], [28.67..30.77], yt=14.30)
      houseSeg(24.73, 26.86, [[1.10, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 1, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 0.95, margin: 0.30,
      }),
      houseSeg(26.86, 28.67, [[1.10, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 1, doorIdx: -1, groundY: RG_ST, winW: 0.90, margin: 0.25,
      }),
      houseSeg(28.67, 30.77, [[1.10, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 1, doorIdx: -1, groundY: RG_ST, winW: 0.95, margin: 0.30,
      }),
      // P5 #55 (9091, s 30.77..36.28, yt=13.69)
      houseSeg(30.77, 36.28, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 0.92,
      }),
      // P6 #57 (9092, s 36.28..41.79, yt=13.88)
      houseSeg(36.28, 41.79, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.35, 3.05], winW: 0.92,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth);
      drawSpeklagenAt(tools, F, 0.20, 41.60, [3.75, 7.00, 9.85], C.stone, fl(20.0));
      for (const sx of [1.10, 7.45, 17.46, 23.55, 25.80, 31.85, 40.70]) {
        drawStoopAt(tools, F, sx, 1.35, 0.35, 0.65, false, fl(sx));
        drawPortalAt(tools, F, sx, 0.35, 3.30, 1.35, C.stone, fl(sx));
      }
      drawOrielAt(tools, F, 3.12, 4.15, 6.95, 2.05, 0.58, C.stone, C.frame, fl(3.12));
      drawOrielAt(tools, F, 15.46, 4.15, 6.95, 2.25, 0.62, C.stone, C.frame, fl(15.46));
      drawBalconyAt(tools, F, 9.35, 7.15, 2.05, 0.68, C.stone, C.charcoal, fl(9.35));
      drawBalconyAt(tools, F, 27.76, 7.15, 2.05, 0.68, C.stone, C.charcoal, fl(27.76));
      drawCorniceAt(tools, F, 0.15, 30.70, 13.75, 14.35, C.stone, 10, undefined, fl(15.0));
      drawCorniceAt(tools, F, 30.80, 41.70, 13.15, 13.75, C.stone, 5, undefined, fl(36.2));
      drawDormerRowAt(tools, F, 2.5, 39.5, 5, 14.3, fl, 1.30, 1.20);
    },
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src, {
    extraPlain: w =>
      (w.cx < -19 && w.n[0] < -0.85) // West party wall against #43
      || (w.cx > 17 && w.n[0] > 0.85), // East party wall against Den Texstraat 59A
  });

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fSouth]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 14.6,
    setbackColour: C.brick,
    wallFor: w => pandColAt(src, w, PAND_COLS, C.brick),
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
