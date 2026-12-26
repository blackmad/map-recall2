/**
 * The shapes of planting (plantingData.ts): two bushes, low leaves, low leaves with flowers, a clump with flower spikes, a
 * tussock of grass and a hedge piece, made of the same leaf clumps and drawn from the same leaf atlas as the trees' crowns (trees/treeModels.ts, style C "Leafy").
 * Each is 1 wide and 1 high, standing on 0; an instance scales it. `bark` 1 keeps the vertex colour, 0 multiplies it by
 * the instance colour: on a bush that is the leaf colour, on a flowering plant the flowers' (its leaves are fixed). Which plant has which shape
 * and colour: species.ts.
 *
 * Three levels: near (leaf sprays), mid (closed clumps, a few sprays), wide (mid, WIDEN times as wide: beyond that one
 * plant in three is drawn and each covers for its neighbours).
 *
 * Pure: no THREE, no DOM. Tested in planting.test.ts.
 */
import { BARK_UV } from '../trees/leafAtlas.ts';
import { clumpMesh, type ClumpDetail, type Clump, type MeshData, type TreeModel } from '../trees/treeModels.ts';

/** bush0: small leaves (cotoneaster, snowberry); bush1: broad ones (laurel, mahonia). */
export const PLANT_MODELS = ['bush0', 'bush1', 'leafy', 'bloom', 'spike', 'tussock', 'hedge'] as const;
export type PlantModel = (typeof PLANT_MODELS)[number];
/** Shapes of the free models that only stand in pots (freePlants/housePlants.ts, modelPlants.ts). */
export const POT_MODELS = ['mound', 'flower'] as const;
export const PLANT_LODS = ['near', 'mid', 'wide'] as const;
export type PlantLod = (typeof PLANT_LODS)[number];
export const WIDEN = 1.55;
type V3 = [number, number, number];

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

/** The flowers: five petals round a pale heart, sitting in the mound's leaves, tipped to the sky. `whole`: petals with a blunt end, for close by; else pointed ones, half the triangles. */
function flowers(count: number, size: number, whole: boolean): MeshData {
  const p: number[] = [], n: number[] = [], c: number[] = [], uv: number[] = [], rand = rng(4242);
  for (let i = 0; i < count; i++) {
    const q = (i + 0.5) / count, a = i * 2.39996 + rand(), r = 0.44 * Math.sqrt(q), x = Math.cos(a) * r, y = Math.sin(a) * r, z = 0.58 + 0.36 * Math.sqrt(1 - q) + 0.12 * rand() - 0.06;
    const tone = 0.84 + 0.3 * rand(), s = size * (0.75 + 0.5 * rand()), lean = 0.55 + 0.5 * rand(), up: V3 = [Math.cos(a) * lean, Math.sin(a) * lean, 0.62], turn = rand() * 6;
    const at = (k: number, reach = 1): V3 => { const b = turn + (k / 5) * Math.PI * 2, dx = Math.cos(b) * s * reach, dy = Math.sin(b) * s * reach; return [x + dx, y + dy, z - (dx * up[0] + dy * up[1]) / up[2]]; };
    const heart: V3 = [x, y, z - s * 0.25], face = (a: V3, b: V3, l: number) => { p.push(...heart, ...a, ...b); for (const v of [1.5, l, l]) { n.push(...up); c.push(tone * v, tone * v, tone * v); uv.push(BARK_UV, BARK_UV); } };
    // Neighbouring petals differ a little, so that they stay apart where they touch.
    for (let e = 0; e < 5; e++) { const l = e % 2 ? 0.9 : 1.04; if (whole) { face(at(e - 0.44, 0.74), at(e, 1.06), l); face(at(e, 1.06), at(e + 0.44, 0.74), l * 0.93); } else face(at(e - 0.36), at(e + 0.36), l); }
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

/** Flower spikes over the leaves, leaning out: three thin faces each. */
function spikes(count: number, wide: number): MeshData {
  const p: number[] = [], n: number[] = [], c: number[] = [], uv: number[] = [], rand = rng(515);
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996, r = 0.4 * Math.sqrt((i + 0.5) / count), dx = Math.cos(a), dy = Math.sin(a), lean = 0.26 * r / 0.4, z0 = 0.46, z1 = 0.84 + 0.2 * rand(), turn = rand() * 6, tone = 0.8 + 0.35 * rand();
    const foot = (k: number): V3 => [dx * r + wide * Math.cos(turn + k * 2.094), dy * r + wide * Math.sin(turn + k * 2.094), z0], tip: V3 = [dx * (r + lean), dy * (r + lean), z1];
    for (let k = 0; k < 3; k++) { const m = turn + (k + 0.5) * 2.094; for (const [q, l] of [[foot(k), 0.7], [foot(k + 1), 0.7], [tip, 1.15]] as [V3, number][]) { p.push(...q); n.push(Math.cos(m), Math.sin(m), 0.5); c.push(tone * l, tone * l, tone * l); uv.push(BARK_UV, BARK_UV); } }
  }
  return mesh(p, n, c, 0, uv);
}

/** One blade of grass, as triangles: up from `at`, arching over towards `a`, seen from above. `parts` straight pieces. */
export function blade(at: V3, a: number, out: number, high: number, wide: number, droop: number, parts = 2): V3[] {
  const c = Math.cos(a), s = Math.sin(a), on = (t: number, side: number): V3 => { const r = out * t * t, w = side * wide * (1 - t * 0.55); return [at[0] + c * r - s * w, at[1] + s * r + c * w, at[2] + high * (t - droop * t * t * t)]; }, all: V3[] = [];
  for (let k = 0; k < parts; k++) {
    const t0 = 1 - (1 - k / parts) ** 1.25, t1 = 1 - (1 - (k + 1) / parts) ** 1.25;
    if (k === parts - 1) all.push(on(t0, -1), on(1, 0), on(t0, 1)); else all.push(on(t0, -1), on(t1, 1), on(t0, 1), on(t0, -1), on(t1, -1), on(t1, 1));
  }
  return all;
}
/** Grass: blades that rise from one foot and arch over to all sides. */
function tussock(count: number, wide: number): MeshData {
  const p: number[] = [], n: number[] = [], c: number[] = [], uv: number[] = [], rand = rng(88);
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996 + rand() * 0.6, k = (i + 0.5) / count, tone = 0.75 + 0.4 * rand();
    for (const q of blade([Math.cos(a) * 0.1 * k, Math.sin(a) * 0.1 * k, 0], a, 0.16 + 0.42 * k, 1.3 - 0.35 * k, wide, 0.24 + 0.3 * k)) { p.push(...q); n.push(Math.cos(a) * 0.4, Math.sin(a) * 0.4, 1); const l = tone * (0.45 + 0.75 * Math.min(1, q[2])); c.push(l, l, l * 0.92); uv.push(BARK_UV, BARK_UV); }
  }
  return mesh(p, n, c, 0, uv);
}

