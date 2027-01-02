/**
 * A wall that follows any line on the ground: round corners, garden walls that bend, bays that swell and fall back. The line is a list of
 * native points [x east, z south] from the viewer's left to right; `s` runs along it in metres, `y` up, `o` out of the wall. Where a Front is
 * one flat wall and a Bow one circle arc on it, a Ribbon joins straight pieces and arcs without a seam, windows and copings included.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {Col, P2} from './masonry-front-kit';

type P3 = [number, number, number];

/** Points of an arc round `c`, from angle a0 to a1 in degrees, in steps of at most `step` degrees. */
export function arcPoints(c: P2, r: number, a0: number, a1: number, step = 8): P2[] {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / step));
  return Array.from({length: n + 1}, (_, k) => { const a = (a0 + (a1 - a0) * k / n) * Math.PI / 180; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });
}

export class Ribbon {
  readonly len: number;
  private readonly at: number[] = [0];
  private readonly out: P2[];
  constructor(private readonly b: BuildingTools, readonly pts: P2[]) {
    for (let i = 1; i < pts.length; i++) this.at.push(this.at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    this.len = this.at[pts.length - 1];
    const n = pts.slice(1).map((q, i): P2 => { const p = pts[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; });
    // at a bend the offset follows the mitre, so sheets at different depths stay parallel to the wall
    this.out = pts.map((_, i) => { const p = n[Math.max(0, i - 1)], q = n[Math.min(n.length - 1, i)], x = p[0] + q[0], z = p[1] + q[1], k = 2 / (x * x + z * z); return [x * k, z * k]; });
  }
  /** Length along the line of its i-th point. */
  s(i: number) { return this.at[i < 0 ? this.at.length + i : i]; }
  ground(s: number, o = 0): P2 {
    let i = 1; while (i < this.at.length - 1 && this.at[i] < s) i++;
    const r = (s - this.at[i - 1]) / (this.at[i] - this.at[i - 1]), m = (k: 0 | 1) => this.pts[i - 1][k] + (this.pts[i][k] - this.pts[i - 1][k]) * r + o * (this.out[i - 1][k] + (this.out[i][k] - this.out[i - 1][k]) * r);
    return [m(0), m(1)];
  }
  p(s: number, y: number, o: number): P3 { const g = this.ground(s, o); return [g[0], y, g[1]]; }
  private cuts(s0: number, s1: number) { return [s0, ...this.at.filter(v => v > s0 + 0.01 && v < s1 - 0.01), s1]; }
  tris(f: P3[], c: Col) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f.flat(), 3)); g.computeVertexNormals(); this.b.add(g, c); }
  private quad(a: P3, b: P3, c: P3, d: P3): P3[] { return [a, b, c, a, c, d]; }
  /** The wall face between two heights at depth `o`; `inside` turns it to the other side. */
  sheet(s0: number, s1: number, y0: number, y1: number, o: number, c: Col, inside = false) {
    const k = this.cuts(s0, s1);
    this.tris(k.slice(1).flatMap((e, i) => { const q: [P3, P3, P3, P3] = [this.p(k[i], y0, o), this.p(e, y0, o), this.p(e, y1, o), this.p(k[i], y1, o)]; return inside ? this.quad(q[3], q[2], q[1], q[0]) : this.quad(...q); }), c);
  }
  /** A profile [o, y], counter-clockwise seen from its right-hand end, run along the line with its ends closed. */
  run(profile: P2[], s0: number, s1: number, c: Col) {
    const k = this.cuts(s0, s1), f: P3[] = [];
    profile.forEach((p, j) => { const q = profile[(j + 1) % profile.length]; for (let i = 1; i < k.length; i++) f.push(...this.quad(this.p(k[i - 1], p[1], p[0]), this.p(k[i], p[1], p[0]), this.p(k[i], q[1], q[0]), this.p(k[i - 1], q[1], q[0]))); });
    for (const [s, end] of [[s0, false], [s1, true]] as const) for (const t of T.ShapeUtils.triangulateShape(profile.map(p => new T.Vector2(...p)), [])) { const v = t.map(i => this.p(s, profile[i][1], profile[i][0])); f.push(...(end ? v.reverse() : v)); }
    this.tris(f, c);
  }
  /** A curved band or block between two depths. */
  box(s0: number, s1: number, y0: number, y1: number, o0: number, o1: number, c: Col) { this.run([[o0, y0], [o1, y0], [o1, y1], [o0, y1]], s0, s1, c); }
}
