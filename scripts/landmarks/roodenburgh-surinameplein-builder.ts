import type {BuildingTools} from './cultural-builders';
import {ledgeStrip, poly, slab, type Frame} from './nearbar-kit';
import {addPolys, band, flushFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, retailBay, stripDormer, type Front, type P2, type Win} from './hand-block-kit';
import {cantedBayOn} from './canted-bay-kit';
import type {Shell} from './harmoniehof-builder';
import {roofAt} from './harmoniehof-flats-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {dropDoubledWalls} from './leliman-tugela-builder';
import pleinSource from './roodenburgh-surinameplein-footprints.json';
import straatSource from './roodenburgh-surinamestraat-footprints.json';

/**
 * J.R. Roodenburgh's 1927 housing on the west side of the Surinameplein (De Baarsjes, Surinamebuurt; ordekaart object 15202,
 * orde 1; 19 BAG panden). The curved row is one model on the whole object's frame (block-complex-prepare --complex
 * --surface-pand --party=shell --foot-to-ground):
 *  - roodenburgh-surinameplein: Hoofdweg 2-8 (even) and Surinameplein 8-24 (even), 14 panden (BAG 1927).
 * The object's five southern panden (Surinameplein 2, Surinamestraat 2-40, Baarsjesweg 310-314; BAG 1930 and 1956) are the
 * separate model roodenburgh-surinamestraat.
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/roodenburgh-surinameplein-brief.md
 * (w01-269 2025_09_25_07_44_15_00512 the Hoofdweg front, w02-234 _00502 Surinameplein 24-18, w03-256
 * 2025_10_01_10_09_51_00595 Surinameplein 16-10, w14-269 2025_09_25_07_44_15_00458 the corner tower, w15-179 / w16-359 its
 * sides; the 2024 alternates leaf-off) and the object-wide crops w26-253 / w27-278 (_00591, Surinameplein 10-8 and the south
 * stack), about 50 px/m:
 *  - the row: three storeys of red brick under a pantile mansard, laid out per pand (7.5 m) with a window column 1.9 m either
 *    side of each party line; a door group of four doors on every second party line, a white stone lozenge 3.45 m either side;
 *    the ground storey banded in cream courses; a continuous balcony over the ground storey (a white slab with a brick
 *    parapet) the whole length of the curve; brick piers between the first-floor windows under stepped grey stone corbel
 *    blocks; three-light white windows with top lights; white boxed eaves; a white three-light dormer over every column;
 *    canted second-floor oriels (with canted dormers) on the columns next to the towers and at the Hoofdweg ends;
 *  - the Hoofdweg corner tower (Hoofdweg 2, 17.3 m, 5 m proud of the Hoofdweg front): the pavement passes under it through
 *    round-headed arches in its north and south faces; on the west face a round-headed portiek, three storeys of window
 *    triplets between proud brick pilasters on stone feet over sunk brick panels, a string course, three slit lights at the top;
 *    one window per storey on its sides;
 *  - the tall brick stacks at the knees of the curve (Surinameplein 18/16 and 10/8), plain brick to 17-19 m.
 * The court sides (no panorama reaches the gardens) take the kit's inferred grid.
 */
const C = {brick: 'brick', band: 'ochre', stone: 'stone', sash: 'frame', white: 'concrete', roof: 'slate', door: 'bronze',
  glass: 'glass', dark: 'dark', plinth: 'greyBrick'} as const satisfies Record<string, Col>;
type Src = Shell & {complexRings: number[][][]; complexBagIds: string[]; bagId: string; extraBagIds: string[]};
type Surf = {type: string; rings: number[][][]};

/** Storey rows over the pavement (m), from the crops (w03-256: doors to the pavement, the eaves at 3DBAG's 10.5 m wall top). */
const Y = {g: [0.85, 2.45] as [number, number], door: [0.2, 2.45] as [number, number], w1: [3.4, 5.8] as [number, number],
  w2: [7.3, 9.1] as [number, number]};
const SLAB = [2.82, 3.08] as const, PARAPET = 4.3, BALC = 0.9, CORBEL = 5.85;
const WIN = (o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.05, frame: C.sash, ...o});
/** a three-light window with top lights (the transom 0.45 m under the head) */
const TRIPLE = (h: number, cols = 3) => WIN({cols, bars: [h - 0.45]});

type Kind = 'row' | 'tower' | 'side' | 'custom';
type Line = {tag: string; a: P2; b: P2; kind: Kind;
  /** row: window column centres (s from a) */ cols?: number[];
  /** row: door-group centres (four doors) */ doors?: number[];
  /** row: columns whose second floor is a canted oriel */ oriels?: number[];
  /** row: the stretch [s0, s1] the row's balcony, bands and eaves run along (absent: the whole line) */ span?: [number, number];
  /** custom: stretches in another brick than the field ([s0, s1, colour]; default all brick) */ fields?: [number, number, Col][];
  /** custom: the openings and the trim (the southern block's fronts) */ wins?: Win[]; trim?: (b: BuildingTools, F: FR, G: (s: number) => FR, pcs: Piece[]) => void};

