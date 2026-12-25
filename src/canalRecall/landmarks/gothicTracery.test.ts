import test from 'node:test';
import assert from 'node:assert/strict';
import {gothicTracery} from './gothicTracery';
import {headAt, springing, type ArchOpening} from './archOpeningWall';

const o: ArchOpening = {t0: 1, t1: 6.4, y0: 5.6, y1: 17, depth: 0.5, arch: 0.8};

test('every tracery line stays inside its window', () => {
  for (const opts of [{}, {lights: 4}, {single: true, lights: 2}]) for (const l of gothicTracery(o, opts)) for (const [t, y] of l.pts) {
    assert.ok(t >= o.t0 - 1e-6 && t <= o.t1 + 1e-6, `t ${t}`);
    assert.ok(y >= o.y0 - 1e-6 && y <= headAt(o, Math.min(o.t1, Math.max(o.t0, t))) + 0.02 || l.kind === 'light', `${l.kind} ${t},${y}`);
  }
});

test('the middle mullion forks at the springing line and both arms end on the head, mirrored', () => {
  const main = gothicTracery(o).filter(l => l.kind === 'main'), ys = springing(o);
  assert.equal(main.length, 3);
  const [left, right] = main.slice(1).map(l => l.pts[l.pts.length - 1]);
  for (const p of [left, right]) { assert.ok(p[1] > ys + 1); assert.ok(Math.abs(p[1] - headAt(o, p[0])) < 0.02); }
  assert.ok(Math.abs(left[0] + right[0] - (o.t0 + o.t1)) < 1e-3);
});

test('a single lancet has no middle fork', () => {
  assert.equal(gothicTracery({...o, t1: 2.6, arch: 1}, {single: true, lights: 2}).filter(l => l.kind === 'main').length, 0);
});
