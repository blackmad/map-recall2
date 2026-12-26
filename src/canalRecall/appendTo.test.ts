import test from 'node:test';
import assert from 'node:assert/strict';
import { appendTo } from './threeBuildingMesh';

test('appendTo keeps the order and takes a list too long for push(...items) (CANAL-RECALL-Y)', () => {
  const long = Array.from({ length: 1_000_000 }, (_, i) => i);
  const target = [-1];
  assert.throws(() => { [].push(...(long as never[])); }, RangeError);
  appendTo(target, long);
  assert.equal(target.length, 1_000_001);
  assert.deepEqual([target[0], target[1], target.at(-1)], [-1, 0, 999_999]);
});
