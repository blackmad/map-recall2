import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-177-199-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, RG, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Kerkstraat 177-199 street ensemble (12 contiguous pands along the north side of Kerkstraat
 * between Nieuwe Spiegelstraat and Reguliersgracht, anchored at BAG 0363100012176083).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0):
 *  - South street front `fSouthKerk` (`w03-193`, #177 -> #199, s = 0..67.04):
 *    - #177-181 (pands 0-2, s 0..14.89): matching 4-storey dark-brown brick 2-bay houses over
 *      double-height white-framed glazed shopfronts with twin timber doors & striped awnings (#177);
 *    - #183-185 (pands 3-4, s 14.89..29.78): warm red-brown brick 3-storey shopfronts & white cornices;
 *    - #187 (pand 5, s 29.78..37.34): dark charcoal carriage house over white arched portal, twin
 *      black garage doors & projecting rooftop arched hoist dormer;
 *    - #189 (pand 6, s 37.34..41.99): brown brick 2-bay with stone stoop & scrolled sandstone neck gable;
 *    - #191-193 (pands 7-8, s 42.00..52.36): brown/red-brick 2-bay townhouses with stoops & cornices;
 *    - #195-197 (pands 9-10, s 52.36..59.66): low 2-storey red-brown brick shopfronts with grid glazing;
 *    - #199 (pand 11, s 59.66..67.04): charcoal corner house over twin black carriage doors & white fascia.
 *  - East Reguliersgracht flank `fEastReguliers` (`w02-103`, #199, s = 0..15.70):
 *    charcoal brick 4-bay corner elevation over continuous white ground-floor shop fascia.
 */
export function buildKerkstraat177199(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fSouthKerk: Front = {
    tag: 'w03-193',
    a: [-4.52, 8.58],
    b: [60.83, 23.53],
    n: norm2(-0.2241, 0.9746),
    ownEdge: true,
    segs: [
      // #177-181 (pands 0,1,2: 0..4.96, 4.96..9.92, 9.92..14.89; yt 15.44)
      ...[0, 4.96, 9.92].map((s0, idx) => ({
        s: [s0, idx === 2 ? 14.89 : s0 + 4.96] as [number, number],
        bands: [[99, C.brick]] as [number, string][],
        wins: [
          {s: s0 + 1.55, w: 1.75, y: [0.35, 3.45] as [number, number], o: {...SASH(3), frame: C.frame}},
          {s: s0 + 3.85, w: 1.05, y: [0.25, 2.65] as [number, number], o: {...DOOR(C.dark), bars: [1.95]}},
          ...[s0 + 1.35, s0 + 3.60].flatMap(s => [
            {s, w: 1.05, y: [5.05, 7.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [8.55, 11.05] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [11.75, 13.75] as [number, number], o: SASH(2)},
          ]),
        ],
      })),
      // #183-185 (pands 3,4: 14.89..22.34, 22.34..29.78; yt 9.19/8.81)
      ...[14.89, 22.34].map((s0, idx) => ({
        s: [s0, idx === 0 ? 22.34 : 29.78] as [number, number],
        bands: [[99, C.red]] as [number, string][],
        wins: [
          {s: s0 + 1.95, w: 1.65, y: [0.45, 2.95] as [number, number], o: {...SASH(3), frame: C.frame}},
          {s: s0 + 5.15, w: 1.65, y: [0.45, 2.95] as [number, number], o: {...SASH(3), frame: C.frame}},
          ...[s0 + 1.45, s0 + 3.70, s0 + 5.95].map(s => (
            {s, w: 0.95, y: [4.75, 6.95] as [number, number], o: SASH(2)}
          )),
        ],
      })),
      // #187 (pand 5: 29.78..37.34, yt 9.26) — charcoal carriage warehouse
      {
        s: [29.78, 37.34],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 31.15, w: 1.55, y: [0.25, 2.55], o: {...DOOR(C.dark), bars: [1.85]}},
          {s: 33.55, w: 0.95, y: [0.25, 2.55], o: {...DOOR(C.dark), bars: [1.85]}},
          {s: 35.95, w: 1.55, y: [0.25, 2.55], o: {...DOOR(C.dark), bars: [1.85]}},
          ...[31.15, 33.55, 35.95].map(s => (
            {s, w: 0.95, y: [4.55, 6.85] as [number, number], o: SASH(2)}
          )),
        ],
      },
      // #189 (pand 6: 37.34..39.98 [2.64m], 39.98..41.99 [2.01m], yt 12.13)
      {
        s: [37.34, 41.99],
        bands: [[2.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 38.65, w: 0.90, y: [0.35, 2.45], o: {...DOOR(C.dark), bars: [1.75]}},
          {s: 41.00, w: 0.80, y: [0.45, 2.45], o: SASH(2)},
          {s: 38.65, w: 0.90, y: [3.65, 6.25], o: SASH(2)},
          {s: 41.00, w: 0.78, y: [3.65, 6.15], o: SASH(2)},
          {s: 38.65, w: 0.85, y: [7.15, 9.35], o: SASH(2)},
          {s: 41.00, w: 0.75, y: [7.15, 9.25], o: SASH(2)},
        ],
      },
      // #191 (pand 7: 42.00..44.83 [2.83m], 44.83..47.39 [2.56m], yt 12.55)
      {
        s: [42.00, 47.39],
        bands: [[2.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 43.40, w: 0.95, y: [0.35, 2.45], o: {...DOOR(C.dark), bars: [1.75]}},
          {s: 46.10, w: 0.95, y: [0.45, 2.45], o: SASH(2)},
          ...[43.40, 46.10].flatMap(s => [
            {s, w: 0.95, y: [3.65, 6.35] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.25, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #193 (pand 8: 47.39..49.82 [2.42m], 49.82..51.37 [1.55m], [51.37..52.36 skip], yt 12.58)
      {
        s: [47.39, 52.36],
        bands: [[2.95, C.stone], [99, C.red]],
        wins: [
          {s: 48.60, w: 0.95, y: [0.35, 2.45], o: {...DOOR(C.dark), bars: [1.75]}},
          {s: 50.60, w: 0.68, y: [0.45, 2.25], o: SASH(2)},
          {s: 48.60, w: 0.95, y: [3.65, 6.35], o: SASH(2)},
          {s: 50.60, w: 0.68, y: [3.75, 5.95], o: SASH(2)},
          {s: 48.60, w: 0.90, y: [7.25, 9.55], o: SASH(2)},
          {s: 50.60, w: 0.68, y: [7.35, 9.15], o: SASH(2)},
        ],
      },
      // #195-197 (pands 9,10: 52.36..56.01, 56.01..59.66; yt 8.83/9.08)
      ...[52.36, 56.01].map(s0 => ({
        s: [s0, s0 + 3.65] as [number, number],
        bands: [[99, C.red]] as [number, string][],
        wins: [
          {s: s0 + 1.80, w: 1.65, y: [0.45, 2.65] as [number, number], o: {...SASH(3), frame: C.frame}},
          {s: s0 + 1.15, w: 0.85, y: [4.25, 6.25] as [number, number], o: SASH(2)},
          {s: s0 + 2.55, w: 0.85, y: [4.25, 6.25] as [number, number], o: SASH(2)},
        ],
      })),
      // #199 corner (pand 11: 59.66..67.04, yt 14.17)
      {
        s: [59.66, 67.04],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 61.35, w: 1.75, y: [0.25, 2.75], o: {...DOOR(C.dark), bars: [2.05]}},
          {s: 64.95, w: 1.75, y: [0.25, 2.75], o: {...DOOR(C.dark), bars: [2.05]}},
          ...[60.95, 63.35, 65.65].flatMap(s => [
            {s, w: 1.10, y: [4.35, 7.15] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.95, 10.45] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [11.15, 12.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #177-#185 white shopfront fascias, #177 awning canopy + cornices on #177-#181
      slab(tools, F.f, 7.45, 4.15, 14.60, 0.28, 0.28, C.frame, -0.14);
      slab(tools, F.f, 22.35, 3.85, 14.50, 0.28, 0.28, C.frame, -0.14);
      slab(tools, F.f, 2.45, 3.95, 4.40, 0.48, 1.05, C.tile, -0.10);
      for (const cx of [0, 4.96, 9.92]) {
        drawCornice(tools, F, cx, cx + 4.96, 14.15, 15.20, C.stone, 4, cx + 2.48);
      }
      // #183-#185 crisp white cornices
      drawCornice(tools, F, 14.89, 29.78, 7.85, 8.75, C.stone, 8);
      // #187 central projecting rooftop arched hoist dormer + cornice + white ground frieze
      slab(tools, F.f, 33.55, 3.55, 7.35, 0.30, 0.28, C.stone, -0.14);
      drawCornice(tools, F, 29.78, 37.34, 8.05, 8.95, C.stone, 6);
      slab(tools, F.f, 33.55, 9.05, 2.10, 3.45, 0.45, C.charcoal, -0.15);
      slab(tools, F.f, 33.55, 10.15, 1.05, 1.65, 0.16, C.dark, 0.28);
      slab(tools, F.f, 33.55, 12.52, 2.30, 0.42, 0.52, C.stone, -0.15);
      slab(tools, F.f, 33.55, 12.96, 0.16, 0.16, 0.90, C.walnut, -0.05);
      // #189 stoop & scrolled sandstone neck gable
      drawStoop(tools, F, 38.65, 1.45, 1.15, 0.85);
      drawGableTrim(tools, F, 39.80, 9.85, 2.05, 12.45, C.stone);
      // #191 & #193 stoops & cornices
      drawStoop(tools, F, 43.40, 1.45, 1.15, 0.85);
      drawStoop(tools, F, 48.60, 1.45, 1.15, 0.85);
      drawCornice(tools, F, 42.00, 52.36, 10.85, 12.15, C.stone, 6);
      // #195-197 white cornices
      drawCornice(tools, F, 52.36, 59.66, 7.65, 8.55, C.stone, 4);
      // #199 white shop fascia & upper classical cornice
      slab(tools, F.f, 63.35, 3.45, 7.15, 0.36, 0.34, C.stone, -0.16);
      drawCornice(tools, F, 59.66, 67.04, 13.05, 14.05, C.stone, 6);
    },
  };

  // Reguliersgracht East return of #199 (s = 0..15.70 from [60.83, 23.52] -> [64.35, 8.23])
  const fEastReguliers: Front = {
    tag: 'w02-103',
    a: [60.83, 23.52],
    b: [64.35, 8.23],
    n: norm2(0.9746, 0.2241),
    ownEdge: true,
    segs: [
      {
        s: [0, 15.70],
        bands: [[99, C.charcoal]],
        wins: [
          ...[2.05, 5.85, 9.75, 13.55].flatMap(s => [
            {s, w: 1.55, y: [0.45, 3.05] as [number, number], o: {...SASH(2), frame: C.frame}},
            {s, w: 1.15, y: [4.35, 7.15] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.95, 10.45] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [11.15, 12.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      slab(tools, F.f, 7.85, 3.45, 15.30, 0.36, 0.34, C.stone, -0.16);
      drawCornice(tools, F, 0, 15.70, 13.05, 14.05, C.stone, 10);
    },
  };

  // Leave interior blocked walls, elevated rooftop walls, and #177 West party wall plain
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w) || w.yb > 0.8
    || (w.n[0] < -0.90 && w.cx < -2);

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
    fronts: [fSouthKerk, fEastReguliers],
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
