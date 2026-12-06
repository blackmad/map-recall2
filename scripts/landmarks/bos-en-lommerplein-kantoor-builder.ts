/**
 * The office over the A10 at Bos en Lommerplein (Bos en Lommerplein 281-307; pand 0363100012084286, BAG 2004, offices): built on
 * the deck over the sunken A10-West ring road (the "overbouwing" of the ring at the plein). A curved six-storey slab bridges the
 * motorway cutting, carried by a pale-blue steel truss that stands in front of its south face; a 50 m tower of dark brick with
 * grey-framed ribbon windows rises at its east end over the plein, with a glazed ground floor all round.
 *
 *  slab   ribbon windows storey by storey between light grey spandrels, a glazed ground floor, a set-back top storey; on the south
 *         face (seen from the ring road) the truss: bottom chord over the ground floor, top chord under the set-back storey,
 *         verticals and alternating diagonals, square steel sections, pale blue;
 *  tower  dark grey-brown brick, one long grey-framed ribbon window per storey on every face, glazed ground floor.
 *
 * Sources: landmark-brief crops (artifacts/landmark-briefs/bos-en-lommerplein-kantoor, Gemeente Amsterdam panoramas CC BY 4.0):
 * w01-195 (recording_2024-12-23_09-14-39_09395, from the ring road: the truss, the glazed ground floor over the motorway portal),
 * w02-14 and w03-15 (recording_2025-06-17_08-04-10_01500/_01491, the plein front), w07-270 and w08-342 (_01483/_01505, the tower).
 * BAG year and use from BAG (CC0); the deck over the A10-West from the 2002 evaluation of the overbouwing quoted in
 * https://frw.studenttheses.ub.rug.nl/978/2/05021bijl.pdf. Shell: 3DBAG LoD2.2 (CC BY 4.0).
 *
 * Native frame: x east, z south, metres from the BAG ring vertex average; y up from the 3DBAG ground (the plein).
 */
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {mergePlaneWalls, type Surf} from './canal-front-kit';
import {cut, PLANE_TOL, Soup, type Col, type Face, type Src, type Win} from './ijdock-builder';
import {inOneWall} from './ijdock-wonen-builder';
import {wallPlanes} from './volewijkshof-builder';
import type {Frame} from './nearbar-kit';
import source from './bos-en-lommerplein-kantoor-footprints.json';

const SRC = source as unknown as Src;
/** The tower stands east of x = 25.5 (its west face at x 26-30). */
export const TOWER_X = 25.5;
/** Floor levels: a 4.5 m ground floor, then 3.6 m storeys (w01-195: five office storeys under the set-back top on the slab). */
export const GROUND = 4.5, STOREY = 3.6;

const centroid = (r: number[][]) => [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[2], 0) / r.length];
const isTower = (x: Surf) => centroid(x.rings[0])[0] > TOWER_X;

/** Ribbon windows: per storey a run of bays (about 5.4 m, three 1.8 m lights by the frame's mullions) across the wall with
 *  0.2 m piers, so each bay can sit inside one 3DBAG wall piece; a taller glazed ground floor. */
export function ribbons(len: number, low: number, top: number, tower: boolean): Win[] {
  const out: Win[] = [];
  if (len < 3) return out;
  const n = Math.max(1, Math.round((len - 1.4) / 5.4)), w = (len - 1.4) / n;
  const row = (y0: number, y1: number) => { for (let k = 0; k < n; k++) out.push({t0: 0.7 + w * k + 0.1, t1: 0.7 + w * (k + 1) - 0.1, y0, y1, frame: true}); };
  if (low < 0.5) row(0.3, GROUND - 0.4);
  // the set-back top storey (23.4-27 m on the slab): one ribbon
  if (low > 5 && top - low > 2.8 && top - low < 5) row(low + 0.6, top - 0.7);
  for (let f = GROUND; f + 2.4 <= top - 0.4; f += STOREY) {
    if (f < low + 0.3) continue;
    row(f + (tower ? 1.0 : 0.9), f + (tower ? 2.6 : 2.8));
  }
  return out;
}

