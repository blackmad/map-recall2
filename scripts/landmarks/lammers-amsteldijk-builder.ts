import type {BuildingTools} from './cultural-builders';
import {ledgeStrip, roofHeightAt, slab} from './nearbar-kit';
import {face, flushFaces, geom, opening, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, type Front, type P2, type Win} from './hand-block-kit';
import type {Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls, toRing} from './multi-pand-shell-prepare';
import {dropDoubledWalls} from './leliman-tugela-builder';
import noordSource from './lammers-amsteldijk-noord-footprints.json';
import zuidSource from './lammers-amsteldijk-zuid-footprints.json';

/**
 * Th.J. Lammers' 1921-23 housing for the Coöperatieve Bouwvereeniging Eigen Hulp on the Amsteldijk (Rivierenbuurt, Plan Zuid;
 * ordekaart object 11070, orde 1, gemeentelijk monument 222244, 20 BAG panden). One 200 m row on the river between the Amstelkade
 * and the Uithoornstraat, two models on the whole row's frame (block-complex-prepare --complex --surface-pand --party=shell
 * --foot-to-ground), split at the middle (BAG addresses):
 *  - lammers-amsteldijk-noord: Amstelkade 1-2 and Amsteldijk 108-115 (10 panden);
 *  - lammers-amsteldijk-zuid: Amsteldijk 116-123 and Uithoornstraat 2A-4 (10 panden).
 * The Amsteldijk front is two modules alternating on the party lines (every house is half of each), read off the rectified
 * Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/lammers-amsteldijk-*-brief.md (50 px per metre):
 *  - A, the stair module (14.8 m, set back; crop lammers-amsteldijk-zuid w01-78): a brick stair rising in a stepped pyramid to
 *    the double door of two houses in a recess, a white shield light with the house number either side, single side doors
 *    under transom lights, two windows per upper storey in the middle and a stack of two concrete balconies on corbels at each
 *    end over a ground window; a toothed red brick frieze under the roof and brick piers rising over it at the ends;
 *  - B, the bay module (8.9 m, 1.3 m forward; crop lammers-amsteldijk-noord w14-78): two canted bays through both upper
 *    storeys, three-light windows on the front facet and a light on each cheek, over two window pairs split by a stone pier;
 *    ribbed brick courses under the roof between and beside the bays.
 * Yellow-brown brick over a red brick ground storey; the four-storey corner panden at both ends are red brick with storey
 * courses and canted and rounded bays (3DBAG's facets), drawn on their storey pitch (lammers-amsteldijk-noord w04-348,
 * lammers-amsteldijk-zuid w05-168). Walls no crop reaches (the garden side) take the storey rows on an even pitch.
 */
const C = {brick: 'brick', red: 'greyBrick', frieze: 'bronze', frame: 'frame', stone: 'stone', concrete: 'concrete', door: 'red',
  roof: 'slate', glass: 'glass', dark: 'dark'} as const satisfies Record<string, Col>;
type Src = Shell & {bagId: string; extraBagIds: string[]; surfacePand: number[]; complexRings: number[][][]};
type Surf = {type: string; rings: number[][][]};
type Row = [number, number];
/** The red brick panden (the crops lammers-amsteldijk-noord w04-348 / w17-77 / w29-347, lammers-amsteldijk-zuid w05-168). */
const RED_PANDEN = new Set(['0363100012107256', '0363100012145966', '0363100012076326']);

/** The red ground storey under the yellow-brown brick (the crops: the change at 2.9 m). */
const GROUND = 2.9;
const BANDS: [number, Col][] = [[GROUND, C.red], [99, C.brick]];
const WIN = (o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.05, frame: C.frame, ...o});
/** A light with a top light (the crops: the top light about a quarter of the window). */
const TOP = (h: number, cols = 2, o: Partial<OpenOpts> = {}) => WIN({cols, bars: [h * 0.76], ...o});
const DOOR = (cols: number[] = []): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.07, frame: C.frame, back: C.door, colsAt: cols});

