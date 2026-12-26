/**
 * Geometry for the shared shop-goods kit (`?roomKit=1`): what a trade's modules are modelled with. Frame: metres, x along
 * the shop window, y toward the street (the back wall is y = 0 behind a wall module), z up from the shop floor.
 *
 * A vertex carries a position, a smooth normal, an albedo and a palette column: column 0 is the albedo itself, 1..15
 * read the shop's own palette (recipe.ts), so one drawn-many-times module takes each shop's colours. `gloss` marks
 * wrapped sweets, glazed china and lacquer. Light is baked per vertex afterwards (bake.ts), so nothing here is shaded.
 *
 * `lod` is 0 (at the window), 1 (across the street) or 2 (down the street): the primitives take their segment counts
 * from it, so a piece is written once.
 */
import { labelBytes } from './labels.js';
import { ART_BITS, artBytes, artTone } from './shopArt.js';

export type V3 = [number, number, number];
export type Lod = 0 | 1 | 2;
export type Paint = { rgb: V3; col: number; gloss: boolean; glow: boolean; /** A place on the label sheet (labels.ts): rgb is then 1 and the two bytes over 255. */ label?: boolean };

/** A literal colour (`#rrggbb`), or a palette column with a brightness multiplier. */
export function paint(c: string | number, o: { k?: number; gloss?: boolean; glow?: boolean } = {}): Paint {
  const k = o.k ?? 1;
  if (typeof c === 'number') return { rgb: [k, k, k], col: c, gloss: !!o.gloss, glow: !!o.glow };
  const n = parseInt(c.slice(1), 16);
  return { rgb: [((n >> 16) & 255) / 255 * k, ((n >> 8) & 255) / 255 * k, (n & 255) / 255 * k], col: 0, gloss: !!o.gloss, glow: !!o.glow };
}

/** A rigid placement with a uniform or per-axis scale: scale, then turn about z (`yaw`), x (`tilt`), y (`roll`), then move. */
export type Place = { at?: V3; yaw?: number; tilt?: number; roll?: number; s?: number | V3 };

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

export class KitMesh {
  readonly pos: number[] = [];
  readonly nor: number[] = [];
  readonly rgb: number[] = [];
  /** Palette column (low nibble), 16 gloss, 32 glow (its own light, never shaded), 64 a label; all three, a cover or poster (shopArt.ts). */
  readonly slot: number[] = [];
  readonly idx: number[] = [];
  constructor(readonly lod: Lod = 0) {}
  get vertexCount(): number { return this.pos.length / 3; }
  get triangleCount(): number { return this.idx.length / 3; }

  vert(p: V3, n: V3, c: Paint): number {
    this.pos.push(...p); this.nor.push(...n); this.rgb.push(...c.rgb);
    this.slot.push(c.col | (c.gloss ? 16 : 0) | (c.glow ? 32 : 0) | (c.label ? 64 : 0));
    return this.vertexCount - 1;
  }
  /** Copy `m` in at a place, optionally repainting its palette columns (`cols[from] = to`). */
  add(m: KitMesh, p: Place = {}, cols?: Readonly<Record<number, number>>): this {
    const s: V3 = typeof p.s === 'number' ? [p.s, p.s, p.s] : p.s ?? [1, 1, 1], at = p.at ?? [0, 0, 0];
    const cy = Math.cos(p.yaw ?? 0), sy = Math.sin(p.yaw ?? 0), cx = Math.cos(p.tilt ?? 0), sx = Math.sin(p.tilt ?? 0), cr = Math.cos(p.roll ?? 0), sr = Math.sin(p.roll ?? 0);
    const turn = (v: V3): V3 => {
      const [a, b, c]: V3 = [v[0] * cr + v[2] * sr, v[1], -v[0] * sr + v[2] * cr];
      const y = b * cx - c * sx, z = b * sx + c * cx;
      return [a * cy - y * sy, a * sy + y * cy, z];
    };
    const base = this.vertexCount, flip = s[0] * s[1] * s[2] < 0;
    for (let i = 0; i < m.vertexCount; i++) {
      const v = turn([m.pos[i * 3] * s[0], m.pos[i * 3 + 1] * s[1], m.pos[i * 3 + 2] * s[2]]);
      this.pos.push(v[0] + at[0], v[1] + at[1], v[2] + at[2]);
      this.nor.push(...unit(turn([m.nor[i * 3] / s[0], m.nor[i * 3 + 1] / s[1], m.nor[i * 3 + 2] / s[2]])));
      this.rgb.push(m.rgb[i * 3], m.rgb[i * 3 + 1], m.rgb[i * 3 + 2]);
      const c = m.slot[i] & 15;
      this.slot.push(cols && c in cols ? (m.slot[i] & ~15) | cols[c] : m.slot[i]);
    }
    for (let i = 0; i < m.idx.length; i += 3) this.idx.push(base + m.idx[i], base + m.idx[i + (flip ? 2 : 1)], base + m.idx[i + (flip ? 1 : 2)]);
    return this;
  }

