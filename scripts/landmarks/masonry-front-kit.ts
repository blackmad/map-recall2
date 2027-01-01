/**
 * Hand-placed masonry fronts for round-arched brick landmarks (Paradiso, Stadsschouwburg): walls with openings really cut in, glazing set
 * back in its reveal, brick and stone surrounds, hoods and keystones, corbel arcades, dentils and mouldings.
 *
 * A Front is one wall seen from outside: `t` runs from the viewer's left, `y` up from the pavement, `o` out of the wall. Points on the
 * ground are native metres [x east, z south]. Nothing here describes a building; a builder calls the pieces where the photo shows them.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {declareRetailBay, RETAIL_BAY_DEPTH_M} from './hand-block-kit';

export type Col = Parameters<BuildingTools['add']>[1];
export type P2 = [number, number];
type P3 = [number, number, number];

/** An opening: `rise` is the height of its arch (0 flat, w/2 round), `y1` the crown, `seg` the steps its arch is drawn in (default 10). */
export interface Hole {t: number; w: number; y0: number; y1: number; rise?: number; /** Straight pieces in the arch, for a building with very many of them. */ seg?: number; /** Two arcs that meet in a point; `rise` is then more than half the width. */ pointed?: boolean}

const ARC = 10;
/** Points of a hole's arch from left spring to right spring, grown outward by `g`. */
function archLine(h: Hole, g = 0, seg = h.seg ?? ARC): P2[] {
  const rise = h.rise ?? 0, w = h.w / 2;
  if (rise < 1e-3) return [[h.t - w - g, h.y1 + g], [h.t + w + g, h.y1 + g]];
  if (h.pointed) {
    // each arc is struck from the springing line; grown outward they keep their centres and the point rises
    const R = (rise * rise + w * w) / (2 * w) + g, off = (rise * rise + w * w) / (2 * w) - w, top = Math.acos(off / R), n = Math.max(2, Math.round(seg / 2)), y = h.y1 - rise;
    const side = Array.from({length: n + 1}, (_, k) => { const a = top * k / n; return [R * Math.cos(a) - off, y + R * Math.sin(a)] as P2; });
    return [...side.map(([x, v]): P2 => [h.t - x, v]), ...side.slice(0, -1).reverse().map(([x, v]): P2 => [h.t + x, v])];
  }
  const r = (w * w + rise * rise) / (2 * rise), cy = h.y1 - r, half = rise >= w - 1e-6 ? Math.PI / 2 : Math.asin(Math.min(1, w / r));
  return Array.from({length: seg + 1}, (_, k) => { const a = -half + 2 * half * k / seg; return [h.t + (r + g) * Math.sin(a), cy + (r + g) * Math.cos(a)] as P2; });
}
/** Outline of a hole, counter-clockwise from its lower left, grown by `g` at the sides and top. */
export const outline = (h: Hole, g = 0, seg = h.seg ?? ARC): P2[] => [[h.t - h.w / 2 - g, h.y0], [h.t + h.w / 2 + g, h.y0], ...archLine(h, g, seg).reverse()];
export const round = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1, rise: w / 2});
export const rect = (t0: number, t1: number, y0: number, y1: number): P2[] => [[t0, y0], [t1, y0], [t1, y1], [t0, y1]];

export interface Glazing {frame?: Col; glass?: Col; depth?: number; lights?: number; transoms?: number[]; bar?: number; oculus?: boolean;
  /** The top of the bottom rail, back to the glass: it also ties glass and frame into one window for the checks, however many bars there are. */
  rail?: boolean}

