// Per-building bases for street chunks on the own ground (pure).
//
// A street chunk (streetChunks/gltf.ts) is one mesh per material for a whole
// block face, its houses as contiguous triangle ranges (`pandRanges`
// [pandIndex, firstTriangle, triangleCount]). One base at the chunk's anchor
// left the downhill houses floating and the uphill ones sunk; here every pand
// stands on the lowest relief under its own ground-level vertices, the
// buildings' rule (placement.ts footprintBase), by lifting its range alone.
//
// Fronts (2026-12-21, Jan Evertsenstraat 43-142; `?chunkFronts=0` off): the buildings' rule has been frontBase since lane F4
// (the street side's level, not the yard's), and the live shop fronts in a chunk's open bays follow it. Under the lowest
// relief a chunk whose yards lie a metre below its street stood a metre low in the pavement, its canopies cut the shops'
// boards and its first floors came down with it. A pand now takes that same base, and its wall feet reach down to the
// relief where it lies lower (`footVertices`, `drapeFeet`), as every other building's do.
//
// Vertices are welded per primitive, so two houses may share one (identical
// position/normal/uv at a party wall). `separatePands` gives every pand its
// own vertices first, so a lift never drags a neighbour's corner along.

import { drapeFoot } from './placement.js';

export type PandRange = readonly [pand: number, firstTriangle: number, triangleCount: number];

export interface SeparatedPands {
  /** New triangle index over the separated vertices. */
  index: Uint32Array;
  /** Separated vertex → original vertex (copy every attribute through it). */
  source: Uint32Array;
  /** Separated vertex → pand index (−1: in no range). */
  owner: Int32Array;
  /** Vertices that had to be duplicated (shared by two or more pands). */
  duplicated: number;
}

export function separatePands(index: ArrayLike<number>, vertexCount: number, ranges: readonly PandRange[]): SeparatedPands {
  const triPand = new Int32Array(index.length / 3).fill(-1);
  for (const [pand, first, count] of ranges) for (let t = first; t < first + count && t < triPand.length; t++) triPand[t] = pand;
  const firstOwner = new Int32Array(vertexCount).fill(-2);
  const added: number[] = [], addedOwner: number[] = [];
  const copies = new Map<number, number>(); // (vertex, pand) → copy
  const out = new Uint32Array(index.length);
  let duplicated = 0;
  for (let k = 0; k < index.length; k++) {
    const v = index[k], pand = triPand[(k / 3) | 0];
    if (firstOwner[v] === -2 || firstOwner[v] === pand) { firstOwner[v] = pand; out[k] = v; continue; }
    const key = v * 65536 + (pand + 1);
    let c = copies.get(key);
    if (c === undefined) { c = vertexCount + added.length; added.push(v); addedOwner.push(pand); copies.set(key, c); duplicated++; }
    out[k] = c;
  }
  const source = new Uint32Array(vertexCount + added.length), owner = new Int32Array(source.length);
  for (let v = 0; v < vertexCount; v++) { source[v] = v; owner[v] = firstOwner[v] === -2 ? -1 : firstOwner[v]; }
  source.set(added, vertexCount); owner.set(addedOwner, vertexCount);
  return { index: out, source, owner, duplicated };
}

/**
 * Copy an attribute array through `source` (itemSize components per vertex), keeping its type: a quantized glTF
 * attribute (normalized Uint8 tint, Int8 normal) stays that size instead of widening to float. An interleaved
 * buffer reads vertex v's components at `v * stride + offset` (three's InterleavedBuffer stride and the attribute's
 * offset, in elements); the copy is packed.
 */
export function remapAttribute<T extends Float32Array | Uint16Array | Uint8Array | Int16Array | Int8Array | Uint32Array>(array: T, itemSize: number, source: Uint32Array, stride = itemSize, offset = 0): T {
  const out = new (array.constructor as new (n: number) => T)(source.length * itemSize);
  for (let v = 0; v < source.length; v++) for (let c = 0; c < itemSize; c++) out[v * itemSize + c] = array[source[v] * stride + offset + c];
  return out;
}

/** The smallest index array for `vertexCount` vertices: Uint16 below 65536 (half the bytes), else the input. */
export function compactIndex(index: Uint32Array, vertexCount: number): Uint16Array | Uint32Array {
  return vertexCount <= 65536 ? Uint16Array.from(index) : index;
}

/** Int16 owner array when every pand index fits in signed 16-bit (half the bytes of Int32Array). */
export function compactOwner(owner: Int32Array): Int16Array | Int32Array {
  let max = -1;
  for (let i = 0; i < owner.length; i++) if (owner[i] > max) max = owner[i];
  return max < 32767 ? Int16Array.from(owner) : owner;
}

