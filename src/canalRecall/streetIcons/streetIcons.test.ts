// Run: node --import tsx --test src/canalRecall/streetIcons/streetIcons.test.ts
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { FISH_STALLS, signRect, stallModel } from './fishStalls';
import { HARBOUR_CRANES, craneAt, craneModel } from './harbourCranes';
import { PLAY_PLACES } from '../playPlaces';
import { IconSoup, yawOf, type IconArrays } from './soup';

const size = (a: IconArrays) => {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  a.positions.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); });
  return { lo, hi };
};

test('boxes, bars and drums face outward', () => {
  const b = new IconSoup();
  b.box(-1, -1, -1, 1, 1, 1, '#ffffff'); b.drum(0, 0, -1, 1, 1, '#ffffff'); b.bar([0, 0, -1], [0, 0, 1], 1, '#ffffff'); b.bar([-1, 0, 0], [1, 0, 0], 1, '#ffffff', 3);
  const a = b.done();
  for (let i = 0; i < a.triangles; i++) {
    const [p, q, r] = [0, 1, 2].map(k => new THREE.Vector3(...a.positions.subarray(i * 9 + k * 3, i * 9 + k * 3 + 3)));
    const n = q.clone().sub(p).cross(r.clone().sub(p)), mid = p.clone().add(q).add(r);
    assert.ok(n.dot(mid) > 0, `triangle ${i}`);
  }
});

test('every crane stands on the ground, reaches its height and stays light', () => {
  for (const c of HARBOUR_CRANES) {
    const m = craneModel(c), parts = [m.still, ...(m.moving ? [m.moving] : [])], z = parts.map(size);
    assert.ok(Math.abs(Math.min(...z.map(s => s.lo[2]))) < 0.6, `${c.id} foot`);
    assert.ok(Math.abs(Math.max(...z.map(s => s.hi[2])) - c.height) < 2.5, `${c.id} top ${Math.max(...z.map(s => s.hi[2]))}`);
    assert.ok(parts.every(p => p.positions.every(Number.isFinite)), c.id);
    assert.ok(parts.reduce((n, p) => n + p.triangles, 0) < 2000, `${c.id} triangles`);
    if (c.works) assert.ok(m.moving && m.motion, `${c.id} works, so something moves`);
  }
});

test('a working part keeps between its ends and moves smoothly', () => {
  for (const c of HARBOUR_CRANES) {
    const m = craneModel(c).motion; if (!m) continue;
    let last = craneAt(m, 0, 0.2);
    for (let t = 0.1; t < m.period; t += 0.1) {
      const now = craneAt(m, t, 0.2);
      assert.ok(Math.abs(now.turn) <= (m.turn ?? 0) + 1e-9);
      if (m.run) assert.ok(now.x >= m.run[0] - 1e-9 && now.x <= m.run[1] + 1e-9);
      assert.ok(Math.abs(now.x - last.x) < 1.2 && Math.abs(now.turn - last.turn) < 0.02, c.id);
      last = now;
    }
  }
});

test('stalls: street furniture in size and weight, the sign over the counter, ids once', () => {
  for (const s of FISH_STALLS) {
    const a = stallModel(s), { lo, hi } = size(a), r = signRect(s);
    assert.ok(lo[2] >= -0.01 && hi[2] < 5, s.id); assert.ok(a.triangles < 2400, `${s.id} ${a.triangles}`);
    assert.ok(r.width < s.width && r.y > s.depth / 2, s.id);
  }
  const ids = [...HARBOUR_CRANES, ...FISH_STALLS].map(i => i.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('the layer builds what is near one a frame, turns it to its bearing, stands it on known ground and drops it when far', async () => {
  const g = globalThis as any;
  g.window ??= g; g.window.CanalRecallThree = { THREE }; g.location ??= { href: 'http://localhost/canal-drive/', search: '' };
  const { StreetIconLayer } = await import('../engine/streetIconLayer');
  const mercator = { MercatorCoordinate: { fromLngLat: ([lng, lat]: [number, number]) => ({ x: lng * 68000, y: -lat * 111320, z: 0, meterInMercatorCoordinateUnits: () => 1 }) } };
  let rider: [number, number] = HARBOUR_CRANES[0].at;
  const layer: any = new StreetIconLayer({ triggerRepaint() {} }, mercator, { rider: () => rider });
  layer.load('/data/extracts/amsterdam');
  assert.equal(layer.debug.icons, HARBOUR_CRANES.length + FISH_STALLS.length + PLAY_PLACES.reduce((n, p) => n + p.parts.length, 0));
  assert.equal(layer.hiddenPands().length, 3 + PLAY_PLACES.flatMap(p => p.pands).length);
  assert.equal(layer.update(0), 1);
  for (let i = 0; i < 30; i++) layer.update(i);
  const crane = layer.icons[0].built.group;
  assert.ok(crane.visible); assert.ok(Math.abs(crane.rotation.z - yawOf(HARBOUR_CRANES[0].bearing)) < 1e-9);
  let height: number | undefined = 3; layer.setGroundBase(() => height);
  const stood = crane.position.z; assert.ok(stood >= 3 && stood < 3.5);
  height = undefined; layer.refreshGroundBases(); assert.equal(crane.position.z, stood);
  // Finer relief that nobody announced: read again within a moment.
  height = 3.5; layer.update(40); assert.ok(Math.abs(crane.position.z - stood - 0.5) < 1e-9);
  rider = [4.70, 52.30]; assert.equal(layer.update(41), 0); assert.equal(crane.visible, false);
  layer.remove(); assert.equal(layer.scene.children.length, 0);
});

test('nothing shows at a guessed height while its ground is still loading', async () => {
  const { StreetIconLayer } = await import('../engine/streetIconLayer');
  const mercator = { MercatorCoordinate: { fromLngLat: ([lng, lat]: [number, number]) => ({ x: lng * 68000, y: -lat * 111320, z: 0, meterInMercatorCoordinateUnits: () => 1 }) } };
  const layer: any = new StreetIconLayer({ triggerRepaint() {} }, mercator, { rider: () => HARBOUR_CRANES[0].at });
  layer.load('/data/extracts/amsterdam');
  let height: number | undefined; layer.setGroundBase(() => height);
  assert.equal(layer.update(0), 0); assert.equal(layer.icons[0].built.group.visible, false);
  height = 1.2; assert.ok(layer.update(1) > 0); assert.equal(layer.icons[0].built.group.visible, true);
  layer.remove();
});
