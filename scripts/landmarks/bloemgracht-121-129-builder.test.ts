import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {buildBloemgracht121129, NECK_WINDOWS} from './bloemgracht-121-129-builder';
import type {BuildingTools} from './cultural-builders';

const material = new T.MeshBasicMaterial(), meshes: T.Mesh[] = [];
buildBloemgracht121129({add: (g: T.BufferGeometry, c: string) => { const m = new T.Mesh(g, material); m.name = c; meshes.push(m); }} as unknown as BuildingTools);
const ray = (from: [number, number, number], dir: [number, number, number]) => new T.Raycaster(new T.Vector3(...from), new T.Vector3(...dir)).intersectObjects(meshes)[0];
/** What a front running from a to b shows at t metres from its left end, seen from 4 m before it. */
const seen = (a: [number, number], b: [number, number], t: number, y: number) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), [x, z] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  return ray([a[0] + t * x - 4 * z, y, a[1] + t * z + 4 * x], [z, 0, -x]);
};

test('the canal front stands on the canal: fifteen sashes set into the neck-gable house', () => {
  assert.equal(NECK_WINDOWS.length, 15);
  for (const [t, y0, y1] of NECK_WINDOWS) { const hit = seen([6.9, -33.3], [1.5, -31.4], t + 0.2, y0 + (y1 - y0) * 0.3); assert.equal(hit.object.name, 'glass', `${t} ${y0}`); assert.ok(hit.distance > 4.1); }
});

test('Garage Bakker and both Bloemstraat fronts have their windows on the street', () => {
  assert.equal(seen([1.5, -31.4], [-3.6, -29.6], 1.15, 6.7).object.name, 'glass');
  assert.equal(seen([-16.8, 32], [-0.6, 26.2], 1.45, 4.9).object.name, 'glass');
  assert.equal(seen([10.1, 22], [15.3, 20], 1.4, 4.8).object.name, 'glass');
});

test('roofs follow the height survey: neck gable 18.1 m, warehouse 21.8 m, Bloemstraat 10.5 m, workshop ridge 14.1 m', () => {
  const top = (x: number, z: number) => ray([x, 40, z], [0, -1, 0]).point.y;
  assert.ok(Math.abs(top(-9, 20) - 10.45) < 0.05); assert.ok(Math.abs(top(4, 0) - 3.3) < 2.6);
  const box = new T.Box3(); meshes.forEach(m => box.union(new T.Box3().setFromObject(m))); assert.ok(Math.abs(box.max.y - 21.8) < 0.05);
});
