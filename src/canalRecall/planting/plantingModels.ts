/**
 * The shapes of planting (plantingData.ts): two bushes, a low mound, a flowering mound and a hedge piece, made of the
 * same leaf clumps and drawn from the same leaf atlas as the trees' crowns (trees/treeModels.ts, style C "Leafy").
 * Each is 1 wide and 1 high, standing on 0; an instance scales it. `bark` 1 keeps the vertex colour, 0 multiplies it by
 * the instance colour: on a bush that is the leaf colour, on a flowering mound the flowers' (its leaves are fixed).
 *
 * Three levels: near (leaf sprays), mid (closed clumps, a few sprays), wide (mid, WIDEN times as wide: beyond that one
 * plant in three is drawn and each covers for its neighbours).
 *
 * Pure: no THREE, no DOM. Tested in planting.test.ts.
 */
import { BARK_UV } from '../trees/leafAtlas.ts';
import { clumpMesh, type ClumpDetail, type Clump, type MeshData, type TreeModel } from '../trees/treeModels.ts';
import type { PlantKind } from './plantingData.ts';

export const PLANT_MODELS = ['bush0', 'bush1', 'mound', 'flower', 'hedge'] as const;
export type PlantModel = (typeof PLANT_MODELS)[number];
export const PLANT_LODS = ['near', 'mid', 'wide'] as const;
export type PlantLod = (typeof PLANT_LODS)[number];
export const WIDEN = 1.55;
type V3 = [number, number, number];

/** The model a plant of `kind` is drawn with; `u` its own 0..1. */
export function modelFor(kind: PlantKind, u: number): PlantModel {
  switch (kind) {
    case 'hedge': return 'hedge';
    case 'cover': return 'mound';
    case 'perennial': return u < 0.55 ? 'mound' : 'flower'; // mostly green, as in the street photos
    case 'rose': case 'annual': return 'flower';
    default: return u < 0.5 ? 'bush0' : 'bush1';
  }
}

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Clumps of a bush in a model 8 wide and 8 high: a ring at the foot, a smaller one above, a crown. */
function bush(variant: number, ring: number): TreeModel {
  const rand = rng(977 * (variant + 3)), clumps: Clump[] = [], j = (v: number) => (rand() - 0.5) * 2 * v, turn = rand() * 6.28;
  for (let i = 0; i < ring; i++) {
    const a = turn + ((i + j(0.14)) / ring) * Math.PI * 2, r = (ring < 3 ? 2.7 : 2.05) + j(0.25);
    clumps.push({ c: [Math.cos(a) * (4 - r), Math.sin(a) * (4 - r), 1.9 + j(0.3)], r: [r, r, 2.3 + j(0.25)], yaw: rand() * 3 });
  }
  const a = turn + 0.7;
  if (!ring) clumps.push({ c: [0, 0, 2.6], r: [4, 4, 5], yaw: 0 });
  else clumps.push({ c: [Math.cos(a) * 0.95, Math.sin(a) * 0.95, 5.2], r: [ring < 3 ? 2.8 : 2.2, 2.2, 2.5], yaw: 0 });
  if (variant === 1) clumps.push({ c: [-Math.cos(a) * 1.35, -Math.sin(a) * 1.35, 4.6], r: [1.8, 1.8, 2], yaw: 1 });
  const top = Math.max(...clumps.map(k => k.c[2] + k.r[2]));
  return { height: 8, radius: 4, clumps: clumps.map(k => ({ ...k, c: [k.c[0], k.c[1], (k.c[2] * 8) / top], r: [k.r[0], k.r[1], (k.r[2] * 8) / top] })), limbs: [], bark: [1, 1, 1], variant };
}

const DETAIL: Record<'bush' | 'low', Record<PlantLod, ClumpDetail>> = {
  bush: { near: { ball: 0, sprays: 14, spray: 1.02 }, mid: { ball: 0, sprays: 2, spray: 1.7 }, wide: { ball: 0, sprays: 0, spray: 0 } },
  low: { near: { ball: 0, sprays: 14, spray: 1.1 }, mid: { ball: 0, sprays: 4, spray: 1.9 }, wide: { ball: 0, sprays: 0, spray: 0 } },
};

/** Shade to the ground: a bush stands in its own dark foot. */
function groundShade(m: MeshData): MeshData {
  for (let i = 0; i < m.positions.length; i += 3) {
    const z = Math.max(0, m.positions[i + 2]), k = 0.62 + 0.38 * Math.min(1, z / 0.55);
    m.positions[i + 2] = Math.max(-0.05, m.positions[i + 2]);
    m.colours[i] *= k; m.colours[i + 1] *= k; m.colours[i + 2] *= k;
  }
  return m;
}
function join(parts: MeshData[]): MeshData {
  const cat = (f: (m: MeshData) => Float32Array) => { const all = parts.map(f), out = new Float32Array(all.reduce((n, a) => n + a.length, 0)); let o = 0; for (const a of all) { out.set(a, o); o += a.length; } return out; };
  const positions = cat(m => m.positions);
  return { positions, normals: cat(m => m.normals), colours: cat(m => m.colours), bark: cat(m => m.bark), uvs: cat(m => m.uvs!), triangles: positions.length / 9 };
}
const mesh = (p: number[], n: number[], c: number[], b: number, uv: number[]): MeshData => ({ positions: Float32Array.from(p), normals: Float32Array.from(n), colours: Float32Array.from(c), bark: new Float32Array(p.length / 3).fill(b), uvs: Float32Array.from(uv), triangles: p.length / 9 });