/** A square steel bar between two points of a face (t, y), `o0`..`o1` in front of the plane, `w` wide. */
function bar(s: Soup, F: Frame, a: [number, number], b: [number, number], w: number, o0: number, o1: number, c: Col) {
  const dt = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dt, dy), nt = -dy / L * w / 2, ny = dt / L * w / 2;
  const P = (t: number, y: number, o: number) => [F.origin[0] + F.tangent[0] * t + F.n[0] * o, y, F.origin[1] + F.tangent[1] * t + F.n[1] * o];
  const q = [[a[0] + nt, a[1] + ny], [b[0] + nt, b[1] + ny], [b[0] - nt, b[1] - ny], [a[0] - nt, a[1] - ny]];
  const quad = (p0: number[], p1: number[], p2: number[], p3: number[]) => { s.tri(c, p0, p1, p2); s.tri(c, p0, p2, p3); };
  quad(P(q[0][0], q[0][1], o1), P(q[3][0], q[3][1], o1), P(q[2][0], q[2][1], o1), P(q[1][0], q[1][1], o1)); // front
  quad(P(q[0][0], q[0][1], o0), P(q[1][0], q[1][1], o0), P(q[2][0], q[2][1], o0), P(q[3][0], q[3][1], o0)); // back, in the wall: a closed bar
  for (let i = 0; i < 4; i++) {
    const u = q[i], v = q[(i + 1) % 4];
    quad(P(u[0], u[1], o0), P(u[0], u[1], o1), P(v[0], v[1], o1), P(v[0], v[1], o0));
  }
}

/** Truss panels over the slab's straight south wall (w01-195: about 4 m a panel, diagonals alternating panel by panel). */
export const TRUSS_PANELS = 12;
/** The truss on the slab's south face: chords at 4.6 and 22.8 m, verticals and alternating (Warren) diagonals, standing on the wall. */
export function trussNodes(t0: number, t1: number, panels = TRUSS_PANELS): {bars: [[number, number], [number, number]][]} {
  const yb = GROUND + 0.1, yt = 22.8, w = (t1 - t0) / panels, bars: [[number, number], [number, number]][] = [];
  bars.push([[t0, yb], [t1, yb]], [[t0, yt], [t1, yt]]);
  for (let k = 0; k <= panels; k++) bars.push([[t0 + w * k, yb], [t0 + w * k, yt]]);
  for (let k = 0; k < panels; k++) {
    const a = t0 + w * k, b = a + w;
    bars.push(k % 2 ? [[a, yt], [b, yb]] : [[a, yb], [b, yt]]);
  }
  return {bars};
}

/** The truss face's ribbons: two bays per truss panel, with a 0.9 m pier behind each truss post so no window frame hides behind one. */
export function trussRibbons(s0: number, s1: number, top: number, panels = TRUSS_PANELS): Win[] {
  const out: Win[] = [], t0 = s0 + 0.6, w = (s1 - s0 - 1.2) / panels;
  const rows: [number, number][] = [[0.3, GROUND - 0.4]];
  for (let f = GROUND; f + 2.4 <= top - 0.4; f += STOREY) rows.push([f + 0.9, f + 2.8]);
  for (const [y0, y1] of rows) for (let k = 0; k < panels; k++) {
    const a = t0 + w * k + 0.45, b = t0 + w * (k + 1) - 0.45, m = (a + b) / 2;
    out.push({t0: a, t1: m - 0.1, y0, y1, frame: true}, {t0: m + 0.1, t1: b, y0, y1, frame: true});
  }
  return out;
}

/** The t-range on `f` of the full-height slab walls standing in its plane (within 5 cm), or null. */
function slabSpan(surfaces: Surf[], f: Face): [number, number] | null {
  let lo = Infinity, hi = -Infinity;
  for (const x of surfaces) {
    if (x.type !== 'WallSurface') continue;
    const r = x.rings[0], ys = r.map(p => p[1]);
    if (Math.min(...ys) > 0.5 || Math.max(...ys) > 30 || Math.max(...ys) < 20) continue;
    const os = r.map(p => (p[0] - f.F.origin[0]) * f.F.n[0] + (p[2] - f.F.origin[1]) * f.F.n[1]);
    if (Math.max(...os.map(Math.abs)) > 0.05) continue;
    for (const p of r) { const t = (p[0] - f.F.origin[0]) * f.F.tangent[0] + (p[2] - f.F.origin[1]) * f.F.tangent[1]; lo = Math.min(lo, t); hi = Math.max(hi, t); }
  }
  return hi > lo ? [lo, hi] : null;
}