/** Columns either side of party lines `p` (1.9 m off), in order. */
const around = (...p: number[]) => p.flatMap(x => [+(x - 1.9).toFixed(2), +(x + 1.9).toFixed(2)]);
const LINES: Line[] = [
  // the Hoofdweg front (faces W; a the north end, Hoofdweg 8; party lines 7.71 / 15.21 / 22.7 / 30.21)
  {tag: 'hoofdweg', a: [-25.76, -68.62], b: [-25.2, -35.18], kind: 'row', cols: [1.9, ...around(7.71, 15.21, 22.7), 31.5],
    doors: [7.71, 22.7], oriels: [1.9, 31.5]},
  // the corner tower: west face (a north), north face (a the Hoofdweg front), south face (a west)
  {tag: 'tower-w', a: [-30.23, -34.42], b: [-30.16, -28.91], kind: 'tower'},
  {tag: 'tower-n', a: [-25.19, -34.49], b: [-30.23, -34.42], kind: 'side'},
  {tag: 'tower-s', a: [-30.16, -28.91], b: [-25.09, -28.98], kind: 'side'},
  // Surinameplein 24-18 (faces SW; a by the tower; party lines 5.1 / 12.6 / 20.1)
  {tag: 'plein-n', a: [-23.74, -27.04], b: [-8.94, -6.82], kind: 'row', cols: around(5.1, 12.6, 20.1), doors: [12.6], oriels: [22.0]},
  // Surinameplein 16-10 and the south stack (faces WSW; a at the north knee; party lines 7.6 / 15.1 / 22.6, the stack 27.75-30.15)
  {tag: 'plein-m', a: [-7.17, -4.95], b: [0.71, 24.15], kind: 'row', cols: around(7.6, 15.1, 22.6), doors: [15.1], oriels: [5.7, 24.5], span: [0, 27.5]},
  // Surinameplein 8 (faces W; a the stack)
  {tag: 'plein-s', a: [0.71, 24.15], b: [-0.39, 31.67], kind: 'row', cols: [5.0], oriels: [5.0], span: [2.2, 7.6]},
];

const normalOf = (a: P2, b: P2): P2 => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };
const lenOf = (l: {a: P2; b: P2}) => Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]);
const unitOf = (l: {a: P2; b: P2}): P2 => { const L = lenOf(l); return [(l.b[0] - l.a[0]) / L, (l.b[1] - l.a[1]) / L]; };

type Piece = {s0: number; s1: number; top: number; off: number};
/** The shell wall pieces standing on a line (within `tol` of its plane, foot on the ground): extent along it, top, offset. */
function piecesOn(l: {a: P2; b: P2}, surfaces: Surf[], tol = 0.6): Piece[] {
  const n = normalOf(l.a, l.b), u = unitOf(l), L = lenOf(l), pcs: Piece[] = [];
  for (const sf of surfaces) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], os = r.map(p => (p[0] - l.a[0]) * n[0] + (p[2] - l.a[1]) * n[1]);
    if (os.some(o => Math.abs(o) > tol)) continue;
    const ss = r.map(p => (p[0] - l.a[0]) * u[0] + (p[2] - l.a[1]) * u[1]), s0 = Math.max(-0.3, Math.min(...ss)), s1 = Math.min(L + 0.3, Math.max(...ss));
    if (s1 - s0 < 0.3 || Math.min(...r.map(p => p[1])) > 2) continue;
    const ys = r.map(p => p[1]).sort((x, y) => y - x), top = r.length > 4 ? ys[2] : ys[0];
    pcs.push({s0, s1, top, off: os.reduce((x, y) => x + y, 0) / os.length});
  }
  return pcs;
}
const covering = (pcs: Piece[], s: number) => pcs.filter(p => s >= p.s0 - 0.05 && s <= p.s1 + 0.05);
const eavesAt = (pcs: Piece[], s: number) => Math.min(...covering(pcs, s).map(p => p.top).concat(covering(pcs, s).length ? [] : [0]));
const offAt = (pcs: Piece[], s: number) => { const c = covering(pcs, s).sort((x, y) => x.top - y.top)[0]; return c ? c.off : 0; };
const onLine = (F: FR, l: {a: P2}): FR => ({len: F.len, f: {...F.f, origin: [l.a[0], l.a[1]]}});
const shifted = (F: FR, o: number): FR => ({len: F.len, f: {...F.f, origin: [F.f.origin[0] + F.f.n[0] * o, F.f.origin[1] + F.f.n[1] * o]}});
const ptAt = (F: FR, s: number, o = 0): P2 => [F.f.origin[0] + F.f.tangent[0] * s + F.f.n[0] * o, F.f.origin[1] + F.f.tangent[1] * s + F.f.n[1] * o];

/** Four doors of a door group: offsets from its centre (the crops: 0.9 m leaves, 1.35 m pitch). */
const DOORS = [-2.03, -0.68, 0.68, 2.03];
const LOZENGE = 3.45;
function rowWins(l: Line): Win[] {
  const out: Win[] = [], cols = l.cols ?? [], doors = l.doors ?? [], oriels = l.oriels ?? [];
  for (const s of cols) {
    out.push({s, w: 2.6, y: Y.w1, o: TRIPLE(Y.w1[1] - Y.w1[0])});
    if (!oriels.includes(s)) out.push({s, w: 2.7, y: Y.w2, o: TRIPLE(Y.w2[1] - Y.w2[0])});
    if (doors.some(d => Math.abs(d - s) < 2.9)) continue;
    out.push({s, w: 1.7, y: Y.g, o: TRIPLE(Y.g[1] - Y.g[0], 2)});
  }
  for (const d of doors) for (const e of DOORS) out.push({s: d + e, w: 0.9, y: Y.door, o: {depth: 0.22, edge: 0.07, frame: C.sash, back: C.door, bars: [1.75]}});
  return out;
}

/** Cream courses across a ground-storey stretch, broken at the openings and lozenges and at the shell's piece seams; each run
 * on the plane of the wall piece under it (3DBAG's pieces stand a few cm apart along a line). */
