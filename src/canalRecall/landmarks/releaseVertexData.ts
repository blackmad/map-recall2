// Landmark vertex data the GPU already holds: drop the CPU copies once uploaded.
//
// A placed landmark's normals, uvs, tints and the like are read by nothing on
// the CPU after three.js uploads them (heap breakdown 2026-11-01: 11.6 MB of
// landmark geometry arrays retained under the shared frame on a desktop ride).
// Positions and the index stay: picking builds its BVH from them, the shadow
// stand-in welds them, bounds and the street-chunk lift read them.
//
// A released attribute's array becomes an empty array of the same type, not
// null: three's own `Mesh.raycast` (the picker's fallback until a mesh's BVH
// exists) interpolates uv and normal at a hit, and reading an empty typed
// array yields NaN where a null one would throw; the picker reads only the
// object, point, distance and face. `count` is a field, so draw ranges keep
// working. After a context loss three.js re-uploads every attribute from its
// array, so the owner must drop models whose data was released (see
// `hasReleasedVertexData`) and load them again.
//
// On a touch screen the positions and the index go too (`release.gl`): 59 of the 76 MB that 113 models held where David's
// iPhone ran out of memory (2026-12-28). Their few readers after the upload go through `withVertexData`
// (rendererShared/vertexReadBack.ts), which reads the
// buffers back from the graphics card for as long as it runs; the brick foot, measured whenever relief arrives, keeps
// its own few points (footDrape.ts `keepFootPoints`), because a read back waits for the card.
//
// Interleaved attributes share one buffer with position and are left alone.

import type * as THREE from 'three';
import { onCard } from '../rendererShared/vertexReadBack.ts';
import { keepFootPoints } from './footDrape.ts';

const released = new WeakSet<object>();
const marked = new WeakSet<object>();

/** Attribute names kept on the CPU (`foot`: measured against the relief again when that arrives, footDrape.ts). */
export const KEEP_ON_CPU: ReadonlySet<string> = new Set(['position', 'foot']);

function release(this: THREE.BufferAttribute): void {
  const array = this.array as unknown as { constructor: new (n: number) => THREE.TypedArray } | null;
  if (!array) return;
  (this as { array: unknown }).array = new array.constructor(0);
  released.add(this);
}

/** Marks a geometry's positions and index to go on upload, where the page can read them back. */
export function releaseShapeOnUpload(geometry: THREE.BufferGeometry, glOf: () => WebGL2RenderingContext | null, onPositionUpload?: () => void): void {
  const position = geometry.attributes.position as THREE.BufferAttribute | undefined;
  if (!position || (position as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute) return;
  // Measure bounds and foot points while preparing the model, not inside attribute.onUpload mid-render.
  if (position.array?.length) {
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    keepFootPoints(geometry);
  }
  for (const attribute of geometry.index ? [position, geometry.index] : [position]) {
    if (marked.has(attribute)) continue;
    marked.add(attribute);
    attribute.onUpload(function (this: THREE.BufferAttribute) {
      const gl = glOf();
      // three calls this with the buffer still bound; without it the data could not come back, so it stays.
      const buffer = gl?.getParameter(attribute === geometry.index ? gl.ELEMENT_ARRAY_BUFFER_BINDING : gl.ARRAY_BUFFER_BINDING) as WebGLBuffer | null | undefined;
      if (!gl || !buffer || !this.array?.length) return;
      if (attribute === position) {
        if (!geometry.boundingBox) geometry.computeBoundingBox();
        if (!geometry.boundingSphere) geometry.computeBoundingSphere();
        keepFootPoints(geometry);
      }
      onCard.set(this, { gl, buffer, length: this.array.length });
      release.call(this);
      if (attribute === position) onPositionUpload?.();
    });
  }
}

/** Marks one geometry's non-kept, non-interleaved attributes to drop their arrays on upload; returns how many were marked. */
export function releaseGeometryOnUpload(geometry: THREE.BufferGeometry, keep: ReadonlySet<string> = KEEP_ON_CPU): number {
  let n = 0;
  for (const name of Object.keys(geometry.attributes)) {
    if (keep.has(name)) continue;
    const attribute = geometry.attributes[name] as THREE.BufferAttribute;
    if ((attribute as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute || marked.has(attribute)) continue;
    marked.add(attribute);
    attribute.onUpload(release);
    n++;
  }
  return n;
}

/**
 * Marks every mesh under `root` (see `releaseGeometryOnUpload`). Geometries for
 * which `skip` returns true are left alone (street-chunk pands re-split their
 * attributes after placement). With `gl` the positions and the index go as well. Returns how many attributes were marked.
 */
export function releaseVertexDataOnUpload(root: THREE.Object3D, skip: (geometry: THREE.BufferGeometry) => boolean = () => false, gl: (() => WebGL2RenderingContext | null) | null = null): number {
  let n = 0;
  root.traverse(object => {
    const geometry = (object as THREE.Mesh).isMesh ? (object as THREE.Mesh).geometry as THREE.BufferGeometry : null;
    if (!geometry?.attributes || skip(geometry)) return;
    n += releaseGeometryOnUpload(geometry);
    if (gl) releaseShapeOnUpload(geometry, gl);
  });
  return n;
}

/** Whether any mesh under `root` has an attribute whose array was released (it cannot be uploaded again). */
export function hasReleasedVertexData(root: THREE.Object3D | null | undefined): boolean {
  let found = false;
  root?.traverse(object => {
    if (found || !(object as THREE.Mesh).isMesh) return;
    const geometry = (object as THREE.Mesh).geometry as THREE.BufferGeometry;
    for (const name of Object.keys(geometry?.attributes || {})) if (released.has(geometry.attributes[name])) { found = true; return; }
  });
  return found;
}
