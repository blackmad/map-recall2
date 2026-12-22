import test from 'node:test';
import assert from 'node:assert/strict';
import { archetypeFor } from './theme.ts';
import { BRAND_ROOMS } from './brandRooms.ts';

test("known brands show what they sell (David 2026-12-22, Kalverstraat: Timberland, Gymshark, Captain Candy)", () => {
  assert.equal(archetypeFor('clothes', 'timberland'), 'shoes', 'boots, not dresses');
  assert.equal(archetypeFor('boutique', 'gymshark'), 'sports', 'gym wear, not dresses');
  assert.equal(archetypeFor('nuts', 'captain-candy'), 'candy', 'sweets, not spice sacks');
  assert.equal(archetypeFor('boutique', 'nike'), 'sports');
  assert.equal(archetypeFor('shoes', 'vanharen'), 'vanharen', "a brand's own room wins");
  assert.equal(archetypeFor('clothes', 'h-m'), 'clothes', 'an unlisted brand keeps its template');
});

test('?brandRooms=0 restores the template room', () => {
  const g = globalThis as { __canalRecallBrandRooms?: boolean };
  g.__canalRecallBrandRooms = false;
  try { assert.equal(archetypeFor('clothes', 'timberland'), 'clothes'); } finally { delete g.__canalRecallBrandRooms; }
});

test('a brand is in one room only', () => {
  const all = Object.values(BRAND_ROOMS).flat();
  assert.equal(new Set(all).size, all.length);
});
