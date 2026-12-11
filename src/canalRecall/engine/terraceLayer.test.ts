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
