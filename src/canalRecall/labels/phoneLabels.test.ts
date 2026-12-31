import { test } from 'node:test';
import assert from 'node:assert/strict';
import { labelBudget } from './labelPlan.ts';

test('a phone names half as many places on the map; a computer and a tablet keep theirs', () => {
  assert.equal(labelBudget(2, 402 * 712), 2);
  assert.equal(labelBudget(2, 844 * 390), 2);
  assert.ok(labelBudget(250, 402 * 712) > 2, 'from the air there is room for more');
  assert.equal(labelBudget(2, 1440 * 900), 6);
  assert.ok(labelBudget(2, 820 * 1180) >= 4);
});
