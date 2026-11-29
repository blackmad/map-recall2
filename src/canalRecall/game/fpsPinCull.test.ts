// Run: node --import tsx --test src/canalRecall/game/fpsPinCull.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { fpsPinCullOn, fpsPinShown, PinSightCache, PIN_SIGHT_TTL_MS } from './fpsPinCull';

// Named regression (feedback 6297869b, Van Baerlestraat 70): in first person a pin whose place a nearer building hides
// is not drawn; the chase view and `?fpsPinCull=0` draw it as before.
test('first person hides a pin behind a building; chase and the off-switch draw it', () => {
  const blocked = () => true;
  const base = { key: 'concertgebouw', x: 10, y: 20, now: 0, test: blocked };
  assert.equal(fpsPinShown({ ...base, fps: true, on: true, cache: new PinSightCache() }), false);
  assert.equal(fpsPinShown({ ...base, fps: false, on: true, cache: new PinSightCache() }), true);
  assert.equal(fpsPinShown({ ...base, fps: true, on: false, cache: new PinSightCache() }), true);
  assert.equal(fpsPinShown({ ...base, fps: true, on: true, cache: new PinSightCache(), test: null }), true);
  assert.equal(fpsPinShown({ ...base, fps: true, on: true, cache: new PinSightCache(), test: () => false }), true);
  // Unknown (no footprints yet): drawn.
  assert.equal(fpsPinShown({ ...base, fps: true, on: true, cache: new PinSightCache(), test: () => null }), true);
});

test('a verdict is reused within the TTL and re-asked after it or when the place moves', () => {
  const cache = new PinSightCache();
  let calls = 0, answer = true;
  const t = () => { calls++; return answer; };
  assert.equal(cache.hidden('a', 1, 1, 0, t), true);
  answer = false;
  assert.equal(cache.hidden('a', 1, 1, PIN_SIGHT_TTL_MS - 1, t), true);
  assert.equal(calls, 1);
  assert.equal(cache.hidden('a', 1, 1, PIN_SIGHT_TTL_MS + 1, t), false);
  assert.equal(calls, 2);
  answer = true;
  assert.equal(cache.hidden('a', 2, 1, PIN_SIGHT_TTL_MS + 2, t), true);
  assert.equal(calls, 3);
  cache.clear();
  assert.equal(cache.hidden('a', 2, 1, PIN_SIGHT_TTL_MS + 3, t), true);
  assert.equal(calls, 4);
});

test('?fpsPinCull=0 is the off-switch', () => {
  assert.equal(fpsPinCullOn(''), true);
  assert.equal(fpsPinCullOn('?fpsPinCull=1'), true);
  assert.equal(fpsPinCullOn('?engine=own&fpsPinCull=0'), false);
});
