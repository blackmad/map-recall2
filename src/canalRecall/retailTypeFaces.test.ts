// titleCase (retailTypeFaces.ts): script boards read in title case; Dutch IJ keeps both capitals at a word's start.
// `node --import tsx --test src/canalRecall/retailTypeFaces.test.ts`
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { titleCase } from './retailTypeFaces.js';

test('titleCase keeps a word-initial IJ (4c8f913e Jan Pieter IJsje)', () => {
  assert.equal(titleCase('JAN PIETER IJSJE'), 'Jan Pieter IJsje');
  assert.equal(titleCase('IJSWINKEL IJBURG'), 'IJswinkel IJburg');
  assert.equal(titleCase('VLAAMSCH BROODHUYS'), 'Vlaamsch Broodhuys');
  // ij inside a word stays lower case (Bakkerij, Vrij).
  assert.equal(titleCase('BAKKERIJ DE VRIJE'), 'Bakkerij De Vrije');
});
