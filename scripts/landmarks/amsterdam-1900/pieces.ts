/**
 * Pieces of Amsterdam's 1890-1910 street houses, modelled by hand from photos and reused from house to house.
 *
 * Each piece is finished geometry with sizes as arguments: a sash window under its arch, balcony doors, an iron balcony, the white
 * console cornice, a gable, the mansard with its roof lights, a two-storey bay window, a shop front. A house is a plain function that
 * calls them (clercq-row-builder.ts). First measured on De Clercqstraat 38 (panorama recording_2025-07-03_08-35-58_00458, Gemeente
 * Amsterdam, CC BY 4.0).
 */
import * as T from 'three';
import type {BuildingTools} from '../cultural-builders';
import {declareRetailBay, type P2} from '../hand-block-kit';

export type Col = Parameters<BuildingTools['add']>[1];
export type Pt = [number, number];
/** Where a front stands: its left foot and right foot (native x, z), seen from the street. */
export type HouseFrame = {a: P2; b: P2};

/** The colours a house's pieces take. */
export interface Look {wall: Col; arch: Col; frame: Col; sash: Col; sill: Col; iron: Col; trim: Col; roof: Col; glass: Col}

/** Points of a segmental arch from its left spring to its right spring, by way of the crown. */
export function archPoints(t: number, w: number, spring: number, crown: number, seg = crown - spring > 0.4 ? 14 : 8): Pt[] {
  const h = crown - spring, r = (w * w / 4 + h * h) / (2 * h), cy = crown - r, a = Math.asin(Math.min(1, w / 2 / r));
  const half = h > w / 2 ? Math.PI - a : a;
  return Array.from({length: seg + 1}, (_, k) => {
    const g = -half + 2 * half * k / seg;
    return [t + r * Math.sin(g), cy + r * Math.cos(g)] as Pt;
  });
}

const faceGeometry = (ring: Pt[], holes: Pt[][]) => {
  const s = new T.Shape(ring.map(p => new T.Vector2(...p)));
  s.holes = holes.map(h => new T.Path(h.map(p => new T.Vector2(...p))));
  return new T.ShapeGeometry(s);
};
/** The same sheet seen from behind. */
function flipped(g: T.BufferGeometry) {
  const n = g.toNonIndexed(), p = n.getAttribute('position');
  for (let i = 0; i < p.count; i += 3) {
    const [x, y, z] = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)];
    p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2));
    p.setXYZ(i + 2, x, y, z);
  }
  n.computeVertexNormals();
  return n;
}

/** Draws in a front's own frame: t along the front from the viewer's left, y up from the pavement, o out of the wall. */
export class Pen {
  private readonly m: T.Matrix4;
  constructor(private readonly b: BuildingTools, readonly f: HouseFrame) {
    const len = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), tx = (f.b[0] - f.a[0]) / len, tz = (f.b[1] - f.a[1]) / len;
    this.m = new T.Matrix4().makeBasis(new T.Vector3(tx, 0, tz), new T.Vector3(0, 1, 0), new T.Vector3(-tz, 0, tx)).setPosition(f.a[0], 0, f.a[1]);
  }
  put(g: T.BufferGeometry, c: Col) {
    const n = g.index ? g.toNonIndexed() : g;
    n.deleteAttribute('uv');
    n.applyMatrix4(this.m);
    this.b.add(n, c);
  }
  /** A box between two corners (t, y, o). */
  box(t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col) {
    const g = new T.BoxGeometry(t1 - t0, y1 - y0, o1 - o0).toNonIndexed().translate((t0 + t1) / 2, (y0 + y1) / 2, (o0 + o1) / 2);
    // the back of a box that grows out of the wall is inside it
    if (o0 <= 0 && o1 > 0) for (const a of ['position', 'normal', 'uv']) { const v = g.getAttribute(a) as T.BufferAttribute; g.setAttribute(a, new T.BufferAttribute(v.array.slice(0, 30 * v.itemSize), v.itemSize)); }
    this.put(g, c);
  }
  /** An upright bar, three-sided with an edge to the street; its ends meet a rail and a floor. */
  bar(t: number, o: number, y0: number, y1: number, w: number, c: Col) {
    const e: Pt[] = [[t, o + w * 0.6], [t + w * 0.55, o - w * 0.4], [t - w * 0.55, o - w * 0.4]];
    e.forEach((p, k) => { const q = e[(k + 1) % 3]; this.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], c); });
  }
  /** A flat polygon (t, y) with holes, facing the street at depth o. */
  face(ring: Pt[], holes: Pt[][], o: number, c: Col) {
    this.put(faceGeometry(ring, holes).translate(0, 0, o), c);
  }
  /**
   * A flat polygon (t, y) given thickness from o0 out to o1. Its back is left out unless `back` (a free-standing gable), and so
   * are its outer edges with `rim` false (a frame set in its opening): neither is ever seen, and a row has hundreds.
   */
  slab(ring: Pt[], o0: number, o1: number, c: Col, holes: Pt[][] = [], s: {back?: boolean; rim?: boolean} = {}) {
    this.face(ring, holes, o1, c);
    if (s.back) this.put(flipped(faceGeometry(ring, holes).translate(0, 0, o0)), c);
    const area = (r: Pt[]) => r.reduce((v, q, i) => { const n = r[(i + 1) % r.length]; return v + q[0] * n[1] - n[0] * q[1]; }, 0);
    for (const [r, out] of [...(s.rim === false ? [] : [[ring, 1] as const]), ...holes.map(h => [h, -1] as const)]) {
      const ccw = area(r) * out > 0;
      const quads: [number, number, number][] = [];
      r.forEach((q, i) => {
        const n = r[(i + 1) % r.length];
        if (Math.hypot(n[0] - q[0], n[1] - q[1]) < 1e-6) return;
        const [u, v] = ccw ? [q, n] : [n, q];
        quads.push([u[0], u[1], o1], [u[0], u[1], o0], [v[0], v[1], o0], [u[0], u[1], o1], [v[0], v[1], o0], [v[0], v[1], o1]);
      });
      if (quads.length) this.tris(quads, c);
    }
  }
  /** A profile (o, y) run along the front from t0 to t1. */
  run(profile: Pt[], t0: number, t1: number, c: Col) {
    const s = new T.Shape(profile.map(p => new T.Vector2(...p)));
    const g = new T.ExtrudeGeometry(s, {depth: t1 - t0, bevelEnabled: false});
    // (x, y, z) = (o, y, along) -> (t, y, o), keeping the winding: t runs against the extrusion
    this.put(g.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0), new T.Vector3(-1, 0, 0)).setPosition(t1, 0, 0)), c);
  }
  tris(pts: [number, number, number][], c: Col) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3));
    g.computeVertexNormals();
    this.put(g, c);
  }
  quad(p: [number, number, number], q: [number, number, number], r: [number, number, number], s: [number, number, number], c: Col) {
    this.tris([p, q, r, p, r, s], c);
  }
}

