import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signWord } from './retailTemplates.js';
import { ampersandWords, possessive } from './signPunctuation.js';

test("signWord keeps '&' and the apostrophe, never ends or starts on '&'", () => {
  assert.equal(signWord('Mamas & Tapas'), 'MAMAS & TAPAS');
  assert.equal(signWord('Froda’s'), "FRODA'S");
  assert.equal(signWord('H&M'), 'H&M');
  assert.equal(signWord('Holland & Barrett'), 'HOLLAND');
  assert.equal(signWord('& Other Stories'), 'OTHER STORIES');
  assert.equal(signWord("Rock 'n' Roll"), 'ROCK N ROLL');
});

test('signPunct=0 keeps the old letters', () => {
  (globalThis as { __canalRecallSignPunct?: boolean }).__canalRecallSignPunct = false;
  try { assert.equal(signWord('Mamas & Tapas'), 'MAMAS TAPAS'); assert.equal(signWord("Froda's"), 'FRODA S'); }
  finally { delete (globalThis as { __canalRecallSignPunct?: boolean }).__canalRecallSignPunct; }
});

test('staged words get their marks back: a lone S is a possessive, an & comes from a near place', () => {
  assert.equal(possessive('CAREL S CAFETARIA'), "CAREL'S CAFETARIA");
  assert.equal(possessive('E S M PHONE'), 'E S M PHONE');
  assert.equal(possessive("CAREL'S"), "CAREL'S");
  const amp = ampersandWords([{ name: 'Mamas & Tapas', at: [4.8786, 52.3802] }]);
  assert.equal(amp('MAMAS TAPAS', [4.8787, 52.3802]), 'MAMAS & TAPAS');
  assert.equal(amp('MAMAS TAPAS', [4.89, 52.38]), 'MAMAS TAPAS', 'too far: unchanged');
  assert.equal(amp('MAMAS & TAPAS', [4.8787, 52.3802]), 'MAMAS & TAPAS', 'idempotent');
});
