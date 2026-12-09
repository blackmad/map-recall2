import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './frederiksplein-33-achtergracht-3-19-footprints.json';
import {
  bayRow,
  C,
  canalBays,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
  drawPortalAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Frederiksplein 33 / Achtergracht 3-19 (10 pands):
 * - Frederiksplein 33 (p0): red-brick corner with 1st-floor projecting box oriel
 * - Achtergracht #1-#3 (p1-p2, RM 130): charcoal De Munck canal houses with raised stoops, awnings & neck gable #3
 * - #5-#15 (p3-p8, RM 131-136): continuous row of 18th-c. brown-brick monument canal houses with stoops, portals & sandstone neck gables
 * - #17-#19 (p9, 1911, G201001): wide brown-brick facade over cream loggia base, full-width 1st-fl balcony terrace & twin 2-storey projecting oriels.
 */
export function buildFrederiksplein33Achtergracht319(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  const RG_ST: [number, number] = [0.40, 2.85];
  const RG_STOOP: [number, number] = [1.25, 3.65];

  const fAchter: Front = {
    tag: 'w01-163',
    a: [1.54, 12.04],
    b: [56.60, -5.27],
    n: norm2(0.2999, 0.9540),
    ownEdge: true,
    segs: [
      // Frederiksplein 33 (p0, s 0..4.17, yt=9.75/9.69)
      {
        s: [0, 4.17],
        bands: [[1.15, C.plinth], [99, C.red]],
        wins: bayRow(0, 4.17, 2, [RG_ST, [6.65, 8.35]], {doorIdx: 1, yGroundDoor: [0.15, 2.65], winW: 0.95}),
      },
      // #1 (p1, s 4.17..8.51, yt=10.95): charcoal with central awning balconies
      {
        s: [4.17, 8.51],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: bayRow(4.17, 8.51, 3, [RG_STOOP, R1, R2], {doorIdx: 1, yGroundDoor: [1.20, 3.65], winW: 0.85}),
      },
      // #3 (p2, s 8.51..13.34, step=10.45, yt=14.05): RM 130 charcoal + awnings + sandstone neck gable
      {
        s: [8.51, 13.34],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: canalBays(8.51, 13.34, 1.50, [RG_STOOP, R1, R2], {doorIdx: 0, yGroundDoor: [1.20, 3.65], winW: 0.88}),
      },
      // #5 (p3, s 13.34..18.13, step=10.46, yt=14.05): RM 131
      {
        s: [13.34, 18.13],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: canalBays(13.34, 18.13, 1.50, [RG_STOOP, R1, R2], {doorIdx: 2, yGroundDoor: [1.20, 3.65], winW: 0.88}),
      },
      // #7 (p4, s 18.13..23.01, notch at 20.12..21.34 yt=5.75): RM 132
      {
        s: [18.13, 23.01],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(18.13, 23.01, 3, [RG_STOOP], {doorIdx: 0, yGroundDoor: [1.20, 3.65], winW: 0.85}),
          {s: 19.12, w: 0.90, y: R1, o: SASH(2)},
          {s: 19.12, w: 0.90, y: R2, o: SASH(2)},
          {s: 22.15, w: 0.90, y: R1, o: SASH(2)},
          {s: 22.15, w: 0.90, y: R2, o: SASH(2)},
        ],
      },
      // #9 (p5, s 23.01..28.36, step=12.36, yt=15.50): RM 133
      {
        s: [23.01, 28.36],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: canalBays(23.01, 28.36, 1.65, [RG_ST, R1, R2, [10.05, 11.75]], {doorIdx: 2, yGroundDoor: [0.20, 2.75], winW: 0.95}),
      },
      // #11 (p6, s 28.36..33.71, step=12.19, yt=15.47): RM 134
      {
        s: [28.36, 33.71],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: canalBays(28.36, 33.71, 1.65, [RG_ST, R1, R2, [10.05, 11.75]], {doorIdx: 0, yGroundDoor: [0.20, 2.75], winW: 0.95}),
      },
      // #13 (p7, s 33.71..39.96, s=[34.49..36.99] yt=7.01; s=[36.99..39.96] step=11.76 yt=16.16): RM 135
      {
        s: [33.71, 39.96],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(33.71, 39.96, 3, [RG_STOOP, R1], {doorIdx: [0, 2], yGroundDoor: [1.20, 3.65], winW: 0.95}),
          {s: 37.85, w: 0.85, y: R2, o: SASH(2)},
          {s: 39.15, w: 0.85, y: R2, o: SASH(2)},
          {s: 38.45, w: 0.90, y: [10.05, 11.45], o: SASH(2)},
        ],
      },
      // #15 (p8, s 39.96..46.20, step=10.29, yt=15.16): RM 136
      {
        s: [39.96, 46.20],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: canalBays(39.96, 46.20, 1.75, [RG_STOOP, R1, R2], {doorIdx: 0, yGroundDoor: [1.20, 3.65], winW: 0.95}),
      },
      // #17-#19 (p9, s 46.20..57.72, yt=15.82): G201001 twin projecting bay towers & terrace balcony
      {
        s: [46.20, 57.72],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 47.00, w: 0.90, y: [0.15, 2.85], o: DOOR(C.walnut)},
          {s: 51.96, w: 7.40, y: [0.35, 2.95], o: SHOP(4, C.frame)},
          {s: 56.90, w: 0.90, y: [0.15, 2.85], o: DOOR(C.walnut)},
          ...[51.05, 52.85].flatMap(s => [
            {s, w: 1.35, y: R1, o: SASH(2)},
            {s, w: 1.35, y: R2, o: SASH(2)},
            {s, w: 1.35, y: [10.35, 12.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fAchter);
      drawOrielAt(tools, F, 2.08, 3.55, 6.10, 2.15, 0.72, C.stone, C.frame, fl(2.08));
      drawStoopAt(tools, F, 6.34, 1.75, 1.15, 1.25, true, fl(6.34));
      drawAwningAt(tools, F, 6.34, 6.95, 3.40, 0.75, C.red, fl(6.34));
      drawStoopAt(tools, F, 9.65, 1.75, 1.15, 1.25, true, fl(9.65));
      drawAwningAt(tools, F, 10.92, 6.95, 4.10, 0.75, C.red, fl(10.92));
      drawGableTrimAt(tools, F, 10.92, 10.50, 3.60, 13.85, C.stone, true, fl(10.92));
      drawStoopAt(tools, F, 17.00, 1.75, 1.15, 1.25, true, fl(17.00));
      drawGableTrimAt(tools, F, 15.73, 10.50, 3.60, 13.85, C.stone, true, fl(15.73));
      drawStoopAt(tools, F, 19.12, 1.75, 1.15, 1.25, true, fl(19.12));
      drawPortalAt(tools, F, 19.12, 1.20, 3.85, 1.35, C.stone, fl(19.12));
      drawGableTrimAt(tools, F, 19.12, 10.25, 1.75, 13.10, C.stone, false, fl(19.12));
      drawGableTrimAt(tools, F, 25.68, 12.40, 3.80, 15.35, C.stone, true, fl(25.68));
      drawGableTrimAt(tools, F, 31.03, 12.25, 3.80, 15.30, C.stone, true, fl(31.03));
      drawStoopAt(tools, F, 35.20, 1.85, 1.15, 1.25, true, fl(35.20));
      drawGableTrimAt(tools, F, 38.45, 11.80, 2.75, 15.95, C.stone, true, fl(38.45));
      drawStoopAt(tools, F, 41.20, 1.85, 1.15, 1.25, true, fl(41.20));
      drawGableTrimAt(tools, F, 43.08, 10.35, 3.80, 14.95, C.stone, true, fl(43.08));
      // #17-#19 full-width balcony terrace & twin projecting 2-storey bay towers
      drawBalconyAt(tools, F, 51.96, 3.55, 9.60, 0.90, C.stone, C.brick, fl(51.96));
      drawOrielAt(tools, F, 48.35, 4.05, 12.65, 2.05, 0.78, C.brick, C.frame, fl(48.35));
      drawOrielAt(tools, F, 55.55, 4.05, 12.65, 2.05, 0.78, C.brick, C.frame, fl(55.55));
      drawCorniceAt(tools, F, 46.30, 57.60, 13.35, 14.15, C.stone, 6, undefined, fl(51.96));
    },
  };

  // Frederiksplein 33 west flank (facing alley/De Munck)
  const fWest: Front = {
    tag: 'w02-253',
    a: [-2.21, 0.09],
    b: [1.54, 12.05],
    n: norm2(-0.9543, 0.2989),
    ownEdge: true,
    segs: [
      {
        s: [0, 12.54],
        bands: [[1.15, C.plinth], [99, C.red]],
        wins: bayRow(1.5, 12.0, 3, [RG_ST, [3.85, 5.95]], {winW: 1.05}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fAchter, fWest],
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
