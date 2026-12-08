import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, longBand, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './reguliersdwarsstraat-24-44-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, RG, RIBBON, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Reguliersdwarsstraat 24-44 South frontage ensemble (10 contiguous pands anchored at
 * BAG 0363100012254543 Reguliersdwarsstraat 26).
 *
 * Street chord runs E->W from #44 at s=0 to #26 at s=110.92.
 */
export function buildReguliersdwarsstraat2444(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // #44 (p9, s 0..21.99, yt=12.66): angled corner block on its own chord so cornice sits flush
  const f44: Front = {
    tag: 'w01-13',
    a: [104.60, 19.94],
    b: [83.30, 14.47],
    n: norm2(5.47, -21.30),
    ownEdge: true,
    segs: [
      {
        s: [0, 21.99],
        bands: [[3.65, C.stone], [99, C.brick]],
        wins: [
          ...[3.5, 9.5, 16.5].map(s => ({s, w: 3.80, y: [0.25, 3.05] as [number, number], o: SHOP(3)})),
          ...[6.5, 13.5, 20.0].map(s => ({s, w: 1.15, y: [0.20, 3.05] as [number, number], o: DOOR(C.dark)})),
          ...[2.2, 5.2, 8.2, 11.2, 14.2, 17.2, 20.2].flatMap(s => [
            {s, w: 1.45, y: [4.25, 6.65] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.45, y: [7.45, 9.75] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.45, y: [10.45, 12.15] as [number, number], o: RIBBON(2, 1)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      longBand(tools, F, 0.1, 21.9, 3.35, 3.85, 0.24, C.stone);
      drawCornice(tools, F, 0, 21.99, 12.05, 12.60, C.stone, 8);
    },
  };

  // #42 -> #26 (p8..p0, s 0..88.94 along [83.30, 14.47] -> [-3.44, -5.17])
  const fStreet: Front = {
    tag: 'w01-13',
    a: [83.30, 14.47],
    b: [-3.44, -5.17],
    n: norm2(19.64, -86.74),
    ownEdge: true,
    segs: [
      // #42 (p8, s 0.22..15.01, yt=9.54..12.19): dark charcoal commercial row
      {
        s: [0.22, 15.01],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          ...[4.52, 9.02, 12.82].map(s => ({s, w: 2.85, y: [0.25, 2.85] as [number, number], o: SHOP(2)})),
          ...[1.62, 6.82].map(s => ({s, w: 1.00, y: [0.20, 2.85] as [number, number], o: DOOR(C.dark)})),
          ...[1.52, 4.22, 6.92, 9.52, 12.02, 14.02].flatMap(s => [
            {s, w: 1.15, y: [3.95, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [6.85, 8.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #40 (p7, s 15.01..22.36, yt=11.33): brown brick 3-bay
      {
        s: [15.01, 22.36],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 17.42, w: 2.85, y: [0.25, 2.95], o: SHOP(3)},
          {s: 20.82, w: 1.05, y: [0.20, 2.95], o: DOOR(C.dark)},
          ...[16.32, 18.67, 21.02].flatMap(s => [
            {s, w: 1.25, y: [4.15, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [7.65, 9.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #38 (p6, s 22.36..26.82, yt=10.96): red-brown brick 2-bay
      {
        s: [22.36, 26.82],
        bands: [[3.45, C.charcoal], [99, C.red]],
        wins: [
          {s: 24.57, w: 2.95, y: [0.25, 2.95], o: SHOP(2)},
          ...[23.47, 25.67].flatMap(s => [
            {s, w: 1.15, y: [4.15, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.65, 9.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #36 SoHo pub (p5, s 27.38..37.32, st=7.38..8.00, yt=11.62): dark charcoal bell gable
      {
        s: [27.38, 37.32],
        bands: [[3.45, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 28.47, w: 0.90, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 30.82, w: 2.15, y: [0.25, 2.95], o: SHOP(2)},
          {s: 33.82, w: 2.15, y: [0.25, 2.95], o: SHOP(2)},
          {s: 36.17, w: 0.90, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...[28.57, 30.47, 32.37, 34.27, 36.17].flatMap(s => [
            {s, w: 1.15, y: [3.95, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.15, 9.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #32-#34 (p4, s 37.62..51.59, yt=10.58): twin 1886 red-brown brick Neo-Renaissance houses
      {
        s: [37.62, 51.59],
        bands: [[3.35, C.charcoal], [99, C.red]],
        wins: [
          {s: 39.42, w: 1.10, y: [0.20, 2.95], o: DOOR(C.dark)},
          {s: 42.82, w: 3.60, y: [0.25, 2.95], o: SHOP(3)},
          {s: 47.22, w: 3.60, y: [0.25, 2.95], o: SHOP(3)},
          {s: 50.32, w: 1.10, y: [0.20, 2.95], o: DOOR(C.dark)},
          ...[39.42, 41.62, 44.22, 46.42, 48.62, 50.52].flatMap(s => [
            {s, w: 1.25, y: [4.05, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [7.45, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #30 (p3, s 52.04..67.05, yt=8.87): long 2-storey dark charcoal former coachhouse
      {
        s: [52.04, 67.05],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 54.22, w: 2.20, y: [0.25, 2.95], o: SHOP(2)},
          {s: 56.92, w: 1.00, y: [0.20, 2.95], o: DOOR(C.dark)},
          {s: 59.82, w: 2.40, y: [0.25, 2.95], o: SHOP(2)},
          {s: 62.92, w: 1.00, y: [0.20, 2.95], o: DOOR(C.dark)},
          {s: 65.32, w: 2.10, y: [0.25, 2.95], o: SHOP(2)},
          ...[54.22, 57.12, 60.02, 62.92, 65.42].map(s => ({
            s, w: 1.45, y: [4.15, 6.75] as [number, number], o: SASH(2),
          })),
        ],
      },
      // #24 (p1, s 67.05..78.53, yt=8.44): brown brick coachhouse w/ wooden pilasters
      {
        s: [67.05, 78.53],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 69.52, w: 2.30, y: [0.25, 2.85], o: SHOP(2)},
          {s: 72.82, w: 1.15, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 75.92, w: 2.30, y: [0.25, 2.85], o: SHOP(2)},
          ...[69.22, 72.82, 76.22].map(s => ({s, w: 1.40, y: [4.05, 6.55] as [number, number], o: SASH(2)})),
        ],
      },
      // #26 (p0, s 78.53..88.94, yt=13.70): 1916 brown brick 4-storey house
      {
        s: [78.53, 88.94],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 81.52, w: 2.80, y: [0.25, 2.95], o: SHOP(3)},
          {s: 86.22, w: 2.40, y: [0.25, 2.95], o: SHOP(2)},
          ...[80.22, 82.72, 85.22, 87.42].flatMap(s => [
            {s, w: 1.25, y: [4.15, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [7.65, 10.15] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [10.85, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 3.00, 10.99, 8.95, 9.48, C.stone, 5);
      drawCornice(tools, F, 15.01, 22.36, 10.55, 11.25, C.stone, 4);
      drawCornice(tools, F, 22.36, 26.82, 10.25, 10.90, C.stone, 3);
      // #36 SoHo black shopfront canopy, twin wall lanterns & bell gable trim + oculus
      slab(tools, F.f, 32.35, 3.25, 9.50, 0.30, 0.95, C.charcoal, -0.06);
      for (const ls of [29.52, 35.17]) slab(tools, F.f, ls, 4.45, 0.26, 0.55, 0.34, C.charcoal, -0.06);
      drawGableTrim(tools, F, 32.35, 7.65, 5.20, 11.35, C.stone, false);
      slab(tools, F.f, 32.35, 9.85, 0.72, 0.72, 0.22, C.stone, -0.06);
      // #32-#34 sandstone pilasters, horizontal bands, curved pediments & cornice
      for (const sp of [40.52, 45.32, 49.52]) slab(tools, F.f, sp, 3.35, 0.38, 6.50, 0.22, C.stone, -0.06);
      for (const yB of [3.55, 6.95]) longBand(tools, F, 37.67, 51.52, yB, yB + 0.26, 0.24, C.stone);
      drawCornice(tools, F, 37.62, 51.59, 9.85, 10.50, C.stone, 8);
      // #30 & #24 white pilastered pui cornices + dormers
      longBand(tools, F, 52.04, 67.05, 3.25, 3.65, 0.45, C.stone);
      drawCornice(tools, F, 52.04, 67.05, 8.15, 8.80, C.stone, 8, 59.52);
      drawCornice(tools, F, 67.05, 78.53, 7.75, 8.38, C.stone, 6);
      drawCornice(tools, F, 78.53, 88.94, 12.95, 13.65, C.stone, 5);
    },
  };

  // #44 East flank (w02-103)
  const fEast: Front = {
    tag: 'w02-103',
    a: [100.24, 37.15],
    b: [104.16, 21.66],
    n: norm2(15.49, 3.92),
    segs: [
      {
        s: [0, 15.98],
        bands: [[3.65, C.stone], [99, C.brick]],
        wins: [2.2, 5.5, 8.8, 12.5].flatMap(s => [
          {s, w: 1.45, y: [4.25, 6.65] as [number, number], o: RIBBON(2, 1)},
          {s, w: 1.45, y: [7.45, 9.75] as [number, number], o: RIBBON(2, 1)},
          {s, w: 1.45, y: [10.45, 12.45] as [number, number], o: RIBBON(2, 1)},
        ]),
      },
    ],
  };

  // #26 West flank (w03-287)
  const fWest: Front = {
    tag: 'w03-287',
    a: [-3.44, -5.17],
    b: [-7.73, 1.23],
    n: norm2(-6.40, -4.29),
    segs: [
      {
        s: [0, 7.70],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [2.2, 5.5].flatMap(s => [
          {s, w: 1.20, y: [4.15, 6.85] as [number, number], o: SASH(2)},
          {s, w: 1.20, y: [7.65, 10.15] as [number, number], o: SASH(2)},
        ]),
      },
    ],
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w);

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
    fronts: [f44, fStreet, fEast, fWest],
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
