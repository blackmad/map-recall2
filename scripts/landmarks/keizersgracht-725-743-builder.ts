import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Front, type P2, type Zone} from './hand-block-kit';
import {C, DOOR, SASH, cornice, finishEnsemble, neckGable, norm2, prepareEnsembleShell, stoop, type EnsembleSource} from './canal-ensemble-kit';
import source from './keizersgracht-725-743-footprints.json';

/**
 * Keizersgracht 725-743 canal row (10 contiguous monument panden, RM 2429 & GM 2428-2437
 * anchored at BAG 0363100012178164).
 */
const R1: [number, number] = [4.45, 6.95];
const R2: [number, number] = [7.65, 9.85];
const R3: [number, number] = [10.55, 12.35];
const RG: [number, number] = [1.20, 3.85];

export function buildKeizersgracht725743(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as EnsembleSource;
  const src = prepareEnsembleShell(raw0);
  // Restore p6's 0.55 m courtyard step wall dropped by dropDoubledWalls so the rear loop stays watertight
  src.surfaces = [...src.surfaces, raw0.surfaces[179] as never];
  src.surfacePand = [...src.surfacePand, raw0.surfacePand[179]];

  const fKeiz: Front = {
    tag: 'w02-163',
    a: [-48.98, 23.35],
    b: [10.49, 5.54],
    n: norm2(0.2870, 0.9579),
    ownEdge: true,
    segs: [
      // #725 (p9, s 0..4.98): brown brick 3-bay neck gable
      {
        s: [0, 4.98],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 0.95, w: 0.88, y: [0.35, 3.15], o: DOOR(C.dark)},
          {s: 2.50, w: 0.90, y: RG, o: SASH(2)},
          {s: 4.05, w: 0.90, y: RG, o: SASH(2)},
          ...[0.95, 2.50, 4.05].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
          {s: 2.50, w: 0.85, y: [13.0, 14.4], o: SASH(2)},
        ],
      },
      // #727 (p8, s 5.29..9.98): charcoal brick 3-bay neck gable
      {
        s: [4.98, 9.98],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 6.10, w: 0.90, y: [0.35, 3.15], o: DOOR(C.dark)},
          {s: 7.65, w: 0.90, y: RG, o: SASH(2)},
          {s: 9.15, w: 0.90, y: RG, o: SASH(2)},
          ...[6.10, 7.65, 9.15].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
          {s: 7.65, w: 0.85, y: [13.0, 14.4], o: SASH(2)},
        ],
      },
      // #729 (p7, s 9.98..15.14): warm brown brick 3-bay cornice house
      {
        s: [9.98, 15.14],
        bands: [[2.65, C.plinth], [99, C.brick]],
        wins: [
          {s: 11.15, w: 0.95, y: [0.35, 2.55], o: DOOR(C.dark)},
          {s: 12.60, w: 0.95, y: [0.35, 2.35], o: SASH(2)},
          {s: 14.05, w: 0.95, y: [0.35, 2.35], o: SASH(2)},
          ...[11.15, 12.60, 14.05].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      // #731 (p6, s 15.14..20.38): dark charcoal brick 3-bay cornice house
      {
        s: [15.14, 20.38],
        bands: [[2.65, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 16.25, w: 0.95, y: [0.35, 2.55], o: DOOR(C.dark)},
          {s: 17.75, w: 0.95, y: [0.35, 2.35], o: SASH(2)},
          {s: 19.25, w: 0.95, y: [0.35, 2.35], o: SASH(2)},
          ...[16.25, 17.75, 19.25].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      // #733 (p5, s 20.38..25.55): warm brown brick 3-bay cornice house
      {
        s: [20.38, 25.55],
        bands: [[2.65, C.plinth], [99, C.brick]],
        wins: [
          {s: 21.50, w: 0.95, y: [0.35, 2.55], o: DOOR(C.dark)},
          {s: 23.00, w: 0.95, y: [0.35, 2.35], o: SASH(2)},
          {s: 24.45, w: 0.95, y: [0.35, 2.35], o: SASH(2)},
          ...[21.50, 23.00, 24.45].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      // #735 (p4, s 25.55..32.27): brown brick 3-bay house over tall grey stone base
      {
        s: [25.55, 32.27],
        bands: [[3.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 26.85, w: 1.05, y: [0.35, 3.05], o: DOOR(C.dark)},
          {s: 28.90, w: 1.15, y: [0.55, 2.95], o: SASH(2)},
          {s: 30.95, w: 1.15, y: [0.55, 2.95], o: SASH(2)},
          ...[26.85, 28.90, 30.95].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.08, y, o: SASH(2)}))),
        ],
      },
      // #737 (p3, s 32.27..37.23): dark brown brick 3-bay neck gable
      {
        s: [32.27, 37.23],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 33.25, w: 0.90, y: [0.35, 3.15], o: DOOR(C.dark)},
          {s: 34.75, w: 0.90, y: RG, o: SASH(2)},
          {s: 36.25, w: 0.90, y: RG, o: SASH(2)},
          ...[33.25, 34.75, 36.25].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
          {s: 34.75, w: 0.85, y: [13.0, 14.4], o: SASH(2)},
        ],
      },
      // #739 (p2, s 37.23..42.19): dark charcoal brick 3-bay neck gable
      {
        s: [37.23, 42.19],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 38.20, w: 0.90, y: [0.35, 3.15], o: DOOR(C.dark)},
          {s: 39.70, w: 0.90, y: RG, o: SASH(2)},
          {s: 41.20, w: 0.90, y: RG, o: SASH(2)},
          ...[38.20, 39.70, 41.20].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
          {s: 39.70, w: 0.85, y: [13.0, 14.4], o: SASH(2)},
        ],
      },
      // #741 (p1, s 42.19..47.15): warm brown brick 3-bay neck gable
      {
        s: [42.19, 47.15],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 43.15, w: 0.90, y: [0.35, 3.15], o: DOOR(C.dark)},
          {s: 44.65, w: 0.90, y: RG, o: SASH(2)},
          {s: 46.15, w: 0.90, y: RG, o: SASH(2)},
          ...[43.15, 44.65, 46.15].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
          {s: 44.65, w: 0.85, y: [13.0, 14.4], o: SASH(2)},
        ],
      },
      // #743 (p0, s 47.15..62.08): red-brown brick 5-bay patrician mansion with double stoop & balustrade
      {
        s: [47.15, 62.08],
        bands: [[1.30, C.plinth], [99, C.red]],
        wins: [
          {s: 52.05, w: 1.30, y: [1.45, 4.15], o: DOOR(C.dark)},
          ...[48.85, 55.25, 58.15, 60.65].map(s => ({s, w: 1.20, y: [1.45, 4.10] as [number, number], o: SASH(2)})),
          ...[48.85, 52.05, 55.25, 58.15, 60.65].flatMap(s => [R1, R2, [10.45, 11.75] as [number, number]].map(y => ({s, w: 1.15, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      neckGable(tools, F, 2.50, 13.5, 16.5, 2.2, C.charcoal);
      neckGable(tools, F, 7.65, 13.5, 16.5, 2.2, C.charcoal);
      cornice(tools, F, 9.98, 32.27, 13.60, 0.70, 0.30);
      neckGable(tools, F, 34.75, 13.5, 16.5, 2.2, C.charcoal);
      neckGable(tools, F, 39.70, 13.5, 16.5, 2.2, C.charcoal);
      neckGable(tools, F, 44.65, 13.5, 16.5, 2.2, C.charcoal);
      // #743 double stone stoop, carved doorway pediment, deep modillion cornice & white roof balustrade
      stoop(tools, F, 52.05, 3.30, 1.40, 1.50);
      slab(tools, F.f, 52.05, 4.20, 1.85, 0.45, 0.32, C.stone, -0.18);
      cornice(tools, F, 47.15, 62.08, 12.40, 0.90, 0.38);
      cornice(tools, F, 47.15, 62.08, 13.30, 0.95, 0.16);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 4.5 || w.yb > 0.8 || w.yt - w.yb < 3.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 0.95, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  finishEnsemble(b, src, [fKeiz], isPlain, zoneForWall);
}
