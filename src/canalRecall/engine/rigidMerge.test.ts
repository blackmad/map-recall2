import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { mergeRigidParts } from './rigidMerge';

test('mergeRigidParts: one mesh per (part, material), world positions kept, hidden meshes untouched, parts still move', () => {
  const red = new THREE.MeshStandardMaterial({ name: 'red' }), blue = new THREE.MeshStandardMaterial({ name: 'blue' });
  const root = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 1), red); frame.position.set(1, 0, 0);
  const rack = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), red); rack.position.set(-1, 1, 0); rack.rotation.z = 0.3;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), blue); seat.position.set(0, 2, 0);
  const wheel = new THREE.Group(); wheel.name = 'Wheel'; wheel.position.set(3, 0, 0);
  const tyre = new THREE.Mesh(new THREE.TorusGeometry(1, 0.2, 6, 12), blue); tyre.position.set(0, 0.1, 0);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.05, 4, 12), red);
  const hidden = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), red); hidden.visible = false;
  wheel.add(tyre, rim); root.add(frame, rack, seat, wheel, hidden);
  root.updateMatrixWorld(true);
  const worldBox = (objs: THREE.Object3D[]) => { const b = new THREE.Box3(); objs.forEach(o => b.expandByObject(o)); return b; };
  const before = worldBox([frame, rack, seat]), beforeWheel = worldBox([tyre, rim]);
  const parts = mergeRigidParts(THREE, root, ['Wheel']);
  assert.equal(parts.length, 2);
  const body = parts.find(p => p.node === root)!, w = parts.find(p => p.node === wheel)!;
  assert.deepEqual(body.meshes.map((m: any) => m.material.name).sort(), ['blue', 'red']);
  assert.deepEqual(w.meshes.map((m: any) => m.material.name).sort(), ['blue', 'red']);
  const close = (a: THREE.Box3, b: THREE.Box3) => a.min.distanceTo(b.min) < 1e-5 && a.max.distanceTo(b.max) < 1e-5;
  assert.ok(close(worldBox(body.meshes), before), 'body world bounds kept');
  assert.ok(close(worldBox(w.meshes), beforeWheel), 'wheel world bounds kept');
  assert.equal(hidden.parent, root, 'a hidden mesh stays as it was');
  assert.equal(frame.parent, null);
  const tris = (g: THREE.BufferGeometry) => g.attributes.position.count / 3;
  assert.equal(tris(w.silhouette), w.meshes.reduce((s: number, m: any) => s + tris(m.geometry), 0), 'the silhouette holds every material');
  // The wheel's meshes ride on the wheel node: turning it turns them.
  wheel.rotation.z = Math.PI / 2; root.updateMatrixWorld(true);
  assert.ok(!close(worldBox(w.meshes), beforeWheel));
});
