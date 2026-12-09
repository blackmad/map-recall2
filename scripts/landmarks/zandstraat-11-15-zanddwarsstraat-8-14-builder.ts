import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './zandstraat-11-15-zanddwarsstraat-8-14-footprints.json';
import {
  bayRow,
  C,
  defaultZuiderkerkZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawGablePeakAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  R1,
  R2,
  RG,
  SASH,
  SHOP,
  shopSeg,
  type MultiPandSrc,
} from './af08-north-kit';

/**
 * Zandstraat 11-15 & Zanddwarsstraat 8-14 (8 pands):
 * - Zanddwarsstraat 8-14 east streetfront (curved red-brick gallery shopfront at #8 / `2319`, pale painted 3-bay house `#10` / `2247`, red-brown historic houses `#12-#14` / `1560-1553`, and modern Zandstraat corner block `8151`).
 * - North alley red-framed corner shopfront (`2321-2319`) and arched carriage doors (`w06-19`).
 * - South courtyard concrete apartment block (`w04-200`) and tall studio loft facade (`w03-294`).
 */
export function buildZandstraat1115Zanddwarsstraat814(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // East Zanddwarsstraat streetfront (#8 North -> #14 / Zandstraat corner South)
  const fZandD: Front = {
    tag: 'w01-121',
    a: [18.95, 5.44],
    b: [0.46, 37.43],
    n: norm2(0.8657, 0.5006),
    ownEdge: true,
    segs: [
      // #8 (2319: s 0..5.11, y=8.8..9.8): red brick over curved white-trimmed shopfront
      shopSeg(0.10, 5.11, [[3.55, C.stone], [99, C.red]], [R1], {
        nBays: 2, doorIdx: 1, shopCols: 2, shopBack: C.dark, winW: 0.95,
      }),
      // #10 (2247: s 5.11..10.70, y=12.18): pale stucco 3-bay house
      houseSeg(5.11, 10.70, [[1.05, C.plinth], [99, C.stone]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: [0.95, 3.35], doorY: [0.25, 3.35], winW: 0.92,
      }),
      // #12 (1560: s 10.70..20.18, y=8.17..11.13): pale plastered historic 3-bay house
      houseSeg(10.70, 20.18, [[0.95, C.plinth], [99, C.stone]], [R1], {
        nBays: 3, doorIdx: 0, groundY: [0.95, 3.30], doorY: [0.25, 3.30], winW: 0.95,
      }),
      // #14 (1553: s 20.29..29.08, y=8.58..10.45): red brick carriage & gable house
      houseSeg(20.29, 29.08, [[1.00, C.plinth], [99, C.red]], [R1], {
        nBays: 3, doorIdx: 1, groundY: [0.95, 3.25], doorY: [0.25, 3.25], winW: 0.95,
      }),
      // Corner Zandstraat apartment block (8151: s 29.08..36.95, y=17.59): white stucco + steel balconies
      {
        s: [29.08, 36.95],
        bands: [[3.50, C.stone], [99, C.stone]],
        wins: [
          {s: 31.00, w: 1.65, y: [0.20, 3.05], o: DOOR(C.dark)},
          {s: 34.40, w: 2.25, y: [0.85, 3.05], o: SHOP(2, C.dark)},
          ...bayRow(29.50, 36.50, 3, [R1, R2, [10.40, 12.60]], {margin: 0.55, winW: 1.15}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fZandD);
      drawCorniceAt(tools, F, 0.20, 5.00, 3.55, 4.10, C.stone, 2, undefined, fl(2.5));
      drawCorniceAt(tools, F, 5.40, 10.40, 8.20, 8.80, C.stone, 3, undefined, fl(7.8));
      drawGablePeakAt(tools, F, 15.40, 8.20, 4.20, 2.20, C.stone, fl(15.4));
      drawGablePeakAt(tools, F, 24.70, 8.55, 4.20, 1.95, C.red, fl(24.7));
      drawBalconyAt(tools, F, 33.00, 4.15, 3.40, 0.85, C.plinth, C.dark, fl(33.0));
    },
  };

  // North Nieuwe Hoogstraat / alley return (w02-23 + w06-19: red-framed shopfront + arched carriage wall)
  const fNorth: Front = {
    tag: 'w02-23',
    a: [-0.74, -3.25],
    b: [19.28, 4.65],
    n: norm2(0.3672, -0.9302),
    ownEdge: true,
    segs: [
      {
        s: [0.10, 5.50],
        bands: [[3.65, C.red], [99, C.plinth]],
        wins: [
          {s: 2.80, w: 4.10, y: [0.15, 3.25], o: SHOP(3, C.dark)},
          ...bayRow(0.45, 5.15, 2, [R1, R2], {margin: 0.45, winW: 1.15, frame: C.red}),
        ],
      },
      {
        s: [5.50, 11.98],
        bands: [[1.10, C.plinth], [99, C.red]],
        wins: [
          {s: 8.60, w: 2.45, y: [0.20, 2.95], o: DOOR(C.walnut)},
          ...bayRow(5.85, 11.65, 2, [R1, R2], {margin: 0.55, winW: 1.00}),
        ],
      },
    ],
  };

  // West courtyard / Zandstraat return (w03-294: tall dark studio openings in red-brown brick)
  const fWest: Front = {
    tag: 'w03-294',
    a: [-7.19, 34.15],
    b: [4.98, 5.08],
    n: norm2(-0.9224, -0.3863),
    ownEdge: true,
    segs: [
      {
        s: [0.10, 7.13],
        bands: [[3.50, C.stone], [99, C.stone]],
        wins: bayRow(0.50, 6.80, 2, [RG, R1, R2], {margin: 0.55, winW: 1.15}),
      },
      {
        s: [7.13, 31.40],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: bayRow(16.90, 31.10, 4, [[5.30, 7.80], [8.30, 10.60]], {margin: 0.65, winW: 1.15}),
      },
    ],
  };

  // West outer wing (1551 + 2321: bear 295)
  const fWestOuter: Front = {
    tag: 'w03-294',
    a: [-16.50, 31.06],
    b: [-0.78, -3.31],
    n: norm2(-0.9094, -0.4160),
    ownEdge: true,
    segs: [
      {
        s: [0.15, 16.05],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: bayRow(0.55, 15.65, 4, [RG, R1, R2], {margin: 0.65, winW: 1.05}),
      },
      {
        s: [32.30, 37.75],
        bands: [[3.55, C.plinth], [99, C.brick]],
        wins: bayRow(32.60, 37.40, 2, [RG, R1, R2], {margin: 0.45, winW: 1.05}),
      },
    ],
  };

  // South modern apartment block return (w04-200)
  const fSouth: Front = {
    tag: 'w04-200',
    a: [-13.40, 24.39],
    b: [3.33, 31.85],
    n: norm2(0.4076, -0.9132),
    ownEdge: true,
    segs: [{
      s: [7.83, 18.30],
      bands: [[3.50, C.stone], [99, C.stone]],
      wins: [
        {s: 12.20, w: 1.85, y: [0.20, 2.95], o: DOOR(C.dark)},
        ...bayRow(8.20, 17.90, 3, [RG, R1, R2], {margin: 0.55, winW: 1.15}),
      ],
    }],
  };

  const {isPlain, zoneForWall} = defaultZuiderkerkZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fZandD, fNorth, fWest, fWestOuter, fSouth]),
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
