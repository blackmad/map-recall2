// Lane shop-interiors-20261211: `?shop3dInteriors=1` draws the gallery's archetype room behind each room bay.
import test from 'node:test';
import assert from 'node:assert/strict';
import { retailFrontTris } from '../../retailFront.js';

const g = globalThis as { __canalRecallShop3dInteriors?: boolean };
const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 };
const front = (template: string, rooms?: number[]) => retailFrontTris({ template, seed: 'NL.IMBAG.Pand.test', word: 'TEST', ...(rooms ? { rooms } : {}) } as never, e, 0.3, 6.3, 0, 3.6);

test('flag off: a front with room bays draws as before (no rooms unless its template has inside props)', () => {
  g.__canalRecallShop3dInteriors = false;
  try { assert.deepEqual(front('laundry', [0, 1]), front('laundry', [0, 1])); assert.equal(front('laundry', [0, 1]).length, front('laundry').length); }
  finally { delete g.__canalRecallShop3dInteriors; }
});

test('flag on: each room bay holds the archetype room, within a per-shop budget', () => {
  g.__canalRecallShop3dInteriors = true;
  try {
    for (const t of ['ah', 'laundry', 'coffeeBar', 'famServices', 'brownBar', 'eatery']) {
      const plain = front(t).length, roomed = front(t, [0, 1]).length, added = roomed - plain;
      assert.ok(added > 100, `${t}: +${added} tris`);
      assert.ok(added < 4000, `${t}: +${added} tris over two bays`);
    }
  } finally { delete g.__canalRecallShop3dInteriors; }
});
