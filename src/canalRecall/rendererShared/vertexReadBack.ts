// Positions and indices a mesh let go after its upload (landmarks/releaseVertexData.ts), read back while someone needs them.
//
// A read back waits for the graphics card, so nothing that runs every frame may lean on it.

import type * as THREE from 'three';

/** Where the graphics card keeps a released position or index. */
export const onCard = new WeakMap<object, { gl: WebGL2RenderingContext; buffer: WebGLBuffer; length: number }>();
/** How often and how much was read back (tests, and the memory lab). */
export const readBacks = { count: 0, bytes: 0 };

/** Runs `use` with the geometry's positions and index on the CPU, read back from the graphics card where they were released. */
export function withVertexData<T>(geometry: THREE.BufferGeometry, use: () => T): T {
  const back: THREE.BufferAttribute[] = [];
  for (const attribute of [geometry.attributes?.position, geometry.index] as (THREE.BufferAttribute | null | undefined)[]) {
    const kept = attribute && !attribute.array?.length ? onCard.get(attribute) : undefined;
    if (!attribute || !kept || kept.gl.isContextLost()) continue;
    const { gl, buffer, length } = kept, array = new (attribute.array.constructor as new (n: number) => THREE.TypedArray)(length);
    gl.bindBuffer(gl.COPY_READ_BUFFER, buffer);
    gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, array);
    gl.bindBuffer(gl.COPY_READ_BUFFER, null);
    (attribute as { array: unknown }).array = array;
    back.push(attribute); readBacks.count++; readBacks.bytes += array.byteLength;
  }
  try { return use(); } finally { for (const a of back) (a as { array: unknown }).array = new (a.array.constructor as new (n: number) => THREE.TypedArray)(0); }
}
