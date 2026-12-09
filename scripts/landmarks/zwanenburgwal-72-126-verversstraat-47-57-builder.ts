import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './zwanenburgwal-72-126-verversstraat-47-57-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawArchPortalAt,
  drawBalconyAt,
  drawCorniceAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  R5,
  RG,
  RIBBON,
  safeBayRow,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './af08-south-kit';

/**
 * Zwanenburgwal 72-126 & Verversstraat 47-57 (7 panden):
 * White-stuccoed rounded Zwanenburgwal 118-126 apartment block with stacked balconies,
 * adjacent brown-brick canal house with stone stoop, and Zwanenburgwal 72 studio plinth
 * with red arched workshop doors under ochre stucco.
 */
export function buildZwanenburgwal72126Verversstraat4757(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // SE Zwanenburgwal 72-126 quay (w01-125, 45.53 m)
  const fZwan: Front = {
    tag: 'w01-125',
    a: [8.62, 11.45],
    b: [34.48, -26.02],
    n: norm2(0.8230, 0.5681),
    ownEdge: true,
    segs: [
      {
        s: [0, 12.29],
        bands: [[3.25, C.plinth], [99, C.stone]],
        wins: [
          {s: 3.1, w: 1.50, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 8.8, w: 3.20, y: [0.35, 2.85], o: SHOP(3)},
          ...safeBayRow(0.4, 12.0, 4, [R1, R2, R3, R4, R5], 21.10, {margin: 0.45, winW: 1.35, sashO: RIBBON(2, 1)}),
        ],
      },
      {
        s: [12.29, 22.80],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 14.5, w: 1.05, y: [0.75, 3.15], o: DOOR(C.dark)},
          ...safeBayRow(16.2, 22.4, 2, [RG, R1, R2], 12.60, {margin: 0.40, winW: 1.00, sashCols: 2}),
        ],
      },
      {
        s: [22.80, 37.08],
        bands: [[3.55, C.plinth], [99, C.tile]],
        wins: [
          {s: 25.5, w: 2.35, y: [0.20, 2.95], o: DOOR(C.red)},
          {s: 30.8, w: 2.35, y: [0.20, 2.95], o: DOOR(C.red)},
          {s: 35.0, w: 1.35, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...safeBayRow(23.1, 36.8, 5, [R1, R2, R3], 12.60, {margin: 0.45, winW: 1.15, sashCols: 2}),
        ],
      },
      {
        s: [37.27, 45.53],
        bands: [[0.75, C.plinth], [99, C.stone]],
        wins: [
          {s: 41.2, w: 2.35, y: [0.20, 2.95], o: DOOR(C.red)},
          ...safeBayRow(37.5, 45.3, 3, [R1, R2, R3], 12.80, {margin: 0.45, winW: 1.10, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fz = frontOutFn(src, fZwan);
      for (const y of [6.90, 9.85, 12.80]) {
        drawBalconyAt(tools, F, 6.20, y, 3.60, 0.90, C.stone, C.charcoal, fz(6.20));
      }
      drawStoopAt(tools, F, 14.5, 1.65, 0.70, 1.15, true, fz(14.5));
      drawArchPortalAt(tools, F, 25.5, 0.10, 3.25, 2.80, C.plinth, fz(25.5));
      drawArchPortalAt(tools, F, 30.8, 0.10, 3.25, 2.80, C.plinth, fz(30.8));
      drawCorniceAt(tools, F, 23.0, 36.9, 12.40, 12.85, C.stone, 0, undefined, fz(30.0));
    },
  };

  // NW Verversstraat 47-57 front (w02-306, 45.70 m)
  const fVervers: Front = {
    tag: 'w02-306',
    a: [15.69, -38.94],
    b: [-10.76, -1.67],
    n: norm2(-0.8155, -0.5788),
    ownEdge: true,
    segs: [
      {
        s: [0, 17.47],
        bands: [[99, C.stone]],
        wins: [
          {s: 4.5, w: 2.20, y: [0.20, 2.75], o: SHOP(2)},
          {s: 11.2, w: 2.20, y: [0.20, 2.75], o: SHOP(2)},
          ...safeBayRow(0.4, 17.2, 5, [R1], 6.50, {margin: 0.45, winW: 1.15, sashCols: 2}),
        ],
      },
      {
        s: [17.47, 28.48],
        bands: [[0.75, C.plinth], [99, C.brick]],
        wins: [
          {s: 20.5, w: 1.10, y: [0.20, 2.80], o: DOOR(C.dark)},
          {s: 25.2, w: 2.15, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(17.7, 28.2, 4, [R1, R2, R3, R4], 16.90, {margin: 0.45, winW: 1.05, sashCols: 2}),
        ],
      },
      {
        s: [28.48, 45.70],
        bands: [[0.75, C.plinth], [99, C.stone]],
        wins: [
          {s: 31.0, w: 1.05, y: [0.20, 2.80], o: DOOR(C.dark)},
          {s: 37.5, w: 2.60, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(28.7, 45.4, 5, [R1, R2], 9.30, {margin: 0.50, winW: 1.25, sashO: RIBBON(2, 1)}),
        ],
      },
    ],
  };

  // NE north alley wall (w03-34, 22.57 m)
  const fNorth: Front = {
    tag: 'w03-34',
    a: [24.91, -12.16],
    b: [5.87, -24.28],
    n: norm2(0.5370, -0.8436),
    ownEdge: true,
    segs: [
      {
        s: [0, 9.40],
        bands: [[3.55, C.plinth], [99, C.tile]],
        wins: [
          {s: 2.5, w: 2.35, y: [0.20, 2.95], o: DOOR(C.red)},
          {s: 7.0, w: 2.35, y: [0.20, 2.95], o: DOOR(C.red)},
          ...safeBayRow(0.5, 9.1, 3, [R1, R2], 10.50, {margin: 0.45, winW: 1.10, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fn = frontOutFn(src, fNorth);
      drawArchPortalAt(tools, F, 2.5, 0.10, 3.25, 2.80, C.plinth, fn(2.5));
      drawArchPortalAt(tools, F, 7.0, 0.10, 3.25, 2.80, C.plinth, fn(7.0));
    },
  };

  // SW south side wing (p0, 14.42 m)
  const fSouthWing: Front = {
    tag: 'w04-214',
    a: [-10.83, -1.72],
    b: [1.10, 6.38],
    n: norm2(-0.5617, 0.8273),
    ownEdge: true,
    segs: [
      {
        s: [0, 14.42],
        bands: [[3.25, C.plinth], [99, C.stone]],
        wins: safeBayRow(0.5, 13.9, 5, [RG, R1, R2], 9.20, {margin: 0.45, winW: 1.10, sashCols: 2}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.stone);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fZwan, fVervers, fNorth, fSouthWing],
    wall: C.stone,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
