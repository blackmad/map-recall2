import type {BuildingTools} from './cultural-builders';
import {archBand, disc, poly, segBand, slab} from './nearbar-kit';
import {balcony, type Col, type FR} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, squareFrontTops, type FrontTop, type Win} from './hand-block-kit';
import {houseShells, isParty, type HouseShell} from './canal-ensemble-kit';
import {neckGable, type NeckGableSpec} from './neck-gable';
import {scrollNeckGable} from './canal-gables';
import {cells, cornice, dateStone, faceWindow, footScroll, front, gableEndsOn, line, nearestRing, onFront, pair, proud,
  stripesBetween, windowKinds, type Line} from './canal-monument-row-kit';
import source from './geldersekade-75-83-footprints.json';

/**
 * Geldersekade 75-83 (monument ensemble 7, Geldersekade / Prins Hendrikkade, row 5; lane mon-geldersekade-20261212):
 * four monuments on the Geldersekade's east side, their fronts facing the water (bearing 287). 81 between them is not a
 * monument and stays the city's.
 * Measured on rectified street panoramas from the far quay, 26-30 m out (TMX7316010203-001981_pano_0000_000433 and
 * _000434, TMX7316010203-002031_pano_0000_000125; 50 px/m), heights checked against 3DBAG's roofs at the front (77 17.5 m,
 * 83 12.8 m, 75's dakhuis 15.2 m), and the register text per house:
 *  - 75 (gm 212012, E.M. Rood 1902): red-brown brick with sandstone bands and head blocks, the natural-stone lijst with
 *    corner pedestals, the large dakhuis with claws and hoist beam; the plastered side wall on the steeg;
 *  - 77 (gm 212013, J.W. & G.W. Meijer 1890): the painted stone bel-etage with Tuscan pilasters, red-brown brick with
 *    sandstone bands, segment arches, the balcony, the lijst with the 1890 date, the top with sloping sides, flat crown and
 *    corner pieces, its three round-arched attic windows;
 *  - 79 (gm 200151): the white pui with pilasters, three storeys with wall anchors, the white wooden cornice on consoles;
 *  - 83 (rm 1148, "halsgevel (XVIIIb) met gesneden puibalk"): the neck gable with white claws and crown over the white pui.
 * Not drawn: the Waalsteeg houses of row 5 (Waalsteeg 4-6, 9, 13: no open-data photograph reaches the 3 m steeg), the
 * diamond heads of 77's pilasters, the carving on 79's consoles and 83's puibalk, the finials on 75's pedestals.
 */
const C = {
  brick: 'brick', b79: 'bronze', b83: 'concrete', plaster: 'pink', white: 'stone', frame: 'frame', dark: 'dark', slate: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; groundsNAP: number[]};
const {SASH, DOOR, SHOP} = windowKinds(C.frame, C.dark);
const FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const st = (L: Line) => ({a: L.A, n: L.N});
const W = 'w01-287';

