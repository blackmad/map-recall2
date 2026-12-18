// Glass glare (owner note 543b2193, 2026-12-18 "why baked glare bars"): the flag, the old pair kept exactly when off, none when on.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {glareStreaks, HARD_GLARE_HEX, isHardGlareMaterial, SOFT_GLARE_DEFAULT, softGlareEnabled} from './glassGlare.ts';

test('flag: on by default, ?softGlare=0 or SOFT_GLARE=0 off', () => {
  assert.equal(SOFT_GLARE_DEFAULT, true);
  assert.equal(softGlareEnabled('', undefined), true);
  assert.equal(softGlareEnabled('?engine=own&softGlare=0', undefined), false);
  assert.equal(softGlareEnabled(null, '0'), false);
  assert.equal(softGlareEnabled('?softGlare=1', '0'), true);
});

test('off: the old two full-height streaks, numbers as before', () => {
  const [a, b] = glareStreaks(0, 3, 0, 3, 0.5, false);
  // w 3, h 3: lean min(0.96, 1.05), w1 0.225, w2 0.09, gap 0.15, room 3 - 0.96 - 0.225 - 0.15 - 0.09 = 1.575; s = 1.575 * 0.5.
  const s = 1.575 * 0.5;
  assert.equal(a.hex, HARD_GLARE_HEX[0]); assert.equal(b.hex, HARD_GLARE_HEX[1]);
  assert.deepEqual(a.quad.map(p => p.map(v => +v.toFixed(6))), [[s, 0], [s + 0.225, 0], [s + 0.225 + 0.96, 3], [s + 0.96, 3]].map(p => p.map(v => +v.toFixed(6))));
  assert.ok(Math.abs(b.quad[0][0] - (s + 0.225 + 0.15)) < 1e-9);
  assert.deepEqual(glareStreaks(0, 0.2, 0, 3, 0.5, false), [], 'a narrow light has none');
});

test('on: no streaks at all', () => {
  assert.deepEqual(glareStreaks(0, 3, 0, 3, 0.5, true), []);
  assert.equal(isHardGlareMaterial('c4ced4_paint_room'), true);
  assert.equal(isHardGlareMaterial('DFE5E8_paint_room'), true);
  assert.equal(isHardGlareMaterial('c4ced4_paint'), false);
  assert.equal(isHardGlareMaterial('a9b7bf_paint_room'), false);
});

test('load pass: a baked streak is hidden, not edited; nothing is added', async () => {
  const THREE = await import('three');
  const {softenBakedGlare} = await import('./glassGlareThree.ts');
  const root = new THREE.Group(), node = new THREE.Group();
  node.scale.setScalar(80); root.add(node);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0.2, 0, 0, 1.2, 3, 0, 0, 0, 0, 1.2, 3, 0, 1, 3, 0].map(v => v / 80)), 3));
  geo.setIndex([0, 1, 2, 3, 4, 5]);
  const mat = new THREE.MeshStandardMaterial(); mat.name = 'c4ced4_paint_room'; mat.userData = {canalhouseSurface: 'shopRoom'};
  const baked = new THREE.Mesh(geo, mat); node.add(baked);
  const other = new THREE.MeshStandardMaterial(); other.name = 'c4ced4_paint_room'; other.userData = {canalhouseSurface: 'wall'};
  const wall = new THREE.Mesh(geo.clone(), other); node.add(wall);
  const before = Array.from(geo.attributes.position.array);
  (globalThis as {__canalRecallSoftGlare?: boolean}).__canalRecallSoftGlare = true;
  try {
    assert.equal(softenBakedGlare(THREE, root), 2);
  } finally { delete (globalThis as {__canalRecallSoftGlare?: boolean}).__canalRecallSoftGlare; }
  assert.equal(baked.visible, false);
  assert.equal(wall.visible, true);
  assert.deepEqual(Array.from(geo.attributes.position.array), before);
  assert.equal(root.children.length, 1);
});
