import test from 'node:test';
import assert from 'node:assert/strict';
import { groundWorkerUrl } from './roomyWorkerUrl.js';

const GROUND = 'https://x/js/own-ground-worker.bundle.js?v=3-rails';

test('the ground worker starts as it is unless room is asked for', () => {
  for (const search of ['', '?groundRoom=0', '?groundRoom=x', '?groundRoom=99999']) assert.equal(groundWorkerUrl(GROUND, search), GROUND);
});

test('with room it starts through the roomy worker, in the same folder and version', () => {
  const url = new URL(groundWorkerUrl(GROUND, '?groundRoom=1'));
  assert.equal(url.pathname, '/js/roomy-worker.bundle.js');
  assert.deepEqual(Object.fromEntries(url.searchParams), { room: '128', run: 'own-ground-worker.bundle.js', v: '3-rails' });
  assert.equal(new URL(groundWorkerUrl(GROUND, '?groundRoom=64')).searchParams.get('room'), '64');
});
