import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {buildHandBlock, longBand, type Front, type Win} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {gableWall, rollaagBand, type V2} from './shell-gable-fit';
import {along, cornice, front, gableEndsOn, line, nearestRing, onFront, windowKinds, type Line} from './canal-monument-row-kit';
import source from './zeeburgerdijk-59-109-footprints.json';

/**
 * Zeeburgerdijk 59-109 (gemeentelijk monument 200668; monument ensembles lane mon-zeeburgerdijk-20261212): J.H.W. Leliman's
 * 1916 housing for Woningbouwvereeniging Eigen Haard, 26 BAG panden in one 215 m row on the north side of the dike, fronts to
 * the south. The register: "een lange rij etagewoningen met een bijzondere stedenbouwkundige geleding van afwisselend twee,
 * drie en vier lagen met een kapverdieping. Opmerkelijk zijn de net iets terugspringende delen precies in de assen van de
 * Lombok-, Padang- en Djambistraat, die geaccentueerd worden met telkens twee gemetselde topgevels aan weerszijden van kloeke
 * uit de gevel gemetselde schoorstenen ... De ingangen zijn steeds gekoppeld per twee, drie of vier."
 * Fronts from the June and September 2025 drives (recording_2025-06-16_08-26-12_00770 ... _00805,
 * recording_2025-09-26_08-46-58_00224, recording_2025-09-26_07-29-39_00014 and _00055; 11-15 m, after the 2023-24
 * renovation: cream frames, red doors, pantiles, solar panels), each row segment rectified on its BAG line, heights the crop
 * labels less the pavement. Four series, drawn from one layout each:
 *  - T (west 9, 24, 22 and middle 21, 25, 2): four storeys and an attic, balconied double bays, a pointed gable over the
 *    middle stair group, dormers;
 *  - M (5 ... 19): three storeys and a pantile roof, units of two panden mirrored about a paired entrance;
 *  - G2 (0+16, 20+3, 14+6; the recessed axes of Lombok-, Padang- and Djambistraat): twin brick gables either side of a
 *    chimney stack proud of the front, balconies, entrance bays at each end;
 *  - L (12, 7, 8 and 18, 13, 15): two storeys under pantiles, wall dormers with boarded pointed gables.
 * Roofs: houseShells saddles along the street, one eaves and ridge per series (3DBAG's eaves wander along the row and its
 * hips rose over the recessed axes' twin gables). Brick per pand from each crop's median (pand-to-pand differences kept, lifted from the shade).
 * Not drawn: the 1916 tile tableau between 97 and 99 (not found in the 2025 crops, behind a tree), the solar panels, the
 * pantile canopy over the west entrance of 5 (no lean-to canopy in the kit), the balconies' slatted balustrades (drawn as
 * solid cream panels), rainwater pipes, the house numbers.
 */
const C = {
  b1: 'brick', b2: 'bronze', b3: 'greyBrick', b4: 'copper', b5: 'pink', b6: 'ochre',
  door: 'red', frame: 'frame', cream: 'gold', dormer: 'gold', lintel: 'stone', roof: 'slate', dark: 'dark', plinth: 'concrete', board: 'green',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRings: number[][][]; surfacePand: number[]};
const {SASH, DOOR: DOOR0} = windowKinds(C.frame, C.dark);
const DOOR = (transom?: number, leaves = 1) => ({...DOOR0(transom), cols: leaves, back: C.door});
/** a paired (or tripled) entrance as one opening, its leaves split by the frame's bar: the 10 cm brick slip between two leaves
 * read wrong (the doors share one frame) and its sliver triangles threw the audit's wall planes */
const FD = {frame: C.frame, dark: C.dark};
/** an opening from its two edges along the front */
const at = (s0: number, s1: number, y: [number, number], o: Win['o']): Win => ({s: (s0 + s1) / 2, w: s1 - s0, y, o});
const span = (s0: number, s1: number, ys: [number, number][], o: Win['o']): Win[] => ys.map(y => at(s0, s1, y, o));

