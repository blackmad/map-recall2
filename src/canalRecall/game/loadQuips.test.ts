import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOAD_QUIP_FADE_MS, LOAD_QUIP_KEYS, LOAD_QUIP_MS, loadQuipAlpha, loadQuipKey, loadQuipOffset } from './loadQuips';
import { en } from '../../i18n/messages/en';
import { nl } from '../../i18n/messages/nl';

test('a quip shows from the first frame and changes on a steady clock', () => {
  assert.equal(loadQuipKey(0), LOAD_QUIP_KEYS[0]);
  assert.equal(loadQuipKey(LOAD_QUIP_MS - 1), LOAD_QUIP_KEYS[0]);
  assert.equal(loadQuipKey(LOAD_QUIP_MS), LOAD_QUIP_KEYS[1]);
  assert.equal(loadQuipKey(5 * LOAD_QUIP_MS + 10), LOAD_QUIP_KEYS[5]);
  assert.equal(loadQuipKey(LOAD_QUIP_KEYS.length * LOAD_QUIP_MS), LOAD_QUIP_KEYS[0]);
});

test('a 10 s load (the start hold cap) shows five different quips, evenly spaced', () => {
  const changes: number[] = [];
  let prev = '';
  for (let t = 0; t < 10_000; t += 50) { const k = loadQuipKey(t, 3); if (k !== prev) { changes.push(t); prev = k; } }
  assert.equal(changes.length, 5);
  for (let i = 1; i < changes.length; i++) assert.equal(changes[i] - changes[i - 1], LOAD_QUIP_MS);
});

test('the offset picks where a load starts and wraps', () => {
  assert.equal(loadQuipKey(0, 3), LOAD_QUIP_KEYS[3]);
  assert.equal(loadQuipKey(0, LOAD_QUIP_KEYS.length + 2), LOAD_QUIP_KEYS[2]);
  assert.equal(loadQuipKey(0, -1), LOAD_QUIP_KEYS[LOAD_QUIP_KEYS.length - 1]);
  assert.equal(loadQuipKey(Number.NaN, Number.NaN), LOAD_QUIP_KEYS[0]);
  assert.equal(loadQuipOffset(0), 0);
  assert.equal(loadQuipOffset(0.9999999), LOAD_QUIP_KEYS.length - 1);
  assert.equal(loadQuipOffset(Number.NaN), 0);
});

test('each quip fades in and out at its slot edges; the first shows at once', () => {
  assert.equal(loadQuipAlpha(0), 1);
  assert.equal(loadQuipAlpha(LOAD_QUIP_MS / 2), 1);
  assert.ok(loadQuipAlpha(LOAD_QUIP_MS - LOAD_QUIP_FADE_MS / 2) < 1);
  assert.ok(loadQuipAlpha(LOAD_QUIP_MS + 1) < 0.1);
  assert.equal(loadQuipAlpha(LOAD_QUIP_MS + LOAD_QUIP_FADE_MS), 1);
});

test('every quip is translated and appears once', () => {
  for (const key of LOAD_QUIP_KEYS) { assert.ok(key in en, key); assert.ok(key in nl, key); }
  assert.equal(new Set(LOAD_QUIP_KEYS).size, LOAD_QUIP_KEYS.length);
});
