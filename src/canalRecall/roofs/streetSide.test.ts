import assert from 'node:assert/strict';
import { test } from 'node:test';
import { streetSideOf, type Pt } from './streetSide.ts';

const box = { mid: [0, 0] as Pt, deg: 0, halfM: 5 };
const street = (y: number): [Pt, Pt] => [[-50, y], [50, y]];

test('the side with the nearer street', () => {
  assert.equal(streetSideOf(box, [street(12)]), 1);
  assert.equal(streetSideOf(box, [street(-12), street(30)]), -1);
  assert.equal(streetSideOf({ ...box, deg: 180 }, [street(12)]), -1); // the ridge read the other way round
});
test('no answer: a street on both sides, past the gable end, or too far', () => {
  assert.equal(streetSideOf(box, [street(12), street(-13)]), 0);
  assert.equal(streetSideOf(box, [[[20, -50], [20, 50]]]), 0);
  assert.equal(streetSideOf(box, [street(60)]), 0);
});
