import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TREE_KINDS, TREE_STYLES, variantsOf, modelMesh, modelOf, modelScale, treeNearM, treeStyle } from './treeModels.ts';
import { leafAtlas } from './leafAtlas.ts';
import { BatchCull, GroupBatch } from '../rendererShared/treeCells.ts';

test('the style flag: off by default, unknown values off', () => {
  assert.equal(treeStyle('', {}), 'lush');
  assert.equal(treeStyle('?treeStyle=lush', {}), 'lush');
  assert.equal(treeStyle('?treeStyle=0', {}), null);
  assert.equal(treeStyle('', { __canalRecallTreeStyle: 'leafy' }), 'leafy');
});

test('near distance: shorter on a touch device, and the address wins', () => {
  const touch = { matchMedia: () => ({ matches: true }) };
  assert.equal(treeNearM('', {}), 60);
  assert.equal(treeNearM('', touch), 12);
  assert.equal(treeNearM('?treeNear=30', touch), 30);
});

test('every kind: finite, one high, unit normals facing out of their triangle, inside the budget', () => {
  for (const kind of TREE_KINDS) for (const style of TREE_STYLES) for (let v = 0; v < variantsOf(kind); v++) {
    const key = `tree-${kind}-${v}`, meshes = (['near', 'far', 'shadow'] as const).map(l => modelMesh(key, style, l));
    const limit = [7500, 900, 560];
    meshes.forEach((m, i) => {
      assert.ok(m.triangles <= limit[i], `${key} ${style} ${i}: ${m.triangles}`);
      assert.equal(m.bark.length, 3 * m.triangles); if (m.uvs) assert.equal(m.uvs.length, 6 * m.triangles);
      let top = 0, flipped = 0;
      for (let t = 0; t < m.triangles; t++) {
        const p = [0, 1, 2].map(k => new THREE.Vector3().fromArray(m.positions, 9 * t + 3 * k)), n = new THREE.Vector3().fromArray(m.normals, 9 * t);
        assert.ok(Math.abs(n.length() - 1) < 1e-3);
        for (const q of p) { assert.ok(Number.isFinite(q.lengthSq())); top = Math.max(top, q.z); assert.ok(q.z > -0.01); }
        if (p[1].sub(p[0]).cross(p[2].sub(p[0])).dot(n) < 0) flipped++;
      }
      assert.ok(top > 0.9 && top < 1.12, `${key} top ${top}`);
      // Leaf cards are drawn on both sides, so up to half of them face in.
      assert.ok(flipped <= m.triangles * (m.uvs ? 0.5 : 0.02), `${key} ${style}: ${flipped} of ${m.triangles} face inwards`);
    });
  }
});

test('the leaf atlas keeps its cover in every mip level, and the core cell is closed', () => {
  const levels = leafAtlas(), share = (l: (typeof levels)[number]) => { let n = 0; for (let i = 3; i < l.data.length; i += 4) if (l.data[i] > 127) n++; return n / (l.width * l.height); };
  assert.equal(levels.length, 9);
  for (const l of levels.slice(1, 6)) assert.ok(Math.abs(share(l) - share(levels[0])) < 0.06, `${l.width}: ${share(l)} vs ${share(levels[0])}`);
  for (let y = 128; y < 256; y++) for (let x = 128; x < 256; x++) assert.equal(levels[0].data[4 * (y * 256 + x) + 3], 255);
});

test('each species goes to its kind; width follows the measured ratio', () => {
  for (const [species, archetype, kind] of [["ulmus hollandica 'vegeta'", 'pyramidal', 'elm'], ['ulmus minor', 'pollarded', 'pruned'], ["ulmus 'columella'", 'columnar', 'column'], ['tilia europaea', 'domed', 'dome'],
    ['platanus hispanica', 'rounded', 'plane'], ['betula pendula', 'upright-oval', 'birch'], ['', 'rounded', 'round'], ['trachycarpus fortunei', 'fan-palm', null]] as const) assert.equal(modelOf(species, archetype), kind);
  assert.ok(modelScale('elm', 15, 0.74)[0] > modelScale('elm', 15, 0.38)[0]);
  assert.deepEqual(modelScale('globe', 8, null), [8, 8]);
});

test('BatchCull shares a batch between a near and a far mesh, whole placements, with hysteresis', () => {
  const b = new GroupBatch('crown-elm-0', true, 8), g = new THREE.BoxGeometry(1, 1, 1);
  const put = (owner: number, x: number) => { const at = b.reserve(owner, 2); for (let i = at; i < at + 2; i++) { new THREE.Matrix4().makeTranslation(x, 0, 0).toArray(b.matrices, 16 * i); b.spheres.set([x, 0, 0, 1], 4 * i); } b.bound(b.segs[b.segs.length - 1], at); };
  put(1, 10); put(2, 100);
  let released = 0;
  const make = (cap: number, fades: Float32Array | null) => { const geo = g.clone(); if (fades) geo.setAttribute('treeFade', new THREE.InstancedBufferAttribute(fades, 1)); const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), cap); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3 * cap), 3); return m; };
  const c = new BatchCull(THREE, b, make, true, g, { makeFar: make, lodM: 50, releaseFar: () => released++ });
  const clip = new THREE.Matrix4().makeOrthographic(-500, 500, 500, -500, -500, 500), at = (x: number) => { c.update(clip, undefined, 0, { x, y: 0, z: 0 }); return [c.mesh.count, c.far.count]; };
  assert.deepEqual(at(0), [2, 2]);
  assert.equal(c.far.instanceMatrix.array[12], 100);
  assert.deepEqual(at(57), [4, 0]);
  assert.deepEqual(at(45), [4, 0], 'just past the line stays near');
  assert.deepEqual(at(30), [2, 2]);
  assert.equal(c.shadow.count, 4);
  c.mesh.dispose(); assert.equal(released, 1);
});
