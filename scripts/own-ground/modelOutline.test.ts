import assert from 'node:assert/strict';
import test from 'node:test';
import { ringsFootprint } from '../../src/canalRecall/landmarks/osmUnderModels.ts';
import { outsidePoints, type V } from './modelOutline.ts';

const flat = (lng: number, lat: number): V => [lng, lat];
const square = (a: number, b: number): V[] => [[a, a], [b, a], [b, b], [a, b]];

test('the points stand just outside every side of a block', () => {
  const pts = outsidePoints(ringsFootprint([square(0, 20)]), flat);
  assert.ok(pts.length >= 36 && pts.length <= 60, `${pts.length} points round 80 m`);
  for (const [x, y] of pts) {
    const gap = Math.hypot(Math.max(-x, x - 20, 0), Math.max(-y, y - 20, 0));
    assert.ok(gap > 0.3 && gap < 1.3, `${x},${y} stands ${gap} m out`);
  }
  for (const side of [(p: V) => p[0] < 0, (p: V) => p[0] > 20, (p: V) => p[1] < 0, (p: V) => p[1] > 20]) assert.ok(pts.filter(side).length >= 8);
});

test('a courtyard is not the street', () => {
  const walls: V[][] = [[[0, 0], [20, 0], [20, 5], [0, 5]], [[0, 15], [20, 15], [20, 20], [0, 20]], [[0, 0], [5, 0], [5, 20], [0, 20]], [[15, 0], [20, 0], [20, 20], [15, 20]]];
  assert.equal(outsidePoints(ringsFootprint(walls), flat).filter(([x, y]) => x > 0 && x < 20 && y > 0 && y < 20).length, 0);
});
