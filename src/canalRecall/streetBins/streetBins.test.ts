import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toLocal } from '../terraces/extract.js';
import { BIN_IDS, binMesh, binOf } from './binModels.js';
import { crossSights, type Strip } from './crossSights.js';
import { decodeBins, encodeBins } from './extract.js';

const AT = Array.from({ length: 27 }, (_, i) => -2.08 + i * 0.16);
/** What the model says of a bin at `bin`, from a camera, for a record at the origin. */
const seen = (cam: readonly [number, number], bin: readonly [number, number], top = 90): Strip => {
  const d = Math.hypot(...cam), a = Math.atan2(-cam[0], -cam[1]), b = Math.atan2(bin[0] - cam[0], bin[1] - cam[1]), side = Math.atan2(Math.sin(b - a), Math.cos(b - a)) * d;
  return { cam, at: AT, sure: AT.map(t => top * Math.exp(-((t - side) ** 2) / 0.08)) };
};
test('two photos that cross put the bin where it stands', () => {
  const bin = [0.9, -0.7] as const, hit = crossSights([0, 0], [seen([-5, 1], bin), seen([-2, 6], bin), seen([4, 6], bin, 20)])!;
  assert.equal(hit.photos, 2); assert.ok(Math.hypot(hit.at[0] - bin[0], hit.at[1] - bin[1]) < 0.2, String(hit.at)); assert.ok(hit.sure > 80);
});
test('one photo keeps it near the recorded distance, no photo says nothing', () => {
  const hit = crossSights([0, 0], [seen([-5, 0], [0, 1])])!; assert.equal(hit.photos, 1); assert.ok(Math.abs(hit.at[0]) < 0.6 && Math.abs(hit.at[1] - 1) < 0.3, String(hit.at));
  assert.equal(crossSights([0, 0], []), null);
});
test('the makes of the register', () => { assert.equal(binOf('Puccini 200L'), 'puccini'); assert.equal(binOf('puccini 200lm'), 'puccini'); assert.equal(binOf('Puccini 100L'), 'puccini-slim'); assert.equal(binOf('Constructo 120'), 'constructo'); assert.equal(binOf('Bipole 100 L'), null); });
test('bins keep place and direction through the file', () => {
  const b = { model: 'constructo' as const, x: 612.34, y: -88.8, faces: 1.25 }, [[k, t]] = [...encodeBins([b])], [i] = decodeBins(k, t), [x, y] = toLocal(i.lng, i.lat);
  assert.ok(Math.hypot(x - b.x, y - b.y) < 0.02); assert.equal(i.model, 'constructo'); assert.ok(Math.abs(i.yaw + Math.PI / 2 - b.faces) < 0.01);
});
test('a bin is waist high, faces out, and light from afar', () => {
  for (const id of BIN_IDS) { const m = binMesh(id), lo = binMesh(id, true); assert.ok(m.triangles < 300 && lo.triangles < 90, `${m.triangles} ${lo.triangles}`); const z = m.positions.filter((_, i) => i % 3 === 2); assert.ok(Math.max(...z) > 1 && Math.max(...z) < 1.3); assert.ok(m.positions.every(Number.isFinite)); }
});
