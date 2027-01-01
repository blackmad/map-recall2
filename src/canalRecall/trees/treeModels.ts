/**
 * Authored tree models (lane trees-20261222, `?treeStyle=clean|leafy|lush`, default lush, David 2026-12-22; `0` the old crowns).
 *
 * The inventory trees drew every crown as three faceted balls on a pole. A model here is one instanced mesh: a crown of
 * separate leaf clumps with sky between them, and the trunk and limbs that carry them (`bark` 1: the vertex colour is the
 * bark itself, not multiplied by the species colour). One mesh, not two, so a street of five kinds stays a few draws. A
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
import { BARK_UV, leafMean } from './leafAtlas.ts';

export const TREE_STYLES = ['clean', 'leafy', 'lush'] as const;
export type TreeStyle = (typeof TREE_STYLES)[number];
/** The style drawn when nothing is asked (null: the three-lobe crowns, as before). */
export const TREE_STYLE_DEFAULT: TreeStyle | null = 'lush';

/** `?treeStyle=`, or `globalThis.__canalRecallTreeStyle`; `0`/`off` gives the old crowns. Tolerates a non-browser global. */
export function treeStyle(search?: string, g: any = globalThis): TreeStyle | null {
  let v: string | null = null;
  try { v = new URLSearchParams(search ?? g.location?.search ?? '').get('treeStyle'); } catch { /* no URLSearchParams */ }
  v ??= g.__canalRecallTreeStyle ?? null;
  if (v === null) return TREE_STYLE_DEFAULT;
  return (TREE_STYLES as readonly string[]).includes(v) ? (v as TreeStyle) : null;
}

/** `speck` is the tree far down the street: one closed crown and a few large leaf cards (speck()). */
export type TreeLod = 'near' | 'far';
export type MeshData = { positions: Float32Array; normals: Float32Array; colours: Float32Array; bark: Float32Array; uvs: Float32Array | null; triangles: number };

type V3 = [number, number, number];
/** One leaf clump: centre and radii in the reference tree's metres. */
export type Clump = { c: V3; r: V3; yaw: number; /** Left out of the far mesh. */ detail?: boolean };
/** A fan leaf: where its stalk ends, the way it points, its length; `dead`: brown, hanging down the stem. */
type Fan = { at: V3; along: V3; r: number; dead?: boolean; /** Left out of the far mesh. */ detail?: boolean };
export type TreeModel = { height: number; radius: number; clumps: Clump[]; limbs: { from: V3; to: V3; r0: number; r1: number; detail?: boolean }[]; /** A palm's round leaves. */ fans?: Fan[]; /** Bark, linear RGB. */ bark: V3; variant: number };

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
  return { height: H, radius: R, clumps, limbs, bark: hex('#665741'), variant };
}

/** sRGB hex to linear RGB. */
function hex(h: string): V3 {
  return [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }) as V3;
}

/**
 * The other kinds, each a silhouette and a way of branching; metres of a 15 m reference tree.
 * `profile` is the crown's half width (share of `r`) from its base (t 0) to its top (t 1).
 */
