import type {BuildingTools} from './cultural-builders';
import {ledgeStrip, poly, slab, type Frame} from './nearbar-kit';
import {flushFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, stripDormer, type Front, type P2, type Win} from './hand-block-kit';
import {cantedBayOn} from './canted-bay-kit';
import type {Shell} from './harmoniehof-builder';
import {roofAt} from './harmoniehof-flats-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {dropDoubledWalls} from './leliman-tugela-builder';
import pleinSource from './roodenburgh-surinameplein-footprints.json';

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

type Kind = 'row' | 'tower' | 'side' | 'stack';
type Line = {tag: string; a: P2; b: P2; kind: Kind;
  /** row: window column centres (s from a) */ cols?: number[];
  /** row: door-group centres (four doors) */ doors?: number[];
  /** row: columns whose second floor is a canted oriel */ oriels?: number[];
  /** row: the stretch [s0, s1] the row's balcony, bands and eaves run along (absent: the whole line) */ span?: [number, number]};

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
    bands: [{y: 6.95, h: 0.14, d: 0.04, colour: C.white}, {y: 9.42, h: 0.13, d: 0.04, colour: C.white}],
    colours: {wall: C.white, trim: C.white, glass: C.glass, frame: C.sash}});
}
/** A dormer on the mansard over column `s`: white front and cheeks, three lights (the crops: 2.4 m, 11.0-12.4 m). */
function dormer(b: BuildingTools, F: FR, src: Shell, s: number, eaves: number, w = 2.4) {
  const back = 1.05, [x, z] = ptAt(F, s, -back), y = roofAt(src, x, z);
  if (!Number.isFinite(y) || y < eaves + 0.2) return;
  stripDormer(b, F, {t0: s - w / 2, t1: s + w / 2, y0: y - 0.25, y1: y + 1.45, out: -back + 0.2, depth: 1.4, wall: C.white, cap: C.white,
    lights: [{s, w: w - 0.35, y: [y + 0.1, y + 1.2], o: WIN({cols: 3, depth: 0.1, edge: 0.06})}]});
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
  const wins = line.kind === 'row' ? rowWins(line) : line.kind === 'tower' ? towerWins() : line.kind === 'side' ? sideWins(L) : [];
  return {tag: line.tag, a: line.a, b: line.b, n: normalOf(line.a, line.b), ownEdge: true,
    segs: [{s: [0, L], bands: [[99, C.brick]], wins}],
    extra: (bb, F0) => {
      const F = onLine(F0, line);
      if (line.kind === 'row') rowExtra(bb, F, line, pcs, src);
      else if (line.kind === 'tower') towerExtra(bb, shifted(F, offAt(pcs, L / 2)), Math.max(...pcs.map(p => p.top)));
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

function build(b: BuildingTools, raw: Src) {
  const dd = dropDoubledWalls(raw.surfaces as Surf[], raw.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const split = feet.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => dd.pands[i]));
  const merged = mergeTowerWest(split.flat() as Surf[], pandOf);
  const src: Shell = {...raw, surfacePand: merged.pands, surfaces: weldTJunctions(snapAcrossPands(merged.surfaces as never, merged.pands) as never) as never};
  const fronts: Front[] = LINES.map(l => makeFront(l, src.surfaces as Surf[], src));
  buildHandBlock(b, {
    src, fronts, wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 99, setbackColour: C.brick,
    storey: 3.1, firstSill: 3.7, gridWin: 1.4,
    gridDefaults: {depth: 0.16, edge: 0.06, frame: C.sash},
    roofFor: () => C.roof,
    // short pieces, step walls between roof shards, the north party wall against Hoofdweg 10
    plain: w => w.len < 2.0 || w.yb > 2 || w.yt < 5 || (w.n[1] < -0.9 && w.cz < -67),
  });
  flushFaces(b);
}

export const ROODENBURGH_SURINAME_IDS = ['roodenburgh-surinameplein'] as const;
export const buildRoodenburghSuriname = (_id: string) => (_w: number, _d: number, b: BuildingTools) => build(b, pleinSource as unknown as Src);
