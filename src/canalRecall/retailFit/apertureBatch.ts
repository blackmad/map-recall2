// Storefronts 2.0: One shared ApertureBatch mesh (<= 2 draw calls city-wide) for custom-geometry window inserts
// across SignatureLandmarks, streetChunks, and buildingRecipe houses. Mirrors LandmarkBatch on SharedFrame.
import { LandmarkBatch, type BatchStats } from '../landmarks/landmarkBatch.js';
import type { ApertureGeometryData } from './apertureFit.js';

export interface ApertureBatchOptions {
  /** Parent Object3D in Mercator space (`_sharedRoot` in signature-landmarks-source.js). */
  parent: any;
  /** Batch anchor in parent space (subtracted in float64 to preserve sub-mm precision). */
  origin: readonly [number, number, number];
  /** Shared CityLook material sampling the facades' DataArrayTexture (with shopRoomRange enabled). */
  material: () => any;
  /** Called once the batch mesh holds its first geometry (precompile). */
  /** As LandmarkBatchOptions: a promise keeps the shop fronts out of the picture until their shader is built. */
  configure?: (mesh: any, key: string) => void | Promise<unknown>;
  onDrawn?: () => void;
}

export class ApertureBatch {
  private readonly THREE: any;
  private readonly inner: LandmarkBatch;

  constructor(THREE: any, options: ApertureBatchOptions) {
    this.THREE = THREE;
    this.inner = new LandmarkBatch(THREE, {
      parent: options.parent,
      origin: options.origin,
      material: () => options.material(),
      configure: options.configure,
      onDrawn: options.onDrawn,
      initialInstances: 64,
      initialVertices: 8192,
      initialIndices: 16384,
    });
  }

  /** Build a THREE.BufferGeometry from ApertureGeometryData and register it into the shared batch. */
  addData(modelId: string, data: ApertureGeometryData, matrixInParent: any): boolean {
    if (!data.triangles) return false;
    const THREE = this.THREE;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(data.normals, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(data.uvs, 2));
    g.setAttribute('layer', new THREE.BufferAttribute(data.layers, 1, false));
    g.setAttribute('tint', new THREE.BufferAttribute(data.tints, 4, true));
    g.setAttribute('accent', new THREE.BufferAttribute(data.accents, 4, true));
    g.setAttribute('hidden', new THREE.BufferAttribute(data.hidden, 1, false));
    g.setIndex(new THREE.BufferAttribute(data.indices, 1));
    return this.inner.add(modelId, 'apertures', g, matrixInParent);
  }

  setMatrix(modelId: string, matrixInParent: any): void { this.inner.setMatrix(modelId, matrixInParent); }
  setVisible(modelId: string, visible: boolean): void { this.inner.setVisible(modelId, visible); }
  remove(modelId: string): void { this.inner.remove(modelId); }
  has(modelId: string): boolean { return this.inner.has(modelId); }
  dispose(): void { this.inner.dispose(); }
  meshes(): any[] { return this.inner.meshes(); }
  stats(): BatchStats { return this.inner.stats(); }
}