function courses(b: BuildingTools, F: FR, pcs: Piece[], s0: number, s1: number, holes: [number, number][], ys: number[], h: number, c: Col, d = 0.05) {
  const seams = pcs.flatMap(p => [p.s0, p.s1]).filter(x => x > s0 + 0.05 && x < s1 - 0.05).map(x => [x - 0.02, x + 0.02] as [number, number]);
  const hs = [...holes, ...seams].filter(([a, e]) => e > s0 && a < s1).sort((x, y) => x[0] - y[0]), runs: [number, number][] = [];
  let at = s0;
  for (const [a, e] of hs) { if (a - at > 0.12) runs.push([at, a]); at = Math.max(at, e); }
  if (s1 - at > 0.12) runs.push([at, s1]);
  for (const [a, e] of runs) { const G = shifted(F, offAt(pcs, (a + e) / 2)); for (const y of ys) ledgeStrip(b, G.f, (a + e) / 2, y, e - a, h, d, c, 0); }
}
/** The second-floor canted oriel (the crops: about 3.0 m at the wall, 2.0 m front, 0.45 m out, white frames, brick body). */
function oriel(b: BuildingTools, F: FR, s: number) {
  const f: Frame = {origin: ptAt(F, s), tangent: F.f.tangent, n: F.f.n};
  cantedBayOn(b, f, {plan: {t: 0, base: 3.0, front: 2.0, out: 0.45}, body: [6.95, 9.55],
    windows: [{y0: 7.3, y1: 9.15, cols: 3, rows: 1, margin: 0.1, sideCols: 1, out: 0.02}],
    bands: [{y: 6.92, h: 0.17, d: 0.04, colour: C.white}, {y: 9.42, h: 0.16, d: 0.04, colour: C.white}],
    colours: {wall: C.white, trim: C.white, glass: C.glass, frame: C.sash}});
}
/** A dormer on the mansard over column `s`: white front and cheeks, three lights (the crops: 2.4 m, 11.0-12.4 m). */
function dormer(b: BuildingTools, F: FR, src: Shell, s: number, eaves: number, w = 2.4) {
  const back = 1.05, [x, z] = ptAt(F, s, -back), y = roofAt(src, x, z);
  if (!Number.isFinite(y) || y < eaves + 0.2) return;
  const t0 = Math.max(s - w / 2, 0.3), t1 = Math.min(s + w / 2, F.len - 0.3);
  stripDormer(b, F, {t0, t1, y0: y - 0.25, y1: y + 1.45, out: -back + 0.2, depth: 1.4, wall: C.white, cap: C.white,
    lights: [{s: (t0 + t1) / 2, w: t1 - t0 - 0.35, y: [y + 0.1, y + 1.2], o: WIN({cols: 3, depth: 0.1, edge: 0.06})}]});
}
/** The stepped grey stone corbel block on a brick pier between first-floor windows. */
function pierCorbel(b: BuildingTools, F: FR, s: number) {
  slab(b, F.f, s, PARAPET, 0.5, CORBEL - PARAPET, 0.1, C.brick, 0);
  slab(b, F.f, s, CORBEL, 0.62, 0.22, 0.2, C.stone, 0);
  slab(b, F.f, s, CORBEL + 0.22, 0.46, 0.2, 0.15, C.stone, 0);
  slab(b, F.f, s, CORBEL + 0.42, 0.3, 0.18, 0.09, C.stone, 0);
}

function rowExtra(b: BuildingTools, F: FR, l: Line, pcs: Piece[], src: Shell) {
  const L = lenOf(l), [s0, s1] = l.span ?? [0, L], cols = l.cols ?? [], doors = l.doors ?? [];
  const G = (s: number) => shifted(F, offAt(pcs, s));
  const mid = (s0 + s1) / 2, H = G(mid), wins = rowWins(l);
  // the ground storey: a dark plinth, cream courses broken at the openings and lozenges
  const holes = wins.filter(w => w.y[0] < 1.5).map(w => [w.s - w.w / 2 - 0.08, w.s + w.w / 2 + 0.08] as [number, number]);
  const lz = doors.flatMap(d => [d - LOZENGE, d + LOZENGE]);
  courses(b, F, pcs, s0 + 0.03, s1 - 0.03, [...holes, ...lz.map(s => [s - 0.3, s + 0.3] as [number, number])], [0.55, 0.95, 1.35, 1.75, 2.15], 0.13, C.band);
  courses(b, F, pcs, s0 + 0.03, s1 - 0.03, holes.filter(h => h[1] - h[0] < 1.2), [0], 0.3, C.plinth, 0.07);
  // the stone lozenges beside the door groups
  for (const s of lz) poly(b, G(s).f, s, 1.25, [[0, 0], [0.22, 0.45], [0, 0.9], [-0.22, 0.45]], 0.06, C.white, 0);
  // the balcony over the ground storey: white slab, brick parapet, coping; closed at both ends
  longBand(b, H, s0 + 0.02, s1 - 0.02, SLAB[0], SLAB[1], BALC + 0.05, C.white);
  for (const [a, e] of [[s0 + 0.02, s1 - 0.02]] as [number, number][]) {
    const n = Math.max(1, Math.ceil((e - a) / 12)), st = (e - a) / n;
    for (let k = 0; k < n; k++) slab(b, H.f, a + st * (k + 0.5), SLAB[1], st, PARAPET - SLAB[1], 0.22, C.brick, BALC - 0.22);
    for (const end of [a + 0.11, e - 0.11]) slab(b, H.f, end, SLAB[1], 0.22, PARAPET - SLAB[1], BALC - 0.22, C.brick, 0);
  }
  longBand(b, shifted(H, BALC - 0.26), s0 + 0.0, s1 - 0.0, PARAPET, PARAPET + 0.07, 0.3, C.stone);
  // piers and corbel blocks between the first-floor windows (and beyond the outer columns)
  const piers = new Set<number>();
  cols.forEach((c, i) => { if (i + 1 < cols.length && cols[i + 1] - c < 4.5) piers.add(+((c + cols[i + 1]) / 2).toFixed(2)); });
  if (cols.length) { piers.add(+(cols[0] - 1.9).toFixed(2)); piers.add(+(cols.at(-1)! + 1.9).toFixed(2)); }
  for (const p of piers) if (p > s0 + 0.3 && p < s1 - 0.3) pierCorbel(b, G(p), p);
  // the oriels and the white boxed eaves; the dormers
  for (const s of l.oriels ?? []) oriel(b, G(s), s);
  const tops = pcs.filter(p => p.s1 > s0 + 0.3 && p.s0 < s1 - 0.3 && p.top < 12);
  const eaves = tops.length ? Math.min(...tops.map(p => p.top)) : 10.5;
  longBand(b, H, s0, s1, eaves - 0.45, eaves + 0.03, 0.65, C.white);
  for (const s of cols) dormer(b, H, src, s, eaves, (l.oriels ?? []).includes(s) ? 2.8 : 2.4);
}

