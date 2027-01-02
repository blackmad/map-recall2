import test from 'node:test';
import assert from 'node:assert/strict';
import { Ballast, ballastAsked } from './ballast.ts';

test('no ballast unless asked for, and nonsense is none', () => {
  assert.deepEqual(['', '?ballast=0', '?ballast=x', '?ballast=-1', '?ballast=99'].map(ballastAsked), [null, null, null, null, null]);
  assert.deepEqual(ballastAsked('?ballast=1'), { cells: 1_000_000, flatMB: 0 });
  assert.deepEqual(ballastAsked('?ballastFlat=1'), { cells: 0, flatMB: 66 });
});

test('it grows in slices and ends at the number asked for', () => {
  const b = new Ballast({ cells: 1000, flatMB: 1 });
  b.add(300); assert.equal(b.cells.length, 300);
  b.finish(); b.add(50); assert.equal(b.cells.length, 1000);
  assert.ok(Array.isArray(b.cells[0]) && !Array.isArray(b.cells[1]));
  assert.equal(b.flat?.byteLength, 2 ** 20);
});
