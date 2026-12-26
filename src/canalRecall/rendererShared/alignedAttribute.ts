// Vertex attributes laid out on 4-byte steps.
//
// Metal reads a vertex attribute only at a stride and offset that are multiples of 4. Safari's WebGL (ANGLE on Metal,
// VertexArrayMtl.mm `convertVertexBuffer`) therefore keeps a second, padded copy of every buffer with another stride,
// beside the packed one, and makes it with a compute pass at the first draw: Int8 x 3 normals, Uint16 x 3 colours, Uint8 x 1
// layers. On the iPhone's page that was about 75 MB of copies. A buffer that is padded here is used as it is.
//
// The attribute keeps its itemSize (three reads it: a `color` of four components would switch vertex alpha on), so the
// padding is the stride of an interleaved buffer that holds this one attribute.
//
// Off by default, `?alignVertices=1` turns it on: in the iPhone simulator the graphics process held 27 MB more with it
// (three pairs of rides, 26 Dec), because that counts the padding and not the copies. Whether a real iPhone counts the
// copies is not known. Only worth it where a browser draws through Metal; elsewhere it only adds bytes.

const PAD = /[?&]alignVertices=1/.test((globalThis as { location?: { search?: string } }).location?.search ?? '');

/** The components a vertex takes so that its step is a multiple of 4 bytes. */
export function alignedStride(itemSize: number, bytesPerElement: number): number {
  const per = 4 / bytesPerElement;
  return per > 1 ? Math.ceil(itemSize / per) * per : itemSize;
}

/** `array` with every vertex on a 4-byte step (the same array when it already is). The padding is zero. */
export function alignVertices<T extends { length: number; BYTES_PER_ELEMENT: number }>(array: T, itemSize: number): { array: T; stride: number } {
  const stride = alignedStride(itemSize, array.BYTES_PER_ELEMENT);
  if (stride === itemSize) return { array, stride };
  const from = array as unknown as Uint8Array, n = array.length / itemSize;
  const out = new (array.constructor as new (n: number) => T)(n * stride), to = out as unknown as Uint8Array;
  for (let v = 0, a = 0, b = 0; v < n; v++, a += itemSize, b += stride) for (let k = 0; k < itemSize; k++) to[b + k] = from[a + k];
  return { array: out, stride };
}

/**
 * A static attribute over `array`, padded where Metal needs it when `pad`. `released` drops the CPU array once it is uploaded.
 * Not for an attribute that is written again through `.array`: a padded one is an InterleavedBufferAttribute.
 */
export function alignedAttribute(THREE: any, array: any, itemSize: number, normalized = false, released = false, pad = PAD): any {
  const { array: padded, stride } = pad ? alignVertices(array, itemSize) : { array, stride: itemSize };
  if (stride === itemSize) {
    const attribute = new THREE.BufferAttribute(array, itemSize, normalized);
    if (released) attribute.onUpload(dropArray);
    return attribute;
  }
  const buffer = new THREE.InterleavedBuffer(padded, stride);
  if (released) buffer.onUpload(dropArray);
  return new THREE.InterleavedBufferAttribute(buffer, itemSize, 0, normalized);
}

function dropArray(this: { array: unknown }): void { this.array = null; }
