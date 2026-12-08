import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-172-194-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Kerkstraat 172-194 street row (12 contiguous panden anchored at BAG 0363100012167558,
 * including De Krakeling / Het Kindertheater at #174).
 *
 * Read from rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/kerkstraat-172-194-brief.md & span crops:
 *  - Kerkstraat S street front (56.68 m, E->W from #194 at s=0 to west end at s=56.68):
 *     * #194 (pand 11, s 0..4.18): brown brick 2-bay with stone neck gable & hoist;
 *     * #192 (pand 10, s 4.18..8.35): brown brick 2-bay with red shopfascia, projecting canted first-floor bay & neck gable;
 *     * #190 (pand 9, s 8.35..14.68): twin 1650 brown brick houses with shared stoop, twin doors & twin spout gables;
 *     * #188 (pand 8, s 14.68..18.88): brown brick 3-bay with twin dark doors, round oculus & white-trimmed bell gable;
 *     * #186 (pand 7, s 18.88..23.07): brown brick 2-bay with white-trimmed bell gable;
 *     * #184 (pand 6, s 23.07..27.27): brown brick 2-bay with white-trimmed bell gable;
 *     * #182 (pand 5, s 27.27..31.47): cream white-plastered 2-bay with bell gable;
 *     * #180 (pand 4, s 31.47..35.66): dark charcoal 3-bay with classical doorway surround & deep cornice;
 *     * #176-178 (pand 3, s 35.66..39.84): tall 4-storey dark charcoal 2-bay with cornice;
 *     * #174 (pand 2, s 39.84..46.17): cream white-plastered Kindertheater with pilastered portal, green double doors & curved attic parapet;
 *     * #172 (pand 1, s 46.17..52.53): dark charcoal 3-bay with dark green shopfront, awning & white-trimmed spout gable;
 *     * #170b west end (pand 0, s 52.53..56.68): brown brick 2-bay with white cornice.
 */
export function buildKerkstraat172194(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fKerk: Front = {
    tag: 'w02-13',
    a: [55.98, 3.72],
    b: [0.75, -9.00],
    n: norm2(0.2245, -0.9745),
    ownEdge: true,
    segs: [
      {
        s: [0, 4.18],
        bands: [[0.12, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.15, w: 0.85, y: [0.15, 3.15], o: DOOR(C.dark)},
          {s: 3.00, w: 1.05, y: [0.40, 3.05], o: SHOP(2)},
          ...[1.15, 3.00].flatMap(s => [R1, R2].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
          {s: 2.08, w: 0.90, y: [9.85, 11.45], o: DOOR(C.dark)},
        ],
      },
      {
        s: [4.18, 8.35],
        bands: [[3.35, C.red], [99, C.brick]],
        wins: [
          {s: 6.25, w: 2.55, y: [0.35, 2.95], o: SHOP(3)},
          ...[5.25, 7.25].map(s => ({s, w: 0.85, y: R2, o: SASH(2)})),
          {s: 6.25, w: 0.90, y: [9.85, 11.45], o: DOOR(C.dark)},
        ],
      },
      {
        s: [8.35, 14.68],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          ...[10.65, 12.40].map(s => ({s, w: 0.85, y: [1.30, 3.85] as [number, number], o: DOOR(C.dark)})),
          ...[9.25, 13.75].map(s => ({s, w: 0.90, y: RG, o: SASH(2)})),
          ...[9.25, 10.65, 12.40, 13.75].flatMap(s => [R1, R2].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
          ...[10.10, 12.90].map(s => ({s, w: 0.85, y: [10.45, 12.05] as [number, number], o: DOOR(C.dark)})),
        ],
      },
      {
        s: [14.68, 18.88],
        bands: [[0.12, C.plinth], [99, C.brick]],
        wins: [
          ...[15.70, 17.85].map(s => ({s, w: 0.85, y: [0.15, 3.15] as [number, number], o: DOOR(C.dark)})),
          ...[15.70, 16.78, 17.85].map(s => ({s, w: 0.80, y: R1, o: SASH(2)})),
          ...[15.70, 17.85].map(s => ({s, w: 0.85, y: [7.20, 8.20] as [number, number], o: SASH(2)})),
        ],
      },
      {
        s: [18.88, 27.27],
        bands: [[0.12, C.plinth], [99, C.brick]],
        wins: [
          ...[19.95, 24.15].map(s => ({s, w: 0.85, y: [0.15, 3.15] as [number, number], o: DOOR(C.dark)})),
          ...[22.00, 26.20].map(s => ({s, w: 1.05, y: RG, o: SASH(2)})),
          ...[19.95, 22.00, 24.15, 26.20].map(s => ({s, w: 0.85, y: R1, o: SASH(2)})),
          ...[20.98, 25.17].map(s => ({s, w: 0.90, y: [8.85, 10.65] as [number, number], o: DOOR(C.dark)})),
        ],
      },
      {
        s: [27.27, 31.47],
        bands: [[0.12, C.plinth], [99, C.stone]],
        wins: [
          {s: 28.35, w: 0.85, y: [0.15, 3.15], o: DOOR(C.dark)},
          {s: 30.40, w: 1.05, y: RG, o: SASH(2)},
          ...[28.35, 30.40].map(s => ({s, w: 0.85, y: R1, o: SASH(2)})),
          {s: 29.37, w: 0.90, y: [8.75, 10.45], o: DOOR(C.dark)},
        ],
      },
      {
        s: [31.47, 39.84],
        bands: [[0.12, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 32.55, w: 0.90, y: [0.15, 3.20], o: DOOR(C.dark)},
          ...[33.75, 34.85, 37.15, 38.75].map(s => ({s, w: 0.90, y: RG, o: SASH(2)})),
          ...[32.55, 33.75, 34.85].flatMap(s => [R1, R2].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
          ...[37.15, 38.75].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      {
        s: [39.84, 46.17],
        bands: [[99, C.stone]],
        wins: [
          {s: 43.00, w: 2.15, y: [0.15, 3.30], o: DOOR(C.dark)},
          ...[41.00, 45.00].map(s => ({s, w: 0.95, y: RG, o: SASH(2)})),
          ...[41.00, 43.00, 45.00].flatMap(s => [R1, R2].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
          {s: 43.00, w: 1.35, y: [11.20, 13.10], o: SASH(3)},
        ],
      },
      {
        s: [46.17, 52.53],
        bands: [[3.55, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 49.35, w: 3.60, y: [0.35, 3.10], o: SHOP(4)},
          ...[47.55, 49.35, 51.15].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      {
        s: [52.53, 56.68],
        bands: [[0.12, C.plinth], [99, C.brick]],
        wins: [
          {s: 53.60, w: 0.85, y: [0.15, 3.15], o: DOOR(C.dark)},
          {s: 55.60, w: 1.00, y: RG, o: SASH(2)},
          ...[53.60, 55.60].flatMap(s => [R1, R2].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // #194 neck gable
      drawGableTrim(tools, F, 2.08, 9.15, 2.35, 12.50, C.stone, false);
      // #192 projecting canted bay & neck gable
      slab(tools, F.f, 6.25, 3.65, 2.20, 2.85, 0.55, C.stone, -0.04);
      slab(tools, F.f, 6.25, 4.10, 1.75, 2.05, 0.62, C.frame, -0.02);
      drawGableTrim(tools, F, 6.25, 9.25, 2.35, 12.45, C.stone, false);
      // #190 shared stoop & twin spout gables
      drawStoop(tools, F, 11.52, 2.45, 1.15, 1.25);
      drawGableTrim(tools, F, 10.10, 10.30, 1.90, 12.85, C.stone, false);
      drawGableTrim(tools, F, 12.90, 10.30, 1.90, 13.15, C.stone, false);
      // #188 oculus & bell gable
      slab(tools, F.f, 16.78, 9.55, 0.95, 0.95, 0.22, C.stone, -0.04);
      slab(tools, F.f, 16.78, 9.65, 0.72, 0.72, 0.26, C.dark, -0.04);
      drawGableTrim(tools, F, 16.78, 8.35, 2.35, 11.80, C.stone, false);
      // #186, #184, #182 trio of white-trimmed bell gables
      drawGableTrim(tools, F, 20.98, 8.35, 2.25, 11.80, C.stone, false);
      drawGableTrim(tools, F, 25.17, 8.20, 2.25, 11.65, C.stone, false);
      drawGableTrim(tools, F, 29.37, 8.20, 2.25, 11.45, C.stone, false);
      // #180 & #176-178 cornices
      drawCornice(tools, F, 31.47, 35.66, 10.90, 11.60, C.stone, 3, 33.56);
      drawCornice(tools, F, 36.02, 38.44, 12.60, 13.30, C.stone, 2);
      // #174 Kindertheater pilastered portal & curved attic parapet
      slab(tools, F.f, 41.80, 0.0, 0.34, 3.60, 0.28, C.stone, -0.05);
      slab(tools, F.f, 44.20, 0.0, 0.34, 3.60, 0.28, C.stone, -0.05);
      slab(tools, F.f, 43.00, 3.55, 3.10, 0.45, 0.34, C.stone, -0.05);
      drawCornice(tools, F, 39.84, 46.17, 10.25, 10.85, C.stone, 4);
      drawCornice(tools, F, 41.10, 44.90, 13.75, 14.35, C.stone, 2);
      // #172 shop awning & spout gable crest
      slab(tools, F.f, 49.35, 3.22, 4.20, 0.30, 0.55, C.walnut, -0.04);
      drawCornice(tools, F, 46.17, 52.53, 12.60, 13.35, C.stone, 3, 49.35);
      // #170b west end cornice
      drawCornice(tools, F, 52.53, 56.68, 10.00, 10.68, C.stone, 2);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.6, w: 0.90, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.6, w: 0.90, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.6, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fKerk],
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