export class Front {
  readonly len: number;
  private readonly m: T.Matrix4;
  constructor(private readonly b: BuildingTools, readonly a: P2, readonly e: P2) {
    this.len = Math.hypot(e[0] - a[0], e[1] - a[1]);
    const tx = (e[0] - a[0]) / this.len, tz = (e[1] - a[1]) / this.len;
    this.m = new T.Matrix4().makeBasis(new T.Vector3(tx, 0, tz), new T.Vector3(0, 1, 0), new T.Vector3(-tz, 0, tx)).setPosition(a[0], 0, a[1]);
  }
  /** Native ground point at (t, o). */
  at(t: number, o = 0): P2 { const v = new T.Vector3(t, 0, o).applyMatrix4(this.m); return [v.x, v.z]; }
  /** Another wall between two (t, o) points of this one, seen from the same side: the cant of a bay window. */
  sub(p: P2, q: P2) { return new Front(this.b, this.at(...p), this.at(...q)); }
  put(g: T.BufferGeometry, c: Col) {
    const n = g.index ? g.toNonIndexed() : g;
    n.deleteAttribute('uv'); n.applyMatrix4(this.m); this.b.add(n, c);
  }
  tris(p: P3[], c: Col) {
    if (!p.length) return;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p.flat(), 3)); g.computeVertexNormals(); this.put(g, c);
  }
  quad(p: P3, q: P3, r: P3, s: P3, c: Col) { this.tris([p, q, r, p, r, s], c); }
  /** A box; the side against the wall is left out when it starts at or behind the wall face. */
  box(t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col) {
    const f: P3[] = [], q = (...v: P3[]) => f.push(v[0], v[1], v[2], v[0], v[2], v[3]);
    q([t0, y0, o1], [t1, y0, o1], [t1, y1, o1], [t0, y1, o1]);
    if (o0 > 0) q([t1, y0, o0], [t0, y0, o0], [t0, y1, o0], [t1, y1, o0]);
    q([t0, y1, o1], [t1, y1, o1], [t1, y1, o0], [t0, y1, o0]); q([t0, y0, o0], [t1, y0, o0], [t1, y0, o1], [t0, y0, o1]);
    q([t1, y0, o1], [t1, y0, o0], [t1, y1, o0], [t1, y1, o1]); q([t0, y0, o0], [t0, y0, o1], [t0, y1, o1], [t0, y1, o0]);
    this.tris(f, c);
  }
  /** A flat sheet facing the street at depth `o`. */
  face(ring: P2[], holes: P2[][], o: number, c: Col) {
    const s = new T.Shape(ring.map(p => new T.Vector2(...p))); s.holes = holes.map(h => new T.Path(h.map(p => new T.Vector2(...p))));
    this.put(new T.ShapeGeometry(s).translate(0, 0, o), c);
  }
  /** A flat rectangle facing the street at depth `o`. */
  patch(t0: number, t1: number, y0: number, y1: number, o: number, c: Col) { this.quad([t0, y0, o], [t1, y0, o], [t1, y1, o], [t0, y1, o], c); }
  /** Edges of a ring from depth o0 (back) to o1 (front), facing out of the ring (`inward`: into it, a reveal). */
  rim(ring: P2[], o0: number, o1: number, c: Col, inward = false, skip: (p: P2, q: P2) => boolean = () => false) {
    const f: P3[] = [];
    ring.forEach((p, i) => {
      const n = ring[(i + 1) % ring.length]; if (skip(p, n)) return;
      const [u, v] = inward ? [n, p] : [p, n];
      f.push([u[0], u[1], o1], [u[0], u[1], o0], [v[0], v[1], o0], [u[0], u[1], o1], [v[0], v[1], o0], [v[0], v[1], o1]);
    });
    this.tris(f, c);
  }
  /** A counter-clockwise ring given thickness. */
  slab(ring: P2[], o0: number, o1: number, c: Col, holes: P2[][] = []) {
    this.face(ring, holes, o1, c); this.rim(ring, o0, o1, c); for (const h of holes) this.rim(h, o0, o1, c, true);
  }
  /** A slab closed at the back too. */
  prism(ring: P2[], o0: number, o1: number, c: Col) { this.slab(ring, o0, o1, c); const g = T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(...p)), []); this.tris(g.flatMap(k => [...k].reverse().map(i => [ring[i][0], ring[i][1], o0] as P3)), c); }
  /** A wall with its openings cut through to `depth`. */
  wall(ring: P2[], holes: Hole[], c: Col, o = 0, depth = 0.24) {
    const rings = holes.map(h => outline(h)); this.face(ring, rings, o, c); for (const r of rings) this.rim(r, o - depth, o, c, true);
  }
  /** Glass at the back of a reveal, its frame, mullions and transoms. */
  glaze(h: Hole, g: Glazing = {}, o = 0) {
    const {frame = 'dark', glass = 'glass', depth = 0.24, lights = 2, transoms = [], bar = 0.07} = g, z = o - depth, inner: Hole = {t: h.t, w: h.w - 2 * bar, y0: h.y0 + bar, y1: h.y1 - bar, seg: h.seg, pointed: h.pointed, rise: h.rise ? h.rise - (h.rise >= h.w / 2 - 1e-6 ? bar : 0) : 0};
    this.face(outline(h), [], z, glass);
    this.face(outline(h), [outline(inner)], z + 0.06, frame);
    if (g.rail) this.quad([inner.t - inner.w / 2, inner.y0, z + 0.06], [inner.t + inner.w / 2, inner.y0, z + 0.06], [inner.t + inner.w / 2, inner.y0, z], [inner.t - inner.w / 2, inner.y0, z], frame);
    const spring = h.y1 - (h.rise ?? 0), top = g.oculus ? spring + 0.05 : h.y1 - bar;
    for (let i = 1; i < lights; i++) {
      const t = h.t - h.w / 2 + h.w * i / lights, dt = Math.abs(t - h.t), r = h.w / 2;
      const y = h.rise && !g.oculus ? spring + (h.rise / r) * Math.sqrt(Math.max(0, r * r - dt * dt)) - bar / 2 : top;
      this.face(rect(t - bar / 2, t + bar / 2, h.y0 + bar, y), [], z + 0.065, frame);
    }
    for (const y of transoms) this.face(rect(h.t - h.w / 2 + bar, h.t + h.w / 2 - bar, y - bar / 2, y + bar / 2), [], z + 0.07, frame);
    if (g.oculus) {
      // two arched lights under a round one
      const r = h.w * 0.17, cy = spring + h.w / 2 - r - bar * 1.6, ring = (q: number) => Array.from({length: 10}, (_, k) => [h.t + q * Math.cos(k * Math.PI / 5), cy + q * Math.sin(k * Math.PI / 5)] as P2);
      this.face(ring(r), [ring(r - bar * 0.8)], z + 0.075, frame);
      for (const s of [-1, 1]) { const l: Hole = round(h.t + s * h.w / 4, h.w / 2 - bar, spring - 0.05, spring + h.w / 4 - bar); const a = archLine(l, bar * 0.4, 6), n = archLine(l, -bar * 0.4, 6); this.face([...n, ...a.reverse()].reverse(), [], z + 0.075, frame); }
    }
  }
  /** Cut-out filled with more wall: a blind panel. Its wall must carry the hole. */
  blind(h: Hole, c: Col, depth = 0.12, o = 0) { this.face(outline(h), [], o - depth, c); }
  /** A band round an opening's jambs and head, `w` wide, standing `out` proud. */
  surround(h: Hole, c: Col, w = 0.18, out = 0.05, o = 0) {
    const outer = outline(h, w), inner = outline(h), [ol, or, ...oa] = outer, [il, ir, ...ia] = inner;
    const ring: P2[] = [il, ol, ...oa.reverse(), or, ir, ...ia].reverse();
    this.face(ring, [], o + out, c); this.rim(ring, o, o + out, c, false, (p, q) => Math.abs(p[1] - h.y0) < 1e-6 && Math.abs(q[1] - h.y0) < 1e-6);
  }
  /** The arch alone, `gap` outside the opening. */
  hood(h: Hole, c: Col, w = 0.2, out = 0.08, gap = 0, o = 0) {
    const i = archLine(h, gap), a = archLine(h, gap + w), ring = [...i, ...a.reverse()].reverse();
    this.face(ring, [], o + out, c); this.rim(ring, o, o + out, c);
  }
  keystone(h: Hole, c: Col, w = 0.3, y0 = -0.05, y1 = 0.45, out = 0.14, o = 0) {
    this.slab([[h.t - w * 0.38, h.y1 + y0], [h.t + w * 0.38, h.y1 + y0], [h.t + w / 2, h.y1 + y1], [h.t - w / 2, h.y1 + y1]], o, o + out, c);
  }
  /** Blocks in the jambs and head of an opening: striped stone and brick. */
  voussoirs(h: Hole, c: Col, n: number, r0 = 0, r1 = 0.45, out = 0.07, o = 0) {
    const w = h.w / 2, rise = h.rise ?? 0; if (rise < 1e-3) return;
    const r = (w * w + rise * rise) / (2 * rise), cy = h.y1 - r, half = rise >= w - 1e-6 ? Math.PI / 2 : Math.asin(w / r), step = 2 * half / (2 * n - 1);
    for (let k = 0; k < n; k++) { const a0 = -half + 2 * k * step, a1 = a0 + step, p = (a: number, q: number): P2 => [h.t + (r + q) * Math.sin(a), cy + (r + q) * Math.cos(a)]; this.slab([p(a1, r0), p(a1, r1), p(a0, r1), p(a0, r0)], o, o + out, c); }
  }
  /** Flat lintel of three splayed stones. */
  splayed(h: Hole, c: Col, th = 0.45, out = 0.06, o = 0, w = 0.26) {
    for (const s of [-1, 0, 1]) { const t = h.t + s * (h.w / 2 - 0.05), k = s * 0.1; this.slab([[t - w / 2, h.y1], [t + w / 2, h.y1], [t + w / 2 + k + 0.05, h.y1 + th], [t - w / 2 + k - 0.05, h.y1 + th]], o, o + out, c); }
  }
  /** Repeated small blocks: dentils, toothed friezes, corbel tables. */
  dentils(t0: number, t1: number, y0: number, y1: number, pitch: number, fill: number, out: number, c: Col, o = 0) {
    const n = Math.max(1, Math.round((t1 - t0) / pitch)), p = (t1 - t0) / n;
    for (let i = 0; i < n; i++) { const t = t0 + (i + 0.5) * p; this.box(t - p * fill / 2, t + p * fill / 2, y0, y1, o, o + out, c); }
  }
  /** One corbel-table bay: a sheet with a round notch below, between white brackets at its ends. `lift` raises it (a raking gable). */
  corbelArches(t0: number, t1: number, y0: number, y1: number, pitch: number, wall: Col, bracket: Col | null, out = 0.14, o = 0, lift: (t: number) => number = () => 0) {
    const n = Math.max(1, Math.round((t1 - t0) / pitch)), p = (t1 - t0) / n, r = p * 0.36;
    for (let i = 0; i < n; i++) {
      const a = t0 + i * p, m = a + p / 2, y = lift(m), s = y0 + y, top = y1 + y;
      const arc = Array.from({length: 7}, (_, k) => { const g = Math.PI * k / 6; return [m + r * Math.cos(g), s + r * Math.sin(g)] as P2; });
      const ring: P2[] = [[a, s], [m - r, s], ...arc.reverse().slice(1, -1), [m + r, s], [a + p, s], [a + p, top], [a, top]];
      this.face(ring, [], o + out, wall); this.rim(ring, o, o + out, wall, false, (u, v) => Math.abs(u[0] - v[0]) < 1e-6 && Math.abs(u[1] - v[1]) > 0.1);
    }
    if (bracket) for (let i = 0; i <= n; i++) { const t = Math.min(t1 - 0.09, Math.max(t0 + 0.09, t0 + i * p)), y = lift(Math.min(t1 - p / 2, Math.max(t0 + p / 2, t))); this.box(t - 0.09, t + 0.09, y0 + y - 0.42, y0 + y + 0.02, o, o + out + 0.03, bracket); }
  }
  /** A moulding: the profile [o, y] run from t0 to t1, with its ends closed. */
  run(profile: P2[], t0: number, t1: number, c: Col, back = false) {
    const f: P3[] = [];
    profile.forEach((p, i) => { const q = profile[(i + 1) % profile.length]; if (!back && p[0] <= 0 && q[0] <= 0) return; f.push([t0, p[1], p[0]], [t1, p[1], p[0]], [t1, q[1], q[0]], [t0, p[1], p[0]], [t1, q[1], q[0]], [t0, q[1], q[0]]); });
    this.tris(f, c);
    for (const [t, s] of [[t0, -1], [t1, 1]] as const) for (const k of T.ShapeUtils.triangulateShape(profile.map(p => new T.Vector2(...p)), [])) { const v = k.map(i => [t, profile[i][1], profile[i][0]] as P3); this.tris(s < 0 ? v : v.reverse(), c); }
  }
  /** A square-edged string course. */
  band(t0: number, t1: number, y0: number, y1: number, out: number, c: Col, o = 0) { this.box(t0, t1, y0, y1, o, o + out, c); }
  /** Cylinder standing at (t, o). */
  column(t: number, o: number, y0: number, y1: number, r: number, c: Col, seg = 8) { this.put(new T.CylinderGeometry(r, r, y1 - y0, seg, 1, true).translate(t, (y0 + y1) / 2, o), c); }
  disc(t: number, y: number, r: number, o: number, c: Col, seg = 14) { this.put(new T.CircleGeometry(r, seg).translate(t, y, o), c); }
}