export const rect = (t0: number, t1: number, y0: number, y1: number): Pt[] => [[t0, y0], [t1, y0], [t1, y1], [t0, y1]];
/** An opening's outline: a rectangle under an arch. */
export const opening = (t: number, w: number, y0: number, spring: number, crown: number): Pt[] =>
  [[t - w / 2, y0], [t + w / 2, y0], ...archPoints(t, w, spring, crown).reverse()];

/** The opening's cheeks and soffit, from the wall face back to `depth`. An opening that runs on into the wall over or under this one (it stops 0.2 to 5 mm short
 * of `wall`'s edge) has no cheek there. */
export function reveal(p: Pen, ring: Pt[], depth: number, c: Col, wall: Pt[] = []) {
  const ys = wall.map(q => q[1]), runsOn = (y: number) => [Math.min(...ys), Math.max(...ys)].some(e => Math.abs(y - e) > 0.0002 && Math.abs(y - e) < 0.005);
  ring.forEach((q, i) => {
    const r = ring[(i + 1) % ring.length];
    if (runsOn(q[1]) && runsOn(r[1])) return;
    p.quad([q[0], q[1], 0], [q[0], q[1], -depth], [r[0], r[1], -depth], [r[0], r[1], 0], c);
  });
}


/** A window or door head: `spring` is where the arch starts, `crown` its top. */
export interface Hole {t: number; w: number; sill: number; spring: number; crown: number}
export const holeRing = (h: Hole): Pt[] => opening(h.t, h.w, h.sill, h.spring, h.crown);

/** The brick arch over an opening: one thin, shallow band, barely proud of the wall. `reach` cuts its ends upright that far from the
 *  axis, where balcony corbels stand beside the opening; `skew` sets a darker block at each end. (David, 2026-12-22: the first arches were
 *  too thick, heavy and overlapping.) */
export function archRing(p: Pen, h: Hole, c: Col, o: {th?: number; reach?: number; skew?: Col} = {}) {
  const {t, w, spring, crown} = h, th = o.th ?? 0.2, reach = o.reach ?? Infinity, n = crown - spring > 0.4 ? 14 : 8;
  const inner = archPoints(t, w, spring, crown, n), k = crown - spring, r = (w * w / 4 + k * k) / (2 * k), cy = crown - r;
  const out = inner.map(([x, y]) => { const f = (r + th) / r; return [t + Math.max(-reach, Math.min(reach, (x - t) * f)), cy + (y - cy) * f] as Pt; });
  // its face and its upper edge; the lower one is a hair's breadth over the opening's own soffit
  p.face([...inner, ...[...out].reverse()], [], 0.015, c);
  for (let i = 0; i + 1 < out.length; i++) p.quad([...out[i], 0.015], [...out[i + 1], 0.015], [...out[i + 1], -0.01], [...out[i], -0.01], c);
  if (o.skew) for (const [i, j] of [[0, 1], [n, n - 1]]) {
    const q = [inner[i], inner[j], out[j], out[i]];
    p.slab(i ? q.reverse() : q, 0.0, 0.03, o.skew);
  }
}

/** Glazing depth behind the wall face. */
const D = 0.1;

/** A sash window in a square frame under a brick arch: frame, sashes with the transom a third down, stone sill. `gap` is the brickwork
 *  between the frame and the spring of the arch. Adds its hole. */
export function sashWindow(p: Pen, holes: Pt[][], k: Look, s: {t: number; w: number; sill: number; head: number; rise?: number; gap?: number; rail?: boolean;
  ring?: Parameters<typeof archRing>[3]; fill?: Col}) {
  const rise = s.rise ?? 0.21, spring = s.head + (s.gap ?? 0.04), h: Hole = {t: s.t, w: s.w, sill: s.sill, spring, crown: spring + rise};
  const a = s.t - s.w / 2, z = s.t + s.w / 2, tr = s.head - (s.head - s.sill) * 0.315;
  // a rise of exactly 0 is a square opening with no brick arch of its own
  holes.push(rise ? holeRing(h) : rect(a, z, s.sill, s.head));
  p.slab(rect(a, z, s.sill, s.head), -D - 0.12, -D, k.frame, [rect(a + 0.07, z - 0.07, s.sill + 0.07, s.head - 0.07)], {rim: false});
  p.slab(rect(a + 0.07, z - 0.07, tr - 0.05, s.head - 0.07), -D - 0.12, -D - 0.04, k.sash, [rect(a + 0.12, z - 0.12, tr + 0.04, s.head - 0.12)], {rim: false});
  p.slab(rect(a + 0.07, z - 0.07, s.sill + 0.07, tr - 0.05), -D - 0.14, -D - 0.07, k.sash, [rect(a + 0.12, z - 0.12, s.sill + 0.15, tr - 0.1)], {rim: false});
  p.face(rect(a + 0.06, z - 0.06, s.sill + 0.06, s.head - 0.06), [], -D - 0.115, k.glass);
  if (s.rail) p.box(a + 0.02, z - 0.02, s.sill + 0.26, s.sill + 0.3, -D, -D + 0.04, k.frame);
  p.box(a - 0.06, z + 0.06, s.sill - 0.13, s.sill, -D, 0.07, k.sill);
  if (!rise) return;
  overFrame(p, h, s.head, s.fill ?? k.wall);
  archRing(p, h, k.arch, s.ring);
}

/** The brickwork (or plaster) between a square frame's top and the arch. */
function overFrame(p: Pen, h: Hole, head: number, c: Col) {
  p.face([[h.t - h.w / 2, head], [h.t + h.w / 2, head], ...archPoints(h.t, h.w, h.spring, h.crown).reverse()], [], -D + 0.01, c);
}

