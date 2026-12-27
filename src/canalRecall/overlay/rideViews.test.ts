import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseRideView, rideViewNow, rideViewsOn, viewTilts } from './rideViews.ts';
import { viewModeOnScreen } from '../game/preferences.ts';

const memory = (stored: Record<string, string> = {}) => ({ getItem: (k: string) => stored[k] ?? null, setItem: (k: string, v: string) => { stored[k] = v; }, stored });

test('a flat map is its own choice, whatever camera is remembered', () => {
  assert.equal(rideViewNow('north', { localStorage: memory({ canalRecallCam: 'fps' }) }), 'north');
  assert.equal(chooseRideView('heading', {}), 'heading');
});

test('before the engine is up the camera is remembered, and shown as chosen', () => {
  const localStorage = memory();
  assert.equal(chooseRideView('close', { localStorage }), 'chase');
  assert.equal(localStorage.stored.canalRecallCam, 'close');
  assert.equal(rideViewNow('chase', { localStorage }), 'close');
});

test('in a ride the engine is asked and told', () => {
  let cam: 'chase' | 'close' | 'fps' = 'chase';
  const host = { canalRecallGame: { vectorMap: { camViewNow: () => cam, setCamView: (v: typeof cam) => { cam = v; } } } };
  assert.equal(chooseRideView('fps', host), 'chase');
  assert.equal(rideViewNow('chase', host), 'fps');
});

test('the tilt and spin sliders show only where they move something', () => {
  assert.deepEqual((['north', 'heading', 'chase', 'close', 'fps'] as const).map(v => viewTilts(v, true)), [false, false, false, false, false]);
  assert.deepEqual((['chase', 'close', 'fps'] as const).map(v => viewTilts(v, false)), [true, true, false]);
});

test('a phone rides its flat map north up, whatever was saved; a computer keeps both', () => {
  assert.deepEqual(rideViewsOn(true), ['north', 'chase', 'close', 'fps']);
  assert.ok(rideViewsOn(false).includes('heading'));
  assert.equal(viewModeOnScreen('heading', true), 'north');
  assert.equal(viewModeOnScreen('heading', false), 'heading');
  assert.equal(viewModeOnScreen('chase', true), 'chase');
});
