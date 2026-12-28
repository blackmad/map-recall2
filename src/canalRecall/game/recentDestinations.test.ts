import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  HOME_RECENT_WINDOW,
  RECENT_DESTINATIONS_KEY,
  RECENT_DESTINATIONS_MAX,
  readRecentDestinations,
  recentDestinationsKey,
  recordRecentDestination,
  rememberDestination,
  type RecentStorage,
} from './recentDestinations.ts';

/** A Map-backed storage, as the module header suggests for tests. */
function mapStorage(initial?: Record<string, string>): RecentStorage & { map: Map<string, string> } {
  const map = new Map(Object.entries(initial ?? {}));
  return {
    map,
    getItem: (key) => (map.has(key) ? map.get(key)! : null),
    setItem: (key, value) => { map.set(key, value); },
  };
}

/** A storage whose reads and/or writes throw. */
function throwingStorage(options: { read?: boolean; write?: boolean } = {}): RecentStorage {
  return {
    getItem: () => { if (options.read) throw new Error('read denied'); return null; },
    setItem: () => { if (options.write) throw new Error('write denied'); },
  };
}

test('the pinned limits are what the comments say', () => {
  assert.equal(RECENT_DESTINATIONS_MAX, 12);
  assert.equal(HOME_RECENT_WINDOW, 8);
  assert.equal(RECENT_DESTINATIONS_KEY, 'canalRecall.recentDestinations.v1');
});

test('the key is one bucket per city and start, trimmed, lowercased, whitespace collapsed', () => {
  assert.equal(recentDestinationsKey('amsterdam', 'Dam'), 'amsterdam|dam');
  assert.equal(recentDestinationsKey('amsterdam', '  Dam   Square '), 'amsterdam|dam square');
  assert.notEqual(recentDestinationsKey('amsterdam', 'Dam'), recentDestinationsKey('utrecht', 'Dam'));
  assert.notEqual(recentDestinationsKey('amsterdam', 'Dam'), recentDestinationsKey('amsterdam', 'Dam Square'));
});

test('rememberDestination puts the new id first, deduplicates, and bounds the list', () => {
  assert.deepEqual(rememberDestination([], 'a'), ['a']);
  assert.deepEqual(rememberDestination(['a'], 'b'), ['b', 'a']);
  assert.deepEqual(rememberDestination(['a', 'b'], 'a'), ['a', 'b'], 'a repeat moves to the front, no duplicate');
  assert.deepEqual(rememberDestination(['a', 'b'], ''), ['a', 'b'], 'an empty id changes nothing');
  const twelve = Array.from({ length: 12 }, (_, i) => `d${i}`);
  const added = rememberDestination(twelve, 'new');
  assert.equal(added.length, 12, '13 entries are cut back to the max');
  assert.deepEqual(added, ['new', ...twelve.slice(0, 11)], 'the oldest is dropped');
  assert.deepEqual(rememberDestination(twelve, 'd0'), twelve, 're-adding an existing id keeps all 12');
  assert.deepEqual(rememberDestination(['a', 'b', 'c'], 'd', 2), ['d', 'a'], 'a custom max is honoured');
});

test('record then read round-trips through the Map-backed storage, most recent first', () => {
  const storage = mapStorage();
  const key = recentDestinationsKey('amsterdam', 'Home');
  assert.deepEqual(readRecentDestinations(storage, key), [], 'nothing stored yet');
  assert.deepEqual(recordRecentDestination(storage, key, 'rix'), ['rix']);
  assert.deepEqual(recordRecentDestination(storage, key, 'westerkerk'), ['westerkerk', 'rix']);
  assert.deepEqual(readRecentDestinations(storage, key), ['westerkerk', 'rix']);
  // it really is JSON under the single well-known key
  assert.deepEqual(JSON.parse(storage.map.get(RECENT_DESTINATIONS_KEY)!), { 'amsterdam|home': ['westerkerk', 'rix'] });
  // another start is a separate bucket
  const other = recentDestinationsKey('amsterdam', 'Work');
  assert.deepEqual(readRecentDestinations(storage, other), []);
  assert.deepEqual(recordRecentDestination(storage, other, 'artis'), ['artis']);
  assert.deepEqual(readRecentDestinations(storage, key), ['westerkerk', 'rix'], 'the first bucket is untouched');
});

