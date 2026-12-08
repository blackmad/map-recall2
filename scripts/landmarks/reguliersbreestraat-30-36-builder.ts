import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './reguliersbreestraat-30-36-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawBalconyAt,
  drawCanopyAt,
  drawCorniceAt,
  drawPilastersAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  safeBayRow,
  SHOP,
  type MultiPandSrc,
} from './ag03-north-kit';

/**
 * Reguliersbreestraat 30-36 & Reguliersdwarsstraat 117 (4 pands):
 * #36 cream sandstone arched Art Nouveau portal & stained-glass gallery with balcony,
 * #30-32 dark charcoal 4-storey with 1st-floor wrought-iron balcony,
 * and Reguliersdwarsstraat 117 terracotta-brick corner house along Schapensteeg.
 */
export function buildReguliersbreestraat3036(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fReguliers: Front = {
    tag: 'w03-26',
    a: [28.71, -44.28],
    b: [17.85, -49.58],
    n: norm2(0.4386, -0.8987),
    ownEdge: true,
    segs: [
      // #36 (p2, s=0.08..5.83, st=13.25): cream stuccoed facade with grand double-height arch
      {
        s: [0.08, 5.83],
        bands: [[6.75, C.charcoal], [99, C.stone]],
        wins: [
          {s: 2.95, w: 4.30, y: [0.25, 3.35], o: SHOP(4, C.dark)},
          {s: 2.95, w: 4.10, y: [3.75, 6.25], o: {kind: 'arch' as const, cols: 4, rows: 1, back: C.dark, depth: 0.22}},
          ...safeBayRow(0.08, 5.83, 3, [[7.45, 9.65], [10.45, 12.25]], 13.15, {margin: 0.55, winW: 1.05, sashCols: 2}),
        ],
      },
      // #30-32 (p1, s=6.05..12.08): dark charcoal 4-storey with dark storefront & balcony
      {
        s: [6.05, 12.08],
        bands: [[3.55, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 9.06, w: 4.40, y: [0.25, 3.15], o: SHOP(4, C.dark)},
          ...safeBayRow(6.05, 12.08, 3, [[4.25, 6.65], [7.35, 9.55], [10.25, 12.05]], 12.80, {margin: 0.55, winW: 1.15, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fr = frontOutFn(src, fReguliers);
      drawPilastersAt(tools, F, [0.45, 5.45], 0.15, 13.10, 0.34, C.stone, fr(2.95));
      drawBalconyAt(tools, F, 2.95, 6.95, 2.85, 0.78, C.stone, C.charcoal, fr(2.95));
      drawCorniceAt(tools, F, 0.15, 5.80, 12.60, 13.20, C.stone, 4, undefined, fr(2.95));
      drawBalconyAt(tools, F, 9.06, 7.00, 2.85, 0.78, C.stone, C.charcoal, fr(9.06));
      drawCorniceAt(tools, F, 6.10, 12.00, 12.20, 12.85, C.stone, 4, undefined, fr(9.06));
    },
  };

  const fDwars: Front = {
    tag: 'w04-167',
    a: [-2.89, 5.46],
    b: [4.20, 3.84],
    n: norm2(0.2228, 0.9749),
    ownEdge: true,
    segs: [
      {
        s: [0.61, 7.05],
        bands: [[3.35, C.charcoal], [99, C.red]],
        wins: [
          {s: 3.83, w: 4.50, y: [0.25, 2.95], o: SHOP(4)},
          ...safeBayRow(0.61, 7.05, 3, [R1, R2, R3], 13.30, {margin: 0.55, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fd = frontOutFn(src, fDwars);
      drawCanopyAt(tools, F, 3.83, 3.25, 5.20, 0.85, C.red, C.charcoal, fd(3.83));
      drawCorniceAt(tools, F, 0.65, 7.00, 12.65, 13.30, C.stone, 4, undefined, fd(3.83));
    },
  };

  const fSchapensteeg: Front = {
    tag: 'w01-117',
    a: [4.20, 3.84],
    b: [28.71, -44.28],
    n: norm2(0.8911, 0.4539),
    segs: [
      {
        s: [0, 7.41],
        bands: [[3.35, C.charcoal], [99, C.stone]],
        wins: [
          {s: 3.70, w: 4.80, y: [0.25, 2.95], o: SHOP(4)},
          ...safeBayRow(0, 7.41, 3, [R1, R2, R3], 13.75, {margin: 0.70, winW: 1.05, sashCols: 2}),
        ],
      },
      {
        s: [7.41, 16.71],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [...safeBayRow(7.41, 12.90, 2, [R1, R2, R3], 13.60, {margin: 0.60, winW: 1.00, sashCols: 2})],
      },
      {
        s: [16.71, 41.32],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [...safeBayRow(16.71, 28.69, 4, [R1, R2], 9.30, {margin: 0.80, winW: 1.05, sashCols: 2})],
      },
      {
        s: [41.32, 54.00],
        bands: [[3.35, C.charcoal], [99, C.stone]],
        wins: [
          {s: 46.50, w: 5.40, y: [0.25, 2.95], o: SHOP(4)},
          ...safeBayRow(41.32, 51.20, 4, [R1, R2, R3], 13.70, {margin: 0.65, winW: 1.00, sashCols: 2}),
        ],
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fReguliers, fDwars, fSchapensteeg],
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 14.0,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
