import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {buildHandBlock, type Front, type Win} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {Front as Wall, type Hole, type P2} from './masonry-front-kit';
import {along, cornice, front as rowFront, gableEndsOn, line, nearestRing, onFront, type Line} from './canal-monument-row-kit';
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
 * labels less the pavement. Four series, drawn from one layout each (windows, balconies, gables, dormers and solar panels redrawn 2026-12-23 from
 * recording_2025-06-16_08-26-12_00768, _00775, _00778, _00784, _00805, _01103, _01113, recording_2025-09-26_07-29-39_00082,
 * recording_2025-09-26_08-46-58_00224, recording_2024-09-16_07-18-19_02182):
 *  - T (west 9, 24, 22 and middle 21, 25, 2): four storeys and an attic, balconied double bays, a pointed gable over the
 *    middle stair group, dormers;
 *  - M (5 ... 19): three storeys and a pantile roof, units of two panden mirrored about a paired entrance;
 *  - G2 (0+16, 20+3, 14+6; the recessed axes of Lombok-, Padang- and Djambistraat): twin brick gables either side of a
 *    chimney stack proud of the front, balconies, entrance bays at each end;
 *  - L (12, 7, 8 and 18, 13, 15): two storeys under pantiles, wall dormers with boarded pointed gables.
 * Roofs: houseShells saddles along the street, one eaves and ridge per series (3DBAG's eaves wander along the row and its
 * hips rose over the recessed axes' twin gables). Brick per pand from each crop's median (pand-to-pand differences kept, lifted from the shade).
 * Not drawn: the 1916 tile tableau between 97 and 99 (not found in the 2025 crops, behind a tree), the pantile canopies over
 * the entrances beside 5 and 19, rainwater pipes, the house numbers.
 */
const C = {
  b1: 'brick', b2: 'bronze', b3: 'greyBrick', b4: 'copper', b5: 'pink', b6: 'ochre',
  door: 'red', frame: 'frame', cream: 'gold', dormer: 'gold', lintel: 'stone', roof: 'slate', dark: 'dark', plinth: 'concrete', board: 'green', solar: 'blue',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRings: number[][][]; surfacePand: number[]};
type Opts = NonNullable<Win['o']>;
/** what the thin bars of a window look like: `lights` side by side, a band of small panes above a transom at share `band` of the height */
interface Panes {lights: number; band?: number; balcony?: boolean}
const PANES = new WeakMap<object, Panes>(), DOORS = new WeakMap<object, number>();
/** an opening the row's wall is only cut for: its window or doors are drawn whole in `front`, so one that crosses a pand line gets no second frame there */
const cut = (depth: number): Opts => ({depth, edge: 0, bar: 0, cols: 1, rows: 1, back: null});
/** `leaves` red doors in one cream frame under a strip of lights */
const DOOR = (_transom?: number, leaves = 1): Opts => { const o = cut(0.22); DOORS.set(o, leaves); return o; };
/** the row's cream windows: thick frames; a pair has two lights under transoms of small panes, a single one light, a stair window 2 x 3 panes */
const cream = (p: Panes): Opts => { const o = cut(0.16); PANES.set(o, p); return o; };
const DBL = () => cream({lights: 2, band: 0.66}), ONE = () => cream({lights: 1, band: 0.66}), STAIR = () => cream({lights: 1}), BALCONY = () => cream({lights: 2, band: 0.66, balcony: true});
/** thin bars of a window whose glass lies at `z`: small panes above the transom, or 2 x 3 panes over the whole light */
function thinBars(f: Wall, t0: number, t1: number, y0: number, y1: number, p: Panes, z: number) {
  const e = 0.12, w = (t1 - t0 - e) / p.lights, lo = p.band ? y0 + (y1 - y0) * p.band + 0.06 : y0 + e, hi = y1 - e, n = p.band ? 3 : 2, m = p.band ? 2 : 3;
  for (let k = 0; k < p.lights; k++) {
    const a = t0 + e + k * w, c = a + w - e;
    for (let i = 1; i < n; i++) { const t = a + (c - a) * i / n; f.patch(t - 0.02, t + 0.02, lo, hi, z + 0.05, C.frame); }
    for (let i = 1; i < m; i++) { const y = lo + (hi - lo) * i / m; f.patch(a, c, y - 0.02, y + 0.02, z + 0.055, C.frame); }
  }
}
const wallOf = (b: BuildingTools, F: FR) => new Wall(b, F.f.origin as P2, [F.f.origin[0] + F.f.tangent[0] * F.len, F.f.origin[1] + F.f.tangent[1] * F.len]);
/** a window cut into a hand-built wall */
function sash(f: Wall, h: Hole, p: Panes, o = 0, depth = 0.14) {
  f.glaze(h, {frame: C.frame, glass: 'glass', depth, lights: p.lights, bar: 0.11, transoms: p.band ? [h.y0 + (h.y1 - h.y0) * p.band] : []}, o);
  thinBars(f, h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1, p, o - depth);
}
/** an opening from its two edges along the front */
const at = (s0: number, s1: number, y: [number, number], o: Win['o']): Win => ({s: (s0 + s1) / 2, w: s1 - s0, y, o});
/** red panelled doors with small dark lights, cream posts between them and a strip of small panes over each */
function doors(f: Wall, t0: number, t1: number, y0: number, y1: number, n: number) {
  const z = -0.22, w = (t1 - t0) / n, tr = y1 - 0.5;
  f.patch(t0, t1, y0, y1, z, 'glass');
  f.face([[t0, y0], [t1, y0], [t1, y1], [t0, y1]], [[[t0 + 0.12, y0 + 0.02], [t1 - 0.12, y0 + 0.02], [t1 - 0.12, y1 - 0.1], [t0 + 0.12, y1 - 0.1]]], z + 0.12, C.frame);
  for (let i = 0; i < n; i++) {
    const a = t0 + i * w + (i ? 0.06 : 0.12), c = t0 + (i + 1) * w - (i < n - 1 ? 0.06 : 0.12), m = (a + c) / 2, hw = Math.min(0.24, (c - a) / 2 - 0.08);
    if (i) f.box(a - 0.12, a, y0, y1 - 0.1, z, z + 0.12, C.frame);
    f.box(a, c, tr, tr + 0.1, z, z + 0.12, C.frame);
    for (const k of [1, 2]) { const t = a + (c - a) * k / 3; f.patch(t - 0.02, t + 0.02, tr + 0.1, y1 - 0.1, z + 0.05, C.frame); }
    const light: P2[] = [[m - hw, 1.25], [m + hw, 1.25], [m + hw, tr - 0.12], [m - hw, tr - 0.12]];
    f.face([[a, y0], [c, y0], [c, tr], [a, tr]], [light], z + 0.07, C.door); f.rim(light, z, z + 0.07, C.door, true);
    f.patch(m - 0.015, m + 0.015, 1.25, tr - 0.12, z + 0.05, C.door); f.patch(m - hw, m + hw, 1.48, 1.51, z + 0.055, C.door);
    f.box(m - hw, m + hw, 0.35, 1.05, z + 0.07, z + 0.115, C.door);
  }
  f.box(t0, t1, 0, y0 + 0.02, 0, 0.12, C.plinth);
}
/** a front of the row: its wall cut for every opening, the windows and doors drawn in them, cream sills under the windows */
const front = (tag: string, L: Line, bands: [number, Col][], wins: Win[], extra: (b: BuildingTools, F: FR) => void): Front => rowFront(tag, L, bands, wins, (t, F) => {
  const f = wallOf(t, F);
  for (const w of wins) {
    const p = w.o && PANES.get(w.o), n = w.o && DOORS.get(w.o), t0 = w.s - w.w / 2, t1 = w.s + w.w / 2;
    if (n) doors(f, t0, t1, w.y[0], w.y[1], n);
    if (p) { sash(f, {t: w.s, w: w.w, y0: w.y[0], y1: w.y[1]}, p, 0, 0.16); if (!p.balcony) f.box(t0 - 0.05, t1 + 0.05, w.y[0] - 0.09, w.y[0], 0, 0.08, C.lintel); }
  }
  extra(t, F);
});

/** a cream balcony: floor on two stepped brick consoles, a railing of upright boards between two rails */
function balcony(b: BuildingTools, F: FR, s0: number, s1: number, y: number, h = 1.1, depth = 0.95) {
  const f = wallOf(b, F), top = y + h, side = s1 - 0.03;
  slab(b, F.f, (s0 + s1) / 2, y, s1 - s0, 0.2, depth, C.cream, 0);
  slab(b, F.f, (s0 + s1) / 2, top - 0.09, s1 - s0, 0.09, 0.09, C.cream, depth - 0.09);
  for (const e of [s0 + 0.045, s1 - 0.045]) { slab(b, F.f, e, top - 0.09, 0.09, 0.09, depth, C.cream, 0); slab(b, F.f, e, y + 0.2, 0.09, h - 0.29, 0.09, C.cream, depth - 0.09); }
  const n = Math.round((s1 - s0) / 0.21), p = (s1 - s0 - 0.18) / n, o = depth - 0.04;
  for (let i = 0; i < n; i++) { const t = s0 + 0.09 + (i + 0.5) * p; f.patch(t - 0.065, t + 0.065, y + 0.19, top - 0.08, o, C.cream); f.quad([t + 0.065, y + 0.19, o - 0.01], [t - 0.065, y + 0.19, o - 0.01], [t - 0.065, top - 0.08, o - 0.01], [t + 0.065, top - 0.08, o - 0.01], C.cream); }
  for (const t of [s0 + 0.03, side]) for (let i = 0; i < 4; i++) { const a = 0.06 + i * 0.22; for (const d of [0, 0.13]) f.quad([t, y + 0.19, a + d], [t, y + 0.19, a + 0.13 - d], [t, top - 0.08, a + 0.13 - d], [t, top - 0.08, a + d], C.cream); }
  for (const e of [s0 + 0.22, s1 - 0.22]) for (const [k, dy, d] of [[0.26, 0.2, 0.6], [0.22, 0.42, 0.42], [0.18, 0.66, 0.24]]) slab(b, F.f, e, y - dy, k, 0.24, d, C.b3, 0);
}
/** a brick front standing on the wall below: `ring` counter-clockwise from its lower left, its lights cut in, brick sides `back` m deep and
 * pantiles on the slopes behind a brick coping */
function gable(b: BuildingTools, F: FR, ring: P2[], col: Col, lights: Hole[], back: number, coping: Col, panes: Panes = {lights: 1}) {
  const f = wallOf(b, F), y0 = ring[0][1], up = (p: P2, q: P2) => Math.abs(p[0] - q[0]) < 1e-6;
  f.wall(ring, lights, col, 0, 0.14); for (const h of lights) { sash(f, h, panes); f.box(h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, h.y0 - 0.08, h.y0, 0, 0.07, C.lintel); }
  f.rim(ring, -back, 0, col, false, (p, q) => !up(p, q));
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; if (up(p, q) || (p[1] <= y0 + 1e-6 && q[1] <= y0 + 1e-6)) return;
    f.quad([p[0], p[1], 0], [p[0], p[1], -back], [q[0], q[1], -back], [q[0], q[1], 0], C.roof);
    f.prism([[q[0], q[1] - 0.12], [p[0], p[1] - 0.12], [p[0], p[1] + 0.1], [q[0], q[1] + 0.1]], -0.3, 0.06, coping); });
}
/** the hoist beam in a gable or over a cornice */
const hoist = (b: BuildingTools, F: FR, s: number, y: number, o0 = -0.1) => { slab(b, F.f, s, y, 0.16, 0.2, 0.75 - o0, C.cream, o0); slab(b, F.f, s, y + 0.2, 0.26, 0.05, 0.85 - o0, C.roof, o0); };
/** a wall dormer on a pantile roof: the brick wall runs up to `y1`, a boarded pointed top to `apex` with cream barges, the roof behind */
function wallDormer(b: BuildingTools, F: FR, s0: number, s1: number, y0: number, y1: number, apex: number, col: Col, light: [number, number, number, number]) {
  const f = wallOf(b, F), c = (s0 + s1) / 2, [a, e, y, h] = light, hole: Hole = {t: (a + e) / 2, w: e - a, y0: y, y1: y + h};
  poly(b, F.f, 0, 0, [[s1 + 0.2, y1 - 0.1], [s0 - 0.2, y1 - 0.1], [c, apex + 0.12]], 3.2, C.roof, -3.35);
  f.wall([[s0, y0], [s1, y0], [s1, y1], [s0, y1]], [hole], col, 0, 0.14); sash(f, hole, {lights: 2, band: 0.66});
  f.box(hole.t - hole.w / 2 - 0.05, hole.t + hole.w / 2 + 0.05, y - 0.08, y, 0, 0.07, C.lintel);
  f.rim([[s0, y0], [s1, y0], [s1, y1], [s0, y1]], -2.6, 0, col, false, (p, q) => Math.abs(p[1] - q[1]) < 1e-6);
  f.prism([[s0, y1], [s1, y1], [c, apex]], -0.3, 0.05, C.board);
  for (let k = 1; k < 9; k++) { const t = s0 + (s1 - s0) * k / 9, top = apex - Math.abs(t - c) * (apex - y1) / (c - s0) - 0.1; if (top > y1 + 0.1) f.patch(t - 0.025, t + 0.025, y1, top, 0.08, C.door); }
  f.box(s0 - 0.15, s1 + 0.15, y1 - 0.16, y1 + 0.02, 0, 0.14, C.cream);
  for (const [p, q] of [[[c, apex], [s0 - 0.25, y1 - 0.08]], [[s1 + 0.25, y1 - 0.08], [c, apex]]] as [P2, P2][]) f.prism([[q[0], q[1] - 0.1], [p[0], p[1] - 0.1], [p[0], p[1] + 0.16], [q[0], q[1] + 0.16]], -0.25, 0.3, C.cream);
}

