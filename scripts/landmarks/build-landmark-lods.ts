// Writes `<id>.lod1.glb` beside each curated landmark GLB: ~15% of the
// triangles by meshoptimizer simplification, same materials, meshopt-compressed.
// Resumable: a model is rebuilt only when its source GLB's fingerprint (or the
// build version) differs from the one recorded in the manifest's `lod1` field.
//
// And `<id>.lod2.glb` (lane R4-B #244): every primitive merged into one, the
// material colour baked into COLOR_0, ~2 % of the triangles under a 0.5 m error
// bound (landmarkLod.ts LOD2_*), for the landmarks seen from the air. Models whose
// materials take the recipe look at runtime (explicit material slots) get none:
// their colour is not the GLB's.
//
// And, with `--chunks` (lane R4-C #245), `<chunk>.lod2.glb` beside every street chunk GLB
// (models/ordinary-buildings/chunks/): the same simplifier and cap, one primitive per source material, each
// primitive's triangles grouped by pand with `extras.pandRanges` (hover/pick and the ground lift), its record in
// the chunk's chunks.json row (`lod2`). Chunks keep their explicit material slots (the city look dresses them).
//
//   npm run build:landmark-lods [-- --force] [-- --only=id,id] [-- --lod1-only | --lod2-only]
//   npm run build:landmark-lods -- --ordinary [--force] [--only=ordinary-<pand>,...]   ordinary installs' lod1/lod2 (lane R4-H #252)
//   npm run build:landmark-lods -- --chunks [--force] [--only=chunk-id,...] [--lod2-out=<dir>] [--lod2-error-m=0.1] [--lod2-ratio=1] [--lod2-cap=1500] [--chunk-uv]
//   ... --lod2-out=<dir> [--lod2-ratio=0.02] [--lod2-error-m=1] [--lod2-cap=3000]   stage a lod2 sweep: writes only there, no records
//
// Also writes src/canalRecall/landmarks/modelLods.json (id -> lod1 record, plus
// `lod2`), the small table the browser bundle uses to know which levels exist.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import { Document, NodeIO, type Material } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { liftOverlaps } from '../../src/canalRecall/landmarks/liftOverlaps';
import { createTransform, meshopt, normals, prune, simplify, simplifyPrimitive, textureCompress, unweld, weld } from '@gltf-transform/functions';
import { lod1SimplifySource, lod1SourceHash } from './lod1-sources';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

import catalogue from '../../public/canal-drive/ordinary-buildings-data/catalogue.json';
import { SHADOWED_BY_LANDMARK } from '../../src/canalRecall/landmarks/ordinaryModels';
import { closeRetailVoids } from '../../src/canalRecall/blockFace/retailSlotLod';
import {
  ORDINARY_LOD1_BUILD_VERSION, ORDINARY_LOD1_MAX_TEXTURE_SIZE, ORDINARY_LOD1_MIN_ATLAS_PX, ORDINARY_LOD2_BUILD_VERSION, ORDINARY_LOD2_MAX_COLOURS,
  CHUNK_LOD2_BUILD_VERSION, CHUNK_LOD2_MAX_ERROR_M, CHUNK_LOD2_TRIANGLE_RATIO, chunkLod2IsCurrent, LOD1_BUILD_VERSION, FAR_LOD1_BUILD_VERSION, LOD1_MAX_TEXTURE_SIZE, LOD1_MIN_SOURCE_TRIANGLES, LOD2_BUILD_VERSION, LOD2_CAP_ERROR_M, LOD2_GUARD_M, LOD2_GUARD_SHARE, LOD2_MAX_ERROR_M, LOD2_MAX_ERROR_M_BY_ID, LOD2_MAX_TRIANGLES, LOD2_MAX_TRIANGLES_BY_ID, LOD2_MIN_ALPHA, LOD2_TOWER_ERROR_M,
  farLod1Error, farLod1KeepsWhole, wantsFarLod1, LOD1_TRIANGLE_RATIO,
  lod1IsCurrent, lod1SimplifyOptions, lod1Url, lod2IsCurrent, lod2SimplifyOptions, lod2Url, LOD2_GUARD_SKIP_IDS, lod2CapFor,
  type LandmarkLodEntry, type LandmarkLodRecord,
} from '../../src/canalRecall/landmarks/landmarkLod';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const MODELS = path.join(ROOT, 'public', 'canal-drive', 'models');
const MANIFEST = path.join(MODELS, 'signature-landmarks.json');
const TABLE = path.join(ROOT, 'src', 'canalRecall', 'landmarks', 'modelLods.json');
const CHUNK_MANIFEST = path.join(ROOT, 'public', 'canal-drive', 'ordinary-buildings-data', 'chunks.json');

function triangles(document: Document): number {
  let total = 0;
  for (const mesh of document.getRoot().listMeshes()) for (const primitive of mesh.listPrimitives()) {
    const indices = primitive.getIndices();
    total += (indices ? indices.getCount() : primitive.getAttribute('POSITION')?.getCount() ?? 0) / 3;
  }
  return Math.round(total);
}

const sha = (file: string) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 16);

type Io = NodeIO;
type Manifest = { models: Record<string, any> };

/** 4x4 column-major multiply of a point. */
function transformPoint(m: ArrayLike<number>, p: ArrayLike<number>, out: Float32Array, at: number): void {
  const [x, y, z] = [p[0], p[1], p[2]];
  out[at] = m[0] * x + m[4] * y + m[8] * z + m[12];
  out[at + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
  out[at + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
}

/** Whether a model's materials take the recipe look at runtime (explicit slots): its lod2 colours would be wrong. */
export function hasRecipeSlots(document: Document): boolean {
  return document.getRoot().listMaterials().some(m => {
    const extras = m.getExtras() as { materialSlot?: unknown; materialSlotSource?: unknown; signLabel?: unknown };
    return !!extras?.materialSlot && !extras.signLabel && extras.materialSlotSource !== 'inferred';
  });
}

export type Faces = { positions: number[]; colours: number[]; indices: number[]; faceMaterials: (Material | null)[]; facePands: number[]; uvs: number[] };

/**
 * Every triangle of the model in the scene's space, with its material's base colour per vertex (glTF factors are
 * linear, as three's vertex colours are) and its material per face. Faint glass (BLEND below LOD2_MIN_ALPHA) is left
 * out: from the air it reads as the hall behind it.
 */
export function collectFaces(source: Document): Faces {
  const positions: number[] = [], colours: number[] = [], indices: number[] = [], faceMaterials: (Material | null)[] = [], facePands: number[] = [], uvs: number[] = [];
  const uv: number[] = [0, 0];
  const tmp = new Float32Array(3), p: number[] = [0, 0, 0];
  for (const node of source.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const world = node.getWorldMatrix();
    for (const primitive of mesh.listPrimitives()) {
      if (primitive.getMode() !== 4) continue;
      const material = primitive.getMaterial();
      const factor = material?.getBaseColorFactor() ?? [1, 1, 1, 1];
      if (material?.getAlphaMode() === 'BLEND' && factor[3] < LOD2_MIN_ALPHA) continue;
      const position = primitive.getAttribute('POSITION');
      if (!position) continue;
      const base = positions.length / 3;
      for (let i = 0; i < position.getCount(); i++) {
        position.getElement(i, p);
        transformPoint(world, p, tmp, 0);
        positions.push(tmp[0], tmp[1], tmp[2]);
        colours.push(factor[0], factor[1], factor[2]);
        // TEXCOORD_0 as stored (a street chunk's facade UVs; 0 without).
        const t = primitive.getAttribute('TEXCOORD_0');
        if (t) { t.getElement(i, uv); uvs.push(uv[0], uv[1]); } else uvs.push(0, 0);
      }
      const index = primitive.getIndices();
      const count = index ? index.getCount() : position.getCount();
      for (let i = 0; i < count; i++) indices.push(base + (index ? index.getScalar(i) : i));
      for (let t = 0; t < count / 3; t++) faceMaterials.push(material);
      // A street chunk's pand per face (primitive extras.pandRanges; -1 outside every range or on a landmark).
      const at = facePands.length;
      for (let t = 0; t < count / 3; t++) facePands.push(-1);
      for (const [pand, first, n] of ((primitive.getExtras() as { pandRanges?: number[][] })?.pandRanges ?? [])) for (let t = first; t < first + n && t < count / 3; t++) facePands[at + t] = pand;
    }
  }
  return { positions, colours, indices, faceMaterials, facePands, uvs };
}

/** One primitive for the whole model, colours per vertex (see collectFaces). */
export function mergeForLod2(source: Document): Document | null {
  const { positions, colours, indices } = collectFaces(source);
  if (!indices.length) return null;
  const out = new Document();
  const buffer = out.createBuffer();
  const material = out.createMaterial('lod2').setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0).setRoughnessFactor(1).setDoubleSided(true);
  const primitive = out.createPrimitive()
    .setAttribute('POSITION', out.createAccessor().setType('VEC3').setArray(new Float32Array(positions)).setBuffer(buffer))
    .setAttribute('COLOR_0', out.createAccessor().setType('VEC3').setArray(new Float32Array(colours)).setBuffer(buffer))
    .setIndices(out.createAccessor().setType('SCALAR').setArray(new Uint32Array(indices)).setBuffer(buffer))
    .setMaterial(material);
  const node = out.createNode('lod2').setMesh(out.createMesh('lod2').addPrimitive(primitive));
  out.createScene('lod2').addChild(node);
  return out;
}

/** Squared distance from p to triangle abc (Ericson, Real-Time Collision Detection 5.1.5). */
export function pointTriangleDistanceSq(p: ArrayLike<number>, a: ArrayLike<number>, b: ArrayLike<number>, c: ArrayLike<number>): number {
  const sub = (u: ArrayLike<number>, v: ArrayLike<number>) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
  const dot = (u: number[], v: number[]) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a);
  const d1 = dot(ab, ap), d2 = dot(ac, ap);
  const at = (q: number[]) => { const d = sub(p, q); return dot(d, d); };
  const lerp = (u: ArrayLike<number>, w: number[], t: number) => [u[0] + w[0] * t, u[1] + w[1] * t, u[2] + w[2] * t];
  if (d1 <= 0 && d2 <= 0) return at([a[0], a[1], a[2]]);
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return at([b[0], b[1], b[2]]);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(lerp(a, ab, d1 / (d1 - d3)));
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return at([c[0], c[1], c[2]]);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(lerp(a, ac, d2 / (d2 - d6)));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const bc = sub(c, b); return at(lerp(b, bc, (d4 - d3) / ((d4 - d3) + (d5 - d6)))); }
  const denom = 1 / (va + vb + vc), v = vb * denom, w = vc * denom;
  return at([a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w]);
}

