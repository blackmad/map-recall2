import assert from 'node:assert/strict';
import test from 'node:test';
import {bowBayFacets, bowBayOutline, fanRailing, finCrown, tuskCorbelProfile} from './expressionistFront';

const near = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) < eps;

test('bowBayOutline runs wall to wall through the crown on one circle', () => {
  const p = {t: 7, base: 4.4, out: 1, facets: 4};
  const pts = bowBayOutline(p);
  assert.equal(pts.length, 5);
  assert.deepEqual(pts[0], [4.8, 0]);
  assert.deepEqual(pts[4], [9.2, 0]);
  // even facet count: the middle point is the crown
  assert.ok(near(pts[2][0], 7) && near(pts[2][1], 1));
  const R = (2.2 * 2.2 + 1) / 2, oc = 1 - R;
  for (const q of pts) assert.ok(near(Math.hypot(q[0] - 7, q[1] - oc), R, 1e-9));
  // symmetric about the centre
  assert.ok(near(pts[1][0] + pts[3][0], 14) && near(pts[1][1], pts[3][1]));
  assert.throws(() => bowBayOutline({...p, out: 2.3}));
  assert.throws(() => bowBayOutline({...p, facets: 1}));
  assert.throws(() => bowBayOutline({...p, base: 0}));
});

test('bowBayFacets face outward and are equal', () => {
  const f = bowBayFacets({t: 0, base: 4, out: 1.2, facets: 4});
  assert.equal(f.length, 4);
  for (const x of f) {
    assert.ok(x.normal[1] > 0, 'every facet faces out of the wall');
    assert.ok(near(Math.hypot(...x.normal), 1));
    assert.ok(near(x.width, f[0].width, 1e-9));
  }
  assert.ok(f[0].angle < 0 && f[3].angle > 0, 'left facets turn left, right facets right');
  assert.ok(near(f[0].angle, -f[3].angle) && near(f[1].angle, -f[2].angle));
  // a half circle: the end facets turn further than 45 degrees
  const h = bowBayFacets({t: 0, base: 4, out: 2, facets: 4});
  assert.ok(Math.abs(h[0].angle) > Math.PI / 4);
});

test('fanRailing lays fans across the run with drops at the joints', () => {
  const r = fanRailing({t0: 4, t1: 10, y: 19.4, height: 1.2, fans: 5, ribs: 5});
  assert.equal(r.hubs.length, 5);
  assert.equal(r.ribs.length, 25);
  assert.deepEqual(r.drops.map(d => +d.toFixed(6)), [4, 5.2, 6.4, 7.6, 8.8, 10]);
  for (const rim of r.rims) {
    assert.ok(near(rim[0][1], 19.4) && near(rim[rim.length - 1][1], 19.4), 'rims start and end on the rail');
    assert.ok(rim[0][0] < rim[rim.length - 1][0], 'rims read left to right');
    assert.ok(near(Math.max(...rim.map(p => p[1])), 19.4 + 1.2));
    assert.ok(rim.every(p => p[0] >= 4 - 1e-9 && p[0] <= 10 + 1e-9), 'nothing outside the run');
  }
  for (const [a, b] of r.ribs) assert.ok(near(a[1], 19.4) && b[1] > a[1]);
  assert.throws(() => fanRailing({t0: 1, t1: 1, y: 0, height: 1, fans: 1, ribs: 2}));
  assert.throws(() => fanRailing({t0: 0, t1: 1, y: 0, height: 1, fans: 1, ribs: 1}));
});

test('finCrown rises symmetrically to the corners and tiles the face', () => {
  const f = finCrown({t0: 0, t1: 4, count: 5, low: 0.8, high: 1.6});
  assert.equal(f.length, 5);
  assert.ok(near(f[0].h, 1.6) && near(f[4].h, 1.6) && near(f[2].h, 0.8));
  assert.ok(near(f[1].h, f[3].h) && f[1].h > f[2].h && f[1].h < f[0].h);
  assert.ok(near(f.reduce((s, x) => s + x.w, 0), 4));
  assert.ok(near(f[0].t, 0.4) && near(f[4].t, 3.6));
  const two = finCrown({t0: 0, t1: 1, count: 2, low: 1, high: 2});
  assert.ok(two.every(x => near(x.h, 2)));
  assert.throws(() => finCrown({t0: 0, t1: 1, count: 1, low: 1, high: 2}));
  assert.throws(() => finCrown({t0: 0, t1: 1, count: 3, low: 2, high: 1}));
});

test('tuskCorbelProfile tapers from the top to the point and closes on the wall', () => {
  const p = tuskCorbelProfile({yTop: 7.5, h: 2.6, top: 1.0, tip: 0.2, ribs: 4});
  assert.deepEqual(p[0], [0, 4.9]);
  assert.deepEqual(p[1], [0.2, 4.9]);
  assert.deepEqual(p[p.length - 1], [0, 7.5]);
  assert.deepEqual(p[p.length - 2], [1, 7.5]);
  // the front never steps back as it rises, and stays inside the top projection
  const front = p.slice(1, -1);
  for (let i = 1; i < front.length; i++) {
    assert.ok(front[i][1] >= front[i - 1][1] - 1e-9);
    assert.ok(front[i][0] >= front[i - 1][0] - 1e-9 && front[i][0] <= 1 + 1e-9);
  }
  // counter-clockwise (positive shoelace area) so extrusion faces point out
  let area = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; area += a[0] * b[1] - b[0] * a[1]; }
  assert.ok(area > 0);
  assert.throws(() => tuskCorbelProfile({yTop: 7, h: 2, top: 0.2, tip: 0.5, ribs: 2}));
  assert.throws(() => tuskCorbelProfile({yTop: 7, h: 2, top: 1, tip: 0.2, ribs: 0}));
});
