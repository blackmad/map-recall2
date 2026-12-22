import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NUDGE_MAX, brickOf, decodePaving, encodeLook, lookOf, sunlitPaving, useOf } from './looks.js';

test('only brick takes a look of its own', () => {
  assert.equal(brickOf('Straatbaksteen'), 'baked'); assert.equal(brickOf('Betonstraatstenen'), 'concrete');
  for (const t of ['Tegels', 'Dichte deklagen', '', null]) assert.equal(brickOf(t), null);
});
test('road, bay and pavement of one brick differ, and the pavement lies in running bond', () => {
  const [r, b, p] = (['road', 'bay', 'pavement'] as const).map(u => lookOf('baked', u));
  assert.equal(new Set([r, b, p].map(l => l.rgb.join())).size, 3);
  assert.deepEqual([r.run, b.run, p.run], [false, false, true]); assert.equal(useOf('verge'), null);
});
test('a photo reading moves the colour a little, never far', () => {
  const base = lookOf('baked', 'road').rgb, wild = lookOf('baked', 'road', [255, 10, 150], [150, 140, 130]).rgb;
  wild.forEach((v, i) => assert.ok(Math.abs(v / base[i] - 1) <= NUDGE_MAX + 0.01));
  assert.deepEqual(lookOf('baked', 'road', [150, 140, 130], [150, 140, 130]).rgb, base);
});
test('shade, glare and white lines are not read as paving', () => {
  assert.ok(sunlitPaving([155, 139, 132])); assert.ok(!sunlitPaving([70, 72, 85])); assert.ok(!sunlitPaving([230, 230, 228]));
});
test('looks round-trip, and a file for another road cell is ignored', () => {
  const l = lookOf('concrete', 'pavement'), cell = { version: 1 as const, key: '0_0', surfaces: 9, looks: [encodeLook(4, l)] };
  assert.deepEqual(decodePaving(cell, 9).get(4)!.rgb, l.rgb); assert.ok(decodePaving(cell, 9).get(4)!.run);
  assert.equal(decodePaving(cell, 10).size, 0);
});
