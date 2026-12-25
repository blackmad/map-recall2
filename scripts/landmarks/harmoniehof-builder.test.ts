import assert from 'node:assert/strict';
import test from 'node:test';
import {facetWindow, isBayFacet, outerRuns, healShell, type Run, type Shell} from './harmoniehof-builder';
import noord from './harmoniehof-noord-footprints.json';
import west from './harmoniehof-west-footprints.json';

const run = (a: [number, number], b: [number, number]): Run => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return {a, b, len, n: [-(b[1] - a[1]) / len, (b[0] - a[0]) / len]};
};

// a front along x (outside is +z) with a canted bay: cheek, face, cheek
const bay = [run([0, 0], [5, 0]), run([5, 0], [5.7, 0.7]), run([5.7, 0.7], [7.2, 0.7]), run([7.2, 0.7], [7.9, 0]), run([7.9, 0], [13, 0])];

test('isBayFacet takes the face and both cheeks of a canted bay, not the front beside it', () => {
  assert.deepEqual(bay.map((_, i) => isBayFacet(bay, i)), [false, true, true, true, false]);
});

test('isBayFacet bridges the 0.2 m sliver between a face and its cheek', () => {
  const gap = [bay[1], run([5.85, 0.8], [7.05, 0.8])];
  assert.ok(isBayFacet(gap, 0) && isBayFacet(gap, 1));
});

test('isBayFacet leaves a cut-off block corner between two long fronts', () => {
  const corner = [run([0, 0], [8, 0]), run([8, 0], [9, -1]), run([9, -1], [9, -10])];
  assert.ok(!corner.some((_, i) => isBayFacet(corner, i)));
});

test('the bays of the Harmoniehof are found', () => {
  for (const [src, least] of [[noord, 60], [west, 40]] as const) {
    const runs = outerRuns(healShell(src as unknown as Shell));
    assert.ok(runs.filter((_, i) => isBayFacet(runs, i)).length > least);
  }
});

test('a facet window keeps brick either side', () => {
  assert.equal(facetWindow(0.95).cols, 1);
  assert.deepEqual(facetWindow(1.5), {w: 1.5 - 0.34, cols: 2});
});
