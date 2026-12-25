import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {buildHandBlock, longBand, type Front, type P2, type Seg, type Win} from './hand-block-kit';
import {gableWall} from './shell-gable-fit';
import {along, cornice, line, STOUT, windowKinds, type Line} from './canal-monument-row-kit';
import source from './wittenburgergracht-5-71-footprints.json';

/**
 * Wittenburgergracht 5-71 and Kattenburgergracht 19-41 (monument ensembles lane mon-wittenburg-20261212): three BAG panden
 * either side of the Kattenburgervaart, the ensemble's three monuments.
 *  - Brouwerij De Parel, Wittenburgergracht (rijksmonument 6440, BAG 1883): "Complex (derde kwart zeventiende eeuw) bestaande
 *    uit drie werkhuisvleugels en een woonhuis, om een binnenplaats gegroepeerd, onder omlopend schilddak. De vijf traveeen
 *    brede woonhuisgevel vormt aan de straatzijde een risaliet ten opzichte van de flankerende werkhuisgevels." Street front
 *    (SW) from the June 2025 and December 2024 drives (recording_2025-06-19_08-46-57_00073, b_20241210_1246_Track01_Sphere_00221):
 *    the five-bay house in the middle (white sashes, a cream plinth and door surround), each warehouse wing a column of round-
 *    arched loading doors with pale shutters folded open between small windows under red lintels; the water front (NE) from
 *    the 2017 boat survey (TMX7316010203-000353_pano_0002_000284): segmental-arched windows, four loading-door columns with
 *    white block quoins and keystones, a cream plastered ground storey. One ring of hipped roof round the court (3DBAG's ring
 *    roof, its ridge and eaves made level), dormers measured on both fronts.
 *  - The Hulpwacht Brandweer en Politie, Kattenburgergracht (BAG 0363100012180992 and the west 6 m of 0363100012180993): the
 *    register's "dubbel pakhuis Ceres en Neptunus, in 1880 verbouwd tot Hulpwacht" with its 1880 front: three bays, the middle
 *    one a tower 30 cm proud with corbelled turrets at its corners and a crenellated top, three cream-ringed round gates, round-
 *    arched pairs of windows, white corbel strips under a crenellated parapet (recording_2025-06-19_08-46-57_00063).
 *  - The school, Kattenburgergracht (rest of 0363100012180993): a cream stucco ground storey of round arches (two red doors,
 *    five windows), two brick storeys, a cornice and a pedimented dormer (recording_2025-06-19_08-46-57_00066).
 * Heights from the crops above the pavement (3DBAG's ground lies at the quay, 1.5 m lower at the brewery). The canal sides (the
 * brewery's NW, the school's SE) and the backs were not seen in any panorama clear of the other building: walls there take
 * the kit's inferred grid. Not drawn: the iron balcony railings in the water front's loading doors, the wall anchors, the
 * "De Parel" lettering on two shutters, the rainwater pipes, house numbers, plants.
 */
const C = {
  brew: 'brick', brewNE: 'bronze', fire: 'greyBrick', school: 'copper', lintel: 'pink',
  plaster: 'gold', stucco: 'stone', cream: 'gold', band: 'concrete', shutter: 'green',
  frame: 'frame', dark: 'dark', bar: 'blue', door: 'red', roof: 'slate', pantile: 'ochre', flat: 'dark',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRings: number[][][]; nativeRing: number[][]; surfacePand: number[]};
const {SASH, DOOR, SHOP} = windowKinds(C.frame, C.dark, STOUT);
const at = (s0: number, s1: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s: (s0 + s1) / 2, w: s1 - s0, y, o, ...more});
const cw = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
/** a round head (semicircle) over an opening `w` wide whose apex is `top` */
const round = (w: number, top: number, ring?: {th: number; out: number; c: Col}) => ({head: {spring: top - w / 2, seg: 8, ...(ring ? {ring} : {})}});
const seg = (s: [number, number], bands: [number, Col][], wins: Win[]): Seg => ({s, bands, wins});
/** a plinth `y1` high drawn 6 cm proud (3 cm z-fights the wall at range) from s0 to s1, broken at each gap [a, c] (an opening reaching below `y1`; a band in the
 * front's bands would end the wall face at y1 and drop every door crossing it) and, for a gap given a window [a, c, y0, y1],
 * kept below and above that window */
