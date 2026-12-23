import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildPlaceIndex, namedLinePlaces, namesAllowed, normalizeName, placesFromSources, prefixTypos, ringCentroid, searchPlaces,
} from './placeSearch.ts';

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
  const albert = searchPlaces(index, 'albert')[0];
  assert.deepEqual([albert.detail, albert.address], ['a supermarket', 'Westerstraat 1']);
});

test('centroid of a square ring is its middle', () => {
  const c = ringCentroid([[0, 0], [0, 2], [2, 2], [2, 0]])!;
  assert.deepEqual([c.lat, c.lng], [1, 1]);
});

test('chain businesses at distinct locations are all kept, while same-spot duplicates fold', () => {
  const chains = buildPlaceIndex(placesFromSources({
    businesses: [
      ['n1', 'The Breakfast Club', 4.891244, 52.351118, 'food', 'a restaurant', 'Cornelis Troostplein 4-H'],
      ['n2', 'The Breakfast Club', 4.882913, 52.384580, 'food', 'a restaurant', 'Haarlemmerplein 31-H'],
      ['n3', 'The Breakfast Club', 4.867425, 52.367554, 'food', 'a restaurant', 'Bellamystraat 2-H'],
      // Same spot (< 50 m) as n3: should fold.
      ['w3', 'The Breakfast Club', 4.867440, 52.367560, 'food', 'a restaurant', 'Bellamystraat 2-H'],
    ],
  }));
  const hits = searchPlaces(chains, 'breakfast club');
  assert.equal(hits.length, 3);
  assert.deepEqual(hits.map(h => h.address), [
    'Cornelis Troostplein 4-H',
    'Haarlemmerplein 31-H',
    'Bellamystraat 2-H',
  ]);
});

// ---- Streets, canals and artworks (feedback 8cdb8afb, 82fa59f3, 2026-12-17) ----

test('same-name ways cluster into one street per place, standing on its longest way', () => {
  const places = namedLinePlaces([
    { name: 'Kerkstraat', path: [[52.3650, 4.8850], [52.3660, 4.8900]] },
    { name: 'Kerkstraat', path: [[52.3661, 4.8901], [52.3662, 4.8910]] },
    // A second Kerkstraat 10 km away is its own place.
    { name: 'Kerkstraat', path: [[52.30, 5.04], [52.301, 5.041]] },
    { name: '', path: [[52.36, 4.88], [52.37, 4.88]] },
  ], 'street');
  assert.equal(places.length, 2);
  assert.ok(Math.abs(places[0].lat - 52.3655) < 1e-4 && Math.abs(places[0].lng - 4.8875) < 1e-4, 'the middle of the longest way');
  assert.equal(places[0].kind, 'street');
});

test('street and canal names are listed outside a quiz ride only', () => {
  assert.equal(namesAllowed({ freeRide: true, state: 4 }), true, 'Free Ride');
  assert.equal(namesAllowed({ freeRide: false, state: 0 }), true, 'the menu');
  assert.equal(namesAllowed({ freeRide: false, state: 4 }), false, 'a quiz ride');
  assert.equal(namesAllowed({ freeRide: false, state: 6 }), false, 'a paused quiz ride');
});

test('an artwork is found by its name, its title and its artist', () => {
  const art = buildPlaceIndex(placesFromSources({
    art: [{ id: 'n2614500498', name: 'Erotica', lat: 52.368958, lng: 4.837588, k: 'sculpture', a: 'Erwin de Vries', y: '1973', t: 'Erotica (Erwin de Vries)' }],
  }));
  assert.equal(searchPlaces(art, 'erotica')[0].kind, 'art');
  assert.equal(searchPlaces(art, 'erwin de vries')[0].name, 'Erotica');
  assert.equal(searchPlaces(art, 'erotica')[0].detail, 'sculpture · Erwin de Vries, 1973');
});

// Named regression (David 2026-12-18, "blokker still not in cmd-k?"): the click-POI businesses skip housewares and
// chemists, so the Blokker shops were missing and only the Blokker pub and Blokkerstraat came up.
test('chain shops are searchable, the nearest first (Blokker)', async () => {
  const { readFileSync } = await import('node:fs');
  const { shopPlaces } = await import('./searchCatalogue');
  const shops = shopPlaces(JSON.parse(readFileSync('public/data/extracts/amsterdam/shops/index.json', 'utf8')));
  assert.ok(shops.filter(p => p.name === 'Blokker').length >= 5, 'Blokker shops in the index');
  assert.ok(shops.some(p => p.name === 'Kruidvat') && shops.some(p => p.name === 'Etos'), 'template chains are named');
  const index = buildPlaceIndex(placesFromSources({ shops }));
  const rozengracht = { lat: 52.3741, lng: 4.8833 }, zuidoost = { lat: 52.3125, lng: 4.9720 };
  const atCentre = searchPlaces(index, 'blokker', 8, rozengracht), atZuidoost = searchPlaces(index, 'blokker', 8, zuidoost);
  assert.equal(atCentre[0].name, 'Blokker');
  const d = (p: { lat: number; lng: number }, q: { lat: number; lng: number }) => Math.hypot(p.lat - q.lat, (p.lng - q.lng) * 0.61);
  assert.ok(d(atCentre[0], rozengracht) < d(atCentre[1], rozengracht), 'nearest first');
  assert.notDeepEqual(atCentre[0], atZuidoost[0], 'the first Blokker follows the rider');
});