/** Module A rows (zuid w01-78, pavement at the crop's py 775). */
const A_S1: Row = [3.95, 5.5], A_S2: Row = [7.15, 8.6];
const STACK = {s: 2.1, w: 2.7, out: 0.75, g: [0.75, 2.7] as Row, s1: [4.05, 6.05] as Row, s2: [7.4, 9.1] as Row, bal: [[3.0, 1.0], [6.4, 0.95]] as [number, number][]};
/** Module B rows (noord w14-78). */
const B_S1: Row = [3.85, 6.3], B_S2: Row = [7.05, 9.55], B_G: Row = [0.7, 2.7];
const BAY = {off: 1.95, front: 1.7, out: 0.5, y0: 2.95};

/** A street run; `topAt(s)` the wall top at s along it (a run may join a three-storey and a four-storey pand). */
type Run = {kind: 'A' | 'B' | 'E'; a: P2; b: P2; n: P2; len: number; topAt: (s: number) => number};
/** The fourth storey of a corner pand's half module (noord w21-78: windows and a third balcony at 10.3-12.1 m). */
const S3: Row = [10.3, 12.1];
const tallAt = (top: number) => top > 12.5;

/** The roof height just behind a point of a front. */
function roofBehind(src: Shell, F: FR, s: number, dflt: number): number {
  const x = F.f.origin[0] + F.f.tangent[0] * s, z = F.f.origin[1] + F.f.tangent[1] * s;
  for (const o of [0.3, 0.6, 1.0, 1.5]) { const y = roofHeightAt(src.surfaces as never, x - F.f.n[0] * o, z - F.f.n[1] * o); if (y !== null) return y; }
  return dflt;
}

/** A planar polygon (world points) with its winding turned to face `want`. */
function polyFacing(pts: [number, number, number][], want: [number, number, number]): number[] {
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], c = pts[(i + 1) % pts.length];
    nx += (a[1] - c[1]) * (a[2] + c[2]); ny += (a[2] - c[2]) * (a[0] + c[0]); nz += (a[0] - c[0]) * (a[1] + c[1]);
  }
  const v = nx * want[0] + ny * want[1] + nz * want[2] >= 0 ? pts : [...pts].reverse();
  const out: number[] = [];
  for (let i = 1; i + 1 < v.length; i++) out.push(...v[0], ...v[i], ...v[i + 1]);
  return out;
}
const world = (F: FR, t: number, y: number, o: number): [number, number, number] =>
  [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, y, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o];

/** A canted bay on F centred at s: front facet `w`, cheeks at 45 deg `o` deep, from y0 to y1, windows per facet, a flat cap. */
function cantedBay(b: BuildingTools, F: FR, s: number, w: number, o: number, y0: number, y1: number) {
  const plan: P2[] = [[s - w / 2 - o, 0], [s - w / 2, o], [s + w / 2, o], [s + w / 2 + o, 0]];
  for (let k = 0; k < 3; k++) {
    const p = plan[k], q = plan[k + 1];
    const A = world(F, p[0], 0, p[1]), Q = world(F, q[0], 0, q[1]);
    const len = Math.hypot(Q[0] - A[0], Q[2] - A[2]), tx = (Q[0] - A[0]) / len, tz = (Q[2] - A[2]) / len;
    const fr: FR = {f: {origin: [A[0], A[2]], tangent: [tx, tz], n: [-tz, tx]}, len};
    const fc = face(fr, y0, y1, C.brick);
    for (const y of [B_S1, B_S2]) {
      if (y[1] > y1 - 0.3) continue;
      const h = y[1] - y[0];
      if (k === 1) opening(b, fc, len / 2, y[0], w - 0.2, h, TOP(h, 3));
      else opening(b, fc, len / 2, y[0], len - 0.2, h, TOP(h, 1));
    }
  }
  const ring = plan.map(p => world(F, p[0], 0, p[1]));
  const at = (y: number) => ring.map(p => [p[0], y, p[2]] as [number, number, number]);
  b.add(geom([...polyFacing(at(y0), [0, -1, 0]), ...polyFacing(at(y1), [0, 1, 0])]), C.brick);
}

