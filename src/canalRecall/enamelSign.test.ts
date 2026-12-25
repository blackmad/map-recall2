import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enamelSignLayout } from './enamelSign.ts';

// 7 px per character at any font: enough to check fitting without a canvas.
const measure = (text: string, font: string) => text.length * Number(/(\d+)px/.exec(font)![1]) * 0.5;

test('a sign is sized to its name in capitals and fits its room', () => {
  const short = enamelSignLayout(measure, { x: 10, top: 20, height: 26, maxWidth: 300, text: 'Spui' });
  assert.equal(short.text, 'SPUI');
  assert.ok(short.width < 120);
  const long = enamelSignLayout(measure, { x: 10, top: 20, height: 26, maxWidth: 160, text: 'Burgemeester de Vlugtlaan Oostzijde' });
  assert.ok(long.width <= 160);
  assert.ok(long.text.endsWith('…'));
  assert.ok(long.fontSize < short.fontSize);
});
