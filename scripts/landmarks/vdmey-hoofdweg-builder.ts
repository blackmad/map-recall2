import type {BuildingTools} from './cultural-builders';
import {ledgeStrip, slab, type Frame} from './nearbar-kit';
import {addPolys, flushFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {boxBand, buildHandBlock, type Front, type P2, type Win} from './hand-block-kit';
import type {Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {planPrism} from './canted-bay-kit';
import zuidSource from './vdmey-hoofdweg-zuid-footprints.json';
import noordSource from './vdmey-hoofdweg-noord-footprints.json';

/**
 * J.M. van der Mey's 1927 housing on the Hoofdweg, west side, between the Staal-Kropholler blocks and the Erasmusgracht
 * (De Baarsjes; ordekaart object 14927, orde 2; 41 BAG panden: Hoofdweg 413-493 odd and Erasmusgracht 17). One straight
 * 234 m four-storey front, one 6 m pand per house number, split in two models on the whole complex's frame
 * (block-complex-prepare --complex --surface-pand --party=shell --foot-to-ground):
 *  - vdmey-hoofdweg-zuid: Hoofdweg 413-447 (18 panden), with the 16 m stretch set back 1 m at 441-447;
 *  - vdmey-hoofdweg-noord: Hoofdweg 449-493 and Erasmusgracht 17 (23 panden), with the raised middle stretch and the stepped
 *    corner towers on the Erasmusgracht.
 * Read off rectified Gemeente Amsterdam panoramas (CC BY 4.0): the brief crops (scripts/landmarks/vdmey-hoofdweg-*-brief.md)
 * and 36 m crops per six panden (2025_09_25_07_44_15_00866, _00873, _00880, _00886, 2025_09_25_08_03_55_00463, _00468,
 * _00475, recording_2025-10-02_13-35-18_00776, 2025_09_25_08_03_55_00094, _00098, 2025_10_10_07_13_12_00058), 50 px/m:
 *  - per pand and storey three two-light windows in white frames (at 1/6, 3/6, 5/6 of the pand), four rows; brick courses
 *    under and over every row; two small square attic lights per pand under a toothed brick course and a thin zinc cap;
 *  - on every second party line (12 m apart) a door group: two double doors between pale stone posts under a flat concrete
 *    canopy, teal on the south stretch, black in the middle, yellow on the north (the doors carry stacked arrow cut-outs);
 *  - over every other door group the stair bay: the two windows beside the party line with their heads 0.25 m lower and a
 *    brick pier on the party line from the canopy to the attic, under a small cap;
 *  - the parapet rises from 15.1 m to 16.0 m over Hoofdweg 465-483 and to 16.5 m at the north end (3DBAG); the window rows
 *    rise 0.5 m over two stretches of it (crops _00880, _00886);
 *  - the set-back stretch (441-447): its rows 0.5 m higher, a stack of brick-parapet balconies on white slabs at each end;
 *  - the north corner (491-493, Erasmusgracht 17): a tower 2 m proud on the Hoofdweg with two windows a storey in brick
 *    surrounds, a cantilevered hood over the main front, a shop under a lilac surround; on the Erasmusgracht stepped towers to
 *    21.4 m with corbelled chimney hoods, balcony stacks, stone-framed windows and a shop.
 * The garden sides (no panorama reaches them) take the kit's inferred grid.
 */
const C = {brick: 'brick', band: 'greyBrick', sash: 'frame', canopy: 'concrete', post: 'stone', teal: 'green', yellow: 'ochre',
  black: 'bronze', zinc: 'copper', lilac: 'pink', flat: 'slate', glass: 'glass', dark: 'dark'} as const satisfies Record<string, Col>;
type Src = Shell & {complexRings: number[][][]; bagId: string; extraBagIds: string[]};
type Surf = {type: string; rings: number[][][]};
type Part = 'zuid' | 'noord';
type V3 = [number, number, number];
type Y2 = [number, number];

/** The Hoofdweg front line: a the south corner of no. 413, b the north end of no. 489 (233.8 m); s from a. */
const LINE = {a: [42.45, 115.34] as P2, b: [-29.17, -107.25] as P2};
const RANGE: Record<Part, Y2> = {zuid: [0, 108], noord: [108, 234.2]};
const PAND = 6;
/** Window rows (m over the pavement): the low rows, and the rows 0.5 m higher over the raised stretches and the recess. */
const LOW: Y2[] = [[0.35, 1.9], [3.45, 5.05], [6.5, 8.1], [9.55, 11.2]];
const HIGH: Y2[] = [[0.35, 1.9], [3.95, 5.55], [7.0, 8.6], [10.05, 11.7]];
const HIGH_AT: Y2[] = [[163.7, 180], [189.4, 211], [86, 106]];
const rowsAt = (s: number) => (HIGH_AT.some(([a, b]) => s >= a && s < b) ? HIGH : LOW);
/** Door groups on every second party line; the stair bays (pier, lowered pair) over these; the north end's single door. */
const DOORS = Array.from({length: 19}, (_, k) => 6 + 12 * k);
const STAIR = [6, 30, 54, 78, 114, 138, 162, 186, 210];
const doorColour = (p: number): Col => (p < 60 ? C.teal : p < 136 ? C.black : C.yellow);
/** The balcony stacks at the ends of the set-back stretch. */
const BALC: Y2[] = [[86.0, 89.9], [102.1, 106.0]];
const inBalc = (s: number) => BALC.some(([a, b]) => s > a - 0.3 && s < b + 0.3);

const WIN = (o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.17, edge: 0.07, bar: 0.05, frame: C.sash, cols: 2, ...o});
const WIN_W = 1.25;

const normalOf = (a: P2, b: P2): P2 => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };
const lenOf = (l: {a: P2; b: P2}) => Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]);
const unitOf = (l: {a: P2; b: P2}): P2 => { const L = lenOf(l); return [(l.b[0] - l.a[0]) / L, (l.b[1] - l.a[1]) / L]; };

