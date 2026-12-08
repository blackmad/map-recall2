import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './herengracht-502-516-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, RG, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Herengracht 502-516 canal ensemble (8 contiguous panden along the Golden Bend, anchored at
 * BAG 0363100012179338 Ambtswoning van de burgemeester).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/herengracht-502-516-brief.md & per-pand crops:
 *  - Herengracht N canal front (82.1 m, E->W from #516A at s=0 to #502 at s=82.1):
 *     * #516A (pand 7, s 0..7.49): 3-bay dark brown brick with stone souterrain, stoop & bracketed cornice;
 *     * #514-516 (pand 6, s 7.88..26.06): 5-bay brown-brick patrician mansion with full-height white
 *       sandstone central risalit, arched portal, twin hoist dormers & deep cornice;
 *     * #512 (pand 5, s 26.06..37.31): 4-bay brown-brick house with elevated double stoop, crisp white
 *       window surrounds & bracketed cornice;
 *     * #510 (pand 4, s 37.31..44.79): 3-bay dark charcoal-brown brick house with stone stoop, oculus
 *       & sandstone-scrolled neck gable;
 *     * #508 (pand 3, s 44.79..52.26): 3-bay brown-brick house with right-side stoop & neck gable;
 *     * #506 (pand 2, s 52.26..59.74): 3-bay brown-brick house with left-side stoop & neck gable;
 *     * #504 (pand 1, s 59.74..67.21): 3-bay brown-brick house with full stone ground floor & neck gable;
 *     * #502 (pand 0, s 67.21..82.11): Ambtswoning van de burgemeester — 5-bay brick mansion with
 *       rusticated stone ground floor, twin-column classical portico + balcony & heavy attic cornice.
 */
export function buildHerengracht502516(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fCanal: Front = {
    tag: 'w01-13',
    a: [76.72, -1.34],
    b: [-1.85, -19.27],
    n: norm2(0.2225, -0.9749),
    ownEdge: true,
    segs: [
      // #516A (pand 7, s 0..7.49)
      {
        s: [0, 7.49],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 6.05, w: 1.05, y: [1.55, 4.45], o: DOOR(C.dark)},
          ...[1.35, 3.70].map(s => ({s, w: 1.05, y: [1.55, 4.45] as [number, number], o: SASH(2)})),
          ...[1.35, 3.70, 6.05].flatMap(s => [
            {s, w: 1.05, y: [5.25, 8.05] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [8.95, 11.45] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [12.35, 13.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #514-516 (pand 6, s 7.88..26.06)
      {
        s: [7.88, 26.06],
        bands: [[0.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 17.00, w: 1.35, y: [0.55, 3.55], o: DOOR(C.dark)},
          {s: 24.00, w: 1.15, y: [0.55, 3.35], o: DOOR(C.dark)},
          ...[10.00, 13.50, 20.50].map(s => ({s, w: 1.35, y: [0.75, 3.35] as [number, number], o: SASH(2)})),
          ...[10.00, 13.50, 17.00, 20.50, 24.00].flatMap(s => [
            {s, w: 1.35, y: [4.35, 7.95] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [8.95, 11.55] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [12.35, 14.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #512 (pand 5, s 26.06..37.31)
      {
        s: [26.06, 37.31],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 30.30, w: 1.15, y: [1.65, 4.75], o: DOOR(C.dark)},
          ...[27.50, 33.10, 35.90].map(s => ({s, w: 1.20, y: [1.65, 4.75] as [number, number], o: SASH(2)})),
          ...[27.50, 30.30, 33.10, 35.90].flatMap(s => [
            {s, w: 1.20, y: [5.65, 8.65] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [9.55, 11.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #510 (pand 4, s 37.31..44.79)
      {
        s: [37.31, 44.79],
        bands: [[1.75, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 38.65, w: 1.05, y: [1.95, 4.95], o: DOOR(C.dark)},
          ...[41.05, 43.45].map(s => ({s, w: 1.05, y: [1.95, 4.85] as [number, number], o: SASH(2)})),
          ...[38.65, 41.05, 43.45].flatMap(s => [
            {s, w: 1.05, y: [5.95, 8.75] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [9.65, 12.05] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [12.85, 14.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #508 (pand 3, s 44.79..52.26)
      {
        s: [44.79, 52.26],
        bands: [[1.75, C.plinth], [99, C.brick]],
        wins: [
          {s: 50.90, w: 1.05, y: [1.95, 5.05], o: DOOR(C.dark)},
          ...[46.15, 48.50].map(s => ({s, w: 1.05, y: [1.95, 4.95] as [number, number], o: SASH(2)})),
          ...[46.15, 48.50, 50.90].flatMap(s => [
            {s, w: 1.05, y: [6.05, 8.85] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [9.75, 12.15] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [12.95, 14.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #506 (pand 2, s 52.26..59.74)
      {
        s: [52.26, 59.74],
        bands: [[1.75, C.plinth], [99, C.brick]],
        wins: [
          {s: 53.60, w: 1.05, y: [1.95, 5.05], o: DOOR(C.dark)},
          ...[56.00, 58.40].map(s => ({s, w: 1.05, y: [1.95, 4.95] as [number, number], o: SASH(2)})),
          ...[53.60, 56.00, 58.40].flatMap(s => [
            {s, w: 1.05, y: [6.05, 8.85] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [9.75, 12.15] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [12.95, 14.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #504 (pand 1, s 59.74..67.21)
      {
        s: [59.74, 67.21],
        bands: [[3.65, C.plinth], [99, C.brick]],
        wins: [
          {s: 65.85, w: 1.05, y: [0.35, 3.25], o: DOOR(C.dark)},
          ...[61.10, 63.45].map(s => ({s, w: 1.15, y: [0.55, 3.15] as [number, number], o: SASH(2)})),
          ...[61.10, 63.45, 65.85].flatMap(s => [
            {s, w: 1.15, y: [4.55, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [8.55, 11.45] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [12.25, 14.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #502 Ambtswoning van de burgemeester (pand 0, s 67.21..82.11)
      {
        s: [67.21, 82.11],
        bands: [[4.05, C.plinth], [99, C.brick]],
        wins: [
          {s: 74.65, w: 1.35, y: [0.35, 3.45], o: DOOR(C.dark)},
          ...[69.00, 71.80, 77.50, 80.30].map(s => ({s, w: 1.25, y: [1.05, 3.35] as [number, number], o: SASH(2)})),
          ...[69.00, 71.80, 74.65, 77.50, 80.30].flatMap(s => [
            {s, w: 1.30, y: [4.95, 9.15] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [10.25, 13.45] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [14.55, 16.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #516A stoop & deep bracketed cornice
      drawStoop(tools, F, 6.05, 2.00, 1.35, 1.30);
      drawCornice(tools, F, 0, 7.49, 14.35, 15.65, C.stone, 6);
      // #514-516 white sandstone central risalit piers, arched portal hood, balcony ledge, cornice & twin hoist dormers
      for (const sp of [15.55, 18.45]) slab(tools, F.f, sp, 0.45, 0.55, 14.20, 0.30, C.stone, -0.18);
      slab(tools, F.f, 17.00, 3.65, 3.45, 0.55, 0.38, C.stone, -0.16);
      slab(tools, F.f, 17.00, 8.20, 3.25, 0.45, 0.42, C.stone, -0.16);
      drawCornice(tools, F, 7.88, 26.06, 14.55, 15.70, C.stone, 0);
      for (const sd of [13.50, 20.50]) {
        slab(tools, F.f, sd, 15.70, 1.45, 1.15, 0.55, C.stone, -0.45);
        slab(tools, F.f, sd, 16.90, 0.16, 0.16, 1.05, C.walnut, -0.25);
      }
      // #512 elevated double stoop & bracketed cornice
      drawStoop(tools, F, 30.30, 3.10, 1.45, 1.45);
      drawCornice(tools, F, 26.06, 37.31, 13.05, 14.40, C.stone, 8);
      // #510, #508, #506 stoops & sandstone scrolled neck gables
      drawStoop(tools, F, 38.65, 2.10, 1.75, 1.45);
      drawStoop(tools, F, 50.90, 2.10, 1.75, 1.45);
      drawStoop(tools, F, 53.60, 2.10, 1.75, 1.45);
      for (const sg of [41.05, 48.50, 56.00, 63.45]) {
        drawGableTrim(tools, F, sg, 15.65, 2.65, 20.30, C.stone);
      }
      slab(tools, F.f, 41.05, 18.20, 0.85, 0.85, 0.28, C.stone, -0.14);
      // #504 stone cornice band above ground floor
      drawCornice(tools, F, 59.74, 67.21, 3.65, 4.05, C.stone, 0);
      // #502 Ambtswoning projecting twin-column classical portico + balcony + tall crowning cornice
      slab(tools, F.f, 73.25, 0.0, 0.52, 4.10, 1.45, C.stone, -0.18);
      slab(tools, F.f, 76.05, 0.0, 0.52, 4.10, 1.45, C.stone, -0.18);
      slab(tools, F.f, 74.65, 4.05, 3.55, 0.35, 1.55, C.stone, -0.18);
      slab(tools, F.f, 74.65, 4.40, 3.35, 0.85, 0.22, C.stone, 1.25);
      slab(tools, F.f, 74.65, 9.35, 2.25, 0.45, 0.36, C.stone, -0.16);
      drawCornice(tools, F, 67.21, 82.11, 17.50, 19.65, C.stone, 14);
    },
  };

  // Leave interior blocked walls and external East (#518) and West (#500) party walls plain
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w) || w.yb > 0.8
    || (w.n[0] > 0.90 && w.cx > 72)
    || (w.n[0] < -0.90 && w.cx < 2);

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
    fronts: [fCanal],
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
