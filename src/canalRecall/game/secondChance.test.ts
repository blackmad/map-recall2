import assert from 'node:assert/strict';
import test from 'node:test';
import { findSecondMeeting } from './secondChance.ts';

const run = (name: string, n: number) => Array(n).fill(name);

test('a street left and met again is found where the second meeting starts', () => {
  const names = [...run('A', 3), ...run('B', 10), ...run('A', 4), ...run('C', 2)];
  assert.equal(findSecondMeeting(names, 'A', 8), 13);
});

test('a brush with the street, or never leaving it, is not a second meeting', () => {
  assert.equal(findSecondMeeting([...run('A', 3), ...run('B', 10), ...run('A', 1), ...run('B', 5)], 'A', 8), -1);
  assert.equal(findSecondMeeting([...run('A', 3), ...run('B', 2), ...run('A', 5)], 'A', 8), -1);
  assert.equal(findSecondMeeting(run('B', 20), 'A', 8), -1);
  assert.equal(findSecondMeeting(run('B', 20), '', 8), -1);
});
