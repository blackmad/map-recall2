// The leaves of a tuft (tuft.ts): a dark dome against the wall with leaves standing out of it.
import type { CarMesh } from '../parkedCars/carModels.js';

type V3 = readonly [number, number, number];
const lin = (hex: string): V3 => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as unknown as V3;
const GREENS = [['#3f6d36', '#4f7f3f', '#325a2e', '#5c8a47'], ['#5f8f3c', '#74a548', '#4c7a35', '#86b257'], ['#8fb84e', '#a5c75f', '#7aa544', '#b5d06f']] as const;
export interface Fineness { leaves: number; size: number; sides: number }
export const FULL: Fineness = { leaves: 40, size: 0.125, sides: 8 }, LIGHT: Fineness = { leaves: 7, size: 0.32, sides: 5 };

export class LeafKit {
  private readonly p: number[] = []; private readonly n: number[] = []; private readonly c: number[] = []; private s: number;
  constructor(seed: number) { this.s = seed >>> 0; }
  private rnd(a = 0, b = 1): number { this.s = (Math.imul(this.s, 1664525) + 1013904223) >>> 0; return a + (b - a) * (this.s / 4294967296); }
  private tri(a: V3, b: V3, d: V3, col: V3, n: V3): void { this.p.push(...a, ...b, ...d); for (let i = 0; i < 3; i++) { this.n.push(...n); this.c.push(...col); } }
  tuft(r: number, tone: number, f: Fineness): this {
    const greens = GREENS[tone], dark = lin(greens[2]), depth = r * 0.62, up = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
    // The dome: a rim on the wall and one ring off it.
    const rim: V3[] = [], ring: V3[] = [];
    for (let i = 0; i < f.sides; i++) { const t = (i + 0.3) / f.sides * Math.PI * 2, q = this.rnd(0.86, 1.05); rim.push([Math.cos(t) * r * 0.95 * q, 0, Math.sin(t) * r * 0.95 * q]); ring.push([Math.cos(t) * r * 0.62 * q, depth * 0.62, Math.sin(t) * r * 0.62 * q]); }
    const face = (a: V3, b: V3, d: V3): void => { const m = [0, 1, 2].map(k => (a[k] + b[k] + d[k]) / 3), k = 0.46 + 0.22 * (m[2] / r + 1) / 2; this.tri(a, b, d, dark.map(v => v * k) as unknown as V3, up([m[0] / r * 0.6, 0.7, m[2] / r * 0.6 + 0.4])); };
    for (let i = 0; i < f.sides; i++) { const j = (i + 1) % f.sides; face(rim[j], rim[i], ring[i]); face(rim[j], ring[i], ring[j]); face(ring[j], ring[i], [0, depth * 0.8, 0]); }
    for (let i = 0; i < f.leaves; i++) {
      const t = this.rnd(0, Math.PI * 2), h = Math.sqrt(this.rnd()), out = Math.sqrt(Math.max(0, 1 - h * h)), at: V3 = [Math.cos(t) * h * r * 1.12, 0.03 + depth * (0.75 * out + 0.25) * this.rnd(0.9, 1.25), Math.sin(t) * h * r * 1.12];
      const shade = (0.64 + 0.36 * (Math.sin(t) * h + 1) / 2) * this.rnd(0.76, 1.04), base = lin(greens[Math.floor(this.rnd(0, 4))]), dir = up([at[0] / r + this.rnd(-0.5, 0.5), 0.9, at[2] / r * 0.6 + this.rnd(-0.1, 0.7)]);
      this.leaf(at, dir, f.size * this.rnd(0.75, 1.25), base.map(v => v * shade) as unknown as V3, up([at[0] / r * 0.6, 0.7, at[2] / r * 0.5 + 0.5]));
    }
    return this;
  }
  /** A bent diamond facing `d`. */
  private leaf(o: V3, d: V3, s: number, col: V3, normal: V3): void {
    const a = this.rnd(0, Math.PI * 2), l = Math.hypot(d[0], d[1]) || 1, u: V3 = [-d[1] / l, d[0] / l, 0], v: V3 = [-d[2] * u[1], d[2] * u[0], d[0] * u[1] - d[1] * u[0]], ca = Math.cos(a), sa = Math.sin(a);
    const pt = (x: number, y: number): V3 => [0, 1, 2].map(k => o[k] + (u[k] * (x * ca - y * sa) + v[k] * (x * sa + y * ca)) * s) as unknown as V3, A = pt(0, -0.62), B = pt(0.36, 0), C = pt(0, 0.62), D = pt(-0.36, 0);
    this.tri(A, B, C, col, normal); this.tri(A, C, D, col, normal);
  }
  done(): CarMesh { return { positions: Float32Array.from(this.p), normals: Float32Array.from(this.n), colours: Float32Array.from(this.c), triangles: this.p.length / 9 }; }
}
