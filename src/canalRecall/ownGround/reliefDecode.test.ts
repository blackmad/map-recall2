import test from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { answerRelief, isReliefRequest, poolReliefLoader, type ReliefReply, type ReliefRequest } from './reliefDecode';
import type { GroundIndex } from './heightField';
import type { WorkerPool } from '../engine/workerPool';

// A 4×4 tile, dx-coded little-endian int16, built by hand. The centimetre samples q (rows south→north) are
//   [100 110 120 130]  [50 60 70 80]  [200 210 220 230]  [300 310 320 NODATA]
// stored as first-absolute + delta along x, so the int16 stream is the deltas below; the last delta is
// 32448 because 320 + 32448 = 32768 wraps to −32768 = NODATA, i.e. that sample decodes to NaN.
const TILE_DELTAS = [100, 10, 10, 10, 50, 10, 10, 10, 200, 10, 10, 10, 300, 10, 10, 32448];
const PLAIN = (() => {
  const b = new Uint8Array(TILE_DELTAS.length * 2), v = new DataView(b.buffer);
  TILE_DELTAS.forEach((x, i) => v.setInt16(i * 2, x, true));
  return b;
})();
// What readGroundTile must give back, row-major, row 0 south, in metres NAP (cm / 100).
const EXPECTED = ['1.00', '1.10', '1.20', '1.30', '0.50', '0.60', '0.70', '0.80', '2.00', '2.10', '2.20', '2.30', '3.00', '3.10', '3.20', 'NaN'];

const index = { stepM: 1, tileSizeM: 4, samples: 4, predictor: 'dx' } as unknown as GroundIndex;

// new Uint8Array(bytes) copies (Buffer.slice would share zlib's pool buffer, junk after the data).
const okResponse = (bytes: Uint8Array) => ({ ok: true, status: 200, arrayBuffer: async () => new Uint8Array(bytes).buffer });
const flush = async (n: number) => { for (let i = 0; i < n; i++) await new Promise(r => setImmediate(r)); };
/** Waits for the first reply, however slow the machine (gunzip runs on another thread), then a little for a second one. */
const answered = async (replies: readonly unknown[]) => {
  const until = Date.now() + 10_000;
  while (!replies.length && Date.now() < until) await new Promise(r => setTimeout(r, 1));
  await flush(5);
};
const withFetch = async (impl: unknown, fn: () => Promise<void>) => {
  const g = globalThis as { fetch?: unknown }, saved = g.fetch;
  g.fetch = impl;
  try { await fn(); } finally { g.fetch = saved; }
};

test('answerRelief: a plain tile decodes to the hand-worked heights and posts them with the id and byte count', async () => {
  const replies: ReliefReply[] = [], transfers: Transferable[][] = [];
  await withFetch(async () => okResponse(PLAIN), async () => {
    answerRelief({ type: 'relief', id: 42, url: 'tiles/0_0.bin', index, entry: [0, 0, 1] }, (r, t) => { replies.push(r); transfers.push(t); });
    await answered(replies);
  });
  assert.equal(replies.length, 1);
  assert.equal(replies[0].type, 'relief');
  assert.equal(replies[0].id, 42);
  assert.equal(replies[0].error, undefined);
  assert.deepEqual([...replies[0].heights!].map(v => v.toFixed(2)), EXPECTED);
  assert.equal(replies[0].bytes, 32); // PLAIN.byteLength
  assert.equal(transfers.length, 1);
  assert.equal(transfers[0][0], replies[0].heights!.buffer, 'the heights buffer is transferred');
});

test('answerRelief: a gzipped tile is gunzipped first and decodes to the same heights', async () => {
  const replies: ReliefReply[] = [];
  const gz = gzipSync(PLAIN);
  assert.equal(gz[0], 0x1f); assert.equal(gz[1], 0x8b); // gzip magic, so gunzipMaybe takes the stream path
  await withFetch(async () => okResponse(gz), async () => {
    answerRelief({ type: 'relief', id: 7, url: 'tiles/0_0.bin.gz', index, entry: [0, 0, 1] }, r => { replies.push(r); });
    await answered(replies);
  });
  assert.equal(replies.length, 1);
  assert.deepEqual([...replies[0].heights!].map(v => v.toFixed(2)), EXPECTED);
  assert.equal(replies[0].bytes, 32, 'bytes is the gunzipped length');
});

