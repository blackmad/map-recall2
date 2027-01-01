import assert from 'node:assert/strict';
import test from 'node:test';
import { besideFaces, landEdge, openEdges, wallsAt } from './landEdge.js';
import type { Vec2 } from './surface.js';

const all = () => true;
/** Land where y > 2, a 10 x 6 m field. */
const field = (land: (x: number, y: number) => number) => {
  const res = 0.5, width = 20, height = 12, sdf = new Float32Array(width * height);
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) sdf[j * width + i] = land((i + 0.5) * res, (j + 0.5) * res);
  return { x0: 0, y0: 0, res, width, height, sdf };
};

test('the edge is one line where the land is cut, water on its left', () => {
  const [line, ...rest] = landEdge(field((_x, y) => y - 2), all);
  assert.equal(rest.length, 0);
  assert.ok(line.every(p => Math.abs(p[1] - 2) < 1e-6));
  // Land lies at higher y, so with water on the left the line runs to lower x.
  assert.ok(line[0][0] > line[line.length - 1][0]);
});

test('an island of land has a closed edge', () => {
  const lines = landEdge(field((x, y) => 1.5 - Math.hypot(x - 5, y - 3)), all);
  assert.equal(lines.length, 1);
  assert.deepEqual(lines[0][0], lines[0][lines[0].length - 1]);
});

test('two corners of land that touch give two edges', () => {
  const lines = landEdge({ x0: 0, y0: 0, res: 1, width: 2, height: 2, sdf: new Float32Array([1, -1, -1, 1]) }, all);
  assert.equal(lines.length, 2);
  assert.ok(lines.every(l => l.length === 2));
});

test('only what no wall stands along is open, and it runs on to the walls beside it', () => {
  const edge: Vec2[] = [[10, 2], [0, 2]], walls: [Vec2, Vec2][] = [[[10, 2.1], [6, 2.1]], [[4, 2], [0, 2]]];
  const open = openEdges([edge], walls);
  assert.equal(open.length, 1);
  assert.equal(open[0].length, 2);
  assert.ok(open[0][0][0] > 6 && open[0][0][0] < 6.4);
  assert.ok(open[0][1][0] < 4 && open[0][1][0] > 3.6);
  assert.deepEqual(openEdges([edge], [[[10, 2], [0, 2]]]), []);
});

test('an open edge keeps its corner', () => {
  const open = openEdges([[[0, 0], [3, 0], [3, 3]]], []);
  assert.equal(open.length, 1);
  assert.deepEqual(open[0].map(p => p.map(v => Math.round(v * 10) / 10)), [[0, 0], [3, 0], [3, 3]]);
});

test('a wall is read from the drawn faces, at the height asked', () => {
  const mesh = { positions: [0, 0, 0, 4, 0, 0, 4, 0, 3, 0, 0, 3], indices: [0, 1, 2, 0, 2, 3] };
  const walls = wallsAt(mesh, () => 0.6, all), xs = walls.flat().map(p => p[0]);
  assert.equal(walls.length, 2);
  assert.equal(Math.min(...xs), 0);
  assert.equal(Math.max(...xs), 4);
  assert.deepEqual(wallsAt(mesh, () => 5, all), []);
  assert.deepEqual(wallsAt(mesh, () => 0.6, () => false), []);
});

test('beside a face means within the distance of it', () => {
  const near = besideFaces([[[0, 0], [10, 0]]], 6);
  assert.ok(near(5, 5.9) && near(-4, -4));
  assert.ok(!near(5, 6.1) && !near(17, 0));
});
