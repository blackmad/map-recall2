import test from 'node:test';
import assert from 'node:assert/strict';
import { footFor, hoverOf, modelEdge, monumentLift, ownFoot } from './modelEdge.ts';

/** A box from x0..x1, y0..y1, z0..z1 as positions and indices. */
function box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, base = 0) {
  const p: number[] = [];
  for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) p.push(x, y, z);
  const quads = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
  return { p, i: quads.flatMap(([a, b, c, d]) => [a, b, c, a, c, d].map(v => v + base)) };
}

test('the edge runs round the model at its foot, and leaves out what hangs over the pavement', () => {
  const body = box(0, 4, 0, 5, 0, 4), awning = box(4, 6, 2.5, 2.7, 0, 4, 8);
  const { points, lowest } = modelEdge([...body.p, ...awning.p], [...body.i, ...awning.i]);
  assert.equal(lowest, 0);
  assert.ok(points.length > 20);
  assert.ok(points.every(([, , low]) => low < 0.3));
  assert.ok(points.every(([east, north]) => east <= 4.01 && north <= 0.01 && north >= -4.01), 'metres east and north: z runs south');
});

test('a model turned 90 degrees keeps its edge', () => {
  const body = box(0, 4, 0, 5, 0, 1), { points } = modelEdge(body.p, body.i, { northOffsetDegrees: 90 });
  assert.ok(Math.abs(Math.min(...points.map(p => p[1])) + 4) < 0.01, 'its long side runs south');
});

test('floating, National Monument on the Dam: 0.94 m over the square all round comes down', () => {
  const gaps = [...Array(95).fill(0.94), 1.09, 1.14, 1.17, 1.18, 1.18];
  assert.equal(monumentLift(gaps, 0.6), -0.94);
  assert.equal(hoverOf(gaps, 0.6, true), 0.9);
  assert.equal(hoverOf(gaps.map(g => g - 0.94), 0.6, true), 0);
});

test('a monument on a slope stays, until its foot no longer reaches the ground', () => {
  assert.equal(monumentLift([-0.4, -0.2, -0.1, 0.1, 0.5], 0.6), 0);
  assert.equal(monumentLift([-0.4, -0.2, -0.1, 0.1, 0.7], 0.6), -0.1);
});

test('the foot the game adds covers a small gap; a model with its own foundation has none', () => {
  assert.equal(ownFoot(0), 0.6);
  assert.equal(ownFoot(-1.3), 0);
  assert.equal(hoverOf([0.2, 0.3, 0.4], 0.6, false), 0);
  assert.equal(hoverOf([0.2, 0.3, 0.9], 0.6, false), 0.3);
});

test('a monument that comes down lands on the drawn pavement; one that stands well keeps its height', () => {
  assert.equal(monumentLift([0.94, 0.94, 0.95], 0.6, 0.14), -0.8);
  assert.equal(monumentLift([0.05, 0.1, 0.1], 0.6, 0.14), 0);
});

test('daylight under a wall: the foot reaches the lowest ground, but not for a pit or a model on the wrong height', () => {
  const edge = { points: Array.from({ length: 100 }, (_, i) => [i, 0, 0] as const), lowest: 0 }, falls = (to: number) => edge.points.map((_, i) => to * i / 99);
  assert.equal(footFor(falls(0.3), edge), undefined); // the usual foot does
  assert.equal(footFor(falls(2), edge), 2.1);
  assert.equal(footFor(edge.points.map((_, i) => i === 50 ? 2.5 : 0.8), edge), 0.9); // one hole in the survey
  assert.equal(footFor(falls(4.4), edge), undefined);
});