type Piece = {s0: number; s1: number; top: number; off: number};
/** The shell wall pieces standing on a line (within `tol` of its plane, foot on the ground): extent along it, top, offset. */
function piecesOn(l: {a: P2; b: P2}, surfaces: Surf[], tol = 1.2): Piece[] {
  const n = normalOf(l.a, l.b), u = unitOf(l), L = lenOf(l), pcs: Piece[] = [];
  for (const sf of surfaces) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], os = r.map(p => (p[0] - l.a[0]) * n[0] + (p[2] - l.a[1]) * n[1]);
    if (os.some(o => Math.abs(o) > tol) || Math.max(...os) - Math.min(...os) > 0.1) continue;
    const ss = r.map(p => (p[0] - l.a[0]) * u[0] + (p[2] - l.a[1]) * u[1]), s0 = Math.max(-0.3, Math.min(...ss)), s1 = Math.min(L + 0.3, Math.max(...ss));
    if (s1 - s0 < 0.3 || Math.min(...r.map(p => p[1])) > 2) continue;
    pcs.push({s0, s1, top: Math.max(...r.map(p => p[1])), off: os.reduce((x, y) => x + y, 0) / os.length});
  }
  return pcs;
}
const covering = (pcs: Piece[], s: number) => pcs.filter(p => s >= p.s0 - 0.05 && s <= p.s1 + 0.05);
const eavesAt = (pcs: Piece[], s: number) => Math.max(0, ...covering(pcs, s).map(p => p.top));
/** the plane of the front at s: the deepest-reaching (largest) piece there */
const offAt = (pcs: Piece[], s: number) => { const c = covering(pcs, s).sort((x, y) => (y.s1 - y.s0) - (x.s1 - x.s0))[0]; return c ? c.off : 0; };
const onLine = (F: FR, l: {a: P2}, off = 0): FR => ({len: F.len, f: {...F.f, origin: [l.a[0] + F.f.n[0] * off, l.a[1] + F.f.n[1] * off]}});
const shifted = (F: FR, o: number): FR => ({len: F.len, f: {...F.f, origin: [F.f.origin[0] + F.f.n[0] * o, F.f.origin[1] + F.f.n[1] * o]}});
/** a quad seen from both sides */
const both = (b: BuildingTools, f: Frame, q: V3[], c: Col) => addPolys(b, f, [{pts: q}, {pts: [...q].reverse()}], c);