/** Double doors onto a balcony, transom level with the windows'. Adds its hole. */
export function balconyDoors(p: Pen, holes: Pt[][], k: Look, s: {t: number; w: number; foot: number; head: number; rise?: number;
  ring?: Parameters<typeof archRing>[3]; fill?: Col}) {
  const rise = s.rise ?? 0.21, h: Hole = {t: s.t, w: s.w, sill: s.foot, spring: s.head + 0.04, crown: s.head + 0.04 + rise};
  const a = s.t - s.w / 2, z = s.t + s.w / 2, tr = s.head - 0.7;
  holes.push(rise ? holeRing(h) : rect(a, z, s.foot, s.head));
  p.slab(rect(a, z, s.foot, s.head), -D - 0.12, -D, k.frame, [rect(a + 0.07, z - 0.07, s.foot + 0.04, s.head - 0.07)], {rim: false});
  p.slab(rect(a + 0.07, z - 0.07, tr - 0.05, s.head - 0.07), -D - 0.12, -D - 0.04, k.sash, [rect(a + 0.12, z - 0.12, tr + 0.05, s.head - 0.12)], {rim: false});
  for (const [l, r] of [[a + 0.07, s.t], [s.t, z - 0.07]] as Pt[]) {
    p.slab(rect(l, r, s.foot + 0.04, tr - 0.05), -D - 0.14, -D - 0.05, k.sash, [rect(l + 0.09, r - 0.09, s.foot + 0.45, tr - 0.14)], {rim: false});
  }
  p.face(rect(a + 0.06, z - 0.06, s.foot + 0.04, s.head - 0.06), [], -D - 0.115, k.glass);
  if (!rise) return;
  overFrame(p, h, s.head, s.fill ?? k.wall);
  archRing(p, h, k.arch, s.ring);
}

/** Balcony doors between two side lights in one wide timber frame, a row of small panes over all three. Adds its hole. */
export function tripleDoors(p: Pen, holes: Pt[][], k: Look, s: {t: number; w: number; foot: number; head: number; /** no small panes over the doors */ plain?: boolean}) {
  const a = s.t - s.w / 2, z = s.t + s.w / 2, tr = s.head - 0.62, d = 0.52, ring = rect(a, z, s.foot, s.head), low = s.foot + 0.42;
  holes.push(ring);
  p.slab(ring, -D - 0.12, -D, k.frame, [rect(a + 0.08, s.t - d - 0.04, tr + 0.05, s.head - 0.08), rect(s.t - d + 0.04, s.t + d - 0.04, tr + 0.05, s.head - 0.08), rect(s.t + d + 0.04, z - 0.08, tr + 0.05, s.head - 0.08),
    rect(a + 0.08, s.t - d - 0.04, low, tr - 0.05), rect(s.t - d + 0.1, s.t - 0.06, low, tr - 0.05), rect(s.t + 0.06, s.t + d - 0.1, low, tr - 0.05), rect(s.t + d + 0.04, z - 0.08, low, tr - 0.05)], {rim: false});
  if (!s.plain) for (let i = 1; i < 8; i++) p.box(a + s.w * i / 8 - 0.012, a + s.w * i / 8 + 0.012, tr + 0.05, s.head - 0.08, -D - 0.1, -D - 0.05, k.frame);
  p.face(rect(a + 0.06, z - 0.06, low - 0.02, s.head - 0.06), [], -D - 0.115, k.glass);
  p.box(a - 0.05, z + 0.05, s.head, s.head + 0.22, 0, 0.04, k.arch);
}

/** A round- or segment-headed light whose frame follows the arch. `bars`: a transom at the spring and a post below it. Adds its hole. */
export function archedLight(p: Pen, holes: Pt[][], k: Look, h: Hole, o: {bars?: 'none' | 'post' | 'transom'; posts?: number[]; ring?: Parameters<typeof archRing>[3]} = {}) {
  const ring = holeRing(h), inset = (d: number) => opening(h.t, h.w - 2 * d, h.sill + d, h.spring, h.crown - d), a = h.t - h.w / 2, z = h.t + h.w / 2;
  holes.push(ring);
  p.slab(ring, -0.2, -0.08, k.frame, [inset(0.09)]);
  p.face(inset(0.08), [], -0.16, k.glass);
  if (o.bars === 'post' || o.bars === 'transom') p.box(a + 0.08, z - 0.08, h.spring - 0.04, h.spring + 0.04, -0.19, -0.1, k.frame);
  if (o.bars === 'post') p.box(h.t - 0.04, h.t + 0.04, h.sill + 0.08, h.spring, -0.19, -0.1, k.frame);
  if (!o.bars || o.bars === 'none') if (!o.posts) p.box(a + 0.07, z - 0.07, h.sill + 0.17, h.sill + 0.21, -0.1, -0.05, k.frame);
  for (const t of o.posts ?? []) p.box(t - 0.05, t + 0.05, h.sill + 0.08, h.spring + (h.crown - h.spring) * 0.72, -0.19, -0.09, k.frame);
  p.box(a - 0.06, z + 0.06, h.sill - 0.1, h.sill, -0.1, 0.06, k.sill);
  archRing(p, h, k.arch, o.ring);
}

/** Bars and rails on three sides of a ledge. */
export function railing(p: Pen, k: Look, a: number, z: number, foot: number, H = 1.0, depth = 0.75, gap = 0.165) {
  const R = 0.035, o = depth, q = 0.018, n = Math.round((z - a) / gap);
  for (const y of [foot + 0.1, foot + H - 0.16, foot + H]) {
    p.box(a, z, y - R / 2, y + R / 2, o - R, o, k.iron);
    for (const s of [a, z - R]) p.box(s, s + R, y - R / 2, y + R / 2, 0, o - R, k.iron);
  }
  for (let i = 0; i <= n; i++) { const x = a + q / 2 + (z - a - q) * i / n; p.bar(x, o - R / 2, foot, foot + H, q, k.iron); }
  for (const s of [a + R / 2, z - R / 2]) for (let i = 1; i < 6; i++) { const y = (o - R) * i / 6; p.bar(s, y, foot, foot + H, q, k.iron); }
}

