import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './derde-weteringdwarsstraat-7-25-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawCorniceAt,
  drawSpeklagenAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareWeteringShell,
  R1,
  R2,
  RG_ST,
  RIBBON,
  type MultiPandSrc,
} from './ah03-sw-kit';

/**
 * Derde Weteringdwarsstraat 7-25 (10 pands):
 * - #7, #11, #13 (1670): historic 17th-c. weaver cottages with stone stoops, paired black doors & white sashes
 * - #9 (1889), #15 (1879): taller late-19th-c. brown-brick houses
 * - #17-21 (1886-1895): Eclectic 4-storey brick apartments with horizontal cream sandstone speklagen & wide windows
 * - #23 (1670) & #25 Heemskerkhofje (1898, W.J. Wagner): historic brown-brick courtyard entrance & gable.
 */
export function buildDerdeWeteringdwarsstraat725(_w: number, _d: number, b: BuildingTools) {
  const src = prepareWeteringShell(source as unknown as MultiPandSrc, true);

  // Entire south street front along Derde Weteringdwarsstraat (#7 West -> #25 East)
  const fDerde: Front = {
    tag: 'w01-191',
    a: [-41.54, -1.91],
    b: [38.97, 13.44],
    n: norm2(-0.1873, 0.9823),
    ownEdge: true,
    segs: [
      // #7 (175069, s 0..4.68, yt=8.32; s 4.68..8.16 is low wall yt=1.52)
      houseSeg(0.00, 4.68, [[1.05, C.plinth], [99, C.brick]], [[3.95, 6.25]], {
        nBays: 2, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.95,
      }),
      {s: [4.68, 8.16], bands: [[99, C.brick]], wins: []},
      // #9 (175068, s 8.16..16.36, yt=9.56..11.30)
      houseSeg(8.16, 10.71, [[1.05, C.plinth], [99, C.brick]], [[3.95, 6.25], [7.05, 8.85]], {
        nBays: 1, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 0.90,
      }),
      houseSeg(10.71, 16.36, [[1.05, C.plinth], [99, C.brick]], [[3.95, 6.25], [7.05, 9.15]], {
        nBays: 2, doorIdx: 0, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.05,
      }),
      // #11 (175078, s 16.36..24.51, yt=8.09)
      houseSeg(16.36, 24.51, [[1.15, C.plinth], [99, C.brick]], [[3.95, 6.25]], {
        nBays: 3, doorIdx: 0, groundY: [1.25, 3.25], doorY: [1.15, 3.25], winW: 1.05,
      }),
      // #13 (175067, s 24.51..32.73, yt=6.10..8.11)
      houseSeg(24.51, 26.86, [[1.05, C.plinth], [99, C.brick]], [[3.95, 5.45]], {
        nBays: 1, doorIdx: 0, groundY: [1.25, 3.25], doorY: [1.15, 3.25], winW: 0.90,
      }),
      houseSeg(26.86, 32.73, [[1.15, C.plinth], [99, C.brick]], [[3.95, 6.25]], {
        nBays: 2, doorIdx: 0, groundY: [1.25, 3.25], doorY: [1.15, 3.25], winW: 1.05,
      }),
      // #15 (175076, s 32.73..40.91, yt=12.02)
      houseSeg(32.73, 40.91, [[1.15, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [1.25, 3.25], doorY: [1.15, 3.25], winW: 1.05,
      }),
      // #17-21 (175077, 175075, 175074, s 40.91..65.58, yt=11.11..13.94): Eclectic speklagen flats
      {
        s: [40.91, 49.14],
        bands: [[1.05, C.plinth], [99, C.red]],
        wins: [
          {s: 42.15, w: 0.95, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 45.05, w: 1.65, y: [0.35, 2.75], o: RIBBON(2, 1)},
          {s: 47.90, w: 0.95, y: [0.20, 2.75], o: DOOR(C.dark)},
          ...bayRow(41.20, 48.85, 3, [[3.85, 6.25], [7.05, 9.25], [9.95, 11.45]], {margin: 0.45, winW: 1.35, sashO: RIBBON(2, 1)}),
        ],
      },
      {
        s: [49.14, 57.33],
        bands: [[1.05, C.plinth], [99, C.brick]],
        wins: [
          {s: 50.35, w: 0.95, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 53.25, w: 1.65, y: [0.35, 2.75], o: RIBBON(2, 1)},
          {s: 56.10, w: 0.95, y: [0.20, 2.75], o: DOOR(C.dark)},
          ...bayRow(49.45, 57.05, 3, [[3.85, 6.25], [7.05, 9.25], [9.75, 10.70]], {margin: 0.45, winW: 1.35, sashO: RIBBON(2, 1)}),
        ],
      },
      {
        s: [57.33, 65.58],
        bands: [[1.05, C.plinth], [99, C.red]],
        wins: [
          {s: 58.55, w: 0.95, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 61.45, w: 1.65, y: [0.35, 2.75], o: RIBBON(2, 1)},
          {s: 64.35, w: 0.95, y: [0.20, 2.75], o: DOOR(C.dark)},
          ...bayRow(57.65, 65.30, 3, [[3.85, 6.25], [7.05, 9.25], [9.75, 10.70]], {margin: 0.45, winW: 1.35, sashO: RIBBON(2, 1)}),
        ],
      },
      // #23 (175066, s 65.58..73.73, yt=8.20)
      houseSeg(65.58, 73.73, [[1.15, C.plinth], [99, C.brick]], [[3.95, 6.25]], {
        nBays: 3, doorIdx: 0, groundY: [1.25, 3.25], doorY: [1.15, 3.25], winW: 1.00,
      }),
      // #25 Heemskerkhofje (168279, s 73.73..81.96, yt=7.40..11.54)
      houseSeg(73.73, 79.80, [[1.10, C.plinth], [99, C.red]], [[3.95, 6.25]], {
        nBays: 2, doorIdx: 1, groundY: RG_ST, doorY: [0.20, 2.85], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fDerde);
      drawStoopAt(tools, F, 17.85, 2.25, 1.05, 0.95, true, fl(17.85));
      drawStoopAt(tools, F, 28.35, 2.15, 1.05, 0.95, true, fl(28.35));
      drawStoopAt(tools, F, 34.15, 2.05, 1.05, 0.95, true, fl(34.15));
      drawStoopAt(tools, F, 67.05, 2.05, 1.05, 0.95, true, fl(67.05));
      // Eclectic horizontal speklagen bands & cornices on #17-21
      drawSpeklagenAt(tools, F, 41.00, 65.45, [3.35, 6.60, 9.50], C.stone, fl(53.2));
      drawCorniceAt(tools, F, 41.00, 49.05, 11.70, 12.25, C.stone, 4, undefined, fl(45.0));
      drawCorniceAt(tools, F, 49.25, 65.45, 10.65, 11.15, C.stone, 6, undefined, fl(57.3));
      drawCorniceAt(tools, F, 32.85, 40.80, 11.30, 11.95, C.stone, 3, undefined, fl(36.8));
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fDerde]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 11.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
