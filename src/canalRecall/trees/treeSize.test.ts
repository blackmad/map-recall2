import assert from 'node:assert/strict';
import test from 'node:test';
import { treeSize } from './treeSize.ts';

const C = { height: 10.5, heightClass: 'c. 9 tot 12 m.', planted: 1990 };
test('a measured top that fits the class is taken, with its width in leaf', () => assert.deepEqual(treeSize(C, [9, 4.5], 1.4, 2026), { h: 10.9, w: 7.7, from: 'measured' }));
test('a top just outside the class stays near it', () => assert.equal(treeSize(C, [6, 5], 1.4, 2026).h, 7.8));
test("a neighbour's crown overhead does not make a small tree tall", () => assert.deepEqual(treeSize(C, [19, 8], 1.4, 2026), { h: 10.5, from: 'class' }));
test('a tree planted since the survey has no height on record: sized by its age, not nine metres', () => {
  const t = treeSize({ height: null, heightClass: null, planted: 2023 }, [16, 9], 1.4, 2026);
  assert.equal(t.from, 'age'); assert.ok(t.h > 4 && t.h < 5.5);
});
test('an old tree without a class takes the survey; one it did not see is mostly a young one', () => {
  assert.equal(treeSize({ height: null, planted: 1975 }, [13.3, null], 1.4, 2026).h, 15.5);
  assert.equal(treeSize({ height: null }, null, 1.4, 2026).h, 7);
  assert.equal(treeSize({ height: null }, null, 1.4, 2026, 4.5).h, 4.5);
});
test('a small tree planted since 2000 grew more since the survey than an old one', () => {
  const h = (planted: number) => treeSize({ height: null, planted }, [5, null], 1.4, 2026).h;
  assert.ok(h(1970) < h(2004) && h(2004) < h(2014)); assert.ok(h(2014) < 9);
  assert.equal(treeSize({ height: null, planted: 2014 }, [15, null], 1.4, 2026).h, treeSize({ height: null, planted: 1970 }, [15, null], 1.4, 2026).h);
});
test('a top far under the class puts the tree a third up the class, unless it was planted since', () => {
  assert.equal(treeSize(C, [4, 3], 1.4, 2026).h, 10);
  assert.equal(treeSize({ ...C, planted: 2021 }, [4, 3], 1.4, 2026).h, 9);
});
