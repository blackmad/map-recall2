import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NAME_SPAN_M, memberRow, sameNameNeighbours, shopSpanNameOn, unifySpanBoard } from './shopSpanByName.js';

// Named regression, note 7089a49b (De Clercqstraat, Sterk on pands 0363100012236141 and 0363100012236815).
const STERK_WINE = 'NL.IMBAG.Pand.0363100012236141', STERK_MINI = 'NL.IMBAG.Pand.0363100012236815';

test('Sterk (7089a49b): the same name on the pand next door joins the host; other names and far rows do not', () => {
  const rows = new Map([
    [STERK_WINE, { name: 'STERK', xy: [0, 0] as const }],
    [STERK_MINI, { name: 'Sterk', xy: [9.6, 2.1] as const }],
    ['NL.IMBAG.Pand.wash', { name: 'Wash-O-Matic', xy: [18, 3] as const }],
    ['NL.IMBAG.Pand.far', { name: 'STERK', xy: [NAME_SPAN_M + 5, 0] as const }],
    // A name sharing a word is another business (the token-subset rule joined a coffeeshop "Noord" to a butcher's row).
    ['NL.IMBAG.Pand.other', { name: 'Sterk Slagerij', xy: [-9, 0] as const }],
  ]);
  assert.deepEqual(sameNameNeighbours(STERK_WINE, rows.get(STERK_WINE)!, rows), [STERK_MINI]);
  assert.deepEqual(sameNameNeighbours('x', { name: '', xy: [0, 0] }, rows), []);
});

test('a name-span member draws the host\'s template and chain, keeping its own name and point', () => {
  const host = { t: 'wineShop', name: 'STERK', at: [4.8737, 52.3716] };
  const member = { t: 'minimarket', name: 'Sterk', at: [4.8738, 52.3716], chain: 'spar' };
  assert.deepEqual(memberRow(member, host), { t: 'wineShop', name: 'Sterk', at: [4.8738, 52.3716] });
  const same = { t: 'wineShop', name: 'STERK', at: [0, 0] };
  assert.equal(memberRow(same, host), same);
});

test('SHOP_SPAN_NAME is on by default (note 7089a49b Sterk); SHOP_SPAN_NAME=0 turns it off', () => {
  assert.equal(shopSpanNameOn({}), true);
  assert.equal(shopSpanNameOn({ SHOP_SPAN_NAME: '1' }), true);
  assert.equal(shopSpanNameOn({ SHOP_SPAN_NAME: '0' }), false);
});

test('unifySpanBoard picks one consistent board across adjacent same-business pands (Sterk 7089a49b)', () => {
  assert.equal(
    unifySpanBoard(STERK_WINE, [STERK_WINE, STERK_MINI], undefined, { [STERK_MINI]: '#e0e5ea/#707479' }),
    '#e0e5ea/#707479',
  );
  assert.equal(
    unifySpanBoard(STERK_WINE, [STERK_WINE, STERK_MINI], { [STERK_WINE]: '#f1f1ec/#1f4e9c/#ece9e2' }, { [STERK_MINI]: '#e0e5ea/#707479' }),
    '#f1f1ec/#1f4e9c/#ece9e2',
  );
});