/** a cream balcony box: slab `y`, panel to `y + h`, two dark steel brackets (the plinth's dark slot: structure, not an opening) */
function balcony(b: BuildingTools, F: FR, s0: number, s1: number, y: number, h = 1.1, depth = 0.8) {
  const s = (s0 + s1) / 2, w = s1 - s0;
  slab(b, F.f, s, y, w, 0.15, depth, C.cream, 0);
  slab(b, F.f, s, y + 0.15, w, h - 0.15, 0.06, C.cream, depth - 0.06);
  for (const e of [s0 + 0.08, s1 - 0.08]) slab(b, F.f, e, y + 0.15, 0.06, h - 0.15, depth, C.cream, 0);
  for (const e of [s0 + 0.2, s1 - 0.2]) slab(b, F.f, e, y - 0.55, 0.16, 0.55, 0.55, C.plinth, 0);
}
/** a pointed brick gable from `y0` on the front, apex `apex`, flush with the wall below (one plane), brick coping; its lights
 * laid on (dark light 3.5 cm proud in a cream frame 7.5 cm proud): cut through, the holed gable triangulates into slivers whose normals threw
 * the audit's plane fit 25-70 cm off this far (50-95 m) from the model's origin, and the lights read as outside their wall */
function gable(b: BuildingTools, F: FR, s0: number, s1: number, y0: number, apex: number, col: Col, lights: [number, number, number, number][], coping: Col) {
  const g: V2[] = [[s1, y0], [s0, y0], [(s0 + s1) / 2, apex]];
  gableWall(b, F.f, g, 0.15, col, 0);
  rollaagBand(b, F.f, g, {width: 0.14, colour: coping, out: 0.04});
  for (const [a, c, y, h] of lights) {
    const m = (a + c) / 2, w = c - a;
    slab(b, F.f, m, y, w, h, 0.035, C.dark, 0);
    for (const dx of [-w / 2 + 0.03, w / 2 - 0.03, 0]) slab(b, F.f, m + dx, y, 0.06, h, 0.075, C.frame, 0);
    for (const yy of [y, y + h - 0.06]) slab(b, F.f, m, yy, w, 0.06, 0.075, C.frame, 0);
  }
}
/** a wall dormer on a pantile roof: brick cheeks to `y1`, a boarded pointed top to `apex` with cream barges, the roof behind */
function wallDormer(b: BuildingTools, F: FR, s0: number, s1: number, y0: number, y1: number, apex: number, col: Col, light: [number, number, number, number]) {
  const c = (s0 + s1) / 2;
  poly(b, F.f, 0, 0, [[s1 + 0.2, y1 - 0.15], [s0 - 0.2, y1 - 0.15], [c, apex + 0.12]], 3.0, C.roof, -3.3);
  slab(b, F.f, c, y0 - 0.6, s1 - s0, y1 - y0 + 0.6, 2.9, col, -3.3);
  const [a, e, y, h] = light;
  gableWall(b, F.f, [[s1, y0], [s0, y0], [s0, y1], [s1, y1]], 0.35, col, 0, [{s: (a + e) / 2, w: e - a, y: [y, y + h], back: C.dark, depth: 0.02}]);
  const top: V2[] = [[s1, y1], [s0, y1], [c, apex]];
  gableWall(b, F.f, top, 0.35, C.board, 0);
  rollaagBand(b, F.f, top, {width: 0.16, colour: C.cream, out: 0.04});
}

/** a dormer `back` m deep standing on the eaves, its front on the wall plane: a thin cream front with the light cut through
 * (its glazing 2 cm in, clear of the roof), a cream body behind, a low pointed cap or a flat lid */
function flatDormer(b: BuildingTools, F: FR, s: number, y0: number, w: number, h: number, back: number, cap = true) {
  const s0 = s - w / 2, s1 = s + w / 2;
  gableWall(b, F.f, [[s1, y0], [s0, y0], [s0, y0 + h], [s1, y0 + h]], 0.12, C.dormer, 0,
    [{s, w: w - 0.45, y: [y0 + 0.32, y0 + h - 0.22], back: C.dark, depth: 0.02}]);
  slab(b, F.f, s, y0, w, h, back - 0.16, C.dormer, -back);
  if (cap) poly(b, F.f, s, y0 + h, [[-w / 2 - 0.1, 0], [w / 2 + 0.1, 0], [0, Math.min(0.45, w * 0.25)]], back + 0.08, C.dormer, -back);
  else slab(b, F.f, s, y0 + h, w + 0.16, 0.14, back + 0.08, C.dormer, -back);
}

