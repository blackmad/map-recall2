/**
 * What people put in front of their houses (lane street-realism, 2026-12-22): pots, shrubs along the wall, a climber,
 * a planted bed, a bench, a picnic table, a scooter. Shapes after the 2024 city panoramas of Van Houweningenstraat.
 * Pure: no three.js. Leaves are solid little faces, lit as the round mass they belong to, so nothing needs transparency.
 *
 * Local frame: metres, +x along the house front, +y away from it into the street, +z up, origin on the pavement at the
 * foot of the wall (free-standing things: under their middle).
 */
import type { CarMesh, V3 } from '../parkedCars/carModels.js';
import { PAINT } from '../parkedCars/carModels.js';

export type GreenModelId = 'pot-bamboo' | 'pot-conifer' | 'pot-flowers' | 'pot-tree' | 'grass-plume' | 'shrub-wall' | 'shrub-tall' | 'shrub-big' | 'climber' | 'bed' | 'bench' | 'picnic' | 'bistro' | 'scooter' | 'climber-up' | 'hedge' | 'climber-rose';
/** Order is the extract's model index: add at the end. */
export const GREEN_MODEL_IDS: readonly GreenModelId[] = ['pot-bamboo', 'pot-conifer', 'pot-flowers', 'pot-tree', 'grass-plume', 'shrub-wall', 'shrub-tall', 'shrub-big', 'climber', 'bed', 'bench', 'picnic', 'bistro', 'scooter', 'climber-up', 'hedge', 'climber-rose'];

const lin = (hex: string): V3 => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as unknown as V3;
const LEAF = { mid: ['#5f8f3c', '#74a548', '#4c7a35', '#86b257'], deep: ['#3f6d36', '#4f7f3f', '#325a2e', '#5c8a47'], lime: ['#8fb84e', '#a5c75f', '#7aa544', '#b5d06f'], vine: ['#6f9a3f', '#8bb04c', '#587f34', '#9dbb58'] } as const;
const FLOWERS = ['#e4577c', '#f2b632', '#f4f0e6', '#d8452f'];
const GREY = lin('#a8aaa6'), DARK = lin('#4a4e52'), CLAY = lin('#b8683f'), SOIL = lin('#5b4636'), STONE = lin('#a7aaa8'), WOOD = lin('#c49a63'), WOOD_OLD = lin('#8d7355'), IRON = lin('#2f3336'), BARK = lin('#6d5a45'), PLUME = lin('#ddcfa6'), RUBBER = lin('#232426'), SEAT = lin('#2b2725'), LAMP = lin('#f1f3ee'), TAIL = lin('#b8221f');

/** Near leaves are seen from the bike a metre away: a leaf of 16 cm reads as a paper cut-out. Backs are left out, which pays for them. */
const FINE = { count: 3.8, size: 0.8, core: 0.76, from: 0.9, to: 1.12 } as const;

