/**
 * IJdock (2012, west of Centraal on the IJ): two bespoke models on the 3DBAG LoD2.2 shells.
 *
 *  gerechtshof-ijdok  IJdok 20, pand 0363100012239299: the Paleis van Justitie / Gerechtshof Amsterdam (Claus en Kaan). A light
 *                     panel-clad block whose west front steps up a 45-degree roof face, a dark recessed court in the top storeys,
 *                     horizontal grey bands, windows scattered in rows of every width; a glass box cantilevers over the water at
 *                     the south-east corner and the entrance is a recess under the west front's south end.
 *  ijdock-office      IJdok 1-21, pand 0363100012239298: the office block on the island's north-east, a brown-grey panel front
 *                     in irregular vertical stripes, a narrow window to every 1.2 m stripe, eleven storeys over a recessed,
 *                     colonnaded ground floor; its east front steps down to the south along a sloped roof face.
 *
 * Every window is cut into the shell wall it sits on (canal-front-kit holeShellWalls, whatever the wall's outline), with
 * reveals and the glass back set in. The hotel at the island's tip (room-mate-aitana) is an existing landmark.
 *
 * Native frame: x east, z south, metres from the BAG ring vertex average; y up from the 3DBAG ground.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {ringFrame, roofHeightAt, type Frame} from './nearbar-kit';
import {clipRing, holeShellWalls, mergePlaneWalls, type LocalTri, type ShellOpening, type Surf} from './canal-front-kit';
import courtSource from './gerechtshof-ijdok-footprints.json';
import officeSource from './ijdock-office-footprints.json';
import openingsFile from './ijdock-openings.json';

export type Col = Parameters<BuildingTools['add']>[1];
export type Src = {facadeRing: number[][]; nativeRing: number[][]; surfaces: Surface[]};
export type Rect = {t0: number; t1: number; y0: number; y1: number};
/** A window: rectangle, depth, back colour, whether it gets a frame and mullions. */
export type Win = Rect & {depth?: number; back?: Col; frame?: boolean};
/** One wall frame to lay windows on: a facade-ring edge, or a courtyard wall off the ring. */
export type Face = {F: Frame; len: number; edge: number | null; low: number; top: number};

const GLASS_DEPTH = 0.2;
/** 3DBAG walls here bow up to ~0.11 m off their plane (IJdock office south front); redrawn on their mean plane. */
export const PLANE_TOL = 0.15;

// --------------------------------------------------------------------------------------------------------- geometry

/** Triangle soup per colour, flushed as one geometry per colour; zero-area triangles are dropped. */
export class Soup {
  private parts = new Map<Col, number[]>();
  tri(c: Col, a: number[], b: number[], d: number[]) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) < 1e-7) return;
    let p = this.parts.get(c); if (!p) this.parts.set(c, p = []); p.push(...a, ...b, ...d);
  }
  local(c: Col, F: Frame, off: number, tris: LocalTri[]) {
    const P = (q: number[]) => [F.origin[0] + F.tangent[0] * q[0] + F.n[0] * (off + q[2]), q[1], F.origin[1] + F.tangent[1] * q[0] + F.n[1] * (off + q[2])];
    for (const t of tris) this.tri(c, P(t[0]), P(t[1]), P(t[2]));
  }
  rect(c: Col, F: Frame, off: number, t0: number, t1: number, y0: number, y1: number, o: number) {
    this.local(c, F, off, [[[t0, y0, o], [t1, y0, o], [t1, y1, o]], [[t0, y0, o], [t1, y1, o], [t0, y1, o]]]);
  }
  flush(b: BuildingTools) {
    for (const [c, p] of this.parts) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.computeVertexNormals();
      b.add(g, c);
    }
    this.parts.clear();
  }
}

