import assert from 'node:assert/strict';
import { test } from 'node:test';
import { eavesOf, ringAreaM2 } from './gardenSheds.js';
import { buildFeatureChunk } from './threeBuildingFeatures.js';
import { asShopKiosk, KIOSK_TIMBER_HEX, SHOP_KIOSK_TOP_M, shopKioskIds } from './shopKiosk.js';

const ORIGIN = { lng: 4.9, lat: 52.37 }, KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
const box = (id: string, x: number, y: number, w: number, d: number, props: Record<string, unknown>) => ({
  type: 'Feature' as const, properties: { id, tier: 3, minHeight: 0, ...props },
  geometry: { type: 'Polygon' as const, coordinates: [[[x, y], [x + w, y], [x + w, y + d], [x, y + d], [x, y]].map(([a, b]) => [ORIGIN.lng + a / KX, ORIGIN.lat + b / KY])] },
});
const stall = box('stall', 0, 0, 4, 2.2, { height: 4.48, shopTemplate: ['florist', ORIGIN.lng + 2 / KX, ORIGIN.lat, 'BLOEM'] });
const ids = (fs: ReturnType<typeof box>[]) => [...shopKioskIds(fs, [], ORIGIN, eavesOf, ringAreaM2)];

test('a small free-standing shop is a kiosk; a shop against a house, a bigger one and a box that sells nothing are not', () => {
  assert.deepEqual(ids([stall]), ['stall']);
  assert.deepEqual(ids([stall, box('house', 4, 0, 6, 10, { height: 12 })]), []);
  assert.deepEqual(ids([box('pavilion', 0, 0, 9, 6, { height: 3.4, shopTemplate: ['eatery', ORIGIN.lng, ORIGIN.lat, ''] })]), []);
  assert.deepEqual(ids([box('transformer', 0, 0, 3, 3, { height: 3 })]), []);
});

test('it is a low painted box', () => {
  const b = asShopKiosk<Parameters<typeof asShopKiosk>[0]>({ heightM: 4.48, minHeightM: 0, wallHex: '#aa5533', extras: true, parapetM: 0.6, retailFront: { template: 'takeaway' } }, 7);
  assert.equal(b.heightM, SHOP_KIOSK_TOP_M); assert.equal(b.wallHex, KIOSK_TIMBER_HEX); assert.equal(b.plainWalls, true); assert.equal(b.extras, false);
});

test('the chunk draws it so, and as before with the flag off', () => {
  const g = globalThis as { __canalRecallShopKiosk?: boolean };
  const top = (on: boolean) => { g.__canalRecallShopKiosk = on; try { const p = buildFeatureChunk([stall], 'photo', 'walls').positions; let z = 0; for (let i = 2; i < p.length; i += 3) z = Math.max(z, p[i]); return z; } finally { delete g.__canalRecallShopKiosk; } };
  assert.ok(top(true) < SHOP_KIOSK_TOP_M + 0.2, `${top(true)}`); assert.ok(top(false) > 4.4);
});
