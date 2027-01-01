// Writes the chunks a recorded ride made (pop-in.ts --houses) as ready-made files with their index. Each file is read
// back and compared with the chunk before it counts.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { POSITION_UNIT, UV_UNIT, packChunk, readChunk, type ChunkDecoder, type ChunkEncoder } from '../../src/canalRecall/finishedHouses/finishedChunk';
import { FINISHED_HOUSES, fileOf, joinChunks, type HouseIndex } from '../../src/canalRecall/finishedHouses/finishedHouses';
import type { Chunk } from '../../src/canalRecall/threeBuildingMesh';
import { onlyThese, packFar, readFar, type FarOrigin } from '../../src/canalRecall/finishedHouses/farChunk';

export interface Recorded { /** A far shell's: the marks of its houses, their ids and the marks of the houses round it. */ houses?: number[]; ids?: string[]; neighbours?: number[]; /** Landmark parts: FileHead. */ parts?: number[]; key: string; sign: string; ms: number; rest: string; arrays: Record<string, [type: string, base64: string]> }
const TYPES = { Float32Array, Uint8Array, Uint32Array };

/** What `back` lost of `was`, or null: places within half a unit, all else equal. */
export function differs(was: Chunk, back: Chunk): string | null {
  const off = (a: Float32Array, b: Float32Array, unit: number) => a.length !== b.length || a.some((v, i) => Math.abs(v - b[i]) > unit * 0.51 + Math.abs(v) * 1.2e-7);
  if (off(was.positions, back.positions, POSITION_UNIT)) return 'positions';
  if (off(was.uvs, back.uvs, UV_UNIT)) return 'uvs';
  for (const k of ['layers', 'tints', 'accents', 'indices', 'thin'] as const) if (String(was[k]) !== String(back[k])) return k;
  return JSON.stringify(was.ranges) === JSON.stringify(back.ranges) ? null : 'ranges';
}

const packDetail = (chunk: Chunk): [Uint8Array | null, () => Chunk] => { const packed = packChunk(chunk, MeshoptEncoder as ChunkEncoder); return [packed, () => readChunk(packed!, MeshoptDecoder as ChunkDecoder)]; };
function packShell(chunk: Chunk, { houses = [], ids = [], neighbours = [] }: Recorded): [Uint8Array | null, () => Chunk] {
  // The little houses of an allotment garden are a part of their own, `allotment-garden:<the garden>` (allotmentHouses.ts).
  const marks = new Map(ids.map((id, i) => [id, houses[i]])), drawn = [...new Set(chunk.ranges.map(r => r.id))].map(id => id.replace(/^allotment-garden:/, '')), unknown = drawn.find(id => !marks.has(id));
  if (unknown) throw new Error(`${unknown} is drawn and not asked for`);
  const from: FarOrigin = { houses: drawn.map(id => marks.get(id)!), bare: ids.filter(id => !drawn.includes(id)).map(id => marks.get(id)!), neighbours }, packed = packFar({ ...chunk, from });
  return [packed, () => { const { from: back, ...rest } = readFar(packed!); return onlyThese(rest, back!, houses)!; }];
}

/** Writes the chunks as files in `out` and adds them to `files`; what does not come back as it was is left out and named. */
export async function packAll(out: string, recorded: readonly Recorded[], files: HouseIndex['files']): Promise<{ bytes: number; left: string[] }> {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const left: string[] = [], together = new Map<string, Parameters<typeof joinChunks>[0][number][]>();
  for (const r of recorded) {
    const { key, sign, rest, arrays } = r, name = fileOf(key);
    const chunk = JSON.parse(rest) as Chunk & Record<string, unknown>;
    for (const [k, [type, b64]] of Object.entries(arrays)) { const b = Buffer.from(b64, 'base64'); chunk[k] = new TYPES[type as keyof typeof TYPES](b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }
    if (chunk.thin && chunk.thin.length !== chunk.vertexCount * 2) delete (chunk as Partial<Chunk>).thin; // allotments come after it was written: the game leaves it out as well
    const [packed, read] = !chunk.vertexCount ? [new Uint8Array(0), () => chunk] as const : r.houses ? packShell(chunk, r) : packDetail(chunk), fault = name === null ? 'no file for it' : packed ? differs(chunk, read()) : 'an array the format does not know';
    if (!packed || fault) { left.push(`${key} (${fault})`); continue; }
    together.set(name!, [...together.get(name!) ?? [], { key, sign, parts: r.parts, bytes: packed.length ? gzipSync(packed, { level: 9 }) : packed }]);
  }
  let bytes = 0;
  for (const [name, chunks] of together) {
    const file = joinChunks(chunks.sort((a, b) => a.key < b.key ? -1 : 1)), called = `${createHash('sha1').update(file).digest('hex').slice(0, 12)}.bin`;
    fs.writeFileSync(path.join(out, called), file);
    files[name] = called; bytes += file.length;
  }
  return { bytes, left };
}
/** This checkout's own files (not in git). */
export const localHouses = (root: string): string => path.join(root, 'public/data/extracts/amsterdam', FINISHED_HOUSES);

export async function writeHouses(root: string, recorded: readonly Recorded[]): Promise<string> {
  const out = localHouses(root), index: HouseIndex = { version: 2, files: {} };
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  const { bytes, left } = await packAll(out, recorded, index.files), built = recorded.reduce((s, r) => s + r.ms, 0);
  fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify(index));
  return `${recorded.length - left.length} house chunks in ${Object.keys(index.files).length} files in ${path.relative(root, out)}, ${(bytes / 1e6).toFixed(1)} MB; the worker built them in ${(built / 1000).toFixed(1)} s${left.length ? `; left out: ${left.join(', ')}` : ''}`;
}