/** Facade-ring edge frames, and the courtyard walls of the shell that stand on no ring edge (each with its own frame). */
export function faces(src: Src): Face[] {
  const ring = src.facadeRing, out: Face[] = [];
  const onEdge = (p: number[], i: number) => {
    const {f, len} = ringFrame(ring, i);
    const t = (p[0] - f.origin[0]) * f.tangent[0] + (p[2] - f.origin[1]) * f.tangent[1], o = (p[0] - f.origin[0]) * f.n[0] + (p[2] - f.origin[1]) * f.n[1];
    return Math.abs(o) < 0.5 && t > -0.5 && t < len + 0.5;
  };
  ring.forEach((_, i) => {
    const {f, len} = ringFrame(ring, i);
    const ys = src.surfaces.filter(s => s.type === 'WallSurface' && s.rings[0].every(p => onEdge(p, i))).flatMap(s => s.rings[0].map(p => p[1]));
    if (ys.length) out.push({F: f, len, edge: i, low: Math.min(...ys), top: Math.max(...ys)});
  });
  for (const s of src.surfaces) {
    if (s.type !== 'WallSurface' || s.rings.length !== 1) continue;
    const r = s.rings[0];
    if (ring.some((_, i) => r.every(p => onEdge(p, i)))) continue;
    let nx = 0, nz = 0;
    for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
    const nl = Math.hypot(nx, nz);
    if (nl < 1e-6) continue;
    const n: [number, number] = [nx / nl, nz / nl], tangent: [number, number] = [n[1], -n[0]];
    const ts = r.map(p => p[0] * tangent[0] + p[2] * tangent[1]), t0 = Math.min(...ts), len = Math.max(...ts) - t0;
    if (len < 3) continue;
    const off = r[0][0] * n[0] + r[0][2] * n[1];
    const F: Frame = {origin: [tangent[0] * t0 + n[0] * off, tangent[1] * t0 + n[1] * off], tangent, n};
    const ys = r.map(p => p[1]);
    out.push({F, len, edge: null, low: Math.min(...ys), top: Math.max(...ys)});
  }
  return out;
}

/** Whether a shell wall lies on F's plane (within 0.35 m, planar within 6 cm). */
export function onPlane(x: Surf, F: Frame): boolean {
  const off = (p: number[]) => (p[0] - F.origin[0]) * F.n[0] + (p[2] - F.origin[1]) * F.n[1];
  const r = x.rings[0], o0 = off(r[0]);
  return Math.abs(o0) < 0.35 && r.every(p => Math.abs(off(p) - o0) < PLANE_TOL);
}

/** Split the on-plane walls of F at the values of `key` in `cuts` (bands in y, stripes in t); returns pieces with their index. */
export function split(surfaces: Surf[], F: Frame, key: 'y' | 't', cuts: number[], band: Map<Surf, number>, only: (s: Surf) => boolean = () => true): Surf[] {
  const along = (p: number[]) => (p[0] - F.origin[0]) * F.tangent[0] + (p[2] - F.origin[1]) * F.tangent[1];
  const off = (p: number[]) => (p[0] - F.origin[0]) * F.n[0] + (p[2] - F.origin[1]) * F.n[1];
  const val = key === 'y' ? (p: number[]) => p[1] : along;
  const out: Surf[] = [];
  for (const s of surfaces) {
    const r = s.rings[0];
    if (s.type !== 'WallSurface' || s.rings.length !== 1 || band.has(s) || !only(s)) { out.push(s); continue; }
    const o0 = off(r[0]), ts0 = r.map(along);
    if (Math.abs(o0) > 0.35 || r.some(p => Math.abs(off(p) - o0) > PLANE_TOL) || Math.max(...ts0) - Math.min(...ts0) < 0.01) { out.push(s); continue; }
    const edges = [-Infinity, ...cuts, Infinity];
    for (let k = 0; k + 1 < edges.length; k++) {
      let piece = r;
      if (Number.isFinite(edges[k])) piece = clipRing(piece, p => val(p) - edges[k]);
      if (Number.isFinite(edges[k + 1])) piece = clipRing(piece, p => edges[k + 1] - val(p));
      if (piece.length < 3) continue;
      const vs = piece.map(val), ys = piece.map(p => p[1]), ts = piece.map(along);
      if (Math.max(...vs) - Math.min(...vs) < 1e-3 || Math.max(...ys) - Math.min(...ys) < 1e-3 || Math.max(...ts) - Math.min(...ts) < 1e-3) continue;
      const ns: Surf = {...s, rings: [piece]};
      band.set(ns, k);
      out.push(ns);
    }
  }
  return out;
}