function plinth(b: BuildingTools, F: FR, s0: number, s1: number, y1: number, col: Col, gaps: [number, number, number?, number?][]) {
  const g = gaps.slice().sort((p, q) => p[0] - q[0]);
  let s = s0;
  for (const [a, c, wy0, wy1] of g) {
    if (a > s + 0.02) slab(b, F.f, (s + a) / 2, 0, a - s, y1, 0.06, col, 0);
    if (wy0 !== undefined && wy1 !== undefined) {
      if (wy0 > 0.02) slab(b, F.f, (a + c) / 2, 0, c - a, wy0, 0.06, col, 0);
      if (y1 > wy1 + 0.02) slab(b, F.f, (a + c) / 2, wy1, c - a, y1 - wy1, 0.06, col, 0);
    }
    s = Math.max(s, c);
  }
  if (s1 > s + 0.02) slab(b, F.f, (s + s1) / 2, 0, s1 - s, y1, 0.06, col, 0);
}

/** a cream half-ring on the wall face, centred at s, springing at `spring` (the gates' surrounds, the tympanum's circle is
 * `circle`), `out` m proud */
function archBand(b: BuildingTools, F: FR, s: number, spring: number, r0: number, r1: number, col: Col, out = 0.04, depth = 0.08) {
  const n = 12, pts: [number, number][] = [];
  for (let k = 0; k <= n; k++) { const a = Math.PI * k / n; pts.push([s + r1 * Math.cos(a), spring + r1 * Math.sin(a)]); }
  for (let k = n; k >= 0; k--) { const a = Math.PI * k / n; pts.push([s + r0 * Math.cos(a), spring + r0 * Math.sin(a)]); }
  poly(b, F.f, 0, 0, pts, depth, col, out);
}
function circleBand(b: BuildingTools, F: FR, s: number, y: number, r0: number, r1: number, col: Col, out = 0.04) {
  const n = 16, outer: [number, number][] = [], inner: [number, number][] = [];
  for (let k = 0; k < n; k++) { const a = 2 * Math.PI * k / n; outer.push([s + r1 * Math.cos(a), y + r1 * Math.sin(a)]); inner.unshift([s + r0 * Math.cos(a), y + r0 * Math.sin(a)]); }
  poly(b, F.f, 0, 0, outer, 0.08, col, out, [inner]);
}
/** a dormer standing on the eaves, its front on the wall plane (a front set back up the slope reads to the audit as a light past
 * its wall's top): a thin white front with its light cut 2 cm deep, `lift` m of plain front under the light for the small
 * dormers that sit higher up the slope, a body `back` m into the roof, a flat lid or a low pitched cap */
function dormer(b: BuildingTools, F: FR, s: number, y0: number, w: number, h: number, back: number, lift: number, cap: 'lid' | 'gable') {
  const s0 = s - w / 2, s1 = s + w / 2, top = y0 + lift + h;
  gableWall(b, F.f, [[s1, y0], [s0, y0], [s0, top], [s1, top]], 0.12, C.plaster, 0,
    [{s, w: w - 0.36, y: [y0 + lift + 0.2, top - 0.22], back: C.dark, depth: 0.02}]);
  slab(b, F.f, s, y0, w, top - y0, back - 0.16, C.plaster, -back);
  if (cap === 'gable') poly(b, F.f, s, top, [[-w / 2 - 0.1, 0], [w / 2 + 0.1, 0], [0, Math.min(0.5, w * 0.3)]], back + 0.1, C.plaster, -back);
  else slab(b, F.f, s, top, w + 0.16, 0.14, back + 0.1, C.plaster, -back);
}
/** small slabs on the wall face: [s, y, w, h] each, `d` deep */
const blocks = (b: BuildingTools, F: FR, list: [number, number, number, number][], col: Col, d = 0.05) => {
  for (const [s, y, w, h] of list) slab(b, F.f, s, y, w, h, d, col, 0);
};

