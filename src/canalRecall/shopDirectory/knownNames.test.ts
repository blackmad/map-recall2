import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Listing } from './listings.ts';
import { addressFromOthers, otherNames, sameOwnWords } from './knownNames.ts';

const at = (name: string, address = '', m = 5, website = '') => ({ m, listing: { source: 'overture', name, lng: 0, lat: 0, address, website } as Listing });

test('a shop takes the other names of its own door (David 2026-12-23)', () => {
  assert.deepEqual(otherNames({ name: 'De Plug', address: 'Ruysdaelkade 105' }, [at('the Plug', 'Ruysdaelkade 105'), at('De Plug', 'Ruysdaelkade 105')]), []);
  assert.deepEqual(otherNames({ name: 'Sacksioni Guitarshop' }, [at('Muziekhandel Sacksioni', 'Ruysdaelstraat 7')]), ['Muziekhandel Sacksioni']);
  assert.equal(addressFromOthers({ name: 'Sacksioni Guitarshop' }, [at('Muziekhandel Sacksioni', 'Ruysdaelstraat 7')]), 'Ruysdaelstraat 7');
  assert.deepEqual(otherNames({ name: 'Cinetol', address: 'Tolstraat 182', website: 'https://cinetol.nl/' }, [at('Buurland', 'Tolstraat 182', 3, 'https://www.cinetol.nl/bar')]), ['Buurland']);
});

test('a neighbour keeps its name', () => {
  assert.deepEqual(otherNames({ name: 'De Plug', address: 'Ruysdaelkade 105' }, [at('The Plug West', 'Ruysdaelkade 145', 30), at('Dille', 'Ruysdaelkade 105')]), []);
  assert.deepEqual(otherNames({ name: 'Bar Centraal' }, [at('Hotel Centraal')], new Set(['hotelcentraal'])), []);
  assert.equal(sameOwnWords('Damrak Supermarket', 'Intertoys Damrak', 'Damrak 23'), false);
  assert.equal(sameOwnWords('Snackpoint Break Even', 'Coffee Break'), false);
  assert.equal(sameOwnWords('Coffee Bar', 'Coffee Store'), false);
});