/** Cut `wins` into the walls of F; emits faces in their piece colour, reveals the same, backs, frames and mullions (`onBack`: per drawn back, its window index and triangles). */
export function cut(s: Soup, surfaces: Surf[], F: Frame, wins: Win[], colourOf: (w: Surf) => Col, onBack?: (k: number, back: LocalTri[]) => void): {rest: Surf[]; dropped: number; missed: number[][]} {
  // a window with a roof standing in front of it (a lower volume, a setback's terrace above its sill) is not drawn
  const blocked = (w: Win) => [0.3, 0.8].some(k => {
    const t = (w.t0 + w.t1) / 2, h = roofHeightAt(surfaces as Surface[], F.origin[0] + F.tangent[0] * t + F.n[0] * k, F.origin[1] + F.tangent[1] * t + F.n[1] * k);
    return h !== null && h > w.y0 - 0.2;
  });
  const ops: ShellOpening[] = wins.map(w => blocked(w) ? {t0: -1e6, t1: -1e6 + 0.1, y0: 0, y1: 0.1, depth: 0.1} : {t0: w.t0, t1: w.t1, y0: w.y0, y1: w.y1, depth: w.depth ?? GLASS_DEPTH});
  const {rest, walls, taken} = holeShellWalls(surfaces, F, ops, {planeTol: PLANE_TOL});
  for (const w of walls) {
    const c = colourOf(w.surface);
    s.local(c, F, 0, w.face);
    s.local(c, F, 0, w.reveals);
    for (const {k, tris} of w.backs) {
      const win = wins[k];
      s.local(win.back ?? 'glass', F, 0, tris);
      // the frame 4.5 cm proud of the back, on the back's own offset (the wall's fitted plane at the window centre)
      if (win.frame) frame(s, F, 0, win, tris[0][0][2] + 0.045);
      // `onBack` (optional): the caller draws its own joinery on the back's fitted offset
      onBack?.(k, tris);
    }
  }
  return {rest, dropped: taken.filter(t => !t).length, missed: wins.filter((_, k) => !taken[k]).map(w => [w.t0, w.t1, w.y0, w.y1])};
}

/** A thin frame round the light and mullions at most 1.5 m apart, `o` in front of the wall plane (4.5 cm proud of the glass). */
export function frame(s: Soup, F: Frame, off: number, w: Rect, o: number) {
  const fw = 0.06;
  s.rect('frame', F, off, w.t0, w.t1, w.y0, w.y0 + fw, o);
  s.rect('frame', F, off, w.t0, w.t1, w.y1 - fw, w.y1, o);
  s.rect('frame', F, off, w.t0, w.t0 + fw, w.y0 + fw, w.y1 - fw, o);
  s.rect('frame', F, off, w.t1 - fw, w.t1, w.y0 + fw, w.y1 - fw, o);
  const n = Math.ceil((w.t1 - w.t0) / 1.5);
  for (let k = 1; k < n; k++) { const t = w.t0 + (w.t1 - w.t0) * k / n; s.rect('frame', F, off, t - 0.03, t + 0.03, w.y0 + fw, w.y1 - fw, o); }
}

/** Round columns standing under a recessed ground floor, `o` behind the front plane. */
export function columns(b: BuildingTools, F: Frame, ts: number[], h: number, r: number, o: number, c: Col) {
  for (const t of ts) {
    const g = new T.CylinderGeometry(r, r, h, 10).translate(F.origin[0] + F.tangent[0] * t + F.n[0] * o, h / 2, F.origin[1] + F.tangent[1] * t + F.n[1] * o);
    b.add(g, c);
  }
}

