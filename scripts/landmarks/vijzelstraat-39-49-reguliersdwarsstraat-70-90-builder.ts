import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './vijzelstraat-39-49-reguliersdwarsstraat-70-90-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, RIBBON, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Vijzelstraat 39-49 & Reguliersdwarsstraat 70-90 (13 contiguous panden anchored at BAG 0363100012179397):
 *  - Vijzelstraat W front (N->S, s=0..27.05):
 *      #39 (p0, s=0..3.25) cream plastered spout gable with dark shopfront;
 *      #41 (p1, s=3.25..7.10) red-brown brick with stone bands & dormer;
 *      #43 (p2, s=7.10..11.38) red-brown 3-bay house with central canted bay, balcony & stepped gable;
 *      #45 (p3, s=11.38..15.79) tall charcoal 2-bay house with wide 3-part white bay windows & pedimented dormer;
 *      #49 The Albus (p4, s=16.07..27.05) 5-storey grey-brown hotel with glazed portal, paired sashes & mansard crest.
 *  - Reguliersdwarsstraat N front (E->W, s=0..81.08):
 *      #90 (p12, s=0..14.45) red-brown front with stone piers, central arched carriage portal & wide grid windows;
 *      #88 (p11, s=14.45..21.94) warm red-brown 3-bay house with curved white shopfront;
 *      #86 (p10, s=21.94..29.44) low dark brick with white pui;
 *      #80-84 (p9, s=29.44..44.04) charcoal 4-bay front with projecting white cornices;
 *      #76-78 (p8, s=44.04..56.14) low 2-storey dark brick with arched ground bays;
 *      #74 (p7, s=56.14..60.55) warm brown 3-bay house with twin dormers;
 *      #72 (p6, s=62.26..66.51) red-brown bell gable;
 *      #70 (p5, s=67.37..71.15) dark charcoal stepped gable;
 *      #39 flank (p0, s=71.71..81.08) cream plastered corner flank.
 */
