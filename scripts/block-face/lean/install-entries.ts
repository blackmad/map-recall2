/**
 * The sharded chunk manifest (src/canalRecall/blockFace/lean/installShards.ts): chunks.json built from
 * scripts/block-face/faces/<face>/install.json (one per installed face; entries whose name is not `face-<face>` of a face
 * directory go to faces/_unfaced/install.json) plus the header scripts/block-face/install-header.json.
 *
 *   node --import tsx scripts/block-face/lean/install-entries.ts [--check]   build from the shards; exit 1 unless it equals chunks.json byte for byte
 *   node --import tsx scripts/block-face/lean/install-entries.ts --write     write chunks.json from the shards
 *   node --import tsx scripts/block-face/lean/install-entries.ts --import    rewrite the shards (and header) from chunks.json, e.g. after a writer
 *                                                                            that still edits chunks.json in place (see the writers list in
 *                                                                            docs/reports/ring-ledger-20261129.md)
 *
 * compile.ts --install (and batch.ts through it) calls `installEntry`: it re-imports first when chunks.json has moved
 * past the shards, so an edit by another writer is never lost, then writes the face's shard and rebuilds chunks.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import {applyInstall, buildManifest, serializeManifest, serializeShard, shardManifest, SHARD_SCHEMA, UNFACED, type InstallShard, type ManifestHeader} from '../../../src/canalRecall/blockFace/lean/installShards.ts';
import type {ChunkManifest, ChunkManifestEntry} from '../../../src/canalRecall/streetChunks/manifest.ts';

export const FACES = 'scripts/block-face/faces';
export const HEADER = 'scripts/block-face/install-header.json';
export const MANIFEST = 'public/canal-drive/ordinary-buildings-data/chunks.json';
const shardPath = (face: string) => path.join(FACES, face, 'install.json');
const hasFace = (face: string) => face !== UNFACED && fs.existsSync(path.join(FACES, face)) && fs.statSync(path.join(FACES, face)).isDirectory();

export function readShards(): Map<string, InstallShard> {
  const out = new Map<string, InstallShard>();
  for (const face of fs.readdirSync(FACES).sort()) {
    const f = shardPath(face);
    if (!fs.existsSync(f)) continue;
    const s = JSON.parse(fs.readFileSync(f, 'utf8')) as InstallShard;
    if (s.schema !== SHARD_SCHEMA || s.face !== face) throw Error(`${f}: not a ${SHARD_SCHEMA} shard for ${face}`);
    out.set(face, s);
  }
  return out;
}
export const readHeader = (): ManifestHeader => fs.existsSync(HEADER) ? JSON.parse(fs.readFileSync(HEADER, 'utf8')) : {version: 1, generatedAt: new Date(0).toISOString()};
export const builtBytes = (): string => serializeManifest(buildManifest(readHeader(), readShards().values()));

function writeShard(face: string, s: InstallShard | undefined) {
  const f = shardPath(face);
  if (!s || !s.chunks.length) { if (fs.existsSync(f)) fs.rmSync(f); return; }
  fs.mkdirSync(path.dirname(f), {recursive: true});
  fs.writeFileSync(f, serializeShard(s));
}

/** Rewrite every shard and the header from chunks.json; shards of faces no longer installed are removed. */
export function importManifest(manifest: ChunkManifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'))): {faces: number; chunks: number} {
  const {header, shards} = shardManifest(manifest, hasFace);
  for (const face of readShards().keys()) if (!shards.has(face)) writeShard(face, undefined);
  for (const [face, s] of shards) writeShard(face, s);
  fs.writeFileSync(HEADER, JSON.stringify(header, null, 1) + '\n');
  return {faces: shards.size, chunks: manifest.chunks.length};
}

/** Install one face's entry: shards first, chunks.json rebuilt from them. Returns the ids it replaced. */
export function installEntry(face: string, entry: ChunkManifestEntry, generatedAt = new Date().toISOString()): string[] {
  const current = fs.existsSync(MANIFEST) ? fs.readFileSync(MANIFEST, 'utf8') : null;
  if (current !== null && builtBytes() !== current) {
    const r = importManifest(JSON.parse(current));
    console.log(`install-entries: chunks.json had moved past the shards; re-imported ${r.chunks} chunks into ${r.faces} shards first`);
  }
  const r = applyInstall(readHeader(), readShards(), face, entry, generatedAt);
  for (const k of r.changed) writeShard(k, r.shards.get(k));
  fs.writeFileSync(HEADER, JSON.stringify(r.header, null, 1) + '\n');
  fs.writeFileSync(MANIFEST, serializeManifest(buildManifest(r.header, r.shards.values())));
  return r.replaced;
}

if (process.argv[1]?.endsWith('lean/install-entries.ts')) {
  if (process.argv.includes('--import')) {
    const r = importManifest();
    console.log(`imported ${r.chunks} chunks into ${r.faces} shards (${HEADER} + ${FACES}/<face>/install.json)`);
  }
  const built = builtBytes(), current = fs.readFileSync(MANIFEST, 'utf8');
  if (process.argv.includes('--write')) { fs.writeFileSync(MANIFEST, built); console.log(`wrote ${MANIFEST} from ${readShards().size} shards`); }
  else if (built === current) console.log(`shards reproduce ${MANIFEST} byte for byte (${current.length} bytes, ${(JSON.parse(current) as ChunkManifest).chunks.length} chunks, ${readShards().size} shards)`);
  else {
    const a = (JSON.parse(built) as ChunkManifest).chunks.map(c => c.id), b = (JSON.parse(current) as ChunkManifest).chunks.map(c => c.id);
    console.log(`shards differ from ${MANIFEST}: built ${built.length} B / ${a.length} chunks, file ${current.length} B / ${b.length} chunks; only in shards: ${a.filter(x => !b.includes(x)).join(', ') || 'none'}; only in file: ${b.filter(x => !a.includes(x)).join(', ') || 'none'}. Run --import after a legacy writer, or --write to rebuild.`);
    process.exit(1);
  }
}