class Kit {
  readonly p: number[] = []; readonly n: number[] = []; readonly c: number[] = [];
  private s: number;
  /** `fine`: close by, many small leaves drawn from outside only; far off, fewer and larger ones seen from both sides. */
  constructor(seed: number, readonly fine: boolean) { this.s = seed >>> 0; }
  rnd(a = 0, b = 1): number { this.s = (Math.imul(this.s, 1664525) + 1013904223) >>> 0; return a + (b - a) * (this.s / 4294967296); }
  tri(a: V3, b: V3, d: V3, col: V3, normal?: V3): void {
    let n = normal;
    if (!n) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...x) || 1; n = [x[0] / l, x[1] / l, x[2] / l]; }
    this.p.push(...a, ...b, ...d); this.n.push(...n, ...n, ...n); this.c.push(...col, ...col, ...col);
  }
  quad(a: V3, b: V3, d: V3, e: V3, col: V3): void { this.tri(a, b, d, col); this.tri(a, d, e, col); }
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, col: V3, top = col): void {
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], top);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col); this.quad([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], col);
    this.quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], col); this.quad([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], col);
  }
  /** A round post or pot from `a` to `b`, radii r0 and r1. */
  tube(a: V3, b: V3, r0: number, r1: number, col: V3, sides = 8, cap = false): void {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, w = d.map(v => v / l), up = Math.abs(w[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const cr = (p: number[], q: number[]) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    let u = cr(up, w); const ul = Math.hypot(...u); u = u.map(v => v / ul); const v = cr(w, u);
    const at = (o: V3, r: number, k: number): V3 => { const t = k / sides * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r; return [o[0] + u[0] * c + v[0] * s, o[1] + u[1] * c + v[1] * s, o[2] + u[2] * c + v[2] * s]; };
    for (let k = 0; k < sides; k++) { this.quad(at(a, r0, k), at(a, r0, k + 1), at(b, r1, k + 1), at(b, r1, k), col); if (cap) this.tri(b, at(b, r1, k), at(b, r1, k + 1), col); }
  }
  /**
   * A mass of leaves filling an ellipsoid: each leaf a bent diamond near the surface, darker inside and underneath.
   * `y0`: the wall, nothing grows behind it.
   */
  leaves(at: V3, r: V3, count: number, size: number, greens: readonly string[], y0 = -Infinity, bloom = 0): void {
    const inner = this.fine ? FINE.core : 0.84; this.core(at, [r[0] * inner, r[1] * inner, r[2] * inner], greens, y0);
    if (this.fine) { count = Math.round(count * FINE.count); size *= FINE.size; }
    for (let i = 0; i < count; i++) {
      const t = this.rnd(0, Math.PI * 2), h = this.rnd(-0.75, 1), q = Math.sqrt(Math.max(0, 1 - h * h)), f = this.fine ? this.rnd(FINE.from, FINE.to) : this.rnd(0.8, 1.1), d: V3 = [Math.cos(t) * q, Math.sin(t) * q, h];
      const o: V3 = [at[0] + d[0] * r[0] * f, Math.max(y0 + 0.03, at[1] + d[1] * r[1] * f), Math.max(0.05, at[2] + d[2] * r[2] * f)];
      const flower = this.rnd() < bloom && f > 0.92, s = size * this.rnd(0.7, 1.25) * (flower ? 0.7 : 1), base = lin(flower ? FLOWERS[Math.floor(this.rnd(0, FLOWERS.length))] : greens[Math.floor(this.rnd(0, greens.length))]);
      const shade = flower ? 1 : (0.58 + 0.42 * Math.max(0, Math.min(1, (h + 0.75) / 1.5))) * (this.fine ? this.rnd(0.72, 1) : 0.75 + 0.25 * (f - 0.8) / 0.3);
      this.leaf(o, [d[0] + this.rnd(-0.5, 0.5), d[1] + this.rnd(-0.5, 0.5), d[2] + this.rnd(-0.2, 0.6)], s, base.map(v => v * shade) as unknown as V3, [d[0] * 0.7, d[1] * 0.7, d[2] * 0.7 + 0.5], !this.fine);
    }
  }
  /** The dark mass behind the leaves: a lumpy closed ball, so nobody looks through a shrub. */
  core(at: V3, r: V3, greens: readonly string[], y0: number): void {
    const sides = 7, rings = [-0.95, -0.35, 0.35, 0.95], base = lin(greens[0]), at3: V3[][] = rings.map(h => Array.from({ length: sides }, () => {
      const q = this.rnd(0.86, 1.08); return [q, q * Math.sqrt(1 - h * h), h * q] as V3;
    }).map(([, w, h], k): V3 => { const t = (k + 0.5 * (h > 0 ? 1 : 0)) / sides * Math.PI * 2; return [at[0] + Math.cos(t) * w * r[0], Math.max(y0 + 0.02, at[1] + Math.sin(t) * w * r[1]), Math.max(0.03, at[2] + h * r[2])]; }));
    const face = (a: V3, b: V3, d: V3): void => {
      const m = [0, 1, 2].map(i => (a[i] + b[i] + d[i]) / 3 - at[i]), z = m[2] / r[2], shade = 0.42 + 0.3 * Math.max(0, Math.min(1, (z + 0.8) / 1.6)), n = [m[0] / r[0], m[1] / r[1], z + 0.4], l = Math.hypot(...n) || 1;
      this.tri(a, b, d, base.map(v => v * shade) as unknown as V3, n.map(v => v / l) as unknown as V3);
    };
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sides; k++) { const a = at3[i][k], b = at3[i][(k + 1) % sides], c = at3[i + 1][(k + 1) % sides], d = at3[i + 1][k]; face(a, b, c); face(a, c, d); }
    const top: V3 = [at[0], Math.max(y0 + 0.02, at[1]), at[2] + r[2]]; for (let k = 0; k < sides; k++) face(at3[3][k], at3[3][(k + 1) % sides], top);
  }
  /** One leaf, seen from both sides, facing `dir`, lit with `normal`. */
  leaf(o: V3, dir: V3, s: number, col: V3, normal: V3, backs = true): void {
    const l = Math.hypot(...dir) || 1, d = dir.map(v => v / l), a = this.rnd(0, Math.PI * 2), up = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const cr = (p: readonly number[], q: readonly number[]) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    let u = cr(up, d); const ul = Math.hypot(...u); u = u.map(v => v / ul); const v = cr(d, u), ca = Math.cos(a), sa = Math.sin(a);
    const pt = (x: number, y: number): V3 => [0, 1, 2].map(k => o[k] + (u[k] * (x * ca - y * sa) + v[k] * (x * sa + y * ca)) * s) as unknown as V3;
    const nl = Math.hypot(...normal) || 1, n = normal.map(q => q / nl) as unknown as V3, A = pt(0, -0.62), B = pt(0.36, 0), C = pt(0, 0.62), D = pt(-0.36, 0);
    this.tri(A, B, C, col, n); this.tri(A, C, D, col, n); if (backs) this.tri(C, B, A, col, n), this.tri(D, C, A, col, n);
  }
  done(): CarMesh { return { positions: Float32Array.from(this.p), normals: Float32Array.from(this.n), colours: Float32Array.from(this.c), triangles: this.p.length / 9 }; }
}

