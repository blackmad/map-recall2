import test from 'node:test';
import assert from 'node:assert/strict';
import { buriedCaps } from './buriedCaps';

/** A bar as the kit draws it: its top face and its front, x0..x1 wide, y0..y1 high, z 0..-depth. */
const bar = (x0: number, x1: number, y0: number, y1: number, depth = 0.05): number[] => [
  x0, y1, 0, x1, y1, 0, x0, y1, -depth, x1, y1, 0, x1, y1, -depth, x0, y1, -depth,
  x0, y0, 0, x1, y0, 0, x0, y1, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0,
];

test('a jamb loses the cap under its head rail, and nothing else', () => {
  const head = bar(0, 1, 2.9, 3), jamb = bar(0, 0.05, 1.5, 2.9);
  const out = buriedCaps([head, jamb]);
  assert.deepEqual([...out.keys()], [1]);
  assert.deepEqual([...out.get(1)!], [0, 1]);
});

test('a cap that is wider, deeper or free of the rail stays', () => {
  const head = bar(0, 1, 2.9, 3);
  assert.equal(buriedCaps([head, bar(0.98, 1.05, 1.5, 2.9)]).size, 0, 'sticks out sideways');
  assert.equal(buriedCaps([head, bar(0, 0.05, 1.5, 2.9, 0.08)]).size, 0, 'sticks out in front');
  assert.equal(buriedCaps([head, bar(0, 0.05, 1.5, 2.88)]).size, 0, 'a gap of 2 cm shows it');
  assert.equal(buriedCaps([head, bar(2, 2.05, 1.5, 2.9)]).size, 0, 'another window');
});
