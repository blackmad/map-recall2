import assert from 'node:assert/strict';
import test from 'node:test';
import { laserSaddle, type LaserCell } from './laserSaddle.ts';

/** A house 8 m deep and 5 m wide in half-metre cells; `z` gives the height across the ridge. */
const house = (z: (v: number, u: number) => number, from = -4, to = 4): LaserCell[] => {
  const cells: LaserCell[] = [];
  for (let v = from + 0.25; v < to; v += 0.5) for (let u = 0.25; u < 5; u += 0.5) cells.push({ v, z: z(v, u), dv: z(v + 0.5, u) - z(v - 0.5, u), du: z(v, u + 0.5) - z(v, u - 0.5) });
  return cells;
};
const near = (a: number, b: number, by: number) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);
const saddle = (v: number) => 9 - 0.7 * Math.abs(v);

test('a plain saddle gives its pitch and ridge', () => {
  const s = laserSaddle(house(saddle))!;
  near(s.ridgeM, 9, 0.1); near(s.ridgeV, 0, 0.1); near(s.left.pitch, 35, 1); near(s.right.pitch, 35, 1);
});

test('a kitchen under the same number does not lower the slope', () => {
  const s = laserSaddle(house(v => (v > 4 ? 2.8 : saddle(v)), -4, 8))!;
  near(s.ridgeM, 9, 0.1); near(s.right.pitch, 35, 1); near(s.right.reach, 4, 0.8);
});

test('a dormer over half a slope does not flatten it', () => {
  const s = laserSaddle(house((v, u) => (v > 1 && u < 2.5 ? Math.max(8, saddle(v)) : saddle(v))))!;
  near(s.right.pitch, 35, 2); near(s.ridgeM, 9, 0.15);
});

test('a dormer as wide as the house hides the foot of the slope, but the slope goes on under it', () => {
  // Gaasperdam 1986: 50 degrees from 8.7 m down to 3 m, dormers with a flat top at 5.2 m over the lower half on both sides.
  const s = laserSaddle(house(v => (Math.abs(v) > 3 && Math.abs(v) < 4.4 ? 5.2 : 8.7 - 1.19 * Math.abs(v)), -4.8, 4.8))!;
  near(s.left.pitch, 50, 1.5); near(s.left.reach, -4.6, 0.4); near(s.right.reach, 4.6, 0.4);
});

test('a long and a short side keep their own pitch, with the ridge off the middle', () => {
  const s = laserSaddle(house(v => (v < 1 ? 9 - 0.5 * (1 - v) : 9 - 1.2 * (v - 1))))!;
  near(s.ridgeV, 1, 0.2); near(s.left.pitch, 26.6, 1.5); near(s.right.pitch, 50.2, 1.5);
});

test('a flat roof and a single slope are no saddle', () => {
  assert.equal(laserSaddle(house(() => 9)), null);
  assert.equal(laserSaddle(house(v => 6 + 0.5 * v)), null);
});
