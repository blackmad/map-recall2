import assert from 'node:assert/strict';
import test from 'node:test';
import { FILL, filled, restsOf } from './density.js';
import { MODULES } from './modules.js';
import { PLANS, type Kind } from './plans.js';

test('every trade has a fullness, and its rests exist', () => {
  for (const k of Object.keys(PLANS) as Kind[]) { assert.ok(FILL[k] > 0 && FILL[k] <= 1, k); for (const r of restsOf(k)) assert.ok(MODULES.some(m => m.id === r), r); }
});
test('a dentist is emptier than a boutique, a boutique than a toko (David 2026-12-23)', () => {
  assert.ok(FILL.dental < FILL.boutique && FILL.boutique < FILL.toko);
});
test('the full places are spread, and there is always one', () => {
  for (const from of [0, 1, 2]) {
    assert.equal(Array.from({ length: 6 }, (_, i) => filled(i, 6, 0.5, from)).filter(Boolean).length, 3);
    assert.equal(filled(0, 1, 0.1, from), true);
    const row = Array.from({ length: 8 }, (_, i) => filled(i, 8, 0.5, from)); assert.ok(!row.some((v, i) => v && row[i + 1] && row[i + 2]), 'no clump');
  }
});
