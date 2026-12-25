import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { BORROWED, LICENCE_URL, LIFE_KINDS, STATUES } from './models';
import { CITY_LIFE_DEFAULT, decodeLife, lifeParts, type CityLifeExtract } from './extract';
import { deckMap, floorUnder, wallSpots } from './deckRoom';
import { lifebuoy } from './lifebuoy';
import { SOAR_R, SWIM_R, soar, swim } from './motion';
import type { KitTri } from '../landmarkKits';

const DIR = 'public/canal-drive/models/borrowed', ex = JSON.parse(readFileSync('public/data/extracts/amsterdam/city-life-v1.json', 'utf8')) as CityLifeExtract;

test('every borrowed file is on the list, every one on the list is there, small, and credited', () => {
  assert.deepEqual(readdirSync(DIR).filter(f => f.endsWith('.glb')).sort(), BORROWED.map(m => `${m.id}.glb`).sort());
  const page = readFileSync('public/canal-drive/credits.html', 'utf8');
  for (const m of BORROWED) {
    assert.ok(statSync(`${DIR}/${m.id}.glb`).size < 150_000, `${m.id} is over 150 kB`);
    assert.ok(m.maker && m.changes && LICENCE_URL[m.licence], m.id);
    for (const part of [m.source, m.maker, m.changes, LICENCE_URL[m.licence]]) assert.ok(page.includes(part), `credits.html lacks "${part}" for ${m.id}: npx tsx scripts/city-life/credits.ts`);
  }
});
test('the lifebuoy: a closed ring in two colours, its faces outward', () => {
  const { positions: p, normals: n, colours: c } = lifebuoy(), u = new THREE.Vector3(), v = new THREE.Vector3(), w = new THREE.Vector3();
  assert.ok(p.length / 9 < 400); assert.equal(new Set(c.map((_, i) => i % 3 ? '' : c.slice(i, i + 3).join()).filter(Boolean)).size, 2);
  for (let i = 0; i < p.length; i += 9) { u.fromArray(p, i); v.fromArray(p, i + 3).sub(u); w.fromArray(p, i + 6).sub(u); assert.ok(v.cross(w).dot(new THREE.Vector3().fromArray(n, i)) > 0, `triangle ${i / 9} faces inward`); }
});
test('statues always, the rest on computers or when the address asks, and by halves', () => {
  assert.deepEqual(CITY_LIFE_DEFAULT, { desk: true, touch: false });
  assert.deepEqual([...lifeParts('', false)], ['statue']); assert.equal(lifeParts('', true).size, 3); assert.equal(lifeParts('?cityLife=0', true).size, 0);
  assert.deepEqual([...lifeParts('?cityLife=1')], ['clutter', 'bird', 'statue']); assert.deepEqual([...lifeParts('?a=1&cityLife=birds')], ['bird', 'statue']);
  assert.deepEqual(STATUES.map(s => s.model).sort(), BORROWED.filter(m => m.kind === 'statue').map(m => m.id).sort());
});
test('the places: known models, in the city, nothing on top of anything else', () => {
  const items = decodeLife(ex), ids = LIFE_KINDS;
  assert.ok(items.length > 3000);
  assert.ok(items.every(i => ids.has(i.model) && i.lng > 4.7 && i.lng < 5.1 && i.lat > 52.25 && i.lat < 52.45));
  // By x, so only neighbours in the list can be close.
  for (let i = 0; i < ex.items.length; i++) for (let j = i + 1; j < ex.items.length && ex.items[j][1] - ex.items[i][1] < 25; j++) assert.ok(Math.hypot(ex.items[j][1] - ex.items[i][1], ex.items[j][2] - ex.items[i][2]) >= 20, `${ex.items[i]} and ${ex.items[j]}`);
});
const quad = (a: number[], b: number[], c: number[], d: number[]): KitTri[] => [[a, b, c], [a, c, d]].map(p => ({ p }) as unknown as KitTri);
test('a deck has room beside its cabin and a wall to lean on, not under or in it', () => {
  // A deck 10 x 4 at 0.8 m, a cabin from x = 5 on, 3 m high.
  const m = deckMap([...quad([0, 0, 0.8], [10, 0, 0.8], [10, 4, 0.8], [0, 4, 0.8]), ...quad([5, 0, 3], [10, 0, 3], [10, 4, 3], [5, 4, 3])]);
  assert.ok(Math.abs(floorUnder(m, [2, 2], 0.5)! - 0.8) < 1e-6);
  assert.equal(floorUnder(m, [4.8, 2], 0.5), null); assert.equal(floorUnder(m, [7, 2], 0.5), null); assert.equal(floorUnder(m, [0.2, 2], 0.5), null);
  const spots = wallSpots(m, 0.24, 0.36, 0.95);
  assert.ok(spots.length > 3);
  for (const s of spots) { assert.ok(Math.abs(s.at[0] - 5) < 0.2, `at ${s.at}`); assert.ok(Math.cos(s.out) < -0.9); }
});
test('a swimming bird keeps to its round and looks where it goes', () => {
  const a = swim(100, 50, 10), b = swim(100, 50, 10.1);
  assert.ok(Math.abs(Math.hypot(a.x - 100, a.y - 50) - SWIM_R) < 1e-9);
  assert.ok(Math.cos(Math.atan2(b.y - a.y, b.x - a.x) - a.yaw) > 0.99);
});
test('a circling gull keeps to its round, looks where it goes and lowers the wing on the inside', () => {
  for (const x of [100, 101]) {
    const a = soar(x, 50, 10), b = soar(x, 50, 10.02), left = Math.cos(a.yaw) * (50 - a.y) - Math.sin(a.yaw) * (x - a.x);
    assert.ok(Math.abs(Math.hypot(a.x - x, a.y - 50) - SOAR_R) < 1e-9);
    assert.ok(Math.cos(Math.atan2(b.y - a.y, b.x - a.x) - a.yaw) > 0.99);
    // The middle of its round on its left: the left wing (+y of the model) goes down, a turn about +x below zero.
    assert.ok(left > 0 ? a.bank < 0 : a.bank > 0);
  }
});
test('the layer: nothing at a guessed height, then everything near once the ground is known', async () => {
  const g = globalThis as any; g.window ??= g; g.window.CanalRecallThree = { THREE }; g.location ??= { href: 'http://localhost/canal-drive/', search: '' };
  const { CityLifeLayer, modelParts } = await import('../engine/cityLifeLayer');
  const box = new THREE.Group(); box.add(new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshStandardMaterial()));
  const [part] = modelParts(THREE, box, { height: 0.5 }); part.geometry.computeBoundingBox();
  assert.ok(Math.abs(part.geometry.boundingBox.max.z - part.geometry.boundingBox.min.z - 0.5) < 1e-6);
  const [duck] = modelParts(THREE, box, { height: 0.5, sink: 0.1 }); assert.ok(Math.abs(duck.geometry.boundingBox.min.z + 0.1) < 1e-6);
  const at = { x: 0.5, y: 0.5 }, k = 1 / 40_000_000, mercator = { MercatorCoordinate: { fromLngLat: ([lng, lat]: number[]) => ({ x: at.x + (lng - 4.9) * 68000 * k, y: at.y - (lat - 52.37) * 110540 * k, z: 0, meterInMercatorCoordinateUnits: () => k }) } };
  const layer = new CityLifeLayer({ triggerRepaint() {} }, mercator, { rider: () => [4.9, 52.37] }); (layer as any).fetchModel = function (this: any, id: string) { this.models.set(id, [part]); };
  layer.setGroundBase(() => undefined); layer.take({ version: 1, models: ['garden_gnome', 'lifebuoy'], items: [[0, 300, 0, 0, 0], [1, 500, 0, 90, 2, 80, 12], [0, 90000, 0, 0, 0]] }, new Set(['clutter']));
  layer.update(0); layer.update(1); assert.equal(layer.debug.drawn, 0);
  layer.setGroundBase(() => 1, () => -0.4); layer.update(2); layer.refreshGroundBases(); layer.update(3);
  assert.equal(layer.debug.things, 3); assert.equal(layer.debug.drawn, 2);
  layer.remove();
});