/** a cream dormer `back` m deep standing on the eaves under a flat lid, its front a row of `lights` */
function flatDormer(b: BuildingTools, F: FR, s: number, y0: number, w: number, h: number, back: number, lights = 2, o = 0) {
  const f = wallOf(b, F), s0 = s - w / 2, s1 = s + w / 2, hole: Hole = {t: s, w: w - 0.44, y0: y0 + 0.44, y1: y0 + h - 0.1};
  const ring: P2[] = [[s0, y0], [s1, y0], [s1, y0 + h], [s0, y0 + h]];
  f.wall(ring, [hole], C.dormer, o, 0.1); sash(f, hole, {lights}, o, 0.1);
  f.rim(ring, -back, o, C.dormer, false, (p, q) => Math.abs(p[1] - q[1]) < 1e-6);
  slab(b, F.f, s, y0 + h, w + 0.4, 0.16, back + o + 0.35, C.cream, -back);
}
/** solar panels in `cols` x `rows` on the street slope from s0, the lowest edge `up` m above the eaves (heights along the slope) */
function solar(b: BuildingTools, F: FR, s0: number, cols: number, rows: number, eaves: number, slope: number, up = 0.9) {
  const f = wallOf(b, F), k = Math.hypot(1, slope), W = 1.02, H = 1.55;
  const at3 = (t: number, d: number, n: number): [number, number, number] => [t, eaves + (d * slope + n) / k, (-d + n * slope) / k];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const a = s0 + i * (W + 0.03), c = a + W, d0 = up + j * (H + 0.03), d1 = d0 + H, n = 0.13;
    f.quad(at3(a, d0, n), at3(c, d0, n), at3(c, d1, n), at3(a, d1, n), C.solar);
    for (const [p, q] of [[[a, d0], [c, d0]], [[c, d0], [c, d1]], [[c, d1], [a, d1]], [[a, d1], [a, d0]]]) f.quad(at3(p[0], p[1], -0.03), at3(q[0], q[1], -0.03), at3(q[0], q[1], n), at3(p[0], p[1], n), C.solar);
  }
}
/** a chimney breast: proud of the front from y0, brick corbels at its foot, up through the eaves to `top` */
function breast(b: BuildingTools, F: FR, s: number, w: number, y0: number, top: number, out: number, back: number, col: Col) {
  slab(b, F.f, s, y0, w, top - y0, out + back, col, -back);
  slab(b, F.f, s, top, w + 0.14, 0.14, out + back + 0.14, C.b3, -back - 0.07);
  for (const [dx, h] of [[-w / 2 + 0.12, 0.35], [0, 0.6], [w / 2 - 0.12, 0.35]]) slab(b, F.f, s + dx, y0 - h, 0.2, h, out * 0.7, col, 0);
}