// ---- the brewery ----------------------------------------------------------------------------------------------------------
const EA = 14.95, RA = 19.9;
/** the street front (SW): wings 0-11.6 and 23.9-35.75, the house between */
function brewerySW(L: Line): Front {
  const smallRows: [number, number][] = [[3.07, 5.07], [6.57, 8.23], [9.9, 11.23], [12.65, 13.65]];
  const loadRows: [number, number][] = [[2.98, 4.9], [5.9, 8.07], [8.98, 11.15], [11.73, 13.48]];
  const small = (o = SASH(1, 2, {frame: C.dark})) => o;
  const shutters = {c: C.shutter, open: 180, thick: 0.05, rails: 0} as const;
  const wing = (cols: number[], load: number, ground: Win[]): Win[] => [
    ...cols.flatMap(s => smallRows.map(y => cw(s, 0.62, y, small()))),
    ...loadRows.map(y => cw(load, 1.35, y, SASH(2, 3, {frame: C.dark}), {...round(1.35, y[1]), shutters})),
    cw(load, 1.35, [0.15, 2.1], DOOR(), round(1.35, 2.1)),
    ...ground,
  ];
  const gw = (s: number) => cw(s, 0.62, [1.23, 2.4], small());
  const left = wing([1.65, 3.4, 5.15, 9.2, 10.8], 7.2, [gw(1.65), at(2.55, 5.6, [0.15, 2.4], SHOP(3, [], C.dark)), gw(9.2), at(10.35, 11.25, [0.15, 2.2], DOOR())]);
  const right = wing([25.0, 26.6, 30.9, 32.6, 34.3], 28.8, [at(24.55, 25.45, [0.15, 2.15], DOOR()), gw(26.6), gw(30.9), at(32.2, 33.0, [0.15, 2.15], DOOR()), gw(34.3)]);
  const hc = [13.3, 15.6, 20.2, 22.5];
  const house: Win[] = [
    ...hc.flatMap(s => [cw(s, 1.25, [2.57, 5.03], SASH(2, 4)), cw(s, 1.08, [0.4, 1.48], SASH(2, 2))]),
    ...[...hc, 17.9].flatMap(s => [cw(s, 1.25, [6.15, 8.4], SASH(2, 4)), cw(s, 1.25, [9.48, 11.27], SASH(2, 3)), cw(s, 0.75, [12.73, 13.65], SASH(2, 2))]),
    cw(17.9, 1.0, [0.2, 3.0], DOOR()), cw(17.9, 1.05, [3.55, 5.0], SASH(1, 2)),
  ];
  const wingBands: [number, Col][] = [[99, C.brew]];
  return {tag: 'w01-210', a: L.A, b: along(L, L.L), n: L.N, ownEdge: true,
    segs: [seg([0, 11.6], wingBands, left), seg([11.6, 23.9], [[99, C.brew]], house), seg([23.9, L.L], wingBands, right)],
    extra: (t, F) => {
      // red brick lintels over the wings' small windows, white keystones over the loading doors
      for (const s of [1.65, 3.4, 5.15, 9.2, 10.8, 25.0, 26.6, 30.9, 32.6, 34.3]) for (const [, y1] of smallRows) slab(t, F.f, s, y1, 0.82, 0.22, 0.06, C.lintel, 0);
      for (const s of [1.65, 9.2, 26.6, 30.9, 34.3]) slab(t, F.f, s, 2.4, 0.82, 0.2, 0.06, C.lintel, 0);
      for (const s of [7.2, 28.8]) for (const [, y1] of [[0, 2.1], ...loadRows]) slab(t, F.f, s, y1 + 0.02, 0.3, 0.32, 0.05, C.plaster, 0);
      for (const s of [7.2, 28.8]) blocks(t, F, [[s - 0.9, 1.35, 0.4, 0.2], [s + 0.9, 1.35, 0.4, 0.2]], C.plaster);
      // the wings' pale plinth and the house's cream one, broken at the doors and round the basement lights
      plinth(t, F, 0, 11.6, 0.35, C.plaster, [[2.5, 5.65], [6.5, 7.9], [10.3, 11.3]]);
      plinth(t, F, 23.9, F.len, 0.35, C.plaster, [[24.5, 25.5], [28.1, 29.5], [32.15, 33.05]]);
      plinth(t, F, 11.6, 23.9, 1.95, C.plaster, [...hc.map(s => [s - 0.6, s + 0.6, 0.38, 1.5] as [number, number, number, number]), [16.95, 18.85]]);
      // the shop's dark canopy (left wing)
      slab(t, F.f, 4.075, 2.42, 3.15, 0.2, 0.55, C.dark, 0);
      // the house door's cream surround
      blocks(t, F, [[17.12, 0, 0.34, 5.45], [18.68, 0, 0.34, 5.45], [17.9, 5.0, 1.9, 0.45], [17.9, 3.0, 1.22, 0.55]], C.plaster, 0.06);
      cornice(t, F, EA - 0.4, EA - 0.2, 0.2, 0.35, C.plaster);
      for (const s of [7.15]) dormer(t, F, s, EA, 1.5, 1.9, 1.7, 0, 'lid');
      for (const s of [21.6, 28.6]) dormer(t, F, s, EA, 1.6, 1.9, 1.7, 0, 'lid');
      for (const s of [3.2, 10.75, 15.9, 25.25, 31.9]) dormer(t, F, s, EA, 1.0, 1.0, 1.2, 0.5, 'lid');
    }};
}
/** the water front (NE), 32.6 m from the east corner: crop s + 2.09, heights less 0.55 (the 2017 crop stands on the quay) */
function breweryNE(L: Line): Front {
  const small = [3.09, 4.89, 8.79, 10.69, 12.79, 18.79, 24.49, 30.29], load = [7.09, 15.79, 21.69, 27.29];
  const smallRows: [number, number][] = [[1.7, 3.15], [4.0, 5.55], [7.5, 8.85], [10.55, 11.7], [13.25, 14.05]];
  const loadRows: [number, number][] = [[3.65, 5.5], [6.25, 8.75], [9.5, 11.55], [12.45, 14.15]];
  const wins: Win[] = [
    ...small.flatMap(s => smallRows.filter((_, k) => !(k === 0 && s === 10.69)).map(y => cw(s, 0.6, y, SASH(1, 2, {frame: C.dark}), round(0.6, y[1])))),
    cw(10.69, 0.85, [0.35, 2.35], DOOR()),
    ...load.flatMap(s => [...loadRows, [0.35, 2.95] as [number, number]].map(y => cw(s, 1.45, y, SASH(2, 4, {frame: C.dark}), round(1.45, y[1])))),
  ];
  return {tag: 'w02-30', a: L.A, b: along(L, L.L), n: L.N, ownEdge: true, segs: [seg([0, L.L], [[3.45, C.plaster], [99, C.brewNE]], wins)],
    extra: (t, F) => {
      // white block quoins up both jambs of each loading-door column above the plaster, a keystone over each arch
      for (const s of load) for (const [y0, y1] of loadRows) {
        for (let y = y0 + 0.1, k = 0; y < y1 - 0.4; y += 0.55, k++) {
          const w = k % 2 ? 0.18 : 0.3;
          blocks(t, F, [[s - 0.725 - w / 2, y, w, 0.15], [s + 0.725 + w / 2, y, w, 0.15]], C.cream);
        }
        slab(t, F.f, s, y1 + 0.02, 0.3, 0.3, 0.05, C.cream, 0);
      }
      cornice(t, F, EA - 0.4, EA - 0.2, 0.2, 0.35, C.plaster);
      for (const [s, w] of [[7.2, 2.0], [15.9, 1.85], [21.8, 1.85], [27.5, 2.0]] as const) dormer(t, F, s, EA, w, 1.9, 1.9, 0, 'gable');
      for (const [s, w] of [[3.9, 1.3], [10.5, 1.1], [19.1, 1.1], [24.9, 1.15]] as const) dormer(t, F, s, EA, w, 1.2, 1.3, 0.5, 'lid');
    }};
}

