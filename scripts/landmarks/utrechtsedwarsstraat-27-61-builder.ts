import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './utrechtsedwarsstraat-27-61-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawCorniceAt,
  drawGableTrimAt,
  frontOutFn,
  norm2,
  prepareEnsembleShellCustom,
  R1,
  R2,
  RG,
  RIBBON,
  SHOP,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Utrechtsedwarsstraat 27-61 (11 pands):
 * Full 71 m residential & workshop street front: #27-29 1936 apartments, #33-35 1997 brick infill
 * with wide garage door, #37 narrow grey spout gable, #39-#45 historic brick & charcoal houses,
 * #47-49 low brick workshop, #51, #57-59 1984 canted bays, and #61 brick house.
 */
export function buildUtrechtsedwarsstraat2761(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShellCustom(source as unknown as MultiPandSrc, {levelGround: true, snapTol: false});

  // Utrechtsedwarsstraat 27 -> 61 (W -> E)
  const fUtrDw: Front = {
    tag: 'w01-163',
    a: [-31.66, 18.07],
    b: [36.41, -2.78],
    n: norm2(20.85, 68.07),
    ownEdge: true,
    segs: [
      // #27-29 (1010, s 0..11.94, yt=14.02)
      {
        s: [0, 11.94],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: bayRow(0, 11.94, 5, [[0.35, 2.85], R1, R2, [10.35, 12.15]], {doorIdx: [1, 3], margin: 0.60, winW: 1.15}),
      },
      // #33-35 (1015, s 11.94..18.91, yt=9.17..11.84): 1997 ochre/stone infill with garage
      {
        s: [11.94, 18.91],
        bands: [[3.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 14.55, w: 3.45, y: [0.15, 2.75], o: SHOP(1, C.dark)},
          ...bayRow(11.94, 18.91, 2, [R1, R2], {margin: 0.70, winW: 1.55, sashO: RIBBON(2, 1)}),
        ],
      },
      // #37 (1016, s 18.91..23.05, st=6.62, yt=10.66): narrow grey spout gable
      {
        s: [18.91, 23.05],
        bands: [[99, C.plinth]],
        wins: [
          {s: 19.75, w: 0.85, y: [0.20, 2.65], o: DOOR(C.dark)},
          {s: 21.55, w: 1.15, y: [0.45, 2.65], o: SHOP(1, C.dark)},
          ...bayRow(18.91, 23.05, 2, [R1], {margin: 0.45, winW: 1.05}),
        ],
      },
      // #39 (1013, s 23.05..27.42, yt=9.37)
      {
        s: [23.05, 27.42],
        bands: [[99, C.red]],
        wins: bayRow(23.05, 27.42, 2, [RG, R1], {doorIdx: 0, margin: 0.45, winW: 1.05}),
      },
      // #41 (1014, s 27.42..31.24, yt=12.38)
      {
        s: [27.42, 31.24],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: bayRow(27.42, 31.24, 2, [[0.35, 2.85], R1, R2], {doorIdx: 1, margin: 0.40, winW: 0.95}),
      },
      // #43 (8516, s 31.24..35.13, yt=12.92)
      {
        s: [31.24, 35.13],
        bands: [[99, C.charcoal]],
        wins: bayRow(31.24, 35.13, 2, [RG, R1, R2], {doorIdx: 0, margin: 0.40, winW: 0.95}),
      },
      // #45 (8512, s 35.13..40.07, yt=12.89)
      {
        s: [35.13, 40.07],
        bands: [[99, C.brick]],
        wins: bayRow(35.13, 40.07, 2, [RG, R1, R2], {doorIdx: 1, margin: 0.50, winW: 1.05}),
      },
      // #47-49 (8513, s 40.07..47.42, yt=9.67)
      {
        s: [40.07, 47.42],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: bayRow(40.07, 47.42, 3, [[0.35, 2.85], R1, [7.20, 8.85]], {doorIdx: 0, margin: 0.55, winW: 1.15}),
      },
      // #51 (8514, s 47.42..52.52, yt=9.38)
      {
        s: [47.42, 52.52],
        bands: [[99, C.red]],
        wins: bayRow(47.42, 52.52, 2, [RG, R1], {doorIdx: 1, margin: 0.50, winW: 1.10}),
      },
      // #57-59 (8606, s 52.52..65.05, yt=11.72): 1984 brick with canted bay rhythm
      {
        s: [52.52, 65.05],
        bands: [[99, C.brick]],
        wins: bayRow(52.52, 65.05, 5, [RG, R1, R2], {doorIdx: [1, 3], margin: 0.65, winW: 1.15}),
      },
      // #61 (8527, s 65.05..71.22, st=9.75, yt=13.71)
      {
        s: [65.05, 71.22],
        bands: [[99, C.stone]],
        wins: bayRow(65.05, 71.22, 3, [RG, R1, R2], {doorIdx: 0, margin: 0.50, winW: 1.05}),
      },
    ],
    extra: (tools, F) => {
      const fu = frontOutFn(src, fUtrDw);
      drawCorniceAt(tools, F, 0.20, 11.85, 13.30, 13.90, C.stone, 5, undefined, fu(6.0));
      drawGableTrimAt(tools, F, 20.98, 6.62, 3.30, 10.55, C.stone, true, fu(20.98));
      drawCorniceAt(tools, F, 23.15, 27.35, 8.75, 9.25, C.stone, 2, undefined, fu(25.2));
      drawCorniceAt(tools, F, 27.50, 31.15, 11.70, 12.25, C.stone, 2, undefined, fu(29.3));
      drawCorniceAt(tools, F, 31.35, 35.05, 12.20, 12.80, C.stone, 2, undefined, fu(33.2));
      drawCorniceAt(tools, F, 35.25, 39.95, 12.20, 12.80, C.stone, 2, undefined, fu(37.6));
      drawCorniceAt(tools, F, 40.20, 47.30, 9.05, 9.55, C.stone, 3, undefined, fu(43.7));
      drawCorniceAt(tools, F, 47.55, 52.40, 8.75, 9.25, C.stone, 2, undefined, fu(50.0));
      drawCorniceAt(tools, F, 52.65, 64.95, 11.00, 11.60, C.stone, 0, undefined, fu(58.8));
      drawCorniceAt(tools, F, 65.15, 71.10, 9.15, 9.68, C.stone, 3, undefined, fu(68.1));
    },
  };

  // #27 west courtyard alley flank (1010)
  const fWest27: Front = {
    tag: 'w01-163-west',
    a: [-35.76, 4.58],
    b: [-31.66, 18.07],
    n: norm2(-0.957, 0.290),
    ownEdge: true,
    segs: [
      {
        s: [0, 14.10],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: bayRow(0, 14.10, 4, [[0.35, 2.85], R1, R2], {margin: 0.95, winW: 1.15}),
      },
    ],
  };

  // Party walls against #786 north (w.n[1] < -0.8 && w.cz < -10) and #63 east (w.n[0] > 0.8 && w.cx > 33)
  const {isPlain, zoneForWall} = defaultCanalZone(
    src,
    w => (w.n[1] < -0.8 && w.cz < -10) || (w.n[0] > 0.8 && w.cx > 33),
  );

  buildHandBlock(b, {
    src: src as never,
    fronts: [fUtrDw, fWest27],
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
