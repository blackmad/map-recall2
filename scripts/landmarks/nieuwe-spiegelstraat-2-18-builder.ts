import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, retailBay, type Front, type P2, type Win} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import source from './nieuwe-spiegelstraat-2-18-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Nieuwe Spiegelstraat 2-18, the west side of the street between the Herengracht and the Keizersgracht (lane
 * mon-nieuwe-spiegelstraat-2-18-20261211, monument ensembles). Four pands, each laid out from a rectified panorama of its own
 * front (metre grid, artifacts/ns/rect.mts) and its register text:
 *  - pand 0 0363100012176170 Nieuwe Spiegelstraat 2 (gm 207018): c.1855-60 coach house, five axes, three storeys, flat roof.
 *    White pui with a pilaster on every pier carrying its cornice: a door in each outer axis, the old carriage gate (a garage
 *    door) and two shop windows between; dark-brown brick above, sashes with white frames, a plain daklijst.
 *    recording_2025-06-16_06-42-40_00412 (June 2025, 5.7 m, square on), b_20241203_0939_Track09_Sphere_00436 (December 2024).
 *  - (Nieuwe Spiegelstraat 4, 0363100012176169, a 1992 infill, is not a monument: it stays with the tiles.)
 *  - pand 1 0363100012176237 Nieuwe Spiegelstraat 6 (rm 518363): Ed. Cuypers 1903, Nieuwe Kunst, natural stone on a hardstone
 *    rustica plinth; souterrain, bel-etage, two floors; three travees; the entrance with its stoop and hardstone surround in the
 *    right travee under a deep transom and a ledge on consoles; the middle travee's pilasters on consoles from the bel-etage,
 *    thickened from the second floor, ending in a gable through the gutter cornice with its own cornice between two small
 *    tower finials; the outer travees' gutter cornice on stone consoles; every window divided in three by stone mullions,
 *    grilles on the souterrain and bel-etage; a truncated hipped roof of red pantiles (register).
 *    recording_2025-06-16_06-42-40_00408, b_20241203_0939_Track09_Sphere_00433.
 *  - pand 2 0363100012165046 Nieuwe Spiegelstraat 8-10 and pand 3 0363100012176161 Nieuwe Spiegelstraat 12-18 (gm 207024):
 *    I. Gosschalk's 1881 bank for Lipmann, Rosenthal & Co, extended in 1925 by Gebr. Terlingen in the same style. Bright red
 *    pressed brick, white stucco; banded colossal pilasters (speklagen) at the risalits topped by ball pinnacles over the
 *    cornice; contrasting voussoirs over the windows; the Gosschalk part's continuous white lintel band over the second floor;
 *    a natural-stone string course; a cornice on brackets with a brick attic; a steep roof face to the street with dormers (the
 *    large ones with pediments) and a flat top. The left section of 8-10 carries a later grey stone portal with two columns.
 *    recording_2025-06-16_06-42-40_00404 / _00401, b_20241203_0939_Track09_Sphere_00429 / _00425.
 * Heights: crop metres less each pand's ground above the crops' assumed 0.4 m NAP (0.09-0.19 m); roofs from 3DBAG (NS 2 flat at
 * 10.45 m, NS 6 ridge 20.8 m, NS 8-18 decks at 15.3 m).
 * Not drawn: NS 6's relief carving and the iron wall anchors (blocks and outlines only), the dormers' baluster panels and the
 * outer dormers' serliana windows (a plain light under the pediment), the bank's hanenkam brick arches (same brick as the wall).
 */
const C = {
  ns2: 'greyBrick',
  ns6: 'sandstone',
  hard: 'concrete',
  red: 'brick',
  white: 'stone',
  frame: 'frame',
  dark: 'dark',
  tile: 'red',
  slate: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (frame: Col, cols = 2, rows = 2, more: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.18, edge: 0.07, bar: 0.045, frame, cols, rows, ...slimSash(cols, rows), ...more});
const DOOR = (transom?: number, frame: Col = C.dark): OpenOpts =>
  ({depth: 0.24, edge: 0.08, bar: 0.06, frame, cols: 1, bars: transom === undefined ? [] : [transom], back: C.dark});
