import assert from 'node:assert/strict';
import test from 'node:test';
import { shopfrontScene } from './shopfrontScene.js';
import { chainOwnFront, RETAIL_CHAINS } from './retailChains.js';

test('a gallery front is the game\'s own: walls, a sign and a furnished room, the same on every visit', () => {
  for (const e of [{ id: 'ah', kind: 'chain', template: 'ah' }, { id: 'brownBar', kind: 'template', template: 'brownBar', word: 'PAPENEILAND' }] as const) {
    const a = shopfrontScene(e), b = shopfrontScene(e);
    assert.ok(a.walls.vertexCount > 500, `${e.id}: ${a.walls.vertexCount} vertices`);
    assert.ok(a.walls.kitRooms?.length, `${e.id}: no room`);
    assert.equal(a.walls.vertexCount, b.walls.vertexCount);
  }
});

test('every chain that draws its own front has a room behind its window', () => {
  const bare = Object.entries(RETAIL_CHAINS).filter(([id]) => chainOwnFront(id)).filter(([id, c]) => !shopfrontScene({ id, kind: 'chain', template: c.template }).walls.kitRooms?.length).map(([id]) => id);
  assert.deepEqual(bare, []);
});
