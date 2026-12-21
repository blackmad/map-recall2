// Lane viaduct-layers: a ground way crossing UNDER a bridge way is what the viaduct spans, so the survey's
// ground road beneath it no longer blocks its dry deck (groundStore dryDeckUnder, default on with
// dryWayDecks). Pinned on the A10 × Henk Sneevlietweg crossing: the HSW ways are bridge=yes layer=1 over the
// at-grade A10 (no bridge tag); the old roadBelow gate refused them because the A10's ground carriage
// polygons lie under the way.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, groundWayLines, toLocal } from './groundStore.ts';

const ROOT = 'public/data/extracts/amsterdam';
const readExtract = async (path: string) => {
  const file = join(ROOT, path);
  if (!existsSync(file)) throw new Error(`${path}: missing`);
  const bytes = readFileSync(file);
  return new Uint8Array(bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes);
};

/** The A10 × Henk Sneevlietweg crossing and the cells whose planning covers it. */
const LNG = 4.8409, LAT = 52.3456;
const HSW_WAYS = ['OSM200183552', 'OSM32011079'];

async function prepareCrossing(options: ConstructorParameters<typeof GroundStore>[1]) {
  const store = new GroundStore(readExtract, options);
  await store.init();
  const [x, y] = toLocal(LNG, LAT);
  const keys = new Set<string>();
  for (const k of [store.cellAt(x, y), ...GroundStore.neighbours(store.cellAt(x, y))]) keys.add(k);
  for (const k of [...keys].sort()) if (store.covers(k)) await store.prepareCell(k);
  return store;
}

describe('groundWayLines (lane viaduct-layers)', () => {
  it('selects ground-level road ways only, bbox-filtered', async () => {
    const store = new GroundStore(readExtract, {});
    await store.init();
    const [x, y] = toLocal(LNG, LAT);
    const key = store.cellAt(x, y);
    const osms = await Promise.all([key, ...GroundStore.neighbours(key)].map(k => store.osmCell(k)));
    const all = groundWayLines(osms);
    assert.ok(all.length > 0, 'ground ways around the crossing');
    // The A10 main line (unTagged, no bridge) is in; the HSW bridge ways are not.
    const near = groundWayLines(osms, [x - 60, y - 60, x + 60, y + 60]);
    assert.ok(near.length > 0 && near.length < all.length, 'bbox filter narrows the selection');
    for (const line of near) {
      // The filter keeps ways whose bbox intersects the box (a long way through it may run on far past).
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [px, py] of line) { x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py); }
      assert.ok(x1 >= x - 60 && x0 <= x + 60 && y1 >= y - 60 && y0 <= y + 60, 'kept lines intersect the box');
    }
  });
});

describe('dry deck under-pass relaxation (A10 × Henk Sneevlietweg)', () => {
  it('default build: no dry decks (byte-identical without dryWayDecks)', async () => {
    const store = await prepareCrossing({ roads: true });
    for (const id of HSW_WAYS) assert.ok(!store.surface.decks.some(d => d.profile.id === id), `${id} has no deck by default`);
  });

  it('old gate (dryDeckUnder false): the A10 ground road beneath still blocks the HSW ways', async () => {
    const store = await prepareCrossing({ roads: true, dryWayDecks: true, dryDeckUnder: false });
    for (const id of HSW_WAYS) assert.ok(!store.surface.decks.some(d => d.profile.id === id), `${id} refused by the old gate`);
  });

  it('with the relaxation the HSW viaduct ways get dry decks and the surface lifts over the A10', async () => {
    const store = await prepareCrossing({ roads: true, dryWayDecks: true });
    for (const id of HSW_WAYS) {
      const d = store.surface.decks.find(q => q.profile.id === id);
      assert.ok(d, `${id} has a dry deck`);
      assert.equal(d!.profile.family, 'dry-way-deck');
      assert.ok(d!.profile.deck[1] - d!.profile.deck[0] > 10, `${id} deck spans the crossing (${(d!.profile.deck[1] - d!.profile.deck[0]).toFixed(1)} m)`);
    }
    // Over the A10 carriageway the riding surface now stands on the deck chord, not in the DTM sag.
    const [x, y] = toLocal(4.84090, 52.34557);
    const lift = store.surface.height(x, y) - store.surface.ground(x, y);
    assert.ok(lift > 1, `surface lifts over the A10 under the HSW viaduct (got ${lift.toFixed(2)} m)`);
  });
});