/** The toothed red frieze under the roof (A): a band and teeth hanging from it every ~0.33 m (the crops: 45 teeth on 14.8 m). */
function frieze(b: BuildingTools, src: Shell, F: FR, t0: number, t1: number) {
  const n = Math.max(1, Math.round((t1 - t0) / 0.33)), p = (t1 - t0) / n;
  for (let k = 0; k < n; k++) {
    const s = t0 + p * (k + 0.5), top = roofBehind(src, F, s, 11.1);
    ledgeStrip(b, F.f, s, top - 0.48, p + 0.002, 0.2, 0.06, C.frieze);
    ledgeStrip(b, F.f, s, top - 0.74, 0.14, 0.26, 0.08, C.frieze);
  }
}

function moduleA(len: number, src: Shell, topAt: (s: number) => number): {wins: Win[]; dress: (b: BuildingTools, F: FR) => void} {
  const c = len / 2, wins: Win[] = [];
  const stacks = [STACK.s, len - STACK.s];
  for (const s of stacks) {
    wins.push({s, w: 1.75, y: STACK.g, o: TOP(STACK.g[1] - STACK.g[0])});
    for (const y of [STACK.s1, STACK.s2, ...(tallAt(topAt(s)) ? [S3] : [])]) wins.push({s, w: 1.55, y, o: TOP(y[1] - y[0])});
  }
  for (const s of [c - 1.1, c + 1.1]) for (const y of [A_S1, A_S2, ...(tallAt(topAt(s)) ? [S3] : [])]) wins.push({s, w: 1.4, y, o: TOP(y[1] - y[0])});
  for (const s of [c - 2.85, c + 2.85]) {
    wins.push({s, w: 0.95, y: [0.25, 2.3], o: DOOR()});
    wins.push({s, w: 1.15, y: [2.4, 2.85], o: WIN({cols: 2})});
  }
  for (const s of [c - 1.75, c + 1.75]) wins.push({s, w: 0.42, y: [1.9, 2.85], o: WIN({depth: 0.1, cols: 1})});
  wins.push({s: c, w: 2.0, y: [1.2, 2.85], o: {...DOOR([0.85, 1.15]), depth: 0.5}});
  const dress = (b: BuildingTools, F: FR) => {
    // the stacked balconies: solid concrete parapets on two corbels each
    for (const s of stacks) for (const [y, h] of [...STACK.bal, ...(tallAt(topAt(s)) ? [[9.7, 0.95] as [number, number]] : [])]) {
      slab(b, F.f, s, y, STACK.w, h, STACK.out, C.concrete, 0);
      for (const d of [-1.0, 1.0]) slab(b, F.f, s + d, y - 0.45, 0.24, 0.45, STACK.out - 0.12, C.concrete, 0);
    }
    // the stair: a stepped brick pyramid up to the door recess
    for (let k = 0; k < 6; k++) slab(b, F.f, c, k * 0.2, 4.4 - k * 0.55, 0.2, 1.6 - k * 0.24, C.red, 0);
    // stone sills under the shield lights
    for (const s of [c - 1.75, c + 1.75]) slab(b, F.f, s, 1.78, 0.5, 0.12, 0.08, C.stone, 0);
    // the piers at the module's ends rising over the frieze, with two blocks on top
    for (const s of [0.3, len - 0.3]) {
      if (tallAt(topAt(s))) continue;
      const top = roofBehind(src, F, s, 11.1);
      slab(b, F.f, s, GROUND, 0.6, top + 0.75 - GROUND, 0.16, C.brick, 0);
      for (const d of [-0.16, 0.16]) slab(b, F.f, s + d, top + 0.75, 0.2, 0.2, 0.2, C.brick, 0);
    }
    // the frieze runs under the three-storey roof only (the corner panden carry a fourth storey instead)
    const spans: [number, number][] = [];
    for (let t = 0.65; t < len - 0.65; t += 0.1) {
      if (tallAt(topAt(t + 0.05))) continue;
      const last = spans.at(-1);
      if (last && Math.abs(last[1] - t) < 1e-6) last[1] = Math.min(t + 0.1, len - 0.65); else spans.push([t, Math.min(t + 0.1, len - 0.65)]);
    }
    for (const [t0, t1] of spans) if (t1 - t0 > 0.5) frieze(b, src, F, t0, t1);
  };
  return {wins, dress};
}

