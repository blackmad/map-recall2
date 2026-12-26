import type {BuildingTools} from './cultural-builders';
import {archSlab, disc, poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, retailBay, squareFrontTops, type FrontTop, type Win} from './hand-block-kit';
import {houseShells, isParty, type HouseShell} from './canal-ensemble-kit';
import type {BellCrestSpec} from './shell-gable-fit';
import {rollaagBand} from './shell-gable-fit';
import {bellGable, scrollNeckGable} from './canal-gables';
import {steppedGable} from '../../src/canalRecall/landmarks/steppedGable';
import {bell, cells, cornice, dateStone, dormer, faceWindow, footScroll, front, gableEndsOn, line, nearestRing, onFront, pair, proud,
  stripesBetween, windowKinds, type Line} from './canal-monument-row-kit';
import source from './kromme-waal-9-38-footprints.json';

/**
 * Kromme Waal 9-38 (monument ensemble 7, Geldersekade / Prins Hendrikkade, row 3; lane mon-geldersekade-20261212): the
 * twenty-seven monuments on the Kromme Waal facing the Waalseilandsgracht, 9-27 along the straight quay (bearing 104), 28-34
 * past the bend (bearing 70) and 38 on its own beyond the houses that are not listed (35-37). Every front measured on
 * rectified across-water panoramas of 2021-01-25, leaf-off (TMX7316010203-001981 _000511 to _000526, 28-45 m out, 50 px/m),
 * with 9-11 from b_20250108_1041_Track11_Sphere_00057 and 2025 quay panoramas for 20, 23, 33 and 38 (recording_2025-06-30_
 * 05-16-46_01930, _01934, _01947; b_20250108_1349_Track12_Sphere_00016; their vertical scale ~0.88, read against 3DBAG):
 *  - 9 (rm 6199, "1879, neorenaissance"): the stepped gable over two bays, white bands, yellow-filled relieving arches, the
 *    wooden shop front;
 *  - 10 (rm 6210, "17e eeuws, lijst 19e eeuw"): three storeys under a white lijst and its dormer, the white pui;
 *  - 11 (rm 6200, "consoles"): the stuccoed cornice with its raised, arched middle light, the white pui;
 *  - 12, 14 (rm 6211, 6212): the white cornices on consoles, 12's two bays over five storeys;
 *  - 13 (rm 6201, "1723, dakkapel"): the white dormer with scroll sides over the lijst, the shop under its white cornice;
 *  - 15, 16 (rm 6202, 6213): bells with white rims and claws, 16's over the right-hand bays of its wide front;
 *  - 17 (rm 6203, "oeils-de-boeuf, gevelsteen"): the neck gable with the two round lights beside it, the stone under it;
 *  - 18, 19, 27 (rm 6214, 6204, 6206): neck gables with segmental crowns and white claws;
 *  - 20 (rm 6215, "1682, deuromlijsting"): the spout gable over the loading-door column with its blue shutters, the
 *    MDCLXXXII band, the white cartouches, the door surround;
 *  - 21 (municipal monument, Baanders 1901): the lijst front with white blocks, its mansard and dormer, the forward bay;
 *  - 22, 23, 24, 26, 29, 30 (rm 6216, 6205, 6217, 6218, 6207, 6220) and 25: lijst houses, 22 and 25 painted black, 24 under its
 *    red pantiles, 25 with the two oculi beside its arched middle light;
 *  - 28 (rm 6219): the spout gable with its white cap;
 *  - 31 (rm 6208): the black bell with large white claws over the white pui;
 *  - 32: the lijst under a mansard with dormers, white keystones;
 *  - 33 (rm 6209, "1745"): the spout gable with its white feet and cap, the date stone (`dateStone`, new: the register's
 *    1745; the panorama is not sharp enough to read the figures);
 *  - 34 (rm 6221, "pakhuis, waarschijnlijk 1745"): the warehouse's round-headed loading doors over five floors with their red
 *    shutters (`roundTop` leaves, new), the hoist hood;
 *  - 38 (rm 6222, "huisje, XVII / XVIII"): the small bell over the café.
 * Shops (live retail, 2D sweep 2026-12-17): 9's wooden shop front, 10's two shop windows and 12's are open retail bays,
 * their puis kept; the other shop windows have no live shop and stay glazed.
 * Roofs: houseShells per pand (gabled houses with the ridge running back, lijst houses with a saddle along the quay), the
 * gabled fronts squared to the foot of their tops (squareFrontTops, keepRoof). Frame: the anchor is 21, the middle house.
 * Not drawn: shop signs, awnings and houseboats (temporary), wall anchors, the carving of 15's bell, 11's stucco panels and
 * 20's cartouche texts (plain panels), the consoles (plain blocks).
 */
const C = {
  black: 'concrete', brick: 'brick', dark2: 'bronze', light: 'pink', orange: 'copper', red2: 'greyBrick', d34: 'blue', pantile: 'white',
  white: 'stone', wood: 'ochre', tymp: 'gold', shutterRed: 'red', shutterBlue: 'green', frame: 'frame', dark: 'dark', slate: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; groundsNAP: number[]};
const {SASH, DOOR, SHOP} = windowKinds(C.frame, C.dark);
const FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const st = (L: Line) => ({a: L.A, n: L.N});
const round = (y1: number, w: number) => ({head: {spring: y1 - w / 2, segmental: true}});

