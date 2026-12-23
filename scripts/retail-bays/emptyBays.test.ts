import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyBays } from './emptyBays.ts';
import type { RetailBay } from '../../src/canalRecall/retailBays/types.ts';

const bay = (lng: number, over: Partial<RetailBay> = {}): RetailBay => ({ pandId: 'p', a: [lng, 52.37], b: [lng + 0.00005, 52.37], y0: 0, y1: 3.4, depthM: 4, paint: '#333333', model: 'jan-van-galenstraat-168', mode: 'open', ...over } as RetailBay);

test('a bay added after the compile stands empty (the Gideon corner), and so does a house in no cell', () => {
  assert.deepEqual(emptyBays({ p: [bay(4.85), bay(4.8501)] }, new Map([['p', []]])), [{ pand: 'p', model: 'jan-van-galenstraat-168', bays: 2, why: 'not compiled' }]);
  assert.deepEqual(emptyBays({ p: [bay(4.85)] }, new Map()), [{ pand: 'p', model: 'jan-van-galenstraat-168', bays: 1, why: 'in no cell' }]);
  assert.equal(emptyBays({ p: [bay(4.85)] }, new Map([['p', [bay(4.8502)]]])).length, 1, 'compiled where the shop no longer is');
});
test('a compiled street passes, and glass over a modelled room is no hole', () => {
  assert.deepEqual(emptyBays({ p: [bay(4.85), bay(4.8501)] }, new Map([['p', [bay(4.85), bay(4.8501)]]])), []);
  assert.deepEqual(emptyBays({ p: [bay(4.85, { mode: 'aperture' })] }, new Map()), []);
});
