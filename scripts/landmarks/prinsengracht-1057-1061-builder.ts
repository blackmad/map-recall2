import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './prinsengracht-1057-1061-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/** Prinsengracht 1057-1061 (3 street panden + #1061 rear wing, skipping 404 #1063): salon #1057, arched lunettes #1059, klokgevel #1061. */
export function buildPrinsengracht10571061(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fPrinsen: Front = {
    tag: 'w01-163',
    a: [-0.13, 7.29],
    b: [13.58, 3.01],
    n: norm2(0.2983, 0.9545),
    ownEdge: true,
    segs: [
      // #1057 (p0, s=0..4.79, yt=10.02)
      {
        s: [0, 4.79],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 0.95, w: 0.78, y: [0.20, 2.70], o: DOOR(C.dark)},
          {s: 3.05, w: 2.15, y: [0.20, 2.55], o: SHOP(2)},
          ...[0.95, 2.39, 3.83].flatMap(s => [
            {s, w: 0.74, y: [3.65, 5.95] as [number, number], o: SASH(2)},
            {s, w: 0.74, y: [6.75, 8.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #1059 (p1, s=4.79..9.57, yt=11.32)
      {
        s: [4.79, 9.57],
        bands: [[99, C.brick]],
        wins: [
          {s: 7.18, w: 0.85, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 5.75, w: 0.74, y: RG, o: SASH(2)},
          {s: 8.61, w: 0.74, y: RG, o: SASH(2)},
          ...[5.75, 7.18, 8.61].flatMap(s => [
            {s, w: 0.74, y: R1, o: SASH(2)},
            {s, w: 0.74, y: R2, o: SASH(2)},
            {s, w: 0.70, y: [9.65, 10.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #1061 (p2, s=9.57..14.36, st=8.78, yt=13.01)
      {
        s: [9.57, 14.36],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 11.96, w: 0.88, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 10.55, w: 0.74, y: RG, o: SHOP(1)},
          {s: 13.38, w: 0.74, y: RG, o: SHOP(1)},
          ...[10.55, 11.96, 13.38].flatMap(s => [
            {s, w: 0.74, y: R1, o: SASH(2)},
            {s, w: 0.74, y: [6.65, 8.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #1057 dark + ochre salon sign fascia & white cornice
      slab(tools, F.f, 2.39, 2.70, 4.25, 0.50, 0.22, C.charcoal, -0.10);
      slab(tools, F.f, 2.85, 2.78, 2.95, 0.34, 0.28, C.tile, -0.10);
      drawCornice(tools, F, 0.15, 4.65, 9.45, 9.95, C.stone, 3);
      // #1059 cream arched lunettes & stoop + white cornice
      for (const s of [5.75, 7.18, 8.61]) {
        slab(tools, F.f, s, 3.05, 0.92, 0.28, 0.18, C.stone, -0.10);
        slab(tools, F.f, s, 6.20, 0.92, 0.28, 0.18, C.stone, -0.10);
      }
      drawStoop(tools, F, 7.18, 1.5, 0.32, 0.65, false);
      drawCornice(tools, F, 4.90, 9.45, 10.75, 11.25, C.stone, 4);
      // #1061 klokgevel stone bell trim & crest plaque (embedded inside upper gable)
      slab(tools, F.f, 11.96, 2.85, 4.30, 0.34, 0.22, C.charcoal, -0.10);
      slab(tools, F.f, 10.02, 8.78, 0.48, 2.15, 0.36, C.stone, -0.12);
      slab(tools, F.f, 13.90, 8.78, 0.48, 2.15, 0.36, C.stone, -0.12);
      slab(tools, F.f, 11.96, 12.25, 1.60, 0.52, 0.36, C.stone, -0.12);
      slab(tools, F.f, 11.96, 9.40, 0.85, 1.25, 0.24, C.charcoal, -0.12);
      slab(tools, F.f, 11.96, 12.80, 0.16, 0.16, 1.05, C.walnut, -0.12);
      slab(tools, F.f, 11.96, 11.15, 0.85, 0.60, 0.24, C.stone, -0.12);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.yt < 4.5 || isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.7, w: 0.90, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 9.5) rows.push({y: R2, pitch: 2.7, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fPrinsen],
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
