import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './rembrandtplein-19-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawCanopyAt,
  drawPilastersAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  RIBBON,
  SHOP,
  type MultiPandSrc,
} from './ag03-north-kit';

/**
 * Rembrandtplein 19 — NH Caransa Hotel & Three Sisters Pub (1 pand):
 * Sweeping 38m curved-corner modernist concrete ribbon facade (6 hotel levels)
 * rising above a dark-timber pub/restaurant shopfront canopy along Rembrandtplein.
 */
export function buildRembrandtplein19(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const hotelRows: [number, number][] = [
    [4.60, 6.45],
    [7.40, 9.25],
    [10.20, 12.05],
    [13.00, 14.85],
    [15.80, 17.65],
    [18.60, 20.45],
  ];

  const fMain: Front = {
    tag: 'w01-95',
    a: [9.96, 14.92],
    b: [13.14, -22.89],
    n: norm2(0.9965, 0.0838),
    ownEdge: true,
    segs: [
      // Low dark pub entrance wing (s=0..3.87, yt=4.90)
      {
        s: [0, 3.87],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 1.93, w: 2.80, y: [0.25, 3.25], o: SHOP(3, C.dark)},
        ],
      },
      // Main 7-storey hotel block (s=3.87..33.24, yt=22.50): dark pub ground + concrete upper ribbons
      {
        s: [3.87, 33.24],
        bands: [[3.95, C.charcoal], [99, C.plinth]],
        wins: [
          {s: 8.20, w: 6.40, y: [0.25, 3.35], o: SHOP(5, C.dark)},
          {s: 15.20, w: 5.40, y: [0.25, 3.35], o: SHOP(4, C.dark)},
          {s: 21.80, w: 5.40, y: [0.25, 3.35], o: SHOP(4, C.dark)},
          {s: 28.90, w: 5.40, y: [0.25, 3.35], o: SHOP(4, C.dark)},
          ...hotelRows.flatMap(([y0, y1]) => [
            {s: 11.40, w: 12.80, y: [y0, y1] as [number, number], o: RIBBON(8, 1)},
            {s: 25.80, w: 12.60, y: [y0, y1] as [number, number], o: RIBBON(8, 1)},
          ]),
        ],
      },
      // North hotel stepdown (s=33.24..35.24, yt=16.80)
      {
        s: [33.24, 35.24],
        bands: [[3.95, C.charcoal], [99, C.plinth]],
        wins: [
          {s: 34.24, w: 1.25, y: [0.25, 3.25], o: DOOR(C.dark)},
          ...[hotelRows[0], hotelRows[1], hotelRows[2], hotelRows[3]].map(([y0, y1]) => ({
            s: 34.24,
            w: 1.35,
            y: [y0, y1] as [number, number],
            o: RIBBON(1, 1),
          })),
        ],
      },
      // North 1-storey base (s=35.24..37.94, yt=5.04)
      {
        s: [35.24, 37.94],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 36.55, w: 1.80, y: [0.25, 3.15], o: SHOP(2, C.dark)},
        ],
      },
    ],
    extra: (tools, F) => {
      const fm = frontOutFn(src, fMain);
      drawCanopyAt(tools, F, 18.55, 3.85, 29.0, 1.15, C.charcoal, C.stone, fm(18.55));
      // Projecting horizontal concrete spandrel bands between ribbon floors
      for (const bandY of [6.75, 9.55, 12.35, 15.15, 17.95, 20.75]) {
        slab(tools, F.f, 18.55, bandY, 29.10, 0.34, 0.24, C.stone, fm(18.55) - 0.08);
      }
      drawPilastersAt(tools, F, [4.25, 18.60, 32.90], 3.95, 22.10, 0.45, C.plinth, fm(18.55));
    },
  };

  const fSouthPub: Front = {
    tag: 'w02-178',
    a: [1.78, 15.20],
    b: [9.96, 14.92],
    n: norm2(0.0342, 0.9994),
    ownEdge: true,
    segs: [
      {
        s: [0, 8.18],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 4.09, w: 6.20, y: [0.25, 3.25], o: SHOP(5, C.dark)},
        ],
      },
    ],
    extra: (tools, F) => {
      const fs = frontOutFn(src, fSouthPub);
      drawAwningAt(tools, F, 4.09, 3.55, 6.80, 0.90, C.charcoal, fs(4.09));
    },
  };

  const fWestWing: Front = {
    tag: 'w03-356',
    a: [1.05, -17.41],
    b: [-4.95, -17.00],
    n: norm2(-0.0682, -0.9977),
    ownEdge: true,
    segs: [
      {
        s: [0, 6.01],
        bands: [[3.95, C.charcoal], [99, C.brick]],
        wins: [
          {s: 3.10, w: 3.80, y: [0.25, 3.15], o: SHOP(3, C.dark)},
          ...hotelRows.map(([y0, y1]) => ({
            s: 3.25,
            w: 4.20,
            y: [y0, y1] as [number, number],
            o: RIBBON(3, 1),
          })),
        ],
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.plinth);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fMain, fSouthPub, fWestWing],
    wall: C.plinth,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 22.3,
    setbackColour: C.plinth,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