/**
 * E, the end-street stair module of the four-storey yellow panden (Amstelkade 1, Uithoornstraat 2A-4; crops
 * lammers-amsteldijk-noord w08-348, lammers-amsteldijk-zuid w08-168): the stair, door recess, shield lights and side doors of A
 * without the balcony stacks, a ground window at each end and four windows on each of the three upper storeys.
 */
function moduleE(len: number): {wins: Win[]; dress: (b: BuildingTools, F: FR) => void} {
  const c = len / 2, wins: Win[] = [];
  for (const s of [1.4, len - 1.4]) wins.push({s, w: 1.75, y: STACK.g, o: TOP(STACK.g[1] - STACK.g[0])});
  for (const s of [1.4, c - 1.1, c + 1.1, len - 1.4]) for (const y of [A_S1, A_S2, S3]) wins.push({s, w: 1.4, y, o: TOP(y[1] - y[0])});
  for (const s of [c - 2.85, c + 2.85]) {
    wins.push({s, w: 0.95, y: [0.25, 2.3], o: DOOR()});
    wins.push({s, w: 1.15, y: [2.4, 2.85], o: WIN({cols: 2})});
  }
  for (const s of [c - 1.75, c + 1.75]) wins.push({s, w: 0.42, y: [1.9, 2.85], o: WIN({depth: 0.1, cols: 1})});
  wins.push({s: c, w: 2.0, y: [1.2, 2.85], o: {...DOOR([0.85, 1.15]), depth: 0.5}});
  const dress = (b: BuildingTools, F: FR) => {
    for (let k = 0; k < 6; k++) slab(b, F.f, c, k * 0.2, 4.4 - k * 0.55, 0.2, 1.6 - k * 0.24, C.red, 0);
    for (const s of [c - 1.75, c + 1.75]) slab(b, F.f, s, 1.78, 0.5, 0.12, 0.08, C.stone, 0);
  };
  return {wins, dress};
}

function moduleB(len: number, src: Shell, _topAt: (s: number) => number): {wins: Win[]; dress: (b: BuildingTools, F: FR) => void} {
  const c = len / 2, bays = [c - BAY.off, c + BAY.off], wins: Win[] = [];
  for (const s of bays) for (const d of [-0.68, 0.68]) wins.push({s: s + d, w: 1.1, y: B_G, o: TOP(B_G[1] - B_G[0])});
  const dress = (b: BuildingTools, F: FR) => {
    for (const s of bays) {
      const top = roofBehind(src, F, s, 11.0);
      cantedBay(b, F, s, BAY.front, BAY.out, BAY.y0, top - 0.02);
      // the stone pier between the ground pair, the lintel over it and the console under the bay
      slab(b, F.f, s, B_G[0], 0.24, B_G[1] - B_G[0], 0.06, C.stone, 0);
      slab(b, F.f, s, B_G[1] + 0.02, 2.9, 0.14, 0.06, C.stone, 0);
      slab(b, F.f, s, 2.35, 0.36, 0.6, 0.32, C.stone, 0);
    }
    // ribbed brick courses under the roof beside and between the bays
    for (const s of [0.45, c, len - 0.45]) {
      const top = roofBehind(src, F, s, 11.0);
      for (let k = 0; k < 4; k++) slab(b, F.f, s, top - 1.35 + k * 0.28, 0.85, 0.1, 0.07, C.brick, 0);
    }
  };
  return {wins, dress};
}

