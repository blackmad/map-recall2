import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Front, type P2, type Zone} from './hand-block-kit';
import {C, DOOR, SHOP, SASH, awning, cornice, finishEnsemble, julietRail, neckGable, norm2, prepareEnsembleShell, type EnsembleSource} from './canal-ensemble-kit';
import source from './utrechtsestraat-39-57-footprints.json';

/**
 * Utrechtsestraat 39-57 east-side shopping street ensemble (9 contiguous panden, including
 * GM 201057 at #45, GM 201039 at #51, GM 5821 at #53, anchored at BAG 0363100012178880).
 */
const R1: [number, number] = [4.25, 6.55];
const R2: [number, number] = [7.25, 9.35];
const R3: [number, number] = [10.05, 11.75];

export function buildUtrechtsestraat3957(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as EnsembleSource);

  const fUtr: Front = {
    tag: 'w02-257',
    a: [-4.49, -1.08],
    b: [5.82, 43.25],
    n: norm2(-0.9740, 0.2265),
    ownEdge: true,
    segs: [
      // #39 (p0, s 0..3.41): carved walnut timber shopfront under brown-brick upper
      {
        s: [0, 3.41],
        bands: [[3.65, C.walnut], [99, C.brick]],
        wins: [
          {s: 1.70, w: 2.35, y: [0.35, 3.15], o: SHOP(2)},
          ...[0.95, 2.45].flatMap(s => [R1, R2].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      // #41-43 (p1, s 3.41..14.06): wide 4-bay arched white shopfront under brown-brick upper
      {
        s: [3.41, 14.06],
        bands: [[3.65, C.stone], [99, C.brick]],
        wins: [
          {s: 5.50, w: 2.65, y: [0.35, 3.15], o: SHOP(3)},
          {s: 8.75, w: 1.85, y: [0.25, 3.15], o: DOOR(C.dark)},
          {s: 11.95, w: 2.65, y: [0.35, 3.15], o: SHOP(3)},
          ...[4.75, 7.35, 9.95, 12.65].flatMap(s => [R1, R2].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      // #45 (p2, s 14.05..20.04, GM 201057): tall 1897 red-brick 3-bay with white stone bands & Juliet balconies
      {
        s: [14.06, 20.04],
        bands: [[3.65, C.stone], [99, C.red]],
        wins: [
          {s: 17.05, w: 4.10, y: [0.35, 3.15], o: SHOP(3)},
          ...[15.10, 17.05, 19.00].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      // #47 (p3, s 20.04..23.87): cream/white-plastered 2-bay facade with arched windows
      {
        s: [20.04, 23.87],
        bands: [[99, C.stone]],
        wins: [
          {s: 21.95, w: 2.65, y: [0.35, 3.05], o: SHOP(2)},
          ...[21.05, 22.85].flatMap(s => [R1, R2].map(y => ({s, w: 0.92, y, o: SASH(2)}))),
        ],
      },
      // #49 (p4, s 23.87..27.45): brown-brick 2-bay with red cafe awning (Quartier Latin)
      {
        s: [23.87, 27.45],
        bands: [[3.55, C.charcoal], [99, C.brick]],
        wins: [
          {s: 25.50, w: 2.25, y: [0.35, 2.95], o: SHOP(2)},
          ...[24.75, 26.25].flatMap(s => [R1, R2].map(y => ({s, w: 0.88, y, o: SASH(2)}))),
        ],
      },
      // #51 (p5, s 27.45..32.90, GM 201039): brown-brick 3-bay gable house with walnut shopfront & curved balcony
      {
        s: [27.45, 32.90],
        bands: [[3.65, C.walnut], [99, C.brick]],
        wins: [
          {s: 30.10, w: 3.55, y: [0.35, 3.15], o: SHOP(3)},
          ...[28.45, 30.10, 31.75].flatMap(s => [R1, R2].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
          {s: 30.10, w: 0.90, y: [10.4, 12.1], o: SASH(2)},
        ],
      },
      // #53 (p6, s 32.90..36.95, GM 5821): low 2-storey dark charcoal brick house with bell gable
      {
        s: [32.90, 36.95],
        bands: [[3.45, C.stone], [99, C.charcoal]],
        wins: [
          {s: 34.95, w: 2.75, y: [0.35, 2.95], o: SHOP(2)},
          {s: 34.05, w: 0.90, y: [4.05, 6.25], o: SASH(2)},
          {s: 35.85, w: 0.90, y: [4.05, 6.25], o: SASH(2)},
          {s: 34.95, w: 0.95, y: [7.15, 8.75], o: SASH(2)},
        ],
      },
      // #55 (p7, s 36.95..40.47): dark brick 2-bay with red cafe awning (Liffa)
      {
        s: [36.95, 40.47],
        bands: [[3.55, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 38.70, w: 2.45, y: [0.35, 2.95], o: SHOP(2)},
          ...[37.90, 39.50].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      // #57 (p8, s 40.47..45.51): tall black-brick 2-bay with wrought-iron Juliet balconies over white shopfront
      {
        s: [40.47, 45.51],
        bands: [[3.65, C.stone], [99, C.charcoal]],
        wins: [
          {s: 42.95, w: 3.35, y: [0.35, 3.15], o: SHOP(3)},
          ...[41.80, 44.10].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      cornice(tools, F, 0, 3.41, 10.60, 0.50, 0.26);
      cornice(tools, F, 3.41, 14.06, 11.20, 0.70, 0.32);
      // #45 white stone lintel bands, 3 tiers of wrought-iron Juliet railings & stepped 1897 parapet gable
      for (const y of [6.65, 9.45, 11.90]) cornice(tools, F, 14.05, 20.04, y, 0.25, 0.20);
      for (const s of [15.10, 17.05, 19.00]) for (const y of [4.25, 7.25, 10.05]) julietRail(tools, F, s, y, 1.15, 0.22);
      cornice(tools, F, 14.05, 20.04, 13.60, 0.65, 0.30);
      slab(tools, F.f, 17.05, 14.25, 3.60, 1.45, 0.48, C.stone, -0.25);
      // #47 cornice & #49 red awning + cornice
      cornice(tools, F, 20.04, 23.87, 10.60, 0.55, 0.28);
      awning(tools, F, 23.95, 27.00, 3.15, C.red);
      cornice(tools, F, 23.87, 27.08, 10.80, 0.55, 0.28);
      // #51 protruding semi-circular wrought-iron balcony at 2nd floor + gable
      slab(tools, F.f, 30.10, 7.15, 1.75, 0.22, 0.90, C.stone, -0.25);
      julietRail(tools, F, 30.10, 7.45, 1.65, 0.65);
      neckGable(tools, F, 30.10, 11.8, 15.6, 2.6, C.charcoal);
      // #53 low scrolled bell gable
      neckGable(tools, F, 34.95, 7.8, 10.8, 2.4, C.stone);
      // #55 red awning + cornice & #57 Juliet balconies + cornice
      awning(tools, F, 37.05, 40.35, 3.15, C.red);
      cornice(tools, F, 36.95, 40.47, 12.60, 0.55, 0.28);
      for (const s of [41.80, 44.10]) for (const y of [4.25, 7.25]) julietRail(tools, F, s, y, 1.15, 0.22);
      cornice(tools, F, 40.47, 45.51, 13.00, 0.65, 0.30);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 5.5 || w.yb > 0.8 || w.yt - w.yb < 3.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 0.95, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  finishEnsemble(b, src, [fUtr], isPlain, zoneForWall);
}
