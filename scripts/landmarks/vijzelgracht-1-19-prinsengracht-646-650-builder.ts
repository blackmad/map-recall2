import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './vijzelgracht-1-19-prinsengracht-646-650-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawAwningAt,
  drawCorniceAt,
  drawDormerAt,
  drawGableTrimAt,
  drawOrielAt,
  drawSpeklagenAt,
  drawStepGableAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  R1,
  R2,
  RG,
  SASH,
  SHOP,
  shopSeg,
  type MultiPandSrc,
} from './ah03-ne-kit';

/**
 * Vijzelgracht 1-19 & Prinsengracht 646-650 (11 pands):
 * Prinsengracht/Vijzelgracht corner (#646-650 & Vijzelgracht 1-5) with red awnings and dormers,
 * historic Vijzelgracht 7-11 bell & cornice gables, #13 stepped-gable house with Palladian arched
 * attic window, twin stuccoed neck-gable #15-17 shopfronts, and #19 / Noorderstraat 1-3 brick
 * corner with horizontal stone bands and 1st-floor erker.
 */
export function buildVijzelgracht119Prinsengracht646650(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // West Vijzelgracht commercial & gable street front (N->S: #1 -> #3-5 -> #7 -> #9-11 -> #13 -> #15 -> #17 -> #19)
  const fVijzel: Front = {
    tag: 'w01-283',
    a: [-6.84, -21.13],
    b: [-16.87, 24.06],
    n: norm2(-0.9760, -0.2200),
    ownEdge: true,
    segs: [
      // Vijzelgracht 1 (s 0..5.34, y=1971, yt=15.41, step=10.42..11.18)
      shopSeg(0.00, 5.34, [[3.25, C.walnut], [99, C.red]], [[4.10, 6.45], [7.20, 9.35]], {
        nUpper: 2, sideDoorS: 0.90, shopY: [0.25, 2.95],
      }),
      // Vijzelgracht 3-5 (s 5.34..13.37, y=1971, yt=14.10..14.85)
      shopSeg(5.34, 13.37, [[3.25, C.charcoal], [99, C.brick]], [[4.10, 6.45], [7.20, 9.35], [10.05, 11.45]], {
        nUpper: 3, sideDoorS: 6.20, shopY: [0.25, 2.95],
      }),
      // Vijzelgracht 7 (s 13.37..19.69, y=1769, yt=13.92, step=11.52): red-brown brick bell gable
      shopSeg(13.37, 19.69, [[3.25, C.walnut], [99, C.red]], [[4.10, 6.50], [7.30, 9.45]], {
        nUpper: 3, sideDoorS: 14.20, shopY: [0.25, 2.95], winW: 0.95,
      }),
      // Vijzelgracht 9-11 (s 19.69..26.31, y=1678, yt=10.57, step=7.97..8.89): 2-bay cornice + 3-bay neck gable
      shopSeg(19.69, 22.80, [[3.15, C.charcoal], [99, C.brick]], [[3.95, 6.10], [6.75, 8.35]], {
        nUpper: 2, shopY: [0.25, 2.85], winW: 0.90,
      }),
      shopSeg(22.80, 26.31, [[3.15, C.charcoal], [99, C.brick]], [[3.95, 6.10], [6.75, 8.35]], {
        nUpper: 3, shopY: [0.25, 2.85], winW: 0.72,
      }),
      // Vijzelgracht 13 (s 26.31..30.95, y=1753, yt=13.55): stepped gable with dark shopfront & tripartite attic
      {
        s: [26.31, 30.95],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 28.63, w: 3.60, y: [0.25, 2.95], o: SHOP(3, C.dark)},
          ...bayRow(26.31, 30.95, 3, [[4.10, 6.85]], {margin: 0.45, winW: 0.95, sashO: SASH(2)}),
          {s: 28.63, w: 2.60, y: [8.15, 10.65], o: SASH(4)},
        ],
      },
      // Vijzelgracht 15-17 (s 30.95..41.46): twin white-stuccoed neck-gable shopfronts
      shopSeg(30.95, 35.65, [[3.10, C.charcoal], [99, C.stone]], [[3.95, 6.20], [6.95, 8.85]], {
        nUpper: 2, sideDoorS: 34.80, shopY: [0.25, 2.85], winW: 0.95,
      }),
      shopSeg(35.65, 41.46, [[3.10, C.charcoal], [99, C.stone]], [[3.95, 6.20], [6.95, 8.85]], {
        nUpper: 2, sideDoorS: 36.50, shopY: [0.25, 2.85], winW: 1.00,
      }),
      // Vijzelgracht 19 / Noorderstraat 1-3 (s 41.46..46.29, y=1968, yt=14.38, step=11.96)
      shopSeg(41.46, 46.29, [[3.35, C.stone], [99, C.red]], [[7.60, 9.85]], {
        nUpper: 3, shopY: [0.25, 3.00], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fVijzel);
      // Vijzelgracht 1 & 3-5 cornices, red awnings & dormers
      drawAwningAt(tools, F, 2.67, 3.05, 4.40, 0.95, C.red, fl(2.67));
      drawCorniceAt(tools, F, 0.15, 5.20, 9.85, 10.45, C.stone, 3, 2.67, fl(2.67));
      drawDormerAt(tools, F, 2.67, 11.40, 1.45, 1.35, 0.95, C.stone, C.flatRoof, fl(2.67) - 0.35);
      drawAwningAt(tools, F, 9.35, 3.05, 7.20, 0.95, C.red, fl(9.35));
      drawCorniceAt(tools, F, 5.45, 13.25, 11.15, 11.75, C.stone, 4, 9.35, fl(9.35));
      // Vijzelgracht 7 red awning & bell gable
      drawAwningAt(tools, F, 16.53, 3.05, 5.40, 0.95, C.red, fl(16.53));
      drawGableTrimAt(tools, F, 16.53, 10.65, 4.40, 13.75, C.stone, true, fl(16.53));
      // Vijzelgracht 9-11 red awnings, cornice & neck gable
      drawAwningAt(tools, F, 23.00, 2.95, 5.80, 0.95, C.red, fl(23.00));
      drawCorniceAt(tools, F, 19.75, 22.75, 8.45, 8.95, C.stone, 2, 21.25, fl(21.25));
      drawGableTrimAt(tools, F, 24.55, 8.55, 3.00, 10.45, C.stone, true, fl(24.55));
      // Vijzelgracht 13 stepped gable coping + arched stone hood band
      drawCorniceAt(tools, F, 26.40, 30.85, 7.35, 7.75, C.stone, 0, undefined, fl(28.63));
      drawStepGableAt(tools, F, 28.63, 10.85, 4.20, 13.45, C.brick, 4, fl(28.63));
      // Vijzelgracht 15-17 twin neck gables
      drawAwningAt(tools, F, 33.30, 2.95, 3.80, 0.75, C.charcoal, fl(33.30));
      drawGableTrimAt(tools, F, 33.30, 9.35, 3.60, 11.85, C.stone, true, fl(33.30));
      drawAwningAt(tools, F, 38.55, 2.95, 4.40, 0.75, C.charcoal, fl(38.55));
      drawGableTrimAt(tools, F, 38.55, 9.35, 4.00, 12.25, C.stone, true, fl(38.55));
      // Vijzelgracht 19 stone horizontal bands, 1st-floor erker & cornice
      drawSpeklagenAt(tools, F, 41.55, 46.20, [7.20, 10.15], C.stone, fl(43.87));
      drawOrielAt(tools, F, 43.87, 4.05, 7.05, 2.25, 0.65, C.stone, C.dark, fl(43.87));
      drawCorniceAt(tools, F, 41.55, 46.20, 11.45, 12.00, C.stone, 3, undefined, fl(43.87));
    },
  };

  // North Prinsengracht canal front (E->W: #650 -> #648 -> #646 -> Vijzelgracht 1 return)
  const fPrinsen: Front = {
    tag: 'w02-13',
    a: [17.64, -15.44],
    b: [-6.75, -21.11],
    n: norm2(0.2263, -0.9740),
    ownEdge: true,
    segs: [
      // Prinsengracht 650 (s 0..5.24, y=1725, yt=14.30, step=9.63)
      houseSeg(0.00, 5.24, [[1.35, C.plinth], [99, C.red]], [[4.55, 6.85], [7.45, 9.25]], {
        nBays: 3, doorIdx: 2, groundY: [1.55, 3.85], doorY: [1.45, 3.85], winW: 0.90,
      }),
      // Prinsengracht 648 (s 5.24..10.67, y=1971, yt=9.82)
      houseSeg(5.24, 10.67, [[1.25, C.plinth], [99, C.brick]], [[4.35, 6.65], [7.35, 9.15]], {
        nBays: 3, doorIdx: 2, groundY: [1.45, 3.70], doorY: [1.35, 3.70], winW: 0.95,
      }),
      // Prinsengracht 646 (s 10.67..16.05, y=1971, yt=10.89)
      houseSeg(10.67, 16.05, [[1.25, C.plinth], [99, C.brick]], [[4.35, 6.65], [7.35, 9.15]], {
        nBays: 3, doorIdx: 0, groundY: [1.45, 3.70], doorY: [1.35, 3.70], winW: 0.95,
      }),
      // Vijzelgracht 1 Prinsengracht front (s 16.05..25.04, y=1971, yt=11.18)
      shopSeg(16.05, 25.04, [[3.25, C.walnut], [99, C.red]], [[4.10, 6.55], [7.35, 9.45]], {
        nUpper: 4, sideDoorS: 17.00, shopY: [0.25, 2.95], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fPrinsen);
      drawStoopAt(tools, F, 4.25, 1.35, 1.25, 0.95, true, fl(4.25));
      drawGableTrimAt(tools, F, 2.62, 9.75, 3.80, 13.85, C.stone, true, fl(2.62));
      drawStoopAt(tools, F, 9.55, 1.35, 1.15, 0.95, true, fl(9.55));
      drawCorniceAt(tools, F, 5.35, 10.55, 9.35, 9.80, C.stone, 3, undefined, fl(7.95));
      drawDormerAt(tools, F, 7.95, 10.45, 1.35, 1.25, 0.90, C.stone, C.flatRoof, fl(7.95) - 0.35);
      drawStoopAt(tools, F, 11.75, 1.35, 1.15, 0.95, true, fl(11.75));
      drawCorniceAt(tools, F, 10.75, 15.95, 9.35, 9.80, C.stone, 3, undefined, fl(13.36));
      drawDormerAt(tools, F, 13.36, 10.45, 1.35, 1.25, 0.90, C.stone, C.flatRoof, fl(13.36) - 0.35);
      drawAwningAt(tools, F, 21.15, 3.05, 6.80, 0.90, C.red, fl(21.15));
      drawCorniceAt(tools, F, 16.15, 24.90, 10.35, 10.95, C.stone, 4, undefined, fl(20.55));
      drawDormerAt(tools, F, 18.80, 11.65, 1.45, 1.35, 0.95, C.stone, C.flatRoof, fl(18.80) - 0.35);
      drawDormerAt(tools, F, 22.80, 11.65, 1.45, 1.35, 0.95, C.stone, C.flatRoof, fl(22.80) - 0.35);
    },
  };

  // South Noorderstraat front (W->E: #1-3 west/bay/east -> #7)
  const fNoorder: Front = {
    tag: 'w03-192',
    a: [-16.85, 23.93],
    b: [9.04, 29.56],
    n: norm2(-0.2124, 0.9772),
    ownEdge: true,
    segs: [
      // Noorderstraat 1-3 west wing (s 0..7.05, y=1968, yt=12.01)
      houseSeg(0.00, 7.05, [[1.25, C.plinth], [99, C.red]], [[4.30, 6.75], [7.55, 9.75]], {
        nBays: 3, groundY: [1.45, 3.65], winW: 1.00,
      }),
      // Noorderstraat 1-3 projecting bay (s 7.06..9.44, d=+1.20, yt=10.28)
      houseSeg(7.06, 9.44, [[1.25, C.plinth], [99, C.red]], [[4.30, 6.75], [7.55, 9.45]], {
        nBays: 1, groundY: [1.45, 3.65], winW: 0.95,
      }),
      // Noorderstraat 1-3 east wing (s 9.45..15.53, y=1968, yt=12.14)
      houseSeg(9.45, 15.53, [[1.25, C.plinth], [99, C.red]], [[4.30, 6.75], [7.55, 9.75]], {
        nBays: 2, doorIdx: 0, groundY: [1.45, 3.65], doorY: [1.35, 3.65], winW: 1.00,
      }),
      // Noorderstraat 7 / Vijzelgracht 17 wing (s 15.53..26.49, y=1718, yt=10.32)
      houseSeg(15.53, 26.49, [[99, C.brick]], [[3.95, 6.30], [7.05, 9.15]], {
        nBays: 4, doorIdx: 1, groundY: [0.85, 3.25], doorY: [0.25, 3.25], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNoorder);
      drawStoopAt(tools, F, 11.20, 1.55, 1.12, 0.95, true, fl(11.20));
      drawCorniceAt(tools, F, 0.15, 6.95, 11.20, 11.80, C.stone, 3, undefined, fl(3.50));
      drawCorniceAt(tools, F, 7.15, 9.35, 9.65, 10.15, C.stone, 1, undefined, fl(8.25));
      drawCorniceAt(tools, F, 9.55, 15.40, 11.20, 11.80, C.stone, 3, undefined, fl(12.50));
      drawCorniceAt(tools, F, 15.65, 26.35, 9.55, 10.10, C.stone, 4, undefined, fl(21.00));
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fVijzel, fPrinsen, fNoorder]),
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
