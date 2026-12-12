import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './den-texstraat-54-58-nicolaas-witsenstraat-12-18-footprints.json';
import {
  C,
  defaultDenTexZone,
  drawCorniceAt,
  drawDormerRowAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStepGableAt,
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
import {slab} from './nearbar-kit';

const PAND_COLS: Col[] = [
  C.brick,    // P0 1189 (Den Texstraat 54)
  C.brick,    // P1 1190 (56)
  C.red,      // P2 9093 (58)
  C.brick,    // P3 1196 (Nic. Witsenstraat 12 corner)
  C.brick,    // P4 1191 (Nic. Witsenstraat 14)
  C.charcoal, // P5 0225 (Nic. Witsenstraat 16, painted charcoal)
  C.brick,    // P6 0222 (Nic. Witsenstraat 18)
];

/**
 * Den Texstraat 54-58 & Nicolaas Witsenstraat 12-18 (7 pands, 1834-1891):
 * - North front along Den Texstraat (#54-58 & #12 corner) with sandstone speklagen & keystones
 * - East front along Nicolaas Witsenstraat (#12-18) featuring central charcoal-painted #16 with stepped gable crown
 * - South brick garden/end wall of #18 with diamond brick diaper trim & side garden door.
 */
export function buildDenTexstraat5458NicolaasWitsenstraat1218(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  // North front along Den Texstraat (Nic. Witsenstraat 12 East -> Den Texstraat 54 West)
  const fNorth: Front = {
    tag: 'w01-6',
    a: [14.23, -7.23],
    b: [-16.82, -10.38],
    n: norm2(0.100, -0.995),
    ownEdge: true,
    segs: [
      // P3 Nic. Witsenstraat 12 north flank (1196, s 0..13.96, pieces [0..6.56], [6.56..11.25], [11.25..13.96], yt=13.35)
      houseSeg(0.00, 6.56, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.05,
      }),
      houseSeg(6.56, 11.25, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 2, doorIdx: -1, groundY: RG_ST, winW: 1.00, margin: 0.35,
      }),
      houseSeg(11.25, 13.96, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 1, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.00, margin: 0.35,
      }),
      // P2 #58 (9093, s 13.96..19.30, yt=13.82)
      houseSeg(13.96, 19.30, [[1.10, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.05,
      }),
      // P1 #56 (1190, s 19.30..25.07, yt=13.98)
      houseSeg(19.30, 25.07, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.35, 3.05], winW: 0.96,
      }),
      // P0 #54 (1189, s 25.07..31.21, yt=14.38)
      houseSeg(25.07, 31.21, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNorth);
      drawSpeklagenAt(tools, F, 0.20, 31.00, [3.75, 7.00, 9.85], C.stone, fl(15.5));
      for (const sx of [5.35, 12.60, 15.20, 23.95, 26.25]) {
        drawStoopAt(tools, F, sx, 1.35, 0.35, 0.65, false, fl(sx));
        drawPortalAt(tools, F, sx, 0.35, 3.30, 1.35, C.stone, fl(sx));
      }
      drawCorniceAt(tools, F, 0.15, 13.90, 12.75, 13.32, C.stone, 6, undefined, fl(7.0));
      drawCorniceAt(tools, F, 14.00, 25.00, 13.25, 13.85, C.stone, 5, undefined, fl(19.5));
      drawCorniceAt(tools, F, 25.10, 31.15, 13.75, 14.35, C.stone, 3, undefined, fl(28.1));
      drawDormerRowAt(tools, F, 2.5, 29.0, 4, 14.4, fl, 1.30, 1.20);
    },
  };

  // East front along Nicolaas Witsenstraat (#18 South -> #12 North)
  const fEast: Front = {
    tag: 'w02-96',
    a: [12.14, 13.35],
    b: [15.25, -6.12],
    n: norm2(0.995, 0.100),
    ownEdge: true,
    segs: [
      // P6 #18 (0222, s 0.01..5.17, yt=14.43)
      houseSeg(0.01, 5.17, [[1.15, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.05,
      }),
      // P5 #16 (0225, s 5.17..10.16, yt=14.43): charcoal-painted centre house
      houseSeg(5.17, 10.16, [[1.15, C.plinth], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 2, doorIdx: 1, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.05,
      }),
      // P4 #14 (1191, s 10.15..15.18, yt=14.49)
      houseSeg(10.15, 15.18, [[1.15, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, groundY: RG_ST, doorY: [0.35, 3.05], winW: 1.05,
      }),
      // P3 #12 east flank (1196, s 15.17..19.73, pieces [15.17..16.85], [16.94..19.73], yt=16.32)
      houseSeg(15.17, 16.85, [[1.15, C.plinth], [99, C.brick]], [R1, R2, R3, [12.90, 14.70]], {
        nBays: 1, doorIdx: -1, groundY: RG_ST, winW: 0.85, margin: 0.25,
      }),
      houseSeg(16.94, 19.73, [[1.15, C.plinth], [99, C.brick]], [R1, R2, R3, [12.90, 14.70]], {
        nBays: 1, doorIdx: -1, groundY: RG_ST, winW: 1.05, margin: 0.35,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEast);
      drawSpeklagenAt(tools, F, 0.20, 19.60, [3.75, 7.00, 9.85, 12.60], C.stone, fl(9.8));
      for (const sx of [1.45, 8.70, 11.55]) {
        drawStoopAt(tools, F, sx, 1.35, 0.35, 0.65, false, fl(sx));
        drawPortalAt(tools, F, sx, 0.35, 3.30, 1.35, C.stone, fl(sx));
      }
      // Stepped gable crown on charcoal #16
      drawStepGableAt(tools, F, 7.66, 13.85, 4.40, 16.10, C.stone, 3, fl(7.66));
      drawCorniceAt(tools, F, 0.15, 15.10, 13.80, 14.40, C.stone, 6, undefined, fl(7.5));
      drawCorniceAt(tools, F, 15.20, 19.65, 15.65, 16.25, C.stone, 2, undefined, fl(17.4));
    },
  };

  // South garden/end wall of Nic. Witsenstraat 18 (w04-186) with side door & diaper trim
  const fSouthEnd: Front = {
    tag: 'w04-186',
    a: [2.48, 12.37],
    b: [12.14, 13.34],
    n: norm2(-0.100, 0.995),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 9.71],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.50, w: 0.95, y: [0.25, 2.45], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [], back: C.dark}},
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouthEnd);
      drawSpeklagenAt(tools, F, 0.20, 9.50, [3.75], C.stone, fl(4.8));
      slab(tools, F.f, 5.20, 1.45, 1.55, 1.55, 0.10, C.stone, fl(5.20) - 0.04);
      slab(tools, F.f, 5.20, 1.65, 1.15, 1.15, 0.12, C.red, fl(5.20) - 0.03);
      drawCorniceAt(tools, F, 0.15, 9.55, 13.80, 14.40, C.stone, 4, undefined, fl(4.8));
    },
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src, {
    extraPlain: w => w.cx < -14 && w.n[0] < -0.85, // West party wall against #52
  });

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fNorth, fEast, fSouthEnd]),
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
