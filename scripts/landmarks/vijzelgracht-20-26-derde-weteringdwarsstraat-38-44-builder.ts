import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './vijzelgracht-20-26-derde-weteringdwarsstraat-38-44-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawCorniceAt,
  drawDormerRowAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareWeteringShell,
  RG_STOOP,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah03-sw-kit';

/**
 * Vijzelgracht 20-26 & Derde Weteringdwarsstraat 38-44 (7 pands):
 * - Vijzelgracht 20-26 (1680): continuous cream-plastered historic facade row with clay-tile roof & dormers
 * - Vijzelgracht 20 corner & Derde Weteringdwarsstraat 38-42 (1737): charcoal & red-brick weaver houses with stoops.
 */
export function buildVijzelgracht2026DerdeWeteringdwarsstraat3844(_w: number, _d: number, b: BuildingTools) {
  const src = prepareWeteringShell(source as unknown as MultiPandSrc, true);

  const fVijzel: Front = {
    tag: 'w01-102',
    a: [6.18, 21.12],
    b: [12.06, -6.97],
    n: norm2(0.9787, 0.2051),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 28.70],
        bands: [[0.85, C.plinth], [99, C.stone]],
        wins: [
          {s: 2.80, w: 2.80, y: [0.20, 2.95], o: SHOP(2, C.dark)},
          {s: 6.40, w: 1.00, y: [0.20, 2.95], o: DOOR(C.dark)},
          {s: 10.60, w: 2.80, y: [0.20, 2.95], o: SHOP(2, C.dark)},
          {s: 14.20, w: 1.00, y: [0.20, 2.95], o: DOOR(C.dark)},
          {s: 18.60, w: 2.80, y: [0.20, 2.95], o: SHOP(2, C.dark)},
          {s: 22.40, w: 1.00, y: [0.20, 2.95], o: DOOR(C.dark)},
          {s: 26.20, w: 2.80, y: [0.20, 2.95], o: SHOP(2, C.dark)},
          ...bayRow(0.90, 27.80, 9, [[4.05, 6.20]], {margin: 0.45, winW: 1.15, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fVijzel);
      drawCorniceAt(tools, F, 0.00, 28.70, 8.35, 8.70, C.frame, 0, undefined, fl(14.0));
    },
  };

  const fDerde: Front = {
    tag: 'w02-11',
    a: [12.00, -6.95],
    b: [-15.08, -12.11],
    n: norm2(0.1872, -0.9823),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 11.07],
        bands: [[0.85, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 2.40, w: 2.60, y: [0.20, 2.95], o: SHOP(2, C.walnut)},
          {s: 6.20, w: 1.15, y: [0.45, 2.95], o: SASH(2)},
          {s: 9.00, w: 1.00, y: [0.20, 2.95], o: DOOR(C.dark)},
          ...bayRow(0.75, 10.40, 3, [[4.10, 6.25]], {margin: 0.45, winW: 1.15, sashO: SASH(2)}),
        ],
      },
      houseSeg(11.07, 16.62, [[0.85, C.plinth], [99, C.red]], [[4.10, 6.25]], {
        nBays: 2, doorIdx: 0, groundY: RG_STOOP, doorY: [0.75, 3.05], winW: 1.15,
      }),
      houseSeg(16.62, 22.08, [[0.85, C.plinth], [99, C.charcoal]], [[4.10, 6.25]], {
        nBays: 2, doorIdx: 1, groundY: RG_STOOP, doorY: [0.75, 3.05], winW: 1.15,
      }),
      houseSeg(22.08, 27.57, [[0.85, C.plinth], [99, C.red]], [[4.10, 6.25]], {
        nBays: 2, doorIdx: 0, groundY: RG_STOOP, doorY: [0.75, 3.05], winW: 1.15,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fDerde);
      drawCorniceAt(tools, F, 0.00, 27.57, 8.85, 9.20, C.frame, 0, undefined, fl(14.0));
      drawStoopAt(tools, F, 12.60, 1.35, 0.72, 0.75, true, fl(12.60));
      drawStoopAt(tools, F, 20.50, 1.35, 0.72, 0.75, true, fl(20.50));
      drawStoopAt(tools, F, 23.60, 1.35, 0.72, 0.75, true, fl(23.60));
    },
  };

  const fWest38: Front = {
    tag: 'w05-192',
    a: [-15.08, -12.14],
    b: [-17.69, -0.30],
    n: norm2(-0.9765, -0.2156),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 5.00],
        bands: [[0.85, C.plinth], [99, C.stone]],
        wins: [{s: 2.50, w: 1.05, y: [4.25, 6.35], o: SASH(2)}],
      },
      {
        s: [5.00, 12.13],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [{s: 8.60, w: 3.40, y: [0.15, 2.95], o: SHOP(2, C.dark)}],
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fVijzel, fDerde, fWest38]),
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 10.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