test('answerRelief: only the 1f 8b pair is gzip magic; 00 8b is decoded as a plain tile', async () => {
  // First int16 little-endian is 0x8b00 = −29952 → −299.52 m; without both magic bytes the tile is not gunzipped.
  const odd = new Uint8Array(PLAIN); odd[0] = 0x00; odd[1] = 0x8b;
  const replies: ReliefReply[] = [];
  await withFetch(async () => okResponse(odd), async () => {
    answerRelief({ type: 'relief', id: 11, url: 'tiles/0_0.bin', index, entry: [0, 0, 1] }, r => { replies.push(r); });
    await answered(replies);
  });
  assert.equal(replies.length, 1);
  assert.equal(replies[0].error, undefined);
  assert.equal(replies[0].heights![0].toFixed(2), '-299.52');
});

test('answerRelief: an !ok response becomes an error reply with no heights', async () => {
  const replies: ReliefReply[] = [];
  await withFetch(async () => ({ ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) }), async () => {
    answerRelief({ type: 'relief', id: 8, url: 'tiles/9_9.bin', index, entry: [9, 9, 1] }, r => { replies.push(r); });
    await answered(replies);
  });
  assert.equal(replies.length, 1);
  assert.equal(replies[0].heights, undefined);
  assert.ok(replies[0].error!.includes('404'), replies[0].error);
});

test('answerRelief: a network throw becomes an error reply carrying the message', async () => {
  const replies: ReliefReply[] = [];
  await withFetch(async () => { throw new Error('dns'); }, async () => {
    answerRelief({ type: 'relief', id: 9, url: 'tiles/0_0.bin', index, entry: [0, 0, 1] }, r => { replies.push(r); });
    await answered(replies);
  });
  assert.equal(replies.length, 1);
  assert.equal(replies[0].error, 'dns');
  assert.equal(replies[0].heights, undefined);
});

test('isReliefRequest: only a relief message with a string url is a request, not a reply', () => {
  assert.equal(isReliefRequest({ type: 'relief', id: 1, url: 'u', index, entry: [] }), true);
  assert.equal(isReliefRequest({ type: 'relief', id: 1 }), false, 'a reply has an id and no url');
  assert.equal(isReliefRequest({ type: 'relief', url: 5 as never }), false);
  assert.equal(isReliefRequest({ type: 'chunk', url: 'u' }), false);
  assert.equal(isReliefRequest(null), false);
  assert.equal(isReliefRequest('relief'), false);
});

/** A minimal stand-in for the page's WorkerPool: records posts, delivers messages to subscribers, fails workers. */
class FakePool {
  readonly posted: { worker: number; msg: ReliefRequest }[] = [];
  private readonly subs = new Set<(d: unknown, w: number) => boolean>();
  private readonly fails = new Set<(w: number, e: unknown) => void>();
  constructor(readonly size: number, private readonly aliveSet: Set<number>) {}
  get live(): number { return this.aliveSet.size; }
  get subCount(): number { return this.subs.size; }
  alive(w: number): boolean { return this.aliveSet.has(w); }
  subscribe(onMessage: (d: unknown, w: number) => boolean, onFailure?: (w: number, e: unknown) => void): () => void {
    this.subs.add(onMessage);
    if (onFailure) this.fails.add(onFailure);
    return () => { this.subs.delete(onMessage); if (onFailure) this.fails.delete(onFailure); };
  }
  post(w: number, msg: unknown): boolean { this.posted.push({ worker: w, msg: msg as ReliefRequest }); return true; }
  deliver(data: unknown, worker = 0): boolean { for (const s of [...this.subs]) if (s(data, worker)) return true; return false; }
  fail(w: number): void { this.aliveSet.delete(w); for (const f of [...this.fails]) f(w, new Error('worker died')); }
}
const asPool = (p: FakePool) => p as unknown as WorkerPool;

test('poolReliefLoader: null without a pool, or with a pool that has no live worker', () => {
  assert.equal(poolReliefLoader(null, 'root'), null);
  assert.equal(poolReliefLoader(asPool(new FakePool(2, new Set())), 'root'), null);
});

