import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './kerkstraat-128-134-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  drawCorniceAt,
  drawGableTrimAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  RG,
  type MultiPandSrc,
} from './ag04-north-kit';

/**
 * Kerkstraat 128-134 (4 pands):
 * #134 brown brick townhouse, #132 charcoal-grey painted brick 3-bay cornice house with dormer,
 * #130 1685 charcoal painted brick bell-gable house with white pui & hoist beam,
 * #128 1919 D.F. Slothouwer dark brick office-residence.
 */
export function buildKerkstraat128134(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fKerk: Front = {
    tag: 'w03-45',
    a: [21.75, 9.08],
    b: [4.81, -8.12],
    n: norm2(0.7123, -0.7019),
    ownEdge: true,
    segs: [
      // #134 (s 0..5.87)
      {
        s: [0, 5.87],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          ...bayRow(0, 2.85, 1, [RG, R1, R2], {doorIdx: 0, margin: 0.40, winW: 0.95}),
          ...bayRow(4.18, 5.87, 1, [RG, R1, R2], {margin: 0.30, winW: 0.85}),
        ],
      },
      // #132 (s 6.19..11.58): charcoal-grey painted brick 3-bay cornice house
      {
        s: [6.19, 11.58],
        bands: [[2.15, C.plinth], [99, C.charcoal]],
        wins: bayRow(6.19, 11.58, 3, [[0.45, 1.85], [2.85, 5.55], [6.20, 7.45]], {doorIdx: 2, margin: 0.40, winW: 1.00}),
      },
      // #130 (s 11.58..17.90): 1685 charcoal painted brick bell-gable house
      {
        s: [11.58, 17.90],
        bands: [[2.95, C.charcoal], [99, C.charcoal]],
        wins: bayRow(11.58, 17.90, 2, [[0.35, 2.75], [3.55, 5.75], [6.35, 7.95]], {doorIdx: 0, margin: 0.55, winW: 1.45}),
      },
      // #128 (s 17.90..24.14): 1919 D.F. Slothouwer dark brick
      {
        s: [17.90, 24.14],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: bayRow(17.90, 24.14, 3, [RG, R1, R2, [10.15, 11.95]], {doorIdx: 0, margin: 0.45, winW: 1.00}),
      },
    ],
    extra: (tools, F) => {
      const off = frontOutFn(src, fKerk);
      drawCorniceAt(tools, F, 0.1, 5.8, 12.1, 12.7, C.stone, 3, undefined, off(2.9));
      drawCorniceAt(tools, F, 6.25, 11.50, 7.5, 8.05, C.stone, 4, undefined, off(8.8));
      slab(tools, F.f, 8.85, 8.1, 1.55, 1.45, 0.85, C.stone, off(8.85) - 0.35);
      // #130 white ground shopframe bar + curved bell gable
      slab(tools, F.f, 14.75, 2.75, 5.95, 0.30, 0.22, C.stone, off(14.75) - 0.08);
      drawGableTrimAt(tools, F, 14.75, 8.2, 4.4, 11.5, C.stone, true, off(14.75));
      drawCorniceAt(tools, F, 18.0, 24.05, 12.8, 13.5, C.stone, 4, undefined, off(21.0));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fKerk],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 14.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
