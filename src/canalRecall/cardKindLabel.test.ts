import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOGS, resetLanguageForTests, setLanguage, t, type MessageKey } from '../i18n/index.ts';
import { kindLabel } from './cardKindLabel.ts';

// #290: the arrival, pause, pin and card strings added to the table have both languages.
const KEYS = Object.keys(CATALOGS.en).filter(key =>
  /^(ribbon\.|kind\.|postcard\.|card\.(wikipedia|source|more)|hud\.destination|ride\.(arrival\.header|personalBest|arrival\.neighborhoodWiki|paused|resume|pauseSummary|controlsHint))/.test(key)) as MessageKey[];

test('every #290 key has an English and a Dutch rendering, and Dutch differs where the word is not shared', () => {
  assert.ok(KEYS.length >= 30);
  const shared = new Set(['kind.museum', 'card.wikipedia', 'postcard.photo']);
  for (const key of KEYS) {
    assert.ok(CATALOGS.en[key].trim(), `${key} en`);
    assert.ok(CATALOGS.nl[key].trim(), `${key} nl`);
    if (!shared.has(key)) assert.notEqual(CATALOGS.nl[key], CATALOGS.en[key], `${key} is still English in Dutch`);
  }
});

test('the ribbon tiers and axes read as the issue asks', () => {
  assert.equal(CATALOGS.nl['ribbon.axis.aids'], 'Zonder hulp');
  assert.equal(CATALOGS.nl['ride.personalBest.new'], '★  Nieuw persoonlijk record');
  assert.equal(CATALOGS.nl['ride.arrival.header'], 'Aangekomen');
  assert.equal(CATALOGS.nl['hud.destination'], 'Bestemming');
  assert.match(CATALOGS.nl['ribbon.bronze'], /Bronzen/);
});

test('kindLabel follows the language and keeps an unknown kind as it is spelled', () => {
  resetLanguageForTests();
  setLanguage('en', { persist: false });
  assert.equal(kindLabel('music venue'), 'Music venue');
  assert.equal(kindLabel('windmill'), 'Windmill');
  assert.equal(kindLabel(''), '');
  setLanguage('nl', { persist: false });
  assert.equal(kindLabel('library'), 'Bibliotheek');
  assert.equal(kindLabel('music venue'), 'Muziekpodium');
  assert.equal(kindLabel('windmill'), 'Windmill');
  assert.equal(t('ride.paused'), 'Pauze');
  resetLanguageForTests();
});

test('an area card never says suburb: a stadsdeel is a district, the rest a neighbourhood (design rethink 2026-12-17)', () => {
  resetLanguageForTests();
  setLanguage('en', { persist: false });
  assert.equal(kindLabel('suburb'), 'District');
  for (const kind of ['neighbourhood', 'neighborhood', 'quarter', 'city_block', 'locality']) assert.equal(kindLabel(kind), 'Neighbourhood', kind);
  assert.equal(t('postcard.entering', { kind: kindLabel('suburb').toLowerCase() }), 'Entering district');
  setLanguage('nl', { persist: false });
  assert.equal(kindLabel('suburb'), 'Stadsdeel');
  assert.equal(kindLabel('quarter'), 'Buurt');
  resetLanguageForTests();
});
