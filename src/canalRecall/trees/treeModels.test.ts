import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TREE_KINDS, TREE_STYLES, variantsOf, modelMesh, modelOf, modelScale, treeStyle } from './treeModels.ts';
import { trainedRows } from './trainedRows.ts';
import { leafAtlas } from './leafAtlas.ts';

test('the style flag: off by default, unknown values off', () => {
  assert.equal(treeStyle('', {}), 'lush');
  assert.equal(treeStyle('?treeStyle=lush', {}), 'lush');
  assert.equal(treeStyle('?treeStyle=0', {}), null);
  assert.equal(treeStyle('', { __canalRecallTreeStyle: 'leafy' }), 'leafy');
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
    ['platanus hispanica', 'rounded', 'plane'], ['betula pendula', 'upright-oval', 'birch'], ['', 'rounded', 'round'], ['trachycarpus fortunei', 'fan-palm', 'palm'], ['tilia europaea', 'trained-flat', 'trained']] as const) assert.equal(modelOf(species, archetype), kind);
  assert.ok(modelScale('elm', 15, 0.74)[0] > modelScale('elm', 15, 0.38)[0]);
  assert.deepEqual(modelScale('globe', 8, null), [8, 8]);
});

test('the speck: one closed crown about the size of the far tree, in a fraction of the triangles', () => {
  const box = (p: Float32Array) => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < p.length; i++) { lo[i % 3] = Math.min(lo[i % 3], p[i]); hi[i % 3] = Math.max(hi[i % 3], p[i]); } return hi.map((v, q) => v - lo[q]); };
  for (const kind of TREE_KINDS) for (let v = 0; v < variantsOf(kind); v++) {
    const far = modelMesh(`tree-${kind}-${v}`, 'lush', 'far'), speck = modelMesh(`tree-${kind}-${v}`, 'lush', 'speck'), a = box(far.positions), b = box(speck.positions);
    assert.ok(speck.triangles <= 74 && speck.uvs?.length === speck.triangles * 6, `${kind}: ${speck.triangles} triangles`);
    assert.ok(speck.positions.every(Number.isFinite) && speck.colours.every(c => Number.isFinite(c) && c >= 0 && c < 1.6), kind);
    for (let q = 0; q < 3; q++) assert.ok(b[q] > a[q] * 0.6 && b[q] < a[q] * 1.25, `${kind}-${v} axis ${q}: ${b[q].toFixed(2)} of ${a[q].toFixed(2)}`);
  }
});

test('a trained row: each tree lies along its row, one alone has no direction', () => {
  const m = 1 / 111_320, at = (n: number, type = 'leiboom') => ({ lng: 4.9, lat: 52.37 + n * m, type }), trees = [at(0), at(4), at(8), at(60), at(2, 'Boom')], rows = trainedRows(trees);
  assert.equal(rows.size, 3);
  for (const yaw of rows.values()) assert.ok(Math.abs(Math.abs(yaw) - Math.PI / 2) < 1e-6);
});

test('a palm is fans on a stem: no leaf clumps, a bare foot, dead leaves in their own brown', () => {
  const m = modelMesh('tree-palm-0', 'lush', 'near');
  assert.ok(m.uvs!.every(v => Math.abs(v - m.uvs![0]) < 1e-6), 'no broad-leaf sprays');
  let low = 1, brown = 0;
  for (let t = 0; t < m.triangles; t++) {
    const r = Math.max(...[0, 3, 6].map(k => Math.hypot(m.positions[9 * t + k], m.positions[9 * t + k + 1])));
    if (r > 0.07) { low = Math.min(low, m.positions[9 * t + 2], m.positions[9 * t + 5], m.positions[9 * t + 8]); if (m.bark[3 * t]) brown++; }
  }
  assert.ok(low > 0.12 && low < 0.5, `lowest leaf at ${low}`);
  assert.ok(brown > 50, `${brown} brown`);
});
