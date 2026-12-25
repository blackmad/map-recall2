import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isRoofSlab } from './roofSlab.js';

test('a thin raised part without a stated colour is a roof, not a brick storey', () => {
  assert.ok(isRoofSlab({ id: 'w1239504105' }, 10, 11), 'the RAI south entrance canopy');
  assert.equal(isRoofSlab({ colour: '#b7b1a6' }, 10, 11), false, 'a stated colour stays');
  assert.equal(isRoofSlab({ passage: true }, 3, 4), false, 'a piece over a street belongs to its building');
  assert.equal(isRoofSlab({}, 3, 9), false, 'a storey stays a storey');
  assert.equal(isRoofSlab({}, 0, 1), false, 'a low plinth stays');
});