/** An iron balcony: slab, railing, and stepped brick corbels beside the door below (or short stone brackets over a shop). */
export function balcony(p: Pen, k: Look, s: {t: number; w: number; top: number; corbel: 'brick' | 'bracket'; /** distance between the bars */ gap?: number}) {
  const a = s.t - s.w / 2, z = s.t + s.w / 2, B = 0.8, top = s.top;
  p.box(a, z, top - 0.15, top, 0, B, k.sill);
  p.box(a + 0.05, z - 0.05, top - 0.22, top - 0.15, 0, B - 0.07, k.sill);
  if (s.corbel === 'brick') for (const c of [a + 0.18, z - 0.18]) {
    ([[0.55, 0.22, 0.45], [0.38, 0.45, 0.68], [0.2, 0.68, 0.98]] as [number, number, number][]).forEach(([o, y0, y1]) => p.box(c - 0.12, c + 0.12, top - y1, top - y0, 0, o, k.arch));
  } else for (const c of [a + 0.25, z - 0.25]) p.run([[0, top - 0.5], [0.12, top - 0.5], [0.6, top - 0.3], [0.6, top - 0.22], [0, top - 0.22]], c - 0.08, c + 0.08, k.sill);
  railing(p, k, a + 0.03, z - 0.03, top, 1.0, 0.75, s.gap);
}

/** The white cornice on scrolled consoles, `y` its top edge. */
export function consoleCornice(p: Pen, k: Look, t0: number, t1: number, y: number) {
  const f = (v: number) => y - 14.25 + v;
  p.box(t0, t1, f(13.55), f(14.05), 0, 0.09, k.trim);
  p.box(t0, t1, f(13.5), f(13.58), 0, 0.14, k.trim);
  p.run([[0, f(14.0)], [0.42, f(14.0)], [0.46, f(14.09)], [0.54, f(14.15)], [0.54, y], [0, y]], t0, t1, k.trim);
  const n = Math.max(2, Math.round((t1 - t0) / 0.42));
  for (let i = 0; i < n; i++) {
    const x = t0 + 0.12 + (t1 - t0 - 0.24) * i / (n - 1);
    p.run([[0.09, f(13.55)], [0.15, f(13.55)], [0.2, f(13.63)], [0.17, f(13.75)], [0.25, f(13.87)], [0.38, f(13.93)], [0.38, f(14.0)], [0.09, f(14.0)]], x - 0.075, x + 0.075, k.trim);
  }
}

/** Quarter curve from p to q (for shouldered and bell gables): `bulge` 1 leaves p upright, 0 leaves it level. */
export function curve(p: Pt, q: Pt, bulge: 0 | 1, n = 7): Pt[] {
  return Array.from({length: n - 1}, (_, i) => { const g = (i + 1) / n * Math.PI / 2; const [u, v] = bulge ? [1 - Math.cos(g), Math.sin(g)] : [Math.sin(g), 1 - Math.cos(g)];
    return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * v] as Pt; });
}

/** Everything of a gable but its front sheet: the thickness, the coping along its top and the hoist beam. `top` runs left to right. */
export function gable(p: Pen, k: Look, s: {top: Pt[]; foot: number; holes: Pt[][]; thick?: number; coping?: Col; hoist?: {t: number; y: number}}) {
  const th = s.thick ?? 0.35, a = s.top[0], z = s.top[s.top.length - 1], cop = s.coping ?? k.arch;
  p.slab([[a[0], s.foot], [z[0], s.foot], ...[...s.top].reverse()], -th, -0.004, k.wall, s.holes, {back: true});
  for (let i = 0; i + 1 < s.top.length; i++) {
    const [q, r] = [s.top[i], s.top[i + 1]];
    if (r[0] - q[0] < 0.02) continue;
    const l = i && s.top[i - 1][0] === q[0] && s.top[i - 1][1] < q[1] ? 0.05 : 0, e = s.top[i + 2] && s.top[i + 2][0] === r[0] && s.top[i + 2][1] < r[1] ? 0.05 : 0;
    p.slab([[q[0] - l, q[1]], [r[0] + e, r[1]], [r[0] + e, r[1] + 0.08], [q[0] - l, q[1] + 0.08]], -th - 0.03, 0.05, cop);
  }
  if (s.hoist) hoistBeam(p, k, s.hoist.t, s.hoist.y);
}

export function hoistBeam(p: Pen, k: Look, t: number, y: number) {
  p.box(t - 0.08, t + 0.08, y, y + 0.2, -0.3, 1.15, 'green');
  p.box(t - 0.015, t + 0.015, y - 0.3, y, 0.98, 1.01, 'green');
  p.box(t - 0.04, t + 0.04, y - 0.36, y - 0.3, 0.94, 1.05, 'green');
}

/** The lead edge along a flat roof: a tone of its own, since white reads as a window frame to the openings check. */
const EDGE: Col = 'pink';

export interface Slope {eaves: number; roof: number; lean: number; from?: number}
/** The steep front of a mansard between t0 and t1, with a white edge along the flat roof. */
export function mansard(p: Pen, k: Look, s: Slope, spans: Pt[]) {
  const o = s.from ?? 0;
  for (const [t0, t1] of spans) {
    p.quad([t0, s.eaves, o], [t1, s.eaves, o], [t1, s.roof, o - s.lean], [t0, s.roof, o - s.lean], k.roof);
    p.box(t0, t1, s.roof - 0.12, s.roof + 0.06, o - s.lean - 0.06, o - s.lean + 0.12, EDGE);
  }
}

/** A roof light lying on the mansard. */
export function roofLight(p: Pen, k: Look, s: Slope, t: number, w = 0.66, y0 = 14.5, y1 = 15.3) {
  const H = s.roof - s.eaves, l = Math.hypot(s.lean, H), f = s.from ?? 0;
  const at = (y: number, out: number): Pt => { const q = (y - s.eaves) / H; return [f - s.lean * q + out * H / l, y + out * s.lean / l]; };
  const strip = (a: number, b: number, out: number, t0: number, t1: number, c: Col) => p.run([at(a, -0.02), at(a, out), at(b, out), at(b, -0.02)], t0, t1, c);
  strip(y0, y1, 0.05, t - w / 2, t + w / 2, k.glass);
  strip(y0 - 0.08, y0, 0.1, t - w / 2 - 0.08, t + w / 2 + 0.08, k.iron);
  strip(y1, y1 + 0.08, 0.1, t - w / 2 - 0.08, t + w / 2 + 0.08, k.iron);
  for (const e of [-1, 1]) strip(y0, y1, 0.1, t + e * (w / 2 + 0.04) - 0.04, t + e * (w / 2 + 0.04) + 0.04, k.iron);
}

