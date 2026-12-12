import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './weteringschans-81-111-weteringstraat-60-86-footprints.json';
import {
  bayRow,
  C,
  defaultDenTexZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerAt,
  drawGablePeakAt,
  drawOrielAt,
  drawSpeklagenAt,
  drawStepGableAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareDenTexShell,
  R1,
  R2,
  R3,
  RG_ST,
  RG_STOOP,
  RIBBON,
  SASH,
  SHOP,
  slab,
  type MultiPandSrc,
} from './ah07-west-kit';

/**
 * Weteringschans 81-111 & Weteringstraat 60-86 (8 pands):
 * - #81-89 (1983): brown-brick office complex with projecting dark glazed bay stacks & canal-side loggias
 * - #91-99 (1879-1893): eclectic canal mansions — #91 white stucco w/ copper dome oriel, #93 red brick turret,
 *   #95-97 twin white bargeboard gables + wooden bays + raised stoops, #99 walnut bay
 * - #109-111 / Weteringstraat 60-86 (1900): curved dark-brick office with projecting bays & corner apartments.
 */
export function buildWeteringschans81111Weteringstraat6086(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  // 1. Weteringschans 81-89 SW street front
  const f81SW: Front = {
    tag: 'w02-218',
    a: [-15.40, 4.23],
    b: [12.03, 26.01],
    n: norm2(-0.6218, 0.7831),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 35.03],
        bands: [[0.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.75, w: 2.35, y: [0.15, 3.35], o: SHOP(2, C.dark)},
          {s: 6.45, w: 3.15, y: [0.15, 3.65], o: SHOP(3, C.dark)},
          {s: 14.95, w: 8.60, y: [0.25, 3.25], o: SHOP(4, C.dark)},
          {s: 26.20, w: 4.10, y: [0.85, 3.25], o: SHOP(3, C.dark)},
          ...bayRow(4.20, 8.80, 2, [[4.25, 6.25], [13.55, 15.25]], {margin: 0.30, winW: 1.25, sashO: SASH(2, C.dark)}),
          ...bayRow(12.20, 17.50, 2, [[7.05, 9.25], [10.05, 12.25], [13.05, 14.85]], {margin: 0.35, winW: 1.55, sashO: SASH(2, C.dark)}),
          ...bayRow(21.20, 34.40, 4, [[4.25, 6.25], [7.05, 9.25], [10.05, 12.25], [13.05, 14.85]], {
            margin: 0.40, winW: 1.45, sashO: SASH(2, C.dark),
          }),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, f81SW);
      // Dark projecting bay stacks on #81-89
      drawOrielAt(tools, F, 1.85, 4.10, 2.85, 8.80, 0.95, C.charcoal, fl(1.85));
      drawOrielAt(tools, F, 6.45, 7.05, 3.85, 8.80, 1.15, C.charcoal, fl(6.45));
      drawOrielAt(tools, F, 11.15, 4.10, 2.65, 8.60, 0.95, C.charcoal, fl(11.15));
      drawOrielAt(tools, F, 18.65, 4.10, 2.65, 8.60, 0.95, C.charcoal, fl(18.65));
      // Vertical steel pilaster bar at s=15.0
      slab(tools, F.f, 15.00, 0.25, 0.28, 12.80, 0.25, C.charcoal, fl(15.00));
      drawDormerAt(tools, F, 6.45, 16.05, 4.40, 2.15, 1.20, C.charcoal, C.flatRoof, fl(6.45) - 0.35);
    },
  };

  // 2. #81 NW corner wing
  const f81NW: Front = {
    tag: 'w05-298',
    a: [-7.68, -10.07],
    b: [-15.40, 4.23],
    n: norm2(-0.8800, -0.4751),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 16.25],
        bands: [[0.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 4.50, w: 6.40, y: [0.25, 3.25], o: SHOP(4, C.dark)},
          {s: 13.80, w: 3.10, y: [0.25, 3.25], o: SHOP(2, C.dark)},
          ...bayRow(5.80, 15.60, 4, [[4.25, 6.25], [7.05, 9.25], [10.05, 12.25], [13.05, 14.85]], {
            margin: 0.35, winW: 1.35, sashO: SASH(2, C.dark),
          }),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, f81NW);
      drawOrielAt(tools, F, 2.55, 4.10, 3.60, 8.80, 1.05, C.charcoal, fl(2.55));
    },
  };

  // 3. #81-99 NE Singelgracht rear canal side
  const fCanalRear: Front = {
    tag: 'w01-38',
    a: [25.84, 8.97],
    b: [-4.51, -14.39],
    n: norm2(0.6099, -0.7924),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 38.30],
        bands: [[0.60, C.plinth], [99, C.stone]],
        wins: [
          ...bayRow(1.20, 37.20, 10, [[1.15, 3.25], [4.15, 6.35]], {margin: 0.45, winW: 1.65, sashO: SASH(2, C.dark)}),
          ...bayRow(14.50, 36.80, 6, [[7.20, 9.45], [10.25, 12.45], [13.20, 15.00]], {
            margin: 0.45, winW: 1.75, sashO: RIBBON(3, 1),
          }),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fCanalRear);
      drawOrielAt(tools, F, 8.80, 3.80, 5.20, 9.60, 1.15, C.charcoal, fl(8.80));
      for (const bx of [18.20, 24.50]) {
        for (const by of [6.90, 9.90, 12.90]) {
          drawBalconyAt(tools, F, bx, by, 4.20, 0.85, C.charcoal, fl(bx));
        }
      }
    },
  };

  // 4. Weteringschans 91-99 (5 eclectic historic mansions)
  const f91_99: Front = {
    tag: 'w03-219',
    a: [12.17, 26.34],
    b: [32.97, 42.95],
    n: norm2(-0.6240, 0.7814),
    ownEdge: true,
    segs: [
      // #91 cream stucco
      houseSeg(0.00, 5.20, [[0.95, C.plinth], [99, C.stone]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: [1.05, 3.35], doorY: [0.25, 3.35], winW: 1.00,
      }),
      // #93 red brick with speklagen
      houseSeg(5.20, 10.40, [[1.05, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: [1.15, 3.35], doorY: [0.25, 3.35], winW: 1.00,
      }),
      // #95 brown brick + gable + raised stoop
      houseSeg(10.40, 15.65, [[1.15, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [1.28, 3.55], winW: 1.05,
        extraWins: [{s: 13.85, w: 2.35, y: [0.22, 0.92], o: RIBBON(2, 1)}],
      }),
      // #97 brown brick twin + gable + raised stoop
      houseSeg(15.65, 21.15, [[1.15, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: RG_STOOP, doorY: [1.28, 3.55], winW: 1.05,
        extraWins: [{s: 17.55, w: 2.65, y: [0.22, 0.92], o: RIBBON(2, 1)}],
      }),
      // #99 brown brick + walnut bay + raised stoop
      houseSeg(21.15, 26.62, [[1.10, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: RG_STOOP, doorY: [1.25, 3.55], winW: 1.05,
        extraWins: [{s: 22.95, w: 2.40, y: [0.22, 0.90], o: RIBBON(2, 1)}],
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, f91_99);
      // #91 copper-domed oriel + turret
      drawOrielAt(tools, F, 1.85, 4.15, 1.95, 2.55, 0.85, C.stone, fl(1.85));
      slab(tools, F.f, 1.85, 6.75, 1.95, 0.65, 0.85, C.copper, fl(1.85));
      drawCorniceAt(tools, F, 0.00, 5.20, 12.60, 13.15, C.stone, 4, undefined, fl(2.60));
      // #93 speklagen + oriel + stepped turret
      drawSpeklagenAt(tools, F, 5.30, 10.30, [4.65, 6.45, 8.25, 10.05], C.stone, fl(7.8));
      drawOrielAt(tools, F, 7.75, 4.10, 1.85, 2.40, 0.80, C.stone, fl(7.75));
      drawStepGableAt(tools, F, 8.55, 12.80, 3.20, 15.60, C.red, fl(8.55));
      // #95 stoop, balcony, wooden oriel, tall white bargeboard gable
      drawStoopAt(tools, F, 11.30, 1.45, 1.15, 1.05, true, fl(11.30));
      drawBalconyAt(tools, F, 13.85, 4.15, 1.85, 0.70, C.dark, fl(13.85));
      drawOrielAt(tools, F, 13.85, 7.20, 2.35, 2.55, 0.80, C.frame, fl(13.85));
      drawGablePeakAt(tools, F, 13.85, 11.40, 3.90, 3.40, C.frame, fl(13.85));
      // #97 stoop, balcony, pantile-capped white oriel, tall white bargeboard gable
      drawStoopAt(tools, F, 20.20, 1.45, 1.15, 1.05, true, fl(20.20));
      drawBalconyAt(tools, F, 17.55, 4.15, 2.40, 0.75, C.dark, fl(17.55));
      drawOrielAt(tools, F, 17.55, 7.20, 2.45, 2.45, 0.80, C.frame, fl(17.55));
      slab(tools, F.f, 17.55, 9.65, 2.55, 0.55, 0.85, C.tile, fl(17.55));
      drawGablePeakAt(tools, F, 17.55, 11.40, 3.90, 3.40, C.frame, fl(17.55));
      // #99 stoop + dark walnut oriel
      drawStoopAt(tools, F, 25.65, 1.45, 1.15, 1.05, true, fl(25.65));
      drawOrielAt(tools, F, 22.95, 4.15, 2.20, 2.55, 0.80, C.walnut, fl(22.95));
      drawCorniceAt(tools, F, 21.15, 26.62, 12.20, 12.70, C.frame, 3, undefined, fl(23.8));
    },
  };

  // 5. Piece 2: Weteringschans 109-111 SW front (pand 6 + pand 7)
  const f109_111: Front = {
    tag: 'w04-128',
    a: [32.74, 43.14],
    b: [67.00, 70.49],
    n: norm2(-0.6239, 0.7815),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 33.40],
        bands: [[0.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 3.10, w: 3.20, y: [0.25, 3.15], o: SHOP(3, C.dark)},
          {s: 8.50, w: 3.10, y: [0.20, 3.05], o: DOOR(C.dark)},
          {s: 14.50, w: 3.10, y: [0.20, 3.05], o: DOOR(C.dark)},
          {s: 21.50, w: 3.40, y: [0.25, 3.15], o: SHOP(3, C.dark)},
          ...bayRow(1.00, 32.50, 9, [[4.10, 6.25], [6.95, 9.20], [9.95, 12.15], [12.95, 14.80]], {
            margin: 0.45, winW: 1.75, sashO: RIBBON(3, 1),
          }),
        ],
      },
      {
        s: [33.40, 43.80],
        bands: [[3.55, C.charcoal], [99, C.brick]],
        wins: [
          {s: 38.60, w: 7.40, y: [0.25, 3.15], o: SHOP(4, C.dark)},
          ...bayRow(34.00, 43.20, 3, [[4.25, 6.25], [7.05, 9.05], [9.85, 11.85], [12.65, 14.45]], {
            margin: 0.40, winW: 1.35, sashO: SASH(2),
          }),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, f109_111);
      drawOrielAt(tools, F, 10.50, 7.00, 3.10, 5.40, 0.70, C.charcoal, fl(10.50));
      drawOrielAt(tools, F, 19.50, 7.00, 3.10, 5.40, 0.70, C.charcoal, fl(19.50));
    },
  };

  // 6. Piece 2: Weteringstraat 60-86 SE front (pand 7)
  const fWeteringstraat: Front = {
    tag: 'w04-128',
    a: [70.58, 66.00],
    b: [80.59, 52.56],
    n: norm2(0.7818, 0.6235),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 16.80],
        bands: [[3.55, C.plinth], [99, C.stone]],
        wins: [
          {s: 4.50, w: 6.20, y: [0.25, 3.15], o: SHOP(4, C.dark)},
          {s: 12.20, w: 3.10, y: [0.25, 3.15], o: SHOP(2, C.dark)},
          ...bayRow(0.80, 16.00, 5, [[4.25, 6.25], [7.05, 9.05], [9.85, 11.85], [12.65, 14.45]], {
            margin: 0.40, winW: 1.35, sashO: SASH(2),
          }),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWeteringstraat);
      for (const by of [4.15, 7.00, 9.80, 12.60]) {
        drawBalconyAt(tools, F, 5.20, by, 2.20, 0.85, C.frame, fl(5.20));
        drawBalconyAt(tools, F, 11.60, by, 2.20, 0.85, C.frame, fl(11.60));
      }
    },
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([f81SW, f81NW, fCanalRear, f91_99, f109_111, fWeteringstraat]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 15.6,
    setbackColour: C.charcoal,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
