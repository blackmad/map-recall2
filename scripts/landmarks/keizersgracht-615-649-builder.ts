import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './keizersgracht-615-649-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, RG, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Keizersgracht 615-649 monumental canal row (10 contiguous pands between Nieuwe Spiegelstraat and
 * Keizersgracht 651, anchored at BAG 0363100012167982).
 *
 * Split into two co-linear South canal chords (`fSouthW` #615-#633, s 0..59.40 and `fSouthE` #635-#649,
 * s 0..59.35 from [52.16, 21.82]) plus West flank (`fWestFlank` #615-617 alley, 20.55 m):
 *  - #615 (s 0..7.43): brown-brick mansion with stone souterrain & Amphion-and-Triton scrolled neck gable;
 *  - #617-627 (s 7.43..47.00): 11-bay red-brown brick block over granite souterrain, pilasters & lantern;
 *  - #631 (s 47.00..51.94): brown-brick 3-bay over rusticated stone ground floor with anchors;
 *  - #633 (s 51.94..59.40): brown-brick 3-bay with central door, twin lanterns & round dormer;
 *  - #635 (fSouthE s 0..14.89): broad 3-bay coachhouse over 3-arch rusticated base, stringcourse & 3 dormers;
 *  - #637 (s 14.89..22.25): dark charcoal 3-bay over stone souterrain with pediment dormer & hoist beam;
 *  - #639 (s 22.25..29.61): brown-brick 3-bay over white rusticated portico, keystones & kuif crest;
 *  - #641-645 (s 29.61..44.49): tall white 2-bay #641 beside brown-brick #643-#645 with 7-console cornices;
 *  - #647 (s 44.49..52.01): brown-brick 3-bay over white ground floor with scrolled neck gable;
 *  - #649 (s 52.01..59.35): brown-brick 2-bay with French balconies, stucco oculus & neck gable.
 */
export function buildKeizersgracht615649(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  // Restore the stepped rear seam wall between p4 and p5 dropped during multi-pand seam dedup
  src.surfaces.push({
    type: 'WallSurface',
    rings: [[[70.592, 17.37, 8.347], [70.592, 0, 8.347], [70.186, 0, 10.099], [70.186, 17.355, 10.099]]],
  });
  src.surfacePand.push(5);

  // West canal chord (#615 -> #633, s = 0..59.40)
  const fSouthW: Front = {
    tag: 'w01-193',
    a: [-5.74, 8.63],
    b: [52.16, 21.82],
    n: norm2(-0.2242, 0.9746),
    ownEdge: true,
    segs: [
      // #615 (pand 0, s 0..7.43) — brown brick 2-bay + right Triton neck gable
      {
        s: [0, 7.43],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          ...[1.95, 5.25].flatMap(s => [
            {s, w: 1.25, y: [0.35, 1.15] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [2.05, 5.25] as [number, number], o: SASH(2)},
            {s, w: 1.30, y: [6.05, 8.95] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [9.75, 11.75] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [12.45, 14.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #617-627 (pand 1, s 7.43..47.00) — monumental 11-bay institutional palace with pilasters & cornice
      {
        s: [7.43, 47.00],
        bands: [[2.95, C.plinth], [99, C.red]],
        wins: [
          ...[10.2, 14.2, 18.4, 22.8, 27.2, 31.6, 36.2, 40.4, 44.4].map(s => ({
            s, w: 1.35, y: [0.40, 2.25] as [number, number], o: {...DOOR(C.dark), bars: [1.45]},
          })),
          ...[9.8, 13.0, 16.5, 19.8, 23.2, 27.2, 31.2, 34.6, 38.0, 41.4, 44.8].flatMap(s => [
            {s, w: 1.55, y: [3.65, 7.85] as [number, number], o: SASH(2)},
            {s, w: 1.55, y: [8.75, 12.15] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [12.95, 14.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #631 (pand 2, s 47.00..51.94) — rusticated stone ground floor, brown brick 3-bay
      {
        s: [47.00, 51.94],
        bands: [[4.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 48.05, w: 0.95, y: [1.55, 4.45], o: DOOR(C.dark)},
          {s: 49.55, w: 1.00, y: [1.75, 4.45], o: SASH(2)},
          {s: 50.95, w: 1.00, y: [1.75, 4.45], o: SASH(2)},
          ...[48.05, 49.55, 50.95].flatMap(s => [
            {s, w: 1.00, y: [5.35, 8.25] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [8.95, 11.45] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [12.15, 13.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #633 (pand 3, s 51.94..59.40) — brown brick 3-bay, central door & twin lanterns
      {
        s: [51.94, 59.40],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 53.35, w: 1.25, y: [1.35, 4.15], o: SASH(2)},
          {s: 55.65, w: 1.30, y: [1.25, 4.15], o: DOOR(C.dark)},
          {s: 57.95, w: 1.25, y: [1.35, 4.15], o: SASH(2)},
          ...[53.35, 55.65, 57.95].flatMap(s => [
            {s, w: 1.25, y: [4.85, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [8.35, 10.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #615 Amphion & Triton scrolled neck gable on right bay
      drawStoop(tools, F, 0.95, 1.55, 1.15, 1.15);
      slab(tools, F.f, 4.05, 15.25, 0.48, 2.75, 0.56, C.stone, -0.35);
      slab(tools, F.f, 6.45, 15.25, 0.48, 2.75, 0.56, C.stone, -0.35);
      slab(tools, F.f, 5.25, 19.75, 1.65, 0.55, 0.56, C.stone, -0.35);
      slab(tools, F.f, 5.25, 20.30, 0.16, 0.16, 0.95, C.walnut, -0.20);
      // #617-627 monumental cornice, brick pilasters & central rooftop lantern (proud of recessed wings)
      for (const ps of [8.0, 18.2, 25.0, 29.4, 36.2, 46.4]) {
        slab(tools, F.f, ps, 2.95, 0.45, 12.15, 0.56, C.red, -0.35);
      }
      slab(tools, F.f, 27.20, 15.20, 39.40, 1.20, 0.56, C.stone, -0.35);
      slab(tools, F.f, 27.20, 16.40, 2.45, 2.35, 0.78, C.stone, -0.45);
      // #631 & #633 iron wall anchors, lanterns & round attic dormer
      for (const ls of [54.65, 56.65]) slab(tools, F.f, ls, 3.85, 0.25, 0.42, 0.56, C.dark, -0.35);
      drawCornice(tools, F, 47.00, 51.94, 14.15, 15.10, C.stone, 4);
      drawCornice(tools, F, 51.94, 59.40, 11.05, 11.90, C.stone, 4, 55.65);
      slab(tools, F.f, 55.65, 11.90, 1.75, 1.55, 0.78, C.stone, -0.45);
    },
  };

  // East canal chord (#635 -> #649, s = 0..59.35 from [52.16, 21.82], offset -59.40 from fSouthW)
  const fSouthE: Front = {
    tag: 'w01-193',
    a: [52.16, 21.82],
    b: [110.05, 35.01],
    n: norm2(-0.2242, 0.9746),
    ownEdge: true,
    segs: [
      // #635 (pand 4, s 0..14.89) — broad 3-bay coachhouse over 3-arch rusticated base
      {
        s: [0, 14.89],
        bands: [[3.65, C.plinth], [99, C.brick]],
        wins: [
          {s: 2.55, w: 1.55, y: [0.35, 2.95], o: DOOR(C.dark)},
          {s: 7.45, w: 2.85, y: [0.35, 3.05], o: DOOR(C.dark)},
          {s: 12.35, w: 1.55, y: [0.35, 2.95], o: DOOR(C.dark)},
          ...[2.55, 7.45, 12.35].flatMap(s => [
            {s, w: 1.65, y: [4.65, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.55, y: [8.35, 10.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #637 (pand 5, s 14.89..22.25) — dark charcoal 3-bay, pediment dormer & hoist beam
      {
        s: [14.89, 22.25],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 16.15, w: 1.15, y: [1.45, 4.15], o: DOOR(C.dark)},
          {s: 18.55, w: 1.20, y: [1.55, 4.15], o: SASH(2)},
          {s: 20.75, w: 1.10, y: [1.55, 4.15], o: SASH(2)},
          ...[16.15, 18.55, 20.75].flatMap(s => [
            {s, w: 1.10, y: [4.85, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [8.25, 10.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #639 (pand 6, s 22.25..29.61) — white classical carriage portico + brown brick + kuif crest
      {
        s: [22.25, 29.61],
        bands: [[3.65, C.stone], [99, C.brick]],
        wins: [
          {s: 24.50, w: 0.72, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 25.95, w: 1.55, y: [0.35, 2.95], o: DOOR(C.dark)},
          {s: 27.35, w: 0.72, y: [0.35, 2.85], o: DOOR(C.dark)},
          ...[24.55, 25.95, 27.30].flatMap(s => [
            {s, w: 0.90, y: [4.75, 8.25] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [9.05, 11.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #641 (pand 7 W, s 29.61..34.56) — tall white 2-bay house
      {
        s: [29.61, 34.56],
        bands: [[0.85, C.plinth], [99, C.stone]],
        wins: [
          {s: 31.05, w: 1.15, y: [0.95, 3.15], o: SASH(2)},
          {s: 33.15, w: 1.05, y: [0.95, 3.15], o: DOOR(C.dark)},
          ...[31.05, 33.15].flatMap(s => [
            {s, w: 1.20, y: [3.85, 7.15] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.95, 10.65] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [11.45, 13.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [14.35, 15.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #643-645 (pand 7 E, s 36.81..44.49) — brown-brick twin mansions w/ 7-console cornices
      {
        s: [36.81, 44.49],
        bands: [[1.65, C.plinth], [99, C.brick]],
        wins: [
          ...[37.60, 38.85, 40.45, 42.05, 43.65].flatMap(s => [
            {s, w: 0.90, y: [0.40, 1.45] as [number, number], o: SASH(1)},
            {s, w: 0.95, y: [2.35, 5.65] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [6.45, 9.25] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.05, 12.25] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [12.95, 14.35] as [number, number], o: SASH(1)},
          ]),
        ],
      },
      // #647 (pand 8, s 44.49..52.01) — brown brick 3-bay over white ground plinth + neck gable
      {
        s: [44.49, 52.01],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 45.75, w: 1.10, y: [0.45, 3.05], o: DOOR(C.dark)},
          {s: 48.25, w: 1.25, y: [0.65, 2.95], o: SASH(2)},
          {s: 50.65, w: 1.25, y: [0.65, 2.95], o: SASH(2)},
          ...[45.85, 48.25, 50.65].flatMap(s => [
            {s, w: 1.25, y: [4.25, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [8.45, 11.15] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [11.85, 13.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #649 (pand 9, s 52.01..59.35) — brown brick 2-bay, French balconies, stucco oculus & neck gable
      {
        s: [52.01, 59.35],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          ...[53.55, 56.75].flatMap(s => [
            {s, w: 1.35, y: [1.85, 4.95] as [number, number], o: SASH(2)},
            {s, w: 1.30, y: [5.65, 8.65] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [9.45, 11.75] as [number, number], o: SASH(2)},
          ]),
          {s: 53.55, w: 1.25, y: [12.45, 14.35], o: SASH(2)},
          {s: 53.55, w: 1.20, y: [14.95, 16.55], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      // #635 coachhouse stringcourse, 8-console cornice & triple dormers
      slab(tools, F.f, 7.45, 3.65, 14.60, 0.55, 0.45, C.stone, -0.25);
      drawCornice(tools, F, 0, 14.89, 10.65, 11.65, C.stone, 8);
      for (const ds of [2.55, 7.45, 12.35]) slab(tools, F.f, ds, 11.65, 1.65, 1.35, 0.78, C.stone, -0.45);
      // #637 cornice & pediment dormer with hoist beam
      drawCornice(tools, F, 14.89, 22.25, 11.25, 12.15, C.stone, 4, 18.55);
      slab(tools, F.f, 18.55, 12.15, 1.65, 1.45, 0.78, C.stone, -0.45);
      // #639 gilded keystone, upper window keystones, 4-console cornice & sculpted baroque kuif crest
      slab(tools, F.f, 25.95, 3.20, 0.42, 0.65, 0.45, C.walnut, -0.25);
      for (const ks of [24.55, 25.95, 27.30]) {
        slab(tools, F.f, ks, 8.25, 0.32, 0.45, 0.45, C.stone, -0.25);
        slab(tools, F.f, ks, 11.45, 0.32, 0.45, 0.45, C.stone, -0.25);
      }
      drawCornice(tools, F, 22.25, 29.61, 11.95, 12.85, C.stone, 4);
      slab(tools, F.f, 25.95, 12.85, 3.25, 2.25, 0.52, C.stone, -0.28);
      // #641-#645 white console cornices
      drawCornice(tools, F, 29.61, 34.56, 16.25, 17.15, C.stone, 4);
      drawCornice(tools, F, 34.56, 39.54, 14.85, 16.05, C.stone, 6, 37.05);
      drawCornice(tools, F, 39.54, 44.49, 14.85, 16.05, C.stone, 6);
      // #647 & #649 scrolled neck gables + #649 French balcony rail & stucco oval oculus
      drawGableTrim(tools, F, 48.25, 14.05, 2.85, 17.35, C.stone);
      slab(tools, F.f, 53.55, 9.45, 1.25, 0.85, 0.45, C.dark, -0.25);
      slab(tools, F.f, 56.75, 14.35, 0.95, 1.15, 0.45, C.stone, -0.25);
      drawGableTrim(tools, F, 55.15, 14.95, 3.15, 18.65, C.stone);
    },
  };

  // #615-617 West flank along alley (w03-283) — note ownEdge: false so coping closes roof seam
  const fWestFlank: Front = {
    tag: 'w03-283',
    a: [-1.15, -11.40],
    b: [-5.74, 8.63],
    n: norm2(-0.9746, -0.2242),
    segs: [{
      s: [0, 20.55],
      bands: [[2.95, C.plinth], [99, C.brick]],
      wins: [
        ...[3.2, 7.6, 12.0, 16.6].flatMap(s => [
          {s, w: 1.45, y: [0.40, 2.25] as [number, number], o: SASH(2)},
          {s, w: 1.55, y: [3.65, 7.65] as [number, number], o: SASH(2)},
          {s, w: 1.55, y: [8.55, 11.85] as [number, number], o: SASH(2)},
        ]),
      ],
    }],
  };

  // Leave interior blocked walls, elevated rooftop walls, and external East (#651) party walls plain
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w) || w.yb > 0.8
    || (w.n[0] > 0.90 && w.cx > 106);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fSouthW, fSouthE, fWestFlank],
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
