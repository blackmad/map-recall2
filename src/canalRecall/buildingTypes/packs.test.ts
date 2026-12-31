import assert from 'node:assert/strict';
import test from 'node:test';
import {decodePack, encodePack, packUnits, TypePackReader, type PackIndex} from './packs.ts';

const bytes = (...v: number[]) => new Uint8Array(v);

test('a type goes in the square where most of its houses stand', () => {
  const west: [number, number] = [4.8, 52.36], east: [number, number] = [4.95, 52.36];
  const packs = packUnits([{unit: 'b', anchor: east}, {unit: 'a', anchor: west}, {unit: 'b', anchor: west}, {unit: 'b', anchor: east}, {unit: 'c', anchor: west}]);
  assert.deepEqual([...packs.values()].sort((p, q) => q.length - p.length), [['a', 'c'], ['b']]);
});

test('what goes into a pack comes out of it, line breaks and all', () => {
  const pack = decodePack(encodePack([['a', bytes(10, 1, 10)], ['é', bytes()], ['b', bytes(7)]]));
  assert.deepEqual([...pack].map(([u, b]) => [u, [...b]]), [['a', [10, 1, 10]], ['é', []], ['b', [7]]]);
  assert.throws(() => decodePack(encodePack([['a', bytes(1, 2, 3)]]).slice(0, -1)), /cut short/);
});

test('types of one pack take one request, and a failed pack is asked for again', async () => {
  const index: PackIndex = {'1_1': {v: 'aa', units: ['a', 'b']}, '2_2': {v: 'bb', units: ['c']}}, asked: string[] = [];
  let down = true;
  const reader = new TypePackReader('/t/', 4, async url => {
    asked.push(url);
    if (url.endsWith('index.json')) return Response.json(index);
    if (url.includes('2_2') && down) { down = false; return new Response('', {status: 503}); }
    return new Response(encodePack(url.includes('1_1') ? [['a', bytes(1)], ['b', bytes(2)]] : [['c', bytes(3)]]));
  });
  const [a, b] = await Promise.all([reader.glb('a'), reader.glb('b')]);
  assert.deepEqual([[...new Uint8Array(a)], [...new Uint8Array(b)]], [[1], [2]]);
  assert.deepEqual(asked, ['/t/packs/index.json', '/t/packs/1_1.bin?v=aa']);
  await assert.rejects(reader.glb('c'), /503/);
  assert.deepEqual([...new Uint8Array(await reader.glb('c'))], [3]);
  await assert.rejects(reader.glb('nowhere'), /no building type nowhere/);
});