type KindSpec = { r: number; base: number; /** Where the limbs start. */ fork: number; /** One stem to the top, limbs off it; else the stem ends in the fork. */ leader: boolean; trunk: number; bark: string; n: number; size: number; flat: number; variants: number; profile: (t: number) => number };
const KINDS: Record<string, KindSpec> = {
  /** Plane: a broad, high round crown on a stout pale stem. */
  plane: { r: 5.3, base: 4.6, fork: 4.4, leader: false, trunk: 0.24, bark: '#8f8c74', n: 21, size: 1.7, flat: 0.84, variants: 2, profile: t => Math.sin(Math.PI * (0.16 + 0.74 * t)) },
  /** Maple, cherry, hawthorn, and any tree whose species is not known. */
  round: { r: 4.4, base: 3.9, fork: 3.8, leader: false, trunk: 0.23, bark: '#665741', n: 17, size: 1.6, flat: 0.88, variants: 2, profile: t => Math.sin(Math.PI * (0.18 + 0.7 * t)) },
  /** Lime, horse chestnut, beech: a full dome, widest low down, on one stem. */
  dome: { r: 4.1, base: 3.2, fork: 3.4, leader: true, trunk: 0.26, bark: '#6d6250', n: 21, size: 1.5, flat: 0.9, variants: 2, profile: t => Math.cos(1.25 * Math.max(0, t - 0.18)) * (0.86 + 0.14 * Math.min(1, t * 6)) },
  /** Ash, robinia, honey locust: small clumps far apart, much sky. */
  airy: { r: 4.4, base: 5.2, fork: 4.6, leader: false, trunk: 0.21, bark: '#70624c', n: 17, size: 1.2, flat: 0.74, variants: 2, profile: t => Math.sin(Math.PI * (0.2 + 0.66 * t)) },
  /** Oak, wingnut, tree of heaven: wide, on heavy low limbs. */
  spread: { r: 5.8, base: 4.4, fork: 3.5, leader: false, trunk: 0.29, bark: '#5f5544', n: 21, size: 1.65, flat: 0.72, variants: 1, profile: t => Math.sin(Math.PI * (0.3 + 0.55 * t)) },
  /** Callery pear, alder, hornbeam, sweet gum, dawn redwood. */
  cone: { r: 3.7, base: 2.9, fork: 3, leader: true, trunk: 0.21, bark: '#665741', n: 20, size: 1.25, flat: 0.88, variants: 1, profile: t => (1 - t) ** 0.62 * 0.97 + 0.03 },
  /** Lombardy poplar, 'Columella' elm, fastigiate oak. */
  column: { r: 2, base: 1.7, fork: 1.8, leader: true, trunk: 0.21, bark: '#665741', n: 17, size: 1.05, flat: 1.25, variants: 1, profile: t => Math.sin(Math.PI * (0.22 + 0.7 * t)) },
  /** Ginkgo, holly, white willow, tulip tree. */
  upright: { r: 3.2, base: 3.3, fork: 3.3, leader: true, trunk: 0.2, bark: '#6b6150', n: 18, size: 1.25, flat: 0.95, variants: 1, profile: t => Math.sin(Math.PI * (0.22 + 0.68 * t)) },
  /** Birch: the same outline, looser, on a white stem. */
  birch: { r: 3, base: 3.6, fork: 3.6, leader: true, trunk: 0.15, bark: '#d8d9c5', n: 18, size: 1, flat: 1, variants: 1, profile: t => Math.sin(Math.PI * (0.22 + 0.68 * t)) },
  /** Weeping willow: long clumps hanging round the outside. */
  weeping: { r: 5, base: 2.2, fork: 4.2, leader: false, trunk: 0.32, bark: '#6d6149', n: 19, size: 1.35, flat: 1.75, variants: 1, profile: t => Math.cos(1.2 * t) },
  /** Spruce, thuja, redwood. */
  fir: { r: 3.1, base: 1.4, fork: 1.5, leader: true, trunk: 0.22, bark: '#5d4a38', n: 24, size: 1.1, flat: 0.8, variants: 1, profile: t => 1 - 0.95 * t },
  /** Pollards and candelabra pruning: thick bare arms ending in fists of leaf. */
  pruned: { r: 3.3, base: 8.8, fork: 6, leader: false, trunk: 0.27, bark: '#6d6250', n: 9, size: 1.35, flat: 0.95, variants: 1, profile: t => Math.sin(Math.PI * (0.35 + 0.5 * t)) },
  /** Grafted globes: a tight ball on a pole. */
  globe: { r: 3.4, base: 8.4, fork: 8.2, leader: true, trunk: 0.2, bark: '#665741', n: 13, size: 1.7, flat: 1, variants: 1, profile: t => Math.sin(Math.PI * (0.15 + 0.7 * t)) },
};
/** Kinds with a shape of their own, and their crown's half width in the 15 m model. */
const OWN: Record<string, { r: number; variants: number; model: (variant: number) => TreeModel }> = {
  elm: { r: 4.8, variants: 2, model: v => elmModel(v) },
  trained: { r: 5.6, variants: 1, model: () => trainedModel() },
  palm: { r: 4.6, variants: 1, model: () => palmModel() },
};
export type TreeKind = string;
export const TREE_KINDS: readonly TreeKind[] = ['elm', ...Object.keys(KINDS), 'trained', 'palm'];

