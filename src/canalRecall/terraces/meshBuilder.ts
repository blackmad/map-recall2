/** Flat-shaded triangles with a colour per vertex: what the terrace kit (kit.ts) and its chairs and tables (tableSets.ts) are built with. */
import { hexToRgb } from '../look/palette.js';

/** Faces in this colour take the unit's own colour in the ride. */
export const SLOT = '#ff00ff';
const srgbToLinear = (c: number): number => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
export const linearOf = (hex: string): [number, number, number] => hexToRgb(hex).map(v => srgbToLinear(v / 255)) as [number, number, number];

export type TerraceMesh = { id: string; positions: Float32Array; colours: Float32Array; triangles: number; heightM: number; radiusM: number };
export type V = [number, number, number];

export class Builder {
  readonly p: number[] = []; readonly c: number[] = [];
  tri(a: V, b: V, d: V, hex: string): void { const col = linearOf(hex); for (const v of [a, b, d]) { this.p.push(...v); this.c.push(...col); } }
  quad(a: V, b: V, d: V, e: V, hex: string): void { this.tri(a, b, d, hex); this.tri(a, d, e, hex); }
  quad2(a: V, b: V, d: V, e: V, hex: string): void { this.quad(a, b, d, e, hex); this.quad(a, e, d, b, hex); }
  /** Axis-aligned box: sides always, top unless `top` false, bottom when `bottom`. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, hex: string, top = true, bottom = false, topHex = hex): void {
    const P = (x: number, y: number, z: number): V => [x, y, z];
    if (top) this.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), topHex);
    if (bottom) this.quad(P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0), hex);
    this.quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), hex);
    this.quad(P(x1, y1, z0), P(x0, y1, z0), P(x0, y1, z1), P(x1, y1, z1), hex);
    this.quad(P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1), hex);
    this.quad(P(x0, y1, z0), P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), hex);
  }
  /** n-sided frustum about a vertical axis; top cap (fan) optional, bottom cap optional. */
  prism(cx: number, cy: number, z0: number, z1: number, r0: number, r1: number, n: number, hex: string, top = true, bottom = false, topHex = hex): void {
    const ring = (r: number, z: number) => Array.from({ length: n }, (_, i): V => [cx + r * Math.cos((i + 0.5) * 2 * Math.PI / n), cy + r * Math.sin((i + 0.5) * 2 * Math.PI / n), z]);
    const a = ring(r0, z0), b = ring(r1, z1);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (r1 > 1e-6) this.quad(a[i], a[j], b[j], b[i], hex); else this.tri(a[i], a[j], b[i], hex); }
    if (top && r1 > 1e-6) for (let i = 1; i < n - 1; i++) this.tri(b[0], b[i], b[i + 1], topHex);
    if (bottom) for (let i = 1; i < n - 1; i++) this.tri(a[0], a[i + 1], a[i], hex);
  }
  /** A thin straight rod between two points: three sides, no caps (6 triangles). */
  rod(from: V, to: V, r: number, hex: string): void {
    const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, n: V = [d[0] / l, d[1] / l, d[2] / l];
    const up: V = Math.abs(n[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1];
    const cross = (p: V, q: V): V => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const c1 = cross(up, n), m = Math.hypot(...c1), e1: V = [c1[0] / m, c1[1] / m, c1[2] / m], e2 = cross(n, e1);
    const ring = (o: V) => [0, 1, 2].map((i): V => { const w = i * 2 * Math.PI / 3, x = r * Math.cos(w), y = r * Math.sin(w); return [o[0] + e1[0] * x + e2[0] * y, o[1] + e1[1] * x + e2[1] * y, o[2] + e1[2] * x + e2[2] * y]; });
    const p = ring(from), q = ring(to);
    for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; this.quad(p[i], p[j], q[j], q[i], hex); }
  }
  /** Everything `draw` adds, turned by `yaw` (radians, ccw) and moved to (x, y). */
  placed(x: number, y: number, yaw: number, draw: () => void): void {
    const from = this.p.length, c = Math.cos(yaw), s = Math.sin(yaw);
    draw();
    for (let i = from; i < this.p.length; i += 3) { const u = this.p[i], v = this.p[i + 1]; this.p[i] = x + u * c - v * s; this.p[i + 1] = y + u * s + v * c; }
  }
  done(id: string): TerraceMesh {
    let h = 0, r = 0;
    for (let i = 0; i < this.p.length; i += 3) { h = Math.max(h, this.p[i + 2]); r = Math.max(r, Math.hypot(this.p[i], this.p[i + 1])); }
    return { id, positions: Float32Array.from(this.p), colours: Float32Array.from(this.c), triangles: this.p.length / 9, heightM: h, radiusM: r };
  }
}
