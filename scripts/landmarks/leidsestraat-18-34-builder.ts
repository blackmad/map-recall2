import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './leidsestraat-18-34-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
  drawSpeklagenAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  shopBay,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Leidsestraat 18-34 (7 pands):
 * #34 corner building wrapping onto Keizersgracht with red-brown brick, speklagen & dark retail
 * shopfront, #30 cream stone cornice facade, #28 charcoal cornice facade, #26 brown brick neck
 * gable, #24 Art Nouveau curved bronze first-floor oriel & arched dormer, and #18-#20 retail facades.
 */
export function buildLeidsestraat1834(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fLeid: Front = {
    tag: 'w01-143',
    a: [-13.81, 24.67],
    b: [22.21, -2.71],
    n: norm2(0.6050, 0.7960),
    ownEdge: true,
    segs: [
      // #34/#32 (p0, s 0..13.78, yt=21.46)
      {
        s: [0, 13.78],
        bands: [[3.65, C.charcoal], [99, C.red]],
        wins: shopBay(0, 13.78, [R1, R2, R3, R4], {nUpper: 4, shopY: [0.20, 3.15], shopCols: 5, margin: 0.90, winW: 1.25}),
      },
      // #30 (p1, s 13.78..20.02, yt=14.87): cream stone facade
      {
        s: [13.78, 20.02],
        bands: [[3.65, C.charcoal], [99, C.stone]],
        wins: shopBay(13.78, 20.02, [R1, R2, R3], {nUpper: 3, shopY: [0.20, 3.10], shopCols: 3, margin: 0.55, winW: 1.05}),
      },
      // #28 (p2, s 20.02..23.21, st=9.02, yt=11.96): dark charcoal cornice facade
      {
        s: [20.02, 23.21],
        bands: [[3.55, C.charcoal], [99, C.charcoal]],
        wins: shopBay(20.02, 23.21, [R1, R2], {nUpper: 2, shopY: [0.20, 3.00], shopCols: 2, margin: 0.40, winW: 0.90}),
      },
      // #26 (p3, s 23.21..26.44, st=9.11, yt=12.06): brown brick neck gable
      {
        s: [23.21, 26.44],
        bands: [[3.45, C.walnut], [99, C.brick]],
        wins: [
          ...shopBay(23.21, 26.44, [R1, R2], {nUpper: 2, shopY: [0.20, 2.95], shopCols: 2, margin: 0.40, winW: 0.90}),
          {s: 24.82, w: 0.85, y: [9.55, 10.75], o: {depth: 0.16, frame: C.frame, cols: 1}},
        ],
      },
      // #24 (p4, s 26.44..32.71, yt=12.93..15.45): Art Nouveau curved oriel + stone/red upper
      {
        s: [26.44, 32.71],
        bands: [[3.65, C.charcoal], [99, C.stone]],
        wins: shopBay(26.44, 32.71, [R1, R2, [10.15, 11.75]], {nUpper: 3, shopY: [0.20, 3.10], shopCols: 3, margin: 0.60, winW: 1.05}),
      },
      // #20 (p5, s 32.71..41.22, yt=13.51..15.83): cream stone / brick upper
      {
        s: [32.71, 41.22],
        bands: [[3.65, C.plinth], [99, C.stone]],
        wins: shopBay(32.71, 41.22, [R1, R2, R3], {nUpper: 3, shopY: [0.20, 3.10], shopCols: 4, margin: 0.85, winW: 1.15}),
      },
      // #18 (p6, s 41.22..45.25, yt=14.27): brown brick with sandstone speklagen
      {
        s: [41.22, 45.25],
        bands: [[3.65, C.plinth], [99, C.brick]],
        wins: shopBay(41.22, 45.25, [R1, R2, R3], {nUpper: 2, shopY: [0.20, 3.10], shopCols: 2, margin: 0.45, winW: 0.95}),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fLeid);
      drawSpeklagenAt(tools, F, 0.15, 13.65, [3.95, 6.75, 9.70, 12.40], C.stone, fl(6.89));
      drawCorniceAt(tools, F, 0.10, 13.70, 17.55, 18.25, C.stone, 6, undefined, fl(6.89));

      drawCorniceAt(tools, F, 13.85, 19.95, 13.95, 14.65, C.stone, 4, undefined, fl(16.90));
      drawGableTrimAt(tools, F, 21.61, 9.02, 2.80, 11.75, C.stone, false, fl(21.61));
      drawGableTrimAt(tools, F, 24.82, 9.11, 2.85, 11.90, C.stone, false, fl(24.82));

      // #24 Art Nouveau curved bronze/timber oriel + bracketed cornice + arched dormer
      drawOrielAt(tools, F, 29.57, 3.85, 7.10, 4.95, 0.95, C.walnut, C.frame, fl(29.57));
      drawCorniceAt(tools, F, 26.52, 32.65, 12.20, 12.85, C.stone, 4, undefined, fl(29.57));
      slab(tools, F.f, 29.57, 12.95, 3.90, 1.85, 0.90, C.stone, fl(29.57) - 0.55);

      drawCorniceAt(tools, F, 32.80, 41.15, 13.35, 14.05, C.stone, 4, undefined, fl(36.96));
      drawSpeklagenAt(tools, F, 41.30, 45.15, [6.95, 9.95], C.stone, fl(43.23));
      drawCorniceAt(tools, F, 41.30, 45.15, 13.55, 14.20, C.frame, 3, undefined, fl(43.23));
    },
  };

  // #34 Keizersgracht flank (w03-233)
  const fKeiz: Front = {
    tag: 'w03-233',
    a: [-25.96, 8.82],
    b: [-13.89, 24.70],
    n: norm2(-0.7960, 0.6050),
    ownEdge: true,
    segs: [
      {
        s: [0, 19.95],
        bands: [[3.65, C.charcoal], [99, C.red]],
        wins: shopBay(0, 19.95, [R1, R2, R3, R4], {nUpper: 6, shopY: [0.20, 3.15], shopCols: 6, margin: 1.05, winW: 1.35}),
      },
    ],
    extra: (tools, F) => {
      drawSpeklagenAt(tools, F, 0.15, 19.80, [3.95, 6.75, 9.70, 12.40], C.stone);
      drawCorniceAt(tools, F, 0.10, 19.85, 17.55, 18.25, C.stone, 7);
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fLeid, fKeiz],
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