function unitNormal(p: ArrayLike<number>, i0: number, i1: number, i2: number): [number, number, number] {
  const ux = p[i1 * 3] - p[i0 * 3], uy = p[i1 * 3 + 1] - p[i0 * 3 + 1], uz = p[i1 * 3 + 2] - p[i0 * 3 + 2];
  const vx = p[i2 * 3] - p[i0 * 3], vy = p[i2 * 3 + 1] - p[i0 * 3 + 1], vz = p[i2 * 3 + 2] - p[i0 * 3 + 2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
  return [nx / l, ny / l, nz / l];
}

/**
 * A colour for each simplified triangle: the colour of the nearest source triangle to its centroid that faces the same
 * way (|cos| >= 0.5; double-sided, so either winding), else of the nearest at all. The simplifier ran on positions
 * alone (colour edges would have been seams it may not cross, which kept ~20 % of the triangles), so the colours are
 * put back afterwards. A uniform grid over the source triangles keeps it to milliseconds per model.
 */
export function recolourFaces(source: { positions: ArrayLike<number>; indices: ArrayLike<number>; colours: ArrayLike<number> },
  out: { positions: ArrayLike<number>; indices: ArrayLike<number> }): Float32Array {
  const nearest = nearestSourceFaces(source, out), colours = new Float32Array(nearest.length * 3);
  for (let f = 0; f < nearest.length; f++) {
    const i = source.indices[nearest[f] * 3] * 3;
    colours[f * 3] = source.colours[i]; colours[f * 3 + 1] = source.colours[i + 1]; colours[f * 3 + 2] = source.colours[i + 2];
  }
  return colours;
}

/** For each simplified face, the source face under it (see recolourFaces). */
export function nearestSourceFaces(source: { positions: ArrayLike<number>; indices: ArrayLike<number> },
  out: { positions: ArrayLike<number>; indices: ArrayLike<number> }, classOf?: (sourceFace: number) => number): Int32Array {
  const sp = source.positions, si = source.indices, triangles = si.length / 3;
  let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < sp.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], sp[i + k]); max[k] = Math.max(max[k], sp[i + k]); }
  const extent = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2], 1e-6);
  const cell = Math.max(extent / 48, 0.5);
  const dims = [0, 1, 2].map(k => Math.max(1, Math.ceil((max[k] - min[k]) / cell) + 1));
  const key = (x: number, y: number, z: number) => (z * dims[1] + y) * dims[0] + x;
  const grid = new Map<number, number[]>();
  const cellOf = (v: number, k: number) => Math.min(dims[k] - 1, Math.max(0, Math.floor((v - min[k]) / cell)));
  const normals = new Float32Array(triangles * 3);
  for (let t = 0; t < triangles; t++) {
    const i0 = si[t * 3], i1 = si[t * 3 + 1], i2 = si[t * 3 + 2];
    normals.set(unitNormal(sp, i0, i1, i2), t * 3);
    const lo = [0, 1, 2].map(k => cellOf(Math.min(sp[i0 * 3 + k], sp[i1 * 3 + k], sp[i2 * 3 + k]), k));
    const hi = [0, 1, 2].map(k => cellOf(Math.max(sp[i0 * 3 + k], sp[i1 * 3 + k], sp[i2 * 3 + k]), k));
    for (let z = lo[2]; z <= hi[2]; z++) for (let y = lo[1]; y <= hi[1]; y++) for (let x = lo[0]; x <= hi[0]; x++) {
      const k = key(x, y, z); let list = grid.get(k); if (!list) grid.set(k, list = []); list.push(t);
    }
  }
  const vertex = (t: number, j: number) => { const i = si[t * 3 + j] * 3; return [sp[i], sp[i + 1], sp[i + 2]]; };
  const op = out.positions, oi = out.indices, faces = oi.length / 3, result = new Int32Array(faces);
  const seen = new Int32Array(triangles).fill(-1);
  let stamp = 0;
  const nearest = (centre: number[], n: number[]): number => {
    const f = stamp++;
    const home = [0, 1, 2].map(k => cellOf(centre[k], k));
    let bestAligned = -1, bestAlignedD = Infinity, bestAny = -1, bestAnyD = Infinity;
    for (let ring = 0; ring <= Math.max(...dims); ring++) {
      for (let z = home[2] - ring; z <= home[2] + ring; z++) for (let y = home[1] - ring; y <= home[1] + ring; y++) for (let x = home[0] - ring; x <= home[0] + ring; x++) {
        if (Math.max(Math.abs(x - home[0]), Math.abs(y - home[1]), Math.abs(z - home[2])) !== ring) continue;
        if (x < 0 || y < 0 || z < 0 || x >= dims[0] || y >= dims[1] || z >= dims[2]) continue;
        for (const t of grid.get(key(x, y, z)) ?? []) {
          if (seen[t] === f) continue;
          seen[t] = f;
          const d = pointTriangleDistanceSq(centre, vertex(t, 0), vertex(t, 1), vertex(t, 2));
          if (d < bestAnyD) { bestAnyD = d; bestAny = t; }
          const cos = Math.abs(n[0] * normals[t * 3] + n[1] * normals[t * 3 + 1] + n[2] * normals[t * 3 + 2]);
          if (cos >= 0.5 && d < bestAlignedD) { bestAlignedD = d; bestAligned = t; }
        }
      }
      // Every triangle closer than `ring` cells has been seen; stop once the aligned best is inside that.
      const reach = ring * cell;
      if (bestAligned >= 0 && bestAlignedD <= reach * reach) break;
      if (bestAligned < 0 && bestAny >= 0 && ring >= 2 && bestAnyD <= reach * reach) break;
    }
    const t = bestAligned >= 0 && bestAlignedD <= Math.max(bestAnyD, (2 * cell) ** 2) ? bestAligned : bestAny;
    return Math.max(0, t);
  };
  // With `classOf` (the material), a face takes the class most of seven points on it land on (centroid, three
  // towards the corners, three towards the edges; the centroid breaks ties): one centroid over a window recess
  // painted a whole simplified tower face dark (Westerkerk, lane R4-B strips).
  const WEIGHTS = [[1 / 3, 1 / 3, 1 / 3], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6], [0.4, 0.4, 0.2], [0.2, 0.4, 0.4], [0.4, 0.2, 0.4]];
  for (let f = 0; f < faces; f++) {
    const a = oi[f * 3], b = oi[f * 3 + 1], c = oi[f * 3 + 2];
    const n = unitNormal(op, a, b, c);
    const at = (w: number[]) => [0, 1, 2].map(k => op[a * 3 + k] * w[0] + op[b * 3 + k] * w[1] + op[c * 3 + k] * w[2]);
    const centroid = nearest(at(WEIGHTS[0]), n);
    if (!classOf) { result[f] = centroid; continue; }
    const votes = new Map<number, { count: number; face: number }>();
    for (let w = 0; w < WEIGHTS.length; w++) {
      const t = w === 0 ? centroid : nearest(at(WEIGHTS[w]), n), cls = classOf(t);
      const v = votes.get(cls); if (v) v.count++; else votes.set(cls, { count: 1, face: t });
    }
    const mine = classOf(centroid);
    let best = votes.get(mine)!, bestCls = mine;
    for (const [cls, v] of votes) if (v.count > best.count) { best = v; bestCls = cls; }
    result[f] = bestCls === mine ? centroid : best.face;
  }
  return result;
}

