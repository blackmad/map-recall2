import assert from 'node:assert/strict';
import test from 'node:test';
import { lowTriangles, movedClear, onTriangles, standsOnModel, deckOf, withDecks } from './clearModels.ts';
import { blocksDoor } from './doors.ts';

test('only level parts that face up count: a step, not a wall, its foot, an awning or a flower box', () => {
  const at = (y0: number, y1: number) => [0, y0, 0, 0, y0, 1, 1, y1, 0];
  const positions = [...at(0.7, 0.7), ...at(0, 9), ...at(2.6, 2.6), ...at(0, 1.2)];
  assert.deepEqual(lowTriangles(positions, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), [0, 1, 2]);
  // The same step with an underside half a metre up is a flower box.
  assert.deepEqual(lowTriangles([...at(0.7, 0.7), ...at(0.5, 0.5)], [0, 1, 2, 3, 5, 4]), []);
});

test('a point on a flat triangle, wound either way', () => {
  assert.equal(onTriangles([0.2, 0.2], [[0, 0, 1, 0, 0, 1]]), true);
  assert.equal(onTriangles([0.2, 0.2], [[0, 0, 0, 1, 1, 0]]), true);
  assert.equal(onTriangles([0.8, 0.8], [[0, 0, 1, 0, 0, 1]]), false);
});

test('a set on the steps counts, one beside them or over a narrow ledge does not', () => {
  const steps = ([, y]: readonly [number, number]) => y > 0, ledge = ([, y]: readonly [number, number]) => Math.abs(y) < 1;
  assert.equal(standsOnModel([0, 0, 10, 0], 'set-bistro', steps), true);
  assert.equal(standsOnModel([0, 0, -4, 0], 'set-bistro', steps), false);
  assert.equal(standsOnModel([0, 0, 0, 0], 'set-bistro', ledge), false);
});

test('the way out of a door starts where its steps end', () => {
  const door = { id: 'a', x: 0, y: 0, nx: 0, ny: 1, widthM: 1 };
  assert.equal(blocksDoor([[0.3, 1]], door), true);
  assert.equal(blocksDoor([[0.9, 1]], door), false);
  assert.equal(blocksDoor([[0, 4]], door), false);
  assert.equal(blocksDoor([[0, 4]], { ...door, stepsM: 3.3 }), true);
});

test('a set moves to the nearest clear place, or has none', () => {
  assert.deepEqual(movedClear([0, 0, 0, 0], [1, 0], r => r[1] <= -6), [0, -6, 0, 0]);
  assert.equal(movedClear([0, 0, 0, 0], [1, 0], () => false), null);
});

test('the count of pieces in the way may only fall', async () => {
  const { judgeInTheWay } = await import('./doors.ts');
  assert.deepEqual(judgeInTheWay({ door: 3, step: 0 }, { door: 3, step: 0 }), []);
  assert.match(judgeInTheWay({ door: 4, step: 0 }, { door: 3, step: 0 })[0], /4 terrace pieces stand before a street door, 3 allowed/);
  assert.match(judgeInTheWay({ door: 3, step: 1 }, { door: 3, step: 2 })[0], /set "step" to 1/);
});

// Papillon (2026-12-25): the whole terrace lay on Republica's raised square and was taken for sets in a flight of steps.
test('deckOf: a set on a large raised square stands on it; one on a step, or half over the edge, does not', () => {
  const flat = (x0: number, y0: number, x1: number, y1: number) => [[x0, y0, x1, y0, x1, y1], [x0, y0, x1, y1, x0, y1]];
  const tris = withDecks([...flat(0, 0, 10, 5), ...flat(0, -2, 10, 0)], [1.65, 1.65, 0.8, 0.8]);
  const at = (x: number, y: number): [number, number][] => [[x, y], [x + 0.5, y], [x - 0.5, y], [x, y + 0.5], [x, y - 0.5]];
  assert.equal(deckOf(at(5, 2), tris), 165);
  assert.equal(deckOf(at(5, -1), tris), 0, 'a wide step of 20 m2 is no deck');
  assert.equal(deckOf(at(5, 0.2), tris), 0, 'half over the edge');
  assert.equal(deckOf(at(20, 2), tris), 0, 'the street');
});
