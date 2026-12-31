import type {BuildingTools} from './cultural-builders';
import {archSlab, poly, slab} from './nearbar-kit';
import {flushFaces, resetFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, roofSlope, stripDormer, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {balustradeRun, cornice, oculus, stoop, stoopFront} from './canal-front-kit';
import {houseShells, isParty, type HouseShell} from './canal-ensemble-kit';
import source from './herengracht-174-184-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Herengracht 174-184 (5 BAG panden, Rijksmonumenten 1763-1765, 1767, 1768; anchored at BAG 0363100012165020, Herengracht
 * 182), the west bank of the Herengracht between Huis Bartolotti and the Raadhuisstraat (monument ensembles pilot, lane
 * mon-herengracht-178-20261209). Order checked against BAG addresses: from the north 174 (pand 1), 176 (2), 178 (3), the
 * gap of no. 180 (tile house), 182 (0), 184 / Raadhuisstraat 32 (4).
 *
 * Fronts read off rectified Gemeente Amsterdam panoramas (CC BY 4.0) on a metre grid; s runs from the viewer's left.
 *  - Herengracht 174-178 from TMX7316010203-001975_pano_0000_000436 (2021-01-22, leaf-off, across the canal, 9 deg) and
 *    182 from _000439 (3 deg). That recording stands ~0.4 m off: both crops line up with the BAG lots shifted 0.4 m north
 *    (no. 182's five bays are symmetric about its lot centre only so), so s = crop s + 0.4.
 *    - 178 (s 0-4.87): dark brick, three bays of white sashes on five storeys (raised ground floor), a white door case with an
 *      oval light and a small plaque above, a rich white cornice to 17.3 (register: rijk gesneden rechte lijst, 4 stoeppalen);
 *    - 176 (4.87-8.57): narrow, red stucco, a white XIX pui (window and tall door between three pilasters, entablature),
 *      two bays on two storeys in white surrounds, a white cornice on consoles, a balustrade and a central arched dormer
 *      (register: smalle gepleisterde gevel onder rechte lijst met consoles, dakkapel en balustrade);
 *    - 174 (8.57-16.86): grey hardstone, three bays of dark-framed windows on four storeys, the door in the north bay in a
 *      pilastered case under an entablature, a stoop, a modillion cornice to 16.4 (register: hardstenen gevel onder
 *      klossenlijst, met stoep, stoeppalen en deurpartij);
 *    - 182 (17.0 m): Druck's 1772 sandstone double house: five bays (the door axis in the middle), the arched door over a
 *      double stoop with iron rails, an entablature at 7 m, tall bel-etage windows (the middle one under a pediment cornice
 *      over a carved apron), two more storeys, a cornice at 20 m and a plain attic to 23.7 (register: Louis XVI gevel onder
 *      rechte lijst en attiek).
 *  - Herengracht 184 / Raadhuisstraat 32, Berlage and Bonda 1897: the Raadhuisstraat curve from b_20241216_0911_Track30
 *    _Sphere_00030/_00032/_00035 (December 2024, leaf-off); the Herengracht face from Track31_Sphere_00050 and the 2021
 *    canal panorama _000440 (a tree stands before it, so its upper bays are approximate).
 *
 * Roofs: one roof per house from its BAG lot (`houseShells`); no. 184 keeps 3DBAG's LoD2.2 roof (gables, tower).
 */
const C = {
  sand: 'stone',
  white: 'white',
  hard: 'concrete',
  red: 'red',
  dbrick: 'greyBrick',
  berlage: 'ochre',
  granite: 'gold',
  frame: 'frame',
  dark: 'dark',
  door: 'green',
  awning: 'blue',
  iron: 'bronze',
  tile: 'pink',
  greyTile: 'copper',
  flatRoof: 'slate',
  brick: 'brick',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type C2 = Col;
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
/** A front from its viewer's-left end a to its right end b: n is the outward normal (the kit's tangent is (n.z, -n.x)). */
const frontLine = (a: P2, b: P2) => { const u = norm2(b[0] - a[0], b[1] - a[1]); return {a, b, n: [-u[1], u[0]] as P2}; };
const SASH = (cols = 2, rows = 3, frame: Col = C.frame): OpenOpts => ({depth: 0.18, edge: 0.07, bar: 0.045, frame, cols, rows, ...slimSash(cols, rows)});
const DOOR = (back: Col = C.door, transom?: number): OpenOpts => ({depth: 0.26, edge: 0.07, bar: 0.05, frame: C.frame, back, ...(transom ? {bars: [transom]} : {})});
const SHOP = (cols = 2, back: Col | null = 'glass'): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.dark, cols, back});
const cells = (ss: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => ss.map(s => ({s, w, y, o})));
/** a light drawn on a gable above the shell's eaves: frame bars round a dark pane */
function gableLight(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, out = 0, arched = false) {
  const e = 0.07;
  slab(b, F.f, s, y0 + e, w - 2 * e, y1 - y0 - 2 * e, 0.06, C.dark, out);
  for (const t of [s - w / 2 + e / 2, s + w / 2 - e / 2]) slab(b, F.f, t, y0, e, y1 - y0, 0.1, C.frame, out);
  slab(b, F.f, s, y0, w, e, 0.1, C.frame, out);
  if (arched) archSlab(b, F.f, s, y1 - w / 2, w + 0.2, w / 2 + 0.1, 0.08, C.white, out); else slab(b, F.f, s, y1 - e, w, e, 0.1, C.frame, out);
}
/** a stone surround (architrave) round an opening: jambs and a head, `w` the opening's width */
function surround(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, c: Col, sw = 0.14, out = 0.04) {
  for (const k of [-1, 1]) slab(b, F.f, s + k * (w / 2 + sw / 2), y0, sw, y1 - y0, out + 0.02, c, 0);
  slab(b, F.f, s, y1, w + 2 * sw, sw, out + 0.02, c, 0);
  slab(b, F.f, s, y0 - 0.1, w + 2 * sw, 0.1, out + 0.1, c, 0);
}

