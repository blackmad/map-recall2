import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './herengracht-477-495-footprints.json';
import {C, DOOR, drawCornice, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, RG, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Herengracht 477-495 Golden Bend ensemble (9 contiguous panden: RM 1652-1661, anchored at
 * BAG 0363100012168394 Herengracht 477).
 *
 * Split into West bend chord (`fCanalW` #477-#485, s=0..57.05) and East straight chord
 * (`fCanalE` #487-#495, s=0..47.34) plus #477 West return (`fWestReturn`, s=0..15.54).
 */
export function buildHerengracht477495(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fCanalW: Front = {
    tag: 'w01-193',
    a: [-12.25, 2.23],
    b: [28.91, 41.74],
    n: norm2(-39.51, 41.16),
    ownEdge: true,
    segs: [
      // #477 (pand 0, s 0..14.19, yt=16.20): 4-bay brown brick over stone souterrain + stoop
      {
        s: [0, 14.19],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 12.20, w: 1.25, y: [2.35, 5.45], o: DOOR(C.dark)},
          ...[2.20, 5.55, 8.90, 12.20].map(s => ({s, w: 1.15, y: [0.45, 1.65] as [number, number], o: SASH(2)})),
          ...[2.20, 5.55, 8.90].map(s => ({s, w: 1.25, y: [2.55, 5.85] as [number, number], o: SASH(3)})),
          ...[2.20, 5.55, 8.90, 12.20].flatMap(s => [
            {s, w: 1.20, y: [6.75, 9.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [10.65, 13.05] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [13.55, 14.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #479-#481 (pand 1, s 14.77..29.62, yt=16.73): cream stone 4-bay w/ Juliet balcony rails
      {
        s: [14.77, 29.62],
        bands: [[2.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 27.60, w: 1.20, y: [2.35, 5.45], o: DOOR(C.dark)},
          ...[16.75, 20.35, 23.95].map(s => ({s, w: 1.15, y: [0.45, 1.65] as [number, number], o: SASH(2)})),
          ...[16.75, 20.35, 23.95].map(s => ({s, w: 1.25, y: [2.55, 5.85] as [number, number], o: SASH(3)})),
          ...[16.75, 20.35, 23.95, 27.60].flatMap(s => [
            {s, w: 1.25, y: [6.75, 9.75] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [10.65, 13.05] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [13.55, 15.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #483 (pand 2, s 29.62..48.07, yt=17.17): 5-bay white sandstone palace with double stoop
      {
        s: [29.62, 48.07],
        bands: [[2.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 36.20, w: 1.35, y: [2.45, 5.55], o: DOOR(C.dark)},
          ...[31.50, 33.85, 38.55, 40.90, 45.20].map(s => ({s, w: 1.20, y: [0.45, 1.75] as [number, number], o: SASH(2)})),
          ...[31.50, 33.85, 38.55, 40.90, 45.20].map(s => ({s, w: 1.35, y: [2.65, 6.15] as [number, number], o: SASH(3)})),
          ...[31.50, 33.85, 36.20, 38.55, 40.90, 45.20].flatMap(s => [
            {s, w: 1.30, y: [7.05, 10.15] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [11.05, 13.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #485 (pand 3, s 48.07..57.05, yt=14.94..17.13): cream sandstone w/ portico balcony
      {
        s: [48.07, 57.05],
        bands: [[2.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 51.20, w: 1.30, y: [2.45, 5.55], o: DOOR(C.dark)},
          ...[49.40, 52.80, 55.60].map(s => ({s, w: 1.15, y: [0.45, 1.65] as [number, number], o: SASH(2)})),
          ...[49.40, 52.80, 55.60].map(s => ({s, w: 1.25, y: [2.65, 5.85] as [number, number], o: SASH(3)})),
          ...[49.40, 51.20, 52.80, 55.60].flatMap(s => [
            {s, w: 1.20, y: [6.85, 9.85] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [10.75, 13.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #477 stoop & cornice
      drawStoop(tools, F, 12.20, 2.20, 2.05, 1.45, true);
      drawCornice(tools, F, 0, 14.19, 15.05, 16.15, C.stone, 8);
      // #479-481 stoop, Juliet iron balcony rails & cornice
      drawStoop(tools, F, 27.60, 2.20, 2.05, 1.45, true);
      for (const s of [16.75, 20.35, 23.95, 27.60]) {
        slab(tools, F.f, s, 6.75, 1.35, 0.72, 0.22, C.charcoal, -0.06);
        slab(tools, F.f, s, 10.65, 1.30, 0.65, 0.22, C.charcoal, -0.06);
      }
      drawCornice(tools, F, 14.77, 29.62, 15.55, 16.65, C.stone, 8);
      // #483 central double stoop, pilasters, portal hood & cornice
      drawStoop(tools, F, 36.20, 4.10, 2.15, 1.95, true);
      for (const sp of [32.70, 35.00, 37.40, 39.70]) {
        slab(tools, F.f, sp, 2.15, 0.45, 12.40, 0.24, C.stone, -0.06);
      }
      slab(tools, F.f, 36.20, 6.15, 2.45, 0.50, 0.42, C.stone, -0.06);
      drawCornice(tools, F, 29.62, 41.81, 15.75, 17.05, C.stone, 10);
      // #485 projecting portico + balcony
      slab(tools, F.f, 50.15, 0, 0.45, 5.75, 1.35, C.stone, -0.10);
      slab(tools, F.f, 52.25, 0, 0.45, 5.75, 1.35, C.stone, -0.10);
      slab(tools, F.f, 51.20, 5.75, 2.95, 0.35, 1.45, C.stone, -0.10);
      slab(tools, F.f, 51.20, 6.10, 2.75, 0.75, 0.18, C.charcoal, 1.15);
      drawCornice(tools, F, 48.07, 54.33, 13.95, 14.90, C.stone, 4);
    },
  };

  // East canal chord (#487 -> #495, s=0..47.34)
  const fCanalE: Front = {
    tag: 'w01-193',
    a: [34.29, 43.48],
    b: [80.50, 53.74],
    n: norm2(-10.26, 46.21),
    ownEdge: true,
    segs: [
      // #487-#489 (pand 4-5, s 0..10.28, yt=19.10): dark brick over rusticated stone souterrain
      {
        s: [0, 10.28],
        bands: [[3.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 8.60, w: 1.25, y: [0.35, 3.00], o: DOOR(C.dark)},
          ...[1.40, 4.10, 6.40].map(s => ({s, w: 1.20, y: [0.65, 2.75] as [number, number], o: SASH(2)})),
          ...[1.40, 4.10, 6.40, 8.60].flatMap(s => [
            {s, w: 1.25, y: [3.95, 7.25] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [8.25, 11.25] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [12.15, 14.55] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [15.45, 17.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #491 (pand 6, s 10.28..17.73, yt=19.10): red-brown brick w/ stone souterrain & stoop
      {
        s: [10.28, 17.73],
        bands: [[2.45, C.plinth], [99, C.red]],
        wins: [
          {s: 14.00, w: 1.25, y: [2.65, 5.55], o: DOOR(C.dark)},
          ...[11.70, 16.30].map(s => ({s, w: 1.20, y: [0.55, 1.85] as [number, number], o: SASH(2)})),
          ...[11.70, 16.30].map(s => ({s, w: 1.25, y: [2.75, 5.95] as [number, number], o: SASH(3)})),
          ...[11.70, 14.00, 16.30].flatMap(s => [
            {s, w: 1.25, y: [6.95, 10.15] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [11.05, 13.95] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [14.85, 17.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #493 (pand 7, s 17.73..32.57, yt=17.51..20.26): dark charcoal 5-bay patrician mansion
      {
        s: [17.73, 32.57],
        bands: [[2.55, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 23.00, w: 1.35, y: [2.75, 5.85], o: DOOR(C.dark)},
          ...[19.00, 21.00, 26.80, 29.50].map(s => ({s, w: 1.20, y: [0.55, 1.95] as [number, number], o: SASH(2)})),
          ...[19.00, 21.00, 26.80, 29.50].map(s => ({s, w: 1.30, y: [2.85, 6.25] as [number, number], o: SASH(3)})),
          ...[19.00, 21.00, 23.00, 26.80, 29.50].flatMap(s => [
            {s, w: 1.25, y: [7.25, 10.55] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [11.55, 14.25] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [15.15, 16.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #495 (pand 8, s 32.57..47.34, yt=16.15): brown brick 5-bay over stone souterrain
      {
        s: [32.57, 47.34],
        bands: [[2.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 36.20, w: 1.30, y: [2.55, 5.55], o: DOOR(C.dark)},
          ...[34.10, 38.30, 42.60, 45.60].map(s => ({s, w: 1.15, y: [0.45, 1.75] as [number, number], o: SASH(2)})),
          ...[34.10, 38.30, 42.60, 45.60].map(s => ({s, w: 1.25, y: [2.65, 5.95] as [number, number], o: SASH(3)})),
          ...[34.10, 36.20, 38.30, 42.60, 45.60].flatMap(s => [
            {s, w: 1.25, y: [6.95, 10.05] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [10.95, 13.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 2.80, 10.28, 17.85, 19.00, C.stone, 5);
      drawStoop(tools, F, 14.00, 2.30, 2.35, 1.55, true);
      drawCornice(tools, F, 10.28, 17.73, 17.85, 18.95, C.stone, 5);
      drawStoop(tools, F, 23.00, 3.10, 2.45, 1.75, true);
      slab(tools, F.f, 23.00, 6.25, 2.35, 0.45, 0.36, C.stone, -0.06);
      drawCornice(tools, F, 20.38, 30.69, 16.95, 17.85, C.stone, 6);
      drawStoop(tools, F, 36.20, 2.45, 2.25, 1.55, true);
      drawCornice(tools, F, 32.57, 39.55, 15.05, 16.05, C.stone, 5);
      drawCornice(tools, F, 41.08, 47.34, 15.05, 16.05, C.stone, 4);
    },
  };

  // #477 West flank (w02-283, s 0..15.54)
  const fWestReturn: Front = {
    tag: 'w02-283',
    a: [-1.37, -9.53],
    b: [-11.92, 1.87],
    n: norm2(-11.40, -10.55),
    ownEdge: true,
    segs: [
      {
        s: [0, 15.54],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: [2.2, 5.2, 8.2, 11.2, 14.0].flatMap(s => [
          {s, w: 1.15, y: [2.55, 5.65] as [number, number], o: SASH(2)},
          {s, w: 1.15, y: [6.75, 9.65] as [number, number], o: SASH(2)},
          {s, w: 1.10, y: [10.65, 13.05] as [number, number], o: SASH(2)},
        ]),
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 15.54, 15.05, 16.15, C.stone, 8);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || (w.n[0] > 0.90 && w.cx > 80);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}},
      {y: R2, pitch: 2.8, w: 0.95, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 13.5) rows.push({y: [10.95, 13.25], pitch: 2.8, w: 0.95, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanalW, fCanalE, fWestReturn],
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
