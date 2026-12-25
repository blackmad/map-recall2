import assert from 'node:assert/strict';
import test from 'node:test';
import { decodeRoadLine, type EncodedLine, type RoadCell, type RoadClass, type RoadMesh, type RoadSurface } from './roadCells.js';
import { pathsThrough } from './pathsThrough.js';

type P = [number, number];
/** Decimetre points, delta-encoded. */
const line = (pts: P[]): EncodedLine => { let x = 0, y = 0; return pts.flatMap(([a, b]) => { const d = [a - x, b - y]; x = a; y = b; return d; }); };
const area = (s: RoadSurface) => { const r = decodeRoadLine(s.r[0]); let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return Math.abs(a) / 2; };
const poly = (c: RoadClass, pts: P[], k: RoadMesh = c === 'cycle' ? 'cycle' : c === 'carriage' ? 'asphalt' : 'paving'): RoadSurface => ({ k, c, h: 0, r: [line(pts)] });
const cell = (surfaces: RoadSurface[], kerbs: EncodedLine[] = []): RoadCell => ({ version: 3, key: '0_0', surfaces, kerbs, coverWays: [] });
const sum = (s: readonly RoadSurface[], c?: RoadClass) => s.filter(x => !c || x.c === c).reduce((a, x) => a + area(x), 0);

// A path 2 m wide along y 0..20, cut by an entrance 10 m wide that runs from the road (y -20) to the gate (y 80).
const west = poly('cycle', [[-200, 0], [0, 0], [0, 20], [-200, 20]]), east = poly('cycle', [[100, 0], [300, 0], [300, 20], [100, 20]]);
const entrance = poly('driveway', [[0, -20], [100, -20], [100, 0], [100, 20], [100, 80], [0, 80], [0, 20], [0, 0]]);

test('a cycle path runs on across the entrance that cut it, and nothing is lost or covered twice', () => {
  const input = cell([west, east, entrance], [line([[0, 0], [0, 20]]), line([[100, 0], [100, 20]])]);
  const { cells: [c], stats } = pathsThrough([input]);
  assert.equal(stats.strips, 1);
  assert.equal(stats.unfit, 0);
  assert.ok(Math.abs(sum(c.surfaces) - sum(input.surfaces)) < 0.01, 'the same ground');
  assert.ok(Math.abs(sum(c.surfaces, 'cycle') - 100) < 0.01, 'ten metres more of path');
  assert.equal(c.surfaces.filter(s => s.c === 'driveway').length, 2, 'the entrance lies before and behind it');
  // The kerbs that stood across the path are gone; both sides of the strip have one, as the path has beside a pavement.
  const kerbs = c.kerbs.map(k => decodeRoadLine(k));
  assert.ok(!kerbs.some(k => k.every(p => p[0] === 0) || k.every(p => p[0] === 10)));
  assert.equal(kerbs.length, 2);
});

test('a second run changes nothing', () => {
  const once = pathsThrough([cell([west, east, entrance])]).cells, twice = pathsThrough(once);
  assert.equal(twice.cells[0], once[0]);
});

test('the crossing drawn as its own bent piece becomes path whole', () => {
  const own = poly('driveway', [[0, 0], [50, 5], [100, 0], [100, 20], [50, 25], [0, 20]]);
  const { cells: [c], stats } = pathsThrough([cell([west, east, own])]);
  assert.equal(stats.strips, 1);
  assert.equal(sum(c.surfaces, 'driveway'), 0);
});

test('left alone: a path that ends there, a grey path, and one that comes in square to the other', () => {
  const grey = (s: RoadSurface): RoadSurface => ({ ...s, k: 'asphalt' });
  for (const set of [[west, entrance], [grey(west), grey(east), entrance], [west, poly('cycle', [[20, 80], [40, 80], [40, 300], [20, 300]]), poly('driveway', [[0, -20], [100, -20], [100, 80], [40, 80], [20, 80], [0, 80], [0, 20], [0, 0]])]]) {
    const input = cell(set);
    assert.equal(pathsThrough([input]).cells[0], input);
  }
});

test('the strip looks like its path, the rest like the entrance', () => {
  const { made } = pathsThrough([cell([west, east, entrance])]);
  assert.equal(made.length, 3);
  assert.deepEqual(made.map(m => m.like[0][0] === 0 && m.like[0][1] === -20), [false, true, true]);
});

test('a corner of the entrance that sticks a little into the strip bends its side, and the piece behind it stays entrance', () => {
  const notched = poly('driveway', [[0, -20], [100, -20], [100, 0], [100, 20], [60, 17], [50, 80], [0, 80], [0, 20], [0, 0]]);
  const input = cell([west, east, notched]), { cells: [c], stats } = pathsThrough([input]);
  assert.equal(stats.strips, 1);
  assert.equal(stats.unfit, 0);
  assert.ok(Math.abs(sum(c.surfaces) - sum(input.surfaces)) < 0.01, 'the same ground');
  assert.equal(c.surfaces.filter(s => s.c === 'driveway').length, 2);
});
