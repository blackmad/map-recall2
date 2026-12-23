// Cmd-K over the published extract: every building the game models and every shopfront with a name on it can be found
// (David 2026-12-22, "why no condomeria?": 486 of 918 landmark models, 587 of 613 other models and 5,453 of 13,052 named
// fronts could not). A new model or shop that the search misses fails here.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildSearchPlaces, SEARCH_PLACES, searchPlacesText } from '../../../scripts/search/build-search-places.ts';
import type { ShopIndexFile } from '../shopDirectory/format.ts';
import { mergeManualPoiFeatures } from './manualPoiCatalog.ts';
import { buildPlaceIndex, metersApart, normalizeName, placesFromSources, searchPlaces, type ClickPoiRowLike, type SearchPlace } from './placeSearch.ts';
import { buildRouteDestinationPool } from './routeDestinationPool.ts';
import { businessesNotIn, cataloguePlaces, currentBusinesses, shopPlaces, splitName, type SearchPlacesFile, type TenantTable } from './searchCatalogue.ts';

const read = <T>(name: string): T => JSON.parse(readFileSync(`public/data/extracts/amsterdam/${name}`, 'utf8')) as T;
const file = read<SearchPlacesFile>('search-places.json');
const shops = shopPlaces(read<ShopIndexFile>('shops/index.json'));
// As placeJump.ts `currentIndex` puts it together.
const landmarks = buildRouteDestinationPool(mergeManualPoiFeatures(read('landmarks.json'), 'amsterdam'), [],
  { center: { lat: 52.372851, lng: 4.8936 }, maxKmFromCentre: 4, cityId: 'amsterdam' }).pois;
const mapped = currentBusinesses(read<{ points: ClickPoiRowLike[] }>('click-poi-info.json').points, read<TenantTable>('shop-templates.json'));
const businesses = businessesNotIn(mapped, shops);
const buildings = cataloguePlaces(file, new Set(landmarks.map(poi => poi.landmarkId ?? '').filter(Boolean)));
const index = buildPlaceIndex(placesFromSources({ landmarks, businesses, buildings, shops }));

/** Items no result of their own name stands within `metres` of; each name is searched once, without typos. */
function unfound(items: readonly { name: string; lat: number; lng: number }[], metres: number): string[] {
  const byName = new Map<string, (typeof items)[number][]>();
  for (const item of items) {
    const name = normalizeName(item.name);
    (byName.get(name) ?? byName.set(name, []).get(name)!).push(item);
  }
  return [...byName].flatMap(([name, same]) => {
    if (!name) return [];
    const hits: SearchPlace[] = searchPlaces(index, name, 5000, null, false);
    return same.filter(item => !hits.some(hit => metersApart(hit, item) < metres)).map(item => item.name);
  });
}

test('search-places.json holds every model in the game: npm run build:search-places after adding one', () => {
  assert.ok(readFileSync(SEARCH_PLACES, 'utf8') === searchPlacesText(buildSearchPlaces()), 'search-places.json is stale: npm run build:search-places');
});

test('every modelled building, park and square is found by its name', () => {
  const items = file.places.map(([, full, lat, lng]) => ({ name: splitName(full).name, lat, lng }));
  assert.ok(items.length > 2000, `${items.length} places`);
  assert.deepEqual(unfound(items, 400), []);
});

// The shop list keeps up with the drawn fronts by its own check (check:shops-directory).
test('every business on a front, and every other mapped one, is found by its name', () => {
  assert.ok(shops.length > 11_000, `${shops.length} shops`);
  // A front that carries a landmark's name is listed as the landmark, up to 150 m off (placeSearch.ts samePlace).
  assert.deepEqual(unfound(shops, 150), []);
  assert.deepEqual(unfound(mapped.map(([, name, lng, lat]) => ({ name, lng, lat })), 150), []);
});

test('the Condomerie is found as David typed it, once, at its address', () => {
  for (const query of ['condomerie', 'condomeria', 'condom', 'comdomerie']) {
    const [first, ...rest] = searchPlaces(index, query, 8, { lat: 52.3731, lng: 4.8926 });
    assert.deepEqual([first?.name, first?.address], ['Condomerie', 'Warmoesstraat 141'], query);
    assert.ok(!rest.some(place => place.name === 'Condomerie'), `${query}: listed once`);
  }
});

test('a shop is found by its other names and by its trade (David 2026-12-23)', () => {
  const top = (query: string, n = 8) => searchPlaces(index, query, n).map(place => `${place.name}, ${place.address ?? ''}`);
  for (const query of ['the plug', 'plug', 'de plug']) assert.ok(top(query).includes('De Plug, Ruysdaelkade 105'), `${query}: ${top(query)}`);
  for (const query of ['the string', 'string guitar']) assert.equal(top(query)[0], 'The String, Van der Helstplein 11', query);
  for (const query of ['Muziekhandel Sacksioni', 'sacksioni', 'guitar shop sacksioni']) assert.equal(top(query)[0], 'Sacksioni Guitarshop, Ruysdaelstraat 7', query);
  for (const query of ['guitar', 'gitaar', 'guitar shop', 'muziekwinkel']) {
    const found = top(query, 60);
    for (const shop of ['De Plug', 'The String', 'Sacksioni Guitarshop']) assert.ok(found.some(row => row.startsWith(shop)), `${query}: ${shop}`);
  }
  const missed = shops.flatMap(shop => (shop.aliases ?? []).filter(alias => !searchPlaces(index, alias, 5000, null, false).some(hit => metersApart(hit, shop) < 150)).map(alias => `${shop.name}: ${alias}`));
  assert.deepEqual(missed.slice(0, 20), [], `${missed.length} other names do not find their shop`);
});
