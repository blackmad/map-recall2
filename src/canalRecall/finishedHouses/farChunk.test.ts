import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Chunk } from '../threeBuildingMesh.js';
import { FAR_HEIGHT_UNIT, floatStep, isFar, onlyThese, packFar, readFar, type FarOrigin } from './farChunk.js';

// Three houses of two walls each, 3 km from the middle of the map, the walls sharing corners as a shell's do.
const house = (at: number) => [0, 1].flatMap(w => { const x = -3000.123 + at * 7.7 + w * 5.31, x2 = x + 5.31, y = 1211.77 + w * 0.013, top = 9.87 + at; return [[x, y, 0, 0, 0], [x2, y, 0, 3, 0], [x2, y, top, 3, 4.123], [x, y, top, 0, 4.123]]; });
const rows = [0, 1, 2].flatMap(house), n = rows.length;
const from: FarOrigin = { houses: [11, 22, 33], bare: [44], neighbours: [5, 6] };
const chunk = {
  positions: Float32Array.from(rows.flatMap(r => r.slice(0, 3))), uvs: Float32Array.from(rows.flatMap(r => r.slice(3))), layers: Uint8Array.from(rows, (_, i) => i >> 3),
  tints: Uint8Array.from({ length: n * 4 }, (_, i) => (i >> 4) * 9 + i % 4), accents: Uint8Array.from({ length: n * 4 }, (_, i) => i % 4 === 3 ? i >> 5 : 255), thin: Uint8Array.from({ length: n * 2 }, (_, i) => i >> 4),
  indices: Uint32Array.from({ length: n / 4 }, (_, q) => q * 4).reduce((out, q, i) => { out.set([q, q + 1, q + 2, q, q + 2, q + 3], i * 6); return out; }, new Uint32Array(n / 4 * 6)),
  ranges: ['a', 'b', 'c'].map((id, i) => ({ id, start: i * 8, count: 8 })), vertexCount: n, quadCount: 6, wallCount: 6, buildingCount: 3,
} as unknown as Chunk;

test('a far shell comes back vertex for vertex, places to half a step of their own numbers', () => {
  const { from: back, ...rest } = readFar(packFar({ ...chunk, from })!);
  assert.deepEqual(back, from);
  const unit = [floatStep(3001), floatStep(1212), FAR_HEIGHT_UNIT];
  chunk.positions.forEach((v, i) => assert.ok(Math.abs(v - rest.positions[i]) <= unit[i % 3] / 2, `${v} ${rest.positions[i]}`));
  chunk.uvs.forEach((v, i) => assert.ok(Math.abs(v - rest.uvs[i]) <= 1 / 8192));
  assert.deepEqual({ ...rest, positions: 0, uvs: 0 }, { ...chunk, positions: 0, uvs: 0 });
  assert.equal(floatStep(3001), 2 ** -12);
});

test('a file cut short or of another kind is refused', () => {
  const bytes = packFar(chunk)!;
  assert.ok(isFar(bytes) && !isFar(new Uint8Array(4)));
  assert.throws(() => readFar(bytes.slice(0, -1)), /wrong length/);
  assert.throws(() => readFar(new Uint8Array(40)), /not a far shell/);
  assert.equal(packFar({ ...chunk, record: {} } as unknown as Chunk), null);
});

test('only the houses the page has are shown, and a house the file does not know refuses it', () => {
  assert.equal(onlyThese(chunk, from, [33, 11, 22, 44]), chunk);
  assert.equal(onlyThese(chunk, from, [11, 99]), null);
  const two = onlyThese(chunk, from, [11, 33])!;
  assert.deepEqual(two.ranges, [{ id: 'a', start: 0, count: 8 }, { id: 'c', start: 8, count: 8 }]);
  assert.deepEqual([two.vertexCount, two.indices.length, Math.max(...two.indices)], [16, 24, 15]);
  assert.deepEqual([...two.positions.slice(24)], [...chunk.positions.slice(48)]);
  assert.deepEqual([...two.accents.slice(32), ...two.thin!.slice(16)], [...chunk.accents.slice(64), ...chunk.thin!.slice(32)]);
});
