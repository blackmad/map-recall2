import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './groenburgwal-59-73-staalkade-1-4-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawCorniceAt,
  drawGableTrimAt,
  drawPilastersAt,
  drawShopfrontBaseAt,
  drawStepGableAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RG,
  safeBayRow,
  SHOP,
  type MultiPandSrc,
} from './af08-south-kit';

/**
 * Groenburgwal 59-73 & Staalkade 1-4 (9 panden):
 * Groenburgwal canal row with classical pilastered Staalstraat 59 corner,
 * variegated brown/charcoal brick canal houses, white stuccoed central wing,
 * and Staalkade 1-4 curved brown-brick corner over a pale stone ground storey.
 */
export function buildGroenburgwal5973Staalkade14(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // W Groenburgwal 59-73 front (w01-299 / w03-298 / w05-299, 48.78 m)
  const fGroen: Front = {
    tag: 'w01-299',
    a: [-3.80, -12.70],
    b: [-27.28, 30.06],
    n: norm2(-0.8765, -0.4814),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.81],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 2.30, w: 2.15, y: [0.15, 2.90], o: SHOP},
          {s: 4.75, w: 1.00, y: [0.15, 2.90], o: DOOR(C.dark)},
          ...safeBayRow(0.4, 5.4, 2, [R1, R2], 11.40, {margin: 0.40, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [5.81, 11.80],
        bands: [[0.85, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 6.95, w: 1.05, y: [0.80, 3.05], o: DOOR(C.dark)},
          ...safeBayRow(8.1, 11.5, 2, [RG, R1, R2], 11.20, {margin: 0.35, winW: 0.85, sashCols: 2}),
        ],
      },
      {
        s: [11.97, 19.24],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 13.30, w: 1.05, y: [0.80, 3.05], o: DOOR(C.dark)},
          ...safeBayRow(14.5, 18.9, 2, [RG, R1, R2, R3], 17.50, {margin: 0.40, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [19.24, 23.72],
        bands: [[0.85, C.plinth], [99, C.stone]],
        wins: [
          {s: 20.40, w: 1.00, y: [0.80, 3.05], o: DOOR(C.dark)},
          ...safeBayRow(21.4, 23.4, 1, [RG, R1, R2, R3], 14.80, {margin: 0.35, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [23.72, 29.75],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 24.90, w: 1.05, y: [0.80, 3.05], o: DOOR(C.dark)},
          ...safeBayRow(26.0, 29.4, 2, [RG, R1, R2], 13.10, {margin: 0.35, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [29.75, 36.59],
        bands: [[0.85, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 31.10, w: 1.05, y: [0.80, 3.05], o: DOOR(C.dark)},
          ...safeBayRow(32.2, 36.2, 2, [RG, R1, R2], 10.60, {margin: 0.40, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [36.62, 48.78],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 39.20, w: 2.35, y: [0.15, 3.00], o: SHOP(2)},
          {s: 43.20, w: 1.10, y: [0.15, 3.00], o: DOOR(C.dark)},
          {s: 46.20, w: 2.35, y: [0.15, 3.00], o: SHOP(2)},
          ...safeBayRow(37.1, 48.3, 4, [[3.95, 6.20], R2], 11.50, {margin: 0.45, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fg = frontOutFn(src, fGroen);
      drawPilastersAt(tools, F, [0.35, 3.90, 5.55], 0, 3.35, 0.24, C.stone, fg(2.90));
      drawStepGableAt(tools, F, 2.90, 11.40, 5.20, 14.20, C.brick, 3, fg(2.90));
      drawStoopAt(tools, F, 6.95, 1.55, 0.65, 1.05, true, fg(6.95));
      drawCorniceAt(tools, F, 5.95, 11.65, 11.00, 11.40, C.stone, 0, undefined, fg(8.80));
      drawStoopAt(tools, F, 13.30, 1.55, 0.65, 1.05, true, fg(13.30));
      drawCorniceAt(tools, F, 12.10, 19.05, 17.30, 17.80, C.stone, 0, undefined, fg(15.60));
      drawStoopAt(tools, F, 20.40, 1.55, 0.65, 1.05, true, fg(20.40));
      drawCorniceAt(tools, F, 19.35, 23.60, 14.50, 14.90, C.stone, 0, undefined, fg(21.50));
      drawStoopAt(tools, F, 24.90, 1.55, 0.65, 1.05, true, fg(24.90));
      drawStepGableAt(tools, F, 26.75, 13.10, 5.40, 15.80, C.brick, 3, fg(26.75));
      drawStoopAt(tools, F, 31.10, 1.55, 0.65, 1.05, true, fg(31.10));
      drawCorniceAt(tools, F, 29.90, 36.40, 10.40, 10.85, C.stone, 0, undefined, fg(33.15));
      drawCorniceAt(tools, F, 36.80, 48.55, 14.60, 15.10, C.stone, 0, undefined, fg(42.70));
    },
  };

  // S Staalkade 1-4 curved corner & canal front (w02-189, 18.16 m)
  const fStaalkade: Front = {
    tag: 'w02-189',
    a: [-27.21, 30.43],
    b: [-9.27, 33.24],
    n: norm2(-0.1544, 0.9880),
    ownEdge: true,
    segs: [
      {
        s: [0, 6.05],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 2.30, w: 2.15, y: [0.15, 3.00], o: SHOP(2)},
          {s: 4.95, w: 1.00, y: [0.15, 3.00], o: DOOR(C.dark)},
          ...safeBayRow(0.4, 5.7, 2, [[3.95, 6.20], R2, R3], 15.10, {margin: 0.40, winW: 1.00, sashCols: 2}),
        ],
      },
      {
        s: [6.05, 11.71],
        bands: [[0.85, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 7.25, w: 1.05, y: [0.80, 3.05], o: DOOR(C.dark)},
          ...safeBayRow(8.4, 11.4, 2, [RG, R1, R2], 12.10, {margin: 0.35, winW: 0.85, sashCols: 2}),
        ],
      },
      {
        s: [11.71, 18.16],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 13.00, w: 1.05, y: [0.80, 3.05], o: DOOR(C.dark)},
          ...safeBayRow(14.2, 17.8, 2, [RG, R1], 7.90, {margin: 0.35, winW: 0.90, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fst = frontOutFn(src, fStaalkade);
      drawCorniceAt(tools, F, 0.15, 5.90, 14.70, 15.20, C.stone, 0, undefined, fst(3.0));
      drawStoopAt(tools, F, 7.25, 1.55, 0.65, 1.05, true, fst(7.25));
      drawGableTrimAt(tools, F, 8.90, 12.10, 4.90, 14.60, C.stone, false, fst(8.90));
      drawStoopAt(tools, F, 13.00, 1.55, 0.65, 1.05, true, fst(13.00));
      drawCorniceAt(tools, F, 11.85, 18.00, 7.75, 8.15, C.stone, 0, undefined, fst(14.9));
    },
  };

  // N Staalstraat / Groenburgwal 59 corner return (w04-35, 25.01 m, p1 s=[2.12..25.01])
  const fStaalCorner: Front = {
    tag: 'w04-35',
    a: [16.71, 1.84],
    b: [-3.71, -12.61],
    n: norm2(0.5778, -0.8162),
    ownEdge: true,
    segs: [
      {
        s: [2.12, 25.01],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 5.50, w: 2.30, y: [0.15, 2.95], o: SHOP(2)},
          {s: 11.50, w: 2.30, y: [0.15, 2.95], o: SHOP(2)},
          {s: 17.50, w: 2.30, y: [0.15, 2.95], o: SHOP(2)},
          {s: 22.80, w: 1.10, y: [0.15, 2.95], o: DOOR(C.dark)},
          ...safeBayRow(2.6, 24.5, 7, [R1, R2], 11.40, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fsc = frontOutFn(src, fStaalCorner);
      drawShopfrontBaseAt(tools, F, 2.30, 24.75, 3.45, C.stone, fsc(13.5));
      drawPilastersAt(tools, F, [3.0, 8.5, 14.5, 20.5, 24.4], 0, 3.45, 0.24, C.stone, fsc(13.5));
      drawCorniceAt(tools, F, 2.30, 24.75, 11.20, 11.65, C.stone, 0, undefined, fsc(13.5));
    },
  };

  // NE tall Groenburgwal 63/65 rear/courtyard wing (p2 s=[1.02..16.38])
  const fStaalWing: Front = {
    tag: 'w04-35-wing',
    a: [4.32, 6.70],
    b: [-9.74, -1.71],
    n: norm2(0.5132, -0.8583),
    ownEdge: true,
    segs: [
      {
        s: [1.02, 16.38],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          ...safeBayRow(1.5, 15.9, 5, [RG, R1, R2, R3], 18.80, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fsw = frontOutFn(src, fStaalWing);
      drawCorniceAt(tools, F, 1.30, 16.10, 18.50, 19.00, C.stone, 0, undefined, fsw(8.7));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fGroen, fStaalkade, fStaalCorner, fStaalWing],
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