/** A plant straight up the wall between two windows, widening above them (3.1 m); `roses`: the share of leaves in flower. */
function upTheWall(k: Kit, lo: boolean, roses: number): void {
  k.tube([0.05, 0.22, 0], [0, 0.24, 1.2], 0.035, 0.025, BARK, 5);
  // Many lumps deep in one another along a wandering stem, so no single one reads as a ball.
  const lumps: [number, number, number, number][] = []; for (let i = 0; i < 8; i++) { const z = 0.32 + i * 0.35, w = 0.2 + 0.055 * i; lumps.push([Math.sin(i * 1.9) * 0.13, z, w * k.rnd(0.85, 1.15), 0.34]); }
  lumps.push([-0.62, 2.45, 0.42, 0.3], [0.66, 2.62, 0.4, 0.26], [-0.3, 2.05, 0.36, 0.34], [0.4, 2.2, 0.36, 0.34]);
  lumps.forEach(([x, z, w, h], i) => { if (lo && i % 2 && i < 8) return; k.core([x, 0.2, z], [w * 0.8, 0.16, h * (lo ? 1.3 : 0.9)], LEAF.deep, 0.1);
    for (let n = lo ? 5 : 29; n > 0; n--) { const u = k.rnd(-1, 1), v = k.rnd(-1, 1), out = Math.sqrt(Math.max(0, 1 - (u * u + v * v) / 2)), rose = k.rnd() < roses;
      const col = lin(rose ? FLOWERS[i % 2 ? 0 : 3] : (i % 3 ? LEAF.mid : LEAF.deep)[n % 4]).map(q => q * (rose ? 1 : k.rnd(0.62, 0.8) + 0.2 * out)) as unknown as V3;
      k.leaf([x + u * w * 1.12, 0.16 + 0.24 * out + k.rnd(-0.03, 0.05), Math.max(0.06, z + v * h * 1.15)], [k.rnd(-0.6, 0.6), 1, k.rnd(-0.1, 0.8)], (lo ? 0.32 : 0.125) * k.rnd(0.7, 1.25), col, [u * 0.5, 0.8, 0.5 + v * 0.2], false); } });
}