function extentOf(document: Document): number {
  const position = document.getRoot().listMeshes()[0].listPrimitives()[0].getAttribute('POSITION')!;
  const min = position.getMinNormalized([]), max = position.getMaxNormalized([]);
  return Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
}

/** Bakes one lod2 to `output`; returns its triangle count and bytes, or null when the model has nothing to merge. */
/**
 * Cuts the per-material JSON a lod2 carries: the colour rounded to 1e-4, roughness at its default (a speck at
 * 500 m), no name. The slot, tint and slot-source extras the city look reads stay as they are.
 */
export function trimMaterials(document: Document): void {
  for (const material of document.getRoot().listMaterials()) {
    const c = material.getBaseColorFactor();
    material.setName('').setRoughnessFactor(1)
      .setBaseColorFactor(c.map(v => Math.round(v * 1e4) / 1e4) as [number, number, number, number]);
  }
}

/** Rewrites a mesh's primitives to share one POSITION and one NORMAL accessor, each keeping its own indices. */
export function shareVertexStreams(document: Document, mesh: ReturnType<Document['createMesh']>, extra: readonly string[] = []): void {
  const prims = mesh.listPrimitives();
  if (prims.length < 2) return;
  // POSITION and NORMAL, plus `extra` semantics (a street chunk's TEXCOORD_0), one stream each for every primitive.
  const semantics = ['POSITION', 'NORMAL', ...extra];
  const firsts = semantics.map(name => prims[0].getAttribute(name));
  if (firsts.some(a => !a)) return;
  type Acc = NonNullable<typeof firsts[number]>;
  const same = (a: Acc | null, b: Acc) => !!a && a.getComponentType() === b.getComponentType() && a.getNormalized() === b.getNormalized() && a.getElementSize() === b.getElementSize();
  if (!prims.every(prim => semantics.every((name, k) => same(prim.getAttribute(name), firsts[k]!)))) return;
  const values: number[][] = semantics.map(() => []), lists: number[][] = [];
  const ps = firsts[0]!.getElementSize();
  let base = 0;
  for (const prim of prims) {
    semantics.forEach((name, k) => { const a = prim.getAttribute(name)!.getArray()!; for (let i = 0; i < a.length; i++) values[k].push(a[i]); });
    const count = prim.getAttribute('POSITION')!.getArray()!.length / ps;
    const idx = prim.getIndices();
    lists.push(idx ? Array.from(idx.getArray()!, v => v + base) : Array.from({ length: count }, (_, i) => base + i));
    base += count;
  }
  const buffer = document.getRoot().listBuffers()[0];
  const shared = semantics.map((_, k) => {
    const a = firsts[k]!;
    return document.createAccessor().setType(a.getType()).setArray(new (a.getArray()!.constructor as Float32ArrayConstructor)(values[k])).setNormalized(a.getNormalized()).setBuffer(buffer);
  });
  prims.forEach((prim, i) => {
    semantics.forEach((name, k) => prim.setAttribute(name, shared[k]));
    prim.setIndices(document.createAccessor().setType('SCALAR').setArray(base > 65535 ? new Uint32Array(lists[i]) : new Uint16Array(lists[i])).setBuffer(buffer));
  });
}

/** Models the silhouette guard re-baked at the tower bound in this run (reported at the end). */
export const guarded: string[] = [];

/**
 * Share of sampled source points (up to 6,000 of the source vertices) further than `limitM` from every triangle of
 * the simplified mesh (`positions` indexed by `kept`): a lost part, not ornament. `upper`: of the points in the upper
 * half of the model's height (glTF +Y), where towers, lanterns and spires are. Grid of `limitM` cells over the
 * simplified triangles' boxes, so a point checks only the 27 cells around it.
 */
export function lostSurfaceShare(source: ArrayLike<number>, positions: ArrayLike<number>, kept: ArrayLike<number>, limitM: number): { all: number; upper: number } {
  const cells = new Map<string, number[]>(), key = (x: number, y: number, z: number) => `${x},${y},${z}`;
  const v = (i: number) => [positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]];
  for (let t = 0; t < kept.length; t += 3) {
    const a = v(kept[t]), b = v(kept[t + 1]), c = v(kept[t + 2]);
    const lo = [0, 1, 2].map(k => Math.floor(Math.min(a[k], b[k], c[k]) / limitM)), hi = [0, 1, 2].map(k => Math.floor(Math.max(a[k], b[k], c[k]) / limitM));
    // A huge triangle spans many cells; cap its registration (its own neighbourhood test still catches it via the corners).
    if ((hi[0] - lo[0] + 1) * (hi[1] - lo[1] + 1) * (hi[2] - lo[2] + 1) > 4096) { for (const q of [a, b, c]) { const k = key(...(q.map(x => Math.floor(x / limitM)) as [number, number, number])); (cells.get(k) ?? cells.set(k, []).get(k)!).push(t); } continue; }
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) {
      const k = key(x, y, z); (cells.get(k) ?? cells.set(k, []).get(k)!).push(t);
    }
  }
  const points = source.length / 3, step = Math.max(1, Math.floor(points / 6000)), limit2 = limitM * limitM;
  let minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < points; i++) { minY = Math.min(minY, source[i * 3 + 1]); maxY = Math.max(maxY, source[i * 3 + 1]); }
  const midY = (minY + maxY) / 2;
  let sampled = 0, lost = 0, upperSampled = 0, upperLost = 0;
  for (let i = 0; i < points; i += step) {
    sampled++;
    const upper = source[i * 3 + 1] > midY;
    if (upper) upperSampled++;
    const p = [source[i * 3], source[i * 3 + 1], source[i * 3 + 2]], g = p.map(x => Math.floor(x / limitM));
    let near = false;
    for (let dx = -1; dx <= 1 && !near; dx++) for (let dy = -1; dy <= 1 && !near; dy++) for (let dz = -1; dz <= 1 && !near; dz++) {
      for (const t of cells.get(key(g[0] + dx, g[1] + dy, g[2] + dz)) ?? []) {
        if (pointTriangleDistanceSq(p, v(kept[t]), v(kept[t + 1]), v(kept[t + 2])) <= limit2) { near = true; break; }
      }
    }
    if (!near) { lost++; if (upper) upperLost++; }
  }
  return { all: sampled ? lost / sampled : 0, upper: upperSampled ? upperLost / upperSampled : 0 };
}

