/**
 * The former Burgerziekenhuis, Linnaeusstraat 89, Oost (Dolf van Gendt, opened 18 March 1891; a hospital until 1991, Hotel The Manor since
 * 2012): BAG panden 0363100012233501 (the Linnaeusstraat block) and 0363100012061730 (the north wing), one verblijfsobject.
 *
 * The Linnaeusstraat front (ring edges 10-18, facing west-south-west): dark brown brick, three storeys under a white bracketed
 * cornice and a mansard of dark glazed tiles; cream sandstone courses; segmental heads of alternating cream and brick voussoirs
 * over the ground and first-floor windows, the first-floor heads crowned by a little cream pediment; red-and-cream striped
 * awnings over almost every window, bowed on the first floor; balconies with iron railings; a centre risalit with a white
 * columned porch carrying a terrace, lettered AMSTERDAM MANOR HOTEL, and over it a wide dormer and a clock aedicule; end
 * pavilions with wide dormers; along the roof white dormers alternating with dormers under slender spires.
 *
 * Read from rectified Gemeente Amsterdam panoramas (CC BY 4.0) at 40 px/m on the facade-ring frames (artifacts/tall/
 * burgerziekenhuis): recording_2025-06-20_09-22-37_00567/_00570/_00572/_00575/_00576 (front), recording_2024-09-16_10-54-06_02353
 * (north wing), recording_2025-09-26_09-39-19_01918/_02155/_02157/_02163/_02164 (side and rear walls). t is metres along a face
 * from the viewer's left, y metres above the 3DBAG ground. Windows are cut into the 3DBAG shell walls with reveals (ijdock-builder
 * kit); ornament stands on each wall's own fitted plane.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {leanSlab, ledgeStrip, letters, poly, put, slab, type Frame} from './nearbar-kit';
import {cornice, mergePlaneWalls, type LocalTri, type Surf} from './canal-front-kit';
import {cut, faces, PLANE_TOL, Soup, split, type Col, type Face, type Src, type Win} from './ijdock-builder';
import source from './burgerziekenhuis-footprints.json';

const SRC = source as unknown as Src;

// ---- storeys (front crop f06-e12, 40 px/m) ----
const PLINTH = 1.5;
/** Window rows: [sill, head]; ground and first floor carry segmental heads. */
const G: [number, number] = [1.5, 4.4], F1: [number, number] = [5.9, 8.75], F2: [number, number] = [10.5, 12.25];
const WIN_W = 1.6;
/** Cream courses (speklagen), flush with the brick: y cuts of the shell walls, odd bands cream (5.25-5.41, 5.6-5.7, 9.95-10.09, 10.25-10.35). */
const COURSE_CUTS = [5.25, 5.41, 5.6, 5.7, 9.95, 10.09, 10.25, 10.35];
const CORNICE_Y = 12.55, EAVES = 13.75;

/** Ring edges of the Linnaeusstraat front and their window axes (t, m). */
const FRONT: Record<number, number[]> = {};
const axesEven = (len: number, n: number, pitch: number) => Array.from({length: n}, (_, k) => (len - (n - 1) * pitch) / 2 + pitch * k);

/** The wall's own plane offset along F.n (mean of the shell wall vertices lying on it), so ornament touches the scanned wall. */
function planeOff(surfaces: Surf[], F: Frame): number {
  const offs: number[] = [];
  for (const s of surfaces) {
    if (s.type !== 'WallSurface') continue;
    const o = s.rings[0].map(p => (p[0] - F.origin[0]) * F.n[0] + (p[2] - F.origin[1]) * F.n[1]);
    if (o.every(v => Math.abs(v) < 0.35)) offs.push(...o);
  }
  return offs.length ? offs.reduce((a, b) => a + b, 0) / offs.length : 0;
}
/** Top of the shell wall on F's plane at t (from the source walls' ring edges crossing t), or -inf. */
let PLANE_WALLS: Surf[] = [];
function wallTopAt(F: Frame, t: number): number {
  let top = -Infinity;
  for (const s of PLANE_WALLS) {
    if (s.type !== 'WallSurface') continue;
    const r = s.rings[0], u = r.map(p => (p[0] - F.origin[0]) * F.tangent[0] + (p[2] - F.origin[1]) * F.tangent[1]);
    if (!r.every(p => Math.abs((p[0] - F.origin[0]) * F.n[0] + (p[2] - F.origin[1]) * F.n[1]) < 0.15)) continue;
    for (let i = 0; i < r.length; i++) {
      const j = (i + 1) % r.length, a = u[i], b = u[j];
      if ((a - t) * (b - t) > 0 || a === b) { if (Math.abs(a - t) < 1e-6) top = Math.max(top, r[i][1]); continue; }
      top = Math.max(top, r[i][1] + (r[j][1] - r[i][1]) * (t - a) / (b - a));
    }
  }
  return top;
}
/**
 * The shell wall's own offset along F.n at (t, y): the wall polygon (merged and banded, before the cut) containing the point,
 * its offset fitted over its vertices as a plane in (t, y). The 3DBAG walls stand a few centimetres off the BAG line and differ
 * piece by piece, so every ornament is placed on the wall piece behind it rather than on one face-wide mean. Null off the walls.
 */
