import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { canonical, digest, namedEnv, readUnits, unitFiles, writeUnit, writeUnitsIndex, writeWhole, type Unit } from './units.js';
import { cellsNear, installWorld, tilesAround } from './spot.js';
import { bundleUnit } from './pool.js';

const sha = (b: Uint8Array) => crypto.createHash('sha256').update(b).digest('hex');
const entry = (b: Uint8Array) => ({ bytes: b.length, gzBytes: b.length, sha256: sha(b), streams: {} });
const world = (): string => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'world-units-'));
  for (const d of ['cells', 'shells', 'far']) fs.mkdirSync(path.join(dir, d));
  return dir;
};

test('a digest changes with a value, a key order, a -0 and an undefined, and not with a copy', () => {
  const f = (properties: unknown) => ({ properties, geometry: { type: 'Polygon', coordinates: [[[4.9, 52.37]]] } });
  const base = digest(f({ id: 'a', height: 0 }));
  assert.equal(digest(f({ id: 'a', height: 0 })), base);
  for (const other of [{ id: 'a', height: 1 }, { height: 0, id: 'a' }, { id: 'a', height: -0 }, { id: 'a', height: 0, x: undefined }]) assert.notEqual(digest(f(other)), base);
  assert.notEqual(canonical([NaN]), canonical([null]));
});

test('only the flags the bake code names are part of its key', () => {
  const code = 'a(process.env?.ROW_FRONT_BOXES);flag("STOOPS")';
  assert.deepEqual(namedEnv(code, { STOOPS: '1', ROW_FRONT_BOXES: '0', ROW_FRONT: '1', HOME: '/x', PATH: '/y' }), ['ROW_FRONT_BOXES=0', 'STOOPS=1']);
});

test('a stopped run is picked up from its journal; a half-written line and a changed file are not', () => {
  const dir = world(), shell = Buffer.from('shell'), far = Buffer.from('far');
  const unit: Unit = { key: 'k', triangles: 3, prisms: 1, shell: entry(shell), far: entry(far) };
  writeUnit(dir, '1_2', unit, { shell, far });
  fs.appendFileSync(path.join(dir, 'units.ndjson'), '["3_4",{"key":"z"');
  const units = readUnits(dir);
  assert.deepEqual([...units.keys()], ['1_2']);
  assert.deepEqual(unitFiles(dir, '1_2', units.get('1_2')!), { shell, far });
  fs.writeFileSync(path.join(dir, 'far/1_2.bin'), 'fax');
  assert.equal(unitFiles(dir, '1_2', unit), null);
});

test('a units.json beside another compile\'s index.json keeps nothing of the cells that differ', () => {
  const dir = world(), shell = Buffer.from('shell'), unit: Unit = { key: 'k', triangles: 3, prisms: 0, shell: entry(shell) };
  writeUnitsIndex(dir, new Map([['1_2', unit], ['3_4', { key: 'e', triangles: 0, prisms: 0 }]]));
  writeWhole(path.join(dir, 'index.json'), JSON.stringify({ cells: { '1_2': { shell: unit.shell }, '3_4': {} } }));
  assert.deepEqual(readUnits(dir).get('1_2'), unit);
  assert.deepEqual([...readUnits(dir).keys()], ['1_2', '3_4']);
  writeWhole(path.join(dir, 'index.json'), JSON.stringify({ cells: { '1_2': { shell: entry(Buffer.from('other')) }, '3_4': {} } }));
  assert.deepEqual([...readUnits(dir).keys()], ['3_4']);
});

test('a spot near a cell edge takes both cells, and a group tile takes the ring round it', () => {
  // The cell grid's origin: 4.9, 52.37 is the corner of four cells.
  assert.deepEqual(cellsNear([[52.37, 4.9]], 10), ['-1_-1', '-1_0', '0_-1', '0_0']);
  assert.deepEqual(cellsNear([[52.3745, 4.9073]], 100), ['0_0']);
  const tiles = tilesAround(['8414/5384']);
  assert.equal(tiles.size, 9); assert.ok(tiles.has('8413/5385'));
});

test('--install leaves exactly the compiled files', () => {
  const from = world(), to = world();
  for (const f of ['strings.bin', 'index.json', 'tiles.json', 'units.json', 'report.json', 'cells/1_2.bin']) fs.writeFileSync(path.join(from, f), f);
  fs.writeFileSync(path.join(to, 'shells/9_9.bin'), 'gone');
  installWorld(from, to);
  assert.equal(fs.readFileSync(path.join(to, 'cells/1_2.bin'), 'utf8'), 'cells/1_2.bin');
  assert.equal(fs.existsSync(path.join(to, 'shells/9_9.bin')), false);
});

test('the bake bundle does not carry the checkout\'s path, so its hash is the same in every checkout', async () => {
  const root = path.resolve(import.meta.dirname, '../..'), { code } = await bundleUnit(root, 'scripts/world/bakeUnit.ts');
  assert.equal(code.includes(root), false);
  // The decorator chain stays out of it (pool.ts): a table it installs must reach the mesher through the building.
  assert.equal(code.includes('monument-gables.json'), false);
});
