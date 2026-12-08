import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './keizersgracht-461-481-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawCorniceAt,
  drawGableTrimAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStepGableAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  RG,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ag04-north-kit';

/**
 * Keizersgracht 461-481 & Leidsestraat 23-31 (10 pands):
 * Leidsestraat 23-31 corner retail frontage wrapping into Keizersgracht 461 bell gable,
 * #463-#465 canal houses, #467-#469 De Goudwinkel white timber shopfront, #471 brick/stone
 * facade, #475-#477 De Binderij 1900 brick warehouse with wide carriage portal & stepped crest,
 * and #481 1670 coach house with white carriage doors & neck gable.
 */
export function buildKeizersgracht461481(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fLeid: Front = {
    tag: 'w02-323',
    a: [-5.81, -11.47],
    b: [-30.10, 7.13],
    n: norm2(-0.6078, -0.7941),
    ownEdge: true,
    segs: [
      // Leidsestraat 23 (s 0..4.73, st=10.72)
      {
        s: [0, 4.73],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 2.36, w: 3.30, y: [0.25, 2.95], o: SHOP(3)},
          ...bayRow(0, 4.73, 2, [R1, [7.35, 9.55]], {margin: 0.70, winW: 1.00, sashCols: 2}),
        ],
      },
      // #25 (pieces 5.54..7.61 st=13.20 & low 7.61..10.95 yt=5.40)
      {
        s: [5.54, 7.61],
        bands: [[3.45, C.stone], [99, C.charcoal]],
        wins: [
          {s: 6.57, w: 1.35, y: [0.25, 3.00], o: SHOP(2)},
          ...bayRow(5.54, 7.61, 1, [R1, R2], {margin: 0.50, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [7.61, 10.95],
        bands: [[3.45, C.stone], [99, C.charcoal]],
        wins: [{s: 9.28, w: 2.35, y: [0.25, 3.00], o: SHOP(3)}],
      },
      // #27 (pieces 10.95..14.05 st=12.39 & 14.06..16.09 st=13.75)
      {
        s: [10.95, 14.05],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 12.50, w: 2.20, y: [0.25, 2.95], o: SHOP(2)},
          ...bayRow(10.95, 14.05, 2, [R1, R2], {margin: 0.40, winW: 0.85, sashCols: 2}),
        ],
      },
      {
        s: [14.06, 16.09],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 15.07, w: 1.35, y: [0.25, 2.95], o: SHOP(2)},
          ...bayRow(14.06, 16.09, 1, [R1, R2], {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
      // #31 / Keizersgracht 461 Leidsestraat flank (pieces 17.17..22.58, 22.58..25.20, 26.31..28.59, 28.59..30.59)
      {
        s: [17.17, 22.58],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 19.87, w: 3.90, y: [0.25, 2.95], o: SHOP(4)},
          ...bayRow(17.17, 22.58, 2, [R1, R2], {margin: 0.90, winW: 1.05, sashCols: 2}),
        ],
      },
      {
        s: [22.58, 25.20],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 23.89, w: 1.75, y: [0.25, 2.95], o: SHOP(2)},
          ...bayRow(22.58, 25.20, 1, [R1, R2], {margin: 0.65, winW: 1.00, sashCols: 2}),
        ],
      },
      {
        s: [26.31, 28.59],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 27.45, w: 1.50, y: [0.25, 2.95], o: SHOP(2)},
          ...bayRow(26.31, 28.59, 1, [R1, R2, R3], {margin: 0.55, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [28.59, 30.59],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [...bayRow(28.59, 30.59, 1, [RG, R1, R2, R3], {margin: 0.45, winW: 0.90, sashCols: 2})],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fLeid);
      // Leidsestraat 23-31 gables & cornices
      drawGableTrimAt(tools, F, 2.36, 10.72, 4.40, 15.60, C.stone, true, fl(2.36));
      drawCorniceAt(tools, F, 5.58, 7.56, 12.60, 13.15, C.stone, 2, undefined, fl(6.57));
      drawGableTrimAt(tools, F, 12.50, 12.39, 3.00, 17.40, C.stone, true, fl(12.50));
      drawCorniceAt(tools, F, 17.22, 25.15, 12.75, 13.30, C.stone, 4, undefined, fl(21.2));
      drawGableTrimAt(tools, F, 28.59, 15.83, 3.40, 21.85, C.stone, true, fl(28.59));
    },
  };

  const fCanal: Front = {
    tag: 'w01-224',
    a: [-30.30, 8.89],
    b: [11.78, 48.48],
    n: norm2(-0.6853, 0.7283),
    ownEdge: true,
    segs: [
      // #461 corner (pieces 0..3.07 & 3.07..9.09)
      {
        s: [0, 3.07],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [...bayRow(0, 3.07, 1, [RG, R1, R2, R3], {margin: 0.85, winW: 1.10, sashCols: 2})],
      },
      {
        s: [3.07, 9.09],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 4.50, w: 1.05, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 7.20, w: 1.15, y: [0.55, 2.65], o: SASH(2)},
          ...bayRow(3.07, 9.09, 2, [R1, R2, R3], {margin: 0.90, winW: 1.10, sashCols: 2}),
        ],
      },
      // #463 (s 9.09..14.05, yt=15.27)
      {
        s: [9.09, 14.05],
        bands: [[3.25, C.stone], [99, C.charcoal]],
        wins: [
          {s: 10.30, w: 0.95, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...([11.75, 13.10]).map(sx => ({s: sx, w: 0.90, y: [0.55, 2.55] as [number, number], o: SASH(2)})),
          ...bayRow(9.09, 14.05, 3, [R1, R2, R3], {margin: 0.58, winW: 0.90, sashCols: 2}),
        ],
      },
      // #465 (s 14.05..19.00, st=12.07)
      {
        s: [14.05, 19.00],
        bands: [[3.20, C.stone], [99, C.brick]],
        wins: [
          {s: 15.25, w: 0.95, y: [1.10, 3.20], o: DOOR(C.dark)},
          {s: 17.65, w: 1.05, y: [0.55, 2.55], o: SASH(2)},
          ...bayRow(14.05, 19.00, 2, [R1, [7.35, 9.65]], {margin: 0.70, winW: 1.05, sashCols: 2}),
        ],
      },
      // #467-#469 De Goudwinkel (pieces 19.00..22.78, 23.77..25.63, 26.73..28.51; yt=13.14..13.30)
      {
        s: [19.00, 22.78],
        bands: [[3.40, C.stone], [99, C.brick]],
        wins: [
          {s: 20.89, w: 2.70, y: [0.25, 3.05], o: SHOP(3)},
          ...bayRow(19.00, 22.78, 2, [R1, R2], {margin: 0.50, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [23.77, 25.63],
        bands: [[3.40, C.stone], [99, C.brick]],
        wins: [
          {s: 24.70, w: 1.25, y: [0.25, 3.05], o: DOOR(C.dark)},
          ...bayRow(23.77, 25.63, 1, [R1, R2], {margin: 0.42, winW: 0.85, sashCols: 2}),
        ],
      },
      {
        s: [26.73, 28.51],
        bands: [[3.40, C.stone], [99, C.brick]],
        wins: [
          {s: 27.62, w: 1.25, y: [0.25, 3.05], o: SHOP(2)},
          ...bayRow(26.73, 28.51, 1, [R1, R2], {margin: 0.40, winW: 0.85, sashCols: 2}),
        ],
      },
      // #471 (s 28.51..33.88, yt=16.48)
      {
        s: [28.51, 33.88],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 29.95, w: 1.05, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 32.45, w: 1.15, y: [0.45, 2.75], o: SASH(2)},
          ...bayRow(28.51, 33.88, 2, [R1, R2, R3], {margin: 0.85, winW: 1.10, sashCols: 2}),
        ],
      },
      // #475-#477 De Binderij (pieces 33.88..37.41, 37.41..40.56, 40.56..50.01, 50.01..53.13)
      {
        s: [33.88, 37.41],
        bands: [[3.50, C.stone], [99, C.red]],
        wins: [...bayRow(33.88, 37.41, 2, [RG, R1, R2, R3], {margin: 0.50, winW: 0.90, sashCols: 2})],
      },
      {
        s: [37.41, 40.56],
        bands: [[3.50, C.stone], [99, C.red]],
        wins: [
          {s: 38.98, w: 1.55, y: [0.25, 3.15], o: DOOR(C.dark)},
          ...bayRow(37.41, 40.56, 1, [R1, R2, R3, R4], {margin: 0.80, winW: 1.25, sashCols: 3}),
        ],
      },
      {
        s: [40.56, 50.01],
        bands: [[3.50, C.stone], [99, C.red]],
        wins: [
          {s: 45.28, w: 4.30, y: [0.20, 3.20], o: DOOR(C.dark)},
          ...([41.90, 48.65]).map(sx => ({s: sx, w: 1.05, y: [0.55, 2.70] as [number, number], o: SASH(2)})),
          ...bayRow(40.56, 50.01, 4, [R1, R2, R3], {margin: 0.85, winW: 1.10, sashCols: 2}),
        ],
      },
      {
        s: [50.01, 53.13],
        bands: [[3.50, C.stone], [99, C.red]],
        wins: [...bayRow(50.01, 53.13, 1, [RG, R1, R2, R3], {margin: 0.85, winW: 1.15, sashCols: 2})],
      },
      // #481 1670 coach house (s 53.13..57.77, st=12.11)
      {
        s: [53.13, 57.77],
        bands: [[3.35, C.brick], [99, C.brick]],
        wins: [
          {s: 55.45, w: 3.15, y: [0.20, 3.05], o: DOOR(C.frame)},
          ...bayRow(53.13, 57.77, 2, [R1, [7.35, 9.65]], {margin: 0.70, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fc = frontOutFn(src, fCanal);
      // Keizersgracht 461-465 bell & neck gables
      drawGableTrimAt(tools, F, 1.54, 17.79, 2.90, 20.30, C.stone, false, fc(1.54));
      drawCorniceAt(tools, F, 3.12, 14.00, 14.65, 15.25, C.stone, 5, 8.5, fc(8.5));
      drawStoopAt(tools, F, 15.25, 1.35, 1.05, 1.40, true, fc(15.25));
      drawGableTrimAt(tools, F, 16.52, 12.07, 4.70, 16.80, C.stone, true, fc(16.52));

      // #467-#471 De Goudwinkel & stone arcade cornice
      drawCorniceAt(tools, F, 19.05, 28.45, 12.55, 13.12, C.stone, 4, 24.7, fc(24.7));
      drawCorniceAt(tools, F, 28.55, 33.82, 15.80, 16.40, C.stone, 3, 31.2, fc(31.2));

      // #475-#477 De Binderij speklagen, stone portals, stepped central gable & cornice
      drawSpeklagenAt(tools, F, 33.92, 53.05, [3.50, 7.20, 11.00, 14.80], C.stone, fc(45.3));
      drawPortalAt(tools, F, 45.28, 0.15, 3.45, 4.80, C.stone, fc(45.28));
      drawCorniceAt(tools, F, 33.92, 53.05, 16.45, 17.05, C.stone, 8, undefined, fc(45.3));
      drawStepGableAt(tools, F, 38.98, 17.03, 3.10, 21.85, C.stone, 3, fc(38.98));

      // #481 1670 coach house carriage frame & neck gable
      drawPortalAt(tools, F, 55.45, 0.15, 3.30, 3.55, C.stone, fc(55.45));
      drawGableTrimAt(tools, F, 55.45, 12.11, 4.40, 16.85, C.stone, true, fc(55.45));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fLeid, fCanal],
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