/** The openings of the Hoofdweg front within [s0, s1]: the window grid, the door groups, the recess's balcony windows. */
function hoofdwegWins(s0: number, s1: number, pcs: Piece[]): Win[] {
  const out: Win[] = [];
  for (let k = 0; k * PAND < 234; k++) for (const f of [1, 3, 5]) {
    const s = k * PAND + f;
    if (s < s0 || s >= s1 || inBalc(s)) continue;
    const rows = rowsAt(s), stair = STAIR.some(p => Math.abs(p - s) < 1.2), door = [...DOORS, 232.6].some(p => Math.abs(p - s) < 2.4);
    rows.forEach((y, i) => {
      if (i === 0 && door) return;
      // the stair bay's pair: heads 0.25 m lower
      const yy: Y2 = stair && i > 0 ? [y[0], y[1] - 0.25] : y;
      out.push({s, w: WIN_W, y: yy, o: WIN()});
    });
    // the attic lights: two per pand, either side of its middle (none on the south end's blank stack)
    if (f === 3) for (const e of [-1, 1]) {
      const a = s + e * 0.97, top = eavesAt(pcs, a);
      if (a < 2.4 || top < 14) continue;
      const y0 = top - (rowsAt(a) === HIGH ? 2.2 : 2.48);
      out.push({s: a, w: 0.72, y: [y0, y0 + 0.74], o: WIN({cols: 1, depth: 0.2, edge: 0.06})});
    }
  }
  // the door groups: two double doors between stone posts
  for (const p of DOORS) if (p > s0 && p < s1) for (const e of [-1, 1])
    out.push({s: p + e * 1.2, w: 1.5, y: [0.08, 2.15], o: {depth: 0.28, edge: 0.05, frame: C.sash, cols: 2, back: doorColour(p)}});
  if (232.6 > s0 && 232.6 < s1) out.push({s: 232.55, w: 1.75, y: [0.08, 2.15], o: {depth: 0.28, edge: 0.05, frame: C.sash, cols: 2, back: C.yellow}});
  // the set-back stretch: a window behind each balcony, the ground door beside the canopy
  for (const [a, b] of BALC) if (a < s1 && b > s0) {
    const s = a < 96 ? b - 1.0 : a + 1.0;
    for (const y of HIGH.slice(1)) out.push({s, w: 1.1, y, o: WIN()});
  }
  return out;
}

/** The door group's trim: the stone posts and the canopy; the arrow cut-outs on the leaves. */
function doorGroup(b: BuildingTools, F: FR, p: number, single = false) {
  const hw = single ? 1.2 : 2.25;
  for (const e of [-1, 1]) slab(b, F.f, p + e * hw, 0, 0.3, 2.2, 0.06, C.post, 0);
  if (!single) slab(b, F.f, p, 0, 0.55, 2.2, 0.06, C.post, 0);
  slab(b, F.f, p, 2.2, 2 * hw + 0.55, 0.22, 0.75, C.canopy, 0);
  // three arrow heads stacked on each leaf (the doors' cut-outs), on the door plane 0.28 m in
  const leaves = single ? [p - 0.43, p + 0.43] : [p - 1.57, p - 0.83, p + 0.83, p + 1.57];
  for (const t of leaves) for (const y of [0.55, 1.05, 1.55]) {
    const q: V3[] = [[t - 0.09, y, -0.265], [t + 0.09, y, -0.265], [t, y + 0.22, -0.265]];
    both(b, F.f, q, C.black);
  }
}
/** A run of brick course along the front (a ledge 4 cm proud), broken at the stair piers. */
function course(b: BuildingTools, F: FR, s0: number, s1: number, y: number, pcs: Piece[]) {
  const cuts = STAIR.filter(p => p > s0 && p < s1).sort((x, y2) => x - y2), runs: Y2[] = [];
  let at = s0;
  for (const p of cuts) { runs.push([at, p - 0.3]); at = p + 0.3; }
  runs.push([at, s1]);
  for (const [a, c] of runs) {
    // split at the pand seams so each piece sits on its own wall plane
    for (let t = a; t < c - 0.05;) {
      const e = Math.min(c, Math.floor(t / PAND + 1e-6) * PAND + PAND), o = offAt(pcs, (t + e) / 2);
      if (!inBalc((t + e) / 2) || o > -0.5) ledgeStrip(b, shifted(F, o).f, (t + e) / 2, y, e - t, 0.1, 0.045, C.band, 0);
      t = e;
    }
  }
}

