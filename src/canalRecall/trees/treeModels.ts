/**
 * Authored tree models (lane trees-20261222, `?treeStyle=clean|leafy|lush`, default off).
 *
 * The inventory trees drew every crown as three faceted balls on a pole. A model here is one crown mesh of separate leaf
 * clumps, with sky between them, and one wood mesh (trunk and limbs that carry the clumps), both instanced per tree. A
 * model is authored once from a reference tree in metres and stored 1 high; an instance scales it by the tree's height,
 * and sideways by its species' measured crown width (`modelScale`). Light and shade inside the crown are vertex colours that multiply the
 * species colour: clump tops are light and warm, undersides and the inside of the crown dark and cool.
 *
 * Styles, for David to pick from (brief 2026-12-22: "slightly more low-poly and playful than the slightly dark look of
 * the bikenyc/GTA look"):
 *  - clean: smooth rounded clumps;
 *  - leafy: smooth clumps with solid, oversized leaf blades standing off them;
 *  - lush:  drawn leaf sprays (leafAtlas.ts) all over each clump, so its edge and the gaps are leaves.
 * Each has a `near` and a `far` mesh of the same clumps (BatchCull `lod`), so a tree keeps its shape as it recedes.
 *
 * Pure: no THREE, no DOM. Tested in treeModels.test.ts.
 */
export const TREE_STYLES = ['clean', 'leafy', 'lush'] as const;
export type TreeStyle = (typeof TREE_STYLES)[number];
/** The style drawn when nothing is asked (null: the three-lobe crowns, as before). */
export const TREE_STYLE_DEFAULT: TreeStyle | null = null;

/** `?treeStyle=`, or `globalThis.__canalRecallTreeStyle`; `0`/`off` gives the old crowns. Tolerates a non-browser global. */
export function treeStyle(search?: string, g: any = globalThis): TreeStyle | null {
  let v: string | null = null;
  try { v = new URLSearchParams(search ?? g.location?.search ?? '').get('treeStyle'); } catch { /* no URLSearchParams */ }
  v ??= g.__canalRecallTreeStyle ?? null;
  if (v === null) return TREE_STYLE_DEFAULT;
  return (TREE_STYLES as readonly string[]).includes(v) ? (v as TreeStyle) : null;
}

/** Variants per species model: neighbours differ by variant and by yaw. */
export const TREE_MODEL_VARIANTS = 2;
export type TreeLod = 'near' | 'far';
export type MeshData = { positions: Float32Array; normals: Float32Array; colours: Float32Array; uvs: Float32Array | null; triangles: number };

type V3 = [number, number, number];
/** One leaf clump: centre and radii in the reference tree's metres. */
export type Clump = { c: V3; r: V3; yaw: number; /** Left out of the far mesh. */ detail?: boolean };
export type TreeModel = { height: number; radius: number; clumps: Clump[]; limbs: { from: V3; to: V3; r0: number; r1: number; detail?: boolean }[] };

/** Small seeded generator (mulberry32). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * The street elm: a clear trunk to about a third of the height, then a handful of steep limbs that fan out like a vase
 * and carry a wide, open, slightly flat-topped crown (Ulmus hollandica 'Vegeta', 'Dodoens', the canal elms).
 */
