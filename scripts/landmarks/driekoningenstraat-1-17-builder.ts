import type {BuildingTools} from './cultural-builders';
import {awning, poly, slab} from './nearbar-kit';
import {flushFaces, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, stripDormer, type Front, type P2, type Win} from './hand-block-kit';
import {houseShells, isParty, mansardPerPand} from './canal-ensemble-kit';
import {neckGable} from './neck-gable';
import {gableSeat, scrollNeckGable} from './canal-gables';
import {stoop} from './canal-front-kit';
import source from './driekoningenstraat-1-17-footprints.json';

/**
 * Driekoningenstraat 1-17 with Singel 210-214 (monument ensembles, lane mon-driekoningen2-20261209): the south side of the
 * Driekoningenstraat from the Singel to the Herengracht and the two Singel houses south of the corner, eleven BAG panden, every
 * one a monument. Footprint order (multi-pand-shell-prepare.ts): 0 = Singel 210 / Driekoningenstraat 1A-E (rijksmonument 5322,
 * "hoekpand, pakhuis met gevel onder omlopende triglyfenlijst (XVIIId); geblokte pui"), 1 = Singel 212 (5323, "gevel onder
 * zandstenen top in de vorm van een hals (XVIIIb)"), 2 = Singel 214 (gemeentelijk 206041: c. 1885, three axes, four storeys,
 * hardstone ground storey with three segment-headed entrances, classical entablature on four consoles, hipped roof with a
 * dormer), 3 = Driekoningenstraat 1F-G (917, "gevel (zeventiende eeuw) met latere punttop"), 4 = 3 (918, "punttop (negentiende
 * eeuw) en houten pui (achttiende eeuw)"), 5 = 5 (919, "punttop ... houten pui (eerste helft negentiende eeuw)"), 6 = 7-9 (920,
 * "vijfraamsgevel waarboven dwars dak met gesneden dakkapellen (tweede kwart achttiende eeuw)"; BAG has no 9), 7 = 11 (921,
 * "puntgevel (tweede kwart achttiende eeuw) met houten pui"), 8 = 13 (922, "gevel onder rechte lijst ... houten pui"), 9 = 15
 * (923, "klokgevel (tweede helft zeventiende eeuw)"), 10 = 17 / Herengracht 201 (518342, F.W.M. Poggenbeek's 1917-19 office
 * for Vermeer & Co.: rustica ground storey, red-brown brick, a broad erker on four consoles on the Herengracht, a truncated
 * hipped slate roof with corner chimneys and stone-gabled dormers). House order checked against the BAG verblijfsobjecten
 * (api.data.amsterdam.nl, CC0): s along the Driekoningenstraat from the Singel corner 0 (210 to 19.88), 1F-G 24.45, 3 28.46, 5
 * 33.33, 7-9 42.32, 11 46.84, 13 51.36, 15 55.78, 17 to the Herengracht corner at 73.2.
 *
 * Laid out from rectified Gemeente Amsterdam panoramas (CC BY 4.0): the Driekoningenstraat from b_20250120_0926_Track13_Sphere
 * _00003/_00006/_00008/_00011/_00014 (2025-01-20, leaf-off, 2-3 m out, square on; their party lines fall within 0.3 m of BAG:
 * positions and storey heights) and TMX7316010203-002360_pano_0005_000023/_026/_029/_032/_034 (2021-12-29, 4-5 m out; the
 * gables, cornices and roofs the 2025 frames burn out; that run stands ~0.95 m further from the wall than published, corrected);
 * the Singel front across the water from TMX7316010203-001975_pano_0000_001444 (2021-01-22, canal boat, 23 m out) with
 * TMX7316010203-002045_pano_0001_002029 (2021-03-17) and -002947_pano_0000_000226 (2023-01-30, 212 scaffolded); the Herengracht
 * front of 201 from TMX7316010203-002988_pano_0024_000219 (2023-03-06) and recording_2025-06-16_03-46-32_01548. Heights in m
 * above each pand's own 3DBAG ground, checked against 3DBAG's front wall tops (210 17.3 on the Driekoningenstraat and 19.0 on
 * the Singel block, the gable apexes 15.9 / 13.9 / 16.8 / 14.4, 201's eaves 17.5).
 * Roofs: one per house (`houseShells`): the point gables as saddles across the house (`across`), 7-9 and 13 parallel saddles
 * behind their cornices, 15 a saddle behind its bell gable, 212 a steep front slope to a deck behind its neck top, 214 a
 * flat-topped mansard; 210 and 201 hipped (`mansardPerPand`: 210 to a ridge, 201 truncated to a deck).
 * Not drawn: the carving itself (claws, consoles and the dormer crowns are plain solids at their measured size), stoop and
 * basement railings, lamps, house numbers, the window bars of 201's ground storey and 210's ground windows (drawn as dark
 * backs), shop signs, roller shutters, the round lights in 5's carriage doors.
 */
