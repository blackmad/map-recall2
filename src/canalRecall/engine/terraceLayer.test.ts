import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';

const g = globalThis as any;
g.window ??= g; g.window.CanalRecallThree = { THREE };

test('TerraceLayer.setSuspended: only waking from a suspension asks for a rebuild (the per-frame sync is not a change)', async () => {
  const { TerraceLayer } = await import('./terraceLayer');
  const mercator = { MercatorCoordinate: { fromLngLat: ([lng, lat]: [number, number]) => ({ x: lng * 68000, y: -lat * 111320, z: 0, meterInMercatorCoordinateUnits: () => 1 }) } };
  const layer: any = new TerraceLayer({ triggerRepaint() {} }, mercator);
  const requests = () => layer.rebuilds.stats.requests as number;
  // The world view's sync calls this every frame (cityExtras.setSuspended): a standing rider rebuilt ~8 times a second.
  for (let i = 0; i < 5; i++) layer.setSuspended(false);
  assert.equal(requests(), 0, 'not suspended, staying unsuspended: no rebuild');
  layer.setSuspended(true); layer.setSuspended(true);
  assert.equal(requests(), 0, 'suspending asks nothing');
  layer.setSuspended(false); layer.setSuspended(false);
  assert.equal(requests(), 1, 'waking asks once');
  layer.remove();
});

test('mergeTerraceUnits: units turned and placed, the magenta slot takes the unit colour, the anchor rides per vertex', async () => {
  const { mergeTerraceUnits } = await import('./terraceLayer');
  const model = { positions: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), colours: new Float32Array([1, 0, 1, 0.2, 0.3, 0.4, 1, 0, 1]) };
  const m = mergeTerraceUnits([
    { model, x: 10, y: 20, z: 0.5, yaw: Math.PI / 2, slot: [0.1, 0.6, 0.2] },
    { model, x: -5, y: 0, z: 0, yaw: 0, slot: [1, 1, 1] },
  ]);
  assert.equal(m.triangles, 2);
  const at = (i: number) => [...m.positions.slice(i * 3, i * 3 + 3)].map(v => +v.toFixed(5));
  assert.deepEqual(at(0), [10, 21, 0.5], 'x axis turned a quarter to y');
  assert.deepEqual(at(1), [9, 20, 0.5]);
  assert.deepEqual(at(3), [-4, 0, 0]);
  assert.deepEqual([...m.colours.slice(0, 3)].map(v => +v.toFixed(5)), [0.1, 0.6, 0.2], 'slot coloured');
  assert.deepEqual([...m.colours.slice(3, 6)].map(v => +v.toFixed(5)), [0.2, 0.3, 0.4], 'kit colour kept');
  assert.deepEqual([...m.colours.slice(9, 12)], [1, 1, 1], 'no slot colour: white');
  assert.deepEqual([...m.anchors.slice(0, 2)], [10, 20]);
  assert.deepEqual([...m.anchors.slice(6, 8)], [-5, 0]);
  const three = new THREE.BufferGeometry();
  three.setAttribute('position', new THREE.BufferAttribute(m.positions, 3)); three.computeVertexNormals();
  three.getAttribute('normal').array.forEach((v, i) => assert.ok(Math.abs(v - m.normals[i]) < 1e-5, 'the normals three works out'));
});
