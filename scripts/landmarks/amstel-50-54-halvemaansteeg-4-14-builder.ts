import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './amstel-50-54-halvemaansteeg-4-14-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawBalconyAt,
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
  safeBayRow,
  SHOP,
  type MultiPandSrc,
} from './ag03-north-kit';

/**
 * Amstel 50-54 & Halvemaansteeg 4-14 (8 pands):
 * Amstel 54 red-brick 1615 stepped gable, ornate Amstel 52 red-brick with sandstone speklagen
 * and first-floor balcony, and Amstel 50 / Halvemaansteeg 4-14 brick and dark shopfronts.
 */
export function buildAmstel5054Halvemaansteeg414(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fAmstel: Front = {
    tag: 'w03-357',
    a: [0.25, -40.15],
    b: [-12.36, -39.46],
    n: norm2(-0.0546, -0.9985),
    ownEdge: true,
    segs: [
      // Amstel 54 (180336, s=0..6.36, step=9.5/13.91, yt=14.71/14.90): 1615 stepped gable
      {
        s: [0, 6.36],
        bands: [[3.25, C.plinth], [99, C.red]],
        wins: [
          {s: 1.55, w: 1.45, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 4.15, w: 2.80, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(0.22, 6.36, 3, [R1, R2], 9.40, {margin: 0.50, winW: 1.00, sashCols: 2}),
        ],
      },
      // Amstel 52 (169280, s=6.36..12.63, step=16.73, yt=17.88): ornate red-brick with speklagen & balcony
      {
        s: [6.36, 12.63],
        bands: [[3.35, C.stone], [99, C.red]],
        wins: [
          {s: 7.75, w: 1.45, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 10.50, w: 2.90, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(6.36, 12.63, 3, [R1, R2, R3, R4], 16.55, {margin: 0.55, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fa = frontOutFn(src, fAmstel);
      drawSpeklagenAt(tools, F, 0.25, 6.30, [3.8, 6.8, 9.2], C.stone, fa(3.2));
      drawStepGableAt(tools, F, 3.25, 9.50, 5.20, 14.60, C.stone, 4, fa(3.25));
      drawSpeklagenAt(tools, F, 6.40, 12.55, [4.0, 7.2, 10.2, 13.2], C.stone, fa(9.5));
      drawStoopAt(tools, F, 7.75, 1.75, 0.85, 1.35, true, fa(7.75));
      drawPortalAt(tools, F, 7.75, 0.15, 2.95, 1.55, C.stone, fa(7.75));
      drawBalconyAt(tools, F, 9.50, 6.95, 2.80, 0.78, C.stone, C.charcoal, fa(9.50));
      drawCorniceAt(tools, F, 6.45, 12.55, 16.05, 16.65, C.stone, 4, undefined, fa(9.50));
    },
  };

  const fAmstelEast: Front = {
    tag: 'w01-84',
    a: [3.77, -17.09],
    b: [1.40, -39.14],
    n: norm2(0.9943, -0.1069),
    ownEdge: true,
    segs: [
      // Amstel 50B / Halvemaansteeg 4-6 (092399, s=0..7.47, step=11.11, yt=14.93)
      {
        s: [0, 7.47],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 3.73, w: 4.50, y: [0.25, 2.85], o: SHOP(4)},
          ...safeBayRow(0, 7.47, 4, [R1, R2], 10.95, {margin: 0.55, winW: 1.00, sashCols: 2}),
        ],
      },
      // Center brick wing (570810, s=7.47..11.83, step=11.76, yt=14.55)
      {
        s: [7.47, 11.83],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          ...safeBayRow(7.47, 11.83, 2, [R1, R2], 11.60, {margin: 0.50, winW: 0.95, sashCols: 2}),
        ],
      },
      // Amstel 54 east flank (180336, s=11.83..22.18, step=10.07, yt=14.58)
      {
        s: [11.83, 22.18],
        bands: [[3.25, C.plinth], [99, C.red]],
        wins: [
          ...safeBayRow(12.50, 21.98, 4, [R1, R2], 9.95, {margin: 0.65, winW: 0.95, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fe = frontOutFn(src, fAmstelEast);
      drawCorniceAt(tools, F, 0.10, 7.40, 10.50, 11.05, C.stone, 4, undefined, fe(3.73));
      drawGableTrimAt(tools, F, 9.65, 11.75, 3.80, 14.45, C.stone, true, fe(9.65));
    },
  };

  const fSteegSouth: Front = {
    tag: 'w04-175',
    a: [-8.77, -15.96],
    b: [3.77, -17.09],
    n: norm2(0.0897, 0.996),
    ownEdge: true,
    segs: [
      {
        s: [0, 12.59],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 3.10, w: 3.80, y: [0.25, 2.85], o: SHOP(3)},
          {s: 8.80, w: 3.80, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(0, 12.35, 5, [R1, R2], 10.40, {margin: 0.60, winW: 1.00, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fs = frontOutFn(src, fSteegSouth);
      drawCorniceAt(tools, F, 0.15, 12.25, 9.90, 10.45, C.stone, 5, undefined, fs(6.2));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fAmstel, fAmstelEast, fSteegSouth],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
