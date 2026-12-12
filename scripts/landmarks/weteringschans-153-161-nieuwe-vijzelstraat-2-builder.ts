import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './weteringschans-153-161-nieuwe-vijzelstraat-2-footprints.json';
import {
  bayRow,
  C,
  defaultDenTexZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerAt,
  drawJulietRailAt,
  frontOutFn,
  norm2,
  orientFronts,
  prepareDenTexShell,
  R1,
  R2,
  R3,
  RIBBON,
  SASH,
  SHOP,
  slab,
  type MultiPandSrc,
} from './ah07-west-kit';

/**
 * Weteringschans 153-161 & Nieuwe Vijzelstraat 2 (4 pands):
 * - #153-155 (1901-1905): 3-storey brown-brick pair with Keizerhof shopfront, white cornices & #155 mansard dormer
 * - #157 (1876): 4-storey brown-brick townhouse with cream-stuccoed ground pui, Juliet rail & bracketed cornice
 * - #159-161 / Nieuwe Vijzelstraat 2 (1985): postmodern brown-brick corner with stacked semi-circular balconies & colonnade.
 */
export function buildWeteringschans153161NieuweVijzelstraat2(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  const f153_155: Front = {
    tag: 'w05-196',
    a: [-4.21, 2.23],
    b: [5.04, 4.96],
    n: norm2(-0.2831, 0.9591),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 4.90],
        bands: [[0.55, C.plinth], [3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 2.05, w: 3.10, y: [0.65, 2.85], o: SHOP(3, C.dark)},
          {s: 4.15, w: 0.90, y: [0.65, 2.95], o: DOOR(C.dark)},
          ...bayRow(0.30, 4.65, 3, [[3.85, 6.25], [6.85, 8.65]], {margin: 0.35, winW: 1.05, sashO: SASH(2, C.dark)}),
        ],
      },
      {
        s: [4.90, 9.64],
        bands: [[0.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 5.95, w: 1.05, y: [0.65, 3.15], o: DOOR(C.walnut)},
          {s: 7.45, w: 1.00, y: [0.70, 3.10], o: SASH(1)},
          {s: 8.85, w: 1.00, y: [0.70, 3.10], o: SASH(1)},
          {s: 6.35, w: 1.40, y: [3.95, 6.55], o: SASH(2)},
          {s: 8.45, w: 1.40, y: [3.95, 6.55], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, f153_155);
      // Keizerhof fascia + gold trim
      slab(tools, F.f, 2.45, 2.92, 4.50, 0.42, 0.18, C.charcoal, fl(2.45) - 0.04);
      slab(tools, F.f, 2.45, 3.08, 2.20, 0.14, 0.20, C.gold, fl(2.45) - 0.04);
      drawCorniceAt(tools, F, 0.00, 4.88, 9.15, 9.70, C.frame, 0, undefined, fl(2.45));
      drawCorniceAt(tools, F, 4.92, 9.64, 7.65, 8.15, C.frame, 3, undefined, fl(7.30));
      drawJulietRailAt(tools, F, 6.35, 3.95, 1.45, 0.90, fl(6.35));
      drawJulietRailAt(tools, F, 8.45, 3.95, 1.45, 0.90, fl(8.45));
      drawDormerAt(tools, F, 7.35, 8.55, 1.65, 1.55, 1.10, C.frame, C.flatRoof, fl(7.35) - 0.45);
    },
  };

  const f157: Front = {
    tag: 'w08-187',
    a: [5.04, 4.96],
    b: [13.21, 5.91],
    n: norm2(-0.1155, 0.9933),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 8.23],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 1.35, w: 1.55, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 3.10, w: 0.95, y: [0.65, 2.95], o: SASH(1, C.dark)},
          {s: 5.05, w: 2.30, y: [0.25, 2.95], o: SHOP(3, C.dark)},
          {s: 7.25, w: 0.95, y: [0.65, 2.95], o: SASH(1, C.dark)},
          ...bayRow(0.55, 7.75, 3, [R1, R2, R3], {margin: 0.40, winW: 1.55, sashO: SASH(2, C.dark)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, f157);
      drawJulietRailAt(tools, F, 4.15, R1[0], 1.65, 0.90, fl(4.15));
      drawCorniceAt(tools, F, 0.00, 8.23, 12.65, 13.25, C.frame, 4, undefined, fl(4.12));
      drawDormerAt(tools, F, 4.12, 13.55, 1.95, 1.85, 1.15, C.frame, C.flatRoof, fl(4.12) - 0.45);
    },
  };

  const f159South: Front = {
    tag: 'w01-186',
    a: [13.21, 5.91],
    b: [39.35, 8.53],
    n: norm2(-0.0997, 0.9950),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 26.27],
        bands: [[0.50, C.plinth], [3.35, C.stone], [99, C.brick]],
        wins: [
          ...bayRow(0.55, 17.65, 5, [[0.55, 2.85], [3.95, 6.20], [6.90, 9.10], [9.85, 12.00]], {
            margin: 0.40,
            winW: 1.95,
            sashO: RIBBON(3, 1),
          }),
          {s: 20.15, w: 3.10, y: [0.30, 2.95], o: SHOP(3, C.dark)},
          ...bayRow(18.00, 25.80, 3, [[3.95, 6.20], [6.90, 9.10], [9.85, 12.00]], {
            margin: 0.40,
            winW: 1.85,
            sashO: RIBBON(3, 1),
          }),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, f159South);
      for (const bx of [3.85, 7.15, 15.85, 24.15]) {
        for (const by of [3.65, 6.60, 9.55]) {
          drawBalconyAt(tools, F, bx, by, 2.55, 1.10, C.flatRoof, fl(bx));
        }
        // Twin vertical steel poles spanning balcony stack
        slab(tools, F.f, bx - 0.55, 3.65, 0.08, 8.60, 0.08, C.dark, fl(bx) + 0.95);
        slab(tools, F.f, bx + 0.55, 3.65, 0.08, 8.60, 0.08, C.dark, fl(bx) + 0.95);
      }
      drawCorniceAt(tools, F, 0.00, 26.27, 12.80, 13.15, C.frame, 0, undefined, fl(13.0));
      drawDormerAt(tools, F, 20.20, 13.20, 3.60, 2.05, 1.25, C.frame, C.flatRoof, fl(20.20) - 0.25);
    },
  };

  const fCornerSE: Front = {
    tag: 'w09-141',
    a: [39.35, 8.53],
    b: [45.44, 3.57],
    n: norm2(0.6315, 0.7754),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 7.85],
        bands: [[0.50, C.plinth], [3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 2.15, w: 2.55, y: [0.35, 2.95], o: SHOP(3, C.dark)},
          {s: 5.75, w: 2.55, y: [0.35, 2.95], o: SHOP(3, C.dark)},
          ...bayRow(0.55, 7.35, 2, [[3.95, 6.20], [6.90, 9.10], [9.85, 12.00]], {
            margin: 0.45,
            winW: 1.95,
            sashO: RIBBON(3, 1),
          }),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fCornerSE);
      drawCorniceAt(tools, F, 0.00, 7.85, 12.80, 13.15, C.frame, 0, undefined, fl(3.92));
      drawDormerAt(tools, F, 3.92, 13.20, 4.20, 2.05, 1.25, C.frame, C.flatRoof, fl(3.92) - 0.25);
    },
  };

  const fNieuweVijzelEast: Front = {
    tag: 'w02-96',
    a: [45.44, 3.57],
    b: [46.91, -11.11],
    n: norm2(0.9950, 0.0996),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 14.75],
        bands: [[0.50, C.plinth], [3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 2.80, w: 3.10, y: [0.35, 2.95], o: SHOP(3, C.dark)},
          {s: 7.40, w: 3.10, y: [0.35, 2.95], o: SHOP(3, C.dark)},
          {s: 12.60, w: 1.25, y: [0.25, 2.95], o: DOOR(C.dark)},
          ...bayRow(0.55, 14.25, 4, [[3.95, 6.20], [6.90, 9.10], [9.85, 12.00]], {
            margin: 0.45,
            winW: 1.95,
            sashO: RIBBON(3, 1),
          }),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNieuweVijzelEast);
      for (const bx of [2.15, 10.65]) {
        for (const by of [3.65, 6.60, 9.55]) {
          drawBalconyAt(tools, F, bx, by, 2.45, 1.10, C.flatRoof, fl(bx));
        }
        slab(tools, F.f, bx - 0.55, 3.65, 0.08, 8.60, 0.08, C.dark, fl(bx) + 0.95);
        slab(tools, F.f, bx + 0.55, 3.65, 0.08, 8.60, 0.08, C.dark, fl(bx) + 0.95);
      }
      drawCorniceAt(tools, F, 0.00, 14.75, 12.80, 13.15, C.frame, 0, undefined, fl(7.35));
      drawDormerAt(tools, F, 6.35, 13.20, 3.60, 2.05, 1.25, C.frame, C.flatRoof, fl(6.35) - 0.25);
    },
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([f153_155, f157, f159South, fCornerSE, fNieuweVijzelEast]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 13.0,
    setbackColour: C.frame,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
