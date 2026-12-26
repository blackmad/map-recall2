import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { beyondOrigin, buildRouteKnowledgeIndex } from './routeKnowledge.ts';
import { shortOrigin, STORY_AFTER_SECONDS, STORY_CHARS, STORY_SECONDS, StreetStoryCue, streetStoryLine } from './streetStory.ts';

const lineOf = (name: string) => (name === 'Naamloos' ? '' : `Why ${name}.`);
/** Ride for `seconds` with this name on the sign; the lines printed on the way. */
function ride(cue: StreetStoryCue, clock: { t: number }, name: string, seconds: number, busy = false, of = lineOf): Set<string> {
  const seen = new Set<string>();
  for (let i = 0; i < seconds * 10; i++) { clock.t += 0.1; seen.add(cue.update({ name, now: clock.t, busy, lineOf: of })); }
  seen.delete('');
  return seen;
}

test('turning into a street says why it is called that; crossing one says nothing', () => {
  const cue = new StreetStoryCue(), clock = { t: 0 };
  assert.equal(ride(cue, clock, 'Singel', STORY_AFTER_SECONDS - 0.3).size, 0);
  assert.deepEqual([...ride(cue, clock, 'Spui', 5)], ['Why Spui.']);
  assert.equal(cue.update({ name: 'Rokin', now: clock.t + 0.1, busy: false, lineOf }), '', 'never under another street\'s sign');
});

test('the line goes after a while, and comes once a ride', () => {
  const cue = new StreetStoryCue(), clock = { t: 0 };
  ride(cue, clock, 'Spui', STORY_AFTER_SECONDS + STORY_SECONDS + 1);
  assert.equal(ride(cue, clock, 'Spui', 5).size, 0);
  ride(cue, clock, 'Rokin', 3);
  assert.equal(ride(cue, clock, 'Spui', 5).size, 0);
  assert.equal(ride(cue, { t: 0 }, 'Spui', 5).size, 1, 'a new ride tells it again');
});

test('a line cut off before it could be read comes back', () => {
  const cue = new StreetStoryCue(), clock = { t: 0 };
  ride(cue, clock, 'Spui', STORY_AFTER_SECONDS + 1);
  ride(cue, clock, 'Rokin', 1);
  assert.equal(ride(cue, clock, 'Spui', 5).size, 1);
});

test('a withheld name has no line, and a question holds the line back', () => {
  const cue = new StreetStoryCue(), clock = { t: 0 };
  assert.equal(ride(cue, clock, '', 20).size, 0);
  assert.equal(ride(cue, clock, 'Spui', 20, true).size, 0);
  assert.equal(cue.waiting('Spui'), true);
  assert.equal(ride(cue, clock, 'Spui', 3).size, 1, 'its turn after the question');
  ride(cue, clock, 'Naamloos', 5, true);
  assert.equal(cue.waiting('Naamloos'), false, 'nothing to wait for');
  assert.equal(cue.pending, false);
  cue.update({ name: 'Rokin', now: clock.t + 0.1, busy: false, lineOf });
  assert.equal(cue.pending, true, 'a phone keeps the cards away from the first moment');
});

test('a street that becomes the question while a line names it takes the line down', () => {
  const cue = new StreetStoryCue(), clock = { t: 0 };
  assert.equal(ride(cue, clock, 'Spui', 4).size, 1);
  assert.equal(ride(cue, clock, 'Spui', 2, false, () => '').size, 0);
});

test('an origin becomes one line', () => {
  assert.equal(shortOrigin('Legume. It grew on the fields here.'), 'Legume. It grew on the fields here.');
  assert.equal(shortOrigin('Fleet commander (1642-1722). He fought at Vigo.'), 'Fleet commander (1642-1722). He fought at Vigo.');
  assert.equal(shortOrigin('The road to Haarlem (council decision of 26 July 1922).'), 'The road to Haarlem.');
  const long = shortOrigin(`A farmer (1700-1750), ${'who had very many cows, '.repeat(9)}and a dog.`);
  assert.ok(long.length <= STORY_CHARS && long.endsWith('…') && !long.includes('('), long);
  assert.equal(streetStoryLine({ nameLine: 'Written.', nameOrigin: 'Longer.' }), 'Written.');
  assert.equal(streetStoryLine(undefined), '');
});

test('every published origin gives a line that fits', () => {
  const file = new URL('../../../public/data/extracts/amsterdam/street-name-origins.json', import.meta.url);
  const { origins } = JSON.parse(readFileSync(file, 'utf8')) as { origins: Array<{ name: string; en: string; line?: string; lineNl?: string }> };
  for (const origin of origins) {
    const line = streetStoryLine({ nameOrigin: origin.en, nameLine: origin.line, nameLineNl: origin.lineNl });
    assert.ok(line && line.length <= STORY_CHARS, `${origin.name}: ${line}`);
    assert.doesNotMatch(line, /[;,]\s*[;,]|\(\s*\)/, `${origin.name}: ${line}`);
  }
});

test('beyond the origin: the canal\'s article for its quay, nothing for a street with only an origin', () => {
  const same = (name: string) => name;
  const index = buildRouteKnowledgeIndex([], [], [{ name: 'Prinsengracht', wikipediaExtract: 'A canal of 3.2 km.' }], same,
    [{ name: 'Prinsengracht', kind: 'street', en: 'After the Princes of Orange.' }, { name: 'Spui', kind: 'street', en: 'After the lock.' }]);
  const canal = beyondOrigin(index, 'Prinsengracht', 'street', same);
  assert.equal(canal?.wikipediaExtract, 'A canal of 3.2 km.');
  assert.equal(canal?.nameOrigin, undefined);
  assert.equal(beyondOrigin(index, 'Spui', 'street', same), undefined);
});
