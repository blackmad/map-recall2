import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './reguliersbreestraat-41-51-rembrandtplein-1-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawCanopyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawPilastersAt,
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
 * Reguliersbreestraat 41-51 & Rembrandtplein 1 / Halvemaansteeg 16-18 (9 pands):
 * #45-49 narrow brick and charcoal gable facades with ground shopfronts,
 * tall 5-storey #51 brick row, dark Rembrandtplein 1 corner cafe with signage canopy,
 * and Halvemaansteeg 16-18 brick and cream-stucco alley fronts.
 */
export function buildReguliersbreestraat4151Rembrandtplein1(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fReguliers: Front = {
    tag: 'w01-205',
    a: [3.12, 12.72],
    b: [22.61, 21.97],
    n: norm2(-0.4288, 0.9034),
    ownEdge: true,
    segs: [
      // #45 (179874, s=0..3.00, step=9.03, yt=11.70): dark charcoal shopfront + warm red upper
      {
        s: [0, 3.00],
        bands: [[3.35, C.charcoal], [99, C.red]],
        wins: [
          {s: 1.65, w: 2.00, y: [0.25, 2.95], o: SHOP(2)},
          ...safeBayRow(0.40, 3.00, 2, [R1, R2], 8.95, {margin: 0.35, winW: 0.85, sashCols: 2}),
        ],
      },
      // #47 (179875, s=3.00..7.07, step=10.48, yt=13.80): brown brick bell gable + dark shopfront
      {
        s: [3.00, 7.07],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 5.03, w: 3.10, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(3.00, 7.07, 3, [R1, R2], 10.40, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
      // #49 (179876, s=7.07..13.52, step=8.09, yt=12.68): brown brick double retail + bell gable
      {
        s: [7.07, 13.52],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 10.30, w: 5.10, y: [0.25, 2.95], o: SHOP(4)},
          ...safeBayRow(7.07, 13.52, 4, [R1, R2], 8.00, {margin: 0.50, winW: 1.00, sashCols: 2}),
        ],
      },
      // #51 (179879, s=13.52..20.81, step=15.22/15.71, yt=17.62): tall 5-storey red brick corner row
      {
        s: [13.52, 20.81],
        bands: [[3.45, C.charcoal], [99, C.red]],
        wins: [
          {s: 16.30, w: 3.80, y: [0.25, 3.05], o: SHOP(3)},
          {s: 19.35, w: 1.45, y: [0.25, 3.05], o: DOOR(C.dark)},
          ...safeBayRow(13.52, 20.81, 4, [R1, R2, R3, R4], 15.10, {margin: 0.55, winW: 1.05, sashCols: 2}),
        ],
      },
      // Rembrandtplein 1 corner bevel (179632, s=20.81..21.57)
      {
        s: [20.81, 21.57],
        bands: [[99, C.charcoal]],
        wins: [],
      },
    ],
    extra: (tools, F) => {
      const fr = frontOutFn(src, fReguliers);
      drawGableTrimAt(tools, F, 1.70, 9.00, 2.30, 11.60, C.stone, false, fr(1.70));
      drawGableTrimAt(tools, F, 5.03, 10.45, 3.60, 13.70, C.stone, true, fr(5.03));
      drawCanopyAt(tools, F, 5.03, 3.30, 3.80, 0.85, C.charcoal, C.stone, fr(5.03));
      drawGableTrimAt(tools, F, 10.30, 8.10, 4.60, 12.55, C.stone, true, fr(10.30));
      drawCorniceAt(tools, F, 7.15, 13.45, 7.60, 8.05, C.stone, 4, undefined, fr(10.30));
      drawPilastersAt(tools, F, [13.75, 20.55], 0.15, 15.00, 0.30, C.stone, fr(17.15));
      drawCorniceAt(tools, F, 13.60, 20.75, 14.55, 15.15, C.stone, 5, undefined, fr(17.15));
    },
  };

  const fRembrandtplein: Front = {
    tag: 'w03-84',
    a: [27.47, 18.11],
    b: [25.80, 2.97],
    n: norm2(0.994, -0.1096),
    ownEdge: true,
    segs: [
      // Rembrandtplein 1 (179632, s=0..7.73, yt=12.73..14.77): dark charcoal corner cafe
      {
        s: [0, 7.73],
        bands: [[3.45, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 2.90, w: 4.10, y: [0.25, 3.05], o: SHOP(4, C.dark)},
          {s: 6.20, w: 1.50, y: [0.25, 3.05], o: DOOR(C.dark)},
          ...safeBayRow(0, 7.73, 4, [R1, R2, R3], 12.60, {margin: 0.50, winW: 1.00, sashCols: 2}),
        ],
      },
      // Halvemaansteeg 18 (179880, s=7.73..11.73, step=7.36, yt=11.12): brown brick
      {
        s: [7.73, 11.73],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 9.73, w: 2.90, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(7.73, 11.73, 2, [R1], 7.25, {margin: 0.40, winW: 0.95, sashCols: 2}),
        ],
      },
      // Halvemaansteeg 16 (179881, s=11.73..15.23, step=8.26, yt=11.45): cream stuccoed facade
      {
        s: [11.73, 15.23],
        bands: [[3.25, C.charcoal], [99, C.stone]],
        wins: [
          {s: 13.48, w: 2.50, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(11.73, 15.23, 2, [R1, R2], 8.15, {margin: 0.35, winW: 0.85, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fr = frontOutFn(src, fRembrandtplein);
      drawCanopyAt(tools, F, 3.85, 3.45, 6.40, 1.05, C.charcoal, 'gold', fr(3.85));
      drawCorniceAt(tools, F, 0.10, 7.65, 12.05, 12.60, C.stone, 4, undefined, fr(3.85));
      drawGableTrimAt(tools, F, 9.73, 7.35, 3.50, 11.00, C.stone, true, fr(9.73));
      drawGableTrimAt(tools, F, 13.48, 8.25, 3.10, 11.35, C.stone, true, fr(13.48));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fReguliers, fRembrandtplein],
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
