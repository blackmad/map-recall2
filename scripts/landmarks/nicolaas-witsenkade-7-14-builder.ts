import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './nicolaas-witsenkade-7-14-footprints.json';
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
  houseSeg,
  norm2,
  orientFronts,
  pandColAt,
  prepareDenTexShell,
  R1,
  R2,
  R3,
  R4,
  RIBBON,
  SASH,
  type Col,
  type MultiPandSrc,
} from './ah07-east-kit';

const PAND_COLS: Col[] = [
  C.brick,    // P0 9375 (#7)
  C.red,      // P1 9371 (#8)
  C.red,      // P2 9370 (#9)
  C.brick,    // P3 9369 (#10)
  C.brick,    // P4 9372 (#11-12)
  C.red,      // P5 9373 (#12D-E)
  C.red,      // P6 9374 (#13)
  C.brick,    // P7 9376 (#14)
];

/**
 * Nicolaas Witsenkade 7-14 (8 pands, 1884-1892):
 * - Grand 4.5-storey Singelgracht waterfront townhouses facing the Stadhouderskade / Singelgracht canal
 * - High grey rusticated stone souterrains (1.45m) with barred basement lights & raised stone stoops into recessed portals
 * - Red-brown & dark brown brickwork with bold sandstone speklagen, 1st-floor cream box erkers, iron balconies & cornices.
 */