const LOW: ReadonlySet<PlantModel> = new Set<PlantModel>(['leafy', 'bloom', 'spike']);
/** Leaves of the flowering plants (linear RGB): a mid green. */
const FLOWER_LEAF: V3 = [0.17, 0.32, 0.1];
const cache = new Map<string, MeshData>();
export function plantMesh(model: PlantModel, lod: PlantLod): MeshData {
  const id = `${model}/${lod}`;
  let m = cache.get(id);
  if (m) return m;
  const low = LOW.has(model);
  if (model === 'tussock') m = tussock({ near: 44, mid: 16, wide: 9 }[lod], { near: 0.03, mid: 0.07, wide: 0.12 }[lod]);
  else if (model === 'hedge') m = lod === 'near' ? hedge(6, 0.17) : hedge(0, 0);
  else {
    // The low plants stand closest together: far off, one clump each does.
    const ring = low ? { near: 2, mid: 0, wide: 0 }[lod] : { near: 4, mid: 4, wide: 2 }[lod], shape = bush(low ? 2 : model === 'bush1' ? 1 : 0, ring);
    m = groundShade(clumpMesh(shape, lod === 'near' ? 'near' : 'far', DETAIL[low ? 'low' : 'bush'][lod]));
    if (model === 'bloom' || model === 'spike') {
      m.bark.fill(1);
      for (let i = 0; i < m.colours.length; i++) m.colours[i] *= FLOWER_LEAF[i % 3];
      if (model === 'spike') for (let i = 2; i < m.positions.length; i += 3) m.positions[i] *= 0.62;
      m = join([m, model === 'spike' ? spikes({ near: 22, mid: 9, wide: 5 }[lod], { near: 0.022, mid: 0.045, wide: 0.07 }[lod]) : flowers({ near: 10, mid: 4, wide: 3 }[lod], { near: 0.026, mid: 0.045, wide: 0.065 }[lod], lod === 'near')]);
    }
  }
  if (lod === 'wide') m = { ...m, positions: m.positions.map((v, i) => (i % 3 === 2 || (model === 'hedge' && i % 3 === 1) ? v : v * (model === 'hedge' ? 3 : WIDEN))) };
  cache.set(id, m);
  return m;
}

/** A plant's own brightness, about 1; a hedge is one surface and varies less. */
export const plantTone = (hedge: boolean, u: number): number => (hedge ? 0.96 + 0.08 * u : 0.88 + 0.24 * ((u * 7.3) % 1));