/** A roof sheet through native points (x, y, z), turned to face up. */
export function roof(b: BuildingTools, pts: P3[], c: Col) {
  const f: number[] = [];
  for (let i = 1; i + 1 < pts.length; i++) {
    const [p, q, r] = [pts[0], pts[i], pts[i + 1]], ny = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]);
    f.push(...p, ...(ny >= 0 ? [...q, ...r] : [...r, ...q]));
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); b.add(g, c);
}

/** The hole between two t's and two heights. */
export const opening = (t0: number, t1: number, y0: number, y1: number): Hole => ({t: (t0 + t1) / 2, w: t1 - t0, y0, y1});

/** Plain walls up to `y` along a ground ring in BAG order (outside on the viewer's side), without the edges listed in `skip`. */
export function ringWalls(b: BuildingTools, ring: P2[], y: number, c: Col, skip: number[] = [], y0 = 0) {
  ring.forEach((p, i) => { if (!skip.includes(i)) { const f = new Front(b, p, ring[(i + 1) % ring.length]); f.patch(0, f.len, y0, y, 0, c); } });
}

/** A flat roof over a ground ring, facing up. */
export function deck(b: BuildingTools, ring: P2[], y: number, c: Col) {
  const at = ring.map(p => new T.Vector2(...p)), f: P3[] = T.ShapeUtils.triangulateShape(at, []).flatMap(k => {
    const [p, q, r] = k.map(i => ring[i]), up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) >= 0;
    return (up ? [p, q, r] : [p, r, q]).map(v => [v[0], y, v[1]] as P3);
  });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f.flat(), 3)); g.computeVertexNormals(); b.add(g, c);
}

