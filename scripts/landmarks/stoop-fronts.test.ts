import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {stoop} from './canal-front-kit';
import {beginStoops, endStoops, frontHoles, frontPlates} from './stoop-fronts';
import {STOOP_FRONTS} from './stoop-fronts-data';

test('the stone front and its openings fill the landing with no gap and no overlap', () => {
  for (const list of Object.values(STOOP_FRONTS).flat()) for (const [w, top] of [[1.1, 0.6], [1.6, 1.4], [3.4, 2.2]]) {
    const holes = frontHoles(2, 2 + w, top, list), plates = frontPlates(2, 2 + w, top, holes);
    const area = (p: {t0: number; t1: number; y0: number; y1: number}) => (p.t1 - p.t0) * (p.y1 - p.y0);
    assert.ok([...holes, ...plates].every(p => p.t1 > p.t0 && p.y1 > p.y0 && p.y0 >= 0 && p.y1 <= top + 1e-9), JSON.stringify(list));
    assert.ok(Math.abs([...holes, ...plates].reduce((s, p) => s + area(p), 0) - (w - 0.24) * top) < 1e-6, JSON.stringify(list));
  }
});

test('a stoop is closed from the street: a ray at any point under the landing meets its front', () => {
  const geoms: T.BufferGeometry[] = [], b = {add: (g: T.BufferGeometry) => { geoms.push(g); }} as unknown as BuildingTools;
  const F = {origin: [0, 0], tangent: [1, 0], n: [0, 1]} as never;
  stoop(b, F, {t0: 0, t1: 3.4, top: 2.4, depth: 1.7, flights: [], stone: 'stone', rail: 'dark', under: [{kind: 'iron', w: 1.25, h: 1.6}]});
  const meshes = geoms.map(g => new T.Mesh(g)), ray = new T.Raycaster();
  for (let x = 0.03; x < 3.4; x += 0.11) for (let y = 0.05; y < 2.1; y += 0.13) {
    ray.set(new T.Vector3(x, y, 5), new T.Vector3(0, 0, -1));
    const hit = ray.intersectObjects(meshes)[0];
    assert.ok(hit && hit.point.z > 1.3, `${x}, ${y}: ${hit?.point.z}`);
  }
});

test('the list of a model must name every stoop its builder draws', () => {
  beginStoops('herengracht-458-460');
  assert.throws(endStoops, /0 stoops drawn, 2 described/);
  beginStoops('a model without stoops'); endStoops();
});
