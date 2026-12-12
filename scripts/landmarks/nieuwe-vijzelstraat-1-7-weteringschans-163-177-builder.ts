import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './nieuwe-vijzelstraat-1-7-weteringschans-163-177-footprints.json';
import {
  bayRow,
  C,
  defaultDenTexZone,
  DOOR,
  drawAwningAt,
  drawCorniceAt,
  drawSpeklagenAt,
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
 * Nieuwe Vijzelstraat 1-7 & Weteringschans 163-177 (10 pands):
 * - Nieuwe Vijzelstraat 1-7 & #163 (1864-1905): brown-brick corner with dark/gold shopfronts & bracketed cornices
 * - Weteringschans 165 (1982): white-clad modernist office block with dark ground colonnade & ribbon glazing
 * - Weteringschans 167-177 (1847-1871): stuccoed #171 w/ green awning & historic brick row #173-177.
 */
export function buildNieuweVijzelstraat17Weteringschans163177(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  // 1. Nieuwe Vijzelstraat 1-7 west front (w04-276)
  const fNieuweVijzel: Front = {
    tag: 'w04-276',
    a: [4.21, -1.31],
    b: [2.24, 17.15],
    n: norm2(-0.9944, -0.1061),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 18.56],
        bands: [[0.55, C.plinth], [3.55, C.charcoal], [99, C.brick]],
        wins: [
          {s: 3.10, w: 3.20, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          {s: 8.60, w: 3.40, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          {s: 14.50, w: 3.40, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          ...bayRow(0.75, 17.80, 6, [R1, R2, R3], {margin: 0.40, winW: 1.15, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNieuweVijzel);
      slab(tools, F.f, 14.50, 3.15, 3.80, 0.35, 0.16, C.gold, fl(14.50) - 0.04);
      drawCorniceAt(tools, F, 0.00, 18.56, 12.10, 12.60, C.frame, 6, undefined, fl(9.2));
    },
  };

  // 2. Weteringschans 163-177 south front (w07-186 + w01-186)
  const fSouth: Front = {
    tag: 'w01-186',
    a: [2.24, 17.15],
    b: [85.56, 26.17],
    n: norm2(-0.1083, 0.9941),
    ownEdge: true,
    segs: [
      // #163 corner (0..6.1)
      {
        s: [0.00, 6.10],
        bands: [[3.55, C.red], [99, C.brick]],
        wins: [
          {s: 3.05, w: 3.40, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          ...bayRow(0.55, 5.55, 2, [R1, R2, R3], {margin: 0.35, winW: 1.15, sashO: SASH(2)}),
        ],
      },
      // #165 white modernist curtain block (6.1..57.5)
      {
        s: [6.10, 57.50],
        bands: [[3.45, C.charcoal], [99, C.stone]],
        wins: [
          ...bayRow(7.20, 56.40, 11, [[0.35, 3.05]], {margin: 0.45, winW: 2.85, sashO: SHOP(3, C.dark)}),
          ...bayRow(7.00, 56.60, 16, [[4.10, 6.45], [7.35, 9.70], [10.60, 12.75]], {
            margin: 0.40, winW: 1.85, sashO: RIBBON(3, 1),
          }),
        ],
      },
      // #167-171 lower stuccoed section + awning (57.5..73.5)
      {
        s: [57.50, 73.50],
        bands: [[0.55, C.plinth], [3.55, C.stone], [99, C.stone]],
        wins: [
          {s: 60.20, w: 2.80, y: [0.25, 3.05], o: SHOP(2, C.dark)},
          {s: 64.50, w: 1.05, y: [0.20, 3.05], o: DOOR(C.walnut)},
          {s: 68.50, w: 3.20, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          ...bayRow(58.20, 72.80, 6, [[4.15, 6.25], [6.95, 8.95]], {margin: 0.40, winW: 1.15, sashO: SASH(2)}),
        ],
      },
      // #173-177 brick townhouses (73.5..83.8)
      {
        s: [73.50, 83.80],
        bands: [[3.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 75.80, w: 2.60, y: [0.25, 3.05], o: SHOP(2, C.dark)},
          {s: 79.20, w: 1.05, y: [0.20, 3.05], o: DOOR(C.dark)},
          {s: 81.80, w: 2.40, y: [0.25, 3.05], o: SHOP(2, C.dark)},
          ...bayRow(74.10, 83.20, 4, [R1, R2], {margin: 0.35, winW: 1.15, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth);
      drawSpeklagenAt(tools, F, 6.10, 57.50, [3.55, 6.80, 10.05, 13.20], C.frame, fl(31.0));
      drawAwningAt(tools, F, 68.50, 3.10, 3.80, 0.65, 0.90, C.copper, fl(68.50));
      drawCorniceAt(tools, F, 57.50, 73.50, 9.60, 10.05, C.frame, 5, undefined, fl(65.5));
      drawCorniceAt(tools, F, 73.50, 83.80, 10.60, 11.10, C.frame, 4, undefined, fl(78.6));
    },
  };

  // 3. Singelgracht rear of #165 (w02-6 + w03-6)
  const fRearCanal: Front = {
    tag: 'w02-6',
    a: [75.70, 4.30],
    b: [4.21, -1.31],
    n: norm2(0.1081, -0.9941),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 71.70],
        bands: [[3.45, C.stone], [99, C.stone]],
        wins: bayRow(2.00, 69.50, 18, [[0.85, 2.95], [4.10, 6.45], [7.35, 9.70]], {
          margin: 0.45, winW: 1.65, sashO: RIBBON(3, 1),
        }),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fNieuweVijzel, fSouth, fRearCanal]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 13.8,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