async function bakeLod2(io: Io, id: string, source: string | Document, output: string, ratio?: number, errorM?: number, capTriangles = LOD2_MAX_TRIANGLES): Promise<{ sourceTriangles: number; triangles: number; bytes: number } | 'recipe' | null> {
  const document = typeof source === 'string' ? await io.read(source) : source;
  if (hasRecipeSlots(document)) return 'recipe';
  const sourceTriangles = triangles(document);
  const faces = collectFaces(document);
  if (!faces.indices.length) return null;
  // Simplify the whole model on positions alone (welded across materials: colour and material edges would be seams
  // the simplifier may not cross, which kept ~20 % of the triangles).
  const work = new Document();
  const wbuf = work.createBuffer();
  const wprim = work.createPrimitive()
    .setAttribute('POSITION', work.createAccessor().setType('VEC3').setArray(new Float32Array(faces.positions)).setBuffer(wbuf))
    .setIndices(work.createAccessor().setType('SCALAR').setArray(new Uint32Array(faces.indices)).setBuffer(wbuf));
  work.createScene().addChild(work.createNode().setMesh(work.createMesh().addPrimitive(wprim)));
  await work.transform(weld());
  const welded = work.getRoot().listMeshes()[0].listPrimitives()[0];
  const weldedPositions = welded.getAttribute('POSITION')!.getArray() as Float32Array;
  let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < weldedPositions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], weldedPositions[i + k]); max[k] = Math.max(max[k], weldedPositions[i + k]); }
  const extent = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
  const all = Uint32Array.from(welded.getIndices()!.getArray()!);
  const simplifyAt = (bound: number | undefined, capped: boolean): Uint32Array => {
    const options = lod2SimplifyOptions(id, extent, ratio, bound);
    let [out] = MeshoptSimplifier.simplify(all, weldedPositions, 3, Math.floor(all.length * options.ratio / 3) * 3, options.error);
    if (capped && out.length / 3 > capTriangles) {
      // Over the cap (large curved and terraced blocks): to the cap under the relaxed bound, dropping small separate
      // parts first; sloppy (topology-free) clustering only if that still cannot get there.
      const cap = capTriangles * 3, error = Math.min(1, LOD2_CAP_ERROR_M / extent);
      [out] = MeshoptSimplifier.simplify(out, weldedPositions, 3, cap, error, ['Prune']);
      if (out.length > cap) [out] = MeshoptSimplifier.simplifySloppy(out, weldedPositions, 3, null, cap, error);
    }
    return out;
  };
  const override = errorM ?? LOD2_MAX_ERROR_M_BY_ID[id];
  let kept = simplifyAt(errorM, override === undefined);
  const capped = override === undefined && kept.length / 3 >= capTriangles * 0.98;
  // The silhouette guard: meshoptimizer's bound is per collapse, and a slender tower stage can still fold away
  // (Munttoren, Zuiderkerk at 1.25 m). Where the source surface ends up more than LOD2_GUARD_M from the lod2, the
  // model is baked again at the tower bound with no cap.
  // Capped blocks already trade 3 m for the budget and are left as they are.
  const lost = capped || LOD2_GUARD_SKIP_IDS.has(id) ? null : lostSurfaceShare(faces.positions, weldedPositions, kept, LOD2_GUARD_M);
  if (lost && lost.upper > LOD2_GUARD_SHARE && (override ?? LOD2_MAX_ERROR_M) > LOD2_TOWER_ERROR_M) {
    kept = simplifyAt(LOD2_TOWER_ERROR_M, false);
    guarded.push(`${id} ${(lost.upper * 100).toFixed(1)} %`);
  }
  // Unwelded faces, each given the material of the source face under it, one primitive per material: the runtime
  // dresses them as it dresses the full model (city look slots, Lambert), then merges them into one mesh.
  const facePositions = new Float32Array(kept.length * 3);
  for (let i = 0; i < kept.length; i++) facePositions.set(weldedPositions.subarray(kept[i] * 3, kept[i] * 3 + 3), i * 3);
  const materialIds = new Map<Material | null, number>();
  const classOf = (t: number) => { const m = faces.faceMaterials[t]; let id = materialIds.get(m); if (id === undefined) materialIds.set(m, id = materialIds.size); return id; };
  const nearest = nearestSourceFaces(faces, { positions: facePositions, indices: Uint32Array.from({ length: kept.length }, (_, i) => i) }, classOf);
  // What the simplifier laid on each other comes apart again (Valley's panes and wall).
  liftOverlaps(facePositions, f => classOf(nearest[f]));
  const byMaterial = new Map<Material | null, number[]>();
  for (let f = 0; f < nearest.length; f++) {
    const m = faces.faceMaterials[nearest[f]];
    let list = byMaterial.get(m); if (!list) byMaterial.set(m, list = []); list.push(f);
  }
  const root = document.getRoot(), buffer = root.listBuffers()[0] ?? document.createBuffer();
  for (const scene of root.listScenes()) for (const child of scene.listChildren()) scene.removeChild(child);
  const mesh = document.createMesh('lod2');
  for (const [material, list] of byMaterial) {
    const p = new Float32Array(list.length * 9);
    list.forEach((f, j) => p.set(facePositions.subarray(f * 9, f * 9 + 9), j * 9));
    const prim = document.createPrimitive().setAttribute('POSITION', document.createAccessor().setType('VEC3').setArray(p).setBuffer(buffer));
    if (material) prim.setMaterial(material);
    mesh.addPrimitive(prim);
  }
  const scene = root.getDefaultScene() ?? root.listScenes()[0] ?? document.createScene();
  scene.addChild(document.createNode('lod2').setMesh(mesh));
  // Flat normals as the full models have, weld what then matches.
  await document.transform(prune(), normals({ overwrite: true }), weld(), prune(), meshopt({ encoder: MeshoptEncoder }));
  // One position and one normal stream for all the primitives (only the index lists differ): less JSON and fewer
  // buffer views per model than a stream set per material. Quantisation is per mesh, so the streams agree.
  shareVertexStreams(document, mesh);
  await document.transform(prune());
  trimMaterials(document);
  await io.write(output, document);
  return { sourceTriangles, triangles: triangles(document), bytes: fs.statSync(output).size };
}

/** Largest bounding-box side of a primitive's positions, in its own (possibly quantised) units. */
function primitiveExtent(primitive: ReturnType<ReturnType<Document['createMesh']>['listPrimitives']>[number]): number {
  const a = primitive.getAttribute('POSITION');
  if (!a) return 0;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], v: number[] = [];
  for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], v[k]); hi[k] = Math.max(hi[k], v[k]); } }
  return Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
}

/**
 * The far-form lod1 (landmarkLod.ts FAR_LOD1_*): glass primitives whole, every other primitive simplified to
 * LOD1_TRIANGLE_RATIO under FAR_LOD1_MAX_ERROR_M metres, the bound converted per primitive (meshoptimizer's error is
 * relative to the primitive's own extent, in its own units: quantised GLBs carry the metres in the node scale).
 */
export function simplifyFarForm() {
  return createTransform('simplify-far-form', async doc => {
    await MeshoptSimplifier.ready;
    const done = new Set<unknown>();
    for (const node of doc.getRoot().listNodes()) {
      const mesh = node.getMesh();
      if (!mesh) continue;
      const w = node.getWorldMatrix(), scale = Math.cbrt(Math.abs(Math.hypot(w[0], w[1], w[2]) * Math.hypot(w[4], w[5], w[6]) * Math.hypot(w[8], w[9], w[10])));
      for (const prim of mesh.listPrimitives()) {
        if (done.has(prim) || farLod1KeepsWhole(prim.getMaterial()?.getName())) continue;
        done.add(prim);
        simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio: LOD1_TRIANGLE_RATIO, error: farLod1Error(primitiveExtent(prim) * scale) });
      }
    }
  });
}

async function buildLod1(io: Io, manifest: Manifest, force: boolean, only: string[] | undefined): Promise<void> {
  let built = 0, skipped = 0, tiny = 0, addedBytes = 0;
  for (const [id, entry] of Object.entries(manifest.models)) {
    const source = path.join(MODELS, `${id}.glb`);
    if (!fs.existsSync(source) || (only && !only.includes(id))) continue;
    const output = path.join(MODELS, path.basename(lod1Url(`${id}.glb`)));
    const hash = sha(source), srcHash = lod1SourceHash(id);
    const far = wantsFarLod1(entry.triangles ?? 0, !!srcHash);
    if (!force && fs.existsSync(output) && lod1IsCurrent(entry.lod1, hash, srcHash) && !!entry.lod1.far === far) {
      skipped++; addedBytes += entry.lod1.bytes; continue;
    }
    const lodSource = lod1SimplifySource(id, source);
    const document = await io.read(lodSource);
    const sourceTriangles = triangles(document);
    // Judge "too small" on the runtime model (the manifest count check-landmark-lods.ts reads), not the cheap lod1 source:
    // a 3.9k-triangle Hash Museum whose flat-glass source is 2.9k still wants a lod1 (CI 2026-12-17).
    if (Math.max(sourceTriangles, entry.triangles ?? 0) < LOD1_MIN_SOURCE_TRIANGLES) {
      tiny++; delete entry.lod1; if (fs.existsSync(output)) fs.unlinkSync(output); continue;
    }
    // The runtime GLBs are flat-shaded: every face has its own normals, so the
    // vertices never merge and the simplifier sees every edge as a seam and
    // removes ~5% of the triangles. Drop the normals, weld on position and UV,
    // simplify, then rebuild flat normals from the result.
    for (const mesh of document.getRoot().listMeshes()) for (const primitive of mesh.listPrimitives()) primitive.setAttribute('NORMAL', null);
    await document.transform(
      weld(),
      // A lod1 source (lod1-sources.ts) already is the distant form: its glass quads are the window grid and are kept whole;
      // everything else is simplified as usual. Full GLBs take the plain path (byte-identical).
      far ? simplifyFarForm()
      : lodSource === source
        ? simplify({ simplifier: MeshoptSimplifier, ...lod1SimplifyOptions(id) })
        : createTransform('simplify-keep-glass', async doc => {
          await MeshoptSimplifier.ready;
          for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) if (prim.getMaterial()?.getName() !== 'glass') simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ...lod1SimplifyOptions(id) });
        }),
      unweld(),
      normals({ overwrite: true }),
      weld(),
      textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [LOD1_MAX_TEXTURE_SIZE, LOD1_MAX_TEXTURE_SIZE] }),
      prune(),
      meshopt({ encoder: MeshoptEncoder }),
    );
    await io.write(output, document);
    const record: LandmarkLodRecord = {
      sourceHash: hash, buildVersion: far ? FAR_LOD1_BUILD_VERSION : LOD1_BUILD_VERSION,
      bytes: fs.statSync(output).size, triangles: triangles(document), ...(srcHash ? { lod1SourceHash: srcHash } : {}), ...(far ? { far: true as const } : {}),
    };
    entry.lod1 = record; built++; addedBytes += record.bytes;
    console.log(`${id}: ${sourceTriangles} -> ${record.triangles} triangles${far ? ' (far form)' : ''}, ${record.bytes} B`);
    fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`); // resumable after each model
  }
  console.log(`lod1: built ${built}, up to date ${skipped}, too small ${tiny}; ${(addedBytes / 1e6).toFixed(2)} MB total`);
}

const quantile = (values: number[], q: number) => { const s = [...values].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0; };

/** lod2 for every model with a GLB. With `stage`, writes only there (a sweep) and records nothing. */
async function buildLod2(io: Io, manifest: Manifest, force: boolean, only: string[] | undefined, stage: string | null, ratio?: number, errorM?: number, cap?: number): Promise<void> {
  const started = Date.now();
  let built = 0, skipped = 0, recipe = 0, empty = 0;
  const bytes: number[] = [], ratios: number[] = [];
  if (stage) fs.mkdirSync(stage, { recursive: true });
  const catalogue = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../../src/canalRecall/landmarks/manualCatalogue.json'), 'utf8')) as { id: string; suppressOsmIds?: string[] }[] | Record<string, unknown>;
  const specs = (Array.isArray(catalogue) ? catalogue : Object.values(catalogue).find(Array.isArray) ?? []) as { id: string; suppressOsmIds?: string[] }[];
  const blockCaps = new Map(specs.map(s => [s.id, lod2CapFor(s.suppressOsmIds)] as const));
  for (const [id, entry] of Object.entries(manifest.models)) {
    const source = path.join(MODELS, `${id}.glb`);
    if (!fs.existsSync(source) || (only && !only.includes(id))) continue;
    const output = path.join(stage ?? MODELS, path.basename(lod2Url(`${id}.glb`)));
    const hash = sha(source), srcHash = lod1SourceHash(id);
    const idCap = cap ?? LOD2_MAX_TRIANGLES_BY_ID[id] ?? blockCaps.get(id) ?? LOD2_MAX_TRIANGLES;
    if (!stage && !force && fs.existsSync(output) && lod2IsCurrent(entry.lod2, hash, srcHash) && (entry.lod2?.cap ?? LOD2_MAX_TRIANGLES) === idCap) {
      skipped++; bytes.push(entry.lod2.bytes); continue;
    }
    // a lod1 source (lod1-sources.ts) is the cheap form of the same model: lod2 is baked from it too
    const result = await bakeLod2(io, id, lod1SimplifySource(id, source), output, ratio, errorM, idCap);
    if (result === 'recipe' || result === null) {
      if (result === 'recipe') recipe++; else empty++;
      if (!stage) { delete entry.lod2; if (fs.existsSync(output)) fs.unlinkSync(output); }
      continue;
    }
    built++; bytes.push(result.bytes); ratios.push(result.triangles / Math.max(1, result.sourceTriangles));
    if (!stage) {
      entry.lod2 = { sourceHash: hash, buildVersion: LOD2_BUILD_VERSION, bytes: result.bytes, triangles: result.triangles, ...(srcHash ? { lod1SourceHash: srcHash } : {}), ...(idCap !== LOD2_MAX_TRIANGLES ? { cap: idCap } : {}) } satisfies LandmarkLodRecord;
      fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`); // resumable after each model
    }
    if (only || process.argv.includes('--verbose')) console.log(`${id}: ${result.sourceTriangles} -> ${result.triangles} triangles, ${result.bytes} B`);
  }
  const total = bytes.reduce((a, b) => a + b, 0);
  console.log(`lod2${stage ? ` (staged in ${stage})` : ''}: built ${built}, up to date ${skipped}, recipe-look ${recipe}, empty ${empty}; ${(total / 1e6).toFixed(2)} MB total, per model p50 ${quantile(bytes, 0.5)} B p90 ${quantile(bytes, 0.9)} B max ${quantile(bytes, 1)} B; triangle share p50 ${(quantile(ratios, 0.5) * 100).toFixed(1)} % p90 ${(quantile(ratios, 0.9) * 100).toFixed(1)} %; ${((Date.now() - started) / 1000).toFixed(0)} s`);
  if (guarded.length) console.log(`lod2 silhouette guard re-baked ${guarded.length} at ${LOD2_TOWER_ERROR_M} m: ${guarded.join(", ")}`);
}

