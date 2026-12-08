import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './muntplein-5-7-reguliersbreestraat-2-4-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawCorniceAt,
  drawDormerAt,
  drawGableTrimAt,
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
 * Muntplein 5-7 & Reguliersbreestraat 2-4 (4 pands):
 * White stuccoed #7 corner mansion with dark shopfront & mansard dormers, dark charcoal #5 bell gable,
 * cream stuccoed Reguliersbreestraat 2 curved corner, and dark charcoal Reguliersbreestraat 4 bell gable.
 */
export function buildMuntplein57Reguliersbreestraat24(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fMunt: Front = {
    tag: 'w03-301',
    a: [-3.49, -15.07],
    b: [-11.75, -1.44],
    n: norm2(-0.8552, -0.5183),
    ownEdge: true,
    segs: [
      // Reguliersbreestraat 2 flank (p2, s=0.33..5.25, yt=14.63): white/cream stucco
      {
        s: [0.33, 5.25],
        bands: [[3.25, C.charcoal], [99, C.stone]],
        wins: [
          {s: 2.79, w: 3.45, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(0.33, 5.25, 3, [R1, R2, R3], 14.55, {margin: 0.45, winW: 1.00, sashCols: 2}),
        ],
      },
      // Muntplein 5 (p1, s=5.25..7.60 yt=5.67, s=7.60..10.32 st=7.43): dark charcoal bell gable
      {
        s: [5.25, 7.60],
        bands: [[3.25, C.stone], [99, C.charcoal]],
        wins: [
          {s: 6.42, w: 1.65, y: [0.25, 2.95], o: SHOP(2)},
          ...safeBayRow(5.25, 7.60, 1, [R1], 5.60, {margin: 0.45, winW: 1.00, sashCols: 2}),
        ],
      },
      {
        s: [7.60, 10.32],
        bands: [[3.25, C.stone], [99, C.charcoal]],
        wins: [
          {s: 8.96, w: 1.95, y: [0.25, 2.95], o: SHOP(2)},
          ...safeBayRow(7.60, 10.32, 2, [R1], 7.40, {margin: 0.35, winW: 0.88, sashCols: 2}),
        ],
      },
      // Muntplein 7 (p0, s=10.32..15.94): white stucco corner house
      {
        s: [10.32, 12.01],
        bands: [[3.25, C.stone], [99, C.stone]],
        wins: [
          {s: 11.16, w: 1.05, y: [0.25, 2.95], o: DOOR(C.dark)},
          ...safeBayRow(10.32, 12.01, 1, [R1], 7.40, {margin: 0.32, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [12.01, 14.11],
        bands: [[3.25, C.stone], [99, C.stone]],
        wins: [{s: 13.06, w: 1.35, y: [0.25, 2.95], o: SHOP(2)}],
      },
      {
        s: [14.11, 15.94],
        bands: [[3.25, C.stone], [99, C.stone]],
        wins: [
          {s: 15.02, w: 1.15, y: [0.25, 2.95], o: SHOP(1)},
          ...safeBayRow(14.11, 15.94, 1, [R1], 7.50, {margin: 0.32, winW: 0.90, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fm = frontOutFn(src, fMunt);
      drawCorniceAt(tools, F, 0.35, 5.20, 13.95, 14.55, C.stone, 3, undefined, fm(2.79));
      // Muntplein 5 bell gable crest & Muntplein 7 cornice + mansard dormers
      drawGableTrimAt(tools, F, 7.80, 12.45, 4.30, 15.00, C.stone, true, fm(7.80) - 0.35);
      drawCorniceAt(tools, F, 10.35, 15.90, 13.30, 13.95, C.stone, 4, undefined, fm(13.1));
      drawDormerAt(tools, F, 11.80, 14.85, 1.45, 1.35, 0.95, C.stone, C.flatRoof, fm(11.8) - 0.35);
      drawDormerAt(tools, F, 14.60, 14.85, 1.45, 1.35, 0.95, C.stone, C.flatRoof, fm(14.6) - 0.35);
    },
  };

  const fReguliers: Front = {
    tag: 'w01-26',
    a: [14.71, -7.16],
    b: [-2.26, -15.39],
    n: norm2(0.4364, -0.8998),
    ownEdge: true,
    segs: [
      // Reguliersbreestraat 4 (p3, s=0..9.46): dark charcoal 4-storey with white ground shopfront
      {
        s: [0.10, 3.89],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 2.00, w: 2.75, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(0.10, 3.89, 2, [R1, R2, R3], 12.70, {margin: 0.45, winW: 1.00, sashCols: 2}),
        ],
      },
      {
        s: [3.89, 5.70],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 4.80, w: 1.10, y: [0.25, 2.95], o: DOOR(C.dark)},
          ...safeBayRow(3.89, 5.70, 1, [R1, R2, R3], 13.75, {margin: 0.35, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [5.70, 9.46],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 7.58, w: 2.75, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(5.70, 9.46, 2, [R1, R2, R3], 12.40, {margin: 0.45, winW: 1.00, sashCols: 2}),
        ],
      },
      // Reguliersbreestraat 2 (p2, s=9.46..18.86): cream stucco curved corner with dark ground band
      {
        s: [9.46, 18.86],
        bands: [[3.45, C.charcoal], [99, C.stone]],
        wins: [
          {s: 11.15, w: 1.25, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 15.20, w: 5.20, y: [0.25, 3.05], o: SHOP(4, C.dark)},
          ...safeBayRow(10.44, 18.86, 4, [R1, R2, R3, R4], 14.80, {margin: 0.60, winW: 1.15, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fr = frontOutFn(src, fReguliers);
      drawGableTrimAt(tools, F, 4.75, 13.00, 4.20, 15.85, C.stone, true, fr(4.75));
      drawCorniceAt(tools, F, 9.55, 18.75, 14.20, 14.80, C.stone, 5, undefined, fr(14.1));
    },
  };

  const fAlley: Front = {
    tag: 'w02-115',
    a: [7.59, 7.82],
    b: [14.71, -7.16],
    n: norm2(0.9032, 0.4293),
    segs: [
      {
        s: [0, 5.28],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 2.64, w: 3.20, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(0, 5.28, 3, [R1, R2, R3], 12.0, {margin: 0.50, winW: 1.00, sashCols: 2}),
        ],
      },
      {
        s: [5.28, 16.28],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 9.80, w: 4.50, y: [0.25, 2.95], o: SHOP(4)},
          ...safeBayRow(5.28, 7.99, 1, [R1, R2, R3, R4], 14.1, {margin: 0.50, winW: 1.00, sashCols: 2}),
          ...safeBayRow(7.99, 16.28, 4, [R1, R2, R3], 12.7, {margin: 0.55, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fMunt, fReguliers, fAlley],
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 17.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.flatRoof : C.plinth),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
