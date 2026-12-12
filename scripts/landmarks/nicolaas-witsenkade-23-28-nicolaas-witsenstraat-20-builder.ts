import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './nicolaas-witsenkade-23-28-nicolaas-witsenstraat-20-footprints.json';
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
import {slab} from './nearbar-kit';

const PAND_COLS: Col[] = [
  C.brick,    // P0 3929 (#23)
  C.red,      // P1 0224 (#24)
  C.brick,    // P2 0223 (#25)
  C.charcoal, // P3 9088 (#26)
  C.brick,    // P4 0227 (#27)
  C.brick,    // P5 9087 (#28)
  C.red,      // P6 0228 (Nic. Witsenstraat 20 corner)
];

/**
 * Nicolaas Witsenkade 23-28 & Nicolaas Witsenstraat 20 (7 pands, 1870-1905):
 * - Waterfront townhouses #23-28 with rusticated souterrains, raised stoops, charcoal #26 & 1905 #27
 * - Corner mansion Nicolaas Witsenstraat 20 with stacked two-tier cream balustraded balcony on scrolled brackets
 * - Signature east flank on Nicolaas Witsenstraat with bold white horizontal bands, circular porthole lights & life-ring trim.
 */
export function buildNicolaasWitsenkade2328NicolaasWitsenstraat20(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  // South front along Nicolaas Witsenkade (#23 West -> Nic. Witsenstraat 20 East)
  const fSouth: Front = {
    tag: 'w03-186',
    a: [-24.36, 5.60],
    b: [22.95, 10.37],
    n: norm2(-0.100, 0.995),
    ownEdge: true,
    segs: [
      // P0 #23 (3929, s 0..6.63, yt=15.85)
      {
        s: [0.00, 6.63],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.30, w: 0.98, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          {s: 3.30, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 5.30, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 3.30, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          {s: 5.30, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(0.35, 6.30, 3, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.15, 14.95]], {margin: 0.40, winW: 1.05}),
        ],
      },
      // P1 #24 (0224, s 6.63..13.08, yt=15.86)
      {
        s: [6.63, 13.08],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: [
          {s: 7.90, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 9.85, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 11.80, w: 0.98, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          {s: 7.90, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          {s: 9.85, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(6.95, 12.75, 3, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.15, 14.95]], {margin: 0.40, winW: 1.05}),
        ],
      },
      // P2 #25 (0223, s 13.08..19.57, yt=15.90)
      {
        s: [13.08, 19.57],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 14.35, w: 0.98, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          {s: 16.35, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 18.30, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 16.35, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          {s: 18.30, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(13.40, 19.25, 3, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.15, 14.95]], {margin: 0.40, winW: 1.05}),
        ],
      },
      // P3 #26 (9088, s 19.57..26.02, pieces [19.57..21.55], [24.00..26.02]): charcoal-painted
      {
        s: [19.57, 21.55],
        bands: [[1.45, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 20.56, w: 0.96, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.dark}},
          ...bayRow(19.57, 21.55, 1, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.15, 14.95]], {margin: 0.30, winW: 0.95}),
        ],
      },
      {
        s: [24.00, 26.02],
        bands: [[1.45, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 25.01, w: 0.96, y: [1.75, 3.85], o: SASH(2)},
          {s: 25.01, w: 0.90, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(24.00, 26.02, 1, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.15, 14.95]], {margin: 0.30, winW: 0.95}),
        ],
      },
      // P4 #27 (0227, s 26.02..33.53, yt=17.73)
      {
        s: [26.02, 33.53],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 27.35, w: 0.98, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          {s: 29.75, w: 1.20, y: [1.75, 3.85], o: SASH(2)},
          {s: 32.15, w: 1.20, y: [1.75, 3.85], o: SASH(2)},
          {s: 29.75, w: 1.10, y: [0.28, 1.22], o: RIBBON(2, 1)},
          {s: 32.15, w: 1.10, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(26.35, 33.20, 3, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.20, 15.10]], {margin: 0.45, winW: 1.15}),
        ],
      },
      // P5 #28 (9087, s 35.04..40.55, pieces [35.04..36.86] yt=15.18, [38.37..40.55] yt=12.61)
      {
        s: [35.04, 36.86],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 35.95, w: 0.96, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          ...bayRow(35.04, 36.86, 1, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25]], {margin: 0.28, winW: 0.90}),
        ],
      },
      {
        s: [38.37, 40.55],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 39.46, w: 1.00, y: [1.75, 3.85], o: SASH(2)},
          {s: 39.46, w: 0.90, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(38.37, 40.55, 1, [[4.55, 6.85], [7.65, 9.75], [10.25, 11.95]], {margin: 0.30, winW: 0.95}),
        ],
      },
      // P6 Nic. Witsenstraat 20 south front (0228, s 40.88..47.55, pieces [40.88..43.17] yt=18.51, [43.17..47.55] yt=15.77)
      {
        s: [40.88, 43.17],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: [
          {s: 42.02, w: 1.05, y: [0.40, 3.15], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          ...bayRow(40.88, 43.17, 1, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.20, 15.00]], {margin: 0.32, winW: 1.05}),
        ],
      },
      {
        s: [43.17, 47.55],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: [
          {s: 44.30, w: 1.25, y: [1.45, 3.65], o: SASH(2)},
          {s: 46.40, w: 1.05, y: [0.40, 3.15], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          ...bayRow(43.17, 47.55, 2, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.20, 15.00]], {margin: 0.38, winW: 1.15}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth);
      drawSpeklagenAt(tools, F, 0.20, 47.40, [4.20, 7.25, 10.10, 12.75], C.stone, fl(24.0));
      for (const sx of [1.30, 11.80, 14.35, 20.56, 27.35, 35.95]) {
        drawStoopAt(tools, F, sx, 1.55, 1.25, 1.15, true, fl(sx));
        drawPortalAt(tools, F, sx, 1.25, 3.95, 1.45, C.stone, fl(sx));
      }
      drawOrielAt(tools, F, 9.85, 4.45, 7.15, 2.25, 0.65, C.stone, C.frame, fl(9.85));
      drawOrielAt(tools, F, 22.80, 4.45, 7.15, 2.25, 0.65, C.stone, C.frame, fl(22.80));
      drawBalconyAt(tools, F, 9.85, 7.40, 2.35, 0.72, C.stone, C.charcoal, fl(9.85));
      drawBalconyAt(tools, F, 22.80, 7.40, 2.35, 0.72, C.stone, C.charcoal, fl(22.80));
      // Stacked double-tier cream balustraded balcony on Nic. Witsenstraat 20 south corner
      drawBalconyAt(tools, F, 45.35, 4.05, 3.85, 0.95, C.stone, C.stone, fl(45.35));
      drawBalconyAt(tools, F, 45.35, 7.25, 3.85, 0.95, C.stone, C.stone, fl(45.35));
      drawCorniceAt(tools, F, 0.15, 26.00, 15.25, 15.85, C.stone, 10, undefined, fl(13.0));
      drawCorniceAt(tools, F, 26.05, 33.45, 17.05, 17.65, C.stone, 3, undefined, fl(29.8));
      drawCorniceAt(tools, F, 40.95, 47.45, 15.20, 15.80, C.stone, 3, undefined, fl(44.2));
    },
  };

  // East front along Nicolaas Witsenstraat 20 (bold white horizontal bands + circular porthole lights)
  const fEast: Front = {
    tag: 'w01-96',
    a: [23.02, 9.67],
    b: [24.54, -5.86],
    n: norm2(0.995, 0.100),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 15.60],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: [
          // Basement souterrain lights
          {s: 3.80, w: 1.05, y: [0.28, 1.15], o: RIBBON(2, 1)},
          {s: 8.60, w: 1.05, y: [0.28, 1.15], o: RIBBON(2, 1)},
          {s: 12.60, w: 1.05, y: [0.28, 1.15], o: RIBBON(2, 1)},
          // Ground floor: circular/square portholes on left/mid, sash + side door on right
          {s: 3.40, w: 1.05, y: [1.95, 3.00], o: {depth: 0.18, edge: 0.08, frame: C.stone, cols: 1}},
          {s: 10.10, w: 1.15, y: [1.75, 3.65], o: SASH(2)},
          {s: 13.70, w: 1.05, y: [1.65, 3.65], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          // Upper storeys: regular right stack + central portholes
          ...bayRow(9.10, 14.80, 2, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.20, 14.95]], {margin: 0.40, winW: 1.10}),
          {s: 6.20, w: 0.95, y: [4.85, 6.25], o: {depth: 0.18, edge: 0.08, frame: C.stone, cols: 1}},
          {s: 6.20, w: 0.95, y: [7.95, 9.25], o: {depth: 0.18, edge: 0.08, frame: C.stone, cols: 1}},
          {s: 6.20, w: 0.95, y: [10.75, 11.95], o: {depth: 0.18, edge: 0.08, frame: C.stone, cols: 1}},
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEast);
      // Iconic bold white horizontal stucco bands across the full east elevation
      drawSpeklagenAt(tools, F, 0.10, 15.50, [3.85, 7.15, 10.05, 12.75, 15.25], C.stone, fl(7.8));
      // Stone ring surrounds on the porthole lights & life-ring ornament at s=3.40
      for (const py of [5.55, 8.60, 11.35]) {
        slab(tools, F.f, 6.20, py - 0.52, 1.15, 0.14, 0.22, C.stone, fl(6.20) - 0.06);
        slab(tools, F.f, 6.20, py + 0.38, 1.15, 0.14, 0.22, C.stone, fl(6.20) - 0.06);
      }
      slab(tools, F.f, 3.40, 2.00, 1.25, 1.10, 0.22, C.red, fl(3.40) - 0.04);
      slab(tools, F.f, 3.40, 2.25, 0.72, 0.62, 0.26, C.stone, fl(3.40) - 0.04);
      drawCorniceAt(tools, F, 0.10, 15.50, 17.85, 18.50, C.stone, 6, undefined, fl(7.8));
      drawDormerRowAt(tools, F, 2.0, 13.5, 2, 18.6, fl, 1.45, 1.25);
    },
  };

  // North flank of Nic. Witsenstraat 20 (w04-6)
  const fNorth: Front = {
    tag: 'w04-6',
    a: [24.61, -6.60],
    b: [17.40, -4.14],
    n: norm2(0.102, -0.9948),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 1.99],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: bayRow(0.00, 1.99, 1, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25]], {margin: 0.32, winW: 0.90}),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNorth);
      drawSpeklagenAt(tools, F, 0.10, 2.50, [3.85, 7.15, 10.05, 12.75], C.stone, fl(1.0));
    },
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src, {
    extraPlain: w => w.cx < -20 && w.n[0] < -0.85, // West party wall against #22
  });

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fSouth, fEast, fNorth]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 17.8,
    setbackColour: C.brick,
    wallFor: w => pandColAt(src, w, PAND_COLS, C.brick),
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