function hoofdwegExtra(b: BuildingTools, F: FR, part: Part, pcs: Piece[]) {
  const [s0, s1] = RANGE[part];
  // the courses under and over each row, per stretch of one row height
  const cutsAt = [s0, ...HIGH_AT.flat().filter(v => v > s0 && v < s1), s1].sort((x, y) => x - y);
  for (let i = 0; i + 1 < cutsAt.length; i++) {
    const a = cutsAt[i], c = cutsAt[i + 1], rows = rowsAt((a + c) / 2);
    for (const [k, y] of rows.entries()) {
      if (k > 0) course(b, F, a, c, y[0] - 0.13, pcs);
      course(b, F, a, c, y[1] + 0.12, pcs);
    }
  }
  // the toothed course and the zinc cap under the parapet top, piece by piece
  for (const pc of pcs) {
    const a = Math.max(s0, pc.s0), c = Math.min(s1, pc.s1);
    if (c - a < 0.4 || pc.top < 14) continue;
    const G = shifted(F, pc.off), top = pc.top;
    ledgeStrip(b, G.f, (a + c) / 2, top - 0.98, c - a, 0.12, 0.07, C.band, 0);
    for (let t = a + 0.2; t < c - 0.1; t += 0.32) ledgeStrip(b, G.f, t, top - 0.82, 0.13, 0.4, 0.06, C.band, 0);
    boxBand(b, G, a, c, top - 0.04, top + 0.05, 0.05, C.zinc);
  }
  // the door groups and the stair piers
  for (const p of DOORS) {
    if (p <= s0 || p >= s1) continue;
    const G = shifted(F, offAt(pcs, p - 1.5));
    doorGroup(b, G, p);
    if (STAIR.includes(p)) {
      const top = eavesAt(pcs, p) - (rowsAt(p) === HIGH ? 1.75 : 2.05);
      slab(b, G.f, p, 2.42, 0.42, top - 2.42, 0.1, C.brick, 0);
      slab(b, G.f, p, top, 0.6, 0.14, 0.16, C.brick, 0);
    }
  }
  if (part === 'noord') doorGroup(b, shifted(F, offAt(pcs, 232)), 232.55, true);
  // the south end: the blank brick stack standing proud to its own top
  if (part === 'zuid') slab(b, F.f, 0.35, 11.6, 0.7, eavesAt(pcs, 1) + 1.0 - 11.6, 0.12, C.brick, 0);
  // the balcony stacks at the ends of the set-back stretch: brick parapets on white slabs, from the recessed wall to the line
  for (const [a, c] of BALC) {
    if (c < s0 || a > s1) continue;
    const back = -1.05;
    for (const y of HIGH.slice(1)) {
      const fl = y[0] - 1.25, G = shifted(F, back);
      slab(b, G.f, (a + c) / 2, fl - 0.2, c - a, 0.2, -back + 0.15, C.canopy, 0);
      slab(b, G.f, (a + c) / 2, fl, c - a, 1.1, 0.22, C.brick, -back - 0.07);
    }
  }
}

/** The north tower's Hoofdweg face (2 m proud, 4.9 m; crop w10-72): two windows a storey in brick surrounds, a door and a shop
 * under a lilac surround, the toothed course; the hood cantilevered south over the main front. */
