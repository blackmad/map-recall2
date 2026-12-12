import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './nicolaas-witsenkade-15-22-footprints.json';
import {
  bayRow,
  C,
  defaultDenTexZone,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerRowAt,
  drawOrielAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStepGableAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  orientFronts,
  pandColAt,
  prepareDenTexShell,
  RIBBON,
  SASH,
  type Col,
  type MultiPandSrc,
} from './ah07-east-kit';

const PAND_COLS: Col[] = [
  C.charcoal, // P0 8124 (#15)
  C.stone,    // P1 9083 (#16, cream/buff glazed brick)
  C.brick,    // P2 9084 (#17)
  C.brick,    // P3 9085 (#18)
  C.red,      // P4 9086 (#19)
  C.red,      // P5 0402 (#20)
  C.brick,    // P6 0403 (#21)
  C.brick,    // P7 0404 (#22)
];

/**
 * Nicolaas Witsenkade 15-22 (8 pands, 1873-1949):
 * - Eclectic & Neo-Renaissance Singelgracht mansions (#19-21 by G.J. Venemans, #22 by W. Langhout)
 * - Charcoal-painted #15 with bold white bands & cream/buff #16 with curved stone oriel and stepped gable peak
 * - Rusticated grey stone souterrains, raised stoops into arched portals, wrought-iron balconies & cornices.
 */
