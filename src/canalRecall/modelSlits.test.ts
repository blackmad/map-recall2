import assert from 'node:assert/strict';
import test from 'node:test';
import { modelSlitAt } from './modelSlits.ts';
import type { Segment } from './partyWallGaps.ts';

// A house left of x = 0 with its front at y = 0, its party wall running back along x = 0; the model right of it.
const run = { p0: [0, 0] as const, p1: [0, 10] as const }, house: Segment[] = [[-6, 0, 0, 0], [0, 0, 0, 10]];
const model = (x: number, y = 0): Segment[] => [[x, y, 20, y], [x, y, x, 10]];

test('a model 30 cm inside its line: a 30 cm slit, closed from the house to the model, facing the street', () => {
  const s = modelSlitAt(run, 0, -1, [...house, ...model(0.3)])!;
  assert.ok(Math.abs(s.widthM - 0.3) < 0.03, `${s.widthM}`);
  assert.ok(Math.abs(s.from[0]) < 1e-9 && s.to[0] > 0.3 && s.to[0] < 0.42);
  assert.deepEqual([...s.out].map(v => Math.round(v) + 0), [0, -1]);
});

test('the strip stands where the model begins, 1 m back from the house front', () => {
  const s = modelSlitAt(run, 0, -1, [...house, ...model(0.3, 1)])!;
  assert.ok(s.from[1] > 1 && s.from[1] < 1.1);
});

test('no slit: a model on the line, one closed off further in, a passage', () => {
  assert.equal(modelSlitAt(run, 0, -1, [...house, ...model(0)]), null);
  assert.equal(modelSlitAt(run, 0, -1, [...house, ...model(0.3), [0, 1.5, 0.3, 1.5]]), null);
  assert.equal(modelSlitAt(run, 0, -1, [...house, ...model(1.2)]), null);
});

test('a wall that faces away does not close a slit: nobody sees it', () => {
  const lid = (ny: number) => [0, 0.05, 0.3, 0.05, 0, ny] as const;
  assert.equal(modelSlitAt(run, 0, -1, [...house, ...model(0.3), lid(-1)]), null);
  assert.ok(modelSlitAt(run, 0, -1, [...house, ...model(0.3), lid(1)]));
});

test('the back end of the run, seen from the yard', () => {
  const back: Segment[] = [[-6, 10, 0, 10], [0, 0, 0, 10], [0.3, 10, 20, 10], [0.3, 0, 0.3, 10]];
  const s = modelSlitAt(run, 1, -1, back)!;
  assert.ok(s.to[0] > 0.3 && s.out[1] > 0.99);
});
