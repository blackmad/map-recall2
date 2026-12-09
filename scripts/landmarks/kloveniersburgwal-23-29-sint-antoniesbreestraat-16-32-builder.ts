import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './kloveniersburgwal-23-29-sint-antoniesbreestraat-16-32-footprints.json';
import {
  bayRow,
  C,
  defaultZuiderkerkZone,
  DOOR,
  drawCorniceAt,
  drawJulietRailAt,
  frontOutFn,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './af08-north-kit';

/**
 * Kloveniersburgwal 23-29 & Sint Antoniesbreestraat 16-32 (5 pands):
 * - Curved 1980s brown-brick urban-renewal complex bridging Kloveniersburgwal (`w02-300`),
 *   Sint Antoniesbreestraat (`w04-86`), and a central pale-tan stone/brick courtyard (`w07-107`)
 *   with grand glazed studio bays, circular oculus windows, and Juliet balcony railings.
 */
export function buildKloveniersburgwal2329SintAntoniesbreestraat1632(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // West Kloveniersburgwal curved brick front (`w02-300`)
  const fKlov: Front = {
    tag: 'w02-300',
    a: [-60.50, -13.88],
    b: [-44.90, -41.85],
    n: norm2(-0.8734, -0.4870),
    ownEdge: true,
    segs: [{
      s: [0.15, 31.90],
      bands: [[3.65, C.plinth], [99, C.brick]],
      wins: [
        ...bayRow(0.75, 31.30, 6, [[0.20, 3.05]], {margin: 0.65, winW: 2.35, back: C.dark}),
        ...bayRow(0.75, 31.30, 8, [R1, R2, R3], {margin: 0.55, winW: 2.15, sashCols: 3}),
      ],
    }],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fKlov);
      drawCorniceAt(tools, F, 0.30, 31.70, 12.15, 12.75, C.stone, 8, undefined, fl(16.0));
    },
  };

  // East Sint Antoniesbreestraat curved brick front (`w04-86`)
  const fEast: Front = {
    tag: 'w04-86',
    a: [0.77, -47.75],
    b: [5.90, 19.66],
    n: norm2(0.9971, -0.0758),
    ownEdge: true,
    segs: [
      {
        s: [0.15, 19.00],
        bands: [[1.10, C.plinth], [99, C.red]],
        wins: [
          {s: 4.80, w: 3.60, y: [1.10, 4.95], o: SHOP(3, C.dark)},
          {s: 12.80, w: 4.10, y: [1.10, 4.95], o: SHOP(4, C.dark)},
          ...bayRow(0.75, 18.50, 5, [[5.90, 8.85], [9.60, 11.95]], {margin: 0.55, winW: 1.65}),
        ],
      },
      {
        s: [30.36, 67.50],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: [
          {s: 34.50, w: 3.60, y: [0.25, 3.45], o: SHOP(3, C.dark)},
          {s: 46.50, w: 3.60, y: [0.25, 3.45], o: SHOP(3, C.dark)},
          {s: 58.00, w: 3.60, y: [0.25, 3.45], o: SHOP(3, C.dark)},
          ...bayRow(31.00, 66.80, 9, [R1, R2, R3], {margin: 0.65, winW: 1.85}),
        ],
      },
    ],
  };

  // South courtyard / Sint Antoniesbreestraat return (`w01-30` / `w05-204`)
  const fSouth: Front = {
    tag: 'w01-30',
    a: [5.61, 19.68],
    b: [-62.43, -10.10],
    n: norm2(-0.4010, 0.9161),
    ownEdge: true,
    segs: [
      {
        s: [0.15, 13.70],
        bands: [[3.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 4.50, w: 3.20, y: [0.20, 2.95], o: SHOP(3, C.dark)},
          {s: 10.50, w: 1.85, y: [0.20, 2.95], o: DOOR(C.dark)},
          ...bayRow(0.65, 13.30, 4, [R1, R2], {margin: 0.50, winW: 1.45}),
        ],
      },
      {
        s: [51.80, 74.10],
        bands: [[3.65, C.plinth], [99, C.brick]],
        wins: bayRow(52.40, 73.60, 6, [R1, R2, R3], {margin: 0.55, winW: 1.85}),
      },
    ],
  };

  // Inner light-stone courtyard facade with Juliet rails (`w07-107`)
  const fCourt: Front = {
    tag: 'w07-107',
    a: [-14.14, -24.46],
    b: [-11.19, -52.00],
    n: norm2(-0.9943, -0.1064),
    ownEdge: true,
    segs: [{
      s: [2.65, 27.60],
      bands: [[1.10, C.plinth], [99, C.stone]],
      wins: [
        {s: 14.50, w: 4.20, y: [0.20, 4.45], o: SHOP(3, C.dark)},
        {s: 9.20, w: 1.10, y: [1.45, 2.65], o: SASH(1)},
        {s: 19.80, w: 1.10, y: [1.45, 2.65], o: SASH(1)},
        ...bayRow(3.50, 26.80, 6, [[5.30, 8.20], [9.10, 10.60]], {margin: 0.65, winW: 1.45}),
      ],
    }],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fCourt);
      for (const sx of [9.50, 14.50, 19.50]) drawJulietRailAt(tools, F, sx, 5.30, 1.35, C.charcoal, fl(sx));
    },
  };

  // North brick wing (`w03-276`)
  const fNorth: Front = {
    tag: 'w03-276',
    a: [-56.46, -21.63],
    b: [-14.46, 0.27],
    n: norm2(0.4623, -0.8867),
    ownEdge: true,
    segs: [{
      s: [4.30, 22.95],
      bands: [[3.55, C.stone], [99, C.brick]],
      wins: [
        {s: 8.50, w: 3.10, y: [0.20, 3.05], o: SHOP(2, C.dark)},
        {s: 14.80, w: 1.65, y: [0.20, 3.05], o: DOOR(C.walnut)},
        ...bayRow(4.80, 13.70, 3, [R1, R2, R3], {margin: 0.55, winW: 1.35}),
        ...bayRow(19.80, 22.50, 1, [R1, R2, R3], {margin: 0.45, winW: 1.25}),
      ],
    }],
  };

  const {isPlain, zoneForWall} = defaultZuiderkerkZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fKlov, fEast, fSouth, fCourt, fNorth]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
