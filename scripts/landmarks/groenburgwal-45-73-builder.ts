import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, roofSlope, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {bellGable, gableSeat, scrollNeckGable} from './canal-gables';
import {stoop} from './canal-front-kit';
import source from './groenburgwal-45-73-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Groenburgwal 45-57 canal row (Zuiderkerkbuurt; 7 contiguous panden anchored at municipal monument Groenburgwal 49,
 * BAG 0363100012169335). BAG addresses per pand: 0 = #49, 1 = #47, 2 = #51, 3 = #45, 4 = #53, 5 = #55, 6 = #57.
 *
 * Re-review 2026-12-09 (lane rereview-ens-a-20261209): the canal front laid out from the rectified Gemeente Amsterdam
 * panoramas (CC BY 4.0) b_20250108_1041_Track19_Sphere_00114 / _00118 / _00120 (January 2025, leaf-off; the July 2025 crops
 * are behind the canal trees), read on a metre grid. t runs along the front from the row's NE corner (#45); y from the
 * pavement. The first pass had the front 5.2 m off (its black neck gable stood on #49), drew the rear walls as a white
 * Staalstraat shopfront and a slate ribbon band (the side crops show Staalstraat buildings in front of the courtyard), and
 * kept 3DBAG's roof shards. Now, from the NE:
 *  - #45 and #47 (t 0..12.7): one red-brown front of six storeys under a white entablature with four attic lights, a
 *    crowning cornice at 18.9 and a pediment to 20.0; #45 has a door with a transom light, a round-arched double doorway
 *    and a column of loading doors (windows between white panels); #47 stands on a grey basement with tall 2x3 sashes in
 *    white frames and its door up a stoop;
 *  - #49 (12.7..18.6, the monument): brown brick, three coupled windows and two doors, five coupled windows on the first
 *    floor, three on the second (the middle one 3x3), a bell gable with the attic window and the hoist beam to 14.0;
 *  - #51 (18.6..22.8): near-black brick, a double door with a transom over the stoop, three windows on the first floor, a
 *    neck gable with white sandstone claws, the attic light and a segmental crown to 10.85;
 *  - #53 (22.8..27.3): red-brown, red double doors, two bays on three storeys, a cream cornice at 9.9..10.9 and a bell
 *    dormer on it to 13.1;
 *  - #55 (27.3..33.9): brown brick on a grey basement, three bays on four storeys, the door up a stoop in the third bay, a
 *    neck gable with white claw feet and a two-light attic window to 18.35;
 *  - #57 (33.9..39.5): brown brick, three bays on three storeys over two windows and two doors, a deep white cornice at
 *    12.1..13.2 and a pointed brick dormer with its window to 15.7.
 * BAG's footprints of #47 and #55 carry their stoops (1.1 and 0.9 m deep, 3DBAG roofs at 1.4-1.7 m): the rings are cut back
 * to the front line and the stoops drawn as low platforms. Roofs: each house redrawn whole from its BAG footprint
 * (`houseShells`): a saddle behind each cornice or gable, #49's and #55's rear wings flat. The row's end walls stand against
 * #43 and #59; the walls round the courtyard behind #51 and #53 take an inferred sash grid. Not drawn: the gevelsteen relief
 * on #49, the gable ornament carving, the lamp brackets.
 */
const C = {
  brick: 'brick',
  red: 'red',
  charcoal: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  redDoor: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 2): OpenOpts => ({depth: 0.17, edge: 0.08, bar: 0.05, frame: C.frame, cols, rows, ...slimSash(cols, rows)});
/** A door; `transom` is the transom bar's height above the door's foot. */
const DOOR = (back: Col = C.dark, transom?: number, cols = 1): OpenOpts =>
  ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: transom === undefined ? [] : [transom], back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => cols.map(s => ({s, w, y, o})));

/** A light on a gable or dormer solid: frame bars round a dark pane, `mull` mullions. */
function gableLight(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, out: number, mull = 0) {
  const e = 0.08;
  slab(b, F.f, s, y0 + e, w - 2 * e, y1 - y0 - 2 * e, 0.06, C.dark, out);
  for (const t of [s - w / 2 + e / 2, s + w / 2 - e / 2]) slab(b, F.f, t, y0, e, y1 - y0, 0.1, C.frame, out);
  for (const y of [y0, y1 - e]) slab(b, F.f, s, y, w - 2 * e, e, 0.1, C.frame, out);
  for (let k = 1; k <= mull; k++) slab(b, F.f, s - w / 2 + (w * k) / (mull + 1), y0 + e, 0.06, y1 - y0 - 2 * e, 0.1, C.frame, out);
}

