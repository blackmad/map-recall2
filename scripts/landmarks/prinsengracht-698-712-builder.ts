import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './prinsengracht-698-712-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawCorniceAt,
  drawDormerAt,
  drawGableTrimAt,
  drawPortalAt,
  drawStepGableAt,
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
  type MultiPandSrc,
} from './ah03-ne-kit';

/**
 * Prinsengracht 698-712 (8 pands):
 * Canal row running west from #712 to the Noorderdwarsstraat corner at #698: charcoal #710-712
 * with paired raised stoops, tall 1890 brick #708-H with stone portico, 1680 stepped-gable #706-H,
 * red-brick #704, #702-3 with terrace stoop, brown-brick #700A with twin flush doors flanking a
 * shopfront window, and deep charcoal 4-storey corner house #698.
 */
export function buildPrinsengracht698712(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, false);

  // North Prinsengracht canal front (E->W: #712 -> #710 -> #708-H -> #706-H -> #704 -> #702-3 -> #700A -> #698)
  const fPrinsen: Front = {
    tag: 'w01-13',
    a: [20.53, -4.95],
    b: [-16.62, -13.51],
    n: norm2(0.2245, -0.9745),
    ownEdge: true,
    segs: [
      // Prinsengracht 712 (s 0..4.10, y=1730, yt=14.11, step=10.34)
      houseSeg(0.00, 4.10, [[1.35, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 2, doorIdx: 1, groundY: [1.50, 3.80], doorY: [1.45, 3.80], winW: 1.00,
      }),
      // Prinsengracht 710 (s 4.10..8.24, y=1730, yt=13.86, step=10.24)
      houseSeg(4.10, 8.24, [[1.35, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: [1.50, 3.80], doorY: [1.45, 3.80], winW: 1.00,
      }),
      // Prinsengracht 708-H (s 8.24..13.01, y=1890, yt=15.71, step=15.17): brown brick 4-storey
      houseSeg(8.24, 13.01, [[1.35, C.plinth], [99, C.brick]], [R1, R2, R3, [12.90, 14.35]], {
        nBays: 2, doorIdx: 0, groundY: [1.50, 3.80], doorY: [1.45, 3.80], winW: 1.05,
      }),
      // Prinsengracht 706-H (s 13.42..18.58, y=1680, yt=14.32, step=9.42)
      houseSeg(13.42, 18.58, [[1.35, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: [1.50, 3.70], doorY: [1.45, 3.70], winW: 0.95,
      }),
      // Prinsengracht 704 (s 19.74..24.15, y=1800, yt=15.96, step=13.57)
      houseSeg(19.74, 24.15, [[1.35, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, groundY: [1.50, 3.75], doorY: [1.45, 3.75], winW: 1.00,
      }),
      // Prinsengracht 702-3 (s 25.35..28.77, y=1850, yt=14.15, step=11.74)
      houseSeg(25.35, 28.77, [[1.45, C.plinth], [99, C.brick]], [R1, R2, [9.75, 11.20]], {
        nBays: 2, doorIdx: 1, groundY: [1.60, 3.80], doorY: [1.55, 3.80], winW: 0.90,
      }),
      // Prinsengracht 700A (s 28.77..33.40, y=1680, yt=15.99, step=11.63): paired ground doors + attic
      {
        s: [28.77, 33.40],
        bands: [[99, C.brick]],
        wins: [
          {s: 29.45, w: 0.85, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 31.08, w: 1.65, y: [0.55, 2.75], o: SHOP(2, C.dark)},
          {s: 32.70, w: 0.85, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...bayRow(28.77, 33.40, 2, [[3.85, 6.70], [7.25, 9.35], [9.85, 11.10]], {winW: 1.25, sashO: SASH(2)}),
        ],
      },
      // Prinsengracht 698 (s 33.40..38.13, y=1680, yt=16.21, step=11.82): charcoal corner house
      houseSeg(33.40, 38.13, [[1.35, C.plinth], [99, C.charcoal]], [R1, R2, [9.75, 11.15]], {
        nBays: 2, doorIdx: 1, groundY: [1.50, 3.80], doorY: [1.45, 3.80], winW: 1.10,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fPrinsen);
      drawStoopAt(tools, F, 3.15, 1.25, 1.10, 0.85, true, fl(3.15));
      drawPortalAt(tools, F, 3.15, 1.40, 1.25, 2.55, C.stone, fl(3.15));
      drawCorniceAt(tools, F, 0.10, 4.00, 9.80, 10.25, C.stone, 2, undefined, fl(2.05));
      drawDormerAt(tools, F, 2.05, 10.80, 1.30, 1.25, 0.90, C.stone, C.flatRoof, fl(2.05) - 0.35);

      drawStoopAt(tools, F, 5.05, 1.25, 1.10, 0.85, true, fl(5.05));
      drawPortalAt(tools, F, 5.05, 1.40, 1.25, 2.55, C.stone, fl(5.05));
      drawCorniceAt(tools, F, 4.20, 8.15, 9.75, 10.20, C.stone, 2, undefined, fl(6.17));
      drawDormerAt(tools, F, 6.17, 10.75, 1.30, 1.25, 0.90, C.stone, C.flatRoof, fl(6.17) - 0.35);

      drawStoopAt(tools, F, 9.35, 1.25, 1.15, 0.85, true, fl(9.35));
      drawPortalAt(tools, F, 9.35, 1.40, 1.30, 2.55, C.stone, fl(9.35));
      drawCorniceAt(tools, F, 8.35, 12.90, 14.65, 15.10, C.stone, 3, undefined, fl(10.60));

      drawStoopAt(tools, F, 17.70, 1.25, 1.05, 0.85, true, fl(17.70));
      drawStepGableAt(tools, F, 16.00, 9.30, 3.40, 13.85, C.brick, 4, fl(16.00));

      drawStoopAt(tools, F, 20.80, 1.25, 1.05, 0.85, true, fl(20.80));
      drawCorniceAt(tools, F, 19.85, 22.70, 13.05, 13.50, C.stone, 2, undefined, fl(21.25));

      drawStoopAt(tools, F, 27.90, 1.35, 1.05, 0.85, true, fl(27.90));
      drawGableTrimAt(tools, F, 27.90, 11.45, 2.50, 13.85, C.stone, false, fl(27.90));

      drawCorniceAt(tools, F, 28.85, 33.30, 11.20, 11.60, C.stone, 3, undefined, fl(31.08));
      drawDormerAt(tools, F, 31.08, 12.10, 1.40, 1.25, 0.90, C.stone, C.flatRoof, fl(31.08) - 0.35);

      drawStoopAt(tools, F, 36.95, 1.25, 1.10, 0.85, true, fl(36.95));
      drawCorniceAt(tools, F, 33.50, 38.00, 11.35, 11.80, C.stone, 3, undefined, fl(35.75));
      drawDormerAt(tools, F, 35.75, 12.30, 1.35, 1.25, 0.90, C.stone, C.flatRoof, fl(35.75) - 0.35);
    },
  };

  // West Noorderdwarsstraat corner flank of #698 (s 0..4.45 & 5.95..11.49, yt=12.35)
  const fWest698: Front = {
    tag: 'w04-282',
    a: [-16.61, -13.57],
    b: [-19.13, -2.36],
    n: norm2(-0.9757, -0.2190),
    ownEdge: true,
    segs: [
      houseSeg(0.00, 4.45, [[3.55, C.stone], [99, C.charcoal]], [R1, R2], {
        nBays: 2, doorIdx: 1, groundY: [0.65, 3.25], doorY: [0.25, 3.25], winW: 1.10,
      }),
      houseSeg(5.95, 11.49, [[1.35, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: [1.55, 3.65], doorY: [1.45, 3.65], winW: 0.95,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWest698);
      drawCorniceAt(tools, F, 0.10, 4.35, 3.35, 3.70, C.stone, 2, undefined, fl(2.22));
    },
  };

  // East exposed brick flank of #712
  const fEast712: Front = {
    tag: 'w01-13',
    a: [17.94, 6.27],
    b: [20.54, -5.01],
    n: norm2(0.9745, 0.2245),
    ownEdge: true,
    segs: [
      houseSeg(0.80, 10.80, [[1.35, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, winW: 0.95,
      }),
    ],
  };

  // Courtyard rear fronts
  const fRear: Front = {
    tag: 'w05-193',
    a: [-19.16, -2.27],
    b: [17.81, 6.18],
    n: norm2(-0.2227, 0.9749),
    ownEdge: true,
    segs: [
      houseSeg(0.00, 4.07, [[99, C.brick]], [R1, R2, R3], {nBays: 2, winW: 0.95}),
      houseSeg(13.92, 17.42, [[99, C.red]], [R1, R2, R3], {nBays: 2, winW: 0.90}),
      houseSeg(25.14, 27.15, [[99, C.brick]], [R1, R2, R3], {nBays: 1, winW: 1.00}),
    ],
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fPrinsen, fWest698, fEast712, fRear]),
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