/** The flowers: little five-cornered faces with a pale heart, standing just off the mound, tipped to the sky. */
function flowers(count: number, size: number): MeshData {
  const p: number[] = [], n: number[] = [], c: number[] = [], uv: number[] = [], rand = rng(4242);
  for (let i = 0; i < count; i++) {
    const q = (i + 0.5) / count, a = i * 2.39996 + rand(), r = 0.44 * Math.sqrt(q), x = Math.cos(a) * r, y = Math.sin(a) * r, z = 0.62 + 0.36 * Math.sqrt(1 - q) + 0.12 * rand() - 0.06;
    const tone = 0.84 + 0.3 * rand(), s = size * (0.75 + 0.5 * rand()), lean = 0.55 + 0.5 * rand(), up: V3 = [Math.cos(a) * lean, Math.sin(a) * lean, 0.62], turn = rand() * 6;
    const at = (k: number): V3 => { const b = turn + (k / 5) * Math.PI * 2, dx = Math.cos(b) * s, dy = Math.sin(b) * s; return [x + dx, y + dy, z - (dx * up[0] + dy * up[1]) / up[2]]; };
    for (let e = 0; e < 5; e++) { p.push(x, y, z - s * 0.25, ...at(e), ...at(e + 1)); for (const l of [1.45, 1, 1]) { n.push(...up); c.push(tone * l, tone * l, tone * l); uv.push(BARK_UV, BARK_UV); } }
  }
  return mesh(p, n, c, 0, uv);
}

/**
 * A clipped hedge piece, along x: closed leaf cover on a box a touch wider at the foot, with sprays lying close to its
 * faces so the edges are leaves. 1 long pieces overlap (plantArea sets them 0.75 m apart).
 */
function hedge(sprays: number, spray: number): MeshData {
  const p: number[] = [], n: number[] = [], c: number[] = [], uv: number[] = [], rand = rng(77);
  const shade = (z: number, top: boolean): V3 => { const l = top ? 1.16 : 0.62 + 0.42 * z; return [l * (top ? 1.04 : 0.92), l, l * (top ? 0.86 : 0.95)]; };
  const quad = (a: V3, b: V3, d: V3, e: V3, nn: V3, top: boolean, uvs: number[], lift = 1) => {
    for (const [q, k] of [[a, 0], [b, 1], [d, 2], [a, 0], [d, 2], [e, 3]] as [V3, number][]) { p.push(...q); n.push(...nn); c.push(...shade(q[2], top).map(v => v * lift)); uv.push(uvs[2 * k], uvs[2 * k + 1]); }
  };
  const L = 0.5, W = 0.5, w = 0.45, cover = [0.54, 0.54, 0.96, 0.54, 0.96, 0.96, 0.54, 0.96];
  quad([-L, -W, 0], [L, -W, 0], [L, -w, 0.96], [-L, -w, 0.96], [0, -1, 0.05], false, cover);
  quad([L, W, 0], [-L, W, 0], [-L, w, 0.96], [L, w, 0.96], [0, 1, 0.05], false, cover);
  quad([-L, -w, 0.96], [L, -w, 0.96], [L, w, 0.96], [-L, w, 0.96], [0, 0, 1], true, cover);
  quad([-L, W, 0], [-L, -W, 0], [-L, -w, 0.96], [-L, w, 0.96], [-1, 0, 0.05], false, cover);
  quad([L, -W, 0], [L, W, 0], [L, w, 0.96], [L, -w, 0.96], [1, 0, 0.05], false, cover);
  const card = (at: V3, u: V3, v: V3, nn: V3, top: boolean) => {
    const s = spray * (0.85 + 0.3 * rand()), a = rand() * 6.28, tip = 0.25 + 0.4 * rand(), k = Math.floor(rand() * 3), e = 5 / 256, x0 = (k % 2) * 0.5 + e, y0 = (k >> 1) * 0.5 + e, x1 = x0 + 0.5 - 2 * e, y1 = y0 + 0.5 - 2 * e;
    const cu = Math.cos(a), su = Math.sin(a), corner = (i: number, j: number): V3 => [0, 1, 2].map(q => at[q] + s * (i * (u[q] * cu + v[q] * su + nn[q] * tip) + j * (v[q] * cu - u[q] * su)) + nn[q] * 0.05) as V3;
    quad(corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1), nn, top, [x0, y0, x1, y0, x1, y1, x0, y1], 1.12 + 0.24 * rand());
  };
  for (let i = 0; i < sprays; i++) {
    const x = ((i + 0.5) / sprays - 0.5) * 0.96, z = 0.2 + 0.66 * ((i * 0.618) % 1);
    card([x, -0.48, z], [1, 0, 0], [0, 0, 1], [0, -1, 0], false); card([-x, 0.48, z], [-1, 0, 0], [0, 0, 1], [0, 1, 0], false);
    card([x, 0.62 * (((i * 0.618) % 1) - 0.5), 0.95], [1, 0, 0], [0, 1, 0], [0, 0, 1], true);
  }
  return mesh(p, n, c, 0, uv);
}

