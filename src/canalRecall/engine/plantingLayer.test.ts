import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { fromLocal } from '../ownGround/gameFrame.ts';

const g = globalThis as any;
g.window ??= g; g.window.CanalRecallThree = { THREE }; g.location ??= { href: 'http://localhost/', search: '' };
const KX = 111_320 * Math.cos((52.37 * Math.PI) / 180);
const mercator = { MercatorCoordinate: { fromLngLat: ([lng, lat]: [number, number]) => ({ x: lng * KX, y: -lat * 111_320, z: 0, meterInMercatorCoordinateUnits: () => 1 }) } };
/** A 20 x 6 m shrub bed 10 m ahead of the rider, who stands at (100, 100), and a hedge behind. */
const cell = { version: 1, key: '0_0', areas: [[2, 0, [900, 1100, 200, 0, 0, 60, -200, 0]], [7, 12, [900, 300, 200, 0, 0, 8, -200, 0]]] };

async function layerAt(look: number, ground: (p: [number, number]) => number | undefined) {
  const { PlantingLayer } = await import('./plantingLayer.ts');
  g.fetch = async (u: URL) => new Response(JSON.stringify(String(u).endsWith('cells.json') ? { version: 1, cells: ['0_0'], fetched: '', attribution: '' } : cell));
  let part: any; const rider = fromLocal(100, 100) as [number, number];
  const layer: any = new PlantingLayer({ triggerRepaint() {} }, mercator, { sharedFrame: { register: (_: string, p: any) => { part = p; return () => {}; } }, rider: () => rider });
  layer.setGroundBase(ground);
  await layer.load('/x/amsterdam');
  const cam = new THREE.PerspectiveCamera(60, 1.6, 0.1, 2000), at = layer.mercator.MercatorCoordinate.fromLngLat(rider);
  cam.up.set(0, 0, 1);
  const local = [at.x - layer.origin.x, -(at.y - layer.origin.y)];
  cam.position.set(local[0], local[1], 1.7); cam.lookAt(local[0], local[1] + look, 1.5); cam.updateMatrixWorld();
  // The layer multiplies clip by its own local-to-world transform: hand it the inverse, so clip is the camera's of the local frame.
  const clip = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(new THREE.Matrix4().copy(layer.transform).invert());
  const frame = () => part.beforeRender({ zoom: 18, clipFromWorld: clip, worldFromMercator: new THREE.Matrix4() });
  for (let i = 0; i < 40; i++) { frame(); await new Promise(r => setTimeout(r, 2)); }
  return { layer, frame };
}

test('a bed in view is drawn standing on its ground; one behind the rider is not', async () => {
  const { layer } = await layerAt(20, () => -2.1);
  assert.equal(layer.debug.beds, 2); assert.equal(layer.debug.waiting, 0); assert.ok(!layer.busy);
  const drawn = [...layer.batches].filter(([, b]: any) => b.mesh.visible).map(([k]: any) => k);
  assert.ok(drawn.length && drawn.every((k: string) => /^(bush|leafy|bloom)/.test(k) || k === 'soil/near') && drawn.includes('soil/near'), drawn.join());
  for (const [, b] of layer.batches) if (b.mesh.visible) for (let i = 0; i < b.mesh.count; i++) assert.ok(Math.abs(b.mesh.instanceMatrix.array[16 * i + 14] + 2.1) < 1e-5);
  assert.equal(layer.part.value.z, 0, 'beside a bed nothing lies down');
  layer.remove();
});

test('hedges and earth lean with the ground; plants stand upright', async () => {
  // Rising 1 in 10 to the north, 1 in 20 to the east.
  const [lng0, lat0] = fromLocal(100, 100) as [number, number], east = (lng: number) => (lng - lng0) * KX, north = (lat: number) => (lat - lat0) * 111_320;
  const { layer } = await layerAt(20, ([lng, lat]) => 0.05 * east(lng) + 0.1 * north(lat));
  const runs = [...layer.tiles.values()].flatMap((t: any) => [...t.beds.values()].flat()) as any[];
  let hedges = 0, soil = 0;
  for (const r of runs) for (let i = 0; i < r.n; i++) {
    const m = r.matrices.subarray(16 * i, 16 * i + 16);
    if (r.model === 'hedge') { hedges++; assert.ok(Math.abs(m[2] - (0.05 * m[0] + 0.1 * m[1])) < 0.006, `hedge leans ${m[2]}`); }
    else if (r.model === 'soil') { soil++; assert.ok([0, 4].every(c => Math.abs(m[c + 2] - (0.05 * m[c] + 0.1 * m[c + 1])) < 0.02), `earth leans ${m[2]}, ${m[6]}`); }
    else assert.ok(m[2] === 0 && m[6] === 0, 'plants stand upright');
  }
  assert.ok(hedges > 10 && soil > 20);
  layer.remove();
});

test('in a bed the plants round the rider lie down, and stand up again behind them', async () => {
  const { layer, frame } = await layerAt(20, () => 0);
  const rider = layer.opts.rider;
  layer.opts.rider = () => fromLocal(100, 113) as [number, number];
  for (let i = 0; i < 60; i++) { frame(); await new Promise(r => setTimeout(r, 10)); }
  assert.equal(layer.part.value.z, 1);
  layer.opts.rider = rider;
  for (let i = 0; i < 60; i++) { frame(); await new Promise(r => setTimeout(r, 10)); }
  assert.equal(layer.part.value.z, 0);
  layer.remove();
});

test('while the ground is not known nothing is drawn and the layer says it is busy; then it comes', async () => {
  let known = false;
  const { layer, frame } = await layerAt(20, () => (known ? -1 : undefined));
  assert.equal(layer.debug.draws, 0); assert.ok(layer.debug.unknownGround > 0); assert.ok(layer.busy);
  known = true; layer.refreshGroundBases();
  for (let i = 0; i < 5; i++) frame();
  assert.ok(layer.debug.draws > 0); assert.ok(!layer.busy);
  // A still view copies nothing again.
  const fills = layer.debug.fills; for (let i = 0; i < 5; i++) frame();
  assert.equal(layer.debug.fills, fills);
  layer.remove();
});
