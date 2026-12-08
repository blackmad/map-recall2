import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './amstel-180-192-wagenstraat-3-7-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawCorniceAt,
  drawGableTrimAt,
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
  safeBayRow,
  SHOP,
  type MultiPandSrc,
} from './ag03-north-kit';

/**
 * Amstel 180-192 & Wagenstraat 3-7 (7 pands):
 * Dark charcoal Amstel 190-192 curved corner with stoop and red carriage doors,
 * tall 5-storey Amstel 188, bell-gable #186 & #184, 1635 stepped red-brick #180,
 * and Wagenstraat 3-7 historic brick alley shopfronts.
 */
export function buildAmstel180192Wagenstraat37(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fAmstelEast: Front = {
    tag: 'w02-29',
    a: [35.11, 15.10],
    b: [13.32, 2.82],
    n: norm2(0.491, -0.8712),
    ownEdge: true,
    segs: [
      // Amstel 190-192 (182498, s=0..13.90, yt=16.20): dark charcoal curved corner mansion
      {
        s: [0, 13.90],
        bands: [[3.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 3.10, w: 1.50, y: [0.40, 2.95], o: DOOR(C.red)},
          {s: 10.60, w: 1.50, y: [0.40, 2.95], o: DOOR(C.red)},
          ...safeBayRow(4.20, 9.50, 3, [RG], 3.25, {margin: 0.35, winW: 0.90, sashCols: 2}),
          ...safeBayRow(0.50, 13.71, 6, [R1, R2, R3, R4], 15.95, {margin: 0.65, winW: 1.00, sashCols: 2}),
        ],
      },
      // Amstel 188 (182499, s=13.90..19.86, yt=18.39..19.11): brown brick 5-storey
      {
        s: [13.90, 19.86],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 15.35, w: 1.45, y: [0.40, 2.95], o: DOOR(C.dark)},
          {s: 18.00, w: 2.30, y: [0.25, 2.95], o: SHOP(2)},
          ...safeBayRow(13.90, 19.86, 3, [R1, R2, R3, R4], 17.40, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      // Amstel 186 (182501, s=19.86..25.01, yt=11.13..13.94): warm red brick
      {
        s: [19.86, 25.01],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: [
          {s: 22.43, w: 3.40, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(19.86, 25.01, 3, [R1, R2], 10.95, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fe = frontOutFn(src, fAmstelEast);
      drawStoopAt(tools, F, 3.10, 1.75, 0.85, 1.35, true, fe(3.10));
      drawStoopAt(tools, F, 10.60, 1.75, 0.85, 1.35, true, fe(10.60));
      drawCorniceAt(tools, F, 0.55, 13.85, 15.50, 16.05, C.stone, 6, undefined, fe(7.10));
      drawStoopAt(tools, F, 15.35, 1.75, 0.85, 1.35, true, fe(15.35));
      drawCorniceAt(tools, F, 13.95, 19.80, 17.55, 18.20, C.stone, 3, undefined, fe(16.85));
      drawGableTrimAt(tools, F, 22.43, 11.15, 4.00, 13.80, C.stone, true, fe(22.43));
    },
  };

  const fAmstelWest: Front = {
    tag: 'w05-30',
    a: [13.15, 2.99],
    b: [0.30, -4.50],
    n: norm2(0.5036, -0.8639),
    ownEdge: true,
    segs: [
      // Amstel 184 (182500, s=0..4.99, step=8.56, yt=12.91): dark charcoal
      {
        s: [0, 4.99],
        bands: [[3.15, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 2.50, w: 3.10, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(0, 4.99, 3, [R1], 8.45, {margin: 0.40, winW: 0.85, sashCols: 2}),
        ],
      },
      // Amstel 182 (182495, s=4.99..9.32, yt=14.75): brown brick
      {
        s: [4.99, 9.32],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 7.15, w: 2.90, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(4.99, 9.32, 3, [R1, R2, R3], 14.55, {margin: 0.40, winW: 0.85, sashCols: 2}),
        ],
      },
      // Amstel 180 (182494, s=9.32..14.87, step=8.92, yt=13.97): 1635 stepped red brick
      {
        s: [9.32, 14.87],
        bands: [[3.15, C.plinth], [99, C.red]],
        wins: [
          {s: 10.65, w: 1.35, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 13.00, w: 2.20, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(9.32, 14.82, 3, [R1, R2], 8.85, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fw = frontOutFn(src, fAmstelWest);
      drawGableTrimAt(tools, F, 2.50, 8.60, 3.80, 12.80, C.stone, true, fw(2.50));
      drawCorniceAt(tools, F, 5.05, 9.25, 14.10, 14.65, C.stone, 3, undefined, fw(7.15));
      drawSpeklagenAt(tools, F, 9.40, 14.75, [3.8, 6.8], C.stone, fw(12.10));
      drawStepGableAt(tools, F, 12.10, 8.95, 4.60, 13.85, C.stone, 4, fw(12.10));
    },
  };

  const fWagenstraat: Front = {
    tag: 'w01-289',
    a: [0.30, -4.50],
    b: [-9.92, 25.81],
    n: norm2(-0.9476, -0.3195),
    ownEdge: true,
    segs: [
      {
        s: [0, 8.45],
        bands: [[3.15, C.charcoal], [99, C.red]],
        wins: [
          {s: 4.40, w: 4.50, y: [0.25, 2.85], o: SHOP(4)},
          ...safeBayRow(0.44, 8.45, 4, [R1, R2], 9.05, {margin: 0.50, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [8.45, 14.88],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 11.66, w: 4.20, y: [0.25, 2.85], o: SHOP(4)},
          ...safeBayRow(8.45, 14.88, 3, [R1, R2], 11.05, {margin: 0.50, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [14.88, 31.99],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 19.20, w: 4.50, y: [0.25, 2.85], o: SHOP(4)},
          {s: 27.60, w: 5.10, y: [0.25, 2.85], o: SHOP(4)},
          ...safeBayRow(14.88, 31.99, 7, [R1], 6.80, {margin: 0.70, winW: 0.95, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fwg = frontOutFn(src, fWagenstraat);
      drawGableTrimAt(tools, F, 22.25, 9.40, 3.40, 12.40, C.stone, false, fwg(22.25));
      drawGableTrimAt(tools, F, 29.25, 9.10, 3.80, 12.45, C.stone, false, fwg(29.25));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fAmstelEast, fAmstelWest, fWagenstraat],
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
