import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rowOpenings, rowPitch, windowWallProblems, type WallRow } from './wallOpenings.ts';

const row: WallRow = { sill: 1, h: 1.6, w: 1.2, n: 3, at: [2.5, -3, -1.2], storeys: 2, storey: 3 };

test('a row with measured places stands exactly there, on every storey', () => {
  assert.deepEqual(rowOpenings(row, 10).map(o => o.u), [2.5, -3, -1.2, 2.5, -3, -1.2]);
  assert.deepEqual(rowOpenings(row, 10).map(o => o.y), [1, 1, 1, 4, 4, 4]);
});

test('without measured places the row still spreads evenly over its part of the wall', () => {
  assert.deepEqual(rowOpenings({ sill: 1, h: 1, w: 1, n: 2 }, 8).map(o => o.u), [-2, 2]);
  assert.equal(rowPitch({ sill: 1, h: 1, w: 1, n: 2, from: 0.5 }, 8), 2);
});

test('the frames of measured openings share out the narrowest gap', () => {
  assert.ok(Math.abs(rowPitch(row, 10) - 1.8) < 1e-9);
  assert.equal(rowPitch({ sill: 1, h: 1, w: 1, n: 1, at: [0] }, 8), Infinity);
});

test('the number of measured places has to match n', () => {
  const wall = { at: [4.9, 52.37], bearing: 90, width: 10, photo: 'p', rows: [row] };
  assert.deepEqual(windowWallProblems([wall]), []);
  assert.match(windowWallProblems([{ ...wall, rows: [{ ...row, n: 2 }] }]).join(), /rows\[0\]\.at/);
});
