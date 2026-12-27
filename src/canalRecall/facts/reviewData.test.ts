// node --import tsx --test src/canalRecall/facts/reviewData.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flattenFacts, matchesReviewItem, type RejectedFact, type ReviewFact } from './reviewData.ts';
import type { Fact, FactsFile, FeatureFacts } from './factTypes.ts';

const fact = (text: string, extra: Partial<Fact> = {}): Fact => ({
  text, kind: 'history', section: '', sourceQuote: text, sourceUrl: 'https://en.wikipedia.org/wiki/X',
  license: 'CC BY-SA 4.0', retrievedAt: '2026-09-01', model: 'writer', ...extra,
});

const file = (features: FeatureFacts[]): FactsFile => ({
  cityId: 'amsterdam', generatorVersion: 'v1', generatedAt: '2026-09-01T00:00:00Z', features,
});

const reviewFact = (extra: Partial<ReviewFact> = {}): ReviewFact => ({
  ...fact('Built in 1900.'), featureId: 'a:1', featureName: 'Rijksmuseum', collection: 'landmarks', ...extra,
});

const rejectedFact = (extra: Partial<RejectedFact> = {}): RejectedFact => ({
  featureId: 'b:2', featureName: 'Bridge', collection: 'bridges', section: 'History',
  reason: 'ungrounded', text: 'It opened in 1900.', sourceUrl: 'https://nl.wikipedia.org/wiki/Brug',
  sourceLanguage: 'nl', sourceQuote: ' geopend in 1900. ', sourceQuoteEnglish: 'Opened in MCML.',
  ...extra,
});

test('flattenFacts is empty without a file or without facts', () => {
  assert.deepEqual(flattenFacts(), []);
  assert.deepEqual(flattenFacts(null), []);
  assert.deepEqual(flattenFacts(file([])), []);
  assert.deepEqual(flattenFacts(file([{ id: 'a', name: 'A', collection: 'bridges', facts: [] }])), []);
});

test('flattenFacts tags every fact with its feature, in file order', () => {
  const flat = flattenFacts(file([
    { id: 'a:1', name: 'Rijksmuseum', collection: 'landmarks', facts: [fact('One.'), fact('Two.', { kind: 'design', interest: 3 })] },
    { id: 'b:2', name: 'Bridge', collection: 'bridges', facts: [fact('Three.')] },
  ]));
  assert.equal(flat.length, 3);
  assert.deepEqual(flat.map(r => [r.featureId, r.featureName, r.collection, r.text]), [
    ['a:1', 'Rijksmuseum', 'landmarks', 'One.'],
    ['a:1', 'Rijksmuseum', 'landmarks', 'Two.'],
    ['b:2', 'Bridge', 'bridges', 'Three.'],
  ]);
  assert.equal(flat[1].kind, 'design', 'the fact fields travel along unchanged');
  assert.equal(flat[1].interest, 3);
});

test('flattenFacts lets the feature win over a fact that carries its own feature fields', () => {
  const own = { ...fact('One.'), featureId: 'wrong:9', featureName: 'Wrong', collection: 'wrong' } as unknown as Fact;
  const flat = flattenFacts(file([{ id: 'a:1', name: 'Rijksmuseum', collection: 'landmarks', facts: [own] }]));
  assert.equal(flat.length, 1);
  assert.equal(flat[0].featureId, 'a:1');
  assert.equal(flat[0].featureName, 'Rijksmuseum');
  assert.equal(flat[0].collection, 'landmarks');
  assert.equal(flat[0].text, 'One.');
});

test('empty filters match anything, and the query is case-insensitive over every searchable field', () => {
  assert.equal(matchesReviewItem(reviewFact(), '', '', ''), true);
  assert.equal(matchesReviewItem(rejectedFact(), '', '', ''), true);
  assert.equal(matchesReviewItem(reviewFact(), 'RIJKS', '', ''), true, 'feature name');
  assert.equal(matchesReviewItem(reviewFact(), '1900', '', ''), true, 'text');
  assert.equal(matchesReviewItem(rejectedFact(), 'history', '', ''), true, 'section');
  assert.equal(matchesReviewItem(reviewFact(), 'LANDMARKS', '', ''), true, 'collection');
  assert.equal(matchesReviewItem(reviewFact(), 'zzz', '', ''), false, 'nothing matches');
  assert.equal(matchesReviewItem(reviewFact(), 'Built in 1900. extra', '', ''), false, 'the query must be contained, not equal');
});

test('source quotes are searchable too', () => {
  assert.equal(matchesReviewItem(reviewFact({ sourceQuote: 'Museale tekst.' }), 'museale', '', ''), true, 'sourceQuote');
  assert.equal(matchesReviewItem(rejectedFact(), 'mcml', '', ''), true, 'sourceQuoteEnglish');
  assert.equal(matchesReviewItem(rejectedFact(), 'MCML', '', ''), true, 'case-insensitive');
});

test('the collection filter matches exactly or not at all', () => {
  assert.equal(matchesReviewItem(reviewFact(), '', 'landmarks', ''), true);
  assert.equal(matchesReviewItem(reviewFact(), '', 'bridges', ''), false);
  assert.equal(matchesReviewItem(reviewFact(), '1900', 'landmarks', ''), true, 'query and collection combine');
  assert.equal(matchesReviewItem(reviewFact(), '1900', 'bridges', ''), false);
});

test('the reason filter only matches rejected facts with that reason', () => {
  assert.equal(matchesReviewItem(rejectedFact(), '', '', 'ungrounded'), true);
  assert.equal(matchesReviewItem(rejectedFact(), '', '', 'dull'), false);
  assert.equal(matchesReviewItem(rejectedFact(), '', '', ''), true, 'empty reason matches all');
  assert.equal(matchesReviewItem(reviewFact(), '', '', 'ungrounded'), false, 'a reviewed fact has no reason field');
  assert.equal(matchesReviewItem(rejectedFact({ reason: 'wrong-source' }), '', '', 'wrong-source'), true);
});
