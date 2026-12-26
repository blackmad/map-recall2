import assert from 'node:assert/strict';
import test from 'node:test';
import { cellReader, FRONT, lowCells, openRuns } from './missingFronts';

type P = readonly [number, number];
/** Upright walls from the first height to the second, as triangles. */
function walls(runs: { a: P; b: P; y: [number, number] }[]) {
  const positions: number[] = [], indices: number[] = [];
  for (const { a, b, y } of runs) {
    const n = positions.length / 3;
    positions.push(a[0], y[0], a[1], b[0], y[0], b[1], b[0], y[1], b[1], a[0], y[1], a[1]);
    indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  return cellReader(lowCells(positions, indices));
}
const house: P[] = [[0, 0], [12, 0], [12, 10], [0, 10]], full: [number, number] = [0, 9];
const three = [{ a: house[1], b: house[2], y: full }, { a: house[2], b: house[3], y: full }, { a: house[3], b: house[0], y: full }];

test('a house with its second street front left out is found, with the direction it faces', () => {
  const runs = openRuns(house, walls(three));
  assert.equal(runs.length, 1);
  // The walls beside it close the last metres at both corners.
  assert.ok(runs[0].widthM >= 7 && runs[0].widthM <= 12, `${runs[0].widthM}`);
  assert.deepEqual(runs[0].out.map(v => Math.round(v)), [0, -1]);
});

test('the way round the outline makes no difference', () => {
  assert.deepEqual(openRuns([...house].reverse(), walls(three)).map(r => [r.widthM, Math.round(r.out[1])]), openRuns(house, walls(three)).map(r => [r.widthM, Math.round(r.out[1])]));
});

test('a closed house has no open piece, also with its wall a little off the registered line', () => {
  for (const off of [-1, -0.4, 0, 2]) assert.deepEqual(openRuns(house, walls([...three, { a: [0, off], b: [12, off], y: full }])), [], `wall ${off} m`);
});

test('an arcade under upper floors is not a hole, a kerb is no wall', () => {
  assert.deepEqual(openRuns(house, walls([...three, { a: [0, 0], b: [12, 0], y: [3.5, 9] }])), []);
  assert.equal(openRuns(house, walls([...three, { a: [0, 0], b: [12, 0], y: [0, FRONT.fromM - 0.1] }])).length, 1);
});

test('a slit shorter than the least length does not count', () => {
  assert.deepEqual(openRuns(house, walls([...three, { a: [0, 0], b: [5, 0], y: full }, { a: [7, 0], b: [12, 0], y: full }])), []);
});

test('a front bent a little over a point of the outline is one piece', () => {
  const bent: P[] = [[0, 0], [10, 0], [20, 0.4], [20, 10], [0, 10]];
  assert.equal(openRuns(bent, walls([{ a: bent[2], b: bent[3], y: full }, { a: bent[3], b: bent[4], y: full }, { a: bent[4], b: bent[0], y: full }])).length, 1);
});