export function buildNicolaasWitsenkade714(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  // South waterfront front along Nicolaas Witsenkade (#7 West -> #14 East)
  const fSouth: Front = {
    tag: 'w01-186',
    a: [-27.01, 6.18],
    b: [24.71, 11.36],
    n: norm2(-0.103, 0.9947),
    ownEdge: true,
    segs: [
      // P0 #7 (9375, s 0..6.46, yt=17.48)
      {
        s: [0.00, 6.46],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.35, w: 0.98, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          {s: 3.35, w: 1.15, y: [1.75, 3.85], o: SASH(2)},
          {s: 5.30, w: 1.15, y: [1.75, 3.85], o: SASH(2)},
          {s: 3.35, w: 1.05, y: [0.28, 1.22], o: RIBBON(2, 1)},
          {s: 5.30, w: 1.05, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(0.35, 6.15, 3, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.20, 15.10]], {margin: 0.40, winW: 1.10}),
        ],
      },
      // P1 #8 (9371, s 6.46..12.96, yt=17.53)
      {
        s: [6.46, 12.96],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: [
          {s: 7.75, w: 1.05, y: [1.75, 3.85], o: SASH(2)},
          {s: 9.75, w: 1.05, y: [1.75, 3.85], o: SASH(2)},
          {s: 11.75, w: 0.98, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          {s: 7.75, w: 0.98, y: [0.28, 1.22], o: RIBBON(2, 1)},
          {s: 9.75, w: 0.98, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(6.80, 12.65, 3, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.20, 15.10]], {margin: 0.40, winW: 1.05}),
        ],
      },
      // P2 #9 (9370, s 12.96..19.44, yt=17.53)
      {
        s: [12.96, 19.44],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: [
          {s: 14.20, w: 0.98, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          {s: 16.20, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 18.20, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 16.20, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          {s: 18.20, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(13.30, 19.10, 3, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.20, 15.10]], {margin: 0.40, winW: 1.05}),
        ],
      },
      // P3 #10 (9369, s 19.43..25.97, yt=17.58)
      {
        s: [19.43, 25.97],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 20.70, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 22.70, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 24.70, w: 0.98, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          {s: 20.70, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          {s: 22.70, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(19.80, 25.65, 3, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.20, 15.10]], {margin: 0.40, winW: 1.05}),
        ],
      },
      // P4 #11-12 (9372, s 25.97..32.41, yt=16.54)
      {
        s: [25.97, 32.41],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 27.20, w: 0.98, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.dark}},
          {s: 29.20, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 31.20, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 29.20, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          {s: 31.20, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(26.30, 32.10, 3, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.20, 14.95]], {margin: 0.40, winW: 1.05}),
        ],
      },
      // P5 #12D-E (9373, s 32.41..38.98, pieces [32.41..33.38], [33.38..38.98], yt=16.88..19.08)
      {
        s: [32.41, 33.38],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: [],
      },
      {
        s: [33.38, 38.98],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: [
          {s: 34.50, w: 0.98, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          {s: 36.25, w: 1.05, y: [1.75, 3.85], o: SASH(2)},
          {s: 37.95, w: 1.05, y: [1.75, 3.85], o: SASH(2)},
          {s: 36.25, w: 0.95, y: [0.28, 1.22], o: RIBBON(2, 1)},
          {s: 37.95, w: 0.95, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(33.70, 38.70, 3, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.20, 15.10]], {margin: 0.35, winW: 0.95}),
        ],
      },
      // P6 #13 (9374, s 38.98..45.50, yt=18.97)
      {
        s: [38.98, 45.50],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: [
          {s: 40.25, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 42.25, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 44.25, w: 0.98, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          {s: 40.25, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          {s: 42.25, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(39.30, 45.20, 3, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.20, 15.10]], {margin: 0.40, winW: 1.05}),
        ],
      },
      // P7 #14 (9376, s 45.50..51.98, yt=18.98)
      {
        s: [45.50, 51.98],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 46.75, w: 0.98, y: [1.65, 3.85], o: {depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.25], back: C.walnut}},
          {s: 48.75, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 50.75, w: 1.10, y: [1.75, 3.85], o: SASH(2)},
          {s: 48.75, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          {s: 50.75, w: 1.00, y: [0.28, 1.22], o: RIBBON(2, 1)},
          ...bayRow(45.80, 51.65, 3, [[4.55, 6.85], [7.65, 9.75], [10.45, 12.25], [13.20, 15.10]], {margin: 0.40, winW: 1.05}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth);
      drawSpeklagenAt(tools, F, 0.20, 51.80, [4.20, 7.25, 10.10, 12.75], C.stone, fl(26.0));
      for (const sx of [1.35, 11.75, 14.20, 24.70, 27.20, 34.50, 44.25, 46.75]) {
        drawStoopAt(tools, F, sx, 1.55, 1.25, 1.15, true, fl(sx));
        drawPortalAt(tools, F, sx, 1.25, 3.95, 1.45, C.stone, fl(sx));
      }
      // 1st-floor cream box oriels & balconies
      for (const ox of [9.75, 16.20, 22.70, 37.95, 48.75]) {
        drawOrielAt(tools, F, ox, 4.45, 7.15, 2.25, 0.65, C.stone, C.frame, fl(ox));
        drawBalconyAt(tools, F, ox, 7.40, 2.35, 0.72, C.stone, C.charcoal, fl(ox));
      }
      drawBalconyAt(tools, F, 29.20, 7.40, 2.15, 0.72, C.stone, C.charcoal, fl(29.20));
      drawBalconyAt(tools, F, 42.25, 7.40, 2.15, 0.72, C.stone, C.charcoal, fl(42.25));
      drawCorniceAt(tools, F, 0.15, 25.90, 16.85, 17.45, C.stone, 10, undefined, fl(13.0));
      drawCorniceAt(tools, F, 26.05, 32.35, 15.90, 16.45, C.stone, 3, undefined, fl(29.2));
      drawCorniceAt(tools, F, 33.45, 51.85, 18.25, 18.90, C.stone, 8, undefined, fl(42.5));
      drawDormerRowAt(tools, F, 3.0, 49.0, 5, 17.6, fl, 1.35, 1.25);
    },
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src, {
    extraPlain: w =>
      (w.cx < -23 && w.n[0] < -0.85) // West party wall against #6
      || (w.cx > 21 && w.n[0] > 0.85), // East party wall against #15
  });

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fSouth]),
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
