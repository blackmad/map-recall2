// Writes the chunks a recorded ride made (pop-in.ts --houses) as ready-made files with their index. Each file is read
// back and compared with the chunk before it counts.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { POSITION_UNIT, UV_UNIT, packChunk, readChunk, type ChunkDecoder, type ChunkEncoder } from '../../src/canalRecall/finishedHouses/finishedChunk';
import { FINISHED_HOUSES, type HouseIndex } from '../../src/canalRecall/finishedHouses/finishedHouses';
import type { Chunk } from '../../src/canalRecall/threeBuildingMesh';

export interface Recorded { key: string; sign: string; ms: number; rest: string; arrays: Record<string, [type: string, base64: string]> }
const TYPES = { Float32Array, Uint8Array, Uint32Array };

/** What `back` lost of `was`, or null: places within half a unit, all else equal. */
export function differs(was: Chunk, back: Chunk): string | null {
  const off = (a: Float32Array, b: Float32Array, unit: number) => a.length !== b.length || a.some((v, i) => Math.abs(v - b[i]) > unit * 0.51 + Math.abs(v) * 1.2e-7);
  if (off(was.positions, back.positions, POSITION_UNIT)) return 'positions';
  if (off(was.uvs, back.uvs, UV_UNIT)) return 'uvs';
  for (const k of ['layers', 'tints', 'accents', 'indices', 'thin'] as const) if (String(was[k]) !== String(back[k])) return k;
  return JSON.stringify(was.ranges) === JSON.stringify(back.ranges) ? null : 'ranges';
}

/** Writes the chunks as files in `out` and adds them to `squares`; what does not come back as it was is left out and named. */
export async function packAll(out: string, recorded: readonly Recorded[], squares: HouseIndex['squares']): Promise<{ bytes: number; left: string[] }> {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  let bytes = 0; const left: string[] = [];
  for (const { key, sign, rest, arrays } of recorded) {
    const chunk = JSON.parse(rest) as Chunk & Record<string, unknown>;
    for (const [k, [type, b64]] of Object.entries(arrays)) { const b = Buffer.from(b64, 'base64'); chunk[k] = new TYPES[type as keyof typeof TYPES](b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }
    const packed = packChunk(chunk, MeshoptEncoder as ChunkEncoder), fault = packed ? differs(chunk, readChunk(packed, MeshoptDecoder as ChunkDecoder)) : 'an array the format does not know';
    if (!packed || fault) { left.push(`${key} (${fault})`); continue; }
    const file = gzipSync(packed, { level: 9 }), name = `${createHash('sha1').update(file).digest('hex').slice(0, 12)}.bin`;
    fs.writeFileSync(path.join(out, name), file);
    squares[key] = { sign, file: name }; bytes += file.length;
  }
  return { bytes, left };
}
/** This checkout's own files (not in git). */
export const localHouses = (root: string): string => path.join(root, 'public/data/extracts/amsterdam', FINISHED_HOUSES);

export async function writeHouses(root: string, recorded: readonly Recorded[]): Promise<string> {
  const out = localHouses(root), index: HouseIndex = { version: 1, squares: {} };
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  const { bytes, left } = await packAll(out, recorded, index.squares), built = recorded.reduce((s, r) => s + r.ms, 0);
  fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify(index));
  return `${Object.keys(index.squares).length} house chunks in ${path.relative(root, out)}, ${(bytes / 1e6).toFixed(1)} MB; the worker built them in ${(built / 1000).toFixed(1)} s${left.length ? `; left out: ${left.join(', ')}` : ''}`;
}
