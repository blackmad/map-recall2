import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './keizersgracht-678-692-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Keizersgracht 678-692 canal row (8 contiguous Rijksmonumenten RM 2697-2704 anchored at
 * BAG 0363100012179307).
 *
 * Read from rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/keizersgracht-678-692-brief.md & span crops:
 *  - Keizersgracht S canal front (50.2 m, E->W from #692 at s=0 to #678 at s=50.2):
 *     * #692 (pand 7, s 0..5.75): 3-bay brown brick with left stoop, spoked fanlight & triangular-pedimented neck gable;
 *     * #690 (pand 6, s 5.75..13.13): tall 4-storey brown 3-bay with left stoop, 4-console cornice & arched dormer;
 *     * #688 (pand 5, s 13.13..20.56): dark charcoal 3-bay with right stoop & 4-console white cornice;
 *     * #686 (pand 4, s 20.56..26.50): red-brown 3-bay with grey stone ground plinth & sandstone scrolled bell gable;
 *     * #684 (pand 3, s 26.50..32.47): brown brick 3-bay with left stoop & 4-console white cornice;
 *     * #682 (pand 2, s 32.47..38.37): dark charcoal 3-bay with right stoop, 4-console white cornice & hoist;
 *     * #680 (pand 1, s 38.37..44.31): dark charcoal 3-bay with left classical doorway frame, circular fanlight & cornice;
 *     * #678 (pand 0, s 44.31..50.23): red-brown 2-bay with sandstone scrolled neck/spout gable & hoist.
 */
export function buildKeizersgracht678692(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fCanal: Front = {
    tag: 'w03-14',
    a: [49.49, -1.96],
    b: [0.51, -13.08],
    n: norm2(0.2213, -0.9752),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.75],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 0.95, w: 0.85, y: [0.15, 1.10], o: DOOR(C.dark)},
          ...[2.88, 4.80].map(s => ({s, w: 0.85, y: [0.15, 1.05] as [number, number], o: SASH(2)})),
          ...[0.95, 2.88, 4.80].flatMap(s => [RG, R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [5.75, 13.13],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 6.95, w: 0.95, y: [0.15, 1.12], o: DOOR(C.dark)},
          ...[9.44, 11.95].map(s => ({s, w: 0.90, y: [0.15, 1.05] as [number, number], o: SASH(2)})),
          {s: 6.95, w: 0.95, y: [1.45, 4.05], o: DOOR(C.dark)},
          ...[9.44, 11.95].map(s => ({s, w: 0.95, y: RG, o: SASH(2)})),
          ...[6.95, 9.44, 11.95].flatMap(s => [R1, R2, R3, [12.55, 14.35] as [number, number]].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      {
        s: [13.13, 20.56],
        bands: [[1.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 19.30, w: 0.95, y: [0.15, 1.12], o: DOOR(C.dark)},
          ...[14.40, 16.85].map(s => ({s, w: 0.90, y: [0.15, 1.05] as [number, number], o: SASH(2)})),
          {s: 19.30, w: 0.95, y: [1.45, 4.05], o: DOOR(C.dark)},
          ...[14.40, 16.85].map(s => ({s, w: 0.95, y: RG, o: SASH(2)})),
          ...[14.40, 16.85, 19.30].flatMap(s => [R1, R2, R3, [12.55, 14.35] as [number, number]].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      {
        s: [20.56, 26.50],
        bands: [[3.45, C.plinth], [99, C.red]],
        wins: [
          {s: 21.65, w: 0.85, y: [0.20, 2.75], o: DOOR(C.dark)},
          ...[23.53, 25.40].map(s => ({s, w: 0.85, y: [0.55, 2.70] as [number, number], o: SASH(2)})),
          ...[21.65, 23.53, 25.40].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [26.50, 32.47],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 27.60, w: 0.90, y: [0.15, 1.10], o: DOOR(C.dark)},
          ...[29.48, 31.35].map(s => ({s, w: 0.85, y: [0.15, 1.05] as [number, number], o: SASH(2)})),
          {s: 27.60, w: 0.90, y: [1.40, 3.95], o: DOOR(C.dark)},
          ...[29.48, 31.35].map(s => ({s, w: 0.88, y: RG, o: SASH(2)})),
          ...[27.60, 29.48, 31.35].flatMap(s => [R1, R2, R3, [12.55, 14.25] as [number, number]].map(y => ({s, w: 0.88, y, o: SASH(2)}))),
        ],
      },
      {
        s: [32.47, 38.37],
        bands: [[1.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 37.30, w: 0.90, y: [0.15, 1.10], o: DOOR(C.dark)},
          ...[33.55, 35.42].map(s => ({s, w: 0.85, y: [0.15, 1.05] as [number, number], o: SASH(2)})),
          {s: 37.30, w: 0.90, y: [1.40, 3.95], o: DOOR(C.dark)},
          ...[33.55, 35.42].map(s => ({s, w: 0.88, y: RG, o: SASH(2)})),
          ...[33.55, 35.42, 37.30].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [38.37, 44.31],
        bands: [[1.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 39.45, w: 0.90, y: [0.15, 1.12], o: DOOR(C.dark)},
          ...[41.34, 43.20].map(s => ({s, w: 0.85, y: [0.15, 1.05] as [number, number], o: SASH(2)})),
          {s: 39.45, w: 0.95, y: [1.45, 4.10], o: DOOR(C.dark)},
          ...[41.34, 43.20].map(s => ({s, w: 0.90, y: RG, o: SASH(2)})),
          ...[39.45, 41.34, 43.20].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [44.31, 50.23],
        bands: [[1.25, C.plinth], [99, C.red]],
        wins: [
          ...[45.75, 48.80].flatMap(s => [[0.15, 1.05] as [number, number], RG, R1, R2, R3].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // #692 neck gable + stoop
      drawStoop(tools, F, 0.95, 1.85, 1.25, 1.25);
      drawGableTrim(tools, F, 2.88, 10.75, 2.55, 15.95, C.stone);
      // #690 & #688 deep 4-console cornices + stoops
      drawStoop(tools, F, 6.95, 2.05, 1.25, 1.30);
      drawCornice(tools, F, 5.75, 13.13, 15.10, 16.05, C.stone, 4);
      drawStoop(tools, F, 19.30, 2.05, 1.25, 1.30);
      drawCornice(tools, F, 13.89, 20.56, 14.85, 15.60, C.stone, 4);
      // #686 sandstone scrolled neck/bell gable
      drawGableTrim(tools, F, 22.95, 12.90, 2.40, 16.65, C.stone);
      // #684 cornice & stoop
      drawStoop(tools, F, 27.60, 1.95, 1.25, 1.25);
      drawCornice(tools, F, 26.50, 32.47, 15.20, 16.10, C.stone, 4, 29.48);
      // #682 & #680 cornices, classical doorway surround & stoops
      drawStoop(tools, F, 37.30, 1.95, 1.25, 1.25);
      drawCornice(tools, F, 32.47, 38.37, 11.70, 12.45, C.stone, 4, 35.42);
      drawStoop(tools, F, 39.45, 2.05, 1.25, 1.30);
      slab(tools, F.f, 39.45, 4.10, 1.55, 0.42, 0.30, C.stone, -0.04);
      slab(tools, F.f, 38.75, 1.45, 0.22, 2.65, 0.22, C.stone, -0.04);
      slab(tools, F.f, 40.15, 1.45, 0.22, 2.65, 0.22, C.stone, -0.04);
      drawCornice(tools, F, 38.37, 44.31, 11.85, 12.65, C.stone, 4, 41.34);
      // #678 sandstone neck/spout gable
      drawGableTrim(tools, F, 47.25, 12.75, 2.55, 17.65, C.stone);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.6, w: 0.95, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.6, w: 0.95, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.6, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[1.25, C.plinth], [99, C.brick]], rows};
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
