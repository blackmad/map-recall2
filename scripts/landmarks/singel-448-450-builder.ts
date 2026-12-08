import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './singel-448-450-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawCorniceAt,
  drawGableTrimAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  SASH,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Singel 448-450 (2 pands):
 * #448 curved dark charcoal/stone-pilastered hall facade over rusticated dark stone ground floor
 * with paired walnut doors, and #450 brown brick corner house with south alley stoop & portal.
 */
export function buildSingel448450(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fSingel: Front = {
    tag: 'w01-50',
    a: [11.38, -1.02],
    b: [0.14, -14.23],
    n: norm2(0.7654, -0.6435),
    ownEdge: true,
    segs: [
      // #450 (p1, s 0..4.82, st=10.98, yt=16.31)
      {
        s: [0, 4.82],
        bands: [[3.35, C.plinth], [99, C.brick]],
        wins: bayRow(0, 4.82, 2, [[0.35, 2.85], R1, R2], {doorIdx: 0, margin: 0.55, winW: 1.05}),
      },
      // #448 (p0, s 4.82..17.35, yt=15.15): curved dark charcoal + rusticated dark base + pilasters
      {
        s: [4.82, 17.35],
        bands: [[3.95, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 11.08, w: 1.85, y: [0.25, 3.35], o: DOOR(C.walnut)},
          {s: 7.20, w: 1.45, y: [0.55, 3.05], o: SASH(2)},
          {s: 14.95, w: 1.45, y: [0.55, 3.05], o: SASH(2)},
          ...bayRow(4.82, 17.35, 3, [[4.65, 7.65], [8.35, 9.85]], {margin: 1.05, winW: 1.85, sashCols: 3}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fs = frontOutFn(src, fSingel);
      drawGableTrimAt(tools, F, 2.41, 10.98, 3.80, 16.05, C.stone, true, fs(2.41));
      // #448 sandstone pilaster piers & cornice
      for (const px of [5.35, 9.15, 13.00, 16.80]) {
        slab(tools, F.f, px, 4.05, 0.45, 6.20, 0.22, C.stone, fs(px) - 0.06);
      }
      drawCorniceAt(tools, F, 4.90, 17.25, 10.35, 11.05, C.frame, 6, undefined, fs(11.08));
    },
  };

  // #450 south alley flank (w03-140)
  const fSouth: Front = {
    tag: 'w03-140',
    a: [-4.84, 12.54],
    b: [11.38, -1.02],
    n: norm2(0.6413, 0.7673),
    ownEdge: true,
    segs: [
      {
        s: [0, 21.14],
        bands: [[1.65, C.plinth], [99, C.brick]],
        wins: bayRow(0, 21.14, 6, [[1.85, 4.05], R1, R2], {doorIdx: 3, margin: 0.95, winW: 1.15}),
      },
    ],
    extra: (tools, F) => {
      const fa = frontOutFn(src, fSouth);
      drawStoopAt(tools, F, 12.10, 1.85, 1.50, 1.35, true, fa(12.10));
    },
  };

  // #448 north church passage flank (w02-320)
  const fNorth: Front = {
    tag: 'w02-320',
    a: [-0.13, -14.02],
    b: [-10.54, 1.50],
    n: norm2(-0.6410, -0.7675),
    ownEdge: true,
    segs: [
      {
        s: [0, 17.85],
        bands: [[3.95, C.plinth], [99, C.charcoal]],
        wins: bayRow(0, 17.85, 5, [[0.55, 3.05], [4.65, 7.65], [8.35, 9.85]], {margin: 0.95, winW: 1.35, sashCols: 3}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fSingel, fSouth, fNorth],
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
