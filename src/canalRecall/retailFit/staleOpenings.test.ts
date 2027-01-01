import test from 'node:test';
import assert from 'node:assert/strict';
import { staleOpenings } from './staleOpenings.ts';
import type { ShopAperture } from './types.ts';

const at = (x: number, more: Partial<ShopAperture> = {}) => ({ id: `50:${x}`, base: [x, 0.15, 0], n: [0, 1], t: [1, 0], widthM: 3, sillM: 0.15, springM: 3, crownM: 3, head: 'flat', bearing: 0, areaM2: 9, ...more }) as unknown as ShopAperture;

test('openings that only moved by rounding are not stale', () => {
  assert.deepEqual(staleOpenings({ a: [at(1), at(5)] }, { a: [at(1.004), at(5)] }), []);
});

test('a rebuilt, a removed and an unpublished model are named with their counts', () => {
  const s = staleOpenings({ rebuilt: [at(1), at(5)], gone: [at(1)] }, { rebuilt: [at(1), at(6), at(9)], fresh: [at(2)] });
  assert.deepEqual(s.map(x => x.id), ['fresh', 'gone', 'rebuilt']);
  assert.match(s[2].why, /2 published, 3 in the model; 1 without glass, 2 not published/);
});

test('an opening that now belongs to another building is stale', () => {
  assert.equal(staleOpenings({ a: [at(1, { pand: 0 })] }, { a: [at(1, { pand: 1 })] }).length, 1);
});
