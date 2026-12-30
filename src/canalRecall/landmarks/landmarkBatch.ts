// The landmark batch (lane R4-B #244): every landmark drawn at lod2 in one draw.
//
// From the air the landmarks were 1,327 of 1,654 desktop draws (R3-F #241): ~8 meshes per model, one per material.
// A lod2 (landmarkLod.ts) is one geometry with its colours in COLOR_0, so all lod2 models can share one material and
// one THREE.BatchedMesh: a geometry per model, an instance per model with its placement matrix, per-instance
// visibility and frustum culling, drawn with one multi-draw call. One batch per material key (the depth fade's
// landmark opt-out is a material with fog off, so 'fade' and 'noFade' are two batches, two draws at most).
//
// Precision: the landmark root is Mercator space (a metre is ~4e-8 units, Amsterdam sits at x ~0.51). Instance
// matrices live in a float32 texture, where 0.51 has 6e-8 steps, i.e. 1.5 m. So each batch is placed at an `origin`
// (a model's anchor) and its instance matrices are stored relative to it: 10 km from the origin is 4e-4, with
// sub-millimetre float32 steps. The subtraction happens in float64 here.
//
// The JS adapter (signature-landmarks-source.js) only calls add / remove / setMatrix / setVisible / setDepthBias.

import {concatPandRanges} from '../streetChunks/mergeRanges.ts';
import {ensureGeometryBounds, pageFastBounds, positionsOf} from '../rendererShared/fastBounds.ts';
import {isDepthFadeOptOut} from '../look/depthFade.ts';

export interface BatchStats {
  batches: number;
  instances: number;
  visible: number;
  vertexCapacity: number;
  indexCapacity: number;
  verticesUsed: number;
  indicesUsed: number;
  /** Times a batch's buffers were reallocated larger (setGeometrySize) or its instance texture grown. */
  reallocations: number;
  /** Times a batch was compacted (optimize) to reuse removed models' space. */
  compactions: number;
}

export interface LandmarkBatchOptions {
  /** The parent the batches join (the landmark root: Mercator space). */
  parent: any;
  /** Batch origin in the parent's space; instance matrices are stored relative to it. */
  origin: readonly [number, number, number];
  /** The material for a key (one per batch). */
  material(key: string): any;
  /** Called once per new batch mesh (shadows, precompile). */
  configure?(mesh: any, key: string): void;
  /** First reservation; grows by reallocation (sized from modelLods.json lod2 totals for the resident cap). */
  initialInstances?: number;
  initialVertices?: number;
  initialIndices?: number;
  /** Growth multiplier on reallocation (default 1.5). */
  growthFactor?: number;
  /**
   * Negate Y on the batch mesh (`scale(1, -1, 1)`) and pre-negate row 1 on stored instance matrices so
   * `worldFromMercator * batch.matrix` has positive determinant (CCW front faces for single-sided city-look meshes).
   */
  flipY?: boolean;
  /** Free and drop a sub-batch as soon as its last instance is removed. */
  disposeEmpty?: boolean;
  /** Compact and shrink a sub-batch's GPU buffers when removals leave unused capacity. */
  shrinkOnRemove?: boolean;
  /**
   * Quantize Float32 positions to normalized Int16 (`6 B/vertex` instead of `12 B/vertex`, <1 mm precision on building
   * meshes) with an isotropic uniform scale baked into each instance matrix so normals, cityBatchScale and box UVs stay exact.
   */
  quantizePositions?: boolean;
}

interface GeometryRef { geometryId: number; refs: number; vertices: number; indices: number; posScale: number }
interface Slot { key: string; geometry: any; geometryId: number; instanceId: number; posScale: number; visible: boolean }
interface Batch { mesh: any; instances: number; vertices: number; indices: number; configured: boolean; geometries: Map<any, GeometryRef> }

/** Room a batch needs for `vertices`/`indices` more: grow to `factor`x what is then live, at least `factor`x today. */
export function grownCapacity(current: number, live: number, need: number, factor = 1.5): number {
  return Math.max(Math.ceil((live + need) * factor), Math.ceil(current * factor));
}

/**
 * Clamp any non-interleaved attribute array that is longer than `count * itemSize` to a subarray view of its live
 * elements. `THREE.BatchedMesh` copies with `target.array.set(src.array, offset)` without slicing, which throws
 * `RangeError: offset is out of bounds` when an attribute's backing TypedArray has spare trailing capacity.
 */
export function clampGeometryAttributes(geometry: any): void {
  if (!geometry?.attributes) return;
  for (const name of Object.keys(geometry.attributes)) {
    const a = geometry.attributes[name];
    if (!a || a.isInterleavedBufferAttribute || !a.array?.subarray) continue;
    const used = a.count * a.itemSize;
    if (a.array.length > used) a.array = a.array.subarray(0, used);
  }
  const idx = geometry.getIndex?.();
  if (idx && !idx.isInterleavedBufferAttribute && idx.array?.subarray && idx.array.length > idx.count) {
    idx.array = idx.array.subarray(0, idx.count);
  }
}

export class LandmarkBatch {
  private readonly THREE: any;
  private readonly o: Required<Omit<LandmarkBatchOptions, 'configure'>> & Pick<LandmarkBatchOptions, 'configure'>;
  private readonly batches = new Map<string, Batch>();
  private readonly slots = new Map<string, Slot>();
  private readonly scratch: any;
  private depthBias = 0;
  private reallocations = 0;
  private compactions = 0;

  constructor(THREE: any, options: LandmarkBatchOptions) {
    this.THREE = THREE;
    this.o = {
      initialInstances: 64,
      initialVertices: 65_536,
      initialIndices: 131_072,
      growthFactor: 1.5,
      flipY: false,
      disposeEmpty: false,
      shrinkOnRemove: false,
      quantizePositions: false,
      ...options,
    };
    this.scratch = new THREE.Matrix4();
  }

  has(id: string): boolean { return this.slots.has(id); }
  /** The geometry a model was added with (the adapter re-adds when its level's geometry changes). */
  geometryOf(id: string): any { return this.slots.get(id)?.geometry ?? null; }
  get size(): number { return this.slots.size; }
  /** The batch meshes, one per key in use. */
  meshes(): any[] { return [...this.batches.values()].map(b => b.mesh); }

