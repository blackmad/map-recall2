import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { NearPages, nearKeyOf } from './nearPages.ts';

/** `n` separate triangles whose first corner is at x = mark, so that a place can be recognised. */
function model(n: number, mark = 0): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 9);
  for (let t = 0; t < n; t++) p.set([mark, t, 0, mark + 1, t, 0, mark, t + 1, 0], t * 9);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 9).fill(1), 3));
  g.setAttribute('foot', new THREE.BufferAttribute(new Float32Array(n * 3), 1));
  g.setIndex(new THREE.BufferAttribute(Uint16Array.from({ length: n * 3 }, (_, i) => i), 1));
  return g;
}
const at = (x: number) => new THREE.Matrix4().makeTranslation(x, 0.33, 0).multiply(new THREE.Matrix4().makeScale(4e-8, -4e-8, 4e-8));
function pages(extra: object = {}) {
  const parent = new THREE.Group(), made: string[] = [];
  const near = new NearPages(THREE, { parent, origin: [0.51, 0.33, 0], material: () => new THREE.MeshLambertMaterial(), configure: (_m, k) => made.push(k), pageVertices: 30, pageIndices: 30, pageModels: 4, maxPages: 3, ...extra });
  return { near, parent, made };
}
const arraysOf = (near: NearPages) => near.meshes().map(m => m.geometry.attributes.position.array);

test('a long ride of models coming and going never grows, shrinks or replaces a page', () => {
  const { near } = pages({ maxPages: 6 });
  let seed = 9; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  const on = new Map<string, THREE.BufferGeometry>(), seen = new Set<unknown>();
  for (let i = 0; i < 3000; i++) {
    if (on.size && rnd() < 0.5) { const id = [...on.keys()][Math.floor(rnd() * on.size)]; near.remove(id); on.delete(id); }
    else { const id = `m${i}`, g = model(1 + Math.floor(rnd() * 5), i); if (near.add(id, 'k', g, at(0.51))) on.set(id, g); }
    for (const a of arraysOf(near)) { assert.equal(a.length, 90); seen.add(a); }
    // Each model still reads its own corners: nobody was laid over somebody else.
    for (const [id, g] of on) assert.equal(g.attributes.position.getX(0), Number(id.slice(1)), `${id} at step ${i}`);
  }
  const s = near.stats();
  assert.equal(seen.size, s.allocated);
  assert.ok(s.pages <= 6 && s.emptyPages <= 1);
  assert.equal(s.models, on.size);
});

test('a place left behind is taken by the next model that fits, and only its bytes are sent', () => {
  const { near } = pages();
  near.add('a', 'k', model(3, 1), at(0.51)); near.add('b', 'k', model(3, 2), at(0.51)); near.add('c', 'k', model(3, 3), at(0.51));
  const p = near.meshes()[0].geometry.attributes.position;
  p.clearUpdateRanges();
  near.remove('b');
  assert.equal(p.updateRanges.length, 0);
  assert.ok(near.add('d', 'k', model(2, 4), at(0.51)));
  assert.deepEqual(p.updateRanges, [{ start: 27, count: 27 }]);
  assert.equal(near.stats().pages, 1);
});

test('what is too large, or finds no page left, draws itself', () => {
  const { near } = pages();
  assert.equal(near.fits(model(11)), false);
  assert.equal(near.add('big', 'k', model(11), at(0.51)), false);
  for (const k of ['x', 'y', 'z']) assert.ok(near.add(k, k, model(8), at(0.51)));
  const g = model(8), own = g.attributes.position.array;
  assert.equal(near.add('late', 'x', g, at(0.51)), false);
  assert.equal(g.attributes.position.array, own);
  assert.equal(near.stats().refused, 1);
});

test('the model reads from the page: held once, and the brick foot reaches the page', () => {
  const { near } = pages();
  near.add('a', 'k', model(2, 1), at(0.51));
  const g = model(2, 2);
  near.add('b', 'k', g, at(0.51));
  const page = near.meshes()[0].geometry.attributes;
  assert.equal(g.attributes.position.array.buffer, page.position.array.buffer);
  page.foot.clearUpdateRanges();
  g.attributes.foot.setX(1, 0.25); near.touchGeometry(g, 'foot');
  assert.equal(page.foot.getX(7), 0.25);
  // A fresh array is copied in as well.
  (g.attributes.foot as { array: unknown }).array = new Float32Array(6).fill(0.5); near.touch('b', 'foot');
  assert.equal(page.foot.getX(11), 0.5);
  assert.equal(page.foot.getX(5), 0);
  assert.deepEqual(page.foot.updateRanges, [{ start: 6, count: 6 }, { start: 6, count: 6 }]);
});

test('hidden keeps its place, forget gives it back; the last empty page is kept, a second one freed', () => {
  const { near, parent } = pages();
  const a = model(6, 1), b = model(6, 2);
  near.add('a', 'k', a, at(0.51)); near.add('b', 'k', b, at(0.51));
  assert.equal(near.stats().pages, 2);
  near.setVisible('a', false);
  assert.equal(near.stats().visible, 1);
  assert.ok(near.add('a', 'k', a, at(0.52)));
  assert.equal(near.stats().visible, 2);
  near.forget(a); near.forget(b);
  assert.equal(parent.children.length, 1);
  // Started over: a model of the whole page fits again.
  assert.ok(near.add('full', 'k', model(10, 3), at(0.51)));
  assert.equal(near.stats().allocated, 2);
});

test('the page mirrors Mercator back and keeps positions exact', () => {
  const { near } = pages();
  near.add('a', 'k', model(1), at(0.5101));
  const mesh = near.meshes()[0], m = new THREE.Matrix4();
  mesh.getMatrixAt(0, m);
  const world = new THREE.Matrix4().multiplyMatrices(mesh.matrix, m), want = at(0.5101);
  world.elements.forEach((v, i) => assert.ok(Math.abs(v - want.elements[i]) < 1e-11, `${i}: ${v} ${want.elements[i]}`));
  assert.ok(m.determinant() > 0);
});

test('nearKeyOf: plain city-look meshes only', () => {
  const material = new THREE.MeshLambertMaterial(); material.userData.cityLook = true;
  const root = new THREE.Group(), mesh = new THREE.Mesh(model(1), material); root.add(mesh);
  const key = nearKeyOf(mesh, root, true);
  assert.ok(key);
  mesh.castShadow = true;
  assert.notEqual(nearKeyOf(mesh, root, true)!.key, key!.key);
  assert.equal(nearKeyOf(mesh, root, false)!.key, key!.key);
  const no = (change: () => void, back: () => void) => { change(); assert.equal(nearKeyOf(mesh, root, true), null, String(change)); back(); assert.ok(nearKeyOf(mesh, root, true)); };
  no(() => { material.transparent = true; }, () => { material.transparent = false; });
  no(() => { material.map = new THREE.Texture(); }, () => { material.map = null; });
  no(() => { mesh.visible = false; }, () => { mesh.visible = true; });
  no(() => { root.userData.animated = true; }, () => { root.userData.animated = false; });
  no(() => { mesh.geometry.userData.pandRanges = [1]; }, () => { delete mesh.geometry.userData.pandRanges; });
  no(() => { (mesh.geometry.attributes.normal as { array: unknown }).array = new Float32Array(0); }, () => { mesh.geometry = model(1); });
  mesh.visible = false; mesh.userData.onNearPage = true;
  assert.ok(nearKeyOf(mesh, root, true));
});
