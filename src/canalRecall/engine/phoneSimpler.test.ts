import assert from 'node:assert/strict';
import test from 'node:test';
import { PLAIN_HOUSES_M, plainHousesM, simplerParts } from './phoneSimpler';

test('simplerParts: plain far houses and simpler paving on a phone, nothing elsewhere; ?simpler decides over the screen', () => {
  assert.deepEqual([...simplerParts('', true)], ['ground', 'houses']);
  assert.equal(simplerParts('', false).size, 0);
  for (const off of ['?simpler=0', '?simpler=off']) assert.equal(simplerParts(off, true).size, 0, off);
  assert.deepEqual([...simplerParts('?a=b&simpler=1', false)], ['ground', 'houses']);
  assert.deepEqual([...simplerParts('?simpler=houses', false)], ['houses']);
  assert.deepEqual([...simplerParts('?simpler=houses%2Cground', false)], ['ground', 'houses']);
});

test('plain houses: from 600 m on a phone, any distance with the sweep', () => {
  assert.equal(plainHousesM('', true), PLAIN_HOUSES_M);
  assert.equal(plainHousesM('', false), null);
  assert.equal(plainHousesM('?simpler=ground', true), null);
  assert.equal(plainHousesM('?plainHouses=400', true), 400);
  assert.equal(plainHousesM('?plainHouses=0', true), null);
});
