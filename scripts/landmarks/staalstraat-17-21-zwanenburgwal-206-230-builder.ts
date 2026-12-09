import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './staalstraat-17-21-zwanenburgwal-206-230-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawBalconyAt,
  drawCanopyAt,
  drawCorniceAt,
  drawJulietRailAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  RG,
  RIBBON,
  safeBayRow,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './af08-south-kit';

/**
 * Staalstraat 17-21 & Zwanenburgwal 206-230 (6 panden):
 * Staalstraat 17-21 brown-brick townhouses with projecting first-floor stone balconies and
 * dark restaurant awning, curving into Zwanenburgwal 206's 1972 brown-brick-over-concrete
 * studio facade and Verversstraat 157's dark panel stoop entrance.
 */
export function buildStaalstraat1721Zwanenburgwal206230(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // S Staalstraat 17-21 (w01-187, 22.82 m)
  const fStaal: Front = {
    tag: 'w01-187',
    a: [-22.60, 17.76],
    b: [0.07, 20.37],
    n: norm2(-0.1147, 0.9934),
    ownEdge: true,
    segs: [
      {
        s: [0, 7.45],
        bands: [[3.25, C.brick], [99, C.brick]],
        wins: [
          {s: 1.45, w: 0.95, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 4.45, w: 2.85, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(0.3, 7.2, 3, [R1, R2, R3], 12.60, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [7.45, 12.45],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 9.95, w: 3.10, y: [0.20, 2.85], o: SHOP(3)},
          ...safeBayRow(7.55, 12.35, 2, [R1, R2], 11.75, {margin: 0.45, winW: 1.00, sashCols: 2}),
        ],
      },
      {
        s: [12.45, 22.82],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 14.00, w: 1.00, y: [0.20, 2.85], o: DOOR(C.frame)},
          {s: 18.20, w: 4.50, y: [0.25, 2.85], o: SHOP(4)},
          ...safeBayRow(12.60, 22.60, 4, [R1, R2, R3, R4], 15.65, {margin: 0.55, winW: 1.10, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fs = frontOutFn(src, fStaal);
      drawBalconyAt(tools, F, 4.40, 3.85, 3.60, 0.85, C.stone, C.charcoal, fs(4.40));
      drawBalconyAt(tools, F, 10.00, 3.85, 3.10, 0.85, C.stone, C.charcoal, fs(10.00));
      drawCanopyAt(tools, F, 18.20, 3.15, 6.40, 1.15, C.charcoal, C.stone, fs(18.20));
      drawBalconyAt(tools, F, 18.20, 3.95, 4.80, 0.90, C.stone, C.charcoal, fs(18.20));
      drawCorniceAt(tools, F, 0.15, 7.35, 12.35, 12.75, C.stone, 0, undefined, fs(3.7));
      drawCorniceAt(tools, F, 12.55, 22.70, 15.35, 15.80, C.stone, 0, undefined, fs(17.6));
    },
  };

  // SE Zwanenburgwal 206-230 curved facade (w02-124, 24.87 m)
  const fZwan: Front = {
    tag: 'w02-124',
    a: [1.49, 19.71],
    b: [15.55, -0.80],
    n: norm2(0.8248, 0.5655),
    ownEdge: true,
    segs: [
      {
        s: [0, 24.87],
        bands: [[3.45, C.plinth], [99, C.brick]],
        wins: [
          ...safeBayRow(3.5, 24.5, 7, [[0.85, 2.95]], 3.45, {margin: 0.55, winW: 1.75, sashO: RIBBON(2, 1)}),
          ...safeBayRow(3.5, 24.5, 7, [R1, R2, R3], 13.55, {margin: 0.55, winW: 1.75, sashO: RIBBON(2, 1)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fz = frontOutFn(src, fZwan);
      drawCorniceAt(tools, F, 3.8, 24.6, 13.25, 13.65, C.plinth, 0, undefined, fz(14.0));
    },
  };

  // NW Verversstraat 157 & curved wing (w05-305, 26.17 m)
  const fVerversWest: Front = {
    tag: 'w05-305',
    a: [-8.85, -5.76],
    b: [-24.34, 15.33],
    n: norm2(-0.8061, -0.5918),
    ownEdge: true,
    segs: [
      {
        s: [0, 6.05],
        bands: [[0.55, C.plinth], [99, C.brick]],
        wins: safeBayRow(0.3, 5.8, 2, [RG, R1, R2], 11.40, {margin: 0.40, winW: 0.90, sashCols: 2}),
      },
      {
        s: [6.61, 11.40],
        bands: [[99, C.stone]],
        wins: [{s: 9.0, w: 3.10, y: [0.35, 3.05], o: SHOP(3)}],
      },
      {
        s: [13.78, 26.17],
        bands: [[0.90, C.plinth], [99, C.brick]],
        wins: [
          {s: 15.6, w: 1.15, y: [0.75, 3.25], o: DOOR(C.dark)},
          ...safeBayRow(17.4, 25.2, 3, [RG, R1, R2], 12.60, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fv = frontOutFn(src, fVerversWest);
      drawStoopAt(tools, F, 15.6, 1.65, 0.65, 1.15, true, fv(15.6));
      drawCorniceAt(tools, F, 13.9, 25.0, 12.40, 12.80, C.stone, 0, undefined, fv(19.5));
    },
  };

  // N Zwanenburgwal 206 north flank (w03-304 + w04-33)
  const fNorth: Front = {
    tag: 'w04-33',
    a: [15.55, -0.80],
    b: [6.05, -7.09],
    n: norm2(0.5520, -0.8338),
    ownEdge: true,
    segs: [
      {
        s: [0, 11.40],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 4.5, w: 1.90, y: [0.20, 2.80], o: DOOR(C.stone)},
          ...safeBayRow(0.5, 11.0, 3, [R1, R2, R3, R4], 17.50, {margin: 0.55, winW: 1.10, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fn = frontOutFn(src, fNorth);
      drawJulietRailAt(tools, F, 5.7, 4.10, 1.25, C.frame, fn(5.7));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fStaal, fZwan, fVerversWest, fNorth],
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