/** The lowest `up` of each pand's vertices, by pand number (Infinity: none). */
function lowestPerPand(owner: Int32Array | Int16Array, up: (i: number) => number): Float64Array {
  let pands = 0;
  for (let i = 0; i < owner.length; i++) if (owner[i] >= pands) pands = owner[i] + 1;
  const low = new Float64Array(pands).fill(Infinity);
  for (let i = 0; i < owner.length; i++) { const p = owner[i]; if (p < 0) continue; const z = up(i); if (z < low[p]) low[p] = z; }
  return low;
}

/**
 * Every vertex's world height in metres, once per mesh: `m` is the column-major mesh-to-Mercator matrix (affine) and
 * `units` the Mercator units in a metre. The value `Vector3.applyMatrix4(m).z / units` gives, without the other two rows.
 */
export function vertexHeights(positions: ArrayLike<number>, m: ArrayLike<number>, units: number): Float64Array {
  const out = new Float64Array(positions.length / 3), a = m[2], b = m[6], c = m[10], d = m[14];
  for (let i = 0, k = 0; i < out.length; i++, k += 3) out[i] = (a * positions[k] + b * positions[k + 1] + c * positions[k + 2] + d) / units;
  return out;
}

/**
 * Per pand, its ground-level vertices: within `tolM` of the pand's lowest
 * vertex along the world up axis. `up(i)` gives vertex i's world height in
 * metres. At most `maxPerPand`, spread evenly (the relief is sampled at each).
 */
export function groundVertices(owner: Int32Array | Int16Array, up: (i: number) => number, tolM = 0.3, maxPerPand = 24): Map<number, number[]> {
  const low = lowestPerPand(owner, up);
  const out = new Map<number, number[]>();
  for (let i = 0; i < owner.length; i++) {
    const p = owner[i];
    if (p < 0 || up(i) > low[p] + tolM) continue;
    (out.get(p) ?? out.set(p, []).get(p)!).push(i);
  }
  for (const [p, list] of out) if (list.length > maxPerPand) {
    const step = list.length / maxPerPand;
    out.set(p, Array.from({ length: maxPerPand }, (_, k) => list[Math.floor(k * step)]));
  }
  return out;
}

/**
 * Positions with each pand's vertices moved by `delta(pand)` metres along
 * `dirPerMetre` (the world up axis expressed in the mesh's local space, one
 * metre long). `base` is never modified, so a later surface revision
 * re-lifts from the original.
 */
export function liftPands(base: Float32Array, owner: Int32Array | Int16Array, dirPerMetre: readonly [number, number, number], delta: (pand: number) => number): Float32Array {
  const out = base.slice();
  let pand = -1, d = 0;
  for (let i = 0; i < owner.length; i++) {
    if (owner[i] < 0) continue;
    if (owner[i] !== pand) { pand = owner[i]; d = delta(pand); }
    if (!d) continue;
    out[i * 3] += dirPerMetre[0] * d; out[i * 3 + 1] += dirPerMetre[1] * d; out[i * 3 + 2] += dirPerMetre[2] * d;
  }
  return out;
}

/** `?chunkFronts=0` (CHUNK_FRONTS=0 in Node): chunk pands on the lowest relief under them, as before 2026-12-21. */
export function chunkFrontsOn(): boolean {
  const g = globalThis as { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  return !/[?&]chunkFronts=0\b/.test(g.location?.search ?? '') && g.process?.env?.CHUNK_FRONTS !== '0';
}
/** A pand's wall feet: its vertices within this of its lowest one, metres. */
export const CHUNK_FOOT_TOL_M = 0.02;
/** The vertices a lowered relief may pull down: at the pand's own ground level, on a face that is not itself a floor
 *  (`flat(i)`: the normal's share along world up; a shop floor stays level). */
export function footVertices(owner: Int32Array | Int16Array, up: (i: number) => number, flat: (i: number) => number, tolM = CHUNK_FOOT_TOL_M): number[] {
  const low = lowestPerPand(owner, up), out: number[] = [];
  for (let i = 0; i < owner.length; i++) if (owner[i] >= 0 && up(i) <= low[owner[i]] + tolM && Math.abs(flat(i)) < 0.5) out.push(i);
  return out;
}
/** Lower the lifted feet to the relief under them (placement.ts drapeFoot), in place. Returns the vertices lowered. */
export function drapeFeet(lifted: Float32Array | Float64Array, feet: readonly number[], owner: Int32Array | Int16Array, dirPerMetre: readonly [number, number, number], delta: (pand: number) => number, relief: (k: number) => number): number {
  let n = 0;
  for (let k = 0; k < feet.length; k++) {
    const i = feet[k], base = delta(owner[i]), d = drapeFoot(0, 0, base, () => relief(k)) - base;
    if (!(d < 0)) continue;
    for (let c = 0; c < 3; c++) lifted[i * 3 + c] += dirPerMetre[c] * d;
    n++;
  }
  return n;
}