export function elmModel(variant: number): TreeModel {
  const rand = rng(7919 * (variant + 1)), H = 15, R = 4.8, fork = 4.4 + rand() * 0.5;
  const clumps: Clump[] = [], limbs: TreeModel['limbs'] = [];
  const j = (v: number) => (rand() - 0.5) * 2 * v;
  const add = (x: number, y: number, z: number, r: number, flat: number) => { const c: Clump = { c: [x, y, z], r: [r * (1 + j(0.1)), r * (1 + j(0.1)), r * flat], yaw: rand() * Math.PI }; clumps.push(c); return c; };
  // The main limbs: each runs to an outer clump and carries a second one beside it.
  const n = 5, turn = rand() * Math.PI;
  for (let i = 0; i < n; i++) {
    const a = turn + ((i + j(0.16)) / n) * Math.PI * 2, out = 3.25 + j(0.3), z = 10.2 + (i % 2 ? 0.8 : -0.3) + j(0.35);
    const elbow: V3 = [Math.cos(a) * 1.15, Math.sin(a) * 1.15, fork + 2.7 + j(0.3)];
    limbs.push({ from: [0, 0, fork - 0.35], to: elbow, r0: 0.21, r1: 0.15 });
    const main = add(Math.cos(a) * out, Math.sin(a) * out, z, 1.45 + rand() * 0.3, 0.8);
    limbs.push({ from: elbow, to: main.c, r0: 0.15, r1: 0.06 });
    const s = a + 0.62 + j(0.12), side = add(Math.cos(s) * 2.95, Math.sin(s) * 2.95, z + 0.95 + j(0.3), 1.15 + rand() * 0.25, 0.8);
    side.detail = true; limbs.push({ from: elbow, to: side.c, r0: 0.1, r1: 0.05, detail: true });
    // Most limbs also hold a small, lower clump outside the fork; the missing one is a gap to see the wood through.
    if (i !== variant % n) {
      const b = a + 0.3 + j(0.2), low = add(Math.cos(b) * 2.5, Math.sin(b) * 2.5, 7.9 + j(0.5), 0.95 + rand() * 0.25, 0.78);
      limbs.push({ from: [Math.cos(a) * 0.9, Math.sin(a) * 0.9, fork + 1.9], to: low.c, r0: 0.09, r1: 0.05, detail: true });
    }
  }
  // The top: a loose ring of four and two crests off the axis, so the outline is a broad dome with notches in it.
  for (let i = 0; i < 4; i++) {
    const a = turn + 0.6 + ((i + j(0.12)) / 4) * Math.PI * 2;
    const top = add(Math.cos(a) * 1.85, Math.sin(a) * 1.85, 12.35 + j(0.35), 1.4 + rand() * 0.25, 0.82);
    if (i % 2) limbs.push({ from: [0, 0, fork + 0.6], to: top.c, r0: 0.13, r1: 0.05, detail: true });
  }
  add(0.55 + j(0.3), j(0.5), 13.75, 1.25, 0.84); add(-0.75 + j(0.3), j(0.5), 13.3, 1.2, 0.84).detail = true;
  // The heart of the crown: closes the view straight through it, in shade.
  const heart = add(0, 0, 11.2, 1.75, 1); limbs.push({ from: [0, 0, fork - 0.2], to: heart.c, r0: 0.18, r1: 0.08 });
  limbs.push({ from: [0, 0, 0], to: [0, 0, fork], r0: 0.25, r1: 0.2 });
  return { height: H, radius: R, clumps, limbs };
}

/** An icosphere's triangles (unit), as flat vertex triples. */
function icosphere(detail: number): V3[][] {
  const t = (1 + Math.sqrt(5)) / 2, v: V3[] = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(p => unit(p as V3));
  const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  let tris = f.map(([a, b, c]) => [v[a], v[b], v[c]]);
  for (let d = 0; d < detail; d++) tris = tris.flatMap(([a, b, c]) => { const ab = unit(mid(a, b)), bc = unit(mid(b, c)), ca = unit(mid(c, a)); return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]; });
  return tris;
}
const unit = (p: V3): V3 => { const l = Math.hypot(p[0], p[1], p[2]) || 1; return [p[0] / l, p[1] / l, p[2] / l]; };
const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Writes triangles in the reference tree's metres and returns them 1 high. */
class Soup {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private uv: number[] = [];
  tri(a: V3, b: V3, c: V3, na: V3, nb: V3, nc: V3, ca: V3, cb: V3, cc: V3): void { this.p.push(...a, ...b, ...c); this.n.push(...na, ...nb, ...nc); this.c.push(...ca, ...cb, ...cc); }
  uvs(...uv: number[]): void { this.uv.push(...uv); }
  finish(m: TreeModel): MeshData {
    const p = Float32Array.from(this.p, v => v / m.height);
    return { positions: p, normals: Float32Array.from(this.n), colours: Float32Array.from(this.c), uvs: this.uv.length ? Float32Array.from(this.uv) : null, triangles: p.length / 9 };
  }
}

