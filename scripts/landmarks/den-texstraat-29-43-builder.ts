import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './den-texstraat-29-43-footprints.json';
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
  C.charcoal, // P0 8126 (#29)
  C.charcoal, // P1 9719 (#31)
  C.red,      // P2 9790 (#33)
  C.red,      // P3 9718 (#35)
  C.brick,    // P4 9794 (#37)
  C.brick,    // P5 9795 (#39)
  C.brick,    // P6 9717 (#41)
  C.red,      // P7 9094 (#43)
];

/**
 * Den Texstraat 29-43 (8 pands, 1858-1880):
 * - Three-to-four-storey Eclectic townhouses along the north side of Den Texstraat
 * - Charcoal-painted #29-31 with cream projecting erkers beside red-brick #33-35 with white speklagen and iron balconies
 * - Rusticated grey stone souterrains, recessed arched portals, bracketed eaves cornices & pitched roof dormers.
 */
export function buildDenTexstraat2943(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  // South street front along Den Texstraat (#29 West -> #43 East)
  const fSouth: Front = {
    tag: 'w02-186',
    a: [-25.96, 4.94],
    b: [23.79, 9.96],
    n: norm2(-0.100, 0.995),
    ownEdge: true,
    segs: [
      // P0 #29 (8126, s 0..6.47, pieces [0..5.06], [5.06..6.47], yt=14.20 / 11.60)
      houseSeg(0.00, 5.06, [[1.10, C.plinth], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.05, margin: 0.35,
      }),
      houseSeg(5.06, 6.47, [[1.10, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 1, doorIdx: -1, groundY: RG_ST, winW: 0.78, margin: 0.22,
      }),
      // P1 #31 (9719, s 6.47..12.95, yt=14.40)
      houseSeg(6.47, 12.95, [[1.10, C.plinth], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.05,
      }),
      // P2 #33 (9790, s 12.95..18.94, pieces [12.95..14.99], [14.99..16.85], [16.85..18.94])
      houseSeg(12.95, 14.99, [[1.10, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 1, doorIdx: -1, groundY: RG_ST, winW: 0.95, margin: 0.30,
      }),
      houseSeg(14.99, 16.85, [[1.10, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 1, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 0.90, margin: 0.28,
      }),
      houseSeg(16.85, 18.94, [[1.10, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 1, doorIdx: -1, groundY: RG_ST, winW: 0.95, margin: 0.30,
      }),
      // P3 #35 (9718, s 19.20..25.96, yt=14.45)
      houseSeg(19.20, 25.96, [[1.10, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.10,
      }),
      // P4 #37 (9794, s 25.96..31.96, pieces [25.96..27.86], [27.87..29.98], [29.97..31.96], yt=11.40)
      houseSeg(25.96, 27.86, [[1.10, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 1, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 0.90, margin: 0.28,
      }),
      houseSeg(27.87, 29.98, [[1.10, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 1, doorIdx: -1, groundY: RG_ST, winW: 1.00, margin: 0.32,
      }),
      houseSeg(29.97, 31.96, [[1.10, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 1, doorIdx: -1, groundY: RG_ST, winW: 0.95, margin: 0.30,
      }),
      // P5 #39 (9795, s 31.96..37.99, pieces [31.96..33.97], [33.95..36.03], [36.03..37.99], yt=14.29)
      houseSeg(31.96, 33.97, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 1, doorIdx: -1, groundY: RG_ST, winW: 0.95, margin: 0.30,
      }),
      houseSeg(33.95, 36.03, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 1, doorIdx: -1, groundY: RG_ST, winW: 1.00, margin: 0.30,
      }),
      houseSeg(36.03, 37.99, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 1, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 0.95, margin: 0.30,
      }),
      // P6 #41 (9717, s 37.99..44.01, yt=14.32)
      houseSeg(37.99, 44.01, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.00,
      }),
      // P7 #43 (9094, s 44.01..50.01, yt=14.28)
      houseSeg(44.01, 50.01, [[1.10, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth);
      drawSpeklagenAt(tools, F, 0.20, 49.80, [3.75, 7.00, 9.85], C.stone, fl(25.0));
      for (const sx of [1.25, 7.65, 15.92, 20.45, 26.91, 37.01, 39.10, 48.90]) {
        drawStoopAt(tools, F, sx, 1.35, 0.35, 0.65, false, fl(sx));
        drawPortalAt(tools, F, sx, 0.35, 3.30, 1.35, C.stone, fl(sx));
      }
      // Cream projecting 1st-floor erkers (#29, #31, #39) & wrought-iron balconies (#35, #41)
      drawOrielAt(tools, F, 1.40, 4.15, 6.95, 2.25, 0.62, C.stone, C.frame, fl(1.40));
      drawOrielAt(tools, F, 11.75, 4.15, 6.95, 2.25, 0.62, C.stone, C.frame, fl(11.75));
      drawOrielAt(tools, F, 34.99, 4.15, 6.95, 2.15, 0.58, C.stone, C.frame, fl(34.99));
      drawBalconyAt(tools, F, 22.58, 7.15, 2.15, 0.72, C.stone, C.charcoal, fl(22.58));
      drawBalconyAt(tools, F, 22.58, 10.00, 2.15, 0.65, C.stone, C.charcoal, fl(22.58));
      drawBalconyAt(tools, F, 41.00, 7.15, 2.05, 0.68, C.stone, C.charcoal, fl(41.00));
      // Cornices
      drawCorniceAt(tools, F, 0.15, 25.85, 13.70, 14.30, C.stone, 10, undefined, fl(13.0));
      drawCorniceAt(tools, F, 26.00, 31.90, 10.85, 11.40, C.stone, 3, undefined, fl(29.0));
      drawCorniceAt(tools, F, 32.00, 49.90, 13.65, 14.25, C.stone, 8, undefined, fl(41.0));
      drawDormerRowAt(tools, F, 3.0, 47.0, 5, 14.6, fl, 1.30, 1.20);
    },
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src, {
    extraPlain: w =>
      (w.cx < -22 && w.n[0] < -0.85) // West party wall against excluded 9509
      || (w.cx > 21 && w.n[0] > 0.85), // East party wall against #45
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
