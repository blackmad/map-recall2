import assert from 'node:assert/strict';
import test from 'node:test';
import { PLAIN_HOUSES_M, plainHousesM, simplerParts } from './phoneSimpler';

test('?simpler: nothing by default, both parts with 1, or the parts it names', () => {
  for (const off of ['', '?simpler=0', '?simpler=off', '?simpler=', '?other=1']) assert.equal(simplerParts(off).size, 0, off);
  assert.deepEqual([...simplerParts('?a=b&simpler=1')], ['ground', 'houses']);
  assert.deepEqual([...simplerParts('?simpler=houses')], ['houses']);
  assert.deepEqual([...simplerParts('?simpler=houses%2Cground')], ['ground', 'houses']);
});

test('plain houses: no distance by default, 600 m with the part, any with the sweep', () => {
  assert.equal(plainHousesM(''), null);
  assert.equal(plainHousesM('?simpler=ground'), null);
  assert.equal(plainHousesM('?simpler=houses'), PLAIN_HOUSES_M);
  assert.equal(plainHousesM('?simpler=houses&plainHouses=400'), 400);
  assert.equal(plainHousesM('?plainHouses=0&simpler=houses'), null);
});
