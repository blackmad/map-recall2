import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { applyFactEdits, mergeAddedFacts, withoutAddedFacts, type FactEditsFile } from './factEdits.ts';
import { chooseFact, emptyRotationState, expandedFacts, factKey, recordShown } from './factRotation.ts';
import { buildFactIndex, factCardText } from './factStore.ts';
import type { Fact, FactsFile } from './factTypes.ts';
import { normaliseAnswer } from '../answerPath.ts';
import { buildRouteKnowledgeIndex, routeCardId, type RouteKnowledgeType } from '../game/routeKnowledge.ts';
import { triviaForRound } from '../../mapRecall/localFacts.ts';

const fact = (text: string, extra: Partial<Fact> = {}): Fact => ({
  text, kind: 'history', section: '', sourceQuote: text, sourceUrl: 'https://nl.wikipedia.org/wiki/X',
  license: 'CC BY-SA 4.0', retrievedAt: '2026-09-01', model: 'writer', verification: 'grounded', ...extra,
});
const file = (facts: Fact[]): FactsFile => ({
  cityId: 'amsterdam', generatorVersion: 'v', generatedAt: 'then',
  features: [{ id: 'a:1', name: 'A', collection: 'bridges', opening: 'A is a bridge in Amsterdam.', facts }],
});
const edits = (facts: FactEditsFile['facts'], openings = {}): FactEditsFile => ({
  cityId: 'amsterdam', editedAt: 'now', editor: 'editor', checker: 'checker', openings, facts,
});
const PLAIN = 'Someone designed the bridge in 1931.', WRONG = 'She fell from a two-meter window.', RIGHT = 'She fell from a second-floor window.';

test('edits rewrite, grade, drop, and leave out what nobody read', () => {
  const plan = edits({
    [factKey('a:1', { text: PLAIN })]: { interest: 1 },
    [factKey('a:1', { text: WRONG })]: { text: RIGHT, interest: 3 },
    [factKey('a:1', { text: 'A street borders a park.' })]: { drop: 'dull' },
  }, { 'a:1': '' });
  const once = applyFactEdits(file([fact(PLAIN), fact(WRONG), fact('A street borders a park.'), fact('Never read.')]), plan);
  assert.deepEqual(once.file.features[0].facts.map((entry) => entry.text), [RIGHT, PLAIN], 'the best sentence leads');
  assert.equal(once.file.features[0].facts[0].model, 'editor');
  assert.equal(once.file.features[0].facts[1].model, 'writer', 'an unchanged sentence keeps its writer');
  assert.deepEqual(once.unread.map((entry) => entry.text), ['Never read.']);
  assert.equal(once.dropped, 1);
  assert.deepEqual(applyFactEdits(once.file, plan).file, once.file, 'a second run changes nothing');
});

test('added facts join a place or make one, and can be taken out again', () => {
  const base = file([fact(PLAIN, { interest: 1 })]);
  const added = { cityId: 'amsterdam', features: [
    { ...base.features[0], facts: [fact(RIGHT, { interest: 3 })] },
    { ...base.features[0], id: 'a:2', name: 'B', facts: [fact('Drie mannen vielen hier in 1931 in het water.', { sourceLanguage: 'nl' as const, interest: 2 })] },
  ] };
  const merged = mergeAddedFacts(base, added);
  assert.deepEqual(merged.features.map((feature) => feature.facts.length), [2, 1]);
  assert.equal(merged.features[0].facts[0].text, RIGHT, 'the best sentence leads');
  assert.ok(merged.features[1].facts[0].textNl, 'a Dutch source gives the Dutch sentence');
  assert.deepEqual(withoutAddedFacts(merged, added), base);
  added.features[1].facts[0].textNl = 'Hier vielen drie mannen in het water.';
  assert.equal(mergeAddedFacts(base, added).features[1].facts[0].textNl, 'Hier vielen drie mannen in het water.', 'a written Dutch sentence wins');
});

test('the better story comes first, whatever its kind, and each still comes once', () => {
  const facts = [fact('One.', { kind: 'surprise', interest: 1 }), fact('Three.', { kind: 'design', interest: 3 }), fact('Two.', { kind: 'naming' })];
  let state = emptyRotationState();
  const order: string[] = [];
  for (let visit = 0; visit < 4; visit++) {
    const choice = chooseFact('a:1', facts, state)!;
    order.push(choice.fact.text);
    state = recordShown(state, choice);
  }
  assert.deepEqual(order, ['Three.', 'Two.', 'One.', 'Three.'], 'an ungraded fact counts as 2');
  assert.deepEqual(expandedFacts(facts, 'One.').map((entry) => entry.text), ['Three.', 'Two.']);
});