/**
 * A lot ring with its front laid on a straight line from a to b (viewer's left to right): corners within `snap` m of the line
 * move onto it and corners standing more than `snap` before it (a stoop jut BAG draws as part of the lot) are dropped, so
 * `houseShells` stands one front wall per house on the line the photo measures.
 */
export function frontOnLine(ring: number[][], a: P2, b: P2, snap = 0.35): number[][] {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n: P2 = [-u[1], u[0]];
  return ring.flatMap(p => {
    const s = (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1], d = (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
    if (s < -0.05 || s > L + 0.05) return [p];
    if (d > snap) return [];
    return Math.abs(d) <= snap ? [[p[0] - n[0] * d, p[1] - n[1] * d]] : [p];
  });
}

export function buildHerengracht174184(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.45 ? [p[0], 0, p[2]] : p)))}));
  const HOUSES: Record<number, HouseShell> = {
    1: {depth: 14, eaves: 16.4, ridge: 17.9, run: 1.6, rear: 14.4},
    2: {depth: 12, eaves: 11.8, ridge: 13.2, run: 2.0, rear: 11.9},
    3: {depth: 7, eaves: 17.3, ridge: 18.8, run: 1.2, rear: 13.2},
    0: {depth: 24, eaves: 23.7, ridge: 28.3, run: 6.5, rear: 21.5},
  };
  const A178: P2 = [14.48, -17.34], B174: P2 = [15.6, -34.16], A182: P2 = [12.66, 8.29], B182: P2 = [13.9, -8.7];
  const street = {a: A178, n: frontLine(A178, B174).n};
  const rings = raw0.nativeRings.map((r, i) => (i === 0 ? frontOnLine(r, A182, B182, 0.3) : i === 4 ? r : frontOnLine(r, A178, B174, 0.3)));
  const shells = houseShells(feet, raw0.surfacePand, rings, street, {...HOUSES, 0: {...HOUSES[0], street: {a: A182, n: frontLine(A182, B182).n}}});
  const party = isParty(shells.party);
  const src: Src = {...raw0, surfacePand: shells.pands, surfaces: shells.surfaces};

  // ---- Herengracht 174-178 (s from no. 178's south corner) -------------------------------------------------------------
  const f178: Front = {
    tag: 'her-174-178',
    ...frontLine(A178, B174),
    ownEdge: true,
    segs: [
      { // 178: dark brick, three bays on five storeys
        s: [0, 4.87],
        // a hardstone plinth (1 m) with the barred cellar door under the south bay and the souterrain light in its well under
        // the middle one (recording_2025-06-16_03-46-32_01549, June 2025)
        bands: [[0.98, C.hard], [99, C.dbrick]],
        wins: [
          {s: 0.9, w: 0.8, y: [0.05, 0.92], o: DOOR(C.dark)},
          {s: 2.4, w: 0.9, y: [0.1, 0.9], o: SASH(3, 1, C.dark)},
          ...cells([0.9, 2.4], 1.05, [[2.0, 4.2]], SASH(2, 3)),
          {s: 3.95, w: 1.0, y: [1.05, 2.95], o: DOOR()},
          ...cells([0.9, 2.4, 3.95], 1.05, [[5.0, 7.2], [7.8, 10.2]], SASH(2, 3)),
          ...cells([0.9, 2.4, 3.95], 1.05, [[11.0, 12.5], [13.2, 14.9]], SASH(2, 2)),
        ],
      },
      { // 176: red stucco over the white pui
        s: [4.87, 8.57],
        bands: [[99, C.red]],
        wins: [
          {s: 5.85, w: 0.9, y: [2.4, 4.1], o: SASH(2, 2, C.dark)},
          {s: 7.5, w: 1.25, y: [1.05, 4.15], o: DOOR(C.dark, 2.4)},
          ...cells([5.85, 7.55], 1.1, [[5.2, 7.4], [8.0, 10.0]], SASH(2, 3)),
        ],
      },
      { // 174: grey hardstone, three bays of dark-framed windows; the door in the north bay
        s: [8.57, 16.86],
        bands: [[99, C.hard]],
        wins: [
          ...cells([10.35, 12.8], 1.45, [[1.9, 5.0]], SASH(2, 4, C.dark)),
          {s: 15.25, w: 1.4, y: [1.45, 4.0], o: DOOR(C.dark)},
          {s: 15.25, w: 1.4, y: [4.1, 5.0], o: SASH(2, 1, C.dark)},
          ...cells([10.35, 12.8, 15.25], 1.45, [[5.8, 8.6]], SASH(2, 3, C.dark)),
          ...cells([10.35, 12.8, 15.25], 1.45, [[9.3, 11.3], [12.1, 14.1]], SASH(2, 2, C.dark)),
        ],
      },
    ],
    extra: (t, F) => {
      // 178: the white door case with its oval light, the plaque, the stoop and the carved cornice
      for (const k of [-1, 1]) slab(t, F.f, 3.95 + k * 0.62, 1.0, 0.2, 2.95, 0.12, C.white, 0);
      slab(t, F.f, 3.95, 2.95, 1.45, 1.0, 0.08, C.white, 0);
      oculus(t, F.f, 3.95, 3.45, 0.32, {ring: C.white, frame: C.frame, out: 0.08});
      slab(t, F.f, 3.95, 4.2, 1.0, 0.45, 0.06, C.white, 0);
      // the low stoop: a flight straight out to the pavement between curved iron rails, stone posts either side (01549)
      stoopFront(t, F.f, {t: 3.95, w: 1.45, top: 1.0, depth: 0.8, n: 3, stone: C.hard, rail: C.iron});
      for (const k of [-1, 1]) slab(t, F.f, 3.95 + k * 0.95, 0, 0.28, 0.9, 0.28, C.hard, 1.5);
      // 176: its own flight straight out before the pui door, rails (01549)
      stoopFront(t, F.f, {t: 7.5, w: 1.6, top: 1.0, depth: 0.7, n: 3, stone: C.hard, rail: C.iron});
      cornice(t, F.f, 0, 4.87, 15.75, {h: 1.25, proj: 0.55, col: C.white});
      slab(t, F.f, 2.43, 17.0, 4.87, 0.3, 0.2, C.white, 0);
      // 176: pui pilasters and entablature, the cornice on consoles, the balustrade, the arched dormer
      for (const [s0, s1] of [[4.9, 5.4], [6.3, 6.85], [8.3, 8.55]] as const) slab(t, F.f, (s0 + s1) / 2, 0, s1 - s0, 4.2, 0.05, C.white, 0);
      for (const s of [5.0, 6.55, 8.43]) slab(t, F.f, s, 0, 0.22, 4.2, 0.1, C.white, 0);
      slab(t, F.f, 5.85, 0.2, 0.9, 2.05, 0.05, C.white, 0);
      slab(t, F.f, 6.72, 4.2, 3.6, 0.55, 0.16, C.white, 0);
      for (const s of [5.85, 7.55]) for (const [y0, y1] of [[5.2, 7.4], [8.0, 10.0]] as const) surround(t, F, s, 1.1, y0, y1, C.white, 0.1);
      cornice(t, F.f, 4.87, 8.57, 10.75, {h: 0.8, proj: 0.45, col: C.white});
      balustradeRun(t, F.f, 5.0, 8.45, 11.55, {h: 0.8, col: C.white, out: 0, depth: 0.22, bays: 2});
      resetFaces();
      stripDormer(t, F, {t0: 6.1, t1: 7.34, y0: 12.0, y1: 13.35, out: -0.4, depth: 1.4, wall: C.sand, cap: C.sand,
        lights: [{s: 6.72, w: 0.8, y: [12.2, 13.1], o: SASH(2, 2)}]});
      flushFaces(t);
      archSlab(t, F.f, 6.72, 13.1, 1.3, 0.35, 0.12, C.white, -0.37);
      poly(t, F.f, 6.72, 13.42, [[-0.35, 0], [0.35, 0], [0.12, 0.3], [0.05, 0.62], [-0.05, 0.62], [-0.12, 0.3]], 0.15, C.white, -0.45);
      // 174: the pilastered door case and entablature, the stoop, the modillion cornice
      for (const s of [14.2, 16.45]) slab(t, F.f, s, 1.4, 0.36, 3.6, 0.14, C.hard, 0);
      slab(t, F.f, 15.32, 5.0, 2.75, 0.55, 0.22, C.hard, 0);
      stoop(t, F.f, {t0: 14.05, t1: 16.6, top: 1.4, depth: 1.5, flights: [{t: 13.85, dir: -1, n: 4}], stone: C.hard, rail: C.iron});
      cornice(t, F.f, 8.57, 16.86, 15.0, {h: 1.1, proj: 0.6, col: C.hard});
      for (let k = 0; k < 15; k++) slab(t, F.f, 8.9 + k * 0.55, 14.75, 0.18, 0.28, 0.45, C.hard, 0);
      slab(t, F.f, 12.7, 16.1, 8.29, 0.3, 0.15, C.hard, 0);
    },
  };

  // ---- Herengracht 182 (s from its south corner) -----------------------------------------------------------------------
  const BAYS = [1.9, 5.4, 11.7, 15.1], AX = 8.55;
  const f182: Front = {
    tag: 'her-182',
    ...frontLine(A182, B182),
    ownEdge: true,
    segs: [{
      s: [0, 17.04],
      bands: [[99, C.sand]],
      wins: [
        ...cells(BAYS, 1.65, [[2.6, 6.0]], SASH(3, 5)),
        {s: AX, w: 1.5, y: [2.55, 4.9], o: DOOR(C.dark)},
        {s: AX, w: 1.5, y: [5.0, 6.1], o: SASH(4, 2)},
        ...cells([...BAYS, AX], 1.7, [[8.0, 11.2]], SASH(3, 6)),
        ...cells([...BAYS, AX], 1.65, [[13.0, 15.9]], SASH(3, 5)),
        ...cells([...BAYS, AX], 1.6, [[17.0, 19.4]], SASH(3, 4)),
        ...cells([0.75, 16.3], 0.5, [[0.35, 1.05]], SASH(1, 1, C.dark)),
      ],
    }],
    extra: (t, F) => {
      // window surrounds, the arched door case and the stoop with its two iron-railed flights
      for (const s of BAYS) for (const [y0, y1] of [[2.6, 6.0], [8.0, 11.2], [13.0, 15.9], [17.0, 19.4]] as const) surround(t, F, s, s === AX ? 1.7 : 1.65, y0, y1, C.sand);
      for (const [y0, y1] of [[13.0, 15.9], [17.0, 19.4]] as const) surround(t, F, AX, 1.65, y0, y1, C.sand);
      for (const k of [-1, 1]) slab(t, F.f, AX + k * 0.95, 2.5, 0.3, 3.0, 0.14, C.sand, 0);
      archSlab(t, F.f, AX, 5.5, 2.2, 0.9, 0.12, C.sand, 0);
      stoop(t, F.f, {t0: AX - 1.4, t1: AX + 1.4, top: 2.5, depth: 1.9, flights: [{t: AX - 1.55, dir: -1, n: 7}, {t: AX + 1.55, dir: 1, n: 7}], stone: C.hard, rail: C.iron});
      // the entablature over the ground storey, the carved apron and the pediment cornice of the middle window
      longBand(t, F, 0, 17.04, 6.75, 7.35, 0.18, C.sand);
      slab(t, F.f, AX, 7.35, 2.3, 0.65, 0.1, C.sand, 0);
      for (let k = 0; k < 6; k++) oculus(t, F.f, AX - 0.95 + k * 0.38, 7.67, 0.13, {ring: C.sand, frame: C.sand, glass: C.sand, out: 0.1});
      for (const k of [-1, 1]) slab(t, F.f, AX + k * 1.0, 10.6, 0.22, 0.75, 0.3, C.sand, 0);
      slab(t, F.f, AX, 11.35, 2.5, 0.35, 0.4, C.sand, 0);
      // the crowning cornice, the attic and its coping
      cornice(t, F.f, 0, 17.04, 20.0, {h: 0.95, proj: 0.6, col: C.sand, returns: 0.3});
      slab(t, F.f, 8.52, 23.4, 17.04, 0.3, 0.25, C.sand, 0);
    },
  };

  // ---- Herengracht 184 / Raadhuisstraat 32 (Berlage and Bonda 1897): sandstone, arched shops, oriels, gables, a tower ------
  // levels from the Raadhuisstraat crops: shop arches to 3.6, a band at 4.2, storeys at 5.4 / 8.7 / 12.0, attic lights at 16
  const R1: [number, number] = [5.4, 7.4], R2: [number, number] = [8.7, 10.7], R3: [number, number] = [12.0, 14.0];
  const PAIR = SASH(2, 2), SHOPA = (s: number, w: number): Win => ({s, w, y: [0.25, 3.65], o: SHOP(3), head: {spring: 3.0, segmental: true}});
  const archLight = (s: number, w: number, y: [number, number]): Win => ({s, w, y, o: SASH(1, 1), head: {spring: y[1] - w / 2, segmental: true}});
  const bandsB: [number, C2][] = [[99, C.berlage]];
  /** a narrow stone oriel on a corbel, its windows, a pyramid cap: a box `w` wide, `d` out, from y0 to y1 */
  const oriel = (t: BuildingTools, F: FR, s: number, w: number, d: number, y0: number, y1: number, lights: [number, number][]) => {
    for (let k = 0; k < 4; k++) slab(t, F.f, s, y0 - 0.7 + k * 0.175, w - (3 - k) * 0.22, 0.175, d - (3 - k) * 0.15, C.berlage, 0);
    slab(t, F.f, s, y0, w, y1 - y0, d, C.berlage, 0);
    for (const [a, c] of lights) {
      slab(t, F.f, s, a, w - 0.6, c - a, 0.04, C.dark, d);
      for (const k of [-1, 1]) slab(t, F.f, s + k * (w - 0.6) / 2, a, 0.07, c - a, 0.08, C.frame, d);
      for (const y of [a, (a + c) / 2, c - 0.07]) slab(t, F.f, s, y, w - 0.6, 0.07, 0.08, C.frame, d);
      slab(t, F.f, s, a - 0.15, w - 0.3, 0.12, 0.12, C.berlage, d);
    }
    for (const y of [y1 - 0.3]) slab(t, F.f, s, y, w + 0.12, 0.3, d + 0.08, C.berlage, -0.04);
    poly(t, F.f, s, y1, [[-w / 2 - 0.05, 0], [w / 2 + 0.05, 0], [0, 1.15]], d + 0.2, C.greyTile, -0.05);
  };
  const crenels = (t: BuildingTools, F: FR, s0: number, s1: number, y: number) => {
    slab(t, F.f, (s0 + s1) / 2, y - 0.8, s1 - s0, 0.8, 0.45, C.berlage, -0.25);
    slab(t, F.f, (s0 + s1) / 2, y, s1 - s0 + 0.1, 0.18, 0.55, C.berlage, -0.3);
    for (let s = s0 + 0.6; s < s1 - 0.3; s += 1.5) slab(t, F.f, s, y - 0.55, 0.28, 0.3, 0.07, C.dark, 0.19);
  };
  const fR32c: Front = {
    tag: 'r32c', ...frontLine([-17.88, 7.69], [-11.74, 11.1]), ownEdge: true,
    segs: [{s: [0, 7.02], bands: bandsB, wins: [
      {s: 1.6, w: 1.5, y: [0.2, 3.4], o: DOOR(C.dark), head: {spring: 2.7, segmental: true}},
      ...cells([1.7], 0.6, [[7.5, 9.0], [10.8, 12.4], [13.5, 15.2]], SASH(1, 2)),
      SHOPA(5.1, 3.4),
      ...cells([4.95, 6.05], 0.7, [R1, R2, R3], PAIR),
      archLight(5.5, 0.45, [16.0, 16.7]),
    ]}],
    extra: (t, F) => {
      slab(t, F.f, 1.6, 4.9, 2.2, 0.45, 0.3, C.berlage, 0);
      longBand(t, F, 2.9, 7.02, 4.2, 4.6, 0.12, C.berlage);
      crenels(t, F, 3.5, 7.02, 18.55);
    },
  };
  const fR32b: Front = {
    tag: 'r32b', ...frontLine([-11.74, 11.1], [-0.95, 15.12]), ownEdge: true,
    segs: [{s: [0, 11.51], bands: bandsB, wins: [
      SHOPA(2.05, 3.5), SHOPA(8.25, 3.5),
      {s: 5.3, w: 1.0, y: [0.2, 2.9], o: DOOR(C.dark)},
      ...cells([1.1, 2.3, 7.9, 9.1], 0.95, [R1, R2, R3], PAIR),
      ...[0.6, 3.6, 7.0, 9.8].map(s => archLight(s, 0.45, [16.0, 16.7])),
      ...[2.35, 8.6].map(s => archLight(s, 0.75, [16.0, 17.0])),
    ]}],
    extra: (t, F) => {
      longBand(t, F, 0, 11.51, 4.2, 4.6, 0.12, C.berlage);
      oriel(t, F, 5.3, 1.4, 0.55, 4.6, 15.0, [[5.8, 7.3], [8.9, 10.5], [12.3, 14.0]]);
      crenels(t, F, 0, 11.51, 18.55);
    },
  };
  const fR32a: Front = {
    tag: 'r32a', ...frontLine([-0.95, 15.12], [10.58, 17.45]), ownEdge: true,
    segs: [{s: [0, 11.76], bands: bandsB, wins: [
      SHOPA(2.4, 3.6), SHOPA(8.6, 3.0),
      ...cells([0.95, 2.45], 0.9, [R1, R2, R3], PAIR),
      ...cells([8.55], 1.0, [R1, R2, R3], PAIR),
      archLight(1.4, 0.4, [15.7, 16.6]), archLight(3.9, 0.4, [15.7, 16.6]),
      ...cells([2.2, 3.0], 0.6, [[15.7, 17.0]], SASH(1, 2)),
    ]}],
    extra: (t, F) => {
      longBand(t, F, 0, 10.5, 4.2, 4.6, 0.2, C.berlage);
      oriel(t, F, 5.45, 1.6, 0.55, 4.6, 14.8, [[5.6, 7.1], [8.8, 10.3], [12.1, 13.7]]);
      // the pointed gable: coping along both slopes, three arched lights, the ball finial
      const g0 = -0.1, g1 = 6.0, gx = 2.95, gy0 = 17.3, gy1 = 22.6;
      poly(t, F.f, 0, 0, [[g0, gy0], [g1, gy0], [gx + 0.25, gy1], [gx - 0.25, gy1]], 0.6, C.berlage, -0.45);
      for (const [a, c] of [[[g0, gy0], [gx, gy1]], [[g1, gy0], [gx, gy1]]] as [P2, P2][]) {
        const L = Math.hypot(c[0] - a[0], c[1] - a[1]), ang = Math.atan2(c[1] - a[1], c[0] - a[0]);
        const nx = -Math.sin(ang) * 0.25, ny = Math.cos(ang) * 0.25;
        poly(t, F.f, 0, 0, [[a[0], a[1]], [c[0], c[1]], [c[0] + nx, c[1] + ny], [a[0] + nx, a[1] + ny]], 0.8, C.berlage, -0.5);
        void L;
      }
      for (const s of [2.45, 2.95, 3.45]) gableLight(t, F, s, 0.36, 18.4, 19.4, 0.17, true);
      slab(t, F.f, gx, gy1, 0.45, 0.4, 0.7, C.berlage, -0.45);
      oculus(t, F.f, gx, gy1 + 0.65, 0.28, {ring: C.berlage, frame: C.berlage, glass: C.berlage, out: -0.4});
      cornice(t, F.f, 6.2, 10.4, 17.3, {h: 0.4, proj: 0.35, col: C.berlage});
      resetFaces();
      stripDormer(t, F, {t0: 8.1, t1: 9.1, y0: 18.0, y1: 19.3, out: -1.0, depth: 1.2, wall: C.white, cap: C.white,
        lights: [{s: 8.6, w: 0.6, y: [18.2, 19.0], o: SASH(1, 2)}]});
      flushFaces(t);
      slab(t, F.f, 6.45, 4.6, 0.12, 13.0, 0.12, C.greyTile, 0.08);
    },
  };
  // the rounded corner: three storeys of loggias (round arches over stone parapets)
  const fCorner: Front = {
    tag: 'r32-corner', ...frontLine([10.58, 17.45], [12.05, 16.28]), ownEdge: true, facing: 0.9,
    segs: [{s: [0, 1.88], bands: bandsB, wins: [
      ...[R1, R2, R3].map(([y0, y1]): Win => ({s: 0.94, w: 1.2, y: [y0 - 0.4, y1 + 0.3], o: {depth: 0.8, edge: 0, back: C.dark}, head: {spring: y1 - 0.3, segmental: true}})),
    ]}],
    extra: (t, F) => {
      for (const [y0] of [R1, R2, R3]) slab(t, F.f, 0.94, y0 - 0.4, 1.3, 0.95, 0.12, C.berlage, 0);
    },
  };
  const fH184: Front = {
    tag: 'her-184', ...frontLine([12.05, 16.28], [12.66, 8.29]), ownEdge: true,
    segs: [{s: [0, 8.01], bands: bandsB, wins: [
      SHOPA(3.45, 5.0),
      ...cells([1.6, 3.7], 1.1, [R1, R2, R3], PAIR),
      ...cells([6.5], 0.9, [R1, R2, R3, [16.0, 17.4], [18.6, 19.8]], PAIR),
      ...cells([1.6, 3.7], 0.6, [[16.0, 17.0]], SASH(1, 2)),
    ]}],
    extra: (t, F) => {
      longBand(t, F, 0, 8.01, 4.2, 4.6, 0.12, C.berlage);
      poly(t, F.f, 0, 0, [[0.05, 17.3], [5.1, 17.3], [2.85, 22.2], [2.35, 22.2]], 0.6, C.berlage, -0.45);
      for (const s of [2.0, 2.6, 3.2]) gableLight(t, F, s, 0.36, 17.6, 18.6, 0.17, true);
      oculus(t, F.f, 2.6, 22.45, 0.25, {ring: C.berlage, frame: C.berlage, glass: C.berlage, out: -0.4});
      crenels(t, F, 5.1, 8.01, 21.6);
    },
  };

  const inside = (r: number[][], p: P2) => {
    let c = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, zi] = r[i], [xj, zj] = r[j];
      if ((zi > p[1]) !== (zj > p[1]) && p[0] < (xj - xi) * (p[1] - zi) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  const WALL: Record<number, Col> = {0: C.sand, 1: C.hard, 2: C.red, 3: C.dbrick, 4: C.berlage};
  const lotAt = (x: number, z: number) => raw0.nativeRings.findIndex(r => inside(r, [x, z]));
  const wallAt = (w: {n: P2; cx: number; cz: number}): Col => WALL[lotAt(w.cx - w.n[0] * 0.3, w.cz - w.n[1] * 0.3)] ?? C.brick;
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    party(w) || w.len < 3.4 || w.yt - w.yb < 3.4 || Math.abs(w.n[1]) > 0.9;
  // the backs of the houses face gardens and courts: a sash per storey
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows = ([[2.2, 4.4], [5.2, 7.4], [8.2, 10.2], [11.2, 13.0], [14.2, 16.0], [17.2, 19.2]] as [number, number][]).filter(y => y[1] < w.yt - 0.6);
    return {bands: [[99, wallAt(w)]], rows: rows.map(y => ({y, pitch: 2.4, w: 1.1, o: {...SASH(2, 2), depth: 0.12}}))};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [f178, f182, fR32c, fR32b, fR32a, fCorner, fH184],
    wall: C.brick,
    roof: C.greyTile,
    ledge: C.berlage,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.greyTile : C.flatRoof),
    zoned: zoneForWall,
    wallFor: wallAt,
    shellWallFor: sf => { const r = sf.rings[0], cx = r.reduce((m, p) => m + p[0], 0) / r.length, cz = r.reduce((m, p) => m + p[2], 0) / r.length; return lotAt(cx, cz) === 4 ? C.berlage : undefined; },
    plain: isPlain,
  });
}
