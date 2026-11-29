// Named regressions for the Rijksmuseum passage front on the Stadhouderskade (Museumbrug junction):
// feedback f8cfe13f "texture fighting" (a jagged crack across the gable over the passage) and 2b3e9933 "is this really a bare
// wall?" (no window, course or pilaster between the towers), both build eb7e2b0. Run:
//   node --import tsx --test scripts/landmarks/rijksmuseum-passage-front.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import polygonClipping, {type MultiPolygon} from 'polygon-clipping';
import type {BuildingTools} from './cultural-builders';
import footprint from './rijksmuseum-footprints.json';
import {buildRijksmuseum} from './rijksmuseum-builder';
import {passageFrontCutBox, passageFrontWall, residualWithoutPassageFront, splitUpFaces} from './rijksmuseum-passage-front';

type Colour = Parameters<BuildingTools['add']>[1];
function record() {
  const parts: {g: T.BufferGeometry; c: Colour}[] = [];
  const add: BuildingTools['add'] = (g, c, x = 0, y = 0, z = 0, a = 0) => { g.rotateY(a); g.translate(x, y, z); parts.push({g, c}); };
  const hip: BuildingTools['hip'] = (x, y, z, w, d, h, c) => { const g = new T.BufferGeometry(), v = [[-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [w / 2, 0, d / 2], [-w / 2, 0, d / 2], [0, h, 0]]; g.setAttribute('position', new T.Float32BufferAttribute([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4].flatMap(i => v[i]), 3)); add(g, c, x, y, z); };
  const unused = () => { throw Error('unused'); };
  const tools: BuildingTools = {add, box: (x, y, z, w, h, d, c, a = 0) => add(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z, a), hip, prism: unused, gableRoof: unused, window: unused, clock: unused, sign: unused};
  return {parts, tools};
}
const boxOf = (g: T.BufferGeometry) => { g.computeBoundingBox(); return g.boundingBox!; };

test('the passage block front is the 24 m eaves wall at z ~58.5, the parent line ~0.4 m in front', () => {
  const w = passageFrontWall();
  assert.equal(w.eaves, 24);
  assert.equal(w.base, 8.5);
  assert.ok(Math.abs(w.a[1] - 58.56) < 0.05 && Math.abs(w.b[1] - 58.44) < 0.05, JSON.stringify(w));
  assert.ok(w.n[1] > 0.99);
  assert.ok(w.front > 0.3 && w.front < 0.55, String(w.front));
});

test('f8cfe13f: no upper residual (the 19 m sliver screen) stands in front of the passage block or its towers', () => {
  const cut = residualWithoutPassageFront(footprint.residualParentPolygons as number[][][][]);
  const box = passageFrontCutBox();
  const inside = polygonClipping.intersection(cut as MultiPolygon, [[box]] as MultiPolygon);
  const area = inside.flat().reduce((t, ring) => t + Math.abs(ring.slice(0, -1).reduce((s, p, i) => s + p[0] * ring[i + 1][1] - ring[i + 1][0] * p[1], 0)) / 2, 0);
  assert.ok(area < 1e-6, `residual left in the cut box: ${area} m2`);
  // The Philips-wing tail (the residual's reason to exist) is kept.
  const whole = (p: MultiPolygon) => p.flat().reduce((t, ring) => t + ring.slice(0, -1).reduce((s, q, i) => s + q[0] * ring[i + 1][1] - ring[i + 1][0] * q[1], 0) / 2, 0);
  assert.ok(Math.abs(whole(cut as MultiPolygon)) > 0.9 * Math.abs(whole(footprint.residualParentPolygons as MultiPolygon)) - 50);
});

test('f8cfe13f: the residual takes its slate top from its own cap, with no second sheet 0.1 m above the brick', () => {
  const {parts, tools} = record();
  buildRijksmuseum(0, 0, tools);
  const sheets = parts.filter(p => p.c === 'slate' && Math.abs(boxOf(p.g).min.y - 19.1) < 0.01 && Math.abs(boxOf(p.g).max.y - 19.1) < 0.01);
  assert.equal(sheets.length, 0);
  const g = new T.ExtrudeGeometry(new T.Shape([new T.Vector2(0, 0), new T.Vector2(2, 0), new T.Vector2(2, 1), new T.Vector2(0, 1)]), {depth: 3, bevelEnabled: false});
  g.rotateX(Math.PI / 2);
  const [walls, tops] = splitUpFaces(g);
  assert.equal(walls.getAttribute('position').count + (tops?.getAttribute('position').count ?? 0), g.getAttribute('position').count);
  assert.equal(tops?.getAttribute('position').count, 6);
});

test('2b3e9933: the front between the towers carries windows, a gable and pilasters (not a bare wall)', () => {
  const {parts, tools} = record();
  buildRijksmuseum(0, 0, tools);
  const front = (p: {g: T.BufferGeometry}) => { const b = boxOf(p.g); return b.min.x > -10.5 && b.max.x < 10.5 && b.min.z > 58.3; };
  const glass = parts.filter(p => p.c === 'dark' && front(p) && boxOf(p.g).min.y > 10 && boxOf(p.g).max.y < 31);
  assert.ok(glass.length >= 6, `front windows ${glass.length}`);
  const tall = glass.map(p => boxOf(p.g)).filter(b => b.max.y - b.min.y > 9);
  assert.equal(tall.length, 1, 'one tall tracery window in the centre bay');
  assert.ok(Math.abs((tall[0].min.x + tall[0].max.x) / 2) < 0.5);
  const top = Math.max(...parts.filter(front).map(p => boxOf(p.g).max.y));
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