/**
 * The UV of point q from source triangle t's affine UV map (q projected onto t's plane, barycentrics that may fall
 * outside [0, 1]): a street chunk's walls carry UVs linear over each wall plane, so a simplified face that lies on a
 * wall takes the wall's UVs at its own corners.
 */
export function uvFromFace(source: { positions: ArrayLike<number>; indices: ArrayLike<number>; uvs: ArrayLike<number> }, t: number, q: ArrayLike<number>): [number, number] {
  const i0 = source.indices[t * 3], i1 = source.indices[t * 3 + 1], i2 = source.indices[t * 3 + 2], P = source.positions, U = source.uvs;
  const e1 = [P[i1 * 3] - P[i0 * 3], P[i1 * 3 + 1] - P[i0 * 3 + 1], P[i1 * 3 + 2] - P[i0 * 3 + 2]];
  const e2 = [P[i2 * 3] - P[i0 * 3], P[i2 * 3 + 1] - P[i0 * 3 + 1], P[i2 * 3 + 2] - P[i0 * 3 + 2]];
  const d = [q[0] - P[i0 * 3], q[1] - P[i0 * 3 + 1], q[2] - P[i0 * 3 + 2]];
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const a11 = dot(e1, e1), a12 = dot(e1, e2), a22 = dot(e2, e2), b1 = dot(d, e1), b2 = dot(d, e2), det = a11 * a22 - a12 * a12;
  if (!(Math.abs(det) > 1e-12)) return [U[i0 * 2], U[i0 * 2 + 1]];
  const v = (a22 * b1 - a12 * b2) / det, w = (a11 * b2 - a12 * b1) / det, u = 1 - v - w;
  return [u * U[i0 * 2] + v * U[i1 * 2] + w * U[i2 * 2], u * U[i0 * 2 + 1] + v * U[i1 * 2 + 1] + w * U[i2 * 2 + 1]];
}

/**
 * Re-orders each primitive's triangles so every pand's are contiguous (stable within a pand) and writes its
 * `extras.pandRanges`. `pandOf(primitive index, triangle)` is the triangle's pand (-1: none, kept last, no range).
 */
export function groupTrianglesByPand(document: Document, pandOf: (primitive: number, triangle: number) => number): void {
  const prims = document.getRoot().listMeshes().flatMap(mesh => mesh.listPrimitives());
  const buffer = document.getRoot().listBuffers()[0];
  prims.forEach((prim, k) => {
    const index = prim.getIndices();
    const list = index ? Array.from(index.getArray()!) : Array.from({ length: prim.getAttribute('POSITION')!.getCount() }, (_, i) => i);
    const n = list.length / 3, order = Array.from({ length: n }, (_, t) => t), pand = order.map(t => pandOf(k, t));
    order.sort((a, b) => (pand[a] < 0 ? Infinity : pand[a]) - (pand[b] < 0 ? Infinity : pand[b]) || a - b);
    const out: number[] = [], ranges: [number, number, number][] = [];
    order.forEach((t, i) => {
      out.push(list[t * 3], list[t * 3 + 1], list[t * 3 + 2]);
      if (pand[t] < 0) return;
      const last = ranges.at(-1);
      if (last && last[0] === pand[t] && last[1] + last[2] === i) last[2]++; else ranges.push([pand[t], i, 1]);
    });
    const vertices = prim.getAttribute('POSITION')!.getCount();
    prim.setIndices(document.createAccessor().setType('SCALAR').setArray(vertices > 65535 ? new Uint32Array(out) : new Uint16Array(out)).setBuffer(buffer));
    prim.setExtras({ ...(prim.getExtras() ?? {}), pandRanges: ranges });
  });
}

/**
 * Bakes one street chunk's lod2 (lane R4-C #245): the landmark lod2 recipe (positions welded across materials,
 * meshoptimizer under the error bound, the cap; each simplified face takes the material most of seven points on it
 * land on, and the pand of the source face it took), then flat normals, meshopt, one vertex stream, and the faces
 * grouped by pand per primitive. Returns null when the chunk has no faces.
 */
/** A retail slot's void lining (buildingRecipe/retailSlot.ts): material extras `canalhouseSurface: 'void'`. */
const isVoidMaterial = (m: Material | null): boolean => (m?.getExtras() as { canalhouseSurface?: unknown } | undefined)?.canalhouseSurface === 'void';

