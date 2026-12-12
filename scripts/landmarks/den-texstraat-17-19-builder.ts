import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './den-texstraat-17-19-footprints.json';
import {
  C,
  defaultDenTexZone,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerRowAt,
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
  C.brick, // P0 9382 (#17A-B)
  C.red,   // P1 9381 (#19)
];

/**
 * Den Texstraat 17-19 (2 pands, 1876 & 1905):
 * - Paired 3.5-storey late-19th/early-20th-century townhouses on the north side of Den Texstraat
 * - Dark brown & warm red-brown brick with grey stone plinth, paired recessed portals & white sandstone speklagen
 * - 1st-floor wrought-iron balcony at #19 & slate mansard roof with white-framed dormers.
 */
export function buildDenTexstraat1719(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  // South street front along Den Texstraat (#17 West -> #19 East)
  const fSouth: Front = {
    tag: 'w01-186',
    a: [-6.88, 7.57],
    b: [5.25, 8.78],
    n: norm2(-0.100, 0.995),
    ownEdge: true,
    segs: [
      // P0 #17 (9382, s 0..6.09, pieces [0..3.96], [3.96..6.09], yt=14.40)
      houseSeg(0.00, 3.96, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 2, doorIdx: 1, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.00, margin: 0.35,
      }),
      houseSeg(3.96, 6.09, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 1, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 0.95, margin: 0.30,
      }),
      // P1 #19 (9381, s 6.09..12.19, pieces [6.09..8.21], [8.21..12.19], yt=14.43)
      houseSeg(6.09, 8.21, [[1.10, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 1, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 0.95, margin: 0.30,
      }),
      houseSeg(8.21, 12.19, [[1.10, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 2, doorIdx: -1, groundY: RG_ST, winW: 1.00, margin: 0.35,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth);
      drawSpeklagenAt(tools, F, 0.20, 12.00, [3.75, 7.00, 9.85], C.stone, fl(6.1));
      for (const sx of [2.95, 5.02, 7.15]) {
        drawStoopAt(tools, F, sx, 1.35, 0.35, 0.65, false, fl(sx));
        drawPortalAt(tools, F, sx, 0.35, 3.30, 1.35, C.stone, fl(sx));
      }
      drawBalconyAt(tools, F, 10.20, 4.15, 2.35, 0.65, C.stone, C.charcoal, fl(10.20));
      drawCorniceAt(tools, F, 0.15, 12.05, 13.75, 14.35, C.stone, 5, undefined, fl(6.1));
      drawDormerRowAt(tools, F, 1.5, 10.6, 2, 14.6, fl, 1.40, 1.25);
    },
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src, {
    extraPlain: w =>
      (w.cx < -4 && w.n[0] < -0.85) // West party wall against #15
      || (w.cx > 4 && w.n[0] > 0.85), // East party wall against #21
  });

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fSouth]),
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
