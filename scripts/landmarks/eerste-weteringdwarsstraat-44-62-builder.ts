import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './eerste-weteringdwarsstraat-44-62-footprints.json';
import {
  C,
  defaultWeteringZone,
  DOOR,
  drawCorniceAt,
  drawJulietRailAt,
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
 * Eerste Weteringdwarsstraat 44-62 (7 pands):
 * #44 historic brown-brick house with porch, #48 concrete-banded shopfront, #50-52 red-brick
 * block with white Holland Center shopfront fascia, #54 dark garage entry, #56 low Galerij
 * cottage, #60 1929 stone-banded front with Juliet rails, and #62 brown-brick townhouse.
 */
export function buildEersteWeteringdwarsstraat4462(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // North front along Eerste Weteringdwarsstraat (#62 -> #60 -> #56 -> #54 -> #50-52 -> #48 -> #44, E to W)
  const fEerste: Front = {
    tag: 'w01-13',
    a: [51.71, 3.19],
    b: [-1.61, -9.27],
    n: norm2(0.223, -0.975),
    ownEdge: true,
    segs: [
      // Eerste Weteringdwarsstraat 62 (p6, s 0..6.55, yt=10.56)
      shopSeg(0, 6.55, [[3.25, C.charcoal], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, shopCols: 2, winW: 0.98,
      }),
      // Eerste Weteringdwarsstraat 60 (p5, s 6.55..14.70, yt=13.82)
      houseSeg(6.55, 14.70, [[3.25, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: [0.55, 2.95], doorY: [0.20, 2.95], winW: 1.15,
      }),
      // Eerste Weteringdwarsstraat 56 (p4, s 14.70..23.00, yt=8.86): Galerij cottage
      shopSeg(14.70, 23.00, [[3.25, C.red], [99, C.brick]], [R1], {
        nBays: 3, doorIdx: 2, shopCols: 3, winW: 1.05,
      }),
      // Eerste Weteringdwarsstraat 54 (p3, s 23.00..31.20, yt=15.21)
      shopSeg(23.00, 31.20, [[3.25, C.charcoal], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, shopCols: 3, winW: 1.10,
      }),
      // Eerste Weteringdwarsstraat 50-52 (p2, s 31.20..39.45, yt=13.22)
      shopSeg(31.20, 39.45, [[3.35, C.stone], [99, C.red]], [R1, R2, R3], {
        nBays: 4, doorIdx: 3, shopCols: 4, winW: 1.05,
      }),
      // Eerste Weteringdwarsstraat 48 (p1, s 39.45..48.45, yt=12.91..14.71)
      {
        s: [39.45, 48.45],
        bands: [[3.35, C.stone], [99, C.red]],
        wins: [
          {s: 43.95, w: 6.20, y: [0.30, 2.95], o: SHOP(4, C.dark)},
          {s: 43.95, w: 6.20, y: [4.25, 6.75], o: RIBBON(4, 1)},
          {s: 43.95, w: 6.20, y: [7.65, 9.75], o: RIBBON(4, 1)},
          {s: 43.95, w: 6.20, y: [10.45, 12.15], o: RIBBON(4, 1)},
        ],
      },
      // Eerste Weteringdwarsstraat 44 (p0, s 48.45..54.76, st=13.39)
      houseSeg(48.45, 54.76, [[3.25, C.stone], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: [0.65, 2.95], doorY: [0.20, 2.95], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEerste);
      withSink(0.24, () => {
        drawCorniceAt(tools, F, 0.25, 6.35, 9.95, 10.50, C.stone, 3, undefined, fl(3.25));
        for (const sJ of [8.10, 10.60, 13.15]) {
          drawJulietRailAt(tools, F, sJ, 4.30, 1.15, C.charcoal, fl(sJ));
        }
        drawCorniceAt(tools, F, 6.75, 14.50, 13.10, 13.75, C.stone, 4, undefined, fl(10.60));
        slab(tools, F.f, 18.85, 3.10, 7.60, 0.34, 0.22, C.stone, fl(18.85) - 0.06);
        drawCorniceAt(tools, F, 14.90, 22.80, 8.25, 8.80, C.stone, 4, undefined, fl(18.85));
        drawCorniceAt(tools, F, 23.20, 31.00, 14.45, 15.10, C.stone, 4, undefined, fl(27.10));
        slab(tools, F.f, 35.30, 3.15, 7.80, 0.42, 0.26, C.stone, fl(35.30) - 0.06);
        slab(tools, F.f, 35.30, 7.15, 7.80, 0.22, 0.16, C.stone, fl(35.30) - 0.06);
        slab(tools, F.f, 35.30, 10.05, 7.80, 0.22, 0.16, C.stone, fl(35.30) - 0.06);
        drawCorniceAt(tools, F, 31.40, 39.25, 12.60, 13.18, C.stone, 4, undefined, fl(35.30));
        for (const yB of [7.10, 10.05]) slab(tools, F.f, 43.95, yB, 8.20, 0.22, 0.16, C.stone, fl(43.95) - 0.06);
        drawCorniceAt(tools, F, 48.65, 54.55, 12.75, 13.35, C.stone, 3, undefined, fl(51.60));
      });
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fEerste]),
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
