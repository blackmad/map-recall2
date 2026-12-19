// What furnishes a bespoke front's room (lane 2d-m): baked faces, the live tenant, the logo's brand, the photo's category.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {decideBespokeRoom, type BespokeRoomInput} from './bespokeRoomPlan.ts';

const base = (x: Partial<BespokeRoomInput>): BespokeRoomInput => ({shopfront: {}, bakedRooms: false, live: null, liveNames: [], names: [], ...x});

test('a protected name or a temporary front takes no room', () => {
  assert.equal(decideBespokeRoom(base({names: ['Rijksmuseum'], live: {template: 'clothes', word: 'X'}})).room, null);
  assert.equal(decideBespokeRoom(base({shopfront: {evidence: 'hoarding over the ground floor'}, live: {template: 'clothes', word: 'X'}})).room, null);
});

test('a baked face takes its display rooms\' archetype', () => {
  const d = decideBespokeRoom(base({bakedRooms: true, groundFloor: {category: 'shop=shoes', name: 'Bally'}}));
  assert.equal(d.room?.source, 'baked');
  assert.equal(d.room?.name, 'Bally');
});

test('the live tenant furnishes when the logo names it, under its own or another spelling', () => {
  const live = decideBespokeRoom(base({live: {template: 'optician', word: 'Pearle'}, liveNames: ['Pearle'], shopfront: {sign: {text: 'Pearle'}} as any}));
  assert.deepEqual([live.room?.source, live.room?.name], ['live', 'Pearle']);
  const alias = decideBespokeRoom(base({live: {template: 'clothes', word: 'Pauw'}, liveNames: ['Pauw'], shopfront: {sign: {text: 'PAUW MANNEN'}} as any}));
  assert.deepEqual([alias.room?.source, alias.room?.name], ['alias', 'PAUW MANNEN']);
  const brand = decideBespokeRoom(base({live: {template: 'clothes', word: 'Louis Vuitton'}, liveNames: ['Louis Vuitton']}));
  assert.equal(brand.room?.arch, 'luggage');
});

test('a logo that is not the live tenant: its brand type, else the photo category with the logo, never an invented name', () => {
  const jeweller = decideBespokeRoom(base({live: {template: 'clothes', word: 'Other'}, liveNames: ['Other'], shopfront: {sign: {text: 'CARTIER'}} as any}));
  assert.deepEqual([jeweller.room?.arch, jeweller.room?.source, jeweller.room?.name], ['jeweller', 'brand', 'CARTIER']);
  const category = decideBespokeRoom(base({groundFloor: {category: 'amenity=restaurant'}, shopfront: {sign: {text: 'Ai Asian Food'}} as any}));
  assert.deepEqual([category.room?.source, category.room?.name], ['category', 'Ai Asian Food']);
  const unnamed = decideBespokeRoom(base({groundFloor: {category: 'shop'}}));
  assert.equal(unnamed.room?.name, undefined);
  assert.equal(decideBespokeRoom(base({})).room, null, 'nothing on record');
});
