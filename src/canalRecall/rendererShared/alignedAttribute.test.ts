import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { alignVertices, alignedAttribute, alignedStride, drawsThroughMetal } from './alignedAttribute.js';

test('every vertex step is a multiple of 4 bytes, and no wider than it must be', () => {
  for (const [array, size, stride] of [[Uint8Array, 1, 4], [Uint8Array, 2, 4], [Int8Array, 3, 4], [Uint8Array, 4, 4], [Uint16Array, 1, 2], [Int16Array, 3, 4], [Int16Array, 2, 2], [Float32Array, 3, 3], [Float32Array, 1, 1]] as const) {
    assert.equal(alignedStride(size, array.BYTES_PER_ELEMENT), stride, `${array.name} x ${size}`);
    assert.equal(stride * array.BYTES_PER_ELEMENT % 4, 0);
  }
});

test('a padded attribute reads as the packed one did, and keeps its itemSize', () => {
  const normals = Int8Array.from([127, 0, -127, 0, 64, 127]), a = alignedAttribute(THREE, normals, 3, true, false, true), b = new THREE.BufferAttribute(normals, 3, true);
  assert.deepEqual([...a.data.array], [127, 0, -127, 0, 0, 64, 127, 0]);
  assert.equal(a.itemSize, 3); // a `color` of 4 would switch three's vertex alpha on
  assert.equal(a.count, 2);
  for (let i = 0; i < 2; i++) assert.deepEqual([a.getX(i), a.getY(i), a.getZ(i)], [b.getX(i), b.getY(i), b.getZ(i)]);
});

test('an aligned array is used as it is; a released one is dropped after the upload, its count kept', () => {
  const tints = new Uint8Array(8);
  assert.equal(alignVertices(tints, 4).array, tints);
  assert.equal(alignedAttribute(THREE, tints, 4, true, false, true).isInterleavedBufferAttribute, undefined);
  const layer = alignedAttribute(THREE, Uint8Array.from([5, 6, 7]), 1, false, true, true);
  layer.data.onUploadCallback();
  assert.equal(layer.data.array, null);
  assert.equal(layer.count, 3);
});

test('only where the browser draws through Metal: elsewhere the packed array is used as it is', () => {
  assert.ok(drawsThroughMetal('Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15'));
  assert.ok(drawsThroughMetal('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/141.0.0.0'));
  assert.ok(!drawsThroughMetal('Mozilla/5.0 (Windows NT 10.0; Win64; x64)') && !drawsThroughMetal('Mozilla/5.0 (Linux; Android 16)'));
  const layer = Uint8Array.from([5, 6, 7]);
  assert.equal(alignedAttribute(THREE, layer, 1, false, false, false).array, layer);
});
