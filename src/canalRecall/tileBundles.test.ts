import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync, gzipSync } from 'node:zlib';
import { TILE_SETS, TileBundleReader, bundleFileOf, bundleText, bundleTiles, tileKeyOf } from './tileBundles';

const R = 'public/data/extracts/amsterdam';

test('a tile and its neighbours share a bundle', () => {
  assert.equal(bundleFileOf('15/16812/10758', 2), '15-8406-5379.txt.gz');
  assert.equal(bundleFileOf('15/16813/10759', 2), '15-8406-5379.txt.gz');
  assert.equal(bundleFileOf('15/16814/10759', 2), '15-8407-5379.txt.gz');
  assert.equal(tileKeyOf('15-16812-10759.json.gz'), '15/16812/10759');
  assert.equal(tileKeyOf('14/8405/5380.json.gz'), '14/8405/5380');
});

test('neighbours ask for their bundle once; a failed bundle is asked for again', async () => {
  const asked: string[] = [];
  let fail = true;
  const body = gzipSync(bundleText([['15/0/0', '{"n":1}'], ['15/1/1', '{"n":2}']]));
  const reader = new TileBundleReader('x/', TILE_SETS.trees, 4, async url => { asked.push(url); return fail ? new Response('', { status: 503 }) : new Response(new Uint8Array(body)); });
  await assert.rejects(reader.tile('15/0/0'));
  fail = false;
  assert.deepEqual(await Promise.all([reader.tile('15/0/0'), reader.tile('15/1/1')]), [{ n: 1 }, { n: 2 }]);
  assert.deepEqual(asked, ['x/bundles/15-0-0.txt.gz', 'x/bundles/15-0-0.txt.gz']);
  await assert.rejects(reader.tile('15/0/1'), /no tile/);
});

test('every tile the trees and the furniture list is in its bundle', () => {
  for (const set of [TILE_SETS.streetFurniture, TILE_SETS.trees]) {
    const index = JSON.parse(readFileSync(`${R}/${set.dir}/index.json`, 'utf8')) as { tiles: { key: string }[] };
    const read = new Map<string, Map<string, string>>();
    for (const { key } of index.tiles) {
      const file = `${R}/${set.dir}/bundles/${bundleFileOf(key, set.side)}`;
      assert.ok(existsSync(file), file);
      if (!read.has(file)) read.set(file, bundleTiles(gunzipSync(readFileSync(file)).toString()));
      assert.ok(read.get(file)!.has(key), key);
    }
  }
});