export async function bakeChunkLod2(io: Io, id: string, source: string, output: string, errorM = CHUNK_LOD2_MAX_ERROR_M, capTriangles = LOD2_MAX_TRIANGLES, ratio = CHUNK_LOD2_TRIANGLE_RATIO, withUv = false): Promise<{ sourceTriangles: number; triangles: number; bytes: number; primitives: number; pands: number } | null> {
  const document = await io.read(source);
  const sourceTriangles = triangles(document);
  // A retail slot's void (canalhouseSurface 'void') closes to one dark quad in its mouth (blockFace/retailSlotLod.ts).
  const collected = collectFaces(document);
  const closed = closeRetailVoids(collected, f => isVoidMaterial(collected.faceMaterials[f])), faces = closed.faces;
  if (closed.mouths) console.log(`${id}: ${closed.mouths} retail-slot voids closed to one quad each (${closed.removed} void faces)`);
  if (!faces.indices.length) return null;
  const work = new Document();
  const wbuf = work.createBuffer();
  work.createScene().addChild(work.createNode().setMesh(work.createMesh().addPrimitive(work.createPrimitive()
    .setAttribute('POSITION', work.createAccessor().setType('VEC3').setArray(new Float32Array(faces.positions)).setBuffer(wbuf))
    .setIndices(work.createAccessor().setType('SCALAR').setArray(new Uint32Array(faces.indices)).setBuffer(wbuf)))));
  await work.transform(weld());
  const welded = work.getRoot().listMeshes()[0].listPrimitives()[0];
  const weldedPositions = welded.getAttribute('POSITION')!.getArray() as Float32Array;
  let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < weldedPositions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], weldedPositions[i + k]); max[k] = Math.max(max[k], weldedPositions[i + k]); }
  const extent = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
  const all = Uint32Array.from(welded.getIndices()!.getArray()!);
  const options = lod2SimplifyOptions(id, extent, ratio, errorM);
  let [kept] = MeshoptSimplifier.simplify(all, weldedPositions, 3, Math.floor(all.length * options.ratio / 3) * 3, options.error);
  if (kept.length / 3 > capTriangles) {
    const cap = capTriangles * 3, error = Math.min(1, LOD2_CAP_ERROR_M / extent);
    [kept] = MeshoptSimplifier.simplify(kept, weldedPositions, 3, cap, error, ['Prune']);
    if (kept.length > cap) [kept] = MeshoptSimplifier.simplifySloppy(kept, weldedPositions, 3, null, cap, error);
  }
  const facePositions = new Float32Array(kept.length * 3);
  for (let i = 0; i < kept.length; i++) facePositions.set(weldedPositions.subarray(kept[i] * 3, kept[i] * 3 + 3), i * 3);
  const materialIds = new Map<Material | null, number>();
  const classOf = (t: number) => { const m = faces.faceMaterials[t]; let k = materialIds.get(m); if (k === undefined) materialIds.set(m, k = materialIds.size); return k; };
  const identity = Uint32Array.from({ length: kept.length }, (_, i) => i);
  const nearest = nearestSourceFaces(faces, { positions: facePositions, indices: identity }, classOf);
  const facePand = Array.from(nearest, t => faces.facePands[t]);
  const byMaterial = new Map<Material | null, number[]>();
  for (let f = 0; f < nearest.length; f++) {
    const m = faces.faceMaterials[nearest[f]];
    let list = byMaterial.get(m); if (!list) byMaterial.set(m, list = []); list.push(f);
  }
  const root = document.getRoot(), buffer = root.listBuffers()[0] ?? document.createBuffer();
  for (const scene of root.listScenes()) for (const child of scene.listChildren()) scene.removeChild(child);
  const mesh = document.createMesh('lod2');
  // `uv` (off by default): carry the source's facade UVs over (uvFromFace), so the city look draws the stand-in with the
  // full model's UV variant instead of box projection. Measured in lane R4-C: no visible change at the sizes the stand-in
  // is drawn (under CHUNK_LOD2_DOWNGRADE_PX), and 9.17 MB against 5.34 MB for the set (the UV seams unweld it).
  const hasUv = withUv && faces.uvs.some(v => v !== 0);
  for (const [material, list] of byMaterial) {
    const p = new Float32Array(list.length * 9), t = new Float32Array(list.length * 6);
    list.forEach((f, j) => {
      p.set(facePositions.subarray(f * 9, f * 9 + 9), j * 9);
      if (hasUv) for (let c = 0; c < 3; c++) t.set(uvFromFace(faces, nearest[f], facePositions.subarray(f * 9 + c * 3, f * 9 + c * 3 + 3)), j * 6 + c * 2);
    });
    const prim = document.createPrimitive().setAttribute('POSITION', document.createAccessor().setType('VEC3').setArray(p).setBuffer(buffer));
    if (hasUv) prim.setAttribute('TEXCOORD_0', document.createAccessor().setType('VEC2').setArray(t).setBuffer(buffer));
    if (material) prim.setMaterial(material);
    mesh.addPrimitive(prim);
  }
  const scene = root.getDefaultScene() ?? root.listScenes()[0] ?? document.createScene();
  scene.addChild(document.createNode('lod2').setMesh(mesh));
  // prune() drops vertex attributes no texture reads: with `uv` the facade UVs feed the city look, keep them.
  const keep = { keepAttributes: hasUv };
  await document.transform(prune(keep), normals({ overwrite: true }), weld(), prune(keep), meshopt({ encoder: MeshoptEncoder }));
  shareVertexStreams(document, mesh, hasUv ? ['TEXCOORD_0'] : []);
  await document.transform(prune(keep));
  trimMaterials(document);
  // The transforms re-order triangles: find each final triangle's simplified face again (the same triangle, quantised:
  // its centroid lies on it) and group the primitive's triangles by that face's pand.
  const final = collectFaces(document);
  const back = nearestSourceFaces({ positions: facePositions, indices: identity }, final);
  const primStart: number[] = [];
  let at = 0;
  for (const prim of mesh.listPrimitives()) { primStart.push(at); at += (prim.getIndices()?.getCount() ?? 0) / 3; }
  groupTrianglesByPand(document, (k, t) => facePand[back[primStart[k] + t]] ?? -1);
  await io.write(output, document);
  const pands = new Set(facePand.filter(p => p >= 0)).size;
  return { sourceTriangles, triangles: triangles(document), bytes: fs.statSync(output).size, primitives: mesh.listPrimitives().length, pands };
}

type ChunkRow = { id: string; modelUrl: string; sha256: string; pands: unknown[]; lod2?: LandmarkLodRecord };

/** lod2 for every street chunk in chunks.json; records go into the chunk rows unless staged. */
async function buildChunkLod2(io: Io, force: boolean, only: string[] | undefined, stage: string | null, errorM?: number, cap?: number, ratio?: number): Promise<void> {
  const started = Date.now();
  const manifest = JSON.parse(fs.readFileSync(CHUNK_MANIFEST, 'utf8')) as { chunks: ChunkRow[] };
  const rows: string[] = [];
  let built = 0, skipped = 0, stale = 0, total = 0;
  if (stage) fs.mkdirSync(stage, { recursive: true });
  for (const chunk of manifest.chunks) {
    if (only && !only.includes(chunk.id)) continue;
    const source = path.join(ROOT, 'public', 'canal-drive', chunk.modelUrl.split('?')[0]);
    if (!fs.existsSync(source)) continue;
    const hash = crypto.createHash('sha256').update(fs.readFileSync(source)).digest('hex');
    // A GLB that is not the one the row describes: leave the row alone (its compile owner republishes it).
    if (hash !== chunk.sha256) { stale++; console.warn(`${chunk.id}: GLB sha256 ${hash.slice(0, 16)} is not the row's ${chunk.sha256.slice(0, 16)}; skipped`); continue; }
    const output = path.join(stage ?? path.dirname(source), path.basename(lod2Url(source)));
    if (!stage && !force && fs.existsSync(output) && chunkLod2IsCurrent(chunk.lod2, chunk.sha256)) { skipped++; total += chunk.lod2!.bytes; continue; }
    const result = await bakeChunkLod2(io, chunk.id, source, output, errorM, cap, ratio, process.argv.includes('--chunk-uv'));
    if (!result) continue;
    built++; total += result.bytes;
    rows.push(`| ${chunk.id.replace(/^chunk-/, '')} | ${result.sourceTriangles} | ${result.triangles} | ${result.primitives} | ${result.pands}/${chunk.pands.length} | ${fs.statSync(source).size} | ${result.bytes} |`);
    if (!stage) {
      chunk.lod2 = { sourceHash: chunk.sha256.slice(0, 16), buildVersion: CHUNK_LOD2_BUILD_VERSION, bytes: result.bytes, triangles: result.triangles };
      fs.writeFileSync(CHUNK_MANIFEST, `${JSON.stringify(manifest, null, 1)}\n`); // resumable after each chunk
    }
  }
  if (process.argv.includes('--verbose') || only) console.log(['| chunk | source tris | lod2 tris | prims | pands | GLB B | lod2 B |', '|---|---|---|---|---|---|---|', ...rows].join('\n'));
  console.log(`chunk lod2${stage ? ` (staged in ${stage})` : ''}: built ${built}, up to date ${skipped}, GLB not the row's ${stale}; ${(total / 1e6).toFixed(2)} MB total; ${((Date.now() - started) / 1000).toFixed(0)} s`);
}

/**
 * modelLods.json from the manifest's records: lod1 fields at the top (as before), `lod2` beside them. `kept`: rows the
 * landmark manifest does not own (the ordinary installs', lane R4-H, whose records live only in the table), carried over.
 */
export function lodTable(manifest: Manifest, kept: Record<string, LandmarkLodEntry> = {}): Record<string, LandmarkLodEntry> {
  const table: Record<string, LandmarkLodEntry> = {};
  for (const [id, row] of Object.entries(kept)) if (isOrdinaryRow(row) && !(id in manifest.models)) table[id] = row;
  for (const [id, entry] of Object.entries(manifest.models)) {
    if (!entry.lod1 && !entry.lod2) continue;
    table[id] = { ...(entry.lod1 ?? {}), ...(entry.lod2 ? { lod2: entry.lod2 } : {}) } as LandmarkLodEntry;
  }
  return table;
}

