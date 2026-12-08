import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './amstelstraat-8-12-herengracht-603-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawCorniceAt,
  drawDormerAt,
  drawPilastersAt,
  drawPortalAt,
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
} from './ag03-north-kit';

const R4: [number, number] = [13.05, 14.55];
const R5: [number, number] = [15.55, 17.05];
const R6: [number, number] = [18.05, 19.55];

/**
 * Amstelstraat 8-12 & Herengracht 603 (2 pands):
 * Berlage's monumental 1932 Hoofdkantoor Amsterdamsche Bank (dark brown brick,
 * stone ground base, bold vertical window bays and pilasters, twin copper roof dormers)
 * adjoining 3-bay Herengracht 603 with grey stone plinth and white dentil cornice.
 */
export function buildAmstelstraat812Herengracht603(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, false);

  const fHerengracht: Front = {
    tag: 'w02-163',
    a: [-7.48, 39.45],
    b: [16.34, 32.27],
    n: norm2(0.2886, 0.9574),
    segs: [
      {
        s: [0, 24.88],
        bands: [[4.10, C.plinth], [99, C.brick]],
        wins: [
          {s: 4.50, w: 3.40, y: [0.35, 3.35], o: SHOP(3, C.dark)},
          {s: 12.40, w: 3.40, y: [0.35, 3.35], o: SHOP(3, C.dark)},
          {s: 20.50, w: 3.40, y: [0.35, 3.35], o: SHOP(3, C.dark)},
          ...safeBayRow(0.20, 24.63, 10, [R1, R2, R3, R4, R5, R6], 22.05, {margin: 0.70, winW: 1.10, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fh = frontOutFn(src, fHerengracht);
      drawPilastersAt(tools, F, [0.45, 5.45, 10.60, 15.65, 20.55, 24.45], 0.15, 22.00, 0.42, C.plinth, fh(12.4));
      drawCorniceAt(tools, F, 0.15, 24.55, 21.45, 22.10, C.stone, 10, undefined, fh(12.4));
      drawDormerAt(tools, F, 7.80, 22.40, 2.20, 2.10, 1.05, 'copper', C.flatRoof, fh(7.80) - 0.55);
      drawDormerAt(tools, F, 17.60, 22.40, 2.20, 2.10, 1.05, 'copper', C.flatRoof, fh(17.60) - 0.55);
    },
  };

  const fHeren603: Front = {
    tag: 'w06-165',
    a: [16.41, 32.05],
    b: [27.39, 29.12],
    n: norm2(0.2578, 0.9662),
    ownEdge: true,
    segs: [
      {
        s: [0, 11.36],
        bands: [[4.05, C.plinth], [99, C.brick]],
        wins: [
          {s: 6.20, w: 1.65, y: [0.35, 3.35], o: DOOR(C.dark)},
          ...safeBayRow(1.60, 5.00, 1, [RG], 4.05, {margin: 0.45, winW: 1.15, sashCols: 2}),
          ...safeBayRow(7.40, 11.15, 1, [RG], 4.05, {margin: 0.45, winW: 1.15, sashCols: 2}),
          ...safeBayRow(1.60, 11.15, 3, [R1, R2, R3, R4], 15.95, {margin: 0.70, winW: 1.15, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const f6 = frontOutFn(src, fHeren603);
      drawPortalAt(tools, F, 6.20, 0.25, 3.45, 1.85, C.stone, f6(6.20));
      drawCorniceAt(tools, F, 0.30, 11.10, 15.40, 16.05, C.stone, 5, undefined, f6(6.20));
    },
  };

  const fAmstelstraat: Front = {
    tag: 'w01-4',
    a: [15.18, -37.62],
    b: [-21.52, -39.98],
    n: norm2(0.0642, -0.9979),
    segs: [
      {
        s: [0, 36.78],
        bands: [[4.10, C.plinth], [99, C.brick]],
        wins: [
          {s: 18.40, w: 4.80, y: [0.25, 3.45], o: SHOP(4, C.dark)},
          {s: 6.50, w: 4.50, y: [0.35, 3.35], o: SHOP(4, C.dark)},
          {s: 30.30, w: 4.50, y: [0.35, 3.35], o: SHOP(4, C.dark)},
          ...safeBayRow(0.25, 36.65, 14, [R1, R2, R3], 13.85, {margin: 0.85, winW: 1.15, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fa = frontOutFn(src, fAmstelstraat);
      drawPortalAt(tools, F, 18.40, 0.15, 3.75, 5.10, C.stone, fa(18.40));
      drawPilastersAt(tools, F, [1.5, 9.2, 15.2, 21.6, 27.6, 35.3], 0.15, 14.35, 0.42, C.plinth, fa(18.40));
      drawCorniceAt(tools, F, 0.25, 36.65, 13.95, 14.60, C.stone, 12, undefined, fa(18.40));
    },
  };

  const fEastWing: Front = {
    tag: 'w03-73',
    a: [11.89, 14.77],
    b: [4.96, -7.98],
    n: norm2(0.9566, -0.2914),
    segs: [
      {
        s: [0, 23.78],
        bands: [[4.10, C.plinth], [99, C.brick]],
        wins: [
          ...safeBayRow(0.25, 23.60, 8, [R1, R2, R3, R4, R5], 18.10, {margin: 0.80, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fe = frontOutFn(src, fEastWing);
      drawPilastersAt(tools, F, [0.45, 7.40, 15.75, 23.35], 0.15, 29.10, 0.40, C.plinth, fe(11.8));
      drawCorniceAt(tools, F, 0.20, 23.55, 28.60, 29.20, C.stone, 8, undefined, fe(11.8));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fHerengracht, fHeren603, fAmstelstraat, fEastWing],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 22.2,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
  // Seal vertical corner seams on the recessed SE court wings in upstream 3DBAG LoD2.2 (face within 3 cm of seam)
  b.box(12.72, 0, 18.34, 0.05, 30.80, 0.05, C.brick);
  b.box(12.44, 0, 17.39, 0.05, 30.40, 0.05, C.brick);
}
