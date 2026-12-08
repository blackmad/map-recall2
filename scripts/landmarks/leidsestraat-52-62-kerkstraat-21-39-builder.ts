import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './leidsestraat-52-62-kerkstraat-21-39-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Leidsestraat 52-62 / Kerkstraat 21-39 (12 panden, 1635-1905):
 * Kerkstraat coach house & terrace row turning into Leidsestraat (RM 2823-2825, 2828, 3427, 3429-3430).
 */
export function buildLeidsestraat5262Kerkstraat2139(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Kerkstraat 21-39 + #62 side (SW, deg=226, L=72.53): p=11 (#21) .. p=3 (#62)
  const fKerk: Front = {
    tag: 'w01-226',
    a: [-64.92, -32.17],
    b: [-14.94, 20.39],
    n: norm2(-0.7247, 0.6891),
    ownEdge: true,
    segs: [
      {
        // #21 (p=11, s=0..5.97, st=10.60, yt=15.55): red-brown brick 3-bay
        s: [0, 5.97],
        bands: [[1.15, C.plinth], [99, C.red]],
        wins: [
          {s: 1.15, w: 0.90, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...[3.05, 4.85].map(s => ({s, w: 1.00, y: [0.85, 3.25] as [number, number], o: SASH(2)})),
          ...[1.15, 3.05, 4.85].flatMap(s => [
            {s, w: 0.95, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.65, 9.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #23 (p=10, s=5.99..20.85, yt=6.71): 2-storey brown brick coach house with 5 dark carriage doors
        s: [5.99, 20.85],
        bands: [[3.65, C.stone], [99, C.brick]],
        wins: [
          ...[7.65, 10.60, 13.55, 16.50].map(s => ({s, w: 1.95, y: [0.15, 3.15] as [number, number], o: DOOR(C.dark)})),
          {s: 19.35, w: 0.95, y: [0.15, 2.95], o: DOOR(C.dark)},
          ...[7.65, 10.60, 13.55, 16.50, 19.35].map(s => ({s, w: 1.05, y: [4.20, 5.95] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #25 (p=9, s=20.85..27.07, yt=13.66): tall 4-storey charcoal brick with central loft shutter
        s: [20.85, 27.07],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 25.85, w: 0.95, y: [0.25, 2.95], o: DOOR(C.dark)},
          ...[22.10, 23.95].map(s => ({s, w: 1.05, y: [1.35, 3.75] as [number, number], o: SASH(2)})),
          ...[22.10, 23.95, 25.85].flatMap(s => [
            {s, w: 1.05, y: [4.75, 7.45] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [8.40, 10.75] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [11.45, 12.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #27 (p=8, s=27.07..34.64, yt=12.62): brown brick 4-bay with ground garage/shopfront
        s: [27.07, 34.64],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 29.05, w: 2.35, y: [0.20, 2.85], o: SHOP(2)},
          {s: 33.45, w: 0.90, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...[28.10, 30.05, 31.85, 33.65].flatMap(s => [
            {s, w: 0.95, y: [4.05, 6.65] as [number, number], o: SASH(2)},
            {s, w: 0.92, y: [7.55, 9.85] as [number, number], o: SASH(2)},
            {s, w: 0.88, y: [10.65, 11.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #29 (p=7, s=34.85..39.64, split at 36.92, yt=12.79): charcoal 2-bay
        s: [34.85, 39.64],
        bands: [[3.15, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 35.88, w: 0.90, y: [0.20, 2.80], o: DOOR(C.dark)},
          {s: 38.28, w: 1.35, y: [0.35, 2.80], o: SHOP(2)},
          ...[35.88, 38.28].flatMap(s => [
            {s, w: 1.00, y: [4.05, 6.65] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.55, 9.85] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.65, 11.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #33 (p=6, s=39.62..47.19, yt=15.82): brown brick 4-bay 1905 house
        s: [39.62, 47.19],
        bands: [[3.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 40.70, w: 0.95, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[42.65, 44.55, 46.25].map(s => ({s, w: 1.05, y: [0.85, 3.15] as [number, number], o: SASH(2)})),
          ...[40.70, 42.65, 44.55, 46.25].flatMap(s => [
            {s, w: 1.00, y: [4.25, 6.95] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.90, 10.45] as [number, number], o: SASH(2)},
            {s, w: 0.92, y: [11.35, 13.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #35-37 (p=5, s=47.20..57.37, splits at 49.93, 52.97, 56.34, st=12.01): red-brown brick corner house
        s: [47.20, 57.37],
        bands: [[3.35, C.plinth], [99, C.red]],
        wins: [
          {s: 48.56, w: 1.15, y: [0.35, 2.95], o: DOOR(C.dark)},
          {s: 51.35, w: 1.85, y: [0.35, 2.95], o: SHOP(2)},
          {s: 54.65, w: 1.85, y: [0.35, 2.95], o: SHOP(2)},
          ...[48.56, 51.35, 54.65].flatMap(s => [
            {s, w: 1.10, y: [4.25, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.75, 10.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #39 (p=4, s=57.35..61.79, st=11.65): charcoal brick with shopfront & awning
        s: [57.35, 61.79],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 59.57, w: 3.10, y: [0.25, 2.95], o: SHOP(3)},
          ...[58.45, 60.65].flatMap(s => [
            {s, w: 1.15, y: [4.25, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.85, 10.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #62 side (p=3, s=61.79..72.53, yt=12.91): red-brown brick
        s: [61.79, 72.53],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: [
          {s: 63.10, w: 0.95, y: [0.25, 2.90], o: DOOR(C.dark)},
          ...[65.50, 68.30, 70.95].map(s => ({s, w: 1.35, y: [0.45, 2.95] as [number, number], o: SHOP(2)})),
          ...[63.10, 65.50, 68.30, 70.95].flatMap(s => [
            {s, w: 1.05, y: [4.15, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.65, 10.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawGableTrim(tools, F, 2.98, 10.60, 3.60, 15.25, C.stone, false);
      slab(tools, F.f, 13.42, 6.15, 14.78, 0.53, 0.62, C.stone, -0.35);
      drawCornice(tools, F, 20.85, 27.07, 13.05, 13.65, C.stone, 4, 23.95);
      drawCornice(tools, F, 27.07, 34.64, 12.05, 12.60, C.stone, 5);
      drawCornice(tools, F, 34.85, 39.64, 12.20, 12.75, C.stone, 4);
      slab(tools, F.f, 43.40, 15.05, 7.45, 0.60, 0.72, C.stone, -0.46);
      slab(tools, F.f, 52.28, 11.45, 10.08, 0.55, 0.62, C.stone, -0.35);
      slab(tools, F.f, 59.57, 2.75, 3.90, 0.45, 0.65, C.walnut, -0.20); // #39 awning
      drawCornice(tools, F, 61.79, 72.53, 12.30, 12.90, C.stone, 6);
    },
  };

  // Leidsestraat 62-52 (SE, deg=142, L=26.25): p=3 (#62) .. p=0 (#52)
  const fLeidse: Front = {
    tag: 'w02-134',
    a: [-12.76, 20.06],
    b: [8.03, 4.04],
    n: norm2(0.6105, 0.7920),
    ownEdge: true,
    segs: [
      {
        // #62 (p=3, s=0..2.52, st=12.57): red-brown brick
        s: [0, 2.52],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: [
          {s: 1.26, w: 1.35, y: [0.35, 2.95], o: SHOP(2)},
          {s: 1.26, w: 1.15, y: [4.15, 6.85], o: SASH(2)},
          {s: 1.26, w: 1.10, y: [7.80, 10.35], o: SASH(2)},
        ],
      },
      {
        // #58 (p=1, s=5.75..9.39, yt=15.47): charcoal brick
        s: [5.75, 9.39],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 7.57, w: 2.35, y: [0.35, 2.95], o: SHOP(2)},
          ...[6.65, 8.50].flatMap(s => [
            {s, w: 1.00, y: [4.15, 6.85] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.80, 10.35] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [11.25, 13.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #54 (p=5, s=13.56..19.77, yt=14.71): red-brown brick
        s: [13.56, 19.77],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: [
          {s: 16.66, w: 4.50, y: [0.25, 2.95], o: SHOP(3)},
          ...[14.65, 16.66, 18.65].flatMap(s => [
            {s, w: 1.10, y: [4.15, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.80, 10.35] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [11.25, 13.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #52 (p=0, s=19.78..26.25, yt=15.87): grey MANFIELD shopfront under brown brick upper floors
        s: [19.78, 26.25],
        bands: [[3.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 23.00, w: 4.60, y: [0.25, 3.05], o: SHOP(3)},
          ...[20.95, 23.00, 25.05].flatMap(s => [
            {s, w: 1.15, y: [4.35, 7.15] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [8.10, 10.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [11.65, 13.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 5.75, 9.39, 14.80, 15.45, C.stone, 3);
      drawCornice(tools, F, 13.56, 26.25, 14.15, 14.70, C.stone, 8);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || w.yb > 0.5 || w.len < 2.8 || w.yt < 5.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: [0.8, 3.2], pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}},
      {y: [4.2, 6.8], pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: [7.8, 9.8], pitch: 2.8, w: 0.95, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fKerk, fLeidse],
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
