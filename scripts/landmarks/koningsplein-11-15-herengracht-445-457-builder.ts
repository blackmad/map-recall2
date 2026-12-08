import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, longBand, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './koningsplein-11-15-herengracht-445-457-footprints.json';
import {C, DOOR, drawCornice, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Koningsplein 11-15, Reguliersdwarsstraat 4-6 & Herengracht 445-457 (10 contiguous pands anchored
 * at BAG 0363100012176248 Koningsplein 15).
 */
export function buildKoningsplein1115Herengracht445457(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Koningsplein 15 NW plaza front (s 0..9.42)
  const fKoningsplein: Front = {
    tag: 'w03-313',
    a: [6.60, -4.72],
    b: [-1.63, -0.14],
    n: norm2(-4.58, -8.23),
    ownEdge: true,
    segs: [
      {
        s: [0, 9.42],
        bands: [[5.55, C.charcoal], [99, C.brick]],
        wins: [
          {s: 4.70, w: 6.20, y: [0.25, 4.45], o: SHOP(4)},
          ...[2.20, 4.00, 5.80, 7.60].flatMap(s => [
            {s, w: 1.15, y: [5.95, 8.65] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [9.55, 12.15] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [13.05, 15.25] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [16.15, 18.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      for (const sp of [1.45, 7.95]) slab(tools, F.f, sp, 0, 0.42, 5.02, 0.42, C.charcoal, 0.14);
      slab(tools, F.f, 4.70, 5.05, 7.40, 0.40, 0.42, C.stone, 0.14);
      // 3rd-storey rectangular erker surround framing [4.00, 5.80] bays
      slab(tools, F.f, 3.10, 9.25, 0.35, 3.10, 0.32, C.stone, -0.06);
      slab(tools, F.f, 6.70, 9.25, 0.35, 3.10, 0.32, C.stone, -0.06);
      slab(tools, F.f, 4.90, 9.10, 3.95, 0.35, 0.36, C.stone, -0.06);
      slab(tools, F.f, 4.90, 12.25, 3.95, 0.35, 0.36, C.stone, -0.06);
      drawCornice(tools, F, 1.39, 9.26, 19.65, 20.95, C.stone, 5);
    },
  };

  // Herengracht SW canal front (#445 -> #457, s 0..47.37)
  const fHeren: Front = {
    tag: 'w02-223',
    a: [-2.01, 0.67],
    b: [32.46, 33.17],
    n: norm2(-32.50, 34.47),
    ownEdge: true,
    segs: [
      // Koningsplein 15 Herengracht return (p0, s 0..5.94)
      {
        s: [0, 5.94],
        bands: [[5.10, C.charcoal], [99, C.brick]],
        wins: [
          {s: 2.95, w: 3.80, y: [0.25, 4.45], o: SHOP(3)},
          ...[1.70, 4.20].flatMap(s => [
            {s, w: 1.25, y: [5.95, 8.65] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [9.55, 12.15] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [13.05, 15.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #445C-#447 (p4, s 5.94..17.99)
      {
        s: [5.94, 17.99],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 7.40, w: 1.15, y: [2.35, 5.35], o: DOOR(C.dark)},
          ...[9.60, 11.80, 15.80].map(s => ({s, w: 1.15, y: [0.45, 1.65] as [number, number], o: SASH(2)})),
          ...[9.60, 11.80, 15.80].map(s => ({s, w: 1.25, y: [2.55, 5.85] as [number, number], o: SASH(3)})),
          ...[7.40, 9.60, 11.80, 15.80].flatMap(s => [
            {s, w: 1.20, y: [6.75, 9.65] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [10.45, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #449A (p5, s 17.99..22.21, yt=15.56): cream white 3-bay house
      {
        s: [17.99, 22.21],
        bands: [[2.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 19.10, w: 0.90, y: [2.35, 5.25], o: DOOR(C.dark)},
          ...[20.95].map(s => ({s, w: 1.05, y: [0.45, 1.65] as [number, number], o: SASH(2)})),
          ...[20.95].map(s => ({s, w: 1.10, y: [2.55, 5.75] as [number, number], o: SASH(3)})),
          ...[19.10, 20.95].flatMap(s => [
            {s, w: 1.05, y: [6.65, 9.45] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.25, 12.45] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [13.05, 14.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #451 (p6, s 22.97..27.65, yt=16.28): narrow 2-bay brown brick house
      {
        s: [22.97, 27.65],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 26.40, w: 0.95, y: [0.35, 1.95], o: {...DOOR(C.dark), bars: undefined}},
          {s: 24.25, w: 1.10, y: [0.45, 1.75], o: SASH(2)},
          ...[24.25, 26.40].flatMap(s => [
            {s, w: 1.15, y: [2.65, 5.85] as [number, number], o: SASH(3)},
            {s, w: 1.10, y: [6.75, 9.45] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [10.35, 12.55] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [13.35, 14.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #453 (p7, s 27.65..32.36, yt=15.38): white stucco/stone 3-bay house
      {
        s: [27.65, 32.36],
        bands: [[2.55, C.plinth], [99, C.stone]],
        wins: [
          {s: 28.65, w: 0.95, y: [0.25, 2.25], o: {...DOOR(C.dark), bars: undefined}},
          ...[30.15, 31.45].map(s => ({s, w: 0.95, y: [0.45, 2.15] as [number, number], o: SASH(2)})),
          ...[28.65, 30.15, 31.45].flatMap(s => [
            {s, w: 0.95, y: [3.25, 6.25] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.15, 9.65] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.55, 12.65] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [13.15, 14.15] as [number, number], o: {...SASH(2), bars: [0.50]}},
          ]),
        ],
      },
      // #455A (p8, s 32.36..39.93, yt=20.85): tall 3-bay brown brick mansion
      {
        s: [32.36, 39.93],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 34.00, w: 1.15, y: [2.45, 5.65], o: DOOR(C.dark)},
          ...[36.15, 38.30].map(s => ({s, w: 1.20, y: [0.45, 1.75] as [number, number], o: SASH(2)})),
          ...[36.15, 38.30].map(s => ({s, w: 1.25, y: [2.65, 6.15] as [number, number], o: SASH(3)})),
          ...[34.00, 36.15, 38.30].flatMap(s => [
            {s, w: 1.25, y: [7.15, 10.45] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [11.45, 14.35] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [15.25, 17.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #457A (p9, s 39.91..47.37, yt=16.91): 3-bay dark charcoal brick over stone souterrain
      {
        s: [39.91, 47.37],
        bands: [[2.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 41.40, w: 1.15, y: [2.45, 5.45], o: DOOR(C.dark)},
          ...[43.65, 45.90].map(s => ({s, w: 1.15, y: [0.45, 1.75] as [number, number], o: SASH(2)})),
          ...[43.65, 45.90].map(s => ({s, w: 1.25, y: [2.65, 5.95] as [number, number], o: SASH(3)})),
          ...[41.40, 43.65, 45.90].flatMap(s => [
            {s, w: 1.20, y: [6.95, 9.95] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [10.85, 13.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 5.94, 16.95, 17.90, C.stone, 4);
      drawStoop(tools, F, 7.40, 2.00, 2.05, 1.40, true);
      drawCornice(tools, F, 5.94, 13.95, 12.65, 13.45, C.stone, 4);
      drawStoop(tools, F, 19.10, 1.85, 2.05, 1.35, true);
      drawCornice(tools, F, 17.99, 22.21, 14.55, 15.50, C.stone, 3);
      drawCornice(tools, F, 22.97, 27.65, 15.25, 16.20, C.stone, 3, 25.31);
      drawCornice(tools, F, 27.65, 32.36, 14.70, 15.35, C.stone, 0);
      drawStoop(tools, F, 34.00, 2.05, 2.15, 1.40, true);
      drawCornice(tools, F, 32.36, 39.93, 18.95, 20.75, C.stone, 6);
      drawStoop(tools, F, 41.40, 2.05, 2.10, 1.40, true);
      drawCornice(tools, F, 39.91, 47.37, 15.85, 16.85, C.stone, 5);
    },
  };

  // Reguliersdwarsstraat 4-6 & Koningsplein 11 NE front (s 0..39.82)
  const fReguliers: Front = {
    tag: 'w01-33',
    a: [52.95, 11.50],
    b: [19.68, -10.38],
    n: norm2(21.88, -33.27),
    ownEdge: true,
    segs: [
      // #457A/#455A rear (s 0..19.97)
      {
        s: [0, 19.97],
        bands: [[99, C.brick]],
        wins: [2.2, 5.2, 9.2, 13.0, 17.5].flatMap(s => [
          {s, w: 1.15, y: RG, o: SASH(2)},
          {s, w: 1.15, y: R1, o: SASH(2)},
          {s, w: 1.10, y: R2, o: SASH(2)},
        ]),
      },
      // Reguliersdwarsstraat 6 (p3, s 20.92..24.32, yt=9.43): dark charcoal 2-bay shopfront
      {
        s: [20.92, 24.32],
        bands: [[3.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 22.60, w: 2.35, y: [0.25, 2.90], o: SHOP(2)},
          ...[21.85, 23.45].flatMap(s => [
            {s, w: 0.95, y: [3.95, 6.25] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [6.85, 8.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Reguliersdwarsstraat 4H (p2, s 24.61..30.11, yt=10.21): dark charcoal w/ black & gold shopfront
      {
        s: [24.61, 30.11],
        bands: [[3.65, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 26.85, w: 3.15, y: [0.25, 2.85], o: SHOP(3)},
          {s: 29.20, w: 0.95, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...[25.75, 27.40, 29.05].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.45, 9.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Koningsplein 11 (p1, s 30.29..39.82, yt=16.41..20.86): brick over grey stone shopfront
      {
        s: [30.29, 39.82],
        bands: [[3.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 32.40, w: 2.85, y: [0.25, 3.05], o: SHOP(3)},
          {s: 36.80, w: 2.65, y: [0.25, 3.05], o: SHOP(2)},
          ...[31.60, 33.40, 35.60, 38.40].flatMap(s => [
            {s, w: 1.15, y: [4.65, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [8.55, 11.45] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [12.35, 14.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 20.92, 24.32, 8.85, 9.38, C.stone, 2);
      // #4H gilded pilaster shopfront cornice
      slab(tools, F.f, 27.35, 3.15, 5.20, 0.45, 0.24, C.charcoal, -0.06);
      drawCornice(tools, F, 24.61, 30.11, 9.60, 10.15, C.stone, 3);
      // Koningsplein 11 stone fascia sign band
      slab(tools, F.f, 35.00, 3.25, 9.10, 0.55, 0.24, C.stone, -0.06);
      drawCornice(tools, F, 30.29, 34.42, 15.45, 16.35, C.stone, 3);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || (w.n[0] * 0.70 + w.n[1] * 0.71 > 0.90 && w.cx > 45);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.6, w: 0.95, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.6, w: 0.95, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.6, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fKoningsplein, fHeren, fReguliers],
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