let FINAL: Surf[] = [];
function offAt(F: Frame, t: number, y: number): number | null {
  let best: number | null = null;
  for (const s of FINAL) {
    if (s.type !== 'WallSurface') continue;
    const r = s.rings[0];
    const off = r.map(p => (p[0] - F.origin[0]) * F.n[0] + (p[2] - F.origin[1]) * F.n[1]);
    if (!off.every(v => Math.abs(v) < 0.35)) continue;
    const u = r.map(p => (p[0] - F.origin[0]) * F.tangent[0] + (p[2] - F.origin[1]) * F.tangent[1]);
    let inside = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      if ((r[i][1] > y) !== (r[j][1] > y) && t < (u[j] - u[i]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + u[i]) inside = !inside;
    }
    if (!inside) continue;
    // least-squares off = a u + b y + c
    let su = 0, sy = 0, suu = 0, syy = 0, suy = 0, so = 0, suo = 0, syo = 0;
    const n = r.length;
    for (let i = 0; i < n; i++) { const U = u[i], Y = r[i][1], O = off[i]; su += U; sy += Y; suu += U * U; syy += Y * Y; suy += U * Y; so += O; suo += U * O; syo += Y * O; }
    const M = [[suu, suy, su], [suy, syy, sy], [su, sy, n]], v = [suo, syo, so];
    const det = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const D = det(M);
    let o = so / n;
    if (Math.abs(D) > 1e-6) {
      const col = (k: number) => M.map((row, i) => row.map((x, j) => (j === k ? v[i] : x)));
      o = (det(col(0)) * t + det(col(1)) * y + det(col(2))) / D;
    }
    if (best === null || o > best) best = o;
  }
  return best;
}
/** F moved onto the wall piece at (t, y) (falls back to the face-wide mean `dflt`). */
const onWall = (F: Frame, t: number, y: number, dflt: number): Frame => shifted(F, offAt(F, t, y) ?? dflt);
/** Runs along [t0, t1] at height y over which the wall offset stays within 1 cm: [a, b, offset]. */
function runs(F: Frame, t0: number, t1: number, y: number, dflt: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  const step = 0.1;
  for (let t = t0; t < t1 - 1e-6; t += step) {
    const b = Math.min(t1, t + step), o = offAt(F, (t + b) / 2, y) ?? dflt, last = out[out.length - 1];
    if (last && Math.abs(last[2] - o) < 0.01 && Math.abs(last[1] - t) < 1e-6) last[1] = b; else out.push([t, b, o]);
  }
  return out;
}
const shifted = (F: Frame, off: number): Frame => ({origin: [F.origin[0] + F.n[0] * off, F.origin[1] + F.n[1] * off], tangent: F.tangent, n: F.n});

// ---- parts ----

let B: BuildingTools;
let S: Soup;

/** Segmental head over a window: seven voussoirs alternating cream and brick, front faces 3 cm proud. */
function archHead(F: Frame, t: number, y: number, w: number) {
  const chord = w + 0.2, rise = 0.32, th = 0.32, R = (chord * chord / 4 + rise * rise) / (2 * rise), n = 7, a0 = Math.asin(chord / 2 / R);
  const cy = y + rise - R, P = (a: number, r: number): [number, number] => [t + r * Math.sin(a), cy + r * Math.cos(a)];
  for (let k = 0; k < n; k++) {
    const a = -a0 + 2 * a0 * k / n, b = -a0 + 2 * a0 * (k + 1) / n;
    const p = [P(a, R), P(b, R), P(b, R + th), P(a, R + th)];
    const tri: LocalTri[] = [[[p[0][0], p[0][1], 0.09], [p[1][0], p[1][1], 0.09], [p[2][0], p[2][1], 0.09]], [[p[0][0], p[0][1], 0.09], [p[2][0], p[2][1], 0.09], [p[3][0], p[3][1], 0.09]]];
    S.local(k % 2 ? 'brick' : 'sandstone', F, 0, tri);
  }
  // the brick tympanum between head and arch stays the wall itself
}
/** The little cream pediment that crowns each first-floor head (f06-e12: 0.9 x 0.45 m over the arch). */
function pediment(F: Frame, t: number, y: number) {
  poly(B, F, t, y, [[-0.45, 0], [0.45, 0], [0, 0.45]], 0.08, 'sandstone', 0);
}

