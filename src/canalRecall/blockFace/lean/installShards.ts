/**
 * Sharded chunk manifest (faces-and-smoothness plan, Phase 0, 2026-11-29): one `scripts/block-face/faces/<face>/install.json`
 * per installed face holding exactly that face's chunks.json entries, and chunks.json built from all of them. A lane lost
 * three chunks to a concurrent read-modify-write of the one 2.3 MB manifest; with shards a worker only ever rewrites its own
 * face's file, and the manifest is a pure function of the shards.
 *
 * Byte-identity: each entry keeps its JSON exactly (key order, `kitRetail`, `rowFront`, `lod2` and every other field as
 * installed) and carries `seq`, its position in the manifest. The builder sorts by `seq` (then id), so a manifest built from
 * the shards reproduces today's order; an install takes `max(seq) + 1`, which is where compile.ts --install appended it. The
 * manifest header (`version`, `generatedAt`) lives in its own small file, since it changes on every install.
 *
 * Pure; scripts/block-face/lean/install-entries.ts does the IO and compile.ts --install calls it.
 */
import type {ChunkManifest, ChunkManifestEntry} from '../../streetChunks/manifest.ts';

export const SHARD_SCHEMA = 'block-face-install-v1';
/** The shard for entries whose name is not `face-<face>` of an existing face directory. */
export const UNFACED = '_unfaced';

export interface ShardChunk { seq: number; entry: ChunkManifestEntry }
export interface InstallShard { schema: typeof SHARD_SCHEMA; face: string; chunks: ShardChunk[] }
/** Everything in chunks.json except `chunks`, in its key order (today `version`, `generatedAt`). */
export type ManifestHeader = Omit<ChunkManifest, 'chunks'> & Record<string, unknown>;

/** The face directory an entry belongs to: `face-<face>` when `<face>` exists, else the unfaced shard. */
export function faceOfEntry(entry: Pick<ChunkManifestEntry, 'name'>, hasFace: (face: string) => boolean): string {
  const face = entry.name.startsWith('face-') ? entry.name.slice(5) : null;
  return face && hasFace(face) ? face : UNFACED;
}

export function headerOf(manifest: ChunkManifest): ManifestHeader {
  const {chunks: _chunks, ...header} = manifest;
  return header as ManifestHeader;
}

/** Splits a manifest into shards; `seq` is the entry's index. */
export function shardManifest(manifest: ChunkManifest, hasFace: (face: string) => boolean): {header: ManifestHeader; shards: Map<string, InstallShard>} {
  const shards = new Map<string, InstallShard>();
  manifest.chunks.forEach((entry, seq) => {
    const face = faceOfEntry(entry, hasFace);
    let shard = shards.get(face);
    if (!shard) shards.set(face, shard = {schema: SHARD_SCHEMA, face, chunks: []});
    shard.chunks.push({seq, entry});
  });
  return {header: headerOf(manifest), shards};
}

/** The manifest the shards describe: every entry, ordered by `seq` then id. Throws on a chunk id in two shards. */
export function buildManifest(header: ManifestHeader, shards: Iterable<InstallShard>): ChunkManifest {
  const all: (ShardChunk & {face: string})[] = [];
  const seen = new Map<string, string>();
  for (const s of shards) for (const c of s.chunks) {
    const prior = seen.get(c.entry.id);
    if (prior !== undefined) throw Error(`chunk ${c.entry.id} is in two shards (${prior}, ${s.face})`);
    seen.set(c.entry.id, s.face);
    all.push({...c, face: s.face});
  }
  all.sort((a, b) => a.seq - b.seq || (a.entry.id < b.entry.id ? -1 : a.entry.id > b.entry.id ? 1 : 0));
  return {...header, chunks: all.map(c => c.entry)} as ChunkManifest;
}

/** chunks.json bytes, as every writer has written them (one-space indent, trailing newline). */
export const serializeManifest = (m: ChunkManifest): string => JSON.stringify(m, null, 1) + '\n';
export const serializeShard = (s: InstallShard): string => JSON.stringify(s, null, 1) + '\n';

/** Suppress entries that are no pand of the face (`tower:<pand>`, written by hand for an OSM tower drawn inside the model) stay when the face is installed again. */
export function keepHandSuppress(entry: ChunkManifestEntry, before: readonly ChunkManifestEntry[]): ChunkManifestEntry {
  const own = new Set<string>(entry.suppress), kept = before.filter(c => c.id === entry.id).flatMap(c => c.suppress).filter(s => /^[a-z]+:/.test(s) && !own.has(s));
  return kept.length ? {...entry, suppress: [...entry.suppress, ...kept]} : entry;
}

/**
 * compile.ts --install on shards: drop every chunk with the entry's id or a suppressed pand in common (from whichever shard
 * holds it), then add the entry to the face's shard at `max(seq) + 1`. Returns the replaced ids, the shards that changed
 * (empty ones included, for the caller to delete) and the new header. Same result as the old in-place upsert.
 */
export function applyInstall(header: ManifestHeader, shards: ReadonlyMap<string, InstallShard>, face: string, entry: ChunkManifestEntry, generatedAt: string):
  {header: ManifestHeader; shards: Map<string, InstallShard>; changed: Set<string>; replaced: string[]} {
  const mine = new Set<string>(entry.suppress), next = keepHandSuppress(entry, [...shards.values()].flatMap(s => s.chunks.map(c => c.entry)));
  const out = new Map<string, InstallShard>(), changed = new Set<string>(), replaced: string[] = [];
  let maxSeq = -1;
  for (const [k, s] of shards) {
    for (const c of s.chunks) maxSeq = Math.max(maxSeq, c.seq);
    const keep = s.chunks.filter(c => {
      const hit = c.entry.id === entry.id || c.entry.suppress.some(p => mine.has(p));
      if (hit) replaced.push(c.entry.id);
      return !hit;
    });
    if (keep.length !== s.chunks.length) changed.add(k);
    out.set(k, keep.length === s.chunks.length ? s : {...s, chunks: keep});
  }
  const target = out.get(face) ?? {schema: SHARD_SCHEMA, face, chunks: []};
  out.set(face, {...target, chunks: [...target.chunks, {seq: maxSeq + 1, entry: next}]});
  changed.add(face);
  // Replaced ids in manifest order, as the old upsert logged them.
  const order = new Map(buildManifest(header, shards.values()).chunks.map((c, i) => [c.id, i]));
  replaced.sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
  return {header: {...header, generatedAt}, shards: out, changed, replaced};
}

/** The old compile.ts installFace upsert on a whole manifest, kept as the reference applyInstall must reproduce. */
export function legacyUpsert(manifest: ChunkManifest, entry: ChunkManifestEntry, generatedAt: string): {manifest: ChunkManifest; replaced: string[]} {
  const mine = new Set<string>(entry.suppress);
  const replaced = manifest.chunks.filter(c => c.id === entry.id || c.suppress.some(s => mine.has(s)));
  const m: ChunkManifest = {...manifest, chunks: [...manifest.chunks.filter(c => !replaced.includes(c)), keepHandSuppress(entry, manifest.chunks)]};
  m.generatedAt = generatedAt;
  return {manifest: m, replaced: replaced.map(c => c.id)};
}