/** a stone-mullioned Cuypers window: three lights in a stone frame */
const STONE3 = (rows = 1, bars: number[] = []): OpenOpts => ({depth: 0.3, edge: 0.13, bar: 0.17, frame: C.ns6, cols: 3, rows, bars});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts, head?: number): Win[] =>
  ys.flatMap(y => cols.map(s => ({s, w, y, o, ...(head ? {head: {spring: y[1] - head, segmental: true}} : {})})));
/** a front frame from a to b (its outward normal to the left of a->b seen from above, x east, z south) */
const line = (a: P2, b: P2) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), U = norm2(b[0] - a[0], b[1] - a[1]); return {A: a, U, N: [-U[1], U[0]] as P2, L}; };
const front = (tag: string, F: ReturnType<typeof line>, seg: Front['segs'][number], extra: Front['extra']): Front =>
  ({tag, a: F.A, b: [F.A[0] + F.U[0] * F.L, F.A[1] + F.U[1] * F.L], n: F.N, ownEdge: true, segs: [seg], extra});

/** white voussoir blocks over an opening (the bank's contrasting springers and keystone): `n` blocks across `w` */
function voussoirs(b: BuildingTools, F: FR, s: number, w: number, y: number, n = 4, h = 0.4) {
  for (let k = 0; k < n; k++) slab(b, F.f, s - w / 2 + (k + 0.5) * w / n, y, 0.2, h, 0.08, C.white, 0);
}
/** a banded colossal pilaster: a brick shaft proud of the wall with white bands every 0.6 m */
function bandedPilaster(b: BuildingTools, F: FR, s0: number, s1: number, top: number, proj = 0.1) {
  slab(b, F.f, (s0 + s1) / 2, 0, s1 - s0, top, proj, C.red, 0);
  for (let y = 0.3; y + 0.3 < top; y += 0.6) slab(b, F.f, (s0 + s1) / 2, y, s1 - s0 + 0.04, 0.3, proj + 0.05, C.white, 0);
}
/** a ball pinnacle on a pedestal over the cornice */
function pinnacle(b: BuildingTools, F: FR, s: number, y: number) {
  slab(b, F.f, s, y, 0.7, 0.55, 0.7, C.white, -0.3);
  const ball: [number, number][] = Array.from({length: 10}, (_, k) => [0.32 * Math.cos(k * Math.PI / 5 - Math.PI / 2), 0.32 + 0.32 * Math.sin(k * Math.PI / 5 - Math.PI / 2)]);
  poly(b, F.f, s, y + 0.55, ball, 0.55, C.white, -0.22);
}
/** a dormer on the roof face: a white body set back from the wall line, a pediment (or a flat cap) and its window */
function dormer(b: BuildingTools, F: FR, s: number, y: number, w: number, h: number, pediment: boolean, arched = false, set = -0.02) {
  const back = pediment ? 1.6 : 1.0;
  slab(b, F.f, s, y, w, h, back, C.white, -set - back);
  if (pediment) poly(b, F.f, s, y + h, [[-w / 2 - 0.1, 0], [w / 2 + 0.1, 0], [0, 0.55]], back + 0.1, C.white, -set - back - 0.05);
  else slab(b, F.f, s, y + h, w + 0.1, 0.1, back + 0.1, C.slate, -set - back);
  // a small dormer's body reaches down behind the cornice to the attic (1.5 m2 of face: a wall the light stands on)
  const ww = w * 0.55, wh = pediment ? h * 0.62 : 0.55, y0 = pediment ? y + 0.3 : y + h - 0.75;
  if (arched) {
    const pts: [number, number][] = [[-ww / 2, 0], [ww / 2, 0], [ww / 2, wh - ww / 2]];
    for (let k = 1; k < 8; k++) pts.push([ww / 2 * Math.cos(k * Math.PI / 8), wh - ww / 2 + ww / 2 * Math.sin(k * Math.PI / 8)]);
    pts.push([-ww / 2, wh - ww / 2]);
    poly(b, F.f, s, y0, pts, 0.06, C.dark, -set - 0.01);
  } else slab(b, F.f, s, y0, ww, wh, 0.06, C.dark, -set - 0.01);
}

