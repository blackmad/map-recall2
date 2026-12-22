// Run: node --import tsx --test src/canalRecall/rendererShared/knownGround.test.ts
import assert from 'node:assert/strict';
import test from 'node:test';
import { onKnownGround } from './knownGround';

test('things wait for the ground under them, and all stand in a flat world', () => {
  const things = [{ lng: 4.78, lat: 52.36 }, { lng: 4.9, lat: 52.37 }];
  assert.deepEqual(onKnownGround(things, ([lng]) => (lng < 4.8 ? undefined : 0)), [things[1]], 'a known height of 0 counts');
  assert.deepEqual(onKnownGround(things, () => null), []);
  assert.deepEqual(onKnownGround(things, null), things);
});
