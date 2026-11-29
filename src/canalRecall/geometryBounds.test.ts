import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { computeBoundingSphereFast, fastBoundsFlag } from './geometryBounds.js';

let seed = 11;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };

test('computeBoundingSphereFast gives three.js computeBoundingSphere exactly (Float32 and Int16 decimetre cells)', () => {
  for (const make of [(n: number) => new Float32Array(n * 3).map(() => (rnd() - 0.4) * 900), (n: number) => new Int16Array(n * 3).map(() => Math.round((rnd() - 0.5) * 30000))]) {
    for (const n of [1, 4, 777, 30000]) {
      const positions = make(n);
      const a = new THREE.BufferGeometry(), b = new THREE.BufferGeometry();
      a.setAttribute('position', new THREE.BufferAttribute(positions, 3, false));
      b.setAttribute('position', new THREE.BufferAttribute(positions, 3, false));
      a.computeBoundingSphere();
      computeBoundingSphereFast(THREE, b as any);
      assert.deepEqual(b.boundingSphere!.center.toArray(), a.boundingSphere!.center.toArray());
      assert.equal(b.boundingSphere!.radius, a.boundingSphere!.radius);
    }
  }
});

test('computeBoundingSphereFast hands normalized, interleaved and morphed positions (and fast=false) to three', () => {
  let calls = 0;
  const spy = (g: THREE.BufferGeometry) => { const orig = g.computeBoundingSphere.bind(g); g.computeBoundingSphere = () => { calls++; orig(); }; return g; };
  const normalized = spy(new THREE.BufferGeometry());
  normalized.setAttribute('position', new THREE.BufferAttribute(new Int16Array([1, 2, 3, 400, 500, 600]), 3, true));
  computeBoundingSphereFast(THREE, normalized as any);
  const interleaved = spy(new THREE.BufferGeometry());
  interleaved.setAttribute('position', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Float32Array([0, 0, 0, 9, 1, 1, 1, 9]), 4), 3, 0));
  computeBoundingSphereFast(THREE, interleaved as any);
  const plain = spy(new THREE.BufferGeometry());
  plain.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 1, 1]), 3));
  computeBoundingSphereFast(THREE, plain as any, false);
  assert.equal(calls, 3);
  const morphed = spy(new THREE.BufferGeometry());
  morphed.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 1, 1]), 3));
  morphed.morphAttributes.position = [new THREE.BufferAttribute(new Float32Array([5, 5, 5, 6, 6, 6]), 3)];
  computeBoundingSphereFast(THREE, morphed as any);
  assert.equal(calls, 4);
});

test('?fastBounds=0 turns the fast path off; on by default', () => {
  const g = globalThis as any, saved = g.location;
  try {
    g.location = { search: '' }; assert.equal(fastBoundsFlag(), true);
    g.location = { search: '?a=1&fastBounds=0' }; assert.equal(fastBoundsFlag(), false);
    g.location = { search: '?fastBounds=1' }; assert.equal(fastBoundsFlag(), true);
  } finally { g.location = saved; }
});