export function buildVijzelstraat3949Reguliersdwarsstraat7090(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fVijzel: Front = {
    tag: 'w02-282',
    a: [-4.65, -0.11],
    b: [-10.46, 26.30],
    n: norm2(-0.977, -0.215),
    ownEdge: true,
    segs: [
      // #39 (p0, s=0..3.25)
      {
        s: [0, 3.25],
        bands: [[3.25, C.charcoal], [99, C.stone]],
        wins: [
          {s: 0.90, w: 0.85, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 2.35, w: 1.25, y: [0.35, 2.75], o: SHOP(2)},
          ...[0.95, 2.35].flatMap(s => [
            {s, w: 0.78, y: [3.85, 5.75] as [number, number], o: SASH(2)},
            {s, w: 0.78, y: [6.45, 8.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #41 (p1, s=3.25..7.10)
      {
        s: [3.25, 7.10],
        bands: [[3.25, C.stone], [99, C.red]],
        wins: [
          {s: 5.15, w: 2.85, y: [0.25, 2.85], o: SHOP(3)},
          ...[4.25, 6.10].flatMap(s => [
            {s, w: 1.05, y: [3.95, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.15, 9.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #43 (p2, s=7.10..11.38)
      {
        s: [7.10, 11.38],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: [
          {s: 8.15, w: 1.15, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 10.15, w: 1.75, y: [0.25, 2.85], o: SHOP(2)},
          ...[8.05, 9.25, 10.45].flatMap(s => [
            {s, w: 0.75, y: [4.05, 6.45] as [number, number], o: SASH(2)},
            {s, w: 0.75, y: [7.35, 9.55] as [number, number], o: SASH(2)},
          ]),
          {s: 9.25, w: 0.85, y: [10.45, 12.15], o: SASH(2)},
        ],
      },
      // #45 (p3, s=11.38..15.79)
      {
        s: [11.38, 15.79],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 13.60, w: 3.35, y: [0.25, 2.95], o: SHOP(3)},
          {s: 13.60, w: 3.10, y: [4.15, 6.75], o: RIBBON(3, 1)},
          {s: 13.60, w: 3.10, y: [7.75, 10.35], o: RIBBON(3, 1)},
          ...[12.50, 14.70].map(s => ({s, w: 1.15, y: [11.35, 13.55] as [number, number], o: SASH(2)})),
        ],
      },
      // #49 The Albus (p4, s=15.79..27.05)
      {
        s: [15.79, 27.05],
        bands: [[3.65, C.plinth], [99, C.brick]],
        wins: [
          {s: 17.55, w: 2.15, y: [0.35, 3.05], o: SHOP(2)},
          {s: 21.40, w: 3.85, y: [0.20, 4.95], o: SHOP(3)},
          {s: 25.35, w: 2.15, y: [0.35, 3.05], o: SHOP(2)},
          ...[17.55, 25.35].map(s => ({s, w: 1.55, y: [4.15, 6.25] as [number, number], o: SASH(2)})),
          ...[17.55, 19.85, 21.40, 22.95, 25.35].flatMap(s => [
            {s, w: 1.35, y: [7.15, 9.35] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [10.15, 12.35] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [13.15, 15.35] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [16.15, 18.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawGableTrim(tools, F, 1.62, 8.65, 2.20, 12.80, C.stone, false);
      // #41 stone bands & cornice
      for (const yB of [6.45, 9.55]) slab(tools, F.f, 5.18, yB, 3.60, 0.22, 0.22, C.stone, -0.10);
      drawCornice(tools, F, 3.30, 7.05, 9.75, 10.20, C.stone, 2);
      // #43 projecting balcony bay + stepped gable
      slab(tools, F.f, 9.25, 4.10, 1.25, 2.40, 0.55, C.stone, -0.10);
      slab(tools, F.f, 9.25, 6.50, 1.35, 0.72, 0.65, C.stone, -0.10);
      drawGableTrim(tools, F, 9.25, 12.10, 3.20, 13.40, C.stone, false);
      // #45 cornice + pedimented dormer
      drawCornice(tools, F, 11.45, 15.75, 14.35, 14.95, C.stone, 3);
      slab(tools, F.f, 13.60, 15.05, 2.15, 1.25, 0.45, C.stone, -0.10);
      // #49 Albus portal frame, cornice & central curved crest
      slab(tools, F.f, 21.40, 5.05, 4.35, 0.40, 0.45, C.plinth, -0.12);
      drawCornice(tools, F, 16.05, 26.95, 18.45, 19.15, C.stone, 5);
      slab(tools, F.f, 21.40, 19.25, 4.80, 2.65, 0.36, C.brick, -0.12);
      slab(tools, F.f, 21.40, 21.95, 5.10, 0.55, 0.42, C.stone, -0.12);
    },
  };

  const fRegDw: Front = {
    tag: 'w01-13',
    a: [76.17, 15.52],
    b: [-2.87, -2.53],
    n: norm2(0.223, -0.975),
    ownEdge: true,
    segs: [
      // #90 (p12, s=0..14.45)
      {
        s: [0, 14.45],
        bands: [[4.15, C.stone], [99, C.red]],
        wins: [
          {s: 2.35, w: 2.65, y: [0.20, 3.45], o: DOOR(C.walnut)},
          {s: 7.20, w: 2.45, y: [0.20, 3.65], o: DOOR(C.dark)},
          {s: 12.05, w: 2.65, y: [0.20, 3.45], o: DOOR(C.walnut)},
          ...[1.95, 4.55, 7.20, 9.85, 12.45].flatMap(s => [
            {s, w: 1.75, y: [4.85, 7.65] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.75, y: [8.65, 11.45] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.75, y: [12.35, 14.85] as [number, number], o: RIBBON(2, 1)},
          ]),
        ],
      },
      // #88 (p11, s=14.45..21.94)
      {
        s: [14.45, 21.94],
        bands: [[3.25, C.stone], [99, C.red]],
        wins: [
          {s: 16.30, w: 2.15, y: [0.35, 2.85], o: SHOP(2)},
          {s: 19.65, w: 2.15, y: [0.35, 2.85], o: SHOP(2)},
          ...[15.65, 18.20, 20.75].flatMap(s => [
            {s, w: 1.15, y: [3.95, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.25, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #86 (p10, s=21.94..29.44)
      {
        s: [21.94, 29.44],
        bands: [[3.25, C.stone], [99, C.charcoal]],
        wins: [
          {s: 23.65, w: 2.25, y: [0.25, 2.85], o: SHOP(2)},
          {s: 27.25, w: 2.35, y: [0.25, 2.85], o: SHOP(2)},
          ...[23.35, 25.70, 28.05].map(s => ({s, w: 1.15, y: [4.25, 7.15] as [number, number], o: SASH(2)})),
        ],
      },
      // #80-84 (p9, s=29.44..44.04)
      {
        s: [29.44, 44.04],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 32.10, w: 2.95, y: [0.25, 2.95], o: SHOP(3)},
          {s: 36.75, w: 1.95, y: [0.25, 2.95], o: SHOP(2)},
          {s: 41.45, w: 2.95, y: [0.25, 2.95], o: SHOP(3)},
          ...[31.20, 34.40, 37.60, 40.80, 42.90].flatMap(s => [
            {s, w: 1.25, y: [4.15, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [7.55, 9.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #76-78 (p8, s=44.04..56.14)
      {
        s: [44.04, 56.14],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 46.20, w: 2.35, y: [0.20, 2.85], o: SHOP(2)},
          {s: 50.10, w: 2.35, y: [0.20, 2.85], o: SHOP(2)},
          {s: 54.00, w: 2.35, y: [0.20, 2.85], o: SHOP(2)},
          ...[46.20, 50.10, 54.00].map(s => ({s, w: 1.55, y: [4.05, 6.55] as [number, number], o: SASH(2)})),
        ],
      },
      // #74 (p7, s=56.14..60.55)
      {
        s: [56.14, 60.55],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 58.35, w: 2.95, y: [0.25, 2.85], o: SHOP(3)},
          ...[57.25, 59.45].flatMap(s => [
            {s, w: 1.15, y: [3.95, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.15, 9.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #72 (p6, s=62.26..66.51)
      {
        s: [62.26, 66.51],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: [
          {s: 64.35, w: 2.85, y: [0.25, 2.85], o: SHOP(3)},
          ...[63.30, 65.40].flatMap(s => [
            {s, w: 0.95, y: [3.95, 6.35] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.05, 9.15] as [number, number], o: SASH(2)},
          ]),
          {s: 64.35, w: 0.85, y: [9.85, 11.45], o: SASH(2)},
        ],
      },
      // #70 (p5, s=67.37..71.15)
      {
        s: [67.37, 71.15],
        bands: [[3.15, C.stone], [99, C.charcoal]],
        wins: [
          {s: 68.30, w: 0.85, y: [0.35, 2.75], o: SASH(2)},
          {s: 70.10, w: 0.90, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...[68.30, 70.10].flatMap(s => [
            {s, w: 0.88, y: [3.85, 6.05] as [number, number], o: SASH(2)},
            {s, w: 0.88, y: [6.75, 8.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #39 Vijzelstraat 39 flank (p0, s=71.71..81.08)
      {
        s: [71.71, 81.08],
        bands: [[3.15, C.charcoal], [99, C.stone]],
        wins: [
          {s: 73.30, w: 1.65, y: [0.25, 2.75], o: SHOP(2)},
          {s: 76.10, w: 1.45, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 79.10, w: 2.15, y: [0.25, 2.75], o: SHOP(2)},
          ...[73.30, 76.10, 79.10].flatMap(s => [
            {s, w: 1.15, y: [3.85, 6.05] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [6.75, 8.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #90 stone ground piers & arched carriage lintel + upper cornice
      for (const sP of [0.55, 4.75, 9.65, 13.85]) slab(tools, F.f, sP, 0, 0.75, 4.15, 0.24, C.stone, -0.06);
      drawCornice(tools, F, 0.10, 14.35, 15.20, 15.75, C.stone, 6);
      // #88, #86, #80-84, #76-78, #74 cornices
      drawCornice(tools, F, 14.55, 21.85, 11.75, 12.25, C.stone, 4);
      drawCornice(tools, F, 22.05, 29.35, 8.55, 9.00, C.stone, 3);
      drawCornice(tools, F, 29.55, 43.95, 10.65, 11.35, C.stone, 5);
      drawCornice(tools, F, 44.15, 56.05, 7.35, 7.80, C.stone, 4);
      drawCornice(tools, F, 56.25, 60.45, 9.85, 10.35, C.stone, 2);
      // #72 bell gable, #70 stepped gable, #39 flank cornice
      drawGableTrim(tools, F, 64.38, 11.55, 2.80, 12.75, C.stone, true);
      drawGableTrim(tools, F, 69.26, 9.05, 2.40, 12.75, C.stone, false);
      drawCornice(tools, F, 71.80, 81.00, 8.50, 8.90, C.stone, 4);
    },
  };

  // Geelvinckssteeg alley east flank (w03-103, p12+p11)
  const fAlley: Front = {
    tag: 'w03-103',
    a: [76.50, 15.70],
    b: [71.00, 39.80],
    n: norm2(0.975, 0.222),
    ownEdge: true,
    segs: [
      {
        s: [0, 24.80],
        bands: [[99, C.red]],
        wins: [
          ...[3.2, 7.6, 12.4, 17.2, 21.8].flatMap(s => [
            {s, w: 1.05, y: [0.85, 3.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.55, 9.75] as [number, number], o: SASH(2)},
          ]),
          ...[3.2, 7.6, 12.4].map(s => ({s, w: 1.05, y: [10.65, 12.65] as [number, number], o: SASH(2)})),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.20, 24.50, 14.85, 15.40, C.stone, 6);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w)
    || (w.n[1] > 0.85 && w.cz > 27.0)
    || (Math.abs(w.cx - 5.31) < 0.9 && Math.abs(w.cz - 15.92) < 0.9);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [];
    if (w.yb < R1[0] - 0.35 && w.yt > R1[1] + 0.35) rows.push({y: R1, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}});
    if (w.yb < R2[0] - 0.35 && w.yt > R2[1] + 0.35) rows.push({y: R2, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}});
    if (w.yb < R3[0] - 0.35 && w.yt > R3[1] + 0.35) rows.push({y: R3, pitch: 2.7, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, w.yb > 14 ? C.charcoal : C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fVijzel, fRegDw, fAlley],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 19.0,
    setbackColour: C.charcoal,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
