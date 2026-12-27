import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';

import { firstComponents, PointIds, verticesThrough } from './vertexRead';
import { inTurns } from './arrivalTurns';

const stream = new THREE.InterleavedBuffer(new Int16Array([1, 2, 3, 0, -32768, 5, 32767, 0, 700, -9, 12, 0]), 4);
const KINDS: [string, THREE.BufferAttribute | THREE.InterleavedBufferAttribute][] = [
  ['floats', new THREE.BufferAttribute(new Float32Array([0.1, 2.7, -3.3, 1e3, 5e-4, 12.125]), 3)],
  ['normalised integers', new THREE.BufferAttribute(new Int16Array([-32768, 7, 32767, 100, -200, 300]), 3, true)],
  ['an interleaved stream', new THREE.InterleavedBufferAttribute(stream, 3, 0, true)],
];

test('verticesThrough gives three\'s own numbers, to the bit', () => {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.3, 1.1, -0.7)).scale(new THREE.Vector3(1.3, 0.7, 2)).setPosition(5, -6, 7), v = new THREE.Vector3();
  for (const [name, attribute] of KINDS) {
    const got = verticesThrough(attribute, m.elements), want: number[] = [];
    for (let i = 0; i < attribute.count; i++) want.push(...v.fromBufferAttribute(attribute, i).applyMatrix4(m).toArray());
    assert.deepEqual(Array.from(got), want, name);
  }
  assert.equal(Math.fround(KINDS[0][1].getX(0)), KINDS[0][1].array[0], 'the attribute itself is not moved');
});

test('firstComponents: plain single numbers are read in place, the rest through three', () => {
  const plain = new THREE.BufferAttribute(new Uint8Array([4, 5]), 1);
  assert.equal(firstComponents(plain), plain.array);
  assert.deepEqual(Array.from(firstComponents(KINDS[1][1])), [KINDS[1][1].getX(0), KINDS[1][1].getX(1)]);
});

test('PointIds: the same three integers share a number, also past a full round of the table', () => {
  const ids = new PointIds(400), seen = new Map<string, number>();
  for (let round = 0; round < 2; round++) for (let i = 0; i < 400; i++) {
    const p = [i % 20 - 10, Math.floor(i / 20) * 1000, -i] as const, id = ids.of(...p), key = p.join();
    if (!seen.has(key)) { assert.equal(id, seen.size); seen.set(key, id); }
    assert.equal(id, seen.get(key));
  }
  assert.equal(ids.size, 400);
  assert.equal(new PointIds(1).of(-0, 0, 0), 0);
});

test('inTurns: all at once without a budget; with one the frame comes back once steps took their time, in order', async () => {
  const ran: string[] = [];
  let clock = 0;
  const step = (name: string, ms: number) => () => { ran.push(name); clock += ms; };
  const steps = [step('a', 1), step('b', 1), step('c', 9), step('d', 1)];
  const all = inTurns(steps, null, () => clock);
  assert.deepEqual(ran, ['a', 'b', 'c', 'd'], 'before anything is awaited');
  await all;
  ran.length = 0;
  await inTurns(steps, { yield: async since => { ran.push(`turn ${clock - (since ?? 0)}`); } }, () => clock);
  assert.deepEqual(ran, ['turn 0', 'a', 'b', 'c', 'turn 11', 'd']);
  ran.length = 0;
  await inTurns([() => [step('b', 9), step('c', 1)], step('d', 1)], { yield: async () => { ran.push('turn'); } }, () => clock);
  assert.deepEqual(ran, ['turn', 'b', 'turn', 'c', 'd'], 'a step\'s own parts run next');
  await assert.rejects(inTurns([() => { throw new Error('no'); }, step('never', 1)], null, () => clock));
  assert.ok(!ran.includes('never'));
});
