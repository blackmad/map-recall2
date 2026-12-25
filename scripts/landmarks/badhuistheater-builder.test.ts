import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {buildBadhuistheater, DRUM_DOORS, DRUM_WINDOWS} from './badhuistheater-builder';
import type {BuildingTools} from './cultural-builders';

const material = new T.MeshBasicMaterial(), meshes: T.Mesh[] = [];
buildBadhuistheater({add: (g: T.BufferGeometry, c: string) => { const m = new T.Mesh(g, material); m.name = c; meshes.push(m); }} as unknown as BuildingTools);
const ray = (from: [number, number, number], dir: [number, number, number]) => new T.Raycaster(new T.Vector3(...from), new T.Vector3(...dir)).intersectObjects(meshes)[0];
/** What stands at `phi` degrees round the drum, seen from 20 m out at height y. */
const seen = (phi: number, y: number) => { const s = Math.sin(phi * Math.PI / 180), c = Math.cos(phi * Math.PI / 180); return ray([-0.2 + 20 * s, y, -0.93 + 20 * c], [-s, 0, -c]); };

test('every window of the drum is glass set back in the brick', () => {
  for (const {phi} of DRUM_WINDOWS) {
    const hit = seen(phi + 1.3, 2.45);
    assert.equal(hit.object.name, 'glass', `window at ${phi}`); assert.ok(20 - hit.distance < 9.4, `window at ${phi} stands on the wall`);
  }
});

test('two black doors, and brick between the windows', () => {
  for (const phi of DRUM_DOORS) assert.equal(seen(phi, 1.4).object.name, 'dark');
  for (const phi of [78, 170, 214]) assert.equal(seen(phi, 2.45).object.name, 'brick');
});

test('steps back in rings: drum 3.4 m, lower ring 4.7 m, slate cap to 7.5 m, chimney 11.4 m', () => {
  const top = (r: number) => ray([-0.2 - r, 40, -0.93], [0, -1, 0]).point.y;
  assert.ok(Math.abs(top(8.2) - 3.4) < 0.05); assert.ok(Math.abs(top(5.9) - 4.72) < 0.05); assert.ok(Math.abs(top(0) - 11.42) < 0.05);
  assert.ok(top(4) > 7.5 && top(4) < 8.3);
});
