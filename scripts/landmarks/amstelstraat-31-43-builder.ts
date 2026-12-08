import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './amstelstraat-31-43-footprints.json';
import {
  C,
  defaultCanalZone,
  drawCorniceAt,
  drawGableTrimAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  safeBayRow,
  SHOP,
  type MultiPandSrc,
} from './ag03-north-kit';

const R4: [number, number] = [13.05, 14.65];

/**
 * Amstelstraat 31-43 & Wagenstraat rear wings (7 pands):
 * Paired 1741 gable facades #31-33, mid-century infill, brown-brick row #35-39,
 * tall 5-storey red-brown #41-43 with cornice, and cream/brick Wagenstraat flank.
 */
export function buildAmstelstraat3143(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fAmstelstraat: Front = {
    tag: 'w01-184',
    a: [-3.08, 1.91],
    b: [33.47, 4.60],
    n: norm2(-0.0734, 0.9973),
    ownEdge: true,
    segs: [
      // #31 (182679, s=0..4.18, step=10.92, yt=14.57): dark charcoal brick + bell gable
      {
        s: [0, 4.18],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 2.09, w: 2.80, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(0, 4.18, 2, [R1, R2], 10.80, {margin: 0.40, winW: 0.90, sashCols: 2}),
        ],
      },
      // #33 (571492, s=4.18..8.23, step=10.73, yt=14.11): warm red brick + bell gable
      {
        s: [4.18, 8.23],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: [
          {s: 6.20, w: 2.80, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(4.18, 8.23, 2, [R1, R2], 10.65, {margin: 0.40, winW: 0.90, sashCols: 2}),
        ],
      },
      // 1954 brick infill (182680, s=8.23..11.23, yt=9.88)
      {
        s: [8.23, 11.23],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 9.73, w: 2.00, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(8.23, 11.23, 2, [R1, R2], 9.75, {margin: 0.35, winW: 0.85, sashCols: 2}),
        ],
      },
      // #35-39 (182681, s=11.23..23.18, yt=14.19..14.51): brown brick terrace row
      {
        s: [11.23, 23.18],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 14.30, w: 4.50, y: [0.25, 2.85], o: SHOP(4)},
          {s: 20.10, w: 4.50, y: [0.25, 2.85], o: SHOP(4)},
          ...safeBayRow(11.23, 23.18, 6, [R1, R2, R3], 13.85, {margin: 0.65, winW: 0.95, sashCols: 2}),
        ],
      },
      // #41-43 (182681, s=23.18..33.99, yt=17.65): taller 5-storey red-brown brick block
      {
        s: [23.18, 33.99],
        bands: [[3.35, C.charcoal], [99, C.red]],
        wins: [
          {s: 26.10, w: 4.50, y: [0.25, 2.95], o: SHOP(4)},
          {s: 31.10, w: 4.20, y: [0.25, 2.95], o: SHOP(4)},
          ...safeBayRow(23.18, 33.99, 5, [R1, R2, R3, R4], 17.40, {margin: 0.65, winW: 1.00, sashCols: 2}),
        ],
      },
      // East corner stepdown (s=33.99..36.65, yt=14.36..13.22)
      {
        s: [33.99, 36.65],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 35.32, w: 1.80, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(33.99, 36.39, 1, [R1, R2, R3], 12.90, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fa = frontOutFn(src, fAmstelstraat);
      drawGableTrimAt(tools, F, 2.09, 10.95, 3.30, 14.45, C.stone, true, fa(2.09));
      drawGableTrimAt(tools, F, 6.20, 10.75, 3.30, 14.00, C.stone, true, fa(6.20));
      drawCorniceAt(tools, F, 11.30, 23.10, 13.55, 14.10, C.stone, 6, undefined, fa(17.20));
      drawCorniceAt(tools, F, 23.25, 33.90, 16.95, 17.50, C.stone, 5, undefined, fa(28.55));
    },
  };

  const fWagenstraat: Front = {
    tag: 'w02-289',
    a: [4.35, -19.85],
    b: [-3.08, 1.57],
    n: norm2(-0.9448, -0.3277),
    ownEdge: true,
    segs: [
      {
        s: [0, 9.67],
        bands: [[3.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 4.83, w: 5.40, y: [0.25, 2.75], o: SHOP(4)},
          ...safeBayRow(0.26, 9.67, 4, [R1], 7.70, {margin: 0.65, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [9.67, 22.67],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 13.50, w: 4.50, y: [0.25, 2.85], o: SHOP(4)},
          {s: 19.80, w: 4.20, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(9.67, 22.67, 5, [R1, R2], 10.65, {margin: 0.70, winW: 0.95, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fw = frontOutFn(src, fWagenstraat);
      drawCorniceAt(tools, F, 14.65, 22.55, 10.15, 10.65, C.stone, 4, undefined, fw(18.6));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fAmstelstraat, fWagenstraat],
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