  /** A flat rectangle: corner `o`, edges `u` and `v`, facing u x v, cut into cells about `step` m so its shading can vary. */
  rect(o: V3, u: V3, v: V3, c: Paint, step = [0.3, 0.7, 9][this.lod]): this {
    const lu = Math.hypot(...u), lv = Math.hypot(...v), nu = Math.max(1, Math.round(lu / step)), nv = Math.max(1, Math.round(lv / step)), n = unit(cross(u, v)), base = this.vertexCount;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) this.vert([0, 1, 2].map(k => o[k] + u[k] * i / nu + v[k] * j / nv) as V3, n, c);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + nu + 1; this.idx.push(a, a + 1, b + 1, a, b + 1, b); }
    return this;
  }
  /** One picture of the label sheet, upright on [o, o + u] x [o, o + v] (u to the reader's right), over the paint's colour. */
  label(o: V3, u: V3, v: V3, cell: number, c: Paint): this {
    const [a, b, top, foot] = labelBytes(cell), n = unit(cross(u, v)), base = this.vertexCount;
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) this.vert([0, 1, 2].map(k => o[k] + u[k] * i + v[k] * j) as V3, n, { ...c, label: true, rgb: [1, (i ? b : a) / 255, (j ? top : foot) / 255] });
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    return this;
  }
  /**
   * A book cover or poster of the shop-art sheet (shopArt.ts) on the same corners. It is the front itself, not a sheet over
   * one: leave out the face it stands for, or keep it 5 mm clear, or the two flicker. Down the street it is its own average colour.
   */
  art(o: V3, u: V3, v: V3, cell: number, c: Paint): this {
    if (this.lod === 2) return this.rect(o, u, v, paint(artTone(cell)), 9);
    const [a, b, top, foot] = artBytes(cell), n = unit(cross(u, v)), base = this.vertexCount;
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) { this.vert([0, 1, 2].map(k => o[k] + u[k] * i + v[k] * j) as V3, n, { ...c, rgb: [1, (i ? b : a) / 255, (j ? top : foot) / 255] }); this.slot[this.vertexCount - 1] |= ART_BITS; }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    return this;
  }
  /** A board of the sheet's signs on the same corners: it lies on its side in its cell, so the reader's right is down the sheet. */
  sign(o: V3, u: V3, v: V3, cell: number, c: Paint): this {
    const [a, b, top, foot] = labelBytes(cell), n = unit(cross(u, v)), base = this.vertexCount;
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) this.vert([0, 1, 2].map(k => o[k] + u[k] * i + v[k] * j) as V3, n, { ...c, label: true, rgb: [1, (j ? b : a) / 255, (i ? foot : top) / 255] });
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    return this;
  }
  /** A box; `r` rounds its edges (a chamfer with smooth normals: two triangles more per edge, a soft highlight). `skip` drops faces: any of `-x +x -y +y -z +z`. */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: Paint, o: { r?: number; skip?: string; step?: number } = {}): this {
    const r = this.lod === 0 ? Math.min(o.r ?? 0, (x1 - x0) / 2.01, (y1 - y0) / 2.01, (z1 - z0) / 2.01) : 0, skip = o.skip ?? '';
    if (r < 1e-4) {
      const X = x1 - x0, Y = y1 - y0, Z = z1 - z0, st = o.step;
      if (!skip.includes('+y')) this.rect([x1, y1, z0], [-X, 0, 0], [0, 0, Z], c, st);
      if (!skip.includes('-y')) this.rect([x0, y0, z0], [X, 0, 0], [0, 0, Z], c, st);
      if (!skip.includes('+z')) this.rect([x0, y0, z1], [X, 0, 0], [0, Y, 0], c, st);
      if (!skip.includes('-z')) this.rect([x0, y1, z0], [X, 0, 0], [0, -Y, 0], c, st);
      if (!skip.includes('+x')) this.rect([x1, y0, z0], [0, Y, 0], [0, 0, Z], c, st);
      if (!skip.includes('-x')) this.rect([x0, y1, z0], [0, -Y, 0], [0, 0, Z], c, st);
      return this;
    }
    // The rounded box: 24 vertices, each face inset by r, joined across edges and corners with the face normals kept.
    const lo: V3 = [x0, y0, z0], hi: V3 = [x1, y1, z1], base = this.vertexCount;
    const at = (axis: number, side: number, a: number, b: number): number => base + ((axis * 2 + side) * 4 + a * 2 + b);
    for (let axis = 0; axis < 3; axis++) for (let side = 0; side < 2; side++) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
      const p: V3 = [0, 0, 0], n: V3 = [0, 0, 0], u = (axis + 1) % 3, v = (axis + 2) % 3;
      p[axis] = side ? hi[axis] : lo[axis]; n[axis] = side ? 1 : -1;
      p[u] = a ? hi[u] - r : lo[u] + r; p[v] = b ? hi[v] - r : lo[v] + r;
      this.vert(p, n, c);
    }
    const quad = (a: number, b: number, d: number, e: number) => { this.face3(a, b, d); this.face3(a, d, e); };
    for (let axis = 0; axis < 3; axis++) {
      const u = (axis + 1) % 3, v = (axis + 2) % 3;
      for (let side = 0; side < 2; side++) quad(at(axis, side, 0, 0), at(axis, side, 1, 0), at(axis, side, 1, 1), at(axis, side, 0, 1));
      // Edges running along `axis`, between the u faces and the v faces.
      for (let su = 0; su < 2; su++) for (let sv = 0; sv < 2; sv++) quad(at(u, su, sv, 0), at(u, su, sv, 1), at(v, sv, 1, su), at(v, sv, 0, su));
    }
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) this.face3(at(0, i, j, k), at(1, j, k, i), at(2, k, i, j));
    return this;
  }
  /** One triangle, wound to agree with its vertices' normals. */
  private face3(a: number, b: number, c: number): void {
    const P = (i: number): V3 => [this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]], N = (i: number): V3 => [this.nor[i * 3], this.nor[i * 3 + 1], this.nor[i * 3 + 2]];
    const f = cross(sub(P(b), P(a)), sub(P(c), P(a))), n = [N(a), N(b), N(c)].reduce((s, q) => s + q[0] * f[0] + q[1] * f[1] + q[2] * f[2], 0);
    if (n >= 0) this.idx.push(a, b, c); else this.idx.push(a, c, b);
  }
  /**
   * A skin over rings of points (each ring the same count, going round counter-clockwise seen from the far end), smooth
   * normals from the faces round each vertex. `cap` closes the first and last ring. Colours by ring, or one for all.
   */
  loft(rings: V3[][], c: Paint | ((ring: number, k: number) => Paint), o: { cap0?: boolean; cap1?: boolean; open?: boolean; /** Colour each cell, not each vertex: a hard edge where the colour changes. */ crisp?: boolean } = {}): this {
    const n = rings[0].length, base = this.vertexCount, col = typeof c === 'function' ? c : () => c, from = this.idx.length;
    for (const [i, r] of rings.entries()) for (let k = 0; k < n; k++) this.vert(r[k], [0, 0, 0], col(i, k));
    const last = o.open ? n - 1 : n;
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < last; k++) {
      const a = base + i * n + k, b = base + i * n + (k + 1) % n, d = a + n, e = b + n;
      this.idx.push(a, b, e, a, e, d);
    }
    this.smooth(base, from);
    if (o.crisp) {
      const made = new Map<string, number>(), P = (v: number): V3 => [this.pos[v * 3], this.pos[v * 3 + 1], this.pos[v * 3 + 2]], N = (v: number): V3 => [this.nor[v * 3], this.nor[v * 3 + 1], this.nor[v * 3 + 2]];
      for (let t = from, end = this.idx.length; t < end; t += 6) {
        const at = (t - from) / 6, c = col(Math.floor(at / last), at % last), key = `${c.rgb}|${c.col}`;
        for (let q = t; q < t + 6; q++) { const v = this.idx[q], id = `${v}|${key}`; let w = made.get(id); if (w === undefined) made.set(id, w = this.vert(P(v), N(v), c)); this.idx[q] = w; }
      }
    }
    const cap = (i: number, up: boolean) => {
      const r = rings[i], mid = [0, 1, 2].map(k => r.reduce((s, p) => s + p[k], 0) / n) as V3;
      const e = unit(cross(sub(r[Math.floor(n / 3)], r[0]), sub(r[Math.floor(2 * n / 3)], r[0]))), nn: V3 = up ? e : [-e[0], -e[1], -e[2]];
      const m = this.vert(mid, nn, col(i, 0)), f = r.map((p, k) => this.vert(p, nn, col(i, k)));
      for (let k = 0; k < n; k++) if (up) this.idx.push(m, f[k], f[(k + 1) % n]); else this.idx.push(m, f[(k + 1) % n], f[k]);
    };
    if (o.cap0) cap(0, false);
    if (o.cap1) cap(rings.length - 1, true);
    return this;
  }
  private smooth(base: number, from: number): void {
    // Vertices at one point share a normal (a ring pinched to a tip).
    const acc = new Map<string, V3>(), key = (i: number) => `${this.pos[i * 3].toFixed(5)},${this.pos[i * 3 + 1].toFixed(5)},${this.pos[i * 3 + 2].toFixed(5)}`;
    for (let i = from; i < this.idx.length; i += 3) {
      const t = [this.idx[i], this.idx[i + 1], this.idx[i + 2]], p = t.map(q => [this.pos[q * 3], this.pos[q * 3 + 1], this.pos[q * 3 + 2]] as V3), f = cross(sub(p[1], p[0]), sub(p[2], p[0]));
      for (const q of t) { const k = key(q), a = acc.get(k); if (a) { a[0] += f[0]; a[1] += f[1]; a[2] += f[2]; } else acc.set(k, [...f]); }
    }
    for (let i = base; i < this.vertexCount; i++) { const n = unit(acc.get(key(i)) ?? [0, 0, 1]); this.nor[i * 3] = n[0]; this.nor[i * 3 + 1] = n[1]; this.nor[i * 3 + 2] = n[2]; }
  }
  /** The rings of a mesh that is one loft (`count` of them), to skin it again in other paints. */
  ringsOf(count: number): V3[][] {
    const n = this.vertexCount / count;
    return Array.from({ length: count }, (_, i) => Array.from({ length: n }, (_, k) => { const v = (i * n + k) * 3; return [this.pos[v], this.pos[v + 1], this.pos[v + 2]] as V3; }));
  }
  /** Round segments for a radius at this level. */
  seg(r: number): number { return Math.max(3, Math.min(this.lod === 0 ? 16 : this.lod === 1 ? 7 : 4, Math.round((this.lod === 0 ? 7 : this.lod === 1 ? 4.2 : 3) + r * (this.lod === 0 ? 50 : 14)))); }
  /** A turned shape about a vertical axis at (x, y): profile of [radius, z] from the bottom up. */
  lathe(x: number, y: number, profile: ReadonlyArray<readonly [number, number]>, c: Paint | ((ring: number, k: number) => Paint), o: { seg?: number; cap0?: boolean; cap1?: boolean } = {}): this {
    const n = o.seg ?? this.seg(Math.max(...profile.map(p => p[0])));
    return this.loft(profile.map(([r, z]) => Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2; return [x + r * Math.cos(a), y + r * Math.sin(a), z] as V3; })), c, { cap0: o.cap0, cap1: o.cap1 ?? true });
  }
  ball(x: number, y: number, z: number, r: number, c: Paint, o: { sx?: number; sy?: number; sz?: number } = {}): this {
    const h = this.lod === 0 ? (r < 0.03 ? 3 : r < 0.07 ? 4 : r < 0.12 ? 5 : 7) : this.lod === 1 ? 3 : 2, n = r < 0.03 ? [5, 4, 3][this.lod] : this.seg(r), rings: V3[][] = [];
    for (let i = 0; i <= h; i++) { const t = -Math.PI / 2 + Math.PI * i / h; rings.push(Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2; return [x + r * (o.sx ?? 1) * Math.cos(t) * Math.cos(a), y + r * (o.sy ?? 1) * Math.cos(t) * Math.sin(a), z + r * (o.sz ?? 1) * Math.sin(t)] as V3; })); }
    return this.loft(rings, c);
  }
  /** A tube along a path; `r` one radius or one per point, `flat` squashes it across its own side direction. */
  tube(path: V3[], r: number | number[], c: Paint, o: { seg?: number; caps?: boolean; flat?: number } = {}): this {
    const rs = Array.isArray(r) ? r : path.map(() => r), n = o.seg ?? Math.max(3, Math.min([8, 5, 3][this.lod], this.seg(Math.max(...rs))));
    let ref: V3 = [0, 0, 1];
    const rings = path.map((p, i) => {
      const d = unit(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
      if (i === 0) ref = Math.abs(d[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1];
      const a = unit(cross(ref, d)), b = cross(d, a); ref = b;
      return Array.from({ length: n }, (_, k) => { const t = k / n * Math.PI * 2, ca = Math.cos(t) * rs[i], cb = Math.sin(t) * rs[i] * (o.flat ?? 1); return [p[0] + a[0] * ca + b[0] * cb, p[1] + a[1] * ca + b[1] * cb, p[2] + a[2] * ca + b[2] * cb] as V3; });
    });
    return this.loft(rings, c, { cap0: o.caps, cap1: o.caps });
  }
}

/** Seeded 0..1 numbers for a module's own scatter (which jar holds what), the same in every build. */
export function dice(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
