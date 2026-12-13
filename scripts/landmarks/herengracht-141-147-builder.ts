import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {gableWall, rollaagBand, type V2} from './shell-gable-fit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {stoop} from './canal-front-kit';
import {cells, cornice, faceWindow, front, gableEndsOn, line, nearestRing, onFront, pair, stripesBetween, windowKinds, type Line} from './canal-monument-row-kit';
import source from './herengracht-141-147-footprints.json';

/**
 * Herengracht 141 and 147 (monument ensemble 25, pass 2, lane mon-herengracht-pass2-20261212): two BAG panden on the canal
 * north of Herengracht 155. Fronts from the far quay, TMX7316010203-001975_pano_0000_000417 and _000418 (22 January 2021,
 * 21 m, leaf-off); heights the crop labels less the pavement (0.1 and 0.3 m), each house's own s from its party walls:
 *  - 141 ("Gebouw de Koophandel", 1906, not on the register): red brick banded with white stone, the pointed gable over the
 *    left three-light bays, the cornice and mansard with two dormers over the right bays, the stone ground floor, the
 *    entrance under its balcony;
 *  - 147 (rm 1559: "pand met gevel (laat XVIII) onder rechte lijst (XIXa) met empire-deur"): three bays on five floors, the
 *    tall ground-floor windows, the arched Empire door, the white frieze and cornice with the hoist beam in its middle
 *    (drawHoistBeam, new in this lane).
 * Bergstraat 5 (rm 396) and 11 (rm 397), also in this pass's brief, are not drawn: no panorama stands within 30 m of either
 * front (Bergstraat is not driven) and the corner captures from 44 m at 49 degrees show only the neighbouring walls, so there
 * is no photo to lay them out from (open data only).
 * Roofs: houseShells from the 3DBAG heights: 141 a flat-topped mansard with the pointed gable and its short saddle drawn on
 * the front (the 3DBAG roof of 141 is a tangle of slivers), 147 a saddle behind its cornice.
 * Not drawn: the gilt lettering "GEBOUW DE KOOPHANDEL" over 141's entrance, the carving and ironwork of its balcony (a plain
 * slab and posts).
 */
const C = {
  h141: 'brick',
  h147: 'bronze',
  white: 'stone',
  base: 'gold',
  hard: 'concrete',
  frame: 'frame',
  dark: 'dark',
  slate: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};
const {SASH, DOOR} = windowKinds(C.frame, C.dark);
const FD = {frame: C.frame, dark: C.dark};

