// Run: node --import tsx --test src/canalRecall/streetIcons/parkedBikes.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { MAX_PITCH_M, NODE_MAX, PARKED_BIKES_EXTRACT, bikeModel, bikesIn, boxOf, outdoors, rackHoop, rowsOf, type ParkedBikesExtract } from './parkedBikes';

const never = () => null, rect = (w: number, d: number): [number, number][] => [[0, 0], [w, 0], [w, d], [0, d]];

test('racks indoors, roofed or below ground are left out', () => {
  assert.ok(outdoors({ bicycle_parking: 'stands' }));
  const hidden: Record<string, string>[] = [{ bicycle_parking: 'building' }, { bicycle_parking: 'shed' }, { indoor: 'yes' }, { covered: 'yes' }, { layer: '-1' }, { location: 'underground' }, { access: 'private' }];
  for (const t of hidden) assert.equal(outdoors(t), false, JSON.stringify(t));
});

test('an outline becomes rows along its long side, as many as fit across, no more places than the tag', () => {
  assert.equal(Math.round(boxOf(rect(10, 2)).long), 10);
  const one = rowsOf({ tags: {}, shape: rect(10, 2), closed: true }, never);
  assert.equal(one.length, 1); assert.equal(Math.round(one[0].bearing), 90); assert.equal(one[0].places, 20);
  assert.equal(rowsOf({ tags: {}, shape: rect(10, 4.6), closed: true }, never).length, 2);
  const few = rowsOf({ tags: { capacity: '8' }, shape: rect(10, 2), closed: true }, never)[0];
  assert.equal(few.places, 8); assert.ok(few.pitch <= MAX_PITCH_M);
  // An L keeps its places inside the outline.
  const l = rowsOf({ tags: {}, shape: [[0, 0], [10, 0], [10, 2], [2, 2], [2, 10], [0, 10]], closed: true }, never);
  assert.ok(l.reduce((n, r) => n + r.places, 0) < 45);
});

test('a point follows the street, or is left out', () => {
  assert.equal(rowsOf({ tags: {}, shape: [[0, 0]], closed: false }, never).length, 0);
  const [r] = rowsOf({ tags: { capacity: '400' }, shape: [[0, 0]], closed: false }, () => ({ bearing: 30, at: [1, 1] }));
  assert.equal(r.bearing, 30); assert.equal(r.places, NODE_MAX);
});

test('about three places in four hold a bike, the same ones every time', () => {
  const b = bikesIn(400, 0.5, 7); assert.ok(b.length > 270 && b.length < 340, `${b.length}`); assert.deepEqual(b, bikesIn(400, 0.5, 7));
});

test('the models stay light', () => {
  assert.ok(bikeModel(true, true).triangles < 540, `${bikeModel(true, true).triangles}`); assert.ok(bikeModel(false, false).triangles < 210, `${bikeModel(false, false).triangles}`); assert.ok(rackHoop().triangles <= 40);
});

test('the layer: near bikes round, the rest flat, nothing without ground, nothing far away', async () => {
  const g = globalThis as any;
  g.window ??= g; g.window.CanalRecallThree = { THREE }; g.location ??= { href: 'http://localhost/canal-drive/', search: '' };
  const { ParkedBikeLayer, MOVE_M } = await import('../engine/parkedBikeLayer');
  const mercator = { MercatorCoordinate: { fromLngLat: ([lng, lat]: [number, number]) => ({ x: lng * 68000, y: -lat * 111320, z: 0, meterInMercatorCoordinateUnits: () => 1 }) } };
  let rider: [number, number] = [4.9, 52.37], ground: number | null = null;
  const layer: any = new ParkedBikeLayer({ triggerRepaint() {} }, mercator, { rider: () => rider });
  layer.setGroundBase(() => ground);
  layer.take({ version: 1, source: '', built: '', rows: [[4.9, 52.37, 90, 40, 0.5], [4.901, 52.37, 0, 40, 0.5]] });
  assert.equal(layer.update(), false);
  // The ground arrives without a word (a phone on the Rokin, 2026-12-22): the waiting rows ask again.
  ground = -2; layer.triedAt = -1e4; assert.equal(layer.update(), true);
  assert.ok(layer.debug.near > 20 && layer.debug.far > 20 && layer.debug.hoops === 40, JSON.stringify(layer.debug));
  const m = new THREE.Matrix4(); layer.meshes.near.getMatrixAt(0, m); assert.ok(m.elements[14] < -1.5 && m.elements[14] > -2);
  const n = layer.debug.rebuilds; rider = [4.9 + (MOVE_M / 2) / 68000, 52.37]; layer.update(); assert.equal(layer.debug.rebuilds, n);
  rider = [4.95, 52.37]; assert.equal(layer.update(), false);
  layer.remove(); assert.equal(layer.scene.children.length, 0);
});

test('the published extract: thousands of rows inside the city', () => {
  const ex = JSON.parse(readFileSync(`public/data/extracts/amsterdam/${PARKED_BIKES_EXTRACT}`, 'utf8')) as ParkedBikesExtract;
  assert.ok(ex.rows.length > 3000);
  for (const [lng, lat, bearing, places, pitch] of ex.rows) assert.ok(lng > 4.7 && lng < 5.11 && lat > 52.27 && lat < 52.44 && bearing >= 0 && bearing <= 180 && places >= 1 && pitch >= 0.5 && pitch <= MAX_PITCH_M);
});
