/**
 * The shell bake as worker tasks (pool.ts): a group tile's coarse chunk cut into its cells' parts, and a cell's SHEL and
 * SHL1 files from those parts. The work is shellBake.ts's; this only moves it off the main thread.
 */
import './useBrowserMath.js'; // first: the browser's Math.cos/sin (browserMath.ts)
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { parentPort, workerData } from 'node:worker_threads';
import { bakeCellShell, bakeGroupChunk, bakeGroupRecordChunk, bakeCellRecordShell, loadHouseSpecTable, subsetRecordChunk, subsetShellChunk, type RecordPart } from './shellBake.js';
import { decodeShellCell, encodeShellCell, sameValue, type ShellCell } from '../../src/canalRecall/world/cellFormat.js';
import type { Feature } from '../../src/canalRecall/threeBuildingFeatures.js';
import type { ShellChunk } from '../../src/canalRecall/world/shellMesh.js';
import type { FileEntry, Unit } from './units.js';

export type GroupTask = { kind: 'group'; source: Feature[]; context: Feature[]; /** Per cell, the ids of the group's buildings in it. */ cells: { cell: string; ids: string[] }[] };
export type GroupPart = { cell: string; chunk: ShellChunk; record?: RecordPart };
export type CellTask = { kind: 'cell'; cell: string; i: number; j: number; features: Feature[]; groups: string[]; hidden: string[]; parts: ShellChunk[]; records: RecordPart[]; /** Write the SHEL file (false: beyond the reach, or --shell=far). */ shell: boolean };
export type CellResult = { unit: Omit<Unit, 'key'>; files: { shell?: Uint8Array; far?: Uint8Array }; ms: number; farMs: number; facade?: { entry: FileEntry & { records: number }; bytes: Uint8Array } };
type Data = { root: string; extract: string; /** House-specs directory for the record shells (--facade-records), else null. */ specsDir: string | null };

const { root, extract, specsDir } = workerData as Data;
const sha = (b: Uint8Array) => crypto.createHash('sha256').update(b).digest('hex');
let specs: ReturnType<typeof loadHouseSpecTable> | null = null;

function group(t: GroupTask): GroupPart[] {
  const chunk = bakeGroupChunk(t.source, t.context, root);
  let record: RecordPart | null = null;
  if (specsDir) { const table = specs ??= loadHouseSpecTable(extract, specsDir); record = bakeGroupRecordChunk(t.source, t.context, root, id => table.get(id)); }
  return t.cells.map(({ cell, ids }) => { const own = new Set(ids), keep = (id: string) => own.has(id); return { cell, chunk: subsetShellChunk(chunk, keep), ...(record ? { record: subsetRecordChunk(record, keep) } : {}) }; });
}

/** Encode, check that it decodes to the same, and zip: SHEL at level 9, the rest at level 6 (as published since R4-A). */
function pack(part: ShellCell, level: number, what: string): { entry: FileEntry; bytes: Uint8Array } {
  const enc = encodeShellCell(part);
  if (!sameValue(decodeShellCell(enc.bytes, what), part)) throw Error(`${what}: the shell does not round-trip`);
  const zip = (b: Uint8Array) => zlib.gzipSync(b, { level }), bytes = zip(enc.bytes);
  return { bytes, entry: { bytes: enc.bytes.length, gzBytes: bytes.length, sha256: sha(bytes), streams: Object.fromEntries(enc.streams.map(s => [s.tag.trim(), { offset: s.offset, bytes: s.bytes, gz: zip(enc.bytes.subarray(s.offset, s.offset + s.bytes)).length }])) } };
}

function cell(t: CellTask): CellResult {
  const { i, j } = t, out: CellResult = { unit: { triangles: 0, prisms: 0 }, files: {}, ms: 0, farMs: 0 };
  const bake = bakeCellShell(i, j, t.features, [], root, t.groups, new Set(t.hidden), t.parts);
  if (t.records.length) {
    const rec = bakeCellRecordShell(i, j, t.features, t.records);
    if (rec) { const p = pack({ i, j, rshel: rec.rshel, records: rec.records, crowns: [] }, 9, `facade ${t.cell}`); const { streams, ...rest } = p.entry; out.facade = { entry: { ...rest, records: rec.records.count, streams }, bytes: p.bytes }; }
  }
  if (!bake) return out;
  out.unit = { triangles: bake.coarseTriangles, prisms: bake.far.length }; out.ms = bake.ms; out.farMs = bake.farMs;
  if (t.shell) { const p = pack({ i, j, shel: bake.shel }, 9, `shells ${t.cell}`); out.unit.shell = p.entry; out.files.shell = p.bytes; }
  const far = pack({ i, j, far: bake.far }, 6, `far ${t.cell}`); out.unit.far = far.entry; out.files.far = far.bytes;
  return out;
}

const buffersOf = (chunk: object): ArrayBuffer[] => Object.values(chunk).filter(ArrayBuffer.isView).map(v => v.buffer as ArrayBuffer);
parentPort!.on('message', (t: GroupTask | CellTask) => {
  try {
    if (t.kind === 'cell') return parentPort!.postMessage({ ok: true, result: cell(t) });
    const parts = group(t);
    parentPort!.postMessage({ ok: true, result: parts }, parts.flatMap(p => [...buffersOf(p.chunk), ...(p.record ? buffersOf(p.record) : [])]));
  } catch (e) { parentPort!.postMessage({ ok: false, error: e instanceof Error ? e.stack ?? e.message : String(e) }); }
});