/** The corner tower's west face: the triplets between pilasters, sunk panels, string course, slit lights, portiek. */
const TRIP = [1.71, 2.96, 4.19], PIL = [1.0, 2.33, 3.59, 4.84];
const TROWS: [number, number][] = [[3.8, 5.4], [7.1, 8.65], [10.5, 12.0]];
function towerWins(): Win[] {
  const out: Win[] = [];
  for (const y of TROWS) for (const s of TRIP) out.push({s, w: 0.87, y, o: WIN({cols: 1, bars: [y[1] - y[0] - 0.4]})});
  for (const s of TRIP) out.push({s, w: 0.45, y: [13.5, 14.8], o: WIN({cols: 1})});
  out.push({s: 2.75, w: 2.6, y: [0.15, 2.75], o: {depth: 1.2, edge: 0, back: C.dark, reveal: C.brick}, head: {spring: 1.45, seg: 6, segmental: true, ring: {th: 0.22, out: 0.05, c: C.brick}}});
  return out;
}
function towerExtra(b: BuildingTools, F: FR, top: number) {
  for (const s of PIL) {
    slab(b, F.f, s, 3.35, 0.32, 0.28, 0.16, C.stone, 0);
    slab(b, F.f, s, 3.63, 0.26, 12.35 - 3.63, 0.15, C.brick, 0);
  }
  // sunk panels under the triplets read as proud frames: a brick frame round each panel
  for (const y of [5.75, 9.05]) for (const s of TRIP) {
    slab(b, F.f, s, y, 0.82, 0.08, 0.05, C.brick, 0);
    slab(b, F.f, s, y + 1.0, 0.82, 0.08, 0.05, C.brick, 0);
  }
  longBand(b, F, 0.05, F.len - 0.05, 9.0, 9.25, 0.09, C.brick);
  longBand(b, F, -0.05, F.len + 0.05, top - 0.15, top + 0.05, 0.08, C.stone);
  // the toothed course under the coping
  for (let s = 0.25; s < F.len - 0.15; s += 0.36) slab(b, F.f, s, top - 0.5, 0.14, 0.22, 0.06, C.brick, 0);
}
/** The tower's sides: the pavement arch, one two-light window per storey, a small top light. */
function sideWins(L: number): Win[] {
  const m = L / 2, out: Win[] = [];
  for (const y of TROWS) out.push({s: m, w: 1.3, y, o: TRIPLE(y[1] - y[0], 2)});
  out.push({s: m, w: 0.6, y: [13.5, 14.6], o: WIN()});
  out.push({s: m, w: Math.min(2.6, L - 1.4), y: [0.1, 2.75], o: {depth: 1.2, edge: 0, back: C.dark, reveal: C.brick},
    head: {spring: 1.5, seg: 6, segmental: true, ring: {th: 0.22, out: 0.05, c: C.brick}}});
  return out;
}

function makeFront(line: Line, surfaces: Surf[], src: Shell): Front {
  const pcs = piecesOn(line, surfaces), L = lenOf(line);
  const wins = line.kind === 'row' ? rowWins(line) : line.kind === 'tower' ? towerWins() : line.kind === 'side' ? sideWins(L) : line.wins ?? [];
  return {tag: line.tag, a: line.a, b: line.b, n: normalOf(line.a, line.b), ownEdge: true,
    segs: line.fields ? line.fields.map(([s0, s1, c]) => ({s: [s0, s1] as [number, number], bands: [[99, c]] as [number, Col][], wins: wins.filter(w => w.s >= s0 && w.s < s1)}))
      : [{s: [0, L], bands: [[99, C.brick]], wins}],
    extra: (bb, F0) => {
      const F = onLine(F0, line);
      if (line.kind === 'row') rowExtra(bb, F, line, pcs, src);
      else if (line.kind === 'tower') towerExtra(bb, shifted(F, offAt(pcs, L / 2)), Math.max(...pcs.map(p => p.top)));
      else if (line.kind === 'custom') line.trim?.(bb, F, (x: number) => shifted(F, offAt(pcs, x)), pcs);
      else if (line.kind === 'side') {
        const G = shifted(F, offAt(pcs, L / 2)), top = Math.max(...pcs.map(p => p.top));
        longBand(bb, G, -0.05, L + 0.05, top - 0.15, top + 0.05, 0.08, C.stone);
        longBand(bb, G, 0.05, L - 0.05, 9.0, 9.25, 0.09, C.brick);
      }
    }};
}

/**
 * 3DBAG cuts the corner tower's west face into four pieces (1.6 m, two jogs of 6 and 17 cm, 3.74 m) around a 0.9 m dip in
 * its top; the window triplet's north light falls on the seam and was drawn as two slivers. The face is one plane in the
 * photo (w14-269): the pieces are replaced by one quad from the ground to the tower top.
 */
function mergeTowerWest(surfs: Surf[], pands: number[]): {surfaces: Surf[]; pands: number[]} {
  const hit = (sf: Surf) => sf.type === 'WallSurface' && sf.rings[0].every(p => Math.abs(p[0] + 30.19) < 0.08 && p[2] < -28.85 && p[2] > -34.5);
  const idx = surfs.map((sf, i) => (hit(sf) ? i : -1)).filter(i => i >= 0);
  if (idx.length < 2) return {surfaces: surfs, pands};
  const pts = idx.flatMap(i => surfs[i].rings[0]), top = Math.max(...pts.map(p => p[1]));
  const n = pts.reduce((m, p) => (p[2] < m[2] ? p : m)), s = pts.reduce((m, p) => (p[2] > m[2] ? p : m));
  const quad: Surf = {type: 'WallSurface', rings: [[[n[0], top, n[2]], [n[0], 0, n[2]], [s[0], 0, s[2]], [s[0], top, s[2]]]]};
  const keep = surfs.map((_, i) => i).filter(i => !idx.includes(i) || i === idx[0]);
  return {surfaces: keep.map(i => (i === idx[0] ? quad : surfs[i])), pands: keep.map(i => pands[i])};
}