  /**
   * Add (or re-add) a model: its one geometry and its matrix in the parent's space. A model already in the batch with
   * the same geometry and key only takes the new matrix. Returns false when the geometry does not fit the batch's
   * attribute layout (the adapter then draws the model's own mesh).
   */
  add(id: string, key: string, geometry: any, matrixInParent: any): boolean {
    const had = this.slots.get(id);
    if (had && had.geometry === geometry && had.key === key) { this.setMatrix(id, matrixInParent); return true; }
    if (had) this.remove(id);
    const pos = geometry?.getAttribute?.('position');
    if (!pos || !pos.array?.length) return false;
    clampGeometryAttributes(geometry);
    if (!geometry.boundingSphere) {
      if (!pageFastBounds() || !ensureGeometryBounds(this.THREE, geometry)) geometry.computeBoundingSphere?.();
    }
    const vertices = pos.count, indices = geometry.getIndex()?.count ?? 0;
    let batch = this.batches.get(key);
    let geomRef = batch?.geometries.get(geometry);
    if (!geomRef) {
      const prepared = this.prepareGeometry(geometry);
      batch ??= this.batchFor(key, prepared.geometry);
      if (!this.compatible(batch.mesh, prepared.geometry)) return false;
      this.ensureRoom(batch, vertices, indices);
      const geometryId = batch.mesh.addGeometry(prepared.geometry);
      geomRef = { geometryId, refs: 0, vertices, indices, posScale: prepared.posScale };
      batch.geometries.set(geometry, geomRef);
      batch.vertices += vertices;
      batch.indices += indices;
    }
    if (batch!.mesh.instanceCount >= batch!.mesh.maxInstanceCount) {
      batch!.mesh.setInstanceCount(Math.max(batch!.mesh.maxInstanceCount * 2, 16));
      this.reallocations++;
    }
    const instanceId = batch!.mesh.addInstance(geomRef.geometryId);
    geomRef.refs++;
    batch!.instances++;
    this.slots.set(id, { key, geometry, geometryId: geomRef.geometryId, instanceId, posScale: geomRef.posScale, visible: true });
    this.setMatrix(id, matrixInParent);
    if (!batch!.configured) { batch!.configured = true; this.o.configure?.(batch!.mesh, key); }
    return true;
  }

  /**
   * Re-upload an enrolled slot's geometry in place (street-chunk per-pand ground lift or brick-foot drape) when it is
   * unshared and its vertex and index counts still fit its reserved range; falls back to remove + add otherwise.
   */
  updateGeometry(id: string, geometry?: any): boolean {
    const slot = this.slots.get(id);
    if (!slot) return false;
    const next = geometry ?? slot.geometry;
    const pos = next?.getAttribute?.('position');
    if (!pos || !pos.array?.length) return false;
    clampGeometryAttributes(next);
    if (!next.boundingSphere) {
      if (!pageFastBounds() || !ensureGeometryBounds(this.THREE, next)) next.computeBoundingSphere?.();
    }
    const batch = this.batches.get(slot.key);
    if (!batch) return false;
    const saved = new this.THREE.Matrix4();
    batch.mesh.getMatrixAt(slot.instanceId, saved);
    const matrixInParent = new this.THREE.Matrix4().multiplyMatrices(batch.mesh.matrix, saved);
    if (slot.posScale !== 1) {
      const inv = 1 / slot.posScale, me = matrixInParent.elements;
      me[0] *= inv; me[1] *= inv; me[2] *= inv;
      me[4] *= inv; me[5] *= inv; me[6] *= inv;
      me[8] *= inv; me[9] *= inv; me[10] *= inv;
    }
    const prepared = this.prepareGeometry(next);
    if (!this.compatible(batch.mesh, prepared.geometry)) return false;
    const vertices = pos.count, indices = next.getIndex()?.count ?? 0;
    const geomRef = batch.geometries.get(slot.geometry);
    if (next === slot.geometry && geomRef && geomRef.refs === 1 && vertices <= geomRef.vertices && indices <= geomRef.indices) {
      batch.mesh.setGeometryAt(slot.geometryId, prepared.geometry);
      batch.vertices += vertices - geomRef.vertices;
      batch.indices += indices - geomRef.indices;
      geomRef.vertices = vertices;
      geomRef.indices = indices;
      geomRef.posScale = prepared.posScale;
      slot.posScale = prepared.posScale;
      this.setMatrix(id, matrixInParent);
      return true;
    }
    const wasVisible = slot.visible, key = slot.key;
    this.remove(id);
    const ok = this.add(id, key, next, matrixInParent);
    if (ok && !wasVisible) this.setVisible(id, false);
    return ok;
  }

  /** Take a model out (its level changed, it was evicted, or the card lights it). */
  remove(id: string): boolean {
    const slot = this.slots.get(id);
    if (!slot) return false;
    const batch = this.batches.get(slot.key)!;
    batch.mesh.deleteInstance(slot.instanceId);
    batch.instances--;
    const geomRef = batch.geometries.get(slot.geometry);
    if (geomRef && --geomRef.refs <= 0) {
      batch.mesh.deleteGeometry(geomRef.geometryId);
      batch.vertices -= geomRef.vertices;
      batch.indices -= geomRef.indices;
      batch.geometries.delete(slot.geometry);
    }
    this.slots.delete(id);
    if (batch.instances <= 0 && this.o.disposeEmpty) {
      batch.mesh.parent?.remove(batch.mesh);
      batch.mesh.dispose();
      batch.mesh.material?.dispose?.();
      this.batches.delete(slot.key);
    } else if (this.o.shrinkOnRemove && batch.vertices > 0) {
      const maxV = batch.mesh._maxVertexCount ?? 0, maxI = batch.mesh._maxIndexCount ?? 0;
      if (maxV - batch.vertices > 2_048 && batch.vertices < maxV * 0.94) {
        batch.mesh.optimize();
        this.compactions++;
        const nextV = Math.max(this.o.initialVertices, batch.vertices, Math.ceil(batch.vertices * this.o.growthFactor));
        const nextI = Math.max(this.o.initialIndices, batch.indices, Math.ceil(batch.indices * this.o.growthFactor));
        if (nextV < maxV || (maxI > 0 && nextI < maxI)) {
          batch.mesh.setGeometrySize(nextV, Math.max(nextI, maxI > 0 ? 1 : 0));
          this.reallocations++;
        }
      }
    }
    return true;
  }

