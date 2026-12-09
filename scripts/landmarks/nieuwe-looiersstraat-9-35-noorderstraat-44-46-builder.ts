import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './nieuwe-looiersstraat-9-35-noorderstraat-44-46-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawCorniceAt,
  drawPortalAt,
  drawSpeklagenAt,
  frontOutFn,
  norm2,
  orientFronts,
  prepareWeteringShell,
  R1,
  R2,
  R3,
  RG_ST,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah03-sw-kit';

/**
 * Nieuwe Looiersstraat 9-35 & Noorderstraat 44-46 (8 pands):
 * - Nieuwe Looiersstraat 9 (1908): 4-storey brown-brick residential/workshop block
 * - Nieuwe Looiersstraat 19-25A (1670-1967): mixed historic & mid-century workshops/houses
 * - Nieuwe Looiersstraat 29 (1901): curving brown-brick facade with stone horizontal bands & dark garage portals
 * - Nieuwe Looiersstraat 33 & Noorderstraat 44-46 (1767-1969): curving brick corner block with concrete plinth & stone portal.
 */
export function buildNieuweLooiersstraat935Noorderstraat4446(_w: number, _d: number, b: BuildingTools) {
  const src = prepareWeteringShell(source as unknown as MultiPandSrc, true);

  const fLooiers9: Front = {
    tag: 'w05-191',
    a: [-64.89, 2.88],
    b: [-33.02, 8.95],
    n: norm2(-0.1870, 0.9824),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 32.45],
        bands: [[0.90, C.plinth], [99, C.brick]],
        wins: [
          {s: 3.40, w: 2.80, y: [0.15, 2.95], o: SHOP(2, C.dark)},
          {s: 7.40, w: 1.05, y: [0.20, 2.95], o: DOOR(C.dark)},
          {s: 16.00, w: 3.20, y: [0.15, 2.95], o: SHOP(3, C.dark)},
          {s: 23.00, w: 1.05, y: [0.20, 2.95], o: DOOR(C.dark)},
          {s: 28.50, w: 2.80, y: [0.15, 2.95], o: SHOP(2, C.dark)},
          ...bayRow(0.75, 31.70, 8, [R1, R2, R3], {margin: 0.45, winW: 1.15, sashO: SASH(2)}),
        ],
      },
    ],
  };

  const fLooiers19: Front = {
    tag: 'w05-191',
    a: [-33.60, 11.86],
    b: [-9.26, 16.64],
    n: norm2(-0.1926, 0.9813),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 8.24],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 2.10, w: 2.40, y: [0.20, 2.85], o: SHOP(2, C.dark)},
          {s: 5.50, w: 1.00, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...bayRow(0.50, 7.80, 3, [R1, [7.05, 8.85]], {margin: 0.40, winW: 1.05, sashO: SASH(2)}),
        ],
      },
      {
        s: [8.24, 16.47],
        bands: [[0.90, C.plinth], [99, C.red]],
        wins: [
          {s: 11.20, w: 2.50, y: [0.20, 2.85], o: SHOP(2, C.dark)},
          {s: 14.50, w: 1.00, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...bayRow(8.70, 16.00, 3, [R1, R2, [10.05, 11.85]], {margin: 0.40, winW: 1.05, sashO: SASH(2)}),
        ],
      },
      {
        s: [16.69, 24.81],
        bands: [[0.80, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 18.40, w: 1.00, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 20.60, w: 1.10, y: [0.45, 2.85], o: SASH(2)},
          {s: 23.00, w: 1.10, y: [0.45, 2.85], o: SASH(2)},
          ...bayRow(17.20, 24.30, 3, [[3.95, 6.00]], {margin: 0.45, winW: 1.05, sashO: SASH(2)}),
        ],
      },
    ],
  };

  const fLooiers29: Front = {
    tag: 'w05-191',
    a: [-8.79, 14.56],
    b: [15.05, 19.17],
    n: norm2(-0.1897, 0.9818),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 24.28],
        bands: [[0.90, C.plinth], [99, C.brick]],
        wins: [
          {s: 3.10, w: 2.60, y: [0.20, 2.95], o: SHOP(2, C.dark)},
          {s: 7.40, w: 1.05, y: [0.20, 2.95], o: DOOR(C.dark)},
          {s: 12.20, w: 3.10, y: [0.20, 2.95], o: SHOP(3, C.dark)},
          {s: 17.50, w: 2.60, y: [0.20, 2.95], o: SHOP(2, C.dark)},
          {s: 21.60, w: 1.05, y: [0.20, 2.95], o: DOOR(C.dark)},
          ...bayRow(0.75, 23.55, 7, [R1, R2, [10.05, 11.75]], {margin: 0.45, winW: 1.15, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fLooiers29);
      drawSpeklagenAt(tools, F, 0.00, 24.28, [3.55, 6.75, 9.65], C.stone, fl(12.0));
      drawCorniceAt(tools, F, 0.00, 24.28, 11.95, 12.35, C.stone, 0, undefined, fl(12.0));
    },
  };

  const fLooiers33: Front = {
    tag: 'w04-192',
    a: [14.67, 21.12],
    b: [38.69, 26.04],
    n: norm2(-0.2008, 0.9796),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 11.69],
        bands: [[3.30, C.plinth], [99, C.brick]],
        wins: [
          {s: 3.80, w: 3.60, y: [0.15, 3.05], o: SHOP(3, C.dark)},
          {s: 9.20, w: 1.10, y: [0.20, 3.05], o: DOOR(C.dark)},
          ...bayRow(0.70, 11.10, 3, [[4.10, 6.45]], {margin: 0.45, winW: 1.25, sashO: SASH(2)}),
        ],
      },
      {
        s: [11.69, 24.52],
        bands: [[3.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 14.50, w: 3.20, y: [0.15, 2.95], o: SHOP(2, C.dark)},
          {s: 20.60, w: 2.80, y: [0.35, 2.95], o: SASH(2)},
          ...bayRow(12.30, 23.90, 3, [[4.10, 6.55]], {margin: 0.45, winW: 1.35, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fLooiers33);
      drawCorniceAt(tools, F, 0.00, 24.52, 7.55, 7.90, C.frame, 0, undefined, fl(12.0));
    },
  };

  const fNoorder46East: Front = {
    tag: 'w02-104',
    a: [42.38, 12.83],
    b: [53.02, -31.36],
    n: norm2(0.9722, 0.2342),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 45.46],
        bands: [[1.05, C.plinth], [99, C.brick]],
        wins: [
          {s: 3.50, w: 2.60, y: [0.45, 3.15], o: SASH(3)},
          {s: 8.60, w: 1.25, y: [0.25, 3.25], o: DOOR(C.dark)},
          {s: 13.50, w: 2.80, y: [0.45, 3.15], o: SASH(3)},
          {s: 20.80, w: 3.40, y: [0.15, 3.05], o: SHOP(3, C.dark)},
          {s: 28.00, w: 1.25, y: [0.25, 3.25], o: DOOR(C.dark)},
          {s: 34.50, w: 2.80, y: [0.45, 3.15], o: SASH(3)},
          {s: 41.20, w: 2.60, y: [0.45, 3.15], o: SASH(3)},
          ...bayRow(1.00, 44.40, 11, [[4.25, 6.65]], {margin: 0.55, winW: 1.45, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNoorder46East);
      drawPortalAt(tools, F, 8.60, 0.15, 3.40, 1.55, C.stone, fl(8.60));
      drawPortalAt(tools, F, 28.00, 0.15, 3.40, 1.55, C.stone, fl(28.00));
      drawCorniceAt(tools, F, 0.00, 45.46, 7.60, 7.95, C.stone, 0, undefined, fl(22.0));
    },
  };

  const fNoorder46NE: Front = {
    tag: 'w08-101',
    a: [40.05, 25.31],
    b: [42.50, 12.86],
    n: norm2(0.9812, 0.1930),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 12.69],
        bands: [[1.05, C.plinth], [99, C.brick]],
        wins: [
          {s: 2.60, w: 2.20, y: [0.45, 3.15], o: SASH(2)},
          {s: 6.40, w: 1.10, y: [0.20, 3.15], o: DOOR(C.dark)},
          {s: 10.10, w: 2.20, y: [0.45, 3.15], o: SASH(2)},
          ...bayRow(0.75, 11.95, 3, [[4.25, 6.65]], {margin: 0.45, winW: 1.35, sashO: SASH(2)}),
        ],
      },
    ],
  };

  const fWestFlanks: Front[] = [
    {
      tag: 'w01-283',
      a: [37.24, -23.21],
      b: [29.35, 9.92],
      n: norm2(-0.9728, -0.2316),
      ownEdge: true,
      segs: [
        {
          s: [0.00, 34.06],
          bands: [[3.45, C.charcoal], [99, C.brick]],
          wins: [
            {s: 5.20, w: 3.40, y: [0.15, 3.05], o: SHOP(3, C.dark)},
            {s: 12.40, w: 1.15, y: [0.20, 3.05], o: DOOR(C.dark)},
            {s: 18.80, w: 3.40, y: [0.15, 3.05], o: SHOP(3, C.dark)},
            {s: 28.00, w: 3.40, y: [0.15, 3.05], o: SHOP(3, C.dark)},
            ...bayRow(1.00, 33.00, 8, [[4.25, 6.55]], {margin: 0.55, winW: 1.35, sashO: SASH(2)}),
          ],
        },
      ],
    },
    {
      tag: 'w06-281',
      a: [-4.52, -7.52],
      b: [-8.80, 14.60],
      n: norm2(-0.9818, -0.1898),
      ownEdge: true,
      segs: [
        {
          s: [0.00, 22.53],
          bands: [[0.95, C.plinth], [99, C.brick]],
          wins: [
            {s: 5.50, w: 3.80, y: [0.15, 3.05], o: SHOP(3, C.dark)},
            {s: 11.20, w: 1.10, y: [0.20, 3.05], o: DOOR(C.dark)},
            {s: 16.80, w: 3.80, y: [0.15, 3.05], o: SHOP(3, C.dark)},
            ...bayRow(0.75, 21.80, 5, [R1, R2, [10.05, 11.75]], {margin: 0.45, winW: 1.25, sashO: SASH(2)}),
          ],
        },
      ],
    },
    {
      tag: 'w06-281',
      a: [-61.96, -12.29],
      b: [-64.89, 2.87],
      n: norm2(-0.9818, -0.1897),
      ownEdge: true,
      segs: [
        {
          s: [0.00, 15.44],
          bands: [[0.90, C.plinth], [99, C.brick]],
          wins: bayRow(0.80, 14.60, 4, [RG_ST, R1, R2, R3], {margin: 0.50, winW: 1.10, sashO: SASH(2)}),
        },
      ],
    },
  ];

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fLooiers9, fLooiers19, fLooiers29, fLooiers33, fNoorder46East, fNoorder46NE, ...fWestFlanks]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 12.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