// ---- series T: four storeys and an attic, 25.1 m (west 9, 24, 22; middle 21, 25, 2) -----------------------------------------
const T = {ground: [0.8, 2.6] as [number, number], rows: [[3.7, 5.6], [7.1, 8.6], [10.2, 11.6]] as [number, number][], eaves: 12.6};
function seriesT(tag: string, L: Line, bands: [number, Col][], col: Col): Front {
  const doorsAt = [[0.4, 2.4], [10.6, 14.4], [22.7, 24.7]], stairs = [[0.7, 1.6], [11.0, 11.9], [13.0, 13.9], [23.4, 24.3]];
  const doubles = [[3.3, 5.2], [7.6, 9.5], [15.4, 17.3], [19.8, 21.7]];
  const wins: Win[] = [
    ...doorsAt.map(([a, c]) => at(a + 0.04, c - 0.04, [0.1, 2.4], DOOR(1.95, Math.round((c - a) / 0.95)))),
    ...stairs.flatMap(([a, c]) => T.rows.map(y => at(a - 0.05, c + 0.05, y, STAIR()))),
    ...doubles.flatMap(([a, c]) => ([[...T.ground], [...T.rows[0]], [6.27, 8.6], [9.47, 11.6]] as [number, number][]).map((y, i) => at(a - 0.1, c + 0.1, y, i > 1 ? BALCONY() : DBL()))),
  ];
  return front(tag, L, bands, wins, (t, F) => {
    for (const [a, c] of doorsAt) slab(t, F.f, (a + c) / 2, 2.5, c - a + 0.3, 0.25, 0.2, C.lintel, 0);
    for (const [a, c] of doubles) { balcony(t, F, a - 0.2, c + 0.2, 6.05); balcony(t, F, a - 0.2, c + 0.2, 9.25); }
    // cornices over the balconies only, broken by the chimney breasts; brick stands up between them
    for (const [a, c] of [[0, 5.65], [7.15, 9.95], [15.05, 17.8], [19.3, F.len]]) cornice(t, F, T.eaves - 0.45, T.eaves - 0.25, 0.2, 0.45, C.cream, a, c);
    gable(t, F, [[10, T.eaves], [15, T.eaves], [15, 13.55], [12.5, 15.2], [10, 13.55]], col, [{t: 11.95, w: 0.95, y0: 13.05, y1: 13.75}, {t: 13.05, w: 0.95, y0: 13.05, y1: 13.75}], 2.7, C.b3, {lights: 2});
    for (const s of [6.4, 18.55]) breast(t, F, s, 1.3, 4.4, T.eaves + 0.95, 0.2, 1.2, col);
    for (const [a, c] of doubles) { flatDormer(t, F, (a + c) / 2, T.eaves, 2.3, 1.75, 2, 2); hoist(t, F, (a + c) / 2, T.eaves - 0.2, 0); }
    solar(t, F, 0.35, 2, 2, T.eaves, 1); solar(t, F, 22.6, 2, 2, T.eaves, 1);
  });
}