/** `d`: leaves drawn (1 near, about a quarter far, each larger). */
const BUILD: Readonly<Record<GreenModelId, (k: Kit, lo: boolean) => void>> = {
  'pot-bamboo': (k, lo) => {
    k.tube([0, 0.28, 0], [0, 0.28, 0.42], 0.17, 0.23, GREY, lo ? 6 : 12); k.tube([0, 0.28, 0.40], [0, 0.28, 0.401], 0.21, 0.01, SOIL, 8);
    k.leaves([0, 0.30, 1.0], [0.36, 0.30, 0.62], lo ? 16 : 64, lo ? 0.34 : 0.2, LEAF.lime, 0);
  },
  'pot-conifer': (k, lo) => {
    k.box(-0.21, 0.08, 0, 0.21, 0.50, 0.40, DARK, SOIL);
    for (let i = 0; i < 3; i++) k.leaves([0, 0.29, 0.62 + i * 0.27], [0.27 - i * 0.08, 0.24 - i * 0.07, 0.24], lo ? 6 : 26, lo ? 0.28 : 0.15, LEAF.deep, 0);
  },
  'pot-flowers': (k, lo) => {
    k.tube([0, 0.24, 0], [0, 0.24, 0.26], 0.13, 0.19, CLAY, lo ? 6 : 12); k.leaves([0, 0.24, 0.42], [0.25, 0.22, 0.2], lo ? 10 : 40, lo ? 0.2 : 0.11, LEAF.lime, 0, 0.3);
  },
  'pot-tree': (k, lo) => {
    k.box(-0.26, 0.04, 0, 0.26, 0.52, 0.42, WOOD_OLD, SOIL); k.tube([0, 0.28, 0.4], [0.04, 0.26, 1.3], 0.035, 0.022, BARK, 5);
    k.leaves([0.02, 0.32, 1.62], [0.46, 0.34, 0.62], lo ? 20 : 84, lo ? 0.34 : 0.19, LEAF.deep, 0);
  },
  'grass-plume': (k, lo) => {
    const n = lo ? 14 : 44;
    for (let i = 0; i < n; i++) {
      const t = k.rnd(0, Math.PI * 2), lean = k.rnd(0.15, 0.5), h = k.rnd(0.7, 1.15), w = lo ? 0.05 : 0.022, x = Math.cos(t), y = Math.sin(t) * 0.7, plume = i % 6 === 0, col = plume ? PLUME : lin(LEAF.lime[i % 4]);
      const a: V3 = [x * 0.07 - y * w, 0.35 + y * 0.07 + x * w, 0.02], b: V3 = [x * 0.07 + y * w, 0.35 + y * 0.07 - x * w, 0.02], top = plume ? 1.35 : h, r = plume ? lean * 0.35 : lean;
      const m: V3 = [x * r * 0.55, 0.35 + y * r * 0.55, top * 0.72], c: V3 = [x * r, 0.35 + y * r, plume ? top : top * 0.82], nn: V3 = [x * 0.5, y * 0.5, 0.7];
      k.tri(a, b, m, col, nn); k.tri(b, a, m, col, nn);
      if (plume) k.tube(m, c, 0.012, 0.008, PLUME, 3);
      if (plume) k.leaf([c[0], c[1], c[2]], [y, -x, 0.1], lo ? 0.3 : 0.24, PLUME, nn); else { const e: V3 = [m[0] - y * w, m[1] + x * w, m[2]]; k.tri(e, m, c, col, nn); k.tri(m, e, c, col, nn); }
    }
  },
  // A run of low growth in the strip along the wall, behind its stone edge.
  'shrub-wall': (k, lo) => {
    k.box(-0.85, 0, 0, 0.85, 0.42, 0.07, STONE, SOIL);
    for (const [x, h, w] of [[-0.55, 0.42, 0.4], [0.05, 0.62, 0.42], [0.58, 0.36, 0.36]] as const) k.leaves([x, 0.24, h * 0.62], [w, 0.26, h * 0.62], lo ? 9 : 40, lo ? 0.3 : 0.16, x < 0 ? LEAF.mid : LEAF.deep, 0, 0.05);
  },
  'shrub-tall': (k, lo) => {
    k.box(-0.45, 0, 0, 0.45, 0.42, 0.07, STONE, SOIL); for (let i = 0; i < 3; i++) k.tube([i * 0.2 - 0.2, 0.2, 0.05], [i * 0.3 - 0.3, 0.24, 0.9], 0.016, 0.01, BARK, 4);
    k.leaves([0, 0.26, 0.95], [0.5, 0.28, 0.85], lo ? 20 : 86, lo ? 0.32 : 0.17, LEAF.mid, 0);
  },
  'shrub-big': (k, lo) => {
    for (const [x, y, z, r] of [[-0.5, 0.05, 0.62, 0.72], [0.45, -0.1, 0.72, 0.78], [0, 0.4, 0.5, 0.6]] as const) k.leaves([x, y, z], [r, r * 0.9, r * 0.85], lo ? 16 : 74, lo ? 0.42 : 0.23, x < 0 ? LEAF.lime : LEAF.mid);
  },
  // Trained along the wall over the ground floor's windows, hanging down at both ends (5 m).
  // The drawn wall stands up to 0.2 m proud of the footprint: the plant hangs clear of its frames and bands.
  climber: (k, lo) => {
    k.tube([1.9, 0.24, 0], [1.75, 0.24, 2.7], 0.03, 0.018, BARK, 5); k.tube([1.75, 0.25, 2.7], [-2.3, 0.25, 2.95], 0.018, 0.012, BARK, 4);
    const n = lo ? 70 : 640;
    for (let i = 0; i < n; i++) {
      const u = k.rnd(-2.5, 2.4), tail = Math.abs(u) > 1.7 ? k.rnd() ** 1.6 * 1.7 : k.rnd() ** 2 * 0.75, z = 3.12 - tail + 0.12 * Math.sin(u * 3), col = lin(LEAF.vine[i % 4]).map(v => v * k.rnd(0.72, 1.05)) as unknown as V3;
      k.leaf([u, k.rnd(0.2, 0.48), z], [k.rnd(-0.5, 0.5), 1, k.rnd(-0.2, 0.7)], (lo ? 0.42 : 0.15) * k.rnd(0.8, 1.2), col, [k.rnd(-0.3, 0.3), 0.8, 0.5], lo);
    }
  },
  // Ivy or wisteria; the rose is the same plant in flower, used only where flowers were seen.
  'climber-up': (k, lo) => upTheWall(k, lo, 0),
  'climber-rose': (k, lo) => upTheWall(k, lo, 0.06),
  // Two metres of clipped garden hedge.
  hedge: (k, lo) => {
    const g = lin(LEAF.deep[2]); k.box(-1.02, -0.26, 0, 1.02, 0.26, 1.2, g.map(v => v * (lo ? 0.75 : 0.6)) as unknown as V3, g);
    const n = lo ? 50 : 1000;
    for (let i = 0; i < n; i++) {
      const top = k.rnd() < 0.3, end = !top && k.rnd() < 0.2, s = k.rnd() < 0.5 ? -1 : 1, z = top ? k.rnd(1.18, 1.26) : k.rnd(0.06, 1.2), x = end ? s * 1.03 : k.rnd(-1, 1), y = top || end ? k.rnd(-0.27, 0.27) : s * 0.28;
      const out: V3 = top ? [0, 0, 1] : end ? [s, 0, 0.3] : [0, s, 0.3], col = lin(LEAF.deep[i % 4]).map(v => v * (top ? 1.05 : 0.62 + 0.36 * z / 1.2)) as unknown as V3;
      k.leaf([x, y, z], [out[0] + k.rnd(-0.4, 0.4), out[1] + k.rnd(-0.4, 0.4), out[2] + k.rnd(-0.2, 0.4)], (lo ? 0.36 : 0.125) * k.rnd(0.8, 1.2), col, [out[0], out[1], out[2] + 0.3], lo);
    }
  },
  // A planted bed round a street tree, 4 m by 2 m, stone-edged.
  bed: (k, lo) => {
    k.box(-2, -1, 0, 2, 1, 0.09, STONE); k.box(-1.88, -0.88, 0.05, 1.88, 0.88, 0.10, SOIL);
    for (let i = 0; i < 7; i++) k.leaves([k.rnd(-1.6, 1.6), k.rnd(-0.65, 0.65), 0.24], [0.5, 0.42, 0.3], lo ? 7 : 26, lo ? 0.32 : 0.17, i % 2 ? LEAF.mid : LEAF.deep, -Infinity, 0.12);
  },
  bench: k => {
    for (const x of [-0.7, 0.7]) { k.box(x - 0.025, 0.12, 0, x + 0.025, 0.17, 0.82, IRON); k.box(x - 0.025, 0.52, 0, x + 0.025, 0.57, 0.62, IRON); k.box(x - 0.025, 0.12, 0.58, x + 0.025, 0.57, 0.62, IRON); }
    for (let i = 0; i < 4; i++) k.box(-0.75, 0.18 + i * 0.1, 0.42, 0.75, 0.26 + i * 0.1, 0.45, IRON);
    for (let i = 0; i < 3; i++) k.box(-0.75, 0.13, 0.54 + i * 0.1, 0.75, 0.16, 0.61 + i * 0.1, IRON);
  },
  picnic: k => {
    for (let i = 0; i < 5; i++) k.box(-0.9, -0.37 + i * 0.15, 0.72, 0.9, -0.24 + i * 0.15, 0.76, WOOD);
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const y = s * (0.66 + i * 0.14); k.box(-0.9, y - 0.06, 0.42, 0.9, y + 0.06, 0.46, WOOD); }
    for (const x of [-0.62, 0.62]) { k.box(x - 0.03, -0.82, 0.34, x + 0.03, 0.82, 0.42, WOOD_OLD); for (const s of [-1, 1]) k.tube([x, s * 0.62, 0], [x, s * 0.2, 0.72], 0.05, 0.05, WOOD_OLD, 4); }
  },
  bistro: k => {
    k.box(-0.32, 0.08, 0.68, 0.32, 0.52, 0.71, WOOD_OLD); for (const x of [-0.28, 0.28]) for (const y of [0.12, 0.48]) k.tube([x, y, 0], [x, y, 0.68], 0.018, 0.018, WOOD_OLD, 4);
    for (const s of [-1, 1]) {
      const x = s * 0.72; k.box(x - 0.2, 0.1, 0.43, x + 0.2, 0.5, 0.46, WOOD); const b = x + s * 0.19;
      for (let i = 0; i < 3; i++) k.box(b - 0.012, 0.12, 0.56 + i * 0.12, b + 0.012, 0.48, 0.62 + i * 0.12, WOOD);
      for (const y of [0.12, 0.48]) { k.tube([b, y, 0], [b, y, 0.88], 0.016, 0.016, WOOD_OLD, 4); k.tube([x - s * 0.17, y, 0], [x - s * 0.17, y, 0.44], 0.016, 0.016, WOOD_OLD, 4); }
    }
  },
  // Nose towards +x; painted faces take the item's colour.
  scooter: (k, lo) => {
    const n = lo ? 8 : 14;
    for (const x of [-0.6, 0.62]) { k.tube([x, -0.055, 0.22], [x, 0.055, 0.22], 0.22, 0.22, RUBBER, n, true); k.tube([x, 0.055, 0.22], [x, -0.055, 0.22], 0.22, 0.22, RUBBER, n, true); k.tube([x, -0.06, 0.22], [x, 0.06, 0.22], 0.1, 0.1, GREY, 6, true); }
    k.box(-0.28, -0.14, 0.2, 0.36, 0.14, 0.27, PAINT, RUBBER);
    k.quad([0.36, -0.2, 0.25], [0.36, 0.2, 0.25], [0.5, 0.17, 0.86], [0.5, -0.17, 0.86], PAINT); k.quad([0.42, 0.2, 0.25], [0.42, -0.2, 0.25], [0.55, -0.17, 0.86], [0.55, 0.17, 0.86], PAINT);
    k.quad([0.36, 0.2, 0.25], [0.42, 0.2, 0.25], [0.55, 0.17, 0.86], [0.5, 0.17, 0.86], PAINT); k.quad([0.42, -0.2, 0.25], [0.36, -0.2, 0.25], [0.5, -0.17, 0.86], [0.55, -0.17, 0.86], PAINT);
    k.tube([-0.98, 0, 0.5], [-0.62, 0, 0.52], 0.07, 0.19, PAINT, 8, true); k.tube([-0.62, 0, 0.52], [-0.14, 0, 0.5], 0.19, 0.13, PAINT, 8, true);
    k.box(-0.78, -0.13, 0.69, -0.08, 0.13, 0.78, SEAT); k.tube([0.62, 0, 0.42], [0.46, 0, 1.02], 0.04, 0.03, GREY, 5); k.tube([0.46, -0.32, 1.02], [0.46, 0.32, 1.02], 0.022, 0.022, RUBBER, 5);
    k.tube([0.44, 0, 0.98], [0.6, 0, 0.94], 0.1, 0.08, PAINT, 8, true); k.box(0.59, -0.05, 0.9, 0.62, 0.05, 1.0, LAMP); k.box(-1.0, -0.05, 0.5, -0.97, 0.05, 0.57, TAIL);
    for (const s of [-1, 1]) k.tube([0.44, s * 0.24, 1.02], [0.4, s * 0.3, 1.2], 0.01, 0.01, RUBBER, 4), k.box(0.38, s * 0.3 - 0.05, 1.18, 0.4, s * 0.3 + 0.05, 1.27, GREY);
  },
};