const TOWER = {a: [0, 0] as P2, b: [0, 0] as P2};
function lineAt(s: number, off: number): P2 {
  const u = unitOf(LINE), n = normalOf(LINE.a, LINE.b);
  return [LINE.a[0] + u[0] * s + n[0] * off, LINE.a[1] + u[1] * s + n[1] * off];
}
TOWER.a = lineAt(234.0, 2.0); TOWER.b = lineAt(238.9, 2.0);
const TOWER_ROWS: Y2[] = [[4.1, 5.8], [7.1, 8.8], [10.1, 11.8]];
const PANE = (cols = 2, rows = 4) => WIN({cols, rows, depth: 0.2});
function towerWins(): Win[] {
  const out: Win[] = [];
  for (const s of [0.9, 3.6]) for (const y of TOWER_ROWS) out.push({s, w: 1.22, y, o: PANE()});
  out.push({s: 1.6, w: 1.0, y: [0.08, 2.2], o: {depth: 0.25, edge: 0.06, frame: C.sash, cols: 1, back: C.black}});
  out.push({s: 3.45, w: 1.5, y: [0.3, 2.4], o: {depth: 0.2, edge: 0.08, frame: C.sash, cols: 3, rows: 1, bars: [1.75], back: C.glass}});
  return out;
}
function towerExtra(b: BuildingTools, F: FR) {
  for (const s of [0.9, 3.6]) for (const y of TOWER_ROWS) {
    // the brick surround and the sill
    slab(b, F.f, s - 0.72, y[0] - 0.1, 0.14, y[1] - y[0] + 0.25, 0.06, C.brick, 0);
    slab(b, F.f, s + 0.72, y[0] - 0.1, 0.14, y[1] - y[0] + 0.25, 0.06, C.brick, 0);
    slab(b, F.f, s, y[1] + 0.05, 1.58, 0.12, 0.06, C.brick, 0);
    slab(b, F.f, s, y[0] - 0.18, 1.62, 0.1, 0.12, C.band, 0);
  }
  // the shop's lilac surround and the band over the ground storey
  slab(b, F.f, 3.45, 0.1, 0.22, 2.5, 0.08, C.lilac, 0);
  slab(b, F.f, 2.55, 0.1, 0.22, 2.5, 0.08, C.lilac, 0);
  slab(b, F.f, 3.0, 2.48, 1.6, 0.25, 0.1, C.lilac, 0);
  slab(b, F.f, 2.45, 2.75, 4.9, 0.12, 0.08, C.band, 0);
  ledgeStrip(b, F.f, 2.45, 14.62, 4.9, 0.12, 0.07, C.band, 0);
  for (let t = 0.2; t < 4.8; t += 0.32) ledgeStrip(b, F.f, t, 14.78, 0.13, 0.4, 0.06, C.band, 0);
  boxBand(b, F, 0, 4.9, 15.58, 15.67, 0.05, C.zinc);
  // the hood: a brick box on a white slab, cantilevered south from the tower over the main front (crop w10-72 thumb)
  slab(b, F.f, -1.3, 13.2, 2.6, 0.2, 1.0, C.canopy, -0.9);
  slab(b, F.f, -1.3, 13.4, 2.6, 1.2, 0.85, C.brick, -0.82);
}

/** The Erasmusgracht faces (crops w03-345, 13.2 m, and w04-342, 8.9 m; s from the east end, the Hoofdweg corner). */
const ERAS491 = {a: [-31.1, -113.25] as P2, b: [-43.81, -109.79] as P2};
const ERAS17 = {a: [-43.81, -109.79] as P2, b: [-52.33, -107.07] as P2};
/**
 * A balcony with a bowed front (gap round 37: the aimed views of w03-345 and w04-342 show both Erasmusgracht stacks with
 * rounded fronts, not square slabs): the white slab and the brick parapet follow one arc in plan, `dEnd` out of the wall at
 * the balcony's ends and `dMid` at its middle; the parapet is a 0.22 m band along the arc with short returns to the wall.
 */
