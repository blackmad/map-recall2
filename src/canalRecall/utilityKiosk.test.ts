// Utility kiosks (lane bare-walls-20261211, feedback adbec659: pand 0363100012218491, 15 m2, 3.0 m, Nicolaas Beetsstraat).
import assert from 'node:assert/strict';
import test from 'node:test';
import { eavesOf, ringAreaM2 } from './gardenSheds.ts';
import { ORIGIN, buildFeatureChunk, type Feature } from './threeBuildingFeatures.ts';
import { asUtilityKiosk, KIOSK_ROOF_HEX, KIOSK_TOP_M, kioskIds, kioskTriangles, utilityKioskPaint, ringsClear, utilityKioskEnabled } from './utilityKiosk.ts';

const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
const box = (x: number, y: number, w: number, d: number): number[][] => [[x, y], [x + w, y], [x + w, y + d], [x, y + d], [x, y]].map(([a, b]) => [ORIGIN.lng + a / KX, ORIGIN.lat + b / KY]);
const feature = (id: string, ring: number[][], properties: Record<string, unknown> = {}): Feature => ({ type: 'Feature', properties: { id, height: 3.02, minHeight: 0, facadeStyle: 'modern', ...properties }, geometry: { type: 'Polygon', coordinates: [ring] } }) as Feature;

test('kioskIds: small, low and freestanding only', () => {
  const kiosk = feature('kiosk', box(0, 0, 4, 3.8));
  const tall = feature('tall', box(20, 0, 3.8, 3.8), { height: 11.5 });
  const big = feature('big', box(40, 0, 8, 6));
  const leaning = feature('leaning', box(60, 0, 3, 3)), house = feature('house', box(63.2, 0, 8, 10), { height: 12 });
  const shop = feature('shop', box(80, 0, 3, 3), { shop: true });
  const ids = kioskIds([kiosk, tall, big, leaning, house, shop], [], ORIGIN, eavesOf, ringAreaM2);
  assert.deepEqual([...ids], ['kiosk']);
  // A context building 0.3 m away makes it attached.
  assert.equal(kioskIds([kiosk], [feature('ctx', box(4.3, 0, 5, 5), { height: 10 })], ORIGIN, eavesOf, ringAreaM2).size, 0);
});

test('ringsClear: overlap, touch and clearance', () => {
  const a: [number, number][] = [[0, 0], [2, 0], [2, 2], [0, 2]];
  assert.equal(ringsClear(a, [[[3, 0], [4, 0], [4, 1], [3, 1]]]), true);
  assert.equal(ringsClear(a, [[[2.3, 0], [4, 0], [4, 1], [2.3, 1]]]), false);
  assert.equal(ringsClear(a, [[[0.5, 0.5], [1, 0.5], [1, 1]]]), false, 'inside');
});

test('asUtilityKiosk: a painted box on the flat layer, never higher than a kiosk', () => {
  const b = asUtilityKiosk({ heightM: 3.9, minHeightM: 0, wallHex: '#745548', plainLayer: 138, extras: true } as Parameters<typeof asUtilityKiosk>[0], 'x', 7);
  assert.deepEqual(b, { heightM: KIOSK_TOP_M, minHeightM: 0, wallHex: utilityKioskPaint('x'), bare: true, plainWalls: true, plainLayer: 7, extras: false, lid: { hex: KIOSK_ROOF_HEX, flatLayer: 7 } });
});

test('kioskTriangles: the roof sticks out on all sides, one door on the street side', () => {
  const ring: [number, number][] = [[0, 0], [4, 0], [4, 3], [0, 3]];
  const none = kioskTriangles(ring, 3, 'x', null), tris = kioskTriangles(ring, 3, 'x', [2, -10]);
  const xs = none.flatMap(t => t.p.map(q => q[0]));
  assert.ok(Math.min(...xs) < -0.2 && Math.max(...xs) > 4.2);
  const door = tris.slice(none.length);
  assert.equal(door.length, 4);
  assert.ok(door.every(t => t.n[1] === -1 && t.p.every(q => q[1] < 0)));
});

test('on by default; `=0` keeps the old brick box', () => {
  const g = globalThis as { __canalRecallUtilityKiosk?: boolean };
  const prev = g.__canalRecallUtilityKiosk;
  const street = Float32Array.from([-100, -3, 100, -3]);
  const f = [feature('NL.IMBAG.Pand.0363100012218491', box(0, 0, 4.1, 3.6))];
  const layers = (c: ReturnType<typeof buildFeatureChunk>) => [...new Set(Array.from(c.layers))].sort((a, b) => a - b);
  try {
    g.__canalRecallUtilityKiosk = false;
    const off = buildFeatureChunk(f, 'photo', 'walls', street);
    delete g.__canalRecallUtilityKiosk;
    const def = buildFeatureChunk(f, 'photo', 'walls', street);
    assert.notDeepEqual(Array.from(def.positions), Array.from(off.positions), 'default is on');
    g.__canalRecallUtilityKiosk = true;
    const on = buildFeatureChunk(f, 'photo', 'walls', street);
    assert.notDeepEqual(layers(on), layers(off));
  } finally { g.__canalRecallUtilityKiosk = prev; }
  assert.equal(utilityKioskEnabled('?utilityKiosk=1', null), true);
  assert.equal(utilityKioskEnabled(null, null), true);
  assert.equal(utilityKioskEnabled('?utilityKiosk=0', null), false);
});