const C = {
  b210: 'red',
  b1: 'brick',
  b3: 'bronze',
  b5: 'gold',
  b7: 'greyBrick',
  b13: 'ochre',
  b15: 'green',
  b201: 'blue',
  b212: 'pink',
  stone: 'stone',
  grey: 'concrete',
  frame: 'frame',
  dark: 'dark',
  slate: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const WHITE = (cols = 2, rows = 2): OpenOpts => ({depth: 0.17, edge: 0.07, bar: 0.045, frame: C.frame, cols, rows});
const DARKW = (cols = 2, rows = 2): OpenOpts => ({depth: 0.17, edge: 0.07, bar: 0.045, frame: C.dark, cols, rows});
const DOOR = (transom?: number, frame: Col = C.frame): OpenOpts =>
  ({depth: 0.24, edge: 0.08, bar: 0.06, frame, cols: 1, bars: transom === undefined ? [] : [transom], back: C.dark});
const BARRED = (cols = 3): OpenOpts => ({depth: 0.2, edge: 0.07, bar: 0.04, frame: C.frame, cols, rows: 1, back: C.dark});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts, head?: Win['head']): Win[] =>
  ys.flatMap(y => cols.map(s => ({s, w, y, o, ...(head ? {head} : {})})));
/** a shallow segmental head `rise` m under the opening's top (rise well under half the width: no arc flip) */
const SEG = (top: number, rise: number): Win['head'] => ({spring: top - rise, segmental: true});

/** drop the stoop jogs standing more than `tol` before the front line, snap the small notches onto it */
function cutStoops(ring: number[][], a: P2, n: P2, tol = 0.4): number[][] {
  const off = (p: number[]) => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
  const snapped = ring.filter(p => off(p) < tol).map(p => { const o = off(p); return Math.abs(o) < tol ? [p[0] - n[0] * o, p[1] - n[1] * o] : p; });
  const on = (p: number[]) => Math.abs(off(p)) < 1e-6;
  return snapped.filter((p, i) => !(on(p) && on(snapped[(i + snapped.length - 1) % snapped.length]) && on(snapped[(i + 1) % snapped.length])));
}