/* ---- roodenburgh-surinamestraat: the object's southern block (Surinameplein 2, Surinamestraat 2-40, Baarsjesweg 310-314) ----
 * Read off scripts/landmarks/roodenburgh-surinamestraat-brief.md: w07-276 (2025_10_01_10_09_51_00587) the plein end, w02-207
 * (recording_2025-06-30_05-16-46_00049) and w01-207 (recording_2025-07-15_13-02-15_01326) the Surinamestraat, w03-117
 * (2025_10_01_05_29_50_00885) Baarsjesweg 310-312, w06-117 (_00889) the rounded Baarsjesweg corner; the object-wide w11-207
 * (recording_2025-06-30_05-16-46_00054) the corner block. About 50 px/m, the pavement placed from 3DBAG's wall tops.
 *  - the plein end (Surinameplein 2 and the head of Surinamestraat 34-40): the row's module, as on the curve;
 *  - the five-storey flat block at the plein corner (BAG 1956): window pairs over a shop;
 *  - the Surinamestraat row: shops between brick piers carrying grey stone caps at 7.4 m, a brick box balcony on a white slab
 *    under each first-floor window, three-light windows on a 3.8 m pitch, a railing along the top floor under the eaves;
 *  - the corner block at the Baarsjesweg (four storeys, flat roof) and the rounded corner over the tobacco shop;
 *  - Baarsjesweg 310-312 (BAG 1930): four storeys under a toothed parapet, canted three-storey oriels at both ends, window
 *    groups over shop windows, two round-arched portieken under ladder strips of proud brick courses, a row of small square
 *    attic lights, stone lintel blocks and banded jambs in the ground storey. */
/** The southern block's windows: thick white frames, no top lights; three lights with a wide middle one, or even lights. */
const pane = (s: number, w: number, y: [number, number], cols = 3): Win => ({s, w, y, o: {depth: 0.14, edge: 0.11, bar: 0.1, frame: C.sash, cols,
  ...(cols === 3 ? {colsAt: [w * 0.27, w * 0.73]} : cols === 4 ? {colsAt: [w * 0.17, w * 0.5, w * 0.83]} : {})}});
const grp = (s: number, w: number, ys: [number, number][], cols = 3): Win[] => ys.map(y => pane(s, w, y, cols));
/** A shop window: an open retail bay (live retail, 2D sweep 2026-12-17) between the piers. */
const shopWin = (s: number, w: number, y: [number, number] = [0.35, 3.0]): Win => retailBay(s, w, y);
/** Storey rows of the flat blocks and the canal front (measured on the 2021 canal panoramas against 3DBAG's roof edges) */
const R4: [number, number][] = [[5.9, 7.5], [8.9, 10.5], [11.95, 13.55], [15.0, 16.6]], R3 = R4.slice(0, 3);
/** The Surinamestraat row's columns (w02-207: 3.8 m pitch; s from the row's west end) */
const STR_COLS = [1.92, 5.72, 9.52, 13.32, 17.12, 20.92, 24.72, 28.52];
const STR_ROWS = {w1: [5.2, 7.0] as [number, number], w2: [8.4, 10.2] as [number, number], w3: [11.1, 12.95] as [number, number]};
/** The canal front (s from the Surinamestraat corner; TMX7316010203-001969_pano_0000_000205 / _000207, 2021, and
 *  -000199_pano_0002_000611, 2017): the corner block to 8.2 m with a stack of loggias at its end, the taller 1956 block to
 *  20.45 m, then Baarsjesweg 310-312 (its two ends a little lower than the middle, B_RAISED). */
const B_TALL = 8.23, B_OLD = 20.45, B_RAISED: [number, number] = [23.2, 44.9];
const LOGGIA = {s: 6.98, w: 2.3, depth: 1.1, rows: [[6.0, 7.45], [9.0, 10.45], [12.05, 13.5]] as [number, number][]};
const B_TALL_COLS = [10.2, 14.35, 18.5];
/** window groups: centre, width, lights */
const B_GROUPS: [number, number, number][] = [[24.75, 1.45, 2], [27.6, 2.75, 4], [32.3, 2.75, 4], [35.8, 2.75, 4], [40.5, 2.75, 4], [43.45, 1.45, 2]];
const B_PORTIEK = [29.85, 38.1], B_ORIEL = [23.0, 45.2], B_SHOP = [25.75, 34.0, 42.2], B_SHOP_W = 4.0;
/** the small square attic lights: a narrow pair on the low end, 2, 5 and 2 on the raised middle, one on the other low end */
const B_ATTIC = [27.0, 28.25, 31.7, 32.9, 34.1, 35.25, 36.4, 40.0, 41.2], B_ATTIC_LOW = [21.35, 22.25, 45.75];

