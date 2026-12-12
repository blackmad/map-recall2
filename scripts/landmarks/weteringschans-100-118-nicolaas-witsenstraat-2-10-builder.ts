import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './weteringschans-100-118-nicolaas-witsenstraat-2-10-footprints.json';
import {
  bayRow,
  C,
  defaultDenTexZone,
  drawAwningAt,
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
  RG_ST,
  RG_STOOP,
  SASH,
  SHOP,
  shopSeg,
  type Col,
  type MultiPandSrc,
} from './ah07-east-kit';

const PAND_COLS: Col[] = [
  C.brick,    // P0 9800 (Weteringschans 100)
  C.brick,    // P1 9799 (102-104)
  C.brick,    // P2 9100 (106)
  C.red,      // P3 9102 (108)
  C.charcoal, // P4 9797 (110)
  C.brick,    // P5 9104 (112-114)
  C.brick,    // P6 9716 (116)
  C.red,      // P7 1227 (118)
  C.red,      // P8 1228 (Nic. Witsenstraat 2)
  C.red,      // P9 1193 (Nic. Witsenstraat 4-8)
  C.brick,    // P10 1197 (Nic. Witsenstraat 10 / Den Texstraat 59A)
];

/**
 * Weteringschans 100-118 & Nicolaas Witsenstraat 2-10 (11 pands, 1860-1896):
 * - Grand 4-to-5-storey Singelgracht mansions along Weteringschans with sandstone speklagen, wrought-iron balconies & dormers
 * - Curved corner restaurant Uliveto (#118 / Nicolaas Witsenstraat 2) with cream shopfront surround & patinated green awnings
 * - Nicolaas Witsenstraat 4-10 & Den Texstraat 59A corner with recessed stoops, rusticated plinths & balconies.
 */