/** A box on a front closed on all sides, for pieces that stand free of the wall. */
export function solidBox(f: Front, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col) {
  f.put(new T.BoxGeometry(t1 - t0, y1 - y0, o1 - o0).translate((t0 + t1) / 2, (y0 + y1) / 2, (o0 + o1) / 2), c);
}

/**
 * A curved bay on a Front: the arc of a circle standing `proj` out of the wall over t0..t1. Along it `s` runs from the viewer's left
 * (0..len, metres of arc), `y` up, `o` out along the arc's own normal. Openings are cut and glazed on the curve.
 */
export class Bow {
  readonly len: number;
  readonly r: number;
  private readonly half: number;
  private readonly mid: number;
  constructor(readonly F: Front, readonly t0: number, readonly t1: number, readonly proj: number, readonly base = 0) {
    const a = (t1 - t0) / 2; this.mid = (t0 + t1) / 2;
    this.r = (a * a + proj * proj) / (2 * proj); this.half = Math.asin(a / this.r); this.len = 2 * this.half * this.r;
  }
  /** Front coordinates of (s, y, o). */
  p(s: number, y: number, o: number): P3 { const g = -this.half + s / this.r; return [this.mid + (this.r + o) * Math.sin(g), y, this.base + (this.r + o) * Math.cos(g) - (this.r - this.proj)]; }
  /** The s that stands over t on the wall. */
  sAt(t: number): number { return (Math.asin((t - this.mid) / this.r) + this.half) * this.r; }
  private cuts(s0: number, s1: number, step = 0.17): number[] { const n = Math.max(1, Math.ceil((s1 - s0) / this.r / step)); return Array.from({length: n + 1}, (_, k) => s0 + (s1 - s0) * k / n); }
  private quads(q: [P3, P3, P3, P3][], c: Col) { this.F.tris(q.flatMap(([a, b, d, e]) => [a, b, d, a, d, e]), c); }
  /** The sheet at depth o between two heights, each a number or a function of s. */
  sheet(s0: number, s1: number, lo: number | ((s: number) => number), hi: number | ((s: number) => number), o: number, c: Col, step = 0.17) {
    const L = typeof lo === 'number' ? () => lo : lo, H = typeof hi === 'number' ? () => hi : hi, k = this.cuts(s0, s1, step);
    this.quads(k.slice(1).map((b, i) => [this.p(k[i], L(k[i]), o), this.p(b, L(b), o), this.p(b, H(b), o), this.p(k[i], H(k[i]), o)]), c);
  }
  /** A ledge between two depths at a height (`up`: its upper side). */
  ledge(s0: number, s1: number, y: number | ((s: number) => number), o0: number, o1: number, up: boolean, c: Col, step = 0.17) {
    const Y = typeof y === 'number' ? () => y : y, k = this.cuts(s0, s1, step);
    this.quads(k.slice(1).map((b, i) => { const a = k[i], q: [P3, P3, P3, P3] = [this.p(a, Y(a), o1), this.p(b, Y(b), o1), this.p(b, Y(b), o0), this.p(a, Y(a), o0)]; return up ? q : [q[3], q[2], q[1], q[0]]; }), c);
  }
  private end(s: number, y0: number, y1: number, o0: number, o1: number, right: boolean, c: Col) {
    const q: [P3, P3, P3, P3] = [this.p(s, y0, o1), this.p(s, y0, o0), this.p(s, y1, o0), this.p(s, y1, o1)]; this.quads([right ? q : [q[3], q[2], q[1], q[0]]], c);
  }
  /** A curved band or block. */
  box(s0: number, s1: number, y0: number, y1: number, o0: number, o1: number, c: Col) {
    this.sheet(s0, s1, y0, y1, o1, c); this.ledge(s0, s1, y1, o0, o1, true, c); this.ledge(s0, s1, y0, o0, o1, false, c);
    this.end(s0, y0, y1, o0, o1, false, c); this.end(s1, y0, y1, o0, o1, true, c);
  }
  /** Floor or soffit filling the bay's plan out to depth o. */
  plate(y: number, o: number, up: boolean, c: Col) {
    const k = this.cuts(0, this.len), f: P3[] = [];
    for (let i = 1; i < k.length; i++) {
      const a = this.p(k[i - 1], y, o), b = this.p(k[i], y, o), d: P3 = [b[0], y, this.base], e: P3 = [a[0], y, this.base];
      f.push(...(up ? [a, b, d, a, d, e] : [e, d, b, e, b, a]));
    }
    this.F.tris(f, c);
  }
  /** Height of a hole's head at s (`h.t` is a place along the arc). */
  head(h: Hole, g = 0): (s: number) => number {
    const rise = h.rise ?? 0, w = h.w / 2; if (rise < 1e-3) return () => h.y1 + g;
    const r = (w * w + rise * rise) / (2 * rise), cy = h.y1 - r; return s => cy + Math.sqrt(Math.max(0, (r + g) ** 2 - (s - h.t) ** 2));
  }
  /** The bay's wall from y0 to y1 with its openings cut to `depth`; holes may stand above each other on one centre line. */
  wall(y0: number, y1: number, holes: Hole[], c: Col, depth = 0.18) {
    const e = [...new Set([0, this.len, ...holes.flatMap(h => [h.t - h.w / 2, h.t + h.w / 2])].map(v => Math.round(v * 1e4) / 1e4))].sort((a, b) => a - b);
    for (let i = 1; i < e.length; i++) {
      const m = (e[i] + e[i - 1]) / 2, on = holes.filter(h => Math.abs(h.t - m) < h.w / 2).sort((a, b) => a.y0 - b.y0);
      let lo: number | ((s: number) => number) = y0;
      const arched = on.some(h => h.rise);
      for (const h of on) { if (h.y0 > (typeof lo === 'number' ? lo : -1) + 1e-6) this.sheet(e[i - 1], e[i], lo, h.y0, 0, c, arched ? 0.09 : 0.17); lo = this.head(h); }
      this.sheet(e[i - 1], e[i], lo, y1, 0, c, arched ? 0.09 : 0.17);
    }
    for (const h of holes) {
      const a = h.t - h.w / 2, b = h.t + h.w / 2, sp = h.y1 - (h.rise ?? 0), st = h.rise ? 0.09 : 0.17;
      this.ledge(a, b, h.y0, -depth, 0, true, c); this.ledge(a, b, this.head(h), -depth, 0, false, c, st);
      this.end(a, h.y0, sp, -depth, 0, true, c); this.end(b, h.y0, sp, -depth, 0, false, c);
    }
  }
  /** Flat patch facing out: what a sash is drawn with, the same call as `Front.patch`. */
  patch(s0: number, s1: number, y0: number, y1: number, o: number, c: Col) { this.sheet(s0, s1, y0, y1, o, c); }
}

