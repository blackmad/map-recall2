import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './weteringschans-251-257-reguliersgracht-138-142-footprints.json';
import {
  bayRow,
  C,
  defaultDenTexZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerAt,
  drawOrielAt,
  drawSpeklagenAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareDenTexShell,
  R1,
  R2,
  R3,
  RG_ST,
  SASH,
  SHOP,
  slab,
  type MultiPandSrc,
} from './ah07-west-kit';

/**
 * Weteringschans 251-257 & Reguliersgracht 138-142 (6 pands, all Gemeentelijke monumenten):
 * - #251-255 (1870-1896): brick & charcoal-brick townhomes with projecting white wooden oriels & speklagen
 * - #257 / Reguliersgracht 140-142 (1873-1879): curving Neo-Renaissance corner with teal-fascia shopfront & balconies
 * - Reguliersgracht 138 (1905): dark charcoal-painted brick canal-side warehouse/townhouse wall with arched openings.
 */
export function buildWeteringschans251257Reguliersgracht138142(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  const fStreet: Front = {
    tag: 'w03-186',
    a: [-3.46, 4.51],
    b: [27.23, 7.21],
    n: norm2(-0.0979, 0.9952),
    ownEdge: true,
    segs: [
      // #251 (0..6.2)
      houseSeg(0.00, 6.20, [[0.95, C.plinth], [99, C.red]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.25, 3.15], winW: 1.05,
      }),
      // #253 (6.2..12.6)
      houseSeg(6.20, 12.60, [[0.95, C.plinth], [99, C.walnut]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.25, 3.15], winW: 1.05,
      }),
      // #255 (12.6..19.2)
      houseSeg(12.60, 19.20, [[0.95, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.25, 3.15], winW: 1.05,
      }),
      // #257 / Reguliersgracht 142 corner (19.2..30.8)
      {
        s: [19.20, 30.80],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 20.60, w: 1.05, y: [0.20, 3.15], o: DOOR(C.dark)},
          {s: 24.40, w: 4.10, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          {s: 28.60, w: 2.10, y: [0.25, 3.05], o: SHOP(2, C.dark)},
          ...bayRow(19.80, 30.10, 4, [R1, R2, R3], {margin: 0.40, winW: 1.15, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fStreet);
      drawSpeklagenAt(tools, F, 0.20, 30.60, [3.65, 6.65, 9.55, 12.25], C.stone, fl(15.0));
      drawOrielAt(tools, F, 2.40, 4.00, 1.95, 2.55, 0.80, C.frame, fl(2.40));
      drawBalconyAt(tools, F, 9.40, 4.05, 2.10, 0.70, C.dark, fl(9.40));
      drawOrielAt(tools, F, 15.40, 4.00, 1.95, 2.55, 0.80, C.frame, fl(15.40));
      slab(tools, F.f, 24.40, 3.30, 4.60, 0.42, 0.16, C.copper, fl(24.40) - 0.04);
      drawBalconyAt(tools, F, 24.40, 6.95, 2.20, 0.75, C.stone, fl(24.40));
      drawOrielAt(tools, F, 28.60, 4.00, 2.05, 2.55, 0.80, C.frame, fl(28.60));
      drawCorniceAt(tools, F, 0.00, 30.80, 12.80, 13.35, C.frame, 10, undefined, fl(15.4));
      for (const dx of [9.40, 24.40, 28.60]) {
        drawDormerAt(tools, F, dx, 13.65, 1.55, 1.50, 0.90, C.frame, C.flatRoof, fl(dx) - 0.40);
      }
    },
  };

  // Reguliersgracht 140-142 east canal front (w02-94)
  const fReguliersEast: Front = {
    tag: 'w02-94',
    a: [28.30, 5.74],
    b: [29.12, -5.04],
    n: norm2(0.9971, 0.0758),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 10.82],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 2.20, w: 1.85, y: [0.65, 2.95], o: SASH(2)},
          {s: 5.40, w: 1.15, y: [0.20, 3.15], o: DOOR(C.dark)},
          {s: 8.60, w: 1.85, y: [0.65, 2.95], o: SASH(2)},
          ...bayRow(0.75, 10.10, 4, [R1, R2, R3], {margin: 0.40, winW: 1.15, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fReguliersEast);
      drawSpeklagenAt(tools, F, 0.15, 10.65, [3.65, 6.65, 9.55, 12.25], C.stone, fl(5.4));
      drawBalconyAt(tools, F, 5.40, 4.05, 2.20, 0.75, C.stone, fl(5.40));
      drawCorniceAt(tools, F, 0.00, 10.82, 12.80, 13.35, C.frame, 4, undefined, fl(5.4));
    },
  };

  // Reguliersgracht 138 north canal wall (w04-6)
  const fReguliers138North: Front = {
    tag: 'w04-6',
    a: [29.64, -11.47],
    b: [17.09, -12.72],
    n: norm2(0.0988, -0.9951),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 12.61],
        bands: [[0.85, C.plinth], [99, C.charcoal]],
        wins: bayRow(1.20, 11.40, 3, [RG_ST, R1, R2, R3], {margin: 0.45, winW: 1.15, sashO: SASH(2)}),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fReguliers138North);
      drawCorniceAt(tools, F, 0.00, 12.61, 13.40, 13.85, C.frame, 0, undefined, fl(6.3));
    },
  };

  // West flank #251 (w01-276)
  const fWest: Front = {
    tag: 'w01-276',
    a: [-2.29, -7.31],
    b: [-3.46, 4.51],
    n: norm2(-0.9951, -0.0987),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 11.88],
        bands: [[0.95, C.plinth], [99, C.red]],
        wins: bayRow(1.00, 10.80, 3, [RG_ST, R1, R2], {margin: 0.45, winW: 1.05, sashO: SASH(2)}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fStreet, fReguliersEast, fReguliers138North, fWest]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 14.8,
    setbackColour: C.slate,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.slate : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