/** A brick box balcony on a white slab, `w` wide at `t`, the slab's top at `y`. */
function boxBalcony(b: BuildingTools, H: FR, t: number, w: number, y: number, out: number, brick: Col) {
  slab(b, H.f, t, y - 0.2, w + 0.1, 0.2, out + 0.06, C.white, 0);
  slab(b, H.f, t, y, w, 1.05, 0.22, brick, out - 0.22);
  for (const e of [-1, 1]) slab(b, H.f, t + e * (w / 2 - 0.11), y, 0.22, 1.05, out - 0.22, brick, 0);
  slab(b, H.f, t, y + 1.05, w + 0.1, 0.07, 0.32, C.stone, out - 0.27);
}
function straatTrim(b: BuildingTools, F: FR, G: (s: number) => FR) {
  // brick piers on stone feet, under rounded stone caps, between the columns; the box balconies
  for (let i = 0; i + 1 < STR_COLS.length; i++) {
    const p = (STR_COLS[i] + STR_COLS[i + 1]) / 2, H = G(p);
    band(b, H, p - 0.36, p + 0.36, 0, 0.7, 0.36, C.stone);
    band(b, H, p - 0.3, p + 0.3, 0.7, 7.2, 0.28, C.brick);
    band(b, H, p - 0.37, p + 0.37, 7.2, 7.45, 0.36, C.stone);
    slab(b, H.f, p, 7.45, 0.56, 0.18, 0.28, C.stone, 0);
    slab(b, H.f, p, 7.63, 0.36, 0.14, 0.2, C.stone, 0);
  }
  for (const c of STR_COLS) boxBalcony(b, G(c), c, 2.9, 4.1, 0.95, C.brick);
  // the top floor's terrace: a stepped brick ledge with a thin coping, its railing with brick posts, the white boxed eaves
  const R = G(15);
  longBand(b, R, 0.1, 30.45, 10.55, 10.75, 0.2, C.brick);
  longBand(b, R, 0.1, 30.45, 10.75, 11.0, 0.42, C.brick);
  longBand(b, R, 0.1, 30.45, 11.0, 11.07, 0.48, C.stone);
  railing(b, R, 0.2, 30.4, 11.07, 0.36);
  for (const p of [0.25, 7.62, 15.22, 22.82, 30.3]) slab(b, R.f, p, 11.07, 0.3, 0.95, 0.4, C.brick, 0);
  longBand(b, R, 0.0, 30.5, 13.32, 13.74, 0.6, C.white);
  // the recessed stair bay beside the corner block: two box balconies, a small tiled lean-to over them
  const S = G(31.2);
  for (const y of [4.1, 7.6]) boxBalcony(b, S, 31.2, 1.3, y, 0.85, C.brick);
  longBand(b, S, 30.56, 31.9, 10.75, 10.95, 0.7, C.white);
  leanTo(b, S, 30.56, 31.9, 10.95, 11.85, 0.65);
}
/** A small tiled slope against the wall between `y0` (the foot, `out` off it) and `y1`, with its brick cheeks. */
function leanTo(b: BuildingTools, F: FR, s0: number, s1: number, y0: number, y1: number, out: number) {
  addPolys(b, F.f, [{pts: [[s0, y0, out], [s1, y0, out], [s1, y1, 0], [s0, y1, 0]]}], C.roof);
  addPolys(b, F.f, [{pts: [[s0, y0, 0], [s0, y0, out], [s0, y1, 0]]}, {pts: [[s1, y0, out], [s1, y0, 0], [s1, y1, 0]]}], C.brick);
}
/** The flat blocks at either end of the Surinamestraat: a thin coping on the roof edge; the plein corner's stair bay beside the row. */
function blockTrim(top: number, len: number, stair?: number) {
  return (b: BuildingTools, F: FR) => {
    longBand(b, F, 0.0, len, top - 0.1, top + 0.07, 0.08, C.stone);
    if (stair === undefined) return;
    for (const y of [4.1, 7.6]) boxBalcony(b, F, stair, 1.0, y, 0.7, C.brick);
  };
}
/** A steel railing: top and bottom rails, bars every 0.25 m, `out` off the wall. */
function railing(b: BuildingTools, F: FR, s0: number, s1: number, y: number, out: number, h = 0.95) {
  ledgeStrip(b, F.f, (s0 + s1) / 2, y + h - 0.05, s1 - s0, 0.05, 0.05, C.dark, out);
  ledgeStrip(b, F.f, (s0 + s1) / 2, y + 0.06, s1 - s0, 0.04, 0.04, C.dark, out);
  const n = Math.max(2, Math.round((s1 - s0) / 0.25));
  for (let k = 0; k <= n; k++) ledgeStrip(b, F.f, s0 + (s1 - s0) * k / n, y + 0.1, 0.035, h - 0.15, 0.035, C.dark, out + 0.01);
}
/** Proud headers (0.13 m, every 0.3 m) between two heights: the toothed course under a parapet's cap. */
function teeth(b: BuildingTools, F: FR, s0: number, s1: number, y0: number, h: number, out: number) {
  const n = Math.floor((s1 - s0) / 0.3), st = (s1 - s0) / n;
  for (let k = 0; k < n; k++) slab(b, F.f, s0 + st * (k + 0.5), y0, 0.14, h, out, C.stone, 0);
}
function baarsTrim(b: BuildingTools, F: FR) {
  const red: Col = 'red', at = (s: number): Frame => ({origin: ptAt(F, s), tangent: F.f.tangent, n: F.f.n});
  // the corner block: its loggias (a glazed back wall, a brick parapet flush with the front, a thin slab edge), the roof
  // terrace's railing; the coping at each block's own height; the rainwater pipes
  for (const [y0, y1] of LOGGIA.rows) {
    const f = F.f, back = -LOGGIA.depth, w = LOGGIA.w - 0.3;
    slab(b, f, LOGGIA.s, y0 + 0.02, w, y1 - y0 - 0.12, 0.06, C.glass, back);
    for (const t of [-w / 2 + 0.05, -w * 0.1, w * 0.22, w / 2 - 0.05]) slab(b, f, LOGGIA.s + t, y0 + 0.02, 0.1, y1 - y0 - 0.12, 0.14, C.sash, back);
    slab(b, f, LOGGIA.s, y1 - 0.2, w, 0.1, 0.14, C.sash, back);
    slab(b, f, LOGGIA.s, y1, LOGGIA.w + 0.1, 0.14, 0.12, C.stone, 0);
    slab(b, f, LOGGIA.s, y0 - 0.1, LOGGIA.w + 0.1, 0.1, 0.1, C.stone, 0);
  }
  longBand(b, F, 0.0, B_TALL, 15.05, 15.25, 0.08, C.stone);
  railing(b, F, 0.3, B_TALL - 0.2, 15.13, -0.02, 0.95);
  longBand(b, F, B_TALL, B_OLD, 17.95, 18.19, 0.08, C.stone);
  for (const s of [B_TALL + 0.22, B_OLD - 0.2]) slab(b, F.f, s, 0.3, 0.13, 17.0, 0.13, C.white, 0);
  // the shopfronts' dark roller casing over the tall block's shops
  slab(b, F.f, 18.5, 3.3, 3.1, 0.22, 0.2, C.dark, 0);
  // Baarsjesweg 310-312: stone-capped toothed parapet, the middle raised over the two ends
  const [r0, r1] = B_RAISED, end = 46.35;
  for (const [a, e, top, o] of [[B_OLD + 0.05, r0, 17.38, 0], [r1, end, 17.38, 0], [r0, r1, 17.8, 0.14]] as [number, number, number, number][]) {
    const K = o ? shifted(F, o) : F;
    if (o) slab(b, F.f, (a + e) / 2, 17.0, e - a, top - 17.0, 0.14 + 0.3, red, -0.3);
    teeth(b, K, a + 0.05, e - 0.05, top - 0.5, 0.32, 0.09);
    longBand(b, K, a, e, top - 0.12, top + 0.06, 0.16, C.stone);
  }
  // the canted brick oriels at both ends: a curved stone foot, three rows of white windows, a stepped brick cap
  for (const s of B_ORIEL) {
    const plan = {t: 0, base: 2.1, front: 1.0, out: 0.75};
    cantedBayOn(b, at(s), {plan, body: [5.3, 14.1],
      windows: R3.map(([y0, y1]) => ({y0, y1, cols: 2, rows: 1, margin: 0.06, sideCols: 1, fw: 0.1, inset: 0.08})),
      bands: [{y: 5.12, h: 0.2, d: 0.08, colour: C.stone}, {y: 14.1, h: 0.3, d: -0.12, colour: red}, {y: 14.4, h: 0.1, d: -0.06, colour: C.stone}],
      corbel: {y0: 4.75, foot: 0.45, colour: C.stone},
      colours: {wall: red, trim: C.stone, glass: C.glass, frame: C.sash}});
  }
  // sill and lintel courses tying the window rows together
  for (const [y0, y1] of R3) for (const y of [y0 - 0.16, y1 + 0.06]) for (const [s, w] of B_GROUPS) slab(b, F.f, s, y, w + 0.3, 0.1, 0.06, red, 0);
  // the ladder strips over the portieken: a sunk dark ground read as proud headers, a brick stop at the top, the lattice at the foot
  for (const p of B_PORTIEK) {
    const foot = p === B_PORTIEK[1] ? 6.95 : 5.0;
    slab(b, F.f, p, foot, 0.34, 12.1 - foot, 0.05, C.plinth, 0);
    for (let y = foot + 0.05; y < 12.0; y += 0.3) slab(b, F.f, p, y, 0.42, 0.13, 0.15, red, 0);
    slab(b, F.f, p, 12.1, 0.3, 0.4, 0.2, C.stone, 0);
    slab(b, F.f, p, 4.75, 0.3, 0.25, 0.2, C.stone, 0);
  }
  lattice(b, F, B_PORTIEK[1], 0.75, 5.3, 6.9);
  // the low left end: a brick lattice at the first floor and the louvred opening with brick fins beside the oriel's foot
  lattice(b, F, 21.4, 1.1, 5.9, 7.3);
  for (let k = 0; k < 4; k++) slab(b, F.f, 21.75, 2.3 + k * 0.42, 1.9, 0.16, 0.24, C.stone, 0);
  // the ground storey: cream courses across the piers, brick rings round the portieken, flat brick arches with stone ends
  const holes = [[20.6, 22.8] as [number, number], ...B_PORTIEK.map(p => [p - 1.12, p + 1.12] as [number, number]), ...B_SHOP.map(c => [c - B_SHOP_W / 2 - 0.05, c + B_SHOP_W / 2 + 0.05] as [number, number])];
  courses(b, F, [], B_OLD + 0.2, end, holes, [0.45, 1.0, 1.55, 2.1], 0.26, C.band, 0.06);
  courses(b, F, [], B_OLD + 0.2, 22.8, [], [0.45, 1.0, 1.55], 0.26, C.band, 0.06);
  for (const c of B_SHOP) {
    slab(b, F.f, c, 3.32, B_SHOP_W + 0.1, 0.42, 0.07, C.brick, 0);
    for (const e of [-1, 1]) slab(b, F.f, c + e * (B_SHOP_W / 2 + 0.17), 2.75, 0.3, 1.25, 0.16, C.stone, 0);
  }
}
/** A dark opening behind proud brick bars: the ventilation lattices. */
function lattice(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number) {
  slab(b, F.f, s, y0, w, y1 - y0, 0.06, C.dark, 0);
  for (let y = y0 + 0.08; y < y1 - 0.1; y += 0.24) slab(b, F.f, s, y, w + 0.04, 0.11, 0.18, 'red', 0);
}