/**
 * A striped awning (markies) over a window: `n` red and cream strips, the cloth from the wall at `top` out `proj` and down `drop`;
 * `bowed` gives the first floor's rounded profile (three facets). Both sides of the cloth are drawn; the cheeks are triangles.
 */
function awning(F: Frame, t: number, w: number, top: number, drop: number, proj: number, bowed: boolean) {
  const prof: [number, number][] = bowed
    ? [[0, 0], [proj * 0.55, -drop * 0.12], [proj * 0.92, -drop * 0.45], [proj, -drop]]
    : [[0, 0], [proj, -drop * 0.75], [proj, -drop]];
  const n = 8, t0 = t - w / 2;
  for (let k = 0; k < n; k++) {
    const a = t0 + w * k / n, b = t0 + w * (k + 1) / n, c: Col = k % 2 ? 'pink' : 'red';
    for (let j = 0; j + 1 < prof.length; j++) {
      const [o0, y0] = prof[j], [o1, y1] = prof[j + 1];
      const q: [number, number, number][] = [[a, top + y0, o0], [b, top + y0, o0], [b, top + y1, o1], [a, top + y1, o1]];
      S.local(c, F, 0, [[q[0], q[2], q[1]], [q[0], q[3], q[2]], [q[0], q[1], q[2]], [q[0], q[2], q[3]]]);
    }
  }
  // the cheeks (red), both sides
  for (const e of [t0, t0 + w]) for (let j = 0; j + 1 < prof.length; j++) {
    const [o0, y0] = prof[j], [o1, y1] = prof[j + 1];
    const tr: [number, number, number][] = [[e, top, 0], [e, top + y0, o0], [e, top + y1, o1]];
    if (j === 0) continue;
    S.local('red', F, 0, [[tr[0], tr[1], tr[2]], [tr[0], tr[2], tr[1]]]);
  }
}

/** A balcony on stone brackets with an iron railing: slab at `y`, 0.65 m deep. */
function balcony(F: Frame, t: number, y: number, w: number) {
  slab(B, F, t, y - 0.2, w, 0.2, 0.65, 'stone');
  for (const s of [-1, 1]) leanSlab(B, F, t + s * (w / 2 - 0.15), y - 0.55, 0.18, 0.35, 0.4, 'stone');
  slab(B, F, t, y, w - 0.06, 1.0, 0.03, 'bronze', 0.6);
  for (const s of [-1, 1]) slab(B, F, t + s * (w / 2 - 0.05), y, 0.04, 1.0, 0.6, 'bronze');
}

/**
 * A dormer on the mansard over axis t: a white timber box (front set back `back` from the wall plane) with its light set into a
 * frame; `spire` adds the pedimented front and slender lead spire, `lights` = 2 for the pavilions' wide dormers.
 */