function bowedBalcony(b: BuildingTools, f: Frame, t0: number, t1: number, fl: number, dEnd: number, dMid: number, park: number) {
  const tc = (t0 + t1) / 2, hw = (t1 - t0) / 2, N = 8;
  const arc = (inset: number): [number, number][] => Array.from({length: N + 1}, (_, k) => {
    const t = t0 + inset + (t1 - t0 - 2 * inset) * k / N, u = (t - tc) / hw;
    return [t, dEnd + (dMid - dEnd) * (1 - u * u) - inset];
  });
  // the slab: 0.2 m deep, its edge 2 cm past the parapet's face
  planPrism(b, f, [[t0, 0], ...arc(-0.02), [t1, 0]], fl - 0.2, 0.2, C.canopy);
  const th = 0.22, outer = arc(0), inner = arc(th).reverse();
  planPrism(b, f, [[t0, 0], ...outer, [t1, 0], [t1 - th, 0], ...inner, [t0 + th, 0]], fl, park, C.brick);
}
function eras491Wins(): Win[] {
  const out: Win[] = [];
  // the corner balcony stack: a door behind each balcony, the small top window
  for (const fl of [2.6, 5.7, 8.8]) { out.push({s: 0.85, w: 0.75, y: [fl + 0.15, fl + 2.15], o: WIN({cols: 1})}); out.push({s: 3.45, w: 0.85, y: [fl + 1.1, fl + 2.2], o: WIN({cols: 1})}); }
  out.push({s: 2.6, w: 1.8, y: [12.9, 14.3], o: WIN({cols: 2, rows: 1})});
  out.push({s: 2.65, w: 2.5, y: [0.2, 2.35], o: {depth: 0.22, edge: 0.08, frame: C.sash, cols: 3, bars: [1.95], back: C.glass}});
  // the tower piece: a wide window a storey
  for (const y of [[3.9, 5.4], [6.9, 8.5], [9.8, 11.4]] as Y2[]) out.push({s: 6.05, w: 2.3, y, o: WIN({cols: 3})});
  out.push({s: 5.95, w: 1.45, y: [0.2, 1.8], o: WIN()});
  // the stair-side piece: a pair a storey, two windows under a canopy in a stone surround
  for (const s of [9.3, 11.65]) {
    for (const y of [[4.0, 5.7], [7.1, 8.8], [10.2, 11.9]] as Y2[]) out.push({s, w: 1.85, y, o: WIN({cols: 2})});
    out.push({s, w: 1.4, y: [0.2, 1.85], o: WIN()});
  }
  return out;
}
function eras491Extra(b: BuildingTools, F: FR) {
  for (const fl of [2.6, 5.7, 8.8]) {
    bowedBalcony(b, F.f, 0, 4.5, fl, 1.0, 1.45, 1.2);
  }
  slab(b, F.f, 2.25, 2.35, 4.6, 0.2, 0.3, C.canopy, 0);
  for (const s of [9.3, 11.65]) for (const y of [4.0, 7.1, 10.2]) slab(b, F.f, s, y - 0.2, 2.0, 0.12, 0.1, C.band, 0);
  slab(b, F.f, 10.5, 0.0, 4.5, 2.2, 0.12, C.post, 0);
  slab(b, F.f, 10.5, 2.0, 4.7, 0.2, 0.6, C.canopy, 0);
}
function eras17Wins(): Win[] {
  const out: Win[] = [];
  for (const y of [[4.4, 6.4], [7.4, 9.4], [10.4, 12.4]] as Y2[]) out.push({s: 1.8, w: 2.4, y, o: WIN({cols: 3})});
  out.push({s: 2.6, w: 0.95, y: [13.5, 14.4], o: WIN({cols: 1})});
  out.push({s: 2.0, w: 2.3, y: [0.3, 1.9], o: WIN({cols: 3})});
  // the balcony stack: two doors behind each balcony
  for (const fl of [3.1, 6.2, 9.4]) for (const s of [4.3, 5.9]) out.push({s, w: 0.75, y: [fl + 0.15, fl + 2.1], o: WIN({cols: 1})});
  out.push({s: 5.55, w: 1.3, y: [0.3, 1.9], o: WIN()});
  // the stair: small pairs, the entrance
  for (const y of [3.0, 5.7, 8.3, 10.9]) out.push({s: 7.95, w: 1.5, y: [y, y + 0.5], o: WIN({cols: 2, edge: 0.05})});
  out.push({s: 7.95, w: 1.6, y: [0.08, 2.15], o: {depth: 0.28, edge: 0.05, frame: C.sash, cols: 2, back: C.black}});
  return out;
}
function eras17Extra(b: BuildingTools, F: FR) {
  // the stone-framed windows stand proud as boxes
  for (const y of [[4.4, 6.4], [7.4, 9.4], [10.4, 12.4]] as Y2[]) {
    for (const e of [-1, 1]) slab(b, F.f, 1.8 + e * 1.32, y[0] - 0.12, 0.24, y[1] - y[0] + 0.24, 0.32, C.post, 0);
    slab(b, F.f, 1.8, y[1], 2.88, 0.12, 0.32, C.post, 0);
    slab(b, F.f, 1.8, y[0] - 0.12, 2.88, 0.12, 0.32, C.post, 0);
  }
  for (const fl of [3.1, 6.2, 9.4]) {
    bowedBalcony(b, F.f, 3.2, 7.0, fl, 1.05, 1.5, 1.15);
  }
  slab(b, F.f, 7.95, 2.2, 1.9, 0.18, 0.5, C.canopy, 0);
}
/** The corbelled chimney hoods on the Erasmusgracht towers (crops w03-345, w04-342): a brick cap 0.35 m over its stack on
 * three white corbels on the street side. `t` the stack's centre along the face, `w`/`d` its plan along/across it, `back` its
 * front face (m out of the face, negative behind it), `y` the stack's top; `stack` the brick stack's height to build under it
 * (0: 3DBAG already stands it). */
