// A house chunk as a file (`?finishedHouses`): what the building worker makes of a map square, written down once and only
// read on the ride. A phone has one such worker, and building a square of windows takes it 0.3 s that others wait for.
//
// The arrays are the worker's own, in another number format: positions in half millimetres from the square's corner (they
// are 32-bit floats of kilometres, so no finer than that anyway), texture places in 4096ths of a bay, the rest byte for
// byte. meshopt's vertex codec, then gzip: about a fifth of the size in memory.
import type { Chunk } from '../threeBuildingMesh.js';

const MAGIC = 0x31484346; // "FCH1"
export const POSITION_UNIT = 0.0005, UV_UNIT = 1 / 4096;

export interface ChunkEncoder { encodeVertexBuffer(source: Uint8Array, count: number, size: number): Uint8Array; encodeIndexSequence(source: Uint8Array, count: number, size: number): Uint8Array }
export interface ChunkDecoder { decodeVertexBuffer(target: Uint8Array, count: number, size: number, source: Uint8Array): void; decodeIndexSequence(target: Uint8Array, count: number, size: number, source: Uint8Array): void }

interface Head { n: number; indices: number; corner: number[]; thin: boolean; parts: number[]; rest: Record<string, unknown> }
const bytesOf = (a: ArrayBufferView): Uint8Array => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
const ARRAYS = new Set(['positions', 'uvs', 'layers', 'tints', 'accents', 'indices', 'thin']);

/** The chunk as bytes (not gzipped yet), or null for one with arrays this format doesn't know (facade records). */
export function packChunk(chunk: Chunk, encoder: ChunkEncoder): Uint8Array | null {
  const n = chunk.vertexCount;
  if (!n || Object.entries(chunk).some(([k, v]) => ArrayBuffer.isView(v) && !ARRAYS.has(k)) || 'record' in chunk) return null;
  const corner = [Infinity, Infinity, Infinity], place = new Int32Array(n * 3), uv = new Int32Array(n * 2), look = new Uint8Array(n * 4);
  for (let i = 0; i < n * 3; i++) corner[i % 3] = Math.min(corner[i % 3], chunk.positions[i]);
  for (let i = 0; i < n * 3; i++) place[i] = Math.round((chunk.positions[i] - corner[i % 3]) / POSITION_UNIT);
  for (let i = 0; i < n * 2; i++) uv[i] = Math.round(chunk.uvs[i] / UV_UNIT);
  for (let i = 0; i < n; i++) { look[i * 4] = chunk.layers[i]; if (chunk.thin) { look[i * 4 + 1] = chunk.thin[i * 2]; look[i * 4 + 2] = chunk.thin[i * 2 + 1]; } }
  const parts = [
    encoder.encodeVertexBuffer(bytesOf(place), n, 12), encoder.encodeVertexBuffer(bytesOf(uv), n, 8), encoder.encodeVertexBuffer(bytesOf(chunk.tints), n, 4),
    encoder.encodeVertexBuffer(bytesOf(chunk.accents), n, 4), encoder.encodeVertexBuffer(look, n, 4), encoder.encodeIndexSequence(bytesOf(chunk.indices), chunk.indices.length, 4),
  ];
  const head: Head = { n, indices: chunk.indices.length, corner, thin: !!chunk.thin, parts: parts.map(p => p.length), rest: Object.fromEntries(Object.entries(chunk).filter(([k]) => !ARRAYS.has(k))) };
  const json = new TextEncoder().encode(JSON.stringify(head)), out = new Uint8Array(8 + json.length + parts.reduce((s, p) => s + p.length, 0));
  new DataView(out.buffer).setUint32(0, MAGIC, true); new DataView(out.buffer).setUint32(4, json.length, true);
  out.set(json, 8);
  let at = 8 + json.length;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

/** The chunk back; throws on anything that is not one. */
export function readChunk(bytes: Uint8Array, decoder: ChunkDecoder): Chunk {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 8 || view.getUint32(0, true) !== MAGIC) throw new Error('not a house chunk');
  const length = view.getUint32(4, true), { n, indices: count, corner, thin, parts, rest } = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + length))) as Head;
  let at = 8 + length;
  const part = (k: number, size: number): Uint8Array => { const target = new Uint8Array(n * size); decoder.decodeVertexBuffer(target, n, size, bytes.subarray(at, at += parts[k])); return target; };
  const place = new Int32Array(part(0, 12).buffer), uv = new Int32Array(part(1, 8).buffer), tints = part(2, 4), accents = part(3, 4), look = part(4, 4);
  const indices = new Uint32Array(count);
  decoder.decodeIndexSequence(bytesOf(indices), count, 4, bytes.subarray(at, at + parts[5]));
  const positions = new Float32Array(n * 3), uvs = new Float32Array(n * 2), layers = new Uint8Array(n), thins = thin ? new Uint8Array(n * 2) : undefined;
  for (let i = 0; i < n; i++) {
    positions[i * 3] = corner[0] + place[i * 3] * POSITION_UNIT; positions[i * 3 + 1] = corner[1] + place[i * 3 + 1] * POSITION_UNIT; positions[i * 3 + 2] = corner[2] + place[i * 3 + 2] * POSITION_UNIT;
    uvs[i * 2] = uv[i * 2] * UV_UNIT; uvs[i * 2 + 1] = uv[i * 2 + 1] * UV_UNIT;
    layers[i] = look[i * 4]; if (thins) { thins[i * 2] = look[i * 4 + 1]; thins[i * 2 + 1] = look[i * 4 + 2]; }
  }
  return { ...rest, positions, uvs, layers, tints, accents, indices, ...(thins ? { thin: thins } : {}) } as unknown as Chunk;
}

/** A chunk with nothing in it: a room without a pane, a square without boats. */
export const emptyChunk = (): Chunk => ({ positions: new Float32Array(0), uvs: new Float32Array(0), layers: new Uint8Array(0), tints: new Uint8Array(0), accents: new Uint8Array(0), indices: new Uint32Array(0), ranges: [], vertexCount: 0, quadCount: 0, wallCount: 0, buildingCount: 0 });
