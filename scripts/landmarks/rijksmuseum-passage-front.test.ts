// Named regressions for the front over the Rijksmuseum passage (Stadhouderskade, Museumbrug junction): feedback f8cfe13f
// "texture fighting" (a second slate sheet at 19.1 m) and 2b3e9933 "is this really a bare wall?", both build eb7e2b0.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {buildRijksmuseum} from './rijksmuseum-builder';

type Colour = Parameters<BuildingTools['add']>[1];
function record() {
  const parts: {g: T.BufferGeometry; c: Colour}[] = [];
  const add: BuildingTools['add'] = (g, c, x = 0, y = 0, z = 0, a = 0) => { g.rotateY(a); g.translate(x, y, z); parts.push({g, c}); };
  const hip: BuildingTools['hip'] = (x, y, z, w, d, h, c) => { const g = new T.BufferGeometry(), v = [[-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [w / 2, 0, d / 2], [-w / 2, 0, d / 2], [0, h, 0]]; g.setAttribute('position', new T.Float32BufferAttribute([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4].flatMap(i => v[i]), 3)); add(g, c, x, y, z); };
  const unused = () => { throw Error('unused'); };
  const tools: BuildingTools = {add, box: (x, y, z, w, h, d, c, a = 0) => add(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z, a), hip, prism: unused, gableRoof: unused, window: unused, clock: unused, sign: () => {}};
  return {parts, tools};
}
const boxOf = (g: T.BufferGeometry) => { g.computeBoundingBox(); return g.boundingBox!; };
const front = (b: T.Box3) => b.min.x > -10.5 && b.max.x < 10.5 && b.min.z > 57.5;

test('f8cfe13f: no slate sheet lies at 19.1 m over the front', () => {
  const {parts, tools} = record();
  buildRijksmuseum(0, 0, tools);
  const sheets = parts.map(p => boxOf(p.g)).filter(b => Math.abs(b.min.y - 19.1) < 0.01 && Math.abs(b.max.y - 19.1) < 0.01);
  assert.equal(sheets.length, 0);
});

test('2b3e9933: the front between the towers carries a great window and a gable, not a bare wall', () => {
  const {parts, tools} = record();
  buildRijksmuseum(0, 0, tools);
  const boxes = parts.map(p => ({c: p.c, b: boxOf(p.g)})).filter(p => front(p.b));
  const panes = boxes.filter(p => (p.c === 'dark' || p.c === 'glass') && p.b.min.y > 10 && p.b.max.y < 31);
  assert.ok(panes.length >= 3, `front windows ${panes.length}`);
  assert.ok(panes.some(p => p.b.max.y - p.b.min.y > 8 && Math.abs(p.b.min.x + p.b.max.x) < 1), 'one tall window in the centre bay');
  const top = Math.max(...boxes.map(p => p.b.max.y));
  assert.ok(top > 30, `front gable / figure top ${top}`);
});

test('the passage mouth stays open under its arches: 3 openings clear to 4.5 m between the mapped piers', () => {
  const {parts, tools} = record();
  buildRijksmuseum(0, 0, tools);
  const group = new T.Group();
  for (const p of parts) group.add(new T.Mesh(p.g, new T.MeshBasicMaterial({side: T.DoubleSide})));
  group.updateMatrixWorld(true);
  const ray = new T.Raycaster();
  for (const x of [-7, 0, 7]) for (const z of [58.6, 59.2, 60.0]) {
    ray.set(new T.Vector3(x, 4.5, z), new T.Vector3(0, -1, 0));
    assert.equal(ray.intersectObject(group, true).length, 0, `passage mouth blocked at x ${x}, z ${z}`);
  }
});
