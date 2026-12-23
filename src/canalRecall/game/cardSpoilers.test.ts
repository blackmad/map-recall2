import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardTitleSpoils, cardWithheldNames, screenCardText, textSpoils } from './cardSpoilers.ts';

test('a silent pass, the settling candidate and the asked street are all withheld from cards', () => {
  assert.deepEqual(cardWithheldNames({ quizPromptName: 'Spuistraat', _silentPass: { name: 'Spuistraat' } }), ['Spuistraat']);
  assert.deepEqual(cardWithheldNames({ quizCandidateName: 'Herengracht' }), ['Herengracht']);
  assert.deepEqual(cardWithheldNames({}), []);
});

test('regression (design review 2026-12-17): a drive-by card titled with the withheld Spuistraat is not opened', () => {
  const names = cardWithheldNames({ quizPromptName: 'Spuistraat', _silentPass: { name: 'Spuistraat' } });
  assert.equal(cardTitleSpoils({ name: 'Spuistraat 239' }, names), true);
  assert.equal(cardTitleSpoils({ name: 'Het Schip' }, names), false);
  // Case and a compound that starts with the name count too.
  assert.equal(cardTitleSpoils({ name: 'SPUISTRAAT' }, names), true);
});

test('an open card masks the withheld name in its title and body, and is untouched otherwise', () => {
  const card = { id: 'x', name: 'Spuistraat 239', detail: 'A squat on the Spuistraat since 1980.', longDetail: '' };
  const screened = screenCardText(card, ['Spuistraat']);
  assert.ok(!/spuistraat/i.test(screened.name || ''), screened.name);
  assert.ok(!/spuistraat/i.test(screened.detail || ''), screened.detail);
  assert.equal(screened.detail, 'A squat on the … since 1980.');
  assert.equal((screened as typeof card).id, 'x');
  assert.equal(screenCardText(card, []), card);
  assert.equal(screenCardText(card, ['Keizersgracht']), card);
});

test('regression (2026-12-22): the ferry stop Buiksloterweg is not named while the Buiksloterweg is asked', () => {
  const names = cardWithheldNames({ quizPromptName: 'Buiksloterweg' });
  assert.equal(textSpoils('Buiksloterweg', names), true);
  assert.equal(textSpoils('Docked at Buiksloterweg', names), true);
  assert.equal(textSpoils('Centraal Station', names), false);
  assert.equal(textSpoils('Buiksloterweg', cardWithheldNames({})), false);
});