export function buildKrommeWaal938(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const rings = raw0.nativeRings;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => [p[0], p[1] < 0.35 ? 0 : p[1], p[2]]))}));
  // panden 0-26: 21 9 10 11 12 13 14 15 16 17 18 19 20 22 23 24 25 26 27 28 29 30 31 32 33 34 38; each front on its own BAG edge
  const L: Record<string, Line> = {
    k9: line([19.56, -61.80], [20.67, -66.51]), k10: line([18.36, -56.64], [19.60, -61.61]), k11: line([17.42, -51.98], [18.46, -56.61]),
    k12: line([15.99, -46.93], [17.42, -51.98]), k13: line([14.61, -41.38], [15.99, -46.93]), k14: line([13.06, -35.03], [14.53, -41.10]),
    k15: line([11.76, -29.54], [13.03, -34.92]), k16: line([10.19, -23.00], [11.78, -29.36]), k17: line([8.95, -18.19], [9.96, -22.08]),
    k18: line([7.94, -13.82], [8.94, -17.77]), k19: line([6.24, -7.06], [7.61, -12.56]), k20: line([4.53, -0.60], [6.13, -6.85]),
    k21: line([2.95, 5.87], [3.96, 1.76]), k21b: line([5.12, 2.05], [5.70, -0.30]), k22: line([1.32, 12.28], [2.86, 6.02]),
    k23: line([0.19, 16.89], [1.30, 12.35]), k24: line([-0.82, 21.18], [0.19, 16.89]), k25: line([-2.10, 26.39], [-0.83, 21.21]),
    k26: line([-3.26, 31.01], [-2.10, 26.39]), k27: line([-4.76, 38.11], [-3.67, 32.76]), k28: line([-2.03, 45.61], [-4.77, 38.44]),
    k29: line([0.67, 53.00], [-1.96, 45.84]), k30: line([3.65, 60.64], [0.82, 53.35]), k31: line([6.00, 67.08], [3.78, 61.06]),
    k32: line([8.44, 73.16], [6.06, 67.06]), k33: line([12.53, 83.79], [10.03, 77.29]), k34: line([15.36, 91.94], [12.53, 83.79]),
    k38: line([25.85, 120.56], [24.15, 115.87]),
  };
  const order = ['k21', 'k9', 'k10', 'k11', 'k12', 'k13', 'k14', 'k15', 'k16', 'k17', 'k18', 'k19', 'k20', 'k22', 'k23', 'k24', 'k25',
    'k26', 'k27', 'k28', 'k29', 'k30', 'k31', 'k32', 'k33', 'k34', 'k38'];
  // shells: [eaves, ridge, gabled (ridge running back from the front), run]
  const shell: [number, number, boolean, number?][] = [
    [12.6, 14.8, false, 1.0], [12.8, 16.1, true], [9.8, 13.4, false], [13.4, 17.2, false], [15.5, 16.0, false, 1], [13.4, 16.0, false],
    [14.8, 15.1, false, 1], [12.1, 14.1, true], [12.9, 15.2, true], [10.8, 14.4, true], [10.0, 12.6, true], [12.2, 15.6, true],
    [14.2, 17.9, true], [14.8, 16.8, false], [14.3, 15.5, false], [14.4, 16.5, false], [12.8, 13.0, false, 1], [10.5, 14.2, false],
    [12.0, 15.0, true], [11.3, 15.2, true], [14.4, 14.6, false, 1], [12.9, 14.2, false], [9.4, 13.0, true], [10.9, 13.8, false, 1.5],
    [16.2, 19.6, true], [16.0, 19.4, true], [9.1, 11.8, true],
  ];
  const houses: Record<number, HouseShell> = {};
  shell.forEach(([eaves, ridge, across, run], i) => {
    houses[i] = {street: st(L[order[i]]), depth: 10, eaves, ridge, rear: Math.max(6, eaves - 3), ...(across ? {across: true, acrossOnFront: true} : {}), ...(run ? {run} : {})};
  });
  const shells = houseShells(feet, raw0.surfacePand, rings, st(L.k21), houses);
  const partyWall = isParty(shells.party);
  // party walls drawn by both houses where BAG leaves their outlines 2-3 cm apart (15 and 16): the lower of each pair steps
  // 4 cm back into its own house, so the two faces never sit within the audit's coplanar band
  const centre = (r: number[][]) => [r.reduce((m, p) => m + p[0], 0) / r.length, r.reduce((m, p) => m + p[1], 0) / r.length];
  const walls = shells.surfaces.map((sf, i) => ({sf, i, pand: shells.pands[i]})).filter(w => w.sf.type === 'WallSurface');
  for (const w of walls) {
    const r = w.sf.rings[0], [x0, , z0] = r[0], far = r.reduce((q, p) => (Math.hypot(p[0] - x0, p[2] - z0) > Math.hypot(q[0] - x0, q[2] - z0) ? p : q), r[0]);
    const len = Math.hypot(far[0] - x0, far[2] - z0); if (len < 1) continue;
    const u = [(far[0] - x0) / len, (far[2] - z0) / len], n = [-u[1], u[0]];
    const top = Math.max(...r.map(p => p[1]));
    const twin = walls.find(o => o.pand !== w.pand && Math.max(...o.sf.rings[0].map(p => p[1])) >= top && o.sf.rings[0].every(p => {
      const dx = p[0] - x0, dz = p[2] - z0, t = dx * u[0] + dz * u[1];
      return Math.abs(dx * n[0] + dz * n[1]) < 0.05 && t > -0.5 && t < len + 0.5;
    }));
    if (!twin) continue;
    const [cx, cz] = centre(rings[w.pand]), side = Math.sign((cx - x0) * n[0] + (cz - z0) * n[1]) || 1;
    shells.surfaces[w.i] = {...w.sf, rings: w.sf.rings.map(q => q.map(p => [p[0] + n[0] * 0.04 * side, p[1], p[2] + n[1] * 0.04 * side]))};
  }
  // every bell, neck and stepped top stands on a level wall: the fronts squared to its foot
  const tops: [string, number][] = [['k9', 12.8], ['k15', 12.1], ['k16', 12.9], ['k17', 9.95], ['k18', 9.6], ['k19', 11.95], ['k27', 12.0],
    ['k31', 9.4], ['k38', 9.1]];
  let surfaces = shells.surfaces;
  for (const [k, top] of tops) {
    const run: FrontTop = {s0: -0.05, s1: L[k].L + 0.05, top, keepRoof: true};
    surfaces = squareFrontTops(surfaces, {a: L[k].A, b: [L[k].A[0] + L[k].U[0] * L[k].L, L[k].A[1] + L[k].U[1] * L[k].L]}, [run]);
  }
  const pandOf = (s: Surface) => { const r = s.rings[0]; return nearestRing(rings, r.reduce((m, p) => m + p[0], 0) / r.length, r.reduce((m, p) => m + p[2], 0) / r.length); };
  const surfPand = surfaces.length === shells.pands.length ? shells.pands : surfaces.map(s => pandOf(s as Surface));
  const src = {...raw0, surfaces, surfacePand: surfPand};

  const hoist = (t: BuildingTools, F: FR, s: number, y: number) => drawHoistBeam(t, F, s, y, {c: C.white, reach: 0.8, out: 0.05, hood: {pitch: 40, half: 0.26}});
  const crest = (t: BuildingTools, F: FR, g: BellCrestSpec, wall: Col, openings?: {s: number; w: number; y: [number, number]}[]) =>
    bell(t, F, g, wall, {openings, rollaag: {width: 0.14, colour: C.white}});
  // a spout gable's white coping over the shell's pointed front, from the eaves at both ends to the apex
  const coping = (t: BuildingTools, F: FR, eaves: number, apex: number, axis = F.len / 2, width = 0.16) =>
    rollaagBand(t, F.f, [[0, eaves], [F.len, eaves], [axis, apex]], {width, colour: C.white, out: 0.02});
  const consoles = (t: BuildingTools, F: FR, y: number, n: number, h = 0.45) => {
    for (let i = 0; i < n; i++) slab(t, F.f, 0.2 + (F.len - 0.4) * i / (n - 1), y - h, 0.2, h, 0.3, C.white, 0.06);
  };

  // ---- 9: the 1879 stepped gable --------------------------------------------------------------------------------------------
  const w9: Win[] = [...cells([1.45, 3.4], 1.05, [pair(4.0, 6.6), pair(8.2, 10.3)], SASH(2, 3)), retailBay(2.42, 4.2, [0.3, 3.0]),
    at(2.42, 0.95, [11.9, 12.7], SASH(2, 1))];
  const g9 = steppedGable({width: L.k9.L, y0: 11.6, stepsPerSide: 3, rise: [1.2, 0.85, 0.85, 1.1], run: 0.55});
  const f9 = front('w01-104', L.k9, [[3.4, C.wood], [99, C.orange]], w9, (t, F) => {
    // the lowest tier is the front itself, squared at its top (12.8)
    for (const tr of g9.tiers.slice(1)) slab(t, F.f, F.len / 2 + (tr.t0 + tr.t1) / 2, tr.y0, tr.t1 - tr.t0, tr.y1 - tr.y0, 0.35, C.orange, -0.3);
    for (const cp of g9.copings) slab(t, F.f, F.len / 2 + (cp.t0 + cp.t1) / 2, cp.y, cp.t1 - cp.t0, cp.h, 0.45, C.white, -0.35);
    slab(t, F.f, F.len / 2, g9.top, 0.22, 0.8, 0.22, C.white, -0.1);
    for (const s of [1.45, 3.4]) for (const y of [6.65, 10.35]) archSlab(t, F.f, s, y, 1.2, 0.6, 0.05, C.tymp, 0);
    stripesBetween(t, F, [[3.5, 3.65], [5.2, 5.32], [7.3, 7.45], [8.9, 9.02], [11.0, 11.12]], w9, C.white);
    longBand(t, F, 0, F.len, 3.05, 3.4, 0.12, C.wood);
  });

  // ---- 10: three storeys under the white lijst, the dormer -----------------------------------------------------------------
  const f10 = front('w01-104', L.k10, [[3.1, C.white], [99, C.orange]], [
    ...cells([1.0, 2.55, 4.15], 1.0, [pair(3.8, 5.4)], SASH(2, 2)), ...cells([1.0, 2.55, 4.15], 1.0, [pair(6.4, 8.2)], SASH(2, 3)),
    retailBay(1.15, 1.5, [0.4, 2.7]), at(2.55, 0.9, [0.1, 2.7], DOOR(2.1)), retailBay(3.95, 1.5, [0.4, 2.7]),
  ], (t, F) => {
    cornice(t, F, 8.8, 9.45, 0.3, 0.35, C.white);
    dormer(t, F, 2.55, 9.8, 1.5, 1.35, C.white, FD, 1.2);
  });

  // ---- 11: the stuccoed cornice with its arched middle light -------------------------------------------------------------------
  const f11 = front('w01-104', L.k11, [[3.0, C.white], [99, C.orange]], [
    ...cells([0.85, 2.37, 3.9], 1.0, [pair(3.6, 5.2)], SASH(2, 2)), ...cells([0.85, 2.37, 3.9], 1.0, [pair(6.6, 8.2), pair(9.4, 11.0)], SASH(2, 3)),
    at(1.7, 3.0, [0.3, 2.8], SHOP(3)), at(3.9, 0.9, [0.1, 2.8], DOOR(2.2)),
  ], (t, F) => {
    cornice(t, F, 12.0, 12.9, 0.35, 0.4, C.white);
    slab(t, F.f, 2.37, 13.25, 1.7, 0.6, 0.4, C.white, -0.2);
    archSlab(t, F.f, 2.37, 13.25, 1.7, 1.45, 0.3, C.white, -0.1);
    archSlab(t, F.f, 2.37, 13.35, 0.9, 1.1, 0.06, C.dark, 0.2);
  });

  // ---- 12: two bays over five storeys under the cornice on consoles ------------------------------------------------------------
  const f12 = front('w01-104', L.k12, [[3.9, C.white], [99, C.dark2]], [
    ...cells([1.6, 3.7], 1.3, [pair(4.5, 6.6), pair(7.2, 9.3), pair(9.8, 11.3), pair(11.9, 13.4)], SASH(2, 3)),
    retailBay(1.33, 2.22, [0.3, 3.5]), retailBay(3.38, 0.66, [0.3, 3.5]), at(4.2, 0.76, [0.1, 3.5], DOOR(2.7)),
  ], (t, F) => {
    cornice(t, F, 14.1, 15.0, 0.45, 0.45, C.white);
    consoles(t, F, 15.0, 4);
  });

  // ---- 13: the dormer of 1723 over the lijst, the shop under its white cornice ---------------------------------------------------
  const f13 = front('w01-104', L.k13, [[5.1, C.white], [99, C.dark2]], [
    ...cells([0.9, 2.8, 4.7], 1.1, [pair(5.7, 7.5), pair(8.2, 9.7), pair(10.6, 12.1)], SASH(2, 3)),
    at(1.8, 2.6, [0.5, 4.4], SHOP(3)), at(4.6, 0.95, [0.1, 4.4], DOOR(3.3)),
  ], (t, F) => {
    cornice(t, F, 4.8, 5.1, 0.15, 0.25, C.white);
    cornice(t, F, 12.6, 13.1, 0.3, 0.35, C.white);
    dormer(t, F, 2.8, 13.4, 2.2, 2.0, C.white, FD, 1.0);
    footScroll(t, F, 1.55, 13.4, 0.5, 0.7, C.white, 0.1);
    footScroll(t, F, 4.05, 13.4, 0.5, 0.7, C.white, 0.1);
  });

  // ---- 14: the cornice on consoles over three bays ----------------------------------------------------------------------------
  const f14 = front('w01-104', L.k14, [[0.6, C.white], [99, C.light]], [
    ...cells([1.3, 3.2, 5.1], 1.3, [pair(4.5, 6.9), pair(7.7, 10.2), pair(11.0, 12.6)], SASH(2, 3)),
    ...cells([1.3, 5.1], 1.3, [pair(1.1, 3.6)], SASH(2, 3)), at(3.2, 1.1, [0.6, 3.6], DOOR(2.8)),
  ], (t, F) => {
    cornice(t, F, 13.1, 14.3, 0.5, 0.45, C.white);
    consoles(t, F, 14.3, 5, 0.6);
  });

  // ---- 15: the carved bell ------------------------------------------------------------------------------------------------------
  const g15: BellCrestSpec = {axis: 2.77, half: 2.77, neckHalf: 1.0, footY: 12.1, shoulderY: 14.3, neckTopY: 15.0, headRise: 0.7};
  const f15 = front('w01-104', L.k15, [[4.3, C.white], [99, C.light]], [
    ...cells([1.2, 2.77, 4.35], 1.15, [pair(4.8, 6.9), pair(7.6, 9.4), pair(10.0, 11.5)], SASH(2, 3)),
    at(1.2, 1.0, [0.3, 3.9], DOOR(3.0)), ...cells([2.77, 4.35], 1.15, [pair(1.5, 3.8)], SASH(2, 3)),
  ], (t, F) => {
    cornice(t, F, 3.95, 4.3, 0.15, 0.25, C.white);
    crest(t, F, g15, C.light);
    faceWindow(t, F, 2.77, 12.3, 0.9, 1.0, 0.05, FD);
    footScroll(t, F, 0.35, 12.1, 0.55, 0.6, C.white);
    footScroll(t, F, F.len - 0.35, 12.1, 0.55, 0.6, C.white);
    hoist(t, F, 2.77, 14.4);
  });

  // ---- 16: the bell over the right of the wide front --------------------------------------------------------------------------
  const g16: BellCrestSpec = {axis: 4.1, half: 2.45, neckHalf: 0.9, footY: 12.9, shoulderY: 14.6, neckTopY: 14.8, headRise: 0.7};
  const f16 = front('w01-104', L.k16, [[4.7, C.white], [99, C.brick]], [
    ...cells([2.5, 4.1, 5.7], 1.15, [pair(5.4, 7.5), pair(8.2, 10.0), pair(11.1, 12.7)], SASH(2, 3)),
    at(0.8, 0.9, [0.1, 3.6], DOOR(2.8)), at(3.3, 2.2, [0.6, 4.3], SHOP(3)), at(5.3, 1.0, [0.1, 4.3], DOOR(3.2), round(4.3, 1.0)),
  ], (t, F) => {
    cornice(t, F, 4.4, 4.7, 0.15, 0.25, C.white);
    crest(t, F, g16, C.brick);
    faceWindow(t, F, 4.1, 13.0, 0.8, 0.85, 0.05, FD);
    footScroll(t, F, 1.95, 12.9, 0.5, 0.55, C.white);
    footScroll(t, F, F.len - 0.3, 12.9, 0.5, 0.55, C.white);
    hoist(t, F, 4.1, 14.5);
  });

  // ---- 17: the neck gable with its oeils-de-boeuf and gable stone ------------------------------------------------------------------
  const f17 = front('w01-104', L.k17, [[4.5, C.white], [99, C.brick]], [
    at(0.6, 0.65, [7.9, 9.3], SASH(1, 3)), at(1.94, 0.95, [7.9, 9.3], SASH(2, 3)), at(3.3, 0.65, [7.9, 9.3], SASH(1, 3)),
    ...cells([1.06, 3.2], 1.1, [pair(5.2, 6.8)], SASH(2, 3)),
    at(0.55, 0.7, [0.1, 3.4], DOOR(2.6)), at(1.6, 0.8, [1.2, 3.6], SHOP(1)), at(2.7, 0.8, [0.1, 3.4], DOOR(2.6)), at(3.5, 0.55, [1.2, 3.6], SHOP(1)),
  ], (t, F) => {
    cornice(t, F, 4.2, 4.5, 0.15, 0.25, C.white);
    scrollNeckGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: 2.0, neckHalf: 1.15, shoulderY: 10.8, clawTopY: 13.6, corniceY: 14.1, corniceH: 0.22, corniceHalf: 1.33, apexY: 15.0, crown: 'segment', thick: 0.45},
      {flush: true, brick: C.brick, stone: C.white, frame: C.frame, footY: 9.95, scroll: 0.32, wingTop: 0.18, crownHalf: 1.1, ledge: true, tympanum: C.white, lights: [{s: 2.0, w: 0.8, y: [10.2, 11.35], cols: 1, sill: C.white}, ...[0.6, 3.4].map(s => ({s, w: 0.42, y: [10.1, 10.52] as [number, number], head: 'oval' as const, cols: 2, rows: 2, ring: {w: 0.1, c: C.white}}))]});
    slab(t, F.f, 1.97, 9.45, 0.75, 0.45, 0.05, C.white, 0);
    slab(t, F.f, 1.94, 7.0, 0.9, 0.5, 0.04, C.white, 0);
    hoist(t, F, 2.0, 13.4);
  });

  // ---- 18 and 19: neck gables with segmental crowns -------------------------------------------------------------------------------
  const f18 = front('w01-104', L.k18, [[3.9, C.white], [99, C.black]], [
    at(0.65, 0.8, [4.4, 6.6], SASH(1, 3)), at(2.0, 0.9, [4.4, 6.6], SASH(2, 3)), at(3.4, 0.75, [4.4, 6.6], SASH(1, 3)),
    at(0.65, 0.8, [7.3, 9.0], SASH(1, 3)), at(2.0, 0.9, [7.3, 9.0], SASH(2, 3)), at(3.4, 0.75, [7.3, 9.0], SASH(1, 3)),
    at(1.2, 1.8, [1.0, 3.5], SHOP(2)), at(3.2, 0.9, [0.2, 3.5], DOOR(2.7)),
  ], (t, F) => {
    cornice(t, F, 3.65, 3.9, 0.15, 0.2, C.white);
    scrollNeckGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: 2.0, neckHalf: 0.95, shoulderY: 9.75, clawTopY: 11.2, corniceY: 11.85, corniceH: 0.18, corniceHalf: 1.08, apexY: 12.75, crown: 'segment', thick: 0.45},
      {flush: true, brick: C.black, stone: C.white, frame: C.frame, footY: 9.6, scroll: 0.32, wingTop: 0.18, crownHalf: 0.95, shell: true, ledge: true, lights: [{s: 2.0, w: 0.95, y: [9.75, 10.85], cols: 2, rows: 2, sill: C.white}]});
  });
  const f19 = front('w01-104', L.k19, [[4.3, C.white], [99, C.black]], [
    ...cells([1.0, 2.83, 4.66], 1.0, [pair(4.6, 6.5), pair(7.3, 9.0), pair(9.7, 11.2)], SASH(2, 3)),
    at(1.1, 0.9, [1.5, 3.4], SHOP(1)), at(3.1, 2.2, [1.4, 3.5], SHOP(3)), at(5.0, 0.9, [0.2, 3.5], DOOR(2.7)),
  ], (t, F) => {
    cornice(t, F, 4.0, 4.3, 0.15, 0.2, C.white);
    bellGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: 2.83, neckHalf: 1.2, shoulderY: 12.2, clawTopY: 14.2, corniceY: 14.7, corniceH: 0.2, corniceHalf: 1.38, apexY: 15.35, thick: 0.45},
      {flush: true, brick: C.black, stone: C.white, frame: C.frame, footY: 11.95, band: 0.26, feet: {kind: 'scroll', r: 0.36}, crest: {kind: 'palmette', h: 0.65}, lights: [{s: 2.83, w: 1.05, y: [12.05, 13.4], cols: 2, sill: C.white}]});
    hoist(t, F, 2.83, 14.55);
  });

  // ---- 20: the spout gable of 1682 over its loading-door column ----------------------------------------------------------------
  const blue = {c: C.shutterBlue, width: 0.55, rails: 2};
  const f20 = front('w01-104', L.k20, [[99, C.brick]], [
    ...cells([1.2, 5.1], 1.3, [pair(5.0, 7.0)], SASH(2, 3)), ...cells([1.2, 5.1], 1.3, [pair(8.2, 9.5), pair(10.7, 12.0), pair(12.9, 14.0)], SASH(2, 2)),
    at(3.2, 1.1, [5.0, 7.0], SASH(2, 3)),
    at(3.2, 1.0, [7.6, 9.5], DOOR(), {shutters: blue}), at(3.2, 1.0, [10.2, 12.0], DOOR(), {shutters: blue}),
    at(3.2, 1.0, [12.6, 14.0], DOOR(), {shutters: blue}),
    at(0.9, 1.2, [0.2, 3.6], DOOR(2.8)), ...cells([3.2, 5.1], 1.25, [pair(1.2, 3.6)], SASH(2, 3)),
  ], (t, F) => {
    // the door surround: pilasters and a cornice
    for (const sg of [-1, 1]) slab(t, F.f, 0.9 + sg * 0.78, 0, 0.3, 4.0, 0.12, C.white, 0);
    slab(t, F.f, 0.9, 4.0, 1.95, 0.35, 0.25, C.white, 0);
    // the cartouches between the side windows
    for (const s of [1.2, 5.1]) for (const y of [7.35, 9.85, 12.3]) slab(t, F.f, s, y, 1.15, 0.45, 0.06, C.white, 0);
    dateStone(t, F, 3.2, 9.6, {text: 'MDCLXXXII', width: 1.2, height: 0.3, ends: 'square', colour: C.white, ink: C.dark});
    faceWindow(t, F, 3.2, 14.6, 0.75, 0.85, 0.02, FD);
    coping(t, F, 14.2, 17.9, 3.2);
    slab(t, F.f, 3.2, 17.7, 0.3, 0.6, 0.3, C.white, -0.1);
    hoist(t, F, 3.2, 16.6);
  });

  // ---- 21: Baanders' 1901 lijst front, white blocks, the mansard and the forward bay ----------------------------------------
  const w21: Win[] = [...cells([1.25, 3.2], 1.25, [pair(2.0, 4.3), pair(5.5, 7.8), pair(9.0, 11.2)], SASH(2, 3)), at(1.25, 1.0, [0.2, 1.5], SASH(2, 1))];
  const w21b: Win[] = [at(1.2, 1.25, [5.5, 7.8], SASH(2, 3)), at(1.2, 1.25, [9.0, 11.2], SASH(2, 3)), at(1.2, 1.1, [0.2, 4.0], DOOR(3.0))];
  const bands21: [number, number][] = [[2.4, 2.52], [3.4, 3.52], [6.9, 7.02], [8.1, 8.22], [10.3, 10.42], [11.5, 11.62]];
  const top21 = (t: BuildingTools, F: FR, wins: Win[]) => {
    longBand(t, F, 0, F.len, 4.85, 5.05, 0.08, C.white);
    stripesBetween(t, F, bands21, wins, C.white);
    cornice(t, F, 11.9, 12.3, 0.3, 0.35, C.white);
  };
  const f21 = front('w01-104', L.k21, [[99, C.brick]], w21, (t, F) => { top21(t, F, w21); dormer(t, F, 3.6, 12.9, 1.4, 1.7, C.white, FD, 1.0); });
  const f21b = front('w01-104', L.k21b, [[99, C.brick]], w21b, (t, F) => top21(t, F, w21b));

  // ---- 22-26: lijst houses ----------------------------------------------------------------------------------------------------------
  const f22 = front('w01-104', L.k22, [[99, C.black]], [
    ...cells([1.3, 3.2, 5.0], 1.3, [pair(5.4, 7.6), pair(8.4, 10.1), pair(11.0, 12.5)], SASH(2, 3)),
    ...cells([1.3, 3.2], 1.3, [pair(1.8, 4.6)], SASH(2, 3)), at(5.0, 1.1, [0.2, 4.6], DOOR(3.6)),
  ], (t, F) => {
    cornice(t, F, 13.1, 14.4, 0.4, 0.45, C.white);
    slab(t, F.f, 3.2, 13.6, 1.2, 0.35, 0.08, C.dark, 0.02);
    dormer(t, F, 3.6, 15.0, 1.2, 1.0, C.white, FD, 2.0);
  });
  const f23 = front('w01-104', L.k23, [[99, C.light]], [
    ...cells([0.97, 2.45, 3.92], 1.05, [pair(0.3, 1.4)], SASH(2, 1)), ...cells([0.97, 3.92], 1.05, [pair(2.6, 4.4)], SASH(2, 3)),
    at(2.45, 1.0, [1.9, 4.4], DOOR(3.6)),
    ...cells([0.97, 2.45, 3.92], 1.05, [pair(5.3, 7.1), pair(8.4, 9.8), pair(10.6, 11.9)], SASH(2, 3)),
  ], (t, F) => {
    cornice(t, F, 12.4, 13.8, 0.5, 0.45, C.white);
    disc(t, F.f, 2.45, 13.1, 0.28, 0.04, C.dark, 0.06);
  });
  const f24 = front('w01-104', L.k24, [[3.0, C.black], [5.2, C.white], [99, C.black]], [
    ...cells([1.0, 3.75], 1.0, [pair(0.4, 1.4)], SASH(2, 1)), ...cells([1.0, 3.75], 1.0, [pair(3.3, 4.8)], SHOP(1)),
    at(2.4, 0.9, [3.1, 4.8], DOOR(4.1)),
    ...cells([1.0, 2.4, 3.75], 1.0, [pair(5.4, 7.2), pair(8.1, 9.9), pair(10.7, 12.4)], SASH(2, 3)),
  ], (t, F) => {
    cornice(t, F, 4.9, 5.2, 0.15, 0.25, C.white);
    cornice(t, F, 13.0, 14.0, 0.4, 0.45, C.white);
    archSlab(t, F.f, 2.4, 13.15, 1.0, 0.5, 0.04, C.frame, 0.06);
  });
  const f25 = front('w01-104', L.k25, [[4.0, C.white], [99, C.black]], [
    at(1.0, 0.8, [4.3, 6.5], SASH(1, 3)), at(2.67, 1.4, [4.3, 6.5], SASH(2, 3)), at(4.34, 0.8, [4.3, 6.5], SASH(1, 3)),
    at(1.0, 0.8, [7.0, 8.8], SASH(1, 3)), at(2.67, 1.4, [7.0, 8.8], SASH(2, 3)), at(4.34, 0.8, [7.0, 8.8], SASH(1, 3)),
    at(2.67, 1.4, [9.8, 11.1], SASH(2, 2), round(11.1, 1.4)),
    at(1.6, 2.2, [0.4, 3.6], SHOP(2)), at(3.6, 1.0, [0.1, 3.6], DOOR(2.8)), at(4.6, 0.9, [0.4, 3.6], SHOP(1)),
  ], (t, F) => {
    cornice(t, F, 3.7, 4.0, 0.15, 0.25, C.white);
    for (const s of [1.0, 4.34]) { ringSlab(t, F.f, s, 10.1, 0.3, 0.42, 0.06, C.white, 0); disc(t, F.f, s, 10.1, 0.3, 0.04, C.dark, 0); }
    cornice(t, F, 11.5, 12.4, 0.4, 0.45, C.white);
    consoles(t, F, 12.4, 4, 0.5);
  });
  const f26 = front('w01-104', L.k26, [[99, C.brick]], [
    ...cells([1.1, 2.55, 4.0], 1.0, [pair(4.9, 6.8), pair(7.5, 9.0)], SASH(2, 3)),
    ...cells([1.1, 4.0], 1.0, [pair(1.5, 3.9)], SASH(2, 3)), at(2.55, 1.0, [0.2, 3.9], DOOR(3.0)),
  ], (t, F) => {
    cornice(t, F, 9.7, 10.2, 0.3, 0.35, C.white);
    dormer(t, F, 2.55, 10.7, 1.6, 1.7, C.white, FD, 1.2);
  });

  // ---- 27: the neck gable at the bend -------------------------------------------------------------------------------------------------
  const f27 = front('w01-104', L.k27, [[4.4, C.white], [99, C.brick]], [
    ...cells([1.05, 2.73, 4.4], 1.15, [pair(4.9, 6.9), pair(7.7, 9.5), pair(10.2, 11.8)], SASH(2, 3)),
    at(1.05, 1.0, [0.2, 3.9], DOOR(3.0)), ...cells([2.73, 4.4], 1.2, [pair(1.3, 3.8)], SHOP(2)),
  ], (t, F) => {
    cornice(t, F, 4.1, 4.4, 0.15, 0.25, C.white);
    scrollNeckGable(t, F.f, {x0: 0.02, x1: F.len - 0.02, axis: 2.73, neckHalf: 1.2, shoulderY: 12.35, clawTopY: 15.0, corniceY: 15.45, corniceH: 0.24, corniceHalf: 1.4, apexY: 16.25, crown: 'segment', thick: 0.45},
      {flush: true, brick: C.brick, stone: C.white, frame: C.frame, footY: 12.0, scroll: 0.32, wingTop: 0.18, crownHalf: 0.75, shell: true, ledge: true, lights: [{s: 2.73, w: 1.1, y: [12.45, 13.7], cols: 2, rows: 2, sill: C.white}]});
    hoist(t, F, 2.73, 14.9);
  });

  // ---- 28: the spout gable with its white cap ------------------------------------------------------------------------------------------
  const f28 = front('w02-70', L.k28, [[99, C.dark2]], [
    ...cells([3.84, 6.13], 1.5, [pair(2.6, 5.2)], SASH(2, 3)), at(1.55, 1.0, [1.5, 5.3], DOOR(4.2)),
    ...cells([1.55, 3.84, 6.13], 1.5, [pair(6.4, 8.7), pair(9.8, 11.2)], SASH(2, 3)),
  ], (t, F) => {
    faceWindow(t, F, 3.84, 12.1, 1.0, 1.0, 0.02, FD);
    coping(t, F, 11.3, 15.2, 3.84);
    slab(t, F.f, 3.84, 14.95, 1.1, 0.55, 0.35, C.white, -0.15);
    poly(t, F.f, 3.84, 15.5, [[-0.6, 0], [0.6, 0], [0, 0.3]], 0.35, C.white, -0.15);
  });

  // ---- 29, 30: lijst houses with dentil friezes ---------------------------------------------------------------------------------------
  const f29 = front('w02-70', L.k29, [[99, C.dark2]], [
    ...cells([1.5, 3.8], 1.5, [pair(1.5, 4.0)], SASH(2, 3)), at(6.1, 1.1, [0.5, 4.4], DOOR(3.4)),
    ...cells([1.5, 3.8, 6.1], 1.5, [pair(5.1, 7.4), pair(8.5, 10.5), pair(11.4, 12.9)], SASH(2, 3)),
  ], (t, F) => {
    cornice(t, F, 13.1, 14.0, 0.4, 0.4, C.white);
    for (let s = 0.2; s < F.len - 0.1; s += 0.3) slab(t, F.f, s, 13.5, 0.14, 0.18, 0.05, C.white, 0.06);
  });
  const f30 = front('w02-70', L.k30, [[99, C.dark2]], [
    ...cells([2.0, 4.2, 6.4], 1.15, [pair(1.7, 2.8)], SASH(2, 1)),
    ...cells([2.0, 4.2, 6.4], 1.15, [pair(4.1, 6.1), pair(6.8, 8.7), pair(9.4, 10.7)], SASH(2, 3)),
  ], (t, F) => {
    cornice(t, F, 11.3, 12.4, 0.5, 0.4, C.white);
    for (let s = 0.2; s < F.len - 0.1; s += 0.3) slab(t, F.f, s, 11.9, 0.14, 0.18, 0.05, C.white, 0.06);
  });

  // ---- 31: the black bell with large white claws ---------------------------------------------------------------------------------------
  const g31: BellCrestSpec = {axis: 3.21, half: 3.21, neckHalf: 1.35, footY: 9.4, shoulderY: 11.6, neckTopY: 12.6, headRise: 0.5};
  const f31 = front('w02-70', L.k31, [[4.4, C.white], [99, C.black]], [
    ...cells([1.25, 3.21, 5.17], 1.3, [pair(4.9, 6.8), pair(7.3, 9.1)], SASH(2, 3)),
    ...cells([1.25, 5.17], 1.3, [pair(1.6, 4.0)], SHOP(2)), at(3.21, 1.0, [0.2, 4.0], DOOR(3.0)),
  ], (t, F) => {
    for (const s of [0.2, 2.3, 4.12, F.len - 0.2]) slab(t, F.f, s, 0, 0.3, 4.1, 0.1, C.white, 0);
    cornice(t, F, 4.1, 4.4, 0.15, 0.25, C.white);
    crest(t, F, g31, C.black);
    faceWindow(t, F, 3.21, 9.6, 1.1, 1.05, 0.05, FD);
    footScroll(t, F, 0.55, 9.4, 1.0, 1.1, C.white);
    footScroll(t, F, F.len - 0.55, 9.4, 1.0, 1.1, C.white);
    slab(t, F.f, 3.21, 12.6, 1.4, 0.45, 0.35, C.white, -0.15);
  });

  // ---- 32: the lijst under its mansard, the white keystones ------------------------------------------------------------------------------
  const w32: Win[] = [
    ...cells([1.7, 3.35, 5.0], 1.2, [pair(4.9, 6.9), pair(7.5, 9.3)], SASH(2, 3)),
    ...[1.85, 3.75].map(s => at(s, 1.1, [1.9, 4.0], SASH(2, 3), round(4.0, 1.1))), at(5.75, 1.2, [0.2, 4.0], DOOR(3.1)),
  ];
  const f32 = front('w02-70', L.k32, [[99, C.red2]], w32, (t, F) => {
    for (const w of w32.filter(x => x.y[0] > 4)) slab(t, F.f, w.s, w.y[1] + 0.05, 0.25, 0.3, 0.05, C.white, 0);
    longBand(t, F, 5.05, F.len, 0, 4.3, 0.04, C.white);
    cornice(t, F, 10.2, 10.7, 0.2, 0.3, C.white);
    dormer(t, F, 3.3, 11.1, 1.6, 1.4, C.white, FD, 1.6);
  });

  // ---- 33: the spout gable of 1745 with its date stone -------------------------------------------------------------------------------------
  const f33 = front('w02-70', L.k33, [[3.6, C.white], [99, C.dark2]], [
    ...cells([1.4, 3.55, 5.7], 1.35, [pair(4.1, 6.1), pair(6.8, 8.9), pair(9.3, 11.4), pair(12.3, 13.9)], SASH(2, 3)),
    ...cells([1.7, 5.3], 0.6, [pair(15.0, 16.0)], SASH(1, 2), 0),
    at(1.3, 1.0, [0.2, 3.3], DOOR(2.5)), at(4.0, 1.0, [0.2, 3.3], DOOR(2.5)), at(5.6, 1.2, [1.0, 3.3], SHOP(2)),
  ], (t, F) => {
    cornice(t, F, 3.35, 3.6, 0.12, 0.2, C.white);
    faceWindow(t, F, 3.48, 14.5, 1.1, 1.5, 0.02, FD);
    coping(t, F, 16.2, 19.6, 3.48, 0.18);
    footScroll(t, F, 0.4, 16.0, 0.7, 0.6, C.white);
    footScroll(t, F, F.len - 0.4, 16.0, 0.7, 0.6, C.white);
    slab(t, F.f, 3.48, 19.2, 1.6, 0.4, 0.4, C.white, -0.2);
    dateStone(t, F, 3.48, 16.55, {text: '1745', width: 1.4, height: 0.42, colour: C.white, ink: C.dark});
    hoist(t, F, 3.48, 18.2);
  });

  // ---- 34: the warehouse, its round-headed loading doors and red shutters, the hoist hood ---------------------------------------------------
  const red = {c: C.shutterRed, width: 0.8, roundTop: 0.55};
  const doors34: [number, number][] = [pair(1.5, 4.4), pair(5.0, 7.4), pair(7.8, 10.1), pair(10.6, 12.9), pair(13.3, 15.5)];
  const f34 = front('w02-70', L.k34, [[99, C.d34]], [
    ...doors34.map(y => at(4.31, 1.6, y, SASH(2, 3), {...round(y[1], 1.6), shutters: red})),
    ...cells([1.65, 6.95], 0.75, [pair(2.8, 4.3), pair(6.0, 7.3), pair(8.9, 10.1), pair(11.7, 12.8), pair(14.3, 15.4)], SASH(2, 2)),
  ], (t, F) => {
    for (const [y0] of doors34) slab(t, F.f, 4.31, y0 - 0.12, 1.9, 0.12, 0.14, C.white, 0);
    faceWindow(t, F, 4.31, 16.4, 0.7, 0.7, 0.02, FD, {c: C.shutterRed, leaves: 1, side: -1, width: 0.8});
    coping(t, F, 16.0, 19.4, 4.31, 0.18);
    // the hoist hood: a white box on brackets over the top, its pediment above the ridge
    slab(t, F.f, 4.31, 19.0, 2.1, 0.25, 0.9, C.white, -0.1);
    slab(t, F.f, 4.31, 19.25, 1.7, 1.15, 0.85, C.white, -0.1);
    poly(t, F.f, 4.31, 20.4, [[-1.0, 0], [1.0, 0], [0.4, 0.4], [-0.4, 0.4]], 0.95, C.white, -0.15);
  });

  // ---- 38: the small bell over the café -----------------------------------------------------------------------------------------------------
  const g38: BellCrestSpec = {axis: 2.45, half: 2.45, neckHalf: 0.85, footY: 9.1, shoulderY: 10.7, neckTopY: 11.0, headRise: 0.6};
  const f38 = front('w02-70', L.k38, [[3.5, C.dark], [99, C.orange]], [
    ...cells([1.5, 3.6], 1.4, [pair(3.9, 5.9)], SASH(2, 3)),
    at(1.25, 0.6, [6.6, 8.7], SASH(1, 2)), at(2.1, 1.1, [6.4, 8.7], SASH(2, 3)), at(2.95, 0.6, [6.6, 8.7], SASH(1, 2)),
    at(1.6, 2.6, [0.3, 3.0], SHOP(3)), at(3.8, 0.9, [0.1, 3.0], DOOR(2.4)),
  ], (t, F) => {
    crest(t, F, g38, C.orange);
    faceWindow(t, F, 2.3, 9.35, 0.65, 0.8, 0.05, FD);
    footScroll(t, F, 0.3, 9.1, 0.45, 0.45, C.white);
    footScroll(t, F, F.len - 0.3, 9.1, 0.45, 0.45, C.white);
  });

  // pand order: 21 9 10 11 12 13 14 15 16 17 18 19 20 22 23 24 25 26 27 28 29 30 31 32 33 34 38
  const wallCol: Col[] = [C.brick, C.orange, C.orange, C.orange, C.dark2, C.dark2, C.light, C.light, C.brick, C.brick, C.black, C.black,
    C.brick, C.black, C.light, C.black, C.black, C.brick, C.brick, C.dark2, C.dark2, C.dark2, C.black, C.red2, C.dark2, C.d34, C.orange];
  const fronts = [f9, f10, f11, f12, f13, f14, f15, f16, f17, f18, f19, f20, f21, f21b, f22, f23, f24, f25, f26, f27, f28, f29, f30, f31, f32, f33, f34, f38];
  const lines = Object.values(L);
  const slateEnds = gableEndsOn(lines, C.slate);
  // a shell surface standing on a spout gable's own stretch of front (within 0.3 m of its plane, between its ends)
  const onSpout = (sf: {rings: number[][][]}) => [L.k20, L.k28, L.k33, L.k34].some(F => sf.rings[0].every(p => {
    const dx = p[0] - F.A[0], dz = p[2] - F.A[1], u = dx * F.U[0] + dz * F.U[1];
    return Math.abs(dx * F.N[0] + dz * F.N[1]) < 0.3 && u > -0.3 && u < F.L + 0.3;
  }));
  const exposed = onFront(lines);
  // a window split at a neighbour's roof corner is one window, its bars whole
  for (const F of fronts) { F.joinSplit = true; for (const sg of F.segs) sg.wins = sg.wins.map(w => ({...w, across: true})); }
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.brick,
    roof: C.slate,
    roofFor: s => (pandOf(s as Surface) === 15 ? C.pantile : C.slate),
    ledge: C.white,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => wallCol[nearestRing(rings, w.cx, w.cz)],
    // the spout gables' pointed fronts are their brick; the roof ends seen over the squared fronts are slate
    shellWallFor: s => (onSpout(s) ? wallCol[pandOf(s as Surface)] : slateEnds(s)),
    plain: w => partyWall(w) || !exposed(w) || w.len < 1.0,
  });
}
