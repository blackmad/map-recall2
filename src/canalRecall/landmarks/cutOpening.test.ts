import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cutOpening, splitAtPoints, subtractOutline, type CutFace, type P3} from './cutOpening.ts';

const quad = (id: number, a: P3, b: P3, c: P3, d: P3, opening = false): CutFace[] => [{id, tri: [a, b, c], opening}, {id: id + 1, tri: [a, c, d], opening}];
const wall = (x0: number, x1: number, y0: number, y1: number, z = 0, id = 0) => quad(id, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
const area = (p: ArrayLike<number>[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2);
const box: [number, number][] = [[-1, 0], [1, 0], [1, 2], [-1, 2]];
const arch: [number, number][] = [[-1, 0], [1, 0], [1, 1], ...Array.from({length: 7}, (_, i): [number, number] => [Math.cos(Math.PI * (i + 1) / 8), 1 + Math.sin(Math.PI * (i + 1) / 8)]), [-1, 1]];

test('a square and an arched hole leave exactly the rest of the wall, facing the same way', () => {
  for (const outline of [box, arch]) {
    const r = cutOpening(wall(-4, 4, -3, 6), outline, -0.2);
    assert.ok(typeof r !== 'string', String(r));
    const left = r.cut.flatMap(c => c.pieces);
    assert.ok(Math.abs(left.reduce((s, p) => s + area(p), 0) + area(outline) - 72) < 1e-6);
    assert.ok(left.every(p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) > 0), 'winding kept');
    assert.ok(Math.abs(r.reveal.reduce((s, [a, b]) => s + Math.hypot(b[0] - a[0], b[1] - a[1]), 0) - outline.reduce((s, a, i) => { const b = outline[(i + 1) % outline.length]; return s + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0)) < 1e-6, 'lined all round');
  }
});

test('the reveal faces into the hole and runs from the wall face to the back', () => {
  const r = cutOpening(wall(-4, 4, -3, 6, 0.04), box, -0.2);
  assert.ok(typeof r !== 'string');
  for (const [a, b, c] of r.reveal) {
    const e = b.map((v, k) => v - a[k]), g = c.map((v, k) => v - a[k]), n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2]];
    assert.ok(n[0] * (0 - a[0]) + n[1] * (1 - a[1]) > 0, 'faces the middle');
    assert.equal(a[2], 0.04); assert.equal(c[2], -0.2);
  }
});

test('a wall slab loses its back face too, and a skewed wall keeps its slope at the reveal', () => {
  const back = quad(2, [-4, -3, -0.1], [-4, 6, -0.1], [4, 6, -0.1], [4, -3, -0.1]);
  const r = cutOpening([...wall(-4, 4, -3, 6), ...back], box, -0.2);
  assert.ok(typeof r !== 'string');
  assert.deepEqual([...new Set(r.cut.map(c => c.id))].sort(), [0, 1, 2, 3]);
  const s = cutOpening(quad(0, [-4, -3, -0.08], [4, -3, 0.08], [4, 6, 0.08], [-4, 6, -0.08]), box, -0.2);
  assert.ok(typeof s !== 'string');
  assert.ok(Math.abs(s.reveal[0][0][2] + 0.02) < 1e-6 && Math.abs(s.reveal[0][1][2] - 0.02) < 1e-6);
});

test('a course 6 cm out is broken by the window, and the reveal closes its cut ends', () => {
  const course = [...wall(-4, 4, 1, 1.2, 0.06, 10), ...quad(12, [-4, 1, 0], [4, 1, 0], [4, 1, 0.06], [-4, 1, 0.06]), ...quad(14, [-4, 1.2, 0.06], [4, 1.2, 0.06], [4, 1.2, 0], [-4, 1.2, 0])];
  const r = cutOpening([...wall(-4, 4, -3, 6), ...course], box, -0.2);
  assert.ok(typeof r !== 'string', String(r));
  const side = r.reveal.filter(q => q.every(p => Math.abs(p[0] - 1) < 1e-6));
  for (const [a, b] of side) { const mid = (a[1] + b[1]) / 2; assert.ok(Math.abs(a[2] - (mid > 1 && mid < 1.2 ? 0.06 : 0)) < 1e-6, `at ${mid}`); }
  assert.ok(Math.abs(side.reduce((s, [a, b]) => s + Math.abs(b[1] - a[1]), 0) - 2) < 1e-6);
  assert.ok(r.cut.filter(c => c.id >= 10).flatMap(c => c.pieces).every(p => p.every(q => Math.abs(q[0]) >= 1 - 1e-9)));
});