const STRAAT_LINES: Line[] = [
  // the plein end (faces W; a the north end): the curve's module (w07-276: columns 1.2 / 5.0 / 8.8 m)
  {tag: 'plein2', a: [-1.24, 39.97], b: [-2.36, 50.87], kind: 'row', cols: [1.2, 5.0, 8.8], oriels: []},
  // the Surinamestraat (faces SSW): the five-storey 1956 block at the plein corner (0.7 m proud of the row) with the recessed
  // stair bay beside it, the row, the four-storey corner block at the Baarsjesweg (proud again)
  {tag: 'straat-w', a: [-4.66, 55.88], b: [3.107, 59.798], kind: 'custom', trim: blockTrim(17.39, 7.46, 8.1), wins: [
    ...[2.0, 5.2].flatMap(s => grp(s, 1.6, [[4.6, 6.2], [7.7, 9.3], [10.9, 12.5], [14.0, 15.6]], 2)), ...grp(8.1, 0.8, [[5.3, 6.9], [8.8, 10.3]], 1), shopWin(3.7, 5.6)]},
  {tag: 'straat', a: [3.34, 59.29], b: [32.19, 73.83], kind: 'custom', trim: straatTrim, wins: [
    ...STR_COLS.flatMap(c => [...grp(c, 2.95, [STR_ROWS.w1, STR_ROWS.w2, STR_ROWS.w3]), shopWin(c, 3.0)]),
    shopWin(31.5, 1.4),
    ...grp(31.2, 1.0, [[5.3, 7.0], [8.8, 10.4], [12.2, 13.6]], 2)]},
  {tag: 'straat-e', a: [31.96, 74.34], b: [38.18, 77.48], kind: 'custom', trim: blockTrim(15.16, 6.97), wins: [
    ...[1.75, 4.45].flatMap(s => grp(s, 1.9, R3, 2)), shopWin(3.0, 5.0)]},
  // the Baarsjesweg (faces ESE; a the Surinamestraat corner)
  {tag: 'baars', a: [38.18, 77.48], b: [59.1, 36.06], kind: 'custom', trim: baarsTrim, fields: [[0, B_OLD, C.brick], [B_OLD, 46.4, 'red']], wins: [
    ...grp(2.85, 2.8, R3), {s: 3.0, w: 3.0, y: [0.05, 3.0], o: {depth: 1.2, edge: 0, back: C.dark, reveal: C.brick}},
    ...LOGGIA.rows.map((y): Win => ({s: LOGGIA.s, w: LOGGIA.w, y, o: {depth: LOGGIA.depth, edge: 0, back: C.brick, reveal: C.brick}})),
    pane(6.98, 2.1, [0.1, 2.9], 2),
    ...B_TALL_COLS.flatMap(s => grp(s, 2.8, R4)),
    shopWin(10.3, 3.0, [0.35, 3.3]), shopWin(13.8, 1.8, [0.35, 3.3]), {...pane(15.75, 1.0, [0.1, 3.3], 1)}, shopWin(18.5, 3.0, [0.35, 3.3]),
    ...B_GROUPS.flatMap(([s, w, n]) => grp(s, w, R3, n)),
    ...B_ATTIC.map((s): Win => ({s, w: 0.86, y: [14.75, 15.55], o: {depth: 0.14, edge: 0.17, frame: C.sash}})),
    ...B_ATTIC_LOW.map((s): Win => ({s, w: 0.62, y: [14.65, 15.25], o: {depth: 0.14, edge: 0.13, frame: C.sash}})),
    ...B_PORTIEK.map((s): Win => ({s, w: 1.5, y: [0.05, 3.5], o: {depth: 1.0, edge: 0, back: C.dark, reveal: 'red'}, head: {spring: 2.75, seg: 6, segmental: true, ring: {th: 0.36, out: 0.07, c: C.brick}}})),
    ...B_SHOP.map(c => shopWin(c, B_SHOP_W, [0.35, 3.25])),
  ]},
];

