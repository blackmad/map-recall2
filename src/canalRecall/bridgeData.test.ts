// Bridge display names, the extract sidecar and the lede repairs
// (2026-10-17, lane content/bridge-data-finish-20261017).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  acceptedBridgeAnswers, bridgeDisplayNamesOf, bridgeLetterKey, buildBridgeDisplayNames, displayBridgeName,
  isBridgeSpelling, officialBridgeSpelling,
} from './bridgeDisplayNames.ts';
import { mergeSidecar, splitSidecar, updateSidecar } from './extractSidecar.ts';
import { dropUnfinishedSentence, ledeSentences, repairBridgeLede } from './bridgeLedeRepair.ts';
import { submitAnswer } from './answerPath.ts';
import { chooseFact, emptyRotationState, recordShown } from './facts/factRotation.ts';
import type { Fact } from './facts/factTypes.ts';
import { buildRouteKnowledgeIndex, originTurn, streetCardLedByStory, streetCardText, streetCardWithRotatedFact } from './game/routeKnowledge.ts';
import { bridgeGate, crossingAngleDeg, CROSSING_MIN_ANGLE_DEG, findGateCrossing, routePlaqueName, segmentsIntersect } from './game/recallRules.ts';
import { openingSentence } from './facts/factStore.ts';

const score = { attempts: 0, correct: 0, points: 0, streak: 0, bestStreak: 0 };

test('an official spelling is found only for a spelling, not for another name', () => {
  assert.equal(officialBridgeSpelling('Katten brug', ['Kattenbrug', 'Bakkersbrug']), 'Kattenbrug');
  assert.equal(officialBridgeSpelling('Hilletjes Brug', ['Hilletjesbrug']), 'Hilletjesbrug');
  assert.equal(officialBridgeSpelling('Hollandse Iepbrug', ['De Hollandse Iepbrug']), 'De Hollandse Iepbrug');
  assert.equal(officialBridgeSpelling('Zaandijksspoorbrug', ['Zaandijkspoorbrug']), 'Zaandijkspoorbrug');
  // A different name for the same structure is not a spelling.
  assert.equal(officialBridgeSpelling('Kaassluis', ['Kaasmarktsluis']), null);
  // -sluis and -brug are different names here.
  assert.equal(officialBridgeSpelling('Hoge Sluis', ['Hogebrug']), null);
  // OSM already spells it so.
  assert.equal(officialBridgeSpelling('Kattenbrug', ['Kattenbrug']), null);
  // Two spellings qualify: ambiguous.
  assert.equal(officialBridgeSpelling('Odebrug', ['ODEbrug', 'Ode-brug']), null);
  assert.equal(bridgeLetterKey('Mr. J.J. van der Veldebrug'), bridgeLetterKey('Mr. J. J. van der Veldebrug'));
});

test('named regressions: the reviewed table shows the BAG spelling', () => {
  const table = JSON.parse(readFileSync(new URL('../../scripts/data/bridge-display-names.json', import.meta.url), 'utf8')) as {
    rows: Array<{ name: string; displayName: string; source: string }>;
  };
  const shown = new Map(table.rows.map(row => [row.name, row.displayName]));
  assert.equal(shown.get('Katten brug'), 'Kattenbrug');
  assert.equal(shown.get('Hilletjes Brug'), 'Hilletjesbrug');
  assert.equal(shown.get('Zaandijksspoorbrug'), 'Zaandijkspoorbrug');
  // Kept: the register's text would teach a worse spelling.
  assert.equal(shown.has('Maria Skłodowska-Curiebrug'), false);
  assert.equal(shown.has('Drs. P-brug'), false);
  for (const row of table.rows) assert.ok(isBridgeSpelling(row.name, row.displayName), `${row.name} → ${row.displayName}`);
});

