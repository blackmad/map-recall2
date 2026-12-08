import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './amstel-194-200-amstelstraat-45-49-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawPilastersAt,
  drawPortalAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RIBBON,
  safeBayRow,
  SHOP,
  type MultiPandSrc,
} from './ag03-north-kit';

const R4: [number, number] = [13.05, 14.55];

/**
 * Amstel 194-200 & Amstelstraat 45-49 (6 pands):
 * Kon. Ned. Lood- en Zinkpletterijen monumental red-brick facade on Amstel 194-198
 * with twin arched portals, twin cantilevered balconies and 3-storey glazed conservatory wing,
 * paired with gabled brick shopfronts on Amstelstraat 45-49.
 */
export function buildAmstel194200Amstelstraat4549(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fAmstel: Front = {
    tag: 'w02-73',
    a: [22.43, 1.47],
    b: [17.03, -16.70],
    n: norm2(0.9586, -0.2849),
    ownEdge: true,
    segs: [
      // Glazed 3-storey red conservatory wing (182678, s=0..7.11, yt=15.63)
      {
        s: [0, 7.11],
        bands: [[3.35, C.plinth], [99, C.red]],
        wins: [
          {s: 3.55, w: 5.20, y: [0.25, 3.05], o: SHOP(4)},
          {s: 3.55, w: 5.20, y: [4.25, 6.75], o: RIBBON(4, 1)},
          {s: 3.55, w: 5.20, y: [7.45, 9.75], o: RIBBON(4, 1)},
          ...safeBayRow(0.49, 7.10, 4, [R3], 15.40, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
      // Main monumental Amstel 194-196 facade (182497, s=7.11..15.01, yt=15.49)
      {
        s: [7.11, 15.01],
        bands: [[3.35, C.stone], [99, C.red]],
        wins: [
          {s: 9.10, w: 1.50, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 13.00, w: 1.50, y: [0.25, 2.95], o: DOOR(C.dark)},
          ...safeBayRow(7.11, 15.01, 4, [R1, R2, R3], 15.20, {margin: 0.55, winW: 1.00, sashCols: 2}),
        ],
      },
      // North end return (182497, s=15.01..18.96, step=12.84, yt=13.35)
      {
        s: [15.01, 18.96],
        bands: [[3.35, C.stone], [99, C.red]],
        wins: [
          {s: 16.95, w: 2.30, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(15.01, 18.80, 2, [R1, R2], 12.60, {margin: 0.40, winW: 0.90, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fa = frontOutFn(src, fAmstel);
      drawPilastersAt(tools, F, [7.35, 11.05, 14.80], 0.15, 15.25, 0.30, C.stone, fa(11.05));
      drawPortalAt(tools, F, 9.10, 0.15, 3.05, 1.70, C.stone, fa(9.10));
      drawPortalAt(tools, F, 13.00, 0.15, 3.05, 1.70, C.stone, fa(13.00));
      drawBalconyAt(tools, F, 9.10, 6.95, 2.40, 0.82, C.stone, C.charcoal, fa(9.10));
      drawBalconyAt(tools, F, 13.00, 6.95, 2.40, 0.82, C.stone, C.charcoal, fa(13.00));
      drawCorniceAt(tools, F, 0.25, 14.95, 14.80, 15.35, C.stone, 7, undefined, fa(7.55));
    },
  };

  const fAmstelstraat: Front = {
    tag: 'w01-164',
    a: [4.29, 14.81],
    b: [24.01, 9.05],
    n: norm2(0.2804, 0.9599),
    ownEdge: true,
    segs: [
      // Amstelstraat 45 (182758, s=0..5.90, step=14.25..15.26, yt=16.02): brown brick
      {
        s: [0, 5.90],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 2.95, w: 3.90, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(0.19, 5.90, 3, [R1, R2, R3, R4], 14.20, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
      // Amstelstraat 47 (182754, s=5.90..11.79, step=14.25..14.43, yt=15.51): warm red brick
      {
        s: [5.90, 11.79],
        bands: [[3.25, C.stone], [99, C.red]],
        wins: [
          {s: 8.84, w: 3.90, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(5.90, 11.79, 3, [R1, R2, R3, R4], 14.15, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
      // Amstelstraat 49 (182682, s=11.79..17.81, step=9.02, yt=13.28): dark charcoal + bell gable
      {
        s: [11.79, 17.81],
        bands: [[3.25, C.stone], [99, C.charcoal]],
        wins: [
          {s: 14.80, w: 4.10, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(11.79, 17.81, 3, [R1], 8.95, {margin: 0.50, winW: 0.95, sashCols: 2}),
        ],
      },
      // Amstel 198M/200 corner (182502, s=17.81..20.54, yt=7.64): cream stucco
      {
        s: [17.81, 20.54],
        bands: [[3.25, C.charcoal], [99, C.stone]],
        wins: [
          {s: 19.25, w: 1.80, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(18.35, 20.33, 1, [R1], 7.50, {margin: 0.35, winW: 0.85, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fst = frontOutFn(src, fAmstelstraat);
      drawGableTrimAt(tools, F, 2.95, 14.30, 4.10, 15.90, C.stone, false, fst(2.95));
      drawGableTrimAt(tools, F, 8.84, 14.30, 4.10, 15.40, C.stone, false, fst(8.84));
      drawGableTrimAt(tools, F, 14.80, 9.05, 4.40, 13.15, C.stone, true, fst(14.80));
    },
  };

  const fCornerEast: Front = {
    tag: 'w03-72',
    a: [24.63, 7.94],
    b: [22.83, 2.36],
    n: norm2(0.9517, -0.307),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.86],
        bands: [[3.25, C.charcoal], [99, C.stone]],
        wins: [
          {s: 2.93, w: 4.10, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(0, 5.86, 3, [R1], 7.95, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.red);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fAmstel, fAmstelstraat, fCornerEast],
    wall: C.red,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