/** the canal side (NW), 24.7 m from the north corner. Its west end (s 17-24.4) seen obliquely from the street over the school
 * (recording_2025-06-19_07-14-50_01600): brick to the ground, one column of French doors at s 20.35 on the street front's
 * loading-door storeys, a dormer over it, blank brick either side. The rest is hidden behind the school in every view: the
 * street wings' small windows on their storey lines, at their pitch */
function breweryNW(L: Line): Front {
  const smallRows: [number, number][] = [[1.23, 2.4], [3.07, 5.07], [6.57, 8.23], [9.9, 11.23], [12.65, 13.65]];
  const doorRows: [number, number][] = [[0.75, 2.75], [3.25, 5.2], [6.05, 8.4], [9.25, 11.3], [12.2, 13.9]];
  const cols = [2.0, 3.75, 5.5, 7.25, 9.0, 10.75, 12.5, 14.25, 16.0];
  return {tag: 'w03-307', a: L.A, b: along(L, L.L), n: L.N, ownEdge: true, segs: [seg([0, L.L], [[99, C.brewNE]], [
    ...cols.flatMap(s => smallRows.map(y => cw(s, 0.62, y, SASH(1, 2, {frame: C.dark})))),
    ...doorRows.map(y => cw(20.35, 1.1, y, SASH(2, 3, {frame: C.dark}))),
  ])], extra: (t, F) => {
    for (const s of cols) for (const [, y1] of smallRows) slab(t, F.f, s, y1, 0.82, 0.22, 0.06, C.lintel, 0);
    cornice(t, F, EA - 0.4, EA - 0.2, 0.2, 0.35, C.plaster);
    dormer(t, F, 20.7, EA, 1.2, 1.0, 1.2, 0.5, 'lid');
  }};
}