export function buildNieuweSpiegelstraat218(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  // each pand's own street front, south end to north end (BAG outline; s from the south end)
  const L18 = line([-23.63, 52.08], [-20.07, 45.46]);
  const L8 = line([-20.07, 45.46], [-8.67, 24.43]);
  const L6 = line([-8.12, 23.41], [-1.71, 12.11]);
  const L2 = line([1.21, 6.78], [7.85, -4.98]);
  const row = line([-23.63, 52.08], [7.85, -4.98]);
  const rings = raw0.nativeRings;
  const shells = houseShells(feet, raw0.surfacePand, rings, {a: row.A, n: row.N}, {
    0: {depth: 30, eaves: 10.45, ridge: 10.45},
    1: {depth: 15, eaves: 16.3, ridge: 20.8, run: 3.2, rear: 13},
    2: {depth: 30, eaves: 10.6, ridge: 15.3, run: 2.6},
    3: {depth: 30, eaves: 10.6, ridge: 15.3, run: 2.6},
  });
  const partyWall = isParty(shells.party);
  const src: Src = {...raw0, surfacePand: shells.pands, surfaces: shells.surfaces};
  const white2 = (cols = 2, rows = 2, more: Partial<OpenOpts> = {}) => SASH(C.frame, cols, rows, more);

  // ---- Nieuwe Spiegelstraat 12-18 (Terlingen 1925): three axes, the banded pilaster at its south corner ------------------
  const ax18 = [2.1, 3.95, 5.95];
  const f18 = front('w01-119', L18, {
    s: [0, L18.L],
    bands: [[99, C.red]],
    wins: [
      ...cells([2.1, 5.95], 1.3, [[0.1, 1.35]], white2(2, 1)),
      {s: 3.95, w: 1.0, y: [0.05, 1.5], o: DOOR()},
      ...cells(ax18, 1.35, [[2.3, 5.15]], SASH(C.dark, 2, 2, {bars: [2.0]})),
      ...cells(ax18, 1.35, [[6.25, 8.4]], white2(2, 2, {bars: [1.5]})),
    ],
  }, (t, F) => {
    bandedPilaster(t, F, 0, 0.6, 9.25);
    for (const s of ax18) { voussoirs(t, F, s, 1.35, 1.6); voussoirs(t, F, s, 1.45, 5.4); voussoirs(t, F, s, 1.45, 8.55); }
    longBand(t, F, 0, L18.L, 2.0, 2.25, 0.06, C.white);
    for (let s = 0.3; s < L18.L; s += 0.6) slab(t, F.f, s, 9.25, 0.2, 0.55, 0.35, C.white, 0);
    longBand(t, F, 0, L18.L, 9.8, 10.15, 0.55, C.white);
    pinnacle(t, F, 0.3, 10.15);
    dormer(t, F, 3.95, 10.6, 1.9, 2.1, true, true);
    slab(t, F.f, 3.95, 13.25, 0.16, 0.7, 0.16, C.white, -1.0);
  });

  // ---- Nieuwe Spiegelstraat 8-10: the grey portal section, Gosschalk's five axes, the north risalit ----------------------
  const ax8 = [7.75, 10.05, 12.35, 14.65, 16.95];
  const axR = [20.8, 22.7];
  const f8 = front('w01-119', L8, {
    s: [0, L8.L],
    bands: [[99, C.red]],
    wins: [
      {s: 3.25, w: 2.2, y: [0.05, 4.85], o: {...SASH(C.dark, 1, 2), bars: [3.6], depth: 0.4}},
      ...cells(ax8, 1.4, [[0.3, 1.7]], white2(2, 1), 0.3),
      ...cells(axR, 1.0, [[0.3, 1.7]], white2(2, 1)),
      ...cells(ax8, 1.35, [[2.75, 5.1]], white2(2, 2, {bars: [1.75]})),
      ...cells(axR, 1.1, [[2.75, 5.1]], white2(2, 2, {bars: [1.75]})),
      ...cells([2.4, 4.2], 1.0, [[6.4, 8.45]], white2(2, 2, {bars: [1.5]})),
      ...cells(ax8, 1.35, [[6.4, 8.45]], white2(2, 2, {bars: [1.5]})),
      ...cells(axR, 1.1, [[6.4, 8.45]], white2(2, 2, {bars: [1.5]})),
    ],
  }, (t, F) => {
    bandedPilaster(t, F, 0, 1.3, 9.25);
    bandedPilaster(t, F, 18.75, 19.7, 9.25, 0.2); // BAG's 14 cm pier projection stands here: the shaft 6 cm before it
    // the grey stone portal: jambs, lintel and two columns before the glazed entrance
    for (const s of [1.45, 5.05]) slab(t, F.f, s, 0, 0.3, 4.9, 0.3, C.hard, 0);
    slab(t, F.f, 3.25, 4.9, 3.9, 0.45, 0.32, C.hard, 0);
    for (const s of [1.98, 4.18]) slab(t, F.f, s, 0, 0.6, 4.9, 0.38, C.hard, 0);
    longBand(t, F, 0, L8.L, 2.05, 2.35, 0.06, C.white);
    for (const s of ax8) { voussoirs(t, F, s, 1.5, 1.75, 3, 0.3); voussoirs(t, F, s, 1.45, 5.3); slab(t, F.f, s, 6.85, 1.35, 0.05, 0.1, C.dark, 0); }
    for (const s of axR) { voussoirs(t, F, s, 1.2, 5.3, 3); voussoirs(t, F, s, 1.2, 8.6, 3); slab(t, F.f, s, 6.85, 1.1, 0.05, 0.1, C.dark, 0); }
    longBand(t, F, 5.3, 18.75, 8.6, 9.2, 0.1, C.white);
    longBand(t, F, 1.3, 5.3, 8.85, 9.2, 0.12, C.white);
    for (let s = 0.3; s < L8.L; s += 0.6) slab(t, F.f, s, 9.25, 0.2, 0.55, 0.35, C.white, 0);
    longBand(t, F, 0, L8.L, 9.8, 10.15, 0.55, C.white);
    pinnacle(t, F, 0.65, 10.15);
    pinnacle(t, F, 19.22, 10.15);
    // the dormers' faces stand 2 cm before the line: clear of the wall plane over the portal section (3 cm behind the line) and
    // the Gosschalk part (11-16 cm behind it), so each light is read on its dormer
    for (const s of [3.3, 8.2, 12.8, 16.9, 22.1]) dormer(t, F, s, 10.6, 1.7, 1.85, true);
    for (const s of [10.9, 14.7]) dormer(t, F, s, 10.1, 1.0, 1.5, false);
  });

  // ---- Nieuwe Spiegelstraat 6 (Ed. Cuypers 1903): three stone travees, the middle one rising into a gable ---------------
  const f6 = front('w01-119', L6, {
    s: [0, L6.L],
    bands: [[2.0, C.hard], [99, C.ns6]],
    wins: [
      ...cells([2.1, 6.15], 2.9, [[0.25, 1.75]], STONE3()),
      // the entrance: a red-brown double door with a latticed upper half, deep in its hardstone surround, two steps up
      // (recording_2025-06-16_06-42-40_00408, June 2025); it rises through the plinth band's top (hand-block `facesCrossed`)
      {s: 10.3, w: 1.2, y: [0.3, 3.0], o: {depth: 0.45, edge: 0.07, bar: 0.07, frame: C.tile, cols: 2, bars: [1.35], back: C.tile}},
      ...cells([2.1, 6.15], 2.9, [[2.45, 5.8]], STONE3(1, [2.75])),
      {s: 10.3, w: 1.4, y: [3.1, 4.3], o: {...STONE3(), cols: 2}},
      ...cells([2.1, 6.15, 10.6], 3.0, [[7.7, 11.2]], STONE3(1, [2.3])),
      ...cells([2.1, 10.6], 2.9, [[12.5, 14.9]], STONE3(), 0.5),
      ...cells([6.15], 3.0, [[12.5, 15.0]], STONE3()),
    ],
  }, (t, F) => {
    // grilles on the souterrain and bel-etage (dark red iron)
    for (const s of [2.1, 6.15]) for (const [y0, y1] of [[0.3, 1.7], [2.5, 5.2]]) for (let x = -1.3; x <= 1.31; x += 0.26) slab(t, F.f, s + x, y0, 0.035, y1 - y0, 0.04, C.red, 0.02);
    // the entrance: hardstone surround, the stoop, the inscribed panel and the ledge on consoles over the transom
    for (const s of [9.5, 11.1]) slab(t, F.f, s, 0, 0.4, 3.25, 0.18, C.hard, 0);
    slab(t, F.f, 10.3, 3.0, 2.0, 0.35, 0.22, C.hard, 0);
    slab(t, F.f, 10.3, 3.35, 2.2, 0.12, 0.3, C.hard, 0);
    // rounded shoulders in the head's inner corners, the leaves' lattice over the mid rail, two hardstone steps
    for (const k of [-1, 1]) poly(t, F.f, 10.3 + k * 0.6, 3.0, Array.from({length: 5}, (_, i) => { const a = Math.PI / 2 * i / 4; return [-k * (0.22 - 0.22 * Math.cos(a)), -0.22 + 0.22 * Math.sin(a)] as [number, number]; }).concat([[0, 0]]), 0.45, C.hard, -0.45);
    for (let x = -0.45; x <= 0.46; x += 0.15) slab(t, F.f, 10.3 + x, 1.75, 0.03, 1.15, 0.03, C.dark, -0.4);
    for (const y of [2.1, 2.5]) slab(t, F.f, 10.3, y, 1.06, 0.03, 0.03, C.dark, -0.4);
    slab(t, F.f, 10.3, 0, 1.9, 0.3, 0.45, C.hard, 0);
    slab(t, F.f, 10.3, 0, 2.1, 0.15, 0.8, C.hard, 0);
    slab(t, F.f, 10.6, 4.45, 2.9, 1.3, 0.06, C.ns6, 0);
    slab(t, F.f, 10.6, 5.75, 3.3, 0.25, 0.5, C.ns6, 0);
    for (const s of [9.15, 12.05]) slab(t, F.f, s, 4.7, 0.5, 1.05, 0.4, C.ns6, 0);
    // string courses
    longBand(t, F, 0, L6.L, 6.2, 6.5, 0.1, C.ns6);
    longBand(t, F, 0, L6.L, 11.7, 12.05, 0.1, C.ns6);
    // the middle travee's pilasters on consoles, thicker from the second floor, rising to the finials
    for (const s of [4.0, 8.4]) {
      slab(t, F.f, s, 5.1, 0.95, 1.1, 0.32, C.ns6, 0);
      slab(t, F.f, s, 6.5, 0.75, 5.55, 0.16, C.ns6, 0);
      slab(t, F.f, s, 12.05, 0.85, 7.05, 0.26, C.ns6, 0);
      slab(t, F.f, s, 19.1, 0.65, 0.95, 0.5, C.ns6, -0.15);
      poly(t, F.f, s, 20.05, [[-0.3, 0], [0.3, 0], [0, 0.45]], 0.4, C.ns6, -0.1);
    }
    // the outer travees' gutter cornice on stone consoles
    for (const [a, c] of [[0, 3.9], [8.85, L6.L]]) {
      longBand(t, F, a, c, 16.0, 16.4, 0.8, C.ns6);
      for (let s = a + 0.35; s < c - 0.2; s += 0.75) slab(t, F.f, s, 15.45, 0.25, 0.55, 0.65, C.ns6, 0);
    }
    // the gable through the cornice: its wall with three lights, the cornice and the short roof behind it
    slab(t, F.f, 6.2, 16.3, 4.4, 2.8, 0.55, C.ns6, -0.55);
    for (const x of [-1.1, 0, 1.1]) slab(t, F.f, 6.2 + x, 16.55, 0.85, 1.9, 0.06, C.dark, -0.01);
    for (const x of [-0.55, 0.55]) slab(t, F.f, 6.2 + x, 16.55, 0.22, 1.9, 0.12, C.ns6, 0);
    longBand(t, F, 4.0, 8.4, 19.1, 19.4, 0.25, C.ns6);
    slab(t, F.f, 6.2, 16.3, 4.4, 2.8, 2.6, C.ns6, -3.15);
    slab(t, F.f, 6.2, 19.1, 4.4, 0.3, 3.2, C.tile, -3.25);
  });

  // ---- Nieuwe Spiegelstraat 2 (coach house, c.1855-60): white pui, five axes of sashes in dark-brown brick --------------
  const ax2 = [1.3, 3.9, 6.5, 9.15, 11.8];
  const f2 = front('w01-119', L2, {
    s: [0, L2.L],
    bands: [[4.3, C.white], [99, C.ns2]],
    wins: [
      {s: 1.25, w: 1.0, y: [0.05, 2.75], o: DOOR()},
      {s: 1.25, w: 1.2, y: [3.0, 3.7], o: white2(2, 1)},
      {s: 3.45, w: 2.2, y: [0.05, 2.85], o: {...DOOR(), cols: 4}},
      {s: 3.45, w: 2.2, y: [3.0, 3.75], o: SASH(C.dark, 3, 1)},
      // the two shop windows: open retail bays under their transom lights (live retail, 2D sweep 2026-12-18)
      ...[6.65, 9.6].map(s => retailBay(s, 2.3, [0.25, 2.8])),
      ...cells([6.65, 9.6], 2.3, [[2.9, 3.7]], SASH(C.dark, 2, 1)),
      {s: 12.1, w: 1.0, y: [0.05, 3.1], o: DOOR(2.5)},
      ...cells(ax2, 1.4, [[4.95, 7.55]], white2(2, 3)),
      ...cells(ax2, 1.4, [[8.2, 9.85]], white2(2, 2)),
    ],
  }, (t, F) => {
    for (const [a, c] of [[0.1, 0.5], [1.95, 2.35], [4.65, 5.35], [7.9, 8.35], [10.85, 11.4], [12.95, 13.45]]) slab(t, F.f, (a + c) / 2, 0, c - a, 3.95, 0.1, C.white, 0);
    longBand(t, F, 0, L2.L, 3.95, 4.35, 0.25, C.white);
    for (const s of ax2) slab(t, F.f, s, 4.8, 1.55, 0.12, 0.12, C.white, 0);
    longBand(t, F, 0, L2.L, 10.1, 10.5, 0.25, C.white);
  });

  // nearest pand to a wall's centre: its colour for the shell walls
  const pandCol: Col[] = [C.ns2, C.ns6, C.red, C.red];
  const near = (x: number, z: number) => {
    let best = 0, bd = Infinity;
    rings.forEach((r, i) => r.forEach((p, k) => {
      const q = r[(k + 1) % r.length], dx = q[0] - p[0], dz = q[1] - p[1], L2_ = dx * dx + dz * dz || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / L2_)), d = Math.hypot(x - p[0] - t * dx, z - p[1] - t * dz);
      if (d < bd) { bd = d; best = i; }
    }));
    return best;
  };
  const fronts = [f18, f8, f6, f2];
  const lines = [L18, L8, L6, L2];
  const exposed = (w: {n: P2; cx: number; cz: number}) => lines.some(F => w.n[0] * F.N[0] + w.n[1] * F.N[1] > 0.95 && Math.abs((w.cx - F.A[0]) * F.N[0] + (w.cz - F.A[1]) * F.N[1]) < 0.6
    && (w.cx - F.A[0]) * F.U[0] + (w.cz - F.A[1]) * F.U[1] > -0.5 && (w.cx - F.A[0]) * F.U[0] + (w.cz - F.A[1]) * F.U[1] < F.L + 0.5);
  for (const F of fronts) for (const seg of F.segs) seg.wins = seg.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.red,
    roof: C.slate,
    ledge: C.white,
    setbackAbove: 99,
    setbackColour: C.red,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: (sf: Surface) => {
      const pts = sf.rings[0];
      return near(pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[2], 0) / pts.length) === 1 ? C.tile : C.slate;
    },
    wallFor: w => pandCol[near(w.cx, w.cz)],
    plain: w => partyWall(w) || !exposed(w) || w.len < 2.5,
  });
}
