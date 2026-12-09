import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './staalstraat-11-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawCorniceAt,
  drawOrielAt,
  norm2,
  R1,
  R2,
  R3,
  R4,
  RG,
  safeBayRow,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './af08-south-kit';

/**
 * Staalstraat 11 (1 pand, 1733):
 * Tall corner canal house at Staalstraat / Groenburgwal with 2-storey white-stuccoed
 * classical base, brown-brick upper storeys, dark slate mansard roof, and projecting
 * white timber bracketed oriel (`erker`) over the Staalstraat doorway.
 */
export function buildStaalstraat11(_w: number, _d: number, b: BuildingTools) {
  const src = source as unknown as MultiPandSrc;

  // NW Groenburgwal / corner face (w02-300)
  const fWest: Front = {
    tag: 'w02-300',
    a: [0.55, -4.55],
    b: [-3.08, -0.16],
    n: norm2(-0.7703, -0.6377),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.70],
        bands: [[6.50, C.stone], [99, C.brick]],
        wins: [
          {s: 1.85, w: 1.55, y: [0.25, 2.95], o: SHOP(2)},
          {s: 4.15, w: 1.55, y: [0.25, 2.95], o: SHOP(2)},
          {s: 1.85, w: 1.15, y: R1, o: SASH(2)},
          {s: 4.15, w: 1.15, y: R1, o: SASH(2)},
          ...safeBayRow(0.4, 5.4, 2, [R2, R3, R4], 16.40, {margin: 0.45, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCorniceAt(tools, F, 0.2, 5.5, 6.20, 6.60, C.stone, 0);
      drawCorniceAt(tools, F, 0.2, 5.5, 15.95, 16.36, C.stone, 3, 2.85);
    },
  };

  // S Staalstraat face (w01-184)
  const fSouth: Front = {
    tag: 'w01-184',
    a: [-1.80, 1.14],
    b: [4.85, 1.94],
    n: norm2(-0.1194, 0.9928),
    ownEdge: true,
    segs: [
      {
        s: [0, 6.70],
        bands: [[6.50, C.stone], [99, C.brick]],
        wins: [
          {s: 1.10, w: 1.05, y: [0.20, 2.90], o: DOOR(C.dark)},
          {s: 3.35, w: 1.10, y: [0.20, 2.90], o: DOOR(C.dark)},
          {s: 5.50, w: 1.05, y: RG, o: SASH(2)},
          {s: 5.50, w: 1.05, y: R1, o: SASH(2)},
          ...safeBayRow(0.3, 6.4, 3, [R2, R3, R4], 16.40, {margin: 0.45, winW: 1.00, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      drawOrielAt(tools, F, 2.55, 3.60, 6.50, 2.15, 0.72, C.stone, C.flatRoof, 0);
      slab(tools, F.f, 1.75, 3.05, 0.22, 0.55, 0.65, C.stone, -0.04);
      slab(tools, F.f, 3.35, 3.05, 0.22, 0.55, 0.65, C.stone, -0.04);
      drawCorniceAt(tools, F, 0.2, 6.5, 15.95, 16.36, C.stone, 3);
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fWest, fSouth],
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.flatRoof : C.plinth),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
