import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FOOT_PER_M, FOOT_ZERO_M } from '../look/brickFoot.ts';
import { createCityLook } from '../look/cityLook.ts';
import { drapeFoot, prepareFoot, remapFoot } from './footDrape.ts';
import { mergeSiblingsByMaterial } from './landmarkBatch.ts';

const heights = (g: THREE.BufferGeometry) => Array.from(g.getAttribute('foot').array, v => (v ? v / FOOT_PER_M - FOOT_ZERO_M : NaN));
/** A dressed model: boxes of a slot, `h` high from `y0` up, 10 m along x. */
function model(boxes: [slot: string, y0: number, h: number][]) {
  const root = new THREE.Group();
  for (const [slot, y0, h] of boxes) {
    const g = new THREE.BoxGeometry(10, h, 1).translate(0, y0 + h / 2, 0), m = new THREE.MeshLambertMaterial({ color: '#9a5240' });
    g.clearGroups(); m.userData = { materialSlot: slot, tint: '#9a5240' }; root.add(new THREE.Mesh(g, m));
  }
  createCityLook(THREE, { size: 8 }).dress(root, { lit: true });
  root.userData.recipeLook = true;
  return root;
}
const only = (root: THREE.Group) => (root.children[0] as THREE.Mesh).geometry;

test('merged siblings: brick vertices carry their height over the lowest point, the roof none', () => {
  const root = model([['brick', -2, 12], ['slate', 10, 1]]);
  mergeSiblingsByMaterial(root, THREE);
  assert.equal(root.children.length, 1);
  assert.equal(prepareFoot(THREE, root)?.foot, true);
  const g = only(root), y = g.getAttribute('position'), h = heights(g);
  for (let i = 0; i < 24; i++) assert.ok(Math.abs(h[i] - (y.getY(i) + 2)) < 0.003);
  assert.ok(h.slice(24).every(Number.isNaN), 'the roof has no foot');
});

test('a model on a stone base, or one outside the city look, gets no attribute', () => {
  const based = model([['stone', 0, 0.7], ['brick', 0.7, 9]]);
  assert.equal(prepareFoot(THREE, based)?.foot, false);
  assert.equal(only(based).getAttribute('foot'), undefined);
  const plain = model([['brick', 0, 9]]); plain.userData.recipeLook = false;
  assert.equal(prepareFoot(THREE, plain), null);
});

test('the foot follows a street that climbs along the wall, and waits where the relief is missing', () => {
  const root = model([['brick', 0, 9]]);
  prepareFoot(THREE, root);
  const g = only(root), units = 1e-7, p = g.getAttribute('position');
  // y up in the model, z up in the world.
  const world = new THREE.Matrix4().set(units, 0, 0, 0.5, 0, 0, units, 0.3, 0, units, 0, 0, 0, 0, 0, 1);
  const metres = (x: number) => (x - 0.5) / units;
  assert.equal(drapeFoot(THREE, g, world, units, x => (metres(x) > 0 ? undefined : 0.1)), false, 'half the relief is missing');
  assert.equal(drapeFoot(THREE, g, world, units, x => 0.05 * (metres(x) + 5)), true);
  const h = heights(g);
  // The walls; the box's own top (8-11) never reaches the foot.
  for (let i = 0; i < p.count; i++) if (i < 8 || i > 11) assert.ok(Math.abs(h[i] - (p.getY(i) - 0.05 * (p.getX(i) + 5))) < 0.004, `vertex ${i}`);
  // Nothing changed: no new upload. The relief sharpens under a model that stays where it is: measured again.
  const version = (g.getAttribute('foot') as THREE.BufferAttribute).version;
  let asked = 0;
  drapeFoot(THREE, g, world, units, x => { asked++; return 0.05 * (metres(x) + 5); });
  assert.equal((g.getAttribute('foot') as THREE.BufferAttribute).version, version);
  assert.ok(asked <= 24, `${asked} lookups`);
  drapeFoot(THREE, g, world, units, () => 0.2);
  assert.ok(Math.abs(heights(g)[0] - (p.getY(0) - 0.2)) < 0.004);
});

test('a street chunk whose pands got their own vertices keeps measuring the right ones', () => {
  const g = new THREE.BufferGeometry(); g.userData.foot = { low: Uint32Array.of(1, 3) };
  remapFoot(g, [0, 1, 2, 3, 1]);
  assert.deepEqual([...g.userData.foot.low], [1, 3, 4]);
});

test('prepareFootSteps matches prepareFoot across identity and transformed meshes', async () => {
  const { prepareFootSteps } = await import('./footDrape.ts');
  const build = () => {
    const root = model([['brick', -1, 10], ['slate', 9, 1]]);
    const wing = model([['brick', -1, 6]]).children[0] as THREE.Mesh;
    wing.position.set(6, 0.5, 2);
    wing.rotation.y = Math.PI / 4;
    root.add(wing);
    return root;
  };
  const whole = build(), sliced = build();
  assert.equal(prepareFoot(THREE, whole)?.foot, true);
  const queue: Array<() => any> = [...prepareFootSteps(THREE, sliced)];
  assert.ok(queue.length >= 3, `expected sliced steps, got ${queue.length}`);
  while (queue.length) {
    const more = queue.shift()!();
    if (Array.isArray(more)) queue.unshift(...more);
  }
  assert.equal(sliced.userData.brickFoot, true);
  for (let i = 0; i < whole.children.length; i++) {
    const ga = (whole.children[i] as THREE.Mesh).geometry, gb = (sliced.children[i] as THREE.Mesh).geometry;
    assert.deepEqual(ga.getAttribute('foot')?.array, gb.getAttribute('foot')?.array, `child ${i} foot`);
    assert.deepEqual(ga.userData.foot?.low, gb.userData.foot?.low, `child ${i} low`);
  }
});
