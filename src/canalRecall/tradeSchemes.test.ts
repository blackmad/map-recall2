import assert from 'node:assert/strict';
import test from 'node:test';
import { chainLook } from './retailFront.ts';
import { TEMPLATE_LOOKS } from './retailTemplates.ts';
import { TRADE_SCHEMES, tradeScheme } from './tradeSchemes.ts';

const luma = (h: string): number => { const n = parseInt(h.slice(1), 16), c = (v: number): number => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4); return 0.2126 * c(n >> 16) + 0.7152 * c((n >> 8) & 255) + 0.0722 * c(n & 255); };

test('a trade has several fronts, spread evenly; one shop keeps its own', () => {
  for (const [t, list] of Object.entries(TRADE_SCHEMES)) {
    const n = new Map<string, number>(); for (let i = 0; i < 600; i++) { const f = tradeScheme(t, `NL.IMBAG.Pand.03631000121${10000 + i * 7}`, `Shop ${i}`)!.fascia; n.set(f, (n.get(f) ?? 0) + 1); }
    assert.equal(n.size, list.length, t); assert.ok(Math.max(...n.values()) < 600 / list.length * 1.5, t);
    assert.ok(t in TEMPLATE_LOOKS, t);
    for (const s of list) { const [a, b] = [luma(s.fascia), luma(s.letters)].sort((p, q) => q - p); assert.ok((a + 0.05) / (b + 0.05) >= 4, `${t} ${s.fascia}: letters can't be read`); }
  }
  assert.deepEqual(tradeScheme('deli', 'a', 'Olives'), tradeScheme('deli', 'a', 'OLIVES'));
  assert.equal(tradeScheme('ah', 'a'), undefined);
});
test('a measured colour or a chain wins', () => {
  for (const o of [{ paint: '#335577' }, { board: { fascia: '#111111', letters: '#ffffff' } }, { neutral: true }]) assert.equal(chainLook({ template: 'deli', seed: 'x', ...o }), TEMPLATE_LOOKS.deli);
  assert.notEqual(chainLook({ template: 'deli', seed: 'x' }), TEMPLATE_LOOKS.deli);
  // An unlettered window of a shop has its shop's front.
  assert.deepEqual(chainLook({ template: 'deli', seed: 'x', word: 'Olives' }), chainLook({ template: 'deli', seed: 'x', shopWord: 'Olives' }));
});
