import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { GroundStore, toLocal } from './groundStore.js';
import { RiderLevel, sameLevel, WAY_STEP_M } from './riderLevel.js';

type V = [number, number];
const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

// David's lift (2026-12-18): from the Westerdokskade path, turning along the Haarlemmer Houttuinen bridge while under it.
test('a rider turning under a bridge stays under it, and one riding onto it climbs', { timeout: 120_000 }, async () => {
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const surface = store.surface, at = (lng: number, lat: number) => toLocal(lng, lat) as V;
  await store.cellInput(store.cellAt(...at(4.89035, 52.38222)), 0);
  const ride = (way: V[], step: (x: number, y: number, dir: V) => number): { z: number; ground: number; top: number }[] => {
    const out: { z: number; ground: number; top: number }[] = [];
    for (let i = 0; i + 1 < way.length; i++) {
      const [a, b] = [way[i], way[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dir: V = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      for (let s = 0; s < l; s += 0.25) { const x = a[0] + dir[0] * s, y = a[1] + dir[1] * s; out.push({ z: step(x, y, dir), ground: surface.ground(x, y), top: surface.height(x, y) }); }
    }
    return out;
  };
  const kept = () => { const level = new RiderLevel(); return (x: number, y: number, dir: V) => { const z = level.heightFn(surface, x, y, dir, [])(x, y); level.settle(x, y, z); return z; }; };
  const turn = [at(4.890603, 52.382489), at(4.8903, 52.38217), at(4.8901, 52.38226), at(4.8899, 52.38235)];
  const under = ride(turn, kept()), before = ride(turn, (x, y, dir) => surface.heightForHeading(x, y, dir));
  assert.ok(under.some(p => p.top - p.ground > 3), 'the ride passes under the bridge');
  assert.ok(Math.max(...under.map(p => Math.abs(p.z - p.ground))) < 0.05, 'he stays on the ground');
  assert.ok(Math.max(...before.map(p => p.z - p.ground)) > 3, 'the heading rule put him on the deck');
  const over = ride([at(4.8886, 52.38283), at(4.889224, 52.382565), at(4.889944, 52.38224), at(4.890375, 52.382027)], kept());
  assert.ok(Math.max(...over.map(p => p.top - p.z)) < 0.05, 'he rides on the deck');
  assert.ok(over.at(-1)!.z - over[0].z > 2, 'and climbs to it');
});

// The mouth of a cycle tunnel beside a bridge (Stationsplein, Weesp): its rim lies 0.35 m under the deck, and counted as the bridge's own level.
test('a rider coming out of a tunnel right beside a bridge goes under it', { timeout: 120_000 }, async () => {
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const surface = store.surface, at = (lng: number, lat: number) => toLocal(lng, lat) as V;
  await store.cellInput(store.cellAt(...at(5.045589, 52.311025)), 0);
  const ride = (a: V, b: V) => { const level = new RiderLevel(), l = Math.hypot(b[0] - a[0], b[1] - a[1]), dir: V = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], z: number[] = []; for (let s = 0; s < l; s += 0.25) { const x = a[0] + dir[0] * s, y = a[1] + dir[1] * s, h = level.heightFn(surface, x, y, dir, [])(x, y); level.settle(x, y, h); z.push(h); } return z; };
  const tunnel = at(5.045676, 52.311084), past = at(5.045512, 52.310973);
  for (const z of [ride(tunnel, past), ride(past, tunnel)]) assert.ok(Math.max(...z) - Math.min(...z) < 0.3, `level all the way: ${Math.min(...z).toFixed(2)} to ${Math.max(...z).toFixed(2)}`);
});

test('a way over or under the rider is not on his level; an unknown height is', () => {
  assert.equal(sameLevel(4.1, -0.3), false);
  assert.equal(sameLevel(WAY_STEP_M - 0.1, 0), true);
  assert.equal(sameLevel(4.1, null), true);
  assert.equal(sameLevel(NaN, 0), true);
});
