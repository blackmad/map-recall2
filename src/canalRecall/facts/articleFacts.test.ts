import { test } from 'node:test';
import assert from 'node:assert/strict';
import { articleKey, factIdForArticle, withArticleFacts, withOwnDescription } from './articleFacts.ts';
import { buildFactIndex } from './factStore.ts';
import type { Fact } from './factTypes.ts';

(globalThis as any).window ??= { CanalRecallGameModules: [] };
const { GameLandmarkRuntime } = await import('../game/landmarkRuntime');

const STORY = 'Alternating layers of brick and granite earned the building the nickname "De Spekkoek".';
const URL_BAZEL = 'https://en.wikipedia.org/wiki/De_Bazel';
const fact = (text: string, sourceUrl: string) => ({ text, kind: 'surprise', interest: 3, section: '', sourceQuote: text, sourceUrl, sourceLanguage: 'en' }) as unknown as Fact;
const index = () => buildFactIndex({
  cityId: 'amsterdam', generatorVersion: 'v', generatedAt: 'then',
  features: [{ id: 'extract_landmarks_1', name: 'De Bazel', collection: 'landmarks', opening: 'A former bank building.', facts: [fact(STORY, URL_BAZEL)] }],
} as never);

test('one article has one key, however its address is spelled', () => {
  assert.equal(articleKey(URL_BAZEL), 'en:De Bazel');
  assert.equal(articleKey('https://en.wikipedia.org/wiki/De%20Bazel#History'), 'en:De Bazel');
  assert.equal(articleKey('https://nl.wikipedia.org/wiki/100%_huis'), 'nl:100% huis', 'a stray % does not throw');
  assert.equal(articleKey('https://example.org/wiki/De_Bazel'), '');
  assert.equal(factIdForArticle(index(), URL_BAZEL), 'extract_landmarks_1');
  assert.equal(factIdForArticle(index(), 'https://nl.wikipedia.org/wiki/De_Bazel'), '', 'another language is another article');
});

test('facts take the place of the first lines; the register line and the places inside stay', () => {
  const text = { detail: 'Fact.', longDetail: 'Fact. More.', factTexts: ['Fact.', 'More.'], factKind: 'History' };
  const plain = withArticleFacts({ detail: 'Lede.', longDetail: 'Lede.\n\nBuilt in 1926.' }, text);
  assert.equal(plain.longDetail, 'Fact. More.\n\nBuilt in 1926.');
  assert.deepEqual(plain.factTexts, ['Fact.', 'More.', 'Built in 1926.']);
  const places = withArticleFacts({ detail: 'Lede.', longDetail: 'Lede.\n\nA café.', factTexts: ['Lede.', 'A café.'] }, text);
  assert.deepEqual(places.factTexts, ['Fact.', 'More.', 'A café.']);
});

test('a clicked building tells its fact once its article arrives, and keeps that fact', async () => {
  let ready = false;
  const host: any = {
    landmarks: [], vectorMap: {}, _clickPoiInfo: null, _landmarkNotice: null, _facts: index(),
    _factRotation: { history: {}, shown: 0, recentKinds: [] },
    _buildingFacts: {
      lookup: () => (ready ? [1926, -1, 2] : null),
      article: () => (ready ? { t: 'De Bazel', u: URL_BAZEL, e: 'De Bazel is a listed/protected historic building.' } : null),
      ensureAt: () => { ready = true; return Promise.resolve(); },
    },
    _ensureLandmarkImage: () => {},
  };
  for (const name of ['_cardForClickedBuilding', '_requestBuildingFacts', '_withRotatedFact', '_articleFactId', '_commitFact'] as const) {
    host[name] = (GameLandmarkRuntime.prototype as any)[name];
  }
  const building = { id: 'P1', name: '', lngLat: [4.89, 52.36] as [number, number] };
  host._landmarkNotice = host._withRotatedFact(host._cardForClickedBuilding(building));
  await new Promise(resolve => setTimeout(resolve, 20));
  assert.equal(host._landmarkNotice.name, 'De Bazel');
  assert.equal(host._landmarkNotice.detail, `A former bank building. ${STORY}`);
  assert.match(host._landmarkNotice.longDetail, /A national monument/);
  assert.doesNotMatch(host._landmarkNotice.longDetail, /1926/, 'a bare year is not told');
  assert.equal(host._factRotation.shown, 1, 'one card counts as one fact told');
});

test('a hand-made building shares the facts, and its own description follows unless they told all of it', () => {
  const told = 'Look for two older houses on Prins Hendrikkade: too dear to buy, so the hotel was built around them.';
  const shared = buildFactIndex({ cityId: 'amsterdam', generatorVersion: 'v', generatedAt: 'then',
    features: [{ id: 'building_en_hotel', name: 'Hotel', collection: 'buildings', alsoFor: ['n1'], facts: [fact(told, URL_BAZEL)] }] } as never);
  assert.equal(shared.get('n1')?.facts[0].text, told);
  assert.equal(shared.get('n1')?.ownDescription, true);
  assert.equal(shared.get('building_en_hotel')?.ownDescription, undefined);
  const card = { detail: told, longDetail: told, factTexts: [told], factKind: 'Story' };
  const same = 'The owner could not buy two older houses on Prins Hendrikkade, so the hotel was built around them.';
  assert.equal(withOwnDescription(card, same).longDetail, told, 'the same story is told once');
  assert.equal(withOwnDescription(card, `${same} It opened in 1890.`).longDetail, `${told}\n\n${same} It opened in 1890.`);
  assert.equal(withOwnDescription(card, undefined), card);
});