// ---- the Hulpwacht (fire station) and the school, on one street line ----------------------------------------------------------
const EF = 12.25, TT = 15.28, ES = 12.0, RS = 15.0;
const FS_COLS = [2.03, 3.45, 9.53, 10.95], TOWER: [number, number] = [4.73, 8.49];
const fsWin = (s: number, y: [number, number]) => cw(s, 1.0, y, SASH(3, 4, {barCol: C.bar}), round(1.0, y[1]));
function hulpwacht(L: Line): Front[] {
  const rows: [number, number][] = [[5.03, 7.03], [8.28, 10.28]];
  const gate = (s: number, w: number): Win => cw(s, w, [0.15, 3.55], SHOP(3, [2.3], C.bar), round(w, 3.55));
  const main: Win[] = [gate(2.78, 2.4), gate(10.29, 2.42), ...FS_COLS.flatMap(s => rows.map(y => fsWin(s, y)))];
  // the school: stucco arches below, two brick storeys
  const sRing = {th: 0.15, out: 0.04, c: C.cream};
  const school: Win[] = [
    ...[14.94, 25.585].map(s => cw(s, 1.3, [0.15, 3.5], {...DOOR(2.85), cols: 2, back: C.door}, round(1.3, 3.5, sRing))),
    ...[16.985, 18.595, 20.195, 21.87, 23.435].map(s => cw(s, 0.85, [1.03, 3.28], SASH(2, 3, {frame: C.dark}), round(0.85, 3.28, sRing))),
    ...[14.85, 17.5, 20.17, 22.87, 25.6].flatMap(s => [cw(s, 1.25, [5.03, 7.23], SASH(2, 3)), cw(s, 1.25, [8.6, 10.3], SASH(2, 3))]),
  ];
  const wing = (t: BuildingTools, F: FR, a: number, c: number) => {
    for (const [y0, y1, p] of [[4.37, 4.53, 0.05], [4.78, 5.0, 0.04], [7.6, 7.8, 0.05], [8.12, 8.28, 0.04]] as const) longBand(t, F, a, c, y0, y1, p, C.band);
    longBand(t, F, a, c, 10.9, 11.05, 0.06, C.plaster);
    longBand(t, F, a, c, 11.78, 12.03, 0.15, C.plaster);
    for (let s = a + 0.25 + 0.225; s < c - 0.2; s += 0.85) slab(t, F.f, s, EF, 0.45, 0.45, 0.35, C.fire, -0.3);
  };
  const front: Front = {tag: 'w04-212', a: L.A, b: along(L, L.L), n: L.N, ownEdge: true,
    segs: [seg([0, 13.05], [[99, C.fire]], main), seg([13.05, L.L], [[4.55, C.stucco], [99, C.school]], school)],
    extra: (t, F) => {
      wing(t, F, 0, TOWER[0]); wing(t, F, TOWER[1], 13.05);
      for (const s of [1.25, 1.9, 2.55, 3.2, 3.85, 9.1, 9.75, 10.4, 11.05, 11.7]) slab(t, F.f, s, 11.05, 0.18, 0.73, 0.1, C.plaster, 0);
      for (const s of [0.4, 12.6]) slab(t, F.f, s, 7.25, 0.45, 0.55, 0.3, C.band, 0);
      for (const [s, w] of [[2.78, 2.4], [10.29, 2.42]] as const) archBand(t, F, s, 3.55 - w / 2, w / 2, w / 2 + 0.4, C.cream);
      for (const [s, w] of [[2.78, 2.4], [10.29, 2.42]] as const) blocks(t, F, [[s - w / 2 - 0.2, 2.1, 0.45, 0.25], [s + w / 2 + 0.2, 2.1, 0.45, 0.25]], C.cream);
      // the school: stucco string over the arches, lintels, a stone band, the cornice, the pedimented dormer
      longBand(t, F, 13.05, F.len, 4.55, 4.75, 0.06, C.band);
      for (const s of [14.85, 17.5, 20.17, 22.87, 25.6]) for (const y of [7.23, 10.3]) slab(t, F.f, s, y, 1.45, 0.25, 0.06, C.lintel, 0);
      longBand(t, F, 13.05, F.len, 10.8, 10.95, 0.05, C.cream);
      cornice(t, F, ES - 0.4, ES - 0.2, 0.2, 0.3, C.plaster, 13.05, F.len);
      const ds = 19.67, dw = 2.8;
      gableWall(t, F.f, [[ds + 1.2, ES], [ds - 1.2, ES], [ds - 1.2, 13.65], [ds + 1.2, 13.65]], 0.12, C.plaster, 0,
        [{s: ds, w: 1.25, y: [ES + 0.35, 13.5], back: C.dark, depth: 0.02}]);
      slab(t, F.f, ds, ES, 2.4, 1.65, 2.0, C.plaster, -2.3);
      poly(t, F.f, ds, 13.65, [[-dw / 2, 0], [dw / 2, 0], [0, 1.12]], 2.4, C.plaster, -2.3);
    }};
  // the tower: 30 cm proud, turrets on its corners, its own cornice and crenellations
  const T = line(along(L, TOWER[0]) .map((v, k) => v + L.N[k] * 0.3) as P2, along(L, TOWER[1]).map((v, k) => v + L.N[k] * 0.3) as P2);
  const tc = 1.835;
  const tower: Front = {tag: 'w04-212', a: T.A, b: along(T, T.L), n: T.N, ownEdge: true, segs: [seg([0, T.L], [[99, C.fire]], [
    cw(1.17, 1.05, [0.15, 2.85], {...DOOR(2.3), back: C.dark}, round(1.05, 2.85, {th: 0.12, out: 0.04, c: C.cream})),
    cw(2.47, 1.05, [0.15, 2.85], {...DOOR(2.3), back: C.dark}, round(1.05, 2.85, {th: 0.12, out: 0.04, c: C.cream})),
    ...[1.1, 2.47].flatMap(s => rows.map(y => fsWin(s, y))),
    ...[0.82, 1.79, 2.75].map(s => cw(s, 0.62, [12.4, 13.57], SASH(1, 3, {barCol: C.bar}), round(0.62, 13.57))),
  ])], extra: (t, F) => {
    for (const [y0, y1, p] of [[4.37, 4.53, 0.05], [4.78, 5.0, 0.04], [7.6, 7.8, 0.05], [8.12, 8.28, 0.04]] as const) longBand(t, F, 0, F.len, y0, y1, p, C.band);
    archBand(t, F, tc, 2.35, 1.27, 1.67, C.cream);
    slab(t, F.f, 1.82, 0.15, 0.2, 2.7, 0.06, C.cream, 0);
    circleBand(t, F, tc, 3.22, 0.24, 0.38, C.cream);
    archBand(t, F, tc, 9.95, 1.38, 1.6, C.band, 0.02);
    longBand(t, F, 0, F.len, 14.2, 14.3, 0.04, C.plaster);
    longBand(t, F, 0, F.len, 14.78, 15.05, 0.12, C.plaster);
    longBand(t, F, 0, F.len, 15.05, TT, 0.2, C.plaster);
    for (let s = 0.25; s < F.len - 0.2; s += 0.78) slab(t, F.f, s + 0.1, TT, 0.5, 0.52, 0.35, C.fire, -0.3);
    // the corbelled turrets: a grey corbel, a brick shaft, a white cap, straddling each corner
    for (const s of [-0.05, F.len + 0.05]) {
      slab(t, F.f, s, 10.65, 0.36, 0.45, 0.32, C.band, 0);
      slab(t, F.f, s, 11.1, 0.5, 0.7, 0.45, C.fire, 0);
      slab(t, F.f, s, 11.8, 0.58, 0.3, 0.52, C.plaster, 0);
    }
  }};
  return [tower, front];
}