/** A white timber bay window, one block per storey: panel, glazed box, moulded cornice; its flat top carries a railing. */
export function bayWindow(p: Pen, k: Look, s: {t: number; w: number; foot: number; depth?: number; storeys: {sill: number; head: number; top: number}[]; railing?: number; post?: boolean; corbels?: boolean}) {
  const a = s.t - s.w / 2, z = s.t + s.w / 2, B = s.depth ?? 0.7;
  let foot = s.foot;
  for (const v of s.storeys) {
    p.box(a, z, foot, v.sill, 0, B, k.trim);
    p.box(a + 0.05, z - 0.05, v.sill, v.head, 0, B - 0.06, k.glass);
    for (const [t0, t1] of [[a, a + 0.14], [z - 0.14, z]] as Pt[]) { p.box(t0, t1, v.sill, v.head, B - 0.14, B, k.trim); p.box(t0, t1, v.sill, v.head, 0, 0.1, k.trim); }
    const tr = v.head - (v.head - v.sill) * 0.32;
    p.box(a, z, tr - 0.05, tr + 0.05, B - 0.08, B - 0.01, k.trim);
    for (const e of [a + 0.03, z - 0.07]) p.box(e, e + 0.04, tr - 0.05, tr + 0.05, 0.1, B - 0.1, k.trim);
    p.slab(rect(a + 0.14, z - 0.14, v.sill, tr - 0.05), B - 0.08, B - 0.03, k.sash, [rect(a + 0.2, z - 0.2, v.sill + 0.07, tr - 0.11)], {rim: false});
    if (s.post !== false) p.box(s.t - 0.05, s.t + 0.05, v.sill, tr, B - 0.08, B - 0.02, k.sash);
    p.box(a - 0.04, z + 0.04, v.sill - 0.08, v.sill, 0, B + 0.05, k.trim);
    p.box(a, z, v.head, v.top - 0.2, 0, B, k.trim);
    p.box(a - 0.08, z + 0.08, v.top - 0.2, v.top - 0.1, 0, B + 0.08, k.trim);
    p.box(a - 0.15, z + 0.15, v.top - 0.1, v.top, 0, B + 0.15, k.trim);
    foot = v.top;
  }
  if (s.corbels) for (let i = 0; i < 5; i++) { const x = a + 0.12 + (s.w - 0.24) * i / 4; p.run([[0, s.foot - 0.45], [0.15, s.foot - 0.45], [B - 0.05, s.foot - 0.12], [B - 0.05, s.foot], [0, s.foot]], x - 0.07, x + 0.07, k.trim); }
  if (s.railing) railing(p, k, a + 0.02, z - 0.02, s.storeys[s.storeys.length - 1].top, s.railing, B, 0.11);
}

/** Flat bands of another brick across the front, broken at the openings. */
export function bands(p: Pen, c: Col, ys: number[], t0: number, t1: number, holes: Pt[][], h = 0.13, out = 0.012) {
  for (const y of ys) {
    const cuts = holes.map(r => { const xs = r.map(q => q[0]), v = r.map(q => q[1]); return {a: Math.min(...xs), z: Math.max(...xs), lo: Math.min(...v), hi: Math.max(...v)}; })
      .filter(q => q.lo < y + h && q.hi > y).sort((q, r) => q.a - r.a);
    let at = t0;
    for (const q of [...cuts, {a: t1, z: t1}]) { if (q.a - at > 0.03) p.slab(rect(at, Math.min(q.a, t1), y, y + h), -0.005, out, c); at = Math.max(at, q.z); }
  }
}

export interface Pui {col: Col; fascia: Col; top: number; shop: {t0: number; t1: number}; y0?: number; y1?: number; doors: {t0: number; t1: number; c: Col}[]}
/**
 * The live shop fits its whole front into the bay: a 0.5 m sill below the glass, and 0.9 m above it for the head, the name board and
 * the storey's gap (retailFront.ts FRONT). A bay cut to the glass alone, as read off a photo, left a window about 1 m high under a
 * second board. So the bay runs from under the sill to the top of the painted board: `top` at most, and never into `keep`, another
 * opening over or under the glass.
 */
export function liveBay(s: {t0: number; t1: number; y0: number; y1: number}, top: number, keep: Pt[][] = []): {y0: number; y1: number} {
  let y0 = Math.max(0.25, s.y0 - 0.5), y1 = Math.max(s.y1, Math.min(top, s.y1 + 0.9));
  for (const h of keep) {
    const xs = h.map(q => q[0]), ys = h.map(q => q[1]), lo = Math.min(...ys), hi = Math.max(...ys);
    if (Math.max(...xs) <= s.t0 + 0.02 || Math.min(...xs) >= s.t1 - 0.02) continue;
    if ((lo + hi) / 2 < s.y0) y0 = Math.max(y0, Math.min(s.y0, hi + 0.1));
    else if ((lo + hi) / 2 > s.y1) y1 = Math.min(y1, Math.max(s.y1, lo - 0.1));
    else return {y0: s.y0, y1: s.y1};
  }
  return {y0, y1};
}

/** A shop front: piers, a fascia, panelled house doors and one open bay that the live shop layer fills. */
export function shopFront(p: Pen, k: Look, w: number, s: Pui, street: string) {
  const y0 = s.y0 ?? 0.15, y1 = s.y1 ?? 2.65, split = y1 + 0.07, bay = liveBay({...s.shop, y0, y1}, s.top - 0.12), {t0, t1} = s.shop, holes: Pt[][] = [];
  for (const d of s.doors) {
    const r = rect(d.t0, d.t1, y0, y1);
    holes.push(r);
    reveal(p, r, 0.2, s.col);
    p.slab(r, -0.2, -0.1, d.c, [rect(d.t0 + 0.1, d.t1 - 0.1, y1 - 0.43, y1 - 0.09)]);
    p.box(d.t0 + 0.12, d.t1 - 0.12, y0 + 0.1, y1 - 0.55, -0.1, -0.06, d.c);
    p.face(rect(d.t0 + 0.09, d.t1 - 0.09, y1 - 0.44, y1 - 0.08), [], -0.18, k.glass);
  }
  // the bay crosses from the pui into the fascia, so each is drawn left, right, under and over it
  for (const [a, z] of [[0, t0], [t1, w]] as Pt[]) if (z - a > 0.01) {
    p.face(rect(a, z, 0, split), holes.filter(h => h[0][0] >= a && h[1][0] <= z), 0, s.col);
    p.face(rect(a, z, split, s.top), [], 0.02, s.fascia);
  }
  p.face(rect(t0, t1, 0, bay.y0), [], 0, s.col);
  p.face(rect(t0, t1, bay.y1, s.top), [], 0.02, s.fascia);
  p.box(0, w, s.top - 0.08, s.top + 0.02, -0.02, 0.1, s.fascia);
  shopBay(p, s.shop, bay.y0, bay.y1, street, s.col);
}

