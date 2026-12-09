import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './derde-weteringdwarsstraat-26-36-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawCorniceAt,
  drawSpeklagenAt,
  frontOutFn,
  norm2,
  orientFronts,
  prepareWeteringShell,
  R1,
  RG_ST,
  RIBBON,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah03-sw-kit';

/**
 * Derde Weteringdwarsstraat 26-36 (2 pands):
 * - #30 (1981): curving brown-brick row with white concrete lintel bands & tall attic dormers
 * - #26B (1921): dark brick & charcoal atelier corner with large steel-framed ground glazing.
 */
export function buildDerdeWeteringdwarsstraat2636(_w: number, _d: number, b: BuildingTools) {
  const src = prepareWeteringShell(source as unknown as MultiPandSrc, true);

  const fDerde: Front = {
    tag: 'w01-11',
    a: [19.04, -0.21],
    b: [-10.92, -6.06],
    n: norm2(0.1916, -0.9815),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 24.45],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 2.80, w: 1.00, y: [0.20, 2.95], o: DOOR(C.frame)},
          {s: 5.50, w: 1.55, y: [0.35, 2.95], o: SASH(2)},
          {s: 9.20, w: 1.00, y: [0.20, 2.95], o: DOOR(C.frame)},
          {s: 12.20, w: 1.55, y: [0.35, 2.95], o: SASH(2)},
          {s: 15.80, w: 1.00, y: [0.20, 2.95], o: DOOR(C.frame)},
          {s: 19.20, w: 1.55, y: [0.35, 2.95], o: SASH(2)},
          {s: 22.60, w: 1.55, y: [0.35, 2.95], o: SASH(2)},
          ...bayRow(0.90, 23.60, 8, [R1, [6.95, 8.95]], {margin: 0.45, winW: 1.35, sashO: RIBBON(2, 1)}),
        ],
      },
      {
        s: [24.45, 30.53],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 27.49, w: 4.50, y: [0.15, 3.05], o: SHOP(3, C.dark)},
          ...bayRow(25.00, 29.95, 2, [R1, [6.95, 8.95]], {margin: 0.45, winW: 1.25, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fDerde);
      drawSpeklagenAt(tools, F, 0.00, 24.45, [3.55, 6.65, 9.25], C.plinth, fl(12.0));
      drawCorniceAt(tools, F, 0.00, 30.53, 9.95, 10.30, C.frame, 0, undefined, fl(15.0));
    },
  };

  const fWest26B: Front = {
    tag: 'w02-281',
    a: [-10.92, -6.06],
    b: [-12.68, 2.93],
    n: norm2(-0.9815, -0.1915),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 4.29],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 2.15, w: 2.90, y: [0.15, 3.05], o: SHOP(2, C.dark)},
          {s: 2.15, w: 1.25, y: [4.05, 6.25], o: SASH(2)},
        ],
      },
      {
        s: [4.29, 9.17],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 6.73, w: 3.20, y: [0.15, 3.05], o: SHOP(2, C.dark)},
          {s: 6.73, w: 1.25, y: [4.05, 6.15], o: SASH(2)},
        ],
      },
    ],
  };

  const fEast30: Front = {
    tag: 'w03-103',
    a: [17.74, 5.42],
    b: [19.04, -0.21],
    n: norm2(0.9743, 0.2252),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 5.78],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: bayRow(0.65, 5.15, 2, [RG_ST, R1, [6.95, 8.95]], {margin: 0.45, winW: 1.05, sashO: SASH(2)}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fDerde, fWest26B, fEast30]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 11.2,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
