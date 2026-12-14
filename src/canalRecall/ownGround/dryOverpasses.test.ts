import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { DRY_OVERPASSES, dryOverpassFacts, dryOverpassProfile, isDryOverpass } from './dryOverpasses.ts';
import { GroundStore } from './groundStore.ts';
import { buildCell, layersAt } from './groundCell.ts';

const ROOT = 'public/data/extracts/amsterdam';
const readExtract = async (path: string) => {
  const file = join(ROOT, path);
  if (!existsSync(file)) throw new Error(`${path}: missing`);
  const bytes = readFileSync(file);
  return new Uint8Array(bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes);
};

describe('dryOverpasses (Vondelbrug BRU0200)', () => {
  it('registers BRU0200 with flat-opening brick-red facts and valid profile', () => {
    assert.equal(isDryOverpass('BRU0200'), true);
    assert.equal(isDryOverpass('BRU0001'), false);
    const facts = dryOverpassFacts('BRU0200');
    assert.ok(facts);
    assert.equal(facts.arches, 1);
    assert.deepEqual(facts.shapes, ['flat']);
    assert.equal(facts.family, 'brick-red');
    assert.equal(facts.parapet, 'brick-rail');

    const spec = DRY_OVERPASSES.find(o => o.id === 'BRU0200')!;
    const p = dryOverpassProfile(spec, () => -1.0);
    assert.equal(p.water, null);
    assert.equal(p.under?.length, 1);
    assert.equal(p.underFloorZ, -3.3);
    assert.ok(p.x.length > 100);
  });

  it('builds Vondelbrug as an elevated bridge over Vondelpark with the park passing cleanly underneath', async () => {
    const store = new GroundStore(readExtract, { roads: true });
    await store.init();
    const input = await store.cellInput('-2_-2', 0);
    const cell = buildCell(input);

    const vondel = cell.stats.bridges.decks.find(d => d.id === 'BRU0200');
    assert.ok(vondel, 'BRU0200 should be built as a measured bridge deck');
    assert.equal(vondel.arches, 1, 'single clear flat opening over Vondelpark');
    assert.equal(vondel.abutments, 2, 'two brick abutments framing the underpass');
    assert.equal(vondel.piers, 0, 'no piers blocking the Vondelpark path');
    assert.ok(vondel.railingPosts > 20, 'railings along the overpass edges');
    assert.equal(cell.stats.bridges.floating.filter(f => f.startsWith('BRU0200:')).length, 0, 'no floating ends');

    // Midspan over Vondelpark path (s = 12 m along Vondelbrug axis).
    const spec = DRY_OVERPASSES.find(o => o.id === 'BRU0200')!;
    const [ox, oy] = spec.origin, [ux, uy] = spec.axis;
    const mx = ox + ux * 12, my = oy + uy * 12;

    // Deck surface is elevated; streetHeight (park underneath) stays at Vondelpark floor (-3.3 m).
    const deckZ = store.surface.height(mx, my);
    const parkZ = store.surface.streetHeight(mx, my);
    assert.ok(deckZ > 0.05 && deckZ < 0.35, `expected elevated deck z ~0.2m, got ${deckZ}`);
    assert.ok(parkZ < -3.1 && parkZ > -3.5, `expected flat park floor z ~-3.3m, got ${parkZ}`);
    assert.ok(deckZ - parkZ > 3.2, `expected >3.2m separation between deck and park, got ${deckZ - parkZ}`);

    // Heading along the bridge stays on the deck; heading across the bridge (along Vondelpark) passes underneath.
    const alongZ = store.surface.heightForHeading(mx, my, [ux, uy]);
    const underZ = store.surface.heightForHeading(mx, my, [-uy, ux]);
    assert.ok(Math.abs(alongZ - deckZ) < 0.05, `rider along bridge should be on deck (${alongZ} vs ${deckZ})`);
    assert.ok(Math.abs(underZ - parkZ) < 0.05, `rider along park path should pass under bridge (${underZ} vs ${parkZ})`);

    // Rendered layers at midspan include both the road on top, the soffit, and the park path underneath.
    const { hits } = layersAt(cell, mx, my);
    const topRoad = hits.find(h => h.layer === 'asphalt' && h.z > 0);
    const soffit = hits.find(h => h.layer === 'deckBody' && h.z < 0 && h.z > -1.0);
    const underPark = hits.find(h => (h.layer === 'paving' || h.layer === 'parkPath') && h.z < -3.0);
    assert.ok(topRoad, 'elevated asphalt carriageway on top of Vondelbrug');
    assert.ok(soffit, 'bridge soffit under the deck');
    assert.ok(underPark, 'Vondelpark path passing cleanly underneath at -3.3m');
    assert.ok(soffit.z - underPark.z > 2.4, `expected >2.4m clear headroom under soffit, got ${soffit.z - underPark.z}`);

    // North approach over Vondelbunker (s = 55 m) does not dip into the -2.7 m DTM hole.
    const nx = ox + ux * 55, ny = oy + uy * 55;
    const approachZ = store.surface.streetHeight(nx, ny);
    assert.ok(approachZ > -0.4 && approachZ < 0.1, `north approach should be smooth ~-0.2m, got ${approachZ}`);
  });
});

describe('dryOverpasses (Haarlemmer Houttuinen viaduct BRU0095)', () => {
  it('replaces the flat fallback with a measured viaduct deck and keeps ground streets low', async () => {
    assert.equal(isDryOverpass('BRU0095'), true);
    const store = new GroundStore(readExtract, { roads: true });
    await store.init();
    const spec = DRY_OVERPASSES.find(o => o.id === 'BRU0095')!;
    const [ox, oy] = spec.origin, [ux, uy] = spec.axis;
    const key = store.cellAt(ox + ux * 150, oy + uy * 150);
    const input = await store.cellInput(key, 0);
    const cell = buildCell(input);

    assert.equal(input.flatDeckMeta?.some(m => m.id === 'BRU0095'), false, 'BRU0095 flat fallback is replaced');
    const bru = cell.stats.bridges.decks.find(d => d.id === 'BRU0095');
    assert.ok(bru, 'BRU0095 should be built as a measured bridge deck');
    assert.equal(cell.stats.bridges.floating.filter(f => f.startsWith('BRU0095:')).length, 0, 'no floating ends');

    const mx = ox + ux * 150, my = oy + uy * 150;
    const deckZ = store.surface.height(mx, my);
    const underZ = store.surface.streetHeight(mx, my);
    assert.ok(deckZ > 3.7 && deckZ < 4.2, `expected viaduct deck z ~3.9m, got ${deckZ}`);
    assert.ok(underZ < 0.5, `expected under-viaduct ground z <= 0.5m, got ${underZ}`);

    // East-quay bike underpass (s=185..190 m): overlapping OSM way-decks must not lift streetHeight above ground.
    for (const s of [185, 190]) {
      const ux_s = ox + ux * s, uy_s = oy + uy * s;
      const st = store.surface.streetHeight(ux_s, uy_s);
      assert.ok(st < 0.5, `expected east-quay underpass s=${s} streetHeight <= 0.5m, got ${st}`);
    }
  });
});
