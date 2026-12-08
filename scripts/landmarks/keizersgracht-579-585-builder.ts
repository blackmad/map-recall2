import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './keizersgracht-579-585-footprints.json';
import {C, DOOR, drawCornice, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Keizersgracht 579-585 (2 panden: #579 1919 Amsterdam-School curved brick office GM 2386 + #583-585 1700 mansion).
 *
 * Read from Gemeente Amsterdam panoramas (w01-193 2024, spot/k579_c, spot/k583):
 *  - #579 (pand 0, W curved red-brick facade from x=-17.13 to x=11.99, broken into chords deg=193):
 *      * Warm red-brown brick (C.red) over buff sandstone plinth (C.stone, 0..1.1m) + monumental
 *        stone-surrounded ground windows with decorative wrought-iron grilles; left doorway with stone
 *        pediment hood; 1st-floor tall windows with curved sandstone sills & multi-pane upper transoms;
 *        continuous attic ribbon frieze windows under dark eaves & triple stepped gable dormers.
 *  - #583-585 (pand 1, E flat 17.48m facade s=0..17.48, yt=15.93):
 *      * 6-bay dark charcoal/brown brick (C.charcoal) over dark stone plinth, twin ground entrance doors
 *        on the W end (#583 double black door & glazed surround + #585 frame door), wrought-iron Juliet
 *        balcony guards on bel-etage, 1st & 2nd floor sashes, heavy white console cornice (y=15.0..15.9).
 */
export function buildKeizersgracht579585(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Pand 0 curved red-brick chords (w=-17.13..11.99)
  const f579W: Front = {
    tag: 'w01-193',
    a: [-17.13, 7.95],
    b: [-8.56, 9.95],
    n: norm2(-0.2275, 0.9738),
    ownEdge: true,
    segs: [
      {
        s: [0, 3.80],
        bands: [[99, C.red]],
        wins: [
          {s: 2.35, w: 1.55, y: [0.35, 3.85], o: DOOR(C.dark)},
          {s: 2.35, w: 1.85, y: [4.80, 9.35], o: SASH(3)},
          {s: 2.35, w: 1.85, y: [10.15, 12.15], o: SASH(4)},
        ],
      },
      {
        s: [3.80, 8.80],
        bands: [[1.10, C.stone], [99, C.red]],
        wins: [
          {s: 5.55, w: 1.75, y: [1.30, 3.85], o: SASH(2)},
          {s: 5.55, w: 1.85, y: [4.80, 9.35], o: SASH(3)},
          {s: 5.55, w: 1.85, y: [10.15, 12.15], o: SASH(4)},
        ],
      },
    ],
    extra: (tools, F) => {
      slab(tools, F.f, 2.35, 3.95, 2.15, 0.35, 0.24, C.stone);
      slab(tools, F.f, 5.55, 1.25, 2.10, 2.70, 0.14, C.dark);
      slab(tools, F.f, 4.40, 9.45, 8.40, 0.22, 0.18, C.stone);
      drawCornice(tools, F, 0, 8.80, 12.40, 13.05, C.stone, 0);
    },
  };

  const f579Mid: Front = {
    tag: 'w01-193',
    a: [-8.56, 9.95],
    b: [4.66, 12.95],
    n: norm2(-0.2200, 0.9755),
    ownEdge: true,
    segs: [
      {
        s: [0, 6.07],
        bands: [[1.10, C.stone], [99, C.red]],
        wins: [
          ...[1.55, 4.45].map(s => ({s, w: 1.75, y: [1.25, 3.90] as [number, number], o: SASH(2)})),
          ...[1.55, 4.45].map(s => ({s, w: 2.00, y: [4.80, 9.35] as [number, number], o: SASH(3)})),
          {s: 3.00, w: 4.50, y: [10.15, 12.25], o: SASH(6)},
        ],
      },
      {
        s: [6.25, 13.56],
        bands: [[1.10, C.stone], [99, C.red]],
        wins: [
          ...[7.75, 10.65].map(s => ({s, w: 1.75, y: [1.25, 3.90] as [number, number], o: SASH(2)})),
          ...[7.75, 10.65].map(s => ({s, w: 2.00, y: [4.80, 9.35] as [number, number], o: SASH(3)})),
          {s: 9.20, w: 4.50, y: [10.15, 12.25], o: SASH(6)},
        ],
      },
    ],
    extra: (tools, F) => {
      for (const gs of [1.55, 4.45, 7.75, 10.65]) {
        slab(tools, F.f, gs, 1.08, 2.10, 0.16, 0.18, C.stone);
        slab(tools, F.f, gs, 3.92, 2.10, 0.22, 0.18, C.stone);
      }
      slab(tools, F.f, 6.78, 9.45, 13.10, 0.22, 0.18, C.stone);
      drawCornice(tools, F, 0, 13.56, 12.50, 13.05, C.stone, 0);
    },
  };

  const f579E: Front = {
    tag: 'w01-193',
    a: [4.90, 13.01],
    b: [11.99, 14.59],
    n: norm2(-0.2172, 0.9761),
    ownEdge: true,
    segs: [
      {
        s: [0, 7.26],
        bands: [[1.10, C.stone], [99, C.red]],
        wins: [
          {s: 2.25, w: 1.65, y: [1.25, 3.90], o: SASH(2)},
          {s: 5.55, w: 1.65, y: [1.25, 3.90], o: SASH(2)},
          {s: 2.25, w: 1.95, y: [4.80, 9.35], o: SASH(3)},
          {s: 5.55, w: 1.95, y: [4.80, 9.35], o: SASH(3)},
          {s: 2.25, w: 1.95, y: [10.15, 12.25], o: SASH(4)},
          {s: 5.55, w: 1.85, y: [10.15, 12.25], o: SASH(4)},
        ],
      },
    ],
    extra: (tools, F) => {
      for (const gs of [2.25, 5.55]) {
        slab(tools, F.f, gs, 1.08, 2.05, 0.16, 0.16, C.stone);
        slab(tools, F.f, gs, 3.92, 2.05, 0.22, 0.16, C.stone);
      }
      drawCornice(tools, F, 0, 7.26, 13.45, 14.05, C.stone, 0);
    },
  };

  // Pand 1 (#583-585, 17.48m flat front)
  const f583: Front = {
    tag: 'w01-193',
    a: [12.24, 14.64],
    b: [29.29, 18.50],
    n: norm2(-0.2209, 0.9753),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.10],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 1.45, w: 1.95, y: [0.20, 3.10], o: DOOR(C.dark)},
          {s: 3.95, w: 1.25, y: [0.35, 3.00], o: DOOR(C.dark)},
          ...[1.45, 3.95].map(s => ({s, w: 1.45, y: [3.85, 7.20] as [number, number], o: SASH(2)})),
          ...[1.45, 3.95].map(s => ({s, w: 1.40, y: [8.35, 11.05] as [number, number], o: SASH(2)})),
          ...[1.45, 3.95].map(s => ({s, w: 1.35, y: [12.10, 14.05] as [number, number], o: SASH(2)})),
        ],
      },
      {
        s: [5.10, 17.48],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: [
          ...[6.55, 9.30, 12.05, 14.95].map(s => ({s, w: 1.35, y: [1.30, 3.10] as [number, number], o: SASH(2)})),
          ...[6.55, 9.30, 12.05, 14.95].map(s => ({s, w: 1.45, y: [3.85, 7.20] as [number, number], o: SASH(2)})),
          ...[6.55, 9.30, 12.05, 14.95].map(s => ({s, w: 1.40, y: [8.35, 11.05] as [number, number], o: SASH(2)})),
          ...[6.55, 9.30, 12.05, 14.95].map(s => ({s, w: 1.35, y: [12.10, 14.05] as [number, number], o: SASH(2)})),
        ],
      },
    ],
    extra: (tools, F) => {
      drawStoop(tools, F, 3.95, 1.90, 0.65, 1.15, true);
      for (const s of [1.45, 3.95, 6.55, 9.30, 12.05, 14.95]) {
        slab(tools, F.f, s, 3.85, 1.50, 0.65, 0.14, C.dark);
      }
      drawCornice(tools, F, 0, 17.48, 15.05, 15.90, C.stone, 12);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || w.yb > 0.5 || w.len < 2.8 || w.yt < 7.5;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const isEast = w.cx > 12.1;
    const rows: Zone['rows'] = [
      {y: [1.5, 4.0], pitch: 2.8, w: 1.10, o: {...SASH(2), depth: 0.16}},
      {y: [5.2, 8.2], pitch: 2.8, w: 1.10, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 11.4) rows.push({y: [9.4, 11.6], pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, isEast ? C.charcoal : C.red]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [f579W, f579Mid, f579E, f583],
    wall: C.red,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.red,
    wallFor: w => (w.cx > 12.1 ? C.charcoal : C.red),
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
