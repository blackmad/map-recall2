import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { normaliseAnswer } from '../answerPath.ts';
import { buildRouteKnowledgeIndex, routeCardId } from '../game/routeKnowledge.ts';
import { buildFactIndex } from './factStore.ts';
import type { FactsFile } from './factTypes.ts';
import { joinPlacesToStreets } from './streetPlaces.ts';

const read = (name: string) => JSON.parse(readFileSync(`public/data/extracts/amsterdam/${name}`, 'utf8'));
const place = (id: string, name: string, collection = 'squares') => ({ id, name, collection, facts: [{ text: `${name}.` }] });

test('a square tells its stories on the street card of its name, beside those the card has itself', () => {
  const file = { cityId: 'a', features: [place('q:1', 'Dam'), place('q:2', 'Spui'), place('q:3', 'Plein'), place('q:4', 'Bos'), place('s:3', 'Plein', 'streets')] } as unknown as FactsFile;
  const cards = buildRouteKnowledgeIndex([{ id: 's:1', name: 'Dam' }, { id: 's:3', name: 'Plein' }] as never, [], [], normaliseAnswer,
    [{ kind: 'street', name: 'Spui', en: 'A lock.' }]);
  const joined = joinPlacesToStreets(file, cards, normaliseAnswer);
  assert.deepEqual(joined.features.map((feature) => feature.alsoFor), [['s:1'], ['street-knowledge:spui'], ['s:3'], undefined, undefined]);
  assert.deepEqual(joinPlacesToStreets(joined, cards, normaliseAnswer), joined, 'a second run changes nothing');
});

test('published, named regression: the Dam, the Leidseplein, the Spui and the Vondelpark tell their stories on the ride', () => {
  const facts = buildFactIndex(read('ride-facts.en.json') as FactsFile);
  const cards = buildRouteKnowledgeIndex(read('street-knowledge.json'), read('streets.json'), read('water.json'), normaliseAnswer, read('street-name-origins.json').origins);
  for (const name of ['Dam', 'Leidseplein', 'Spui', 'Rembrandtplein', 'Nieuwmarkt', 'Vondelpark', 'Sarphatipark']) {
    const key = normaliseAnswer(name);
    assert.ok(facts.get(routeCardId(cards.get(`street:${key}`), 'street', key))?.facts.length, name);
  }
});

test('named regression: the Vondelpark tells the stories of the park and of the street name, each once', () => {
  const facts = buildFactIndex(read('ride-facts.en.json') as FactsFile);
  const texts = facts.get('street-knowledge:vondelpark')!.facts.map((fact) => fact.text);
  assert.ok(texts.some((text) => text.includes('Blue Teahouse')) && texts.some((text) => text.includes('Heineken')));
  const westerpark = facts.get('extract_streets_742809409')!.facts.map((fact) => fact.text);
  assert.equal(westerpark.filter((text) => /holders/.test(text)).length, 1, westerpark.join('\n'));
});
