import test from 'node:test';
import assert from 'node:assert/strict';
import { ratchet } from './ratchet.ts';

const kinds = (known: Record<string, number> | null, now: Record<string, number>) => ratchet(known, now).fails.map(f => `${f.key}:${f.kind}`);
test('a known list may only shrink', () => {
  assert.deepEqual(kinds({ a: 3, b: 1 }, { a: 3, b: 1 }), [], 'nothing changed');
  assert.deepEqual(kinds({ a: 3 }, { a: 3, c: 1 }), ['c:new']);
  assert.deepEqual(kinds({ a: 3 }, { a: 4 }), ['a:worse']);
  assert.deepEqual(kinds({ a: 3, b: 1 }, { a: 2 }), ['a:fixed', 'b:fixed'], 'a gain is written down before it can be lost');
});
test('an update never adds to the list or raises a number', () => {
  assert.deepEqual(ratchet({ a: 3, b: 1 }, { a: 5, c: 2 }).next, { a: 3 });
  assert.deepEqual(ratchet({ a: 3 }, { a: 1 }).next, { a: 1 });
  assert.deepEqual(kinds({}, { a: 1 }), ['a:new'], 'an empty list is a clean city, not a first run');
  assert.deepEqual(ratchet(null, { a: 1 }), { fails: [], next: { a: 1 } }, 'no list yet: the first run takes what is there');
});
