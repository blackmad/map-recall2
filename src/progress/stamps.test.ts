// node --import tsx --test src/progress/stamps.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LANDMARKS_URL, loadLocalStamps, loadPool, stampView,
} from './stamps.ts';
import {
  POI_STAMP_POOL_STORAGE_KEY, POI_STAMPS_STORAGE_KEY,
  type CollectibleFeature, type PoolEntry, type StampRecord,
} from '../canalRecall/collection/poiCollection.ts';

// loadPool caches the fetched pool in a module-level promise, so cases that
// need a fresh cache import the module again with a query string (written as
// a concatenation so the path stays a plain './stamps.ts' literal).
let freshCount = 0;
const freshStamps = () => import('./stamps.ts' + `?fresh=${++freshCount}`) as Promise<typeof import('./stamps.ts')>;

const memoryStorage = () => {
  const map = new Map<string, string>();
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); }, map };
};

const originalLocalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
const originalFetch = Object.getOwnPropertyDescriptor(globalThis, 'fetch');
const installGlobal = (name: 'localStorage' | 'fetch', value: unknown) => {
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
};
const restoreGlobals = () => {
  if (originalLocalStorage) Object.defineProperty(globalThis, 'localStorage', originalLocalStorage);
  else delete (globalThis as Record<string, unknown>).localStorage;
  if (originalFetch) Object.defineProperty(globalThis, 'fetch', originalFetch);
  else delete (globalThis as Record<string, unknown>).fetch;
};

interface FakeResponse { ok: boolean; json(): Promise<unknown> }
const fakeFetch = (respond: (url: string) => Promise<FakeResponse> | FakeResponse) => {
  const calls: string[] = [];
  const fetcher = (async (url: string) => { calls.push(url); return respond(url); }) as unknown as typeof fetch;
  return { fetcher, calls };
};
const okJson = (body: unknown): FakeResponse => ({ ok: true, json: async () => body });

const feature = (id: string, name: string, extra: Partial<CollectibleFeature> = {}): CollectibleFeature => ({
  id, name, center: [52.3729, 4.8936], wikipediaUrl: `https://en.wikipedia.org/wiki/${name}`, wikipediaExtract: 'Text.', ...extra,
});

const record = (id: string, lastEarnedAt: number): StampRecord => ({
  id, kind: 'poi', name: id.toUpperCase(), firstEarnedAt: 10, lastEarnedAt, how: 'arrived', count: 1,
});

test('stampView lists records newest first and counts progress against the pool', () => {
  const view = stampView([record('a', 50), record('b', 90)], [
    { id: 'a', tier: 'alist' }, { id: 'b', tier: 'other' }, { id: 'c', tier: 'other' },
  ]);
  assert.deepEqual(view.records.map(r => r.id), ['b', 'a'], 'newest first');
  assert.deepEqual(view.all().map(r => r.id), ['b', 'a']);
  assert.deepEqual(view.progress(), {
    earned: 2, total: 3, byTier: { alist: { earned: 1, total: 1 }, other: { earned: 1, total: 2 } },
  });
  const empty = stampView([], [{ id: 'a', tier: 'alist' }]);
  assert.deepEqual(empty.progress(), {
    earned: 0, total: 1, byTier: { alist: { earned: 0, total: 1 }, other: { earned: 0, total: 0 } },
  });
});

test('loadPool returns the stored pool snapshot without fetching', async () => {
  const storage = memoryStorage();
  storage.setItem(POI_STAMP_POOL_STORAGE_KEY, JSON.stringify([['a', 1], ['b', 0]]));
  installGlobal('localStorage', storage);
  try {
    const { fetcher, calls } = fakeFetch(() => okJson([]));
    const pool = await loadPool(fetcher);
    assert.deepEqual(pool, [{ id: 'a', tier: 'alist' }, { id: 'b', tier: 'other' }]);
    assert.deepEqual(calls, [], 'the snapshot means no fetch');
  } finally {
    restoreGlobals();
  }
});

test('loadPool fetches the extract once and reuses it for the life of the page', async () => {
  installGlobal('localStorage', memoryStorage()); // no snapshot
  try {
    const first = fakeFetch(() => okJson([feature('a', 'Alpha')]));
    const pool = await loadPool(first.fetcher);
    assert.deepEqual(pool.map(p => p.id), ['a']);
    assert.deepEqual(first.calls, [LANDMARKS_URL]);
    const second = fakeFetch(() => okJson([feature('b', 'Beta')]));
    const again = await loadPool(second.fetcher);
    assert.deepEqual(again.map(p => p.id), ['a'], 'the pool from the first fetch is kept');
    assert.deepEqual(second.calls, [], 'no second fetch');
    assert.equal(first.calls.length, 1, 'still one fetch in total');
  } finally {
    restoreGlobals();
  }
});

test('loadPool from a fresh page: a failed response or a thrown fetch gives an empty pool', async () => {
  installGlobal('localStorage', memoryStorage());
  try {
    const notOk = fakeFetch(() => ({ ok: false, json: async () => [feature('a', 'Alpha')] }));
    const freshA = await freshStamps();
    assert.deepEqual(await freshA.loadPool(notOk.fetcher), []);
    assert.equal(notOk.calls.length, 1);

    const throws = fakeFetch(() => { throw new Error('offline'); });
    const freshB = await freshStamps();
    assert.deepEqual(await freshB.loadPool(throws.fetcher), []);
    assert.equal(throws.calls.length, 1);
  } finally {
    restoreGlobals();
  }
});

