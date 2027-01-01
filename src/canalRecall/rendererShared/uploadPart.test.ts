import assert from 'node:assert/strict';
import test from 'node:test';
import { BufferAttribute } from 'three';
import { MAX_PARTS, uploadFirst, uploadPart } from './uploadPart.ts';

const attribute = (n: number) => new BufferAttribute(new Uint8Array(n), 1);

test('a kind of tree with none in view sends nothing', () => {
  const a = attribute(100);
  uploadFirst(a, 0); assert.equal(a.version, 0);
  uploadFirst(a, 32); uploadFirst(a, 16);
  assert.deepEqual([a.version, a.updateRanges], [2, [{ start: 0, count: 16 }]]);
});

test('parts add up until they are sent: joined where they touch, one span when there are many', () => {
  const a = attribute(1000);
  uploadPart(a, 10, 5); uploadPart(a, 15, 5); uploadPart(a, 12, 3); uploadPart(a, 40, 2);
  assert.deepEqual(a.updateRanges, [{ start: 10, count: 10 }, { start: 40, count: 2 }]);
  for (let i = 0; i < MAX_PARTS; i++) uploadPart(a, 100 + 20 * i, 3);
  const covered = (k: number) => a.updateRanges.some(r => k >= r.start && k < r.start + r.count);
  for (const k of [10, 19, 40, 41, 100, 102, 100 + 20 * (MAX_PARTS - 1) + 2]) assert.ok(covered(k), `${k} is sent`);
  assert.ok(a.updateRanges.length <= MAX_PARTS && !covered(9) && !covered(100 + 20 * MAX_PARTS));
});
