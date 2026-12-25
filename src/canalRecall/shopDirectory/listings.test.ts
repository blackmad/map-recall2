import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanWebsite, resembles } from './listings.ts';

test('a lettered word is known by the fuller registered name', () => {
  assert.equal(resembles('KOFFIE CULTUUR', 'Het Koffie Cultuur Centrum'), true);
});

test('a trade, a street or one shared word is not a shop', () => {
  for (const [word, name] of [
    ['WARMOES 24', 'Burgerbar Warmoesstraat'], ['CAFETARIA', 'Noodstop Cafetaria'], ['SNACK', 'Snack It'],
    ['HAPPY SNACKS', 'Happy Döner'], ['CUYP', 'Personal Gym Albert Cuyp'], ['VAN AEMSTEL', 'R&ZV De Amstel'],
  ]) assert.equal(resembles(word, name), false, `${word} / ${name}`);
});

test('only a web address of the shop itself is a website', () => {
  assert.equal(cleanWebsite('https://www.detelefoongids.nl/some-shop'), '');
  assert.equal(cleanWebsite('javascript:alert(1)'), '');
  assert.equal(cleanWebsite('hetkoffiecultuurcentrum.nl'), 'https://hetkoffiecultuurcentrum.nl/');
});
