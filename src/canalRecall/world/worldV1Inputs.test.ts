// The published world-v1 cells bake the decoration extracts the game would otherwise stamp at runtime: buildings from a
// cell are adopted without re-decorating (buildingTilesBrowser.styled). Two ways that went wrong on 2026-12-18
// (Haarlemmerdijk 93-113, every custom model's open shop bay black on the default world while `?world=live` drew it):
//  1. the compiler never installed retail-bays.json, so no cell carried `retailBays`;
//  2. the cells were last compiled before that extract changed, and nothing said so.
// Guard 1: every decoration extract the own engine fetches is a compiler input, or is listed below with its reason.
// Guard 2: every data extract the published index records still has the bytes it was compiled from.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const EXTRACT = 'public/data/extracts/amsterdam';
const index = JSON.parse(fs.readFileSync(path.join(ROOT, EXTRACT, 'world-v1/index.json'), 'utf8')) as { sources: Record<string, string>; partial?: string[] };

/** Extracts ownWorldView fetches that the cells need not bake, and why. */
const RUNTIME_ONLY: Record<string, string> = {
  'houseboats.json': 'boats, not buildings',
  'houseboat-looks.json': 'boats, not buildings: colours and shapes laid over houseboats.json in the game',
  'model-fronts.json': '?modelFronts=1 only (off by default)',
  'ground-floors.json': '?groundFloor=1 only (off by default)',
  'shop-anchors.json': '?shopRun=1 only (off by default)',
};

test('every decoration extract the own engine fetches is baked into world-v1 (or listed as runtime-only)', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/canalRecall/engine/ownWorldView.ts'), 'utf8');
  const fetched = [...new Set([...src.matchAll(/json\('([\w.-]+\.json)'\)/g)].map(m => m[1]))];
  assert.ok(fetched.includes('retail-bays.json'), 'ownWorldView no longer fetches retail-bays.json: update this test');
  const baked = new Set(Object.keys(index.sources).map(k => path.basename(k)));
  const missing = fetched.filter(f => !baked.has(f) && !RUNTIME_ONLY[f]);
  assert.deepEqual(missing, [], `fetched at runtime but not a world compiler input (scripts/world/pipeline.ts GLOBAL_INPUTS): ${missing.join(', ')}`);
});

test("world-v1 is fresh against its data extracts (else: npm run world:compile -- --shell, then publish)", () => {
  const stale: string[] = [];
  for (const [rel, sha] of Object.entries(index.sources)) {
    if (!rel.startsWith(EXTRACT + '/') || !rel.endsWith('.json') || rel.includes('/world-v1/')) continue;
    const file = path.join(ROOT, rel);
    const now = fs.existsSync(file) ? crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') : 'absent';
    if (now !== sha) stale.push(path.basename(rel));
  }
  assert.deepEqual(stale, [], `changed since world-v1 was compiled: ${stale.join(', ')}`);
});

test('world-v1 is a whole compile, not one spot of it (world:compile --at)', () => {
  assert.equal(index.partial, undefined, `only cells ${index.partial?.join(', ')} were compiled, for a branch's own pictures: git checkout -- ${EXTRACT}/world-v1`);
});
