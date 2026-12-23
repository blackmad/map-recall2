import assert from 'node:assert/strict';
import { test } from 'node:test';
import { namelessInput, retailFrontTris } from './retailFront.js';
import { AWNING_CANVAS, TRADE_WORDS, namelessDress } from './namelessFronts.js';
import { TEMPLATE_LOOKS, type RetailTemplate } from './retailTemplates.js';

const input = (o: Record<string, unknown>) => ({ template: 'hairdresser' as RetailTemplate, seed: 'NL.IMBAG.Pand.0363100012161535', letters: 0, faces: 1, ...o });

test('David 2026-12-22 "why no name?": a front of a known trade letters the trade, one of an unknown trade hangs an awning', () => {
  assert.equal(namelessInput(input({})).word, 'KAPPER');
  const goods = namelessInput(input({ template: 'famGoods' }));
  assert.equal(goods.word, undefined, 'no invented name');
  assert.ok((AWNING_CANVAS as readonly string[]).includes(goods.awning!));
});
test('a named, chain, measured, vacant or quiet front is left alone', () => {
  for (const o of [{ word: 'KASHMIR' }, { chain: { fascia: '#00a0e2', letters: '#ffffff', word: 'AH' } }, { board: { fascia: '#204020', letters: '#ffffff' } }, { neutral: true }, { quietSign: true }, { signBay: { quiet: true } }, { template: 'office' }]) {
    const i = input(o); assert.equal(namelessInput(i), i, JSON.stringify(o));
  }
});
test('every trade word is short enough for a 4 m board and in the sign alphabet; the colours vary along a street', () => {
  for (const [t, w] of Object.entries(TRADE_WORDS)) assert.match(w, /^[A-Z ]{3,17}$/, t);
  assert.ok(new Set(Array.from({ length: 24 }, (_, i) => JSON.stringify(namelessDress('famGoods', `pand-${i}`)))).size >= 4);
});
test('every type that letters a name has a word, an awning or a reason to stay plain', () => {
  const plain = new Set(['office', 'practice', 'daycare', 'erotic', 'queerBar', 'famHealth']);
  const missing = Object.entries(TEMPLATE_LOOKS).filter(([t, l]) => l.word === 'name' && !namelessDress(t, 'x') && !plain.has(t)).map(([t]) => t);
  assert.deepEqual(missing, []);
});
test('Kinkerstraat: a nameless front in a custom model has no strip of the hidden pand\'s wall colour over it', () => {
  const e = { x0: 0, y0: 0, x1: 5, y1: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 5 } as unknown as Parameters<typeof retailFrontTris>[1];
  const inks = (o: Record<string, unknown>) => JSON.stringify(retailFrontTris(input({ template: 'famGoods', wallHex: '#6b4a35', ...o }), e, 0, 5, 0, 3.6));
  assert.ok(inks({}).includes('#6b4a35'), 'an ordinary house keeps its own wall there');
  assert.ok(!inks({ bandInFrame: true }).includes('#6b4a35'));
});