/** Capitals, and the small letters asked for so far, as strokes on a unit cell (x from the left, y from the foot). */
const STROKES: Record<string, P2[][]> = {
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.35], [0.8, 0.35]]], B: [[[0, 0], [0, 1], [0.8, 0.95], [0.85, 0.6], [0, 0.52]], [[0.85, 0.5], [1, 0.25], [0.8, 0], [0, 0]]],
  C: [[[1, 0.85], [0.75, 1], [0.25, 1], [0, 0.75], [0, 0.25], [0.25, 0], [0.75, 0], [1, 0.15]]],
  D: [[[0, 0], [0, 1], [0.65, 1], [1, 0.7], [1, 0.3], [0.65, 0], [0, 0]]], E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.5], [0.8, 0.5]]], F: [[[1, 1], [0, 1], [0, 0]], [[0, 0.5], [0.8, 0.5]]],
  G: [[[1, 0.85], [0.7, 1], [0.2, 1], [0, 0.75], [0, 0.25], [0.2, 0], [0.8, 0], [1, 0.2], [1, 0.45], [0.6, 0.45]]], H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]], I: [[[0.5, 0], [0.5, 1]]],
  J: [[[0.9, 1], [0.9, 0.2], [0.65, 0], [0.3, 0], [0.1, 0.2]]], K: [[[0, 0], [0, 1]], [[1, 1], [0, 0.42]], [[0.35, 0.6], [1, 0]]], L: [[[0, 1], [0, 0], [1, 0]]], M: [[[0, 0], [0, 1], [0.5, 0.35], [1, 1], [1, 0]]],
  N: [[[0, 0], [0, 1], [1, 0], [1, 1]]], O: [[[0.25, 0], [0, 0.25], [0, 0.75], [0.25, 1], [0.75, 1], [1, 0.75], [1, 0.25], [0.75, 0], [0.25, 0]]], P: [[[0, 0], [0, 1], [0.8, 1], [1, 0.8], [0.8, 0.48], [0, 0.48]]],
  Q: [[[0.25, 0], [0, 0.25], [0, 0.75], [0.25, 1], [0.75, 1], [1, 0.75], [1, 0.25], [0.75, 0], [0.25, 0]], [[0.6, 0.3], [1, -0.08]]],
  R: [[[0, 0], [0, 1], [0.8, 1], [1, 0.8], [0.8, 0.48], [0, 0.48]], [[0.5, 0.48], [1, 0]]], S: [[[1, 0.85], [0.75, 1], [0.2, 1], [0, 0.75], [0.2, 0.52], [0.8, 0.48], [1, 0.25], [0.8, 0], [0.25, 0], [0, 0.15]]],
  T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]], U: [[[0, 1], [0, 0.25], [0.25, 0], [0.75, 0], [1, 0.25], [1, 1]]], V: [[[0, 1], [0.5, 0], [1, 1]]], W: [[[0, 1], [0.25, 0], [0.5, 0.7], [0.75, 0], [1, 1]]], X: [[[0, 0], [1, 1]], [[0, 1], [1, 0]]], Y: [[[0, 1], [0.5, 0.5], [1, 1]], [[0.5, 0.5], [0.5, 0]]], Z: [[[0, 1], [1, 1], [0, 0], [1, 0]]],
  d: [[[1, 1], [1, 0]], [[1, 0.52], [0.8, 0.68], [0.2, 0.68], [0, 0.5], [0, 0.18], [0.2, 0], [0.8, 0], [1, 0.16]]], e: [[[0, 0.36], [1, 0.36], [1, 0.5], [0.8, 0.68], [0.2, 0.68], [0, 0.5], [0, 0.18], [0.2, 0], [0.95, 0.02]]],
  m: [[[0, 0], [0, 0.68]], [[0, 0.55], [0.18, 0.68], [0.38, 0.68], [0.5, 0.55], [0.5, 0]], [[0.5, 0.55], [0.65, 0.68], [0.88, 0.68], [1, 0.55], [1, 0]]], o: [[[0.2, 0], [0, 0.18], [0, 0.5], [0.2, 0.68], [0.8, 0.68], [1, 0.5], [1, 0.18], [0.8, 0], [0.2, 0]]],
  s: [[[0.95, 0.6], [0.75, 0.68], [0.2, 0.68], [0, 0.52], [0.2, 0.37], [0.8, 0.32], [1, 0.17], [0.8, 0], [0.2, 0], [0, 0.08]]], u: [[[0, 0.68], [0, 0.18], [0.2, 0], [0.8, 0], [1, 0.16]], [[1, 0.68], [1, 0]]],
  a: [[[1, 0.68], [1, 0]], [[1, 0.5], [0.8, 0.68], [0.2, 0.68], [0, 0.5], [0, 0.18], [0.2, 0], [0.8, 0], [1, 0.16]]], c: [[[0.95, 0.55], [0.8, 0.68], [0.2, 0.68], [0, 0.5], [0, 0.18], [0.2, 0], [0.8, 0], [0.95, 0.12]]],
  i: [[[0.5, 0], [0.5, 0.68]], [[0.5, 0.88], [0.5, 1]]], n: [[[0, 0], [0, 0.68]], [[0, 0.5], [0.25, 0.68], [0.75, 0.68], [1, 0.5], [1, 0]]], t: [[[0.4, 0.95], [0.4, 0.15], [0.55, 0], [0.9, 0]], [[0.1, 0.68], [0.85, 0.68]]], y: [[[0, 0.68], [0.5, 0]], [[1, 0.68], [0.3, -0.3]]],
  1: [[[0.25, 0.8], [0.55, 1], [0.55, 0]]],
  8: [[[0.25, 0.53], [0.08, 0.75], [0.25, 1], [0.75, 1], [0.92, 0.75], [0.75, 0.53], [0.25, 0.53], [0, 0.28], [0.25, 0], [0.75, 0], [1, 0.28], [0.75, 0.53]]],
  g: [[[1, 0.68], [1, -0.15], [0.8, -0.3], [0.1, -0.3]], [[1, 0.52], [0.8, 0.68], [0.2, 0.68], [0, 0.5], [0, 0.18], [0.2, 0], [0.8, 0], [1, 0.16]]],
  h: [[[0, 0], [0, 1]], [[0, 0.52], [0.25, 0.68], [0.8, 0.68], [1, 0.5], [1, 0]]],
  '&': [[[1, 0], [0.2, 0.75], [0.25, 1], [0.6, 1], [0.65, 0.75], [0, 0.3], [0.2, 0], [0.6, 0], [1, 0.4]]],
};

