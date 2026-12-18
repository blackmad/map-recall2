// Cmd-K over the published Amsterdam extract (feedback 8cdb8afb "why doesn't cmd-k find Vijzelgracht", 82fa59f3
// "male female" = the Erotica sculpture by Erwin de Vries on the Jan Tooropstraat): every name resolves. Its own file so
// node --test runs it beside placeSearch.test.ts (about 20 s: 16k searches over a 20k-entry index).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { loadRoutingFeatures } from '../../../scripts/lib/routingFeatures.ts';
import {
  buildPlaceIndex, namedLinePlaces, normalizeName, placesFromSources, searchPlaces,
  type ArtPointLike, type BoundaryRecord, type ClickPoiRowLike, type NamedLine,
} from './placeSearch.ts';

// The published Amsterdam extract: every named street and canal, every landmark, business, artwork and area resolves.
test('every street name in the extract and every named POI resolves in Cmd-K', async () => {
  const dir = 'public/data/extracts/amsterdam';
  const read = async <T>(name: string) => JSON.parse(await readFile(`${dir}/${name}`, 'utf8')) as T;
  const routing = await loadRoutingFeatures<NamedLine>();
  const waterFeatures = await read<NamedLine[]>('water.json');
  const landmarks = (await read<Array<{ id: string; name: string; center: [number, number] }>>('landmarks.json'))
    .map(l => ({ id: l.id, name: l.name, lat: l.center[0], lng: l.center[1] }));
  const businesses = (await read<{ points: ClickPoiRowLike[] }>('click-poi-info.json')).points;
  const art = (await read<{ points: ArtPointLike[] }>('street-art.json')).points;
  const boundaries = await read<BoundaryRecord[]>('boundaries.json');
  const index = buildPlaceIndex(placesFromSources({
    landmarks, businesses, art, boundaries,
    streets: namedLinePlaces(routing, 'street'), water: namedLinePlaces(waterFeatures, 'water'),
  }));
  // Named regressions: Vijzelgracht (8cdb8afb) lands on the Vijzelgracht; Erotica (82fa59f3) by name and artist.
  const vijzel = searchPlaces(index, 'Vijzelgracht')[0];
  assert.equal(vijzel?.name, 'Vijzelgracht');
  assert.ok(Math.abs(vijzel.lat - 52.3610) < 0.004 && Math.abs(vijzel.lng - 4.8912) < 0.004, `Vijzelgracht at ${vijzel.lat},${vijzel.lng}`);
  assert.equal(searchPlaces(index, 'erotica')[0]?.name, 'Erotica');
  assert.ok(searchPlaces(index, 'erwin de vries').some(p => p.name === 'Erotica'));

  const AREA_KINDS = new Set(['neighbourhood', 'neighborhood', 'quarter', 'suburb', 'district', 'borough', 'island']);
  const expected = new Set<string>([
    ...routing.map(f => f.name ?? ''), ...waterFeatures.map(f => f.name ?? ''), ...landmarks.map(l => l.name),
    ...businesses.map(b => b[1]), ...art.map(a => a.name),
    ...boundaries.filter(b => b.name && AREA_KINDS.has(String(b.kind)) && b.geometry?.length).map(b => b.name!),
  ].filter(name => normalizeName(name)));
  const missing = [...expected].filter(name => !searchPlaces(index, name).some(p => normalizeName(p.name) === normalizeName(name)));
  assert.deepEqual(missing.slice(0, 20), [], `${missing.length} of ${expected.size} names do not resolve`);
  assert.ok(expected.size > 15_000, `the check covers the city (${expected.size} names)`);
});

// Feedback 2026-12-18 (David: "why can't I find LJG or reform jewish congregation in cmd-k?"): the extract names the
// Zuidelijke Wandelweg synagogue only "LJG", so Cmd-K also takes its Wikipedia title, its model's name and researched aliases.
test('the LJG synagogue is found by its full name, its model name and "reform synagogue"', async () => {
  const { mergeManualPoiFeatures } = await import('./manualPoiCatalog.ts');
  const { buildRouteDestinationPool } = await import('./routeDestinationPool.ts');
  const raw = JSON.parse(await readFile('public/data/extracts/amsterdam/landmarks.json', 'utf8'));
  const pool = buildRouteDestinationPool(mergeManualPoiFeatures(raw, 'amsterdam'), [],
    { center: { lat: 52.372851, lng: 4.8936 }, maxKmFromCentre: 4, cityId: 'amsterdam' } as never);
  const index = buildPlaceIndex(placesFromSources({ landmarks: pool.pois }));
  for (const q of ['LJG', 'Liberaal Joodse Gemeente', 'LJG Synagogue', 'reform synagogue', 'reform jewish congregation', 'liberal jewish']) {
    assert.ok(searchPlaces(index, q).some(p => p.id === 'lm:lm-extract_landmarks_1186428295'), q);
  }
});

// The generated alias file (scripts/search/build-search-aliases.ts: OSM name tags + Wikidata labels/aliases) feeds Cmd-K.
test('search-aliases.json names find their landmarks', async () => {
  const { withFileAliases, mergeAliasLists } = await import('./searchAliases.ts');
  assert.deepEqual(mergeAliasLists('LJG', ['ljg', 'LJG Synagogue', ' '], ['LJG synagogue', 'Liberaal Joodse Gemeente']), ['LJG Synagogue', 'Liberaal Joodse Gemeente']);
  const file = JSON.parse(await readFile('public/data/extracts/amsterdam/search-aliases.json', 'utf8'));
  const raw = JSON.parse(await readFile('public/data/extracts/amsterdam/landmarks.json', 'utf8')) as Array<{ id: string; name: string; center: [number, number] }>;
  const pois = raw.map(l => ({ id: `lm-${l.id}`, landmarkId: l.id, name: l.name, lat: l.center[0], lng: l.center[1] }));
  const index = buildPlaceIndex(placesFromSources({ landmarks: withFileAliases(pois, file) }));
  let checked = 0;
  for (const [landmarkId, aliases] of Object.entries(file.aliases as Record<string, string[]>)) {
    if (!pois.some(p => p.landmarkId === landmarkId)) continue;
    for (const alias of aliases) {
      assert.ok(searchPlaces(index, alias, 50).some(p => p.id === `lm:lm-${landmarkId}`), `${landmarkId}: ${alias}`);
      checked++;
    }
  }
  assert.ok(checked > 100, `only ${checked} aliases checked`);
});