test('poolReliefLoader: posts round-robin over live workers and resolves on the matching reply only', async () => {
  const pool = new FakePool(2, new Set([0, 1]));
  const { loader, dispose } = poolReliefLoader(asPool(pool), 'root')!;
  const p0 = loader('a.bin', index, [0, 0, 1]);
  const p1 = loader('b.bin', index, [1, 0, 1]);
  const p2 = loader('c.bin', index, [0, 1, 1]);
  const p3 = loader('d.bin', index, [1, 1, 1]);
  assert.deepEqual(pool.posted.map(p => p.worker), [0, 1, 0, 1], 'turns alternate 0, 1, 0, 1');
  assert.equal(pool.posted[0].msg.url, 'root/a.bin', 'the url is root-joined');
  assert.deepEqual(pool.posted[0].msg.index, { stepM: 1, tileSizeM: 4, samples: 4, predictor: 'dx' });
  assert.deepEqual(pool.posted[0].msg.entry, [0, 0, 1]);
  const [id0, id1, id2, id3] = pool.posted.map(p => p.msg.id);
  assert.ok(new Set([id0, id1, id2, id3]).size === 4, 'ids come from the page-wide counter, never reused');
  // A reply for another loader (unknown id) and a non-relief message are not claimed.
  assert.equal(pool.deliver({ type: 'relief', id: id0 + 1000, heights: new Float32Array(16), bytes: 32 }), false);
  assert.equal(pool.deliver({ type: 'chunk', id: id0 }), false);
  assert.equal(pool.deliver({ type: 'relief', id: id1, heights: new Float32Array([7]), bytes: 2 }, 1), true);
  assert.deepEqual(await p1, { heights: new Float32Array([7]), bytes: 2 });
  assert.equal(pool.deliver({ type: 'relief', id: id0, heights: new Float32Array([1, 2, 3, 4]), bytes: 8 }, 0), true);
  const r0 = await p0;
  assert.deepEqual([...r0.heights], [1, 2, 3, 4]);
  assert.equal(r0.bytes, 8);
  assert.equal(pool.deliver({ type: 'relief', id: id0, heights: new Float32Array(16), bytes: 32 }, 0), false, 'a settled id is forgotten');
  assert.equal(pool.deliver({ type: 'relief', id: id3, heights: new Float32Array([5]) }, 1), true);
  assert.equal((await p3).bytes, 0, 'bytes defaults to 0 when the reply omits it');
  assert.equal(pool.deliver({ type: 'relief', id: id2, error: 'boom' }, 0), true);
  await assert.rejects(p2, /boom/);
  dispose();
});

test('poolReliefLoader: skips dead workers, and rejects when no live worker remains', async () => {
  const pool = new FakePool(2, new Set([0, 1]));
  const { loader, dispose } = poolReliefLoader(asPool(pool), 'root')!;
  pool.fail(0);
  const p = loader('a.bin', index, [0, 0, 1]);
  assert.equal(pool.posted[0].worker, 1, 'worker 0 is dead, the load goes to worker 1');
  pool.fail(1);
  await assert.rejects(loader('b.bin', index, [1, 0, 1]), /no live pool worker/);
  await assert.rejects(p, /pool worker 1 failed/);
  dispose();
});

test('poolReliefLoader: a failed worker rejects only the loads waiting on it', async () => {
  const pool = new FakePool(2, new Set([0, 1]));
  const { loader, dispose } = poolReliefLoader(asPool(pool), 'root')!;
  const p0 = loader('a.bin', index, [0, 0, 1]); // worker 0
  const p1 = loader('b.bin', index, [1, 0, 1]); // worker 1
  pool.fail(1);
  await assert.rejects(p1, /pool worker 1 failed/);
  assert.equal(pool.deliver({ type: 'relief', id: pool.posted[1].msg.id, heights: new Float32Array(16) }, 1), false, 'a failed worker’s id is forgotten');
  let settled = false;
  void p0.then(() => { settled = true; }, () => { settled = true; });
  await flush(5);
  assert.equal(settled, false, 'the load on worker 0 is still waiting');
  assert.equal(pool.deliver({ type: 'relief', id: pool.posted[0].msg.id, heights: new Float32Array([9]), bytes: 2 }, 0), true);
  assert.deepEqual([...(await p0).heights], [9]);
  dispose();
});

test('poolReliefLoader: with three workers and worker 1 dead, four loads go to 0, 2, 0, 2', async () => {
  const pool = new FakePool(3, new Set([0, 1, 2]));
  const { loader, dispose } = poolReliefLoader(asPool(pool), 'root')!;
  pool.fail(1); // turn 0 → worker 0 (turn 1); then 1 dead → worker 2 (turn 3); then 0, then 2 again
  const ps = [0, 1, 2, 3].map(i => loader(`t${i}.bin`, index, [i, 0, 1]));
  assert.deepEqual(pool.posted.map(p => p.worker), [0, 2, 0, 2]);
  for (let i = 0; i < 4; i++) pool.deliver({ type: 'relief', id: pool.posted[i].msg.id, heights: new Float32Array([i]), bytes: 2 }, pool.posted[i].worker);
  assert.deepEqual([...(await ps[0]).heights], [0]);
  assert.deepEqual([...(await ps[3]).heights], [3]);
  dispose();
});

