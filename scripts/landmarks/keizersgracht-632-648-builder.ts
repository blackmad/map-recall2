import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './keizersgracht-632-648-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, RG, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Keizersgracht 632-648 corner ensemble (8 contiguous pands on the south bank of Keizersgracht
 * between Keizersgracht 630 and Vijzelstraat, including through-block wings on Kerkstraat,
 * anchored at BAG 0363100012176751).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0):
 *  - North canal front `fNorth` (`w01-13`, #648 -> #632, s = 0..51.10):
 *    - #648 (pand 7, s 0..5.67): dark charcoal corner house over grey stone base with scrolled neck gable;
 *    - #646 (pand 6, s 5.67..11.17): dark charcoal 3-bay over grey stone souterrain & neck gable;
 *    - #642B/642A (pand 5, s 11.17..22.43): wide blue-grey/charcoal 5-bay pair with French balconies & neck gable;
 *    - #640 (pand 4, s 22.43..27.99): dark charcoal 3-bay over stone souterrain with stoop & scrolled neck gable;
 *    - #638 (pand 3, s 27.99..33.60): brown brick 3-bay over grey stone ground floor & neck gable;
 *    - #636 (pand 2, s 33.60..39.20): warm brown brick 3-bay over stone base with hoist beam & neck gable;
 *    - #634 (pand 1, s 39.20..44.80): brown brick 3-bay over rusticated stone base with French balcony & neck gable;
 *    - #632 (pand 0, s 44.80..51.09): tall 4-bay brown-brick townhouse over stone base with pilaster strips & 12-console cornice.
 *  - East Vijzelstraat wing `fEastVijzel` (`w02-103`, #648, s = 0..22.96):
 *    white concrete square colonnade piers over recessed dark glazed arcade & charcoal fascia under concrete curtain wall.
 *  - South Kerkstraat wings `fSouthKerk` (`w04-193` & `w10-193`, s = 0..22.52):
 *    concrete-mullioned brick elevations (#642B-#646) beside rusticated stone ashlar #648 Kerkstraat rear.
 */
export function buildKeizersgracht632648(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fNorth: Front = {
    tag: 'w01-13',
    a: [51.72, -8.17],
    b: [1.88, -19.44],
    n: norm2(0.2208, -0.9753),
    ownEdge: true,
    segs: [
      // #648 (pand 7, s 0..5.67, yt 18.95) — pieces 0..2.70 and 2.70..5.67
      {
        s: [0, 5.67],
        bands: [[2.65, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 1.35, w: 1.00, y: [0.35, 2.25], o: {...DOOR(C.dark), bars: [1.55]}},
          {s: 3.55, w: 0.95, y: [0.45, 2.25], o: SASH(2)},
          {s: 4.85, w: 0.95, y: [0.45, 2.25], o: SASH(2)},
          ...[1.35, 3.55, 4.85].flatMap(s => [
            {s, w: 0.95, y: [3.25, 6.25] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.05, 9.75] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.45, 12.65] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [13.25, 14.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #646 (pand 6, s 5.67..11.17, yt 19.00) — pieces 5.67..8.14 and 8.14..11.17
      {
        s: [5.67, 11.17],
        bands: [[2.55, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 6.90, w: 1.00, y: [0.35, 2.25], o: {...DOOR(C.dark), bars: [1.55]}},
          {s: 9.00, w: 0.95, y: [0.45, 2.25], o: SASH(2)},
          {s: 10.30, w: 0.95, y: [0.45, 2.25], o: SASH(2)},
          ...[6.90, 9.00, 10.30].flatMap(s => [
            {s, w: 0.95, y: [3.25, 6.25] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.05, 9.75] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.45, 12.65] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [13.25, 14.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #642B / #642A (pand 5, s 11.17..22.43) — subpieces: 11.17..13.76, 13.76..15.76, 15.76..17.26 (yt 15.50), 17.26..19.30, [19.30..19.86 skip], 19.86..22.43
      {
        s: [11.17, 22.43],
        bands: [[2.45, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 12.45, w: 1.00, y: [0.35, 2.15], o: {...DOOR(C.dark), bars: [1.45]}},
          {s: 14.75, w: 0.90, y: [0.45, 2.15], o: SASH(2)},
          {s: 16.50, w: 0.72, y: [0.45, 2.15], o: SASH(2)},
          {s: 18.25, w: 0.90, y: [0.45, 2.15], o: SASH(2)},
          {s: 21.15, w: 1.00, y: [0.35, 2.15], o: {...DOOR(C.dark), bars: [1.45]}},
          ...[12.45, 14.75, 18.25, 21.15].flatMap(s => [
            {s, w: 0.90, y: [3.15, 6.25] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.05, 9.75] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [10.45, 12.55] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [13.25, 14.85] as [number, number], o: SASH(2)},
          ]),
          // Keep 15.76..17.26 (1.51m x 15.5m = 23.4m2) open area >= 3*window area
          {s: 16.50, w: 0.72, y: [3.25, 5.65], o: SASH(2)},
          {s: 16.50, w: 0.72, y: [7.15, 9.25], o: SASH(2)},
        ],
      },
      // #640 (pand 4, s 22.43..27.99, yt 18.24) — pieces 22.43..24.96 and 24.96..27.99
      {
        s: [22.43, 27.99],
        bands: [[2.55, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 23.70, w: 1.00, y: [0.35, 2.25], o: {...DOOR(C.dark), bars: [1.55]}},
          {s: 25.85, w: 0.90, y: [0.45, 2.25], o: SASH(2)},
          {s: 27.15, w: 0.90, y: [0.45, 2.25], o: SASH(2)},
          ...[23.70, 25.85, 27.15].flatMap(s => [
            {s, w: 0.90, y: [3.25, 6.35] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.15, 9.85] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [10.55, 12.65] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [13.25, 14.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #638 (pand 3, s 27.99..33.60, yt 18.34) — pieces 27.99..30.56 and 30.56..33.60
      {
        s: [27.99, 33.60],
        bands: [[2.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 29.25, w: 1.00, y: [0.35, 2.25], o: {...DOOR(C.dark), bars: [1.55]}},
          {s: 31.45, w: 0.90, y: [0.45, 2.25], o: SASH(2)},
          {s: 32.75, w: 0.90, y: [0.45, 2.25], o: SASH(2)},
          ...[29.25, 31.45, 32.75].flatMap(s => [
            {s, w: 0.90, y: [3.25, 6.35] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.15, 9.85] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [10.55, 12.65] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [13.25, 14.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #636 (pand 2, s 33.60..39.20, yt 18.37) — pieces 33.60..36.14 and 36.14..39.20
      {
        s: [33.60, 39.20],
        bands: [[2.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 34.85, w: 1.00, y: [0.35, 2.15], o: {...DOOR(C.dark), bars: [1.45]}},
          {s: 37.05, w: 0.90, y: [0.45, 2.15], o: SASH(2)},
          {s: 38.35, w: 0.90, y: [0.45, 2.15], o: SASH(2)},
          ...[34.85, 37.05, 38.35].flatMap(s => [
            {s, w: 0.90, y: [3.15, 6.25] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.05, 9.75] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [10.45, 12.65] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [13.25, 14.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #634 (pand 1, s 39.20..44.80, yt 18.23) — pieces 39.20..41.77 and 41.77..44.80
      {
        s: [39.20, 44.80],
        bands: [[2.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 40.45, w: 1.00, y: [0.35, 2.25], o: {...DOOR(C.dark), bars: [1.55]}},
          {s: 42.65, w: 0.90, y: [0.45, 2.25], o: SASH(2)},
          {s: 43.95, w: 0.90, y: [0.45, 2.25], o: SASH(2)},
          ...[40.45, 42.65, 43.95].flatMap(s => [
            {s, w: 0.90, y: [3.25, 6.25] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.05, 9.75] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [10.45, 12.55] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [13.25, 14.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #632 (pand 0, s 44.80..51.09, yt 20.89) — pieces 44.80..47.82 and 47.82..51.09 (4-bay pilaster palace)
      {
        s: [44.80, 51.09],
        bands: [[2.95, C.stone], [99, C.brick]],
        wins: [
          {s: 45.65, w: 1.00, y: [0.35, 2.55], o: {...DOOR(C.dark), bars: [1.80]}},
          {s: 47.00, w: 1.00, y: [0.45, 2.55], o: SASH(2)},
          {s: 48.75, w: 1.00, y: [0.45, 2.55], o: SASH(2)},
          {s: 50.15, w: 1.00, y: [0.45, 2.55], o: SASH(2)},
          ...[45.65, 47.00, 48.75, 50.15].flatMap(s => [
            {s, w: 1.00, y: [3.65, 7.15] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.95, 11.05] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [11.85, 14.35] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [15.05, 16.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #648..#634 scrolled sandstone neck gables, oculi & stoops (withShutter=false avoids overlap with stone oculus slab)
      for (const cx of [2.85, 8.40, 21.15, 25.20, 30.80, 36.40, 42.00]) {
        drawGableTrim(tools, F, cx, 14.55, 2.15, 18.05, C.stone, false);
        slab(tools, F.f, cx, 15.45, 0.72, 0.72, 0.28, C.stone, -0.08);
      }
      // Stoop landings on #642A, #640, #638, #634
      drawStoop(tools, F, 21.15, 2.05, 1.35, 1.25);
      drawStoop(tools, F, 23.70, 2.15, 1.35, 1.25);
      drawStoop(tools, F, 29.25, 2.05, 1.35, 1.25);
      drawStoop(tools, F, 40.45, 2.05, 1.35, 1.25);
      // #632 tall vertical stone pilasters & 12-console classical cornice
      for (const ps of [44.98, 47.82, 50.90]) {
        slab(tools, F.f, ps, 9.95, 0.28, 13.85, 0.28, C.stone, -0.14);
      }
      drawCornice(tools, F, 44.80, 51.09, 17.05, 18.45, C.stone, 12, 47.95);
    },
  };

  // Vijzelstraat East colonnade wing of #648 (s = 0..22.96 from [46.64, 14.22] -> [51.72, -8.17])
  // Full-height single host band keeps uncut area >= 3x opening area on every segment while white slabs & beam render fascia
  const fEastVijzel: Front = {
    tag: 'w02-103',
    a: [46.64, 14.22],
    b: [51.72, -8.17],
    n: norm2(0.975, 0.221),
    ownEdge: true,
    segs: [
      {
        s: [0, 22.96],
        bands: [[99, C.plinth]],
        wins: [
          {s: 1.45, w: 1.15, y: [0.35, 2.85], o: {...SASH(2), frame: C.dark, depth: 0.28}},
          {s: 1.45, w: 1.15, y: [5.45, 7.65], o: {...SASH(2), frame: C.frame, depth: 0.16}},
          {s: 1.45, w: 1.15, y: [8.85, 10.85], o: {...SASH(2), frame: C.frame, depth: 0.16}},
          ...[5.15, 8.85, 13.45, 16.65, 19.75].flatMap((s, idx) => {
            const w = idx < 2 ? 1.55 : 1.35;
            return [
              {s, w, y: [0.30, 3.25] as [number, number], o: {...SASH(2), frame: C.dark, depth: 0.30}},
              {s, w, y: [5.45, 7.85] as [number, number], o: {...SASH(2), frame: C.frame, depth: 0.16}},
              {s, w, y: [8.95, 11.15] as [number, number], o: {...SASH(2), frame: C.frame, depth: 0.16}},
              {s, w, y: [12.15, 13.55] as [number, number], o: {...SASH(2), frame: C.frame, depth: 0.16}},
            ];
          }),
        ],
      },
    ],
    extra: (tools, F) => {
      // White concrete colonnade piers + projecting dark grey mezzanine fascia band (clear of window sills)
      for (const ps of [2.55, 6.95, 11.25, 15.05, 18.20, 21.35]) {
        slab(tools, F.f, ps, 0, 0.52, 3.80, 0.46, C.stone, -0.16);
      }
      slab(tools, F.f, 11.50, 3.85, 22.20, 0.88, 0.44, C.charcoal, -0.14);
      slab(tools, F.f, 11.50, 4.80, 22.20, 0.22, 0.48, C.stone, -0.14);
    },
  };

  // Kerkstraat south rear elevation (#642B-#648, s = 0..22.52 from [23.93, 12.58] -> [46.05, 16.82])
  const fSouthKerk: Front = {
    tag: 'w04-193',
    a: [23.93, 12.58],
    b: [46.05, 16.82],
    n: norm2(-0.187, 0.982),
    ownEdge: true,
    segs: [
      // #642B-#646 Kerkstraat brick mullioned wing (pand 5 0..11.33, pand 6 11.33..16.86)
      {
        s: [0, 16.86],
        bands: [[99, C.brick]],
        wins: [
          ...[1.65, 3.65, 5.65, 7.65, 9.65, 12.75, 15.15].flatMap(s => [
            {s, w: 0.90, y: [0.65, 3.55] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [4.95, 7.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #648 Kerkstraat rusticated light stone wing (pand 7 16.86..22.53, yt 11.96)
      {
        s: [16.86, 22.53],
        bands: [[99, C.plinth]],
        wins: [
          {s: 18.25, w: 0.95, y: [0.25, 2.55], o: {...DOOR(C.dark), bars: [1.85]}},
          {s: 20.85, w: 1.05, y: [0.45, 2.55], o: SASH(2)},
          ...[18.25, 20.85].flatMap(s => [
            {s, w: 1.05, y: [3.65, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.45, 9.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // Concrete vertical mullions on #642B-#646 Kerkstraat wing (d=0.64 clears tilted p5 seam through s=10.65)
      for (const ms of [0.75, 2.65, 4.65, 6.65, 8.65, 10.65]) {
        slab(tools, F.f, ms, 0.45, 0.24, 7.85, 0.64, C.plinth, -0.16);
      }
      // Stone cornice & stringcourse on #648 Kerkstraat stone elevation
      slab(tools, F.f, 19.65, 3.05, 5.55, 0.26, 0.40, C.stone, -0.14);
      drawCornice(tools, F, 16.86, 22.53, 10.75, 11.75, C.stone, 4);
    },
  };

  // Leave interior blocked walls, low 1-storey courtyard annexes (< 4.5 m), elevated rooftop walls, and West party wall (#630) plain
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w) || w.yb > 0.8 || w.yt < 4.5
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
    fronts: [fNorth, fEastVijzel, fSouthKerk],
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