export function buildWeteringschans100118NicolaasWitsenstraat210(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  // North front along Weteringschans (#118 East -> #100 West)
  const fNorth: Front = {
    tag: 'w01-6',
    a: [26.03, -11.66],
    b: [-43.15, -18.51],
    n: norm2(0.100, -0.995),
    ownEdge: true,
    segs: [
      // P7 #118 (1227, s 0..5.73, pieces [0..4.25], [4.25..5.73], yt=16.23)
      shopSeg(0.00, 4.25, [[3.65, C.stone], [99, C.red]], [R1, R2, R3, [12.90, 14.80]], {
        nBays: 2, shopY: [0.25, 3.05], shopCols: 3, shopBack: C.dark, winW: 1.05,
      }),
      houseSeg(4.25, 5.73, [[3.65, C.stone], [99, C.red]], [R1, R2, R3, [12.90, 14.80]], {
        nBays: 1, doorIdx: -1, groundY: [0.35, 3.05], winW: 0.78, margin: 0.22,
      }),
      // P6 #116 (9716, s 5.73..12.77, pieces [5.73..9.96], [9.96..11.93], yt=16.41..19.96)
      houseSeg(5.73, 9.96, [[1.20, C.plinth], [99, C.brick]], [R1, R2, R3, R4, [15.40, 17.30]], {
        nBays: 2, doorIdx: 0, groundY: RG_STOOP, doorY: [0.35, 3.15], winW: 1.00, margin: 0.35,
      }),
      houseSeg(9.96, 11.93, [[1.20, C.plinth], [99, C.brick]], [R1, R2, R3, R4], {
        nBays: 1, doorIdx: -1, groundY: RG_STOOP, winW: 0.95, margin: 0.30,
      }),
      // P5 #112-114 (9104, s 12.77..26.22, pieces [12.77..18.89], [19.89..26.22], yt=19.98)
      houseSeg(12.77, 18.89, [[1.25, C.plinth], [99, C.brick]], [R1, R2, R3, R4, [15.40, 17.40]], {
        nBays: 3, doorIdx: 2, groundY: RG_STOOP, doorY: [0.35, 3.15], winW: 1.05,
      }),
      houseSeg(19.89, 26.22, [[1.25, C.plinth], [99, C.brick]], [R1, R2, R3, R4, [15.40, 17.40]], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [0.35, 3.15], winW: 1.05,
      }),
      // P4 #110 (9797, s 26.22..33.30, pieces [26.22..28.46], [30.85..33.30], yt=19.07..20.50): charcoal-painted
      houseSeg(26.22, 28.46, [[1.20, C.plinth], [99, C.charcoal]], [R1, R2, R3, R4, [15.40, 17.20]], {
        nBays: 1, doorIdx: -1, groundY: RG_STOOP, winW: 1.00, margin: 0.35,
      }),
      houseSeg(30.85, 33.30, [[1.20, C.plinth], [99, C.charcoal]], [R1, R2, R3, R4, [15.40, 17.20]], {
        nBays: 1, doorIdx: 0, groundY: RG_STOOP, doorY: [0.35, 3.15], winW: 1.00, margin: 0.35,
      }),
      // P3 #108 (9102, s 33.30..40.59, yt=14.17)
      houseSeg(33.30, 40.59, [[1.15, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [0.35, 3.15], winW: 1.05,
      }),
      // P2 #106 (9100, s 40.59..47.82, yt=16.60)
      houseSeg(40.59, 47.82, [[1.15, C.plinth], [99, C.brick]], [R1, R2, R3, [12.90, 14.80]], {
        nBays: 3, doorIdx: 2, groundY: RG_STOOP, doorY: [0.35, 3.15], winW: 1.05,
      }),
      // P1 #102-104 (9799, s 48.20..55.05, pieces [48.20..49.88], [52.56..55.05], yt=13.35)
      houseSeg(48.20, 49.88, [[1.15, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 1, doorIdx: -1, groundY: RG_STOOP, winW: 0.85, margin: 0.25,
      }),
      houseSeg(52.56, 55.05, [[1.15, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 1, doorIdx: 0, groundY: RG_STOOP, doorY: [0.35, 3.15], winW: 1.00, margin: 0.35,
      }),
      // P0 #100 (9800, s 55.05..69.52, pieces [55.05..56.95], [58.07..59.74], [59.77..64.54], [64.85..66.77], [66.78..69.52])
      houseSeg(55.05, 56.95, [[1.20, C.plinth], [99, C.brick]], [R1, R2, R3, R4, [15.10, 16.80]], {
        nBays: 1, doorIdx: -1, groundY: RG_STOOP, winW: 0.90, margin: 0.28,
      }),
      houseSeg(58.07, 59.74, [[1.20, C.plinth], [99, C.brick]], [R1, R2, R3, R4, [15.10, 16.80]], {
        nBays: 1, doorIdx: -1, groundY: RG_STOOP, winW: 0.85, margin: 0.25,
      }),
      houseSeg(59.77, 64.54, [[1.20, C.plinth], [99, C.brick]], [R1, R2, R3, R4, [15.10, 16.80]], {
        nBays: 2, doorIdx: 0, groundY: RG_STOOP, doorY: [0.35, 3.15], winW: 1.05, margin: 0.35,
      }),
      houseSeg(64.85, 66.77, [[1.20, C.plinth], [99, C.brick]], [R1, R2, R3, R4, [15.10, 16.80]], {
        nBays: 1, doorIdx: -1, groundY: RG_STOOP, winW: 0.90, margin: 0.28,
      }),
      houseSeg(66.78, 69.52, [[1.20, C.plinth], [99, C.brick]], [R1, R2, R3, R4, [15.10, 16.80]], {
        nBays: 1, doorIdx: 0, groundY: RG_STOOP, doorY: [0.35, 3.15], winW: 1.05, margin: 0.35,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNorth);
      drawSpeklagenAt(tools, F, 5.80, 47.70, [3.95, 7.05, 9.90, 12.65], C.stone, fl(25.0));
      drawSpeklagenAt(tools, F, 55.15, 69.40, [3.95, 7.05, 9.90, 12.65], C.stone, fl(62.0));
      for (const sx of [6.80, 17.60, 21.10, 32.05, 34.60, 46.50, 53.80, 61.00, 68.15]) {
        drawStoopAt(tools, F, sx, 1.45, 0.85, 0.88, true, fl(sx));
        drawPortalAt(tools, F, sx, 0.85, 3.40, 1.40, C.stone, fl(sx));
      }
      drawOrielAt(tools, F, 29.65, 4.15, 6.90, 2.35, 0.65, C.stone, C.frame, fl(29.65));
      drawOrielAt(tools, F, 51.20, 4.15, 6.90, 2.25, 0.60, C.stone, C.frame, fl(51.20));
      for (const bx of [15.80, 19.40, 23.10, 44.20, 62.20]) {
        drawBalconyAt(tools, F, bx, 7.20, 2.15, 0.70, C.stone, C.charcoal, fl(bx));
      }
      drawCorniceAt(tools, F, 0.10, 5.65, 15.55, 16.15, C.stone, 3, undefined, fl(2.8));
      drawCorniceAt(tools, F, 5.80, 33.20, 18.80, 19.50, C.stone, 10, undefined, fl(19.5));
      drawCorniceAt(tools, F, 33.40, 40.50, 13.55, 14.10, C.stone, 3, undefined, fl(36.9));
      drawCorniceAt(tools, F, 40.65, 47.75, 15.95, 16.55, C.stone, 3, undefined, fl(44.2));
      drawCorniceAt(tools, F, 48.20, 55.00, 12.75, 13.30, C.stone, 3, undefined, fl(51.6));
      drawCorniceAt(tools, F, 55.15, 69.40, 17.55, 18.20, C.stone, 6, undefined, fl(62.2));
      drawDormerRowAt(tools, F, 14.0, 25.0, 3, 19.9, fl, 1.40, 1.30);
    },
  };

  // East front along Nicolaas Witsenstraat (#10 South -> #2 / Weteringschans 118 North)
  const fEast: Front = {
    tag: 'w04-96',
    a: [23.41, 28.51],
    b: [27.24, -10.23],
    n: norm2(0.995, 0.100),
    ownEdge: true,
    segs: [
      // P9 Nic. Witsenstraat 4-8 (1193, s 0..15.15, pieces [0..10.02], [10.01..15.15], yt=14.70)
      houseSeg(0.00, 10.02, [[1.15, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 4, doorIdx: [0, 3], groundY: RG_ST, doorY: [0.25, 2.95], winW: 1.05,
      }),
      houseSeg(10.01, 15.15, [[1.15, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 2, doorIdx: 1, groundY: RG_ST, doorY: [0.25, 2.95], winW: 1.05,
      }),
      // P8 Nic. Witsenstraat 2 (1228, s 15.15..25.97, yt=18.26): shopfront + Uliveto green awning
      {
        s: [15.15, 25.97],
        bands: [[3.65, C.stone], [99, C.red]],
        wins: [
          {s: 16.55, w: 1.05, y: [0.45, 3.05], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.dark}},
          {s: 18.70, w: 1.35, y: [0.45, 3.05], o: SASH(2)},
          {s: 22.85, w: 4.55, y: [0.35, 3.05], o: SHOP(3, C.dark)},
          ...bayRow(15.55, 25.60, 4, [R1, R2, R3, [12.90, 14.80]], {margin: 0.45, winW: 1.05}),
        ],
      },
      // P7 Weteringschans 118 east flank (1227, s 25.97..38.92, pieces [25.97..30.00], [30.00..38.92], yt=16.13)
      shopSeg(25.97, 30.00, [[3.65, C.stone], [99, C.red]], [R1, R2, R3, [12.90, 14.70]], {
        nBays: 2, shopY: [0.35, 3.05], shopCols: 2, shopBack: C.dark, winW: 0.95,
      }),
      shopSeg(30.00, 38.92, [[3.65, C.stone], [99, C.red]], [R1, R2, R3, [12.90, 14.70]], {
        nBays: 3, shopY: [0.35, 3.05], shopCols: 3, shopBack: C.dark, winW: 1.10,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEast);
      drawSpeklagenAt(tools, F, 0.20, 38.75, [3.75, 7.05, 9.90, 12.65], C.stone, fl(19.5));
      drawStoopAt(tools, F, 16.55, 1.45, 0.55, 0.78, true, fl(16.55));
      // Distinctive green restaurant awnings at Uliveto corner (Nic. Witsenstraat 2 / Weteringschans 118)
      drawAwningAt(tools, F, 22.85, 3.15, 5.10, 1.05, C.copper, fl(22.85));
      drawAwningAt(tools, F, 31.80, 3.15, 7.40, 1.05, C.copper, fl(31.80));
      drawCorniceAt(tools, F, 0.15, 15.10, 14.05, 14.65, C.stone, 5, undefined, fl(7.5));
      drawCorniceAt(tools, F, 15.20, 25.90, 17.55, 18.20, C.stone, 4, undefined, fl(20.5));
      drawCorniceAt(tools, F, 26.05, 38.80, 15.55, 16.15, C.stone, 5, undefined, fl(32.5));
    },
  };

  // South front of P10 (Den Texstraat 59A / Nic. Witsenstraat 10)
  const fSouth: Front = {
    tag: 'w06-186',
    a: [11.68, 32.98],
    b: [22.88, 34.00],
    n: norm2(-0.100, 0.995),
    ownEdge: true,
    segs: [
      houseSeg(0.00, 4.35, [[1.15, C.plinth], [99, C.brick]], [R1, R2, R3, [12.90, 14.60]], {
        nBays: 2, doorIdx: 1, groundY: RG_ST, doorY: [0.25, 2.95], winW: 0.95, margin: 0.35,
      }),
      houseSeg(4.71, 6.81, [[1.15, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 1, doorIdx: 0, groundY: RG_ST, doorY: [0.25, 2.95], winW: 0.95, margin: 0.35,
      }),
      houseSeg(6.81, 10.07, [[1.15, C.plinth], [99, C.brick]], [R1, R2, R3, [12.90, 14.60]], {
        nBays: 1, doorIdx: -1, groundY: RG_ST, winW: 1.15, margin: 0.35,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth);
      drawBalconyAt(tools, F, 8.40, 7.20, 1.95, 0.70, C.stone, C.charcoal, fl(8.40));
      drawCorniceAt(tools, F, 0.15, 10.00, 15.55, 16.15, C.stone, 4, undefined, fl(5.0));
    },
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src, {
    extraPlain: w =>
      (w.cx < -39 && w.n[0] < -0.85) // West party wall against #98
      || (w.cz > 25 && w.n[1] > 0.75 && w.cx < 15), // South party wall of P9/P10 against Den Texstraat 57
  });

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fNorth, fEast, fSouth]),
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