// ---- series M: three storeys and a pantile roof, units of two panden about a paired entrance (5 ... 19) ----------------------
const M = {ground: [0.9, 2.9] as [number, number], rows: [[4.0, 5.9], [7.0, 8.9]] as [number, number][], eaves: 9.9};
function seriesM(tag: string, L: Line, bands: [number, Col][], centres: number[], colAt: (s: number) => Col): Front {
  const wins: Win[] = [], halves: [number, number][] = [];
  for (const c of centres) for (const sg of [-1, 1]) {
    const o = (d0: number, d1: number): [number, number] => sg > 0 ? [c + d0, c + d1] : [c - d1, c - d0];
    const keep = ([a, e]: [number, number]) => a > 0.05 && e < L.L - 0.05;
    const dp = o(0.15, 1.85); if (keep(dp)) wins.push(at(dp[0], dp[1], [0.1, 2.5], DOOR(2.05, 2)));
    const st = o(0.6, 1.5); if (keep(st)) wins.push(...M.rows.map(y => at(st[0] - 0.05, st[1] + 0.05, y, STAIR())));
    const db = o(2.9, 4.6); if (keep(db)) { wins.push(...([M.ground, M.rows[0], [6.47, 8.9]] as [number, number][]).map((y, i) => at(db[0] - 0.05, db[1] + 0.05, y, i > 1 ? BALCONY() : DBL()))); halves.push(db); }
    const sn = o(5.7, 6.6); if (keep(sn)) wins.push(...[M.ground, ...M.rows].map(y => at(sn[0], sn[1], y, ONE())));
  }
  return front(tag, L, bands, wins, (t, F) => {
    for (const c of centres) { const a = Math.max(0, c - 1.95), e = Math.min(F.len, c + 1.95); if (e - a > 0.5) slab(t, F.f, (a + e) / 2, 2.6, e - a, 0.25, 0.2, C.lintel, 0); }
    for (const [a, e] of halves) balcony(t, F, a - 0.25, e + 0.25, 6.25, 1.15, 0.9);
    // over the balconies stand by turns a small brick gable with a hoist beam and a cream dormer between solar panels
    const tops = halves.map(([a, e]) => (a + e) / 2).sort((p, q) => p - q), brick = tops.filter((_, i) => i % 7 === 0 || i === 2 || i === 5), dormers = tops.filter(s => !brick.includes(s));
    let from = 0; for (const s of [...brick, F.len + 1.6]) { cornice(t, F, M.eaves - 0.45, M.eaves - 0.25, 0.2, 0.45, C.cream, from, Math.min(F.len, s - 1.5)); from = s + 1.5; }
    for (const s of brick) { gable(t, F, [[s - 1.45, M.eaves], [s + 1.45, M.eaves], [s + 1.45, 10.75], [s, 12.1], [s - 1.45, 10.75]], colAt(s), [{t: s, w: 1, y0: 10.2, y1: 11.2}], 2.6, C.b3); hoist(t, F, s, 11.5); }
    for (const s of dormers) { flatDormer(t, F, s, M.eaves, 2.1, 1.75, 2.1, 2); hoist(t, F, s, M.eaves - 0.2, 0); solar(t, F, s - 4.6, 3, 2, M.eaves, 0.963); solar(t, F, s + 1.45, 3, 2, M.eaves, 0.963); }
  });
}

