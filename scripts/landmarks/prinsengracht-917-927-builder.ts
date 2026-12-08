import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './prinsengracht-917-927-footprints.json';
import {C, DOOR, drawCornice, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Prinsengracht 917-927 (5 canal houses 1690-1926, GM 208058/208053/4437/4438/207048).
 *
 * Read from Gemeente Amsterdam panoramas (w01-283, w03-193, w05-283, w07-192, w08-193 2025):
 *  - #917-919 (pand 0, W s=0..10.83, yt=12.62): 5-bay brown brick (C.brick) over buff sandstone ground floor
 *    (C.stone, 0..3.6m) with twin doorways, arched 1st-floor window heads, stone bands & console cornice.
 *  - #921 (pand 1, s=10.83..16.95, stepTop=7.63..11.31): red-brown Neo-Renaissance (C.red) with horizontal
 *    sandstone bands, carved relief panel & pedimented right doorway.
 *  - #923 (pand 2, s=16.95..23.25, stepTop=10.75 yt=15.90): 3-bay dark charcoal (C.charcoal) with left
 *    stone stoop, carved white door surround & window frames, cornice + neck gable.
 *  - #925 (pand 3, s=23.25..29.60, stepTop=6.43 yt=15.09): 2-bay dark charcoal (C.charcoal) with stoop & cornice.
 *  - #927 (pand 4, E s=29.60..38.30, yt=17.68..21.20): 3-bay dark charcoal/brick corner canal house adjoining
 *    the Vijzelbank block (no Vijzelbank/Randstad signage).
 */
export function buildPrinsengracht917927(_w: number, _d: number, b: BuildingTools) {
  const src0 = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  // Square small top-corner bevels on #925 upper setback wall (yb=6.66..15.09) so frontWall rebuilds it
  const src: MultiPandSrc = {
    ...src0,
    surfaces: src0.surfaces.map(s => {
      if (s.type !== 'WallSurface' || s.rings[0].length !== 4) return s;
      const r = s.rings[0];
      const yb = Math.min(...r.map(p => p[1])), yt = Math.max(...r.map(p => p[1]));
      if (yb < 5.0 || yt - yb < 5.0) return s;
      const bot = r.filter(p => Math.abs(p[1] - yb) < 0.3);
      if (bot.length !== 2) return s;
      const ring = r.map(p => {
        if (Math.abs(p[1] - yb) < 0.3) return [p[0], yb, p[2]];
        const near = Math.hypot(p[0] - bot[0][0], p[2] - bot[0][2]) < Math.hypot(p[0] - bot[1][0], p[2] - bot[1][2]) ? bot[0] : bot[1];
        return Math.hypot(p[0] - near[0], p[2] - near[2]) < 0.2 ? [near[0], yt, near[2]] : p;
      });
      return {...s, rings: [ring]};
    }),
  };
  const fCanal: Front = {
    tag: 'w03-193',
    a: [-9.48, 12.56],
    b: [27.98, 21.10],
    n: norm2(-0.2173, 0.9761),
    ownEdge: true,
    segs: [
      {
        // #917-919 (p=0, 10.83m, yt=12.62)
        s: [0, 10.83],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 1.30, w: 1.00, y: [0.30, 3.05], o: DOOR(C.dark)},
          {s: 9.50, w: 1.00, y: [0.30, 3.05], o: DOOR(C.dark)},
          ...[3.35, 5.40, 7.45].map(s => ({s, w: 1.35, y: [0.65, 3.15] as [number, number], o: SASH(2)})),
          ...[1.30, 3.35, 5.40, 7.45, 9.50].map(s => ({s, w: 1.35, y: [4.15, 7.35] as [number, number], o: SASH(3)})),
          ...[1.30, 3.35, 5.40, 7.45, 9.50].map(s => ({s, w: 1.30, y: [8.35, 10.85] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #921 (p=1, W stepTop=11.31 on 10.83..14.0, E stepTop=7.63 on 14.0..16.95)
        s: [10.83, 14.05],
        bands: [[1.35, C.plinth], [99, C.red]],
        wins: [
          {s: 12.40, w: 1.95, y: [1.55, 4.65], o: SASH(3)},
          {s: 12.40, w: 1.95, y: [5.75, 8.65], o: SASH(3)},
          {s: 12.40, w: 1.85, y: [9.45, 10.75], o: SASH(2)},
        ],
      },
      {
        s: [14.05, 16.95],
        bands: [[99, C.red]],
        wins: [
          {s: 15.50, w: 1.25, y: [0.40, 3.75], o: DOOR(C.dark)},
          {s: 15.50, w: 1.65, y: [4.75, 7.10], o: SASH(3)},
        ],
      },
      {
        // #923 door sub-seg
        s: [16.95, 18.85],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 18.05, w: 1.00, y: [1.30, 4.20], o: DOOR(C.dark)},
          {s: 18.05, w: 1.10, y: [6.05, 8.75], o: SASH(2)},
        ],
      },
      {
        // #923 E bays
        s: [18.85, 23.25],
        bands: [[2.15, C.plinth], [99, C.charcoal]],
        wins: [
          ...[20.10, 22.15].map(s => ({s, w: 1.10, y: [2.45, 5.20] as [number, number], o: SASH(2)})),
          ...[20.10, 22.15].map(s => ({s, w: 1.05, y: [0.35, 1.55] as [number, number], o: SASH(2)})),
          ...[20.10, 22.15].map(s => ({s, w: 1.10, y: [6.05, 8.75] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #925 (p=3, lower 0..6.43 + upper 6.66..15.09)
        s: [23.25, 26.85],
        bands: [[2.05, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 25.85, w: 1.05, y: [2.40, 5.05], o: SASH(2)},
          {s: 25.85, w: 0.95, y: [0.35, 1.50], o: SASH(2)},
          {s: 25.85, w: 1.05, y: [7.20, 10.05], o: SASH(2)},
          {s: 25.85, w: 1.00, y: [11.00, 13.35], o: SASH(2)},
        ],
      },
      {
        // #925 door sub-seg
        s: [26.85, 29.60],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 27.60, w: 1.00, y: [1.30, 4.10], o: DOOR(C.dark)},
          {s: 27.60, w: 1.05, y: [7.20, 10.05], o: SASH(2)},
          {s: 27.60, w: 1.00, y: [11.00, 13.35], o: SASH(2)},
        ],
      },
      {
        // #927 door sub-seg (inside 29.75..33.10)
        s: [29.60, 32.10],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 31.10, w: 1.15, y: [0.35, 3.20], o: DOOR(C.dark)},
          {s: 31.10, w: 1.25, y: [4.25, 7.65], o: SASH(2)},
          {s: 31.10, w: 1.20, y: [8.85, 11.75], o: SASH(2)},
          {s: 31.10, w: 1.15, y: [12.90, 15.10], o: SASH(2)},
        ],
      },
      {
        // #927 E bays (aligned inside 33.10..36.05 & 36.05..38.40 seams)
        s: [32.10, 38.40],
        bands: [[2.15, C.plinth], [99, C.charcoal]],
        wins: [
          ...[34.55, 37.20].map(s => ({s, w: 1.25, y: [0.55, 1.95] as [number, number], o: SASH(2)})),
          ...[34.55, 37.20].map(s => ({s, w: 1.25, y: [2.35, 3.55] as [number, number], o: SASH(2)})),
          ...[34.55, 37.20].map(s => ({s, w: 1.25, y: [4.25, 7.65] as [number, number], o: SASH(2)})),
          ...[34.55, 37.20].map(s => ({s, w: 1.20, y: [8.85, 11.75] as [number, number], o: SASH(2)})),
          ...[34.55, 37.20].map(s => ({s, w: 1.15, y: [12.90, 15.10] as [number, number], o: SASH(2)})),
        ],
      },
    ],
    extra: (tools, F) => {
      // #917-919 stone stringcourse & cornice
      slab(tools, F.f, 5.41, 3.55, 10.75, 0.22, 0.16, C.stone);
      drawCornice(tools, F, 0, 10.83, 11.80, 12.58, C.stone, 8);
      // #921 sandstone bands, carved relief panel & portal pediment
      for (const y of [1.35, 4.95, 5.45]) slab(tools, F.f, 13.89, y, 5.95, 0.22, 0.14, C.stone);
      slab(tools, F.f, 15.50, 3.80, 1.75, 0.45, 0.24, C.stone);
      // #923 stoop & cornice
      drawStoop(tools, F, 18.05, 1.85, 1.25, 1.15, true);
      drawCornice(tools, F, 16.95, 23.25, 10.05, 10.70, C.stone, 4);
      // #925 stoop
      drawStoop(tools, F, 27.60, 1.75, 1.20, 1.15, true);
      // #927 cornice
      drawCornice(tools, F, 29.60, 38.30, 16.85, 17.60, C.stone, 6);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) => {
    // East wall of #927 abuts Vijzelbank; keep blocked/internal lightwells plain
    return isBlockedAlongWall(src.surfaces, w) || w.yb > 0.5 || w.len < 2.8 || w.yt < 5.0;
  };

  const colorAtX = (cx: number) => (cx < 1.1 ? C.brick : cx < 7.2 ? C.red : C.charcoal);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: [0.8, 3.2], pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}},
      {y: [4.2, 6.8], pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.4) rows.push({y: [7.8, 9.8], pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, colorAtX(w.cx)]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
    wall: C.charcoal,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.charcoal,
    wallFor: w => colorAtX(w.cx),
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