  setMatrix(id: string, matrixInParent: any): void {
    const slot = this.slots.get(id);
    if (!slot) return;
    const m = this.scratch.copy(matrixInParent), e = m.elements, [ox, oy, oz] = this.o.origin;
    const s = slot.posScale;
    if (s !== 1) {
      e[0] *= s; e[1] *= s; e[2] *= s;
      e[4] *= s; e[5] *= s; e[6] *= s;
      e[8] *= s; e[9] *= s; e[10] *= s;
    }
    // T(-origin) * M: an affine M's translation column, in float64, before the float32 texture.
    e[12] -= ox * e[15]; e[13] -= oy * e[15]; e[14] -= oz * e[15];
    if (this.o.flipY) {
      // S(1, -1, 1) * T(-origin) * M: exact IEEE-754 sign-bit flip on row 1 so batch.matrix * m === M.
      e[1] = -e[1]; e[5] = -e[5]; e[9] = -e[9]; e[13] = -e[13];
    }
    this.batches.get(slot.key)!.mesh.setMatrixAt(slot.instanceId, m);
  }

  setVisible(id: string, visible: boolean): void {
    const slot = this.slots.get(id);
    if (!slot || slot.visible === visible) return;
    slot.visible = visible;
    this.batches.get(slot.key)!.mesh.setVisibleAt(slot.instanceId, visible);
  }

  /** The suppression depth bias (signature-landmarks-source.js `_applySuppression`), as the per-model materials take it. */
  setDepthBias(bias: number): void {
    if (bias === this.depthBias) return; // every arrival asks again; a material marked changed is looked up anew
    this.depthBias = bias;
    for (const batch of this.batches.values()) this.applyDepthBias(batch.mesh.material);
  }

  stats(): BatchStats {
    let vertexCapacity = 0, indexCapacity = 0, verticesUsed = 0, indicesUsed = 0;
    for (const b of this.batches.values()) {
      vertexCapacity += b.mesh._maxVertexCount ?? 0; indexCapacity += b.mesh._maxIndexCount ?? 0;
      verticesUsed += b.vertices; indicesUsed += b.indices;
    }
    let visible = 0;
    for (const s of this.slots.values()) if (s.visible) visible++;
    return { batches: this.batches.size, instances: this.slots.size, visible, vertexCapacity, indexCapacity, verticesUsed, indicesUsed,
      reallocations: this.reallocations, compactions: this.compactions };
  }

  dispose(): void {
    for (const batch of this.batches.values()) {
      batch.mesh.parent?.remove(batch.mesh);
      batch.mesh.dispose();
      batch.mesh.material?.dispose?.();
    }
    this.batches.clear();
    this.slots.clear();
  }

  private prepareGeometry(geometry: any): { geometry: any; posScale: number } {
    if (!this.o.quantizePositions) return { geometry, posScale: 1 };
    const pos = geometry.getAttribute('position');
    if (!pos || pos.itemSize !== 3 || (pos.array instanceof Int16Array && pos.normalized)) return { geometry, posScale: 1 };
    if (!(pos.array instanceof Float32Array) || pos.normalized) return { geometry, posScale: 1 };
    if (!geometry.boundingBox) {
      if (!pageFastBounds() || !ensureGeometryBounds(this.THREE, geometry)) geometry.computeBoundingBox?.();
    }
    const bb = geometry.boundingBox;
    const src = pos.array as Float32Array, n = pos.count * 3;
    let maxAbs = 1e-4;
    if (bb) {
      maxAbs = Math.max(Math.abs(bb.min.x), Math.abs(bb.max.x), Math.abs(bb.min.y), Math.abs(bb.max.y), Math.abs(bb.min.z), Math.abs(bb.max.z), 1e-4);
    } else {
      for (let i = 0; i < n; i++) { const a = Math.abs(src[i]); if (a > maxAbs) maxAbs = a; }
    }
    const q = new Int16Array(n), inv = 32767 / maxAbs;
    for (let i = 0; i < n; i++) {
      const v = Math.round(src[i] * inv);
      q[i] = v > 32767 ? 32767 : v < -32767 ? -32767 : v;
    }
    const THREE = this.THREE;
    const wrapped = new THREE.BufferGeometry();
    for (const name of Object.keys(geometry.attributes)) {
      if (name === 'position') wrapped.setAttribute('position', new THREE.BufferAttribute(q, 3, true));
      else wrapped.setAttribute(name, geometry.attributes[name]);
    }
    const idx = geometry.getIndex?.();
    if (idx) wrapped.setIndex(idx);
    if (geometry.boundingSphere) {
      wrapped.boundingSphere = new THREE.Sphere(
        geometry.boundingSphere.center.clone().multiplyScalar(1 / maxAbs),
        geometry.boundingSphere.radius / maxAbs,
      );
    } else {
      wrapped.computeBoundingSphere?.();
    }
    return { geometry: wrapped, posScale: maxAbs };
  }

  private batchFor(key: string, geometry: any): Batch {
    let batch = this.batches.get(key);
    if (batch) return batch;
    const THREE = this.THREE;
    const index = geometry.getIndex();
    const vertices = Math.max(this.o.initialVertices, geometry.getAttribute('position').count);
    const indices = Math.max(this.o.initialIndices, index?.count ?? 0);
    const material = this.o.material(key);
    this.applyDepthBias(material);
    const mesh = new THREE.BatchedMesh(this.o.initialInstances, vertices, indices, material);
    mesh.name = `landmark-batch ${key}`;
    mesh.position.set(this.o.origin[0], this.o.origin[1], this.o.origin[2]);
    if (this.o.flipY) mesh.scale.set(1, -1, 1);
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
    // Instances are culled one by one; the batch's own bounds would need recomputing on every add.
    mesh.frustumCulled = false;
    mesh.perObjectFrustumCulled = true;
    this.o.parent.add(mesh);
    batch = { mesh, instances: 0, vertices: 0, indices: 0, configured: false, geometries: new Map() };
    this.batches.set(key, batch);
    return batch;
  }

