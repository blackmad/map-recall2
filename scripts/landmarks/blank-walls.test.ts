import assert from 'node:assert/strict';
import fs from 'node:fs';
import {test} from 'node:test';
import * as T from 'three';
import {isConfirmed, overDebt, seen, type ConfirmedBlank} from './blank-walls';
import {rowOpenings} from '../../src/canalRecall/landmarks/wallOpenings';
import {addWallWindows, openingParts, wallWindowsFile, type WallWindowsFile} from './wall-windows';
import {allSpecs, ROOT} from '../lib/placedFootprints';

const wall: ConfirmedBlank = {id: 'a', at: [4.89, 52.37], bearing: 90, width: 20, bottom: 0, height: 10, what: 'brick', photo: 'p', date: '2025-01-01'};
const patch = (east: number, north: number, y: number, bearingDeg = 90) => ({id: 'a', at: [4.89 + east / (111_320 * Math.cos(52.37 * Math.PI / 180)), 52.37 + north / 110_574] as const, bearingDeg, centre: [0, y, 0] as [number, number, number]});

test('a photo confirms the wall it shows, not the next one', () => {
  assert.ok(isConfirmed(patch(0, 8, 5), [wall]));
  assert.ok(!isConfirmed(patch(0, 15, 5), [wall]), 'past its end');
  assert.ok(!isConfirmed(patch(9, 0, 5), [wall]), 'a wall behind it');
  assert.ok(!isConfirmed(patch(0, 0, 15), [wall]), 'above it');
  assert.ok(!isConfirmed(patch(0, 0, 5, 180), [wall]), 'round the corner');
  assert.ok(!isConfirmed({...patch(0, 0, 5), id: 'b'}, [wall]));
});

test('the debt may fall; a new model has none', () => {
  assert.ok(!overDebt(100, 100)); assert.ok(!overDebt(20, 100)); assert.ok(overDebt(160, 100));
  assert.ok(overDebt(45, undefined)); assert.ok(!overDebt(0, undefined));
});

test('a big wall across the water counts as seen from afar, a small one there does not', () => {
  const spec = allSpecs().find(s => s.id === 'zeeburgerdijk-59-109')!, back = {bearingDeg: 359.4, widthM: 109.8, heightM: 9.8, areaM2: 1070, bottomM: 0, centre: [0, 4.9, 0] as [number, number, number]};
  const [big, small] = seen(spec, [4.935719, 52.366301], [back, {...back, areaM2: 100}]);
  assert.ok(big.far && big.seenM >= 40); assert.ok(!small.far && small.seenM < 8);
});

test('a row spreads its openings over its part of the wall and repeats per storey', () =>
  assert.deepEqual(rowOpenings({sill: 1, h: 2, w: 1, n: 2, from: 0.5, to: 1, storeys: 2, storey: 3}, 20), [{u: 2.5, y: 1}, {u: 7.5, y: 1}, {u: 2.5, y: 4}, {u: 7.5, y: 4}]));

test('every wall-windows and confirmed wall names a model that exists and the photo it was read from', () => {
  const ids = new Set(allSpecs().map(s => s.id)), dir = `${ROOT}/scripts/landmarks`;
  for (const f of fs.readdirSync(dir).filter(n => n.endsWith('-wall-windows.json'))) {
    const id = f.slice(0, -'-wall-windows.json'.length), {walls} = JSON.parse(fs.readFileSync(wallWindowsFile(ROOT, id), 'utf8')) as WallWindowsFile;
    assert.ok(ids.has(id), `${f}: no such model`);
    for (const w of walls) { assert.ok(w.photo, `${f}: a wall without its photo`); assert.ok(w.rows.length, `${f}: a wall without rows`); }
  }
  for (const w of (JSON.parse(fs.readFileSync(`${dir}/blank-walls-confirmed.json`, 'utf8')) as {walls: ConfirmedBlank[]}).walls) { assert.ok(ids.has(w.id), `${w.id}: no such model`); assert.ok(w.photo && w.what, `${w.id}: photo and what it shows`); }
});

test('openings stand on the wall in front of the street, and a wall with a hole in it gets none there', () => {
  const spec = allSpecs().find(s => s.id === 'kesbeke-shop')!, before = 3;
  const parts = [{g: new T.BoxGeometry(0.01, 0.01, 0.01), c: 'brick'}, {g: new T.BoxGeometry(0.01, 0.01, 0.01), c: 'brick'}, {g: new T.BoxGeometry(0.01, 0.01, 0.01), c: 'brick'}];
  const r = addWallWindows(ROOT, spec, parts);
  assert.ok(r); assert.equal(r.placed, 0); assert.equal(parts.length, before); assert.ok(r.skipped['over an edge'] > 0);
});

test('a stated brick surround stands in front of the glass all round and never over it; without one nothing is added', () => {
  const row = {sill: 4.6, h: 3.5, w: 1.15, n: 1}, plain = openingParts<string>(row, 'dark', 'glass', 'door'), dressed = openingParts<string>({...row, surround: {w: 0.42, c: 'gold'}}, 'dark', 'glass', 'door');
  assert.ok(!plain.some(p => p.c === 'gold')); assert.equal(dressed.length, plain.length + 4);
  const box = (p: {g: T.BufferGeometry}) => { p.g.computeBoundingBox(); return p.g.boundingBox!; }, glass = box(dressed.find(p => p.c === 'glass')!);
  for (const b of dressed.filter(p => p.c === 'gold').map(box)) {
    assert.ok(b.max.z >= glass.max.z + 0.05);
    assert.ok(b.max.x <= glass.min.x + 1e-6 || b.min.x >= glass.max.x - 1e-6 || b.max.y <= glass.min.y + 1e-6 || b.min.y >= glass.max.y - 1e-6);
  }
});