/** Seeded pseudo-random in [0, 1). */
export function rng(seed: number) { let x = seed >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ------------------------------------------------------------------------------------------------------- the court

const COURT = courtSource as unknown as Src;
const OFFICE = officeSource as unknown as Src;
const OPEN = openingsFile as unknown as {'gerechtshof-ijdok': Record<string, Rect[]>};

/** The court's horizontal panel bands on the west front (m): grey under 9.75, 15.4-17.25, 21.25-25.4; light between and above (e14 photo, luminance columns). */
const COURT_BANDS = [9.75, 15.4, 17.25, 21.25, 25.4];
const COURT_BAND_COL: Col[] = ['greyBrick', 'stone', 'greyBrick', 'stone', 'greyBrick', 'stone'];

/** Curtain glass by storeys: one light per floor of `pitch`, spandrel 0.25 m, across t0..t1 from y0 up to `top`. */
export function curtain(t0: number, t1: number, y0: number, top: number, pitch: number): Win[] {
  const out: Win[] = [];
  for (let y = y0; y + 1.2 <= top - 0.3; y += pitch) out.push({t0, t1, y0: y, y1: Math.min(y + pitch - 0.25, top - 0.3), frame: true});
  return out;
}

/** Windows of a court wall with no photo: the e0/e15 grid (1.5 x 2.1 m, pitch 2.25 m) on the upper storeys, sparse below. */
function courtGeneric(len: number, low: number, top: number, seed: number): Win[] {
  const r = rng(seed), out: Win[] = [];
  const n = Math.floor((len - 1.0) / 2.25);
  const t0 = (len - (n - 1) * 2.25) / 2;
  for (const y of [1.35, 5.75, 11.3, 18.6, 23.4, 26.7, 30.0, 33.3, 36.6, 39.9, 43.2]) {
    if (y < low + 0.3 || y + 2.1 > top - 0.3) continue;
    for (let k = 0; k < n; k++) if (y > 23 ? r() < 0.8 : r() < 0.3) out.push({t0: t0 + 2.25 * k - 0.75, t1: t0 + 2.25 * k + 0.75, y0: y, y1: y + 2.1, frame: true});
  }
  return out;
}

/**
 * The recessed glazed bases and the entrance recess (feedback 3c3ab71e, 2026-12-18; panorama recording_2025-06-17_09-10-34_01874):
 * pale green frosted glass in 1.5 m panels on point fixings, not a dark hole. The entrance's back carries PALEIS VAN JUSTITIE
 * in dark capitals over its glass doors.
 */
const FROSTED: Col = 'green';
function frostedBack(s: Soup, F: Frame, w: Win, back: number, entrance: boolean) {
  const o = back + 0.06, bar = 0.035;
  for (let t = w.t0 + 1.5; t < w.t1 - 0.3; t += 1.5) s.rect('frame', F, 0, t - bar / 2, t + bar / 2, w.y0, w.y1, o);
  for (let y = w.y0 + 1.6; y < w.y1 - 0.3; y += 1.6) s.rect('frame', F, 0, w.t0, w.t1, y - bar / 2, y + bar / 2, o);
  if (!entrance) return;
  const doors = {t0: w.t0 + 4.2, t1: w.t0 + 7.4};
  s.rect('glass', F, 0, doors.t0, doors.t1, w.y0, w.y0 + 2.5, o + 0.06);
  for (const t of [doors.t0, (doors.t0 + doors.t1) / 2, doors.t1]) s.rect('frame', F, 0, t - 0.05, t + 0.05, w.y0, w.y0 + 2.5, o + 0.12);
  s.rect('frame', F, 0, doors.t0 - 0.05, doors.t1 + 0.05, w.y0 + 2.45, w.y0 + 2.55, o + 0.12);
  strokeText(s, F, 'PALEIS VAN JUSTITIE', w.t0 + 6.6, w.y0 + 3.2, o + 0.06, 0.5);
}
const GLYPHS: Record<string, number[][][]> = {
  P: [[[0, 0], [0, 1], [.8, 1], [1, .85], [1, .65], [.8, .5], [0, .5]]], A: [[[0, 0], [.5, 1], [1, 0]], [[.23, .45], [.77, .45]]],
  L: [[[0, 1], [0, 0], [1, 0]]], E: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, .53], [.75, .53]]], I: [[[.5, 0], [.5, 1]]],
  S: [[[1, .9], [.8, 1], [.2, 1], [0, .85], [0, .6], [.2, .5], [.8, .5], [1, .4], [1, .15], [.8, 0], [.2, 0], [0, .1]]],
  V: [[[0, 1], [.5, 0], [1, 1]]], N: [[[0, 0], [0, 1], [1, 0], [1, 1]]], J: [[[1, 1], [1, .2], [.8, 0], [.2, 0], [0, .2]]],
  U: [[[0, 1], [0, .2], [.2, 0], [.8, 0], [1, .2], [1, 1]]], T: [[[0, 1], [1, 1]], [[.5, 1], [.5, 0]]],
};
/** Thin stroke capitals on a face frame, centred on t, `o` off the wall plane; in slate (applied lettering, not an opening). */
function strokeText(s: Soup, F: Frame, text: string, tc: number, y: number, o: number, size: number) {
  const adv = size * 1.2, sp = size * 0.7, w = [...text].reduce((a, ch) => a + (ch === ' ' ? sp : adv), 0) - size * .4, th = size * 0.09;
  let t = tc - w / 2;
  for (const ch of text) {
    if (ch === ' ') { t += sp; continue; }
    for (const line of GLYPHS[ch] ?? []) for (let i = 0; i < line.length - 1; i++) {
      const a = [t + line[i][0] * size * .8, y + line[i][1] * size], b = [t + line[i + 1][0] * size * .8, y + line[i + 1][1] * size];
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * th / 2, ny = dx / L * th / 2;
      s.local('slate', F, 0, [[[a[0] - nx, a[1] - ny, o], [b[0] - nx, b[1] - ny, o], [b[0] + nx, b[1] + ny, o]], [[a[0] - nx, a[1] - ny, o], [b[0] + nx, b[1] + ny, o], [a[0] + nx, a[1] + ny, o]]]);
    }
    t += adv;
  }
}