// ---------------------------------------------------------------------------------------------------------------------
// Ordinary-building installs (lane R4-H #252): `--ordinary`. Their GPU cost is the embedded facade atlas, so the lod1
// keeps every triangle and shrinks every image to ORDINARY_LOD1_MAX_TEXTURE_SIZE; the lod2 has no texture at all (each face takes the mean colour of its atlas region,
// clustered to ORDINARY_LOD2_MAX_COLOURS materials) and goes through the landmark lod2 bake. Records live in
// modelLods.json only (`ordinary: true`, `sourceHash` the catalogue sha256); the catalogue and the source GLBs are
// not touched.

type OrdinaryRow = { id: string; modelUrl: string; hash: string; instance?: unknown };

export const isOrdinaryRow = (row: LandmarkLodEntry | undefined): boolean => !!(row?.ordinary || row?.lod2?.ordinary);

function readTable(): Record<string, LandmarkLodEntry> {
  return fs.existsSync(TABLE) ? JSON.parse(fs.readFileSync(TABLE, 'utf8')) as Record<string, LandmarkLodEntry> : {};
}

/** Longest side of the largest embedded image (0 without one). */
export function largestImagePx(document: Document): number {
  return Math.max(0, ...document.getRoot().listTextures().map(t => Math.max(...(t.getSize() ?? [0, 0]))));
}

/** Each textured triangle's density (sqrt of texel area over world area, texels per metre) and world area, through `each`. */
function forTexturedTriangles(document: Document, each: (texelsPerMetre: number, areaM2: number) => void): void {
  const p = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], w = [new Float32Array(3), new Float32Array(3), new Float32Array(3)], uv = [[0, 0], [0, 0], [0, 0]];
  for (const node of document.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const world = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      const size = prim.getMaterial()?.getBaseColorTexture()?.getSize(), pos = prim.getAttribute('POSITION'), tex = prim.getAttribute('TEXCOORD_0');
      if (!size || !pos || !tex || prim.getMode() !== 4) continue;
      const index = prim.getIndices(), count = index ? index.getCount() : pos.getCount();
      for (let t = 0; t + 2 < count; t += 3) {
        for (let k = 0; k < 3; k++) {
          const v = index ? index.getScalar(t + k) : t + k;
          pos.getElement(v, p[k]); transformPoint(world, p[k], w[k], 0); tex.getElement(v, uv[k]);
        }
        const ax = w[1][0] - w[0][0], ay = w[1][1] - w[0][1], az = w[1][2] - w[0][2], bx = w[2][0] - w[0][0], by = w[2][1] - w[0][1], bz = w[2][2] - w[0][2];
        const area = Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) / 2;
        const texels = Math.abs((uv[1][0] - uv[0][0]) * (uv[2][1] - uv[0][1]) - (uv[2][0] - uv[0][0]) * (uv[1][1] - uv[0][1])) / 2 * size[0] * size[1];
        if (area > 1e-4 && texels > 0) each(Math.sqrt(texels / area), area);
      }
    }
  }
}

/**
 * Texels per metre over the sparsest `share` of the textured area (the R4-G landmarkTexCap measure): what the screen
 * sees on the least detailed facade. Null without a textured triangle.
 */
export function sparseTexelsPerMetre(document: Document, share = 0.05): number | null {
  const rows: [number, number][] = [];
  forTexturedTriangles(document, (d, a) => rows.push([d, a]));
  if (!rows.length) return null;
  rows.sort((a, b) => a[0] - b[0]);
  const total = rows.reduce((s, r) => s + r[1], 0);
  let acc = 0;
  for (const [d, a] of rows) { acc += a; if (acc >= total * share) return d; }
  return rows.at(-1)![0];
}

const srgbToLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** A texture decoded at a quarter of its size (each sample then averages ~4 x 4 texels), sampled with repeat wrap. */
async function textureSampler(image: Uint8Array, size: [number, number]): Promise<(u: number, v: number) => [number, number, number]> {
  const width = Math.max(1, Math.round(size[0] / 4)), height = Math.max(1, Math.round(size[1] / 4));
  const { data } = await sharp(Buffer.from(image)).resize(width, height, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const lut = Float32Array.from({ length: 256 }, (_, i) => srgbToLinear(i / 255));
  return (u, v) => {
    const x = Math.min(width - 1, Math.floor((((u % 1) + 1) % 1) * width)), y = Math.min(height - 1, Math.floor((((v % 1) + 1) % 1) * height));
    const i = (y * width + x) * 3;
    return [lut[data[i]], lut[data[i + 1]], lut[data[i + 2]]];
  };
}

/** Barycentric sample points over a triangle (centroid, corners pulled in, edge midpoints pulled in). */
const SAMPLE_WEIGHTS = [[1 / 3, 1 / 3, 1 / 3], [0.7, 0.15, 0.15], [0.15, 0.7, 0.15], [0.15, 0.15, 0.7], [0.45, 0.45, 0.1], [0.1, 0.45, 0.45], [0.45, 0.1, 0.45],
  [0.55, 0.3, 0.15], [0.15, 0.55, 0.3], [0.3, 0.15, 0.55], [0.3, 0.55, 0.15], [0.15, 0.3, 0.55], [0.55, 0.15, 0.3]];

export type ColouredFaces = { positions: Float32Array; colours: Float32Array; areas: Float32Array };

/**
 * Every triangle in the scene's space with its linear colour: the base colour factor times the mean of its atlas
 * region (textured), or of its vertex colours (COLOR_0), or the factor alone.
 */
export async function ordinaryFaceColours(document: Document): Promise<ColouredFaces> {
  const positions: number[] = [], colours: number[] = [], areas: number[] = [];
  const samplers = new Map<unknown, (u: number, v: number) => [number, number, number]>();
  const p = [0, 0, 0], w = [new Float32Array(3), new Float32Array(3), new Float32Array(3)], uv = [[0, 0], [0, 0], [0, 0]], c = [[0, 0, 0, 1], [0, 0, 0, 1], [0, 0, 0, 1]];
  for (const node of document.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const world = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      if (prim.getMode() !== 4) continue;
      const material = prim.getMaterial(), factor = material?.getBaseColorFactor() ?? [1, 1, 1, 1];
      if (material?.getAlphaMode() === 'BLEND' && factor[3] < LOD2_MIN_ALPHA) continue;
      const pos = prim.getAttribute('POSITION');
      if (!pos) continue;
      const texture = material?.getBaseColorTexture(), tex = prim.getAttribute('TEXCOORD_0'), colour0 = prim.getAttribute('COLOR_0');
      let sample: ((u: number, v: number) => [number, number, number]) | undefined;
      if (texture && tex && texture.getImage() && texture.getSize()) {
        sample = samplers.get(texture);
        if (!sample) samplers.set(texture, sample = await textureSampler(texture.getImage()!, texture.getSize()!));
      }
      const index = prim.getIndices(), count = index ? index.getCount() : pos.getCount();
      for (let t = 0; t + 2 < count; t += 3) {
        const verts = [0, 1, 2].map(k => index ? index.getScalar(t + k) : t + k);
        verts.forEach((v, k) => { pos.getElement(v, p); transformPoint(world, p, w[k], 0); positions.push(w[k][0], w[k][1], w[k][2]); });
        const ax = w[1][0] - w[0][0], ay = w[1][1] - w[0][1], az = w[1][2] - w[0][2], bx = w[2][0] - w[0][0], by = w[2][1] - w[0][1], bz = w[2][2] - w[0][2];
        areas.push(Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) / 2);
        let rgb = [1, 1, 1];
        if (sample) {
          verts.forEach((v, k) => tex!.getElement(v, uv[k]));
          rgb = [0, 0, 0];
          for (const [a, b, d] of SAMPLE_WEIGHTS) {
            const s = sample(uv[0][0] * a + uv[1][0] * b + uv[2][0] * d, uv[0][1] * a + uv[1][1] * b + uv[2][1] * d);
            for (let k = 0; k < 3; k++) rgb[k] += s[k] / SAMPLE_WEIGHTS.length;
          }
        } else if (colour0) {
          verts.forEach((v, k) => colour0.getElement(v, c[k]));
          rgb = [0, 1, 2].map(k => (c[0][k] + c[1][k] + c[2][k]) / 3);
        }
        colours.push(rgb[0] * factor[0], rgb[1] * factor[1], rgb[2] * factor[2]);
      }
    }
  }
  return { positions: new Float32Array(positions), colours: new Float32Array(colours), areas: new Float32Array(areas) };
}

/**
 * Area-weighted k-means of the face colours into at most `k` (linear RGB), seeded deterministically: the colour with
 * the most area, then repeatedly the face furthest from every centre so far (weighted by area). Returns each face's
 * cluster and the cluster colours.
 */
