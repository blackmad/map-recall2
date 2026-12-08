import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './singel-498-504-reguliersdwarsstraat-23-31-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Singel 498-504, Sint Jorisstraat 4-6/30 & Reguliersdwarsstraat 23-31 (12 contiguous pands
 * anchored at BAG 0363100012168334 Singel 498H).
 */
export function buildSingel498504Reguliersdwarsstraat2331(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Singel N canal front E->W (#504 s=0 to #498H s=17.49)
  const fSingel: Front = {
    tag: 'w02-16',
    a: [21.95, -11.00],
    b: [5.11, -15.72],
    n: norm2(4.72, -16.84),
    ownEdge: true,
    segs: [
      // #504 (p3, s 0..3.98, yt=15.51..18.32): tall 1916 brown brick
      {
        s: [0, 3.98],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 1.95, w: 2.40, y: [0.25, 2.95], o: SHOP(2)},
          ...[1.15, 2.85].flatMap(s => [
            {s, w: 1.00, y: [4.25, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.65, 10.15] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.95, 13.15] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [13.55, 14.60] as [number, number], o: {...SASH(2), bars: [0.50]}},
          ]),
        ],
      },
      // #502A (p2, s 4.16..8.16, st=13.61, yt=17.08): dark charcoal scrolled neck gable
      {
        s: [4.16, 8.16],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 6.15, w: 2.50, y: [0.25, 2.95], o: SHOP(2)},
          ...[5.25, 7.05].flatMap(s => [
            {s, w: 1.00, y: [4.15, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.55, 9.95] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.75, 12.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #500A (p1, s 8.16..13.12, st=14.06, yt=18.38): brown brick scrolled bell gable
      {
        s: [8.16, 13.12],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 10.60, w: 3.10, y: [0.25, 2.95], o: SHOP(3)},
          ...[9.20, 10.65, 12.10].flatMap(s => [
            {s, w: 0.95, y: [4.15, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.55, 10.05] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.85, 13.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #498H (p0, s 13.12..17.49, yt=10.28): 1874 dark brick
      {
        s: [13.12, 17.49],
        bands: [[3.15, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 15.30, w: 2.75, y: [0.25, 2.85], o: SHOP(2)},
          ...[14.35, 16.25].flatMap(s => [
            {s, w: 1.05, y: [4.05, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.25, 9.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 3.98, 15.05, 15.50, C.stone, 0);
      drawGableTrim(tools, F, 6.16, 13.60, 3.40, 16.85, C.stone, true);
      drawGableTrim(tools, F, 10.64, 14.05, 4.10, 18.10, C.stone, true);
      drawCornice(tools, F, 13.12, 17.49, 9.65, 10.22, C.stone, 3);
    },
  };

  // Sint Jorisstraat East alley (w01-108)
  const fSintJoris: Front = {
    tag: 'w01-108',
    a: [14.98, 15.31],
    b: [22.73, -9.11],
    n: norm2(24.42, 7.75),
    ownEdge: true,
    segs: [
      {
        s: [0, 12.12],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: [1.5, 5.8, 10.0].flatMap(s => [
          {s, w: 1.05, y: [0.35, 2.65] as [number, number], o: SASH(2)},
          {s, w: 1.05, y: [3.85, 6.25] as [number, number], o: SASH(2)},
        ]),
      },
      // Singel 504 corner flank (s 12.12..25.76)
      {
        s: [12.12, 25.76],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          ...[14.2, 18.0, 21.6].map(s => ({s, w: 2.25, y: [0.25, 2.95] as [number, number], o: SHOP(2)})),
          {s: 24.4, w: 0.90, y: [0.20, 2.95], o: DOOR(C.dark)},
          ...[13.8, 16.8, 19.8, 22.8].flatMap(s => [
            {s, w: 1.15, y: [4.25, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.65, 10.15] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [10.95, 13.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      slab(tools, F.f, 18.80, 3.05, 8.20, 0.35, 0.85, C.red, -0.06);
      drawCornice(tools, F, 15.53, 25.62, 14.85, 15.55, C.stone, 6);
    },
  };

  // Reguliersdwarsstraat East chord (#27H -> #29 -> #31, s 0..15.16)
  const fReguliersE: Front = {
    tag: 'w04-196',
    a: [-3.05, 21.88],
    b: [11.91, 25.74],
    n: norm2(-3.86, 14.96),
    ownEdge: true,
    segs: [
      // #27H (p9, s 0..5.68, st=10.05, yt=14.23): brown brick spout gable
      {
        s: [0, 5.68],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 2.85, w: 3.60, y: [0.25, 2.85], o: SHOP(3)},
          ...[1.75, 3.95].flatMap(s => [
            {s, w: 1.25, y: [4.05, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [7.35, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #29 (p8, s 5.68..9.64, yt=10.26): dark charcoal 4-storey w/ Juliet rails
      {
        s: [5.68, 9.64],
        bands: [[3.15, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 7.65, w: 2.50, y: [0.25, 2.85], o: SHOP(2)},
          ...[6.75, 8.55].flatMap(s => [
            {s, w: 1.15, y: [3.95, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.25, 9.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #31 (p7, s 9.64..15.16, st=6.39..6.58, yt=11.29): brown brick stepped gable w/ white pui
      {
        s: [9.64, 15.16],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 11.40, w: 2.20, y: [0.25, 2.95], o: SHOP(2)},
          {s: 13.80, w: 1.10, y: [0.20, 2.95], o: DOOR(C.dark)},
          ...[10.80, 12.60, 14.20].map(s => ({s, w: 1.15, y: [4.05, 6.25] as [number, number], o: SASH(2)})),
        ],
      },
    ],
    extra: (tools, F) => {
      drawGableTrim(tools, F, 2.84, 10.05, 4.00, 14.00, C.stone, true);
      for (const s of [6.75, 8.55]) slab(tools, F.f, s, 3.95, 1.25, 0.72, 0.22, C.charcoal, -0.06);
      drawCornice(tools, F, 5.68, 9.64, 9.65, 10.22, C.stone, 3);
      drawGableTrim(tools, F, 12.40, 6.50, 4.20, 11.10, C.stone, false);
    },
  };

  // Reguliersdwarsstraat West bend (#23 -> #25H, s 0..8.46)
  const fReguliersW: Front = {
    tag: 'w08-216',
    a: [-10.15, 17.33],
    b: [-3.05, 21.88],
    n: norm2(-4.55, 7.10),
    ownEdge: true,
    segs: [
      // #23 (p11, s 0..3.95, st=7.17, yt=10.04): brown brick bell gable
      {
        s: [0, 3.95],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 1.95, w: 2.50, y: [0.25, 2.85], o: SHOP(2)},
          ...[1.15, 2.80].map(s => ({s, w: 1.05, y: [4.05, 6.45] as [number, number], o: SASH(2)})),
        ],
      },
      // #25H (p10, s 3.95..8.46, st=9.90, yt=13.47): dark charcoal 1718 straight cornice
      {
        s: [3.95, 8.46],
        bands: [[3.15, C.stone], [99, C.charcoal]],
        wins: [
          {s: 6.20, w: 2.95, y: [0.25, 2.85], o: SHOP(2)},
          ...[5.05, 7.35].flatMap(s => [
            {s, w: 1.15, y: [4.05, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.25, 9.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawGableTrim(tools, F, 1.98, 7.15, 3.20, 9.90, C.stone, true);
      drawCornice(tools, F, 3.95, 8.46, 9.35, 9.90, C.stone, 3, 6.20);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || (w.n[0] < -0.90 && w.cx < -10);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.5, w: 0.95, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.5, w: 0.95, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.5, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fSingel, fSintJoris, fReguliersE, fReguliersW],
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