/** A trained row tree (leilinde, espalier): a clear stem and three tiers of arms in one plane (x), leaves flat along them. */
function trainedModel(): TreeModel {
  const rand = rng(4271), clumps: Clump[] = [], limbs: TreeModel['limbs'] = [], j = (v: number) => (rand() - 0.5) * 2 * v;
  [7.6, 10.5, 13.2].forEach((z, t) => {
    for (let i = 0; i < 5; i++) clumps.push({ c: [(i - 2) * 2.15 + j(0.2), j(0.12), z + j(0.2)], r: [1.5, 0.85, 1.55], yaw: 0, detail: t === 1 && i % 2 === 1 });
    for (const side of [-1, 1]) limbs.push({ from: [0, 0, z - 0.3], to: [side * 5, 0, z], r0: 0.16, r1: 0.08 });
  });
  limbs.push({ from: [0, 0, 0], to: [0, 0, 13.4], r0: 0.27, r1: 0.12 });
  return { height: 15, radius: 5.6, clumps, limbs, bark: hex('#6d6250'), variant: 0 };
}
/** A windmill palm: a shaggy stem, round fan leaves on stalks from straight up to hanging, and a skirt of dead ones under them. */
function palmModel(): TreeModel {
  const rand = rng(991), limbs: TreeModel['limbs'] = [], fans: Fan[] = [], top = 11.2, live = 34, dead = 14;
  for (let i = 0; i < live; i++) {
    // The youngest stand up in the middle, the oldest hang.
    const up = 1.35 - (2.15 * (i + 0.5)) / live, a = i * 2.39996, stalk = 2.1 + 0.5 * rand(), from: V3 = [0, 0, top + 0.4 - (4.2 * i) / live];
    const at: V3 = [Math.cos(a) * stalk * Math.cos(up), Math.sin(a) * stalk * Math.cos(up), from[2] + stalk * Math.sin(up)], dip = up - 0.45;
    fans.push({ at, along: [Math.cos(a) * Math.cos(dip), Math.sin(a) * Math.cos(dip), Math.sin(dip)], r: 2.1 + 0.4 * rand(), detail: i % 2 === 1 });
    limbs.push({ from, to: at, r0: 0.08, r1: 0.05, detail: true });
  }
  for (let i = 0; i < dead; i++) {
    const a = i * 2.39996 + 1, z = top - 3 - (3.2 * i) / dead;
    fans.push({ at: [Math.cos(a) * 0.75, Math.sin(a) * 0.75, z], along: unit([Math.cos(a) * 0.4, Math.sin(a) * 0.4, -0.92]), r: 1.9 + 0.4 * rand(), dead: true, detail: i % 2 === 1 });
  }
  limbs.push({ from: [0, 0, 0], to: [0, 0, top + 0.3], r0: 0.5, r1: 0.62 });
  return { height: 15, radius: 4.6, clumps: [], limbs, fans, bark: hex('#6a5640'), variant: 0 };
}
/** Variants of a kind: neighbours differ by variant and by yaw. The rarer kinds have one, to save draws. */
export const variantsOf = (kind: TreeKind): number => (OWN[kind] ?? KINDS[kind]).variants;

