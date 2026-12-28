import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildFactIndex } from './factStore.ts';
import { factIdForArticle } from './articleFacts.ts';
import type { FactsFile } from './factTypes.ts';
import { originsOfRideNames, rideFacts, rideNames } from './rideText.ts';
import { buildRouteKnowledgeIndex, type StreetNameOrigin } from '../game/routeKnowledge.ts';

(globalThis as any).window ??= { CanalRecallGameModules: [] };
const { GameLandmarkRuntime } = await import('../game/landmarkRuntime');

const read = (name: string) => JSON.parse(readFileSync(`public/data/extracts/amsterdam/${name}`, 'utf8'));
const facts = read('facts.json') as FactsFile;
const origins = read('street-name-origins.json').origins as StreetNameOrigin[];

test('the ride files tell every fact and every name the record holds', () => {
  const whole = buildFactIndex(facts);
  for (const language of ['en', 'nl'] as const) {
    const ride = buildFactIndex(rideFacts(facts, language) as FactsFile);
    assert.deepEqual([...ride.keys()], [...whole.keys()]);
    for (const [id, entry] of whole) {
      const own = ride.get(id)!;
      assert.equal(own.opening, entry.opening);
      assert.equal(own.ownDescription, entry.ownDescription);
      if (language === 'nl') assert.equal(own.openingNl, entry.openingNl);
      assert.deepEqual(own.facts.map((fact) => [fact.text, fact.kind, fact.interest, fact.textNl]),
        entry.facts.map((fact) => [fact.text, fact.kind, fact.interest, language === 'nl' ? fact.textNl : undefined]));
      for (const fact of entry.facts) assert.equal(factIdForArticle(ride, fact.sourceUrl), factIdForArticle(whole, fact.sourceUrl));
    }
  }
  const names = (list: readonly StreetNameOrigin[]) => buildRouteKnowledgeIndex([], [], [], (name) => name, list);
  const record = names(origins);
  const english = names(originsOfRideNames(rideNames(origins, 'en'))), dutch = names(originsOfRideNames(rideNames(origins, 'nl')));
  assert.equal(english.size, record.size);
  for (const [key, entry] of record) {
    assert.equal(english.get(key)?.nameOrigin, entry.nameOrigin);
    assert.equal(dutch.get(key)?.nameOriginNl, entry.nameOriginNl || entry.nameOrigin);
    assert.equal(english.get(key)?.nameLine, entry.nameLine); // the line under the street sign
    assert.equal(dutch.get(key)?.nameLineNl, entry.nameLineNl);
  }
});

const told = { text: 'A whole church hides here.', kind: 'surprise', interest: 3 };
function host(extra: Record<string, unknown> = {}): any {
  const self: any = {
    streetKnowledge: new Map(), _facts: buildFactIndex(null), _factRotation: { history: {}, shown: 0, recentKinds: [] },
    _landmarkNotice: null, _normaliseCanalName: (name: string) => name, _rideTextReady: false, vectorMap: {}, raceTime: 5,
    _ensureLandmarkImage: () => {}, _releaseLandmarkApproach: () => {}, ...extra,
  };
  for (const name of ['_showStreetKnowledge', '_showLandmarkNotice', '_withRotatedFact', '_articleFactId', '_commitFact', '_tellWaitingCard'] as const) {
    self[name] = (GameLandmarkRuntime.prototype as any)[name];
  }
  return self;
}
const arrive = (self: any) => {
  self.streetKnowledge = new Map([['street:Pijp', { name: 'Pijp', type: 'street', nameOrigin: 'Named after a long, narrow canal.' }]]);
  self._facts = buildFactIndex({ features: [{ id: 'n1', facts: [told] }] } as never);
  self._rideTextReady = true;
  self._tellWaitingCard();
};

test('a street card asked for before the names arrive opens when they do', () => {
  const self = host();
  self._showStreetKnowledge('Pijp', 'street', true);
  assert.equal(self._landmarkNotice, null);
  arrive(self);
  assert.match(self._landmarkNotice.detail, /narrow canal/);
  assert.equal(self._waitingKnowledge, null);
});

test('it stays away when a question has opened or the moment has passed', () => {
  const asked = host();
  asked._showStreetKnowledge('Pijp', 'street', true);
  asked.quizPromptName = 'Dam';
  arrive(asked);
  assert.equal(asked._landmarkNotice, null);
  const late = host();
  late._showStreetKnowledge('Pijp', 'street', true);
  late._waitingKnowledge.at -= 60_000;
  arrive(late);
  assert.equal(late._landmarkNotice, null);
});

test('an open building card takes its fact when the stories arrive, once', () => {
  const self = host();
  self._showLandmarkNotice({ id: 'n1', name: 'De Rode Hoed', detail: 'A building.' }, { kind: 'sticky' }, 'click');
  assert.equal(self._landmarkNotice.detail, 'A building.');
  arrive(self);
  assert.match(self._landmarkNotice.detail, /whole church/);
  self._tellWaitingCard();
  assert.equal(self._factRotation.shown, 1);
});
