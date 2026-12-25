import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {buildFrascati, NES_ARCHES} from './frascati-builder';
import type {BuildingTools} from './cultural-builders';

const material = new T.MeshBasicMaterial(), meshes: T.Mesh[] = [];
buildFrascati({add: (g: T.BufferGeometry, c: string) => { const m = new T.Mesh(g, material); m.name = c; meshes.push(m); }} as unknown as BuildingTools);
const ray = (from: [number, number, number], dir: [number, number, number]) => new T.Raycaster(new T.Vector3(...from), new T.Vector3(...dir)).intersectObjects(meshes)[0];
/** What the Nes front shows at t metres from its left end. */
const nes = (t: number, y: number) => { const l = Math.hypot(37.3, 2.5), [x, z] = [37.3 / l, 2.5 / l]; return ray([-17.7 + t * x - 5 * z, y, 23.9 + t * z + 5 * x], [z, 0, -x]); };

test('five arches of the Nes front are glazed and three are blind', () => {
  for (const a of NES_ARCHES) {
    const seen = [-0.32, 0.17, 0.29].map(u => nes(a.t + u * a.w * 0.5, 5.5).object.name);
    assert.equal(seen.includes('glass'), !a.blind, `arch at ${a.t}: ${seen.join(' ')}`);
  }
});

test('glass stands back in the wall, not on it', () => {
  const hit = nes(3.4, 5.5), front = nes(25, 5.5);
  assert.ok(hit.distance - front.distance > 0.2, `${hit.distance} against ${front.distance}`);
});

test('roofs: stage house 16.1 m, front 11 m, low end 9.5 m, canal house 13.9 m', () => {
  const top = (x: number, z: number) => ray([x, 40, z], [0, -1, 0]).point.y;
  assert.ok(Math.abs(top(-3, 5) - 16.1) < 0.05); assert.ok(Math.abs(top(-15, 10) - 11) < 0.05);
  assert.ok(Math.abs(top(15, 23) - 9.5) < 0.05); assert.ok(Math.abs(top(8, -21) - 13.9) < 0.05);
});
