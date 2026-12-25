import assert from 'node:assert/strict';
import test from 'node:test';
import type { EncodedLine, RoadCell, RoadClass, RoadSurface } from './roadCells.js';
import { roundTips } from './roadTips.js';

type P = [number, number];
/** Decimetre points, delta-encoded. */
const line = (pts: P[]): EncodedLine => { let x = 0, y = 0; return pts.flatMap(([a, b]) => { const d = [a - x, b - y]; x = a; y = b; return d; }); };
const points = (e: readonly number[]): P[] => { const out: P[] = []; let x = 0, y = 0; for (let i = 0; i < e.length; i += 2) { x += e[i]; y += e[i + 1]; out.push([x, y]); } return out; };
const area = (s: RoadSurface) => { const r = points(s.r[0]); let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return Math.abs(a) / 200; };
const poly = (c: RoadClass, pts: P[]): RoadSurface => ({ k: c === 'carriage' ? 'asphalt' : 'paving', c, h: 0, r: [line(pts)] });
const cell = (key: string, surfaces: RoadSurface[], kerbs: EncodedLine[]): RoadCell => ({ version: 3, key, surfaces, kerbs, coverWays: [] });

// A bay beside a road; the paved piece between them ends in a point at (100, 0): the road below, the bay above.
const point: P = [100, 0];
const road = poly('carriage', [[0, 0], point, [200, 0], [200, -40], [0, -40]]);
const bay = poly('parking', [point, [40, 40], [200, 40], [200, 0]]);
const paving = poly('berm', [[0, 0], [0, 40], [40, 40], point]);
const kerb = line([[0, 0], point, [40, 40]]);

test('a paved point between a road and a bay is rounded off, and nothing is lost', () => {
  const input = cell('0_0', [road, bay, paving], [kerb]);
  const { cells: [c], stats } = roundTips([input]);
  assert.deepEqual(stats.rounded, { berm: 1 });
  assert.ok(!points(c.surfaces[2].r[0]).some(p => p[0] === 100 && p[1] === 0), 'the point is gone from the paving');
  const sum = (s: readonly RoadSurface[]) => s.reduce((a, x) => a + area(x), 0);
  assert.ok(Math.abs(sum(c.surfaces) - sum(input.surfaces)) < 0.1);
  assert.ok(area(c.surfaces[2]) < area(paving));
});

test('the kerb goes round the new end in one run, along the paving edge', () => {
  const { cells: [c] } = roundTips([cell('0_0', [road, bay, paving], [kerb])]);
  assert.equal(c.kerbs.length, 1);
  const k = points(c.kerbs[0]), ring = points(c.surfaces[2].r[0]).map(String);
  assert.deepEqual([k[0], k.at(-1)].map(String).sort(), ['0,0', '40,40']);
  for (const p of k) assert.ok(ring.includes(String(p)), String(p));
});

test('the pieces may lie in different cells', () => {
  const { cells: [a, b] } = roundTips([cell('0_0', [road, bay], []), cell('0_1', [paving], [kerb])]);
  const mine = points(b.surfaces[0].r[0]).map(String), theirs = new Set(a.surfaces.flatMap(s => points(s.r[0]).map(String)));
  assert.equal(b.kerbs.length, 1);
  for (const p of mine.filter(q => q !== '0,40')) assert.ok(theirs.has(p), `${p} is a corner of the road or the bay too`);
});

test('a square corner between two roads is rounded once', () => {
  const input = cell('0_0', [road, poly('parking', [point, [100, 40], [200, 40], [200, 0]]), poly('berm', [[0, 0], [0, 40], [100, 40], point])], [line([[0, 0], point, [100, 40]])]);
  const once = roundTips([input]);
  assert.deepEqual(once.stats.rounded, { berm: 1 });
  assert.equal(roundTips(once.cells).cells[0], once.cells[0]);
});

test('blunt corners, flush verges and points against a footway stay', () => {
  const blunt = cell('0_0', [road, poly('parking', [point, [140, 40], [200, 40], [200, 0]]), poly('berm', [[0, 0], [0, 40], [140, 40], point])], []);
  assert.equal(roundTips([blunt]).cells[0], blunt);
  const flush = cell('0_0', [road, bay, { ...paving, c: 'verge', f: 1 }], []);
  assert.equal(roundTips([flush]).cells[0], flush);
  const footway = cell('0_0', [road, { ...bay, c: 'foot' }, paving], [kerb]);
  assert.equal(roundTips([footway]).cells[0], footway);
});

test('a narrow divider with slanted ends stays whole', () => {
  const strip: P[] = [[100, 0], [104, 6], [900, 6], [896, 0]];
  const input = cell('0_0', [poly('carriage', [[0, 0], [100, 0], [896, 0], [1000, 0], [1000, -40], [0, -40]]), poly('carriage', [[0, 0], [0, 40], [1000, 40], [1000, 0], [896, 0], [900, 6], [104, 6], [100, 0]]), poly('island', strip)], [line([...strip, strip[0]])]);
  assert.equal(roundTips([input]).cells[0], input);
});

test('a second run changes nothing', () => {
  const once = roundTips([cell('0_0', [road, bay, paving], [kerb])]).cells;
  assert.equal(roundTips(once).cells[0], once[0]);
});
