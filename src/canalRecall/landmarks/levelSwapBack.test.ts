import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { LevelDissolves } from '../engine/levelDissolve.ts';

// The page module takes three.js and the catalogue from the window.
(globalThis as any).window ??= globalThis;
(globalThis as any).CanalRecallThree ??= { THREE };
(globalThis as any).CanalRecallSignatureLandmarks ??= await import('./browser.ts');
// @ts-expect-error the legacy page module has no types
const { SignatureLandmarks } = await import('../../../public/canal-drive/js/signature-landmarks-source.js');

const level = () => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial()), freed = { value: false };
  mesh.geometry.addEventListener('dispose', () => { freed.value = true; });
  return { root: new THREE.Group().add(mesh), freed };
};
/** The layer as a touch device has it: a level just left is freed, not kept. Every swap dissolves. */
const touchLayer = () => Object.assign(Object.create(SignatureLandmarks.prototype), {
  _entries: [] as unknown[], _levelFades: new LevelDissolves(), _keepSpares: false, _dissolveOn: true, sharedFrame: { constructor: { setShadows() {} } }, map: { triggerRepaint() {} },
  _dissolveWarm: () => true, _applySuppression() {}, _drapeFoot() {}, _syncBatch() {}, _attachShadowStandIn() {},
});

test('a model that goes back to the level still dissolving out keeps its shape (the blue Oranjekerk on phones, 27 Dec 2026)', () => {
  const l = touchLayer(), full = level(), far = level();
  const entry = { spec: { id: 'oranjekerk-pijp' }, group: new THREE.Group().add(full.root), holder: { visible: true }, imported: full.root, spare: null, spareLevel: null, level: 'full' };
  l._entries.push(entry);
  l._swapLevel(entry, far.root, 'lod1');
  assert.equal(entry.spare, full.root, 'the full level is still dissolving out');
  l._swapLevel(entry, full.root, 'lod1');
  assert.equal(full.freed.value, false, 'the level that comes back is not freed');
  assert.equal(entry.imported, full.root);
  assert.ok(entry.group.children.includes(full.root));
  l._levelFades.flush();
  assert.equal(far.freed.value, true, 'the level it left is freed at the end, as before');
  assert.equal(entry.spare, null);
  assert.deepEqual(entry.group.children, [full.root]);
});
