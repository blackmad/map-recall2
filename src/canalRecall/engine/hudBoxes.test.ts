import assert from 'node:assert/strict';
import test from 'node:test';
import { placeLabels, type LabelCandidate } from '../ownMap/labels.ts';
import { hudBoxes } from './hudBoxes.ts';

const card = { x: 100, y: 300, width: 200, height: 60 };
const game = (state = 4) => ({ state, viewport: { width: 400, height: 800 }, hud: { cardRects: () => [card, card] }, renderer: { destinationPillRect: { x: -9999, y: -9999, width: 0, height: 0 } } });

test('a card is one box in the frame, whatever the sheet is drawn at', () => {
  assert.deepEqual(hudBoxes(game(), { width: 800, height: 1600 }), [[192, 592, 608, 720]]);
  assert.deepEqual(hudBoxes(game(2), { width: 800, height: 1600 }), [], 'only on a ride');
  assert.deepEqual(hudBoxes(null, { width: 800, height: 1600 }), []);
});

test('no name is placed under a card, and names beside it stay', () => {
  const at = (id: string, x: number, y: number): LabelCandidate => ({ id, text: id, kind: 'poi', priority: 1, at: [x, y] });
  const names = [at('under', 200, 330), at('beside', 200, 500)];
  const options = { project: (p: readonly number[]) => ({ x: p[0], y: p[1], depth: 1 }), width: 400, height: 800, zoom: 17, advance: () => 7, fontSize: () => 12 };
  assert.deepEqual(placeLabels(names, options).map(l => l.id).sort(), ['beside', 'under']);
  assert.deepEqual(placeLabels(names, { ...options, taken: hudBoxes(game(), { width: 400, height: 800 }) }).map(l => l.id), ['beside']);
});