test('broken stored data reads as empty or as clean strings only', () => {
  const key = 'amsterdam|home';
  assert.deepEqual(readRecentDestinations(mapStorage({ [RECENT_DESTINATIONS_KEY]: 'not json{' }), key), []);
  assert.deepEqual(readRecentDestinations(mapStorage({ [RECENT_DESTINATIONS_KEY]: '["a"]' }), key), [], 'a bare array is not a bucket map');
  assert.deepEqual(readRecentDestinations(mapStorage({ [RECENT_DESTINATIONS_KEY]: 'null' }), key), []);
  assert.deepEqual(readRecentDestinations(mapStorage({ [RECENT_DESTINATIONS_KEY]: '{"amsterdam|home":"nope"}' }), key), [], 'a non-array bucket is dropped');
  assert.deepEqual(
    readRecentDestinations(mapStorage({ [RECENT_DESTINATIONS_KEY]: '{"amsterdam|home":[1,"a",null,"b",{}]}' }), key),
    ['a', 'b'],
    'non-string entries are filtered out',
  );
  assert.deepEqual(readRecentDestinations(mapStorage({ [RECENT_DESTINATIONS_KEY]: '{"other":[]}' }), key), []);
  // an array payload is rejected wholesale, even its entries look like buckets
  assert.deepEqual(readRecentDestinations(mapStorage({ [RECENT_DESTINATIONS_KEY]: '[["x"]]' }), '0'), []);
  // one broken bucket does not take a good one down with it
  assert.deepEqual(
    readRecentDestinations(mapStorage({ [RECENT_DESTINATIONS_KEY]: '{"amsterdam|home":["a"],"other":"nope"}' }), key),
    ['a'],
  );
});

test('a storage that throws reads as empty and never breaks recording', () => {
  const key = 'amsterdam|home';
  assert.deepEqual(readRecentDestinations(throwingStorage({ read: true }), key), []);
  assert.deepEqual(readRecentDestinations(throwingStorage({ read: true, write: true }), key), []);
  const next = recordRecentDestination(throwingStorage({ write: true }), key, 'rix');
  assert.deepEqual(next, ['rix'], 'the write failure is swallowed, the list still comes back');
  assert.deepEqual(readRecentDestinations(null, key), []);
  assert.deepEqual(readRecentDestinations(undefined, key), []);
  assert.deepEqual(recordRecentDestination(null, key, 'rix'), ['rix'], 'null storage still returns the list');
});

test('the store itself stays bounded at a dozen starts', () => {
  const storage = mapStorage();
  const keys = Array.from({ length: 12 }, (_, i) => `city|s${i}`);
  for (const k of keys) recordRecentDestination(storage, k, 'x');
  assert.equal(Object.keys(JSON.parse(storage.map.get(RECENT_DESTINATIONS_KEY)!)).length, 12);
  // recording under a 13th start drops the oldest other bucket, keeping 12 in all
  recordRecentDestination(storage, 'city|new', 'y');
  const stored = JSON.parse(storage.map.get(RECENT_DESTINATIONS_KEY)!) as Record<string, string[]>;
  assert.equal(Object.keys(stored).length, 12);
  assert.deepEqual(stored['city|new'], ['y']);
  assert.equal(stored['city|s0'], undefined, 'the oldest start was evicted');
  assert.deepEqual(stored['city|s1'], ['x']);
  // recording under an existing start does not evict anyone
  recordRecentDestination(storage, 'city|new', 'z');
  const after = JSON.parse(storage.map.get(RECENT_DESTINATIONS_KEY)!) as Record<string, string[]>;
  assert.equal(Object.keys(after).length, 12);
  assert.deepEqual(after['city|new'], ['z', 'y']);
});

test('eviction never drops the start being recorded, even when it is the oldest', () => {
  const initial: Record<string, string[]> = {};
  for (let i = 0; i < 13; i++) initial[`s${i}`] = [`old${i}`];
  const storage = mapStorage({ [RECENT_DESTINATIONS_KEY]: JSON.stringify(initial) });
  // s0 is the oldest stored start and the one being recorded now; 13 starts -> 12
  const next = recordRecentDestination(storage, 's0', 'new');
  assert.deepEqual(next, ['new', 'old0']);
  const stored = JSON.parse(storage.map.get(RECENT_DESTINATIONS_KEY)!) as Record<string, string[]>;
  assert.equal(Object.keys(stored).length, 12);
  assert.deepEqual(stored['s0'], ['new', 'old0'], 'the recorded start stays');
  assert.equal(stored['s1'], undefined, 'the next-oldest other start is evicted instead');
});
