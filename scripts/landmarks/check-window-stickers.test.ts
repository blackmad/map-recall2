import assert from 'node:assert/strict';
import test from 'node:test';
import {lowered, NEW_MODEL_MAX, share, verdict} from './check-window-stickers';

test('a recorded model may not rise; under its entry it is stale', () => {
  assert.equal(verdict(0.42, 0.42), 'ok');
  assert.equal(verdict(0.421, 0.42), 'over');
  assert.equal(verdict(0.3, 0.42), 'stale');
});

test('a model without an entry ships at most NEW_MODEL_MAX', () => {
  assert.equal(verdict(NEW_MODEL_MAX, undefined), 'ok');
  assert.equal(verdict(0.21, undefined), 'new-over');
});

test('--write only lowers, and records a new model only within NEW_MODEL_MAX', () => {
  assert.equal(lowered(0.3, 0.42), 0.3);
  assert.equal(lowered(0.5, 0.42), 0.42);
  assert.equal(lowered(0.1, undefined), 0.1);
  assert.equal(lowered(0.9, undefined), undefined);
  assert.equal(share(0.12345), 0.123);
});