export function buildNicolaasWitsenkade1522(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  // South waterfront front along Nicolaas Witsenkade (#15 West -> #22 East)
  const fSouth: Front = {
    tag: 'w01-185',
    a: [-27.18, 6.31],
    b: [25.34, 11.60],
    n: norm2(-0.100, 0.995),
    ownEdge: true,
    segs: [
      // P0 #15 (8124, s 0..6.53, yt=16.82): charcoal-painted with white bands
      {
        s: [0.00, 6.53],
        bands: [[1.45, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 1.25, w: 0.98, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.dark}},
          {s: 3.25, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 5.25, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 3.25, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          {s: 5.25, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(0.35, 6.20, 3, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.20, 15.05]], {margin: 0.40, winW: 1.05}),
        ],
      },
      // P1 #16 (9083, s 6.52..13.08, yt=16.83): cream/buff masonry with curved erker & stepped gable
      {
        s: [6.52, 13.08],
        bands: [[1.45, C.plinth], [99, C.stone]],
        wins: [
          {s: 7.80, w: 1.15, y: [1.75, 3.85], o: SASH(2)},
          {s: 9.80, w: 1.15, y: [1.75, 3.85], o: SASH(2)},
          {s: 11.80, w: 0.98, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          {s: 7.80, w: 1.05, y: [0.28, 1.22], o: RIBBON(2, 1)},
          {s: 9.80, w: 1.05, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(6.85, 12.75, 3, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.20, 15.05]], {margin: 0.40, winW: 1.05}),
        ],
      },
      // P2 #17 (9084, s 13.08..19.61, yt=17.16)
      {
        s: [13.08, 19.61],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 14.35, w: 0.98, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          {s: 16.35, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 18.35, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 16.35, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          {s: 18.35, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(13.40, 19.30, 3, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.20, 15.10]], {margin: 0.40, winW: 1.05}),
        ],
      },
      // P3 #18 (9085, s 19.61..26.21, pieces [19.61..21.54] yt=14.00, [21.54..26.21] yt=16.89)
      {
        s: [19.61, 21.54],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 20.58, w: 0.96, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          ...bayRow(19.61, 21.54, 1, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25]], {margin: 0.30, winW: 0.95}),
        ],
      },
      {
        s: [21.54, 26.21],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 22.75, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 24.95, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 22.75, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          {s: 24.95, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(21.54, 26.21, 2, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.20, 15.05]], {margin: 0.40, winW: 1.05}),
        ],
      },
      // P4 #19 (9086, s 26.21..32.73, STEP pieces [26.21..28.03] yt=14.5, [28.03..30.45] yt=13.95, [30.45..32.73] yt=12.04)
      {
        s: [26.21, 28.03],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: [
          {s: 27.12, w: 0.90, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          ...bayRow(26.21, 28.03, 1, [[4.55, 6.85], [7.65, 9.75], [10.35, 11.75]], {margin: 0.28, winW: 0.90}),
        ],
      },
      {
        s: [28.03, 30.45],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: [
          {s: 29.24, w: 1.05, y: [1.75, 3.85], o: SASH(2)},
          {s: 29.24, w: 0.95, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(28.03, 30.45, 1, [[4.55, 6.85], [7.65, 9.75], [10.35, 11.75]], {margin: 0.35, winW: 1.05}),
        ],
      },
      {
        s: [30.45, 32.73],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: [
          {s: 31.59, w: 1.00, y: [1.75, 3.85], o: SASH(2)},
          {s: 31.59, w: 0.90, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(30.45, 32.73, 1, [[4.55, 6.85], [7.65, 9.75], [10.25, 11.55]], {margin: 0.32, winW: 1.00}),
        ],
      },
      // P5 #20 (0402, s 32.73..39.25, pieces [32.73..34.33], [34.33..36.92], [36.92..39.25])
      {
        s: [32.73, 34.33],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: [
          {s: 33.53, w: 0.85, y: [1.75, 3.85], o: SASH(2)},
          {s: 33.53, w: 0.80, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(32.73, 34.33, 1, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25]], {margin: 0.25, winW: 0.85}),
        ],
      },
      {
        s: [34.33, 36.92],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: [
          {s: 35.62, w: 1.05, y: [1.75, 3.85], o: SASH(2)},
          {s: 35.62, w: 0.95, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(34.33, 36.92, 1, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.20, 15.05]], {margin: 0.35, winW: 1.05}),
        ],
      },
      {
        s: [36.92, 39.25],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: [
          {s: 38.08, w: 0.96, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          ...bayRow(36.92, 39.25, 1, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.20, 15.05]], {margin: 0.32, winW: 1.00}),
        ],
      },
      // P6 #21 (0403, s 39.25..45.76, pieces [39.25..43.42], [43.42..45.76], yt=14.29)
      {
        s: [39.25, 43.42],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 40.35, w: 0.96, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          {s: 42.30, w: 1.05, y: [1.75, 3.85], o: SASH(2)},
          {s: 42.30, w: 0.95, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(39.25, 43.42, 2, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25]], {margin: 0.35, winW: 1.00}),
        ],
      },
      {
        s: [43.42, 45.76],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 44.59, w: 1.00, y: [1.75, 3.85], o: SASH(2)},
          {s: 44.59, w: 0.90, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(43.42, 45.76, 1, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25]], {margin: 0.32, winW: 1.00}),
        ],
      },
      // P7 #22 (0404, s 45.76..52.78, yt=15.02)
      {
        s: [45.76, 52.78],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 47.15, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 49.30, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 51.40, w: 0.98, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          {s: 47.15, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          {s: 49.30, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(46.10, 52.45, 3, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25]], {margin: 0.40, winW: 1.08}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth);
      drawSpeklagenAt(tools, F, 0.20, 6.45, [4.20, 7.25, 10.10, 12.75], C.stone, fl(3.2));
      drawSpeklagenAt(tools, F, 13.15, 52.60, [4.20, 7.25, 10.10, 12.75], C.stone, fl(33.0));
      for (const sx of [1.25, 11.80, 14.35, 20.58, 27.12, 38.08, 40.35, 51.40]) {
        drawStoopAt(tools, F, sx, 1.55, 1.25, 1.15, true, fl(sx));
        drawPortalAt(tools, F, sx, 1.25, 3.95, 1.45, C.stone, fl(sx));
      }
      // #16 cream curved 1st-floor erker + stepped gable peak
      drawOrielAt(tools, F, 8.80, 4.45, 7.15, 2.75, 0.72, C.stone, C.frame, fl(8.80));
      drawBalconyAt(tools, F, 8.80, 7.40, 2.85, 0.75, C.stone, C.charcoal, fl(8.80));
      drawStepGableAt(tools, F, 9.80, 15.20, 4.20, 17.50, C.stone, 3, fl(9.80));
      // Other 1st-floor erkers & balconies
      drawBalconyAt(tools, F, 3.25, 7.40, 2.15, 0.72, C.stone, C.charcoal, fl(3.25));
      drawOrielAt(tools, F, 16.35, 4.45, 7.15, 2.15, 0.62, C.stone, C.frame, fl(16.35));
      drawBalconyAt(tools, F, 24.95, 7.40, 2.15, 0.72, C.stone, C.charcoal, fl(24.95));
      drawBalconyAt(tools, F, 49.30, 7.40, 2.15, 0.72, C.stone, C.charcoal, fl(49.30));
      // Cornices
      drawCorniceAt(tools, F, 0.15, 39.15, 16.20, 16.80, C.stone, 12, undefined, fl(19.5));
      drawCorniceAt(tools, F, 39.30, 52.65, 13.75, 14.35, C.stone, 6, undefined, fl(46.0));
      drawDormerRowAt(tools, F, 39.8, 51.5, 3, 14.6, fl, 1.35, 1.25);
    },
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src, {
    extraPlain: w =>
      (w.cx < -23 && w.n[0] < -0.85) // West party wall against #14
      || (w.cx > 21 && w.n[0] > 0.85), // East party wall against #23
  });

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fSouth]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 17.2,
    setbackColour: C.brick,
    wallFor: w => pandColAt(src, w, PAND_COLS, C.brick),
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
