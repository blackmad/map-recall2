import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, longBand, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './singel-506-520-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Singel 506-520 & Sint Jorisstraat 51 (6 contiguous pands anchored at BAG 0363100012175812 Singel 506H).
 */
export function buildSingel506520(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Singel N canal front split at #514/#512 bend (E: #520H-#514, W: #512-#506H)
  const fSingelE: Front = {
    tag: 'w02-12',
    a: [47.32, 5.57],
    b: [25.12, 1.36],
    n: norm2(4.21, -22.20),
    ownEdge: true,
    segs: [
      // #520H (p5, s 0..5.84, yt=13.52): brown brick
      {
        s: [0, 5.84],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 2.90, w: 3.90, y: [0.25, 2.95], o: SHOP(3)},
          ...[1.30, 2.90, 4.50].flatMap(s => [
            {s, w: 1.05, y: [4.15, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.65, 10.15] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.85, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #518A (p4, s 5.84..17.11, st=14.47..14.73, yt=18.93): red brick w/ arched top colonnade
      {
        s: [5.84, 17.11],
        bands: [[3.35, C.charcoal], [10.95, C.red], [99, C.stone]],
        wins: [
          ...[8.20, 14.50].map(s => ({s, w: 3.60, y: [0.25, 3.05] as [number, number], o: SHOP(3)})),
          ...[7.10, 9.60, 12.20, 14.80].flatMap(s => [
            {s, w: 1.25, y: [4.15, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [7.85, 10.45] as [number, number], o: SASH(2)},
          ]),
          ...[6.8, 8.2, 9.6, 11.0, 12.4, 13.8, 15.2, 16.4].map(s => ({
            s, w: 0.95, y: [11.45, 14.05] as [number, number], o: SASH(2),
          })),
        ],
      },
      // #514 (p3, s 17.11..22.60, st=16.47, yt=20.66): narrow dark charcoal 5-storey
      {
        s: [17.11, 22.60],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 19.80, w: 3.60, y: [0.25, 3.05], o: SHOP(3)},
          ...[18.25, 19.85, 21.45].flatMap(s => [
            {s, w: 1.00, y: [4.15, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.65, 10.25] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [11.05, 13.35] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [14.05, 15.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 5.84, 12.85, 13.45, C.stone, 4);
      longBand(tools, F, 5.84, 17.11, 10.80, 11.20, 0.24, C.stone);
      drawCornice(tools, F, 5.84, 17.11, 14.20, 14.80, C.stone, 8);
      drawCornice(tools, F, 17.11, 22.60, 15.75, 16.40, C.stone, 4);
    },
  };

  const fSingelW: Front = {
    tag: 'w02-12',
    a: [25.12, 1.36],
    b: [-1.21, -5.52],
    n: norm2(6.88, -26.33),
    ownEdge: true,
    segs: [
      // #512 Gosschalk warehouse (p2, s 0..10.78, yt=16.07): brown brick + twin shutter bays
      {
        s: [0, 10.78],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          ...[2.6, 8.2].map(s => ({s, w: 3.80, y: [0.25, 3.05] as [number, number], o: SHOP(3)})),
          ...[1.50, 3.90, 6.80, 9.20].flatMap(s => [
            {s, w: 1.35, y: [4.25, 7.15] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [8.05, 10.85] as [number, number], o: SASH(2)},
            {s, w: 1.30, y: [11.65, 14.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Sint Jorisstraat 51 north wall (p1, s 10.78..21.29, yt=13.82)
      {
        s: [10.78, 21.29],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 16.02, w: 7.40, y: [0.25, 2.95], o: SHOP(5)},
          ...[12.42, 14.82, 17.22, 19.62].flatMap(s => [
            {s, w: 1.15, y: [4.15, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.55, 10.05] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [10.85, 12.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #506H (p0, s 21.29..27.21, st=10.25, yt=14.35): brown brick
      {
        s: [21.29, 27.21],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 24.22, w: 3.90, y: [0.25, 2.95], o: SHOP(3)},
          ...[22.52, 24.22, 25.92].flatMap(s => [
            {s, w: 1.10, y: [4.15, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.55, 9.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #512 Gosschalk red hoist shutters + stone crest & gable trim sunk -0.28m to meet recessed centre bay
      for (const ss of [3.02, 7.82]) {
        for (const yB of [4.35, 8.15, 11.75]) {
          slab(tools, F.f, ss, yB, 0.55, 2.30, 0.36, C.red, -0.28);
        }
      }
      slab(tools, F.f, 5.37, 14.90, 1.45, 1.35, 0.42, C.stone, -0.28);
      slab(tools, F.f, 2.37, 14.20, 0.48, 1.15, 0.42, C.stone, -0.28);
      slab(tools, F.f, 8.37, 14.20, 0.48, 1.15, 0.42, C.stone, -0.28);
      drawCornice(tools, F, 10.78, 21.29, 12.95, 13.55, C.stone, 6);
      drawGableTrim(tools, F, 24.22, 10.25, 3.80, 14.15, C.stone, true);
    },
  };

  // South courtyard/Reguliers-facing facade (w01-193, s 0..51.12)
  const fSouth: Front = {
    tag: 'w01-193',
    a: [-7.58, 16.73],
    b: [42.25, 28.12],
    n: norm2(-11.39, 49.83),
    ownEdge: true,
    segs: [
      {
        s: [0, 17.24],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [2.2, 5.5, 13.0, 15.6].flatMap(s => [
          {s, w: 1.25, y: [4.05, 6.65] as [number, number], o: SASH(2)},
          {s, w: 1.20, y: [7.35, 9.65] as [number, number], o: SASH(2)},
        ]),
      },
      // #512 rear red-brick 3-bay w/ Juliet balcony rails
      {
        s: [17.24, 28.30],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: [19.4, 22.8, 26.1].flatMap(s => [
          {s, w: 1.45, y: [4.15, 6.95] as [number, number], o: SASH(2)},
          {s, w: 1.45, y: [7.85, 10.65] as [number, number], o: SASH(2)},
          {s, w: 1.40, y: [11.55, 13.95] as [number, number], o: SASH(2)},
        ]),
      },
      {
        s: [28.30, 51.12],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [30.5, 33.2, 36.2, 39.2, 42.5, 47.5].flatMap(s => [
          {s, w: 1.25, y: [4.15, 6.75] as [number, number], o: SASH(2)},
          {s, w: 1.20, y: [7.65, 10.25] as [number, number], o: SASH(2)},
          {s, w: 1.15, y: [11.15, 13.35] as [number, number], o: SASH(2)},
        ]),
      },
    ],
    extra: (tools, F) => {
      // Taboo cafe canopy on flat #512 rear wall (sunk -0.08m into wall) + #512 rear Juliet balcony rails
      slab(tools, F.f, 22.75, 3.05, 10.50, 0.35, 0.98, C.charcoal, -0.08);
      for (const s of [22.8]) {
        slab(tools, F.f, s, 4.15, 1.55, 0.78, 0.24, C.charcoal, -0.06);
        slab(tools, F.f, s, 7.85, 1.55, 0.78, 0.24, C.charcoal, -0.06);
      }
    },
  };

  // West Sint Jorisstraat alley (w04-284) & East Openhartsteeg alley (w03-103)
  const fWestAlley: Front = {
    tag: 'w04-284',
    a: [-1.21, -5.52],
    b: [-7.59, 16.66],
    n: norm2(-22.18, -6.38),
    segs: [
      {
        s: [0, 23.08],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [2.5, 5.8, 12.5, 16.0, 20.5].flatMap(s => [
          {s, w: 1.15, y: [4.05, 6.65] as [number, number], o: SASH(2)},
          {s, w: 1.10, y: [7.45, 9.75] as [number, number], o: SASH(2)},
        ]),
      },
    ],
  };

  const fEastAlley: Front = {
    tag: 'w03-103',
    a: [42.25, 28.12],
    b: [47.32, 5.57],
    n: norm2(22.55, 5.07),
    segs: [
      {
        s: [0, 23.12],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [2.2, 6.2, 12.5, 16.0, 20.5].flatMap(s => [
          {s, w: 1.15, y: [4.05, 6.65] as [number, number], o: SASH(2)},
          {s, w: 1.10, y: [7.45, 9.75] as [number, number], o: SASH(2)},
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
    fronts: [fSingelE, fSingelW, fSouth, fWestAlley, fEastAlley],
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