export function buildGerechtshofIjdok(_w: number, _d: number, b: BuildingTools) {
  const s = new Soup();
  let surfaces: Surf[] = COURT.surfaces;
  const band = new Map<Surf, number>();
  const fs = faces(COURT);
  for (const f of fs) surfaces = mergePlaneWalls(surfaces, f.F, {planeTol: PLANE_TOL});
  // courtyard walls of the top-storey recess (dark brown with a regular grid) and every other wall: banded panels
  const courtyard = (f: Face) => f.edge === null && f.low > 20;
  // the grey bands read on the west front only (the east and south fronts are evenly light in their photos)
  for (const f of fs) if (f.edge === 14) surfaces = split(surfaces, f.F, 'y', COURT_BANDS, band);
  const brown = new Set<Surf>();
  const col = (w: Surf): Col => brown.has(w) ? 'brick' : COURT_BAND_COL[band.get(w) ?? 5];
  let dropped = 0;
  for (const f of fs) {
    let wins: Win[];
    const photo = f.edge !== null ? OPEN['gerechtshof-ijdok'][String(f.edge)] : undefined;
    if (photo) wins = photo.map(r => ({...r, frame: r.t1 - r.t0 >= 1.0}));
    else if (f.edge === 13) wins = curtain(0.3, f.len - 0.3, 0.4, f.top, 3.3);                     // the north glass front
    else if (f.edge === 16) continue;                                                                // drawn with e0, its plane
    else if (courtyard(f)) {
      wins = [];
      const n = Math.floor((f.len - 0.8) / 2.4), t0 = (f.len - (n - 1) * 2.4) / 2;
      for (let y = 28.3; y + 1.9 <= f.top - 0.3; y += 3.3) for (let k = 0; k < n; k++) wins.push({t0: t0 + 2.4 * k - 0.8, t1: t0 + 2.4 * k + 0.8, y0: y, y1: y + 1.9, frame: true});
    } else wins = f.len >= 4 && (f.edge !== null || f.low < 1) ? courtGeneric(f.len, f.low, f.top, 7 + (f.edge ?? 99)) : [];  // setback walls on roofs: plain
    if (f.edge === 0) {
      // e16, the cantilevered glass box, is collinear with e0 (its walls merged into e0's): storey-high glass from 24.2 m
      const e16 = ringFrame(COURT.facadeRing, 16), dt = (e16.f.origin[0] - f.F.origin[0]) * f.F.tangent[0] + (e16.f.origin[1] - f.F.origin[1]) * f.F.tangent[1];
      wins.push(...curtain(dt + 0.3, dt + e16.len - 0.3, 24.2, f.top, 3.3));
      wins.push({t0: dt + 0.3, t1: dt + e16.len - 0.3, y0: 0.15, y1: 8.0, depth: 3.0, back: FROSTED});  // and the glazed base under its soffit
    }
    if (f.edge === 15) wins.push({t0: 0.3, t1: f.len - 0.3, y0: 0.15, y1: 12.3, depth: 3.0, back: FROSTED});  // the glazed base under the cantilevered box
    if (f.edge === 14) wins.push({t0: 56.6, t1: 77.2, y0: 0.15, y1: 8.4, depth: 3.0, back: FROSTED});  // the entrance recess under the cantilever
    if (courtyard(f)) for (const x of surfaces) if (x.type === 'WallSurface' && onPlane(x, f.F)) brown.add(x);
    const r = cut(s, surfaces, f.F, wins, col, (k, tris) => { if (wins[k].back === FROSTED) frostedBack(s, f.F, wins[k], tris[0][0][2], f.edge === 14); });
    surfaces = r.rest; dropped += r.dropped;
    if (process.env.IJDOCK_DEBUG) console.log('face', f.edge, f.len.toFixed(1), f.low.toFixed(1), f.top.toFixed(1), 'wins', wins.length, 'dropped', r.dropped, f.edge === 14 ? JSON.stringify(r.missed) : '');
  }
  if (process.env.IJDOCK_DEBUG) console.log('gerechtshof-ijdok openings dropped', dropped);
  addShell(b, {surfaces: surfaces as Surface[], nativeRing: COURT.nativeRing}, {
    wall: 'stone', roof: 'concrete',
    wallFor: w => col(w as Surf),
    roofFor: w => { const ys = w.rings[0].map(p => p[1]); return Math.max(...ys) - Math.min(...ys) < 0.5 ? 'concrete' : 'slate'; },
  });
  s.flush(b);
}

