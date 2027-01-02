import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { BOAT_KINDS, decodeBoats, type MooredBoatsExtract } from './extract';
import { NOMINAL, boatModel } from './shapes';

const extract = JSON.parse(readFileSync('public/data/extracts/amsterdam/moored-boats.json', 'utf8')) as MooredBoatsExtract;

test('every boat of the extract has a believable size, a kind and colours, and lies in the city', () => {
  const boats = decodeBoats(extract);
  assert.ok(boats.length > 1500 && boats.length < 6000, `${boats.length} boats`);
  for (const b of boats) {
    assert.ok(b.length >= 2.5 && b.length <= 14 && b.width >= 1 && b.width <= 4.2 && b.length / b.width >= 1.5, JSON.stringify(b));
    assert.ok(b.lng > 4.7 && b.lng < 5.1 && b.lat > 52.25 && b.lat < 52.45);
  }
  assert.throws(() => decodeBoats({ ...extract, boats: [[4.9, 52.37, 0, 5, 2, 9, 0, 0]] }));
});
test('no two boats lie in the same place', () => {
  const seen = new Map<string, [number, number]>();
  for (const b of decodeBoats(extract)) {
    const x = b.lng * 67900, y = b.lat * 111250, i = Math.floor(x / 2), j = Math.floor(y / 2);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const o = seen.get(`${i + di},${j + dj}`); assert.ok(!o || Math.hypot(o[0] - x, o[1] - y) > 0.8, `${b.lng},${b.lat}`); }
    seen.set(`${i},${j}`, [x, y]);
  }
});
test('each kind fills its nominal size, floats at the water line and has a cheap far model', () => {
  for (const kind of BOAT_KINDS) for (const near of [true, false]) {
    const m = boatModel(kind, near), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    m.positions.forEach((v, i) => { assert.ok(Number.isFinite(v)); lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); });
    assert.ok(Math.abs(hi[0] - NOMINAL[kind].length / 2) < 0.2 && lo[0] > -NOMINAL[kind].length / 2 - 0.45, `${kind} length ${lo[0]} ${hi[0]}`);
    assert.ok(hi[1] - lo[1] < NOMINAL[kind].width + 0.5 && Math.abs(hi[1] + lo[1]) < 1e-3, `${kind} width`);
    assert.ok(lo[2] < 0 && lo[2] > -0.4 && hi[2] < 2.6, `${kind} height`);
    assert.ok(m.triangles <= (near ? 520 : 90), `${kind} ${near ? 'near' : 'far'}: ${m.triangles} triangles`);
    assert.ok(m.parts.includes(1) && m.parts.includes(2), `${kind} takes both colours`);
  }
});
test('the outside of every hull faces outward', () => {
  for (const kind of BOAT_KINDS) {
    const { positions: p, parts } = boatModel(kind, false);
    for (let t = 0; t < parts.length; t += 3) {
      if (parts[t] !== 1) continue;
      const [a, b, c] = [0, 1, 2].map(k => new THREE.Vector3(...p.slice((t + k) * 3, (t + k) * 3 + 3) as unknown as [number, number, number]));
      const n = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a)), mid = a.clone().add(b).add(c).divideScalar(3);
      assert.ok(n.z > 0 || n.x * mid.x + n.y * mid.y > -1e-6, `${kind} triangle ${t / 3}`);
    }
  }
});
test('the layer draws only boats whose water is known, near ones in full, and asks again', async () => {
  (globalThis as any).CanalRecallThree = { THREE };
  const { MooredBoatLayer, MOVE_M, RINGS } = await import('../engine/mooredBoatLayer');
  const mercator = { MercatorCoordinate: { fromLngLat: ([lng, lat]: [number, number], z: number) => ({ x: lng / 360, y: -lat / 222, z, meterInMercatorCoordinateUnits: () => 1 / 24e6 }) } };
  let rider: [number, number] = [4.9, 52.37];
  const layer: any = new MooredBoatLayer({ triggerRepaint() {} }, mercator, { rider: () => rider });
  const at = (m: number): [number, number] => [4.9, 52.37 + m * 222 / 24e6];
  layer.take({ ...extract, boats: [[...at(10), 0, 5, 2, 0, 0, 0], [...at(RINGS.desk.near + 40), 90, 7, 2.6, 2, 1, 1], [...at(RINGS.desk.far + 60), 0, 5, 2, 1, 0, 0]] });
  assert.equal(layer.update(), false, 'no water known yet');
  layer.setWaterBase(() => -1.8);
  assert.equal(layer.update(), true);
  assert.deepEqual([layer.debug.near, layer.debug.far], [1, 1]);
  const g = layer.mesh.geometry, n0 = boatModel('open', true).triangles * 3, n1 = boatModel('cabin', false).triangles * 3;
  assert.equal(layer.scene.children.length, 1, 'one draw'); assert.equal(g.drawRange.count, n0 + n1);
  const box = (from: number, to: number) => { const b = new THREE.Box3(), v = new THREE.Vector3(); for (let i = from; i < to; i++) b.expandByPoint(v.fromBufferAttribute(g.getAttribute('position'), i)); return b; };
  const first = box(0, n0), size = first.getSize(new THREE.Vector3());
  assert.ok(first.min.z < -1.8 && first.min.z > -2.3 && first.max.z > -1.4 && first.max.z < 0, 'on the water');
  assert.ok(size.y > 4.8 && size.y < 5.8 && size.x > 1.9 && size.x < 2.4, `bows north, its own size: ${size.toArray()}`);
  const east = box(n0, n0 + n1).getSize(new THREE.Vector3()); assert.ok(east.x > 6.8 && east.y < 3, 'bows east');
  const normal = new THREE.Vector3(); for (let i = 0; i < n0 + n1; i++) assert.ok(Math.abs(normal.fromBufferAttribute(g.getAttribute('normal'), i).length() - 1) < 1e-4);
  const n = layer.debug.rebuilds; layer.update(); assert.equal(layer.debug.rebuilds, n, 'standing still costs nothing');
  rider = at(MOVE_M + 60); layer.update(); assert.equal(layer.debug.rebuilds, n + 1);
  layer.remove(); assert.equal(layer.update(), false);
});