// ---- series T: four storeys and an attic, 25.1 m (west 9, 24, 22; middle 21, 25, 2) -----------------------------------------
const T = {ground: [0.8, 2.6] as [number, number], rows: [[3.7, 5.6], [7.1, 8.6], [10.2, 11.6]] as [number, number][], eaves: 12.6};
function seriesT(tag: string, L: Line, bands: [number, Col][], col: Col): Front {
  const doorsAt = [[0.4, 2.4], [10.6, 14.4], [22.7, 24.7]], stairs = [[0.7, 1.6], [11.0, 11.9], [13.0, 13.9], [23.4, 24.3]];
  const doubles = [[3.3, 5.2], [7.6, 9.5], [15.4, 17.3], [19.8, 21.7]];
  const wins: Win[] = [
    ...doorsAt.map(([a, c]) => at(a + 0.04, c - 0.04, [0.1, 2.4], DOOR(1.95, Math.round((c - a) / 0.95)))),
    ...stairs.flatMap(([a, c]) => span(a, c, T.rows, SASH(1, 3))),
    ...doubles.flatMap(([a, c]) => [at(a, c, T.ground, SASH(3, 3)), at(a, c, T.rows[0], SASH(3, 3)), at(a, c, [6.2, 8.6], SASH(2, 4)), at(a, c, [9.4, 11.6], SASH(2, 4))]),
  ];
  return front(tag, L, bands, wins, (t, F) => {
    for (const [a, c] of doorsAt) slab(t, F.f, (a + c) / 2, 2.5, c - a + 0.3, 0.25, 0.2, C.lintel, 0);
    for (const [a, c] of doubles) { balcony(t, F, a - 0.2, c + 0.2, 6.05); balcony(t, F, a - 0.2, c + 0.2, 9.25); }
    cornice(t, F, T.eaves - 0.45, T.eaves - 0.25, 0.2, 0.4, C.cream, 0, 10.0);
    cornice(t, F, T.eaves - 0.45, T.eaves - 0.25, 0.2, 0.4, C.cream, 14.8, F.len);
    gable(t, F, 10.0, 14.8, T.eaves, 15.9, col, [[11.6, 12.4, 12.85, 0.8], [13.0, 13.8, 12.85, 0.8]], col);
    for (const [a, c] of doubles) flatDormer(t, F, (a + c) / 2, T.eaves, c - a, 1.45, 0.9);
  });
}

// ---- series M: three storeys and a pantile roof, units of two panden about a paired entrance (5 ... 19) ----------------------
const M = {ground: [0.9, 2.9] as [number, number], rows: [[4.0, 5.9], [7.0, 8.9]] as [number, number][], eaves: 9.9};
function seriesM(tag: string, L: Line, bands: [number, Col][], centres: number[]): Front {
  const wins: Win[] = [], halves: [number, number][] = [];
  for (const c of centres) for (const sg of [-1, 1]) {
    const o = (d0: number, d1: number): [number, number] => sg > 0 ? [c + d0, c + d1] : [c - d1, c - d0];
    const keep = ([a, e]: [number, number]) => a > 0.05 && e < L.L - 0.05;
    const dp = o(0.15, 1.85); if (keep(dp)) wins.push(at(dp[0], dp[1], [0.1, 2.5], DOOR(2.05, 2)));
    const st = o(0.6, 1.5); if (keep(st)) wins.push(...span(st[0], st[1], M.rows, SASH(1, 3)));
    const db = o(2.9, 4.6); if (keep(db)) { wins.push(at(db[0], db[1], M.ground, SASH(3, 3)), at(db[0], db[1], M.rows[0], SASH(3, 3)), at(db[0], db[1], [6.4, 8.9], SASH(2, 4))); halves.push(db); }
    const sn = o(5.7, 6.6); if (keep(sn)) wins.push(...span(sn[0], sn[1], [M.ground, ...M.rows], SASH(1, 3)));
  }
  return front(tag, L, bands, wins, (t, F) => {
    for (const c of centres) { const a = Math.max(0, c - 1.95), e = Math.min(F.len, c + 1.95); if (e - a > 0.5) slab(t, F.f, (a + e) / 2, 2.6, e - a, 0.25, 0.2, C.lintel, 0); }
    for (const [a, e] of halves) balcony(t, F, a - 0.2, e + 0.2, 6.25, 1.25, 0.5);
    cornice(t, F, M.eaves - 0.45, M.eaves - 0.25, 0.2, 0.4, C.cream);
    flatDormer(t, F, 11.0, M.eaves, 1.7, 1.5, 0.9);
  });
}

