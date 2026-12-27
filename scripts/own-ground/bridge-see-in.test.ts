import assert from 'node:assert/strict';
import test from 'node:test';
import { seeIn, type P } from './bridge-see-in';

/** Water where y < 5, land above it, 10 x 10 m; the walls stand on the line between them. */
const mask = { x0: 0, y0: 0, res: 0.5, width: 20, height: 20, texels: Uint8Array.from({ length: 800 }, (_, k) => Math.max(0, Math.min(255, 127.5 + ((Math.floor(k / 40) + 0.5) * 0.5 - 5) * 32))) };
const look = (walls: [P, P][], ground = 2) => seeIn(mask, walls, [0, 0, 10, 10], 0.6, () => ground, () => true);

test('a wall along the whole bank leaves nothing to see in at', () => {
  assert.deepEqual(look([[[0, 5], [10, 5]]]), []);
});
test('a gap in the wall is one place, at the gap', () => {
  const [place, ...more] = look([[[0, 5], [4, 5]], [[5, 5], [10, 5]]]);
  assert.equal(more.length, 0);
  assert.ok(Math.abs(place.at[0] - 4.5) < 0.2 && place.at[1] > 5.3 && place.m2 > 0.5);
});
test('land no higher than one looks needs no wall', () => {
  assert.deepEqual(look([], 0.5), []);
});
