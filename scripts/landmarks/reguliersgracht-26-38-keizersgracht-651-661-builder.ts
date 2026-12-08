import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './reguliersgracht-26-38-keizersgracht-651-661-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, RG, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Reguliersgracht 26-38 & Keizersgracht 651-661 corner ensemble (12 contiguous pands anchored at
 * BAG 0363100012169156 Reguliersgracht 26).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/reguliersgracht-26-38-keizersgracht-651-661-brief.md & per-pand crops:
 *  - Reguliersgracht E North chord (#30 s=0..6.32, #28 s=6.32..12.73, #26 s=12.73..18.85);
 *  - Reguliersgracht E South chord (#38/#661 corner s=0..6.44, white #36 s=6.44..12.12,
 *    charcoal #34 w/ twin stoops & neck gable s=12.12..18.25, brick #32 w/ oculus neck gable s=18.25..24.56);
 *  - Keizersgracht S chord (#651 French Juliet balconies s=0..2.84, #653 attic balcony s=2.84..7.10,
 *    #655 terracotta window awnings s=7.10..10.86, #657 projecting 2-storey white timber erker s=10.86..14.64,
 *    #659 charcoal w/ gothic stoop & garlanded neck gable s=14.64..20.75, #661 brick corner mansion s=20.75..32.38).
 */
export function buildReguliersgracht2638Keizersgracht651661(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Reguliersgracht E-North (#30 -> #28 -> #26, S->N)
  const fEastNorth: Front = {
    tag: 'w01-88',
    a: [10.41, 13.53],
    b: [9.76, -5.31],
    n: norm2(0.9994, -0.0345),
    ownEdge: true,
    segs: [
      // #30 (pand 2, s 0..6.32) — dark charcoal 3-bay, right stoop
      {
        s: [0, 6.32],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 1.35, w: 1.05, y: [1.55, 4.35], o: SASH(2)},
          {s: 3.15, w: 1.05, y: [1.55, 4.35], o: SASH(2)},
          {s: 5.05, w: 1.00, y: [1.55, 4.35], o: DOOR(C.dark)},
          ...[1.35, 3.15, 5.05].flatMap(s => [
            {s, w: 1.05, y: [5.05, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [8.35, 10.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #28 (pand 1, s 6.32..12.73) — dark brown brick, twin doors right
      {
        s: [6.32, 12.73],
        bands: [[0.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 7.25, w: 1.05, y: [0.65, 3.35], o: SASH(2)},
          {s: 8.85, w: 1.05, y: [0.65, 3.35], o: SASH(2)},
          {s: 10.45, w: 0.90, y: [0.62, 3.35], o: DOOR(C.dark)},
          {s: 11.75, w: 0.90, y: [0.62, 3.35], o: DOOR(C.dark)},
          ...[7.45, 9.55, 11.55].flatMap(s => [
            {s, w: 1.10, y: [4.15, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.55, 9.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #26 (pand 0, s 12.73..18.85) — dark charcoal over grey stone ground floor, shutters
      {
        s: [12.73, 18.85],
        bands: [[3.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 13.85, w: 0.95, y: [0.45, 3.00], o: DOOR(C.dark)},
          {s: 15.75, w: 1.05, y: [0.55, 3.00], o: SASH(2)},
          {s: 17.65, w: 1.05, y: [0.55, 3.00], o: SASH(2)},
          ...[13.85, 15.75, 17.65].flatMap(s => [
            {s, w: 1.05, y: [4.15, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.65, 9.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawStoop(tools, F, 5.05, 1.85, 1.35, 1.25);
      drawCornice(tools, F, 0, 6.32, 10.75, 11.55, C.stone, 4);
      slab(tools, F.f, 3.15, 11.55, 1.40, 1.20, 0.78, C.stone, -0.45);
      drawCornice(tools, F, 6.32, 12.73, 10.15, 10.95, C.stone, 4);
      for (const ls of [13.85, 17.65]) slab(tools, F.f, ls, 4.15, 0.95, 2.70, 0.30, C.walnut, -0.16);
      drawCornice(tools, F, 12.73, 18.85, 10.45, 11.25, C.stone, 4);
      slab(tools, F.f, 15.75, 11.25, 1.40, 1.15, 0.78, C.stone, -0.45);
    },
  };

  // Reguliersgracht E-South (#661/38 -> #36 -> #34 -> #32, S->N)
  const fEastSouth: Front = {
    tag: 'w03-103',
    a: [11.50, 38.07],
    b: [10.41, 13.53],
    n: norm2(0.9990, -0.0443),
    ownEdge: true,
    segs: [
      // #661 / #38 corner flank (pand 6, s 0..6.44) — brown brick 2-bay over stone souterrain
      {
        s: [0, 6.44],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          ...[1.85, 4.55].flatMap(s => [
            {s, w: 1.10, y: [0.35, 1.25] as [number, number], o: SASH(1)},
            {s, w: 1.25, y: [1.95, 5.15] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [6.05, 8.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #36 (pand 5, s 6.44..12.12) — white-stuccoed 2-bay with door canopy
      {
        s: [6.44, 12.12],
        bands: [[1.05, C.plinth], [99, C.stone]],
        wins: [
          {s: 8.15, w: 1.65, y: [1.35, 4.15], o: SASH(2)},
          {s: 10.65, w: 1.00, y: [1.15, 3.95], o: DOOR(C.dark)},
          ...[8.15, 10.65].flatMap(s => [
            {s, w: 1.25, y: [4.85, 7.25] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [7.95, 9.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #34 (pand 4, s 12.12..18.25) — dark charcoal 3-bay, twin stoops, neck gable
      {
        s: [12.12, 18.25],
        bands: [[1.65, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 13.25, w: 0.95, y: [1.75, 4.45], o: DOOR(C.dark)},
          {s: 15.15, w: 1.05, y: [1.85, 4.45], o: SASH(2)},
          {s: 17.05, w: 0.95, y: [1.75, 4.45], o: DOOR(C.dark)},
          ...[13.25, 15.15, 17.05].flatMap(s => [
            {s, w: 1.05, y: [5.15, 7.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [8.55, 10.85] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [11.45, 13.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #32 (pand 3, s 18.25..24.56) — brown brick 3-bay, oval oculus & neck gable
      {
        s: [18.25, 24.56],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 19.35, w: 0.95, y: [1.35, 4.15], o: DOOR(C.dark)},
          {s: 21.35, w: 1.05, y: [1.45, 4.15], o: SASH(2)},
          {s: 23.35, w: 0.95, y: [1.35, 4.15], o: DOOR(C.dark)},
          ...[19.35, 21.35, 23.35].flatMap(s => [
            {s, w: 1.05, y: [4.85, 7.55] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [8.25, 10.55] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [11.15, 12.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #661 flank cornice & arched dormer with hoist beam
      drawCornice(tools, F, 0, 6.44, 9.85, 10.85, C.stone, 4, 3.20);
      slab(tools, F.f, 3.20, 10.85, 1.55, 1.40, 0.78, C.stone, -0.45);
      // #36 doorway canopy, console cornice & dormer
      slab(tools, F.f, 10.65, 3.95, 1.25, 0.38, 0.72, C.dark, -0.16);
      drawCornice(tools, F, 6.44, 12.12, 10.35, 11.35, C.stone, 4, 9.30);
      slab(tools, F.f, 9.30, 11.35, 1.45, 1.25, 0.78, C.stone, -0.45);
      // #34 twin stoops & sandstone scrolled neck gable
      drawStoop(tools, F, 13.25, 1.75, 1.55, 1.25);
      drawStoop(tools, F, 17.05, 1.75, 1.55, 1.25);
      slab(tools, F.f, 13.95, 13.55, 0.48, 2.30, 0.56, C.stone, -0.35);
      slab(tools, F.f, 16.35, 13.55, 0.48, 2.30, 0.56, C.stone, -0.35);
      slab(tools, F.f, 15.15, 17.15, 1.65, 0.55, 0.56, C.stone, -0.35);
      slab(tools, F.f, 15.15, 17.75, 0.16, 0.16, 0.95, C.walnut, -0.20);
      // #32 white oval stucco oculus & sandstone scrolled neck gable
      slab(tools, F.f, 21.35, 13.35, 0.85, 0.95, 0.50, C.stone, -0.35);
      slab(tools, F.f, 20.15, 12.95, 0.48, 2.10, 0.56, C.stone, -0.35);
      slab(tools, F.f, 22.55, 12.95, 0.48, 2.10, 0.56, C.stone, -0.35);
      slab(tools, F.f, 21.35, 16.10, 1.60, 0.52, 0.56, C.stone, -0.35);
      slab(tools, F.f, 21.35, 16.65, 0.16, 0.16, 0.95, C.walnut, -0.20);
    },
  };

  // Keizersgracht S chord (#651 -> #661, W->E)
  const fSouth: Front = {
    tag: 'w02-193',
    a: [-20.03, 31.03],
    b: [11.52, 38.32],
    n: norm2(-0.2254, 0.9743),
    ownEdge: true,
    segs: [
      // #651 (pand 11, s 0..2.84) — narrow brown brick with double doors, Juliet rails & hoist beam
      {
        s: [0, 2.84],
        bands: [[0.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.42, w: 1.65, y: [0.62, 3.25], o: DOOR(C.dark)},
          {s: 1.42, w: 1.35, y: [4.15, 7.15], o: SASH(2)},
          {s: 1.42, w: 1.35, y: [7.95, 10.45], o: SASH(2)},
        ],
      },
      // #653 (pand 10, s 2.84..7.10) — brown brick 2-bay, attic French balcony
      {
        s: [2.84, 7.10],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 3.90, w: 0.95, y: [0.30, 1.15], o: SASH(1)},
          {s: 5.55, w: 0.95, y: [0.30, 1.15], o: DOOR(C.dark)},
          {s: 4.55, w: 1.65, y: [1.75, 4.55], o: SASH(2)},
          ...[3.95, 5.95].flatMap(s => [
            {s, w: 1.10, y: [5.35, 7.95] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [8.65, 10.85] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [11.35, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #655 (pand 9, s 7.10..10.86) — dark charcoal 2-bay, red fabric awnings
      {
        s: [7.10, 10.86],
        bands: [[3.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 8.05, w: 0.95, y: [0.45, 2.95], o: DOOR(C.dark)},
          {s: 9.75, w: 1.15, y: [0.55, 2.95], o: SASH(2)},
          ...[8.10, 9.80].flatMap(s => [
            {s, w: 1.15, y: [3.85, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.45, 9.65] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [10.35, 12.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #657 (pand 8, s 10.86..14.64) — warm red-brown brick with white 2-storey projecting erker
      {
        s: [10.86, 14.64],
        bands: [[2.55, C.plinth], [99, C.red]],
        wins: [
          {s: 11.85, w: 0.95, y: [0.40, 2.15], o: SASH(1)},
          {s: 13.55, w: 0.95, y: [0.35, 2.15], o: DOOR(C.dark)},
          {s: 12.75, w: 1.65, y: [2.85, 5.15], o: SASH(2)},
          {s: 11.75, w: 0.90, y: [5.95, 8.35], o: SASH(2)},
          {s: 11.75, w: 0.90, y: [9.05, 11.15], o: SASH(2)},
        ],
      },
      // #659 (pand 7, s 14.64..20.75) — dark charcoal 3-bay, gothic stoop & garlanded neck gable
      {
        s: [14.64, 20.75],
        bands: [[1.65, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 15.85, w: 1.05, y: [0.35, 1.45], o: SASH(1)},
          {s: 17.65, w: 1.05, y: [0.35, 1.45], o: SASH(1)},
          {s: 19.55, w: 1.05, y: [0.35, 1.45], o: DOOR(C.dark)},
          {s: 15.85, w: 1.15, y: [2.15, 4.85], o: SASH(2)},
          {s: 17.65, w: 1.15, y: [2.15, 4.85], o: SASH(2)},
          {s: 19.55, w: 1.05, y: [2.05, 4.85], o: DOOR(C.dark)},
          ...[15.85, 17.65, 19.55].flatMap(s => [
            {s, w: 1.15, y: [5.55, 8.25] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [8.85, 10.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #661 corner South (pand 6, s 20.75..32.38) — brown brick 4-bay mansion over stone souterrain
      {
        s: [20.75, 32.38],
        bands: [[1.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 22.15, w: 1.05, y: [1.75, 4.65], o: DOOR(C.dark)},
          ...[24.75, 27.55, 30.25].map(s => ({s, w: 1.25, y: [1.85, 4.75] as [number, number], o: SASH(2)})),
          ...[22.15, 24.75, 27.55, 30.25].flatMap(s => [
            {s, w: 1.20, y: [5.55, 8.35] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [9.05, 10.65] as [number, number], o: SASH(1)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #651 stone doorway architrave, Juliet iron balconies & dentil cornice + hoist beam
      slab(tools, F.f, 1.42, 3.25, 1.85, 0.35, 0.32, C.stone, -0.16);
      for (const jy of [4.15, 7.95]) slab(tools, F.f, 1.42, jy, 1.55, 0.95, 0.30, C.dark, -0.16);
      drawCornice(tools, F, 0, 2.84, 10.85, 11.75, C.stone, 2, 1.42);
      // #653 attic French balcony rail & console cornice
      slab(tools, F.f, 4.00, 8.65, 0.90, 0.70, 0.30, C.dark, -0.16);
      drawCornice(tools, F, 2.84, 7.10, 12.75, 13.55, C.stone, 4);
      // #655 red projecting sunblind awnings over window tiers & dormer
      for (const ay of [6.45, 9.45, 11.85]) {
        slab(tools, F.f, 8.98, ay, 3.35, 0.42, 0.78, C.red, -0.16);
      }
      // #657 projecting 2-storey white timber bay window (erker) on dark timber brackets & stepped crest
      slab(tools, F.f, 13.45, 4.85, 0.16, 0.75, 0.85, C.walnut, -0.16);
      slab(tools, F.f, 12.65, 4.85, 0.16, 0.75, 0.85, C.walnut, -0.16);
      slab(tools, F.f, 13.05, 5.55, 1.65, 5.85, 1.05, C.stone, -0.16);
      slab(tools, F.f, 13.05, 6.25, 1.25, 1.95, 0.30, 'glass', 0.75);
      slab(tools, F.f, 13.05, 9.05, 1.25, 1.85, 0.30, 'glass', 0.75);
      slab(tools, F.f, 13.05, 11.40, 1.65, 1.05, 0.95, C.stone, -0.16);
      // #659 raised stone stoop, gothic fanlight & garlanded neck gable
      drawStoop(tools, F, 19.55, 1.85, 1.75, 1.35);
      drawGableTrim(tools, F, 17.65, 10.65, 2.45, 13.45, C.stone);
      // #661 stone stoop, classical cornice & twin dormers
      drawStoop(tools, F, 22.15, 2.05, 1.55, 1.35);
      drawCornice(tools, F, 20.75, 32.38, 10.85, 11.65, C.stone, 6);
      slab(tools, F.f, 24.75, 11.65, 1.65, 1.35, 0.78, C.stone, -0.45);
      slab(tools, F.f, 29.85, 11.65, 1.65, 1.35, 0.78, C.stone, -0.45);
    },
  };

  // Leave interior blocked walls, elevated rooftop walls, and external North (#24) & West (#649) party walls plain
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w) || w.yb > 0.8
    || (w.n[1] < -0.90 && w.cz < -3)
    || (w.n[0] < -0.90 && w.cx < -16);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.5, w: 0.95, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.5, w: 0.95, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.0) rows.push({y: R2, pitch: 2.5, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fEastNorth, fEastSouth, fSouth],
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
