import assert from 'node:assert/strict';
import test from 'node:test';
import { earlyLoadOn } from './earlyLoad.js';

test('touch devices load early, a desktop does not', () => {
  assert.equal(earlyLoadOn('', true), true);
  assert.equal(earlyLoadOn('?travel=car', false), false);
});

test('the page switch decides on any device', () => {
  assert.equal(earlyLoadOn('?travel=car&earlyLoad=1', false), true);
  assert.equal(earlyLoadOn('?earlyLoad=0&travel=car', true), false);
  assert.equal(earlyLoadOn('?earlyLoad=yes', false), false);
});