test('the game shows the official spelling and keeps the raw name for matching', () => {
  const bridges = [{ name: 'Katten brug', displayName: 'Kattenbrug' }, { name: 'Blauwbrug' }, { name: 'Kaassluis', displayName: 'Kaasmarktsluis' }];
  const names = buildBridgeDisplayNames(bridges);
  assert.equal(displayBridgeName(names, 'Katten brug'), 'Kattenbrug');
  assert.equal(displayBridgeName(names, 'Blauwbrug'), 'Blauwbrug');
  // A display name that is another name is ignored, not shown.
  assert.equal(displayBridgeName(names, 'Kaassluis'), 'Kaassluis');
  assert.deepEqual(acceptedBridgeAnswers(names, 'Katten brug'), ['Kattenbrug', 'Katten brug']);
  assert.equal(bridgeDisplayNamesOf(bridges), bridgeDisplayNamesOf(bridges));
});

test('typed answers accept both spellings; feedback shows the official one', () => {
  const ask = (answer: string) => submitAnswer({
    correctName: 'Katten brug', displayName: 'Kattenbrug', acceptedAnswers: ['Kattenbrug', 'Katten brug'], answer,
    score, difficultyMultiplier: 1, gameyFeatures: false, revealName: () => {},
  });
  assert.equal(ask('Kattenbrug').wasCorrect, true);
  assert.equal(ask('katten brug').wasCorrect, true);
  assert.equal(ask('Kattenbrug').feedback, 'Correct — Kattenbrug');
  const wrong = ask('Bakkersbrug');
  assert.equal(wrong.wasCorrect, false);
  assert.equal(wrong.feedback, 'Not quite — this is Kattenbrug');
  // Without a display name nothing changes.
  const plain = submitAnswer({ correctName: 'Blauwbrug', answer: 'blauwbrug', score, difficultyMultiplier: 1, gameyFeatures: false, revealName: () => {} });
  assert.equal(plain.wasCorrect, true);
  assert.equal(plain.feedback, 'Correct — Blauwbrug');
});

test('the bridge card is titled with the official spelling and found by the raw name', () => {
  const index = buildRouteKnowledgeIndex([], [], [], (name) => name.toLowerCase(),
    [{ name: 'Katten brug', kind: 'bridge', en: 'Named after the cats.' }], {},
    [{ id: 'b1', name: 'Katten brug', displayName: 'Kattenbrug' }]);
  assert.equal(index.get('bridge:katten brug')?.name, 'Kattenbrug');
  assert.equal(index.get('bridge:katten brug')?.nameOrigin, 'Named after the cats.');
});

test('build-only fields move to the sidecar and come back by id', () => {
  const features = [
    { id: 'a', name: 'A', wikipediaExtract: 'short', wikipediaSourceText: 'long', wikipediaExtractOriginal: 'nl' },
    { id: 'b', name: 'B', wikipediaExtract: 'x' },
  ];
  const { shipped, sidecar } = splitSidecar('bridges.json', features);
  assert.deepEqual(shipped[0], { id: 'a', name: 'A', wikipediaExtract: 'short' });
  assert.deepEqual(sidecar, { a: { wikipediaSourceText: 'long', wikipediaExtractOriginal: 'nl' } });
  assert.deepEqual(mergeSidecar(shipped, sidecar), features);
  // Other partitions are untouched.
  assert.deepEqual(splitSidecar('streets.json', features).shipped, features);
  // A field already on the feature wins over the sidecar.
  assert.equal(mergeSidecar([{ id: 'a', wikipediaSourceText: 'new' }], sidecar)[0].wikipediaSourceText, 'new');
  // A pass that deleted a field over a subset drops it; other ids are kept.
  assert.deepEqual(updateSidecar({ a: { wikipediaSourceText: 'long' }, c: { wikipediaSourceText: 'c' } }, [{ id: 'a' }], {}),
    { c: { wikipediaSourceText: 'c' } });
});