test('loadPool from a fresh page: a stored snapshot wins over the fetch', async () => {
  const storage = memoryStorage();
  const snapshot: PoolEntry[] = [{ id: 'x', tier: 'other' }];
  storage.setItem(POI_STAMP_POOL_STORAGE_KEY, JSON.stringify(snapshot.map(p => [p.id, p.tier === 'alist' ? 1 : 0])));
  installGlobal('localStorage', storage);
  try {
    const { fetcher, calls } = fakeFetch(() => okJson([feature('a', 'Alpha')]));
    const fresh = await freshStamps();
    assert.deepEqual(await fresh.loadPool(fetcher), snapshot);
    assert.deepEqual(calls, []);
  } finally {
    restoreGlobals();
  }
});

test('a failed fetch is remembered: the next loadPool on the same page does not fetch again', async () => {
  installGlobal('localStorage', memoryStorage()); // no snapshot
  try {
    const fresh = await freshStamps();
    const failing = fakeFetch(() => ({ ok: false, json: async () => [] }));
    assert.deepEqual(await fresh.loadPool(failing.fetcher), []);
    const next = fakeFetch(() => okJson([feature('a', 'Alpha')]));
    assert.deepEqual(await fresh.loadPool(next.fetcher), [], 'the failed result is kept for the page');
    assert.deepEqual(next.calls, [], 'no second fetch after a failure');
    assert.equal(failing.calls.length, 1);

    // The same when the fetch itself throws (offline), which takes another path than a refused response.
    const offline = await freshStamps();
    const throwing = fakeFetch(() => { throw new Error('offline'); });
    assert.deepEqual(await offline.loadPool(throwing.fetcher), []);
    const online = fakeFetch(() => okJson([feature('a', 'Alpha')]));
    assert.deepEqual(await offline.loadPool(online.fetcher), []);
    assert.deepEqual(online.calls, [], 'no second fetch after a thrown one either');
  } finally {
    restoreGlobals();
  }
});

test('a localStorage that throws when touched still gives a pool and no error', async () => {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('blocked'); } });
  try {
    const fresh = await freshStamps();
    const { fetcher, calls } = fakeFetch(() => okJson([feature('a', 'Rijksmuseum', { wikidata: 'Q190804' })]));
    assert.deepEqual((await fresh.loadPool(fetcher)).map(p => p.id), ['a'], 'the fetch still runs');
    assert.deepEqual(calls, [LANDMARKS_URL]);
    const freshFailing = await freshStamps();
    const failing = fakeFetch(() => ({ ok: false, json: async () => [] }));
    assert.deepEqual(await freshFailing.loadPool(failing.fetcher), [], 'a failed fetch is an empty pool, not an error');
    const freshLocal = await freshStamps();
    const globalFake = fakeFetch(() => okJson([feature('a', 'Rijksmuseum', { wikidata: 'Q190804' })]));
    installGlobal('fetch', globalFake.fetcher);
    const view = await freshLocal.loadLocalStamps();
    assert.deepEqual(view.all(), [], 'no stamps readable from blocked storage');
    assert.deepEqual(view.progress(), {
      earned: 0, total: 1, byTier: { alist: { earned: 0, total: 1 }, other: { earned: 0, total: 0 } },
    });
    assert.deepEqual(globalFake.calls, [LANDMARKS_URL]);
  } finally {
    restoreGlobals();
  }
});

test('the fetched extract goes through collectiblePool: thin and far features are not in the pool', async () => {
  installGlobal('localStorage', memoryStorage()); // no snapshot
  try {
    const fresh = await freshStamps();
    const { fetcher } = fakeFetch(() => okJson([
      feature('a', 'Rijksmuseum', { wikidata: 'Q190804' }), // teachable, A-list by name
      feature('b', 'Bare Name', { wikipediaUrl: undefined, wikipediaExtract: undefined, funFact: '' }), // not a teachable destination
      feature('c', 'Far Fort', { center: [52.2, 5.2] }), // more than 4 km from the centre
    ]));
    const pool = await fresh.loadPool(fetcher);
    assert.deepEqual(pool.map(p => [p.id, p.tier]), [['a', 'alist']]);
  } finally {
    restoreGlobals();
  }
});

test('loadLocalStamps reads stamps and the stored pool from localStorage', async () => {
  const storage = memoryStorage();
  storage.setItem(POI_STAMPS_STORAGE_KEY, JSON.stringify({
    a: { id: 'a', kind: 'poi', name: 'Alpha', firstEarnedAt: 5, lastEarnedAt: 5, how: 'named', count: 1 },
  }));
  storage.setItem(POI_STAMP_POOL_STORAGE_KEY, JSON.stringify([['a', 1], ['b', 0]]));
  installGlobal('localStorage', storage);
  try {
    const view = await loadLocalStamps();
    assert.deepEqual(view.all().map(r => r.id), ['a']);
    assert.equal(view.progress().earned, 1);
    assert.equal(view.progress().total, 2);
  } finally {
    restoreGlobals();
  }
});

test('loadLocalStamps from a fresh page fetches the pool when no snapshot is stored', async () => {
  const storage = memoryStorage();
  storage.setItem(POI_STAMPS_STORAGE_KEY, JSON.stringify({
    a: { id: 'a', kind: 'poi', name: 'Alpha', firstEarnedAt: 5, lastEarnedAt: 5, how: 'named', count: 1 },
  }));
  installGlobal('localStorage', storage);
  const { fetcher, calls } = fakeFetch(() => okJson([feature('a', 'Alpha')]));
  installGlobal('fetch', fetcher);
  try {
    const fresh = await freshStamps();
    const view = await fresh.loadLocalStamps();
    assert.deepEqual(view.all().map(r => r.id), ['a']);
    assert.equal(view.progress().earned, 1, 'the fetched pool has the one landmark');
    assert.equal(view.progress().total, 1);
    assert.deepEqual(calls, [LANDMARKS_URL]);
  } finally {
    restoreGlobals();
  }
});
