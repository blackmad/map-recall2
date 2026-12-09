import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './weteringstraat-39-45-lijnbaansgracht-304-305-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawOrielAt,
  drawSpeklagenAt,
  frontOutFn,
  norm2,
  orientFronts,
  prepareWeteringShell,
  R1,
  R2,
  R3,
  RG_ST,
  RIBBON,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah03-sw-kit';

/**
 * Weteringstraat 39-45 & Lijnbaansgracht 304-305 (13 pands):
 * - Derde Weteringdwarsstraat 2-14A (1864-2006): curving brick townhouses & workshops
 * - Weteringstraat 39A-45 (1750-1860): #39A curved shopfront, #41 white-plastered 1750 house, #43-#45 red/brick corner
 * - Lijnbaansgracht 304A-305A (1842-1995): red-brick canal facade with modern cantilevered bays & double-height entry
 * - Nieuwe Weteringstraat 49 (2006): cream-panelled infill block.
 */
export function buildWeteringstraat3945Lijnbaansgracht304305(_w: number, _d: number, b: BuildingTools) {
  const src = prepareWeteringShell(source as unknown as MultiPandSrc, true);

  const fDerde: Front = {
    tag: 'w01-11',
    a: [40.91, -4.84],
    b: [-17.78, -16.22],
    n: norm2(0.1903, -0.9817),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 14.48],
        bands: [[0.90, C.plinth], [99, C.brick]],
        wins: [
          {s: 3.10, w: 2.60, y: [0.20, 2.95], o: SHOP(2, C.dark)},
          {s: 7.20, w: 1.05, y: [0.20, 2.95], o: DOOR(C.dark)},
          {s: 11.40, w: 2.60, y: [0.20, 2.95], o: SHOP(2, C.dark)},
          ...bayRow(0.65, 13.85, 4, [R1, R2], {margin: 0.45, winW: 1.25, sashO: RIBBON(2, 1)}),
        ],
      },
      {
        s: [14.48, 20.57],
        bands: [[0.90, C.plinth], [99, C.red]],
        wins: [
          {s: 16.30, w: 1.85, y: [0.20, 2.95], o: SHOP(2, C.dark)},
          {s: 19.00, w: 1.00, y: [0.20, 2.95], o: DOOR(C.dark)},
          ...bayRow(14.95, 20.10, 2, [R1, R2], {margin: 0.45, winW: 1.15, sashO: SASH(2)}),
        ],
      },
      {
        s: [20.57, 26.47],
        bands: [[0.90, C.plinth], [99, C.brick]],
        wins: [
          {s: 23.50, w: 3.20, y: [0.15, 2.95], o: SHOP(3, C.dark)},
          ...bayRow(21.05, 26.00, 2, [R1, R2], {margin: 0.45, winW: 1.15, sashO: SASH(2)}),
        ],
      },
      {
        s: [26.47, 38.59],
        bands: [[0.90, C.plinth], [99, C.brick]],
        wins: [
          {s: 29.40, w: 2.80, y: [0.15, 2.95], o: SHOP(2, C.dark)},
          {s: 32.80, w: 1.05, y: [0.20, 2.95], o: DOOR(C.dark)},
          {s: 36.10, w: 2.60, y: [0.15, 2.95], o: SHOP(2, C.dark)},
          ...bayRow(27.05, 38.00, 4, [R1, R2], {margin: 0.45, winW: 1.15, sashO: SASH(2)}),
        ],
      },
      {
        s: [38.59, 43.96],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 39.80, w: 1.00, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 42.10, w: 1.35, y: [0.35, 2.85], o: SASH(2)},
          {s: 41.28, w: 0.90, y: [4.35, 5.75], o: RIBBON(1, 1)},
        ],
      },
      {
        s: [44.14, 51.87],
        bands: [[0.90, C.plinth], [99, C.brick]],
        wins: [
          {s: 46.20, w: 2.10, y: [0.20, 2.95], o: SHOP(2, C.dark)},
          {s: 49.40, w: 1.00, y: [0.20, 2.95], o: DOOR(C.dark)},
          ...bayRow(44.65, 51.35, 3, [R1, [6.95, 8.60]], {margin: 0.40, winW: 1.05, sashO: SASH(2)}),
        ],
      },
      {
        s: [51.87, 59.78],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 53.35, w: 2.30, y: [0.20, 3.05], o: SHOP(2, C.dark)},
          {s: 53.35, w: 1.05, y: [4.15, 6.35], o: SASH(2)},
          {s: 53.35, w: 1.05, y: [6.95, 8.75], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fDerde);
      drawCorniceAt(tools, F, 20.57, 38.59, 10.65, 11.05, C.stone, 6, undefined, fl(29.5));
      drawCorniceAt(tools, F, 44.14, 54.85, 8.60, 8.95, C.frame, 3, undefined, fl(49.5));
    },
  };

  const fWetering: Front = {
    tag: 'w04-284',
    a: [-17.43, -17.29],
    b: [-22.34, 3.96],
    n: norm2(-0.9743, -0.2251),
    ownEdge: true,
    segs: [
      {
        s: [1.13, 8.18],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 4.65, w: 4.80, y: [0.20, 3.05], o: SHOP(3, C.dark)},
          ...bayRow(1.65, 7.65, 3, [R1, R2, [10.05, 11.75]], {margin: 0.40, winW: 1.05, sashO: SASH(2)}),
        ],
      },
      {
        s: [8.18, 12.93],
        bands: [[3.30, C.stone], [99, C.stone]],
        wins: [
          {s: 8.95, w: 1.15, y: [0.20, 2.95], o: SHOP(1, C.dark)},
          {s: 11.90, w: 1.50, y: [0.20, 2.95], o: SHOP(2, C.dark)},
          {s: 8.95, w: 1.00, y: [4.15, 6.35], o: SASH(2)},
          {s: 11.90, w: 1.00, y: [4.15, 6.35], o: SASH(2)},
          {s: 8.95, w: 1.00, y: [7.25, 9.35], o: SASH(2)},
          {s: 11.90, w: 1.00, y: [7.25, 9.35], o: SASH(2)},
        ],
      },
      {
        s: [12.93, 17.38],
        bands: [[3.45, C.charcoal], [99, C.red]],
        wins: [
          {s: 14.72, w: 0.90, y: [0.20, 3.05], o: DOOR(C.dark)},
          {s: 16.76, w: 0.90, y: [0.20, 3.05], o: SHOP(1, C.dark)},
          {s: 14.72, w: 0.85, y: [4.15, 6.35], o: SASH(2)},
          {s: 16.76, w: 0.85, y: [4.15, 6.35], o: SASH(2)},
          {s: 14.72, w: 0.85, y: [7.25, 9.35], o: SASH(2)},
          {s: 16.76, w: 0.85, y: [7.25, 9.35], o: SASH(2)},
          {s: 14.72, w: 0.85, y: [10.15, 11.85], o: SASH(2)},
          {s: 16.76, w: 0.85, y: [10.15, 11.85], o: SASH(2)},
        ],
      },
      {
        s: [18.38, 21.80],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: bayRow(18.70, 21.45, 2, [RG_ST, R1, R2, R3], {margin: 0.30, winW: 0.90, sashO: SASH(2)}),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWetering);
      drawCorniceAt(tools, F, 10.80, 12.93, 12.10, 12.45, C.frame, 0, undefined, fl(11.90));
      drawSpeklagenAt(tools, F, 12.93, 21.80, [3.45, 6.75, 10.10, 13.45], C.stone, fl(16.76));
      drawCorniceAt(tools, F, 12.93, 21.80, 14.95, 15.35, C.stone, 4, undefined, fl(16.76));
    },
  };

  const fLijnbaans: Front = {
    tag: 'w07-216',
    a: [-22.53, 3.86],
    b: [-0.90, 19.93],
    n: norm2(-0.5964, 0.8027),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 3.90],
        bands: [[3.45, C.charcoal], [99, C.red]],
        wins: bayRow(0.45, 3.55, 2, [RG_ST, R1, R2, R3], {margin: 0.35, winW: 0.95, sashO: SASH(2)}),
      },
      {
        s: [3.92, 11.49],
        bands: [[3.45, C.charcoal], [99, C.red]],
        wins: [
          {s: 6.40, w: 2.60, y: [0.20, 3.05], o: SHOP(2, C.dark)},
          {s: 9.60, w: 1.05, y: [0.20, 3.05], o: DOOR(C.dark)},
          ...bayRow(4.45, 11.00, 3, [R1, R2, R3], {margin: 0.45, winW: 1.15, sashO: SASH(2)}),
        ],
      },
      {
        s: [11.70, 26.95],
        bands: [[1.05, C.plinth], [99, C.red]],
        wins: [
          {s: 14.50, w: 3.10, y: [0.15, 5.85], o: SHOP(3, C.dark)},
          {s: 20.60, w: 3.40, y: [0.15, 3.25], o: SHOP(3, C.dark)},
          {s: 24.80, w: 1.15, y: [0.20, 3.25], o: DOOR(C.dark)},
          ...bayRow(12.30, 26.30, 4, [R1, R2, R3, [13.05, 14.85]], {margin: 0.50, winW: 1.45, sashO: RIBBON(2, 1)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fLijnbaans);
      drawOrielAt(tools, F, 14.50, 9.80, 12.80, 2.80, 0.65, C.stone, C.dark, fl(14.50));
      drawBalconyAt(tools, F, 20.60, 6.80, 2.60, 0.85, C.stone, C.charcoal, fl(20.60));
    },
  };

  const fNieuweWet: Front[] = [
    {
      tag: 'w02-191',
      a: [-0.34, 19.20],
      b: [19.60, 23.18],
      n: norm2(-0.1961, 0.9806),
      ownEdge: true,
      segs: [
        {
          s: [0.52, 20.33],
          bands: [[0.90, C.plinth], [99, C.brick]],
          wins: [
            {s: 3.50, w: 2.60, y: [0.20, 3.05], o: SHOP(2, C.frame)},
            {s: 10.20, w: 2.80, y: [0.20, 8.80], o: SHOP(2, C.dark)},
            {s: 16.80, w: 2.60, y: [0.20, 3.05], o: SHOP(2, C.frame)},
            ...bayRow(1.10, 19.80, 5, [R1, R2, [9.95, 11.75]], {margin: 0.50, winW: 1.35, sashO: RIBBON(2, 1)}),
          ],
        },
      ],
    },
    {
      tag: 'w06-190',
      a: [19.59, 23.21],
      b: [34.41, 25.98],
      n: norm2(-0.1837, 0.9830),
      ownEdge: true,
      segs: [
        {
          s: [0.00, 15.08],
          bands: [[0.90, C.plinth], [99, C.brick]],
          wins: bayRow(0.75, 14.30, 4, [RG_ST, R1, [6.95, 9.05]], {margin: 0.45, winW: 1.45, sashO: RIBBON(2, 1)}),
        },
      ],
    },
    {
      tag: 'w05-191',
      a: [34.39, 26.05],
      b: [40.90, -4.80],
      n: norm2(0.9785, 0.2064),
      ownEdge: true,
      segs: [
        {
          s: [0.00, 10.98],
          bands: [[3.45, C.stone], [99, C.brick]],
          wins: [
            {s: 3.10, w: 2.20, y: [0.20, 2.95], o: SHOP(2, C.red)},
            {s: 7.40, w: 2.20, y: [0.20, 2.95], o: SHOP(2, C.red)},
            ...bayRow(0.75, 10.30, 3, [R1, R2, [9.95, 11.75]], {margin: 0.45, winW: 1.25, sashO: RIBBON(2, 1)}),
          ],
        },
        {
          s: [20.53, 31.53],
          bands: [[3.45, C.stone], [99, C.brick]],
          wins: bayRow(21.15, 30.90, 3, [RG_ST, R1, R2, [9.95, 11.65]], {margin: 0.45, winW: 1.25, sashO: SASH(2)}),
        },
      ],
    },
  ];

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fDerde, fWetering, fLijnbaans, ...fNieuweWet]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 13.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
