import assert from 'node:assert/strict';
import { test } from 'node:test';
import { outcomeOf, review } from './parse-deck-review.ts';
import { approved, pairOf } from '../whats-new/check-ground-verdicts.ts';
import type { Key, Manifest } from '../ground-sheet/compose.ts';

const key: Key = { 1: { after: 2, hashes: { 'desktop-air': ['b1', 'a1'] } }, 2: { after: 1, hashes: {} } };
const manifest = { 1: { id: 'one' }, 2: { id: 'two' } } as unknown as Manifest;

test('the after winning, tying and losing', () => {
  assert.equal(outcomeOf({ n: 1, pick: '2', broken: 'none', reason: '' }, 2).outcome, 'win');
  assert.equal(outcomeOf({ n: 1, pick: 'tie', broken: 'both', reason: '' }, 2).outcome, 'tie');
  assert.equal(outcomeOf({ n: 1, pick: '1', broken: 'none', reason: '' }, 2).outcome, 'loss');
  // The after closer but broken where the before is not: a loss.
  assert.equal(outcomeOf({ n: 1, pick: '2', broken: '2', reason: '' }, 2).outcome, 'loss');
  assert.equal(outcomeOf({ n: 1, pick: '1', broken: '2', reason: '' }, 1).outcome, 'win');
});

test('an answer out of format or missing a place is invalid', () => {
  const ok = review('01 2 broken: none the deck spans\n02 tie broken: none same', key, manifest);
  assert.equal(ok.valid, true);
  assert.equal(ok.losses, 0);
  const missing = review('01 2 broken: none the deck spans', key, manifest);
  assert.equal(missing.valid, false);
  const bad = review('01 2 the deck spans\n02 tie broken: none same', key, manifest);
  assert.equal(bad.valid, false);
});

test('the What\'s New guard reads pairs and verdicts', () => {
  assert.deepEqual(pairOf({ date: 'd', title: 't', images: [{ src: 'x-before.jpg' }, { src: 'x-after.jpg' }] }), { before: 'x-before.jpg', after: 'x-after.jpg' });
  assert.equal(pairOf({ date: 'd', title: 't', images: [{ src: 'x.jpg' }] }), null);
  assert.equal(approved([{ outcome: 'win', pairs: [{ row: 'r', before: 'b', after: 'a' }] }], 'b', 'a'), true);
  assert.equal(approved([{ outcome: 'tie', pairs: [{ row: 'r', before: 'b', after: 'a' }] }], 'b', 'a'), false);
});