/** Cut-out capitals on a front, centred on t: `cap` high, squeezed to `max` metres, `stroke` half a stroke's width in cap heights. Flat faces, so they keep the slot of their colour
 * (`BuildingTools.sign` letters are a texture and take none). `thick` makes them solid bars, for letters that stand free on a roof. */
export function strokeLetters(f: Front, text: string, t: number, y: number, o: number, cap: number, c: Col, max: number, stroke = 0.09, thick = 0) {
  const step = 0.95 * cap, w = Math.min(0.62 * cap, 0.62 * cap * max / (text.length * step)), adv = Math.min(step, max / text.length), th = cap * stroke;
  [...text].forEach((ch, k) => {
    const x0 = t + (k - (text.length - 1) / 2) * adv - w / 2;
    for (const line of STROKES[ch] ?? []) for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]].map(([u, v]) => [x0 + u * w, y + (v - 0.5) * cap]), L = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L * th, dy = (q[1] - p[1]) / L * th, e = 0.9;
      const bar: P2[] = [[p[0] - dx * e + dy, p[1] - dy * e - dx], [q[0] + dx * e + dy, q[1] + dy * e - dx], [q[0] + dx * e - dy, q[1] + dy * e + dx], [p[0] - dx * e - dy, p[1] - dy * e + dx]];
      if (thick) f.prism(bar, o - thick, o, c); else f.face(bar, [], o, c);
    }
  });
}

