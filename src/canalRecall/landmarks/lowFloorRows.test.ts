import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lowFloorRows, LOW_ROW, type Seen } from './lowFloorRows.ts';

/** A wall `w` m wide, its windows (from, to, foot, top in metres from the left and the ground) and what else stands there. */
const wall = (w: number, windows: number[][], other: number[][] = []): Seen => {
  const hit = (l: number[][], i: number, j: number) => l.some(([a, b, c, d]) => (i + 0.5) * 0.2 > a && (i + 0.5) * 0.2 < b && (j + 0.5) * 0.2 > c && (j + 0.5) * 0.2 < d);
  return { nx: Math.round(w / 0.2), ny: 40, cellM: 0.2, at: (i, j) => (hit(other, i, j) ? 'other' : hit(windows, i, j) ? 'opening' : 'wall') };
};
const two = [[1, 2, 3, 4.6], [4, 5, 3, 4.6]];

test('a storey of plain wall gets a window and a garden door under the windows above', () => {
  const rows = lowFloorRows(wall(6, two), 6, -0.2, true);
  assert.deepEqual(rows.map(r => [r.kind ?? 'window', r.at!.length]), [['window', 1], ['door', 1]]);
  assert.ok(Math.abs(rows[0].at![0] + 1.5) < 0.11 && Math.abs(rows[1].at![0] - 1.5) < 0.11);
  const [w] = rows; assert.ok(w.sill + w.h + 0.2 <= 3 - LOW_ROW.gapM && w.sill >= LOW_ROW.sillM);
});

test('no door without one asked for, and none under a low floor', () => {
  assert.deepEqual(lowFloorRows(wall(6, two), 6, 0, false).map(r => r.kind), [undefined]);
  assert.ok(lowFloorRows(wall(6, two.map(([a, b]) => [a, b, 2.2, 3.6])), 6, 0, true).every(r => r.kind !== 'door'));
});

test('nothing where the windows come down to the ground or something stands before the wall', () => {
  assert.deepEqual(lowFloorRows(wall(6, two.map(([a, b]) => [a, b, 0.8, 2.4])), 6, 0, true), []);
  assert.deepEqual(lowFloorRows(wall(6, two, [[0, 6, 0, 2.5]]), 6, 0, true), []);
});
