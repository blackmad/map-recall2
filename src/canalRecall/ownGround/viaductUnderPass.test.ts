// Lane viaduct-layers: a ground way crossing UNDER a bridge way is what the viaduct spans, so the survey's
// ground road beneath it no longer blocks its dry deck (groundStore dryDeckUnder, default on with
// dryWayDecks). On current main the A10 × Henk Sneevlietweg crossing is already decked in the default
// build through the reviewed crossing register (registeredDecks.ts decksOverFloors: the record's side-street
// spans cover a lowered street floor, so all sibling decks draw) — pinned below so this lane never regresses
// it. The relaxation itself still matters for ?dryWayDecks=1 ways outside the register; pinned on the
// Mariahoeveweg viaduct over the motorway at Weesp (bridge=yes layer=1 over the at-grade motorway, no
// bridge tag on the motorway): the old roadBelow gate refused it because the motorway's ground carriage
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

/** The A10 × Henk Sneevlietweg crossing (registered on main) and the Mariahoeveweg motorway under-pass. */
const HSW_LNG = 4.8409, HSW_LAT = 52.3456;
const HSW_WAYS = ['OSM200183552', 'OSM32011079'];
const WEESP_LNG = 5.04722, WEESP_LAT = 52.3288;
const PIN_WAY = 'OSM1161226565'; // Mariahoeveweg, bridge=yes layer=1 over the at-grade motorway

async function prepareAt(lng: number, lat: number, options: ConstructorParameters<typeof GroundStore>[1]) {
  const store = new GroundStore(readExtract, options);
  await store.init();
  const [x, y] = toLocal(lng, lat);
  const keys = new Set<string>();
  for (const k of [store.cellAt(x, y), ...GroundStore.neighbours(store.cellAt(x, y))]) keys.add(k);
  for (const k of [...keys].sort()) if (store.covers(k)) await store.prepareCell(k);
  return store;
}

describe('groundWayLines (lane viaduct-layers)', () => {
  it('selects ground-level road ways only, bbox-filtered', async () => {
    const store = new GroundStore(readExtract, {});
    await store.init();
    const [x, y] = toLocal(HSW_LNG, HSW_LAT);
    const key = store.cellAt(x, y);
    const osms = await Promise.all([key, ...GroundStore.neighbours(key)].map(k => store.osmCell(k)));
    const all = groundWayLines(osms);
    assert.ok(all.length > 0, 'ground ways around the crossing');
    // The A10 main line (untagged, no bridge) is in; the HSW bridge ways are not.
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

describe('default build keeps the registered decks (A10 × Henk Sneevlietweg)', () => {
  it('the HSW viaduct ways draw through the crossing register, with the surface lifted over the A10', async () => {
    const store = await prepareAt(HSW_LNG, HSW_LAT, { roads: true });
    for (const id of HSW_WAYS) {
      const d = store.surface.decks.find(q => q.profile.id === id);
      assert.ok(d, `${id} has a deck by default`);
      assert.equal((d!.profile as { registered?: string }).registered, 'henk-sneevlietweg-a10-junction');
    }
    const [x, y] = toLocal(4.84090, 52.34557);
    const lift = store.surface.height(x, y) - store.surface.ground(x, y);
    assert.ok(lift > 1, `surface lifts over the A10 under the HSW viaduct (got ${lift.toFixed(2)} m)`);
  });
});

describe('dry deck under-pass relaxation (Mariahoeveweg over the motorway, Weesp)', () => {
  it('old gate (dryDeckUnder false): the motorway ground road beneath still blocks the viaduct way', async () => {
    const store = await prepareAt(WEESP_LNG, WEESP_LAT, { roads: true, dryWayDecks: true, dryDeckUnder: false });
    assert.ok(!store.surface.decks.some(d => d.profile.id === PIN_WAY), `${PIN_WAY} refused by the old gate`);
  });

  it('with the relaxation the viaduct way gets a dry deck and the surface lifts over the motorway', async () => {
    const store = await prepareAt(WEESP_LNG, WEESP_LAT, { roads: true, dryWayDecks: true });
    const d = store.surface.decks.find(q => q.profile.id === PIN_WAY);
    assert.ok(d, `${PIN_WAY} has a dry deck`);
    assert.equal(d!.profile.family, 'dry-way-deck');
    assert.ok(d!.profile.deck[1] - d!.profile.deck[0] > 10, `${PIN_WAY} deck spans the crossing (${(d!.profile.deck[1] - d!.profile.deck[0]).toFixed(1)} m)`);
    // Somewhere along the deck the riding surface stands clear of the relief (over the motorway under-pass).
    const p = d!.profile;
    let maxLift = 0;
    for (let i = 0; i < p.x.length; i++) maxLift = Math.max(maxLift, p.h[i] - store.surface.ground(p.x[i], p.y[i]));
    assert.ok(maxLift > 1, `deck stands clear of the relief somewhere along the span (max lift ${maxLift.toFixed(2)} m)`);
  });
});
