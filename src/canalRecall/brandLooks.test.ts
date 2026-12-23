import test from 'node:test';
import { chainLogo } from './retailChainLogos.js';
import assert from 'node:assert/strict';
import { brandFaults, chainColourFault } from './brandLooks.js';
import { effectiveChainLook } from './retailChainLook.js';
import { chainOwnFront } from './retailChains.js';
import { EYE_READ_BOARDS } from './retailChainBoards.js';

test('a chain nobody gave a colour is counted, one with a stated or read board is not', () => {
  assert.equal(chainColourFault('pizza-beppe', false)?.kind, 'unknown', 'black by default');
  assert.equal(chainColourFault('pizza-beppe', true), null, 'chain-overrides.json states it');
  assert.equal(chainColourFault('no-such-chain', false)?.kind, 'unknown');
  for (const k of ['lidl', 'rataplan', 'eye-wish']) assert.equal(chainColourFault(k, k === 'lidl'), null, k);
  assert.equal(chainColourFault('jamin', false)?.kind, 'trade', 'the sweet shop look over its own colours');
});
test('faults are counted per chain, in shops', () => {
  const f = (pand: string, word: string) => ({ pand, word });
  assert.deepEqual(brandFaults([f('1', '@jamin'), f('2', '@jamin'), f('3', '@rataplan'), f('4', 'DE KROON')], new Set()).map(x => [x.name, x.fronts]), [['@jamin', 2]]);
});
test('the boards read on the street are what the game draws', () => {
  for (const [key, r] of Object.entries(EYE_READ_BOARDS)) {
    const look = effectiveChainLook(key)!;
    assert.equal(look.drawn, 'chain', key);
    const near = (a: string, b: string) => Math.max(...[1, 3, 5].map(i => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16))));
    assert.ok(near(look.board, r.fascia) < 40, `${key}: board ${look.board}, read ${r.fascia}`);
    // A chain with a logo hangs that; its own letter colour beats a photo in the shade (RataPlan's dark green reads grey).
    if (!chainLogo(key)) assert.ok(near(look.letters, r.letters) < 40, `${key}: letters ${look.letters}, read ${r.letters}`);
  }
  assert.ok(chainOwnFront('de-stadsfiets'));
});
