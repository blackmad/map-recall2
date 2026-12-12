import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPlaceIndex, normalizeName, placesFromSources, ringCentroid, searchPlaces } from './placeSearch.ts';

const index = buildPlaceIndex(placesFromSources({
  boundaries: [
    { id: 1, name: 'Amsterdam', kind: 'municipality', geometry: [[[[52.3, 4.8], [52.4, 4.8], [52.4, 4.9]]]] },
    { id: 2, name: 'Jordaan', kind: 'neighbourhood', geometry: [[[[52.37, 4.87], [52.38, 4.87], [52.38, 4.89], [52.37, 4.89]]]] },
  ],
  landmarks: [
    { id: 'westerkerk', name: 'Westerkerk', lat: 52.3744, lng: 4.8837 },
    { id: 'hart', name: 'H’ART Museum', lat: 52.3657, lng: 4.9022 },
    { id: 'rijks', name: 'Rijksmuseum', lat: 52.36, lng: 4.886 },
  ],
  businesses: [
    ['n1', 'Café ’t Smalle', 4.884, 52.376, 'food', 'a café', 'Egelantiersgracht 12', ''],
    ['n2', 'Rijksmuseum', 4.886, 52.36, 'shop', 'a gift shop', '', ''],
    ['n3', 'Jordaan Bakery', 4.88, 52.375, 'food', 'a bakery', '', ''],
    ['n4', 'Albert Heijn', 4.89, 52.37, 'shop', 'a supermarket', 'Westerstraat 1', ''],
  ],
}));

test('names match without accents or apostrophes', () => {
  assert.equal(normalizeName('Café ’t Smalle'), 'cafe t smalle');
  assert.equal(searchPlaces(index, 'hart')[0].name, 'H’ART Museum');
  assert.equal(searchPlaces(index, 'cafe smal')[0].name, 'Café ’t Smalle');
});

test('the municipality is not a place; a neighbourhood ranks before a business of the same prefix', () => {
  assert.equal(searchPlaces(index, 'amsterdam').length, 0);
  const jordaan = searchPlaces(index, 'jorda');
  assert.deepEqual(jordaan.map(p => p.kind), ['area', 'business']);
  assert.ok(Math.abs(jordaan[0].lat - 52.375) < 0.002 && Math.abs(jordaan[0].lng - 4.88) < 0.002);
});

test('a business sharing a landmark name is folded into the landmark', () => {
  const hits = searchPlaces(index, 'rijksmuseum');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].kind, 'landmark');
});

test('a compound part finds the whole word; every token must match', () => {
  assert.equal(searchPlaces(index, 'kerk')[0].name, 'Westerkerk');
  assert.equal(searchPlaces(index, 'albert zzz').length, 0);
  assert.equal(searchPlaces(index, '').length, 0);
  assert.equal(searchPlaces(index, 'albert')[0].detail, 'a supermarket · Westerstraat 1');
});

test('centroid of a square ring is its middle', () => {
  const c = ringCentroid([[0, 0], [0, 2], [2, 2], [2, 0]])!;
  assert.deepEqual([c.lat, c.lng], [1, 1]);
});