function dormer(F: Frame, t: number, o: {w?: number; h?: number; spire?: boolean; back?: number; lights?: number} = {}) {
  const w = o.w ?? 1.5, h = o.h ?? 1.55, back = o.back ?? 0.2, y = EAVES + 0.1, lights = o.lights ?? 2;
  // the box runs back into the roof; its front face stands 0.12 m behind the surround, the lights just proud of it (recessed
  // 0.08 m behind the surround's face)
  const f0 = -back - 0.12;
  // the dormer body is painted timber, a solid the lights stand in ('ochre' carries the measured white paint)
  slab(B, F, t, y, w, h, 2.0, 'ochre', f0 - 2.1);
  slab(B, F, t, y + h, w + 0.2, 0.18, 2.4, 'ochre', -back - 2.3);
  const lw = (w - 0.3 - 0.12 * (lights - 1)) / lights, lh = h - 0.45;
  // the surround: stiles at the edges, rails top and bottom, a mullion between the lights
  // (the box front stands 0.1 m behind the lights, so the surround runs back to it)
  for (const sg of [-1, 1]) slab(B, F, t + sg * (w / 2 - 0.075), y, 0.15, h, 0.22, 'ochre', f0 - 0.1);
  slab(B, F, t, y, w - 0.3, 0.25, 0.22, 'ochre', f0 - 0.1); // the sill board, part of the body: it runs into the roof slope
  slab(B, F, t, y + 0.25 + lh, w - 0.3, h - 0.25 - lh, 0.22, 'ochre', f0 - 0.1);
  for (let k = 0; k < lights; k++) {
    const lt = t - w / 2 + 0.15 + lw / 2 + k * (lw + 0.12);
    slab(B, F, lt, y + 0.25, lw, lh, 0.03, 'glass', f0 - 0.01);
    if (k + 1 < lights) slab(B, F, lt + lw / 2 + 0.06, y + 0.25, 0.12, lh, 0.22, 'white', f0 - 0.1);
  }
  if (o.spire) {
    poly(B, F, t, y + h + 0.18, [[-w / 2 - 0.1, 0], [w / 2 + 0.1, 0], [0, 0.55]], 0.25, 'ochre', -back - 0.1);
    const g = new T.ConeGeometry(0.2, 1.5, 4).rotateY(Math.PI / 4).translate(0, 0.75, 0);
    put(B, F, g, t, y + h + 0.7, -back + 0.05, 'slate');
    put(B, F, new T.SphereGeometry(0.06, 5, 3), t, y + h + 2.25, -back + 0.05, 'slate');
  }
}

/** The clock aedicule over the risalit's centre dormer: a white box with a dark clock and a pediment (f07-e14: to ~17.9 m). */
function clockAedicule(F: Frame, t: number) {
  const y = EAVES + 1.75, back = 0.9;
  slab(B, F, t, y, 1.5, 1.4, 1.6, 'ochre', -back - 1.6);
  poly(B, F, t, y + 1.4, [[-0.9, 0], [0.9, 0], [0, 0.75]], 1.7, 'ochre', -back - 1.65);
  put(B, F, new T.CylinderGeometry(0.42, 0.42, 0.05, 16).rotateX(Math.PI / 2).translate(0, 0.7, 0.025), t, y, -back, 'dark');
  put(B, F, new T.CylinderGeometry(0.34, 0.34, 0.03, 16).rotateX(Math.PI / 2).translate(0, 0.7, 0.065), t, y, -back, 'sandstone');
}

/** The risalit's porch: four white columns, an entablature lettered AMSTERDAM MANOR HOTEL, a terrace with an iron railing. */
function porch(F: Frame, len: number) {
  const depth = 2.6, ts = [0.4, 3.9, 8.15, len - 0.4], top = 4.55;
  for (const t of ts) {
    put(B, F, new T.CylinderGeometry(0.2, 0.24, top - 0.45, 10).translate(0, (top - 0.45) / 2 + 0.45, 0), t, 0, depth - 0.3, 'white');
    slab(B, F, t, 0, 0.6, 0.45, 0.6, 'stone', depth - 0.6);
  }
  slab(B, F, len / 2, top, len, 0.55, depth, 'white');
  slab(B, F, len / 2, top + 0.55, len + 0.1, 0.12, depth + 0.1, 'white');
  letters(B, F, 'AMSTERDAM MANOR HOTEL', len / 2, top + 0.12, depth, 0.042, 0.02, 'dark');
  // the terrace railing on three sides, pedestals with urns at the front corners
  slab(B, F, len / 2, top + 0.67, len - 0.2, 0.95, 0.03, 'bronze', depth - 0.3);
  for (const s of [-1, 1]) slab(B, F, len / 2 + s * (len / 2 - 0.12), top + 0.67, 0.04, 0.95, depth - 0.3, 'bronze');
  for (const t of [0.35, len - 0.35]) {
    slab(B, F, t, top + 0.67, 0.4, 1.0, 0.4, 'ochre', depth - 0.45);
    put(B, F, new T.SphereGeometry(0.17, 8, 5), t, top + 1.83, depth - 0.25, 'ochre');
  }
}

