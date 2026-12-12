import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './weteringschans-133-151-footprints.json';
import {
  bayRow,
  C,
  defaultDenTexZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerAt,
  drawSpeklagenAt,
  frontOutFn,
  norm2,
  orientFronts,
  prepareDenTexShell,
  R1,
  R2,
  R3,
  SASH,
  SHOP,
  slab,
  type MultiPandSrc,
} from './ah07-west-kit';

/**
 * Weteringschans 133-151 (8 pands):
 * - #133-137 (1879): rusticated grey stone arched shopfront arcade, red doors, green fascia & red-brick upper floors
 * - #139-147 (1865): warm brown-brick townhouses with dark/white shopfronts & stone/iron balconies
 * - #149-151 (1865): cream-stuccoed ground floor with red door, continuous 1st-floor wrought-iron rail & bracketed cornice.
 */
export function buildWeteringschans133151(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  const fStreet: Front = {
    tag: 'w01-218',
    a: [-13.67, 2.72],
    b: [27.55, 35.04],
    n: norm2(-0.6193, 0.7852),
    ownEdge: true,
    segs: [
      // #133-137 (0..11.2)
      {
        s: [0.00, 11.20],
        bands: [[3.65, C.plinth], [99, C.red]],
        wins: [
          {s: 1.50, w: 1.15, y: [0.25, 3.15], o: DOOR(C.red)},
          {s: 3.50, w: 1.15, y: [0.25, 3.15], o: DOOR(C.red)},
          {s: 6.20, w: 2.30, y: [0.25, 3.15], o: SHOP(2, C.dark)},
          {s: 9.20, w: 2.30, y: [0.25, 3.15], o: SHOP(2, C.dark)},
          ...bayRow(0.60, 10.60, 5, [R1, R2, R3], {margin: 0.35, winW: 1.15, sashO: SASH(2, C.red)}),
        ],
      },
      // #139-147 (11.2..39.8)
      {
        s: [11.20, 39.80],
        bands: [[0.60, C.plinth], [99, C.brick]],
        wins: [
          {s: 14.50, w: 3.40, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          {s: 19.50, w: 3.40, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          {s: 25.50, w: 3.40, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          {s: 31.50, w: 3.40, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          {s: 36.80, w: 2.80, y: [0.25, 3.05], o: SHOP(2, C.dark)},
          ...bayRow(11.80, 39.20, 10, [R1, R2, R3], {margin: 0.40, winW: 1.15, sashO: SASH(2)}),
        ],
      },
      // #149-151 (39.8..52.2)
      {
        s: [39.80, 52.20],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 41.80, w: 1.05, y: [0.25, 3.05], o: DOOR(C.red)},
          {s: 45.10, w: 1.15, y: [0.65, 3.05], o: SASH(1)},
          {s: 48.20, w: 1.15, y: [0.65, 3.05], o: SASH(1)},
          {s: 50.80, w: 1.05, y: [0.25, 3.05], o: DOOR(C.red)},
          ...bayRow(40.50, 51.60, 4, [R1, R2, R3], {margin: 0.40, winW: 1.15, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fStreet);
      // Ekoplaza green sign fascia
      slab(tools, F.f, 5.60, 3.40, 5.40, 0.42, 0.16, C.copper, fl(5.60) - 0.04);
      drawSpeklagenAt(tools, F, 0.15, 11.00, [6.55, 9.45, 12.25], C.stone, fl(5.6));
      drawBalconyAt(tools, F, 15.20, 4.10, 2.20, 0.70, C.stone, fl(15.20));
      drawBalconyAt(tools, F, 24.50, 4.10, 2.40, 0.70, C.stone, fl(24.50));
      drawBalconyAt(tools, F, 46.00, 4.05, 8.80, 0.55, C.dark, fl(46.00));
      drawCorniceAt(tools, F, 0.00, 52.20, 12.40, 12.95, C.frame, 14, undefined, fl(26.0));
      for (const dx of [15.20, 24.50, 34.00, 46.00]) {
        drawDormerAt(tools, F, dx, 13.30, 1.55, 1.45, 0.90, C.frame, C.flatRoof, fl(dx) - 0.40);
      }
    },
  };

  // Curved waterside brick boathouse rear (w03-44)
  const fBoathouse: Front = {
    tag: 'w03-44',
    a: [12.87, -5.28],
    b: [1.55, -16.41],
    n: norm2(0.7008, -0.7134),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 15.89],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: bayRow(1.10, 14.80, 5, [[1.35, 3.85]], {margin: 0.45, winW: 1.45, sashO: SASH(2, C.stone)}),
      },
    ],
  };

  // Rear Singelgracht facades (w02-39)
  const fRearCanal: Front = {
    tag: 'w02-39',
    a: [41.31, 28.47],
    b: [7.32, 6.50],
    n: norm2(0.6282, -0.7781),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 40.50],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: bayRow(1.50, 39.20, 10, [[1.05, 3.15], R1, R2, R3], {margin: 0.45, winW: 1.25, sashO: SASH(2)}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fStreet, fBoathouse, fRearCanal]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 14.5,
    setbackColour: C.flatRoof,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.slate : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
