import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Front, type P2, type Zone} from './hand-block-kit';
import {C, DOOR, SHOP, SASH, cornice, finishEnsemble, neckGable, norm2, prepareEnsembleShell, stoop, type EnsembleSource} from './canal-ensemble-kit';
import source from './herengracht-560-572-footprints.json';

/**
 * Herengracht 560-572 & Utrechtsestraat 19 corner ensemble (8 contiguous panden, 7 monuments
 * anchored at BAG 0363100012171094).
 */
const R1: [number, number] = [4.55, 7.15];
const R2: [number, number] = [7.85, 10.15];
const R3: [number, number] = [10.85, 12.65];
const RG: [number, number] = [1.25, 3.85];

export function buildHerengracht560572(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as EnsembleSource);

  // East chord: #572 (s 0..7.37), #570 (7.37..14.27), #568 (14.73..21.51), #566 (22.08..36.96)
  const fHerenEast: Front = {
    tag: 'w01-343',
    a: [56.38, -20.61],
    b: [20.95, -10.09],
    n: norm2(-0.2847, -0.9586),
    ownEdge: true,
    segs: [
      // #572 (p7): charcoal brick, 3-bay, neck gable
      {
        s: [0, 7.37],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 1.25, w: 0.90, y: RG, o: SASH(2)},
          {s: 3.68, w: 0.90, y: RG, o: SASH(2)},
          {s: 6.10, w: 0.95, y: [1.15, 3.85], o: DOOR(C.dark)},
          ...[1.25, 3.68, 6.10].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
          {s: 3.68, w: 0.85, y: [13.5, 15.1], o: SASH(2)},
        ],
      },
      // #570 (p6): brown brick, 3-bay, neck gable
      {
        s: [7.37, 14.50],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 8.60, w: 0.95, y: [1.15, 3.85], o: DOOR(C.dark)},
          {s: 10.85, w: 0.90, y: RG, o: SASH(2)},
          {s: 13.10, w: 0.90, y: RG, o: SASH(2)},
          ...[8.60, 10.85, 13.10].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.88, y, o: SASH(2)}))),
          {s: 10.85, w: 0.85, y: [13.5, 15.1], o: SASH(2)},
        ],
      },
      // #568 (p5, RM 1900): brown brick, 3-bay, neck gable
      {
        s: [14.50, 21.80],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 15.80, w: 0.90, y: RG, o: SASH(2)},
          {s: 18.10, w: 0.90, y: RG, o: SASH(2)},
          {s: 20.35, w: 0.95, y: [1.15, 3.85], o: DOOR(C.dark)},
          ...[15.80, 18.10, 20.35].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.88, y, o: SASH(2)}))),
          {s: 18.10, w: 0.85, y: [13.5, 15.1], o: SASH(2)},
        ],
      },
      // #566 (p4): grand 5-bay brown-brick patrician house with double stoop & 6-light dormer
      {
        s: [21.80, 36.96],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 29.50, w: 1.35, y: [1.35, 4.15], o: DOOR(C.dark)},
          ...[23.90, 26.70, 32.30, 35.10].map(s => ({s, w: 1.25, y: [1.35, 4.05] as [number, number], o: SASH(2)})),
          ...[23.90, 26.70, 29.50, 32.30, 35.10].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.20, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // #572, #570, #568 stone stoops, doorway surrounds & sandstone-scrolled neck gables
      stoop(tools, F, 6.10, 1.85, 1.15, 1.20);
      stoop(tools, F, 8.60, 1.85, 1.15, 1.20);
      stoop(tools, F, 20.35, 1.85, 1.15, 1.20);
      neckGable(tools, F, 3.68, 15.8, 19.4, 2.00, C.charcoal);
      neckGable(tools, F, 10.85, 16.0, 19.6, 2.25, C.charcoal);
      neckGable(tools, F, 18.10, 15.2, 18.4, 2.25, C.charcoal);
      // #566 symmetrical double stoop, white carved doorway surround, deep cornice & 6-light dormer
      stoop(tools, F, 29.50, 3.20, 1.35, 1.45);
      slab(tools, F.f, 29.50, 4.15, 1.65, 0.42, 0.30, C.stone, -0.18);
      cornice(tools, F, 22.08, 36.96, 13.30, 0.75, 0.34);
      slab(tools, F.f, 29.50, 14.05, 11.8, 1.75, 0.45, C.stone, -0.15);
    },
  };

  // West chord: #564 (s 0..5.87), #562 (5.87..11.46), #560 (12.54..19.65), #560/Utr19 corner (19.65..25.10)
  const fHerenWest: Front = {
    tag: 'w01-343-w',
    a: [21.06, -9.71],
    b: [-3.09, -2.89],
    n: norm2(-0.2717, -0.9624),
    ownEdge: true,
    segs: [
      // #564 (p3): sandstone-clad 3-bay house with red diamond loft shutters
      {
        s: [0, 5.87],
        bands: [[1.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 1.15, w: 0.95, y: [1.15, 3.85], o: DOOR(C.dark)},
          {s: 2.95, w: 0.95, y: RG, o: SASH(2)},
          {s: 4.75, w: 0.95, y: RG, o: SASH(2)},
          ...[1.15, 2.95, 4.75].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      // #562 (p2): brown brick 3-bay house
      {
        s: [5.87, 12.00],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 7.05, w: 0.95, y: [1.15, 3.85], o: DOOR(C.dark)},
          {s: 8.85, w: 0.90, y: RG, o: SASH(2)},
          {s: 10.65, w: 0.90, y: RG, o: SASH(2)},
          ...[7.05, 8.85, 10.65].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.88, y, o: SASH(2)}))),
          {s: 8.85, w: 0.85, y: [13.5, 15.1], o: SASH(2)},
        ],
      },
      // #560 (p1): charcoal brick 3-bay house
      {
        s: [12.00, 19.65],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 13.75, w: 0.95, y: RG, o: SASH(2)},
          {s: 16.10, w: 0.95, y: RG, o: SASH(2)},
          {s: 18.45, w: 0.95, y: [1.15, 3.85], o: DOOR(C.dark)},
          ...[13.75, 16.10, 18.45].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.92, y, o: SASH(2)}))),
        ],
      },
      // #560 / Utrechtsestraat 19 corner (p0): white two-storey bay shopfront + charcoal uppers
      {
        s: [19.65, 25.10],
        bands: [[7.55, C.stone], [99, C.charcoal]],
        wins: [
          {s: 21.15, w: 1.65, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 23.60, w: 2.15, y: [0.35, 3.55], o: SHOP(3)},
          {s: 23.60, w: 2.25, y: [4.35, 6.95], o: SHOP(3)},
          ...[20.85, 22.65, 24.30].flatMap(s => [[8.20, 10.40], [11.10, 12.90]].map(y => ({s, w: 0.92, y: y as [number, number], o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      stoop(tools, F, 1.15, 1.85, 1.15, 1.20);
      stoop(tools, F, 7.05, 1.85, 1.15, 1.20);
      stoop(tools, F, 18.45, 1.85, 1.15, 1.20);
      neckGable(tools, F, 2.95, 15.6, 20.6, 2.4, C.red);
      neckGable(tools, F, 8.85, 15.8, 19.4, 2.4, C.charcoal);
      neckGable(tools, F, 16.10, 14.8, 18.8, 2.4, C.stone);
      // Corner white bay & stained-glass red transom strip + crowning cornice
      cornice(tools, F, 19.65, 25.10, 3.55, 0.55, 0.24, C.red);
      cornice(tools, F, 19.65, 25.10, 7.00, 0.55, 0.38, C.stone);
      cornice(tools, F, 19.65, 25.10, 13.50, 0.65, 0.30);
    },
  };

  // Utrechtsestraat 19 west corner front (p0 only, len=7.25 m)
  const fWest: Front = {
    tag: 'w07-257',
    a: [-3.45, -1.31],
    b: [-1.69, 5.73],
    n: norm2(-0.9700, 0.2432),
    ownEdge: true,
    segs: [{
      s: [0, 7.25],
      bands: [[7.55, C.stone], [99, C.charcoal]],
      wins: [
        {s: 2.00, w: 2.75, y: [0.35, 3.45], o: SHOP(3)},
        {s: 5.35, w: 2.35, y: [0.35, 3.45], o: SHOP(2)},
        {s: 1.90, w: 2.35, y: [4.35, 6.95], o: SHOP(3)},
        {s: 5.20, w: 2.15, y: [4.35, 6.95], o: SHOP(2)},
        ...[1.35, 3.65, 5.95].flatMap(s => [[8.20, 10.40], [11.10, 12.90]].map(y => ({s, w: 1.05, y: y as [number, number], o: SASH(2)}))),
      ],
    }],
    extra: (tools, F) => {
      // Curved overhanging upper corner bay spandrels & coloured stained-glass transom frieze
      cornice(tools, F, 0.35, 6.95, 3.50, 0.55, 0.28, C.red);
      slab(tools, F.f, 1.55, 4.05, 2.65, 0.30, 0.55, C.stone, -0.25);
      slab(tools, F.f, 1.55, 7.00, 2.65, 0.55, 0.55, C.stone, -0.25);
      cornice(tools, F, 0.40, 6.90, 13.50, 0.65, 0.30);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 4.5 || w.yb > 0.8 || w.yt - w.yb < 3.0 || (w.n[0] > 0.85 && w.cx > 50)
    || Math.hypot(w.cx - 22.9, w.cz + 3.4) < 3.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  finishEnsemble(b, src, [fHerenEast, fHerenWest, fWest], isPlain, zoneForWall);
}