// ---- series G2: twin gables either side of a chimney stack, entrance bays at the ends (0+16, 20+3, 14+6) ---------------------
function seriesG2(tag: string, L0: Line, P0: Line, P1: Line, bands: [number, Col][], col: Col): Front[] {
  // the recessed front between the entrance bays only (its walls, not the bays', set the plane the gables stand on)
  const m0 = 2.35, L = line(along(L0, m0), along(L0, 10.1));
  const g = [[2.5 - m0, 5.4 - m0], [7.1 - m0, 9.9 - m0]] as const;
  const wins: Win[] = g.flatMap(([a, c]) => ([[0.6, 2.5], [3.5, 5.4], [6.07, 8.5]] as [number, number][]).map((y, i) => at(a + 0.42, c - 0.42, y, i > 1 ? BALCONY() : DBL())));
  const main = front(tag, L, bands, wins, (t, F) => {
    for (const [a, c] of g) { balcony(t, F, a + 0.1, c - 0.1, 5.85, 1.1); hoist(t, F, (a + c) / 2, 11.75); }
    // one brick front for both gables: low shoulders, gentle slopes, meeting at the chimney
    const [m1, m2] = g.map(([a, c]) => (a + c) / 2), e = F.len, k = 6.25 - m0;
    gable(t, F, [[0, 9.2], [e, 9.2], [e, 11.2], [m2, 12.6], [k, 11.35], [m1, 12.6], [0, 11.2]], col, [m1, m2].map(s => ({t: s, w: 1.15, y0: 9.55, y1: 10.85})), 4.3, C.b3);
    breast(t, F, k, 1.2, 3.4, 13.7, 0.35, 1, col);
  });
  // the doors centred on the bay (14+6's east bay is 2.5 m, the others 2.2)
  const porch = (Lp: Line) => { const k = (Lp.L - 2.2) / 2; return front(tag, Lp, bands, [
    at(k + 0.25, k + 1.95, [0.1, 2.5], DOOR(2.05, 2)),
    ...([[3.5, 5.0], [6.3, 7.8]] as [number, number][]).map(y => at(k + 0.6, k + 1.65, y, STAIR())),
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
    ...small.map(([a, c]) => at(a, c, Lr.small, cream({lights: 2}))),
    ...singles.flatMap(([a, c]) => [Lr.ground, Lr.up].map(y => at(a, c, y, ONE()))),
    at(6.3, 7.0, Lr.ground, ONE()), at(25.5, 26.2, Lr.ground, ONE()),
    ...large.flatMap(([a, c]) => [Lr.ground, Lr.up].map(y => at(a - 0.05, c + 0.05, y, DBL()))),
  ];
  return front(tag, L, bands, wins, (t, F) => {
    for (const [a, c] of [[3.0, 6.2], [14.1, 17.5], [26.3, 29.5]]) slab(t, F.f, (a + c) / 2, 2.55, c - a, 0.22, 0.2, C.lintel, 0);
    let from = 0; for (const [a, c] of [...gables, [F.len, F.len]]) { if (a - from > 0.3) cornice(t, F, Lr.eaves - 0.43, Lr.eaves - 0.25, 0.2, 0.45, C.cream, from, a); from = c; }
    for (const [a, c] of gables) { const m = large.find(([p, q]) => p < c && q > a) ?? [a + 0.8, c - 0.8]; wallDormer(t, F, a, c, Lr.eaves, 8.9, 10.4, col, [m[0] - 0.05, m[1] + 0.05, 6.95, 1.7]); }
    for (const s of [2.0, F.len - 2.0]) flatDormer(t, F, s, Lr.eaves, 3.2, 1.75, 2, 4);
    // solar panels on the free stretches of the slope
    for (const [a, c] of [[3.9, gables[0][0]], ...gables.map(([, c], i) => [c, gables[i + 1]?.[0] ?? F.len - 3.9])]) { const n = Math.floor((c - a - 0.5) / 1.05); if (n > 1) solar(t, F, (a + c - n * 1.05) / 2, Math.min(n, 5), 2, Lr.eaves, 1.067, 1); }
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
    seriesM('w01-180', LB, base(C.b1), [0, 14.85, 29.7, 44.55, 59.4], s => { const q = along(LB, s, -0.3); return pandCol[nearestRing(rings, q[0], q[1])]; }),
    seriesT('w01-180', LC, base(C.b3), C.b3),
    ...seriesG2('w01-180', LD, line([-1.79, 2.94], [0.46, 2.92]), line([8.12, 2.84], [10.34, 2.84]), base(C.b4), C.b4),
    seriesL('w01-180', LE, base(C.b6), C.b6, [[7.4, 10.6], [10.6, 14.3], [21.8, 25.0]], [[8.3, 10.0], [11.4, 13.2], [19.5, 21.1], [22.6, 24.3]]),
    ...seriesG2('w01-180', LF, line([44.56, 2.51], [46.75, 2.49]), line([54.57, 2.4], [56.76, 2.38]), base(C.b5), C.b5),
    seriesL('w01-180', LG, base(C.b1), C.b1, [[10.6, 14.3], [18.3, 21.3]], [[8.3, 10.0], [11.4, 13.2], [19.3, 21.1], [22.7, 24.4]]),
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
