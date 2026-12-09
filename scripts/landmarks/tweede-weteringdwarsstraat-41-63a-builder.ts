import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './tweede-weteringdwarsstraat-41-63a-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawCorniceAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RIBBON,
  SASH,
  SHOP,
  shopSeg,
  slab,
  withSink,
  type MultiPandSrc,
} from './ah03-nw-kit';

/**
 * Tweede Weteringdwarsstraat 41-63A (8 pands):
 * #41-43 4-storey 19th-c. brick corner & stone-banded recessed portiek, #45 Peugeot garage workshop,
 * #47-57 curved interwar red & ochre brick apartment block with recessed ground garage, and #59-63A
 * 4-storey banded townhouses returning east.
 */
export function buildTweedeWeteringdwarsstraat4163a(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  // Close missing p5/p6 party seam so roof/ground perimeter does not leave a 34m open boundary loop
  src.surfaces.push({
    type: 'WallSurface',
    rings: [[[49.71, 14.03, 21.01], [49.71, 0, 21.01], [52.20, 0, 9.57], [52.19, 14.21, 9.61]]],
  });
  src.surfacePand.push(5);

  // South street front along Tweede Weteringdwarsstraat (#41 -> #63A, W to E)
  const fTweede: Front = {
    tag: 'w01-191',
    a: [-6.30, 9.91],
    b: [57.78, 22.68],
    n: norm2(-(22.68 - 9.91), 57.78 - (-6.30)),
    ownEdge: true,
    segs: [
      // #41 (p0, s 0..8.17, yt=13.79)
      houseSeg(0, 8.17, [[1.05, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 1, groundY: [0.95, 3.15], doorY: [0.25, 3.15], winW: 1.05,
      }),
      // #43 (p1, s 8.17..16.21, yt=13.69)
      houseSeg(8.17, 16.21, [[1.05, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 1, groundY: [1.10, 3.25], doorY: [0.95, 3.25], winW: 1.05,
      }),
      // #45 Peugeot workshop (p2, s 16.21..24.41, yt=13.03)
      {
        s: [16.21, 24.41],
        bands: [[3.20, C.charcoal], [99, C.brick]],
        wins: [
          {s: 17.35, w: 0.95, y: [0.20, 2.55], o: DOOR(C.dark)},
          {s: 21.15, w: 4.35, y: [0.15, 2.65], o: SHOP(4, C.dark)},
          ...bayRow(16.65, 24.00, 3, [R1, R2, R3], {margin: 0.40, winW: 1.25}),
        ],
      },
      // #47-49 curved interwar red brick + wide open garage entrance (p3, s 24.41..40.85, yt=11.70)
      {
        s: [24.41, 40.85],
        bands: [[3.05, C.concrete], [99, C.red]],
        wins: [
          {s: 29.10, w: 6.10, y: [0.15, 2.45], o: SHOP(5, C.dark)},
          {s: 34.45, w: 1.15, y: [0.20, 2.65], o: DOOR(C.dark)},
          {s: 38.20, w: 3.10, y: [0.35, 2.60], o: SHOP(3, C.dark)},
          ...bayRow(24.90, 32.30, 3, [R1, R2], {margin: 0.45, winW: 1.35, sashCols: 3}),
          ...bayRow(32.90, 40.40, 3, [R1, R2], {margin: 0.45, winW: 1.35, sashCols: 3}),
        ],
      },
      // #55-57 curved ochre brick (p4, s 40.85..49.01, yt=11.39)
      shopSeg(40.85, 49.01, [[3.10, C.red], [99, C.ochre]], [R1, R2], {
        nBays: 4, doorIdx: 1, shopCols: 3, winW: 1.15, upperOpts: {sashCols: 2},
      }),
      // #59 (p5, s 49.01..57.10, yt=14.03)
      houseSeg(49.01, 57.10, [[1.05, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 1, groundY: [1.05, 3.25], doorY: [0.95, 3.25], winW: 1.05,
      }),
      // #63 (p6, s 57.10..61.22, yt=14.22)
      houseSeg(57.10, 61.22, [[1.05, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, groundY: [1.05, 3.25], doorY: [0.30, 3.25], winW: 0.90,
      }),
      // #63A (p7, s 61.22..65.34, yt=14.39)
      houseSeg(61.22, 65.34, [[1.05, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 2, doorIdx: 1, groundY: [1.05, 3.25], doorY: [0.30, 3.25], winW: 0.90,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fTweede);
      withSink(0.24, () => {
        drawStoopAt(tools, F, 12.19, 1.85, 0.95, 0.85, true, fl(12.19));
        drawPortalAt(tools, F, 12.19, 0.95, 3.35, 1.75, C.stone, fl(12.19));
        drawSpeklagenAt(tools, F, 0.25, 16.00, [3.35, 6.55, 9.45], C.stone, fl(8.0));
        drawCorniceAt(tools, F, 0.25, 8.00, 12.80, 13.45, C.stone, 4, 4.08, fl(4.08));
        drawCorniceAt(tools, F, 8.35, 16.05, 12.75, 13.40, C.stone, 4, 12.19, fl(12.19));
        drawCorniceAt(tools, F, 16.40, 24.20, 12.25, 12.85, C.stone, 4, undefined, fl(20.30));
        // Interwar horizontal concrete/stone lintel bands on #47-57
        slab(tools, F.f, 32.60, 2.95, 16.10, 0.34, 0.14, C.stone, fl(32.60));
        slab(tools, F.f, 36.70, 6.60, 24.10, 0.24, 0.12, C.stone, fl(36.70));
        slab(tools, F.f, 36.70, 9.45, 24.10, 0.24, 0.12, C.stone, fl(36.70));
        drawCorniceAt(tools, F, 24.60, 48.80, 10.65, 11.15, C.stone, 0, undefined, fl(36.70));
        // #59-63A stone lintels, recessed portiek stoop & cornices
        drawStoopAt(tools, F, 53.05, 1.85, 0.95, 0.85, true, fl(53.05));
        drawPortalAt(tools, F, 53.05, 0.95, 3.35, 1.75, C.stone, fl(53.05));
        drawSpeklagenAt(tools, F, 49.20, 65.10, [3.35, 6.55, 9.45], C.stone, fl(57.1));
        drawCorniceAt(tools, F, 49.20, 56.95, 13.10, 13.75, C.stone, 4, 53.05, fl(53.05));
        drawCorniceAt(tools, F, 57.25, 65.15, 13.20, 13.85, C.stone, 4, undefined, fl(61.20));
      });
    },
  };

  // West flank along Weteringstraat (#41 return, N to S)
  const fWetering: Front = {
    tag: 'w06-283',
    a: [-2.43, -7.84],
    b: [-6.30, 9.91],
    n: norm2(-(9.91 - -7.84), -6.30 - (-2.43)),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.20],
        bands: [[99, C.brick]],
        wins: [{s: 2.60, w: 1.15, y: [1.00, 2.75], o: {...SASH(2)}}],
      },
      houseSeg(6.40, 18.17, [[1.05, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 4, doorIdx: 1, groundY: [0.95, 3.15], doorY: [0.25, 3.15], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWetering);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 6.65, 17.95, 12.80, 13.45, C.stone, 4, undefined, fl(12.2));
      });
    },
  };

  // East end return on #63A facing Vijzelgracht alley (S to N)
  const fEast: Front = {
    tag: 'w02-102',
    a: [57.78, 22.68],
    b: [60.26, 11.29],
    n: norm2(-(11.29 - 22.68), 60.26 - 57.78),
    ownEdge: true,
    segs: [
      houseSeg(0, 11.65, [[1.05, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 4, doorIdx: 2, groundY: [1.00, 3.15], doorY: [0.25, 3.15], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEast);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 11.40, 13.20, 13.85, C.stone, 4, undefined, fl(5.8));
      });
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fTweede, fWetering, fEast]),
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
