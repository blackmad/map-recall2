import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stepOffPaving } from './paved.ts';

const pavement = (x: number) => x >= 0 && x <= 2;

test('a hedge read on the pavement steps back until its whole depth is off it', () => {
  assert.equal(stepOffPaving([1, 0], [1, 0], 0.4, 3, pavement), 1.5);
});
test('a hedge already in the garden stays where it was read', () => {
  assert.equal(stepOffPaving([2.5, 0], [1, 0], 0.4, 3, pavement), 0);
});
test('a hedge with paving as far as it may step is left out', () => {
  assert.equal(stepOffPaving([1, 0], [1, 0], 0.4, 1, pavement), null);
});
