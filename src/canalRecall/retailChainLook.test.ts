// Lane shops-onesource-20261211: the chain front the game draws (retailChainLook.ts), which the Shopfronts gallery reads.
//   node --import tsx --test src/canalRecall/retailChainLook.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_FRAME_HEX, chainFrontParts, effectiveChainLook } from './retailChainLook.js';
import { chainBoardFix } from './retailChainBoards.js';
import { chainLogo, templateLogoKey } from './retailChainLogos.js';
import { RETAIL_CHAINS, chainOwnFront } from './retailChains.js';
import { CHAIN_TEMPLATES, TEMPLATE_LOOKS, realAccepted } from './retailTemplates.js';

test('chainFrontParts decides a chain row exactly as threeBuildingFeatures did inline before the split', () => {
  for (const real of [true, false]) for (const chainBoard of [true, false]) for (const [key, row] of Object.entries(RETAIL_CHAINS)) {
    const t = row.template;
    const retailChain = real && (realAccepted(t) || chainOwnFront(key)) ? row : undefined;
    const boardFix = retailChain && chainBoard ? chainBoardFix(key, retailChain) : undefined;
    const tk = templateLogoKey(t, real, realAccepted(t));
    const cl = boardFix ? null : retailChain ? chainLogo(key) : tk ? chainLogo(tk) : null;
    const p = chainFrontParts(key, t, { real, chainBoard });
    assert.equal(p.retailChain, retailChain, key);
    assert.equal(p.chainWord, retailChain ? undefined : row.word, key);
    assert.deepEqual(p.boardFix, boardFix, key);
    assert.deepEqual(p.logoKey ? chainLogo(p.logoKey) : null, cl, key);
  }
});

test('a chain with its colours in the table draws them with its logo (Vomar red, white script)', () => {
  const v = effectiveChainLook('vomar', { real: true, chainBoard: true })!;
  assert.equal(v.drawn, 'chain');
  assert.equal(v.board, RETAIL_CHAINS.vomar.fascia);
  assert.equal(v.boardSource, 'table');
  assert.deepEqual(v.logo, { kind: 'chainPage', key: 'vomar' });
});

test('a measured board replaces the table board and drops the logo (Holland & Barrett); chainBoard=0 restores it', () => {
  const on = effectiveChainLook('holland-and-barrett', { real: true, chainBoard: true })!;
  assert.equal(on.boardSource, 'measured');
  assert.equal(on.board, '#202220');
  assert.equal(on.logo, null);
  const off = effectiveChainLook('holland-and-barrett', { real: true, chainBoard: false })!;
  assert.equal(off.board, RETAIL_CHAINS['holland-and-barrett'].fascia);
  assert.deepEqual(off.logo, { kind: 'chainPage', key: 'holland-and-barrett' });
});

test('frame and awning: the chain\'s own (Simon Meijssen), else the template\'s, else the renderer default', () => {
  const sm = effectiveChainLook('simon-meijssen', { real: true })!;
  assert.equal(sm.frame, RETAIL_CHAINS['simon-meijssen'].frame);
  assert.equal(sm.awning, RETAIL_CHAINS['simon-meijssen'].awning);
  for (const [key, row] of Object.entries(RETAIL_CHAINS)) {
    const l = effectiveChainLook(key, { real: true })!;
    if (l.drawn !== 'chain') continue;
    assert.equal(l.frame, row.frame ?? TEMPLATE_LOOKS[row.template].frame ?? DEFAULT_FRAME_HEX, key);
  }
});

test('round-6 chain templates take the template look and their chain-page wordmark (Albert Heijn)', () => {
  for (const t of CHAIN_TEMPLATES) {
    const l = effectiveChainLook(t, { real: true })!;
    assert.equal(l.board, TEMPLATE_LOOKS[t].fascia, t);
    assert.equal(l.boardSource, 'template');
  }
  assert.deepEqual(effectiveChainLook('ah', { real: true })!.logo, { kind: 'chainPage', key: 'ah-wordmark' });
});

test('an unknown id is null; a chain whose real-only template has not won and has no own front draws nothing', () => {
  assert.equal(effectiveChainLook('no-such-chain'), null);
  for (const [key, row] of Object.entries(RETAIL_CHAINS)) {
    const l = effectiveChainLook(key, { real: false })!;
    if (['supermarket', 'chemist', 'fastFood', 'pizza', 'restaurant', 'cafe', 'clothes', 'shoes', 'optician', 'telecom', 'cosmetics', 'liquor', 'variety'].includes(row.template)) assert.equal(l.drawn, 'none', key);
  }
});

test('chain-board-receipts.json: every changed chain draws its receipt colours; Het Zwarte Fietsenplan draws as the chain', async () => {
  const fs = await import('node:fs');
  const receipts = JSON.parse(fs.readFileSync(new URL('../../data/retail-ground/chain-board-receipts.json', import.meta.url), 'utf8')) as Record<string, { verdict: string; new?: { fascia: string; letters: string; lettered?: boolean } }>;
  for (const [key, r] of Object.entries(receipts)) {
    if (key.startsWith('_') || r.verdict !== 'changed') continue;
    const l = effectiveChainLook(key, { real: true, chainBoard: true })!;
    assert.equal(l.drawn, 'chain', key);
    assert.equal(l.board, r.new!.fascia, key);
    if (l.logo === null || r.new!.lettered) assert.equal(l.letters, r.new!.letters, key);
    if (r.new!.lettered) assert.equal(l.logo, null, key);
  }
  const hzf = effectiveChainLook('het-zwarte-fietsenplan', { real: true })!;
  assert.equal(hzf.drawn, 'chain');
  assert.deepEqual(hzf.logo, { kind: 'chainPage', key: 'het-zwarte-fietsenplan' });
});
