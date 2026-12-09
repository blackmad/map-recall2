import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './prinsengracht-572-590-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawAwningAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
  drawPortalAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  SASH,
  SHOP,
  shopSeg,
  withSink,
  type MultiPandSrc,
} from './ah03-nw-kit';

/**
 * Prinsengracht 572-590 (10 pands):
 * Classic canal-house row from #590 charcoal corner at Weteringstraat west to #572 (Gemeentelijk
 * monument 205044, 1913) gallery house with wooden 1st-floor erker bay and triangular classical
 * fronton, returning south along Spiegelgracht.
 */
export function buildPrinsengracht572590(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // North canal front along Prinsengracht (#590 -> #572, E to W)
  const fPrinsen: Front = {
    tag: 'w03-13',
    a: [49.00, -5.90],
    b: [0.38, -17.27],
    n: norm2(-(-17.27 - -5.90), 0.38 - 49.00),
    ownEdge: true,
    segs: [
      // #590 charcoal corner (p9, s 0..4.41, yt=10.57/st10.15)
      shopSeg(0, 4.41, [[3.20, C.charcoal], [99, C.charcoal]], [R1, [7.25, 9.05]], {
        nBays: 2, doorIdx: 1, shopCols: 2, winW: 0.95,
      }),
      // #588 (p8, s 4.41..8.48, yt=10.21..12.10)
      houseSeg(4.41, 8.48, [[1.15, C.charcoal], [99, C.charcoal]], [R1, [7.25, 9.15]], {
        nBays: 2, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.95,
      }),
      // #586 red brick + wooden erker & red awning (p7, s 8.48..12.77, yt=10.33)
      {
        s: [8.48, 12.77],
        bands: [[1.05, C.stone], [99, C.red]],
        wins: [
          {s: 9.65, w: 1.85, y: [0.35, 3.05], o: SHOP(2, C.dark)},
          {s: 11.75, w: 0.90, y: [0.25, 3.05], o: DOOR(C.dark, true)},
          {s: 11.75, w: 0.95, y: [4.35, 6.75], o: {...SASH(2)}},
          ...bayRow(8.68, 12.57, 2, [[7.25, 9.15]], {margin: 0.35, winW: 0.95}),
        ],
      },
      // #584 (p6, s 12.77..15.94, st=8.21 on 12.77..14.11, st=9.00 on 14.32..15.94)
      houseSeg(12.77, 14.30, [[1.05, C.plinth], [99, C.brick]], [R1], {
        nBays: 1, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 0.85,
      }),
      houseSeg(14.30, 15.94, [[1.05, C.plinth], [99, C.brick]], [R1, [7.00, 8.45]], {
        nBays: 1, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 0.85,
      }),
      // #582 (p5, s 15.94..19.11, st=9.29 on 15.94..17.77, st=7.96 on 17.77..19.11)
      houseSeg(15.94, 17.77, [[1.05, C.plinth], [99, C.brick]], [R1, [7.00, 8.65]], {
        nBays: 1, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 0.85,
      }),
      houseSeg(17.77, 19.11, [[1.05, C.plinth], [99, C.brick]], [R1], {
        nBays: 1, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 0.82,
      }),
      // #580 (p4, s 19.11..25.28, st=12.25..12.60)
      houseSeg(19.11, 25.28, [[1.15, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 1, groundY: [1.15, 3.25], doorY: [0.95, 3.25], winW: 0.95,
      }),
      // #578 (p3, s 25.28..31.57, yt=11.38/st=9.89)
      houseSeg(25.28, 31.57, [[1.15, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [1.15, 3.25], doorY: [0.95, 3.25], winW: 0.95,
      }),
      // #576 (p2, s 31.57..37.92, yt=12.32 on 31.57..35.99, yt=10.78 on 35.99..37.92)
      houseSeg(31.57, 35.99, [[1.05, C.plinth], [99, C.brick]], [R1, R2, [9.90, 11.40]], {
        nBays: 2, doorIdx: 1, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.95,
      }),
      houseSeg(35.99, 37.92, [[1.05, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 1, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.85,
      }),
      // #574 (p1, s 37.92..44.10, yt=14.01/st=13.96)
      houseSeg(37.92, 44.10, [[1.15, C.charcoal], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: [1.15, 3.25], doorY: [0.95, 3.25], winW: 0.95,
      }),
      // #572 monument gallery house (p0, s 44.10..49.93, st=12.00, ridge=13.13)
      {
        s: [44.10, 49.93],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: [
          {s: 45.05, w: 0.90, y: [0.25, 3.05], o: DOOR(C.dark, true)},
          {s: 47.70, w: 3.10, y: [0.30, 3.05], o: SHOP(3, C.dark)},
          {s: 45.25, w: 0.95, y: [4.35, 6.75], o: {...SASH(2)}},
          {s: 48.75, w: 0.95, y: [4.35, 6.75], o: {...SASH(2)}},
          ...bayRow(44.30, 49.73, 3, [R2], {margin: 0.35, winW: 0.98}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fPrinsen);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 4.20, 9.50, 10.05, C.stone, 3, undefined, fl(2.2));
        drawPortalAt(tools, F, 5.45, 0.30, 3.25, 1.35, C.stone, fl(5.45));
        drawCorniceAt(tools, F, 4.60, 8.30, 9.55, 10.10, C.stone, 3, undefined, fl(6.4));
        // #586 projecting wooden bay (erker) & red ground awning
        drawOrielAt(tools, F, 9.55, 3.75, 6.80, 1.45, 0.55, C.stone, C.flatRoof, fl(9.55));
        drawAwningAt(tools, F, 9.55, 3.25, 1.85, 0.80, C.red, fl(9.55));
        drawCorniceAt(tools, F, 8.65, 12.60, 9.60, 10.15, C.stone, 3, undefined, fl(10.6));
        drawStoopAt(tools, F, 22.20, 1.75, 0.95, 0.85, true, fl(22.20));
        drawGableTrimAt(tools, F, 23.25, 12.25, 3.80, 16.95, C.stone, false, fl(23.25));
        drawStoopAt(tools, F, 26.35, 1.75, 0.95, 0.85, true, fl(26.35));
        drawCorniceAt(tools, F, 26.40, 31.40, 9.35, 9.85, C.stone, 4, undefined, fl(28.9));
        drawGableTrimAt(tools, F, 28.90, 9.90, 5.00, 14.05, C.stone, true, fl(28.90));
        drawStoopAt(tools, F, 42.90, 1.75, 0.95, 0.85, true, fl(42.90));
        drawGableTrimAt(tools, F, 41.00, 13.95, 3.70, 16.85, C.stone, false, fl(41.00));
        // #572 wooden erker bay, white cornice & triangular pediment (fronton)
        drawOrielAt(tools, F, 47.00, 3.85, 6.95, 1.65, 0.62, C.stone, C.flatRoof, fl(47.00));
        drawCorniceAt(tools, F, 44.30, 49.70, 11.40, 11.95, C.stone, 4, undefined, fl(47.0));
        drawGableTrimAt(tools, F, 47.00, 12.00, 5.20, 13.08, C.stone, false, fl(47.00));
      });
    },
  };

  // West flank along Spiegelgracht (#572 side, N to S)
  const fSpiegel: Front = {
    tag: 'w01-283',
    a: [-0.17, -17.40],
    b: [-6.57, 10.10],
    n: norm2(-(10.10 - -17.40), -6.57 - (-0.17)),
    ownEdge: true,
    segs: [
      houseSeg(0, 2.56, [[1.05, C.plinth], [99, C.red]], [R1, R2], {
        nBays: 1, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.30, 3.15], winW: 0.90,
      }),
      shopSeg(2.56, 18.49, [[3.20, C.charcoal], [99, C.red]], [R1, R2, R3], {
        nBays: 6, doorIdx: 2, shopCols: 4, winW: 1.00,
      }),
      houseSeg(18.49, 24.95, [[1.05, C.plinth], [99, C.brick]], [R1, R2, [9.90, 11.40]], {
        nBays: 3, doorIdx: 1, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 0.92,
      }),
      {
        s: [24.95, 28.24],
        bands: [[99, C.brick]],
        wins: [{s: 26.60, w: 1.15, y: [0.95, 2.75], o: {...SASH(2)}}],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSpiegel);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 2.75, 18.30, 14.15, 14.75, C.stone, 5, undefined, fl(10.5));
        drawCorniceAt(tools, F, 18.65, 24.75, 11.45, 11.95, C.stone, 3, undefined, fl(21.7));
      });
    },
  };

  // East flank on #590 facing Weteringstraat alley (S to N)
  const fEast: Front = {
    tag: 'w02-103',
    a: [44.80, 12.00],
    b: [49.00, -5.90],
    n: norm2(-(-5.90 - 12.00), 49.00 - 44.80),
    ownEdge: true,
    segs: [
      houseSeg(4.27, 11.64, [[1.05, C.charcoal], [99, C.charcoal]], [R1, R2], {
        nBays: 3, doorIdx: 1, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 0.92,
      }),
      houseSeg(11.64, 18.39, [[1.05, C.charcoal], [99, C.charcoal]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [1.05, 3.15], doorY: [0.25, 3.15], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEast);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 11.80, 18.20, 9.50, 10.05, C.stone, 3, undefined, fl(15.0));
      });
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fPrinsen, fSpiegel, fEast]),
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
