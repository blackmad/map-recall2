import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './verversstraat-36-38-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawCanopyAt,
  drawCorniceAt,
  drawJulietRailAt,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  RG,
  RIBBON,
  safeBayRow,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './af08-south-kit';

/**
 * Verversstraat 36-38 (2 panden, 1757):
 * Pale stuccoed cafe shopfront corner along Verversstraat with dark awning & ribbon glazing,
 * paired with a brown-brick north alley wall featuring tall dark-framed atelier bays.
 */
export function buildVerversstraat3638(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // SE Verversstraat front (w01-125, 8.88 m)
  const fVervers: Front = {
    tag: 'w01-125',
    a: [1.04, 8.45],
    b: [6.09, 1.14],
    n: norm2(0.8227, 0.5684),
    ownEdge: true,
    segs: [
      {
        s: [0, 8.88],
        bands: [[99, C.stone]],
        wins: [
          {s: 2.20, w: 3.10, y: [0.20, 2.85], o: SHOP(3)},
          {s: 6.40, w: 3.40, y: [0.20, 2.85], o: SHOP(3)},
          {s: 2.30, w: 3.20, y: [3.95, 5.95], o: RIBBON(3, 1)},
          {s: 6.40, w: 3.20, y: [3.95, 5.95], o: RIBBON(3, 1)},
          {s: 2.30, w: 3.20, y: [6.85, 8.85], o: RIBBON(3, 1)},
          {s: 6.40, w: 3.20, y: [6.85, 8.85], o: RIBBON(3, 1)},
        ],
      },
    ],
    extra: (tools, F) => {
      drawCanopyAt(tools, F, 4.44, 3.05, 8.40, 1.05, C.charcoal, C.stone, 0);
      drawCorniceAt(tools, F, 0.10, 8.75, 9.35, 9.75, C.stone, 0);
    },
  };

  // NE north alley wall (w02-31, 7.89 m)
  const fNorth: Front = {
    tag: 'w02-31',
    a: [6.09, 1.14],
    b: [-0.69, -2.89],
    n: norm2(0.5111, -0.8595),
    ownEdge: true,
    segs: [
      {
        s: [0, 7.89],
        bands: [[99, C.brick]],
        wins: [
          {s: 1.30, w: 1.05, y: [0.20, 2.80], o: DOOR(C.dark)},
          {s: 3.60, w: 2.15, y: [0.20, 2.95], o: SHOP(2)},
          {s: 6.30, w: 2.15, y: [0.20, 2.95], o: SHOP(2)},
          ...safeBayRow(0.3, 7.6, 3, [R1, R2], 9.80, {margin: 0.45, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      drawJulietRailAt(tools, F, 3.60, 4.00, 1.20, C.charcoal, 0);
      drawCorniceAt(tools, F, 0.15, 7.75, 9.55, 9.95, C.stone, 0);
    },
  };

  // SW Staalstraat corner return (7.40 m)
  const fSouth: Front = {
    tag: 'w03-211',
    a: [-5.32, 4.66],
    b: [1.04, 8.45],
    n: norm2(-0.5112, 0.8595),
    ownEdge: true,
    segs: [
      {
        s: [0, 7.40],
        bands: [[99, C.stone]],
        wins: safeBayRow(0.4, 7.1, 3, [RG, R1, R2], 9.80, {margin: 0.45, winW: 0.95, sashCols: 2}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fVervers, fNorth, fSouth],
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
