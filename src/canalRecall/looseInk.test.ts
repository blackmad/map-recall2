import assert from 'node:assert/strict';
import test from 'node:test';
import { looseInk } from './retailFront.js';

test('loose letters stay readable on what is behind them', () => {
  assert.equal(looseInk({ board: '#5a1f1c', ink: '#f3e6c8' }, '#e9e6dd'), '#5a1f1c'); // Rancho: cream on white stucco
  assert.equal(looseInk({ board: '#ffffff', ink: '#f3e6c8' }, '#e9e6dd'), '#2b2724');
  assert.equal(looseInk({ board: '#5a1f1c', ink: '#f3e6c8' }, '#2b3036'), '#f3e6c8'); // reads already: unchanged
});
