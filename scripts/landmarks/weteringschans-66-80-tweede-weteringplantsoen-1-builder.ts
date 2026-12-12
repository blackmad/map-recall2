import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './weteringschans-66-80-tweede-weteringplantsoen-1-footprints.json';
import {
  bayRow,
  C,
  defaultDenTexZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerAt,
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
  RG_ST,
  RG_STOOP,
  RIBBON,
  SASH,
  type MultiPandSrc,
} from './ah07-west-kit';

/**
 * Weteringschans 66-80 & Tweede Weteringplantsoen 1 (9 pands):
 * - #74-80 (1869-1891): charcoal-painted brick with cream-stucco ground floors, white speklagen & balconies
 * - #70-72 (1866-1879): warm brown brick 4-storey houses with raised stoops & cornices
 * - #66-68 & Tweede Weteringplantsoen 1 (1861-1893): rusticated grey souterrains, stone speklagen, iron balconies & dormers.
 */
export function buildWeteringschans6680TweedeWeteringplantsoen1(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  const fNorth: Front = {
    tag: 'w01-6',
    a: [60.02, 2.07],
    b: [-4.59, -4.49],
    n: norm2(0.1010, -0.9949),
    ownEdge: true,
    segs: [
      // #80 (0..6.30)
      houseSeg(0.00, 6.30, [[0.85, C.plinth], [3.55, C.stone], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.25, 3.05], winW: 1.05, doorCol: C.red,
      }),
      // #78 (6.30..12.37)
      houseSeg(6.30, 12.37, [[0.85, C.plinth], [3.55, C.stone], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.25, 3.05], winW: 1.05, doorCol: C.red,
      }),
      // #76 (12.37..18.79)
      houseSeg(12.37, 18.79, [[0.85, C.plinth], [3.55, C.stone], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.25, 3.05], winW: 1.05, doorCol: C.red,
      }),
      // #74 (18.79..25.81)
      houseSeg(18.79, 25.81, [[0.85, C.plinth], [3.55, C.stone], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.25, 3.05], winW: 1.10, doorCol: C.red,
      }),
      // #72 (25.81..32.86)
      houseSeg(25.81, 32.86, [[1.05, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [1.18, 3.55], winW: 1.10,
        extraWins: [{s: 30.20, w: 2.30, y: [0.22, 0.88], o: RIBBON(2, 1)}],
      }),
      // #70 (32.86..38.87)
      houseSeg(32.86, 38.87, [[1.05, C.plinth], [99, C.walnut]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [1.18, 3.55], winW: 1.05,
        extraWins: [{s: 36.70, w: 2.15, y: [0.22, 0.88], o: RIBBON(2, 1)}],
      }),
      // #68 (38.87..44.92)
      houseSeg(38.87, 44.92, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_STOOP, doorY: [1.22, 3.55], winW: 1.05,
        extraWins: [{s: 41.20, w: 2.15, y: [0.22, 0.90], o: RIBBON(2, 1)}],
      }),
      // #66 (44.92..50.78)
      houseSeg(44.92, 50.78, [[1.10, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [1.22, 3.55], winW: 1.05,
        extraWins: [{s: 48.50, w: 2.15, y: [0.22, 0.90], o: RIBBON(2, 1)}],
      }),
      // Tweede Weteringplantsoen 1 north side (50.78..64.94)
      houseSeg(50.78, 64.94, [[1.20, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 5, doorIdx: 2, groundY: RG_STOOP, doorY: [0.30, 3.35], winW: 1.15,
        extraWins: [
          {s: 53.50, w: 2.20, y: [0.22, 0.95], o: RIBBON(2, 1)},
          {s: 61.50, w: 2.20, y: [0.22, 0.95], o: RIBBON(2, 1)},
        ],
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNorth);
      drawSpeklagenAt(tools, F, 0.15, 25.60, [4.85, 6.45, 7.85, 9.45, 10.85], C.stone, fl(12.8));
      drawBalconyAt(tools, F, 9.30, 4.05, 3.10, 0.75, C.stone, fl(9.30));
      drawBalconyAt(tools, F, 21.50, 4.05, 3.10, 0.75, C.stone, fl(21.50));
      drawCorniceAt(tools, F, 0.00, 25.80, 12.40, 12.95, C.frame, 8, undefined, fl(12.8));
      drawStoopAt(tools, F, 26.85, 1.35, 1.05, 0.95, true, fl(26.85));
      drawStoopAt(tools, F, 33.85, 1.35, 1.05, 0.95, true, fl(33.85));
      drawCorniceAt(tools, F, 25.80, 38.87, 12.20, 12.75, C.frame, 6, undefined, fl(32.3));
      drawDormerAt(tools, F, 29.30, 13.00, 1.55, 1.45, 0.90, C.frame, C.flatRoof, fl(29.30) - 0.35);
      drawDormerAt(tools, F, 35.80, 13.00, 1.55, 1.45, 0.90, C.frame, C.flatRoof, fl(35.80) - 0.35);
      drawStoopAt(tools, F, 43.95, 1.35, 1.10, 0.95, true, fl(43.95));
      drawStoopAt(tools, F, 45.85, 1.35, 1.10, 0.95, true, fl(45.85));
      drawSpeklagenAt(tools, F, 38.95, 64.80, [3.65, 6.65, 9.55], C.stone, fl(52.0));
      drawBalconyAt(tools, F, 53.50, 4.10, 2.20, 0.70, C.dark, fl(53.50));
      drawBalconyAt(tools, F, 61.50, 4.10, 2.20, 0.70, C.dark, fl(61.50));
      drawCorniceAt(tools, F, 38.87, 64.94, 12.40, 12.95, C.frame, 10, undefined, fl(52.0));
      drawDormerAt(tools, F, 54.00, 13.30, 1.65, 1.55, 0.95, C.frame, C.flatRoof, fl(54.00) - 0.40);
      drawDormerAt(tools, F, 61.50, 13.30, 1.65, 1.55, 0.95, C.frame, C.flatRoof, fl(61.50) - 0.40);
    },
  };

  const fWest1: Front = {
    tag: 'w05-274',
    a: [-4.59, -4.49],
    b: [-5.11, 2.63],
    n: norm2(-0.9973, -0.0728),
    ownEdge: true,
    segs: [
      houseSeg(0.00, 7.14, [[1.20, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 4, doorIdx: [2, 3], groundY: RG_STOOP, doorY: [0.30, 3.35], winW: 1.00,
        extraWins: [{s: 1.80, w: 2.30, y: [0.22, 0.95], o: RIBBON(2, 1)}],
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWest1);
      drawSpeklagenAt(tools, F, 0.15, 7.00, [3.65, 6.65, 9.55], C.stone, fl(3.55));
      drawBalconyAt(tools, F, 1.35, 4.10, 1.85, 0.70, C.dark, fl(1.35));
      drawBalconyAt(tools, F, 1.35, 7.05, 1.85, 0.70, C.dark, fl(1.35));
      drawCorniceAt(tools, F, 0.00, 7.14, 12.40, 12.95, C.frame, 4, undefined, fl(3.55));
      drawDormerAt(tools, F, 1.85, 13.30, 1.60, 1.55, 0.95, C.frame, C.flatRoof, fl(1.85) - 0.40);
      drawDormerAt(tools, F, 5.25, 13.30, 1.60, 1.55, 0.95, C.frame, C.flatRoof, fl(5.25) - 0.40);
    },
  };

  const fSouth1: Front = {
    tag: 'w06-186',
    a: [8.62, 7.17],
    b: [14.45, 7.77],
    n: norm2(-0.1020, 0.9948),
    ownEdge: true,
    segs: [
      houseSeg(0.00, 5.87, [[1.20, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_STOOP, doorY: [0.30, 3.35], winW: 1.05,
        extraWins: [{s: 2.00, w: 2.20, y: [0.22, 0.95], o: RIBBON(2, 1)}],
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth1);
      drawSpeklagenAt(tools, F, 0.15, 5.75, [3.65, 6.65, 9.55], C.stone, fl(2.9));
      drawBalconyAt(tools, F, 2.95, 4.10, 2.20, 0.70, C.dark, fl(2.95));
      drawCorniceAt(tools, F, 0.00, 5.87, 12.40, 12.95, C.frame, 3, undefined, fl(2.9));
    },
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fNorth, fWest1, fSouth1]),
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
