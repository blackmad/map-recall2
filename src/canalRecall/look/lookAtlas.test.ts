// node --import tsx --test src/canalRecall/look/lookAtlas.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { loadLookAtlas, lookAtlasArraysOf, lookAtlasByteLength, lookAtlasBytesOf, lookAtlasEnabled, lookAtlasFile, lookAtlasStamp } from './lookAtlas.ts';

const atlasBytes = (size: number, total: number) => Uint8Array.from({ length: lookAtlasByteLength(size, total) }, (_, i) => (i * 7 + 3) & 255);

test('a file is the colour bytes then the mask bytes, split and joined without loss', () => {
  const bytes = atlasBytes(4, 3), atlas = lookAtlasArraysOf(bytes, 4, 2, 3)!;
  assert.equal(atlas.colour.byteLength, 4 * 4 * 4 * 3);
  assert.equal(atlas.mask.byteLength, 4 * 4 * 2 * 3);
  assert.equal(atlas.layers, 2);
  assert.deepEqual(lookAtlasBytesOf(atlas), bytes);
  assert.equal(lookAtlasArraysOf(bytes.subarray(1), 4, 2, 3), null, 'a short file is refused');
  assert.equal(lookAtlasFile('photo', 256, true), 'photo-256-slots.bin.gz');
  assert.equal(lookAtlasFile('photo', 128, false), 'photo-128.bin.gz');
});

// signFlush (default on since 12-12) paints the lettering pages differently: the shipped extract, painted without it, is
// refused and the stored copy takes its own stamp. These tests pin the extract machinery itself, so with it off.
const withoutSignFlush = async (body: () => void | Promise<void>) => {
  const g = globalThis as { __canalRecallSignFlush?: boolean };
  g.__canalRecallSignFlush = false;
  try { await body(); } finally { delete g.__canalRecallSignFlush; }
};

test('signFlush (on by default) refuses the shipped extract and stores under its own stamp', async () => {
  const g = globalThis as { __canalRecallLookAtlas?: unknown };
  g.__canalRecallLookAtlas = 'extract';
  try {
    const bytes = atlasBytes(4, 3);
    const serve = (async () => new Response(gzipSync(bytes) as BodyInit)) as unknown as typeof fetch;
    assert.equal((await loadLookAtlas('x', 'photo', 4, false, 2, 3, serve)).reason, 'disabled');
    assert.equal(lookAtlasStamp('https://rideamsterdam.example/canal-drive/js/three-buildings.bundle.js?v=3f9a12', ''), '3f9a12~signFlush');
  } finally { delete g.__canalRecallLookAtlas; }
});

test('the shipped extract is opt-in; the stored copy follows the deploy stamp and skips local servers', () => withoutSignFlush(() => {
  assert.equal(lookAtlasEnabled(''), false);
  assert.equal(lookAtlasEnabled('?lookAtlas=extract'), true);
  assert.equal(lookAtlasEnabled('?lookAtlas=paint'), false);
  assert.equal(lookAtlasStamp('https://rideamsterdam.example/canal-drive/js/three-buildings.bundle.js?v=3f9a12', ''), '3f9a12');
  assert.equal(lookAtlasStamp('https://rideamsterdam.example/canal-drive/js/three-buildings.bundle.js', ''), null, 'no stamp, no key');
  assert.equal(lookAtlasStamp('http://127.0.0.1:4545/canal-drive/js/three-buildings.bundle.js?v=20261030-walls2', ''), null, 'local stamps do not track content');
  assert.equal(lookAtlasStamp('http://127.0.0.1:4545/canal-drive/js/three-buildings.bundle.js?v=20261030-walls2', '?lookAtlas=cache'), '20261030-walls2');
  assert.equal(lookAtlasStamp('https://rideamsterdam.example/canal-drive/js/three-buildings.bundle.js?v=3f9a12', '?lookAtlas=paint'), null);
  assert.equal(lookAtlasStamp(''), null);
}));

test('loadLookAtlas inflates gzip, passes decoded bytes through and refuses anything not exact', () => withoutSignFlush(async () => {
  const bytes = atlasBytes(4, 3);
  const g = globalThis as { __canalRecallLookAtlas?: unknown };
  const serve = (body: Uint8Array | null, status = 200) => (async () => new Response(body as BodyInit | null, { status })) as unknown as typeof fetch;
  assert.equal((await loadLookAtlas('x', 'photo', 4, false, 2, 3, serve(gzipSync(bytes)))).reason, 'disabled', 'off by default');
  g.__canalRecallLookAtlas = 'extract';
  try {
    const gz = await loadLookAtlas('x', 'photo', 4, false, 2, 3, serve(gzipSync(bytes)));
    assert.equal(gz.reason, 'loaded');
    assert.deepEqual(lookAtlasBytesOf(gz.atlas!), bytes);
    assert.equal((await loadLookAtlas('x', 'photo', 4, false, 2, 3, serve(bytes))).reason, 'loaded', 'a server that decoded the gzip');
    assert.equal((await loadLookAtlas('x', 'photo', 4, false, 2, 4, serve(gzipSync(bytes)))).reason, 'size', 'another layer count');
    assert.equal((await loadLookAtlas('x', 'photo', 4, false, 2, 3, serve(new TextEncoder().encode('<!doctype html>')))).reason, 'size', 'an SPA fallback page');
    assert.equal((await loadLookAtlas('x', 'photo', 4, false, 2, 3, serve(null, 404))).reason, 'missing');
    assert.equal((await loadLookAtlas('x', 'photo', 4, false, 2, 3, (async () => { throw new Error('offline'); }) as unknown as typeof fetch)).reason, 'error');
  } finally { delete g.__canalRecallLookAtlas; }
}));

test('stoneAccents (default off) repaints the cells: its own stored atlas, no shipped extract', async () => {
  const src = 'https://rideamsterdam.example/canal-drive/js/three-buildings.bundle.js?v=3f9a12';
  assert.ok(!lookAtlasStamp(src, '')!.includes('stoneAccents'), 'off: the stamp as before');
  assert.ok(lookAtlasStamp(src, '?stoneAccents=1')!.endsWith('~stoneAccents'));
  const g = globalThis as { __canalRecallLookAtlas?: unknown; __canalRecallStoneAccents?: boolean };
  g.__canalRecallLookAtlas = 'extract'; g.__canalRecallStoneAccents = true;
  try {
    const serve = (async () => new Response(gzipSync(atlasBytes(4, 3)) as BodyInit)) as unknown as typeof fetch;
    assert.equal((await loadLookAtlas('x', 'photo', 4, false, 2, 3, serve)).reason, 'disabled');
  } finally { delete g.__canalRecallLookAtlas; delete g.__canalRecallStoneAccents; }
});
