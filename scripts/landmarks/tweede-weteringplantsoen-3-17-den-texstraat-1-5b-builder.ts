import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './tweede-weteringplantsoen-3-17-den-texstraat-1-5b-footprints.json';
import {
  bayRow,
  C,
  defaultDenTexZone,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerAt,
  drawOrielAt,
  drawSpeklagenAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareDenTexShell,
  R1,
  R2,
  R3,
  RG_STOOP,
  RIBBON,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah07-west-kit';

/**
 * Tweede Weteringplantsoen 3-17 & Den Texstraat 1-5B (8 pands):
 * - Tweede Weteringplantsoen 3-17 (1893): Neo-Renaissance brown-brick row with rusticated stone souterrains,
 *   white speklagen, paired dark doors, iron balconies & slate mansard dormers
 * - Den Texstraat 1-5B (1880-1893): #1-1B corner speklagen, #3 white wooden oriel bay, #5 charcoal shopfront w/ green awning.
 */
export function buildTweedeWeteringplantsoen317DenTexstraat15b(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  // 1. Tweede Weteringplantsoen 3-17 west front (0096 + 0095 + 0094)
  const fPlantsoenWest: Front = {
    tag: 'w02-276',
    a: [-4.83, -11.19],
    b: [-8.78, 27.08],
    n: norm2(-0.9953, -0.0970),
    ownEdge: true,
    segs: [
      houseSeg(0.00, 12.60, [[1.25, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 5, doorIdx: [0, 4], groundY: RG_STOOP, doorY: [0.30, 3.35], winW: 1.05,
        extraWins: [{s: 6.30, w: 2.80, y: [0.22, 0.95], o: RIBBON(3, 1)}],
      }),
      houseSeg(12.60, 25.10, [[1.25, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 5, doorIdx: [0, 4], groundY: RG_STOOP, doorY: [0.30, 3.35], winW: 1.05,
        extraWins: [{s: 18.85, w: 2.80, y: [0.22, 0.95], o: RIBBON(3, 1)}],
      }),
      houseSeg(25.10, 38.47, [[1.25, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 5, doorIdx: [0, 4], groundY: RG_STOOP, doorY: [0.30, 3.35], winW: 1.05,
        extraWins: [{s: 31.80, w: 2.80, y: [0.22, 0.95], o: RIBBON(3, 1)}],
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fPlantsoenWest);
      drawSpeklagenAt(tools, F, 0.20, 38.25, [3.65, 6.65, 9.55], C.stone, fl(19.0));
      for (const bx of [6.30, 18.85, 31.80]) {
        drawBalconyAt(tools, F, bx, 4.10, 2.20, 0.70, C.dark, fl(bx));
      }
      drawCorniceAt(tools, F, 0.00, 38.47, 12.40, 12.95, C.frame, 14, undefined, fl(19.0));
      for (const dx of [6.30, 18.85, 31.80]) {
        drawDormerAt(tools, F, dx, 13.30, 1.65, 1.55, 0.95, C.frame, C.flatRoof, fl(dx) - 0.40);
      }
    },
  };

  // 2. Den Texstraat 1-5B south front (0094 + 8127 + 9440 + 9439 + 9438 + 9437)
  const fDenTexSouth: Front = {
    tag: 'w03-186',
    a: [-8.78, 27.07],
    b: [35.59, 31.61],
    n: norm2(-0.1028, 0.9947),
    ownEdge: true,
    segs: [
      // Tweede Weteringplantsoen 17 / Den Texstraat 1 corner (0..14.23)
      houseSeg(0.00, 14.23, [[1.25, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 5, doorIdx: [1, 4], groundY: RG_STOOP, doorY: [0.30, 3.35], winW: 1.05,
        extraWins: [{s: 7.20, w: 2.20, y: [0.22, 0.95], o: RIBBON(2, 1)}],
      }),
      // Den Texstraat 1A-1B (14.23..20.23)
      houseSeg(14.23, 20.23, [[1.20, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 1, groundY: RG_STOOP, doorY: [0.30, 3.35], winW: 1.05,
      }),
      // Den Texstraat 3 (20.23..26.23) with white oriel
      houseSeg(20.23, 26.23, [[1.10, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [1.20, 3.55], winW: 1.05,
        extraWins: [{s: 24.20, w: 2.15, y: [0.22, 0.90], o: RIBBON(2, 1)}],
      }),
      // Den Texstraat 5 (26.23..32.23) charcoal brick + green shop awning
      {
        s: [26.23, 32.23],
        bands: [[0.85, C.plinth], [3.55, C.stone], [99, C.charcoal]],
        wins: [
          {s: 28.40, w: 2.75, y: [0.25, 3.05], o: SHOP(2, C.dark)},
          {s: 31.10, w: 1.00, y: [0.25, 3.05], o: DOOR(C.dark)},
          ...bayRow(26.70, 31.80, 3, [R1, R2], {margin: 0.35, winW: 1.05, sashO: SASH(2)}),
        ],
      },
      // Den Texstraat 5A-5B (32.23..44.60)
      houseSeg(32.23, 44.60, [[1.05, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 6, doorIdx: [0, 5], groundY: RG_STOOP, doorY: [1.15, 3.55], winW: 1.05,
        extraWins: [
          {s: 35.50, w: 2.20, y: [0.22, 0.88], o: RIBBON(2, 1)},
          {s: 41.00, w: 2.20, y: [0.22, 0.88], o: RIBBON(2, 1)},
        ],
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fDenTexSouth);
      drawSpeklagenAt(tools, F, 0.20, 20.00, [3.65, 6.65, 9.55], C.stone, fl(10.0));
      drawBalconyAt(tools, F, 8.80, 4.10, 2.20, 0.70, C.dark, fl(8.80));
      drawBalconyAt(tools, F, 17.20, 4.10, 1.85, 0.70, C.dark, fl(17.20));
      drawCorniceAt(tools, F, 0.00, 20.23, 12.40, 12.95, C.frame, 8, undefined, fl(10.0));
      // #3 stoop & white wooden oriel
      drawStoopAt(tools, F, 21.10, 1.35, 1.10, 0.95, true, fl(21.10));
      drawOrielAt(tools, F, 24.20, 4.05, 2.15, 2.55, 0.85, C.frame, fl(24.20));
      // #5 green awning
      drawAwningAt(tools, F, 28.40, 3.10, 3.10, 0.65, 0.90, C.copper, fl(28.40));
      drawSpeklagenAt(tools, F, 26.35, 44.45, [3.65, 6.65, 9.55], C.stone, fl(35.0));
      drawStoopAt(tools, F, 33.15, 1.35, 1.05, 0.95, true, fl(33.15));
      drawStoopAt(tools, F, 43.65, 1.35, 1.05, 0.95, true, fl(43.65));
      drawCorniceAt(tools, F, 20.23, 44.60, 10.10, 10.65, C.frame, 8, undefined, fl(32.0));
    },
  };

  // 3. Den Texstraat 5B east gable wall (9437)
  const fEast5B: Front = {
    tag: 'w03-186',
    a: [35.59, 31.61],
    b: [36.94, 18.29],
    n: norm2(0.9949, 0.1007),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 13.39],
        bands: [[1.05, C.plinth], [99, C.brick]],
        wins: bayRow(1.20, 12.20, 3, [RG_STOOP, R1, R2], {margin: 0.45, winW: 1.05, sashO: SASH(2)}),
      },
    ],
  };

  // 4. Tweede Weteringplantsoen 3 north flank (0096)
  const fNorth3: Front = {
    tag: 'w02-276',
    a: [6.65, -10.04],
    b: [-4.83, -11.19],
    n: norm2(0.1000, -0.9950),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 11.53],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: bayRow(0.90, 10.60, 3, [RG_STOOP, R1, R2, R3], {margin: 0.45, winW: 1.05, sashO: SASH(2)}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fPlantsoenWest, fDenTexSouth, fEast5B, fNorth3]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 14.5,
    setbackColour: C.flatRoof,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.slate : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