export function buildHerengracht141147(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[1]] : p)))}));
  const rings = raw0.nativeRings;
  // BAG panden: 0 141, 1 147; each front from its north end
  const L141 = line([-5.939, -11.185], [-13.903, 2.994]);
  const L147 = line([-13.903, 2.994], [-16.919, 8.148]);
  const shells = houseShells(feet, raw0.surfacePand, rings, {a: L147.A, n: L147.N}, {
    0: {street: {a: L141.A, n: L141.N}, depth: 16, eaves: 18.2, ridge: 22.0, run: 3.0, rear: 14.0},
    1: {depth: 12, eaves: 17.4, ridge: 18.0, run: 2.0, rear: 12.0, jog: {a: L147.A, n: L147.N}},
  });
  const partyWall = isParty(shells.party);
  const src: Src = {...raw0, surfacePand: shells.pands, surfaces: shells.surfaces};

  // ---- 141: banded red brick, the gable and the mansard ----------------------------------------------------------------------
  const rows141: [number, number][] = [pair(3.35, 6.4), pair(7.5, 9.8), pair(10.8, 13.15), pair(14.2, 16.55)];
  const w141: Win[] = [
    {s: 1.95, w: 1.9, y: [0.3, 2.2], o: SASH(3, 1)},
    {s: 4.6, w: 1.85, y: [0.3, 2.2], o: SASH(3, 1)},
    {s: 9.1, w: 1.8, y: [0.2, 2.45], o: DOOR()},
    {s: 13.5, w: 2.25, y: [0.3, 2.2], o: SASH(2, 1)},
    ...cells([3.4], 3.5, rows141, SASH(3, 2)),
    ...cells([8.0, 10.15], 1.0, rows141, SASH(1, 2)),
    ...cells([13.5], 2.25, rows141, SASH(2, 2)),
  ];
  const f141 = front('w01-300', L141, [[2.6, C.base], [99, C.h141]], w141, (t, F) => {
    stripesBetween(t, F, [[2.6, 2.75], [6.55, 6.7], [7.3, 7.45], [8.6, 8.75], [9.9, 10.05], [10.6, 10.75], [12.0, 12.15], [13.25, 13.4],
      [14.0, 14.15], [15.3, 15.45], [16.65, 16.8], [17.35, 17.5]], w141, C.white);
    // the entrance: stone surround, the balcony over it on its posts
    for (const s of [7.0, 11.2]) slab(t, F.f, s, 0, 0.45, 3.0, 0.45, C.base, 0);
    slab(t, F.f, 9.1, 3.0, 4.9, 0.35, 0.75, C.base, 0);
    longBand(t, F, 6.75, 11.45, 4.15, 4.22, 0.7, C.dark);
    for (const s of [6.85, 8.0, 10.2, 11.35]) slab(t, F.f, s, 3.35, 0.06, 0.85, 0.06, C.dark, 0.66);
    // the pointed gable over the left bays: its roof behind, the brick face with a white coping course, its lights
    const gable: V2[] = [[6.5, 18.2], [0, 18.2], [3.25, 22.6]];
    poly(t, F.f, 0, 0, [[6.75, 18.2], [-0.25, 18.2], [3.25, 22.75]], 3.0, C.slate, -3.3);
    gableWall(t, F.f, gable, 0.35, C.h141, 0.05, [[2.2, 0.5, 18.6, 1.3], [3.25, 0.95, 18.6, 1.45], [4.3, 0.5, 18.6, 1.3], [3.25, 0.4, 20.5, 0.8]]
      .map(([s, w, y0, h]) => ({s, w, y: [y0, y0 + h] as [number, number], back: C.dark, depth: 0.15})));
    rollaagBand(t, F.f, gable, {width: 0.18, colour: C.white});
    longBand(t, F, 0, 6.5, 18.2, 18.35, 0.12, C.white);
    // the right bays' cornice and the dormers on the mansard
    cornice(t, F, 17.85, 18.05, 0.25, 0.45, C.white, 6.5, F.len);
    for (const s of [9.1, 13.5]) {
      slab(t, F.f, s, 18.3, 1.6, 1.25, 1.1, C.white, -1.0);
      poly(t, F.f, s, 19.55, [[-0.9, 0], [0.9, 0], [0, 0.65]], 1.2, C.slate, -1.05);
      faceWindow(t, F, s, 18.45, 1.0, 0.9, 0.12, FD);
    }
  });

  // ---- 147: the cornice house with its hoist beam -----------------------------------------------------------------------------
  const b147 = [1.17, 3.0, 4.74];
  // the hardstone plinth (1.2 m) holds the souterrain: a cellar door under the left bay, barred windows under the middle bay and under the landing;
  // the stoop's landing before the Empire door with its flight descending north along the front, black iron rails
  // (recording_2025-06-16_03-46-32_00779, June 2025)
  const f147 = front('w01-300', L147, [[1.2, C.hard], [99, C.h147]], [
    {s: 1.17, w: 0.8, y: [0.05, 1.1], o: DOOR()},
    {s: 3.0, w: 0.9, y: [0.3, 1.0], o: SASH(3, 1)},
    {s: 4.74, w: 0.7, y: [0.25, 0.85], o: SASH(2, 1)},
    ...cells(b147.slice(0, 2), 1.3, [pair(1.3, 5.0)], SASH(2, 4)),
    {s: 4.74, w: 1.1, y: [1.3, 3.4], o: DOOR(), head: {spring: 3.0, segmental: true}},
    {s: 4.74, w: 1.1, y: [3.55, 4.75], o: SASH(2, 1)},
    ...cells(b147, 1.3, [pair(6.0, 8.15), pair(8.9, 10.6), pair(11.3, 13.1), pair(13.8, 14.95)], SASH(2, 3)),
  ], (t, F) => {
    cornice(t, F, 15.5, 17.2, 0.25, 0.45, C.white);
    drawHoistBeam(t, F, 3.0, 15.95, {c: C.dark, reach: 0.7, out: 0.04, hood: {pitch: 35, half: 0.25}});
    for (const s of [4.08, 5.4]) slab(t, F.f, s, 1.2, 0.25, 3.75, 0.12, C.white, 0);
    slab(t, F.f, 4.74, 4.85, 1.6, 0.3, 0.18, C.white, 0);
    stoop(t, F.f, {t0: 3.95, t1: Math.min(L147.L - 0.05, 5.55), top: 1.25, depth: 1.1, flights: [{t: 3.95, dir: -1, n: 4}], stone: C.hard, rail: C.slate});
  });

  const pandCol: Col[] = [C.h141, C.h147];
  const fronts = [f141, f147];
  const lines: Line[] = [L141, L147];
  const exposed = onFront(lines);
  for (const F of fronts) for (const seg of F.segs) seg.wins = seg.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.h141,
    roof: C.slate,
    ledge: C.white,
    setbackAbove: 99,
    setbackColour: C.h141,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => pandCol[nearestRing(rings, w.cx, w.cz)],
    shellWallFor: gableEndsOn(lines, C.slate),
    plain: w => partyWall(w) || !exposed(w) || w.len < 1.2,
  });
}
