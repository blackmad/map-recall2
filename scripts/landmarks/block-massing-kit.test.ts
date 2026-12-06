import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blockFaces, coveredBy, faceBuried, faceOf, gridOpenings, type Block} from './block-massing-kit';

const rect = (x0: number, x1: number, z0: number, z1: number): [number, number][] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

test('gridOpenings divides the face into whole bays between its margins', () => {
  const ops = gridOpenings(20, {bay: 2.1, pier: 0.4, rows: [[1, 2], [3, 4]], depth: 0.3, margin: 0.5});
  const n = Math.round(19 / 2.1);
  assert.equal(ops.length, 2 * n);
  const bay = 19 / n;
  const row = ops.filter(o => o.y0 === 1);
  assert.ok(Math.abs(row[0].t0 - (0.5 + 0.2)) < 1e-9);
  assert.ok(Math.abs(row.at(-1)!.t1 - (20 - 0.5 - 0.2)) < 1e-9);
  for (const o of row) assert.ok(Math.abs(o.t1 - o.t0 - (bay - 0.4)) < 1e-9);
  assert.deepEqual(gridOpenings(0.5, {bay: 2, pier: 0.4, rows: [[0, 1]], depth: 0.2, margin: 0.2}), []);
});

test('faces run counter-clockwise with outward normals; holes face into the hole', () => {
  const bl: Block = {id: 'a', ring: rect(0, 10, 0, 10), base: 0, top: 5, holes: [rect(4, 6, 4, 6)]};
  const faces = blockFaces(bl);
  assert.equal(faces.length, 8);
  for (const {face, hole} of faces) {
    const mid = face.P(face.L / 2, 1, 0.5);
    const inHole = mid[0] > 4 && mid[0] < 6 && mid[2] > 4 && mid[2] < 6;
    const outside = mid[0] < 0 || mid[0] > 10 || mid[2] < 0 || mid[2] > 10;
    assert.ok(hole ? inHole : outside, `face normal points ${hole ? 'into the hole' : 'out'}`);
  }
});

test('openings in front of a neighbouring block are covered; a wall fully inside one is buried', () => {
  const tall: Block = {id: 'tall', ring: rect(0, 10, 0, 10), base: 0, top: 30};
  const low: Block = {id: 'low', ring: rect(10, 20, 0, 10), base: 0, top: 8};
  // east face of the tall block (x = 10): a -> b with the ring counter-clockwise in (x, z)
  const east = blockFaces(tall).map(f => f.face).find(f => f.n[0] > 0.9)!;
  assert.equal(coveredBy([tall, low], tall, east, {t0: 2, t1: 4, y0: 1, y1: 3}), true);
  assert.equal(coveredBy([tall, low], tall, east, {t0: 2, t1: 4, y0: 10, y1: 12}), false);
  assert.equal(faceBuried([tall, low], tall, east), false);
  const west = blockFaces(low).map(f => f.face).find(f => f.n[0] < -0.9)!;
  assert.equal(faceBuried([tall, low], low, west), true);
  assert.ok(Math.abs(faceOf([0, 0], [3, 4]).L - 5) < 1e-12);
});
