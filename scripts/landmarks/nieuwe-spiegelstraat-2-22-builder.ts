import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './nieuwe-spiegelstraat-2-22-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCorniceAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStepGableAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ag04-north-kit';

/**
 * Nieuwe Spiegelstraat 2-22, Keizersgracht 539-543 & Herengracht 464 (8 pands):
 * Neo-Renaissance red brick #22 / Keizersgracht 539 corner with speklagen & turret crest,
 * 1992 cream #20 with balcony & canopy, 18th-century antique-district white timber shopfronts
 * #8-#18 & #2, tall 1903 red brick stepped gable #6, and 1905 Herengracht 464 corner.
 */
export function buildNieuweSpiegelstraat222(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fSpiegel: Front = {
    tag: 'w01-119',
    a: [0.89, 9.35],
    b: [51.10, -83.56],
    n: norm2(0.8798, 0.4754),
    ownEdge: true,
    segs: [
      // Keizersgracht 539-543 / #22 (pieces 0..3.91, 3.91..7.63, 7.63..15.01)
      {
        s: [0, 3.91],
        bands: [[3.50, C.stone], [99, C.red]],
        wins: [
          {s: 1.95, w: 2.65, y: [0.25, 3.05], o: SHOP(3)},
          ...bayRow(0, 3.91, 2, [R1, R2, R3, R4], {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [3.91, 7.63],
        bands: [[3.50, C.stone], [99, C.red]],
        wins: [
          {s: 5.77, w: 2.55, y: [0.25, 3.05], o: SHOP(3)},
          ...bayRow(3.91, 7.63, 2, [R1, R2, R3], {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [7.63, 15.01],
        bands: [[3.50, C.stone], [99, C.red]],
        wins: [
          {s: 10.10, w: 3.10, y: [0.25, 3.05], o: SHOP(3)},
          {s: 13.45, w: 1.35, y: [0.25, 3.10], o: DOOR(C.dark)},
          ...bayRow(7.63, 15.01, 3, [R1, R2, R3], {margin: 0.85, winW: 1.10, sashCols: 2}),
        ],
      },
      // #20 (pieces 15.01..18.60, 18.60..22.54)
      {
        s: [15.01, 18.60],
        bands: [[3.45, C.charcoal], [99, C.stone]],
        wins: [
          {s: 16.80, w: 2.55, y: [0.25, 3.05], o: SHOP(3)},
          ...bayRow(15.01, 18.60, 2, [R1, R2, R3], {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [18.60, 22.54],
        bands: [[3.45, C.charcoal], [99, C.stone]],
        wins: [
          {s: 20.57, w: 2.80, y: [0.25, 3.05], o: SHOP(3)},
          ...bayRow(18.60, 22.54, 2, [R1, R2, R3], {margin: 0.48, winW: 0.95, sashCols: 2}),
        ],
      },
      // #12-#18 antique shopfronts (s 22.54..30.05, yt=11.04)
      {
        s: [22.54, 30.05],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 24.45, w: 2.65, y: [0.25, 2.95], o: SHOP(3)},
          {s: 26.60, w: 1.00, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 28.60, w: 2.20, y: [0.25, 2.95], o: SHOP(2)},
          ...bayRow(22.54, 30.05, 4, [R1, [7.35, 9.55]], {margin: 0.65, winW: 1.00, sashCols: 2}),
        ],
      },
      // #8-#10 antique shopfronts (pieces 30.05..36.30, 36.31..48.98, 49.62..54.48; yt=11.12..11.34)
      {
        s: [30.05, 36.30],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 33.17, w: 4.50, y: [0.25, 2.95], o: SHOP(4)},
          ...bayRow(30.05, 36.30, 3, [R1, [7.35, 9.55]], {margin: 0.65, winW: 1.00, sashCols: 2}),
        ],
      },
      {
        s: [36.31, 49.62],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 38.75, w: 3.40, y: [0.25, 2.95], o: SHOP(3)},
          {s: 42.65, w: 1.25, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 46.25, w: 3.90, y: [0.25, 2.95], o: SHOP(4)},
          ...bayRow(36.31, 48.98, 6, [R1, [7.35, 9.55]], {margin: 0.85, winW: 1.05, sashCols: 2}),
        ],
      },
      {
        s: [49.62, 55.13],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 52.05, w: 3.30, y: [0.25, 2.95], o: SHOP(3)},
          ...bayRow(49.62, 54.48, 2, [R1, [7.35, 9.55]], {margin: 0.80, winW: 1.05, sashCols: 2}),
        ],
      },
      // #6 tall 1903 red brick mansion (pieces 55.13..57.47, 57.47..65.66, 65.66..69.00)
      {
        s: [55.13, 57.47],
        bands: [[3.55, C.stone], [99, C.red]],
        wins: [...bayRow(55.13, 57.47, 1, [R1, R2, R3], {margin: 0.55, winW: 0.95, sashCols: 2})],
      },
      {
        s: [57.47, 65.66],
        bands: [[3.55, C.stone], [99, C.red]],
        wins: [
          {s: 59.55, w: 2.50, y: [0.25, 3.05], o: SHOP(3)},
          {s: 61.56, w: 1.25, y: [0.25, 3.15], o: DOOR(C.dark)},
          {s: 63.60, w: 2.50, y: [0.25, 3.05], o: SHOP(3)},
          ...bayRow(57.47, 65.66, 3, [R1, R2, R3, R4], {margin: 0.90, winW: 1.15, sashCols: 2}),
        ],
      },
      {
        s: [65.66, 69.00],
        bands: [[3.55, C.stone], [99, C.red]],
        wins: [...bayRow(65.66, 68.12, 1, [R1, R2, R3], {margin: 0.55, winW: 0.95, sashCols: 2})],
      },
      // #4 (s 69.00..74.21, yt=12.59)
      {
        s: [69.00, 74.21],
        bands: [[3.35, C.charcoal], [99, C.stone]],
        wins: [
          {s: 71.60, w: 3.60, y: [0.25, 2.95], o: SHOP(3)},
          ...bayRow(69.00, 74.21, 3, [R1, R2], {margin: 0.60, winW: 1.00, sashCols: 2}),
        ],
      },
      // #2 low antique shopfront (s 74.21..88.53, yt=10.11)
      {
        s: [74.21, 88.53],
        bands: [[3.30, C.stone], [99, C.brick]],
        wins: [
          {s: 77.20, w: 4.20, y: [0.25, 2.85], o: SHOP(4)},
          {s: 80.95, w: 1.15, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 84.70, w: 4.20, y: [0.25, 2.85], o: SHOP(4)},
          ...bayRow(74.21, 87.70, 6, [R1, [7.25, 9.05]], {margin: 0.90, winW: 1.05, sashCols: 2}),
        ],
      },
      // Herengracht 464 side (s 88.53..105.62, yt=15.54)
      {
        s: [88.53, 105.62],
        bands: [[3.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 91.50, w: 3.60, y: [0.25, 2.95], o: SHOP(3)},
          {s: 97.00, w: 4.20, y: [0.25, 2.95], o: SHOP(4)},
          {s: 102.50, w: 3.60, y: [0.25, 2.95], o: SHOP(3)},
          ...bayRow(88.53, 105.62, 6, [R1, R2, R3], {margin: 0.95, winW: 1.10, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const f = frontOutFn(src, fSpiegel);
      // Keizersgracht 539-543 / #22 Neo-Renaissance sandstone speklagen & corner cornice
      drawSpeklagenAt(tools, F, 0.10, 14.95, [3.50, 7.20, 10.90], C.stone, f(7.5));
      drawCorniceAt(tools, F, 0.10, 14.95, 14.40, 15.00, C.stone, 6, undefined, f(7.5));
      drawStepGableAt(tools, F, 1.95, 15.00, 3.40, 17.55, C.stone, 3, f(1.95));

      // #20 1992 canopy awning & 2F balcony
      drawAwningAt(tools, F, 18.75, 3.40, 6.80, 0.85, C.walnut, f(18.75));
      drawBalconyAt(tools, F, 20.57, 7.05, 2.20, 0.72, C.stone, C.charcoal, f(20.57));
      drawCorniceAt(tools, F, 15.05, 22.50, 15.40, 15.85, C.stone, 0, undefined, f(18.8));

      // #12-#18 & #8-#10 antique shopfronts white portals & continuous cornices
      drawPortalAt(tools, F, 26.60, 0.15, 3.35, 1.85, C.stone, f(26.60));
      drawCorniceAt(tools, F, 22.60, 30.00, 10.25, 10.75, C.stone, 4, 26.3, f(26.3) - 0.04);
      drawPortalAt(tools, F, 42.65, 0.15, 3.35, 1.95, C.stone, f(42.65));
      drawCorniceAt(tools, F, 30.10, 54.40, 10.25, 10.75, C.stone, 8, 42.6, f(42.6) - 0.04);

      // #6 tall 1903 stepped gable & speklagen
      drawSpeklagenAt(tools, F, 55.20, 68.05, [3.55, 7.05, 9.85, 14.80], C.stone, f(61.5));
      drawPortalAt(tools, F, 61.56, 0.15, 3.55, 2.10, C.stone, f(61.56));
      drawStepGableAt(tools, F, 61.56, 15.95, 7.20, 20.80, C.stone, 4, f(61.56));

      // #4, #2 low antique shopfront & Herengracht 464 lintel/cornices
      drawCorniceAt(tools, F, 69.05, 74.15, 11.90, 12.40, C.stone, 0, undefined, f(71.6));
      drawPortalAt(tools, F, 80.95, 0.15, 3.30, 1.80, C.stone, f(80.95));
      drawCorniceAt(tools, F, 74.25, 87.65, 9.40, 9.90, C.stone, 5, 81.0, f(81.0));
      drawSpeklagenAt(tools, F, 88.60, 105.55, [3.45], C.stone, f(97.0));
      drawCorniceAt(tools, F, 88.60, 105.55, 14.90, 15.50, C.stone, 6, undefined, f(97.0));
    },
  };

  const fHerCorner: Front = {
    tag: 'w04-29',
    a: [52.26, -83.23],
    b: [46.40, -88.70],
    n: norm2(0.6815, -0.7319),
    ownEdge: true,
    segs: [
      {
        s: [0, 8.02],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 2.15, w: 1.10, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 5.55, w: 2.20, y: [0.35, 2.85], o: SASH(2)},
          ...bayRow(0, 8.02, 2, [R1, R2, R3], {margin: 1.10, winW: 1.25, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fc = frontOutFn(src, fHerCorner);
      drawCorniceAt(tools, F, 0.05, 7.95, 14.95, 15.55, C.stone, 3, 4.0, fc(4.0));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fSpiegel, fHerCorner],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 17.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
