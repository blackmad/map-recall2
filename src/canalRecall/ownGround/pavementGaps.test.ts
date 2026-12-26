import assert from 'node:assert/strict';
import test from 'node:test';
import { decodeRoadLine, type EncodedLine, type RoadCell, type RoadClass, type RoadSurface } from './roadCells.js';
import { fillGaps, pavementGaps } from './pavementGaps.js';
import { pointInside } from './ringPoint.js';

type P = [number, number];
/** Decimetre points, delta-encoded. */
const line = (pts: P[]): EncodedLine => { let x = 0, y = 0; return pts.flatMap(([a, b]) => { const d = [a - x, b - y]; x = a; y = b; return d; }); };
const box = (x0: number, y0: number, x1: number, y1: number): P[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const poly = (c: RoadClass, ...rings: P[][]): RoadSurface => ({ k: c === 'carriage' ? 'asphalt' : 'paving', c, h: 0, r: rings.map(line) });
const cell = (...surfaces: RoadSurface[]): RoadCell => ({ version: 3, key: '0_0', surfaces, kerbs: [], coverWays: [] });
const ringOf = (s: RoadSurface) => decodeRoadLine(s.r[0]).map(p => p.map(v => Math.round(v * 10)));

test('a post left out of a pavement is paved like the pavement, and only once', () => {
  const input = [cell(poly('foot', box(0, 0, 100, 100), box(40, 40, 45, 45)))];
  const [gap] = pavementGaps(input);
  assert.equal(gap.m2, 0.25);
  const { cells, filled } = fillGaps(input, [pointInside(gap.ring)]);
  assert.equal(filled, 1);
  assert.equal(cells[0].surfaces[1].c, 'foot');
  assert.deepEqual(ringOf(cells[0].surfaces[1]).sort(), [[40, 40], [40, 45], [45, 40], [45, 45]]);
  assert.equal(cells[0].kerbs.length, 0);
  assert.equal(pavementGaps(cells).length, 0, 'nothing left to fill');
});

test('a hole that nobody named stays open, and its cell is the same object', () => {
  const input = [cell(poly('foot', box(0, 0, 100, 100), box(40, 40, 45, 45)))];
  assert.equal(fillGaps(input, [[10, 10]]).cells[0], input[0]);
});

test('a gap between two cells is found, and gets a kerb where it meets the road', () => {
  // Pavement on the left, above and below; the road, from the next cell, on the right.
  const left = cell(poly('foot', [[0, 0], [20, 0], [20, 10], [10, 10], [10, 20], [20, 20], [20, 30], [0, 30]]));
  const right = cell(poly('carriage', [[20, 0], [80, 0], [80, 30], [20, 30], [20, 20], [20, 10]]));
  const [gap, ...rest] = pavementGaps([left, right]);
  assert.equal(rest.length, 0);
  assert.equal(gap.m2, 1);
  const { cells } = fillGaps([left, right], [[15, 15]]);
  assert.equal(cells[1], right);
  assert.deepEqual(cells[0].kerbs.map(k => decodeRoadLine(k).map(p => p[0])), [[2, 2]]);
});

test('two holes that touch at a corner stay two holes', () => {
  const gaps = pavementGaps([cell(poly('foot', box(0, 0, 100, 100), box(40, 40, 50, 50), box(50, 50, 60, 60)))]);
  assert.deepEqual(gaps.map(g => g.m2), [1, 1]);
});

test('a courtyard, and a gap in the road, are not pavement gaps', () => {
  assert.equal(pavementGaps([cell(poly('foot', box(0, 0, 200, 200), box(40, 40, 90, 90)))]).length, 0);
  assert.equal(pavementGaps([cell(poly('carriage', box(0, 0, 200, 200), box(40, 40, 50, 50)))]).length, 0);
});

test('a pillar\'s hole under a viaduct stays open', () => {
  const deck: RoadSurface = { ...poly('carriage', box(0, 30, 100, 60)), h: 1 };
  assert.equal(pavementGaps([cell(poly('foot', box(0, 0, 100, 100), box(40, 40, 45, 45)), deck)]).length, 0);
});

test('a point inside a bent ring lies in it', () => {
  const [x, y] = pointInside([[0, 0], [30, 0], [30, 5], [5, 5], [5, 30], [0, 30]]);
  assert.ok(x > 0 && y > 0 && (x < 5 || y < 5));
});
