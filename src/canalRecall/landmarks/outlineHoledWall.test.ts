import assert from 'node:assert/strict';
import test from 'node:test';
import {quadArea} from './holedWall';
import {fitsOutline, outlineHoledWall, polyAt, type TY, type WallPoly} from './outlineHoledWall';

const polyArea = (q: WallPoly) => Math.abs(q.pts.reduce((s, a, i) => { const b = q.pts[(i + 1) % q.pts.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2);
const close = (a: number, b: number, eps = 1e-7) => Math.abs(a - b) < eps;

// A Whale-like elevation: bottom lifted at both ends, top folded into a valley.
const bottom: TY[] = [[0, 9], [17, 4.5], [90, 4.5], [102, 8.5]];
const top: TY[] = [[0, 32], [60, 21], [102, 27]];
const outlineArea = () => {
  let s = 0;
  for (let t = 0; t < 102; t += 0.001) s += (polyAt(top, t + 0.0005) - polyAt(bottom, t + 0.0005)) * 0.001;
  return s;
};

test('the face covers the outline minus the openings; backs cover the openings', () => {
  const ops = [{t0: 20, t1: 22, y0: 6, y1: 7.6, depth: 0.2}, {t0: 50, t1: 53, y0: 15, y1: 17, depth: 0.25}, {t0: 3, t1: 4.5, y0: 12, y1: 13.5, depth: 0.2}];
  const w = outlineHoledWall(102, bottom, top, ops);
  const face = w.face.reduce((s, q) => s + polyArea(q), 0);
  const holes = ops.reduce((s, o) => s + (o.t1 - o.t0) * (o.y1 - o.y0), 0);
  assert.ok(Math.abs(face - (outlineArea() - holes)) < 0.05, `${face} vs ${outlineArea() - holes}`);
  assert.ok(close(w.backs.reduce((s, q) => s + quadArea(q), 0), holes));
  assert.equal(w.reveals.every(r => r.length === 4), true, 'four reveals for openings in solid wall');
});

test('every face polygon is counter-clockwise (faces +o) and stays inside the outline', () => {
  const w = outlineHoledWall(102, bottom, top, [{t0: 30, t1: 33, y0: 6, y1: 8, depth: 0.2}]);
  for (const q of w.face) {
    const s = q.pts.reduce((a, p, i) => { const r = q.pts[(i + 1) % q.pts.length]; return a + p[0] * r[1] - r[0] * p[1]; }, 0);
    assert.ok(s > 0);
    for (const p of q.pts) assert.ok(p[1] >= polyAt(bottom, p[0]) - 1e-6 && p[1] <= polyAt(top, p[0]) + 1e-6, JSON.stringify(p));
  }
});

test('a rectangular outline gives the same face area as holedWall', () => {
  const w = outlineHoledWall(10, [[0, 0], [10, 0]], [[0, 6], [10, 6]], [{t0: 2, t1: 4, y0: 1, y1: 3, depth: 0.25}]);
  assert.ok(close(w.face.reduce((s, q) => s + polyArea(q), 0), 56));
});

test('openings outside the outline are refused; fitsOutline checks the lines over the width', () => {
  assert.equal(fitsOutline(bottom, top, 102, {t0: 5, t1: 7, y0: 5, y1: 6}), false, 'under the lifted end');
  assert.equal(fitsOutline(bottom, top, 102, {t0: 58, t1: 62, y0: 19, y1: 21.5}), false, 'through the valley');
  assert.equal(fitsOutline(bottom, top, 102, {t0: 58, t1: 62, y0: 18, y1: 20}), true);
  assert.throws(() => outlineHoledWall(102, bottom, top, [{t0: 5, t1: 7, y0: 5, y1: 6, depth: 0.2}]));
});
