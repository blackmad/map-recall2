import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './staalstraat-22-32-zwanenburgwal-232-266-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawBalconyAt,
  drawCanopyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawShopfrontBaseAt,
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
} from './af08-south-kit';

/**
 * Staalstraat 22-32 & Zwanenburgwal 232-266 (10 panden):
 * Staalstraat variegated brown/red/charcoal brick canal houses over dark & white
 * shopfront bases, plus Zwanenburgwal curved 4-storey brown-brick front with
 * projecting first-floor balconies and dark PERO/FRENZI shop canopies.
 */
export function buildStaalstraat2232Zwanenburgwal232266(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // N Staalstraat 22-32 front (w02-6 / w03-7, 48.12 m)
  const fStaal: Front = {
    tag: 'w02-6',
    a: [35.16, 0.32],
    b: [-12.69, -4.68],
    n: norm2(0.1041, -0.9946),
    ownEdge: true,
    segs: [
      {
        s: [0, 8.37],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 2.00, w: 2.40, y: [0.15, 2.95], o: SHOP(2)},
          {s: 6.10, w: 2.40, y: [0.15, 2.95], o: SHOP(2)},
          ...safeBayRow(0.4, 8.0, 3, [R1, R2, R3], 12.60, {margin: 0.45, winW: 1.00, sashCols: 2}),
        ],
      },
      {
        s: [8.37, 15.45],
        bands: [[3.20, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 11.10, w: 2.40, y: [0.15, 2.85], o: SHOP(2)},
          {s: 14.10, w: 1.05, y: [0.15, 2.85], o: DOOR(C.dark)},
          ...safeBayRow(8.7, 15.1, 3, [R1, R2], 10.10, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
      {
        s: [15.45, 21.13],
        bands: [[0.85, C.plinth], [99, C.red]],
        wins: [
          {s: 16.55, w: 1.05, y: [0.80, 3.05], o: DOOR(C.dark)},
          ...safeBayRow(17.7, 20.8, 2, [RG, R1, R2], 9.85, {margin: 0.35, winW: 0.85, sashCols: 2}),
        ],
      },
      {
        s: [21.13, 26.85],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 23.40, w: 2.20, y: [0.15, 2.85], o: SHOP(2)},
          {s: 25.70, w: 1.00, y: [0.15, 2.85], o: DOOR(C.dark)},
          ...safeBayRow(21.4, 26.5, 2, [R1, R2, R3], 13.30, {margin: 0.45, winW: 1.00, sashCols: 2}),
        ],
      },
      {
        s: [26.85, 32.67],
        bands: [[3.25, C.stone], [99, C.charcoal]],
        wins: [
          {s: 29.10, w: 2.20, y: [0.15, 2.85], o: SHOP(2)},
          {s: 31.50, w: 1.00, y: [0.15, 2.85], o: DOOR(C.dark)},
          ...safeBayRow(27.1, 32.3, 2, [R1, R2, R3], 12.60, {margin: 0.45, winW: 1.00, sashCols: 2}),
        ],
      },
      {
        s: [32.77, 37.97],
        bands: [[0.85, C.plinth], [99, C.red]],
        wins: [
          {s: 33.90, w: 1.05, y: [0.80, 3.05], o: DOOR(C.dark)},
          ...safeBayRow(35.0, 37.7, 2, [RG, R1, R2], 11.45, {margin: 0.35, winW: 0.85, sashCols: 2}),
        ],
      },
      {
        s: [38.32, 48.12],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 41.00, w: 2.40, y: [0.15, 2.95], o: SHOP(2)},
          {s: 45.20, w: 2.40, y: [0.15, 2.95], o: SHOP(2)},
          ...safeBayRow(38.7, 47.7, 4, [R1, R2], 10.45, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fs = frontOutFn(src, fStaal);
      drawShopfrontBaseAt(tools, F, 0.15, 8.20, 3.45, C.stone, fs(4.2));
      drawCorniceAt(tools, F, 0.15, 8.20, 12.20, 12.65, C.stone, 0, undefined, fs(4.2));
      drawCorniceAt(tools, F, 8.50, 15.30, 10.00, 10.40, C.stone, 0, undefined, fs(11.9));
      drawStoopAt(tools, F, 16.55, 1.55, 0.65, 1.05, true, fs(16.55));
      drawStepGableAt(tools, F, 18.30, 9.70, 5.40, 12.50, C.red, 3, fs(18.30));
      drawShopfrontBaseAt(tools, F, 21.25, 26.70, 3.25, C.stone, fs(24.0));
      drawCorniceAt(tools, F, 21.25, 26.70, 13.00, 13.45, C.stone, 0, undefined, fs(24.0));
      drawShopfrontBaseAt(tools, F, 27.00, 32.50, 3.25, C.stone, fs(29.8));
      drawCorniceAt(tools, F, 27.00, 32.50, 12.30, 12.75, C.stone, 0, undefined, fs(29.8));
      drawStoopAt(tools, F, 33.90, 1.55, 0.65, 1.05, true, fs(33.90));
      drawCorniceAt(tools, F, 32.90, 37.80, 11.20, 11.60, C.stone, 0, undefined, fs(35.4));
      drawGableTrimAt(tools, F, 35.40, 11.60, 4.70, 14.00, C.stone, false, fs(35.40));
      drawCanopyAt(tools, F, 43.50, 3.25, 6.00, 1.05, C.charcoal, C.stone, fs(43.5));
      drawCorniceAt(tools, F, 38.50, 47.90, 10.30, 10.70, C.stone, 0, undefined, fs(43.2));
    },
  };

  // E Zwanenburgwal 232-266 curved canal block (w01-124 / w06-125, 32.86 m)
  const fZwan: Front = {
    tag: 'w01-124',
    a: [17.20, 29.62],
    b: [35.69, 2.45],
    n: norm2(0.8269, 0.5624),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.74],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 2.10, w: 2.15, y: [0.15, 2.85], o: SHOP(2)},
          {s: 4.65, w: 1.00, y: [0.15, 2.85], o: DOOR(C.dark)},
          ...safeBayRow(0.4, 5.4, 2, [R1, R2], 11.30, {margin: 0.40, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [5.74, 11.50],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 8.10, w: 2.40, y: [0.15, 2.95], o: SHOP(2)},
          {s: 10.40, w: 1.00, y: [0.15, 2.95], o: DOOR(C.dark)},
          ...safeBayRow(6.0, 11.2, 2, [R1, R2, R3, R4], 16.50, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [11.50, 17.55],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 13.80, w: 2.40, y: [0.15, 2.95], o: SHOP(2)},
          {s: 16.40, w: 1.00, y: [0.15, 2.95], o: DOOR(C.dark)},
          ...safeBayRow(11.8, 17.2, 2, [R1, R2, R3], 14.50, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [17.55, 32.86],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 20.50, w: 2.50, y: [0.15, 2.95], o: SHOP(2)},
          {s: 25.00, w: 2.50, y: [0.15, 2.95], o: SHOP(2)},
          {s: 29.50, w: 2.50, y: [0.15, 2.95], o: SHOP(2)},
          ...safeBayRow(18.0, 32.4, 6, [R1, R2, R3], 15.40, {margin: 0.45, winW: 1.00, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fz = frontOutFn(src, fZwan);
      drawShopfrontBaseAt(tools, F, 0.15, 5.60, 3.25, C.stone, fz(2.85));
      drawBalconyAt(tools, F, 2.85, 3.70, 3.20, 0.80, C.stone, C.charcoal, fz(2.85));
      drawCorniceAt(tools, F, 0.15, 5.60, 11.10, 11.50, C.stone, 0, undefined, fz(2.85));
      drawCanopyAt(tools, F, 8.65, 3.25, 4.90, 1.05, C.charcoal, C.stone, fz(8.6));
      drawBalconyAt(tools, F, 8.60, 3.70, 3.60, 0.80, C.stone, C.charcoal, fz(8.60));
      drawCorniceAt(tools, F, 5.90, 11.35, 16.20, 16.70, C.stone, 0, undefined, fz(8.60));
      drawBalconyAt(tools, F, 14.50, 3.70, 3.60, 0.80, C.stone, C.charcoal, fz(14.50));
      drawCorniceAt(tools, F, 11.65, 17.40, 14.30, 14.75, C.stone, 0, undefined, fz(14.50));
      drawCanopyAt(tools, F, 25.10, 3.25, 12.20, 1.15, C.charcoal, C.stone, fz(25.1));
      drawBalconyAt(tools, F, 22.80, 3.70, 4.40, 0.80, C.stone, C.charcoal, fz(22.80));
      drawBalconyAt(tools, F, 28.80, 3.70, 4.40, 0.80, C.stone, C.charcoal, fz(28.80));
      drawCorniceAt(tools, F, 17.75, 32.55, 15.10, 15.60, C.stone, 0, undefined, fz(25.1));
    },
  };

  // SW Zwanenburgwal 260-266 return front (w04-219, 18.68 m)
  const fSouth: Front = {
    tag: 'w04-219',
    a: [2.61, 17.88],
    b: [17.16, 29.59],
    n: norm2(-0.6271, 0.7789),
    ownEdge: true,
    segs: [
      {
        s: [0, 18.68],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 4.50, w: 2.30, y: [0.15, 2.85], o: SHOP(2)},
          {s: 9.50, w: 2.30, y: [0.15, 2.85], o: SHOP(2)},
          {s: 14.50, w: 2.30, y: [0.15, 2.85], o: SHOP(2)},
          ...safeBayRow(0.5, 18.2, 6, [R1, R2], 10.10, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fso = frontOutFn(src, fSouth);
      drawShopfrontBaseAt(tools, F, 0.25, 18.40, 3.25, C.stone, fso(9.3));
      drawCanopyAt(tools, F, 9.60, 3.15, 6.80, 1.05, C.charcoal, C.stone, fso(9.6));
      drawBalconyAt(tools, F, 5.50, 3.65, 3.60, 0.80, C.stone, C.charcoal, fso(5.50));
      drawBalconyAt(tools, F, 13.50, 3.65, 3.60, 0.80, C.stone, C.charcoal, fso(13.50));
      drawCorniceAt(tools, F, 0.25, 18.40, 9.90, 10.35, C.stone, 0, undefined, fso(9.3));
    },
  };

  // SW Groenburgwal/courtyard flanks along Cluster brg=215 (p1 & p8)
  const fSouthWing: Front = {
    tag: 'w05-39',
    a: [-15.12, -0.90],
    b: [20.71, 24.47],
    n: norm2(-0.5778, 0.8162),
    ownEdge: true,
    segs: [
      {
        s: [0, 13.69],
        bands: [[3.20, C.charcoal], [99, C.brick]],
        wins: [
          {s: 3.80, w: 2.20, y: [0.15, 2.85], o: SHOP(2)},
          {s: 9.50, w: 2.20, y: [0.15, 2.85], o: SHOP(2)},
          ...safeBayRow(0.6, 13.1, 4, [R1, R2], 10.20, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [27.33, 43.90],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 31.50, w: 2.20, y: [0.15, 2.85], o: SHOP(2)},
          {s: 38.50, w: 2.20, y: [0.15, 2.85], o: SHOP(2)},
          ...safeBayRow(27.8, 43.4, 5, [R1, R2, R3], 15.80, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fsw = frontOutFn(src, fSouthWing);
      drawCanopyAt(tools, F, 4.50, 3.15, 6.00, 1.05, C.charcoal, C.stone, fsw(4.5));
      drawCorniceAt(tools, F, 0.25, 13.40, 10.10, 10.50, C.stone, 0, undefined, fsw(6.8));
      drawCorniceAt(tools, F, 27.60, 43.60, 15.50, 15.95, C.stone, 0, undefined, fsw(35.6));
    },
  };

  // W Groenburgwal return flank (w09-299, 4.55 m)
  const fGroenAlley: Front = {
    tag: 'w09-299',
    a: [-12.76, -5.11],
    b: [-14.96, -1.13],
    n: norm2(-0.8757, -0.4829),
    ownEdge: true,
    segs: [
      {
        s: [0, 4.55],
        bands: [[3.20, C.charcoal], [99, C.brick]],
        wins: [
          {s: 2.25, w: 1.80, y: [0.15, 2.85], o: SHOP(2)},
          ...safeBayRow(0.4, 4.1, 2, [R1, R2], 10.20, {margin: 0.35, winW: 0.85, sashCols: 2}),
        ],
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fStaal, fZwan, fSouth, fSouthWing, fGroenAlley],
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