  /** BatchedMesh needs one attribute layout (names, item sizes, normalisation, index or not) for every geometry. */
  private compatible(mesh: any, geometry: any): boolean {
    const own = mesh.geometry;
    if (!own.getAttribute('position')) return true; // first geometry sets the layout
    if (!!own.getIndex() !== !!geometry.getIndex()) return false;
    const names = Object.keys(own.attributes);
    if (names.length !== Object.keys(geometry.attributes).length) return false;
    for (const name of names) {
      const a = own.getAttribute(name), b = geometry.getAttribute(name);
      if (!b || a.itemSize !== b.itemSize || a.normalized !== b.normalized || a.array.constructor !== b.array.constructor) return false;
    }
    return true;
  }

  private ensureRoom(batch: Batch, vertices: number, indices: number): void {
    const mesh = batch.mesh;
    if (!mesh.geometry.getAttribute('position')) return; // the first addGeometry allocates at the constructor's size
    if (mesh.unusedVertexCount >= vertices && mesh.unusedIndexCount >= indices) return;
    const maxV = mesh._maxVertexCount, maxI = mesh._maxIndexCount;
    // Removed models leave holes until a compaction; compact first when what is live would fit.
    if (batch.vertices + vertices <= maxV && batch.indices + indices <= maxI) {
      mesh.optimize();
      this.compactions++;
      if (mesh.unusedVertexCount >= vertices && mesh.unusedIndexCount >= indices) return;
    } else {
      mesh.optimize();
      this.compactions++;
    }
    mesh.setGeometrySize(grownCapacity(maxV, batch.vertices, vertices, this.o.growthFactor), grownCapacity(maxI, batch.indices, indices, this.o.growthFactor));
    this.reallocations++;
  }

  private applyDepthBias(material: any): void {
    if (!material) return;
    material.polygonOffset = this.depthBias !== 0;
    material.polygonOffsetFactor = 0;
    material.polygonOffsetUnits = this.depthBias * 4096;
    material.needsUpdate = true;
  }
}

