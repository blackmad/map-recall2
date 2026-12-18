// Blind sheet poses: an under pose never stands under another deck (blind v3, place 15).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { insideRing, posesFor } from './poses.ts';
import { recordPlace } from './sets.ts';
import type { CrossingRuntimeFile } from '../../src/canalRecall/ownGround/crossings.ts';

test('pin: place 15 (Vlaardingenlaan A10 slip): the rider stands under no deck, so the game spawns it on the street', () => {
  const rt = (JSON.parse(readFileSync('data/crossings/runtime.json', 'utf8')) as CrossingRuntimeFile).records;
  const rec = rt.find(r => r.id === 'vlaardingenlaan-a10-west-slip')!;
  const under = posesFor({ ...recordPlace(rec, 'pin').geometry, at: [4.840503, 52.346939] }).under;
  assert.ok(under, 'an under pose');
  const p = toLocal(under.at[0], under.at[1]) as [number, number];
  const rings = rt.filter(r => r.reviewed).flatMap(r => r.plan.decks.map(d => d.ring.map(q => toLocal(q[0], q[1]) as [number, number])));
  assert.equal(rings.some(r => insideRing(r, p)), false, `stands at ${under.at}`);
});