/** Ornament and openings of one face. */
type Spec = {axes: number[]; front: boolean; groundAwn?: number[]; balconies?: number[]; dormers?: ('plain' | 'spire' | null)[]; clock?: boolean; attic?: number; porch?: boolean; doorAxes?: number[]};

function windowsOf(spec: Spec, low: number, top: number): Win[] {
  const out: Win[] = [];
  for (const [k, t] of spec.axes.entries()) {
    for (const [y0, y1] of [G, F1, F2]) {
      if (y0 < low + 0.3 || y1 > top - 0.3) continue;
      // under the porch the ground storey is the hotel entrance: a door to the ground in the middle bay
      const door = y0 === G[0] && (spec.doorAxes?.includes(k) ?? false);
      out.push({t0: t - WIN_W / 2, t1: t + WIN_W / 2, y0: door ? 0.35 : y0, y1, frame: true, depth: 0.15});
    }
  }
  // the end pavilions' attic lights (the 3DBAG wall runs on to 15.6 m there)
  if (spec.attic) for (const s of [-1, 1]) out.push({t0: spec.attic + s * 0.65 - 0.52, t1: spec.attic + s * 0.65 + 0.52, y0: 13.9, y1: 15.25, frame: false, depth: 0.15});
  return out;
}

function ornament(F0: Frame, len: number, spec: Spec, top: number, dflt: number) {
  const F = shifted(F0, dflt);
  const at = (t: number, y: number) => onWall(F0, t, y, dflt);
  // cream courses and the stone plinth, the cornice with its consoles under the eaves
  // the plinth, broken at the doors
  const doors = (spec.doorAxes ?? []).map(k => spec.axes[k]).sort((a, c) => a - c);
  let p0 = -0.02;
  for (const t of [...doors, len + 0.02 + WIN_W]) {
    const p1 = Math.min(len + 0.02, t - WIN_W / 2 - 0.12);
    if (p1 - p0 > 0.1) for (const [a, c, o] of runs(F0, p0, p1, 0.75, dflt)) leanSlab(B, shifted(F0, o), (a + c) / 2, 0, c - a, PLINTH, 0.15, 'stone');
    p0 = t + WIN_W / 2 + 0.12;
  }
  // (the cream courses are bands of the shell wall itself, see COURSE_CUTS)
  if (top > CORNICE_Y + 0.8) {
    // the cornice on the outermost piece (it overhangs), the frieze and consoles on the piece behind them
    const rs = runs(F0, 0, len, CORNICE_Y + 0.2, dflt), outer = Math.max(...rs.map(r => r[2]));
    cornice(B, shifted(F0, outer), 0, len, CORNICE_Y + 0.35, {h: 0.6, proj: 0.42, col: 'white'});
    for (const [a, c, o] of rs) if (c - a > 0.3 && offAt(F0, (a + c) / 2, CORNICE_Y + 0.2) !== null && wallTopAt(F, a + 0.05) > CORNICE_Y + 0.4 && wallTopAt(F, c - 0.05) > CORNICE_Y + 0.4) ledgeStrip(B, shifted(F0, o), (a + c) / 2, CORNICE_Y, c - a, 0.35, 0.1, 'white');
    for (let t = 0.8; t < len - 0.7; t += 0.95) if (wallTopAt(F, t) > CORNICE_Y + 0.5) leanSlab(B, at(t, CORNICE_Y + 0.2), t, CORNICE_Y + 0.05, 0.3, 0.3, 0.12, 'white');
  }
  for (const [k, t] of spec.axes.entries()) {
    if (G[1] < top - 0.3 && !(spec.porch && k === 1)) archHead(at(t + WIN_W / 2 + 0.05, G[1] + 0.2), t, G[1] + 0.02, WIN_W);
    if (F1[1] < top - 0.3) { const Fa = at(t + WIN_W / 2 + 0.05, F1[1] + 0.2); archHead(Fa, t, F1[1] + 0.02, WIN_W); pediment(Fa, t, F1[1] + 0.67); }
    // sills of the upper rows
    for (const y of [F1[0], F2[0]]) if (y < top - 0.5) leanSlab(B, at(t + WIN_W / 2 + 0.05, y - 0.06), t, y - 0.12, WIN_W + 0.24, 0.12, 0.1, 'sandstone');
    if (!spec.front) continue;
    awning(F, t, WIN_W + 0.1, F2[1] + 0.15, 1.05, 0.6, false);
    awning(F, t, WIN_W + 0.1, F1[1] + 0.12, 1.25, 0.75, true);
    if (spec.groundAwn?.includes(k)) awning(F, t, WIN_W + 0.1, G[1] + 0.1, 1.05, 0.65, true);
    if (spec.balconies?.includes(k)) balcony(F, t, F1[0] - 0.05, WIN_W + 0.6);
    const d = spec.dormers?.[k];
    if (d === 'plain') dormer(F, t);
    else if (d === 'spire') dormer(F, t, {spire: true});
  }
  if (spec.clock) { dormer(F, len / 2, {w: 2.8, lights: 2, h: 1.75}); clockAedicule(F, len / 2); }
  if (spec.porch) porch(F, len);
}

