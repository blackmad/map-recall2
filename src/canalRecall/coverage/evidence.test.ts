import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countsAsBuilding, onlyRises, specEvidence, tally } from './evidence.js';

const photo = 'streetlevel-measured';

test('only a front with storeys and bays read from a photo is covered', () => {
  assert.equal(specEvidence({ storeys: 4, bays: 3, src: { bays: photo } }), 'front');
  assert.equal(specEvidence({ storeys: 4, wallHex: '#aa5533', src: { storeys: photo } }), 'part');
  assert.equal(specEvidence({ gable: 'bell', src: { gable: 'monument-text' } }), 'register');
  assert.equal(specEvidence({}), null);
});

test('sheds are not buildings', () => {
  assert.equal(countsAsBuilding(2.4, 80), false);
  assert.equal(countsAsBuilding(6, 12), false);
  assert.equal(countsAsBuilding(6, 40), true);
});

test('tally weighs by what riders see', () => {
  const t = tally([{ area: 'a', evidence: 'model', ride: 30 }, { area: 'a', evidence: 'register', ride: 60 }, { area: 'b', evidence: 'design', ride: 10 }]);
  assert.deepEqual(t.total, { buildings: 3, covered: 2, ride: 100, rideCovered: 40 });
  assert.deepEqual(t.areas.a, { buildings: 2, covered: 1, ride: 90, rideCovered: 30 });
});

test('the count may only rise, and a gain has to be recorded', () => {
  assert.deepEqual(onlyRises({ a: 5 }, { a: 5 }).fails, []);
  assert.equal(onlyRises({ a: 5 }, { a: 4 }).fails.length, 1);
  assert.equal(onlyRises({ a: 5 }, {}).fails.length, 1);
  assert.equal(onlyRises({ a: 5 }, { a: 6 }).fails.length, 1);
  assert.deepEqual(onlyRises({ a: 5, b: 2 }, { a: 4, b: 3 }).next, { a: 5, b: 3 });
  assert.deepEqual(onlyRises(null, { a: 1 }), { fails: [], next: { a: 1 } });
});
