import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// A browser keeps a script's text for as long as the page lives: one byte a character, or two for the whole script as soon
// as one character lies past U+00FF. An accent range written out in a regular expression cost phones 6 MB (2026-12-27).
// esbuild escapes such characters in strings, not in regular expressions: write \u0300-\u036f there.
test('the largest scripts of the ride have no character that doubles their text in memory', () => {
  for (const name of ['three-buildings', 'signature-placement', 'own-ground-game', 'engine', 'three', 'three-buildings-worker', 'house-reader-worker', 'own-ground-worker', 'ground-reader-worker', 'look-atlas-worker']) {
    const text = readFileSync(new URL(`../../../public/canal-drive/js/${name}.bundle.js`, import.meta.url), 'utf8');
    const at = text.search(/[^\0-\xff]/);
    assert.equal(at, -1, `${name}.bundle.js: ${JSON.stringify(text.slice(Math.max(0, at - 60), at + 20))}`);
  }
});
