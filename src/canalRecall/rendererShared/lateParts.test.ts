import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';

import { LateParts } from './lateParts';

const tick = () => new Promise(r => setTimeout(r, 2));
const setup = () => {
  const root = new THREE.Group(), done: (() => void)[] = [], built: unknown[] = [];
  let shown = 0;
  const late = new LateParts(mesh => { built.push(mesh); return new Promise<void>(r => done.push(r)); }, () => { shown++; });
  return { root, done, built, late, shown: () => shown, look: () => late.hold(root as unknown as Parameters<LateParts['hold']>[0]) };
};
const drawn = (o: THREE.Object3D) => o.layers.mask !== 0;

test('a new mesh waits for its shader; one like it that comes meanwhile waits along, a later one is drawn at once', async () => {
  const { root, done, built, late, shown, look } = setup(), g = new THREE.BoxGeometry(), m = new THREE.MeshStandardMaterial();
  const a = new THREE.Mesh(g, m), b = new THREE.Mesh(g, m), c = new THREE.Mesh(g, m);
  root.add(a); look();
  assert.ok(!drawn(a)); assert.equal(built.length, 0, 'never inside the frame');
  await tick();
  root.add(b); look(); look();
  assert.deepEqual([drawn(a), drawn(b), built.length, late.held], [false, false, 1, 2]);
  done[0](); await tick();
  assert.deepEqual([drawn(a), drawn(b), shown(), late.held], [true, true, 1, 0]);
  root.add(c); look();
  assert.ok(drawn(c)); assert.equal(built.length, 1);
});

test('another kind of the same material is another shader; a hidden one is not looked at; a drawn mesh is never taken out', async () => {
  const { root, done, built, look } = setup(), g = new THREE.BoxGeometry(), m = new THREE.MeshStandardMaterial();
  const plain = new THREE.Mesh(g, m), many = new THREE.InstancedMesh(g, m, 2), hidden = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  hidden.visible = false;
  root.add(plain, many, hidden); look(); await tick();
  assert.deepEqual([built.length, drawn(hidden)], [2, true]);
  done.forEach(d => d()); await tick();
  plain.material = new THREE.MeshStandardMaterial(); look();
  assert.ok(drawn(plain) && drawn(many));
});

test('a shader that cannot be built, or a lost context, does not leave a mesh out', async () => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()); mesh.layers.mask = 5;
  const failing = new LateParts(async () => { throw new Error('no'); }, () => {});
  failing.hold(mesh as unknown as Parameters<LateParts['hold']>[0]); await tick();
  assert.equal(mesh.layers.mask, 5);
  const { root, late, look } = setup(); root.add(mesh); look();
  assert.ok(!drawn(mesh));
  late.reset();
  assert.equal(mesh.layers.mask, 5);
});
