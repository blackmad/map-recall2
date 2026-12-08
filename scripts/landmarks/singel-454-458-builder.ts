import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './singel-454-458-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStepGableAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  SHOP,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Singel 454-458 (3 pands):
 * #454 1725 brown brick canal house with stoop & diamond-lattice door transom, #456 1607
 * stepped-gable shopfront house with speklagen & fascia band, and #458 cream plastered Haussmann
 * corner house with carved south alley portal.
 */
export function buildSingel454458(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fSingel: Front = {
    tag: 'w02-50',
    a: [11.19, -0.46],
    b: [2.17, -11.35],
    n: norm2(0.7680, -0.6400),
    ownEdge: true,
    segs: [
      // #458 (p2, s 0..4.46, yt=10.96)
      {
        s: [0, 4.46],
        bands: [[3.55, C.charcoal], [99, C.stone]],
        wins: [
          {s: 2.23, w: 3.10, y: [0.20, 2.95], o: SHOP(3)},
          ...bayRow(0, 4.46, 2, [R1, R2], {margin: 0.45, winW: 0.95}),
        ],
      },
      // #456 (p1, s 4.46..9.23, st=9.06, yt=13.22): 1607 stepped gable + speklagen
      {
        s: [4.46, 9.23],
        bands: [[99, C.brick]],
        wins: [
          {s: 5.55, w: 0.95, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 7.55, w: 2.05, y: [0.25, 2.85], o: SHOP(2)},
          ...bayRow(4.46, 9.23, 2, [[4.65, 6.75], [7.35, 8.75]], {margin: 0.55, winW: 1.05}),
        ],
      },
      // #454 (p0, s 9.23..14.13, st=12.48, yt=17.22)
      {
        s: [9.23, 14.13],
        bands: [[1.65, C.plinth], [99, C.brick]],
        wins: bayRow(9.23, 14.13, 2, [[1.85, 4.05], R1, R2, [10.35, 11.95]], {doorIdx: 1, margin: 0.55, winW: 1.15}),
      },
    ],
    extra: (tools, F) => {
      const fs = frontOutFn(src, fSingel);
      drawCorniceAt(tools, F, 0.10, 4.40, 10.30, 10.90, C.stone, 2, undefined, fs(2.23));
      drawAwningAt(tools, F, 6.84, 3.25, 4.50, 0.25, C.charcoal, fs(6.84));
      drawSpeklagenAt(tools, F, 4.55, 9.15, [4.25, 6.85], C.stone, fs(6.84));
      drawStepGableAt(tools, F, 6.84, 9.06, 4.30, 13.05, C.stone, 4, fs(6.84));
      drawStoopAt(tools, F, 12.90, 1.75, 1.50, 1.35, true, fs(12.90));
      drawGableTrimAt(tools, F, 11.68, 12.48, 4.20, 17.00, C.stone, true, fs(11.68));
    },
  };

  // #458 south alley flank (w01-140)
  const fAlley: Front = {
    tag: 'w01-140',
    a: [-2.57, 11.23],
    b: [10.62, 0.03],
    n: norm2(0.6474, 0.7621),
    ownEdge: true,
    segs: [
      {
        s: [0, 3.10],
        bands: [[1.65, C.plinth], [99, C.stone]],
        wins: bayRow(0, 3.10, 1, [[1.85, 4.15], R1, R2, R3], {margin: 0.55, winW: 1.15}),
      },
      {
        s: [7.82, 17.30],
        bands: [[1.65, C.plinth], [99, C.stone]],
        wins: bayRow(7.82, 17.30, 3, [[1.85, 4.15], R1, R2, R3], {doorIdx: 0, margin: 0.75, winW: 1.15}),
      },
    ],
    extra: (tools, F) => {
      const fa = frontOutFn(src, fAlley);
      drawCorniceAt(tools, F, 0.15, 3.00, 13.50, 14.05, C.stone, 2, undefined, fa(1.55));
      drawStoopAt(tools, F, 9.90, 1.75, 1.50, 1.35, true, fa(9.90));
      drawPortalAt(tools, F, 9.90, 1.65, 4.25, 1.65, C.stone, fa(9.90));
      drawCorniceAt(tools, F, 7.90, 17.20, 15.65, 16.35, C.stone, 5, undefined, fa(12.50));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fSingel, fAlley],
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