// ------------------------------------------------------------------------------------------------------ the office

/** The office's window system (e9 photo, 20 px/m): a 0.8 x 1.45 m window centred in every 1.2 m stripe, sills 7.65 + 3.37 k. */
const OFFICE_SILLS = Array.from({length: 11}, (_, k) => +(7.65 + 3.37 * k).toFixed(2));

export function buildIjdockOffice(_w: number, _d: number, b: BuildingTools) {
  const s = new Soup();
  let surfaces: Surf[] = OFFICE.surfaces;
  const band = new Map<Surf, number>();
  const fs = faces(OFFICE);
  for (const f of fs) surfaces = mergePlaneWalls(surfaces, f.F, {planeTol: PLANE_TOL});
  // stripes: 1.2 m from each face's left end, shaded light/dark by a seeded sequence (the photo's stripes are irregular)
  const shade = new Map<Surf, Col>();
  let dropped = 0;
  for (const f of fs) {
    if (f.edge === 1) continue;  // the west glass front
    const n = Math.ceil(f.len / 1.2);
    // the ground storey (under 6 m) stays one piece, so its recess is one opening
    const storeys = new Map<Surf, number>();
    surfaces = split(surfaces, f.F, 'y', [6.0], storeys);
    const before = new Set(surfaces);
    surfaces = split(surfaces, f.F, 't', Array.from({length: n - 1}, (_, k) => 1.2 * (k + 1)), band, x => (storeys.get(x) ?? 1) === 1 && Math.min(...x.rings[0].map(p => p[1])) > 5.99);
    const r = rng(31 + (f.edge ?? 50));
    const cols: Col[] = Array.from({length: n + 1}, () => (r() < 0.5 ? 'brick' : 'bronze'));
    for (const x of surfaces) if (!before.has(x)) shade.set(x, cols[band.get(x) ?? 0]);
  }
  const col = (w: Surf): Col => shade.get(w) ?? 'brick';
  for (const f of fs) {
    if (f.top - f.low < 4) continue;  // rooftop plant rooms: plain
    const wins: Win[] = [];
    if (f.edge === 1) wins.push(...curtain(0.3, f.len - 0.3, 6.3, f.top, 3.37));
    else {
      for (let k = 0; k * 1.2 + 1.2 <= f.len + 1e-6; k++) for (const y of OFFICE_SILLS) wins.push({t0: k * 1.2 + 0.2, t1: k * 1.2 + 1.0, y0: y, y1: y + 1.45});
    }
    // the recessed ground floor under the long fronts: one deep opening per stripe run, columns every 7 m
    if (f.edge !== null && f.len > 20 && f.low < 0.3) {
      wins.push({t0: 0.25, t1: f.len - 0.25, y0: 0.15, y1: 5.85, depth: 3.0, back: 'stone'});  // the recessed ground storey's stone wall
    }
    const r = cut(s, surfaces, f.F, wins, col);
    surfaces = r.rest; dropped += r.dropped;
    if (process.env.IJDOCK_DEBUG) console.log('face', f.edge, f.len.toFixed(1), f.low.toFixed(1), f.top.toFixed(1), 'wins', wins.length, 'dropped', r.dropped);
    if (f.edge !== null && f.len > 20 && f.low < 0.3) columns(b, f.F, Array.from({length: Math.floor((f.len - 3) / 7) + 1}, (_, k) => 3.5 + 7 * k), 5.75, 0.3, -1.0, 'stone');
  }
  if (process.env.IJDOCK_DEBUG) console.log('ijdock-office openings dropped', dropped);
  addShell(b, {surfaces: surfaces as Surface[], nativeRing: OFFICE.nativeRing}, {
    wall: 'brick', roof: 'concrete',
    wallFor: w => col(w as Surf),
    roofFor: w => { const ys = w.rings[0].map(p => p[1]); return Math.max(...ys) - Math.min(...ys) < 0.5 ? 'concrete' : 'slate'; },
  });
  s.flush(b);
}