/** Is `p` inside clump `k`, shrunk to `by` of its size? */
function inside(k: Clump, p: V3, by: number): boolean {
  const d = sub(p, k.c), co = Math.cos(k.yaw), si = Math.sin(k.yaw), x = d[0] * co + d[1] * si, y = -d[0] * si + d[1] * co;
  return (x / k.r[0]) ** 2 + (y / k.r[1]) ** 2 + (d[2] / k.r[2]) ** 2 < by * by;
}

/** The shade at a crown point: `up` is how far up its clump it lies (-1..1), `depth` how far inside the crown (0..1). */
function shade(up: number, depth: number, height01: number): V3 {
  const t = clamp01((up + 1) / 2), l = (0.66 + 0.56 * t) * (1 - 0.34 * depth) * (0.9 + 0.16 * height01);
  // Warm on top, cool below.
  return [l * (0.86 + 0.2 * t), l, l * (1.08 - 0.24 * t)];
}

export function crownMesh(m: TreeModel, style: TreeStyle, lod: TreeLod, seed = 1): MeshData {
  const out = new Soup(), rand = rng(seed * 104729), far = lod === 'far';
  const lush = style === 'lush';
  const ball = icosphere(far ? 0 : style === 'clean' ? 2 : 1);
  const zs = m.clumps.map(k => k.c[2]), z0 = Math.min(...zs), z1 = Math.max(...zs), axis = (z0 + z1) / 2;
  const depthAt = (p: V3) => { const rr = Math.hypot(p[0], p[1]) / m.radius, zz = Math.abs(p[2] - axis) / (m.height - axis); return clamp01(1.15 - Math.hypot(rr, zz * 0.9) * 1.25); };
  const clumps = far ? m.clumps.filter(k => !k.detail) : m.clumps;
  for (const k of clumps) {
    const co = Math.cos(k.yaw), si = Math.sin(k.yaw), grow = (far ? 1.2 : 1) * (lush ? (far ? 0.92 : 0.84) : 1);
    // A lumpy surface: two slow waves.
    const w1 = rand() * 6.28, w2 = rand() * 6.28;
    const at = (u: V3): V3 => {
      const lump = 1 + (far ? 0 : 0.07) * (Math.sin(u[0] * 4 + w1) + Math.sin(u[1] * 4 + u[2] * 3 + w2));
      const x = u[0] * k.r[0] * lump * grow, y = u[1] * k.r[1] * lump * grow;
      return [k.c[0] + x * co - y * si, k.c[1] + x * si + y * co, k.c[2] + u[2] * k.r[2] * lump * grow];
    };
    const normal = (u: V3): V3 => { const x = u[0] / k.r[0], y = u[1] / k.r[1]; return unit([x * co - y * si, x * si + y * co, u[2] / k.r[2]]); };
    const col = (p: V3, up: number) => shade(up, depthAt(p), clamp01((p[2] - z0) / (z1 - z0)));
    for (const [a, b, c] of ball) {
      const pa = at(a), pb = at(b), pc = at(c);
      // A triangle wholly inside another clump is never seen.
      if (clumps.some(o => o !== k && inside(o, pa, 0.88) && inside(o, pb, 0.88) && inside(o, pc, 0.88))) continue;
      const dim = (g: V3): V3 => (lush ? [g[0] * 0.94, g[1] * 0.94, g[2] * 0.94] : g);
      out.tri(pa, pb, pc, normal(a), normal(b), normal(c), dim(col(pa, a[2])), dim(col(pb, b[2])), dim(col(pc, c[2])));
      if (lush) { // The closed leaf cover (the atlas's last cell), laid flat on the triangle.
        const q = Math.floor(rand() * 2) * 0.05; out.uvs(0.54 + q, 0.54, 0.9 + q, 0.56, 0.7 + q, 0.94);
      }
    }
    if (lush) {
      // Leaf sprays: square cards lying on the clump, each tipped its own way; both sides drawn, lit as the clump is.
      const count = far ? 7 : 26;
      for (let i = 0; i < count; i++) {
        const z = 1 - (2 * (i + 0.5)) / count, a = i * 2.39996 + w2, s = Math.sqrt(1 - z * z), u: V3 = [Math.cos(a) * s, Math.sin(a) * s, z], p = at(u);
        if (clumps.some(o => o !== k && inside(o, p, 0.8))) continue;
        const n = normal(u), t0 = unit(cross(n, Math.abs(n[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), b0 = cross(n, t0), roll = rand() * 6.28, tip = 0.35 + rand() * 0.5, size = (far ? 1.2 : 0.84) * (0.8 + 0.4 * rand());
        const t1 = [0, 1, 2].map(q => t0[q] * Math.cos(roll) + b0[q] * Math.sin(roll)) as V3, b1 = cross(n, t1);
        const t2 = [0, 1, 2].map(q => t1[q] * Math.cos(tip) + n[q] * Math.sin(tip)) as V3;
        const c0 = [0, 1, 2].map(q => p[q] + n[q] * 0.12) as V3, corner = (x: number, y: number) => [0, 1, 2].map(q => c0[q] + (t2[q] * x + b1[q] * y) * size) as V3;
        const A = corner(-1, -1), B = corner(1, -1), D = corner(1, 1), E = corner(-1, 1), tone = 0.92 + rand() * 0.24;
        // Leaves let light through: a lifted, fresher shade than the closed clumps.
        const g = (v: V3) => col(v, Math.min(1, Math.max(-1, u[2] + (v[2] - p[2]) * 0.35))).map((q, e) => (q * 0.86 + 0.2) * tone * (e === 1 ? 1.05 : 1)) as V3, ga = g(A), gb = g(B), gd = g(D), ge = g(E);
        const cell = i % 3, e = 5 / 256, x0 = (cell % 2) * 0.5 + e, y0 = (cell >> 1) * 0.5 + e, x1 = x0 + 0.5 - 2 * e, y1 = y0 + 0.5 - 2 * e;
        out.tri(A, B, D, n, n, n, ga, gb, gd); out.uvs(x0, y0, x1, y0, x1, y1); out.tri(A, D, E, n, n, n, ga, gd, ge); out.uvs(x0, y0, x1, y1, x0, y1);
        out.tri(A, D, B, n, n, n, ga, gd, gb); out.uvs(x0, y0, x1, y1, x1, y0); out.tri(A, E, D, n, n, n, ga, ge, gd); out.uvs(x0, y0, x0, y1, x1, y1);
      }
    }
    if (style !== 'leafy') continue;
    // Leaf blades: a kite standing off the clump, folded along its rib (two triangles), pointing out and a little down.
    const count = far ? 4 : 40;
    for (let i = 0; i < count; i++) {
      const z = 1 - (2 * (i + 0.5)) / count, a = i * 2.39996 + w1, s = Math.sqrt(1 - z * z), u: V3 = [Math.cos(a) * s, Math.sin(a) * s, z];
      const p = at(u);
      if (clumps.some(o => o !== k && inside(o, p, 0.95))) continue;
      const n = normal(u), len = (far ? 1.3 : 0.85) * (0.8 + rand() * 0.45), wid = len * 0.36;
      // Along the surface, mostly downhill, tipped outwards.
      const spin = (rand() - 0.5) * 1.6, down = unit(cross(cross(n, Math.abs(n[2]) > 0.95 ? [1, 0, 0] : [0, 0, -1]), n)), sideways = cross(n, down);
      const along = unit([0, 1, 2].map(q => (down[q] * Math.cos(spin) + sideways[q] * Math.sin(spin)) + n[q] * 0.55) as V3), side = unit(cross(n, along));
      const base = [0, 1, 2].map(q => p[q] - along[q] * len * 0.35) as V3, tip = [0, 1, 2].map(q => p[q] + along[q] * len * 0.65 + n[q] * 0.04) as V3;
      const mm = [0, 1, 2].map(q => p[q] + n[q] * 0.07) as V3, l = [0, 1, 2].map(q => mm[q] - side[q] * wid) as V3, r = [0, 1, 2].map(q => mm[q] + side[q] * wid) as V3;
      const tone = 0.88 + rand() * 0.42, g = col(p, clamp01(u[2] * 0.5 + 0.75) * 2 - 1).map(v => v * tone) as V3;
      const nl = unit([0, 1, 2].map(q => n[q] - side[q] * 0.35) as V3), nr = unit([0, 1, 2].map(q => n[q] + side[q] * 0.35) as V3);
      out.tri(base, l, tip, nl, nl, nl, g, g, g); out.tri(base, tip, r, nr, nr, nr, g, g, g);
    }
  }
  return out.finish(m);
}

/** Trunk and limbs: tapered prisms, open at both ends (the ends are in the ground, in the trunk or in a clump). */
export function woodMesh(m: TreeModel, lod: TreeLod): MeshData {
  const out = new Soup();
  for (const { from, to, r0, r1, detail } of m.limbs) {
    if (detail && lod === 'far') continue;
    const trunk = from[2] === 0, sides = lod === 'far' ? (trunk ? 4 : 3) : trunk ? 8 : 5;
    const d = unit(sub(to, from)), x = unit(cross(d, Math.abs(d[2]) > 0.98 ? [1, 0, 0] : [0, 0, 1])), y = cross(d, x);
    // The trunk stands on a short root flare.
    const rings: { p: V3; r: number }[] = trunk && lod === 'near' ? [{ p: from, r: r0 * 1.35 }, { p: [0, 0, 0.55], r: r0 }, { p: to, r: r1 }] : [{ p: from, r: r0 }, { p: to, r: r1 }];
    const g = (z: number): V3 => { const l = z < 0.5 ? 0.8 : 1 - 0.38 * clamp01((z - m.height * 0.3) / (m.height * 0.45)); return [l, l, l]; };
    for (let k = 1; k < rings.length; k++) for (let i = 0; i < sides; i++) {
      const at = (q: number, ring: { p: V3; r: number }) => { const a = (q / sides) * Math.PI * 2, n = [0, 1, 2].map(e => x[e] * Math.cos(a) + y[e] * Math.sin(a)) as V3; return { n, p: [0, 1, 2].map(e => ring.p[e] + n[e] * ring.r) as V3 }; };
      const a = at(i, rings[k - 1]), b = at(i + 1, rings[k - 1]), c = at(i + 1, rings[k]), e = at(i, rings[k]);
      out.tri(a.p, b.p, c.p, a.n, b.n, c.n, g(a.p[2]), g(b.p[2]), g(c.p[2])); out.tri(a.p, c.p, e.p, a.n, c.n, e.n, g(a.p[2]), g(c.p[2]), g(e.p[2]));
    }
  }
  return out.finish(m);
}

/** Which model draws `species` (tree-typology.js normalizedTreeName), or null: the old crown. */
export function modelOf(species: string, archetype: string): 'elm' | null {
  // The street elms. 'Columella' is a column; pruned forms (candelabra, pollard) keep their own crowns.
  return /^ulmus\b/.test(species) && ['rounded', 'pyramidal', 'upright-oval', 'airy-oval', 'vase'].includes(archetype) ? 'elm' : null;
}

/** Within this of the eye a tree is drawn from its `near` mesh, metres (the whole 48 m cell switches). */
export const TREE_NEAR_M = 60;

/** Instance scale [sideways, up] for a tree `h` high whose crown is `ratio` of its height wide. */
export function modelScale(h: number, ratio: number): [number, number] {
  const own = (2 * 4.8) / 15;
  return [h * Math.min(1.25, Math.max(0.58, ratio / own)), h];
}

const cache = new Map<string, MeshData>();
/** The mesh of an instance group key: `wood-elm-0`, `crown-elm-0`. */
export function modelMesh(key: string, style: TreeStyle, lod: TreeLod): MeshData {
  const id = `${key}/${style}/${lod}`;
  let mesh = cache.get(id);
  if (!mesh) {
    const [part, , v] = key.split('-'), m = elmModel(Number(v));
    cache.set(id, mesh = part === 'wood' ? woodMesh(m, lod) : crownMesh(m, style, lod, Number(v) + 1));
  }
  return mesh;
}
