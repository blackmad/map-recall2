// Street chunks on the street's own level (`?chunkFronts=0` off): Jan Evertsenstraat's shops stood up to a metre over their
// model where the yards behind lie lower.
//   node --import tsx --test src/canalRecall/ownGround/chunkFronts.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { drapeFeet, footVertices, liftPands, vertexHeights } from './chunkBases.js';

// pand 0: two foot vertices on walls, one floor vertex at the same level, one wall top; pand 1: one foot; -1: nobody's
const owner = Int32Array.from([0, 0, 0, 0, 1, -1]), up = [0, 0.01, 0, 9, 2, -5], flat = [0, 0, 1, 0, 0, 0];

test('a pand\'s feet are its wall vertices at its own ground, not its floors', () => {
  assert.deepEqual(footVertices(owner, i => up[i], i => flat[i]), [0, 1, 4]);
});

test('lifted to the street, a foot over lower ground runs down to it and one over higher ground stays', () => {
  const base = Float32Array.from(up.flatMap(y => [0, y, 0])), lift = (p: number) => (p === 0 ? 1 : 0);
  const lifted = liftPands(base, owner, [0, 1, 0], lift), relief = [0.2, 1.4, 0];
  const n = drapeFeet(lifted, [0, 1, 4], owner, [0, 1, 0], lift, k => relief[k]);
  assert.ok(lifted[1] < 0.5 && lifted[1] >= 0.1, `yard foot at ${lifted[1]}`);
  assert.ok(Math.abs(lifted[4] - 1.01) < 1e-6, 'street foot kept');
  assert.equal(lifted[7], 1, 'the floor keeps the street level');
  assert.equal(lifted[10], 10);
  assert.ok(n >= 1);
});

test('vertex heights are bit for bit what three gives for a placed model', () => {
  const units = 4.07e-8;
  const m = new THREE.Matrix4().makeTranslation(0.5136, 0.3289, 1.3e-9).scale(new THREE.Vector3(units, -units, units))
    .multiply(new THREE.Matrix4().makeRotationZ(0.7)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
  const p = Float32Array.from({ length: 300 }, (_, i) => Math.sin(i * 12.9898) * 40), v = new THREE.Vector3();
  const got = vertexHeights(p, m.elements, units);
  for (let i = 0; i < 100; i++) assert.equal(got[i], v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]).applyMatrix4(m).z / units);
});
