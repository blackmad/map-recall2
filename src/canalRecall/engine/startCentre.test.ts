import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_CENTRE, headingCentre, isDefaultCentre, linkedStart } from './startCentre.js';

test('a share link points the view at its start, not its centre', () => {
  assert.deepEqual(linkedStart('#race=52.3700,4.9000,52.3767,4.9012,52.3727,4.9004'), [4.9012, 52.3767]);
});

test('no link, a broken one and another city give no start', () => {
  for (const hash of ['', null, undefined, '#race=1,2,3', '#race=52.37,4.9,x,4.9,52.37,4.9', '#race=52.09,5.12,52.09,5.12,52.10,5.11', '#other']) assert.equal(linkedStart(hash), null);
});

test('a chosen start is headed for only inside the extract', () => {
  assert.deepEqual(headingCentre(52.36, 4.88), [4.88, 52.36]);
  assert.equal(headingCentre(51.92, 4.48), null);
  assert.equal(headingCentre(undefined, 4.88), null);
});

test('isDefaultCentre: only the untouched default, not a start a metre off it', () => {
  assert.equal(isDefaultCentre(DEFAULT_CENTRE[0], DEFAULT_CENTRE[1]), true);
  assert.equal(isDefaultCentre(DEFAULT_CENTRE[0] + 1e-5, DEFAULT_CENTRE[1]), false);
});
