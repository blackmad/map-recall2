import assert from 'node:assert/strict';
import { test } from 'node:test';
import { floatingParts, type SurfacePiece } from './floatingParts.ts';

/** A closed box, model metres (y up). */
function box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, material = 'brick'): SurfacePiece {
  const positions = [x0, x1].flatMap(x => [y0, y1].flatMap(y => [z0, z1].flatMap(z => [x, y, z])));
  const quad = (a: number, b: number, c: number, d: number) => [a, b, c, a, c, d];
  return { positions, indices: [...quad(0, 1, 3, 2), ...quad(4, 5, 7, 6), ...quad(0, 1, 5, 4), ...quad(2, 3, 7, 6), ...quad(0, 2, 6, 4), ...quad(1, 3, 7, 5)], material };
}
const tower = box(0, 10, 0, 12, 0, 10);

test('a storey over a lower roof is reported with its height and material (Houthavens)', () => {
  const [p, ...rest] = floatingParts([tower, box(0, 10, 15, 18, 0, 10, 'dark')]);
  assert.equal(rest.length, 0);
  assert.deepEqual([p.bottom, p.top, p.size, p.materials], [15, 18, 10, ['dark']]);
  assert.ok(Math.abs(p.area - 320) < 1e-6);
});

test('a storey on the roof, a balcony on the wall and a gate span between two towers do not float', () => {
  assert.deepEqual(floatingParts([tower, box(1, 9, 12, 15, 1, 9)]), []);
  assert.deepEqual(floatingParts([tower, box(10, 12, 5, 6, 2, 6)]), []);
  assert.deepEqual(floatingParts([tower, box(20, 30, 0, 12, 0, 10), box(10, 20, 8, 10, 4, 6)]), []);
});

test('a gap a cube wide is contact, a metre is not; small things and things near the ground are left alone', () => {
  assert.equal(floatingParts([tower, box(1, 9, 12.1, 15, 1, 9)]).length, 0);
  assert.equal(floatingParts([tower, box(1, 9, 13, 15, 1, 9)]).length, 1);
  assert.equal(floatingParts([tower, box(1, 2, 14, 15, 1, 2)]).length, 0);
  assert.equal(floatingParts([tower, box(20, 25, 1, 3, 0, 5)]).length, 0);
});
