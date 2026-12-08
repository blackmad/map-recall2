import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './keizersgracht-487-505-footprints.json';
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
  type MultiPandSrc,
} from './ag04-north-kit';

/**
 * Keizersgracht 487-505 (10 pands):
 * #487-#491 brick canal houses flanking the #491/#493 alley, #493 tall red brick Neo-Renaissance
 * mansion with sandstone speklagen bands, central stone portal & twin stepped dormers,
 * #495-#501 1891/1670 canal houses with stoops & bracketed white cornices, and #503-#505
 * charcoal brick paired 1680 neck gables.
 */
export function buildKeizersgracht487505(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fCanal: Front = {
    tag: 'w01-224',
    a: [-10.42, 6.36],
    b: [52.04, 65.12],
    n: norm2(-0.6852, 0.7284),
    ownEdge: true,
    segs: [
      // #487 (s 0..5.45, st=14.17)
      {
        s: [0, 5.45],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 1.45, w: 0.95, y: [0.25, 2.70], o: DOOR(C.dark)},
          {s: 3.95, w: 1.05, y: [0.45, 2.55], o: SASH(2)},
          ...bayRow(0, 5.45, 2, [R1, R2, R3], {margin: 0.70, winW: 1.05, sashCols: 2}),
        ],
      },
      // #489 piece 1 (s 5.45..11.46)
      {
        s: [5.45, 11.46],
        bands: [[3.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 7.15, w: 0.95, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 9.80, w: 1.10, y: [0.45, 2.55], o: SASH(2)},
          ...bayRow(5.45, 11.46, 2, [R1, R2, R3], {margin: 0.80, winW: 1.05, sashCols: 2}),
        ],
      },
      // #489 pieces 2 & 3 (s 11.46..14.68 & 14.68..18.06)
      {
        s: [11.46, 14.68],
        bands: [[3.25, C.plinth], [99, C.brick]],
        wins: [...bayRow(11.46, 14.68, 1, [RG, R1, R2, R3], {margin: 0.90, winW: 1.10, sashCols: 2})],
      },
      {
        s: [14.68, 20.78],
        bands: [[3.25, C.plinth], [99, C.brick]],
        wins: [...bayRow(14.68, 18.06, 1, [RG, R1, R2, R3], {margin: 0.95, winW: 1.10, sashCols: 2})],
      },
      // #491 (s 20.78..25.24)
      {
        s: [20.78, 25.24],
        bands: [[3.15, C.stone], [99, C.charcoal]],
        wins: [
          {s: 22.29, w: 1.00, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...bayRow(20.78, 23.80, 1, [R1, R2, R3], {margin: 0.85, winW: 1.15, sashCols: 2}),
        ],
      },
      // #493 Neo-Renaissance mansion (piece 25.24..26.86 + piece 26.86..42.41)
      {
        s: [25.24, 26.86],
        bands: [[3.65, C.stone], [99, C.red]],
        wins: [...bayRow(25.24, 26.78, 1, [RG, R1, R2, R3, R4], {margin: 0.35, winW: 0.80, sashCols: 2})],
      },
      {
        s: [26.86, 42.41],
        bands: [[3.65, C.stone], [99, C.red]],
        wins: [
          {s: 33.64, w: 1.45, y: [0.25, 3.15], o: DOOR(C.dark)},
          ...([28.25, 30.95, 36.33, 39.03]).flatMap(sx =>
            [RG, R1, R2, R3, R4].map(([y0, y1]) => ({s: sx, w: 1.15, y: [y0, y1] as [number, number], o: SASH(2)})),
          ),
          ...[R1, R2, R3, R4].map(([y0, y1]) => ({s: 33.64, w: 1.35, y: [y0, y1] as [number, number], o: SASH(3)})),
        ],
      },
      // #495 (pieces 42.41..45.26, 45.26..49.53, 49.53..52.14)
      {
        s: [42.41, 45.26],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [...bayRow(42.41, 44.10, 1, [RG, R1, R2, R3], {margin: 0.40, winW: 0.85, sashCols: 2})],
      },
      {
        s: [45.26, 49.53],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 46.40, w: 1.00, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 48.35, w: 1.10, y: [0.45, 2.55], o: SASH(2)},
          ...bayRow(45.26, 49.53, 2, [R1, R2], {margin: 0.65, winW: 1.05, sashCols: 2}),
        ],
      },
      {
        s: [49.53, 52.14],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [...bayRow(49.53, 52.14, 1, [RG, R1, R2, R3], {margin: 0.70, winW: 1.10, sashCols: 2})],
      },
      // #497 (pieces 52.14..53.79, 53.79..61.37, 61.37..63.14)
      {
        s: [52.14, 53.79],
        bands: [[3.15, C.plinth], [99, C.brick]],
        wins: [...bayRow(52.14, 53.79, 1, [RG, R1, R2], {margin: 0.35, winW: 0.85, sashCols: 2})],
      },
      {
        s: [53.79, 61.37],
        bands: [[3.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 57.28, w: 1.05, y: [1.10, 3.25], o: DOOR(C.dark)},
          ...([55.15, 59.40]).map(sx => ({s: sx, w: 1.05, y: [0.55, 2.55] as [number, number], o: SASH(2)})),
          ...bayRow(53.79, 60.76, 3, [R1, R2], {margin: 0.75, winW: 1.05, sashCols: 2}),
        ],
      },
      {
        s: [61.37, 63.14],
        bands: [[3.15, C.plinth], [99, C.brick]],
        wins: [...bayRow(61.37, 63.14, 1, [RG, R1, R2], {margin: 0.40, winW: 0.85, sashCols: 2})],
      },
      // #499 (pieces 63.14..68.76, 68.76..70.82)
      {
        s: [63.14, 68.76],
        bands: [[3.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 65.95, w: 1.00, y: [1.10, 3.20], o: DOOR(C.dark)},
          ...([64.35, 67.55]).map(sx => ({s: sx, w: 0.95, y: [0.55, 2.55] as [number, number], o: SASH(2)})),
          ...bayRow(63.14, 68.76, 3, [R1, R2], {margin: 0.65, winW: 1.00, sashCols: 2}),
        ],
      },
      {
        s: [68.76, 70.82],
        bands: [[3.15, C.plinth], [99, C.brick]],
        wins: [...bayRow(68.76, 70.82, 1, [RG, R1, R2], {margin: 0.48, winW: 0.95, sashCols: 2})],
      },
      // #501 (pieces 70.82..74.02, 74.02..75.80)
      {
        s: [70.82, 74.02],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [...bayRow(70.82, 72.67, 1, [RG, R1, R2, R3], {margin: 0.45, winW: 0.85, sashCols: 2})],
      },
      {
        s: [74.02, 75.80],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [...bayRow(74.02, 75.80, 1, [RG, R1, R2, R3], {margin: 0.40, winW: 0.85, sashCols: 2})],
      },
      // #503 (s 75.80..80.78, st=13.51)
      {
        s: [75.80, 80.78],
        bands: [[3.20, C.stone], [99, C.charcoal]],
        wins: [...bayRow(75.80, 78.09, 1, [RG, R1, R2], {margin: 0.58, winW: 1.00, sashCols: 2})],
      },
      // #505 (s 80.78..85.76, st=13.54)
      {
        s: [80.78, 85.76],
        bands: [[3.20, C.stone], [99, C.charcoal]],
        wins: [
          {s: 82.05, w: 1.00, y: [1.15, 3.25], o: DOOR(C.dark)},
          {s: 84.45, w: 1.05, y: [0.55, 2.55], o: SASH(2)},
          ...bayRow(80.78, 85.76, 2, [R1, R2], {margin: 0.70, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const f = frontOutFn(src, fCanal);
      drawCorniceAt(tools, F, 0.05, 5.40, 13.55, 14.15, C.stone, 2, undefined, f(2.7));
      drawCorniceAt(tools, F, 5.50, 18.00, 14.65, 15.25, C.stone, 5, 11.7, f(11.7));
      drawCorniceAt(tools, F, 20.82, 23.75, 14.85, 15.40, C.stone, 1, undefined, f(22.3));

      // #493 Neo-Renaissance speklagen, stone portal, bracketed cornice & twin stepped dormers
      drawSpeklagenAt(tools, F, 25.30, 40.35, [3.65, 7.02, 9.85, 12.10, 14.65], C.stone, f(33.6));
      drawPortalAt(tools, F, 33.64, 0.15, 3.55, 2.20, C.stone, f(33.64));
      drawCorniceAt(tools, F, 25.30, 40.35, 16.55, 17.35, C.stone, 7, 33.64, f(33.64));
      drawStepGableAt(tools, F, 30.00, 17.35, 3.40, 20.55, C.stone, 3, f(30.0));
      drawStepGableAt(tools, F, 37.30, 17.35, 3.40, 20.55, C.stone, 3, f(37.3));

      // #495-#501 cornices & stoops
      drawCorniceAt(tools, F, 45.30, 52.10, 12.60, 13.15, C.stone, 4, 48.7, f(48.7));
      drawCorniceAt(tools, F, 52.20, 63.10, 13.25, 13.85, C.stone, 5, 57.3, f(57.3));
      drawStoopAt(tools, F, 57.28, 1.50, 1.05, 1.45, true, f(57.28));
      drawCorniceAt(tools, F, 63.20, 70.78, 13.30, 13.88, C.stone, 4, 66.0, f(66.0));
      drawStoopAt(tools, F, 65.95, 1.45, 1.05, 1.45, true, f(65.95));
      drawCorniceAt(tools, F, 70.85, 75.75, 14.30, 14.90, C.stone, 3, 73.3, f(73.3));

      // #503-#505 twin sandstone neck gables & #505 stoop
      drawGableTrimAt(tools, F, 76.95, 13.50, 2.20, 17.45, C.stone, false, f(76.95));
      drawStoopAt(tools, F, 82.05, 1.45, 1.10, 1.45, true, f(82.05));
      drawGableTrimAt(tools, F, 83.27, 13.54, 4.70, 17.95, C.stone, true, f(83.27));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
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