function build(b: BuildingTools, raw: Src, lines: Line[]) {
  const dd = dropDoubledWalls(raw.surfaces as Surf[], raw.surfacePand);
  // the register draws the Surinamestraat row's front up to 17 cm askew under uneven eaves; the windows are laid out on one line, so is the wall
  const st = lines.find(l => l.tag === 'straat'), sn = st && normalOf(st.a, st.b), su = st && unitOf(st);
  const straight = (p: number[]): number[] => {
    if (!st || !sn || !su) return p;
    const x = p[0] - st.a[0], z = p[2] - st.a[1], off = x * sn[0] + z * sn[1], s = x * su[0] + z * su[1];
    return Math.abs(off) < 0.36 && s > -0.1 && s < 31 ? [p[0] - sn[0] * (off + 0.165), p[1] > 13 && p[1] < 13.8 ? 13.35 : p[1], p[2] - sn[1] * (off + 0.165)] : p;
  };
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)).map(straight))}));
  const split = feet.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => dd.pands[i]));
  const merged = mergeTowerWest(split.flat() as Surf[], pandOf);
  const src: Shell = {...raw, surfacePand: merged.pands, surfaces: weldTJunctions(snapAcrossPands(merged.surfaces as never, merged.pands) as never) as never};
  const fronts: Front[] = lines.map(l => makeFront(l, src.surfaces as Surf[], src));
  buildHandBlock(b, {
    src, fronts, wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 99, setbackColour: C.brick,
    storey: 3.1, firstSill: 3.7, gridWin: 1.4,
    gridDefaults: {depth: 0.16, edge: 0.06, frame: C.sash},
    roofFor: () => C.roof,
    // short pieces, step walls between roof shards (not the southern block's long court wall over its low extension), the north party wall against Hoofdweg 10
    plain: w => w.len < 2.0 || (w.yb > 2 && !(lines === STRAAT_LINES && w.len > 8 && w.yb < 6)) || w.yt < 5 || (w.n[1] < -0.9 && w.cz < -67),
  });
  flushFaces(b);
}

export const ROODENBURGH_SURINAME_IDS = ['roodenburgh-surinameplein', 'roodenburgh-surinamestraat'] as const;
export const buildRoodenburghSuriname = (id: string) => (_w: number, _d: number, b: BuildingTools) =>
  (id === 'roodenburgh-surinamestraat' ? build(b, straatSource as unknown as Src, STRAAT_LINES) : build(b, pleinSource as unknown as Src, LINES));