// ---- surfaces: walls and roofs drawn from the measured plan ------------------------------------------------------------------
type V = number[];
function wallQ(a: P2, c: P2, y0: number, y1: number): Surface {
  return {type: 'WallSurface', rings: [[[a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]]]]};
}
/** a wall from y = 0 whose top runs through the (distance along a->c, height) points */
function wallTop(a: P2, c: P2, top: [number, number][]): Surface {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]), u = [(c[0] - a[0]) / L, (c[1] - a[1]) / L];
  const p = (s: number, y: number): V => [a[0] + u[0] * s, y, a[1] + u[1] * s];
  return {type: 'WallSurface', rings: [[p(0, 0), p(L, 0), ...top.slice().reverse().map(([s, y]) => p(s, y))]]};
}
function roofTris(pts: V[]): Surface[] {
  const out: Surface[] = [];
  for (let k = 1; k + 1 < pts.length; k++) {
    const t = [pts[0], pts[k], pts[k + 1]];
    const ar = (t[1][0] - t[0][0]) * (t[2][2] - t[0][2]) - (t[2][0] - t[0][0]) * (t[1][2] - t[0][2]);
    if (Math.abs(ar) < 1e-4) continue;
    out.push({type: 'RoofSurface', rings: [ar < 0 ? t : [t[0], t[2], t[1]]]});
  }
  return out;
}
const at3 = (p: P2, y: number): V => [p[0], y, p[1]];
const mid = (p: P2, q: P2): P2 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
/** a hipped roof over a rectangle a-b-c-d (a-b one long side), eaves `e`, ridge `r` along the long axis */
function hipRoof(a: P2, b: P2, c: P2, d: P2, e: number, r: number): Surface[] {
  const w = Math.hypot(d[0] - a[0], d[1] - a[1]) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  const m0 = mid(a, d), m1 = mid(b, c), r0: P2 = [m0[0] + u[0] * w, m0[1] + u[1] * w], r1: P2 = [m1[0] - u[0] * w, m1[1] - u[1] * w];
  return [...roofTris([at3(a, e), at3(b, e), at3(r1, r), at3(r0, r)]), ...roofTris([at3(c, e), at3(d, e), at3(r0, r), at3(r1, r)]),
    ...roofTris([at3(b, e), at3(c, e), at3(r1, r)]), ...roofTris([at3(d, e), at3(a, e), at3(r0, r)])];
}