/** An open retail bay in a front whose wall already carries the hole: the lined void from t0 to t1 and its sidecar record (hand-block-kit
 * `faceRetailBay` for a `Front`); the live shop layer draws the tenant's front in it.
 * `more` adds to the record: signs on a beam, a set-back behind an arcade. */
export function openShop(f: Front, t0: number, t1: number, [y0, y1]: [number, number], wallCol: Col, depth = RETAIL_BAY_DEPTH_M, more: Partial<Parameters<typeof declareRetailBay>[0]> = {}) {
  const v: Col = 'voidLining', d = -depth;
  f.patch(t0, t1, y0, y1, d, v);
  f.quad([t0, y0, d], [t0, y0, 0], [t0, y1, 0], [t0, y1, d], v); f.quad([t1, y0, 0], [t1, y0, d], [t1, y1, d], [t1, y1, 0], v);
  f.quad([t0, y0, 0], [t0, y0, d], [t1, y0, d], [t1, y0, 0], v); f.quad([t0, y1, d], [t0, y1, 0], [t1, y1, 0], [t1, y1, d], v);
  const a = f.at(t0), b = f.at(t1), o = f.at(t0, 1);
  declareRetailBay({front: null, s: [t0, t1], a, b, n: [o[0] - a[0], o[1] - a[1]], y0, y1, depthM: depth, askedDepthM: depth, wallCol, ...more});
}
