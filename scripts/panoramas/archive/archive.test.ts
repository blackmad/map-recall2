import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { archivedImage, archivedNear, fetchPanorama, imageUrl, openForReading, openForWriting, PackWriter, parseImageUrl, resizedImage, toRecord } from './store.ts';
import { streetDistance, thin } from './select.ts';

const jpeg = (fill: number, n = 5000) => { const b = Buffer.alloc(n, fill); b[0] = 0xff; b[1] = 0xd8; b[n - 2] = 0xff; b[n - 1] = 0xd9; return b; };
const P = '2025/360geo/a', Q = '2025/360geo/b';
function archive() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pano-archive-'));
  process.env.PANO_ARCHIVE = dir;
  const db = openForWriting(dir);
  const put = db.prepare('INSERT INTO pano VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
  for (const [p, id, x] of [[P, 'a', 1010], [Q, 'b', 1060]] as const) put.run(p, id, 2025, '2025-03-01T10:00:00Z', 4.87, 52.36, 45, x, 2010, Math.floor(x / 50), 40, 0, 0, 0, 'L', 'bi', 3);
  return { dir, db };
}

test('image URLs parse and rebuild; anything else is not ours', () => {
  const u = imageUrl('2018/11/01/DPX/pano_1', 8000);
  assert.deepEqual(parseImageUrl(u), { path: '2018/11/01/DPX/pano_1', size: 8000 });
  assert.equal(parseImageUrl('https://t1.data.amsterdam.nl/panorama/2018/x/cubic/preview.jpg'), null);
  assert.equal(archivedImage('https://example.org/a.jpg'), null);
});

test('stored bytes come back unchanged, and an interrupted batch is cut off', () => {
  const { dir, db } = archive(), first = jpeg(1), second = jpeg(2, 7000);
  const w = new PackWriter(dir, db, 2025); w.add([{ path: P, size: 4000, bytes: first }]); w.close();
  fs.appendFileSync(path.join(dir, 'packs/2025/0000.pack'), Buffer.alloc(999, 7)); // killed before its rows were written
  const w2 = new PackWriter(dir, db, 2025); w2.add([{ path: Q, size: 4000, bytes: second }]); w2.close();
  assert.deepEqual(archivedImage(imageUrl(P, 4000)), first);
  assert.deepEqual(archivedImage(imageUrl(Q, 4000)), second);
  assert.equal(archivedImage(imageUrl(P, 8000)), null);
  assert.equal(fs.statSync(path.join(dir, 'packs/2025/0000.pack')).size, 12000);
});

test('a missing pack or drive reads as "not here"', () => {
  const { dir, db } = archive();
  const w = new PackWriter(dir, db, 2025); w.add([{ path: P, size: 4000, bytes: jpeg(1) }]); w.close();
  fs.rmSync(path.join(dir, 'packs'), { recursive: true });
  assert.equal(archivedImage(imageUrl(P, 4000)), null);
  process.env.PANO_ARCHIVE = '/Volumes/no-such-drive-xyz/panoramas';
  assert.equal(archivedImage(imageUrl(P, 4000)), null);
  assert.throws(() => openForWriting(process.env.PANO_ARCHIVE!), /not connected/);
});

test('near lists only captures with an image, as API records', () => {
  const { dir, db } = archive();
  const w = new PackWriter(dir, db, 2025); w.add([{ path: P, size: 4000, bytes: jpeg(1) }]); w.close();
  const r = openForReading()!;
  assert.deepEqual(archivedNear(r.db, { x: 1030, y: 2010 }, 35).map(p => p.id), ['a']);
  assert.equal(archivedNear(r.db, { x: 1030, y: 2010 }, 35, 2024).length, 0);
  assert.equal(toRecord(archivedNear(r.db, { x: 1030, y: 2010 }, 35)[0])._links.equirectangular_medium.href, imageUrl(P, 4000));
});

test('street distance and thinning', () => {
  const d = streetDistance([{ a: { x: 0, y: 0 }, b: { x: 100, y: 0 } }]);
  assert.equal(d({ x: 50, y: 12 }), 12);
  assert.equal(d({ x: 50, y: 80 }), Infinity);
  assert.deepEqual(thin([0, 5, 10, 15, 20].map(x => ({ x, y: 0 })), 8).map(p => p.x), [0, 10, 20]);
});

test('a smaller size is made from the stored 8000 px image', async () => {
  const { default: sharp } = await import('sharp');
  const { dir, db } = archive(), full = await sharp({ create: { width: 8000, height: 4000, channels: 3, background: '#a0522d' } }).jpeg().toBuffer();
  const w = new PackWriter(dir, db, 2025); w.add([{ path: P, size: 8000, bytes: full }]); w.close();
  const meta = await sharp((await resizedImage(imageUrl(P, 4000)))!).metadata();
  assert.deepEqual([meta.width, meta.height], [4000, 2000]);
  const web = globalThis.fetch, asked: string[] = [], small = jpeg(3);
  process.env.PAND_REFERENCE_CACHE = fs.mkdtempSync(path.join(os.tmpdir(), 'pano-cache-'));
  globalThis.fetch = (async (u: string) => { asked.push(u); return new Response(new Uint8Array(small)); }) as typeof fetch;
  try {
    assert.deepEqual(Buffer.from(await (await fetchPanorama(imageUrl(P, 8000))).arrayBuffer()), full);
    assert.equal((await fetchPanorama(imageUrl(P, 4000))).headers.get('content-type'), 'image/jpeg');
    assert.deepEqual(asked, []);
    for (let i = 0; i < 2; i++) // the second time it comes from the shared cache
      assert.deepEqual(Buffer.from(await (await fetchPanorama(imageUrl(P, 4000), undefined, { exact: true })).arrayBuffer()), small);
    await fetchPanorama('https://example.org/x.jpg');
    assert.deepEqual(asked, [imageUrl(P, 4000), 'https://example.org/x.jpg']);
  } finally { globalThis.fetch = web; delete process.env.PAND_REFERENCE_CACHE; }
  assert.equal(await resizedImage(imageUrl(P, 8000)), null);
  assert.equal(await resizedImage(imageUrl(Q, 4000)), null);
});
