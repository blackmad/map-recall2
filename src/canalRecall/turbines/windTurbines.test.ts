// Run: node --import tsx --test src/canalRecall/turbines/windTurbines.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { DEFAULT_HUB_M, DEFAULT_ROTOR_M, TURBINES_EXTRACT, nacelleArrays, rotorArrays, towerArrays, turbineRows, turbineSize, type TurbinesExtract } from './windTurbines';

test('sizes come from the tags, then the model, then a plain default', () => {
  assert.deepEqual(turbineSize({ 'height:hub': '85' }), { hub: 85, rotor: DEFAULT_ROTOR_M });
  assert.deepEqual(turbineSize({ height: '83', 'rotor:diameter': '90' }), { hub: 83, rotor: 90 });
  assert.deepEqual(turbineSize({ model: 'E70' }), { hub: DEFAULT_HUB_M, rotor: 71 });
});

test('a pair of small turbines side by side is left out, a row of large ones stays', () => {
  const at = (id: number, lat: number) => ({ id, lng: 4.8, lat, tags: {} });
  assert.deepEqual(turbineRows([at(3, 52.4), at(1, 52.404), at(8, 52.3), at(9, 52.3002)]).map(r => r[4]), [1, 3]);
});

test('every face looks outward: tower and nacelle from their axis, blades from their own middle', () => {
  const faces = (a: { positions: Float32Array; normals: Float32Array }) => Array.from({ length: a.positions.length / 9 }, (_, i) => {
    const v = (k: number) => [...a.positions.subarray(i * 9 + k * 3, i * 9 + k * 3 + 3)], n = [...a.normals.subarray(i * 9, i * 9 + 3)];
    return { mid: [0, 1, 2].map(k => (v(0)[k] + v(1)[k] + v(2)[k]) / 3), n };
  });
  for (const f of faces(towerArrays())) assert.ok(f.mid[0] * f.n[0] + f.mid[1] * f.n[1] > 0);
  for (const f of faces(nacelleArrays())) assert.ok(f.mid[1] * f.n[1] + f.mid[2] * f.n[2] > 0);
  // The first blade stands along +z, about x = 3.1.
  const blade = faces(rotorArrays()).filter(f => f.mid[2] > 0.1 && Math.abs(f.mid[1]) < 0.05);
  assert.equal(blade.length, 30);
  for (const f of blade) assert.ok((f.mid[0] - 3.1) * f.n[0] + f.mid[1] * f.n[1] > 0);
});

test('the layer stands its turbines on the ground once it is known, and keeps the last height', async () => {
  const g = globalThis as any;
  g.window ??= g; g.window.CanalRecallThree = { THREE }; g.location ??= { href: 'http://localhost/canal-drive/', search: '' };
  const real = g.fetch;
  g.fetch = async () => ({ ok: true, json: async () => ({ version: 1, source: '', built: '', turbines: [[4.8, 52.41, 80, 90, 1]] }) });
  try {
    const { TurbineLayer } = await import('../engine/turbineLayer');
    const mercator = { MercatorCoordinate: { fromLngLat: ([lng, lat]: [number, number]) => ({ x: lng * 68000, y: -lat * 111320, z: 0, meterInMercatorCoordinateUnits: () => 1 }) } };
    const layer: any = new TurbineLayer({ triggerRepaint() {} }, mercator);
    await layer.load('/data/extracts/amsterdam');
    let height: number | undefined = 2;
    layer.setGroundBase(() => height);
    const z = () => { const m = new THREE.Matrix4(); layer.meshes.tower.getMatrixAt(0, m); return m.elements[14]; };
    const stood = z();
    assert.ok(stood >= 2 && stood < 2.5, `on the ground (${stood})`);
    height = undefined; layer.refreshGroundBases();
    assert.equal(z(), stood, 'ground unloaded: it stays');
    const placed = layer.debug.placed; height = 2; layer.refreshGroundBases();
    assert.equal(layer.debug.placed, placed, 'nothing changed: nothing placed again');
    layer.remove();
  } finally { g.fetch = real; }
});

test('the published extract holds the harbour and the Hornweg row', () => {
  const ex = JSON.parse(readFileSync(`public/data/extracts/amsterdam/${TURBINES_EXTRACT}`, 'utf8')) as TurbinesExtract;
  assert.ok(ex.turbines.length >= 40);
  for (const id of [1359409185, 1359409235, 439663486]) assert.ok(ex.turbines.some(t => t[4] === id), String(id));
});