function kindModel(kind: TreeKind, variant: number): TreeModel {
  if (OWN[kind]) return OWN[kind].model(variant);
  const k = KINDS[kind], H = 15, rand = rng(7919 * (variant + 1) + 131 * TREE_KINDS.indexOf(kind)), j = (v: number) => (rand() - 0.5) * 2 * v;
  const clumps: Clump[] = [], limbs: TreeModel['limbs'] = [], turn = rand() * 6.28, hz = k.size * k.flat, lo = k.base + hz * 0.8, hi = H - hz * 0.95;
  // Clumps wind up the crown at the golden angle, just inside its outline; every third is left out of the far mesh.
  for (let i = 0; i < k.n; i++) {
    const t = (i + 0.5) / k.n, z = lo + (hi - lo) * t, a = turn + i * 2.39996 + j(0.2), size = k.size * (0.85 + 0.3 * rand()) * (0.72 + 0.28 * Math.min(1, k.profile(t) * 1.6));
    const out = Math.max(0, k.r * k.profile(t) - size * 0.85) * (1 + j(0.07)), c: Clump = { c: [Math.cos(a) * out, Math.sin(a) * out, z + j(0.25)], r: [size * (1 + j(0.1)), size * (1 + j(0.1)), size * k.flat], yaw: rand() * Math.PI, detail: i % 3 === 1 };
    clumps.push(c);
    if (out < 0.5 || i % 4 === 3) continue;
    const at = k.leader ? Math.max(k.fork, Math.min(hi - 1, z - out * 0.75)) : k.fork - 0.25 + 0.5 * (i % 2);
    limbs.push({ from: [0, 0, at], to: c.c, r0: k.trunk * (k.leader ? 0.36 : 0.52), r1: k.trunk * 0.2, detail: c.detail || i % 2 === 1 });
  }
  // The heart, in shade: closes the view straight through, except in the open and the pruned crowns.
  if (kind !== 'airy' && kind !== 'pruned') for (const t of [0.3, 0.68]) {
    const s = Math.max(k.size * 0.7, k.r * k.profile(t) * 0.5), z = k.base + (H - k.base) * t;
    clumps.push({ c: [0, 0, z], r: [s, s, Math.min(s * 1.2, (H - k.base) * 0.24)], yaw: 0 });
  }
  if (k.leader) limbs.push({ from: [0, 0, k.fork], to: [0, 0, hi - 0.8], r0: k.trunk * 0.8, r1: k.trunk * 0.22 });
  limbs.push({ from: [0, 0, 0], to: [0, 0, k.fork], r0: k.trunk, r1: k.trunk * 0.8 });
  return { height: H, radius: k.r, clumps, limbs, bark: hex(k.bark), variant };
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

/** Numbers appended to one growing block. Plain arrays of them cost a phone 0.3 GB of garbage over a first load. */
class Numbers {
  private data = new Float64Array(4096); length = 0;
  private room(n: number): void { if (this.length + n > this.data.length) { const next = new Float64Array(this.data.length * 2); next.set(this.data); this.data = next; } }
  add3(v: V3): void { this.room(3); const d = this.data; d[this.length++] = v[0]; d[this.length++] = v[1]; d[this.length++] = v[2]; }
  add(v: number): void { this.room(1); this.data[this.length++] = v; }
  floats(by = 1): Float32Array<ArrayBuffer> { const out = new Float32Array(this.length); for (let i = 0; i < out.length; i++) out[i] = this.data[i] / by; return out; }
}

/** Writes triangles in the reference tree's metres and returns them 1 high. */
class Soup {
  private p = new Numbers(); private n = new Numbers(); private c = new Numbers(); private uv = new Numbers(); private b = new Numbers();
  tri(a: V3, b: V3, c: V3, na: V3, nb: V3, nc: V3, ca: V3, cb: V3, cc: V3, bark = 0): void {
    const { p, n, c: tint, b: wood } = this;
    wood.add(bark); wood.add(bark); wood.add(bark);
    p.add3(a); p.add3(b); p.add3(c); n.add3(na); n.add3(nb); n.add3(nc); tint.add3(ca); tint.add3(cb); tint.add3(cc);
  }
  uvs(...uv: number[]): void { for (const v of uv) this.uv.add(v); }
  finish(m: TreeModel): MeshData {
    const p = this.p.floats(m.height);
    return { positions: p, normals: this.n.floats(), colours: this.c.floats(), bark: this.b.floats(), uvs: this.uv.length ? this.uv.floats() : null, triangles: p.length / 9 };
  }
}

/** Is `p` inside clump `k`, shrunk to `by` of its size? */
function inside(k: Clump, p: V3, by: number): boolean {
  const dx = p[0] - k.c[0], dy = p[1] - k.c[1], dz = p[2] - k.c[2], co = Math.cos(k.yaw), si = Math.sin(k.yaw), x = dx * co + dy * si, y = -dx * si + dy * co;
  return (x / k.r[0]) ** 2 + (y / k.r[1]) ** 2 + (dz / k.r[2]) ** 2 < by * by;
}

/** The shade at a crown point: `up` is how far up its clump it lies (-1..1), `depth` how far inside the crown (0..1). */
function shade(up: number, depth: number, height01: number): V3 {
  const t = clamp01((up + 1) / 2), l = (0.66 + 0.56 * t) * (1 - 0.34 * depth) * (0.9 + 0.16 * height01);
  // Warm on top, cool below.
  return [l * (0.86 + 0.2 * t), l, l * (1.08 - 0.24 * t)];
}

/** Coarser clumps than a tree's, for the bushes of planting/plantingModels.ts: ball detail, sprays a clump and their half size, metres. */
export type ClumpDetail = { ball: number; sprays: number; spray: number };
function crown(out: Soup, m: TreeModel, style: TreeStyle, lod: TreeLod, o?: ClumpDetail): void {
  const rand = rng((m.variant + 1) * 104729), far = lod === 'far';
  const lush = style === 'lush';
  const ball = icosphere(o ? o.ball : far ? 0 : style === 'clean' ? 2 : 1);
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
    const col = (p: V3, up: number) => shade(up, depthAt(p), clamp01((p[2] - z0) / (z1 - z0 || m.height)));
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
      const count = o ? o.sprays : far ? 7 : 26;
      for (let i = 0; i < count; i++) {
        const z = 1 - (2 * (i + 0.5)) / count, a = i * 2.39996 + w2, s = Math.sqrt(1 - z * z), u: V3 = [Math.cos(a) * s, Math.sin(a) * s, z], p = at(u);
        if (clumps.some(o => o !== k && inside(o, p, 0.8))) continue;
        const n = normal(u), t0 = unit(cross(n, Math.abs(n[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), b0 = cross(n, t0), roll = rand() * 6.28, tip = 0.35 + rand() * 0.5, size = (o ? o.spray : far ? 1.2 : 0.84) * (0.8 + 0.4 * rand());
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
}

const DEAD_LEAF = hex('#8a744e');
/** Palm leaves: pointed blades spread round the stalk's end, folded like a fan; both sides drawn. */
function palmLeaves(out: Soup, m: TreeModel, style: TreeStyle, lod: TreeLod): void {
  const far = lod === 'far', blades = far ? 5 : 11, spread = 2.5;
  for (const f of m.fans ?? []) {
    if (far && f.detail) continue;
    const side = unit(cross(f.along, Math.abs(f.along[2]) > 0.98 ? [1, 0, 0] : [0, 0, 1])), face = cross(side, f.along), r = f.r * (far ? 1.15 : 1);
    const at = (a: number, d: number, lift: number): V3 => [0, 1, 2].map(q => f.at[q] + (f.along[q] * Math.cos(a) + side[q] * Math.sin(a)) * d + face[q] * lift) as V3;
    for (let i = 0; i < blades; i++) {
      const a = ((i + 0.5) / blades - 0.5) * 2 * spread, half = (spread / blades) * 0.98, long = r * (0.72 + 0.28 * Math.cos(a * 0.7));
      // Hub, two shoulders, a tip that droops.
      const hub = f.at, l = at(a - half, long * 0.55, 0.12), c = at(a + half, long * 0.55, -0.12), t = at(a, long, -0.22), n = unit([face[0], face[1], face[2] + 0.5]), back: V3 = [-face[0], -face[1], -face[2]];
      const shadeOf = (v: V3, tip: number): V3 => {
        if (f.dead) return DEAD_LEAF.map(q => q * (0.75 + 0.35 * tip)) as V3;
        const g = shade(clamp01((v[2] - m.height * 0.55) / (m.height * 0.4)) * 2 - 1, 0.5 * (1 - tip), 0.6), k = i % 2 ? 0.92 : 1.06;
        return [g[0] * k, g[1] * k, g[2] * k];
      };
      const h = shadeOf(hub, 0), s = shadeOf(l, 0.6), e = shadeOf(t, 1), bark = f.dead ? 1 : 0, dim = (v: V3): V3 => [v[0] * 0.78, v[1] * 0.78, v[2] * 0.78];
      out.tri(hub, c, l, n, n, n, h, s, s, bark); out.tri(l, c, t, n, n, n, s, s, e, bark);
      out.tri(hub, l, c, back, back, back, dim(h), dim(s), dim(s), bark); out.tri(l, t, c, back, back, back, dim(s), dim(e), dim(s), bark);
      if (style === 'lush') out.uvs(...new Array(24).fill(BARK_UV));
    }
  }
}

/** A leafy mesh of clumps alone, 1 high (a bush: no wood). */
export function clumpMesh(m: TreeModel, lod: TreeLod, detail: ClumpDetail): MeshData {
  const out = new Soup();
  crown(out, m, 'lush', lod, detail);
  return out.finish(m);
}

/** Trunk and limbs: tapered prisms, open at both ends (the ends are in the ground, in the trunk or in a clump). */
function wood(out: Soup, m: TreeModel, style: TreeStyle, lod: TreeLod): void {
  for (const { from, to, r0, r1, detail } of m.limbs) {
    if (detail && lod === 'far') continue;
    const trunk = from[2] === 0, sides = lod === 'far' ? (trunk ? 4 : 3) : trunk ? 8 : 5;
    const d = unit(sub(to, from)), x = unit(cross(d, Math.abs(d[2]) > 0.98 ? [1, 0, 0] : [0, 0, 1])), y = cross(d, x);
    // The trunk stands on a short root flare.
    const rings: { p: V3; r: number }[] = trunk && lod === 'near' ? [{ p: from, r: r0 * 1.35 }, { p: [0, 0, 0.55], r: r0 }, { p: to, r: r1 }] : [{ p: from, r: r0 }, { p: to, r: r1 }];
    const g = (z: number): V3 => { const l = z < 0.5 ? 0.8 : 1 - 0.38 * clamp01((z - m.height * 0.3) / (m.height * 0.45)); return [l * m.bark[0], l * m.bark[1], l * m.bark[2]]; };
    for (let k = 1; k < rings.length; k++) for (let i = 0; i < sides; i++) {
      const at = (q: number, ring: { p: V3; r: number }) => { const a = (q / sides) * Math.PI * 2, n = [0, 1, 2].map(e => x[e] * Math.cos(a) + y[e] * Math.sin(a)) as V3; return { n, p: [0, 1, 2].map(e => ring.p[e] + n[e] * ring.r) as V3 }; };
      const a = at(i, rings[k - 1]), b = at(i + 1, rings[k - 1]), c = at(i + 1, rings[k]), e = at(i, rings[k]);
      out.tri(a.p, b.p, c.p, a.n, b.n, c.n, g(a.p[2]), g(b.p[2]), g(c.p[2]), 1); out.tri(a.p, c.p, e.p, a.n, c.n, e.n, g(a.p[2]), g(c.p[2]), g(e.p[2]), 1);
      if (style === 'lush') out.uvs(...new Array(12).fill(BARK_UV));
    }
  }
}

/** Which model draws `species` (tree-typology.js normalizedTreeName), or null: the old crown (none today). */
export function modelOf(species: string, archetype: string): TreeKind | null {
  switch (archetype) {
    case 'fan-palm': return 'palm';
    case 'trained-flat': return 'trained';
    case 'pollarded': case 'candelabra-pruned': return 'pruned';
    case 'globose': return 'globe';
    case 'columnar': return 'column';
    case 'weeping': return 'weeping';
    case 'conical-evergreen': return 'fir';
    case 'conical-deciduous': return 'cone';
  }
  const genus = species.split(' ')[0];
  if (genus === 'ulmus') return 'elm';
  if (genus === 'platanus') return 'plane';
  if (genus === 'betula') return 'birch';
  if (genus === 'tilia' || genus === 'aesculus' || genus === 'fagus') return 'dome';
  switch (archetype) {
    case 'pyramidal': return 'cone';
    case 'domed': return 'dome';
    case 'airy-oval': return 'airy';
    case 'irregular-spreading': return 'spread';
    case 'upright-oval': return 'upright';
    default: return 'round';
  }
}

/** Instance scale [sideways, up] for a `kind` tree `h` high whose crown is `ratio` of its height wide (null: as modelled). `measured`: the ratio is this very tree's, not its species', so it may go further. */
export function modelScale(kind: TreeKind, h: number, ratio: number | null, measured = false): [number, number] {
  const own = (2 * (OWN[kind] ?? KINDS[kind]).r) / 15;
  return [h * (ratio === null ? 1 : Math.min(measured ? 1.7 : 1.3, Math.max(measured ? 0.45 : 0.58, ratio / own))), h];
}

const SPECK_SIDES = 6, SPECK_RINGS = 4, SPECK_CARDS = 15;
/** Mean colour of a mesh's leaves or bark as drawn, by area: its vertex colours times the leaf picture's. */
function meanColour(mesh: MeshData, bark: boolean): V3 {
  const { positions: p, colours: c, uvs } = mesh, sum: V3 = [0, 0, 0]; let area = 0;
  for (let i = 0; i < p.length; i += 9) {
    if ((mesh.bark[i / 3] > 0.5) !== bark) continue;
    const at = (k: number): V3 => [p[i + 3 * k], p[i + 3 * k + 1], p[i + 3 * k + 2]], n = cross(sub(at(1), at(0)), sub(at(2), at(0)));
    const leaf = uvs && !bark ? leafMean((uvs[2 * i / 3] + uvs[2 * i / 3 + 2] + uvs[2 * i / 3 + 4]) / 3, (uvs[2 * i / 3 + 1] + uvs[2 * i / 3 + 3] + uvs[2 * i / 3 + 5]) / 3) : { rgb: [1, 1, 1] as V3, cover: 1 }, a = Math.hypot(...n) * leaf.cover;
    area += a; for (let q = 0; q < 3; q++) sum[q] += a * leaf.rgb[q] * (c[i + q] + c[i + 3 + q] + c[i + 6 + q]) / 3;
  }
  return area ? sum.map(v => v / area) as V3 : [1, 1, 1];
}
/** The crown's outline as one closed shape round its axis with a few large leaf cards on it, on a bare trunk, in the far mesh's mean colours. */
function speck(out: Soup, m: TreeModel, style: TreeStyle, far: MeshData): void {
  // A palm has leaves on stalks and no clumps: each living leaf stands for one.
  const clumps: Clump[] = m.clumps.length ? m.clumps : (m.fans ?? []).filter(q => !q.dead).map(q => ({ c: [0, 1, 2].map(e => q.at[e] + q.along[e] * q.r * 0.4) as V3, r: [q.r * 0.35, q.r * 0.35, q.r * 0.35], yaw: 0 }));
  const lo = Math.min(...clumps.map(k => k.c[2] - k.r[2])) - 0.3, hi = Math.max(...clumps.map(k => k.c[2] + k.r[2])) + 0.3, cx = clumps.reduce((s, k) => s + k.c[0], 0) / clumps.length, cy = clumps.reduce((s, k) => s + k.c[1], 0) / clumps.length;
  // How far the clumps reach from the axis round height z towards angle a, over the ring's own band and sector, with the leaf cards that stand off them.
  const reach = (z: number, a: number, dz: number): number => {
    let best = 0.1;
    const p: V3 = [0, 0, 0], hit = (k: Clump) => inside(k, p, 1);
    for (const e of [-0.4, 0, 0.4]) for (const f of [-0.35, 0, 0.35]) for (let r = m.radius * 1.3; r > best; r -= 0.1) {
      p[0] = cx + Math.cos(a + f) * r; p[1] = cy + Math.sin(a + f) * r; p[2] = z + e * dz;
      if (clumps.some(hit)) { best = r; break; }
    }
    return best + 0.3;
  };
  const lush = style === 'lush', body = lush ? 0.88 : 1, rand = rng((m.variant + 1) * 7919), mid: V3 = [cx, cy, (lo + hi) / 2], h = (hi - lo) / 2;
  const at = (z: number, a: number, r: number): V3 => [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z], dz = (hi - lo) / SPECK_RINGS;
  const rings = Array.from({ length: SPECK_RINGS + 1 }, (_, i) => Array.from({ length: SPECK_SIDES }, (_, q) => {
    const u = -Math.cos((Math.PI * i) / SPECK_RINGS), a = ((q + (i % 2) / 2) / SPECK_SIDES) * Math.PI * 2, z = mid[2] + h * u;
    return at(mid[2] + h * u * body, a, i === 0 || i === SPECK_RINGS ? 0 : reach(z, a, dz) * body);
  }));
  const normal = (p: V3): V3 => unit([(p[0] - cx) / m.radius, (p[1] - cy) / m.radius, (p[2] - mid[2]) / h]);
  type Tri = { p: [V3, V3, V3]; n: [V3, V3, V3]; tone: number; uv: number[] };
  const tris: Tri[] = [];
  // Nothing stands out past the far mesh, or the tree would grow where the one takes over from the other.
  const box = [0, 1, 2].map(q => { let lo = Infinity, hi = -Infinity; for (let k = q; k < far.positions.length; k += 3) { lo = Math.min(lo, far.positions[k]); hi = Math.max(hi, far.positions[k]); } return [lo * m.height, hi * m.height]; });
  const within = (p: V3): V3 => p.map((v, q) => Math.min(box[q][1], Math.max(box[q][0], v))) as V3;
  const add = (p: [V3, V3, V3], tone: number, uv: number[], n = p.map(normal) as [V3, V3, V3]) => { if (Math.hypot(...cross(sub(p[1], p[0]), sub(p[2], p[0]))) > 1e-6) tris.push({ p, n, tone, uv }); };
  const cover = [0.54, 0.54, 0.95, 0.56, 0.74, 0.94];
  for (let i = 0; i < SPECK_RINGS; i++) for (let q = 0; q < SPECK_SIDES; q++) {
    const w = (q + 1) % SPECK_SIDES, a = rings[i][q], b = rings[i][w], c = rings[i + 1][w], d = rings[i + 1][q];
    add([a, b, c], 0.9, cover); add([a, c, d], 0.9, cover);
  }
  // Each card faces outwards, tipped its own way; its back is behind the crown, so one side is enough.
  if (lush) for (let i = 0; i < SPECK_CARDS; i++) {
    const u = 0.92 - (1.7 * i) / (SPECK_CARDS - 1), a = i * 2.39996, z = mid[2] + h * u * 0.86, r = reach(mid[2] + h * u, a, dz), c = at(z, a, r * 0.84), n = normal(c);
    const t0 = unit(cross(n, Math.abs(n[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), b0 = cross(n, t0), roll = rand() * 6.28, tip = 0.2 + 0.35 * rand(), size = Math.min(m.radius, h) * (0.5 + 0.14 * rand());
    const t1 = [0, 1, 2].map(q => t0[q] * Math.cos(roll) + b0[q] * Math.sin(roll)) as V3, b1 = cross(n, t1), t2 = [0, 1, 2].map(q => t1[q] * Math.cos(tip) + n[q] * Math.sin(tip)) as V3;
    const corner = (x: number, y: number) => [0, 1, 2].map(q => c[q] + n[q] * 0.1 + (t2[q] * x + b1[q] * y) * size) as V3, [A, B, D, E] = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)].map(within);
    const cell = i % 3, e = 5 / 256, x0 = (cell % 2) * 0.5 + e, y0 = (cell >> 1) * 0.5 + e, x1 = x0 + 0.5 - 2 * e, y1 = y0 + 0.5 - 2 * e, tone = 0.95 + 0.25 * rand();
    add([A, B, D], tone, [x0, y0, x1, y0, x1, y1], [n, n, n]); add([A, D, E], tone, [x0, y0, x1, y1, x0, y1], [n, n, n]);
  }
  // Light above, dark below, scaled so the whole crown averages the far one's colour.
  const raw = (p: V3, tone: number) => shade(Math.max(-1, Math.min(1, (p[2] - mid[2]) / h)), 0.1, clamp01((p[2] - lo) / (hi - lo))).map(v => v * tone) as V3;
  const leaf = (t: Tri) => (lush ? leafMean((t.uv[0] + t.uv[2] + t.uv[4]) / 3, (t.uv[1] + t.uv[3] + t.uv[5]) / 3) : { rgb: [1, 1, 1] as V3, cover: 1 });
  const want = meanColour(far, false), mean: V3 = [0, 0, 0]; let area = 0;
  for (const t of tris) { const l = leaf(t), a = Math.hypot(...cross(sub(t.p[1], t.p[0]), sub(t.p[2], t.p[0]))) * l.cover; area += a; for (const p of t.p) raw(p, t.tone).forEach((v, q) => { mean[q] += (a * v * l.rgb[q]) / 3; }); }
  for (const t of tris) { const [a, b, c] = t.p.map(p => raw(p, t.tone).map((v, q) => (v * want[q] * area) / mean[q]) as V3); out.tri(...t.p, ...t.n, a, b, c); if (lush) out.uvs(...t.uv); }
  const bark = meanColour(far, true), trunk = m.limbs.find(l => l.from[2] === 0);
  if (!trunk) return;
  const top = lo + (hi - lo) * 0.25, dir = (q: number): V3 => [Math.cos((q / 3) * Math.PI * 2), Math.sin((q / 3) * Math.PI * 2), 0], on = (q: number, z: number, r: number): V3 => [dir(q)[0] * r, dir(q)[1] * r, z];
  for (let q = 0; q < 3; q++) {
    const a = on(q, 0, trunk.r0), b = on(q + 1, 0, trunk.r0), c = on(q + 1, top, trunk.r1), d = on(q, top, trunk.r1);
    out.tri(a, b, c, dir(q), dir(q + 1), dir(q + 1), bark, bark, bark, 1); out.tri(a, c, d, dir(q), dir(q + 1), dir(q), bark, bark, bark, 1);
    if (lush) out.uvs(...new Array(12).fill(BARK_UV));
  }
}

const cache = new Map<string, MeshData>();
/** The mesh of an instance group key: `tree-elm-0`. `shadow` is the far clumps, closed: leaf cards only make noise there. */
export function modelMesh(key: string, style: TreeStyle, lod: TreeLod | 'speck' | 'shadow'): MeshData {
  const id = `${key}/${style}/${lod}`;
  let mesh = cache.get(id);
  if (!mesh) {
    const [, kind, v] = key.split('-'), m = kindModel(kind, Number(v)), out = new Soup(), s = lod === 'shadow' ? 'clean' : style, l = lod === 'near' ? 'near' : 'far';
    if (lod === 'speck') speck(out, m, style, modelMesh(key, style, 'far'));
    else { crown(out, m, s, l); palmLeaves(out, m, s, l); wood(out, m, s, l); }
    cache.set(id, mesh = out.finish(m));
  }
  return mesh;
}

/**
 * Every kind's farthest model and its shadow, made ahead of the first tree that needs them: small (0.25 MB together with
 * the shadows' 0.8), but 5 to 30 ms each, and a ride met them one by one inside its frames. `turn` hands the page back
 * between two of them.
 */
export async function farModelsAhead(style: TreeStyle, turn: () => Promise<void>): Promise<void> {
  for (const kind of TREE_KINDS) for (let v = 0; v < variantsOf(kind); v++) for (const lod of ['far', 'speck', 'shadow'] as const) {
    if (cache.has(`tree-${kind}-${v}/${style}/${lod}`)) continue;
    await turn();
    modelMesh(`tree-${kind}-${v}`, style, lod);
  }
}
