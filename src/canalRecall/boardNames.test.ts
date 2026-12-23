import assert from 'node:assert/strict';
import { test } from 'node:test';
import { betterBoard, boardName, isStagedFrom } from './boardNames.js';
import { fitWord } from './retailFront.js';
import { titleCase } from './retailTypeFaces.js';

test('a cut name gets its words, article and marks back', () => {
  const cases: Array<[string, string, string]> = [
    ['Flavours of India', 'FLAVOURS OF', 'FLAVOURS OF INDIA'],
    ["Kapsalon 't Spiegeltje", 'KAPSALON T', "KAPSALON 'T SPIEGELTJE"],
    ['Afhaalcentrum Terang Boelan', 'AFHAALCENTRUM', 'AFHAALCENTRUM TERANG BOELAN'],
    ['De Waal', 'WAAL', 'DE WAAL'],
    ['Max Eten & Drinken', 'MAX ETEN DRINKEN', 'MAX ETEN & DRINKEN'],
    ['Sunny’s Beauty Spot', 'SUNNY S BEAUTY SPOT', "SUNNY'S BEAUTY SPOT"],
    ['Café Hans', 'HANS', 'CAFÉ HANS'],
    ['T.J. Kelly', 'T J KELLY', 'TJ KELLY'],
  ];
  for (const [name, staged, want] of cases) { assert.ok(isStagedFrom(name, staged), `${staged} comes from ${name}`); assert.equal(betterBoard(name, staged), want); }
});

test('nothing is added that the sign should not say', () => {
  assert.equal(betterBoard('Hotel V Fizeaustraat', 'HOTEL V'), null, 'no street name');
  assert.equal(boardName('Huisartsenpraktijk Herengracht'), 'HUISARTSENPRAKTIJK');
  assert.equal(boardName('Wasserette Amsterdam B.V.'), 'WASSERETTE');
  assert.equal(boardName('東京 Ramen'), '', 'letters the sign cannot draw');
  assert.equal(betterBoard('De Waal', 'DE WAAL'), null, 'a second run changes nothing');
  assert.ok(!isStagedFrom('Bakkerij Verhagen', 'POUW'));
});

test('a long name ends on a whole thought', () => {
  assert.equal(boardName('Nieuwe Winkel van de Vereniging voor Vrienden'), 'NIEUWE WINKEL');
});

test('on a narrow front a name never ends on VAN, and loses its article before its name', () => {
  assert.equal(fitWord('ROBIN VAN HOUTEN SCHOENONTWERPER', 1.9, 0.5)?.text, 'ROBIN');
  assert.equal(fitWord('THE DUCHESSES', 2.3, 0.5)?.text, 'DUCHESSES');
});

test('script signs keep the small S', () => {
  assert.equal(titleCase("HUNTER'S"), "Hunter's");
  assert.equal(titleCase("L'ÉTOILE"), "L'Étoile");
  assert.equal(titleCase("KAPSALON 'T SPIEGELTJE"), "Kapsalon 't Spiegeltje");
});
