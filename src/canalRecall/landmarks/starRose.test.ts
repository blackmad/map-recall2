import assert from 'node:assert/strict';
import test from 'node:test';
import {starRose} from './starRose';
import {storkFigure} from './storkFigure';

const base = {centre: [5, 10] as [number, number], radius: 1.35, points: 5, starFrac: 0.62, segments: 10};

test('a pentagram: five tips on the star circle, the first straight up, inner pentagon at the {5/2} radius', () => {
  const r = starRose(base);
  assert.equal(r.tips.length, 5);
  assert.equal(r.star.length, 10);
  const R = 1.35 * 0.62;
  for (const p of r.tips) assert.ok(Math.abs(Math.hypot(p[0] - 5, p[1] - 10) - R) < 1e-9);
  assert.ok(Math.abs(r.tips[0][0] - 5) < 1e-9 && Math.abs(r.tips[0][1] - (10 + R)) < 1e-9);
  // {5/2}: inner radius / outer radius = cos(72 deg) / cos(36 deg) = 0.381966
  const ri = Math.hypot(r.inner[0][0] - 5, r.inner[0][1] - 10);
  assert.ok(Math.abs(ri / R - 0.381966) < 1e-5);
  // each line joins tip k to tip k + 2, and passes through two inner vertices (collinear)
  const [a, b] = r.lines[0], c = r.inner[0];
  const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  assert.ok(Math.abs(cross) < 1e-9);
});

test('spokes run from the star circle to the glass edge and panes alternate tone', () => {
  const r = starRose(base);
  assert.equal(r.spokes.length, 10);
  for (const [p, q] of r.spokes) assert.ok(Math.abs(Math.hypot(q[0] - 5, q[1] - 10) - 1.35) < 1e-9 && Math.hypot(p[0] - 5, p[1] - 10) < 1.35);
  assert.deepEqual(r.panes.map(p => p.tone), [0, 1, 0, 1, 0, 1, 0, 1, 0, 1]);
});

test('the spec is validated', () => {
  assert.throws(() => starRose({...base, segments: 7}), /multiple of points/);
  assert.throws(() => starRose({...base, points: 4}), /at least 5/);
  assert.throws(() => starRose({...base, starFrac: 1.2}), /starFrac/);
  assert.throws(() => starRose({...base, radius: 0}), /radius/);
});

test('stork: stands on y = 0, height scales, beak points +z and is the frontmost part', () => {
  const s = storkFigure(0.8);
  const [lo, hi] = s.bounds;
  assert.ok(Math.abs(lo[1] + 0.008) < 0.01, `feet at ${lo[1]}`);
  assert.ok(hi[1] > 0.7 && hi[1] < 0.8, `crown at ${hi[1]}`);
  assert.ok(hi[2] > 0.3, 'beak reaches forward');
  const beak = s.parts.find(p => p.kind === 'rod' && p.tone === 'red' && p.to![2] > 0.3);
  assert.ok(beak);
  assert.equal(s.parts.filter(p => p.tone === 'red' && p.kind === 'rod').length, 3);
  assert.throws(() => storkFigure(0), /height/);
});
