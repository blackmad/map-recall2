import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './herengracht-518-532-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, RG, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Herengracht 518-532 & Reguliersgracht 2 canal ensemble (8 contiguous Rijksmonumenten anchored
 * at BAG 0363100012167981 Geelvinck Hinlopen Huis).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/herengracht-518-532-brief.md & per-pand crops:
 *  - Herengracht N canal front (79.4 m, E->W from Reguliersgracht 2 at s=0 to #518 at s=79.4):
 *     * Reguliersgracht 2 corner (pand 7, s 0..6.15): 2-bay dark charcoal brick with white cornice & dormer;
 *     * #532 (pand 6, s 6.15..12.54): 2-bay dark charcoal brick with stoop, cornice & hoist dormer;
 *     * #530 (pand 5, s 12.54..19.97): 3-bay warm brown brick with left stoop & 8-console cornice;
 *     * #526-#528 (pand 4, s 19.97..34.87): #528 brown-brick 3-bay with stoop & cornice beside #526
 *       dark charcoal 3-bay with stone oculus & sandstone-scrolled neck gable;
 *     * #524 (pand 3, s 34.99..42.28): 3-bay brown brick with left stoop & scrolled neck gable;
 *     * #522 (pand 2, s 42.28..49.68): 3-bay brown brick with stone souterrain & 8-console cornice;
 *     * #520 (pand 1, s 49.68..64.57): 5-bay red-brown brick mansion with double curved stoop,
 *       classical doorway surround & 4 sculpted cornice consoles;
 *     * #518 (pand 0, s 64.57..79.37): Geelvinck Hinlopen Huis — 5-bay brown-brick mansion with curved
 *       baroque stoop, 3-storey sandstone central portal bay, carved window aprons & Louis XIV roof crest.
 */
export function buildHerengracht518532(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fCanal: Front = {
    tag: 'w02-13',
    a: [75.25, -4.38],
    b: [-2.23, -21.60],
    n: norm2(0.2163, -0.9763),
    ownEdge: true,
    segs: [
      // Reguliersgracht 2 corner (pand 7, s 0..6.15)
      {
        s: [0, 6.15],
        bands: [[0.85, C.plinth], [99, C.charcoal]],
        wins: [
          ...[1.75, 4.35].flatMap(s => [
            {s, w: 1.15, y: [1.35, 4.45] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [5.35, 8.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [9.15, 11.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #532 (pand 6, s 6.15..12.54)
      {
        s: [6.15, 12.54],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 7.75, w: 1.05, y: [1.55, 4.45], o: DOOR(C.dark)},
          {s: 10.85, w: 1.15, y: [1.55, 4.45], o: SASH(2)},
          ...[7.75, 10.85].flatMap(s => [
            {s, w: 1.10, y: [5.35, 8.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [9.25, 11.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #530 (pand 5, s 12.54..19.97)
      {
        s: [12.54, 19.97],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 13.95, w: 1.05, y: [1.65, 4.75], o: DOOR(C.dark)},
          ...[16.25, 18.55].map(s => ({s, w: 1.05, y: [1.65, 4.65] as [number, number], o: SASH(2)})),
          ...[13.95, 16.25, 18.55].flatMap(s => [
            {s, w: 1.05, y: [5.65, 8.55] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [9.55, 11.95] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [12.95, 14.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #528 (pand 4 east, s 19.97..27.25)
      {
        s: [19.97, 27.25],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 25.95, w: 1.05, y: [1.65, 4.75], o: DOOR(C.dark)},
          ...[21.30, 23.60].map(s => ({s, w: 1.05, y: [1.65, 4.65] as [number, number], o: SASH(2)})),
          ...[21.30, 23.60, 25.95].flatMap(s => [
            {s, w: 1.05, y: [5.65, 8.55] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [9.55, 11.95] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [12.95, 14.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #526 (pand 4 west, s 27.25..34.87)
      {
        s: [27.25, 34.87],
        bands: [[1.75, C.plinth], [99, C.charcoal]],
        wins: [
          ...[28.60, 31.05, 33.50].flatMap(s => [
            {s, w: 1.15, y: [2.05, 5.25] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [6.25, 9.15] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [10.15, 12.55] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [13.55, 15.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #524 (pand 3, s 34.99..42.28)
      {
        s: [34.99, 42.28],
        bands: [[1.75, C.plinth], [99, C.brick]],
        wins: [
          {s: 36.35, w: 1.05, y: [1.95, 5.05], o: DOOR(C.dark)},
          ...[38.65, 40.95].map(s => ({s, w: 1.10, y: [1.95, 4.95] as [number, number], o: SASH(2)})),
          ...[36.35, 38.65, 40.95].flatMap(s => [
            {s, w: 1.10, y: [6.05, 8.95] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [9.95, 12.35] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [13.25, 15.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #522 (pand 2, s 42.28..49.68)
      {
        s: [42.28, 49.68],
        bands: [[1.55, C.plinth], [99, C.brick]],
        wins: [
          ...[43.65, 45.98, 48.30].flatMap(s => [
            {s, w: 1.15, y: [1.85, 5.25] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [6.25, 9.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [10.25, 12.85] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [13.75, 15.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #520 (pand 1, s 49.68..64.57)
      {
        s: [49.68, 64.57],
        bands: [[1.75, C.plinth], [99, C.red]],
        wins: [
          {s: 57.10, w: 1.30, y: [1.95, 5.15], o: DOOR(C.dark)},
          ...[51.80, 54.45, 59.75, 62.40].map(s => ({s, w: 1.25, y: [2.05, 5.15] as [number, number], o: SASH(2)})),
          ...[51.80, 54.45, 57.10, 59.75, 62.40].flatMap(s => [
            {s, w: 1.25, y: [6.15, 9.55] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [10.55, 13.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #518 Geelvinck Hinlopen Huis (pand 0, s 64.57..79.37)
      {
        s: [64.57, 79.37],
        bands: [[1.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 71.95, w: 1.35, y: [1.75, 4.95], o: DOOR(C.dark)},
          ...[66.60, 69.25, 74.65, 77.30].map(s => ({s, w: 1.25, y: [1.85, 4.95] as [number, number], o: SASH(2)})),
          ...[66.60, 69.25, 71.95, 74.65, 77.30].flatMap(s => [
            {s, w: 1.25, y: [5.95, 9.25] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [10.25, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // Reguliersgracht 2 & #532 stoops, cornices & dormers
      drawCornice(tools, F, 0, 6.15, 12.25, 13.15, C.stone, 4);
      slab(tools, F.f, 3.05, 13.15, 1.35, 1.15, 0.55, C.stone, -0.45);
      drawStoop(tools, F, 7.75, 1.95, 1.35, 1.30);
      drawCornice(tools, F, 6.15, 12.54, 12.35, 13.25, C.stone, 4, 9.35);
      slab(tools, F.f, 9.35, 13.25, 1.35, 1.15, 0.55, C.stone, -0.45);
      // #530 & #528 stoops + 8-console cornices + hoist dormers
      drawStoop(tools, F, 13.95, 2.00, 1.45, 1.35);
      drawCornice(tools, F, 12.54, 19.97, 15.55, 16.95, C.stone, 8, 16.25);
      drawStoop(tools, F, 25.95, 2.00, 1.45, 1.35);
      drawCornice(tools, F, 19.97, 27.25, 15.55, 16.95, C.stone, 8, 23.60);
      // #526 & #524 sandstone scrolled neck gables + #526 oculus + #524 stoop
      drawGableTrim(tools, F, 31.05, 16.25, 2.65, 21.00, C.stone);
      slab(tools, F.f, 31.05, 18.80, 0.85, 0.85, 0.30, C.stone, -0.14);
      drawStoop(tools, F, 36.35, 2.00, 1.75, 1.45);
      drawGableTrim(tools, F, 38.65, 16.15, 2.65, 20.60, C.stone);
      // #522 deep 8-console cornice
      drawCornice(tools, F, 42.28, 49.68, 16.85, 18.55, C.stone, 8);
      // #520 double curved stoop, white portal surround & 4 large console brackets under cornice
      drawStoop(tools, F, 57.10, 3.45, 1.75, 1.55);
      slab(tools, F.f, 57.10, 5.25, 2.35, 0.48, 0.36, C.stone, -0.16);
      slab(tools, F.f, 56.10, 1.85, 0.35, 3.55, 0.30, C.stone, -0.16);
      slab(tools, F.f, 58.10, 1.85, 0.35, 3.55, 0.30, C.stone, -0.16);
      drawCornice(tools, F, 49.68, 64.57, 14.35, 15.80, C.stone, 4);
      // #518 Geelvinck Hinlopen curved stoop, 3-storey central sandstone portal bay, bracketed cornice & roof crest
      drawStoop(tools, F, 71.95, 3.55, 1.55, 1.55);
      for (const sp of [70.95, 72.95]) slab(tools, F.f, sp, 1.65, 0.42, 11.45, 0.34, C.stone, -0.16);
      slab(tools, F.f, 71.95, 5.10, 2.55, 0.55, 0.44, C.stone, -0.16);
      slab(tools, F.f, 71.95, 9.45, 2.45, 0.48, 0.38, C.stone, -0.16);
      slab(tools, F.f, 71.95, 12.85, 2.45, 0.48, 0.38, C.stone, -0.16);
      drawCornice(tools, F, 64.57, 79.37, 13.55, 14.95, C.stone, 6, 66.60);
      slab(tools, F.f, 71.95, 14.95, 3.60, 2.15, 0.42, C.stone, -0.18);
    },
  };

  // Reguliersgracht 2 east flank (pand 7, len ~6.2 m)
  const fReguliers: Front = {
    tag: 'w01-103',
    a: [75.45, 2.01],
    b: [75.25, -4.38],
    n: norm2(0.9777, 0.2101),
    ownEdge: true,
    segs: [{
      s: [0, 6.40],
      bands: [[0.95, C.plinth], [99, C.charcoal]],
      wins: [
        ...[1.80, 4.40].flatMap(s => [
          {s, w: 1.10, y: [1.35, 4.45] as [number, number], o: SASH(2)},
          {s, w: 1.05, y: [5.35, 8.25] as [number, number], o: SASH(2)},
          {s, w: 1.00, y: [9.15, 11.45] as [number, number], o: SASH(2)},
        ]),
      ],
    }],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 6.40, 12.25, 13.15, C.stone, 4);
    },
  };

  // Leave interior blocked walls, elevated rooftop walls, interior courtyard/lightwell, and external West (#516A) & South (#4/garden) party walls plain
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w) || w.yb > 0.8
    || (w.n[0] < -0.90 && w.cx < 2)
    || (w.n[1] > 0.90 && w.cz > 12)
    || (w.cx > 30 && w.cx < 38 && w.cz > -2 && w.cz < 4);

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
    fronts: [fCanal, fReguliers],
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
