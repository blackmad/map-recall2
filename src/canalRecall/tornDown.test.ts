import assert from 'node:assert/strict';
import test from 'node:test';
import { fateOf, registerIdOf } from './tornDown.js';

test('what stands where a torn-down building stood decides whether it goes', () => {
  assert.equal(fateOf([]), 'empty');
  assert.equal(fateOf([{ id: 'neighbour', status: 'Pand in gebruik', share: 0.04, drawn: true }]), 'empty');
  assert.equal(fateOf([{ id: 'new', status: 'Bouw gestart', share: 0.98, drawn: true }]), 'drawn-twice');
  assert.equal(fateOf([{ id: 'new', status: 'Bouw gestart', share: 0.75, drawn: false }]), 'building-site');
  assert.equal(fateOf([{ id: 'new', status: 'Pand in gebruik', share: 0.83, drawn: false }, { id: 'n', status: 'Pand in gebruik', share: 0.02, drawn: true }]), 'held');
});

test('a piece of a building names its building', () => {
  assert.equal(registerIdOf('NL.IMBAG.Pand.0363100012255036'), '0363100012255036');
  assert.equal(registerIdOf('part:NL.IMBAG.Pand.0363100012255036:0a'), '0363100012255036');
  assert.equal(registerIdOf('passage:w1234:0'), null);
});