const cache = new Map<string, CarMesh>();
export function greenModel(id: GreenModelId, lo = false): CarMesh {
  const key = `${id}${lo ? '-lo' : ''}`, hit = cache.get(key); if (hit) return hit;
  const k = new Kit(GREEN_MODEL_IDS.indexOf(id) * 7919 + 17, !lo); BUILD[id](k, lo);
  const out = k.done(); cache.set(key, out); return out;
}
/** The dark patch each stands on: length along the wall, depth, and how far its middle is off the wall. */
export const GREEN_SHADE: Readonly<Record<GreenModelId, readonly [number, number, number]>> = {
  'pot-bamboo': [0.7, 0.6, 0.28], 'pot-conifer': [0.6, 0.6, 0.28], 'pot-flowers': [0.5, 0.45, 0.24], 'pot-tree': [0.8, 0.7, 0.28], 'grass-plume': [0.8, 0.7, 0.35], 'shrub-wall': [2.0, 0.75, 0.24], 'shrub-tall': [1.2, 0.75, 0.24],
  'shrub-big': [2.4, 1.9, 0.1], climber: [0.3, 0.2, 0.24], bed: [4.2, 2.2, 0], bench: [1.6, 0.6, 0.35], picnic: [1.9, 1.7, 0], bistro: [1.8, 0.6, 0.3], scooter: [1.8, 0.5, 0], 'climber-up': [0.7, 0.6, 0.24], 'climber-rose': [0.7, 0.6, 0.24], hedge: [2.2, 0.8, 0],
};