function hood(b: BuildingTools, f: Frame, t: number, w: number, d: number, y: number, back: number, stack = 0) {
  if (stack > 0) slab(b, f, t, y - stack, w, stack, d, C.brick, back - d);
  slab(b, f, t, y - 0.45, w + 0.7, 0.75, d + 0.7, C.brick, back - d - 0.35);
  for (const k of [-1, 0, 1]) slab(b, f, t + k * w / 3, y - 0.8, 0.18, 0.35, 0.33, C.canopy, back);
}

function makeFront(tag: string, line: {a: P2; b: P2}, s: Y2, wins: Win[], extra: (b: BuildingTools, F: FR) => void): Front {
  return {tag, a: line.a, b: line.b, n: normalOf(line.a, line.b), ownEdge: true, segs: [{s, wins, bands: [[99, C.brick]]}], extra};
}

function build(b: BuildingTools, raw: Src, part: Part) {
  const dd = dropDoubledWalls(raw.surfaces as Surf[], raw.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const split = feet.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => dd.pands[i]));
  const src: Shell = {...raw, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};
  const pcs = piecesOn(LINE, src.surfaces as Surf[]);
  const [s0, s1] = RANGE[part];
  const fronts: Front[] = [makeFront(`hw-${part}`, LINE, [s0, s1], hoofdwegWins(s0, s1, pcs), (bb, F0) => hoofdwegExtra(bb, onLine(F0, LINE), part, pcs))];
  if (part === 'noord') {
    fronts.push(makeFront('hw-tower', TOWER, [0, 4.9], towerWins(), (bb, F0) => towerExtra(bb, onLine(F0, TOWER))));
    fronts.push(makeFront('er-491', ERAS491, [0, 13.2], eras491Wins(), (bb, F0) => eras491Extra(bb, onLine(F0, ERAS491))));
    fronts.push(makeFront('er-17', ERAS17, [0, 8.9], eras17Wins(), (bb, F0) => eras17Extra(bb, onLine(F0, ERAS17))));
  }
  buildHandBlock(b, {
    src, fronts, wall: C.brick, roof: C.flat, ledge: C.band, setbackAbove: 99, setbackColour: C.brick,
    storey: 3.05, firstSill: 3.45, gridWin: 1.2,
    gridDefaults: {depth: 0.16, edge: 0.06, frame: C.sash},
    // short pieces, the step walls between roof levels and the stacks over the parapet stay plain
    plain: w => w.len < 2.2 || w.yb > 2 || w.yt < 5,
  });
  if (part === 'noord') {
    // the hoods on the 21.4 m stack of no. 491 and on the 19.9 m tower of Erasmusgracht 17
    const F = onLine({len: 13.2, f: {origin: [0, 0], tangent: unitOf(ERAS491), n: normalOf(ERAS491.a, ERAS491.b)}}, ERAS491);
    hood(b, F.f, 10.05, 4.6, 2.5, 21.4, 0.05);
    const G = onLine({len: 8.9, f: {origin: [0, 0], tangent: unitOf(ERAS17), n: normalOf(ERAS17.a, ERAS17.b)}}, ERAS17);
    hood(b, G.f, 1.65, 2.5, 1.3, 20.9, 0.05, 1.3);
  }
  flushFaces(b);
}

export const VDMEY_IDS = ['vdmey-hoofdweg-zuid', 'vdmey-hoofdweg-noord'] as const;
const SOURCES: Record<(typeof VDMEY_IDS)[number], [unknown, Part]> = {
  'vdmey-hoofdweg-zuid': [zuidSource, 'zuid'], 'vdmey-hoofdweg-noord': [noordSource, 'noord'],
};
export const buildVdMey = (id: string) => (_w: number, _d: number, b: BuildingTools) => {
  const [s, p] = SOURCES[id as (typeof VDMEY_IDS)[number]];
  build(b, s as Src, p);
};