/** Material properties that decide a Lambert landmark mesh's look apart from its colour (the merge's group key). */
const LOOK_KEYS = ['type', 'side', 'shadowSide', 'transparent', 'opacity', 'alphaTest', 'depthWrite', 'depthTest', 'fog', 'flatShading',
  'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'visible', 'toneMapped', 'wireframe'] as const;

function lookKey(THREE: any, material: any): string | null {
  if (!material || material.type !== 'MeshLambertMaterial' || material.vertexColors) return null;
  for (const k of ['map', 'alphaMap', 'aoMap', 'lightMap', 'emissiveMap', 'bumpMap', 'normalMap']) if (material[k]) return null;
  // A shader hook (city look, highlight passes) is per material: leave those meshes alone.
  if (material.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return null;
  return JSON.stringify([...LOOK_KEYS.map(k => material[k] ?? null), material.emissive?.getHex?.() ?? 0, material.emissiveIntensity ?? 1,
    Object.keys(material.userData ?? {}).sort().filter(k => typeof material.userData[k] === 'boolean' && material.userData[k])]);
}

/**
 * `?landmarkMergeLod1=1` (lane R4-B #244 step 5, a prototype): a lod1 keeps the full model's ~8 materials, so ~8 draws.
 * Merge every plain Lambert mesh of a level into one mesh per look (same material apart from colour), the colour
 * moved into a `color` attribute: identical shading by construction (Lambert multiplies the material colour, now
 * white, by the vertex colour), one draw per look (one, or two with glass's sky tint). Positions and normals come out
 * float32 in the root's space; only the vertices a mesh's triangles use are copied. Returns meshes before and after.
 */
export function mergeLevelByLook(THREE: any, root: any, options: { single?: boolean } = {}): { before: number; after: number } {
  const groups = new Map<string, any[]>();
  let before = 0;
  root.updateMatrixWorld(true);
  const rootInverse = new THREE.Matrix4().copy(root.matrixWorld).invert();
  root.traverse((child: any) => {
    if (!child.isMesh) return;
    before++;
    if (child.isInstancedMesh || child.isSkinnedMesh || child.isBatchedMesh || Array.isArray(child.material)) return;
    const g = child.geometry;
    if (!g?.attributes?.position || !g.attributes.normal || g.morphAttributes?.position?.length || g.attributes.color) return;
    const key = lookKey(THREE, child.material);
    if (!key) return;
    let list = groups.get(key);
    if (!list) groups.set(key, list = []);
    list.push(child);
  });
  let after = before;
  for (const meshes of groups.values()) {
    // `single` (a lod2 for the batch): a lone mesh is rewritten too, so every plain look ends vertex-coloured.
    if (meshes.length < (options.single ? 1 : 2)) continue;
    const used = meshes.map(m => usedVertices(m.geometry));
    let vertices = 0, indices = 0;
    for (const u of used) { vertices += u.vertices.length; indices += u.index.length; }
    const position = new Float32Array(vertices * 3), normal = new Float32Array(vertices * 3), color = new Float32Array(vertices * 3);
    const index = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
    const v = new THREE.Vector3(), matrix = new THREE.Matrix4(), normalMatrix = new THREE.Matrix3();
    let vo = 0, io = 0;
    meshes.forEach((m, k) => {
      const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, c = m.material.color, u = used[k];
      matrix.multiplyMatrices(rootInverse, m.matrixWorld);
      normalMatrix.getNormalMatrix(matrix);
      u.vertices.forEach((src, i) => {
        v.fromBufferAttribute(p, src).applyMatrix4(matrix); v.toArray(position, (vo + i) * 3);
        v.fromBufferAttribute(n, src).applyMatrix3(normalMatrix).normalize(); v.toArray(normal, (vo + i) * 3);
        color[(vo + i) * 3] = c.r; color[(vo + i) * 3 + 1] = c.g; color[(vo + i) * 3 + 2] = c.b;
      });
      for (let i = 0; i < u.index.length; i++) index[io + i] = vo + u.index[i];
      io += u.index.length; vo += u.vertices.length;
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(color, 3));
    geometry.setIndex(new THREE.BufferAttribute(index, 1));
    const material = meshes[0].material.clone();
    material.color.setRGB(1, 1, 1);
    material.vertexColors = true;
    material.userData = { ...meshes[0].material.userData, landmarkMergedLook: true };
    const merged = new THREE.Mesh(geometry, material);
    merged.name = `merged ${meshes.length}`;
    merged.castShadow = meshes.some(m => m.castShadow); merged.receiveShadow = meshes.some(m => m.receiveShadow);
    root.add(merged);
    for (const m of meshes) {
      m.parent?.remove(m);
      m.geometry.dispose();
      m.material.dispose();
    }
    after -= meshes.length - 1;
  }
  return { before, after };
}

/**
 * The vertices a geometry's triangles use, in first-use order, and its index list renumbered onto them. A lod2's
 * primitives share one vertex stream (build-landmark-lods.ts shareVertexStreams), so each mesh draws only part of it.
 */
export function usedVertices(geometry: any): { vertices: number[]; index: number[] } {
  const count = geometry.getAttribute('position').count, idx = geometry.getIndex();
  const map = new Int32Array(count).fill(-1), vertices: number[] = [], index: number[] = [];
  const n = idx ? idx.count : count;
  for (let i = 0; i < n; i++) {
    const src = idx ? idx.getX(i) : i;
    if (map[src] < 0) { map[src] = vertices.length; vertices.push(src); }
    index.push(map[src]);
  }
  return { vertices, index };
}

/** Attribute layouts two geometries must agree on to be concatenated (names, item sizes, array types, normalisation). */
function layoutOf(geometry: any): string {
  return Object.keys(geometry.attributes).sort().map(name => {
    const a = geometry.getAttribute(name);
    return name === 'position' || name === 'normal' ? `${name}:${a.itemSize}` : `${name}:${a.itemSize}:${a.normalized}:${a.isInterleavedBufferAttribute ? 'i' : a.array.constructor.name}`;
  }).join(',');
}

/**
 * A lod2 under the city look (lane R4-B #244): the look (look/cityLook.ts) gave each of its per-material meshes a
 * shared city material and `layer`/`tint` attributes. Merge the meshes that share a material object into one mesh
 * (position and normal moved into `root`'s frame as float32, the other attributes copied), so a lod2 is one mesh per
 * city material (one or two) and joins the batch as such. Materials are kept (they are shared), geometries freed.
 */
export function mergeLevelByMaterial(THREE: any, root: any): { before: number; after: number } {
  const groups = new Map<any, any[]>();
  let before = 0;
  root.updateMatrixWorld(true);
  const rootInverse = new THREE.Matrix4().copy(root.matrixWorld).invert();
  root.traverse((child: any) => {
    if (!child.isMesh) return;
    before++;
    if (child.isInstancedMesh || child.isSkinnedMesh || child.isBatchedMesh || Array.isArray(child.material) || !child.material) return;
    const g = child.geometry;
    if (!g?.attributes?.position || !g.attributes.normal || g.morphAttributes?.position?.length) return;
    let list = groups.get(child.material);
    if (!list) groups.set(child.material, list = []);
    list.push(child);
  });
  let after = before;
  for (const [material, all] of groups) {
    // One layout per merged mesh; a stray layout keeps its own mesh.
    const layout = layoutOf(all[0].geometry), meshes = all.filter(m => layoutOf(m.geometry) === layout);
    if (meshes.length < 2 && !meshes[0].geometry.getIndex()) continue;
    const used = meshes.map(m => usedVertices(m.geometry));
    let vertices = 0, indices = 0;
    for (const u of used) { vertices += u.vertices.length; indices += u.index.length; }
    if (meshes.length < 2 && vertices === meshes[0].geometry.getAttribute('position').count) continue;
    const first = meshes[0].geometry, names = Object.keys(first.attributes);
    const out: Record<string, any> = {};
    for (const name of names) {
      const a = first.getAttribute(name);
      out[name] = name === 'position' || name === 'normal' ? new Float32Array(vertices * 3) : new a.array.constructor(vertices * a.itemSize);
    }
    const index = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
    const v = new THREE.Vector3(), matrix = new THREE.Matrix4(), normalMatrix = new THREE.Matrix3();
    let vo = 0, io = 0;
    meshes.forEach((m, k) => {
      const g = m.geometry, u = used[k];
      matrix.multiplyMatrices(rootInverse, m.matrixWorld);
      normalMatrix.getNormalMatrix(matrix);
      for (const name of names) {
        const a = g.getAttribute(name), dst = out[name];
        if (name === 'position') u.vertices.forEach((src, i) => { v.fromBufferAttribute(a, src).applyMatrix4(matrix); v.toArray(dst, (vo + i) * 3); });
        else if (name === 'normal') u.vertices.forEach((src, i) => { v.fromBufferAttribute(a, src).applyMatrix3(normalMatrix).normalize(); v.toArray(dst, (vo + i) * 3); });
        else {
          const size = a.itemSize;
          u.vertices.forEach((src, i) => { for (let c = 0; c < size; c++) dst[(vo + i) * size + c] = a.isInterleavedBufferAttribute ? a.data.array[src * a.data.stride + a.offset + c] : a.array[src * size + c]; });
        }
      }
      for (let i = 0; i < u.index.length; i++) index[io + i] = vo + u.index[i];
      io += u.index.length; vo += u.vertices.length;
    });
    const geometry = new THREE.BufferGeometry();
    for (const name of names) {
      const a = first.getAttribute(name);
      geometry.setAttribute(name, name === 'position' || name === 'normal' ? new THREE.BufferAttribute(out[name], 3) : new THREE.BufferAttribute(out[name], a.itemSize, a.normalized));
    }
    geometry.setIndex(new THREE.BufferAttribute(index, 1));
    // A street chunk's lod2 (lane R4-C #245): the parts' pand ranges, re-based onto the merged triangle order.
    const ranges = concatPandRanges(meshes.map((m, k) => ({ ranges: m.geometry.userData?.pandRanges, triangles: used[k].index.length / 3 })));
    if (ranges) geometry.userData.pandRanges = ranges;
    const merged = new THREE.Mesh(geometry, material);
    merged.name = `merged ${meshes.length}`;
    merged.castShadow = meshes.some(m => m.castShadow); merged.receiveShadow = meshes.some(m => m.receiveShadow);
    merged.userData = { ...meshes[0].userData };
    root.add(merged);
    const freed = new Set<any>();
    for (const m of meshes) { m.parent?.remove(m); freed.add(m.geometry); }
    for (const g of freed) g.dispose();
    after -= meshes.length - 1;
  }
  return { before, after };
}

/**
 * A material for a batch of meshes that drew with `source`: the same program inputs (defines, shared uniforms, hooks)
 * with the city look's own model-matrix terms made batching-aware. three.js applies `batchingMatrix` in its own
 * chunks; the city look's box UV scale (`length(modelMatrix[0].xyz)`) and fade distance (`modelViewMatrix *
 * position`) read the model matrix directly, which in a BatchedMesh is the batch's, not the instance's.
 */
export function batchingMaterial(THREE: any, source: any): any {
  const material = source.clone();
  material.defines = { ...(source.defines ?? {}) };
  if ((source as any).uniforms) (material as any).uniforms = (source as any).uniforms;
  if (source.defaultAttributeValues) material.defaultAttributeValues = { ...source.defaultAttributeValues };
  material.userData = { ...source.userData, landmarkBatch: true };
  const hook = source.onBeforeCompile, key = source.customProgramCacheKey?.bind(source);
  material.onBeforeCompile = (shader: any, renderer: any) => {
    hook.call(source, shader, renderer);
    shader.vertexShader = batchingAware(shader.vertexShader);
  };
  material.customProgramCacheKey = () => `${key ? key() : ''}|landmark-batch`;
  return material;
}

/** The city look's direct model-matrix terms, rewritten to include the instance's batching matrix. */
export function batchingAware(vertexShader: string): string {
  return vertexShader
    .replace(/length\(modelMatrix\[0\]\.xyz\)/g, 'cityBatchScale')
    .replace(/modelMatrix \* vec4\(/g, 'cityBatchModel * vec4(')
    .replace(/modelViewMatrix \* vec4\(/g, 'cityBatchModelView * vec4(')
    .replace('#include <begin_vertex>', `#ifdef USE_BATCHING
  mat4 cityBatchModel = modelMatrix * batchingMatrix;
  float cityBatchScale = length((modelMatrix * batchingMatrix)[0].xyz);
  mat4 cityBatchModelView = modelViewMatrix * batchingMatrix;
#else
  mat4 cityBatchModel = modelMatrix;
  float cityBatchScale = length(modelMatrix[0].xyz);
  mat4 cityBatchModelView = modelViewMatrix;
#endif
#include <begin_vertex>`);
}

/**
 * Exact `BatchedMesh` attribute layout signature for near (`full` / `lod1`) multi-draw batching: index presence plus
 * sorted attribute names, item sizes, normalisation flags and TypedArray constructors. Null when any attribute is
 * interleaved or empty (a `BatchedMesh` requires non-interleaved TypedArrays).
 */
export function batchAttributeLayout(geometry: any, quantizePositions = false): string | null {
  if (!geometry?.attributes?.position) return null;
  const idx = geometry.getIndex?.();
  if (idx && (idx.isInterleavedBufferAttribute || !idx.array || idx.array.length < idx.count)) return null;
  const names = Object.keys(geometry.attributes).sort();
  const parts: string[] = [idx ? 'i' : 'n'];
  for (const name of names) {
    const a = geometry.attributes[name];
    if (!a || a.isInterleavedBufferAttribute || !a.array || a.array.length < a.count * a.itemSize) return null;
    if (quantizePositions && name === 'position' && a.itemSize === 3 && ((a.array instanceof Float32Array && !a.normalized) || (a.array instanceof Int16Array && a.normalized))) {
      parts.push('position:3:1:Int16Array');
    } else {
      parts.push(`${name}:${a.itemSize}:${a.normalized ? 1 : 0}:${a.array.constructor.name}`);
    }
  }
  return parts.join('|');
}

const CUSTOM_TEXTURE_MAPS = ['map', 'alphaMap', 'aoMap', 'lightMap', 'emissiveMap', 'bumpMap', 'normalMap', 'displacementMap'] as const;

/**
 * Whether a `full` or `lod1` mesh under `root` can join `NearLandmarkBatch`: a static, non-interleaved, single-material
 * opaque shared city-look mesh with no custom per-model texture maps, morphs, skinning, groups, partial drawRange or
 * child objects, and visible in its local hierarchy (or hidden solely because it is already in `NearLandmarkBatch`).
 */
export function isNearBatchEligibleMesh(mesh: any, root?: any): boolean {
  if (!mesh?.isMesh || mesh.isInstancedMesh || mesh.isSkinnedMesh || mesh.isBatchedMesh) return false;
  if (mesh.children?.length || mesh.userData?.animated || mesh.customDepthMaterial) return false;
  if (!mesh.visible && mesh.userData?.batchedInNear !== true) return false;
  if (root) {
    for (let p = mesh.parent; p && p !== root.parent; p = p.parent) {
      if (p.visible === false || p.userData?.animated) return false;
      if (p === root) break;
    }
  }
  const g = mesh.geometry;
  if (!g?.attributes?.position || !g.attributes.position.count) return false;
  if (g.morphAttributes && Object.keys(g.morphAttributes).some(k => g.morphAttributes[k]?.length)) return false;
  if (g.groups?.length) return false;
  if (g.drawRange && (g.drawRange.start !== 0 || Number.isFinite(g.drawRange.count))) return false;
  if (!batchAttributeLayout(g)) return false;
  const mat = mesh.material;
  if (!mat || Array.isArray(mat) || mat.visible === false || mat.wireframe) return false;
  if (mat.transparent || (mat.opacity ?? 1) < 1 || mat.depthWrite === false) return false;
  if (!mat.userData?.cityLook || mat.userData?.cityVariant?.highlight || mat.userData?.cityVariant?.dim) return false;
  for (const k of CUSTOM_TEXTURE_MAPS) if (mat[k]) return false;
  return true;
}

export interface NearBatchKeyInfo {
  key: string;
  material: any;
  attributeLayout: string;
  castShadow: boolean;
  receiveShadow: boolean;
  depthFadeOptOut: boolean;
  renderOrder: number;
}

/**
 * Key a near/lod1 city-look mesh by `(material, attributeLayout, castShadow, receiveShadow, depthFadeOptOut, renderOrder)`
 * so each `THREE.BatchedMesh` draws a uniform material, attribute layout and shadow state. When `shadowsEnabled` is false
 * (touch devices with shadow maps off), shadow flags collapse to false so `c0` and `c1` share one batch.
 */
export function nearBatchKeyOf(mesh: any, root?: any, shadowsEnabled = true, quantizePositions = false): NearBatchKeyInfo | null {
  if (!isNearBatchEligibleMesh(mesh, root)) return null;
  const attributeLayout = batchAttributeLayout(mesh.geometry, quantizePositions);
  if (!attributeLayout) return null;
  const material = mesh.material;
  const castShadow = shadowsEnabled && !!mesh.castShadow;
  const receiveShadow = shadowsEnabled && !!mesh.receiveShadow;
  const depthFadeOptOut = isDepthFadeOptOut(material);
  const renderOrder = mesh.renderOrder || 0;
  const matId = material.uuid || material.name || 'city';
  const key = `near|${matId}|${depthFadeOptOut ? 'noFade' : 'fade'}|${castShadow ? 'c1' : 'c0'}|${receiveShadow ? 'r1' : 'r0'}|o${renderOrder}|${attributeLayout}`;
  return { key, material, attributeLayout, castShadow, receiveShadow, depthFadeOptOut, renderOrder };
}

const storedArray = (a: any) => a.isInterleavedBufferAttribute ? a.data.array : a.array;
/** Whether a stored attribute reads as plain numbers in the shader: floats, or integers normalised to them. */
const readsAsFloat = (a: any) => a.normalized || storedArray(a) instanceof Float32Array;

/** Exact layout key: names, item sizes, array types and normalisation of every attribute, and whether it is indexed.
 *  Positions that read as floats share a key: `modelFoot.ts` writes the ones it lowers as Float32 and leaves the rest. */
function exactLayoutOf(geometry: any): string {
  return `${geometry.getIndex() ? 'i' : 'n'}|` + Object.keys(geometry.attributes).sort().map(name => {
    const a = geometry.getAttribute(name);
    return name === 'position' && readsAsFloat(a) ? `position:${a.itemSize}` : `${name}:${a.itemSize}:${a.normalized}:${storedArray(a).constructor.name}`;
  }).join(',');
}

/**
 * Full and lod1 levels under the city look (lane R4-B #244): a landmark GLB is one node of ~8 primitives, and the
 * look gives them 1–3 shared city materials, so ~8 draws draw what 1–3 could. Sibling meshes (same parent, same local
 * matrix, same material object, same exact attribute layout) are merged into one: the stored vertex values copied as
 * they are (quantised streams stay quantised), indices offset, the transform and material kept. Positions stored in two
 * ways become Float32, the numbers the GPU reads from the quantised ones: since the foot of a model runs on into the
 * ground (modelFoot.ts), its walls are Float32 and the rest is not, which cost nearly every model a second draw
 * (100 of the 118 in view on two canals, 2026-12-25). The GPU sees the same
 * vertices through the same matrices and program, so the pixels are the same; only the draw count changes.
 * Morph targets, skins, instancing, groups and multi-material meshes are left alone. Returns meshes before and after.
 */
export function mergeSiblingsByMaterial(root: any, THREE: any): { before: number; after: number } {
  const groups = new Map<string, any[]>();
  let before = 0;
  const parents = new Map<any, number>();
  root.traverse((child: any) => {
    if (!child.isMesh) return;
    before++;
    if (child.isInstancedMesh || child.isSkinnedMesh || child.isBatchedMesh || Array.isArray(child.material) || !child.material) return;
    const g = child.geometry;
    if (!g?.attributes?.position || g.morphAttributes && Object.keys(g.morphAttributes).length || g.groups?.length || child.children.length) return;
    if (!parents.has(child.parent)) parents.set(child.parent, parents.size);
    child.updateMatrix();
    const key = `${parents.get(child.parent)}|${child.material.uuid}|${child.matrix.elements.join(',')}|${child.castShadow}|${child.receiveShadow}|${child.renderOrder}|${child.visible}|${exactLayoutOf(g)}${g.userData?.liftOnly ? '|liftOnly' : ''}`;
    let list = groups.get(key);
    if (!list) groups.set(key, list = []);
    list.push(child);
  });
  let after = before;
  for (const meshes of groups.values()) {
    if (meshes.length < 2) continue;
    const first = meshes[0].geometry, names = Object.keys(first.attributes), indexed = !!first.getIndex();
    let vertices = 0, indices = 0;
    for (const m of meshes) { const n = m.geometry.getAttribute('position').count; vertices += n; indices += indexed ? m.geometry.getIndex().count : n; }
    const geometry = new THREE.BufferGeometry();
    for (const name of names) {
      const a = first.getAttribute(name), size = a.itemSize, stored = meshes.map(m => m.geometry.getAttribute(name));
      const mixed = stored.some(b => b.normalized !== a.normalized || storedArray(b).constructor !== storedArray(a).constructor);
      const Array_ = mixed ? Float32Array : storedArray(a).constructor;
      const out = new Array_(vertices * size);
      let vo = 0;
      for (const m of meshes) {
        const src = m.geometry.getAttribute(name), n = src.count;
        // Only positions come in two kinds (exactLayoutOf), and those read as floats.
        if (mixed) out.set(positionsOf(src), vo * size);
        else if (!src.isInterleavedBufferAttribute) out.set(src.array.subarray(0, n * size), vo * size);
        else {
          const from = src.data.array, stride = src.data.stride;
          for (let v = 0, i = src.offset, o = vo * size; v < n; v++, i += stride, o += size) for (let c = 0; c < size; c++) out[o + c] = from[i + c];
        }
        vo += n;
      }
      geometry.setAttribute(name, new THREE.BufferAttribute(out, size, !mixed && a.normalized));
    }
    const index = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
    let vo = 0, io = 0;
    for (const m of meshes) {
      const g = m.geometry, n = g.getAttribute('position').count, idx = g.getIndex();
      if (idx) { const from = idx.array; for (let i = 0; i < idx.count; i++) index[io + i] = vo + from[i]; }
      else for (let i = 0; i < n; i++) index[io + i] = vo + i;
      io += idx ? idx.count : n; vo += n;
    }
    geometry.setIndex(new THREE.BufferAttribute(index, 1));
    // Street chunks (lane R4-C #245): the siblings' pand ranges, re-based onto the merged triangle order, so the per-pand
    // ground lift and the hover pick read the merged geometry as they read the primitives. Absent on catalogue models.
    const ranges = concatPandRanges(meshes.map(m => ({ ranges: m.geometry.userData?.pandRanges, triangles: (m.geometry.getIndex() ? m.geometry.getIndex().count : m.geometry.getAttribute('position').count) / 3 })));
    if (ranges) geometry.userData.pandRanges = ranges;
    // Bespoke rooms (kitRetail/bespokeRoomsThree.ts): lifted with their pand, never measured for its ground base.
    if (meshes.every(m => m.geometry.userData?.liftOnly)) geometry.userData.liftOnly = true;
    const keep = meshes[0];
    const freed = new Set<any>(meshes.map(m => m.geometry));
    keep.geometry = geometry;
    keep.name = `${keep.name} +${meshes.length - 1}`;
    for (const m of meshes.slice(1)) m.parent?.remove(m);
    for (const g of freed) g.dispose();
    after -= meshes.length - 1;
  }
  return { before, after };
}

type MergeStep = () => void | readonly MergeStep[];

function collectSiblingMergeGroups(root: any): Map<string, any[]> {
  const groups = new Map<string, any[]>();
  const parents = new Map<any, number>();
  root.traverse((child: any) => {
    if (!child.isMesh) return;
    if (child.isInstancedMesh || child.isSkinnedMesh || child.isBatchedMesh || Array.isArray(child.material) || !child.material) return;
    const g = child.geometry;
    if (!g?.attributes?.position || g.morphAttributes && Object.keys(g.morphAttributes).length || g.groups?.length || child.children.length) return;
    if (!parents.has(child.parent)) parents.set(child.parent, parents.size);
    child.updateMatrix();
    const key = `${parents.get(child.parent)}|${child.material.uuid}|${child.matrix.elements.join(',')}|${child.castShadow}|${child.receiveShadow}|${child.renderOrder}|${child.visible}|${exactLayoutOf(g)}${g.userData?.liftOnly ? '|liftOnly' : ''}`;
    let list = groups.get(key);
    if (!list) groups.set(key, list = []);
    list.push(child);
  });
  return groups;
}

function mergeOneSiblingGroupSteps(meshes: any[], THREE: any): MergeStep {
  return () => {
    if (meshes.length < 2) return;
    const first = meshes[0].geometry, names = Object.keys(first.attributes), indexed = !!first.getIndex();
    let vertices = 0, indices = 0;
    for (const m of meshes) { const n = m.geometry.getAttribute('position').count; vertices += n; indices += indexed ? m.geometry.getIndex().count : n; }
    const geometry = new THREE.BufferGeometry();
    const buildAttr = (name: string) => () => {
      const a = first.getAttribute(name), size = a.itemSize, stored = meshes.map(m => m.geometry.getAttribute(name));
      const mixed = stored.some(b => b.normalized !== a.normalized || storedArray(b).constructor !== storedArray(a).constructor);
      const Array_ = mixed ? Float32Array : storedArray(a).constructor;
      const out = new Array_(vertices * size);
      let vo = 0;
      for (const m of meshes) {
        const src = m.geometry.getAttribute(name), n = src.count;
        if (mixed) out.set(positionsOf(src), vo * size);
        else if (!src.isInterleavedBufferAttribute) out.set(src.array.subarray(0, n * size), vo * size);
        else {
          const from = src.data.array, stride = src.data.stride;
          for (let v = 0, i = src.offset, o = vo * size; v < n; v++, i += stride, o += size) for (let c = 0; c < size; c++) out[o + c] = from[i + c];
        }
        vo += n;
      }
      geometry.setAttribute(name, new THREE.BufferAttribute(out, size, !mixed && a.normalized));
    };
    const finishGroup = () => {
      const index = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
      let vo = 0, io = 0;
      for (const m of meshes) {
        const g = m.geometry, n = g.getAttribute('position').count, idx = g.getIndex();
        if (idx) { const from = idx.array; for (let i = 0; i < idx.count; i++) index[io + i] = vo + from[i]; }
        else for (let i = 0; i < n; i++) index[io + i] = vo + i;
        io += idx ? idx.count : n; vo += n;
      }
      geometry.setIndex(new THREE.BufferAttribute(index, 1));
      const ranges = concatPandRanges(meshes.map(m => ({ ranges: m.geometry.userData?.pandRanges, triangles: (m.geometry.getIndex() ? m.geometry.getIndex().count : m.geometry.getAttribute('position').count) / 3 })));
      if (ranges) geometry.userData.pandRanges = ranges;
      if (meshes.every(m => m.geometry.userData?.liftOnly)) geometry.userData.liftOnly = true;
      const keep = meshes[0];
      const freed = new Set<any>(meshes.map(m => m.geometry));
      keep.geometry = geometry;
      keep.name = `${keep.name} +${meshes.length - 1}`;
      for (const m of meshes.slice(1)) m.parent?.remove(m);
      for (const g of freed) g.dispose();
    };
    if (vertices > 8000) {
      return [...names.map(buildAttr), finishGroup];
    }
    for (const name of names) buildAttr(name)();
    finishGroup();
    return undefined;
  };
}

/** Sliced sibling merge for `_inTurns`: yields between material groups and per-attribute copies on large street chunks. */
export function mergeSiblingsByMaterialSteps(root: any, THREE: any): MergeStep[] {
  const groups = collectSiblingMergeGroups(root);
  const steps: MergeStep[] = [];
  for (const meshes of groups.values()) {
    if (meshes.length >= 2) steps.push(mergeOneSiblingGroupSteps(meshes, THREE));
  }
  return steps;
}
