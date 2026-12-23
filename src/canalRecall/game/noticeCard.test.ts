import test from 'node:test';
import assert from 'node:assert/strict';
import { noticeOpacity, noticePlace, withoutPronunciation } from './noticeCard.ts';

test('a pronunciation in brackets is dropped, an ordinary bracket stays', () => {
  assert.equal(
    withoutPronunciation('The Royal Concertgebouw (Dutch: Koninklijk Concertgebouw, pronounced [ˌkoːnɪŋklək kɔnˈsɛrtxəbʌu]) is a concert hall.'),
    'The Royal Concertgebouw is a concert hall.');
  assert.equal(withoutPronunciation('The IJ (Dutch: [ɛi]) is a body of water.'), 'The IJ is a body of water.');
  assert.equal(withoutPronunciation('Built by De Klerk (1884–1923) in 1919.'), 'Built by De Klerk (1884–1923) in 1919.');
  assert.equal(withoutPronunciation('A dam (over which boats were hauled) in the Schinkel.'), 'A dam (over which boats were hauled) in the Schinkel.');
});

test('the fade is handed over in quarters, so a card is not redrawn every frame', () => {
  assert.deepEqual([0, 0.1, 0.5, 0.51, 1, 2].map(noticeOpacity), [0, 0.25, 0.5, 0.75, 1, 1]);
});

test('the card keeps its bottom left corner where the layout puts it, on a scaled canvas too', () => {
  assert.deepEqual(
    noticePlace({ x: 10, y: 400, width: 300, height: 100 }, { left: 20, top: 0, width: 1600, height: 1200 }, { width: 800, height: 600 }, 1200),
    { left: 40, bottom: 200, maxWidth: 600 });
});