export function clusterColours(colours: ArrayLike<number>, areas: ArrayLike<number>, k: number, iterations = 12): { cluster: Int32Array; centres: number[][] } {
  const n = areas.length, cluster = new Int32Array(n);
  if (!n) return { cluster, centres: [] };
  const col = (f: number) => [colours[f * 3], colours[f * 3 + 1], colours[f * 3 + 2]];
  const d2 = (a: number[], b: number[]) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  let first = 0;
  for (let f = 1; f < n; f++) if (areas[f] > areas[first]) first = f;
  const centres = [col(first)];
  const nearest = new Float64Array(n).fill(Infinity);
  while (centres.length < k) {
    let best = -1, bestScore = 1e-6;
    for (let f = 0; f < n; f++) {
      nearest[f] = Math.min(nearest[f], d2(col(f), centres.at(-1)!));
      const score = nearest[f] * Math.sqrt(areas[f]);
      if (score > bestScore) { bestScore = score; best = f; }
    }
    if (best < 0) break;
    centres.push(col(best));
  }
  for (let it = 0; it < iterations; it++) {
    const sums = centres.map(() => [0, 0, 0, 0]);
    for (let f = 0; f < n; f++) {
      const c = col(f);
      let best = 0;
      for (let j = 1; j < centres.length; j++) if (d2(c, centres[j]) < d2(c, centres[best])) best = j;
      cluster[f] = best;
      const a = Math.max(areas[f], 1e-6);
      sums[best][0] += c[0] * a; sums[best][1] += c[1] * a; sums[best][2] += c[2] * a; sums[best][3] += a;
    }
    sums.forEach((s, j) => { if (s[3] > 0) centres[j] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
  }
  return { cluster, centres };
}

/** The flat (untextured) stand-in the lod2 bake simplifies: one primitive per colour cluster, positions in scene space. */
export async function ordinaryFlatDocument(source: Document, maxColours = ORDINARY_LOD2_MAX_COLOURS): Promise<Document | null> {
  const faces = await ordinaryFaceColours(source);
  if (!faces.areas.length) return null;
  const { cluster, centres } = clusterColours(faces.colours, faces.areas, maxColours);
  const out = new Document(), buffer = out.createBuffer(), mesh = out.createMesh('flat');
  centres.forEach((centre, j) => {
    const list: number[] = [];
    for (let f = 0; f < cluster.length; f++) if (cluster[f] === j) list.push(f);
    if (!list.length) return;
    const p = new Float32Array(list.length * 9);
    list.forEach((f, i) => p.set(faces.positions.subarray(f * 9, f * 9 + 9), i * 9));
    const material = out.createMaterial(`colour-${j}`).setBaseColorFactor([centre[0], centre[1], centre[2], 1]).setMetallicFactor(0).setRoughnessFactor(1);
    mesh.addPrimitive(out.createPrimitive().setAttribute('POSITION', out.createAccessor().setType('VEC3').setArray(p).setBuffer(buffer)).setMaterial(material));
  });
  out.createScene('flat').addChild(out.createNode('flat').setMesh(mesh));
  return out;
}

/** The catalogue models the ordinary pass covers: own GLB (not a shared recipe mesh), drawn (not shadowed by a landmark). */
export function ordinaryCandidates(rows: readonly OrdinaryRow[]): OrdinaryRow[] {
  return rows.filter(row => !row.instance && !SHADOWED_BY_LANDMARK[row.id]);
}

async function buildOrdinary(io: Io, force: boolean, only: string[] | undefined): Promise<void> {
  const started = Date.now();
  const table = readTable();
  let built = 0, skipped = 0, small = 0, stale = 0, lod1Bytes = 0, lod2Bytes = 0, sourceTextureBytes = 0;
  const rows: string[] = [];
  const write = () => fs.writeFileSync(TABLE, `${JSON.stringify(table, null, 1)}\n`);
  for (const row of ordinaryCandidates((catalogue as unknown as { models: OrdinaryRow[] }).models)) {
    if (only && !only.includes(row.id)) continue;
    const source = path.join(ROOT, 'public', 'canal-drive', row.modelUrl.split('?')[0]);
    if (!fs.existsSync(source)) continue;
    const hash = crypto.createHash('sha256').update(fs.readFileSync(source)).digest('hex');
    if (hash !== row.hash) { stale++; console.warn(`${row.id}: GLB sha256 ${hash.slice(0, 16)} is not the catalogue's ${row.hash.slice(0, 16)}; skipped`); continue; }
    const lod1File = path.join(path.dirname(source), path.basename(lod1Url(source))), lod2File = path.join(path.dirname(source), path.basename(lod2Url(source)));
    const entry = table[row.id];
    if (!force && entry && fs.existsSync(lod1File) && fs.existsSync(lod2File) && lod1IsCurrent(entry as LandmarkLodRecord, hash) && lod2IsCurrent(entry.lod2, hash)) {
      skipped++; lod1Bytes += entry.bytes ?? 0; lod2Bytes += entry.lod2?.bytes ?? 0; continue;
    }
    const document = await io.read(source);
    const atlas = largestImagePx(document);
    if (atlas <= ORDINARY_LOD1_MIN_ATLAS_PX) {
      small++;
      if (isOrdinaryRow(entry)) { delete table[row.id]; for (const f of [lod1File, lod2File]) if (fs.existsSync(f)) fs.unlinkSync(f); write(); }
      continue;
    }
    const sourceTriangles = triangles(document);
    for (const t of document.getRoot().listTextures()) sourceTextureBytes += t.getImage()?.byteLength ?? 0;
    // lod2 first, from the untouched source (its colours come from the full atlas).
    const flat = await ordinaryFlatDocument(document);
    const lod2 = flat ? await bakeLod2(io, row.id, flat, lod2File) : null;
    // lod1: every triangle kept (landmarkLod.ts ORDINARY_LOD1_MAX_TEXTURE_SIZE says why), every image shrunk.
    const lod1Doc = await io.read(source);
    await lod1Doc.transform(
      textureCompress({ encoder: sharp, targetFormat: 'png', resize: [ORDINARY_LOD1_MAX_TEXTURE_SIZE, ORDINARY_LOD1_MAX_TEXTURE_SIZE] }),
      prune(),
      meshopt({ encoder: MeshoptEncoder }),
    );
    const texelsPerMetre = sparseTexelsPerMetre(lod1Doc);
    await io.write(lod1File, lod1Doc);
    const lod1: LandmarkLodRecord = {
      sourceHash: hash, buildVersion: ORDINARY_LOD1_BUILD_VERSION, bytes: fs.statSync(lod1File).size, triangles: triangles(lod1Doc),
      ...(texelsPerMetre ? { texelsPerMetre: Math.round(texelsPerMetre * 100) / 100 } : {}), ordinary: true,
    };
    const next: LandmarkLodEntry = { ...lod1 };
    if (lod2 && lod2 !== 'recipe') next.lod2 = { sourceHash: hash, buildVersion: ORDINARY_LOD2_BUILD_VERSION, bytes: lod2.bytes, triangles: lod2.triangles, ordinary: true };
    else if (fs.existsSync(lod2File)) fs.unlinkSync(lod2File);
    table[row.id] = next; write(); // resumable after each model
    built++; lod1Bytes += lod1.bytes; lod2Bytes += next.lod2?.bytes ?? 0;
    const sizes = lod1Doc.getRoot().listTextures().map(t => t.getSize()?.join('x')).join(',');
    rows.push(`| ${row.id.replace(/^ordinary-/, '')} | ${atlas} | ${sizes} | ${sourceTriangles} | ${lod1.triangles} | ${lod1.texelsPerMetre ?? '-'} | ${fs.statSync(source).size} | ${lod1.bytes} | ${next.lod2?.triangles ?? '-'} | ${next.lod2?.bytes ?? '-'} |`);
  }
  if (rows.length) console.log(['| pand | atlas px | lod1 images | source tris | lod1 tris | lod1 texels/m | GLB B | lod1 B | lod2 tris | lod2 B |', '|---|---|---|---|---|---|---|---|---|---|', ...rows].join('\n'));
  console.log(`ordinary lods: built ${built}, up to date ${skipped}, atlas <= ${ORDINARY_LOD1_MIN_ATLAS_PX} px ${small}, GLB not the catalogue's ${stale}; lod1 ${(lod1Bytes / 1e6).toFixed(2)} MB, lod2 ${(lod2Bytes / 1e6).toFixed(2)} MB; ${((Date.now() - started) / 1000).toFixed(0)} s`);
}

async function main(): Promise<void> {
  const force = process.argv.includes('--force');
  const arg = (name: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const only = arg('only')?.split(',');
  const stage = arg('lod2-out') ? path.resolve(arg('lod2-out')!) : null;
  const ratio = arg('lod2-ratio') ? Number(arg('lod2-ratio')) : undefined;
  const errorM = arg('lod2-error-m') ? Number(arg('lod2-error-m')) : undefined;
  const cap = arg('lod2-cap') ? Number(arg('lod2-cap')) : undefined;
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) as Manifest;
  if (process.argv.includes('--chunks')) { await buildChunkLod2(io, force, only, stage, errorM, cap, ratio); return; }
  if (process.argv.includes('--ordinary')) { await buildOrdinary(io, force, only); return; }
  if (stage) { await buildLod2(io, manifest, true, only, stage, ratio, errorM, cap); return; }
  if (!process.argv.includes('--lod2-only')) await buildLod1(io, manifest, force, only);
  if (!process.argv.includes('--lod1-only')) await buildLod2(io, manifest, force, only, null);
  fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  fs.writeFileSync(TABLE, `${JSON.stringify(lodTable(manifest, readTable()), null, 1)}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) main().catch(error => { console.error(error); process.exit(1); });
