import assert from 'node:assert/strict';
import test from 'node:test';
import { edgeSquares } from './edgeSquares.js';
import type { Vec2 } from './surface.js';

test('every point of every edge lies in a square that is told', () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ring: Vec2[] = Array.from({ length: 40 }, () => [rnd() * 200 - 100, rnd() * 200 - 100]);
  ring.push([ring[39][0], ring[39][1] + 12], [ring[39][0] + 9, ring[39][1] + 12]); // an upright and a level edge
  const hit = edgeSquares([ring], 5);
  for (let k = 0, p = ring.length - 1; k < ring.length; p = k++) for (let t = 0; t <= 1; t += 0.01) {
    const x = ring[p][0] + (ring[k][0] - ring[p][0]) * t, y = ring[p][1] + (ring[k][1] - ring[p][1]) * t;
    assert.ok(hit(x, y, x, y), `${x}, ${y}`);
  }
});

test('the inside of a field and the land outside it have no edge', () => {
  const hit = edgeSquares([[[0, 0], [50, 0], [50, 50], [0, 50]]], 5);
  assert.equal(hit(11, 11, 14, 14), false);
  assert.equal(hit(61, 11, 64, 14), false);
  assert.equal(hit(46, 11, 54, 14), true);
});
