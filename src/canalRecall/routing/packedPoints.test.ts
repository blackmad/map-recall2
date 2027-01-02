import test from 'node:test';
import assert from 'node:assert/strict';
import { packStreetPoints, type StreetPiece } from './packedPoints.ts';

const pieces = (n: number) => Array.from({ length: n }, (_, i) => ({ name: `street ${i}`, width: 4, points: Array.from({ length: 2 + i % 5 }, (_, k) => ({ x: i * 10 + k + 0.1, y: -i - k / 3 })) }));

test('packed pieces read as they were, also copied, listed, as JSON and in a worker message', () => {
  const was = pieces(1500), now = pieces(1500);
  assert.equal(packStreetPoints(now), 1500);
  for (let round = 0; round < 2; round++) assert.deepEqual(now.map(s => s.points), was.map(s => s.points));
  assert.deepEqual(Object.keys(now[3]), Object.keys(was[3]));
  assert.deepEqual({ ...now[3] }, was[3]);
  assert.equal(Object.getOwnPropertySymbols({ ...now[3] }).length, 0);
  assert.deepEqual(structuredClone(now[700]), was[700]);
  assert.equal(JSON.stringify(now), JSON.stringify(was));
});

test('a piece keeps its corners while it is looked at, and packs once', () => {
  const now = pieces(20);
  packStreetPoints(now);
  assert.equal(now[4].points, now[4].points);
  assert.equal(packStreetPoints(now), 0);
});

test('pieces with nothing or with more to say than x and y stay as they are', () => {
  const ferry = { points: [] }, level = { points: [{ x: 1, y: 2, z: 3 }] }, list: StreetPiece[] = [ferry, level, { points: [{ x: 1, y: 2 }] }];
  assert.equal(packStreetPoints(list), 1);
  assert.deepEqual(level.points, [{ x: 1, y: 2, z: 3 }]);
});