// ---- series G2: twin gables either side of a chimney stack, entrance bays at the ends (0+16, 20+3, 14+6) ---------------------
function seriesG2(tag: string, L0: Line, P0: Line, P1: Line, bands: [number, Col][], col: Col): Front[] {
  // the recessed front between the entrance bays only (its walls, not the bays', set the plane the gables stand on)
  const m0 = 2.35, L = line(along(L0, m0), along(L0, 10.1));
  const g = [[2.5 - m0, 5.4 - m0], [7.1 - m0, 9.9 - m0]] as const;
  const wins: Win[] = g.flatMap(([a, c]) => [at(a + 0.6, c - 0.6, [0.6, 2.4], SASH(3, 3)), at(a + 0.6, c - 0.6, [3.6, 5.4], SASH(3, 3)), at(a + 0.6, c - 0.6, [5.95, 8.4], SASH(2, 4))]);
  const main = front(tag, L, bands, wins, (t, F) => {
    for (const [a, c] of g) {
      balcony(t, F, a + 0.15, c - 0.15, 5.85, 1.1);
      gable(t, F, a, c, 9.2, 12.4, col, [[(a + c) / 2 - 0.5, (a + c) / 2 + 0.5, 9.45, 1.1]], col);
    }
    slab(t, F.f, 6.25 - m0, 0, 1.2, 13.4, 0.95, col, -0.45);
    slab(t, F.f, 6.25 - m0, 13.4, 1.35, 0.15, 1.05, col, -0.5);
  });
  // the doors centred on the bay (14+6's east bay is 2.5 m, the others 2.2)
  const porch = (Lp: Line) => { const k = (Lp.L - 2.2) / 2; return front(tag, Lp, bands, [
    at(k + 0.25, k + 1.95, [0.1, 2.5], DOOR(2.05, 2)),
    ...span(k + 0.7, k + 1.6, [[3.6, 5.0], [6.4, 7.8]], SASH(1, 3)),
  ], (t, F) => {
    slab(t, F.f, F.len / 2, 2.6, F.len, 0.25, 0.2, C.lintel, 0);
    cornice(t, F, 8.45, 8.6, 0.15, 0.35, C.cream);
  }); };
  return [main, porch(P0), porch(P1)];
}

// ---- series L: two storeys under pantiles with wall dormers (12, 7, 8 and 18, 13, 15) ----------------------------------------
const Lr = {ground: [0.9, 2.6] as [number, number], up: [3.8, 5.6] as [number, number], small: [4.6, 5.6] as [number, number], eaves: 6.6};
function seriesL(tag: string, L: Line, bands: [number, Col][], col: Col, gables: [number, number][], large: [number, number][]): Front {
  const doors: [number, number, number][] = [[3.2, 4.85, 2], [5.3, 6.0, 1], [14.3, 16.1, 2], [16.5, 17.3, 1], [26.5, 27.3, 1], [27.6, 29.3, 2]];
  const small: [number, number][] = [[3.3, 4.7], [5.4, 6.7], [14.6, 15.9], [16.7, 18.0], [25.8, 27.1], [27.8, 29.2]];
  const singles: [number, number][] = [[1.0, 1.8], [30.6, 31.4]];
  const wins: Win[] = [
    ...doors.map(([a, c, n]) => at(a, c, [0.1, 2.4], DOOR(2.0, n))),
    ...small.map(([a, c]) => at(a, c, Lr.small, SASH(2, 2))),
    ...singles.flatMap(([a, c]) => span(a, c, [Lr.ground, Lr.up], SASH(1, 3))),
    at(6.3, 6.9, Lr.ground, SASH(1, 3)), at(25.6, 26.2, Lr.ground, SASH(1, 3)),
    ...large.flatMap(([a, c]) => span(a, c, [Lr.ground, Lr.up], SASH(3, 3))),
  ];
  return front(tag, L, bands, wins, (t, F) => {
    for (const [a, c] of [[3.0, 6.2], [14.1, 17.5], [26.3, 29.5]]) slab(t, F.f, (a + c) / 2, 2.55, c - a, 0.22, 0.2, C.lintel, 0);
    cornice(t, F, Lr.eaves - 0.43, Lr.eaves - 0.25, 0.2, 0.4, C.cream);
    for (const [a, c] of gables) { const m = large.find(([p, q]) => p < c && q > a) ?? [a + 0.8, c - 0.8]; wallDormer(t, F, a, c, Lr.eaves, 8.9, 10.4, col, [m[0], m[1], 7.1, 1.5]); }
    for (const s of [2.0, F.len - 2.0]) flatDormer(t, F, s, Lr.eaves, 3.0, 1.8, 1.2, false);
  });
}

