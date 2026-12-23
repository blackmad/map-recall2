import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { bandShare, focalOf, reachScale, treeReach, treeReachHere, STREET_FOCAL } from './treeReach.ts';
import { BatchCull, GroupBatch, LOD_SLACK_M } from '../rendererShared/treeCells.ts';

test('at every distance the models share a tree between them, and none takes over in one step', () => {
  for (const r of [treeReach(false), treeReach(true), treeReach(false, 5)]) {
    const [near, far, speck] = r.bands;
    for (let d = 0; d < speck[2]; d += 0.5) {
      const w = r.bands.map(b => bandShare(b, d)), next = r.bands.map(b => bandShare(b, d + 1));
      assert.ok(Math.abs(w[0] + w[1] + w[2] - 1) < 1e-9 && w.every(v => v >= 0), `${d} m: ${w}`);
      w.forEach((v, i) => assert.ok(Math.abs(v - next[i]) < 0.16, `${d} m, model ${i}: ${v} to ${next[i]}`));
    }
    assert.equal(bandShare(speck, r.reachM), 0);
    assert.ok(near[3] <= far[2]);
  }
});

test('a phone takes its own distances, and the address moves the first line', () => {
  const touch = { matchMedia: () => ({ matches: true }) }, middle = (r: { bands: number[][] }) => (r.bands[0][2] + r.bands[0][3]) / 2;
  assert.ok(middle(treeReachHere('', touch)) < middle(treeReachHere('', {})));
  assert.equal(middle(treeReachHere('?treeNear=30', touch)), 30);
});

test('the reach is a street\'s below 30 m and grows from the air; the lens is read from the clip matrix', () => {
  assert.equal(reachScale(2), 1); assert.equal(reachScale(30), 1); assert.equal(reachScale(120), 16);
  const clip = new THREE.PerspectiveCamera(65, 1.6, 1, 2000).projectionMatrix.clone().multiply(new THREE.Matrix4().makeRotationX(0.7)).multiply(new THREE.Matrix4().makeScale(3, 3, 3));
  assert.ok(Math.abs(focalOf(clip.elements) - STREET_FOCAL) < 1e-6);
});

test('BatchCull gives each tree to the models its distance needs, both near a line, and shadows only within reach', () => {
  const b = new GroupBatch('tree-elm-0', true, 8), g = new THREE.BoxGeometry(1, 1, 1);
  const put = (owner: number, x: number) => { const at = b.reserve(owner, 1); new THREE.Matrix4().makeTranslation(x, 0, 0).toArray(b.matrices, 16 * at); b.spheres.set([x, 0, 0, 1], 4 * at); b.bound(b.segs[b.segs.length - 1], at); };
  const reach = treeReach(false);
  [10, 80, 130, 190, 400, 1200].forEach((x, i) => put(i + 1, x));
  let released = 0;
  const make = (cap: number, fades: Float32Array | null) => { const geo = g.clone(); if (fades) geo.setAttribute('treeFade', new THREE.InstancedBufferAttribute(fades, 1)); const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), cap); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3 * cap), 3); return m; };
  const c = new BatchCull(THREE, b, make, true, g, { make: [make, make], bands: reach.bands, shadowM: () => reach.shadowM, release: () => released++ });
  const clip = new THREE.Matrix4().makeOrthographic(-3000, 3000, 3000, -3000, -3000, 3000);
  const at = (x: number) => { c.update(clip, undefined, 0, { x, y: 0, z: 0 }); return c.levels.map((m: any) => Array.from({ length: m.count }, (_, i) => m.instanceMatrix.array[16 * i + 12])); };
  assert.deepEqual(at(0), [[10, 80], [80, 130, 190], [190, 400]]);
  assert.equal(c.shadow.count, 5);
  assert.deepEqual(at(LOD_SLACK_M - 1), [[10, 80], [80, 130, 190], [190, 400]], 'not shared out again yet');
  assert.deepEqual(at(400), [[400], [190], [10, 80, 130, 190, 1200]]);
  // A band that moves (a longer lens) shares them out again on the spot.
  reach.bands[1][2] += 300; reach.bands[1][3] += 300; reach.bands[2][0] += 300; reach.bands[2][1] += 300;
  assert.deepEqual(at(400)[1], [10, 80, 130, 190]);
  c.mesh.dispose(); assert.equal(released, 2);
});
