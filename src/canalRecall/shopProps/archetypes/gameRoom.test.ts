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

// Named regression (note 8318be3f, Coolblue Bilderdijkstraat, NL.IMBAG.Pand.0363100012233514): its 7.5 m window bay
// (12.57-20.07 m on the run) straddles a piece set back 0.167 m and a flush one, so the one-flush-piece rule cut no room.
test('roomPieces: a bay over a shallow step is cut piece by piece; a deep step or a gap keeps the goods', async () => {
  const { roomPieces, ROOM_STEP_MAX_M } = await import('../../threeBuildingMesh.js');
  const coolblue = [[0, 4.66, 0.452], [4.66, 7, 0.262], [7, 15.58, 0.167], [15.58, 24.1, 0], [24.1, 32.7, 0]].map(([t0, t1, backM]) => ({ t0, t1, backM }));
  const pieces = roomPieces(coolblue, 12.57, 20.07)!;
  assert.deepEqual(pieces.map(([q, a, z]) => [q.t0, +a.toFixed(2), +z.toFixed(2)]), [[7, 12.57, 15.58], [15.58, 15.58, 20.07]]);
  assert.equal(roomPieces(coolblue, 2, 6), null, 'over a 0.45 m step');
  assert.ok(ROOM_STEP_MAX_M < 0.452);
  assert.equal(roomPieces([{ t0: 0, t1: 3, backM: 0 }, { t0: 3.4, t1: 8, backM: 0 }], 1, 6), null, 'a gap in the run');
});

// Named regression: LOS, Reguliersbreestraat (NL.IMBAG.Pand.0363100012179632). The wall behind the first 1.8 m of its
// window lies 0.51 m back, so no room was cut and the whole window showed a flat, blurry picture.
test('roomPieces: a room of the shared kit may stand behind a wall that lies further back', async () => {
  const { roomPieces, KIT_ROOM_STEP_MAX_M } = await import('../../threeBuildingMesh.js');
  const los = [[0, 1.76, 0.509], [1.75, 1.97, 0.229], [1.94, 9.85, 0]].map(([t0, t1, backM]) => ({ t0, t1, backM }));
  assert.equal(roomPieces(los, 0.52, 8.27), null);
  assert.equal(roomPieces(los, 0.52, 8.27, KIT_ROOM_STEP_MAX_M)?.length, 3);
});