test('lede repairs: fixed Dutch terms, names as written, cut sentences dropped', () => {
  assert.equal(
    repairBridgeLede('The George Madurobrug (bridge 1036) is a structural work of art in Amsterdam-Zuidoost.', 'De George Madurobrug (brug 1036) is een bouwkundig kunstwerk in Amsterdam-Zuidoost.'),
    'The George Madurobrug (bridge 1036) is a structure in Amsterdam-Zuidoost.');
  assert.equal(
    repairBridgeLede('Brug 43 is a permanent bridge in Amsterdam-North. It spans the Zuider Amstel Canal.', 'Brug 43 is een vaste brug in Amsterdam-Noord.'),
    'Brug 43 is a fixed bridge in Amsterdam-Noord. It spans the Zuider Amstelkanaal.');
  assert.equal(
    repairBridgeLede('The Rozenoord Bridge (bridge no. 174P) spans the Amstel. All b', 'De Rozenoordbrug (brug nr. 174P) ...'),
    'The Rozenoordbrug (bridge no. 174P) spans the Amstel.');
  // "permanent" is only "fixed" when the Dutch says vaste.
  assert.equal(repairBridgeLede('A permanent bridge.', 'Een blijvende brug.'), 'A permanent bridge.');
  assert.equal(dropUnfinishedSentence('A bridge. Already on the map by Balthasar Florisz.'), 'A bridge.');
  assert.deepEqual(ledeSentences('It lies in the Th. K. van Lohuizenlaan. It crosses water.'),
    ['It lies in the Th. K. van Lohuizenlaan.', 'It crosses water.']);
});

test('named regression: the garbled Zaandijkspoorbrug lede', () => {
  const cache = JSON.parse(readFileSync(new URL('../../scripts/english-translations.json', import.meta.url), 'utf8')) as Array<{ name: string; en: string; machine?: string }>;
  const entry = cache.find(row => row.name === 'Zaandijksspoorbrug');
  assert.ok(entry?.machine, 'the machine text is kept beside the edit');
  assert.doesNotMatch(entry.en, /artwork|The tunnel has a$/);
  assert.equal(cache.filter(row => /structural work of art/.test(row.en) && row.machine).length, 0);
});

test('the HUD road title prints the official spelling, and still withholds it before the answer', () => {
  const names = buildBridgeDisplayNames([{ name: 'Mr. J.J. van der Veldebrug', displayName: 'Mr. J. J. van der Veldebrug' }]);
  const roadName = 'Mr. J.J. van der Veldebrug';
  const shownName = displayBridgeName(names, roadName);
  const base = { roadName, shownName, currentName: '', promptName: '', candidateName: '', revealed: false, learned: false };
  // Asked: withheld, under either spelling.
  assert.deepEqual(routePlaqueName({ ...base, promptName: roadName }), { routeName: '', answerHidden: true });
  // Not yet answered or shown: withheld.
  assert.equal(routePlaqueName(base).routeName, '');
  // Answered: the official spelling, not OSM's.
  assert.equal(routePlaqueName({ ...base, learned: true }).routeName, 'Mr. J. J. van der Veldebrug');
  assert.equal(routePlaqueName({ ...base, currentName: roadName }).routeName, 'Mr. J. J. van der Veldebrug');
  // An ordinary street prints as before.
  assert.equal(routePlaqueName({ ...base, roadName: 'Herenstraat', shownName: 'Herenstraat', currentName: 'Herenstraat' }).routeName, 'Herenstraat');
});

test('named regression: the card does not cut a name at its patronymic', () => {
  const card = streetCardText({
    wikipediaExtract: 'The Hendrick Jacobsz. Staetsbrug (bridge 35) is a fixed bridge in Amsterdam-Centrum. The bridge spans the Herengracht.',
    structureFact: 'Stone markers on the Amstel side date the current structure to the year 1728.',
  });
  assert.ok(card.detail.startsWith('The Hendrick Jacobsz. Staetsbrug (bridge 35) is a fixed bridge'), card.detail);
  assert.doesNotMatch(card.longDetail, /Jacobsz\. Stone/);
});

