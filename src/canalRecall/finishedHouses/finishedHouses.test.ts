import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import type { Chunk } from '../threeBuildingMesh.js';
import { packChunk, readChunk, type ChunkDecoder, type ChunkEncoder } from './finishedChunk.js';
import { FinishedHouses, HOUSES_HOST, finishedHousesFlag, houseMarks, houseSign, housesAt } from './finishedHouses.js';

const b = (id: string) => ({ properties: { id } });
const job = { features: [b('a'), b('b')], contextFeatures: [b('c')], streets: Float32Array.of(1, 2, 3, 4), settings: ['walls'] };

test('the sign changes with a building, a neighbour, a street or a setting, and with nothing else', () => {
  const same = houseSign(job);
  assert.equal(houseSign({ ...job, features: [b('b'), b('a')] }), same, 'the order in which tiles came');
  for (const other of [{ features: [b('a')] }, { features: [{ properties: { id: 'a', height: 3 } }, b('b')] }, { contextFeatures: [] }, { features: [b('a')], contextFeatures: [b('b'), b('c')] }, { streets: Float32Array.of(1, 2, 3, 5) }, { settings: ['extras'] }]) assert.notEqual(houseSign({ ...job, ...other }), same);
});

test('a chunk comes back as it was, places to a quarter of a millimetre', async () => {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const chunk = { positions: Float32Array.from([-1234.5678, 987.6543, -2.1, -1230, 990.001, 3.3, -1229.4, 985, 14.72]), uvs: Float32Array.from([0, 0, 3.25, 1, -7.125, 40.5]), layers: Uint8Array.of(1, 2, 200), tints: Uint8Array.from({ length: 12 }, (_, i) => i * 20),
    accents: new Uint8Array(12).fill(255), indices: Uint32Array.of(2, 0, 1), thin: Uint8Array.of(0, 1, 2, 3, 4, 5), ranges: [{ id: 'a', start: 0, count: 3 }], vertexCount: 3, quadCount: 1, wallCount: 1, buildingCount: 1 } as unknown as Chunk;
  const back = readChunk(packChunk(chunk, MeshoptEncoder as ChunkEncoder)!, MeshoptDecoder as ChunkDecoder);
  chunk.positions.forEach((v, i) => assert.ok(Math.abs(v - back.positions[i]) < 0.0004, `${v} ${back.positions[i]}`));
  assert.deepEqual({ ...back, positions: 0 }, { ...chunk, positions: 0 });
  assert.equal(packChunk({ ...chunk, record: {} } as unknown as Chunk, MeshoptEncoder as ChunkEncoder), null, 'a chunk this format would cut short is not packed');
  assert.throws(() => readChunk(new Uint8Array(40), MeshoptDecoder as ChunkDecoder), /not a house chunk/);
});

test('a file is used only for the very chunk it was made of; anything else is built', async () => {
  const files: Record<string, Uint8Array> = { 'h/index.json': new TextEncoder().encode(JSON.stringify({ version: 1, squares: { 'near:1/1': { sign: 's', file: 'x.bin' }, 'near:2/1': { sign: 's', file: 'gone.bin' } } })), 'h/x.bin': Uint8Array.of(7) };
  const came: string[] = [], houses = new FinishedHouses({ root: 'h' }, k => came.push(k), async u => { if (!files[u]) throw new Error(u); return files[u]; });
  const settle = () => new Promise(r => setTimeout(r, 5));
  assert.equal(houses.ask('near:1/1', () => 's'), 'loading');
  await settle();
  assert.deepEqual(came, ['near:1/1'], 'the index came');
  assert.equal(houses.ask('near:3/1', () => 's'), null);
  assert.equal(houses.ask('near:1/1', () => 'other'), null);
  assert.equal(houses.ask('near:1/1', () => 's'), 'loading');
  assert.equal(houses.ask('near:2/1', () => 's'), 'loading');
  await settle();
  assert.deepEqual(houses.ask('near:1/1', () => 's'), Uint8Array.of(7));
  assert.equal(houses.ask('near:2/1', () => 's'), null, 'a file that does not come');
  assert.deepEqual(houses.stats, { used: 1, otherSign: 1, noFile: 1, failed: 1 });
  houses.drop('near:1/1');
  assert.equal(houses.ask('near:1/1', () => 's'), null, 'unreadable once: built from here on');
});

