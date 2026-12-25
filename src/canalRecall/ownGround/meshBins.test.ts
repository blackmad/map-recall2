import assert from 'node:assert/strict';
import test from 'node:test';
import { trianglesNear } from './meshBins';

const rnd = (seed: number) => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

/** Triangles of every size, some over many bins, some with corners exactly on a bin's edge. */
function mesh(n: number, r: () => number) {
  const positions = new Float32Array(n * 9), indices = Uint32Array.from({ length: n * 3 }, (_, i) => i);
  for (let t = 0; t < n; t++) {
    const x = r() * 400 - 200, y = r() * 400 - 200, size = t % 40 === 0 ? 300 : 6;
    for (let k = 0; k < 3; k++) { const q = (v: number) => (t % 5 === 0 ? Math.round(v / 8) * 8 : v); positions.set([q(x + r() * size), q(y + r() * size), r()], t * 9 + k * 3); }
  }
  return { positions, indices };
}
const boxed = (m: ReturnType<typeof mesh>, x: number, y: number, t: number) => {
  const p = m.positions, v = [0, 1, 2].map(k => m.indices[t + k] * 3), xs = v.map(i => p[i]), ys = v.map(i => p[i + 1]);
  return Math.min(...xs) <= x && Math.max(...xs) >= x && Math.min(...ys) <= y && Math.max(...ys) >= y;
};
const near = (m: ReturnType<typeof mesh>, x: number, y: number) => { const out: number[] = []; trianglesNear(m, x, y, t => out.push(t)); return out; };

test('trianglesNear: once binned it still offers every triangle over the point, in mesh order, and few others', () => {
  const r = rnd(7), m = mesh(3000, r);
  let offered = 0;
  for (let i = 0; i < 1500; i++) {
    // Every third point is a corner of the mesh, on the edge of its triangle's box.
    const c = Math.floor(r() * 9000) * 3, [x, y] = i % 3 ? [r() * 700 - 300, r() * 700 - 300] : [m.positions[c], m.positions[c + 1]];
    const got = near(m, x, y), want: number[] = [];
    for (let t = 0; t < m.indices.length; t += 3) if (boxed(m, x, y, t)) want.push(t);
    assert.deepEqual(got.filter(t => boxed(m, x, y, t)), want);
    assert.ok(got.every((t, k) => !k || t > got[k - 1]));
    if (i >= 6) offered += got.length;
  }
  assert.ok(offered < 1500 * 3000 * 0.1, `${offered} triangles offered`);
});

test('trianglesNear: a mesh whose arrays were replaced is read again', () => {
  const m = mesh(200, rnd(3));
  for (let i = 0; i < 10; i++) near(m, 0, 0);
  const moved = mesh(200, rnd(9)); m.positions = moved.positions;
  const [x, y] = [m.positions[0], m.positions[1]];
  assert.ok(near(m, x, y).includes(0));
});

test('trianglesNear: an empty mesh offers nothing', () => {
  const m = { positions: new Float32Array(0), indices: new Uint32Array(0) };
  for (let i = 0; i < 10; i++) assert.deepEqual(near(m, 0, 0), []);
});
