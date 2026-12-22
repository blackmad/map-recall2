import assert from 'node:assert/strict';
import test from 'node:test';
import { businessesNotIn, cataloguePlaces, currentBusinesses, shopPlaces, type SearchPlacesFile } from './searchCatalogue.ts';

const file: SearchPlacesFile = { version: 1, places: [
  ['condomerie', 'Condomerie, Warmoesstraat 141', 52.37364, 4.89601, 'l'],
  ['oude-kerk', 'Oude Kerk', 52.3743, 4.8981, 'l', ['extract_1']],
  ['kinker', 'Kinkerstraat 182–184', 52.36617, 4.86761, 'l'],
  ['blok', 'Van Woustraat 16–20', 52.35686, 4.89955, 'b'],
  ['vondel', 'Vondelpark', 52.358, 4.868, 'p'], ['dam', 'Dam', 52.3731, 4.8926, 's'],
] };

test('a model lists by its name with its address beside it, unless the landmark pool already has it', () => {
  const places = cataloguePlaces(file, new Set(['extract_1']));
  assert.deepEqual(places.map(p => p.name), ['Condomerie', 'Kinkerstraat 182–184', 'Van Woustraat 16–20', 'Vondelpark', 'Dam']);
  assert.equal(places[0].address, 'Warmoesstraat 141');
});

test('a quiz ride lists no name that says a street or a square', () => {
  assert.deepEqual(cataloguePlaces(file, new Set(), false).map(p => p.name), ['Condomerie', 'Oude Kerk', 'Vondelpark']);
});

const shops = shopPlaces({ rows: [
  ['0363100012171794', 'Condomerie', 'an erotic shop', 'Warmoesstraat 141', 4.895828, 52.373706, 314],
  ['0363100012182863', 'Bar Babar', 'a bar', '', 4.899261, 52.361577, -1, ['Cuban Cigars']],
] });

test('a shop stands on its wall, with its address and front when known', () => {
  assert.deepEqual([shops[0].name, shops[0].address, shops[0].facing], ['Condomerie', 'Warmoesstraat 141', 314]);
  assert.ok(!('facing' in shops[1]) && !('address' in shops[1]));
});

test('a mapped business is dropped when its front has a new tenant, or when the shop list has it', () => {
  const rows = [['1', 'Old Name', 4.88, 52.37, 'food', 'a bar', ''], ['2', 'Cuban Cigars', 4.8993, 52.3616, 'food', 'a bar', ''], ['3', 'Hotel Babar', 4.8993, 52.3616, 'lodging', 'a hotel', '']] as const;
  const table = { buildings: { b: [1, 4.88, 52.37, 'OLD NAME'] }, stale: { b: ['deli', 4.88, 52.37, 'FRODA S'] }, staleSure: ['b'] };
  assert.deepEqual(currentBusinesses(rows, table).map(r => r[1]), ['Cuban Cigars', 'Hotel Babar']);
  assert.deepEqual(businessesNotIn(currentBusinesses(rows, table), shops).map(r => r[1]), ['Hotel Babar']);
});
