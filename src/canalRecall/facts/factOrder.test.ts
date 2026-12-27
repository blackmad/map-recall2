import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { originTurn } from '../game/routeKnowledge.ts';
import { applyFactOrder, orderKey, type FactOrder } from './factOrder.ts';
import { chooseFact, emptyRotationState, expandedFacts, recordShown } from './factRotation.ts';
import { buildFactIndex } from './factStore.ts';
import type { Fact, FactsFile } from './factTypes.ts';

const fact = (text: string, interest: 1 | 2 | 3, kind = 'history') => ({ text, interest, kind }) as Fact;
const file = (...facts: Fact[]) => ({ cityId: 'a', features: [{ id: 'x', name: 'X', collection: 'streets', facts }] }) as unknown as FactsFile;
const order = (...lines: string[]): FactOrder => ({ cityId: 'a', rankedAt: '', model: '', places: { x: lines.map((line) => line === 'N' ? line : orderKey('x', { text: line })) } });

test('the order decides what is told first, whatever its kind or the kinds told before', () => {
  const ranked = applyFactOrder(file(fact('Concert.', 3, 'surprise'), fact('Grave.', 2), fact('Organ.', 1, 'naming')), order('Grave.', 'Organ.', 'Concert.'));
  const { facts } = ranked.features[0];
  assert.deepEqual(facts.map((entry) => [entry.text, entry.rank, entry.interest]), [['Grave.', 1, 3], ['Organ.', 2, 2], ['Concert.', 3, 1]]);
  let state = { ...emptyRotationState(), recentKinds: ['history' as const] };
  const told: string[] = [];
  for (let visit = 0; visit < 4; visit++) {
    const choice = chooseFact('x', facts, state)!;
    told.push(choice.fact.text);
    state = recordShown(state, choice) as typeof state;
  }
  assert.deepEqual(told, ['Grave.', 'Organ.', 'Concert.', 'Grave.']);
  assert.deepEqual(expandedFacts(facts, 'Grave.').map((entry) => entry.text), ['Organ.', 'Concert.']);
  assert.deepEqual(applyFactOrder(ranked, order('Grave.', 'Organ.', 'Concert.')), ranked, 'a second run changes nothing');
});

test('a story the order does not know comes after the ones it does', () => {
  const [first, second] = applyFactOrder(file(fact('New.', 3), fact('Old.', 2)), order('Old.', 'Gone.')).features[0].facts;
  assert.deepEqual([first.text, second.text, second.rank], ['Old.', 'New.', undefined]);
  assert.equal(chooseFact('x', [second, first], emptyRotationState())!.fact.text, 'Old.');
});

test('the line about the name comes where the order puts it', () => {
  const { facts } = applyFactOrder(file(fact('Battle.', 3), fact('Tiles.', 2)), order('Battle.', 'N', 'Tiles.')).features[0];
  let state = emptyRotationState();
  const told: string[] = [];
  for (let visit = 0; visit < 3; visit++) {
    const story = chooseFact('x', facts, state)!, turn = originTurn('x', { nameOrigin: 'A flower.' }, state, story);
    told.push(turn ? 'N' : story.fact.text);
    state = recordShown(state, turn ?? story);
  }
  assert.deepEqual(told, ['Battle.', 'N', 'Tiles.']);
});

// David, 27 Dec 2026: "rembrant's brithday being celebrated yearly at westerkerk seems far from the most interesting fact about it, to show first".
test('published, named regressions: well-known places open with what they are known for', () => {
  const published = buildFactIndex(JSON.parse(readFileSync('public/data/extracts/amsterdam/ride-facts.en.json', 'utf8')) as FactsFile);
  const first = (id: string) => chooseFact(id, published.get(id)!.facts, emptyRotationState())!.fact.text;
  assert.match(first('extract_landmarks_1692085215'), /^Rembrandt was buried in this church/, 'Westerkerk');
  assert.match(published.get('extract_landmarks_1692085215')!.facts.at(-1)!.text, /15 July/);
  assert.match(first('extract_landmarks_512243549'), /Night Watch hangs here/, 'Rijksmuseum');
  assert.match(first('extract_water_171385818'), /^Anne Frank hid/, 'Prinsengracht');
  assert.match(first('extract_water_232653258'), /flower market floats/, 'Singel');
});
