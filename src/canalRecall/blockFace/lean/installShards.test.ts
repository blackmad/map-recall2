import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {applyInstall, buildManifest, faceOfEntry, legacyUpsert, serializeManifest, shardManifest, UNFACED, type InstallShard} from './installShards.ts';
import type {ChunkManifest, ChunkManifestEntry} from '../../streetChunks/manifest.ts';

const entry = (name: string, pands: string[], extra: Record<string, unknown> = {}): ChunkManifestEntry => ({
  id: `chunk-${name}`, name, modelUrl: `./m/${name}.glb`, sha256: 'x', bytes: 1, triangles: 1, primitives: 1, category: 'street-survey',
  instance: {anchor: [4.9, 52.37], northOffsetDegrees: 0, mirror: false}, bounds: {min: [0, 0, 0], max: [1, 1, 1]}, height: 1,
  suppress: pands.map(p => `NL.IMBAG.Pand.${p}`), replaces: pands.map(p => `ordinary-${p}`), footprint: {type: 'MultiPolygon', coordinates: []}, pands: [], ...extra,
} as ChunkManifestEntry);
const faces = new Set(['a', 'b', 'c', 'd']);
const has = (f: string) => faces.has(f);
const manifest = (): ChunkManifest => ({version: 1, generatedAt: '2026-11-22T22:07:33.105Z', chunks: [
  entry('face-b', ['1', '2'], {kitRetail: {modelUrl: './m/b.kr.glb', sha256: 'k', bytes: 2, triangles: 3, asOf: '2026-11-28'}}),
  entry('face-a', ['3']), entry('other-x', ['9']), entry('face-c', ['4', '5'], {lod2: {sourceHash: 'x', buildVersion: 4, bytes: 1, triangles: 1}}),
]});

test('faceOfEntry: face-<face> with a directory, else the unfaced shard', () => {
  assert.equal(faceOfEntry({name: 'face-a'}, has), 'a');
  assert.equal(faceOfEntry({name: 'face-zz'}, has), UNFACED);
  assert.equal(faceOfEntry({name: 'bilder-x7'}, has), UNFACED);
});

test('shard then build reproduces the manifest byte for byte, kitRetail and lod2 included', () => {
  const m = manifest();
  const {header, shards} = shardManifest(m, has);
  assert.deepEqual([...shards.keys()].sort(), ['_unfaced', 'a', 'b', 'c']);
  assert.deepEqual(shards.get('b')!.chunks[0].entry.kitRetail?.asOf, '2026-11-28');
  // Shard order on disk does not matter: seq restores the manifest order.
  assert.equal(serializeManifest(buildManifest(header, [...shards.values()].reverse())), serializeManifest(m));
});

test('a chunk id in two shards is an error', () => {
  const s: InstallShard = {schema: 'block-face-install-v1', face: 'a', chunks: [{seq: 0, entry: entry('face-a', ['1'])}]};
  assert.throws(() => buildManifest({version: 1, generatedAt: ''}, [s, {...s, face: 'b'}]), /two shards/);
});

test('applyInstall matches the old in-place upsert: replace by id, by shared pand, and a fresh append', () => {
  for (const [face, e] of [['a', entry('face-a', ['3'])], ['d', entry('face-d', ['2', '4'])], ['d', entry('face-d', ['77'])]] as const) {
    const m = manifest(), {header, shards} = shardManifest(m, has);
    const legacy = legacyUpsert(m, e, '2026-11-29T00:00:00.000Z');
    const r = applyInstall(header, shards, face, e, '2026-11-29T00:00:00.000Z');
    assert.equal(serializeManifest(buildManifest(r.header, r.shards.values())), serializeManifest(legacy.manifest));
    assert.deepEqual(r.replaced, legacy.replaced);
  }
});

test('applyInstall over two shards: the emptied shard is reported changed and empty', () => {
  const {header, shards} = shardManifest(manifest(), has);
  const r = applyInstall(header, shards, 'd', entry('face-d', ['1', '4']), 't');
  assert.deepEqual(r.replaced, ['chunk-face-b', 'chunk-face-c']);
  assert.deepEqual([...r.changed].sort(), ['b', 'c', 'd']);
  assert.equal(r.shards.get('b')!.chunks.length, 0);
  assert.equal(r.shards.get('d')!.chunks[0].seq, 4);
});

// The committed shards (scripts/block-face/faces/*/install.json) must rebuild the committed chunks.json exactly.
test('committed shards reproduce chunks.json', () => {
  const root = path.resolve(import.meta.dirname, '../../../..'), facesDir = path.join(root, 'scripts/block-face/faces');
  const header = JSON.parse(fs.readFileSync(path.join(root, 'scripts/block-face/install-header.json'), 'utf8'));
  const shards = fs.readdirSync(facesDir).map(f => path.join(facesDir, f, 'install.json')).filter(f => fs.existsSync(f)).map(f => JSON.parse(fs.readFileSync(f, 'utf8')) as InstallShard);
  const file = fs.readFileSync(path.join(root, 'public/canal-drive/ordinary-buildings-data/chunks.json'), 'utf8');
  assert.ok(serializeManifest(buildManifest(header, shards)) === file, 'shards differ from chunks.json: run scripts/block-face/lean/install-entries.ts --import after a legacy writer');
});

test('a hand-written tower suppress stays when its face is installed again', () => {
  const m = manifest(), tower = 'tower:NL.IMBAG.Pand.4';
  m.chunks[3] = {...m.chunks[3], suppress: [...m.chunks[3].suppress, tower as never]};
  const {header, shards} = shardManifest(m, has), again = entry('face-c', ['4', '5']);
  const built = buildManifest(header, applyInstall(header, shards, 'c', again, 't').shards.values());
  assert.ok((built.chunks.find(c => c.id === 'chunk-face-c')!.suppress as string[]).includes(tower));
  assert.deepEqual(legacyUpsert(m, again, 't').manifest.chunks.at(-1)!.suppress, built.chunks.at(-1)!.suppress);
});
