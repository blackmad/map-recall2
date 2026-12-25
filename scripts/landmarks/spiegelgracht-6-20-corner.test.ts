import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {cornerHouse, ROUND_LIGHTS, SIDE_LIGHTS} from './spiegelgracht-6-20-corner';
import type {BuildingTools} from './cultural-builders';

const material = new T.MeshBasicMaterial(), meshes: T.Mesh[] = [];
cornerHouse({add: (g: T.BufferGeometry, c: string) => { const m = new T.Mesh(g, material); m.name = c; meshes.push(m); }} as unknown as BuildingTools);
/** What the alley wall shows at t metres from its far end. */
const alley = (t: number, y: number) => {
  const l = Math.hypot(5.28, 5.47), x = 5.28 / l, z = 5.47 / l;
  return new T.Raycaster(new T.Vector3(-8.7 + t * x - 6 * z, y, 12.8 + t * z + 6 * x), new T.Vector3(z, 0, -x)).intersectObjects(meshes)[0];
};

test('the alley wall has its sash windows and round lights, set back in the brick', () => {
  const wall = alley(4.5, 7.5); assert.equal(wall.object.name, 'brick');
  for (const w of SIDE_LIGHTS) { const h = alley(w.t[0] + 0.25, w.y[0] + 0.5); assert.equal(h.object.name, 'glass'); assert.ok(h.distance - wall.distance > 0.15); }
  for (const [t, y] of ROUND_LIGHTS) assert.equal(alley(t + 0.15, y).object.name, 'glass');
});

test('the wall rises from the gutter to a curved parapet at the corner', () => {
  assert.equal(alley(7.35, 11.9).object.name, 'brick'); assert.equal(alley(5.9, 10.9).object.name, 'brick'); assert.notEqual(alley(3, 11).object.name, 'brick');
});