test('poolReliefLoader: dispose removes the pool subscription', () => {
  const pool = new FakePool(1, new Set([0]));
  const { dispose } = poolReliefLoader(asPool(pool), 'root')!;
  assert.equal(pool.subCount, 1);
  dispose();
  assert.equal(pool.subCount, 0, 'unsubscribed');
});

test('poolReliefLoader: the message carries only the four index fields and its own copy of entry', async () => {
  const pool = new FakePool(1, new Set([0]));
  const { loader, dispose } = poolReliefLoader(asPool(pool), 'root')!;
  const fullIndex = {
    version: 1, crs: 'EPSG:28992', vertical: 'NAP', stepM: 1, tileSizeM: 4, samples: 4,
    heightUnitM: 0.01, tiles: [], sceneDatumNAP: 0, waterLevelNAP: -0.4, predictor: 'dx',
  } as unknown as GroundIndex; // a real index has more fields than the message may carry
  const entry = [0, 0, 1];
  const p = loader('a.bin', fullIndex, entry);
  const msg = pool.posted[0].msg;
  assert.deepEqual(Object.keys(msg.index).sort(), ['predictor', 'samples', 'stepM', 'tileSizeM']);
  assert.notEqual(msg.entry, entry, 'entry is copied into the message');
  entry[0] = 99;
  assert.deepEqual(msg.entry, [0, 0, 1], 'changing the caller’s array afterwards does not change the message');
  dispose();
  await assert.rejects(p, /own ground disposed/);
});

test('poolReliefLoader: two loaders on one pool get distinct ids and each only its own reply', async () => {
  const pool = new FakePool(1, new Set([0]));
  const a = poolReliefLoader(asPool(pool), 'root')!;
  const b = poolReliefLoader(asPool(pool), 'root')!;
  assert.equal(pool.subCount, 2);
  const pa = a.loader('a.bin', index, [0, 0, 1]);
  const pb = b.loader('b.bin', index, [1, 0, 1]);
  const [ma, mb] = pool.posted.map(p => p.msg);
  assert.notEqual(ma.id, mb.id, 'distinct ids');
  assert.equal(pool.deliver({ type: 'relief', id: mb.id, heights: new Float32Array([2]), bytes: 2 }), true);
  assert.deepEqual([...(await pb).heights], [2], 'b got its own reply');
  let aSettled = false;
  void pa.then(() => { aSettled = true; }, () => { aSettled = true; });
  await flush(5);
  assert.equal(aSettled, false, 'a still waits: the reply did not reach the other loader');
  assert.equal(pool.deliver({ type: 'relief', id: ma.id, heights: new Float32Array([1]), bytes: 2 }), true);
  assert.deepEqual([...(await pa).heights], [1]);
  a.dispose();
  b.dispose();
  assert.equal(pool.subCount, 0);
});

test('poolReliefLoader: an error reply with no error text rejects with "relief tile failed"', async () => {
  const pool = new FakePool(1, new Set([0]));
  const { loader, dispose } = poolReliefLoader(asPool(pool), 'root')!;
  const p = loader('a.bin', index, [0, 0, 1]);
  pool.deliver({ type: 'relief', id: pool.posted[0].msg.id }); // no heights, no error text
  await assert.rejects(p, /relief tile failed/);
  dispose();
});

test('answerRelief: gzip magic with broken data after it gives one error reply with the same id and no heights', async () => {
  const broken = new Uint8Array([0x1f, 0x8b, 1, 2, 3, 4, 5, 6, 7, 8]);
  const replies: ReliefReply[] = [];
  await withFetch(async () => okResponse(broken), async () => {
    answerRelief({ type: 'relief', id: 77, url: 'tiles/x.bin.gz', index, entry: [0, 0, 1] }, r => { replies.push(r); });
    await answered(replies);
  });
  assert.equal(replies.length, 1);
  assert.equal(replies[0].id, 77);
  assert.equal(replies[0].heights, undefined);
  assert.notEqual(replies[0].error, undefined, 'an error reply (this Node’s stream TypeError has an empty message)');
});

test('poolReliefLoader: dispose while waiting rejects the pending loads and unsubscribes', async () => {
  const pool = new FakePool(1, new Set([0]));
  const { loader, dispose } = poolReliefLoader(asPool(pool), 'root')!;
  const p = loader('a.bin', index, [0, 0, 1]);
  dispose();
  await assert.rejects(p, /own ground disposed/);
  assert.equal(pool.deliver({ type: 'relief', id: pool.posted[0].msg.id, heights: new Float32Array(16) }), false, 'no subscriber left');
});
