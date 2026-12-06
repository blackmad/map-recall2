import assert from 'node:assert/strict';
import test from 'node:test';
import {roundLight, type Tri} from './roundLight.ts';

const area = (ts: Tri[]) => ts.reduce((s, [a, b, c]) => s + ((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2, 0);

test('the mask front covers the hole minus the inscribed polygon, facing out', () => {
  const g = roundLight({w: 0.6, h: 0.6, depth: 0.15, segments: 8, fill: 0.9});
  const r = 0.27, octagon = 2 * Math.SQRT2 * r * r;
  assert.equal(g.front.length, 16);
  assert.ok(Math.abs(area(g.front) - (0.36 - octagon)) < 1e-9, 'signed area positive: counter-clockwise seen from outside');
  for (const t of g.front) for (const p of t) { assert.equal(p[2], 0); assert.ok(Math.abs(p[0]) <= 0.3 + 1e-9 && Math.abs(p[1]) <= 0.3 + 1e-9); }
});

test('the outline points include the four corners of the hole', () => {
  const g = roundLight({w: 0.8, h: 0.5, depth: 0.15});
  const pts = new Set(g.front.flat().map(p => `${p[0].toFixed(6)},${p[1].toFixed(6)}`));
  for (const c of ['0.400000,0.250000', '-0.400000,0.250000', '-0.400000,-0.250000', '0.400000,-0.250000']) assert.ok(pts.has(c), c);
});

test('the reveal runs back to the glass and the ring stands just in front of it', () => {
  const g = roundLight({w: 0.55, h: 0.55, depth: 0.2, segments: 12});
  assert.equal(g.reveal.length, 24);
  assert.deepEqual([...new Set(g.reveal.flat().map(p => p[2]))].sort(), [-0.2, 0]);
  assert.ok(g.ring.every(t => t.every(p => Math.abs(p[2] + 0.18) < 1e-12)));
  assert.ok(area(g.ring) > 0);
});

test('no frame ring when frame is 0; bad segment counts are refused', () => {
  assert.equal(roundLight({w: 0.5, h: 0.5, depth: 0.1, frame: 0}).ring.length, 0);
  assert.throws(() => roundLight({w: 0.5, h: 0.5, depth: 0.1, segments: 6}));
  assert.throws(() => roundLight({w: 0.5, h: 0.5, depth: 0.1, fill: 1}));
});

test('octagon: flat top, bottom and sides, its area that of a regular octagon, refused off multiples of 8', () => {
  const g = roundLight({w: 0.6, h: 0.6, depth: 0.15, fill: 0.9, octagon: true});
  assert.equal(g.front.length, 32);
  const a = 0.27 * Math.cos(Math.PI / 8), octagon = 8 * a * a * Math.tan(Math.PI / 8);
  assert.ok(Math.abs(area(g.front) - (0.36 - octagon)) < 1e-9);
  // the inner outline's top edge is flat: every point at the top lies at y = apothem
  const top = g.reveal.flat().filter(p => p[1] > a - 1e-9);
  assert.ok(top.length > 0 && top.every(p => Math.abs(p[1] - a) < 1e-9));
  assert.throws(() => roundLight({w: 0.5, h: 0.5, depth: 0.1, octagon: true, segments: 12}));
  // absent: the ellipse, unchanged
  assert.deepEqual(roundLight({w: 0.5, h: 0.5, depth: 0.1, octagon: false}), roundLight({w: 0.5, h: 0.5, depth: 0.1}));
});
