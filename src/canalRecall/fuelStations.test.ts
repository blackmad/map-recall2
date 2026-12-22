import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FUEL, LIVERIES, fuelStationEnricher, stationFeatures, stationParts, type FuelStationTable, type Pt } from './fuelStations.ts';

const table = JSON.parse(fs.readFileSync(new URL('../../public/data/extracts/amsterdam/fuel-stations.json', import.meta.url), 'utf8')) as FuelStationTable;
const all = Object.values(table.tiles).flat();
const local = (ring: readonly Pt[]): Pt[] => ring.map(p => [(p[0] - ring[0][0]) * 111_320 * Math.cos((ring[0][1] * Math.PI) / 180), (p[1] - ring[0][1]) * 111_320]);

test('the Esso at Marnixstraat has a roof (feedback 06126adc)', () => {
  const near = all.filter(s => s.ring.some(p => Math.abs(p[0] - 4.87702) < 0.0004 && Math.abs(p[1] - 52.36982) < 0.0003));
  assert.equal(near.length, 1);
  assert.equal(near[0].look, 'esso');
  assert.ok(near[0].top > 5 && near[0].top < 6);
});
test('every station: room to drive under, posts and pumps under the roof, a known brand', () => {
  assert.ok(all.length >= 50, `${all.length} stations`);
  for (const s of all) {
    const parts = stationParts(local(s.ring), s.top, s.look), roof = parts.find(p => p.kind === 'roof')!, posts = parts.filter(p => p.kind === 'post');
    assert.ok(LIVERIES[s.look], s.look);
    assert.ok(roof.from >= FUEL.minClearM - FUEL.ceilingM, `${s.id}: ${roof.from} m`);
    assert.ok(posts.length >= 1, `${s.id} has no posts`);
    assert.ok(posts.every(p => p.to >= roof.from), 'posts reach the roof');
    assert.ok(parts.filter(p => p.kind === 'pump').length >= 2, `${s.id} has no pumps`);
    const b = parts.filter(p => p.kind === 'band');
    assert.equal(b[0].to, roof.to); assert.ok(b.at(-1)!.from > roof.from, 'the ceiling is not the lowest band');
    assert.ok(parts.filter(p => p.kind === 'island').length <= FUEL.maxIslands);
  }
});
test('a small roof stands on one row, a wide one on more; a notch gets no post', () => {
  const rect = (l: number, w: number): Pt[] => [[0, 0], [l, 0], [l, w], [0, w]], rows = (r: Pt[]) => new Set(stationParts(r, 5, 'bp').filter(p => p.kind === 'post').map(p => p.ring[0][1].toFixed(1))).size;
  assert.equal(rows(rect(16, 6)), 1);
  assert.equal(rows(rect(24, 16)), 2);
  const ell: Pt[] = [[0, 0], [24, 0], [24, 8], [12, 8], [12, 16], [0, 16]];
  assert.ok(stationParts(ell, 5, 'bp').filter(p => p.kind === 'post').every(p => !(p.ring[0][0] > 12 && p.ring[0][1] > 8)));
});
test('the enricher adds the stations of its own tile only, and takes out the block a roof replaces', async () => {
  const [tile, list] = Object.entries(table.tiles).find(([, l]) => l.some(s => s.replaces))!, [x, y] = tile.split('/').map(Number), enrich = fuelStationEnricher('/x', async () => table);
  const gone = list.find(s => s.replaces)!.replaces![0], features = [{ properties: { id: gone }, geometry: null }, { properties: { id: 'house' }, geometry: null }];
  ((await enrich({ z: 14, x, y }, new AbortController().signal)) as (f: unknown[]) => void)(features);
  assert.ok(!features.some(f => f.properties.id === gone) && features.some(f => f.properties.id === 'house'));
  assert.equal(features.length, 1 + list.reduce((n, s) => n + stationFeatures(s).length, 0));
  assert.equal(await enrich({ z: 14, x: 1, y: 1 }, new AbortController().signal), undefined);
});