export function buildDriekoningenstraat117(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  // the Driekoningenstraat line (s 0 at the Singel corner, running west), its outward normal north
  const A: P2 = [10.58, -1.08];
  const U = norm2(-71.38, -13.88);
  const N: P2 = [-U[1], U[0]];
  const L = 73.25;
  // the Singel line from 214's south corner (s 0) north to the corner, outward east
  const AS: P2 = [6.63, 15.95];
  const US = norm2(10.58 - 6.63, -1.08 - 15.95);
  const NS: P2 = [-US[1], US[0]];
  const LS = 17.48;
  // the Herengracht front of 201 from its north (Driekoningenstraat) corner, outward west
  const UH = norm2(-0.94, 10.0);
  const AH: P2 = [-61.73 - UH[0] * 0.92, -14.27 - UH[1] * 0.92];
  const NH: P2 = [-UH[1], UH[0]];
  const LH = 11.8;
  const rings = raw0.nativeRings.map(r => cutStoops(cutStoops(r, A, N), AS, NS));
  const singel = {a: AS, n: NS};
  // a gable stands on its house's cut-down front, 0.3 m past the party lines; the roof runs back from it
  const at = (s: number): P2 => [AS[0] + US[0] * s + NS[0] * 0.3, AS[1] + US[1] * s + NS[1] * 0.3];
  const seat = (s0: number, s1: number, y: number) => ({across: true, acrossOnFront: true, steps: [gableSeat(at(s0 - 0.3), at(s1 + 0.3), y, 0.75)]});
  const shells = houseShells(feet, raw0.surfacePand, rings, {a: A, n: N}, {
    0: {depth: 30, eaves: 17.2, ridge: 17.2},
    1: {depth: 12, eaves: 13.6, ridge: 16.4, rear: 11.5, street: singel, ...seat(5.54, 11.34, 13.55)},
    2: {depth: 17, eaves: 14.3, ridge: 17.2, run: 2.0, rear: 11.3, street: singel},
    3: {depth: 30, eaves: 12.1, ridge: 15.9, across: true},
    4: {depth: 30, eaves: 12.2, ridge: 14.4, across: true},
    5: {depth: 30, eaves: 12.9, ridge: 15.3, across: true},
    6: {depth: 9.6, eaves: 12.4, ridge: 16.4, rear: 4.3},
    7: {depth: 30, eaves: 12.3, ridge: 16.8, across: true},
    8: {depth: 30, eaves: 10.5, ridge: 13.5},
    9: {depth: 30, eaves: 11.5, ridge: 14.4},
    10: {depth: 40, eaves: 18.4, ridge: 18.4},
  });
  // 210's hipped warehouse roof (a ridge along the Driekoningenstraat) and 201's truncated hip (schilddak to a slate deck)
  const hips = mansardPerPand(shells.surfaces, shells.pands, {0: {eaves: 17.2, top: 21.7, depth: 3.05}, 10: {eaves: 18.4, top: 24.0, depth: 4.4, keepBelow: 6.5}});
  const partyWall = isParty(shells.party);
  const src: Src = {...raw0, surfacePand: hips.pands, surfaces: hips.surfaces};

  // ---- the Driekoningenstraat (s from the Singel corner) -------------------------------------------------------------------
  const ax210 = [2.85, 6.4, 10.4, 14.4, 17.95];
  const c1 = [21.1, 23.0];
  const c3 = [25.43, 27.3];
  const ax7 = [34.3, 36.0, 37.7, 39.4, 41.1];
  // 201's rustica storey: grey courses 0.55 m high with dark joints, drawn as wall bands (proud joint strips z-fought)
  const rustica: [number, Col][] = [];
  for (let y = 0.5; y < 4.0; y += 0.55) rustica.push([y, C.grey], [y + 0.05, C.dark]);
  rustica.push([4.0, C.grey]);
  const ax201 = [58.2, 60.65, 63.1, 65.5, 67.95, 70.4];
  // bandCut false: the openings through the rustica courses (here a door and ten barred windows, four more on the other fronts)
  // were dropped until lane model-fixes-20261212; cut, a door frame fails the openings gate (poke) and the lod2 silhouette
  // guard re-bakes the model to 38-39 KB, so they stay dropped and wait for a photo check
  const fDK: Front = {
    bandCut: false,
    tag: 'w-dk',
    a: A,
    b: [A[0] + U[0] * L, A[1] + U[1] * L],
    n: N,
    ownEdge: true,
    segs: [
      { // 210's Driekoningenstraat side: the warehouse wall, five axes, small windows below and broad loading windows above
        s: [0, 19.88],
        bands: [[99, C.b210]],
        wins: [
          {s: 2.85, w: 1.1, y: [1.5, 3.8], o: BARRED(3)},
          {s: 6.45, w: 1.1, y: [1.3, 3.8], o: DOOR(2.1)},
          {s: 10.25, w: 2.5, y: [0.05, 2.7], o: {...DOOR(), cols: 2}},
          {s: 10.25, w: 2.9, y: [2.85, 3.9], o: WHITE(8, 4)},
          {s: 14.45, w: 1.1, y: [0.05, 3.7], o: DOOR(2.4)},
          {s: 18.1, w: 1.4, y: [1.4, 3.6], o: BARRED(4)},
          ...cells(ax210, 0.8, [[5.7, 7.0], [8.9, 10.2]], WHITE(2, 2)),
          ...cells(ax210, 1.5, [[11.6, 12.9], [13.9, 15.1]], DARKW(2, 1)),
        ],
      },
      { // 1F-G: point gable over two bays, the stoop and door case, the three-light window under the gable
        s: [19.88, 24.45],
        bands: [[99, C.b1]],
        wins: [
          {s: 21.0, w: 1.15, y: [0.3, 1.1], o: BARRED(3)},
          {s: 21.2, w: 1.5, y: [2.1, 4.1], o: WHITE(2, 3)},
          {s: 23.6, w: 0.8, y: [1.6, 4.15], o: DOOR(1.95)},
          ...cells(c1, 1.35, [[5.0, 7.2], [7.8, 10.2]], WHITE(2, 3)),
          {s: 22.15, w: 3.2, y: [10.7, 12.0], o: {...WHITE(1, 2), colsAt: [1.1, 2.1]}},
          {s: 22.2, w: 0.95, y: [12.5, 13.6], o: WHITE(2, 1)},
        ],
      },
      { // 3: point gable, the 18th-century wooden shopfront, two bays on three storeys
        s: [24.45, 28.46],
        bands: [[99, C.b3]],
        wins: [
          {s: 25.0, w: 0.8, y: [0.05, 2.65], o: DOOR(1.95)},
          {s: 26.95, w: 2.8, y: [0.05, 2.75], o: {...DOOR(), cols: 2}},
          ...cells(c3, 1.33, [[3.8, 5.8], [6.7, 8.9]], WHITE(2, 3)),
          ...cells(c3, 1.33, [[9.8, 11.6]], WHITE(2, 2)),
          {s: 26.45, w: 0.8, y: [12.4, 13.3], o: WHITE(1, 1)},
        ],
      },
      { // 5: point gable, the 19th-century shopfront, three bays (a broad middle window) and the gable window
        s: [28.46, 33.33],
        bands: [[99, C.b5]],
        wins: [
          {s: 29.25, w: 1.0, y: [0.05, 2.9], o: DOOR(2.2)},
          {s: 31.0, w: 2.0, y: [0.05, 2.9], o: {...DOOR(2.2), cols: 2}},
          {s: 32.65, w: 0.8, y: [0.05, 2.9], o: DOOR(2.2)},
          ...cells([29.4], 0.8, [[4.5, 6.7], [7.4, 9.5]], WHITE(1, 3)),
          ...cells([31.05], 1.2, [[4.5, 6.7], [7.4, 9.5]], WHITE(2, 3)),
          ...cells([32.7], 0.7, [[4.5, 6.7], [7.4, 9.5]], WHITE(1, 3)),
          {s: 29.6, w: 0.8, y: [11.0, 12.6], o: WHITE(1, 2)},
          {s: 31.25, w: 1.4, y: [10.9, 12.7], o: WHITE(2, 2)},
          {s: 32.85, w: 0.6, y: [11.0, 12.6], o: WHITE(1, 2)},
          {s: 31.0, w: 1.0, y: [13.2, 14.3], o: WHITE(2, 1)},
        ],
      },
      { // 7-9: the five-window front, segment-headed windows, the carriage arch and the arched ground-floor window
        s: [33.33, 42.32],
        bands: [[99, C.b7]],
        wins: [
          {s: 35.35, w: 1.9, y: [1.2, 3.05], o: WHITE(3, 1), head: SEG(3.05, 0.3)},
          {s: 38.9, w: 3.0, y: [0.05, 3.3], o: {...DOOR(), cols: 2}, head: SEG(3.3, 0.5)},
          {s: 41.25, w: 0.75, y: [0.05, 3.15], o: DOOR(2.55), head: SEG(3.15, 0.15)},
          ...cells(ax7, 1.15, [[4.4, 6.1], [7.2, 9.0]], WHITE(2, 2), {spring: 0, segmental: true}).map(w => ({...w, head: SEG(w.y[1], 0.12)})),
          ...cells(ax7, 1.15, [[10.0, 11.6]], WHITE(2, 2)),
        ],
      },
      { // 11: point gable, the wooden shopfront with the arched carriage door, three bays (a broad middle one)
        s: [42.32, 46.84],
        bands: [[99, C.b3]],
        wins: [
          {s: 42.9, w: 0.75, y: [0.05, 3.1], o: DOOR(2.6)},
          {s: 45.1, w: 2.4, y: [0.05, 3.0], o: {...DOOR(), cols: 2}, head: SEG(3.0, 0.45)},
          ...cells([43.1], 0.9, [[4.2, 6.3], [7.2, 9.2]], WHITE(2, 3)),
          ...cells([44.58], 1.24, [[4.2, 6.3], [7.2, 9.2]], WHITE(2, 3)),
          ...cells([45.92], 0.64, [[4.2, 6.3], [7.2, 9.2]], WHITE(1, 3)),
          ...cells([43.1, 44.58, 45.92], 0.8, [[10.1, 11.6]], WHITE(1, 2)),
          {s: 44.58, w: 1.0, y: [12.6, 13.7], o: WHITE(2, 1)},
          {s: 44.58, w: 0.6, y: [14.4, 15.2], o: WHITE(1, 1)},
        ],
      },
      { // 13: the cornice house, its carved wooden shopfront, three windows and the broad three-light window
        s: [46.84, 51.36],
        bands: [[99, C.b13]],
        wins: [
          {s: 48.75, w: 2.5, y: [0.05, 3.5], o: {...DOOR(2.9), cols: 2}},
          {s: 50.85, w: 0.6, y: [0.1, 3.5], o: DOOR(2.9)},
          ...cells([47.8, 49.15, 50.5], 0.95, [[4.6, 6.4]], WHITE(2, 2)),
          {s: 49.0, w: 3.8, y: [7.6, 9.3], o: {...WHITE(1, 2), colsAt: [1.27, 2.53]}},
        ],
      },
      { // 15: the bell gable, the tall door case with its transom light over the stoop, the tall ground-floor window
        s: [51.36, 55.78],
        bands: [[99, C.b15]],
        wins: [
          {s: 52.1, w: 1.15, y: [0.85, 3.2], o: {...DOOR(), cols: 2}},
          {s: 52.1, w: 1.15, y: [3.3, 5.2], o: WHITE(3, 3)},
          {s: 53.7, w: 1.3, y: [1.6, 5.4], o: WHITE(3, 5)},
          {s: 53.7, w: 0.7, y: [0.1, 0.75], o: BARRED(2)},
          ...cells([52.3, 54.2], 1.3, [[6.3, 8.6], [9.2, 11.0]], WHITE(3, 4)),
        ],
      },
      { // 17 / Herengracht 201: the rustica storey, six axes of stone-dressed windows in red-brown brick
        s: [55.78, L],
        bands: [...rustica, [99, C.b201]],
        wins: [
          {s: 57.8, w: 0.4, y: [1.4, 2.8], o: BARRED(1)},
          {s: 58.8, w: 0.4, y: [1.4, 2.8], o: BARRED(1)},
          {s: 60.95, w: 0.9, y: [0.6, 2.9], o: DOOR(2.3)},
          {s: 63.2, w: 0.8, y: [1.4, 2.8], o: BARRED(2)},
          {s: 65.5, w: 1.0, y: [1.4, 2.8], o: BARRED(3)},
          ...cells([67.9, 70.4], 0.8, [[1.4, 2.8]], BARRED(2)),
          ...cells(ax201, 1.15, [[4.5, 7.5], [9.0, 11.8]], {...WHITE(2, 1), bars: [2.1]}),
          ...cells(ax201, 1.15, [[13.1, 15.2]], {...WHITE(2, 1), bars: [1.4]}),
        ],
      },
    ],
    extra: (tools, F) => {
      // ---- 210: the corner block's raised top round the corner, the stoop, wall anchors, triglyph frieze and cornice
      slab(tools, F.f, 1.65, 17.2, 3.3, 1.8, 0.45, C.b210, -0.45);
      longBand(tools, F, 0, 3.3, 17.9, 18.45, 0.06, C.stone);
      longBand(tools, F, 0, 3.3, 18.45, 19.0, 0.4, C.stone);
      longBand(tools, F, 3.3, 19.88, 16.2, 16.65, 0.06, C.stone);
      longBand(tools, F, 3.3, 19.88, 16.65, 17.2, 0.35, C.stone);
      for (let s = 0.6; s < 19.6; s += 1.0) slab(tools, F.f, s, 16.25, 0.14, 0.32, 0.08, C.stone, 0.06);
      // the side door's railed landing over the cellar louvre, its flight down towards the quay (b_20250120_0926_Track13_Sphere_00014)
      stoop(tools, F.f, {t0: 5.75, t1: 7.15, top: 1.25, depth: 1.1, flights: [{t: 5.75, dir: -1, n: 4}], stone: C.grey, rail: C.slate});
      for (const s of [4.6, 8.4, 12.4, 16.2]) for (const y of [8.1, 11.1, 13.5, 16.0]) slab(tools, F.f, s, y - 0.3, 0.07, 0.6, 0.05, C.dark, 0);
      for (const s of ax210) {
        slab(tools, F.f, s, 11.55, 1.6, 0.1, 0.12, C.stone, 0);
        slab(tools, F.f, s, 13.85, 1.6, 0.1, 0.12, C.stone, 0);
      }
      // ---- 1F-G: the stoop (BAG's 0.93 m jut), the white door case, the hoist beam
      // the landing before the door, its flight down along the front past the barred cellar window (Track13_Sphere_00013)
      stoop(tools, F.f, {t0: 23.1, t1: 24.35, top: 1.5, depth: 0.93, flights: [{t: 23.1, dir: -1, n: 5}], stone: C.grey, rail: C.slate});
      for (const s of [23.08, 24.12]) slab(tools, F.f, s, 1.5, 0.16, 2.85, 0.1, C.frame, 0);
      slab(tools, F.f, 23.6, 4.2, 1.3, 0.25, 0.14, C.frame, 0);
      slab(tools, F.f, 22.2, 14.7, 0.22, 0.22, 1.1, C.dark, 0);
      // ---- 3: the wooden shopfront's pilasters and cornice, the hoist beam
      for (const s of [24.57, 25.5, 28.35]) slab(tools, F.f, s, 0, 0.2, 2.8, 0.1, C.frame, 0);
      longBand(tools, F, 24.45, 28.46, 2.8, 3.15, 0.18, C.frame);
      slab(tools, F.f, 26.45, 13.6, 0.22, 0.22, 1.1, C.dark, 0);
      // ---- 5: the shopfront's pilasters and cornice, the hoist beam
      for (const s of [28.6, 29.9, 32.1, 33.2]) slab(tools, F.f, s, 0, 0.22, 3.0, 0.1, C.frame, 0);
      longBand(tools, F, 28.46, 33.33, 3.0, 3.5, 0.22, C.frame);
      slab(tools, F.f, 31.0, 14.6, 0.22, 0.22, 1.1, C.dark, 0);
      // ---- 7-9: the stone ledge over the ground storey, the white eaves cornice on consoles, the two carved dormers
      longBand(tools, F, 33.33, 42.32, 4.0, 4.2, 0.1, C.stone);
      longBand(tools, F, 33.33, 42.32, 12.1, 12.45, 0.35, C.stone);
      for (const s of [33.5, 35.15, 36.85, 38.55, 40.25, 41.95]) slab(tools, F.f, s, 11.6, 0.18, 0.5, 0.3, C.stone, 0);
      for (const s of [35.85, 39.55]) {
        stripDormer(tools, F, {t0: s - 0.8, t1: s + 0.8, y0: 12.45, y1: 14.0, out: -0.05, depth: 0.9, wall: C.stone, cap: C.stone, cheek: C.stone,
          lights: [{s, w: 1.0, y: [12.85, 13.8], o: WHITE(2, 2)}]});
        poly(tools, F.f, s, 14.1, [[-0.95, 0], [0.95, 0], [0.6, 0.4], [0.2, 0.6], [-0.2, 0.6], [-0.6, 0.4]], 0.25, C.stone, -0.05);
      }
      // ---- 11: the shopfront's posts and cornice, the hoist beam
      for (const s of [42.4, 43.5, 46.7]) slab(tools, F.f, s, 0, 0.2, 3.2, 0.1, C.frame, 0);
      longBand(tools, F, 42.32, 46.84, 3.2, 3.5, 0.18, C.frame);
      slab(tools, F.f, 44.58, 15.4, 0.22, 0.22, 1.1, C.dark, 0);
      // ---- 13: the carved pilasters and fascia of the wooden shopfront, the straight cornice
      for (const s of [47.15, 50.3]) slab(tools, F.f, s, 0, 0.38, 3.6, 0.14, C.frame, 0);
      longBand(tools, F, 46.84, 51.36, 3.6, 4.3, 0.18, C.frame);
      longBand(tools, F, 46.84, 51.36, 9.8, 10.15, 0.12, C.frame);
      longBand(tools, F, 46.84, 51.36, 10.15, 10.5, 0.4, C.frame);
      // ---- 15: the stoop, the white door case, the bell gable (a neck gable with a segmental crown stands in for the bell)
      // the low railed landing, its flight down west along the front; the barred cellar light beside it shows again (Track13_Sphere_00005)
      stoop(tools, F.f, {t0: 51.45, t1: 52.8, top: 0.85, depth: 1.0, flights: [{t: 51.45, dir: -1, n: 3}], stone: C.grey, rail: C.slate});
      for (const s of [51.45, 52.75]) slab(tools, F.f, s, 0.85, 0.14, 4.6, 0.1, C.frame, 0);
      slab(tools, F.f, 52.1, 5.3, 1.5, 0.2, 0.12, C.frame, 0);
      neckGable(tools, F.f, {x0: 51.5, x1: 55.65, axis: 53.55, neckHalf: 1.2, shoulderY: 11.5, clawTopY: 12.7,
        corniceY: 14.2, corniceH: 0.2, corniceHalf: 1.35, apexY: 15.0, crown: 'segment', thick: 0.4, footScroll: false},
      {wall: C.b15, trim: C.stone, neck: C.b15});
      slab(tools, F.f, 53.55, 12.15, 0.95, 1.3, 0.06, C.frame, 0);
      slab(tools, F.f, 53.55, 12.25, 0.75, 1.1, 0.04, C.dark, 0.06);
      slab(tools, F.f, 53.55, 14.4, 0.2, 0.2, 1.0, C.dark, 0);
      // ---- 201: the rustica courses, the cordon, stone window dressings, the bracketed eaves cornice, dormers and chimneys
      longBand(tools, F, 55.78, 72.75, 4.0, 4.3, 0.2, C.grey);
      for (const s of ax201) for (const [y0, y1] of [[4.5, 7.5], [9.0, 11.8], [13.1, 15.2]] as const) {
        slab(tools, F.f, s, y1, 1.6, 0.35, 0.1, C.grey, 0);
        slab(tools, F.f, s, y0 - 0.12, 1.5, 0.12, 0.14, C.grey, 0);
      }
      for (const y of [8.0, 12.2]) longBand(tools, F, 55.78, 72.75, y, y + 0.15, 0.05, C.grey);
      longBand(tools, F, 55.78, 72.75, 15.9, 16.3, 0.15, C.grey);
      for (let s = 56.2; s < 72.5; s += 0.82) slab(tools, F.f, s, 16.4, 0.22, 1.8, 0.6, C.grey, 0);
      longBand(tools, F, 55.78, 72.75, 18.2, 18.9, 0.9, C.grey);
      for (const s of [60.45, 68.0]) {
        stripDormer(tools, F, {t0: s - 1.0, t1: s + 1.0, y0: 18.4, y1: 20.3, out: -0.05, depth: 1.3, wall: C.b201, cap: C.grey, cheek: C.b201,
          lights: [{s, w: 1.1, y: [18.95, 20.05], o: WHITE(2, 2)}]});
        poly(tools, F.f, s, 20.42, [[-1.15, 0], [1.15, 0], [0.12, 1.0], [0, 1.4], [-0.12, 1.0]], 0.3, C.grey, -0.05);
      }
      for (const s of [59.0, 69.6]) for (const o of [-4.8, -8.4]) slab(tools, F.f, s, 21.5, 1.0, 3.4, 1.0, C.b201, o);
    },
  };

  // ---- the Singel (s from 214's south corner, north to the Driekoningenstraat corner) --------------------------------------
  const c214 = [1.07, 2.72, 4.47];
  const c212 = [6.72, 8.57, 10.47];
  const side210 = [12.42, 16.28];
  const fS: Front = {
    bandCut: false, // as w-dk: its rustica openings wait for a photo check (lane model-fixes-20261212)
    tag: 'w-singel',
    a: AS,
    b: [AS[0] + US[0] * LS, AS[1] + US[1] * LS],
    n: NS,
    ownEdge: true,
    segs: [
      { // 214: the hardstone ground storey with three segment-headed entrances, three axes of T-sashes
        s: [0, 5.54],
        bands: [[2.6, C.grey], [99, C.b13]],
        wins: [
          {s: c214[0], w: 0.95, y: [0.05, 2.4], o: DOOR(1.9), head: SEG(2.4, 0.15)},
          {s: c214[1], w: 1.7, y: [0.05, 2.45], o: {...DOOR(), cols: 2}, head: SEG(2.45, 0.2)},
          {s: c214[2], w: 0.95, y: [0.05, 2.4], o: DOOR(1.9), head: SEG(2.4, 0.15)},
          ...cells(c214, 1.1, [[2.9, 5.3], [6.7, 8.9], [10.0, 12.2]], {...WHITE(2, 1), bars: [1.6]}).map(w => ({...w, head: SEG(w.y[1], 0.12)})),
        ],
      },
      { // 212: the round-headed door in its carved surround, two tall ground-floor windows, three axes
        s: [5.54, 11.34],
        bands: [[99, C.b212]],
        wins: [
          {s: c212[0], w: 0.85, y: [0.3, 3.4], o: DOOR(2.5), head: SEG(3.4, 0.4)},
          {s: 8.47, w: 1.1, y: [0.6, 3.7], o: WHITE(2, 3)},
          {s: 10.32, w: 1.0, y: [0.6, 3.7], o: WHITE(2, 3)},
          ...cells(c212, 1.15, [[5.3, 7.1], [8.1, 9.8]], WHITE(2, 2)),
          ...cells(c212, 1.15, [[11.1, 12.5]], WHITE(2, 2)),
        ],
      },
      { // 210: the warehouse front, the blocked ground storey with two arched doorways, the loading column between two axes
        s: [11.34, LS],
        bands: [[4.0, C.grey], [99, C.b210]],
        wins: [
          {s: 12.7, w: 1.4, y: [0.05, 3.5], o: {...DOOR(2.6), cols: 2}, head: SEG(3.5, 0.6)},
          {s: 15.5, w: 1.4, y: [0.05, 3.5], o: {...DOOR(2.6), cols: 2}, head: SEG(3.5, 0.6)},
          ...cells(side210, 0.9, [[4.4, 5.6], [7.3, 8.6], [10.5, 11.7], [13.3, 14.5], [15.7, 16.7]], WHITE(2, 2)),
          ...cells([14.35], 1.3, [[4.2, 6.3], [7.2, 9.3], [10.2, 12.2], [13.1, 15.0], [15.6, 16.9]], DARKW(2, 1)),
        ],
      },
    ],
    extra: (tools, F) => {
      // ---- 214: the base's top moulding, the entablature on four consoles, the roof balustrade, the dormer with hoist beam
      longBand(tools, F, 0, 5.54, 2.55, 2.75, 0.12, C.grey);
      longBand(tools, F, 0, 5.54, 12.6, 13.6, 0.06, C.stone);
      for (const s of [0.25, 1.9, 3.6, 5.3]) slab(tools, F.f, s, 13.0, 0.25, 0.75, 0.35, C.stone, 0);
      longBand(tools, F, 0, 5.54, 13.75, 14.3, 0.5, C.stone);
      longBand(tools, F, 0.1, 5.44, 14.3, 14.42, 0.3, C.stone);
      longBand(tools, F, 0.1, 5.44, 14.95, 15.1, 0.3, C.stone);
      for (let s = 0.35; s < 5.3; s += 0.32) slab(tools, F.f, s, 14.42, 0.1, 0.53, 0.14, C.stone, 0.08);
      stripDormer(tools, F, {t0: 1.9, t1: 3.55, y0: 14.3, y1: 16.3, out: -0.6, depth: 1.4, wall: C.stone, cap: C.stone, cheek: C.stone,
        lights: [{s: 2.72, w: 0.9, y: [14.6, 15.95], o: WHITE(2, 2), head: SEG(15.95, 0.2)}]});
      poly(tools, F.f, 2.72, 16.4, [[-1.0, 0], [1.0, 0], [0, 0.55]], 0.3, C.stone, -0.6);
      // ---- 212: the carved door surround, the white cornice, the sandstone neck top with its window and pediment
      for (const k of [-1, 1]) slab(tools, F.f, c212[0] + k * 0.56, 0.3, 0.26, 3.4, 0.1, C.stone, 0);
      slab(tools, F.f, c212[0], 3.45, 1.4, 1.15, 0.12, C.stone, 0);
      longBand(tools, F, 5.54, 11.34, 13.0, 13.6, 0.3, C.stone);
      scrollNeckGable(tools, F.f, {x0: 5.6, x1: 11.28, axis: 8.57, neckHalf: 1.2, shoulderY: 13.6, clawTopY: 15.6, corniceY: 16.1, corniceH: 0.24, corniceHalf: 1.45, apexY: 17.05, crown: 'triangle', thick: 0.45},
        {flush: true, brick: C.stone, stone: C.stone, frame: C.frame, footY: 13.55, scroll: 0.34, wingTop: 0.24, crest: {kind: 'palmette', h: 0.35}, lights: [{s: 8.57, w: 1.0, y: [14.2, 15.45], cols: 2, rows: 2, sill: C.stone}]});
      // ---- 210: the canopy over the doorways, lintels of the loading column, the triglyph frieze and cornice
      awning(tools, F.f, 14.1, 3.55, 5.9, 0.25, 1.0, C.frame);
      for (const y of [6.3, 9.3, 12.2, 15.0]) slab(tools, F.f, 14.35, y, 1.6, 0.25, 0.1, C.stone, 0);
      longBand(tools, F, 11.34, LS, 17.75, 18.4, 0.06, C.stone);
      for (let s = 11.6; s < 17.3; s += 0.9) slab(tools, F.f, s, 17.8, 0.16, 0.55, 0.06, C.stone, 0.06);
      longBand(tools, F, 11.34, LS, 18.4, 19.0, 0.45, C.stone);
      slab(tools, F.f, 14.4, 17.2, 6.1, 1.8, 0.45, C.b210, -0.45);
    },
  };

  // ---- the Herengracht front of 201 (s from the Driekoningenstraat corner, south) -------------------------------------------
  const cH = [1.88, 3.88, 5.83, 7.88, 9.88];
  const fH: Front = {
    bandCut: false, // as w-dk: its rustica openings wait for a photo check (lane model-fixes-20261212)
    tag: 'w-heren',
    a: AH,
    b: [AH[0] + UH[0] * LH, AH[1] + UH[1] * LH],
    n: NH,
    ownEdge: true,
    segs: [{
      s: [0, LH],
      bands: [...rustica, [99, C.b201]],
      wins: [
        {s: 2.68, w: 0.75, y: [1.7, 3.0], o: BARRED(2)},
        {s: 3.78, w: 0.75, y: [1.7, 3.0], o: BARRED(2)},
        {s: 8.48, w: 1.55, y: [0.9, 3.0], o: {...DOOR(2.2), cols: 2}},
        {s: 10.73, w: 0.4, y: [1.9, 2.8], o: BARRED(1)},
        ...cells(cH, 1.3, [[9.2, 11.8]], {...WHITE(2, 1), bars: [1.7]}),
        ...cells(cH, 1.3, [[13.1, 15.2]], {...WHITE(2, 1), bars: [1.4]}),
      ],
    }],
    extra: (tools, F) => {
      slab(tools, F.f, 8.48, 0, 2.2, 0.9, 1.0, C.grey, 0);
      // the erker on four consoles: stone mullions, a sill panel and a head band round recessed glass
      for (const s of [1.28, 4.88, 6.78, 10.18]) slab(tools, F.f, s, 3.3, 0.45, 0.7, 0.55, C.grey, 0);
      slab(tools, F.f, 5.78, 4.0, 9.4, 1.0, 0.65, C.grey, 0);
      slab(tools, F.f, 5.78, 8.3, 9.4, 0.4, 0.7, C.grey, 0);
      for (const s of [1.3, 3.2, 5.15, 7.1, 9.05, 10.26]) slab(tools, F.f, s, 5.0, s === 1.3 || s === 10.26 ? 0.4 : 0.45, 3.3, 0.65, C.grey, 0);
      for (const [s, w] of [[2.25, 1.5], [4.18, 1.5], [6.13, 1.5], [8.08, 1.5], [9.66, 0.8]] as const) {
        slab(tools, F.f, s, 5.0, w, 3.3, 0.45, 'glass', 0);
        slab(tools, F.f, s, 7.25, w, 0.08, 0.5, C.frame, 0);
      }
      for (const s of cH) {
        slab(tools, F.f, s, 11.8, 1.7, 0.4, 0.1, C.grey, 0);
        slab(tools, F.f, s, 15.2, 1.7, 0.4, 0.1, C.grey, 0);
        slab(tools, F.f, s, 12.98, 1.5, 0.12, 0.14, C.grey, 0);
      }
      for (const s of [2.88, 4.85, 6.85, 8.88]) slab(tools, F.f, s, 9.2, 0.55, 6.0, 0.1, C.grey, 0);
      longBand(tools, F, 0, LH, 8.7, 8.95, 0.12, C.grey);
      longBand(tools, F, 0, LH, 15.9, 16.3, 0.15, C.grey);
      for (let s = 0.4; s < 11.5; s += 0.82) slab(tools, F.f, s, 16.4, 0.22, 1.8, 0.6, C.grey, 0);
      longBand(tools, F, 0, LH, 18.2, 18.9, 0.9, C.grey);
      for (const s of [3.9, 7.9]) {
        stripDormer(tools, F, {t0: s - 0.9, t1: s + 0.9, y0: 18.4, y1: 20.2, out: -0.05, depth: 1.3, wall: C.b201, cap: C.grey, cheek: C.b201,
          lights: [{s, w: 1.0, y: [18.95, 19.95], o: WHITE(2, 2)}]});
        poly(tools, F.f, s, 20.32, [[-1.05, 0], [1.05, 0], [0.12, 1.0], [0, 1.4], [-0.12, 1.0]], 0.3, C.grey, -0.05);
      }
    },
  };

  // unmeasured walls (side walls above lower neighbours, backs) take their own house's brick
  const brickOf = [C.b210, C.b212, C.b13, C.b1, C.b3, C.b5, C.b7, C.b3, C.b13, C.b15, C.b201];
  const inside = (p: P2, r: number[][]) => {
    let c = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
    }
    return c;
  };
  const wallOf = (w: {n: P2; cx: number; cz: number}): Col => {
    const p: P2 = [w.cx - w.n[0] * 0.25, w.cz - w.n[1] * 0.25];
    const k = raw0.nativeRings.findIndex(r => inside(p, r));
    return k >= 0 ? brickOf[k] : C.b201;
  };
  const fronts = [fDK, fS, fH];
  const onFront = (w: {n: P2; cx: number; cz: number}) => fronts.some(F =>
    w.n[0] * F.n[0] + w.n[1] * F.n[1] > (F.facing ?? 0.95) && Math.abs((w.cx - F.a[0]) * F.n[0] + (w.cz - F.a[1]) * F.n[1]) < 0.5);
  // houseShells splits a front wall at its neighbours' roof corners: an opening across such a split is cut on both pieces
  for (const F of fronts) for (const seg of F.segs) seg.wins = seg.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.b201,
    roof: C.slate,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.b201,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    plain: w => partyWall(w) || !onFront(w) || w.len < 1.0,
    wallFor: w => wallOf(w),
  });
  // the dormer faces `stripDormer` opens in the fronts' `extra` are queued after buildHandBlock's own flush: emit them here
  flushFaces(b);
}