/** The open shop behind a hole already cut in the front: its dark lining, and the bay the live shop layer fills. */
export function shopBay(p: Pen, s: {t0: number; t1: number; tenantPand?: string}, y0: number, y1: number, street: string, wall: Col) {
  const shop = rect(s.t0, s.t1, y0, y1), B = 3.2, f = p.f, l = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]);
  const at = (t: number): P2 => [f.a[0] + (f.b[0] - f.a[0]) * t / l, f.a[1] + (f.b[1] - f.a[1]) * t / l];
  reveal(p, shop, B, 'voidLining');
  p.face(shop, [], -B, 'voidLining');
  // the live front's board ends 0.12 m under the storey's top (never under 2.8 m): the shop's own lintel closes that
  const lintel = Math.max(2.8, y1) - 0.16;
  if (y1 - lintel > 0.03) p.box(s.t0, s.t1, lintel, y1, -0.3, 0.01, wall);
  const a = at(s.t0), b = at(s.t1), m = Math.hypot(b[0] - a[0], b[1] - a[1]);
  declareRetailBay({front: street, s: [s.t0, s.t1], a, b, n: [-(b[1] - a[1]) / m, (b[0] - a[0]) / m], y0, y1, depthM: B, askedDepthM: B, wallCol: wall, ...(s.tenantPand ? {tenantPand: s.tenantPand} : {})});
}

/** Grey stone blocks at both ends of an arch, each with a step outwards. */
export function springers(p: Pen, h: Hole, c: Col) {
  for (const e of [-1, 1]) {
    const x = h.t + e * h.w / 2, [a, z] = e < 0 ? [x - 0.24, x] : [x, x + 0.24], [u, v] = e < 0 ? [x - 0.24, x - 0.1] : [x + 0.1, x + 0.24];
    p.box(a, z, h.spring - 0.12, h.spring + 0.12, 0, 0.03, c);
    p.box(u, v, h.spring + 0.12, h.spring + 0.34, 0, 0.03, c);
  }
}

/** A row of small dark triangles in the tiled field over a window (`y` their foot). */
export function zigzag(p: Pen, t: number, w: number, y: number, c: Col, n = 5) {
  const s = w / n;
  for (let i = 0; i < n; i++) { const a = t - w / 2 + s * i; p.tris([[a + s * 0.15, y, -0.08], [a + s * 0.85, y, -0.08], [a + s * 0.5, y + 0.13, -0.08]], c); }
}

/** Plain eaves of about 1905: a white gutter board, and brick blocks under it. `y` is its top edge. */
export function brickEaves(p: Pen, k: Look, t0: number, t1: number, y: number, step = 1.02) {
  p.run([[0, y - 0.3], [0.28, y - 0.3], [0.4, y - 0.12], [0.4, y], [0, y]], t0, t1, k.trim);
  const n = Math.max(1, Math.round((t1 - t0) / step));
  for (let i = 0; i < n; i++) { const x = t0 + (t1 - t0) * (i + 0.5) / n; p.box(x - 0.11, x + 0.11, y - 0.52, y - 0.3, 0, 0.24, k.arch); p.box(x - 0.09, x + 0.09, y - 0.74, y - 0.52, 0, 0.12, k.arch); }
}

/** A white timber dormer on the mansard under its own pointed roof, with a hoist beam. */
export function dormer(p: Pen, k: Look, s: Slope, d: {t: number; w: number; y0: number; y1: number}) {
  const {t, w, y0, y1} = d, a = t - w / 2, z = t + w / 2, o = 0.02, back = -s.lean - 1.2, ridge = y1 + 0.42, e = 0.24;
  p.slab([[a, y0], [z, y0], [z, y1], [t, ridge - 0.08], [a, y1]], o - 0.1, o, k.trim, [rect(a + 0.13, z - 0.13, y0 + 0.12, y1 - 0.1)]);
  p.face(rect(a + 0.12, z - 0.12, y0 + 0.1, y1 - 0.08), [], o - 0.08, k.glass);
  p.box(t - 0.04, t + 0.04, y0 + 0.1, y1 - 0.1, o - 0.07, o - 0.01, k.frame);
  p.quad([a, y0, back], [a, y0, o], [a, y1, o], [a, y1, back], k.trim);
  p.quad([z, y0, o], [z, y0, back], [z, y1, back], [z, y1, o], k.trim);
  for (const q of [-1, 1]) {
    const f = q < 0 ? a - e : z + e, y = y1 - 0.1, r: [number, number, number][] = [[f, y, o + 0.35], [t, ridge, o + 0.35], [t, ridge, back], [f, y, back]];
    p.quad(...(q < 0 ? r : r.reverse()) as [any, any, any, any], k.roof);
    const v: Pt[] = [[f, y - 0.1], [t, ridge - 0.1], [t, ridge], [f, y]];
    p.slab(q < 0 ? v : v.reverse(), o + 0.27, o + 0.35, k.trim);
    p.quad([f, y - 0.1, q < 0 ? back : o + 0.27], [f, y - 0.1, q < 0 ? o + 0.27 : back], [t, ridge - 0.1, q < 0 ? o + 0.27 : back], [t, ridge - 0.1, q < 0 ? back : o + 0.27], k.trim);
  }
  hoistBeam(p, k, t, ridge - 0.12);
}