test('refused: a wall that ends in the hole, a balcony in front of it, an opening already there; a floor edge behind it is cut back', () => {
  assert.equal(cutOpening(wall(-4, 0.5, -3, 6), box, -0.2), 'the wall ends inside it');
  const floor = quad(4, [-4, 1, -2], [4, 1, -2], [4, 1, 0], [-4, 1, 0]);
  const cutBack = cutOpening([...wall(-4, 4, -3, 6), ...floor], box, -0.2);
  assert.ok(typeof cutBack !== 'string');
  assert.ok(cutBack.cut.filter(c => c.id >= 4).flatMap(c => c.pieces).every(p => p.every(q => Math.abs(q[0]) >= 1 - 1e-9) || p.every(q => q[2] <= -0.2 + 1e-9)), 'nothing of the floor left in the reveal');
  const slab = floor.map(f => ({...f, tri: f.tri.map(p => [p[0], p[1], p[2] + 0.3]) as CutFace['tri']}));
  assert.equal(cutOpening([...wall(-4, 4, -3, 6), ...slab], box, -0.2), 'something in front');
  assert.equal(cutOpening([...wall(-4, 4, -3, 6), ...quad(4, [0, 0, 0.05], [1, 0, 0.05], [1, 1, 0.05], [0, 1, 0.05], true)], box, -0.2), 'an opening already');
  assert.equal(cutOpening([], box, -0.2), 'no wall');
  assert.equal(typeof cutOpening([...wall(-4, 4, -3, 6), ...floor.map(f => ({...f, tri: f.tri.map(p => [p[0], p[1], p[2] - 0.5]) as CutFace['tri']}))], box, -0.2), 'object', 'a floor behind the new glass is out of sight');
});

test('subtractOutline: a triangle clear of the outline comes back whole', () => {
  const t: P3[] = [[3, 0, 0], [4, 0, 0], [4, 1, 0]], r = subtractOutline(t, box);
  assert.equal(r.inside.length, 0);
  assert.equal(r.left.length, 1);
});

test('an outline whose sides are no whole millimetres is lined all round too', () => {
  const w = 1.29 - 1e-7, odd: [number, number][] = [[-w, 0], [w, 0], [w, 2.5799999], [-w, 2.5799999]], r = cutOpening(wall(-4, 4, -3, 6), odd, -0.17);
  assert.ok(typeof r !== 'string');
  const run = r.reveal.reduce((s, [a, b]) => s + Math.hypot(b[0] - a[0], b[1] - a[1]), 0);
  assert.ok(Math.abs(run - 2 * (2 * w + 2.5799999)) < 1e-6, String(run));
});

test('a triangle takes the corners its neighbour has on their common edge, and no others', () => {
  const tri = [[0, 0, 0], [4, 4, 0], [0, 4, 0]], on: P3[] = [[1, 1, 0], [3, 3, 0], [2, 2, 0.1], [0, 2, 0], [0, 0, 0]];
  const pieces = splitAtPoints(tri, 0, on, (a, b) => Math.min(a[1], b[1]) < 0.5 && Math.max(a[1], b[1]) > 0.5);
  assert.ok(Math.abs(pieces.reduce((s, p) => s + area(p), 0) - 8) < 1e-9);
  const corners = new Set(pieces.flat().map(p => p.join()));
  assert.ok(corners.has('1,1,0') && corners.has('0,2,0') && !corners.has('2,2,0.1'));
  assert.deepEqual(splitAtPoints(tri, 0, on, () => false), [tri]);
});