export function buildWittenburgergracht571(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as Src;
  // brewery: the outer corners (BAG; the east corner's two mid-run vertices dropped) and the court's (3DBAG's court walls)
  const W: P2 = [-23.11, -1.78], S: P2 = [7.87, 16.06], E: P2 = [20.05, -5.22], N: P2 = [-8.24, -21.47];
  const O = [W, S, E, N], I: P2[] = [[-7.85, -3.27], [1.95, 2.33], [4.1, -1.4], [-5.7, -7.0]], R = O.map((p, k) => mid(p, I[k]));
  const LA = line(W, S), LNE = line(E, N), LNW = line(N, W);
  // the Hulpwacht and the school: one street line, P(s, d) d out of the front
  const LB = line([-57.01, -21.16], [-33.26, -7.63]);
  const P = (s: number, d: number): P2 => [LB.A[0] + LB.U[0] * s + LB.N[0] * d, LB.A[1] + LB.U[1] * s + LB.N[1] * d];
  const DB = (s: number) => -24.06 + 0.56 * s / 27.33;
  const surf: Surface[] = [], pand: number[] = [];
  const add = (p: number, ...ss: Surface[]) => { for (const s of ss) { surf.push(s); pand.push(p); } };
  O.forEach((p, k) => add(0, wallQ(p, O[(k + 1) % 4], 0, EA), wallQ(I[(k + 1) % 4], I[k], 0, EA)));
  O.forEach((p, k) => { const q = (k + 1) % 4; add(0, ...roofTris([at3(p, EA), at3(O[q], EA), at3(R[q], RA), at3(R[k], RA)]), ...roofTris([at3(I[q], EA), at3(I[k], EA), at3(R[k], RA), at3(R[q], RA)])); });
  // the Hulpwacht: walls to the parapet's solid, the tower to its cornice
  const [t0, t1] = TOWER, tb = -3.46;
  add(1, wallQ(P(0, 0), P(t0, 0), 0, EF), wallQ(P(t0, 0), P(t0, 0.3), 0, TT), wallQ(P(t0, 0.3), P(t1, 0.3), 0, TT), wallQ(P(t1, 0.3), P(t1, 0), 0, TT),
    wallQ(P(t1, 0), P(13.05, 0), 0, EF), wallQ(P(13.05, DB(13.05)), P(0, DB(0)), 0, EF), wallQ(P(0, DB(0)), P(0, 0), 0, EF),
    wallQ(P(t0, tb), P(t0, 0), EF, TT), wallQ(P(t1, 0), P(t1, tb), EF, TT), wallQ(P(t1, tb), P(t0, tb), EF, TT));
  add(1, ...roofTris([at3(P(0, 0), EF), at3(P(13.05, 0), EF), at3(P(13.05, DB(13.05)), EF), at3(P(0, DB(0)), EF)]),
    ...roofTris([at3(P(t0, 0.3), TT), at3(P(t1, 0.3), TT), at3(P(t1, tb), TT), at3(P(t0, tb), TT)]));
  // the double warehouse's pantile roofs behind the parapet: two hips running back from behind the tower
  add(1, ...hipRoof(P(0.25, -4.5), P(0.25, -23.4), P(6.4, -23.4), P(6.4, -4.5), EF, 14.85),
    ...hipRoof(P(6.7, -4.5), P(6.7, -23.3), P(12.85, -23.3), P(12.85, -4.5), EF, 14.85));
  // the school: two saddles along the street, their gable ends on the canal side and against the Hulpwacht
  const sB = 27.33, dB = -23.5, gab: [number, number][] = [[0, ES], [5.875, RS], [11.75, ES], [17.625, RS], [23.5, ES]];
  add(2, wallQ(P(13.05, 0), P(sB, 0), 0, ES), wallTop(P(sB, 0), P(sB, dB), gab), wallQ(P(sB, dB), P(13.05, dB), 0, ES),
    wallTop(P(13.05, dB), P(13.05, 0), gab.map(([s, y]) => [23.5 - s, y] as [number, number]).reverse()));
  for (const [d0, d1] of [[0, -11.75], [-11.75, dB]]) {
    const dm = (d0 + d1) / 2;
    add(2, ...roofTris([at3(P(13.05, d0), ES), at3(P(sB, d0), ES), at3(P(sB, dm), RS), at3(P(13.05, dm), RS)]),
      ...roofTris([at3(P(13.05, dm), RS), at3(P(sB, dm), RS), at3(P(sB, d1), ES), at3(P(13.05, d1), ES)]));
  }
  const fronts: Front[] = [brewerySW(LA), breweryNE(LNE), breweryNW(LNW), ...hulpwacht(LB)];
  for (const F of fronts) for (const sg of F.segs) sg.wins = sg.wins.map(w => ({...w, across: true}));
  // walls by building: the brewery east of x -26, the Hulpwacht and school by their s on the street line
  const sOf = (x: number, z: number) => (x - LB.A[0]) * LB.U[0] + (z - LB.A[1]) * LB.U[1];
  const who = (x: number, z: number) => (x > -26 ? 0 : sOf(x, z) < 13.0 ? 1 : 2);
  const court = (x: number, z: number) => x > -8.5 && x < 4.6 && z > -7.6 && z < 2.9;
  const colOf = [C.brew, C.fire, C.school];
  const src: Src = {...raw, surfaces: surf, surfacePand: pand};
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.brew,
    roof: C.roof,
    ledge: C.plaster,
    setbackAbove: 99,
    setbackColour: C.brew,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => colOf[who(w.cx, w.cz)],
    roofFor: s => { const r = s.rings[0], x = r.reduce((m, p) => m + p[0], 0) / r.length, z = r.reduce((m, p) => m + p[2], 0) / r.length, y = Math.max(...r.map(p => p[1]));
      return who(x, z) === 0 ? C.roof : who(x, z) === 2 ? C.roof : y > EF + 0.05 && y < TT - 0.05 ? C.pantile : C.flat; },
    plain: w => {
      if (court(w.cx, w.cz)) return true;
      // the brewery's SE side stands against its neighbour; the school's gable wall over the Hulpwacht's roof
      const sideSE = w.cx > 5 && w.n[0] > 0.7;
      const schoolNW = who(w.cx, w.cz) === 2 && Math.abs(sOf(w.cx, w.cz) - 13.05) < 0.3;
      return sideSE || schoolNW || w.len < 1.0 || w.yb > EF - 0.05;
    },
  });
}
