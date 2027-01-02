import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import type { Chunk } from '../threeBuildingMesh.js';
import { packChunk, readChunk, type ChunkDecoder, type ChunkEncoder } from './finishedChunk.js';
import { FinishedHouses, HOUSES_HOST, finishedHousesFlag, houseMarks, houseSign, housesAt, fileOf, finishable, joinChunks, splitChunks, squareOf } from './finishedHouses.js';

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

const utf = (v: unknown) => new TextEncoder().encode(JSON.stringify(v));

test('chunks that are asked for together share a file', () => {
  assert.deepEqual(['near:67312/43060', 'extras:67312/43060', 'rooms:134625/86121', 'cellrooms:538500/344487', 'boats:near:134624/86120', 'boats:33656/21530', 'coarse:1/1~0_0', 'kit:8414/5382', 'near:x'].map(fileOf),
    ['houses/67312/43060', 'houses/67312/43060', 'close/67312/43060', 'close/67312/43060', 'close/67312/43060', 'wide/8414/5382', 'coarse:1/1~0_0', 'wide/8414/5382', null]);
  assert.deepEqual([squareOf('rooms:134625/86121', 15), squareOf('near:4/8'), squareOf('boats:33656/21530', 17), squareOf('coarse:1/1~0_0')], [[15, 16828, 10765], [17, 4, 8], null, null]);
  assert.deepEqual([finishable('kit:1/1'), finishable('coarse:1/1~0_0')], [true, false]);
});

test('a file is used only for the very chunk it was made of; anything else is built', async () => {
  const whole = joinChunks([{ key: 'near:1/1', sign: 's', bytes: Uint8Array.of(7, 8) }, { key: 'extras:1/1', sign: 't', bytes: new Uint8Array(0) }, { key: 'near:9/9', sign: 'u', bytes: Uint8Array.of(9) }]);
  assert.throws(() => splitChunks(whole.slice(0, -1)), /cut short/);
  assert.throws(() => splitChunks(new Uint8Array(20)), /not a file/);
  const files: Record<string, Uint8Array> = { 'h/index.json': utf({ version: 2, files: { 'houses/1/1': 'x.bin', 'houses/2/1': 'gone.bin' } }), 'h/x.bin': whole };
  const came: string[] = [], got: string[] = [], houses = new FinishedHouses({ root: 'h' }, k => came.push(k), async u => { got.push(u); if (!files[u]) throw new Error(u); return files[u]; }, 0);
  const settle = () => new Promise(r => setTimeout(r, 5));
  assert.equal(houses.ask('near:1/1', () => 's'), 'loading');
  await settle();
  assert.deepEqual(came, ['near:1/1'], 'the index came');
  assert.equal(houses.ask('near:3/1', () => 's'), null);
  assert.deepEqual([houses.ask('near:1/1', () => 's'), houses.ask('extras:1/1', () => 't'), houses.ask('near:2/1', () => 's')], ['loading', 'loading', 'loading']);
  came.length = 0; await settle();
  assert.deepEqual(came.sort(), ['extras:1/1', 'near:1/1', 'near:2/1']);
  assert.equal(houses.ask('near:1/1', () => 'other'), null);
  assert.deepEqual(houses.ask('near:1/1', () => 's'), Uint8Array.of(7, 8));
  assert.deepEqual(houses.ask('extras:1/1', () => 't'), new Uint8Array(0), 'nothing to draw is an answer too');
  assert.equal(houses.ask('near:2/1', () => 's'), null, 'a file that does not come');
  assert.deepEqual(got, ['h/index.json', 'h/x.bin', 'h/gone.bin'], 'one file for both');
  assert.deepEqual(houses.stats, { used: 2, otherSign: 1, noFile: 1, failed: 1 });
  houses.drop('near:1/1');
  assert.equal(houses.ask('near:1/1', () => 's'), null, 'unreadable once: built from here on');
  assert.deepEqual(houses.ask('extras:1/1', () => 't'), new Uint8Array(0), 'the others of its file are still good');
});

test('a chunk that does not fit waits for its neighbours, and is built when they do not come', async () => {
  const files: Record<string, Uint8Array> = { 'h/index.json': utf({ version: 2, files: { 'houses/1/1': 'x.bin' } }), 'h/x.bin': joinChunks([{ key: 'near:1/1', sign: 's', bytes: Uint8Array.of(7) }, { key: 'extras:1/1', sign: 't', bytes: Uint8Array.of(8) }]) };
  const came: string[] = [], houses = new FinishedHouses({ root: 'h' }, k => came.push(k), async u => files[u], 40), wait = (ms: number) => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 2; i++) { houses.ask('near:1/1', () => 's'); await wait(5); }
  came.length = 0;
  assert.deepEqual([houses.ask('near:1/1', () => 'early'), houses.ask('extras:1/1', () => 'other'), houses.stats.otherSign], ['loading', 'loading', 0]);
  assert.deepEqual(houses.ask('near:1/1', () => 's'), Uint8Array.of(7), 'its neighbours came');
  await wait(60);
  assert.deepEqual(came, ['extras:1/1'], 'asked again when the time is up, and only what still waits');
  assert.equal(houses.ask('extras:1/1', () => 'other'), null);
  assert.equal(houses.stats.otherSign, 1);
});

