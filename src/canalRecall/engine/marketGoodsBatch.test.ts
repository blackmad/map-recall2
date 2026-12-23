import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { MARKET_MODELS, NEAR_LOOKS } from '../markets/marketModels.ts';
import { isSlot } from '../markets/stallKit.ts';
import { GoodsBatch, packGeometry, type GoodsItem } from './marketGoodsBatch.ts';

const items: GoodsItem[] = [{ part: 'goods-fish', look: 1, colour: null }, { part: 'goods-produce', look: 2, colour: null }, { part: 'chalk-board', look: 0, colour: null }, { part: 'goods-general', look: 0, colour: '#2f4a6e' }];
const matrices = items.map((_, i) => new THREE.Matrix4().makeTranslation(i * 4.3, 0, 0));
const visible = (b: GoodsBatch) => items.map((_, i) => b.mesh.getVisibleAt(i));
const trianglesOf = (b: GoodsBatch, i: number) => b.mesh.getGeometryRangeAt(b.mesh.getGeometryIdAt(i)).vertexCount / 3;

test('goods batch: plain far off, the look close up once it is built, one model a step', () => {
  const b = new GoodsBatch(THREE, new THREE.MeshStandardMaterial());
  b.fill(items, matrices);
  // A chalk board has no plain model.
  assert.deepEqual(visible(b), [true, true, false, true]);
  assert.equal(trianglesOf(b, 0), MARKET_MODELS['goods-fish']().triangles);
  b.choose([true, true, true, false]);
  assert.equal(trianglesOf(b, 0), MARKET_MODELS['goods-fish']().triangles);
  assert.equal(b.step(), true); assert.equal(b.step(), true); assert.equal(b.step(), false); assert.equal(b.step(), false);
  assert.equal(trianglesOf(b, 0), NEAR_LOOKS['goods-fish']![1]().triangles);
  assert.equal(trianglesOf(b, 1), NEAR_LOOKS['goods-produce']![2]().triangles);
  assert.deepEqual(visible(b), [true, true, true, true]);
  b.choose([false, true, false, false]);
  assert.equal(trianglesOf(b, 0), MARKET_MODELS['goods-fish']().triangles);
  assert.deepEqual(visible(b), [true, true, false, true]);
});

test('goods batch: every model fits as it grows, and another market takes over the instances', () => {
  const all: GoodsItem[] = Object.entries(NEAR_LOOKS).flatMap(([part, looks]) => looks!.map((_, look) => ({ part: part as GoodsItem['part'], look, colour: null })));
  const b = new GoodsBatch(THREE, new THREE.MeshStandardMaterial());
  b.fill(items, matrices);
  b.fill([...all, ...all], [...all, ...all].map(() => new THREE.Matrix4()));
  b.choose([...all, ...all].map(() => true));
  while (b.step()) { /* one a frame in the game */ }
  assert.equal(b.shown(), 2 * all.reduce((a, v) => a + NEAR_LOOKS[v.part]![v.look!]().triangles, 0));
  assert.equal(b.mesh.instanceCount, 2 * all.length);
});

test('packed goods keep the instance-colour faces and face outward', () => {
  const m = MARKET_MODELS['goods-general'](), g = packGeometry(THREE, m), c = g.getAttribute('color'), n = g.getAttribute('normal');
  for (let i = 0; i < c.count; i++) {
    assert.equal(isSlot(c.getX(i), c.getY(i), c.getZ(i)), isSlot(m.colours[i * 3], m.colours[i * 3 + 1], m.colours[i * 3 + 2]));
    assert.ok(Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) < 0.02);
  }
});