/** A house door in an arched opening: the leaf, a light over it, a tiled field under the arch; `hood` adds the grey stone lintel. */
export function archedDoor(p: Pen, holes: Pt[][], k: Look, s: {t0: number; t1: number; leaf: Col; tile: Col; stone: Col; hood?: boolean; foot?: number; spring?: number}) {
  const t = (s.t0 + s.t1) / 2, w = s.t1 - s.t0, foot = s.foot ?? 0.12, spring = s.spring ?? 3.32, h: Hole = {t, w, sill: foot, spring, crown: spring + Math.min(0.32, w * 0.3)}, ring = holeRing(h);
  // wide openings hold one leaf and a glazed side light
  const leaf = Math.min(0.92, w), side = w - leaf > 0.3 ? s.t0 + leaf : s.t1;
  holes.push(ring);
  p.face(ring, [], -0.24, s.tile);
  p.box(s.t0, s.t1, spring - 0.12, spring, -0.24, -0.1, k.frame);
  p.slab(rect(s.t0, side, foot, 2.5), -0.24, -0.16, s.leaf, [rect(s.t0 + 0.22, side - 0.22, foot + 1.25, 2.3)]);
  p.box(s.t0 + 0.14, side - 0.14, foot + 0.12, foot + 1.05, -0.17, -0.13, s.leaf);
  // glass only where it shows: the light over the door, the leaf's own pane, the side light
  p.face(rect(s.t0, s.t1, 2.6, spring - 0.12), [], -0.21, k.glass);
  p.face(rect(s.t0 + 0.2, side - 0.2, foot + 1.23, 2.32), [], -0.21, k.glass);
  if (side < s.t1) p.face(rect(side + 0.1, s.t1, foot + 0.7, 2.5), [], -0.21, k.glass);
  p.box(s.t0, s.t1, 2.5, 2.6, -0.24, -0.12, k.frame);
  if (side < s.t1) { p.box(side, side + 0.1, foot, spring - 0.12, -0.24, -0.12, k.frame); p.box(side + 0.1, s.t1, foot, foot + 0.7, -0.2, -0.14, k.frame); }
  if (s.hood) { p.box(s.t0 - 0.2, s.t1 + 0.2, spring - 0.2, spring - 0.02, 0, 0.1, s.stone); for (const x of [s.t0 - 0.2, s.t1]) { p.box(x, x + 0.2, spring - 0.02, spring + 0.42, 0, 0.06, s.stone); p.box(x, x + 0.2, 2.35, 2.55, 0, 0.06, s.stone); } }
  else springers(p, h, s.stone);
  archRing(p, h, k.arch, {th: 0.18});
}

/** Walls and flat roof of a block on its own outline. `street` marks the edges that carry a front (edge i runs from point i): there the
 *  walls are left out and the roof keeps back by the mansard's lean. */
export function blockBody(b: BuildingTools, poly: P2[], street: number[], s: {eaves: number; roof: number; lean: number}, wall: Col, top: Col, party: number[] = []) {
  const n = poly.length, off = poly.map((q, i) => { const r = poly[(i + 1) % n], l = Math.hypot(r[0] - q[0], r[1] - q[1]), d = street.includes(i) ? s.lean : 0;
    return {q: [q[0] + (r[1] - q[1]) / l * d, q[1] - (r[0] - q[0]) / l * d] as P2, u: [(r[0] - q[0]) / l, (r[1] - q[1]) / l] as P2}; });
  // each corner of the roof is where its two moved edges cross
  const inner = poly.map((q, i) => { const e = off[(i + n - 1) % n], f = off[i], c = e.u[0] * f.u[1] - e.u[1] * f.u[0];
    if (Math.abs(c) < 0.05) return f.q;
    const v = ((f.q[0] - e.q[0]) * f.u[1] - (f.q[1] - e.q[1]) * f.u[0]) / c; return [e.q[0] + e.u[0] * v, e.q[1] + e.u[1] * v] as P2; });
  const add = (v: number[], c: Col) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); b.add(g, c); };
  poly.forEach((q, i) => {
    // a party wall that a shared stair hall runs through is left out
    if (street.includes(i) || party.includes(i)) return;
    const r = poly[(i + 1) % n], a = inner[i], z = inner[(i + 1) % n], E = s.eaves, R = s.roof;
    add([q[0], 0, q[1], r[0], 0, r[1], r[0], E, r[1], q[0], 0, q[1], r[0], E, r[1], q[0], E, q[1], q[0], E, q[1], r[0], E, r[1], z[0], R, z[1], q[0], E, q[1], z[0], R, z[1], a[0], R, a[1]], wall);
  });
  const g = new T.ShapeGeometry(new T.Shape(inner.map(q => new T.Vector2(q[0], -q[1])))).rotateX(-Math.PI / 2).translate(0, s.roof, 0).toNonIndexed();
  g.deleteAttribute('uv');
  b.add(g, top);
  return inner;
}

export function downpipe(p: Pen, k: Look, t: number, y0: number, y1: number) {
  p.put(new T.CylinderGeometry(0.05, 0.05, y1 - y0, 8).translate(t, (y1 + y0) / 2, 0.09), k.sill);
}

/** The front's brick sheet with its openings cut and their cheeks. */
export function brickFront(p: Pen, k: Look, outline: Pt[], holes: Pt[][]) {
  p.face(outline, holes, 0, k.wall);
  for (const h of holes) reveal(p, h, 0.24, k.wall, outline);
}

/** Small panes in a window's upper light: `posts` uprights and one bar across. `light` is the upper light's height where doors fix it. */
export function glazingBars(p: Pen, k: Look, s: {t: number; w: number; sill: number; head: number}, light?: number, posts = 2) {
  const y0 = s.head - (light ?? (s.head - s.sill) * 0.315) + 0.04, y1 = s.head - 0.12, a = s.t - s.w / 2 + 0.12, z = s.t + s.w / 2 - 0.12, o = -D - 0.06;
  for (let i = 1; i <= posts; i++) { const x = a + (z - a) * i / (posts + 1); p.face(rect(x - 0.018, x + 0.018, y0, y1), [], o, k.sash); }
  p.face(rect(a, z, (y0 + y1) / 2 - 0.018, (y0 + y1) / 2 + 0.018), [], o, k.sash);
}

/** The white cornice bent over a gable of width `w`: a deep arched band with level ends, on small consoles. */
export function curvedCornice(p: Pen, c: Col, s: {t: number; w: number; side: number; crown: number}) {
  const {t, w, side, crown} = s, over = 0.26, W = w + 2 * over, lift = 0.02, low = archPoints(t, W, side + lift, crown + lift), high = archPoints(t, W, side + 0.3, crown + 0.3);
  p.slab([...low, ...[...high].reverse()], -0.35, 0.42, c, [], {back: true});
  const a = low.map(q => [q[0], q[1] - 0.14] as Pt);
  p.slab([...a, ...[...low].reverse()], 0, 0.2, c);
  for (const q of a.filter((_, i) => i % 2 === 1)) p.box(q[0] - 0.05, q[0] + 0.05, q[1] - 0.3, q[1] + 0.02, 0, 0.14, c);
}