test("an empty opening means none, not the encyclopedia's", () => {
  const source = file([fact(RIGHT)]);
  source.features[0].opening = '';
  const card = factCardText('a:1', buildFactIndex(source), emptyRotationState(), 'A is a bridge in Amsterdam.')!;
  assert.equal(card.text.detail, RIGHT);
});

test('the map quiz tells a plain record only where there is nothing better', () => {
  const facts = [fact('One.', { interest: 1 }), fact('Two.', { interest: 2 })];
  for (let round = 0; round < 12; round++) assert.equal(triviaForRound(facts, 7, round)?.text, 'Two.');
  assert.equal(triviaForRound(facts.slice(0, 1), 7, 0)?.text, 'One.');
});

// Years the article states outside the quoted sentence, read by hand.
const YEAR_ELSEWHERE = new Set(['1941 Ferdinand Bolstraat', '1928 Olympiahuis', '1952 Nieuwe Diep', '2010 Zeilbrug']);
const published = JSON.parse(readFileSync('public/data/extracts/amsterdam/facts.json', 'utf8')) as FactsFile;
test('published: every fact is graded, fits a card and has its years from its quote', () => {
  for (const feature of published.features) {
    assert.ok((feature.opening ?? '').length <= 110, `${feature.name}: opening too long`);
    assert.ok(!/[ˈˌːɣɑ]|…$|\blit\.$|transl\.$/.test(feature.opening ?? ''), `${feature.name}: pronunciation or a cut sentence: ${feature.opening}`);
    for (const entry of feature.facts) {
      assert.ok(entry.interest, `${feature.name}: not graded: ${entry.text}`);
      assert.ok(entry.text.length <= 250, `${feature.name}: too long: ${entry.text}`);
      for (const [year] of entry.text.matchAll(/\b(?:1[0-9]|20)\d\d\b(?!s)/g)) {
        assert.ok(entry.sourceQuote.includes(year) || YEAR_ELSEWHERE.has(`${year} ${feature.name}`), `${feature.name}: ${year} is not in the quote: ${entry.text}`);
      }
    }
  }
});

test('published, named regressions: sentences that said something else than their source', () => {
  const texts = published.features.flatMap((feature) => feature.facts.map((entry) => entry.text)).join('\n');
  assert.doesNotMatch(texts, /two-meter window/, '2 hoog is the second floor (Beethovenstraat)');
  assert.doesNotMatch(texts, /Lost Fleet/, 'the Kostverlorenvaart is a canal (Westelijk Marktkanaal)');
  assert.doesNotMatch(texts, /bell keyboards and hourglasses/, 'uurwerken are clockworks (Zuiderkerk)');
  assert.ok(!published.features.some((feature) => feature.name === 'Grote Haven'), 'that article is about Valletta');
  const origins = (JSON.parse(readFileSync('public/data/extracts/amsterdam/street-name-origins.json', 'utf8')) as { origins: Array<{ name: string; en: string }> }).origins;
  for (const origin of origins) {
    if (!/barberry/.test(origin.en)) continue;
    assert.match(origin.name, /Berberis/, `${origin.name} is not named after the barberry`);
  }
});

test('published: every fact has written Dutch, and a sentence nobody could follow stays gone', () => {
  for (const feature of published.features) for (const entry of feature.facts) {
    assert.ok(entry.textNl, `${feature.name}: no Dutch: ${entry.text}`);
    assert.ok(entry.textNl.length <= 280, `${feature.name}: Dutch too long: ${entry.textNl}`);
  }
  // David on the card of Leidsegracht 106, 27 Dec 2026: "what does this mean?"
  const texts = published.features.filter((feature) => feature.id === 'building_nl_leidsegracht-106').flatMap((feature) => feature.facts.map((entry) => entry.text));
  assert.ok(texts.some((text) => text.startsWith('Number 104 next door was sinking too.')));
  assert.ok(!texts.some((text) => /bookend/.test(text)));
});

test('published: a street or canal with facts is one whose card asks for them', () => {
  const read = (name: string) => JSON.parse(readFileSync(`public/data/extracts/amsterdam/${name}.json`, 'utf8'));
  // A street with only a name explanation has no extract id: its card is known by the name.
  const index = buildRouteKnowledgeIndex(read('street-knowledge'), read('streets'), read('water'), normaliseAnswer, read('street-name-origins').origins);
  const cards = new Set([...index].map(([key, entry]) => routeCardId(entry, key.slice(0, key.indexOf(':')) as RouteKnowledgeType, key.slice(key.indexOf(':') + 1))));
  const silent = published.features.filter((feature) => (['streets', 'water'].includes(feature.collection) || /^\w+-knowledge:/.test(feature.id)) && !cards.has(feature.id));
  assert.deepEqual(silent.map((feature) => `${feature.name} ${feature.id}`), []);
});
