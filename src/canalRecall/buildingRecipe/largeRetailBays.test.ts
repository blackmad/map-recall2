// Live shop bays in large recipe models (largeRetailBays.ts): which glazed ground windows open, how deep, and the sidecar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LARGE_RETAIL, largeRetailPicker, largeRetailSidecar, localShops } from './largeRetailBays.js';
import type { ComposedRetailVoid } from '../blockBuilding/compose.js';

type V3 = [number, number, number];
// A 20 x 10 m block, front on z = 0 facing south (+z is south in the local frame, so the outward normal is +z).
const ground = [{ rings: [[[0, 0, 0], [20, 0, 0], [20, 0, -10], [0, 0, -10]] as V3[]] }];
const panel = { n: [0, 0, 1] as V3 } as Parameters<ReturnType<typeof largeRetailPicker>>[0];
const mouth = (x0: number, x1: number): [V3, V3] => [[x0, 0, 0], [x1, 0, 0]];
const ident = (ll: [number, number]): [number, number] => ll;

test('a window opens only near a shop unit, as deep as the footprint allows', () => {
  const pick = largeRetailPicker(localShops(null, [[0, 2, 0, 8, 0, '']], ident), ground);
  assert.deepEqual(pick(panel, mouth(3, 6)), { depthM: LARGE_RETAIL.depthM });
  assert.equal(pick(panel, mouth(14, 17)), null, 'far from the unit: stays glass');
  assert.equal(pick(panel, mouth(3, 3.8)), null, 'narrower than a live unit: stays glass');
});

test('a unit stretched past maxUnitM is not trusted; the row point stands in', () => {
  // Bos en Lommerplein 73-175: one pharmacy unit 113 m along an office ground.
  const shops = localShops([0, 18, 0], [[0, 0, 0, 60, 0, '']], ident);
  assert.equal(shops.units.length, 0);
  assert.deepEqual(shops.points, [[18, 0]]);
  const pick = largeRetailPicker(shops, ground);
  assert.equal(pick(panel, mouth(2, 5)), null);
  assert.ok(pick(panel, mouth(15, 18)));
});

test('the sidecar runs viewer-left to right with the street on its right-hand side', () => {
  const v = { panel: 0, a: [6, 0, 0], b: [3, 0, 0], heightM: 3.204, depthM: 3, n: [0, 0, 1] } as unknown as ComposedRetailVoid;
  const s = largeRetailSidecar('0363100012111255', [v], (x, z) => [x, -z]);
  assert.equal(s.model, 'ordinary-0363100012111255');
  const [bay] = s.bays;
  // East-north frame: a -> b eastward has its right-hand normal to the south, the street.
  assert.deepEqual([bay!.a, bay!.b], [[3, -0], [6, -0]]);
  assert.equal(bay!.y1, 3.2);
});
