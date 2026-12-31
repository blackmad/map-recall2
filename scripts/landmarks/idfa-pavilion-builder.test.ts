import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {buildIdfaPavilion} from './idfa-pavilion-builder';
import type {BuildingTools} from './cultural-builders';

const material = new T.MeshBasicMaterial(), meshes: T.Mesh[] = [];
buildIdfaPavilion({add: (g: T.BufferGeometry, c: string) => { g.userData.palette = c; meshes.push(new T.Mesh(g, material)); }} as unknown as BuildingTools);
const ray = (from: [number, number, number], dir: [number, number, number]) => new T.Raycaster(new T.Vector3(...from), new T.Vector3(...dir)).intersectObjects(meshes);

test('the arcades are open: a look between the columns reaches the wall three metres behind', () => {
  for (const s of [-1, 1]) for (const u of [6.45, 9.45, 12.45]) {
    const hit = ray([-0.15 + s * (u + 0.95), 5.4, 9], [0, 0, -1])[0];
    assert.ok(hit.point.z < 2.1);
  }
});

test('columns stand between the arches, in front of that wall', () => {
  for (const s of [-1, 1]) for (const u of [7.95, 10.95]) assert.ok(ray([-0.15 + s * u, 5.4, 9], [0, 0, -1])[0].point.z > 5);
});

test('heights: terrace 3 m, wing roofs under 14 m, domes 18.5 m, main roof over 21 m', () => {
  const top = (x: number, z: number) => ray([x, 40, z], [0, -1, 0])[0].point.y;
  assert.ok(Math.abs(top(19, 0) - 3) < 0.05);
  assert.ok(top(-10, -3) < 14);
  assert.ok(top(-15.75, 3.5) > 18);
  assert.ok(top(0, -3) > 21);
});
