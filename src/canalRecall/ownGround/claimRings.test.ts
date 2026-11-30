import assert from 'node:assert/strict';
import test from 'node:test';
import { nearRing, nearRings } from './claimRings';
import { groundSlicesFlag } from './frameBudget';

test('the boxed test answers exactly as the walk over every ring and edge', () => {
  let s = 12345;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
  const rings: [number, number][][] = [];
  for (let k = 0; k < 40; k++) {
    const cx = rnd() * 1000, cy = rnd() * 1000, n = 3 + Math.floor(rnd() * 6), r = 2 + rnd() * 30;
    rings.push(Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * 2 * Math.PI) * r * (0.5 + rnd()), cy + Math.sin(i / n * 2 * Math.PI) * r * (0.5 + rnd())] as [number, number]));
  }
  rings.push([], [[500, 500], [500, 500]]);
  const boxed = nearRings(rings, 4), walk = nearRings(rings, 4, false);
  let hits = 0;
  for (let i = 0; i < 20000; i++) {
    const x = rnd() * 1000, y = rnd() * 1000, want = rings.some(r => nearRing(r, x, y, 4));
    assert.equal(boxed(x, y), want);
    assert.equal(walk(x, y), want);
    if (want) hits++;
  }
  assert.ok(hits > 100, 'the sample reaches the rings');
  // On the grown box's edge and just inside a vertex's reach.
  const sq: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10]], one = nearRings([sq], 4);
  assert.equal(one(-4, 5), false, 'exactly clearM from an edge is not nearer than clearM');
  assert.equal(one(-3.999, 5), true);
  assert.equal(one(5, 5), true, 'inside');
  assert.equal(one(-3, -3), false, '4.24 m from the corner');
  assert.equal(one(Number.NaN, 5), false);
});

test('?groundSlices=0 is the off arm; on by default', () => {
  assert.equal(groundSlicesFlag(''), true);
  assert.equal(groundSlicesFlag('?groundSlices=0'), false);
  assert.equal(groundSlicesFlag('?a=1&groundSlices=off'), false);
  assert.equal(groundSlicesFlag('?groundSlices=1'), true);
});