test('when nothing fits the files are left alone; when something did, they are not', async () => {
  const keys = Array.from({ length: 9 }, (_, i) => `near:${i}/1`), file = joinChunks(keys.map(key => ({ key, sign: 's', bytes: Uint8Array.of(1) })));
  const ride = async (first: string) => {
    const houses = new FinishedHouses({ root: 'h' }, () => {}, async u => u.endsWith('index.json') ? utf({ version: 2, files: Object.fromEntries(keys.map(k => [fileOf(k), 'x.bin'])) }) : file, 0);
    for (let i = 0; i < 2; i++) { for (const k of keys) houses.ask(k, () => 's'); await new Promise(r => setTimeout(r, 5)); }
    houses.ask(keys[0], () => first); for (const k of keys.slice(1)) houses.ask(k, () => 'other');
    return [houses.off, houses.has(keys[1])];
  };
  assert.deepEqual([await ride('other'), await ride('s')], [['made of other data', false], [null, true]]);
});

test('landmark parts fit while some of their buildings are still to come, not with one the file does not know', async () => {
  const files: Record<string, Uint8Array> = { 'h/index.json': utf({ version: 2, files: { 'wide/1/1': 'k.bin' } }), 'h/k.bin': joinChunks([{ key: 'kit:1/1', sign: 's', bytes: Uint8Array.of(5), parts: [11, 12, 13] }]) };
  const houses = new FinishedHouses({ root: 'h' }, () => {}, async u => files[u], 0), ask = (parts: number[]) => houses.ask('kit:1/1', () => 's', () => parts);
  for (let i = 0; i < 2; i++) { assert.equal(ask([12]), 'loading'); await new Promise(r => setTimeout(r, 5)); }
  assert.deepEqual([ask([12]), ask([13, 11, 12]), ask([12, 14])], [Uint8Array.of(5), Uint8Array.of(5), null]);
});

test('the live files are read only by a site of the same format', async () => {
  const live = { hostname: 'rideamsterdam.nl' }, flag = (search: string, at = {}) => { const f = finishedHousesFlag({ search, ...at }); return f && `${f.from}${f.near ? ' near' : ''}${f.far ? ' far' : ''}`; };
  assert.deepEqual([flag(''), flag('', live), flag('?finishedHouses=1'), flag('?a=1&finishedHouses=1', live), flag('?finishedHouses=site'), flag('?finishedHouses=0', live)], [null, null, 'local near', 'site near', 'site near', null]);
  assert.deepEqual([flag('?finishedHouses=far', live), flag('?finishedHouses=all'), flag('?finishedHouses=sitefar'), flag('?finishedHouses=record'), flag('?finishedHouses=farther')], ['site far', 'local near far', 'site far', 'record near far', null]);
  const at = housesAt('x', { from: 'site', near: true, far: false }), settle = () => new Promise(r => setTimeout(r, 5));
  assert.deepEqual(at, { root: HOUSES_HOST, own: 'x/finished-houses.json' });
  const ask = async (own: string | null) => {
    const files: Record<string, unknown> = { [`${HOUSES_HOST}/index.json`]: { version: 2, source: 'new', files: { 'houses/1/1': 'x.bin' } }, ...(own ? { 'x/finished-houses.json': { source: own } } : {}) };
    const houses = new FinishedHouses(at, () => {}, async u => { if (!files[u]) throw new Error('404'); return new TextEncoder().encode(JSON.stringify(files[u])); });
    houses.ask('near:1/1', () => 's'); await settle();
    return [houses.ask('near:1/1', () => 's'), houses.off];
  };
  assert.deepEqual(await ask('new'), ['loading', null]);
  assert.deepEqual(await ask('old'), [null, 'of another format']);
  assert.deepEqual(await ask(null), [null, '404']);
});

test('far shells: two files at a time, and each house by its own mark', async () => {
  const keys = ['coarse:1/1~0_0', 'coarse:1/1~1_0', 'coarse:1/1~2_0'], came: string[] = [], got: string[] = []; let give = () => {};
  const gate = new Promise<void>(r => { give = r; });
  const houses = new FinishedHouses({ root: 'h' }, k => came.push(k), async u => {
    if (u === 'h/index.json') return utf({ version: 2, files: Object.fromEntries(keys.map((k, i) => [k, `${i}.bin`])) });
    got.push(u); await gate; return joinChunks(keys.map(key => ({ key, sign: 's', bytes: Uint8Array.of(1) })));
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
