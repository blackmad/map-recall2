import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { toLocal } from '../ownGround/gameFrame.ts';
import { doubledLamps, parkLampStays, type Point } from './parkLamps.ts';

test('a mast in both extracts keeps one lamp: the pole by a street, the low lamp on a path', () => {
  const d = doubledLamps([[0, 0], [30, 0], [60, 0]], [{ p: [0.05, 0], road: 'residential' }, { p: [30, 0.04], road: 'cycleway' }, { p: [90, 0], road: 'cycleway' }]);
  assert.deepEqual([...d.park], [0]); assert.deepEqual([...d.street], [1]);
  assert.ok(parkLampStays(undefined)); assert.ok(!parkLampStays('primary_link'));
});

test('the published extracts draw no mast twice', () => {
  const R = 'public/data/extracts/amsterdam', gz = (f: string) => JSON.parse(gunzipSync(readFileSync(f)).toString());
  const park = readdirSync(`${R}/parks-v1/cells`).flatMap(f => gz(`${R}/parks-v1/cells/${f}`).points.filter((p: { k: string }) => p.k === 'lamp').map((p: { p: Point }) => [p.p[0] / 10, p.p[1] / 10] as Point));
  const street = readdirSync(`${R}/street-furniture/tiles`).flatMap(f => gz(`${R}/street-furniture/tiles/${f}`).items.filter((i: { kind: string }) => i.kind === 'lamp').map((i: { lng: number; lat: number; road?: string }) => ({ p: toLocal(i.lng, i.lat) as Point, road: i.road })));
  assert.ok(park.length > 2000 && street.length > 100_000);
  const d = doubledLamps(park, street);
  assert.equal(d.park.size + d.street.size, 0);
});
