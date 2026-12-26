import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { bytesFreedByUpload, UPLOAD_AHEAD_BYTES, UPLOAD_AHEAD_SCAN_MS, UploadAhead, uploadAheadOn } from './uploadAhead.ts';

const free = function (this: any) { this.array = null; };
function mesh(vertices: number, frees = true): THREE.Mesh {
  const g = new THREE.BufferGeometry(), position = new THREE.BufferAttribute(new Float32Array(vertices * 3), 3), index = new THREE.BufferAttribute(new Uint16Array(6), 1);
  if (frees) { position.onUpload(free); index.onUpload(free); }
  g.setAttribute('position', position); g.setIndex(index); g.setDrawRange(3, 3);
  return new THREE.Mesh(g);
}
/** Uploads what it is given as three does (`onUpload` once, on a buffer's first upload) and notes the range it would draw. */
function fakeRenderer() {
  const known = new WeakSet<object>(), drawn: number[] = [];
  return { drawn, render(scene: any) {
    const g = scene.children[0].geometry; drawn.push(g.drawRange.count);
    for (const a of [...Object.values(g.attributes), g.index] as any[]) { if (!known.has(a)) { known.add(a); if (a.array) a.onUploadCallback(); } }
  } };
}

test('a mesh nobody has seen goes to the card with nothing drawn, and the page lets go of it', () => {
  const ahead = new UploadAhead(THREE), renderer = fakeRenderer(), root = new THREE.Group(), hidden = mesh(100), kept = mesh(100, false);
  hidden.visible = false; root.add(hidden, kept);
  assert.equal(ahead.step(renderer, root, 0), false);
  assert.deepEqual(renderer.drawn, [0], 'only the one that frees something, with an empty range');
  assert.equal(bytesFreedByUpload(hidden.geometry), 0);
  assert.deepEqual({ ...hidden.geometry.drawRange }, { start: 3, count: 3 }, 'its own range is back');
  assert.ok(kept.geometry.attributes.position.array, 'a mesh that keeps its arrays is left alone');
});

test('large meshes go a few a frame, and a second look waits', () => {
  const ahead = new UploadAhead(THREE), renderer = fakeRenderer(), root = new THREE.Group(), big = UPLOAD_AHEAD_BYTES / 12;
  for (let i = 0; i < 3; i++) root.add(mesh(big));
  assert.equal(ahead.step(renderer, root, 0), true);
  assert.equal(renderer.drawn.length, 1);
  assert.equal(ahead.step(renderer, root, 16), true);
  assert.equal(ahead.step(renderer, root, 32), false);
  root.add(mesh(10));
  ahead.step(renderer, root, 48);
  assert.equal(renderer.drawn.length, 3);
  ahead.step(renderer, root, UPLOAD_AHEAD_SCAN_MS);
  assert.equal(renderer.drawn.length, 4);
});

test('an array marked for release only after its upload is freed too', () => {
  const ahead = new UploadAhead(THREE), renderer = fakeRenderer(), root = new THREE.Group(), m = mesh(50, false);
  root.add(m); renderer.render({ children: [m] });
  (m.geometry.attributes.position as THREE.BufferAttribute).onUpload(free); // marked later
  ahead.step(renderer, root, 0);
  assert.equal(m.geometry.attributes.position.array, null);
});

test('on for touch, and the address decides either way', () => {
  assert.equal(uploadAheadOn('', true), true); assert.equal(uploadAheadOn('', false), false);
  assert.equal(uploadAheadOn('?uploadAhead=0', true), false); assert.equal(uploadAheadOn('?a=1&uploadAhead=1', false), true);
});
