import assert from 'node:assert/strict';
import test from 'node:test';
import { splitFrontage, UNIT } from './units.js';

test('one tenant owns the whole wall', () => {
  assert.deepEqual(splitFrontage(9, [{ key: 'a', s: 2 }]), [{ key: 'a', s0: 0, s1: 9 }]);
});

test('two tenants split at the midpoint, in wall order', () => {
  assert.deepEqual(splitFrontage(20, [{ key: 'row', s: 14 }, { key: 'cafe', s: 4 }]), [{ key: 'cafe', s0: 0, s1: 9 }, { key: 'row', s0: 9, s1: 20 }]);
});

test('a tenant too close to a higher-priority one gives way', () => {
  const u = splitFrontage(10, [{ key: 'row', s: 5 }, { key: 'b', s: 6 }]);
  assert.deepEqual(u, [{ key: 'row', s0: 0, s1: 10 }]);
});

test('the first tenant keeps a unit however many crowd in; the rest stay at least minM', () => {
  const u = splitFrontage(8, [{ key: 0, s: 4 }, { key: 1, s: 3.5 }, { key: 2, s: 4.5 }, { key: 3, s: 7.9 }]);
  assert.ok(u.some(x => x.key === 0));
  for (const x of u) assert.ok(x.s1 - x.s0 >= UNIT.minM - 1e-9);
  assert.equal(u[0].s0, 0); assert.equal(u[u.length - 1].s1, 8);
});

test('a wall shorter than minM holds nobody; positions off the wall clamp', () => {
  assert.deepEqual(splitFrontage(2, [{ key: 'a', s: 1 }]), []);
  assert.deepEqual(splitFrontage(12, [{ key: 'a', s: -3 }, { key: 'b', s: 40 }]), [{ key: 'a', s0: 0, s1: 6 }, { key: 'b', s0: 6, s1: 12 }]);
});
