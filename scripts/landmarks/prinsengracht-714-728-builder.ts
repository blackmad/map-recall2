import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './prinsengracht-714-728-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawCorniceAt,
  drawDormerAt,
  drawGableTrimAt,
  drawOrielAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah03-ne-kit';

/**
 * Prinsengracht 714-728 (8 pands):
 * Refined canal sequence: #728 red-brick facade over rusticated limestone ground storey, #726 brown
 * brick with crisp sandstone speklagen and curved neck gable, #724 dark charcoal over grey stoop,
 * #722 brown brick with projecting 1st-floor bay oriel, #720 wide 3-bay house, #718-2 brown brick
 * with sandstone frieze and speklagen, tall patrician charcoal house #716, and charcoal #714A.
 */
export function buildPrinsengracht714728(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // North Prinsengracht canal front (E->W: #728 -> #726 -> #724 -> #722 -> #720 -> #718-2 -> #716 -> #714A)
  const fPrinsen: Front = {
    tag: 'w03-13',
    a: [21.06, -5.13],
    b: [-18.30, -14.25],
    n: norm2(0.2257, -0.9742),
    ownEdge: true,
    segs: [
      // Prinsengracht 728 (s 0..4.71, y=1718, yt=12.89): deep red brick over limestone ground storey
      {
        s: [0.00, 4.71],
        bands: [[3.25, C.plinth], [99, C.red]],
        wins: [
          {s: 1.45, w: 1.85, y: [0.55, 2.75], o: SHOP(2, C.dark)},
          {s: 3.70, w: 0.95, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...bayRow(0.00, 4.71, 2, [[4.10, 7.20], [7.80, 9.95], [10.45, 11.75]], {winW: 1.25, sashO: SASH(2)}),
        ],
      },
      // Prinsengracht 726 (s 4.71..8.91, y=1721, yt=14.63, step=10.14): brown brick + speklagen
      {
        s: [4.71, 8.91],
        bands: [[3.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 5.95, w: 1.80, y: [0.45, 2.80], o: SHOP(2, C.dark)},
          {s: 8.10, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...bayRow(4.71, 8.91, 2, [[4.05, 6.85], [7.45, 9.65]], {winW: 1.10, sashO: SASH(2)}),
        ],
      },
      // Prinsengracht 724 (s 8.91..13.11, y=1880, yt=13.21, step=9.07): charcoal over stoop
      houseSeg(8.91, 13.11, [[1.35, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 2, doorIdx: 1, groundY: [1.50, 3.80], doorY: [1.45, 3.80], winW: 1.05,
      }),
      // Prinsengracht 722 (s 13.11..17.33, y=1870, yt=12.15): projecting 1st-floor erker
      {
        s: [13.11, 17.33],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 14.00, w: 0.90, y: [1.45, 3.80], o: DOOR(C.dark)},
          {s: 15.80, w: 1.15, y: [1.50, 3.80], o: SASH(2)},
          // Upper row (2nd floor) — 1st-floor center left clear for projecting erker
          {s: 14.10, w: 1.00, y: [7.60, 9.75], o: SASH(2)},
          {s: 16.30, w: 1.00, y: [7.60, 9.75], o: SASH(2)},
        ],
      },
      // Prinsengracht 720 (s 17.33..23.52, y=1910, yt=12.79): 3-bay brown brick townhouse
      houseSeg(17.33, 23.52, [[1.35, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [1.50, 3.80], doorY: [1.45, 3.80], winW: 1.05,
      }),
      // Prinsengracht 718-2 (s 23.52..29.81, y=1690, yt=12.14..14.01, step=11.99): sandstone band
      {
        s: [23.52, 29.81],
        bands: [[3.25, C.brick], [4.15, C.stone], [99, C.brick]],
        wins: [
          {s: 24.75, w: 1.55, y: [0.60, 2.85], o: SASH(2)},
          {s: 26.85, w: 1.55, y: [0.60, 2.85], o: SASH(2)},
          {s: 28.80, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...bayRow(23.52, 29.81, 3, [[4.55, 7.15], [7.75, 10.15]], {winW: 1.00, sashO: SASH(2)}),
        ],
      },
      // Prinsengracht 716 (s 29.81..36.12, y=1735, yt=17.79, step=12.94): tall patrician charcoal
      houseSeg(29.81, 36.12, [[1.40, C.plinth], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: [1.55, 3.90], doorY: [1.45, 3.90], winW: 1.05,
      }),
      // Prinsengracht 714A (s 36.12..40.40, y=1730, yt=14.57, step=10.86): charcoal house
      houseSeg(36.12, 40.40, [[1.35, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: [1.50, 3.80], doorY: [1.45, 3.80], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fPrinsen);
      drawCorniceAt(tools, F, 0.10, 4.60, 12.25, 12.80, C.stone, 3, undefined, fl(2.35));

      drawSpeklagenAt(tools, F, 4.80, 8.80, [4.6, 6.2, 7.9, 9.6], C.stone, fl(6.81));
      drawGableTrimAt(tools, F, 6.81, 10.10, 2.80, 14.35, C.stone, false, fl(6.81));

      drawStoopAt(tools, F, 12.10, 1.25, 1.05, 0.85, true, fl(12.10));
      drawPortalAt(tools, F, 12.10, 1.40, 1.20, 2.55, C.stone, fl(12.10));
      drawCorniceAt(tools, F, 9.00, 13.00, 8.75, 9.10, C.stone, 2, undefined, fl(11.00));

      drawStoopAt(tools, F, 14.00, 1.25, 1.05, 0.85, true, fl(14.00));
      drawOrielAt(tools, F, 15.22, 4.25, 6.85, 2.20, 0.70, C.stone, C.dark, fl(15.22));
      drawCorniceAt(tools, F, 13.20, 17.25, 11.45, 11.90, C.stone, 2, undefined, fl(15.22));

      drawStoopAt(tools, F, 18.45, 1.25, 1.05, 0.85, true, fl(18.45));
      drawPortalAt(tools, F, 18.45, 1.40, 1.20, 2.55, C.stone, fl(18.45));
      drawCorniceAt(tools, F, 17.40, 23.40, 12.15, 12.60, C.stone, 3, undefined, fl(20.42));

      drawSpeklagenAt(tools, F, 23.60, 29.70, [5.1, 6.8, 8.4], C.stone, fl(26.66));
      drawCorniceAt(tools, F, 23.60, 29.70, 11.35, 11.80, C.stone, 3, undefined, fl(26.66));

      drawStoopAt(tools, F, 35.15, 1.30, 1.15, 0.90, true, fl(35.15));
      drawPortalAt(tools, F, 35.15, 1.45, 1.35, 2.65, C.stone, fl(35.15));
      drawCorniceAt(tools, F, 29.90, 36.00, 12.40, 12.90, C.stone, 3, 32.96, fl(32.96));
      drawDormerAt(tools, F, 32.96, 13.50, 1.45, 1.35, 0.95, C.stone, C.flatRoof, fl(32.96) - 0.35);

      drawStoopAt(tools, F, 37.10, 1.25, 1.05, 0.85, true, fl(37.10));
      drawCorniceAt(tools, F, 36.20, 40.30, 10.35, 10.80, C.stone, 2, undefined, fl(38.26));
      drawDormerAt(tools, F, 38.26, 11.35, 1.30, 1.25, 0.90, C.stone, C.flatRoof, fl(38.26) - 0.35);
    },
  };

  // Exposed brick flank walls & courtyard side wings
  const fEast728: Front = {
    tag: 'w03-13',
    a: [18.31, 6.78],
    b: [21.06, -5.13],
    n: norm2(0.9745, 0.2245),
    ownEdge: true,
    segs: [
      houseSeg(0.50, 9.30, [[1.35, C.plinth], [99, C.red]], [R1, R2], {nBays: 3, winW: 0.90}),
    ],
  };

  const fWest714: Front = {
    tag: 'w04-192',
    a: [-18.30, -14.25],
    b: [-20.90, -2.97],
    n: norm2(-0.9745, -0.2245),
    ownEdge: true,
    segs: [
      houseSeg(0.80, 10.80, [[1.35, C.plinth], [99, C.charcoal]], [R1, R2], {nBays: 3, winW: 0.90}),
    ],
  };

  const fCourtEast716: Front = {
    tag: 'w01-103',
    a: [-11.23, 2.26],
    b: [-7.98, -11.88],
    n: norm2(0.9745, 0.2245),
    ownEdge: true,
    segs: [
      houseSeg(1.00, 13.50, [[99, C.brick]], [R1, R2, R3], {nBays: 3, winW: 0.90}),
    ],
  };

  const fCourtWest720: Front = {
    tag: 'w02-283',
    a: [-3.28, -4.24],
    b: [-6.44, 9.48],
    n: norm2(-0.9745, -0.2245),
    ownEdge: true,
    segs: [
      houseSeg(0.80, 12.20, [[99, C.brick]], [R1, R2], {nBays: 3, winW: 0.90}),
    ],
  };

  const fRear: Front = {
    tag: 'w04-192',
    a: [-20.94, 2.69],
    b: [7.21, 9.18],
    n: norm2(-0.2245, 0.9745),
    ownEdge: true,
    segs: [
      houseSeg(0.00, 3.05, [[99, C.charcoal]], [R1, R2], {nBays: 1, winW: 0.95}),
      houseSeg(21.84, 26.06, [[99, C.brick]], [R1, R2], {nBays: 2, winW: 0.95}),
    ],
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fPrinsen, fEast728, fWest714, fCourtEast716, fCourtWest720, fRear]),
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
