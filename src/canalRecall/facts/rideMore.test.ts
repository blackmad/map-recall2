import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { FactsFile } from './factTypes.ts';
import { moreOfFact, rideMore, rideMoreLoader, type RideMore } from './rideMore.ts';

const facts = JSON.parse(readFileSync('public/data/extracts/amsterdam/facts.json', 'utf8')) as FactsFile;

test('published: every longer story is in the files, in both languages, and rests on its passage', () => {
  const english = rideMore(facts, 'en'), dutch = rideMore(facts, 'nl');
  let count = 0;
  for (const feature of facts.features) for (const fact of feature.facts) {
    assert.equal(moreOfFact(english, feature.id, fact), fact.more ?? '');
    assert.equal(moreOfFact(dutch, feature.id, fact), fact.moreNl ?? '');
    if (!fact.more) { assert.ok(!fact.moreNl, `${feature.name}: more only in Dutch`); continue; }
    count++;
    assert.ok(fact.moreNl && fact.moreQuote, `${feature.name}: no Dutch or no passage: ${fact.more}`);
    assert.ok(fact.more.length <= 410 && fact.moreNl.length <= 440, `${feature.name}: too long: ${fact.more}`);
    for (const [year] of fact.more.matchAll(/\b(?:1\d|20)\d\d\b(?!s)/g)) {
      assert.ok(fact.moreQuote.includes(year), `${feature.name}: ${year} is not in the passage: ${fact.more}`);
    }
  }
  assert.ok(count > 100, `${count} longer stories`);
  assert.equal(Object.keys(english.more).length, count, 'no two facts share a key');
});

test('a place without a longer story, or a file that did not come, says nothing', () => {
  assert.equal(moreOfFact(null, 'a:1', { text: 'One.' }), '');
  assert.equal(moreOfFact({ language: 'en', more: {} }, 'a:1', { text: 'One.' }), '');
});

test('each language is fetched once, on the first ask, and a failed fetch is tried again', async () => {
  const asked: string[] = [];
  let online = false;
  const load = rideMoreLoader(async (name) => {
    asked.push(name);
    if (!online) throw new Error('offline');
    return { language: 'en', more: { 'a:1': 'More.' } } satisfies RideMore;
  });
  assert.deepEqual(asked, []);
  assert.deepEqual((await load('en')).more, {});
  online = true;
  assert.deepEqual((await load('en')).more, { 'a:1': 'More.' });
  await load('en');
  assert.deepEqual(asked, ['ride-more.en.json', 'ride-more.en.json']);
  await load('nl');
  assert.equal(asked.at(-1), 'ride-more.nl.json');
});