const bearing = (f: Face) => (Math.atan2(f.F.n[0], -f.F.n[1]) * 180 / Math.PI + 360) % 360;

export function buildBosEnLommerpleinKantoor(_w: number, _d: number, b: BuildingTools) {
  const s = new Soup();
  let surfaces: Surf[] = (SRC.surfaces as unknown as Surf[]).filter(x => x.type !== 'GroundSurface');
  const fs: Face[] = wallPlanes(surfaces).filter(f => f.len >= 2.5 && f.top - f.low >= 2.5);
  // merge coplanar pieces within the slab and within the tower, never across them
  const slab = surfaces.filter(x => !(x.type === 'WallSurface' && isTower(x))), tower = surfaces.filter(x => x.type === 'WallSurface' && isTower(x));
  const TOWER = new WeakSet<Surf>();
  let a = slab, c = tower;
  if (process.env.BEL_MERGE) for (const f of fs) { a = mergePlaneWalls(a, f.F, {planeTol: PLANE_TOL}); c = mergePlaneWalls(c, f.F, {planeTol: PLANE_TOL}); }
  for (const x of c) TOWER.add(x);
  surfaces = [...a, ...c];
  const colour = (x: Surf): Col => TOWER.has(x) || (x.type === 'WallSurface' && isTower(x)) ? 'greyBrick' : 'stone';
  let dropped = 0;
  for (const f of fs) {
    const brg = bearing(f), mid = f.F.origin[0] + f.F.tangent[0] * f.len / 2;
    const tw = mid > TOWER_X + 0.5;
    // the truss stands on the slab's straight south wall only (the plane runs on past the curve into the tower)
    const span = slabSpan(surfaces, f);
    const truss = !tw && brg > 185 && brg < 205 && !!span && span[1] - span[0] > 40;
    let wins = truss ? trussRibbons(span![0], span![1], f.top) : ribbons(f.len, f.low, f.top, tw);
    if (truss) wins = [...wins, ...ribbons(f.len, f.low, f.top, false).filter(w => w.t0 > span![1] + 0.3 || w.t1 < span![0] - 0.3)];
    wins = wins.filter(w => inOneWall(surfaces, f.F, {...w, t0: w.t0 - 0.3, t1: w.t1 + 0.3}, true));
    const r = cut(s, surfaces, f.F, wins, colour);
    surfaces = r.rest; dropped += r.dropped;
    // the truss on the slab's long south face (the ring road side)
    if (truss) {
      for (const [p, q] of trussNodes(span![0] + 0.6, span![1] - 0.6).bars) bar(s, f.F, p, q, 0.6, -0.25, 0.75, 'blue');
    }
    if (process.env.IJDOCK_DEBUG) console.log('bel plane', brg.toFixed(0), f.len.toFixed(1), f.low.toFixed(1), f.top.toFixed(1), tw ? 'tower' : 'slab', 'wins', wins.length, 'dropped', r.dropped);
  }
  if (process.env.IJDOCK_DEBUG) console.log('bos-en-lommerplein-kantoor openings dropped', dropped);
  addShell(b, {surfaces: surfaces as Surface[], nativeRing: (SRC as unknown as {nativeRing: number[][]}).nativeRing}, {
    wall: 'stone', roof: 'concrete', wallFor: w => colour(w as unknown as Surf), roofFor: () => 'concrete',
  });
  // 3DBAG leaves a 1.4 m triangular slit in the tower's east corner (x 45.3-45.8, z 3.7-5.0, full height): closed both ways
  const A = [45.79, 0, 3.67], D = [45.79, 42.48, 3.67], C = [45.79, 49.94, 3.67], B2 = [45.34, 42.49, 5.04];
  s.tri('greyBrick', A, D, B2); s.tri('greyBrick', D, C, B2); s.tri('greyBrick', A, B2, D); s.tri('greyBrick', D, B2, C);
  s.flush(b);
}