/**
 * An open brick arch with the stairs to the homes above, and two small arched openings over it. Two neighbours often share one: each house then draws the half
 * on its own side of the party wall (`at` right or left, `t` the wall). Adds the openings above y = 4 to `holes` and returns the one below for the ground storey.
 */
export function stairPorch(p: Pen, holes: Pt[][], k: Look, s: {at: 'left' | 'right' | 'middle'; t: number; w: number; /** the two small openings hold windows */ glazed?: boolean; /** no small openings over it */ bare?: boolean}): Pt[][] {
  const {t, w} = s, F = 4, crown = F + 0.42, e = 0.001, a = s.at === 'left' ? t + e : t - w / 2, z = s.at === 'right' ? t - e : t + w / 2, cut = (q: Pt[]) => q.map(([x, y]) => [Math.max(a, Math.min(z, x)), y] as Pt).filter((v, i, l) => !i || Math.hypot(v[0] - l[i - 1][0], v[1] - l[i - 1][1]) > 1e-4);
  const inner = archPoints(t, w, F + e, crown), keep = (l: Pt[], m = 0) => l.filter(q => q[0] >= a - m - 1e-6 && q[0] <= z + m + 1e-6);
  const arc = cut([...(s.at === 'left' ? [[a, crown] as Pt] : []), ...keep(inner), ...(s.at === 'right' ? [[z, crown] as Pt] : [])]);
  holes.push([...(s.at === 'left' ? [[a, F + e] as Pt] : []), ...arc, ...(s.at === 'right' ? [[z, F + e] as Pt] : [])]);
  // the arch's brick band
  const outer = archPoints(t, w + 0.44, F + e, crown + 0.2), oa = s.at === 'left' ? a : a - 0.22, oz = s.at === 'right' ? z : z + 0.22, o = outer.filter(q => q[0] >= oa - 1e-6 && q[0] <= oz + 1e-6);
  p.slab([...arc, ...[...(s.at === 'left' ? [[a, crown + 0.2] as Pt] : []), ...o, ...(s.at === 'right' ? [[z, crown + 0.2] as Pt] : [])].reverse()], 0, 0.04, k.arch);
  for (const x of [...(s.at === 'left' ? [] : [a - 0.24]), ...(s.at === 'right' ? [] : [z])]) for (const y of [3.0, 3.72]) p.box(x, x + 0.24, y, y + 0.28, 0, 0.05, k.sill);
  // the stair hall: brick sides, a dark end, steps climbing away from the street
  const B = -3.7;
  if (s.at !== 'left') p.box(a - 0.04, a, 0, crown, B, -0.001, k.wall);
  if (s.at !== 'right') p.box(z, z + 0.04, 0, crown, B, -0.001, k.wall);
  p.box(a, z, crown, crown + 0.04, B, -0.001, k.wall); p.box(a - 0.01, z + 0.01, 0, crown, B - 0.05, B, 'copper');
  for (let i = 0; i < 15; i++) { const y = i * 0.24, o = -0.12 - y; p.face(rect(a, z, y, y + 0.24), [], o, 'concrete'); p.quad([a, y + 0.24, o], [z, y + 0.24, o], [z, y + 0.24, o - 0.24], [a, y + 0.24, o - 0.24], k.sill); }
  // the two small openings above
  if (s.bare) return [rect(a, z, e, F - e)];
  for (const c of s.at === 'middle' ? [t] : [s.at === 'left' ? t + 0.4 : t - 0.4]) {
    const h: Hole = {t: c, w: s.at === 'middle' ? 0.8 : 0.5, sill: 4.88, spring: 5.6, crown: 5.84}, r = holeRing(h);
    holes.push(r); archRing(p, h, k.arch, {th: 0.14}); reveal(p, r, s.glazed ? 0.2 : 0.6, k.wall);
    if (s.glazed) { p.slab(r, -0.2, -0.1, k.frame, [opening(h.t, h.w - 0.14, h.sill + 0.07, h.spring, h.crown - 0.07)], {rim: false}); p.face(r, [], -0.17, k.glass); }
    else p.face(r, [], -0.6, 'copper');
    p.box(c - h.w / 2 - 0.08, c + h.w / 2 + 0.08, 4.78, 4.88, 0, 0.06, k.sill);
  }
  p.box(s.at === 'left' ? a : a - 0.15, s.at === 'right' ? z : z + 0.15, 6.1, 6.24, 0, 0.1, k.sill);
  return [rect(a, z, e, F - e)];
}

/** The slope's own corner where two mansards meet at a street corner: from the eaves at `t` back to `to`, where the straight part starts. */
export function hip(p: Pen, k: Look, s: Slope, t: number, to: number) {
  const a: [number, number, number] = [t, s.eaves, 0], z: [number, number, number] = [to, s.eaves, 0], top: [number, number, number] = [to, s.roof, -s.lean];
  p.tris(to > t ? [a, z, top] : [z, a, top], k.roof);
}

/** A square-headed house door: a panelled leaf with a small light, a window over it. Adds its hole. */
export function flatDoor(p: Pen, holes: Pt[][], k: Look, s: {t0: number; t1: number; leaf: Col; /** the top of the frame */ h?: number}) {
  const {t0, t1, leaf} = s, h = s.h ?? 3.05, d = h - 3.05, ring = rect(t0, t1, 0.12, h);
  holes.push(ring);
  p.slab(ring, -0.24, -0.12, k.frame, [rect(t0 + 0.06, t1 - 0.06, 0.14, 2.38 + d * 0.6), rect(t0 + 0.08, t1 - 0.08, 2.48 + d * 0.6, 2.97 + d)], {rim: false});
  p.slab(rect(t0 + 0.06, t1 - 0.06, 0.14, 2.38 + d * 0.6), -0.22, -0.16, leaf, [rect(t0 + 0.24, t1 - 0.24, 1.35 + d * 0.3, 2.1 + d * 0.6)], {rim: false});
  p.box(t0 + 0.2, t1 - 0.2, 0.4, 1.1, -0.17, -0.14, leaf);
  p.face(rect(t0 + 0.07, t1 - 0.07, 1.3 + d * 0.3, 2.98 + d), [], -0.21, k.glass);
  p.box(t0, t1, 0, 0.12, -0.24, 0.1, k.sill);
}