test('the live files are read only by a site of the same building code', async () => {
  const live = { hostname: 'rideamsterdam.nl' }, flag = (search: string, at = {}) => { const f = finishedHousesFlag({ search, ...at }); return f && `${f.from}${f.near ? ' near' : ''}${f.far ? ' far' : ''}`; };
  assert.deepEqual([flag(''), flag('', live), flag('?finishedHouses=1'), flag('?a=1&finishedHouses=1', live), flag('?finishedHouses=site'), flag('?finishedHouses=0', live)], [null, null, 'local near', 'site near', 'site near', null]);
  assert.deepEqual([flag('?finishedHouses=far', live), flag('?finishedHouses=all'), flag('?finishedHouses=sitefar'), flag('?finishedHouses=record'), flag('?finishedHouses=farther')], ['site far', 'local near far', 'site far', 'record near far', null]);
  const at = housesAt('x', { from: 'site', near: true, far: false }), settle = () => new Promise(r => setTimeout(r, 5));
  assert.deepEqual(at, { root: HOUSES_HOST, own: 'x/finished-houses.json' });
  const ask = async (own: string | null) => {
    const files: Record<string, unknown> = { [`${HOUSES_HOST}/index.json`]: { version: 1, source: 'new', squares: { 'near:1/1': { sign: 's', file: 'x.bin' } } }, ...(own ? { 'x/finished-houses.json': { source: own } } : {}) };
    const houses = new FinishedHouses(at, () => {}, async u => { if (!files[u]) throw new Error('404'); return new TextEncoder().encode(JSON.stringify(files[u])); });
    houses.ask('near:1/1', () => 's'); await settle();
    return [houses.ask('near:1/1', () => 's'), houses.off];
  };
  assert.deepEqual(await ask('new'), ['loading', null]);
  assert.deepEqual(await ask('old'), [null, 'made by other building code']);
  assert.deepEqual(await ask(null), [null, '404']);
});

test('far shells: two files at a time, and each house by its own mark', async () => {
  const keys = ['coarse:1/1~0_0', 'coarse:1/1~1_0', 'coarse:1/1~2_0'], came: string[] = [], got: string[] = []; let give = () => {};
  const gate = new Promise<void>(r => { give = r; });
  const houses = new FinishedHouses({ root: 'h' }, k => came.push(k), async u => {
    if (u === 'h/index.json') return new TextEncoder().encode(JSON.stringify({ version: 1, squares: Object.fromEntries(keys.map((k, i) => [k, { sign: 's', file: `${i}.bin` }])) }));
    got.push(u); await gate; return Uint8Array.of(1);
  });
  const settle = () => new Promise(r => setTimeout(r, 5));
  assert.ok(houses.has(keys[0]) && !houses.waits(keys[0]), 'the index is not read yet');
  houses.ask(keys[0], () => 's'); await settle(); came.length = 0;
  for (const k of keys) if (!houses.waits(k)) houses.ask(k, () => 's');
  assert.deepEqual(got, ['h/0.bin', 'h/1.bin']);
  assert.ok(houses.waits(keys[2]) && houses.waits(keys[0]) && !houses.waits('coarse:9/9~0_0'));
  give(); await settle();
  assert.deepEqual([...new Set(came)].sort(), keys, 'the third is told to ask again');
  assert.ok(!houses.waits(keys[2]) && !houses.waits(keys[0]), 'one can be fetched, the other is here');
  assert.deepEqual(houseMarks([b('a')]), houseMarks([b('a')]));
  assert.notDeepEqual(houseMarks([b('a')]), houseMarks([{ properties: { id: 'a', height: 3 } }]));
});