/**
 * The street runs of the yellow-brown three-storey panden: ground-standing walls 8.8-11.5 m tall facing the Amsteldijk
 * (77 deg) or the end streets, coplanar (0.25 m) and touching, joined; a run of 13.5-16 m is module A, 8.4-9.6 m module B.
 */
function findRuns(surfs: Surf[], redAt: (x: number, z: number) => boolean): Run[] {
  type W = {n: P2; off: number; t0: number; t1: number; top: number; end: boolean; red: boolean};
  const ws: W[] = [];
  for (const s of surfs) {
    if (s.type !== 'WallSurface') continue;
    const r = s.rings[0], ys = r.map(p => p[1]);
    if (Math.min(...ys) > 0.3 || Math.max(...ys) < 8.8 || Math.max(...ys) > 15.2) continue;
    let nx = 0, nz = 0;
    for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; nx += (p[1] - q[1]) * (p[2] + q[2]); nz += (p[0] - q[0]) * (p[1] + q[1]); }
    const L = Math.hypot(nx, nz); if (L < 1e-6) continue;
    const n: P2 = [nx / L, nz / L], brg = (Math.atan2(n[0], -n[1]) * 180 / Math.PI + 360) % 360;
    const end = Math.abs(((brg - 167 + 540) % 360) - 180) < 14 || Math.abs(((brg - 347 + 540) % 360) - 180) < 14;
    if (Math.abs(((brg - 77 + 540) % 360) - 180) > 14 && !end) continue;
    const u: P2 = [n[1], -n[0]], ts = r.map(p => p[0] * u[0] + p[2] * u[1]);
    const t0 = Math.min(...ts), t1 = Math.max(...ts);
    if (t1 - t0 < 3) continue;
    const off = r[0][0] * n[0] + r[0][2] * n[1];
    const mx = r.reduce((a, p) => a + p[0], 0) / r.length, mz = r.reduce((a, p) => a + p[2], 0) / r.length;
    ws.push({n, off, t0, t1, top: Math.max(...ys), end, red: redAt(mx, mz)});
  }
  ws.sort((p, q) => p.t0 - q.t0);
  const groups: W[][] = [];
  for (const w of ws) {
    const g = groups.find(g => Math.abs(g[0].off - w.off) < 0.25 && g.some(x => Math.abs(x.t1 - w.t0) < 0.3 || Math.abs(w.t1 - x.t0) < 0.3));
    if (g) g.push(w); else groups.push([w]);
  }
  const runs: Run[] = [];
  for (const g of groups) {
    const n = g[0].n, u: P2 = [n[1], -n[0]], t0 = Math.min(...g.map(w => w.t0)), t1 = Math.max(...g.map(w => w.t1)), len = t1 - t0;
    const off = g.reduce((s, w) => s + w.off * (w.t1 - w.t0), 0) / g.reduce((s, w) => s + (w.t1 - w.t0), 0);
    const kind = g[0].end ? (len > 10.5 && len < 12.8 && g.every(w => !w.red && tallAt(w.top)) ? 'E' : null)
      : len > 13.5 && len < 16 ? 'A' : len > 8.4 && len < 9.6 ? 'B' : null;
    if (!kind) continue;
    const pt = (t: number): P2 => [u[0] * t + n[0] * off, u[1] * t + n[1] * off];
    // no run of corner panden alone: a module needs a three-storey pand in it
    if (kind !== 'E' && g.every(w => tallAt(w.top))) continue;
    const topAt = (s: number) => g.find(w => s + t0 >= w.t0 - 0.05 && s + t0 <= w.t1 + 0.05)?.top ?? 11;
    runs.push({kind, a: pt(t0), b: pt(t1), n, len, topAt});
  }
  return runs;
}