test('named regression: the trivia opening keeps a patronymic whole', () => {
  assert.equal(openingSentence('The Hendrick Jacobsz. Staetsbrug (bridge 35) is a fixed bridge in Amsterdam-Centrum. It spans the Herengracht.'),
    'The Hendrick Jacobsz. Staetsbrug (bridge 35) is a fixed bridge in Amsterdam-Centrum.');
  assert.equal(openingSentence('The Frans Hendricksz. Oetgensbrug (bridge 76) is a fixed bridge. More.'),
    'The Frans Hendricksz. Oetgensbrug (bridge 76) is a fixed bridge.');
  // A sentence that ends on an ordinary word ending in -sz is not a name.
  assert.equal(openingSentence('It was built in Gdańsk. Later moved.'), 'It was built in Gdańsk.');
});

// Issue #26: from 565cefb13 the Blauwbrug entry carried its extract id, which
// joins to the trivia catalog, and the rotated fact replaced the whole card —
// the register sentence and the name origin were gone.
test('named regression: a rotated trivia fact keeps the origin first and the register line (Blauwbrug)', () => {
  const register = "Bridge 236: a steel bridge for road traffic, dated 1884 in the city's bridge register.";
  const rotated = {
    detail: 'The Blauwbrug (English: Blue bridge) is a historic bridge in Amsterdam, Netherlands over the river Amstel. Stone bases mimic ship bows.',
    longDetail: 'The Blauwbrug (English: Blue bridge) is a historic bridge in Amsterdam, Netherlands over the river Amstel. Stone bases mimic ship bows. The name comes from a blue wooden bridge.',
    factTexts: ['The Blauwbrug (English: Blue bridge) is a historic bridge in Amsterdam, Netherlands over the river Amstel.', 'Stone bases mimic ship bows.', 'The name comes from a blue wooden bridge.'],
    factKind: 'Design',
  };
  const withRegister = streetCardWithRotatedFact({ structureFact: register }, rotated);
  assert.equal(withRegister.detail, rotated.detail);
  assert.ok(withRegister.longDetail.endsWith(register), withRegister.longDetail);
  assert.ok(withRegister.longDetail.startsWith('The Blauwbrug (English: Blue bridge)'), withRegister.longDetail);
  assert.equal(withRegister.factTexts.at(-1), register);
  assert.equal(withRegister.factKind, 'Design');

  const withOrigin = streetCardWithRotatedFact({ nameOrigin: 'Named after a blue-painted wooden bridge.', structureFact: register }, rotated);
  assert.equal(withOrigin.detail, 'Named after a blue-painted wooden bridge.');
  assert.ok(withOrigin.longDetail.startsWith('Named after a blue-painted wooden bridge. The Blauwbrug'), withOrigin.longDetail);
  assert.ok(withOrigin.longDetail.endsWith(register), withOrigin.longDetail);
  assert.equal(withOrigin.factTexts[0], 'Named after a blue-painted wooden bridge.');

  // No origin and no register: the catalog card is unchanged.
  assert.deepEqual(streetCardWithRotatedFact({ wikipediaExtract: 'A lede.' }, rotated), rotated);
});

// 26 Dec 2026: the Berlagebrug said who Berlage was on every visit; its stories only followed in the long text, or not at all.
test('named regression: a name origin takes its turn among the stories (Berlagebrug)', () => {
  const origin = 'Hendrik Petrus Berlage (1856-1934), architect. His buildings include the Koopmansbeurs on the Damrak.';
  const facts = ['German troops entered Amsterdam over this bridge in 1940.', 'The control tower was first designed round.']
    .map(text => ({ text, kind: 'history' as const, section: '', sourceQuote: text, sourceUrl: '', license: '' })) as unknown as Fact[];
  let state = emptyRotationState();
  const told: string[] = [];
  for (let visit = 0; visit < 6; visit++) {
    const story = chooseFact('berlagebrug', facts, state)!;
    const turn = originTurn('berlagebrug', { nameOrigin: origin }, state, story);
    told.push(turn ? 'origin' : story.fact.text);
    state = recordShown(state, turn ?? story);
  }
  assert.deepEqual(told, ['origin', facts[0].text, facts[1].text, 'origin', facts[0].text, facts[1].text]);

  // A story about the person the name honours explains it better than the register: the origin follows it (De Clercqstraat).
  const namesakes = facts.map(fact => ({ ...fact, namesake: true as const }));
  state = emptyRotationState();
  const second: string[] = [];
  for (let visit = 0; visit < 5; visit++) {
    const story = chooseFact('declercqstraat', namesakes, state)!;
    const turn = originTurn('declercqstraat', { nameOrigin: origin }, state, story);
    second.push(turn ? 'origin' : story.fact.text);
    state = recordShown(state, turn ?? story);
  }
  assert.deepEqual(second, [facts[0].text, facts[1].text, 'origin', facts[0].text, facts[1].text]);

  // No origin: every turn is a story's.
  assert.equal(originTurn('x', {}, emptyRotationState(), chooseFact('x', facts, emptyRotationState())!), null);

  const register = 'Bridge 423: a movable steel bridge.';
  const card = streetCardLedByStory({ nameOrigin: origin, structureFact: register }, facts[0].text,
    { detail: `A bascule bridge. ${facts[0].text}`, longDetail: '', factTexts: ['A bascule bridge.', facts[0].text], factKind: 'History' });
  assert.equal(card.detail, facts[0].text);
  assert.equal(card.longDetail, `${facts[0].text} ${register}`);
  assert.deepEqual(card.factTexts, [facts[0].text, 'A bascule bridge.', origin, register]);
});

