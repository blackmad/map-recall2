import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bendAhead, chaseCloseEnabled, closenessTarget, stepCloseness, CLOSE_BEND_BACK_M, CLOSE_BEND_CLEAR_M } from './chaseCloseness.ts';

const PX = 3;
// 200 m east, then a right-angle turn north for 100 m.
const lPath = [
  ...Array.from({ length: 41 }, (_, i) => ({ x: i * 5 * PX, y: 0 })),
  ...Array.from({ length: 20 }, (_, i) => ({ x: 200 * PX, y: -(i + 1) * 5 * PX })),
];

test('standing still keeps the usual framing; riding a straight street moves in', () => {
  assert.equal(closenessTarget(0, Infinity), 0);
  assert.equal(closenessTarget(1, Infinity), 1);
  assert.ok(closenessTarget(0.3, Infinity) > 0 && closenessTarget(0.3, Infinity) < 1);
});

test('a bend ahead pulls back: fully within 18 m, not at all past 65 m', () => {
  assert.equal(closenessTarget(1, CLOSE_BEND_BACK_M - 1), 0);
  assert.equal(closenessTarget(1, CLOSE_BEND_CLEAR_M + 1), 1);
  assert.ok(closenessTarget(1, 40) > 0 && closenessTarget(1, 40) < 1);
});

test('the bend is found along the route ahead of the rider', () => {
  const far = bendAhead(lPath, { x: 20 * PX, y: 0 }, PX);
  assert.equal(far.distanceM, Infinity, '180 m from the corner: beyond the 90 m look');
  const near = bendAhead(lPath, { x: 160 * PX, y: 1 }, PX);
  assert.ok(near.distanceM >= 32 && near.distanceM <= 48, `found at ${near.distanceM} m`);
  assert.equal(bendAhead(null, { x: 0, y: 0 }, PX).distanceM, Infinity);
  assert.equal(bendAhead(lPath, { x: 0, y: 500 * PX }, PX).distanceM, Infinity, 'off the route: no bend');
});

test('moving in is slow, pulling back is quicker, reduced motion jumps', () => {
  const inStep = stepCloseness(0, 1, 0.1);
  const outStep = 1 - stepCloseness(1, 0, 0.1);
  assert.ok(inStep > 0 && outStep > inStep);
  assert.equal(stepCloseness(0, 1, 0.1, true), 1);
});

test('?chaseClose=0 turns it off', () => {
  assert.equal(chaseCloseEnabled('?chaseClose=0'), false);
  assert.equal(chaseCloseEnabled(''), true);
});