export function buildGeldersekade7583(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const rings = raw0.nativeRings;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => [p[0], p[1] < 0.35 ? 0 : p[1], p[2]]))}));
  // panden 0-3: 77 75 79 83; each front on its own BAG edge (a -> b north to south)
  const L: Record<string, Line> = {
    g75: line([-6.83, -11.28], [-8.44, -6.13]), g77: line([-8.44, -6.13], [-10.29, -0.53]),
    g79: line([-10.29, -0.53], [-11.84, 4.70]), g83: line([-13.78, 10.59], [-15.10, 14.74]),
  };
  const order = ['g77', 'g75', 'g79', 'g83'];
  // shells: [eaves, ridge, gabled (ridge running back from the front), run]
  const shell: [number, number, boolean, number?][] = [[15.0, 17.6, true], [13.0, 15.2, false, 1.5], [16.0, 16.9, false, 1.2], [9.6, 12.8, true]];
  const houses: Record<number, HouseShell> = {};
  shell.forEach(([eaves, ridge, across, run], i) => {
    houses[i] = {street: st(L[order[i]]), depth: 10, eaves, ridge, rear: Math.max(6, eaves - 3), ...(across ? {across: true, acrossOnFront: true} : {}), ...(run ? {run} : {})};
  });
  const shells = houseShells(feet, raw0.surfacePand, rings, st(L.g77), houses);
  const partyWall = isParty(shells.party);
  // 77's top and 83's neck stand on a level wall: the fronts squared to their foot
  const tops: [string, number][] = [['g77', 15.0], ['g83', 9.6]];
  let surfaces = shells.surfaces;
  for (const [k, top] of tops) {
    const run: FrontTop = {s0: -0.05, s1: L[k].L + 0.05, top, keepRoof: true};
    surfaces = squareFrontTops(surfaces, {a: L[k].A, b: [L[k].A[0] + L[k].U[0] * L[k].L, L[k].A[1] + L[k].U[1] * L[k].L]}, [run]);
  }
  const pandOf = (s: Surface) => { const r = s.rings[0]; return nearestRing(rings, r.reduce((m, p) => m + p[0], 0) / r.length, r.reduce((m, p) => m + p[2], 0) / r.length); };
  const surfPand = surfaces.length === shells.pands.length ? shells.pands : surfaces.map(s => pandOf(s as Surface));
  const src = {...raw0, surfaces, surfacePand: surfPand};

  const hoist = (t: BuildingTools, F: FR, s: number, y: number) => drawHoistBeam(t, F, s, y, {c: C.white, reach: 0.8, out: 0.05, hood: {pitch: 40, half: 0.26}});
  const neck = (t: BuildingTools, F: FR, g: Omit<NeckGableSpec, 'x0' | 'x1' | 'thick'>, wall: Col) =>
    neckGable(t, proud(F.f), {x0: 0.05, x1: F.len - 0.05, thick: 0.35, ...g}, {wall: C.white, trim: C.white, neck: wall});
  /** white stone blocks at both upper corners of each window */
  const headBlocks = (t: BuildingTools, F: FR, wins: Win[]) => {
    for (const w of wins) for (const sg of [-1, 1]) slab(t, F.f, w.s + sg * (w.w / 2 + 0.1), w.y[1] - 0.2, 0.3, 0.3, 0.06, C.white, 0);
  };
  /** alternating quoin blocks up a corner */
  const quoins = (t: BuildingTools, F: FR, s: number, y0: number, y1: number) => {
    for (let y = y0, k = 0; y + 0.3 <= y1; y += 0.6, k++) slab(t, F.f, s, y, k % 2 ? 0.25 : 0.4, 0.3, 0.06, C.white, 0);
  };

  // ---- 75: brick with sandstone bands, the stone lijst and pedestals, the dakhuis with claws ------------------------------
  const cols75 = [1.11, 2.7, 4.35];
  const w75: Win[] = [
    ...cells(cols75, 1.05, [pair(6.1, 8.45), pair(9.45, 11.65)], SASH(2, 3)),
    at(2.7, 1.0, [2.4, 4.85], SASH(2, 3)), at(4.35, 1.0, [2.4, 4.85], SASH(2, 3)),
  ];
  const f75 = front(W, L.g75, [[99, C.brick]], [...w75, at(1.11, 0.85, [1.6, 4.85], DOOR(2.4))], (t, F) => {
    headBlocks(t, F, w75);
    stripesBetween(t, F, [[5.0, 5.15], [8.6, 8.72], [9.2, 9.32], [11.8, 11.92]], w75, C.white, 0.35, F.len - 0.35);
    quoins(t, F, 0.2, 1.2, 12.4);
    quoins(t, F, F.len - 0.2, 1.2, 12.4);
    cornice(t, F, 12.55, 12.8, 0.2, 0.35, C.white);
    for (const s of [0.25, F.len - 0.25]) {
      slab(t, F.f, s, 13.0, 0.45, 0.9, 0.35, C.white, -0.2);
      slab(t, F.f, s, 13.9, 0.55, 0.15, 0.45, C.white, -0.25);
    }
    // the dakhuis: a brick block on the front, its window, flat white cornice, claws at its feet
    slab(t, F.f, 2.9, 13.0, 2.7, 2.0, 1.55, C.brick, -1.5);
    faceWindow(t, F, 2.75, 13.15, 1.05, 1.55, 0.05, FD);
    cornice(t, F, 15.0, 15.1, 0.15, 0.3, C.white, 1.45, 4.35);
    footScroll(t, F, 1.25, 13.0, 0.55, 0.75, C.white);
    footScroll(t, F, 4.55, 13.0, 0.55, 0.75, C.white);
    hoist(t, F, 2.9, 15.25);
  });

  // ---- 77: the stone bel-etage, segment arches, balcony, the top with sloping sides ------------------------------------------
  const cols77 = [1.35, 2.95, 4.55];
  const arched77 = cells(cols77, 1.05, [pair(5.75, 7.75), pair(12.1, 14.05)], SASH(2, 3), 0.2);
  const mid77 = cells(cols77, 1.05, [pair(9.0, 11.05)], SASH(2, 3));
  const f77 = front(W, L.g77, [[5.3, C.white], [99, C.brick]], [
    ...arched77, ...mid77,
    at(1.15, 1.0, [1.4, 4.75], SASH(2, 3)), at(2.95, 1.05, [1.4, 4.75], SASH(2, 3)), at(4.65, 1.25, [1.2, 4.85], DOOR(2.75)),
  ], (t, F) => {
    for (const [s, w] of [[0.27, 0.5], [2.07, 0.4], [3.8, 0.38], [5.62, 0.52]] as const) slab(t, F.f, s, 0, w, 5.0, 0.12, C.white, 0);
    cornice(t, F, 5.0, 5.3, 0.15, 0.25, C.white);
    for (const w of arched77) segBand(t, F.f, w.s, w.y[1] - 0.2, w.w + 0.35, 0.28, 0.24, 0.06, C.white, 0);
    stripesBetween(t, F, [[6.7, 6.82], [7.3, 7.42], [10.0, 10.12], [12.9, 13.02], [13.5, 13.62]], [...arched77, ...mid77], C.white, 0.15, F.len - 0.15);
    longBand(t, F, 0, F.len, 8.45, 8.8, 0.08, C.white);
    longBand(t, F, 0, F.len, 11.3, 11.45, 0.06, C.white);
    // the balcony before the middle bay, on two consoles
    for (const s of [2.25, 3.65]) slab(t, F.f, s, 8.25, 0.2, 0.45, 0.5, C.white, 0.08);
    balcony(t, F, 1.95, 2.0, 0.6, 8.9, {slab: C.white, rail: C.slate, o0: 0.08, railH: 0.95});
    cornice(t, F, 14.7, 14.95, 0.25, 0.4, C.white);
    // corner pedestals, the top with sloping sides and flat crown
    for (const s of [0.22, F.len - 0.22]) slab(t, F.f, s, 15.2, 0.44, 1.1, 0.4, C.white, -0.25);
    const half0 = 2.45, half1 = 1.55, ht = 2.45, mid = F.len / 2;
    poly(t, F.f, mid, 15.2, [[-half0, 0], [half0, 0], [half1, ht], [-half1, ht]], 0.35, C.brick, -0.3);
    for (const sg of [-1, 1]) {
      poly(t, F.f, mid, 15.2, [[sg * half0, 0], [sg * (half0 + 0.18), 0], [sg * (half1 + 0.18), ht], [sg * half1, ht]], 0.45, C.white, -0.35);
      footScroll(t, F, mid + sg * (half0 - 0.35), 15.2, 0.5, 0.65, C.white);
    }
    slab(t, F.f, mid, 15.2 + ht, 2 * half1 + 0.5, 0.25, 0.55, C.white, -0.4);
    for (const [s, w] of [[1.95, 0.42], [2.95, 0.95], [3.95, 0.42]] as const) {
      faceWindow(t, F, s, 15.75, w, 1.0, 0.05, FD);
      archBand(t, F.f, s, 16.75, w + 0.36, (w + 0.36) / 2, 0.15, 0.08, C.white, 0.05);
    }
    dateStone(t, F, mid, 15.3, {text: '1890', width: 0.8, height: 0.3, ends: 'square', colour: C.white, ink: C.dark, out: 0.05});
    hoist(t, F, mid, 17.7);
  });

  // ---- 79: the white pui, three storeys with anchors, the white cornice on consoles ----------------------------------------------
  const cols79 = [1.08, 2.81, 4.58];
  const f79 = front(W, L.g79, [[4.75, C.white], [99, C.b79]], [
    ...cells(cols79, 1.25, [pair(5.25, 7.0), pair(8.2, 10.1), pair(11.15, 13.15)], SASH(2, 2)),
    at(1.04, 1.0, [0.3, 3.85], DOOR(2.9)), at(2.81, 1.25, [1.2, 4.05], SHOP(1, [2.1])), at(4.48, 1.0, [1.2, 4.05], SHOP(1, [2.1])),
  ], (t, F) => {
    for (const [s, w] of [[0.27, 0.42], [1.94, 0.42], [3.7, 0.35], [5.27, 0.38]] as const) slab(t, F.f, s, 0, w, 4.45, 0.12, C.white, 0);
    cornice(t, F, 4.45, 4.75, 0.12, 0.2, C.white);
    for (const s of [0.2, 1.95, 3.7, 5.3]) for (const y of [7.65, 10.65, 13.4]) disc(t, F.f, s, y, 0.12, 0.04, C.dark, 0);
    longBand(t, F, 0, F.len, 13.9, 15.0, 0.12, C.white);
    for (const s of [0.28, 2.08, 3.83, 5.25]) slab(t, F.f, s, 13.95, 0.25, 1.05, 0.5, C.white, 0);
    cornice(t, F, 15.0, 15.3, 0.7, 0.65, C.white);
    slab(t, F.f, 2.75, 16.0, 1.2, 0.45, 0.6, C.white, -0.5);
    hoist(t, F, 2.75, 16.45);
  });

  // ---- 83: the neck gable with white claws and crown over the white pui -----------------------------------------------------------
  const f83 = front(W, L.g83, [[4.3, C.white], [99, C.b83]], [
    ...cells([0.81, 2.18, 3.61], 0.9, [pair(4.55, 6.55), pair(7.25, 9.05)], SASH(2, 3)),
    at(0.66, 0.9, [0.1, 2.85], DOOR()), at(0.66, 0.9, [3.0, 3.75], SASH(2, 1)), at(2.2, 1.2, [0.8, 3.8], SHOP(1)), at(3.72, 0.9, [0.8, 3.8], SHOP(1)),
  ], (t, F) => {
    for (const s of [0.08, 1.4, 3.0, F.len - 0.08]) slab(t, F.f, s, 0, 0.16, 4.0, 0.1, C.white, 0);
    cornice(t, F, 4.0, 4.3, 0.12, 0.22, C.white);
    scrollNeckGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: 2.18, neckHalf: 0.93, shoulderY: 9.6, clawTopY: 11.9, corniceY: 12.4, corniceH: 0.24, corniceHalf: 1.12, apexY: 13.1, crown: 'segment', thick: 0.45},
        {flush: true, brick: C.b83, stone: C.white, frame: C.frame, footY: 9.55, scroll: 0.38, wingTop: 0.24, crownHalf: 0.85, shell: true, ledge: true, lights: [{s: 2.18, w: 0.95, y: [9.65, 10.85], cols: 2, rows: 2, sill: C.white}]});
    faceWindow(t, F, 2.18, 9.75, 0.85, 1.25, 0.05, FD);
  });

  // pand order: 77 75 79 83; 75's side on the steeg is plastered
  const wallCol: Col[] = [C.brick, C.brick, C.b79, C.b83];
  const steeg: [number, number] = [-L.g75.N[1], L.g75.N[0]];
  const fronts = [f75, f77, f79, f83];
  const lines = Object.values(L);
  const slateEnds = gableEndsOn(lines, C.slate);
  const exposed = onFront(lines);
  for (const F of fronts) for (const sg of F.segs) sg.wins = sg.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.brick,
    roof: C.slate,
    ledge: C.white,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => {
      const p = nearestRing(rings, w.cx, w.cz);
      return p === 1 && w.n[0] * steeg[0] + w.n[1] * steeg[1] > 0.8 ? C.plaster : wallCol[p];
    },
    shellWallFor: s => slateEnds(s),
    plain: w => partyWall(w) || !exposed(w) || w.len < 1.0,
  });
}
