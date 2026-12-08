import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './prinsengracht-1065-1077-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/** Prinsengracht 1065-1077 (4 panden + Kerkstraat wing): #1065 spout gable, #1067-#1073 banded block, #1075 RM4474 canted erker, #1077 white piers. */
export function buildPrinsengracht10651077(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fPrinsen: Front = {
    tag: 'w01-164',
    a: [-0.72, 8.23],
    b: [22.47, 1.47],
    n: norm2(6.76, 23.19),
    ownEdge: true,
    segs: [
      // #1065 (p0, s=0..4.82, st=12.05, yt=15.36)
      {
        s: [0, 4.82],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 2.41, w: 0.85, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 0.92, w: 0.74, y: RG, o: SHOP(1)},
          {s: 3.90, w: 0.74, y: RG, o: SHOP(1)},
          ...[0.92, 2.41, 3.90].flatMap(s => [
            {s, w: 0.74, y: R1, o: SASH(2)},
            {s, w: 0.74, y: R2, o: SASH(2)},
            {s, w: 0.72, y: [9.85, 11.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #1067-#1073 (p1, s=4.82..12.56, yt=14.15)
      {
        s: [4.82, 12.56],
        bands: [[3.25, C.tile], [99, C.charcoal]],
        wins: [
          {s: 8.68, w: 0.88, y: [0.20, 2.75], o: DOOR(C.dark)},
          ...[5.65, 7.15, 10.20, 11.72].map(s => ({s, w: 0.85, y: RG, o: SHOP(1)})),
          ...[5.65, 7.15, 8.68, 10.20, 11.72].flatMap(s => [
            {s, w: 0.74, y: R1, o: SASH(2)},
            {s, w: 0.74, y: R2, o: SASH(2)},
            {s, w: 0.72, y: R3, o: SASH(2)},
          ]),
        ],
      },
      // #1075 RM 4474 (p2, s=12.56..18.87, st=12.41, yt=17.16)
      {
        s: [12.56, 18.87],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 15.71, w: 0.95, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 13.75, w: 1.05, y: RG, o: SHOP(2)},
          {s: 17.68, w: 1.05, y: RG, o: SHOP(2)},
          ...[13.75, 15.71, 17.68].flatMap(s => [
            {s, w: 0.88, y: R1, o: SASH(2)},
            {s, w: 0.88, y: R2, o: SASH(2)},
            {s, w: 0.84, y: [9.95, 11.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #1077 (p3, s=18.87..24.15, yt=16.21)
      {
        s: [18.87, 24.15],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 21.51, w: 0.90, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 19.75, w: 0.88, y: RG, o: SHOP(1)},
          {s: 23.25, w: 0.88, y: RG, o: SHOP(1)},
          ...[19.75, 21.51, 23.25].flatMap(s => [
            {s, w: 0.82, y: R1, o: SASH(2)},
            {s, w: 0.82, y: R2, o: SASH(2)},
            {s, w: 0.80, y: R3, o: SASH(2)},
            {s, w: 0.78, y: [12.75, 14.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #1065 spout gable
      drawGableTrim(tools, F, 2.41, 12.05, 4.10, 15.05, C.stone, true);
      // #1067-#1073 cream stone bands + heavy cornice
      for (const yB of [3.22, 6.50, 9.60]) slab(tools, F.f, 8.69, yB, 7.20, 0.18, 0.22, C.stone, -0.10);
      drawCornice(tools, F, 5.00, 12.40, 13.60, 14.08, C.stone, 5);
      // #1075 projecting 1st-floor canted erker apron, vertical stone piers & frieze + stone hoist crest
      drawStoop(tools, F, 15.71, 1.8, 0.32, 0.65, false);
      slab(tools, F.f, 15.71, 3.35, 4.70, 0.90, 0.48, C.stone, -0.10);
      slab(tools, F.f, 15.71, 6.60, 4.70, 0.38, 0.48, C.stone, -0.10);
      for (const sP of [13.05, 14.73, 16.69, 18.37]) slab(tools, F.f, sP, 4.25, 0.32, 2.35, 0.44, C.stone, -0.10);
      drawGableTrim(tools, F, 15.71, 12.41, 5.30, 16.90, C.stone, true);
      // #1077 white vertical panelled piers & top cornice
      for (const sP of [19.15, 20.63, 22.39, 23.85]) slab(tools, F.f, sP, 3.25, 0.34, 12.10, 0.18, C.stone, -0.10);
      drawCornice(tools, F, 19.05, 23.95, 15.55, 16.05, C.stone, 4);
    },
  };

  const fKerkWing: Front = {
    tag: 'w08-344',
    a: [16.76, -44.12],
    b: [4.77, -40.52],
    n: norm2(-0.287, -0.958),
    ownEdge: true,
    segs: [{
      s: [0, 12.52],
      bands: [[2.35, C.charcoal], [99, C.flatRoof]],
      wins: [
        {s: 2.50, w: 2.20, y: [0.15, 2.15], o: SHOP(2)},
        {s: 6.25, w: 2.20, y: [0.15, 2.15], o: DOOR(C.dark)},
        {s: 10.00, w: 2.20, y: [0.15, 2.15], o: SHOP(2)},
      ],
    }],
    extra: (tools, F) => {
      slab(tools, F.f, 6.26, 2.35, 11.80, 1.15, 0.12, C.flatRoof, -0.04);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.yt < 5.0 || isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.7, w: 0.90, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.7, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fPrinsen, fKerkWing],
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.flatRoof : C.plinth),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