export function buildBurgerziekenhuis(_w: number, _d: number, b: BuildingTools) {
  B = b; S = new Soup();
  let surfaces: Surf[] = SRC.surfaces;
  const fs = faces(SRC);
  for (const f of fs) surfaces = mergePlaneWalls(surfaces, f.F, {planeTol: PLANE_TOL});
  const specs = new Map<Face, Spec>();
  for (const f of fs) {
    const L = f.len;
    let spec: Spec | null = null;
    if (f.edge === 12 || f.edge === 16) spec = {axes: axesEven(L, 5, 3.7), front: true, balconies: [1, 3], dormers: ['plain', 'spire', 'plain', 'spire', 'plain'], groundAwn: f.edge === 16 ? [0, 1, 2, 3, 4] : [2, 3]};
    else if (f.edge === 14) spec = {axes: [2.1, L / 2, L - 2.1], front: true, dormers: ['plain', null, 'plain'], clock: true, porch: true, doorAxes: [1]};
    else if (f.edge === 10 || f.edge === 18) spec = {axes: [2.1, L - 2.1], front: true, groundAwn: [0, 1], dormers: [], attic: L / 2};
    else if (L >= 6 && f.top - f.low > 6) spec = {axes: axesEven(L, Math.max(1, Math.floor((L - 2.4) / 3.7) + 1), 3.7), front: false};
    if (spec) specs.set(f, spec);
  }
  const colour = new Map<Surf, Col>();
  for (const f of specs.keys()) {
    const band = new Map<Surf, number>();
    surfaces = split(surfaces, f.F, 'y', COURSE_CUTS, band);
    for (const [x, k] of band) if (k % 2) colour.set(x, 'sandstone');
  }
  const col = (w: Surf): Col => colour.get(w) ?? 'brick';
  FINAL = surfaces; // the walls before the windows are cut (cut walls leave `surfaces` for the soup)
  let dropped = 0;
  for (const [f, spec] of specs) {
    const r = cut(S, surfaces, f.F, windowsOf(spec, f.low, f.top), col);
    surfaces = r.rest; dropped += r.dropped;
    if (process.env.BZH_DEBUG) console.log('face', f.edge, f.len.toFixed(1), f.low.toFixed(1), f.top.toFixed(1), 'dropped', r.dropped);
  }
  if (process.env.BZH_DEBUG) console.log('burgerziekenhuis openings dropped', dropped);
  addShell(b, {surfaces: surfaces as Surface[], nativeRing: SRC.nativeRing}, {
    wall: 'brick', roof: 'slate',
    wallFor: w => col(w as Surf),
    roofFor: w => { const ys = w.rings[0].map(p => p[1]); return Math.max(...ys) - Math.min(...ys) < 0.3 ? 'concrete' : 'slate'; },
  });
  for (const [f, spec] of specs) {
    const dflt = planeOff(SRC.surfaces, f.F), F = shifted(f.F, dflt);
    PLANE_WALLS = SRC.surfaces;
    ornament(f.F, f.len, spec, f.top, dflt);
    // the end pavilions' attic: their front runs up past the eaves (the 3DBAG wall to 15.6 m), the twin light cut into it in a
    // white surround (f05-e10, f09-e18)
    if (f.edge === 10 || f.edge === 18) {
      const c = f.len / 2;
      const Fa = onWall(f.F, c - 1.36, 14.5, dflt);
      slab(B, Fa, c, 13.75, 2.7, 0.12, 0.12, 'white');
      slab(B, Fa, c, 15.3, 2.7, 0.15, 0.12, 'white');
      for (const s of [-1, 0, 1]) slab(B, Fa, c + s * 1.3, 13.87, s ? 0.1 : 0.12, 1.43, 0.12, 'white');
    }
  }
  S.flush(b);
}