function build(b: BuildingTools, raw: Src) {
  const dd = dropDoubledWalls(raw.surfaces as Surf[], raw.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const split = feet.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => dd.pands[i]));
  const src: Shell = {...raw, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf, 0.2) as never) as never};
  // the red brick corner panden on the river (Amsteldijk 108 and 123, the rounded corners) and Amstelkade 2; every other
  // pand is yellow-brown over the red ground storey, three storeys or four (Amstelkade 1, Uithoornstraat 2A-4)
  const ids = [raw.bagId, ...raw.extraBagIds];
  const redAt = (x: number, z: number) => {
    let best = 0, d = Infinity;
    raw.nativeRings.forEach((r, i) => { const e = toRing(r, x, z); if (e < d) { d = e; best = i; } });
    return RED_PANDEN.has(String(ids[best]).replace('NL.IMBAG.Pand.', ''));
  };
  const runs = findRuns(src.surfaces as unknown as Surf[], redAt);
  const fronts: Front[] = runs.map((R, i) => {
    const m = R.kind === 'A' ? moduleA(R.len, src, R.topAt) : R.kind === 'B' ? moduleB(R.len, src, R.topAt) : moduleE(R.len);
    return {tag: `${R.kind}${i}`, a: R.a, b: R.b, n: R.n, segs: [{s: [0, R.len], bands: BANDS, wins: m.wins}], extra: m.dress};
  });
  // a wall on two panden's outlines is a party wall inside the row: plain
  const rings = raw.complexRings;
  const party = (x: number, z: number) => rings.filter(r => toRing(r, x, z) < 0.3).length > 1;
  const low = (top: number) => top < 12.5;
  const rows = (top: number, len: number) => {
    const ys: Row[] = low(top) ? [[0.8, 2.6], A_S1, A_S2] : [[0.6, 2.6], [3.7, 5.8], [7.0, 9.1], [10.3, 12.2]];
    const fit = ys.filter(y => y[1] + 0.8 < top);
    if (len < 1.3) return fit.filter(y => y[0] > 1).map(y => ({y, pitch: len, w: len - 0.22, o: WIN({cols: 1})}));
    return fit.map(y => ({y, pitch: low(top) ? 2.8 : 2.6, w: low(top) ? 1.4 : 1.9, o: TOP(y[1] - y[0])}));
  };
  // the red corner panden's storey courses (the crops: a proud course at every floor)
  const courses = (top: number) => [GROUND, 6.15, 9.45, 12.5].filter(y => y < top - 0.6);
  buildHandBlock(b, {
    src, fronts, wall: C.brick, roof: C.roof, ledge: C.stone, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    wallFor: w => (redAt(w.cx, w.cz) ? C.red : C.brick),
    zoned: w => {
      if (!(w.yt - w.yb > 8 && w.len > 0.9 && w.yb < 1)) return null;
      const red = redAt(w.cx, w.cz);
      return {bands: red ? [[99, C.red]] : BANDS, rows: rows(w.yt, w.len),
        extra: (bb, F) => { if (red) for (const y of courses(w.yt)) ledgeStrip(bb, F.f, F.len / 2, y, F.len, 0.14, 0.05, C.red); }};
    },
    plain: w => w.yt - w.yb < 2.6 || w.len < 0.9 || party(w.cx, w.cz),
  });
  flushFaces(b);
}

const SOURCES: Record<string, unknown> = {'lammers-amsteldijk-noord': noordSource, 'lammers-amsteldijk-zuid': zuidSource};
export const LAMMERS_IDS = ['lammers-amsteldijk-noord', 'lammers-amsteldijk-zuid'] as const;
export const buildLammers = (id: string) => (_w: number, _d: number, b: BuildingTools) => build(b, SOURCES[id] as Src);
