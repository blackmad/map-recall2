import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lettering } from './landmarkFronts.js';

test('a front spells its name: letters of several strokes inside the sign, not one block a letter', () => {
  const boxes = lettering(1, 5, 3, 3.5, 0.1, '#fff', 'WINKEL');
  assert.ok(boxes.length > 6 * 4, `${boxes.length} strokes`);
  for (const b of boxes) assert.ok(b.x0 >= 1 - 1e-9 && b.x1 <= 5 + 1e-9 && b.z0 >= 3 - 1e-9 && b.z1 <= 3.5 + 1e-9);
  assert.notDeepEqual(boxes, lettering(1, 5, 3, 3.5, 0.1, '#fff', 'LEKNIW'));
});