export function buildZeeburgerdijk59109(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const LA = line([-111.57, 4.64], [-86.52, 4.36]), LB = line([-86.52, 3.50], [-27.0, 2.85]), LC = line([-26.93, 3.75], [-1.78, 3.48]);
  const LD = line([-1.92, 2.56], [10.58, 2.44]), LE = line([11.21, 3.52], [43.72, 3.18]), LF = line([44.41, 2.1], [56.91, 1.97]);
  const LG = line([57.62, 3.03], [90.10, 2.69]), LH = line([90.83, 1.67], [103.51, 1.55]);
  // BAG's fronts jog a hand's breadth at some pand joins (24, 25, 2: 10-12 cm); every corner within 20 cm of its series line
  // goes onto it, so each series is one flat front as built (the entrance bays of G2 stand 35-40 cm proud and keep their jog)
  const lineOf = (i: number): Line => [9, 24, 22].includes(i) ? LA : [21, 25, 2].includes(i) ? LC : [0, 16].includes(i) ? LD : [12, 7, 8].includes(i) ? LE
    : [20, 3].includes(i) ? LF : [18, 13, 15].includes(i) ? LG : [14, 6].includes(i) ? LH : LB;
  // BAG gives 15 an 18 x 35 cm notch in front of 14's west entrance bay (an old lot line); the bay's front is 14's whole
  const native = raw0.nativeRings.map((r, i) => i === 14 ? [[90.797, 2.03], [93.181, 2.001], [93.178, 1.651], [97.169, 1.612], [97.083, -6.475], [90.744, -6.408], [90.761, -4.788], [90.83, 1.674]]
    : i === 15 ? [[90.761, -4.788], [80.143, -4.676], [80.232, 2.794], [90.1, 2.691], [90.797, 2.03], [90.83, 1.674]] : r);
  const rings = native.map((r, i) => r.map(p => {
    const L = lineOf(i), d = (p[0] - L.A[0]) * L.N[0] + (p[1] - L.A[1]) * L.N[1];
    return Math.abs(d) < 0.2 ? [p[0] - d * L.N[0], p[1] - d * L.N[1]] : p;
  }).filter((p, k, r) => {
    // and a corner left in the middle of a straight run (BAG's old lot lines, 5 at -84.4) goes, so the front is one wall
    const a = r[(k + r.length - 1) % r.length], c = r[(k + 1) % r.length];
    return Math.abs((p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0])) > 1e-4 * Math.hypot(p[0] - a[0], p[1] - a[1]) * Math.hypot(c[0] - p[0], c[1] - p[1]);
  }));
  // BAG panden west to east: 9 24 22 | 5 1 23 11 4 10 17 19 | 21 25 2 | 0 16 | 12 7 8 | 20 3 | 18 13 15 | 14 6
  const pandCol: Col[] = [];
  const colOf: Record<number, Col> = {9: C.b4, 24: C.b2, 22: C.b3, 5: C.b6, 1: C.b1, 23: C.b5, 11: C.b3, 4: C.b1, 10: C.b1, 17: C.b2, 19: C.b3,
    21: C.b6, 25: C.b3, 2: C.b2, 0: C.b4, 16: C.b4, 12: C.b6, 7: C.b4, 8: C.b2, 20: C.b5, 3: C.b5, 18: C.b1, 13: C.b1, 15: C.b5, 14: C.b5, 6: C.b5};
  rings.forEach((_, i) => { pandCol[i] = colOf[i] ?? C.b1; });
  const base = (c: Col): [number, Col][] => [[99, c]];
  const fronts: Front[] = [
    seriesT('w01-180', LA, base(C.b2), C.b2),
    seriesM('w01-180', LB, base(C.b1), [0, 14.85, 29.7, 44.55, 59.4]),
    seriesT('w01-180', LC, base(C.b3), C.b3),
    ...seriesG2('w01-180', LD, line([-1.79, 2.94], [0.46, 2.92]), line([8.12, 2.84], [10.34, 2.84]), base(C.b4), C.b4),
    seriesL('w01-180', LE, base(C.b6), C.b6, [[7.4, 10.6], [10.6, 14.3], [21.8, 25.0]], [[8.3, 10.0], [11.4, 13.2], [19.5, 21.1], [22.6, 24.3]]),
    ...seriesG2('w01-180', LF, line([44.56, 2.51], [46.75, 2.49]), line([54.57, 2.4], [56.76, 2.38]), base(C.b5), C.b5),
    seriesL('w01-180', LG, base(C.b1), C.b1, [[10.6, 14.3], [18.3, 21.3]], [[8.3, 10.0], [11.4, 13.2], [19.3, 21.1], [22.5, 24.3]]),
    ...seriesG2('w01-180', LH, line([90.8, 2.03], [93.18, 2.0]), line([101.0, 1.93], [103.51, 1.89]), base(C.b5), C.b5),
  ];
  const lines: Line[] = [LA, LB, LC, LD, LE, LF, LG, LH];
  const exposed = onFront(lines);
  for (const F of fronts) for (const seg of F.segs) seg.wins = seg.wins.map(w => ({...w, across: true}));
  // houseShells for every pand, one roof line per series (3DBAG's eaves wander by half a metre along the row and its hips rose
  // over the recessed axes' twin gables)
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const st = (L: Line) => ({a: L.A, n: L.N});
  const sT = (L: Line) => ({street: st(L), depth: 9, eaves: T.eaves, ridge: 16.9, rear: T.eaves});
  const sM = {street: st(LB), depth: 9, eaves: M.eaves, ridge: 13.8, rear: M.eaves};
  // the recessed axes: the roof's eaves on the entrance bays' fronts (houseShells takes the frontmost run), 8.9 there, so it
  // crosses the recessed front at the gables' feet (9.2) and the gables stand on it without overlap
  const sG = (L: Line) => ({street: st(L), depth: 9, eaves: 8.9, ridge: 12.3, rear: 8.9});
  const sL = (L: Line) => ({street: st(L), depth: 8, eaves: Lr.eaves, ridge: 10.6, rear: Lr.eaves});
  const shells = houseShells(feet, raw0.surfacePand, rings, st(LB), {
    9: sT(LA), 24: sT(LA), 22: sT(LA), 21: sT(LC), 25: sT(LC), 2: sT(LC),
    5: sM, 1: sM, 23: sM, 11: sM, 4: sM, 10: sM, 17: sM, 19: sM,
    0: sG(LD), 16: sG(LD), 20: sG(LF), 3: sG(LF), 14: sG(LH), 6: sG(LH),
    12: sL(LE), 7: sL(LE), 8: sL(LE), 18: sL(LG), 13: sL(LG), 15: sL(LG),
  });
  const partyWall = isParty(shells.party);
  const src: Src = {...raw0, surfacePand: shells.pands, surfaces: shells.surfaces};
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall: C.b1,
    roof: C.roof,
    ledge: C.cream,
    setbackAbove: 99,
    setbackColour: C.b1,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => pandCol[nearestRing(rings, w.cx, w.cz)],
    shellWallFor: gableEndsOn(lines, C.roof),
    plain: w => partyWall(w) || !exposed(w) || w.len < 1.0,
  });
}
