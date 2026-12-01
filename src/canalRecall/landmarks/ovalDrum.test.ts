import assert from 'node:assert/strict';
import test from 'node:test';
import {bellRoofAt, bellRoofRings, evenFacetIndices, ovalFacets, ovalNormal, ovalPoint, ovalRing} from './ovalDrum';

const near = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) < eps;
const plan = {centre: [5.5, -3.5] as [number, number], rx: 9, rz: 8};

test('ovalRing lies on the ellipse', () => {
  for (const [x, z] of ovalRing(plan, 48)) assert.ok(near(((x - 5.5) / 9) ** 2 + ((z + 3.5) / 8) ** 2, 1));
  assert.throws(() => ovalRing(plan, 2));
  assert.throws(() => ovalRing({...plan, rx: 0}, 12));
});

test('ovalFacets: outward normals, viewer-left a end, chords close the ring', () => {
  const f = ovalFacets(plan, 48);
  assert.equal(f.length, 48);
  for (const s of f) {
    const mid = [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2];
    assert.ok(s.n[0] * (mid[0] - 5.5) + s.n[1] * (mid[1] + 3.5) > 0, 'normal points out');
    assert.ok(near(Math.hypot(...s.n), 1));
    assert.ok(near(Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), s.len));
    // viewer's right facing the wall from outside is n turned -90 deg in (x, z): b lies to that side of a
    const right = [s.n[1], -s.n[0]];
    assert.ok((s.b[0] - s.a[0]) * right[0] + (s.b[1] - s.a[1]) * right[1] > 0);
  }
  // east facet (angle ~0): normal east, viewer looking west has north (-z) on the right
  const east = f[0];
  assert.ok(east.n[0] > 0.99 && east.b[1] < east.a[1]);
  // perimeter of the chords is a little under Ramanujan's ellipse perimeter
  const per = f.reduce((s, x) => s + x.len, 0), h = ((9 - 8) / (9 + 8)) ** 2;
  const ram = Math.PI * (9 + 8) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
  assert.ok(per < ram && per > ram * 0.99);
});

test('evenFacetIndices spreads windows and refuses an uneven count', () => {
  assert.deepEqual(evenFacetIndices(48, 12, 2), [2, 6, 10, 14, 18, 22, 26, 30, 34, 38, 42, 46]);
  assert.throws(() => evenFacetIndices(48, 10));
});

test('bellRoofRings is concave and monotonic from the eaves to the flat top', () => {
  const o = {plan, eavesOut: 0.4, topRx: 5.6, topRz: 3.4, y0: 20.8, y1: 28, steps: 6, exponent: 1.5};
  const r = bellRoofRings(o);
  assert.equal(r.length, 6);
  assert.ok(near(r[0].rx, 9.4) && near(r[0].rz, 8.4) && near(r[0].y, 20.8));
  assert.ok(near(r[5].rx, 5.6) && near(r[5].rz, 3.4) && near(r[5].y, 28));
  for (let i = 1; i < r.length; i++) assert.ok(r[i].rx <= r[i - 1].rx && r[i].rz <= r[i - 1].rz && r[i].y > r[i - 1].y);
  // concave: the mid ring sits inside the straight line between eaves and top
  const mid = bellRoofAt(o, 0.5);
  assert.ok(mid.rx < (9.4 + 5.6) / 2 && mid.rz < (8.4 + 3.4) / 2);
  assert.ok(near(bellRoofAt(o, 0).rx, 9.4) && near(bellRoofAt(o, 1).rz, 3.4));
  assert.throws(() => bellRoofRings({...o, topRx: 10}));
  assert.throws(() => bellRoofRings({...o, exponent: 0.5}));
});

test('ovalNormal is the ellipse gradient direction', () => {
  const n = ovalNormal(plan, 0);
  assert.ok(near(n[0], 1) && near(n[1], 0));
  const p = ovalPoint(plan, 0.7), m = ovalNormal(plan, 0.7);
  // tangent (derivative) is perpendicular to the normal
  const t = [-9 * Math.sin(0.7), 8 * Math.cos(0.7)];
  assert.ok(near(t[0] * m[0] + t[1] * m[1], 0, 1e-9));
  assert.ok(p.length === 2);
});