/** Bare earth under a plant, no wider than its leaves so that it keeps off the kerb: a bed often lies on ground the map draws as paving. */
export const EARTH_Z = 0.05;
function earth(): MeshData {
  const p: number[] = [], n: number[] = [], c: number[] = [], uv: number[] = [], at = (k: number): V3 => [0.47 * Math.cos((k * Math.PI) / 5), 0.47 * Math.sin((k * Math.PI) / 5), EARTH_Z];
  for (let k = 0; k < 10; k++) { p.push(0, 0, EARTH_Z, ...at(k), ...at(k + 1)); for (let i = 0; i < 3; i++) { n.push(0, 0, 1); c.push(0.085, 0.062, 0.04); uv.push(BARK_UV, BARK_UV); } }
  return mesh(p, n, c, 1, uv);
}

/** Leaves of the flowering mound (linear RGB): a fresh mid green. */
const FLOWER_LEAF: V3 = [0.13, 0.3, 0.06];
const cache = new Map<string, MeshData>();
export function plantMesh(model: PlantModel, lod: PlantLod): MeshData {
  const id = `${model}/${lod}`;
  let m = cache.get(id);
  if (m) return m;
  const low = model === 'mound' || model === 'flower';
  if (model === 'hedge') m = lod === 'near' ? hedge(6, 0.17) : hedge(0, 0);
  else {
    // The low plants stand closest together: far off, one clump each does.
    const ring = low ? { near: 2, mid: 0, wide: 0 }[lod] : { near: 4, mid: 4, wide: 2 }[lod], shape = bush(low ? 2 : model === 'bush1' ? 1 : 0, ring);
    m = groundShade(clumpMesh(shape, lod === 'near' ? 'near' : 'far', DETAIL[low ? 'low' : 'bush'][lod]));
    if (model === 'flower') {
      m.bark.fill(1);
      for (let i = 0; i < m.colours.length; i++) m.colours[i] *= FLOWER_LEAF[i % 3];
      m = join([m, flowers({ near: 20, mid: 6, wide: 4 }[lod], { near: 0.042, mid: 0.08, wide: 0.12 }[lod])]);
    }
  }
  if (model !== 'hedge' && lod !== 'wide') m = join([m, earth()]);
  if (lod === 'wide') m = { ...m, positions: m.positions.map((v, i) => (i % 3 === 2 || (model === 'hedge' && i % 3 === 1) ? v : v * (model === 'hedge' ? 3 : WIDEN))) };
  cache.set(id, m);
  return m;
}

/** sRGB leaf colours by kind; a bed takes one, each plant a shade of it. Fresh greens, never near black. */
const LEAVES: Partial<Record<PlantKind, readonly string[]>> = {
  wood: ['#6d9a48', '#7aa552', '#5f8f49', '#86ab57'],
  tall: ['#6f9c4b', '#7fa956', '#5d8c4c', '#92b060', '#8a5a4e'],
  shrub: ['#76a24e', '#8bb35b', '#5f934f', '#9ab765', '#6c9c5d', '#a8bb6a'],
  cover: ['#5f9150', '#6f9f55', '#558a55', '#7fa85c'],
  perennial: ['#7fae58', '#93b765', '#729f5e'],
  hedge: ['#6c9c4a', '#5c8d47', '#7ca652', '#4f8246', '#88ad58'],
};
/** Flower colours; a perennial bed mixes them, roses and annuals keep to one per bed. */
const FLOWERS = ['#f2f0e6', '#e5588f', '#8c63c4', '#f2c531', '#5b7fd6', '#ef7d3b', '#d93a4c', '#c79be0'];
/** A plant's colour, sRGB hex, with a brightness of about 1. `seed` is its bed's. */
export function plantColour(kind: PlantKind, seed: number, u: number): { hex: string; tone: number } {
  const tone = 0.88 + 0.24 * ((u * 7.3) % 1);
  if (modelFor(kind, u) === 'flower') return { hex: FLOWERS[(kind === 'perennial' ? seed + Math.floor(((u * 13.7) % 1) * 3) * 3 : seed) % FLOWERS.length], tone };
  const list = LEAVES[kind] ?? LEAVES.shrub!;
  // Woodland shrub is mixed; a planted bed is mostly one kind, with a few of another.
  const pick = kind === 'wood' ? Math.floor(((u * 9.1) % 1) * list.length) : kind === 'hedge' || (u * 5.7) % 1 < 0.75 ? seed : seed + 2;
  return { hex: list[pick % list.length], tone: kind === 'hedge' ? 0.96 + 0.08 * u : tone };
}
