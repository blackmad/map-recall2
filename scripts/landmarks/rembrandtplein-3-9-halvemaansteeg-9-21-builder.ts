import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './rembrandtplein-3-9-halvemaansteeg-9-21-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawCanopyAt,
  drawCorniceAt,
  drawDormerAt,
  drawGableTrimAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  safeBayRow,
  SHOP,
  type MultiPandSrc,
} from './ag03-north-kit';

/**
 * Rembrandtplein 3-9 & Halvemaansteeg 9-21 (8 pands):
 * Classic brown-brick and charcoal entertainment/cafe terrace facades (Monico/Titus),
 * white cornices, recessed center loggia, mansard dormers, De Telegraaf stone crest,
 * and cream/brick Halvemaansteeg flank.
 */
export function buildRembrandtplein39Halvemaansteeg921(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fRembrandtplein: Front = {
    tag: 'w02-182',
    a: [5.00, 9.13],
    b: [18.07, 9.67],
    n: norm2(-0.0413, 0.9991),
    ownEdge: true,
    segs: [
      // Rembrandtplein 7 (171130, s=0..6.75, yt=11.46..11.57, center bay s=4.67..5.90 loggia)
      {
        s: [0, 4.68],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 2.34, w: 3.40, y: [0.25, 2.95], o: SHOP(3, C.dark)},
          ...safeBayRow(0, 4.68, 2, [R1, R2], 11.40, {margin: 0.45, winW: 1.00, sashCols: 2}),
        ],
      },
      {
        s: [4.68, 6.75],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 5.30, w: 1.15, y: [0.25, 2.95], o: DOOR(C.dark)},
          ...safeBayRow(4.68, 6.75, 1, [R1, R2], 11.35, {margin: 0.35, winW: 0.90, sashCols: 2}),
        ],
      },
      // Rembrandtplein 9 (178945, s=6.75..13.08, step=10.24, yt=13.43): cafe terrace row
      {
        s: [6.75, 13.08],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 9.91, w: 4.80, y: [0.25, 2.95], o: SHOP(4, C.dark)},
          ...safeBayRow(6.75, 12.92, 3, [R1, R2], 10.15, {margin: 0.55, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fr = frontOutFn(src, fRembrandtplein);
      drawCanopyAt(tools, F, 6.54, 3.35, 11.80, 1.05, C.charcoal, C.stone, fr(6.54));
      drawCorniceAt(tools, F, 0.10, 6.70, 10.90, 11.45, C.stone, 4, undefined, fr(3.35));
      drawCorniceAt(tools, F, 6.80, 12.85, 9.70, 10.20, C.stone, 4, undefined, fr(9.90));
      drawDormerAt(tools, F, 8.85, 10.45, 1.40, 1.45, 0.85, C.stone, C.flatRoof, fr(8.85) - 0.15);
      drawDormerAt(tools, F, 11.05, 10.45, 1.40, 1.45, 0.85, C.stone, C.flatRoof, fr(11.05) - 0.15);
      // Decorative De Telegraaf stone crest tablet on roof parapet
      slab(tools, F.f, 9.95, 12.30, 2.20, 0.90, 0.25, C.stone, fr(9.95) - 0.35);
    },
  };

  const fCornerWest: Front = {
    tag: 'w01-264',
    a: [2.63, -12.69],
    b: [5.00, 9.13],
    n: norm2(-0.9942, 0.108),
    ownEdge: true,
    segs: [
      {s: [0, 5.54], bands: [[99, C.brick]], wins: []},
      {
        s: [5.54, 10.87],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 8.20, w: 3.60, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(5.54, 10.87, 3, [R1], 7.80, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      {s: [10.87, 21.95], bands: [[99, C.brick]], wins: []},
    ],
  };

  const fSteeg: Front = {
    tag: 'w03-355',
    a: [9.44, -13.31],
    b: [2.63, -12.69],
    n: norm2(-0.0907, -0.9959),
    ownEdge: true,
    segs: [
      {
        s: [0, 6.84],
        bands: [[3.25, C.charcoal], [99, C.stone]],
        wins: [
          {s: 3.42, w: 3.80, y: [0.25, 2.85], o: SHOP(3)},
          ...safeBayRow(0.22, 6.84, 3, [R1, R2], 9.35, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fs = frontOutFn(src, fSteeg);
      drawGableTrimAt(tools, F, 3.42, 9.45, 3.80, 11.55, C.stone, false, fs(3.42));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fRembrandtplein, fCornerWest, fSteeg],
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