/**
 * A ring with its stoop cut back to the street line: points more than `tol` m in front of the line dropped (BAG draws the
 * stoop into the footprint), points within `tol` of it snapped onto it, and the vertices left between two on-line
 * neighbours removed (one straight front wall, so a window is not split at a vertex).
 */
function cutStoops(ring: number[][], a: P2, n: P2, tol = 0.4): number[][] {
  const off = (p: number[]) => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
  const snapped = ring.filter(p => off(p) < tol).map(p => { const o = off(p); return Math.abs(o) < tol ? [p[0] - n[0] * o, p[1] - n[1] * o] : p; });
  const on = (p: number[]) => Math.abs(off(p)) < 1e-6;
  return snapped.filter((p, i) => !(on(p) && on(snapped[(i + snapped.length - 1) % snapped.length]) && on(snapped[(i + 1) % snapped.length])));
}

export function buildGroenburgwal4573(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const A: P2 = [5.8, -20.2];
  const N = norm2(-0.8651, -0.5016);
  const U = norm2(-0.5016, 0.8651);
  const street = {a: A, n: N};
  const rings = raw0.nativeRings.map((r, i) => (i === 1 || i === 5 ? cutStoops(r, A, N) : r));
  const seat = (s0: number, s1: number, y: number) => gableSeat([A[0] + U[0] * (s0 - 0.3), A[1] + U[1] * (s0 - 0.3)], [A[0] + U[0] * (s1 + 0.3), A[1] + U[1] * (s1 + 0.3)], y);
  // each house whole from its BAG footprint: a saddle behind its cornice, running back from its gable; #49's and #55's rear wings flat
  const roofs = houseShells(feet, raw0.surfacePand, rings, street, {
    3: {depth: 99, eaves: 18.9, ridge: 21.6},
    1: {depth: 99, eaves: 18.9, ridge: 21.6},
    0: {depth: 12, eaves: 11.3, ridge: 13.6, rear: 9.4, across: true, steps: [seat(12.7, 18.6, 10.0)]},
    2: {depth: 99, eaves: 7.9, ridge: 10.4, across: true, steps: [seat(18.6, 22.8, 7.05)]},
    4: {depth: 99, eaves: 11.25, ridge: 12.4, across: true, steps: [seat(22.8, 27.3, 11.2)]},
    5: {depth: 8.5, eaves: 14.4, ridge: 17.4, rear: 12.4, across: true, steps: [seat(27.3, 33.9, 14.1)]},
    6: {depth: 99, eaves: 13.2, ridge: 17.0},
  });
  const partyWall = isParty(roofs.party);
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: roofs.surfaces};

  // #45 rows (small 2x2 sashes), its loading-door column, #47's tall 2x3 sashes in white frames
  const rowsA: [number, number][] = [[5.2, 6.9], [8.2, 9.6], [11.1, 12.5], [14.05, 15.4]];
  const rowsB: [number, number][] = [[5.2, 6.9], [8.2, 9.85], [11.0, 12.8], [13.3, 15.9]];
  const rowsD: [number, number][] = [[5.15, 7.15], [8.05, 9.95], [10.9, 12.9], [13.85, 15.8]];

  const fCanal: Front = {
    tag: 'w01-300',
    a: A,
    b: [A[0] + U[0] * 39.6, A[1] + U[1] * 39.6],
    n: N,
    ownEdge: true,
    joinSplit: true,
    segs: [
      { // #45: door + transom light, the arched double doorway, a tall window; small sashes; the loading-door column
        s: [0, 6.6],
        bands: [[16.95, C.red], [99, C.stone]],
        wins: [
          {s: 1.2, w: 0.95, y: [0.1, 2.3], o: DOOR(C.dark)},
          {s: 1.2, w: 1.0, y: [2.6, 3.7], o: SASH(2, 1)},
          {s: 3.45, w: 1.6, y: [0.05, 2.4], o: DOOR(C.dark, undefined, 2)},
          {s: 5.75, w: 1.1, y: [0.9, 3.7], o: {...SASH(2, 2), bars: [1.6]}},
          ...cells([1.2, 5.75], 1.08, rowsA, SASH(2, 2)),
          ...cells([3.45], 1.4, rowsB, SASH(2, 2)),
          ...cells([0.95, 2.05], 0.62, [[17.35, 17.8]], SASH(1, 1)),
          {s: 4.2, w: 0.6, y: [17.35, 17.8], o: SASH(1, 1)},
        ],
      },
      { // #47: grey basement, tall sashes in white frames, the door up the stoop in the third bay
        s: [6.6, 12.7],
        bands: [[2.0, C.plinth], [16.95, C.red], [99, C.stone]],
        wins: [
          // the cellar door under the north bay, the souterrain light under the middle one (recording_2025-07-03_04-36-25_00002)
          {s: 7.9, w: 0.95, y: [0.05, 1.5], o: DOOR(C.dark)},
          {s: 9.8, w: 1.0, y: [0.4, 1.5], o: SASH(2, 1)},
          ...cells([7.9, 9.8], 1.3, [[2.05, 4.3]], SASH(2, 3)),
          {s: 11.75, w: 1.1, y: [2.05, 4.3], o: DOOR(C.dark, 1.6)},
          ...cells([7.9, 9.8, 11.75], 1.3, rowsD, SASH(2, 3)),
          {s: 9.35, w: 0.55, y: [17.35, 17.8], o: SASH(1, 1)},
        ],
      },
      { // #49: three coupled windows and two doors; five coupled windows; three windows; the attic window
        s: [12.7, 18.6],
        bands: [[99, C.brick]],
        wins: [
          ...cells([13.9, 14.9, 15.9], 0.92, [[0.8, 2.7]], SASH(2, 3)),
          ...cells([16.9, 17.8], 0.8, [[0.15, 2.95]], DOOR(C.dark, 2.55)),
          ...cells([13.75, 14.7, 15.7, 16.7, 17.7], 0.9, [[4.2, 5.9]], SASH(2, 3)),
          ...cells([13.98, 17.53], 1.0, [[6.8, 8.6]], SASH(2, 3)),
          {s: 15.73, w: 1.45, y: [6.8, 8.6], o: SASH(3, 3)},
        ],
      },
      { // #51: near-black; the double door with its transom over the stoop, a window over a basement light; three windows
        s: [18.6, 22.8],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 19.86, w: 1.75, y: [0.9, 3.95], o: DOOR(C.dark, 2.1, 2)},
          {s: 21.83, w: 1.25, y: [1.7, 3.8], o: {...SASH(2, 2), bars: [1.3]}},
          {s: 21.85, w: 1.0, y: [0.1, 1.1], o: SASH(2, 1)},
          ...cells([19.4, 22.1], 0.92, [[4.95, 6.65]], SASH(2, 2)),
          {s: 20.8, w: 1.3, y: [4.95, 6.65], o: SASH(3, 2)},
        ],
      },
      { // #53: red double doors with a transom light, a window; two bays on two storeys
        s: [22.8, 27.3],
        bands: [[99, C.red]],
        wins: [
          {s: 23.73, w: 1.4, y: [0.45, 3.75], o: DOOR(C.redDoor, 2.3, 2)},
          {s: 25.95, w: 1.4, y: [1.45, 3.65], o: SASH(2, 2)},
          ...cells([24.1, 26.1], 1.4, [[4.95, 7.0], [7.7, 9.7]], SASH(2, 2)),
        ],
      },
      { // #55: grey basement with lights, three bays on four storeys, the door up the stoop in the third bay
        s: [27.3, 33.9],
        bands: [[2.0, C.plinth], [99, C.brick]],
        wins: [
          ...cells([28.63, 30.68], 1.3, [[0.15, 1.2]], SASH(2, 1)),
          ...cells([28.63, 30.68], 1.5, [[2.11, 4.71]], SASH(2, 3)),
          {s: 32.73, w: 1.3, y: [2.05, 4.71], o: DOOR(C.dark, 1.9, 2)},
          // the souterrain door 55A under the landing (recording_2025-07-03_03-29-47_03766)
          {s: 32.85, w: 0.8, y: [0.05, 1.5], o: DOOR(C.dark)},
          ...cells([28.63, 30.68, 32.73], 1.5, [[5.41, 7.91], [8.76, 10.66], [11.71, 13.31]], SASH(2, 3)),
        ],
      },
      { // #57: two windows and two doors under a white string course, three bays on three storeys
        s: [33.9, 39.6],
        bands: [[99, C.brick]],
        wins: [
          {s: 34.7, w: 0.95, y: [1.56, 3.36], o: SASH(2, 2)},
          {s: 36.05, w: 0.9, y: [1.56, 3.36], o: SASH(2, 2)},
          {s: 37.3, w: 0.85, y: [0.3, 3.4], o: DOOR(C.dark, 2.4)},
          {s: 38.8, w: 0.75, y: [0.3, 3.4], o: DOOR(C.dark, 2.4)},
          ...cells([35.15, 36.7, 38.25], 1.0, [[4.2, 6.06], [7.0, 8.8], [9.76, 11.6]], SASH(2, 2)),
        ],
      },
    ],
    extra: (tools, F) => {
      // #45 / #47: the loading-door column's white panels, the arched doorway's fanlight, the entablature mouldings, the
      // crowning cornice and the pediment; #47's stoop
      for (const [y0, y1] of [[4.3, 5.2], [7.0, 8.2], [9.95, 11.0], [12.85, 13.3]]) slab(tools, F.f, 3.45, y0, 1.5, y1 - y0, 0.08, C.stone, 0);
      const arc = Array.from({length: 9}, (_, k) => { const a = Math.PI * k / 8; return [-0.85 * Math.cos(a), 0.85 * Math.sin(a)] as [number, number]; });
      poly(tools, F.f, 3.45, 2.45, arc, 0.12, C.stone, 0);
      poly(tools, F.f, 3.45, 2.53, arc.map(([x, y]) => [x * 0.84, y * 0.84] as [number, number]), 0.06, C.dark, 0.1);
      longBand(tools, F, 0, 12.7, 16.9, 17.05, 0.12, C.stone);
      longBand(tools, F, 0, 12.7, 18.6, 18.9, 0.35, C.stone);
      poly(tools, F.f, 7.0, 18.9, [[-3.4, 0], [3.4, 0], [0, 1.1]], 0.45, C.stone, -0.35);
      // the landing at the plinth top, its flight down north along the front past the souterrain light, heavy iron rails (00002)
      stoop(tools, F.f, {t0: 10.9, t1: 12.65, top: 2.0, depth: 1.5, flights: [{t: 10.9, dir: -1, n: 6}], stone: C.plinth, rail: C.flatRoof});
      // #49: sill and head bands of the coupled first floor, the gevelsteen, the bell gable with its claw feet, the hoist beam
      longBand(tools, F, 13.2, 18.25, 4.0, 4.14, 0.22, C.stone);
      longBand(tools, F, 13.2, 18.25, 5.9, 6.02, 0.2, C.stone);
      slab(tools, F.f, 15.8, 3.0, 0.55, 0.42, 0.18, C.stone, 0);
      // the gables read off TMX7316010203-000222_pano_0000_000145 (2017-03-23, 22 m off, front-pair.ts --lift=1.94: this quay lies half a
      // metre under the camera's) laid flat beside the model
      bellGable(tools, F.f, {x0: 12.72, x1: 18.58, axis: 15.8, neckHalf: 1.02, shoulderY: 11.3, clawTopY: 13.0, corniceY: 13.4, corniceH: 0.18, corniceHalf: 1.24, apexY: 14.25, thick: 0.45},
        {flush: true, brick: C.brick, stone: C.stone, frame: C.frame, footY: 10.0, band: 0.16, headIn: 0.16, feet: {kind: 'scroll', r: 0.2}, crest: {kind: 'palmette', h: 0.28},
          lights: [{s: 15.8, w: 1.5, y: [10.15, 12.0], cols: 3, rows: 3, sill: C.stone}]});
      drawHoistBeam(tools, F, 15.8, 12.75, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      // #51: two stone steps up to the double door (03768)
      slab(tools, F.f, 19.86, 0, 2.0, 0.85, 0.6, C.plinth, 0);
      slab(tools, F.f, 19.86, 0, 2.0, 0.42, 0.3, C.plinth, 0.6);
      // #51: white door cornice, neck gable with white sandstone claws, the attic light, the hoist hood
      slab(tools, F.f, 19.86, 3.98, 2.3, 0.15, 0.12, C.stone, 0);
      scrollNeckGable(tools, F.f, {x0: 18.62, x1: 22.78, axis: 20.8, neckHalf: 1.08, shoulderY: 7.9, clawTopY: 10.4, corniceY: 10.5, corniceH: 0.16, corniceHalf: 1.24, apexY: 11.25, crown: 'segment', thick: 0.45},
        {flush: true, brick: C.charcoal, stone: C.stone, frame: C.frame, footY: 7.05, scroll: 0.28, wingTop: 0.22, crownHalf: 0.9, shell: true, lights: [{s: 20.8, w: 1.38, y: [7.25, 8.95], cols: 3, rows: 3, sill: C.stone}]});
      drawHoistBeam(tools, F, 20.8, 9.45, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      // #53: the cream cornice and the bell dormer with its small window
      longBand(tools, F, 22.8, 27.3, 10.1, 10.95, 0.12, C.stone);
      longBand(tools, F, 22.8, 27.3, 10.95, 11.25, 0.35, C.stone);
      bellGable(tools, F.f, {x0: 23.5, x1: 26.7, axis: 25.1, neckHalf: 0.92, shoulderY: 11.25, clawTopY: 12.25, corniceY: 12.55, corniceH: 0.14, corniceHalf: 1.06, apexY: 13.4, thick: 0.45},
        {flush: true, brick: C.red, stone: C.stone, frame: C.frame, band: 0.12, headIn: 0.12, feet: {kind: 'scroll', r: 0.13}, lights: [{s: 25.1, w: 0.75, y: [11.3, 11.95]}]});
      drawHoistBeam(tools, F, 25.1, 12.35, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      // #55: the stoop, the string course under the gable, the neck gable with white claw feet, the attic light, hoist beam
      // the landing at the plinth top, its flight down north along the front, iron rails (03766)
      stoop(tools, F.f, {t0: 31.95, t1: 33.85, top: 2.0, depth: 1.4, flights: [{t: 31.95, dir: -1, n: 6}], stone: C.plinth, rail: C.flatRoof});
      longBand(tools, F, 27.3, 33.9, 13.75, 13.88, 0.08, C.stone);
      bellGable(tools, F.f, {x0: 27.32, x1: 33.88, axis: 30.8, neckHalf: 1.4, shoulderY: 14.4, clawTopY: 16.6, corniceY: 17.15, corniceH: 0.2, corniceHalf: 1.6, apexY: 18.45, thick: 0.45},
        {flush: true, brick: C.brick, stone: C.stone, frame: C.frame, footY: 14.1, band: 0.18, headIn: 0.17, feet: {kind: 'carved', w: 0.8, h: 1.0}, crest: {kind: 'palmette', h: 0.35},
          lights: [{s: 30.8, w: 1.5, y: [14.25, 15.8], cols: 2, rows: 2, sill: C.stone}]});
      drawHoistBeam(tools, F, 30.8, 16.8, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      // #57: the string course, the deep white cornice, the pointed brick dormer and its light
      longBand(tools, F, 33.9, 39.6, 3.95, 4.08, 0.08, C.stone);
      longBand(tools, F, 33.9, 39.6, 12.1, 13.2, 0.35, C.stone);
      poly(tools, F.f, 36.75, 13.2, [[-1.6, 0], [1.6, 0], [0, 2.5]], 0.4, C.brick, -0.4);
      gableLight(tools, F, 36.7, 1.0, 13.3, 14.8, 0, 1);
    },
  };

  // the row's end walls (against #43 at the NE, #59 at the SW) and the walls against the next house: plain
  const tOf = (w: {cx: number; cz: number}) => (w.cx - A[0]) * U[0] + (w.cz - A[1]) * U[1];
  const isEnd = (w: {n: P2; cx: number; cz: number}) => Math.abs(w.n[0] * U[0] + w.n[1] * U[1]) > 0.9 && (tOf(w) < 2 || tOf(w) > 37.5);
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    partyWall(w) || isEnd(w) || w.len < 2.5 || w.yt - w.yb < 3.0;

  // the courtyard and rear walls: brick with an inferred sash grid on the storeys
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows = ([[1.2, 2.9], [4.2, 6.0], [7.0, 8.8], [9.8, 11.6], [12.6, 14.4], [15.4, 17.0]] as [number, number][])
      .filter(y => y[0] >= w.yb + 0.3 && y[1] < w.yt - 0.6);
    return {bands: [[99, C.brick]], rows: rows.map(y => ({y, pitch: 2.5, w: 1.05, o: {...SASH(2), depth: 0.15}}))};
  };

  // houseShells splits a front wall at its neighbours' roof corners: an opening across such a split is one window cut on both pieces
  for (const g of fCanal.segs) g.wins = g.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => {
      const top = Math.max(...s.rings[0].map(p => p[1]));
      return roofSlope(s) > 12 ? (top > 19 ? C.flatRoof : C.tile) : C.flatRoof;
    },
    zoned: zoneForWall,
    plain: isPlain,
  });
}