// ---- Typos, spacing, branches and addresses (David 2026-12-22, "why no condomeria?") ----

test('a wrong, missing, extra or swapped letter is one typo, also half typed', () => {
  assert.equal(prefixTypos('condomeria', 'condomerie', 2), 1);
  assert.equal(prefixTypos('rijksmusuem', 'rijksmuseum', 2), 1);
  assert.equal(prefixTypos('rijksmusu', 'rijksmuseum', 2), 1);
  assert.equal(prefixTypos('smale', 'smalle', 1), 1);
  assert.equal(prefixTypos('blokker', 'condomerie', 2), 3);
});

const shopsIndex = buildPlaceIndex(placesFromSources({
  landmarks: [{ id: 'c', name: 'Central Station', lat: 52.3791, lng: 4.9003, aliases: ['Centraal Station'] }],
  businesses: [
    ['a', "'t Smalle", 4.884, 52.376, 'food', 'a bar', 'Egelantiersgracht 12', ''],
    ['b', 'Albert Heijn', 4.89, 52.37, 'shop', 'a supermarket', 'Westerstraat 1', ''],
    ['b2', 'Albert Heijn', 4.88, 52.37, 'shop', 'a supermarket', 'Marnixstraat 1', ''],
    ['b3', 'Albert Heijn', 4.87, 52.37, 'shop', 'a supermarket', 'Kinkerstraat 1', ''],
    ['b4', 'Albert Heijn', 4.86, 52.37, 'shop', 'a supermarket', 'Jan Evertsenstraat 1', ''],
    ['d', 'Albertine Mode', 4.80, 52.37, 'shop', 'a clothing shop', '', ''],
    ['e', 'H&M', 4.893, 52.373, 'shop', 'a clothing shop', 'Dam 4', ''],
    ['f', 'Centraal Station', 4.8995, 52.3789, 'shop', 'a kiosk', '', ''],
  ],
}));

test('small typos, spacing and an added trade word still find the place', () => {
  for (const [query, name] of [['albret heijn', 'Albert Heijn'], ['albertheijn', 'Albert Heijn'], ['hm', 'H&M'], ['cafe t smale', "'t Smalle"], ['café t smalle', "'t Smalle"]]) {
    assert.equal(searchPlaces(shopsIndex, query)[0]?.name, name, query);
  }
});

test('a chain typed in full lists its branches nearest first; half typed, three of them and then the other names', () => {
  const near = { lat: 52.37, lng: 4.86 };
  assert.deepEqual(searchPlaces(shopsIndex, 'albert heijn', 8, near).map(p => p.address), ['Jan Evertsenstraat 1', 'Kinkerstraat 1', 'Marnixstraat 1', 'Westerstraat 1']);
  assert.deepEqual(searchPlaces(shopsIndex, 'albert', 4, near).map(p => p.name), ['Albert Heijn', 'Albert Heijn', 'Albert Heijn', 'Albertine Mode']);
});

test('a landmark comes first by any of its whole names', () => {
  assert.equal(searchPlaces(shopsIndex, 'centraal station')[0].name, 'Central Station');
});

test('a quiz ride neither shows nor matches an address', () => {
  const quiz = buildPlaceIndex(placesFromSources({ addresses: false, businesses: [['b', 'Albert Heijn', 4.89, 52.37, 'shop', 'a supermarket', 'Westerstraat 1', '']] }));
  assert.equal(searchPlaces(quiz, 'westerstraat').length, 0);
  assert.equal(searchPlaces(quiz, 'albert heijn')[0].address, undefined);
});

test('an artwork on both the map and the street-art list is one answer, with its maker', () => {
  const both = buildPlaceIndex(placesFromSources({
    businesses: [['n9', 'Faun with guitar', 4.88, 52.35, 'other', 'an artwork', '', ''], ['n10', 'Faun with guitar', 4.93, 52.35, 'other', 'an artwork', '', '']],
    art: [{ id: 'a1', name: 'Faun with Guitar', lat: 52.35, lng: 4.8801, k: 'statue', a: 'Hildo Krop', y: '1927' }],
  }));
  const found = searchPlaces(both, 'faun');
  // The second pin is another spot, 3 km away: it stays.
  assert.deepEqual(found.map(place => place.kind).sort(), ['art', 'business']);
});