test('answer feedback speaks the caller\'s language (R2-2, #303)', async () => {
  const { translate } = await import('../i18n/index.ts');
  const score = { attempts: 0, correct: 0, points: 0, streak: 0, bestStreak: 0 };
  const base = { correctName: 'Munttoren', score, difficultyMultiplier: 0.86, gameyFeatures: true, revealName: () => {} };
  const nl = (key: Parameters<typeof translate>[1], params?: Record<string, string | number>) => translate('nl', key, params);
  assert.equal(submitAnswer({ ...base, answer: 'munttoren', noveltyMultiplier: 1, say: nl }).feedback, 'Goed — Munttoren  (+86 pnt)');
  assert.equal(submitAnswer({ ...base, answer: 'munttoren', noveltyMultiplier: 1.15, say: nl }).feedback, 'Goed — Munttoren  (+99 pnt · bonus nieuwe naam)');
  assert.equal(submitAnswer({ ...base, answer: 'x', say: nl }).feedback, 'Niet helemaal — dit is Munttoren');
  assert.equal(submitAnswer({ ...base, answer: '', noIdea: true, say: nl }).feedback, 'Dit is Munttoren');
  assert.equal(submitAnswer({ ...base, answer: '', passed: true, say: nl }).feedback, 'Voorbij — dat was Munttoren');
  // No `say`: English, byte-identical to the strings before #303.
  assert.equal(submitAnswer({ ...base, answer: 'munttoren', noveltyMultiplier: 1.15 }).feedback, 'Correct — Munttoren  (+99 pts · new name bonus)');
});

test('leaving out the far bridges before making their gates finds the same crossings', () => {
  let seed = 7;
  const r = (m: number): number => (seed = (seed * 16807) % 2147483647) / 2147483647 * m, half = 9;
  let crossed = 0;
  for (let n = 0; n < 4000; n++) {
    const bridges = Array.from({ length: 6 }, (_, id) => { const x = r(60), y = r(60); return { id: String(id), lines: [[{ x, y }, { x: x + r(30) - 15, y: y + r(30) - 15 }]] }; });
    const from = { x: r(60), y: r(60) }, to = { x: from.x + r(8) - 4, y: from.y + r(8) - 4 }, trail = { x: from.x * 2 - to.x, y: from.y * 2 - to.y };
    const plain = bridges.find(({ lines: [[a, b]] }) => { const [p, q] = bridgeGate(a, b, half); return segmentsIntersect(from, to, p, q) && crossingAngleDeg(trail, to, a, b) <= 90 - CROSSING_MIN_ANGLE_DEG; }) ?? null;
    assert.equal(findGateCrossing(bridges, from, to, trail, half), plain);
    if (plain) crossed++;
  }
  assert.ok(crossed > 100, `${crossed} crossings tried`);
});
