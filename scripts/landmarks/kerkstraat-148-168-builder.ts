import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-148-168-footprints.json';
import {C, DOOR, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

function corniceO(b: BuildingTools, F: Front, s0: number, s1: number, y0: number, y1: number, o: number, col: string, consoles = 0, hoistS?: number) {
  const cx = (s0 + s1) / 2;
  const w = s1 - s0 - 0.08;
  const h = y1 - y0;
  slab(b, F.f, cx, y0, w, h * 0.48, 0.24, col, o);
  slab(b, F.f, cx, y0 + h * 0.48, w + 0.04, h * 0.52, 0.36, col, o);
  for (let i = 0; i < consoles; i++) {
    const cs = s0 + (w * (i + 0.5)) / consoles;
    slab(b, F.f, cs, y0 - 0.22, 0.16, 0.20, 0.24, col, o);
  }
  if (hoistS !== undefined) slab(b, F.f, hoistS, y1 - 0.16, 0.14, 0.16, 0.55, C.walnut, o);
}

/**
 * Kerkstraat 148-168 street row (9 contiguous panden anchored at BAG 0363100012167618).
 *
 * Read from rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/kerkstraat-148-168-brief.md & span crops:
 *  - Kerkstraat S street front (56.78 m, E->W from #168 at s=0 to #148 at s=56.78):
 *     * #168 (pand 8, s 0..6.29): low 2-storey dark charcoal carriage studio with dark timber lintel, 3 upper windows & dentil eaves;
 *     * #166 (pand 7, s 6.29..10.54): dark charcoal 2-bay 4-storey house with grey plinth, stone stoop & white cornice;
 *     * #164 (pand 6, s 10.54..14.70): ochre/cream banded 2-bay former stable/house with recessed arched doorway, wrought-iron balconies & hoist;
 *     * #162 (pand 5, s 14.70..18.93): red-brown brick 2-bay with horizontal stone stringcourses & neck/stepped gable;
 *     * #160 (pand 4, s 18.93..25.31): brown brick 3-bay 4-storey with dark shopfront & white cornice;
 *     * #158 (pand 3, s 25.31..31.67): tall 4-storey brown brick 3-bay with white plastered ground floor, stone stoop & deep cornice;
 *     * #152-156 (pand 2, s 31.67..44.20): wide curved 1909 brown-brick facade with grey stone base, 6 arched ground/upper bays & overhanging eaves cornices;
 *     * #150 (pand 1, s 44.20..50.58): brown brick 3-bay with stone stoop & white cornice;
 *     * #148 (pand 0, s 50.58..56.78): dark charcoal 3-bay with white shop/doorway surround & cornice.
 */
export function buildKerkstraat148168(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fKerk: Front = {
    tag: 'w01-13',
    a: [54.34, 5.10],
    b: [-0.89, -8.05],
    n: norm2(0.2316, -0.9728),
    ownEdge: true,
    segs: [
      {
        s: [0, 6.29],
        bands: [[3.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 2.25, w: 1.95, y: [0.15, 2.95], o: DOOR(C.dark)},
          {s: 4.85, w: 1.55, y: [0.35, 2.90], o: SHOP(2)},
          ...[1.35, 3.15, 4.95].map(s => ({s, w: 0.90, y: [4.15, 6.45] as [number, number], o: SASH(2)})),
        ],
      },
      {
        s: [6.29, 10.54],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 9.45, w: 0.85, y: [1.30, 3.85], o: DOOR(C.dark)},
          {s: 7.45, w: 0.90, y: RG, o: SASH(2)},
          ...[7.45, 9.45].flatMap(s => [[0.15, 1.00] as [number, number], R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [10.54, 14.70],
        bands: [[3.30, C.stone], [99, C.brick]],
        wins: [
          {s: 11.70, w: 0.90, y: [0.15, 3.05], o: DOOR(C.dark)},
          {s: 13.55, w: 1.15, y: [0.40, 3.05], o: SHOP(2)},
          ...[11.70, 13.55].flatMap(s => [R1, R2].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      {
        s: [14.70, 18.93],
        bands: [[0.12, C.plinth], [99, C.red]],
        wins: [
          {s: 15.80, w: 0.85, y: [0.15, 3.15], o: DOOR(C.dark)},
          {s: 17.75, w: 1.15, y: [0.45, 3.10], o: SHOP(2)},
          ...[15.80, 17.75].map(s => ({s, w: 0.90, y: R1, o: SASH(2)})),
          {s: 16.80, w: 0.95, y: [7.65, 9.55], o: DOOR(C.dark)},
        ],
      },
      {
        s: [18.93, 25.31],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 20.65, w: 1.00, y: [0.15, 3.10], o: DOOR(C.dark)},
          {s: 23.20, w: 2.30, y: [0.40, 3.05], o: SHOP(3)},
          ...[20.65, 22.35, 24.05].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      {
        s: [25.31, 31.67],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 30.35, w: 0.95, y: [1.20, 3.40], o: DOOR(C.dark)},
          ...[27.05, 28.80].map(s => ({s, w: 1.05, y: [0.45, 3.25] as [number, number], o: SASH(2)})),
          ...[27.10, 28.80, 30.45].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      {
        s: [31.67, 44.20],
        bands: [[3.35, C.plinth], [99, C.brick]],
        wins: [
          ...[33.20, 39.20].map(s => ({s, w: 1.65, y: [0.15, 3.15] as [number, number], o: DOOR(C.dark)})),
          ...[35.45, 37.30, 41.35, 43.10].map(s => ({s, w: 1.15, y: [0.45, 3.15] as [number, number], o: SHOP(2)})),
          ...[33.10, 35.10, 37.10, 39.10, 41.10, 43.10].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      {
        s: [44.20, 50.58],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 45.45, w: 0.90, y: [1.30, 3.85], o: DOOR(C.dark)},
          ...[47.45, 49.45].map(s => ({s, w: 0.95, y: RG, o: SASH(2)})),
          ...[45.45, 47.45, 49.45].flatMap(s => [[0.15, 1.00] as [number, number], R1, R2].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      {
        s: [50.58, 56.78],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 52.10, w: 1.15, y: [0.15, 3.10], o: DOOR(C.dark)},
          {s: 54.85, w: 2.40, y: [0.40, 3.10], o: SHOP(3)},
          ...[52.00, 53.75, 55.55].flatMap(s => [R1, R2, [9.85, 11.05] as [number, number]].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      const off = (F.f.origin[0] - fKerk.a[0]) * fKerk.n[0] + (F.f.origin[1] - fKerk.a[1]) * fKerk.n[1];
      const oAt = (d: number) => d - off - 0.08;
      // #168 dentil cornice (d=0.15)
      corniceO(tools, F, 0, 6.29, 6.90, 7.48, oAt(0.15), C.stone, 3);
      // #166 stoop & cornice (d=0.08)
      slab(tools, F.f, 9.45, 0, 1.75, 1.15, 1.15, C.plinth, oAt(0.08));
      corniceO(tools, F, 6.29, 10.54, 11.95, 12.65, oAt(0.08), C.stone, 2, 8.40);
      // #164 horizontal stone stringcourses & Juliet balconies (d=0.08)
      for (const y of [6.85, 9.65]) slab(tools, F.f, 12.62, y, 3.80, 0.22, 0.16, C.stone, oAt(0.08));
      for (const y of [4.10, 7.25]) slab(tools, F.f, 12.62, y, 2.45, 0.65, 0.26, C.walnut, oAt(0.08));
      corniceO(tools, F, 10.54, 14.70, 9.95, 10.55, oAt(0.08), C.stone, 2, 12.62);
      // #162 stepped/neck gable (d=0.06)
      slab(tools, F.f, 16.80, 7.45, 2.45, 0.24, 0.30, C.stone, oAt(0.06));
      slab(tools, F.f, 16.80, 7.65, 2.30, 2.70, 0.22, C.red, oAt(0.06));
      slab(tools, F.f, 16.80, 10.30, 1.65, 0.35, 0.30, C.stone, oAt(0.06));
      // #160 cornice (d=0.06)
      corniceO(tools, F, 19.88, 25.31, 12.15, 12.90, oAt(0.06), C.stone, 3, 22.60);
      // #158 stoop & deep cornice (d=0.02)
      slab(tools, F.f, 30.35, 0, 1.85, 1.05, 1.15, C.plinth, oAt(0.02));
      corniceO(tools, F, 26.45, 30.32, 14.20, 15.05, oAt(0.02), C.stone, 3, 28.38);
      // #152-156 twin overhanging eaves cornices (d=-0.04)
      corniceO(tools, F, 31.67, 36.83, 11.85, 12.48, oAt(-0.04), C.stone, 3);
      corniceO(tools, F, 38.90, 42.60, 13.35, 14.00, oAt(-0.04), C.stone, 3);
      // #150 stoop & cornice (d=-0.18)
      slab(tools, F.f, 45.45, 0, 1.85, 1.15, 1.15, C.plinth, oAt(-0.18));
      corniceO(tools, F, 44.20, 50.58, 11.55, 12.25, oAt(-0.18), C.stone, 3, 47.40);
      // #148 cornice (d=-0.09)
      corniceO(tools, F, 50.77, 56.78, 11.40, 12.10, oAt(-0.09), C.stone, 3, 53.78);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w) || w.yb > 0.5 || w.len < 3.6 || w.yt < 8.5;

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
