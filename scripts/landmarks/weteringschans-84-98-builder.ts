import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './weteringschans-84-98-footprints.json';
import {
  bayRow,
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
  R4,
  RG_STOOP,
  SASH,
  type Col,
  type MultiPandSrc,
} from './ah07-east-kit';

const PAND_COLS: Col[] = [
  C.brick,    // P0 9448 (#84A-B)
  C.charcoal, // P1 9504 (#84E-F)
  C.red,      // P2 9450 (#86)
  C.charcoal, // P3 9449 (#88)
  C.red,      // P4 8128 (#90)
  C.brick,    // P5 9798 (#92)
  C.red,      // P6 9721 (#94)
  C.brick,    // P7 9720 (#96)
  C.brick,    // P8 9796 (#98)
];

/**
 * Weteringschans 84-98 (9 pands, 1873-1895):
 * - Eclectic & Neo-Renaissance 3-to-5-storey townhouses facing the Singelgracht
 * - Variegated dark brown, warm red-brown & charcoal-painted brick facades with rusticated souterrains
 * - Raised entrance portals, 1st-floor cream timber/stone erkers, wrought-iron balconies & bracketed cornices.
 */
export function buildWeteringschans8498(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  // North front along Weteringschans (#98 East -> #84A West)
  const fNorth: Front = {
    tag: 'w03-5',
    a: [33.75, -3.99],
    b: [-29.31, -10.25],
    n: norm2(0.100, -0.995),
    ownEdge: true,
    segs: [
      // P8 #98 (9796, s 0..7.03, 3 wall pieces [0..2.32], [2.30..4.53], [4.58..7.03], yt=17.3)
      houseSeg(0.00, 2.32, [[1.20, C.plinth], [99, C.brick]], [R1, R2, R3, [12.90, 14.80]], {
        nBays: 1, doorIdx: 0, groundY: RG_STOOP, doorY: [0.35, 3.15], winW: 1.00, margin: 0.35,
      }),
      houseSeg(2.30, 4.53, [[1.20, C.plinth], [99, C.brick]], [R1, R2, R3, [12.90, 14.80]], {
        nBays: 1, doorIdx: -1, groundY: RG_STOOP, winW: 1.00, margin: 0.35,
      }),
      houseSeg(4.58, 7.03, [[1.20, C.plinth], [99, C.brick]], [R1, R2, R3, [12.90, 14.80]], {
        nBays: 1, doorIdx: -1, groundY: RG_STOOP, winW: 1.05, margin: 0.35,
      }),
      // P7 #96 (9720, s 7.03..15.38, yt=17.96)
      houseSeg(7.03, 15.38, [[1.20, C.plinth], [99, C.brick]], [R1, R2, R3, [12.90, 14.90]], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [0.35, 3.15], winW: 1.15,
      }),
      // P6 #94 (9721, s 15.78..23.76, yt=15.56)
      houseSeg(15.78, 23.76, [[1.15, C.plinth], [99, C.red]], [R1, R2, R3, [12.75, 14.35]], {
        nBays: 3, doorIdx: 2, groundY: RG_STOOP, doorY: [0.35, 3.15], winW: 1.10,
      }),
      // P5 #92 (9798, s 23.76..31.03, pieces [23.76..25.85], [28.29..31.03], yt=17.80..20.75)
      houseSeg(23.76, 25.85, [[1.20, C.plinth], [99, C.brick]], [R1, R2, R3, R4, [15.40, 17.30]], {
        nBays: 1, doorIdx: 0, groundY: RG_STOOP, doorY: [0.35, 3.15], winW: 0.95, margin: 0.32,
      }),
      houseSeg(28.29, 31.03, [[1.20, C.plinth], [99, C.brick]], [R1, R2, R3, R4], {
        nBays: 1, doorIdx: -1, groundY: RG_STOOP, winW: 1.05, margin: 0.35,
      }),
      // P4 #90 (8128, s 31.03..37.50, pieces [31.03..32.73], [34.00..35.05], [35.07..37.50], yt=20.13)
      houseSeg(31.03, 32.73, [[1.20, C.plinth], [99, C.red]], [R1, R2, R3, R4, [15.40, 17.40]], {
        nBays: 1, doorIdx: -1, groundY: RG_STOOP, winW: 0.85, margin: 0.25,
      }),
      houseSeg(35.07, 37.50, [[1.20, C.plinth], [99, C.red]], [R1, R2, R3, R4, [15.40, 17.40]], {
        nBays: 1, doorIdx: 0, groundY: RG_STOOP, doorY: [0.35, 3.15], winW: 1.00, margin: 0.35,
      }),
      // P3 #88 (9449, s 37.50..44.09, yt=20.10): charcoal-painted brick
      houseSeg(37.50, 44.09, [[1.20, C.plinth], [99, C.charcoal]], [R1, R2, R3, R4, [15.40, 17.40]], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [0.35, 3.15], winW: 1.05,
      }),
      // P2 #86 (9450, s 44.08..51.13, pieces [44.08..48.62], [48.63..51.13], yt=20.75)
      houseSeg(44.08, 48.62, [[1.20, C.plinth], [99, C.red]], [R1, R2, R3, R4, [15.40, 17.40]], {
        nBays: 2, doorIdx: -1, groundY: RG_STOOP, winW: 1.05, margin: 0.35,
      }),
      houseSeg(48.63, 51.13, [[1.20, C.plinth], [99, C.red]], [R1, R2, R3, R4, [15.40, 17.40]], {
        nBays: 1, doorIdx: 0, groundY: RG_STOOP, doorY: [0.35, 3.15], winW: 1.00, margin: 0.35,
      }),
      // P1 #84E-F (9504, s 51.13..57.14, yt=20.79): charcoal-painted brick
      houseSeg(51.13, 57.14, [[1.20, C.plinth], [99, C.charcoal]], [R1, R2, R3, R4, [15.40, 17.40]], {
        nBays: 3, doorIdx: 2, groundY: RG_STOOP, doorY: [0.35, 3.15], winW: 1.00,
      }),
      // P0 #84A-B (9448, s 57.14..63.37, pieces [57.14..61.29], [61.30..63.37], yt=15.45)
      houseSeg(57.14, 61.29, [[1.15, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 2, doorIdx: -1, groundY: RG_STOOP, winW: 1.00, margin: 0.35,
      }),
      houseSeg(61.30, 63.37, [[1.15, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 1, doorIdx: 0, groundY: RG_STOOP, doorY: [0.35, 3.15], winW: 0.95, margin: 0.30,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNorth);
      // Speklagen sandstone courses
      drawSpeklagenAt(tools, F, 0.20, 23.60, [3.95, 7.05, 9.90, 12.65], C.stone, fl(11.5));
      drawSpeklagenAt(tools, F, 37.65, 63.20, [3.95, 7.05, 9.90, 12.65], C.stone, fl(48.0));
      // Raised stoops & entrance portals
      for (const sx of [1.16, 8.60, 22.20, 24.80, 36.28, 38.75, 49.88, 55.80, 62.34]) {
        drawStoopAt(tools, F, sx, 1.55, 0.90, 0.95, true, fl(sx));
        drawPortalAt(tools, F, sx, 0.90, 3.45, 1.45, C.stone, fl(sx));
      }
      // 1st-floor cream projecting erkers & balconies
      drawOrielAt(tools, F, 11.20, 4.15, 6.90, 2.35, 0.65, C.stone, C.frame, fl(11.20));
      drawBalconyAt(tools, F, 11.20, 7.20, 2.45, 0.72, C.stone, C.charcoal, fl(11.20));
      drawOrielAt(tools, F, 27.15, 4.15, 6.95, 2.25, 0.60, C.stone, C.frame, fl(27.15));
      drawBalconyAt(tools, F, 27.15, 7.20, 2.35, 0.72, C.stone, C.charcoal, fl(27.15));
      drawOrielAt(tools, F, 33.85, 4.15, 6.95, 2.15, 0.60, C.stone, C.frame, fl(33.85));
      drawOrielAt(tools, F, 59.20, 4.15, 6.95, 2.45, 0.65, C.stone, C.frame, fl(59.20));
      drawBalconyAt(tools, F, 40.80, 7.15, 2.15, 0.72, C.stone, C.charcoal, fl(40.80));
      drawBalconyAt(tools, F, 53.60, 7.15, 2.15, 0.72, C.stone, C.charcoal, fl(53.60));
      // Eaves cornices per house height tier
      drawCorniceAt(tools, F, 0.10, 7.00, 16.70, 17.25, C.stone, 3, undefined, fl(3.5));
      drawCorniceAt(tools, F, 7.10, 15.35, 17.30, 17.90, C.stone, 4, undefined, fl(11.2));
      drawCorniceAt(tools, F, 15.80, 23.70, 14.95, 15.50, C.stone, 3, undefined, fl(19.8));
      drawCorniceAt(tools, F, 23.80, 31.00, 19.90, 20.55, C.stone, 3, undefined, fl(27.2));
      drawCorniceAt(tools, F, 31.10, 37.45, 19.40, 20.05, C.stone, 3, undefined, fl(34.2));
      drawCorniceAt(tools, F, 37.55, 57.10, 19.80, 20.50, C.stone, 8, undefined, fl(47.5));
      drawCorniceAt(tools, F, 57.20, 63.30, 14.80, 15.40, C.stone, 3, undefined, fl(60.2));
      drawDormerRowAt(tools, F, 1.0, 23.0, 5, 15.8, fl, 1.35, 1.25);
    },
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src, {
    extraPlain: w =>
      (w.cx > 26 && w.n[0] > 0.85) // East party wall against #100
      || (w.cx < -26 && w.n[0] < -0.85), // West end wall facing Hotel Sphinx gap
  });

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fNorth]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 17.5,
    setbackColour: C.brick,
    wallFor: w => pandColAt(src, w, PAND_COLS, C.brick),
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
